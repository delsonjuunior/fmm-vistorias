// Investimentos na empresa: as despesas que ficam (equipamentos, EPIs, ferramentas, marketing, brindes, programas e cursos).
// São lançamentos comuns de despesa, então aparecem também no Financeiro e no caixa.
import * as G from './gestao.js';
import { esc } from './campos.js';
import { lerGestao, janelaLanc, linhaLanc, ligarLancs, rs, olho, ligarOlho } from './telagestao.js';

let ano = '';
export async function telaInvestimentos(C) {
  const D = await lerGestao(C); if (!location.hash.startsWith('#/gestao/investimentos')) return;
  const todos = D.lancamentos.filter(l => l.tipo === 'desp' && G.INVESTIMENTOS.includes(l.cat)), dia = l => l.pago || (l.semData ? '' : l.venc) || '';
  const anos = [...new Set(todos.map(l => dia(l).slice(0, 4)).filter(Boolean))].sort().reverse(); if (ano && !anos.includes(ano)) ano = '';
  const l = todos.filter(x => !ano || dia(x).startsWith(ano)).sort((a, b) => dia(b).localeCompare(dia(a)));
  const cats = G.INVESTIMENTOS.map(c => [c, G.soma(l.filter(x => x.cat === c))]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]), re = () => telaInvestimentos(C);
  C.app.innerHTML = `${C.topo('Investimentos', '#/gestao/financeiro')}<main class="pad gest">
    <p class="mini">O que a empresa comprou para trabalhar e se apresentar. O equipamento com valor de compra entra aqui sozinho. ${olho()}</p>
    ${anos.length > 1 ? `<div class="chips filtros">${[['', 'Tudo'], ...anos.map(a => [a, a])].map(([k, t]) => `<button class="chip ${ano === k ? 'on' : ''}" aria-pressed="${ano === k}" data-ano="${k}">${t}</button>`).join('')}</div>` : ''}
    <p class="res"><span>Total investido${ano ? ` em ${ano}` : ''} <b>${rs(G.soma(l))}</b></span></p>
    ${cats.length ? `<ul class="formas">${cats.map(([c, v]) => `<li><b>${esc(c)}</b><em>${rs(v)}</em><small>${l.filter(x => x.cat === c).length} ${l.filter(x => x.cat === c).length === 1 ? 'compra' : 'compras'}</small></li>`).join('')}</ul>` : ''}
    <div class="atalhos"><button class="btn prim" id="inovo">+ Investimento</button><a class="btn sec" href="#/empresa/equipamentos">Equipamentos</a></div>
    <div class="lans">${l.map(x => linhaLanc(x)).join('') || '<p class="vazio">Nenhum investimento registrado. Toque em "+ Investimento".</p>'}</div></main>`;
  C.app.querySelectorAll('[data-ano]').forEach(b => { b.onclick = () => { ano = b.dataset.ano; re(); }; });
  C.$('#inovo').onclick = () => janelaLanc(C, D, G.lancNovo({ tipo: 'desp', cat: 'Equipamentos', pago: G.hojeISO() }), re, true);
  ligarLancs(re); ligarOlho(re);
}
