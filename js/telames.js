// Agenda do mês: o desenho da grade e do dia escolhido. No celular, cada dia mostra marcas e a lista fica embaixo; em tela larga, os compromissos aparecem dentro do dia.
// Quem lê os dados e abre as janelas é telasemana.js.
import * as G from './gestao.js';
import * as R from './clientes.js';
import * as Ag from './agenda.js';
import { plural } from './analise.js';
import { esc } from './campos.js';
import { ico } from './icones.js';

const { cheio } = R, DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
// quatro tons: vistoria, visita e reunião, trabalho no laudo, data de entrega ou prazo, e o resto. O nome sempre aparece escrito na lista do dia
const tom = e => ({ vis: 'vis', reu: 'vis', laudo: 'laudo', apr: 'laudo', entrega: 'data', demanda: 'data', prazo: 'data', google: 'goo' }[e.k] || 'tar'), nomeE = e => e.c || e.t;
const dia = d => `${DIAS[new Date(`${d}T12:00`).getDay()]}, ${+d.slice(8)} de ${G.MESES[+d.slice(5, 7) - 1]}`;

// as três visões da agenda
export const visoes = qual => `<nav class="visoes" aria-label="Como ver a agenda">${[['semana', 'Semana'], ['mes', 'Mês'], ['lista', 'Lista']].map(([k, t]) => `<a href="#/gestao/agenda/${k}"${k === qual ? ' class="on" aria-current="page"' : ''}>${t}</a>`).join('')}</nav>`;
// S: semanas de agenda.js. op: { m mês, h hoje, sel dia escolhido, bate códigos que caem no mesmo horário }
export function grade(S, { m, h, sel, bate }) {
  const celula = x => {
    const l = [...x.sem, ...x.com], n = l.length, vivo = l.filter(e => !e.ok), alerta = l.some(e => bate.has(e.id)), cabe = (n > 3 ? 2 : 3) - (alerta ? 1 : 0);   // no celular, a casa tem uns 45 px
    return `<div class="ms-d ${x.d.slice(0, 7) === m ? '' : 'ms-fora'} ${x.d === h ? 'ms-hj' : ''} ${x.d === sel ? 'ms-on' : ''} ${x.par ? 'ms-par' : ''}"><button type="button" class="ms-n" data-md="${x.d}" aria-pressed="${x.d === sel}" aria-label="${esc(`${dia(x.d)}${x.d === h ? ', hoje' : ''}${/feriado/.test(x.par) ? ', feriado' : ''}. ${n ? plural(n, 'compromisso', 'compromissos') : 'Nada marcado'}${alerta ? '. Dois no mesmo horário' : ''}`)}"><b>${+x.d.slice(8)}</b></button>
      ${n ? `<span class="ms-m" aria-hidden="true">${(vivo.length ? vivo : l).slice(0, cabe).map(e => `<i class="ms-${tom(e)} ${e.ok ? 'ms-ok' : ''}"></i>`).join('')}${n > cabe ? `<small>+${n - cabe}</small>` : ''}${alerta ? '<small class="al">⚠</small>' : ''}</span>
      <span class="ms-t">${l.slice(0, n > 3 ? 2 : 3).map(e => `<button type="button" class="ms-e ms-${tom(e)} ${e.ok ? 'ms-ok' : ''}" data-ev="${esc(e.id)}" title="${esc([e.de === undefined ? '' : Ag.falaHora(e.de), nomeE(e), e.n ?? e.s].filter(cheio).join(' · '))}">${bate.has(e.id) ? '⚠ ' : e.ok ? '✓ ' : ''}${e.de === undefined ? '' : `<b>${Ag.falaHora(e.de)}</b> `}${esc([nomeE(e), e.k === 'google' ? '' : e.n ?? e.s].filter(cheio).join(' · '))}</button>`).join('')}${n > 3 ? `<small>mais ${n - 2}</small>` : ''}</span>` : ''}</div>`;
  };
  return `<section class="cx ms" aria-label="${G.nomeMes(m)}"><div class="ms-c" aria-hidden="true">${['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'].map(t => `<span>${t}</span>`).join('')}</div>${S.map(w => `<div class="ms-w">${w.map(celula).join('')}</div>`).join('')}</section>`;
}
// o dia escolhido, por extenso. icone e sigla vêm da tela da semana
export function doDia(x, { h, bate, icone, sigla, duas }) {
  const l = [...x.sem, ...x.com], quando = e => (e.de === undefined ? '' : `${Ag.falaHora(e.de)} às ${Ag.falaHora(e.ate)}`), passou = x.d < h;
  return `<section class="cx ms-l" aria-live="polite"><h2>${dia(x.d).replace(/^./, c => c.toUpperCase())}${x.d === h ? ' <small>hoje</small>' : ''}</h2>${/feriado/.test(x.par) ? '<p class="mini">É feriado nacional.</p>' : ''}
    ${l.length ? `<div class="fazer dep">${l.map(e => `<button type="button" class="faz ${passou && !e.ok && e.k !== 'google' ? 'at' : ''}" data-ev="${esc(e.id)}"><i>${ico(icone(e))}</i><span><b>${e.ok ? '✓ ' : ''}${esc(nomeE(e))}</b><small>${esc([quando(e), e.n ?? e.s, duas && e.quem && sigla(e.quem)].filter(cheio).join(' · '))}</small>${bate.has(e.id) ? '<small class="al">⚠ no mesmo horário de outro compromisso</small>' : ''}</span></button>`).join('')}</div>` : '<p class="vazio">Nada marcado.</p>'}
    ${passou ? '' : `<button type="button" class="btn sec grande" data-marca="${x.d}">+ Marcar neste dia</button>`}</section>`;
}
