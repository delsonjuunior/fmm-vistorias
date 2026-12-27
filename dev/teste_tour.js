// Confere o tutorial de cada tela, pelo console, com o app aberto:
//   await import('/dev/ajuda.js'); const Y = await import('/dev/teste_tour.js'); await Y.preparar(); await Y.passar()
// passar(): abre cada tela, confere se cada passo acha o item dele e se o destaque e o cartão cabem na janela, sem um cobrir o outro.
import * as db from '../js/db.js';
import * as cfg from '../js/config.js';
import * as Tour from '../js/tour.js';
import { TUT, endereco } from '../js/tutoriais.js';
import { abreTela } from '../js/acesso.js';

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
  await (await import('./teste_v44.js')).exemplos();
  const E = cfg.ler(); E.modelos = [{ id: 't42-m', itemId: 'x', titulo: 'Piso com som cavo', descricao: 'Texto de exemplo.', requisito: '' }]; if (!E.layouts?.length) E.layouts = [{ id: 't42-lay', nome: 'Meu layout' }]; E.precos.serv.receb = { piso: 900, m2: 9, prazo: 7, hBase: 6, hM2: 0.02 }; cfg.salvar(E);
  return (await dados()).trabs.length;
}
// telas com um exemplo certo, e outras telas do mesmo tutorial: juntas, precisam mostrar todos os passos
const FIXO = { 'v-loc': '#/v/t44-locs', 'v-amb-loc': '#/v/t44-locs/a/t44-loce-a0', 'v-nc-loc': '#/v/t44-locs/nc/t44-locs-n5', 't-ensaio': '#/v/t44-piscina/ensaios/e1', 't-relato': '#/v/t44-piscina/relato', 't-conc-inv': '#/v/t44-piscina/conc', 'serv-vis': '#/s/t44-ex1/visita', 'serv-guia': '#/s/t44-ex3/guia' };
export const TAMBEM = [['serv', '#/s/t44-ex1'], ['serv', '#/s/t44-ex2'], ['serv', '#/s/t44-ex3'], ['v-loc', '#/v/t44-loce'], ['v-dados', '#/v/t44-loce/dados'], ['v-dados', '#/v/t44-locs/dados'], ['v-dados', '#/v/t44-auto/dados'], ['v-amb-loc', '#/v/t44-loce/a/t44-loce-a0'], ['v-nc-loc', '#/v/t44-locs/nc/t44-loce-n1'], ['t-relato', '#/v/t42-inv/relato'], ['t-conc-insp', '#/v/t44-auto/conc'], ['t-plano', '#/v/t35-inspecao-cheio/plano'], ['t-terapia', '#/v/t44-piscina/terapia'], ['v-rec', '#/v/t35-recebimento-parte'], ['v-nc', '#/v/t42-fotos/nc/{1}'], ['v-nc-tec', '#/v/t44-piscina/nc/t44-piscina-n1'], ['v-materiais', '#/v/t41-compra/materiais']];
export async function onde(k, D) {
  if (k === 'emp-layout-ed') return `#/empresa/layout/${cfg.ler().layouts?.[0]?.id || 'fmm'}`; if (k === 'v-arq') return D.trabs.some(x => x.id === 't42-arq') ? '#/v/t42-arq' : '';
  // o laudo que tem mais partes daquela tela: recebimento em andamento, com fotos quando o tutorial fala delas, e a inspeção nas fichas com análise
  if (FIXO[k] && !endereco(k, D)) return ''; if (FIXO[k]) return FIXO[k];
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
// uma tela: abre, espera o tutorial certo e anda por ele. Devolve { n passos vistos, faltam, out defeitos, tela }
export async function umaTela(k, h, { espera = 260, tela = 350 } = {}) {
  location.hash = h; for (let i = 0; i < 40 && document.querySelector('.topo [data-tour]')?.dataset.tour !== k; i++) await new Promise(s => setTimeout(s, 100)); for (let i = 0; i < 150 && document.querySelector('#ger:not([hidden])'); i++) await new Promise(s => setTimeout(s, 100));   // o app só chama o tutorial depois que o PDF fica pronto
  await new Promise(s => setTimeout(s, tela)); const certo = document.querySelector('.topo [data-tour]')?.dataset.tour, faltam = TUT[k].p.filter(p => p[0] && !Tour.achar(p).length).map(p => p[1]);
  const some = TUT[k].p.filter(p => p[0] && Tour.achar(p).some(e => e.checkVisibility && !e.checkVisibility())).map(p => `${p[1]}: item escondido, dentro de um cartão recolhido`);
  if (!Tour.mostrar(k)) return { h, tela: certo || 'sem o ?', n: 0, faltam, out: ['não abriu'] }; const r = await andar(espera); return { h, tela: certo || 'sem o ?', faltam, ...r, out: [...some, ...r.out] };
}
// os tutoriais com mais de uma tela de exemplo: defeitos de cada uma e passos que não aparecem em nenhuma
export async function novos({ so = null, ...op } = {}) {
  const D = await dados(), st = document.createElement('style'), viu = {}, ruins = []; st.textContent = '.tour *{transition:none!important}'; document.head.append(st); Tour.pausar();
  const l = [...Object.keys(FIXO).map(k => [k, FIXO[k]]), ...TAMBEM, ...['t-entrega', 't-mudou', 't-conc-loc', 'v-materiais', 'nova', 'v-caut', 'v-insp', 'v-inv', 'v-compra', 'v-par', 't-reparos'].map(k => [k, ''])].filter(([k]) => !so || so.includes(k));
  for (const [k, x] of l) {
    const h = (x || await onde(k, D)).replace('{1}', (await db.lerVistoria('t42-fotos'))?.ncs?.[0]?.id || ''); if (!h || h.endsWith('/')) { ruins.push(`${k}: sem endereço`); continue; }
    const r = await umaTela(k, h, op); if (r.tela !== k) ruins.push(`${k} em ${h}: a tela tem ${r.tela}`); if (r.out.length) ruins.push(`${k} em ${h}: ${r.out.join('; ')}`);
    viu[k] ??= new Set(TUT[k].p.map(p => p[1])); viu[k] = new Set(r.faltam.filter(t => viu[k].has(t)));
  }
  st.remove(); return { telas: l.length, ruins, nunca: Object.fromEntries(Object.entries(viu).filter(([, s]) => s.size).map(([k, s]) => [k, [...s]])) };
}
// regras, sem tela: títulos únicos, só o que é novo para quem já viu, e o tutorial certo para cada endereço
export async function regras() {
  let certos = 0; const erros = [], ve = (n, ok, d = '') => { if (ok) certos++; else erros.push(`${n} ${typeof d === 'string' ? d : JSON.stringify(d)}`); }, K = 'fmm-tutoriais', antes = localStorage.getItem(K), T = await import('../js/tutoriais.js'), grava = o => localStorage.setItem(K, JSON.stringify(o));
  for (const [k, x] of Object.entries(TUT)) { const t = x.p.map(p => p[1]); ve(`${k}: títulos únicos`, new Set(t).size === t.length, t); ve(`${k}: grupo existe`, T.GRUPOS_TUT.some(g => g[0] === x.g)); ve(`${k}: tem título e passos`, !!x.t && x.p.length > 0); for (const p of x.p) { const s = Tour.textoDo(p); ve(`${k}: texto de ${p[1]}`, typeof s === 'string' && s.length > 14 && s.length < 215 && /[.:?!"]$/.test(s) && !/undefined|—/.test(s), `${s.length} ${s}`); } }
  try {
    grava({ v: { serv: 1, 'v-loc': 1 } }); const novo = k => TUT[k].p.filter(p => p[3]?.novo).map(p => p[1]); ve('quem viu na 4.2 já conhece a tela', Tour.viu('serv')); ve('o serviço tem novidades', novo('serv').length === 4, novo('serv')); grava({ v: {} }); ve('sem nada visto', !Tour.viu('serv') && Tour.quantosViu() === 0);
    grava({ v: { serv: TUT.serv.p.slice(0, 2).map(p => p[1]) } }); ve('lista de títulos', Tour.viu('serv') && Tour.quantosViu() === 1); grava({ off: true, v: { serv: 1 } }); ve('desligado continua desligado', !Tour.ligado());
  } finally { if (antes === null) localStorage.removeItem(K); else localStorage.setItem(K, antes); }
  const L = { tipoLaudo: 'locacao' }, de = (h, v = null) => T.telaDe(h.split('/'), v);
  for (const [h, v, k] of [['v/x', L, 'v-loc'], ['v/x/a/y', L, 'v-amb-loc'], ['v/x/a/y/gerais', L, 'v-gerais'], ['v/x/nc/y', L, 'v-nc-loc'], ['v/x/entrega', L, 't-entrega'], ['v/x/mudou', L, 't-mudou'], ['v/x/conc', L, 't-conc-loc'], ['v/x/materiais', { tipoLaudo: 'inspecao' }, 'v-materiais'], ['v/x/a/y', { tipoLaudo: 'recebimento' }, 'v-amb'], ['v/x/nc/y', { tipoLaudo: 'cautelar' }, 'v-nc'], ['v/x/nc/y', { tipoLaudo: 'compra' }, 'v-nc-tec'], ['s/x/guia', null, 'serv-guia'], ['s/x/visita', null, 'serv-vis'], ['s/x/prazos', null, 'serv'], ['s/x', null, 'serv'], ['gestao/agenda/mes', null, 'agenda-mes'], ['gestao/agenda/2027-01', null, 'agenda-mes'], ['gestao/agenda/2027-01-05', null, 'agenda'], ['gestao/agenda/semana', null, 'agenda'], ['gestao/agenda/lista', null, 'agenda-lista'], ['gestao/agenda/google', null, 'agenda-google'], ['conta', null, 'conta'], ['conta/preparar', null, 'conta-preparar'], ['conta/ligar/abc', null, ''], ['empresa/equipe', null, 'emp-equipe'],
    ['usuarios', null, 'usuarios'], ['usuarios/novo', null, 'usuario-novo'], ['usuarios/x', null, 'usuario'], ['usuarios/x/acesso', null, 'usuario-novo'], ['usuarios/x/dados', null, ''], ['usuarios/historico', null, ''], ['empresas', null, 'empresas'], ['empresas/nova', null, 'empresa-nova'], ['empresas/x', null, 'empresa-uma'], ['empresas/x/plano', null, 'empresa-nova'], ['empresas/x/dados', null, ''],
    ['empresas/x/u', null, 'usuarios'], ['empresas/x/u/novo', null, 'usuario-novo'], ['empresas/x/u/y', null, 'usuario'], ['empresas/x/u/y/acesso', null, 'usuario-novo'], ['empresas/x/u/historico', null, ''], ['entrar', null, ''], ['entrar/primeiro', null, '']]) ve(`tutorial de ${h}`, de(h, v) === k, de(h, v));
  // endereço: cada um acha um exemplo que serve, e nada quando não há
  const S = { id: 's1', tipo: 'receb', etapa: 'fechado' }, V = (id, t, x = {}) => ({ id, tipoLaudo: t, ambientes: [{ id: `${id}a`, tipo: 'Q' }], ncs: [{ id: `${id}n` }], ...x }), D = (trabs = [], servicos = []) => ({ trabs, servicos, clientes: [], lancamentos: [], demandas: [], visitas: [] });
  const sai = V('ls', 'locacao', { loc: { fase: 'sai', ent: { id: 'le' } }, ncs: [{ id: 'lsn1' }, { id: 'lsn2', mud: { k: 'dano' } }] }), ent = V('le', 'locacao', { loc: { fase: 'ent' } });
  for (const [k, d, e] of [['v-loc', D([ent]), '#/v/le'], ['t-mudou', D([ent, sai]), '#/v/ls/mudou'], ['t-mudou', D([ent]), ''], ['v-nc-loc', D([sai]), '#/v/ls/nc/lsn2'], ['v-amb', D([sai, V('r', 'recebimento')]), '#/v/r/a/ra'], ['v-amb', D([sai]), ''], ['v-nc', D([sai, V('r', 'recebimento')]), '#/v/r/nc/rn'], ['v-dados', D([sai]), '#/v/ls/dados'], ['v-materiais', D([V('i', 'inspecao'), V('j', 'inspecao', { ncs: [{ id: 'jn', tec: { trs: ['x'] } }] })]), '#/v/j/materiais'], ['v-materiais', D([V('i', 'inspecao')]), ''], ['serv-vis', D([], [S]), ''], ['serv-vis', D([], [S, { id: 's2', tipo: 'orient' }]), '#/s/s2/visita'], ['serv-guia', D([], [{ id: 's3', tipo: 'assist' }]), ''], ['serv-guia', D([], [S]), '#/s/s1/guia']]) ve(`endereço de ${k}`, endereco(k, d) === e, [endereco(k, d), e]);
  return { certos, erros };
}
export async function passar({ so = null, espera = 260, tela = 350 } = {}) {
  const D = await dados(), r = {}, st = document.createElement('style'); st.textContent = '.tour *{transition:none!important}'; document.head.append(st); Tour.pausar();   // sem a animação, a medida é a da posição final
  for (const k of Object.keys(TUT)) {
    if (so && !so.includes(k)) continue; if (TUT[k].h && !abreTela(TUT[k].h)) continue; const h = await onde(k, D); if (!h) { r[k] = 'sem endereço'; continue; }   // Usuários e Empresas clientes só abrem com a conta: contaTutoriais() passa por elas
    const { tela: certo, n, faltam, out } = await umaTela(k, h, { espera, tela }); if (certo !== k || faltam.length || out.length) r[k] = { h, ...(certo !== k ? { tela: certo } : {}), n, ...(faltam.length ? { faltam } : {}), ...(out.length ? { out } : {}) };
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
