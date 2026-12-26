// Inspeção predial: roteiro por local e por sistema, documentos, avaliação da manutenção e do uso, prioridades e prazos.
// Base: ABNT NBR 16747, ABNT NBR 5674, ABNT NBR 14037 e Norma de Inspeção Predial do IBAPE Nacional (2025). Textos próprios.
import { SISTEMAS } from './catalogo.js';
import { lerNum } from './numero.js';

// Tipos de local (letras minúsculas, para não se confundirem com as dos outros laudos)
export const LOCAIS_INSP = {
  t: 'Cobertura (telhado, laje, terraço técnico)', f: 'Fachada', i: 'Ambiente interno (hall, salão, corredor, sala)', e: 'Escada ou rota de fuga', s: 'Garagem ou subsolo',
  x: 'Área externa, muros e acessos', l: 'Piscina e lazer', r: 'Reservatório e bombas', k: 'Energia (quadros e medidores)', g: 'Gás (central, medidores, tubulação)',
  m: 'Elevador', d: 'Gerador', j: 'Depósito de lixo', u: 'Interior de unidade ou de casa',
};
const A = (nome, sigla, tipo) => ({ nome, sigla, tipo });
const PREDIO = [A('Cobertura', 'COB.', 't'), A('Reservatório superior e barrilete', 'RES. SUP.', 'r'), A('Elevadores e casa de máquinas', 'ELEV.', 'm'), A('Fachada frontal', 'FACH. F', 'f'), A('Fachada posterior', 'FACH. P', 'f'), A('Fachada lateral direita', 'FACH. D', 'f'), A('Fachada lateral esquerda', 'FACH. E', 'f'),
  A('Escada', 'ESC.', 'e'), A('Halls dos andares', 'HALL', 'i'), A('Unidade privativa', 'UNID.', 'u'), A('Térreo e portaria', 'TÉRREO', 'i'), A('Salão de festas', 'SALÃO', 'i'), A('Academia', 'ACAD.', 'i'), A('Garagem', 'GAR.', 's'), A('Reservatório inferior e bombas', 'RES. INF.', 'r'),
  A('Quadros e medidores', 'ENERGIA', 'k'), A('Central de gás e medidores', 'GÁS', 'g'), A('Gerador', 'GERADOR', 'd'), A('Área externa, muros e calçada', 'EXT.', 'x'), A('Piscina e lazer', 'LAZER', 'l'), A('Depósito de lixo', 'LIXO', 'j')];
const CASA = [A('Telhado e calhas', 'COB.', 't'), A('Fachadas', 'FACH.', 'f'), A('Muros, calçada e quintal', 'EXT.', 'x'), A('Sala', 'SALA', 'u'), A('Cozinha', 'COZ.', 'u'), A('Dormitórios', 'DORM.', 'u'), A('Banheiros', 'WC', 'u'), A('Área de serviço', 'A.S.', 'u'), A('Garagem', 'GAR.', 's'), A('Reservatório', 'RES.', 'r'), A('Quadro elétrico e medidor', 'ENERGIA', 'k'), A('Piscina e lazer', 'LAZER', 'l')];
export const AMBIENTES_INSP = {
  edificio: PREDIO, comercial: PREDIO.filter(a => !['l', 'u'].includes(a.tipo) && !/festas|Academia/.test(a.nome)).concat([A('Salas e lojas', 'SALAS', 'i'), A('Sanitários', 'WC', 'i')]),
  casa: CASA, casacond: CASA, apartamento: CASA.filter(a => a.tipo === 'u').concat([A('Varanda', 'VAR.', 'u'), A('Quadro elétrico', 'ENERGIA', 'k')]),
  galpao: [A('Cobertura', 'COB.', 't'), A('Fachadas', 'FACH.', 'f'), A('Área de produção ou depósito', 'ÁREA', 'i'), A('Escritório', 'ESCR.', 'i'), A('Sanitários e vestiários', 'WC', 'i'), A('Docas e garagem', 'DOCAS', 's'), A('Quadros e medidores', 'ENERGIA', 'k'), A('Reservatório e bombas', 'RES.', 'r'), A('Pátio, muros e calçada', 'EXT.', 'x'), A('Depósito de lixo', 'LIXO', 'j')],
};

