// Agenda: o que está marcado, o que bate no mesmo horário e o que é de hoje. Regras sem tela.
// O Início, o Meu dia, a Agenda e a ficha do serviço usam estas mesmas contas.
import * as G from './gestao.js';
import * as R from './clientes.js';
import { eventosAssess } from './assessoria.js';
import { voltou, dataRef } from './revisao.js';
import { nomeTipo } from './parecer.js';
import { eventosPrazo } from './intimacao.js';

const { cheio } = R;

const daVistoria = (D, s) => {
  const c = D.clientes.find(x => x.id === s.clienteId), e = c?.edifs.find(x => x.id === s.edId), n = c ? R.nomeCli(c) : 'Cliente';
  return { id: `v-${s.id}`, sid: s.id, c: G.tipoServ(s.tipo).c, t: G.ehVisita(s.tipo) ? G.tipoServ(s.tipo).c : 'Vistoria', s: G.ehVisita(s.tipo) ? n : `${n} · ${G.tipoServ(s.tipo).t}`, n, cid: e?.cidade || '', data: s.vistoria, hora: s.hora, min: duraServ(s), h: `#/s/${s.id}`, local: e ? [e.endereco, e.cidade].filter(cheio).join(', ') : '', tel: c?.telefone, quem: s.resp || '' };
};
// vistorias e entregas marcadas nos serviços, visitas e demandas da assessoria. D: dados da gestão
export function eventos(D, h = G.hojeISO()) {
  const l = []; for (const s of D.servicos) {
    if (!['fechado', 'execucao', 'contato', 'proposta'].includes(s.etapa)) continue;
    if (s.vistoria && s.vistoria >= h) { const { sid, c, n, cid, ...v } = daVistoria(D, s); l.push(v); }
    if (s.entrega && ['fechado', 'execucao'].includes(s.etapa)) l.push({ id: `e-${s.id}`, t: G.tipoServ(s.tipo).mensal ? 'Prazo do serviço' : `Entregar o ${G.nomeDoc(s.tipo)}`, s: `${R.nomeCli(D.clientes.find(x => x.id === s.clienteId) || { nome: 'Cliente' })} · ${G.tipoServ(s.tipo).t}`, data: s.entrega, h: `#/s/${s.id}`, k: 'entrega', quem: s.resp || '' });
  } return [...l, ...eventosPrazo(D, h), ...eventosAssess(D, h)];
}

