// Vistoria para compra de imóvel usado: textos, sumário e seções do PDF. Base: ABNT NBR 13752 (vistoria e comparação com os documentos). Textos próprios.
// Quem lê está decidindo uma compra: o que pesa na decisão vem primeiro. O documento não avalia o preço nem recomenda comprar ou desistir.
// As peças de layout vêm do pdf.js no objeto X; as que servem também aos outros laudos técnicos estão em pdftec.js.
import { QUANDO, PORTES, AREAS, HISTORICO, HIST_COND, OCUPACAO, FASES, emCond } from './roteiro-compra.js';
import { criterio, patamar } from './roteiro-inspecao.js';
import { comVisita, fraseResultado } from './revisao.js';
import { listaClara, palavra, Palavra } from './laudo.js';
import * as A from './analise.js';
import * as Q from './compra.js';
import * as K from './pdftec.js';
import { quemFoi } from './idas.js';
import * as REV from './pdfrevisao.js';

const { cheio, ponto, frase, minuscula } = K;

const BASE = {
  capa: 'Vistoria para\nCompra de Imóvel', curto: 'Vistoria para Compra de Imóvel', tipoCtrl: 'Vistoria para compra de imóvel usado (ABNT NBR 13752:2024)',
  obj: 'o imóvel', objDe: 'do imóvel', amb: 'local', ambs: 'locais', termo: 'ocorrência', termos: 'ocorrências', execRot: 'Vendedor', execDe: 'do vendedor',
  rotulos: { c: 'SEM PROBLEMA APARENTE', nc: 'COM OCORRÊNCIA', na: 'NÃO VERIFICADO', in: 'NÃO EXISTE' },
  sub: () => 'Estado do imóvel, prioridade dos reparos e o que esclarecer com o vendedor',
};
export const perfil = v => ({ ...BASE, sobre: `${palavra(v).toUpperCase()} TÉCNICO DE`, nome: `${Palavra(v)} Técnico de Vistoria para Compra de Imóvel` });
const ender = X => [X.im.endereco, X.im.cidade].filter(cheio).map(X.semPonto).join(' – ');
const nomeIm = X => [X.semPonto(X.im.empreendimento), X.semPonto(X.im.unidade)].filter(cheio).join(' · ') || X.semPonto(X.im.endereco) || '—';
export const capa = X => ({ rot: 'IMÓVEL VISTORIADO', nome: nomeIm(X), linhas: [cheio(X.im.empreendimento) || cheio(X.im.unidade) ? ender(X) : X.im.cidade, X.nomeC && `Contratante: ${X.nomeC}`] });
export const cabecalho = X => (nomeIm(X) === '—' ? '' : nomeIm(X));

// o que existe neste documento e a numeração dos itens
function partes(X) {
  const { v } = X, C = v.compra, pl = A.planoDeAcao(v), trs = A.tratamentos(v), ens = new Map(), passos = v.opcionais?.passos === true;
  for (const x of pl) for (const id of x.n.tec?.ens || []) ens.set(id, [...(ens.get(id) || []), x.num]);
  const rv = comVisita(v), imed = pl.filter(x => cheio(x.n.tec?.imed)), mat = passos ? K.materiaisDe(trs) : [], custo = Q.somaCusto(pl), nv = Q.naoVerificados(v), dif = (C.conf || []).filter(x => cheio(x.o)), mud = (C.mud || []).filter(x => cheio(x.t));
  const hist = HISTORICO.filter(([k]) => cheio(C.anam?.[k])), cond = emCond(v) ? HIST_COND.filter(([k]) => cheio(C.anam?.[k])) : [], areas = AREAS.filter(([k]) => Q.lerArea(C.areas?.[k]) > 0);
  const num = (n, l) => l.filter(x => x[2]).map((x, i) => ({ id: x[0], t: `${n}.${i + 1} ${x[1]}` }));
  const s4 = num(4, [['s4-1', 'Histórico informado', true], ['s4-2', 'Condomínio', cond.length]]), s6 = num(6, [['s6-1', 'Documentos', true], ['s6-2', 'Áreas', areas.length], ['s6-3', 'Diferenças entre o imóvel e os documentos', dif.length]]);
  const s7 = num(7, [['s7-1', 'Croqui de localização das ocorrências', X.temCq], ['s7-r', 'Resultado da revistoria', rv], ['s7-2', 'Situação por local', true], ['s7-3', 'Situação de cada sistema', true], ['s7-4', 'O que não foi possível verificar', true]]);
  const s9 = num(9, [['s9-1', 'Medidas imediatas', imed.length], ['s9-2', 'Lista de reparos', pl.length], ['s9-3', 'Orientações para os serviços', trs.length], ['s9-4', 'Materiais: o que especificar', mat.length], ['s9-5', 'Ensaios e avaliações recomendados', ens.size]]);
  const fim = [['s10', 'Mudanças pretendidas', mud.length], ['s11', Q.tituloPassos(v), true], ['s12', 'Conclusão', true], ['s13', 'Encerramento', true]].filter(x => x[2]).map((x, i) => ({ id: x[0], t: `${10 + i}. ${x[1]}` }));
  const todos = [...s4, ...s6, ...s7, ...s9, ...fim], acha = id => todos.find(x => x.id === id)?.t || '';
  return { rv, pl, trs, passos, ens: [...ens], imed, custo, nv, dif, mud, hist, cond, areas, s4, s6, s7, s9, fim, tit: acha, item: id => acha(id).split(' ')[0].replace(/\.$/, '') };
}
const semOcorrencia = X => (!X.nVer ? 'Nenhum item foi verificado. Por isso, não há constatações a apresentar.' : `Não foi constatado problema aparente ${X.nVer === 1 ? 'no único item verificado' : `nos ${X.nVer} itens verificados`}${X.nNA ? `. ${X.pl(X.nNA, 'item não pôde ser verificado', 'itens não puderam ser verificados')} (item 7)` : ''}.`);

