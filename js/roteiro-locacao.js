// Vistoria de locação: roteiro por cômodo, respostas, tipos de mudança, chaves, medidores e documentos. Textos próprios.
// A entrada registra o estado do imóvel antes das chaves. A saída compara cada local com a entrada. Quem já mora no imóvel sem vistoria de entrada registra só o estado atual.
// Base: Lei 8.245/1991, arts. 22, V, e 23, III. Não depende da tela nem de outros módulos.

export const ehLoc = v => v?.tipoLaudo === 'locacao';
export const ehSaida = v => ehLoc(v) && v.loc?.fase === 'sai' && !!v.loc.ent;   // saída comparada, item por item, com a entrada feita no app
// saída (ou vistoria durante a locação) com a entrada feita fora daqui: a comparação é com o documento que a pessoa recebeu
export const comEntradaFora = v => ehLoc(v) && v.loc?.fase !== 'ent' && !v.loc?.ent && !!v.documentos?.entrada;
export const FASES_LOC = [
  ['ent', 'Entrada', 'Antes de entregar as chaves. Registra o estado do imóvel, o que já tem defeito e o que vai junto: chaves, medidores e móveis.'],
  ['sai', 'Saída', 'Na devolução do imóvel. Abre com as fotos e as respostas da entrada, para comparar local por local.'],
  ['dur', 'Durante a locação', 'O imóvel está alugado, e não houve vistoria de entrada. Registra só o estado atual.'],
];
export const nomeFase = v => FASES_LOC.find(f => f[0] === v?.loc?.fase)?.[1] || 'Entrada';

// Tipos de local, com uma letra cada (as mesmas da vistoria para compra; m é só daqui)
export const LOCAIS_LOC = {
  q: 'Sala, quarto, circulação ou escritório', m: 'Loja, salão ou galpão', b: 'Banheiro ou lavabo', c: 'Cozinha ou área de serviço', v: 'Varanda ou sacada',
  g: 'Garagem, vaga ou depósito', x: 'Fachada, quintal ou cobertura', k: 'Quadro, medidores e registros',
};
const A = (nome, sigla, tipo) => ({ nome, sigla, tipo });
const DORM = [A('Dormitório 1', 'DORM. 1', 'q'), A('Dormitório 2', 'DORM. 2', 'q'), A('Dormitório 3', 'DORM. 3', 'q'), A('Suíte', 'SUÍTE', 'q')];
const MORADIA = [A('Sala de estar e jantar', 'SALA', 'q'), A('Cozinha', 'COZ.', 'c'), A('Área de serviço', 'A.S.', 'c'), ...DORM, A('Banheiro social', 'WC 1', 'b'), A('Banheiro da suíte', 'WC 2', 'b'), A('Lavabo', 'LAV.', 'b'), A('Circulação', 'CIRC.', 'q'), A('Escritório', 'ESCR.', 'q')];
const QUADRO = A('Quadro, medidores e registros', 'ENERGIA', 'k');
const CASA = [...MORADIA, A('Varanda', 'VAR.', 'v'), A('Garagem', 'GAR.', 'g'), A('Edícula', 'EDÍC.', 'q'), A('Depósito', 'DEP.', 'g'), A('Fachada e entrada', 'FACH.', 'x'), A('Quintal e muros', 'EXT.', 'x'), A('Telhado e calhas', 'COB.', 'x'), A('Piscina e churrasqueira', 'LAZER', 'x'), QUADRO];
export const AMBIENTES_LOC = {
  apartamento: [...MORADIA, A('Varanda', 'VAR.', 'v'), QUADRO, A('Vaga de garagem', 'VAGA', 'g'), A('Depósito', 'DEP.', 'g'), A('Terraço da cobertura', 'TERR.', 'x')],
  casa: CASA, casacond: CASA,
  comercial: [A('Salão principal', 'SALÃO', 'm'), A('Sala 1', 'SALA 1', 'q'), A('Sala 2', 'SALA 2', 'q'), A('Mezanino', 'MEZ.', 'm'), A('Copa', 'COPA', 'c'), A('Sanitário 1', 'WC 1', 'b'), A('Sanitário 2', 'WC 2', 'b'), A('Depósito', 'DEP.', 'g'), A('Fachada e letreiro', 'FACH.', 'x'), A('Cobertura', 'COB.', 'x'), QUADRO, A('Vaga de garagem', 'VAGA', 'g')],
  galpao: [A('Área principal', 'ÁREA', 'm'), A('Escritório', 'ESCR.', 'q'), A('Mezanino', 'MEZ.', 'm'), A('Copa', 'COPA', 'c'), A('Sanitários e vestiários', 'WC', 'b'), A('Docas e garagem', 'DOCAS', 'g'), A('Fachadas', 'FACH.', 'x'), A('Pátio, muros e calçada', 'EXT.', 'x'), A('Cobertura e calhas', 'COB.', 'x'), QUADRO],
  edificio: [A('Entrada e circulação', 'HALL', 'q'), A('Unidade 1', 'UNID. 1', 'q'), A('Unidade 2', 'UNID. 2', 'q'), A('Loja ou salão', 'LOJA', 'm'), A('Copa', 'COPA', 'c'), A('Sanitários', 'WC', 'b'), A('Garagem', 'GAR.', 'g'), A('Fachadas', 'FACH.', 'x'), A('Cobertura', 'COB.', 'x'), QUADRO],
};
// modelos para marcar vários locais de uma vez
export const BASE_LOC = { ap: ['Sala de estar e jantar', 'Cozinha', 'Área de serviço', 'Banheiro social', 'Varanda', 'Quadro, medidores e registros', 'Vaga de garagem'], casa: ['Sala de estar e jantar', 'Cozinha', 'Área de serviço', 'Banheiro social', 'Garagem', 'Fachada e entrada', 'Quintal e muros', 'Quadro, medidores e registros'] };

