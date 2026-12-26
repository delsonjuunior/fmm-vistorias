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

// ---------- laudos antigos: o PDF desta versão contra o da versão anterior ----------
// base: endereço local com a versão anterior, servida com "Access-Control-Allow-Origin". Os laudos são montados pela versão anterior, como os que já existem nos aparelhos.
// Compara folha, altura na folha e texto de cada linha. A capa traz a versão do app só nos dados do arquivo, que não entram aqui
export async function comparar(base, { tipos = null, niveis = ['zero', 'parte1', 'tudo3', 'na'], extras = [] } = {}) {
  const [Q, ve] = caderno(), db0 = await import('../js/db.js'), Lp = await import('./ler_pdf.js'), novo = await import('../js/pdf.js'), velho = await import(`${base}/js/pdf.js`), Lb = await import(`${base}/dev/laudos_teste.js`);
  const um = async (nome, v) => { const a = structuredClone(v), b = structuredClone(v), l = [await Lp.linhas(await velho.gerarPDF(a, { lerFoto: db0.lerFoto })), await Lp.linhas(await novo.gerarPDF(b, { lerFoto: db0.lerFoto }))].map(x => x.map(y => `${y.p} ${y.y} ${y.t}`)), i = l[0].findIndex((x, k) => x !== l[1][k]); ve(nome, i < 0 && l[0].length === l[1].length, i < 0 ? [l[0].length, l[1].length] : [l[0][i], l[1][i]]); };
  for (const t of tipos || Lb.TODOS) for (const n of niveis) await um(`${t} ${n}`, Lb.montar(t, n));
  for (const t of (tipos || Lb.TODOS).filter(x => x !== 'que')) await um(`${t} revisado`, Lb.revisar(t, ['cautelar', 'via'].includes(t) ? ['n', 'a', 'c'] : ['c', 'p', 'n']));
  for (const [nome, v] of extras) await um(nome, v);
  return Q;
}
// investigação completa como a versão anterior guarda: todos os ensaios que já existiam, com leituras, causas em cada situação, tratamentos e quesitos
export async function investAntiga(base) {
  const Lb = await import(`${base}/dev/laudos_teste.js`), E = (await import(`${base}/js/ensaios.js`)).ENSAIOS, { HIPOTESES } = await import(`${base}/js/hipoteses.js`), v = Lb.montar('patologia', 'tudo3'), J = v.invest; v.id = 't44-antiga';
  const val = (tp, k, j) => (tp === 'n' ? ['12,5', '40', '3'][j % 3] : tp === 'd' ? ['10/12/2026', '20/12/2026'][j % 2] : `${k} ${j + 1}`);
  J.ens = Object.entries(E).map(([tp, x], i) => ({ id: `e${i}`, tp, nome: '', ambId: v.ambientes[i % 3].id, ncs: i % 4 ? [] : [v.ncs[0].id], data: '2026-12-10', instr: i % 2 ? 'Aparelho de teste' : '', quem: '', pts: Array.from({ length: i % 5 === 4 ? 16 : i % 4 }, (_, j) => Object.fromEntries((x.cols || []).map(([k, , tp2]) => [k, val(tp2, k, j)]))), res: i % 3 ? '' : 'Resultado escrito à mão.', lim: i % 6 ? '' : 'feito com sol', fotos: [] }));
  J.hip = HIPOTESES.slice(0, 8).map((h, i) => ({ id: `h${i}`, k: h.id, t: h.t, m: h.m, favs: h.fa.slice(0, 1), fav: '', cons: i % 4 === 3 ? h.co.slice(0, 1) : [], con: '', st: ['conf', 'prov', 'aberta', 'desc'][i % 4], o: h.o, nt: h.nt, ncs: v.ncs.slice(0, 1 + (i % 2)).map(n => n.id), ens: i % 2 ? [] : [`e${i}`] }));
  Object.assign(J, { trs: ['imp-res', 'inj'], inv: ['selo', 'umid'], imed: 'Afastar os móveis da parede.', ques: [{ id: 'q1', p: 'De onde vem a água?', r: 'Da laje de cima.' }] }); return v;
}

