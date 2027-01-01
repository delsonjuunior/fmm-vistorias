// Guia da visita para o cliente: o que vamos fazer no dia, o que pedimos e o que vem depois. Aqui ficam as regras e os textos; a tela está em telaguia.js e o PDF em pdfguia.js.
// Os textos são um ponto de partida por tipo de serviço. A empresa guarda os dela em E.guias[tipo], e cada serviço pode ter os seus em s.guia.tx.
// s.guia: { tempo, quem [ids], mais, vis, eq [ids], tx {parte: texto}, viz {onde, d, h} (cautelar), em, data, hora (o que foi avisado) }
import * as G from './gestao.js';
import { cheio, nomeEd, nomeCli } from './clientes.js';
import { recursosDe, idsDoServico } from './recursos.js';

// perícia e assistência judicial ficam de fora: ali a data é comunicada às partes pelo processo. A assessoria tem as visitas no painel do prédio
export const temGuia = s => !['assess', 'pericia', 'assist'].includes(s.tipo);
export const PARTES = [
  ['ini', 'Abertura', 'O primeiro parágrafo'], ['fazer', 'O que vamos fazer', 'Um passo por linha, assim: Título: explicação'], ['eq', 'Aparelhos'],
  ['pede', 'O que pedimos', 'Um por linha'], ['entre', 'Entre uma visita e outra', 'Um pedido por linha'], ['nao', 'O que não fazemos', 'Um por linha'], ['depois', 'Depois da visita', 'Um por linha'],
];
export const TEMPOS = [['cerca de 1 hora', '1 hora'], ['cerca de 2 horas', '2 horas'], ['cerca de 3 horas', '3 horas'], ['cerca de 4 horas', '4 horas'], ['uma manhã ou uma tarde', 'Meio dia'], ['o dia todo', 'O dia todo']];

