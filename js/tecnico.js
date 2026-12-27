// Telas da inspeção predial e da investigação de manifestações patológicas, mais a ficha técnica usada por elas e pela vistoria para compra (telacompra.js).
// Também é por aqui que se abrem as telas da vistoria para compra, as da locação (telalocacao.js) e as do parecer técnico (telaparecer.js).
// As ferramentas da tela principal chegam por ligar(); assim este arquivo não depende do app.js.
import * as db from './db.js';
import * as cfg from './config.js';
import { semQuebra } from './numero.js';
import { MANIF, manif, buscarManif, SISTEMAS, semAcento, minuscula, variacoes } from './catalogo.js';
import { TERAPIAS, terapia, material, TIPO_TER, QUEM_TER } from './terapias.js';
import { ENSAIOS, DO_TEMA, ensaio, lerLinha, lerConjunto, colsEnsaio, nLeituras, pontoNovo, registroNovo } from './ensaios.js';
import { diaTxt } from './medicoes.js';
import { antesDasLeituras, desenhoDaTela, ligarMedicoes } from './telamedicoes.js';
import { HIPOTESES, PERGUNTAS, hipotese, triagem } from './hipoteses.js';
import { LOCAIS_INSP, AMBIENTES_INSP, gruposInspecao, ROTULOS_INSP, MOTIVOS_INSP, ORIGENS, CRITERIOS, patamar, PATAMARES, GUT, PRAZOS, textoPrazo, TETO, produtoGUT, prazoSugerido,
  GRUPOS_DOC, STATUS_DOC, MANUT, ROT_MANUT, USO_IRREG, USOS_ED, EXPOSICAO, TIPOLOGIAS, ANAMNESE_INSP, idadeEd, prazoDaLei, CERTIFICACAO, proximaSugerida, textoMeses, ehAuto } from './roteiro-inspecao.js';
import { leiDe, disseGar } from './autovistoria.js';
import * as Auto from './telaauto.js';
import { TEMAS, LOCAIS_INV, AMBIENTES_INV, ROTULOS_INV, MOTIVOS_INV, SINTOMA, ORIGENS_INV, NATUREZAS, SITUACAO_HIP, NAO_REC } from './roteiro-investigacao.js';
import { AMBIENTES_COMPRA, LOCAIS_COMPRA, ROTULOS_COMPRA, MOTIVOS_COMPRA } from './roteiro-compra.js';
import * as Comp from './telacompra.js';
import { cartaoLista } from './telamateriais.js';
import { LOCAIS_LOC, AMBIENTES_LOC, ROTULOS_LOC, ROTULOS_SAI, MOTIVOS_LOC, ehLoc, ehSaida } from './roteiro-locacao.js';
import * as Loc from './telalocacao.js';
import * as Par from './telaparecer.js';
import { ehPar } from './parecer.js';
import { refazerEquip, caixaRelato, ligarRelato } from './caso.js';
import { ehInsp, ehInv, ehCompra, ehTec, comPrioridade, tecDe, tecVazio, tituloFicha, aplicarManif, origensSugeridas, nomeOrigem, nomeNatureza, medidas, pedeMedidas, areaDe, avisoFissura, prazoDe, limiteDe, textoPrazoDe, planoDeAcao, resumoDocs, resumoManut, sistemas, conclusaoAuto,
  evidencias, nomeEnsaio, codEnsaio, ncsOrdenadas, locaisReais, pctVisitado, plural, listaTxt, artNome } from './analise.js';
import { nomeAmb, palavra } from './laudo.js';
import { resolvida } from './revisao.js';
import { indice, partesDosTitulos, irAoProximo } from './indice.js';
import { responsavel, textoPedido, docsDiferentes, docsParaLaudo, docsParaCadastro } from './clientes.js';
import { linhaDoc, noLugar, pedirDocs } from './pedirdocs.js';
import { hojeISO } from './gestao.js';
import { receberFotos } from './guarda.js';
import { excluirFotos, botaoArrumar } from './arrumarfotos.js';
import { umaLinha, ehTexto } from './campos.js';
import { objeto, objetosDe, tituloDe as tituloObj, subtituloAuto, objetivos, prontos, respostaAuto } from './objetivos.js';
export { ehInsp, ehInv, ehCompra, ehTec, tecVazio, aplicarManif, medidas };
export { descricaoTec } from './analise.js';

export let C;   // { v, app, $, esc, topo, modal, confirmar, toast, salvar, btnI, dataBR, campo, opcoes, pegar, definir, urlFoto, figFoto, ligarFotos, excluirFotoAnot, novaNC, mascarar, trena }
export const ligar = c => { C = c; };
const V = () => C.v(), esc = s => C.esc(s), I = k => C.btnI(k);
const cheio = s => String(s ?? '').trim() !== '';

// ---------- o que muda nas telas comuns ----------
export const PERFIL = {
  inspecao: { rot: ROTULOS_INSP, motivos: MOTIVOS_INSP, restantes: 'sem anomalia', outra: 'anomalia', termo: ['anomalia', 'anomalias'], lista: 'Anomalias e falhas registradas', locais: LOCAIS_INSP, status: 'statusInsp', unidade: 'u', ambs: ['Unidade inteira'] },
  patologia: { rot: ROTULOS_INV, motivos: MOTIVOS_INV, restantes: 'sem manifestação', outra: 'manifestação', termo: ['manifestação', 'manifestações'], lista: 'Manifestações registradas', locais: LOCAIS_INV, status: 'statusInv', unidade: 'a', ambs: ['Unidade inteira'] },
  compra: { rot: ROTULOS_COMPRA, motivos: MOTIVOS_COMPRA, restantes: 'sem problema aparente', outra: 'ocorrência', termo: ['ocorrência', 'ocorrências'], lista: 'Ocorrências registradas', locais: LOCAIS_COMPRA, status: 'statusCompra', unidade: 'q', ambs: ['Unidade inteira'] },
};
// locação: fora do objeto de cima porque a saída usa outros nomes. A ficha dela é simples, sem causa nem prioridade: não passa por ehTec
const LOCACAO = { rot: ROTULOS_LOC, motivos: MOTIVOS_LOC, restantes: 'em ordem', outra: 'ocorrência', termo: ['ocorrência', 'ocorrências'], lista: 'Ocorrências registradas', locais: LOCAIS_LOC, status: 'statusLoc', unidade: 'q', ambs: ['Unidade inteira'] };
const LOC_SAIDA = { ...LOCACAO, rot: ROTULOS_SAI, restantes: 'iguais à entrada', status: 'statusSai' };
export const perfil = v => (ehLoc(v) ? (ehSaida(v) ? LOC_SAIDA : LOCACAO) : PERFIL[v?.tipoLaudo] || null);
// locais sugeridos no "+ Adicionar ambiente" e na lista pronta
export const locaisSugeridos = v => (ehLoc(v) ? AMBIENTES_LOC[v.imovel.tipo] || AMBIENTES_LOC.apartamento : ehCompra(v) ? AMBIENTES_COMPRA[v.imovel.tipo] || AMBIENTES_COMPRA.apartamento : ehInsp(v) ? AMBIENTES_INSP[v.imovel.tipo] || AMBIENTES_INSP.edificio
  : (v.invest.temas.length ? v.invest.temas : ['out']).flatMap(k => AMBIENTES_INV[k] || []).filter((a, i, l) => l.findIndex(b => b.nome === a.nome) === i));

