// Peças do PDF usadas pela inspeção predial e pela investigação: tratamentos, materiais, ensaios, situação por local e normas.
// As peças de layout (tabela, tag, centro…) vêm do pdf.js no objeto X.
import { terapia, material, TIPO_TER, QUEM_TER } from './terapias.js';
import { ensaio } from './ensaios.js';
import { minuscula, constatou } from './catalogo.js';
import { listaNormas } from './normas.js';
import { medidas, datasVistoria } from './analise.js';
import { comVisita, resolvida, dataRef, emissaoPrazo } from './revisao.js';
import { visita } from './pdfrevisao.js';
import { listaClara, palavra } from './laudo.js';
import { fraseAcomp } from './idas.js';
import { ehSaida } from './roteiro-locacao.js';
export { listaNormas };

export const cheio = s => String(s ?? '').trim() !== '';
export const ponto = s => { s = String(s || '').trim(); return !s || /[.!?:]$/.test(s) ? s : `${s}.`; };
export const frase = s => { s = ponto(s); return s.charAt(0).toUpperCase() + s.slice(1); };
export const QUEM_CURTO = { loc: 'Equipe do local', cap: 'Empresa capacitada', esp: 'Empresa especializada', eng: 'Engenheiro ou empresa especializada' };
const quemEnsaio = e => (e.on === 'e' ? 'Especialista ou laboratório' : e.on === 've' ? 'Vistoria ou especialista' : 'Na vistoria');

// altura aproximada de um texto: serve para não prender num bloco único o que não cabe numa folha
export const altTxt = (txt, larg, fs = 9.1) => Math.max(1, Math.ceil(String(txt || '').length * fs * 0.47 / larg)) * fs * 1.14;
export const cabe = (X, alt) => alt < 190 * X.MM;

