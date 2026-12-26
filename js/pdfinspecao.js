// Laudo de Inspeção Predial: textos, sumário e seções. Base: ABNT NBR 16747 e Norma de Inspeção Predial do IBAPE (2025). Textos próprios.
// Quem recebe o laudo precisa achar rápido o que fazer, em que ordem e por quê: por isso o plano de ação sai pronto, com prazos e orientações.
// As peças de layout vêm do pdf.js no objeto X; as que servem também à investigação estão em pdftec.js.
import { ORIGENS, PATAMARES, GUT, TETO, textoPrazo, criterio, patamar, produtoGUT, GRUPOS_DOC, MANUT, ROT_MANUT, TIPOLOGIAS, EXPOSICAO, ANAMNESE_INSP, idadeEd, prazoDaLei, textoMeses, ehAuto } from './roteiro-inspecao.js';
import { leiDe, nomeLei, comLei, textoNot, entregarAte, textoGar, resumoGar, disseGar, deveres, assinadoEm } from './autovistoria.js';
import { comVisita, fraseResultado } from './revisao.js';
import { listaClara } from './laudo.js';
import * as A from './analise.js';
import * as K from './pdftec.js';
import * as REV from './pdfrevisao.js';

const { cheio, ponto, frase, minuscula } = K;

export const PERFIL = {
  sobre: 'LAUDO TÉCNICO DE', capa: 'Inspeção\nPredial', nome: 'Laudo Técnico de Inspeção Predial', curto: 'Inspeção Predial', tipoCtrl: 'Inspeção predial (ABNT NBR 16747 e Norma de Inspeção Predial do IBAPE)',
  obj: 'a edificação', objDe: 'da edificação', amb: 'local', ambs: 'locais', termo: 'anomalia', termos: 'anomalias', execRot: 'Responsável legal', execDe: 'do responsável legal',
  rotulos: { c: 'SEM ANOMALIA', nc: 'COM ANOMALIA', na: 'NÃO INSPECIONADO', in: 'INEXISTENTE' },
  sub: () => 'Avaliação da conservação, da manutenção e do uso da edificação, com plano de ação por ordem de prioridade',
};
// a autovistoria é uma inspeção predial com outra finalidade: muda o nome do documento, e o corpo do laudo é o mesmo
export function perfil(v) {
  if (!ehAuto(v)) return PERFIL; const l = leiDe(v);
  return { ...PERFIL, capa: 'Autovistoria\nPredial', nome: 'Laudo Técnico de Autovistoria Predial', curto: 'Autovistoria Predial', tipoCtrl: `Autovistoria predial (${l ? `${l.nome}; ` : ''}ABNT NBR 16747 e Norma de Inspeção Predial do IBAPE)`,
    sub: () => `Avaliação da segurança, da conservação e da manutenção da edificação, exigida ${l ? comLei('pela', l) : 'pela Prefeitura'}` };
}
const ender = X => [X.im.endereco, X.im.cidade].filter(cheio).map(X.semPonto).join(' – ');
const nomeEd = X => X.semPonto(X.im.empreendimento) || X.semPonto(X.im.endereco) || '—';
export const capa = X => ({ rot: 'EDIFICAÇÃO INSPECIONADA', nome: nomeEd(X), linhas: [cheio(X.im.empreendimento) ? ender(X) : X.im.cidade, X.nomeC && `Contratante: ${X.nomeC}`] });
export const cabecalho = X => (nomeEd(X) === '—' ? '' : nomeEd(X));
export const apresentacao = X => `${ehAuto(X.v) ? `O presente laudo apresenta o resultado da autovistoria da edificação identificada no item 1, com vistoria em ${K.datasVist(X)}, para atender ${leiDe(X.v) ? comLei('à', leiDe(X.v)) : 'à exigência da Prefeitura'}. A vistoria segue` : `O presente laudo apresenta o resultado da inspeção predial da edificação identificada no item 1, com vistoria em ${K.datasVist(X)}. A inspeção segue`} a ABNT NBR 16747 e a Norma de Inspeção Predial do IBAPE. Ela avalia a conservação, a manutenção e o uso da edificação, registra as anomalias e falhas constatadas e define a prioridade de cada uma. O que fazer, em ordem de execução, está no item 9. A conclusão está no item 11.`;
// mês da próxima inspeção, contado da vistoria
const proxima = v => { const m = Number(v.inspecao.prox?.meses), d = v.vistoria.data; if (!m || !d) return ''; const x = new Date(`${d}T12:00`); x.setMonth(x.getMonth() + m); return `${String(x.getMonth() + 1).padStart(2, '0')}/${x.getFullYear()}`; };
// sem fichas: a frase se limita ao que foi inspecionado
const semAnomalia = X => (!X.nVer ? 'Nenhum item foi inspecionado. Por isso, não há constatações a apresentar.' : `Não foram constatadas anomalias nem falhas ${X.nVer === 1 ? 'no único item inspecionado' : X.nNA ? `nos ${X.nVer} itens inspecionados` : 'nos itens inspecionados'}${X.nNA ? `. ${X.pl(X.nNA, 'item não foi inspecionado', 'itens não foram inspecionados')} (item 7)` : ''}.`);
// folha da apresentação: quem administra a edificação vê de uma vez o que é mais urgente
export function resumo(X) {
  const { v, MM } = X, au = ehAuto(v), D = partes(X), por = k => D.pl.filter(x => x.p === k), l = por(1).length ? por(1) : D.pl, top = l.slice(0, 7), I = v.inspecao, RD = A.resumoDocs(v), RM = A.resumoManut(v), av = RM.A.length + RM.N.length, ped = RD.resp.filter(x => x.r.s !== 'a').length, nao = A.naoInspecionados(v), px = proxima(v);
  return [X.h3('Resumo do laudo', undefined, false), { columns: [X.card(D.pl.length, D.rv ? 'a corrigir' : D.pl.length === 1 ? 'anomalia ou falha' : 'anomalias e falhas'), ...[1, 2, 3].map(k => X.card(por(k).length, `prioridade ${k}`, k === 1))], columnGap: 3 * MM, margin: [0, 2, 0, 9] },
    ...(top.length ? [K.tabelaV(X, [14, '*', 46, 22], [['Ficha', 1], [por(1).length ? 'O que resolver primeiro' : 'O que resolver'], ['Local'], ['Prazo', 1]], top.map(x => [K.codigo(X, x.num), x.n.titulo || '—', x.amb ? X.nomeA(x.amb) : '—', K.cel(X, A.textoPrazoDe(v, x.n, X.hoje()))]))] : [X.p(D.rv && v.ncs.length ? 'Não resta anomalia nem falha a corrigir entre as registradas.' : semAnomalia(X))]),
    ...(l.length > top.length ? [X.p(`A lista continua no item ${D.item('s9-2')}, com ${X.pl(l.length - top.length, 'outro registro', 'outros registros')}${por(1).length ? ' de prioridade 1' : ''}.`)] : []),
    ...K.quadroResumo(X, [au && ['Segurança e estabilidade', resumoGar(v)], au && entregarAte(v) && ['Notificação', `Entregar à Prefeitura até ${X.dataBR(entregarAte(v))} (item 1).`], D.rv && v.ncs.length && ['Revistoria', `${frase(fraseResultado(v)).replace(/\.$/, '')} (item ${D.item('s7-r')}).`], ped && ['Documentos', RD.pend.length ? `${RD.pend.length} de ${ped} vencidos ou não apresentados (item 6).` : 'Todos apresentados e na validade (item 6).'], av && ['Manutenção', `${X.inicialMai(A.fraseManut(RM.A.length, av))} (item 10).`], I.usoEd?.s && ['Uso', `${I.usoEd.s === 'R' ? 'Regular' : 'Irregular'} (item 10).`],
      nao.length && ['Não inspecionado', `${frase(listaClara(nao.map(s => minuscula(s.nome)))).replace(/\.$/, '')} (item ${D.item('s7-3')}).`], px && ['Próxima inspeção', `Até ${px} (item 11).`]])];
}

