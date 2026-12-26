// Data possível de entrega: soma as horas que faltam nos laudos em andamento e distribui pelos dias úteis, na ordem dos prazos. Regras sem tela.
import * as G from './gestao.js';
import { doDiaMarcado, duraServ } from './agenda.js';

export const HORAS_DIA = 4;   // horas de laudo por dia útil, enquanto a empresa não diz outra
export const porDia = E => (E?.horasDia > 0 ? E.horasDia : HORAS_DIA);
const MAX = 400;   // dias à frente em que a conta para
// horas previstas: as do cálculo do preço ou digitadas; depois, a média do que foi anotado em serviços iguais; por último, a tabela de preços. de: 'serv', 'media', 'tabela' ou '' (não dá para saber)
export function previstas(D, P, s) {
  if (s.horasEst > 0) return { h: s.horasEst, de: 'serv' };
  const l = D.servicos.filter(x => x.id !== s.id && x.tipo === s.tipo && ['entregue', 'fim'].includes(x.etapa) && !x.semHoras).map(G.horasDe).filter(Boolean); if (l.length > 2) return { h: Math.round(2 * l.reduce((a, b) => a + b, 0) / l.length) / 2, de: 'media' };
  const t = G.precoDe(P, s.tipo), h = t && (t.hBase > 0 || t.hM2 > 0) ? G.calcular(P, { area: s.prop?.area || 0, ...(s.calc || {}), tipo: s.tipo }).horas : 0; return h > 0 ? { h: G.r2(h), de: 'tabela' } : { h: 0, de: '' };
}
const conta = s => ['fechado', 'execucao'].includes(s.etapa) && s.tipo !== 'visita' && !G.tipoServ(s.tipo).mensal;
// o que ainda falta de escritório em cada serviço fechado. A vistoria que ainda vai acontecer sai da conta: ela já ocupa a agenda. pode: o primeiro dia em que dá para trabalhar nele
export function fila(D, P, h = G.hojeISO()) {
  const am = G.maisDias(h, 1);
  return D.servicos.filter(conta).map(s => {
    const vs = D.vistorias.filter(v => v.servicoId === s.id), pronto = vs.length > 0 && vs.every(v => v.emitidoEm && !v.mudou), p = previstas(D, P, s), futura = s.vistoria && s.vistoria >= h, campo = futura ? duraServ(s) / 60 : 0;
    const falta = pronto ? 0 : p.de ? Math.max(1, G.r2(p.h - G.horasDe(s) - campo)) : 0; return { s, falta, de: p.de, pronto, pode: futura ? G.maisDias(s.vistoria, 1) : am, entrega: s.entrega || '', semData: G.comVistoria(s.tipo) && !s.vistoria && !vs.length };
  }).filter(x => !x.pronto);
}
// distribui as horas dia a dia. novo: { horas, desde } de um pedido que ainda não entrou, sempre no fim da fila. Devolve o dia em que cada um termina
export function simular(D, E, { novo = null, h = G.hojeISO(), fora = '' } = {}) {
  const P = G.precos(E || {}), pd = porDia(E), gente = Math.max(1, (E?.engenheiros || []).filter(e => String(e.nome || '').trim()).length), l = fila(D, P, h).filter(x => x.s.id !== fora).sort((a, b) => (a.entrega || '9').localeCompare(b.entrega || '9') || a.pode.localeCompare(b.pode)).map(x => ({ ...x, r: x.falta, fim: x.falta ? '' : h })), nv = novo && { r: novo.horas, pode: novo.desde || G.maisDias(h, 1), fim: '' }, todos = [...l, ...(nv ? [nv] : [])];
  let d = h, uteis = 0; for (let i = 0; i < MAX && todos.some(x => x.r > 0); i++) {
    d = G.maisUteis(d, 1); uteis++; const oc = G.soma(doDiaMarcado(D, d).filter(e => e.hora && !e.laudo), e => e.min || 60) / 60; let c = Math.min(pd, Math.max(0, 8 * gente - oc));
    for (const x of todos) if (c > 0 && x.r > 0 && x.pode <= d) { const u = Math.min(c, x.r); x.r = G.r2(x.r - u); c = G.r2(c - u); if (x.r <= 0) { x.fim = d; x.uteis = uteis; } }
  }
  return { l: l.map(x => ({ ...x, passa: !!x.entrega && !!x.fim && x.fim > x.entrega })), falta: G.soma(l, x => x.falta), sem: l.filter(x => !x.de), novo: nv && nv.fim ? { fim: nv.fim, uteis: nv.uteis } : null, pd };
}
// o que cada pessoa tem nas mãos: serviços em andamento, horas de laudo que faltam, tarefas em aberto e o próximo prazo. id '' é o que está sem responsável. A tarefa sem nome é de quem cuida do serviço
export function carga(D, E, h = G.hojeISO()) {
  const eq = (E?.engenheiros || []).filter(e => String(e.nome || '').trim()), dono = id => (eq.some(e => e.id === id) ? id : ''), F = fila(D, G.precos(E || {}), h), an = D.servicos.filter(s => ['fechado', 'execucao'].includes(s.etapa)), T = D.atividades.filter(a => !a.feitoEm).map(a => dono(a.quem || D.servicos.find(s => s.id === a.servicoId)?.resp));
  return [...eq.map(e => [e.id, e.nome.trim()]), ['', 'Sem responsável']].map(([id, nome]) => {
    const l = an.filter(s => dono(s.resp) === id), f = F.filter(x => dono(x.s.resp) === id), z = l.filter(s => s.entrega).sort((a, b) => a.entrega.localeCompare(b.entrega));
    return { id, nome, n: l.length, falta: G.soma(f, x => x.falta), sem: f.filter(x => !x.de).length, tar: T.filter(q => q === id).length, prazo: z.find(s => s.entrega >= h)?.entrega || '', atraso: z.filter(s => s.entrega < h).length };
  }).filter(x => x.id || x.n || x.tar);
}
// tamanho de um pedido comum: a mediana das horas dos serviços dos últimos 12 meses
export function comum(D, P, h = G.hojeISO()) {
  const de = G.maisMeses(h, -12), l = D.servicos.filter(s => !G.tipoServ(s.tipo).mensal && s.tipo !== 'visita' && s.etapa !== 'perdido' && G.diaDe(s.criadoEm || '') >= de).map(s => (['entregue', 'fim'].includes(s.etapa) && G.horasDe(s)) || s.horasEst || 0).filter(Boolean).sort((a, b) => a - b); return l.length > 2 ? Math.max(1, Math.round(l[Math.floor(l.length / 2)])) : 0;
}
// para a proposta e para o aceite: em quantos dias úteis cabe este serviço, com a fila de hoje. null quando não dá para saber as horas
export function cabe(D, E, s, h = G.hojeISO()) {
  if (s.tipo === 'visita' || G.tipoServ(s.tipo).mensal) return null; const p = previstas(D, G.precos(E), s); if (!p.de) return null; const r = simular(D, E, { h, fora: s.id, novo: { horas: Math.max(1, p.h - G.horasDe(s)), desde: s.vistoria >= h ? G.maisDias(s.vistoria, 1) : '' } }); return r.novo && { ...r.novo, horas: p.h, de: p.de, fila: r.l.length };
}
// a mesma conta em uma frase. prazo: os dias úteis digitados. n: quantos dias usar, quando vale oferecer
export function dica(D, E, s, prazo = Number(s.prazo) || 0, h = G.hojeISO()) {
  const c = cabe(D, E, s, h); if (!c) return null; const q = `${c.uteis} ${c.uteis > 1 ? 'dias úteis' : 'dia útil'}, em ${G.dataBR(c.fim)}`;
  if (!prazo) return { al: false, n: c.uteis, t: `Com a fila de hoje e ${G.n1(c.horas)} h para este serviço, dá para entregar em ${q}.` };
  return prazo < c.uteis ? { al: true, n: c.uteis, t: `Com a fila de hoje e ${G.n1(c.horas)} h para este serviço, ele fica pronto em ${q}.` } : { al: false, n: 0, t: `Cabe na fila de hoje: o serviço ficaria pronto em ${q}.` };
}
