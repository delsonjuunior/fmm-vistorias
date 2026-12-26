// Laudo de Investigação de Manifestações Patológicas: textos, sumário e seções. Base: ABNT NBR 13752:2024, item 7.3.3.4. Textos próprios.
// Três coisas ficam sempre separadas: o que foi visto (fichas), o que foi medido (ensaios) e a interpretação (causas).
// As peças de layout vêm do pdf.js no objeto X; as que servem também à inspeção predial estão em pdftec.js.
import { tema, SINTOMA, ORIGENS_INV, NATUREZAS, SITUACAO_HIP, NAO_REC } from './roteiro-investigacao.js';
import { PERGUNTAS, hipotese } from './hipoteses.js';
import { manif } from './catalogo.js';
import { lerLinha, lerConjunto, colsEnsaio, desenhoEnsaio, temLeitura } from './ensaios.js';
import { diaTxt, lerGrade, nomeLado } from './medicoes.js';
import { comVisita, fraseResultado, revisaoBase } from './revisao.js';
import { listaClara } from './laudo.js';
import { normasDoCaso } from './caso.js';
import * as A from './analise.js';
import * as K from './pdftec.js';
import * as REV from './pdfrevisao.js';
import * as O from './objetivos.js';
import { PATAMARES, criterio, patamar, produtoGUT, TETO, textoPrazo } from './roteiro-inspecao.js';

const { cheio, ponto, frase, minuscula } = K;
const TAGH = { conf: 'hc', prov: 'hp', aberta: 'ha', desc: 'hd' };

export const PERFIL = {
  sobre: 'LAUDO TÉCNICO DE', capa: 'Investigação de\nManifestações\nPatológicas', nome: 'Laudo Técnico de Investigação de Manifestações Patológicas', curto: 'Investigação de Manifestações Patológicas', tipoCtrl: 'Investigação de manifestações patológicas (ABNT NBR 13752:2024, item 7.3.3.4)',
  obj: 'o imóvel', objDe: 'do imóvel', amb: 'local', ambs: 'locais', termo: 'manifestação', termos: 'manifestações', execRot: 'Responsável', execDe: 'do responsável',
  rotulos: { c: 'SEM MANIFESTAÇÃO', nc: 'COM MANIFESTAÇÃO', na: 'NÃO VERIFICADO', in: 'NÃO SE APLICA' },
  sub: () => 'Registro dos danos, análise das causas e orientação para a recuperação',
};
// com o objeto informado, a capa traz "Inspeção de piscina", e o problema vai no subtítulo
export function perfil(v) {
  const t = O.tituloDe(v); if (!t && !cheio(v.invest?.sub)) return PERFIL;
  return { ...PERFIL, ...(t ? { capa: t.capa, nome: `Laudo Técnico de ${t.curto}`, curto: t.curto } : {}), sub: () => O.subtitulo(v) };
}
const ender = X => [X.im.endereco, X.im.unidade, X.im.cidade].filter(cheio).map(X.semPonto).join(', ');
const nomeIm = X => [X.semPonto(X.im.empreendimento), X.semPonto(X.im.unidade)].filter(cheio).join(' · ') || X.semPonto(X.im.endereco) || '—';
export const capa = X => ({ rot: 'IMÓVEL INVESTIGADO', nome: nomeIm(X), linhas: [[X.im.endereco, X.im.cidade].filter(cheio).map(X.semPonto).join(' – '), X.nomeC && `Contratante: ${X.nomeC}`] });
export const cabecalho = X => (nomeIm(X) === '—' ? '' : nomeIm(X));
const temasTxt = X => X.lista((X.v.invest.temas || []).map(k => minuscula(tema(k)?.t || '')).filter(Boolean));
export const apresentacao = X => { const t = temasTxt(X), n = partes(X); return `O presente laudo apresenta o resultado da investigação feita no imóvel identificado no item 1, com vistoria em ${K.datasVist(X)}${t ? `, sobre: ${t}` : ''}. O trabalho segue a ABNT NBR 13752:2024. O laudo registra os danos, mostra as medições, analisa as causas possíveis com as evidências a favor e contra cada uma e orienta a recuperação. A conclusão está no item ${n.co}.`; };
// sem manifestação registrada: a frase se limita ao que foi verificado
const semDano = X => (X.nNA ? `Nos itens verificados (${X.nVer} de ${X.nPrev}), a vistoria não registrou manifestação patológica.` : 'A vistoria não registrou manifestação patológica.');
// folha da apresentação: a resposta para quem contratou, antes dos detalhes
export function resumo(X) {
  const { v, MM, tag, centro } = X, J = v.invest, D = partes(X), cs = D.hp.filter(x => x.h.st !== 'desc'), pr = cs.filter(x => ['conf', 'prov'].includes(x.h.st)), top = (pr.length ? pr : cs).slice(0, 6), nomes = l => frase(l.map(minuscula).join('; '));
  return [X.h3('Resumo do laudo', undefined, false), ...(cheio(J.motivo) ? [X.p(`Pedido do contratante: ${ponto(X.inicialMin(J.motivo.trim()))}`)] : []),
    ...(top.length ? [K.tabelaV(X, [14, '*', 32], [['Nº', 1], [pr.length ? (top.length > 1 ? 'Causas encontradas' : 'Causa encontrada') : 'Causas em análise'], ['Situação', 1]], top.map(({ h, cod }) => [K.codigo(X, cod), X.T(h.t || '—', { bold: true }), centro([tag(TAGH[h.st] || 'ha')])]))] : [X.p(!X.nNC ? (X.nVer ? `${semDano(X)} Por isso, não há causa a definir.` : 'Nenhum item foi verificado até agora. A análise das causas depende da vistoria.') : `A causa ainda não foi definida. ${A.temCompl(v) ? `O que falta verificar está no item ${D.item('s11-5')}.` : 'A definição depende de investigação complementar.'}`)]),
    ...K.quadroResumo(X, [D.rv && v.ncs.length && [X.inicialMai(REV.visita(v)), `${frase(fraseResultado(v)).replace(/\.$/, '')} (item ${D.item('s7-r')}).`], cheio(J.imed) && ['Fazer agora', frase(J.imed)], D.trs.length && ['Recuperação', `${nomes(D.trs.map(x => x.t.t)).replace(/\.$/, '')}, nesta ordem (item ${D.item('s11-2')}).`], D.pl.length && ['Prioridade', `${frase(X.lista([1, 2, 3].map(k => [k, D.pl.filter(x => x.p === k).length]).filter(x => x[1]).map(([k, q]) => `${q} ${q > 1 ? 'manifestações' : 'manifestação'} de prioridade ${k}`))).replace(/\.$/, '')}. Prazos no item ${D.item('s11-6')}.`], (J.nr || []).some(k => NAO_REC[k]) && ['O que evitar', nomes(J.nr.filter(k => NAO_REC[k]).map(k => NAO_REC[k][0]))],
      D.ob.length && ['Objetivos', `${D.ob.length > 1 ? `São ${D.ob.length}, respondidos` : 'É um, respondido'} no item ${D.co}.`], (J.inv || []).length && [cs.some(x => ['prov', 'aberta'].includes(x.h.st)) || !cs.length ? 'Falta verificar' : 'Verificação complementar', nomes(J.inv.map(k => K.ensaio(k)?.t).filter(Boolean))]])];
}