// ---------- dois compromissos no mesmo horário ----------
const minutos = t => { const [a, b] = String(t).split(':').map(Number); return a * 60 + (b || 0); }, p2 = n => String(n).padStart(2, '0');
export const DURACAO = { vistoria: 180, visita: 120, tarefa: 60, laudo: 240 };   // minutos que o app reserva para cada compromisso, enquanto a pessoa não escolhe outra duração
export const duraServ = s => +s.dur || DURACAO[s.tipo] || DURACAO.vistoria, duraTar = a => +a.dur || (a.tipo === 'Visita' ? DURACAO.vistoria : a.tipo === 'Escrever o laudo' ? DURACAO.laudo : DURACAO.tarefa);
const DURAS = [[30, '30 minutos'], [60, '1 hora'], [90, '1 hora e meia'], [120, '2 horas'], [180, '3 horas'], [240, '4 horas'], [300, '5 horas'], [360, '6 horas'], [480, 'O dia todo']];
// a duração que veio do Google Agenda pode não estar na lista (45 minutos, 1h15): entra nela, para o campo mostrar o que vale
export const falaDura = n => (n < 60 ? `${n} minutos` : n % 60 ? `${Math.floor(n / 60)}h${p2(n % 60)}` : `${n / 60} ${n === 60 ? 'hora' : 'horas'}`);
export const duras = n => (!+n || DURAS.some(([v]) => v === +n) ? DURAS : [...DURAS, [+n, falaDura(+n)]].sort((a, b) => a[0] - b[0]));
// tudo o que já está marcado em um dia, menos o próprio compromisso (id). Tarefa: só a que tem hora ou é visita. D.google: o que veio do Google Agenda e ocupa a pessoa
export function doDiaMarcado(D, data, id = '') {
  if (!data) return []; const cli = k => D.clientes.find(c => c.id === k), nome = a => { const s = D.servicos.find(x => x.id === a.servicoId), c = cli(a.clienteId || s?.clienteId); return c ? R.nomeCli(c) : ''; };
  const goo = (D.google || []).filter(e => e.data === data && e.hora && !e.livre), ev = eventos(D, data).filter(e => e.data === data && !e.k && e.id !== id), tar = (D.atividades || []).filter(a => !a.feitoEm && a.data === data && a.id !== id && (a.hora || a.tipo === 'Visita')).map(a => ({ id: a.id, t: a.titulo || a.tipo, s: nome(a), hora: a.hora || '', min: duraTar(a), laudo: a.tipo === 'Escrever o laudo', h: a.servicoId ? `#/s/${a.servicoId}/tarefas` : '#/gestao/agenda', quem: a.quem || '' }));
  return [...ev, ...tar, ...goo].sort((a, b) => (a.hora || '99').localeCompare(b.hora || '99'));
}
// x: { data, hora, min, id, quem }. bate: o que cai no mesmo horário; dia: o resto do que já está marcado para aquele dia
export function choque(D, x) {
  const l = doDiaMarcado(D, x.data, x.id), de = x.hora ? minutos(x.hora) : null, ate = de + (x.min || DURACAO.vistoria);
  const junto = e => de !== null && !!e.hora && minutos(e.hora) < ate && de < minutos(e.hora) + (e.min || 60), outro = e => !!x.quem && !!e.quem && x.quem !== e.quem;   // duas pessoas da equipe podem ir a dois lugares ao mesmo tempo
  return { bate: l.filter(e => junto(e) && !outro(e)), dia: l.filter(e => !junto(e) || outro(e)) };
}
// domingo e feriado nacional: dá para marcar, mas o app avisa
export const diaParado = d => (!d ? '' : G.feriado(d) ? 'É feriado nacional.' : new Date(`${d}T12:00`).getDay() === 0 ? 'Cai em um domingo.' : '');

