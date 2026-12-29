// Roteiro de verificação — vistoria de recebimento (fonte: Roteiro_Verificacao_Recebimento.md, parte 1)
// Tipos de ambiente: S seco · M banheiro · L lavabo · C cozinha/serviço · V varanda · G geral do imóvel
// Cada item: id, o (o que verificar), c (como testar), nc (título padrão da NC), d (destaque sugerido), ref (critério/norma)
import { PACOTES, pacote } from './pacotes.js';
import { GRUPOS_CAUTELAR } from './roteiro-cautelar.js';
import { itemDoNivel } from './cautelar.js';
import { GRUPOS_INSPECAO, gruposInspecao } from './roteiro-inspecao.js';
import { GRUPOS_INVESTIGACAO, gruposInvestigacao, DOCS_INV } from './roteiro-investigacao.js';
import { GRUPOS_COMPRA, gruposCompra, DOCS_COMPRA, BASE_COMPRA, emCond } from './roteiro-compra.js';
import { GRUPOS_LOCACAO, gruposLocacao, DOCS_LOC, BASE_LOC } from './roteiro-locacao.js';

export const TIPOS_AMBIENTE = {
  S: 'Seco (sala, dormitório, circulação)',
  M: 'Banheiro (com chuveiro)',
  L: 'Lavabo (sem chuveiro)',
  C: 'Cozinha / área de serviço',
  V: 'Varanda / terraço',
  R: 'Garagem / vaga',
  G: 'Geral do imóvel (verificado uma vez)',
};

export const AMBIENTES_SUGERIDOS = [
  { nome: 'Sala de estar e jantar', sigla: 'SALA', tipo: 'S' },
  { nome: 'Dormitório 1', sigla: 'DORM. 1', tipo: 'S' },
  { nome: 'Dormitório 2', sigla: 'DORM. 2', tipo: 'S' },
  { nome: 'Dormitório 3', sigla: 'DORM. 3', tipo: 'S' },
  { nome: 'Suíte', sigla: 'SUÍTE', tipo: 'S' },
  { nome: 'Circulação', sigla: 'CIRC.', tipo: 'S' },
  { nome: 'Banheiro social', sigla: 'WC 1', tipo: 'M' },
  { nome: 'Banheiro da suíte', sigla: 'WC 2', tipo: 'M' },
  { nome: 'Lavabo', sigla: 'LAV.', tipo: 'L' },
  { nome: 'Cozinha', sigla: 'COZ.', tipo: 'C' },
  { nome: 'Área de serviço', sigla: 'A.S.', tipo: 'C' },
  { nome: 'Varanda', sigla: 'VAR.', tipo: 'V' },
  { nome: 'Escritório', sigla: 'ESCR.', tipo: 'S' },
  { nome: 'Garagem', sigla: 'GAR.', tipo: 'R' },
  { nome: 'Quintal / área externa', sigla: 'EXT.', tipo: 'V' },
];

