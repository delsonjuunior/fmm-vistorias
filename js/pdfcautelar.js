// Textos e seções do Laudo de Vistoria Cautelar de Vizinhança (edificação ou via pública).
// A cautelar só constata e documenta o estado de conservação aparente antes da obra vizinha:
// não indica causa, não avalia estabilidade e não indica reparo. Cada edificação ou trecho de rua é um laudo.
// As peças de layout (p, tabela, fichas, encerramento…) vêm do pdf.js no objeto X.
import { ANOM_EDIF, ANOM_VIA, acharAnom, classeFissura } from './roteiro-cautelar.js';
import { temFissurometro } from './roteiro.js';
import { nomeNorma } from './normas.js';
import { listaClara } from './laudo.js';
import { comVisita, dataRef, nenhumaVista, resolvida, resultado, revisaoBase } from './revisao.js';
import { fraseAgora, oQueVerificou } from './analise.js';
import { comparacaoCautelar } from './pdfrevisao.js';
import { kv2 } from './pdftec.js';
import { datasIdas, fraseAcomp, varias } from './idas.js';
import { NORMA_CAUTELAR, ACABAMENTOS, AREA_POR, acessoDe, classeCons, croquiSituacao, faseObra, fraseSituacao, jaComecou, naoComecou, nivelDe, posicao, quandoObra, semAcesso, textoAcesso, textoNivel } from './cautelar.js';

export const anomaliaDe = (v, n) => acharAnom(v.cautelar?.objeto, n.anom);
export const classe = mm => classeFissura(mm);

// nova vistoria: a fase da obra muda o texto e a recomendação
const fase = v => ({ 'Durante a obra': 'durante a obra vizinha', 'Depois da obra': 'depois da obra vizinha' }[v.revistoria?.fase] || 'depois do início da obra vizinha');
const sub = (v, alvo) => (comVisita(v) ? `Comparação do estado de conservação aparente ${alvo}, ${fase(v)}, com o registrado na vistoria anterior` : `Registro do estado de conservação aparente ${alvo}${quandoObra(v, ' ')}`);
const comum = {
  sobre: 'LAUDO TÉCNICO DE VISTORIA', execRot: 'Responsável pela obra', exec: 'o responsável pela obra', execA: 'ao responsável pela obra', execPor: 'pelo responsável pela obra', execDe: 'do responsável pela obra',
  base: 'o estado verificado', termo: 'termo de acompanhamento', tipoCtrl: 'Vistoria cautelar de vizinhança (ABNT NBR 13752:2024, item 7.3.3.2, e norma do IBAPE/SP de 2025)',
};
export const PERFIS = {
  edificacao: {
    ...comum, capa: 'Cautelar de\nVizinhança', nome: 'Laudo Técnico de Vistoria Cautelar de Vizinhança', curto: 'Vistoria Cautelar de Vizinhança',
    obj: 'a edificação', objDe: 'da edificação', amb: 'ambiente', ambs: 'ambientes',
    sub: (ti, v) => sub(v, 'da edificação'),
  },
  viario: {
    ...comum, capa: 'Cautelar de\nVizinhança', nome: 'Laudo Técnico de Vistoria Cautelar de Vizinhança', curto: 'Vistoria Cautelar · Via Pública',
    obj: 'a via', objDe: 'da via', amb: 'trecho', ambs: 'trechos',
    sub: (ti, v) => sub(v, 'da via pública'),
  },
};

const obraTxt = (X, curto = false) => {
  const o = X.v.cautelar.obra || {};
  const desc = X.semPonto(o.desc) ? X.inicialMin(X.semPonto(o.desc)) : naoComecou(X.v) ? 'obra a ser executada nas proximidades' : 'obra nas proximidades';
  if (curto) return desc;
  return `${desc}${o.executora ? `, a cargo de ${X.semPonto(o.executora)}` : ''}${o.endereco ? `, na ${X.semPonto(o.endereco)}` : ''}`;
};
// entrada recusada ou ninguém no local: o laudo pode sair sem nenhum item verificado, só para registrar isso
const semEntrar = v => ['nao', 'aus'].includes(acessoDe(v));
// "vizinho à construção de um edifício", mas "vizinho a edifício de 12 andares"
const aObra = X => { const t = obraTxt(X); return `${/^(obra|reforma|torre|casa|escola|igreja|ponte|rede|garagem|piscina|linha|via|usina|fábrica|loja|clínica|galeria)(\s|,|$)|^\S+(ção|são)(\s|,|$)/i.test(t) ? 'à' : 'a'} ${t}`; };
const alvo = X => (X.via ? `o trecho do logradouro ${X.semPonto(X.im.endereco) || '__________'}${X.im.cidade ? `, em ${X.im.cidade}` : ''}` : `o imóvel situado na ${X.local || '__________'}`);
const alvoDe = X => alvo(X).replace(/^o /, 'do ');

export function apresentacao(X) {
  const { v, dataBR } = X;
  if (X.rev) return `O presente laudo apresenta a vistoria cautelar de vizinhança ${alvoDe(X)}, vizinho ${aObra(X)}, com vistoria em ${datasIdas(v)} e nova vistoria em ${dataBR(dataRef(v))}. As duas foram feitas com base na ABNT NBR 13752:2024 e na Norma de Vistoria Cautelar de Vizinhança do IBAPE/SP (2025), por meio de descrição, medidas e fotografias. A comparação de cada anomalia está no item 9. A conclusão está no item 11.`;
  return `O presente laudo apresenta os resultados da vistoria cautelar de vizinhança realizada em ${datasIdas(v)} n${alvo(X)}, vizinho ${aObra(X)}. A vistoria foi feita com base na ABNT NBR 13752:2024 e na Norma de Vistoria Cautelar de Vizinhança do IBAPE/SP (2025), para registrar, por meio de descrição e fotografias, o estado de conservação aparente ${X.P.objDe}${quandoObra(v, ' ')}, de modo a permitir a comparação em vistoria futura. ${X.nVer ? 'O laudo reúne as anomalias aparentes constatadas, com a localização, a caracterização e o registro fotográfico de cada uma.' : semEntrar(v) ? 'Não houve acesso ao imóvel. Por isso, este laudo registra a visita e a falta de acesso, e não o estado de conservação.' : ''}`.trim();
}

