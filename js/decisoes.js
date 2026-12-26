// Decisões: quanto rende cada tipo de serviço, de onde vêm os clientes, por que as propostas não fecham e quanto tempo leva cada etapa. Regras sem tela; a tela está em telasituacao.js.
import * as G from './gestao.js';
import * as F from './fixas.js';

export const MIN = 3;   // com menos casos do que isso, o app mostra o número e não tira conclusão
const FECHOU = ['fechado', 'execucao', 'entregue', 'fim'], mediana = l => { const o = [...l].sort((a, b) => a - b), n = o.length; return n ? (n % 2 ? o[(n - 1) / 2] : (o[n / 2 - 1] + o[n / 2]) / 2) : null; };
export const fechouEm = s => s.fechadoEm || (FECHOU.includes(s.etapa) ? (s.hist || []).find(x => FECHOU.includes(x.e))?.em || G.diaDe(s.criadoEm || '') : '');
export const entregou = s => s.entregueEm || (s.etapa === 'fim' ? s.fimEm : '') || '';

// ---------- quanto rende cada hora ----------
// valor do serviço, menos o imposto e os custos dele, dividido pelas horas anotadas. Conta o que foi entregue; no contrato mensal, o que entrou e as horas do período
export function rendimento(D, P, de = '') {
  const g = new Map(), por = (tipo, liq, h, n = 1) => { const x = g.get(tipo) || { tipo, n: 0, h: 0, liq: 0, sem: 0 }; if (h > 0) { x.n += n; x.h += h; x.liq += liq; } else x.sem += n; g.set(tipo, x); };
  for (const s of D.servicos) {
    if (G.tipoServ(s.tipo).mensal) { const hs = (s.horas || []).filter(x => (x.d || '') >= de), l = D.lancamentos.filter(x => x.servicoId === s.id && x.pago && x.pago >= de), rec = G.soma(l.filter(x => x.tipo === 'rec')), n = new Set(hs.map(x => (x.d || '').slice(0, 7))).size; if (rec > 0 && n) por(s.tipo, rec * (1 - (P.imposto || 0)) - G.soma(l.filter(x => x.tipo === 'desp')), G.soma(hs, x => Number(x.h) || 0), n); continue; }
    const em = entregou(s); if (!em || em < de) continue; const r = G.resumoServ(s, D.lancamentos, P.imposto || 0); if (r.base > 0) por(s.tipo, r.liq, r.h);
  }
  return [...g.values()].map(x => ({ ...x, h: G.r2(x.h), hora: x.h ? G.r2(x.liq / x.h) : 0 })).sort((a, b) => b.hora - a.hora);
}
// quanto cada hora precisa render: as contas fixas do mês divididas pelas horas que a empresa costuma anotar por mês. Sem isso, o mínimo que a empresa escreveu em Preços
export function minimoHora(D, P, h = G.hojeISO()) {
  const m = h.slice(0, 7), de = G.mesMais(m, -12), por = new Map(), fixas = F.totalMes(D.fixas, m);
  for (const s of D.servicos) for (const x of s.horas || []) { const k = (x.d || '').slice(0, 7); if (k >= de && k < m) por.set(k, (por.get(k) || 0) + (Number(x.h) || 0)); }
  const n = por.size, media = n ? G.r2([...por.values()].reduce((a, b) => a + b, 0) / n) : 0;
  return fixas > 0 && n >= MIN && media > 0 ? { v: G.r2(fixas / media), de: 'fixas', fixas, media, n } : P.minHora > 0 ? { v: P.minHora, de: 'preco', fixas, media, n } : { v: 0, de: '', fixas, media, n };
}
const E = l => (l.length > 1 ? `${l.slice(0, -1).join(', ')} e ${l.at(-1)}` : l[0] || ''), min1 = t => t.replace(/^./, x => x.toLowerCase());
export function fraseRende(l, mn) {
  const c = l.filter(x => x.n >= MIN), r = mn.v ? c.filter(x => x.hora < mn.v) : [], q = ['', 'Um serviço não paga', 'Dois serviços não pagam', 'Três serviços não pagam', 'Quatro serviços não pagam'][r.length] || `${r.length} serviços não pagam`;
  if (!c.length) return { tom: 'info', t: `Ainda não dá para concluir quanto rende cada serviço. São precisos pelo menos ${MIN} serviços entregues do mesmo tipo, com as horas anotadas.` };
  if (!mn.v) return { tom: 'info', t: 'Falta saber quanto cada hora precisa render. Cadastre as contas fixas e continue anotando as horas, ou escreva o mínimo por hora em Preços.' };
  return r.length ? { tom: 'aten', t: `${q} a própria hora: ${E(r.map(x => min1(G.tipoServ(x.tipo).c)))}.` } : { tom: 'ok', t: `Todos os serviços com ${MIN} casos ou mais pagam a própria hora.` };
}