export const GRUPOS = [
  { id: 'piso', nome: 'Piso', tipos: 'SMCV', itens: [
    { id: 'piso-cavo', o: 'Peças ocas / som cavo', c: 'Percussão com martelo de plástico duro (Tramontina PRO, borda ABS)', nc: 'Revestimento de piso com som cavo (possível falta de aderência)', ref: 'ABNT NBR 13753' },
    { id: 'piso-pecas', o: 'Peças trincadas, lascadas ou manchadas', c: 'Visual, com lanterna rasante', nc: 'Peça de piso trincada / lascada / manchada' },
    { id: 'piso-dente', o: 'Desnível entre peças (dente) e planeza', c: 'Régua de 2 m + paquímetro', nc: 'Desnível entre peças de piso (ressalto)', ref: 'Ressalto ≤ 1 mm; planeza ≤ 3 mm em régua de 2 m (ABNT NBR 13753, 5.11.4)', medida: 'mm', mlabel: 'Desnível medido', instr: 'paquímetro ou régua' },
    { id: 'piso-rejunte', o: 'Rejunte (falhas, manchas, cor diferente)', c: 'Visual', nc: 'Rejunte com falhas ou irregular' },
    { id: 'piso-caimento', o: 'Caimento para o ralo', c: 'Lâmina d\'água / bolinha / inclinômetro sobre o nível de 1,2 m', nc: 'Caimento de piso insuficiente ou invertido (empoçamento)', tipos: 'MCV', ref: 'Box 1,5% a 2,5%; molhável 0,5% (até 1,5%); varanda ≥ 1,5%; tolerância ±10% (ABNT NBR 13753, 4.4 e 5.11)', medida: '%', mlabel: 'Inclinação medida', instr: 'inclinômetro', ins: 'incl' },
    { id: 'piso-rodape', o: 'Rodapé (descolado, desalinhado, faltando)', c: 'Visual + toque', nc: 'Rodapé descolado / desalinhado' },
    { id: 'piso-soleira', o: 'Soleiras e baguetes (fixação, desnível, acabamento)', c: 'Visual + toque', nc: 'Soleira com fixação ou acabamento irregular' },
  ]},
  { id: 'parede', nome: 'Paredes e teto', tipos: 'SMCV', itens: [
    { id: 'par-fissura', o: 'Fissuras', c: 'Visual com lanterna rasante; fissurômetro. Registrar abertura (mm) e comprimento', nc: 'Fissura em parede / teto', medida: 'mm', mlabel: 'Abertura da fissura', instr: 'fissurômetro', ins: 'fiss', extra: 'Comprimento aproximado (m)' },
    { id: 'par-pintura', o: 'Pintura (manchas, falhas, escorrimento, emendas, sujeira)', c: 'Visual a ~1 m, com luz rasante', nc: 'Pintura com falhas de acabamento' },
    { id: 'par-prumo', o: 'Planeza e prumo aparentes', c: 'Visual + régua / nível', nc: 'Parede com desaprumo ou ondulação aparente', ref: 'Planeza 3 mm em 2 m; prumo H/900 (ABNT NBR 13749)' },
    { id: 'par-ceram', o: 'Revestimento cerâmico de parede (oco, trincas, alinhamento)', c: 'Percussão + visual', nc: 'Revestimento de parede com som cavo / desalinhado', tipos: 'MC', ref: 'ABNT NBR 13754' },
    { id: 'par-umidade', o: 'Manchas de umidade ou eflorescência', c: 'Visual + termo-higrômetro Akrom KR921 / medidor Stanley STHT77090', nc: 'Mancha de umidade em parede / teto' },
    { id: 'par-forro', o: 'Forro de gesso (fissuras nas juntas, alçapão)', c: 'Visual', nc: 'Forro com fissura em junta / alçapão sem acabamento' },
    { id: 'par-aresta', o: 'Cantos e arestas (quebrados, desalinhados)', c: 'Visual', nc: 'Aresta danificada / desalinhada' },
  ]},
  { id: 'porta', nome: 'Portas', tipos: 'SMCV', itens: [
    { id: 'porta-abre', o: 'Abertura e fechamento (raspa no piso ou batente)', c: 'Abrir e fechar totalmente', nc: 'Porta raspando no piso / batente', d: 'uso' },
    { id: 'porta-folga', o: 'Folgas irregulares', c: 'Visual (sem valor em norma: uniformidade com as demais portas)', nc: 'Porta com folga irregular entre folha e batente' },
    { id: 'porta-fech', o: 'Maçaneta e fechadura (funcionamento, chave)', c: 'Testar com a chave', nc: 'Fechadura / maçaneta com mau funcionamento', d: 'uso' },
    { id: 'porta-dobr', o: 'Dobradiças (fixação, ruído, porta cedendo)', c: 'Visual + movimentar', nc: 'Dobradiça frouxa ou desalinhada' },
    { id: 'porta-acab', o: 'Acabamento da folha e do batente', c: 'Visual', nc: 'Porta / batente com dano no acabamento' },
  ]},
  { id: 'janela', nome: 'Janelas e esquadrias externas', tipos: 'SMCV', itens: [
    { id: 'jan-abre', o: 'Abertura, fechamento e travamento', c: 'Abrir, fechar e travar todas as folhas', nc: 'Esquadria com dificuldade de abertura / travamento', d: 'uso' },
    { id: 'jan-vidro', o: 'Vidros (trincas, riscos, manchas, etiqueta)', c: 'Visual', nc: 'Vidro riscado / trincado' },
    { id: 'jan-borr', o: 'Borrachas e escovas de vedação', c: 'Visual', nc: 'Vedação da esquadria faltante ou solta' },
    { id: 'jan-selante', o: 'Vedação com a alvenaria (silicone / selante)', c: 'Visual', nc: 'Falha de vedação entre esquadria e alvenaria' },
    { id: 'jan-dreno', o: 'Drenos do trilho (desobstruídos)', c: 'Visual; jogar um pouco de água se possível', nc: 'Dreno de esquadria obstruído' },
    { id: 'jan-gc', o: 'Guarda-corpo: fixação, altura, vãos, vidro', c: 'Visual + empurrar com a mão; trena', nc: 'Guarda-corpo com fixação deficiente', tipos: 'V', d: 'seg', ref: 'Altura ≥ 1,10 m (ABNT NBR 14718:2019)', medida: 'm', mlabel: 'Altura medida', instr: 'trena', ins: 'trena' },
  ]},
  { id: 'eletrica', nome: 'Instalações elétricas', tipos: 'SMCV', itens: [
    { id: 'ele-tomada', o: 'Tomadas: energizadas e polaridade', c: 'Testador de tomadas Habotest HT97 em todas', nc: 'Tomada sem energia / com polaridade invertida', d: 'uso', qtd: true, ref: 'ABNT NBR 5410 e NBR 14136' },
    { id: 'ele-tensao', o: 'Tomadas: tensão (127/220 V) e identificação', c: 'Multímetro Minipa ET-3200; conferir etiqueta', nc: 'Tomada sem identificação de tensão' },
    { id: 'ele-interr', o: 'Interruptores (acionam o ponto certo)', c: 'Acionar todos', nc: 'Interruptor sem funcionamento / comando trocado', qtd: true },
    { id: 'ele-luz', o: 'Pontos de luz (energizados)', c: 'Lâmpada de teste no soquete', nc: 'Ponto de iluminação sem energia', qtd: true },
    { id: 'ele-espelho', o: 'Espelhos e placas (fixos, alinhados, sem tinta)', c: 'Visual', nc: 'Espelho de tomada solto / desalinhado / manchado de tinta' },
    { id: 'ele-especif', o: 'Tomadas de uso específico (ar-condicionado, forno, máquinas)', c: 'Multímetro Minipa ET-3200 (tensão) e conferir a identificação do circuito', nc: 'Tomada de uso específico sem energia / sem identificação', d: 'uso', qtd: true, ref: 'ABNT NBR 5410' },
    { id: 'ele-chuv', o: 'Chuveiro elétrico: ponto de alimentação (tensão e fixação)', c: 'Multímetro Minipa ET-3200 no ponto do chuveiro', nc: 'Ponto do chuveiro elétrico sem energia / mal fixado', tipos: 'M', d: 'uso', ref: 'ABNT NBR 5410' },
    { id: 'ele-ar', o: 'Ponto de ar-condicionado (infraestrutura, dreno)', c: 'Visual', nc: 'Infraestrutura de ar-condicionado incompleta' },
  ]},
  { id: 'hidro', nome: 'Instalações hidrossanitárias', tipos: 'MCV', itens: [
    { id: 'hid-torneira', o: 'Torneiras e misturadores (vazão, gotejamento, fixação)', c: 'Abrir e fechar', nc: 'Torneira com vazamento / baixa vazão', tipos: 'MC' },
    { id: 'hid-registro', o: 'Registros (funcionamento, acabamento)', c: 'Abrir e fechar', nc: 'Registro com mau funcionamento', tipos: 'MC' },
    { id: 'hid-cuba', o: 'Estanqueidade de pias, cubas e lavatórios (sifão, válvula)', c: 'Encher a cuba, soltar e verificar embaixo com lanterna', nc: 'Vazamento em sifão / válvula de cuba', tipos: 'MC' },
    { id: 'hid-bacia', o: 'Bacia sanitária (fixação, descarga, vazamento na base)', c: 'Acionar a descarga 2×', nc: 'Bacia com vazamento / descarga com mau funcionamento', tipos: 'M', d: 'uso' },
    { id: 'hid-chuveiro', o: 'Chuveiro (vazão, vazamento, fixação)', c: 'Abrir', nc: 'Chuveiro com vazamento ou baixa vazão', tipos: 'M', antes: { o: 'Chuveiro e ducha higiênica (vazão, vazamento)', nc: 'Chuveiro / ducha com vazamento ou baixa vazão' } },
    { id: 'hid-ducha', o: 'Ducha higiênica (vazão, vazamento, fixação)', c: 'Abrir', nc: 'Ducha higiênica com vazamento ou baixa vazão', tipos: 'M', como: 'hid-chuveiro', l2: true },
    { id: 'hid-ralo', o: 'Ralos (escoamento, resíduos de obra, grelha)', c: 'Despejar água; olhar dentro', nc: 'Ralo obstruído ou com resíduos de obra' },
    { id: 'hid-fecho', o: 'Ralos (fecho hídrico, mau cheiro)', c: 'Verificar se mantém água', nc: 'Ralo sem fecho hídrico (retorno de odor)' },
    { id: 'hid-imper', o: 'Impermeabilização aparente e rodapé do box', c: 'Visual: manchas no teto do andar de baixo, se acessível', nc: 'Indício de falha de impermeabilização', tipos: 'MV', ref: 'ABNT NBR 9575' },
    { id: 'hid-box', o: 'Box (vidro, fixação, vedação, puxador)', c: 'Visual + movimentar', nc: 'Box com fixação / vedação deficiente', tipos: 'M', d: 'seg' },
    { id: 'hid-tanque', o: 'Tanque (fixação, vazamento)', c: 'Encher e soltar', nc: 'Tanque com vazamento / fixação deficiente', tipos: 'C' },
    { id: 'hid-maquina', o: 'Ponto de máquina de lavar (água e esgoto)', c: 'Visual; testar se possível', nc: 'Ponto de máquina incompleto ou sem teste', tipos: 'C' },
  ]},
  { id: 'bancada', nome: 'Bancadas, louças e metais', tipos: 'MC', itens: [
    { id: 'ban-bancada', o: 'Bancada (trincas, manchas, nível, fixação)', c: 'Visual + nível', nc: 'Bancada trincada / manchada / desnivelada' },
    { id: 'ban-louca', o: 'Louças (trincas, lascas, cor diferente)', c: 'Visual', nc: 'Louça danificada' },
    { id: 'ban-metal', o: 'Metais (riscos, oxidação, fixação)', c: 'Visual', nc: 'Metal com acabamento danificado' },
    { id: 'ban-vedacao', o: 'Rejunte e silicone em bancadas e cubas', c: 'Visual', nc: 'Falha de vedação entre bancada e parede / cuba' },
    { id: 'ban-acess', o: 'Acessórios previstos no memorial (papeleira, cabide…)', c: 'Comparar com o memorial', nc: 'Acessório previsto não instalado' },
  ]},
  { id: 'gas', nome: 'Gás', tipos: 'C', itens: [
    { id: 'gas-ponto', o: 'Ponto de gás (tampão, registro, identificação)', c: 'Visual (sem teste de estanqueidade). Gás não ligado → Não avaliado', nc: 'Ponto de gás sem registro / tampão', d: 'seg' },
    { id: 'gas-vent', o: 'Ventilação permanente', c: 'Visual', nc: 'Ausência de ventilação permanente', d: 'seg', antes: { o: 'Abrigo / ventilação permanente', nc: 'Ausência de ventilação permanente' } },
    { id: 'gas-abrigo', o: 'Abrigo de gás (porta, ventilação, identificação)', c: 'Visual', nc: 'Abrigo de gás sem ventilação ou identificação', d: 'seg', l2: true },
  ]},
  { id: 'vaga', nome: 'Vaga de garagem', tipos: 'R', itens: [
    { id: 'vaga-medidas', o: 'Medidas da vaga (largura, comprimento e altura livre)', c: 'Trena laser; comparar com o projeto, a matrícula e o código de obras do município', nc: 'Vaga com medidas menores que as previstas', medida: 'm', mlabel: 'Medida encontrada', instr: 'trena laser', ins: 'trena' },
    { id: 'vaga-sinal', o: 'Demarcação e sinalização da vaga (faixas, número, uso reservado)', c: 'Visual; conferir o número com o documento', nc: 'Demarcação ou sinalização da vaga ausente ou divergente' },
    { id: 'vaga-acesso', o: 'Acesso e manobra (pilares, rampas, portão, obstáculos)', c: 'Visual + trena; simular a entrada e a saída do carro', nc: 'Vaga com acesso ou manobra prejudicados' },
    { id: 'vaga-tomada', o: 'Tomada na vaga ou na garagem', c: 'Testador de tomadas + multímetro', nc: 'Tomada da garagem ausente ou sem funcionamento', d: 'seg', ref: 'ABNT NBR 5410' },
    { id: 'vaga-agua', o: 'Ponto de água (torneira, registro, ralo)', c: 'Abrir a torneira e conferir o escoamento', nc: 'Ponto de água da garagem ausente ou sem funcionamento' },
    { id: 'vaga-recarga', o: 'Ponto de recarga para carro elétrico (se previsto)', c: 'Conferir circuito exclusivo, proteção e identificação; não testar sem o carregador', nc: 'Ponto de recarga ausente ou em desacordo com o projeto', d: 'seg', ref: 'ABNT NBR 17019 e ABNT NBR 5410' },
    { id: 'vaga-piso', o: 'Piso (fissuras, desgaste, caimento, poças)', c: 'Visual com lanterna rasante; nível', nc: 'Piso da vaga com fissuras, desgaste ou empoçamento' },
    { id: 'vaga-umidade', o: 'Infiltração no teto ou nas paredes', c: 'Visual + medidor de umidade', nc: 'Sinais de infiltração na garagem' },
    { id: 'vaga-luz', o: 'Iluminação e sensor de presença', c: 'Acionar', nc: 'Iluminação da garagem insuficiente ou sem funcionamento' },
  ]},
  { id: 'geral', nome: 'Geral do imóvel', tipos: 'G', itens: [
    { id: 'ger-quadro-id', o: 'Quadro de distribuição: identificação dos circuitos', c: 'Visual', nc: 'Circuitos do quadro sem identificação' },
    { id: 'ger-dr', o: 'Quadro: dispositivo DR presente', c: 'Visual (sem abrir o barramento)', nc: 'Ausência de DR no quadro', d: 'seg', ref: 'DR ≤ 30 mA obrigatório em banheiros, cozinha, área de serviço e áreas externas (ABNT NBR 5410, 5.1.3.2.2)', antes: { o: 'Quadro: DR e DPS presentes; disjuntores conforme o projeto', nc: 'Ausência de DR / DPS no quadro' } },
    { id: 'ger-dps', o: 'Quadro: DPS presente (proteção contra surtos)', c: 'Visual (sem abrir o barramento)', nc: 'Ausência de DPS no quadro', d: 'seg', ref: 'ABNT NBR 5410', como: 'ger-dr', l2: true },
    { id: 'ger-disj', o: 'Quadro: disjuntores conforme o projeto', c: 'Visual (sem abrir o barramento)', nc: 'Disjuntores em desacordo com o projeto', d: 'seg', ref: 'ABNT NBR 5410', como: 'ger-dr', l2: true },
    { id: 'ger-dr-teste', o: 'Teste do DR (botão "T")', c: 'Apertar o botão de teste e conferir o desarme', nc: 'Dispositivo DR sem funcionamento no teste', d: 'seg', ref: 'ABNT NBR 5410, 5.1.3.2.2' },
    { id: 'ger-quadro-acab', o: 'Quadro: acabamento, tampa, fixação', c: 'Visual', nc: 'Quadro com tampa / acabamento deficiente' },
    { id: 'ger-interfone', o: 'Interfone', c: 'Acionar', nc: 'Interfone sem funcionamento', antes: { o: 'Interfone / campainha', nc: 'Interfone / campainha sem funcionamento' } },
    { id: 'ger-campainha', o: 'Campainha', c: 'Acionar', nc: 'Campainha sem funcionamento', como: 'ger-interfone', l2: true },
    { id: 'ger-medidores', o: 'Registro geral de água (identificação, acesso, funcionamento)', c: 'Localizar e verificar acesso', nc: 'Registro geral sem identificação ou sem acesso', antes: { o: 'Medidores (água, gás, energia) e registro geral', nc: 'Registro geral sem identificação / sem acesso' } },
    { id: 'ger-med-agua', o: 'Medidor de água (identificação, acesso)', c: 'Localizar e verificar acesso', nc: 'Medidor de água sem identificação ou sem acesso', como: 'ger-medidores', l2: true },
    { id: 'ger-med-gas', o: 'Medidor de gás (identificação, acesso)', c: 'Localizar e verificar acesso', nc: 'Medidor de gás sem identificação ou sem acesso', como: 'ger-medidores', l2: true },
    { id: 'ger-med-ener', o: 'Medidor de energia (identificação, acesso)', c: 'Localizar e verificar acesso', nc: 'Medidor de energia sem identificação ou sem acesso', como: 'ger-medidores', l2: true },
    { id: 'ger-pedireito', o: 'Pé-direito (amostragem)', c: 'Trena laser', nc: 'Pé-direito inferior ao mínimo normativo', ref: 'Mínimo 2,50 m; 2,30 m em vestíbulos, halls, corredores, sanitários e despensas (ABNT NBR 15575-1, 16.1.1)', medida: 'm', mlabel: 'Pé-direito medido', instr: 'trena laser', ins: 'trena' },
    { id: 'ger-limpeza', o: 'Limpeza final (resíduos de obra, respingos)', c: 'Visual em todos os ambientes', nc: 'Imóvel com resíduos de obra / respingos' },
    { id: 'ger-memorial', o: 'Conformidade com o memorial (acabamentos)', c: 'Comparar com o memorial', nc: 'Acabamento divergente do memorial descritivo' },
    { id: 'ger-vaga', o: 'Vaga de garagem (número, demarcação, dimensões)', c: 'Visual + trena', nc: 'Vaga com demarcação divergente', antes: { o: 'Vaga de garagem / depósito (número, demarcação)', nc: 'Vaga com demarcação divergente' } },
    { id: 'ger-deposito', o: 'Depósito (número, porta, acabamento)', c: 'Visual + trena', nc: 'Depósito em desacordo com o contrato', como: 'ger-vaga', l2: true },
  ]},
];