export const legenda = X => [
  ['MP-01, MP-02…', `Manifestação patológica nº 01, nº 02…: o dano visível, na ordem do percurso da vistoria. O mesmo número aparece na ficha${X.temCq ? ' e no croqui (item 7.1)' : ''}.`],
  ['E-01, E-02…', 'Ensaio ou medição, descrito no item 9.'],
  ['H-01, H-02…', 'Hipótese: causa possível, analisada no item 10.'],
  ['T-01, T-02…', 'Tratamento recomendado, na sequência de execução do item 11.']];
export const status = X => [
  [['c'], 'Item verificado, sem dano aparente na data da vistoria.'],
  [['nc'], 'Item com dano, descrito em ficha.'],
  ...(X && A.comPrioridade(X.v) ? [[['p1'], `Na ficha, a prioridade do reparo, de 1 (primeiro) a 3 (item ${partes(X).item('s11-6') || '11'}).`]] : []),
  [['na'], 'Item que não pôde ser verificado, com o motivo indicado.'],
  [['in'], 'Item que não existe no local ou não tem relação com o caso.']];   // a situação das causas está explicada no item 5.2

// hipóteses numeradas pela situação: confirmadas, prováveis, em aberto e descartadas
const hips = v => ['conf', 'prov', 'aberta', 'desc'].flatMap(s => (v.invest.hip || []).filter(h => (h.st || 'aberta') === s)).map((h, i) => ({ h, cod: `H-${String(i + 1).padStart(2, '0')}` }));
const codEns = (v, ids) => (v.invest.ens || []).map((e, i) => [e, A.codEnsaio(i)]).filter(([e]) => (ids || []).includes(e.id));
function partes(X) {
  const { v } = X, J = v.invest, hp = hips(v), trs = A.tratamentos(v), passos = v.opcionais?.passos !== false, mat = passos ? K.materiaisDe(trs) : [], pl = A.comPrioridade(v) ? A.planoDeAcao(v) : [], ob = O.objetivos(v), num = (n, l) => l.filter(x => x[2]).map((x, i) => ({ id: x[0], t: `${n}.${i + 1} ${x[1]}` }));
  const tri = (J.temas || []).map(k => [tema(k)?.t || '', (PERGUNTAS[k] || []).map(([q, t, o]) => [t, (J.tri?.[k]?.[q] || []).map(x => o[x]).filter(Boolean)]).filter(x => x[1].length)]).filter(x => x[1].length), sint = SINTOMA.filter(([k]) => cheio(J.sint?.[k])), hist = (J.hist || []).filter(h => cheio(h.t));
  const s6 = num(6, [['s6-1', 'Documentos', true], ['s6-2', 'Relato do problema', true], ['s6-3', 'Linha do tempo', hist.length]]);
  const rv = comVisita(v), s7 = num(7, [['s7-1', 'Croqui de localização das manifestações', X.temCq], ['s7-r', v.revistoria?.tipo === 'ens' ? `O que mudou desde a revisão ${revisaoBase(v).rev}` : 'Resultado da revistoria', rv], ['s7-2', 'Situação por local', true]]);
  const s11 = num(11, [['s11-1', 'Medida imediata', cheio(J.imed)], ['s11-2', 'Sequência de recuperação', trs.length || cheio(J.trExtra)], ['s11-3', 'Materiais: o que especificar', mat.length], ['s11-4', 'Reparos não recomendados', J.nr?.length || cheio(J.nrExtra)], ['s11-5', 'Investigação complementar', J.inv?.length || cheio(J.invExtra)], ['s11-6', 'Prioridade e prazo de cada manifestação', pl.length]]);
  const qs = (J.ques || []).filter(q => cheio(q.p)), co = qs.length ? 13 : 12;
  const T = [...s6, ...s7, ...s11];
  return { rv, pl, ob, hp, trs, passos, tri, sint, hist, s6, s7, s11, qs, co, en: co + 1, tit: id => T.find(x => x.id === id)?.t || '', item: id => (T.find(x => x.id === id)?.t || '').split(' ')[0] };
}

