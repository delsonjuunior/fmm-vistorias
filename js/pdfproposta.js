// Proposta de serviço e recibo em PDF, com as cores, o logo e o layout-padrão da empresa. O cabeçalho e o rodapé servem também ao relatório da assessoria.
import { paraWord } from './word.js';
import { revistoriaTexto } from './propextra.js';
import { KIT as K, formatarDoc } from './pdf.js';
import * as cfg from './config.js';
import * as LAY from './layout.js';
import * as db from './db.js';
import { textoDe, linhas, nomeDaNorma, formasDe } from './propostas.js';
import { brl, extenso, dataBR, tipoServ, precos, hojeISO, MESES, n1 } from './gestao.js';
import { nomeCli, nomeEd, papelTxt, cheio } from './clientes.js';
import { plural } from './analise.js';

const { C, MM, W, H } = K;
export const porExtenso = d => { const [a, m, x] = d.split('-').map(Number); return `${x === 1 ? '1º' : x} de ${MESES[m - 1]} de ${a}`; };
export const rtDe = E => E.engenheiros.find(e => e.id === E.rtId) || E.engenheiros[0];
export async function base(E) {
  const rec = await K.carregar(); K.aplicarCores(E.cor, E.cor2); K.aplicarLayout(LAY.padraoDaEmpresa(E));
  const b = E.logoId ? await db.lerFoto(E.logoId) : null; let logo;
  if (b) { const l = await K.sobreBranco(b), s = Math.min(44 * MM / l.w, 20 * MM / l.h); logo = { image: l.url, width: l.w * s }; } else logo = { svg: rec.logo.replace(/#B15C34/gi, C.terra), width: 36 * MM };
  return { rec, logo, M: K.medidas() };
}
export const fazer = (dd, rec, word) => { dd.content = K.colar(dd.content); return word ? paraWord(dd, K.LAYOUTS) : K.arquivo(window.pdfMake.createPdf(dd, K.LAYOUTS, K.FONTES, rec.vfs)); };
const contato = E => [E.nome, E.site, E.telefone].filter(cheio).join(' · ');
// logo à esquerda; à direita, o tipo do documento, o destaque e a data
export const cabecalho = (logo, tipo, destaque, data) => ({ table: { widths: ['*', 'auto'], body: [[{ stack: [logo] }, { alignment: 'right', stack: [{ text: tipo, font: 'Mont', fontSize: 7.4, characterSpacing: 1.2, color: C.cinza }, { text: destaque, font: 'Mont', bold: true, fontSize: 13, color: C.graf, margin: [0, 2, 0, 1] }, { text: data, fontSize: 9.5, color: C.cinza }] }]] }, layout: 'noBorders' });
const num = (pg, tot) => ({ width: 'auto', table: { widths: [19 * MM], body: [[{ text: `${pg} de ${tot}`, font: 'Mont', bold: true, fontSize: 8, color: '#fff', fillColor: C.terra, alignment: 'center' }]] }, layout: { hLineWidth: () => 0, vLineWidth: () => 0, paddingTop: () => 3, paddingBottom: () => 2 } });
// folha comum: margens, letras, rodapé com o contato e o número da página, e o fundo do layout da empresa
export const folha = (E, { ML, ESC, ALT, L }, titulo, antes = '') => ({ pageSize: 'A4', pageMargins: [ML, 16 * MM, ML, 26 * MM], info: { title: titulo.replace(/\s+/g, ' '), author: E.nome, creator: 'FMM Engenharia' }, defaultStyle: { font: 'Carlito', fontSize: 10.5 * ESC, lineHeight: ALT, color: C.graf }, styles: K.estilos(),
  footer: (pg, tot) => ({ margin: [ML, 20.5 * MM - 15, ML, 0], columns: [{ width: '*', margin: [0, 3.5, 0, 0], text: `${antes}${contato(E)}`, font: 'Mont', italics: true, fontSize: 7.3, color: C.terra }, num(pg, tot)] }),
  background: () => (L.fundo === 'onda' ? [{ svg: K.onda(), width: W, absolutePosition: { x: 0, y: H - 24 * MM } }] : L.fundo === 'faixa' ? [{ canvas: [{ type: 'rect', x: 0, y: 0, w: W, h: 3.4 * MM, color: C.terra }], absolutePosition: { x: 0, y: H - 3.4 * MM } }] : []),
  pageBreakBefore: (no, segs) => no.headlineLevel === 1 && segs.length === 0 });
// título e o começo do conteúdo sempre na mesma folha: a regra acima não vê o título sozinho no pé quando o bloco seguinte vai inteiro para a outra folha
export const comTit = (tit, ...l) => ({ stack: [{ ...tit, headlineLevel: undefined }, ...l], unbreakable: true });
const comLista = (tit, l) => (l.length < 4 ? [comTit(tit, K.ul(l))] : [comTit(tit, { ...K.ul(l.slice(0, 2)), margin: [5, 0, 0, 0] }), K.ul(l.slice(2))]);
export async function assinado(E, usar) { const rt = rtDe(E), b = usar && rt?.assinaturaId ? await db.lerFoto(rt.assinaturaId) : null; if (!b) return null; const i = await K.png(b), s = Math.min(56 * MM / i.w, 18 * MM / i.h); return { image: i.url, width: i.w * s, h: i.h * s }; }
// linha de assinatura; img: assinatura salva, apoiada na linha
export const linhaAss = (LA, ls, img) => ({ width: LA, stack: [img ? { image: img.image, width: img.width, alignment: 'center', margin: [0, Math.max(0, 18 * MM - img.h), 0, -2] } : { text: ' ', fontSize: 1, margin: [0, 16 * MM, 0, 0] }, { canvas: [{ type: 'line', x1: 0, y1: 0, x2: LA, y2: 0, lineWidth: 0.7, lineColor: C.graf }], margin: [0, 0, 0, 3] }, ...ls.filter(l => cheio(l.text)).map(l => ({ alignment: 'center', fontSize: 9, ...l }))] });

// s: serviço; c: cliente; ed: imóvel (ou null)
async function montarProposta(s, c, ed, { previa = false, word = false } = {}) {
  const E = cfg.ler(), P = precos(E), rt = rtDe(E), { rec, logo, M } = await base(E), { LARG, ESC } = M, t = tipoServ(s.tipo), pr = s.prop || {}, tx = k => textoDe(E, s, k), li = k => linhas(tx(k));
  const nome = cheio(s.titulo) ? s.titulo : t.t, resp = (c?.contatos || []).find(k => k.faz?.includes('aprova') && cheio(k.nome)) || (c?.perfil === 'pessoa' ? null : (c?.contatos || []).find(k => cheio(k.nome))), em = s.propEm || hojeISO();
  let n = 0; const sec = tit => K.h2(`${++n}. ${tit}`), par = (text, o = {}) => ({ text, style: 'p', ...o });
  const dados = [['Contratante', c ? nomeCli(c) : 'A definir'], ...(resp ? [['Aos cuidados de', [resp.nome, papelTxt(resp)].filter(x => cheio(x) && !/\(/.test(x)).join(', ')]] : []), ...(ed && nomeEd(ed) !== nomeCli(c) && nomeEd(ed) !== ed.endereco ? [['Imóvel', nomeEd(ed)]] : []), ...(ed && cheio(ed.endereco) ? [['Endereço', [ed.endereco, ed.cidade].filter(cheio).join(', ')]] : []), ...(pr.area ? [[s.tipo === 'assess' ? 'Área comum' : 'Área considerada', `${n1(pr.area)} m²`]] : []), ...(pr.un > 1 ? [['Unidades', String(pr.un)]] : [])];
  const cab = () => cabecalho(logo, 'PROPOSTA DE SERVIÇO', `Nº ${s.numero || '___'}${s.rev ? ` · rev. ${String(s.rev).padStart(2, '0')}` : ''}`, porExtenso(em));
  const ol = (l, start) => ({ ol: l.map(x => ({ text: x, margin: [0, 0, 0, 2.6] })), start, markerColor: C.terra });
  const lista2 = (a, b) => ({ table: { headerRows: 1, widths: ['*', '*'], body: [[K.th('Incluído'), K.th('Não incluído')], [a, b].map(l => ({ ul: l.map(x => ({ text: x, margin: [0, 0, 0, 3] })), markerColor: C.terra, margin: [0, 2, 0, 0] }))] }, layout: 'fmm', margin: [0, 0, 0, 6] });
  const v = s.valor || 0, ops = formasDe(s, P).map(o => [o.f, o.c, o.v]);
  const prazo = String(s.prazo || '').trim(), dePrazo = E.prazoDe === 'aceite' ? 'do aceite desta proposta' : 'da vistoria e do recebimento dos documentos';
  const LA = (LARG - 14 * MM) / 2, ass = await assinado(E, pr.assina && !previa), doc = formatarDoc(c?.doc), gerais = li('geral');
  const destaque = (tit, val, nota) => ({ stack: [{ text: tit.toUpperCase(), font: 'Mont', bold: true, fontSize: 7.4, characterSpacing: 1, color: C.terra }, { text: val, font: 'Mont', bold: true, fontSize: 20, color: C.graf, lineHeight: 1.1 }, { text: nota, fontSize: 9.5, color: C.nota }], fillColor: C.terraClaro });
  const inc = li('inc'), nao = li('nao'), ent = li('ent'), et = li('et'), prec = li('prec'), nrm = li('normas').map(nomeDaNorma);
  const conteudo = () => { n = 0; return [
    cab(), { canvas: [{ type: 'rect', x: 0, y: 0, w: LARG, h: 2.4, color: C.terra }], margin: [0, 8, 0, 12] },
    { text: nome, font: 'Mont', bold: true, fontSize: 19 * ESC, color: C.terra, lineHeight: 1.05, margin: [0, 0, 0, 8] }, K.kv(dados),
    par(cfg.textoApresentacao(E, rt), { margin: [0, 4, 0, 4] }),
    ...(cheio(tx('obj')) ? [sec('Objeto'), par(tx('obj'))] : []),
    ...(inc.length || nao.length ? [sec('Escopo do serviço'), ...(inc.length && nao.length ? [lista2(inc, nao)] : [K.ul(inc.length ? inc : nao)])] : []),
    ...(ent.length ? comLista(sec('O que será entregue'), ent) : []),
    ...(et.length ? [comTit(sec('Etapas'), et.length > 3 ? { columns: [ol(et.slice(0, Math.ceil(et.length / 2)), 1), ol(et.slice(Math.ceil(et.length / 2)), Math.ceil(et.length / 2) + 1)], columnGap: 14, margin: [5, 0, 0, 5] } : { ...ol(et, 1), margin: [5, 0, 0, 5] })] : []),
    { stack: [{ ...sec(prazo ? 'Investimento e prazo' : 'Investimento'), headlineLevel: undefined },
      { table: { widths: prazo ? ['*', '*'] : ['*'], body: [[destaque(t.mensal ? 'Valor mensal' : 'Valor total', brl(v), `${extenso(v)}${t.mensal ? ' por mês' : ''}`), ...(prazo ? [destaque('Prazo de entrega', plural(+prazo || prazo, 'dia útil', 'dias úteis'), `contados ${dePrazo}`)] : [])]] }, layout: { hLineWidth: () => 0, vLineWidth: i => (i ? 0 : 3), vLineColor: () => C.terra, paddingLeft: () => 12, paddingRight: () => 10, paddingTop: () => 8, paddingBottom: () => 7 }, margin: [0, 0, 0, 8] },
      ...(ops.length ? [K.tabela([46 * MM, '*', 40 * MM], [[K.th('Forma de pagamento'), K.th('Condição'), K.th('Valor')], ...ops.map(o => [{ text: o[0], bold: true }, o[1], { text: o[2], bold: true }])])] : []),
      ...(cheio(pr.obsPag) ? [par(pr.obsPag)] : []), ...(revistoriaTexto(s) ? [par(revistoriaTexto(s))] : [])], unbreakable: true },
    ...(prec.length ? comLista(sec('O que precisamos do contratante'), prec) : []),
    ...(gerais.length ? comLista(sec('Condições gerais'), [...(s.validade ? [`Esta proposta vale até ${dataBR(s.validade)}.`] : []), ...gerais]) : []),
    ...(nrm.length ? comLista(sec('Referências técnicas'), nrm) : []),
    { unbreakable: true, stack: [{ ...sec('Aceite'), headlineLevel: undefined }, par(`De acordo com esta proposta, o contratante autoriza o início do serviço${ops.length > 1 ? ' e escolhe a forma de pagamento:' : '.'}`),
      ...(ops.length > 1 ? [{ columns: ops.map(o => ({ width: 'auto', columns: [{ width: 13, canvas: [{ type: 'rect', x: 0, y: 1.5, w: 8.5, h: 8.5, lineWidth: 0.8, lineColor: C.graf }] }, { width: 'auto', text: o[0] }], columnGap: 3 })), columnGap: 20, margin: [0, 2, 0, 6] }] : []),
      { text: 'Local e data: ______________________________, ____/____/________', margin: [0, 6, 0, 0] },
      { columns: [linhaAss(LA, [{ text: c ? nomeCli(c) : 'Contratante', bold: true }, { text: doc ? `CPF ou CNPJ: ${doc}` : 'CPF ou CNPJ: ____________________' }, { text: 'Contratante' }]), linhaAss(LA, [{ text: rt?.nome, bold: true }, { text: [rt?.titulo, rt?.crea].filter(cheio).join(' · ') }, { text: E.nome }], ass)], columnGap: 14 * MM }] },
  ]; };
  let folhas = 0; const gerar = (junta, f = 0.965, alt = 1.05) => {
    const d = folha(E, M, `Proposta ${s.numero || ''} – ${nome}`, s.numero ? `Proposta ${s.numero} · ` : ''), pe = d.footer, e = d.defaultStyle;
    return fazer({ ...d, ...(junta ? { pageMargins: [d.pageMargins[0], 13 * MM, d.pageMargins[2], d.pageMargins[3]], defaultStyle: { ...e, fontSize: e.fontSize * f, lineHeight: Math.min(e.lineHeight, alt) } } : {}), footer: (pg, tot) => { folhas = tot; return pe(pg, tot); }, content: conteudo() }, rec, word);
  };
  // três folhas ou mais, quase sempre só com o aceite na última: letra, linhas e margem de cima um pouco menores, se com isso couber numa folha a menos
  const b = await gerar(false), n1f = folhas; if (n1f < 3) return b;
  for (const [f, alt] of [[0.965, 1.05], [0.94, 1]]) { const b2 = await gerar(true, f, alt); if (folhas < n1f) return b2; } return b;
}

// Recibo de um pagamento recebido (meia folha)
async function montarRecibo(l, s, c, ed, { assina = false } = {}) {
  const E = cfg.ler(), rt = rtDe(E), { rec, logo, M } = await base(E), { ML, LARG } = M, doc = formatarDoc(c?.doc), ass = await assinado(E, assina), serv = s ? tipoServ(s.tipo) : null;
  const ref = [semP(l.desc), s && (cheio(s.titulo) ? s.titulo : serv.t), ed && nomeEd(ed) !== nomeCli(c) ? nomeEd(ed) : '', s?.numero && `proposta ${s.numero}`].filter(cheio).join(' · ');
  return fazer({ pageSize: 'A4', pageMargins: [ML, 16 * MM, ML, 16 * MM], info: { title: 'Recibo', author: E.nome, creator: 'FMM Engenharia' }, defaultStyle: { font: 'Carlito', fontSize: 11, lineHeight: 1.2, color: C.graf }, styles: K.estilos(), content: [
    { table: { widths: ['*', 'auto'], body: [[{ stack: [logo] }, { alignment: 'right', stack: [{ text: 'RECIBO', font: 'Mont', bold: true, fontSize: 15, color: C.terra, characterSpacing: 1.5 }, { text: brl(l.valor), font: 'Mont', bold: true, fontSize: 15, margin: [0, 3, 0, 0] }] }]] }, layout: 'noBorders' },
    { canvas: [{ type: 'rect', x: 0, y: 0, w: LARG, h: 2.4, color: C.terra }], margin: [0, 8, 0, 14] },
    { text: [`${cheio(E.razao) ? E.razao : E.nome}${cheio(E.cnpj) ? `, CNPJ ${formatarDoc(E.cnpj)},` : ''} recebeu de `, { text: c ? nomeCli(c) : '______________________________', bold: true }, doc ? `, ${doc.length > 14 ? 'CNPJ' : 'CPF'} ${doc},` : '', ' a quantia de ', { text: brl(l.valor), bold: true }, ` (${extenso(l.valor)}), referente a:`], alignment: 'justify', margin: [0, 0, 0, 6] },
    { text: ref || '______________________________', bold: true, margin: [0, 0, 0, 8] },
    { text: [`Pagamento em ${dataBR(l.passou || l.pago || hojeISO())}`, l.forma === 'Cartão' && l.parc ? `, no cartão, ${l.parc > 1 ? `em ${l.parc} vezes` : 'à vista'}` : cheio(l.forma) ? ` (${l.forma})` : '', '.'].join(''), margin: [0, 0, 0, 14] },
    { text: `${(E.cidade || '').split('/')[0] || '____________________'}, ${porExtenso(hojeISO())}.`, margin: [0, 0, 0, 4] },
    { columns: [{ width: '*', text: '' }, linhaAss(80 * MM, [{ text: rt?.nome, bold: true }, { text: [rt?.titulo, rt?.crea].filter(cheio).join(' · ') }, { text: E.nome }], ass), { width: '*', text: '' }] },
    { text: 'Este recibo comprova o pagamento e não substitui a nota fiscal.', style: 'nota', alignment: 'center', margin: [0, 16, 0, 0] }, { text: contato(E), font: 'Mont', italics: true, fontSize: 7.3, color: C.terra, alignment: 'center', margin: [0, 4, 0, 0] }] }, rec);
}
const semP = t => String(t || '').trim().replace(/\.+$/, '');
export const gerarProposta = K.naFila(montarProposta), gerarRecibo = K.naFila(montarRecibo);