export const MOTIVOS_NA = ['Sem energia', 'Sem água', 'Sem gás', 'Sem acesso', 'Exige ensaio específico', 'Outro'];

// Modelos para marcar vários ambientes de uma vez: [{ t, l: nomes }], só para moradia e só com nomes da lista sugerida
const BASE_DORM = { ap: ['Sala de estar e jantar', 'Banheiro social', 'Cozinha', 'Área de serviço'], caut: ['Fachada frontal', 'Fachadas laterais e de fundos', 'Muro, portão e calçada', 'Sala', 'Cozinha', 'Banheiro', 'Área de serviço', 'Quintal', 'Cobertura / telhado'] };
export function modelosAmb(v, lista) {
  const caut = v.tipoLaudo === 'cautelar', casa = ['casa', 'casacond'].includes(v.imovel.tipo), tem = new Set(lista.map(a => a.nome));
  if (!['recebimento', 'obra', 'cautelar', 'compra', 'locacao'].includes(v.tipoLaudo) || !(casa || v.imovel.tipo === 'apartamento') || !tem.has('Dormitório 1')) return [];
  const base = v.tipoLaudo === 'compra' ? BASE_COMPRA[casa ? 'casa' : 'ap'] : v.tipoLaudo === 'locacao' ? BASE_LOC[casa ? 'casa' : 'ap'] : caut ? (casa ? [...BASE_DORM.caut, 'Garagem'] : BASE_DORM.caut.filter(n => !/Fachadas|Muro|Quintal|Cobertura/.test(n))) : [...BASE_DORM.ap, ...(casa ? ['Garagem', 'Quintal / área externa'] : ['Varanda'])];
  const suite = ['Suíte', 'Banheiro da suíte', 'Circulação'], mais = caut ? [[], ['Dormitório 2'], ['Dormitório 2', 'Dormitório 3']] : [[], suite, ['Dormitório 2', ...suite]];
  return mais.map((l, i) => ({ t: `${i + 1} ${i ? 'dormitórios' : 'dormitório'}${i && !caut ? ' (1 suíte)' : ''}`, l: [...base, 'Dormitório 1', ...l].filter(n => tem.has(n)) }));
}
// Lavabo: a lista do banheiro, sem o que depende do chuveiro e sem as tomadas e os pontos que ele não tem
const FORA_LAVABO = new Set(['piso-caimento', 'ele-especif', 'ele-chuv', 'ele-ar', 'hid-chuveiro', 'hid-imper', 'hid-box']);
export const COM_MEDIDA = 'SMLCVR';   // tipos de ambiente que têm largura, comprimento e pé-direito
// Itens que valem para um tipo de ambiente
export function itensDoTipo(tipo) {
  const out = [], lav = tipo === 'L', t = lav ? 'M' : tipo;
  for (const g of GRUPOS) {
    if (!g.tipos.includes(t)) continue;
    const itens = g.itens.filter(i => (!i.tipos || i.tipos.includes(t)) && !(lav && FORA_LAVABO.has(i.id)));
    if (itens.length) out.push({ ...g, itens });
  }
  return out;
}


