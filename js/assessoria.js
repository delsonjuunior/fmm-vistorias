// Assessoria condominial: regras das demandas, das visitas do mês e do que o condomínio pode ver.
// As telas estão em telaassessoria.js e telavisita.js; o relatório, em pdfassessoria.js. Base: ABNT NBR 5674 (gestão da manutenção) e NBR 16747 (prioridades). Textos próprios.
// Só paraCondominio(), no fim deste arquivo, monta o que sai do app: o campo que não passa por ela não chega ao condomínio.
import * as db from './db.js';
import { hojeISO, maisDias, maisMeses, maisUteis, entre, diaDe, dataBR, nomeMes, mudarEtapa } from './gestao.js';
import { nomeCli, nomeEd, responsavel, papelTxt, docsDoEd, cheio } from './clientes.js';
import { planoDeAcao, limiteDe, sisDe, ehInsp, plural } from './analise.js';
import { rotuloNum, nomeAmb, fotoLaudo } from './laudo.js';
import { GRUPOS_INSPECAO } from './roteiro-inspecao.js';
import { nomeTipo, JUDICIAIS } from './parecer.js';

const mai = t => String(t || '').replace(/^./, c => c.toUpperCase()), dia = d => dataBR(d).slice(0, 5);

// ---------- contrato ----------
export const ehAssess = s => s?.tipo === 'assess';
export const ativo = s => ehAssess(s) && ['fechado', 'execucao'].includes(s.etapa);
// resp1 e resp: dias úteis para responder com e sem risco. ult: último número de demanda usado. fora e meus: o roteiro da visita deste prédio
// sem: partes tiradas do relatório. envios: os relatórios guardados; as "marcas" de cada um dizem como as demandas estavam nele, para o seguinte mostrar o que mudou
const AJUSTES = { resp1: 1, resp: 5, art: '', regras: null, texto: '', ult: 0, fora: [], meus: [], sem: [], envios: [] };
export const ajustes = s => ({ ...AJUSTES, ...(s?.assess || {}) });
// lista do contrato que pode ser mudada (fora, meus, sem, envios): as de cima são só o ponto de partida
export const listaDe = (s, k) => { s.assess ||= {}; return (s.assess[k] ||= []); };
export const predioDe = (s, c) => { const l = c?.edifs || []; return l.find(e => e.id === s?.edId) || (l.length === 1 ? l[0] : null); };
// "FMM Engenharia" vira "FMM": cabe nos botões
export const sigla = E => { const n = String(E?.nome || '').trim(), p = n.split(/\s+/)[0]; return p.length > 2 ? p : n || 'Empresa'; };
export const nomePredio = (s, c) => { const e = predioDe(s, c); return e ? nomeEd(e) : c ? nomeCli(c) : 'Prédio sem nome'; };

// ---------- demandas ----------
export const ETAPAS_D = [['receb', 'Recebida'], ['analise', 'Análise'], ['prop', 'Propostas'], ['aprov', 'Aprovação'], ['obra', 'Obra'], ['conf', 'Conferida']];
export const passoD = k => Math.max(0, ETAPAS_D.findIndex(e => e[0] === k));
export const nomeEtapaD = k => ETAPAS_D[passoD(k)][1];
export const PRIOS = {
  1: ['Agir primeiro', 'Traz risco para as pessoas, pode parar um sistema ou encarece muito com a espera.'],
  2: ['Orçar neste ano', 'Atrapalha parte do uso, sem risco imediato.'],
  3: ['Planejar', 'Pode esperar sem prejuízo para a segurança nem para a durabilidade.'],
};
export const ORIGENS_D = [['sind', 'Pedido do condomínio'], ['visita', 'Visita técnica'], ['laudo', 'Laudo'], ['doc', 'Documento'], ['reforma', 'Reforma de unidade'], ['nossa', 'Observação da equipe']];
// ao mudar de etapa, o app sugere com quem fica e o que falta. A pessoa confirma ou troca
export const SUGESTAO = {
  receb: { com: 'nos', falta: 'analisar o pedido' }, analise: { com: 'nos', falta: 'ver o local e definir a solução' }, prop: { com: 'nos', falta: 'pedir e comparar as propostas' },
  aprov: { com: 'cond', falta: 'decidir e contratar' }, obra: { com: 'emp', falta: 'executar o serviço' },
};
export const cod = d => `D-${String(d.num || 0).padStart(3, '0')}`;
export const demandaNova = (s, x = {}) => ({ id: db.uid(), servicoId: s.id, clienteId: s.clienteId || '', edId: s.edId || '', num: 0, criadoEm: new Date().toISOString(), titulo: '', desc: '', local: '', sis: '', prio: 0, origem: { t: 'sind' }, recebidaEm: hojeISO(),
  etapa: 'receb', st: '', motivo: '', com: 'nos', quem: '', ate: '', falta: SUGESTAO.receb.falta, lim: '', pub: false, cli: { oque: '', porque: '', prox: '', gasto: '' }, fotos: [], and: [], fim: null, hist: [{ em: hojeISO(), q: Date.now(), etapa: 'receb' }], ...x });
