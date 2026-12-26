// Investigação de manifestações patológicas: temas, roteiro por local, anamnese, natureza e reparos não recomendados.
// Base: ABNT NBR 13752:2024 (item 7.3.3.4, apuração de causa) e a norma de cada sistema. Textos próprios.
import { ORIGENS } from './roteiro-inspecao.js';

export const TEMAS = [
  { k: 'umi', t: 'Umidade e infiltração', d: 'Manchas, mofo, goteiras, bolhas' },
  { k: 'fis', t: 'Fissuras', d: 'Trincas e rachaduras em paredes, vigas e lajes' },
  { k: 'rev', t: 'Revestimento solto', d: 'Piso, azulejo, reboco, fachada' },
  { k: 'cor', t: 'Concreto e corrosão', d: 'Armadura aparente, concreto caindo' },
  { k: 'agu', t: 'Perda de água', d: 'Piscina, reservatório, consumo alto' },
  { k: 'mov', t: 'Muro ou solo em movimento', d: 'Muro inclinado, piso afundando' },
  { k: 'out', t: 'Outro problema', d: 'Registro livre' },
];
export const tema = k => TEMAS.find(t => t.k === k);

export const LOCAIS_INV = { a: 'Ambiente interno', b: 'Unidade vizinha (acima, abaixo ou ao lado)', c: 'Área comum', h: 'Cobertura, laje ou terraço', n: 'Fachada ou área externa', y: 'Piscina, reservatório ou tubulação', z: 'Muro, terreno ou fundação' };
const A = (nome, sigla, tipo) => ({ nome, sigla, tipo });
export const AMBIENTES_INV = {
  umi: [A('Ambiente com a mancha', 'AMB. 1', 'a'), A('Banheiro', 'WC', 'a'), A('Área de serviço', 'A.S.', 'a'), A('Unidade de cima', 'ACIMA', 'b'), A('Unidade de baixo', 'ABAIXO', 'b'), A('Cobertura', 'COB.', 'h'), A('Fachada', 'FACH.', 'n')],
  fis: [A('Sala', 'SALA', 'a'), A('Dormitório 1', 'DORM. 1', 'a'), A('Dormitório 2', 'DORM. 2', 'a'), A('Garagem', 'GAR.', 'c'), A('Fachada', 'FACH.', 'n'), A('Terreno e divisa', 'DIVISA', 'z')],
  rev: [A('Sala', 'SALA', 'a'), A('Cozinha', 'COZ.', 'a'), A('Banheiro', 'WC', 'a'), A('Fachada', 'FACH.', 'n'), A('Hall', 'HALL', 'c')],
  cor: [A('Garagem', 'GAR.', 'c'), A('Área comum', 'COMUM', 'c'), A('Cobertura', 'COB.', 'h'), A('Fachada e sacadas', 'FACH.', 'n')],
  agu: [A('Piscina', 'PISC.', 'y'), A('Casa de máquinas', 'C. MÁQ.', 'y'), A('Reservatório', 'RES.', 'y'), A('Entorno da piscina', 'ENTORNO', 'n')],
  mov: [A('Muro', 'MURO', 'z'), A('Parte alta do terreno', 'TOPO', 'z'), A('Piso junto ao muro', 'PISO', 'n')],
  out: [A('Local do problema', 'LOCAL 1', 'a')],
};

