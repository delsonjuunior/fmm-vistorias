// Notificações no próprio aparelho: o que é de hoje e, com um dia de antecedência, visitas, reuniões e prazos.
// Sem servidor, o aviso sai quando o app está aberto ou em segundo plano. Com o app fechado, o Chrome do Android acorda o sw.js algumas vezes por dia, sem hora certa,
// e ele avisa pelo resumo dos próximos dias guardado aqui. Para hora marcada, e no iPhone, quem avisa é a agenda do celular (Google Agenda ou .ics).
import { lerTudo, maisDias } from './gestao.js';
import { doDia } from './agenda.js';
import * as cfg from './config.js';

const CH = 'fmm-lembretes', JA = 'fmm-lembrei', DIAS = 14;   // CH também é o nome da cópia e da tarefa em sw.js
const LS = k => { try { return localStorage.getItem(k); } catch { return null; } };
export const suporta = () => 'Notification' in window;
export const ligados = () => suporta() && LS(CH) === '1' && Notification.permission === 'granted';
export async function ligar() {
  if (!suporta()) return 'sem';
  const p = Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission;
  if (p !== 'granted') return 'negado';
  localStorage.setItem(CH, '1'); localStorage.removeItem(JA); await agendar(); await conferir(); return 'ok';
}
const registro = () => navigator.serviceWorker?.getRegistration?.().catch(() => null);
// pede ao navegador para acordar o app fechado. Só existe no Chrome do Android e do computador, com o app instalado. Diz se conseguiu
export async function agendar() { try { const r = await registro(); if (!r?.periodicSync) return false; await r.periodicSync.register(CH, { minInterval: 6 * 3600e3 }); return true; } catch { return false; } }
export const comAppFechado = async () => { try { return !!(await (await registro())?.periodicSync?.getTags())?.includes(CH); } catch { return false; } };
export function desligar() { localStorage.removeItem(CH); window.caches?.delete(CH).catch(() => 0); registro()?.then(r => r?.periodicSync?.unregister(CH)).catch(() => 0); }
const grande = x => ['vistoria', 'visita', 'prazo'].includes(x.k) || ['Visita', 'Reunião'].includes(x.tt);
// o que há para avisar, sem repetir o que já foi avisado hoje
export function paraAvisar(dia, ja) {
  const l = [...dia.hoje.map(x => ({ ...x, q: 'Hoje' })), ...dia.amanha.filter(grande).map(x => ({ ...x, q: 'Amanhã' }))];
  return l.map(x => ({ id: `${x.q}|${x.id}`, titulo: `${x.q}${x.hora ? ` às ${x.hora}` : ''}: ${x.t}`, corpo: [x.s, x.local].filter(Boolean).join(' · '), h: x.h })).filter(x => !ja.includes(x.id));
}
async function mostrar(x) {
  const op = { body: x.corpo, icon: 'assets/icone-192.png', tag: x.id, data: { h: x.h } }, reg = await navigator.serviceWorker?.getRegistration?.();
  if (reg?.showNotification) await reg.showNotification(x.titulo, op);   // no Android, só o serviço do app pode mostrar
  else { const n = new Notification(x.titulo, op); n.onclick = () => { window.focus(); if (x.h) location.hash = x.h; }; }
}
// o que avisar em cada um dos próximos dias, para o sw.js. Fica só neste aparelho
export const resumo = (D, h = new Date().toLocaleDateString('sv')) => Object.fromEntries(Array.from({ length: DIAS }, (_, i) => { const d = maisDias(h, i); return [d, paraAvisar(doDia(D, v => v.numero || '', d), [])]; }).filter(([, l]) => l.length));
const guarda = async (k, x) => (await caches.open(CH)).put(`./${k}`, new Response(JSON.stringify(x))), le = async k => (await (await caches.open(CH)).match(`./${k}`))?.json();
let rodando = false;
export async function conferir() {
  if (!ligados() || rodando) return []; rodando = true;
  try {
    const hoje = new Date().toLocaleDateString('sv'), m = JSON.parse(LS(JA) || '{}'), ja = m.d === hoje ? m.l : [], D = await lerTudo(cfg.ler());
    if (window.caches) { const n = await le('ja'); if (n?.d === hoje) ja.push(...n.l.filter(x => !ja.includes(x))); await guarda('dias', resumo(D, hoje)); }   // o que o sw.js já avisou não repete
    const l = paraAvisar(doDia(D, v => v.numero || ''), ja);
    for (const x of l.slice(0, 6)) { await mostrar(x); ja.push(x.id); }
    localStorage.setItem(JA, JSON.stringify({ d: hoje, l: ja })); if (window.caches) await guarda('ja', { d: hoje, l: ja }); return l;
  } catch { return []; } finally { rodando = false; }
}
export function iniciar() {
  if (ligados()) agendar(); setTimeout(conferir, 3000); setInterval(conferir, 15 * 60e3);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) conferir(); });
}