// Itens: [id, tipos de local, o que verificar, como fica quando está em ordem, manifestações mais comuns, extras]
const it = (id, tipos, o, c, mf, x = {}) => ({ id: `ip-${id}`, tipos, o, c, nc: '', mf, ...x });
const grupo = (sis, itens, nome) => ({ id: `ip-${sis}`, nome: nome || SISTEMAS[sis], sis, tipos: 'tfiesxlrkgmdjuG', itens });
export const GRUPOS_INSPECAO = [
  grupo('est', [
    it('est1', 'tiesrkgmdj', 'Pilares, vigas e lajes', 'Sem fissura, concreto solto ou armadura aparente', ['est-armadura', 'est-fis-arm', 'est-fis-flex', 'est-fis-cis', 'est-pilar', 'est-ninho', 'est-mapa', 'est-furo']),
    it('est2', 'tisxu', 'Deformação e cargas', 'Sem deformação visível e sem peso concentrado fora do previsto', ['est-flecha', 'est-carga']),
    it('est3', 'fixs', 'Junta de dilatação', 'Junta livre, com vedação elástica e sem passagem de água', ['est-junta']),
    it('est4', 'tixl', 'Estrutura metálica ou de madeira', 'Peças firmes, sem corrosão, apodrecimento ou insetos', ['est-metal', 'est-madeira']),
    it('est5', 'fx', 'Marquises e sacadas em balanço', 'Sem fissura junto à parede, sem água parada e sem armadura aparente', ['est-marquise', 'est-armadura']),
    it('est6', 'isxu', 'Sinais de recalque', 'Sem fissuras inclinadas repetidas, piso que cedeu ou porta emperrada', ['est-recalque']),
    it('est7', 's', 'Danos por impacto de veículos', 'Pilares, vigas e paredes sem quebra por batida', ['est-impacto']),
  ]),
  grupo('ved', [
    it('ved1', 'iesrkgmdju', 'Fissuras nas paredes', 'Sem fissuras visíveis', ['ved-canto', 'ved-topo', 'ved-encontro', 'ved-vertical', 'ved-mapa', 'est-recalque']),
    it('ved2', 'iesrkgmdju', 'Umidade e mofo em paredes e tetos', 'Sem mancha, bolha, mofo ou pó branco', ['umi-mancha', 'ved-ascendente', 'ved-condensa', 'ved-eflor', 'imp-molhada', 'est-lixiv']),
    it('ved3', 'iesrkgmdju', 'Reboco e revestimento de parede', 'Revestimento firme, sem som cavo', ['ved-reboco', 'rev-azulejo']),
    it('ved4', 'iu', 'Alterações e reformas', 'Sem parede retirada ou furo em estrutura, ou com responsável técnico comprovado', ['ved-parede-ret', 'est-furo', 'ges-reforma']),
  ]),
  grupo('fac', [
    it('fac1', 'f', 'Cerâmica, pastilha ou pedra', 'Peças firmes, sem falta, abaulamento ou som cavo na área alcançada', ['fac-ceramica', 'fac-pedra', 'fac-rejunte']),
    it('fac2', 'f', 'Reboco e fissuras', 'Sem fissuras, som cavo ou trechos caídos', ['fac-reboco', 'fac-fissura', 'est-armadura']),
    it('fac3', 'f', 'Juntas e selantes', 'Selante elástico, contínuo e preso às duas bordas', ['fac-junta']),
    it('fac4', 'f', 'Pintura, textura e limpeza', 'Película íntegra, sem bolhas, manchas ou vegetação', ['fac-pintura', 'fac-manchas', 'fac-veg']),
    it('fac5', 'f', 'Peitoris e pingadeiras', 'Peças firmes, com caimento e pingadeira', ['fac-pingadeira']),
    it('fac6', 'f', 'Elementos presos à fachada', 'Suportes, grades e letreiros firmes e sem corrosão', ['fac-fixacao', 'cli-suporte', 'cli-dreno']),
  ]),
  grupo('esq', [
    it('esq1', 'fiu', 'Janelas e portas externas', 'Abrem, fecham e vedam', ['esq-infiltra', 'esq-funciona']),
    it('esq2', 'fiul', 'Vidros', 'Íntegros, firmes e de segurança onde a norma pede', ['esq-vidro', 'esq-vidro-seg']),
    it('esq3', 'tfeixlu', 'Guarda-corpos', 'Firmes, sem corrosão, com altura e vãos dentro da referência', ['esq-gc-solto', 'esq-gc-altura'], { medida: 'm', mlabel: 'Altura medida' }),
    it('esq4', 'iesxkgrdju', 'Portas, grades e portões', 'Funcionam, trancam e não têm corrosão', ['esq-porta', 'esq-corrosao']),
  ]),
  grupo('imp', [
    it('imp1', 't', 'Camada impermeável e proteção', 'Íntegra, sem bolhas, furos ou emendas abertas', ['imp-exposta', 'imp-protecao', 'imp-laje']),
    it('imp2', 'txl', 'Caimento, ralos e poças', 'Água escoa, com ralos limpos e vedados', ['imp-empoca', 'imp-ralo']),
    it('imp3', 't', 'Rodapés, tubos e bases de equipamentos', 'Arremates altos, presos e protegidos', ['imp-rodape', 'imp-ralo']),
    it('imp4', 'sirkgmdj', 'Teto sob área descoberta, jardim ou piscina', 'Sem mancha, gotejamento ou depósito branco', ['est-lixiv', 'imp-laje', 'imp-jardim', 'umi-mancha']),
    it('imp5', 'sm', 'Paredes em contato com o solo', 'Secas, sem sais ou filetes de água', ['imp-cortina', 'ved-ascendente']),
    it('imp6', 'iu', 'Áreas molhadas (banheiro, cozinha, serviço)', 'Rejunte e ralos íntegros, sem umidade do outro lado', ['imp-molhada', 'rev-rejunte', 'imp-ralo']),
    it('imp7', 'xl', 'Jardineiras e jardins sobre laje', 'Drenam e não passam água para baixo', ['imp-jardim']),
  ]),
  grupo('cob', [
    it('cob1', 't', 'Telhas e fixação', 'Inteiras, alinhadas e bem fixadas', ['cob-telha', 'cob-fixa', 'cob-metal', 'cob-amianto']),
    it('cob2', 't', 'Calhas e condutores', 'Limpos, sem furos e com caimento', ['cob-calha']),
    it('cob3', 't', 'Rufos e encontros com paredes', 'Presos e vedados', ['cob-rufo']),
    it('cob4', 't', 'Estrutura do telhado', 'Alinhada, firme, sem cupim ou corrosão', ['cob-estrutura', 'est-madeira', 'est-metal']),
    it('cob5', 't', 'Acesso e trabalho em altura', 'Escada segura, proteção de borda e pontos de ancoragem identificados', ['cob-acesso']),
  ]),
  grupo('rev', [
    it('rev1', 'iesxljurm', 'Pisos', 'Firmes, sem peças soltas, buracos ou ressaltos', ['rev-oco', 'rev-tropeco', 'rev-concreto', 'ext-piso']),
    it('rev2', 'iexls', 'Piso escorregadio', 'Superfície com atrito, também molhada', ['rev-liso']),
    it('rev3', 'iu', 'Forros e tetos', 'Planos, firmes e sem mancha', ['rev-forro', 'umi-mancha']),
    it('rev4', 'iesu', 'Pintura', 'Sem bolhas, manchas ou descascamento', ['rev-pintura']),
  ]),
  grupo('hid', [
    it('hid1', 'r', 'Reservatório: paredes, fundo e revestimento interno', 'Sem fissura, vazamento ou revestimento solto', ['hid-reserv', 'est-armadura']),
    it('hid2', 'r', 'Reservatório: tampa, ventilação e extravasor', 'Tampa vedada com trava e telas inteiras', ['hid-tampa']),
    it('hid3', 'r', 'Limpeza e qualidade da água', 'Comprovantes dentro do prazo', ['hid-limpeza']),
    it('hid4', 'r', 'Bombas e painel', 'Bomba principal e reserva funcionam no automático, sem vazamento', ['hid-bomba']),
    it('hid5', 'tisrug', 'Tubulações, conexões e registros de água', 'Sem vazamento, corrosão ou registro travado', ['hid-vazamento', 'hid-corrosao', 'hid-registro']),
    it('hid6', 'u', 'Pressão nos pontos de uso', 'Vazão adequada; até 400 kPa parada e pelo menos 10 kPa em uso', ['hid-pressao'], { medida: 'kPa', mlabel: 'Pressão medida' }),
    it('hid7', 'tu', 'Água quente e aquecedores', 'Com válvula de segurança, isolamento e sem vazamento', ['hid-quente', 'gas-chamine']),
  ]),
  grupo('esg', [
    it('esg1', 'siurj', 'Tubulações de esgoto e de água de chuva', 'Sem vazamento, bem apoiadas e protegidas', ['esg-vazamento', 'esg-suporte']),
    it('esg2', 'sxjliu', 'Ralos, canaletas e drenagem', 'Escoam e não têm mau cheiro', ['esg-drenagem', 'esg-odor']),
    it('esg3', 'sx', 'Caixas de inspeção e de gordura', 'Íntegras, limpas e com tampa firme', ['esg-caixa']),
    it('esg4', 's', 'Poço e bombas de drenagem', 'Bomba parte com a boia, com reserva', ['esg-bomba']),
  ]),
  grupo('gas', [
    it('gas1', 'gu', 'Cheiro de gás e teste da rede', 'Sem cheiro e com teste de estanqueidade em dia', ['gas-vazamento', 'gas-doc']),
    it('gas2', 'gs', 'Tubulação, registros e identificação', 'Pintada, identificada, sem corrosão e protegida', ['gas-tubo']),
    it('gas3', 'gu', 'Ventilação permanente', 'Aberturas livres, uma alta e uma baixa', ['gas-ventila', 'gas-central']),
    it('gas4', 'g', 'Central ou abrigo', 'Ventilado, sinalizado e sem materiais guardados', ['gas-central']),
    it('gas5', 'u', 'Aquecedor e chaminé', 'Duto preso, inteiro e com saída para fora', ['gas-chamine', 'gas-ventila']),
  ]),
  grupo('ele', [
    it('ele1', 'kisuremdl', 'Quadros elétricos', 'Fechados, identificados, com tampa interna e sem umidade', ['ele-quadro', 'ele-umidade', 'ele-antiga']),
    it('ele2', 'k', 'Disjuntores, cabos e aquecimento', 'Proteção compatível com o cabo e sem ponto quente', ['ele-aquece', 'ele-disjuntor']),
    it('ele3', 'kul', 'DR, DPS e aterramento', 'Presentes e funcionando no teste', ['ele-dr', 'ele-aterra', 'ele-dps']),
    it('ele4', 'isexktrgmdjlu', 'Fiação, emendas e eletrodutos', 'Sem fio exposto, emenda improvisada ou caixa aberta', ['ele-fio', 'ele-antiga']),
    it('ele5', 'isexlujr', 'Luminárias, tomadas e interruptores', 'Inteiros e funcionando', ['ele-ponto']),
    it('ele6', 's', 'Recarga de veículos elétricos', 'Circuito próprio, com proteção e projeto', ['ele-ve']),
  ]),
  grupo('spd', [
    it('spd1', 't', 'Captores, cabos e conexões', 'Contínuos, presos e sem corrosão; estruturas metálicas ligadas', ['spd-captor', 'spd-equip', 'spd-radio']),
    it('spd2', 'fxs', 'Descidas e conexão de teste', 'Inteiras, protegidas na parte baixa e com ponto de medição', ['spd-descida']),
    it('spd3', 'G', 'Existência e inspeção do para-raios', 'Com análise de risco e inspeção dentro do prazo', ['spd-inexist', 'spd-doc']),
  ]),
  grupo('inc', [
    it('inc1', 'iesgkmdlrj', 'Extintores', 'No prazo, com pressão, sinalizados e livres', ['inc-extintor']),
    it('inc2', 'ies', 'Hidrantes e mangueiras', 'Abrigo completo e mangueira com ensaio em dia', ['inc-hidrante']),
    it('inc3', 'ies', 'Iluminação de emergência', 'Acende no teste', ['inc-ilum']),
    it('inc4', 'ies', 'Sinalização de emergência', 'Visível em toda a rota', ['inc-sinal']),
    it('inc5', 'e', 'Portas corta-fogo', 'Fecham e travam sozinhas', ['inc-pcf']),
    it('inc6', 'ies', 'Rota de fuga', 'Livre até a rua, com porta que abre sem chave', ['inc-rota']),
    it('inc7', 'iG', 'Alarme e detecção', 'Central ligada, sem falha e testada', ['inc-alarme']),
    it('inc8', 'r', 'Bomba de incêndio', 'No automático e com teste registrado', ['inc-bomba']),
    it('inc9', 'is', 'Chuveiros automáticos', 'Sem pintura, corrosão ou obstrução', ['inc-chuveiro']),
    it('inc10', 'x', 'Registro de recalque na calçada', 'Caixa limpa e completa', ['inc-recalque']),
    it('inc11', 'e', 'Ventilação ou pressurização da escada', 'Aberturas livres ou ventilador testado', ['inc-pressur']),
    it('inc12', 'iek', 'Vedação entre andares (shafts e passagens)', 'Passagens fechadas com sistema corta-fogo', ['inc-vedacao']),
  ]),
  grupo('elv', [
    it('elv1', 'm', 'Cabine, portas e nivelamento', 'Para nivelada, a porta reabre e o interfone funciona', ['elv-falha'], { medida: 'mm', mlabel: 'Desnível na parada' }),
    it('elv2', 'm', 'Poço', 'Seco, limpo e sem objetos', ['elv-poco']),
    it('elv3', 'm', 'Casa de máquinas', 'Trancada, ventilada e sem materiais guardados', ['elv-cm']),
    it('elv4', 'm', 'Contrato e inspeção anual', 'Vigentes', ['elv-doc']),
  ]),
  grupo('cli', [
    it('cli1', 'tfu', 'Condensadoras e suportes', 'Firmes e sem corrosão', ['cli-suporte']),
    it('cli2', 'fiu', 'Drenos de ar-condicionado', 'Ligados a ponto de coleta', ['cli-dreno']),
    it('cli3', 'situ', 'Ventilação e exaustão mecânica', 'Funcionando, com grelhas livres', ['cli-exaustao']),
    it('cli4', 'il', 'Churrasqueira, coifa e duto', 'Limpos e com saída adequada', ['cli-gordura']),
  ]),
  grupo('ger', [
    it('ger1', 'd', 'Partida, bateria e painel', 'Parte no automático e tem teste registrado', ['ger-falha']),
    it('ger2', 'd', 'Combustível, fumaça e ventilação', 'Sem vazamento, com contenção e saída da fumaça', ['ger-sala']),
  ]),
  grupo('aut', [
    it('aut1', 'sx', 'Portões automáticos', 'Param e voltam ao encontrar obstáculo; cabos íntegros', ['aut-portao']),
    it('aut2', 'iG', 'Interfone, câmeras e controle de acesso', 'Funcionando', ['aut-sistema']),
  ]),
  grupo('ace', [
    it('ace1', 'ixls', 'Rampas e desníveis', 'Inclinação adequada e desníveis sinalizados', ['ace-rampa', 'ace-desnivel'], { medida: '%', mlabel: 'Inclinação medida' }),
    it('ace2', 'eix', 'Corrimãos', 'Dos dois lados, contínuos e firmes', ['ace-corrimao']),
    it('ace3', 'xisl', 'Rota, vagas e sanitário acessíveis', 'Rota contínua, com sinalização tátil', ['ace-rota', 'ace-tatil']),
  ]),
  grupo('laz', [
    it('laz1', 'l', 'Piscina: ralo de fundo e botão de emergência', 'Tampa antiaprisionamento e botão que para a bomba', ['laz-ralo']),
    it('laz2', 'l', 'Piscina: barreira, avisos e salvamento', 'Acesso fechado, profundidade indicada e boia no local', ['laz-barreira']),
    it('laz3', 'l', 'Piscina: iluminação e casa de máquinas', 'Baixa tensão, DR e quadro fechado', ['laz-eletrica', 'ele-dr']),
    it('laz4', 'l', 'Piscina: nível da água e revestimento', 'Sem perda fora do normal e sem peças soltas', ['laz-vaza', 'laz-revest']),
    it('laz5', 'l', 'Playground', 'Brinquedos firmes, sobre piso que amortece', ['laz-play']),
    it('laz6', 'li', 'Quadra, academia e equipamentos', 'Fixos, sem folga ou cabo gasto', ['laz-quadra']),
  ]),
  grupo('ext', [
    it('ext1', 'x', 'Muros de divisa', 'No prumo e sem fissuras', ['ext-muro'], { medida: 'mm', mlabel: 'Desaprumo medido' }),
    it('ext2', 'x', 'Muros de arrimo e taludes', 'Sem inclinação, com drenagem funcionando', ['ext-arrimo', 'ext-talude']),
    it('ext3', 'x', 'Calçadas e pavimentos', 'Sem afundamento, trinca ou peça solta', ['ext-piso', 'rev-tropeco']),
    it('ext4', 'x', 'Árvores e raízes', 'Sem galho seco, inclinação ou raiz que danifica', ['ext-arvore', 'ext-raiz']),
  ]),
  grupo('hig', [
    it('hig1', 'j', 'Condições do depósito de lixo', 'Lavável, ventilado, com ralo e água', ['hig-lixo']),
    it('hig2', 'jsitx', 'Sinais de pragas', 'Sem insetos, roedores ou pombos', ['hig-pragas']),
  ]),
  grupo('ges', [
    it('ges1', 'G', 'Uso da edificação', 'Compatível com o projeto e com as licenças', ['ges-uso', 'est-carga']),
    it('ges2', 'G', 'Controle das reformas', 'Obras com plano e responsável técnico arquivados', ['ges-reforma', 'ved-parede-ret']),
    it('ges3', 'G', 'Programa de manutenção e registros', 'Plano em uso, com comprovantes', ['ges-plano']),
    it('ges4', 'G', 'Licenças e documentos obrigatórios', 'Completos e dentro da validade', ['inc-avcb', 'ges-doc', 'cli-pmoc', 'gas-doc', 'elv-doc', 'hid-limpeza']),
  ]),
];
// o sistema principal do local aparece primeiro
const PRIMEIRO = { t: ['cob', 'imp'], f: ['fac'], i: ['ved'], e: ['inc'], s: ['est', 'imp'], x: ['ext', 'esg'], l: ['laz'], r: ['hid'], k: ['ele'], g: ['gas'], m: ['elv'], d: ['ger'], j: ['hig'], u: ['ved', 'imp'], G: ['ges'] };
export function gruposInspecao(tipo) {
  const gs = GRUPOS_INSPECAO.map(g => ({ ...g, itens: g.itens.filter(i => i.tipos.includes(tipo)) })).filter(g => g.itens.length), p = PRIMEIRO[tipo] || [], k = g => { const i = p.indexOf(g.sis); return i < 0 ? 99 : i; };
  return gs.map((g, i) => [g, i]).sort((a, b) => k(a[0]) - k(b[0]) || a[1] - b[1]).map(([g]) => g);
}
export const ROTULOS_INSP = { C: 'Sem anomalia', NC: 'Com anomalia', IN: 'Inexistente', NA: 'Não inspecionado' };
export const MOTIVOS_INSP = ['Sem acesso', 'Acesso sem segurança', 'Local fechado ou ocupado', 'Equipamento desligado', 'Exige ensaio ou especialista', 'Fora do escopo contratado', 'Outro'];

