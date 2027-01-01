// Textos dos tutoriais: um por tipo de tela. Quem mostra é o tour.js; a lista completa fica em Tutoriais (telatutoriais.js).
// Passo: [item da tela, título, texto, extra]. Item: seletor, ou [seletor, texto do item]; " || " separa alternativas. extra: { em: destaca o bloco em volta, mais: junta os próximos n irmãos }.
// Passo cujo item não está na tela é pulado: assim, o mesmo tutorial serve para tela vazia e cheia. Frases curtas, com os mesmos nomes que aparecem na tela.
// Passo acrescentado depois, em uma tela que já tinha tutorial: extra { novo: 1 }. Quem já viu o tutorial dessa tela vê só os passos novos.
import { LS } from './espaco.js';

export const GRUPOS_TUT = [['dia', 'Início e dia a dia'], ['cli', 'Clientes'], ['ges', 'Serviços, propostas e cobrança'], ['ass', 'Assessoria condominial'], ['lau', 'Laudo: etapas comuns'], ['esp', 'Laudo: telas de cada tipo'], ['edi', 'Desenho, fotos e assinatura'], ['emp', 'Empresa'], ['con', 'Login, usuários e clientes do app'], ['apa', 'Cópia e aparelho']];

const rot = e => e?.innerText?.trim().split('\n')[0] || '';
const temOp = (e, k) => rot([...(e?.querySelectorAll('.st') || [])].find(b => b.classList.contains(`st-${k}`)));
// as respostas do checklist mudam de nome conforme o laudo: o texto usa as que estão na tela
const respostas = e => { const [c, nc, i, na] = ['C', 'NC', 'IN', 'NA'].map(k => temOp(e, k)); return c && nc ? `${/igual/i.test(c) ? `"${c}": continua como estava, com ou sem defeito. "${nc}": apareceu, piorou ou foi consertado, e abre uma ficha.` : `"${c}": está em ordem. "${nc}": tem problema e abre uma ficha.`}${i ? ` "${i}": não há aqui.` : ''}${na ? ` "${na}": não deu para ver.` : ''}` : 'Diga se o item está em ordem, se tem problema, se não existe no local ou se não deu para ver. O problema abre uma ficha.'; };
const FOTOS = ['#cam || label.btn.prim', 'Fotos', 'Tire uma de longe, para mostrar o lugar, e outra de perto, com o problema. Depois, "Anotar" põe setas e círculos, e "Enquadrar" recorta.', { em: '.linha2' }];
const ABAS = (x, t = 'Partes da ficha') => ['.abas', t, x];
const CONCLUI = (x = 'O app salva sozinho enquanto você preenche. Este botão volta para o painel.') => [['main a.btn.prim.grande', /Concluir/], 'Concluir', x];
const FINAL = [
  ['#sair', 'Antes de sair do local', 'Mostra o que só dá para resolver lá: fotos, medidas e itens sem resposta. Abra antes de ir embora.'],
  ['#fin', 'Finalizar', 'Mostra o que falta e gera o PDF. Dá para abrir a qualquer momento, só para conferir.'],
];
const DADOS = ['.pts .cartao', 'Comece pelos dados', 'Contratante, imóvel, data e equipamentos. Saem na capa e nas primeiras folhas.'];
const ORGANIZA = ['#organiza', 'Organizar', 'Muda a ordem do percurso ou tira o que não existe no imóvel.'];
const N = { novo: 1 };
const ROT = ['#roteiro', 'Roteiro para imprimir', 'Folhas para levar e preencher à mão, com os itens, as perguntas e espaço para desenhar. Depois, passe as respostas para o app.', N];
const QF = ['.qf-b', 'Dados da foto', 'A data e a hora em que foi tirada. Toque para dizer quem enviou a foto ou para juntar a foto normal com a térmica.', N];
const MAT = ['main a[href$="/materiais"]', 'Lista de materiais', 'O que comprar para os reparos, sem marca, em um PDF para o cliente pedir preços.', N];

