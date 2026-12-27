// Lista de materiais do laudo: a tela em que ela é conferida, completada e enviada. Regras em listamateriais.js; o PDF em pdfmateriais.js.
import * as cfg from './config.js';
import * as L from './listamateriais.js';
import { MATERIAIS } from './terapias.js';
import { esc, campo, ligarCampos, janela, telaArquivo } from './campos.js';
import { escolher } from './tecnico.js';
import { mudaEmpresa } from './acesso.js';

let aberto = '';   // o material aberto continua aberto quando a tela é refeita
export const INFO_MAT = {
  materiais: ['Lista de materiais', 'Reúne os materiais dos tratamentos deste laudo, para o cliente pedir preços e conferir a entrega. É opcional.\n- Os materiais vêm pelo tipo técnico, sem marca, como no laudo.\n- A quantidade pode ficar em branco: quem vai executar confirma depois de medir.\n- O nome do cliente não sai na lista, porque ela costuma ir para lojas e prestadores.'],
  prodRef: ['Produto de referência', 'Marca e modelo que vocês conhecem e aprovam. É opcional.\nSai na lista como referência: o cliente pode comprar outro que atenda ao que foi especificado. O laudo continua sem marcas.\nO que for escrito aqui fica guardado nos dados da empresa e aparece como sugestão nas próximas listas.'],
};
// cartão do painel e botão de "Outros arquivos": só quando os tratamentos têm materiais
export const cartaoLista = v => (L.temLista(v) ? `<a class="cartao fino" href="#/v/${v.id}/materiais"><b>Lista de materiais</b><span>${L.fraseLista(v)}</span></a>` : '');
export const botaoLista = v => (L.temLista(v) ? `<a class="btn sec" href="#/v/${v.id}/materiais">Lista de materiais (PDF)</a>` : '');

