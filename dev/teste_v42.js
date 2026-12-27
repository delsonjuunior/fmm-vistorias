// Testes da versão 4.2 (Meu dia, pedido colado, propostas, cartão, QR Code, link e tutorial), com o app aberto no endereço local:
// const T = await import('/dev/teste_v42.js'); T.regras(); await T.semear(); …; await T.limpar()
// Tudo é fictício e fica só no navegador de teste, com o código começando por "t42-".
import * as db from '../js/db.js';
import * as cfg from '../js/config.js';
import * as G from '../js/gestao.js';
import * as R from '../js/clientes.js';
import * as K from '../js/cartao.js';
import * as Q from '../js/qr.js';
import * as Ag from '../js/agenda.js';
import * as M from '../js/dia.js';
import * as Pr from '../js/propostas.js';
import * as Caso from '../js/caso.js';
import * as Rc from '../js/recursos.js';
import { lerPedido, telefoneDe, servicoDe, cidadeDe } from '../js/pedido.js';
import { lerTag, criarLink } from '../js/link.js';
import { copiaECola } from '../js/pix.js';
import { fotoTeste } from './ajuda.js';

// ---------- leitor de QR Code, escrito à parte do app para conferir o desenho ----------
// tabelas do nível M: [bytes de correção por bloco, [blocos, bytes de dados], …]
const TM = [0, [10, [1, 16]], [16, [1, 28]], [26, [1, 44]], [18, [2, 32]], [24, [2, 43]], [16, [4, 27]], [18, [4, 31]], [22, [2, 38], [2, 39]], [22, [3, 36], [2, 37]], [26, [4, 43], [1, 44]], [30, [1, 50], [4, 51]], [22, [6, 36], [2, 37]], [22, [8, 37], [1, 38]], [24, [4, 40], [5, 41]], [24, [5, 41], [5, 42]], [28, [7, 45], [3, 46]], [28, [10, 46], [1, 47]], [26, [9, 43], [4, 44]], [26, [3, 44], [11, 45]], [26, [3, 41], [13, 42]]];
const AL = [0, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50], [6, 30, 54], [6, 32, 58], [6, 34, 62], [6, 26, 46, 66], [6, 26, 48, 70], [6, 26, 50, 74], [6, 30, 54, 78], [6, 30, 56, 82], [6, 30, 58, 86], [6, 34, 62, 90]];
export function lerQr(q) {
  const n = q.length, v = (n - 17) / 4, fixo = q.map(() => Array(n).fill(false)), marca = (l0, c0, h, w) => { for (let l = l0; l < l0 + h; l++) for (let c = c0; c < c0 + w; c++) if (l >= 0 && c >= 0 && l < n && c < n) fixo[l][c] = true; };
  marca(0, 0, 9, 9); marca(0, n - 8, 9, 8); marca(n - 8, 0, 8, 9); marca(6, 0, 1, n); marca(0, 6, n, 1); if (v > 6) { marca(0, n - 11, 6, 3); marca(n - 11, 0, 3, 6); }
  for (const l of AL[v]) for (const c of AL[v]) { const canto = (l === 6 && c === 6) || (l === 6 && c === n - 7) || (l === n - 7 && c === 6); if (!canto) { marca(l - 2, c - 2, 5, 5); if (!(q[l][c] === 1 && q[l - 1][c] === 0 && q[l - 2][c] === 1)) throw new Error('alvo de alinhamento errado'); } }
  // formato: 15 bits, lidos nas duas cópias
  const a = [[0, 8], [1, 8], [2, 8], [3, 8], [4, 8], [5, 8], [7, 8], [8, 8], [8, 7], [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0]].reduce((s, [l, c], i) => s | q[l][c] << i, 0), b = Array.from({ length: 15 }, (_, i) => (i < 8 ? [8, n - 1 - i] : [n - 15 + i, 8])).reduce((s, [l, c], i) => s | q[l][c] << i, 0);
  if (a !== b) throw new Error('as duas cópias do formato não batem'); const f = (a ^ 0x5412) >> 10; if (f >> 3 !== 0) throw new Error('o nível de correção não é M'); if (q[n - 8][8] !== 1) throw new Error('falta o ponto escuro');
  const m = f & 7, inv = [(l, c) => (l + c) % 2 === 0, l => l % 2 === 0, (l, c) => c % 3 === 0, (l, c) => (l + c) % 3 === 0, (l, c) => (Math.floor(l / 2) + Math.floor(c / 3)) % 2 === 0, (l, c) => ((l * c) % 2) + ((l * c) % 3) === 0, (l, c) => (((l * c) % 2) + ((l * c) % 3)) % 2 === 0, (l, c) => (((l + c) % 2) + ((l * c) % 3)) % 2 === 0][m];
  const bits = []; let sobe = true; for (let c = n - 1; c > 0; c -= 2) { if (c === 6) c--; for (let k = 0; k < n; k++) { const l = sobe ? n - 1 - k : k; for (const cc of [c, c - 1]) if (!fixo[l][cc]) bits.push(q[l][cc] ^ (inv(l, cc) ? 1 : 0)); } sobe = !sobe; }
  const by = []; for (let i = 0; i + 8 <= bits.length; i += 8) by.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  const [ec, ...gs] = TM[v], tam = gs.flatMap(([k, d]) => Array(k).fill(d)), bl = tam.map(() => []), ce = tam.map(() => []); let p = 0; for (let i = 0; i < Math.max(...tam); i++) tam.forEach((t, j) => { if (i < t) bl[j].push(by[p++]); }); for (let i = 0; i < ec; i++) tam.forEach((_, j) => ce[j].push(by[p++]));
  // a correção de cada bloco precisa fechar: o polinômio dá zero em todas as raízes
  const mul = (x, y) => { let r = 0; for (; y; y >>= 1) { if (y & 1) r ^= x; x = x << 1 ^ (x & 128 ? 0x11D : 0); } return r; }; bl.forEach((d, j) => { let raiz = 1; for (let i = 0; i < ec; i++) { let s = 0; for (const x of [...d, ...ce[j]]) s = mul(s, raiz) ^ x; if (s) throw new Error(`correção do bloco ${j + 1} não fecha`); raiz = mul(raiz, 2); } });
  const t = bl.flat().map(x => x.toString(2).padStart(8, '0')).join(''), w = v < 10 ? 8 : 16; if (t.slice(0, 4) !== '0100') throw new Error('modo errado'); const k = parseInt(t.slice(4, 4 + w), 2), o = new Uint8Array(k); for (let i = 0; i < k; i++) o[i] = parseInt(t.slice(4 + w + i * 8, 12 + w + i * 8), 2); return new TextDecoder().decode(o);
}