export const TUT = {
  // ---------- início e dia a dia ----------
  inicio: { g: 'dia', t: 'Laudos e vistorias', h: '#/', p: [
    ['.menu-bt || #menu', 'Menu', 'Leva às outras partes do app: Meu dia, Clientes, Gestão, Empresa e Cópia de segurança.'],
    ['a.lupa || #menu [data-area="busca"]', 'Procurar em tudo', 'Acha cliente, endereço, telefone, número de laudo ou uma palavra escrita em qualquer parte do app.'],
    ['main a[href="#/nova"]', 'Novo trabalho', 'Começa um laudo, um parecer ou um croqui. O app monta os campos e o checklist do tipo escolhido.'],
    ['.hoje', 'Meu dia', 'O que precisa de você hoje: vistorias, pedidos de clientes, cobranças e prazos. Toque em um item para resolver.'],
    ['#trabs .cartao', 'Seus trabalhos', 'Toque para continuar de onde parou. O cartão mostra o que já foi feito e o que falta.'],
    ['[data-lembra] || main a.btn.link[href="#/copia"]', 'Cópia de segurança', 'Os laudos e as fotos ficam só neste aparelho. Faça a cópia toda semana e guarde o arquivo fora dele.'],
  ] },
  nova: { g: 'dia', t: 'Novo trabalho', h: '#/nova', p: [
    ['.opc', 'Tipo de trabalho', 'Escolha pelo que o cliente pediu. Cada tipo traz o checklist, as normas e os capítulos certos. Se errar, troque depois em Dados.'],
    [['.opc', /loca[çc][ãa]o/i], 'Vistoria de locação', 'Para a entrada e a saída do locatário. A saída já abre com as fotos e as respostas da entrada, para comparar local por local.', N],
    [['.opc', /parecer/i], 'Parecer técnico', 'Para analisar um assunto ou responder a quesitos de um processo. Pode ser feito com ou sem vistoria.'],
    [['.opc', /croqui/i], 'Só o croqui', 'Para desenhar uma planta sem fazer laudo. Sai em PDF, em imagem ou em arquivo para o AutoCAD.'],
  ] },
  dia: { g: 'dia', t: 'Meu dia', h: '#/dia', p: [
    ['main a[href="#/dia/um"]', 'Fazer um por um', 'Mostra um item por vez, com o botão que resolve cada um. Bom para começar o dia.'],
    ['section[data-ass]', 'Itens por assunto', 'Pedidos, compromissos, prazos, dinheiro, propostas e tarefas. Toque em um item para abrir as opções dele.'],
    ['main [data-nt]', 'Nova tarefa', 'Anote o que não pode esquecer. Com data, ela aparece aqui no dia certo.'],
    ['main [data-nr]', 'Reunião com o cliente', 'Marca o dia, cria a sala do Google Meet e monta a mensagem com o link.', N],
    [['main summary', /Próximos dias/], 'Próximos dias', 'O que vem pela frente. Quando chega o dia, o item sobe sozinho para a lista de cima.'],
    [['main a', /agenda completa/], 'Agenda', 'Todos os compromissos em ordem de data, com a opção de levar para o calendário do aparelho.'],
  ] },
  umporum: { g: 'dia', t: 'Um por um', h: '#/dia/um', p: [
    ['.um-p', 'Quantos são', 'Mostra em que item você está e quantos faltam.'],
    ['.um-c', 'O item', 'Aqui fica o que você precisa para resolver: quem é, o telefone, o endereço e o que o cliente contou.'],
    ['[data-u="adiar"]', 'Adiar', 'Tira o item da lista e traz de volta no dia que você escolher.'],
    ['[data-u="pular"]', 'Pular', 'Passa para o próximo sem mudar nada neste.'],
  ] },
  busca: { g: 'dia', t: 'Procurar em tudo', h: '#/busca', p: [
    ['#bq', 'O que procurar', 'Um nome, um endereço, parte do telefone ou do CPF, o número do laudo ou uma palavra do texto.'],
    ['main p.mini || main p', 'Duas palavras', 'Com duas palavras, aparece só o que tem as duas. O resultado abre direto na parte do trabalho onde está o texto.'],
  ] },

  // ---------- clientes ----------
  clientes: { g: 'cli', t: 'Clientes', h: '#/clientes', p: [
    ['#cnovo', 'Novo cliente', 'Cadastre uma vez e use nos laudos, nas propostas e nas cobranças, sem escrever de novo.'],
    ['#ctodos', 'Criar as fichas', 'Transforma em clientes os contratantes dos laudos que você já fez.', { em: '.aviso' }],
    ['#busca', 'Procurar', 'Pelo nome, pelo endereço ou por um contato.'],
    ['a.cartao.cli', 'Ficha do cliente', 'Reúne os dados, os imóveis, os documentos, os laudos e os serviços dele.'],
  ] },
  cliente: { g: 'cli', t: 'Ficha do cliente: dados', h: '#/c/{c}', p: [
    ABAS('Dados, imóveis, documentos, laudos, serviços e contatos. Deslize para o lado para ver todas.'),
    ['.tiles', 'Resumo', 'Serviços em aberto, valor a receber e laudos. Toque em um quadro para abrir a lista.'],
    ['#creu', 'Reunião', 'Marca uma conversa por vídeo, por telefone ou presencial, e avisa o cliente.', N],
    ['#novol', 'Novo laudo', 'Já abre com os dados deste cliente e do imóvel preenchidos.'],
    [['main h2', /Dados do cliente/], 'Dados do cliente', 'O que está escrito aqui sai nos laudos e nas propostas. O app salva sozinho.', { mais: 2 }],
    ['main [data-cep]', 'Buscar endereço', 'Escreva o CEP e toque aqui para o app preencher a rua, o bairro e a cidade. Depois, escreva o número. Precisa de internet.', { em: '.com-bt' }],
  ] },
  'cli-imoveis': { g: 'cli', t: 'Ficha do cliente: imóveis', h: '#/c/{c}/imoveis', p: [
    ['a.cartao.cli', 'Imóveis do cliente', 'Um cliente pode ter vários: apartamento, casa, prédio ou obra. Cada laudo é ligado a um deles.'],
    ['#edadd', 'Adicionar imóvel', 'Cadastre o endereço e o tipo. Depois, é só escolher na hora de criar o laudo.'],
  ] },
  'cli-imovel': { g: 'cli', t: 'Ficha do imóvel', h: '#/c/{c}/imoveis/{e}', p: [
    ['#novol', 'Novo laudo deste imóvel', 'Leva para o laudo o endereço, a construtora e as características que estão aqui.'],
    [['main a.btn', /Documentos/], 'Documentos', 'Projetos, manuais, AVCB e outros. Mostra o que já veio, o que foi pedido e o que está vencendo.'],
    [['main h2', /Identificação/], 'Identificação', 'O tipo do imóvel e o endereço. Os campos com "sai no laudo" vão para o documento.', { mais: 2 }],
    [['main summary', /Idade/], 'Idade, porte e uso', 'Servem para a inspeção predial: a idade e o número de andares mudam os prazos da lei municipal.'],
  ] },
  'cli-docs': { g: 'cli', t: 'Ficha do cliente: documentos', h: '#/c/{c}/docs', p: [
    ['#dpedir', 'Pedir os que faltam', 'Monta uma mensagem com a lista do que você ainda não recebeu, para mandar pelo WhatsApp ou por e-mail.'],
    ['main [data-ds]', 'Situação de cada um', 'Diga se foi recebido, pedido, se não existe ou não se aplica. A resposta já vale para os próximos laudos.', { em: '.sts' }],
    ['main button.i[data-dq]', 'Para que serve', 'Explica o documento e quem costuma ter uma cópia.'],
  ] },
  'cli-laudos': { g: 'cli', t: 'Ficha do cliente: laudos', h: '#/c/{c}/laudos', p: [
    ['#novol', 'Novo laudo', 'Abre um laudo já ligado a este cliente. O app pergunta de qual imóvel.'],
    ['main a.cartao', 'Laudos do cliente', 'Todos os que foram feitos para ele, com a situação de cada um.'],
  ] },
  'cli-servicos': { g: 'cli', t: 'Ficha do cliente: serviços', h: '#/c/{c}/servicos', p: [
    [['main a.btn', /Novo serviço/], 'Novo serviço', 'Registra um pedido deste cliente e acompanha até o recebimento.'],
    ['a.cartao.srv', 'Serviços', 'Mostra a etapa, o valor e o próximo passo. Toque para abrir.'],
    ['[data-olho]', 'Esconder valores', 'Cobre os valores na tela. Útil quando há alguém por perto.'],
  ] },
  'cli-contatos': { g: 'cli', t: 'Ficha do cliente: contatos', h: '#/c/{c}/contatos', p: [
    ['#ctadd', 'Adicionar contato', 'Síndico, zelador, administradora, inquilino. O telefone fica a um toque no dia da vistoria.'],
    ['main details', 'O que cada um faz', 'Marque quem recebe o laudo, abre o imóvel, aprova a proposta ou recebe a cobrança. O app sugere a pessoa certa na hora de mandar mensagem.'],
  ] },

  // ---------- serviços, propostas e cobrança ----------
  gestao: { g: 'ges', t: 'Painel da empresa', h: '#/gestao', p: [
    ['.pn .frase', 'A situação em uma frase', 'Quantos pontos pedem atenção e quais são. Verde quer dizer em dia; amarelo, atenção; vermelho, urgente.', N],
    ['.pn-cx', 'Caixa', 'Quanto há hoje, quanto falta receber e quanto deve haver em 90 dias, só com o que já foi contratado. Toque na linha para ver um dia.', N],
    ['.pn-l', 'Mês, propostas, trabalho e pendências', 'O sinal mostra se está em dia, e a frase diz o motivo. Toque em um quadro para abrir a lista.', N],
    ['[data-olho]', 'Esconder valores', 'Cobre os valores na tela. Útil quando há um cliente por perto.'],
    [['main a.btn', /Novo serviço/], 'Novo serviço', 'Registre todo pedido que chega, mesmo sem certeza de fechar. O app acompanha até o recebimento.'],
    [['main h2', /Fazer agora/], 'Fazer agora', 'O que espera por você, do mais urgente para o menos. Toque em um assunto para abrir a lista.', { mais: 1 }],
    [['main h2', /De onde veio o dinheiro/], 'De onde veio o dinheiro', 'Quanto cada tipo de serviço trouxe em 12 meses, e se a empresa depende de um cliente só.', { mais: 1, novo: 1 }],
    [['main summary', /Como o app decide/], 'Como o app decide', 'A regra de cada sinal, para você conferir e confiar no que vê.', N],
    ['.pn-ab', 'Onde o app abre', 'No computador do escritório, o app pode abrir direto neste painel. A escolha vale só para o aparelho.', N],
  ] },
  servicos: { g: 'ges', t: 'Serviços', h: '#/gestao/servicos', p: [
    [['main a.btn', /Novo serviço/], 'Novo serviço', 'Registre todo pedido que chega. Dá para colar a mensagem do cliente e deixar o app separar os dados.'],
    ['#busca', 'Procurar', 'Pelo cliente, pelo endereço ou pelo número da proposta.'],
    ['.bt-filt || #self', 'Filtros', 'Mostra só um tipo de serviço, uma pessoa da equipe ou um período.', N],
    ['#carga details', 'Carga de cada um', 'Quantos serviços e quantas horas de laudo cada pessoa tem pela frente. Toque em um nome para ver só os dela.', N],
    ['a.cartao.srv', 'Serviço', 'Mostra o cliente, o valor e o que falta fazer. Eles ficam separados por etapa, do contato até o recebimento.'],
  ] },
  novoserv: { g: 'ges', t: 'Novo serviço', h: '#/gestao/novo', p: [
    ['#ncolar', 'Colar o pedido do cliente', 'Copie a mensagem do WhatsApp ou o e-mail do site e cole aqui. O app separa nome, telefone, endereço e assunto, e você confere.'],
    ['#nbusca', 'Quem pediu', 'Escreva o nome. Se já for cliente, escolha na lista. Se não for, o app cadastra.', { em: '.fld' }],
    ['[data-ts]', 'Qual serviço', 'Define o texto da proposta, o preço sugerido e o tipo de laudo.', { em: '.chips' }],
    [['main .fld', /O que o cliente contou/], 'O que o cliente contou', 'Escreva com as palavras dele. O texto aparece para você na vistoria e não sai no laudo.'],
    ['#ncria', 'Criar o serviço', 'O pedido entra em Meu dia e fica lá até você responder.'],
  ] },
  serv: { g: 'ges', t: 'Serviço: resumo', h: '#/s/{s}', p: [
    ['[data-et]', 'Etapas', 'Mostram em que pé está o serviço. Se precisar, toque em uma etapa para mudar.', { em: 'nav, .et-s, div' }],
    ['.prox', 'Próximo passo', 'O app diz o que falta e traz o botão certo: proposta, vistoria, laudo ou cobrança.'],
    ['#sprazos', 'Prazos do processo ou da Prefeitura', 'Copie a data da intimação ou da notificação. O app conta os dias, mostra o último dia e avisa antes.', N],
    ['main a.cartao[href$="/guia"]', 'Guia da visita para o cliente', 'Um PDF que explica o que vai acontecer no dia e o que pedimos. Mande alguns dias antes.', N],
    ['main a.cartao[href$="/visita"]', 'Registro da visita', 'O que foi visto, o que foi dito e as fotos. É a memória da empresa: não vai para o cliente.', N],
    ABAS('Proposta tem o preço e o PDF. Valores tem os recebimentos. Tarefas e horas guarda lembretes e o tempo gasto.', 'Partes do serviço'),
    ['#svis', 'Visitas ao imóvel', 'Marque todas as idas ao local, uma por uma ou em série: todo dia útil, toda semana ou todo mês. Todas entram na agenda.', { mais: 1, novo: 1 }],
    [['main h2', /^Laudos/], 'Laudos', 'Crie o laudo por aqui: ele já vem com o cliente, o imóvel e o que foi contado no pedido.', { mais: 1 }],
    [['main h2', /Dados do serviço/], 'Dados do serviço', 'Data e horário da vistoria, prazo e valor. As datas entram na agenda e em Meu dia.', { mais: 2 }],
    [['main h2', /Depois da entrega/], 'Depois da entrega', 'Lembretes para apresentar o laudo, dar baixa na ART, pedir uma avaliação e voltar a falar com o cliente. Toque em um para escrever, mudar a data ou dizer que não se aplica.', { mais: 1, novo: 1 }],
  ] },
  'serv-prop': { g: 'ges', t: 'Serviço: proposta', h: '#/s/{s}/proposta', p: [
    [['main a.btn', /Calcular o preço/], 'Calcular o preço', 'Soma horas, deslocamento, impostos e margem com os preços que você cadastrou.'],
    ['#pval [data-f="valor"]', 'Valor da proposta', 'É o preço final. O desconto do PIX e as parcelas saem deste valor.', { em: '.fld' }],
    ['[data-pag]', 'Formas de pagamento', 'Marque as que vão na proposta. O app calcula e escreve cada uma.', { em: '.chips' }],
    ['[data-neg]', 'Negociar o pagamento', 'Para quando o cliente pede outra condição. Mostra o cartão em até 12 vezes, com a parcela, o total e quanto a empresa recebe.'],
    ['main [data-fc="modo"]', 'Completa ou resumida', 'A completa tem capa, capítulos e recursos técnicos. A resumida tem duas folhas.', { em: '.chips' }],
    ['#pzd', 'Prazo possível', 'O app soma as horas dos laudos que estão na fila e diz quando este ficaria pronto. Se o prazo escrito for menor, ele avisa.', N],
    [['main h2', /Conteúdo/], 'Conteúdo', 'Toque em uma parte para mudar o texto só nesta proposta. O modelo fica em "Textos da proposta".', { mais: 2 }],
    ['#pver', 'Ver a proposta', 'Abre o PDF para conferir. Depois de enviar, o app avisa se o cliente demorar a responder.'],
  ] },
  'serv-val': { g: 'ges', t: 'Serviço: valores', h: '#/s/{s}/valores', p: [
    [['main h2', /Recebimentos/], 'Recebimentos', 'As parcelas combinadas e o vencimento de cada uma. Toque em uma para corrigir.', { mais: 1 }],
    ['main [data-lk]', 'Cobrar', 'Monta a mensagem de cobrança, com PIX, QR Code ou link do cartão.'],
    ['main [data-lb]', 'Recebi', 'Registre o dia, a forma e o valor. No cartão, o app desconta a taxa e mostra quando cai na conta.'],
    ['main [data-nv="desp"]', 'Custos deste serviço', 'ART, deslocamento, ajudante. Com eles, o app mostra quanto sobrou.'],
  ] },
  'serv-tar': { g: 'ges', t: 'Serviço: tarefas e horas', h: '#/s/{s}/tarefas', p: [
    ['#tnova', 'Tarefas', 'Lembretes ligados a este serviço. Com data, aparecem em Meu dia.'],
    ['#treu', 'Agendar reunião', 'Apresentar a proposta, combinar a vistoria ou explicar o laudo, pelo Google Meet ou pessoalmente.', N],
    [['main h2', /Horas gastas/], 'Horas gastas', 'Anote o tempo de vistoria, análise e laudo. Ajuda a saber se o preço cobriu o trabalho.', { mais: 1 }],
    ['#hprev', 'Horas previstas', 'Quanto o serviço deve levar. Com isso, o app calcula a data em que o laudo fica pronto e avisa se passar do prazo.', N],
  ] },
  'serv-guia': { g: 'ges', t: 'Serviço: guia da visita', h: '#/s/{s}/guia', p: [
    ['[data-gm]', 'Dia e hora', 'O guia usa a data marcada no serviço. Se ela mudar depois do envio, o app avisa para mandar de novo.', { em: '.aviso' }],
    ['[data-gh]', 'Quanto tempo leva', 'Assim, o cliente se organiza para estar no local. Diga também quantas visitas serão e quem vai.', { em: '.chips' }],
    [['main h2', /^Textos/], 'Textos', 'Já vêm prontos para este tipo de serviço. Toque em uma parte para ler, mudar ou guardar como modelo.', { mais: 1 }],
    ['[data-gver]', 'Ver o guia em PDF', 'Confira antes de mandar.'],
    ['[data-genv]', 'Enviar', 'O app monta a mensagem com o dia e a hora. Compartilhe o PDF junto e marque como enviado.'],
  ] },
  'serv-vis': { g: 'ges', t: 'Serviço: registro da visita', h: '#/s/{s}/visita', p: [
    ['.como-marcar', 'Memória interna', 'Fica só com a empresa. Se surgir dúvida depois, mostra o que foi visto e o que foi dito naquele dia.'],
    [['main .fld', /^O que foi visto/], 'O que foi visto', 'Escreva só o que você viu. Suposição sobre a causa vai marcada como suposição.'],
    [['main label.btn', /Tirar foto/], 'Fotos', 'Ficam guardadas junto com a visita. A legenda ajuda a lembrar onde foi.', { em: '.linha2' }],
    [['main .fld', /^Urgência/], 'Urgência aparente', 'Se houver risco, marque e escreva quem foi avisado e a que horas.'],
    [['main .fld', /^Serviço (indicado|a propor)/], 'Próximo passo', 'Escolha o serviço que resolve o caso. Ele abre com o cliente, o imóvel e o que você anotou aqui.'],
    ['[data-vc] || [data-vs]', 'Concluir', 'Fecha a visita e oferece montar a proposta do próximo serviço.'],
  ] },
  'serv-ia': { g: 'ges', t: 'Textos da proposta com IA', h: '#/s/{s}/ia', p: [
    ['main .fld', 'O que o cliente pediu', 'Conte o caso em poucas palavras. O app junta com os dados do serviço e monta o pedido para a IA.'],
    ['[data-qual]', 'Ferramenta', 'Escolha a que você já usa. O app só copia o texto: quem envia é você.', { em: '.chips' }],
    ['main [data-copiar]', 'Copiar o pedido', 'Cole na ferramenta e espere a resposta. Nome, endereço e telefone do cliente não vão junto.'],
    ['main [data-colar]', 'Colar a resposta', 'O app separa os textos e você aprova um por um.'],
  ] },
  agenda: { g: 'ges', t: 'Agenda: semana', h: '#/gestao/agenda/semana', p: [
    ['.visoes', 'Semana, mês ou lista', 'A semana mostra os horários de cada dia. O mês mostra os dias cheios e os livres. A lista põe tudo em ordem de data.', N],
    ['.ag-f .chips', 'De quem', 'Mostra os compromissos da equipe toda ou de uma pessoa só.', N],
    ['.cx.semana', 'Os dias', 'Cada linha é um dia, das 8 h às 18 h. Toque em um compromisso para abrir ou em um horário vazio para marcar algo ali.', N],
    ['.enc', 'Mesmo horário', 'O app avisa quando dois compromissos caem juntos e já sugere outro horário.', N],
    ['main [data-nt]', 'Nova tarefa', 'Um lembrete com data e horário. Vistorias, visitas e prazos de entrega entram sozinhos, a partir dos serviços.'],
    ['main [data-nr]', 'Agendar reunião', 'Marca a conversa com o cliente, cria a sala do Google Meet e monta a mensagem com o link.', N],
    ['.gg-l', 'Google Agenda', 'Liga o app à sua conta do Google. O que você marca aqui aparece lá, e o que está lá aparece aqui.', N],
    ['#agprazo', 'Quando dá para entregar', 'Soma as horas que faltam nos laudos e diz em que dia um pedido novo ficaria pronto. Olhe aqui antes de prometer um prazo.', N],
  ] },
  'agenda-mes': { g: 'ges', t: 'Agenda: mês', h: '#/gestao/agenda/mes', p: [
    ['.ms', 'O mês inteiro', 'Cada cor é um tipo de compromisso. Toque em um dia para ver o que há nele.'],
    ['.ms-l', 'O dia escolhido', 'Toque em um compromisso para abrir. "Marcar neste dia" já leva a data.'],
    ['nav.mes', 'Outros meses', 'Use as setas para ir e voltar.'],
    ['main [data-nr]', 'Agendar reunião', 'Marca a conversa com o cliente no dia escolhido e cria a sala do Google Meet.'],
  ] },
  'agenda-google': { g: 'ges', t: 'Google Agenda', h: '#/gestao/agenda/google', p: [
    ['#ggconta', 'Ligar com um toque', 'Escolha a sua conta do Google e autorize. A agenda se liga em todos os aparelhos em que você entrar.'],
    ['.gg-p', 'Quatro passos, uma vez só', 'Copie o texto do app, cole no Google, publique e traga o endereço. É mais fácil no computador.'],
    ['.gg-s', 'Como está a ligação', 'Mostra a conta e a última conversa com o Google. "Atualizar agora" busca as novidades na hora.'],
    ['#ggmanda', 'O que vai para o Google', 'Escolha entre vistorias, prazos, reuniões e tarefas. Laudos, fotos e valores nunca vão.'],
    ['#ggver', 'O que aparece aqui', 'Marque as suas agendas do Google que o app deve mostrar. Nelas, ele só lê.'],
    ['#ggcod', 'Outro aparelho seu', 'Leva a mesma ligação para o celular ou o tablet, com um código.', { em: '.cx' }],
  ] },
  'agenda-lista': { g: 'ges', t: 'Agenda: lista', h: '#/gestao/agenda/lista', p: [
    ['main .tar-l', 'Compromisso', 'Toque para abrir o serviço, a visita ou a tarefa.'],
    ['main [data-cal]', 'Levar para o calendário', 'Coloca este compromisso no calendário do aparelho, com aviso.'],
    ['#aics', 'Levar tudo', 'Manda todos os compromissos para o calendário de uma vez.'],
  ] },
  financeiro: { g: 'ges', t: 'Financeiro', h: '#/gestao/financeiro', p: [
    ['main .mes', 'Mês', 'Troque o mês pelas setas. O que ficou atrasado de outros meses aparece em uma linha separada.'],
    ['.tiles', 'Resumo do mês', 'O que entrou, o que falta entrar, o que foi pago e o que ainda falta pagar.'],
    ['main .vai', 'Contas fixas, caixa e fechamento', 'Contas fixas lança sozinho o que se repete. Caixa mostra a previsão dos próximos 90 dias. Fechar o mês gera a página do contador.', N],
    ['details.notas', 'Notas fiscais a emitir', 'O app lembra de cada recebimento com nota. Depois de emitir, toque em "Emitida".'],
    ['main [data-lk]', 'Cobrar', 'Monta a mensagem de cobrança, com PIX, QR Code ou link do cartão.'],
    ['main [data-lb]', 'Recebi', 'Registre o dia, a forma e o valor. No cartão, o app desconta a taxa e mostra quando cai na conta.'],
    ['#fexp', 'Planilhas', 'Exporte o mês para o Excel ou traga lançamentos de uma planilha que você já tem.'],
  ] },
  fixas: { g: 'ges', t: 'Contas fixas', h: '#/gestao/financeiro/fixas', p: [
    ['main [data-nova]', 'Nova conta fixa', 'Cadastre uma vez o que se repete: contador, internet, pró-labore, seguro. A despesa de cada mês aparece sozinha no financeiro.'],
    ['#fixas .lan', 'Mudar ou encerrar', 'Toque na conta. O valor novo vale a partir do mês que você escolher, e o que já foi pago não muda.'],
    ['main [data-par]', 'Despesas que se repetem', 'O app encontrou despesas iguais em vários meses. Torne fixa e não precise lançar de novo.', { em: '.lan' }],
  ] },
  situacao: { g: 'ges', t: 'Previsão do caixa', h: '#/gestao/situacao', p: [
    ABAS('Caixa mostra o dinheiro. Decisões mostra o que rende mais e por que as propostas não fecham. Fechar o mês gera a página do contador.', 'Três partes'),
    ['.passos-c', 'Para começar', 'A previsão precisa do saldo do banco, das contas fixas e da porcentagem de imposto. Cada um é informado uma vez.'],
    ['#cxprev', 'Previsão do caixa', 'Quanto a empresa deve ter em 30, 60 e 90 dias. Conta só o que os clientes já contrataram: venda nova não entra.'],
    ['#cxprev .sal', 'Saldo de hoje', 'O app soma o que você recebe e desconta o que paga. De vez em quando, compare com o banco e corrija aqui.'],
    ['#cxmin', 'Quanto precisa entrar', 'O mínimo por mês para pagar as contas fixas, os custos dos serviços e o imposto. Se quiser, defina uma meta maior.'],
    ['#cxres', 'O que sobrou em cada mês', 'As entradas menos as saídas. Toque em uma coluna para ver os valores daquele mês.'],
    ['#cxfr', 'Simples Nacional', 'Para empresa do Simples, mostra quanto a folha e o pró-labore pesam na receita. É um assunto para levar ao contador.'],
  ] },
  'sit-decisoes': { g: 'ges', t: 'Decisões', h: '#/gestao/situacao/decisoes', p: [
    ['main .filtros', 'Período', 'Os últimos 12 meses ou tudo desde o começo. Com poucos casos, o app diz que ainda não dá para concluir.'],
    ['#cxhora', 'Quanto rende cada hora', 'O que sobra de cada tipo de serviço, dividido pelas horas anotadas. Depende de anotar as horas ao terminar a vistoria e o laudo.'],
    ['#cxorig', 'De onde vêm os serviços', 'Quantos pedidos de cada origem fecharam. Toque em uma linha para ver quais são.'],
    ['#cxmot', 'Por que não fecham', 'Os motivos marcados em "Não fechou", do mais comum para o menos comum.'],
    ['#cxtempo', 'Quanto tempo leva', 'Do pedido até a proposta, a resposta, a entrega e o recebimento. Mostra onde o serviço fica parado.'],
  ] },
  'sit-fechar': { g: 'ges', t: 'Fechar o mês', h: '#/gestao/situacao/fechar', p: [
    ['main .mes', 'Mês', 'Troque o mês pelas setas. O app lembra de fechar o anterior nos primeiros dias do mês.'],
    ['.sit-pend', 'Antes de fechar', 'O que ainda pode mudar o resultado: contas sem baixa, atrasos, notas e despesas sem categoria. Toque para resolver.'],
    ['main [data-f="obs"]', 'Observação do mês', 'Sai na página em PDF. Serve para explicar um mês fora do comum.', { em: '.fld' }],
    ['main [data-pdf]', 'Página do mês', 'Uma folha com entradas, saídas, notas, atrasos e resultado. Vocês e o contador olham os mesmos números.'],
    ['main [data-fecha]', 'Fechar', 'Guarda os números deste dia. Se alguém mudar um lançamento depois, o app avisa aqui.'],
  ] },
  precos: { g: 'ges', t: 'Preços: calcular', h: '#/gestao/precos', p: [
    [['main label.btn', /planilha/], 'Trazer da planilha', 'Lê a sua planilha de precificação e preenche os preços. Nenhum valor vem pronto no app.'],
    [['main a.btn', /Preencher à mão/], 'Preencher à mão', 'Abre a tabela para você escrever o preço de cada serviço, os custos e os impostos.'],
    ABAS('Calcular faz a conta de um serviço. A tabela guarda os seus preços. Textos e recursos montam a proposta.', 'Partes dos preços'),
    ['#cent .fld', 'Serviço e área', 'Escolha o serviço e escreva a área em m². Se forem várias unidades iguais, diga quantas.'],
    ['#cent .partes', 'Complexidade', 'Marque o que encarece este serviço, como a idade do prédio ou a urgência.'],
    [['#cent > details, #cent summary', /Horas a mais/], 'Horas a mais e custos', 'Reunião, deslocamento, equipe maior ou ensaio contratado. Entram na conta.', { em: 'details' }],
    ['#cres .preco', 'Preço sugerido', 'Mostra a conta inteira e muda na hora, a cada campo.'],
    ['#cusar', 'Usar este preço', 'Cria o serviço, ou completa a proposta que você já abriu, com o valor e o prazo.'],
  ] },
  'precos-tabela': { g: 'ges', t: 'Preços: tabela', h: '#/gestao/precos/tabela', p: [
    [['main h2', /^Serviços/], 'Preço de cada serviço', 'Abra um serviço para escrever o valor mínimo, o valor por m² e o prazo.', { mais: 1 }],
    [['main h2', /Custos diretos/], 'Custos diretos', 'ART, deslocamento e outros gastos que entram em toda conta.'],
    [['main h2', /Cartão/], 'Cartão de crédito', 'Copie as taxas da máquina e do link. Com elas, o app mostra a parcela, o total e quanto a empresa recebe.'],
    [['main h2', /Pagamento/], 'Pagamento e proposta', 'Validade, desconto do PIX e em quantas vezes sem juros a empresa aceita.'],
  ] },
  'precos-textos': { g: 'ges', t: 'Preços: textos da proposta', h: '#/gestao/precos/textos', p: [
    ['main select', 'Serviço', 'Cada serviço tem os seus textos. Escolha qual quer ajustar.', { em: '.fld' }],
    ['main details', 'Partes do texto', 'Toque para abrir e escreva do seu jeito. Vale para as próximas propostas deste serviço.'],
    [['main h2', /Em todas/], 'Em todas as propostas', 'Apresentação, prazo e condições gerais. Valem para os serviços que não têm um texto só deles.'],
  ] },
  'precos-recursos': { g: 'ges', t: 'Preços: recursos técnicos', h: '#/gestao/precos/recursos', p: [
    ['main details', 'Recurso', 'Termografia, medidor de umidade, drone. Cada um tem um texto, fotos e os serviços em que aparece.'],
    ['[data-rmais]', 'Acrescentar', 'Inclua um equipamento ou método que a empresa usa e que não está na lista.'],
    ['[data-exp]', 'Salvar o modelo', 'Guarda textos, recursos e fotos em um arquivo, para usar em outro aparelho.'],
    [['main label.btn', /Trazer um modelo/], 'Trazer um modelo', 'Lê esse arquivo e preenche os textos e os recursos aqui.'],
  ] },

  // ---------- assessoria condominial ----------
  predios: { g: 'ass', t: 'Assessoria condominial', h: '#/gestao/assessoria', p: [
    ['a.cartao.pred', 'Prédio atendido', 'Mostra as demandas abertas, o que está vencido e a próxima visita.'],
    ['#anovo', 'Novo contrato', 'Cria o contrato com as visitas e as mensalidades já programadas.'],
  ] },
  predio: { g: 'ass', t: 'Prédio: painel', h: '#/a/{a}', p: [
    ABAS('Demandas, visitas, documentos e relatórios deste prédio.', 'Partes do prédio'),
    ['.tiles', 'Resumo', 'Demandas abertas, o que espera o síndico e os documentos vencidos.'],
    ['main [data-nova]', 'Nova demanda', 'Registre cada pedido do condomínio. O app mostra com quem está e há quanto tempo.'],
    [['main h2', /O que fazer agora/], 'O que fazer agora', 'O que está atrasado ou vence nos próximos dias neste prédio.', { mais: 1 }],
    [['main h2', /O que o condomínio vê/], 'O que o condomínio vê', 'Só o que você liberou entra no relatório. As anotações internas ficam com a empresa.', { mais: 2 }],
  ] },
  'pr-demandas': { g: 'ass', t: 'Prédio: demandas', h: '#/a/{a}/demandas', p: [
    ['main [data-nova]', 'Nova demanda', 'Um vazamento, uma obra, um equipamento parado. Registre com foto e prioridade.'],
    [['main a.btn', /Trazer do laudo/], 'Trazer do laudo', 'Transforma em demandas os itens de um laudo que você já fez neste prédio.'],
    ['main [data-gr]', 'Com quem está', 'Separa o que depende da empresa, do síndico ou do fornecedor.', { em: '.chips' }],
    ['a.dem', 'Demanda', 'O número colorido é a prioridade: 1 é a mais urgente.'],
  ] },
  'pr-demanda': { g: 'ass', t: 'Demanda', h: '#/a/{a}/d/{d}', p: [
    ['[data-et]', 'Etapas', 'De recebida até concluída. Toque em uma etapa para avançar ou voltar.', { em: 'nav, .et-s, div' }],
    ['[data-ac="passar"]', 'Passar para…', 'Diga com quem está agora: empresa, síndico ou fornecedor. O app conta os dias e lembra de cobrar.'],
    ['[data-ac="nota"]', 'Andamento', 'Anote o que aconteceu, com data. Você escolhe se a anotação vai no relatório.'],
    [['main h2', /O que o condomínio vê/], 'O que o condomínio vê', 'Escreva em linguagem simples. Só este texto vai no relatório do condomínio.', { mais: 1 }],
  ] },
  'pr-visitas': { g: 'ass', t: 'Prédio: visitas', h: '#/a/{a}/visitas', p: [
    [['main a.btn', /Começar/], 'Começar a visita', 'Abre o roteiro do prédio, com as demandas para conferir no local.'],
    ['main [data-mv]', 'Mudar a data', 'A agenda e o lembrete acompanham.'],
    ['#vmarca', 'Marcar outra visita', 'Para uma ida fora do calendário do contrato.'],
  ] },
  'pr-visita': { g: 'ass', t: 'Visita ao prédio', h: '#/a/{a}/visitas/{i}', p: [
    [['main h2', /Ver nesta visita/], 'Ver nesta visita', 'As demandas que precisam de conferência no local. "Anotar" registra o que você viu.', { mais: 1 }],
    ['main [data-r="ok"]', 'Roteiro', respostas, { em: '.sts' }],
    [['main summary', /\d de \d/], 'Partes do roteiro', 'Uma lista para cada área do prédio, com o que já foi visto. Toque para abrir ou fechar.'],
  ] },
  'pr-docs': { g: 'ass', t: 'Prédio: documentos', h: '#/a/{a}/docs', p: [
    [['main h2', /Vencidos|Vencem|Em dia/], 'Prazos dos documentos', 'AVCB, seguro, laudos e contratos, separados por vencimento.', { mais: 1 }],
    ['main [data-dd]', 'Demanda', 'Abre uma demanda para renovar este documento.'],
    [['main a.btn', /ficha de documentos/], 'Ficha de documentos', 'Onde se escreve a data e a validade de cada um.'],
  ] },
  'pr-relatorios': { g: 'ass', t: 'Prédio: relatórios', h: '#/a/{a}/relatorios', p: [
    [['main a.btn', /Conferir e enviar/], 'Conferir e enviar', 'Monta o relatório do mês com o que foi liberado para o condomínio.'],
    ['main .cxl', 'Relatórios enviados', 'O app guarda a data e o PDF de cada envio, e lembra quando chega o próximo.'],
  ] },
  'pr-enviar': { g: 'ass', t: 'Relatório do condomínio', h: '#/a/{a}/enviar', p: [
    ['main [data-fc="para"]', 'Para quem', 'O síndico recebe os detalhes. Para os moradores, o texto é mais curto e sem valores.', { em: '.chips' }],
    [['main .fld', /Recado/], 'Recado do mês', 'Uma mensagem sua, no começo do relatório.'],
    [['main h2', /Vão no relatório/], 'O que vai no relatório', 'Confira a lista antes de enviar. Toque em uma demanda para mudar o que o condomínio vê.', { mais: 1 }],
    ['main [data-pdf="ver"]', 'Ver antes o PDF', 'Abre o relatório como o condomínio vai receber.'],
  ] },
  'pr-laudo': { g: 'ass', t: 'Trazer do laudo', h: '#/a/{a}/laudo', p: [
    ['main .chk || main label', 'Escolha os itens', 'Cada item marcado vira uma demanda, com a foto, o local e a prioridade do laudo.'],
    ['#traz', 'Trazer', 'O que já foi trazido antes não se repete.'],
  ] },

  // ---------- laudo: painel de cada tipo ----------
  'v-rec': { g: 'lau', t: 'Painel: vistoria de recebimento', h: '#/v/{rec}', p: [
    DADOS,
    ['.cartao.amb', 'Ambientes', 'Cada ambiente tem o seu checklist. A barra mostra quanto já foi verificado.'],
    ORGANIZA, ROT,
    [['main h2', /Não conformidades/], 'Não conformidades', 'Cada problema marcado no checklist vira uma ficha, com foto, local e descrição.', { mais: 1 }],
    ...FINAL,
  ] },
  'v-caut': { g: 'lau', t: 'Painel: vistoria cautelar', h: '#/v/{caut}', p: [
    DADOS,
    [['.pts .cartao', /obra vizinha/i], 'Fotos da obra vizinha', 'O terreno, os limites e os muros, vistos da rua. Provam como estava antes da obra.'],
    ['.cartao.amb', 'Ambientes ou trechos', 'Registre todos, mesmo os que estão em bom estado: a cautelar documenta como o imóvel estava no dia.'],
    ROT,
    [['main h2', /Anomalias/], 'Anomalias', 'Cada uma vira uma ficha, com foto, medida e local.', { mais: 1 }],
    ...FINAL,
  ] },
  'v-insp': { g: 'lau', t: 'Painel: inspeção predial', h: '#/v/{insp}', p: [
    DADOS,
    [['.pts .cartao', /Edificação e histórico/], 'Edificação e histórico', 'Idade, porte, uso e o que o síndico contou. Define os prazos e os sistemas a inspecionar.'],
    [['.pts .cartao', /^Documentos/], 'Documentos', 'O que foi pedido, recebido e o que falta. A lista sai no laudo.'],
    ['.cartao.amb', 'Locais', 'Um checklist para cada parte do prédio, da cobertura ao subsolo.'],
    ROT,
    [['main h2', /Anomalias/], 'Anomalias e falhas', 'Cada ficha recebe origem, prioridade e prazo.', { mais: 1 }],
    [['main h2', /Análise/], 'Análise', 'Preencha depois das fichas: o plano de ação sai delas, em ordem de prioridade.', { mais: 1 }],
    ...FINAL,
  ] },
  'v-inv': { g: 'lau', t: 'Painel: investigação', h: '#/v/{inv}', p: [
    DADOS,
    [['.pts .cartao', /Relato e triagem/], 'Relato e triagem', 'Comece pelo que o cliente contou. As respostas indicam as causas mais prováveis e os ensaios.'],
    ['.cartao.amb', 'Locais', 'Onde o problema aparece e onde ele pode nascer: o cômodo com a mancha e o banheiro de cima.'],
    ROT,
    [['main h2', /Manifestações/], 'Manifestações', 'O que se vê: mancha, fissura, peça solta. Cada uma vira uma ficha.', { mais: 1 }],
    [['main h2', /Análise/], 'Análise', 'Ensaios, causas e recuperação, nesta ordem. A causa só é confirmada com prova.', { mais: 1 }],
    ...FINAL,
  ] },
  'v-compra': { g: 'lau', t: 'Painel: compra de imóvel usado', h: '#/v/{compra}', p: [
    DADOS,
    [['.pts .cartao', /Negócio/], 'Negócio e histórico', 'Em que pé está a compra e o que o vendedor contou sobre reformas e problemas.'],
    [['.pts .cartao', /Documentos e áreas/], 'Documentos e áreas', 'Compara a matrícula, o IPTU e a planta com o que foi medido.'],
    ['.cartao.amb', 'Locais', 'O checklist de cada cômodo, com os pontos que mais pesam para quem vai comprar.'],
    ROT,
    [['main h2', /Análise/], 'Análise', 'Reparos por urgência, o que não deu para ver e os passos antes de assinar.', { mais: 1 }],
    ...FINAL,
  ] },
  'v-par': { g: 'lau', t: 'Painel: parecer técnico', h: '#/v/{par}', p: [
    [['.pts .cartao', /Dados/], 'Comece pelos dados', 'A espécie do documento, o contratante e se houve vistoria. O app monta os capítulos a partir daí.'],
    [['.pts .cartao', /Assunto/], 'Assunto e objetivo', 'O que será respondido e os dados do processo, se houver.'],
    ['.cartao.amb', 'Capítulos', 'Escreva um por vez. Fotos e fichas citadas no texto ganham o número certo sozinhas.'],
    ['#addcap', 'Acrescentar capítulo', 'Texto livre, quesitos ou fichas de constatação.'],
    [['main h2', /Fechamento/], 'Fechamento', 'A conclusão e a lista de normas e documentos.', { mais: 1 }],
    ROT,
    FINAL[1],
  ] },
  'v-loc': { g: 'lau', t: 'Painel: vistoria de locação', h: '#/v/{loc}', p: [
    ['main a.cartao[href$="/mudou"]', 'Comparação com a entrada', 'O resumo do que mudou desde a entrada: o que já existia, o que apareceu e as fotos que falta repetir.'],
    DADOS,
    [['.pts .cartao', /Chaves, medidores/], 'Chaves, medidores e capacidade', 'Quantas chaves foram entregues, as leituras de luz, água e gás e o que a instalação aguenta.'],
    ['.cartao.amb', 'Locais', 'Cada cômodo tem fotos, acabamentos, móveis e o checklist. Na saída, tudo já vem com o que havia na entrada.'],
    ORGANIZA, ROT,
    [['main h2', /Ocorrências/], 'Ocorrências', 'Cada defeito vira uma ficha com foto. Na saída, a ficha também diz o tipo da mudança.', { mais: 1 }],
    [['main h2', /Fechamento/], 'Conclusão e ciência das partes', 'O texto final e as assinaturas de quem aluga e de quem ocupa.', { mais: 1 }],
    ...FINAL,
    ['#saidanova', 'Vistoria de saída', 'Quando o imóvel for devolvido, comece por aqui. A saída nasce desta vistoria, com as fotos e as respostas dela.'],
  ] },
  'v-croqui': { g: 'lau', t: 'Só o croqui', h: '#/v/{croqui}', p: [
    ['main [data-des]', 'Desenhar', 'Abre a tela de desenho, com paredes, portas, janelas e cotas.'],
    [['main label.btn', /planta de fundo/], 'Planta de fundo', 'Coloca uma foto ou um PDF por baixo, para desenhar por cima.', { em: 'label' }],
    ['#mais', 'Outro desenho', 'Para outro pavimento, a cobertura ou um detalhe. Cada um vira uma folha.'],
    [['main h2', /Dados da folha/], 'Dados da folha', 'O título, o contratante e o local que saem no selo.', { mais: 1 }],
    ['#xpdf', 'Exportar', 'Folha em PDF com a identidade da empresa, arquivo para o AutoCAD ou imagem.'],
  ] },

  // ---------- laudo: etapas comuns ----------
  'v-dados': { g: 'lau', t: 'Dados da vistoria', h: '#/v/{v}/dados', p: [
    ['.indice', 'Partes dos dados', 'Toque para ir direto. O ponto colorido mostra onde falta preencher.'],
    ['#trocat', 'Trocar o tipo', 'Começou com o tipo errado? Troque aqui. O app avisa se algo não servir no tipo novo.'],
    ['#finalidade', 'Para que serve o laudo', 'Se o laudo é para a Prefeitura, escolha "Autovistoria". O app traz a lei da cidade, o prazo da notificação e a ciência do síndico.', N],
    ['#fase', 'Momento da locação', 'Entrada, saída ou durante o contrato. Muda as respostas do checklist e o texto do laudo.', N],
    ['#copiard', 'Copiar de outro trabalho', 'No mesmo prédio ou na mesma obra, traz o endereço, a construtora e o que se repete.'],
    ['#clesc', 'Escolher do cadastro', 'Traz nome, documento, telefone e endereço de um cliente já cadastrado.'],
    ['.tempo-l', 'Tempo no dia', 'Sol ou chuva, no dia e antes. Ajuda a explicar uma mancha de umidade ou uma laje molhada.', N],
    ['#idamais', 'Outra visita ao local', 'Voltou ao imóvel antes de entregar o laudo? Registre cada visita, com a data e o que foi feito.', N],
    [['main summary', /Partes e contrato/], 'Partes e contrato', 'Quem aluga, quem ocupa, a administradora e as datas. O app avisa quando o contrato estiver perto do fim.', N],
    [['main summary', /Pacotes/], 'Pacotes de itens', 'Checklists a mais, como piscina, gás ou acessibilidade. Ligue só os que fazem parte do serviço.'],
    [['main summary', /Equipamentos/], 'Equipamentos usados', 'O app sugere pelos dados do trabalho. Deixe marcado só o que você usou no local.'],
  ] },
  'v-dados-par': { g: 'lau', t: 'Dados do parecer', h: '#/v/{par}/dados', p: [
    ['main [data-ep]', 'Que documento é este', 'Parecer, parecer do assistente técnico, laudo pericial ou quesitos. Muda os capítulos e as palavras do texto.', { em: '.chips' }],
    ['#clesc', 'Escolher do cadastro', 'Traz nome, documento, telefone e endereço de um cliente já cadastrado.'],
    ['main [data-op="parecer.vist"]', 'Houve vistoria?', 'Se não houve, o texto diz que a análise foi feita pelos documentos.', { em: '.chips' }],
  ] },
  'v-amb': { g: 'lau', t: 'Checklist do ambiente', h: '#/v/{v}/a/{amb}', p: [
    ['.indice', 'Grupos do checklist', 'Toque em "Faltam" para ir ao próximo item sem resposta. O visto mostra o grupo pronto.'],
    ['.fotogeral', 'Foto geral', 'Uma vista do ambiente inteiro. Tire antes de começar os detalhes.'],
    ['.med-amb', 'Medidas do ambiente', 'Toque em um campo e meça com a trena por Bluetooth, ou digite. O app compara com a medida do projeto.'],
    ['.item .sts', 'Responder o item', respostas],
    ['.item button.i[data-info]', 'Como testar', 'Explica o que olhar, como testar e o que já é defeito.'],
    ['.item a.mini-btn', 'Ficha do problema', 'Abre a ficha para a foto, o local e a descrição. Pode ser feita na hora ou depois.'],
  ] },
  'v-gerais': { g: 'lau', t: 'Fotos gerais do ambiente', h: '#/v/{v}/a/{amb}/gerais', p: [
    ['main label.btn.prim', 'Tirar foto', 'Mostre o ambiente inteiro, de cantos opostos. Pode tirar várias.', { em: '.linha2' }],
    ['main .foto || main figure', 'Foto', 'Toque para marcar, enquadrar ou ocultar um rosto ou uma placa. A legenda sai no laudo.'], QF,
    CONCLUI('Volta para o checklist deste ambiente.'),
  ] },
  'v-amb-loc': { g: 'lau', t: 'Locação: checklist do local', h: '#/v/{loc}/a/{amb}', p: [
    ['.indice', 'Grupos do checklist', 'Toque em "Faltam" para ir ao próximo item sem resposta. O visto mostra o grupo pronto.'],
    ['.par-es', 'Entrada e agora', 'A foto da entrada fica ao lado da de hoje. Toque nela para ver o ângulo e fotografe do mesmo ponto.'],
    ['.fotogeral', 'Fotos gerais do local', 'O cômodo inteiro, de cantos opostos. São elas que provam o estado do imóvel, na entrada e na saída.'],
    ['[data-dobra="acab"]', 'Acabamentos', 'O material e o estado do piso, das paredes, do teto e das portas. Os materiais vêm do local anterior: confira.'],
    ['[data-dobra="bens"]', 'Móveis e equipamentos', 'Só o que é do dono do imóvel. Na saída, a lista volta, para dizer o que está igual, gasto, com dano ou faltando.'],
    ['.item .sts', 'Responder o item', respostas],
    ['.item button.i[data-info]', 'Como testar', 'Explica o que olhar, como testar e o que já é defeito.'],
    ['.item a.mini-btn', 'Ficha da ocorrência', 'Abre a ficha para a foto, o local e a descrição. Pode ser feita na hora ou depois.'],
  ] },
  'v-nc': { g: 'lau', t: 'Ficha do problema', h: '#/v/{v}/nc/{nc}', p: [
    FOTOS, QF,
    ['[data-n="titulo"]', 'Título', 'Já vem do checklist. Mude se quiser ser mais específico.', { em: '.fld' }],
    ['[data-n="local"]', 'Local exato', 'Escreva de um jeito que outra pessoa ache: "parede da janela, lado direito".', { em: '.fld' }],
    ['[data-n="descricao"]', 'Descrição no laudo', 'O app monta um texto com o que você marcou. Leia e ajuste: é ele que sai no documento.', { em: '.fld' }],
    ['#marcar || [data-ajuda="croqui"]', 'Local no croqui', 'Toque na planta no ponto do problema. O número da ficha aparece no desenho do laudo.', { em: '.cx, .fld, .rot' }],
    ['#repete', 'Repetir em outro lugar', 'O mesmo problema em outro ambiente? Cria uma ficha igual e você só muda a foto e o local.'],
    ['#concluir', 'Concluir a ficha', 'Volta para o checklist. Dá para completar a ficha mais tarde.'],
  ] },
  'v-nc-loc': { g: 'lau', t: 'Ficha da locação', h: '#/v/{loc}/nc/{nct}', p: [
    FOTOS, QF,
    ['[data-tit]', 'Títulos prontos', 'Toque no que combina com o item. Se preferir, escreva o seu no campo de baixo.', { em: '.chips' }],
    ['[data-n="local"]', 'Local exato', 'Escreva de um jeito que outra pessoa ache: "parede da janela, lado direito".', { em: '.fld' }],
    ['[data-ajuda="mudLoc"]', 'O que mudou', 'Desgaste do uso, dano, alteração ou falta. O laudo descreve a mudança. Quem paga é decidido pelas partes.', { em: '.fld' }],
    ['[data-ajuda="autLoc"]', 'Foi autorizada?', 'Para furo, pintura ou instalação feita durante a locação. Anote o documento, se houver.', { em: '.fld' }],
    ['[data-n="descricao"]', 'Descrição no laudo', 'O app monta um texto com o que você marcou. Leia e ajuste: é ele que sai no documento.', { em: '.fld' }],
    ['#concluir', 'Concluir a ficha', 'Volta para o checklist. Dá para completar a ficha mais tarde.'],
  ] },
  'v-nc-tec': { g: 'lau', t: 'Ficha com análise', h: '#/v/{tec}/nc/{nct}', p: [
    FOTOS, QF,
    ['[data-vs]', 'O que você viu', 'Toque no que aparece no local. O app usa as respostas para escrever a descrição.', { em: '.chips' }],
    ['[data-n="descricao"]', 'Descrição no laudo', 'Montada com o que você marcou e mediu. Leia e ajuste: é ela que sai no documento.', { em: '.fld' }],
    [['main summary', /Causas prováveis/], 'Causas prováveis', 'Marque só as que combinam com o que foi visto.'],
    [['main summary', /Prioridade/], 'Prioridade e prazo', 'O app sugere pela gravidade. As notas GUT ajudam a ordenar o que é parecido.'],
    [['main summary', /Tratamento/], 'Tratamento e ensaios', 'Escolha o reparo recomendado e, se ainda há dúvida, o ensaio que falta.'],
    [['main summary', /Consequência/], 'Consequência', 'O que pode acontecer se nada for feito, e a medida para tomar já.'],
    ['#concluir', 'Concluir a ficha', 'Volta para o checklist. Dá para completar a análise mais tarde.'],
  ] },
  'v-fotos': { g: 'lau', t: 'Fotos gerais do imóvel', h: '#/v/{v}/fotos', p: [
    ['main label.btn.prim', 'Tirar foto', 'Fachada, acesso, porta da unidade e medidores. A primeira fachada pode ir na capa.', { em: '.linha2' }],
    ['main details.lay-esc', 'Arranjo no PDF', 'Quantas fotos por linha saem no laudo. No automático, o app decide pela quantidade.'],
    ['main .foto || main figure', 'Foto', 'Toque para marcar, enquadrar ou ocultar um rosto ou uma placa. A legenda sai no laudo.'], QF,
    CONCLUI(),
  ] },
  'v-art': { g: 'lau', t: 'ART', h: '#/v/{v}/art', p: [
    ['#artnum', 'Número da ART', 'Sai na capa e na folha de controle.', { em: '.fld' }],
    ['main label.btn.grande', 'PDF da ART', 'Envie o arquivo do CREA. As páginas entram no fim do laudo, do tamanho original.'],
    [['main a.cartao', /Outros anexos/], 'Outros anexos', 'Certificados de calibração, projetos e outros documentos, em PDF ou foto.'],
    CONCLUI(),
  ] },
  'v-planta': { g: 'lau', t: 'Planta e croqui', h: '#/v/{v}/planta', p: [
    ['#desenhar', 'Desenhar o croqui', 'Abre a tela de desenho, com paredes, portas, janelas e cotas.'],
    [['main label.btn', /Enviar a planta/], 'Enviar a planta', 'Uma imagem ou um PDF da construtora. Dá para desenhar por cima.', { em: 'label' }],
    [['main a.btn', /ambientes|locais|trechos/i], 'Marcar os problemas', 'Com a planta pronta, cada ficha ganha o botão "Marcar na planta".'],
  ] },
  'v-pavs': { g: 'lau', t: 'Pavimentos e amostragem', h: '#/v/{predio}/pavs', p: [
    ['main [data-pun]', 'Pavimentos', 'Toque nos que existem. Os ambientes ficam separados por pavimento no checklist e no laudo.', { em: '.chips' }],
    ['#fadd', 'Vários andares iguais', 'Escreva o primeiro e o último e o app cria todos de uma vez.'],
    ['#amsort', 'Amostragem', 'Quando não dá para ver todas as unidades, o app sorteia quais visitar e escreve o critério no laudo.'],
  ] },
  'v-anexos': { g: 'lau', t: 'Outros anexos', h: '#/v/{v}/anexos', p: [
    ['main label.btn.prim', 'Anexar', 'PDF ou fotos de certificados, projetos e documentos. Entram no fim do laudo, depois da ART.'],
    [['main label.btn', /Fotografar/], 'Fotografar', 'Tire a foto de um papel e ela vira uma folha do anexo.'],
  ] },
  'v-arrumar': { g: 'lau', t: 'Arrumar as fotos', h: '', p: [
    ['.arr-f', 'Escolha as fotos', 'Toque em uma ou em várias. Os botões aparecem embaixo.'],
    [null, 'O que dá para fazer', 'Mudar a ordem, passar a foto para outra ficha ou ambiente e excluir. O número da foto no laudo acompanha.'],
  ] },
  'v-sair': { g: 'lau', t: 'Antes de sair do local', h: '#/v/{v}/sair', p: [
    ['main a.pend', 'O que falta', 'Só o que precisa ser feito no local. Toque em um item para ir direto ao campo.'],
    ['main .pend-l', 'Vale conferir', 'Lembretes do que costuma ficar para trás: nome de quem acompanhou, chaves, fotos da fachada.'],
    [['main a.btn', /falta para emitir/], 'Falta para emitir', 'A lista completa, com o que pode ser feito no escritório.'],
  ] },
  'v-pend': { g: 'lau', t: 'Para emitir', h: '#/v/{v}/pend', p: [
    ['main a.pend', 'O que falta', 'Vermelho precisa ser resolvido. Amarelo é recomendado. Toque para ir direto ao campo.'],
    ['#lmodelo', 'Layout do laudo', 'A aparência do PDF: capa, letra e tamanho das fotos. O conteúdo é o mesmo.'],
    [['main a', /apoio de/], 'Conferir com IA', 'Aponta erros de texto e frases que não batem com os dados. Você decide o que mudar.'],
    [['main a.btn', /prévia/], 'Ver uma prévia', 'Mostra o laudo inteiro, como vai sair. Pode ser aberta com pendências.'],
    ['#emitir', 'Assinar e gerar', 'Você assina na tela e o app gera o PDF. Se algo mudar depois, é só gerar de novo.'],
  ] },
  'v-laudo': { g: 'lau', t: 'Laudo pronto', h: '#/v/{emitido}/laudo', p: [
    ['#compartilhar', 'Compartilhar', 'Envia o PDF pelo WhatsApp, por e-mail ou para a nuvem.'],
    ['#ver', 'Ver o PDF', 'Abre o arquivo que o cliente vai receber.'],
    [['main a', /Assinatura digital/], 'Assinatura digital', 'O passo a passo para assinar pelo gov.br, sem custo, ou com certificado.'],
    [['main a', /Mensagem para o cliente/], 'Mensagem para o cliente', 'Um resumo em linguagem simples para mandar junto com o laudo.'],
    ['main [data-arq="plan"]', 'Outros arquivos', 'Planilha com os problemas encontrados e as fotos numeradas.'],
  ] },

  'v-assinar': { g: 'lau', t: 'Assinatura digital', h: '#/v/{emitido}/assinar', p: [
    ['main .chips', 'Como vai assinar', 'Pela conta gov.br, sem custo, ou com certificado digital. O passo a passo muda conforme a escolha.'],
    [['main a, main button', /Salvar na pasta/], 'Salve o PDF', 'Guarde o arquivo no aparelho para enviar ao site de assinatura.'],
    [['main a, main button', /assinador/], 'Assine no site', 'O login é seu e fica só no site do governo. O app não vê a senha.'],
    [['main label.btn, main button', /PDF assinado/], 'Traga de volta', 'Escolha o arquivo assinado. O app confere se é este laudo e guarda no lugar do outro.', { em: 'label' }],
  ] },
  'v-ia': { g: 'lau', t: 'Ficha com apoio de IA', h: '#/v/{v}/ia/nc/{nc}', p: [
    ['#ianot', 'Conte o que viu', 'Do seu jeito, até ditando. A IA usa isto e o que já está na ficha para escrever um rascunho.', { em: '.fld' }],
    ['[data-qual]', 'Ferramenta', 'Escolha a que você já usa. O app só copia o texto: quem envia é você.', { em: '.chips' }],
    ['main [data-copiar]', 'Copiar o pedido', 'Cole na ferramenta e espere a resposta. Nome, endereço e documentos do cliente não vão junto.'],
    ['main [data-colar]', 'Colar a resposta', 'O app mostra o texto novo e avisa se apareceu norma ou valor que não estava nos dados. Só entra o que você aprovar.'],
  ] },
  'v-ia-conf': { g: 'lau', t: 'Conferir os textos com IA', h: '#/v/{emitido}/ia/laudo', p: [
    ['main [data-copiar]', 'Leve o pedido', 'O app junta os textos das fichas, sem os dados do cliente. Cole na ferramenta que você usa.'],
    ['main [data-colar]', 'Traga a resposta', 'Aparece uma lista de pontos: contradição, texto vago, erro de português. Você decide um a um.'],
  ] },
  'v-ia-msg': { g: 'lau', t: 'Mensagem para o cliente', h: '#/v/{emitido}/ia/mensagem', p: [
    ['main .fld', 'Mensagem', 'O app já escreve um resumo em linguagem simples. Mude o que quiser antes de enviar.'],
    ['main [data-env]', 'Enviar', 'Copie ou abra direto no WhatsApp ou no e-mail. O PDF vai separado, pela tela do laudo.', { em: '.linha3, .linha2, .bts, div' }],
    [['main summary', /IA/], 'Texto mais explicado', 'Se quiser, peça para a IA escrever uma versão mais longa, sem os nomes.'],
  ] },
  'v-rev': { g: 'lau', t: 'Revistoria', h: '#/v/{rev}/rev', p: [
    ['main .fld', 'Data da revistoria', 'A data da nova visita e quem acompanhou. A vistoria original continua registrada.'],
    ['main [data-rv]', 'Cada ficha anterior', 'Diga se foi resolvida, se ficou em parte, se piorou ou se não deu para verificar. Cada uma aceita foto nova.', { em: '.sts' }],
    [['main h2', /Algo novo/], 'Algo novo', 'Problema que não estava no laudo anterior entra como ficha nova.'],
    CONCLUI(),
  ] },
  'v-arq': { g: 'lau', t: 'Laudo arquivado', h: '', p: [
    ['main .pends', 'PDF emitido', 'O PDF e os dados continuam aqui. Só as fotos saíram, para liberar espaço no aparelho.'],
    ['main label.btn', 'Trazer as fotos de volta', 'Escolha o arquivo que você guardou. Depois disso, dá para mudar, revisar ou fazer a revistoria.'],
  ] },

  // ---------- laudo: telas de cada tipo ----------
  't-edif': { g: 'esp', t: 'Inspeção: edificação e histórico', h: '#/v/{insp}/edif', p: [
    [['main h2', /Responsável legal/], 'Responsável legal', 'Quem responde pelo prédio. O nome sai no laudo.'],
    [['main h2', /^Idade/], 'Idade', 'Com a data do habite-se, o app calcula a idade e mostra o prazo da lei do município.', { mais: 2 }],
    [['main h2', /Uso e ambiente/], 'Uso e ambiente', 'Residencial, comercial, perto do mar. Mudam os sistemas e o ritmo de desgaste.'],
    ['[data-ajuda="anamneseInsp"]', 'Histórico', 'O que o síndico ou o zelador contou: reformas, vazamentos e reclamações.', { em: 'h2' }],
  ] },
  't-docs': { g: 'esp', t: 'Inspeção: documentos', h: '#/v/{insp}/docs', p: [
    ['#dpedir', 'Pedir os que faltam', 'Monta a mensagem com a lista para mandar ao síndico ou à administradora.'],
    ['main [data-ds] || main .doc-l', 'Situação', 'Recebido, não apresentado, não existe ou não se aplica. A lista sai no laudo do jeito que ficou aqui.', { em: '.sts' }],
    ['main [data-so]', 'Só os pendentes', 'Mostra apenas o que ainda não chegou.', { em: '.chips' }],
  ] },
  't-manut': { g: 'esp', t: 'Inspeção: manutenção e uso', h: '#/v/{insp}/manut', p: [
    ['main [data-ma]', 'Atende ou não atende', 'Responda pelo que os registros mostram, não pelo que contaram. Se nada comprova, marque "Não atende".', { em: '.sts' }],
    ['main button.i', 'Como avaliar', 'Explica de onde vem cada pergunta.'],
  ] },
  't-plano': { g: 'esp', t: 'Inspeção: plano de ação', h: '#/v/{insp}/plano', p: [
    ['main h2', 'Prioridades', 'A ordem vem das fichas: o que ameaça a segurança fica no topo.', { mais: 1 }],
    ['main button.i', 'De onde vem', 'Para mudar a posição de um item, abra a ficha dele e ajuste a prioridade.'], MAT,
  ] },
  't-conc-insp': { g: 'esp', t: 'Inspeção: conclusão', h: '#/v/{insp}/conc', p: [
    ['[data-ajuda="sisNao"]', 'Sistemas não inspecionados', 'Diga o que não foi visto e por quê. Isso protege você e deixa o laudo claro.', { em: 'h2' }],
    ['#usaprox || [data-alvo="prox"]', 'Próxima inspeção', 'O app sugere o prazo pela lei do município ou pela idade do prédio.'],
    ['[data-ajuda="autoGar"]', 'Segurança e estabilidade', 'Na autovistoria, a lei pode pedir por quanto tempo elas estão garantidas. A decisão é de quem assina: o app não sugere o prazo.', { em: 'h2', novo: 1 }],
    ['[data-ajuda="concTec"]', 'Conclusão do laudo', 'O texto se monta com os dados do laudo. Se você editar, o app para de atualizar e avisa.', { em: 'h2' }],
    ['[data-ajuda="autoCie"]', 'Ciência do responsável legal', 'A assinatura do síndico ou do proprietário, na tela ou no papel. Mostra que ele recebeu o laudo e os prazos.', { em: 'h2', novo: 1 }],
  ] },
  't-relato': { g: 'esp', t: 'Investigação: relato e triagem', h: '#/v/{inv}/relato', p: [
    ['.temas', 'O que será investigado', 'Umidade, fissura, revestimento solto. A escolha muda as perguntas, os ensaios e as normas.'],
    ['[data-ajuda="objInv"]', 'O que foi vistoriado', 'Em poucas palavras, como "piscina" ou "fachada dos fundos". Vira o título do laudo.', { em: '.fld', novo: 1 }],
    ['.relato', 'O que o cliente contou', 'O texto do pedido. Toque para levar ao campo abaixo e ajustar.'],
    ['[data-ajuda="motivoInv"]', 'Pedido e relato', 'O que o contratante quer saber e a história do problema.', { em: 'h2' }],
    ['[data-ajuda="objsInv"]', 'Objetivos do laudo', 'O que o laudo precisa responder. Escolha da lista ou escreva. A conclusão responde um por um.', { em: '.fld', novo: 1 }],
    ['[data-ajuda="sintoma"]', 'Triagem', 'Quando piora, onde aparece, desde quando. As respostas indicam as causas mais prováveis.', { em: 'h2' }],
  ] },
  't-ensaios': { g: 'esp', t: 'Investigação: ensaios e medições', h: '#/v/{inv}/ensaios', p: [
    ['#emais', 'Registrar ensaio', 'Teste, medição ou registro com instrumento. Cada um ganha um número e pode ser citado no laudo.'],
    ['[data-en]', 'Sugestões', 'Os ensaios que mais ajudam neste caso. Toque no nome para ver para que serve.', { em: '.cat-l, .cat, div' }],
  ] },
  't-ensaio': { g: 'esp', t: 'Investigação: um ensaio', h: '#/v/{inv}/ensaios/{ens}', p: [
    ['#ecomo', 'Como fazer', 'O passo a passo do ensaio e os cuidados para o resultado valer.'],
    [['main h2', /Leituras/], 'Leituras', 'Um valor por ponto. Escreva onde fica cada um, para poder repetir depois.', { mais: 1 }],
    ['main .md-d', 'Desenho das leituras', 'O app desenha o que foi medido e calcula: quanto a água baixa por dia, a diferença de nível ou o caimento. Sai no laudo.', N],
    [['main .fld', /^Resultado/], 'Resultado', 'O que o ensaio mostrou, sem concluir a causa ainda.'],
    ['main [data-mul]', 'Fichas ligadas', 'Marque os problemas que este ensaio ajuda a explicar.', { em: '.chips' }],
  ] },
  't-causas': { g: 'esp', t: 'Investigação: causas', h: '#/v/{inv}/causas', p: [
    ['[data-alvo="hip"]', 'Causas em análise', 'Cada causa é uma hipótese. Marque o que reforça e o que enfraquece, pelo que foi visto no local.'],
    ['.cats', 'Combinam com o relato', 'Sugestões do app pelas respostas da triagem. Toque para incluir na análise.'],
    ['#hmais', 'Outra causa', 'Escolha na lista ou escreva com as suas palavras.'],
    ['[data-ajuda="causasInv"]', 'Quando confirmar', '"Confirmada" exige prova, como um ensaio. Sem ela, use "Provável" ou deixe em aberto.'],
  ] },
  't-terapia': { g: 'esp', t: 'Investigação: recuperação', h: '#/v/{inv}/terapia', p: [
    ['[data-ajuda="efeito"]', 'Medida imediata', 'O que fazer já, antes do reparo: fechar um registro, isolar uma área.', { em: 'h2' }],
    ['[data-alvo="trs"]', 'Sequência de recuperação', 'Os reparos na ordem certa: primeiro a causa, depois o dano.'],
    ['#tbusca', 'Procurar outro tratamento', 'A lista de reparos do app, com etapas e cuidados.'], MAT,
    ['[data-ajuda="naoRec"]', 'Reparos não recomendados', 'O que parece resolver e só esconde o problema.', { em: 'h2' }],
  ] },
  't-conc-inv': { g: 'esp', t: 'Investigação: conclusão', h: '#/v/{inv}/conc', p: [
    ['[data-ajuda="respObj"]', 'Resposta de cada objetivo', 'O app sugere um texto com o que foi medido e concluído. Leia, ajuste e complete o que ficou em branco.', { em: 'h2', novo: 1 }],
    ['[data-ajuda="quesitos"]', 'Quesitos', 'Perguntas que o cliente ou o advogado pediu para responder. Sem perguntas, deixe vazio.', { em: 'h2' }],
    ['[data-ajuda="concTec"]', 'Conclusão do laudo', 'O texto se monta com os dados do laudo. Se você editar, o app para de atualizar e avisa.', { em: 'h2' }],
  ] },
  't-negocio': { g: 'esp', t: 'Compra: negócio e histórico', h: '#/v/{compra}/negocio', p: [
    ['main [data-op="compra.fase"]', 'O negócio', 'Em que pé está a compra. Muda o texto dos passos antes de assinar.', { em: '.chips' }],
    [['main .fld', /preocupa/], 'O que preocupa', 'Escreva com as palavras do comprador. O laudo precisa responder a isso.'],
    ['[data-ajuda="histCompra"]', 'Histórico informado', 'O que o vendedor contou. Sai no laudo como informação recebida, com o nome de quem informou.', { em: 'h2' }],
  ] },
  't-confronto': { g: 'esp', t: 'Compra: documentos e áreas', h: '#/v/{compra}/confronto', p: [
    ['[data-alvo="docsrec"]', 'Documentos recebidos', 'Marque os que você viu. O laudo diz o que foi e o que não foi conferido.'],
    ['[data-alvo="areas"]', 'Áreas', 'Escreva a da matrícula, a do IPTU e a da planta. O app compara com o que você mediu.', { mais: 1 }],
    ['[data-alvo="conf"]', 'Diferenças encontradas', 'Parede retirada, cômodo fora da planta, área a mais. Cada uma pode virar uma ficha.'],
  ] },
  't-reparos': { g: 'esp', t: 'Compra: reparos', h: '#/v/{compra}/reparos', p: [
    ['main h2', 'Quando fazer', 'As ocorrências separadas por urgência: antes de ocupar, no primeiro ano ou sem pressa.', { mais: 1 }],
    [['main h2', /Situação de cada sistema/], 'Cada sistema', 'Um resumo de elétrica, água, estrutura e acabamentos, para o comprador entender rápido.', { mais: 1 }], MAT,
  ] },
  't-limites': { g: 'esp', t: 'Compra: o que não foi verificado', h: '#/v/{compra}/limites', p: [
    ['main h2', 'O que não foi verificado', 'O app já traz o que ficou sem resposta no checklist. Complete com o que não deu para testar.', { mais: 1 }],
    ['#vmais', 'Acrescentar', 'Diga o que ficou de fora, por que e como completar depois.'],
  ] },
  't-mudancas': { g: 'esp', t: 'Compra: mudanças pretendidas', h: '#/v/{compra}/mudancas', p: [
    ['main .fld', 'O que o comprador quer fazer', 'Derrubar uma parede, trocar o piso, instalar ar-condicionado.'],
    ['main [data-op]', 'Dá para fazer?', 'Viável, viável com condições ou não recomendada, e o que cada uma exige.', { em: '.chips' }],
  ] },
  't-conc-compra': { g: 'esp', t: 'Compra: passos e conclusão', h: '#/v/{compra}/conc', p: [
    ['[data-ajuda="passosCompra"]', 'Antes de assinar', 'O que pedir ao vendedor e ao condomínio. Marque os que valem para este caso.', { em: 'h2' }],
    ['[data-ajuda="concTec"]', 'Conclusão do laudo', 'O texto se monta com os dados do laudo. Se você editar, o app para de atualizar e avisa.', { em: 'h2' }],
  ] },
  't-entrega': { g: 'esp', t: 'Locação: chaves e medidores', h: '#/v/{loc}/entrega', p: [
    ['[data-ck]', 'Chaves e controles', 'Conte cada tipo. Na saída, escreva quantas voltaram: o app mostra o que falta.', { em: '.chv' }],
    ['[data-cm]', 'Acrescentar', 'Toque no que existe no imóvel: portão, cartão de acesso, caixa de correio.', { em: '.chips' }],
    [['main label.btn', /Fotografar as chaves/], 'Foto das chaves', 'Todas juntas, em uma foto só. Evita dúvida depois.', { em: '.linha2' }],
    ['h2[data-alvo="medidores"]', 'Medidores', 'A leitura separa o consumo de quem sai e de quem entra. Fotografe o visor de perto.'],
    ['h2[data-alvo="capacidade"]', 'Capacidade instalada', 'Disjuntor geral, pontos de ar-condicionado, água e gás. É a dúvida mais comum em ponto comercial.'],
    CONCLUI(),
  ] },
  't-mudou': { g: 'esp', t: 'Locação: comparação com a entrada', h: '#/v/{locs}/mudou', p: [
    ['#verent', 'Vistoria de entrada', 'Abre a vistoria anterior, do jeito que foi entregue.'],
    ['.resumo-m', 'Resumo', 'Quantas mudanças de cada tipo. Os números vêm das fichas.'],
    ['main [data-rv]', 'O que já existia', 'Diga se cada ocorrência está igual, piorou ou foi reparada. Cada uma aceita foto nova.', { em: '.sts' }],
    [['main h2', /O que apareceu/], 'O que apareceu', 'As fichas abertas no checklist quando você marcou "Mudou".', { mais: 1 }],
    [['main h2', /Fotos por repetir/], 'Fotos por repetir', 'Locais com foto da entrada e sem a de agora. Toque para ir direto.', { mais: 1 }],
    CONCLUI(),
  ] },
  't-conc-loc': { g: 'esp', t: 'Locação: conclusão e ciência', h: '#/v/{loc}/conc', p: [
    ['[data-ajuda="concTec"]', 'Conclusão do laudo', 'O texto se monta com os dados do laudo. Se você editar, o app para de atualizar e avisa.', { em: 'h2' }],
    ['h2[data-alvo="ciencia"]', 'Ciência das partes', 'Mostra que cada pessoa recebeu o laudo. Assinar não quer dizer que ela concorda com tudo.'],
    [['main .bloco .fld', /[Rr]essalva/], 'Ressalva', 'O que a pessoa não aceita, com as palavras dela. Sai na folha de assinaturas.'],
    ['[data-ca]', 'Assinar na tela', 'Colha com o laudo pronto, antes de gerar o PDF final. Sem isso, a folha sai com a linha para assinar no papel.'],
    ['[data-cp]', 'Outra pessoa', 'Fiador, administradora ou representante de uma das partes.', { em: '.chips' }],
    CONCLUI(),
  ] },
  'v-materiais': { g: 'esp', t: 'Lista de materiais', h: '#/v/{mat}/materiais', p: [
    ['main details.mais', 'Materiais', 'Vêm dos tratamentos do laudo, sem marca. Toque em um para escrever a quantidade ou um produto de referência.'],
    ['#mcat', 'Material do catálogo', 'Acrescenta um item que o app já conhece, com o que pedir na compra.'],
    ['#moutro', 'Outro material', 'Para o que não está na lista do app.'],
    ['#menv', 'Compartilhar a lista', 'Envia o PDF. O nome do cliente não sai, porque a lista costuma ir para lojas.'],
  ] },
  't-assunto': { g: 'esp', t: 'Parecer: assunto e objetivo', h: '#/v/{par}/assunto', p: [
    [['main .fld', /^Assunto/], 'Assunto', 'Uma frase com o tema e o local. Vira o nome do trabalho na lista e sai na capa.'],
    [['main summary || main h2', /rocesso/], 'Processo judicial', 'Preencha só se o documento for para um processo: número, vara, partes e perito.'],
    ['[data-ajuda="objPar"]', 'Objetivo', 'O que o documento vai responder. O app sugere um texto pelo assunto.', { em: 'h2' }],
    ['[data-ajuda="limPar"]', 'Limites', 'O que ficou de fora e por quê. Um por linha.', { em: 'h2' }],
  ] },
  't-cap': { g: 'esp', t: 'Parecer: capítulo', h: '#/v/{par}/cap/{cap}', p: [
    ['[data-tb]', 'Formatar', 'Subtítulo, lista e negrito. O PDF sai com a letra e o espaço do layout da empresa.', { em: '[role="toolbar"], .barra-t, div' }],
    ['[data-alvo="fotos"]', 'Fotos do capítulo', 'Acrescente as fotos e cite no texto. O número muda sozinho se a ordem mudar.'],
    [['main a.btn', /Próximo capítulo/], 'Próximo capítulo', 'Segue a ordem do documento.'],
  ] },
  't-ques': { g: 'esp', t: 'Parecer: quesitos', h: '#/v/{ques}/cap/{capq}', p: [
    ['main details', 'Quesito', 'Copie a pergunta como foi escrita e responda logo abaixo. O app numera e separa por quem perguntou.'],
    [['main button', /Colar/], 'Colar vários', 'Cole todas as perguntas de uma vez e o app separa uma por uma.'],
    ['#qmais', 'Um quesito', 'Abre um espaço em branco para mais uma pergunta e a resposta.'],
  ] },
  't-refs': { g: 'esp', t: 'Parecer: normas e documentos', h: '#/v/{par}/refs', p: [
    ['[data-alvo="docs"]', 'Documentos analisados', 'Um por linha, com a data. Mostra em que o parecer se baseou.'],
    ['[data-alvo="refs"]', 'Normas e referências', 'Escreva só o número da NBR: o app completa o ano e o título.'],
  ] },
  't-conc-par': { g: 'esp', t: 'Parecer: conclusão', h: '#/v/{par}/conc', p: [
    ['[data-tb]', 'Formatar', 'Subtítulo, lista e negrito. O PDF sai com a letra do layout da empresa.', { em: '[role="toolbar"], .barra-t, div' }],
    ['main [data-c], main [contenteditable], main textarea', 'Conclusão', 'Responda ao objetivo em linguagem direta. Quem tem pressa lê só esta parte.'],
  ] },

  // ---------- editores de tela cheia ----------
  'e-croqui': { g: 'edi', t: 'Desenhar o croqui', p: [
    ['.ferr', 'Ferramentas', 'Em "Desenhar" ficam as paredes, as portas e as escadas. Em "Modificar", aparar, estender, unir, copiar e girar. "Selecionar" move ou muda o que já foi desenhado.'],
    ['.an-tela', 'Área de desenho', 'Arraste para desenhar. Com dois dedos, você aproxima e move a folha. A caneta desenha mesmo com a mão apoiada.'],
    ['#dbprox', 'Cômodo por medidas', 'Digite a largura e o comprimento e o app desenha o cômodo pronto.'],
    ['.an-rb', 'Elementos e opções', 'Portas, janelas, móveis, cotas e espessura das paredes.'],
    ['#du', 'Desfazer', 'Volta o último traço. Ao lado, refazer.'],
    ['#dok', 'Salvar', 'Guarda o desenho no laudo. Dá para abrir de novo e continuar.'],
  ] },
  'e-foto': { g: 'edi', t: 'Marcar a foto', p: [
    ['.ferr', 'Ferramentas', 'Seta e círculo mostram o problema. "Ocultar" borra um rosto, uma placa ou um documento.'],
    ['.an-tela', 'Desenhar na foto', 'Arraste sobre a foto. Para mudar uma forma pronta, segure o dedo nela.'],
    ['.an-rb || .an-cores', 'Cor e espessura', 'O vermelho aparece bem em quase todo material. Aqui também ficam o traço e o preenchimento.'],
    ['#nok', 'Concluir', 'A foto original continua guardada. A marcação pode ser refeita quando quiser.'],
  ] },
  'e-enquadrar': { g: 'edi', t: 'Enquadrar a foto', p: [
    ['.an-tela', 'Recorte', 'Arraste o quadro para mover. Puxe os cantos para mudar o tamanho.'],
    ['.an-lado .chips', 'Proporção', 'Fotos com a mesma proporção ficam alinhadas no laudo.'],
    ['#eang', 'Endireitar', 'Corrige a foto torta. Logo abaixo, brilho e contraste para locais escuros.'],
    ['#eorig', 'Usar a original', 'Desfaz tudo e volta à foto como foi tirada.'],
  ] },
  'e-assinar': { g: 'edi', t: 'Assinar na tela', p: [
    ['.ass-area', 'Assine aqui', 'Com a caneta ou com o dedo. A espessura acompanha a pressão da caneta.'],
    ['.ferr', 'Traço', 'Cor, espessura e apagar.'],
    ['#asalva', 'Assinatura salva', 'Usa a que está guardada em Empresa, sem desenhar de novo.'],
    ['#aok', 'Usar esta assinatura', 'Coloca a assinatura no documento. É uma imagem: para ter validade digital, assine também pelo gov.br.'],
  ] },
  'e-marcar': { g: 'edi', t: 'Marcar na planta', p: [
    ['#tcp', 'Toque no lugar do problema', 'O número da ficha fica marcado neste ponto e sai no croqui do laudo.'],
    ['#tcx', 'Fechar', 'Sai sem mudar a marcação.'],
  ] },

  // ---------- empresa ----------
  empresa: { g: 'emp', t: 'Empresa', h: '#/empresa', p: [
    [['main a.cartao', /Dados, logo/], 'Dados e logo', 'O nome, os contatos, as cores e a apresentação que saem em todos os documentos.'],
    [['main a.cartao', /equipe/], 'Equipe', 'Quem assina, com o registro profissional e a assinatura guardada.'],
    [['main a.cartao', /Layout/], 'Layout do laudo', 'A aparência do PDF. Escolha um modelo pronto ou copie e ajuste.'],
    [['main a.cartao', /Normas/], 'Normas citadas', 'O ano e o título de cada norma, para atualizar quando sair uma edição nova.'],
    [['main a.cartao', /^Usuários/], 'Usuários', 'Quem entra no app, o que cada pessoa abre e até quando.', { novo: 1 }],
    [['main a.cartao', /Login e conta online|Minha conta/], 'Login e conta online', 'Cada pessoa entra com a própria senha, e os aparelhos ficam com os mesmos dados.', { novo: 1 }],
  ] },

  'emp-dados': { g: 'emp', t: 'Dados, logo e cores', h: '#/empresa/dados', p: [
    ['main .fld', 'Nome da empresa', 'Do jeito que deve aparecer no laudo.'],
    [['main h2', /Para receber/], 'Para receber', 'Chave PIX e conta. Entram nas cobranças, no QR Code e na proposta. Confira com atenção.', { mais: 1 }],
    ['#tagt', 'Link do cartão', 'Com o nome da sua conta, o app cria o link de pagamento com o valor de cada serviço.', { em: '.fld, .cx' }],
    [['main h2', /Nota fiscal/], 'Nota fiscal', 'Ligue para o app lembrar de emitir a nota de cada recebimento.'],
    [['main h2', /Depois da entrega/], 'Depois da entrega', 'O endereço da página de avaliação da empresa e o que o app deve lembrar depois de cada laudo entregue.', { mais: 1, novo: 1 }],
    [['main label.btn, main button', /logo/i], 'Logo', 'Envie a imagem e o app sugere as cores do laudo a partir dela.', { em: 'label' }],
  ] },
  'emp-equipe': { g: 'emp', t: 'Equipe e assinaturas', h: '#/empresa/equipe', p: [
    ['main details || main .cx', 'Responsável técnico', 'O nome, o cargo e o registro no conselho. Saem em todos os laudos.'],
    ['main [data-g][open] [data-f="email"] || main [data-g]', 'E-mail da pessoa', e => `${e?.matches?.('[data-g]') ? 'Fica dentro do cartão da pessoa. ' : ''}Vai junto quando você cria o acesso dela em Usuários e quando marca uma reunião.`, { em: '.fld', novo: 1 }],
    ['main [data-assina] || main [data-g]', 'Assinatura', e => `${e?.matches?.('[data-g]') ? 'Também fica dentro do cartão. ' : ''}Desenhe uma vez e use nos próximos documentos.`],
    ['#enadd', 'Adicionar profissional', 'Quem faz a vistoria, se for outra pessoa. O nome aparece no laudo ao lado do responsável.'],
  ] },
  'emp-equip': { g: 'emp', t: 'Equipamentos', h: '#/empresa/equipamentos', p: [
    ['main details', 'Equipamento', 'Marca, modelo, foto e calibração. É o que sai na lista do laudo.'],
    ['main p', 'Sugestão automática', 'O laudo novo já vem com os equipamentos comuns naquele tipo de trabalho. Em cada um, dá para mudar essa escolha.'],
  ] },
  'emp-layout': { g: 'emp', t: 'Layout do laudo', h: '#/empresa/layout', p: [
    ['.lay-t', 'Modelos', 'Toque para ver as folhas de um laudo de exemplo.'],
    ['[data-copia]', 'Copiar e ajustar', 'Cria um modelo seu a partir deste. O original não muda.'],
    ['[data-pad]', 'Usar como padrão', 'Passa a valer para todos os laudos novos. Em um laudo só, a escolha fica em "Para emitir".'],
    ['#gnova', 'Grade de fotos', 'Desenhe um arranjo de fotos do seu jeito e use nas fichas.'],
  ] },
  'emp-layout-ed': { g: 'emp', t: 'Ajustar o layout', h: '', de: '#/empresa/layout', ate: '.fl', p: [
    ['main select', 'Prévia', 'Escolha um laudo de verdade para ver como fica.', { em: 'label, div' }],
    ['.fl', 'Folhas', 'Mudam na hora, a cada ajuste. Toque para ver de perto.'],
    ['main details', 'O que ajustar', 'Capa, folhas, cabeçalho, partes do laudo e fotos.'],
    ['#usar', 'Usar como padrão', 'Passa a valer para todos os laudos novos.'],
    ['#copiar', 'Copiar e ajustar', 'Os modelos prontos não mudam. Copie um para fazer o seu.'],
  ] },
  'emp-modelos': { g: 'emp', t: 'Modelos de ficha', h: '#/empresa/modelos', p: [
    ['main p', 'Textos para usar de novo', 'Quando uma ficha ficar com o texto do jeito que você gosta, toque em "Guardar como modelo" no fim dela.'],
    ['main [data-m]', 'Modelo guardado', 'Toque para mudar o texto ou excluir. Ele aparece nas fichas do mesmo item do checklist.'],
  ] },
  'emp-normas': { g: 'emp', t: 'Normas citadas', h: '#/empresa/normas', p: [
    ['#nq', 'Procurar', 'Pelo número ou por uma palavra do título.'],
    ['[data-nk]', 'Norma', 'Saiu edição nova? Toque para trocar o ano. Vale para os próximos PDFs.'],
    ['#nmais', 'Acrescentar', 'Inclua uma norma que não está na lista.'],
    ['#nconf', 'Conferência', 'Registra a data em que você conferiu as edições.'],
  ] },
  'emp-ia': { g: 'emp', t: 'Inteligência artificial', h: '#/empresa/ia', p: [
    ['main .chave || main .chk', 'Ligar ou desligar', 'Mostra ou esconde os botões de IA no app inteiro.'],
    ['[data-qual]', 'Ferramenta', 'A que você usa. O app copia o pedido, e quem cola e envia é você.', { em: '.chips' }],
    [['main h2', /O que vai/], 'O que vai e o que não vai', 'Nome, endereço, CPF, telefone e e-mail do cliente são trocados por marcas antes de copiar.', { mais: 1 }],
  ] },

  // ---------- login, usuários e empresas clientes ----------
  conta: { g: 'con', t: 'Minha conta', h: '#/conta', p: [
    ['main a[href="#/entrar/primeiro"]', 'Recebi um convite', 'O link do convite já abre na tela certa. No iPhone, instale o app antes e cole o link aqui.', { em: '.cx' }],
    [['main .cx a[href="#/conta/preparar"]', /os passos/], 'Vou preparar a conta', 'Uma pessoa faz isto uma vez, de preferência no computador. O app mostra cada passo.', { em: '.cx' }],
    ['#cteu', 'O seu acesso', 'Com que você entra e até quando vale. Aqui você troca a senha e acrescenta o e-mail ou o CPF.'],
    ['#cteq', 'Quem é você na equipe', 'Escolha o seu nome para o app saber quais serviços e tarefas são seus.'],
    ['#ctpode', 'O que você pode usar', 'São as partes que a gestão liberou para você. As outras não aparecem no app.'],
    ['main a.cartao[href="#/usuarios"]', 'Usuários', 'Quem entra no app, até quando e o que cada pessoa vê. Só a gestão abre esta parte.'],
    ['main a.cartao[href="#/conta/preparar"]', 'Conta online', 'O banco da conta, a tela de entrada para todos e as chaves da agenda do Google.'],
    ['#ctsit', 'Como estão os dados', 'Mostra a última conversa com a conta. O app se atualiza sozinho, sempre que há internet.'],
    ['#ctconf', 'Para conferir', 'Quando duas pessoas mudam o mesmo dado, o app fica com o mais novo e mostra aqui. Dá para trocar.'],
    ['#ctantes', 'Dados de antes do login', 'O que foi feito aqui sem login fica guardado à parte. Se for seu, junte ao seu acesso.'],
    ['#ctma', 'A sua agenda do Google', 'Cada pessoa liga a própria agenda e escolhe o que vai e o que aparece.'],
    ['#ctoutro', 'No celular e no tablet', 'Entre com o mesmo login e a mesma senha em cada aparelho.'],
    ['#ctfim', 'Sair', 'Use quando outra pessoa for entrar neste aparelho. Os seus dados voltam a abrir quando você entrar de novo.'],
  ] },
  usuarios: { g: 'con', t: 'Usuários', h: '#/usuarios', p: [
    ['main a[href$="/novo"]', 'Novo usuário', 'Inclua pelo e-mail ou pelo CPF. Você escolhe o prazo e cada parte do app que a pessoa vai usar.'],
    ['main .us-l', 'Quem tem acesso', 'Toque no nome para renovar o prazo, mudar o que a pessoa usa, mandar o convite ou bloquear.'],
    ['#usb', 'Procurar', 'Pelo nome ou pelo e-mail. Os botões embaixo separam quem está em dia e quem pede atenção.'],
    ['main a[href$="/historico"]', 'Histórico', 'Quem liberou, mudou ou tirou cada acesso, e quando.'],
  ] },
  'usuario-novo': { g: 'con', t: 'Liberar um acesso', h: '#/usuarios/novo', p: [
    ['#usd', 'Quem é', 'O e-mail ou o CPF é com o que a pessoa entra. Basta um dos dois.'],
    ['main [data-tp]', 'Tipo de acesso', 'O usuário vê só o que você liberar. Quem é da gestão vê tudo e também cuida dos usuários.', { em: '.cx' }],
    ['main [data-s="prz"]', 'Até quando', 'Uma semana, um mês ou a data que você quiser. Dá para renovar depois.'],
    ['main [data-mo]', 'Comece por um modelo', 'Cada modelo já liga um grupo de funções. Depois, ajuste uma por uma.', { em: '.chips' }],
    ['main [data-s="fn"] label.chave', 'Cada função', 'Ligue o que a pessoa vai usar. O que ficar desligado some do app dela.'],
    [['main [data-s="fn"] label.chave', /trabalho de todos/], 'O trabalho de quem', 'Desligada, a pessoa vê só o que criou e o que está no nome dela.'],
    ['#usok', 'Confira antes', 'O app mostra tudo o que a pessoa vai ver e o que não vai. O acesso só é liberado depois disso.'],
  ] },
  usuario: { g: 'con', t: 'Um usuário', h: '#/usuarios/{u}', p: [
    ['main a[href$="/acesso"]', 'O que pode usar', 'Ligue ou desligue funções. Antes de gravar, o app mostra o que muda para a pessoa.', { em: '.cx' }],
    ['main [data-fz="renovar"]', 'Prazo', 'Renove, mude a data ou deixe sem prazo. A pessoa é avisada 7 dias antes de vencer.'],
    ['main [data-fz="convite"]', 'Convite', 'Cria um código novo para a primeira entrada. Vale uma vez, por 7 dias.'],
    ['main [data-fz="senha"]', 'Esqueceu a senha', 'Cria um código para a pessoa fazer uma senha nova. Nenhum dado se perde.'],
    ['main [data-fz="bloquear"]', 'Bloquear', 'Fecha o acesso na próxima vez que o aparelho dela falar com a conta. Dá para liberar de novo.'],
    ['#ushi', 'Histórico deste usuário', 'Quem mudou o acesso dele, e quando.'],
  ] },
  empresas: { g: 'con', t: 'Empresas clientes', h: '#/empresas', p: [
    ['main a[href="#/empresas/nova"]', 'Nova empresa', 'Cadastre o cliente, o prazo e o que o plano tem. Ela começa vazia e separada da sua.'],
    ['main .emp-l:not(.us-casa)', 'As empresas', 'Quem pede atenção vem primeiro: acesso perto de vencer, vencido ou suspenso.'],
    ['main .us-casa', 'A sua empresa', 'O nome, o telefone e o e-mail dela aparecem para o cliente quando o acesso dele vence.'],
  ] },
  'empresa-nova': { g: 'con', t: 'Liberar uma empresa', h: '#/empresas/nova', p: [
    ['#emd', 'Os dados do cliente', 'O nome aparece no app dele. O CNPJ e o e-mail também servem para o gestor entrar.'],
    ['main [data-prz]', 'Prazo do acesso', 'Uma semana para experimentar, ou o tempo do plano contratado. Dá para renovar depois.', { em: '.cx' }],
    ['#emp', 'O que o plano tem', 'Tudo, ou só as funções que você escolher. O gestor dela não libera o que está fora do plano.'],
    ['#emg', 'Quem cuida da conta dela', 'Essa pessoa recebe o convite, cria a senha e inclui os outros usuários.'],
    ['#emok', 'Confira a empresa', 'O app mostra o resumo do acesso. Só depois você libera e manda o convite.'],
  ] },
  'empresa-uma': { g: 'con', t: 'Uma empresa cliente', h: '', de: '#/empresas', p: [
    ['main [data-fz="renovar"]', 'Renovar', 'O prazo novo conta a partir do vencimento atual. Dá para anotar o pagamento junto.'],
    ['main a[href$="/u"]', 'Usuários da empresa', 'Para ajudar o cliente: mandar o convite, criar um código de senha nova ou tirar alguém.'],
    ['main a[href$="/plano"]', 'Mudar o plano', 'As funções e o limite de pessoas. O app mostra o resumo antes de gravar.'],
    ['main [data-fz="suspender"]', 'Suspender', 'O app deixa de abrir para todos dessa empresa. Nada é apagado, e dá para reativar.'],
    ['main [data-fz="pagar"]', 'Pagamentos', 'O app não cobra nem recebe: aqui você anota o que a empresa pagou.', { em: '.cx' }],
    [['main h2', /^Uso/], 'Uso do app', 'Quantos entraram, quando usaram e quanto espaço ocupam. Os dados do cliente não aparecem para você.', { em: '.cx' }],
  ] },
  'conta-preparar': { g: 'con', t: 'Preparar a conta', h: '#/conta/preparar', p: [
    ['main [data-passo="1"]', 'O projeto no Supabase', 'É onde ficam os dados e as senhas da empresa. O plano gratuito serve para começar.'],
    ['main [data-passo="2"]', 'O endereço e a chave', 'Copie os dois do Supabase e cole aqui. O app confere se está tudo ligado.'],
    ['main [data-passo="3"]', 'O texto do banco', 'Escreva a empresa e as duas pessoas da gestão geral. O app monta o texto, e você só copia e cola.'],
    ['main [data-passo="4"]', 'Cada pessoa com a sua senha', 'Crie a sua aqui e mande o convite para a outra pessoa. Depois, inclua a equipe em Usuários.'],
    ['#prcasa', 'A entrada para todos', 'Com este arquivo publicado, o app pede a senha em qualquer aparelho, antes de abrir.'],
    ['main [data-passo="+"]', 'Agenda do Google', 'Opcional. Com as chaves guardadas, cada pessoa liga a própria agenda com um toque.'],
  ] },

  // ---------- cópia e aparelho ----------
  copia: { g: 'apa', t: 'Cópia de segurança', h: '#/copia', p: [
    ['[data-cp="tudo"]', 'Fazer a cópia completa', 'Junta trabalhos, clientes, serviços, financeiro, fotos e dados da empresa em um arquivo. Guarde no Google Drive ou no computador.'],
    [['main h2', /Cópia automática/], 'Cópia automática', 'No Android e no computador, o app pode gravar sozinho em uma pasta.', { mais: 1 }],
    [['main a', /Arquivar laudos/], 'Liberar espaço', 'Guarda as fotos dos laudos antigos fora do aparelho. O PDF e os dados ficam.'],
    [['main label.btn, main button', /arquivos da cópia/], 'Abrir uma cópia', 'Traz os trabalhos para este aparelho. Nada do que já está aqui é apagado.', { em: 'label' }],
  ] },
  arquivar: { g: 'apa', t: 'Arquivar laudos antigos', h: '#/copia/arquivar', p: [
    [['main h2', /Escolha e guarde/], 'Primeiro, guarde', 'Marque os laudos e salve o arquivo com as fotos fora do aparelho.', { mais: 1 }],
    [['main h2', /Confira e libere/], 'Depois, libere', 'O app compara foto por foto com o arquivo antes de apagar qualquer coisa.', { mais: 1 }],
  ] },
  excluidos: { g: 'apa', t: 'Excluídos', h: '#/excluidos', p: [
    ['main p', 'Trabalhos excluídos', 'Ficam aqui por 30 dias, com as fotos. Depois disso, são apagados de vez.'],
    ['[data-volta]', 'Recuperar', 'Devolve o trabalho para a lista, do jeito que estava.'],
  ] },
  aparelho: { g: 'apa', t: 'Este aparelho', h: '#/aparelho', p: [
    [['main h2', /confere sozinho/], 'O que o app confere', 'Espaço, fotos, PDF e uso sem internet. O que der problema vem com a explicação.', { mais: 1 }],
    ['#tdn', 'Conferir de novo', 'Repete os testes depois de mudar uma configuração.'],
    [['main h2', /você confere/], 'O que você confere', 'Caneta, câmera e envio de arquivos. Faça uma vez em cada aparelho antes de usar em um cliente.', { mais: 1 }],
    ['#tenv', 'Enviar o resultado', 'Manda um resumo, útil para pedir ajuda.'],
  ] },
};

