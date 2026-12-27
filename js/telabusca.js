// Tela da busca única (#/busca): um campo que procura em laudos, fichas, clientes, serviços e no resto do aparelho. As regras estão em busca.js.
import * as db from './db.js';
import * as cfg from './config.js';
import { esc } from './campos.js';
import { plural } from './analise.js';
import { indice, procurar, pedido, marcas, trecho } from './busca.js';
import { lerGestao, oculto, janelaTarefa, janelaLanc } from './telagestao.js';
import { deOnde, abrirModelo } from './telamodelos.js';
import { online } from './acesso.js';

const POUCOS = 4, MUITOS = 40, ALCANCE = () => (online() ? 'A busca olha o que está neste aparelho. Dos laudos feitos em outro aparelho da equipe, só o nome e o número.' : 'A busca olha só o que está neste aparelho.');
let termo = '', grupo = '', volta = false, ate = MUITOS;   // volta: a tela abre como estava, porque a pessoa voltou de um resultado ou trouxe o texto da busca de uma lista
const limpar = (t = '') => { termo = t.trim(); grupo = ''; ate = MUITOS; };
document.addEventListener('click', e => { const a = e.target.closest?.('a[href="#/busca"]:not(.voltar)'); if (a) { volta = a.matches('[data-levar]'); if (volta) limpar(document.querySelector('#busca')?.value); } });

export async function telaBusca(C) {
  const { app, $ } = C; if (!volta && !$('#bq')) limpar(); volta = false; let ind = null, D = null, relogio = 0;
  app.innerHTML = `${C.topo('Procurar em tudo')}<main class="pad busca-t">
    <div class="bq"><input class="txt-in" id="bq" type="search" enterkeyhint="search" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Nome, endereço ou palavra" aria-label="Procurar em tudo por nome, endereço, telefone, número ou palavra do texto" value="${esc(termo)}"><button type="button" id="bx" aria-label="Limpar a busca">×</button></div>
    <p class="mini" id="bn" role="status"></p><div class="chips filtros" id="bg"></div><div id="br"></div></main>`;
  const q = $('#bq'), escrever = (p, x) => marcas(x, p).map(([t, on]) => (on ? `<mark>${esc(t)}</mark>` : esc(t))).join('');
  // tarefa, lançamento e modelo de ficha abrem ali mesmo, em uma janela; o resto leva para a tela do que foi achado
  const abrir = { age: id => janelaTarefa(C, D, D.atividades.find(a => a.id === id), ler), fin: id => janelaLanc(C, D, D.lancamentos.find(l => l.id === id), ler), mod: id => abrirModelo(C, id, ler) };
  const cartao = (e, p) => { const x = trecho(e, p), [i, f] = abrir[e.g] && e.id ? [`button type="button" data-ab="${e.g}" data-id="${esc(e.id)}"`, 'button'] : [`a href="${esc(x?.h || e.h)}"`, 'a']; return `<${i} class="cartao fino bu">${e.k ? `<span class="mini t">${escrever(p, e.k)}</span>` : ''}<b>${escrever(p, e.t)}</b>${e.s ? `<span>${escrever(p, e.s)}</span>` : ''}${x ? `<span class="mini bu-x">${x.r ? `<b>${esc(x.r)}:</b> ` : ''}${escrever(p, x.t)}</span>` : ''}</${f}>`; };
  const des = () => {
    if (!ind || !q.isConnected) return; const p = pedido(termo), r = procurar(ind, termo), tem = !!termo.trim(); if (!r.grupos.some(g => g.k === grupo)) grupo = '';
    $('#bx').hidden = !q.value; $('#bn').textContent = !tem ? '' : r.total ? plural(r.total, 'resultado', 'resultados') : '';
    $('#bg').innerHTML = r.grupos.length > 1 ? `<button type="button" class="chip ${grupo ? '' : 'on'}" data-bg="" aria-pressed="${!grupo}">Tudo</button>${r.grupos.map(g => `<button type="button" class="chip ${grupo === g.k ? 'on' : ''}" data-bg="${g.k}" aria-pressed="${grupo === g.k}">${g.c} <small>${g.l.length}</small></button>`).join('')}` : '';
    $('#br').innerHTML = !tem ? `<p class="mini">Escreva um nome, um endereço, parte de um telefone ou do CPF, o número do laudo, o mês da vistoria ou uma palavra do texto.</p><p class="mini">Com duas palavras, aparece só o que tem as duas. Exemplo: <b>infiltração garagem</b>.</p><p class="nota">${ALCANCE()}</p>`
      : !r.total ? `<p class="vazio">${termo.trim().length < 2 ? 'Escreva mais uma letra.' : `Nada encontrado. Confira a grafia ou use menos palavras. ${ALCANCE()}`}</p>`
        : r.grupos.filter(g => !grupo || g.k === grupo).map(g => { const n = grupo ? ate : r.grupos.length > 1 ? POUCOS : MUITOS, l = g.l.slice(0, n), falta = g.l.length - l.length; return `<section><h2>${g.t} <small>${g.l.length}</small></h2><div class="lista grade">${l.map(e => cartao(e, p)).join('')}</div>${falta ? `<button type="button" class="btn link" data-mais="${g.k}" data-n="${l.length}">Ver ${grupo && falta > MUITOS ? `mais ${MUITOS}` : falta > 1 ? `os outros ${falta}` : 'o outro'}</button>` : ''}</section>`; }).join('');
  };
  q.oninput = () => { termo = q.value; ate = MUITOS; $('#bx').hidden = !termo; clearTimeout(relogio); relogio = setTimeout(des, 100); };
  $('#bx').hidden = !termo; $('#bx').onclick = () => { q.value = ''; q.oninput(); q.focus(); };
  // "Buscar" do teclado: fecha o teclado e vai para o primeiro resultado
  q.onkeydown = e => { if (e.key !== 'Enter' || e.isComposing) return; e.preventDefault(); clearTimeout(relogio); des(); const a = app.querySelector('#br .bu'); if (a) a.focus({ preventScroll: true }); else q.blur(); };
  $('#bg').onclick = e => { const b = e.target.closest('[data-bg]'); if (!b) return; grupo = b.dataset.bg; ate = MUITOS; des(); app.querySelector(`[data-bg="${grupo}"]`)?.focus({ preventScroll: true }); };
  $('#br').onclick = e => { const i = e.target.closest('[data-ab]'), b = e.target.closest('[data-mais]'); if (i) return abrir[i.dataset.ab](i.dataset.id); if (e.target.closest('a')) volta = true; if (!b) return; const n = +b.dataset.n, y = scrollY; grupo = b.dataset.mais; ate = n < MUITOS ? MUITOS : n + MUITOS; des(); scrollTo(0, n < MUITOS ? 0 : y); app.querySelectorAll('#br .bu')[n]?.focus({ preventScroll: true }); };
  if (!termo) q.focus({ preventScroll: true });
  const ler = async () => { await db.gravarAdiados(); D = await lerGestao(C); const lixo = (await db.listarLixo()).map(C.normalizar); ind = indice({ ...D, lixo }, { nome: C.nomeTrab, modelos: (cfg.ler().modelos || []).map(m => ({ m, onde: deOnde(m) })), semValor: oculto() }); des(); };
  await ler();
}
