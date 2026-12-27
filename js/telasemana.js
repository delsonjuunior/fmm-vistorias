// Agenda da semana: cada dia em uma linha, das 8 h às 18 h, com o que está marcado, o que bate no mesmo horário e onde há vaga.
// A agenda do mês usa o desenho de telames.js; a visão em lista fica em telagestao.js; a ligação com o Google, em telagagenda.js.
import { LS } from './espaco.js';
import * as db from './db.js';
import * as cfg from './config.js';
import * as G from './gestao.js';
import * as R from './clientes.js';
import * as Ag from './agenda.js';
import * as Pz from './prazo.js';
import { plural } from './analise.js';
import { esc, numero, ligarCampos, janela } from './campos.js';
import { ico, icoTarefa } from './icones.js';
import { nesta, refazer } from './guarda.js';
import { seMuda } from './acesso.js';
import { janelaMensagem, destinos, ola } from './cobrar.js';
import { lerGestao, cli, serv, janelaTarefa, paraCalendario, telaLista, botoesMarcar } from './telagestao.js';
import { janelaReuniao, novaReuniao, acoesReuniao, comoFoi, foraDoGoogle } from './telareuniao.js';
import { noServico } from './telaservico.js';
import { janelaVer } from './telaintimacao.js';
import * as Gg from './gagenda.js';
import * as Lg from './ligagoogle.js';
import { telaGoogle, linhaSituacao, avisosGoogle, ligarAvisos, janelaGoogle } from './telagagenda.js';
import * as Mes from './telames.js';

const { cheio } = R, maiu = t => t.replace(/^./, x => x.toUpperCase()), DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'], sem = d => new Date(`${d}T12:00`).getDay(), nomeDia = d => `${DIAS[sem(d)]}, ${+d.slice(8)} de ${G.MESES[+d.slice(5, 7) - 1]}`;
const ICO = { vis: 'vistoria', laudo: 'escreve', apr: 'apresenta', entrega: 'entrega', demanda: 'demanda', prazo: 'prazo', google: 'agenda' }, icone = e => (e.meio ? icoTarefa(e.tt, e.meio) : ICO[e.k] || icoTarefa(e.tt));
let C = null, D = null, quem = '', mudou = null, voltar = () => {}, diaSel = '';   // diaSel: o dia escolhido no mês. quem: a pessoa escolhida no filtro. mudou: o compromisso que acabou de trocar de horário, para avisar o cliente ou desfazer

const CH = 'fmm-agenda', prefere = v => { try { if (v) LS.setItem(CH, v); return LS.getItem(CH) || 'semana'; } catch { return v || 'semana'; } };
export function telaAgenda(ctx, a = '') {
  mudou = null; if (a === 'google') return telaGoogle(ctx); if (['lista', 'semana', 'mes'].includes(a)) prefere(a); Lg.seVelho();
  const m = /^\d{4}-\d\d$/.test(a), v = m ? 'mes' : ['lista', 'mes'].includes(a) ? a : a ? 'semana' : prefere();
  return v === 'lista' ? telaLista(ctx) : v === 'mes' ? telaMes(ctx, m ? a : '') : telaSemana(ctx, /^\d{4}-\d\d-\d\d$/.test(a) ? a : '');
}
const { visoes } = Mes;
const filtroQuem = (eq, extra) => (eq.length > 1 || extra ? `<div class="ag-f">${eq.length > 1 ? `<div class="chips" role="group" aria-label="De quem">${[['', 'Todos'], ...eq.map(e => [e.id, e.nome.trim().split(/\s+/)[0]])].map(([k, r]) => `<button type="button" class="chip ${quem === k ? 'on' : ''}" aria-pressed="${quem === k}" data-q="${esc(k)}">${esc(r)}</button>`).join('')}</div>` : ''}${extra}</div>` : '');
const comeco = () => { const t = new Date(), h = G.hojeISO(), E = cfg.ler(), eq = E.engenheiros.filter(e => cheio(e.nome)); if (quem && !eq.some(e => e.id === quem)) quem = ''; return { h, E, eq, op: { quem, h, agora: t.getHours() * 60 + t.getMinutes(), nomeTrab: C.nomeTrab } }; };

