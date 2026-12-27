// A agenda do Google de cada pessoa, sem texto para colar: quem entrou na conta da empresa com o Google já autorizou, e o app fala direto com a agenda dela.
// O pedido e a resposta são os mesmos do texto que roda no Google (roteirogoogle.js): ligagoogle.js e as regras de gagenda.js não sabem a diferença.
// O passe vence a cada hora; quem renova é a conta (nuvem.js). Aqui só entram a agenda do app, a lista de agendas e a leitura das que a pessoa escolher.
import * as N from './nuvem.js';
import { VERSAO_TEXTO } from './roteirogoogle.js';

let semSala = false;   // a conta não deixou criar a sala do Meet: não insiste até a próxima conferência, e o app oferece o toque que abre o Meet
const BASE = 'https://www.googleapis.com/calendar/v3', NOSSA = 'fmm-agenda-do-app', FUSO = 'America/Sao_Paulo', espera = ms => new Promise(r => { setTimeout(r, ms); });
export const daConta = url => /^conta:/.test(url || '');
const Falha = N.Falha, erroDe = (st, mot, msg) => {
  if (st === 401) return new Falha('agenda', 'A autorização da agenda venceu. Entre de novo com o Google.');
  if (/accessNotConfigured|SERVICE_DISABLED/i.test(mot) || /has not been used in project|is disabled/i.test(msg)) return new Falha('api', 'A Google Calendar API não está ativada no projeto do Google da empresa. Quem preparou a conta ativa no passo 4.');
  if (st === 429 || /rateLimit|quota|usageLimits/i.test(mot)) return new Falha('limite', 'O Google pediu uma pausa, por excesso de pedidos. O app tenta de novo mais tarde.');
  if (st >= 500) return new Falha('ocupado', 'O Google está com um problema no momento. O app tenta de novo daqui a pouco.');
  if (st === 403) return new Falha('permissao', 'Falta liberar a agenda. Entre de novo com o Google e deixe marcadas todas as permissões da agenda.');
  return new Falha('falha', `O Google recusou o pedido: ${String(msg || st).slice(0, 160)}`);
};
// um pedido ao Google. Passe vencido: renova uma vez. Excesso de pedidos ou queda: espera um pouco e repete
async function chamar(met, cam, { corpo, q = {}, aceita = [] } = {}) {
  let passe = await N.passeAgenda(), renovou = false;
  for (let n = 0; ; n++) {
    if (navigator.onLine === false) throw new Falha('rede', 'Sem internet agora. O app envia quando ela voltar.');
    const c = new AbortController(), t = setTimeout(() => c.abort(), 40000), p = new URLSearchParams(q).toString(); let r, j = null;
    try { r = await fetch(`${BASE}${cam}${p ? `?${p}` : ''}`, { method: met, headers: { Authorization: `Bearer ${passe}`, ...(corpo ? { 'Content-Type': 'application/json' } : {}) }, ...(corpo ? { body: JSON.stringify(corpo) } : {}), signal: c.signal, credentials: 'omit', referrerPolicy: 'no-referrer' }); const x = await r.text(); try { j = x ? JSON.parse(x) : null; } catch { /* resposta que não é da agenda */ } }
    catch (e) { throw e?.name === 'AbortError' ? new Falha('demora', 'O Google demorou para responder. O app tenta de novo daqui a pouco.') : new Falha('rede', 'O Google não respondeu. O app tenta de novo quando a internet voltar.'); } finally { clearTimeout(t); }
    if (r.ok) return j || {}; if (aceita.includes(r.status)) return { st: r.status };
    const mot = [j?.error?.errors?.[0]?.reason, j?.error?.status, j?.error?.details?.[0]?.reason].filter(Boolean).join(' '), e = erroDe(r.status, mot, j?.error?.message);
    if (r.status === 401 && !renovou) { renovou = true; passe = await N.passeAgenda(true); continue; }
    if (['limite', 'ocupado'].includes(e.k) && n < 3) { await espera(500 * 2 ** n + Math.random() * 300); continue; } throw e;
  }
}
const cal = (id, resto = '') => `/calendars/${encodeURIComponent(id)}/events${resto}`, ev = (ag, id) => cal(ag, `/${encodeURIComponent(id)}`);
async function todos(cam, q) { const out = []; let pageToken = ''; for (let n = 0; n < 20; n++) { const r = await chamar('GET', cam, { q: { ...q, ...(pageToken ? { pageToken } : {}) }, aceita: [404, 410] }); if (r.st) return null; out.push(...(r.items || [])); pageToken = r.nextPageToken; if (!pageToken) break; } return out; }   // null: a agenda não existe mais ou deixou de ser compartilhada
const eventos = (ag, de, ate) => todos(cal(ag), { singleEvents: 'true', maxResults: '2500', timeMin: new Date(de).toISOString(), timeMax: new Date(ate).toISOString() });
const agendas = async () => (await todos('/users/me/calendarList', { maxResults: '250', showHidden: 'true' })) || [];

