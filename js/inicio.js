// Tela inicial: o bloco "Hoje" (vistorias, entregas e tarefas do dia) e a lista de trabalhos separada por mês.
import * as db from './db.js';
import * as G from './gestao.js';
import * as R from './clientes.js';
import { eventos } from './telagestao.js';
import { verificando, dataRef } from './revisao.js';
import { esc } from './campos.js';
import { naTela } from './guarda.js';
import { plural, listaTxt } from './analise.js';
import { TIPOS_LAUDO } from './roteiro.js';

const { cheio } = R;

// ---------- hoje ----------
// endereço só do imóvel do serviço, ou do único imóvel do cliente: na dúvida, o app não adivinha para onde ir
const onde = (c, edId) => { const e = c?.edifs?.find(x => x.id === edId) || (!edId && c?.edifs?.length === 1 ? c.edifs[0] : null); return e && cheio(e.endereco) ? { endereco: e.endereco, cidade: e.cidade } : null; };
// quem chamar: a pessoa que cuida daquilo (abre o imóvel, aprova, recebe a cobrança), depois quem responde pelo cliente
const quem = (c, faz) => { if (!c) return {}; const k = (c.contatos || []).find(x => x.faz?.includes(faz) && cheio(x.telefone)) || [R.responsavel(c)].find(x => cheio(x?.telefone)); return k ? { tel: k.telefone, nome: k.nome } : { tel: c.telefone, nome: '' }; };
const FAZ = { Visita: 'visita', 'Ligar ou escrever': 'aprova', 'Enviar proposta': 'aprova', 'Pedir documentos': 'aprova', Entregar: 'laudo', Cobrar: 'cobra' };
// D: { clientes, servicos, atividades, vistorias, demandas, visitas }. Devolve o que é de hoje, o que vem amanhã e o que atrasou
export function doDia(D, nomeTrab, h = G.hojeISO()) {
  const am = G.maisDias(h, 1), l = [], cli = id => D.clientes.find(c => c.id === id), serv = id => D.servicos.find(s => s.id === id);
  for (const e of eventos(D, h)) {
    const s = serv(e.sid || e.id.slice(2)), c = cli(s.clienteId), v = !e.sid && D.vistorias.find(x => x.servicoId === s.id && !x.emitidoEm);
    l.push({ id: e.id, k: e.k || 'vistoria', d: e.data, hora: e.hora || '', t: e.t, s: e.s, h: v ? `#/v/${v.id}` : e.h, ...(e.k ? {} : { local: onde(c, s.edId), ...quem(c, 'visita') }) });
  }
  // laudo preparado antes, com a vistoria para hoje ou amanhã. O que foi aberto no próprio dia já está no alto da lista
  for (const v of D.vistorias) {
    const d = dataRef(v); if (v.tipoLaudo === 'croqui' || v.emitidoEm || (d !== h && d !== am) || G.diaDe(v.criadoEm) >= d || serv(v.servicoId)?.vistoria === d) continue;
    l.push({ id: `l-${v.id}`, k: 'vistoria', d, hora: '', t: verificando(v) ? 'Revistoria' : 'Vistoria', s: [cheio(v.cliente.nome) ? v.cliente.nome.trim() : nomeTrab(v), TIPOS_LAUDO.find(t => t.id === v.tipoLaudo)?.nome].filter(Boolean).join(' · '), h: `#/v/${v.id}`, local: cheio(v.imovel.endereco) ? v.imovel : null, tel: v.cliente.telefone, nome: '' });
  }
  for (const a of D.atividades) if (!a.feitoEm && a.data) {
    const s = serv(a.servicoId), c = cli(a.clienteId || s?.clienteId);
    l.push({ id: a.id, k: 'tarefa', d: a.data, hora: a.hora || '', t: a.titulo || a.tipo, s: c ? R.nomeCli(c) : '', h: s ? `#/s/${s.id}/tarefas` : '#/gestao/agenda', ...(a.tipo === 'Visita' ? { local: onde(c, s?.edId) } : {}), ...(FAZ[a.tipo] ? quem(c, FAZ[a.tipo]) : {}) });
  }
  const ordem = ['vistoria', 'entrega', 'demanda', 'tarefa'], no = f => l.filter(f).sort((a, b) => (a.hora || '99').localeCompare(b.hora || '99') || ordem.indexOf(a.k) - ordem.indexOf(b.k));
  return { h, hoje: no(x => x.d === h), amanha: no(x => x.d === am), atraso: no(x => x.d < h) };
}
const IC = { vistoria: 'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5', entrega: 'M3 12l18-8-7 17-3-7z', tarefa: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01', demanda: 'M6 5h12v15H6zM9 3h6v4H9zM9 12h6M9 16h4', rota: 'M12 21s7-6.200 7-11.500A7 7 0 0 0 5 9.500C5 14.800 12 21 12 21zM12 12a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z', tel: 'M5 4h4l2 5-2.5 1.500a11 11 0 0 0 5 5L15 13l5 2v4a1.500 1.500 0 0 1-1.600 1.500C10.600 20 4 13.400 3.500 5.600A1.500 1.500 0 0 1 5 4z' };
const ico = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${IC[k]}"/></svg>`;
const linha = x => {
  const rota = x.local && R.linkRota(x.local), tel = String(x.tel || '').replace(/\D/g, ''), rua = x.local ? [(x.s || '').includes(x.local.endereco) ? '' : x.local.endereco, x.local.cidade].filter(cheio).join(', ') : '', p = cheio(x.nome) ? ` para ${esc(x.nome.trim().split(' ')[0])}` : '';
  return `<div class="hj"><span class="hj-h">${x.hora ? esc(x.hora) : ico(x.k)}</span><div class="hj-c"><a href="${x.h}"><b>${esc(x.t)}</b>${x.s ? `<small>${esc(x.s)}</small>` : ''}${rua ? `<small>${esc(rua)}</small>` : ''}</a>${rota || tel.length > 7 ? `<div class="rapidos">${rota ? `<a href="${esc(rota)}" target="_blank" rel="noopener">${ico('rota')}Rota</a>` : ''}${tel.length > 7 ? `<a href="tel:${tel}">${ico('tel')}Ligar${p}</a>` : ''}</div>` : ''}</div>${x.k === 'tarefa' ? `<button type="button" class="tar-c" data-hf="${esc(x.id)}" aria-label="Marcar como feita: ${esc(x.t)}"></button>` : ''}</div>`;
};
// "1 vistoria às 09:00 e 2 tarefas"
const conta = l => { const v = l.filter(x => x.k === 'vistoria'), q = k => l.filter(x => x.k === k).length, e = q('entrega'), d = q('demanda'), t = q('tarefa'), vis = v.length && v.every(x => x.id.startsWith('a-')); return listaTxt([v.length && `${plural(v.length, vis ? 'visita' : 'vistoria', vis ? 'visitas' : 'vistorias')}${v[0].hora ? `${v.length > 1 ? ', a primeira' : ''} às ${v[0].hora}` : ''}`, e && plural(e, 'entrega', 'entregas'), d && plural(d, 'demanda', 'demandas'), t && plural(t, 'tarefa', 'tarefas')].filter(Boolean)); };
const CABEM = 4;   // em dia cheio, o resto fica recolhido para não empurrar a lista
export function blocoHoje(x) {
  if (!x.hoje.length && !x.amanha.length && !x.atraso.length) return '';
  const corte = x.hoje.length > CABEM + 1 ? CABEM : x.hoje.length, resto = x.hoje.slice(corte), dia = new Date(`${x.h}T12:00`).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  return `<section class="hoje" aria-label="Hoje"><h2>Hoje <small>${dia}</small></h2><div class="fazer">${x.hoje.slice(0, corte).map(linha).join('') || '<p class="hj-n">Nada marcado para hoje.</p>'}${resto.length ? `<details><summary>Mais ${resto.length} de hoje</summary>${resto.map(linha).join('')}</details>` : ''}
    <a class="hj-f" href="#/gestao/agenda"><span>${[x.atraso.length && `<b class="al">${plural(x.atraso.length, 'atrasado', 'atrasados')}</b>`, x.amanha.length && `Amanhã: ${esc(conta(x.amanha))}`].filter(Boolean).join(' · ')}</span><em>Agenda ›</em></a></div></section>`;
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