// ---------- medições com desenho, objetivos e prioridade: contas feitas à mão ----------
export async function medicoes() {
  const [Q, ve] = caderno(), j = x => JSON.stringify(x)?.replaceAll('\u00a0', ' '), eq = (t, a, b) => ve(t, j(a) === j(b), [a, b]), M = await import('../js/medicoes.js'), E = await import('../js/ensaios.js');
  const g = (l, x = {}) => ({ forma: 'c', maior: 'baixo', ref: '', lados: l.map(v => ({ v })), ...x }), r = y => (z => [z.dif, z.t, z.s])(M.lerGrade(y));

  // nível por lados: quatro lados com sete pontos; o maior é 11 (D3) e o menor é 0 (A1)
  const pisc = g([['0', '2', '3', '4', '5', '6', '7'], ['7', '7', '8', '8', '9', '9', '9'], ['9', '9,5', '10', '10', '10', '10', '10'], ['10', '10', '11', '9', '6', '4', '1']]);
  eq('quatro lados', r(pisc), [11, 'A maior diferença de nível é de 11 mm, entre os pontos A1 e D3. O mais alto é A1, e o mais baixo, D3. Foram medidos 28 pontos em 4 lados.', '']);
  eq('acima do limite', r({ ...pisc, ref: '5' }).slice(1), ['A maior diferença de nível é de 11 mm, entre os pontos A1 e D3. O mais alto é A1, e o mais baixo, D3. O valor passa do limite informado, de 5 mm. Foram medidos 28 pontos em 4 lados.', 'al']);
  eq('igual ao limite está dentro', r({ ...pisc, ref: '11' })[2], 'ok'); eq('a leitura maior é a do mais alto', r({ ...pisc, maior: 'alto' })[1].slice(0, 118), 'A maior diferença de nível é de 11 mm, entre os pontos A1 e D3. O mais alto é D3, e o mais baixo, A1. Foram medidos 28');
  eq('empate', r(g([['0', '0', '4'], ['4', '4', '4', '4']]))[1], 'A maior diferença de nível é de 4 mm, entre os pontos A1 e A3. Os mais altos são A1 e A2, e os mais baixos, A3, B1, B2 e mais 2. Foram medidos 7 pontos em 2 lados.');
  eq('tudo igual', r(g([['3', '3'], ['3']], { ref: '2' })), [0, 'Os 3 pontos medidos estão no mesmo nível. Foram medidos 3 pontos em 2 lados.', 'ok']); eq('um ponto não basta', r(g([['3', ''], ['']])), [null, '', '']); eq('vazio e sem grade', [M.lerGrade(null).t, M.lerGrade(g([['']])).n, M.desenhoGrade(null)], ['', 0, '']);
  eq('negativo e vírgula', r(g([['-2,5', '1']], { forma: 'm' }))[1], 'A maior diferença de nível é de 3,5 mm, entre os pontos A1 e A2. O mais alto é A1, e o mais baixo, A2. Foram medidos 2 pontos em 1 linha.');
  eq('0,7 não passa de 0,7', r(g([['1,1', '0,4']], { ref: '0,7' }))[2], 'ok');
  for (const [n, x] of [['quatro lados', pisc], ['três', g([['1'], ['2'], ['3']])], ['cinco', g([['1', '2'], ['2', ''], ['3'], ['4'], ['5']])], ['um', g([['1', '2']])], ['dois', g([['1', '2'], ['5']])], ['malha', g([['1', '2', '3'], ['2', '4', '6']], { forma: 'm' })], ['doze lados com trinta pontos', g(Array.from({ length: 12 }, () => Array.from({ length: 30 }, (_, k) => String(k))))]]) for (const W of [300, 560]) { const s = M.desenhoGrade(x, W), d = new DOMParser().parseFromString(s, 'image/svg+xml'); ve(`desenho de ${n}, ${W}`, !/NaN|undefined|Infinity/.test(s) && !d.querySelector('parsererror') && d.querySelectorAll('circle, path[stroke-width="1.2"]').length === x.lados.reduce((a, l) => a + l.v.length, 0), s.slice(0, 200)); }

  // perda de água: 32 m², balde com 5 mm por dia. Perdas líquidas por dia: 60, 60, 55, 25, 2 e 1
  const L = (vs, e = '5', d0 = 10) => vs.map((v, i) => ({ d: `2026-12-${d0 + i}`, h: '08:00', v: String(v), e: i ? e : '' })), a = (l, m = '') => (z => [z.para?.v ?? null, z.t, z.s])(M.lerAltura(l, m)), n1 = [2, 8.5, 15, 21, 24, 24.7, 25.3];
  eq('a perda para', a(L(n1), '32'), [24, 'O nível baixou 23,3 cm em 6 dias. A perda mais rápida foi de 60 mm por dia (1.920 litros), entre 10/12 e 11/12. A 24 cm abaixo da borda, ela cai para 2 mm por dia (64 litros) e quase para. A falha deve estar perto dessa altura. A evaporação já foi descontada.', 'al']);
  eq('sem o balde, ainda acha a altura', [a(L(n1, ''))[0], / As leituras incluem a evaporação\.$/.test(a(L(n1, ''))[1])], [24, true]); eq('balde só em parte', / A evaporação foi descontada só em parte das leituras\.$/.test(a(L(n1).map((x, i) => (i === 3 ? { ...x, e: '' } : x)))[1]), true);
  eq('não para', a(L([2, 8, 14, 19])), [null, 'O nível baixou 17 cm em 3 dias. A perda foi de 45 a 55 mm por dia e continua na leitura mais baixa, a 19 cm abaixo da borda. A falha está abaixo dessa altura, no fundo ou na tubulação. A evaporação já foi descontada.', 'al']);
  eq('só evaporação, com o balde', a(L([2, 2.5, 3.1])), [null, 'O nível baixou 1,1 cm em 2 dias. Descontada a evaporação, a perda fica dentro do erro da medida.', 'ok']); eq('perda baixa sem o balde: não afirma vazamento', a(L([2, 2.5, 3.1], '')), [null, 'O nível baixou 1,1 cm em 2 dias. A perda foi de 5 a 6 mm por dia, valor que pode ser só evaporação. Sem a medida do balde, não dá para dizer se há vazamento. As leituras incluem a evaporação.', '']);
  eq('caiu para o nível da evaporação, sem o balde', a(L([2, 4.5, 5.3], ''))[1], 'O nível baixou 3,3 cm em 2 dias. A perda mais rápida foi de 25 mm por dia, entre 10/12 e 11/12. Nas leituras mais baixas, ela caiu para 8 mm por dia, valor que pode ser só evaporação. Sem a medida do balde, não dá para indicar a altura da falha. As leituras incluem a evaporação.');
  eq('uma medida só', a(L([2, 8]))[1], 'O nível baixou 6 cm em 1 dia. A perda foi de 55 mm por dia. Só com novas leituras, com a água mais baixa, dá para saber em que altura ela para. A evaporação já foi descontada.'); eq('perda lenta', a(L([2, 2.7, 3.4]))[1], 'O nível baixou 1,4 cm em 2 dias. A perda foi de 2 mm por dia, pequena demais para mostrar a altura da falha. A evaporação já foi descontada.');
  // encheu no meio e repetiu: vale a altura, e não a ordem dos dias
  eq('encheu e repetiu o teste', a(L([2, 8.5, 15, 15.6, 2, 8.4])), [15, 'A perda mais rápida foi de 60 mm por dia, entre 10/12 e 11/12. A 15 cm abaixo da borda, ela cai para 1 mm por dia e quase para. A falha deve estar perto dessa altura. A evaporação já foi descontada. O nível subiu em parte do período, por chuva ou enchimento, e esse trecho não entrou na conta.', 'al']);
  eq('fora de ordem, no mesmo dia e com data escrita', M.lerAltura([{ d: '11/12/2026', h: '20h', v: '4' }, { d: '10/12/26', h: '8:00', v: '1' }, { d: '2026-12-11', h: '08:00', v: '3' }]).T.map(x => [x.dias, Math.round(x.taxa)]), [[1, 20], [0.5, 20]]);
  eq('faltando dado', [a([]), a([{ d: '', v: '3' }, { d: '2026-12-10', v: '' }]), M.desenhoAltura([{ d: '2026-12-10', v: '3' }])], [[null, '', ''], [null, '', ''], '']); eq('datas', ['2026-12-10', '10/12/2026', '1-2-26', '0002-12-10', '31/13/2026', 'ontem', ''].map(M.diaTxt), ['2026-12-10', '2026-12-10', '2026-02-01', '', '', '', '']);
  for (const [n, x] of [['queda com parada', L(n1)], ['com subida', L([2, 8.5, 15, 15.6, 2, 8.4])], ['nível igual', L([3, 3, 3])], ['duas leituras no mesmo dia', [{ d: '2026-12-10', h: '08:00', v: '2' }, { d: '2026-12-10', h: '18:00', v: '3' }]], ['trinta leituras', Array.from({ length: 30 }, (_, i) => ({ d: `2026-12-${String(1 + i).padStart(2, '0')}`, h: '', v: String(i * 1.3) }))]]) for (const W of [300, 560]) { const s = M.desenhoAltura(x, W, true); ve(`gráfico: ${n}, ${W}`, s && !/NaN|undefined|Infinity/.test(s) && !new DOMParser().parseFromString(s, 'image/svg+xml').querySelector('parsererror'), s.slice(0, 200)); }

  // caimento
  const c = (x, e = {}) => (z => z && [z.t, z.s])(E.lerLinha('caim', x, e)), cs = (l, e) => (z => z && [z.t, z.s])(E.lerConjunto('caim', l, e)), f = { ref: '3,5', refDe: 'projeto' };
  eq('como era: desnível e distância', [c({ v: '15', d: '1,5' }), c({ v: '2', d: '1' }), c({ v: '7', d: '1' }), c({ v: '7' }), cs([{ v: '15', d: '1,5' }], {})], [['Caimento de 1%', 'ok'], ['Caimento de 0,2%', 'al'], ['Caimento de 0,7%', ''], null, null]);
  eq('em graus, com o valor do fabricante em graus', [c({ g: '2' }, { modo: 'g', ref: '2', refUn: 'g', refDe: 'fabricante' }), c({ g: '1,2' }, { modo: 'g', ref: '2', refUn: 'g', refDe: 'fabricante' })], [['Caimento de 3,49% (2°): atende ao mínimo de 2° (3,49%) do fabricante', 'ok'], ['Caimento de 2,09% (1,2°): abaixo de 2° (3,49%) do fabricante', 'al']]);
  eq('em %, com o do projeto', [c({ c: '3,5' }, { modo: 'c', ...f }), c({ c: '3,4', v: '90', d: '1' }, { modo: 'c', ...f })], [['Caimento de 3,5% (2°): atende ao mínimo de 3,5% do projeto', 'ok'], ['Caimento de 3,4% (1,9°): abaixo de 3,5% do projeto', 'al']]);
  eq('conjunto', [cs([{ p: 'norte', c: '4' }, { c: '2' }, { c: '1' }], { modo: 'c', ...f }), cs([{ c: '4' }, { c: '4' }], { modo: 'c', ...f }), cs([{ c: '1' }], { modo: 'c', ...f })], [['O caimento medido é de 1% a 4%. 2 dos 3 trechos estão abaixo do mínimo de 3,5% do projeto: trecho 2 e trecho 3.', 'al'], ['O caimento medido é de 4%. Todos os trechos atendem ao mínimo de 3,5% do projeto.', 'ok'], ['O caimento medido é de 1%. O trecho está abaixo do mínimo de 3,5% do projeto.', 'al']]);
  eq('45 graus são 100%', [Math.round(M.emPct(45)), Math.round(M.emGraus(100))], [100, 45]); eq('referência vazia ou zero não compara', [M.refCaim({ ref: '' }), M.refCaim({ ref: '0' }), M.refCaim({})], [null, null, null]);

  // o acompanhamento da abertura ordena pela data, e não pelo texto dela
  eq('abertura entre dois meses', [E.lerConjunto('selo', [{ p: 'F1', d: '10/12/2026', v: '0,3' }, { p: 'F1', d: '05/01/2027', v: '0,5' }]).t, E.lerConjunto('selo', [{ d: '2027-01-05', v: '0,2' }, { d: '10/12/2026', v: '0,3' }]).t], ['F1: abriu 0,2 mm em 2 leituras.', 'Fissura: fechou 0,1 mm em 2 leituras.']);
  return Q;
}