export const demandasDe = (D, sid) => (D.demandas || []).filter(d => d.servicoId === sid);
export const abertaD = d => d.etapa !== 'conf' && d.st !== 'adiada';
export const FILTROS = [['abertas', abertaD], ['nos', d => abertaD(d) && d.com === 'nos'], ['cond', d => abertaD(d) && d.com === 'cond'], ['obra', d => abertaD(d) && d.etapa === 'obra'], ['acomp', d => d.etapa !== 'conf' && d.st === 'acomp'], ['adiadas', d => d.etapa !== 'conf' && d.st === 'adiada'], ['fim', d => d.etapa === 'conf']];
export const ordenarD = l => [...l].sort((a, b) => (a.prio || 9) - (b.prio || 9) || (a.ate || '9').localeCompare(b.ate || '9') || (a.num || 0) - (b.num || 0));
export const prazoResposta = (s, prio, em = hojeISO()) => { const A = ajustes(s); return maisUteis(em, prio === 1 ? A.resp1 : A.resp); };

// com quem está: [artigo, nome]. O artigo só entra em função conhecida (a síndica, o conselho); em nome de pessoa ou de empresa, não
const ELE = /^(conselho|s[ií]ndico|subs[ií]ndico|zelador|condom[ií]nio|engenheiro|jur[ií]dico|corpo)(?![\wà-ú])/i, ELA = /^(s[ií]ndica|subs[ií]ndica|assembl[eé]ia|administradora|construtora|zeladora|empresa|engenheira|comiss[aã]o|portaria)(?![\wà-ú])/i;
// "Conselho" vira "o conselho"; "Conselho Fiscal" e "Corpo de Bombeiros" ficam como foram escritos
function comArtigo(t) { t = t.trim(); const a = /^\S+o\(a\)/i.test(t) ? 'o(a)' : ELA.test(t) ? 'a' : ELE.test(t) ? 'o' : ''; return [a, a && !/[A-ZÀ-Ú]/.test(t.slice(1)) ? t.replace(/^./, x => x.toLowerCase()) : t]; }
export function quemD(d, c, E) {
  if (d.com === 'emp') return cheio(d.quem) ? comArtigo(d.quem) : ['a', 'empresa contratada'];
  if (d.com !== 'cond') return ['a', sigla(E)]; if (cheio(d.quem)) return comArtigo(d.quem);
  const r = c?.perfil === 'cond' && responsavel(c), p = r ? papelTxt(r) : ''; return cheio(p) ? comArtigo(p) : ['o', 'condomínio'];
}
export const nomeQuem = (d, c, E) => mai(quemD(d, c, E)[1]);
export const comQuem = (d, c, E) => `com ${quemD(d, c, E).filter(Boolean).join(' ')}`;
const DE = { o: 'do ', a: 'da ', 'o(a)': 'do(a) ' };
export const deQuem = (d, c, E) => { const [a, n] = quemD(d, c, E); return `${DE[a] || 'de '}${n}`; };
export const situacaoD = d => (d.etapa === 'conf' ? 'Conferida' : d.st === 'adiada' ? 'Adiada' : d.st === 'acomp' ? 'Só acompanhar' : nomeEtapaD(d.etapa));
export function origemTxt(d) {
  const o = d.origem || {}; if (o.t === 'laudo') return ['laudo', o.laudo, o.ficha].filter(cheio).join(' ');
  return o.t === 'visita' && o.em ? `visita de ${dataBR(o.em)}` : (ORIGENS_D.find(x => x[0] === o.t) || ORIGENS_D[0])[1].toLowerCase();
}