// Item: [id, tipos de local, o que olhar, como olhar, título sugerido, outros títulos comuns, extras]. com: só em imóvel comercial. ok: como dizer no laudo que nada foi encontrado
const it = (id, tipos, o, c, nc, ex = [], x = {}) => ({ id: `lo-${id}`, tipos, o, c, nc, ex: [nc, ...ex], ...x });
const grupo = (id, nome, itens) => ({ id: `lo-${id}`, nome, tipos: [...new Set(itens.flatMap(i => [...i.tipos]))].join(''), itens });
export const GRUPOS_LOCACAO = [
  grupo('rev', 'Paredes, teto e piso', [
    it('parede', 'qmbcvg', 'Paredes: pintura, furos e manchas', 'Olhe de lado, com a luz rente à parede, e também atrás das portas.', 'Parede com furos', ['Parede riscada', 'Parede manchada', 'Pintura descascada', 'Retoque de outra cor', 'Parede pintada de outra cor']),
    it('azul', 'bcm', 'Revestimento das paredes', 'Procure peças trincadas, soltas, furadas ou de outro modelo.', 'Peça do revestimento trincada', ['Revestimento furado', 'Peça do revestimento solta', 'Peça do revestimento de outro modelo']),
    it('teto', 'qmbcvg', 'Teto e forro', 'Procure manchas, placas soltas e recortes.', 'Mancha no teto', ['Placa do forro solta', 'Placa do forro faltando', 'Recorte no forro', 'Pintura do teto descascada']),
    it('piso', 'qmbcvg', 'Piso', 'Ande por todo o local e levante os tapetes.', 'Piso riscado', ['Piso manchado', 'Peça do piso trincada', 'Peça do piso solta', 'Piso de madeira estufado', 'Piso trocado']),
    it('rodape', 'qmbcvg', 'Rodapés, soleiras e peitoris', 'Procure partes soltas, lascadas ou faltando.', 'Rodapé solto', ['Rodapé faltando', 'Soleira trincada', 'Peitoril trincado']),
  ]),
  grupo('esq', 'Portas, janelas e armários', [
    it('porta', 'qmbcg', 'Portas e batentes', 'Abra e feche. Veja os dois lados da folha e a parte de baixo.', 'Porta riscada', ['Porta furada', 'Porta arrastando no piso', 'Porta estufada embaixo', 'Batente solto', 'Batente lascado', 'Porta retirada']),
    it('fech', 'qmbcgx', 'Fechaduras, maçanetas e chaves', 'Tranque e destranque com a chave de cada porta.', 'Fechadura não tranca', ['Chave faltando', 'Maçaneta solta', 'Fechadura trocada']),
    it('janela', 'qmbcv', 'Janelas, portas de correr e vidros', 'Abra, feche e tranque. Procure trincas nos vidros.', 'Vidro trincado', ['Janela não fecha por completo', 'Trinco da janela quebrado', 'Janela pesada para correr']),
    it('tela', 'qbcv', 'Persianas, telas e grades', 'Acione e veja se estão firmes.', 'Persiana não funciona', ['Tela de proteção rasgada', 'Grade solta', 'Grade enferrujada', 'Trilho de cortina solto']),
    it('arm', 'qmbc', 'Armários e prateleiras fixas', 'Abra portas e gavetas. Veja o fundo e a parte de baixo.', 'Porta do armário desregulada', ['Gaveta quebrada', 'Armário estufado por água', 'Puxador faltando', 'Prateleira faltando']),
  ]),
  grupo('ele', 'Elétrica', [
    it('tomada', 'qmbcvgx', 'Tomadas e interruptores', 'Teste cada tomada e cada interruptor.', 'Tomada sem energia', ['Interruptor não funciona', 'Tomada solta', 'Espelho da tomada quebrado', 'Espelho da tomada faltando', 'Tomada com sinal de aquecimento'], { ins: 'tomada', instr: 'testador de tomadas' }),
    it('luz', 'qmbcvgx', 'Pontos de luz e luminárias', 'Acenda todas as lâmpadas.', 'Lâmpada queimada', ['Luminária quebrada', 'Luminária faltando', 'Fio exposto no ponto de luz']),
    it('ar', 'qmvx', 'Ar-condicionado: aparelho, furos e dreno', 'Ligue o aparelho. Procure furo sem acabamento e água do dreno.', 'Furo de ar-condicionado sem acabamento', ['Ar-condicionado não liga', 'Dreno pingando', 'Aparelho retirado']),
    it('rede', 'qmc', 'Interfone, campainha, internet e TV', 'Faça uma chamada e veja os pontos.', 'Interfone não funciona', ['Fiação aparente', 'Ponto de internet danificado']),
  ]),
  grupo('hid', 'Água e esgoto', [
    it('torn', 'bcvx', 'Torneiras e registros', 'Abra e feche até o fim.', 'Torneira pingando', ['Registro não fecha', 'Torneira solta', 'Torneira trocada']),
    it('cuba', 'bc', 'Pia, cuba, tanque e bancada', 'Procure trincas, lascas e manchas, e veja se está firme.', 'Bancada lascada', ['Bancada manchada', 'Cuba trincada', 'Pia solta', 'Vedação da bancada aberta']),
    it('sifao', 'bc', 'Sifão e ligações embaixo da pia', 'Deixe a água correr e passe um papel seco embaixo.', 'Vazamento embaixo da pia', ['Sifão solto', 'Cheiro de esgoto embaixo da pia']),
    it('ralo', 'bcvgx', 'Ralos e escoamento', 'Jogue água e espere escoar.', 'Ralo escoa devagar', ['Ralo entupido', 'Grelha do ralo faltando', 'Água empoçada no piso']),
    it('vaso', 'b', 'Vaso sanitário e descarga', 'Acione a descarga e espere a caixa encher.', 'Descarga com vazamento', ['Vaso solto do piso', 'Vaso trincado', 'Assento quebrado']),
    it('chuv', 'b', 'Chuveiro e ducha', 'Ligue na água quente.', 'Chuveiro não esquenta', ['Chuveiro pingando', 'Ducha higiênica com vazamento', 'Chuveiro trocado']),
    it('box', 'b', 'Box, espelho e acessórios', 'Corra as portas do box e puxe os acessórios com a mão.', 'Porta do box fora do trilho', ['Vidro do box trincado', 'Espelho manchado', 'Toalheiro faltando', 'Papeleira faltando']),
    it('rej', 'bc', 'Rejunte e vedação', 'Veja o encontro do piso com a parede, o box e a bancada.', 'Rejunte aberto', ['Rejunte escurecido por mofo', 'Vedação solta']),
    it('maq', 'c', 'Ponto da máquina de lavar', 'Abra a torneira do ponto e veja a saída de esgoto.', 'Ponto da máquina com vazamento', ['Torneira do ponto não fecha']),
  ]),
  grupo('gas', 'Gás', [
    it('gasp', 'ck', 'Ponto de gás, registro e mangueira', 'Veja o registro, a validade da mangueira e se há cheiro de gás.', 'Mangueira de gás vencida', ['Registro de gás não fecha', 'Cheiro de gás no ponto', 'Ponto de gás sem tampão'], { d: 'seg' }),
  ]),
  grupo('sin', 'Umidade, trincas e pragas', [
    it('umid', 'qmbcvgx', 'Umidade, mofo e infiltração', 'Veja rodapés, cantos, a volta das janelas, o teto e atrás dos móveis.', 'Mancha de umidade', ['Mofo na parede', 'Mofo no teto', 'Infiltração no teto', 'Umidade perto do rodapé'], { ok: 'sem umidade, mofo ou infiltração aparente' }),
    it('fiss', 'qmbcvgx', 'Trincas e fissuras', 'Fotografe com uma régua ou o fissurômetro ao lado.', 'Fissura na parede', ['Fissura no teto', 'Fissura no canto da porta', 'Fissura no canto da janela', 'Trinca no piso'], { medida: 'mm', mlabel: 'Abertura medida', ins: 'fiss', instr: 'fissurômetro', ok: 'sem trincas ou fissuras aparentes' }),
    it('praga', 'qmbcgx', 'Cupins e outras pragas', 'Veja batentes, rodapés, armários, ralos e forro.', 'Sinal de cupim', ['Sinal de baratas', 'Sinal de ratos'], { ok: 'sem sinal de cupins ou de outras pragas' }),
    it('limp', 'qmbcvgx', 'Limpeza e objetos deixados', 'Veja o que ficou no local.', 'Local sem limpeza', ['Objetos deixados no local', 'Entulho no local'], { ok: 'local limpo, sem objetos deixados' }),
  ]),
  // cada móvel já é conferido na lista do local: este item só aparece quando um deles ganha ficha com foto
  grupo('mob', 'Móveis e equipamentos', [
    it('bens', 'qmbcvgxk', 'Móveis e equipamentos da lista', 'Compare com a lista de móveis do local. Ligue cada equipamento.', 'Móvel riscado', ['Móvel manchado', 'Móvel quebrado', 'Equipamento não liga', 'Móvel faltando'], { bens: true }),
  ]),
  grupo('var', 'Varanda', [
    it('gc', 'v', 'Guarda-corpo e tela de proteção', 'Force com a mão, com cuidado. Procure ferrugem e pontos soltos.', 'Guarda-corpo solto', ['Guarda-corpo enferrujado', 'Vidro do guarda-corpo trincado', 'Tela de proteção rasgada'], { d: 'seg' }),
    it('fecha', 'v', 'Fechamento de vidro ou toldo', 'Corra todas as folhas e veja a trava.', 'Folha de vidro não corre', ['Fechamento instalado', 'Toldo rasgado']),
  ]),
  grupo('ext', 'Área externa', [
    it('fach', 'x', 'Fachada, muros e pintura externa', 'Veja de longe e de perto: pintura, reboco e pichação.', 'Pintura externa gasta', ['Reboco caído', 'Muro pichado', 'Muro trincado']),
    it('portao', 'xg', 'Portão, motor e controle', 'Abra e feche pelo motor e com a mão.', 'Portão não abre pelo motor', ['Portão enferrujado', 'Portão desalinhado', 'Controle do portão faltando']),
    it('pext', 'x', 'Calçada, quintal e piso externo', 'Procure trincas, peças soltas e buracos.', 'Piso externo trincado', ['Peça do piso externo solta', 'Calçada quebrada']),
    it('cob', 'x', 'Telhado, calhas e rufos', 'Veja de um ponto seguro, sem subir no telhado.', 'Telha quebrada', ['Telha fora do lugar', 'Calha entupida', 'Calha furada', 'Suporte instalado no telhado']),
    it('jard', 'x', 'Jardim e plantas', 'Veja a grama, os vasos e as árvores.', 'Jardim sem cuidado', ['Planta retirada', 'Árvore cortada']),
    it('lazer', 'x', 'Piscina, churrasqueira e lazer', 'Ligue a bomba. Veja a água, as bordas e a grelha.', 'Água da piscina sem tratamento', ['Bomba da piscina não liga', 'Peça da piscina solta', 'Churrasqueira danificada']),
    it('caixa', 'x', 'Caixa d\'água: tampa e boia', 'Veja se a tampa está fechada e se a boia corta a água.', 'Caixa d\'água sem tampa', ['Boia não fecha', 'Caixa d\'água suja']),
  ]),
  grupo('com', 'Uso comercial', [
    it('letr', 'mx', 'Letreiro e comunicação visual', 'Veja a fixação, a parte elétrica e as marcas na fachada.', 'Letreiro instalado', ['Furos na fachada', 'Marcas do letreiro retirado'], { com: true }),
    it('aco', 'mx', 'Porta de aço ou automática', 'Abra e feche até o fim.', 'Porta de aço emperrada', ['Porta de aço amassada', 'Motor da porta não funciona'], { com: true }),
    it('carga', 'm', 'Piso sob equipamentos e estantes', 'Pergunte o que ficou apoiado ali. Procure afundamento, trincas e furos.', 'Piso afundado', ['Piso trincado sob o equipamento', 'Base de equipamento fixada no piso', 'Furos de fixação no piso'], { com: true }),
    it('divis', 'mq', 'Divisórias, mezanino e adequações', 'Compare com a planta e com o que foi autorizado.', 'Divisória instalada', ['Divisória retirada', 'Mezanino instalado', 'Parede aberta', 'Copa acrescentada', 'Banheiro acrescentado'], { com: true }),
    it('incd', 'mg', 'Extintores, sinalização e saídas', 'Veja a validade da carga e se a saída está livre.', 'Extintor com a carga vencida', ['Extintor faltando', 'Luz de emergência não acende', 'Saída obstruída'], { com: true, d: 'seg' }),
    it('aces', 'mx', 'Entrada, rampa e acesso', 'Veja o desnível, a largura e o piso da entrada.', 'Entrada com degrau, sem rampa', ['Rampa danificada', 'Piso da entrada escorregadio'], { com: true }),
  ]),
  grupo('med', 'Quadro, medidores e registros', [
    it('quadro', 'k', 'Quadro elétrico e disjuntores', 'Abra a tampa, veja a identificação e teste cada disjuntor.', 'Disjuntores sem identificação', ['Quadro sem tampa', 'Disjuntor com sinal de aquecimento', 'Fio solto no quadro']),
    it('dr', 'k', 'Dispositivo DR (proteção contra choque)', 'Aperte o botão de teste. Ele tem de desligar na hora.', 'DR não desliga no teste', ['Quadro sem DR'], { d: 'seg' }),
    it('medid', 'k', 'Medidores de luz, água e gás', 'Fotografe o número e a leitura de cada um.', 'Medidor sem acesso', ['Lacre do medidor rompido', 'Medidor sem identificação']),
    it('reg', 'k', 'Registros gerais de água e de gás', 'Feche e abra. A água tem de parar.', 'Registro geral não fecha', ['Registro geral emperrado', 'Registro sem identificação']),
    it('aquec', 'k', 'Aquecedor de água e pressurizador', 'Ligue. Veja a temperatura, a chama e a saída dos gases.', 'Aquecedor não liga', ['Aquecedor sem duto de saída', 'Pressurizador não liga']),
  ]),
  grupo('ger', 'Geral do imóvel', [
    it('obra', 'G', 'Divisão e estrutura do imóvel', 'Compare com a planta e pergunte quais obras já foram feitas.', 'Parede retirada', ['Abertura em parede', 'Cômodo acrescentado', 'Uso diferente do combinado']),
    it('manual', 'G', 'Manuais e garantias que ficam no imóvel', 'Confira o que acompanha os equipamentos.', 'Manual não entregue', ['Garantia não entregue']),
  ]),
];
export const usoComercial = v => ['comercial', 'galpao', 'edificio'].includes(v?.imovel?.tipo) || v?.loc?.uso === 'com';
// grupos e itens de um local. Os itens de uso comercial só entram em imóvel comercial, mas o que já foi respondido não some
export function gruposLocacao(a, v) {
  const com = usoComercial(v), vale = i => i.tipos.includes(a.tipo) && ((i.com ? com : !i.bens) || !!a.itens?.[i.id]?.s);
  return GRUPOS_LOCACAO.filter(g => g.tipos.includes(a.tipo)).map(g => ({ ...g, itens: g.itens.filter(vale) })).filter(g => g.itens.length);
}