// ---------- investigação de uma piscina fictícia, com tudo o que é novo ----------
export async function piscina({ id = 't44-piscina', sem = false } = {}) {
  const A = await import('../js/analise.js'), R = await import('../js/roteiro.js'), I = await import('../js/roteiro-investigacao.js'), { hipotese } = await import('../js/hipoteses.js'), { montar } = await import('./laudos_teste.js'), { foto } = await import('./teste_v41.js');
  const v = montar('patologia', 'zero'), D = '2026-12-14T09:'; Object.assign(v, { id, numero: '044/2026', versao: '4.4', criadoEm: '2026-12-14T10:00:00Z' });
  v.cliente = { ...v.cliente, tratamento: 'Condomínio', nome: 'Condomínio Baía Fictícia', repr: 'Rui Exemplo, síndico', condicao: 'sindico' }; Object.assign(v.imovel, { tipo: 'edificio', unidade: '', empreendimento: 'Edifício Baía Fictícia', endereco: 'Avenida Exemplo, 900', cidade: 'Santos/SP' }); Object.assign(v.vistoria, { data: '2026-12-14', acompanhantes: 'o zelador' }, sem ? {} : { clima: 'sol', antes: 'n', feito: 'Percurso pelos locais, nível das bordas e primeira leitura da água', visitas: [{ id: 'i1', data: '2026-12-20', clima: 'nub', antes: 's', quem: 'o zelador e a síndica', feito: 'Última leitura da água e ensaio com corante' }] });
  Object.assign(v.invest, { temas: ['agu'], nomeObj: 'piscina', motivo: 'perda de água e desnível das bordas da piscina', desc: 'Piscina de concreto com revestimento de pastilhas, na cobertura.', idade: '12', imed: 'Isolar o trecho de borda com peças soltas.', trs: ['pisc-vaz'],
    objs: [{ id: 'o1', k: 'ens:altura,balde', t: 'Confirmar se há perda de água além da evaporação', r: '' }, { id: 'o2', k: 'causa', t: 'Descobrir a causa da perda de água', r: '' }, { id: 'o3', k: 'ens:lados,nivel', t: 'Verificar o nível das bordas', r: '' }, { id: 'o4', k: '', t: 'Dizer se a piscina pode continuar em uso', r: 'Pode, com o trecho de borda isolado e a reposição de água acompanhada até o reparo.' }] });
  v.ambientes = I.AMBIENTES_INV.agu.map((a, i) => ({ ...a, id: `${id}-a${i}`, itens: {}, extras: [] })); const amb = n => v.ambientes.find(a => a.nome === n); let k = 0;
  const f = (a, item, man, x = {}) => { const n = { id: `${id}-n${++k}`, ambId: amb(a).id, itemId: item, titulo: '', destaque: '', descricao: '', requisito: '', medida: '', medida2: '', unidade: '', abertura: '', area: '', local: '', fotos: [], croqui: null, criadoEm: `2026-12-14T10:0${k}:00.000Z`, tec: A.tecVazio() }; A.aplicarManif(n, man, v); Object.assign(n, x); n.descricao ||= A.descricaoTec(n, amb(a)); amb(a).itens[item] = { s: 'NC' }; v.ncs.push(n); return n; };
  f('Piscina', 'iv-agu2', 'laz-vaza', { local: 'refletor do lado norte', fotos: [await foto('refletor da piscina', 'refletor com a vedação aberta', `${D}12`), await foto('corante no refletor', 'corante puxado para a borda do refletor', `${D}20`)] }); f('Piscina', 'iv-agu1', 'laz-revest', { local: 'borda leste', area: '1,2', fotos: [await foto('pastilhas soltas', 'pastilhas soltas na borda', `${D}31`)] }); f('Casa de máquinas', 'iv-agu3', 'hid-registro', { local: 'registro do retorno', fotos: [await foto('registro', 'registro com oxidação', `${D}44`)] });
  v.ambientes.forEach(a => R.gruposDoAmbiente(a, v).forEach(g => g.itens.forEach(i => { a.itens[i.id] ??= { s: 'C' }; })));
  const L = [2, 8.5, 15, 21, 24, 24.7, 25.3], nomes = v.ncs.map(n => n.id);
  v.invest.ens = [{ id: 'e1', tp: 'altura', area: '32', pts: L.map((x, i) => ({ d: `2026-12-${14 + i}`, h: '08:00', v: String(x).replace('.', ','), e: i ? '5' : '', o: i === 4 ? 'água na altura do refletor' : '' })), ncs: [nomes[0]], instr: 'Trena e balde' }, { id: 'e2', tp: 'corante', pts: [{ p: 'refletor norte', c: 'azul', m: 'imediato', o: 'puxado para a borda da peça' }], res: 'O corante foi puxado para a borda do refletor.', ncs: [nomes[0]], instr: '' },
    { id: 'e3', tp: 'lados', pts: [], instr: 'Nível a laser e régua', ncs: [nomes[1]], grade: { forma: 'c', maior: 'baixo', ref: '5', lados: [['0', '2', '3', '4', '5', '6', '7'], ['7', '8', '8', '9'], ['9', '9,5', '10', '10', '11', '10', '10'], ['9', '6', '4', '1']].map(x => ({ v: x })) } }, { id: 'e4', tp: 'caim', modo: 'c', ref: '1', refDe: 'norma', pts: [{ p: 'deque norte', c: '1,2' }, { p: 'deque leste', c: '0,4', o: 'poça depois da chuva' }], instr: '' }].map(e => ({ nome: '', ambId: v.ambientes[0].id, data: '2026-12-14', quem: '', res: '', lim: '', fotos: [], ...e }));
  const h = (kk, st, x = {}) => { const H = hipotese(kk); return { id: `h-${kk}`, k: kk, t: H.t, m: H.m, favs: [], fav: '', cons: [], con: '', st, o: H.o, nt: H.nt, ncs: [], ens: [], ...x }; };
  v.invest.hip = [h('a-acess', 'conf', { favs: ['o nível para na altura da peça', 'o corante é puxado para o contorno'], ncs: [nomes[0]], ens: ['e1', 'e2'] }), h('a-eva', 'desc', { cons: ['a piscina baixa mais que o balde'], ens: ['e1'] }), h('a-ret', 'aberta')];
  if (sem) { Object.assign(v.invest, { nomeObj: '', sub: '', objs: [] }); v.ncs.forEach(n => { n.tec.pc = ''; n.tec.gut = [0, 0, 0]; }); v.invest.ens = v.invest.ens.filter(e => !['altura', 'lados', 'caim'].includes(e.tp)); }
  return v;
}
// sai do laudo antes: aberto, ele continua na memória e regravaria a versão antiga
export const guardar = async v => { if (location.hash.includes(v.id)) { location.hash = '#/'; await new Promise(r => setTimeout(r, 900)); } await db.excluirVistoria(v.id); await db.salvarVistoria(v, false, true); return v.id; };
export async function limpar() { const { todasFotos } = await import('../js/laudo.js'); for (const v of (await db.listarVistorias()).filter(x => x.id.startsWith('t44-'))) { for (const x of todasFotos(v)) await db.excluirFoto(x); await db.excluirVistoria(v.id); } }