export const apresentacao = X => { const D = partes(X), doc = palavra(X.v); return `O presente ${doc} apresenta o resultado da vistoria do imóvel identificado no item 1, feita em ${K.datasVist(X)} a pedido de quem ${X.v.compra.fase === 'assinado' ? 'o comprou' : 'pretende comprá-lo'}. Ele descreve o estado do imóvel, registra cada ocorrência com foto e indica quando resolver e o tamanho do serviço. A lista de reparos está no item 9; o que não foi possível verificar, no item ${D.item('s7-4')}; e a conclusão, no item ${D.item('s12')}.`; };
// primeira folha: o que pesa na decisão
export function resumo(X) {
  const { v, MM, pl } = X, D = partes(X), por = k => D.pl.filter(x => x.p === k), l = por(1).length ? por(1) : D.pl, E = Q.estadoSistemas(v), g = k => E.filter(x => x.st === k).map(x => minuscula(x.nome)), R = Q.docsCompra(v), ar = Q.resumoAreas(v), nomes = s => frase(listaClara(s)).replace(/\.$/, '');
  const linhas = [D.rv && v.ncs.length && ['Revistoria', `${frase(fraseResultado(v)).replace(/\.$/, '')} (item ${D.item('s7-r')}).`], g('sist').length && ['Troca do sistema', `${nomes(g('sist'))} (item ${D.item('s7-3')}).`], g('inv').length && ['Investigar antes', `${nomes(g('inv'))} (item ${D.item('s9-5') || D.item('s7-3')}).`],
    D.custo.com && ['Custo de referência', `${Q.textoCusto(D.custo)}${D.custo.com < D.custo.tot ? `, somando ${D.custo.com} das ${D.custo.tot} ocorrências` : ''}. Não é orçamento (item ${D.item('s9-2')}).`],
    (R.rec.length || v.docsNenhum) && ['Documentos', `${R.rec.length ? `${R.rec.length} de ${R.todos.length} recebidos` : 'Nenhum recebido'}${D.dif.length ? `; ${pl(D.dif.length, 'diferença encontrada', 'diferenças encontradas')} em relação ao imóvel` : ''} (item 6).`], ar && ['Área', `${ar.replace(/\.$/, '')} (item ${D.item('s6-2')}).`],
    D.nv.length && ['Não verificado', `${pl(D.nv.length, 'ponto', 'pontos')}, com o motivo e como completar (item ${D.item('s7-4')}).`], D.mud.length && ['Mudanças pretendidas', `${pl(D.mud.length, 'mudança analisada', 'mudanças analisadas')} (item ${D.item('s10')}).`]].filter(Boolean);
  const top = l.slice(0, linhas.length > 5 ? 5 : 6);   // tudo cabe na folha da apresentação
  return [X.h3(`Resumo do ${palavra(v)}`, undefined, false), { columns: [X.card(D.pl.length, D.rv ? 'a resolver' : D.pl.length === 1 ? 'ocorrência' : 'ocorrências'), ...[1, 2, 3].map(k => X.card(por(k).length, minuscula(QUANDO[k][0]), k === 1))], columnGap: 3 * MM, margin: [0, 2, 0, 9] },
    ...(top.length ? [K.tabelaV(X, [14, '*', 42, 35], [['Ficha', 1], [por(1).length ? 'O que resolver antes de ocupar' : 'O que resolver'], ['Local'], ['Serviço', 1]], top.map(x => [K.codigo(X, x.num), x.n.titulo || '—', x.amb ? X.nomeA(x.amb) : '—', K.cel(X, Q.nomePorte(x.n) || 'A definir')]))] : [X.p(D.rv && v.ncs.length ? 'Não resta ocorrência a resolver entre as registradas.' : semOcorrencia(X))]),
    ...(l.length > top.length ? [X.p(`A lista continua no item ${D.item('s9-2')}, com ${pl(l.length - top.length, 'outro registro', 'outros registros')}${por(1).length ? ' a resolver antes de ocupar' : ''}.`)] : []),
    ...K.quadroResumo(X, linhas)];
}

