// Fotos: mudar a ordem, passar para outra parte do laudo, dizer de quem são, juntar a normal com a térmica e excluir com "Desfazer".
import { nomeAmb, idsFoto, palavra } from './laudo.js';
import { ehPar, titCap } from './parecer.js';
import { ncsOrdenadas, codEnsaio, nomeEnsaio, plural } from './analise.js';
import { fotosGerais, listaGerais } from './fotosgerais.js';
import { verificando } from './revisao.js';
import { listasEntrega } from './locacao.js';
import { ehSaida } from './roteiro-locacao.js';
import { escolher } from './tecnico.js';
import { sairam, voltaram, TEMPO } from './desfazer.js';
import { noTrabalho, juntarPares } from './guarda.js';
import { acharPares, separar, naOrdem } from './parfoto.js';
import { janelaOrigem } from './teladadosfoto.js';

// Tira as fotos da lista, com "Desfazer" no aviso. pega(v): a lista dentro do trabalho; ids: códigos das fotos; nome: "foto" ou "página"
export function excluirFotos(C, pega, ids, refazer, nome = 'foto') {
  const v = C.v(), id0 = v.id, l = pega(v), fora = l.flatMap((f, i) => (ids.includes(f.id) ? [[f, i]] : [])); if (!fora.length) return;
  [...fora].reverse().forEach(([, i]) => l.splice(i, 1)); const k = sairam(id0, fora.flatMap(([f]) => idsFoto(f)));
  C.salvar(); refazer();
  C.toast(`${nome[0].toUpperCase()}${nome.slice(1)}${fora.length > 1 ? `s excluídas: ${fora.length}` : ' excluída'}.`, TEMPO, { t: 'Desfazer', f: async () => { if (await noTrabalho(id0, w => repor(pega(w), fora))) voltaram(k); C.rota(); } });
}
function repor(l, fotos) { if (!l) return false; fotos.forEach(([f, i]) => { if (!l.some(x => x.id === f.id)) l.splice(Math.min(i, l.length), 0, f); }); return true; }

