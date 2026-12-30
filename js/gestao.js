// Gestão da empresa: serviços (do primeiro contato ao recebimento), agenda, financeiro e preços.
// Aqui ficam as regras e as contas. As telas estão em telagestao.js e telaservico.js. Os valores são sempre os que a empresa informou neste aparelho.
import * as db from './db.js';
import { plural } from './analise.js';
import { pode, veValores } from './acesso.js';
import { nomeCli, nomeEd, vencimentos, cheio, simples } from './clientes.js';
import { avisosAssess, ehAssess } from './assessoria.js';
import { dataDeExcel } from './xlsx.js';
import { embutida, taxasVazias } from './cartao.js';
import { montar, pular } from './fixas.js';
import { avisosPrazo, prazos } from './intimacao.js';
import { faltasVisita } from './visitatecnica.js';

// ---------- dinheiro, datas ----------
export const r2 = n => Math.round((Number(n) || 0) * 100 + 1e-7) / 100;
// "1.250,50", "1250.5", "R$ 1.250" → número
export function num(s) {
  if (typeof s === 'number') return s; let t = String(s ?? '').replace(/[^\d,.-]/g, ''); if (!/\d/.test(t)) return 0;
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.'); else if (/^-?\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
  return Number(t) || 0;
}
const F2 = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), F0 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 }), F1 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });
export const val = n => F2.format(r2(n)), brl = n => `${n < 0 ? '−' : ''}R$\u00A0${F2.format(Math.abs(r2(n)))}`, brl0 = n => `${n < 0 ? '−' : ''}R$\u00A0${F0.format(Math.abs(n))}`, n1 = n => F1.format(n);
export const curto = (n, topo = n) => (n && Math.abs(topo) >= 1e4 ? `${F1.format(n / 1000)} mil` : F0.format(n));   // eixos de gráfico: todos os números na mesma unidade
export const soma = (l, f = x => x.valor) => r2(l.reduce((s, x) => s + (Number(f(x)) || 0), 0));
export const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const hojeISO = () => iso(new Date());
export const maisDias = (d, n) => { const x = new Date(`${d}T12:00`); x.setDate(x.getDate() + n); return iso(x); };
export const maisMeses = (d, n) => { const x = new Date(`${d}T12:00`), dia = x.getDate(); x.setDate(1); x.setMonth(x.getMonth() + n); x.setDate(Math.min(dia, new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate())); return iso(x); };
// feriados nacionais (Leis 662/1949, 6.802/1980 e 14.759/2023) e Sexta-feira Santa. Os da cidade e do estado não entram
const FIXOS = ['01-01', '04-21', '05-01', '09-07', '10-12', '11-02', '11-15', '11-20', '12-25'];
const pascoa = a => { const g = a % 19, c = Math.floor(a / 100), h = (c - Math.floor(c / 4) - Math.floor((8 * c + 13) / 25) + 19 * g + 15) % 30, i = h - Math.floor(h / 28) * (1 - Math.floor(29 / (h + 1)) * Math.floor((21 - g) / 11)), j = (a + Math.floor(a / 4) + i + 2 - c + Math.floor(c / 4)) % 7, l = i - j, m = 3 + Math.floor((l + 40) / 44); return `${a}-${String(m).padStart(2, '0')}-${String(l + 28 - 31 * Math.floor(m / 4)).padStart(2, '0')}`; };
export const feriado = d => FIXOS.includes(d.slice(5)) || d === maisDias(pascoa(+d.slice(0, 4)), -2);
export const maisUteis = (d, n) => { let x = d; for (let i = 0; i < n;) { x = maisDias(x, 1); if (new Date(`${x}T12:00`).getDay() % 6 && !feriado(x)) i++; } return x; };
export const entre = (a, b) => Math.round((new Date(`${b}T12:00`) - new Date(`${a}T12:00`)) / 864e5);
// d: uma data (2026-12-23) ou um instante gravado (com hora). O instante vira o dia daqui: depois das 21 h, em Brasília, o horário universal já está no dia seguinte
export const diaDe = d => (/T/.test(d || '') ? iso(new Date(d)) : (d || '').slice(0, 10));
export const dataBR = d => diaDe(d).split('-').reverse().join('/');
export const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
export const nomeMes = m => `${MESES[+m.slice(5, 7) - 1]} de ${m.slice(0, 4)}`;
export const mesMais = (m, n) => maisMeses(`${m}-01`, n).slice(0, 7);
// valor por extenso: 1250.5 → "mil duzentos e cinquenta reais e cinquenta centavos"
export function extenso(v) {
  const U = ['', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'quatorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove'], D = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'], C = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos'];
  const tres = n => (n === 100 ? 'cem' : [C[Math.floor(n / 100)], n % 100 < 20 ? U[n % 100] : [D[Math.floor((n % 100) / 10)], U[n % 10]].filter(Boolean).join(' e ')].filter(Boolean).join(' e '));
  const int = n => { const mi = Math.floor(n / 1e6), ml = Math.floor((n % 1e6) / 1000), c = n % 1000, p = [mi && `${tres(mi)} ${mi > 1 ? 'milhões' : 'milhão'}`, ml && (ml === 1 ? 'mil' : `${tres(ml)} mil`), c && tres(c)].filter(Boolean); return p.length < 2 ? p[0] || '' : `${p.slice(0, -1).join(' ')}${c && (c < 100 || c % 100 === 0) ? ' e ' : c ? ' ' : ' e '}${p.at(-1)}`; };
  const t = Math.round(Math.abs(v) * 100), r = Math.floor(t / 100), c = t % 100;
  return [r && `${int(r)}${r >= 1e6 && r % 1e6 === 0 ? ' de' : ''} ${r === 1 ? 'real' : 'reais'}`, c && `${tres(c)} ${c === 1 ? 'centavo' : 'centavos'}`].filter(Boolean).join(' e ') || 'zero real';
}