// ---------- textos do botão "i" ----------
export const INFO_TEC = {
  statusInsp: ['Como marcar cada item', 'Olhe o sistema como ele está hoje.\n- Sem anomalia: foi olhado e está em ordem.\n- Com anomalia: há defeito ou falha de manutenção, de uso ou de operação. O app abre a ficha.\n- Inexistente: este local não tem o item.\n- Não inspecionado: existe, mas não deu para ver. Escolha o motivo, porque ele aparece no laudo.\nO "i" de cada item mostra o que procurar.'],
  statusInv: ['Como marcar cada item', 'Percorra também os locais que parecem bons: saber onde o problema não aparece ajuda a achar a causa.\n- Sem manifestação: foi olhado e não há sinal do problema.\n- Com manifestação: há sinal. O app abre a ficha para medir e fotografar.\n- Não se aplica: o local não tem esse elemento.\n- Não verificado: existe, mas não deu para ver. Escolha o motivo.'],
  locaisSug: ['Locais da vistoria', 'O app sugere os locais mais comuns. Cada local tem a sua lista de itens.\n- Desmarque o que não existe.\n- Andares iguais podem ficar em um local só, desde que todos sejam percorridos.\n- Você pode renomear, acrescentar e remover depois.\nPara vistoriar apartamentos por amostragem, use "Pavimentos, blocos e amostragem".'],
  tipoImovelTec: ['Tipo de imóvel', 'Escolha o que está sendo vistoriado. O app usa a resposta para sugerir os locais da vistoria e para escrever a descrição no laudo.\nSe trocar depois, os locais já criados continuam na lista.'],
  opcionaisTec: ['Opcionais do laudo', 'Ligue só o que vai entrar neste laudo:\n- ART: anexa o PDF do documento de responsabilidade técnica. A lei pede ART em todo serviço de engenharia, registrada antes de começar. Na inspeção predial, ela também precisa sair no laudo.\n- Croqui: planta com o número de cada registro no lugar certo.\n- Fotos gerais: fachada, entorno e entrada.\n- Passo a passo dos serviços: explica como fazer cada serviço indicado, com materiais e cuidados. Sem ele, o laudo fica mais curto e traz só a lista dos serviços.\nDá para ligar ou desligar depois, sem perder o que já foi feito.'],
  tituloTec: ['Título', 'Diga em poucas palavras o elemento e o problema.\n- O app preenche com a manifestação escolhida.\n- Se você editar, o seu texto é mantido.\nEscreva só o que se vê: a causa tem lugar próprio na análise.'],
  // edificação
  respLegal: ['Responsável legal', 'É quem responde pela edificação: o síndico, no condomínio; o proprietário ou a administradora, nos demais casos.\nA norma de inspeção predial pede que ele conste no laudo, mesmo quando outra pessoa contratou o serviço.'],
  idadeEd: ['Idade da edificação', 'A idade conta do início da ocupação. Sem essa data, usa-se a do Habite-se.\n- Informe o mês e o ano, como 08/1994.\n- Sem documento, use a data informada pelo responsável e registre isso nas observações.\nA idade ajuda a entender o desgaste e entra no prazo da próxima inspeção.'],
  exposicao: ['Ambiente em volta', 'O ambiente muda a velocidade do desgaste, principalmente do concreto armado e dos metais.\n- Litoral: a maresia acelera a corrosão.\n- Urbana: fuligem e gases dos veículos.\n- Industrial: fumaça e vapores.\n- Respingos de maré ou produto químico: a condição mais severa.\nO laudo cita a classe de agressividade da ABNT NBR 6118, de I a IV.'],
  tipologia: ['Como é a edificação', 'Marque o que existe em cada sistema. Pode marcar mais de um.\nEssa descrição é exigida no laudo e mostra quais sistemas deveriam ser inspecionados. O que não foi possível saber fica em branco: registre nas observações.'],
  anamneseInsp: ['Histórico', 'É a conversa com quem conhece o prédio: síndico, zelador, moradores antigos.\n- Pergunte antes de começar a vistoria.\n- Anote o que a pessoa disse, com a data aproximada.\n- No laudo, sai como informação recebida, e não como constatação.'],
  // documentos, manutenção e uso
  docsInsp: ['Documentos', 'A inspeção predial inclui a análise dos documentos, e a falta deles também é registrada. Comece por "Pedir os que faltam": o app monta a mensagem e anota a data do pedido.\n- Recebido: a cópia foi entregue. Informe a validade, quando houver.\n- Não apresentado: foi pedido e não veio.\n- Não existe: o responsável disse que não há.\n- Não se aplica: o prédio não tem o sistema.\nO que já tem resposta fica em uma linha: toque nela para mudar ou anotar.\nDocumento vencido ou ausente que afeta a segurança pode virar uma ficha, com um toque.\nSe o laudo estiver ligado a um cliente, as respostas podem ir para o cadastro dele, que avisa quando a validade estiver perto.'],
  manutInsp: ['Avaliação da manutenção', 'A norma pede para dizer se a manutenção atende ou não atende em cada aspecto.\n- Baseie-se nos documentos recebidos e no que foi visto.\n- Em "Não atende", escreva o motivo em uma frase.\n- Sem programa de manutenção, os quatro primeiros itens não atendem.'],
  usoInsp: ['Avaliação do uso', 'O uso é regular quando está de acordo com o projeto e com as orientações do manual.\nÉ irregular quando há, por exemplo, sobrecarga, reforma sem responsável técnico ou rota de fuga ocupada. Marque os pontos encontrados.'],
  // prioridade
  planoInsp: ['Plano de ação', 'É a lista das anomalias na ordem em que devem ser resolvidas.\n- Primeiro vem a prioridade da norma: 1, 2 ou 3.\n- Dentro da mesma prioridade, vem antes o menor prazo.\n- Com o mesmo prazo, vem antes a maior nota GUT.\nO prazo é a sugestão do app, que você pode mudar na ficha. Compare os itens entre si: dois problemas parecidos devem ter notas parecidas.'],
  origem: ['Origem', 'A norma pede para dizer de onde vem o problema:\n- Anomalia construtiva: nasceu no projeto, no material ou na obra.\n- Anomalia exógena: foi causada por algo de fora.\n- Anomalia funcional: fim da vida útil.\n- Falha de manutenção, de uso ou de operação.\n- Não classificável: a vistoria visual não basta.\nO app sugere pela causa que você marcou, mas só entra no laudo o que você aceitar. Na dúvida, use "Não classificável" e recomende o ensaio.'],
  prioridade: ['Prioridade', 'A prioridade vem da norma e depende do efeito do problema, e não do tamanho dele.\n- Prioridade 1: afeta a saúde, a segurança, o funcionamento, a vida útil, o custo ou o meio ambiente.\n- Prioridade 2: prejudica parte do funcionamento, sem risco.\n- Prioridade 3: pode ser planejada.\nEscolha a frase que explica o motivo: ela sai no laudo.'],
  gut: ['Notas GUT', 'É uma ferramenta de gestão usada pela empresa para ordenar os itens da mesma prioridade. Não faz parte da norma, e o laudo informa isso.\n- Gravidade: o tamanho do dano, se nada for feito.\n- Urgência: quanto tempo dá para esperar.\n- Tendência: a velocidade com que piora.\nCada nota vai de 1 a 5, e o resultado é a multiplicação das três.'],
  prazo: ['Prazo', 'É até quando o serviço deve começar, contando da entrega do laudo. A norma dá a ordem de prioridade; os dias são referência da empresa.\nA nota de urgência define o prazo:\n- Urgência 5: imediato.\n- Urgência 4: até 30 dias.\n- Urgência 3: 90 dias na prioridade 1 e 6 meses na 2.\n- Urgência 1 ou 2: o limite da prioridade.\nLimites: 90 dias na prioridade 1, 1 ano na 2 e 2 anos na 3. Você pode escolher outro prazo, e o app avisa se passar do limite.\nRisco imediato se comunica na hora, por escrito, sem esperar o laudo.'],
  causasFicha: ['Causas prováveis', 'Marque só a causa que combina com o que você viu. Pode marcar mais de uma.\nA inspeção predial é visual: ela indica causas prováveis e não prova a causa. No laudo, elas saem como "causas prováveis, a confirmar".\nCada causa mostra o sinal que a reforça e o ensaio que confirma ou descarta.'],
  efeito: ['Consequência e medida imediata', 'A consequência explica o que acontece se nada for feito. Ela ajuda o síndico a aprovar o serviço.\nA medida imediata é o que se faz hoje, antes do reparo: isolar, desligar, escorar. Deixe em branco quando não houver.'],
  tratFicha: ['Tratamento e ensaios', 'São sugestões do catálogo da empresa para esta manifestação.\n- Toque no nome para ver o passo a passo, os materiais e os cuidados.\n- Retire o que não serve e acrescente outros.\n- No laudo, cada tratamento sai explicado uma vez só, e as fichas citam o número dele.\nQuando a causa ainda não é conhecida, comece pelo ensaio.'],
  normasFicha: ['Normas de referência', 'São as normas ligadas ao sistema. O app sugere, e você confere.\nCite só o que consultou. Se não souber o item da norma, deixe apenas o número dela.'],
  conferi: ['Conferi esta análise', 'Marque depois de ler as sugestões e ajustar o que for preciso.\nSem essa confirmação, a ficha aparece em amarelo na tela "Para emitir". O laudo é de quem assina, e não do app.'],
  // ficha
  vistos: ['Marque o que você viu', 'Toque só no que existe neste ponto. O título e a descrição do laudo são montados com isso, sem alternativas do tipo "ou".\n- Você pode marcar mais de um. Em algumas linhas só cabe uma opção, e a nova troca a anterior.\n- Se nada combinar, escreva o título com as suas palavras.'],
  manif: ['O que foi encontrado', 'Escolha o que mais se parece com o que você vê. O app preenche o título, a consequência, a prioridade e o tratamento como sugestão.\n- As mais comuns deste item aparecem primeiro.\n- "Procurar no catálogo" aceita palavras do dia a dia, como mofo, ferrugem ou goteira.\n- Se nada combinar, descreva com as suas palavras.\nAo trocar a escolha, o que você já escreveu não é apagado.'],
  medidasTec: ['Medidas', 'Medida transforma opinião em fato e permite comparar depois.\n- Abertura: com o fissurômetro, na parte mais aberta, em milímetros.\n- Extensão: com a trena, em metros.\n- Área: digite os dois lados e o app calcula, ou digite a área.\nFotografe o instrumento encostado no local.'],
  // conclusão da inspeção
  sisNao: ['Sistemas não inspecionados', 'O laudo precisa dizer o que não foi inspecionado e por quê. Quem lê deve saber que a situação daquele sistema continua desconhecida.\nO app reúne o que foi marcado como "Não inspecionado" ou ficou sem resposta. Complete o motivo, se precisar.'],
  proxInsp: ['Próxima inspeção', 'A conclusão deve indicar quando fazer a próxima inspeção.\n- Se o município tem lei, vale o prazo dela. Um prazo menor é possível, mas precisa se apoiar no que a vistoria constatou.\n- Sem lei, o app sugere:\n  1 ano, com prioridade 1 ou mais de 50 anos;\n  2 anos, com prioridade 2, no litoral ou com mais de 30 anos;\n  3 anos, de 21 a 30 anos de idade;\n  5 anos, até 20 anos de idade.\nO prazo é decisão de quem assina. Explique o motivo em uma frase.'],
  certInsp: ['Condição da edificação', 'A lei deste município pede que o laudo termine com uma destas condições:\n- Normal: pode ser usada sem restrição.\n- Sujeita a reparos: pode ser usada, com serviços a fazer no prazo.\n- Sem condições de uso: há risco e a edificação, ou parte dela, deve ser interditada.\nConfira o texto da lei antes de emitir.'],
  concTec: ['Conclusão', 'O app escreve a conclusão com os dados do laudo e atualiza o texto quando algo muda.\nSe você editar, o seu texto passa a valer e o app não mexe mais nele. Para voltar ao automático, use "Refazer o texto automático".\nA conclusão resume: não traga assunto novo aqui.'],
  // investigação
  temasInv: ['O que será investigado', 'Escolha o tipo de problema. Pode marcar mais de um.\nO app usa a escolha para montar as perguntas, os itens de cada local, as causas possíveis e os ensaios.'],
  motivoInv: ['Motivo da investigação', 'Escreva o que o contratante pediu e o que ele contou, com as palavras dele.\n- O objetivo do laudo sai daqui: por exemplo, descobrir a origem da mancha no teto.\n- No laudo, o relato aparece como informação recebida.'],
  triagem: ['Perguntas de triagem', 'São as perguntas que separam uma causa da outra. Marque tudo o que foi observado ou informado.\nO app ordena as causas que combinam com as respostas. É só um ponto de partida: quem confirma é o ensaio e a sua análise.'],
  sintoma: ['Sintoma', 'Sete perguntas para descrever bem o problema antes de falar em causa: quando, onde, como, quanto, em que situação, o que piora ou melhora e o que mais aparece junto.\nResponda curto. O que não souber, deixe em branco.'],
  histInv: ['Linha do tempo', 'Registre em ordem o que aconteceu no local: entrega, reforma, vazamento, reparo, obra vizinha.\nMuitas vezes a causa aparece quando se compara a data do problema com a data de um serviço.'],
  unidInv: ['Unidades visitadas', 'Informe quantas unidades existem e quantas foram visitadas. O laudo mostra a porcentagem.\nQuanto mais unidades com o mesmo sinal na mesma posição, mais forte é a indicação de causa comum.'],
  ensaiosInv: ['Ensaios e medições', 'Registre cada ensaio com local, data, instrumento e leituras. O app calcula e explica o resultado quando é possível.\n- Meça também um ponto bom, para comparar.\n- O limite do ensaio sai no laudo: todo instrumento tem um.\n- Ensaio de laboratório ou de especialista entra aqui com o nome de quem fez.'],
  causasInv: ['Análise das causas', 'Trate cada causa possível como uma hipótese e procure o que confirma e o que descarta.\n- Marque só o que foi constatado no local, no documento ou no ensaio.\n- Uma causa só é confirmada com ensaio ou evidência direta.\n- Guarde também as descartadas: elas mostram o caminho até a conclusão.\nSem prova, a causa continua como hipótese, e o laudo diz o que falta fazer.'],
  situacaoHip: ['Situação da hipótese', '- Confirmada: há ensaio ou evidência direta.\n- Provável: as evidências apontam para ela, mas falta a confirmação.\n- Em aberto: é possível, sem evidência suficiente.\n- Descartada: um ensaio ou uma evidência mostrou que não é.'],
  natureza: ['Natureza', 'A ABNT NBR 13752 pede para classificar também a natureza do problema:\n- Vício aparente ou oculto: já existia; foi percebido na entrega ou só depois.\n- Defeito: afeta a solidez, a segurança ou a saúde.\n- Avaria e mutilação: dano de fora ou retirada de parte.\n- Deterioração e decrepitude: desgaste antes do tempo ou pela idade.\nNo caso de disputa, confirme o termo com o responsável técnico.'],
  terapiaInv: ['Recuperação', 'Monte a sequência dos serviços. A regra é tratar primeiro a causa, depois o dano e por último o acabamento.\nO app traz os tratamentos ligados às causas confirmadas e prováveis. Use as setas para mudar a ordem.'],
  naoRec: ['Reparos não recomendados', 'São os serviços que costumam ser feitos e não resolvem. Avisar no laudo evita gasto à toa.\nMarque só os que têm relação com este caso.'],
  invComp: ['Investigação complementar', 'Liste os ensaios que faltam para confirmar ou descartar as hipóteses em aberto.\nQuando a causa ainda é provável, esta parte vem antes do reparo definitivo.'],
  objInv: ['O que foi vistoriado', 'Diga em poucas palavras o que foi investigado: piscina, fachada, muro de arrimo.\n- A capa passa a trazer "Inspeção de piscina" no lugar de "Investigação de manifestações patológicas".\n- O problema vai no subtítulo.\n- Em branco, o laudo sai com o título de sempre.\nO tipo do trabalho continua o mesmo: investigação, pela ABNT NBR 13752.'],
  objsInv: ['Objetivos do laudo', 'Transforme o pedido do contratante em uma lista curta, de 2 a 5 objetivos. Cada um deve poder ser respondido no fim.\n- Bom: "Localizar a região da perda de água".\n- Vago: "Avaliar a piscina".\nA lista sai no item 2 do laudo e cada objetivo é respondido no começo da conclusão. Com a lista vazia, o laudo sai com o objetivo de sempre.'],
  respObj: ['Resposta dos objetivos', 'O app sugere a resposta com o que já está no laudo: causas, ensaios, medida imediata e sequência de recuperação.\n- Confira cada uma. Toque em "Usar e editar" para mudar o texto.\n- Se não foi possível responder, diga por quê e o que falta verificar.\nObjetivo sem resposta aparece nas pendências.'],
  prioInv: ['Prioridade e prazo', 'A prioridade diz a urgência do reparo e limita o prazo:\n- 1: até 90 dias.\n- 2: até 1 ano.\n- 3: até 2 anos.\nAs notas GUT só ordenam os serviços dentro do mesmo nível.\nO app sugere pela manifestação escolhida: confira. Se nenhuma ficha tiver prioridade, o laudo sai sem esse quadro.'],
  quesitos: ['Quesitos', 'São perguntas que o contratante ou o advogado pediu para o laudo responder.\n- Copie a pergunta como foi escrita.\n- Responda de forma direta e cite o item do laudo.\n- Se não for possível responder, diga por quê.\nSem perguntas, deixe em branco: a seção não aparece no laudo.'],
};

// ---------- peças comuns das telas ----------
export const pagina = (titulo, corpo, voltar = '', fim = 'Concluir ›') => { const r = `#/v/${V().id}${voltar}`; C.app.innerHTML = `${C.topo(titulo, r)}\n  <main class="pad form">${corpo}\n    <a class="btn prim grande" href="${r}">${fim}</a>\n  </main>`; };
export const varias = (rot, caminho, pares) => `<div class="fld">${rot ? `<span>${rot}</span>` : ''}<div class="chips">${pares.map(([k, t]) => `<button class="chip ${(C.pegar(caminho) || []).includes(k) ? 'on' : ''}" data-mul="${caminho}" data-v="${esc(k)}">${esc(t)}</button>`).join('')}</div></div>`;
export const uma = (rot, caminho, pares) => `<div class="fld" data-alvo="${caminho}">${rot ? `<span>${rot}</span>` : ''}<div class="chips">${pares.map(([k, t]) => `<button class="chip ${String(C.pegar(caminho) ?? '') === String(k) ? 'on' : ''}" data-op="${caminho}" data-v="${esc(k)}">${esc(t)}</button>`).join('')}</div></div>`;
export const texto = (rot, caminho, ph = '', linhas = 2) => `<label class="fld"><span>${rot}</span><textarea data-c="${caminho}" rows="${linhas}" placeholder="${esc(ph)}">${esc(C.pegar(caminho))}</textarea></label>`;
export const linhaT = (rot, caminho, ph = '', extra = '') => { const ex = `data-c="${caminho}" placeholder="${esc(ph)}" ${extra}`; return `<label class="fld"><span>${rot}</span>${ehTexto(/type="/.test(extra) ? '' : 'text', extra) ? umaLinha(C.pegar(caminho), ex) : `<input value="${esc(C.pegar(caminho))}" ${ex}>`}</label>`; };
// data-c texto; data-op uma escolha (redesenha); data-mul várias escolhas
export function ligarCampos(depois) {
  const { app } = C;
  app.querySelectorAll('[data-c]').forEach(el => el.addEventListener('input', () => { C.definir(el.dataset.c, el.value); C.salvar(); }));
  app.querySelectorAll('[data-op]').forEach(b => b.onclick = () => { C.definir(b.dataset.op, String(C.pegar(b.dataset.op) ?? '') === b.dataset.v ? '' : b.dataset.v); C.salvar(); depois(); });
  app.querySelectorAll('[data-mul]').forEach(b => b.onclick = () => { const s = new Set(C.pegar(b.dataset.mul) || []), k = b.dataset.v; if (s.has(k)) s.delete(k); else s.add(k); C.definir(b.dataset.mul, [...s]); C.salvar(); b.classList.toggle('on', s.has(k)); });
  C.mascarar();
}
export const manter = f => () => { const y = scrollY; f(); scrollTo(0, y); };
const prio = p => (p ? `<span class="prio p${p}">Prioridade ${p}</span>` : '<span class="prio p0">Sem prioridade</span>');
// texto que o app escreve sozinho até a pessoa editar (conclusões)
export const autoTexto = (rot, caminho, auto, k, linhas = 12) => { const t = C.pegar(caminho); return `<h2>${rot} ${I(k)}</h2><label class="fld"><textarea id="autotxt" rows="${linhas}" aria-label="${rot}">${esc(cheio(t) ? t : auto.join('\n\n'))}</textarea></label>${cheio(t) ? '<button class="btn link" id="autorefaz">Refazer o texto automático</button>' : `<p class="mini">Texto automático, atualizado com os dados do ${palavra(V())}. Edite, se quiser.</p>`}`; };
export function ligarAuto(caminho, depois) {
  const t = C.$('#autotxt'); if (!t) return; const era = cheio(C.pegar(caminho));
  t.oninput = () => { C.definir(caminho, t.value); C.salvar(); }; if (!era) t.onchange = () => { if (cheio(C.pegar(caminho))) depois(); };
  const r = C.$('#autorefaz'); if (r) r.onclick = () => C.confirmar('Trocar o seu texto pelo automático? O que você escreveu será perdido.', 'Trocar', () => { C.definir(caminho, ''); C.salvar(); depois(); });
}
// janela com busca: lista [{ id, t, d, b: texto extra para a busca, grupo }]
export function escolher({ titulo, lista, ja = [], f, ajuda = '', filtros = null, busca = null }) {
  const m = C.modal(`<h2>${titulo}</h2>${ajuda ? `<p class="mini">${ajuda}</p>` : ''}<input class="txt-in" type="search" id="esq" placeholder="Procurar" aria-label="Procurar">
    ${filtros ? `<select class="txt-in" id="esf" aria-label="Sistema"><option value="">Todos os sistemas</option>${filtros.map(([k, t]) => `<option value="${k}">${esc(t)}</option>`).join('')}</select>` : ''}
    <div class="esc-l" id="esl"></div>`, [{ t: 'Fechar', f: () => {} }]);
  const ind = new Map(lista.map(x => [x.id, semAcento(`${x.t} ${x.d || ''} ${x.b || ''}`)])), tem = new Set(ja);
  const des = () => {
    const q = m.querySelector('#esq').value.trim(), fi = m.querySelector('#esf')?.value || '', ps = semAcento(q).split(/\s+/).filter(Boolean);
    const l = (busca && q ? busca(q, fi) : lista.filter(x => (!fi || x.g === fi) && ps.every(p => ind.get(x.id).includes(p)))).filter(x => !tem.has(x.id));
    m.querySelector('#esl').innerHTML = l.slice(0, 60).map(x => `<button class="btn sec" data-es="${x.id}">${esc(x.t)}${x.d ? `<small>${esc(x.d)}</small>` : ''}</button>`).join('') + (l.length > 60 ? `<p class="mini">Mais ${l.length - 60}. Escreva uma palavra para filtrar.</p>` : l.length ? '' : '<p class="vazio">Nada encontrado. Tente outra palavra.</p>');
    m.querySelectorAll('[data-es]').forEach(b => b.onclick = () => { m.remove(); f(b.dataset.es); });
  };
  m.querySelector('#esq').oninput = des; const s = m.querySelector('#esf'); if (s) s.onchange = des; des();
}
export function verTratamento(id) {
  const t = terapia(id); if (!t) return; const mt = (t.mt || []).map(material).filter(Boolean);
  C.modal(`<h2>${esc(t.t)}</h2><p class="mini"><b class="t">${esc(TIPO_TER[t.tp])}</b> · ${esc(QUEM_TER[t.qm])}</p><p><b>Quando usar:</b> ${esc(t.q)}</p><p><b>Passo a passo</b></p><ol class="passos">${t.ps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
    ${mt.length ? `<p><b>Materiais</b></p><ul class="passos">${mt.map(m => `<li><b>${esc(m.t)}:</b> ${esc(m.e || m.f)}</li>`).join('')}</ul>` : ''}${t.cu ? `<p class="aviso"><b>Cuidado:</b> ${esc(t.cu)}</p>` : ''}${t.ac ? `<p><b>Como conferir o serviço:</b> ${esc(t.ac)}</p>` : ''}${t.n ? `<p class="mini">${esc(t.n)}</p>` : ''}`, [{ t: 'Fechar', prim: true, f: () => {} }]);
}
export function verEnsaio(id) {
  const e = ensaio(id); if (!e) return;
  C.modal(`<h2>${esc(e.t)}</h2><p>${esc(e.p)}</p><p><b>Como fazer</b></p><ol class="passos">${e.c.map(s => `<li>${esc(s)}</li>`).join('')}</ol><p><b>Como ler:</b> ${esc(e.r)}</p><p class="aviso"><b>Limite:</b> ${esc(e.l)}</p><p class="mini">${e.on === 'e' ? 'Feito por especialista ou laboratório.' : e.on === 've' ? 'Pode ser feito na vistoria ou por especialista.' : 'Pode ser feito na vistoria.'}${e.n ? ` ${esc(e.n)}.` : ''}</p>`, [{ t: 'Fechar', prim: true, f: () => {} }]);
}
const listaTrat = () => Object.entries(TERAPIAS).map(([id, t]) => ({ id, t: t.t, d: t.q, b: TIPO_TER[t.tp] }));
const listaEns = () => Object.entries(ENSAIOS).map(([id, e]) => ({ id, t: e.t, d: e.p }));
const linhaCat = (id, t, sub, k, extra = '') => `<div class="cat-l"><button class="cat-n" data-${k}v="${id}"><b>${esc(t)}</b><small>${esc(sub)}</small></button>${extra}<button class="cat-x" data-${k}x="${id}" aria-label="Retirar ${esc(t)}">×</button></div>`;