// Todas as listas de fotos do laudo. k: código no endereço da tela; pega(v): a lista dentro do trabalho; volta: a tela dela; n: quantas tem
// quando: na revistoria, "antes" (fotos do laudo anterior) ou "agora"; vazio vale para os dois. A foto só passa para uma lista do mesmo momento
export function listasDeFotos(v) {
  const rev = verificando(v), S = ehSaida(v), b = `#/v/${v.id}`, amb = id => v.ambientes.find(a => a.id === id), localAmb = id => { const a = amb(id); return a ? nomeAmb(v, a) : ''; };
  const fichas = ncsOrdenadas(v).flatMap(({ n, num }) => {
    const velha = rev && !n.novaRev, local = id => (ehPar(v) ? n.local || '' : localAmb(id)), x = { t: `${num} · ${n.titulo || 'sem título'}`, amb: n.ambId, volta: `${b}/nc/${n.id}` }, acha = w => w.ncs.find(y => y.id === n.id);
    return [{ ...x, k: `nc-${n.id}`, s: `${local(n.ambId)}${velha ? `, fotos da ${S ? 'entrada' : 'vistoria anterior'}` : ''}`, n: n.fotos.length, quando: velha ? 'antes' : 'agora', pega: w => acha(w)?.fotos },
      ...(velha ? [{ ...x, k: `rev-${n.id}`, s: `${local(n.ambId)}, fotos de agora`, n: n.rev?.fotos?.length || 0, quando: 'agora', pega: w => { const y = acha(w); if (!y) return null; y.rev ??= { s: '', obs: '', fotos: [] }; return (y.rev.fotos ??= []); } }] : [])];
  });
  return [...(ehPar(v) ? v.parecer.caps.filter(c => c.k === 'txt').map(c => ({ k: `cap-${c.id}`, t: `Capítulo · ${titCap(c)}`, s: '', n: c.fotos.length, volta: `${b}/cap/${c.id}`, pega: w => w.parecer?.caps.find(y => y.id === c.id)?.fotos })) : []), ...fichas,
    ...v.ambientes.filter(a => a.tipo !== 'G' && a.tipo !== 'P').map(a => ({ k: `ger-${a.id}`, t: `Fotos gerais · ${nomeAmb(v, a)}`, s: S ? 'Fotos de agora' : '', ...(S ? { quando: 'agora' } : {}), amb: a.id, n: fotosGerais(a).length, volta: `${b}/a/${a.id}/gerais`, pega: w => { const y = w.ambientes.find(z => z.id === a.id); return y && listaGerais(y); } })),
    ...listasEntrega(v).map(x => ({ k: x.k, t: x.t, s: x.antes ? 'Fotos da entrada' : '', quando: x.antes ? 'antes' : 'agora', n: x.pega(v)?.length || 0, volta: `${b}/entrega/${x.alvo}`, pega: x.pega })),
    ...(v.invest?.ens || []).map((e, i) => ({ k: `ens-${e.id}`, t: `${codEnsaio(i)} · ${nomeEnsaio(e)}`, s: 'Ensaio ou medição', amb: e.ambId, n: e.fotos.length, volta: `${b}/ensaios/${e.id}`, pega: w => w.invest?.ens.find(y => y.id === e.id)?.fotos })),
    ...(v.opcionais.fotosImovel || v.fotosImovel.length ? [{ k: 'imovel', t: v.cautelar?.objeto === 'viario' ? 'Fotos gerais da via' : v.inspecao ? 'Fotos gerais da edificação' : ehPar(v) ? 'Fotos gerais do local' : 'Fotos gerais do imóvel', s: 'Fachada, acesso e vistas', n: v.fotosImovel.length, volta: `${b}/fotos`, pega: w => w.fotosImovel }] : []),
    ...(v.tipoLaudo === 'cautelar' ? [{ k: 'obra', t: 'Fotos da obra vizinha', s: '', n: v.fotosObra?.length || 0, volta: `${b}/fotosobra`, pega: w => (w.fotosObra ??= []) }] : []),
    { k: 'art', t: 'Páginas da ART', s: '', n: v.artFotos.length, volta: `${b}/art`, pega: w => w.artFotos, so: true }];   // so: não troca fotos com as outras
}
// pares de foto normal e térmica que o app reconheceu na lista e a pessoa ainda não juntou
const daLista = k => w => listasDeFotos(w).find(x => x.k === k)?.pega(w), avisoPares = (k, l) => { const n = acharPares(l).length; return n ? `<p class="par-av"><span>${n > 1 ? `Há ${n} pares` : 'Há um par'} de foto normal e térmica.</span><button type="button" class="btn link" data-pares="${k}">${n > 1 ? 'Juntar os pares' : 'Juntar'}</button></p>` : ''; };
export const ligarPares = (C, refaz) => C.app.querySelectorAll('[data-pares]').forEach(b => { b.onclick = () => juntarPares(daLista(b.dataset.pares), refaz); });
export const botaoArrumar = (C, k, n, min = 1) => (n >= min ? `${k === 'art' || n < 2 ? '' : avisoPares(C.esc(k), daLista(k)(C.v()))}<a class="btn link arr-l" href="#/v/${C.v().id}/arrumar/${C.esc(k)}">${k === 'art' ? 'Mudar a ordem das páginas' : `Arrumar as fotos: ordem ou outr${ehPar(C.v()) ? 'o lugar' : 'a ficha'}`}</a>` : '');

