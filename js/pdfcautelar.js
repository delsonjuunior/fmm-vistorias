// Textos e seções do Laudo de Vistoria Cautelar de Vizinhança (edificação ou via pública).
// A cautelar só constata e documenta o estado de conservação aparente antes da obra vizinha:
// não indica causa, não avalia estabilidade e não indica reparo. Cada edificação ou trecho de rua é um laudo.
// As peças de layout (p, tabela, fichas, encerramento…) vêm do pdf.js no objeto X.
import { ANOM_EDIF, ANOM_VIA, acharAnom, classeFissura } from './roteiro-cautelar.js';

export const anomaliaDe = (v, n) => acharAnom(v.cautelar?.objeto, n.anom);
export const classe = mm => classeFissura(mm);

const comum = {
  sobre: 'LAUDO TÉCNICO DE VISTORIA', execRot: 'Responsável pela obra', exec: 'o responsável pela obra', execA: 'ao responsável pela obra', execPor: 'pelo responsável pela obra', execDe: 'do responsável pela obra',
  base: 'o estado verificado', termo: 'termo de acompanhamento', tipoCtrl: 'Vistoria cautelar de vizinhança (ABNT NBR 13752:2024)',
};
export const PERFIS = {
  edificacao: {
    ...comum, capa: 'Cautelar de\nVizinhança', nome: 'Laudo Técnico de Vistoria Cautelar de Vizinhança', curto: 'Vistoria Cautelar de Vizinhança',
    obj: 'a edificação', objDe: 'da edificação', amb: 'ambiente', ambs: 'ambientes',
    sub: () => 'Registro do estado de conservação aparente da edificação antes do início da obra vizinha',
  },
  viario: {
    ...comum, capa: 'Cautelar de\nVizinhança', nome: 'Laudo Técnico de Vistoria Cautelar de Vizinhança', curto: 'Vistoria Cautelar · Via Pública',
    obj: 'a via', objDe: 'da via', amb: 'trecho', ambs: 'trechos',
    sub: () => 'Registro do estado de conservação aparente da via pública antes do início da obra vizinha',
  },
};

const obraTxt = (X, curto = false) => {
  const o = X.v.cautelar.obra || {};
  const desc = X.semPonto(o.desc) ? X.inicialMin(X.semPonto(o.desc)) : 'obra a ser executada nas proximidades';
  if (curto) return desc;
  return `${desc}${o.executora ? `, a cargo de ${X.semPonto(o.executora)}` : ''}${o.endereco ? `, na ${X.semPonto(o.endereco)}` : ''}`;
};
const alvo = X => (X.via ? `o trecho do logradouro ${X.semPonto(X.im.endereco) || '__________'}${X.im.cidade ? `, em ${X.im.cidade}` : ''}` : `o imóvel situado na ${X.local || '__________'}`);
const alvoDe = X => alvo(X).replace(/^o /, 'do ');

export function apresentacao(X) {
  const { v, dataBR } = X;
  return `O presente laudo apresenta os resultados da vistoria cautelar de vizinhança realizada em ${dataBR(v.vistoria.data)} n${alvo(X)}, vizinho à ${obraTxt(X)}. A vistoria foi feita com base na ABNT NBR 13752:2024 para registrar, por meio de descrição e fotografias, o estado de conservação aparente ${X.P.objDe} antes do início da obra, de modo a permitir a comparação em vistoria futura. O laudo reúne as anomalias aparentes constatadas, com a localização, a caracterização e o registro fotográfico de cada uma.`;
}