// grava demandas novas com o número seguinte. O número usado não volta, nem quando a demanda é excluída: ele pode já ter saído em um relatório
export async function criarDemandas(sid, novas) {
  await db.gravarAdiados(); const s = await db.ler('servicos', sid), l = (await db.listar('demandas')).filter(d => d.servicoId === sid); let n = Math.max(ajustes(s).ult || 0, ...l.map(d => d.num || 0));
  for (const d of novas) d.num = ++n;
  (s.assess ||= {}).ult = n; if (s.etapa === 'fechado') mudarEtapa(s, 'execucao'); await db.gravar('servicos', s);
  await db.gravarVarios('demandas', novas); return s;
}
// muda a etapa, a situação ou com quem está, e deixa registrado no andamento
export function passar(d, x, em = hojeISO()) {
  const v = { etapa: d.etapa, st: '', motivo: '', com: d.com || 'nos', quem: '', ate: '', falta: '', ...x }; if (v.etapa === 'conf') Object.assign(v, { st: '', motivo: '', ate: '', falta: '', quem: '' });
  Object.assign(d, v); (d.hist ||= []).push({ em, q: Date.now(), ...Object.fromEntries(Object.entries(v).filter(([, a]) => cheio(a))) }); return d;
}
// tudo o que aconteceu, do mais novo para o mais antigo: o que a equipe escreveu e as mudanças de etapa
export function linhaDoTempo(d, c, E) {
  const l = (d.and || []).map((a, i) => ({ em: a.em, q: a.q || 0, t: a.t, so: !!a.so, id: a.id, i: i + 1e4 })), h = d.hist || [];
  h.forEach((x, i) => { const antes = h[i - 1], nova = !antes || antes.etapa !== x.etapa || (antes.st || '') !== (x.st || '');
    const p = x.st === 'adiada' ? `Adiada: ${x.motivo || 'sem motivo escrito'}` : x.st === 'acomp' ? 'Só acompanhar' : nova ? nomeEtapaD(x.etapa) : '', q = x.etapa === 'conf' || (!x.falta && !x.ate) ? '' : x.st === 'adiada' ? (x.ate ? `Rever em ${dia(x.ate)}` : '') : `${mai(comQuem(x, c, E))}${x.ate ? ` até ${dia(x.ate)}` : ''}${x.falta ? `: ${x.falta}` : ''}`;
    if (p || q) l.push({ em: x.em, q: x.q || 0, t: [p, q].filter(Boolean).join('. '), auto: true, i }); });
  return l.sort((a, b) => b.em.localeCompare(a.em) || b.q - a.q || b.i - a.i);
}
export const desdeD = d => { const h = d.hist || []; let i = h.length - 1; while (i > 0 && h[i - 1].etapa === d.etapa) i--; return h[i]?.em || d.recebidaEm; };
const fotosDeD = d => (d.fotos || []).map(f => f.id);
export async function apagarDemanda(d) { db.esquecer(d.id); await db.excluir('demandas', d.id); for (const id of fotosDeD(d)) await db.excluirFoto(id); }
export const fotosDaVisita = v => Object.values(v.itens || {}).flatMap(r => (r.fotos || []).map(f => f.id));
export async function apagarVisita(v) { db.esquecer(v.id); await db.excluir('visitas', v.id); for (const id of fotosDaVisita(v)) await db.excluirFoto(id); }
// fotos das demandas e das visitas e relatórios guardados: uma lista por contrato
export const arquivosPorContrato = T => T.servicos.filter(ehAssess).map(s => [...T.demandas.filter(d => d.servicoId === s.id).flatMap(fotosDeD), ...T.visitas.filter(v => v.servicoId === s.id).flatMap(fotosDaVisita), ...ajustes(s).envios.map(e => e.id)]);
// ao excluir o serviço: as demandas, as visitas e os relatórios guardados dele
export async function apagarDoServico(s) {
  for (const d of (await db.listar('demandas')).filter(x => x.servicoId === s.id)) await apagarDemanda(d);
  for (const v of (await db.listar('visitas')).filter(x => x.servicoId === s.id)) await apagarVisita(v);
  for (const e of ajustes(s).envios) if (e.id) await db.excluirFoto(e.id);
}

// ---------- do laudo de inspeção para as demandas ----------
export const daEdif = (v, s, ed) => v.clienteId === s.clienteId && !!s.clienteId && (!ed || !v.edId || v.edId === ed.id);
// o último laudo de inspeção emitido do prédio. Entre as revisões, vale a mais nova
export function laudoDoPredio(D, s, ed) {
  const l = D.vistorias.filter(v => ehInsp(v) && v.emitidoEm && daEdif(v, s, ed)), a = l.filter(v => !l.some(x => x.origem === v.id)); return a.sort((x, y) => y.emitidoEm.localeCompare(x.emitidoEm))[0] || null;
}
// a ficha tem o mesmo código em todas as revisões do laudo: é ele que evita trazer duas vezes
export const itensDoLaudo = (v, dems) => planoDeAcao(v, true).map(x => ({ ...x, lim: limiteDe(v, x.n)?.d || '', ja: dems.find(d => d.origem?.nc === x.n.id) || null }));
// primeiras frases do texto, até o tamanho pedido
export function resumir(t, max = 280) {
  t = String(t || '').replace(/\s+/g, ' ').trim(); if (t.length <= max) return t; const fs = t.match(/[^.!?]+[.!?]+(?=\s|$)/g) || []; let s = ''; for (const f of fs) { if ((s + f).length > max) break; s += f; } return s.trim() || `${t.slice(0, max).replace(/\s+\S*$/, '')}…`;
}
// devolve { d, sem }: a demanda e quantas fotos não estavam no aparelho (laudo arquivado)
// não deu para gravar o registro: as fotos dele não ficam ocupando espaço
export const soltarFotos = async l => { for (const f of l) await db.excluirFoto(f.id).catch(() => 0); };
export async function demandaDoItem(s, v, x, ate = '') {
  const n = x.n, fotos = []; let sem = 0;
  const todas = (n.fotos || []).flatMap(f => (f.term ? [f, { ...f.term, leg: ['Imagem térmica', f.term.leg].filter(cheio).join(': ') }] : [f]));
  try { for (const f of todas.slice(0, 4)) { const id = await db.copiarFoto(fotoLaudo(f)); if (id) fotos.push({ id, leg: f.leg || '' }); else sem++; } }
  catch (e) { await soltarFotos(fotos); throw e; }
  const oque = resumir(n.descricao), porque = resumir(n.tec?.conseq);
  return { sem, d: demandaNova(s, { titulo: String(n.titulo || 'Item do laudo').trim(), local: [x.amb && nomeAmb(v, x.amb), n.local].filter(cheio).map(t => t.trim()).join(', '), sis: sisDe(n), prio: x.p, desc: n.descricao || '', lim: x.lim, ate, fotos,
    origem: { t: 'laudo', vid: v.id, nc: n.id, laudo: `${rotuloNum(v)} ${v.revisao || ''}`.trim(), ficha: x.num }, cli: { oque, porque, prox: '', gasto: '', ...(oque || porque ? { auto: true } : {}) } }) };
}

