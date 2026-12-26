// Caixa da empresa: saldo, previsão de 90 dias, mínimo do mês, imposto, Fator R e números do mês fechado. Regras sem tela; as telas estão em telasituacao.js.
// É a soma do que a empresa lançou neste aparelho. O app não consulta banco, não faz a contabilidade e não decide o regime do imposto: isso é com o contador.
import * as db from './db.js';
import * as G from './gestao.js';
import * as F from './fixas.js';
import * as K from './cartao.js';

const mesDe = d => (d || '').slice(0, 7), sinal = l => (l.tipo === 'rec' ? l.valor : -l.valor);
const fimDoMes = m => G.maisDias(`${G.mesMais(m, 1)}-01`, -1);

// ---------- saldo ----------
// { id: 'saldo', tipo: 'saldo', em: dia, valor, ts: a hora em que foi informado, hist }. O que foi recebido ou pago depois disso entra na conta.
// No mesmo dia, vale a hora em que o pagamento foi anotado: o que veio antes já estava no saldo do banco
const depois = (S, l) => l.pago > S.em || (l.pago === S.em && !!l.pgEm && l.pgEm > S.ts);
export function saldoEm(D, d = G.hojeISO()) {
  const S = D.saldo; if (!S) return null; if (d >= S.em) return G.r2(S.valor + G.soma(D.lancamentos.filter(l => l.pago && l.pago <= d && depois(S, l)), sinal));
  return G.r2(S.valor - G.soma(D.lancamentos.filter(l => l.pago && l.pago > d && l.pago <= S.em && !depois(S, l)), sinal));   // de um dia para trás: desfaz o que aconteceu entre os dois
}
export async function gravarSaldo(D, valor, em = G.hojeISO()) {
  const S = D.saldo, esperado = S ? saldoEm(D, em) : null, dif = esperado === null ? 0 : G.r2(valor - esperado), ts = new Date().toISOString();
  const n = { id: 'saldo', tipo: 'saldo', em, valor: G.r2(valor), ts, hist: [...(S?.hist || []), { em, valor: G.r2(valor), ...(esperado === null ? {} : { dif }) }].slice(-24), ...(S?.criadoEm ? { criadoEm: S.criadoEm } : {}) };
  await db.gravar('lancamentos', n); D.saldo = n; return { dif, ts };
}

// ---------- imposto ----------
// estimativa: a porcentagem informada em Preços sobre o que entrou no mês. O vencimento é o do Simples: dia 20 do mês seguinte ou, sem expediente, o próximo dia útil
const tributa = l => l.tipo === 'rec' && l.cat !== 'Reembolso';
export function vencImposto(m) { let d = `${G.mesMais(m, 1)}-20`; while (new Date(`${d}T12:00`).getDay() % 6 === 0 || G.feriado(d)) d = G.maisDias(d, 1); return d; }
export const receitaDe = (D, m, ate = '9') => G.soma(D.lancamentos.filter(l => tributa(l) && l.pago && mesDe(l.pago) === m && l.pago <= ate));
const temImposto = (D, m) => D.lancamentos.some(l => l.tipo === 'desp' && l.cat === 'Impostos' && mesDe(l.pago || l.venc) === m);   // já lançado, à mão ou como conta fixa: a estimativa não entra
// o que separar: o do mês passado, se ainda vai vencer, e o deste mês até hoje
export function reserva(D, P, h = G.hojeISO()) {
  if (!(P.imposto > 0)) return []; const m = mesDe(h);
  return [G.mesMais(m, -1), m].map(x => ({ m: x, venc: vencImposto(x), base: receitaDe(D, x, h) })).filter(x => x.venc >= h && x.base > 0 && !temImposto(D, mesDe(x.venc))).map(x => ({ ...x, v: G.r2(x.base * P.imposto) }));
}