export const legenda = X => [
  ['OC-01, OC-02…', `Ocorrência: tudo o que precisa de reparo, de documento ou de investigação. O número é o mesmo na ficha${X.temCq ? ', no croqui' : ''} e na lista de reparos.`],
  ['T-01, T-02…', 'Serviço recomendado, descrito no item 9 e citado nas fichas.']];
export const status = () => [
  [['c'], 'Item verificado, sem problema aparente na data da vistoria.'],
  [['nc'], 'Item que precisa de reparo, de documento ou de investigação; descrito em ficha.'],
  [['na'], 'Item que existe, mas não pôde ser verificado. O motivo está no item 7.'],
  [['in'], 'Item que não existe no local.']];   // quando resolver está explicado no item 5.2

export function sumario(X) {
  const D = partes(X), sub = l => l.map(x => [x.t, x.id, 2]);
  return K.sumarioCurto([['Folha de controle e legenda', 'controle', 1], ['1. Identificação', 's1', 1], ...(X.fotosImovel.length ? [['1.1 Fotos gerais do imóvel', 's1-1', 2]] : []), ['2. Objetivo e finalidade', 's2', 1], ['3. Pressupostos, ressalvas e condições limitantes', 's3', 1],
    ['4. O imóvel', 's4', 1], ...sub(D.s4), ['5. Metodologia', 's5', 1], ['5.1 Como a vistoria foi feita', 's5-1', 2], ['5.2 Quando resolver', 's5-2', 2], ['5.3 Tamanho do serviço', 's5-3', 2], ['5.4 Equipamentos', 's5-4', 2], ['5.5 Normas e referências', 's5-5', 2],
    ['6. Documentos e áreas', 's6', 1], ...sub(D.s6), ['7. Quadro-resumo', 's7', 1], ...sub(D.s7), ['8. Fichas das ocorrências', 's8', 1], ...X.ncsPorAmb.map((x, i) => [`8.${i + 1} ${X.nomeA(x.a)}`, `s8-${i + 1}`, 2]),
    ['9. Reparos', 's9', 1], ...sub(D.s9), ...D.fim.map(x => [x.t, x.id, 1])], 's8-');
}

// ---------- ficha ----------
export const tags = n => { const p = patamar(n); return [p ? `q${p}` : 'nc']; };
export const dados = (X, n) => ({ a: A.nomeSis(n) ? [X.dt('Sistema'), X.T(`${A.nomeSis(n)}.`)] : [], b: [X.dt('Descrição'), X.T(K.descricaoFicha(n)), ...K.quadroMedidas(X, n)] });
export function analise(X, n) {
  const { T, MM, C, dt, v } = X, t = A.tecDe(n), p = patamar(n), cs = A.causasDe(n), trs = A.codTratamentos(v, t.trs), esq = [], dir = [], ens = t.ens.map(K.ensaio).filter(Boolean), custo = Q.textoCusto(Q.custoDe(n)), po = PORTES[Q.porteDe(n)];
  const causas = [...cs.map(c => [T(`${c.t}. `, { bold: true }), ponto(c.m)]), ...(cheio(t.causaTxt) ? [ponto(t.causaTxt)] : [])];
  if (trs.length || cheio(t.rec)) esq.push(dt('O que fazer'), ...trs.map(x => ({ columns: [{ width: 24, text: x.cod, bold: true, color: C.terra }, { width: '*', text: x.t.t }], columnGap: 3, margin: [0, 0, 0, 1.4] })), ...(cheio(t.rec) ? [T(frase(t.rec))] : []));
  if (ens.length) esq.push(dt('Avaliação ou ensaio recomendado'), T(frase(ens.map(e => minuscula(e.t)).join('; '))));
  if (cheio(t.conseq)) esq.push(dt('Se nada for feito'), T(ponto(t.conseq)));
  if (causas.length) dir.push(dt('Causas prováveis, a confirmar'), K.pontos(X, causas));
  if (cheio(n.requisito)) dir.push(dt('Normas'), T(ponto(n.requisito)));
  const q = K.quadros(X, [['Quando resolver', p ? QUANDO[p][0] : 'A definir', 34 * MM], ['Por quê', p ? `${criterio(t.pc).t}.` : 'A definir'], ['Tamanho do serviço', po ? po[0] : 'A definir', 36 * MM], ...(custo ? [['Custo de referência', custo, 36 * MM]] : [])]);
  const meio = esq.length && dir.length, w = (X.LARG - 16 - 5 * MM) / 2, soma = l => l.reduce((s, x) => s + K.altTxt(x, meio ? w : X.LARG - 16), 0);
  const alt = 100 + Math.max(soma([...trs.map(x => x.t.t), t.rec, ens.map(e => e.t).join('; '), t.conseq]), soma([...cs.map(c => c.t + c.m), t.causaTxt, n.requisito])) + K.altTxt(t.imed, X.LARG - 20);
  return { alt, stack: [q, ...(cheio(t.imed) ? [K.faixa(X, 'Fazer agora', t.imed)] : []), ...(t.antes ? [K.faixa(X, Q.tituloPassos(v) === 'Antes de assinar' ? 'Antes de assinar' : 'Com o vendedor', 'Esclarecer este ponto com o vendedor, por escrito')] : []),
    ...(esq.length || dir.length ? [{ columns: [...(esq.length ? [{ width: '*', stack: esq }] : []), ...(dir.length ? [{ width: '*', stack: dir }] : [])], columnGap: 5 * MM }] : [])] };
}

