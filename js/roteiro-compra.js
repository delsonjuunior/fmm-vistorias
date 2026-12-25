// Vistoria para compra de imóvel usado: roteiro por cômodo, documentos, histórico, mudanças pretendidas e tamanho do serviço.
// Base: ABNT NBR 13752:2024 (vistoria e análise comparativa de conformidade); os patamares de prioridade são os da ABNT NBR 16747. Textos próprios.
import { SISTEMAS } from './catalogo.js';

// Tipos de local (letras minúsculas, para não se confundirem com as dos outros laudos)
export const LOCAIS_COMPRA = {
  q: 'Sala, quarto, circulação, escritório ou loja', b: 'Banheiro ou lavabo', c: 'Cozinha ou área de serviço', v: 'Varanda ou sacada', e: 'Escada interna', g: 'Garagem ou vaga',
  t: 'Cobertura (telhado, laje, terraço)', f: 'Fachada ou parede externa', x: 'Quintal, muros e calçada', r: 'Caixa d\'água', k: 'Quadro elétrico e medidores', l: 'Piscina e lazer', a: 'Áreas comuns do condomínio',
};
const A = (nome, sigla, tipo) => ({ nome, sigla, tipo });
const DORM = [A('Dormitório 1', 'DORM. 1', 'q'), A('Dormitório 2', 'DORM. 2', 'q'), A('Dormitório 3', 'DORM. 3', 'q'), A('Suíte', 'SUÍTE', 'q')];
const MORADIA = [A('Sala de estar e jantar', 'SALA', 'q'), A('Cozinha', 'COZ.', 'c'), A('Área de serviço', 'A.S.', 'c'), ...DORM, A('Banheiro social', 'WC 1', 'b'), A('Banheiro da suíte', 'WC 2', 'b'), A('Lavabo', 'LAV.', 'b'), A('Circulação', 'CIRC.', 'q'), A('Escritório', 'ESCR.', 'q')];
const QUADRO = A('Quadro elétrico e medidores', 'ENERGIA', 'k'), COND = A('Áreas comuns do condomínio', 'COND.', 'a');
const CASA = [...MORADIA, A('Varanda', 'VAR.', 'v'), A('Escada', 'ESC.', 'e'), A('Garagem', 'GAR.', 'g'), A('Edícula', 'EDÍC.', 'q'), A('Telhado e calhas', 'COB.', 't'), A('Fachadas', 'FACH.', 'f'), A('Quintal e muros', 'EXT.', 'x'), A('Caixa d\'água', 'CX.', 'r'), QUADRO, A('Piscina e churrasqueira', 'LAZER', 'l')];
export const AMBIENTES_COMPRA = {
  apartamento: [...MORADIA, A('Varanda', 'VAR.', 'v'), A('Escada', 'ESC.', 'e'), QUADRO, A('Vaga de garagem', 'VAGA', 'g'), A('Depósito', 'DEP.', 'q'), A('Terraço da cobertura', 'TERR.', 't'), COND],
  casa: CASA, casacond: [...CASA, COND],
  comercial: [A('Salão principal', 'SALÃO', 'q'), A('Sala 1', 'SALA 1', 'q'), A('Sala 2', 'SALA 2', 'q'), A('Mezanino', 'MEZ.', 'q'), A('Escada', 'ESC.', 'e'), A('Copa', 'COPA', 'c'), A('Sanitário 1', 'WC 1', 'b'), A('Sanitário 2', 'WC 2', 'b'), A('Depósito', 'DEP.', 'q'), QUADRO, A('Fachada', 'FACH.', 'f'), A('Cobertura', 'COB.', 't'), A('Vaga de garagem', 'VAGA', 'g'), COND],
  galpao: [A('Área de produção ou depósito', 'ÁREA', 'q'), A('Escritório', 'ESCR.', 'q'), A('Mezanino', 'MEZ.', 'q'), A('Escada', 'ESC.', 'e'), A('Copa', 'COPA', 'c'), A('Sanitários e vestiários', 'WC', 'b'), A('Docas e garagem', 'DOCAS', 'g'), A('Cobertura', 'COB.', 't'), A('Fachadas', 'FACH.', 'f'), A('Pátio, muros e calçada', 'EXT.', 'x'), A('Caixa d\'água', 'CX.', 'r'), QUADRO],
  edificio: [A('Cobertura', 'COB.', 't'), A('Fachadas', 'FACH.', 'f'), A('Escada', 'ESC.', 'e'), A('Halls e portaria', 'HALL', 'q'), A('Áreas comuns do prédio', 'COMUM', 'a'), A('Unidade 1', 'UNID. 1', 'q'), A('Unidade 2', 'UNID. 2', 'q'), A('Garagem', 'GAR.', 'g'), A('Caixas d\'água', 'CX.', 'r'), QUADRO, A('Área externa e muros', 'EXT.', 'x'), A('Piscina e lazer', 'LAZER', 'l')],
};
// modelos para marcar vários locais de uma vez
export const BASE_COMPRA = { ap: ['Sala de estar e jantar', 'Cozinha', 'Área de serviço', 'Banheiro social', 'Varanda', 'Quadro elétrico e medidores', 'Vaga de garagem', 'Áreas comuns do condomínio'], casa: ['Sala de estar e jantar', 'Cozinha', 'Área de serviço', 'Banheiro social', 'Garagem', 'Telhado e calhas', 'Fachadas', 'Quintal e muros', 'Caixa d\'água', 'Quadro elétrico e medidores'] };