// subitens do item 1, na ordem em que saem: croqui de situação, fotos do imóvel (ou da via) e fotos da obra
const temSit = X => !!(X.imgSit || posicao(X.v));
const sub1 = X => [temSit(X) && ['Croqui de situação', 's1-sit'], X.fotosImovel.length && [`Fotos gerais ${X.via ? 'da via' : 'do imóvel'}`, 's1-1'], X.fotosObra?.length && ['Fotos da obra vizinha', 's1-obr']].filter(Boolean).map(([t, id], i) => [`1.${i + 1} ${t}`, id]);

export function sumario(X) {
  const { via, ncsPorAmb, P } = X;
  const s = [['Folha de controle e legenda', 'controle', 1], ['1. Identificação', 's1', 1], ['2. Objetivo e finalidade', 's2', 1],
    ['3. Pressupostos, ressalvas e condições limitantes', 's3', 1], [`4. Descrição ${via ? 'da via' : 'do imóvel'}`, 's4', 1]];
  s.splice(2, 0, ...sub1(X).map(([t, id]) => [t, id, 2]));
  s.push(['5. Metodologia', 's5', 1], ['5.1 Procedimentos', 's5-1', 2], ['5.2 Classificação das anomalias', 's5-2', 2], ['5.3 Equipamentos', 's5-3', 2], ['5.4 Normas e referências', 's5-4', 2],
    ['6. Documentos considerados', 's6', 1], [`7. Quadro-resumo por ${P.amb}`, 's7', 1], ...(X.temCq ? [['7.1 Croqui de localização das anomalias', 's7-1', 2], [`7.2 Situação por ${via ? 'trecho' : 'ambiente'}`, 's7-2', 2]] : []), ['8. Constatações — fichas das anomalias', 's8', 1]);
  ncsPorAmb.forEach((x, i) => s.push([`8.${i + 1} ${X.nomeA(x.a)}`, `s8-${i + 1}`, 2]));
  const c = X.rev ? 1 : 0; if (c) s.push(['9. Comparação com a vistoria anterior', 's9r', 1]);
  s.push([`${9 + c}. Análise das constatações`, 's9', 1], [`${10 + c}. Conclusão`, 's10', 1], [`${11 + c}. Encerramento`, 's11', 1]);
  return s;
}