export const legenda = X => [
  ['AN-01, AN-02…', X.temCq ? 'Anomalia ou falha. O número é o mesmo na ficha, no plano e no croqui.' : 'Anomalia ou falha. O número é o mesmo na ficha e no plano de ação.'],
  ['T-01, T-02…', 'Tratamento recomendado, explicado no item 9 e citado nas fichas.'],
  ['GUT', 'Notas de gravidade, urgência e tendência, de 1 a 5 (item 5.4).']];
export const status = () => [
  [['c'], 'Item verificado, sem anomalia aparente na data da vistoria.'],
  [['nc'], 'Item com anomalia ou falha, descrita em ficha.'],
  [['na'], 'Item que existe, mas não pôde ser inspecionado. O motivo está no item 7.'],
  [['in'], 'Item que não existe no local.']];   // a prioridade está explicada no item 5.3

// o que existe neste laudo e a numeração dos itens 7 e 9
function partes(X) {
  const { v } = X, pl = A.planoDeAcao(v), trs = A.tratamentos(v), ens = new Map(), passos = v.opcionais?.passos !== false;
  for (const x of pl) for (const id of x.n.tec?.ens || []) ens.set(id, [...(ens.get(id) || []), x.num]);
  const rv = comVisita(v), imed = pl.filter(x => cheio(x.n.tec?.imed)), anam = ANAMNESE_INSP.filter(([k]) => cheio(v.inspecao.anam?.[k])), mat = passos ? K.materiaisDe(trs) : [];
  const num = (n, l) => l.filter(x => x[2]).map((x, i) => ({ id: x[0], t: `${n}.${i + 1} ${x[1]}` }));
  const s7 = num(7, [['s7-1', 'Croqui de localização das anomalias', X.temCq], ['s7-r', 'Resultado da revistoria', rv], ['s7-2', 'Situação por local', true], ['s7-3', 'Sistemas inspecionados e não inspecionados', true]]);
  const s9 = num(9, [['s9-1', 'Medidas imediatas', imed.length], ['s9-2', 'Ordem de execução', pl.length], ['s9-3', 'Orientações técnicas', trs.length], ['s9-4', 'Materiais: o que especificar', mat.length], ['s9-5', 'Ensaios e avaliações recomendados', ens.size]]);
  return { rv, pl, trs, passos, ens: [...ens], imed, anam, s7, s9, tit: id => [...s7, ...s9].find(x => x.id === id)?.t || '', item: id => ([...s7, ...s9].find(x => x.id === id)?.t || '').split(' ')[0] };
}