// ---------- seções ----------
const TAG_SIS = { sist: 'e1', parc: 'e2', pont: 'e3', inv: 'e4', doc: 'e5', reg: 'nc', ok: 'c', nao: 'na' };
export function corpo(X) {
  const { v, P, vi, im, ti, C, MM, p, ul, h2, h3, T, th, tabela, kv, tag, centro, pl, semPonto } = X;
  const G = v.compra, D = partes(X), out = [], B = t => T(t, { bold: true }), ct = { alignment: 'center' }, doc = palavra(v), nome = (l, k) => l.find(x => x[0] === k)?.[1] || '', cond = emCond(v), ass = G.fase === 'assinado';

  // ===== 1. IDENTIFICAÇÃO =====
  out.push(h2('1. Identificação', 's1'),
    p(`${K.contratante(X, 'do imóvel')} solicitou a elaboração do presente ${P.nome}, referente ao imóvel identificado abaixo.`),
    kv([['Contratante', X.nomeC || '—'], ['Imóvel', nomeIm(X)], ['Endereço', ender(X) || '—'], ['Vistoria', K.datasVist(X)], ...(cheio(quemFoi(X.v)) ? [['Acompanhantes', X.inicialMai(semPonto(quemFoi(X.v)))]] : []), ...(cheio(vi.equipe) ? [['Equipe da vistoria', semPonto(vi.equipe)]] : []), ...(G.fase ? [['Fase da compra', nome(FASES, G.fase)]] : [])]));
  if (X.fotosImovel.length) out.push(...X.comTitulo(h3('1.1 Fotos gerais do imóvel', 's1-1'), X.blocoFotos(X.fotosImovel.map((f, i) => ({ im: X.img[X.fid(f)], leg: X.legFoto(i + 1, f) })), v.layFotosImovel || 'auto')));

  // ===== 2. OBJETIVO =====
  out.push(h2('2. Objetivo e finalidade', 's2'),
    p(`O objetivo é descrever o estado técnico do imóvel na data da vistoria; registrar o que precisa de reparo, de documento ou de investigação; indicar quando resolver e o tamanho de cada serviço; e comparar o imóvel com os documentos recebidos${D.mud.length ? '. Inclui também a análise técnica das mudanças que o comprador pretende fazer' : ''}.`),
    p(`A finalidade é dar base técnica para ${ass ? 'planejar os reparos e tratar com o vendedor o que ficou pendente' : 'decidir, negociar e planejar os gastos'}. ${ass ? '' : `O ${doc} não recomenda comprar nem desistir da compra.`}`.trim()),
    ...(cheio(G.preoc) ? [p([B('O que mais preocupa o contratante: '), ponto(minuscula(G.preoc.trim()))])] : []));

  // ===== 3. PRESSUPOSTOS =====
  const falta = [[vi.energia, 'energia elétrica', 'os aparelhos e as instalações elétricas não foram testados'], [vi.agua, 'água', 'as torneiras, as descargas, os ralos e o esgoto não foram testados'], [vi.gas, 'gás', 'os pontos de gás não foram testados']].filter(x => x[0] === false && !(x[1] === 'gás' && !X.ncsOrd.some(n => A.sisDe(n) === 'gas') && !Q.estadoSistemas(v).some(s => s.sis === 'gas')));
  const moveis = G.ocup === 'mobiliado' ? 'O imóvel estava mobiliado. O que ficou atrás ou embaixo de móveis e objetos não foi visto.' : G.ocup === 'ocupado' ? 'O imóvel estava com moradores. O que ficou atrás ou embaixo de móveis e objetos não foi visto.' : '';
  out.push(h2('3. Pressupostos, ressalvas e condições limitantes', 's3'), ul([
    ['A vistoria é visual e se limita às partes ', B('aparentes e acessíveis'), ' na data indicada. Foram feitos só testes de uso, como abrir torneiras, acionar descargas e ligar lâmpadas, sem ensaios, cortes ou desmontagens.'],
    ['Fundação, ferragem, tubulação embutida e o interior de paredes, pisos e forros ', B('não podem ser vistos sem abrir'), '. Não haver sinal aparente não garante que estejam em ordem.'],
    `As causas indicadas são prováveis e orientam o reparo. Este ${doc} não apura quem causou o problema nem quem deve pagar por ele.`,
    ['O tamanho do serviço', ...(D.custo.com ? [' e o custo de referência'] : []), ' servem para negociar e planejar. ', B('Não são orçamento'), ': o valor depende de medição, de projeto, quando houver, e da proposta das empresas.'],
    `Este ${doc} não avalia o preço do imóvel, que é objeto da ABNT NBR 14653, e não verifica a estabilidade da estrutura.`,
    ...(cond ? ['As áreas comuns foram vistas no que interessa ao comprador da unidade. Isso não substitui a inspeção predial do condomínio (ABNT NBR 16747).'] : []),
    'A situação da matrícula, dívidas, impostos e cláusulas do contrato são assuntos jurídicos e não foram analisados.',
    'As informações do vendedor, do corretor e dos moradores foram recebidas de boa-fé e não foram verificadas, salvo quando citadas nas fichas.',
    'O resultado vale para a data da vistoria. O estado do imóvel muda com o tempo e com o uso.', ...X.iaNota]),
    { stack: [h3('Condições desta vistoria', undefined, false), p([...falta.map(x => `No dia, não havia ${x[1]} no imóvel. Por isso, ${x[2]}.`), moveis, K.condicoes(X)].filter(Boolean).join(' '))], unbreakable: true });

  // ===== 4. O IMÓVEL =====
  const med = Q.lerArea(G.areas?.med) > 0, refs = [['Tipo', ti.nome === 'Edifício' ? 'Prédio inteiro' : ti.nome || '—'], ['Construção', cheio(G.ano) ? X.inicialMai(semPonto(G.ano)) : 'Não informada'], ['Na vistoria', nome(OCUPACAO, G.ocup) || 'Não informado'], ['Área', med ? `${semPonto(G.areas.med)} m² (medida na vistoria)` : D.areas.length ? 'Ver item 6.2' : 'Não informada']];
  out.push(h2('4. O imóvel', 's4'), K.kv2(X, refs), h3(D.tit('s4-1'), 's4-1'));
  const quemInf = cheio(G.inf) ? semPonto(G.inf) : 'quem acompanhou a vistoria', linH = l => tabela([58 * MM, '*'], [[th('Assunto'), th('O que foi informado')], ...l.map(([k, , , t]) => [B(t), frase(G.anam[k])])]);
  if (D.hist.length) out.push(p(`Informações de ${quemInf}. Elas não foram verificadas, salvo quando citadas nas fichas.`), linH(D.hist));
  else out.push(p('Não foram obtidas informações sobre reformas, vazamentos ou problemas anteriores. Vale perguntar ao vendedor e guardar a resposta por escrito.'));
  if (D.cond.length) out.push(h3(D.tit('s4-2'), 's4-2'), linH(D.cond));

  // ===== 5. METODOLOGIA =====
  const nLoc = K.locaisVistos(X).length, R = Q.docsCompra(v);
  out.push(h2('5. Metodologia', 's5'), h3('5.1 Como a vistoria foi feita', 's5-1'),
    { ol: [D.hist.length && 'Conversa com quem conhece o imóvel, para levantar o histórico (item 4).', R.rec.length && 'Leitura dos documentos recebidos e comparação com o imóvel (item 6).', 'Vistoria de cada local, com fotos, medidas e testes de uso (itens 7 e 8).', 'Classificação de cada ocorrência: quando resolver e tamanho do serviço (itens 5.2 e 5.3).', D.trs.length && 'Orientação para contratar cada serviço (item 9).', D.mud.length && `Análise das mudanças pretendidas (item ${D.item('s10')}).`, `Lista do que fazer ${ass ? 'a partir de agora' : 'antes de assinar'} e conclusão (itens ${D.item('s11')} e ${D.item('s12')}).`].filter(Boolean).map(t => ({ text: t, margin: [0, 0, 0, 2] })), markerColor: C.terra, margin: [5, 0, 0, 6] },
    p(`A vistoria foi feita em ${K.datasVist(X)}${nLoc ? ` e percorreu ${pl(nLoc, 'local', 'locais')}` : ''}. Cada ocorrência recebeu um número (OC-01, OC-02…), na ordem do percurso, e uma ficha própria.`),
    h3('5.2 Quando resolver', 's5-2'), p('A prioridade vem do efeito do problema, e não do tamanho dele. Os três níveis seguem os patamares de urgência da ABNT NBR 16747, usados aqui como critério técnico:'),
    K.tabelaV(X, [40, '*'], [['Nível', 1], ['Quando se aplica']], [1, 2, 3].map(k => [centro([tag(`q${k}`)]), QUANDO[k][1]])),
    h3('5.3 Tamanho do serviço', 's5-3'), p('Para cada ocorrência, a ficha diz se basta um reparo pontual ou se o sistema inteiro precisa ser trocado:'),
    tabela([46 * MM, '*'], [[th('Tamanho'), th('O que significa')], ...Object.values(PORTES).map(([t, d]) => [B(t), frase(d)])]),
    h3('5.4 Equipamentos', 's5-4'), p(K.textoEquip(X)), ...X.eqBlocos(),
    h3('5.5 Normas e referências', 's5-5'), ul(K.listaNormas(['ABNT NBR 13752', 'ABNT NBR 16747', 'ABNT NBR 5674', 'ABNT NBR 15575', ...(cond ? ['ABNT NBR 16280'] : [])], [...v.ncs.map(n => n.requisito), ...D.trs.map(x => x.t.n), ...D.ens.map(([id]) => K.ensaio(id)?.n)]).map((t, i, l) => `${t}${i === l.length - 1 ? '.' : ';'}`)));

  // ===== 6. DOCUMENTOS E ÁREAS =====
  out.push(h2('6. Documentos e áreas', 's6'), h3(D.tit('s6-1'), 's6-1'));
  if (!R.rec.length && !v.docsNenhum) out.push(p('Não foi registrado quais documentos o vendedor apresentou. Por isso, o imóvel não foi comparado com a matrícula, a planta ou os projetos.'));
  else out.push(p(R.rec.length ? `Foram apresentados ${R.rec.length} dos ${R.todos.length} documentos que ajudam na análise. O quadro mostra o que cada um permitiu conferir e o que ficou em aberto.` : 'Nenhum documento foi apresentado até a emissão. O quadro mostra o que ficou em aberto por isso.'),
    K.tabelaV(X, [62, 28, '*'], [['Documento'], ['Recebido', 1], ['O que permite conferir ou o que ficou em aberto']], [...R.rec, ...R.falta].map(d => { const [s, o] = X.celDoc(d, frase(d.q)); return [d.t, s, o.replace(/([^.—])$/, '$1.')]; })));
  if (D.areas.length) {
    const cmp = Q.compararAreas(v);
    out.push(h3(D.tit('s6-2'), 's6-2'), kv(D.areas.map(([k, t]) => [t, `${semPonto(G.areas[k])} m²`])), ...(cmp.length ? [p([Q.resumoAreas(v), ...cmp.filter(x => !x.muito).map(x => x.t)].filter(Boolean).join(' '))] : []),
      p(cmp.some(x => x.muito) ? 'Diferença acima de 5% precisa ser explicada: pode ser ampliação sem registro ou comparação entre áreas de tipos diferentes (privativa, construída ou total). Peça ao vendedor a origem de cada número.' : 'A comparação só vale entre áreas do mesmo tipo: privativa, construída ou total. A medição serve para conferência e não substitui levantamento cadastral.'));
  }
  if (D.dif.length) {
    const fichaDe = x => { const n = v.ncs.find(y => y.id === x.nc); return n ? ` (ficha ${X.nums[n.id]})` : ''; };
    out.push(h3(D.tit('s6-3'), 's6-3'), tabela([38 * MM, '*', '*', 44 * MM], [[th('Diferença'), th('Nos documentos'), th('No local'), th('O que fazer')], ...D.dif.map(x => [B(semPonto(x.o)), cheio(x.d) ? frase(x.d) : '—', cheio(x.l) ? frase(x.l) : '—', `${cheio(x.ef) ? semPonto(X.inicialMai(x.ef.trim())) : 'Esclarecer com o vendedor'}${fichaDe(x)}.`])]),
      p('Alteração sem registro pode dificultar o financiamento, a venda futura e o seguro. A regularização depende da prefeitura, do cartório e, quando houver, do condomínio.'));
  }

  // ===== 7. QUADRO-RESUMO =====
  const por = k => D.pl.filter(x => x.p === k).length, E = Q.estadoSistemas(v);
  out.push(h2('7. Quadro-resumo', 's7'), p('Resumo do que foi verificado. Os detalhes de cada ocorrência estão nas fichas do item 8.'),
    { columns: [X.card(nLoc, nLoc === 1 ? 'local vistoriado' : 'locais vistoriados'), X.card(X.nVer, X.nNA ? `de ${X.nPrev} itens verificados` : X.nVer === 1 ? 'item verificado' : 'itens verificados'), ...[1, 2, 3].map(k => X.card(por(k), minuscula(QUANDO[k][0]), k === 1))], columnGap: 3 * MM, margin: [0, 2, 0, 10] },
    ...X.croquiNoQuadro(), ...(D.rv ? [h3(D.tit('s7-r'), 's7-r'), ...REV.capitulo(X)] : []), h3(D.tit('s7-2'), 's7-2'), K.tabelaLocais(X, ['Com ocorrência', 'Não verificados'], 24), ...K.fotosLocais(X),
    h3(D.tit('s7-3'), 's7-3'));
  if (E.length) out.push(p(`A situação de cada sistema é a da ocorrência que pede o maior serviço.${E.some(s => s.st === 'inv') ? ' A que depende de investigação vem antes do reparo pontual, porque o tamanho do serviço ainda não é conhecido.' : ''}`), K.tabelaV(X, ['*', 44, 28, 20], [['Sistema'], ['Situação', 1], ['Fichas', 1], ['Itens não vistos', 1]], E.map(s => [s.nome, centro([tag(TAG_SIS[s.st])]), K.cel(X, s.fichas.map(x => x.num).join(' · ') || '—'), K.cel(X, s.nao || '—')])));
  else out.push(p('Nenhum sistema foi verificado.'));
  out.push(h3(D.tit('s7-4'), 's7-4'));
  if (D.nv.length) out.push(p('A situação dos pontos abaixo continua desconhecida. O quadro diz por que não foi possível verificar e como completar.'),
    K.tabelaV(X, ['*', 58, 48], [['O que ficou sem verificar'], ['Onde e por quê'], ['Como completar']], D.nv.map(x => [ponto(x.o).replace(/\.$/, ''), frase([listaClara(x.locais), x.mot.join(', ')].filter(cheio).join(': ')) || '—', cheio(x.como) ? frase(x.como) : '—'])));
  out.push(p(`${D.nv.length ? 'Além desses pontos, a' : 'Todos os itens previstos foram verificados. Mesmo assim, a'} fundação, a ferragem, a tubulação embutida e o interior de paredes, pisos e forros só podem ser vistos com abertura ou ensaio.`));

  // ===== 8. FICHAS =====
  out.push({ ...h2('8. Fichas das ocorrências', 's8'), headlineLevel: 3 });
  if (!X.ncsOrd.length) out.push(p(semOcorrencia(X)));
  else out.push(p(`Cada ficha mostra o local, o que foi constatado, quando resolver, o tamanho do serviço e o que fazer. ${D.rv ? 'O resultado da revistoria vem logo abaixo da ficha. ' : ''}${D.trs.length ? `Os códigos T-01, T-02… são explicados no item ${D.item('s9-3')}.` : ''}`.trim()));
  const fichas = []; X.fichas('8', a => X.nomeA(a), fichas); out.push(...fichas);

  // ===== 9. REPAROS =====
  out.push({ ...h2('9. Reparos', 's9'), headlineLevel: 3 });
  if (!D.pl.length) out.push(p(D.rv && v.ncs.length ? `O que foi indicado no ${doc} anterior foi resolvido.` : !X.nVer ? 'Sem itens verificados, não há como indicar reparos.' : `Não há reparo a indicar${X.nNA ? ' para os itens verificados' : ''}.`));
  if (D.imed.length) out.push(h3(D.tit('s9-1'), 's9-1'), p(`Providências para tomar logo, antes do reparo definitivo. Enquanto o imóvel não for entregue, elas cabem a quem o está usando${D.imed.some(x => Q.doCond(v, x)) ? '. Nas áreas comuns, cabem ao condomínio' : ''}:`), tabela([14 * MM, 46 * MM, '*'], [[th('Ficha', ct), th('Local'), th('O que fazer agora')], ...D.imed.map(x => [T(x.num, { ...ct, bold: true, color: C.terra }), x.amb ? X.nomeA(x.amb) : '—', ponto(x.n.tec.imed)])]));
  if (D.pl.length) {
    const cu = D.custo.com > 0, cols = cu ? 5 : 4, linhas = [1, 2, 3, 0].flatMap(k => { const g = D.pl.filter(x => x.p === k); return g.length ? [K.linhaGrupo(X, cols, k ? { columns: [{ width: 'auto', stack: [tag(`q${k}`)] }, { width: '*', text: QUANDO[k][1], fontSize: 8.6, color: C.texto2, margin: [0, 0.8, 0, 0] }], columnGap: 6 } : K.tituloGrupo(X, 'Prioridade a definir')),
      ...g.map(x => [T(x.num, { ...ct, bold: true, color: C.terra }), { stack: [x.n.titulo || '—', ...(x.amb ? [T(X.nomeA(x.amb), { fontSize: 8.6, color: C.cinza })] : [])] }, Q.nomePorte(x.n) || 'A definir', ...(cu ? [T(Q.textoCusto(Q.custoDe(x.n)) || '—', ct)] : []), T(A.codTratamentos(v, x.n.tec?.trs).map(y => y.cod).join(' · ') || '—', ct)])] : []; });
    out.push(h3(D.tit('s9-2'), 's9-2'), p(`${D.rv ? 'A lista traz só o que ainda falta resolver. ' : ''}As ocorrências estão na ordem em que devem ser resolvidas.${cu ? ' O custo é uma ordem de grandeza, para negociar e planejar.' : ''}`),
      tabela([13 * MM, '*', 30 * MM, ...(cu ? [30 * MM] : []), 20 * MM], [[th('Ficha', ct), th('Ocorrência e local'), th('Tamanho'), ...(cu ? [th('Custo', ct)] : []), th('Serviço', ct)], ...linhas], { extra: { fontSize: 10 } }));
    if (cu) {
      const soma = [1, 2, 3, 0].map(k => [k, Q.somaCusto(D.pl.filter(x => x.p === k))]).filter(([, s]) => s.com);
      out.push({ unbreakable: true, stack: [K.tabelaV(X, ['*', 46, 52], [['Quando resolver'], ['Ocorrências com valor', 1], ['Custo de referência', 1]], [...soma.map(([k, s]) => [k ? QUANDO[k][0] : 'A definir', K.cel(X, `${s.com} de ${s.tot}`), K.cel(X, Q.textoCusto(s))]), ...(soma.length > 1 ? [[B('Total'), K.cel(X, `${D.custo.com} de ${D.custo.tot}`, { bold: true }), K.cel(X, Q.textoCusto(D.custo), { bold: true })]] : [])]),
        p(`Valores estimados por quem fez a vistoria, sem medição dos serviços nem consulta de preços. Eles não são orçamento.${D.custo.com < D.custo.tot ? ' As ocorrências sem valor não entram na soma.' : ''}`)] });
    }
  }
  if (D.trs.length) out.push(h3(D.tit('s9-3'), 's9-3'), p('Peça que a empresa confirme as condições no local antes de dar o preço e que apresente a ART ou o RRT quando houver exigência. O que envolve estrutura, gás, eletricidade ou trabalho em altura só pode ser feito por profissional habilitado.'), ...(D.passos ? D.trs.map(x => K.cartaoTrat(X, x)) : [K.tabelaTrat(X, D.trs)]));
  if (D.tit('s9-4')) out.push(h3(D.tit('s9-4'), 's9-4'), p('Os materiais são indicados pelo tipo técnico, sem marca. Exija do fornecedor a ficha técnica e siga o preparo, o consumo e o tempo de cura que ela indica.'), ...K.tabelaMateriais(X, D.trs));
  if (D.ens.length) out.push(h3(D.tit('s9-5'), 's9-5'), p(`Ensaios e avaliações que mostram a causa e o tamanho real do serviço.${ass ? '' : ' O ideal é fazê-los antes de assinar.'}`), ...K.tabelaEnsaios(X, D.ens));

  // ===== MUDANÇAS PRETENDIDAS =====
  if (D.mud.length) out.push(h2(D.tit('s10'), 's10'), p('Resposta técnica para o que o comprador pretende mudar, com base no que foi visto na vistoria e nos documentos recebidos:'),
    K.tabelaV(X, [48, 47, '*'], [['Mudança'], ['Resposta', 1], ['Por quê e o que exige']], D.mud.map(x => [B(semPonto(x.t)), x.r ? centro([tag(`v${x.r}`)]) : K.cel(X, 'Não avaliada'), cheio(x.j) ? frase(x.j) : '—'])),
    p(`Mudança que mexe em estrutura, instalações ou fachada precisa de projeto e de ART ou RRT.${cond ? ' Em condomínio, a obra segue também a ABNT NBR 16280 e a convenção.' : ' Ampliação também precisa de aprovação da prefeitura.'}`));

  // ===== PASSOS, CONCLUSÃO E ENCERRAMENTO =====
  out.push(h2(D.tit('s11'), 's11'), p(ass ? 'Providências recomendadas a partir de agora:' : 'Providências recomendadas antes de fechar o negócio:'), { ol: Q.passosDe(v).map(t => ({ text: t, margin: [0, 0, 0, 3.2] })), markerColor: C.terra, margin: [5, 0, 0, 6] },
    h2(D.tit('s12'), 's12'), ...A.conclusaoDe(v).map(t => p(t)),
    K.notaBox(X, `Guarde este ${doc} com os documentos da compra. Se a entrega demorar, confira nesse dia se o estado do imóvel continua o mesmo. Se surgir trinca nova, estalo, cheiro de gás ou vazamento, chame um profissional.`),
    X.encerramento(D.tit('s13'), 's13'));
  return out;
}