// ---------- a semana ----------
export const EXPED = [8, 12, 13, 18];   // manhã e tarde: os horários que o app oferece como livres
export const hhmm = m => `${p2(Math.floor(m / 60))}:${p2(m % 60)}`;
export const falaHora = t => { const [a, b] = (typeof t === 'number' ? hhmm(t) : t).split(':'); return +b ? `${+a}h${b}` : `${+a} h`; };   // 10 h, 10h30
export const segunda = d => { const n = new Date(`${d}T12:00`).getDay(); return G.maisDias(d, n ? 1 - n : -6); };
// no domingo, a semana que interessa é a que começa no dia seguinte
export const semanaDe = (h = G.hojeISO()) => segunda(new Date(`${h}T12:00`).getDay() ? h : G.maisDias(h, 1));
export const TIPO_TAR = { Visita: 'vis', 'Reunião': 'reu', 'Escrever o laudo': 'laudo', 'Apresentar o laudo': 'apr' };
const outraPessoa = (a, b) => !!a.quem && !!b.quem && a.quem !== b.quem;
// os sete dias a partir da segunda-feira ini. Cada dia: com (o que tem hora), sem (o que só tem data), livre ('dia', 'manha', 'tarde' ou '') e par (feriado ou domingo).
// k: vis (vistoria e visita), laudo (horas de escrever), apr (apresentar o laudo), tar, entrega, demanda, prazo, google (só leitura). ok: já feito. quem: só o que é de uma pessoa e o que não tem responsável
export function semana(D, ini, { quem = '', h = G.hojeISO(), agora = 0, nomeTrab = v => v.numero || '' } = {}) {
  const fim = G.maisDias(ini, 6), no = d => !!d && d >= ini && d <= fim, cli = id => D.clientes.find(c => c.id === id), serv = id => D.servicos.find(s => s.id === id), l = [];
  for (const s of D.servicos) {
    if (s.etapa === 'perdido') continue; const v = daVistoria(D, s); if (no(s.vistoria)) l.push({ ...v, k: 'vis' });
    if (['fechado', 'execucao'].includes(s.etapa) && no(s.entrega)) l.push({ id: `e-${s.id}`, sid: s.id, k: 'entrega', t: G.tipoServ(s.tipo).mensal ? 'Prazo do serviço' : `Entregar o ${G.nomeDoc(s.tipo)}`, s: v.n, data: s.entrega, h: v.h, quem: v.quem });
    if (['entregue', 'fim'].includes(s.etapa) && no(s.entregueEm) && !G.ehVisita(s.tipo)) l.push({ id: `f-${s.id}`, sid: s.id, k: 'entrega', t: `${G.nomeDoc(s.tipo).replace(/^./, x => x.toUpperCase())} entregue`, s: v.n, data: s.entregueEm, h: v.h, quem: v.quem, ok: true });
  }
  for (const e of eventosAssess(D, h)) if (no(e.data)) l.push({ ...e, k: e.k || 'vis' });
  for (const e of eventosPrazo(D, h, true)) if (no(e.data)) l.push(e);
  for (const v of D.visitas || []) if (no(v.feitaEm)) { const c = cli(v.clienteId); l.push({ id: `a-${v.id}`, sid: v.servicoId, k: 'vis', t: 'Visita técnica', s: c ? R.nomeCli(c) : '', data: v.feitaEm, hora: v.data === v.feitaEm ? v.hora : '', min: v.dur || 180, h: `#/a/${v.servicoId}/visitas/${v.id}`, ok: true, quem: D.E?.engenheiros?.find(x => x.nome === v.quem)?.id || '' }); }
  for (const a of D.atividades) if (no(a.data)) { const s = serv(a.servicoId), c = cli(a.clienteId || s?.clienteId), fora = a.tipo === 'Visita' || G.ehReuniao(a), o = lugar(a, c, s?.edId); l.push({ id: a.id, aid: a.id, sid: a.servicoId, k: TIPO_TAR[a.tipo] || 'tar', tt: a.tipo, t: a.titulo || a.tipo, s: c ? R.nomeCli(c) : '', data: a.data, hora: a.hora, min: duraTar(a), h: s ? `#/s/${s.id}/tarefas` : '', quem: a.quem || '', ok: !!a.feitoEm, local: o ? [o.endereco, o.cidade].filter(cheio).join(', ') : '', tel: fora ? c?.telefone : '', ...(a.meio ? { meio: G.meioDe(a), link: a.link || '' } : {}) }); }
  for (const v of D.vistorias) if (!v.servicoId && v.tipoLaudo !== 'croqui' && no(dataRef(v))) l.push({ id: `l-${v.id}`, k: 'vis', t: voltou(v) ? 'Revistoria' : 'Vistoria', s: cheio(v.cliente?.nome) ? v.cliente.nome.trim() : nomeTrab(v), data: dataRef(v), hora: '', h: `#/v/${v.id}`, ok: !!v.emitidoEm, quem: '' });
  for (const e of D.google || []) if (no(e.data)) l.push(e);
  const meus = l.filter(e => !quem || !e.quem || e.quem === quem);
  return Array.from({ length: 7 }, (_, i) => {
    const d = G.maisDias(ini, i), do1 = meus.filter(e => e.data === d), par = diaParado(d), com = do1.filter(e => /^\d\d:\d\d$/.test(e.hora || '')).map(e => { const de = minutos(e.hora); return { ...e, de, ate: Math.min(1439, de + (e.min || 60)) }; }).sort((a, b) => a.de - b.de || b.ate - a.ate);
    const vago = (a, b) => !par && d >= h && (d > h || agora < (a + (b - a) / 2) * 60) && !com.some(e => !e.ok && !e.livre && e.de < b * 60 && e.ate > a * 60), m = vago(EXPED[0], EXPED[1]), t = vago(EXPED[2], EXPED[3]);
    return { d, com, sem: do1.filter(e => !com.some(x => x.id === e.id)).sort((a, b) => !!a.ok - !!b.ok), par, livre: m && t ? 'dia' : m ? 'manha' : t ? 'tarde' : '' };
  });
}
// as semanas que cobrem o mês m ('2026-12'), de segunda a domingo, com os dias do mês vizinho que completam a primeira e a última
export function mes(D, m, op) { const out = []; for (let ini = segunda(`${m}-01`); ini.slice(0, 7) <= m; ini = G.maisDias(ini, 7)) out.push(semana(D, ini, op)); return out; }
// o mesmo compromisso anotado nos dois lugares, antes de ligar o Google: começa na mesma hora e o título de lá traz o nome do cliente
const limpo = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), repetido = (g, e) => g.de === e.de && limpo(e.n ?? e.s).split(/[^a-z0-9]+/).some(p => p.length > 3 && !COMUNS.test(p) && limpo(g.t).includes(p));
const COMUNS = /^(cond|condominio|edificio|residencial|cliente|laudo|vistoria|visita|engenharia|construtora|jardim|parque|santos|silva|souza)$/;
// pares que se encontram, de hoje em diante. a começa antes de b (ou é o mais longo). Com um compromisso do Google, b é sempre o do app, que é o que dá para mudar aqui
export function encontros(dias, h = G.hojeISO()) {
  const goo = e => e.k === 'google', igual = (a, b) => (goo(a) ? repetido(a, b) : goo(b) && repetido(b, a)), out = []; for (const x of dias) if (x.d >= h) { const l = x.com.filter(e => !e.ok && !e.livre); l.forEach((a, i) => l.slice(i + 1).forEach(b => { if (b.de < a.ate && !outraPessoa(a, b) && !(goo(a) && goo(b)) && !igual(a, b)) out.push(goo(b) ? { d: x.d, a: b, b: a } : { d: x.d, a, b }); })); } return out;
}
// primeiro horário livre para um compromisso de min minutos, naquele dia, a partir de desde (em minutos). Deixa uma hora entre um lugar e outro e não começa no almoço
export function vagaNoDia(D, d, min, { desde = EXPED[0] * 60, quem = '', id = '' } = {}) {
  const l = doDiaMarcado(D, d, id).filter(e => e.hora && !outraPessoa(e, { quem })).map(e => [minutos(e.hora) - 60, minutos(e.hora) + (e.min || 60) + 60]);
  for (let t = Math.ceil(desde / 30) * 30; t + min <= EXPED[3] * 60; t += 30) if (!(t >= EXPED[1] * 60 && t < EXPED[2] * 60) && !l.some(([a, b]) => t < b && t + min > a)) return hhmm(t); return '';
}