// Itens: [id, tipos de local, o que verificar, como fica quando está em ordem, manifestações mais comuns, extras]
const it = (id, tipos, o, c, mf, x = {}) => ({ id: `cp-${id}`, tipos, o, c, nc: '', mf, ...x });
const grupo = (sis, itens, nome) => ({ id: `cp-${sis}`, nome: nome || SISTEMAS[sis], sis, tipos: 'qbcvegtfxrklaG', itens });
export const GRUPOS_COMPRA = [
  grupo('est', [
    it('est1', 'tgr', 'Pilares, vigas e lajes aparentes', 'Sem fissura, concreto solto ou ferro aparente', ['est-armadura', 'est-fis-arm', 'est-fis-flex', 'est-fis-cis', 'est-pilar', 'est-ninho', 'est-impacto']),
    it('est2', 'qc', 'Paredes retiradas, vãos abertos e furos na estrutura', 'Disposição original, ou alteração com projeto e responsável técnico', ['ved-parede-ret', 'est-furo', 'ges-reforma']),
    it('est3', 'fv', 'Sacada, marquise e outras partes em balanço', 'Sem fissura junto à parede, água parada ou ferro aparente', ['est-marquise', 'est-armadura']),
    it('est4', 'q', 'Piso que balança, laje curvada ou peso fora do comum', 'Sem deformação visível nem carga extra, como banheira, aquário ou depósito', ['est-flecha', 'est-carga']),
    it('est5', 'G', 'Sinais de recalque no conjunto do imóvel', 'Sem fissuras inclinadas que se repetem, piso que cedeu ou várias portas emperradas', ['est-recalque']),
    it('est6', 'a', 'Garagem e subsolo do prédio', 'Sem gotejamento, ferro aparente ou poças', ['est-armadura', 'est-lixiv', 'imp-laje', 'imp-cortina', 'esg-drenagem']),
  ]),
  grupo('ved', [
    it('ved1', 'qbce', 'Fissuras e reboco solto em paredes e tetos', 'Sem fissuras visíveis nem som cavo', ['ved-canto', 'ved-topo', 'ved-encontro', 'ved-vertical', 'ved-mapa', 'ved-reboco', 'est-recalque']),
    it('ved2', 'qbcveg', 'Manchas, mofo e umidade', 'Paredes e tetos secos, também atrás dos móveis, no rodapé e em volta das janelas', ['umi-mancha', 'ved-ascendente', 'ved-condensa', 'ved-eflor', 'imp-molhada']),
    it('ved3', 'qbc', 'Pintura ou reparo recente em ponto isolado', 'Sem trecho retocado, ou com a causa e a data informadas', ['ved-remendo', 'umi-mancha']),
    it('ved4', 'bc', 'Revestimento das paredes', 'Peças firmes, sem som cavo, trinca ou falta', ['rev-azulejo', 'ved-reboco']),
  ]),
  grupo('fac', [
    it('fac1', 'f', 'Revestimento externo (reboco, cerâmica ou pedra)', 'Sem fissuras, som cavo ou partes caídas', ['fac-reboco', 'fac-ceramica', 'fac-pedra', 'fac-fissura', 'fac-rejunte']),
    it('fac2', 'f', 'Pintura e manchas externas', 'Película inteira, sem bolhas, manchas escorridas ou vegetação', ['fac-pintura', 'fac-manchas', 'fac-veg']),
    it('fac3', 'f', 'Peitoris, pingadeiras e juntas', 'A água cai longe da parede e as juntas estão preenchidas', ['fac-pingadeira', 'fac-junta']),
    it('fac4', 'f', 'Suportes, grades e aparelhos presos à parede', 'Firmes e sem ferrugem', ['fac-fixacao', 'cli-suporte', 'cli-dreno']),
    it('fac5', 'a', 'Fachada do prédio, vista do chão', 'Sem partes caídas, fissuras ou tela de proteção antiga', ['fac-ceramica', 'fac-reboco', 'fac-fissura', 'est-marquise']),
  ]),
  grupo('esq', [
    it('esq1', 'qbcv', 'Janelas e portas de correr', 'Correm sem esforço, trancam e não têm marca de água', ['esq-infiltra', 'esq-funciona']),
    it('esq2', 'qbcg', 'Portas: abrir, fechar e trancar', 'Não arrastam no piso, com batente firme e sem cupim', ['esq-porta', 'est-madeira', 'est-recalque']),
    it('esq3', 'qbvl', 'Vidros e box', 'Inteiros, firmes e de segurança onde a norma pede', ['esq-vidro', 'esq-vidro-seg']),
    it('esq4', 'vt', 'Guarda-corpo', 'Firme, com altura e vãos dentro da referência', ['esq-gc-solto', 'esq-gc-altura'], { medida: 'm', mlabel: 'Altura medida' }),
    it('esq5', 'xg', 'Portões e grades', 'Abrem, trancam e não têm ferrugem', ['esq-corrosao', 'esq-porta']),
    it('esq6', 'v', 'Envidraçamento ou fechamento da varanda', 'Autorizado pelo condomínio, firme e com vidro de segurança', ['ges-reforma', 'esq-vidro-seg', 'esq-vidro']),
  ]),
  grupo('imp', [
    it('imp1', 'bc', 'Box, ralos e rejuntes', 'Rejunte inteiro, ralo firme e piso que leva a água até ele', ['rev-rejunte', 'imp-ralo', 'imp-molhada']),
    it('imp2', 'bcv', 'Teto de baixo e parede do outro lado', 'Sem mancha no andar de baixo nem no cômodo vizinho', ['imp-molhada', 'umi-mancha', 'est-lixiv']),
    it('imp3', 't', 'Laje: impermeabilização e proteção', 'Inteira, sem bolha, emenda aberta ou remendo', ['imp-exposta', 'imp-protecao', 'imp-laje', 'imp-rodape']),
    it('imp4', 'tv', 'Caimento, ralos e poças', 'A água escoa e o ralo está limpo', ['imp-empoca', 'imp-ralo']),
    it('imp5', 'v', 'Soleira e encontro do piso com a sala', 'Sem marca de água para dentro', ['imp-rodape', 'esq-infiltra']),
    it('imp6', 'g', 'Paredes em contato com a terra e teto sob área aberta', 'Secos, sem gotejamento nem sais', ['imp-cortina', 'imp-laje', 'imp-jardim', 'est-lixiv', 'ved-ascendente']),
    it('imp7', 'a', 'Cobertura do prédio', 'Impermeabilização inteira, sem queixa de infiltração no último andar', ['imp-exposta', 'imp-laje', 'cob-telha']),
  ]),
  grupo('cob', [
    it('cob1', 't', 'Telhas e fixação', 'Inteiras, alinhadas e presas', ['cob-telha', 'cob-fixa', 'cob-metal']),
    it('cob2', 't', 'Telha de fibrocimento antiga', 'Não há, ou há documento que comprove a ausência de amianto', ['cob-amianto']),
    it('cob3', 't', 'Calhas, rufos e condutores', 'Limpos, presos, sem furo e com saída livre', ['cob-calha', 'cob-rufo']),
    it('cob4', 't', 'Estrutura do telhado, vista por baixo ou pelo forro', 'Alinhada, seca e sem cupim', ['cob-estrutura', 'est-madeira', 'est-metal']),
  ]),
  grupo('rev', [
    it('rev1', 'qbcvgl', 'Piso', 'Firme e plano, sem peça solta, estufada ou manchada', ['rev-oco', 'rev-madeira', 'rev-tropeco', 'rev-concreto']),
    it('rev2', 'qbcv', 'Forro e teto', 'Planos, firmes e sem mancha', ['rev-forro', 'umi-mancha']),
    it('rev3', 'xl', 'Piso escorregadio quando molhado', 'Superfície com atrito', ['rev-liso']),
    it('rev4', 'e', 'Degraus', 'Inteiros, iguais entre si e com atrito', ['rev-tropeco', 'rev-liso']),
  ]),
  grupo('hid', [
    it('hid1', 'bc', 'Torneiras, chuveiro, descarga e registros', 'Funcionam, não pingam, e o registro corta a água', ['hid-ponto', 'hid-registro', 'hid-vazamento']),
    it('hid2', 'bc', 'Pressão e cor da água, com mais de um ponto aberto', 'A vazão não cai demais e a água sai limpa', ['hid-pressao', 'hid-corrosao'], { medida: 'kPa', mlabel: 'Pressão medida' }),
    it('hid3', 'bc', 'Aquecedor, chaminé e ventilação', 'Sem vazamento, com duto inteiro e aberturas livres', ['hid-quente', 'gas-chamine', 'gas-ventila']),
    it('hid4', 'r', 'Caixa d\'água, tampa, ladrão e boia', 'Sem vazamento, vedada, com tela no ladrão e boia que fecha', ['hid-reserv', 'hid-tampa']),
    it('hid5', 'r', 'Tubulação aparente e registros', 'Sem ferrugem, remendo ou vazamento', ['hid-corrosao', 'hid-vazamento', 'hid-registro']),
    it('hid6', 'r', 'Limpeza da caixa e bomba', 'Limpeza com data conhecida e bomba sem vazamento', ['hid-limpeza', 'hid-bomba']),
    it('hid7', 'k', 'Hidrômetro com tudo fechado', 'O ponteiro fica parado', ['hid-vazamento', 'hid-ponto']),
    it('hid8', 'a', 'Reservatórios e bombas do prédio', 'Limpeza em dia e bomba reserva funcionando', ['hid-reserv', 'hid-bomba', 'hid-limpeza']),
  ]),
  grupo('esg', [
    it('esg1', 'bc', 'Escoamento e cheiro, com mais de um ponto aberto', 'Ralos, pias e vaso escoam sem demora, sem borbulhar e sem mau cheiro', ['esg-lento', 'esg-odor']),
    it('esg2', 'x', 'Caixas de inspeção e de gordura', 'Inteiras, limpas e com tampa firme', ['esg-caixa', 'esg-odor']),
    it('esg3', 'xg', 'Água de chuva', 'Ralos e canaletas livres, com saída para a rua', ['esg-drenagem', 'esg-vazamento']),
    it('esg4', 'g', 'Tubulação aparente no teto', 'Sem vazamento, marca escorrida ou remendo', ['esg-vazamento', 'esg-suporte', 'hid-vazamento']),
  ]),
  grupo('gas', [
    it('gas1', 'c', 'Ponto de gás, registro e mangueira', 'Sem cheiro, com registro ao alcance e mangueira na validade', ['gas-vazamento', 'gas-tubo', 'gas-doc']),
    it('gas2', 'x', 'Abrigo de botijões', 'Fora da casa, ventilado e longe de ralos', ['gas-central']),
  ]),
  grupo('ele', [
    it('ele1', 'k', 'Quadro de disjuntores', 'Fechado, identificado, seco e com espaço para novos circuitos', ['ele-quadro', 'ele-umidade', 'ele-antiga']),
    it('ele2', 'k', 'Disjuntores, cabos e aquecimento', 'Disjuntor compatível com o cabo e nada aquecido', ['ele-aquece', 'ele-disjuntor']),
    it('ele3', 'k', 'DR, DPS e aterramento', 'Presentes, e o DR desarma no teste', ['ele-dr', 'ele-dps', 'ele-aterra']),
    it('ele4', 'qbcvegxl', 'Tomadas, luzes e interruptores', 'Funcionam, com fio terra e em número suficiente para o uso', ['ele-ponto', 'ele-fio', 'ele-aterra']),
    it('ele5', 'qbc', 'Aparelhos potentes (chuveiro, forno, ar-condicionado)', 'Cada um em circuito próprio', ['ele-carga', 'ele-disjuntor', 'ele-dr']),
    it('ele6', 'k', 'Idade e estado da fiação', 'Cabos flexíveis, sem emenda improvisada, com data de troca conhecida', ['ele-antiga', 'ele-fio']),
    it('ele7', 'g', 'Recarga de carro elétrico', 'Não há, ou tem circuito próprio e proteção', ['ele-ve']),
  ]),
  grupo('inc', [
    it('inc1', 'a', 'Segurança contra incêndio do prédio', 'Extintores no prazo, saídas livres e portas corta-fogo que fecham', ['inc-extintor', 'inc-hidrante', 'inc-ilum', 'inc-rota', 'inc-pcf', 'inc-avcb']),
  ]),
  grupo('elv', [
    it('elv1', 'a', 'Elevadores', 'Param nivelados, com contrato e inspeção anual em dia', ['elv-falha', 'elv-doc']),
  ]),
  grupo('cli', [
    it('cli1', 'qv', 'Ar-condicionado: suporte e dreno', 'Aparelho firme e dreno ligado a um ponto de coleta', ['cli-suporte', 'cli-dreno']),
    it('cli2', 'vl', 'Churrasqueira, coifa e duto', 'Limpos e com saída para fora', ['cli-gordura']),
  ]),
  grupo('aut', [
    it('aut1', 'gx', 'Portão automático e interfone', 'Funcionam, e o portão para ao encontrar obstáculo', ['aut-portao', 'aut-sistema']),
  ]),
  grupo('ace', [
    it('ace1', 'e', 'Corrimão e guarda-corpo da escada', 'Firmes, contínuos e com altura de referência', ['esq-gc-solto', 'esq-gc-altura', 'ace-corrimao'], { medida: 'm', mlabel: 'Altura medida' }),
    it('ace2', 'a', 'Caminho da rua até a unidade', 'Com rampa ou elevador onde há degrau', ['ace-rota', 'ace-desnivel', 'ace-rampa']),
  ]),
  grupo('laz', [
    it('laz1', 'l', 'Piscina: nível da água e revestimento', 'Sem perda de água fora do normal nem peça solta', ['laz-vaza', 'laz-revest']),
    it('laz2', 'l', 'Piscina: ralo de fundo, barreira e parte elétrica', 'Ralo com tampa antiaprisionamento, acesso fechado e DR', ['laz-ralo', 'laz-barreira', 'laz-eletrica']),
  ]),
  grupo('ext', [
    it('ext1', 'x', 'Muros de divisa', 'No prumo e sem fissuras', ['ext-muro'], { medida: 'mm', mlabel: 'Desaprumo medido' }),
    it('ext2', 'x', 'Muro de arrimo, barranco e terreno vizinho', 'Sem inclinação, com drenagem funcionando', ['ext-arrimo', 'ext-talude']),
    it('ext3', 'x', 'Calçada e piso externo', 'Sem afundamento, trinca ou ressalto', ['ext-piso', 'rev-tropeco']),
    it('ext4', 'x', 'Árvores e raízes', 'Sem galho seco, inclinação ou raiz que levanta piso ou tubo', ['ext-arvore', 'ext-raiz']),
  ]),
  grupo('hig', [
    it('hig1', 'qctg', 'Cupim e outras pragas', 'Sem pó de madeira, asas, trilhas ou fezes em batentes, armários e forros', ['hig-pragas', 'est-madeira']),
  ]),
  grupo('ges', [
    it('ges1', 'G', 'Área e cômodos em relação à planta e à matrícula', 'O local confere com os documentos', ['ges-area']),
    it('ges2', 'G', 'Ampliações e reformas', 'Não há, ou têm projeto, responsável técnico e regularização', ['ges-reforma', 'ges-area', 'ved-parede-ret']),
    it('ges3', 'G', 'Rua e entorno', 'Sem marca de alagamento, encosta instável ou obra que afete o imóvel', ['ext-talude', 'esg-drenagem']),
    it('ges4', 'G', 'Aparelhos que ficam com o imóvel', 'Ligam e funcionam no teste', ['hid-quente', 'cli-suporte', 'aut-portao']),
    it('ges5', 'g', 'Vaga: tamanho, acesso e identificação', 'Cabe o carro e confere com o documento', ['ges-area'], { medida: 'm', mlabel: 'Largura medida' }),
    it('ges6', 'a', 'Conservação e obras do prédio', 'Áreas cuidadas, com registro de manutenção', ['ges-plano', 'ges-doc']),
  ]),
];
// o que mais importa em cada local aparece primeiro
const PRIMEIRO = { q: ['ved', 'rev', 'esq'], b: ['imp', 'hid', 'esg'], c: ['imp', 'hid', 'esg', 'gas'], v: ['imp', 'esq'], e: ['ace', 'rev'], g: ['est', 'imp', 'ges'], t: ['cob', 'imp'], f: ['fac'], x: ['ext', 'esg'], r: ['hid'], k: ['ele'], l: ['laz'], a: ['ges', 'fac'], G: ['ges'] };
export function gruposCompra(tipo) {
  const gs = GRUPOS_COMPRA.map(g => ({ ...g, itens: g.itens.filter(i => i.tipos.includes(tipo)) })).filter(g => g.itens.length), p = PRIMEIRO[tipo] || [], k = g => { const i = p.indexOf(g.sis); return i < 0 ? 99 : i; };
  return gs.map((g, i) => [g, i]).sort((a, b) => k(a[0]) - k(b[0]) || a[1] - b[1]).map(([g]) => g);
}
export const ROTULOS_COMPRA = { C: 'Sem problema aparente', NC: 'Com ocorrência', IN: 'Não existe', NA: 'Não verificado' };
export const MOTIVOS_COMPRA = ['Coberto por móveis ou objetos', 'Local fechado ou ocupado', 'Sem água, energia ou gás para testar', 'Sem acesso seguro', 'Exige abrir ou ensaiar', 'Não autorizado pelo vendedor', 'Outro'];
// como completar a verificação do que ficou de fora, por sistema
export const COMO_VER = {
  est: 'projeto estrutural ou avaliação de engenheiro estrutural', ved: 'nova visita, com a parede livre', fac: 'inspeção com acesso por corda, plataforma ou drone', esq: 'novo teste, com o local livre', imp: 'teste com água e medição de umidade',
  cob: 'acesso seguro ao telhado ou drone', rev: 'nova visita, com o piso ou o forro livre', hid: 'teste do hidrômetro e de pressão da tubulação', esg: 'inspeção com câmera na tubulação', gas: 'teste de estanqueidade por empresa habilitada',
  ele: 'abertura do quadro e medições por profissional habilitado', spd: 'laudo do para-raios', inc: 'documentos e testes do condomínio', elv: 'contrato e relatório de inspeção anual', cli: 'teste com o aparelho ligado', ger: 'teste de partida', aut: 'teste com o equipamento ligado',
  ace: 'nova visita', laz: 'teste com a piscina cheia e a bomba ligada', ext: 'nova visita, com o local limpo', hig: 'avaliação de empresa de controle de pragas', ges: 'documento do vendedor, da prefeitura, do cartório ou do condomínio',
};