// ---------- lista pronta de locais ----------
export function criarLocais(depois) {
  const v = V(), ops = locaisSugeridos(v), tem = new Set(v.ambientes.map(a => a.nome));
  if (ehInv(v) && !v.invest.temas.length) return C.modal('<p>Escolha primeiro o que será investigado, na tela "Relato e triagem". A lista de locais depende disso.</p>', [{ t: 'Fechar', f: () => {} }, { t: 'Ir para o relato', prim: true, f: () => { location.hash = `#/v/${v.id}/relato`; } }]);
  const m = C.modal(`<h2>Locais da vistoria ${I('locaisSug')}</h2><p class="mini">Desmarque o que não existe.</p><div class="opcoes">${ops.map((a, i) => `<label class="chk"><input type="checkbox" data-ls="${i}" ${tem.has(a.nome) ? 'disabled' : 'checked'}> <span>${esc(a.nome)}${tem.has(a.nome) ? ' <small class="mini">(já está na lista)</small>' : ''}</span></label>`).join('')}</div>`, [{ t: 'Cancelar', f: () => {} }, { t: 'Criar os locais', prim: true, f: () => {
    const l = [...m.querySelectorAll('[data-ls]:checked:not(:disabled)')].map(i => ops[+i.dataset.ls]); if (!l.length) return C.toast('Nenhum local marcado.');
    const g = v.ambientes.findIndex(a => a.tipo === 'G'); v.ambientes.splice(g < 0 ? v.ambientes.length : g, 0, ...l.map(a => ({ id: db.uid(), ...a, itens: {}, extras: [] })));
    C.salvar(); depois(); C.toast(`${plural(l.length, 'local criado', 'locais criados')}.`);
  } }]);
}

// ---------- cartões do painel ----------
export const cartao = (rota, t, s) => `<a class="cartao fino" href="#/v/${V().id}/${rota}"><b>${t}</b><span>${s}</span></a>`;
export const falta = t => `<b class="t">${t}</b>`;
export function cartoesAntes() {
  const v = V(); if (ehLoc(v)) return Loc.cartoesAntes(); if (ehCompra(v)) return Comp.cartoesAntes();
  if (ehInsp(v)) {
    const E = v.inspecao, id = idadeEd(v), D = resumoDocs(v), M = resumoManut(v), d = [E.nPav && `${esc(E.nPav)} pavimentos`, E.nUn && `${esc(E.nUn)} unidades`, id !== null && plural(id, 'ano', 'anos')].filter(Boolean);
    return cartao('edif', 'Edificação e histórico', d.length ? `${d.join(' · ')}${cheio(E.resp.nome) ? '' : ` · ${falta('responsável legal')}`}` : falta('preencher'))
      + cartao('docs', 'Documentos', `${D.resp.length} de ${D.todos.length} respondidos${D.pend.length ? ` · ${falta(plural(D.pend.length, 'pendente', 'pendentes'))}` : ''}${D.sem.some(x => x.r.ped) ? ` · ${plural(D.sem.filter(x => x.r.ped).length, 'já pedido', 'já pedidos')}` : ''}`)
      + cartao('manut', 'Manutenção e uso', M.sem.length === M.todos.length ? falta('avaliar') : `atende ${M.A.length} · não atende ${M.N.length}${M.sem.length ? ` · ${falta(`${M.sem.length} sem resposta`)}` : ''}${E.usoEd.s ? ` · uso ${E.usoEd.s === 'R' ? 'regular' : 'irregular'}` : ''}`);
  }
  const J = v.invest;
  return cartao('relato', 'Relato e triagem', J.temas.length ? `${J.temas.map(k => esc(TEMAS.find(t => t.k === k)?.t)).join(' · ')}${cheio(J.motivo) ? '' : ` · ${falta('motivo')}`}` : falta('escolher o que será investigado'));
}
export function cartoesDepois() {
  const v = V(); if (ehLoc(v)) return Loc.cartoesDepois(); if (ehCompra(v)) return Comp.cartoesDepois();
  if (ehInsp(v)) {
    const l = planoDeAcao(v), c = p => l.filter(x => x.p === p).length;
    return `<h2>Análise</h2>${cartao('plano', 'Plano de ação', !l.length && v.ncs.length ? 'tudo resolvido' : l.length ? [1, 2, 3].map(p => `P${p}: ${c(p)}`).join(' · ') + (c(0) ? ` · ${falta(`${c(0)} sem prioridade`)}` : '') : 'ordena as anomalias pela prioridade')}${cartao('conc', 'Conclusão e próxima inspeção', `${v.inspecao.prox.meses ? `próxima inspeção em ${textoMeses(v.inspecao.prox.meses)}` : falta('definir a próxima inspeção')}${ehAuto(v) && leiDe(v)?.gar && !disseGar(v) ? ` · ${falta('segurança e estabilidade')}` : ''}`)}`;
  }
  const J = v.invest, q = s => J.hip.filter(h => h.st === s).length;
  return `<h2>Análise</h2>${cartao('ensaios', 'Ensaios e medições', J.ens.length ? plural(J.ens.length, 'registro', 'registros') : 'umidade, percussão, estanqueidade e outros')}${cartao('causas', 'Causas', J.hip.length ? `${plural(q('conf'), 'confirmada', 'confirmadas')} · ${plural(q('prov'), 'provável', 'prováveis')} · ${q('aberta')} em aberto · ${plural(q('desc'), 'descartada', 'descartadas')}` : falta('analisar as causas'))}${cartao('terapia', 'Recuperação', J.trs.length ? plural(J.trs.length, 'tratamento', 'tratamentos') : 'medida imediata, tratamento e o que evitar')}${cartao('conc', 'Quesitos e conclusão', `${objetivos(v).length ? `${plural(objetivos(v).length, 'objetivo', 'objetivos')} · ` : ''}${J.ques.length ? `${plural(J.ques.length, 'quesito', 'quesitos')} · ` : ''}${cheio(J.conc) ? 'texto editado' : 'texto automático'}`)}`;
}

// complemento de cada linha na lista de registros do painel
export function resumoNC(n) {
  if (ehLoc(V())) return Loc.resumoFicha(n); if (resolvida(V(), n)) return ''; if (ehCompra(V())) return Comp.resumoFicha(n); const p = patamar(n), z = prazoDe(n); if (!p && !comPrioridade(V())) return '';
  return p ? ` · <b class="t">Prioridade ${p}</b>${z === '' ? '' : ` · ${textoPrazoDe(V(), n).toLowerCase()}`}` : ' · <b class="t">sem prioridade</b>';
}

// ---------- ajuda do item (o que procurar) ----------
export function ajudaItem(it) {
  if (ehLoc(V())) return Loc.ajudaItem(it); const ms = (it.mf || []).map(manif).filter(Boolean);
  return `<h2>${esc(it.o)}</h2><p><b>Em ordem:</b> ${esc(it.c)}.</p>${ms.length ? `<p><b>O que procurar</b></p><ul class="passos">${ms.map(m => `<li><b>${esc(m.t)}:</b> ${esc(m.v)}</li>`).join('')}</ul>` : ''}<p class="mini">Viu um destes sinais? Marque <b>${perfil(V()).rot.NC}</b>, fotografe e meça.</p>`;
}