// ---------- visita do mês ----------
export const visitaNova = (s, x = {}) => ({ id: db.uid(), servicoId: s.id, clienteId: s.clienteId || '', edId: s.edId || '', criadoEm: new Date().toISOString(), data: hojeISO(), hora: '', quem: '', feitaEm: '', itens: {}, resumo: '', pub: true, ...x });
export const visitasDe = (D, sid) => (D.visitas || []).filter(v => v.servicoId === sid).sort((a, b) => (b.feitaEm || b.data || '').localeCompare(a.feitaEm || a.data || ''));
const tem = (e, k, x) => { const l = e?.tip?.[k]; return !l?.length || l.some(y => x.test(y)); }, semX = (e, k, x) => !(e?.tip?.[k] || []).some(y => x.test(y));   // sem resposta no cadastro, o item aparece
const SE = {   // o que o cadastro do prédio diz que não existe sai do roteiro
  imp1: e => tem(e, 'cob', /^Laje/), cob1: e => tem(e, 'cob', /^Telha/), spd1: e => semX(e, 'spd', /^Não possui/), inc2: e => tem(e, 'inc', /Hidrantes/), inc7: e => tem(e, 'inc', /Alarme/), inc8: e => tem(e, 'inc', /Hidrantes|Chuveiros/), fac1: e => tem(e, 'fac', /Cerâmica|Pedra/),
  elv1: e => semX(e, 'elv', /^Não há/) && String(e?.nElev || '1') !== '0', elv3: e => semX(e, 'elv', /^Não há|^Sem casa/) && String(e?.nElev || '1') !== '0', hid4: e => tem(e, 'hid', /bombas|inferior/), esg4: e => tem(e, 'esg', /Poço/), ger1: e => tem(e, 'ele', /Gerador/), gas1: e => semX(e, 'gas', /^Não há/), gas4: e => semX(e, 'gas', /^Não há|individual/),
};
// na ordem em que se anda pelo prédio, de cima para baixo. Os itens são os do roteiro de inspeção predial
const PERCURSO = [
  ['Cobertura e caixa-d’água', 'imp1 imp2 cob1 cob2 cob5 hid2 spd1'], ['Escadas e andares', 'inc3 inc5 inc6 inc1 inc2 inc7 ved2 esq3'], ['Elevadores', 'elv1 elv3'], ['Fachada e entrada', 'fac1 fac2 est5'],
  ['Garagem e subsolo', 'est1 est7 imp4 esg1 esg2 esg4 aut1'], ['Bombas, energia e gás', 'hid4 hid5 inc8 ele1 ele4 gas1 gas4 ger1'], ['Área externa e lazer', 'ext1 ext2 ext3 ext4 laz1 laz2 laz5 hig1'], ['Controle do condomínio', 'ges2 ges3'],
];
const ITENS = new Map(GRUPOS_INSPECAO.flatMap(g => g.itens.map(i => [i.id, { id: i.id, o: i.o, c: i.c, sis: g.sis }])));
export const MEUS = 'Pontos deste prédio';
export function roteiro(s, ed) {
  const A = ajustes(s), fora = new Set(A.fora), l = PERCURSO.map(([t, ks]) => ({ t, itens: ks.split(' ').filter(k => !SE[k] || SE[k](ed)).map(k => ITENS.get(`ip-${k}`)).filter(i => i && !fora.has(i.id)) }));
  if (A.meus.length) l.push({ t: MEUS, itens: A.meus.filter(m => !fora.has(m.id)).map(m => ({ id: m.id, o: m.t, c: '', sis: '', meu: true })) });
  return l.filter(g => g.itens.length);
}
export const itemV = (id, s) => ITENS.get(id) || (m => (m ? { id, o: m.t, c: '', sis: '' } : null))(ajustes(s).meus.find(m => m.id === id));
export const RESP_V = [['ok', 'Em ordem', 'C'], ['at', 'Atenção', 'NC'], ['nv', 'Não visto', 'NA'], ['ne', 'Não existe', 'IN']];
export function contaV(v) { const l = Object.values(v.itens || {}), n = k => l.filter(r => r.s === k).length; return { ok: n('ok'), at: n('at'), nv: n('nv'), vistos: n('ok') + n('at') }; }
// só os números: o texto vai para o condomínio, e a demanda aberta na visita só aparece no relatório depois de liberada
export function resumoSugerido(v) {
  const n = contaV(v); return [n.vistos && `${n.vistos === 1 ? 'Foi verificado' : 'Foram verificados'} ${plural(n.vistos, 'ponto', 'pontos')} do prédio${n.at ? `: ${n.ok} em ordem e ${n.at} com atenção` : n.vistos === 1 ? ', em ordem' : ', todos em ordem'}.`,
    n.nv && `${plural(n.nv, 'ponto não pôde ser visto e fica', 'pontos não puderam ser vistos e ficam')} para a próxima visita.`].filter(Boolean).join(' ');
}
// o que olhar nesta visita: o que está em acompanhamento, em obra ou com data até ela
export const paraVer = (dems, v) => ordenarD(dems.filter(d => abertaD(d) && (d.st === 'acomp' || d.etapa === 'obra' || (d.com === 'nos' && d.ate && d.ate <= maisDias(v.data || hojeISO(), 3)))));