const it = (id, tipos, o, c, mf, x = {}) => ({ id: `iv-${id}`, tipos, o, c, nc: '', mf, ...x });
const grupo = (tm, itens) => ({ id: `iv-${tm}`, nome: tema(tm).t, tm, tipos: 'abchnyzG', itens });
export const GRUPOS_INVESTIGACAO = [
  grupo('umi', [
    it('umi1', 'abc', 'Teto', 'Sem mancha, bolha, gota ou mofo', ['umi-mancha', 'imp-molhada', 'imp-laje', 'est-lixiv', 'ved-condensa']),
    it('umi2', 'abc', 'Paredes', 'Sem mancha, bolha, mofo ou pó branco', ['umi-mancha', 'ved-ascendente', 'ved-condensa', 'imp-molhada', 'ved-eflor']),
    it('umi3', 'abc', 'Piso e rodapé', 'Secos e firmes', ['ved-ascendente', 'rev-oco', 'imp-molhada']),
    it('umi4', 'abc', 'Contorno de janelas e portas', 'Vedação contínua e sem marca de água', ['esq-infiltra', 'fac-pingadeira']),
    it('umi5', 'abcy', 'Pontos de água, ralos e tubulações', 'Sem vazamento, com ralos e rejuntes íntegros', ['hid-vazamento', 'esg-vazamento', 'imp-ralo', 'rev-rejunte']),
    it('umi6', 'hn', 'Impermeabilização, ralos e caimento', 'Camada íntegra e água que escoa', ['imp-exposta', 'imp-laje', 'imp-empoca', 'imp-ralo', 'imp-rodape', 'imp-jardim', 'imp-protecao']),
    it('umi7', 'h', 'Telhas, calhas e rufos', 'Inteiros, limpos e vedados', ['cob-telha', 'cob-fixa', 'cob-calha', 'cob-rufo']),
    it('umi8', 'n', 'Fachada: fissuras, juntas, rejunte e peitoris', 'Sem abertura por onde a chuva entre', ['fac-fissura', 'fac-junta', 'fac-rejunte', 'fac-pingadeira', 'esq-infiltra']),
    it('umi9', 'acz', 'Parede encostada na terra', 'Seca, sem sais', ['imp-cortina', 'ved-ascendente']),
    it('umi10', 'y', 'Reservatório: paredes, boia e extravasor', 'Sem vazamento nem transbordo', ['hid-reserv', 'hid-tampa', 'hid-bomba']),
  ]),
  grupo('fis', [
    it('fis1', 'abchn', 'Paredes', 'Sem fissuras visíveis', ['ved-canto', 'ved-topo', 'ved-encontro', 'ved-vertical', 'ved-mapa', 'est-recalque', 'fac-fissura']),
    it('fis2', 'abchn', 'Vigas, lajes e pilares', 'Sem fissuras nem deformação visível', ['est-fis-flex', 'est-fis-cis', 'est-fis-arm', 'est-pilar', 'est-flecha', 'est-mapa']),
    it('fis3', 'abchnz', 'Pisos', 'Sem fissura, desnível ou afundamento', ['rev-concreto', 'rev-oco', 'ext-piso']),
    it('fis4', 'abc', 'Portas e janelas', 'Abrem e fecham sem raspar', ['esq-funciona', 'est-recalque']),
    it('fis5', 'abch', 'Cargas e alterações', 'Sem peso novo, parede retirada ou furo em viga', ['est-carga', 'ved-parede-ret', 'est-furo']),
    it('fis6', 'nz', 'Entorno: obra vizinha, vazamento, solo', 'Sem escavação, vazamento ou afundamento por perto', ['est-recalque', 'ext-piso', 'ext-muro']),
  ]),
  grupo('rev', [
    it('rev1', 'abchny', 'Piso', 'Firme, sem som cavo', ['rev-oco', 'rev-tropeco', 'laz-revest']),
    it('rev2', 'abcy', 'Revestimento de parede', 'Firme, sem som cavo', ['rev-azulejo', 'ved-reboco', 'laz-revest']),
    it('rev3', 'n', 'Fachada', 'Firme, com juntas e rejunte íntegros', ['fac-ceramica', 'fac-reboco', 'fac-pedra', 'fac-junta', 'fac-rejunte']),
    it('rev4', 'abc', 'Forro e teto', 'Plano e firme', ['rev-forro', 'ved-reboco']),
    it('rev5', 'abcn', 'Pintura', 'Sem bolhas ou descascamento', ['rev-pintura', 'fac-pintura', 'ved-eflor']),
  ]),
  grupo('cor', [
    it('cor1', 'abchn', 'Pilares e vigas', 'Sem concreto solto, ferrugem ou armadura aparente', ['est-armadura', 'est-fis-arm', 'est-ninho', 'est-impacto', 'est-pilar']),
    it('cor2', 'abchn', 'Lajes, sacadas e marquises', 'Sem concreto solto, ferrugem ou armadura aparente', ['est-armadura', 'est-lixiv', 'est-marquise', 'est-fis-arm']),
    it('cor3', 'abchny', 'Peças metálicas', 'Sem corrosão e firmes', ['est-metal', 'esq-corrosao', 'esq-gc-solto', 'fac-fixacao']),
    it('cor4', 'abch', 'Umidade junto ao concreto', 'Concreto seco', ['est-lixiv', 'umi-mancha', 'imp-cortina', 'est-junta']),
  ]),
  grupo('agu', [
    it('agu1', 'y', 'Paredes, fundo e revestimento', 'Sem fissura nem peça solta', ['laz-vaza', 'hid-reserv', 'laz-revest']),
    it('agu2', 'y', 'Refletores, retornos, dreno e skimmer', 'Vedação íntegra', ['laz-vaza', 'laz-ralo']),
    it('agu3', 'abcy', 'Tubulação, bombas e registros', 'Sem vazamento e sem entrada de ar', ['hid-vazamento', 'hid-bomba', 'hid-registro']),
    it('agu4', 'y', 'Boia e extravasor', 'A boia fecha e o extravasor está seco', ['hid-tampa', 'hid-bomba']),
    it('agu5', 'abcnz', 'Solo, piso e ambientes em volta', 'Secos e sem afundamento', ['ext-piso', 'umi-mancha', 'imp-cortina']),
  ]),
  grupo('mov', [
    it('mov1', 'nz', 'Muro: prumo e fissuras', 'No prumo e sem fissuras', ['ext-arrimo', 'ext-muro']),
    it('mov2', 'nz', 'Drenagem do muro', 'Furos limpos, com saída de água na chuva', ['ext-arrimo', 'esg-drenagem']),
    it('mov3', 'nz', 'Parte alta: cargas e trincas no terreno', 'Sem carga nova nem trinca', ['ext-talude', 'est-carga', 'ext-arrimo']),
    it('mov4', 'cnz', 'Piso e calçada', 'Sem afundamento nem som oco', ['ext-piso', 'ext-raiz']),
    it('mov5', 'cnz', 'Caixas, tubos e galerias por perto', 'Íntegros e sem vazamento', ['esg-vazamento', 'esg-caixa', 'esg-drenagem']),
  ]),
  grupo('out', [
    it('out1', 'abchnyz', 'Manifestação observada', 'Nada constatado neste local', []),
    it('out2', 'abchnyz', 'Outros sinais no mesmo local', 'Nada constatado neste local', []),
  ]),
];
export const gruposInvestigacao = (tipo, temas) => {
  const t = temas?.length ? temas : ['out'];
  return GRUPOS_INVESTIGACAO.filter(g => t.includes(g.tm)).map(g => ({ ...g, itens: g.itens.filter(i => i.tipos.includes(tipo)) })).filter(g => g.itens.length);
};
export const ROTULOS_INV = { C: 'Sem manifestação', NC: 'Com manifestação', IN: 'Não se aplica', NA: 'Não verificado' };
export const MOTIVOS_INV = ['Sem acesso', 'Não autorizado pelo ocupante', 'Coberto por móvel, forro ou revestimento', 'Exige ensaio ou especialista', 'Outro'];

