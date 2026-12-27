// A API do Google Agenda, de mentira: os mesmos eventos do Google de mentira de teste_v45.js, servidos como o Google faz. Nada sai deste computador.
// Serve para rodar as mesmas provas pelos dois caminhos: o texto colado e a conta da empresa.
import * as G from '../js/gestao.js';
export const BASE = 'https://www.googleapis.com/calendar/v3', PASSE = 'agenda-boa';
const iso = t => new Date(t).toISOString(), dia = t => G.iso(new Date(t)), meia = d => new Date(`${d}T00:00:00`), espera = ms => new Promise(r => { setTimeout(r, ms); });

// X: o que google() devolve. passes: os que valem. salaNao: a conta não deixa criar sala
export function rest(X, { passes = [PASSE], salaNao = false } = {}) {
  const usados = new Map(), Z = { passes: new Set(passes), pedidos: [], erro: null, antes: null, atraso: 0, salaNao }, cals = X.cals; let n = 0;
  const json = e => ({ id: e.id.split('@')[0], status: 'confirmed', summary: e.t, description: e.o, location: e.l, updated: iso(e.up), start: e.dia ? { date: dia(e.a) } : { dateTime: iso(e.a), timeZone: 'America/Sao_Paulo' }, end: e.dia ? { date: dia(e.b) } : { dateTime: iso(e.b), timeZone: 'America/Sao_Paulo' }, reminders: { useDefault: false, overrides: e.av.map(minutes => ({ method: 'popup', minutes })) },
    ...(e.tr === 'TRANSPARENT' ? { transparency: 'transparent' } : {}), ...(e.rep ? { recurringEventId: 'serie' } : {}), ...(e.st === 'NO' ? { attendees: [{ email: 'outra@exemplo.com', responseStatus: 'accepted' }, { self: true, responseStatus: 'declined' }] } : {}), ...(Object.keys(e.tags).length ? { extendedProperties: { private: { ...e.tags } } } : {}), ...(e.tipo ? { eventType: e.tipo } : {}),
    ...(e.meet && (e.demora ?? 0) <= 0 ? { hangoutLink: e.meet, conferenceData: { createRequest: { status: { statusCode: 'success' } } } } : e.meet ? { conferenceData: { createRequest: { status: { statusCode: 'pending' } } } } : {}) });
  const R = (st, j) => new Response(j === undefined ? null : JSON.stringify(j), { status: st }), nao = (st, reason, message) => R(st, { error: { code: st, message, errors: [{ domain: 'global', reason, message }] } });
  // grava no evento o que veio no pedido. Campo vazio (null) sai; campo que não veio fica
  function escreve(e, c, q) {
    if ('summary' in c) e.t = c.summary ?? ''; if ('description' in c) e.o = c.description ?? ''; if ('location' in c) e.l = c.location ?? '';
    const p = (antes, novo) => { const o = { ...antes, ...(novo || {}) }; for (const k of Object.keys(o)) if (o[k] === null) delete o[k]; return o; }, j = json(e), a = p(e.novo ? {} : j.start, c.start), b = p(e.novo ? {} : j.end, c.end); delete e.novo;
    if (!!a.date === !!a.dateTime || !!b.date === !!b.dateTime || !!a.date !== !!b.date) return 'Start and end times must either both be date or both be dateTime.'; const de = a.date ? +meia(a.date) : Date.parse(a.dateTime), ate = b.date ? +meia(b.date) : Date.parse(b.dateTime); if (!(ate >= de) || (a.date && ate === de)) return 'The specified time range is empty.';
    e.dia = !!a.date; e.a = de; e.b = ate; if (c.reminders) { const o = c.reminders.overrides || []; if (o.length > 5 || o.some(x => x.method !== 'popup' || x.minutes < 0 || x.minutes > 40320)) return 'Invalid reminders'; e.av = o.map(x => x.minutes); }
    if (c.extendedProperties?.private) for (const [k, v] of Object.entries(c.extendedProperties.private)) { if (typeof v !== 'string' || v.length > 1024) return 'Invalid extended property'; e.tags[k] = v; }
    if (c.conferenceData?.createRequest && q.get('conferenceDataVersion') === '1') { const r = c.conferenceData.createRequest; if (Z.salaNao || r.conferenceSolutionKey?.type !== 'hangoutsMeet' || !r.requestId) return 'Invalid conference type value.'; X.conto.salas = (X.conto.salas || 0) + 1; const l = x => 'abcdefghijklmnopqrstuvwxyz'[x % 26]; e.meet = `https://meet.google.com/${l(++n)}bc-de${l(n + 3)}g-hi${l(n + 7)}`; e.demora = X.demora || 0; }
    e.up = Math.max(e.up + 1, Date.now()); return '';
  }
  const daApp = id => id === X.props.get('agenda');   // com a permissão do app, só dá para gravar na agenda que ele criou
  Z.fetch = async (url, op = {}) => {
    const u = new URL(url), q = u.searchParams, met = op.method || 'GET', cam = u.pathname.replace('/calendar/v3', ''), c = op.body ? JSON.parse(op.body) : {}; Z.pedidos.push({ met, cam: decodeURIComponent(cam), c, q: Object.fromEntries(q) }); X.conto.pedidos++; if (Z.antes) await Z.antes(Z.pedidos.at(-1)); if (Z.atraso || X.atraso) await espera(Z.atraso || X.atraso);
    const f = typeof Z.erro === 'function' ? Z.erro(Z.pedidos.at(-1)) : Z.erro; if (f === 'rede') throw new TypeError('Failed to fetch'); if (f) return nao(...f);
    if (!Z.passes.has(String(op.headers?.Authorization || '').slice(7))) return nao(401, 'authError', 'Invalid Credentials');
    if (cam === '/users/me/calendarList') return R(200, { items: [...cals.values()].map(k => ({ id: k.id, summary: k.nm, description: k.desc || '', backgroundColor: k.cor, accessRole: k.minha ? 'owner' : 'reader', ...(k === X.pessoal ? { primary: true } : {}) })) });
    if (cam === '/calendars' && met === 'POST') { if (!c.summary) return nao(400, 'required', 'Missing title.'); const k = new X.Agenda(`cal-r${++n}@group.calendar.google.com`, c.summary, '#9a9cff'); k.desc = c.description || ''; X.props.set('agenda', k.id); return R(200, { id: k.id, summary: k.nm }); }
    const m = cam.match(/^\/calendars\/([^/]+)\/events(?:\/([^/]+))?$/); if (!m) return nao(404, 'notFound', 'Not Found'); const ag = cals.get(decodeURIComponent(m[1])), id = m[2] && decodeURIComponent(m[2]); if (!ag) return nao(404, 'notFound', 'Not Found'); if (met !== 'GET' && !daApp(ag.id)) return nao(403, 'insufficientPermissions', 'Request had insufficient authentication scopes.');
    const preso = usados.get(ag.id) || usados.set(ag.id, new Set()).get(ag.id), e = id && ag.evs.get(`${id}@google.com`); if (met !== 'GET' && q.get('sendUpdates') !== 'none') return nao(400, 'prova', 'faltou sendUpdates=none');
    if (met === 'GET' && !id) { const l = [...ag.evs.values()].filter(x => x.a < Date.parse(q.get('timeMax')) && x.b > Date.parse(q.get('timeMin'))), por = Z.pagina || +q.get('maxResults') || 250, i = +(q.get('pageToken') || 0); return R(200, { items: l.slice(i, i + por).map(json), ...(l.length > i + por ? { nextPageToken: String(i + por) } : {}) }); }
    if (met === 'POST') {
      if (c.id && !/^[a-v0-9]{5,1024}$/.test(c.id)) return nao(400, 'invalid', 'Invalid resource id value.'); if (c.id && (preso.has(c.id) || ag.evs.has(`${c.id}@google.com`))) return nao(409, 'duplicate', 'The requested identifier already exists.');
      const x = ag.createEvent('novo', new Date(0), new Date(1), {}); ag.evs.delete(x.id); if (c.id) { x.id = `${c.id}@google.com`; preso.add(c.id); } x.novo = true; const er = escreve(x, c, q); if (er) { X.conto.criar--; preso.delete(c.id); return nao(400, 'invalid', er); } ag.evs.set(x.id, x); return R(200, json(x));
    }
    if (!e) return met === 'GET' && preso.has(id) ? R(200, { id, status: 'cancelled' }) : nao(met === 'DELETE' && preso.has(id) ? 410 : 404, 'notFound', 'Not Found');
    if (met === 'GET') { if (e.meet && e.demora > 0) e.demora--; return R(200, json(e)); } if (met === 'DELETE') { ag.evs.delete(e.id); X.conto.apagar++; return R(204); }
    if (met === 'PATCH') { const er = escreve(e, c, q); if (er) return nao(400, 'invalid', er); X.conto.mudar++; return R(200, json(e)); } return nao(404, 'notFound', 'Not Found');
  };
  return Z;
}
