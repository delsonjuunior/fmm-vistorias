// Lista de materiais em PDF, para o cliente pedir preços e conferir a entrega. Não traz o nome do cliente: ela costuma ir para lojas e prestadores.
import { KIT as K } from './pdf.js';
import * as cfg from './config.js';
import { dataBR } from './gestao.js';
import { palavra } from './laudo.js';
import { nomeTipo } from './parecer.js';
import { listaTxt } from './analise.js';
import { minuscula } from './catalogo.js';
import { base, fazer, cabecalho, folha } from './pdfproposta.js';
import { QUEM_CURTO } from './pdftec.js';
import { naLista, servicosDaLista, CUIDADOS } from './listamateriais.js';

const { C, MM } = K, cheio = s => String(s ?? '').trim() !== '', mai = s => String(s || '').trim().replace(/^./, x => x.toUpperCase()), ponto = s => { const t = mai(s); return !t || /[.!?…]$/.test(t) ? t : `${t}.`; };
async function montar(v) {
  const E = cfg.ler(), { rec, logo, M } = await base(E), { LARG } = M, l = naLista(v), sv = servicosDaLista(v), comP = l.some(x => x.p), num = cheio(v.numero) ? `nº ${v.numero}${v.revisao && v.revisao !== 'R00' ? ` ${v.revisao}` : ''}` : 'ainda sem número', n = id => l.findIndex(x => x.id === id) + 1;
  const peq = (text, o = {}) => ({ text, fontSize: 8.8, color: C.cinza, lineHeight: 1.08, margin: [0, 1, 0, 0], ...o }), im = v.imovel || {}, onde = [[im.empreendimento, im.unidade].filter(cheio).join(', ') || im.endereco, im.cidade].filter(cheio).join(', ');
  const linha = (x, i) => [
    { text: String(i + 1), alignment: 'center' },
    { stack: [{ text: mai(x.t), bold: true }, ...(x.f || x.em.length ? [peq([x.f ? `${ponto(x.f)}  ` : '', { text: x.em.map(y => y.cod).join('\u00A0· '), color: C.terra }])] : [])] },
    { stack: [{ text: [ponto(x.e), x.n.replace(/\b(ABNT|NBR|NM|NR|ISO) /g, '$1\u00A0')].filter(Boolean).join(' ') || ' ' }, ...(x.proj ? [{ text: 'Depende de projeto.', bold: true }] : []), ...(x.o ? [peq(`Observação: ${ponto(minuscula(x.o)).replace(/^./, y => y.toLowerCase())}`)] : [])] },
    { text: x.q || (x.proj ? 'conforme o projeto' : ' ') }, ...(comP ? [{ text: x.p || ' ' }] : [])];
  const avisos = [l.some(x => !x.q && !x.proj) && 'Quantidade em branco: quem vai executar confirma, depois de medir o serviço.', comP && 'Produto de referência: pode ser outro, desde que atenda ao que está em "O que especificar".', l.some(x => x.proj) && 'Depende de projeto: compre só depois que o projeto definir o material e a quantidade.'].filter(Boolean);
  const nota = { margin: [0, 6, 0, 0], table: { widths: ['*'], body: [[{ text: `O documento técnico é o ${palavra(v)} assinado, com os passos e os cuidados de cada serviço. Esta lista não é orçamento nem projeto.`, fillColor: C.terraClaro }]] }, layout: { hLineWidth: () => 0, vLineWidth: i => (i ? 0 : 3), vLineColor: () => C.terra, paddingLeft: () => 11, paddingRight: () => 10, paddingTop: () => 7, paddingBottom: () => 6 } };
  const ct = [
    cabecalho(logo, 'LISTA DE MATERIAIS', `Anexo do ${palavra(v)}`, num), { canvas: [{ type: 'rect', x: 0, y: 0, w: LARG, h: 2.4, color: C.terra }], margin: [0, 8, 0, 11] },
    { text: 'Materiais para os reparos', font: 'Mont', bold: true, fontSize: 19 * M.ESC, color: C.terra, lineHeight: 1.05, margin: [0, 0, 0, 6] },
    { text: `Esta lista acompanha o ${palavra(v)} ${num}${v.emitidoEm ? `, de ${dataBR(v.emitidoEm)}` : ''} (${minuscula(nomeTipo(v))}). Reúne os materiais dos serviços recomendados, para pedir preços e conferir o que chega à obra.`, style: 'p' },
    ...(onde ? [{ text: [{ text: 'Imóvel: ', bold: true }, onde], style: 'p' }] : []),
    { ...K.h2('O que comprar'), headlineLevel: undefined },
    K.tabela(comP ? [7 * MM, 44 * MM, '*', 23 * MM, 31 * MM] : [7 * MM, 58 * MM, '*', 30 * MM], [[K.th('Nº', { alignment: 'center' }), K.th('Material'), K.th('O que especificar'), K.th('Quantidade'), ...(comP ? [K.th('Produto de referência')] : [])], ...l.map(linha)], { extra: { fontSize: 9.6 } }),
    ...avisos.map(text => ({ text, style: 'nota', margin: [0, 0, 0, 2] })),
    // o número da primeira tabela liga o material ao serviço
    ...(sv.length ? [{ ...K.h2('Em que serviço cada material entra'), headlineLevel: 1 }, K.tabela([11 * MM, '*', 44 * MM, 40 * MM], [[K.th('Nº', { alignment: 'center' }), K.th('Serviço recomendado'), K.th('Quem executa'), K.th('Materiais (nº)')], ...sv.map(x => [{ text: x.cod, bold: true, color: C.terra, alignment: 'center' }, { text: [{ text: x.t.t, bold: true }, ...(x.ncs?.length ? [{ text: `  ${x.ncs.length > 1 ? 'fichas' : 'ficha'}\u00A0${listaTxt(x.ncs)}`, fontSize: 8.8, color: C.cinza }] : [])] }, QUEM_CURTO[x.t.qm] || '', listaTxt(x.mats.map(m => n(m.id)).sort((a, b) => a - b).map(String))])], { extra: { fontSize: 9.6 } })] : []),
    { stack: [{ ...K.h2('Cuidados na compra'), headlineLevel: undefined }, K.ul(CUIDADOS), nota], unbreakable: true },
  ];
  const noPe = no => no.headlineLevel === 1 && (no.startPosition?.verticalRatio ?? 0) > 0.74;
  return fazer({ ...folha(E, M, `Lista de materiais ${num}`), pageBreakBefore: noPe, content: ct }, rec);
}
export const gerarMateriais = K.naFila(montar);