// ---------- origem, prioridade, GUT e prazo ----------
export const ORIGENS = {
  end: ['Anomalia construtiva (endógena)', 'Nasceu no projeto, no material ou na execução da própria edificação.'],
  exo: ['Anomalia exógena', 'Foi causada por terceiros ou por fator de fora da edificação, como obra vizinha, impacto ou evento da natureza.'],
  fun: ['Anomalia funcional', 'O material ou o sistema envelheceu e chegou ao fim da vida útil, mesmo com uso e manutenção normais.'],
  fman: ['Falha de manutenção', 'A manutenção prevista não foi feita, foi feita fora do prazo ou de forma inadequada.'],
  fuso: ['Falha de uso', 'O uso foi diferente do previsto: sobrecarga, alteração sem projeto, limpeza inadequada.'],
  fope: ['Falha de operação', 'O sistema foi operado de forma incorreta ou deixado fora do modo normal.'],
  inv: ['Não classificável sem aprofundamento', 'A vistoria visual não permite definir a origem. A classificação depende da investigação recomendada.'],
};
export const CRITERIOS = [
  { k: 'p1-seg', p: 1, t: 'Pode afetar a saúde ou a segurança das pessoas' },
  { k: 'p1-par', p: 1, t: 'Pode parar o funcionamento de um sistema' },
  { k: 'p1-dur', p: 1, t: 'Reduz a vida útil ou a durabilidade' },
  { k: 'p1-cus', p: 1, t: 'O custo da recuperação aumenta muito com a espera' },
  { k: 'p1-amb', p: 1, t: 'Traz risco ao meio ambiente' },
  { k: 'p2-par', p: 2, t: 'Prejudica parte do funcionamento, sem impedir o uso nem afetar a saúde ou a segurança' },
  { k: 'p3-pla', p: 3, t: 'Pode ser planejada, sem prejuízo à vida útil nem à durabilidade' },
  { k: 'p3-est', p: 3, t: 'Prejuízo estético pequeno, com pouco efeito no valor do imóvel' },
];
export const criterio = k => CRITERIOS.find(c => c.k === k);
export const patamar = n => criterio(n.tec?.pc)?.p || 0;
export const PATAMARES = {
  1: 'Compromete a saúde ou a segurança, o funcionamento com possível paralisação, a vida útil ou o custo de recuperação, ou traz risco ao meio ambiente.',
  2: 'Prejudica parte do funcionamento, sem impedir a operação dos sistemas e sem afetar a saúde nem a segurança.',
  3: 'Pode ser planejada: não compromete a vida útil nem a durabilidade, ou tem efeito apenas estético.',
};
export const GUT = [
  ['g', 'Gravidade', ['Sem dano relevante', 'Dano leve', 'Dano moderado', 'Dano grave', 'Dano muito grave ou risco à vida']],
  ['u', 'Urgência', ['Pode esperar', 'Agir no próximo ano', 'Agir em poucos meses', 'Agir em poucas semanas', 'Agir agora']],
  ['t', 'Tendência', ['Não deve piorar', 'Piora em anos', 'Piora em meses', 'Piora em semanas', 'Piora em dias']],
];
export const PRAZOS = [[0, 'Imediato'], [30, 'Até 30 dias'], [90, 'Até 90 dias'], [180, 'Até 6 meses'], [365, 'Até 1 ano'], [730, 'Até 2 anos']];
export const textoPrazo = d => (PRAZOS.find(p => p[0] === Number(d)) || [])[1] || (d ? `Até ${d} dias` : '');
export const TETO = { 1: 90, 2: 365, 3: 730 };   // o prazo nunca passa do teto do patamar
export const produtoGUT = g => (g && g.length === 3 && g.every(x => x >= 1) ? g[0] * g[1] * g[2] : 0);
// Prazo para começar o serviço. A nota de urgência define o prazo e a prioridade define o limite.
// Na prioridade 1, GUT de 64 ou mais (três notas 4) também pede ação imediata.
export function prazoSugerido(p, gut) {
  const x = produtoGUT(gut), u = gut?.[1]; if (!p || !x) return '';
  if (p === 1) return u === 5 || x >= 64 ? 0 : u === 4 ? 30 : 90;
  if (p === 2) return u >= 4 ? 30 : u === 3 ? 180 : 365;
  return u >= 3 ? 365 : 730;
}