// ---------- as telas da investigação: medições, objeto, objetivos e prioridade ----------
// precisa de ajuda.js carregado e do painel à vista. Usa as telas como a pessoa usaria
export async function telasInv() {
  const [Q, ve] = caderno(), w = window, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], j = x => JSON.stringify(x)?.replaceAll('\u00a0', ' '), eq = (t, a, b) => ve(t, j(a) === j(b), [a, b]), id = 't44-telas', ler = async () => { await w.pausa(500); return (await db.listarVistorias()).find(v => v.id === id); };
  const muda = (el, v) => { el.focus(); el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); }, larg = q => ve(`${q}: cabe na largura`, document.documentElement.scrollWidth <= innerWidth, document.documentElement.scrollWidth);
  const v0 = await piscina({ id, sem: true }); v0.invest.ens = []; v0.invest.hip = []; await guardar(v0);

  // relato: nome do objeto e objetivos
  await w.ir(`#/v/${id}/relato`); larg('relato'); eq('sugestões do tema', $$('[data-obj]').map(b => b.innerText), ['piscina', 'reservatório de água', 'instalação hidráulica']); ve('sem objeto, o título é o de sempre', /Manifestações Patológicas/i.test($('#titcapa').innerText), $('#titcapa').innerText);
  $('[data-obj="piscina"]').click(); eq('tocar escreve o objeto', [$('#nomeobj').value, /Inspeção de Piscina/.test($('#titcapa').innerText), $('[data-obj="piscina"]').classList.contains('on')], ['piscina', true, true]); muda($('#nomeobj'), 'da borda da piscina'); eq('o artigo sai do título', /Inspeção de Borda da Piscina/.test($('#titcapa').innerText), true);
  $('#oprontos').click(); await w.pausa(200); eq('lista de objetivos do tema e comuns', w.jan().querySelectorAll('[data-op]').length, 8); [0, 2].forEach(i => { w.jan().querySelectorAll('[data-op]')[i].checked = true; }); w.mb(/Incluir/).click(); await w.pausa(400); $('#omais').click(); await w.pausa(400); muda($$('.obj-l textarea').at(-1), 'Dizer se a piscina pode continuar em uso');
  eq('objetivos guardados', (await ler()).invest.objs.map(o => [o.k, o.t]), [['ens:altura,balde,reserv,hidrom', 'Confirmar se há perda de água além da evaporação'], ['ens:lados,nivel', 'Verificar o nível das bordas'], ['', 'Dizer se a piscina pode continuar em uso']]); $('#oprontos').click(); await w.pausa(200); eq('os já escolhidos saem da lista', w.jan().querySelectorAll('[data-op]').length, 6); w.mb(/Cancelar/).click();

  // nível por lados
  await w.ir(`#/v/${id}/ensaios`); ve('sugere os ensaios do tema', ['altura', 'balde', 'lados'].every(k => $(`[data-en="${k}"]`)), $$('[data-en]').map(b => b.dataset.en)); $('[data-en="lados"]').click(); await w.pausa(700); larg('nível por lados'); eq('grade nova', $$('[data-gi]').length, 20);
  const cel = (i, k) => $(`[data-gi="${i}"][data-gj="${k}"]`); muda(cel(0, 0), '3'); cel(0, 0).dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); eq('avançar vai para o ponto seguinte', document.activeElement === cel(0, 1), true);
  const cola = (el, t) => { const d = new DataTransfer(); d.setData('text', t); el.focus(); el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true })); }; cola(cel(0, 1), '4\t5,5\n6 7 8 9'); await w.pausa(400); eq('colar vários números', [0, 1].flatMap(i => [0, 1, 2, 3, 4].map(k => cel(i, k).value)), ['3', '4', '5,5', '6', '7', '8', '9', '', '', '']);
  $('#mdsinal').click(); await w.pausa(150); ve('sem ponto tocado, avisa', w.toasts().some(t => /Toque primeiro/.test(t)), w.toasts()); cel(0, 0).focus(); $('#mdsinal').click(); eq('troca o sinal', [cel(0, 0).value, /12 mm, entre os pontos A1 e B2/.test($('#conj').innerText)], ['-3', true]); $('#mdsinal').click(); eq('e volta', cel(0, 0).value, '3');
  $('[data-ga="2"]').click(); await w.pausa(400); eq('mais um ponto em um lado só', [0, 1, 2, 3].map(i => $$(`[data-gi="${i}"]`).length), [5, 5, 6, 5]); $('[data-gm="2"]').click(); await w.pausa(400); $('[data-gm="0"]').click(); await w.pausa(300); ve('ponto com leitura pede confirmação', /A5, com a leitura 7/.test(w.jan()?.innerText || ''), w.jan()?.innerText); w.mb(/Cancelar/).click();
  const cfgL = k => $(`#mdcfg [data-f="${k}"]`); muda(cfgL('lados'), '1'); await w.pausa(400); eq('lado com leitura não some', $$('.md-l').length, 2); muda(cfgL('pontos'), '3'); await w.pausa(400); eq('ponto com leitura não some', [0, 1].map(i => $$(`[data-gi="${i}"]`).length), [5, 3]); muda(cfgL('lados'), '3'); await w.pausa(400); eq('três lados', $$('.md-l').length, 3); muda(cfgL('lados'), ''); await w.pausa(400); eq('campo vazio não apaga nada', $$('.md-l').length, 3);
  muda(cfgL('ref'), '4'); ve('compara com o limite', /passa do limite informado, de 4 mm/.test($('#conj').innerText), $('#conj').innerText); $('#mdcfg [data-fc="maior"][data-v="alto"]').click(); await w.pausa(400); ve('inverte o mais alto', /O mais alto é B2, e o mais baixo, A1/.test($('#conj').innerText), $('#conj').innerText); $('#mdcfg [data-fc="forma"][data-v="m"]').click(); await w.pausa(400); eq('em linhas', $('.md-l b').innerText, 'Linha A'); ve('desenho na tela', !!$('#mddes svg'));
  $('#eusar').click(); await w.pausa(400); let e = (await ler()).invest.ens[0]; ve('usar a leitura automática', /^A maior diferença de nível é de 6 mm/.test(e.res) && e.grade.forma === 'm' && e.grade.ref === '4', e);

  // perda pela altura
  await w.ir(`#/v/${id}/ensaios`); $('[data-en="altura"]').click(); await w.pausa(700); larg('perda pela altura'); const pt = (i, k) => $(`[data-pt="${i}"][data-k="${k}"]`), hj = new Date(); eq('a data e a hora entram sozinhas', [pt(0, 'd').type, pt(0, 'd').value.slice(0, 4), /^\d\d:\d\d$/.test(pt(0, 'h').value)], ['date', String(hj.getFullYear()), true]);
  for (const [i, [d, n]] of [['2026-12-14', '2'], ['2026-12-15', '9'], ['2026-12-16', '16'], ['2026-12-17', '16,8']].entries()) { if (i) { $('#ptmais').click(); await w.pausa(300); } muda(pt(i, 'd'), d); muda(pt(i, 'h'), '08:00'); muda(pt(i, 'v'), n); if (i) muda(pt(i, 'e'), '5'); }
  eq('cada leitura mostra a perda do trecho', [0, 1, 2, 3].map(i => $(`#pl${i}`).innerText), ['', 'Perda de 65 mm por dia', 'Perda de 65 mm por dia', 'Perda de 3 mm por dia']); muda($('#mdcfg [data-f="area"]'), '20'); ve('litros', /65 mm por dia \(1\.300 litros\)/.test($('#conj').innerText) && /A 16 cm abaixo da borda/.test($('#conj').innerText), $('#conj').innerText); ve('gráfico', !!$('#mddes svg'));

  // caimento em %
  await w.ir(`#/v/${id}/ensaios`); $('#emais').click(); await w.pausa(300); [...w.jan().querySelectorAll('button, [data-id], .cat-n')].find(b => /Verificação do caimento/.test(b.innerText)).click(); await w.pausa(700); larg('caimento'); eq('como era', $$('[data-pt="0"]').map(x => x.dataset.k), ['p', 'v', 'd', 'o']); $('#mdcfg [data-fc="modo"][data-v="g"]').click(); await w.pausa(400); eq('em graus', $$('[data-pt="0"]').map(x => x.dataset.k), ['p', 'g', 'o']);
  muda(pt(0, 'g'), '1'); muda($('#mdcfg [data-f="ref"]'), '2'); await w.pausa(400); $('#mdcfg [data-f="refUn"]').value = 'g'; $('#mdcfg [data-f="refUn"]').dispatchEvent(new Event('change', { bubbles: true })); await w.pausa(400); $('#mdcfg [data-fc="refDe"][data-v="fabricante"]').click(); await w.pausa(400); eq('compara', $('#pl0').innerText, 'Caimento de 1,75% (1°): abaixo de 2° (3,49%) do fabricante');

  // conclusão: resposta que sai do ensaio, e a que falta
  await w.ir(`#/v/${id}/conc`); larg('conclusão'); const blocos = $$('.bloco').slice(0, 3).map(b => b.innerText); ve('resposta que sai dos ensaios', /E-02, perda de água pela altura/.test(blocos[0]) && /E-01, nível por lados e pontos/.test(blocos[1]) && /sem resposta/.test(blocos[2]), blocos); $('[data-ou="0"]').click(); await w.pausa(400); ve('usar e editar', /^E-02, perda/.test((await ler()).invest.objs[0].r));

  // prioridade na ficha: opcional, e o quadro só aparece quando ela é usada
  const n = (await ler()).ncs[0], tec = async () => (await ler()).ncs[0].tec; await w.ir(`#/v/${id}/nc/${n.id}/prioridade`, 900); larg('ficha'); ve('a seção de prioridade abre', !!$('[data-pc]')?.offsetParent, w.tx(300)); ve('sem prioridade, não há o botão de tirar', !$('#semprio'));
  $('[data-pc="p2-par"]').click(); await w.pausa(400); eq('escolher a prioridade', (await tec()).pc, 'p2-par'); const Pd = await import('../js/pendencias.js'), pend = async () => JSON.stringify(Pd.pendencias(await ler(), {})); let p = await pend(); eq('as duas fichas sem prioridade viram aviso', (p.match(/sem a prioridade, e outras fichas têm/g) || []).length, 2); ve('objetivo sem resposta é pendência', /sem resposta/.test(p));
  $('#semprio').click(); await w.pausa(400); eq('deixar sem prioridade', [(await tec()).pc, (await tec()).prazo], ['', '']); p = await pend(); ve('e o aviso some', !/sem a prioridade/.test(p));
  return Q;
}