// ---------- previsão ----------
// soma o que já está contratado e desconta o que há para pagar, dia a dia. O recebimento em atraso fica de fora até ser pago, e a conta em atraso sai já
export function previsao(D, P, { h = G.hojeISO(), dias = 90 } = {}) {
  const fim = G.maisDias(h, dias), mov = [], ini = saldoEm(D, h), por = (d, v, k, t, l = null) => mov.push({ d: d < h ? h : d, v: G.r2(v), k, t, l }), serv = new Map(D.servicos.map(s => [s.id, s])); let atraso = 0, nAtraso = 0;
  for (const l of D.lancamentos) {
    if (l.pago) { if (l.pago > h && l.pago <= fim) por(l.pago, sinal(l), l.tipo === 'rec' ? 'rec' : 'desp', l.desc || l.cat, l); continue; }   // cartão: já foi pago pelo cliente e cai depois
    if (l.semData || !l.venc || l.venc > fim || serv.get(l.servicoId)?.etapa === 'perdido') continue;
    if (l.tipo === 'desp') { por(l.venc, -l.valor, l.fixa ? 'fixa' : 'desp', l.desc || l.cat, l); continue; }
    if (l.venc < h) { atraso += l.valor; nAtraso++; continue; }
    por(l.venc, l.forma === 'Cartão' ? K.receber(P, l.valor, { n: l.parc || 1, meio: l.meio, band: l.band }).liq : l.valor, 'rec', l.desc || l.cat, l);
  }
  if (P.imposto > 0) for (let i = -1; i < 12; i++) {
    const m = G.mesMais(mesDe(h), i), v = vencImposto(m); if (v > fim) break; if (v < h || temImposto(D, mesDe(v))) continue;
    const base = receitaDe(D, m) + G.soma(mov.filter(x => x.l && !x.l.pago && tributa(x.l) && mesDe(x.d) === m), x => x.l.valor); if (base > 0) por(v, -base * P.imposto, 'imp', `Imposto sobre as entradas de ${G.MESES[+m.slice(5) - 1]}`);
  }
  mov.sort((a, b) => a.d.localeCompare(b.d) || b.v - a.v);
  const semData = G.soma(D.servicos.filter(s => ['fechado', 'execucao', 'entregue'].includes(s.etapa)), s => G.resumoServ(s, D.lancamentos).semLanc), em = d => G.r2((ini ?? 0) + G.soma(mov.filter(x => x.d <= d), x => x.v));
  // o ponto mais baixo e o primeiro dia sem dinheiro: no mesmo dia, o que sai é contado antes do que entra
  let min = { v: ini ?? 0, d: h }, zero = (ini ?? 0) < 0 ? h : ''; for (const d of new Set(mov.map(x => x.d))) { const v = G.r2(em(d) - G.soma(mov.filter(x => x.d === d && x.v > 0), x => x.v)); if (v < min.v) min = { v, d }; if (v < 0 && !zero) zero = d; }
  const partes = [30, 60, 90].filter(n => n <= dias).map((n, i, a) => { const de = i ? G.maisDias(h, a[i - 1]) : '', ate = G.maisDias(h, n), l = mov.filter(x => (!i || x.d > de) && x.d <= ate), s = (...k) => G.soma(l.filter(x => k.includes(x.k)), x => x.v); return { n, d: ate, rec: s('rec'), contas: s('desp', 'fixa'), imp: s('imp'), v: em(ate) }; });
  return { ini, h, fim, mov, partes, min, zero, atraso: G.r2(atraso), nAtraso, semData };
}

// ---------- quanto precisa entrar ----------
// contas fixas divididas pelo que sobra de cada real recebido, depois do imposto e dos custos de cada serviço (ART, deslocamento, taxa do cartão)
export function minimo(D, P, h = G.hojeISO()) {
  const m = mesDe(h), de = G.mesMais(m, -12), no = l => l.pago && mesDe(l.pago) >= de && mesDe(l.pago) < m, pg = D.lancamentos.filter(no), rec = G.soma(pg.filter(tributa)), cs = G.soma(pg.filter(l => l.tipo === 'desp' && (l.servicoId || l.doRec)));
  const mr = new Set(pg.filter(tributa).map(l => mesDe(l.pago))), vari = mr.size > 2 && rec > 0 ? Math.min(0.6, cs / rec) : 0, fixas = F.totalMes(D.fixas, m), imp = D.fixas.some(f => F.ativa(f, m) && f.cat === 'Impostos') ? 0 : P.imposto || 0, sobra = 1 - imp - vari, n = mr.size ? Math.min(12, nMeses([...mr].sort()[0], m)) : 0;   // imposto cadastrado como conta fixa já está na soma delas
  return { fixas, vari, v: fixas && sobra > 0.05 ? G.r2(fixas / sobra) : 0, media: n ? G.r2(rec / n) : 0, n };   // n: meses completos desde o primeiro recebimento, até 12
}
const nMeses = (a, b) => (+b.slice(0, 4) - +a.slice(0, 4)) * 12 + +b.slice(5, 7) - +a.slice(5, 7);
export const meta = (E, mn) => (E.meta > 0 ? { v: E.meta, minha: true } : { v: mn.v, minha: false });

