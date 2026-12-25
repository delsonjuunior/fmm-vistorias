// Textos-padrão da proposta, por tipo de serviço. São um ponto de partida: a empresa troca em Gestão › Preços › Textos da proposta, e cada proposta pode ser ajustada sozinha.
import { nomeNorma, OUTRAS } from './normas.js';
import { tipoServ } from './gestao.js';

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
  outro: { obj: '', inc: [], nao: [], ent: [ART], prec: [], normas: [] },
};
export const GERAL = ['Se o acesso a algum local for impedido, o laudo registra o fato. Uma nova visita pode ser cobrada à parte.', 'O laudo descreve o que foi possível observar na data da vistoria.', 'Os dados pessoais são usados só para este serviço, conforme a Lei 13.709/2018 (LGPD).'];
export const PARTES = [['obj', 'Objeto', 'o que será feito, em um parágrafo'], ['inc', 'O que está incluído', 'um item por linha'], ['nao', 'O que não está incluído', 'um item por linha'], ['ent', 'O que o cliente recebe', 'um item por linha'], ['et', 'Etapas', 'uma por linha, na ordem'], ['prec', 'O que precisamos do cliente', 'um item por linha'], ['normas', 'Normas de referência', 'uma por linha; o ano entra sozinho']];

// "NBR 5674" ou "5674" vira o nome completo, com o ano em vigor
export const nomeDaNorma = l => { const m = String(l).trim().match(/^(?:ABNT )?(?:NBR )?(?:ISO |NM |IEC )?(\d{3,5})$/i); return m ? nomeNorma(m[1]) : OUTRAS.find(x => x[0].test(String(l).trim()))?.[1] || String(l).trim(); };
// texto de uma parte: o da proposta, senão o da empresa, senão o do app. Listas viram linhas
export const doApp = (tipo, k) => { const t = TEXTOS[tipo] || TEXTOS.outro; return k === 'obj' ? t.obj : k === 'et' ? (t.et || ETAPAS).join('\n') : k === 'normas' ? t.normas.map(n => (typeof n === 'number' ? `NBR ${n}` : n)).join('\n') : (t[k] || []).join('\n'); };
export const daEmpresa = (E, tipo, k) => E.propostas?.[tipo]?.[k] ?? doApp(tipo, k);
// proposta já enviada guarda os textos com que saiu (enviado.tx): mudar o modelo depois não a altera
export const textoDe = (E, s, k) => s.prop?.[k] ?? baseDe(E, s, k);
export const baseDe = (E, s, k) => s.enviado?.tx?.[k] ?? (k === 'geral' ? geralDe(E, s.tipo) : daEmpresa(E, s.tipo, k));
// no texto do app, "laudo" vira o nome do que o serviço entrega; o texto escrito pela empresa sai como está
const ENTREGA = { parecer: 'parecer', assist: 'documento', assess: 'relatório', outro: 'documento' };
export const geralDe = (E, tipo) => E.propostas?.geral ?? GERAL.join('\n').replace(/laudo/g, ENTREGA[tipo] || 'laudo');
export const textosDe = (E, s) => Object.fromEntries([...PARTES.map(p => p[0]), 'geral'].map(k => [k, textoDe(E, s, k)]));
export const linhas = t => String(t || '').split('\n').map(x => x.replace(/^[-•*\s]+/, '').trim()).filter(Boolean);
export const tituloProp = s => `Proposta de ${tipoServ(s.tipo).id === 'outro' ? s.titulo || 'serviço de engenharia' : tipoServ(s.tipo).t.replace(/^./, c => c.toLowerCase())}`;