let aberta = '', sel = new Set();   // sel: fotos escolhidas na tela aberta
export function telaArrumar(C, k) {
  const v = C.v(), aqui = listasDeFotos(v).find(x => x.k === k), l = aqui?.pega(v), { app, $, esc } = C; if (!l) { location.hash = `#/v/${v.id}`; return; }
  const chave = `${v.id}/${k}`, nome = aqui.so ? 'página' : 'foto'; if (aberta !== chave) { aberta = chave; sel = new Set(); } sel = new Set(l.map(f => f.id).filter(id => sel.has(id)));
  app.innerHTML = `${C.topo(aqui.so ? 'Ordem das páginas' : 'Arrumar as fotos', aqui.volta)}<main class="pad form arr">
    <p class="mini"><b class="t">${esc(aqui.t)}</b>${aqui.s ? `<br>${esc(aqui.s)}` : ''}</p>
    <p class="mini">${l.length ? `Toque nas ${nome}s para escolher. ${aqui.so ? 'Depois, mude a ordem.' : `Depois, mude a ordem, passe para outra parte do ${palavra(v)}, diga de quem são ou exclua.`}` : `Não há mais ${nome}s aqui.`}</p>${aqui.so ? '' : avisoPares(esc(k), l)}
    <div class="arr-g">${l.map((f, i) => `<button type="button" class="arr-f" data-af="${esc(f.id)}">${f.term ? `<span class="arr-p">${[f, f.term].map(x => `<img data-foto="${esc(x.vis || x.enqId || x.id)}" alt="">`).join('')}</span>` : `<img data-foto="${esc(f.vis || f.enqId || f.id)}" alt="">`}<b></b><small>${esc(f.leg || (f.term ? 'Normal e térmica' : ''))}</small></button>`).join('')}</div>
    <a class="btn prim grande" href="${aqui.volta}">Concluir ›</a>
    <div class="arr-b" hidden><div class="arr-n"><span role="status"></span><button type="button" class="btn link" id="atudo">Escolher todas</button><button type="button" class="btn link" id="alimpa">Limpar</button></div>
      <div class="arr-bts"><button type="button" class="btn sec" id="aant">‹ Antes</button><button type="button" class="btn sec" id="adep">Depois ›</button>${aqui.so ? '' : '<button type="button" class="btn sec" id="apas">Passar para…</button>'}<button type="button" class="btn sec perigo" id="aexc">Excluir</button></div>${aqui.so ? '' : '<div class="arr-bts arr-b2"><button type="button" class="btn sec" id="aori">De quem é</button><button type="button" class="btn sec" id="apar">Juntar normal e térmica</button></div>'}</div></main>`;
  const g = $('.arr-g'), bts = new Map([...app.querySelectorAll('[data-af]')].map(b => [b.dataset.af, b]));
  app.querySelectorAll('[data-foto]').forEach(im => C.urlFoto(im.dataset.foto).then(u => { im.src = u; }));
  const pintar = () => {
    l.forEach((f, i) => { const b = bts.get(f.id), on = sel.has(f.id); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', `${nome} ${i + 1}${f.leg ? `, ${f.leg}` : ''}`); b.querySelector('b').textContent = i + 1; });
    const n = sel.size, ix = l.map((f, i) => (sel.has(f.id) ? i : -1)).filter(i => i >= 0);
    $('.arr-b').hidden = !n; $('.arr-n span').textContent = plural(n, 'escolhida', 'escolhidas'); $('#atudo').hidden = n === l.length;
    if ($('#apar')) { const e = l.filter(f => sel.has(f.id)), ps = e.filter(f => f.term).length, sep = ps > 0 && ps === n; $('#apar').textContent = sep ? (n > 1 ? 'Separar os pares' : 'Separar o par') : 'Juntar normal e térmica'; $('#apar').disabled = !(sep || (n === 2 && !ps)); $('#aori').textContent = n > 1 ? 'De quem são' : 'De quem é'; }
    $('#aant').disabled = ix.every((i, j) => i === j); $('#adep').disabled = ix.every((i, j) => i === l.length - ix.length + j);
  };
  bts.forEach((b, id) => { b.onclick = () => { if (!sel.delete(id)) sel.add(id); pintar(); }; });
  // cada foto escolhida anda uma casa; as que já estão encostadas na ponta ficam
  const andar = d => {
    const ix = l.map((_, i) => i); if (d > 0) ix.reverse();
    ix.forEach(i => { const j = i + d; if (l[j] && sel.has(l[i].id) && !sel.has(l[j].id)) [l[i], l[j]] = [l[j], l[i]]; });
    g.append(...l.map(f => bts.get(f.id))); C.salvar(); pintar(); bts.get(l.find(f => sel.has(f.id)).id).scrollIntoView({ block: 'nearest' });
  };
  $('#aant').onclick = () => andar(-1); $('#adep').onclick = () => andar(1);
  $('#atudo').onclick = () => { l.forEach(f => sel.add(f.id)); pintar(); }; $('#alimpa').onclick = () => { sel.clear(); pintar(); };
  const refazer = () => telaArrumar(C, k); ligarPares(C, refazer);
  if ($('#aori')) $('#aori').onclick = () => janelaOrigem(C, l.filter(f => sel.has(f.id)), () => { sel.clear(); refazer(); C.toast('Origem guardada. Ela sai na legenda.'); });
  // duas fotos escolhidas viram um par; pares escolhidos voltam a ser fotos separadas
  if ($('#apar')) $('#apar').onclick = () => {
    const e = l.filter(f => sel.has(f.id)); if (e.every(f => f.term)) { e.forEach(f => separar(l, f.id)); sel.clear(); C.salvar(); refazer(); return C.toast(e.length > 1 ? 'Pares separados.' : 'Par separado.'); }
    sel.clear(); juntarPares(aqui.pega, refazer, [naOrdem(...e)]);
  };
  $('#aexc').onclick = () => { const n = sel.size; C.confirmar(n > 1 ? `Excluir ${n} ${nome}s?` : `Excluir esta ${nome}?`, 'Excluir', () => excluirFotos(C, aqui.pega, [...sel], refazer, nome)); };
  if ($('#apas')) $('#apas').onclick = () => {
    const op = listasDeFotos(v).filter(x => x.k !== k && !x.so && (!x.quando || !aqui.quando || x.quando === aqui.quando)), perto = x => (aqui.amb && x.amb === aqui.amb ? 0 : 1);
    escolher({ titulo: `Passar ${plural(sel.size, 'foto', 'fotos')} para onde?`, lista: op.map((x, i) => [x, i]).sort((a, b) => perto(a[0]) - perto(b[0]) || a[1] - b[1]).map(([x]) => ({ id: x.k, t: x.t, d: [x.s, x.n ? plural(x.n, 'foto', 'fotos') : 'sem fotos'].filter(Boolean).join(' · ') })), f: p => passar(C, aqui, op.find(x => x.k === p), refazer) });
  };
  pintar();
}
// a foto vai com a legenda, as marcas, o enquadramento, o dia e o local
function passar(C, de, para, refazer) {
  const v = C.v(), id0 = v.id, l = de.pega(v), d = para.pega(v), vao = l.flatMap((f, i) => (sel.has(f.id) ? [[f, i]] : [])); if (!d || !vao.length) return;
  [...vao].reverse().forEach(([, i]) => l.splice(i, 1)); d.push(...vao.map(x => x[0])); C.salvar(); sel.clear();
  if (l.length) refazer(); else location.hash = de.volta;
  C.toast(`${vao.length > 1 ? `${vao.length} fotos passaram` : 'A foto passou'} para ${para.t}.`, TEMPO, { t: 'Desfazer', f: async () => {
    await noTrabalho(id0, w => { const a = de.pega(w), b = para.pega(w); if (!a) return false; vao.forEach(([f]) => { const i = b ? b.findIndex(x => x.id === f.id) : -1; if (i >= 0) b.splice(i, 1); }); return repor(a, vao); }); C.rota();
  } });
}