// ---------- a frase do alto ----------
// tom: 'al' (vai faltar), 'aten' (fica justo) ou 'ok'
export function frase(pv, mn) {
  const dia = d => G.dataBR(d).slice(0, 5); if (pv.ini === null) return null;
  if (pv.ini < 0) return { tom: 'al', t: `O caixa está negativo hoje.${pv.min.v < pv.ini ? ` No pior dia, ${dia(pv.min.d)}, faltam ${G.brl0(-pv.min.v)}.` : ''}` };
  if (pv.min.v < 0) return { tom: 'al', t: `Com o que já está fechado, o dinheiro acaba em ${dia(pv.zero)}${pv.zero === pv.min.d ? `: faltam ${G.brl0(-pv.min.v)}` : `. No pior dia, ${dia(pv.min.d)}, faltam ${G.brl0(-pv.min.v)}`}.` };
  const f = pv.partes.at(-1).v; if (mn.fixas && f < mn.fixas) return { tom: 'aten', t: 'Com o que já está fechado, o caixa chega perto de zero em 90 dias.' };
  if (mn.fixas && pv.min.v < mn.fixas) return { tom: 'aten', t: `O caixa aguenta os próximos 90 dias, mas fica justo em ${dia(pv.min.d)}.` };
  return { tom: 'ok', t: 'Com o que já está fechado, o caixa aguenta os próximos 90 dias.' };
}

// ---------- resultado de cada mês ----------
export function resultados(D, h = G.hojeISO()) {
  const l = G.serie(D.lancamentos, mesDe(h), 12).map(x => ({ ...x, v: G.r2(x.rec - x.desp) })), i = l.findIndex(x => x.rec || x.desp), v = i < 0 ? [] : l.slice(i), a = +h.slice(0, 4), doAno = n => { const y = D.lancamentos.filter(x => x.pago && x.pago <= h && +x.pago.slice(0, 4) === n), q = t => G.soma(y.filter(x => x.tipo === t)); return { ano: n, rec: q('rec'), desp: q('desp'), res: G.r2(q('rec') - q('desp')) }; };
  return { l: v, vermelho: v.filter(x => x.v < 0).length, ...doAno(a), anos: [doAno(a), ...(+h.slice(5, 7) < 4 ? [doAno(a - 1)] : [])].filter(x => x.rec || x.desp) };   // anos: até março, o ano que acabou aparece junto
}

// ---------- Fator R ----------
// folha e pró-labore divididos pela receita bruta, nos doze meses anteriores ao atual (LC 123/2006, art. 18, §§ 5º-J, 5º-K e 24). A partir de 28%, a engenharia passa do Anexo V para o Anexo III.
// Aqui é uma conta aproximada, com o que foi lançado: a declarada pelo contador é a que vale
export const FOLHA = ['Pró-labore', 'Salários e encargos'], CORTE = 0.28;
export function fatorR(D, h = G.hojeISO()) {
  const m = mesDe(h), de = G.mesMais(m, -12), pg = D.lancamentos.filter(l => l.pago && mesDe(l.pago) >= de && mesDe(l.pago) < m), receita = G.soma(pg.filter(tributa)), folha = G.soma(pg.filter(l => l.tipo === 'desp' && FOLHA.includes(l.cat))), pri = pg.map(l => mesDe(l.pago)).sort()[0];
  return { receita, folha, de, ate: G.mesMais(m, -1), n: pri ? nMeses(pri, m) : 0, r: receita > 0 ? folha / receita : null, falta: receita > 0 ? G.r2(Math.max(0, receita * CORTE - folha)) : 0 };
}

