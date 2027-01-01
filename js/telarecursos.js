// Recursos técnicos da empresa (Preços › Recursos): o texto e as fotos que a proposta completa usa. E o modelo de propostas em arquivo, para levar a outro aparelho.
import * as db from './db.js';
import * as cfg from './config.js';
import * as G from './gestao.js';
import { recursosDe, meuRecurso, fotosRecursos } from './recursos.js';
import { MAX, TABELAS } from './cartao.js';
import { plural } from './analise.js';
import { esc, campo, area, chave, ligarCampos } from './campos.js';
import { guardarFoto, naTela } from './guarda.js';
import { daGestao, soLer } from './acesso.js';

const FORMATO = 'fmm-propostas-1';
const abertos = new Set();
const marcado = r => (r.para.length ? plural(r.para.length, 'serviço', 'serviços') : 'nenhum serviço');
// foto que uma proposta já enviada ainda usa não pode ser apagada
async function soltar(id, E) { if (fotosRecursos(E).includes(id)) return; if ((await db.listar('servicos')).some(s => JSON.stringify([s.enviado?.rec, s.prop]).includes(id))) return; await db.excluirFoto(id); }
// pagina(aba, corpo): a moldura de Preços
export function telaRecursos(C, pagina) {
  const E = cfg.ler(), l = recursosDe(E), re = () => { const y = scrollY; telaRecursos(C, pagina); scrollTo(0, y); }, { app } = C;
  pagina('recursos', `<p class="mini">Aparecem no capítulo "Metodologia" da proposta completa. Ligue só o que a empresa usa. Fotos suas, de trabalhos em que o imóvel e as pessoas não são identificados, ajudam o cliente a entender o serviço.</p>
    <div class="partes">${l.map(r => `<details class="mais" data-rq="${r.id}" ${abertos.has(r.id) ? 'open' : ''}><summary>${esc(r.t || 'Recurso sem nome')} <small>${[r.tem ? '' : 'não usa', r.fotos.length ? plural(r.fotos.length, 'foto', 'fotos') : r.tem ? 'sem foto' : ''].filter(Boolean).join(', ')}</small></summary><div class="form">
      <div class="chaves">${chave(r, 'tem', 'A empresa usa este recurso')}</div>${campo(r, 't', 'Nome')}${area(r, 'x', 'O que é e o que mostra ao cliente', 'rows="4"').replace('rows="2" ', '')}
      <div class="rec-f">${r.fotos.map(id => `<figure><img data-im="${id}" alt=""><button type="button" class="rem" data-fx="${id}" aria-label="Tirar a foto">🗑</button></figure>`).join('')}</div>${r.fotos.length < 2 ? `<label class="btn sec">+ Foto${r.fotos.length ? '' : ' (até duas)'}<input type="file" accept="image/*" data-ff hidden></label>` : ''}${r.fotos.length ? campo(r, 'leg', 'Legenda') : ''}
      <details class="mais"><summary>Já vem marcado em <small>${marcado(r)}</small></summary><div class="chips">${G.SERVICOS.filter(s => s.id !== 'outro').map(s => `<button type="button" class="chip ${r.para.includes(s.id) ? 'on' : ''}" aria-pressed="${r.para.includes(s.id)}" data-pa="${s.id}">${esc(s.t)}</button>`).join('')}</div></details>
      ${r.meu ? '<button type="button" class="btn sec perigo" data-rx>Excluir o recurso</button>' : (E.recursos || []).some(m => m.id === r.id && (m.t !== undefined || m.x !== undefined)) ? '<button type="button" class="btn link" data-rv>Voltar ao texto do app</button>' : ''}</div></details>`).join('')}</div>
    <button type="button" class="btn sec" data-rmais>+ Recurso</button>
    <h2>Modelo de propostas em arquivo</h2><p class="mini">Leva os textos, os recursos e as fotos para outro aparelho da empresa. Preços, clientes e dados bancários não vão.</p><div class="linha2 bts"><button type="button" class="btn sec" data-exp>Salvar o modelo</button>${daGestao() ? '<label class="btn sec">Trazer um modelo<input type="file" accept=".json,application/json" data-impm hidden></label>' : ''}</div>`);
  app.querySelectorAll('[data-rq]').forEach(d => {
    const r = l.find(x => x.id === d.dataset.rq), q = x => d.querySelector(x), poe = (k, v) => { meuRecurso(E, r.id)[k] = v; cfg.salvar(E); };
    d.addEventListener('toggle', e => { if (e.target !== d) return; if (d.open) abertos.add(r.id); else if (d.isConnected) abertos.delete(r.id); });
    ligarCampos(d, r, k => poe(k, r[k]), k => { if (k === 'tem' || k === 't') re(); });
    d.querySelectorAll('[data-pa]').forEach(b => { b.onclick = () => {   // muda no lugar: a lista fica aberta para marcar os outros
      const k = b.dataset.pa, on = !r.para.includes(k); r.para = on ? [...r.para, k] : r.para.filter(x => x !== k); poe('para', r.para); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.closest('details').querySelector('summary small').textContent = marcado(r); }; });
    d.querySelectorAll('[data-im]').forEach(i => C.urlFoto(i.dataset.im).then(u => { if (u) i.src = u; }));
    d.querySelectorAll('[data-fx]').forEach(b => { b.onclick = async () => { poe('fotos', r.fotos.filter(x => x !== b.dataset.fx)); await soltar(b.dataset.fx, E); re(); }; });
    if (q('[data-ff]')) q('[data-ff]').onchange = async e => { const f = e.target.files[0], volta = naTela(re); if (!f) return; const id = await guardarFoto(f, 1400); if (!id) return; poe('fotos', [...r.fotos, id]); if (!r.tem) poe('tem', true); volta(); };
    if (q('[data-rx]')) q('[data-rx]').onclick = () => C.confirmar(`Excluir "${r.t || 'este recurso'}"? As propostas já enviadas continuam com ele.`, 'Excluir', async () => { E.recursos = E.recursos.filter(m => m.id !== r.id); cfg.salvar(E); for (const id of r.fotos) await soltar(id, E); re(); });
    if (q('[data-rv]')) q('[data-rv]').onclick = () => { const m = meuRecurso(E, r.id); delete m.t; delete m.x; cfg.salvar(E); re(); };
  });
  app.querySelector('[data-rmais]').onclick = () => { const id = `r${db.uid()}`; (E.recursos ||= []).push({ id, t: '', x: '', fotos: [], para: [], tem: true }); cfg.salvar(E); abertos.add(id); re(); setTimeout(() => { const i = app.querySelector(`[data-rq="${id}"] [data-f="t"]`); i?.scrollIntoView({ block: 'center' }); i?.focus({ preventScroll: true }); }, 60); };
  app.querySelector('[data-exp]').onclick = async () => { try { C.entregar(await modeloEmArquivo(E), 'Modelo de propostas.json'); } catch (e) { C.toast(`Não foi possível salvar: ${e.message}`, 5000); } };
  if (app.querySelector('[data-impm]')) app.querySelector('[data-impm]').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (f) trazerModelo(C, f, re); };
  soLer(app.querySelector('main'), 'recursos', '[data-exp]');
}