// ---------- tipos de serviço e etapas ----------
// c: nome curto; laudo: tipo de trabalho que o app abre para o serviço; docs: no parecer, o tipo de documento (mais de um: o app pergunta)
// ult: na planilha de preços, só vale para a linha que não é de nenhum outro serviço
export const SERVICOS = [
  { id: 'insp', t: 'Inspeção predial', c: 'Inspeção predial', laudo: 'inspecao', re: /inspe[cç][aã]o predial/i },
  { id: 'receb', t: 'Vistoria de recebimento de imóvel', c: 'Recebimento', laudo: 'recebimento', re: /recebimento/i },
  { id: 'areas', t: 'Vistoria de recebimento de áreas comuns', c: 'Áreas comuns', laudo: 'areas', base: 'receb', re: /[aá]reas comuns/i },
  { id: 'obra', t: 'Vistoria de recebimento de obra', c: 'Recebimento de obra', laudo: 'obra', base: 'receb', re: /recebimento de obra/i },
  { id: 'caut', t: 'Vistoria cautelar de vizinhança', c: 'Cautelar', laudo: 'cautelar', re: /cautelar/i },
  { id: 'invest', t: 'Investigação de manifestações patológicas', c: 'Investigação', laudo: 'patologia', re: /patol[oó]gic|investiga/i },
  { id: 'auto', t: 'Autovistoria predial', c: 'Autovistoria', laudo: 'inspecao', re: /autovistoria/i },
  { id: 'compra', t: 'Consultoria para compra de imóvel', c: 'Compra de imóvel', laudo: 'compra', re: /compra/i },
  { id: 'loc', t: 'Vistoria de locação', c: 'Locação', laudo: 'locacao', base: 'receb', re: /loca[cç][aã]o|aluguel/i },
  { id: 'parecer', t: 'Parecer técnico', c: 'Parecer', laudo: 'parecer', docs: ['par'], ult: true, re: /parecer/i },
  { id: 'const', t: 'Vistoria de constatação', c: 'Constatação', laudo: 'parecer', docs: ['con'], ult: true, re: /constata/i },
  { id: 'pericia', t: 'Perícia de engenharia', c: 'Perícia', laudo: 'parecer', docs: ['per'], re: /per[ií]cia/i },
  { id: 'assist', t: 'Assistência técnica judicial', c: 'Assistência judicial', laudo: 'parecer', docs: ['que', 'rel', 'ass'], re: /assist[eê]ncia/i },
  { id: 'assess', t: 'Assessoria condominial', c: 'Assessoria', mensal: true, docs: ['rel', 'par'], re: /assessoria/i },
  { id: 'visita', t: 'Visita técnica de levantamento', c: 'Visita de levantamento', vis: true, re: /visita t[eé]cnica/i },   // paga, antes da proposta do serviço: sem ART e sem orientação
  { id: 'orient', t: 'Visita técnica de orientação', c: 'Visita de orientação', vis: true, re: /visita.{0,20}orienta[cç]/i },   // orientação falada no local: com ART e sem documento escrito
  { id: 'outro', t: 'Outro serviço', c: 'Outro serviço' },
];
export const tipoServ = k => SERVICOS.find(s => s.id === k) || SERVICOS.at(-1);
export const ehVisita = k => !!tipoServ(k).vis;   // visita técnica contratada, de levantamento ou de orientação
const NA_PLANILHA = [...SERVICOS.filter(s => s.re && !s.base && !s.ult).reverse(), ...SERVICOS.filter(s => s.ult)];
// como o documento do serviço é chamado nos botões
export const nomeDoc = k => { const t = tipoServ(k); return !t.docs ? (t.laudo ? 'laudo' : 'documento') : t.docs.length > 1 ? 'documento' : t.docs[0] === 'par' ? 'parecer' : 'laudo'; };
// serviço que sempre tem vistoria. Parecer e assistência técnica podem ser só de documentos
export const comVistoria = k => { const m = tipoServ(k).laudo; return !!m && (m !== 'parecer' || ['const', 'pericia'].includes(k)); };
export const ETAPAS = [['contato', 'Contato', 'pedido recebido, sem proposta'], ['proposta', 'Proposta', 'enviada, esperando resposta'], ['fechado', 'Fechado', 'aceito, falta a vistoria'], ['execucao', 'Em execução', 'vistoria ou laudo em andamento'], ['entregue', 'Entregue', 'falta receber ou encerrar'], ['fim', 'Concluído', 'entregue e pago']];
export const nomeEtapa = k => (k === 'perdido' ? 'Não fechou' : (ETAPAS.find(e => e[0] === k) || ETAPAS[0])[1]);
export const aberto = s => !['fim', 'perdido'].includes(s.etapa);
export const MOTIVOS = ['Preço', 'Prazo', 'Fechou com outro', 'Desistiu do serviço', 'Sem resposta', 'Fora do nosso escopo', 'Outro'];
export const descCartao = n => `Cartão em ${plural(n, 'vez', 'vezes')}`;
export const COND_PAG = [['avista', 'À vista no PIX'], ['duas', 'PIX: 50% na contratação e 50% na conclusão'], ['cartao', 'Cartão de crédito'], ['parc', 'Em parcelas mensais'], ['entrega', 'Tudo na entrega'], ['depois', 'Combinar depois']];
// a empresa não emite boleto: no recebimento, ele só aparece se o lançamento antigo já foi marcado assim. Para pagar uma conta, é uma forma comum
const FORMAS = { rec: ['PIX', 'Cartão', 'Transferência', 'Dinheiro'], desp: ['PIX', 'Boleto', 'Cartão', 'Débito automático', 'Transferência', 'Dinheiro'] };
export const formas = (atual, tipo = 'rec') => [...FORMAS[tipo], ...(atual && !FORMAS[tipo].includes(atual) ? [atual] : [])];
export const CATS = { rec: ['Serviços', 'Reembolso', 'Outras receitas'], desp: ['ART e taxas', 'Taxa do cartão', 'Deslocamento', 'Alimentação', 'Ensaios e terceiros', 'Equipamentos', 'Ferramentas', 'EPIs e uniformes', 'Calibração', 'Programas e assinaturas', 'Cursos e normas', 'Marketing', 'Brindes para clientes', 'Contador', 'Impostos', 'Pró-labore', 'Salários e encargos', 'Aluguel, internet e telefone', 'Banco e seguros', 'Escritório e impressão', 'Outras despesas'] };
export const INVESTIMENTOS = ['Equipamentos', 'Ferramentas', 'EPIs e uniformes', 'Marketing', 'Brindes para clientes', 'Programas e assinaturas', 'Cursos e normas'];
export const CALIBRA_AVISO = 60;   // dias antes do fim da validade em que o app pede para programar a nova calibração
export const TAREFAS = ['Ligar ou escrever', 'Reunião', 'Visita', 'Enviar proposta', 'Pedir documentos', 'Escrever o laudo', 'Entregar', 'Apresentar o laudo', 'Cobrar', 'Outra'];

// reunião com o cliente: tem hora e diz como vai ser (meet, pres ou tel). A de apresentar o laudo, anotada antes de existir esse campo, conta como presencial
export const ehReuniao = a => ['Reunião', 'Apresentar o laudo'].includes(a?.tipo), meioDe = a => (ehReuniao(a) ? a.meio || (a.tipo === 'Reunião' ? 'meet' : 'pres') : '');