// ---------- ficha técnica ----------
let abertas = new Set(), fichaDe = '';
export function fichaAntes(n, it) {
  const t = tecDe(n), m = manif(t.man), tip = (it.mf || []).map(manif).filter(Boolean);
  if (fichaDe !== n.id) { fichaDe = n.id; abertas = new Set(); }
  const corpo = m ? `<div class="mnf-sel"><b>${esc(t.vs.length && !n.titManual ? n.titulo : m.t)}</b><button class="btn link" id="mnftroca">Trocar</button></div><p class="mini"><b>Confira no local:</b> ${esc(m.v)}</p>${m.ob ? `<p class="mini"><b>Observação:</b> ${esc(m.ob)}</p>` : ''}`
      + (variacoes(t.man).length ? `<div class="vistos" data-alvo="vistos"><span class="rot"><span>Marque o que você viu</span>${I('vistos')}</span>${variacoes(t.man).map((g, i) => `<div class="chips">${g.op.map(o => `<button class="chip ${t.vs.includes(o) ? 'on' : ''}" data-vs="${i}" data-v="${esc(o)}">${esc(minuscula(o))}</button>`).join('')}</div>`).join('')}</div>` : '')
    : t.man === '-' ? '<div class="mnf-sel"><span>Descrição livre: escreva o título abaixo.</span><button class="btn link" id="mnftroca">Escolher do catálogo</button></div>'
      : `<div class="mnfs">${tip.map(x => `<button class="mnf" data-mnf="${x.id}">${esc(x.t)}</button>`).join('')}</div><button class="btn sec" id="mnfbusca">Procurar no catálogo</button><button class="btn link" id="mnflivre">Descrever com as minhas palavras</button>`;
  return `<div class="bloco mnf-bloco" data-alvo="manif"><span class="rot"><span>O que foi encontrado?</span>${I('manif')}</span>${corpo}</div>`;
}
export function fichaMedidas(n, it) {
  const q = pedeMedidas(n); (n.medX || []).forEach(k => q.add(k));
  const un = n.unidade || it.medida || '', nomes = { a: 'Abertura', e: 'Extensão', r: 'Área', m: 'Outro valor' }, mais = [...'aerm'].filter(k => !q.has(k));
  const cp = (k, r, tr = true) => `<label class="fld">${r}<input data-n="${k}" ${tr ? 'data-trena' : ''} value="${esc(n[k] || '')}" inputmode="decimal"></label>`;
  const temTrena = q.has('e') || q.has('r') || (q.has('m') && (un === 'm' || un === 'cm'));
  return `<div class="bloco" data-alvo="medidas"><span class="rot"><span>Medidas</span>${I('medidasTec')}</span>
    ${q.has('a') || q.has('e') ? `<div class="linha2">${q.has('a') ? cp('abertura', 'Abertura (mm)', false) : ''}${q.has('e') ? cp('medida2', 'Extensão (m)') : ''}</div>` : ''}
    <p class="mini" id="fissmsg">${esc(avisoFissura(n))}</p>
    ${q.has('r') ? `<div class="linha3">${cp('areaL', 'Largura (m)')}${cp('areaC', 'Altura ou comprimento (m)')}${cp('area', 'Área (m²)', false)}</div>` : ''}
    ${q.has('m') && !it.mlabel ? `<label class="fld">O que foi medido${umaLinha(n.medNome || '', 'data-n="medNome" placeholder="ex.: umidade da parede"')}</label>` : ''}
    ${q.has('m') ? `<div class="linha2"><label class="fld">${esc(it.mlabel || 'Valor medido')}<input data-n="medida" id="medida" ${un === 'm' || un === 'cm' ? 'data-trena' : ''} value="${esc(n.medida || '')}" inputmode="decimal"></label><label class="fld">Unidade<input data-n="unidade" value="${esc(un)}" placeholder="mm, m, %, kPa"></label></div>` : ''}
    ${mais.length ? `<div class="chips">${mais.map(k => `<button class="chip" data-medx="${k}">+ ${nomes[k]}</button>`).join('')}</div>` : ''}
    ${temTrena ? C.trena.barra() : ''}</div>`;
}
export const secao = (k, t, resumo, ok, html) => `<details class="tec-sec" data-sec="${k}" data-alvo="${k}" ${abertas.has(k) ? 'open' : ''}><summary><i class="${ok ? 'p-v' : 'p-a'}"></i><span><b>${t}</b><small>${resumo}</small></span><em>›</em></summary><div class="form">${html}</div></details>`;
export function fichaDepois(n) {
  const v = V(), t = tecDe(n), m = manif(t.man);
  const efeito = `<label class="fld"><span class="rot"><span>Se nada for feito</span>${I('efeito')}</span><textarea data-t="conseq" rows="2">${esc(t.conseq)}</textarea></label><label class="fld"><span>Medida imediata (deixe em branco se não houver)</span><textarea data-t="imed" rows="2" placeholder="ex.: isolar a área e retirar o que está solto">${esc(t.imed)}</textarea></label>`;
  const p = patamar(n), g = produtoGUT(t.gut), z = prazoDe(n), sug = prazoSugerido(p, t.gut), cr = CRITERIOS.find(c => c.k === t.pc), txPrio = p ? `Prioridade ${p} · ${z === '' ? 'sem prazo' : textoPrazo(z)}${cr ? ` · ${esc(minuscula(cr.t))}` : ''}` : '';
  const prioridade = `<div class="rot"><span>Por que precisa ser resolvido?</span>${I(ehInv(v) ? 'prioInv' : 'prioridade')}</div>
    <div class="crits">${CRITERIOS.map(c => `<button class="crit ${t.pc === c.k ? 'on' : ''}" data-pc="${c.k}"><span class="prio p${c.p}">${c.p}</span><span>${esc(c.t)}</span></button>`).join('')}</div>
    <div class="rot"><span>Notas para ordenar os serviços (GUT)</span>${I('gut')}</div>
    ${GUT.map(([, nome, tx], i) => `<div class="gut"><b>${nome}</b><div class="gut-b">${tx.map((x, j) => `<button class="${t.gut[i] === j + 1 ? 'on' : ''}" data-gu="${i}" data-x="${j + 1}" aria-label="${nome} ${j + 1}: ${x}">${j + 1}</button>`).join('')}</div><small>${esc(tx[t.gut[i] - 1] || 'escolha de 1 a 5')}</small></div>`).join('')}
    <p class="mini">${g ? `Resultado: ${t.gut.join(' × ')} = <b>${g}</b>` : 'Preencha as três notas para o app sugerir o prazo.'}</p>
    <div class="rot"><span>Prazo para resolver</span>${I('prazo')}</div>
    <div class="chips">${PRAZOS.map(([d, x]) => `<button class="chip ${z !== '' && Number(z) === d ? 'on' : ''}" data-pz="${d}">${x}${sug === d ? ' <small>(sugerido)</small>' : ''}</button>`).join('')}</div>
    ${p && z !== '' && z > TETO[p] ? `<div class="aviso">Para a prioridade ${p}, a empresa usa prazo de até ${textoPrazo(TETO[p]).replace(/^Até /, '')}. Confira se o prazo maior se justifica.</div>` : ''}`;
  if (ehInv(v)) return `<h2>Prioridade e consequência</h2><div class="tec-secs">${secao('prioridade', 'Prioridade e prazo', txPrio || 'opcional: escolher o motivo', !!p && z !== '', prioridade + (p ? '<button class="btn link" id="semprio">Deixar esta ficha sem prioridade</button>' : ''))}
    ${secao('efeito', 'Consequência e medida imediata', cheio(t.imed) ? 'há medida imediata' : cheio(t.conseq) ? 'texto sugerido, confira' : 'o que acontece se nada for feito', cheio(t.conseq), efeito)}</div><p class="mini">A causa, a origem e o reparo ficam nas telas "Causas" e "Recuperação", porque uma causa pode explicar várias fichas.</p>`;
  const cs = m?.c || [], og = origensSugeridas(n);
  const causas = `<div class="rot"><span>Marque o que combina com o que você viu</span>${I('causasFicha')}</div>
    ${cs.map(([c, me, si, en], i) => `<label class="causa"><input type="checkbox" data-cz="${i}" ${t.causas.includes(c) ? 'checked' : ''}><span><b>${esc(c)}</b><small>${esc(me)}</small>${si ? `<small><b>Reforça:</b> ${esc(minuscula(si))}</small>` : ''}${en ? `<small><b>Confirma ou descarta:</b> ${esc(minuscula(ensaio(en)?.t || ''))}</small>` : ''}</span></label>`).join('') || '<p class="mini">Escolha a manifestação no início da ficha para ver as causas mais comuns.</p>'}
    <label class="fld"><span>Outra causa provável, com as suas palavras</span><textarea data-t="causaTxt" rows="2">${esc(t.causaTxt)}</textarea></label>`;
  const origem = `<div class="rot"><span>De onde vem o problema?</span>${I('origem')}</div>
    ${og.filter(k => k !== t.origem).length && !t.origem ? `<div class="aviso">Sugestão pela causa marcada: ${og.map(k => `<button class="btn mini-btn" data-ogs="${k}">Aceitar: ${esc(nomeOrigem(k))}</button>`).join(' ')}</div>` : ''}
    <div class="crits">${Object.entries(ORIGENS).map(([k, [a, d]]) => `<button class="crit ${t.origem === k ? 'on' : ''}" data-og="${k}"><span><b>${esc(a)}</b><small>${esc(d)}</small></span></button>`).join('')}</div>`;
  const trat = `<div class="rot"><span>Tratamento${t.trs.length ? ' <small>(toque no nome para ver o passo a passo)</small>' : ''}</span>${I('tratFicha')}</div>
    ${t.trs.map(id => terapia(id)).filter(Boolean).map(x => linhaCat(x.id, x.t, `${TIPO_TER[x.tp]} · ${QUEM_TER[x.qm]}`, 't')).join('') || '<p class="mini">Nenhum tratamento escolhido.</p>'}
    <button class="btn sec" id="tmais">+ Acrescentar tratamento</button>
    <div class="rot"><span>Ensaio ou avaliação recomendada</span></div>
    ${t.ens.map(id => ensaio(id)).filter(Boolean).map(x => linhaCat(x.id, x.t, x.p, 'n')).join('') || '<p class="mini">Nenhum ensaio recomendado.</p>'}
    <button class="btn sec" id="nmais">+ Acrescentar ensaio</button>
    <label class="fld"><span>Recomendação complementar</span><textarea data-t="rec" rows="2" placeholder="ex.: fazer junto com a pintura da fachada">${esc(t.rec)}</textarea></label>`;
  const nc = t.causas.length + (cheio(t.causaTxt) ? 1 : 0), nt = t.trs.length + t.ens.length, sNt = nt ? `${plural(t.trs.length, 'tratamento', 'tratamentos')} · ${plural(t.ens.length, 'ensaio', 'ensaios')}` : '', sNc = nc ? plural(nc, 'causa marcada', 'causas marcadas') : '';
  const normas = secao('normas', 'Normas de referência', cheio(n.requisito) ? esc(n.requisito) : 'opcional', true, `<label class="fld"><span class="rot"><span>Normas ligadas a este sistema</span>${I('normasFicha')}</span><textarea data-n="requisito" rows="2">${esc(n.requisito)}</textarea></label>`);
  const conferi = `<div class="com-i" data-alvo="conferi"><label class="chk conf"><input type="checkbox" id="conferi" ${t.ok ? 'checked' : ''}> <span>Conferi esta análise</span></label>${I('conferi')}</div>`;
  if (ehCompra(v)) return Comp.fichaDepois(n, { causas, nc: sNc, efeito, trat, nt: sNt, normas, conferi });
  return `<h2>Análise da anomalia</h2>
    <div class="tec-secs">${secao('causas', 'Causas prováveis', sNc || 'marcar as que combinam', !!nc, causas)}
    ${secao('origem', 'Origem', t.origem ? esc(nomeOrigem(t.origem)) : og.length ? 'há uma sugestão para aceitar' : 'escolher', !!t.origem, origem)}
    ${secao('prioridade', 'Prioridade e prazo', txPrio || 'escolher o motivo', !!p && z !== '', prioridade)}
    ${secao('efeito', 'Consequência e medida imediata', cheio(t.imed) ? 'há medida imediata' : cheio(t.conseq) ? 'sem medida imediata' : 'escrever', cheio(t.conseq), efeito)}
    ${secao('trat', 'Tratamento e ensaios', sNt || 'escolher', !!nt || cheio(t.rec), trat)}
    ${normas}</div>
    ${conferi}`;
}
export function ligarFicha(n, it, redesenhar, refazDesc) {
  const v = V(), t = tecDe(n), { app, $, salvar } = C, de = manter(redesenhar), grava = () => { salvar(); de(); };
  const usar = id => { const era = n.titulo, manual = n.titManual; aplicarManif(n, id, v); if (manual && era !== manif(id)?.t) C.toast('O título que você escreveu foi mantido.'); refazDesc(); grava(); };
  const buscar = () => escolher({ titulo: 'Catálogo de manifestações', lista: MANIF.map(m => ({ id: m.id, t: m.t, d: SISTEMAS[m.s], g: m.s })), filtros: Object.entries(SISTEMAS), busca: (q, s) => buscarManif(q, s).map(m => ({ id: m.id, t: m.t, d: SISTEMAS[m.s] })), ajuda: 'Escreva como você falaria: mofo, goteira, ferrugem, trinca.', f: usar });
  app.querySelectorAll('[data-mnf]').forEach(b => b.onclick = () => usar(b.dataset.mnf));
  // o que foi visto compõe o título e a descrição
  app.querySelectorAll('[data-vs]').forEach(b => b.onclick = () => {
    const g = variacoes(t.man)[b.dataset.vs], x = b.dataset.v, novo = t.vs.includes(x) ? t.vs.filter(y => y !== x) : [...(g.uma ? t.vs.filter(y => !g.op.includes(y)) : t.vs), x];
    const faz = () => { t.vs = novo; n.titulo = tituloFicha(t.man, novo, v); n.titManual = false; refazDesc(); grava(); };
    if (n.titManual && n.titulo !== tituloFicha(t.man, t.vs, v)) C.confirmar('O título que você escreveu será refeito com o que você marcou. Continuar?', 'Refazer', faz); else faz();
  });
  if ($('#mnfbusca')) $('#mnfbusca').onclick = buscar;
  if ($('#mnflivre')) $('#mnflivre').onclick = () => { t.man = '-'; grava(); };
  if ($('#mnftroca')) $('#mnftroca').onclick = () => { if ((it.mf || []).length > 1 || t.man === '-') { const era = t.man; t.man = ''; de(); $('.mnf-bloco')?.insertAdjacentHTML('beforeend', '<button class="btn link" id="mnfvolta">Deixar como estava</button>'); $('#mnfvolta').onclick = () => { t.man = era; de(); }; } else buscar(); };
  // medidas: a área é calculada pelos dois lados e a descrição acompanha
  app.querySelectorAll('[data-n]').forEach(el => el.addEventListener('input', () => {
    const k = el.dataset.n;
    if (k === 'areaL' || k === 'areaC') { const x = areaDe(n.areaL, n.areaC); if (x) { n.area = x; const c = app.querySelector('[data-n="area"]'); if (c) c.value = x; } }
    if (k === 'abertura' && $('#fissmsg')) $('#fissmsg').textContent = avisoFissura(n);
    if (/^(area|areaL|areaC|medida|medNome|unidade|abertura|medida2)$/.test(k)) refazDesc();
  }));
  app.querySelectorAll('[data-medx]').forEach(b => b.onclick = () => { n.medX = [...new Set([...(n.medX || []), b.dataset.medx])]; if (b.dataset.medx === 'm' && !n.unidade) n.unidade = it.medida || ''; grava(); });
  app.querySelectorAll('.tec-sec').forEach(d => d.addEventListener('toggle', () => { if (d.open) abertas.add(d.dataset.sec); else abertas.delete(d.dataset.sec); }));
  app.querySelectorAll('[data-t]').forEach(el => el.oninput = () => { t[el.dataset.t] = el.value; salvar(); });
  app.querySelectorAll('[data-cz]').forEach(el => el.onchange = () => { const c = manif(t.man).c[+el.dataset.cz][0]; t.causas = el.checked ? [...t.causas, c] : t.causas.filter(x => x !== c); grava(); });
  app.querySelectorAll('[data-og]').forEach(b => b.onclick = () => { t.origem = t.origem === b.dataset.og ? '' : b.dataset.og; grava(); });
  app.querySelectorAll('[data-ogs]').forEach(b => b.onclick = () => { t.origem = b.dataset.ogs; grava(); });
  app.querySelectorAll('[data-pc]').forEach(b => b.onclick = () => { t.pc = b.dataset.pc; grava(); });
  app.querySelectorAll('[data-gu]').forEach(b => b.onclick = () => { t.gut = [...t.gut]; t.gut[+b.dataset.gu] = +b.dataset.x; grava(); });
  app.querySelectorAll('[data-pz]').forEach(b => b.onclick = () => { const d = +b.dataset.pz; t.prazo = d === prazoSugerido(patamar(n), t.gut) ? '' : d; grava(); });
  if ($('#semprio')) $('#semprio').onclick = () => { Object.assign(t, { pc: '', gut: [0, 0, 0], prazo: '' }); grava(); };
  app.querySelectorAll('[data-tv]').forEach(b => b.onclick = () => verTratamento(b.dataset.tv));
  app.querySelectorAll('[data-nv]').forEach(b => b.onclick = () => verEnsaio(b.dataset.nv));
  app.querySelectorAll('[data-tx]').forEach(b => b.onclick = () => { t.trs = t.trs.filter(x => x !== b.dataset.tx); grava(); });
  app.querySelectorAll('[data-nx]').forEach(b => b.onclick = () => { t.ens = t.ens.filter(x => x !== b.dataset.nx); grava(); });
  if ($('#tmais')) $('#tmais').onclick = () => escolher({ titulo: 'Acrescentar tratamento', lista: listaTrat(), ja: t.trs, f: id => { t.trs = [...t.trs, id]; grava(); } });
  if ($('#nmais')) $('#nmais').onclick = () => escolher({ titulo: 'Acrescentar ensaio', lista: listaEns(), ja: t.ens, f: id => { t.ens = [...t.ens, id]; grava(); } });
  if ($('#conferi')) $('#conferi').onchange = e => { t.ok = e.target.checked; salvar(); };
  if (ehCompra(v)) Comp.ligarFicha(n, grava);
}
// abre a parte certa da ficha quando a pessoa vem da lista de pendências
export function abrirSecao(alvo) { const q = CSS.escape(alvo), d = C.app.querySelector(`.tec-sec[data-sec="${q}"],.tec-sec[data-dobra="${q}"]`); if (d) d.open = true; return d || C.app.querySelector(`[data-alvo="${CSS.escape(alvo)}"]`); }

// ================= INSPEÇÃO PREDIAL =================
function telaEdif() {
  const v = V(), E = v.inspecao, de = manter(telaEdif), nu = 'inputmode="numeric"';
  pagina('Edificação e histórico', `
    <h2>Responsável legal ${I('respLegal')}</h2>
    ${linhaT('Nome', 'inspecao.resp.nome')}
    ${C.opcoes('Cargo', 'inspecao.resp.cargo', ['Síndico(a)', 'Administradora', 'Proprietário(a)', 'Gestor(a) predial'])}
    <label class="fld"><span>CPF ou CNPJ (opcional)</span><input data-c="inspecao.resp.doc" data-mask="doc" value="${esc(E.resp.doc)}" inputmode="numeric"><small class="dica-doc mini"></small></label>
    ${!cheio(E.resp.nome) && cheio(v.cliente.nome) ? '<button class="btn sec" id="rescli">Usar o nome do contratante</button>' : ''}
    <h2>Idade ${I('idadeEd')}</h2>
    <div class="linha2">${linhaT('Início da ocupação', 'inspecao.ocup', 'ex.: 08/1994')}${linhaT('Habite-se', 'inspecao.habite', 'ex.: 06/1994')}</div>
    <p class="mini" id="idade"></p>
    <h2>Porte</h2>
    <div class="linha3">${linhaT('Edificações', 'inspecao.nEd', '', nu)}${linhaT('Pavimentos', 'inspecao.nPav', '', nu)}${linhaT('Andares-tipo', 'inspecao.nTipo', '', nu)}</div>
    <div class="linha3">${linhaT('Subsolos', 'inspecao.nSub', '', nu)}${linhaT('Unidades', 'inspecao.nUn', '', nu)}${linhaT('Elevadores', 'inspecao.nElev', '', nu)}</div>
    <div class="linha2">${linhaT('Vagas', 'inspecao.vagas', '', nu)}${linhaT('Área construída (m²)', 'imovel.areaMemorial', '', 'inputmode="decimal"')}</div>
    <h2 data-alvo="expo">Uso e ambiente</h2>
    ${C.opcoes('Uso', 'inspecao.uso', USOS_ED)}
    ${uma(`<span class="rot">Ambiente em volta ${I('exposicao')}</span>`, 'inspecao.expo', EXPOSICAO.map(e => [e[0], e[1]]))}
    ${E.expo ? `<p class="mini">Classe de agressividade ambiental ${EXPOSICAO.find(e => e[0] === E.expo)?.[2]} (ABNT NBR 6118).</p>` : ''}
    <h2 data-alvo="tip">Como é a edificação ${I('tipologia')}</h2>
    ${TIPOLOGIAS.map(([k, t, l]) => varias(t, `inspecao.tip.${k}`, l.map(x => [x, x]))).join('')}
    ${texto('Observações', 'inspecao.tipObs', 'ex.: prédio ampliado em 2008; projeto estrutural não localizado')}
    <h2>Histórico informado ${I('anamneseInsp')}</h2>
    ${ANAMNESE_INSP.map(([k, t, ex]) => texto(t, `inspecao.anam.${k}`, ex ? `ex.: ${ex}` : '')).join('')}`);
  ligarCampos(de);
  const idade = () => { const x = idadeEd(v), pl = prazoDaLei(v); C.$('#idade').innerHTML = `${x === null ? 'Informe o mês e o ano para calcular a idade.' : `Idade aproximada: <b>${plural(x, 'ano', 'anos')}</b>.`}${pl ? ` Há lei municipal: ${esc(pl.lei.nome)}. ${esc(pl.lei.obs)} <b>${esc(fraseLei(pl))}</b>` : cheio(v.imovel.cidade) ? ' Confira na prefeitura se há lei de inspeção predial no município.' : ''}`; };
  idade(); ['inspecao.ocup', 'inspecao.habite', 'inspecao.nPav', 'inspecao.nTipo', 'imovel.areaMemorial'].forEach(k => C.app.querySelector(`[data-c="${k}"]`).addEventListener('input', idade));
  C.app.querySelectorAll('[data-op="inspecao.uso"]').forEach(b => b.addEventListener('click', () => setTimeout(idade)));   // o uso muda o prazo da lei em alguns municípios
  const rc = C.$('#rescli'); if (rc) rc.onclick = () => { E.resp.nome = v.cliente.nome; E.resp.doc = E.resp.doc || v.cliente.cpf || ''; if (!E.resp.cargo && v.cliente.condicao === 'sindico') E.resp.cargo = 'Síndico(a)'; C.salvar(); de(); };
}