export function sumario(X) {
  const { via, fotosImovel, ncsPorAmb, P } = X;
  const s = [['Folha de controle e legenda', 'controle', 1], ['1. Identificação', 's1', 1], ['2. Objetivo e finalidade', 's2', 1],
    ['3. Pressupostos, ressalvas e condições limitantes', 's3', 1], [`4. Descrição ${via ? 'da via' : 'do imóvel'}`, 's4', 1]];
  if (fotosImovel.length) s.splice(2, 0, [`1.1 Fotos gerais ${via ? 'da via' : 'do imóvel'}`, 's1-1', 2]);
  s.push(['5. Metodologia', 's5', 1], ['5.1 Procedimentos', 's5-1', 2], ['5.2 Classificação das anomalias', 's5-2', 2], ['5.3 Equipamentos', 's5-3', 2], ['5.4 Normas e referências', 's5-4', 2],
    ['6. Documentos considerados', 's6', 1], [`7. Quadro-resumo por ${P.amb}`, 's7', 1], ['8. Constatações — fichas das anomalias', 's8', 1]);
  ncsPorAmb.forEach((x, i) => s.push([`8.${i + 1} ${X.nomeA(x.a)}`, `s8-${i + 1}`, 2]));
  s.push(['9. Análise das constatações', 's9', 1], ['10. Conclusão', 's10', 1], ['11. Encerramento', 's11', 1]);
  return s;
}

