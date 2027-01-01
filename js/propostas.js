// Textos-padrão da proposta, por tipo de serviço. São um ponto de partida: a empresa troca em Gestão › Preços › Textos da proposta, e cada proposta pode ser ajustada sozinha.
import * as cfg from './config.js';
import { nomeNorma, OUTRAS } from './normas.js';
import { tipoServ, ehVisita, brl, n1, r2, hojeISO } from './gestao.js';
import * as K from './cartao.js';

const ART = 'ART do serviço, registrada no CREA.', PDF = 'em PDF, assinado, com fotos';
const SEM_REPARO = 'Projeto, orçamento, execução ou fiscalização dos reparos.', SEM_ABRIR = 'Ensaios de laboratório, retirada de amostras e abertura de paredes, pisos ou forros. Se algum for necessário, o laudo indica e o orçamento é feito à parte.';
const SEM_ABRIR_P = SEM_ABRIR.replace('o laudo', 'o parecer'), OCULTOS = 'Defeitos ocultos, que só aparecem com o uso ou com a abertura de paredes e pisos.';
const RETORNO = 'Nova vistoria depois dos reparos, que pode ser contratada à parte.', ACESSO = 'Acesso liberado aos locais, com alguém para abrir e acompanhar.', LUZ = 'Água e energia ligadas no dia, para os testes de funcionamento.';
const ETAPAS = ['Aceite da proposta e envio dos documentos', 'Vistoria no local', 'Análise das informações', 'Elaboração e revisão do laudo', 'Entrega do laudo e da ART'];
const RECEB = {
  obj: 'Verificar as condições de entrega do imóvel antes do recebimento, compará-las com o memorial descritivo e com as normas técnicas, e emitir laudo técnico com as não conformidades encontradas.',
  inc: ['Vistoria de todos os ambientes, item por item: pisos, paredes, forros, esquadrias, bancadas, louças e metais.', 'Testes de uso de tomadas, interruptores, disjuntores, torneiras, descargas e ralos, quando houver água e energia.', 'Medição dos ambientes e comparação com a planta ou o memorial, se forem fornecidos.', 'Registro fotográfico de cada não conformidade, com local exato e norma de referência.'],
  nao: [OCULTOS, 'Revisão dos projetos e dos cálculos de estrutura e de fundação.', 'Negociação com a construtora.', RETORNO],
  ent: [`Laudo técnico de vistoria ${PDF}.`, 'Planilha para acompanhar os reparos da construtora.', ART], prec: ['Memorial descritivo, planta e manual do proprietário.', 'Data combinada com a construtora para a vistoria.', LUZ], normas: [13752, 15575, 17170, 14037],
};
export const TEXTOS = {
  insp: {
    obj: 'Inspecionar a edificação para avaliar o estado de conservação, o uso e a manutenção dos seus sistemas, e emitir laudo técnico com as irregularidades classificadas por prioridade e as recomendações para cada uma.',
    inc: ['Análise dos documentos do prédio: projetos, licenças, contratos e registros de manutenção.', 'Conversa com o síndico, o zelador ou quem cuida da manutenção, sobre o histórico do prédio.', 'Vistoria das áreas comuns e dos sistemas acessíveis: estrutura, vedações, revestimentos, impermeabilização, cobertura, esquadrias e instalações.', 'Classificação das anomalias e falhas, com ordem de prioridade.', 'Avaliação da manutenção e do uso da edificação.'],
    nao: ['Interior das unidades privativas, exceto as que forem combinadas nesta proposta.', SEM_ABRIR, 'Testes que dependem de empresa habilitada, como os de elevadores, gás e para-raios.', SEM_REPARO],
    ent: [`Laudo técnico de inspeção predial ${PDF}.`, 'Plano de ação em planilha, com prioridades e prazos sugeridos.', ART], prec: ['Documentos do prédio, conforme a lista que enviaremos.', 'Acesso à cobertura, aos reservatórios, às casas de máquinas e aos medidores.', 'Uma pessoa que conheça o prédio para acompanhar a vistoria.'], normas: [16747, 5674, 14037, 'IBAPE Nacional'],
    et: ['Aceite da proposta e envio dos documentos', 'Análise dos documentos e conversa inicial', 'Vistoria no local', 'Classificação e definição das prioridades', 'Elaboração e revisão do laudo', 'Entrega do laudo e da ART'],
  },
  receb: RECEB,
  areas: { ...RECEB, obj: 'Verificar as condições de entrega das áreas comuns antes do recebimento pelo condomínio, compará-las com o memorial descritivo, os projetos e as normas técnicas, e emitir laudo técnico com as não conformidades encontradas.',
    inc: ['Vistoria das áreas comuns: circulações, garagem, lazer, fachadas, cobertura e casas de máquinas.', 'Verificação visual e de uso dos sistemas do prédio: elétrica, hidráulica, incêndio, bombas e reservatórios.', 'Conferência dos documentos que a construtora deve entregar ao condomínio.', 'Registro fotográfico de cada não conformidade, com local exato e norma de referência.'],
    prec: ['Memorial descritivo, projetos e manual das áreas comuns.', 'Acesso à cobertura, aos reservatórios, às casas de máquinas e aos medidores.', LUZ] },
  obra: { ...RECEB, obj: 'Verificar a obra concluída antes do recebimento, compará-la com o contrato, o projeto e as normas técnicas, e emitir laudo técnico com as não conformidades encontradas.',
    nao: [OCULTOS, 'Medição de serviços para pagamento da empresa executora.', 'Revisão dos projetos e dos cálculos de estrutura e de fundação.', RETORNO], prec: ['Contrato da obra, projeto e memorial descritivo.', 'Lista dos serviços executados.', LUZ], normas: [13752, 15575, 17170] },
  caut: {
    obj: 'Registrar o estado dos imóveis vizinhos antes do início da obra, com fotos, medidas e localização das anomalias que já existem, e emitir um laudo para cada imóvel.',
    inc: ['Vistoria externa e interna de cada imóvel, com autorização do morador.', 'Registro das anomalias existentes: local, tipo, medidas e fotos.', 'Croqui com a posição das anomalias.', 'Assinatura de quem acompanhou a vistoria, quando concordar.'],
    nao: ['Investigação da causa das anomalias.', 'Acompanhamento da obra e monitoramento de fissuras, que podem ser contratados à parte.', 'Interior de imóvel em que o acesso for negado: nesse caso, o laudo registra a tentativa e o que se vê de fora.', 'Projeto ou cálculo de contenção e escoramento.'],
    ent: ['Um laudo técnico para cada imóvel, em PDF, assinado, com fotos e croqui.', ART], prec: ['Projeto ou descrição da obra e data prevista de início.', 'Lista dos imóveis vizinhos, com contato dos moradores.', 'Aviso aos vizinhos sobre a visita.'], normas: [13752, 'IBAPE/SP'],
    et: ['Aceite da proposta e lista dos imóveis', 'Agendamento com os vizinhos', 'Vistorias', 'Elaboração e revisão dos laudos', 'Entrega dos laudos e da ART'],
  },
  invest: {
    obj: 'Investigar as manifestações patológicas informadas (como fissuras, infiltrações e desplacamentos), apurar as causas e emitir laudo técnico com as recomendações de reparo.',
    inc: ['Levantamento do histórico: idade, reformas, reparos anteriores e quando o problema começou.', 'Vistoria com mapeamento, medição e fotos das manifestações.', 'Verificações no local com instrumentos, como umidade, temperatura e abertura de fissuras.', 'Análise das causas possíveis, com o que confirma ou descarta cada uma.'],
    nao: [SEM_ABRIR, 'Projeto de recuperação ou de reforço estrutural.', 'Execução e fiscalização dos reparos.', 'Problemas fora dos locais combinados nesta proposta.'],
    ent: [`Laudo técnico de investigação ${PDF}, com as causas, o grau de certeza de cada uma e as recomendações.`, ART], prec: ['Projetos e registros de reformas e reparos, se houver.', 'Fotos antigas do problema, se houver.', ACESSO], normas: [13752, 16747, 15575],
    et: ['Aceite da proposta e envio do histórico', 'Vistoria e medições no local', 'Análise das causas', 'Elaboração e revisão do laudo', 'Entrega do laudo e da ART'],
  },
  auto: {
    obj: 'Vistoriar a edificação para atender à lei municipal de vistoria periódica e emitir o laudo exigido, com as condições de conservação e segurança e as recomendações.',
    inc: ['Análise dos documentos do prédio e das exigências da lei do município.', 'Vistoria das áreas comuns, da fachada e dos sistemas acessíveis.', 'Classificação das irregularidades, com ordem de prioridade.'],
    nao: ['Interior das unidades privativas, exceto as que forem combinadas nesta proposta.', SEM_ABRIR, 'Taxas municipais e protocolo na prefeitura, salvo se combinado.', SEM_REPARO],
    ent: ['Laudo técnico em PDF, assinado, no conteúdo que a lei municipal exige.', 'Plano de ação em planilha, com prioridades e prazos sugeridos.', ART], prec: ['Notificação da prefeitura, se houver.', 'Documentos do prédio, conforme a lista que enviaremos.', 'Acesso à cobertura, aos reservatórios, às casas de máquinas e aos medidores.'], normas: [16747, 5674, 14037],
  },
  compra: {
    obj: 'Avaliar o estado de conservação do imóvel usado antes da compra e emitir laudo técnico com os pontos de atenção que podem influenciar a decisão, a prioridade dos reparos e o que não foi possível verificar.',
    inc: ['Vistoria visual dos ambientes, das instalações aparentes e das áreas externas.', 'Procura de sinais de umidade, fissuras, reparos encobertos e problemas de segurança.', 'Comparação do que existe no imóvel com a matrícula, o IPTU e a planta, se forem fornecidos.', 'Lista dos reparos por prioridade, com o tamanho de cada serviço.', 'Relação do que não foi possível verificar e dos documentos que faltaram.'],
    nao: ['Avaliação do valor de mercado do imóvel.', 'Análise jurídica da matrícula, de dívidas e do contrato.', 'Recomendação de comprar ou de desistir da compra.', OCULTOS, SEM_ABRIR, 'Orçamento dos reparos.'],
    ent: [`Laudo técnico ${PDF}.`, 'Lista de reparos em planilha.', 'Conversa para tirar dúvidas depois da entrega.', ART], prec: ['Endereço e contato de quem mostra o imóvel.', 'Matrícula, IPTU, planta e documentos de reformas, se houver.', LUZ], normas: [13752, 16747, 15575],
    et: ['Aceite da proposta', 'Vistoria no imóvel', 'Elaboração e revisão do laudo', 'Entrega do laudo e conversa final'],
  },
  loc: {
    obj: 'Registrar o estado do imóvel na entrada ou na saída da locação, local por local, e emitir laudo técnico com fotos. Na saída, o laudo mostra o que mudou em relação à entrada.',
    inc: ['Vistoria de cada local: acabamentos, portas e janelas, instalações aparentes, louças, metais, móveis e equipamentos.', 'Testes de uso de luzes, tomadas, torneiras, descargas e ralos, quando houver água e energia.', 'Fotos de cada local e uma ficha, com foto, para cada defeito ou marca.', 'Relação das chaves e dos controles, e leitura dos medidores, com foto.', 'Na saída, comparação com a entrada e separação entre desgaste do uso, dano, alteração e o que já existia.', 'Página para as partes assinarem, com espaço para ressalva.'],
    nao: ['Definição de quem paga cada reparo: isso depende do contrato, da lei e do acordo entre as partes.', 'Orçamento, projeto ou execução dos reparos.', 'Investigação da causa dos problemas encontrados.', 'Cálculo de multa, de aluguel ou de indenização.', OCULTOS, 'Orientação jurídica.'],
    ent: [`Laudo técnico de vistoria ${PDF}.`, ART], prec: ['Contrato de locação e contato das partes.', 'Na saída, o laudo de entrada, se ele foi feito por outra empresa.', 'Imóvel vazio e limpo, de preferência, com todas as chaves no local.', LUZ], normas: [13752, 'Lei 8.245/1991'],
    et: ['Aceite da proposta', 'Vistoria no imóvel', 'Elaboração e revisão do laudo', 'Entrega do laudo e ciência das partes'],
  },
  parecer: {
    obj: 'Analisar a questão técnica apresentada pelo contratante e emitir parecer técnico fundamentado, com a resposta e as recomendações.',
    inc: ['Estudo do histórico, das fotos e dos documentos enviados.', 'Vistoria no local, com fotos e medições, quando combinada nesta proposta.', 'Análise técnica com base nas evidências, nos documentos e nas normas.', 'Conclusão em linguagem clara, com o que fazer depois.'],
    nao: ['Questões novas depois da entrega, que são combinadas à parte.', SEM_ABRIR_P, SEM_REPARO, 'Orientação jurídica.'],
    ent: [`Parecer técnico ${PDF}.`, ART], prec: ['A dúvida por escrito, com o histórico do problema.', 'Projetos, documentos e fotos sobre o assunto, se houver.', ACESSO], normas: [13752],
    et: ['Aceite da proposta e envio dos documentos', 'Estudo do caso', 'Vistoria, se combinada', 'Análise e elaboração do parecer', 'Entrega do parecer e da ART'],
  },
  const: {
    obj: 'Registrar o estado do imóvel na data da vistoria, com descrição, medidas e fotos do que for encontrado, e emitir laudo de constatação.',
    inc: ['Vistoria visual dos locais combinados.', 'Registro fotográfico de cada ponto, com local exato e medidas.', 'Descrição objetiva do que foi encontrado.', 'Relação do que não foi possível examinar, com o motivo.'],
    nao: ['Investigação das causas, definição de responsáveis e indicação de reparos.', SEM_ABRIR, 'Avaliação do valor do imóvel ou dos danos.', 'Nova vistoria para comparar o estado do local, que pode ser contratada à parte.'],
    ent: [`Laudo de constatação ${PDF}.`, ART], prec: ['Lista dos locais e dos pontos que precisam ser registrados.', ACESSO], normas: [13752],
    et: ['Aceite da proposta', 'Vistoria no local', 'Elaboração e revisão do laudo', 'Entrega do laudo e da ART'],
  },
  pericia: {
    obj: 'Realizar perícia de engenharia sobre os fatos descritos pelo contratante e emitir laudo pericial fundamentado, com resposta aos quesitos apresentados.',
    inc: ['Estudo dos documentos e dos quesitos.', 'Vistoria no local, com registro fotográfico e medições.', 'Análise técnica, com fundamentação em normas e na literatura.', 'Resposta aos quesitos recebidos até a vistoria.'],
    nao: ['Quesitos novos, esclarecimentos e audiências depois da entrega, que são combinados à parte.', SEM_ABRIR, 'Orientação jurídica.'],
    ent: ['Laudo pericial em PDF, assinado, com fotos e anexos.', ART], prec: ['Cópia dos documentos ou do processo.', 'Quesitos por escrito.', ACESSO], normas: [13752],
    et: ['Aceite da proposta e envio dos documentos', 'Estudo dos documentos e quesitos', 'Vistoria e medições', 'Análise e resposta aos quesitos', 'Entrega do laudo e da ART'],
  },
  assist: {
    obj: 'Atuar como assistente técnico da parte contratante no processo judicial, do estudo dos autos ao parecer sobre o laudo do perito.',
    inc: ['Estudo do processo e das questões técnicas.', 'Elaboração dos quesitos, em conjunto com o advogado.', 'Acompanhamento da vistoria do perito do juízo.', 'Parecer técnico sobre o laudo pericial.'],
    nao: ['Honorários do perito do juízo e custas do processo.', 'Orientação jurídica e atos próprios do advogado.', 'Recursos, novas perícias e audiências, que são combinados à parte.'],
    ent: ['Quesitos e parecer técnico em PDF, assinados.', ART], prec: ['Cópia integral do processo.', 'Contato do advogado e aviso imediato dos prazos do juiz.'], normas: [13752, 'Lei 13.105/2015 – Código de Processo Civil, arts. 464 a 480 (prova pericial)'],
    et: ['Aceite da proposta e estudo do processo', 'Quesitos', 'Acompanhamento da perícia', 'Parecer sobre o laudo do perito'],
  },
  assess: {
    obj: 'Dar apoio técnico mensal ao condomínio nas decisões sobre manutenção, reformas e contratação de obras.',
    inc: ['Visita técnica mensal às áreas comuns.', 'Acompanhamento do plano de manutenção e dos vencimentos de documentos.', 'Análise dos planos de reforma das unidades.', 'Descrição dos serviços a contratar e comparação técnica das propostas recebidas.'],
    nao: ['Laudos, projetos e responsabilidade técnica por obras, que são contratados à parte.', 'Atendimento de emergência.', 'Pagamento de fornecedores e gestão administrativa do condomínio.'],
    ent: ['Relatório técnico mensal em PDF.', ART], prec: ['Documentos do prédio e contratos de manutenção.', 'Uma pessoa de contato no condomínio.'], normas: [5674, 16280, 14037],
    et: ['Aceite da proposta e reunião inicial', 'Levantamento dos documentos', 'Visita e relatório de cada mês'],
  },
  visita: {
    obj: 'Conhecer o local e o problema antes de propor o serviço, para que a proposta seguinte tenha o escopo, o prazo e o valor adequados ao caso.',
    inc: ['Conversa antes da visita, por telefone ou mensagem, sobre o que está acontecendo e o que já foi feito.', 'Visita ao local, com duração prevista de até 2 horas.', 'Reconhecimento dos pontos indicados, das condições de acesso e do que será necessário para o serviço.', 'Fotos dos pontos principais, para o planejamento.'],
    nao: ['Emissão de laudo, parecer ou relatório técnico.', 'Ensaios e medições detalhadas.', 'Indicação de causa ou de reparo antes da investigação.'],
    ent: ['Proposta técnica do serviço recomendado, com escopo, prazo e valor.'], prec: ['Endereço completo e contato de quem acompanha a visita.', 'Fotos e documentos sobre o problema, se houver.', ACESSO], normas: [],
    et: ['Conversa inicial', 'Visita ao local', 'Envio da proposta do serviço'],
  },
  orient: {
    obj: 'Visitar o imóvel, observar o problema informado e orientar o contratante, na própria visita, sobre o que foi visto, a urgência aparente e o que fazer em seguida.',
    inc: ['Conversa antes da visita, por telefone ou mensagem, sobre o que está acontecendo e o que já foi feito.', 'Visita ao local, com duração prevista de até 2 horas.', 'Inspeção visual dos pontos indicados e, quando couber, medições que não danificam o imóvel.', 'Orientação falada no fim da visita, com tempo para as suas perguntas.', 'Indicação do serviço adequado, se o caso pedir uma investigação.'],
    nao: ['Laudo, parecer, relatório ou outro documento escrito com o resultado da visita.', 'Definição da causa do problema e avaliação da segurança da estrutura, que dependem de investigação.', 'Ensaios de laboratório e abertura de paredes, pisos ou forros.', SEM_REPARO, 'Nova ida ao local, que é combinada à parte.'],
    ent: ['Orientação técnica falada, no fim da visita.', ART], prec: ['Endereço completo e contato de quem acompanha a visita.', 'Fotos e documentos sobre o problema, se houver.', ACESSO],
    normas: ['Lei 5.194/1966 – exercício profissional da engenharia', 'Lei 6.496/1977 – Anotação de Responsabilidade Técnica (ART)'],
    et: ['Conversa inicial e registro da ART', 'Visita ao local', 'Orientação no fim da visita', 'Dúvidas por telefone ou mensagem, por 30 dias'],
  },
  outro: { obj: '', inc: [], nao: [], ent: [ART], prec: [], normas: [] },
};
// ---------- só na proposta completa ----------
// sub: linha abaixo do título da capa; fins: finalidades; met: as fases, no formato "Fase: o que acontece"; comp: o que o valor inclui
const MET = ['Preparação: os documentos e o relato do contratante mostram o que observar com mais atenção.', 'Vistoria: exame do local, com testes, medições e registro com foto.', 'Análise: as informações são comparadas com os documentos e com as normas técnicas.', 'Entrega: o laudo é escrito, revisado e enviado em PDF, com a ART.'];
const COMP = ['Vistoria no local, com registro fotográfico', 'Equipamentos e testes não destrutivos', 'Laudo técnico em PDF, assinado', 'ART, com a taxa do CREA', 'Esclarecimento de dúvidas por 30 dias'];
const MET_RECEB = ['Documentos: memorial descritivo, planta e manual mostram o que deve ser entregue.', 'Vistoria: cada ambiente é percorrido, com testes de uso e medições.', 'Registro: cada não conformidade é fotografada, localizada e descrita em linguagem clara.', 'Entrega: o laudo é revisado e enviado em PDF, com a ART, para o pedido de reparo.'];
const COMPLETA = {
  insp: { sub: 'Estado de conservação do prédio, com prioridades e recomendações', fins: ['Conhecer o estado do prédio e o que precisa ser feito primeiro.', 'Planejar a manutenção e o orçamento.', 'Reduzir o risco de acidentes e de reparos de urgência.', 'Dar base técnica às decisões da assembleia.'],
    met: ['Preparação: os documentos e a conversa com o síndico mostram o histórico do prédio e onde olhar primeiro.', 'Vistoria: o prédio é percorrido por pavimento e por sistema, com testes não destrutivos quando necessários.', 'Classificação: cada irregularidade é registrada, localizada e classificada pela origem e pela prioridade.', 'Entrega: o laudo organiza as recomendações pela ordem do que fazer primeiro e é enviado em PDF, com a ART.'], comp: ['Análise dos documentos do prédio', ...COMP] },
  receb: { sub: 'Conferência do imóvel antes do recebimento', fins: ['Registrar os defeitos antes do recebimento do imóvel.', 'Dar base técnica ao pedido de reparo à construtora.', 'Acompanhar, item por item, o que foi corrigido.'], met: MET_RECEB },
  areas: { sub: 'Conferência das áreas comuns antes do recebimento pelo condomínio', fins: ['Registrar os defeitos das áreas comuns no momento da entrega.', 'Dar base técnica ao pedido de reparo à construtora.', 'Orientar a decisão do condomínio sobre o recebimento.'], met: MET_RECEB },
  obra: { sub: 'Conferência dos serviços executados antes do recebimento', fins: ['Conferir se o que foi contratado foi executado.', 'Registrar o que precisa ser corrigido antes do pagamento final.', 'Documentar o estado da obra na data da entrega.'], met: ['Documentos: contrato, projeto e memorial mostram o que deve ser entregue.', ...MET_RECEB.slice(1)] },
  caut: { sub: 'Registro do estado dos imóveis vizinhos antes do início da obra', fins: ['Registrar o que já existe em cada imóvel antes da obra.', 'Evitar dúvidas, no futuro, sobre a origem de um dano.', 'Dar o mesmo tratamento a todos os vizinhos, com registros comparáveis.'],
    met: ['Preparação: a lista de imóveis é conferida, e as visitas são combinadas com os vizinhos.', 'Vistorias: cada imóvel é registrado por fora e por dentro, com medidas, fotos e croqui.', 'Organização: os registros são reunidos por imóvel, com a posição de cada anomalia.', 'Entrega: os laudos são revisados e enviados em PDF, com a ART.'], comp: ['Contato e agendamento com os vizinhos', 'Vistoria de cada imóvel, com fotos e medidas', 'Croqui com a posição das anomalias', 'Um laudo técnico por imóvel, em PDF, assinado', 'ART, com a taxa do CREA'] },
  invest: { sub: 'Identificação das causas e recomendações de reparo', fins: ['Descobrir por que o problema acontece, e não só tratar o efeito.', 'Definir o reparo adequado e a ordem de execução.', 'Pedir orçamentos de reparo com escopo definido.', 'Esclarecer a situação com os envolvidos.'],
    met: ['Histórico: reformas, reparos e datas ajudam a entender quando e como o problema apareceu.', 'Vistoria: as áreas afetadas são mapeadas e medidas com instrumentos, sem quebrar o que não precisa.', 'Análise: cada causa possível é testada, com o que a confirma e o que a descarta.', 'Entrega: o laudo mostra as causas e a correção recomendada, e é enviado em PDF, com a ART.'] },
  auto: { sub: 'Atendimento à lei municipal de vistoria periódica', fins: ['Atender à lei municipal.', 'Conhecer o que precisa ser corrigido e em que ordem.', 'Manter em dia a documentação do prédio.'], met: ['Preparação: a lei do município e os documentos do prédio definem o que o laudo precisa conter.', ...MET.slice(1)], comp: ['Análise dos documentos e das exigências da lei municipal', ...COMP] },
  compra: { sub: 'Avaliação do estado do imóvel antes da compra', fins: ['Conhecer os problemas do imóvel antes de decidir.', 'Saber quais reparos são urgentes.', 'Ter base técnica para negociar preço e condições.'],
    met: ['Informações: anúncio, documentos e relato do vendedor mostram o que observar com mais atenção.', 'Vistoria: todos os ambientes acessíveis são percorridos, com testes de uso e medições.', 'Registro: cada ponto de atenção é fotografado, localizado e descrito em linguagem clara.', 'Entrega: o laudo reúne os pontos por prioridade e é enviado em PDF, com a ART, a tempo da decisão.'] },
  loc: { sub: 'Registro do imóvel na entrada e comparação na saída', fins: ['Ter o estado do imóvel registrado antes da entrega das chaves.', 'Separar o desgaste do uso do que é dano ou alteração.', 'Evitar dúvida e discussão na devolução.'],
    met: ['Preparação: o contrato, a planta e, na saída, o laudo de entrada mostram o que conferir.', 'Vistoria: cada local é percorrido, testado e fotografado, com a relação de chaves, medidores e móveis.', 'Registro: cada defeito ou marca ganha uma ficha, com foto e local. Na saída, a foto é tirada do mesmo ponto da entrada.', 'Entrega: o laudo é revisado e enviado em PDF, com a ART, para a ciência das partes.'],
    comp: ['Vistoria de todos os locais, com fotos e testes de uso', 'Relação de chaves, medidores, móveis e equipamentos', 'Comparação com a entrada, na vistoria de saída', 'Laudo técnico em PDF, assinado', 'ART, com a taxa do CREA'] },
  parecer: { sub: 'Resposta técnica à questão apresentada', fins: ['Esclarecer a dúvida com base em evidências e normas.', 'Apoiar a decisão do contratante.', 'Servir de documento técnico em conversas com terceiros.'],
    met: ['Estudo: o histórico, as fotos e os documentos definem o que precisa ser respondido.', 'Verificação: a vistoria, quando combinada, confirma as informações no local.', 'Análise: a questão é examinada com base nas evidências e nas normas.', 'Entrega: o parecer é escrito, revisado e enviado em PDF, com a ART.'], comp: ['Estudo dos documentos e do histórico', 'Vistoria no local, se combinada', 'Parecer técnico em PDF, assinado', 'ART, com a taxa do CREA', 'Esclarecimento de dúvidas por 30 dias'] },
  const: { sub: 'Registro do estado do imóvel na data da vistoria', fins: ['Registrar o estado do local em uma data certa.', 'Guardar o registro antes de reparos, mudanças ou devolução do imóvel.'], met: ['Preparação: os locais e os pontos a registrar são combinados com o contratante.', 'Vistoria: cada ponto é fotografado, medido e localizado.', 'Registro: o que foi encontrado é descrito de forma objetiva.', 'Entrega: o laudo é revisado e enviado em PDF, com a ART.'], comp: ['Vistoria dos locais combinados', 'Registro fotográfico, com medidas e localização', 'Laudo de constatação em PDF, assinado', 'ART, com a taxa do CREA'] },
  pericia: { sub: 'Análise técnica dos fatos e resposta aos quesitos', fins: ['Esclarecer tecnicamente os fatos em discussão.', 'Responder aos quesitos com fundamento.'], met: ['Estudo: os documentos e os quesitos definem o que será examinado.', 'Vistoria: o local é examinado, com medições e registro fotográfico.', 'Análise: os fatos são comparados com as normas e com a literatura técnica.', 'Entrega: o laudo, com a resposta aos quesitos, é revisado e enviado em PDF, com a ART.'], comp: ['Estudo dos documentos e dos quesitos', 'Vistoria no local, com fotos e medições', 'Laudo pericial em PDF, assinado', 'ART, com a taxa do CREA'] },
  assist: { sub: 'Apoio técnico à parte, do estudo do processo ao parecer', fins: ['Levar ao processo as questões técnicas que importam para a parte.', 'Acompanhar a perícia do juízo.', 'Apresentar o parecer técnico no prazo.'], met: ['Estudo do processo: leitura dos autos e definição das questões técnicas.', 'Quesitos: elaboração em conjunto com o advogado.', 'Perícia: acompanhamento da vistoria do perito do juízo.', 'Parecer: análise do laudo pericial e entrega do parecer técnico.'], comp: ['Estudo do processo', 'Elaboração dos quesitos', 'Acompanhamento da perícia', 'Parecer técnico em PDF, assinado', 'ART, com a taxa do CREA'] },
  assess: { sub: 'Acompanhamento técnico mensal do condomínio', fins: ['Dar segurança técnica às decisões do síndico.', 'Acompanhar a manutenção e os vencimentos antes que virem urgência.', 'Contratar obras com escopo claro e propostas que possam ser comparadas.'], met: ['Início: reunião com o síndico e levantamento dos documentos do prédio.', 'Visita: verificação mensal das áreas comuns e das pendências.', 'Apoio: orientação técnica nas decisões, nos prazos e nas contratações.', 'Relatório: resumo do mês, com o que foi feito e o que falta.'], comp: ['Visita técnica mensal', 'Acompanhamento das pendências e dos vencimentos', 'Relatório mensal em PDF', 'ART, com a taxa do CREA'] },
  visita: { sub: 'Levantamento no local antes da proposta do serviço', fins: [], met: ['Conversa: o que está acontecendo, desde quando e o que já foi feito.', 'Visita: o local, os acessos e os pontos indicados são vistos e fotografados.', 'Proposta: o serviço recomendado é enviado em PDF, com escopo, prazo e valor.'], comp: ['Conversa inicial sobre o caso', 'Visita ao local, com fotos', 'Proposta técnica do serviço recomendado'] },
  orient: { sub: 'Orientação no local sobre o problema e o próximo passo', fins: ['Entender o que está acontecendo antes de gastar com o reparo.', 'Saber se há urgência aparente.', 'Decidir o próximo passo com apoio técnico.'],
    met: ['Preparação: a conversa, as fotos e o histórico mostram o que observar no local.', 'Visita: os pontos indicados são vistos e, quando couber, medidos, sem danificar o imóvel.', 'Orientação: no fim da visita, você ouve o que foi visto, se há urgência aparente e o que fazer em seguida.'],
    comp: ['Conversa inicial sobre o caso', 'Visita ao local, com medições quando couber', 'Orientação técnica no fim da visita', 'ART, com a taxa do CREA', 'Esclarecimento de dúvidas por 30 dias'] },
  outro: { sub: '', fins: [], met: [], comp: [] },
};
const GERAL = ['Se o acesso a algum local for impedido, o laudo registra o fato. Uma nova visita pode ser cobrada à parte.', 'O laudo descreve o que foi possível observar na data da vistoria.', 'Os dados pessoais são usados só para este serviço, conforme a Lei 13.709/2018 (LGPD).'];   // a linha das imagens entra em comumDoApp, conforme o serviço
// textos iguais para todos os serviços. Os do app falam em "laudo", que vira o nome do que o serviço entrega; o texto escrito pela empresa sai como está
const APRES = 'Agradecemos a oportunidade de apresentar esta proposta de {serviço}.\n{apresentação}\nNas próximas páginas estão o objetivo do trabalho, o que está incluído, como ele é feito, o prazo, o valor e as condições.';
const ESPERA = 'Linguagem clara, visita no horário combinado, registro com foto do que for encontrado e resposta às suas dúvidas antes e depois da entrega.';
const REC = 'Estes são alguns dos recursos que podem ser usados, conforme a necessidade encontrada no local. Eles mostram o que a inspeção visual não alcança, sem quebrar nem danificar o imóvel.';
const PRZ = 'A vistoria é marcada depois do aceite desta proposta, em data combinada com o contratante. O laudo é entregue em até {prazo}, contados {conta}.';
// condições da proposta completa. fora: serviços em que a condição não se aplica; so: os únicos em que se aplica, com o texto já escrito para eles
const IMG = 'Imagens: o contratante autoriza o uso de fotos e vídeos feitos neste trabalho em divulgação técnica e institucional, e pode cancelar essa autorização a qualquer momento, por escrito.';
const IMG_R = 'O contratante autoriza o uso de imagens deste trabalho em divulgação técnica e institucional, e pode cancelar por escrito.', SEM_IMG = 'As imagens deste trabalho não são usadas em divulgação.';
const COND = [
  ['Responsabilidade técnica: o serviço tem Anotação de Responsabilidade Técnica (ART), registrada no CREA em nome do responsável indicado nesta proposta.', { fora: ['visita'] }],
  ['Base da orientação: ela usa o que puder ser visto e medido no dia da visita e as informações do contratante, que responde por elas.', { so: ['orient'] }],
  ['Limites da orientação: ela é falada e não substitui laudo, parecer ou projeto. A visita não define a causa do problema nem avalia a segurança da estrutura. Se o caso pedir isso, o serviço adequado é indicado.', { so: ['orient'] }],
  ['Risco aparente: se a visita mostrar risco imediato para as pessoas, o contratante é avisado na hora, com o que fazer primeiro.', { so: ['visita', 'orient'] }],
  ['Base do trabalho: o laudo usa o que puder ser visto e medido na data da vistoria, os documentos recebidos e as informações do contratante, que responde por elas.', { fora: ['visita', 'orient'] }],
  ['Ensaios e aberturas: não estão incluídos ensaios destrutivos ou de laboratório, nem a abertura de paredes, pisos e forros. Se algum for necessário, o laudo indica e o orçamento é feito à parte.', { fora: ['visita', 'orient'] }],
  ['Locais sem acesso: o que não puder ser examinado fica fora das conclusões e é informado no laudo, com o motivo.', { fora: ['visita', 'orient'] }],
  ['Problemas fora do escopo: se algo importante para a segurança for percebido fora do que foi contratado, o laudo avisa e indica a avaliação adequada.', { fora: ['visita', 'orient', 'assist'] }],
  ['Data de referência: as conclusões valem para o estado do local no dia da vistoria.', { fora: ['visita', 'orient'] }],
  ['Acesso e documentos: o contratante libera o acesso na data combinada e envia os documentos pedidos. Atraso nessa parte muda o prazo de entrega.', { fora: ['orient'] }],
  ['Acesso e informações: o contratante libera o acesso na data combinada e envia, antes da visita, as fotos e os documentos que tiver sobre o problema.', { so: ['orient'] }],
  ['Mudança de data: a visita pode ser remarcada sem custo com 48 horas de antecedência. Se não houver acesso no dia, a nova visita pode ser cobrada.'],
  ['Dúvidas: por 30 dias depois da entrega, o contratante pode pedir esclarecimentos sobre o laudo ou uma reunião on-line. Novas vistorias e análises são combinadas à parte.', { fora: ['visita', 'orient', 'assess'] }],
  ['Dúvidas: por 30 dias depois da visita, o contratante pode tirar dúvidas sobre a orientação por telefone ou mensagem. Uma nova ida ao local é combinada à parte.', { so: ['orient'] }],
  ['Entrega: concluído o trabalho, o contratante é avisado. O laudo e a ART são enviados depois do pagamento integral.', { fora: ['visita', 'orient', 'assess'] }],
  ['Limites do documento: o laudo não é certificado de qualidade do imóvel nem garantia de que não existam defeitos ocultos.', { fora: ['visita', 'orient', 'assist'] }],
  ['Perícia: o laudo pode ser usado como documento técnico, mas não substitui a perícia judicial. A atuação como assistente técnico é contratada à parte.', { fora: ['visita', 'orient', 'pericia', 'assist', 'assess'] }],
  ['Reparos: contratar, executar e fiscalizar os reparos cabe ao contratante ou ao responsável pelo imóvel.', { fora: ['visita', 'assist'] }],
  ['Uso do documento: o laudo é feito para o contratante e para a finalidade desta proposta. Só deve ser reproduzido por inteiro.', { fora: ['visita', 'orient'] }],
  ['Dados pessoais: os dados são usados só neste serviço, conforme a Lei 13.709/2018 (LGPD).'],
  [`${IMG} A autorização não inclui o texto do laudo nem os documentos recebidos.`, { fora: ['visita', 'orient', 'caut', 'pericia', 'assist'] }],
  [`${IMG} A autorização não inclui os documentos recebidos.`, { so: ['visita', 'orient'] }],
  [`${IMG} Ela vale para as imagens da obra. As dos imóveis vizinhos só são divulgadas com autorização escrita de quem é dono ou ocupa. O laudo e os documentos recebidos não são divulgados.`, { so: ['caut'] }],
  ['Imagens: as fotos e os documentos deste trabalho são usados só no processo ou na questão a que ele se refere. Não são usados em divulgação.', { so: ['pericia', 'assist'] }],
  ['Abatimento: se o serviço proposto depois desta visita for contratado, o valor da visita é abatido do preço dele.', { so: ['visita', 'orient'] }],
  ['Encerramento: qualquer das partes pode encerrar o contrato com aviso por escrito de 30 dias.', { so: ['assess'] }],
  ['Desistência: antes da vistoria, são devidas as despesas já feitas. Depois dela, é devido o valor das etapas já executadas.', { fora: ['assess', 'orient'] }],
  ['Desistência: antes da visita, são devidas só as despesas já feitas, como a taxa da ART. Depois dela, é devido o valor inteiro.', { so: ['orient'] }],
];
const GERAL_VIS = 'Se não houver acesso no dia marcado, a nova visita pode ser cobrada.\nEsta visita não inclui laudo, parecer nem ensaios.\nSe o serviço proposto depois dela for contratado, o valor da visita é abatido do preço dele.\nOs dados pessoais são usados só para este serviço, conforme a Lei 13.709/2018 (LGPD).';
const GERAL_ORI = 'Se não houver acesso no dia marcado, a nova visita pode ser cobrada.\nA orientação é falada, no fim da visita. Este serviço não inclui laudo, parecer nem outro documento escrito.\nA visita não define a causa do problema nem avalia a segurança da estrutura.\nSe um serviço indicado nela for contratado, o valor da visita é abatido do preço dele.\nOs dados pessoais são usados só para este serviço, conforme a Lei 13.709/2018 (LGPD).';
const ESPERA_ORI = 'Linguagem clara, visita no horário combinado, respostas no próprio local e indicação sincera do que o caso pede, mesmo quando não for preciso contratar mais nada.';
const DELE = { visita: { geral: GERAL_VIS }, orient: { geral: GERAL_ORI, espera: ESPERA_ORI } };   // textos comuns que estes serviços têm do jeito deles
const COMUNS = { geral: GERAL.join('\n'), apres: APRES, espera: ESPERA, recI: REC, prz: PRZ };
// VARIAM: as que um serviço pode ter do jeito dele. PROPRIAS: já vêm do app com texto só do serviço, e o texto geral da empresa não entra nelas
export const VARIAM = ['espera', 'prz', 'cond', 'geral'];
const PROPRIAS = { caut: ['geral'], pericia: ['geral'], visita: ['prz', 'cond', 'geral'], orient: ['espera', 'prz', 'cond', 'geral'], assist: ['prz', 'cond', 'geral'], assess: ['prz', 'cond'] };
export const ehPropria = (tipo, k) => !!PROPRIAS[tipo]?.includes(k);
export const EM_TODAS = [['apres', 'Apresentação', 'um parágrafo por linha', 'c'], ['espera', 'O que o cliente pode esperar', 'um parágrafo, em destaque', 'c'], ['recI', 'Recursos técnicos: texto de abertura', 'um parágrafo', 'c'], ['prz', 'Prazo', 'um parágrafo', 'c'], ['cond', 'Condições gerais da proposta completa', 'uma por linha: assunto, dois-pontos e o texto', 'c'], ['geral', 'Condições gerais da proposta resumida', 'uma por linha', 'r']];
// [chave, título, explicação, onde aparece: '' nas duas, 'c' só na completa, 'r' só na resumida]
export const PARTES = [['obj', 'Objeto', 'o que será feito, em um parágrafo', ''], ['fins', 'Finalidades', 'uma por linha', 'c'], ['inc', 'O que está incluído', 'um item por linha', ''], ['nao', 'O que não está incluído', 'um item por linha', ''], ['obs', 'Observações sobre o escopo', 'uma por linha; vazio, não aparece', 'c'], ['ent', 'O que o cliente recebe', 'um item por linha', ''], ['met', 'Como o trabalho é feito', 'uma etapa por linha: nome da fase, dois-pontos e o que acontece', 'c'], ['et', 'Etapas', 'uma por linha, na ordem', 'r'], ['prec', 'O que precisamos do cliente', 'um item por linha', ''], ['normas', 'Normas de referência', 'uma por linha; o ano entra sozinho', ''], ['lei', 'O que diz a lei', 'uma orientação por linha; vazio, não aparece', 'c'], ['comp', 'O que o valor inclui', 'um item por linha', 'c'], ['sub', 'Linha abaixo do título da capa', 'uma frase curta', 'c']];
const UMA = ['obj', 'sub', 'apres', 'espera', 'recI', 'prz'];   // texto corrido, e não lista
export const ehTexto = k => UMA.includes(k);
// 'c' completa (capa e capítulos) ou 'r' resumida (duas folhas). As que já tinham sido enviadas antes da versão 4.2 continuam resumidas
export const modoDe = s => s.prop?.modo || s.enviado?.modo || (s.enviado || s.propEm ? 'r' : s.tipo === 'visita' ? 'r' : 'c');
export const partesDe = s => { const m = modoDe(s); return [...PARTES, ...EM_TODAS].filter(p => !p[3] || p[3] === m); };

