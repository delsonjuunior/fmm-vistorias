// Roteiro da vistoria cautelar de vizinhança: cada edificação (casa, prédio) é um laudo; cada rua (trecho de via pública) é outro.
// A cautelar só constata o estado de conservação antes da obra vizinha (ABNT NBR 13752:2024): não indica causa nem reparo.
// Status: C = sem anomalia aparente · NC = com anomalia (abre a ficha AN-xx) · IN = inexistente · NA = não verificado.
// Tipos de ambiente: I interno · X externo (fachada, muro, calçada) · T cobertura · R trecho de rua · G geral
import { lerPos } from './numero.js';

// Anomalias da edificação. 1 a 5: a classe sai sozinha pela abertura medida com o fissurômetro.
export const ANOM_EDIF = [
  { k: 1, t: 'Fissura', d: 'abertura até 0,5 mm', fis: [0, 0.5] },
  { k: 2, t: 'Trinca', d: 'abertura de 0,5 a 1,0 mm', fis: [0.5, 1] },
  { k: 3, t: 'Rachadura', d: 'abertura de 1,0 a 5,0 mm', fis: [1, 5] },
  { k: 4, t: 'Fenda', d: 'abertura de 5,0 a 10 mm', fis: [5, 10] },
  { k: 5, t: 'Brecha', d: 'abertura acima de 10 mm', fis: [10, 1e9] },
  { k: 6, t: 'Mancha de umidade / infiltração' },
  { k: 7, t: 'Vazamento' },
  { k: 8, t: 'Desplacamento de reboco' },
  { k: 9, t: 'Revestimento solto ou com som cavo' },
  { k: 10, t: 'Peça de revestimento trincada ou quebrada' },
  { k: 11, t: 'Vidro trincado ou quebrado' },
  { k: 12, t: 'Forro danificado' },
  { k: 13, t: 'Telha ou peça da cobertura danificada' },
  { k: 14, t: 'Esquadria emperrada, desalinhada ou danificada' },
  { k: 15, t: 'Elemento de madeira danificado' },
  { k: 16, t: 'Corrosão ou dano em elemento metálico' },
  { k: 17, t: 'Concreto aparente danificado (armadura exposta, desagregação)' },
  { k: 18, t: 'Piso trincado, afundado ou com desnível' },
  { k: 19, t: 'Desaprumo, desnível ou indício de recalque' },
  { k: 20, t: 'Pintura descascada ou eflorescência' },
  { k: 21, t: 'Outra anomalia' },
];
// Anomalias da via pública (terminologia da norma DNIT 005/2003-TER para pavimentos flexíveis, mais guias, calçadas e drenagem)
export const ANOM_VIA = [
  { k: 'V1', t: 'Fissura no pavimento' },
  { k: 'V2', t: 'Trinca isolada (transversal ou longitudinal)' },
  { k: 'V3', t: 'Trincas interligadas tipo "couro de jacaré"' },
  { k: 'V4', t: 'Trincas interligadas tipo "bloco"' },
  { k: 'V5', t: 'Afundamento (local ou de trilha de roda)' },
  { k: 'V6', t: 'Ondulação ou corrugação' },
  { k: 'V7', t: 'Escorregamento do revestimento' },
  { k: 'V8', t: 'Exsudação' },
  { k: 'V9', t: 'Desgaste ou desagregação' },
  { k: 'V10', t: 'Panela (buraco)' },
  { k: 'V11', t: 'Remendo' },
  { k: 'V12', t: 'Guia (meio-fio) quebrada ou deslocada' },
  { k: 'V13', t: 'Sarjeta danificada' },
  { k: 'V14', t: 'Calçada trincada, quebrada ou desnivelada' },
  { k: 'V15', t: 'Tampa de poço de visita ou caixa danificada ou desnivelada' },
  { k: 'V16', t: 'Boca de lobo danificada ou obstruída' },
  { k: 'V17', t: 'Sinalização ou mobiliário urbano danificado' },
  { k: 'V18', t: 'Blocos ou paralelepípedos soltos ou afundados' },
  { k: 'V19', t: 'Outra anomalia' },
];
export const anomalias = objeto => (objeto === 'viario' ? ANOM_VIA : ANOM_EDIF);
export const acharAnom = (objeto, k) => anomalias(objeto).find(x => String(x.k) === String(k));
// Classe da fissura pela abertura (mm)
export function classeFissura(mm) {
  const x = lerPos(mm); if (x === null) return null;
  return ANOM_EDIF.find(a => a.fis && x > a.fis[0] - 1e-9 && x <= a.fis[1]) || ANOM_EDIF[0];
}