export function corpo(X) {
  const { v, P, via, im, vi, c, C, MM, p, ul, h2, h3, T, th, tabela, kv, tag, centro, rowV, nota, dataBR, lista, pl, semPonto, inicialMin, inicialMai, nr } = X;
  const K = v.cautelar, o = K.obra || {};
  const out = [], rev = X.rev, RV = v.revistoria || {}, dN = dataBR(dataRef(v)), dA = datasIdas(v), c1 = rev ? 1 : 0;
  const B = t => T(t, { bold: true });

  // ===== 1. IDENTIFICAÇÃO =====
  const quemPede = [X.inscDoc, X.repr.replace(/, $/, '')].filter(Boolean).join(', '), nosVer = X.nVer === 1 ? 'no item verificado' : `nos ${X.nVer} itens verificados`;
  out.push(h2('1. Identificação', 's1'),
    p(`${X.quem}${quemPede ? `, ${quemPede},` : ''} solicitou a elaboração do presente ${P.nome} ${alvoDe(X)}, vizinho ${aObra(X)}, para ${rev ? `comparar o estado de conservação aparente ${P.objDe}, ${fase(v)}, com o registrado na vistoria de ${dA}` : `registrar o estado de conservação aparente ${P.objDe}${quandoObra(v, ' ')}`}.`),
    kv([['Contratante', X.nomeC || '—'],
      [via ? 'Via vistoriada' : 'Imóvel vistoriado', [im.endereco, !via && im.unidade, im.cidade].filter(Boolean).join(', ') || '—'],
      ...(K.ocupante ? [[via ? 'Acompanhante' : 'Proprietário / ocupante', `${K.ocupante}${!via && K.ocupanteCond ? ` (${K.ocupanteCond.toLowerCase()})` : ''}`]] : []),
      ['Obra vizinha', inicialMai(obraTxt(X, true))],
      ...(o.executora ? [['Responsável pela obra', String(o.executora).trim()]] : []),
      ...(o.endereco ? [['Endereço da obra', semPonto(o.endereco)]] : []),
      ...(o.situacao && !rev ? [['Obra na data da vistoria', o.situacao]] : []),
      ...(nr(o.distancia) ? [['Distância aproximada', `${String(o.distancia).replace('.', ',')} m`]] : []),
      ...(o.inicio ? [[rev || jaComecou(v) ? 'Início da obra' : 'Início previsto da obra', dataBR(o.inicio)]] : []), ...(rev && RV.fase ? [['Fase da obra na nova vistoria', RV.fase]] : [])]));
  const tit1 = (id, solto) => { const x = sub1(X).find(y => y[1] === id); return h3(x[0], id, solto); }, nf = X.fotosImovel.length;
  if (temSit(X)) {
    const S = K.situacao || {}, fr = fraseSituacao(v), larg = 128 * MM;
    out.push({ stack: [tit1('s1-sit', false), ...(fr ? [p(fr)] : []),
      ...(X.imgSit ? [centro([X.figura(X.imgSit, [150 * MM, 96 * MM], `Localização do imóvel e da obra${S.img?.leg ? ` — ${semPonto(S.img.leg)}` : ''}`)])]
        : [{ columns: [{ width: '*', text: '' }, { width: larg, stack: [{ svg: croquiSituacao(v, 'Mont'), width: larg, font: 'Mont' }] }, { width: '*', text: '' }], margin: [0, 2, 0, 8] }])], unbreakable: true });
  }
  if (nf) out.push(...X.comTitulo(tit1('s1-1'), X.blocoFotos(X.fotosImovel.map((f, i) => ({ im: X.img[X.fid(f)], leg: X.legFoto(i + 1, f) })), v.layFotosImovel || 'auto')));
  if (X.fotosObra?.length) out.push(...X.comTitulo(tit1('s1-obr'), X.blocoFotos(X.fotosObra.map((f, i) => ({ im: X.img[X.fid(f)], leg: X.legFoto(nf + i + 1, f) })), v.layFotosObra || 'auto')));

  // ===== 2. OBJETIVO =====
  const dono = via ? 'do órgão responsável pela via' : `do proprietário ${P.objDe}`;
  if (rev) out.push(h2('2. Objetivo e finalidade', 's2'),
    p(`O objetivo é registrar o estado de conservação aparente ${via ? 'da via identificada' : 'do imóvel identificado'} no item 1 na nova vistoria e compará-lo, anomalia por anomalia, com o estado registrado na vistoria de ${dA}.`),
    p(`A finalidade é mostrar, com medidas e fotografias dos mesmos pontos, o que continuou igual, o que mudou e o que apareceu entre as datas, resguardando os interesses ${dono} e do responsável pela obra.`));
  else out.push(h2('2. Objetivo e finalidade', 's2'),
    p(`O presente laudo tem por objetivo constatar e registrar, por meio de descrição e fotografias, o estado de conservação aparente ${via ? 'da via identificada' : 'do imóvel identificado'} no item 1, identificando e caracterizando as anomalias existentes na data da vistoria${quandoObra(v, ', ')}.`),
    p(`A finalidade é constituir registro técnico do estado ${naoComecou(v) ? 'preexistente ' : ''}${P.objDe}${naoComecou(v) ? '' : ' nessa data'}, que permita, em vistoria futura, a comparação com o estado encontrado durante ou após a obra, resguardando os interesses ${dono} e do responsável pela obra.`));

  // ===== 3. PRESSUPOSTOS =====
  const cond = [];
  if (textoAcesso(v)) cond.push(X.nVer ? textoAcesso(v) : textoAcesso(v).replace('as constatações se limitam ao que pôde ser visto por fora', `o estado de conservação ${P.objDe} não foi registrado`));
  // ambiente (ou trecho) da lista em que nada foi verificado e que não está no texto dos locais sem acesso
  const semNome = X.nVer ? X.naoVistos.map(a => inicialMin(X.nomeA(a))).filter(n => !String(vi.naoAcessados || '').toLowerCase().includes(n.toLowerCase())) : [];
  if (semNome.length) cond.push(`${semNome.length > 1 ? `Os seguintes ${P.ambs} não foram verificados` : `O seguinte ${P.amb} não foi verificado`} e não ${semNome.length > 1 ? 'têm' : 'tem'} o estado registrado neste laudo: ${listaClara(semNome)}.`);
  if (vi.naoAcessados) cond.push(`Não houve acesso aos seguintes locais na data da vistoria: ${inicialMin(semPonto(vi.naoAcessados))}. Esses locais não estão abrangidos pelas constatações deste laudo.`);
  const oc = !via && K.ocupante ? `${X.porQuem(K.ocupante)}${K.ocupanteCond ? `, ${K.ocupanteCond.toLowerCase()}` : ''}${K.assOcupante ? `, que assinou o termo ${via ? 'de acompanhamento' : 'de autorização de acesso'} (Anexo ${X.letraAnexo('termo')})` : ''}` : '';
  if (rev) {
    const ac = RV.acompanhantes ? X.porQuem(RV.acompanhantes) : '';
    if (varias(v)) cond.push(...[fraseAcomp(v, X.porQuem)].filter(Boolean)); else if (vi.acompanhantes) cond.push(`A vistoria de ${dA} foi acompanhada ${X.porQuem(vi.acompanhantes)}.`);
    if (vi.equipe?.trim()) cond.push(`Participaram da vistoria: ${vi.equipe.trim().replace(/[.;]+$/, '')}.`);
    if (oc || ac) cond.push(`A nova vistoria, em ${dN}, foi acompanhada ${oc}${oc && ac ? `${oc.includes(',') ? ',' : ''} e ` : ''}${ac}.`);
  } else {
    const comOc = oc && !['nao', 'aus'].includes(acessoDe(v));
    if (comOc) cond.push(`A vistoria foi ${acessoDe(v) === 'ok' ? 'autorizada e ' : ''}acompanhada ${oc}.`);
    cond.push(...[fraseAcomp(v, X.porQuem, comOc ? 'também ' : '')].filter(Boolean));
  }
  if (!cond.length) cond.push(X.vistos.length ? `Na data da vistoria, todos os ${P.ambs} relacionados neste laudo foram acessados.` : 'As condições de acesso na data da vistoria não foram registradas.');
  out.push(h2('3. Pressupostos, ressalvas e condições limitantes', 's3'),
    ul([
      ['A vistoria cautelar ', B('constata e documenta o estado de conservação aparente'), rev ? ` ${P.objDe} em cada data. Este laudo compara as duas vistorias.` : ` ${P.objDe} na data da vistoria${quandoObra(v, ', ')}, para servir de referência em comparação futura.`],
      ...(jaComecou(v) && !rev ? [['Na data da vistoria, a obra vizinha já estava ', B(faseObra(v)), '. Por isso, este laudo ', B('não informa como estava'), ` ${P.obj} antes do início da obra.`]] : []),
      [`A vistoria foi realizada por inspeção visual${X.eqs.length ? ' e com o auxílio de instrumentos não destrutivos' : ''}, e se limitou aos elementos `, B('aparentes e acessíveis'), ' na data da vistoria.'],
      ['Este laudo ', B('não analisa as causas'), ' das anomalias, não avalia a estabilidade ou a segurança estrutural e não indica soluções de reparo.'],
      ...(rev ? [['A comparação mostra ', B('o que mudou'), ' entre as datas, mas não prova o motivo da mudança. Para saber se há relação com a obra, é preciso investigação ou perícia específica (ABNT NBR 13752).']] : []),
      'Não foram realizados ensaios, aberturas, desmontagens ou sondagens.',
      ...(via ? [] : ['Móveis, objetos, revestimentos de parede e de piso e forros não foram removidos; as superfícies por eles encobertas não foram verificadas.']),
      'Este laudo não se pronuncia sobre a responsabilidade por danos que venham a ocorrer, nem constitui parecer jurídico.',
      'Foram admitidas como corretas as informações prestadas pelo contratante e por quem acompanhou a vistoria, de boa-fé.',
      ...(AREA_POR.some(a => a[0] === o.area) ? [`A definição dos imóveis e das vias a vistoriar em torno da obra foi feita ${AREA_POR.find(a => a[0] === o.area)[2]}. O que não foi vistoriado fica sem registro do estado anterior.`] : []),
      `Cabe ao contratante entregar cópia deste laudo ao responsável ${via ? 'pela via' : 'pelo imóvel vistoriado'}, se julgar necessário.`, ...X.iaNota]),
    { stack: [h3('Condições desta vistoria', undefined, false), p(cond.join(' '))], unbreakable: true });

  // ===== 4. DESCRIÇÃO =====
  const ambTxt = lista((via ? X.ambsU : X.vistos).map(a => inicialMin(a.nome)));
  if (via) {
    out.push(h2('4. Descrição da via', 's4'),
      p(`O objeto da presente vistoria é ${alvo(X)}${nr(K.extensao) ? `, com extensão aproximada de ${String(K.extensao).replace('.', ',')} m` : ''}.${X.ambsU.length > 1 ? ` Para a vistoria, a via foi dividida em ${X.ambsU.length} trechos: ${ambTxt}.` : ambTxt ? ` A vistoria foi feita em um só trecho: ${ambTxt}.` : ''}`),
      kv([['Logradouro', semPonto(im.endereco) || '—'], ['Cidade', im.cidade || '—'],
        ...(nr(K.extensao) ? [['Extensão do trecho', `${String(K.extensao).replace('.', ',')} m`]] : []),
        ...(nr(K.largura) ? [['Largura da pista', `${String(K.largura).replace('.', ',')} m`]] : []),
        ...(K.pavimento ? [['Pavimento da pista', K.pavimento]] : []), ...(K.calcadas ? [['Calçadas', inicialMai(semPonto(K.calcadas))]] : []),
        ...(K.drenagem ? [['Drenagem', K.drenagem]] : []), ...(K.trafego ? [['Tráfego', K.trafego]] : []),
        ...(K.conservacao ? [['Estado geral de conservação', K.conservacao]] : [])]));
  } else {
    const ti = X.ti;
    const com = [nr(K.pavimentos) && pl(+K.pavimentos, 'pavimento', 'pavimentos'), nr(K.idade) && `idade aparente de ${K.idade} anos`].filter(Boolean), carac = [K.uso && `de uso ${K.uso.toLowerCase()}`, com.length && `com ${lista(com)}`].filter(Boolean);
    const cc = classeCons(K.conservacao), acab = ACABAMENTOS.filter(([k]) => K.acab?.[k]?.length).map(([k, t]) => [t, inicialMai(K.acab[k].map(x => x.toLowerCase()).join(', ')).replace(/\bpvc\b/gi, 'PVC')]);
    out.push(h2('4. Descrição do imóvel', 's4'),
      p(`O imóvel objeto da presente vistoria é ${ti?.tipologia || 'uma edificação'} situad${/^uma /.test(ti?.tipologia || 'uma') ? 'a' : 'o'} na ${X.local || '__________'}${carac.length ? `, ${carac.join(', ')}` : ''}.`),
      ...(ambTxt ? [p(`A vistoria compreendeu ${ambTxt}.`)] : []),
      kv2(X, [['Uso', K.uso], ['Ocupação', K.ocupacao], ['Pavimentos', nr(K.pavimentos) && String(K.pavimentos)], ['Idade aparente', nr(K.idade) && `${K.idade} anos`], ['Estrutura', K.estrutura], ['Paredes', K.vedacoes], ['Cobertura', K.cobertura], ['Terreno', K.terreno], ['Nível em relação à obra', K.nivelObra && inicialMai(K.nivelObra.toLowerCase())], ['Contenção do terreno', K.contencao],
        ['Área construída', nr(im.areaMemorial) && `${im.areaMemorial} m² (aproximada, informada)`], ['Padrão construtivo', K.padrao], ['Conservação geral', cc ? `${cc[1]} (classe ${cc[0]})` : K.conservacao]].filter(x => x[1])));
    if (acab.length || K.aderidos) out.push({ stack: [h3('Acabamentos predominantes', undefined, false), kv([...acab, ...(K.aderidos ? [['Itens fixos relevantes', inicialMai(semPonto(K.aderidos))]] : [])])], unbreakable: true });
    if (cc) out.push(p('Para o estado geral de conservação, foi usada a escala de nove classes adotada pelo IBAPE/SP, da classe a (nova) à classe i (sem valor). O padrão construtivo se refere à qualidade dos materiais e do acabamento, e não ao estado em que se encontram.'));
  }

  // ===== 5. METODOLOGIA =====
  const comFis = temFissurometro(X.eqs) ? ' com fissurômetro' : '', comGeral = new Set(X.fotosAmb.map(x => x.a));
  out.push(h2('5. Metodologia', 's5'), h3('5.1 Procedimentos', 's5-1'),
    ...(textoNivel(v) ? [p([B('Nível da vistoria. '), `Foi adotado o ${textoNivel(v).replace(/^Nível/, 'nível').replace(': ', ', que abrange a ').replace('que abrange a o mesmo', 'que abrange o mesmo')}, conforme a norma do IBAPE/SP.`])] : []),
    p(!X.nVer && semEntrar(v) ? `A visita ao local foi feita em ${datasIdas(v)}, sem acesso ao imóvel. Os itens do roteiro não foram verificados.` : `A vistoria foi realizada em ${datasIdas(v)}, com percurso ${semNome.length || vi.naoAcessados || semAcesso(v) ? `pelos ${P.ambs} acessados` : `por todos os ${P.ambs}`} ${P.objDe} relacionados no item 7. Em cada ${P.amb}, os elementos foram verificados visualmente${!comGeral.size ? ' e, quando havia anomalia, registrados em fotografia de detalhe' : X.vistos.every(a => a.tipo === 'G' || comGeral.has(a)) ? ` e registrados em ${X.fotosAmb.length > comGeral.size ? 'fotografias gerais' : 'fotografia geral'} e, quando havia anomalia, em fotografia de detalhe` : `. As fotografias gerais estão no quadro de cada ${P.amb} (item 7), e as de detalhe, nas fichas das anomalias (item 8)`}.`),
    p(`Cada anomalia foi identificada por número sequencial (AN-01, AN-02…), na ordem do percurso da vistoria, e descrita em ficha própria (item 8), com a localização, o tipo, a abertura medida${comFis} e a extensão aproximada, quando mensuráveis.${X.temCq ? ` A localização ${X.ncsOrd.every(X.naPlanta) ? 'de cada anomalia' : `das anomalias dos ${P.ambs} com planta`} consta também do croqui do item 7.1.` : ''}`),
    ...(rev ? [p(`Na nova vistoria, em ${dN}, cada anomalia do laudo anterior foi procurada no mesmo ponto, com nova medida e nova fotografia sempre que possível, e manteve o seu número. A que apareceu depois recebeu número na sequência.`)] : []),
    h3('5.2 Classificação das anomalias', 's5-2'));
  const usados = new Set(X.ncsOrd.map(n => anomaliaDe(v, n)?.k));
  if (via) {
    out.push(p('As anomalias do pavimento foram nomeadas conforme a terminologia da norma DNIT 005/2003-TER; para guias, sarjetas, calçadas e dispositivos de drenagem, foi adotada a descrição usual do elemento.'));
    const us = ANOM_VIA.filter(a => usados.has(a.k));   // só os tipos que aparecem nas fichas
    if (us.length) out.push(p('Códigos usados neste laudo:'), tabela([16 * MM, '*'], [[th('Código', { alignment: 'center' }), th('Anomalia')], ...us.map(a => [T(a.k, { alignment: 'center', bold: true }), a.t])]));
  } else {
    const fis = ANOM_EDIF.filter(a => a.fis), outras = ANOM_EDIF.filter(a => !a.fis && usados.has(a.k));
    out.push(p(`As aberturas lineares em paredes, pisos e tetos foram classificadas pela abertura medida${comFis}, conforme o quadro abaixo, de uso corrente na literatura técnica. A classificação é só descritiva e não indica a causa nem a gravidade.`),
      tabela([16 * MM, 40 * MM, '*'], [[th('Código', { alignment: 'center' }), th('Classe'), th('Abertura')], ...fis.map(a => [T(String(a.k), { alignment: 'center', bold: true }), a.t, inicialMai(a.d)])]),
      ...(outras.length ? [p(`As demais anomalias foram registradas pelo tipo: ${listaClara(outras.map(a => `${a.k} – ${inicialMin(a.t)}`))}.`)] : []));
  }
  const eqs = X.eqs;
  out.push(h3('5.3 Equipamentos', 's5-3'),
    p(eqs.length ? `Foram utilizados durante a vistoria os seguintes equipamentos de auxílio à inspeção: ${eqs.map(e => `${e.nome.toLowerCase()} ${e.modelo}${e.uso ? `, para ${e.uso}` : ''}`).join('; ')}.` : 'A vistoria foi realizada por inspeção visual, com registro fotográfico.'),
    h3('5.4 Normas e referências', 's5-4'),
    ul([`${nomeNorma(13752)};`, `${NORMA_CAUTELAR};`,
      ...(via ? ['DNIT 005/2003-TER – Defeitos nos pavimentos flexíveis e semirrígidos – Terminologia;'] : [`${nomeNorma(16747)};`, `${nomeNorma(15575)} (terminologia dos sistemas);`]),
      'Código Civil (Lei nº 10.406/2002), arts. 1.277 e 1.311 – Direitos de vizinhança e obras que possam afetar o prédio vizinho.']));

  // ===== 6. DOCUMENTOS =====
  const docs = X.docs;
  out.push(h2('6. Documentos considerados', 's6'),
    p('Para a elaboração deste laudo, foram solicitados os documentos relacionados no quadro abaixo.'),
    tabela(['*', 22 * MM, 22 * MM, '*'], [[th('Documento'), th('Solicitado', { alignment: 'center' }), th('Recebido', { alignment: 'center' }), th('Observação')],
      ...docs.map(d => [d.t, T('Sim', { alignment: 'center' }), ...X.celDoc(d, 'Não disponibilizado até a emissão')])]));

  // ===== 7. QUADRO-RESUMO =====
  out.push(...X.quebra(), h2(`7. Quadro-resumo por ${P.amb}`, 's7'),
    p(`Os quadros abaixo apresentam, para cada ${P.amb}, a situação dos elementos verificados. Os elementos com anomalia remetem às fichas do item 8.`),
    tabela(['*', '*', '*', '*', '*'], [[th(`${P.ambs} vistos`, { alignment: 'center' }), th('Itens previstos', { alignment: 'center' }), th('Itens verificados', { alignment: 'center' }), th('Não verificados', { alignment: 'center' }), th('Anomalias', { alignment: 'center' })],
      [T(String(X.vistos.length), { alignment: 'center', bold: true }), T(String(X.nPrev), { alignment: 'center', bold: true }), T(String(X.nVer), { alignment: 'center', bold: true }), T(String(X.nNA), { alignment: 'center', bold: true }), T(String(X.nNC), { alignment: 'center', bold: true, color: C.terra })]]));
  out.push(...X.croquiNoQuadro());

  for (const a of X.ordem) {
    const WC = [40 * MM, 32 * MM, 24 * MM, X.LARG - 96 * MM];
    const grupos = X.gruposDoAmbiente(a, v), nAmb = X.ncsOrd.filter(n => n.ambId === a.id), linhas = [], sem = [];
    for (const g of grupos) {
      const ncs = nAmb.filter(n => g.itens.some(i => i.id === n.itemId)), st = g.itens.map(i => a.itens[i.id] || {}), na = st.filter(x => x.s === 'NA' || !x.s), ver = st.some(x => x.s === 'C' || x.s === 'NC');
      const mot = arr => [...new Set(arr.map(X.motivoNA))].join(', ');
      if (ncs.length) linhas.push(rowV(WC, [g.nome, centro([tag(ncs.every(n => resolvida(v, n)) ? 'rc' : 'nc')]), T(ncs.map(n => X.nums[n.id]).join(' · '), { alignment: 'center' }), ncs.map(n => n.titulo).join('; ')]));
      else if (st.every(x => x.s === 'IN')) linhas.push(rowV(WC, [g.nome, centro([tag('in')]), T('—', { alignment: 'center' }), '']));
      else if (!ver) linhas.push(rowV(WC, [g.nome, centro([tag('na')]), T('—', { alignment: 'center' }), inicialMai(mot(na))]));
      else if (na.length) linhas.push(rowV(WC, [g.nome, centro([tag('c')]), T('—', { alignment: 'center' }), `${pl(na.length, 'item não verificado', 'itens não verificados')} (${mot(na)})`]));
      else sem.push(g.nome);
    }
    if (sem.length) linhas.push(rowV(WC, [sem.length > 1 ? lista(sem.map((x, i) => (i ? x.toLowerCase() : x))) : sem[0], centro([tag('c')]), T('—', { alignment: 'center' }), '']));
    if (!linhas.length) continue;
    out.push(...X.quadroAmb(a, [...X.titulo72(),
      { columns: [{ width: '*', text: X.nomeA(a), font: 'Mont', bold: true, fontSize: 9, color: C.terra }, { width: 'auto', text: nAmb.length ? pl(nAmb.length, 'anomalia', 'anomalias') : X.naoVistos.includes(a) ? 'não verificado' : 'sem anomalias', font: 'Mont', fontSize: 7.6, color: C.cinza, margin: [0, 1.2, 0, 0] }], margin: [0, 6, 0, 4] },
      ], tabela([40 * MM, 32 * MM, 24 * MM, '*'], [[th('Elemento'), th('Situação', { alignment: 'center' }), th('Fichas', { alignment: 'center' }), th('Observação')], ...linhas]), linhas.length));
  }

  // ===== 8. FICHAS =====
  out.push(...X.quebra(), h2('8. Constatações — fichas das anomalias', 's8'));
  if (!X.ncsOrd.length) out.push(p(!X.nVer ? 'Nenhum elemento foi verificado. Por isso, não há constatações a apresentar.' : X.nNA ? `Não foram constatadas anomalias aparentes ${nosVer}. ${pl(X.nNA, 'item não foi verificado', 'itens não foram verificados')} (item 7).` : `Não foram constatadas anomalias aparentes nos elementos vistoriados ${P.objDe}.`));
  else out.push(p(`As anomalias constatadas são apresentadas a seguir, agrupadas por ${P.amb}, na ordem do percurso da vistoria. Cada ficha contém a localização, a descrição, a caracterização (tipo, abertura e extensão, quando mensuráveis) e o registro fotográfico correspondente.`));
  // as fichas são montadas pelo pdf.js (mesmo layout do laudo de recebimento) e entram aqui
  const fichas = [];
  X.fichas('8', a => X.nomeA(a), fichas);
  out.push(...fichas);

  // ===== 9. COMPARAÇÃO (só na nova vistoria) =====
  if (rev) out.push(h2('9. Comparação com a vistoria anterior', 's9r'), ...comparacaoCautelar(X));

  // ===== ANÁLISE =====
  const porTipo = {};
  for (const n of X.ncsOrd) { const an = anomaliaDe(v, n); const k = an ? `${an.k} · ${an.t}` : 'Sem tipo'; (porTipo[k] ||= []).push(X.nums[n.id]); }
  const grandes = via ? [] : X.ncsOrd.filter(n => !resolvida(v, n) && (nr(n.rev?.ab) || nr(n.abertura) || 0) >= 1);
  out.push(h2(`${9 + c1}. Análise das constatações`, 's9'),
    p([!X.nVer ? `Nenhum dos ${X.nPrev} itens previstos foi verificado${X.naMotivos.size ? `, por ${lista([...X.naMotivos])}` : ''}. Por isso, não há constatações a analisar.`
      : `${rev ? 'Somadas as vistorias' : 'Na vistoria'}, ${X.verTxt}${X.vistos.length ? `, em ${pl(X.vistos.length, P.amb, P.ambs)}` : ''}. ${!X.nNCi ? (X.nVer === 1 ? 'Ele não apresentou anomalia aparente.' : 'Nenhum deles apresentou anomalia aparente.') : !X.nC ? `${X.nVer === 1 ? 'Ele apresentou anomalia, descrita' : 'Todos apresentaram anomalias, descritas'} em ${pl(X.nNC, 'ficha', 'fichas')}.` : `Desses, ${pl(X.nC, 'não apresentou anomalia aparente', 'não apresentaram anomalia aparente')} e ${pl(X.nNCi, 'apresentou anomalia, descrita', 'apresentaram anomalias, descritas')} em ${pl(X.nNC, 'ficha', 'fichas')}.`}`,
    X.nVer && X.nNA && `${pl(X.nNA, 'item não foi verificado', 'itens não foram verificados')}, por ${lista([...X.naMotivos])}.`, X.nIN && `Além dos previstos, ${pl(X.nIN, 'item da lista não se aplica', 'itens da lista não se aplicam')} ${P.objDe.replace(/^da /, 'à ')}.`].filter(Boolean).join(' ')));
  if (Object.keys(porTipo).length) out.push(p('As anomalias constatadas, por tipo:'),
    tabela(['*', 22 * MM, 60 * MM], [[th('Tipo de anomalia'), th('Quantidade', { alignment: 'center' }), th('Fichas')],
      ...Object.entries(porTipo).sort((a, b) => b[1].length - a[1].length).map(([k, arr]) => [k, T(String(arr.length), { alignment: 'center' }), arr.join(' · ')])]));
  if (grandes.length) out.push(p(`${grandes.length === 1 ? 'A anomalia' : 'As anomalias'} ${lista(grandes.map(n => X.nums[n.id]))} ${grandes.length === 1 ? 'tem' : 'têm'} abertura igual ou superior a 1,0 mm. Recomenda-se que ${grandes.length === 1 ? 'seja acompanhada' : 'sejam acompanhadas'} ${rev && RV.fase === 'Depois da obra' ? 'por alguns meses' : 'durante a obra'}, por exemplo com selos de monitoramento datados, para que eventual evolução possa ser constatada.`));

  // ===== CONCLUSÃO =====
  const semVer = [X.nNA && `${pl(X.nNA, 'item não foi verificado', 'itens não foram verificados')}, por ${lista([...X.naMotivos])}`, semAcesso(v) && 'não houve acesso ao interior do imóvel', vi.naoAcessados && `não houve acesso a: ${inicialMin(semPonto(vi.naoAcessados))}`].filter(Boolean).join('; ');
  const itemC = p([B('c) Itens não verificados: '), semVer ? `${semVer}. O que não foi verificado não tem o estado registrado neste laudo;` : 'todos os itens previstos foram verificados;']);
  if (rev) {
    const R = resultado(v), mudou = [...R.a, ...R.novas], ns = l => lista(l.map(n => X.nums[n.id])), q = R.agora.length, fim = RV.fase === 'Depois da obra', nv = R.x.filter(n => R.agora.includes(n)), cega = nenhumaVista(v) && !R.novas.length;
    const rec = [mudou.length && `comunicar as mudanças, por escrito, ao responsável pela obra e ao ${via ? 'órgão responsável pela via' : `proprietário ${P.objDe}`}, com cópia deste laudo`, nv.length && `voltar ao local para verificar ${ns(nv)}`, !fim && 'fazer nova vistoria ao término da obra vizinha, ou antes, se surgirem novas anomalias',
      fim && R.a.length && 'medir de novo, em alguns meses, as anomalias que evoluíram, para saber se estabilizaram', fim && !mudou.length && !cega && `guardar este laudo junto com o anterior, como registro do estado ${P.objDe} antes e depois da obra`].filter(Boolean);
    out.push(h2('11. Conclusão', 's10'), p(`Com base na nova vistoria, realizada em ${dN}, e no laudo ${revisaoBase(v).rev}, conclui-se que:`),
      p([B('a) Comparação: '), q ? `${q > 1 ? `entre ${oQueVerificou(v, 'anomalia', 'anomalias')}` : 'quanto à anomalia registrada antes'}, ${fraseAgora(v)}${R.a.length ? ` (${R.a.length > 1 ? 'evoluíram' : 'evoluiu'}: ${ns(R.a)})` : ''};` : 'não havia anomalia registrada para comparar;']),
      p([B('b) Anomalias novas: '), R.novas.length ? `${R.novas.length > 1 ? `foram constatadas ${R.novas.length} anomalias que não constavam` : 'foi constatada uma anomalia que não constava'} do laudo anterior (${ns(R.novas)}). O estado anterior de cada elemento está no item 9;` : 'não foram constatadas anomalias que não constassem do laudo anterior;']),
      p([B('c) Itens não verificados: '), nv.length || semVer ? `${[nv.length && `${nv.length > 1 ? 'as anomalias' : 'a anomalia'} ${ns(nv)} não ${nv.length > 1 ? 'puderam' : 'pôde'} ser verificada${nv.length > 1 ? 's' : ''} nesta vistoria`, semVer].filter(Boolean).join('; ')}. O que não foi verificado não tem o estado atual registrado neste laudo;` : 'somadas as vistorias, todos os itens previstos foram verificados;']),
      p([B('d) Motivo das mudanças: '), mudou.length ? 'este laudo mostra o que mudou entre as datas, mas não analisa a causa. Se for preciso definir a relação com a obra, recomenda-se investigação ou perícia específica (ABNT NBR 13752);' : cega ? `não é possível dizer se houve mudança, porque ${q > 1 ? 'nenhuma das anomalias registradas antes pôde' : 'a anomalia registrada antes não pôde'} ser verificada;` : `${R.c.length ? `além do reparo de ${ns(R.c)}, ` : ''}não foram constatadas mudanças no estado aparente ${P.objDe} entre as duas datas, nos elementos verificados;`]),
      p([B('e) Recomendação: '), `recomenda-se ${rec.join(', e ')}.`]));
  } else if (!X.nVer && !semEntrar(v)) out.push(h2('10. Conclusão', 's10'), p('Nenhum item foi verificado até agora. A conclusão depende do que for verificado na vistoria e só sai depois disso.'));
  else if (!X.nVer) out.push(h2('10. Conclusão', 's10'), p(`Com base na visita ao local realizada em ${datasIdas(v)}, conclui-se que:`),
    p([B('a) Estado geral: '), `não foi possível registrar o estado de conservação ${P.objDe}, porque não houve acesso ao imóvel;`]),
    p([B('b) Registro: '), 'este laudo registra a visita e a falta de acesso. Ele não serve de base para comparar, no futuro, o estado do imóvel;']),
    p([B('c) Recomendação: '), `recomenda-se nova tentativa de vistoria ${naoComecou(v) ? 'antes do início da obra vizinha' : 'o quanto antes'} e a notificação por escrito do responsável pelo imóvel, pelo correio ou por cartório, para comprovar que a vistoria foi oferecida;`]),
    p([B('d) Data do registro: '), 'para comprovar a data da visita, recomenda-se a assinatura digital deste laudo ou o seu registro em cartório, a critério do contratante.']));
  else {
    const cc = classeCons(K.conservacao), ja = jaComecou(v), quando = quandoObra(v, ', '), qd = quando && `${quando}${o.inicio ? ` (${ja ? 'iniciada em' : 'previsto para'} ${dataBR(o.inicio)})` : ''}`, um = X.nNC === 1;
    out.push(h2('10. Conclusão', 's10'), p(`Com base na vistoria realizada em ${datasIdas(v)}, conclui-se, em resposta ao objetivo deste laudo (item 2), que:`),
    p([B('a) Estado geral: '), `${P.obj} ${cc ? `tem o estado geral de conservação classificado como "${cc[1].toLowerCase()}" (classe ${cc[0]} da escala adotada pelo IBAPE/SP)` : K.conservacao ? `apresenta, de modo geral, estado de conservação ${K.conservacao.toLowerCase()}` : 'foi vistoriada nos elementos aparentes e acessíveis'}${X.nNC ? `, com ${pl(X.nNC, 'anomalia aparente', 'anomalias aparentes')} registrada${X.nNC > 1 ? 's' : ''} no item 8` : `, sem anomalias aparentes ${X.nNA ? nosVer : 'nos elementos vistoriados'}`};`]),
    p([B('b) Registro: '), X.nNC ? `${um ? 'a anomalia descrita existia' : 'as anomalias descritas existiam'} na data da vistoria${qd}, e ${um ? 'fica registrada' : 'ficam registradas'} para comparação futura. Este laudo não analisa ${um ? 'a causa dela' : 'as causas das anomalias'}${ja ? ` nem informa se ${um ? 'ela é anterior' : 'elas são anteriores'} ao início da obra` : ''};` : `fica registrado o estado ${P.objDe} na data da vistoria${qd}, para comparação futura;`]),
    itemC,
    p([B('d) Recomendação: '), `recomenda-se nova vistoria ${P.objDe} ao término da obra vizinha, ou antes, se surgirem ${X.nNC ? 'novas ' : ''}anomalias, para comparação com o estado registrado neste laudo${semAcesso(v) ? '. Como não houve acesso ao interior, recomenda-se também que o contratante notifique por escrito o responsável pelo imóvel, pelo correio ou por cartório, para comprovar que a vistoria foi oferecida' : ''};`]),
    p([B('e) Data do registro: '), 'para comprovar a data das constatações, recomenda-se a assinatura digital deste laudo ou o seu registro em cartório, a critério do contratante.']));
  }
  out.push({ table: { widths: ['*'], body: [[{ text: [B('Nota. '), 'O Código Civil (arts. 1.277 e 1.311) trata dos direitos de vizinhança e das obras que possam comprometer o prédio vizinho. Esta nota tem caráter apenas orientativo e não constitui parecer jurídico. Para a defesa de direitos, recomenda-se a consulta a advogado.'], style: 'nota', fillColor: C.off, alignment: 'justify' }]] },
    layout: { hLineWidth: () => 0, vLineWidth: i => (i === 0 ? 3.1 : 0), vLineColor: () => C.terra, paddingLeft: () => 10, paddingRight: () => 10, paddingTop: () => 7, paddingBottom: () => 6 }, margin: [0, 6, 0, 6], unbreakable: true });

  // ===== ENCERRAMENTO =====
  out.push(X.encerramento(`${11 + c1}. Encerramento`));
  return out;
}

