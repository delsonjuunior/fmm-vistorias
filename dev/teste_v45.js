// Provas da 4.5: agenda do mês, ligação com o Google Agenda e vários aparelhos.
// O Google daqui é de mentira, mas roda o mesmo texto que a empresa cola na conta dela (roteirogoogle.js). Nada sai deste computador.
import * as db from '../js/db.js';
import * as cfg from '../js/config.js';
import * as loc from '../js/local.js';
import * as G from '../js/gestao.js';
import * as R from '../js/clientes.js';
import * as Ag from '../js/agenda.js';
import * as Gg from '../js/gagenda.js';
import * as Lg from '../js/ligagoogle.js';
import * as Tg from '../js/telagagenda.js';
import { textoGoogle, VERSAO_TEXTO } from '../js/roteirogoogle.js';

export function caderno() { const l = { certos: 0, erros: [] }; return [l, (n, ok, d = '') => { if (ok) l.certos++; else l.erros.push(`${n}${d === '' ? '' : ` → ${typeof d === 'string' ? d : JSON.stringify(d)}`}`); }]; }
const h = G.hojeISO(), mais = n => G.maisDias(h, n), t0 = (d, hr = '00:00') => new Date(`${d}T${hr}:00`), espera = ms => new Promise(r => { setTimeout(r, ms); });
export const URLG = 'https://script.google.com/macros/s/AKfycbTESTE-de-mentira_123/exec', SENHA = 'senhaDeTeste23456789abcdefghijkmnpqrstuv';

