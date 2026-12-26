// O texto que a empresa cola na própria conta do Google (script.google.com) para ligar a agenda do app ao Google Agenda.
// Ele roda lá, de graça e sem servidor: só faz o que o app pede e só responde a quem manda a senha que vai dentro dele.
// Mudou alguma coisa aqui? Aumente VERSAO_TEXTO: o app avisa quem está com o texto antigo.
export const VERSAO_TEXTO = 1;
const aspas = s => JSON.stringify(String(s ?? '')).replace(/[\u2028\u2029]/g, ' ');

export const textoGoogle = ({ senha, nome, cor = '#B15C34', fuso = 'America/Sao_Paulo' }) => `// Ligação do app com o Google Agenda. Este texto roda na sua conta do Google.
// Não mostre a ninguém: a senha abaixo é a chave da ligação.
var SENHA = ${aspas(senha)};
var NOME = ${aspas(nome)};
var COR = ${aspas(cor)};
var FUSO = ${aspas(fuso)};
var VERSAO = ${VERSAO_TEXTO};

// Aberto no navegador, só diz que está no ar.
function doGet() { return sai({ ok: true, versao: VERSAO }); }

function doPost(e) {
  try {
    var p = JSON.parse(e.postData.contents);
    if (p.senha !== SENHA) return sai({ ok: false, erro: 'senha' });
    if (p.faz === 'oi') return sai(oi());
    if (p.faz === 'juntar') return sai(juntar(p));
    return sai({ ok: false, erro: 'pedido' });
  } catch (x) {
    return sai({ ok: false, erro: 'falha', msg: String((x && x.message) || x) });
  }
}
function sai(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

// A agenda do app: criada na primeira vez e achada depois pelo código dela.
function agenda() {
  var P = PropertiesService.getScriptProperties(), id = P.getProperty('agenda'), c = id ? CalendarApp.getCalendarById(id) : null;
  if (!c) { c = CalendarApp.createCalendar(NOME, { color: COR, timeZone: FUSO }); P.setProperty('agenda', c.getId()); }
  return c;
}

// Quem está ligado e que outras agendas a conta tem.
function oi() {
  var c = agenda(), meu = c.getId(), l = CalendarApp.getAllCalendars().filter(function (x) { return x.getId() !== meu; });
  return { ok: true, versao: VERSAO, conta: CalendarApp.getDefaultCalendar().getId(), agenda: { id: meu, nome: c.getName() },
    sala: temSala(), outras: l.map(function (x) { return { id: x.getId(), nome: x.getName(), cor: x.getColor(), minha: x.isOwnedByMe() }; }) };
}

// Recebe o que mudou no app, grava na agenda dele e devolve o que está marcado.
// por: compromissos novos ou mudados. tirar: códigos a apagar. pegar: criados no Google que passam a ser do app. ver: outras agendas a mostrar.
function juntar(p) {
  var trava = LockService.getScriptLock(); trava.waitLock(25000);
  try {
    var c = agenda(), feito = [], mapa = {}, soltos = [], q = 0;
    c.getEvents(new Date(p.de), new Date(p.ate)).forEach(function (e) { var m = marca(e); if (m && !mapa[m.i]) mapa[m.i] = e; else soltos.push(e); });
    (p.pegar || []).forEach(function (x) {
      for (var n = 0; n < soltos.length; n++) if (soltos[n].getId() === x.g) { var e = soltos.splice(n, 1)[0]; anotar(e, x, horario(e)); mapa[x.i] = e; feito.push({ i: x.i, r: 'ok' }); break; }
    });
    (p.tirar || []).forEach(function (i) { if (mapa[i]) { mapa[i].deleteEvent(); delete mapa[i]; } feito.push({ i: i, r: 'ok' }); });
    (p.por || []).forEach(function (x) { feito.push({ i: x.i, r: por(c, mapa, x) }); if (++q % 10 === 0) Utilities.sleep(400); });
    var meus = Object.keys(mapa).map(function (i) { return resumo(mapa[i], i); }), fora = soltos.map(function (e) { return resumo(e, '', 'app'); });
    (p.ver || []).forEach(function (id) { fora = fora.concat(deFora(id, p)); });
    return { ok: true, versao: VERSAO, agenda: c.getId(), sala: temSala(), feito: feito, meus: meus, fora: fora, agora: Date.now() };
  } finally { trava.releaseLock(); }
}

// Um compromisso do app. x: { i código, v versão, t título, d dia ou de e ate, l local, o descrição, av avisos em minutos, f forçar, s criar a sala do Meet }
function por(c, mapa, x) {
  var e = mapa[x.i], m = e ? marca(e) : null, op = { description: x.o || '', location: x.l || '' };
  if (e && !x.f) {
    if (m.v > x.v) return 'velho';                          // outro aparelho já gravou uma versão mais nova
    if (mexido(horario(e), m)) return 'mexido';             // o horário foi mudado aqui no Google: quem decide é o app
  }
  if (!e) e = x.d ? c.createAllDayEvent(x.t, dia(x.d), op) : c.createEvent(x.t, new Date(x.de), new Date(x.ate), op);
  else {
    if (e.getTitle() !== x.t) e.setTitle(x.t);
    if (e.getDescription() !== op.description) e.setDescription(op.description);
    if (e.getLocation() !== op.location) e.setLocation(op.location);
    if (x.d) e.setAllDayDate(dia(x.d)); else e.setTime(new Date(x.de), new Date(x.ate));
  }
  e.removeAllReminders();
  (x.av || []).forEach(function (n) { e.addPopupReminder(n); });
  anotar(e, x, x.d ? ['D' + x.d, ''] : [String(x.de), String(x.ate)]);
  if (x.s) sala(c, e);
  mapa[x.i] = e; return 'ok';
}

// Sala do Google Meet: só nasce se o serviço "Google Calendar API" foi acrescentado a este projeto. Sem ele, o resto funciona igual.
function temSala() { return typeof Calendar !== 'undefined'; }
function sala(c, e) {
  if (!temSala() || e.getTag('sala')) return;
  try {
    var ag = c.getId(), id = e.getId().split('@')[0], v = null, n;
    for (n = 0; !v && n < 3; n++) { try { v = Calendar.Events.get(ag, id); } catch (x) { Utilities.sleep(500); } }
    if (v && !v.hangoutLink) v = Calendar.Events.patch({ conferenceData: { createRequest: { requestId: Utilities.getUuid(), conferenceSolutionKey: { type: 'hangoutsMeet' } } } }, ag, id, { conferenceDataVersion: 1, sendUpdates: 'none' });
    for (n = 0; v && !v.hangoutLink && n < 5; n++) { Utilities.sleep(600); v = Calendar.Events.get(ag, id); }
    if (v && v.hangoutLink) e.setTag('sala', v.hangoutLink);
  } catch (x) { console.warn(x); }
}

// A marca que o app deixa no compromisso: código, versão e o horário que ele gravou.
function anotar(e, x, h) { e.setTag('app', [x.i, x.v || '', h[0], h[1]].join('|')); }
function marca(e) { var t = e.getTag('app'); if (!t) return null; t = t.split('|'); return { i: t[0], v: t[1], de: t[2], ate: t[3] }; }
function mexido(h, m) { return h[0] !== m.de || h[1] !== m.ate; }
function dia(d) { var p = d.split('-'); return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2])); }
function escreve(d) { return Utilities.formatDate(d, Session.getScriptTimeZone(), 'yyyy-MM-dd'); }
function horario(e) { return e.isAllDayEvent() ? ['D' + escreve(e.getAllDayStartDate()), ''] : [String(e.getStartTime().getTime()), String(e.getEndTime().getTime())]; }

function resumo(e, i, onde) {
  var h = horario(e), m = i ? marca(e) : null, o = { t: e.getTitle(), l: e.getLocation(), u: e.getLastUpdated().getTime() };
  if (i) { o.i = i; o.v = m.v; o.m = mexido(h, m); if (e.getTag('sala')) o.s = e.getTag('sala'); } else { o.c = onde; o.g = e.getId(); }
  if (h[0].charAt(0) === 'D') { o.d = h[0].slice(1); o.da = escreve(e.getAllDayEndDate()); } else { o.de = Number(h[0]); o.ate = Number(h[1]); }
  if (!i && e.isRecurringEvent()) o.rep = true;
  return o;
}
function deFora(id, p) {
  var c = CalendarApp.getCalendarById(id); if (!c) return [];
  return c.getEvents(new Date(p.vde), new Date(p.vate)).filter(function (e) { return e.getMyStatus() !== CalendarApp.GuestStatus.NO; }).slice(0, 400)
    .map(function (e) { var o = resumo(e, '', id); if (livre(e)) o.livre = true; return o; });
}
function livre(e) { try { return e.getTransparency() === CalendarApp.EventTransparency.TRANSPARENT; } catch (x) { return false; } }
`;