// documento pendente vira ficha no local "Geral da edificação"
function fichaDoc(d, s, varios) {
  const v = V(); let g = v.ambientes.find(a => a.tipo === 'G');
  if (!g) { g = { id: db.uid(), nome: 'Geral da edificação', sigla: 'GERAL', tipo: 'G', itens: {}, extras: [] }; v.ambientes.push(g); }
  const mf = varios ? 'ges-doc' : d.mf, its = gruposInspecao('G').flatMap(x => x.itens), it = its.find(i => i.mf.includes(mf)) || its.find(i => i.id === 'ip-ges4');
  const n = C.novaNC(g, it.id); aplicarManif(n, mf, v); n.titManual = n.descManual = true;
  if (varios) { n.doc = '*'; n.titulo = 'Documentos não apresentados ou vencidos'; n.descricao = `Não foram apresentados, não existem ou estão vencidos os seguintes documentos: ${varios.map(x => `${minuscula(x.d.t)}${x.s.t === 'Vencido' ? ` (vencido em ${C.dataBR(x.r.val)})` : ''}`).join('; ')}.`; }
  else { n.doc = d.k; const r = v.inspecao.docs[d.k]; n.titulo = `${d.t}: ${s.t.toLowerCase()}`; n.descricao = `${s.t === 'Vencido' ? `O documento "${d.t}" está vencido desde ${C.dataBR(r.val)}` : s.t === 'Não existe' ? `O documento "${d.t}" não existe, segundo o responsável pela edificação` : `O documento "${d.t}" foi solicitado e não foi apresentado`}. Importância: ${d.q}.`; }
  g.itens[it.id] = { ...(g.itens[it.id] || {}), s: 'NC' }; C.salvar(); location.hash = `#/v/${v.id}/nc/${n.id}`;
}
let docsDe = '', docsVer = '', docAberto = '', docsCad = null;   // laudo da tela, filtro ('sem' resposta ou 'pend'entes), documento aberto e a ficha do cliente ligada ao laudo
const DOC_CURTO = { adm: 'Administrativos', tec: 'Projetos', man: 'Manutenção' };
function telaDocs(alvo = '') {
  const v = V(), R = v.inspecao.docs, D = resumoDocs(v), de = manter(() => telaDocs()), BR = C.dataBR, ficha = k => v.ncs.find(n => n.doc === k), pendSem = D.pend.filter(x => !ficha(x.d.k)), geral = ficha('*'), venc = x => x.s.t === 'Vencido';
  if (docsDe !== v.id) { docsDe = v.id; docsVer = docAberto = ''; docsCad = null; }
  if (alvo) { docAberto = alvo; docsVer = ''; }
  const filtros = [['', 'Todos', 1], ['sem', 'Sem resposta', D.sem.length], ['pend', 'Pendentes', D.pend.length]].filter(f => f[2] && f[2] < D.todos.length); if (!filtros.some(f => f[0] === docsVer)) docsVer = '';
  const ed = docsCad?.edifs?.find(e => e.id === v.edId), dif = ed ? docsDiferentes(v, ed) : { trazer: [], levar: [] }, trazer = v.emitidoEm ? [] : dif.trazer, pedir = D.todos.filter(x => !x.r.s || x.r.s === 'n' || venc(x)), jaPed = D.sem.filter(x => x.r.ped).length;
  const link = n => `<a class="btn mini-btn" href="#/v/${v.id}/nc/${n.id}">Abrir a ficha ›</a>`;
  const cl = { r: 'C', n: 'NC', x: 'NA', a: 'IN' };
  // o que já tem resposta, ou já foi pedido, ocupa uma linha; o que está sendo preenchido fica aberto
  const sub = x => [venc(x) ? `vencido em ${BR(x.r.val)}` : x.r.s === 'r' && x.r.val ? `recebido, válido até ${BR(x.r.val)}` : x.r.s ? STATUS_DOC[x.r.s].toLowerCase() : '', x.r.ped && (!x.r.s || x.r.s === 'n' || venc(x)) && `pedido em ${BR(x.r.ped)}`, cheio(x.r.obs) && esc(x.r.obs), x.s.c === 'al' && (ficha(x.d.k) ? 'com ficha' : x.d.grave && !geral && 'pode virar anomalia')].filter(Boolean).join(' · ');
  const linha = x => ((x.r.s || x.r.ped) && docAberto !== x.d.k ? linhaDoc(x.d.k, x.d.t, sub(x), venc(x) ? 'v' : x.r.s === 'n' ? 'x' : x.r.s || 'p', `data-alvo="${x.d.k}"${x.r.s ? '' : ' data-falta'}`) : doc(x));
  const doc = ({ d, r, s }) => {
    const n = ficha(d.k), per = [d.per ? `referência: ${textoMeses(d.per)}` : '', d.pt || ''].filter(Boolean).join('; ');
    return `<div class="item ${r.s ? 'feito' : ''}" data-doc="${d.k}" data-alvo="${d.k}" ${r.s ? '' : 'data-falta'}><div class="it-t"><span>${esc(d.t)}${per ? `<small class="sub-it">${esc(per)}</small>` : ''}</span><button class="i" data-dq="${d.k}" aria-label="Por que pedir este documento">i</button></div>
      <div class="sts peq">${Object.entries(STATUS_DOC).map(([k, t]) => `<button class="st st-${cl[k]} ${r.s === k ? 'on' : ''}" data-ds="${d.k}" data-s="${k}">${t}</button>`).join('')}</div>
      ${r.ped && (!r.s || r.s === 'n') ? `<p class="mini">Pedido em ${BR(r.ped)}</p>` : ''}
      ${r.s === 'r' ? `<div class="linha2">${d.per && d.val ? `<label class="fld">Feito em<input type="date" data-dc="${d.k}" data-k="em" value="${esc(r.em || '')}"></label>` : ''}${d.val ? `<label class="fld">Válido até<input type="date" data-dc="${d.k}" data-k="val" value="${esc(r.val || '')}"></label>` : ''}</div>` : ''}
      ${r.s && r.s !== 'a' ? `<label class="fld">Número ou observação${umaLinha(r.obs || '', `data-dc="${d.k}" data-k="obs"`)}</label>` : ''}
      ${s.c === 'al' ? `<div class="doc-al"><b class="t">${s.t}</b>${n ? link(n) : d.grave ? `<button class="btn mini-btn" data-df="${d.k}">Registrar como anomalia</button>` : ''}</div>` : ''}</div>`;
  };
  const passa = x => !docsVer || (docsVer === 'sem' ? !x.r.s : x.s.c === 'al') || docAberto === x.d.k;
  pagina('Documentos', `<div class="como-marcar"><span>${D.resp.length} de ${D.todos.length} respondidos${D.pend.length ? ` · ${plural(D.pend.length, 'pendente', 'pendentes')}` : ''}${jaPed ? ` · ${jaPed} já ${jaPed > 1 ? 'pedidos' : 'pedido'}` : ''}</span>${I('docsInsp')}</div>
    ${trazer.length ? `<div class="aviso">O cadastro do cliente já tem a resposta de ${plural(trazer.length, 'documento', 'documentos')}. <button class="btn mini-btn" id="dtraz">Trazer para o laudo</button></div>` : ''}
    ${pedir.length ? '<button class="btn sec" id="dpedir">Pedir os que faltam por mensagem</button>' : ''}
    ${filtros.length > 1 ? `<div class="chips">${filtros.map(([k, t, n]) => `<button class="chip ${docsVer === k ? 'on' : ''}" data-so="${k}">${t}${k ? ` <small>${n}</small>` : ''}</button>`).join('')}</div>` : ''}
    ${Object.entries(GRUPOS_DOC).map(([g, t]) => { const l = D.todos.filter(x => x.d.g === g && passa(x)); if (!l.length) return ''; const sem = l.filter(x => !x.r.s).length; return `<section class="grupo" data-gd="${g}"><h2>${t}</h2>${l.map(linha).join('')}${sem ? `<button class="btn link" data-dg="${g}">Marcar ${sem > 1 ? `os ${sem} sem resposta` : 'o que está sem resposta'} como não ${sem > 1 ? 'apresentados' : 'apresentado'}</button>` : ''}</section>`; }).join('')}
    ${geral ? `<div class="aviso">Já existe uma ficha com os documentos pendentes. ${link(geral)}</div>` : pendSem.length > 1 ? `<button class="btn sec" id="dtodos">Reunir os ${pendSem.length} pendentes em uma ficha</button>` : ''}
    ${dif.levar.length ? `<button class="btn sec" id="dleva">Levar ${plural(dif.levar.length, 'resposta', 'respostas')} para o cadastro do cliente</button>` : ''}`);
  const { app } = C;
  indice(Object.keys(GRUPOS_DOC).map(g => { const l = D.todos.filter(x => x.d.g === g), f = l.filter(x => x.r.s).length; return { el: app.querySelector(`[data-gd="${g}"]`), t: DOC_CURTO[g], n: `${f}/${l.length}`, ok: f === l.length }; }).filter(p => p.el),
    D.sem.length ? { t: `Faltam ${D.sem.length}`, f: () => irAoProximo(app.querySelectorAll('[data-falta]'), x => x.dataset.alvo) } : { t: 'Completo', ok: true }, 1);
  if (v.clienteId && !docsCad) db.ler('clientes', v.clienteId).then(c => { if (!c || C.v() !== v || !app.querySelector('[data-gd]')) return; docsCad = c; de(); });
  if (C.$('#dtraz')) C.$('#dtraz').onclick = () => { docsParaLaudo(v, ed); C.salvar(); de(); C.toast(`${plural(trazer.length, 'resposta veio', 'respostas vieram')} do cadastro.`); };
  if (C.$('#dleva')) C.$('#dleva').onclick = async () => { const c = await db.ler('clientes', v.clienteId), e = c?.edifs?.find(x => x.id === v.edId); if (!e) return C.toast('A ficha do cliente não foi encontrada.'); docsParaCadastro(v, e); await db.gravar('clientes', c); docsCad = c; de(); C.toast('Cadastro atualizado: ele avisa quando a validade estiver perto.', 4000); };
  if (C.$('#dpedir')) C.$('#dpedir').onclick = () => {
    const I2 = v.inspecao, K = v.cliente, Rsp = docsCad && responsavel(docsCad), hoje = hojeISO(), achar = k => [Rsp?.[k], docsCad?.[k], K[k]].find(cheio) || '';
    pedirDocs(C, { lista: pedir.map(x => ({ k: x.d.k, t: x.d.t, obs: venc(x) ? `o que temos venceu em ${BR(x.r.val)}` : '', nota: venc(x) ? '<b class="t">vencido</b>' : x.r.ped ? `<small class="mini">pedido em ${BR(x.r.ped)}</small>` : '', on: venc(x) || !!x.r.ped || x.r.s === 'n' || x.d.grave || pedir.length < 14 })),
      texto: l => textoPedido([Rsp?.nome, I2.resp.nome, ['Sr.', 'Sra.'].includes(K.tratamento) ? K.nome : K.repr].find(cheio), `a ${ehAuto(v) ? 'autovistoria' : 'inspeção'} predial d${artNome(v.imovel.empreendimento)}`, l, cfg.ler().nome), tel: achar('telefone'), email: achar('email'), assunto: `Documentos para a ${ehAuto(v) ? 'autovistoria' : 'inspeção'} predial${cheio(v.imovel.empreendimento) ? `: ${v.imovel.empreendimento.trim()}` : ''}`,
      semContato: `Preencha o telefone ou o e-mail em <a class="t" href="#/v/${v.id}/dados/cliente.telefone">Dados da vistoria</a> para enviar direto.`,
      depois: async l => {
        if (!v.emitidoEm) { l.forEach(({ k }) => { R[k] = { ...R[k], ped: hoje }; }); C.salvar(); }   // no laudo já emitido, um pedido novo não conta como mudança
        const c = v.clienteId && await db.ler('clientes', v.clienteId), e = c?.edifs?.find(x => x.id === v.edId);   // o pedido aparece também no cadastro
        if (e) { l.forEach(({ k }) => { const a = e.docs[k] || {}; if (!a.s || a.s === 'p' || (a.s === 'r' && a.val && a.val < hoje)) e.docs[k] = { ...a, s: 'p', ped: hoje }; }); await db.gravar('clientes', c); docsCad = c; }
        if (C.v() === v && app.querySelector('[data-gd]')) de();
      } });
  };
  app.querySelectorAll('[data-so]').forEach(b => b.onclick = () => { docsVer = b.dataset.so; docAberto = ''; telaDocs(); });
  app.querySelectorAll('[data-do]').forEach(b => b.onclick = () => { docAberto = b.dataset.do; noLugar(docAberto, de); });
  app.querySelectorAll('[data-dq]').forEach(b => b.onclick = () => { const d = D.todos.find(x => x.d.k === b.dataset.dq).d; C.modal(`<h2>${esc(d.t)}</h2><p>${esc(d.q.charAt(0).toUpperCase() + d.q.slice(1))}.</p>${d.per ? `<p class="mini">Periodicidade de referência: ${textoMeses(d.per)}. Confirme na lei do município e no contrato.</p>` : ''}`, [{ t: 'Entendi', prim: true, f: () => {} }]); });
  // recebido continua aberto para a validade, e o que afeta a segurança, para virar anomalia; o resto recolhe
  app.querySelectorAll('[data-ds]').forEach(b => b.onclick = () => { const k = b.dataset.ds, o = R[k] || {}, s = o.s === b.dataset.s ? '' : b.dataset.s; R[k] = { ...o, s }; docAberto = s === 'r' || ('nx'.includes(s || '-') && D.todos.find(x => x.d.k === k).d.grave) ? k : ''; C.salvar(); noLugar(k, de); });
  app.querySelectorAll('[data-dc]').forEach(el => { const muda = () => { R[el.dataset.dc] = { ...R[el.dataset.dc], [el.dataset.k]: el.value }; C.salvar(); }; el.oninput = muda; if (el.type === 'date') el.onchange = () => { muda(); const d = D.todos.find(x => x.d.k === el.dataset.dc).d, r = R[d.k]; if (el.dataset.k === 'em' && d.per && r.em && !r.val) { const x = new Date(`${r.em}T12:00`); x.setMonth(x.getMonth() + d.per); r.val = x.toISOString().slice(0, 10); C.salvar(); } de(); }; });
  app.querySelectorAll('[data-dg]').forEach(b => b.onclick = () => { D.sem.filter(x => x.d.g === b.dataset.dg).forEach(x => { R[x.d.k] = { ...(R[x.d.k] || {}), s: 'n' }; }); C.salvar(); de(); });
  app.querySelectorAll('[data-df]').forEach(b => b.onclick = () => { const x = D.todos.find(y => y.d.k === b.dataset.df); fichaDoc(x.d, x.s); });
  if (C.$('#dtodos')) C.$('#dtodos').onclick = () => fichaDoc(null, null, pendSem);
}

