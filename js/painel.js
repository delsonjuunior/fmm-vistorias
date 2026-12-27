// Painel da empresa: a situação em cinco áreas (caixa, mês, propostas, trabalho e pendências), cada uma com um sinal, um número e uma frase. Regras sem tela; a tela está em telapainel.js.
// O Início usa só a contagem dos pontos de atenção: ele é aberto na frente do cliente, e os valores da empresa não aparecem lá.
import * as G from './gestao.js';
import * as Cx from './caixa.js';
import * as Pz from './prazo.js';
import { ativo, demandasDe } from './assessoria.js';
import { abertos } from './intimacao.js';
import { plural, listaTxt } from './analise.js';
import { pode, veTudo } from './acesso.js';

// tom: 'al' pede ação já, 'aten' pede atenção, 'ok' está em dia, 'neu' é só para acompanhar e 'info' ainda não dá para dizer
export const SINAL = { al: 'Urgente', aten: 'Atenção', ok: 'Em dia', neu: 'Para acompanhar', info: 'Falta informação' };
export const ESPERA = 2, CEDO = 10, MIN_RESP = 5;   // dias que um pedido pode esperar; até que dia o mês ainda está no começo; respostas para falar em "como de costume"
const dm = d => G.dataBR(d).slice(0, 5), mesDe = d => (d || '').slice(0, 7), Mai = t => t.replace(/^./, x => x.toUpperCase()), frase = l => (l.length ? `${Mai(listaTxt(l))}.` : '');
const vale = (D, l) => D.servicos.find(s => s.id === l.servicoId)?.etapa !== 'perdido', emAndamento = s => ['fechado', 'execucao'].includes(s.etapa);

const vazio = D => (!usa(D) ? 'info' : veTudo() ? 'aten' : 'neu');   // aparelho sem nada anotado: não é problema da empresa, só falta informação. E quem vê só o próprio trabalho pode não ter nada na mesa: não é sinal de falta de serviço na empresa

// ---------- caixa ----------
export function areaCaixa(D, P, h = G.hojeISO()) {
  const pv = Cx.previsao(D, P, { h }), mn = Cx.minimo(D, P, h), f = Cx.frase(pv, mn), ab = D.lancamentos.filter(l => l.tipo === 'rec' && !l.pago && !l.semData && vale(D, l)), o = { k: 'caixa', t: 'Caixa', o: 'o caixa', h: '#/gestao/situacao', pv, mn, receber: G.soma(ab), prox: ab.map(l => l.venc).filter(d => d >= h).sort()[0] || '' };
  return f ? { ...o, tom: f.tom, s: f.t } : { ...o, tom: 'info', s: 'Informe o saldo do banco e o app mostra até quando o dinheiro dura.' };
}
// o saldo em cada dia em que ele muda, para o gráfico. O primeiro ponto é hoje
export function porDia(pv) {
  let v = pv.ini ?? 0; const out = [{ d: pv.h, v, rec: 0, desp: 0 }];
  for (const d of [...new Set(pv.mov.map(x => x.d))].sort()) { const l = pv.mov.filter(x => x.d === d), rec = G.soma(l.filter(x => x.v > 0), x => x.v), desp = -G.soma(l.filter(x => x.v < 0), x => x.v); v = G.r2(v + rec - desp); const p = { d, v, rec, desp }; if (d === pv.h) out[0] = p; else out.push(p); }
  return out;
}

