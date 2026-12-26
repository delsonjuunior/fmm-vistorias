// Tela inicial: o bloco "Meu dia" (compromissos e uma linha por assunto) e a lista de trabalhos separada por mês.
import * as db from './db.js';
import * as G from './gestao.js';
import * as R from './clientes.js';
import * as M from './dia.js';
import { doDia } from './agenda.js';
import { ico, icoAviso } from './icones.js';
import { dataRef } from './revisao.js';
import { esc } from './campos.js';
import { naTela } from './guarda.js';
import { plural, listaTxt } from './analise.js';
export { doDia };

const { cheio } = R;

// ---------- meu dia ----------
const linha = x => {
  const rota = x.local && R.linkRota(x.local), tel = String(x.tel || '').replace(/\D/g, ''), rua = x.local ? [(x.s || '').includes(x.local.endereco) ? '' : x.local.endereco, x.local.cidade].filter(cheio).join(', ') : '', p = cheio(x.nome) ? ` para ${esc(x.nome.trim().split(' ')[0])}` : '';
  return `<div class="hj"><span class="hj-h">${x.hora ? esc(x.hora) : ico(icoAviso(x), 1.8)}</span><div class="hj-c"><a href="${x.h}"><b>${esc(x.t)}</b>${x.s ? `<small>${esc(x.s)}</small>` : ''}${rua ? `<small>${esc(rua)}</small>` : ''}</a>${rota || tel.length > 7 ? `<div class="rapidos">${rota ? `<a href="${esc(rota)}" target="_blank" rel="noopener">${ico('rota', 1.8)}Rota</a>` : ''}${tel.length > 7 ? `<a href="tel:${tel}">${ico('tel', 1.8)}Ligar${p}</a>` : ''}</div>` : ''}</div>${x.k === 'tarefa' ? `<button type="button" class="tar-c" data-hf="${esc(x.id)}" aria-label="Marcar como feita: ${esc(x.t)}"></button>` : ''}</div>`;
};
// "1 vistoria às 09:00 e 2 tarefas"
const conta = l => { const v = l.filter(x => x.k === 'vistoria'), q = k => l.filter(x => x.k === k).length, e = q('entrega'), pz = q('prazo'), d = q('demanda'), t = q('tarefa'), vis = v.length && v.every(x => /^Visita/.test(x.t)); return listaTxt([v.length && `${plural(v.length, vis ? 'visita' : 'vistoria', vis ? 'visitas' : 'vistorias')}${v[0].hora ? `${v.length > 1 ? ', a primeira' : ''} às ${v[0].hora}` : ''}`, e && plural(e, 'entrega', 'entregas'), pz && plural(pz, 'prazo', 'prazos'), d && plural(d, 'demanda', 'demandas'), t && plural(t, 'tarefa', 'tarefas')].filter(Boolean)); };
const CABEM = 4;   // em dia cheio, o resto fica recolhido para não empurrar a lista
// a linha do painel da empresa: só a contagem, sem valores nem assunto, porque esta tela é aberta na frente do cliente
const linhaEmp = e => (e ? `<a class="hj-a" href="#/gestao"><i>${ico('painel', 1.8)}</i><b>Painel da empresa</b><em class="${e.urgente ? 'al' : ''}">${e.pontos ? plural(e.pontos, 'ponto de atenção', 'pontos de atenção') : e.falta.length ? '' : 'em dia'}</em><span aria-hidden="true">›</span></a>` : '');
// x: compromissos do dia (agenda.js); sep: o que mais pede ação hoje (dia.js); emp: o resumo do painel (painel.js). O que já está na lista de compromissos não se repete nas linhas de assunto
export function blocoHoje(x, sep = { agora: [] }, emp = null) {
  const ja = new Set(x.hoje.flatMap(y => [y.id, y.h])), gs = M.grupos(sep.agora.filter(a => a.g !== 'agenda' && !ja.has(a.id) && !(a.a === 'prazo' && ja.has(`e-${a.sid}`)) && !(a.a === 'abrir' && ja.has(a.h)) && !(a.a === 'proc' && (ja.has(`p-${a.id}`) || ja.has(`q-${a.id}`)))));
  if (!x.hoje.length && !x.amanha.length && !gs.length) return emp ? `<section class="hoje" aria-label="Gestão"><div class="fazer">${linhaEmp(emp)}</div></section>` : '';
  const corte = x.hoje.length > CABEM + 1 ? CABEM : x.hoje.length, resto = x.hoje.slice(corte), dia = new Date(`${x.h}T12:00`).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }), n = sep.agora.length;
  return `<section class="hoje" aria-label="Meu dia"><h2>Meu dia <small>${dia}</small></h2><div class="fazer">${x.hoje.slice(0, corte).map(linha).join('') || (gs.length ? '' : '<p class="hj-n">Nada para hoje.</p>')}${resto.length ? `<details><summary>Mais ${resto.length} de hoje</summary>${resto.map(linha).join('')}</details>` : ''}
    ${gs.map(g => { const at = M.atrasados(g.l); return `<a class="hj-a" href="#/dia/${g.k}"><i>${ico(M.ICONE[g.k], 1.8)}</i><b>${M.frase(g)}</b>${at ? `<em class="al">${at === g.l.length ? 'em atraso' : `${at} em atraso`}</em>` : ''}<span aria-hidden="true">›</span></a>`; }).join('')}
    ${n > 1 ? '<a class="hj-u" href="#/dia/um">Fazer um por um</a>' : ''}
    ${linhaEmp(emp)}
    <a class="hj-f" href="#/gestao/agenda"><span>${x.amanha.length ? `Amanhã: ${esc(conta(x.amanha))}` : ''}</span><em>Agenda ›</em></a></div></section>`;
}
export function ligarHoje(C, refazer) {
  C.app.querySelectorAll('[data-hf]').forEach(b => { b.onclick = async () => {
    const a = await db.ler('atividades', b.dataset.hf), volta = naTela(refazer); if (!a) return volta();
    const marcar = async em => { a.feitoEm = em; await db.gravar('atividades', a); volta(); };
    await marcar(G.hojeISO()); C.toast(`Feito: ${a.titulo || a.tipo}.`, 7000, { t: 'Desfazer', f: () => marcar('') });
  }; });
}