function telaManut() {
  const v = V(), M = v.inspecao.manut, U = v.inspecao.usoEd, de = manter(telaManut), gs = [...new Set(MANUT.map(m => m.g))], cl = { A: 'C', N: 'NC', X: 'IN' }, Rz = resumoManut(v), temPlano = v.ncs.some(n => n.tec?.man === 'ges-plano'), temUso = v.ncs.some(n => ['ges-uso', 'ges-reforma', 'est-carga'].includes(n.tec?.man));
  pagina('Manutenção e uso', `<div class="como-marcar"><span>Atende ou não atende, por aspecto</span>${I('manutInsp')}</div>
    ${gs.map(g => `<section class="grupo"><h2>${g}</h2>${MANUT.filter(m => m.g === g).map(m => { const r = M[m.k] || {}; return `<div class="item ${r.s ? 'feito' : ''}" data-alvo="${m.k}"><div class="it-t"><span>${esc(m.t)}</span></div><div class="sts tres">${Object.entries(ROT_MANUT).map(([k, t]) => `<button class="st st-${cl[k]} ${r.s === k ? 'on' : ''}" data-ma="${m.k}" data-s="${k}">${t}</button>`).join('')}</div>${r.s === 'N' || cheio(r.obs) ? `<label class="fld">Motivo${umaLinha(r.obs || '', `data-mo="${m.k}" placeholder="ex.: não há registro dos serviços de 2026"`)}</label>` : ''}</div>`; }).join('')}</section>`).join('')}
    ${Rz.N.length && !temPlano ? '<button class="btn sec" id="mfic">Registrar a falha de gestão da manutenção como anomalia</button>' : ''}
    <h2>Uso da edificação ${I('usoInsp')}</h2>
    <div class="item ${U.s ? 'feito' : ''}" data-alvo="uso"><div class="sts duas"><button class="st st-C ${U.s === 'R' ? 'on' : ''}" data-us="R">Regular</button><button class="st st-NC ${U.s === 'I' ? 'on' : ''}" data-us="I">Irregular</button></div>
      ${U.s === 'I' ? varias('O que foi encontrado', 'inspecao.usoEd.tp', USO_IRREG.map(x => [x, x])) : ''}${U.s ? texto('Observação', 'inspecao.usoEd.obs') : ''}</div>
    ${U.s === 'I' && !temUso ? '<p class="mini">Registre também a anomalia no local onde ela aparece ou em "Geral da edificação", para entrar no plano de ação.</p>' : ''}`);
  ligarCampos(de); const { app } = C;
  app.querySelectorAll('[data-ma]').forEach(b => b.onclick = () => { const o = M[b.dataset.ma] || {}; M[b.dataset.ma] = { ...o, s: o.s === b.dataset.s ? '' : b.dataset.s }; C.salvar(); de(); });
  app.querySelectorAll('[data-mo]').forEach(el => el.oninput = () => { M[el.dataset.mo] = { ...M[el.dataset.mo], obs: el.value }; C.salvar(); });
  app.querySelectorAll('[data-us]').forEach(b => b.onclick = () => { U.s = U.s === b.dataset.us ? '' : b.dataset.us; C.salvar(); de(); });
  if (C.$('#mfic')) C.$('#mfic').onclick = () => {
    let g = v.ambientes.find(a => a.tipo === 'G'); if (!g) { g = { id: db.uid(), nome: 'Geral da edificação', sigla: 'GERAL', tipo: 'G', itens: {}, extras: [] }; v.ambientes.push(g); }
    const n = C.novaNC(g, 'ip-ges3'); aplicarManif(n, 'ges-plano', v); n.doc = 'manut'; n.descManual = true; n.descricao = `A manutenção precisa de correção ${Rz.N.length > 1 ? 'nos seguintes aspectos' : 'no seguinte aspecto'}: ${Rz.N.map(x => `${x.m.c}${cheio(x.r.obs) ? ` (${minuscula(x.r.obs.trim().replace(/\.$/, ''))})` : ''}`).join('; ')}.`;
    g.itens['ip-ges3'] = { ...(g.itens['ip-ges3'] || {}), s: 'NC' }; C.salvar(); location.hash = `#/v/${v.id}/nc/${n.id}`;
  };
}

function telaPlano() {
  const v = V(), l = planoDeAcao(v), linha = x => `<a class="cartao fino" href="#/v/${v.id}/nc/${x.n.id}/prioridade"><b>${x.num} · ${esc(x.n.titulo || 'sem título')}</b><span>${esc(x.amb ? nomeAmb(v, x.amb) : '')} · ${esc(x.sis)}</span><span class="mini">${x.p ? `${x.gut ? `GUT ${x.gut}` : falta('sem notas GUT')} · ${x.prazo === '' ? falta('sem prazo') : `<b${limiteDe(v, x.n)?.venc ? ' class="t"' : ''}>${textoPrazoDe(v, x.n)}</b>`}${x.n.tec?.origem ? ` · ${esc(nomeOrigem(x.n.tec.origem))}` : ` · ${falta('sem origem')}`}` : falta('escolher a prioridade')}</span></a>`;
  const fim = v.ncs.length - l.length;
  pagina('Plano de ação', `<div class="como-marcar"><span>${plural(l.length, 'item', 'itens')}, na ordem de execução${fim ? `. ${plural(fim, 'já resolvido', 'já resolvidos')}` : ''}</span>${I('planoInsp')}</div>
    ${[1, 2, 3, 0].map(p => { const g = l.filter(x => x.p === p); return g.length ? `<h2>${prio(p)} <small>${g.length}</small></h2>${p ? `<p class="mini">${PATAMARES[p]}</p>` : ''}<div class="lista">${g.map(linha).join('')}</div>` : ''; }).join('') || `<p class="vazio">${fim ? 'Não falta nada: tudo foi resolvido.' : 'Nenhuma anomalia registrada.'}</p>`}
    ${cartaoLista(v)}`);
}

// por que o app sugere aquele prazo
function motivosProx(v, S) {
  const id = idadeEd(v), p = planoDeAcao(v), m = [], tem = k => p.some(x => x.p === k), lei = !!S.mesesLei;
  if (S.base === 'lei') return `prazo da ${S.lei.nome}`;
  if (tem(1)) m.push('há anomalia de prioridade 1'); if (!lei && (id ?? 0) > 50) m.push('a edificação tem mais de 50 anos');
  if (!m.length) { if (tem(2)) m.push('há anomalia de prioridade 2'); if (!lei && v.inspecao.expo === 'mar') m.push('a edificação fica no litoral'); if (!lei && (id ?? 0) > 30) m.push('a edificação tem mais de 30 anos'); }
  return m.length ? listaTxt(m) : id === null ? 'não há anomalia de prioridade 1 ou 2, mas a idade da edificação não foi informada' : `não há anomalia de prioridade 1 ou 2 e a edificação tem ${id > 20 ? 'de 21 a 30 anos' : 'até 20 anos'}`;
}
// o que o app sabe sobre o prazo da lei do município, em uma frase
const fraseLei = pl => (!pl ? '' : pl.meses ? `Prazo da lei para esta edificação: ${textoMeses(pl.meses)}.` : pl.falta.length ? `Para calcular o prazo da lei, informe ${listaTxt(pl.falta)}.` : pl.fora ? 'Pelos dados informados, a lei não alcança esta edificação. Confirme na Prefeitura.' : '');
function telaConcInsp() {
  const v = V(), E = v.inspecao, de = manter(telaConcInsp), S = proximaSugerida(v), nao = sistemas(v).filter(s => s.st === 'nao'), mot = motivosProx(v, S), lei = S.lei;
  pagina('Conclusão e próxima inspeção', `
    <h2>Sistemas não inspecionados <small>${nao.length}</small> ${I('sisNao')}</h2>
    ${nao.map(s => linhaT(`${esc(s.nome)}${s.motivos.length ? ` <small>(${esc(s.motivos.join(', ').toLowerCase())})</small>` : s.vazio ? ' <small>(itens sem resposta)</small>' : ''}`, `inspecao.sisObs.${s.sis}`, 'complemento do motivo')).join('') || '<p class="mini">Todos os sistemas existentes foram inspecionados.</p>'}
    <h2 data-alvo="prox">Próxima inspeção ${I('proxInsp')}</h2>
    <div class="aviso">Sugestão: <b>${textoMeses(S.meses)}</b>, porque ${S.base === 'lei' ? 'é o ' : ''}${esc(mot)}.${lei && S.base !== 'lei' ? ` ${esc(fraseLei(S.pl) || lei.obs)}` : ''}${E.prox.meses && +E.prox.meses === S.meses ? '' : ' <button class="btn mini-btn" id="usaprox">Usar a sugestão</button>'}</div>
    ${uma('Nova inspeção em até', 'inspecao.prox.meses', [6, 12, 24, 36, 60, 120].map(m => [String(m), textoMeses(m)]))}
    ${S.mesesLei && +E.prox.meses > S.mesesLei ? `<div class="aviso">O prazo escolhido passa do limite da ${esc(lei.nome)}, que é de ${textoMeses(S.mesesLei)}.</div>` : ''}
    ${linhaT('Justificativa', 'inspecao.prox.just', 'ex.: há anomalia de prioridade 1 e a edificação fica no litoral')}
    ${ehAuto(v) ? Auto.blocoGarantia(C) : ''}
    ${lei?.cert ? uma(`<span class="rot">Condição da edificação, exigida pela ${esc(lei.nome)} ${I('certInsp')}</span>`, 'inspecao.cert', CERTIFICACAO.map(x => [x, x])) : ''}
    ${autoTexto('Conclusão do laudo', 'inspecao.conc', conclusaoAuto(v), 'concTec')}
    ${ehAuto(v) ? Auto.blocoCiencia(C) : ''}`);
  ligarCampos(de); ligarAuto('inspecao.conc', de); if (ehAuto(v)) Auto.ligarConclusao(C, de);
  if (C.$('#usaprox')) C.$('#usaprox').onclick = () => { E.prox = { meses: String(S.meses), just: mot.charAt(0).toUpperCase() + mot.slice(1) }; C.salvar(); de(); };
}

// ================= INVESTIGAÇÃO =================
export function incluirHip(k) {
  const J = V().invest, h = hipotese(k); if (!h || J.hip.some(x => x.k === k)) return;
  J.hip.push({ id: db.uid(), k, t: h.t, m: h.m, favs: [], fav: '', cons: [], con: '', st: 'aberta', o: '', nt: '', ncs: [], ens: [] });
}
const temasInv = J => J.temas.filter(k => PERGUNTAS[k]);
const candidatas = J => temasInv(J).flatMap(k => triagem(k, J.tri[k] || {}).slice(0, 5)).filter(x => !J.hip.some(h => h.k === x.h.id));
const cartHip = (x, bt = '+ Investigar') => `<div class="cat-l"><div class="cat-n"><b>${esc(x.h.t)}</b><small>Combina: ${esc(x.sinais.map(minuscula).join('; '))}</small>${x.contra.length ? `<small>Não combina: ${esc(x.contra.map(minuscula).join('; '))}</small>` : ''}</div><button class="btn mini-btn" data-hin="${x.h.id}">${bt}</button></div>`;
const tituloCapa = v => { const t = tituloObj(v); return t ? `Na capa: <b>Laudo Técnico de ${esc(t.curto)}</b>` : 'Em branco, a capa traz "Investigação de manifestações patológicas".'; };
function telaRelato() {
  const v = V(), J = v.invest, de = manter(telaRelato), cand = candidatas(J), ex = v.imovel.tipo === 'edificio' || v.imovel.tipo === 'apartamento';
  const txtUn = () => { const pct = pctVisitado(v); return pct === null ? 'Deixe em branco se só uma unidade foi investigada.' : pct > 100 ? 'Há mais unidades visitadas do que existentes. Confira os números.' : `${String(pct).replace('.', ',')}% das unidades.`; };
  pagina('Relato e triagem', `
    <h2>O que será investigado ${I('temasInv')}</h2>
    <div class="temas" data-alvo="temas">${TEMAS.map(t => `<button class="crit ${J.temas.includes(t.k) ? 'on' : ''}" data-tema="${t.k}"><span><b>${esc(t.t)}</b><small>${esc(t.d)}</small></span></button>`).join('')}</div>
    <div class="fld" data-alvo="nomeobj"><span class="rot"><span>O que foi vistoriado, em poucas palavras</span>${I('objInv')}</span><div class="chips">${objetosDe(J.temas).map(o => `<button class="chip ${objeto(v).toLowerCase() === o ? 'on' : ''}" data-obj="${esc(o)}">${esc(o)}</button>`).join('')}</div>${umaLinha(J.nomeObj, 'data-c="invest.nomeObj" id="nomeobj" aria-label="O que foi vistoriado" placeholder="ex.: piscina, muro de arrimo, fachada dos fundos"')}</div>
    <p class="mini" id="titcapa">${tituloCapa(v)}</p>
    ${linhaT('Subtítulo da capa (opcional)', 'invest.sub', subtituloAuto(v))}
    <h2>Pedido e relato ${I('motivoInv')}</h2>${caixaRelato(v, 'invest.motivo')}
    ${texto('O que o contratante pediu', 'invest.motivo', 'ex.: descobrir a origem da mancha no teto do dormitório e indicar o reparo')}
    <div class="fld" data-alvo="objs"><span class="rot"><span>Objetivos do laudo</span>${I('objsInv')}</span>${J.objs.map((o, i) => `<div class="obj-l"><b>${i + 1}</b>${umaLinha(o.t, `data-c="invest.objs.${i}.t" aria-label="Objetivo ${i + 1}" placeholder="ex.: localizar a região da perda de água"`)}<button class="rem" data-ox="${i}" aria-label="Excluir o objetivo ${i + 1}">🗑</button></div>`).join('')}
      <div class="linha2"><button class="btn sec" id="oprontos">+ Escolher da lista</button><button class="btn sec" id="omais">+ Escrever outro</button></div></div>
    ${texto('O que se sabe da construção', 'invest.sist', 'ex.: estrutura de concreto, paredes de bloco cerâmico, banheiro da unidade de cima sobre o dormitório')}
    <div class="linha2">${linhaT('Idade aproximada do imóvel (anos)', 'invest.idade', '', 'inputmode="numeric"')}<span></span></div>
    ${temasInv(J).map(k => `<h2>${esc(TEMAS.find(t => t.k === k).t)}: triagem ${I('triagem')}</h2>${PERGUNTAS[k].map(([p, t, ops]) => varias(t, `invest.tri.${k}.${p}`, Object.entries(ops))).join('')}`).join('')}
    <div id="cand">${cand.length ? `<h2>Causas que combinam com o relato</h2><div class="cats">${cand.map(x => cartHip(x)).join('')}</div>` : ''}</div>
    <h2>Sintoma em detalhe ${I('sintoma')}</h2>
    ${SINTOMA.map(([k, t, ph]) => texto(t, `invest.sint.${k}`, ph.replace(/^Ex\.: /, 'ex.: '), 2)).join('')}
    <h2>Linha do tempo ${I('histInv')}</h2>
    ${J.hist.map((h, i) => `<div class="hist-l"><input data-c="invest.hist.${i}.d" value="${esc(h.d)}" placeholder="quando" aria-label="Quando">${umaLinha(h.t, `data-c="invest.hist.${i}.t" placeholder="o que aconteceu" aria-label="O que aconteceu"`)}<button class="rem" data-hx="${i}" aria-label="Excluir">🗑</button></div>`).join('')}
    <button class="btn sec" id="hmais">+ Acrescentar acontecimento</button>
    ${ex ? `<h2>Unidades visitadas ${I('unidInv')}</h2><div class="linha2">${linhaT('Unidades existentes', 'invest.unTot', '', 'inputmode="numeric"')}${linhaT('Unidades visitadas', 'invest.unVis', '', 'inputmode="numeric"')}</div><p class="mini" id="unpct">${txtUn()}</p>` : ''}`);
  ligarCampos(de); const { app } = C; indice(partesDosTitulos()); ligarRelato(C, v);
  app.querySelectorAll('[data-c^="invest.un"]').forEach(el => el.addEventListener('input', () => { C.$('#unpct').textContent = txtUn(); }));
  const capa = () => { C.$('#titcapa').innerHTML = tituloCapa(v); app.querySelector('[data-c="invest.sub"]').placeholder = subtituloAuto(v); app.querySelectorAll('[data-obj]').forEach(b => b.classList.toggle('on', objeto(v).toLowerCase() === b.dataset.obj)); };
  C.$('#nomeobj').addEventListener('input', capa);
  app.querySelectorAll('[data-obj]').forEach(b => b.onclick = () => { J.nomeObj = objeto(v).toLowerCase() === b.dataset.obj ? '' : b.dataset.obj; C.$('#nomeobj').value = J.nomeObj; C.salvar(); capa(); });
  app.querySelectorAll('[data-ox]').forEach(b => b.onclick = () => { const o = J.objs[+b.dataset.ox], tira = () => { J.objs.splice(J.objs.indexOf(o), 1); C.salvar(); de(); }; if (cheio(o.r)) C.confirmar('Excluir este objetivo e a resposta dele?', 'Excluir', tira); else tira(); });
  C.$('#omais').onclick = () => { J.objs.push({ id: db.uid(), k: '', t: '', r: '' }); C.salvar(); de(); [...app.querySelectorAll('.obj-l textarea')].at(-1)?.focus(); };
  C.$('#oprontos').onclick = () => {
    const l = prontos(v); if (!l.length) return C.toast('Todos os objetivos da lista já foram incluídos.');
    const m = C.modal(`<h2>Objetivos do laudo</h2><p class="mini">Marque o que o contratante quer saber. Depois, ajuste o texto.</p><div class="opcoes">${l.map((o, i) => `<label class="chk"><input type="checkbox" data-op="${i}"> <span>${esc(o.t)}</span></label>`).join('')}</div>`, [{ t: 'Cancelar', f: () => {} }, { t: 'Incluir', prim: true, f: () => {
      const q = [...m.querySelectorAll('[data-op]:checked')].map(i => l[+i.dataset.op]); if (!q.length) return C.toast('Nenhum objetivo marcado.');
      J.objs = J.objs.filter(o => cheio(o.t) || cheio(o.r)); J.objs.push(...q.map(o => ({ id: db.uid(), k: o.k, t: o.t, r: '' }))); C.salvar(); de();
    } }]);
  };
  const ligaCand = () => app.querySelectorAll('[data-hin]').forEach(b => b.onclick = () => { incluirHip(b.dataset.hin); C.salvar(); C.toast('Causa incluída. Veja em "Causas".'); de(); });
  ligaCand();
  // as causas mudam a cada resposta, sem redesenhar a tela
  app.querySelectorAll('[data-mul^="invest.tri."]').forEach(b => b.addEventListener('click', () => { const c = candidatas(J); C.$('#cand').innerHTML = c.length ? `<h2>Causas que combinam com o relato</h2><div class="cats">${c.map(x => cartHip(x)).join('')}</div>` : ''; ligaCand(); indice(partesDosTitulos()); }));
  app.querySelectorAll('[data-tema]').forEach(b => b.onclick = () => {
    const k = b.dataset.tema, tira = J.temas.includes(k), its = new Set(v.ambientes.flatMap(a => Object.keys(a.itens).filter(i => i.startsWith(`iv-${k}`) && a.itens[i]?.s)));
    const faz = () => { J.temas = tira ? J.temas.filter(x => x !== k) : [...J.temas, k]; refazerEquip(v); C.salvar(); de(); };
    if (tira && its.size) return C.toast('Este tema já tem itens respondidos. Apague as respostas nos locais antes de retirar.', 5000);
    faz();
  });
  app.querySelectorAll('[data-hx]').forEach(b => b.onclick = () => { J.hist.splice(+b.dataset.hx, 1); C.salvar(); de(); });
  C.$('#hmais').onclick = () => { J.hist.push({ d: '', t: '' }); C.salvar(); de(); [...app.querySelectorAll('.hist-l input:first-child')].at(-1)?.focus(); };
}