// ---------- textos ----------
const ADULTO = 'Um adulto no local, para abrir e acompanhar.', LUZ = 'Água e energia ligadas, para os testes.', CHAVES = 'Chaves separadas da cobertura, dos reservatórios, das casas de máquinas e dos medidores.', ZELADOR = 'Uma pessoa que conheça o prédio para acompanhar, como o zelador.';
const QUEBRA = 'Não quebramos nem furamos nada.', REPARO = 'Não fazemos reparos durante a visita.', MOVEIS = 'Não mexemos em móveis nem em objetos sem pedir antes.', HORA = 'Não damos a conclusão na hora: tudo é analisado com calma e vai por escrito.', DESLIGA = 'Não desligamos bombas, portões nem elevadores sem combinar antes.', CONSTR = 'Não negociamos com a construtora: mostramos o que foi encontrado, com fotos.';
const INI = 'Preparamos este guia para você saber, antes da visita, o que vamos fazer, quanto tempo leva e o que ajuda o trabalho a render.';
const PREDIO = {
  fazer: ['Conversa inicial: ouvimos o síndico e o zelador sobre reformas, reparos e queixas dos moradores.', 'Documentos: olhamos projetos, licenças, contratos e registros de manutenção.', 'Da cobertura ao subsolo: percorremos telhado, reservatórios, escadas, halls, garagem, fachadas e áreas externas.', 'Sistemas do prédio: quadros de luz, bombas, tubulações à vista, incêndio e para-raios, sem desmontar nada.', 'Fotos e medições: cada problema é registrado com o local exato, para o laudo dizer o que fazer primeiro.'],
  pede: [CHAVES, ZELADOR, 'Documentos do prédio, conforme a lista que enviamos.', 'Aviso aos moradores com a data: vamos fotografar as áreas comuns.', 'Horário combinado com o morador, se alguma unidade fizer parte da visita.'], nao: [QUEBRA, REPARO, DESLIGA, 'Não entramos em apartamentos sem autorização do morador.', HORA],
};
export const GUIAS = {
  insp: { tit: 'Como vai ser a inspeção do prédio', ini: 'Preparamos este guia para o síndico e a administradora saberem, antes da visita, o que vamos olhar no prédio, quanto tempo leva e o que precisa estar pronto.', ...PREDIO },
  auto: { tit: 'Como vai ser a vistoria do prédio', ini: 'Esta vistoria atende à lei do município. Preparamos este guia para o prédio saber, antes da visita, o que vamos olhar, quanto tempo leva e o que precisa estar pronto.', ...PREDIO, pede: ['Notificação da Prefeitura e laudo anterior, se houver.', ...PREDIO.pede] },
  receb: { tit: 'Como vai ser a vistoria do seu imóvel', ini: 'Preparamos este guia para você saber, antes da visita, o que vamos olhar no imóvel, quanto tempo leva e o que ajuda a vistoria a render.',
    fazer: ['Documentos: olhamos a planta e o memorial descritivo, que dizem o que a construtora prometeu entregar.', 'Acabamentos: pisos, paredes, forros, portas, janelas e bancadas, um ambiente por vez.', 'Testes de uso: torneiras, chuveiros, descargas, ralos, luzes e tomadas.', 'Medidas: o tamanho dos ambientes e o caimento dos pisos que recebem água.', 'Fotos: cada defeito é fotografado, com o local exato, para a construtora achar e corrigir.'],
    pede: ['Data e horário já combinados com a construtora.', 'Planta, memorial descritivo e manual do imóvel, se você já recebeu.', 'Água e energia ligadas. Se ainda não estiverem, avise antes: alguns testes ficam para outro dia.', 'Autorização por escrito para a nossa entrada, se você não puder ir e a construtora pedir.'], nao: [QUEBRA, REPARO, CONSTR, HORA] },
  areas: { tit: 'Como vai ser a vistoria das áreas comuns', ini: 'Preparamos este guia para o síndico e a comissão saberem, antes da visita, o que vamos olhar nas áreas comuns, quanto tempo leva e o que precisa estar pronto.',
    fazer: ['Conversa inicial: ouvimos o síndico e a comissão sobre o que já preocupa.', 'Documentos: conferimos o que a construtora entregou, como projetos, manuais e garantias.', 'Áreas comuns: circulações, garagem, lazer, fachadas, cobertura e casas de máquinas.', 'Sistemas do prédio: quadros de luz, bombas, reservatórios, portões e incêndio, com quem opera.', 'Fotos e medidas: cada defeito é registrado com o local exato, para a construtora achar e corrigir.'],
    pede: [CHAVES, ZELADOR, 'Projetos, memorial descritivo e manual das áreas comuns.', 'Aviso na portaria e aos moradores, com a data e o horário.'], nao: [QUEBRA, REPARO, DESLIGA, CONSTR, HORA] },
  obra: { tit: 'Como vai ser a vistoria da obra', ini: INI,
    fazer: ['Contrato e projeto: vemos o que foi combinado com quem executou a obra.', 'Serviços executados: olhamos cada parte, comparando com o que foi contratado.', 'Testes de uso: água, ralos, luzes e tomadas, quando fizerem parte da obra.', 'Medidas: conferimos os tamanhos e os caimentos com o projeto.', 'Fotos: cada defeito é fotografado, com o local exato, para quem executou corrigir.'],
    pede: ['Contrato, projeto e memorial descritivo da obra.', 'Lista dos serviços executados, com o que ainda falta.', LUZ, ADULTO], nao: [QUEBRA, REPARO, 'Não medimos serviços para pagamento de quem executou a obra.', HORA] },
  // o guia da cautelar é para o morador do imóvel vizinho, e não para quem contratou
  caut: { tit: 'Vistoria do seu imóvel antes da obra', ini: 'Vai haver uma obra perto do seu imóvel. Antes de ela começar, registramos como ele está hoje, com fotos e medidas. Se aparecer algum dano depois, dá para comparar. Esse registro protege você e quem faz a obra.',
    fazer: ['Chegada: nos apresentamos e explicamos quem contratou a vistoria.', 'Lado de fora: fachada, muros, calçada e divisas.', 'Lado de dentro: paredes, pisos, tetos, portas e janelas de cada cômodo, com você junto.', 'Medidas: a abertura e o comprimento das fissuras que já existem.', 'Registro final: você lê o que foi anotado e assina, se concordar.'],
    pede: ['Um adulto que more no imóvel ou seja responsável por ele.', 'Acesso a todos os cômodos, principalmente aos do lado da obra.', 'Que você nos conte o que já existia: fissuras, infiltrações, reformas e reparos.'], nao: [QUEBRA, 'Não fazemos reparos nem prometemos reparos em nome da obra.', 'Não fotografamos pessoas nem documentos.', 'Não obrigamos ninguém a assinar: a assinatura só confirma que você acompanhou a vistoria.'],
    depois: ['O laudo é entregue a quem contratou a vistoria. Se quiser uma cópia, fale com quem vai fazer a obra.', 'As fotos do seu imóvel são usadas só neste laudo.'] },
  invest: { tit: 'Como vai ser a investigação', ini: INI,
    fazer: ['Conversa inicial: você conta quando o problema começou, como ele evoluiu e o que já foi feito.', 'Olhar de perto: fotografamos e medimos as manchas, as fissuras ou o que estiver aparecendo.', 'Outros locais: vemos também de onde o problema pode vir, como o cômodo de cima, o telhado ou o banheiro ao lado.', 'Medições com aparelhos: umidade, temperatura e abertura de fissuras, sem furar.', 'Testes com água: se algum for preciso, explicamos antes de começar.'],
    pede: ['Não pintar, lavar nem consertar o local até a visita. Assim vemos o problema como ele é.', 'Fotos antigas e datas, se você tiver.', 'Acesso aos cômodos ao lado e acima do problema. Se forem de outro morador, combine com ele.', 'Móveis afastados do local com problema, se der.', ADULTO], nao: [QUEBRA, REPARO, MOVEIS, HORA] },
  compra: { tit: 'Como vai ser a vistoria antes da compra', ini: 'Preparamos este guia para você saber, antes da visita, o que vamos olhar no imóvel que pretende comprar, quanto tempo leva e o que ajuda a vistoria a render.',
    fazer: ['Conversa inicial: você conta o que pretende fazer no imóvel e o que o vendedor falou.', 'Percurso: olhamos todos os cômodos, a parte de fora e o que der para ver do prédio.', 'Sinais escondidos: procuramos umidade, fissuras, piso solto e pintura nova em um trecho só.', 'Testes de uso: torneiras, descargas, ralos, chuveiros, luzes e tomadas.', 'Documentos: comparamos o imóvel com a matrícula, o IPTU e a planta, se houver.'],
    pede: ['Autorização do proprietário ou da imobiliária para a visita, com fotos.', 'Matrícula, IPTU e planta, se você já tiver.', LUZ, 'Se puder, venha junto: dá para ver cada ponto na hora.'], nao: [QUEBRA, MOVEIS, 'Não avaliamos o preço do imóvel nem a parte jurídica.', 'Não dizemos se você deve comprar: mostramos o que pesa na decisão.'] },
  loc: { tit: 'Como vai ser a vistoria da locação', ini: 'Preparamos este guia para quem aluga e para quem mora saberem, antes da visita, o que vamos registrar no imóvel, quanto tempo leva e o que precisa estar pronto.',
    fazer: ['Documentos: lemos o contrato e, na saída, o laudo de entrada.', 'Cômodo por cômodo: registramos pisos, paredes, portas, janelas, louças e metais, com fotos.', 'Testes de uso: luzes, tomadas, torneiras, descargas e ralos.', 'Chaves e medidores: contamos as chaves e fotografamos a leitura de água, luz e gás.', 'Móveis e equipamentos: conferimos a lista do que fica no imóvel.'],
    pede: ['Imóvel vazio e limpo, de preferência.', 'Todas as chaves e controles no local.', LUZ, 'Contrato de locação e, na saída, o laudo de entrada, se outra empresa fez.', 'As duas partes podem acompanhar.'], nao: [QUEBRA, REPARO, 'Não dizemos quem paga cada reparo: isso depende do contrato e do acordo entre as partes.'] },
  parecer: { tit: 'Como vai ser a visita', ini: INI,
    fazer: ['Conversa inicial: você explica a dúvida e o que já aconteceu.', 'Olhar o local: vemos e fotografamos o que tem relação com a dúvida.', 'Medições: medimos o que for preciso para responder.', 'Documentos: vemos projetos, contratos, laudos e mensagens sobre o assunto.'],
    pede: ['A dúvida por escrito, do seu jeito.', 'Projetos, contratos, laudos e fotos sobre o assunto, se houver.', ADULTO], nao: [QUEBRA, REPARO, HORA] },
  const: { tit: 'Como vai ser a vistoria', ini: INI,
    fazer: ['Conversa inicial: confirmamos quais locais serão registrados.', 'Registro: fotografamos cada ponto, com o local exato.', 'Medidas: anotamos os tamanhos do que for encontrado.', 'Limites: anotamos também o que não deu para ver, e por quê.'], pede: [ADULTO, 'Acesso a todos os locais combinados.', 'Não mudar nada no local até a visita.'], nao: [QUEBRA, REPARO, MOVEIS, 'Não apontamos culpados: registramos o estado do local naquele dia.'] },
  visita: { tit: 'Como vai ser a visita técnica', ini: 'Esta visita serve para conhecermos o local e montarmos uma proposta certa para o seu caso. Veja o que vamos fazer e o que ajuda a visita a render.',
    fazer: ['Conversa inicial: você conta o que está acontecendo e o que precisa resolver.', 'Olhar o local: vemos o problema e os locais em volta, com fotos.', 'Medidas e acessos: anotamos os tamanhos e como se chega a cada parte, para calcular o serviço.'], pede: [ADULTO, 'Acesso ao local do problema.', 'Projetos, laudos e fotos sobre o assunto, se houver.'], nao: [QUEBRA, REPARO, 'Não há laudo nem orientação técnica nesta visita: ela é para montar a proposta.'],
    depois: ['Com o que vimos no local, montamos a proposta do serviço e enviamos para você.'] },
  orient: { tit: 'Como vai ser a visita de orientação', ini: 'Nesta visita, olhamos o que preocupa você e explicamos, na hora, o que pode ser, se há urgência e o que fazer depois.',
    fazer: ['Conversa inicial: você conta o que está acontecendo e o que já tentou.', 'Olhar o local: vemos o problema e os locais em volta. Se ajudar, usamos aparelhos de medição, sem furar.', 'Explicação: dizemos o que o problema pode ser, se há urgência e qual é o próximo passo.', 'Suas dúvidas: respondemos na hora, em linguagem simples.'], pede: [ADULTO, 'Suas dúvidas anotadas, para nada ficar de fora.', 'Projetos, laudos e fotos sobre o assunto, se houver.'], nao: [QUEBRA, REPARO, 'Não entregamos documento escrito: a orientação é falada, no local.'],
    depois: ['Se for preciso um laudo, um projeto ou uma investigação, enviamos uma proposta.', 'Se surgir uma dúvida sobre o que foi explicado, é só escrever.'] },
  outro: { tit: 'Como vai ser a visita', ini: INI, fazer: ['Conversa inicial: você conta o que precisa.', 'Olhar o local: vemos, medimos e fotografamos o que faz parte do serviço.', 'Próximos passos: antes de sair, combinamos o que vem depois.'], pede: [ADULTO, 'Acesso ao local do serviço.'], nao: [QUEBRA, REPARO] },
};
// pedidos prontos para quando há mais de uma visita e o local fica em teste entre elas
export const ENTRE = [
  ['pisc', 'Piscina em teste', ['Não usar a piscina até a nossa volta.', 'Não ligar a bomba nem o filtro: com a entrada fechada, a bomba pode estragar.', 'Não colocar nem tirar água.', 'Não mexer no balde, no tampão nem nas marcas do nível.', 'Não limpar nem aplicar produtos na água.', 'Chuva não atrapalha: o balde recebe a mesma chuva, e isso entra na conta.']],
  ['area', 'Piso com água em teste', ['Não usar o local que está com água.', 'Não tirar o tampão do ralo.', 'Se aparecer água no andar de baixo, tire o tampão, faça uma foto e nos avise.']],
  ['obs', 'Local em observação', ['Não limpar, pintar nem consertar o local.', 'Se a mancha ou a fissura mudar, fazer uma foto e anotar o dia.', 'Anotar os dias de chuva.']],
];
// uma linha sobre o aparelho, para quem nunca viu um
const CURTO = {
  termo: 'Mostra as partes mais frias e mais quentes da superfície. Só aponta, não encosta.', umid: 'Encosta na parede e mede a umidade, sem furar.', dtect: 'Passa sobre a parede e mostra canos, fios e ferros escondidos.', fiss: 'Uma régua transparente mede a abertura da fissura.', percussao: 'Toques leves no revestimento: o som muda onde a peça está solta.', nivel: 'Mede a inclinação do piso, para ver se a água corre para o ralo.',
  eletrica: 'Um testador encaixa na tomada e mostra se a ligação está certa.', medidas: 'Um ponto de luz mede a distância entre as paredes.', endo: 'Uma câmera fina, que entra em ralos e frestas.', higro: 'Mede a temperatura e a umidade do ar.', tracador: 'Um corante próprio na água mostra por onde ela passa.', drone: 'Fotografa o telhado e a fachada de perto, sem andaime.',
};

