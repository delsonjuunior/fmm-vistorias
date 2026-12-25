// Agenda: o que está marcado, o que bate no mesmo horário e o que é de hoje. Regras sem tela.
// O Início, o Meu dia, a Agenda e a ficha do serviço usam estas mesmas contas.
import * as G from './gestao.js';
import * as R from './clientes.js';
import { eventosAssess } from './assessoria.js';
import { verificando, dataRef } from './revisao.js';
import { nomeTipo } from './parecer.js';

const { cheio } = R;

// vistorias e entregas marcadas nos serviços, visitas e demandas da assessoria. D: dados da gestão
export function eventos(D, h = G.hojeISO()) {
  const l = []; for (const s of D.servicos) {
    if (!['fechado', 'execucao', 'contato', 'proposta'].includes(s.etapa)) continue;
    const c = D.clientes.find(x => x.id === s.clienteId), e = c?.edifs.find(x => x.id === s.edId), nome = `${c ? R.nomeCli(c) : 'Cliente'} · ${G.tipoServ(s.tipo).t}`, local = e ? [e.endereco, e.cidade].filter(cheio).join(', ') : '';
    if (s.vistoria && s.vistoria >= h) l.push({ id: `v-${s.id}`, t: s.tipo === 'visita' ? 'Visita técnica' : 'Vistoria', s: s.tipo === 'visita' ? nome.split(' · ')[0] : nome, data: s.vistoria, hora: s.hora, min: DURACAO[s.tipo] || DURACAO.vistoria, h: `#/s/${s.id}`, local, tel: c?.telefone, quem: s.resp || '' });
    if (s.entrega && ['fechado', 'execucao'].includes(s.etapa)) l.push({ id: `e-${s.id}`, t: G.tipoServ(s.tipo).mensal ? 'Prazo do serviço' : `Entregar o ${G.nomeDoc(s.tipo)}`, s: nome, data: s.entrega, h: `#/s/${s.id}`, k: 'entrega' });
  } return [...l, ...eventosAssess(D, h)];
}

// ---------- dois compromissos no mesmo horário ----------
const minutos = t => { const [a, b] = String(t).split(':').map(Number); return a * 60 + (b || 0); };
export const DURACAO = { vistoria: 180, visita: 120, tarefa: 60 };   // minutos que o app reserva para cada compromisso
// tudo o que já está marcado em um dia, menos o próprio compromisso (id). Tarefa: só a que tem hora ou é visita
export function doDiaMarcado(D, data, id = '') {
  if (!data) return []; const cli = k => D.clientes.find(c => c.id === k), nome = a => { const s = D.servicos.find(x => x.id === a.servicoId), c = cli(a.clienteId || s?.clienteId); return c ? R.nomeCli(c) : ''; };
  const ev = eventos(D, data).filter(e => e.data === data && !e.k && e.id !== id), tar = (D.atividades || []).filter(a => !a.feitoEm && a.data === data && a.id !== id && (a.hora || a.tipo === 'Visita')).map(a => ({ id: a.id, t: a.titulo || a.tipo, s: nome(a), hora: a.hora || '', min: a.tipo === 'Visita' ? DURACAO.vistoria : DURACAO.tarefa, h: a.servicoId ? `#/s/${a.servicoId}/tarefas` : '#/gestao/agenda', quem: a.quem || '' }));
  return [...ev, ...tar].sort((a, b) => (a.hora || '99').localeCompare(b.hora || '99'));
}
// x: { data, hora, min, id, quem }. bate: o que cai no mesmo horário; dia: o resto do que já está marcado para aquele dia
export function choque(D, x) {
  const l = doDiaMarcado(D, x.data, x.id), de = x.hora ? minutos(x.hora) : null, ate = de + (x.min || DURACAO.vistoria);
  const junto = e => de !== null && !!e.hora && minutos(e.hora) < ate && de < minutos(e.hora) + (e.min || 60), outro = e => !!x.quem && !!e.quem && x.quem !== e.quem;   // duas pessoas da equipe podem ir a dois lugares ao mesmo tempo
  return { bate: l.filter(e => junto(e) && !outro(e)), dia: l.filter(e => !junto(e) || outro(e)) };
}
// domingo e feriado nacional: dá para marcar, mas o app avisa
export const diaParado = d => (!d ? '' : G.feriado(d) ? 'É feriado nacional.' : new Date(`${d}T12:00`).getDay() === 0 ? 'Cai em um domingo.' : '');

