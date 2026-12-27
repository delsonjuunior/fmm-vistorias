// Armazenamento local (IndexedDB): funciona sem internet. Camada trocável: depois, sincroniza com Supabase/Drive.
import { LS, doEspaco } from './espaco.js';
const DB_NAME = doEspaco('fmm-vistorias'), DB_V = 3;   // cada pessoa que entra no aparelho tem o seu (espaco.js)
// gavetas do banco. As do cadastro e da gestão entraram na versão 2 e as da assessoria condominial, na 3: quem já usava o app só ganha as que faltam, sem mexer no resto
export const CADASTROS = ['clientes', 'servicos', 'lancamentos', 'atividades', 'demandas', 'visitas'];
const GAVETAS = ['vistorias', 'fotos', ...CADASTROS];
// Safari do computador e todos os navegadores do iPhone e do iPad (o Chrome de lá também usa o WebKit)
export const WEBKIT = /AppleWebKit/.test(navigator.userAgent) && !/Chrome|Chromium|Android/.test(navigator.userAgent);
let dbp;

function abrir() {
  if (dbp) return dbp;
  dbp = new Promise((res, rej) => {
    const r = indexedDB.open(DB_NAME, DB_V);
    r.onupgradeneeded = () => { const db = r.result; GAVETAS.forEach(g => { if (!db.objectStoreNames.contains(g)) db.createObjectStore(g, { keyPath: 'id' }); }); };
    r.onblocked = () => alert('O app está aberto em outra janela com a versão antiga. Feche a outra janela para continuar.');
    r.onsuccess = () => { const db = r.result; db.onclose = () => { dbp = null; }; db.onversionchange = () => { db.close(); dbp = null; }; res(db); };   // outra janela com versão mais nova: libera o banco para ela
    // esta janela é de uma versão mais antiga do que a que já abriu o banco noutra
    r.onerror = () => { dbp = null; rej(r.error?.name === 'VersionError' ? Object.assign(new Error('o app foi atualizado em outra janela. Feche esta e abra de novo'), { name: 'VersaoAntiga' }) : r.error); };
  });
  return dbp;
}

// marca de que algo mudou neste aparelho: a cópia automática (pasta.js) olha para ela antes de gravar
export const MUDOU = 'fmm-mudou';
const anotar = () => { try { if (!LS.getItem(MUDOU)) LS.setItem(MUDOU, '1'); } catch { /* sem espaço */ } };
// quem precisa saber que algo foi gravado nesta janela (Google Agenda, vários aparelhos). Recebe o nome da gaveta
const curiosos = new Set(); export const aoMudar = f => { curiosos.add(f); return () => curiosos.delete(f); };

// No iPhone, a ligação com o banco pode cair enquanto o app está em segundo plano: abre outra e tenta de novo
export const ligacaoCaiu = e => /InvalidStateError|UnknownError/.test(e?.name || '') || /server lost|connection/i.test(e?.message || '');
async function tx(store, mode, fn, conta = true) {
  for (let i = 1; ; i++) {
    try { const r = await umaVez(store, mode, fn); if (mode === 'readwrite' && conta) { anotar(); curiosos.forEach(f => f(store)); } return r; }
    catch (e) { if (i > 2 || !ligacaoCaiu(e)) { if (mode === 'readwrite') try { e.gravacao = true; } catch { /* erro que não aceita marca */ } throw e; } dbp = null; await new Promise(r => setTimeout(r, 200 * i)); }   // a marca avisa a pessoa quando nenhum botão tratou a falha (guarda.js)
  }
}
async function umaVez(store, mode, fn) {
  const db = await abrir();
  return new Promise((res, rej) => {
    const t = db.transaction(store, mode);
    const s = t.objectStore(store);
    let out; try { out = fn(s); } catch (e) { try { t.abort(); } catch { /* já tinha terminado */ } throw e; }   // falhou no meio de um grupo: nada dele fica gravado
    t.oncomplete = () => res(out instanceof IDBRequest ? out.result : out);   // o que não existe volta como undefined
    t.onerror = t.onabort = () => rej(t.error || new Error('a gravação foi interrompida'));   // sem espaço, o navegador cancela (abort) em vez de dar erro
  });
}

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