export const servicoNovo = (x = {}) => ({ id: db.uid(), criadoEm: new Date().toISOString(), clienteId: '', edId: '', tipo: 'insp', titulo: '', etapa: 'contato', numero: '', rev: 0, propEm: '', validade: '', valor: 0, prazo: '', prop: null, calc: null, vistoria: '', hora: '', entrega: '', entregueEm: '', fechadoEm: '', fimEm: '', perdidoEm: '', motivo: '', cond: '', horasEst: 0, horas: [], resp: '', origem: '', obs: '', hist: [{ em: hojeISO(), e: 'contato' }], ...x });
// quem já fez serviço com a empresa e volta: a origem sugerida é "Cliente antigo", e não a do primeiro contato
export const origemDe = (D, c, fora = '') => (c && D.servicos.some(s => s.clienteId === c.id && s.id !== fora && (s.fechadoEm || ['fechado', 'execucao', 'entregue', 'fim'].includes(s.etapa))) ? 'Cliente antigo' : c?.origem || '');
export const lancNovo = (x = {}) => ({ id: db.uid(), tipo: 'rec', servicoId: '', clienteId: '', desc: '', cat: '', valor: 0, venc: hojeISO(), pago: '', forma: '', obs: '', ...x });
export const tarefaNova = (x = {}) => ({ id: db.uid(), tipo: 'Outra', titulo: '', data: hojeISO(), hora: '', feitoEm: '', servicoId: '', clienteId: '', quem: '', obs: '', ...x });

export const nomeServ = (s, cs) => { const c = cs?.find(x => x.id === s.clienteId), e = c?.edifs?.find(x => x.id === s.edId); return cheio(s.titulo) ? s.titulo : [tipoServ(s.tipo).t, e ? nomeEd(e) : ''].filter(Boolean).join(' · '); };
export function mudarEtapa(s, e, em = hojeISO()) {
  if (s.etapa === e) return s; const k = { fechado: 'fechadoEm', entregue: 'entregueEm', fim: 'fimEm', perdido: 'perdidoEm' }[e];
  s.etapa = e; if (k) s[k] ||= em; if (e !== 'perdido') { s.perdidoEm = ''; s.motivo = ''; }
  if (e === 'proposta') s.propEm ||= em; (s.hist ||= []).push({ em, e }); return s;
}
// próximo número NNN-AAAA (ou NNN/AAAA), a partir do maior já usado no ano
export function proximoNumero(usados, ano = new Date().getFullYear(), sep = '-') {
  const m = Math.max(0, ...usados.map(n => String(n || '').match(/^\s*(\d{1,4})\s*[-/_.]\s*(\d{4})/)).filter(x => x && +x[2] === ano).map(x => +x[1]));
  return `${String(m + 1).padStart(3, '0')}${sep}${ano}`;
}

// ---------- recebimentos ----------
export function parcelas(valor, cond, x = {}) {
  const h = x.hoje || hojeISO(), fim = x.entrega || maisDias(h, 30), n = Math.max(1, Math.min(36, Number(x.n) || 1));
  if (!valor || cond === 'depois' || !cond) return [];
  if (cond === 'avista') return [{ desc: 'Pagamento à vista', valor: r2(valor), venc: h }];
  if (cond === 'cartao') return [{ desc: descCartao(n), valor: r2(valor), venc: h, forma: 'Cartão', parc: n, ...(x.meio ? { meio: x.meio } : {}) }];   // as parcelas são do cliente com o cartão: para a empresa é um recebimento só
  if (cond === 'entrega') return [{ desc: 'Pagamento na entrega', valor: r2(valor), venc: fim, naEntrega: true }];
  if (cond === 'duas') { const meio = !(x.ent > 0 && x.ent < valor), a = r2(meio ? valor / 2 : x.ent), pc = meio ? ' (50%)' : ''; return [{ desc: `${x.visita ? 'Reserva da data' : 'Entrada'}${pc}`, valor: a, venc: h }, { desc: `${x.visita ? 'No dia da visita' : 'Na conclusão'}${pc}`, valor: r2(valor - a), venc: fim, naEntrega: true }]; }
  const p = Math.floor(valor * 100 / n) / 100; return Array.from({ length: n }, (_, i) => ({ desc: `Parcela ${i + 1} de ${n}`, valor: i ? p : r2(valor - p * (n - 1)), venc: maisMeses(h, i) }));   // os centavos que sobram ficam na primeira
}
export const arredonda = (v, ar) => r2(Math.ceil(v / (ar || 0.01) - 1e-9) * (ar || 0.01));   // sempre para cima
// arquivos guardados que são só deste serviço: a prova do aceite e a foto da capa da proposta
export const arquivosDoServico = s => [...new Set([s.aceite?.arq?.id, s.propAssinada?.id, s.propExt?.id, s.prop?.capa, s.enviado?.capa, ...(s.reg?.fotos || []).map(f => f.id)].filter(Boolean))];
export const estado = (l, h = hojeISO()) => (l.pago || l.semData ? 'pago' : l.venc && l.venc < h ? 'atraso' : 'aberto');
export const horasDe = s => (s.horas || []).reduce((n, x) => n + (Number(x.h) || 0), 0);
export function resumoServ(s, lancs, imposto = 0) {
  const l = lancs.filter(x => x.servicoId === s.id), R = l.filter(x => x.tipo === 'rec'), D = l.filter(x => x.tipo === 'desp'), rec = soma(R.filter(x => x.pago)), total = soma(R), custos = soma(D), h = horasDe(s), base = Math.max(s.valor || 0, total), liq = r2(base * (1 - imposto) - custos);
  // no contrato mensal em andamento, o valor por hora conta só o que já entrou: as horas dos próximos meses ainda não foram gastas
  const ganho = tipoServ(s.tipo).mensal && !['entregue', 'fim'].includes(s.etapa) ? r2(rec * (1 - imposto) - custos) : liq;
  return { l, R, D, rec, total, base, falta: r2(total - rec), semLanc: r2(Math.max(0, (s.valor || 0) - total)), custos, liq, h, hora: h ? r2(ganho / h) : 0 };
}