// caixa com faixa de título, no mesmo desenho das fichas. alt: altura estimada; se passar de uma folha, a caixa pode continuar na página seguinte
export function caixa(X, topo, corpo, { alt = 0, ...o } = {}) {
  const { C } = X, junto = cabe(X, alt);
  return { table: { widths: ['*'], body: [[{ stack: [topo], fillColor: C.off }], ...corpo.map(c => [c])], dontBreakRows: junto }, layout: { hLineWidth: i => (i < 2 || i === corpo.length + 1 ? 0.6 : 0), vLineWidth: () => 0.6, hLineColor: () => C.linha, vLineColor: () => C.linha,
    paddingLeft: () => 8, paddingRight: () => 8, paddingTop: i => (i === 0 ? 5 : i === 1 ? 6 : 1), paddingBottom: i => (i === 0 ? 4 : i === corpo.length ? 6 : 1) }, unbreakable: junto, margin: [0, 0, 0, 8], ...o };
}
// ficha de dados com dois pares por linha
export function kv2(X, pares) {
  const { MM, C } = X, cel = ([k, t]) => [{ text: k.toUpperCase(), style: 'kvk', margin: [0, 1.5, 0, 0] }, { text: t }], l = [];
  for (let i = 0; i < pares.length; i += 2) l.push([...cel(pares[i]), ...cel(pares[i + 1] || ['', ''])]);
  return { table: { widths: [36 * MM, '*', 36 * MM, '*'], body: l, dontBreakRows: true }, layout: { hLineWidth: () => 0.6, vLineWidth: () => 0.6, hLineColor: () => C.linha, vLineColor: () => C.linha, fillColor: (r, n, c) => (c % 2 ? null : C.off), paddingLeft: () => 7, paddingRight: () => 7, paddingTop: () => 4.2, paddingBottom: () => 3.6 }, margin: [0, 1, 0, 7] };
}
// linha de título dentro de uma tabela (grupo de documentos, patamar de prioridade…)
export const linhaGrupo = (X, cols, conteudo) => [{ stack: [conteudo], colSpan: cols, fillColor: X.C.off }, ...Array(cols - 1).fill('')];
export const tituloGrupo = (X, t) => ({ text: t, font: 'Mont', italics: true, fontSize: 8.2, color: X.C.terra });
// lista curta dentro de ficha ou caixa
export const pontos = (X, l) => ({ ul: l.map(t => ({ text: t, margin: [0, 0, 0, 1.6] })), markerColor: X.C.terra, margin: [2, 0, 0, 0] });
// texto da ficha: o automático sai sem o local e sem as medidas, que já têm campo próprio
export const descricaoFicha = n => (n.descManual && cheio(n.descricao) ? ponto(n.descricao) : ponto(constatou(n.titulo || 'manifestação a descrever')));
// medidas da ficha em quadros
export const quadroMedidas = (X, n) => { const l = medidas(n); return l.length ? [X.dt('Medidas'), quadros(X, l.map(([k, t]) => [k, { text: t, bold: true, fontSize: 9.6 }]))] : []; };
// com muitos locais, os subitens das fichas saem do sumário para ele caber numa folha (o pdf.js ainda aproxima as linhas)
export function sumarioCurto(s, pre) { const alt = l => l.reduce((t, x) => t + (x[2] === 2 ? 15.5 : 17.2), 52 + 34); return alt(s) > 664 ? s.filter(x => !(x[2] === 2 && x[1].startsWith(pre))) : s; }
// tabela com as células centralizadas na altura. mm: larguras em mm ('*' = o que sobra); cab: [[rótulo, centralizado?]]; uma linha com colSpan entra como está
export function tabelaV(X, mm, cab, linhas, o) {
  const fx = mm.map(w => (w === '*' ? 0 : w * X.MM + 14.6)), sobra = (X.LARG - fx.reduce((a, b) => a + b, 0)) / (mm.filter(w => w === '*').length || 1), W = fx.map(w => w || sobra);
  return X.tabela(mm.map(w => (w === '*' ? '*' : w * X.MM)), [cab.map(([t, c]) => X.th(t, c ? { alignment: 'center' } : {})), ...linhas.map(l => (l[0]?.colSpan ? l : X.rowV(W, l)))], o);
}
// nome e endereço do imóvel, como saem na capa e na identificação
export const ender = X => [X.im.endereco, X.im.cidade].filter(cheio).map(X.semPonto).join(' – ');
export const nomeIm = X => [X.semPonto(X.im.empreendimento), X.semPonto(X.im.unidade)].filter(cheio).join(' · ') || X.semPonto(X.im.endereco) || '—';
export const cel = (X, t, o = {}) => X.T(String(t), { alignment: 'center', ...o });
export const codigo = (X, t) => cel(X, t, { bold: true, color: X.C.terra });
export const topoCaixa = (X, cod, titulo, dir) => ({ columns: [...(cod ? [{ width: 'auto', text: cod, font: 'Mont', bold: true, fontSize: 10, color: X.C.terra }] : []), { width: '*', text: titulo, font: 'Mont', italics: true, fontSize: 8.6, margin: [0, 1.4, 0, 0] },
  ...(dir ? [typeof dir === 'string' ? { width: 'auto', text: dir, font: 'Mont', fontSize: 7, color: X.C.cinza, margin: [0, 2.4, 0, 0] } : { width: 'auto', stack: [dir], margin: [0, 0.6, 0, 0] }] : [])], columnGap: 7 });