// Conferência de dimensões (opcional "Medição de áreas"): projeto × medido × mínimo da norma
export const GRUPO_DIM = { id: 'dim', nome: 'Dimensões', tipos: 'SMCV', itens: [
  { id: 'dim-medidas', o: 'Dimensões internas conforme o projeto', c: 'Trena laser, de face a face das paredes acabadas', nc: 'Dimensão interna divergente do projeto', medida: 'm', mlabel: 'Dimensão medida', instr: 'trena laser', ins: 'trena' },
  { id: 'dim-pd', o: 'Pé-direito do ambiente', c: 'Trena laser, do piso acabado ao teto ou forro', nc: 'Pé-direito inferior ao mínimo normativo', ref: 'Mínimo 2,50 m; 2,30 m em vestíbulos, halls, corredores, sanitários e despensas (ABNT NBR 15575-1, 16.1.1)', medida: 'm', mlabel: 'Pé-direito medido', instr: 'trena laser', ins: 'trena' },
]};

// Grupos de itens de um ambiente: roteiro da unidade, pacote (tipo P) ou cautelar
function gruposBase(a, v) {
  if (a.tipo === 'P') { const p = pacote(a.pac); return p ? p.grupos.map(g => ({ ...g, tipos: 'P' })) : []; }
  if (v?.tipoLaudo === 'cautelar') { const obj = v.cautelar?.objeto || 'edificacao'; return GRUPOS_CAUTELAR.filter(g => g.tipos.includes(a.tipo) && (!g.obj || g.obj === obj)).map(g => (g.itens.some(i => i.n3) ? { ...g, itens: g.itens.filter(i => itemDoNivel(i, a, v)) } : g)).filter(g => g.itens.length); }
  if (v?.tipoLaudo === 'inspecao') return gruposInspecao(a.tipo);
  if (v?.tipoLaudo === 'patologia') return gruposInvestigacao(a.tipo, v.invest?.temas);
  if (v?.tipoLaudo === 'compra') return gruposCompra(a.tipo);
  if (v?.tipoLaudo === 'locacao') return gruposLocacao(a, v);
  if (v?.tipoLaudo === 'parecer') return [];   // documento livre: não tem roteiro
  const out = itensDoTipo(a.tipo);
  if (v?.opcionais?.areas && COM_MEDIDA.includes(a.tipo)) out.push(GRUPO_DIM);
  return out;
}
const GRUPO_PARECER = { id: 'parecer', nome: 'Constatações', tipos: '', itens: [{ id: 'par-ficha', o: 'Ponto constatado', c: '', nc: '' }] };   // as fichas do parecer, sem checklist
export const TODOS_GRUPOS = [...GRUPOS, GRUPO_DIM, ...PACOTES.flatMap(p => p.grupos), ...GRUPOS_CAUTELAR, ...GRUPOS_INSPECAO, ...GRUPOS_INVESTIGACAO, ...GRUPOS_COMPRA, ...GRUPOS_LOCACAO, GRUPO_PARECER];
// Itens que eram conjuntos ("spa / ofurô / hidro") foram separados na versão 2.0. Laudos começados antes, já com resposta nesses itens,
// continuam com a lista antiga (v.lista = 1), para não aparecerem itens sem resposta num laudo pronto.
export const ITENS_SEPARADOS = () => TODOS_GRUPOS.flatMap(g => g.itens).filter(i => i.antes).map(i => i.id);
export function gruposDoAmbiente(a, v) {
  const gs = gruposBase(a, v); if (v?.lista === 2) return gs;
  return gs.map(g => (g.itens.some(i => i.l2 || i.antes) ? { ...g, itens: g.itens.filter(i => !i.l2).map(i => (i.antes ? { ...i, ...i.antes } : i)) } : g));
}
export const grupoDoItem = id => TODOS_GRUPOS.find(g => g.itens.some(i => i.id === id));
export function acharItem(id) {
  for (const g of TODOS_GRUPOS) for (const i of g.itens) if (i.id === id) return { ...i, grupo: g.nome };
  return null;
}