// ---------- prioridade para quem compra (os patamares são os da NBR 16747) ----------
export const QUANDO = {
  1: ['Antes de ocupar', 'Envolve segurança ou saúde, pode parar um sistema ou encarece depressa. O ideal é resolver antes da mudança.'],
  2: ['No primeiro ano', 'Prejudica parte do uso, sem risco imediato. Cabe programar para o primeiro ano.'],
  3: ['Pode ser programado', 'Não reduz a vida útil do imóvel ou tem efeito só na aparência. Pode entrar em uma reforma futura.'],
};
export const PORTES = {
  pont: ['Reparo pontual', 'conserto em um ponto definido, sem mexer no resto do sistema'],
  parc: ['Reforma de uma parte', 'serviço em um cômodo ou trecho inteiro, com quebra, secagem ou troca de acabamento'],
  sist: ['Troca do sistema', 'o sistema todo precisa ser refeito ou substituído'],
  inv: ['Investigar antes', 'o tamanho do serviço só fica conhecido depois do ensaio ou da avaliação indicada'],
  doc: ['Regularização', 'documento, projeto ou licença, sem obra'],
};
// situação de cada sistema, do pior para o melhor
export const SIT_SIS = { sist: 'Troca ou refazimento', parc: 'Reforma de uma parte', pont: 'Reparo pontual', inv: 'Investigar antes', doc: 'Regularizar', reg: 'Com ocorrência', ok: 'Sem problema aparente', nao: 'Não verificado' };

