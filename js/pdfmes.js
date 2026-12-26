// Página do mês em PDF: entradas, saídas, notas, atrasos, resultado e meta. É a mesma página para a equipe e para o contador.
import { KIT as K } from './pdf.js';
import { base, fazer, porExtenso, cabecalho, folha } from './pdfproposta.js';
import * as G from './gestao.js';
import { nomeCli, cheio } from './clientes.js';
import { plural } from './analise.js';

const { C, MM } = K, dir = (t, o = {}) => ({ text: t, alignment: 'right', ...o }), nota = (text, o = {}) => ({ text, style: 'nota', ...o }), mai = t => t.replace(/^./, x => x.toUpperCase());
async function montar(o, D, E, { obs = '', lista = false, parcial = false, h = G.hojeISO() } = {}) {
  const { rec, logo, M } = await base(E), { LARG } = M, ct = [], nome = G.nomeMes(o.m), dm = d => G.dataBR(d).slice(0, 5), cli = l => { const c = D.clientes.find(x => x.id === l.clienteId); return c ? nomeCli(c) : ''; }, V = v => G.val(v).replace('-', '−'), v0 = v => `${v < 0 ? '−' : ''}${G.brl0(Math.abs(v))}`;
  // título junto da tabela dele. Tabela curta não se divide; na comprida, o título só não fica sozinho no pé da folha
  const sec = (t, tab, n) => ct.push(n < 9 ? { stack: [{ ...K.h2(t), headlineLevel: undefined }, tab], unbreakable: true } : { ...K.h2(t), headlineLevel: 3 }, ...(n < 9 ? [] : [tab])), tot = (rot, v, cols) => [{ text: rot, bold: true, colSpan: cols - 1 }, ...Array(cols - 2).fill(''), dir(V(v), { bold: true })];
  ct.push(cabecalho(logo, parcial ? 'MÊS EM ANDAMENTO' : 'FECHAMENTO DO MÊS', mai(nome), parcial ? `parcial até ${porExtenso(h)}` : `gerado em ${porExtenso(h)}`), { canvas: [{ type: 'rect', x: 0, y: 0, w: LARG, h: 2.4, color: C.terra }], margin: [0, 8, 0, 12] });
  const mt = o.meta.v, pct = mt ? Math.round((o.rec / mt) * 100) : null;
  ct.push({ columns: [K.card(v0(o.rec), 'entrou'), K.card(v0(o.desp), 'saiu'), K.card(v0(o.res), o.res < 0 ? 'faltou no mês' : 'sobrou no mês', true), ...(mt ? [K.card(`${pct}%`, `${o.meta.minha ? 'da meta' : 'do mínimo'} de ${G.brl0(mt)}`)] : [])], columnGap: 6, margin: [0, 0, 0, 8] });
  ct.push({ text: [`Entraram ${G.brl(o.rec)} e saíram ${G.brl(o.desp)}. ${o.res < 0 ? 'Faltaram' : 'Sobraram'} `, { text: G.brl(Math.abs(o.res)), bold: true }, '.', ...(o.ant.rec || o.ant.desp ? [` Em ${G.MESES[+o.ant.m.slice(5) - 1]}, entraram ${G.brl(o.ant.rec)}, saíram ${G.brl(o.ant.desp)} e ${o.ant.res < 0 ? 'faltaram' : 'sobraram'} ${G.brl(Math.abs(o.ant.res))}.`] : []), ...(o.saldo !== null ? [` Saldo no banco em ${G.dataBR(o.fim < h ? o.fim : h)}, pelos lançamentos: ${G.brl(o.saldo).replace('-', '−')}.`] : [])], style: 'p' });
  if (cheio(obs)) ct.push({ text: obs.trim(), style: 'p', margin: [0, 2, 0, 6] });

  const oque = (l, vago) => ({ text: [l.desc || l.cat || vago, ...(cli(l) ? [{ text: `  ${cli(l)}`, fontSize: 9, color: C.nota }] : [])] });   // descrição e cliente na mesma linha: um mês comum cabe em uma folha
  sec('Entradas', o.R.length ? K.tabela([14 * MM, '*', 25 * MM, 28 * MM, 25 * MM], [[K.th('Dia'), K.th('Recebimento'), K.th('Forma'), K.th('Nota fiscal'), K.th('Valor (R$)', { alignment: 'right' })], ...o.R.map(l => [dm(l.pago), oque(l, 'Recebimento'), l.forma ? `${l.forma}${l.parc > 1 ? ` em ${l.parc} vezes` : ''}` : '–', { ok: `${l.nfNum || 'emitida'}${l.nfData ? `, de ${dm(l.nfData)}` : ''}`, emitir: 'a emitir', nao: 'não precisa' }[l.nf] || '–', dir(V(l.valor))]), tot('Total', o.rec, 5)]) : nota('Nenhum recebimento no mês.'), o.R.length);
  // saídas à esquerda; notas, imposto e meta à direita. O título de cada coluna tem a largura dela
  const vao = 14, eq = (LARG - vao) * 0.56, dt = LARG - vao - eq, tit = (t, w) => { const n = { ...K.h2(t), headlineLevel: undefined }; n.stack.forEach(x => { if (x.canvas) x.canvas[0].x2 = w; }); return n; };
  const linhas = [['Notas emitidas', o.notas.length ? `${plural(o.notas.length, 'nota', 'notas')}, ${G.brl(G.soma(o.notas))}` : 'nenhuma'], ['Notas a emitir', o.semNota.length ? `${plural(o.semNota.length, 'recebimento', 'recebimentos')}, ${G.brl(G.soma(o.semNota))}` : 'nenhuma'], ...(o.imposto ? [['Imposto estimado', `${G.brl(o.imposto.v)}, ${G.n1(o.imposto.p * 100)}% do que entrou. Vence em ${G.dataBR(o.imposto.venc)}`]] : []), ...(mt ? [[o.meta.minha ? 'Meta do mês' : 'Mínimo para pagar tudo', `${G.brl(mt)}. ${o.rec >= mt ? 'O que entrou passou disso.' : `Faltaram ${G.brl(mt - o.rec)}.`}`]] : [])];
  ct.push({ unbreakable: true, columnGap: vao, columns: [
    { width: eq, stack: [tit('Saídas por categoria', eq), o.S.length ? K.tabela(['*', 16 * MM, 24 * MM], [[K.th('Categoria'), K.th('Parte', { alignment: 'right' }), K.th('Valor (R$)', { alignment: 'right' })], ...o.cats.map(([t, v]) => [t, dir(o.desp ? `${G.n1((v / o.desp) * 100)}%` : ''), dir(V(v))]), tot('Total', o.desp, 3)]) : nota('Nenhuma despesa no mês.')] },
    { width: dt, stack: [tit(mt ? 'Notas, imposto e meta' : 'Notas e imposto', dt), K.tabela(['*'], linhas.map(([k, v]) => [{ stack: [{ text: k.toUpperCase(), style: 'kvk' }, { text: v, margin: [0, 1, 0, 0] }] }]), { semCab: true })] }] });

  const abertos = (t, l, qual) => { if (l.length) sec(t, K.tabela([22 * MM, '*', 26 * MM], [[K.th('Venceu em'), K.th(qual), K.th('Valor (R$)', { alignment: 'right' })], ...[...l].sort((a, b) => a.venc.localeCompare(b.venc)).map(x => [G.dataBR(x.venc), oque(x, qual), dir(V(x.valor))]), tot('Total', G.soma(l), 3)]), l.length); };
  abertos('A receber, em atraso', o.aReceber, 'Recebimento'); abertos('A pagar, em atraso', o.aPagar, 'Despesa');

  if (lista && (o.R.length || o.S.length)) { const l = [...o.R, ...o.S].sort((a, b) => a.pago.localeCompare(b.pago)); ct.push({ ...K.h2('Todos os lançamentos'), headlineLevel: 3 }, K.tabela([14 * MM, '*', 40 * MM, 23 * MM, 23 * MM], [[K.th('Dia'), K.th('Descrição'), K.th('Categoria'), K.th('Entrou', { alignment: 'right' }), K.th('Saiu', { alignment: 'right' })], ...l.map(x => [dm(x.pago), oque(x, ''), x.cat || 'Sem categoria', dir(x.tipo === 'rec' ? V(x.valor) : ''), dir(x.tipo === 'desp' ? V(x.valor) : '')]), [{ text: 'Total', bold: true, colSpan: 3 }, '', '', dir(V(o.rec), { bold: true }), dir(V(o.desp), { bold: true })]])); }
  ct.push(nota(`Regime de caixa: conta o dia em que o dinheiro entrou ou saiu. Os números são os lançados pela empresa${o.imposto ? ', e o imposto é uma estimativa' : ''}; a apuração oficial é a do contador.`, { margin: [0, 8, 0, 0] }));
  const noPe = no => (no.startPosition?.verticalRatio ?? 0) > ({ 3: 0.8 }[no.headlineLevel] ?? 9);
  return fazer({ ...folha(E, M, `Fechamento de ${nome}`), pageBreakBefore: noPe, content: ct }, rec);
}
export const gerarMes = K.naFila(montar);
