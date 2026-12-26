// Depois da entrega: apresentar o laudo, dar baixa na ART, pedir uma avaliação e voltar a falar com o cliente.
// Os lembretes nascem quando a entrega é registrada e ficam no próprio serviço (s.pos). Cada um pode ser feito, mudar de data ou não se aplicar.
import * as G from './gestao.js';

// ---------- regras ----------
export const ITENS = ['apr', 'art', 'aval', 'volta'], ICO = { apr: 'apresenta', art: 'doc', aval: 'avalia', volta: 'contato' };
const CFG = { apr: 'posApr', art: 'posArt', aval: 'posAval', volta: 'posVolta' }, ligado = (E, k) => E?.[CFG[k]] !== false;   // a empresa pode desligar um deles para todos os serviços
// o motivo de voltar a falar muda com o serviço. n: dias depois da entrega. p: a pergunta que vai na mensagem. sem: não há mensagem, só o que conferir
const REPARO = { n: 90, t: 'Perguntar como estão os reparos', p: 'Como estão os reparos que ele aponta? Se surgiu dúvida para contratar ou acompanhar algum deles, posso ajudar.' };
const CORRIGIU = { n: 60, t: 'Perguntar se os pontos foram corrigidos', p: 'Os pontos que ele aponta já foram corrigidos? Se já foram, posso voltar e conferir um por um.' };
const VOLTA = {
  insp: REPARO, auto: REPARO, receb: CORRIGIU, areas: CORRIGIU, obra: CORRIGIU,
  caut: { n: 180, t: 'Perguntar se a obra terminou', p: 'A obra já terminou? Uma nova vistoria, comparada com a primeira, mostra se algo mudou.' },
  invest: { n: 90, t: 'Perguntar se o problema foi resolvido', p: 'O problema que investigamos foi resolvido? Se ele voltou, ou se o reparo ainda não começou, me conte: posso ajudar no próximo passo.' },
  compra: { n: 30, t: 'Perguntar se a compra foi adiante', p: 'A compra foi adiante? Se for, vale conferir o imóvel de novo antes de receber as chaves.' },
  loc: { n: 330, t: 'Perguntar se há entrada ou saída prevista', p: 'Há entrada ou saída de inquilino prevista? A vistoria feita antes da entrega das chaves evita dúvida na devolução.' },
  assist: { n: 60, t: 'Perguntar sobre o processo', p: 'Houve alguma novidade no processo? Se o juiz abrir prazo para falar sobre o laudo do perito, me avise logo: o parecer do assistente técnico sai no mesmo prazo.' },
  orient: { n: 10, t: 'Perguntar pelo próximo passo', p: 'Conseguiu fazer o que conversamos? Se surgiu dúvida, ou se quiser seguir com o serviço que indiquei, me diga.' },
  pericia: { n: 30, t: 'Conferir o andamento do processo', sem: true, x: 'Veja se há pedido de esclarecimento ou audiência marcada.' },
}, OUTRA = { n: 90, t: 'Voltar a falar com o cliente', p: 'O documento ajudou a resolver a questão? Se precisar de um complemento, me avise.' };
export const volta = tipo => VOLTA[tipo] || OUTRA;
// a visita de levantamento termina na proposta do serviço, e não tem ART. Na perícia e na assistência judicial não se pede avaliação; a cautelar, a locação e a constatação registram o que havia no dia e não costumam ter apresentação
export function quais(tipo) { const t = G.tipoServ(tipo); return t.mensal || t.id === 'visita' ? [] : ITENS.filter(k => (k !== 'apr' || (t.laudo && !['caut', 'loc', 'const', 'pericia', 'assist'].includes(t.id))) && (k !== 'aval' || !['pericia', 'assist'].includes(t.id))); }
export const titulo = (k, tipo) => ({ apr: `Apresentar o ${G.nomeDoc(tipo)}`, art: 'Dar baixa na ART', aval: 'Pedir uma avaliação', volta: volta(tipo).t })[k];
export const porque = (k, tipo) => ({ apr: 'Explicar os pontos principais evita dúvida e mostra o que vem primeiro.', art: 'Terminou o serviço: peça a baixa no portal do Crea, com o motivo e as atividades concluídas. Até lá, a participação do profissional não conta como concluída.', aval: 'Peça a todos os clientes, sem pedir só elogio e sem oferecer nada em troca: é a regra do Google.', volta: volta(tipo).x || 'Um contato no momento certo ajuda o cliente e abre espaço para o próximo serviço.' })[k];
const util = d => G.maisUteis(G.maisDias(d, -1), 1);   // o próprio dia, se for útil, ou o dia útil seguinte
const dataDe = (k, tipo, em) => (k === 'apr' ? G.maisUteis(em, 2) : k === 'art' ? G.maisUteis(em, 3) : util(G.maisDias(em, k === 'aval' ? 7 : volta(tipo).n)));
// cria os lembretes que faltam, contados da entrega. O que já foi feito ou dispensado não muda; o que cairia no passado vai para o próximo dia útil
export function criar(s, E, em = s.entregueEm || G.hojeISO(), h = G.hojeISO()) {
  const p = s.pos || {}, l = quais(s.tipo); if (!l.length) return null; const novo = k => { const d = dataDe(k, s.tipo, em); return { d: d < h ? G.maisUteis(h, 1) : d }; };
  return (s.pos = Object.fromEntries(l.filter(k => p[k] || ligado(E, k)).map(k => [k, p[k]?.ok || p[k]?.nao ? p[k] : novo(k)])));
}
// serviço entregue há pouco e ainda sem lembretes: a ficha oferece um botão para criar. Os antigos não ganham nada sozinhos
export const oferece = (s, E, h = G.hojeISO()) => !Object.keys(s.pos || {}).length && quais(s.tipo).some(k => ligado(E, k)) && G.entre(s.entregueEm || s.fimEm || h, h) <= 120;
// como está cada lembrete. A apresentação marcada na agenda conta como marcada; a tarefa feita conta como feita
export function estado(D, s) {
  if (!s.pos) return []; const ap = D.atividades.filter(a => a.servicoId === s.id && a.tipo === 'Apresentar o laudo').sort((a, b) => (b.data || '').localeCompare(a.data || '')), ab = ap.find(a => !a.feitoEm), fe = ap.find(a => a.feitoEm);
  return ITENS.filter(k => s.pos[k]).map(k => { const x = s.pos[k], tar = k === 'apr' && !x.ok && !x.nao ? ab || null : null; return { k, t: titulo(k, s.tipo), d: x.d || '', ok: x.ok || (k === 'apr' && !x.nao && !ab && fe ? fe.feitoEm : ''), nao: !!x.nao, tar }; });
}
export const texto = (x, h = G.hojeISO()) => (x.nao ? 'não se aplica' : x.ok ? `feito em ${G.dataBR(x.ok)}` : x.tar ? `marcado para ${G.dataBR(x.tar.data).slice(0, 5)}${x.tar.hora ? ` às ${x.tar.hora}` : ''}` : x.d <= h ? 'para fazer agora' : `o app lembra em ${G.dataBR(x.d)}`);
// avisos do Meu dia. A baixa da ART é obrigação e fica até ser resolvida; os outros descem para "Para acompanhar" e somem depois de um tempo
export function avisosDepois(D, nome, h = G.hojeISO()) {
  return D.servicos.filter(s => s.pos && ['entregue', 'fim'].includes(s.etapa)).flatMap(s => estado(D, s).filter(x => !x.ok && !x.nao && !x.tar && x.d).map(x => ({ ...x, n: G.entre(h, x.d) })).filter(x => x.n <= (x.k === 'volta' ? 7 : 3) && (x.k === 'art' || x.n >= -45)).map(x => ({ k: ICO[x.k], g: x.k === 'art' ? 'prazo' : x.n < -15 ? 'acomp' : 'tarefa', u: x.k === 'art' ? 5 : 7, t: x.t, s: [nome(s.clienteId), G.tipoServ(s.tipo).t].filter(Boolean).join(' · '), h: `#/s/${s.id}`, d: x.d, n: x.n, id: `${s.id}|${x.k}`, sid: s.id, cid: s.clienteId, pk: x.k, a: 'depois', nota: porque(x.k, s.tipo) })));
}
export const numArt = (D, s) => (s.reg?.art || '').trim() || D.vistorias.filter(v => v.servicoId === s.id).map(v => (v.responsavel?.art || '').trim()).find(Boolean) || '';