// ---------- visitas ao local: as regras, sem tela ----------
export async function idas() {
  const [Q, ve] = caderno(), eq = (t, a, b) => ve(t, JSON.stringify(a) === JSON.stringify(b), [a, b]), I = await import('../js/idas.js'), A = await import('../js/analise.js'), q = s => `por ${s}`;
  const v = (vi, mais = {}) => ({ id: 'x', tipoLaudo: 'patologia', vistoria: { data: '2026-12-10', ...vi }, ...mais });
  eq('tempo na tabela', [I.tempo({ clima: 'sol', antes: 'n' }), I.tempo({ antes: 's' }), I.tempo({}), I.tempo(null)], ['Sol; sem chuva nos dias anteriores', 'Chuva nos dias anteriores', '', '']);
  eq('tempo na frase', [{ clima: 'nub', antes: 's' }, { clima: 'sol', antes: 'n' }, { clima: 'chu' }, { antes: 's' }, { antes: 'n' }, {}].map(I.tempoFrase), ['com tempo nublado e chuva nos dias anteriores', 'com sol, sem chuva nos dias anteriores', 'com chuva', 'com chuva nos dias anteriores', 'sem chuva nos dias anteriores', '']);
  const uma = v({ acompanhantes: 'o Sr. João.', outrasDatas: '15/12/2026; 18/12/2026' }); eq('laudo antigo: como antes', [I.varias(uma), I.datasIdas(uma), A.datasVistoria(uma), I.quemFoi(uma), I.quadroIdas(uma)], [false, '10/12/2026', '10/12/2026, 15/12/2026 e 18/12/2026', 'o Sr. João.', null]);
  eq('linha vazia não conta', I.varias(v({ visitas: [{ id: 'a', data: '', clima: '', antes: '', quem: '', feito: '' }] })), false);
  const d = v({ clima: 'sol', acompanhantes: 'Sr. João', visitas: [{ data: '2026-12-20', clima: 'chu', antes: 's', quem: 'Sra. Ana', feito: 'Leitura do nível.' }, { data: '2026-12-15', clima: '', antes: '', quem: 'sr. joão.', feito: '' }] });
  eq('na ordem dos dias', [I.idas(d).map(x => x.data), I.datasIdas(d), A.datasVistoria(d)], [['2026-12-10', '2026-12-15', '2026-12-20'], '10/12/2026, 15/12/2026 e 20/12/2026', '10/12/2026, 15/12/2026 e 20/12/2026']);
  eq('quadro', I.quadroIdas(d), { cab: ['Data', 'Tempo', 'Quem acompanhou', 'O que foi feito'], col: [0, 1, 2, 3], linhas: [['10/12/2026', 'Sol', 'Sr. João', '—'], ['15/12/2026', '—', 'Sr. joão', '—'], ['20/12/2026', 'Chuva; chuva nos dias anteriores', 'Sra. Ana', 'Leitura do nível']] });
  eq('nomes sem repetir', I.quemFoi(d), 'sr. joão; Sra. Ana'); eq('frase por dia', I.fraseAcomp(d, q), 'A visita de 10/12/2026 foi acompanhada por Sr. João. A visita de 15/12/2026 foi acompanhada por sr. joão.. A visita de 20/12/2026 foi acompanhada por Sra. Ana.');
  d.vistoria.visitas.pop(); d.vistoria.visitas[0].quem = 'Sr. João'; eq('a mesma pessoa em todas', I.fraseAcomp(d, q), 'As visitas foram acompanhadas por Sr. João.'); eq('coluna vazia não sai', I.quadroIdas(v({ visitas: [{ data: '2026-12-12' }] })), { cab: ['Data'], col: [0], linhas: [['10/12/2026'], ['12/12/2026']] });
  eq('mesmo dia não repete na frase', I.datasIdas(v({ visitas: [{ data: '2026-12-10', feito: 'x' }] })), '10/12/2026');
  eq('datas do campo antigo', [I.doTexto('15/01/2027 e 8/2/27'), I.doTexto('15/01/2027, de manhã'), I.doTexto('31/02/2027'), I.doTexto('')], [['2027-01-15', '2027-02-08'], null, null, null]);
  eq('foto de outro dia', [I.diasDeIda(d), I.diasDeIda(uma)], [['2026-12-10', '2026-12-20'], ['2026-12-10', '2026-12-15', '2026-12-18']]);
  eq('o que falta', I.faltasIdas(v({ visitas: [{ data: '', feito: 'x' }, { data: '2026-12-01', feito: '' }, {}] })).map(x => x.slice(0, 3)), [['r', 'Data da 2ª visita', 'dados/vistoria.visitas.0.data'], ['a', 'Data da 3ª visita', 'dados/vistoria.visitas.1.data'], ['a', 'O que foi feito na 3ª visita', 'dados/vistoria.visitas.1.feito']]);
  return Q;
}