// respostas. Na saída, a resposta é a comparação com a entrada
export const ROTULOS_LOC = { C: 'EM ORDEM', NC: 'COM DEFEITO', NA: 'NÃO VERIFICADO', IN: 'NÃO EXISTE' };
export const ROTULOS_SAI = { C: 'IGUAL À ENTRADA', NC: 'MUDOU', NA: 'NÃO VERIFICADO', IN: 'NÃO EXISTE' };
export const MOTIVOS_LOC = ['Sem energia', 'Sem água', 'Sem gás', 'Sem acesso', 'Coberto por móvel ou objeto', 'Outro'];

// estado de acabamentos e de móveis: nome, explicação para escolher no local
export const ESTADOS = { novo: ['Novo', 'sem uso, ou recém-instalado ou pintado'], bom: ['Bom', 'sinais leves de uso; funciona bem'], reg: ['Regular', 'desgaste visível ou pequeno defeito; ainda serve'], ruim: ['Ruim', 'pede reparo ou troca'] };

// ---------- o que mudou entre a entrada e a saída ----------
export const MUDOU = {
  desg: ['Desgaste do uso', 'Marca que vem do uso normal e do tempo: pintura gasta, risco leve no piso.'],
  dano: ['Dano', 'Quebra, furo, mancha ou defeito que não vem do uso normal.'],
  alt: ['Alteração', 'Algo foi instalado, trocado, retirado ou mudado de lugar.'],
  falta: ['Falta', 'Estava no imóvel na entrada e não está mais.'],
  apu: ['Causa a apurar', 'Apareceu depois da entrada, mas só olhando não dá para dizer de onde vem, como infiltração e trinca.'],
  semb: ['Sem registro na entrada', 'O ponto não foi verificado na entrada. Não dá para dizer se já existia.'],
  ja: ['Já existia na entrada', 'Consta do documento de entrada e continua igual.'],   // só quando a entrada foi feita fora do app
};
export const AUTORIZ = { sim: ['Autorizada por escrito', 'autorizada por escrito'], nao: ['Autorização não apresentada', 'autorização não apresentada'], conf: ['A confirmar', 'autorização a confirmar'] };
// situação de cada móvel ou equipamento na saída
export const BENS_R = { igual: ['Igual', 'igual'], desg: ['Com desgaste do uso', 'com desgaste do uso'], dano: ['Com dano', 'com dano'], falta: ['Não está', 'em falta'] };

