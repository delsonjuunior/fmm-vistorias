// Gravação segura: fotos que chegam aos poucos, tela trocada no meio do caminho, aparelho sem espaço e erros inesperados.
import * as db from './db.js';
import { dadosDaFoto, pedirLocal } from './fotodados.js';
import { acharPares, juntar } from './parfoto.js';

let C = null, janela = null;
export const ligarGuarda = ctx => { C = ctx; };

// devolve a função que só roda se a pessoa ainda estiver na mesma tela: quem já saiu não é puxado de volta
export const naTela = f => { const h = location.hash; return (...a) => (location.hash === h ? f(...a) : undefined); };
// tela que lê os dados antes de aparecer: const vale = nesta(); await …; if (!vale()) return. Quem já foi para outra não vê a antiga por cima
export const nesta = () => { const h = location.hash; return () => location.hash === h; };
// refaz a tela aberta e volta à mesma altura
export const refazer = f => { const vale = nesta(); return async (...a) => { if (!vale()) return; const y = scrollY; await f(...a); if (vale()) scrollTo(0, y); }; };

// aplica a mudança no trabalho certo, mesmo que outro já esteja aberto. fn devolve false quando não há mais onde pôr
export async function noTrabalho(id, fn) {
  for (let i = 1; ; i++) {
    const guardado = C.v()?.id === id ? null : await db.lerVistoria(id), v = C.v()?.id === id ? C.v() : guardado;
    if (!v || fn(v) === false) return false;
    if (v === C.v()) { C.salvar(); return true; }
    try { await db.salvarVistoria(v); return true; } catch (e) { if (i > 2 || !db.ehConflito(e)) throw e; }   // outra janela gravou no meio: lê de novo e refaz
  }
}

// faixa com o andamento, até terminar
export function andamento(t) {
  const d = document.createElement('div'); d.className = 'andando'; d.setAttribute('role', 'status'); d.innerHTML = '<i class="spin"></i><span></span>';
  const s = d.querySelector('span'); s.textContent = t; const espera = setTimeout(() => document.body.appendChild(d), 250);   // o que é rápido não pisca na tela
  return { texto: x => { s.textContent = x; }, fim: () => { clearTimeout(espera); d.remove(); } };
}

const semEspaco = e => /quota|space|disk full/i.test(`${e?.name || ''} ${e?.message || ''}`);
export function naoGravou(e, oque = 'O que você fez', denovo = null) {
  console.error(e); if (janela?.isConnected) return; const cheio = semEspaco(e), caiu = !cheio && db.ligacaoCaiu(e);
  janela = C.modal(`<h2>Não deu para gravar</h2><p>${oque} ainda não foi guardado neste aparelho.</p><p>${cheio ? 'Falta espaço. Apague vídeos e arquivos antigos do aparelho e tente de novo.' : caiu ? `A ligação do app com a memória do aparelho caiu. Reabra o app: ${denovo ? 'o que falta gravar volta sozinho' : 'depois, faça de novo'}.` : 'O navegador recusou a gravação. Feche outras janelas do app e tente de novo.'}</p>${cheio ? '' : `<p class="mini">Detalhe: ${C.esc(e?.message || e?.name || 'sem descrição')}</p>`}`,
    [{ t: 'Fechar', f: () => {} }, ...(caiu ? [{ t: 'Reabrir o app', prim: true, f: () => location.reload() }] : denovo ? [{ t: 'Tentar de novo', prim: true, f: denovo }] : [])]);
}

// outra janela gravou o mesmo trabalho antes desta: só uma das versões fica, e quem escolhe é a pessoa
export function escolherVersao(e, { outra, esta }) {
  if (janela?.isConnected) return; const a = e.atual, sumiu = !a || a.lixo, h = a?.atualizadoEm ? new Date(a.atualizadoEm).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).replace(',', ' às') : '';
  janela = C.modal(sumiu ? '<h2>Este trabalho foi excluído em outra janela</h2><p>O que você mudou aqui ainda não foi gravado.</p>' : `<h2>Este trabalho mudou em outra janela</h2><p>O app está aberto em mais de uma janela, e a outra gravou este mesmo trabalho${h ? ` em ${h}` : ''}. O que você acabou de mudar aqui ainda não foi gravado.</p><p>Só uma das versões fica. Na dúvida, abra a da outra janela e refaça aqui a última mudança.</p>`,
    [{ t: sumiu ? 'Manter este trabalho' : 'Ficar com a desta janela', f: esta }, { t: sumiu ? 'Fechar o trabalho' : 'Abrir a da outra janela', prim: true, f: outra }]);
  janela.onclick = null;
}