const FIS = 'Visual com lanterna rasante; abertura com o fissurômetro Trident FISS-03; extensão com a trena';
export const GRUPOS_CAUTELAR = [
  { id: 'cI-par', nome: 'Paredes', tipos: 'I', itens: [
    { id: 'cI-par-fis', o: 'Fissuras, trincas e rachaduras nas paredes', c: FIS, nc: 'Fissura em parede', an: 1 },
    { id: 'cI-par-umid', o: 'Manchas de umidade, bolor ou infiltração', c: 'Visual; medidor de umidade Stanley, se houver', nc: 'Mancha de umidade em parede', an: 6 },
    { id: 'cI-par-rev', o: 'Revestimento e pintura (desplacamento, som cavo, descascamento)', c: 'Visual + percussão com o martelo de borda ABS', nc: 'Revestimento de parede com desplacamento', an: 8 },
  ]},
  { id: 'cI-teto', nome: 'Teto e forro', tipos: 'IT', itens: [
    { id: 'cI-teto-fis', o: 'Fissuras no teto ou na laje', c: FIS, nc: 'Fissura no teto', an: 1 },
    { id: 'cI-teto-umid', o: 'Manchas de umidade no teto', c: 'Visual', nc: 'Mancha de umidade no teto', an: 6 },
    { id: 'cI-forro', o: 'Forro (placas soltas, quebradas, desalinhadas)', c: 'Visual', nc: 'Forro danificado', an: 12 },
  ]},
  { id: 'cI-piso', nome: 'Piso e rodapé', tipos: 'I', itens: [
    { id: 'cI-piso-fis', o: 'Piso: peças trincadas, soltas, afundadas ou com desnível', c: 'Visual + percussão; régua de 2 m', nc: 'Piso com peça trincada', an: 10 },
    { id: 'cI-piso-junta', o: 'Fissuras no contrapiso ou entre piso e parede', c: FIS, nc: 'Fissura no encontro do piso com a parede', an: 1 },
  ]},
  { id: 'cI-esq', nome: 'Esquadrias e vidros', tipos: 'IX', itens: [
    { id: 'cI-esq-func', o: 'Portas e janelas: abertura, fechamento, alinhamento, folgas', c: 'Abrir e fechar todas', nc: 'Esquadria emperrada / desalinhada', an: 14 },
    { id: 'cI-esq-vid', o: 'Vidros (trincas, quebras)', c: 'Visual', nc: 'Vidro trincado', an: 11 },
  ]},
  { id: 'cI-inst', nome: 'Instalações aparentes', tipos: 'I', itens: [
    { id: 'cI-inst-hid', o: 'Pontos hidráulicos: vazamentos, manchas junto a registros e ralos', c: 'Visual', nc: 'Vazamento em ponto hidráulico', an: 7 },
    { id: 'cI-inst-el', o: 'Instalações elétricas aparentes (danos visíveis, fiação exposta)', c: 'Visual, sem abrir caixas', nc: 'Instalação elétrica aparente danificada', an: 21 },
  ]},
  { id: 'cI-est', nome: 'Estrutura aparente', tipos: 'IXT', itens: [
    { id: 'cI-est-conc', o: 'Pilares, vigas e lajes aparentes (fissuras, armadura exposta, desagregação)', c: FIS, nc: 'Fissura em elemento estrutural aparente', an: 17 },
  ]},
  { id: 'cX-fac', nome: 'Fachada', tipos: 'X', itens: [
    { id: 'cX-fac-fis', o: 'Fissuras, trincas e rachaduras na fachada', c: FIS, nc: 'Fissura na fachada', an: 1 },
    { id: 'cX-fac-rev', o: 'Revestimento da fachada (peças soltas, som cavo, desplacamento)', c: 'Visual; percussão onde alcançável', nc: 'Revestimento de fachada com desplacamento', an: 9 },
    { id: 'cX-fac-pint', o: 'Pintura e textura (descascamento, manchas, eflorescência)', c: 'Visual', nc: 'Pintura da fachada descascada', an: 20 },
  ]},
  { id: 'cX-muro', nome: 'Muros, gradis e portões', tipos: 'X', itens: [
    { id: 'cX-muro-fis', o: 'Muros: fissuras, inclinação, destacamentos', c: FIS, nc: 'Fissura em muro', an: 1 },
    { id: 'cX-muro-gr', o: 'Gradis e portões (corrosão, desalinhamento, funcionamento)', c: 'Visual + acionar', nc: 'Portão desalinhado', an: 16 },
  ]},
  { id: 'cX-piso', nome: 'Calçada e piso externo', tipos: 'X', itens: [
    { id: 'cX-calc', o: 'Calçada e pisos externos (trincas, afundamentos, desníveis)', c: 'Visual + régua', nc: 'Calçada trincada', an: 18 },
  ]},
  // só no nível 3 (vistoria completa)
  { id: 'cX-agua', nome: 'Captação de água da chuva', tipos: 'X', itens: [
    { id: 'cX-agua-cap', o: 'Ralos, grelhas, canaletas e caixas do piso externo (quebras, entupimento, água parada)', c: 'Visual; abrir as tampas que saem à mão', nc: 'Ralo ou canaleta externa danificada', an: 21, n3: true },
  ]},
  { id: 'cX-veg', nome: 'Vegetação e cursos d\'água', tipos: 'X', itens: [
    { id: 'cX-veg-arv', o: 'Árvores e plantas junto a paredes, muros e pisos (raízes, galhos sobre o telhado)', c: 'Visual; medir a distância com a trena', nc: 'Piso levantado por raízes', an: 18, n3: true },
    { id: 'cX-veg-agua', o: 'Córrego, canal, nascente ou lago no terreno ou na divisa (margens, muros de proteção)', c: 'Visual, sem descer na margem', nc: 'Margem com erosão', an: 21, n3: true },
  ]},
  { id: 'cX-prumo', nome: 'Prumo e nivelamento', tipos: 'X', itens: [
    { id: 'cX-prumo-ed', o: 'Prumo de paredes e cantos externos; sinais de recalque (degraus, portas que arrastam)', c: 'Nível laser, prumo ou inclinômetro Huepar DL141 em cantos de referência', nc: 'Indício de desaprumo ou recalque', an: 19, medida: '%', mlabel: 'Desvio medido', instr: 'inclinômetro digital Huepar DL141' },
  ]},
  { id: 'cT-tel', nome: 'Telhado', tipos: 'T', itens: [
    { id: 'cT-telhas', o: 'Telhas (quebras, deslocamentos)', c: 'Visual de ponto seguro, janela, drone ou binóculo (NR-35)', nc: 'Telha quebrada ou deslocada', an: 13, antes: { o: 'Telhas, cumeeiras e rufos (quebras, deslocamentos)', nc: 'Telha quebrada / deslocada' } },
    { id: 'cT-cumeeira', o: 'Cumeeiras (quebras, deslocamentos)', c: 'Visual de ponto seguro, janela, drone ou binóculo (NR-35)', nc: 'Cumeeira quebrada ou deslocada', an: 13, l2: true },
    { id: 'cT-rufos', o: 'Rufos (soltos, sem vedação)', c: 'Visual de ponto seguro, janela, drone ou binóculo (NR-35)', nc: 'Rufo solto ou sem vedação', an: 13, l2: true },
    { id: 'cT-calhas', o: 'Calhas e condutores (danos, vazamentos)', c: 'Visual', nc: 'Calha danificada', an: 13 },
    { id: 'cT-madeira', o: 'Estrutura do telhado: madeira ou metálica (trincas, flechas, corrosão)', c: 'Visual pelo ático, se houver acesso', nc: 'Peça da estrutura do telhado danificada', an: 15 },
  ]},
  { id: 'cR-pav', nome: 'Pavimento da pista', tipos: 'R', itens: [
    { id: 'cR-trincas', o: 'Fissuras e trincas no revestimento (isoladas, "couro de jacaré", em bloco)', c: 'Visual; abertura e extensão com fissurômetro e trena', nc: 'Trinca isolada no pavimento', an: 'V2' },
    { id: 'cR-deform', o: 'Deformações: afundamentos, ondulações, escorregamentos', c: 'Visual + régua de 2 m', nc: 'Afundamento no pavimento', an: 'V5' },
    { id: 'cR-panela', o: 'Panelas (buracos), desgaste e desagregação', c: 'Visual + trena', nc: 'Panela no pavimento', an: 'V10' },
    { id: 'cR-remendo', o: 'Remendos e reparos existentes', c: 'Visual', nc: 'Remendo no pavimento', an: 'V11' },
    { id: 'cR-blocos', o: 'Pavimento de blocos ou paralelepípedos (peças soltas, afundadas)', c: 'Visual', nc: 'Blocos do pavimento soltos', an: 'V18' },
  ]},
  { id: 'cR-guia', nome: 'Guias e sarjetas', tipos: 'R', itens: [
    { id: 'cR-guias', o: 'Guias (meio-fio): quebras, deslocamentos', c: 'Visual', nc: 'Guia quebrada', an: 'V12' },
    { id: 'cR-sarjeta', o: 'Sarjetas: trincas, quebras, empoçamento', c: 'Visual', nc: 'Sarjeta danificada', an: 'V13' },
  ]},
  { id: 'cR-calc', nome: 'Calçadas', tipos: 'R', itens: [
    { id: 'cR-calcadas', o: 'Calçadas dos dois lados: trincas, quebras, desníveis, piso tátil', c: 'Visual + régua', nc: 'Calçada trincada', an: 'V14' },
  ]},
  { id: 'cR-dren', nome: 'Drenagem e tampas', tipos: 'R', itens: [
    { id: 'cR-bocas', o: 'Bocas de lobo e grelhas (quebras, obstrução)', c: 'Visual', nc: 'Boca de lobo danificada', an: 'V16' },
    { id: 'cR-tampas', o: 'Tampas de poços de visita e caixas (quebras, desnível com o pavimento)', c: 'Visual + régua', nc: 'Tampa de poço de visita desnivelada', an: 'V15' },
  ]},
  { id: 'cR-mob', nome: 'Sinalização, mobiliário e interferências', tipos: 'R', itens: [
    { id: 'cR-sinal', o: 'Sinalização horizontal e vertical, postes, abrigos, lixeiras', c: 'Visual', nc: 'Placa de sinalização danificada', an: 'V17' },
    { id: 'cR-arvores', o: 'Árvores e raízes (levantamento de calçada), redes aparentes', c: 'Visual', nc: 'Calçada levantada por raízes', an: 'V19' },
  ]},
  { id: 'cG-edif', nome: 'Geral da edificação', tipos: 'G', obj: 'edificacao', itens: [
    { id: 'cG-conserv', o: 'Estado geral de conservação (visão de conjunto)', c: 'Percurso por fora e por dentro', nc: 'Anomalia generalizada na edificação', an: 21 },
    { id: 'cG-medid', o: 'Medidores e entradas de água, energia e gás (danos, vazamentos)', c: 'Visual', nc: 'Vazamento junto ao cavalete de água', an: 7 },
  ]},
  { id: 'cG-via', nome: 'Geral do logradouro', tipos: 'G', obj: 'viario', itens: [
    { id: 'cG-via-cons', o: 'Estado geral de conservação do trecho (visão de conjunto)', c: 'Percurso a pé pelos dois lados', nc: 'Anomalia generalizada no pavimento', an: 'V19' },
    { id: 'cG-via-dren', o: 'Escoamento superficial e pontos de alagamento aparentes', c: 'Visual; perguntar aos moradores', nc: 'Ponto de empoçamento na via', an: 'V13' },
  ]},
];