// ---------- documentos do prédio ----------
export function docsDoPredio(ed, h = hojeISO()) {
  if (!ed) return []; const peso = d => (d.val ? 0 : d.s === 'p' ? 1 : 2);
  return docsDoEd(ed).map(d => { const r = ed.docs?.[d.k] || {}, val = r.s === 'r' ? r.val || '' : ''; return { k: d.k, t: d.t, s: r.s || '', val, ped: r.s === 'p' ? r.ped || '' : '', dias: val ? entre(h, val) : null }; }).sort((a, b) => peso(a) - peso(b) || a.val.localeCompare(b.val));
}

// ---------- o que fazer agora ----------
const FAZER = { receb: 'Analisar a demanda', analise: 'Concluir a análise', prop: 'Comparar as propostas', aprov: 'Levar para a aprovação', obra: 'Conferir a obra' };
function fazerD(d, c, E) {
  const f = cheio(d.falta) ? mai(d.falta.trim()) : ''; if (d.st === 'adiada') return ['renovar', 'Rever a demanda adiada']; if (d.st === 'acomp') return ['vistoria', f || 'Ver se algo mudou'];
  if (d.com === 'cond') return ['contato', `Cobrar ${deQuem(d, c, E)}${f ? `: ${d.falta.trim()}` : ' uma resposta'}`];
  if (d.com === 'emp') return ['obra', `${nomeQuem(d, c, E)}: ${cheio(d.falta) ? d.falta.trim() : 'conferir o andamento'}`]; return [d.etapa === 'prop' ? 'proposta' : d.etapa === 'obra' ? 'obra' : 'demanda', f || FAZER[d.etapa] || 'Ver a demanda'];
}
export const ultimaVisita = vs => vs.filter(v => v.feitaEm).sort((a, b) => b.feitaEm.localeCompare(a.feitaEm))[0] || null;
export const proximaVisita = vs => vs.filter(v => !v.feitaEm).sort((a, b) => (a.data || '9').localeCompare(b.data || '9'))[0] || null;
export const ultimoEnvio = (s, para = '') => ajustes(s).envios.filter(e => !para || e.para === para).at(-1) || null;
const CABEM_G = 3;   // no painel geral, prédio com mais avisos do que isso vira uma linha só
// so: um contrato só (painel do prédio). ate: até quantos dias à frente
export function avisosAssess(D, h = hojeISO(), { so = '', ate = 2, E = D.E } = {}) {
  const out = [], n = d => entre(h, d);
  for (const s of D.servicos) {
    if (!ativo(s) || (so && s.id !== so)) continue; const c = D.clientes.find(x => x.id === s.clienteId), predio = so ? '' : nomePredio(s, c), lk = `#/a/${s.id}`, ds = [], por = (k, t, sub, link, d, l = out) => l.push({ k, t, s: [sub, predio].filter(cheio).join(' · '), h: link, d, n: n(d), sid: s.id });
    for (const d of demandasDe(D, s.id)) {
      if (d.etapa === 'conf') { const g = d.fim?.garantia; if (g && n(g) >= 0 && n(g) <= 30) por('renovar', 'Garantia perto do fim: conferir o serviço', `${cod(d)} · ${d.titulo}`, `${lk}/d/${d.id}`, g, ds); continue; }
      if (d.ate && n(d.ate) <= ate) por(...fazerD(d, c, E), `${cod(d)} · ${d.titulo}`, `${lk}/d/${d.id}`, d.ate, ds);
    }
    if (so || ds.length <= CABEM_G) out.push(...ds); else { const v = ds.filter(x => x.n < 0).length; por('demanda', `${plural(ds.length, 'demanda', 'demandas')} com data ${v ? 'vencida ou perto' : 'perto'}`, '', `${lk}/demandas`, ds.map(x => x.d).sort()[0]); }
    const vs = visitasDe(D, s.id), px = proximaVisita(vs), ul = ultimaVisita(vs), env = ultimoEnvio(s);
    if (px) { if (px.data && n(px.data) <= Math.max(ate, 2)) por('vistoria', n(px.data) < 0 ? `Concluir a visita de ${dia(px.data)}` : `Visita técnica${px.hora ? ` às ${px.hora}` : ''}`, 'Assessoria condominial', `${lk}/visitas/${px.id}`, px.data); }
    else if (ul || !(s.vistoria >= h)) { const base = ul?.feitaEm || s.fechadoEm || diaDe(s.criadoEm || h), d = ul ? maisMeses(base, 1) : maisDias(base, 7); if (n(d) <= 7) por('vistoria', ul ? 'Marcar a visita do mês' : 'Marcar a primeira visita', 'Assessoria condominial', `${lk}/visitas`, d); }
    if (ul && (!env || diaDe(env.em) < ul.feitaEm)) { const d = maisUteis(ul.feitaEm, 5); if (so || n(d) <= ate) por('entrega', 'Enviar o relatório ao condomínio', `visita de ${dataBR(ul.feitaEm)}`, `${lk}/enviar`, d); }
  }
  return out.sort((a, b) => a.d.localeCompare(b.d));
}
// para a agenda, o bloco Hoje e o calendário do aparelho: visitas marcadas e o que está com a equipe e tem data
export function eventosAssess(D, h = hojeISO()) {
  const l = []; for (const s of D.servicos) {
    if (!ativo(s)) continue; const c = D.clientes.find(x => x.id === s.clienteId), e = predioDe(s, c), predio = nomePredio(s, c), lk = `#/a/${s.id}`;
    for (const v of visitasDe(D, s.id)) if (!v.feitaEm && v.data) l.push({ id: `a-${v.id}`, sid: s.id, t: v.data < h ? 'Concluir a visita técnica' : 'Visita técnica', s: predio, data: v.data, hora: v.hora, min: +v.dur || 180, h: `${lk}/visitas/${v.id}`, local: e ? [e.endereco, e.cidade].filter(cheio).join(', ') : '', tel: c?.telefone, quem: D.E?.engenheiros?.find(x => x.nome === v.quem)?.id || '' });
    for (const d of demandasDe(D, s.id)) if (abertaD(d) && d.com === 'nos' && d.ate) l.push({ id: `d-${d.id}`, sid: s.id, k: 'demanda', t: fazerD(d, c, D.E)[1], s: `${cod(d)} · ${d.titulo} · ${predio}`, data: d.ate, h: `${lk}/d/${d.id}`, quem: s.resp || '' });
  }
  return l;
}
// números do prédio, para o painel e para a lista
export function numeros(D, s, h = hojeISO()) {
  const c = D.clientes.find(x => x.id === s.clienteId), ed = predioDe(s, c), l = demandasDe(D, s.id), ab = l.filter(abertaD), vs = visitasDe(D, s.id), docs = docsDoPredio(ed, h).filter(d => d.dias !== null && d.dias <= 30);
  return { l, ab, p1: ab.filter(d => d.prio === 1).length, cond: ab.filter(d => d.com === 'cond').length, atraso: ab.filter(d => d.ate && d.ate < h).length, sem: ab.filter(d => !d.ate).length, semPrio: ab.filter(d => !d.prio).length, docs, venc: docs.filter(d => d.dias < 0).length, vs, px: proximaVisita(vs), ul: ultimaVisita(vs), env: ultimoEnvio(s) };
}

