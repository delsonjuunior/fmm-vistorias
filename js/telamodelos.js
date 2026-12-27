// Empresa › Modelos de ficha: rever, corrigir e apagar os textos guardados com "Guardar como modelo". Quem cria e quem usa é a ficha (app.js).
import * as cfg from './config.js';
import { acharItem, grupoDoItem } from './roteiro.js';
import { GRUPOS_CAUTELAR } from './roteiro-cautelar.js';
import { GRUPOS_INSPECAO } from './roteiro-inspecao.js';
import { GRUPOS_INVESTIGACAO } from './roteiro-investigacao.js';
import { simples } from './clientes.js';
import { esc, campo, area, chips, ligarCampos, janela } from './campos.js';
import { seMuda } from './acesso.js';

const cheio = s => !!String(s ?? '').trim();
const DE = [['Inspeção predial', GRUPOS_INSPECAO], ['Vistoria cautelar', GRUPOS_CAUTELAR], ['Investigação', GRUPOS_INVESTIGACAO]];
// de que laudo e de que item do checklist é o modelo
export function deOnde(m) { const it = acharItem(m.itemId), g = grupoDoItem(m.itemId); return it ? { tipo: DE.find(([, l]) => l.includes(g))?.[0] || 'Recebimento', grupo: it.grupo, item: it.o } : { tipo: 'Itens que você incluiu', grupo: '', item: 'item criado dentro de um laudo' }; }
const limpo = s => String(s || '').replace(/\{(\w+)\}/g, '($1)');

export function telaModelos(C) {
  const E = cfg.ler(), L = (E.modelos || []).map(m => ({ m, d: deOnde(m) })), tipos = [...new Set(L.map(x => x.d.tipo))], ordem = ['Recebimento', ...DE.map(x => x[0])], pos = t => (ordem.indexOf(t) + 1) || 99, re = () => { const y = scrollY; telaModelos(C); scrollTo(0, y); };
  const cartao = ({ m, d }) => `<button type="button" class="cartao emp-l mod-l" data-m="${esc(m.id)}" data-tx="${esc(simples([m.titulo, m.descricao, m.requisito, d.tipo, d.grupo, d.item].join(' ')))}"><span><b>${esc(m.titulo)}</b><span>${esc(limpo(m.descricao) || m.requisito || 'descrição automática')}</span><small>${esc([d.grupo, d.item].filter(Boolean).join(' · '))}</small></span><i aria-hidden="true">›</i></button>`;
  C.app.innerHTML = `${C.topo('Modelos de ficha', '#/empresa')}<main class="pad form">
    <p class="mini">São os textos que você guardou para usar de novo. Cada um aparece nas fichas do mesmo item do checklist, no botão "Usar um dos meus modelos". Mudar aqui não altera laudo já feito.</p>
    ${L.length > 6 ? '<input class="txt-in" id="busca" type="search" placeholder="Título, texto ou item" aria-label="Procurar modelo por título, texto ou item do checklist">' : ''}
    ${tipos.sort((a, b) => pos(a) - pos(b)).map(t => { const l = L.filter(x => x.d.tipo === t).sort((a, b) => a.m.titulo.localeCompare(b.m.titulo, 'pt-BR')); return `<section data-gp><h2>${t} <small>${l.length}</small></h2><div class="lista grade">${l.map(cartao).join('')}</div></section>`; }).join('') || '<p class="vazio">Nenhum modelo ainda. Quando uma ficha ficar com o texto do jeito que você gosta, toque em "Guardar como modelo", no fim dela.</p>'}
    <p class="vazio" id="nada" hidden>Nenhum modelo encontrado.</p></main>`;
  if (C.$('#busca')) C.$('#busca').oninput = e => {
    const ps = simples(e.target.value).split(' ').filter(Boolean); let n = 0;
    C.app.querySelectorAll('[data-gp]').forEach(g => { let k = 0; g.querySelectorAll('[data-m]').forEach(b => { const ok = ps.every(p => b.dataset.tx.includes(p)); b.hidden = !ok; k += ok; }); g.hidden = !k; n += k; }); C.$('#nada').hidden = !!n;
  };
  C.app.querySelectorAll('[data-m]').forEach(b => { b.onclick = seMuda(C, 'modelos', () => editar(C, E, E.modelos.find(m => m.id === b.dataset.m), re)); });
}
// aberto pela busca única
export const abrirModelo = (C, id, re) => { const E = cfg.ler(), m = (E.modelos || []).find(x => x.id === id); if (m) seMuda(C, 'modelos', editar)(C, E, m, re); };
function editar(C, E, m, re) {
  const d = deOnde(m), x = { ...m }, tec = !!m.tec, receb = !tec && m.anom === undefined;
  const f = janela(C, 'Modelo de ficha', `<p class="mini">${esc([d.tipo, d.grupo, d.item].filter(Boolean).join(' · '))}</p>${campo(x, 'titulo', 'Título')}
    ${area(x, 'descricao', 'Descrição', 'data-alto placeholder="Em branco, o app escreve a descrição sozinho."')}<p class="mini">{ambiente} e {local} viram o nome do ambiente e o local de cada ficha.</p>
    ${receb || cheio(m.requisito) ? area(x, 'requisito', 'Requisito de referência (norma ou memorial)') : ''}<div data-cxd></div>
    ${tec ? '<p class="mini">A análise vai junto: causas, origem, prioridade e tratamento. Para mudar essa parte, use o modelo em uma ficha, ajuste e guarde de novo com o mesmo título.</p>' : ''}`, () => {
    x.titulo = x.titulo.trim(); if (!x.titulo) { C.toast('O modelo precisa de um título.'); return false; }
    if (E.modelos.some(y => y !== m && y.itemId === m.itemId && y.titulo.trim().toLowerCase() === x.titulo.toLowerCase())) { C.toast('Já existe outro modelo deste item com este título.', 4000); return false; }
    if (x.titulo !== m.titulo) x.titManual = true; Object.assign(m, x); cfg.salvar(E); C.toast('Modelo salvo.'); re();
  }, { outro: { t: 'Excluir', f: () => { const i = E.modelos.indexOf(m); E.modelos.splice(i, 1); cfg.salvar(E); re(); C.toast('Modelo excluído. As fichas que já usaram o texto não mudam.', 7000, { t: 'Desfazer', f: () => { E.modelos.splice(i, 0, m); cfg.salvar(E); if (['#/empresa/modelos', '#/busca'].includes(location.hash)) re(); } }); } } });
  const cx = f.querySelector('[data-cxd]'), des = () => { cx.innerHTML = chips(x, 'destaque', 'Destaque', [['', 'Nenhum'], ['uso', 'USO'], ['seg', 'SEGURANÇA']]); cx.querySelectorAll('[data-fc]').forEach(b => { b.onclick = () => { x.destaque = b.dataset.v; des(); }; }); };
  ligarCampos(f.querySelector('.form'), x, () => {}); if (receb) des();
}