export function sumario(X) {
  const p = partes(X);
  return K.sumarioCurto([['Folha de controle e legenda', 'controle', 1], ['1. Identificação', 's1', 1], ...(X.fotosImovel.length ? [['1.1 Fotos gerais da edificação', 's1-1', 2]] : []), ['2. Objetivo e finalidade', 's2', 1], ['3. Pressupostos, ressalvas e condições limitantes', 's3', 1],
    ['4. Descrição da edificação', 's4', 1], ['4.1 Características dos sistemas', 's4-1', 2], ['4.2 Histórico informado', 's4-2', 2],
    ['5. Metodologia', 's5', 1], ['5.1 Etapas da inspeção', 's5-1', 2], ['5.2 Origem das anomalias e falhas', 's5-2', 2], ['5.3 Prioridade', 's5-3', 2], ['5.4 Ordem dos serviços (GUT)', 's5-4', 2], ['5.5 Equipamentos', 's5-5', 2], ['5.6 Normas e referências', 's5-6', 2],
    ['6. Documentos e análise', 's6', 1], ['7. Quadro-resumo', 's7', 1], ...p.s7.map(x => [x.t, x.id, 2]), ['8. Fichas das anomalias e falhas', 's8', 1], ...X.ncsPorAmb.map((x, i) => [`8.${i + 1} ${X.nomeA(x.a)}`, `s8-${i + 1}`, 2]),
    ['9. Plano de ação', 's9', 1], ...p.s9.map(x => [x.t, x.id, 2]), ['10. Avaliação da manutenção e do uso', 's10', 1], ['11. Conclusão', 's11', 1], ['12. Encerramento', 's12', 1]], 's8-');
}

// ---------- ficha ----------
export const tags = n => { const p = patamar(n); return [p ? `p${p}` : 'nc']; };
export const dados = (X, n) => ({ a: A.nomeSis(n) ? [X.dt('Sistema'), X.T(`${A.nomeSis(n)}.`)] : [], b: [X.dt('Descrição'), X.T(K.descricaoFicha(n)), ...K.quadroMedidas(X, n)] });
export function analise(X, n) {
  const { T, MM, C, dt } = X, t = A.tecDe(n), p = patamar(n), g = produtoGUT(t.gut), cs = A.causasDe(n), trs = A.codTratamentos(X.v, t.trs), esq = [], dir = [], ens = t.ens.map(K.ensaio).filter(Boolean);
  const causas = [...cs.map(c => [T(`${c.t}. `, { bold: true }), ponto(c.m)]), ...(cheio(t.causaTxt) ? [ponto(t.causaTxt)] : [])];
  if (causas.length) esq.push(dt('Causas prováveis, a confirmar'), K.pontos(X, causas));
  if (cheio(t.conseq)) esq.push(dt('Se nada for feito'), T(ponto(t.conseq)));
  if (trs.length || cheio(t.rec)) dir.push(dt('O que fazer'), ...trs.map(x => ({ columns: [{ width: 24, text: x.cod, bold: true, color: C.terra }, { width: '*', text: x.t.t }], columnGap: 3, margin: [0, 0, 0, 1.4] })), ...(cheio(t.rec) ? [T(ponto(t.rec))] : []));
  if (ens.length) dir.push(dt('Avaliação ou ensaio recomendado'), T(frase(ens.map(e => minuscula(e.t)).join('; '))));
  if (cheio(n.requisito)) dir.push(dt('Normas'), T(ponto(n.requisito)));
  const q = K.quadros(X, [['Origem', A.nomeOrigem(t.origem) || 'A classificar', 46 * MM], ['Motivo da prioridade', p ? `${criterio(t.pc).t}.` : 'A definir'], ['GUT', g ? `${t.gut.join(' × ')} = ${g}` : '—', 27 * MM], ['Prazo', A.textoPrazoDe(X.v, n, X.hoje()), comVisita(X.v) ? 30 * MM : 23 * MM]]);
  const colD = 66 * MM, colE = X.LARG - 16 - 5 * MM - colD, soma = (l, w) => l.reduce((s, x) => s + K.altTxt(x, w), 0);
  const alt = 40 + Math.max(soma([...cs.map(c => c.t + c.m), t.causaTxt, t.conseq], colE), soma([...trs.map(x => x.t.t), t.rec, n.requisito, ens.map(e => e.t).join('; ')], colD)) + K.altTxt(t.imed, X.LARG - 20) + 60;
  return { alt, stack: [q, ...(cheio(t.imed) ? [K.faixa(X, 'Fazer agora', t.imed)] : []), ...(esq.length || dir.length ? [{ columns: [...(esq.length ? [{ width: '*', stack: esq }] : []), ...(dir.length ? [{ width: esq.length ? colD : '*', stack: dir }] : [])], columnGap: 5 * MM }] : [])] };
}