// ---------- lista por mês ----------
const RECENTES = 8, MINIMO = 9, ABERTOS = 10, CH = 'fmm-meses';
// l: na ordem da última mudança. Lista curta fica inteira; na comprida, os mexidos por último vêm antes e o resto se separa pelo mês da vistoria
export function porMes(l, h = G.hojeISO()) {
  if (l.length < MINIMO) return [{ k: '', t: '', l }];
  const lim = G.maisDias(h, -7), rec = l.filter(v => G.diaDe(v.atualizadoEm || v.criadoEm) >= lim).slice(0, RECENTES), m = new Map();
  for (const v of l.filter(x => !rec.includes(x)).sort((a, b) => dataRef(b).localeCompare(dataRef(a)))) { const k = dataRef(v).slice(0, 7); m.set(k, [...(m.get(k) || []), v]); }
  return [...(rec.length ? [{ k: 'rec', t: 'Mexidos por último', l: rec }] : []), ...[...m].map(([k, x]) => ({ k: k || 'sem', t: k ? G.nomeMes(k).replace(/^./, c => c.toUpperCase()) : 'Sem data', l: x }))];
}
export const listaPorMes = (gs, cartao) => gs.map(g => (g.t ? `<details class="mes-g" data-mes="${g.k}"><summary>${g.t} <small></small></summary><div class="lista grade">${g.l.map(cartao).join('')}</div></details>` : `<div class="lista grade">${g.l.map(cartao).join('')}</div>`)).join('');
const escolhas = () => { try { return JSON.parse(sessionStorage.getItem(CH)) || {}; } catch { return {}; } };
// depois de filtrar: mês sem nada some, e só os primeiros ficam abertos. O que a pessoa abriu ou fechou continua assim na volta de um trabalho
export function arrumarMeses(cx, buscando) {
  const e = escolhas(); let q = 0;
  cx.querySelectorAll('[data-mes]').forEach(d => {
    const n = d.querySelectorAll('[data-i]:not([hidden])').length, k = d.dataset.mes; d.hidden = !n; d.querySelector('summary small').textContent = n; d.open = buscando || (e[k] ?? q < ABERTOS); q += n;
    d.querySelector('summary').onclick = () => { if (!buscando) try { sessionStorage.setItem(CH, JSON.stringify({ ...escolhas(), [k]: !d.open })); } catch { /* sem espaço */ } };
  });
}