// ---------- mês ----------
// o que entrou até hoje, comparado com o mínimo ou com a meta. Conta também o que ainda vence neste mês
export function areaMes(D, E, mn, h = G.hojeISO()) {
  const m = mesDe(h), mt = Cx.meta(E, mn), entrou = Cx.receitaDe(D, m, h), alvo = mt.minha ? 'a meta' : 'o mínimo', do_ = mt.minha ? 'da meta' : 'do mínimo', fim = +G.maisDias(`${G.mesMais(m, 1)}-01`, -1).slice(8);
  const vem = G.soma(D.lancamentos.filter(l => l.tipo === 'rec' && l.cat !== 'Reembolso' && vale(D, l) && ((l.pago && l.pago > h && mesDe(l.pago) === m) || (!l.pago && !l.semData && l.venc >= h && mesDe(l.venc) === m)))), ant = G.mesMais(m, -1), antes = Cx.receitaDe(D, ant);
  const o = { k: 'mes', t: Mai(G.MESES[+m.slice(5) - 1]), o: 'o mês', h: '#/gestao/financeiro', v: entrou, r: 'entraram até hoje', p: mt.v ? Math.min(1, entrou / mt.v) : null, alvo: mt.v, minha: mt.minha };
  if (!mt.v) return antes || !pode('caixa') ? { ...o, tom: 'neu', s: `Em ${G.MESES[+ant.slice(5) - 1]}, entraram ${G.brl0(antes)}.` } : { ...o, tom: 'info', s: 'Cadastre as contas fixas para saber quanto precisa entrar.' };
  if (entrou >= mt.v) return { ...o, tom: 'ok', s: `Já passou ${do_} de ${G.brl0(mt.v)}.` };
  if (G.r2(entrou + vem) >= mt.v) return { ...o, tom: 'ok', s: `Com o que vence até o dia ${fim}, chega ${mt.minha ? 'à meta' : 'ao mínimo'} de ${G.brl0(mt.v)}.` };
  return { ...o, tom: +h.slice(8) <= CEDO ? 'neu' : 'aten', s: `Faltam ${G.brl0(mt.v - entrou)} para ${alvo} de ${G.brl0(mt.v)}${vem ? `. Até o dia ${fim}, vencem ${G.brl0(vem)}` : ''}.` };
}

// ---------- propostas ----------
// av: as listas do Meu dia (dia.js). O que a pessoa adiou lá não conta aqui
export function areaVendas(D, av, h = G.hojeISO()) {
  const ab = D.servicos.filter(s => s.etapa === 'proposta'), ped = D.servicos.filter(s => s.etapa === 'contato'), v = G.soma(ab), cv = G.conversao(D.servicos, h), velhos = av.agora.filter(a => a.g === 'pedido' && a.n <= -ESPERA), dias = Math.max(0, ...velhos.map(a => -a.n)), parou = av.agora.filter(a => a.g === 'proposta').length;
  const o = { k: 'vendas', t: 'Propostas', o: 'as propostas', h: '#/gestao/servicos', ...(v ? { v } : { n: ab.length }), r: listaTxt([v ? `em ${plural(ab.length, 'proposta aberta', 'propostas abertas')}` : ab.length === 1 ? 'proposta aberta' : 'propostas abertas', ped.length && plural(ped.length, 'pedido novo', 'pedidos novos')].filter(Boolean)) };
  const l = [velhos.length === 1 ? `um pedido espera resposta há ${dias} dias` : velhos.length && `${velhos.length} pedidos esperam resposta, o mais antigo há ${dias} dias`, parou === 1 ? 'uma proposta está parada' : parou && `${parou} propostas estão paradas`].filter(Boolean);
  if (l.length) return { ...o, tom: 'aten', s: frase(l) };
  if (!ab.length && !ped.length) return { ...o, tom: vazio(D), s: 'Nenhum pedido ou proposta em aberto.' };
  return { ...o, tom: 'ok', s: v && cv.sim + cv.nao >= MIN_RESP ? `No ritmo dos últimos 12 meses (${cv.pct}% aceitas), entram cerca de ${G.brl0(v * cv.pct / 100)}.` : ab.length ? 'Todas dentro do prazo de resposta.' : 'Pedidos respondidos em dia.' };
}

