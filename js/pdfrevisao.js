// Revisões do laudo no PDF: histórico, apresentação, o resultado de cada ficha e a comparação com a vistoria anterior. Textos próprios.
// As regras ficam em revisao.js; as peças de layout vêm do pdf.js no objeto X.
import * as R from './revisao.js';
import { fraseAgora, oQueVerificou, regularizados, mudancasInv, nomeEnsaio } from './analise.js';

import { listaClara, palavra } from './laudo.js';
import { acharItem } from './roteiro.js';
import { tempoFrase, varias, datasIdas } from './idas.js';
import { ehSaida, ehLoc } from './roteiro-locacao.js';
import { antesDoBem } from './locacao.js';

const cheio = s => String(s ?? '').trim() !== '';
const ponto = s => { s = String(s || '').trim(); return !s || /[.!?:]$/.test(s) ? s : `${s}.`; };
const minuscula = s => { s = String(s || '').trim(); return /^[A-ZÀ-Ú]{2}/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1); };
const dataBR = d => (d ? String(d).slice(0, 10).split('-').reverse().join('/') : '');
const caut = v => v.tipoLaudo === 'cautelar';
// nome da volta ao local, no meio da frase: "a revistoria", "a nova vistoria", "a nova medição"
export const visita = v => (ehSaida(v) ? 'vistoria de saída' : caut(v) ? 'nova vistoria' : v.revistoria?.tipo === 'ens' ? 'nova medição' : 'revistoria');
const NOVO = '#3A2E29';

const TERMOS = v => ({ inspecao: ['anomalia ou falha', 'anomalias e falhas'], patologia: ['manifestação', 'manifestações'], cautelar: ['anomalia', 'anomalias'], compra: ['ocorrência', 'ocorrências'], locacao: ['ocorrência', 'ocorrências'], parecer: ['constatação', 'constatações'] }[v.tipoLaudo] || ['não conformidade', 'não conformidades']);

// ---------- etiquetas ----------
const VERDE = '#3f7a4a', FORTE = '#A32A1E', AMAR = ['#F2D08A', '#E2B85A'];
export function etiquetas(v, C) {
  if (!R.comVisita(v)) return null;
  const nova = ['NOVA', '#fff', C.graf, C.graf], x = ['NÃO VERIFICADA', C.graf, C.bege, C.bege];
  if (ehSaida(v)) return { rn: ['JÁ EXISTIA', C.graf, null, C.bege2], ra: ['PIOROU', '#fff', C.terra, C.terra], rc: ['REPARADA', '#fff', VERDE, VERDE], rx: x, nova };
  if (R.modo(v) === 'cmp') return { rn: ['SEM ALTERAÇÃO', C.graf, null, C.bege2], ra: ['EVOLUIU', '#fff', C.terra, C.terra], rc: ['REPARADA', '#fff', VERDE, VERDE], rx: x, nova };
  const t = R.modo(v) === 'tec' ? 'RESOLVIDA' : 'CORRIGIDA';
  return { rc: [t, '#fff', VERDE, VERDE], rp: ['EM PARTE', C.graf, ...AMAR], rn: [`NÃO ${t}`, '#fff', C.terra, C.terra], ra: ['AGRAVADA', '#fff', FORTE, FORTE], rx: x, nova };
}
export const tagRes = (v, n) => (n.novaRev ? 'nova' : `r${n.rev?.s || 'x'}`);
const corBorda = (X, n) => { const { v, C } = X, s = n.novaRev ? 'nova' : n.rev?.s || 'x', cmp = R.modo(v) === 'cmp'; return { nova: NOVO, c: VERDE, p: AMAR[1], n: cmp ? C.bege2 : C.terra, a: cmp ? C.terra : FORTE, x: C.bege2 }[s]; };
// tipo da mudança, na vistoria de locação. Branco sobre cor escura ou texto escuro sobre cor clara, para ler também em preto e branco
export const etiquetasMud = C => ({ mdano: ['DANO', '#fff', FORTE, FORTE], mfalta: ['FALTA', '#fff', C.graf, C.graf], malt: ['ALTERAÇÃO', C.graf, ...AMAR], mapu: ['A APURAR', '#fff', C.terra, C.terra], mdesg: ['DESGASTE', C.graf, C.bege, C.bege], msemb: ['SEM REGISTRO', C.graf, null, C.bege2], mja: ['JÁ EXISTIA', C.graf, null, C.bege2], mrep: ['REPARADA', '#fff', VERDE, VERDE], mnv: ['NÃO VERIFICADA', C.graf, C.bege, C.bege], mig: ['IGUAL À ENTRADA', C.graf, null, C.bege2] });   // mig: item da lista que não mudou
// linhas da legenda, só com os resultados que aparecem neste laudo: [[etiquetas], explicação]. Duas etiquetas curtas dividem a linha
export function legenda(v) {
  if (!R.comVisita(v)) return [];
  const r = R.resultado(v), E = etiquetas(v, {}), nome = visita(v), q = R.modo(v) === 'tec' ? 'resolvida' : 'corrigida';
  const T = ehSaida(v) ? { n: 'já existia na entrada e continua igual', a: 'já existia na entrada e piorou', c: `reparo constatado na ${nome}` } : R.modo(v) === 'cmp' ? { n: 'continua igual à vistoria anterior', a: 'evoluiu desde a vistoria anterior', c: `reparo constatado na ${nome}` } : { c: `${q} até a ${nome}`, p: `${q} só em parte`, n: `não ${q} até a ${nome}`, a: 'agravou-se desde a vistoria anterior' };
  const l = [...Object.entries(T).filter(([k]) => r[k].length).map(([k, t]) => [`r${k}`, t]), ...(r.novas.length ? [['nova', `constatada pela primeira vez na ${nome}`]] : []), ...(r.x.length ? [['rx', `não verificada na ${nome}`]] : [])], out = [];
  for (const [k, t] of l) { const u = out.find(o => o[0].length === 1 && E[o[0][0]][0].length + E[k][0].length <= 17); if (u) { u[0].push(k); u[1] += `; ${t}`; } else out.push([[k], t]); }
  return out.map(([k, t]) => [k, `${t.charAt(0).toUpperCase()}${t.slice(1)}.`]);
}