// ---------- regras ----------
const daqui = s => GUIAS[s.tipo] || GUIAS.outro;
export const tituloGuia = s => daqui(s).tit;
export const palavraVis = s => (G.comVistoria(s.tipo) && s.tipo !== 'parecer' ? 'vistoria' : 'visita');
export const linhas = t => String(t || '').split('\n').map(x => x.trim()).filter(Boolean);
export const doVizinho = s => s.tipo === 'caut';
// o que vem depois: o documento e o prazo saem dos dados do serviço, enquanto ninguém escrever outro texto
function depoisDoServico(E, s) {
  const t = G.tipoServ(s.tipo), fixo = daqui(s).depois; if (fixo) return fixo; if (!t.laudo) return ['Depois da visita, combinamos os próximos passos.'];
  const n = String(s.prazo || '').trim(), pz = s.entrega && s.vistoria ? `, até ${G.dataBR(s.entrega)}` : /^\d+$/.test(n) && +n > 0 ? `, em até ${+n === 1 ? '1 dia útil' : `${n} dias úteis`} depois ${E.prazoDe === 'aceite' ? 'do aceite da proposta' : s.guia?.vis > 1 ? 'da última visita' : 'da visita'}` : '';
  return [`Entregamos o ${G.nomeDoc(s.tipo)} em PDF, com fotos e ART (o registro do serviço no CREA)${pz}.`, 'Depois da entrega, explicamos o resultado em linguagem simples e tiramos as suas dúvidas.'];
}
// texto do modelo: o da empresa ou, sem ele, o do app
export const baseGuia = (E, s, k) => E.guias?.[s.tipo]?.[k] ?? (k === 'depois' ? depoisDoServico(E, s) : k === 'ini' ? [daqui(s).ini] : daqui(s)[k] || []).join('\n');
export const textoGuia = (E, s, k) => s.guia?.tx?.[k] ?? baseGuia(E, s, k);
export const tempoGuia = (E, s) => s.guia?.tempo ?? E.guias?.[s.tipo]?.tempo ?? '';
// "Título: explicação" vira um passo com título
export const passos = t => linhas(t).map(x => { const m = x.match(/^([^:]{2,48}):\s+(.+)$/); return m ? [m[1], m[2].replace(/^./, y => y.toUpperCase())] : ['', x]; });
// as visitas marcadas: a data da ficha e as tarefas "Visita" que vêm depois dela
export function visitasDe(D, s) {
  const z = s.guia?.viz; if (doVizinho(s)) return z?.d ? [{ d: z.d, h: z.h || '' }] : [];
  const l = s.vistoria ? [{ d: s.vistoria, h: s.hora || '' }] : [];
  for (const a of D.atividades || []) if (a.servicoId === s.id && a.tipo === 'Visita' && a.data && !a.feitoEm && (!s.vistoria || a.data > s.vistoria)) l.push({ d: a.data, h: a.hora || '' });
  return l.sort((a, b) => (a.d + a.h).localeCompare(b.d + b.h));
}
export const quantasVis = (D, s) => Math.max(Number(s.guia?.vis) || 1, visitasDe(D, s).length);
export const ondeGuia = (s, c, ed) => (doVizinho(s) ? String(s.guia?.viz?.onde || '').trim() : ed ? [nomeEd(ed) !== nomeCli(c || {}) && nomeEd(ed) !== ed.endereco && nomeEd(ed), ed.endereco, ed.cidade].filter(cheio).join(', ') : '');
export const idsQuem = (E, s) => { const tem = new Set(E.engenheiros.map(e => e.id)), l = (s.guia?.quem || []).filter(id => tem.has(id)); return l.length || s.guia?.quem?.length === 0 ? l : [s.resp, E.rtId, E.engenheiros[0]?.id].filter(id => tem.has(id)).slice(0, 1); };
export const quemVai = (E, s) => idsQuem(E, s).map(id => E.engenheiros.find(e => e.id === id)).filter(e => cheio(e?.nome));
// os aparelhos que o cliente vai ver: os recursos que a empresa tem, com uma explicação curta
export const recursosGuia = E => recursosDe(E).filter(r => r.tem && cheio(r.t));
export const MAX_AP = 6;   // quantos aparelhos cabem no guia
export const idsAparelhos = (E, s) => { const l = recursosGuia(E).map(r => r.id); return (s.guia?.eq ?? idsDoServico(E, s)).filter(id => l.includes(id)).slice(0, MAX_AP); };
export const aparelhos = (E, s) => { const l = recursosGuia(E); return idsAparelhos(E, s).map(id => l.find(r => r.id === id)).map(r => ({ t: r.t, x: CURTO[r.id] || (String(r.x || '').match(/^.{10,160}?[.!?](?=\s|$)/)?.[0] ?? String(r.x || '').slice(0, 160)) })); };
// a empresa passa a usar os textos deste serviço nos próximos do mesmo tipo
export function guardarModelo(E, s) { const m = ((E.guias ||= {})[s.tipo] ||= {}); for (const [k, t] of Object.entries(s.guia?.tx || {})) m[k] = t; if (cheio(s.guia?.tempo)) m.tempo = s.guia.tempo.trim(); delete s.guia?.tx; return m; }