// Anexo: termo de acompanhamento, assinado por quem acompanhou a vistoria
export function termo(X) {
  const { v, P, MM, LARG, C, h2, p, dataBR, semPonto, via } = X;
  const K = v.cautelar, LA = 80 * MM, ac = acessoDe(v), quem = !via && K.ocupanteCond ? `, na condição de ${K.ocupanteCond.toLowerCase()}` : '', dia = `a ${X.rev ? 'nova vistoria' : 'vistoria'} cautelar de vizinhança realizada em ${dataBR(dataRef(v))}`;
  const exc = v.vistoria.naoAcessados ? `, exceto ${X.inicialMin(semPonto(v.vistoria.naoAcessados))}` : '';
  return [h2(X.titAnexo('termo'), 'anx-termo'),
    p(via ? `Declaro que acompanhei ${dia} n${alvo(X)}, nos ${P.ambs} relacionados neste laudo${exc}.`
      : ac === 'nao' ? `Declaro que fui procurado(a) para ${dia} e que não autorizei a entrada n${alvo(X)}${quem}.`
        : ac === 'fora' ? `Declaro que autorizei e acompanhei, somente na parte externa, ${dia} n${alvo(X)}${quem}, com a tomada de fotografias.`
          : `Declaro que autorizei o acesso a${alvo(X)}${quem}, e que acompanhei ${dia}, com a tomada de fotografias dos ${P.ambs} relacionados neste laudo${exc}.`),
    ...(via ? [] : [p('Estou ciente de que o meu nome, os meus contatos e as imagens do imóvel constam deste laudo, que é entregue ao contratante, e são usados somente para esta finalidade, conforme a Lei nº 13.709/2018 (Lei Geral de Proteção de Dados Pessoais).')]),
    p(`A assinatura deste termo atesta apenas ${via ? 'o acompanhamento da vistoria' : ac === 'nao' ? 'essa informação' : 'a autorização e o acompanhamento'} e não implica concordância ou discordância com as constatações do laudo.`),
    { stack: [
      X.assOc ? X.imgAss(X.assOc, X.mOc, LA) : X.brancoAss(),
      { canvas: [{ type: 'line', x1: 0, y1: 0, x2: LA, y2: 0, lineWidth: 0.8, lineColor: C.graf }], margin: [0, 0, 0, 5] },
      { text: K.ocupante || 'Nome: ______________________________', font: 'Mont', bold: true, fontSize: 10, alignment: 'center' },
      { text: [!via && K.ocupanteCond, K.ocupanteTel].filter(Boolean).join(' · '), alignment: 'center', fontSize: 10, margin: [0, 2, 0, 0] }],
    margin: [(LARG - LA) / 2, 14 * MM, (LARG - LA) / 2, 0], unbreakable: true }];
}