// ---------- resgate: ao sair, o que falta gravar vai antes para uma memória pequena, que grava na hora. Se o aparelho fechar o app no meio, volta na próxima abertura ----------
const RESG = 'fmm-resgate'; let haResgate = false;
export function resgatar(l) {
  if (!l.length) return; const em = new Date().toISOString();
  try { localStorage.setItem(RESG, JSON.stringify(l.map(([g, o]) => [g, { ...o, atualizadoEm: em }, db.JANELA]))); haResgate = true; } catch { /* não coube: fica só a gravação normal */ }
}
export function soltarResgate() { if (haResgate) { localStorage.removeItem(RESG); haResgate = false; } }
const semVez = o => JSON.stringify({ ...o, atualizadoEm: '', vez: 0, por: '' });
export async function voltarResgate() {
  let l = null, n = 0, fora = 0; try { l = JSON.parse(localStorage.getItem(RESG)); } catch { /* cópia incompleta */ }
  for (const [g, o, jan] of l || []) {
    const a = await db.ler(g, o.id); if (a && ((a.atualizadoEm || '') >= o.atualizadoEm || semVez(a) === semVez(o))) continue;   // há algo mais novo, ou a gravação terminou a tempo
    if (g !== 'vistorias') { await db.gravar(g, o, true); n++; continue; }
    const daqui = !!jan && a?.por === jan;   // a última gravação foi da mesma janela que deixou o resgate: não é conflito
    try { await db.salvarVistoria(o, true, daqui); n++; } catch (e) { if (!db.ehConflito(e)) throw e; fora++; }   // outra janela gravou o mesmo laudo: vale o que está gravado
  }
  if (fora) setTimeout(() => C?.toast('A última mudança desta janela não voltou, porque o trabalho já tinha mudado em outra.', 7000), 900);
  localStorage.removeItem(RESG); return n;
}

// prepara e guarda uma foto ou imagem. Devolve o código dela, ou null se não deu (a pessoa já foi avisada)
export async function guardarFoto(f, max = 2000, av = andamento('Guardando a foto…'), calada = false, info = null) {
  try {
    let b; try { b = await db.prepararFoto(f, max, info); } catch (e) { console.error(e); if (!calada) C.toast('Esta foto não abriu. Escolha uma imagem JPG ou PNG.', 5000); return null; }
    const id = db.uid(); try { await db.salvarFoto(id, b); } catch (e) { naoGravou(e, 'A foto'); return calada ? false : null; } return id;
  } finally { if (!calada) av.fim(); }
}