// as excluídas ficam na lixeira (campo "lixo", com a data) e não aparecem em nenhuma lista
const todasVistorias = () => tx('vistorias', 'readonly', s => s.getAll());
export const listarVistorias = async () => (await todasVistorias()).filter(v => !v.lixo);
export const listarLixo = async () => (await todasVistorias()).filter(v => v.lixo);
export const lerVistoria = id => tx('vistorias', 'readonly', s => s.get(id));
// ---------- o mesmo trabalho em duas janelas ----------
// Cada gravação soma 1 à "vez" do trabalho e guarda de que janela veio ("por"). Se outra janela gravou depois que esta leu o trabalho,
// nada é gravado por cima: quem chamou recebe o erro MudouNoutraJanela, com o que está gravado. É também a base para a nuvem.
export const JANELA = uid();
export const ehConflito = e => e?.name === 'MudouNoutraJanela';
const canal = typeof BroadcastChannel === 'function' ? new BroadcastChannel(doEspaco('fmm-vistorias')) : null;
export const avisarJanelas = m => { try { canal?.postMessage({ ...m, de: JANELA }); } catch { /* canal fechado */ } };
export const ouvirJanelas = f => { if (canal) canal.onmessage = e => { if (e.data?.de !== JANELA) f(e.data); }; };
// mesmaData: grava sem contar como mudança no trabalho (ex.: ligar um laudo antigo ao cadastro do cliente)
// mesmoAssim: grava por cima do que outra janela tiver gravado (escolha da pessoa, cópia de segurança aberta)
export async function salvarVistoria(v, mesmaData = false, mesmoAssim = false) {
  if (!mesmaData) v.atualizadoEm = new Date().toISOString();
  const c = structuredClone(v); let outra;
  await tx('vistorias', 'readwrite', s => {
    const g = s.get(c.id); outra = undefined;
    g.onsuccess = () => {
      const a = g.result, li = v.vez || 0;   // li: a vez que esta janela conhece. Sem registro no banco e com vez, o trabalho foi excluído noutra janela
      if (!mesmoAssim && (a ? a.por && a.por !== JANELA && (a.vez || 0) > li : li)) { outra = a || null; return; }
      c.vez = Math.max(a?.vez || 0, li) + 1; c.por = JANELA; s.put(c);
    };
  });
  if (outra !== undefined) throw Object.assign(new Error('este trabalho mudou em outra janela'), { name: 'MudouNoutraJanela', atual: outra });
  v.vez = c.vez; v.por = JANELA; avisarJanelas({ t: 'gravou', id: v.id });
}
// pequena mudança num trabalho que não está na tela (ligar a um serviço ou ao cadastro): parte do que está gravado agora, sem brigar com outra janela
export async function mudarVistoria(id, f) {
  for (let i = 0; ; i++) {
    const v = await lerVistoria(id); if (!v || v.lixo) return null;
    f(v); try { await salvarVistoria(v, true); return v; } catch (e) { if (i > 2 || !ehConflito(e)) throw e; }
  }
}
// arquivar um laudo (arquivar.js): marca o laudo e solta as fotos na mesma gravação. Ou acontece tudo, ou nada. vez: se outra janela gravou depois, não mexe
export async function arquivarVistoria(id, arq, fotos, vez) {
  const b = await abrir(), foi = await new Promise((ok, erro) => {
    const t = b.transaction(['vistorias', 'fotos'], 'readwrite'), s = t.objectStore('vistorias'), f = t.objectStore('fotos'), g = s.get(id); let sim = false;
    g.onsuccess = () => { const v = g.result; if (!v || v.lixo || (v.vez || 0) !== (vez || 0)) return; v.arq = arq; v.vez = (v.vez || 0) + 1; v.por = JANELA; s.put(v); fotos.forEach(x => f.delete(x)); sim = true; };
    t.oncomplete = () => ok(sim); t.onerror = t.onabort = () => erro(t.error || new Error('a gravação foi interrompida'));
  });
  anotar(); if (foi) avisarJanelas({ t: 'gravou', id }); return foi;
}
// cadastros: clientes, serviços, lançamentos, atividades, demandas e visitas
export const listar = g => tx(g, 'readonly', s => s.getAll());
export const ler = (g, id) => tx(g, 'readonly', s => s.get(id));
export function gravar(g, o, mesmaData = false) { if (!mesmaData) o.atualizadoEm = new Date().toISOString(); o.criadoEm ??= o.atualizadoEm; return tx(g, 'readwrite', s => s.put(structuredClone(o))); }
// vários de uma vez: entram todos ou nenhum
export function gravarVarios(g, l) { const em = new Date().toISOString(); l.forEach(o => { o.atualizadoEm = em; o.criadoEm ??= em; }); return tx(g, 'readwrite', s => { l.forEach(o => s.put(structuredClone(o))); }); }
export const excluir = (g, id) => tx(g, 'readwrite', s => s.delete(id));
// lê e troca na mesma gravação, sem ninguém mexer no meio. f recebe o que está gravado e devolve o novo, null para excluir ou undefined para deixar como está
export const mexer = (g, id, f) => tx(g, 'readwrite', s => { const r = s.get(id); r.onsuccess = () => { const n = f(r.result); if (n === null) s.delete(id); else if (n !== undefined) s.put(n); }; });
export const chavesFotos = () => tx('fotos', 'readonly', s => s.getAllKeys());
export async function copiarFoto(id) { const b = id && await lerFoto(id); if (!b) return null; const n = uid(); await salvarFoto(n, b); return n; }
export const excluirVistoria = async id => { await tx('fotos', 'readwrite', s => s.delete(IDBKeyRange.bound(`rasc-${id}-`, `rasc-${id}-\uffff`))); return tx('vistorias', 'readwrite', s => s.delete(id)); };
// rascunho de um croqui ainda não salvo (recuperado se o app fechar no meio do desenho)
export const rascunhoCroqui = (vistId, parte) => { const id = `rasc-${vistId}-${parte}`; return { ler: () => lerFoto(id), gravar: d => salvarFoto(id, d), apagar: () => excluirFoto(id) }; };