// ---------- regras ----------
// taxas inventadas, só para o teste
export const TAXAS = { maq: [0.03, 0.05, 0.06, 0.07, 0.08, 0.09, 0.1, 0.11, 0.12, 0.13, 0.14, 0.15], elo: [0.04, 0.06, 0.07, 0.08, 0.09, 0.1, 0.11, 0.12, 0.13, 0.14, 0.15, 0.16], link: [0.05, 0.07, 0.08, 0.09, 0.1, 0.11, 0.14, 0.15, 0.16, 0.17, 0.18, 0.19] };
export const SITE = `Novo pedido pelo site

Qual é o problema?
Infiltração, umidade ou mofo

Tipo de imóvel
Apartamento

Cidade e bairro
Santos, Gonzaga

O que está acontecendo
Apareceu uma mancha no teto do banheiro em outubro.
O vizinho de cima diz que não é com ele.

Seu nome
Marina Exemplo Dias

WhatsApp
(13) 99123-4567

E-mail (opcional)
Marina.Exemplo@exemplo.com.br

Enviado via formulário do site`;
export const ZAP = `[20/12/2026 09:41] Rogério Teste: Bom dia! Sou o síndico do Condomínio Edifício Farol Fictício
[20/12/2026 09:42] Rogério Teste: precisamos de um laudo de inspeção predial, o prédio tem 32 anos
[20/12/2026 09:43] FMM Engenharia: Bom dia! Qual o endereço?
[20/12/2026 09:45] Rogério Teste: Rua das Conchas, 250 - Santos/SP
[20/12/2026 09:45] Rogério Teste: rogerio@exemplo.com`;
export const SOLTO = 'Olá, meu nome é Carla Modelo Reis e vou receber as chaves de um apartamento novo em Praia Grande dia 15. Quanto custa a vistoria? Meu número é 13 98877-6655';