// ---------- histórico e apresentação ----------
const sem = (v, d) => ponto(minuscula(d)).replace(/\.$/, '');
const FASE_LOC = { ent: 'vistoria de entrada', sai: 'vistoria de saída', dur: 'vistoria' };
export function textoHist(v, h) {
  if (h.rev === 'R00' && ehLoc(v)) return `Emissão inicial, após a ${FASE_LOC[v.loc?.fase] || 'vistoria'} de ${dataBR(h.vistoria)}`;
  if (h.rev === 'R00') return v.tipoLaudo === 'parecer' && v.parecer?.vist !== 'sim' ? 'Emissão inicial' : varias(v) ? `Emissão inicial, após as visitas de ${datasIdas(v)}` : `Emissão inicial, após a vistoria de ${dataBR(h.vistoria)}`;
  if (h.tipo === 'comp') return `Correção do ${palavra(v)}${v.tipoLaudo === 'parecer' ? '' : ', sem nova vistoria'}${cheio(h.desc) ? `: ${sem(v, h.desc)}` : ''}`;
  if (h.tipo === 'ens') return `Nova medição, em ${dataBR(h.vistoria)}: comparação e revisão das causas`;
  return caut(v) ? `Nova vistoria, em ${dataBR(h.vistoria)}: comparação com a anterior` : `Revistoria, em ${dataBR(h.vistoria)}: verificação ${v.tipoLaudo === 'patologia' ? 'do reparo' : v.tipoLaudo === 'inspecao' ? 'dos serviços' : v.tipoLaudo === 'compra' ? 'dos reparos' : 'das correções'}`;
}
// esta revisão, no mesmo formato das anteriores
export const atual = (v, hoje) => ({ rev: v.revisao, data: hoje, vistoria: R.dataRef(v), tipo: R.soTexto(v) ? 'comp' : v.revistoria?.tipo || 'rep', desc: v.revistoria?.comp?.desc || '' });
export function apresentacao(X) {
  const { v, P } = X; if (!R.ehRev(v)) return '';
  const b = R.revisaoBase(v), ult = v.historico?.at(-1)?.rev || 'R00', d = dataBR(R.dataRef(v)), ini = `Esta revisão ${v.revisao}`, bd = dataBR(b.vistoria), J = v.revistoria || {};
  if (R.soTexto(v)) return `${ini} corrige ou completa o ${palavra(v)}${v.tipoLaudo === 'parecer' ? '' : ', sem nova vistoria'}${cheio(J.comp.desc) ? `: ${sem(v, J.comp.desc)}` : ''}. Ela substitui a revisão ${ult}${R.comVisita(v) ? ` e mantém o resultado da ${visita(v)} de ${d}` : ''}.`;
  if (caut(v)) return `${ini} registra a nova vistoria de ${d}, feita ${J.fase === 'Depois da obra' ? 'depois' : J.fase === 'Durante a obra' ? 'durante a execução' : 'depois do início'} da obra vizinha, e compara cada anomalia com o estado constatado na vistoria de ${bd}. A revisão ${b.rev} continua válida como registro daquela data.`;
  if (J.tipo === 'ens') return `${ini} acrescenta os ensaios e as medições de ${d}, compara cada dano com o laudo ${b.rev} e atualiza a análise das causas.`;
  if (v.tipoLaudo === 'inspecao') return `${ini} atualiza o laudo após a revistoria de ${d}, feita para verificar os serviços executados desde a vistoria de ${bd}. As fichas mostram o que foi resolvido, e o plano de ação traz só o que falta.`;
  if (v.tipoLaudo === 'patologia') return `${ini} atualiza o laudo após a revistoria de ${d}, feita para verificar o resultado do reparo depois da vistoria de ${bd}.`;
  if (v.tipoLaudo === 'compra') return `${ini} atualiza o ${palavra(v)} após a revistoria de ${d}, feita para verificar o que foi resolvido desde a vistoria de ${bd}. As fichas mostram o resultado de cada ocorrência, e a lista de reparos traz só o que falta.`;
  return `${ini} atualiza o laudo após a revistoria de ${d}, feita para verificar a correção das não conformidades constatadas na vistoria de ${bd}. Ela traz o resultado de cada uma e o que ainda falta corrigir ${P.execPor}.`;
}
// linhas "Vistoria" e "Revistoria" da folha de controle
export function linhasVisita(v, vistoria) {
  if (ehLoc(v)) { const E = ehSaida(v) && v.loc.ent, n = FASE_LOC[v.loc?.fase] || 'vistoria', num = E && /[1-9]\d*\s*[-/]/.test(E.numero || '') ? `laudo ${E.numero}` : ''; return [...(E ? [['Vistoria de entrada', [dataBR(E.data) || 'data não informada', num].filter(Boolean).join(', ')]] : []), [`${n.charAt(0).toUpperCase()}${n.slice(1)}`, vistoria]]; }
  const l = R.visitas(v), rev = l.slice(1); if (!rev.length) return [['Vistoria', vistoria]];
  const nome = visita(v); return [['Vistoria', vistoria], [`${nome.charAt(0).toUpperCase()}${nome.slice(1)}`, rev.length > 1 ? rev.map(x => `${dataBR(x.data)} (${x.rev})`).join(' · ') : [dataBR(rev[0].data), tempoFrase(v.revistoria)].filter(Boolean).join(', ')]];
}