// mais: o mesmo tipo com outra finalidade (o), oferecido como opção própria no trabalho novo
export const TIPOS_LAUDO = [
  { id: 'recebimento', nome: 'Vistoria de recebimento de imóvel', desc: 'Entrega de imóvel novo pela construtora (ABNT NBR 13752:2024, 7.3.3.6)', ativo: true },
  { id: 'obra', nome: 'Vistoria de recebimento de obra', desc: 'Construção ou reforma entregue por construtora ou empreiteira, conferida com o contrato e o projeto', ativo: true },
  { id: 'areas', nome: 'Vistoria de recebimento de áreas comuns', desc: 'Condomínio recebendo da construtora as áreas comuns do edifício (contratante: síndico)', ativo: true },
  { id: 'compra', nome: 'Vistoria para compra de imóvel usado', desc: 'Antes de fechar o negócio: estado do imóvel, diferenças para os documentos, prioridade e tamanho dos reparos e o que ficou sem verificar', ativo: true },
  { id: 'locacao', nome: 'Vistoria de locação', desc: 'Entrada, saída ou durante a locação: estado do imóvel, dos acabamentos e dos móveis, chaves e medidores. A saída já abre com as fotos da entrada, para comparar local por local', ativo: true },
  { id: 'inspecao', nome: 'Inspeção predial', desc: 'Prédio, condomínio, casa ou galpão em uso: estado de cada sistema, documentos, manutenção, prioridades e prazos (ABNT NBR 16747 e IBAPE 2025)', ativo: true,
    mais: [{ o: 'auto', nome: 'Autovistoria predial', desc: 'A inspeção predial que a lei do município ou uma notificação da Prefeitura exige: cita a lei e o prazo e traz a ciência do responsável legal' }] },
  { id: 'cautelar', nome: 'Vistoria cautelar de vizinhança', desc: 'Antes de obra vizinha: uma edificação (casa, prédio) ou um trecho de rua por laudo. Constata o estado de conservação (ABNT NBR 13752:2024)', ativo: true },
  { id: 'patologia', nome: 'Investigação de manifestações patológicas', desc: 'Umidade, fissuras, revestimento solto, corrosão, perda de água ou muro em movimento: ensaios, causa e recuperação (ABNT NBR 13752:2024)', ativo: true },
  { id: 'parecer', nome: 'Parecer técnico', desc: 'Documento livre, com capítulos, fotos, fichas, quesitos e conclusão escrita por vocês: consulta, assistência técnica, perícia, constatação ou relatório', ativo: true },
  { id: 'croqui', nome: 'Só o croqui (sem laudo)', desc: 'Desenho livre do local para visita técnica, inspeção de infiltração, orçamento etc. Exporta em PDF com a identidade da empresa, CAD (DXF) e imagem', ativo: true },
];