export const TIPOS_AMB_CAUTELAR = {
  edificacao: { I: 'Interno (sala, quarto, cozinha, banheiro)', X: 'Externo (fachada, muro, calçada, quintal)', T: 'Cobertura (telhado, laje, ático)' },
  viario: { R: 'Trecho de rua (pista, guias, calçadas, drenagem)' },
};
export const AMBIENTES_CAUTELAR = {
  edificacao: [
    { nome: 'Fachada frontal', sigla: 'FACH.', tipo: 'X' }, { nome: 'Fachadas laterais e de fundos', sigla: 'FACH. L', tipo: 'X' },
    { nome: 'Muro, portão e calçada', sigla: 'MURO', tipo: 'X' }, { nome: 'Garagem', sigla: 'GAR.', tipo: 'I' },
    { nome: 'Sala', sigla: 'SALA', tipo: 'I' }, { nome: 'Cozinha', sigla: 'COZ.', tipo: 'I' },
    { nome: 'Dormitório 1', sigla: 'DORM. 1', tipo: 'I' }, { nome: 'Dormitório 2', sigla: 'DORM. 2', tipo: 'I' }, { nome: 'Dormitório 3', sigla: 'DORM. 3', tipo: 'I' },
    { nome: 'Banheiro', sigla: 'WC', tipo: 'I' }, { nome: 'Área de serviço', sigla: 'A.S.', tipo: 'I' },
    { nome: 'Quintal', sigla: 'QUINT.', tipo: 'X' }, { nome: 'Cobertura / telhado', sigla: 'COB.', tipo: 'T' },
  ],
  viario: [
    { nome: 'Trecho 1', sigla: 'T1', tipo: 'R' }, { nome: 'Trecho 2', sigla: 'T2', tipo: 'R' }, { nome: 'Trecho 3', sigla: 'T3', tipo: 'R' },
    { nome: 'Cruzamento', sigla: 'CRUZ.', tipo: 'R' },
  ],
};
export const ROTULOS_CAUTELAR = { C: 'Sem anomalia', NC: 'Com anomalia', IN: 'Inexistente', NA: 'Não verificado' };
export const CONSERVACAO = ['Novo', 'Bom', 'Regular', 'Ruim', 'Precário'];   // via pública; a edificação usa as nove classes de cautelar.js