const resumo = x => [x.em.map(y => y.cod).join(', '), x.q || (x.proj ? 'depende de projeto' : ''), x.p].filter(Boolean).map(esc).join('\u00A0· ') || 'acrescentado por você';
export function telaMateriais(C, volta = '') {
  const v = C.v(), E = cfg.ler(), l = L.materiais(v), on = l.filter(x => !x.fora), fora = l.filter(x => x.fora), re = () => { const y = scrollY; telaMateriais(C, volta); scrollTo(0, y); }, r = `#/v/${v.id}${volta && `/${volta}`}`;
  const um = x => { const prod = L.produtosDe(E, x).filter(y => y !== x.p); return `<details class="mais" data-mt="${esc(x.id)}" ${aberto === x.id ? 'open' : ''}><summary>${esc(x.t)} <small>${resumo(x)}</small></summary><div class="form">
      ${x.f || x.e || x.em.length ? `<p class="mini">${[x.f && `<b>Para que serve:</b> ${esc(x.f)}.`, x.e && `<b>O que especificar:</b> ${esc(x.e)}${x.n ? ` (${esc(x.n)})` : ''}.`, x.em.length && `<b>Usado em:</b> ${x.em.map(y => `${esc(y.t.t)} (${y.cod})`).join('; ')}.`].filter(Boolean).join('<br>')}</p>` : ''}${x.proj ? '<div class="aviso neutro">Depende de projeto: só compre depois que ele definir o material e a quantidade.</div>' : ''}
      ${campo(x, 'q', 'Quantidade (opcional)', 'placeholder="ex.: 3 tubos de 400 g"')}${campo(x, 'p', `Produto de referência (opcional) ${C.btnI('prodRef')}`, 'placeholder="ex.: marca e modelo"')}
      ${prod.length ? `<div class="chips" role="group" aria-label="Produtos já usados">${prod.map(y => `<button type="button" class="chip" data-mp="${esc(y)}">${esc(y)}</button>`).join('')}</div>` : ''}
      ${campo(x, 'o', 'Observação (opcional)', 'placeholder="ex.: na cor da fachada"')}
      <button type="button" class="btn link" data-mx>Tirar da lista</button>${L.produtosDe(E, x).length && mudaEmpresa('produtos') ? '<button type="button" class="btn link" data-me>Esquecer os produtos sugeridos</button>' : ''}</div></details>`; };
  C.app.innerHTML = `${C.topo('Lista de materiais', r)}
  <main class="pad form">
    <h2 class="topo0">Materiais dos tratamentos ${C.btnI('materiais')}</h2><p class="mini">Para o cliente pedir preços e conferir a entrega. Toque em um material para pôr a quantidade ou um produto de referência.</p>
    ${!v.emitidoEm || v.mudou ? '<div class="aviso neutro">A lista acompanha os tratamentos do laudo. Envie depois de fechar o laudo.</div>' : ''}
    <div class="partes">${on.map(um).join('') || '<p class="vazio">Nenhum material na lista.</p>'}</div>
    <div class="acoes"><button type="button" class="btn sec" id="mcat">+ Material do catálogo</button><button type="button" class="btn sec" id="moutro">+ Outro material</button></div>
    ${fora.length ? `<details class="cfg"><summary>Fora da lista (${fora.length})</summary><div class="cats">${fora.map(x => `<div class="cat-l"><span class="cat-n"><b>${esc(x.t)}</b><small>${esc(x.em.map(y => y.cod).join(', '))}</small></span><button type="button" class="btn sec mini-btn" data-mv="${esc(x.id)}">Pôr de volta</button></div>`).join('')}</div></details>` : ''}
    <div class="acoes"><button type="button" class="btn prim grande" id="menv" ${on.length ? '' : 'disabled'}>Compartilhar a lista em PDF</button><button type="button" class="btn sec" id="mver" ${on.length ? '' : 'disabled'}>Ver o PDF</button></div>
    <a class="btn sec grande" href="${r}">Concluir ›</a>
  </main>`;
  const q = s => C.app.querySelector(s), de = id => L.materiais(v).find(x => x.id === id), lembra = (x, nome) => { if (mudaEmpresa('produtos') && L.lembrarProduto(E, x, nome)) cfg.salvar(E); };
  C.app.querySelectorAll('[data-mt]').forEach(d => {
    const id = d.dataset.mt, x = { ...de(id) }, sub = () => { d.querySelector('summary small').innerHTML = resumo(de(id)); };
    d.ontoggle = () => { if (d.open) { aberto = id; C.app.querySelectorAll('[data-mt][open]').forEach(o => { if (o !== d) o.open = false; }); } else if (aberto === id) aberto = ''; };
    ligarCampos(d, x, k => { L.anotar(v, id, k, x[k]); C.salvar(); sub(); }, k => { if (k === 'p') lembra(x, x.p); });
    d.querySelectorAll('[data-mp]').forEach(b => { b.onclick = () => { L.anotar(v, id, 'p', b.dataset.mp); lembra(x, b.dataset.mp); C.salvar(); re(); }; });
    d.querySelector('[data-mx]').onclick = () => { L.tirar(v, id); C.salvar(); aberto = ''; C.toast(x.em.length ? `"${x.t}" saiu da lista. Para voltar, veja "Fora da lista".` : `"${x.t}" saiu da lista.`, 4000); re(); };
    const me = d.querySelector('[data-me]'); if (me) me.onclick = () => { L.esquecerProdutos(E, x); cfg.salvar(E); C.toast('Sugestões apagadas para este material.'); re(); };
  });
  C.app.querySelectorAll('[data-mv]').forEach(b => { b.onclick = () => { L.devolver(v, b.dataset.mv); C.salvar(); re(); }; });
  q('#mcat').onclick = () => escolher({ titulo: 'Material do catálogo', lista: Object.entries(MATERIAIS).map(([id, m]) => ({ id, t: m[0], d: m[1] })).sort((a, b) => a.t.localeCompare(b.t, 'pt-BR')), ja: on.map(x => x.id), f: id => { L.doCatalogo(v, id); aberto = id; C.salvar(); re(); q(`[data-mt="${id}"]`)?.scrollIntoView({ block: 'center' }); } });
  q('#moutro').onclick = () => { const o = {}, m = janela(C, 'Outro material', `${campo(o, 't', 'Material', 'placeholder="ex.: fita de vedação"')}${campo(o, 'f', 'Para que serve (opcional)', 'placeholder="ex.: vedar a emenda da calha"')}${campo(o, 'e', 'O que especificar (opcional)', 'placeholder="ex.: autoadesiva, largura de 10 cm"')}`, () => { if (!String(o.t || '').trim()) { C.toast('Escreva o nome do material.'); return false; } aberto = L.acrescentar(v, o); C.salvar(); re(); }, { t: 'Acrescentar' }); ligarCampos(m, o, () => {}); m.querySelector('[data-f="t"]').focus(); };
  const pdf = async (b, f) => {
    const t = b.textContent; b.disabled = true; b.textContent = 'Montando a lista…';
    try { const { gerarMateriais } = await import('./pdfmateriais.js'); await f(await gerarMateriais(v), `${C.nomeBase()} - lista de materiais.pdf`); } catch (e) { console.error(e); C.toast(`Não foi possível montar a lista: ${e.message}`, 5000); } finally { if (b.isConnected) { b.disabled = false; b.textContent = t; } }
  };
  q('#menv').onclick = e => pdf(e.currentTarget, (b, nome) => C.entregar(b, nome, true)); q('#mver').onclick = e => pdf(e.currentTarget, async (b, nome) => { telaArquivo(C, b, nome); });
}
