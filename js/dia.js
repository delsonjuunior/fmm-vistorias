// Meu dia: separa os avisos da gestão no que é para agora, no que vem depois e no que foi adiado. Regras sem tela.
// O Início, o painel da Gestão e a tela Meu dia usam estas mesmas listas.
import { LS } from './espaco.js';
import * as G from './gestao.js';
import { doDia } from './agenda.js';
import { avisosCaixa } from './caixa.js';
import { avisosHoras } from './horas.js';
import { avisosDepois } from './depois.js';
import { nomeCli } from './clientes.js';
import { plural, listaTxt } from './analise.js';
import { pode } from './acesso.js';

// ---------- adiar ----------
// um aviso adiado some até a data escolhida. Fica só neste aparelho: não muda o serviço nem o lançamento
const CH = 'fmm-adiados';
export const chaveDe = a => [a.a, a.id || a.lid || a.vid || a.eid || a.sid || '', a.a === 'abrir' ? a.h : ''].filter(Boolean).join('|');
export function adiados(h = G.hojeISO()) { let o = {}; try { o = JSON.parse(LS.getItem(CH)) || {}; } catch { o = {}; } return Object.fromEntries(Object.entries(o).filter(([, d]) => d > h)); }
export function adiar(a, ate = '') { const o = adiados(); if (ate) o[chaveDe(a)] = ate; else delete o[chaveDe(a)]; try { LS.setItem(CH, JSON.stringify(o)); } catch { /* sem espaço */ } }

// ---------- listas ----------
const hora = a => `${a.t} ${a.s}`.match(/\b\d\d:\d\d\b/)?.[0] || '99';
// os compromissos trocam de lugar só entre si, pelo dia e pela hora; sem hora, ficam no fim do dia deles
export const emOrdem = l => { const c = l.filter(a => a.g === 'agenda').sort((a, b) => a.d.localeCompare(b.d) || hora(a).localeCompare(hora(b))); return l.map(a => (a.g === 'agenda' ? c.shift() : a)); };
// pedido, proposta e prazo de processo apertado (al) pedem ação já; o resto, quando chega o dia. Renovações e documentos ficam em "Para acompanhar"
const paraAgora = a => a.a === 'concluir' || a.al || a.k === 'equip' || (a.g !== 'acomp' && (a.n <= 0 || a.g === 'pedido' || a.g === 'proposta'));
export function separar(D, nomeTrab = v => v.numero, h = G.hojeISO()) {
  const nome = id => { const c = D.clientes.find(x => x.id === id); return c ? nomeCli(c) : ''; }, ad = adiados(h), l = [...G.avisos(D, h), ...(pode('caixa') ? avisosCaixa(D, h) : []), ...avisosHoras(D, nome, h), ...avisosDepois(D, nome, h)];
  // laudo preparado antes, sem serviço, com a vistoria para hoje ou amanhã: também é compromisso
  const dia = doDia(D, nomeTrab, h); for (const x of [...dia.hoje, ...dia.amanha]) if (x.id.startsWith('l-')) l.push({ k: 'vistoria', g: 'agenda', u: x.d === h ? 1 : 5, t: x.t, s: x.s, h: x.h, d: x.d, n: G.entre(h, x.d), vid: x.id.slice(2), a: 'laudo', local: x.local, tel: x.tel });
  l.sort((a, b) => a.u - b.u || a.d.localeCompare(b.d)); const v = l.filter(a => !ad[chaveDe(a)]);
  return { h, dia, agora: emOrdem(v.filter(paraAgora)), depois: v.filter(a => !paraAgora(a) && a.g !== 'acomp').sort((a, b) => a.d.localeCompare(b.d) || hora(a).localeCompare(hora(b)) || a.u - b.u), acomp: v.filter(a => !paraAgora(a) && a.g === 'acomp'), adiados: l.filter(a => ad[chaveDe(a)]).map(a => ({ ...a, ate: ad[chaveDe(a)] })) };
}
export const grupos = l => G.ASSUNTOS.map(([k, t]) => ({ k, t, l: l.filter(a => a.g === k) })).filter(g => g.l.length);
export const ICONE = { pedido: 'contato', agenda: 'vistoria', prazo: 'entrega', dinheiro: 'receber', proposta: 'proposta', tarefa: 'lista', acomp: 'renovar' };
// uma linha por assunto: "2 pedidos para responder". Sem valores em R$, porque aparece no Início
export function frase({ k, l }) {
  const n = l.length, q = f => l.filter(f).length;
  if (k === 'pedido') return plural(n, 'pedido para responder', 'pedidos para responder'); if (k === 'agenda') return plural(n, 'compromisso hoje', 'compromissos hoje'); if (k === 'prazo') return plural(n, 'prazo ou entrega', 'prazos e entregas'); if (k === 'proposta') { const e = q(a => a.a === 'enviar'); return listaTxt([n - e && plural(n - e, 'proposta sem resposta', 'propostas sem resposta'), e && plural(e, 'revisão para enviar', 'revisões para enviar')].filter(Boolean)); } if (k === 'tarefa') return plural(n, 'tarefa', 'tarefas');
  if (k === 'dinheiro') { const r = q(a => a.k === 'receber'), p = q(a => a.k === 'pagar'), f = q(a => a.k === 'nota'); return listaTxt([r && plural(r, 'recebimento', 'recebimentos'), p && plural(p, 'conta a pagar', 'contas a pagar'), f && plural(f, 'nota a emitir', 'notas a emitir')].filter(Boolean)); }
  const e = q(a => a.k === 'equip');
  return listaTxt([n - e && plural(n - e, 'serviço para concluir', 'serviços para concluir'), e && plural(e, 'calibração para programar', 'calibrações para programar')].filter(Boolean));
}
export const atrasados = l => l.filter(a => a.n < 0 && !['pedido', 'proposta', 'acomp'].includes(a.g)).length;