export function regras() {
  const r = [], ok = (t, a, b) => { const x = JSON.stringify(a), y = JSON.stringify(b); r.push(x === y ? null : `${t}: deu ${x}, esperado ${y}`); };
  // pedido colado
  const s = lerPedido(SITE), z = lerPedido(ZAP, ['FMM Engenharia']), o = lerPedido(SOLTO), vazio = lerPedido('   ');
  ok('site', [s.nome, s.telefone, s.email, s.cidade, s.bairro, s.servico, s.rotulos], ['Marina Exemplo Dias', '(13) 99123-4567', 'marina.exemplo@exemplo.com.br', 'Santos/SP', 'Gonzaga', 'invest', 7]);
  ok('site: relato', [s.relato.includes('Assunto: Infiltração'), s.relato.includes('O vizinho de cima'), /Enviado via|99123/.test(s.relato)], [true, true, false]);
  ok('conversa', [z.nome, z.papel, z.predio, z.endereco, z.cidade, z.email, z.servico, z.falantes], ['Rogério Teste', 'síndico', 'Condomínio Edifício Farol Fictício', 'Rua das Conchas, 250', 'Santos/SP', 'rogerio@exemplo.com', 'insp', ['Rogério Teste']]);
  ok('conversa: só o cliente', z.relato.includes('Qual o endereço'), false); ok('mensagem solta', [o.nome, o.telefone, o.cidade, o.servico], ['Carla Modelo Reis', '(13) 98877-6655', 'Praia Grande/SP', 'receb']); ok('vazio', [vazio.nome, vazio.relato, vazio.servico], ['', '', '']);
  ok('telefone', ['+55 13 99123-4567', '13991234567', '(13) 3222-1100', '123.456.789-09', '5511987654321'].map(t => telefoneDe(t)?.v || ''), ['(13) 99123-4567', '(13) 99123-4567', '(13) 3222-1100', '', '(11) 98765-4321']);
  ok('assunto', ['vou comprar um imóvel usado', 'obra vizinha vai começar ou já começou', 'autovistoria exigida pelo município', 'preciso de laudo ou perícia para processo', 'sou advogado e busco assistência técnica', 'plano de manutenção e prioridades', 'trinca na parede', 'bom dia'].map(servicoDe), ['compra', 'caut', 'auto', 'pericia', 'assist', 'assess', 'invest', '']); ok('cidade', ['moro em São Vicente', 'Campinas - SP', 'nada'].map(cidadeDe), ['São Vicente/SP', 'Campinas/SP', '']);
  // QR Code: números da norma e leitura de volta em vários tamanhos e em todas as máscaras
  ok('formato', [Q.formato(0), Q.formato(5)].map(x => x.toString(2).padStart(15, '0')), ['101010000010010', '100000011001110']); ok('versão', Q.faixaVersao(7).toString(2).padStart(18, '0'), '000111110010010100');
  const px = copiaECola({ chave: '123e4567-e12b-12d1-a456-426655440000', nome: 'Empresa Exemplo', cidade: 'Santos', valor: 1250.5 });
  for (const t of [px, 'A', 'ação', 'https://exemplo.com/x', ...[14, 60, 122, 123, 180, 181, 213, 214, 300, 450, 490].map(n => 'Aç9'.repeat(200).slice(0, n))]) { let l = ''; try { l = lerQr(Q.matriz(t).q); } catch (e) { l = `ERRO ${e.message}`; } ok(`QR de ${t.length} letras`, l === t || l, true); }
  for (let m = 0; m < 8; m++) { let l = ''; try { l = lerQr(Q.matriz(px, m).q); } catch (e) { l = `ERRO ${e.message}`; } ok(`QR com a máscara ${m}`, l === px || l, true); }
  ok('capacidades', [[122, 7], [152, 8], [180, 9], [213, 10]].map(([n, v]) => [Q.matriz('a'.repeat(n)).v, Q.matriz('a'.repeat(n + 1)).v]), [[7, 8], [8, 9], [9, 10], [10, 11]]);
  // cartão
  const P = { ...G.precosVazios?.() || {}, taxas: TAXAS, parcelas: 5, taxaNoPreco: true, taxaDe: 'maq', acima: 'cheia', pix: 0.05 }, op = K.opcoes(P, 1000), op2 = K.opcoes({ ...P, acima: 'dif' }, 1000);
  ok('cartão: até 5', [op[4].nosso, op[4].total, op[4].parcela, op[4].liq], [true, 1000, 200, 920]); ok('cartão: 6 vezes, taxa inteira', [op[5].nosso, op[5].total, op[5].parcela, op[5].liq, op[5].mais], [false, 1098.9, 183.15, 1000, 98.9]);
  ok('cartão: 6 vezes, só a diferença', [op2[5].total, op2[5].liq], [1010.99, 920]); ok('taxa embutida', [K.embutida(P), K.embutida({ ...P, taxaDe: 'maior' }), K.embutida({ ...P, taxaNoPreco: false })], [0.08, 0.1, 0]);
  ok('ler taxas', ['1x 3,00%\n2x 5%\n3x: 6,00\n4 vezes 7,1%\n5x 8,00%\n6x 9%\n7x 10,5%\n8x 11%\n9x 12%\n10x 13%\n11x 14%\n12x 15,25%', '3,00 5,00 6,00 7,00 8,00 9,00 10,00 11,00 12,00 13,00 14,00 15,00', 'À vista 3,15%\n2x 5,39%', 'nada aqui'].map(t => { const l = K.lerTaxas(t); return l && [l[0], l[3], l[11]]; }), [[0.03, 0.071, 0.1525], [0.03, 0.07, 0.15], [0.0315, 0, 0], null]);
  // proposta: formas de pagamento e quadro do valor
  const sv = x => G.servicoNovo({ id: 't42-r', tipo: 'receb', valor: 1000, ...x }), fs = x => Pr.formasDe(sv(x), P).map(f => [f.k, f.v.replace(/\u00A0/g, ' ')]);
  ok('formas', fs({}), [['pix', 'R$ 950,00'], ['duas', '2 × R$ 500,00'], ['cartao', '5 × R$ 200,00']]); ok('formas: 12 vezes só na negociação', fs({ prop: { pag: { c12: true, cn: 12, pix: false, duas: false } } }).map(x => x[0]), ['cartao', 'c12']); ok('formas: mensal', fs({ tipo: 'assess' }).map(x => x[0]), ['mes']);
  const cp = [{ t: 'a', k: 'val', v: 700 }, { t: 'b', k: 'val', v: 400 }, { t: 'c', k: 'abat', v: 100 }], sc = sv({ prop: { comp: cp } }); ok('quadro', [Pr.somaComp(cp), Pr.somaComp([{ t: 'x', k: '' }])], [1000, null]); Pr.reajustarComp(sc, 1087); ok('quadro reajustado', Pr.somaComp(sc.prop.comp), 1087); ok('formato', [Pr.modoDe(sv({})), Pr.modoDe(sv({ tipo: 'visita' })), Pr.modoDe(sv({ propEm: '2026-10-01' }))], ['c', 'r', 'r']);
  // todo serviço tem texto nas duas versões
  const E0 = { ...cfg.ler(), propostas: {} }; ok('textos', G.SERVICOS.filter(t => t.id !== 'outro').flatMap(t => ['c', 'r'].flatMap(m => { const x = sv({ tipo: t.id, prazo: '15', prop: { modo: m } }); return Pr.partesDe(x).filter(([k]) => { const v = Pr.textoDe(E0, x, k); return /\{|undefined/.test(v) || (!v.trim() && !['obs', 'lei', 'normas', 'sub', 'fins'].includes(k)); }).map(p => `${t.id}/${m}/${p[0]}`); })), []);
  // texto da empresa: o geral vale para todos, menos onde o app já tem um só do serviço; o feito para um serviço vale mais que o geral
  const EP = { ...E0, propostas: { prz: 'Entrega do {documento} em {prazo}.', cond: 'Geral', insp: { prz: 'Só da inspeção.' } } }, pz = tipo => Pr.textoDe(EP, sv({ tipo, prazo: '10', prop: { modo: 'c' } }), 'prz');
  ok('texto por serviço', [pz('receb'), pz('parecer'), pz('insp'), /visita/.test(pz('visita')), Pr.daEmpresa(EP, 'caut', 'cond'), Pr.daEmpresa(EP, 'assess', 'cond') === Pr.doApp('assess', 'cond'), Pr.geralDe(EP, 'insp', 'prz')], ['Entrega do laudo em 10 dias úteis.', 'Entrega do parecer em 10 dias úteis.', 'Só da inspeção.', true, 'Geral', true, 'Entrega do {documento} em {prazo}.']);
  ok('recurso da empresa junto do assunto', Rc.recursosDe({ recursos: [{ id: 'meu-b', dep: 'meu-a', t: 'B' }, { id: 'meu-a', dep: 'termo', t: 'A' }, { id: 'meu-c', t: 'C' }] }).map(r => r.id).filter((x, i, l) => /^meu/.test(x) || /^meu/.test(l[i + 1] || '')), ['termo', 'meu-a', 'drone', 'meu-b', 'meu-c']);
  // agenda: mesmo horário
  const h = '2026-12-28', D = { clientes: [], servicos: [G.servicoNovo({ id: 'a', etapa: 'fechado', vistoria: h, hora: '09:00', tipo: 'receb', resp: 'r1' })], lancamentos: [], atividades: [G.tarefaNova({ id: 't', tipo: 'Visita', titulo: 'Visita ao local', data: h, hora: '15:00' })], vistorias: [], demandas: [], visitas: [], E: cfg.ler() };
  const cq = x => { const k = Ag.choque(D, { data: h, id: 'novo', ...x }); return [k.bate.length, k.dia.length]; }; ok('horário', [cq({ hora: '10:00' }), cq({ hora: '12:00' }), cq({ hora: '14:00' }), cq({ hora: '10:00', quem: 'r2' }), cq({ hora: '' }), cq({ hora: '10:00', id: 'v-a' })], [[1, 1], [0, 2], [1, 1], [0, 2], [0, 2], [0, 1]]); ok('dia parado', [Ag.diaParado('2026-12-25'), Ag.diaParado('2026-12-27'), Ag.diaParado(h)], ['É feriado nacional.', 'Cai em um domingo.', '']);
  // pendências para concluir
  const base = { clientes: [], lancamentos: [], atividades: [], vistorias: [], demandas: [], visitas: [], E: cfg.ler() }, sx = G.servicoNovo({ id: 'z', tipo: 'receb', etapa: 'entregue', valor: 900 }), n1 = G.faltas(sx, { ...base, servicos: [sx] }).length, n2 = G.faltas(sx, { ...base, servicos: [sx], lancamentos: [G.lancNovo({ servicoId: 'z', tipo: 'rec', valor: 900, pago: '2026-12-01', forma: 'PIX', nf: 'nao' })] }).length; ok('faltas', [n1 > n2, n2 > 0], [true, true]);
  // link: a InfiniteTag em vários jeitos
  ok('InfiniteTag', ['$fmm-teste', ' fmm.teste ', 'https://infinitepay.io/fmm_teste', 'com espaço', ''].map(t => { const x = lerTag(t); return x?.tag || !!x?.erro; }), ['fmm-teste', 'fmm.teste', 'fmm_teste', true, false]);
  // normas e equipamentos conforme o caso
  const nv = (tema, t = '', loc = '') => Caso.normasDoCaso({ tipoLaudo: 'investigacao', invest: { temas: [tema], tema, relato: t }, ambientes: loc ? [{ nome: loc, tipo: 'y' }] : [], ncs: [], relato: t }).map(String); ok('normas da água', [nv('agu', 'nível da piscina baixando', 'Piscina').some(x => /10339/.test(x)), nv('agu', 'nível da piscina baixando', 'Piscina').some(x => /6118|6122/.test(x))], [true, false]);
  const f = r.filter(Boolean); return f.length ? { passaram: r.length - f.length, falharam: f } : `regras: ${r.length} conferências, todas certas`;
}
// link: com a resposta inventada, sem sair da máquina
export async function link() {
  const f0 = window.fetch, r = [], pede = []; const resp = (st, b) => { window.fetch = async (u, x) => { pede.push([u, x]); return new Response(typeof b === 'string' ? b : JSON.stringify(b), { status: st }); }; }, tenta = async x => { try { return await criarLink(x); } catch (e) { return `erro: ${e.message}`; } }, x = { tag: '$teste', valor: 1250.5, desc: 'Vistoria', ref: 'l1' };
  try { resp(200, { url: 'https://exemplo.com/a' }); r.push(await tenta(x)); resp(200, { data: { qualquer: 'https://exemplo.com/b' } }); r.push(await tenta(x)); resp(200, { ok: true }); r.push(await tenta(x)); resp(400, { error: 'external_checkout_not_enabled' }); r.push(await tenta(x)); resp(404, { message: 'handle not found' }); r.push(await tenta(x)); resp(500, 'x'); r.push(await tenta(x)); r.push(await tenta({ ...x, valor: 0.5 }), await tenta({ ...x, tag: '' })); } finally { window.fetch = f0; }
  return { r, corpo: JSON.parse(pede[0][1].body), destino: pede[0][0] };
}

// ---------- carteira fictícia ----------
const h = () => G.hojeISO(), dia = n => G.maisDias(h(), n), hist = (...l) => l.map(([n, e]) => ({ em: dia(n), e }));
export async function semear() {
  await limpar(); const cl = (id, perfil, x, ed, ct = []) => { const c = R.clienteNovo(perfil, { id: `t42-${id}`, origem: 'Site', ...x }); c.edifs = ed.map((e, i) => ({ ...R.edNova(e), id: `t42-${id}-e${i + 1}` })); c.contatos = ct.map((k, i) => ({ ...R.contatoNovo(k), id: `t42-${id}-k${i + 1}` })); return c; };
  const cs = [
    cl('c1', 'pessoa', { nome: 'Marina Exemplo Dias', telefone: '(13) 90000-0001', email: 'marina@exemplo.com' }, [{ tipo: 'apartamento', nome: 'Edifício Fictício', unidade: 'Apto 52', endereco: 'Rua das Conchas, 250', cidade: 'Santos/SP', area: '68' }]),
    cl('c2', 'cond', { nome: 'Condomínio Farol Fictício', telefone: '(13) 90000-0002' }, [{ tipo: 'edificio', nome: 'Condomínio Farol Fictício', endereco: 'Avenida Exemplo, 900', cidade: 'Santos/SP' }], [{ nome: 'Rogério Teste', papel: 'Síndico(a)', telefone: '(13) 90000-0003', email: 'rogerio@exemplo.com', faz: ['laudo', 'aprova', 'cobra'] }]),
    cl('c3', 'pessoa', { nome: 'Carla Modelo Reis', telefone: '(13) 90000-0004', email: 'carla@exemplo.com' }, [{ tipo: 'apartamento', nome: 'Residencial Amostra', unidade: 'Apto 101', endereco: 'Rua Teste, 10', cidade: 'Praia Grande/SP' }]),
    cl('c4', 'pessoa', { nome: 'Paulo Amostra', telefone: '(13) 90000-0005' }, [{ tipo: 'casa', nome: '', endereco: 'Rua Ensaio, 77', cidade: 'Guarujá/SP' }]) ];
  const sv = (id, c, tipo, x) => G.servicoNovo({ id: `t42-${id}`, clienteId: `t42-${c}`, edId: `t42-${c}-e1`, tipo, origem: 'Site', criadoEm: `${dia(-20)}T12:00:00.000Z`, ...x });
  const ss = [
    sv('s1', 'c1', 'invest', { criadoEm: new Date().toISOString(), hist: hist([0, 'contato']), obs: 'Assunto: Infiltração, umidade ou mofo\nApareceu uma mancha no teto do banheiro em outubro.\nO vizinho de cima diz que não é com ele.' }),
    sv('s2', 'c2', 'insp', { etapa: 'proposta', numero: '031-2026', valor: 6800, prazo: '30', propEm: dia(-6), validade: dia(24), hist: hist([-9, 'contato'], [-6, 'proposta']), enviado: { valor: 6800, rev: 0, modo: 'c', tx: {} } }),
    sv('s3', 'c3', 'receb', { etapa: 'fechado', numero: '032-2026', valor: 1200, prazo: '7', vistoria: h(), hora: '14:00', entrega: dia(9), fechadoEm: dia(-3), hist: hist([-8, 'contato'], [-6, 'proposta'], [-3, 'fechado']), obs: 'Recebe as chaves hoje. Quer a vistoria antes de assinar.' }),
    sv('s4', 'c4', 'const', { etapa: 'entregue', numero: '029-2026', valor: 1500, entregueEm: dia(-4), fechadoEm: dia(-18), vistoria: dia(-12), hist: hist([-20, 'contato'], [-19, 'proposta'], [-18, 'fechado'], [-12, 'execucao'], [-4, 'entregue']) }),
    sv('s5', 'c1', 'visita', { etapa: 'fechado', numero: '033-2026', valor: 300, vistoria: dia(1), hora: '10:00', fechadoEm: dia(-1), hist: hist([-2, 'contato'], [-1, 'fechado']) }) ];
  const lc = (id, s, x) => G.lancNovo({ id: `t42-${id}`, servicoId: `t42-${s}`, clienteId: ss.find(y => y.id === `t42-${s}`).clienteId, cat: 'Serviços', ...x });
  const ls = [lc('l1', 's3', { valor: 600, venc: dia(-3), pago: dia(-3), forma: 'PIX', desc: 'Entrada', nf: 'emitir' }), lc('l2', 's3', { valor: 600, venc: dia(9), desc: 'Na entrega', naEntrega: true, nf: 'emitir' }), lc('l3', 's4', { valor: 1500, venc: dia(-4), desc: 'Na entrega', nf: 'emitir' }), lc('l4', 's5', { valor: 150, venc: dia(-1), pago: dia(-1), forma: 'PIX', desc: 'Reserva da data', nf: 'nao' })];
  const at = [G.tarefaNova({ id: 't42-a1', titulo: 'Ligar para a administradora', tipo: 'Ligar ou escrever', data: h(), servicoId: 't42-s2', clienteId: 't42-c2' })];
  for (const c of cs) await db.gravar('clientes', c); for (const s of ss) await db.gravar('servicos', s); for (const l of ls) await db.gravar('lancamentos', l); for (const a of at) await db.gravar('atividades', a);
  const E = cfg.ler(); guardada ||= JSON.stringify(E); Object.assign(E, { nome: 'Empresa Exemplo Engenharia', cidade: 'Santos/SP', telefone: '(13) 90000-0009', email: 'contato@exemplo.com', site: 'www.exemplo.com', pix: '123e4567-e12b-12d1-a456-426655440000', pixNome: 'Empresa Exemplo', banco: 'Banco Exemplo', agencia: '0000', conta: '00000-0', linkTag: '$empresa-exemplo', precos: { ...G.precos(E), taxas: TAXAS, parcelas: 5, taxaNoPreco: true, pix: 0.05 } }); cfg.salvar(E);
  return { clientes: cs.length, servicos: ss.length };
}
let guardada = '';
export async function limpar() {
  let n = 0; for (const l of ['clientes', 'servicos', 'lancamentos', 'atividades', 'demandas', 'visitas']) for (const x of await db.listar(l)) if (x.id.startsWith('t42-') || String(x.clienteId || '').startsWith('t42-') || String(x.servicoId || '').startsWith('t42-')) { await db.excluir(l, x.id); n++; }
  for (const v of await db.listarVistorias()) if (String(v.clienteId || '').startsWith('t42-') || v.id.startsWith('t42-')) { await db.excluirVistoria(v.id); n++; } localStorage.removeItem('fmm-adiados'); if (guardada) { cfg.salvar(JSON.parse(guardada)); guardada = ''; } return n;
}
export const foto = (t, x = {}) => fotoTeste({ t, w: 1200, h: 900, ...x });

// ---------- pelas telas, clicando: do pedido colado ao serviço concluído ----------
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)], ate = async (f, ms = 8000) => { const t = Date.now(); let r; while (!(r = await f()) && Date.now() - t < ms) await pausa(40); return r; };
const digita = (el, v) => { if (!el) throw new Error('campo não encontrado'); el.value = v; for (const t of ['input', 'change']) el.dispatchEvent(new Event(t, { bubbles: true })); }, clica = async (el, ms = 150) => { if (!el) throw new Error('botão não encontrado'); el.click(); await pausa(ms); };
const jn = s => $(s, jan()), txj = () => jan()?.innerText || '', some = () => { $('#toast').textContent = ''; }, disse = re => toasts().some(t => re.test(t));
export async function telas() {
  const { semSair } = await import('./teste_v40.js'), sx = semSair(), Q = { certos: 0, erros: [] }, ve = (t, b, x) => { if (b) Q.certos++; else Q.erros.push(x === undefined ? t : `${t}: ${typeof x === 'string' ? x : JSON.stringify(x)}`); }, n0 = erros.length, f0 = window.fetch, L = ['clientes', 'servicos', 'lancamentos', 'atividades']; let id = '';
  await semear(); const E = cfg.ler(); E.precos.art = 100; E.precos.arred = 10; cfg.salvar(E); const P = G.precos(E), antes = {}; for (const l of L) antes[l] = new Set((await db.listar(l)).map(x => x.id));
  const sv = async (k = id) => { await db.gravarAdiados(); return db.ler('servicos', k); }, dele = async (l, k = id) => (await db.listar(l)).filter(x => x.servicoId === k), rs = n => G.brl(n).replace(/\u00A0/g, ' '), txt = () => $('main').innerText.replace(/\u00A0/g, ' ');
  try {
    // pedido colado do WhatsApp: cliente novo, com quem pediu, o endereço e o relato
    await ir('#/gestao/novo', 500); await clica($('#ncolar')); await clica(mb(/^Ler o pedido$/)); ve('pedido vazio não passa', !!jan() && disse(/Cole o texto/)); some(); digita($('#ptxt'), ZAP.replace('rogerio@', 'outro.rogerio@')); await clica(mb(/^Ler o pedido$/), 400); const val = k => $(`main [data-f="${k}"]`)?.value;   // com o e-mail da carteira fictícia, o app reconheceria o cliente
    ve('lê o condomínio e quem pediu', $('#nbusca')?.value === 'Condomínio Edifício Farol Fictício' && val('contato') === 'Rogério Teste' && val('papel') === 'Síndico(a)' && val('email') === 'outro.rogerio@exemplo.com', [$('#nbusca')?.value, val('contato'), val('papel'), val('email')]); ve('lê o endereço, o serviço e o relato', $('main [data-en="rua"]')?.value === 'Rua das Conchas' && $('main [data-en="num"]')?.value === '250' && val('cidade') === 'Santos/SP' && $('[data-ts].on')?.dataset.ts === 'insp' && /32 anos/.test(val('obs')), [val('endereco'), val('cidade'), $('[data-ts].on')?.dataset.ts, val('obs')]);
    digita($('main [data-f="telefone"]'), '(13) 90000-0077'); await clica($('#ncria'), 600); id = location.hash.split('/')[2]; let s = await sv(); const c = await db.ler('clientes', s.clienteId); ve('serviço criado com o cliente, o imóvel e o contato', s.tipo === 'insp' && s.etapa === 'contato' && /32 anos/.test(s.obs) && c.edifs[0].endereco === 'Rua das Conchas, 250' && s.edId === c.edifs[0].id && c.contatos[0].nome === 'Rogério Teste' && c.contatos[0].telefone === '(13) 90000-0077', [s, c]);
    // quem já é cliente não é cadastrado de novo, e a origem muda
    await ir('#/gestao/novo', 500); await clica($('#ncolar')); digita($('#ptxt'), SITE); await clica(mb(/^Ler o pedido$/), 400); ve('reconhece quem já é cliente', !$('#nbusca') && /Marina Exemplo Dias/.test($('.esc-c')?.innerText) && $('#norig .chip.on')?.dataset.v === R.COMO_CHEGOU.find(x => /antigo/i.test(x)) && $('[data-ts].on')?.dataset.ts === 'invest', [$('.esc-c')?.innerText, $('#norig .chip.on')?.dataset.v, $('[data-ts].on')?.dataset.ts]);
    // proposta: preço, taxa embutida, prazo e formas de pagamento
    await ir(`#/s/${id}/proposta`, 500); await clica($('#pver')); ve('sem valor não gera', !$('.ver-arq') && disse(/Informe o valor/)); some(); digita($('#pval [data-f="valor"]'), '5.000,00'); await ate(() => $('[data-emb]')); const tb = K.taxaBase(P); ve('mostra quanto a taxa leva', txt().includes(`a empresa recebe ${rs(5000 * (1 - tb))}`), txt().slice(0, 400)); await clica($('[data-emb]')); await clica(mb(/^Embutir$/), 400); s = await sv(); const cheio = G.arredonda(5000 / (1 - tb), P.arred); ve('embute no preço', s.valor === cheio && s.txEmb === tb && !$('[data-emb]'), [s.valor, cheio, s.txEmb]);
    digita($('#pval [data-f="prazo"]'), '20'); await pausa(300); const fs = () => $$('.formas li').map(x => x.innerText.replace(/\u00A0/g, ' ').replace(/\n/g, ' ')); ve('três formas: PIX com desconto, PIX em duas e cartão em 5', fs().length === 3 && fs()[0].includes(rs(G.r2(cheio * 0.95))) && fs()[1].includes(rs(cheio / 2)) && fs()[2].includes(rs(cheio / 5)), fs());
    await clica($('#pver')); await ate(() => $('.ver-arq .previa canvas, .ver-arq .previa img'), 25000); ve('a proposta abre na tela, com número', !!$('.ver-arq .previa canvas, .ver-arq .previa img') && /^Proposta \d{3}-\d{4} - Condomínio Edifício Farol Fictício\.pdf$/.test($('.ver-arq b')?.innerText), $('.ver-arq b')?.innerText); await clica($('.ver-arq [data-f]'), 300); ve('fecha o PDF', !$('.ver-arq'));
    await clica($('#penv')); await ate(() => $('#cmsg'), 25000); const m1 = $('#cmsg').value; ve('mensagem do envio', /^Olá, Rogério! Segue a proposta \d{3}-\d{4}/.test(m1) && m1.includes(`Valor: ${rs(cheio)}`) && /Prazo: 20 dias úteis/.test(m1) && /responda ACEITO/.test(m1) && !/\u00A0|undefined|NaN/.test(m1), m1); await clica(jn('[data-cv="zap"]')); ve('vai para quem pediu', /5513900000077/.test(sx.reg.at(-1)?.[1]), String(sx.reg.at(-1)?.[1]).slice(0, 80)); await clica(mb(/^Marcar como enviada$/), 500); s = await sv(); ve('enviada', s.etapa === 'proposta' && s.propEm === h() && s.enviado.valor === cheio && s.validade === dia(30), [s.etapa, s.propEm, s.validade]);
    // negociar: 12 vezes e desconto viram uma revisão
    await clica($('[data-neg]')); ve('quadro com as doze opções', $$('[data-nv]').length === 12 && $$('.neg tr.nosso').length === 5, [$$('[data-nv]').length, $$('.neg tr.nosso').length]); digita(jn('[data-f="desc"]'), '3'); await clica($('[data-nv="12"]').closest('tr')); const menos = G.r2(cheio * 0.97), o12 = K.opcoes(P, menos, { meio: 'link' })[11]; ve('mensagem com o desconto e as 12 vezes', $('#cmsg').value.includes(rs(menos)) && /12 × /.test($('#cmsg').value), $('#cmsg').value); ve('a tabela mostra a parcela', $('[data-nv="12"]').closest('tr').innerText.replace(/\u00A0/g, ' ').includes('R$') && o12.total > menos); await clica($('[data-nl]'), 600);
    s = await sv(); ve('nova revisão, com o preço e a opção', s.rev === 1 && s.valor === menos && s.prop.pag.c12 && s.prop.pag.cn === 12 && !s.propEm && s.hist.some(x => /desconto de 3% na negociação/.test(x.obs || '')), [s.rev, s.valor, s.prop.pag, s.propEm]); ve('quarta forma na tela', fs().length === 4 && /12/.test(fs()[3]), fs()); await clica($('#penv')); await ate(() => $('#cmsg'), 25000); ve('mensagem da revisão', /revisão 01/.test($('#cmsg').value)); await clica(mb(/^Marcar como enviada$/), 500); s = await sv(); ve('revisão enviada', s.enviado.rev === 1 && s.propEm === h());
    // aceite: exige a forma de pagamento, guarda a prova e lança o que foi combinado
    await ir(`#/s/${id}`, 500); await clica($('[data-ac="aceitou"]')); await clica(mb(/^Fechar o serviço$/)); ve('pede a forma de pagamento', !!jan() && disse(/Escolha como o cliente vai pagar/)); some(); await clica(jn('[data-fc="cond"][data-v="cartao"]')); ve('já vem com as 12 vezes da proposta', jn('[data-f="vezes"]').value === '12', jn('[data-f="vezes"]')?.value); digita(jn('[data-f="vezes"]'), '10'); await clica(jn('[data-fc="como"][data-v="zap"]')); ve('mudar um campo não perde os outros', jn('[data-f="vezes"]').value === '10' && jn('[data-f="quem"]').value === 'Rogério Teste', [jn('[data-f="vezes"]').value, jn('[data-f="quem"]').value]); digita(jn('[data-f="txt"]'), 'ACEITO. Rogério Teste'); ve('mostra o que vai lançar', /O app lança:/.test(txj()) && /cartão/i.test(jn('[data-prev]').innerText), jn('[data-prev]')?.innerText); await clica(mb(/^Fechar o serviço$/), 600);
    s = await sv(); let l = await dele('lancamentos'); const at = await dele('atividades'); ve('fechado, com a prova', s.etapa === 'fechado' && s.aceite.como === 'zap' && s.aceite.txt === 'ACEITO. Rogério Teste' && s.aceite.quem === 'Rogério Teste', s.aceite); ve('um recebimento no cartão, em 10 vezes', l.filter(x => x.tipo === 'rec').length === 1 && l.some(x => x.forma === 'Cartão' && x.parc === 10 && x.meio === 'maq' && x.valor === menos), l); ve('lembrete e custo da ART', at.some(x => x.titulo === 'Registrar a ART') && l.some(x => x.tipo === 'desp' && x.cat === 'ART e taxas' && x.valor === 100), [at.map(x => x.titulo), l.map(x => x.cat)]); ve('a prova aparece na ficha', /Aceite do cliente/.test(txt()) && /ACEITO\. Rogério Teste/.test(txt()));
    // vistoria no mesmo horário de outra: avisa antes de marcar
    await clica($('[data-ac="vistoria"]')); digita(jn('[data-f="vistoria"]'), h()); digita(jn('[data-f="hora"]'), '14:00'); await pausa(100); ve('avisa do outro compromisso', /14:00/.test(jn('[data-chq]').innerText) && /Carla|Residencial Amostra/.test(jn('[data-chq]').innerText) && !!mb(/^Marcar assim mesmo$/), jn('[data-chq]').innerText); digita(jn('[data-f="vistoria"]'), dia(3)); digita(jn('[data-f="hora"]'), '09:00'); await pausa(100); ve('dia livre, sem aviso', !jn('[data-chq]').innerText && !!mb(/^Marcar$/), jn('[data-chq]').innerText); await clica(mb(/^Marcar$/), 500); s = await sv(); ve('marcada', s.vistoria === dia(3) && s.hora === '09:00');
    // entrega, link do cartão e recebimento com a taxa
    await clica($('[data-et="entregue"]')); await clica(mb(/^Registrar$/), 500); s = await sv(); ve('entregue', s.etapa === 'entregue' && s.entregueEm === h(), s.etapa); ve('lista o que falta para concluir', $$('.faltas li').length >= 2, $$('.faltas li').map(x => x.innerText)); await clica($('[data-ac="cobrar"]')); await clica(jn('[data-lkc]')); window.fetch = async () => new Response(JSON.stringify({ url: 'https://exemplo.com/pagar/1' }), { status: 200 }); await clica(mb(/^Criar o link$/), 500); window.fetch = f0; ve('o link entra na mensagem', $('#cmsg')?.value.includes('https://exemplo.com/pagar/1') && !/Chave PIX/.test($('#cmsg').value), $('#cmsg')?.value); await clica(jn('[data-cv="copia"]')); l = await dele('lancamentos'); let r = l.find(x => x.tipo === 'rec'); ve('cobrança anotada', r.cobr?.at(-1) === h() && r.link?.valor === menos, r); jan()?.remove();
    await ir(`#/s/${id}/valores`, 500); await clica($(`[data-lb="${r.id}"]`)); ve('a baixa já vem no cartão, em 10 vezes e pelo link que foi criado', jn('[data-fc="forma"][data-v="Cartão"]').classList.contains('on') && jn('[data-f="parc"]').value === '10' && jn('[data-fc="meio"][data-v="link"]').classList.contains('on'), jn('[data-f="parc"]')?.value); await clica(jn('[data-fc="forma"][data-v="PIX"]')); await clica(jn('[data-fc="forma"][data-v="PIX"]')); ve('tocar de novo não desmarca a forma', jn('[data-fc="forma"][data-v="PIX"]').classList.contains('on')); await clica(jn('[data-qr]')); ve('QR Code do PIX por cima', !!$('.qr-cx svg')); jan().remove(); await clica(jn('[data-fc="forma"][data-v="Cartão"]')); ve('mostra quanto cai na conta', /Cai na conta/.test(jn('[data-conta]').innerText)); await clica(mb(/^Recebi$/), 600);
    l = await dele('lancamentos'); r = l.find(x => x.tipo === 'rec'); const o10 = K.opcoes(P, menos, { meio: 'link' })[9]; ve('guarda o total do cliente, a taxa e o líquido', r.valor === o10.total && r.orig === menos && r.parc === 10 && Math.abs(r.liq - o10.liq) < 0.011 && r.pago === G.maisUteis(h(), Math.round(P.cai ?? 1)) && r.passou === h(), [r, o10]); s = await sv(); ve('tudo pago, mas não conclui com pendência', s.etapa === 'entregue' && disse(/Antes de concluir/), [s.etapa, toasts()]);
    // concluir com pendências pede o motivo
    await ir(`#/s/${id}`, 500); some(); await clica($('[data-et="fim"]')); await clica(mb(/^Concluir assim mesmo$/)); ve('sem o motivo não conclui', !!jan() && disse(/Escreva o motivo/)); digita(jn('[data-f="obs"]'), 'teste das telas'); await clica(mb(/^Concluir assim mesmo$/), 500); s = await sv(); ve('concluído, com o motivo no histórico', s.etapa === 'fim' && s.hist.at(-1).obs === 'teste das telas', s.hist.at(-1));
    // visita paga abatida da proposta do mesmo cliente
    await ir('#/s/t42-s1/proposta', 500); await clica($('[data-abv="t42-s5"]')); ve('abater pede o valor antes', disse(/Informe antes o valor/)); some(); digita($('#pval [data-f="valor"]'), '1.000,00'); await pausa(400); await clica($('[data-abv="t42-s5"]'), 400); s = await sv('t42-s1'); ve('visita abatida uma vez só', s.valor === 850 && s.prop.comp.at(-1).de === 't42-s5' && !$('[data-abv]'), [s.valor, s.prop.comp]);
    // Meu dia: tudo em uma lista, e um por um
    await ir('#/dia', 600); const t = txt(); ve('compromisso de hoje, pedido novo e cobrança na mesma lista', /14:00/.test(t) && /Marina Exemplo/.test(t) && /Paulo Amostra/.test(t), t.slice(0, 600)); await ir('#/dia/um', 500); const u1 = txt(); ve('um por um começa', !!$('[data-u="pular"]'), u1.slice(0, 300)); await clica($('[data-u="pular"]'), 300); ve('passa para o próximo', txt() !== u1); await clica($('[data-u="ant"]'), 300); ve('volta para o anterior', txt() === u1);
  } catch (e) { Q.erros.push(`parou: ${String(e.stack).slice(0, 500)}`); } finally {
    window.fetch = f0; $$('.modal, .ver-arq').forEach(m => m.remove()); location.hash = '#/gestao'; await pausa(300); for (const l of L) for (const x of await db.listar(l)) if (!antes[l].has(x.id)) await db.excluir(l, x.id); sx.volta(); await limpar(); }
  if (erros.length > n0) Q.erros.push(`erros na tela: ${erros.slice(n0).join(' · ')}`); return Q;
}
// planilha de preços trazida pelo botão da tela: troca o que ela tem e não mexe no resto (preços de outros serviços, taxas do cartão, descontos)
export async function planilha() {
  const Q = { certos: 0, erros: [] }, ve = (t, b, x) => { if (b) Q.certos++; else Q.erros.push(x === undefined ? t : `${t}: ${JSON.stringify(x)}`); }, n0 = erros.length, { criarPlanilha } = await import('../js/xlsx.js'), antes = JSON.stringify(cfg.ler());
  try {
    const E = cfg.ler(); E.precos = { ...G.precosVazios(), serv: { insp: { piso: 1, m2: 1, prazo: '', hBase: 0, hM2: 0 }, pericia: { piso: 5000, m2: 0, prazo: '20 dias', hBase: 0, hM2: 0 } }, art: 77, parcelas: 5, desc: [[1, 0], [3, 0.1]], fatores: [{ id: 'f1', t: 'Prédio antigo', p: 0.1, g: '', x: '' }], taxas: structuredClone(TAXAS), taxaDe: 'maior', acima: 'dif', cai: 2 }; cfg.salvar(E);
    const arq = await criarPlanilha({ aba: 'Parâmetros', titulo: 'Tabela inventada', cols: [['Serviço', 30], ['Piso (R$)', 12, 'valor'], ['R$/m²', 12, 'valor'], ['Prazo', 20]], linhas: [['Inspeção predial', 900, 4, '10 dias úteis'], ['Vistoria de recebimento', 400, 2, '5 dias úteis'], ['', '', '', ''], ['Desconto à vista no PIX', 0.07, '', '']] }), dt = new DataTransfer(); dt.items.add(new File([arq], 'precos.xlsx'));
    await ir('#/gestao/precos/tabela', 500); const i = $('[data-imp]'); i.files = dt.files; i.dispatchEvent(new Event('change')); await ate(jan); const t = txj(); ve('a janela diz o que vem e o que fica', /2 serviços com preço/.test(t) && /continua como está: perícia/.test(t) && !/fator|faixa/.test(t), t); await clica(mb(/^Trazer$/), 400);
    const P = G.precos(cfg.ler()); ve('os preços da planilha entram', P.serv.insp.piso === 900 && P.serv.insp.m2 === 4 && P.serv.receb.piso === 400 && P.pix === 0.07, P); ve('o que ela não tem continua como estava', P.serv.pericia.piso === 5000 && P.art === 77 && P.parcelas === 5 && P.desc.length === 2 && P.fatores.length === 1 && P.taxaDe === 'maior' && P.acima === 'dif' && P.cai === 2 && JSON.stringify(P.taxas) === JSON.stringify(TAXAS), P); ve('a tela mostra o preço novo', $$('main input').some(x => /900/.test(x.value)));
  } catch (e) { Q.erros.push(`parou: ${String(e.stack).slice(0, 500)}`); } finally { $$('.modal').forEach(m => m.remove()); await ir('#/', 200); cfg.salvar(JSON.parse(antes)); }
  if (erros.length > n0) Q.erros.push(`erros na tela: ${erros.slice(n0).join(' · ')}`); return Q;
}
export { M, G, R, K, Pr, db, cfg };