export function corpo(X) {
  const { v, P, via, im, vi, c, C, MM, p, ul, h2, h3, T, th, tabela, kv, tag, centro, rowV, nota, dataBR, lista, pl, semPonto, inicialMin, inicialMai, nr } = X;
  const K = v.cautelar, o = K.obra || {};
  const out = [];
  const B = t => T(t, { bold: true });

  // ===== 1. IDENTIFICAÇÃO =====
  const insc = c.exibirCpf && X.docC ? `${X.cFem ? 'inscrita' : 'inscrito'} no ${X.tipoDoc} sob o nº ${X.docC}, ` : '';
  out.push(h2('1. Identificação', 's1'),
    p(`${X.quem}, ${insc}solicitou a elaboração do presente ${P.nome} ${alvoDe(X)}, vizinho à ${obraTxt(X)}, para registrar o estado de conservação aparente ${P.objDe} antes do início da obra.`),
    kv([['Contratante', X.nomeC || '—'],
      [via ? 'Via vistoriada' : 'Imóvel vistoriado', [im.endereco, !via && im.unidade, im.cidade].filter(Boolean).join(', ') || '—'],
      ...(K.ocupante ? [[via ? 'Acompanhante' : 'Proprietário / ocupante', `${K.ocupante}${!via && K.ocupanteCond ? ` (${K.ocupanteCond.toLowerCase()})` : ''}`]] : []),
      ['Obra vizinha', inicialMai(obraTxt(X, true))],
      ...(o.executora ? [['Responsável pela obra', semPonto(o.executora)]] : []),
      ...(o.endereco ? [['Endereço da obra', semPonto(o.endereco)]] : []),
      ...(nr(o.distancia) ? [['Distância aproximada', `${String(o.distancia).replace('.', ',')} m`]] : []),
      ...(o.inicio ? [['Início previsto da obra', dataBR(o.inicio)]] : [])]));
  if (X.fotosImovel.length) out.push(h3(`1.1 Fotos gerais ${via ? 'da via' : 'do imóvel'}`, 's1-1'),
    ...X.blocoFotos(X.fotosImovel.map((f, i) => ({ im: X.img[X.fid(f)], leg: `Foto ${i + 1}${f.leg ? ` — ${f.leg}` : ''}` })), v.layFotosImovel || 'auto'));

  // ===== 2. OBJETIVO =====
  out.push(h2('2. Objetivo e finalidade', 's2'),
    p(`O presente laudo tem por objetivo constatar e registrar, por meio de descrição e fotografias, o estado de conservação aparente ${via ? 'da via identificada' : 'do imóvel identificado'} no item 1, identificando e caracterizando as anomalias existentes na data da vistoria, antes do início da obra vizinha.`),
    p(`A finalidade é constituir registro técnico do estado preexistente ${P.objDe}, que permita, em vistoria futura, a comparação com o estado encontrado durante ou após a obra, resguardando os interesses do proprietário ${P.objDe} e do responsável pela obra.`));

  // ===== 3. PRESSUPOSTOS =====
  const cond = [];
  if (vi.naoAcessados) cond.push(`Não houve acesso aos seguintes locais na data da vistoria: ${inicialMin(semPonto(vi.naoAcessados))}. Esses locais não estão abrangidos pelas constatações deste laudo.`);
  if (!via && K.ocupante) cond.push(`A vistoria foi acompanhada por ${semPonto(K.ocupante)}${K.ocupanteCond ? `, ${K.ocupanteCond.toLowerCase()}` : ''}${K.assOcupante ? ', que assinou o termo de acompanhamento (Anexo D)' : ''}.`);
  if (vi.acompanhantes) cond.push(`Acompanharam também a vistoria: ${semPonto(vi.acompanhantes)}.`);
  if (!cond.length) cond.push(`Na data da vistoria, todos os ${P.ambs} relacionados neste laudo foram acessados.`);
  out.push(h2('3. Pressupostos, ressalvas e condições limitantes', 's3'),
    ul([
      ['A vistoria cautelar ', B('constata e documenta o estado de conservação aparente'), ` ${P.objDe} na data da vistoria, antes do início da obra vizinha, para servir de referência em comparação futura.`],
      ['A vistoria foi realizada por inspeção visual e com o auxílio de instrumentos não destrutivos, e se limitou aos elementos ', B('aparentes e acessíveis'), ' na data da vistoria.'],
      ['Este laudo ', B('não analisa as causas'), ' das anomalias, não avalia a estabilidade ou a segurança estrutural e não indica soluções de reparo.'],
      'Não foram realizados ensaios, aberturas, desmontagens ou sondagens.',
      ...(via ? [] : ['Móveis, objetos, revestimentos de parede e de piso e forros não foram removidos; as superfícies por eles encobertas não foram verificadas.']),
      'Este laudo não se pronuncia sobre a responsabilidade por danos que venham a ocorrer, nem constitui parecer jurídico.',
      'Foram admitidas como corretas as informações prestadas pelo contratante e por quem acompanhou a vistoria, de boa-fé.']),
    { stack: [h3('Condições desta vistoria', undefined, false), p(cond.join(' '))], unbreakable: true });

  // ===== 4. DESCRIÇÃO =====
  const ambTxt = lista(X.ambsU.map(a => inicialMin(a.nome))) || '—';
  if (via) {
    out.push(h2('4. Descrição da via', 's4'),
      p(`O objeto da presente vistoria é ${alvo(X)}${nr(K.extensao) ? `, com extensão aproximada de ${String(K.extensao).replace('.', ',')} m` : ''}. Para a vistoria, a via foi dividida em ${pl(X.ambsU.length, 'trecho', 'trechos')}: ${ambTxt}.`),
      kv([['Logradouro', semPonto(im.endereco) || '—'], ['Cidade', im.cidade || '—'],
        ...(nr(K.extensao) ? [['Extensão do trecho', `${String(K.extensao).replace('.', ',')} m`]] : []),
        ...(nr(K.largura) ? [['Largura da pista', `${String(K.largura).replace('.', ',')} m`]] : []),
        ...(K.pavimento ? [['Pavimento da pista', K.pavimento]] : []), ...(K.calcadas ? [['Calçadas', K.calcadas]] : []),
        ...(K.drenagem ? [['Drenagem', K.drenagem]] : []), ...(K.trafego ? [['Tráfego', K.trafego]] : []),
        ...(K.conservacao ? [['Estado geral de conservação', K.conservacao]] : [])]));
  } else {
    const ti = X.ti;
    const carac = [K.uso && `de uso ${K.uso.toLowerCase()}`, nr(K.pavimentos) && pl(+K.pavimentos, 'pavimento', 'pavimentos'), nr(K.idade) && `com idade aparente de ${K.idade} anos`].filter(Boolean);
    out.push(h2('4. Descrição do imóvel', 's4'),
      p(`O imóvel objeto da presente vistoria é ${ti?.tipologia || 'uma edificação'} situad${/^uma /.test(ti?.tipologia || 'uma') ? 'a' : 'o'} na ${X.local || '__________'}${carac.length ? `, ${lista(carac)}` : ''}.`),
      p(`A vistoria compreendeu ${ambTxt}.`),
      kv([...(K.uso ? [['Uso', K.uso]] : []), ...(nr(K.pavimentos) ? [['Pavimentos', String(K.pavimentos)]] : []), ...(nr(K.idade) ? [['Idade aparente', `${K.idade} anos`]] : []),
        ...(K.estrutura ? [['Estrutura', K.estrutura]] : []), ...(K.cobertura ? [['Cobertura', K.cobertura]] : []), ...(K.padrao ? [['Padrão construtivo', K.padrao]] : []),
        ...(nr(im.areaMemorial) ? [['Área construída aproximada', `${im.areaMemorial} m² (informada)`]] : []),
        ...(K.conservacao ? [['Estado geral de conservação', K.conservacao]] : [])]));
  }

  // ===== 5. METODOLOGIA =====
  out.push(h2('5. Metodologia', 's5'), h3('5.1 Procedimentos', 's5-1'),
    p(`A vistoria foi realizada em ${dataBR(vi.data)}, com percurso por todos os ${P.ambs} ${P.objDe} relacionados no item 7. Em cada ${P.amb}, os elementos foram verificados visualmente e registrados em fotografia geral e, quando havia anomalia, em fotografia de detalhe.`),
    p(`Cada anomalia foi identificada por número sequencial (AN-01, AN-02…), na ordem do percurso da vistoria, e descrita em ficha própria (item 8), com a localização, o tipo, a abertura medida com fissurômetro e a extensão aproximada, quando mensuráveis.${X.temB ? ' A localização de cada anomalia consta também do croqui do Anexo B.' : ''}`),
    h3('5.2 Classificação das anomalias', 's5-2'));
  if (via) {
    out.push(p('As anomalias do pavimento foram nomeadas conforme a terminologia da norma DNIT 005/2003-TER; para guias, sarjetas, calçadas e dispositivos de drenagem, foi adotada a descrição usual do elemento.'),
      tabela([16 * MM, '*'], [[th('Código', { alignment: 'center' }), th('Anomalia')], ...ANOM_VIA.map(a => [T(a.k, { alignment: 'center', bold: true }), a.t])]));
  } else {
    const fis = ANOM_EDIF.filter(a => a.fis), outras = ANOM_EDIF.filter(a => !a.fis);
    out.push(p('As aberturas lineares em paredes, pisos e tetos foram classificadas pela abertura medida com fissurômetro, conforme o quadro abaixo, de uso corrente na literatura técnica. A classificação é só descritiva e não indica a causa nem a gravidade.'),
      tabela([16 * MM, 40 * MM, '*'], [[th('Código', { alignment: 'center' }), th('Classe'), th('Abertura')], ...fis.map(a => [T(String(a.k), { alignment: 'center', bold: true }), a.t, inicialMai(a.d)])]),
      p(`As demais anomalias foram registradas pelo tipo: ${lista(outras.map(a => `${a.k} – ${inicialMin(a.t)}`))}.`));
  }
  const eqs = X.eqs;
  out.push(h3('5.3 Equipamentos', 's5-3'),
    p(eqs.length ? `Foram utilizados durante a vistoria os seguintes equipamentos de auxílio à inspeção: ${eqs.map(e => `${e.nome.toLowerCase()} ${e.modelo}${e.uso ? `, para ${e.uso}` : ''}`).join('; ')}.` : 'A vistoria foi realizada por inspeção visual, com fissurômetro, trena e registro fotográfico.'),
    h3('5.4 Normas e referências', 's5-4'),
    ul(['ABNT NBR 13752:2024 – Perícias de engenharia na construção civil;',
      ...(via ? ['DNIT 005/2003-TER – Defeitos nos pavimentos flexíveis e semirrígidos – Terminologia;'] : ['ABNT NBR 16747:2020 – Inspeção predial – Diretrizes, conceitos, terminologia e procedimento;', 'ABNT NBR 15575:2021 e emendas – Edificações habitacionais – Desempenho (terminologia dos sistemas);']),
      'Código Civil (Lei nº 10.406/2002), arts. 1.277 e 1.311 – Direitos de vizinhança e obras que possam afetar o prédio vizinho.']));

  // ===== 6. DOCUMENTOS =====
  const docs = X.docs, rec = d => !!v.documentos[d.k];
  out.push(h2('6. Documentos considerados', 's6'),
    p('Para a elaboração deste laudo, foram solicitados os documentos relacionados no quadro abaixo, com a indicação dos que foram disponibilizados.'),
    tabela(['*', 22 * MM, 22 * MM, '*'], [[th('Documento'), th('Solicitado', { alignment: 'center' }), th('Recebido', { alignment: 'center' }), th('Observação')],
      ...docs.map(d => [d.t, T('Sim', { alignment: 'center' }), rec(d) ? T('Sim', { alignment: 'center' }) : T('Não', { alignment: 'center', bold: true, color: C.terra }), rec(d) ? d.obs : 'Não disponibilizado até a emissão'])]));

  // ===== 7. QUADRO-RESUMO =====
  out.push({ text: '', pageBreak: 'before' }, h2(`7. Quadro-resumo por ${P.amb}`, 's7'),
    p(`Os quadros abaixo apresentam, para cada ${P.amb}, a situação dos elementos verificados. Os elementos com anomalia remetem às fichas do item 8.`),
    tabela(['*', '*', '*', '*'], [[th(P.ambs, { alignment: 'center' }), th('Itens verificados', { alignment: 'center' }), th('Anomalias', { alignment: 'center' }), th('Não verificados', { alignment: 'center' })],
      [T(String(X.ambsU.length), { alignment: 'center', bold: true }), T(String(X.nItens), { alignment: 'center', bold: true }), T(String(X.nNC), { alignment: 'center', bold: true, color: C.terra }), T(String(X.nNA), { alignment: 'center', bold: true })]]));

  for (const a of X.ordem) {
    const fg = X.img[a.fotoGeral];   // foto geral do ambiente: ao lado da tabela dele
    const WC = fg ? [34 * MM, 28 * MM, 14 * MM, X.LARG - 44 * MM - 4 * MM - 76 * MM] : [40 * MM, 32 * MM, 24 * MM, X.LARG - 96 * MM];
    const grupos = X.gruposDoAmbiente(a, v), nAmb = X.ncsOrd.filter(n => n.ambId === a.id), linhas = [], sem = [];
    for (const g of grupos) {
      const ncs = nAmb.filter(n => g.itens.some(i => i.id === n.itemId)), st = g.itens.map(i => a.itens[i.id] || {}), na = st.filter(x => x.s === 'NA' || !x.s);
      const mot = arr => [...new Set(arr.map(x => (x.motivo || 'sem resposta').toLowerCase()))].join(', ');
      if (ncs.length) linhas.push(rowV(WC, [g.nome, centro([tag('nc')]), T(ncs.map(n => X.nums[n.id]).join(' · '), { alignment: 'center' }), ncs.map(n => n.titulo).join('; ')]));
      else if (st.every(x => x.s === 'IN')) linhas.push(rowV(WC, [g.nome, centro([tag('in')]), T('—', { alignment: 'center' }), '']));
      else if (na.length === st.length) linhas.push(rowV(WC, [g.nome, centro([tag('na')]), T('—', { alignment: 'center' }), inicialMai(mot(na))]));
      else if (na.length) linhas.push(rowV(WC, [g.nome, centro([tag('c')]), T('—', { alignment: 'center' }), `${pl(na.length, 'item não verificado', 'itens não verificados')} (${mot(na)})`]));
      else sem.push(g.nome);
    }
    if (sem.length) linhas.push(rowV(WC, [sem.length > 1 ? lista(sem.map((x, i) => (i ? x.toLowerCase() : x))) : sem[0], centro([tag('c')]), T('—', { alignment: 'center' }), '']));
    if (!linhas.length) continue;
    out.push({ stack: [
      { columns: [{ width: '*', text: X.nomeA(a), font: 'Mont', bold: true, fontSize: 9, color: C.terra }, { width: 'auto', text: nAmb.length ? pl(nAmb.length, 'anomalia', 'anomalias') : 'sem anomalias', font: 'Mont', fontSize: 7.6, color: C.cinza, margin: [0, 1.2, 0, 0] }], margin: [0, 6, 0, 4] },
      fg ? { columns: [{ width: 44 * MM, stack: [X.figura(fg, [44 * MM, 33 * MM], 'Foto geral')], margin: [0, 2, 0, 0] }, { width: '*', stack: [tabela([WC[0], WC[1], WC[2], '*'], [[th('Elemento'), th('Situação', { alignment: 'center' }), th('Fichas', { alignment: 'center' }), th('Observação')], ...linhas])] }], columnGap: 4 * MM } : tabela([40 * MM, 32 * MM, 24 * MM, '*'], [[th('Elemento'), th('Situação', { alignment: 'center' }), th('Fichas', { alignment: 'center' }), th('Observação')], ...linhas])], unbreakable: linhas.length <= 14 });
  }

  // ===== 8. FICHAS =====
  out.push({ text: '', pageBreak: 'before' }, h2('8. Constatações — fichas das anomalias', 's8'));
  if (!X.ncsOrd.length) out.push(p(`Não foram constatadas anomalias aparentes nos elementos vistoriados ${P.objDe}.`));
  else out.push(p(`As anomalias constatadas são apresentadas a seguir, agrupadas por ${P.amb}, na ordem do percurso da vistoria. Cada ficha contém a localização, a descrição, a caracterização (tipo, abertura e extensão, quando mensuráveis) e o registro fotográfico correspondente.`));
  // as fichas são montadas pelo pdf.js (mesmo layout do laudo de recebimento) e entram aqui
  const fichas = [];
  X.fichas('8', a => X.nomeA(a), fichas);
  out.push(...fichas);

  // ===== 9. ANÁLISE =====
  const porTipo = {};
  for (const n of X.ncsOrd) { const an = anomaliaDe(v, n); const k = an ? `${an.k} · ${an.t}` : 'Sem tipo'; (porTipo[k] ||= []).push(X.nums[n.id]); }
  const grandes = via ? [] : X.ncsOrd.filter(n => (nr(n.abertura) || 0) >= 1);
  out.push(h2('9. Análise das constatações', 's9'),
    p(`Na vistoria, foram verificados ${X.nItens} itens em ${pl(X.ambsU.length, P.amb, P.ambs)}. Desses, ${X.nC} não apresentaram anomalia aparente e ${pl(X.nNC, 'apresentou anomalia, descrita', 'apresentaram anomalias, descritas')} em ${pl(X.nNC, 'ficha', 'fichas')}.${X.nNA ? ` ${pl(X.nNA, 'item não foi verificado', 'itens não foram verificados')}, por ${lista([...X.naMotivos])}.` : ''}${X.nIN ? ` ${pl(X.nIN, 'item não se aplica', 'itens não se aplicam')} ${P.objDe.replace(/^da /, 'à ')}.` : ''}`));
  if (Object.keys(porTipo).length) out.push(p('As anomalias constatadas, por tipo:'),
    tabela(['*', 22 * MM, 60 * MM], [[th('Tipo de anomalia'), th('Quantidade', { alignment: 'center' }), th('Fichas')],
      ...Object.entries(porTipo).sort((a, b) => b[1].length - a[1].length).map(([k, arr]) => [k, T(String(arr.length), { alignment: 'center' }), arr.join(' · ')])]));
  if (grandes.length) out.push(p(`${grandes.length === 1 ? 'A anomalia' : 'As anomalias'} ${lista(grandes.map(n => X.nums[n.id]))} ${grandes.length === 1 ? 'tem' : 'têm'} abertura igual ou superior a 1,0 mm. Recomenda-se que ${grandes.length === 1 ? 'seja acompanhada' : 'sejam acompanhadas'} durante a obra, por exemplo com selos de monitoramento datados, para que eventual evolução possa ser constatada.`));

  // ===== 10. CONCLUSÃO =====
  out.push(h2('10. Conclusão', 's10'), p(`Com base na vistoria realizada em ${dataBR(vi.data)}, conclui-se, em resposta ao objetivo deste laudo (item 2), que:`),
    p([B('a) Estado geral: '), `${P.obj.replace(/^a /, 'a ')} ${K.conservacao ? `apresenta, de modo geral, estado de conservação ${K.conservacao.toLowerCase()}` : 'foi vistoriada nos elementos aparentes e acessíveis'}${X.nNC ? `, com ${pl(X.nNC, 'anomalia aparente', 'anomalias aparentes')} registrada${X.nNC > 1 ? 's' : ''} no item 8` : ', sem anomalias aparentes nos elementos vistoriados'};`]),
    p([B('b) Registro: '), `${X.nNC ? `as anomalias descritas existiam na data da vistoria, antes do início da obra vizinha${o.inicio ? ` (previsto para ${dataBR(o.inicio)})` : ''}, e ficam registradas para comparação futura` : `fica registrado o estado ${P.objDe} na data da vistoria, antes do início da obra vizinha${o.inicio ? ` (previsto para ${dataBR(o.inicio)})` : ''}, para comparação futura`}. Este laudo não analisa as causas das anomalias;`]),
    p([B('c) Itens não verificados: '), X.nNA ? `${pl(X.nNA, 'item não pôde ser verificado', 'itens não puderam ser verificados')}, por ${lista([...X.naMotivos])}; o estado desses elementos não está registrado neste laudo;` : 'todos os itens previstos foram verificados;']),
    p([B('d) Recomendação: '), `recomenda-se nova vistoria ${P.objDe} ao término da obra vizinha, ou antes, se surgirem novas anomalias, para comparação com o estado registrado neste laudo.`]));
  out.push({ table: { widths: ['*'], body: [[{ text: [B('Nota. '), 'O Código Civil (arts. 1.277 e 1.311) trata dos direitos de vizinhança e das obras que possam comprometer o prédio vizinho. Esta nota tem caráter apenas orientativo e não constitui parecer jurídico. Para a defesa de direitos, recomenda-se a consulta a advogado.'], style: 'nota', fillColor: C.off, alignment: 'justify' }]] },
    layout: { hLineWidth: () => 0, vLineWidth: i => (i === 0 ? 3.1 : 0), vLineColor: () => C.terra, paddingLeft: () => 10, paddingRight: () => 10, paddingTop: () => 7, paddingBottom: () => 6 }, margin: [0, 6, 0, 6], unbreakable: true });

  // ===== 11. ENCERRAMENTO =====
  out.push(X.encerramento('11. Encerramento'));
  return out;
}

