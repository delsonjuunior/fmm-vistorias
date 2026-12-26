// Confere o tutorial de cada tela, pelo console, com o app aberto:
//   await import('/dev/ajuda.js'); const Y = await import('/dev/teste_tour.js'); await Y.preparar(); await Y.passar()
// passar(): abre cada tela, confere se cada passo acha o item dele e se o destaque e o cartão cabem na janela, sem um cobrir o outro.
import * as db from '../js/db.js';
import * as cfg from '../js/config.js';
import * as Tour from '../js/tour.js';
import { TUT, endereco } from '../js/tutoriais.js';

const recente = (a, b) => String(b.atualizadoEm || b.criadoEm || '').localeCompare(String(a.atualizadoEm || a.criadoEm || ''));
export async function dados() {
  const D = { trabs: (await db.listarVistorias()).sort(recente) };
  for (const s of ['clientes', 'servicos', 'lancamentos', 'demandas', 'visitas']) D[s] = (await db.listar(s)).sort(recente); return D;
}
// carteira e laudos fictícios com tudo o que os tutoriais mostram
export async function preparar() {
  const T = await import('./teste_v42.js'), T35 = await import('./teste_v35.js'), T40 = await import('./teste_v40.js'), T41 = await import('./teste_v41.js');
  const T43 = await import('./teste_v43.js'); T40.semSair?.(); if (!(await db.lerVistoria('t35-patologia-cheio'))) await T35.semear(); if (!(await db.ler('servicos', 't40-s1'))) await T40.semear(); await T.semear(); await T43.semear();
  const f = await T35.comFotos('recebimento', { fotosImovel: true }); f.id = 't42-fotos'; f.ambientes[0].fotos = [...f.fotosImovel]; f.planta = { id: f.fotosImovel[0].id }; await db.salvarVistoria(f, false, true); await T41.gravar(await T41.compra()); await T41.gravar(await T41.parecer('par')); await T41.gravar(await T41.parecer('ass'));
  const w = JSON.parse(JSON.stringify(await db.lerVistoria('t35-patologia-cheio'))); Object.assign(w, { id: 't42-inv', relato: 'Apareceu uma mancha no teto do banheiro em outubro.', atualizadoEm: new Date().toISOString() });
  w.invest.temas = ['umi']; w.invest.tri = { umi: { quando: ['uso'], onde: ['box'] } }; w.invest.ens = [{ id: 't42-e1', tp: 'umid', nome: '', ambId: w.ambientes[0].id, ncs: [], data: '2026-12-20', instr: '', quem: '', pts: [{ p: 'Centro da mancha', v: '92' }], res: 'Leituras altas no centro.', lim: '', fotos: [] }];
  await db.salvarVistoria(w, false, true);
  // um laudo arquivado, um excluído, um modelo de ficha e uma tabela de preços
  const q = JSON.parse(JSON.stringify(await db.lerVistoria('t35-recebimento-cheio'))); Object.assign(q, { id: 't42-arq', arq: { em: new Date().toISOString(), n: 2, nome: 'Fotos do laudo.zip' } }); await db.salvarVistoria(q, false, true);
  Object.assign(q, { id: 't42-lixo', arq: null, lixo: new Date().toISOString() }); await db.salvarVistoria(q, false, true);
  const E = cfg.ler(); E.modelos = [{ id: 't42-m', itemId: 'x', titulo: 'Piso com som cavo', descricao: 'Texto de exemplo.', requisito: '' }]; if (!E.layouts?.length) E.layouts = [{ id: 't42-lay', nome: 'Meu layout' }]; E.precos.serv.receb = { piso: 900, m2: 9, prazo: 7, hBase: 6, hM2: 0.02 }; cfg.salvar(E);
  return (await dados()).trabs.length;
}
export async function onde(k, D) {
  if (k === 'emp-layout-ed') return `#/empresa/layout/${cfg.ler().layouts?.[0]?.id || 'fmm'}`; if (k === 'v-arq') return D.trabs.some(x => x.id === 't42-arq') ? '#/v/t42-arq' : '';
  // o laudo que tem mais partes daquela tela: recebimento em andamento, com fotos quando o tutorial fala delas, e a inspeção nas fichas com análise
  const id = { 'v-gerais': 't42-fotos', 'v-fotos': 't42-fotos', 'v-arrumar': 't42-fotos', 'v-nc-tec': 't35-inspecao-cheio', 't-causas': 't42-inv' }[k] || 't35-recebimento-parte', v = D.trabs.find(x => x.id === id);
  if (k === 'v-arrumar') return v ? `#/v/${id}/arrumar/imovel` : ''; if (k === 'v-croqui' && !endereco(k, D)) { location.hash = '#/nova'; await new Promise(s => setTimeout(s, 600)); document.querySelector('[data-tl="croqui"]').click(); await new Promise(s => setTimeout(s, 900)); return location.hash; }
  return (v && /\{(v|tec)\}/.test(TUT[k].h) && endereco(k, { ...D, trabs: [v] })) || endereco(k, D);
}
const dentro = r => r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1;
const cobre = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2;
// percorre o tutorial aberto e devolve os defeitos de posição
export async function andar(espera = 260) {
  const out = []; let n = 0;
  while (document.querySelector('.tour') && n < 14) {
    await new Promise(r => setTimeout(r, espera)); const t = document.querySelector('.tour'), c = t.querySelector('.tour-c').getBoundingClientRect(), l = t.querySelector('.tour-l').getBoundingClientRect(), nome = t.querySelector('b').textContent, so = t.classList.contains('so');
    if (!dentro(c)) out.push(`${nome}: cartão fora da janela`); if (!so && !dentro(l)) out.push(`${nome}: destaque fora da janela`); if (!so && cobre(c, l)) out.push(`${nome}: cartão cobre o destaque`); if (!so && l.height < 8) out.push(`${nome}: destaque sem altura`);
    if (c.height > innerHeight * 0.6) out.push(`${nome}: cartão alto demais`); n++; t.querySelector('[data-tr="p"]').click();
  }
  return { n, out };
}
export async function passar({ so = null, espera = 260, tela = 350 } = {}) {
  const D = await dados(), r = {}, st = document.createElement('style'); st.textContent = '.tour *{transition:none!important}'; document.head.append(st); Tour.pausar();   // sem a animação, a medida é a da posição final
  for (const k of Object.keys(TUT)) {
    if (so && !so.includes(k)) continue; const h = await onde(k, D); if (!h) { r[k] = 'sem endereço'; continue; }
    location.hash = h; for (let i = 0; i < 40 && document.querySelector('.topo [data-tour]')?.dataset.tour !== k; i++) await new Promise(s => setTimeout(s, 100)); for (let i = 0; i < 150 && document.querySelector('#ger:not([hidden])'); i++) await new Promise(s => setTimeout(s, 100));   // o app só chama o tutorial depois que o PDF fica pronto
    await new Promise(s => setTimeout(s, tela)); const certo = document.querySelector('.topo [data-tour]')?.dataset.tour, faltam = TUT[k].p.filter(p => p[0] && !Tour.achar(p).length).map(p => p[1]);
    if (!Tour.mostrar(k)) { r[k] = `não abriu em ${h}`; continue; } const { n, out } = await andar(espera);
    if (certo !== k || faltam.length || out.length) r[k] = { h, ...(certo !== k ? { tela: certo || 'sem o ?' } : {}), n, ...(faltam.length ? { faltam } : {}), ...(out.length ? { out } : {}) };
  }
  return r;
}
// lista cada passo com o começo do que fica destacado, para reler o texto ao lado do item: await Y.ler(['inicio', 'nova'])
export async function ler(ks, tela = 450) {
  const D = await dados(), out = []; Tour.pausar();
  for (const k of ks) {
    const h = await onde(k, D); if (!h) continue; location.hash = h; for (let i = 0; i < 40 && document.querySelector('.topo [data-tour]')?.dataset.tour !== k; i++) await new Promise(s => setTimeout(s, 100)); await new Promise(s => setTimeout(s, tela));
    out.push(`## ${k} ${h}`); for (const p of TUT[k].p) { const l = Tour.achar(p), t = l.map(e => (e.innerText || e.getAttribute('aria-label') || e.placeholder || e.id || '').trim()).join(' + ').replace(/\s+/g, ' '); out.push(`${p[1]} | ${Tour.textoDo(p, l[0])} => ${l.length ? t.slice(0, 90) || `<${l[0].tagName}>` : '(não há)'}`); }
  }
  return out;
}