// ---------- documentos ----------
export const GRUPOS_DOC = { adm: 'Administrativos e legais', tec: 'Projetos e manuais', man: 'Manutenção, laudos e licenças periódicas' };
// per: periodicidade em meses, quando há referência; pt: observação sobre o prazo; mf: manifestação usada na ficha quando o documento falta; val: tem validade
export const DOCS_INSP = [
  { k: 'habite', t: 'Habite-se (auto de conclusão)', g: 'adm', mf: 'ges-doc', q: 'sem ele, a idade e a regularidade da edificação precisam ser confirmadas na prefeitura' },
  { k: 'convencao', t: 'Convenção e regimento interno', g: 'adm', mf: 'ges-doc', q: 'define quem responde por cada parte da edificação' },
  { k: 'atas', t: 'Atas com decisões sobre obras e manutenção', g: 'adm', mf: 'ges-doc', q: 'mostram o que foi aprovado e quando' },
  { k: 'seguro', t: 'Apólice de seguro contra incêndio', g: 'adm', per: 12, val: true, mf: 'ges-doc', q: 'o seguro da edificação em condomínio é obrigatório (Código Civil, art. 1.346)' },
  { k: 'avcb', t: 'AVCB ou CLCB (Corpo de Bombeiros)', g: 'adm', val: true, pt: 'validade indicada no documento', mf: 'inc-avcb', grave: true, q: 'sem a licença, não há comprovação dos sistemas de segurança contra incêndio' },
  { k: 'alvara', t: 'Licença de funcionamento (uso não residencial)', g: 'adm', val: true, pt: 'conforme o município', mf: 'ges-doc', q: 'exigida para atividades comerciais e de serviço' },
  { k: 'notif', t: 'Notificações, autos ou termos de ajuste', g: 'adm', mf: 'ges-doc', q: 'indicam exigências de órgãos públicos ainda em aberto' },
  { k: 'reformas', t: 'Documentos das reformas (plano, ART ou RRT)', g: 'adm', mf: 'ges-reforma', grave: true, q: 'sem eles, não se sabe se as reformas atingiram a estrutura ou as instalações' },
  { k: 'recarga', t: 'Comunicação e ART dos pontos de recarga de veículo elétrico', g: 'adm', mf: 'ele-ve', q: 'em São Paulo, a Lei Estadual 18.403/2026 pede aviso ao condomínio e profissional habilitado antes da instalação' },
  { k: 'laudos', t: 'Laudos e inspeções anteriores', g: 'adm', mf: 'ges-doc', q: 'permitem comparar a evolução das anomalias' },
  { k: 'manual', t: 'Manual de uso, operação e manutenção', g: 'tec', mf: 'ges-plano', q: 'traz os prazos e os cuidados de cada sistema (ABNT NBR 14037)' },
  { k: 'arq', t: 'Projeto arquitetônico aprovado', g: 'tec', mf: 'ges-doc', q: 'permite conferir ampliações e mudanças de uso' },
  { k: 'estr', t: 'Projeto estrutural e de fundações', g: 'tec', mf: 'ges-doc', q: 'sem ele, a verificação de cargas exige levantamento no local' },
  { k: 'inst', t: 'Projetos hidráulico, elétrico e de gás', g: 'tec', mf: 'ges-doc', q: 'orientam reparos e evitam furos em tubulações' },
  { k: 'pinc', t: 'Projeto de segurança contra incêndio', g: 'tec', mf: 'ges-doc', q: 'define a quantidade e a posição dos equipamentos' },
  { k: 'equip', t: 'Manuais e garantias dos equipamentos', g: 'tec', mf: 'ges-doc', q: 'definem a manutenção exigida pelo fabricante' },
  { k: 'plano', t: 'Programa de manutenção', g: 'man', per: 12, pt: 'revisão anual', mf: 'ges-plano', q: 'é a base da gestão da manutenção (ABNT NBR 5674)' },
  { k: 'registros', t: 'Registros dos serviços de manutenção', g: 'man', mf: 'ges-plano', q: 'sem registro, o serviço feito não pode ser comprovado' },
  { k: 'elev', t: 'Contrato de manutenção dos elevadores', g: 'man', val: true, pt: 'validade do contrato', mf: 'elv-doc', grave: true, q: 'a manutenção mensal é o que mantém os dispositivos de segurança' },
  { k: 'ria', t: 'Relatório de inspeção anual dos elevadores (RIA)', g: 'man', per: 12, val: true, mf: 'elv-doc', grave: true, q: 'comprova a condição de segurança do equipamento' },
  { k: 'spda', t: 'Laudo de inspeção do para-raios (SPDA)', g: 'man', per: 12, val: true, pt: 'anual no litoral e em serviços essenciais; até 3 anos nos demais (ABNT NBR 5419-3)', mf: 'spd-doc', grave: true, q: 'sem inspeção, não se sabe se a proteção funciona' },
  { k: 'eletr', t: 'Laudo das instalações elétricas', g: 'man', val: true, pt: 'conforme a legislação local', mf: 'ges-doc', grave: true, q: 'aponta sobrecarga e falta de proteção' },
  { k: 'gas', t: 'Teste de estanqueidade da rede de gás', g: 'man', val: true, pt: 'validade indicada no laudo', mf: 'gas-doc', grave: true, q: 'sem o teste, um vazamento pequeno passa despercebido' },
  { k: 'extint', t: 'Recarga dos extintores e ensaio das mangueiras', g: 'man', per: 12, val: true, mf: 'inc-extintor', grave: true, q: 'equipamento vencido pode falhar no primeiro combate' },
  { k: 'incman', t: 'Manutenção de alarme, bomba de incêndio e iluminação de emergência', g: 'man', per: 12, val: true, mf: 'inc-alarme', grave: true, q: 'os sistemas só funcionam na emergência se forem testados' },
  { k: 'brigada', t: 'Atestado de brigada de incêndio', g: 'man', per: 12, val: true, mf: 'ges-doc', q: 'mostra que há pessoas treinadas' },
  { k: 'limpres', t: 'Certificado de limpeza dos reservatórios', g: 'man', per: 6, val: true, pt: 'orientação da Vigilância Sanitária de SP (Comunicado CVS 006/2011)', mf: 'hid-limpeza', grave: true, q: 'a falta da limpeza traz risco à saúde' },
  { k: 'potab', t: 'Análise da qualidade da água', g: 'man', per: 6, val: true, mf: 'hid-limpeza', grave: true, q: 'confirma se a água está própria para consumo' },
  { k: 'bombas', t: 'Contrato ou registro de manutenção das bombas', g: 'man', per: 12, val: true, mf: 'ges-plano', q: 'evita falta de água e alagamento' },
  { k: 'gerador', t: 'Contrato de manutenção do gerador', g: 'man', per: 12, val: true, mf: 'ger-falha', q: 'gerador sem teste costuma falhar na hora do uso' },
  { k: 'pmoc', t: 'PMOC do ar-condicionado de uso coletivo', g: 'man', val: true, pt: 'plano permanente, com registros', mf: 'cli-pmoc', q: 'exigido pela Lei 13.589/2018' },
  { k: 'pragas', t: 'Certificado de controle de pragas', g: 'man', per: 6, val: true, mf: 'ges-doc', q: 'comprova a desinsetização e a desratização' },
  { k: 'caixas', t: 'Limpeza de caixas de gordura, esgoto e poços', g: 'man', per: 12, val: true, mf: 'ges-plano', q: 'evita entupimento e retorno de esgoto' },
  { k: 'fachada', t: 'Último serviço ou inspeção da fachada', g: 'man', mf: 'ges-plano', q: 'indica a idade da pintura, do rejunte e dos selantes' },
  { k: 'imper', t: 'Última impermeabilização (data e garantia)', g: 'man', mf: 'ges-plano', q: 'indica a vida útil que resta' },
  { k: 'ancor', t: 'Laudo dos pontos de ancoragem', g: 'man', per: 12, val: true, pt: 'NR 35, Anexo II', mf: 'cob-acesso', grave: true, q: 'a NR 35 pede inspeção da ancoragem ao menos a cada 12 meses; sem ela, os pontos não devem ser usados' },
  { k: 'portoes', t: 'Contrato de manutenção dos portões', g: 'man', val: true, pt: 'validade do contrato', mf: 'ges-plano', q: 'portão sem manutenção causa acidentes' },
  { k: 'piscina', t: 'Controle da água da piscina', g: 'man', pt: 'registro frequente', mf: 'ges-plano', q: 'a água fora do padrão afeta a saúde e o revestimento' },
  { k: 'sst', t: 'PGR e PCMSO dos funcionários', g: 'man', val: true, pt: 'conforme a NR 1 e a NR 7', mf: 'ges-doc', q: 'exigidos quando há empregados' },
];
export const STATUS_DOC = { r: 'Recebido', n: 'Não apresentado', x: 'Não existe', a: 'Não se aplica' };
// situação do documento na data da vistoria
export function situacaoDoc(d, r, data) {
  if (!r?.s) return { t: 'Sem resposta', c: '' };
  if (r.s === 'r') { const venc = r.val && data && r.val < data; return venc ? { t: 'Vencido', c: 'al' } : { t: r.val ? 'Recebido, na validade' : 'Recebido', c: 'ok' }; }
  return { t: STATUS_DOC[r.s], c: r.s === 'a' ? '' : 'al' };
}