// Anexo D: termo de acompanhamento, assinado por quem acompanhou a vistoria
export function termo(X) {
  const { v, P, MM, LARG, C, h2, p, dataBR, semPonto, via } = X;
  const K = v.cautelar, LA = 80 * MM;
  return [h2('Anexo D — Termo de acompanhamento da vistoria', 'aD'),
    p(`Declaro que acompanhei a vistoria cautelar de vizinhança realizada em ${dataBR(v.vistoria.data)} n${alvo(X)}${!via && K.ocupanteCond ? `, na condição de ${K.ocupanteCond.toLowerCase()}` : ''}, e que foi dado acesso aos ${P.ambs} relacionados neste laudo${v.vistoria.naoAcessados ? `, exceto ${X.inicialMin(semPonto(v.vistoria.naoAcessados))}` : ''}.`),
    p('A assinatura deste termo atesta apenas o acompanhamento da vistoria e não implica concordância ou discordância com as constatações do laudo.'),
    { stack: [
      X.assOc ? X.imgAss(X.assOc, X.mOc, LA) : X.brancoAss(),
      { canvas: [{ type: 'line', x1: 0, y1: 0, x2: LA, y2: 0, lineWidth: 0.8, lineColor: C.graf }], margin: [0, 0, 0, 5] },
      { text: K.ocupante || 'Nome: ______________________________', font: 'Mont', bold: true, fontSize: 10, alignment: 'center' },
      { text: [!via && K.ocupanteCond, K.ocupanteTel].filter(Boolean).join(' · '), alignment: 'center', fontSize: 10, margin: [0, 2, 0, 0] }],
    margin: [(LARG - LA) / 2, 14 * MM, (LARG - LA) / 2, 0], unbreakable: true }];
}