// Tratamento por extenso: quando usar, passos, quem executa, materiais, cuidado e como conferir
export function cartaoTrat(X, x) {
  const { T, MM, dt } = X, t = x.t, mt = (t.mt || []).map(material).filter(Boolean);
  const esq = [dt('Quando usar'), T(ponto(t.q)), dt('Passo a passo'), { ol: t.ps.map(s => ({ text: s, margin: [0, 0, 0, 1.4] })), markerColor: X.C.terra }];
  const dir = [dt('Quem executa'), T(`${QUEM_TER[t.qm]}.`), ...(mt.length ? [dt('Materiais'), T(frase(mt.map(m => minuscula(m.t)).join('; ')))] : []), ...(t.cu ? [dt('Cuidado'), T(ponto(t.cu))] : []), ...(t.ac ? [dt('Como conferir o serviço'), T(ponto(t.ac))] : []), ...(x.ncs?.length > 4 ? [dt('Fichas'), T(x.ncs.join(' · '))] : [])];
  return caixa(X, topoCaixa(X, x.cod, t.t, [TIPO_TER[t.tp], x.ncs?.length && x.ncs.length < 5 && x.ncs.join(', ')].filter(Boolean).join(' · ')), [{ columns: [{ width: '*', stack: esq }, { width: 66 * MM, stack: dir }], columnGap: 5 * MM, fontSize: 9.1 }]);
}
// equipamentos usados na vistoria, com a função de cada um
export const textoEquip = X => (X.eqs.length ? 'Equipamentos usados na vistoria:' : 'A vistoria foi feita por inspeção visual, com registro fotográfico.');
// o contratante, com documento (se autorizado) e condição
export function contratante(X, alvo) {
  const c = X.v.cliente, cond = ['Condomínio', 'Empresa'].includes(X.trat) || !X.condTxt ? '' : c.condicao === 'responsavel' ? `responsável ${alvo.replace(/^da /, 'pela ').replace(/^do /, 'pelo ')}` : `${X.condTxt} ${alvo}`;
  const meio = [X.inscDoc, cond, X.repr.replace(/, $/, '')].filter(Boolean).join(', ');
  return meio ? `${X.quem}, ${meio},` : X.quem;
}
// versão curta dos tratamentos, quando o laudo sai sem o passo a passo
export function tabelaTrat(X, lista) {
  const f = lista.some(x => x.ncs?.length);
  return tabelaV(X, [12, 41, 27, '*', ...(f ? [21] : [])], [['Nº', 1], ['Serviço'], ['Quem executa'], ['Como conferir'], ...(f ? [['Fichas']] : [])], lista.map(x => [codigo(X, x.cod), x.t.t, QUEM_CURTO[x.t.qm], ponto(x.t.ac) || '—', ...(f ? [x.ncs.join(' · ') || '—'] : [])]));
}
// Materiais dos tratamentos citados, uma linha por material
export function materiaisDe(lista) {
  const m = new Map();
  for (const x of lista) for (const id of x.t.mt || []) { const a = material(id); if (!a) continue; if (!m.has(id)) m.set(id, { ...a, em: [] }); m.get(id).em.push(x.cod); }
  return [...m.values()].sort((a, b) => a.t.localeCompare(b.t, 'pt-BR'));
}
export function tabelaMateriais(X, lista) {
  const { tabela, th, T, MM } = X, ms = materiaisDe(lista);
  return ms.length ? [tabela([37 * MM, 41 * MM, '*', 19 * MM], [[th('Material'), th('Para que serve'), th('O que especificar'), th('Usado em')], ...ms.map(m => [T(m.t, { bold: true }), m.f, `${ponto(m.e)}${m.n ? ` ${m.n}.` : ''}`, T(m.em.join(' · '), { color: X.C.cinza })])], { extra: { fontSize: 9.3 } })] : [];
}
// Ensaios recomendados: para que servem, quem faz e em quais fichas (ou causas) aparecem
export function tabelaEnsaios(X, lista, rot = 'Fichas') {
  const { tabela, th, T, MM } = X, l = lista.map(([id, em]) => [ensaio(id), em]).filter(x => x[0]);
  return l.length ? [tabela([42 * MM, '*', 31 * MM, 25 * MM], [[th('Ensaio ou avaliação'), th('Para que serve'), th('Quem faz'), th(rot)], ...l.map(([e, em]) => [T(e.t, { bold: true }), e.p, quemEnsaio(e), T(em.join(' · ') || '—', { color: X.C.cinza })])], { extra: { fontSize: 9.3 } })] : [];
}