// ---------- o que acompanha o imóvel ----------
export const CHAVES = ['Porta de entrada', 'Porta de serviço', 'Portas internas', 'Portão', 'Controle do portão', 'Cartão ou tag de acesso', 'Caixa de correio', 'Depósito', 'Cadeado'];
export const MEDIDORES = [['luz', 'Energia', 'kWh', 'lo-ele'], ['agua', 'Água', 'm³', 'lo-hid'], ['gas', 'Gás', 'm³', 'lo-gas']];
export const MOVEIS = { q: ['Cama', 'Colchão', 'Guarda-roupa', 'Sofá', 'Mesa', 'Cadeira', 'Estante', 'Televisão', 'Ar-condicionado', 'Ventilador', 'Cortina'], c: ['Fogão', 'Cooktop', 'Forno', 'Geladeira', 'Micro-ondas', 'Coifa ou depurador', 'Lava-louças', 'Máquina de lavar', 'Mesa', 'Cadeira'], b: ['Espelho', 'Gabinete', 'Aquecedor de toalha'], m: ['Balcão', 'Estante', 'Ar-condicionado', 'Câmera', 'Extintor'], v: ['Mesa', 'Cadeira', 'Churrasqueira'], g: ['Armário', 'Prateleira'], x: ['Motor do portão', 'Churrasqueira', 'Bomba da piscina', 'Mesa', 'Cadeira'], k: ['Aquecedor de água', 'Pressurizador'] };
// capacidade instalada: o que existe para o uso do imóvel. No ponto comercial, é a dúvida mais comum depois da mudança
export const CAPACIDADE = [
  ['lig', 'Ligação de energia', 'ex.: bifásica, 220 V'], ['disj', 'Disjuntor geral', 'ex.: 63 A'], ['ar', 'Ar-condicionado', 'ex.: 2 pontos com dreno'],
  ['agua', 'Água', 'ex.: medidor próprio e caixa de 1.000 litros'], ['gas', 'Gás', 'ex.: encanado, com medidor próprio'], ['outros', 'Outros', 'ex.: rede de dados com 8 pontos, exaustão'],
];
export const USO_LOC = [['res', 'Moradia'], ['com', 'Comércio ou empresa'], ['temp', 'Temporada']];
export const MOBILIA = [['nao', 'Sem móveis'], ['parte', 'Com parte dos móveis'], ['sim', 'Mobiliado']];