// ---------- de onde vêm e por que não fecham ----------
export const SEM_ORIGEM = 'Não informada', SEM_MOTIVO = 'Não informado';
export const origemDo = s => (s.origem || '').trim() || SEM_ORIGEM, motivoDo = s => (s.motivo || '').trim() || SEM_MOTIVO;
// com resposta no período: fechou ou não fechou
export const respondido = (s, de = '') => { const f = fechouEm(s); return f ? f >= de : s.etapa === 'perdido' && (s.perdidoEm || '') >= de; };
export function origens(D, de = '') {
  const g = new Map(); for (const s of D.servicos) { if (!respondido(s, de)) continue; const k = origemDo(s), x = g.get(k) || { k, sim: 0, n: 0, v: 0 }; x.n++; if (fechouEm(s)) { x.sim++; x.v = G.r2(x.v + (s.valor || 0)); } g.set(k, x); }
  return [...g.values()].sort((a, b) => b.sim - a.sim || b.v - a.v || b.n - a.n);
}
export const perdido = (s, de = '') => s.etapa === 'perdido' && !s.fechadoEm && (s.perdidoEm || '') >= de;
export function motivos(D, de = '') {
  const g = new Map(); for (const s of D.servicos) { if (!perdido(s, de)) continue; const k = motivoDo(s), x = g.get(k) || { k, n: 0, v: 0 }; x.n++; x.v = G.r2(x.v + (s.valor || 0)); g.set(k, x); }
  return [...g.values()].sort((a, b) => b.n - a.n || b.v - a.v);
}

// ---------- quanto tempo leva cada etapa ----------
// a mediana: metade levou menos, metade levou mais. Um caso muito demorado não distorce
export function tempos(D, de = '') {
  const L = D.servicos.filter(s => !G.tipoServ(s.tipo).mensal), dif = (a, b) => (a && b ? G.entre(G.diaDe(a), G.diaDe(b)) : null), pagoEm = s => { const r = G.resumoServ(s, D.lancamentos); return r.R.length && !r.falta && !r.semLanc ? r.R.map(l => l.pago).sort().at(-1) : ''; };
  const m = (t, f, fim) => { const v = L.filter(s => (fim(s) || '') >= de).map(f).filter(x => x !== null && x >= 0); return { t, n: v.length, d: mediana(v) }; };
  const pz = L.filter(s => s.entrega && s.entregueEm && s.entregueEm >= de);
  return { l: [m('Do pedido até a proposta', s => dif(s.criadoEm, s.propEm), s => s.propEm), m('Da proposta até a resposta', s => dif(s.propEm, fechouEm(s) || s.perdidoEm), s => (s.propEm ? fechouEm(s) || s.perdidoEm : '')), m('Do aceite até a entrega', s => dif(fechouEm(s), s.entregueEm), s => s.entregueEm), m('Da entrega até receber tudo', s => { const p = pagoEm(s); return p && s.entregueEm ? Math.max(0, dif(s.entregueEm, p)) : null; }, s => (s.entregueEm ? pagoEm(s) : ''))].filter(x => x.n), prazo: { n: pz.length, ok: pz.filter(s => s.entregueEm <= s.entrega).length } };
}