// Situação por local: uma linha por local da vistoria
// local em que tudo foi marcado como inexistente (o prédio não tem gerador, por exemplo) não conta como vistoriado
export const existeLocal = (X, a) => { const l = X.gruposDoAmbiente(a, X.v).flatMap(g => g.itens); return !l.length || l.some(i => a.itens[i.id]?.s !== 'IN'); };
// e local em que nada foi verificado também não: aparece como não verificado, com o motivo
export const locaisVistos = X => X.vistos.filter(a => existeLocal(X, a));
export function tabelaLocais(X, rot, w3 = 20) {
  const { tabela, th, T, MM, v } = X, c = t => T(String(t), { alignment: 'center' });
  return tabela(['*', 15 * MM, w3 * MM, 28 * MM, 35 * MM], [[th('Local'), th('Itens vistos', { alignment: 'center' }), th(rot[0], { alignment: 'center' }), th(rot[1], { alignment: 'center' }), th('Fichas')],
    ...X.ordem.map(a => {
      const st = X.gruposDoAmbiente(a, v).flatMap(g => g.itens).map(i => a.itens[i.id]?.s || ''), q = k => st.filter(s => k.includes(s)).length, ncs = X.ncsOrd.filter(n => n.ambId === a.id), nc = comVisita(v) && !ehSaida(v) ? new Set(ncs.filter(n => !resolvida(v, n)).map(n => n.itemId)).size : q(['NC']), na = q(['NA', '']);
      if (!existeLocal(X, a)) return [X.nomeA(a), { ...T(v.tipoLaudo === 'patologia' ? 'Não se aplica' : 'Não existe no local', { color: X.C.cinza }), colSpan: 4 }, '', '', ''];
      return [X.nomeA(a), c(q(['C', 'NC'])), T(String(nc), { alignment: 'center', bold: !!nc, color: nc ? X.C.terra : undefined }), c(na || '—'), ncs.map(n => X.nums[n.id]).join(' · ') || '—'];
    })]);
}
export const fotosLocais = X => { const l = X.fotosAmb.map(({ a, f }) => ({ im: X.img[X.fid(f)], leg: X.legGeral(f, `${X.nomeA(a)}${f.leg ? ` — ${f.leg}` : ''}`) })), s = l.filter(x => !x.im.par), q = s.length > 3 ? 4 : 3, w = Math.min((q === 4 ? 40 : 55) * X.MM, (X.LARG - (q - 1) * 4 * X.MM) / q); return [...X.grade(s.map(x => X.figura(x.im, [w, w * 0.75], x.leg)), q), ...X.blocoFotos(l.filter(x => x.im.par), 'auto')]; };

// Medida imediata em destaque dentro da ficha
export const faixa = (X, rotulo, txt) => ({ table: { widths: ['*'], body: [[{ text: [{ text: `${rotulo.toUpperCase()}  `, font: 'Mont', bold: true, fontSize: 6.8, color: X.C.terra, characterSpacing: 0.7 }, ponto(txt)], fontSize: 9.1, fillColor: X.C.terraClaro }]] },
  layout: { hLineWidth: () => 0, vLineWidth: i => (i === 0 ? 3 : 0), vLineColor: () => X.C.terra, paddingLeft: () => 8, paddingRight: () => 8, paddingTop: () => 4.5, paddingBottom: () => 4 }, margin: [0, 3, 0, 4] });
// linha de quadros: [[rótulo, texto, largura]]
export const quadros = (X, l) => ({ table: { dontBreakRows: true, widths: l.map(x => x[2] || '*'), body: [l.map(([k, t]) => ({ stack: [{ text: k.toUpperCase(), font: 'Mont', bold: true, fontSize: 6.4, color: X.C.terra, characterSpacing: 0.6, margin: [0, 0, 0, 1.5] }, typeof t === 'string' ? { text: t, fontSize: 8.9 } : t] }))] },
  layout: { hLineWidth: () => 0.6, vLineWidth: () => 0.6, hLineColor: () => X.C.linha, vLineColor: () => X.C.linha, paddingLeft: () => 6, paddingRight: () => 5, paddingTop: () => 4, paddingBottom: () => 3.5 }, margin: [0, 3, 0, 4] });