// Documentos pedidos. fase: só vale para essas vistorias; cond: só para unidade em condomínio
export const DOCS_LOC = [
  { k: 'contrato', t: 'Contrato de locação', g: 'ms', frase: 'o contrato de locação', obs: 'Partes, prazo e regras da devolução' },
  { k: 'entrada', t: 'Vistoria de entrada', g: 'fs', frase: 'a vistoria de entrada', obs: 'Base para dizer o que mudou', fase: ['sai', 'dur'] },
  { k: 'autoriz', t: 'Autorizações de obra ou de alteração', g: 'fp', frase: 'as autorizações de obra ou de alteração', obs: 'Mostram o que foi alterado com autorização', fase: ['sai', 'dur'] },
  { k: 'inventario', t: 'Lista de móveis e equipamentos', g: 'fs', frase: 'a lista de móveis e equipamentos', obs: 'O que fica no imóvel' },
  { k: 'contas', t: 'Contas de luz, água e gás', g: 'fp', frase: 'as contas de luz, água e gás', obs: 'Número da ligação e última leitura' },
  { k: 'planta', t: 'Planta do imóvel', g: 'fs', frase: 'a planta do imóvel', obs: 'Base do croqui e das alterações' },
  { k: 'regimento', t: 'Regimento do condomínio', g: 'ms', frase: 'o regimento do condomínio', obs: 'Regras de mudança, obra e fachada', cond: true },
];