// ---------- negócio e histórico ----------
export const FASES = [['visita', 'Ainda visitando'], ['proposta', 'Proposta em andamento'], ['sinal', 'Sinal pago'], ['financ', 'Financiamento em análise'], ['assinado', 'Contrato assinado']];
export const OCUPACAO = [['vazio', 'Vazio'], ['mobiliado', 'Mobiliado'], ['ocupado', 'Com moradores']];
// [chave, pergunta da tela, exemplo, nome curto que sai no documento]
export const HISTORICO = [
  ['tempo', 'Tempo de posse e uso', 'ex.: desde 2012; alugado nos últimos 3 anos', 'Posse e uso'],
  ['reformas', 'Reformas feitas, com a data e quem executou', 'ex.: banheiros em 2019, com empreiteiro, sem projeto', 'Reformas'],
  ['agua', 'Infiltrações, vazamentos e entupimentos, também os já reparados', 'ex.: vazamento no banheiro social, reparado em 2022', 'Infiltrações, vazamentos e entupimentos'],
  ['instal', 'Troca de fiação, de quadro ou de tubulação', '', 'Troca de fiação ou de tubulação'],
  ['pragas', 'Cupim ou outra praga, com a data do tratamento', '', 'Cupim e outras pragas'],
  ['vizinhos', 'Reclamações de vizinhos e obras ao lado', 'ex.: mancha no teto do apartamento de baixo em 2023', 'Vizinhos e obras ao lado'],
];
export const HIST_COND = [
  ['cobras', 'Obras previstas ou em andamento no condomínio', 'ex.: recuperação da fachada aprovada para 2027', 'Obras no condomínio'],
  ['ctaxa', 'Taxa extra aprovada ou em discussão', '', 'Taxa extra'],
  ['cinsp', 'Última inspeção predial e serviços que faltam', '', 'Inspeção predial'],
  ['cfalhas', 'Falta de água, alagamento ou elevador parado', '', 'Falhas no dia a dia'],
];
export const AREAS = [['mat', 'Na matrícula'], ['iptu', 'No IPTU'], ['proj', 'Na planta'], ['med', 'Medida na vistoria']];