// ---------- bloco da ficha ----------
const FRASE = {
  cor: { c: 'Correção verificada na', p: 'Corrigida só em parte, conforme a', n: 'Sem correção até a', x: 'Não verificada na' },
  tec: { c: 'Solução verificada na', p: 'Resolvida só em parte, conforme a', n: 'Não resolvida até a', a: 'Agravou-se, conforme a', x: 'Não verificada na' },
  cmp: { n: 'Sem alteração até a', a: 'Evoluiu, conforme a', c: 'Reparo constatado na', x: 'Não verificada na' },
  sai: { n: 'Já existia na entrada e continua igual na', a: 'Já existia na entrada e piorou, conforme a', c: 'Reparo constatado na', x: 'Não verificada na' },
};
// o que se sabia do elemento antes de a ficha nova aparecer
export function sabiaAntes(v, n) {
  if (ehSaida(v)) return n.bem ? antesDoBem(v, n) : { C: 'Na entrada, o item estava em ordem.', NC: 'Na entrada, o item já tinha outro registro.', IN: 'Na entrada, o item não existia no local.', NA: 'Na entrada, o item não foi verificado. Por isso, não é possível dizer quando surgiu.', '': 'O local não fazia parte da vistoria de entrada.' }[R.antesDe(v, n)];
  const el = caut(v) || v.tipoLaudo === 'patologia' ? 'elemento' : 'item', a = R.antesDe(v, n);
  return { C: `Na vistoria anterior, o ${el} foi verificado e ${v.tipoLaudo === 'patologia' ? 'não tinha dano aparente' : caut(v) || v.tipoLaudo === 'inspecao' ? 'não tinha anomalia aparente' : v.tipoLaudo === 'compra' ? 'não tinha problema aparente' : 'estava conforme'}.`, NC: `Na vistoria anterior, o ${el} já tinha outro registro.`, IN: `Na vistoria anterior, o ${el} foi dado como inexistente no local.`,
    NA: `Na vistoria anterior, o ${el} não foi verificado. Por isso, não é possível dizer quando surgiu.`, '': 'O local não fazia parte da vistoria anterior.' }[a];
}
export function quadroMedidas(X, n) {
  const { v, T, C, tabela, th } = X, it = acharItem(n.itemId) || {}, l = R.compararMedidas(n, { it }); if (!l.length) return [];
  const vs = R.visitas(v), d0 = vs.find(x => x.rev === (n.desde || 'R00'))?.data || vs[0]?.data, meio = [...new Set(l.flatMap(m => m.meio.map(x => x[0])))], c = { alignment: 'center' }, u = (t, un) => (cheio(t) ? `${t}${un ? ` ${un}` : ''}` : '—');
  return [{ ...tabela(['*', ...Array(meio.length + 3).fill('auto')], [[th('Medida'), th(dataBR(d0), c), ...meio.map(d => th(dataBR(d), c)), th(dataBR(n.rev.em || R.dataRef(v)), c), th('Diferença', c)],
    ...l.map(m => [m.rot, T(u(m.ini, m.un), c), ...meio.map(d => T(u(m.meio.find(x => x[0] === d)?.[1], m.un), c)), T(u(m.agora, m.un), { ...c, bold: true }), T(m.ini ? R.txtDif(m.dif, m.un) : 'sem medida anterior', { ...c, bold: m.mudou, color: m.mudou ? C.terra : undefined })])]), fontSize: 9, margin: [0, 4, 0, 3] }];
}
// caixa da revistoria, encostada na ficha. fotos: [{ im, leg }]
export function bloco(X, n, todas) {
  const fotos = todas.filter(f => !f.im.par), pares = todas.filter(f => f.im.par);   // o par de foto normal e térmica ocupa a largura toda
  const { v, T, C, MM, LARG, tag, figura, grade, nums } = X, s = n.rev?.s || 'x', nome = visita(v), d = dataBR(n.rev?.em || R.dataRef(v)), cor = corBorda(X, n), L = LARG - 18;
  const frase = n.novaRev ? `Constatada na ${nome} de ${d}. ${sabiaAntes(v, n)}` : `${FRASE[ehSaida(v) ? 'sai' : R.modo(v)][s]} ${nome} de ${d}.${s === 'x' && cheio(n.rev?.obs) ? ` Motivo: ${ponto(minuscula(n.rev.obs))}` : ''}`;
  const hist = (n.revs || []).filter(r => r.s && !(n.rev?.em && r.em === n.rev.em)).map(r => `${r.rev}, em ${dataBR(r.em)}: ${minuscula(r.t || R.nomeRes(v, r.s))}${cheio(r.obs) ? ` (${ponto(minuscula(r.obs)).replace(/\.$/, '')})` : ''}`);
  const corpo = [{ text: `${nums[n.id]} · ${nome}`, font: 'Mont', fontSize: 6.6, color: C.cinza, margin: [0, 0, 0, 3] }, { columns: [{ width: 'auto', stack: [tag(tagRes(v, n))] }, { width: '*', text: frase, margin: [0, 0.6, 0, 0] }], columnGap: 6 }, ...quadroMedidas(X, n), ...(s !== 'x' && cheio(n.rev?.obs) ? [T(ponto(n.rev.obs), { margin: [0, 3, 0, 0] })] : []), ...(hist.length ? [T(`Antes: ${hist.join('; ')}.`, { fontSize: 8.4, color: C.cinza, margin: [0, 3, 0, 0] })] : [])];
  const w = 52 * MM, um = fotos.length === 1, resto = um ? [] : fotos;
  return { table: { widths: ['*'], body: [[{ stack: [um ? { columns: [{ width: '*', stack: corpo }, { width: w, stack: [figura(fotos[0].im, [w, 39 * MM], fotos[0].leg)] }], columnGap: 4 * MM } : { stack: corpo },
    ...(resto.length ? [{ stack: grade(resto.map(f => figura(f.im, [(L - 8 * MM) / 3, 39 * MM], f.leg)), 3, L), margin: [0, 6, 0, -3] }] : []), ...(pares.length ? [{ stack: pares.map(f => figura(f.im, [L, 54 * MM], f.leg)), margin: [0, 6, 0, -3] }] : [])], fontSize: 9.1 }]], dontBreakRows: fotos.length + 3 * pares.length < 7 }, unbreakable: fotos.length + 3 * pares.length < 7,
    layout: { hLineWidth: () => 0.6, vLineWidth: i => (i === 0 ? 2.8 : 0.6), hLineColor: () => C.linha, vLineColor: i => (i === 0 ? cor : C.linha), paddingLeft: () => 8, paddingRight: () => 8, paddingTop: () => 5, paddingBottom: () => 5 } };
}