// ---------- anamnese: os sete componentes do sintoma ----------
export const SINTOMA = [
  ['cron', 'Quando começou e como evoluiu', 'Ex.: há cerca de dois anos; aumentou depois do verão passado'],
  ['loc', 'Onde aparece', 'Ex.: teto do dormitório, junto à parede do banheiro da unidade de cima'],
  ['qual', 'Como é (cor, forma, cheiro)', 'Ex.: mancha amarelada com anéis, sem cheiro'],
  ['quant', 'Tamanho e frequência', 'Ex.: cerca de 60 cm de diâmetro; goteja duas vezes por semana'],
  ['circ', 'Em que situação aparece', 'Ex.: depois do uso do chuveiro de cima; não muda com a chuva'],
  ['fat', 'O que piora ou melhora', 'Ex.: some quando a unidade de cima fica vazia'],
  ['assoc', 'Outros problemas no mesmo local', 'Ex.: disjuntor que desarma, porta do armário empenada'],
];

// ---------- origem e natureza (ABNT NBR 13752:2024) ----------
export const ORIGENS_INV = { ...ORIGENS, cfo: ['Caso fortuito', 'Foi causada por acontecimento que não se podia prever.'], fma: ['Força maior', 'Foi causada por acontecimento que não se podia evitar, como evento extremo da natureza.'] };
export const NATUREZAS = {
  'vic-ap': ['Vício aparente', 'Podia ser percebido por qualquer pessoa ao receber o imóvel.'],
  'vic-oc': ['Vício oculto', 'Já existia, mas só apareceu com o uso ou com o tempo.'],
  'vic-inf': ['Vício de informação técnica', 'Faltou projeto, manual ou orientação correta sobre uso e manutenção.'],
  def: ['Defeito', 'Afeta ou pode afetar a solidez, a segurança ou a saúde.'],
  ava: ['Avaria', 'Dano causado por agente de fora.'],
  mut: ['Mutilação', 'Retirada ou corte de parte da edificação.'],
  det: ['Deterioração', 'Desgaste antes do tempo, em geral por falta de manutenção ou uso inadequado.'],
  dec: ['Decrepitude', 'Desgaste natural pela idade.'],
  fen: ['Fenômeno natural', 'Efeito de processo da natureza.'],
};
export const SITUACAO_HIP = {
  conf: ['Confirmada', 'Há ensaio ou evidência direta que comprova a causa.'],
  prov: ['Provável', 'As evidências apontam para ela, mas falta o ensaio que confirma.'],
  aberta: ['Em aberto', 'É possível, mas ainda não há evidência suficiente.'],
  desc: ['Descartada', 'Um ensaio ou uma evidência mostrou que não é a causa.'],
};