// foto tirada agora, com "Local nas fotos" ligado e sem coordenadas no arquivo: o app pede o local e completa a foto já guardada
export function completarLocal(id, foto, achar) {
  pedirLocal().then(g => (Array.isArray(g) ? noTrabalho(id, v => { const f = achar(v); if (!f) return false; f.gps = g; }).then(ok => { if (ok) document.querySelector(`[data-qf="${foto}"]`)?.insertAdjacentText('beforeend', ' · com local'); }) : 0)).catch(() => 0);
}
// várias fotos para uma lista do trabalho. achar(v) devolve a lista dentro do trabalho; depois() redesenha a tela; cam: vieram da câmera; leg: legenda já escrita
export async function receberFotos(files, achar, depois, max = 2000, cam = false, leg = '', mais = {}) {
  const fs = [...files], id = C.v()?.id, onde = !!C.v()?.opcionais?.fotoLocal, volta = naTela(depois); if (!fs.length || !id) return;
  const av = andamento(fs.length > 1 ? `Guardando a foto 1 de ${fs.length}…` : 'Guardando a foto…'), novas = new Set(); let ruins = 0, i = 0;
  for (const f of fs) {
    if (i++) av.texto(`Guardando a foto ${i} de ${fs.length}…`);
    const dados = await dadosDaFoto(f, cam, onde), foto = await guardarFoto(f, max, av, true, dados.orig); if (foto === false) break; if (!foto) { ruins++; continue; }
    if (!await noTrabalho(id, v => { const l = achar(v); if (!l) return false; l.push({ id: foto, leg, ...dados, ...mais }); })) { await db.excluirFoto(foto); break; }   // a ficha foi excluída nesse meio-tempo
    novas.add(foto);
    if (cam && onde && !dados.gps) completarLocal(id, foto, v => achar(v)?.find(x => x.id === foto));
  }
  av.fim(); volta(); if (ruins) return C.toast(ruins === 1 ? 'Uma foto não abriu e ficou de fora. Use JPG ou PNG.' : `${ruins} fotos não abriram e ficaram de fora. Use JPG ou PNG.`, 6000);
  // chegou uma foto normal com a térmica do mesmo ponto: o app oferece juntar
  const v = C.v(), l = v?.id === id && max === 2000 ? achar(v) : null, n = acharPares(l).filter(p => p.some(x => novas.has(x))).length; if (n) C.toast(n > 1 ? `Há ${n} pares de foto normal e térmica.` : 'Há um par de foto normal e térmica.', 9000, { t: n > 1 ? 'Juntar os pares' : 'Juntar', f: () => juntarPares(achar, depois) });
}
// junta os pares achados numa lista, com "Desfazer". pega(v): a lista dentro do trabalho; refaz: redesenha a tela
export function juntarPares(pega, refaz, quais = null) {
  const v = C.v(), id = v?.id, l = v && pega(v), volta = naTela(refaz), des = (quais || acharPares(l)).map(([a, b]) => juntar(l, a, b)).filter(Boolean); if (!des.length) return;
  C.salvar(); volta(); C.toast(des.length > 1 ? `${des.length} pares juntos: cada um sai no documento lado a lado.` : 'Par junto: as duas saem no documento lado a lado.', 7000, { t: 'Desfazer', f: async () => { if (await noTrabalho(id, w => { const x = pega(w); return [...des].reverse().map(f => f(x)).some(Boolean); })) C.rota(); } });
}

// ---------- erros inesperados: a tela nunca fica em branco, e o registro ajuda a descobrir o motivo ----------
const LOG = 'fmm-erros';
export const errosGuardados = () => { try { return JSON.parse(localStorage.getItem(LOG)) || []; } catch { return []; } };
export const limparErros = () => localStorage.removeItem(LOG);
export function anotarErro(e, onde = '') {
  const m = String(e?.message || e || '').slice(0, 200); if (!m || /ResizeObserver loop/.test(m)) return;
  const l = errosGuardados(), tela = location.hash.replace(/\/[a-z0-9]{8,}(?=\/|$)/gi, '/…'), pilha = String(e?.stack || '').split('\n').find(x => /\/js\//.test(x))?.replace(/^.*\/js\//, '').replace(/\)$/, '') || '';   // só o nome do arquivo e a linha, sem dados do trabalho
  if (l[0]?.m === m && l[0].tela === tela) { l[0].n = (l[0].n || 1) + 1; l[0].em = new Date().toISOString(); } else l.unshift({ em: new Date().toISOString(), m, tela, pilha: [onde, pilha].filter(Boolean).join(' · ') });
  try { localStorage.setItem(LOG, JSON.stringify(l.slice(0, 20))); } catch { /* sem espaço */ }
}
addEventListener('error', e => anotarErro(e.error || e.message));
addEventListener('unhandledrejection', e => { anotarErro(e.reason, 'promessa'); if (e.reason?.gravacao) naoGravou(e.reason); });   // gravação que falhou sem ninguém tratar: a pessoa precisa saber
export function telaErro(e, denovo) {
  console.error(e); anotarErro(e, 'tela'); C.app.innerHTML = `${C.topo('Esta tela não abriu', '#/')}<main class="pad"><div class="cartao"><b>O que você já fez continua guardado</b><span>O app encontrou um problema ao montar esta tela.</span><span class="mini">Detalhe: ${C.esc(e?.message || 'sem descrição')}</span></div>
    <div class="acoes"><button class="btn prim grande" id="dn">Tentar de novo</button><a class="btn sec" href="#/">Ir para o início</a><a class="btn sec" href="#/copia">Fazer uma cópia de segurança</a></div></main>`;
  C.$('#dn').onclick = db.ligacaoCaiu(e) ? () => location.reload() : denovo;
}