// ---------- a agenda do app ----------
// o código dela acompanha a pessoa (o.ag). Sem ele, procura a que o app já criou nesta conta; se não houver, cria
async function acharAgenda(nome, lista) {
  const l = lista || await agendas(), x = l.find(y => y.accessRole === 'owner' && String(y.description || '').includes(NOSSA)); if (x) return { id: x.id, nome: x.summaryOverride || x.summary, l };
  const c = await chamar('POST', '/calendars', { corpo: { summary: nome, timeZone: FUSO, description: `Criada pelo app da empresa. Pode mudar o nome e a cor. Não apague este código: ${NOSSA}` } }); return { id: c.id, nome: c.summary || nome, l, nova: true };
}
async function oi(o, nome) {
  semSala = false; const l = await agendas(), tem = l.find(x => x.id === o.ag), a = tem ? { id: tem.id, nome: tem.summaryOverride || tem.summary } : await acharAgenda(nome, l);
  return { ok: true, versao: VERSAO_TEXTO, conta: l.find(x => x.primary)?.id || '', agenda: { id: a.id, nome: a.nome }, sala: !semSala, outras: l.filter(x => x.id !== a.id && !x.deleted && !x.hidden).map(x => ({ id: x.id, nome: x.summaryOverride || x.summary || 'Sem nome', cor: x.backgroundColor || '', minha: x.accessRole === 'owner' })) };
}

// ---------- os compromissos ----------
const dia = d => { const [a, m, x] = d.split('-').map(Number), n = new Date(Date.UTC(a, m - 1, x + 1)); return n.toISOString().slice(0, 10); };   // o dia seguinte: no Google, o fim do dia inteiro não conta
const horario = e => (e.start?.date ? [`D${e.start.date}`, ''] : [String(Date.parse(e.start?.dateTime)), String(Date.parse(e.end?.dateTime))]);
const marca = e => { const t = e.extendedProperties?.private?.app; if (!t) return null; const [i, v, de, ate] = t.split('|'); return { i, v, de, ate: ate || '' }; };
const mexido = (h, m) => h[0] !== m.de || h[1] !== m.ate, anota = (x, h) => ({ private: { app: [x.i, x.v || '', h[0], h[1]].join('|') } });
function resumo(e, i, onde) {
  const h = horario(e), m = i ? marca(e) : null, o = { t: e.summary || '', l: e.location || '', u: Date.parse(e.updated) || 0 };
  if (i) { o.i = i; o.v = m.v; o.m = mexido(h, m); if (e.hangoutLink) o.s = e.hangoutLink; } else { o.c = onde; o.g = e.id; if (e.recurringEventId) o.rep = true; }
  if (h[0][0] === 'D') { o.d = h[0].slice(1); o.da = e.end?.date || dia(o.d); } else { o.de = +h[0]; o.ate = +h[1]; } return o;
}
// o mesmo compromisso, gravado por dois aparelhos da pessoa ao mesmo tempo, tem o mesmo código lá: o segundo não cria outro
const codigo = (i, n) => `f${[...new TextEncoder().encode(i)].map(b => b.toString(16).padStart(2, '0')).join('')}${n || ''}`;
const soUm = p => ({ date: null, dateTime: null, timeZone: null, ...p });   // de dia inteiro para hora marcada, e o contrário: o campo que sai precisa ir vazio