// quem assina a ciência
export const PAPEIS = [['locador', 'Locador(a)'], ['locatario', 'Locatário(a)'], ['imob', 'Administradora ou imobiliária'], ['fiador', 'Fiador(a)'], ['repr', 'Representante']];
// ass: [{ id, papel, nome, doc, ress: ressalva, img: código da assinatura, em, meta }]. cie: 'nao' quando a página de ciência não sai no laudo
const medVazio = () => ({ n: '', ent: '', sai: '', fotos: [], fotosS: [] });   // leitura e fotos da entrada e da saída
export const locVazia = () => ({ fase: 'ent', uso: '', mob: '', locador: '', locatario: '', imob: '', contrato: { n: '', ini: '', fim: '', dias: '' }, chaves: [], chFotos: [], chFotosS: [], med: { luz: medVazio(), agua: medVazio(), gas: medVazio() }, cap: {}, ent: null, cie: '', ass: [], conc: '' });
// completa os trabalhos gravados antes de um campo novo existir
export function completarLoc(o = {}) { const p = locVazia(); return { ...p, ...o, contrato: { ...p.contrato, ...o.contrato }, cap: { ...o.cap }, med: Object.fromEntries(Object.keys(p.med).map(k => [k, { ...p.med[k], ...o.med?.[k] }])) }; }