// ---------- trabalho ----------
export function areaTrabalho(D, E, h = G.hojeISO()) {
  const r = Pz.simular(D, E, { h }), an = D.servicos.filter(s => emAndamento(s) && !G.ehVisita(s.tipo)), atr = an.filter(s => s.entrega && s.entrega < h).length, passa = r.l.filter(x => x.passa && x.entrega >= h).length, dem = D.servicos.filter(ativo).flatMap(s => demandasDe(D, s.id)).filter(d => d.etapa !== 'conf' && d.ate && d.ate < h).length;
  const fim = r.l.map(x => x.fim).filter(Boolean).sort().at(-1) || '', px = an.map(s => s.entrega).filter(d => d && d >= h).sort()[0], o = { k: 'trabalho', t: 'Trabalho', o: 'o trabalho', h: '#/gestao/servicos', ...(r.falta ? { q: `${G.n1(r.falta)} h` } : { n: an.length }), r: r.falta ? `de laudo pela frente, em ${plural(r.l.length, 'serviço', 'serviços')}` : an.length === 1 ? 'serviço em andamento' : 'serviços em andamento' };
  const pz = abertos(D), venc = pz.filter(x => x.v < h).length, logo = pz.filter(x => x.v >= h && x.f <= h).length;   // os do processo e o da Prefeitura
  const l = [venc && plural(venc, 'prazo de processo ou da Prefeitura venceu', 'prazos de processo ou da Prefeitura venceram'), logo && plural(logo, 'prazo de processo ou da Prefeitura vence nos próximos dias', 'prazos de processo ou da Prefeitura vencem nos próximos dias'), atr && plural(atr, 'entrega passou do prazo', 'entregas passaram do prazo'), dem && plural(dem, 'demanda de condomínio está atrasada', 'demandas de condomínio estão atrasadas')].filter(Boolean); if (l.length) return { ...o, tom: atr || venc ? 'al' : 'aten', s: frase(l), ...(venc || logo ? { h: '#/dia/prazo' } : {}) };
  if (passa) return { ...o, tom: 'aten', s: `${plural(passa, 'entrega não cabe', 'entregas não cabem')} no prazo, com ${plural(r.pd, 'hora', 'horas')} de laudo por dia.` };
  if (!an.length) return { ...o, tom: vazio(D), s: 'Nenhum serviço em andamento.' };
  return { ...o, tom: 'ok', s: [px && `Próxima entrega em ${dm(px)}.`, r.falta && fim && `Tudo fica pronto em ${dm(fim)}, com ${plural(r.pd, 'hora', 'horas')} por dia.`, r.sem.length && `${plural(r.sem.length, 'serviço ainda não tem', 'serviços ainda não têm')} horas previstas.`].filter(Boolean).join(' ') || 'Nenhuma entrega com data marcada.' };
}

// ---------- pendências ----------
export function areaPend(D, E, av, h = G.hojeISO()) {
  const fin = pode('financeiro'), L = fin ? D.lancamentos : [], ab = L.filter(l => !l.pago && !l.semData && l.venc && l.venc < h && vale(D, l)), rec = ab.filter(l => l.tipo === 'rec'), pagar = ab.filter(l => l.tipo === 'desp' && !l.auto), nf = L.filter(l => l.tipo === 'rec' && l.pago && l.pago <= h && l.nf === 'emitir').length, cal = (E?.equipamentos || []).filter(e => e.calVal && e.calVal < h).length, imp = [...av.agora, ...av.depois].find(a => a.a === 'imposto');
  const l = [pagar.length && `${plural(pagar.length, 'conta vencida', 'contas vencidas')} (${G.brl0(G.soma(pagar))})`, rec.length && `${plural(rec.length, 'recebimento em atraso', 'recebimentos em atraso')} (${G.brl0(G.soma(rec))})`, nf && plural(nf, 'nota a emitir', 'notas a emitir'), imp && `o imposto do mês passado, que ${imp.n < 0 ? 'venceu' : 'vence'} em ${dm(imp.d)}`, cal && plural(cal, 'equipamento com a calibração vencida', 'equipamentos com a calibração vencida')].filter(Boolean);
  const n = pagar.length + rec.length + nf + cal + (imp ? 1 : 0), din = pagar.length + rec.length + nf + (imp ? 1 : 0);
  return { k: 'pend', t: 'Pendências', o: 'as pendências', n, r: n ? 'para resolver' : 'em aberto', h: din ? '#/dia/dinheiro' : cal ? '#/empresa/equipamentos' : '#/dia', tom: pagar.length || imp?.n < 0 ? 'al' : n ? 'aten' : 'ok', s: n ? frase(l) : fin ? 'Contas, recebimentos, notas e calibrações em dia.' : 'Calibração dos equipamentos em dia.' };
}