// ---------- financeiro ----------
export function doMes(lancs, mes, h = hojeISO()) {
  const no = d => (d || '').slice(0, 7) === mes, l = lancs.filter(x => (x.pago ? no(x.pago) : !x.semData && no(x.venc))), q = (t, p) => soma(l.filter(x => x.tipo === t && !!x.pago === p));
  const velhos = mes === h.slice(0, 7) ? lancs.filter(x => !x.pago && !x.semData && x.venc && x.venc < `${mes}-01`) : [];
  const o = { l, velhos, recebido: q('rec', true), aReceber: q('rec', false), pago: q('desp', true), aPagar: q('desp', false) }; o.saldo = r2(o.recebido - o.pago); o.previsto = r2(o.recebido + o.aReceber - o.pago - o.aPagar);
  // o que ficou de outros meses é contado à parte: some no previsto do mês, mas ainda vai entrar ou sair
  o.velhoRec = soma(velhos.filter(x => x.tipo === 'rec')); o.velhoDesp = soma(velhos.filter(x => x.tipo === 'desp')); o.comVelhos = r2(o.previsto + o.velhoRec - o.velhoDesp); return o;
}
// taxa do cartão: vira uma despesa ligada ao recebimento, com o código "tx-" e o código dele. O caixa mostra o que entrou de verdade
export const idTaxa = l => `tx-${l.id}`;
const despesaDaTaxa = l => (l.tipo === 'rec' && l.pago && l.forma === 'Cartão' && l.txv > 0 ? { tipo: 'desp', cat: 'Taxa do cartão', desc: `Taxa do cartão: ${l.desc || 'recebimento'}`, valor: r2(l.txv), venc: l.pago, pago: l.pago, pgEm: l.pgEm, forma: 'Cartão', servicoId: l.servicoId, clienteId: l.clienteId, doRec: l.id } : null);
// antes de gravar: a despesa montada de uma conta fixa vira registro, e o pagamento guarda a hora em que foi anotado, para o saldo (caixa.js)
export const pronto = l => { delete l.virt; if (l.pago) l.pgEm ??= new Date().toISOString(); else delete l.pgEm; return l; };
export async function gravarLanc(l) {
  await db.gravar('lancamentos', pronto(l)); if (l.tipo !== 'rec') return l; const t = despesaDaTaxa(l), ja = await db.ler('lancamentos', idTaxa(l));
  if (t) await db.gravar('lancamentos', { ...(ja || lancNovo({ id: idTaxa(l) })), ...t }); else if (ja) await db.excluir('lancamentos', ja.id); return l;
}
// a despesa de uma conta fixa, excluída em um mês, deixa uma marca: sem ela, voltaria na próxima leitura
// o valor de compra do equipamento vira um investimento: muda junto com o equipamento e sai quando o valor é apagado
export async function investimentoDoEq(e) {
  const id = `eq-${e.id}`, ja = await db.ler('lancamentos', id);
  if (!(e.valor > 0)) { if (ja) await db.excluir('lancamentos', id); return; }
  await gravarLanc({ ...(ja || lancNovo({ id, tipo: 'desp' })), tipo: 'desp', cat: 'Equipamentos', desc: [e.nome, e.modelo].filter(cheio).join(' ') || 'Equipamento', valor: e.valor, venc: e.compra || ja?.venc || hojeISO(), pago: e.compra || '', semData: !e.compra, obs: e.cond === 'semi' ? 'comprado seminovo' : e.cond === 'novo' ? 'comprado novo' : '' });
}
export async function excluirLanc(l) { if (l.fixa) await pular(l); else await db.excluir('lancamentos', l.id); if (l.prova) await db.excluirFoto(l.prova.id); if (l.tipo === 'rec' && await db.ler('lancamentos', idTaxa(l))) await db.excluir('lancamentos', idTaxa(l)); }
// recebeu só uma parte: o lançamento fica com o valor que entrou, e o que falta vira outro, em aberto
export function restante(l, recebido, venc) { const v = r2(l.valor - recebido); if (!(v > 0)) return null; const { pago, pgEm, forma, parc, meio, band, taxa, txv, liq, passou, nfNum, nfData, cobr, serie, prova, ...o } = l; return lancNovo({ ...o, id: db.uid(), valor: v, venc, desc: /^Restante: /.test(l.desc) ? l.desc : `Restante: ${l.desc || 'recebimento'}`, ...(l.nf === 'ok' ? { nf: 'emitir' } : {}) }); }
export function serie(lancs, ate, n = 6) { return Array.from({ length: n }, (_, i) => mesMais(ate, i - n + 1)).map(m => { const l = lancs.filter(x => (x.pago || '').slice(0, 7) === m); return { m, rec: soma(l.filter(x => x.tipo === 'rec')), desp: soma(l.filter(x => x.tipo === 'desp')) }; }); }
// soma por grupo, do maior para o menor
export function porGrupo(l, f) { const m = new Map(); l.forEach(x => { const k = f(x) || 'Sem categoria'; m.set(k, r2((m.get(k) || 0) + x.valor)); }); return [...m].sort((a, b) => b[1] - a[1]); }
export function conversao(servs, h = hojeISO()) { const de = maisMeses(h, -12), l = servs.filter(s => s.numero || s.propEm || s.fechadoEm || s.perdidoEm), sim = l.filter(s => s.fechadoEm && s.fechadoEm >= de).length, nao = l.filter(s => !s.fechadoEm && s.perdidoEm && s.perdidoEm >= de).length; return { sim, nao, pct: sim + nao ? Math.round((100 * sim) / (sim + nao)) : null }; }

