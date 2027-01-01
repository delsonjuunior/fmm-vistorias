// Investimentos na empresa: o que se compra e fica (equipamentos, EPIs, ferramentas, marketing, brindes, programas e cursos).
// São lançamentos comuns de despesa, então aparecem também no Financeiro e no caixa. As mensalidades ficam em Contas fixas e não contam aqui.
import * as G from './gestao.js';
import { esc, campo, chips, dinheiro, escolha, ligarCampos, janela } from './campos.js';
import { lerGestao, linhaLanc, ligarLancs, rs, olho, ligarOlho } from './telagestao.js';

const O_QUE = { 'Equipamentos': 'trena a laser, câmera térmica, medidor de umidade', 'Ferramentas': 'martelo, escada, lanterna', 'EPIs e uniformes': 'capacete, botina, óculos, colete', 'Marketing': 'adesivos, cartões, placas, impressos', 'Brindes para clientes': 'canetas, trenas, canecas', 'Programas e assinaturas': 'licença comprada de uma vez', 'Cursos e normas': 'curso, livro, norma técnica' };
let ano = '', cat = '';
export const investimentos = D => D.lancamentos.filter(l => l.tipo === 'desp' && !l.fixa && G.INVESTIMENTOS.includes(l.cat));
function janelaInvest(C, c, re) {
  const x = { cat: c || 'EPIs e uniformes', desc: '', valor: 0, pago: G.hojeISO(), forma: '' };
  const m = janela(C, 'Novo investimento', '', async () => {
    if (!x.desc.trim()) { C.toast('Escreva o que foi comprado.'); return false; } if (!(x.valor > 0)) { C.toast('Informe o valor.'); return false; } if (!x.pago) { C.toast('Informe a data da compra.'); return false; }
    await G.gravarLanc(G.lancNovo({ tipo: 'desp', cat: x.cat, desc: x.desc.trim(), valor: x.valor, venc: x.pago, pago: x.pago, forma: x.forma })); C.toast('Investimento guardado.'); re(); });
  const des = () => { const f = m.querySelector('.form'); f.innerHTML = `${chips(x, 'cat', 'Categoria', G.INVESTIMENTOS.map(k => [k, k]), true)}
    ${x.cat === 'Equipamentos' ? '<p class="mini">Se ele passa por calibração ou vai nos laudos, cadastre em <a class="t" href="#/empresa/equipamentos">Equipamentos</a>: a compra entra aqui sozinha.</p>' : ''}
    ${campo(x, 'desc', 'O que foi comprado', `placeholder="ex.: ${esc(O_QUE[x.cat])}" autocomplete="off"`)}<div class="linha2">${dinheiro(x, 'valor', 'Valor')}${campo(x, 'pago', 'Data da compra', '', 'date')}</div>${escolha(x, 'forma', 'Pagamento (opcional)', [['', 'Não informar'], ...G.formas('', 'desp').map(k => [k, k])])}`; ligarCampos(f, x, () => {}, k => { if (k === 'cat') des(); }); }; des();
}
export async function telaInvestimentos(C) {
  const D = await lerGestao(C); if (!location.hash.startsWith('#/gestao/investimentos')) return;
  const todos = investimentos(D), dia = l => l.pago || (l.semData ? '' : l.venc) || '', re = () => telaInvestimentos(C);
  const anos = [...new Set(todos.map(l => dia(l).slice(0, 4)).filter(Boolean))].sort().reverse(); if (ano && !anos.includes(ano)) ano = '';
  const doAno = todos.filter(x => !ano || dia(x).startsWith(ano)).sort((a, b) => dia(b).localeCompare(dia(a))), l = doAno.filter(x => !cat || x.cat === cat), falta = G.soma(l.filter(x => !x.pago)), da = c => doAno.filter(x => x.cat === c);
  C.app.innerHTML = `${C.topo('Investimentos', '#/gestao/financeiro')}<main class="pad gest">
    <p class="res inv-tot"><span>${cat ? esc(cat) : 'Total investido'}${ano ? ` em ${ano}` : ''}</span><b>${rs(G.soma(l))}</b>${falta > 0 ? `<small>${rs(falta)} ainda a pagar</small>` : ''}${olho()}</p>
    <button class="btn prim larga" id="inovo">+ ${cat ? esc(cat) : 'Investimento'}</button>
    ${anos.length > 1 ? `<div class="chips filtros">${[['', 'Tudo'], ...anos.map(a => [a, a])].map(([k, t]) => `<button class="chip ${ano === k ? 'on' : ''}" aria-pressed="${ano === k}" data-ano="${k}">${t}</button>`).join('')}</div>` : ''}
    <div class="inv-g">${G.INVESTIMENTOS.map(c => { const k = da(c); return `<button type="button" data-cat="${esc(c)}" aria-pressed="${cat === c}" class="${cat === c ? 'on' : ''}"><b>${esc(c)}</b><em>${k.length ? rs(G.soma(k)) : ''}</em><small>${k.length ? `${k.length} ${k.length === 1 ? 'compra' : 'compras'}` : esc(O_QUE[c])}</small></button>`; }).join('')}</div>
    <h2>${cat ? esc(cat) : 'Compras'}${cat ? ' <button type="button" class="btn link org" data-cat="">Ver todas</button>' : ''}</h2>
    <div class="lans">${l.map(x => linhaLanc(x)).join('') || `<p class="vazio">${cat ? 'Nada registrado nesta categoria.' : 'Nenhum investimento registrado.'}</p>`}</div>
    <p class="mini">O equipamento cadastrado com valor de compra em <a class="t" href="#/empresa/equipamentos">Equipamentos</a> entra aqui sozinho. As mensalidades ficam em <a class="t" href="#/gestao/financeiro/fixas">Contas fixas</a>.</p></main>`;
  C.app.querySelectorAll('[data-ano]').forEach(b => { b.onclick = () => { ano = b.dataset.ano; re(); }; });
  C.app.querySelectorAll('[data-cat]').forEach(b => { b.onclick = () => { cat = b.dataset.cat === cat ? '' : b.dataset.cat; re(); }; });
  C.$('#inovo').onclick = () => janelaInvest(C, cat, re);
  ligarLancs(re); ligarOlho(re);
}