// ---------- o que é de hoje ----------
// endereço só do imóvel do serviço, ou do único imóvel do cliente: na dúvida, o app não adivinha para onde ir
export const onde = (c, edId) => { const e = c?.edifs?.find(x => x.id === edId) || (!edId && c?.edifs?.length === 1 ? c.edifs[0] : null); return e && cheio(e.endereco) ? { endereco: e.endereco, cidade: e.cidade } : null; };
// onde é a tarefa: só a visita e a reunião presencial têm endereço. O que a pessoa escreveu vale mais que o do imóvel
export const lugar = (a, c, edId) => (a.tipo !== 'Visita' && G.meioDe(a) !== 'pres' ? null : cheio(a.local) ? { endereco: a.local, cidade: '' } : onde(c, edId));
// quem chamar: a pessoa que cuida daquilo (abre o imóvel, aprova, recebe a cobrança), depois quem responde pelo cliente
export const contato = (c, faz) => { if (!c) return {}; const k = (c.contatos || []).find(x => x.faz?.includes(faz) && cheio(x.telefone)) || [R.responsavel(c)].find(x => cheio(x?.telefone)); return k ? { tel: k.telefone, nome: k.nome } : { tel: c.telefone, nome: '' }; };
export const FAZ = { Visita: 'visita', 'Reunião': 'aprova', 'Ligar ou escrever': 'aprova', 'Enviar proposta': 'aprova', 'Pedir documentos': 'aprova', Entregar: 'laudo', 'Apresentar o laudo': 'laudo', Cobrar: 'cobra' };
// D: { clientes, servicos, atividades, vistorias, demandas, visitas }. Devolve o que é de hoje, o que vem amanhã e o que atrasou
export function doDia(D, nomeTrab, h = G.hojeISO()) {
  const am = G.maisDias(h, 1), l = [], cli = id => D.clientes.find(c => c.id === id), serv = id => D.servicos.find(s => s.id === id);
  for (const e of eventos(D, h)) {
    if (e.k === 'prazo') { l.push({ id: e.id, k: e.k, d: e.data, hora: '', t: e.t, s: e.s, h: e.h, sid: e.sid }); continue; }
    const s = serv(e.sid || e.id.slice(2)), c = cli(s.clienteId), v = !e.sid && D.vistorias.find(x => x.servicoId === s.id && !x.emitidoEm);
    l.push({ id: e.id, k: e.k || 'vistoria', d: e.data, hora: e.hora || '', t: e.t, s: e.s, h: v ? `#/v/${v.id}` : e.h, sid: s.id, ...(e.k ? {} : { local: onde(c, s.edId), ...contato(c, 'visita') }) });
  }
  // laudo preparado antes, com a vistoria para hoje ou amanhã. O que foi aberto no próprio dia já está no alto da lista
  for (const v of D.vistorias) {
    const d = dataRef(v); if (v.tipoLaudo === 'croqui' || v.emitidoEm || (d !== h && d !== am) || G.diaDe(v.criadoEm) >= d || serv(v.servicoId)?.vistoria === d) continue;
    l.push({ id: `l-${v.id}`, k: 'vistoria', d, hora: '', t: voltou(v) ? 'Revistoria' : 'Vistoria', s: [cheio(v.cliente.nome) ? v.cliente.nome.trim() : nomeTrab(v), nomeTipo(v)].filter(Boolean).join(' · '), h: `#/v/${v.id}`, local: cheio(v.imovel.endereco) ? v.imovel : null, tel: v.cliente.telefone, nome: '' });
  }
  for (const a of D.atividades) if (!a.feitoEm && a.data) {
    const s = serv(a.servicoId), c = cli(a.clienteId || s?.clienteId);
    l.push({ id: a.id, k: 'tarefa', tt: a.tipo, d: a.data, hora: a.hora || '', t: a.titulo || a.tipo, s: c ? R.nomeCli(c) : '', h: s ? `#/s/${s.id}/tarefas` : '#/gestao/agenda', ...(a.tipo === 'Visita' || G.meioDe(a) === 'pres' ? { local: lugar(a, c, s?.edId) } : {}), ...(a.meio ? { meio: G.meioDe(a), link: a.link || '' } : {}), ...(FAZ[a.tipo] ? contato(c, FAZ[a.tipo]) : {}) });
  }
  const ordem = ['vistoria', 'prazo', 'entrega', 'demanda', 'tarefa'], no = f => l.filter(f).sort((a, b) => (a.hora || '99').localeCompare(b.hora || '99') || ordem.indexOf(a.k) - ordem.indexOf(b.k));
  return { h, hoje: no(x => x.d === h), amanha: no(x => x.d === am), atraso: no(x => x.d < h) };
}