// ---------- o Google de mentira ----------
export function google({ senha = SENHA, nome = 'FMM Teste', conta = 'agenda.teste@exemplo.com' } = {}) {
  let n = 0, rel = 0; const cals = new Map(), props = new Map(), conto = { criar: 0, mudar: 0, apagar: 0, pedidos: 0 }, agora = () => { rel = Math.max(rel + 1, Date.now()); return rel; };
  class Evento {
    constructor(cal, t, a, b, dia, op = {}) { Object.assign(this, { cal, id: `ev${++n}@google.com`, t, a, b, dia, o: op.description || '', l: op.location || '', tags: {}, av: [30], up: agora(), rep: false, st: 'OWNER', tr: 'OPAQUE' }); conto.criar++; }
    toca() { this.up = agora(); conto.mudar++; return this; }
    getId() { return this.id; } getTitle() { return this.t; } setTitle(t) { this.t = t; return this.toca(); } getDescription() { return this.o; } setDescription(o) { this.o = o; return this.toca(); } getLocation() { return this.l; } setLocation(l) { this.l = l; return this.toca(); }
    getTag(k) { return this.tags[k] ?? null; } setTag(k, v) { this.tags[k] = String(v); return this.toca(); } removeAllReminders() { this.av = []; return this.toca(); } addPopupReminder(m) { if (m < 5 || m > 40320) throw new Error('aviso fora do limite'); this.av.push(m); return this.toca(); }
    isAllDayEvent() { return this.dia; } getAllDayStartDate() { return new Date(this.a); } getAllDayEndDate() { return new Date(this.b); } setAllDayDate(d) { this.dia = true; this.a = +d; this.b = +new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1); return this.toca(); }
    setTime(a, b) { if (!(b >= a)) throw new Error('fim antes do começo'); this.dia = false; this.a = +a; this.b = +b; return this.toca(); } getStartTime() { return new Date(this.a); } getEndTime() { return new Date(this.b); }
    getLastUpdated() { return new Date(this.up); } isRecurringEvent() { return this.rep; } getMyStatus() { return this.st; } getTransparency() { return this.tr; } deleteEvent() { this.cal.evs.delete(this.id); conto.apagar++; }
  }
  class Agenda {
    constructor(id, nm, cor, minha = true) { Object.assign(this, { id, nm, cor, minha, evs: new Map() }); cals.set(id, this); }
    getId() { return this.id; } getName() { return this.nm; } getColor() { return this.cor; } isOwnedByMe() { return this.minha; } getEvents(a, b) { return [...this.evs.values()].filter(e => e.a < +b && e.b > +a).sort((x, y) => x.a - y.a); }
    por(e) { this.evs.set(e.id, e); return e; } createEvent(t, a, b, op) { if (typeof t !== 'string' || !(b >= a)) throw new Error('pedido inválido'); return this.por(new Evento(this, t, +a, +b, false, op)); }
    createAllDayEvent(t, d, op) { return this.por(new Evento(this, t, +d, +new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1), true, op)); }
  }
  const pessoal = new Agenda(conta, 'Pessoal', '#4285f4');
  const CalendarApp = { getCalendarById: id => cals.get(id) || null, createCalendar: (nm, o) => new Agenda(`cal${++n}@group.calendar.google.com`, nm, o?.color), getAllCalendars: () => [...cals.values()], getDefaultCalendar: () => pessoal, EventTransparency: { TRANSPARENT: 'TRANSPARENT', OPAQUE: 'OPAQUE' }, GuestStatus: { NO: 'NO', YES: 'YES', MAYBE: 'MAYBE', INVITED: 'INVITED', OWNER: 'OWNER' } };
  const PropertiesService = { getScriptProperties: () => ({ getProperty: k => props.get(k) ?? null, setProperty: (k, v) => { props.set(k, String(v)); } }) }, LockService = { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) };
  const ContentService = { MimeType: { JSON: 'json' }, createTextOutput: s => ({ setMimeType() { return this; }, getContent: () => s }) }, p2 = x => String(x).padStart(2, '0'), Utilities = { sleep() {}, formatDate: d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}` }, Session = { getScriptTimeZone: () => 'America/Sao_Paulo' };
  // o texto é avaliado como o Google faz: só com o que ele oferece
  const api = new Function('CalendarApp', 'PropertiesService', 'LockService', 'ContentService', 'Utilities', 'Session', 'window', 'document', 'fetch', `${textoGoogle({ senha, nome })}\nreturn { doGet: doGet, doPost: doPost };`)(CalendarApp, PropertiesService, LockService, ContentService, Utilities, Session);
  const X = { cals, props, conto, pessoal, Agenda, falha: null, atraso: 0, pedidos: [], antes: null, get app() { return cals.get(props.get('agenda')); }, get evs() { return [...(X.app?.evs.values() || [])]; }, de: i => X.evs.find(e => (e.getTag('app') || '').split('|')[0] === i), pedir: corpo => JSON.parse(api.doPost({ postData: { contents: typeof corpo === 'string' ? corpo : JSON.stringify(corpo) } }).getContent()), oi: () => JSON.parse(api.doGet().getContent()) };
  X.fetch = async (url, op = {}) => { conto.pedidos++; X.pedidos.push({ url: String(url), op, corpo: JSON.parse(op.body) }); if (X.antes) await X.antes(X.pedidos.at(-1)); if (X.atraso) await espera(X.atraso); if (X.falha === 'rede') throw new TypeError('Failed to fetch'); if (typeof X.falha === 'string') return new Response(X.falha); if (X.falha) return new Response(JSON.stringify(X.falha)); return new Response(JSON.stringify(X.pedir(op.body))); };
  return X;
}
// troca o fetch enquanto a prova roda: só o endereço de teste responde
export async function com(X, f) { const real = window.fetch; window.fetch = (u, o) => (String(u).startsWith('https://script.google.com/') ? X.fetch(u, o) : real(u, o)); try { return await f(); } finally { window.fetch = real; } }

// ---------- dados ----------
const E0 = (x = {}) => ({ ...cfg.padrao(), nome: 'FMM Teste', engenheiros: [{ id: 'eng1', nome: 'Ana Prado' }, { id: 'eng2', nome: 'Beto Lima' }], google: { ...Gg.PADRAO, url: URLG, senha: SENHA, ...x } });
const vazia = x => ({ clientes: [], servicos: [], lancamentos: [], atividades: [], demandas: [], visitas: [], vistorias: [], ...x });
function base() {
  const c = R.clienteNovo('cond'); Object.assign(c, { id: 't45-c1', nome: 'Condomínio Mirante Azul', telefone: '(13) 99999-0001' }); c.edifs = [R.edNova({ id: 't45-ed1', nome: 'Mirante Azul', endereco: 'Rua das Palmeiras, 10', cidade: 'Santos/SP' })];
  const sv = (id, x) => ({ ...G.servicoNovo({ clienteId: 't45-c1', edId: 't45-ed1', tipo: 'insp', etapa: 'fechado', ...x }), id, criadoEm: `${mais(-20)}T10:00:00.000Z`, atualizadoEm: `${mais(-2)}T10:00:00.000Z` });
  return vazia({ clientes: [c], servicos: [sv('t45-s1', { vistoria: mais(3), hora: '09:00', entrega: mais(20), resp: 'eng1' }), sv('t45-s2', { tipo: 'visita', etapa: 'contato', vistoria: mais(5), hora: '14:00', dur: 90 }), sv('t45-s3', { vistoria: mais(6), hora: '', etapa: 'execucao' })],
    atividades: [{ ...G.tarefaNova({ tipo: 'Outra', titulo: 'Reunião com o síndico', data: mais(4), hora: '16:00', clienteId: 't45-c1' }), id: 't45-t1' }, { ...G.tarefaNova({ tipo: 'Pedir documentos', titulo: '', data: mais(4), servicoId: 't45-s1' }), id: 't45-t2' }] });
}

// ---------- regras, sem tela ----------
export function agendaRegras() {
  const [Q, ve] = caderno(), D = base(), E = E0(), l = Gg.compromissos(D, E), i = k => l.find(x => x.i === k);
  // o texto
  const tx = textoGoogle({ senha: 'a"b\\c', nome: 'FMM "Eng"\u2028x' }); ve('texto: aspas e quebras estranhas não quebram o texto', (() => { try { new Function(tx); return true; } catch { return false; } })()); ve('texto: não fala em servidor nem leva dado da empresa além do nome', !/supabase|http/i.test(tx)); ve('texto: senha só uma vez', tx.split('a\\"b').length === 2);
  // endereço
  const le = Gg.lerEndereco; ve('endereço certo', le(URLG).url === URLG); ve('endereço com sobra', le(`  ${URLG}?x=1 `).url === URLG); ve('endereço de empresa', !!le('https://script.google.com/a/macros/empresa.com.br/s/AKfy_1-2/exec').url);
  ve('endereço de teste', /teste/.test(le('https://script.google.com/macros/s/AKfy/dev').erro)); ve('endereço da página', /página do texto/.test(le('https://script.google.com/home/projects/1abc/edit').erro)); ve('endereço vazio', /Cole aqui/.test(le('').erro)); ve('endereço de outro lugar', !!le('https://exemplo.com/macros/s/AKfy/exec').erro && !le('https://exemplo.com/macros/s/AKfy/exec').url);
  const s1 = Gg.novaSenha(), s2 = Gg.novaSenha(); ve('senha longa e diferente', s1.length === 40 && s1 !== s2 && /^[A-Za-z0-9]+$/.test(s1));
  // o que vai
  ve('vai: vistoria com hora', i('v-t45-s1')?.de === +t0(mais(3), '09:00') && i('v-t45-s1').ate === +t0(mais(3), '12:00'), i('v-t45-s1')); ve('vai: visita com 1h30', i('v-t45-s2')?.ate - i('v-t45-s2')?.de === 5400000); ve('vai: vistoria sem hora é dia inteiro', i('v-t45-s3')?.d === mais(6)); ve('vai: entrega', i('e-t45-s1')?.d === mais(20));
  ve('vai: tarefa com hora', /Reunião com o síndico · /.test(i('t-t45-t1')?.t), i('t-t45-t1')?.t); ve('não vai: tarefa sem hora', !i('t-t45-t2')); ve('vai: tarefa sem hora quando pedem', !!Gg.compromissos(D, E0({ tard: true })).find(x => x.i === 't-t45-t2')); ve('endereço e contato vão', i('v-t45-s1').l === 'Rua das Palmeiras, 10, Santos/SP' && /99999-0001/.test(i('v-t45-s1').o));
  ve('valores não vão', !/R\$|\bvalor\b/i.test(JSON.stringify(l))); ve('desligar vistorias', !Gg.compromissos(D, E0({ vis: false })).some(x => x.i[0] === 'v')); ve('desligar prazos', !Gg.compromissos(D, E0({ prazo: false })).some(x => x.i[0] === 'e')); ve('desligar tarefas', !Gg.compromissos(D, E0({ tar: false })).some(x => x.i[0] === 't'));
  ve('avisos: um dia e uma hora antes', JSON.stringify(i('v-t45-s1').av) === '[1440,60]' && JSON.stringify(i('e-t45-s1').av) === '[900]'); ve('nenhum código repetido', new Set(l.map(x => x.i)).size === l.length);
  // plano
  const env = Object.fromEntries(l.map(x => [x.i, { m: Gg.marca(x), q: `${x.data}|${x.hora}|${x.min}`, d: x.data }])), P = (d = D, e = env) => Gg.plano(d, Gg.compromissos(d, E), e); ve('plano: nada mudou, nada vai', !P().por.length && !P().tirar.length); const D2 = structuredClone(D); D2.servicos[0].hora = '10:00'; ve('plano: mudou a hora', P(D2).por.map(x => x.i).join() === 'v-t45-s1');
  D2.servicos[0].etapa = 'perdido'; ve('plano: serviço perdido sai do Google', P(D2).tirar.sort().join() === 'e-t45-s1,v-t45-s1', P(D2)); ve('plano: o que já passou fica como história', Gg.plano(D2, [], { 'v-t45-s1': { m: '', q: '', d: mais(-1) } }).solta.join() === 'v-t45-s1');
  const D3 = structuredClone(D); D3.servicos[0].vistoria = h; D3.servicos[0].etapa = 'entregue'; D3.servicos[0].entrega = ''; ve('plano: visita de hoje já entregue fica lá', Gg.plano(D3, Gg.compromissos(D3, E), { 'v-t45-s1': { m: 'x', q: 'x', d: h } }).solta.join() === 'v-t45-s1');
  const su = { ...env, 'v-t45-s1': { ...env['v-t45-s1'], sumiu: true } }; ve('plano: apagado lá não volta sozinho', !P(D, su).por.length); ve('plano: apagado lá volta se a data mudar aqui', (() => { const d = structuredClone(D); d.servicos[0].vistoria = mais(8); return P(d, su).por.some(x => x.i === 'v-t45-s1'); })());
  // agenda do app
  const cal = { ...Gg.PADRAO, url: URLG, senha: SENHA, ver: [{ id: 'x1', nome: 'Pessoal da Ana', cor: '#4285f4', quem: 'eng1' }] }, Ec = { ...E, google: cal }, fora = [{ c: 'x1', g: 'a', t: 'Dentista', l: '', de: +t0(mais(3), '10:00'), ate: +t0(mais(3), '11:00') }, { c: 'app', g: 'b', t: 'Marcado no Google', l: '', de: +t0(mais(4), '09:00'), ate: +t0(mais(4), '09:45') }, { c: 'x1', g: 'f', t: 'Férias', l: '', d: mais(5), da: mais(8), livre: true }, { c: 'x9', g: 'z', t: 'De outra agenda', l: '', d: mais(5), da: mais(6) }];
  const lido = Gg.deFora(D, l, { fora, meus: [] }); ve('fora: dias inteiros viram um por dia', lido.filter(x => x.g === 'f').length === 3, lido.length); D.google = Gg.paraAgenda(lido, Ec); ve('fora: só as agendas escolhidas', !D.google.some(e => e.g === 'z') && D.google.length === 5, D.google.length); ve('fora: pode trazer só o criado na agenda do app', D.google.filter(e => e.traz).map(e => e.g).join() === 'b');
  const S = Ag.semana(D, Ag.segunda(mais(3))), d3 = S.find(x => x.d === mais(3)), en = Ag.encontros([d3]); ve('semana: o compromisso do Google aparece', d3.com.some(e => e.k === 'google')); ve('encontro: quem muda é o do app', en.length === 1 && en[0].a.k === 'google' && en[0].b.id === 'v-t45-s1', en.map(x => [x.a.id, x.b.id])); D.google.find(e => e.g === 'a').quem = 'eng2'; ve('encontro: outra pessoa não bate', !Ag.encontros([Ag.semana(D, Ag.segunda(mais(3))).find(x => x.d === mais(3))]).length);
  Object.assign(D.google.find(e => e.g === 'a'), { quem: '', t: 'Vistoria Mirante Azul', hora: '09:00' }); ve('encontro: o mesmo compromisso nos dois lugares não bate', !Ag.encontros([Ag.semana(D, Ag.segunda(mais(3))).find(x => x.d === mais(3))]).length); Object.assign(D.google.find(e => e.g === 'a'), { t: 'Reunião do condomínio' }); ve('encontro: palavra comum não engana', Ag.encontros([Ag.semana(D, Ag.segunda(mais(3))).find(x => x.d === mais(3))]).length === 1);
  ve('ocupado: conta para achar vaga', Ag.vagaNoDia(D, mais(4), 60, { desde: 540 }) !== '09:00', Ag.vagaNoDia(D, mais(4), 60, { desde: 540 })); ve('dia livre: férias marcadas como livres não ocupam', !Ag.doDiaMarcado(D, mais(5)).some(e => e.k === 'google'));
  // mês
  const m = '2027-02', M = Ag.mes({ ...D, google: [] }, m, {}); ve('mês: fevereiro de 2027 começa na segunda e tem 4 semanas', M.length === 4 && M[0][0].d === '2027-02-01' && M.at(-1)[6].d === '2027-02-28', M.map(w => w[0].d)); ve('mês: maio de 2027 tem 6 semanas', Ag.mes(D, '2027-05', {}).length === 6); ve('mês: todos têm os seus dias', Array.from({ length: 24 }, (_, k) => G.mesMais('2026-01', k)).every(x => { const d = Ag.mes(vazia(), x, {}).flat().map(y => y.d); return d.length % 7 === 0 && d.includes(`${x}-01`) && d.includes(G.maisDias(`${G.mesMais(x, 1)}-01`, -1)) && new Set(d).size === d.length; }));
  ve('duração fora da lista aparece', Ag.duras(75).some(([v, t]) => v === 75 && t === '1h15') && Ag.duras(45).some(([, t]) => t === '45 minutos') && Ag.duras(60).length === Ag.duras(0).length && Ag.duras(420).some(([, t]) => t === '7 horas'));
  // endereços do Google
  ve('link do dia', Gg.linkDia('2027-01-05') === 'https://calendar.google.com/calendar/r/day/2027/1/5'); const ln = new URL(Gg.linkNovo({ t: 'Vistoria: João & Cia', data: '2027-01-05', hora: '09:30', min: 90, local: 'Rua A, 1', obs: 'x' })); ve('link novo', ln.searchParams.get('text') === 'Vistoria: João & Cia' && ln.searchParams.get('dates') === '20270105T123000Z/20270105T140000Z' && ln.searchParams.get('location') === 'Rua A, 1', ln.search); ve('link novo de dia inteiro', new URL(Gg.linkNovo({ t: 'x', data: '2027-01-31' })).searchParams.get('dates') === '20270131/20270201');
  // levar e desfazer
  const D4 = base(), a4 = Gg.levar(D4, 'v-t45-s1', { data: mais(9), hora: '15:00', min: 60 }); ve('levar: data, hora e duração', a4.o.vistoria === mais(9) && a4.o.hora === '15:00' && a4.o.dur === 60); Gg.voltarAtras(D4, 'v-t45-s1', a4.antes); ve('desfazer volta tudo, inclusive o que não existia', D4.servicos[0].vistoria === mais(3) && D4.servicos[0].hora === '09:00' && JSON.stringify(D4.servicos[0].dur) === JSON.stringify(base().servicos[0].dur)); ve('levar: prazo calculado não muda', Gg.levar(D4, 'p-dil-t45-s1', { data: h, hora: '', min: 0 }) === null);
  // código de outro aparelho
  const cod = Tg.codigo(E), lid = Tg.lerCodigo(`Oi, segue:\n${cod.slice(0, 40)}\n${cod.slice(40)}`); ve('código leva a ligação inteira, mesmo quebrado em linhas', lid?.url === URLG && lid.senha === SENHA); ve('código errado', Tg.lerCodigo('FMM-AGENDA:xxxx') === null && Tg.lerCodigo('oi') === null);
  return Q;
}

// ---------- a conversa de verdade, com o banco deste navegador e o Google de mentira ----------
export async function limpar() {
  for (const g of db.CADASTROS) for (const o of await db.listar(g)) if (String(o.id).startsWith('t45-') || String(o.servicoId || o.clienteId || '').startsWith('t45-') || o.titulo === 'Marcado no Google') await db.excluir(g, o.id);
  await loc.apagar('gcal'); const E = cfg.ler(); if (E.google?.url === URLG) cfg.salvarGoogle(null); if (E.nome === 'FMM Teste') cfg.trocar(cfg.padrao());
}
export async function semearAgenda(x = {}) { if ((await db.listar('servicos')).some(s => !s.id.startsWith('t45-') && G.aberto(s))) throw new Error('há serviços de outra prova neste navegador: apague antes (T44.semExemplos)'); await limpar(); const D = base(); for (const g of db.CADASTROS) for (const o of D[g] || []) await db.gravar(g, o, true); const E = E0(x); cfg.trocar(E); cfg.salvarGoogle(E.google); return D; }
const serv = id => db.ler('servicos', id), sinc = async () => { while (Lg.ocupado()) await espera(20); const r = await Lg.sincronizar(); while (Lg.ocupado()) await espera(20); return r; };
export async function agendaConversa() {
  const [Q, ve] = caderno(), X = google(); await semearAgenda({ ver: [{ id: 'agenda.teste@exemplo.com', nome: 'Pessoal', cor: '#4285f4', quem: '' }] });
  X.pessoal.createEvent('Dentista', t0(mais(3), '10:00'), t0(mais(3), '11:00')); const rec = X.pessoal.createEvent('Não vou', t0(mais(3), '12:00'), t0(mais(3), '13:00')); rec.st = 'NO'; const liv = X.pessoal.createEvent('Lembrete', t0(mais(3), '15:00'), t0(mais(3), '15:30')); liv.tr = 'TRANSPARENT';
  await com(X, async () => {
    const oi = await Lg.conferir({ url: URLG, senha: SENHA }); ve('oi: conta e agendas', oi.conta === 'agenda.teste@exemplo.com' && oi.outras.length === 1 && oi.agenda.nome === 'FMM Teste' && oi.versao === VERSAO_TEXTO, oi);
    const p0 = X.pedidos[0]; ve('pedido simples, sem cabeçalho que o Google recusa', p0.op.method === 'POST' && !p0.op.headers && p0.op.credentials === 'omit' && !p0.url.includes(SENHA));
    let r = await sinc(), s = await Lg.situacao(); ve('primeira conversa sem erro', !s.erro && !!s.em, s.erro); ve('primeira: tudo foi', X.evs.length === 5, X.evs.map(e => e.t)); ve('lidos: sem o recusado', s.fora.length === 2 && !s.fora.some(e => e.t === 'Não vou'), s.fora.map(e => e.t)); ve('lidos: livre fica marcado', s.fora.find(e => e.t === 'Lembrete')?.livre === true); ve('avisos gravados', JSON.stringify(X.de('v-t45-s1').av) === '[1440,60]');
    const c1 = { ...X.conto }; await sinc(); ve('segunda conversa não regrava nada', X.conto.criar === c1.criar && X.conto.mudar === c1.mudar && X.conto.pedidos === c1.pedidos + 1, [c1, X.conto]);
    // muda no app
    let v = await serv('t45-s1'); v.hora = '10:00'; await db.gravar('servicos', v); await sinc(); ve('mudou no app, mudou lá', X.de('v-t45-s1').a === +t0(mais(3), '10:00') && X.evs.length === 5);
    // muda no Google
    await espera(15); X.de('v-t45-s1').setTime(t0(mais(7), '13:30'), t0(mais(7), '15:00')); r = await sinc(); v = await serv('t45-s1'); s = await Lg.situacao(); ve('mudou lá, mudou no app', v.vistoria === mais(7) && v.hora === '13:30' && v.dur === 90, [v.vistoria, v.hora, v.dur]); ve('avisa o que mudou', s.mud.length === 1 && s.mud[0].de.data === mais(3) && s.mud[0].para.hora === '13:30', s.mud); const mk = X.de('v-t45-s1').getTag('app').split('|'); ve('a marca acompanha', mk[2] === String(+t0(mais(7), '13:30')) && mk[1] === v.atualizadoEm, mk);
    const c2 = { ...X.conto }; await sinc(); ve('depois disso, fica quieto', X.conto.mudar === c2.mudar && (await Lg.situacao()).mud.length === 1); const v2 = await serv('t45-s1'); ve('e não regrava o serviço', v2.atualizadoEm === v.atualizadoEm);
    // desfazer
    { const D = await G.lerTudo(cfg.ler()), a = Gg.voltarAtras(D, 'v-t45-s1', s.mud[0].antes); await db.gravar(a.loja, a.o); await Lg.guardar(y => { y.mud = []; }); await sinc(); ve('desfazer leva os dois de volta', X.de('v-t45-s1').a === +t0(mais(3), '10:00') && (await serv('t45-s1')).vistoria === mais(3) && !(await Lg.situacao()).mud.length); }
    // mudou dos dois lados
    X.de('v-t45-s1').setTime(t0(mais(8), '08:00'), t0(mais(8), '09:00')); await espera(30); v = await serv('t45-s1'); v.hora = '11:00'; await db.gravar('servicos', v); await sinc(); ve('dos dois lados: vale o app, que mudou por último', X.de('v-t45-s1').a === +t0(mais(3), '11:00') && (await serv('t45-s1')).hora === '11:00', [new Date(X.de('v-t45-s1').a).toString()]);
    v = await serv('t45-s1'); v.hora = '12:00'; await db.gravar('servicos', v); await espera(30); X.de('v-t45-s1').setTime(t0(mais(9), '08:00'), t0(mais(9), '11:00')); await sinc(); v = await serv('t45-s1'); ve('dos dois lados: vale o Google, que mudou por último', v.vistoria === mais(9) && v.hora === '08:00' && X.de('v-t45-s1').a === +t0(mais(9), '08:00'), [v.vistoria, v.hora]);
    // mudou lá só o horário; aqui, só o endereço
    { X.de('v-t45-s2').setTime(t0(mais(5), '15:00'), t0(mais(5), '16:30')); await espera(20); const w = await serv('t45-s2'); w.obs = 'nada a ver'; await db.gravar('servicos', w); await sinc(); ve('mexer em outro campo aqui não desfaz a mudança de lá', (await serv('t45-s2')).hora === '15:00', (await serv('t45-s2')).hora); }
    // entrega e prazo
    X.de('e-t45-s1').setAllDayDate(t0(mais(25))); await sinc(); ve('entrega arrastada muda aqui', (await serv('t45-s1')).entrega === mais(25)); X.de('e-t45-s1').setTime(t0(mais(25), '10:00'), t0(mais(25), '11:00')); await sinc(); ve('entrega com hora volta a ser dia inteiro', X.de('e-t45-s1').dia && (await serv('t45-s1')).entrega === mais(25));
    X.de('v-t45-s2').setAllDayDate(t0(mais(5))); await sinc(); ve('visita sem hora lá fica sem hora aqui', (await serv('t45-s2')).hora === '' && (await serv('t45-s2')).vistoria === mais(5));
    // apagado lá
    X.de('t-t45-t1').deleteEvent(); await sinc(); s = await Lg.situacao(); ve('apagado lá: o app pergunta', s.sum.join() === 't-t45-t1' && !!(await db.ler('atividades', 't45-t1')), s.sum); await sinc(); ve('apagado lá: não volta sozinho nem repete', !X.de('t-t45-t1') && (await Lg.situacao()).sum.length === 1); await Lg.guardar(y => { delete y.env['t-t45-t1']; y.sum = []; }); await sinc(); ve('pôr de novo', !!X.de('t-t45-t1')); X.de('t-t45-t1').deleteEvent(); await sinc(); { const t = await db.ler('atividades', 't45-t1'); t.hora = '17:00'; await db.gravar('atividades', t); await sinc(); s = await Lg.situacao(); ve('mudou a hora aqui: volta para lá e o aviso some', X.de('t-t45-t1')?.a === +t0(mais(4), '17:00') && !s.sum.length, s.sum); }
    // sai do app
    await db.excluir('atividades', 't45-t1'); await sinc(); ve('excluído aqui, sai de lá', !X.de('t-t45-t1')); { const w = await serv('t45-s2'); w.etapa = 'perdido'; await db.gravar('servicos', w); await sinc(); ve('proposta perdida tira a visita de lá', !X.de('v-t45-s2')); }
    // criado direto na agenda do app
    const novo = X.app.createEvent('Marcado no Google', t0(mais(10), '09:00'), t0(mais(10), '09:45')); await sinc(); let g = (await Lg.lidos()).find(e => e.t === 'Marcado no Google'); ve('criado lá aparece aqui e pode vir', g?.traz === true, g); const n0 = X.evs.length;
    { const a = G.tarefaNova({ tipo: 'Outra', titulo: g.t, data: g.data, hora: g.hora }); a.id = 't45-t9'; a.dur = g.min; await db.gravar('atividades', a); await Lg.guardar(y => { y.pegar = [...y.pegar, { i: `t-${a.id}`, g: g.g }]; }); await sinc(); ve('trazer não duplica', X.evs.length === n0 && X.de('t-t45-t9') === novo && !(await Lg.lidos()).some(e => e.t === 'Marcado no Google') && !(await Lg.situacao()).pegar.length, [X.evs.length, n0]); novo.setTime(t0(mais(10), '10:00'), t0(mais(10), '10:45')); await sinc(); ve('e passa a andar junto', (await db.ler('atividades', 't45-t9')).hora === '10:00'); }
    // vistoria que não aconteceu, remarcada lá
    { const w = await serv('t45-s3'); w.vistoria = h; w.hora = '09:00'; await db.gravar('servicos', w); await sinc(); w.vistoria = mais(-1); await db.gravar('servicos', w, true); X.de('v-t45-s3').setTime(t0(mais(-1), '09:00'), t0(mais(-1), '12:00')); X.de('v-t45-s3').setTag('app', ['v-t45-s3', w.atualizadoEm, +t0(mais(-1), '09:00'), +t0(mais(-1), '12:00')].join('|')); await Lg.guardar(y => { y.env['v-t45-s3'].d = mais(-1); }); await sinc(); ve('a que passou fica lá', !!X.de('v-t45-s3') && !(await Lg.situacao()).env['v-t45-s3']); await espera(10); X.de('v-t45-s3').setTime(t0(mais(12), '09:00'), t0(mais(12), '12:00')); await sinc(); const z = await serv('t45-s3'); ve('arrastar para a frente remarca aqui', z.vistoria === mais(12) && z.hora === '09:00', [z.vistoria, z.hora]); ve('e volta a ser acompanhada', !!(await Lg.situacao()).env['v-t45-s3']); }
    // a pessoa está digitando
    { const cx = document.createElement('input'); document.body.append(cx); cx.focus(); X.de('v-t45-s1').setTime(t0(mais(11), '09:00'), t0(mais(11), '10:00')); await sinc(); ve('digitando: não mexe agora', (await serv('t45-s1')).vistoria === mais(9)); ve('digitando: também não desfaz lá', X.de('v-t45-s1').a === +t0(mais(11), '09:00')); cx.remove(); await sinc(); ve('parou de digitar: aplica', (await serv('t45-s1')).vistoria === mais(11)); }
    // aviso mexido no meio da conversa
    { X.atraso = 150; const p = Lg.sincronizar(); await espera(30); await Lg.guardar(y => { y.mud = []; y.pegar = [{ i: 't-nada', g: 'nada' }]; }); await p; s = await Lg.situacao(); X.atraso = 0; ve('mexer em um aviso no meio da conversa não se perde', !s.mud.length && s.pegar.length === 1, [s.mud.length, s.pegar]); await Lg.guardar(y => { y.pegar = []; }); }
    // agenda apagada no Google
    X.cals.delete(X.props.get('agenda')); await sinc(); ve('agenda apagada lá: nasce outra com tudo', X.evs.length >= 4 && !(await Lg.situacao()).erro && !(await Lg.situacao()).sum.length, [X.evs.length, (await Lg.situacao()).sum]);
    // erros
    for (const [f, k] of [['rede', 'acesso'], ['<html>Entrar</html>', 'resposta'], [{ ok: false, erro: 'senha' }, 'senha'], [{ ok: false, erro: 'falha', msg: 'You do not have permission to call CalendarApp.getCalendarById. Required permissions: https://www.googleapis.com/auth/calendar' }, 'permissao'], [{ ok: false, erro: 'falha', msg: 'You have been creating or deleting too many calendars or calendar events in a short time.' }, 'limite'], [{ ok: false, erro: 'falha', msg: 'Lock timeout: another process was holding the lock for too long.' }, 'ocupado'], [{ ok: false, erro: 'falha', msg: 'Qualquer outra' }, 'falha'], ['{"a":1}', 'resposta']]) { X.falha = f; await sinc(); const e = (await Lg.situacao()).erro; ve(`erro ${k}`, e?.k === k && /[.)]$/.test(e.m) || (k === 'falha' && e?.k === 'falha'), e); }
    X.falha = null; await sinc(); ve('o erro some quando volta', !(await Lg.situacao()).erro);
    // desligar no meio
    { X.atraso = 120; const p = Lg.sincronizar(); await espera(20); cfg.salvarGoogle(null); await Lg.esquecer(); await p; X.atraso = 0; ve('desligar no meio não deixa sobra', !(await loc.ler('gcal'))); }
  });
  await limpar(); return Q;
}
// dois aparelhos com os mesmos dados e a mesma conta do Google
export async function agendaDois() {
  const [Q, ve] = caderno(), X = google(), guarda = {}; let vez = ''; const lojas = ['clientes', 'servicos', 'atividades'];
  const tira = async () => { const o = {}; for (const g of lojas) o[g] = (await db.listar(g)).filter(x => String(x.id).startsWith('t45-')); o.gcal = await loc.ler('gcal'); return o; }, poe = async o => { for (const g of lojas) { for (const x of await db.listar(g)) if (String(x.id).startsWith('t45-')) await db.excluir(g, x.id); for (const x of o[g]) await db.gravar(g, x, true); } if (o.gcal) await loc.gravar(o.gcal); else await loc.apagar('gcal'); };
  const em = async a => { if (vez) guarda[vez] = await tira(); vez = a; await poe(guarda[a]); };
  await semearAgenda(); guarda.A = await tira(); guarda.B = structuredClone(guarda.A); vez = 'A';
  await com(X, async () => {
    await sinc(); const n = X.evs.length; await em('B'); await sinc(); ve('o segundo aparelho não duplica', X.evs.length === n, [X.evs.length, n]); ve('e não pergunta nada', !(await Lg.situacao()).sum.length && !(await Lg.situacao()).mud.length);
    await em('A'); let v = await serv('t45-s1'); v.hora = '08:00'; await db.gravar('servicos', v); await sinc(); await em('B'); await sinc(); v = await serv('t45-s1'); ve('mudou em A, chega em B pelo Google', v.hora === '08:00' && X.de('v-t45-s1').a === +t0(mais(3), '08:00'), v.hora); await em('A'); await sinc(); ve('A não estranha', (await serv('t45-s1')).hora === '08:00' && !(await Lg.situacao()).mud.length, (await Lg.situacao()).mud);
    await em('B'); await db.gravar('servicos', { ...structuredClone(await serv('t45-s1')), id: 't45-sb', vistoria: mais(15), hora: '10:00', entrega: '' }); await sinc(); await em('A'); await sinc(); const f = (await Lg.lidos()).find(e => e.data === mais(15)); ve('serviço que só existe em B aparece em A como de outro aparelho', f?.s === 'marcado em outro aparelho' && !f.traz, f); ve('e A não o apaga', !!X.de('v-t45-sb'));
    await em('B'); { const E = cfg.ler(); void E; const d = await serv('t45-s2'); d.vistoria = ''; d.hora = ''; await db.gravar('servicos', d); await sinc(); ve('B tirou a data: saiu do Google', !X.de('v-t45-s2')); await em('A'); await sinc(); ve('A pergunta o que fazer', (await Lg.situacao()).sum.join() === 'v-t45-s2', (await Lg.situacao()).sum); }
  });
  await limpar(); return Q;
}
// muita coisa de uma vez: vai em partes, e uma parada no meio continua de onde parou
export async function agendaMuitos(n = 130) {
  const [Q, ve] = caderno(), X = google(); await semearAgenda(); for (let i = 0; i < n; i++) await db.gravar('atividades', { ...G.tarefaNova({ tipo: 'Outra', titulo: `Tarefa ${i}`, data: mais(1 + (i % 90)), hora: `${String(8 + (i % 9)).padStart(2, '0')}:00`, clienteId: 't45-c1' }), id: `t45-m${i}` }, true);
  await com(X, async () => { let k = 0; X.antes = () => { if (++k === 3) X.falha = 'rede'; }; await sinc(); const meio = X.evs.length; ve('parou no meio com aviso', meio === 40 && (await Lg.situacao()).erro?.k === 'acesso', [meio, (await Lg.situacao()).erro]); X.antes = null; X.falha = null; const c0 = X.conto.criar; await sinc(); ve('continuou de onde parou', X.evs.length === n + 5 && X.conto.criar - c0 === n + 5 - meio, [X.evs.length, X.conto.criar - c0]); ve('no máximo 20 por pedido', X.pedidos.every(p => (p.corpo.por || []).length <= 20)); });
  await limpar(); return Q;
}

// ---------- as telas: rodar com dev/mesa.js aberta ----------
const qs = s => [...document.querySelectorAll(s)], q1 = s => document.querySelector(s), larg = () => document.documentElement.scrollWidth - document.documentElement.clientWidth, ate = async (f, ms = 4000) => { const t = Date.now(); while (Date.now() - t < ms) { try { const r = await f(); if (r) return r; } catch { /* ainda não */ } await espera(40); } return null; };
const digita = (el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); }, vai = async (r, s) => { if (location.hash === r) { location.hash = '#/'; await espera(300); } location.hash = r; await ate(() => q1(s)); await espera(120); }, janela = () => qs('.modal').at(-1), bj = re => [...(janela()?.querySelectorAll('button, a') || [])].find(b => re.test(b.innerText));
const semCortar = () => qs('main button:not(.i), main a, main h2, main .chip').filter(e => e.offsetParent && !e.closest('.ms-t, .sem-h, .sem-t') && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline').map(e => e.innerText.slice(0, 40));
export async function agendaTelas() {
  const [Q, ve] = caderno(), X = google(), cel = innerWidth < 760; await semearAgenda(); cfg.salvarGoogle(null); localStorage.removeItem('fmm-agenda'); cfg.sou('');
  X.pessoal.createEvent('Dentista', t0(mais(3), '09:30'), t0(mais(3), '10:30')); X.pessoal.createEvent('Reunião da escola', t0(mais(4), '18:00'), t0(mais(4), '19:00'));
  const abriu = []; const abrir = window.open; window.open = (...a) => { abriu.push(a[0]); return null; };
  try { await com(X, async () => {
    // sem ligação
    await vai('#/gestao/agenda/mes', '.ms'); ve('mês: três visões', qs('.visoes a').map(a => a.innerText).join() === 'Semana,Mês,Lista' && q1('.visoes .on').innerText === 'Mês'); ve('mês: nada sai da tela', larg() === 0, larg()); ve('mês: nada cortado', !semCortar().length, semCortar());
    ve('mês: grade completa', qs('.ms-w').length >= 4 && qs('.ms-w').every(w => w.children.length === 7)); ve('mês: hoje marcado', q1('.ms-hj [data-md]')?.dataset.md === h && q1('.ms-hj [data-md]').getAttribute('aria-pressed') === 'true'); ve('mês: convite para ligar', /Ligar ao Google Agenda/.test(q1('.gg-l')?.innerText));
    const d3 = mais(3), m3 = d3.slice(0, 7); await vai(`#/gestao/agenda/${m3}`, '.ms'); q1(`[data-md="${d3}"]`).click(); await espera(80); ve('mês: tocar no dia mostra a lista dele', /9 h às 12 h/.test(q1('.ms-l').innerText) && q1(`[data-md="${d3}"]`).getAttribute('aria-pressed') === 'true', q1('.ms-l').innerText); ve('mês: o foco fica no dia', document.activeElement === q1(`[data-md="${d3}"]`));
    ve('mês: o nome do dia para quem ouve a tela', /3 de|compromisso/.test(q1(`[data-md="${d3}"]`).getAttribute('aria-label')) && !/undefined|NaN/.test(q1(`[data-md="${d3}"]`).getAttribute('aria-label'))); ve('mês: tamanho de toque', qs('.ms-d').every(b => b.offsetHeight >= 44 && b.offsetWidth >= 40) && !cel || document.elementFromPoint(...(r => [r.left + 4, r.bottom - 4])(q1('.ms-hj').getBoundingClientRect())) === q1('.ms-hj .ms-n'), qs('.ms-d')[0].getBoundingClientRect());
    if (cel) ve('mês no celular: marcas, sem título espremido', qs('.ms-m').some(x => x.offsetParent) && !qs('.ms-t').some(x => x.offsetParent)); else ve('mês em tela larga: título dentro do dia', qs('.ms-t').some(x => x.offsetParent) && !qs('.ms-m').some(x => x.offsetParent));
    q1('.ms-l [data-ev^="v-"]').click(); await ate(() => janela()); ve('compromisso abre a janela', /Condomínio Mirante Azul/.test(janela().innerText)); const lk = bj(/Pôr no Google Agenda/); ve('sem ligação: leva para o Google pelo link', !!lk && /action=TEMPLATE/.test(lk.href) && lk.target === '_blank', lk?.href); bj(/Fechar/).click();
    q1('.ms-l [data-marca]').click(); await ate(() => janela()); ve('marcar neste dia', /O que você quer marcar/.test(janela().innerText) && !/9 h$/.test(janela().querySelector('h2').innerText), janela().querySelector('h2').innerText); bj(/Cancelar/).click();
    q1('nav.mes a:last-child').click(); await espera(500); ve('próximo mês', location.hash === `#/gestao/agenda/${G.mesMais(m3, 1)}` && !!q1('.ag-f a.t, .ms')); await vai('#/gestao/agenda', '.visoes'); ve('a visão escolhida fica guardada', q1('.visoes .on').innerText === 'Mês');
    qs('[data-q]').find(b => /Beto/.test(b.innerText)).click(); await espera(400); ve('filtro por pessoa', q1('[data-q].on').innerText === 'Beto'); qs('[data-q]')[0].click(); await espera(300);
    // ligar
    await vai('#/gestao/agenda/google', '#ggliga'); ve('ligar: 4 passos', qs('.gg-p > li').length === 4); ve('ligar: nada sai da tela', larg() === 0 && !semCortar().length, [larg(), semCortar()]); ve('ligar: a conta é da pessoa', /do e-mail em que você quer ver a agenda/.test(q1('main').innerText));
    const copiado = []; const cb = navigator.clipboard; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async t => { copiado.push(t); } } });
    q1('#ggliga').click(); await espera(60); ve('ligar sem endereço explica', /Cole aqui o endereço/.test(q1('[data-ggr]').innerText)); digita(q1('#ggurl'), URLG); ve('mexer no campo tira o erro', !q1('[data-ggr]').innerText); q1('#ggliga').click(); await espera(60); ve('sem copiar o texto, avisa', /Primeiro copie o texto/.test(q1('[data-ggr]').innerText), q1('[data-ggr]').innerText);
    q1('[data-copia]').click(); await ate(() => copiado.length); const senhaNova = Gg.ler(cfg.ler()).senha; ve('copiar o texto cria a senha', senhaNova.length === 40 && copiado[0].includes(senhaNova) && /function doPost/.test(copiado[0])); q1('[data-copia]').click(); await espera(80); ve('copiar de novo não troca a senha', Gg.ler(cfg.ler()).senha === senhaNova);
    q1('#ggliga').click(); await ate(() => /outra senha/.test(q1('[data-ggr]').innerText)); ve('senha diferente: explica o que fazer', /Copie o texto de novo/.test(q1('[data-ggr]').innerText) && !Gg.ligado(cfg.ler())); ve('o botão volta', !q1('#ggliga').disabled && q1('#ggliga').innerText === 'Ligar');
    cfg.salvarGoogle({ ...Gg.ler(cfg.ler()), senha: SENHA }); q1('#ggliga').click(); await ate(() => q1('.gg-s')); await ate(() => !Lg.ocupado()); await espera(500); ve('ligou', /Ligado/.test(q1('.gg-s h2').innerText) && /agenda.teste@exemplo.com/.test(q1('.gg-s').innerText), q1('.gg-s')?.innerText); ve('já mandou o que estava marcado', X.evs.length === 5, X.evs.length); ve('ligada: nada sai da tela', larg() === 0 && !semCortar().length, [larg(), semCortar()]);
    ve('a ligação não entra nos dados da empresa', !/script\.google/.test(JSON.stringify(cfg.bruto())) && !/script\.google/.test(JSON.stringify(cfg.ler())) && !/script\.google/.test(JSON.stringify({ ...cfg.ler() })));
    // o que aparece aqui
    q1('[data-ver]').click(); await ate(() => q1('[data-de]')); await ate(() => !Lg.ocupado()); ve('escolher a agenda', Gg.ler(cfg.ler()).ver.length === 1 && q1('[data-ver]').checked); digita(q1('[data-de]'), 'eng1'); await espera(1900); await ate(() => !Lg.ocupado()); ve('de quem é a agenda', Gg.ler(cfg.ler()).ver[0].quem === 'eng1');
    await vai('#/gestao/agenda/semana', '.semana'); const seg = Ag.segunda(d3); await vai(`#/gestao/agenda/${seg}`, '.semana'); await ate(() => q1('.sev-google')); ve('semana: o compromisso do Google', qs('.sev-google').some(b => /Dentista/.test(b.getAttribute('aria-label')))); ve('semana: avisa que bate', /dois compromissos ao mesmo tempo/.test(q1('main').innerText)); ve('semana: nada sai da tela', larg() === 0, larg());
    qs('.sev-google')[0].click(); await ate(() => janela()); ve('compromisso do Google: só leitura', /Para mudar, abra no Google Agenda/.test(janela().innerText) && !bj(/Feito|Mudar/)); bj(/Fechar/).click();
    await vai('#/gestao/agenda/lista', '[data-gg]'); ve('lista: entra na ordem do dia', qs('[data-gg]').some(b => /Dentista/.test(b.innerText)), qs('[data-gg]').map(b => b.innerText)); ve('lista: nada sai da tela', larg() === 0, larg());
    // mudou lá
    X.de('v-t45-s1').setTime(t0(mais(4), '13:30'), t0(mais(4), '15:00')); await vai('#/gestao/agenda/mes', '.ms'); await Lg.sincronizar(); await ate(() => q1('[data-ggav]')); const av = q1('.aviso.bom'); ve('mudou lá: a tela aberta avisa', /mudou no Google Agenda/.test(av?.innerText) && /às 13h30/.test(av.innerText) && /O cliente ainda não sabe/.test(av.innerText), av?.innerText); ve('avisos: nada sai da tela', larg() === 0, larg());
    q1('[data-ggav]').click(); await ate(() => janela()); const ms = janela().querySelector('textarea')?.value || ''; ve('mensagem ao cliente', /Preciso ajustar/.test(ms) && /às 13h30/.test(ms) && !/undefined/.test(ms), ms); bj(/Cancelar|Fechar/).click(); await espera(400); ve('fechar sem enviar mantém o aviso', !!q1('[data-ggav]'));
    q1('[data-ggde]').click(); await ate(() => !q1('[data-ggde]')); await espera(200); ve('desfazer', (await serv('t45-s1')).vistoria === d3 && (await serv('t45-s1')).hora === '09:00'); await espera(5600); await ate(() => !Lg.ocupado()); ve('desfazer chega ao Google sozinho', X.de('v-t45-s1').a === +t0(d3, '09:00'), new Date(X.de('v-t45-s1').a).toString());
    // apagado lá
    X.de('t-t45-t1').deleteEvent(); await Lg.sincronizar(); await ate(() => q1('[data-ggti]')); ve('apagado lá: pergunta', /foi apagado no Google Agenda/.test(q1('main').innerText) && /Excluir a tarefa/.test(q1('[data-ggti]').innerText)); q1('[data-ggpo]').click(); await ate(() => !q1('[data-ggpo]')); await espera(600); await ate(() => !Lg.ocupado()); ve('pôr de novo lá', !!X.de('t-t45-t1'));
    X.de('t-t45-t1').deleteEvent(); await Lg.sincronizar(); await ate(() => q1('[data-ggti]')); q1('[data-ggti]').click(); await ate(() => !q1('[data-ggti]')); ve('excluir a tarefa aqui', !(await db.ler('atividades', 't45-t1'))); qs('.toast button').at(-1)?.click(); await ate(() => db.ler('atividades', 't45-t1')); ve('desfazer a exclusão', !!(await db.ler('atividades', 't45-t1')));
    // trazer para o app
    X.app.createEvent('Marcado no Google', t0(mais(2), '09:00'), t0(mais(2), '09:45')); await Lg.sincronizar(); await vai('#/gestao/agenda/lista', '[data-gg]'); await ate(() => qs('[data-gg]').some(b => /Marcado no Google/.test(b.innerText))); qs('[data-gg]').find(b => /Marcado no Google/.test(b.innerText)).click(); await ate(() => janela()); bj(/Trazer para o app/).click(); await ate(async () => (await db.listar('atividades')).some(a => a.titulo === 'Marcado no Google')); const tr = (await db.listar('atividades')).find(a => a.titulo === 'Marcado no Google'); ve('trazer vira tarefa', tr?.hora === '09:00' && tr.dur === 45, tr); await espera(700); await ate(() => !Lg.ocupado()); ve('e continua um só no Google', X.evs.filter(e => e.t.includes('Marcado no Google')).length === 1);
    // Meu dia
    X.pessoal.createEvent('Consulta hoje', t0(h, '22:00'), t0(h, '22:30')); await Lg.sincronizar(); await vai('#/dia', 'main'); await ate(() => /Consulta hoje/.test(q1('main').textContent)); ve('Meu dia: o que há hoje no Google', /No Google, hoje/.test(q1('main').textContent) && /Consulta hoje/.test(q1('main').textContent)); ve('Meu dia: nada sai da tela', larg() === 0, larg());
    // só o meu
    await vai('#/gestao/agenda/google', '#ggso'); digita(q1('#ggso'), 'eng2'); await espera(1900); await ate(() => !Lg.ocupado()); ve('só de uma pessoa: tira o que é das outras', Gg.ler(cfg.ler()).so === 'eng2' && !X.de('v-t45-s1') && X.evs.length < 6, X.evs.map(e => e.t)); await vai('#/gestao/agenda/google', '#ggso'); digita(q1('#ggso'), ''); await espera(1900); await ate(() => !Lg.ocupado()); ve('de toda a equipe: volta', !!X.de('v-t45-s1'));
    // mostrar, código, trocar texto, desligar
    q1('#ggmos').click(); await ate(() => janela()); ve('como liberar para outra pessoa', /Configurações e compartilhamento/.test(janela().innerText) && /FMM Teste/.test(janela().innerText)); bj(/Abrir o Google Agenda/).click(); await espera(60); ve('abre o Google', abriu.at(-1) === 'https://calendar.google.com/calendar/r', abriu); qs('.modal').forEach(m => m.remove());
    copiado.length = 0; q1('#ggcod').click(); await ate(() => janela()); bj(/Copiar o código/).click(); await ate(() => copiado.length); const cod = copiado[0]; ve('código do outro aparelho', Tg.lerCodigo(cod)?.senha === SENHA); qs('.modal').forEach(m => m.remove());
    X.falha = { ok: false, erro: 'senha' }; q1('#ggag').click(); await ate(() => q1('#ggtx')); ve('problema na ligação: diz o que fazer', /Precisa de atenção/.test(q1('.gg-s h2').innerText) && /outra senha/.test(q1('.gg-s').innerText)); q1('#ggtx').click(); await ate(() => janela()); ve('como trocar o texto', /Nova versão/.test(janela().innerText)); bj(/Fechar/).click(); await vai('#/gestao/agenda/mes', '.gg-l'); ve('a agenda avisa', /precisa de atenção/.test(q1('.gg-l').innerText)); X.falha = null;
    await vai('#/gestao/agenda/google', '#ggdes'); q1('details.mais').open = true; q1('#ggdes').click(); await ate(() => janela()); bj(/^Desligar/).click(); await ate(() => q1('#ggliga')); ve('desligar', !Gg.ligado(cfg.ler()) && !(await loc.ler('gcal')) && X.evs.length > 0);
    digita(q1('#ggurl'), cod); q1('#ggliga').click(); await ate(() => q1('.gg-s')); await ate(() => !Lg.ocupado()); ve('ligar pelo código', Gg.ler(cfg.ler()).senha === SENHA && Gg.ler(cfg.ler()).ver.length === 1);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: cb });
  }); } catch (e) { Q.erros.push(`parou: ${String(e.stack).slice(0, 500)}`); } finally { window.open = abrir; qs('.modal').forEach(m => m.remove()); }
  await limpar(); (await db.listar('atividades')).filter(a => a.titulo === 'Marcado no Google').forEach(a => db.excluir('atividades', a.id)); localStorage.removeItem('fmm-agenda'); location.hash = '#/'; return Q;
}