// ---------- o que é de hoje ----------
// endereço só do imóvel do serviço, ou do único imóvel do cliente: na dúvida, o app não adivinha para onde ir
export const onde = (c, edId) => { const e = c?.edifs?.find(x => x.id === edId) || (!edId && c?.edifs?.length === 1 ? c.edifs[0] : null); return e && cheio(e.endereco) ? { endereco: e.endereco, cidade: e.cidade } : null; };
// quem chamar: a pessoa que cuida daquilo (abre o imóvel, aprova, recebe a cobrança), depois quem responde pelo cliente
export const contato = (c, faz) => { if (!c) return {}; const k = (c.contatos || []).find(x => x.faz?.includes(faz) && cheio(x.telefone)) || [R.responsavel(c)].find(x => cheio(x?.telefone)); return k ? { tel: k.telefone, nome: k.nome } : { tel: c.telefone, nome: '' }; };
export const FAZ = { Visita: 'visita', 'Ligar ou escrever': 'aprova', 'Enviar proposta': 'aprova', 'Pedir documentos': 'aprova', Entregar: 'laudo', Cobrar: 'cobra' };
// D: { clientes, servicos, atividades, vistorias, demandas, visitas }. Devolve o que é de hoje, o que vem amanhã e o que atrasou
export function doDia(D, nomeTrab, h = G.hojeISO()) {
  const am = G.maisDias(h, 1), l = [], cli = id => D.clientes.find(c => c.id === id), serv = id => D.servicos.find(s => s.id === id);
  for (const e of eventos(D, h)) {
    const s = serv(e.sid || e.id.slice(2)), c = cli(s.clienteId), v = !e.sid && D.vistorias.find(x => x.servicoId === s.id && !x.emitidoEm);
    l.push({ id: e.id, k: e.k || 'vistoria', d: e.data, hora: e.hora || '', t: e.t, s: e.s, h: v ? `#/v/${v.id}` : e.h, sid: s.id, ...(e.k ? {} : { local: onde(c, s.edId), ...contato(c, 'visita') }) });
  }
  // laudo preparado antes, com a vistoria para hoje ou amanhã. O que foi aberto no próprio dia já está no alto da lista
  for (const v of D.vistorias) {
    const d = dataRef(v); if (v.tipoLaudo === 'croqui' || v.emitidoEm || (d !== h && d !== am) || G.diaDe(v.criadoEm) >= d || serv(v.servicoId)?.vistoria === d) continue;
    l.push({ id: `l-${v.id}`, k: 'vistoria', d, hora: '', t: verificando(v) ? 'Revistoria' : 'Vistoria', s: [cheio(v.cliente.nome) ? v.cliente.nome.trim() : nomeTrab(v), nomeTipo(v)].filter(Boolean).join(' · '), h: `#/v/${v.id}`, local: cheio(v.imovel.endereco) ? v.imovel : null, tel: v.cliente.telefone, nome: '' });
  }
  for (const a of D.atividades) if (!a.feitoEm && a.data) {
    const s = serv(a.servicoId), c = cli(a.clienteId || s?.clienteId);
    l.push({ id: a.id, k: 'tarefa', d: a.data, hora: a.hora || '', t: a.titulo || a.tipo, s: c ? R.nomeCli(c) : '', h: s ? `#/s/${s.id}/tarefas` : '#/gestao/agenda', ...(a.tipo === 'Visita' ? { local: onde(c, s?.edId) } : {}), ...(FAZ[a.tipo] ? contato(c, FAZ[a.tipo]) : {}) });
  }
  const ordem = ['vistoria', 'entrega', 'demanda', 'tarefa'], no = f => l.filter(f).sort((a, b) => (a.hora || '99').localeCompare(b.hora || '99') || ordem.indexOf(a.k) - ordem.indexOf(b.k));
  return { h, hoje: no(x => x.d === h), amanha: no(x => x.d === am), atraso: no(x => x.d < h) };
}
