// Mesa de testes: deixa no console tudo o que as rodadas usam, com um comando só. Uso, com o app aberto: await import('/dev/mesa.js')
// pilha: erros da página, com a tela e a linha · lk(seletor): toca e espera · larg(): quanto a tela passa da largura · fazPdf(id): o PDF de um laudo · rodar(promessa): guarda o resultado em rr
import './ajuda.js';
import * as T40 from './teste_v40.js';
import * as T43 from './teste_v43.js';
import * as T44 from './teste_v44.js';
import * as Au from './auditoria.js';
import * as Lp from './ler_pdf.js';
import * as PDF from '../js/pdf.js';
import * as db from '../js/db.js';
const w = window, corta = s => String(s || '').split('\n').slice(0, 6).join(' | ');
if (!w.pilha) {
  w.pilha = []; addEventListener('unhandledrejection', e => w.pilha.push([location.hash, corta(e.reason?.stack || e.reason)]));
  addEventListener('error', e => w.pilha.push([location.hash, e.message, `${e.filename}:${e.lineno}`]));
}
Object.assign(w, { T40, T43, T44, Au, Lp, PDF, rr: null });
T40.semSair();   // nada de abrir o WhatsApp, baixar arquivo nem mexer na área de transferência
w.$q = (s, r) => (r || document).querySelector(s); w.$$q = (s, r) => [...(r || document).querySelectorAll(s)];
w.larg = () => Math.max(0, document.documentElement.scrollWidth - innerWidth);
w.lk = async (s, ms = 500) => { const e = typeof s === 'string' ? w.$q(s) : s; if (!e) throw new Error(`não achei ${s}`); e.click(); await w.pausa(ms); };
w.b64 = async b => { const u = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
w.fazPdf = async (id, op = {}) => { const v = typeof id === 'string' ? await db.lerVistoria(id) : id, r = await PDF.gerarPDF(v, { lerFoto: db.lerFoto, ...op }); return r.blob || r; };
w.rodar = p => { w.rr = null; const t = performance.now(); p.then(r => { w.rr = r ?? { fim: true }; }).catch(e => { w.rr = { e: e.stack, h: location.hash }; }).finally(() => { w.tempo = Math.round(performance.now() - t); }); };
w.nota = () => JSON.stringify([w.rr && { e: w.rr.e, certos: w.rr.certos, erros: w.rr.erros, paginas: w.rr.paginas, ms: w.tempo }, w.pilha]);
// várias provas, uma depois da outra: fila([['nome', f], …]). O resultado de cada uma vai para "reg" à medida que termina
w.fila = async l => {
  w.reg = []; const n0 = w.pilha.length;
  for (const [n, f] of l) { const t = performance.now(); try { const q = await f(); w.reg.push([n, typeof q === 'string' ? q : Array.isArray(q) ? q.filter(x => !String(x).startsWith('ok')).slice(0, 6).concat(q.length) : q?.certos ?? q?.ok ?? '?', (q?.erros || []).slice(0, 6), Math.round((performance.now() - t) / 1000)]); } catch (e) { w.reg.push([n, 'parou', String(e.stack).slice(0, 400), location.hash]); } }
  w.reg.push(`fim, ${w.pilha.length - n0} erro(s) na página`);
};
w.placar = () => `${location.hash}\n${w.reg.map(x => JSON.stringify(x)).join('\n')}\n${JSON.stringify(w.pilha.slice(-4))}`;