// Documentos pedidos: q é o que muda no laudo quando o documento não vem; cond só vale para unidade em condomínio
export const DOCS_COMPRA = [
  { k: 'matricula', t: 'Matrícula atualizada do imóvel', g: 'fs', frase: 'a matrícula atualizada do imóvel', obs: 'Área averbada e alterações registradas', q: 'a área averbada e as alterações registradas não puderam ser conferidas' },
  { k: 'iptu', t: 'Carnê do IPTU', g: 'ms', frase: 'o carnê do IPTU', obs: 'Área lançada pela prefeitura', q: 'a área lançada pela prefeitura não pôde ser comparada' },
  { k: 'planta', t: 'Planta aprovada ou da unidade', g: 'fs', frase: 'a planta do imóvel', obs: 'Base para comparar cômodos e paredes', q: 'não é possível afirmar quais paredes e cômodos são originais' },
  { k: 'habite', t: 'Habite-se (auto de conclusão)', g: 'ms', frase: 'o Habite-se', obs: 'Idade e regularidade da construção', q: 'a idade e a regularidade da construção ficam sem comprovação' },
  { k: 'projetos', t: 'Projetos de estrutura e instalações', g: 'mp', frase: 'os projetos de estrutura e instalações', obs: 'Paredes estruturais e caminho dos tubos', q: 'as paredes estruturais e o caminho das tubulações ficam por confirmar' },
  { k: 'manual', t: 'Manual do proprietário (NBR 14037)', g: 'ms', frase: 'o manual do proprietário', obs: 'Prazos de garantia e cuidados de uso', q: 'os prazos de garantia e os cuidados de uso ficam sem referência' },
  { k: 'reformas', t: 'Documentos das reformas (projeto, ART ou RRT, notas)', g: 'mp', frase: 'os documentos das reformas', obs: 'Quem respondeu pela obra e o que foi feito', q: 'não se sabe quem respondeu pelas reformas nem o que ficou coberto' },
  { k: 'laudos', t: 'Laudos anteriores', g: 'mp', frase: 'os laudos anteriores', obs: 'Evolução dos danos', q: 'não há registro técnico anterior para comparar' },
  { k: 'convencao', t: 'Convenção e regimento do condomínio', g: 'fs', frase: 'a convenção do condomínio', cond: true, obs: 'Regras de reforma, fachada e vaga', q: 'as regras de reforma, de fachada e de vaga não foram conferidas' },
  { k: 'atas', t: 'Atas das últimas assembleias', g: 'fp', frase: 'as atas das últimas assembleias', cond: true, obs: 'Obras aprovadas e taxas extras', q: 'pode haver obra ou taxa extra aprovada que não foi informada' },
  { k: 'inspecao', t: 'Inspeção predial ou laudos do condomínio', g: 'fs', frase: 'a inspeção predial do condomínio', cond: true, obs: 'Estado dos sistemas do prédio', q: 'o estado dos sistemas do prédio se limita ao que foi visto na vistoria' },
  { k: 'avcb', t: 'AVCB ou CLCB do prédio', g: 'ms', frase: 'o AVCB do prédio', cond: true, obs: 'Licença do Corpo de Bombeiros', q: 'a licença do Corpo de Bombeiros não foi comprovada' },
];
export const emCond = v => ['apartamento', 'casacond', 'comercial'].includes(v.imovel?.tipo);