// ---------- reparos que não resolvem ----------
export const NAO_REC = {
  seco: ['Pintar ou impermeabilizar apenas o lado seco', 'A água continua entrando, fica presa na parede ou na laje e volta a aparecer em outro ponto, com o revestimento mais danificado.'],
  selante: ['Aplicar selante novo sobre o antigo', 'O material não adere, e a água volta a entrar na primeira chuva com vento.'],
  massa: ['Fechar a fissura com massa rígida antes de saber se ela se movimenta', 'A fissura abre de novo, no mesmo lugar ou ao lado, e perde-se o registro da evolução.'],
  armadura: ['Cobrir a armadura enferrujada com argamassa comum ou pintura', 'A corrosão continua por baixo e o concreto volta a se soltar, em área maior.'],
  recolar: ['Recolocar somente as peças que caíram', 'As peças vizinhas também estão soltas, e a causa permanece.'],
  dreno: ['Fechar os furos de drenagem do muro', 'A água fica presa atrás do muro e aumenta o risco de queda.'],
  rebmuro: ['Rebocar ou pintar o muro antes de medir e estabilizar', 'O acabamento esconde a evolução das fissuras e não reduz o empurrão da terra.'],
  rejunte: ['Trocar apenas o rejunte', 'O rejunte não é impermeabilização: se a camada de baixo falhou, a água continua passando.'],
  esvaziar: ['Esvaziar a piscina ou o reservatório para procurar a falha', 'O tanque vazio pode trincar ou subir com a pressão da água do solo, e perde-se a informação do nível.'],
  quebrar: ['Quebrar pisos e paredes para procurar o vazamento', 'O dano aumenta sem garantia de achar o ponto. A localização deve vir antes da quebra.'],
  cimento: ['Refazer a base da parede com massa forte de cimento ou com cerâmica', 'A água não evapora e sobe ainda mais pela parede.'],
  cloro: ['Só limpar o mofo', 'A limpeza remove a mancha, mas o mofo volta enquanto houver água na superfície.'],
  cobrir: ['Cobrir o afundamento com nova camada de piso', 'O vazio continua crescendo embaixo, com risco de queda repentina.'],
};

export const DOCS_INV = [
  { k: 'projetos', t: 'Projetos do imóvel', g: 'mp', obs: 'Estrutura, instalações e impermeabilização', frase: 'os projetos do imóvel' },
  { k: 'reparos', t: 'Notas e registros de reparos anteriores', g: 'mp', obs: 'O que já foi tentado e quando', frase: 'as notas e os registros de reparos anteriores' },
  { k: 'fotosAnt', t: 'Fotos antigas do problema', g: 'fp', obs: 'Permitem comparar a evolução', frase: 'as fotos antigas do problema' },
  { k: 'laudosAnt', t: 'Laudos e relatórios anteriores', g: 'mp', obs: 'Conclusões e ensaios já feitos', frase: 'os laudos e relatórios anteriores' },
  { k: 'contas', t: 'Contas de água', g: 'fp', obs: 'Mostram aumento de consumo', frase: 'as contas de água' },
  { k: 'manual', t: 'Manual de uso e manutenção (NBR 14037)', g: 'ms', obs: 'Prazos de garantia e cuidados', frase: 'o manual de uso e manutenção' },
];

// nomeObj: o que foi vistoriado ("piscina"), que dá nome ao laudo; sub: subtítulo da capa; objs: objetivos [{ id, k, t, r }] (ver objetivos.js)
export const investVazia = () => ({ temas: [], nomeObj: '', sub: '', objs: [], motivo: '', desc: '', idade: '', sist: '', tri: {}, sint: {}, hist: [], unTot: '', unVis: '', ens: [], hip: [], imed: '', trs: [], trExtra: '', nr: [], nrExtra: '', inv: [], invExtra: '', ques: [], conc: '' });