// ---------- o que fazer agora ----------
// D: { clientes, servicos, lancamentos, atividades, vistorias, E }. Cada aviso: { k tipo, g assunto, u urgência (0 vem primeiro), t título, s detalhe, h link, d data, n dias (negativo = atrasado),
// sid serviço, cid cliente, lid lançamento, id tarefa, a o que fazer }. Um assunto aparece uma vez só: receber e emitir a nota do mesmo pagamento é uma linha
export const ASSUNTOS = [['pedido', 'Pedidos para responder'], ['agenda', 'Compromissos'], ['prazo', 'Prazos e entregas'], ['dinheiro', 'Dinheiro'], ['proposta', 'Propostas'], ['tarefa', 'Tarefas'], ['acomp', 'Para acompanhar']];
export const ESPERA_COBR = 3;   // dias em que um pagamento já cobrado sai da lista, à espera da resposta
export function avisos(D, h = hojeISO()) {
  const out = [], n = d => entre(h, d), cli = id => D.clientes.find(c => c.id === id), por = (g, u, k, t, s, link, d, x = {}) => out.push({ k, g, u, t, s, h: link, d, n: d ? n(d) : 0, ...x });
  for (const a of D.atividades) if (!a.feitoEm && a.data && n(a.data) <= 7) { const comHora = a.hora || a.tipo === 'Visita', dia = n(a.data); por(comHora && dia >= 0 ? 'agenda' : 'tarefa', dia === 0 && comHora ? 1 : dia <= 0 ? 3 : 6, 'tarefa', a.titulo || a.tipo, [a.hora, a.meio && { meet: 'por vídeo', tel: 'por telefone' }[meioDe(a)], a.clienteId && cli(a.clienteId) && nomeCli(cli(a.clienteId))].filter(Boolean).join(' · '), a.servicoId ? `#/s/${a.servicoId}/tarefas` : '#/gestao/agenda', a.data, { id: a.id, sid: a.servicoId || '', cid: a.clienteId || '', a: 'tarefa', tt: a.tipo, meio: a.meio ? meioDe(a) : '' }); }
  const pr = pode('precos'), fin = pode('financeiro');   // conta online: cada aviso vai para quem cuida daquilo
  if (fin) for (const l of D.lancamentos) {
    const rec = l.tipo === 'rec', nf = rec && l.nf === 'emitir', c = cli(l.clienteId), s = D.servicos.find(x => x.id === l.servicoId), x = { lid: l.id, sid: l.servicoId || '', cid: l.clienteId || '' }, aba = l.servicoId ? `#/s/${l.servicoId}${rec ? '/valores' : ''}` : `#/gestao/financeiro/${(l.pago || l.venc || '').slice(0, 7)}`, sub = (...m) => [c && nomeCli(c), l.desc, ...m].filter(cheio).join(' · ');
    if (l.pago) { if (nf) por('dinheiro', 5, 'nota', `Emitir a nota de ${brl(l.valor)}`, sub(`recebido em ${dataBR(l.pago).slice(0, 5)}`), aba, l.pago, { ...x, a: 'nota' }); continue; }
    if (l.semData || !l.venc || l.auto || s?.etapa === 'perdido') continue; const dia = n(l.venc), cb = l.cobr?.at(-1);   // débito automático não pede ação
    if (rec && cb && entre(cb, h) < ESPERA_COBR) continue;   // cobrado há pouco: volta à lista se o pagamento não cair
    if (dia <= (rec ? 3 : 7)) por('dinheiro', dia < 0 || (!rec && !dia) ? 3 : 6, rec ? 'receber' : 'pagar', `${rec ? 'Receber' : 'Pagar'} ${brl(l.valor)}`, sub(cb && `cobrado em ${dataBR(cb).slice(0, 5)}`, nf && 'nota a emitir'), aba, l.venc, { ...x, a: rec ? 'receber' : 'pagar' });
    else if (nf && dia <= 7) por('dinheiro', 6, 'nota', `Emitir a nota de ${brl(l.valor)}`, sub(`vence em ${dataBR(l.venc).slice(0, 5)}`), aba, l.venc, { ...x, a: 'nota' });
  }
  for (const s of D.servicos) {
    const c = cli(s.clienteId), quem = [c && nomeCli(c), tipoServ(s.tipo).t].filter(Boolean).join(' · '), lk = `#/s/${s.id}`, temT = D.atividades.some(a => a.servicoId === s.id && !a.feitoEm && a.data), vs = docsDe(D, s.id), emit = vs.length && vs.every(v => v.emitidoEm), x = { sid: s.id, cid: s.clienteId };
    const des = e => [...(s.hist || [])].reverse().find(y => y.e === e)?.em || diaDe(s.criadoEm || h), vis = ehVisita(s.tipo), maiu = t => t.replace(/^./, y => y.toUpperCase());
    if (s.etapa === 'contato' && !temT) { const pronta = pr && cheio(s.numero) && s.valor > 0; por('pedido', 0, 'contato', pronta ? `Enviar a proposta ${s.numero}` : entre(des('contato'), h) ? 'Responder ao pedido' : 'Pedido novo: responder', quem, pronta ? `${lk}/proposta` : lk, des('contato'), { ...x, a: pronta ? 'enviar' : 'pedido' }); }
    if (pr && s.etapa === 'proposta' && s.rev && !s.propEm) por('proposta', 3, 'proposta', `Enviar a revisão ${String(s.rev).padStart(2, '0')} da proposta${s.numero ? ` ${s.numero}` : ''}`, quem, `${lk}/proposta`, s.revEm || des('proposta'), { ...x, a: 'enviar' });
    else if (pr && s.etapa === 'proposta' && !temT) { const em = s.propEm || des('proposta'); if (s.validade && n(s.validade) <= 3) por('proposta', 4, 'proposta', n(s.validade) < 0 ? 'Proposta vencida: renovar ou encerrar' : 'Proposta perto de vencer', quem, lk, s.validade, { ...x, a: 'proposta' }); else if (entre(em, h) >= 5) por('proposta', 4, 'proposta', `Retomar a proposta${s.numero ? ` ${s.numero}` : ''}`, `${quem} · enviada há ${plural(entre(em, h), 'dia', 'dias')}`, lk, maisDias(em, 5), { ...x, a: 'proposta' }); }
    if (s.etapa === 'fechado' && !s.vistoria && !ehAssess(s)) por('prazo', 2, 'vistoria', vis ? 'Marcar a visita' : comVistoria(s.tipo) ? 'Marcar a vistoria' : tipoServ(s.tipo).laudo ? 'Marcar a vistoria ou começar o documento' : 'Marcar a visita ou começar', quem, lk, des('fechado'), { ...x, a: 'marcar' });
    if (['fechado', 'execucao'].includes(s.etapa) && s.vistoria && n(s.vistoria) >= 0 && n(s.vistoria) <= 7) por('agenda', n(s.vistoria) ? 5 : 1, 'vistoria', `${vis ? 'Visita' : 'Vistoria'}${s.hora ? ` às ${s.hora}` : ''}`, quem, vs.length ? `#/v/${vs[0].id}` : lk, s.vistoria, { ...x, a: 'vistoria' });
    else if (s.etapa === 'fechado' && s.vistoria && n(s.vistoria) < 0 && !vs.length && !ehAssess(s)) por('prazo', 2, 'vistoria', vis ? `Visita de ${dataBR(s.vistoria).slice(0, 5)}: registrar ou mudar a data` : `Vistoria de ${dataBR(s.vistoria).slice(0, 5)}: começar o ${nomeDoc(s.tipo)} ou mudar a data`, quem, lk, s.vistoria, { ...x, a: vis ? 'visitou' : 'passou' });
    // o contrato mensal não termina na entrega de um documento
    const mud = vs.find(v => v.mudou);
    if (s.etapa === 'execucao' && emit && !ehAssess(s)) por('prazo', 2, 'entrega', mud ? `${maiu(nomeDoc(s.tipo))} mudou depois do PDF: gerar outro` : `${maiu(nomeDoc(s.tipo))} pronto: registrar a entrega`, quem, mud ? `#/v/${mud.id}/pend` : lk, vs.map(v => v.emitidoEm).sort().at(-1), { ...x, a: mud ? 'mudou' : 'entregar' });
    else if (['fechado', 'execucao'].includes(s.etapa) && s.entrega && n(s.entrega) <= 7) por('prazo', n(s.entrega) < 0 ? 2 : n(s.entrega) < 2 ? 3 : 5, 'entrega', tipoServ(s.tipo).mensal ? 'Prazo do serviço' : `Prazo de entrega do ${nomeDoc(s.tipo)}`, quem, lk, s.entrega, { ...x, a: 'prazo' });
    if (fin && s.etapa === 'entregue') { const r = resumoServ(s, D.lancamentos); if (!s.valor && !r.R.length) por('dinheiro', 5, 'receber', 'Informar o valor do serviço entregue', quem, `${lk}/valores`, s.entregueEm || h, { ...x, a: 'valor' }); else if (!r.falta && !r.semLanc) por('acomp', 7, 'concluir', 'Tudo pago: concluir o serviço', quem, lk, s.entregueEm || h, { ...x, a: 'concluir' }); else if (r.semLanc) por('dinheiro', 3, 'receber', `Lançar o recebimento de ${brl(r.semLanc)}`, quem, `${lk}/valores`, s.entregueEm || h, { ...x, a: 'lancar' }); }
  }
  for (const a of avisosAssess(D, h)) out.push({ ...a, a: 'abrir', g: a.k === 'vistoria' && a.n >= 0 && / às |^Visita/.test(a.t) ? 'agenda' : a.k === 'renovar' ? 'acomp' : 'prazo', u: a.k === 'renovar' ? 8 : a.n < 0 ? 2 : a.n === 0 ? (a.k === 'vistoria' ? 1 : 3) : 5 });
  for (const c of D.clientes) if (!c.arquivado) for (const a of vencimentos(c, D.vistorias.filter(v => v.clienteId === c.id), h, 30)) {
    if (a.tipo === 'insp' && D.servicos.some(s => s.edId === a.ed.id && aberto(s) && ['insp', 'auto'].includes(s.tipo))) continue;   // a renovação já está em andamento
    if (a.tipo === 'loc') {   // a saída pode ter sido contratada pela outra parte: vale em todos os trabalhos
      if (!D.vistorias.some(x => x.loc?.ent?.id === a.vid) && !D.servicos.some(s => s.tipo === 'loc' && aberto(s) && (a.ed.id ? s.edId === a.ed.id : s.clienteId === c.id))) por('acomp', 8, 'renovar', 'Combinar a vistoria de saída', `${nomeCli(c)} · ${nomeEd(a.ed)}`, `#/v/${a.vid}`, a.data, { cid: c.id, eid: a.ed.id || '', vid: a.vid, a: 'renovar', tp: 'loc', nota: 'O contrato de locação termina nesta data.' });
      continue;
    }
    const insp = a.tipo === 'insp'; por('acomp', insp ? 8 : 9, insp ? 'renovar' : 'doc', insp ? a.t.replace('Próxima', 'Oferecer nova') : `${a.t}: ${a.dias < 0 ? 'vencido' : 'vence logo'}`, `${nomeCli(c)}${c.edifs.length > 1 ? ` · ${nomeEd(a.ed)}` : ''}`, insp ? `#/c/${c.id}/imoveis/${a.ed.id}` : `#/c/${c.id}/docs/${a.ed.id}`, a.data, { cid: c.id, eid: a.ed.id, a: insp ? 'renovar' : 'abrir' });
  }
  out.push(...avisosPrazo(D, h));   // os do processo e o da notificação da Prefeitura
  for (const e of D.E?.equipamentos || []) if (e.calVal && n(e.calVal) <= CALIBRA_AVISO) por('acomp', n(e.calVal) < 0 ? 3 : 8, 'equip', n(e.calVal) < 0 ? 'Calibração vencida: programar nova' : 'Programar nova calibração', [e.nome, e.modelo, `validade ${dataBR(e.calVal)}`].filter(cheio).join(' · '), '#/empresa/equipamentos', e.calVal, { a: 'abrir' });
  return out.sort((a, b) => a.u - b.u || a.d.localeCompare(b.d));
}