export function sumario(X) {
  const n = partes(X), J = X.v.invest;
  return K.sumarioCurto([['Folha de controle e legenda', 'controle', 1], ['1. Identificação e motivo da investigação', 's1', 1], ...(X.fotosImovel.length ? [['1.1 Fotos gerais do imóvel', 's1-1', 2]] : []), ['2. Objetivo e finalidade', 's2', 1], ['3. Pressupostos, ressalvas e condições limitantes', 's3', 1],
    ['4. Descrição do imóvel', 's4', 1], ['5. Metodologia', 's5', 1], ['5.1 Etapas da investigação', 's5-1', 2], ['5.2 Como cada causa foi analisada', 's5-2', 2], ['5.3 Equipamentos', 's5-3', 2], ['5.4 Normas e referências', 's5-4', 2],
    ['6. Documentos e histórico', 's6', 1], ...n.s6.map(x => [x.t, x.id, 2]), ['7. Quadro-resumo', 's7', 1], ...n.s7.map(x => [x.t, x.id, 2]), ['8. Fichas das manifestações', 's8', 1], ...X.ncsPorAmb.map((x, i) => [`8.${i + 1} ${X.nomeA(x.a)}`, `s8-${i + 1}`, 2]),
    ['9. Ensaios e medições', 's9', 1], ...(J.ens || []).map((e, i) => [`9.${i + 1} ${A.codEnsaio(i)} · ${A.nomeEnsaio(e)}`, `s9-${i + 1}`, 2]), ['10. Análise das causas', 's10', 1], ['11. Recuperação', 's11', 1], ...n.s11.map(x => [x.t, x.id, 2]),
    ...(n.qs.length ? [['12. Resposta aos quesitos', 's12', 1]] : []), [`${n.co}. Conclusão`, 'sc', 1], [`${n.en}. Encerramento`, 'se', 1]], 's8-');
}

// ---------- ficha ----------
export const tags = n => { const p = patamar(n); return [p ? `p${p}` : 'nc']; };
export const dados = (X, n) => ({ a: [], b: [X.dt('Descrição'), X.T(K.descricaoFicha(n)), ...K.quadroMedidas(X, n)] });
export function analise(X, n) {
  const { T, MM, C, dt } = X, t = A.tecDe(n), hp = hips(X.v).filter(x => (x.h.ncs || []).includes(n.id) && x.h.st !== 'desc'), en = (X.v.invest.ens || []).map((e, i) => [e, A.codEnsaio(i)]).filter(([e]) => (e.ncs || []).includes(n.id)), dir = [];
  const linha = (cod, tx) => ({ columns: [{ width: 26, text: cod, bold: true, color: C.terra }, { width: '*', text: tx }], columnGap: 3, margin: [0, 0, 0, 1.4] });
  if (hp.length) dir.push(dt('Causa relacionada'), ...hp.map(x => linha(x.cod, `${x.h.t} (${(SITUACAO_HIP[x.h.st] || SITUACAO_HIP.aberta)[0].toLowerCase()})`)));
  if (en.length) dir.push(dt('Ensaios ligados'), ...en.map(([e, c]) => linha(c, A.nomeEnsaio(e))));
  const esq = cheio(t.conseq) ? [dt('Se nada for feito'), T(ponto(t.conseq))] : [], p = patamar(n), g = produtoGUT(t.gut);
  if (!esq.length && !dir.length && !cheio(t.imed) && !p) return { alt: 0, stack: [] };
  const q = p ? [K.quadros(X, [['Motivo da prioridade', `${criterio(t.pc).t}.`], ['GUT', g ? `${t.gut.join(' × ')} = ${g}` : '—', 27 * MM], ['Prazo', A.textoPrazoDe(X.v, n, X.hoje()), comVisita(X.v) ? 30 * MM : 23 * MM]])] : [];
  return { alt: 60 + (p ? 34 : 0) + K.altTxt(t.conseq, X.LARG / 2) + K.altTxt(t.imed, X.LARG), stack: [...q, ...(cheio(t.imed) ? [K.faixa(X, 'Fazer agora', t.imed)] : []), ...(esq.length || dir.length ? [{ columns: [...(esq.length ? [{ width: '*', stack: esq }] : []), ...(dir.length ? [{ width: esq.length ? 80 * MM : '*', stack: dir }] : [])], columnGap: 5 * MM }] : [])] };
}