// ---------- capítulo do resultado ----------
export function introResultado(X) {
  const { v, P, porQuem, semPonto } = X, J = v.revistoria || {}, r = R.resultado(v), q = r.agora.length, cmp = R.modo(v) === 'cmp', [um, varias] = TERMOS(v), b = R.revisaoBase(v);
  const comp = `${cheio(J.acompanhantes) ? `, acompanhada ${porQuem(J.acompanhantes)}` : ''}${cheio(J.representante) ? `${cheio(J.acompanhantes) ? ' e por' : ', com a presença de'} ${semPonto(J.representante)}, representante ${P.execDe}` : ''}`;
  return `A ${visita(v)} foi feita em ${dataBR(R.dataRef(v))}${comp}${q ? `, para ${cmp ? 'comparar' : 'verificar'} ${oQueVerificou(v, um, varias)} ${cmp ? 'com o' : q === r.ant.length ? 'do' : 'no'} ${palavra(v)} ${b.rev} (vistoria de ${dataBR(b.vistoria)})` : ''}.${q ? ` Resultado: ${fraseAgora(v)}.` : ''}`;
}
export function cartoes(X) {
  const { v, card, MM } = X, r = R.resultado(v), T = R.resultados(v), ruim = R.modo(v) === 'cmp' ? ['a'] : ['n', 'a'];
  return { columns: [...Object.entries(T).filter(([k]) => r[k].length || (k !== 'x' && k !== 'a' && k !== 'p')).map(([k, t]) => card(r[k].length, r[k].length === 1 ? t[1] : t[2], ruim.includes(k))), card(r.novas.length, r.novas.length === 1 ? 'nova' : 'novas')], columnGap: 3 * MM, margin: [0, 2, 0, 10] };
}
// uma linha por ficha: número, local, título, medidas de antes e de agora (quando houver) e resultado
export function tabelaResultado(X, onde = 'Local') {
  const { v, T, C, MM, LARG, nums, centro, tag, th, tabela, rowV } = X, r = R.resultado(v), l = [...r.agora, ...r.novas]; if (!l.length) return [];
  const med = n => { const op = { it: acharItem(n.itemId) || {} }, u = (t, m) => `${t}${m.un ? ` ${m.un}` : ''}`; return n.novaRev ? R.medidasRev(n, op).filter(m => cheio(n[m.k])).map(m => u(R.br(n[m.k]), m)) : R.compararMedidas(n, op).map(m => u(`${m.ini || '—'} → ${m.agora}`, m)); };
  const temM = l.some(n => !n.novaRev && med(n).length), W = (temM ? [13, 29, 0, 30, 28] : [17, 44, 0, 32]).map(w => w * MM), F = W.map(w => w + 14); F[2] = LARG - F.reduce((s, w, i) => (i === 2 ? s : s + w), 0);   // F: largura com as margens da célula
  const cel = n => { const a = v.ambientes.find(x => x.id === n.ambId), m = med(n); return rowV(F, [T(nums[n.id], { alignment: 'center', bold: true, color: C.terra }), a ? (X.tituloAmb || X.nomeA)(a) : '—', n.titulo || '—', ...(temM ? [m.length ? m.join('\n') : '—'] : []), centro([tag(tagRes(v, n))])]); };
  const t = TERMOS(v)[0];
  return [tabela(W.map((w, i) => (i === 2 ? '*' : w)), [[th('Ficha', { alignment: 'center' }), th(onde), th(t.charAt(0).toUpperCase() + t.slice(1)), ...(temM ? [th('Antes e agora')] : []), th('Resultado', { alignment: 'center' })], ...l.map(cel)])];
}
// o que já estava resolvido em revisão anterior e o estado anterior de cada elemento com ficha nova
export function notasResultado(X) {
  const { v, p, nums, lista } = X, r = R.resultado(v), ja = r.ant.filter(n => !r.agora.includes(n)), out = [], q = r.novas.length;
  if (ja.length) out.push(p(`${ja.length > 1 ? 'Já estavam resolvidas' : 'Já estava resolvida'} na revisão anterior: ${lista(ja.map(n => nums[n.id]))}.`));
  const g = { C: [], NC: [], IN: [], NA: [], '': [] }; r.novas.forEach(n => g[R.antesDe(v, n)].push(nums[n.id]));
  const el = caut(v) || v.tipoLaudo === 'patologia' ? 'elemento' : 'item', bom = v.tipoLaudo === 'patologia' ? 'sem dano aparente' : caut(v) || v.tipoLaudo === 'inspecao' ? 'sem anomalia aparente' : v.tipoLaudo === 'compra' ? 'sem problema aparente' : 'conforme';
  if (q) out.push(p(`${q > 1 ? `As ${q} fichas novas foram constatadas` : 'A ficha nova foi constatada'} pela primeira vez na ${visita(v)}. Situação do ${el} na vistoria anterior: ${[g.C.length && `${bom} (${lista(g.C)})`, g.NC.length && `já com outro registro (${lista(g.NC)})`, g.NA.length && `não verificado, sem como dizer quando surgiu (${lista(g.NA)})`, g.IN.length && `dado como inexistente (${lista(g.IN)})`, g[''].length && `local que não fazia parte da vistoria (${lista(g[''])})`].filter(Boolean).join('; ')}.`));
  return out;
}
export const capitulo = (X, onde) => [X.p(introResultado(X)), cartoes(X), ...tabelaResultado(X, onde), ...notasResultado(X)];
// inspeção: documentos e manutenção que saíram da pendência
export function regularizadosTxt(X) {
  const g = regularizados(X.v), { p, lista } = X;
  return [...(g.docs.length ? [p(`Documentos regularizados desde a vistoria anterior: ${listaClara(g.docs.map(d => minuscula(d.t)))}.`)] : []), ...(g.manut.length ? [p(`Aspectos da manutenção que passaram a atender: ${listaClara(g.manut.map(m => m.c))}.`)] : [])];
}
// investigação: ensaios novos e causas que mudaram de situação
export function mudancasTxt(X, cods) {
  const { v, p, lista, T, C, MM, centro, tag, th, tabela } = X, m = mudancasInv(v), H = { conf: 'hc', prov: 'hp', aberta: 'ha', desc: 'hd' }, ct = { alignment: 'center' };
  return [...(m.ens.length ? [p(`Ensaios e medições acrescentados: ${lista(m.ens.map(x => `${x.cod} (${minuscula(nomeEnsaio(x.e))})`))}.`)] : []),
    ...(m.hip.length ? [p('Causas que mudaram de situação ou entraram nesta revisão:'), tabela([14 * MM, '*', 32 * MM, 32 * MM], [[th('Nº', ct), th('Causa'), th('Antes', ct), th('Agora', ct)], ...m.hip.map(h => [T(cods.get(h.id) || '—', { ...ct, bold: true, color: C.terra }), h.t || '—', h.antes ? centro([tag(H[h.antes])]) : T('nova', ct), centro([tag(H[h.st || 'aberta'])])])])] : []),
    ...(!m.ens.length && !m.hip.length ? [p('Não houve ensaio novo nem mudança na situação das causas.')] : [])];
}

// ---------- cautelar: comparação com a vistoria anterior ----------
export function comparacaoCautelar(X) {
  const { v, p, pl, P } = X, r = R.resultado(v), out = [];
  out.push(p(introResultado(X)));
  if (!r.ant.length) out.push(p(`A vistoria anterior não registrou anomalias aparentes ${P.objDe}.`));
  out.push(cartoes(X), ...tabelaResultado(X, X.via ? 'Trecho' : 'Ambiente'), ...notasResultado(X));
  const med = [...r.agora].filter(n => R.compararMedidas(n, { it: acharItem(n.itemId) || {} }).length).length;
  if (med) out.push(p(`A comparação das medidas foi feita em ${pl(med, 'ficha', 'fichas')}. Diferença de abertura menor que 0,1 mm ou de extensão menor que 5 cm pode vir da própria leitura e não foi tratada como evolução.`));
  return out;
}