// o ano só aparece quando a semana está longe de hoje
const titulo = (a, b, h) => { const m = d => G.MESES[+d.slice(5, 7) - 1], ano = Math.abs(G.entre(h, a)) < 200 ? '' : ` de ${b.slice(0, 4)}`; return a.slice(0, 7) === b.slice(0, 7) ? `${+a.slice(8)} a ${+b.slice(8)} de ${m(b)}${ano}` : `${+a.slice(8)} de ${m(a).slice(0, 3)}. a ${+b.slice(8)} de ${m(b).slice(0, 3)}.${ano}`; };
const faixa = e => `das ${Ag.falaHora(e.de)} às ${Ag.falaHora(e.ate)}`, sigla = id => (cfg.ler().engenheiros.find(x => x.id === id)?.nome || '').trim().split(/\s+/).map(x => x[0]).slice(0, 2).join('').toUpperCase();
const curto = e => e.c || e.t, qualMuda = x => (curto(x.b).length <= 16 ? curto(x.b) : x.b.aid && !x.a.aid ? 'a tarefa' : 'o segundo'), noBloco = e => ({ laudo: 'Laudo', apr: 'Apresentar laudo', reu: 'Reunião' }[e.k] || curto(e));   // o bloco é estreito: o nome inteiro aparece ao tocar

// ---------- desenho ----------
// quem cai no mesmo horário vai para a linha de baixo, dentro do mesmo dia
function filas(l) { const fim = []; return l.map(e => { let i = fim.findIndex(x => x <= e.de); if (i < 0) i = fim.length; fim[i] = Math.max(e.ate, e.de + 45); return i; }); }
function linhaDia(x, h, ini, fim, bate, duas) {
  const pct = m => (100 * (m - ini * 60)) / ((fim - ini) * 60), f = filas(x.com), n = Math.max(1, ...f.map(i => i + 1)), passou = x.d < h, LIV = { dia: [Ag.EXPED[0], Ag.EXPED[3], 'livre'], manha: [Ag.EXPED[0], Ag.EXPED[1], 'manhã livre'], tarde: [Ag.EXPED[2], Ag.EXPED[3], 'tarde livre'] }[x.livre];
  const bloco = (e, i) => { const t = `${maiu(faixa(e))}: ${[curto(e), e.s].filter(cheio).join(', ')}${e.ok ? ', feito' : ''}${bate.has(e.id) ? '. No mesmo horário de outro compromisso' : ''}`; return `<button type="button" class="sev sev-${e.k === 'reu' ? 'apr' : ['vis', 'laudo', 'apr', 'google'].includes(e.k) ? e.k : 'tar'} ${e.ok ? 'sev-ok' : ''} ${bate.has(e.id) ? 'sev-bate' : ''}" style="left:${pct(e.de).toFixed(2)}%;width:${(pct(Math.min(e.ate, fim * 60)) - pct(e.de)).toFixed(2)}%;--f:${f[i]}" data-ev="${esc(e.id)}" aria-label="${esc(t)}" title="${esc(t)}"><span class="sev-c"><i>${ico(icone(e), 2)}</i><b>${bate.has(e.id) ? '⚠ ' : e.ok ? '✓ ' : ''}${esc(noBloco(e))}</b><small>${esc([duas && e.quem && sigla(e.quem), (e.cid || '').split('/')[0].trim(), e.n ?? e.s].filter(cheio).join(' · '))}</small></span></button>`; };
  const curta = DIAS[sem(x.d)].slice(0, 3);
  return `<div class="sem-d ${x.d === h ? 'sem-hj' : ''} ${passou ? 'sem-ido' : ''}" data-d="${x.d}"><button type="button" class="sem-r" data-marca="${x.d}" ${passou ? 'disabled' : ''} aria-label="${esc(`${maiu(nomeDia(x.d))}${x.d === h ? ', hoje' : ''}. ${x.com.length + x.sem.length ? plural(x.com.length + x.sem.length, 'compromisso', 'compromissos') : 'Nada marcado'}.${passou ? '' : ' Marcar algo neste dia'}`)}"><small>${curta}</small><b>${+x.d.slice(8)}</b></button>
    <div class="sem-h" style="--n:${n}" ${passou ? '' : `data-trilho="${x.d}"`}>${x.com.map(bloco).join('')}${LIV ? `<span class="sem-l" style="left:${pct(LIV[0] * 60)}%;width:${pct(LIV[1] * 60) - pct(LIV[0] * 60)}%">${LIV[2]}</span>` : x.par && !x.com.length ? `<span class="sem-l sem-p">${/feriado/.test(x.par) ? 'feriado' : 'domingo'}</span>` : ''}</div>
    ${x.sem.length ? `<div class="sem-s">${x.sem.map(e => `<button type="button" class="${e.ok ? 'sem-ok' : passou && e.k !== 'google' && (e.aid || e.k !== 'vis') ? 'sem-at' : ''}" data-ev="${esc(e.id)}">${ico(icone(e), 1.8)}<span>${e.ok ? '✓ ' : ''}${esc([e.t, e.s].filter(cheio).join(' · '))}</span></button>`).join('')}</div>` : ''}</div>`;
}
function cartaoPrazo(E, h) {
  const P = G.precos(E), hs = Pz.comum(D, P, h) || 8, r = Pz.simular(D, E, { h, novo: { horas: hs } }), passa = r.l.filter(x => x.passa), nome = x => [cli(x.s.clienteId) && R.nomeCli(cli(x.s.clienteId)), G.tipoServ(x.s.tipo).c].filter(Boolean).join(' · '), br = d => G.dataBR(d).slice(0, 5);
  return `<section class="cx" id="agprazo"><h2>Quando dá para entregar</h2><dl class="trio"><div><dt>Laudos em andamento</dt><dd>${r.l.length}</dd></div><div><dt>Horas que faltam</dt><dd>${G.n1(r.falta)} h</dd></div><div><dt>Um pedido novo de ${G.n1(hs)} h</dt><dd>${r.novo ? br(r.novo.fim) : '–'}</dd></div></dl>
    <p class="mini">Conta ${G.n1(r.pd)} h de laudo por dia útil. Use a data ao fazer a proposta. <button type="button" class="btn link junto" data-hd>Mudar as horas</button></p>
    ${passa.map(x => `<p class="mini al-t">⚠ <b>${esc(nome(x))}</b> termina em ${br(x.fim)}, depois do prazo de ${br(x.entrega)}. Reserve mais horas ou <a class="t" href="#/s/${x.s.id}">combine outra data</a>.</p>`).join('')}
    ${r.sem.length ? `<p class="mini">${plural(r.sem.length, 'serviço está sem horas previstas e ficou', 'serviços estão sem horas previstas e ficaram')} de fora: ${r.sem.map(x => `<a class="t" href="#/s/${x.s.id}/tarefas">${esc(nome(x))}</a>`).join(', ')}.</p>` : ''}
    ${r.l.some(x => x.de) ? `<details class="mais"><summary>Ver a conta</summary><ul class="lista-s">${r.l.filter(x => x.de).map(x => `<li><a class="t" href="#/s/${x.s.id}/tarefas">${esc(nome(x))}</a>: ${plural(x.falta, 'hora', 'horas').replace(/^[\d.,]+/, G.n1(x.falta))}, até ${br(x.fim)}${x.de === 'media' ? ', pela média de serviços iguais' : x.de === 'tabela' ? ', pela tabela de preços' : ''}${x.semData ? '. A vistoria ainda não tem data' : ''}</li>`).join('')}</ul></details>` : ''}</section>`;
}