// "NBR 5674" ou "5674" vira o nome completo, com o ano em vigor
export const nomeDaNorma = l => { const m = String(l).trim().match(/^(?:ABNT )?(?:NBR )?(?:ISO |NM |IEC )?(\d{3,5})$/i); return m ? nomeNorma(m[1]) : OUTRAS.find(x => x[0].test(String(l).trim()))?.[1] || String(l).trim(); };
// texto de uma parte: o da proposta, senão o da empresa, senão o do app. Listas viram linhas
const COMPL = { sub: '', fins: [], obs: [], lei: [], met: MET, comp: COMP };
export function doApp(tipo, k) {
  const t = TEXTOS[tipo] || TEXTOS.outro, c = { ...COMPL, ...(COMPLETA[tipo] || COMPLETA.outro) };
  if (k === 'cond' || k in COMUNS) return comumDoApp(tipo, k); if (k in COMPL) return [c[k]].flat().join('\n');
  return k === 'obj' ? t.obj : k === 'et' ? (t.et || ETAPAS).join('\n') : k === 'normas' ? t.normas.map(n => (typeof n === 'number' ? `NBR ${n}` : n)).join('\n') : (t[k] || []).join('\n');
}
const ENTREGA = { parecer: 'parecer', assist: 'documento', assess: 'relatório', outro: 'documento', visita: 'documento', orient: 'documento' };
const NAO_VIST = { assist: 'O trabalho começa depois do aceite desta proposta, com o estudo do processo. O parecer é entregue no prazo fixado pelo juiz.', assess: 'O acompanhamento começa depois do aceite desta proposta, com uma reunião inicial, e segue mês a mês.', visita: 'A visita é marcada depois do aceite desta proposta, em data combinada com o contratante.', orient: 'A visita é marcada depois do aceite desta proposta, em data combinada com o contratante. A orientação é dada no fim dela.' };   // serviços em que o prazo não conta da vistoria
export const docDe = tipo => ENTREGA[tipo] || 'laudo';
// tipo vazio: o texto geral, como aparece na tela dos modelos
export function comumDoApp(tipo, k) {
  const img = k === 'geral' ? `\n${['pericia', 'assist'].includes(tipo) ? SEM_IMG : tipo === 'caut' ? `${IMG_R} As dos imóveis vizinhos, só com autorização escrita deles.` : IMG_R}` : '';
  if (k === 'prz' && NAO_VIST[tipo]) return NAO_VIST[tipo]; if (DELE[tipo]?.[k]) return DELE[tipo][k] + img;
  const doc = t => t.replace(/laudo/g, tipo ? docDe(tipo) : 'laudo') + img;
  return k === 'cond' ? COND.filter(([, o = {}]) => (tipo ? !o.fora?.includes(tipo) && (!o.so || o.so.includes(tipo)) : !o.so)).map(([t, o = {}]) => (o.so ? t : doc(t))).join('\n') : doc(COMUNS[k] || '');
}
// geralDe: sem o texto que a empresa fez só para o serviço
export const geralDe = (E, tipo, k) => ((k === 'cond' || k in COMUNS) && !ehPropria(tipo, k) ? E.propostas?.[k] : undefined) ?? doApp(tipo, k);
export const daEmpresa = (E, tipo, k) => E.propostas?.[tipo]?.[k] ?? geralDe(E, tipo, k);
// o que o app completa sozinho no texto: o serviço, a apresentação da empresa, o prazo, de quando ele conta e o nome do que é entregue. Sem prazo informado, a frase dele não sai
const nomeServ = s => (tipoServ(s.tipo).id === 'outro' ? s.titulo || 'serviço de engenharia' : tipoServ(s.tipo).t.replace(/^./, c => c.toLowerCase()));
export function completar(t, E, s) {
  if (!/\{/.test(t)) return t; const pz = String(s.prazo || '').trim(), rt = E.engenheiros?.find(e => e.id === E.rtId) || E.engenheiros?.[0]; if (!pz) t = t.split('\n').map(l => l.replace(/[^.]*\{prazo\}[^.]*\.?/g, '').trim()).join('\n');
  const v = { 'serviço': nomeServ(s), 'apresentação': /\{apresentação\}/.test(t) ? cfg.textoApresentacao(E, rt) : '', prazo: /^\d+$/.test(pz) ? `${pz} ${+pz === 1 ? 'dia útil' : 'dias úteis'}` : pz, conta: E.prazoDe === 'aceite' ? 'do aceite desta proposta' : 'da vistoria e do recebimento dos documentos', empresa: E.nome || '', documento: docDe(s.tipo) };
  return t.replace(/\{([a-zçã]+)\}/gi, (x, k) => v[k] ?? x);
}
// proposta já enviada guarda os textos com que saiu (enviado.tx): mudar o modelo depois não a altera
const cru = (E, s, k) => s.enviado?.tx?.[k] ?? daEmpresa(E, s.tipo, k);
export const baseDe = (E, s, k) => completar(cru(E, s, k), E, s);
export const textoDe = (E, s, k) => s.prop?.[k] ?? baseDe(E, s, k);
export const textosDe = (E, s) => Object.fromEntries([...PARTES, ...EM_TODAS].map(([k]) => [k, s.prop?.[k] ?? cru(E, s, k)]));
// ---------- composição do valor ----------
// linhas do quadro: { t texto, k: '' incluso, 'val' valor, 'abat' abatimento, v }. Sem mudança na proposta, são os itens do modelo, todos inclusos
export const compDe = (E, s) => s.prop?.comp || s.enviado?.comp || linhas(textoDe(E, s, 'comp')).map(t => ({ t, k: '', v: 0 }));
// soma das linhas com valor. null: nenhuma tem valor próprio, e só o total aparece
export const somaComp = l => (l.some(x => x.k === 'val') ? r2(l.reduce((a, x) => a + (x.k === 'val' ? x.v || 0 : x.k === 'abat' ? -(x.v || 0) : 0), 0)) : null);
// o preço mudou depois de montado o quadro: a diferença entra como abatimento, e a soma continua batendo
export function abaterNaComp(s, texto, v) { const l = s.prop?.comp; if (l && somaComp(l) !== null) l.push({ t: texto, k: 'abat', v: r2(v) }); }
// o preço mudou por dentro (taxa embutida): os itens com valor acompanham na mesma proporção. Os centavos que sobram ficam no primeiro
export function reajustarComp(s, novo) {
  const l = s.prop?.comp; if (!l || somaComp(l) === null) return; const vs = l.filter(x => x.k === 'val' && x.v > 0), bruto = r2(vs.reduce((a, x) => a + x.v, 0)), ab = r2(bruto - somaComp(l)), f = (novo + ab) / bruto; if (!vs.length || !(f > 0)) return;
  vs.forEach(x => { x.v = r2(x.v * f); }); vs[0].v = r2(vs[0].v + novo - somaComp(l));
}
// ---------- formas de pagamento ----------
// A empresa paga a taxa do cartão até o limite dela (Preços). Acima disso, quem paga é o cliente, e a opção só entra na proposta quando é negociada (c12).
// cn: em quantas vezes; cm e cb: maquininha ou link, e a bandeira usada na conta
// ca: acima do limite, o cliente paga a taxa inteira ou só a diferença
export const pagDe = (s, P) => { const m = !!tipoServ(s.tipo).mensal; return { pix: !m, duas: !m, cartao: !m, c12: false, cn: 12, cm: 'maq', cb: 'vm', ca: P.acima || 'cheia', ...(s.prop?.pag || {}) }; };
// parte do valor que já é taxa de cartão. A marca vale só para o valor com que foi feita: mudou o preço à mão, o app pergunta de novo
export const jaNoPreco = s => (s.txEmb > 0 && r2(s.txEmbV) === r2(s.valor) ? s.txEmb : 0);
export const opcoesDe = (s, P, valor = s.valor || 0, { meio, band, acima } = {}) => { const p = pagDe(s, P); return K.opcoes({ ...P, acima: acima || p.ca }, valor, { meio: meio || p.cm, band: band || p.cb, ja: jaNoPreco(s) }); };
// nova revisão de uma proposta já enviada: a anterior fica no histórico
export function novaRevisao(s) { (s.revs ||= []).push({ rev: s.rev || 0, em: s.propEm, valor: s.enviado?.valor ?? s.valor }); s.rev = (s.rev || 0) + 1; s.revEm = hojeISO(); s.propEm = ''; s.validade = ''; return s; }
// valor da primeira de duas parcelas: metade, ou a entrada combinada
export const entradaDe = (p, v) => (p.ent > 0 && p.ent < v ? r2(p.ent) : r2(v / 2));
export function formasDe(s, P) {
  const t = tipoServ(s.tipo), v = s.valor || 0, p = pagDe(s, P), out = [], doc = docDe(s.tipo), x = (n, q) => (n > 1 ? `${n} × ${brl(q)}` : brl(q)); if (t.mensal) return [{ k: 'mes', f: 'PIX mensal', c: 'Pagamento por mês, na data combinada', v: `${brl(v)} por mês`, total: v }];
  if (p.pix) { const q = r2(v * (1 - P.pix)); out.push({ k: 'pix', cond: 'avista', f: 'PIX à vista', c: `Pagamento único, na contratação${P.pix ? `, com ${n1(P.pix * 100)}% de desconto` : ''}`, v: brl(q), n: 1, total: q }); }
  if (p.duas) { const vis = ehVisita(s.tipo), e1 = entradaDe(p, v), e2 = r2(v - e1), meio = Math.abs(e1 - e2) < 0.02, a = vis ? 'no agendamento, para reservar a data' : 'na contratação', b = vis ? 'no dia da visita' : `na conclusão do ${doc}, antes do envio`; const e = vis ? ', e' : ' e'; out.push({ k: 'duas', cond: 'duas', f: 'PIX em 2 parcelas', c: meio ? `50% ${a}${e} 50% ${b}` : `${brl(e1)} ${a}${e} ${brl(e2)} ${b}`, v: meio ? x(2, r2(v / 2)) : `${brl(e1)} + ${brl(e2)}`, n: 2, total: v }); }
  if (p.cartao) { const n = K.semJuros(P); out.push({ k: 'cartao', cond: 'cartao', f: 'Cartão de crédito', c: n > 1 ? `Em até ${n} vezes, sem juros, com pagamento na contratação` : 'À vista no cartão, na contratação', v: x(n, r2(v / n)), n, total: v }); }
  if (p.c12) { const o = opcoesDe(s, P)[Math.min(K.MAX, Math.max(1, p.cn)) - 1]; if (o.nosso || !o.sem) out.push({ k: 'c12', cond: 'cartao', f: 'Cartão de crédito, parcelamento maior', c: `Em até ${o.n} vezes, com a taxa do cartão por conta do contratante`, v: `${x(o.n, o.parcela)} (total de ${brl(o.total)})`, n: o.n, total: o.total }); }
  return out;
}
export const linhas = t => String(t || '').split('\n').map(x => x.replace(/^[-•*\s]+/, '').trim()).filter(Boolean);