// ---------- antes de concluir ----------
// os documentos de um serviço: os deste aparelho e, com a conta online, a ficha dos que estão nos outros (D.fora)
export const docsDe = (D, id) => [...D.vistorias, ...(D.fora || [])].filter(v => v.servicoId === id);
// o que ainda está pendente em um serviço. Cada item: { t o que falta, h link para resolver, ac ação da ficha do serviço }
export function faltas(s, D) {
  const out = [], por = (t, h, ac = '') => out.push({ t, h, ac }), lk = `#/s/${s.id}`, sv = tipoServ(s.tipo), vs = docsDe(D, s.id), r = resumoServ(s, D.lancamentos), doc = nomeDoc(s.tipo), Doc = doc.replace(/^./, x => x.toUpperCase());
  if (sv.laudo && !vs.length) por(`Nenhum ${doc} foi feito por este serviço`, lk, 'laudo');
  for (const v of vs) {
    const nome = vs.length > 1 ? `${Doc} ${v.numero && !/^0+\//.test(v.numero) ? v.numero : v.revisao || ''}`.trim() : Doc;
    if (!v.emitidoEm) por(`${nome} sem emitir`, `#/v/${v.id}/pend`); else if (v.mudou) por(`${nome} mudou depois do PDF`, `#/v/${v.id}/pend`);
    if (v.numero !== undefined && !/[1-9]/.test(String(v.numero).split('/')[0])) por(`${nome} sem número`, `#/v/${v.id}/dados/numero`);
    if (v.opcionais?.art && !cheio(v.responsavel?.art)) por(`${nome} sem o número da ART`, `#/v/${v.id}/art`);
  }
  if (!sv.mensal && !['entregue', 'fim'].includes(s.etapa) && !s.entregueEm) por(sv.vis ? 'Visita sem registro' : 'Entrega sem registro', sv.vis ? `${lk}/visita` : lk, sv.vis ? '' : 'entrega');
  if (sv.vis && (s.entregueEm || ['entregue', 'fim'].includes(s.etapa))) for (const t of faltasVisita(s)) por(t, `${lk}/visita`);
  if (veValores()) { if (r.falta > 0) por(`Falta receber ${brl(r.falta)}`, `${lk}/valores`); if (r.semLanc > 0) por(`${brl(r.semLanc)} sem lançar em Valores`, `${lk}/valores`); if (!s.valor && !r.R.length) por('Sem valor informado', `${lk}/valores`);
  const nf = r.R.filter(l => l.nf === 'emitir').length; if (nf) por(plural(nf, 'nota fiscal por emitir', 'notas fiscais por emitir'), `${lk}/valores`); }
  for (const x of prazos(D, s)) if (!x.ok && x.tipo !== 'dil' && !x.vid) por(`Prazo em aberto: ${x.t.replace(/^./, y => y.toLowerCase())}`, x.h);
  const t = D.atividades.filter(a => a.servicoId === s.id && !a.feitoEm); if (t.length) por(`${plural(t.length, 'tarefa em aberto', 'tarefas em aberto')}: ${t.slice(0, 2).map(a => a.titulo || a.tipo).join(', ')}${t.length > 2 ? '…' : ''}`, `${lk}/tarefas`);
  return out;
}
// a gaveta de lançamentos também guarda as contas fixas, o saldo e os meses fechados: montar() separa tudo (fixas.js)
export async function lerTudo(E) { const l = await Promise.all([...db.CADASTROS.map(g => db.listar(g)), db.listarVistorias()]), o = Object.fromEntries(db.CADASTROS.map((g, i) => [g, l[i]])); return { ...o, ...montar(o.lancamentos), vistorias: l.at(-1), E }; }

