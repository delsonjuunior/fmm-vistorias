// Revisões do laudo (R01, R02…): por que a revisão foi feita, o resultado de cada ficha e a comparação com a vistoria anterior.
// v.revistoria guarda a última volta ao local. A revisão que só corrige o texto (revistoria.comp) continua mostrando o resultado dela.
// Usado nas telas, nas pendências, na planilha e no PDF. Não depende da tela.
import { numerarNCs, porNum, palavra } from './laudo.js';
import { lerNum } from './numero.js';
import { ehSaida } from './roteiro-locacao.js';

const cheio = s => String(s ?? '').trim() !== '';
const num = s => lerNum(s);
export const br = s => String(s ?? '').trim().replace('.', ',');
const pl = (n, s, p) => `${n} ${n === 1 ? s : p}`;
const lista = l => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} e ${l.at(-1)}`);

export const ehRev = v => !!v?.revisao && v.revisao !== 'R00';
export const soTexto = v => ehRev(v) && !!v.revistoria?.comp;                                   // esta revisão não teve nova vistoria
// A vistoria de saída da locação é um laudo novo, mas também compara cada ficha com a vistoria anterior, que é a de entrada
export const comVisita = v => ehSaida(v) || (ehRev(v) && (!v.revistoria?.comp || cheio(v.revistoria.data)));    // há resultado de nova vistoria para mostrar
export const voltou = v => ehRev(v) && !v.revistoria?.comp;                                      // esta revisão tem nova ida ao local, com os dados em v.revistoria
export const verificando = v => ehSaida(v) || voltou(v);                                         // cada ficha precisa de um resultado agora
export const proxRev = r => `R${String(+String(r).slice(1) + 1).padStart(2, '0')}`;
export const dataRef = v => (comVisita(v) && v.revistoria?.data) || v.vistoria?.data || '';     // data a que a situação do laudo se refere

// por que fazer a revisão: [chave, botão, explicação]
export function motivos(v) {
  const t = v.tipoLaudo, so = [['comp', `${t === 'parecer' ? 'Preciso' : 'Só preciso'} corrigir ou completar o ${palavra(v)}`, `${t === 'parecer' ? '' : 'Sem nova vistoria. '}Você escreve o que mudou, e isso sai no histórico de revisões.`]];
  if (t === 'parecer' || t === 'locacao') return so;   // documento livre: nova ida ao local pede um documento novo. Na locação, a volta ao imóvel é a vistoria de saída
  const rep = t === 'cautelar' ? ['Vistoriei o local de novo', 'Compare cada anomalia com a vistoria anterior: sem alteração, evoluiu ou reparada.']
    : t === 'inspecao' ? ['Voltei para conferir os serviços', 'Marque o que foi resolvido. O plano de ação fica só com o que falta.']
    : t === 'patologia' ? ['Voltei depois do reparo', 'Marque se cada dano foi resolvido ou se voltou.']
    : t === 'compra' ? ['Voltei ao imóvel', 'Marque o que foi resolvido. A lista de reparos fica só com o que falta.']
    : ['Voltei depois dos reparos', 'Marque cada não conformidade: corrigida, corrigida em parte ou não corrigida.'];
  return [['rep', ...rep], ...(t === 'patologia' ? [['ens', 'Tenho ensaio ou medição nova', 'Registre os resultados, compare cada dano e atualize as causas.']] : []), ...so];
}

// ---------- resultado de cada ficha ----------
// cor: o reparo foi feito? · tec: também registra o que piorou · cmp: só compara com a vistoria anterior, sem falar em reparo pedido
export const modo = v => (['cautelar', 'locacao'].includes(v.tipoLaudo) || v.revistoria?.tipo === 'ens' ? 'cmp' : ['inspecao', 'patologia', 'compra'].includes(v.tipoLaudo) ? 'tec' : 'cor');
const X = ['Não verificada', 'não verificada', 'não verificadas', 'não pôde ser verificada', 'não puderam ser verificadas'];
// [botão, contagem no singular, no plural, frase no singular, frase no plural]
const RES = {
  cor: { c: ['Corrigida', 'corrigida', 'corrigidas', 'foi corrigida', 'foram corrigidas'], p: ['Corrigida em parte', 'corrigida em parte', 'corrigidas em parte', 'foi corrigida só em parte', 'foram corrigidas só em parte'],
    n: ['Não corrigida', 'não corrigida', 'não corrigidas', 'não foi corrigida', 'não foram corrigidas'], x: X },
  tec: { c: ['Resolvida', 'resolvida', 'resolvidas', 'foi resolvida', 'foram resolvidas'], p: ['Resolvida em parte', 'resolvida em parte', 'resolvidas em parte', 'foi resolvida só em parte', 'foram resolvidas só em parte'],
    n: ['Não resolvida', 'não resolvida', 'não resolvidas', 'não foi resolvida', 'não foram resolvidas'], a: ['Agravada', 'agravada', 'agravadas', 'se agravou', 'se agravaram'], x: X },
  cmp: { n: ['Sem alteração', 'sem alteração', 'sem alteração', 'continua sem alteração', 'continuam sem alteração'], a: ['Evoluiu', 'evoluiu', 'evoluíram', 'evoluiu', 'evoluíram'],
    c: ['Reparada', 'reparada', 'reparadas', 'foi reparada', 'foram reparadas'], x: X },
  sai: { n: ['Igual à entrada', 'igual à entrada', 'iguais à entrada', 'continua igual', 'continuam iguais'], a: ['Piorou', 'pior', 'piores', 'piorou', 'pioraram'],
    c: ['Reparada', 'reparada', 'reparadas', 'foi reparada', 'foram reparadas'], x: X },
};
export const resultados = v => RES[ehSaida(v) ? 'sai' : modo(v)];
export const nomeRes = (v, s) => resultados(v)[s]?.[0] || '';
// cor do botão de cada resultado (classes de css/app.css)
export const corRes = (v, k) => (modo(v) === 'cmp' ? { n: 'C', a: 'NC', c: 'NA', x: 'IN' } : { c: 'C', p: 'NA', n: 'NC', a: 'AG', x: 'IN' })[k];
// fichas do laudo anterior separadas pelo resultado, mais as novas
export function resultado(v) {
  const ord = [...v.ncs].sort(porNum(numerarNCs(v))), ant = ord.filter(n => !n.novaRev), g = k => ant.filter(n => (n.rev?.s || 'x') === k);
  return { ant, novas: ord.filter(n => n.novaRev), c: g('c'), p: g('p'), n: g('n'), a: g('a'), x: g('x'), agora: ant.filter(n => !n.rev?.em) };   // agora: as que esta vistoria verificou (as demais já estavam resolvidas)
}
// "8 foram resolvidas, 1 foi resolvida só em parte e 2 não foram resolvidas"
export const fraseResultado = (v, R = resultado(v)) => {
  const l = Object.entries(resultados(v)).filter(([k]) => R[k].length), [k, t] = l[0] || [];
  if (l.length === 1 && R[k].length > 1) return k === 'x' || /^não /.test(t[3]) ? `nenhuma ${t[3].replace(/^não /, '')}` : `todas ${t[4]}`;   // "todas foram corrigidas", "nenhuma pôde ser verificada"
  return lista(l.map(([c, x]) => pl(R[c].length, x[3], x[4])));
};
// nenhuma das fichas antigas pôde ser verificada (ou ainda não tem resposta)
export const nenhumaVista = v => { const R = resultado(v); return !!R.agora.length && R.agora.every(n => (n.rev?.s || 'x') === 'x'); };
// nova vistoria sem nenhuma resposta, ficha nova ou ensaio novo: ainda não há o que concluir
export const semResultado = v => { if (!verificando(v)) return false; const R = resultado(v); return !!R.agora.length && !R.novas.length && R.agora.every(n => !n.rev?.s) && !(v.invest?.ens || []).some(e => !e.antes); };
// a ficha não pede mais providência
export const resolvida = (v, n) => comVisita(v) && !n.novaRev && n.rev?.s === 'c';
// na ficha nova, o que se sabia do elemento na vistoria anterior: 'C', 'NC', 'IN', 'NA' (não verificado) ou '' (não fazia parte)
export const antesDe = (v, n) => { const a = v.ambientes.find(x => x.id === n.ambId); return a?.antes ? a.antes[n.itemId] || 'NA' : ''; };

// ---------- medidas de antes e de agora ----------
// ficha → revistoria, rótulo, unidade e a menor diferença que conta como mudança (abaixo dela pode ser só a leitura)
const MEDS = [['abertura', 'ab', 'Abertura', 'mm', 0.1], ['medida2', 'ext', 'Extensão', 'm', 0.05], ['area', 'ar', 'Área', 'm²', 0.05], ['medida', 'med', 'Valor medido', '', null]];
export function medidasRev(n, { it = {}, sempre = [] } = {}) {
  return MEDS.map(([k, r, rot, un, tol]) => ({ k, r, tol, un: k === 'medida' ? n.unidade || it.medida || '' : un, rot: k === 'medida' ? it.mlabel || n.medNome || rot : k === 'medida2' && it.extra ? it.extra.replace(/\s*\(.*\)/, '') : rot }))
    .filter(m => cheio(n[m.k]) || cheio(n.rev?.[m.r]) || sempre.includes(m.k));
}
const dif = (a, b) => { const x = num(a), y = num(b); return x === null || y === null ? null : Math.round((y - x) * 1000) / 1000; };
export const txtDif = (d, un) => (d === null ? '—' : d === 0 ? 'igual' : `${d > 0 ? '+' : '−'}${String(Math.abs(d)).replace('.', ',')}${un ? ` ${un}` : ''}`);
// uma linha por medida refeita: primeira medida, as das revisões seguintes, a de agora e a diferença total
export function compararMedidas(n, op) {
  return medidasRev(n, op).filter(m => cheio(n.rev?.[m.r])).map(m => {
    const meio = (n.revs || []).filter(r => cheio(r[m.r])).map(r => [r.em, br(r[m.r])]), d = dif(n[m.k], n.rev[m.r]), u = meio.length ? dif(meio.at(-1)[1], n.rev[m.r]) : d, sim = x => m.tol !== null && x !== null && x >= m.tol - 1e-9;
    return { ...m, ini: br(n[m.k]), meio, agora: br(n.rev[m.r]), dif: d, mudou: sim(d), cresceu: sim(u) };   // cresceu: em relação à última medida
  });
}

// a medida cresceu, mas o resultado marcado diz que não mudou
export const contradiz = (v, n, op) => !!resultados(v).a && ['n', 'p', 'c'].includes(n.rev?.s) && !n.rev.em && compararMedidas(n, op).some(m => m.cresceu);

// ---------- criar a revisão ----------
// Cópia do laudo para a revisão seguinte. tipo: 'rep' nova vistoria; 'ens' ensaio novo; 'comp' só corrige o laudo. Quem chama copia as fotos.
// op: { id, hoje: 'aaaa-mm-dd', prazoDe: prazo em dias de cada ficha (inspeção predial) }
export function novaRevisao(V, tipo, { id, hoje, prazoDe }) {
  const n = JSON.parse(JSON.stringify(V)), nums = numerarNCs(V), R = V.revistoria || null, emissao = V.emitidoEm || hoje;
  n.historico = [...(V.historico || []), { rev: V.revisao, data: emissao, vistoria: dataRef(V), ...(ehRev(V) ? { tipo: R?.comp ? 'comp' : R?.tipo || 'rep', desc: R?.comp?.desc || '' } : {}) }];
  Object.assign(n, { id, origem: V.id, revisao: proxRev(V.revisao), criadoEm: new Date().toISOString(), assinatura: null, emitidoEm: null, emitidos: [], mudou: false, mudaOk: false, eqOk: tipo === 'comp' && !!V.eqOk });   // os PDFs guardados são do laudo anterior; os equipamentos da nova visita são confirmados de novo
  delete n.vez; delete n.por;
  n.ncs.forEach(x => { x.num = parseInt(nums[x.id].slice(3), 10); });   // daqui em diante o número da ficha não muda
  const au = n.inspecao?.auto; if (au) au.ass = null;   // a ciência é de cada emissão
  if (n.loc) n.loc.ass = n.loc.ass.map(x => ({ ...x, img: '', em: '', meta: null }));   // os nomes e as ressalvas ficam: só a assinatura é colhida de novo
  if (tipo === 'comp') { n.revistoria = { ...(R || { tipo: '', data: '' }), comp: { desc: '' } }; return n; }
  const revVis = R?.rev || V.revisao, em = R?.data || '';
  n.revistoria = { tipo, rev: n.revisao, data: hoje, acompanhantes: '', representante: '' };
  for (const a of n.ambientes) a.antes = Object.fromEntries(Object.entries(a.itens || {}).map(([k, x]) => [k, x.s || '']));   // para dizer o que se sabia do elemento onde surgir algo novo
  for (const x of n.ncs) {
    const r = x.rev, z = prazoDe?.(x);
    if (x.novaRev) { x.desde = revVis; delete x.novaRev; }
    if (r && (r.s || MEDS.some(m => cheio(r[m[1]])))) x.revs = [...(x.revs || []), { rev: revVis, em: r.em || em, s: r.s || '', t: nomeRes(V, r.s), obs: r.obs || '', ...Object.fromEntries(MEDS.map(m => [m[1], r[m[1]] || ''])) }];
    delete x.revAnt;
    x.rev = r?.s === 'c' ? { ...r, em: r.em || em } : { s: '', obs: '', fotos: [] };   // o que já estava resolvido continua assim, com a data em que foi verificado
    if (x.tec && z !== undefined && z !== '') x.tec.ini = x.tec.ini?.d === z ? x.tec.ini : { d: z, em: emissao };   // o prazo antigo continua contando da emissão antiga
  }
  if (n.ia) { delete n.ia.msg; n.ia.usos = (n.ia.usos || []).map(u => (u.k === 'obsRev' ? { ...u, velho: true } : u)); }   // a mensagem ao cliente é de cada emissão; o texto da revistoria anterior foi para o histórico da ficha
  if (n.cautelar) Object.assign(n.cautelar, { assOcupante: null, acesso: '', tentativas: '' });   // o acesso e o termo são da nova vistoria: nova resposta e nova assinatura
  if (au) Object.assign(au, { gar: '', garM: '', garTxt: '' });   // a segurança e a estabilidade dependem do que a nova vistoria mostrar
  if (n.inspecao) { const { docs, manut, usoEd, cert } = n.inspecao; n.inspecao.antes = JSON.parse(JSON.stringify({ docs, manut, usoEd, cert, data: dataRef(V) })); }
  if (n.invest) { n.invest.hip.forEach(h => { h.antes = h.st || 'aberta'; }); n.invest.ens.forEach(e => { e.antes = true; }); }
  return n;
}
// revisão com que o resultado é comparado: a que veio antes da última vistoria
export function revisaoBase(v) { if (ehSaida(v)) return { rev: 'entrada', data: v.loc.ent.emitido, vistoria: v.loc.ent.data }; const h = v.historico || [], i = h.findIndex(x => x.rev === v.revistoria?.rev); return (i > 0 ? h[i - 1] : h.at(-1)) || { rev: 'R00', data: '', vistoria: v.vistoria?.data }; }
// todas as idas ao local, da primeira à última: [{ rev, data }]. A primeira e a última valem pelos campos do laudo, que podem ter sido corrigidos
export function visitas(v) {
  if (ehSaida(v)) return [{ rev: 'entrada', data: v.loc.ent.data }, { rev: 'saída', data: v.vistoria?.data || '' }];
  const l = (v.historico || []).filter(h => h.tipo !== 'comp').map(h => ({ rev: h.rev, data: h.vistoria }));
  if (!soTexto(v)) l.push({ rev: v.revisao || 'R00', data: '' });
  if (l.length > 1) l.at(-1).data = dataRef(v);
  if (l.length) l[0].data = v.vistoria?.data || l[0].data;
  return l;
}
// emissão de onde os prazos deste laudo contam: a revisão que só corrige o texto não muda os prazos
export function emissaoPrazo(v, emissao) { if (soTexto(v)) { const h = [...(v.historico || [])].reverse().find(x => x.tipo !== 'comp'); if (h) return { data: h.data, rev: h.rev }; } return { data: emissao, rev: '' }; }