// ---------- o que o condomínio pode ver ----------
const SITUACAO = { receb: 'Recebida, na fila para análise', analise: 'Em análise técnica', prop: 'Propostas em análise', aprov: 'Esperando a decisão do condomínio', obra: 'Em obra', conf: 'Concluída' };
export const agoraD = d => (d.etapa === 'conf' ? SITUACAO.conf : d.st === 'adiada' ? 'Adiada' : d.st === 'acomp' ? 'Em acompanhamento' : SITUACAO[d.etapa] || SITUACAO.receb);
const so = l => (l || []).filter(x => !x.so), txt = t => String(t ?? '').trim();
// uma demanda sem nenhum campo interno: descrição técnica, notas com cadeado, fotos só da equipe, pendência que não é do condomínio, nota fiscal e valor pago ficam de fora
function publica(d, c, E, valores) {
  const u = d.cli || {}, f = d.fim || {}, conf = d.etapa === 'conf', adi = !conf && d.st === 'adiada';
  return { cod: cod(d), titulo: txt(d.titulo), prio: d.prio || 0, local: txt(d.local), passo: passoD(d.etapa) + 1, agora: agoraD(d), desde: desdeD(d), com: conf || adi ? '' : comQuem(d, c, E), ate: conf ? '' : d.ate || '', falta: !conf && !adi && d.com === 'cond' ? txt(d.falta) : '',
    oque: txt(u.oque), porque: txt(u.porque), prox: conf ? '' : txt(u.prox), gasto: valores && !conf ? txt(u.gasto) : '', fotos: so(d.fotos).map(x => ({ id: x.id, leg: txt(x.leg) })), feito: so(d.and).map((a, i) => ({ em: a.em, t: txt(a.t), i })).sort((a, b) => b.em.localeCompare(a.em) || b.i - a.i).map(({ em, t }) => ({ em, t })),
    ...(conf ? { fim: { em: f.em || desdeD(d), res: txt(f.res), art: txt(f.art), garantia: f.garantia || '' } } : {}), ...(adi ? { motivo: txt(d.motivo) } : {}) };
}
const resumoDe = t => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
// muda quando muda algo que o condomínio vê. Nota interna não conta como novidade
export const marcaD = (d, valores = true) => resumoDe(JSON.stringify([publica(d, null, null, valores), d.com, d.quem]));
export const novidades = (D, s) => { const e = ultimoEnvio(s), p = e?.para || 'sind', m = e?.marcas || {}; return demandasDe(D, s.id).filter(d => d.pub && m[d.id] !== marcaD(d, p === 'sind')); };
// relatório entregue (r, de paraCondominio): guarda como cada demanda estava, para o próximo dizer o que mudou. arq: { id, nome, tam } do PDF
export function registrarEnvio(D, s, r, arq) {
  const lib = demandasDe(D, s.id).filter(d => d.pub);
  listaDe(s, 'envios').push({ ...arq, em: r.em, para: r.para, n: lib.length, mes: r.mes, vis: r.visitas.map(v => v.id), marcas: Object.fromEntries(lib.map(d => [d.id, marcaD(d, r.para === 'sind')])) });
}
// partes que a pessoa pode tirar do relatório
export const PARTES_R = [['visitas', 'Visita do mês'], ['fim', 'Demandas concluídas'], ['venc', 'Vencimentos dos documentos'], ['laudos', 'Laudos e relatórios'], ['curto', 'Resumir o que não mudou']];
// do segundo relatório em diante, o que não mudou sai em uma linha de tabela. Risco para as pessoas sai por extenso em todos, enquanto não for resolvido
export const resumida = d => !d.nova && (d.prio !== 1 || !!d.fim);
export const regrasPadrao = (E, s) => { const A = ajustes(s); return [`${E?.nome || 'A empresa'} orienta e acompanha. O condomínio decide e contrata.`, `Novos pedidos: resposta em até ${plural(A.resp1, 'dia útil', 'dias úteis')} quando há risco para as pessoas e em até ${plural(A.resp, 'dia útil', 'dias úteis')} nos outros casos.`,
  'Este não é um canal de emergência. Em incêndio, cheiro forte de gás ou pessoa presa no elevador, ligue para o Corpo de Bombeiros (193) e para a empresa responsável pelo equipamento.'].join('\n'); };

