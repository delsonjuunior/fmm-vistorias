// Notificações no próprio aparelho: o que é de hoje e, com um dia de antecedência, visitas, reuniões e prazos.
// Sem servidor, o aviso sai quando o app está aberto ou em segundo plano. Com o app fechado, quem avisa é a agenda do celular (Google Agenda ou .ics).
import { lerTudo } from './gestao.js';
import { doDia } from './agenda.js';
import * as cfg from './config.js';

const CH = 'fmm-lembretes', JA = 'fmm-lembrei';
const LS = k => { try { return localStorage.getItem(k); } catch { return null; } };
export const suporta = () => 'Notification' in window;
export const ligados = () => suporta() && LS(CH) === '1' && Notification.permission === 'granted';
export async function ligar() {
  if (!suporta()) return 'sem';
  const p = Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission;
  if (p !== 'granted') return 'negado';
  localStorage.setItem(CH, '1'); localStorage.removeItem(JA); await conferir(); return 'ok';
}
export const desligar = () => localStorage.removeItem(CH);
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
let rodando = false;
export async function conferir() {
  if (!ligados() || rodando) return []; rodando = true;
  try {
    const hoje = new Date().toLocaleDateString('sv'), m = JSON.parse(LS(JA) || '{}'), ja = m.d === hoje ? m.l : [];
    const l = paraAvisar(doDia(await lerTudo(cfg.ler()), v => v.numero || ''), ja);
    for (const x of l.slice(0, 6)) { await mostrar(x); ja.push(x.id); }
    localStorage.setItem(JA, JSON.stringify({ d: hoje, l: ja })); return l;
  } catch { return []; } finally { rodando = false; }
}
export function iniciar() {
  setTimeout(conferir, 3000); setInterval(conferir, 15 * 60e3);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) conferir(); });
}
