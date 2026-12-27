// Horas gastas em cada serviço: o app pergunta no fim da vistoria, ao gerar o PDF e na entrega, já com uma sugestão.
// A sugestão da vistoria vem da hora das fotos; a do laudo, do que ainda sobra das horas previstas. Nada é anotado sem a pessoa confirmar.
import { LS } from './espaco.js';
import * as db from './db.js';
import * as G from './gestao.js';
import * as cfg from './config.js';
import { palavra } from './laudo.js';
import { soTexto, dataRef, voltou } from './revisao.js';
import { ehPar, temVistoria } from './parecer.js';
import { esc, numero, ligarCampos, janela } from './campos.js';

export const EM_QUE = ['Vistoria', 'Análise', 'Laudo', 'Reunião', 'Deslocamento', 'Outro'];
const meia = n => Math.max(0.5, Math.round(n * 2) / 2), min = t => +t.slice(0, 2) * 60 + +t.slice(3, 5), hh = t => `${+t.slice(0, 2)}h${t.slice(3, 5)}`;

// ---------- sugestões ----------
// da primeira à última foto tirada no dia. Poucas fotos, ou todas no mesmo momento, não dizem quanto tempo levou
export function pelasFotos(v, dia) {
  const l = [], ve = o => { if (!o || typeof o !== 'object') return; if (o.id && typeof o.em === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(o.em) && o.em.slice(0, 10) === dia) l.push(o.em.slice(11)); for (const x of Object.values(o)) ve(x); }; ve(v); l.sort();
  return l.length > 2 && min(l.at(-1)) - min(l[0]) >= 15 ? { h: meia((min(l.at(-1)) - min(l[0])) / 60), de: hh(l[0]), ate: hh(l.at(-1)) } : null;
}
export const resta = s => Math.max(0, G.r2((s.horasEst || 0) - G.horasDe(s)));
// o que perguntar agora sobre um trabalho. momento: 'sair' (fim da vistoria) ou 'laudo' (PDF pronto)
export function perguntas(s, v, momento, h = G.hojeISO(), sempre = false) {
  if (!sempre && (s.semHoras || ['fim', 'perdido'].includes(s.etapa))) return []; const out = [], H = s.horas || [], rev = v.revisao || '', dia = dataRef(v) || h;
  if (!soTexto(v) && (!ehPar(v) || temVistoria(v)) && !H.some(x => x.t === 'Vistoria' && (x.d === dia || (x.v === v.id && x.rev === rev)))) {
    const f = pelasFotos(v, dia); out.push({ t: 'Vistoria', rot: voltou(v) ? 'Horas na revistoria' : 'Horas na vistoria', d: dia, h: f ? f.h : s.vistoria === dia && s.dur ? G.r2(s.dur / 60) : 0, pq: f ? `Pelas fotos, das ${f.de} às ${f.ate}.` : '' });
  }
  if (momento === 'laudo' && !H.some(x => ['Laudo', 'Análise'].includes(x.t) && x.v === v.id && x.rev === rev)) {
    const n = G.r2(resta(s) - (out[0]?.h || 0)), an = G.horasDe(s); out.push({ t: 'Laudo', rot: `Horas no ${palavra(v)}`, d: h, h: n > 0 ? n : 0, pq: s.horasEst ? `Previstas para o serviço: ${G.n1(s.horasEst)} h.${an ? ` Já anotadas: ${G.n1(an)} h.` : ''}` : an ? `Já anotadas neste serviço: ${G.n1(an)} h.` : '' });
  }
  return out;
}

// ---------- gravar ----------
// l: [{ t, h, d, v, rev }]. Lê o serviço de novo: a tela aberta pode estar com uma cópia antiga
export async function anotar(sid, l) {
  const s = await db.ler('servicos', sid); if (!s) return null; const novas = l.filter(x => x.h > 0).map(x => ({ id: db.uid(), d: x.d || G.hojeISO(), h: G.r2(x.h), t: x.t, ...(x.v ? { v: x.v, rev: x.rev } : {}) })); if (!novas.length) return null;
  (s.horas ||= []).push(...novas); await db.gravar('servicos', s); return { s, ids: novas.map(x => x.id) };
}
export async function tirar(sid, ids) { const s = await db.ler('servicos', sid); if (!s) return; s.horas = (s.horas || []).filter(x => !ids.includes(x.id)); await db.gravar('servicos', s); }
export async function naoPedir(sid, sim = true) { const s = await db.ler('servicos', sid); if (!s) return; s.semHoras = sim; await db.gravar('servicos', s); }

// "Agora não": fica só neste aparelho e vale para aquele momento daquele trabalho
const CH = 'fmm-horas-nao', nega = () => { try { return JSON.parse(LS.getItem(CH)) || []; } catch { return []; } }, negar = k => { try { LS.setItem(CH, JSON.stringify([...nega().filter(x => x !== k), k].slice(-80))); } catch { /* sem espaço */ } };