// ---------- fechar o mês ----------
// tudo o que entra na página do mês. Conta o dia em que o dinheiro entrou ou saiu
export function doMes(D, P, E, m, h = G.hojeISO()) {
  const fim = fimDoMes(m), L = D.lancamentos, no = l => l.pago && mesDe(l.pago) === m, R = L.filter(l => l.tipo === 'rec' && no(l)).sort((a, b) => a.pago.localeCompare(b.pago)), S = L.filter(l => l.tipo === 'desp' && no(l)), q = (t, x) => G.soma(L.filter(l => l.tipo === t && l.pago && mesDe(l.pago) === x));
  const ab = L.filter(l => !l.pago && !l.semData && l.venc && l.venc <= (fim < h ? fim : h) && D.servicos.find(s => s.id === l.servicoId)?.etapa !== 'perdido'), a = G.mesMais(m, -1), mn = minimo(D, P, fim < h ? G.maisDias(fim, 1) : h), rec = G.soma(R), desp = G.soma(S), base = receitaDe(D, m);
  const o = { m, fim, R, S, rec, desp, res: G.r2(rec - desp), cats: G.porGrupo(S, l => l.cat), ant: { m: a, rec: q('rec', a), desp: q('desp', a) }, notas: L.filter(l => l.tipo === 'rec' && l.nf === 'ok' && mesDe(l.nfData || l.pago) === m), semNota: L.filter(l => l.tipo === 'rec' && l.nf === 'emitir' && l.pago && l.pago <= fim),
    aReceber: ab.filter(l => l.tipo === 'rec'), aPagar: ab.filter(l => l.tipo === 'desp'), semCat: S.filter(l => !l.cat), meta: meta(E, mn), imposto: P.imposto > 0 && base > 0 ? { v: G.r2(base * P.imposto), venc: vencImposto(m), p: P.imposto } : null, saldo: D.saldo ? saldoEm(D, fim < h ? fim : h) : null, fechado: D.meses.find(x => x.mes === m) || null };
  o.ant.res = G.r2(o.ant.rec - o.ant.desp); return o;
}
export const mudouDepois = (o, f = o.fechado) => !!f && (G.r2(f.rec) !== o.rec || G.r2(f.desp) !== o.desp);
export async function fecharMes(o, obs = '') { const n = { ...(o.fechado || {}), id: `mes-${o.m}`, tipo: 'mes', mes: o.m, em: G.hojeISO(), rec: o.rec, desp: o.desp, obs: obs.trim() }; await db.gravar('lancamentos', n); return n; }
export const reabrirMes = o => db.excluir('lancamentos', `mes-${o.m}`);
// o mês passado ainda não foi fechado, e já há o que fechar
export function mesParaFechar(D, h = G.hojeISO()) { const m = G.mesMais(mesDe(h), -1); return +h.slice(8) <= 10 && (D.meses.length || D.saldo) && !D.meses.some(x => x.mes === m) && D.lancamentos.some(l => l.pago && mesDe(l.pago) === m) ? m : ''; }

// ---------- avisos ----------
// para o Meu dia: fechar o mês que passou e o imposto que vai vencer. O valor do imposto é estimado: o certo é o da guia
export function avisosCaixa(D, h = G.hojeISO()) {
  const out = [], m = G.mesMais(mesDe(h), -1), nome = G.MESES[+m.slice(5) - 1], f = mesParaFechar(D, h), P = G.precos(D.E || {}), v = vencImposto(m), falta = G.entre(h, v), x = P.imposto > 0 && falta <= 7 && !temImposto(D, mesDe(v)) ? G.r2(receitaDe(D, m) * P.imposto) : 0;
  if (f) out.push({ k: 'concluir', g: 'tarefa', u: 6, t: `Fechar ${nome}`, s: 'Conferir as contas e guardar a página do mês', h: `#/gestao/situacao/fechar/${f}`, d: h, n: 0, a: 'abrir' });
  if (x > 0) out.push({ k: 'pagar', g: 'dinheiro', u: falta < 0 ? 3 : 6, t: `Imposto de ${nome}: cerca de ${G.brl0(x)}`, s: 'Lance o valor da guia do contador', h: '#/gestao/situacao', d: v, n: falta, a: 'imposto', id: m, v: x });
  return out;
}
