// Janela "Dados da foto": quem tirou e quando, e o par de foto normal e térmica.
import { campo, chips, esc, ligarCampos, janela } from './campos.js';
import { ORIGENS, textoOrigem, porOrigem, origemComum } from './origemfoto.js';
import { juntar, separar, trocarLados, naOrdem } from './parfoto.js';
import { diaFoto } from './fotodados.js';
import { ehPar } from './parecer.js';

const caixaOrigem = (C, x, fotos) => {
  const l = ORIGENS.filter(([k]) => k !== 'aut' || ehPar(C.v()) || x.forn === 'aut'), g = fotos.length === 1 && diaFoto(fotos[0]);
  return `${chips(x, 'forn', 'Quem tirou', l, true)}${!x.forn ? '' : `${x.forn === 'out' ? campo(x, 'fornQ', 'De quem veio', 'placeholder="ex.: a construtora, o zelador"') : x.forn === 'aut' ? campo(x, 'fornQ', 'Onde está nos autos', 'placeholder="ex.: fls. 35"') : ''}
    <label class="fld"><span>Dia em que foi tirada</span><input type="date" data-f="fornEm" value="${esc(x.fornEm)}"></label>${g ? '' : '<p class="mini">Se não souber o dia, deixe em branco.</p>'}<p class="mini">Na legenda: <b class="t" data-leg-o></b>.</p>`}`;
};
function ligarOrigem(C, cx, x, fotos) {
  const des = () => { cx.innerHTML = caixaOrigem(C, x, fotos); const diz = () => { const b = cx.querySelector('[data-leg-o]'); if (b) b.textContent = textoOrigem(x); }; diz(); ligarCampos(cx, x, diz, k => { if (k === 'forn') des(); }); }; des();
}
// várias fotos de uma vez, na tela "Arrumar as fotos"
export function janelaOrigem(C, fotos, fim) {
  const x = origemComum(fotos), m = janela(C, fotos.length > 1 ? `De quem são estas ${fotos.length} fotos?` : 'De quem é esta foto?', '<div class="form" data-ori></div>', () => { porOrigem(fotos, x); C.salvar(); fim(); });
  ligarOrigem(C, m.querySelector('[data-ori]'), x, fotos);
}

const mostrar = (C, m) => m.querySelectorAll('[data-foto]').forEach(i => C.urlFoto(i.dataset.foto).then(u => { i.src = u; })), figura = f => `<img data-foto="${esc(f.vis || f.enqId || f.id)}" alt="">`;
// a janela do cartão. lista: a lista de fotos da tela; i: qual delas; depois(): redesenha a tela
export function janelaDados(C, lista, i, depois) {
  const f = lista[i]; if (!f) return; const x = origemComum([f]), soltas = lista.filter(g => g !== f && !g.term), pronto = t => { m.remove(); C.salvar(); depois(); if (t) C.toast(t); };
  const m = janela(C, f.term ? 'Dados do par de fotos' : 'Dados da foto', `<div class="form" data-ori></div>${f.term ? `<div class="fld"><span>Foto normal e térmica</span><div class="df-p"><figure>${figura(f)}<figcaption>Normal</figcaption></figure><figure>${figura(f.term)}<figcaption>Térmica</figcaption></figure></div><div class="linha2 bts"><button type="button" class="btn sec" data-lados>Trocar os lados</button><button type="button" class="btn sec" data-separa>Separar as duas</button></div></div>`
    : soltas.length ? '<div class="fld"><span>Foto normal e térmica</span><button type="button" class="btn sec" data-junta>Juntar com outra do mesmo ponto</button><p class="mini">As duas saem lado a lado, com um número e uma legenda.</p></div>' : ''}`, () => { porOrigem([f], x); C.salvar(); depois(); });
  ligarOrigem(C, m.querySelector('[data-ori]'), x, [f]); mostrar(C, m); const q = s => m.querySelector(s);
  if (q('[data-lados]')) q('[data-lados]').onclick = () => { trocarLados(f); pronto('Lados trocados.'); };
  if (q('[data-separa]')) q('[data-separa]').onclick = () => { separar(lista, f.id); pronto('As duas fotos voltaram a ser separadas.'); };
  if (q('[data-junta]')) q('[data-junta]').onclick = () => {
    m.remove(); const e = C.modal(`<h2>Qual é a outra foto do mesmo ponto?</h2><div class="arr-g">${soltas.map(g => `<button type="button" class="arr-f" data-g="${esc(g.id)}" aria-label="Foto ${lista.indexOf(g) + 1}${g.leg ? `, ${esc(g.leg)}` : ''}">${figura(g)}<b>${lista.indexOf(g) + 1}</b><small>${esc(g.leg || '')}</small></button>`).join('')}</div>`, [{ t: 'Cancelar', f: () => {} }]); mostrar(C, e);
    e.querySelectorAll('[data-g]').forEach(b => { b.onclick = () => { e.remove(); juntar(lista, ...naOrdem(f, soltas.find(g => g.id === b.dataset.g))); C.salvar(); depois(); C.toast('Par junto. Se a térmica ficou do lado errado, abra os dados do par e troque os lados.', 6000); }; });
  };
}