// ---------- mudanças que o comprador quer fazer ----------
export const VIAVEL = { sim: 'Viável', cond: 'Viável com condições', nao: 'Não recomendada', dep: 'Depende de verificação' };
export const MUDANCAS = [
  ['Retirar ou abrir parede', 'dep', 'Depende do sistema construtivo: em alvenaria estrutural, a parede sustenta o prédio. Exige projeto, ART ou RRT e, em condomínio, o plano da reforma (ABNT NBR 16280).'],
  ['Mudar banheiro, cozinha ou lavanderia de lugar', 'dep', 'Depende da posição das prumadas, do caimento do esgoto e da altura do piso. Exige nova impermeabilização e, em condomínio, o plano da reforma (ABNT NBR 16280).'],
  ['Trocar o piso', 'cond', 'Viável com a base firme e seca. Conferir a altura das portas, o peso sobre a laje, o ruído para o andar de baixo e, em área molhada, a impermeabilização.'],
  ['Fechar a varanda', 'cond', 'Exige autorização do condomínio, o padrão da fachada e a verificação do peso sobre a sacada.'],
  ['Instalar ar-condicionado', 'cond', 'Exige circuito próprio, dreno ligado a um ponto de coleta e local permitido para a condensadora.'],
  ['Aumentar a carga elétrica', 'dep', 'Depende do padrão de entrada, dos cabos e da capacidade do prédio. Exige cálculo de profissional habilitado e, se for o caso, pedido à concessionária.'],
  ['Trocar as janelas', 'cond', 'Em condomínio, o modelo segue o padrão da fachada. Conferir a vedação do contorno e o vidro de segurança.'],
  ['Instalar banheira ou piscina', 'dep', 'Depende da carga que a laje suporta, do esgoto e da impermeabilização. Exige verificação de engenheiro estrutural.'],
  ['Ampliar a construção', 'dep', 'Depende da fundação e da estrutura existentes, dos recuos e do que a prefeitura permite no terreno. Exige projeto, ART ou RRT e aprovação.'],
  ['Instalar recarga de carro elétrico', 'dep', 'Depende de circuito próprio com proteção, da capacidade do prédio e das regras do condomínio.'],
];
// divergências comuns entre o local e os documentos
export const DIVERGENCIAS = ['Cômodo que não aparece na planta', 'Parede retirada ou mudada de lugar', 'Área construída maior que a da matrícula', 'Cobertura de garagem ou de quintal sem registro', 'Vaga diferente da que consta no documento', 'Uso diferente do aprovado'];

export const compraVazia = () => ({ doc: 'laudo', fase: '', preoc: '', ano: '', ocup: '', inf: '', anam: {}, areas: { mat: '', iptu: '', proj: '', med: '' }, conf: [], mud: [], nver: [], passos: '', conc: '' });