// ---------- tela ----------
async function telaSemana(ctx, dia) {
  const vale = nesta(); C = ctx; const d = await lerGestao(ctx); if (!vale()) return; D = d; const re = refazer(() => telaSemana(C, dia)); voltar = re;
  const { h, E, eq, op } = comeco(), ini = dia ? Ag.segunda(dia) : Ag.semanaDe(h);
  const S = Ag.semana(D, ini, op), enc = Ag.encontros(S, h), bate = new Set(enc.flatMap(x => [x.a.id, x.b.id])), dias = S.filter((x, i) => i < 6 || x.com.length || x.sem.length), todos = new Map(S.flatMap(x => [...x.com, ...x.sem]).map(e => [e.id, e]));
  const de = Math.min(Ag.EXPED[0], ...S.flatMap(x => x.com.map(e => Math.floor(e.de / 60)))), ate = Math.max(Ag.EXPED[3], ...S.flatMap(x => x.com.map(e => Math.min(24, Math.ceil(e.ate / 60))))), hs = Array.from({ length: Math.floor((ate - de) / 2) + 1 }, (_, i) => de + i * 2), atual = Ag.semanaDe(h) === ini, atraso = D.atividades.filter(a => !a.feitoEm && a.data && a.data < h && a.data < ini).length;
  C.app.innerHTML = `${C.topo('Agenda')}<main class="pad gest ag">${visoes('semana')}
    <nav class="mes" aria-label="Semana"><a href="#/gestao/agenda/${G.maisDias(ini, -7)}" aria-label="Semana anterior">‹</a><b>${titulo(ini, dias.at(-1).d, h)}</b><a href="#/gestao/agenda/${G.maisDias(ini, 7)}" aria-label="Próxima semana">›</a></nav>
    ${filtroQuem(eq, atual ? '' : '<a class="t" href="#/gestao/agenda/semana">Esta semana</a>')}${avisosGoogle(D, E, D.gsit)}
    ${mudou ? `<div class="aviso bom acao" role="status"><span>✓ <b>${esc(mudou.nome)}</b> passou das ${Ag.falaHora(mudou.antes)} para as ${Ag.falaHora(mudou.hora)}.${mudou.cid ? ' O cliente ainda não sabe da mudança.' : ''}</span>${mudou.cid ? '<button type="button" class="btn prim mini-btn" data-avisa>Avisar o cliente</button>' : ''}<button type="button" class="btn sec mini-btn" data-volta>Desfazer</button></div>` : ''}
    <section class="cx semana" aria-label="Compromissos da semana" style="--c:${(ate - de) / 2}"><div class="sem-t" aria-hidden="true">${hs.map(x => `<span style="left:${(100 * (x - de)) / (ate - de)}%">${x} h</span>`).join('')}</div>${dias.map(x => linhaDia(x, h, de, ate, bate, eq.length > 1 && !quem)).join('')}</section>
    ${enc.map((x, i) => { const v = Ag.vagaNoDia(D, x.d, x.b.min, { desde: x.a.ate, quem: x.b.quem || x.a.quem, id: x.b.id }); return `<div class="aviso forte enc"><p><b>${maiu(DIAS[sem(x.d)])}, ${Ag.falaHora(x.b.de)}: dois compromissos ao mesmo tempo.</b> ${esc([curto(x.a), x.a.n ?? x.a.s].filter(cheio).join(', '))}, vai ${faixa(x.a)}. ${esc([curto(x.b), x.b.n ?? x.b.s].filter(cheio).join(', '))}, começa às ${Ag.falaHora(x.b.de)}.</p><div class="linha2 bts">${v ? `<button type="button" class="btn sec" data-mv="${i}" data-hv="${v}">Mudar ${esc(qualMuda(x))} para as ${Ag.falaHora(v)}</button>` : ''}<button type="button" class="btn sec" data-ev="${esc(x.b.id)}">Escolher outro horário</button></div></div>`; }).join('')}
    ${atraso ? `<a class="aviso acao" href="#/gestao/agenda/lista"><span>⚠ ${plural(atraso, 'tarefa atrasada', 'tarefas atrasadas')} de outras semanas. Ver na lista ›</span></a>` : ''}
    ${botoesMarcar()}${linhaSituacao(E, D.gsit)}${cartaoPrazo(E, h)}</main>`;
  const q = s => C.app.querySelector(s), qs = s => C.app.querySelectorAll(s);
  qs('[data-q]').forEach(b => { b.onclick = () => { quem = b.dataset.q; re(); }; });
  qs('[data-ev]').forEach(b => { b.onclick = ev => { ev.stopPropagation(); janelaEv(todos.get(b.dataset.ev)); }; });
  qs('[data-marca]').forEach(b => { b.onclick = () => janelaMarcar(b.dataset.marca, Ag.vagaNoDia(D, b.dataset.marca, 60, { desde: 9 * 60, quem }) || '09:00'); });
  qs('[data-trilho]').forEach(b => { b.onclick = ev => { const r = b.getBoundingClientRect(), m = de * 60 + ((ev.clientX - r.left) / r.width) * (ate - de) * 60; janelaMarcar(b.dataset.trilho, Ag.hhmm(Math.max(de * 60, Math.min(ate * 60 - 30, Math.floor(m / 30) * 30)))); }; });
  qs('[data-mv]').forEach(b => { b.onclick = async () => { const e = enc[+b.dataset.mv].b, hora = b.dataset.hv; await mover(e, hora); mudou = { e, nome: [curto(e), e.n ?? e.s].filter(cheio).join(', '), antes: e.hora, hora, cid: e.id.startsWith('v-') ? serv(e.sid)?.clienteId || '' : '' }; re(); }; });
  if (q('[data-volta]')) q('[data-volta]').onclick = async () => { const m = mudou; mudou = null; await mover(m.e, m.antes); re(); }; if (q('[data-avisa]')) q('[data-avisa]').onclick = avisar;
  q('[data-nt]').onclick = () => janelaTarefa(C, D, G.tarefaNova({ data: atual ? h : ini, quem }), re, true); q('[data-nr]').onclick = () => janelaReuniao(C, D, novaReuniao(D, { quem, ...(atual ? {} : { data: ini < h ? h : ini }) }), re, true); q('[data-hd]').onclick = janelaHoras; ligarAvisos(C, D, C.app, re);
}
async function telaMes(ctx, mes) {
  const vale = nesta(); C = ctx; const d = await lerGestao(ctx); if (!vale()) return; D = d; const re = refazer(() => telaMes(C, mes)); voltar = re;
  const { h, E, eq, op } = comeco(), m = mes || h.slice(0, 7), S = Ag.mes(D, m, op), dias = S.flat(), bate = new Set(Ag.encontros(dias, h).flatMap(x => [x.a.id, x.b.id])), todos = new Map(dias.flatMap(x => [...x.com, ...x.sem]).map(e => [e.id, e])), atual = m === h.slice(0, 7);
  if (diaSel.slice(0, 7) !== m) diaSel = atual ? h : dias.find(x => x.d.slice(0, 7) === m && x.com.length + x.sem.length)?.d || `${m}-01`;
  C.app.innerHTML = `${C.topo('Agenda')}<main class="pad gest ag">${visoes('mes')}
    <nav class="mes" aria-label="Mês"><a href="#/gestao/agenda/${G.mesMais(m, -1)}" aria-label="Mês anterior">‹</a><b>${G.nomeMes(m)}</b><a href="#/gestao/agenda/${G.mesMais(m, 1)}" aria-label="Próximo mês">›</a></nav>
    ${filtroQuem(eq, atual ? '' : '<a class="t" href="#/gestao/agenda/mes">Este mês</a>')}${avisosGoogle(D, E, D.gsit)}
    <div data-grade></div><div data-odia></div>${botoesMarcar()}${linhaSituacao(E, D.gsit)}</main>`;
  const q = s => C.app.querySelector(s), ev = cx => cx.querySelectorAll('[data-ev]').forEach(b => { b.onclick = e => { e.stopPropagation(); janelaEv(todos.get(b.dataset.ev)); }; });
  const pinta = foco => {
    const g = q('[data-grade]'), o = q('[data-odia]'); g.innerHTML = Mes.grade(S, { m, h, sel: diaSel, bate }); o.innerHTML = Mes.doDia(dias.find(x => x.d === diaSel) || dias[0], { h, bate, icone, sigla, duas: eq.length > 1 && !quem }); ev(g); ev(o);
    g.querySelectorAll('[data-md]').forEach(b => { b.onclick = () => { diaSel = b.dataset.md; pinta(true); }; }); if (foco) g.querySelector(`[data-md="${diaSel}"]`)?.focus({ preventScroll: true });
    const mk = o.querySelector('[data-marca]'); if (mk) mk.onclick = () => janelaMarcar(diaSel, Ag.vagaNoDia(D, diaSel, 60, { desde: 9 * 60, quem }) || '09:00');
  };
  pinta(); C.app.querySelectorAll('[data-q]').forEach(b => { b.onclick = () => { quem = b.dataset.q; re(); }; });
  q('[data-nt]').onclick = () => janelaTarefa(C, D, G.tarefaNova({ data: diaSel >= h ? diaSel : h, quem }), re, true); q('[data-nr]').onclick = () => janelaReuniao(C, D, novaReuniao(D, { quem, ...(diaSel > h ? { data: diaSel } : {}) }), re, true); ligarAvisos(C, D, C.app, re);
}
async function mover(e, hora) {
  const [loja, o] = e.aid ? ['atividades', D.atividades.find(x => x.id === e.aid)] : e.id.startsWith('a-') ? ['visitas', D.visitas.find(x => x.id === e.id.slice(2))] : ['servicos', serv(e.sid)]; if (!o) return; o.hora = hora; await db.gravar(loja, o);
}
function avisar() {
  const m = mudou, s = serv(m.e.sid), c = cli(m.cid), E = cfg.ler();
  janelaMensagem(C, { t: 'Avisar a mudança de horário', sub: [c && R.nomeCli(c), nomeDia(s.vistoria)].filter(Boolean).join('\u00A0· '), c, ds: destinos(c, 'visita'), assunto: `Novo horário da ${G.ehVisita(s.tipo) ? 'visita' : 'vistoria'}: ${E.nome}`, texto: k => `${ola(k, c)} Tudo bem?\n\nPreciso ajustar o horário da ${G.ehVisita(s.tipo) ? 'visita' : 'vistoria'} de ${nomeDia(s.vistoria)}: em vez das ${Ag.falaHora(m.antes)}, seria às ${Ag.falaHora(m.hora)}.\n\nEsse horário funciona para você? Se não der, me diga qual é o melhor.\n\n${E.nome}`, fim: () => {} });
}
// horas de laudo por dia: vale para a conta do prazo
const janelaHoras = () => seMuda(C, 'horasDia', abrirHoras)();
function abrirHoras() { const E = cfg.ler(), x = { h: Pz.porDia(E) }, m = janela(C, 'Horas de laudo por dia', `${numero(x, 'h', 'Horas por dia útil, somando a equipe', 'h')}<p class="mini">É o tempo que sobra para escrever, descontando vistorias, visitas e o resto do trabalho. Em dia cheio de compromissos, o app já conta menos.</p>`, async () => { if (!(x.h > 0) || x.h > 48) { C.toast('Informe um número maior que zero.'); return false; } E.horasDia = x.h; cfg.salvar(E); voltar(); }); ligarCampos(m, x, () => {}); }