// para: 'sind' (síndico e conselho, com a previsão de gasto) ou 'mor' (moradores, sem valores)
export function paraCondominio(D, s, { para = 'sind', h = hojeISO(), agora = new Date(), E = D.E } = {}) {
  const c = D.clientes.find(x => x.id === s.clienteId) || null, ed = predioDe(s, c), A = ajustes(s), r = c && responsavel(c), val = para === 'sind', fora = new Set(A.sem), env = ultimoEnvio(s, para), m = env?.marcas || {}, lib = ordenarD(demandasDe(D, s.id).filter(d => d.pub));
  const P = d => ({ ...publica(d, c, E, val), nova: env ? (!m[d.id] ? 'nova' : m[d.id] !== marcaD(d, val) ? 'mudou' : '') : '' }), ab = lib.filter(abertaD), fim = lib.filter(d => d.etapa === 'conf').sort((a, b) => (b.fim?.em || '').localeCompare(a.fim?.em || '')), vs = visitasDe(D, s.id), lim = maisDias(h, 90);
  // cada visita entra em um relatório só. Sem visita nova, a última aparece de novo
  const jaV = new Set(A.envios.filter(e => e.para === para).flatMap(e => e.vis || [])), feitas = vs.filter(v => v.feitaEm && v.pub !== false), novasV = feitas.filter(v => !jaV.has(v.id)), docs = docsDoPredio(ed, h), ls = D.vistorias.filter(v => v.emitidoEm && v.tipoLaudo !== 'croqui' && !JUDICIAIS.includes(v.parecer?.doc) && daEdif(v, s, ed));   // peça de processo não entra na lista: ela pode ser estratégia do condomínio
  const datas = [...vs.filter(v => !v.feitaEm && v.data >= h).map(v => ({ d: v.data, t: `Visita técnica${v.hora ? ` às ${v.hora}` : ''}` })), ...docs.filter(d => d.val && d.val >= h && d.val <= lim).map(d => ({ d: d.val, t: `Vence: ${d.t}` })), ...fim.filter(d => d.fim?.garantia >= h && d.fim.garantia <= lim).map(d => ({ d: d.fim.garantia, t: `Termina a garantia: ${txt(d.titulo)}` }))].sort((a, b) => a.d.localeCompare(b.d));
  return {
    para, primeiro: !env, ant: env ? diaDe(env.em) : '', curto: !!env && !fora.has('curto'), em: agora.toISOString(), h, mes: nomeMes(h.slice(0, 7)), predio: { nome: nomePredio(s, c), endereco: ed ? [ed.endereco, ed.cidade].filter(cheio).join(', ') : '' }, sindico: val && r && cheio(r.nome) ? { papel: mai(papelTxt(r)), nome: r.nome.trim() } : null, texto: txt(A.texto), art: txt(A.art), regras: String(A.regras ?? regrasPadrao(E, s)).split('\n').map(txt).filter(Boolean),
    prios: { 1: ab.filter(d => d.prio === 1 && d.st !== 'acomp').length, 2: ab.filter(d => d.prio === 2 && d.st !== 'acomp').length, 3: ab.filter(d => (d.prio === 3 || !d.prio) && d.st !== 'acomp').length }, acomp: ab.filter(d => d.st === 'acomp').length,
    decidir: ab.filter(d => d.com === 'cond').map(P), abertas: ab.map(P), adiadas: lib.filter(d => d.etapa !== 'conf' && d.st === 'adiada').map(P), fim: fora.has('fim') ? [] : fim.filter(d => (d.fim?.em || desdeD(d)) >= maisMeses(h, -12)).map(P), nFim: fim.length, datas,
    visitas: fora.has('visitas') ? [] : (novasV.length ? novasV : feitas.slice(0, 1)).map(v => { const n = contaV(v); return { id: v.id, em: v.feitaEm, resumo: txt(v.resumo), vistos: n.vistos, ok: n.ok, at: n.at, dems: lib.filter(d => d.origem?.visitaId === v.id).map(d => ({ cod: cod(d), titulo: txt(d.titulo) })) }; }),
    venc: fora.has('venc') ? [] : docs.filter(d => d.val || d.s === 'p').map(d => ({ t: d.t, val: d.val, ped: d.ped, dias: d.dias })),
    laudos: fora.has('laudos') ? [] : [...ls.filter(v => !ls.some(x => x.origem === v.id)).map(v => ({ t: `${nomeTipo(v)} ${rotuloNum(v)} ${v.revisao || ''}`.trim(), em: diaDe(v.emitidoEm) })), ...A.envios.filter(e => e.para === para).slice(-6).map(e => ({ t: `Relatório da assessoria de ${e.mes || nomeMes(diaDe(e.em).slice(0, 7))}`, em: diaDe(e.em) }))].sort((a, b) => b.em.localeCompare(a.em)),
  };
}
// antes de enviar: o que falta no texto e o que pode ser dado de morador. [[tipo, texto]]
const PESSOAL = [[/\b(ap(?:to|artamento)?\.?|unidade)\s*(?:n[º°.]?\s*)?\d+/i, 'o número de uma unidade'], [/\(\d{2}\)\s*9?\d{4}[-\s]?\d{4}|\b9\d{4}[-\s]?\d{4}\b|\b(?!20\d\d-20\d\d\b)[2-5]\d{3}-\d{4}\b/, 'um telefone'], [/\d{3}\.\d{3}\.\d{3}-\d{2}/, 'um CPF'], [/\S+@\S+\.\w+/, 'um e-mail']];
export function conferirD(d) {
  const p = publica(d, null, null, true), out = [], t = [p.titulo, p.local, p.falta, p.oque, p.porque, p.prox, p.gasto, p.motivo, p.fim?.res, ...p.fotos.map(f => f.leg), ...p.feito.map(a => a.t)].filter(Boolean).join('\n'), a = PESSOAL.filter(x => x[0].test(t)).map(x => x[1]);
  if (!p.oque && abertaD(d)) out.push(['falta', 'falta dizer o que é']); if (!d.prio && abertaD(d)) out.push(['falta', 'falta a prioridade']); if (d.cli?.auto) out.push(['ver', 'texto trazido do laudo: confira se está claro']);
  if (a.length) out.push(['ver', `aparece ${a.length > 1 ? `${a.slice(0, -1).join(', ')} e ${a.at(-1)}` : a[0]}: confira se pode sair`]); return out;
}
export function mensagemRel(R, quem, E) {
  const ds = R.decidir.slice(0, 5).map(d => `• ${d.titulo}${d.falta ? `: ${d.falta}` : ''}${d.ate ? `, até ${dia(d.ate)}` : ''}`);
  return `Olá${cheio(quem) ? `, ${quem.trim().split(' ')[0]}` : ''}! Segue o relatório da assessoria técnica ${/^(condom[ií]nio|edif[ií]cio|residencial|conjunto)/i.test(R.predio.nome) ? 'do' : 'de'} ${R.predio.nome}, com a situação de ${dataBR(R.h)}.${R.para === 'sind' && ds.length ? `\n\n${ds.length > 1 ? 'Dependem' : 'Depende'} do condomínio:\n${ds.join('\n')}` : ''}\n\n${R.para === 'sind' ? 'Qualquer dúvida, é só responder por aqui.' : 'Dúvidas podem ser tratadas com a administração do condomínio.'}\n\n${E?.nome || ''}`.trim();
}