// ---------- manutenção e uso ----------
export const MANUT = [
  { k: 'sis', g: 'Programa de manutenção', t: 'O programa abrange todos os sistemas que a edificação possui', c: 'a abrangência do programa' },
  { k: 'fab', g: 'Programa de manutenção', t: 'As atividades seguem as orientações dos fabricantes e fornecedores', c: 'o cumprimento das orientações dos fabricantes' },
  { k: 'exe', g: 'Programa de manutenção', t: 'Os serviços são feitos na periodicidade prevista e ficam registrados', c: 'a periodicidade e o registro dos serviços' },
  { k: 'atu', g: 'Programa de manutenção', t: 'O programa está atualizado', c: 'a atualização do programa' },
  { k: 'ace', g: 'Condições para a manutenção', t: 'Há acesso aos sistemas e equipamentos para fazer a manutenção', c: 'o acesso aos sistemas e equipamentos' },
  { k: 'seg', g: 'Condições para a manutenção', t: 'O serviço pode ser feito com segurança para quem executa e para os usuários', c: 'a segurança na execução dos serviços' },
  { k: 'org', g: 'Gestão (ABNT NBR 5674)', t: 'Há um responsável definido pela gestão da manutenção', c: 'a definição de um responsável pela gestão' },
  { k: 'orc', g: 'Gestão (ABNT NBR 5674)', t: 'Há previsão de verba, com reserva para imprevistos', c: 'a previsão de verba' },
  { k: 'arq', g: 'Gestão (ABNT NBR 5674)', t: 'Os comprovantes estão guardados e organizados', c: 'a guarda dos comprovantes' },
  { k: 'emp', g: 'Gestão (ABNT NBR 5674)', t: 'Os serviços são feitos por empresa ou pessoa habilitada para cada atividade', c: 'a habilitação de quem executa' },
];
export const ROT_MANUT = { A: 'Atende', N: 'Não atende', X: 'Não se aplica' };
export const USO_IRREG = ['Sobrecarga em laje ou estrutura', 'Reforma sem responsável técnico', 'Mudança de uso sem verificação', 'Rota de fuga ocupada', 'Material perigoso guardado em local inadequado', 'Limpeza que danifica os sistemas', 'Sistemas fora do modo automático'];