// ---------- janelas ----------
function janelaEv(e) {
  if (!e) return; if (e.k === 'google') return janelaGoogle(C, e, voltar); if (e.k === 'prazo') return janelaVer(C, D, serv(e.sid), e.id.slice(2), voltar); const s = e.sid && serv(e.sid), a = e.aid && D.atividades.find(x => x.id === e.aid), c = cli(s?.clienteId || a?.clienteId), noG = { ...e, local: e.link || e.local }, p = cfg.ler().engenheiros.find(x => x.id === e.quem), k = e.id.slice(0, 2), rota = cheio(e.local) && R.linkRota({ endereco: e.local }), tel = String(e.tel || '').replace(/\D/g, ''), l = [['Quando', `${maiu(nomeDia(e.data))}${e.de === undefined ? '' : `, ${faixa(e)}`}`], ['Cliente', e.n || e.s], ['Como', a?.meio && comoFoi(a)], [a?.meio ? 'Quem participa' : 'Quem vai', p?.nome], ['Endereço', e.local], ['Observação', a?.obs]].filter(x => cheio(x[1])), reu = a?.meio && !a.feitoEm ? acoesReuniao(C, D, a, voltar) : [];
  const bt = [], por = (t, f, prim) => bt.push({ t, f, prim }), muda = k === 'v-' && !e.ok && !['entregue', 'fim'].includes(s?.etapa);
  if (a) { por(a.feitoEm ? 'Reabrir' : 'Feito', async () => { a.feitoEm = a.feitoEm ? '' : G.hojeISO(); await db.gravar('atividades', a); voltar(); }, !a.feitoEm); por('Mudar', () => janelaTarefa(C, D, a, voltar)); } else { if (muda) por('Mudar a data ou a hora', () => noServico(C, s.id, 'vistoria', voltar)); por(k === 'a-' ? 'Abrir a visita' : k === 'd-' ? 'Abrir a demanda' : k === 'l-' ? 'Abrir o laudo' : 'Abrir o serviço', () => { location.hash = e.h; }, true); }
  const m = C.modal(`<h2>${esc(e.c && e.c !== e.t ? `${e.t}: ${e.c}` : e.t)}</h2><dl class="dia-f">${l.map(([r, v]) => `<div><dt>${r}</dt><dd>${esc(v).replace(/(\d) h\b/g, '$1\u00A0h')}</dd></div>`).join('')}</dl>${reu.length ? `<div class="${reu.length > 1 ? 'linha2 ' : ''}bts reu-a">${reu.map((x, i) => (x.h ? `<a class="btn ${x.p ? 'prim' : 'sec'}" href="${esc(x.h)}" target="_blank" rel="noopener">${esc(x.t)}</a>` : `<button type="button" class="btn ${x.p ? 'prim' : 'sec'}" data-reu="${i}">${esc(x.t)}</button>`)).join('')}</div>` : ''}<div class="rapidos">${rota ? `<a href="${esc(rota)}" target="_blank" rel="noopener">${ico('rota', 1.8)}Rota</a>` : ''}${tel.length > 7 ? `<a href="tel:${tel}">${ico('tel', 1.8)}Ligar</a>` : ''}${a && s ? `<a href="#/s/${s.id}">${ico('doc', 1.8)}Serviço</a>` : ''}${c ? `<a href="#/c/${c.id}">${ico('contato', 1.8)}Cliente</a>` : ''}</div>${e.data >= G.hojeISO() && !e.ok ? `<div class="gg-lk">${Gg.ligado(cfg.ler()) || (a?.noGoogle && !foraDoGoogle(a)) ? '' : `<a class="btn link" href="${esc(Gg.linkNovo({ ...noG, t: [e.t, e.s].filter(cheio).join(': '), obs: [tel && `Contato: ${e.tel}`, e.link && `Link da reunião: ${e.link}`].filter(Boolean).join('\n') }))}" target="_blank" rel="noopener">Pôr no Google Agenda</a>`}<button type="button" class="btn link" data-cal>Levar para o calendário do aparelho</button></div>` : ''}`, [{ t: 'Fechar', f: () => {} }, ...bt]);
  m.querySelectorAll('.rapidos a[href^="#"]').forEach(x => x.addEventListener('click', () => m.remove())); m.querySelectorAll('[data-reu]').forEach(x => { x.onclick = () => { m.remove(); reu[+x.dataset.reu].f(); }; }); const b = m.querySelector('[data-cal]'); if (b) b.onclick = () => paraCalendario(C, D, [{ ...noG, k: undefined }]);
}