const PEDIDO = { sendUpdates: 'none' }, COM_SALA = { conferenceDataVersion: '1' };
async function gravar(ag, x, e, corpo, sala) {
  const c = sala ? { ...corpo, conferenceData: { createRequest: { requestId: `fmm-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`, conferenceSolutionKey: { type: 'hangoutsMeet' } } } } : corpo, q = { ...PEDIDO, ...(sala ? COM_SALA : {}) };
  if (e) return chamar('PATCH', ev(ag, e.id), { corpo: { ...c, start: soUm(c.start), end: soUm(c.end) }, q });
  for (let n = 0; n < 6; n++) {
    const r = await chamar('POST', cal(ag), { corpo: { ...c, id: codigo(x.i, n) }, q, aceita: [409] }); if (!r.st) return r;
    const la = await chamar('GET', ev(ag, codigo(x.i, n)), { aceita: [404, 410] }); if (!la.st && la.status !== 'cancelled') return { ...la, ja: true };   // outro aparelho acabou de criar. Apagado no Google: o código fica preso, e vale o seguinte
  }
  return chamar('POST', cal(ag), { corpo: c, q });
}
const avisos = l => [...(l || [])].sort((a, b) => a - b).join(), igual = (e, x) => (e.summary || '') === x.t && (e.description || '') === (x.o || '') && (e.location || '') === (x.l || '') && avisos(e.reminders?.overrides?.map(o => o.minutes)) === avisos(x.av);
async function por(ag, mapa, x) {
  let e = mapa.get(x.i); const m = e && marca(e); if (e && !x.f) { if (m.v > x.v) return 'velho'; if (mexido(horario(e), m)) return 'mexido'; }
  const h = x.d ? [`D${x.d}`, ''] : [String(x.de), String(x.ate)], ponta = (d, t) => (d ? { date: d } : { dateTime: new Date(t).toISOString(), timeZone: FUSO });
  const corpo = { summary: x.t, description: x.o || '', location: x.l || '', start: ponta(x.d, x.de), end: ponta(x.d && dia(x.d), x.ate), reminders: { useDefault: false, overrides: (x.av || []).map(minutes => ({ method: 'popup', minutes })) }, extendedProperties: anota(x, h) };
  const quer = !!x.s && !semSala && !e?.hangoutLink; if (e && !x.f && !quer && marca(e).v === (x.v || '') && h.join() === horario(e).join() && igual(e, x)) return 'ok'; let r;   // outro aparelho da pessoa já mandou
  try { r = await gravar(ag, x, e, corpo, quer); } catch (y) { if (!quer || y.k !== 'falha') throw y; semSala = true; r = await gravar(ag, x, e, corpo, false); }   // sem a sala, o compromisso vai do mesmo jeito
  if (r.ja) { const n = marca(r); if (n && n.v > x.v) { mapa.set(x.i, r); return 'velho'; } r = await gravar(ag, x, r, corpo, quer && !r.hangoutLink); }
  for (let n = 0; quer && !semSala && !r.hangoutLink && n < 5; n++) { await espera(600); const z = await chamar('GET', ev(ag, r.id), { aceita: [404, 410] }); if (z.st) break; r = z; }
  mapa.set(x.i, r); return 'ok';
}
async function juntar(o, p, nome) {
  let ag = o.ag, l = ag ? await eventos(ag, p.de, p.ate) : null; if (!l) { ag = (await acharAgenda(nome)).id; l = (await eventos(ag, p.de, p.ate)) || []; }
  const mapa = new Map(), soltos = [], feito = []; for (const e of l) { if (!e.start) continue; const m = marca(e); if (m && !mapa.has(m.i)) mapa.set(m.i, e); else soltos.push(e); }
  for (const x of p.pegar || []) { const n = soltos.findIndex(e => e.id === x.g); if (n < 0) continue; const [e] = soltos.splice(n, 1); mapa.set(x.i, await chamar('PATCH', ev(ag, e.id), { corpo: { extendedProperties: anota(x, horario(e)) }, q: PEDIDO })); feito.push({ i: x.i, r: 'ok' }); }
  for (const i of p.tirar || []) { const e = mapa.get(i); if (e) { await chamar('DELETE', ev(ag, e.id), { q: PEDIDO, aceita: [404, 410] }); mapa.delete(i); } feito.push({ i, r: 'ok' }); }
  for (const x of p.por || []) feito.push({ i: x.i, r: await por(ag, mapa, x) });
  const fora = [soltos.map(e => resumo(e, '', 'app')), ...await Promise.all((p.ver || []).map(id => deFora(id, p)))].flat();
  return { ok: true, versao: VERSAO_TEXTO, agenda: ag, sala: !semSala, feito, meus: [...mapa].map(([i, e]) => resumo(e, i)), fora, agora: Date.now() };
}
// as outras agendas, só para ver: sem o que a pessoa recusou e sem o "local de trabalho" que o Google põe no dia
async function deFora(id, p) {
  const l = await eventos(id, p.vde, p.vate); return (l || []).filter(e => e.start && e.eventType !== 'workingLocation' && e.attendees?.find(a => a.self)?.responseStatus !== 'declined').slice(0, 400).map(e => ({ ...resumo(e, '', id), ...(e.transparency === 'transparent' ? { livre: true } : {}) }));
}
// o: a ligação da pessoa, com o código da agenda do app (ag). nome: o da empresa, para a agenda nova
export const responder = (o, corpo, nome) => (corpo.faz === 'oi' ? oi(o, nome) : juntar(o, corpo, nome));