export const OPCOES_LAUDO = TIPOS_LAUDO.flatMap(t => [t, ...(t.mais || []).map(m => ({ ...t, ...m }))]);

// Documentos pedidos ao contratante, por tipo de laudo. g: gênero/número para a concordância (ms, fs, mp, fp)
export const DOCUMENTOS = {
  recebimento: [
    { k: 'memorial', t: 'Memorial descritivo', g: 'ms', obs: 'Base da análise de conformidade' },
    { k: 'planta', t: 'Planta da unidade', g: 'fs', obs: 'Base do croqui e da nomenclatura dos ambientes' },
    { k: 'manual', t: 'Manual do proprietário (NBR 14037)', g: 'ms', obs: 'Prazos de garantia e orientações de uso' },
    { k: 'projetos', t: 'Projetos executivos', g: 'mp', obs: 'Consulta de especificações' },
  ],
  obra: [
    { k: 'contrato', t: 'Contrato de execução', g: 'ms', obs: 'Escopo e prazos contratados' },
    { k: 'projetos', t: 'Projeto arquitetônico', g: 'ms', obs: 'Base da análise de conformidade' },
    { k: 'memorial', t: 'Memorial descritivo ou escopo', g: 'ms', obs: 'Especificação dos materiais e acabamentos' },
    { k: 'complementares', t: 'Projetos complementares', g: 'mp', obs: 'Elétrico, hidráulico e estrutural' },
    { k: 'manual', t: 'Manual de uso e manutenção (NBR 14037)', g: 'ms', obs: 'Prazos de garantia e orientações de uso' },
  ],
  cautelar: [
    { k: 'obraDesc', t: 'Descrição ou projeto da obra vizinha', g: 'fs', frase: 'a descrição da obra vizinha', obs: 'Natureza e localização da obra' },
    { k: 'cronograma', t: 'Cronograma da obra vizinha', g: 'ms', obs: 'Início previsto das atividades' },
    { k: 'plantaImovel', t: 'Planta ou croqui do imóvel', g: 'fs', obs: 'Base do croqui de localização' },
    { k: 'docImovel', t: 'Documento do imóvel (IPTU ou matrícula)', g: 'ms', frase: 'o documento do imóvel', obs: 'Identificação do imóvel' },
    { k: 'estudoArea', t: 'Estudo da área de influência da obra (solo, fundação e escavação)', g: 'ms', frase: 'o estudo da área de influência da obra', obs: 'Base para escolher os imóveis a vistoriar', novo: true },
  ],
  cautelarVia: [
    { k: 'obraDesc', t: 'Descrição ou projeto da obra vizinha', g: 'fs', frase: 'a descrição da obra vizinha', obs: 'Natureza e localização da obra' },
    { k: 'cronograma', t: 'Cronograma da obra vizinha', g: 'ms', obs: 'Início previsto das atividades' },
    { k: 'plantaVia', t: 'Planta ou cadastro da via', g: 'fs', frase: 'a planta da via', obs: 'Traçado e larguras' },
    { k: 'redes', t: 'Cadastro das redes enterradas (água, esgoto, gás, energia)', g: 'ms', frase: 'o cadastro das redes enterradas', obs: 'Redes que passam pelo trecho' },
    { k: 'rota', t: 'Rota dos caminhões da obra', g: 'fs', frase: 'a rota dos caminhões da obra', obs: 'Trechos com mais tráfego pesado' },
  ],
  inspecao: [],   // tem tela própria, com validade e situação de cada documento
  patologia: DOCS_INV,
  compra: DOCS_COMPRA,
  locacao: DOCS_LOC,
  parecer: [],   // os documentos analisados são escritos no próprio parecer
  areas: [
    { k: 'memorial', t: 'Memorial descritivo', g: 'ms', obs: 'Base da análise de conformidade' },
    { k: 'projetos', t: 'Projetos executivos (as built)', g: 'mp', obs: 'Consulta de especificações' },
    { k: 'manual', t: 'Manual das áreas comuns (NBR 14037)', g: 'ms', obs: 'Prazos de garantia e plano de manutenção' },
    { k: 'avcb', t: 'Habite-se e AVCB', g: 'mp', frase: 'o habite-se e o AVCB', obs: 'Regularidade junto aos órgãos públicos' },
    { k: 'equip', t: 'Manuais e garantias dos equipamentos', g: 'mp', frase: 'os manuais e as garantias dos equipamentos', obs: 'Elevadores, bombas, portões, gerador' },
  ],
};