// valor e tipo do campo de uma leitura. Data escrita de outro jeito continua como texto, para não se perder
const valorPt = (x, tp) => (tp === 'h' ? `type="time" value="${esc(x || '')}"` : tp === 'd' && (!cheio(x) || diaTxt(x)) ? `type="date" value="${diaTxt(x)}"` : `value="${esc(x || '')}"${tp === 'n' ? ' inputmode="decimal"' : ''}`);
function novoEnsaio(tp) {
  const v = V(), e = ENSAIOS[tp], eq = e?.ins ? cfg.equipamento(e.ins) : null;
  const x = { id: db.uid(), tp, nome: tp ? '' : 'Outro ensaio', ambId: '', ncs: [], data: v.vistoria.data, instr: eq ? [eq.nome, eq.modelo].filter(Boolean).join(' ') : '', quem: '', ...registroNovo(tp), res: '', lim: '', fotos: [] };
  v.invest.ens.push(x);
  if (eq && !v.equipamentos.includes(eq.id)) { v.equipamentos.push(eq.id); x.eq = eq.id; C.toast(`${eq.nome} incluído nos equipamentos do laudo.`); }
  C.salvar(); location.hash = `#/v/${v.id}/ensaios/${x.id}`;
}
function telaEnsaios(id) {
  const v = V(), J = v.invest; if (id) { const e = J.ens.find(x => x.id === id); if (e) return telaEnsaio(e); }
  const de = manter(() => telaEnsaios()), feitos = new Set(J.ens.map(e => e.tp)), ligadas = new Map();
  // sugestões: primeiro os que ajudam nas causas ainda sem resposta; depois os das manifestações registradas
  J.hip.filter(h => h.st === 'aberta' || h.st === 'prov' || (h.st === 'conf' && !h.ens.length)).forEach(h => (hipotese(h.k)?.en || []).forEach(k => { if (!feitos.has(k)) ligadas.set(k, [...(ligadas.get(k) || []), h.t]); }));
  J.temas.forEach(m => (DO_TEMA[m] || []).forEach(k => { if (!feitos.has(k) && !ligadas.has(k)) ligadas.set(k, []); }));
  v.ncs.forEach(n => (manif(n.tec?.man)?.en || []).forEach(k => { if (!feitos.has(k) && !ligadas.has(k)) ligadas.set(k, []); }));
  pagina('Ensaios e medições', `<div class="como-marcar"><span>${plural(J.ens.length, 'registro', 'registros')}</span>${I('ensaiosInv')}</div>
    <div class="lista">${J.ens.map((e, i) => { const a = v.ambientes.find(x => x.id === e.ambId), c = lerConjunto(e.tp, e.pts, e); return `<a class="cartao fino" href="#/v/${v.id}/ensaios/${e.id}"><b>${codEnsaio(i)} · ${esc(nomeEnsaio(e))}</b><span>${a ? `${esc(nomeAmb(v, a))} · ` : ''}${plural(nLeituras(e), 'ponto', 'pontos')} · ${plural(e.fotos.length, 'foto', 'fotos')}</span><span class="mini">${esc(semQuebra(e.res || c?.t || '')) || falta('sem resultado')}</span></a>`; }).join('') || '<p class="vazio">Nenhum ensaio registrado.</p>'}</div>
    <button class="btn prim" id="emais">+ Registrar ensaio ou medição</button>
    ${ligadas.size ? `<h2>Sugeridos para este caso</h2><div class="cats">${[...ligadas].slice(0, 8).map(([k, hs]) => `<div class="cat-l"><button class="cat-n" data-ev="${k}"><b>${esc(ENSAIOS[k].t)}</b><small>${esc(ENSAIOS[k].p)}</small>${hs.length ? `<small>Ajuda a confirmar ou descartar: ${esc(hs.slice(0, 2).map(minuscula).join('; '))}</small>` : ''}</button><button class="btn mini-btn" data-en="${k}">+ Registrar</button></div>`).join('')}</div>` : ''}`);
  C.app.querySelectorAll('[data-ev]').forEach(b => b.onclick = () => verEnsaio(b.dataset.ev));
  C.app.querySelectorAll('[data-en]').forEach(b => b.onclick = () => novoEnsaio(b.dataset.en));
  C.$('#emais').onclick = () => escolher({ titulo: 'Qual ensaio ou medição?', lista: [...listaEns(), { id: '-', t: 'Outro ensaio', d: 'Escreva o nome e o resultado' }], f: k => novoEnsaio(k === '-' ? '' : k) });
}
function telaEnsaio(e) {
  const v = V(), J = v.invest, i = J.ens.indexOf(e), T = ensaio(e.tp), de = manter(() => telaEnsaio(e)), cols = colsEnsaio(e), grade = e.tp === 'lados', base = `invest.ens.${i}`;
  const eqs = v.equipamentos.map(k => cfg.equipamento(k)).filter(Boolean).map(q => [q.nome, q.modelo].filter(Boolean).join(' '));
  const leitura = r => { const x = lerLinha(e.tp, r, e); return x ? `<p class="ler ${x.s}">${esc(semQuebra(x.t))}</p>` : ''; }, conj = lerConjunto(e.tp, e.pts, e);
  const fichas = ncsOrdenadas(v), un = r => r.match(/\((m|cm)\)$/)?.[1] || '', temTrena = e.pts.length && cols.some(([, r]) => un(r));   // medidas em m e cm aceitam a trena
  pagina(`${codEnsaio(i)} · ${nomeEnsaio(e)}`, `
    ${T ? `<div class="como-marcar"><span>${esc(T.p)}</span><button class="i" id="ecomo" aria-label="Como fazer">i</button></div>` : linhaT('Nome do ensaio', `${base}.nome`)}
    <div class="linha2"><label class="fld">Local<select data-c="${base}.ambId"><option value="">Escolher</option>${locaisReais(v).map(a => `<option value="${a.id}" ${a.id === e.ambId ? 'selected' : ''}>${esc(nomeAmb(v, a))}</option>`).join('')}</select></label><label class="fld">Data<input type="date" data-c="${base}.data" value="${esc(e.data)}"></label></div>
    <label class="fld">Instrumento<input data-c="${base}.instr" list="eqlist" value="${esc(e.instr)}" placeholder="nome, modelo e nº de série"></label><datalist id="eqlist">${eqs.map(x => `<option value="${esc(x)}">`).join('')}</datalist>
    ${!T || T.on !== 'v' ? linhaT('Feito por (empresa, laboratório ou profissional)', `${base}.quem`, 'deixe em branco se foi você') : ''}
    ${antesDasLeituras(e)}${grade ? '' : `<h2>Leituras <small>${e.pts.length}</small></h2>`}
    ${e.pts.map((r, j) => `<div class="pt"><div class="pt-c">${cols.map(([k, rot, tp]) => `<label class="fld${tp === 'n' || tp === 'd' || tp === 'h' ? '' : ' larga'}">${esc(rot)}<input data-pt="${j}" data-k="${k}" ${valorPt(r[k], tp)} ${un(rot) ? `data-trena="${un(rot)}"` : ''}></label>`).join('')}</div><div class="pt-l" id="pl${j}">${leitura(r)}</div><button class="cat-x" data-ptx="${j}" aria-label="Excluir ponto ${j + 1}">×</button></div>`).join('')}
    ${temTrena ? C.trena.barra() : ''}
    ${grade ? '' : `<button class="btn sec" id="ptmais">+ Acrescentar ${e.tp === 'altura' ? 'leitura' : 'ponto'}</button>`}
    <div class="md-d" id="mddes"></div>
    <div id="conj">${conj ? `<p class="ler ${conj.s}">${esc(semQuebra(conj.t))}</p>` : ''}</div>
    ${texto('Resultado', `${base}.res`, 'o que as leituras mostram, em uma ou duas frases', 3)}
    ${conj || e.pts.some(r => lerLinha(e.tp, r, e)) ? '<button class="btn link" id="eusar">Usar a leitura automática no resultado</button>' : ''}
    ${texto('Condição do ensaio ou limitação', `${base}.lim`, 'ex.: feito dois dias depois da última chuva')}
    ${fichas.length ? varias('Fichas ligadas a este ensaio', `${base}.ncs`, fichas.map(x => [x.n.id, `${x.num} · ${x.n.titulo || 'sem título'}`])) : ''}
    <h2>Fotos <small>${e.fotos.length}</small> ${I('fotos')}</h2>
    <div class="fotos">${e.fotos.map((f, k) => C.figFoto(f, k, 'Legenda (opcional)', `Foto ${k + 1}`, 'e')).join('')}</div>${botaoArrumar(C, `ens-${e.id}`, e.fotos.length)}
    <div class="linha2"><label class="btn prim">Tirar foto<input type="file" accept="image/*" capture="environment" id="ecam" hidden></label><label class="btn sec">Da galeria<input type="file" accept="image/*" multiple id="egal" hidden></label></div>
    <button class="btn perigo" id="edel">Excluir este registro</button>`, '/ensaios');
  ligarCampos(de); const { app, $ } = C;
  if ($('#ecomo')) $('#ecomo').onclick = () => verEnsaio(e.tp);
  const reler = () => { e.pts.forEach((r, j) => { $(`#pl${j}`).innerHTML = leitura(r); }); const c = lerConjunto(e.tp, e.pts, e); $('#conj').innerHTML = c ? `<p class="ler ${c.s}">${esc(semQuebra(c.t))}</p>` : ''; $('#mddes').innerHTML = desenhoDaTela(C, e); };
  $('#mddes').innerHTML = desenhoDaTela(C, e); ligarMedicoes(C, e, () => { C.salvar(); reler(); }, de);
  app.querySelectorAll('[data-pt]').forEach(el => el.oninput = () => { e.pts[+el.dataset.pt][el.dataset.k] = el.value; reler(); C.salvar(); });
  if (temTrena) {   // vai para o campo tocado por último ou para o primeiro vazio
    let alvo = null; const cs = [...app.querySelectorAll('[data-trena]')]; cs.forEach(x => x.addEventListener('focus', () => { alvo = x; }));
    C.trena.receberEm(m => { const x = alvo?.isConnected ? alvo : cs.find(y => !y.value); if (!x?.isConnected) return; const cm = x.dataset.trena === 'cm'; x.value = (cm ? m * 100 : m).toFixed(cm ? 1 : 2).replace('.', ','); x.dispatchEvent(new Event('input')); navigator.vibrate?.(60); C.toast(`Medida recebida: ${x.value} ${x.dataset.trena}`); });
  }
  app.querySelectorAll('[data-ptx]').forEach(b => b.onclick = () => { e.pts.splice(+b.dataset.ptx, 1); C.salvar(); de(); });
  if ($('#ptmais')) $('#ptmais').onclick = () => { e.pts.push(pontoNovo(e.tp)); C.salvar(); de(); app.querySelector(`[data-pt="${e.pts.length - 1}"]${e.tp === 'altura' ? '[data-k="v"]' : ''}`)?.focus(); };
  if ($('#eusar')) $('#eusar').onclick = () => { const c = lerConjunto(e.tp, e.pts, e), mai = s => s.charAt(0).toUpperCase() + s.slice(1), l = (c && T?.so ? [] : e.pts).map(r => { const x = lerLinha(e.tp, r, e); return x ? mai(cheio(r.p) ? `${r.p.trim()}: ${minuscula(x.t)}` : x.t) : ''; }).filter(Boolean); e.res = [c?.t, l.length ? `${l.join('. ')}.` : ''].filter(Boolean).join(' '); C.salvar(); de(); };
  app.querySelectorAll('[data-foto]').forEach(im => C.urlFoto(im.dataset.foto).then(u => { im.src = u; }));
  app.querySelectorAll('[data-eleg]').forEach(el => el.oninput = () => { e.fotos[el.dataset.eleg].leg = el.value; C.salvar(); });
  app.querySelectorAll('[data-exf]').forEach(b => b.onclick = () => C.confirmar('Excluir esta foto?', 'Excluir', () => excluirFotos(C, x => x.invest?.ens.find(y => y.id === e.id)?.fotos, [e.fotos[+b.dataset.exf].id], de)));
  C.ligarFotos(e.fotos, de, 'e');
  const poe = (files, cam) => receberFotos(files, x => x.invest?.ens.find(y => y.id === e.id)?.fotos, de, 2000, cam);
  $('#ecam').onchange = x => poe(x.target.files, true); $('#egal').onchange = x => poe(x.target.files);
  $('#edel').onclick = () => C.confirmar('Excluir este ensaio, com as leituras e as fotos?', 'Excluir', () => { e.fotos.forEach(C.excluirFotoAnot); J.ens.splice(i, 1); if (e.eq && !J.ens.some(o => ENSAIOS[o.tp]?.ins === e.eq)) v.equipamentos = v.equipamentos.filter(k => k !== e.eq);   /* o app tinha incluído o equipamento por causa deste ensaio */ J.hip.forEach(h => { h.ens = h.ens.filter(x => x !== e.id); }); C.salvar(); location.hash = `#/v/${v.id}/ensaios`; });
}