export const notaBox = (X, txt) => ({ table: { widths: ['*'], body: [[{ text: [X.T('Nota. ', { bold: true }), txt], style: 'nota', fillColor: X.C.off, alignment: 'justify' }]] },
  layout: { hLineWidth: () => 0, vLineWidth: i => (i === 0 ? 3.1 : 0), vLineColor: () => X.C.terra, paddingLeft: () => 10, paddingRight: () => 10, paddingTop: () => 7, paddingBottom: () => 6 }, margin: [0, 6, 0, 6], unbreakable: true });

// Condições da vistoria, iguais nos dois laudos
export function condicoes(X) {
  const { vi, semPonto, inicialMin } = X, out = [], doc = palavra(X.v), nao = X.naoVistos.map(a => inicialMin(X.nomeA(a))).filter(n => !String(vi.naoAcessados || '').toLowerCase().includes(n.toLowerCase()));
  if (nao.length) out.push(`${nao.length > 1 ? 'Os seguintes locais não foram verificados, e a situação deles é' : 'O seguinte local não foi verificado, e a situação dele é'} desconhecida: ${listaClara(nao)}.`);
  if (vi.naoAcessados) out.push(`Não houve acesso a: ${inicialMin(semPonto(vi.naoAcessados))}. Este ${doc} não trata desses locais.`);
  const ac = fraseAcomp(X.v, X.porQuem); if (ac) out.push(ac);
  if (comVisita(X.v) && !ehSaida(X.v)) out.push(`A ${visita(X.v)} de ${X.dataBR(dataRef(X.v))}${cheio(X.v.revistoria?.acompanhantes) ? ` foi acompanhada ${X.porQuem(X.v.revistoria.acompanhantes)} e` : ''} se limitou aos locais e aos itens indicados neste ${doc}.`);
  if (!out.length) out.push(X.vistos.length ? `Na data da vistoria, todos os locais relacionados neste ${doc} foram acessados.` : 'As condições de acesso na data da vistoria não foram registradas.');
  return out.join(' ');
}
export const amostraTxt = X => { const { v, pl, dataBR } = X, am = v.amostra, un = v.pavs.filter(p => p.tipo === 'unidade'), menos = un.length < Number(am?.minimo); return am?.unidades?.length && un.length ? `As unidades privativas foram vistoriadas por amostragem: ${pl(un.length, 'unidade', 'unidades')} de um total de ${am.total}, ${un.length === 1 ? 'escolhida' : 'escolhidas'} por sorteio em ${dataBR(am.data)}. O mínimo adotado, de ${am.minimo}, é o maior valor entre 3 unidades, 10% do total e uma unidade de cada tipo de planta. ${menos ? 'A quantidade vistoriada ficou abaixo desse mínimo, e por isso o resultado não pode ser estendido às demais unidades.' : 'A amostra orienta a verificação das demais unidades, mas não substitui a vistoria delas.'}` : ''; };
export const datasVist = X => datasVistoria(X.v);
// de quando o prazo conta: na revisão, o que já constava do laudo anterior continua contando da emissão dele
export function contaPrazo(X, rv) {
  const b = emissaoPrazo(X.v, '');
  return rv ? `A data mostra até quando o serviço deve começar. Para o que já constava do laudo anterior, o prazo continua contando da emissão dele; para o que é novo ou mudou de prazo, conta da emissão ${b.rev ? `da revisão ${b.rev}` : 'desta revisão'}.` : `O prazo conta a partir da emissão ${b.rev ? `da revisão ${b.rev}, em ${X.dataBR(b.data)},` : 'deste laudo'} e indica até quando o serviço deve começar.`;
}
// Resumo na folha da apresentação: linhas "assunto: situação"; as vazias não entram
export const quadroResumo = (X, l) => { l = l.filter(x => x && cheio(x[1])); return l.length ? [X.kv(l)] : []; };
export { terapia, ensaio, minuscula, QUEM_TER, TIPO_TER };