// ---------- qual tutorial é o de cada tela ----------
const PAINEL = { recebimento: 'v-rec', obra: 'v-rec', areas: 'v-rec', cautelar: 'v-caut', inspecao: 'v-insp', patologia: 'v-inv', compra: 'v-compra', locacao: 'v-loc', parecer: 'v-par', croqui: 'v-croqui' };
const CONC = { inspecao: 't-conc-insp', patologia: 't-conc-inv', compra: 't-conc-compra', locacao: 't-conc-loc', parecer: 't-conc-par' };
// a agenda abre como a pessoa deixou da última vez (telasemana.js)
const daAgenda = c => { const q = c || (() => { try { return LS.getItem('fmm-agenda') || ''; } catch { return ''; } })(); return ['lista', 'mes', 'google'].includes(q) ? `agenda-${q}` : /^\d{4}-\d{2}$/.test(q) ? 'agenda-mes' : 'agenda'; };
export function telaDe(p, v = null) {
  const [a, b, c, d, e] = p, k = (() => {
    if (!a) return 'inicio';
    if (a === 'dia') return b === 'um' ? 'umporum' : 'dia';
    if (a === 'c') return !c ? 'cliente' : c === 'imoveis' && d ? 'cli-imovel' : `cli-${c}`;
    if (a === 'gestao') return { servicos: 'servicos', novo: 'novoserv', agenda: daAgenda(c), financeiro: c === 'fixas' ? 'fixas' : 'financeiro', situacao: c ? `sit-${c}` : 'situacao', assessoria: 'predios', precos: c && c !== 's' ? `precos-${c}` : 'precos' }[b] || 'gestao';
    if (a === 's') return { proposta: 'serv-prop', valores: 'serv-val', tarefas: 'serv-tar', guia: 'serv-guia', visita: 'serv-vis', ia: 'serv-ia' }[c] || 'serv';
    if (a === 'a') return !c ? 'predio' : c === 'd' ? 'pr-demanda' : c === 'visitas' && d ? 'pr-visita' : `pr-${c}`;
    if (a === 'empresa') return !b ? 'empresa' : b === 'layout' && c ? 'emp-layout-ed' : b === 'equipamentos' ? 'emp-equip' : `emp-${b}`;
    if (a === 'copia') return b === 'arquivar' ? 'arquivar' : 'copia'; if (a === 'conta') return b ? `conta-${b}` : 'conta';
    if (a === 'empresas' && c !== 'u') return !b ? 'empresas' : b === 'nova' || c === 'plano' ? 'empresa-nova' : c ? '' : 'empresa-uma';
    if (a === 'usuarios' || a === 'empresas') { const [x, y] = a === 'usuarios' ? [b, c] : [d, e]; return !x ? 'usuarios' : x === 'novo' || y === 'acesso' ? 'usuario-novo' : x === 'historico' || y ? '' : 'usuario'; }
    if (a !== 'v') return a;
    if (!v) return ''; if (v.arq) return 'v-arq'; const t = v.tipoLaudo; if (t === 'croqui' || !c) return PAINEL[t];
    if (c === 'dados') return t === 'parecer' ? 'v-dados-par' : 'v-dados';
    if (c === 'a') return e === 'gerais' ? 'v-gerais' : t === 'locacao' ? 'v-amb-loc' : 'v-amb';
    if (c === 'nc') return t === 'locacao' ? 'v-nc-loc' : ['inspecao', 'patologia', 'compra'].includes(t) ? 'v-nc-tec' : 'v-nc';
    if (c === 'ia') return { nc: 'v-ia', laudo: 'v-ia-conf', mensagem: 'v-ia-msg' }[d] || ''; if (c === 'fotosobra') return 'v-fotos'; if (c === 'conc') return CONC[t]; if (c === 'ensaios') return d ? 't-ensaio' : 't-ensaios';
    if (c === 'cap') return v.parecer?.caps?.find(x => x.id === d)?.k === 'ques' ? 't-ques' : 't-cap';
    return TUT[`v-${c}`] ? `v-${c}` : `t-${c}`;
  })();
  return TUT[k] ? k : '';
}