// ---------- agenda do celular (.ics) ----------
// lembretes: um dia e uma hora antes. No que não tem hora: às 9 h da véspera e às 9 h do dia
const alarmes = x => (x.hora ? ['-P1D', '-PT1H'] : ['-PT15H', 'PT9H']);
export function ics(evs, agora = new Date()) {
  const e = s => String(s || '').replace(/([\\;,])/g, '\\$1').replace(/\r?\n/g, '\\n'), dobra = l => { const b = []; let a = '', t = 0; for (const c of l) { const n = new TextEncoder().encode(c).length; if (t + n > 73) { b.push(a); a = ' '; t = 1; } a += c; t += n; } b.push(a); return b.join('\r\n'); }, c = d => d.replace(/-/g, '');
  const st = `${agora.toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`, mais = (hh, m) => { const [a, b] = hh.split(':').map(Number), t = Math.min(23 * 60 + 59, a * 60 + b + m); return `${String(Math.floor(t / 60)).padStart(2, '0')}${String(t % 60).padStart(2, '0')}00`; };
  return new Blob([['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//FMM Engenharia//PT-BR', 'CALSCALE:GREGORIAN', ...evs.flatMap(x => ['BEGIN:VEVENT', `UID:${x.id}@fmm-vistorias`, `DTSTAMP:${st}`, ...(x.hora ? [`DTSTART:${c(x.data)}T${x.hora.replace(':', '')}00`, `DTEND:${c(x.data)}T${mais(x.hora, x.min || 60)}`] : [`DTSTART;VALUE=DATE:${c(x.data)}`, `DTEND;VALUE=DATE:${c(maisDias(x.data, 1))}`]), dobra(`SUMMARY:${e(x.t)}`), ...(x.local ? [dobra(`LOCATION:${e(x.local)}`)] : []), ...(x.obs ? [dobra(`DESCRIPTION:${e(x.obs)}`)] : []), ...alarmes(x).flatMap(t => ['BEGIN:VALARM', 'ACTION:DISPLAY', dobra(`DESCRIPTION:${e(x.t)}`), `TRIGGER:${t}`, 'END:VALARM']), 'END:VEVENT']), 'END:VCALENDAR', ''].join('\r\n')], { type: 'text/calendar' });
}

// ---------- preços ----------
// A tabela é da empresa e fica só no aparelho. Sem ela, a calculadora pede os valores.
// cartão: taxas (as da operadora, digitadas pela empresa), taxaNoPreco (a taxa das parcelas sem juros entra no preço), taxaDe (de qual tabela), acima ('cheia' ou 'dif': o que o cliente paga além disso), cai (dias úteis até o dinheiro entrar)
export const precosVazios = () => ({ serv: {}, art: 0, impr: 0, km: 0, alim: 0, hora: 0, desc: [[1, 0]], pix: 0, parcelas: 1, validade: 30, arred: 10, custoHora: 0, fator: 1, repet: 1, imposto: 0, minHora: 0, fatores: [], em: '', taxas: taxasVazias(), taxaNoPreco: true, taxaDe: 'maq', acima: 'cheia', cai: 1 });
export const precos = E => ({ ...precosVazios(), ...(E.precos || {}), taxas: { ...taxasVazias(), ...(E.precos?.taxas || {}) } });
export const precoDe = (P, tipo) => P.serv[tipo] || P.serv[tipoServ(tipo).base] || null;
export const temPreco = (P, tipo) => { const t = precoDe(P, tipo); return !!t && (t.piso > 0 || t.m2 > 0); };
// x: { tipo, area, un, horas (avulsas), km, dias, pessoas, outros, fat: [ids] }
export function calcular(P, x) {
  const t = precoDe(P, x.tipo) || { piso: 0, m2: 0, hBase: 0, hM2: 0 }, un = Math.max(1, Math.round(num(x.un)) || 1), area = num(x.area), hs = num(x.horas), fator = P.fator || 1;
  const base = (t.piso + area * t.m2) * fator, compl = P.fatores.filter(f => x.fat?.includes(f.id)).reduce((s, f) => s + f.p, 0), porUn = base * (1 + compl) + hs * P.hora;
  const custos = (P.art + P.impr) * un + num(x.km) * P.km + num(x.dias) * num(x.pessoas) * P.alim + num(x.outros), desc = [...P.desc].sort((a, b) => a[0] - b[0]).filter(d => un >= d[0]).at(-1)?.[1] || 0;
  // a taxa do cartão das parcelas sem juros entra no preço junto com o imposto: os dois são uma parte do valor cobrado
  const tx = x.semCartao || tipoServ(x.tipo).mensal ? 0 : embutida(P), bruto = (porUn * un * (1 - desc) + custos) / (1 - (P.imposto || 0) - tx), preco = arredonda(bruto, P.arred), imp = preco * (P.imposto || 0);
  const h = ((t.hBase || 0) + area * (t.hM2 || 0)) * (1 + compl) * (1 + (un - 1) * P.repet) + hs * un, custoTotal = h * P.custoHora + custos + imp + preco * tx, porHora = h ? (preco * (1 - tx) - imp - custos) / h : 0;
  return { tx, taxaCartao: r2(preco * tx), base: r2(base), compl, porUn: r2(porUn), custos: r2(custos), desc, impostos: r2(imp), preco, un: r2(preco / un), pix: r2(preco * (1 - P.pix)), duas: r2(preco / 2), cartao: r2(preco / Math.max(1, P.parcelas)), horas: Math.round(h * 10) / 10, custoTotal: r2(custoTotal), porHora: r2(porHora), margem: custoTotal ? (preco - custoTotal) / custoTotal : null, ok: !P.minHora || !h || porHora >= P.minHora, prazo: t.prazo || '' };
}