// ---------- seções ----------
export function corpo(X) {
  const { v, P, vi, im, C, MM, LARG, p, ul, h2, h3, T, th, tabela, kv, tag, centro, dataBR, lista, pl, semPonto, dt } = X;
  const J = v.invest, D = partes(X), out = [], B = t => T(t, { bold: true }), ct = { alignment: 'center' }, tms = temasTxt(X), ed = im.tipo === 'edificio', locs = K.locaisVistos(X), nLoc = locs.length;

  // ===== 1. IDENTIFICAÇÃO =====
  out.push(h2('1. Identificação e motivo da investigação', 's1'), p(`${K.contratante(X, ed ? 'da edificação' : 'do imóvel')} solicitou a elaboração do presente ${P.nome}.`),
    kv([['Contratante', X.nomeC || '—'], [ed ? 'Edificação' : 'Imóvel', nomeIm(X)], ['Endereço', ender(X) || '—'], ['Vistoria', K.datasVist(X)], ...(cheio(vi.equipe) ? [['Equipe da vistoria', semPonto(vi.equipe)]] : []), ...(tms ? [['Assunto', frase(tms)]] : []), ...(cheio(J.motivo) ? [['Pedido do contratante', frase(J.motivo)]] : [])]));
  if (X.fotosImovel.length) out.push(...X.comTitulo(h3('1.1 Fotos gerais do imóvel', 's1-1'), X.blocoFotos(X.fotosImovel.map((f, i) => ({ im: X.img[X.fid(f)], leg: X.legFoto(i + 1, f) })), v.layFotosImovel || 'auto')));

  // ===== 2. OBJETIVO =====
  out.push(h2('2. Objetivo e finalidade', 's2'), ...(D.ob.length ? [p(D.ob.length > 1 ? `Os objetivos deste laudo são estes. Cada um é respondido no início da conclusão (item ${D.co}):` : `O objetivo deste laudo é este. A resposta está no início da conclusão (item ${D.co}):`), { ol: D.ob.map((o, i, l) => ({ text: `${semPonto(o.t)}${i === l.length - 1 ? '.' : ';'}`, margin: [0, 0, 0, 2] })), markerColor: C.terra, margin: [5, 0, 0, 6] }]
    : [p(`O objetivo é registrar os danos existentes na data da vistoria, identificar a causa mais provável de cada um, com base em evidências, e classificar a origem.`)]),
    p('A finalidade é orientar a recuperação: o que fazer agora, qual a sequência do reparo, quais materiais usar e o que evitar para que o problema não volte.'));

  // ===== 3. PRESSUPOSTOS =====
  out.push(h2('3. Pressupostos, ressalvas e condições limitantes', 's3'), ul([
    ['A vistoria se limitou às partes ', B('aparentes e acessíveis'), ' na data em que foi feita, com os ensaios e as medições descritos no item 9.'],
    ['Uma causa só aparece como ', B('confirmada'), ' quando há ensaio ou evidência direta. Nos demais casos, ela aparece como provável ou em aberto, e o laudo indica o que falta verificar.'],
    'Cada instrumento tem um limite. O que o ensaio não consegue mostrar está escrito junto do resultado.',
    'As orientações de recuperação não são projeto. Reforço de estrutura, contenção e mudança de sistema precisam de projeto e de responsável técnico.',
    'O relato e os documentos foram recebidos de boa-fé. O que foi apenas relatado aparece como relato, separado do que foi constatado.',
    'O resultado vale para a data da vistoria. Chuva, uso e reparos feitos depois podem mudar as condições.',
    'Este laudo não garante a ausência de outros problemas ocultos nem atesta a segurança dos locais que não foram verificados.',
    'A definição de direitos, de culpa e de quem paga o reparo não faz parte deste laudo.', ...X.iaNota]),
    { stack: [h3('Condições desta vistoria', undefined, false), p(K.condicoes(X))], unbreakable: true });

  // ===== 4. DESCRIÇÃO =====
  out.push(h2('4. Descrição do imóvel', 's4'), p(`O imóvel é ${X.ti.tipologia} situad${/^uma /.test(X.ti.tipologia) ? 'a' : 'o'} na ${ender(X) || '__________'}${cheio(im.empreendimento) ? `, no empreendimento ${semPonto(im.empreendimento)}` : ''}.${cheio(J.idade) ? ` A idade aproximada é de ${pl(Number(J.idade) || J.idade, 'ano', 'anos')}.` : ''}`),
    ...(cheio(J.sist) ? [p([B('Construção: '), frase(J.sist)])] : []), ...(nLoc ? [p(`${nLoc > 1 ? `Foram verificados ${nLoc} locais` : 'Foi verificado um local'}: ${listaClara(locs.map(a => (a.pavId ? X.nomeA(a) : X.inicialMin(a.nome))))}.`)] : []));

  // ===== 5. METODOLOGIA =====
  const amTxt = K.amostraTxt(X);
  out.push(h2('5. Metodologia', 's5'), h3('5.1 Etapas da investigação', 's5-1'),
    { ol: ['Entrevista sobre o problema: quando começou, onde aparece e o que piora ou melhora (item 6).', `${X.docs.some(d => v.documentos[d.k]) ? 'Análise' : 'Levantamento'} dos documentos e dos reparos já feitos (item 6).`, 'Vistoria dos locais, com fotos, medidas e localização de cada dano (itens 7 e 8).', 'Levantamento das causas possíveis para o conjunto de sinais.', J.ens.length ? 'Ensaios e medições para confirmar ou descartar as causas (item 9).' : D.tit('s11-5') && `Escolha dos ensaios e das medições que faltam para confirmar ou descartar as causas (item ${D.item('s11-5')}).`, 'Análise das evidências e classificação da origem e da natureza (item 10).', 'Orientação para a recuperação (item 11) e conclusão.'].filter(Boolean).map(t => ({ text: t, margin: [0, 0, 0, 2] })), markerColor: C.terra, margin: [5, 0, 0, 6] }, ...(amTxt ? [p(amTxt)] : []),
    h3('5.2 Como cada causa foi analisada', 's5-2'), p('Toda causa possível começa como hipótese. Para cada uma, foram reunidos os sinais que a reforçam e os que a enfraquecem. O conjunto define a situação:'),
    K.tabelaV(X, [30, '*'], [['Situação', 1], ['O que significa']], Object.entries(SITUACAO_HIP).map(([k, x]) => [centro([tag(TAGH[k])]), x[1]])),
    p('O laudo mantém separados o que foi visto (fichas do item 8), o que foi medido (item 9) e a interpretação (item 10). Assim, outro profissional pode conferir cada passo.'),
    h3('5.3 Equipamentos', 's5-3'), p(K.textoEquip(X)), ...X.eqBlocos(),
    h3('5.4 Normas e referências', 's5-4'), ul(K.listaNormas(['ABNT NBR 13752', 'ABNT NBR 15575', 'ABNT NBR 5674'], [...normasDoCaso(v), ...v.ncs.map(n => manif(n.tec?.man)?.n || n.requisito), ...J.ens.map(e => K.ensaio(e.tp)?.n), ...D.trs.map(x => x.t.n), ...(J.inv || []).map(k => K.ensaio(k)?.n)]).map((t, i, l) => `${t}${i === l.length - 1 ? '.' : ';'}`)));

  // ===== 6. DOCUMENTOS E HISTÓRICO =====
  out.push(h2('6. Documentos e histórico', 's6'), h3(D.tit('s6-1'), 's6-1'),
    tabela(['*', 24 * MM, '*'], [[th('Documento'), th('Recebido', ct), th('Observação')], ...X.docs.map(d => [d.t, ...X.celDoc(d, 'Não apresentado até a emissão')])]),
    h3(D.tit('s6-2'), 's6-2'));
  if (cheio(J.desc)) out.push(p(frase(J.desc)));
  const lin = (t, r) => [T(t, { bold: true }), frase(r)], rel = [...D.sint.map(([k, t]) => lin(t, J.sint[k])), ...D.tri.flatMap(([tm, l]) => [K.linhaGrupo(X, 2, K.tituloGrupo(X, `Sinais informados: ${minuscula(tm)}`)), ...l.map(([t, r]) => lin(t.replace(/\?$/, ''), r.map((x, i) => (i ? minuscula(x) : x)).join('; ')))])];
  if (rel.length) out.push(p('Informações prestadas por quem usa ou administra o imóvel:'), tabela([52 * MM, '*'], [[th('Pergunta'), th('Resposta')], ...rel]));
  else if (!cheio(J.desc)) out.push(p('Não foram prestadas informações sobre o início e a evolução do problema.'));
  if (D.hist.length) out.push(h3(D.tit('s6-3'), 's6-3'), tabela([34 * MM, '*'], [[th('Quando'), th('O que aconteceu')], ...D.hist.map(h => [T(h.d || '—', { bold: true }), frase(h.t)])]));

  // ===== 7. QUADRO-RESUMO =====
  const q = s => D.hp.filter(x => (x.h.st || 'aberta') === s).length, pct = A.pctVisitado(v);
  out.push(h2('7. Quadro-resumo', 's7'),
    { columns: [X.card(nLoc, nLoc === 1 ? 'local verificado' : 'locais verificados'), X.card(X.nNC, X.nNC === 1 ? 'manifestação' : 'manifestações', true), X.card(J.ens.length, J.ens.length === 1 ? 'ensaio ou medição' : 'ensaios e medições'), X.card(q('conf'), q('conf') === 1 ? 'causa confirmada' : 'causas confirmadas', true), X.card(q('prov'), q('prov') === 1 ? 'causa provável' : 'causas prováveis')], columnGap: 3 * MM, margin: [0, 2, 0, 10] },
    ...X.croquiNoQuadro(), ...(D.rv ? [h3(D.tit('s7-r'), 's7-r'), ...REV.capitulo(X), ...REV.mudancasTxt(X, new Map(D.hp.map(x => [x.h.id, x.cod])))] : []), h3(D.tit('s7-2'), 's7-2'), K.tabelaLocais(X, ['Com dano', 'Não verificados']), ...(pct === null ? [] : [p(`${Number(J.unVis) === 1 ? 'Foi visitada 1' : `Foram visitadas ${J.unVis}`} das ${J.unTot} unidades existentes (${String(pct).replace('.', ',')}%).${pct < 100 ? ' As unidades não visitadas podem apresentar o mesmo problema.' : ''}`)]), ...K.fotosLocais(X));

  // ===== 8. FICHAS =====
  out.push({ ...h2('8. Fichas das manifestações', 's8'), headlineLevel: 3 }, p(X.ncsOrd.length ? 'As fichas registram o que foi constatado em cada local. A explicação das causas está no item 10.' + (D.rv ? ` O resultado da ${REV.visita(v)} vem logo abaixo de cada ficha.` : '') : !X.nVer ? 'Nenhum item foi verificado. Por isso, não há constatações a apresentar.' : `Não foram constatados danos ${X.nNA ? `${X.nVer === 1 ? 'no único item verificado' : `nos ${X.nVer} itens verificados`}. ${pl(X.nNA, 'item não foi verificado', 'itens não foram verificados')} (item 7)` : 'nos locais verificados'}.`));
  const fichas = []; X.fichas('8', a => X.nomeA(a), fichas); out.push(...fichas);

  // ===== 9. ENSAIOS =====
  out.push(h2('9. Ensaios e medições', 's9'));
  if (!J.ens.length) out.push(p('Não foram feitos ensaios nem medições além das registradas nas fichas. A análise das causas se apoia na observação e no relato.'));
  J.ens.forEach((e, i) => {
    const E = K.ensaio(e.tp), a = v.ambientes.find(x => x.id === e.ambId), cols = colsEnsaio(e), des = desenhoEnsaio(e, 560), pts = (e.pts || []).filter(r => temLeitura(e, r)), us = cols.filter(([k]) => pts.some(r => cheio(r[k]))), lei = pts.map(r => lerLinha(e.tp, r, e)), conj = lerConjunto(e.tp, e.pts, e), comL = lei.some(Boolean);
    const fichasE = (e.ncs || []).map(id => X.nums[id]).filter(Boolean).sort((x, y) => x.slice(3) - y.slice(3)), info = [D.rv && !e.antes && `Novo na revisão ${v.revistoria.rev || v.revisao}`, a && `Local: ${X.nomeA(a)}`, e.data && `Data: ${dataBR(e.data)}`, cheio(e.instr) && `Instrumento: ${semPonto(e.instr)}`, cheio(e.quem) && `Feito por: ${semPonto(e.quem)}`, e.tp === 'altura' && cheio(e.area) && `Área da água: ${semPonto(e.area)} m²`, fichasE.length && `Fichas: ${fichasE.join(' · ')}`].filter(Boolean).join('  ·  ');
    out.push({ unbreakable: true, stack: [{ ...h3(`9.${i + 1} ${A.codEnsaio(i)} · ${A.nomeEnsaio(e)}`, `s9-${i + 1}`, false), margin: [0, i ? 9 : 2, 0, 3] }, { text: info || ' ', fontSize: 8.8, color: C.cinza, margin: [0, 0, 0, 4] }, ...(E ? [p(E.p)] : []),
      ...(des ? [{ svg: des, width: 148 * MM, font: 'Mont', alignment: 'center', margin: [0, 2, 0, 6] }] : pts.length && pts.length <= 14 ? [leituras()] : [])] }, ...(des || pts.length > 14 ? quadroLeituras() : []));
    function leituras() {
      const curta = tp => tp === 'n' || tp === 'd' || tp === 'h', valor = (x, tp) => (!cheio(x) ? '—' : tp === 'n' ? String(x).replace('.', ',') : tp === 'd' && diaTxt(x) ? dataBR(diaTxt(x)) : tp === 'h' ? String(x).replace(':', 'h') : x);
      return tabela(us.map(([, , tp]) => (tp === 'n' || tp === 'h' || (tp === 'd' && e.tp === 'altura') ? 'auto' : '*')).concat(comL ? ['*'] : []), [[...us.map(([, r, tp]) => th(r, tp === 'n' ? ct : {})), ...(comL ? [th('Leitura')] : [])], ...pts.map((r, j) => [...us.map(([k, , tp]) => (curta(tp) ? T(valor(r[k], tp), tp === 'n' ? ct : {}) : cheio(r[k]) ? r[k] : '—')), ...(comL ? [T(lei[j]?.t || '—', { bold: lei[j]?.s === 'al' })] : [])])]);
    }
    // com desenho, o quadro vem depois dele. No nível por lados, uma linha por lado, em partes de 12 pontos
    function quadroLeituras() {
      if (e.tp !== 'lados') return pts.length ? [pts.length > 14 ? leituras() : { unbreakable: true, stack: [leituras()] }] : [];
      const g = e.grade, L = lerGrade(g), n = Math.max(...g.lados.map(l => l.v.length)), num = x => Number(x).toLocaleString('pt-BR', { maximumFractionDigits: 1 }), ex = p => L.altos.includes(p) || L.baixos.includes(p); if (!L.n) return [];
      const parte = b => { const cs = Array.from({ length: Math.min(12, n - b) }, (_, k) => b + k), fim = b + 12 >= n; return tabela([16 * MM, ...cs.map(() => '*'), ...(fim ? [21 * MM] : [])], [[th(g.forma === 'm' ? 'Linha' : 'Lado'), ...cs.map(k => th(String(k + 1), ct)), ...(fim ? [th('Diferença', ct)] : [])],
        ...L.lados.map(l => [T(nomeLado(g, l.i), { bold: true }), ...cs.map(k => { const x = l.pts.find(y => y.j === k); return T(x ? num(x.v) : '—', { ...ct, ...(x && ex(x) ? { bold: true, color: C.terra } : {}) }); }), ...(fim ? [T(l.dif === null ? '—' : num(l.dif), ct)] : [])])]); };
      return [{ unbreakable: true, stack: [...Array.from({ length: Math.ceil(n / 12) }, (_, k) => parte(k * 12)), { text: `Leituras em mm. A leitura maior é a do ponto mais ${g.maior === 'alto' ? 'alto' : 'baixo'}. Em destaque, os pontos mais alto e mais baixo.`, fontSize: 8.8, color: C.cinza, margin: [0, 0, 0, 5] }] }];
    }
    const lidas = lei.filter(Boolean), res = cheio(e.res) ? frase(e.res) : conj?.t ? ponto(conj.t) : lidas.length === 1 ? frase(lidas[0].t) : lidas.length ? 'As leituras estão no quadro acima.' : 'Não informado.';
    out.push({ unbreakable: true, stack: [p([B('Resultado: '), res]), ...(E?.l || cheio(e.lim) ? [p([B('Limite do ensaio: '), [E?.l && ponto(E.l), cheio(e.lim) && `Nesta medição: ${ponto(minuscula(e.lim))}`].filter(Boolean).join(' ')], { fontSize: 9.4, color: C.texto2 })] : [])] });
    const fs = (e.fotos || []).filter(f => X.img[X.fid(f)]).map((f, k) => ({ im: X.img[X.fid(f)], leg: X.legFoto(`${A.codEnsaio(i)}.${k + 1}`, f, e.data) }));
    if (fs.length) out.push(...(fs.length === 1 && !fs[0].im.par ? X.grade([X.figura(fs[0].im, [92 * MM, 62 * MM], fs[0].leg)], 1) : X.blocoFotos(fs, 'auto')));
  });

  // ===== 10. CAUSAS =====
  out.push(h2('10. Análise das causas', 's10'));
  const nF = h => (h.st === 'desc' ? [] : h.ncs || []).map(id => X.nums[id]).filter(Boolean).sort((x, y) => x.slice(3) - y.slice(3)).join(' · '), nE = h => codEns(v, h.ens).map(x => x[1]).join(' · ');
  if (!D.hp.length) out.push(p(!X.nVer && !X.nNC ? 'Nenhum item foi verificado até agora. Por isso, ainda não há causa a analisar.' : !X.nNC ? `${semDano(X)} Por isso, não há causa a analisar.` : `Com os dados disponíveis, não foi possível apontar causas. A definição depende ${A.temCompl(v) ? `da investigação complementar (item ${D.item('s11-5')})` : 'de investigação complementar'}.`));
  else {
    out.push(p('O quadro mostra todas as causas consideradas, inclusive as que foram descartadas. A explicação de cada uma vem a seguir.'),
      K.tabelaV(X, [12, '*', 27, 28, 24], [['Nº', 1], ['Causa'], ['Situação', 1], ['Fichas', 1], ['Ensaios', 1]], D.hp.map(({ h, cod }) => [K.codigo(X, cod), h.t || '—', centro([tag(TAGH[h.st] || 'ha')]), K.cel(X, nF(h) || '—'), K.cel(X, nE(h) || '—')])));
    for (const { h, cod } of D.hp) {
      const fav = A.evidencias(h).map(frase), con = A.evidencias(h, 'con').map(frase), desc = h.st === 'desc', H = hipotese(h.k), col = (LARG - 16 - 5 * MM) / 2, ens = codEns(v, h.ens), falta = !desc && h.st !== 'conf' ? (H?.en || []).filter(k => !J.ens.some(e => e.tp === k)).map(k => K.ensaio(k)).filter(Boolean) : [];
      const corpoH = [...(cheio(h.m) ? [T(ponto(h.m), { alignment: 'justify' })] : []),
        { columns: [{ width: '*', stack: [dt('Evidências a favor'), fav.length ? K.pontos(X, fav) : T('Nenhuma registrada.', { color: C.cinza })] }, { width: '*', stack: [dt('Evidências contra'), con.length ? K.pontos(X, con) : T('Nenhuma registrada.', { color: C.cinza })] }], columnGap: 5 * MM },
        ...(ens.length ? [dt(desc ? 'Ensaios que descartam a causa' : 'Ensaios que sustentam'), T(`${ens.map(([e, c]) => `${c} (${minuscula(A.nomeEnsaio(e))})`).join('; ')}.`)] : []),
        ...(falta.length ? [dt('O que falta para concluir'), T(frase(falta.slice(0, 4).map(e => minuscula(e.t)).join('; ')))] : []),
        ...(!desc && (h.o || h.nt) ? [{ ...K.quadros(X, [...(h.o ? [['Origem', { text: [T(ORIGENS_INV[h.o]?.[0] || '', { bold: true }), `. ${ORIGENS_INV[h.o]?.[1] || ''}`], fontSize: 8.9 }]] : []), ...(h.nt ? [['Natureza', { text: [T(NATUREZAS[h.nt]?.[0] || '', { bold: true }), `. ${NATUREZAS[h.nt]?.[1] || ''}`], fontSize: 8.9 }]] : [])]), margin: [0, 6, 0, 2] }] : [])];
      const alt = 110 + K.altTxt(h.m, LARG - 16) + Math.max(fav.reduce((s, x) => s + K.altTxt(x, col - 10), 0), con.reduce((s, x) => s + K.altTxt(x, col - 10), 0));
      out.push(K.caixa(X, K.topoCaixa(X, cod, h.t || '—', tag(TAGH[h.st] || 'ha')), [{ stack: corpoH, fontSize: 9.3 }], { alt }));
    }
    out.push(p('A origem e a natureza são classificações técnicas da ABNT NBR 13752. Elas ajudam a escolher o reparo e a prevenir a repetição do dano, mas não definem culpa.'));
  }

  // ===== 11. RECUPERAÇÃO =====
  out.push(h2('11. Recuperação', 's11'));
  if (!D.s11.length) out.push(p(!X.nNC ? 'Não há recuperação a indicar, porque nenhuma manifestação foi registrada.' : D.hp.some(x => ['conf', 'prov'].includes(x.h.st)) ? 'A recuperação ainda não foi definida neste laudo.' : 'Não há recuperação a indicar enquanto a causa não estiver definida.'));
  else if (D.trs.length) out.push(p('O reparo só dura se a causa for resolvida antes. Por isso, a ordem dos serviços é parte da recuperação.'));
  if (D.tit('s11-1')) out.push(h3(D.tit('s11-1'), 's11-1'), K.faixa(X, 'Fazer agora', frase(J.imed)));
  if (D.tit('s11-2')) {
    out.push(h3(D.tit('s11-2'), 's11-2'));
    if (D.trs.length) out.push(p(`Execute nesta ordem: ${lista(D.trs.map(x => `${x.cod} (${minuscula(x.t.t)})`))}. Só passe para a etapa seguinte depois de conferir o resultado da anterior.`), ...(D.passos ? D.trs.map(x => K.cartaoTrat(X, x)) : [K.tabelaTrat(X, D.trs)]));
    if (cheio(J.trExtra)) out.push(p([B('Orientação complementar: '), frase(J.trExtra)]));
  }
  if (D.tit('s11-3')) out.push(h3(D.tit('s11-3'), 's11-3'), p('Os materiais são indicados pelo tipo técnico, sem marca. Exija do fornecedor a ficha técnica e siga o preparo, o consumo e o tempo de cura que ela indica.'), ...K.tabelaMateriais(X, D.trs));
  if (D.tit('s11-4')) out.push(h3(D.tit('s11-4'), 's11-4'), p('Estes reparos são comuns, mas não resolvem este caso ou podem aumentar o dano:'), tabela([62 * MM, '*'], [[th('O que evitar'), th('Por quê')], ...(J.nr || []).filter(k => NAO_REC[k]).map(k => [T(NAO_REC[k][0], { bold: true }), NAO_REC[k][1]]), ...(cheio(J.nrExtra) ? [[T('Outro', { bold: true }), frase(J.nrExtra)]] : [])]));
  if (D.tit('s11-5')) {
    out.push(h3(D.tit('s11-5'), 's11-5'), p(D.hp.length && !D.hp.some(x => ['prov', 'aberta'].includes(x.h.st)) ? 'Nenhuma causa ficou em aberto. Estas verificações ajudam a medir a extensão do dano ou a conferir o reparo:' : 'O que ainda precisa ser verificado para confirmar as causas prováveis ou resolver as que estão em aberto:'),
      ...K.tabelaEnsaios(X, (J.inv || []).map(k => [k, D.hp.filter(x => ['prov', 'aberta'].includes(x.h.st) && (hipotese(x.h.k)?.en || []).includes(k)).map(x => x.cod)]), 'Causas'));
    if (cheio(J.invExtra)) out.push(p(frase(J.invExtra)));
  }
  if (D.tit('s11-6')) {
    const linhas = [1, 2, 3, 0].flatMap(k => { const g = D.pl.filter(x => x.p === k); return g.length ? [K.linhaGrupo(X, 6, k ? { columns: [{ width: 'auto', stack: [tag(`p${k}`)] }, { width: '*', text: PATAMARES[k], fontSize: 8.6, color: C.texto2, margin: [0, 0.8, 0, 0] }], columnGap: 6 } : K.tituloGrupo(X, 'Prioridade a definir')),
      ...g.map(x => [T(x.num, { ...ct, bold: true, color: C.terra }), x.n.titulo || '—', x.amb ? X.nomeA(x.amb) : '—', T(x.gut ? String(x.gut) : '—', ct), T(A.textoPrazoDe(v, x.n, X.hoje()), { ...ct, bold: x.p === 1 || !!A.limiteDe(v, x.n, X.hoje())?.venc }), T(D.hp.filter(y => y.h.st !== 'desc' && (y.h.ncs || []).includes(x.n.id)).map(y => y.cod).join(' · ') || '—', ct)])] : []; });
    out.push(h3(D.tit('s11-6'), 's11-6'), p(`A prioridade mostra o que tratar primeiro. Os três níveis seguem os patamares de urgência da ABNT NBR 16747, usados aqui como critério técnico, e cada um tem um prazo máximo: ${textoPrazo(TETO[1]).replace(/^Até /, '')}, ${textoPrazo(TETO[2]).replace(/^Até /, '')} e ${textoPrazo(TETO[3]).replace(/^Até /, '')}. O GUT multiplica as notas de gravidade, urgência e tendência, de 1 a 5, e só ordena os serviços dentro do mesmo nível. ${K.contaPrazo(X, D.rv)}`),
      tabela([13 * MM, '*', 31 * MM, 9 * MM, (D.rv ? 21 : 19) * MM, 21 * MM], [[th('Ficha', ct), th('Manifestação'), th('Local'), th('GUT', ct), th('Prazo', ct), th('Causa', ct)], ...linhas], { extra: { fontSize: 10 } }));
  }

  // ===== 12. QUESITOS =====
  if (D.qs.length) out.push(h2('12. Resposta aos quesitos', 's12'), ...D.qs.map((x, i) => K.caixa(X, K.topoCaixa(X, '', `Quesito ${i + 1}`), [{ stack: [T(x.p.trim(), { italics: true, margin: [0, 0, 0, 4] }), T([B('Resposta: '), cheio(x.r) ? frase(x.r) : 'sem resposta registrada.'])] }], { alt: K.altTxt(x.p + x.r, LARG - 16, 10.5) })));

  // ===== CONCLUSÃO =====
  out.push(h2(`${D.co}. Conclusão`, 'sc'));
  if (D.ob.length) out.push(tabela([10 * MM, 58 * MM, '*'], [[th('Nº', ct), th('Objetivo'), th('Resposta')], ...D.ob.map((o, i) => [T(String(i + 1), { ...ct, bold: true, color: C.terra }), `${semPonto(o.t)}.`, T(O.respostaDe(v, o) || 'Sem resposta registrada.', { bold: false })])]));
  const princ = D.hp.filter(x => ['conf', 'prov'].includes(x.h.st));
  if (princ.length) out.push(K.tabelaV(X, [14, '*', 32], [['Nº', 1], [princ.length > 1 ? 'Causas' : 'Causa'], ['Situação', 1]], princ.map(({ h, cod }) => [K.codigo(X, cod), T(h.t || '—', { bold: true }), centro([tag(TAGH[h.st])])])));
  out.push(...A.conclusaoDe(v).map(t => p(t)), K.notaBox(X, 'Depois do reparo, acompanhe o local por um período seco e um chuvoso e guarde as fotos com data. Se o dano voltar, aumentar ou aparecer em outro ponto, chame um profissional antes de refazer o acabamento.'),
    X.encerramento(`${D.en}. Encerramento`, 'se'));
  return out;
}