// ---------- endereço de uma tela para mostrar o tutorial: o registro mais recente que tenha aquela parte ----------
const DE_TIPO = { rec: ['recebimento', 'obra', 'areas'], caut: ['cautelar'], insp: ['inspecao'], inv: ['patologia'], compra: ['compra'], loc: ['locacao'], par: ['parecer'], croqui: ['croqui'], tec: ['inspecao', 'patologia', 'compra'], predio: ['inspecao', 'areas'], ques: ['parecer'] };
const COMUM = v => !['croqui', 'parecer'].includes(v.tipoLaudo), amb1 = v => v.ambientes?.find(a => a.tipo !== 'G' && a.tipo !== 'P')?.id, comMat = v => v.invest?.trs?.length || v.ncs?.some(n => n.tec?.trs?.length);
const DO_SERV = { 'serv-vis': s => ['visita', 'orient'].includes(s.tipo), 'serv-guia': s => !['pericia', 'assist'].includes(s.tipo) };   // telas que só alguns serviços têm
// D: { trabs, clientes, servicos, lancamentos, demandas, visitas }, cada lista do mais recente para o mais antigo. Entre os registros que servem, prefere um que tenha o que o tutorial mostra
export function endereco(k, D) {
  let h = TUT[k]?.h; if (!h || !h.includes('{')) return h || '';
  const usa = x => h.includes(`{${x}}`), vivos = D.trabs.filter(v => !v.arq), troca = o => Object.entries(o).every(([c, x]) => { if (!usa(c)) return true; if (!x) return false; h = h.replaceAll(`{${c}}`, x); return true; });
  if (h.startsWith('#/v/')) {
    const tipo = h.match(/^#\/v\/\{(\w+)\}/)[1], simples = tipo === 'v' && (usa('amb') || usa('nc')), l = vivos.filter(v => (DE_TIPO[tipo] ? DE_TIPO[tipo].includes(v.tipoLaudo) : tipo === 'locs' ? v.tipoLaudo === 'locacao' && v.loc?.fase === 'sai' && v.loc.ent : tipo === 'mat' ? comMat(v) : simples ? COMUM(v) && v.tipoLaudo !== 'locacao' : tipo === 'emitido' ? v.emitidoEm && COMUM(v) : tipo === 'rev' ? v.revisao !== 'R00' && v.revistoria : COMUM(v)));
    const v = l.find(x => (!usa('amb') || amb1(x)) && (!usa('nc') || (x.ncs?.length && !DE_TIPO.tec.includes(x.tipoLaudo))) && (!usa('nct') || x.ncs?.length) && (!usa('ens') || x.invest?.ens?.length) && (!usa('cap') || x.parecer?.caps?.some(c => c.k === 'txt')) && (!usa('capq') || x.parecer?.caps?.some(c => c.k === 'ques')));
    return v && troca({ [tipo]: v.id, amb: amb1(v), nc: v.ncs?.[0]?.id, nct: (v.ncs?.find(n => n.mud?.k) || v.ncs?.[0])?.id, ens: v.invest?.ens?.[0]?.id, cap: v.parecer?.caps?.find(c => c.k === 'txt')?.id, capq: v.parecer?.caps?.find(c => c.k === 'ques')?.id }) ? h : '';
  }
  if (usa('a')) { const s = D.servicos.find(x => x.tipo === 'assess' && (!usa('d') || D.demandas.some(y => y.servicoId === x.id)) && (!usa('i') || D.visitas.some(y => y.servicoId === x.id))) || null; return s && troca({ a: s.id, d: D.demandas.find(y => y.servicoId === s.id)?.id, i: D.visitas.find(y => y.servicoId === s.id)?.id }) ? h : ''; }
  const melhor = (l, f) => l.find(f) || l[0];
  if (usa('u')) return troca({ u: melhor(D.usuarios || [], p => p.ativo && p.tem && !p.geral)?.id }) ? h : '';
  if (usa('s')) return troca({ s: melhor(D.servicos.filter(x => x.tipo !== 'assess' && (!DO_SERV[k] || DO_SERV[k](x))), x => (k === 'serv-val' ? D.lancamentos.some(y => y.servicoId === x.id && !y.pago && !y.naEntrega) : k === 'serv-prop' ? x.valor && x.etapa === 'proposta' : x.etapa === 'fechado'))?.id }) ? h : '';
  const c = melhor(D.clientes.filter(x => !x.arquivado && (!usa('e') || x.edifs?.length)), x => (k === 'cli-laudos' ? D.trabs.some(v => v.clienteId === x.id) : k === 'cli-servicos' ? D.servicos.some(s => s.clienteId === x.id) : k !== 'cli-contatos' || x.contatos?.length));
  return c && troca({ c: c.id, e: c.edifs?.[0]?.id }) ? h : '';
}