// ---------- seções ----------
export function corpo(X) {
  const { v, P, vi, c, im, C, MM, p, ul, h2, h3, T, th, tabela, kv, tag, centro, nota, dataBR, lista, pl, semPonto } = X;
  const I = v.inspecao, D = partes(X), out = [], B = t => T(t, { bold: true }), ct = { alignment: 'center' }, idade = idadeEd(v), pLei = prazoDaLei(v), au = ehAuto(v), lei = au ? leiDe(v) : pLei && !pLei.fora ? pLei.lei : null, not = au && textoNot(v);

  // ===== 1. IDENTIFICAÇÃO =====
  const R = I.resp || {};
  out.push(h2('1. Identificação', 's1'),
    p(`${K.contratante(X, 'da edificação')} solicitou a elaboração do presente ${P.nome} da edificação identificada abaixo.`),
    kv([['Contratante', X.nomeC || '—'], ['Responsável legal', cheio(R.nome) ? `${semPonto(R.nome)}${R.cargo ? ` · ${R.cargo}` : ''}${c.exibirCpf && cheio(R.doc) ? `, ${X.formatarDoc(R.doc)}` : ''}` : 'Não informado'],
      ...(cheio(im.empreendimento) ? [['Edificação', semPonto(im.empreendimento)]] : []), ['Endereço', ender(X) || '—'], ['Vistoria', K.datasVist(X)], ...(cheio(vi.equipe) ? [['Equipe da vistoria', semPonto(vi.equipe)]] : []),
      ...(au && lei ? [['Lei municipal', `${nomeLei(lei)}.${lei.doc ? ` Documento exigido: ${lei.doc}.` : ''}`]] : []), ...(not ? [['Notificação', not]] : []), ...(au && cheio(I.auto.cad) ? [['Cadastro na Prefeitura', `Responsável técnico(a) com o cadastro nº ${semPonto(I.auto.cad).replace(/^n[.ºo°]{0,2}\s*(?=\d)/i, '')}`]] : [])]));
  if (X.fotosImovel.length) out.push(...X.comTitulo(h3('1.1 Fotos gerais da edificação', 's1-1'), X.blocoFotos(X.fotosImovel.map((f, i) => ({ im: X.img[X.fid(f)], leg: X.legFoto(i + 1, f) })), v.layFotosImovel || 'auto')));

  // ===== 2. OBJETIVO =====
  out.push(h2('2. Objetivo e finalidade', 's2'),
    p(`O objetivo é avaliar a edificação na data da vistoria quanto à segurança, ${au ? 'à estabilidade, ' : ''}à habitabilidade e à durabilidade; registrar as anomalias da construção e as falhas de manutenção, de uso e de operação; e classificar cada uma pela prioridade de correção.`),
    ...(au ? [p(`A finalidade é atender ${lei ? comLei('à', lei) : 'à exigência da Prefeitura'}, que pede a vistoria da edificação por profissional habilitado, com laudo e ART ou RRT. É a chamada autovistoria. Tecnicamente, ela é uma inspeção predial e segue a ABNT NBR 16747.`),
      p('O laudo também serve à gestão da edificação: mostra o que precisa ser feito, em que ordem e com que orientação técnica, e é a base para atualizar o programa de manutenção e planejar os gastos.')]
      : [p('A finalidade é apoiar a gestão da edificação. O laudo mostra o que precisa ser feito, em que ordem e com que orientação técnica. Ele serve de base para atualizar o programa de manutenção e planejar os gastos.')]));

  // ===== 3. PRESSUPOSTOS =====
  out.push(h2('3. Pressupostos, ressalvas e condições limitantes', 's3'), ul([
    ['A inspeção é visual e se limita às partes ', B('aparentes e acessíveis'), ' na data da vistoria. Foram feitos apenas testes de simples acionamento, sem ensaios, aberturas ou desmontagens.'],
    ['As causas indicadas são ', B('prováveis'), ': resultam do que foi visto e orientam a correção. A inspeção predial não comprova a causa nem define responsáveis. Quando isso é necessário, deve ser feita investigação ou perícia específica (ABNT NBR 13752).'],
    'Quando a vistoria não permite concluir, o laudo recomenda o ensaio ou a avaliação que falta.',
    au && disseGar(v) ? ['A declaração sobre a segurança e a estabilidade (item 11) ', B('se limita ao que estava aparente e acessível'), ' na data da vistoria e depende das condições escritas nela. O laudo não garante a ausência de problemas ocultos.']
      : ['Este laudo ', B('não atesta'), ' a segurança, a estabilidade ou a habitabilidade da edificação e não garante a ausência de problemas ocultos.'],
    'Este laudo não serve para o recebimento da obra. Também não substitui as inspeções periódicas do programa de manutenção (ABNT NBR 5674) nem os laudos e licenças exigidos por lei, como os de elevadores, para-raios, gás e segurança contra incêndio.',
    'As unidades privativas só foram verificadas quando aparecem no item 7.',
    'As informações e os documentos foram recebidos de boa-fé e considerados verdadeiros.',
    'O resultado vale para a data da vistoria. As condições mudam com o tempo, o uso e a manutenção.',
    'Não fazem parte deste laudo projetos, orçamentos e análise jurídica.', ...X.iaNota]),
    { stack: [h3('Condições desta vistoria', undefined, false), p(K.condicoes(X))], unbreakable: true });

  // ===== 4. DESCRIÇÃO =====
  const expo = EXPOSICAO.find(e => e[0] === I.expo), ni = x => (cheio(x) ? String(x) : 'Não informado'), area = cheio(im.areaMemorial) ? `${im.areaMemorial} m² (informada)` : 'Não informada';
  const tipos = TIPOLOGIAS.filter(([k]) => (I.tip?.[k] || []).length), refs = [['Uso', ni(I.uso)], ['Início da ocupação', ni(I.ocup)], ['Habite-se', ni(I.habite)], ['Idade aproximada', idade === null ? 'Não informada' : pl(idade, 'ano', 'anos')], ['Edificações', ni(I.nEd)], ['Pavimentos', ni(I.nPav)],
    ...(cheio(I.nTipo) ? [['Andares-tipo', I.nTipo]] : []), ...(cheio(I.nSub) ? [['Subsolos', I.nSub]] : []), ['Unidades', ni(I.nUn)], ['Área construída', area], ...(cheio(I.nElev) ? [['Elevadores', I.nElev]] : []), ...(cheio(I.vagas) ? [['Vagas', I.vagas]] : []), ...(expo ? [['Ambiente em volta', expo[1]], ['Agressividade ambiental', `Classe ${expo[2]} (ABNT NBR 6118)`]] : [])];
  out.push(h2('4. Descrição da edificação', 's4'), p(`${X.inicialMai(A.artNome(im.empreendimento))} fica na ${ender(X) || '__________'}. Os dados abaixo foram informados pelo responsável ou constatados na vistoria.`), K.kv2(X, refs),
    h3('4.1 Características dos sistemas', 's4-1'));
  if (tipos.length) out.push(tabela([46 * MM, '*'], [[th('Sistema'), th('Como é na edificação')], ...tipos.map(([k, t]) => [T(t, { bold: true }), frase(I.tip[k].map((x, i) => (i ? minuscula(x) : x)).join(', '))])]));
  else out.push(p('As características dos sistemas não foram informadas.'));
  if (cheio(I.tipObs)) out.push(p(ponto(I.tipObs)));
  out.push(h3('4.2 Histórico informado', 's4-2'));
  if (D.anam.length) out.push(p(`Informações prestadas por ${cheio(R.nome) ? semPonto(R.nome) : 'quem responde pela edificação'}. Elas não foram verificadas, salvo quando citadas nas fichas.`), tabela([52 * MM, '*'], [[th('Assunto'), th('O que foi informado')], ...D.anam.map(([k, t]) => [T(t, { bold: true }), frase(I.anam[k])])]));
  else out.push(p('Não foram prestadas informações sobre reclamações, reparos anteriores, acidentes ou obras previstas.'));

  // ===== 5. METODOLOGIA =====
  const amTxt = K.amostraTxt(X), nLoc = K.locaisVistos(X).length;
  out.push(h2('5. Metodologia', 's5'), h3('5.1 Etapas da inspeção', 's5-1'), p('A inspeção seguiu as etapas indicadas nas normas de inspeção predial:'),
    { ol: [`Entrevista com quem responde pela edificação${A.resumoDocs(v).resp.length ? ' e pedido dos documentos' : ''}.`, A.resumoDocs(v).resp.length && 'Análise dos documentos recebidos e do que falta (item 6).', 'Vistoria dos locais e dos sistemas, com fotos e medidas (itens 7 e 8).', 'Classificação da origem de cada anomalia ou falha (item 5.2).', 'Definição da prioridade e da ordem dos serviços (itens 5.3 e 5.4).', 'Orientação técnica para cada serviço (item 9).', (I.usoEd?.s || A.resumoManut(v).todos.some(x => x.r.s)) && 'Avaliação da manutenção e do uso (item 10).', `Conclusão${I.prox?.meses ? ' e prazo da próxima inspeção' : ''} (item 11).`].filter(Boolean).map(t => ({ text: t, margin: [0, 0, 0, 2] })), markerColor: C.terra, margin: [5, 0, 0, 6] },
    p(`A vistoria foi feita em ${K.datasVist(X)}${nLoc ? ` e percorreu ${pl(nLoc, 'local', 'locais')}` : ''}. Cada anomalia ou falha recebeu um número (AN-01, AN-02…), na ordem do percurso, e uma ficha própria.`), ...(amTxt ? [p(amTxt)] : []),
    h3('5.2 Origem das anomalias e falhas', 's5-2'), p('A anomalia está ligada à construção, ao envelhecimento ou a um fator de fora. A falha está ligada à manutenção, ao uso ou à operação. Cada registro recebeu uma das classificações abaixo:'),
    tabela([56 * MM, '*'], [[th('Origem'), th('O que significa')], ...Object.values(ORIGENS).map(([t, d]) => [T(t, { bold: true }), d])]),
    p('A classificação é técnica e serve para orientar a correção. Ela não aponta culpados nem define quem paga o reparo.'),
    h3('5.3 Prioridade', 's5-3'), p('A prioridade segue os três patamares das normas de inspeção predial:'),
    K.tabelaV(X, [30, '*', 26], [['Patamar', 1], ['Quando se aplica'], ['Prazo máximo', 1]], [1, 2, 3].map(k => [centro([tag(`p${k}`)]), PATAMARES[k], K.cel(X, textoPrazo(TETO[k]).replace(/^Até /, ''))])),
    p('Os patamares vêm da norma. O prazo máximo é uma referência da empresa responsável por este laudo: o serviço pode e deve ser antecipado quando a situação piorar.'),
    h3('5.4 Ordem dos serviços (GUT)', 's5-4'), p('Para ordenar os serviços dentro de cada patamar, a empresa usa a matriz GUT, ferramenta de gestão que não faz parte da norma. Cada registro recebe uma nota de 1 a 5 para gravidade, urgência e tendência. A nota de urgência orienta o prazo, e o produto das três notas ordena os serviços com o mesmo prazo: quanto maior o resultado, antes o serviço deve ser feito.'),
    tabela([16 * MM, '*', '*', '*'], [[th('Nota', ct), ...GUT.map(g => th(g[1]))], ...[5, 4, 3, 2, 1].map(k => [T(String(k), { ...ct, bold: true }), ...GUT.map(g => g[2][k - 1])])]),
    h3('5.5 Equipamentos', 's5-5'), p(K.textoEquip(X)), ...X.eqBlocos(),
    h3('5.6 Normas e referências', 's5-6'), ul(K.listaNormas(['ABNT NBR 16747', 'IBAPE Nacional – Norma de Inspeção Predial (2025)', 'ABNT NBR 5674', 'ABNT NBR 14037', 'ABNT NBR 15575', ...(au && lei?.nor || []), ...(lei ? [au ? nomeLei(lei) : lei.nome] : [])], [...v.ncs.map(n => n.requisito), ...D.trs.map(x => x.t.n), ...D.ens.map(([id]) => K.ensaio(id)?.n)]).map((t, i, l) => `${t}${i === l.length - 1 ? '.' : ';'}`)));

  // ===== 6. DOCUMENTOS =====
  // os pendentes vêm primeiro, com o motivo; os recebidos saem em lista, para o laudo não crescer
  const RD = A.resumoDocs(v), semAp = RD.resp.filter(x => x.r.s === 'a'), pendD = [...RD.pend].sort((a, b) => !!b.d.grave - !!a.d.grave);
  const recTxt = x => { const o = [x.r.val && `válido até ${dataBR(x.r.val)}`, x.r.em && `de ${dataBR(x.r.em)}`, cheio(x.r.obs) && semPonto(x.r.obs)].filter(Boolean).join('; '); return `${minuscula(x.d.t)}${o ? ` (${o})` : ''}`; };
  const linRec = Object.entries(GRUPOS_DOC).map(([g, t]) => [t, RD.ok.filter(x => x.d.g === g)]).filter(x => x[1].length);
  out.push(h2('6. Documentos e análise', 's6'));
  if (RD.resp.length > semAp.length) {
    const ped = RD.resp.length - semAp.length;
    out.push(p(`Os documentos abaixo foram pedidos a quem responde pela edificação. A situação é a da data da ${D.rv ? 'revistoria' : 'vistoria'}.`),
      ...(pendD.length ? [K.tabelaV(X, [50, 31, 19, '*'], [['Documento pendente'], ['Situação', 1], ['Validade', 1], ['Por que é importante']], pendD.map(x => [x.d.t, centro([tag({ Vencido: 'dv', 'Não existe': 'dx' }[x.s.t] || 'dn')]), K.cel(X, x.r.val ? dataBR(x.r.val) : '—'), [frase(x.d.q), x.r.ped && x.r.s === 'n' && `Pedido em ${dataBR(x.r.ped)}.`, cheio(x.r.obs) && frase(x.r.obs)].filter(Boolean).join(' ')]))] : []),
      ...(linRec.length ? [tabela([40 * MM, '*'], [[th('Grupo'), th('Documentos recebidos')], ...linRec.map(([t, l]) => [B(t), frase(l.map(recTxt).join('; '))])])] : []),
      p([B('Análise: '), `de ${pl(ped, 'documento pedido', 'documentos pedidos')}, ${pl(RD.ok.length + RD.venc.length, 'foi apresentado', 'foram apresentados')}${RD.venc.length ? `, ${pl(RD.venc.length, 'dele vencido', 'deles vencidos')}` : ''}${RD.falta.length ? `, e ${pl(RD.falta.length, 'não foi apresentado ou não existe', 'não foram apresentados ou não existem')}` : ''}. ${RD.pend.some(x => x.d.grave) ? `Merecem atenção, por envolverem segurança ou saúde: ${listaClara(RD.pend.filter(x => x.d.grave).map(x => minuscula(x.d.t)))}.` : RD.pend.length ? 'Os documentos pendentes devem ser providenciados e guardados com os registros da manutenção.' : 'Não há pendência de documentos.'}`]));
  } else out.push(p('Não houve pedido de documentos para esta inspeção.'));
  if (semAp.length) out.push(nota(`Não se aplicam a esta edificação: ${listaClara(semAp.map(x => minuscula(x.d.t)))}.`));

  // ===== 7. QUADRO-RESUMO =====
  const por = k => D.pl.filter(x => x.p === k).length;
  out.push(h2('7. Quadro-resumo', 's7'), p('Resumo do que foi verificado. Os detalhes de cada anomalia ou falha estão nas fichas do item 8.'),
    { columns: [X.card(nLoc, nLoc === 1 ? 'local vistoriado' : 'locais vistoriados'), X.card(X.nVer, X.nNA ? `de ${X.nPrev} itens verificados` : X.nVer === 1 ? 'item verificado' : 'itens verificados'), ...[1, 2, 3].map(k => X.card(por(k), D.rv ? `a corrigir, prioridade ${k}` : `prioridade ${k}`, true))], columnGap: 3 * MM, margin: [0, 2, 0, 10] },
    ...X.croquiNoQuadro(), ...(D.rv ? [h3(D.tit('s7-r'), 's7-r'), ...REV.capitulo(X), ...REV.regularizadosTxt(X)] : []), h3(D.tit('s7-2'), 's7-2'), K.tabelaLocais(X, ['Com anomalia', 'Não inspecionados']), ...K.fotosLocais(X));
  const sis = A.sistemas(v), porSis = k => X.ncsOrd.filter(n => A.sisDe(n) === k).map(n => X.nums[n.id]);
  const obsSis = s => { const m = [...s.motivos.map(x => x.toLowerCase()), cheio(I.sisObs?.[s.sis]) ? semPonto(I.sisObs[s.sis]) : ''].filter(Boolean).join('; '); return s.st === 'nao' ? frase(m || 'não verificado na vistoria') : s.st === 'inex' ? '—' : s.NA ? `${pl(s.NA, 'item não inspecionado', 'itens não inspecionados')}${m ? ` (${m})` : ''}.` : cheio(I.sisObs?.[s.sis]) ? frase(I.sisObs[s.sis]) : '—'; };
  out.push(h3(D.tit('s7-3'), 's7-3'), K.tabelaV(X, [56, 32, 26, '*'], [['Sistema'], ['Situação', 1], ['Fichas', 1], ['Observação']],
    sis.map(s => [s.nome, centro([tag({ insp: 'si', nao: 'sn', inex: 'sx' }[s.st])]), K.cel(X, porSis(s.sis).join(' · ') || '—'), obsSis(s)])));
  if (sis.some(s => s.st === 'nao')) out.push(p('A situação dos sistemas não inspecionados é desconhecida. Eles devem ser verificados assim que houver acesso ou condição para isso.'));

  // ===== 8. FICHAS =====
  out.push({ ...h2('8. Fichas das anomalias e falhas', 's8'), headlineLevel: 3 });
  if (!X.ncsOrd.length) out.push(p(semAnomalia(X)));
  else out.push(p(`Cada ficha mostra o local, o que foi constatado, as causas prováveis, a prioridade, o prazo e o que fazer. ${D.rv ? 'O resultado da revistoria vem logo abaixo da ficha. A que foi resolvida não traz mais prazo nem serviço. ' : ''}${D.trs.length ? `Os códigos T-01, T-02… são explicados no item ${D.item('s9-3')}.` : ''}`));
  const fichas = []; X.fichas('8', a => X.nomeA(a), fichas); out.push(...fichas);

  // ===== 9. PLANO DE AÇÃO =====
  out.push({ ...h2('9. Plano de ação', 's9'), headlineLevel: 3 });
  if (!D.pl.length) out.push(p(`${D.rv && v.ncs.length ? 'Os serviços indicados no laudo anterior foram concluídos.' : !X.nVer ? 'Sem itens inspecionados, não há como indicar serviços.' : `Não há serviços corretivos a indicar${X.nNA ? ' para os itens inspecionados' : ''}.`} Mantenha o programa de manutenção em dia.`));
  const contaDe = K.contaPrazo(X, D.rv);
  if (D.imed.length) out.push(h3(D.tit('s9-1'), 's9-1'), p('Providências a tomar agora, antes do reparo definitivo, para proteger as pessoas e evitar que o dano aumente:'), tabela([14 * MM, 46 * MM, '*'], [[th('Ficha', ct), th('Local'), th('O que fazer agora')], ...D.imed.map(x => [T(x.num, { ...ct, bold: true, color: C.terra }), x.amb ? X.nomeA(x.amb) : '—', ponto(x.n.tec.imed)])]));
  if (D.pl.length) {
    const linhas = [1, 2, 3, 0].flatMap(k => { const g = D.pl.filter(x => x.p === k); return g.length ? [K.linhaGrupo(X, 6, k ? { columns: [{ width: 'auto', stack: [tag(`p${k}`)] }, { width: '*', text: PATAMARES[k], fontSize: 8.6, color: C.texto2, margin: [0, 0.8, 0, 0] }], columnGap: 6 } : K.tituloGrupo(X, 'Prioridade a definir')),
      ...g.map(x => [T(x.num, { ...ct, bold: true, color: C.terra }), x.n.titulo || '—', x.amb ? X.nomeA(x.amb) : '—', T(x.gut ? String(x.gut) : '—', ct), T(A.textoPrazoDe(v, x.n, X.hoje()), { ...ct, bold: x.p === 1 || !!A.limiteDe(v, x.n, X.hoje())?.venc }), T(A.codTratamentos(v, x.n.tec?.trs).map(y => y.cod).join(' · ') || '—')])] : []; });
    out.push(h3(D.tit('s9-2'), 's9-2'), p(`${D.rv ? 'O plano traz só o que ainda falta corrigir. ' : ''}Os serviços estão na ordem em que devem ser feitos: primeiro o patamar de prioridade; dentro dele, o menor prazo e, em seguida, o maior resultado GUT. ${contaDe} O que depende de projeto ou de aprovação em assembleia deve ser contratado nesse prazo.`),
      tabela([13 * MM, '*', 31 * MM, 9 * MM, (D.rv ? 21 : 19) * MM, 21 * MM], [[th('Ficha', ct), th('Anomalia ou falha'), th('Local'), th('GUT', ct), th('Prazo', ct), th('Serviço')], ...linhas], { extra: { fontSize: 10 } }));
  }
  if (D.trs.length) out.push(h3(D.tit('s9-3'), 's9-3'), p('Orientação para contratar e acompanhar cada serviço. A empresa que executar deve confirmar as condições no local e apresentar a ART ou o RRT quando houver exigência. O que envolve estrutura, gás, eletricidade ou trabalho em altura só pode ser feito por profissional habilitado.'), ...(D.passos ? D.trs.map(x => K.cartaoTrat(X, x)) : [K.tabelaTrat(X, D.trs)]));
  if (D.tit('s9-4')) out.push(h3(D.tit('s9-4'), 's9-4'), p('Os materiais são indicados pelo tipo técnico, sem marca. Exija do fornecedor a ficha técnica e siga o preparo, o consumo e o tempo de cura que ela indica.'), ...K.tabelaMateriais(X, D.trs));
  if (D.ens.length) out.push(h3(D.tit('s9-5'), 's9-5'), p('Ensaios e avaliações que completam o diagnóstico. Quando a ficha indicar o ensaio, faça-o antes de escolher o reparo.'), ...K.tabelaEnsaios(X, D.ens));

  // ===== 10. MANUTENÇÃO E USO =====
  const RM = A.resumoManut(v), resp = RM.todos.filter(x => x.r.s), U = I.usoEd || {};
  out.push(h2('10. Avaliação da manutenção e do uso', 's10'));
  if (resp.length) out.push(p('A manutenção foi avaliada por aspecto, conforme as normas de inspeção predial e a ABNT NBR 5674:'),
    K.tabelaV(X, ['*', 27, 52], [['Aspecto'], ['Avaliação', 1], ['Motivo']], [...new Set(MANUT.map(m => m.g))].flatMap(g => { const l = resp.filter(x => x.m.g === g); return l.length ? [K.linhaGrupo(X, 3, K.tituloGrupo(X, g)), ...l.map(x => [x.m.t, centro([tag({ A: 'at', N: 'nat', X: 'nap' }[x.r.s])]), cheio(x.r.obs) ? frase(x.r.obs) : x.r.s === 'N' ? 'Não comprovado na vistoria nem nos documentos.' : '—'])] : []; })),
    p([B('Resultado da manutenção: '), RM.A.length + RM.N.length ? `${A.fraseManut(RM.A.length, RM.A.length + RM.N.length)}.${RM.N.length ? ` ${RM.N.length > 1 ? 'Os aspectos que não atendem devem ser corrigidos' : 'O aspecto que não atende deve ser corrigido'} junto com o plano de ação, porque sem manutenção registrada as anomalias voltam.` : ''}` : 'nenhum dos aspectos listados se aplica à edificação.']));
  else out.push(p('A manutenção não foi avaliada por falta de informação sobre o programa e os registros dos serviços.'));
  if (U.s) out.push({ unbreakable: true, stack: [{ columns: [{ width: 'auto', text: 'Uso da edificação:', bold: true, margin: [0, 0.6, 0, 0] }, { width: 'auto', stack: [tag(U.s === 'R' ? 'reg' : 'irr')] }, { width: '*', text: '' }], columnGap: 6, margin: [0, 2, 0, 4] },
    p(U.s === 'R' ? `O uso é compatível com o previsto para a edificação.${cheio(U.obs) ? ` ${frase(U.obs)}` : ''}` : `${(U.tp || []).length ? `Foi constatado: ${listaClara(U.tp.map(minuscula))}. ` : ''}${cheio(U.obs) ? `${frase(U.obs)} ` : ''}O uso irregular reduz a vida útil dos sistemas e pode trazer risco às pessoas. Ele deve ser corrigido, com orientação de profissional habilitado.`)] });
  else out.push(p('O uso da edificação não foi avaliado.'));

  // ===== 11. CONCLUSÃO =====
  const px = I.prox || {}, dp = proxima(v);
  out.push(h2('11. Conclusão', 's11'), { columns: [X.card(D.pl.length, D.rv ? 'a corrigir' : D.pl.length === 1 ? 'anomalia ou falha' : 'anomalias e falhas'), X.card(por(1), 'prioridade 1', true), ...(resp.length ? [X.card(`${RM.A.length}/${RM.A.length + RM.N.length}`, 'itens da manutenção em ordem')] : []), ...(dp ? [X.card(dp, 'próxima inspeção, até')] : [])], columnGap: 3 * MM, margin: [0, 2, 0, 8] },
    ...A.conclusaoDe(v).map(t => p(t)));
  if (au && disseGar(v)) out.push({ stack: [K.quadros(X, [['Segurança e estabilidade da edificação', textoGar(v)]])], margin: [0, 2, 0, 4] });
  if (px.meses || lei) out.push(K.quadros(X, [...(px.meses ? [['Próxima inspeção', `Em até ${textoMeses(px.meses)}, ${A.contado(px.meses)} da vistoria${D.rv ? ` de ${dataBR(vi.data)}` : ''} (até ${dp}).`, 50 * MM], ['Motivo do prazo', cheio(px.just) ? frase(px.just) : 'Critério do responsável técnico, conforme a idade e o estado da edificação.']] : []),
    ...(lei ? [['Lei municipal', `${lei.nome}.${pLei?.meses && !lei.dig ? ` Prazo entre inspeções para esta edificação: ${textoMeses(pLei.meses)}.` : ''}${lei.cert && I.cert ? ` Condição da edificação: ${I.cert.toLowerCase()}.` : ''}`, 58 * MM]] : [])]));
  if (au) out.push({ unbreakable: true, stack: [h3('O que cabe ao responsável legal', undefined, false), ul(deveres(v))] });
  out.push(K.notaBox(X, 'Use este laudo para atualizar o programa de manutenção e guarde os comprovantes dos serviços (ABNT NBR 5674). As reformas seguem a ABNT NBR 16280 e precisam de responsável técnico. Se surgir trinca nova, estalo, queda de material, cheiro de gás ou vazamento, chame um profissional sem esperar o prazo do plano de ação.'));

  // ===== 12. ENCERRAMENTO ===== (a frase final é exigida pela ABNT NBR 16747)
  out.push(X.encerramento('12. Encerramento', 's12', `Este Laudo foi desenvolvido por solicitação de ${X.nomeC || '__________'} e contempla o parecer técnico do(s) subscritor(es), elaborado com base nos critérios da ABNT NBR 16747.`));
  if (au) out.push(ciencia(X));
  return out;
}
// quem responde pela edificação assina que recebeu o laudo e sabe o que precisa fazer: na tela, antes de emitir, ou à mão, no papel
function ciencia(X) {
  const { v, MM, LARG, C, h3, p, T } = X, R = v.inspecao.resp || {}, LA = 80 * MM, as = v.inspecao.auto.ass, branco = '______________________________';
  return { unbreakable: true, margin: [0, 12, 0, 0], stack: [h3('Ciência do responsável legal', undefined, false),
    p('Recebi este laudo e tomei ciência da conclusão, das anomalias e falhas registradas, dos prazos do plano de ação e do que cabe ao responsável legal (item 11).'),
    { stack: [X.assCi ? X.imgAss(X.assCi, as?.meta, LA) : X.brancoAss(), { canvas: [{ type: 'line', x1: 0, y1: 0, x2: LA, y2: 0, lineWidth: 0.8, lineColor: C.graf }], margin: [0, 0, 0, 5] },
      { text: cheio(R.nome) ? X.semPonto(R.nome) : `Nome: ${branco}`, font: 'Mont', bold: true, fontSize: 10, alignment: 'center' },
      T(cheio(R.cargo) ? R.cargo : 'Responsável legal pela edificação', { alignment: 'center', fontSize: 10, margin: [0, 2, 0, 0] }),
      T(X.assCi ? `Assinado em ${X.dataBR(assinadoEm(v))}` : 'Data: ____/____/________', { alignment: 'center', fontSize: 10, margin: [0, 3, 0, 0] })], margin: [(LARG - LA) / 2, 2 * MM, (LARG - LA) / 2, 0] }] };
}