let hipAberta = '';
const semProva = h => (h.ens.length ? '' : h.st === 'conf' && !evidencias(h).length ? 'Para confirmar a causa, ligue um ensaio ou marque a evidência constatada. Sem isso, use "Provável".' : h.st === 'desc' && !evidencias(h, 'con').length ? 'Registre por que esta causa foi descartada: marque a evidência contra ou ligue o ensaio.' : '');
function telaCausas(alvo) {
  const v = V(), J = v.invest, de = manter(() => telaCausas()), cand = candidatas(J), fichas = ncsOrdenadas(v), cor = { conf: 'v', prov: 'a', aberta: '', desc: 'd' };
  if (alvo) hipAberta = alvo;
  const cartaoH = (h, i) => {
    const K = hipotese(h.k), b = `invest.hip.${i}`, sugO = K?.o && !h.o, sugN = K?.nt && !h.nt;
    return `<details class="tec-sec" data-hid="${h.id}" data-alvo="${h.id}" ${hipAberta === h.id ? 'open' : ''}><summary><i class="${cor[h.st] ? `p-${cor[h.st]}` : ''}"></i><span><b>${esc(h.t || 'Causa sem nome')}</b><small>${SITUACAO_HIP[h.st]?.[0] || 'Sem situação'}${h.ncs.length && h.st !== 'desc' ? ` · ${plural(h.ncs.length, 'ficha', 'fichas')}` : ''}${h.ens.length ? ` · ${plural(h.ens.length, 'ensaio', 'ensaios')}` : ''}</small></span><em>›</em></summary><div class="form">
      ${K ? '' : linhaT('Causa', `${b}.t`)}
      ${texto('Como acontece', `${b}.m`, 'o caminho entre a causa e o que se vê', 4)}
      ${K ? varias('<b>Reforça:</b> marque só o que foi constatado', `${b}.favs`, K.fa.map(x => [x, x])) : ''}
      ${texto('Outras evidências a favor', `${b}.fav`, 'ex.: a mancha surgiu 20 minutos depois do teste com água no box')}
      ${K ? varias('<b>Enfraquece:</b> marque só o que foi constatado', `${b}.cons`, K.co.map(x => [x, x])) : ''}
      ${texto('Outras evidências contra', `${b}.con`)}
      ${J.ens.length ? varias(h.st === 'desc' ? 'Ensaios que descartam esta causa' : 'Ensaios que sustentam', `${b}.ens`, J.ens.map((e, k) => [e.id, `${codEnsaio(k)} · ${nomeEnsaio(e)}`])) : `<p class="mini">Nenhum ensaio registrado.${K?.en.length ? ` Ajudam aqui: ${esc(listaTxt(K.en.map(x => minuscula(ENSAIOS[x].t))))}.` : ''}</p>`}
      ${fichas.length && h.st !== 'desc' ? varias('Fichas explicadas por esta causa', `${b}.ncs`, fichas.map(x => [x.n.id, `${x.num} · ${x.n.titulo || 'sem título'}`])) : ''}
      <div class="rot"><span>Situação</span>${I('situacaoHip')}</div>
      <div class="sts peq">${Object.entries(SITUACAO_HIP).map(([k, [t]]) => `<button class="st st-${{ conf: 'C', prov: 'NA', aberta: 'X', desc: 'IN' }[k]} ${h.st === k ? 'on' : ''}" data-hs="${i}" data-s="${k}">${t}</button>`).join('')}</div>
      <p class="mini">${esc(SITUACAO_HIP[h.st]?.[1] || '')}</p>
      <div class="aviso" data-sp="${i}" ${semProva(h) ? '' : 'hidden'}>${esc(semProva(h))}</div>
      ${h.st !== 'desc' ? `<div class="rot"><span>Origem</span>${I('origem')}</div>${sugO ? `<div class="aviso">Sugestão: <button class="btn mini-btn" data-ho="${i}" data-x="${K.o}">Aceitar: ${esc(nomeOrigem(K.o))}</button></div>` : ''}${uma('', `${b}.o`, Object.entries(ORIGENS_INV).map(([k, [t]]) => [k, t]))}
      <div class="rot"><span>Natureza</span>${I('natureza')}</div>${sugN ? `<div class="aviso">Sugestão: <button class="btn mini-btn" data-hn="${i}" data-x="${K.nt}">Aceitar: ${esc(nomeNatureza(K.nt))}</button></div>` : ''}${uma('', `${b}.nt`, Object.entries(NATUREZAS).map(([k, [t]]) => [k, t]))}${h.nt ? `<p class="mini">${esc(NATUREZAS[h.nt][1])}</p>` : ''}` : ''}
      <button class="btn link" data-hr="${i}">Retirar esta causa</button></div></details>`;
  };
  pagina('Causas', `<div class="como-marcar"><span>Cada causa é uma hipótese, até haver prova</span>${I('causasInv')}</div>
    <div class="tec-secs" data-alvo="hip">${J.hip.map(cartaoH).join('') || '<p class="vazio">Nenhuma causa em análise.</p>'}</div>
    ${cand.length ? `<h2>Combinam com o relato</h2><div class="cats">${cand.map(x => cartHip(x)).join('')}</div>` : ''}
    <button class="btn sec" id="hmais">+ Acrescentar outra causa</button>`);
  ligarCampos(de); const { app, $ } = C;
  app.querySelectorAll('[data-hid]').forEach(d => d.addEventListener('toggle', () => { if (d.open) hipAberta = d.dataset.hid; else if (hipAberta === d.dataset.hid) hipAberta = ''; }));
  // o aviso de falta de prova e o nome da causa acompanham o que é marcado e escrito
  app.querySelectorAll('[data-hid]').forEach((d, i) => { const at = () => { const h = J.hip[i], av = d.querySelector(`[data-sp="${i}"]`); av.textContent = semProva(h); av.hidden = !av.textContent; d.querySelector('summary b').textContent = h.t || 'Causa sem nome'; }; ['click', 'input'].forEach(ev => d.addEventListener(ev, at)); });
  app.querySelectorAll('[data-hin]').forEach(b => b.onclick = () => { incluirHip(b.dataset.hin); hipAberta = J.hip.at(-1).id; C.salvar(); de(); });
  app.querySelectorAll('[data-hs]').forEach(b => b.onclick = () => { J.hip[+b.dataset.hs].st = b.dataset.s; C.salvar(); de(); });
  app.querySelectorAll('[data-ho]').forEach(b => b.onclick = () => { J.hip[+b.dataset.ho].o = b.dataset.x; C.salvar(); de(); });
  app.querySelectorAll('[data-hn]').forEach(b => b.onclick = () => { J.hip[+b.dataset.hn].nt = b.dataset.x; C.salvar(); de(); });
  app.querySelectorAll('[data-hr]').forEach(b => b.onclick = () => C.confirmar('Retirar esta causa da análise? Se ela foi verificada e não se confirmou, prefira marcar como "Descartada".', 'Retirar', () => { J.hip.splice(+b.dataset.hr, 1); C.salvar(); de(); }));
  $('#hmais').onclick = () => { const ts = new Set(J.temas), l = HIPOTESES.filter(h => !J.hip.some(x => x.k === h.id)).sort((a, b) => ts.has(b.tm) - ts.has(a.tm)); escolher({ titulo: 'Acrescentar causa', lista: [{ id: '-', t: 'Escrever outra causa', d: 'Com as suas palavras' }, ...l.map(h => ({ id: h.id, t: h.t, d: TEMAS.find(t => t.k === h.tm)?.t, b: h.m }))], f: k => { if (k === '-') J.hip.push({ id: db.uid(), k: '', t: '', m: '', favs: [], fav: '', cons: [], con: '', st: 'aberta', o: '', nt: '', ncs: [], ens: [] }); else incluirHip(k); hipAberta = J.hip.at(-1).id; C.salvar(); de(); } }); };
}

function telaTerapia() {
  const v = V(), J = v.invest, de = manter(telaTerapia), ativas = J.hip.filter(h => ['conf', 'prov'].includes(h.st)), pend = J.hip.filter(h => ['prov', 'aberta'].includes(h.st)), feitos = new Set(J.ens.map(e => e.tp));
  const u = l => [...new Set(l)], sT = u(ativas.flatMap(h => hipotese(h.k)?.tr || [])).filter(k => !J.trs.includes(k)), sN = u(J.hip.filter(h => h.st !== 'desc').flatMap(h => hipotese(h.k)?.nr || [])), sE = u([...pend.flatMap(h => hipotese(h.k)?.en || []), ...J.inv]).filter(k => !feitos.has(k) || J.inv.includes(k));
  const nrA = u([...sN, ...J.nr]).filter(k => NAO_REC[k]), nrB = Object.keys(NAO_REC).filter(k => !nrA.includes(k));
  const imF = u(v.ncs.map(n => String(n.tec?.imed || '').trim()).filter(Boolean)).filter(t => !J.imed.includes(t));
  pagina('Recuperação', `
    <h2>Medida imediata ${I('efeito')}</h2>
    ${texto('O que fazer agora, antes do reparo', 'invest.imed', 'deixe em branco se não houver', 3)}
    ${imF.length ? '<button class="btn link" id="imtraz">Trazer as medidas escritas nas fichas</button>' : ''}
    <h2 data-alvo="trs">Sequência de recuperação ${I('terapiaInv')}</h2>
    <div class="cats">${J.trs.map((k, i) => { const t = terapia(k); return t ? linhaCat(k, `${i + 1}. ${t.t}`, `${TIPO_TER[t.tp]} · ${QUEM_TER[t.qm]}`, 't', `<span class="ord"><button data-tsobe="${i}" aria-label="Subir">▲</button><button data-tdesce="${i}" aria-label="Descer">▼</button></span>`) : ''; }).join('') || `<p class="mini">${ativas.length ? 'Nenhum tratamento escolhido.' : 'Defina antes a situação das causas: o tratamento depende da causa confirmada ou provável.'}</p>`}</div>
    ${sT.length ? `<div class="fld"><span>Ligados às causas confirmadas e prováveis</span><div class="chips">${sT.map(k => `<button class="chip" data-tmais="${k}">+ ${esc(terapia(k).t)}</button>`).join('')}</div></div>` : ''}
    <button class="btn sec" id="tbusca">+ Procurar outro tratamento</button>
    ${texto('Orientação complementar', 'invest.trExtra', 'ex.: refazer a pintura só depois de 30 dias sem mancha')}
    ${cartaoLista(v)}
    <h2>Investigação complementar ${I('invComp')}</h2>
    ${sE.length ? varias('Ensaios que ainda ajudam', 'invest.inv', sE.map(k => [k, ENSAIOS[k].t])) : '<p class="mini">Nenhum ensaio pendente para as causas em aberto.</p>'}
    <button class="btn sec" id="ibusca">+ Procurar outro ensaio</button>
    ${texto('Outra verificação recomendada', 'invest.invExtra')}
    <h2>Reparos não recomendados ${I('naoRec')}</h2>
    ${nrA.length ? varias('Têm relação com as causas analisadas', 'invest.nr', nrA.map(k => [k, NAO_REC[k][0]])) : ''}
    ${nrB.length ? `<details class="mais-nr" ${nrA.length ? '' : 'open'}><summary>${nrA.length ? 'Ver outros reparos a evitar' : 'Reparos a evitar'}</summary>${varias('', 'invest.nr', nrB.map(k => [k, NAO_REC[k][0]]))}</details>` : ''}
    ${texto('Outro reparo a evitar e o motivo', 'invest.nrExtra')}`);
  ligarCampos(de); const { app, $ } = C, g = () => { C.salvar(); de(); };
  if ($('#imtraz')) $('#imtraz').onclick = () => { J.imed = [J.imed.trim(), ...imF].filter(Boolean).map(t => t.replace(/([^.!?])$/, '$1.')).join(' '); g(); };
  app.querySelectorAll('[data-tmais]').forEach(b => b.onclick = () => { J.trs.push(b.dataset.tmais); g(); });
  app.querySelectorAll('[data-tv]').forEach(b => b.onclick = () => verTratamento(b.dataset.tv));
  app.querySelectorAll('[data-tx]').forEach(b => b.onclick = () => { J.trs = J.trs.filter(x => x !== b.dataset.tx); g(); });
  const troca = (i, d) => { const j = i + d; if (j < 0 || j >= J.trs.length) return; [J.trs[i], J.trs[j]] = [J.trs[j], J.trs[i]]; g(); };
  app.querySelectorAll('[data-tsobe]').forEach(b => b.onclick = () => troca(+b.dataset.tsobe, -1));
  app.querySelectorAll('[data-tdesce]').forEach(b => b.onclick = () => troca(+b.dataset.tdesce, 1));
  $('#tbusca').onclick = () => escolher({ titulo: 'Acrescentar tratamento', lista: listaTrat(), ja: J.trs, f: k => { J.trs.push(k); g(); } });
  $('#ibusca').onclick = () => escolher({ titulo: 'Acrescentar ensaio', lista: listaEns(), ja: J.inv, f: k => { J.inv.push(k); g(); } });
}
function telaConcInv() {
  const v = V(), J = v.invest, de = manter(telaConcInv);
  pagina('Quesitos e conclusão', `
    <h2>Objetivos <small>${objetivos(v).length}</small> ${I('respObj')}</h2>
    ${J.objs.map((o, i) => { if (!cheio(o.t)) return ''; const a = cheio(o.r) ? '' : respostaAuto(v, o); return `<div class="bloco"><div class="rot"><b>${esc(o.t)}</b></div>${texto('Resposta', `invest.objs.${i}.r`, '', 3)}${a ? `<p class="mini">Em branco, sai: "${esc(a)}"</p><button class="btn link" data-ou="${i}">Usar e editar</button>` : cheio(o.r) ? '' : `<p class="mini">${falta('sem resposta')}: escreva o que o laudo conclui sobre este ponto.</p>`}</div>`; }).join('') || `<p class="vazio">Nenhum objetivo na lista. <a href="#/v/${v.id}/relato/objs">Escolher os objetivos</a></p>`}
    <h2>Quesitos <small>${J.ques.length}</small> ${I('quesitos')}</h2>
    ${J.ques.map((q, i) => `<div class="bloco"><div class="rot"><b>Quesito ${i + 1}</b><button class="btn link" data-qx="${i}">Excluir</button></div>${texto('Pergunta', `invest.ques.${i}.p`)}${texto('Resposta', `invest.ques.${i}.r`, '', 3)}</div>`).join('')}
    <button class="btn sec" id="qmais">+ Acrescentar quesito</button>
    ${autoTexto('Conclusão do laudo', 'invest.conc', conclusaoAuto(v), 'concTec')}`);
  ligarCampos(de); ligarAuto('invest.conc', de);
  C.app.querySelectorAll('[data-ou]').forEach(b => b.onclick = () => { const o = J.objs[+b.dataset.ou]; o.r = respostaAuto(v, o); C.salvar(); de(); });
  C.$('#qmais').onclick = () => { J.ques.push({ p: '', r: '' }); C.salvar(); de(); };
  C.app.querySelectorAll('[data-qx]').forEach(b => b.onclick = () => C.confirmar('Excluir este quesito?', 'Excluir', () => { J.ques.splice(+b.dataset.qx, 1); C.salvar(); de(); }));
}

// endereço da tela (#/v/<id>/<tela>/<alvo>) → função; só abre a tela que existe no tipo de laudo
const TELAS = { inspecao: { edif: telaEdif, docs: telaDocs, manut: telaManut, plano: telaPlano, conc: telaConcInsp }, patologia: { relato: telaRelato, ensaios: telaEnsaios, causas: telaCausas, terapia: telaTerapia, conc: telaConcInv } };
const telasDe = v => (ehLoc(v) ? Loc.TELAS_LOC : ehCompra(v) ? Comp.TELAS_COMPRA : ehPar(v) ? Par.TELAS_PARECER : TELAS[v.tipoLaudo]);
export const temTela = (v, k) => !!telasDe(v)?.[k];
export function abrirTela(k, ...alvos) { telasDe(V())[k](...alvos); }