// ---------- trazer de planilhas ----------
const norm = s => simples(s), achar = (abas, re) => [...abas].find(([n]) => re.test(norm(n)))?.[1];
const cab = (L, ...ts) => { const i = L.findIndex(l => ts.every(t => l.some(c => typeof c === 'string' && t.test(norm(c))))); return i < 0 ? null : { i, col: re => L[i].findIndex(c => typeof c === 'string' && re.test(norm(c))) }; };
// planilha de precificação: tabelas de tarifas, horas, descontos, custos e fatores de complexidade
export function precosDaPlanilha(abas) {
  const A = achar(abas, /^parametros/), C = achar(abas, /^complexidade/), H = achar(abas, /^horas/); if (!A) return null;
  const P = precosVazios(), tem = new Set(), um = re => { const l = A.find(x => typeof x[0] === 'string' && re.test(norm(x[0])) && typeof x[1] === 'number'); return l ? l[1] : null; }, usa = (k, re) => { const v = um(re); if (v !== null) { P[k] = v; tem.add(k); } };   // tem: o que a planilha traz. O resto fica como está no app
  const t = cab(A, /^servico/, /^piso/); let n = 0;
  if (t) { const [cp, cm, cz] = [t.col(/^piso/), t.col(/m2|m$/), t.col(/^prazo/)]; for (const l of A.slice(t.i + 1)) { if (typeof l[0] !== 'string' || typeof l[cp] !== 'number') break; const s = NA_PLANILHA.find(k => k.re.test(l[0]) && !P.serv[k.id]); if (s) { P.serv[s.id] = { piso: l[cp] || 0, m2: l[cm] || 0, prazo: l[cz] || '', hBase: 0, hM2: 0 }; n++; } } }
  if (H) { const c = cab(H, /^servico/, /^horas base/); if (c) for (const l of H.slice(c.i + 1)) { const s = typeof l[0] === 'string' && NA_PLANILHA.find(k => k.re.test(l[0]) && P.serv[k.id]); if (s) Object.assign(P.serv[s.id], { hBase: Number(l[1]) || 0, hM2: Number(l[2]) || 0 }); } }
  usa('hora', /^hora tecnica adicional/); usa('art', /\bart\b/); usa('impr', /^impressao/); usa('km', /^deslocamento/); usa('alim', /^alimentacao/); usa('pix', /pix/); usa('parcelas', /^parcelas/); usa('validade', /^validade/); usa('arred', /^arredondar/); usa('custoHora', /^custo hora tecnico/); usa('fator', /^fator global/); usa('repet', /repeticao/); usa('imposto', /imposto/); usa('minHora', /^preco por hora/);
  const d = cab(A, /^a partir de/, /^desconto/); if (d) { const l = []; for (const x of A.slice(d.i + 1)) { if (typeof x[0] !== 'number') break; l.push([x[0], Number(x[1]) || 0]); } if (l.length) { P.desc = l; tem.add('desc'); } }
  if (C) { const c = cab(C, /^fator/, /^acrescimo/); if (c) for (const l of C.slice(c.i + 1)) if (typeof l[0] === 'string' && typeof l[1] === 'number') P.fatores.push({ id: `f${P.fatores.length + 1}`, t: l[0].trim(), p: l[1], g: String(l[2] || '').trim(), x: String(l[3] || '').trim() }); else if (P.fatores.length) break; }
  if (P.fatores.length) tem.add('fatores'); P.em = hojeISO(); return n ? { P, n, tem } : null;
}
// planilha de controle: abas com receitas (valor recebido) e com compras (valor e data da compra). O id depende do conteúdo: trazer de novo não duplica
export function lancsDaPlanilha(abas) {
  const out = [], marca = s => { let h = 5381; for (const c of s) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0; return h.toString(36); }, vistos = new Map();
  const por = (tipo, x) => { const k = `${tipo}|${x.desc}|${x.valor}|${x.pago}`, n = vistos.get(k) || 0; vistos.set(k, n + 1); out.push(lancNovo({ id: `imp-${marca(k)}${n ? `-${n}` : ''}`, tipo, venc: x.pago || '', ...x, ...(x.pago ? {} : { semData: true }) })); };
  const EQ = /equipament|ferrament|instrument/, CAT = [[EQ, 'Equipamentos'], [/calibra/, 'Calibração'], [/capacita|curso|livro|norma/, 'Cursos e normas'], [/software|assinatura|programa|licenca/, 'Programas e assinaturas'], [/marketing|divulga|site|marca/, 'Marketing'], [/contab|contador/, 'Contador'], [/salario|folha|inss|fgts/, 'Salários e encargos'], [/aluguel|internet|telefon|energia/, 'Aluguel, internet e telefone'], [/\bbanc(o|ari)|tarifa|seguro/, 'Banco e seguros'], [/taxa|art\b|crea/, 'ART e taxas'], [/impost|tribut/, 'Impostos'], [/escritorio|papel|impress|material/, 'Escritório e impressão']], cat = s => (CAT.find(([re]) => re.test(norm(s))) || [0, 'Outras despesas'])[1];
  const fora = t => typeof t !== 'string' || !t.trim() || /^(sub)?tota(l|is)\b|^soma\b/.test(norm(t));   // linha de total não é lançamento
  for (const [, L] of abas) {
    let c = cab(L, /valor recebido/); if (c) { const [d, v, u, q, o] = [c.col(/trabalho|cliente|descricao/), c.col(/valor recebido/), c.col(/custos/), c.col(/^data/), c.col(/^observa/)]; for (const l of L.slice(c.i + 1)) { if (!(typeof l[v] === 'number' && l[v] > 0) || fora(l[d])) continue; const pago = dataDeExcel(l[q]), obs = String(l[o] || ''); por('rec', { desc: l[d].trim(), valor: r2(l[v]), pago, cat: 'Serviços', obs }); if (l[u] > 0) por('desp', { desc: `Custos: ${l[d].trim()}`, valor: r2(l[u]), pago, cat: 'Outras despesas', obs: '' }); } continue; }
    c = cab(L, /^item/, /data da compra/); if (c) { const [d, v, k, q, o] = [c.col(/^item/), c.col(/^valor/), c.col(/^categoria/), c.col(/data da compra/), c.col(/^observa/)]; for (const l of L.slice(c.i + 1)) { if (!(typeof l[v] === 'number' && l[v] > 0) || fora(l[d])) continue; por('desp', { desc: l[d].trim(), valor: r2(l[v]), pago: dataDeExcel(l[q]), cat: cat(String(l[k] || '')), obs: [l[k], l[o]].filter(x => typeof x === 'string' && x.trim()).join(' · ') }); } }
  }
  return out;
}