// ---------- envio ----------
const DIAS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
export const diaFalado = d => `${DIAS[new Date(`${d}T12:00`).getDay()]}, ${+d.slice(8) === 1 ? '1º' : +d.slice(8)} de ${G.MESES[+d.slice(5, 7) - 1]}`;
export const horaFalada = t => { const [a, b] = String(t).split(':'); return +b ? `${+a}h${b}` : `${+a} h`; };
export const quandoFalado = v => `${diaFalado(v.d)}${v.h ? `, às ${horaFalada(v.h)}` : ''}`;
export function mensagemGuia(D, s, { oi, c, ed, E }) {
  const l = visitasDe(D, s), p = palavraVis(s), viz = doVizinho(s), q = quemVai(E, s), onde = ondeGuia(s, c, ed), tempo = tempoGuia(E, s), pede = linhas(textoGuia(E, s, 'pede')), n = quantasVis(D, s);
  return [`${oi} ${viz ? `Aqui é da ${E.nome}. Vamos fazer a vistoria do seu imóvel antes da obra vizinha.` : ''} ${l[0] ? `${viz ? 'Ela' : `A sua ${p}`} ${s.guia?.data && avisado(D, s) === 'mudou' ? 'mudou' : 'está marcada'} para ${quandoFalado(l[0])}.` : `Vamos combinar o dia da ${viz ? 'visita' : `sua ${p}`}?`}`.replace(/\s+/g, ' ').trim(),
    [cheio(onde) && `Local: ${onde}`, (q.length || cheio(s.guia?.mais)) && `Quem vai: ${[...q.map(e => e.nome), s.guia?.mais].filter(cheio).join(' e ')}`, cheio(tempo) && `Duração: ${tempo}${n > 1 ? ' por visita' : ''}`, ...l.slice(1).map((v, i) => `${i + 2}ª visita: ${quandoFalado(v)}`)].filter(Boolean).join('\n'),
    pede.length ? `Para tudo dar certo, pedimos:\n${pede.map(x => `• ${x}`).join('\n')}` : '', 'O guia em PDF explica o que vamos fazer e o que vem depois. Se precisar mudar o horário, é só me avisar.', E.nome].filter(Boolean).join('\n\n');
}
// o que foi avisado ao cliente: '' ainda não, 'ok', 'mudou' (a data ou a hora foi marcada ou mudou depois do envio)
export function avisado(D, s) {
  const g = s.guia; if (!g?.em) return ''; const v = visitasDe(D, s)[0];
  if (doVizinho(s)) { const z = g.viz || {}, x = (g.envs || []).find(y => mesmo(y.onde, z.onde)); return x ? (v && (x.d !== v.d || x.h !== v.h) ? 'mudou' : 'ok') : cheio(z.onde) ? '' : 'ok'; }
  return v && ((g.data || '') !== v.d || (g.hora || '') !== v.h) ? 'mudou' : 'ok';
}
const mesmo = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();
// na cautelar, cada morador recebe o seu: guarda para quem já foi
export function anotarEnvio(D, s, h = G.hojeISO()) {
  const v = visitasDe(D, s)[0], g = (s.guia ||= {}); Object.assign(g, { em: h, data: v?.d || '', hora: v?.h || '' });
  if (doVizinho(s)) g.envs = [...(g.envs || []).filter(y => !mesmo(y.onde, g.viz?.onde)), { onde: String(g.viz?.onde || '').trim(), d: v?.d || '', h: v?.h || '', em: h }];
}
export const rotuloEnvio = (D, s) => { const a = avisado(D, s); return a === '' ? 'Mandar o guia' : a === 'mudou' ? (s.guia.data ? 'Avisar a nova data' : 'Avisar a data') : ''; };
// o guia ainda faz sentido: serviço fechado, com a visita por acontecer
export const cabeGuia = (s, h = G.hojeISO()) => temGuia(s) && ['fechado', 'execucao'].includes(s.etapa) && (!s.vistoria || s.vistoria >= h);