// No iPhone, um arquivo lido do banco e gravado de novo pode ficar ilegível (acontece ao criar uma revisão): lá, o app guarda os bytes e remonta o arquivo na leitura
const real = id => !String(id).startsWith('teste-');   // a tela "Este aparelho" grava e apaga uma foto de teste: isso não é mudança nos dados
export async function salvarFoto(id, blob) {
  const r = WEBKIT && blob instanceof Blob ? { id, bytes: await blob.arrayBuffer(), tipo: blob.type } : { id, blob };
  return tx('fotos', 'readwrite', s => s.put(r), real(id));
}
export const lerFoto = id => tx('fotos', 'readonly', s => s.get(id)).then(r => r && (r.bytes ? new Blob([r.bytes], { type: r.tipo }) : r.blob));
export const excluirFoto = id => tx('fotos', 'readwrite', s => s.delete(id), real(id));
export const limparTestes = () => tx('fotos', 'readwrite', s => s.delete(IDBKeyRange.bound('teste-', `teste-${(Date.now() - 6e5).toString(36)}`)), false);   // sobra de um teste interrompido há mais de 10 minutos
// espaço ocupado pelos dados, sem contar o próprio app guardado para uso sem internet (cerca de 15 MB). est = navigator.storage.estimate()
export const espacoDados = est => (est?.usageDetails ? est.usageDetails.indexedDB || 0 : Math.max(0, (est?.usage || 0) - 15e6));

// Reduz a foto para no máx. 2000 px (≈200 dpi numa largura de 25 cm), JPEG 85%. O app guarda só esta cópia.
// info: recebe em d o tamanho que a imagem tinha antes de ser reduzida
export async function prepararFoto(file, max = 2000, info = null) {
  const bmp = await abrirImagem(file), W = bmp.naturalWidth || bmp.width, H = bmp.naturalHeight || bmp.height; if (info) info.d = [W, H];
  const k = Math.min(1, max / Math.max(W, H));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(W * k)); c.height = Math.max(1, Math.round(H * k));
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); bmp.close?.();   // solta a foto original da memória
  const b = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.85)); c.width = c.height = 0; if (!b) throw new Error('a imagem não pôde ser convertida'); return b;
}
async function abrirImagem(file) {
  if (!WEBKIT) try { return await createImageBitmap(file); } catch { /* alguns aparelhos só abrem pela página */ }   // versões antigas do iPhone ignoram, por este caminho, a posição da foto
  const u = URL.createObjectURL(file), i = new Image(); i.src = u; try { await i.decode(); return i; } finally { setTimeout(() => URL.revokeObjectURL(u), 5000); }
}

// Cópia de segurança: arquivo .json com a vistoria e as fotos (ids: todas as fotos da vistoria, de laudo.js)
export async function exportarVistoria(v, ids) {
  const fotos = {};
  for (const id of ids) {
    const b = await lerFoto(id);
    if (b) fotos[id] = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(b); });
  }
  return new Blob([JSON.stringify({ formato: 'fmm-vistoria-1', vistoria: v, fotos })], { type: 'application/json' });
}

export async function importarVistoria(texto) {
  const d = JSON.parse(texto);
  if (d.formato !== 'fmm-vistoria-1') throw new Error('Arquivo não é uma vistoria FMM.');
  for (const [id, url] of Object.entries(d.fotos || {})) await salvarFoto(id, await (await fetch(url)).blob());
  if (d.vistoria.clienteId && !(await ler('clientes', d.vistoria.clienteId))) d.vistoria.clienteId = d.vistoria.edId = '';   // cliente que não existe neste aparelho
  await salvarVistoria(d.vistoria, false, true);
  return d.vistoria;
}

// Gravação dos cadastros com uma pequena espera, para não gravar a cada letra. gravarAdiados() grava na hora (ao trocar de tela ou fechar o app).
const fila = new Map(), indo = new Map(); let relogio = null, aviso = () => {}, falhou = () => {};   // indo: o que está sendo gravado agora
export const aoGravar = (f, erro) => { aviso = f; falhou = erro; };
export function adiar(g, o) { fila.set(o.id, [g, o]); aviso(false); clearTimeout(relogio); relogio = setTimeout(() => gravarAdiados().catch(e => falhou(e)), 300); }
export async function gravarAdiados() {
  clearTimeout(relogio); const l = [...fila.values()]; fila.clear(); if (!l.length) return;
  const saiu = x => { if (indo.get(x[1].id) === x) indo.delete(x[1].id); }; l.forEach(x => indo.set(x[1].id, x));
  try { while (l.length) { await gravar(...l[0]); saiu(l.shift()); } aviso(true); }
  catch (e) { l.forEach(x => { saiu(x); if (!fila.has(x[1].id)) fila.set(x[1].id, x); }); throw e; }   // o que não gravou volta para a fila
}
export const naFila = () => [...new Map([...indo, ...fila]).values()];   // o que está no meio da gravação ainda conta: se o app fechar agora, volta na próxima abertura
export const esquecer = id => { indo.delete(id); fila.delete(id); };