// ---------- cartão e janela ----------
const campos = (x, l) => `<div class="${l.length > 1 ? 'linha2' : 'hr-um'}">${l.map((q, i) => numero(x, `h${i}`, q.rot, 'h', 'placeholder="ex.: 3,5"')).join('')}</div>${l.filter(q => q.pq).map(q => `<p class="mini">${esc(q.pq)}</p>`).join('')}${cfg.ler().engenheiros.filter(e => String(e.nome || '').trim()).length > 1 ? '<p class="mini">Se foram duas pessoas, some as horas das duas.</p>' : ''}`;
const valores = (x, l) => l.map((q, i) => ({ ...q, h: Number(x[`h${i}`]) || 0 })), conferir = (C, l) => { if (l.some(q => q.h < 0 || q.h > (q.t === 'Vistoria' ? 24 : 400))) { C.toast('Confira as horas informadas.'); return false; } if (!l.some(q => q.h > 0)) { C.toast('Informe as horas.'); return false; } return true; };
// cartão no fim da vistoria e na tela do PDF pronto. Só para trabalho ligado a um serviço
export async function cartaoHoras(C, cx, v, momento) {
  if (!v?.servicoId || !cx?.isConnected) return; const s = await db.ler('servicos', v.servicoId), k = [v.id, momento, v.revisao || ''].join('|'), h = G.hojeISO(); if (!s || !cx.isConnected || nega().includes(k)) return;
  if (momento === 'laudo' && v.emitidoEm && G.entre(G.diaDe(v.emitidoEm), h) > 15) return;   // PDF antigo, aberto só para consulta
  const l = perguntas(s, v, momento, h); if (!l.length) { cx.innerHTML = ''; return; } const x = Object.fromEntries(l.map((q, i) => [`h${i}`, q.h || ''])), de = v.id, rev = v.revisao || '';
  cx.innerHTML = `<section class="cx hr"><h2>${l.length > 1 ? 'Quantas horas levou?' : l[0].t === 'Vistoria' ? 'Quanto tempo levou a vistoria?' : `Quanto tempo levou o ${palavra(v)}?`}</h2>${campos(x, l)}<div class="linha2 bts"><button type="button" class="btn prim" data-hr="sim">Anotar</button><button type="button" class="btn sec" data-hr="nao">Agora não</button></div><button type="button" class="btn link" data-hr="nunca">Não anotar neste serviço</button></section>`;
  ligarCampos(cx, x, () => {}); const b = q => cx.querySelector(`[data-hr="${q}"]`), re = () => cartaoHoras(C, cx, v, momento);
  b('nao').onclick = () => { negar(k); cx.innerHTML = ''; };
  b('nunca').onclick = async () => { await naoPedir(s.id); cx.innerHTML = ''; C.toast('O app não pede mais as horas deste serviço.', 6000, { t: 'Desfazer', f: async () => { await naoPedir(s.id, false); re(); } }); };
  b('sim').onclick = async () => {
    const q = valores(x, l); if (!conferir(C, q)) return; const r = await anotar(s.id, q.map(y => ({ ...y, v: de, rev }))); if (!r) return; const t = G.horasDe(r.s);
    cx.innerHTML = `<div class="aviso bom acao"><span>✓ Horas anotadas. Neste serviço: ${G.n1(t)} h${r.s.horasEst ? ` de ${G.n1(r.s.horasEst)} previstas` : ''}.</span><button type="button" class="btn sec mini-btn" data-hr="volta">Desfazer</button></div>`; b('volta').onclick = async () => { await tirar(s.id, r.ids); re(); };
  };
}
// a mesma pergunta em uma janela, para o aviso do Meu dia
export function janelaHoras(C, s, v, fim) {
  const h = G.hojeISO(), dia = s.entregueEm || h, l = G.ehVisita(s.tipo) ? [{ t: 'Vistoria', rot: 'Horas na visita', d: s.vistoria || dia, h: 0, pq: '' }] : v ? perguntas(s, v, 'laudo', h, true) : [{ t: 'Outro', rot: 'Horas no serviço', d: dia, h: s.horasEst || 0, pq: s.horasEst ? `Previstas: ${G.n1(s.horasEst)} h.` : '' }], x = Object.fromEntries(l.map((q, i) => [`h${i}`, q.h || '']));
  const m = janela(C, 'Horas gastas', campos(x, l), async () => { const q = valores(x, l); if (!conferir(C, q)) return false; const r = await anotar(s.id, q.map(y => ({ ...y, d: y.t === 'Laudo' ? dia : y.d, ...(v ? { v: v.id, rev: v.revisao || '' } : {}) }))); fim(); if (r) C.toast('Horas anotadas.', 6000, { t: 'Desfazer', f: async () => { await tirar(s.id, r.ids); fim(); } }); }, { t: 'Anotar' }); ligarCampos(m, x, () => {});
}

// ---------- aviso ----------
// serviço entregue há pouco e sem nenhuma hora anotada. Depois de 15 dias o app para de lembrar: ninguém mais sabe dizer quanto levou
export const avisosHoras = (D, nome, h = G.hojeISO()) => D.servicos.filter(s => ['entregue', 'fim'].includes(s.etapa) && !s.semHoras && !G.tipoServ(s.tipo).mensal && s.entregueEm && s.entregueEm < h && G.entre(s.entregueEm, h) <= 15 && !G.horasDe(s)).map(s => ({ k: 'relogio', g: 'tarefa', u: 7, t: 'Anotar as horas gastas', s: [nome(s.clienteId), G.tipoServ(s.tipo).t].filter(Boolean).join(' · '), h: `#/s/${s.id}/tarefas`, d: h, n: 0, sid: s.id, cid: s.clienteId, a: 'horas' }));