// ---------- descrição da edificação ----------
export const USOS_ED = ['Residencial', 'Comercial', 'Misto', 'Institucional', 'Industrial ou logístico'];
export const EXPOSICAO = [['mar', 'Litoral (maresia)', 'III'], ['urb', 'Urbana', 'II'], ['ind', 'Industrial', 'III'], ['rur', 'Rural', 'I'], ['resp', 'Respingos de maré ou produto químico', 'IV']];
export const TIPOLOGIAS = [
  ['est', 'Estrutura', ['Concreto armado', 'Alvenaria estrutural', 'Pré-moldado', 'Metálica', 'Madeira']],
  ['ved', 'Paredes', ['Bloco cerâmico', 'Bloco de concreto', 'Tijolo maciço', 'Gesso acartonado']],
  ['fac', 'Fachada', ['Pintura', 'Textura', 'Cerâmica ou pastilha', 'Pedra', 'Vidro', 'Concreto aparente']],
  ['cob', 'Cobertura', ['Laje impermeabilizada', 'Telha cerâmica', 'Telha de fibrocimento', 'Telha metálica']],
  ['esq', 'Esquadrias', ['Alumínio', 'Aço', 'Madeira', 'PVC']],
  ['hid', 'Abastecimento de água', ['Reservatórios inferior e superior', 'Só reservatório superior', 'Direto da rua', 'Com bombas', 'Medição individual']],
  ['esg', 'Esgoto e água de chuva', ['Rede pública', 'Fossa', 'Poço de recalque']],
  ['gas', 'Gás', ['Gás natural', 'Central de GLP', 'Botijão individual', 'Não há']],
  ['ele', 'Energia', ['Medição individual', 'Medição única', 'Cabine primária', 'Gerador', 'Placas solares']],
  ['spd', 'Para-raios', ['Possui', 'Não possui', 'Não informado']],
  ['inc', 'Segurança contra incêndio', ['Extintores', 'Hidrantes', 'Alarme', 'Chuveiros automáticos', 'Escada protegida', 'Escada pressurizada']],
  ['elv', 'Elevadores', ['Com casa de máquinas', 'Sem casa de máquinas', 'Plataforma', 'Não há']],
];
export const ANAMNESE_INSP = [
  ['queixas', 'Reclamações dos usuários', 'infiltração, mau cheiro, queda de peças, falta de água'],
  ['reparos', 'Reparos e obras já feitos, com a data aproximada', 'pintura da fachada em 2021, impermeabilização da cobertura em 2019'],
  ['voltou', 'Problemas que foram reparados e voltaram', ''],
  ['acidentes', 'Acidentes ou situações de risco', 'queda de revestimento, choque, pessoa presa no elevador'],
  ['alteracoes', 'Ampliações e mudanças de uso', ''],
  ['vizinhos', 'Obras vizinhas ou alagamentos', ''],
  ['previstas', 'Obras previstas', ''],
];