// horário livre: o que dá para marcar ali
function janelaMarcar(d, hora) {
  const semV = D.servicos.filter(s => s.etapa === 'fechado' && !s.vistoria && !G.tipoServ(s.tipo).mensal && (G.comVistoria(s.tipo) || G.ehVisita(s.tipo))), f = Pz.fila(D, G.precos(cfg.ler())).filter(x => !semV.includes(x.s) && !(x.s.vistoria > d)), nome = s => (cli(s.clienteId) ? R.nomeCli(cli(s.clienteId)) : 'Cliente');
  const op = [...semV.map(s => ['v', s.id, G.ehVisita(s.tipo) ? 'Marcar a visita' : 'Marcar a vistoria', `${nome(s)} · ${G.tipoServ(s.tipo).c}`]), ...f.map(x => ['l', x.s.id, `Escrever o ${G.nomeDoc(x.s.tipo)}`, [nome(x.s), x.falta && `faltam ${G.n1(x.falta)} h`, x.entrega && `entrega até ${G.dataBR(x.entrega).slice(0, 5)}`].filter(Boolean).join(' · ')]), ['r', '', 'Reunião com cliente', 'Google Meet, telefone ou presencial'], ['t', '', 'Outra tarefa', 'ligação, documento, compromisso da empresa']];
  const m = C.modal(`<h2>${maiu(nomeDia(d))}, às ${Ag.falaHora(hora)}</h2><p class="mini">O que você quer marcar?</p><div class="opcoes esq rola">${op.map(([k, id, t, x]) => `<button type="button" class="btn sec" data-mk="${k}" data-id="${id}">${esc(t)}<small>${esc(x)}</small></button>`).join('')}</div>`, [{ t: 'Cancelar', f: () => {} }]);
  m.querySelectorAll('[data-mk]').forEach(b => { b.onclick = () => { m.remove(); const s = serv(b.dataset.id); if (b.dataset.mk === 'r') return janelaReuniao(C, D, novaReuniao(D, { data: d, hora, quem }), voltar, true); if (b.dataset.mk === 'v') return noServico(C, s.id, 'vistoria', voltar, { vistoria: d, hora }); janelaTarefa(C, D, G.tarefaNova({ data: d, hora, ...(s ? { tipo: 'Escrever o laudo', titulo: `Escrever o ${G.nomeDoc(s.tipo)}`, servicoId: s.id, clienteId: s.clienteId, quem: s.resp || quem } : { quem }) }), voltar, true); }; });
}
