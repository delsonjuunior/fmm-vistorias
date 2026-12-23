// Armazenamento local (IndexedDB): funciona sem internet. Camada trocável: depois, sincroniza com Supabase/Drive.
const DB_NAME = 'fmm-vistorias', DB_V = 2;
// gavetas do banco. As do cadastro e da gestão entraram na versão 2: quem já usava o app só ganha as que faltam, sem mexer no resto
export const CADASTROS = ['clientes', 'servicos', 'lancamentos', 'atividades'];
const GAVETAS = ['vistorias', 'fotos', ...CADASTROS];
let dbp;

function abrir() {
  if (dbp) return dbp;
  dbp = new Promise((res, rej) => {
    const r = indexedDB.open(DB_NAME, DB_V);
    r.onupgradeneeded = () => { const db = r.result; GAVETAS.forEach(g => { if (!db.objectStoreNames.contains(g)) db.createObjectStore(g, { keyPath: 'id' }); }); };
    r.onblocked = () => alert('O app está aberto em outra janela com a versão antiga. Feche a outra janela para continuar.');
    r.onsuccess = () => { const db = r.result; db.onversionchange = () => { db.close(); dbp = null; }; res(db); };   // outra janela com versão mais nova: libera o banco para ela
    r.onerror = () => { dbp = null; rej(r.error); };
  });
  return dbp;
}

async function tx(store, mode, fn) {
  const db = await abrir();
  return new Promise((res, rej) => {
    const t = db.transaction(store, mode);
    const s = t.objectStore(store);
    const out = fn(s);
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
// mesmaData: grava sem contar como mudança no trabalho (ex.: ligar um laudo antigo ao cadastro do cliente)
export function salvarVistoria(v, mesmaData = false) {
  if (!mesmaData) v.atualizadoEm = new Date().toISOString();
  return tx('vistorias', 'readwrite', s => s.put(structuredClone(v)));
}
// cadastros: clientes, serviços, lançamentos e atividades
export const listar = g => tx(g, 'readonly', s => s.getAll());
export const ler = (g, id) => tx(g, 'readonly', s => s.get(id));
export function gravar(g, o, mesmaData = false) { if (!mesmaData) o.atualizadoEm = new Date().toISOString(); o.criadoEm ??= o.atualizadoEm; return tx(g, 'readwrite', s => s.put(structuredClone(o))); }
export const excluir = (g, id) => tx(g, 'readwrite', s => s.delete(id));
export const chavesFotos = () => tx('fotos', 'readonly', s => s.getAllKeys());
export async function copiarFoto(id) { const b = id && await lerFoto(id); if (!b) return null; const n = uid(); await salvarFoto(n, b); return n; }
export const excluirVistoria = async id => { await tx('fotos', 'readwrite', s => s.delete(IDBKeyRange.bound(`rasc-${id}-`, `rasc-${id}-\uffff`))); return tx('vistorias', 'readwrite', s => s.delete(id)); };
// rascunho de um croqui ainda não salvo (recuperado se o app fechar no meio do desenho)
export const rascunhoCroqui = (vistId, parte) => { const id = `rasc-${vistId}-${parte}`; return { ler: () => lerFoto(id), gravar: d => salvarFoto(id, d), apagar: () => excluirFoto(id) }; };

export const salvarFoto = (id, blob) => tx('fotos', 'readwrite', s => s.put({ id, blob }));
export const lerFoto = id => tx('fotos', 'readonly', s => s.get(id)).then(r => r && r.blob);
export const excluirFoto = id => tx('fotos', 'readwrite', s => s.delete(id));

// Reduz a foto para no máx. 2000 px (≈200 dpi numa largura de 25 cm), JPEG 85%. O app guarda só esta cópia no protótipo.
export async function prepararFoto(file, max = 2000) {
  const bmp = await abrirImagem(file), W = bmp.naturalWidth || bmp.width, H = bmp.naturalHeight || bmp.height;
  const k = Math.min(1, max / Math.max(W, H));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(W * k)); c.height = Math.max(1, Math.round(H * k));
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); bmp.close?.();   // solta a foto original da memória
  const b = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.85)); c.width = c.height = 0; if (!b) throw new Error('a imagem não pôde ser convertida'); return b;
}
async function abrirImagem(file) {
  try { return await createImageBitmap(file); } catch { /* alguns aparelhos só abrem pela página */ }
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
  await salvarVistoria(d.vistoria);
  return d.vistoria;
}

// Gravação dos cadastros com uma pequena espera, para não gravar a cada letra. gravarAdiados() grava na hora (ao trocar de tela ou fechar o app).
const fila = new Map(); let relogio = null, aviso = () => {};
export const aoGravar = f => { aviso = f; };
export function adiar(g, o) { fila.set(o.id, [g, o]); aviso(false); clearTimeout(relogio); relogio = setTimeout(gravarAdiados, 300); }
export async function gravarAdiados() { clearTimeout(relogio); const l = [...fila.values()]; fila.clear(); if (!l.length) return; for (const [g, o] of l) await gravar(g, o); aviso(true); }
export const esquecer = id => fila.delete(id);