// ---------- idade, leis municipais e próxima inspeção ----------
export const anoDe = s => { const m = String(s || '').match(/(19|20)\d{2}/); return m ? +m[0] : null; };
export function idadeEd(v) { const a = anoDe(v.inspecao?.ocup) || anoDe(v.inspecao?.habite), r = anoDe(v.vistoria?.data) || new Date().getFullYear(); return a ? Math.max(0, r - a) : null; }
// Leis da Baixada Santista conferidas em 23/12/2026; a mudança de 2023 na de Santos, em 26/12/2026. calc devolve o intervalo em meses, 0 quando a lei não alcança a edificação e null quando falta dado.
// d: { id: idade em anos, pav: pavimentos, tipo: andares-tipo, uso, area: m² }
// cad: pede cadastro do profissional. cert: conclui pela condição da edificação. rep: dias para os reparos. O que só a autovistoria usa (autovistoria.js): alt, a lei que mudou; gar: diz por quanto
// tempo a segurança e a estabilidade estão garantidas; doc: nome do documento na lei; nor: norma que ela cita; serv e sempre: o que cabe ao responsável legal, com serviço a fazer ou em qualquer caso
const porIdade = (id, ...faixas) => faixas.find(([ate]) => id <= ate)[1];
const LEIS = [
  { id: 'santos', re: /^santos/i, nome: 'Lei Complementar 441/2001 de Santos', alt: 'alterada pela Lei Complementar 1.226/2023', cad: true, gar: true, nor: ['ABNT NBR 10719'], usa: ['id', 'tipo'],
    serv: ['Protocolar na Prefeitura a comunicação dos serviços, com o cronograma dos prazos e a ART ou o RRT de quem vai executar. A lei permite que o responsável técnico faça isso.'],
    calc: d => (d.tipo <= 3 ? porIdade(d.id, [30, 120], [1e3, 60]) : d.tipo <= 9 ? porIdade(d.id, [30, 60], [60, 36], [1e3, 12]) : porIdade(d.id, [30, 60], [1e3, 12])),
    obs: 'O prazo depende da idade e do número de andares-tipo. O laudo cobre toda a edificação, incluídas as marquises, e diz por quanto tempo a segurança e a estabilidade estão garantidas. O profissional precisa de cadastro na Prefeitura.' },
  { id: 'saovicente', re: /^s[ãa]o vicente/i, nome: 'Lei 4.666/2025 de São Vicente', cert: true, cad: true, rep: 90, doc: 'Certificação de Inspeção Predial', usa: ['id', 'pav', 'area'],
    serv: ['Terminar os reparos em até 90 dias. A Prefeitura pode prorrogar esse prazo.'],
    calc: d => {
      if (d.id <= 10) return 0;
      const alta = () => porIdade(d.id, [30, 60], [60, 36], [1e3, 12]), baixa = () => porIdade(d.id, [30, 60], [1e3, 36]);
      if (['Residencial', 'Misto'].includes(d.uso)) return d.pav > 4 ? alta() : baixa();
      return d.pav >= 2 ? (d.area >= 500 ? alta() : 0) : d.area > 250 ? baixa() : 0;
    },
    obs: 'Vale a partir de 10 anos do Habite-se. O laudo conclui por condição normal, sujeita a reparos ou sem condições de uso. O profissional precisa de inscrição na Prefeitura, e os reparos têm prazo de 90 dias, que pode ser prorrogado.' },
  { id: 'guaruja', re: /^guaruj[áa]/i, nome: 'Lei 4.604/2019 de Guarujá', doc: 'Auto de Vistoria da Edificação (AVISE)', usa: ['id', 'area'],
    calc: d => (d.area > 750 ? porIdade(d.id, [30, 120], [1e3, 60]) : 0),
    obs: 'Vale para edificações com mais de 750 m²: a cada 10 anos até 30 anos de idade e a cada 5 anos depois disso. Confirme na Prefeitura se houve mudança.' },
  { id: 'praiagrande', re: /^praia grande/i, nome: 'Lei 1.674/2013 de Praia Grande', sempre: ['Manter em dia o cadastro eletrônico da manutenção e o AVCB.'], usa: [], calc: () => null,
    obs: 'Pede manutenção comprovada, AVCB em dia e cadastro eletrônico da manutenção. Não há prazo fixo entre inspeções; vale o do responsável técnico.' },
];
const NOME_DADO = { id: 'o ano da ocupação ou do Habite-se', pav: 'o número de pavimentos', tipo: 'o número de andares-tipo', area: 'a área construída' };
// prazo da lei para esta edificação: { lei, meses, falta: dados que faltam para calcular, fora: a lei não alcança }
export function prazoDaLei(v) {
  const lei = leiLocal(v.imovel?.cidade), E = v.inspecao || {}, n = x => lerNum(x, true);
  if (!lei) return null;
  const pav = n(E.nPav) ?? n(E.nTipo), d = { id: idadeEd(v), pav, tipo: n(E.nTipo) ?? pav, uso: E.uso || 'Residencial', area: n(v.imovel?.areaMemorial) };
  const resid = ['Residencial', 'Misto'].includes(d.uso), falta = lei.usa.filter(k => d[k] === null && !(k === 'area' && lei.cert && resid));   // em São Vicente, a área só conta para uso não residencial
  const m = falta.length ? null : lei.calc(d);
  return { lei, meses: m || null, falta: falta.map(k => NOME_DADO[k]), fora: m === 0 };
}
export const leiLocal = cidade => LEIS.find(l => l.re.test(String(cidade || '').trim())) || null;
export const CERTIFICACAO = ['Normal', 'Sujeita a reparos', 'Sem condições de uso'];
// Sugestão técnica quando a lei não define: critério da empresa, a confirmar pelo responsável técnico
export function proximaSugerida(v) {
  const id = idadeEd(v), pl = prazoDaLei(v), lei = pl?.lei || null, l = pl?.meses || null;
  const ab = v.ncs.filter(n => n.novaRev || n.rev?.s !== 'c');   // o que já foi resolvido na revistoria não encurta o prazo
  const p1 = ab.some(n => patamar(n) === 1), p2 = ab.some(n => patamar(n) === 2), mar = v.inspecao?.expo === 'mar', a = id ?? 25;
  // com lei, só o que foi constatado justifica prazo menor que o dela (norma do IBAPE, 2025); sem lei, contam também a idade e o litoral
  const achado = p1 ? 12 : p2 ? 24 : 0, t = l ? achado || l : p1 || a > 50 ? 12 : p2 || mar || a > 30 ? 24 : a > 20 ? 36 : 60;
  return { lei, pl, mesesLei: l, mesesTec: t, meses: l ? Math.min(l, t) : t, base: l && l <= t ? 'lei' : 'tec' };
}
export const textoMeses = m => { m = Number(m); return !m ? '' : m % 12 ? `${m} meses` : m === 12 ? '1 ano' : `${m / 12} anos`; };