// ---------- modelo em arquivo ----------
const b64 = b => new Promise((ok, erro) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.onerror = () => erro(r.error); r.readAsDataURL(b); });
export async function modeloEmArquivo(E = cfg.ler()) {
  const fotos = {}; for (const id of fotosRecursos(E)) { const b = await db.lerFoto(id); if (b) fotos[id] = { tipo: b.type || 'image/jpeg', b64: await b64(b) }; }
  return new Blob([JSON.stringify({ formato: FORMATO, em: new Date().toISOString(), propostas: E.propostas || {}, recursos: E.recursos || [], fotos })], { type: 'application/json' });
}
// lê e confere o arquivo. O que ele traz: textos por serviço, textos comuns, recursos, fotos e, se houver, as taxas do cartão, as parcelas sem juros e o desconto do PIX
export async function lerModelo(f) {
  let d; try { d = JSON.parse(await f.text()); } catch { throw new Error('O arquivo não pôde ser lido.'); } if (d?.formato !== FORMATO) throw new Error('Este arquivo não é um modelo de propostas do app.');
  // só entra o que tem o formato esperado. O resto do arquivo é ignorado
  const ob = x => (x && typeof x === 'object' && !Array.isArray(x) ? x : {}), li = x => (Array.isArray(x) ? x : []), tx = x => typeof x === 'string' && x.length < 20000, cod = x => typeof x === 'string' && /^[\w-]{1,60}$/.test(x), serv = {}, com = {};
  for (const [k, v] of Object.entries(ob(d.propostas))) { if (tx(v)) com[k] = v; else if (G.SERVICOS.some(s => s.id === k)) { const o = Object.fromEntries(Object.entries(ob(v)).filter(([, y]) => tx(y))); if (Object.keys(o).length) serv[k] = o; } }
  const rec = li(d.recursos).filter(r => cod(r?.id)).map(r => ({ id: r.id, ...Object.fromEntries(['t', 'x', 'leg'].filter(k => tx(r[k])).map(k => [k, r[k]])), ...(typeof r.tem === 'boolean' ? { tem: r.tem } : {}), ...(cod(r.dep) ? { dep: r.dep } : {}), ...(Array.isArray(r.para) ? { para: r.para.filter(k => G.SERVICOS.some(s => s.id === k)) } : {}), fotos: li(r.fotos).filter(cod).slice(0, 2) }));
  const usadas = new Set(rec.flatMap(r => r.fotos)), fotos = Object.fromEntries(Object.entries(ob(d.fotos)).filter(([k, x]) => usadas.has(k) && /^image\/(jpeg|png|webp)$/.test(x?.tipo || '') && /^[A-Za-z0-9+/=\s]+$/.test(x?.b64 || '')));
  const taxas = Object.fromEntries(TABELAS.map(([k]) => [k, li(ob(d.taxas)[k]).slice(0, MAX).map(x => (x > 0 && x < 0.4 ? Number(x) : 0))]).filter(([, l]) => l.some(Boolean))), pc = Math.round(Number(d.parcelas)), px = Number(d.pix);
  return { serv, com, rec, fotos, nf: Object.keys(fotos).length, taxas: Object.keys(taxas).length ? taxas : null, parcelas: pc >= 1 && pc <= MAX ? pc : 0, pix: px > 0 && px < 0.5 ? px : 0 };
}
export async function aplicarModelo(m, E = cfg.ler()) {
  const P = (E.propostas ||= {}); for (const [k, o] of Object.entries(m.serv)) P[k] = { ...(P[k] || {}), ...o }; Object.assign(P, m.com);
  const novo = {}; for (const r of m.rec) for (const id of r.fotos) { const x = m.fotos[id]; if (!x || novo[id]) continue; const b = await (await fetch(`data:${x.tipo};base64,${x.b64}`)).blob(), n = db.uid(); await db.salvarFoto(n, b); novo[id] = n; }
  const velhas = []; for (const r of m.rec) { const a = meuRecurso(E, r.id); velhas.push(...(a.fotos || [])); Object.assign(a, r, { fotos: r.fotos.map(id => novo[id]).filter(Boolean) }); }
  if (m.taxas || m.parcelas || m.pix) { const pr = G.precos(E); E.precos = { ...pr, taxas: { ...pr.taxas, ...(m.taxas || {}) }, ...(m.parcelas ? { parcelas: m.parcelas } : {}), ...(m.pix ? { pix: m.pix } : {}) }; }
  cfg.salvar(E); for (const id of velhas) await soltar(id, E);
}
export async function trazerModelo(C, f, re) {
  let m; try { m = await lerModelo(f); } catch (e) { return C.modal(`<h2>Não foi possível abrir o modelo</h2><p>${esc(e.message)}</p>`, [{ t: 'Fechar', prim: true, f: () => {} }]); }
  const ks = Object.keys(m.serv);
  C.modal(`<h2>Trazer este modelo?</h2><ul class="lista-s">${ks.length ? `<li>Textos de ${plural(ks.length, 'serviço', 'serviços')}: ${esc(ks.map(k => G.tipoServ(k).t.toLowerCase()).join(', '))}</li>` : ''}${Object.keys(m.com).length ? '<li>Apresentação, prazo e condições gerais</li>' : ''}${m.rec.length ? `<li>${plural(m.rec.length, 'recurso técnico', 'recursos técnicos')}, com ${plural(m.nf, 'foto', 'fotos')}</li>` : ''}${m.parcelas > 1 || m.pix ? `<li>Pagamento: ${[m.parcelas > 1 && `cartão em até ${m.parcelas} vezes sem juros`, m.pix && `${G.n1(m.pix * 100)}% de desconto no PIX à vista`].filter(Boolean).join(' e ')}</li>` : ''}${m.taxas ? '<li>Taxas do cartão, para você conferir</li>' : ''}</ul><p>Os textos que já estão no app nessas partes serão trocados. As propostas já enviadas não mudam.</p>`,
    [{ t: 'Cancelar', f: () => {} }, { t: 'Trazer', prim: true, f: async () => { try { await aplicarModelo(m); C.toast('Modelo de propostas atualizado.', 3500); } catch (e) { C.toast(`Não foi possível trazer: ${e.message}`, 6000); } re(); } }]);
}