// Condição do contratante: rótulo no masculino, no feminino e neutro (enquanto o tratamento não foi escolhido)
export const CONDICOES = [
  { id: 'proprietario', m: 'proprietário', f: 'proprietária', n: 'proprietário(a)' },
  { id: 'sindico', m: 'síndico', f: 'síndica', n: 'síndico(a)' },
  { id: 'responsavel', m: 'responsável pelo imóvel', f: 'responsável pelo imóvel', n: 'responsável pelo imóvel' },
  { id: 'representante', m: 'representante legal', f: 'representante legal', n: 'representante legal' },
  { id: 'promitente', m: 'promitente comprador', f: 'promitente compradora', n: 'promitente comprador(a)' },
  { id: 'interessado', m: 'interessado na compra', f: 'interessada na compra', n: 'interessado(a) na compra' },
  // só na vistoria de locação
  { id: 'locador', m: 'locador', f: 'locadora', n: 'locador(a)', loc: true },
  { id: 'locatario', m: 'locatário', f: 'locatária', n: 'locatário(a)', loc: true },
  { id: 'imobiliaria', m: 'administrador da locação', f: 'administradora da locação', n: 'administrador(a) da locação', loc: true },
];
// as que fazem sentido em cada tipo de laudo. A que já está marcada nunca some
export const condicoesDe = v => { const loc = v.tipoLaudo === 'locacao', l = CONDICOES.filter(c => c.id === v.cliente?.condicao || (loc ? c.loc || c.id === 'representante' : !c.loc)); return loc ? [...l.filter(c => c.loc), ...l.filter(c => !c.loc)] : l; };
// Sr., Empresa e Condomínio: Empresa concorda no feminino. Sem tratamento escolhido, nada de adivinhar
export const condDe = (id, trat) => { const c = CONDICOES.find(x => x.id === id) || CONDICOES[0]; return ['Sra.', 'Empresa'].includes(trat) ? c.f : trat ? c.m : c.n; };

export const AMBIENTES_AREAS = [
  { nome: 'Hall social', sigla: 'HALL', tipo: 'S' }, { nome: 'Portaria', sigla: 'PORT.', tipo: 'S' },
  { nome: 'Salão de festas', sigla: 'SALÃO', tipo: 'S' }, { nome: 'Copa do salão', sigla: 'COPA', tipo: 'C' },
  { nome: 'Academia', sigla: 'ACAD.', tipo: 'S' }, { nome: 'Brinquedoteca', sigla: 'BRINQ.', tipo: 'S' },
  { nome: 'Sanitários das áreas comuns', sigla: 'WC AC', tipo: 'M' }, { nome: 'Área da piscina', sigla: 'PISC.', tipo: 'V' },
  { nome: 'Churrasqueira', sigla: 'CHURR.', tipo: 'V' }, { nome: 'Garagem', sigla: 'GAR.', tipo: 'S' },
  { nome: 'Escadas e circulações', sigla: 'ESC.', tipo: 'S' }, { nome: 'Terraço / cobertura', sigla: 'COB.', tipo: 'V' },
];