// ---------- tudo junto ----------
const N = ['', 'Um ponto pede', 'Dois pontos pedem', 'Três pontos pedem', 'Quatro pontos pedem', 'Cinco pontos pedem'];
export const usa = D => D.servicos.length > 0 || D.lancamentos.length > 0;
// com a conta online, cada um vê as partes das funções que tem: o caixa, o mês, as propostas com o trabalho. As pendências ficam sempre
export function resumo(D, E, av, h = G.hojeISO()) {
  const P = G.precos(E || {}), cx = pode('caixa') && areaCaixa(D, P, h), sv = pode('servicos'), areas = [...(cx ? [cx] : []), ...(pode('financeiro') ? [areaMes(D, E || {}, cx ? cx.mn : { v: 0 }, h)] : []), ...(sv ? [areaVendas(D, av, h), areaTrabalho(D, E, h)] : []), areaPend(D, E, av, h)], ruim = areas.filter(a => ['al', 'aten'].includes(a.tom)).sort((a, b) => (b.tom === 'al') - (a.tom === 'al')), al = ruim.some(a => a.tom === 'al');
  const falta = !cx ? [] : [!D.saldo && 'informe o saldo do banco', !D.fixas.length && 'cadastre as contas fixas', !(P.imposto > 0) && 'escreva a porcentagem de imposto'].filter(Boolean);
  return { h, areas, pontos: ruim.length, urgente: al, falta, tom: al ? 'al' : ruim.length ? 'aten' : falta.length || !usa(D) ? 'info' : 'ok', t: ruim.length ? `${N[ruim.length]} atenção: ${listaTxt(ruim.map(a => a.o))}.` : !usa(D) ? 'Ainda não há serviços nem lançamentos para resumir.' : falta.length ? 'Nada pede atenção no que já está anotado.' : cx ? 'A empresa está em dia: nada vencido, e o caixa cobre os próximos 90 dias.' : 'Tudo em dia: nada pede atenção agora.' };
}

// ---------- de onde veio o dinheiro ----------
// o que entrou nos últimos 12 meses, por tipo de serviço: os cinco maiores e o resto junto. maior: quem mais pagou, para ver se a empresa depende de um cliente só
export function porTipo(D, h = G.hojeISO(), corte = 5) {
  const de = G.maisMeses(h, -12), l = D.lancamentos.filter(x => x.tipo === 'rec' && x.cat !== 'Reembolso' && x.pago && x.pago > de && x.pago <= h), tot = G.soma(l), sv = new Map(D.servicos.map(s => [s.id, s])), g = G.porGrupo(l, x => (sv.has(x.servicoId) ? G.tipoServ(sv.get(x.servicoId).tipo).c : 'Sem serviço ligado'));
  const cima = g.length > corte + 1 ? g.slice(0, corte) : g, resto = g.slice(cima.length), c = G.porGrupo(l.filter(x => x.clienteId), x => x.clienteId);
  return { tot, itens: [...cima, ...(resto.length ? [['Outros', G.soma(resto, x => x[1])]] : [])].map(([t, v]) => ({ t, v, p: tot ? v / tot : 0 })), maior: c.length > 2 && tot ? { id: c[0][0], v: c[0][1], p: c[0][1] / tot } : null };
}