// Autovistoria (autovistoria.js). s: 'sim' quando o laudo é para a Prefeitura; lei: só quando a pessoa escreve; not: houve notificação? num, rec (quando chegou), dias, conta ('u': úteis); cad: cadastro do
// profissional; gar: segurança e estabilidade garantidas? garM, por quantos meses; garTxt, ressalva; ass: assinatura de ciência do responsável legal
export const autoVazia = () => ({ s: '', lei: '', not: '', num: '', rec: '', dias: '', conta: '', cad: '', gar: '', garM: '', garTxt: '', ass: null });
export const ehAuto = v => v?.tipoLaudo === 'inspecao' && v.inspecao?.auto?.s === 'sim';
export const inspecaoVazia = () => ({ resp: { nome: '', cargo: '', doc: '' }, ocup: '', habite: '', uso: 'Residencial', nEd: '1', nPav: '', nTipo: '', nSub: '', nUn: '', area: '', vagas: '', nElev: '', expo: '', tip: {}, tipObs: '', anam: {}, docs: {}, manut: {}, usoEd: { s: '', obs: '' }, sisObs: {}, prox: { meses: '', just: '' }, cert: '', conc: '', auto: autoVazia() });

// ---------- sistemas inspecionados, inexistentes e não inspecionados, a partir das respostas do roteiro ----------
export function sistemasDoLaudo(v, grupos) {
  const out = {};
  for (const a of v.ambientes) for (const g of grupos(a, v)) for (const i of g.itens) {
    const r = a.itens[i.id]?.s, o = (out[g.sis] ??= { sis: g.sis, nome: SISTEMAS[g.sis], C: 0, NC: 0, IN: 0, NA: 0, vazio: 0, motivos: new Set(), locais: new Set() });
    if (r) o[r]++; else o.vazio++;
    if (r === 'NA') o.motivos.add(a.itens[i.id].motivo || 'Outro');
    if (r === 'C' || r === 'NC') o.locais.add(a.nome);
  }
  return Object.keys(SISTEMAS).filter(k => out[k]).map(k => { const o = out[k]; return { ...o, motivos: [...o.motivos], locais: [...o.locais], st: o.C + o.NC ? 'insp' : o.NA || o.vazio ? 'nao' : 'inex' }; });
}