export const TIPOS_IMOVEL = [
  { id: 'apartamento', nome: 'Apartamento', tipologia: 'um apartamento', sub: 'do apartamento' },
  { id: 'casa', nome: 'Casa / sobrado', tipologia: 'uma casa', sub: 'da casa' },
  { id: 'comercial', nome: 'Sala / loja comercial', tipologia: 'uma unidade comercial', sub: 'da unidade comercial' },
  { id: 'casacond', nome: 'Casa em condomínio', tipologia: 'uma casa em condomínio', sub: 'da casa' },
  { id: 'edificio', nome: 'Edifício completo (áreas comuns)', tipologia: 'uma edificação', sub: 'da edificação' },
  { id: 'galpao', nome: 'Galpão', tipologia: 'um galpão', sub: 'do galpão' },
];

// Cadastro de equipamentos (Estrutura §13.1). marcado: já vem selecionado na vistoria
// Ordem dos equipamentos pela função: geração de imagens > medidas > infiltração > elétrica > nível > ensaios.
// Os que o usuário cria ficam no fim, na ordem em que estavam.
const ORDEM_EQ = ['cel', 'termo', 'endo', 'trena', 'fiss', 'dtect', 'umid', 'higro', 'tomada', 'multi', 'incl', 'regua', 'martelo'];
export const ordenarEq = lista => lista.map((e, i) => [e, i]).sort((a, b) => { const x = ORDEM_EQ.indexOf(a[0].id), y = ORDEM_EQ.indexOf(b[0].id); return (x < 0 ? 99 : x) - (y < 0 ? 99 : y) || a[1] - b[1]; }).map(([e]) => e);
export const EQUIPAMENTOS = ordenarEq([
  { id: 'cel', nome: 'Câmera do smartphone', modelo: 'Samsung Galaxy S22 Ultra', uso: 'registros fotográficos', marcado: true },
  { id: 'trena', nome: 'Trena laser', modelo: 'Bosch GLM 50-27 C', uso: 'medições dimensionais e de pé-direito', marcado: true },
  { id: 'incl', nome: 'Inclinômetro digital', modelo: 'Huepar DL141', uso: 'verificação do caimento dos pisos', marcado: true },
  { id: 'martelo', nome: 'Martelo de percussão', modelo: 'Tramontina PRO, borda ABS', uso: 'ensaio de percussão dos revestimentos', marcado: true },
  { id: 'tomada', nome: 'Testador de tomadas', modelo: 'Habotest HT97', uso: 'energização e polaridade das tomadas', marcado: true },
  { id: 'multi', nome: 'Multímetro', modelo: 'Minipa ET-3200', uso: 'tensão nos pontos elétricos', marcado: true },
  { id: 'fiss', nome: 'Fissurômetro', modelo: 'Trident FISS-03', uso: 'abertura de fissuras', marcado: true },
  { id: 'termo', nome: 'Câmera termográfica', modelo: 'Mileseey TR256B', uso: 'apoio à identificação de umidade', marcado: false },
  { id: 'umid', nome: 'Medidor de umidade', modelo: 'Stanley STHT77090', uso: 'umidade superficial', marcado: false },
  { id: 'higro', nome: 'Termo-higrômetro', modelo: 'Akrom KR921', uso: 'temperatura e umidade do ar', marcado: false },
  { id: 'endo', nome: 'Câmera endoscópica', modelo: 'Harigal, cabo de 5 m', uso: 'inspeção de ralos e tubulações', marcado: false },
  { id: 'dtect', nome: 'Detector de materiais', modelo: 'Bosch D-tect 200 C', uso: 'localização de tubulações e armaduras', marcado: false },
  { id: 'regua', nome: 'Régua de alumínio', modelo: '2 m', uso: 'planeza de pisos e paredes', marcado: true },
]);

// Instrumento da medida. it.ins: código na lista padrão de equipamentos; se a empresa cadastrou outro no lugar, vale o que começa com a mesma palavra.
// eqs: os equipamentos a considerar. O laudo só cita o que foi marcado em "Equipamentos usados", com o nome e o modelo que a empresa cadastrou
const raiz = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim().split(/\s+/)[0];
export const instrumento = (it, eqs) => { if (!it.ins) return ''; const e = eqs.find(x => x.id === it.ins) || eqs.find(x => raiz(x.nome) === raiz(it.instr)); return e ? `${e.nome.toLowerCase()} ${e.modelo || ''}`.trim() : ''; };
export const FISSUROMETRO = { ins: 'fiss', instr: 'fissurômetro' }, temFissurometro = eqs => !!instrumento(FISSUROMETRO, eqs);

// Documentos do laudo: os do tipo e, com o pacote I, os da documentação do edifício (sem repetir os que ele já cobre)
const COBERTOS_PELO_I = ['manual', 'avcb', 'equip'];
export const docsDe = v => {
  const comI = (v.pacotes || []).includes('I');
  // documentos incluídos na versão 2.6 só valem para trabalhos criados a partir dela: nos antigos, eles não foram pedidos
  const novo = v.versao >= '2.6', via = v.tipoLaudo === 'cautelar' && v.cautelar?.objeto === 'viario' && novo;
  const base = (DOCUMENTOS[via ? 'cautelarVia' : v.tipoLaudo] || DOCUMENTOS.recebimento).filter(d => novo || !d.novo).filter(d => (!d.cond || emCond(v)) && (!d.fase || d.fase.includes(v.loc?.fase))).filter(d => !comI || !COBERTOS_PELO_I.includes(d.k) && !(v.tipoLaudo === 'areas' && d.k === 'projetos'));
  return [...base, ...(comI ? pacote('I').docs : [])];
};
export { PACOTES, pacote };