// ---------- origem da foto e par de foto normal e térmica: regras ----------
export async function fotosRegras() {
  const [Q, ve] = caderno(), j = x => JSON.stringify(x), eq = (t, a, b) => ve(t, j(a) === j(b), [a, b]), P = await import('../js/parfoto.js'), O = await import('../js/origemfoto.js'), L = await import('../js/laudo.js');
  const f = (n, { em = '2026-12-14T09:10', s, d, ...x } = {}) => ({ id: n, leg: '', em, orig: { n, ...(s === undefined ? {} : { s }), ...(d ? { d } : {}) }, ...x }), G = [4000, 3000], T = [640, 480];
  // nomes que as câmeras térmicas usam
  eq('mesmo número, letra no fim', P.acharPares([f('0001Y.jpg'), f('0001X.jpg'), f('0002X.jpg'), f('0002Y.jpg')]), [['0001Y.jpg', '0001X.jpg'], ['0002Y.jpg', '0002X.jpg']]);
  eq('mesmo número, sigla na frente', P.acharPares([f('IV_00012.JPG'), f('TV_00012.JPG')]), [['TV_00012.JPG', 'IV_00012.JPG']]); eq('drone: fica a primeira normal', P.acharPares([f('DJI_20261214091000_0007_T.JPG', { d: [640, 512] }), f('DJI_20261214091000_0007_W.JPG', { d: G }), f('DJI_20261214091000_0007_Z.JPG', { d: G })]).length, 1);
  eq('números seguidos', P.acharPares([f('IR_0553.jpg'), f('DC_0554.jpg'), f('IR_0555.jpg'), f('DC_0556.jpg')]), [['DC_0554.jpg', 'IR_0553.jpg'], ['DC_0556.jpg', 'IR_0555.jpg']]); eq('só a normal tem sigla', P.acharPares([f('HM20261214091000.jpeg'), f('HM20261214091000_VL.jpeg')]), [['HM20261214091000_VL.jpeg', 'HM20261214091000.jpeg']]);
  // sem pista no nome: tamanho da imagem e horário
  eq('dez segundos e tamanhos diferentes', P.acharPares([f('1000001.jpg', { s: 5, d: G }), f('1000002.jpg', { s: 9, d: T })]), [['1000001.jpg', '1000002.jpg']]); eq('mais de dez segundos', P.acharPares([f('1.jpg', { s: 5, d: G }), f('2.jpg', { s: 40, d: T })]), []);
  eq('a mais próxima no tempo', P.acharPares([f('a.jpg', { s: 1, d: G }), f('b.jpg', { s: 8, d: G }), f('c.jpg', { s: 9, d: T })]), [['b.jpg', 'c.jpg']]); eq('viram o minuto', P.acharPares([f('a.jpg', { s: 58, d: G }), f('b.jpg', { em: '2026-12-14T09:11', s: 2, d: T })]), [['a.jpg', 'b.jpg']]);
  // o que não é par
  eq('duas fotos comuns seguidas', P.acharPares([f('IMG_0001.jpg', { s: 1, d: G }), f('IMG_0002.jpg', { s: 2, d: G })]), []); eq('cópia editada da mesma foto', P.acharPares([f('IMG_0001.jpg', { s: 1, d: G }), f('IMG_0001_editada.jpg', { s: 1, d: G })]), []); eq('mesmo número em dias diferentes', P.acharPares([f('IR_0553.jpg', { s: 1 }), f('DC_0554.jpg', { em: '2026-12-20T10:00', s: 1 })]), []);
  eq('foto antiga, sem nome guardado', P.acharPares([{ id: 'a', leg: '' }, { id: 'b', leg: '' }]), []); eq('vazio', [P.acharPares([]), P.acharPares(null)], [[], []]); eq('par pronto fica de fora', P.acharPares([{ ...f('0001Y.jpg'), term: f('0001X.jpg') }, f('0001X.jpg')]), []);
  // juntar e desfazer
  const l = [f('n1', { leg: 'mancha no rodapé' }), f('x'), f('t1', { leg: 'ponto frio de 18 °C', vis: 'v1' })], era = j(l), des = P.juntar(l, 'n1', 't1');
  eq('juntou e foi para o fim', [l.map(x => x.id), l[1].term.id, l[1].term.leg, l[1].leg], [['x', 'n1'], 't1', 'ponto frio de 18 °C', 'mancha no rodapé']); eq('todas as cópias continuam contadas', L.idsFoto(l[1]).filter(Boolean), ['n1', 't1', 'v1']);
  const z = ['IR_1', 'a', 'DC_2', 'IR_5', 'b', 'DC_6'].map(n => f(n)), zz = j(z), ds = P.acharPares(z).map(([a, b]) => P.juntar(z, a, b)); eq('dois pares, na ordem da lista', z.map(x => [x.id, x.term?.id || '']), [['a', ''], ['b', ''], ['DC_2', 'IR_1'], ['DC_6', 'IR_5']]); [...ds].reverse().forEach(d => d(z)); ve('desfeitos na ordem de antes', j(z) === zz, z.map(x => x.id)); ve('não junta par com par', P.juntar(l, 'n1', 'x') === null && P.juntar(l, 'x', 'x') === null); ve('desfez', des(l) && j(l) === era, j(l));
  const m = [f('n'), f('t', { leg: 'só a térmica tinha' })]; P.juntar(m, 'n', 't'); eq('a legenda única sobe para o par', [m[0].leg, m[0].term.leg], ['só a térmica tinha', '']);
  const k = [f('n', { leg: 'A', forn: 'cli' }), f('t', { leg: 'B' })]; P.juntar(k, 'n', 't'); P.trocarLados(k[0]); eq('lados trocados, legendas no lugar', [k[0].id, k[0].leg, k[0].term.id, k[0].term.leg, k[0].forn], ['t', 'A', 'n', 'B', 'cli']); P.separar(k, 't'); eq('separadas, as duas do contratante', k.map(x => [x.id, x.leg, x.forn, !!x.term]), [['t', 'A', 'cli', false], ['n', 'B', 'cli', false]]);
  eq('quem é a térmica', [P.naOrdem(f('IR_1.jpg'), f('DC_2.jpg')), P.naOrdem(f('a', { d: T }), f('b', { d: G })), P.naOrdem(f('a'), f('b'))], [['DC_2.jpg', 'IR_1.jpg'], ['b', 'a'], ['a', 'b']]);
  // o que a legenda diz
  const o = x => O.textoOrigem({ em: '2026-12-10T14:30', ...x });
  eq('origem', [o({}), o({ forn: 'cli' }), o({ forn: 'cli', fornEm: '2025-03-02' }), O.textoOrigem({ forn: 'cli' }), o({ forn: 'aut', fornQ: 'fls. 35.' }), O.textoOrigem({ forn: 'out' })], ['', 'fornecida pelo contratante, tirada em 10/12/2026', 'fornecida pelo contratante, tirada em 02/03/2025', 'fornecida pelo contratante', 'reproduzida dos autos, fls. 35, tirada em 10/12/2026', 'fornecida por outra pessoa']);
  eq('de quem', ['a construtora', 'Construtora', 'construtora ABC', 'zelador', 'O Zelador', 'os moradores', 'pela síndica', 'Maria Souza', 'Partners Ltda.'].map(q => O.textoOrigem({ forn: 'out', fornQ: q })), ['pela construtora', 'pela construtora', 'pela construtora ABC', 'pelo zelador', 'pelo Zelador', 'pelos moradores', 'pela síndica', 'por Maria Souza', 'por Partners Ltda'].map(x => `fornecida ${x}`));
  const p = [{ id: 'a', em: '2026-12-10T10:00' }, { id: 'b', forn: 'out', fornQ: 'x' }]; O.porOrigem(p, { forn: 'cli', fornQ: 'sobra', fornEm: '2026-12-10' }); eq('guarda só o que precisa', p, [{ id: 'a', em: '2026-12-10T10:00', forn: 'cli' }, { id: 'b', forn: 'cli', fornEm: '2026-12-10' }]); O.porOrigem(p, { forn: '' }); eq('volta a ser nossa', p, [{ id: 'a', em: '2026-12-10T10:00' }, { id: 'b' }]);
  eq('resumo', [O.resumoOrigem([{}]), O.resumoOrigem([{ forn: 'cli' }]), O.resumoOrigem([{ forn: 'cli' }, { forn: 'aut' }, {}]), O.resumoOrigem([{ forn: 'aut' }, { forn: 'aut' }])], ['', '1 foto, indicada na legenda. Não foi tirada na vistoria: o local e a data são os informados por quem a forneceu.', '2 fotos, indicadas na legenda. Não foram tiradas na vistoria: o local e a data delas são os informados por quem as forneceu ou nos autos.', '2 fotos, indicadas na legenda. Não foram tiradas na vistoria: o local e a data delas são os informados nos autos.']);
  eq('par na legenda', [P.textoPar({}), P.textoPar({ term: {} }), P.textoPar({ term: { leg: ' ponto frio ' } })], ['', 'Normal à esquerda, térmica à direita', 'Normal à esquerda, térmica à direita: ponto frio']);
  return Q;
}
// parede com mancha: a foto comum e a térmica do mesmo ponto, como a câmera grava. s: segundo; k: número do arquivo
const PAREDE = (x, w, h) => { const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#e9e2d6'); g.addColorStop(1, '#cfc5b5'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#8d7b68'; x.fillRect(0, h * 0.86, w, h * 0.14); x.fillStyle = 'rgba(120,92,60,.45)'; x.beginPath(); x.ellipse(w * 0.42, h * 0.72, w * 0.24, h * 0.17, 0, 0, 7); x.fill(); };
const CALOR = (x, w, h) => { x.fillStyle = '#e8892b'; x.fillRect(0, 0, w, h); const g = x.createRadialGradient(w * 0.42, h * 0.72, h * 0.05, w * 0.42, h * 0.72, h * 0.42); g.addColorStop(0, '#1b0b52'); g.addColorStop(0.5, '#8a1c7c'); g.addColorStop(1, 'rgba(232,137,43,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.font = `700 ${h * 0.06}px sans-serif`; x.fillText('+ 18,2 °C', w * 0.42, h * 0.73); };
export async function fotosTermicas(k = 553, em = '2026:12:14 09:4') { const { fotoTeste } = await import('./ajuda.js'); return [await fotoTeste({ nome: `IR_0${k}.jpg`, em: `${em}0:05`, w: 640, h: 480, des: CALOR }), await fotoTeste({ nome: `DC_0${k + 1}.jpg`, em: `${em}0:06`, w: 2592, h: 1944, des: PAREDE })]; }
// as telas: receber com par, juntar, desfazer, dados da foto, arrumar, excluir o par e a legenda no documento
export async function fotosTelas() {
  const [Q, ve] = caderno(), j = x => JSON.stringify(x), eq = (t, a, b) => ve(t, j(a) === j(b), [a, b]), { escolherFotos, fotoTeste } = await import('./ajuda.js'), $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], w = window, larg = () => document.documentElement.scrollWidth - innerWidth;
  const id = 't44-fotos', ler = async () => { await w.pausa(500); return db.lerVistoria(id); }, fts = async () => (await ler()).ncs[1].fotos, clique = async (s, ms = 500) => { const b = typeof s === 'string' ? $(s) : s; if (!b) throw new Error(`não achei ${s}`); b.click(); await w.pausa(ms); }, por = (el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
  await guardar(await piscina({ id })); await w.ir(`#/v/${id}/nc/${id}-n2`, 1000); eq('uma foto: sem aviso de par', [!!$('.par-av'), $('.qf-b').innerText.replace(/\s+/g, ' ')], [false, '14/12/2026, 09h31 ›']);
  escolherFotos($('#gal'), ...await fotosTermicas(553), ...await fotosTermicas(557, '2026:12:14 09:5')); await w.pausa(2200);
  eq('avisa os pares', [w.toasts()[0], $('.par-av')?.innerText, larg()], ['Há 2 pares de foto normal e térmica.\nJuntar os pares', 'Há 2 pares de foto normal e térmica.\nJuntar os pares', 0]);
  await clique('.toast button', 900); let l = await fts(); eq('juntou pelo aviso', [l.length, l.map(f => f.term?.orig.n || ''), !!$('.par-av'), $$('.fig-par').length], [3, ['', 'IR_0553.jpg', 'IR_0557.jpg'], false, 2]);
  await clique('.toast button', 900); l = await fts(); eq('desfez, na ordem de antes', l.map(f => f.orig?.n || ''), ['', 'IR_0553.jpg', 'DC_0554.jpg', 'IR_0557.jpg', 'DC_0558.jpg']); await clique('[data-pares]', 900); eq('juntou pela linha', (await fts()).length, 3);
  // legendas: a do par e a da térmica
  por($('[data-leg="1"]'), 'Mancha no rodapé'); por($('[data-tleg="1"]'), 'ponto frio de 18,2 °C'); l = await fts(); eq('as duas legendas', [l[1].leg, l[1].term.leg], ['Mancha no rodapé', 'ponto frio de 18,2 °C']);
  // dados: contratante, com data; trocar os lados; separar; juntar escolhendo
  await clique('[data-dados="0"]'); eq('a janela abre com a nossa equipe', [w.jan().querySelector('.chip.on').innerText, !!$('[data-f="fornEm"]'), !!$('[data-junta]')], ['Nossa equipe', false, false]);
  await clique($$('.chip', w.jan()).find(b => b.innerText === 'Contratante')); eq('mostra como sai na legenda', [$('[data-f="fornEm"]').value, $('[data-leg-o]').innerText, larg()], ['2026-12-14', 'fornecida pelo contratante, tirada em 14/12/2026', 0]);
  por($('[data-f="fornEm"]'), '2026-11-30'); eq('muda a data na hora', $('[data-leg-o]').innerText, 'fornecida pelo contratante, tirada em 30/11/2026'); await clique(w.mb(/Salvar/), 800); l = await fts(); eq('guardou', [l[0].forn, l[0].fornEm, $('.qf-b').innerText.replace(/\s+/g, ' ')], ['cli', '2026-11-30', 'Do contratante · 30/11/2026 ›']);
  await clique('[data-dados="1"]'); await clique('[data-lados]', 900); l = await fts(); eq('trocou os lados', [l[1].orig.n, l[1].term.orig.n, l[1].leg], ['IR_0553.jpg', 'DC_0554.jpg', 'Mancha no rodapé']); await clique('[data-dados="1"]'); await clique('[data-lados]', 900);
  await clique('[data-dados="1"]'); await clique('[data-separa]', 900); l = await fts(); eq('separou', l.map(f => [f.orig?.n || '', f.leg]), [['', 'pastilhas soltas na borda'], ['DC_0554.jpg', 'Mancha no rodapé'], ['IR_0553.jpg', 'ponto frio de 18,2 °C'], ['DC_0558.jpg', '']]);
  await clique('[data-dados="2"]'); await clique('[data-junta]', 700); eq('pergunta qual é a outra', $$('[data-g]', w.jan()).map(b => b.getAttribute('aria-label')), ['Foto 1, pastilhas soltas na borda', 'Foto 2, Mancha no rodapé']); await clique($$('[data-g]', w.jan())[1], 900); l = await fts(); eq('a térmica foi para o lado certo', [l.length, l[2].orig.n, l[2].term.orig.n], [3, 'DC_0554.jpg', 'IR_0553.jpg']);
  // marcas na térmica: o botão da metade direita vale para ela
  ve('a térmica tem os botões dela', $$('.fig-par [data-anot="1t"]').length === 2 && $$('.fig-par [data-enq="1t"]').length === 1);
  // arrumar: duas escolhidas viram par, o par volta a ser separado, e a origem vale para todas as escolhidas
  await w.ir(`#/v/${id}/arrumar/nc-${id}-n2`, 900); const cel = () => $$('.arr-f'); eq('o par aparece com as duas imagens', cel().map(c => $$('img', c).length), [1, 2, 2]);
  await clique(cel()[1], 200); eq('um par escolhido', [$('#apar').innerText, $('#apar').disabled, $('#aori').innerText, larg()], ['Separar o par', false, 'De quem é', 0]); await clique(cel()[0], 200); eq('par com foto comum não junta', [$('#apar').innerText, $('#apar').disabled], ['Juntar normal e térmica', true]); await clique(cel()[0], 200); await clique('#apar', 700); eq('separou aqui também', [cel().length, !!$('.par-av')], [4, true]);
  await clique(cel()[1], 200); await clique(cel()[2], 200); eq('duas comuns podem virar par', [$('#apar').innerText, $('#apar').disabled], ['Juntar normal e térmica', false]); await clique('#apar', 900); l = await fts(); eq('juntou aqui também', [l.length, l[1].term?.orig.n], [3, 'IR_0553.jpg']);
  await clique(cel()[0], 200); await clique(cel()[1], 200); await clique('#aori', 500); eq('origens diferentes: começa em branco', w.jan().querySelector('.chip.on').innerText, 'Nossa equipe'); await clique($$('.chip', w.jan()).find(b => b.innerText === 'Outra pessoa')); por($('[data-f="fornQ"]'), 'a construtora'); eq('de quem', $('[data-leg-o]').innerText, 'fornecida pela construtora'); await clique(w.mb(/Salvar/), 900); l = await fts(); eq('valeu para as duas', l.map(f => [f.forn || '', f.fornQ || '']), [['out', 'a construtora'], ['out', 'a construtora'], ['', '']]);
  // o que falta: foto recebida sem o dia
  const Pd = await import('../js/pendencias.js'), v = await ler(); delete v.ncs[1].fotos[0].em; delete v.ncs[1].fotos[1].fornQ; eq('avisa sem travar', Pd.pendencias(v).filter(p => /recebidas/.test(p.t)).map(p => [p.g, p.t, p.det, p.link]), [['a', 'De quem são as fotos recebidas', '1 foto sem dizer de quem veio', `#/v/${id}/nc/${id}-n2/fotos`], ['a', 'Data das fotos recebidas', '1 foto sem o dia em que foi tirada', `#/v/${id}/nc/${id}-n2/fotos`]]);
  // excluir o par leva as duas; desfazer traz as duas
  await w.ir(`#/v/${id}/nc/${id}-n2`, 900); l = await fts(); const dois = [l[1].id, l[1].term.id]; await clique('[data-xf="1"]', 400); await clique(w.mb(/Excluir/), 900); eq('excluiu', (await fts()).length, 2); await clique('.toast button', 900); l = await fts(); eq('voltou inteiro', [l.length, l[1].id, l[1].term?.id, (await Promise.all(dois.map(x => db.lerFoto(x)))).every(Boolean)], [3, dois[0], dois[1], true]);
  // documento, planilha de fotos e cópia da revisão
  const PDF = await import('../js/pdf.js'), Lp = await import('./ler_pdf.js'), t = (await Lp.linhas(await PDF.gerarPDF(await ler(), { lerFoto: db.lerFoto }))).map(x => x.t).join(' ').replace(/\s+/g, ' ');
  ve('legenda do par', /Foto MP-01\.2 — Mancha no rodapé · fornecida pela construtora, tirada em 14\/12\/2026\. Normal à esquerda, térmica à direita: ponto frio de 18,2 °C/.test(t), t.match(/Foto MP-01\.2.{0,170}/)?.[0]); ve('par sem legenda', /Foto MP-01\.3 — Normal à esquerda, térmica à direita/.test(t), t.match(/Foto MP-01\.3.{0,90}/)?.[0]); ve('folha de controle', /2 fotos, indicadas na legenda\. Não foram tiradas na vistoria/.test(t), t.match(/recebidas.{0,150}/i)?.[0]);
  const Z = await import('../js/planilha.js'), z = await Z.zipFotos(await ler(), db.lerFoto), nomes = new TextDecoder('latin1').decode(await z.blob.arrayBuffer()).match(/Manifestacoes\/MP-01[^\x00-\x1f]*?\.jpg/g); eq('as duas vão no arquivo de fotos', [...new Set(nomes)], ['MP-01_foto1.jpg', 'MP-01_foto2.jpg', 'MP-01_foto2_termica.jpg', 'MP-01_foto3.jpg', 'MP-01_foto3_termica.jpg'].map(x => `Manifestacoes/${x}`));
  return Q;
}
// o par em todos os documentos e lugares: ficha, fotos do local, do imóvel, capítulo do parecer e revistoria. Devolve também os PDFs, para olhar as páginas
export async function fotosPDF(tipos = ['recebimento', 'obra', 'areas', 'cautelar', 'via', 'inspecao', 'patologia', 'compra', 'par', 'ass', 'per', 'con', 'rel']) {
  const [Q, ve] = caderno(), Lb = await import('./laudos_teste.js'), Lp = await import('./ler_pdf.js'), PDF = await import('../js/pdf.js'), { foto } = await import('./teste_v41.js'), [t, n] = await fotosTermicas(901), pdfs = {};
  await db.salvarFoto('t44-pn', n); await db.salvarFoto('t44-pt', t); await db.salvarFoto('t44-em', t);
  const D = '2026-12-14T09:4', solta = async (nome, leg, x = {}) => ({ ...(await foto(nome, leg, `${D}1`)), ...x }), par = (leg, tleg = '', x = {}) => ({ id: 't44-pn', em: `${D}0`, leg, term: { id: 't44-pt', em: `${D}0`, leg: tleg }, ...x });
  const um = async (nome, v, quer) => { let ls; try { const b = await PDF.gerarPDF(v, { lerFoto: db.lerFoto }); pdfs[nome] = b; ls = await Lp.linhas(b); } catch (e) { return ve(nome, false, e.stack.slice(0, 300)); } const s = ls.map(x => x.t).join(' ').replace(/\s+/g, ' ').replace(/- (?=[a-z])/g, '-'), falta = quer.filter(q => !s.includes(q)); ve(nome, !falta.length, falta); };
  const LT = 'Normal à esquerda, térmica à direita';
  for (const tp of tipos) {
    const v = Lb.montar(tp, 'tudo3'), par0 = Lb.PARECERES.includes(tp); v.id = `t44-pdf-${tp}`;
    v.ncs[0].fotos = [par('só o par', 'ponto frio')]; v.ncs[1].fotos = [await solta('vista geral', 'vista geral'), await solta('detalhe', 'detalhe', { forn: 'cli' }), par('com duas fotos')]; v.ncs[2].fotos = [await solta('uma foto', 'uma foto'), par('primeiro par'), par('', 'segundo par', { forn: 'out', fornQ: 'o zelador' })];
    const quer = [`só o par. ${LT}: ponto frio`, 'detalhe · fornecida pelo contratante, tirada em 14/12/2026', `com duas fotos. ${LT}`, `primeiro par. ${LT}`, `fornecida pelo zelador, tirada em 14/12/2026. ${LT}: segundo par`];
    if (par0) { const c = v.parecer.caps.find(x => x.k === 'txt'); c.fotos = [await solta('capitulo a', 'capítulo a'), await solta('capitulo b', 'capítulo b'), await solta('capitulo c', 'capítulo c'), par('par do capítulo', 'mais frio no canto')]; quer.push(`par do capítulo. ${LT}: mais frio no canto`); }
    else { v.fotosImovel = [await solta('fachada', 'fachada'), par('par da fachada')]; v.ambientes[0].fotos = [par('par do local')]; quer.push(`par da fachada. ${LT}`, `par do local. ${LT}`); }
    await um(tp, v, quer);
  }
  // revistoria: o par de antes ao lado do par de agora; a foto nova pode ser só uma
  for (const tp of tipos.filter(x => !['que'].includes(x))) {
    const v = Lb.montar(tp, 'tudo3'), { novaRevisao } = await import('../js/revisao.js'); v.emitidoEm = '2026-12-12'; v.ncs[0].fotos = [par('par de antes')]; v.ncs[1].fotos = [await solta('antes', 'antes')]; v.ncs[2].fotos = [await solta('antes dois', 'antes dois'), par('segundo de antes')];
    const r = novaRevisao(v, Lb.PARECERES.includes(tp) ? 'comp' : 'rep', { id: `t44-rev-${tp}`, hoje: '2026-12-18' }), S = ['cautelar', 'via'].includes(tp) ? ['n', 'a', 'n'] : ['n', 'p', 'c']; r.ncs.slice(0, 3).forEach((c, i) => { c.rev = { s: S[i], obs: '', fotos: [] }; });
    r.ncs[0].rev.fotos = [par('par de agora', 'secou')]; r.ncs[1].rev.fotos = [par('par novo')]; r.ncs[2].rev.fotos = [await solta('depois', 'depois')];
    await um(`${tp} revisado`, r, Lb.PARECERES.includes(tp) ? [] : ['par de agora', 'par novo', 'par de antes']);
  }
  Q.pdfs = pdfs; return Q;
}
