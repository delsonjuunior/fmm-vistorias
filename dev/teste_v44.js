// Testes da versão 4.4 (painel da empresa e itens dos laudos), com o app aberto no endereço local:
// const T = await import('/dev/teste_v44.js'); T.painel(); …
// Tudo é fictício e fica só no navegador de teste, com o código começando por "t44-".
import * as db from '../js/db.js';
import * as cfg from '../js/config.js';
import * as G from '../js/gestao.js';
import * as Pn from '../js/painel.js';

const caderno = () => { const Q = { certos: 0, erros: [] }; return [Q, (t, b, x) => { if (b) Q.certos++; else Q.erros.push(x === undefined ? t : `${t}: ${typeof x === 'string' ? x : JSON.stringify(x)}`); }]; };

// ---------- painel: cada sinal, com datas fixas e contas feitas à mão ----------
export function painel() {
  const [Q, ve] = caderno(), h = '2026-12-26', j = x => JSON.stringify(x)?.replaceAll('\u00a0', ' '), eq = (t, a, b) => ve(t, j(a) === j(b), [a, b]);
  let n = 0; const L = (tipo, valor, venc, pago = '', x = {}) => ({ id: `l${++n}`, tipo, valor, venc, pago, desc: '', cat: tipo === 'rec' ? 'Serviços' : 'Outras despesas', servicoId: '', ...x }), SV = (id, etapa, x = {}) => ({ id, etapa, tipo: 'insp', valor: 0, ...x });
  const S = { id: 'saldo', tipo: 'saldo', em: '2026-12-20', valor: 1000, ts: '2026-12-20T15:00:00.000Z' }, DD = (x = {}) => ({ saldo: S, lancamentos: [], servicos: [], fixas: [], meses: [], pulos: [], clientes: [], atividades: [], demandas: [], visitas: [], vistorias: [], ...x }), AV = (...agora) => ({ agora, depois: [], acomp: [], adiados: [] });
  const E = { precos: { ...G.precosVazios(), imposto: 0 }, engenheiros: [], equipamentos: [], horasDia: 4 }, P = E.precos, fixa = (valor, de = '2026-01') => [{ id: 'fixa-a', tipo: 'fixa', desc: 'a', cat: 'Outras despesas', de, regras: [{ de, valor, dia: 10, auto: false }] }];

  // caixa
  const c1 = Pn.areaCaixa(DD({ saldo: null, lancamentos: [L('rec', 500, '2027-01-10'), L('rec', 300, '2026-12-01'), L('rec', 900, '2027-01-02', '', { semData: true })] }), P, h); eq('sem saldo: falta informação, mas o que há a receber aparece', [c1.tom, c1.receber, c1.prox], ['info', 800, '2027-01-10']);
  const c2 = Pn.areaCaixa(DD({ lancamentos: [L('desp', 1500, '2027-01-05'), L('rec', 900, '2027-01-20')] }), P, h); eq('o dinheiro acaba: urgente', [c2.tom, c2.s], ['al', 'Com o que já está fechado, o dinheiro acaba em 05/01: faltam R$ 500.']);
  eq('serviço que não fechou não conta no que há a receber', Pn.areaCaixa(DD({ servicos: [SV('p', 'perdido')], lancamentos: [L('rec', 700, '2027-01-10', '', { servicoId: 'p' })] }), P, h).receber, 0);
  eq('o caixa dia a dia: o primeiro ponto é hoje, e o mesmo dia vira um ponto só', Pn.porDia(c2.pv).concat(Pn.porDia(Pn.areaCaixa(DD({ lancamentos: [L('desp', 100, '2026-12-22'), L('rec', 50, '2026-12-26'), L('rec', 400, '2027-01-05'), L('desp', 150, '2027-01-05')] }), P, h).pv)), [{ d: h, v: 1000, rec: 0, desp: 0 }, { d: '2027-01-05', v: -500, rec: 0, desp: 1500 }, { d: '2027-01-20', v: 400, rec: 900, desp: 0 }, { d: h, v: 950, rec: 50, desp: 100 }, { d: '2027-01-05', v: 1200, rec: 400, desp: 150 }]);

  // mês
  const mn = v => ({ v, fixas: v }), mes = (D, m, E2 = E, d = h) => (a => [a.tom, a.v, a.s])(Pn.areaMes(D, E2, mn(m), d));
  eq('mês sem mínimo e sem passado', mes(DD(), 0), ['info', 0, 'Cadastre as contas fixas para saber quanto precisa entrar.']); eq('mês sem mínimo, com o anterior', mes(DD({ lancamentos: [L('rec', 1200, '2026-11-05', '2026-11-05')] }), 0), ['neu', 0, 'Em novembro, entraram R$ 1.200.']);
  const dz = [L('rec', 2000, '2026-12-05', '2026-12-05'), L('rec', 90, '2026-12-06', '2026-12-06', { cat: 'Reembolso' }), L('rec', 700, '2026-12-28'), L('rec', 5000, '2026-12-10'), L('rec', 400, '2026-12-20', '2026-12-29')];
  eq('já passou', mes(DD({ lancamentos: dz }), 1900), ['ok', 2000, 'Já passou do mínimo de R$ 1.900.']); eq('chega com o que vence até o fim do mês; o atrasado não conta', mes(DD({ lancamentos: dz }), 3100), ['ok', 2000, 'Com o que vence até o dia 31, chega ao mínimo de R$ 3.100.']);
  eq('não chega, no fim do mês', mes(DD({ lancamentos: dz }), 3200), ['aten', 2000, 'Faltam R$ 1.200 para o mínimo de R$ 3.200. Até o dia 31, vencem R$ 1.100.']); eq('não chega, mas o mês começou agora', mes(DD({ lancamentos: [] }), 3200, E, '2026-12-05')[0], 'neu'); eq('com meta', mes(DD({ lancamentos: dz }), 100, { ...E, meta: 2000 }), ['ok', 2000, 'Já passou da meta de R$ 2.000.']);

  // propostas
  const ven = (D, av) => (a => [a.tom, a.r, a.s])(Pn.areaVendas(D, av, h)), sim = Array.from({ length: 6 }, (_, i) => SV(`s${i}`, i < 4 ? 'fim' : 'perdido', i < 4 ? { fechadoEm: '2026-06-01', numero: '1' } : { perdidoEm: '2026-06-01', numero: '1' }));
  eq('nada em aberto', ven(DD(), AV()), ['aten', 'propostas abertas', 'Nenhum pedido ou proposta em aberto.']); eq('pedido esperando', ven(DD({ servicos: [SV('a', 'contato')] }), AV({ g: 'pedido', n: -3 })), ['aten', 'propostas abertas e 1 pedido novo', 'Um pedido espera resposta há 3 dias.']);
  eq('pedido de ontem ainda está no prazo', ven(DD({ servicos: [SV('a', 'contato')] }), AV({ g: 'pedido', n: -1 }))[0], 'ok'); eq('propostas paradas e pedidos', ven(DD({ servicos: [SV('a', 'proposta', { valor: 100 }), SV('b', 'contato'), SV('c', 'contato')] }), AV({ g: 'pedido', n: -3 }, { g: 'pedido', n: -8 }, { g: 'proposta', n: -9 }, { g: 'proposta', n: -9 })), ['aten', 'em 1 proposta aberta e 2 pedidos novos', '2 pedidos esperam resposta, o mais antigo há 8 dias e 2 propostas estão paradas.']);
  eq('no ritmo de costume', ven(DD({ servicos: [SV('a', 'proposta', { valor: 3000 }), ...sim] }), AV()), ['ok', 'em 1 proposta aberta', 'No ritmo dos últimos 12 meses (67% aceitas), entram cerca de R$ 2.010.']); eq('poucas respostas: sem estimativa', ven(DD({ servicos: [SV('a', 'proposta', { valor: 3000 }), ...sim.slice(0, 4)] }), AV())[2], 'Todas dentro do prazo de resposta.');

  // trabalho
  const tr = (D, e = E) => (a => [a.tom, a.s])(Pn.areaTrabalho(D, e, h)); eq('sem serviço', tr(DD()), ['aten', 'Nenhum serviço em andamento.']); eq('entrega atrasada', tr(DD({ servicos: [SV('a', 'execucao', { entrega: '2026-12-20' })] })), ['al', '1 entrega passou do prazo.']);
  eq('visita não é serviço de laudo em andamento', tr(DD({ servicos: [SV('v', 'fechado', { tipo: 'visita' })] }))[1], 'Nenhum serviço em andamento.'); eq('sem data marcada e sem horas', tr(DD({ servicos: [SV('a', 'execucao', { tipo: 'outro' })] }))[0], 'ok');

  // pendências
  const pe = (D, av = AV(), e = E) => (a => [a.tom, a.n, a.s, a.h])(Pn.areaPend(D, e, av, h)); eq('nada pendente', pe(DD()), ['ok', 0, 'Contas, recebimentos, notas e calibrações em dia.', '#/dia']);
  eq('conta vencida é urgente', pe(DD({ lancamentos: [L('desp', 80, '2026-12-20'), L('desp', 70, '2026-12-20', '', { auto: true }), L('rec', 500, '2026-12-01'), L('rec', 10, '2026-12-01', '2026-12-01', { nf: 'emitir' })] })), ['al', 3, '1 conta vencida (R$ 80), 1 recebimento em atraso (R$ 500) e 1 nota a emitir.', '#/dia/dinheiro']);
  eq('imposto perto de vencer', pe(DD(), AV({ g: 'dinheiro', a: 'imposto', n: 2, d: '2026-12-28' })), ['aten', 1, 'O imposto do mês passado, que vence em 28/12.', '#/dia/dinheiro']); eq('calibração vencida', pe(DD(), AV(), { ...E, equipamentos: [{ calVal: '2026-12-01' }, { calVal: '2027-12-01' }] }), ['aten', 1, '1 equipamento com a calibração vencida.', '#/empresa/equipamentos']);

  // o conjunto: o urgente vem primeiro na frase
  const R1 = Pn.resumo(DD({ fixas: fixa(1000), servicos: [SV('a', 'execucao', { entrega: '2026-12-20' })], lancamentos: [L('rec', 9000, '2026-12-05', '2026-12-05')] }), { ...E, precos: { ...P, imposto: 0.1 } }, AV(), h); eq('urgente primeiro', [R1.tom, R1.pontos, R1.t], ['al', 3, 'Três pontos pedem atenção: o trabalho, o caixa e as propostas.']);
  const R2 = Pn.resumo(DD({ saldo: { ...S, valor: 50000 }, servicos: [SV('a', 'execucao', { entrega: '2027-02-20', tipo: 'outro' }), SV('b', 'proposta', { valor: 10 })] }), E, AV(), h); eq('o que falta para o resumo', [R2.tom, R2.pontos, R2.falta.length, R2.t], ['info', 0, 2, 'Nada pede atenção no que já está anotado.']);
  const R3 = Pn.resumo(DD({ saldo: { ...S, valor: 50000 }, fixas: fixa(1000), lancamentos: [L('rec', 9000, '2026-12-05', '2026-12-05')], servicos: [SV('a', 'execucao', { entrega: '2027-02-20', tipo: 'outro' }), SV('b', 'proposta', { valor: 10 })] }), { ...E, precos: { ...P, imposto: 0.1 } }, AV(), h); eq('tudo em dia', [R3.tom, R3.pontos, R3.t], ['ok', 0, 'A empresa está em dia: nada vencido, e o caixa cobre os próximos 90 dias.']);

  // de onde veio o dinheiro
  const tipos = ['insp', 'receb', 'areas', 'obra', 'caut', 'invest', 'compra'], T = Pn.porTipo(DD({ servicos: tipos.map((t, i) => SV(t, 'fim', { tipo: t })), lancamentos: [...tipos.map((t, i) => L('rec', 100 * (i + 1), '2026-06-01', '2026-06-01', { servicoId: t, clienteId: `c${i % 3}` })), L('rec', 999, '2026-06-01', '2026-06-01', { cat: 'Reembolso' }), L('rec', 999, '2025-12-26', '2025-12-26')] }), h);
  eq('cinco maiores e o resto junto, sem reembolso e só em 12 meses', [T.tot, T.itens.length, T.itens.map(x => x.v), T.itens.at(-1).t], [2800, 6, [700, 600, 500, 400, 300, 300], 'Outros']); eq('quem mais pagou', [T.maior.id, T.maior.v], ['c0', 1200]);
  eq('com dois clientes, não fala em dependência', Pn.porTipo(DD({ lancamentos: [L('rec', 100, '2026-06-01', '2026-06-01', { clienteId: 'a' }), L('rec', 900, '2026-06-01', '2026-06-01', { clienteId: 'b' })] }), h).maior, null);
  return Q;
}
