// Guia da visita em PDF, para o cliente (ou para o vizinho, na cautelar): uma ou duas folhas. Regras e textos em guiacliente.js.
import { KIT as K } from './pdf.js';
import * as cfg from './config.js';
import { base, fazer, cabecalho, folha } from './pdfproposta.js';
import * as U from './guiacliente.js';
import { nomeCli, cheio } from './clientes.js';

const { C, MM } = K, maiu = t => String(t).replace(/^./, x => x.toUpperCase());
async function montar(D, s, c, ed) {
  const E = cfg.ler(), { rec, logo, M } = await base(E), { LARG, ESC } = M, vs = U.visitasDe(D, s), n = U.quantasVis(D, s), quem = U.quemVai(E, s), onde = U.ondeGuia(s, c, ed), tempo = U.tempoGuia(E, s), ap = U.aparelhos(E, s), viz = U.doVizinho(s), p = U.palavraVis(s), tx = k => U.textoGuia(E, s, k), li = k => U.linhas(tx(k));
  // junta: letras e espaços um pouco menores, para caber em uma folha (ou em duas, se for comprido)
  const conteudo = junta => {
    const f = junta ? 0.92 : 1, g = junta ? 0.55 : 1, LH = junta ? 1.06 : 1.14, tit = t => ({ text: t, font: 'Mont', bold: true, fontSize: 12.5 * ESC * f, color: C.terra, margin: [0, junta ? 6.5 : 10, 0, junta ? 2.5 : 4] }), rot = t => ({ text: t.toUpperCase(), font: 'Mont', bold: true, fontSize: 7.2, characterSpacing: 0.9, color: C.terra, margin: [0, 0, 0, 2] });
    const quadro = (t, l) => ({ stack: [rot(t), ...l.map((x, i) => (typeof x === 'string' ? { text: x, bold: i === 0, lineHeight: 1.12 } : x))], fillColor: C.terraClaro });
    const quando = vs.length ? [...vs.map((v, i) => ({ text: n > 1 ? `${i + 1}ª visita: ${U.quandoFalado(v)}` : maiu(U.quandoFalado(v)), bold: true, lineHeight: 1.12 })), ...(vs.length < n ? [{ text: `${vs.length + 1}ª visita: a combinar`, lineHeight: 1.12 }] : [])] : ['A combinar'];
    const caixas = [['Quando', quando], ...(cheio(onde) ? [['Onde', [onde]]] : []), ...(cheio(tempo) || n > 1 ? [['Quanto tempo', [[maiu(tempo || `${n} visitas`), cheio(tempo) && n > 1 && ' por visita'].filter(Boolean).join(''), ...(cheio(tempo) ? [{ text: 'Pode variar conforme o que for encontrado.', fontSize: 9, color: C.cinza, lineHeight: 1.1 }] : [])]]] : []),
      ...(quem.length || cheio(s.guia?.mais) ? [['Quem vai', [...quem.flatMap((e, i) => [{ text: e.nome, bold: true, lineHeight: 1.12, margin: [0, i ? 3 : 0, 0, 0] }, ...([e.titulo, e.crea].some(cheio) ? [{ text: [e.titulo, e.crea].filter(cheio).join(' · '), fontSize: 9, color: C.cinza, lineHeight: 1.1 }] : [])]), ...(cheio(s.guia?.mais) ? [{ text: s.guia.mais.trim(), bold: !quem.length, lineHeight: 1.12, margin: [0, quem.length ? 3 : 0, 0, 0] }] : [])]]] : [])];
    const pares = []; for (let i = 0; i < caixas.length; i += 2) pares.push(caixas[i + 1] ? [quadro(...caixas[i]), quadro(...caixas[i + 1])] : [{ ...quadro(...caixas[i]), colSpan: 2 }, {}]);
    const resumo = { table: { widths: ['*', '*'], dontBreakRows: true, body: pares }, layout: { hLineWidth: i => (i && i < pares.length ? 3 : 0), vLineWidth: i => (i === 1 ? 3 : 0), hLineColor: () => '#fff', vLineColor: () => '#fff', paddingLeft: () => 10, paddingRight: () => 8, paddingTop: () => (junta ? 4.5 : 7), paddingBottom: () => (junta ? 4 : 6) }, margin: [0, 4 * g, 0, 2 * g] };
    // um passo por linha: o número, o título e a explicação
    const passo = ([t, x], i) => [{ text: String(i + 1), font: 'Mont', bold: true, fontSize: 11 * f, color: '#fff', fillColor: C.terra, alignment: 'center', margin: [0, 1, 0, 0] }, { text: t ? [{ text: `${t}. `, bold: true }, x] : x, lineHeight: LH }];
    const passosT = l => ({ table: { widths: [7 * MM, '*'], dontBreakRows: true, body: l.map(passo) }, layout: { hLineWidth: i => (i && i < l.length ? (junta ? 2.5 : 4) : 0), hLineColor: () => '#fff', vLineWidth: () => 0, paddingLeft: i => (i ? 8 : 0), paddingRight: () => 0, paddingTop: () => 2.5 * g, paddingBottom: () => 2.5 * g }, margin: [0, 0, 0, 2 * g] });
    // o que pedimos sai com quadradinhos, para o cliente ir marcando
    const quadradinho = () => ({ canvas: [{ type: 'rect', x: 0, y: 0, w: 8.5, h: 8.5, r: 1.6, lineWidth: 0.9, lineColor: C.terra }], margin: [0, 2.2, 0, 0] });   // um novo por linha: o pdfmake guarda a posição dentro dele
    const marcar = l => ({ table: { widths: [9, '*'], dontBreakRows: true, body: l.map(x => [quadradinho(), { text: x, lineHeight: LH }]) }, layout: { hLineWidth: () => 0, vLineWidth: () => 0, paddingLeft: i => (i ? 7 : 1), paddingRight: () => 0, paddingTop: () => 1.6 * g, paddingBottom: () => 1.6 * g }, margin: [0, 0, 0, 2 * g] });
    const lista = l => ({ ul: l.map(x => ({ text: x, margin: [0, 0, 0, 2.6 * g], lineHeight: LH })), markerColor: C.terra, margin: [2, 0, 0, 2 * g] });
    const parte = (t, l, corpo) => (l.length ? [{ stack: [tit(t), corpo(l)], unbreakable: true }] : []);
    const eqs = l => ({ table: { widths: ['auto', '*'], dontBreakRows: true, body: l.map(a => [{ text: a.t, bold: true, lineHeight: 1.12 }, { text: a.x, lineHeight: 1.12 }]) }, layout: { hLineWidth: i => (i && i < l.length ? 0.5 : 0), hLineColor: () => C.linha || '#E6DCCF', vLineWidth: () => 0, paddingLeft: i => (i ? 10 : 0), paddingRight: () => 0, paddingTop: () => 3 * g, paddingBottom: () => 3 * g }, margin: [0, 0, 0, 2 * g] });
    const fala = [['Telefone e WhatsApp', E.telefone], ['E-mail', E.email], ['Site', E.site]].filter(x => cheio(x[1])).map(x => `${x[0]}: ${x[1]}`);
    return [
      cabecalho(logo, viz ? 'GUIA PARA O VIZINHO' : 'GUIA DO CLIENTE', p === 'vistoria' ? 'Guia da vistoria' : 'Guia da visita', !viz && c ? nomeCli(c) : ''), { canvas: [{ type: 'rect', x: 0, y: 0, w: LARG, h: 2.4, color: C.terra }], margin: [0, 8 * g, 0, 11 * g] },
      { text: U.tituloGuia(s), font: 'Mont', bold: true, fontSize: 19 * ESC * f, color: C.terra, lineHeight: 1.05, margin: [0, 0, 0, 6 * g] },
      ...li('ini').map(text => ({ text, style: 'p', lineHeight: 1.16, margin: [0, 0, 0, 4] })), resumo,
      ...parte('O que vamos fazer', U.passos(tx('fazer')), passosT),
      ...parte(viz ? 'Aparelhos que você pode ver' : 'Aparelhos que você vai ver', ap, eqs),
      ...parte('O que pedimos', li('pede'), marcar),
      ...(n > 1 ? parte(n > 2 ? 'Entre as visitas' : 'Entre uma visita e outra', li('entre'), lista) : []),
      ...parte('O que não fazemos', li('nao'), lista),
      ...parte(`Depois da ${p}`, li('depois'), lista),
      { unbreakable: true, margin: [0, 10 * g, 0, 0], table: { widths: ['*'], body: [[{ stack: [{ text: 'Precisa mudar o horário ou ficou com alguma dúvida?', bold: true }, { text: fala.length ? fala.join(' · ') : 'Fale com quem enviou este guia.', lineHeight: 1.12 }], fillColor: C.terraClaro }]] }, layout: { hLineWidth: () => 0, vLineWidth: i => (i ? 0 : 3), vLineColor: () => C.terra, paddingLeft: () => 11, paddingRight: () => 10, paddingTop: () => 7 * g, paddingBottom: () => 6 * g } },
    ];
  };
  let folhas = 0; const gerar = junta => { const d = folha(E, M, `Guia da ${p}`), pe = d.footer; if (junta) d.defaultStyle = { ...d.defaultStyle, fontSize: d.defaultStyle.fontSize * 0.92 }; return fazer({ ...d, footer: (pg, tot) => { folhas = tot; return pe(pg, tot); }, content: conteudo(junta) }, rec); };
  const b = await gerar(false), n1 = folhas; if (n1 < 2) return b;
  const b2 = await gerar(true); return folhas === 1 || n1 > 2 ? b2 : b;   // em duas folhas de qualquer jeito: fica a letra normal
}
export const gerarGuia = K.naFila(montar);
