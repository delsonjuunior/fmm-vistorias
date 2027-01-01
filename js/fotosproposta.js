// Aba Proposta: a foto do imóvel e os recursos técnicos, à vista logo depois do preço.
// A foto do imóvel é desta proposta. As fotos dos recursos são da empresa: incluídas uma vez, valem para todas as propostas.
import * as db from './db.js';
import * as cfg from './config.js';
import { recursosDe, meuRecurso, idsDoServico } from './recursos.js';
import { plural } from './analise.js';
import { daGestao } from './acesso.js';
import { guardarFoto, naTela } from './guarda.js';
import { esc, campo, ligarCampos } from './campos.js';

let editando = '';   // recurso com o texto aberto
// fotos do imóvel que já estão em vistorias deste serviço ou do mesmo imóvel
const daVistoria = (D, s) => [...new Set(D.vistorias.filter(v => v.servicoId === s.id || s.edId && v.edId === s.edId && v.clienteId === s.clienteId).flatMap(v => [...(v.fotosImovel || []), ...(v.fotosObra || [])].map(f => f.corteId || f.id)).filter(Boolean))].slice(0, 12);

export function blocoFotos(D, E, s, cheia) {
  const pr = s.prop || {};
  if (!cheia) return '<h2>Fotos e recursos técnicos</h2><div class="aviso acao"><span>A proposta resumida não leva a foto do imóvel nem os recursos técnicos.</span><button type="button" class="btn sec mini-btn" data-cheia>Usar a completa</button></div>';
  const todos = recursosDe(E), ids = idsDoServico(E, s), usa = todos.filter(r => ids.includes(r.id)), resto = todos.filter(r => !ids.includes(r.id) && (r.tem || r.fotos.length)), sem = usa.filter(r => !r.fotos.length).length, nenhuma = !todos.some(r => r.fotos.length), vis = pr.capa ? [] : daVistoria(D, s);
  return `<h2>Foto do imóvel</h2><div class="fi-cx" id="fimov">${pr.capa ? `<img data-capa alt="Foto do imóvel na proposta"><div class="linha2 bts"><label class="btn sec">Trocar<input type="file" accept="image/*" data-cft hidden></label><button type="button" class="btn sec" data-cfx>Tirar</button></div>${campo(pr, 'capaLeg', 'Legenda (opcional)')}`
    : `<label class="fi-vazio"><b>+ Foto do imóvel</b><small>Opcional. Aparece na capa, logo abaixo do título.</small><input type="file" accept="image/*" data-cft hidden></label>${vis.length ? `<p class="mini">Ou use uma foto da vistoria:</p><div class="fi-vis">${vis.map(id => `<button type="button" data-fvis="${esc(id)}" aria-label="Usar esta foto"><img data-rf="${esc(id)}" alt=""></button>`).join('')}</div>` : ''}`}</div>
    <h2>Recursos técnicos <small class="sub-n">${usa.length ? `${usa.length} na proposta${sem ? `, ${sem} sem foto` : ''}` : 'nenhum'}</small></h2>
    ${nenhuma ? `<div class="aviso"><b>Os recursos ainda estão sem fotos.</b><br>${daGestao() ? 'Traga o arquivo de modelo da empresa, com os textos e as fotos de cada recurso, ou inclua uma foto em cada um abaixo. Basta fazer uma vez.<div class="linha2 bts"><label class="btn sec">Trazer o modelo<input type="file" accept=".json,application/json" data-impm hidden></label></div>' : 'Peça a quem é da gestão para incluir as fotos em Preços, na aba Recursos.'}</div>` : ''}
    <div class="rc-g">${usa.map(r => `<div class="rc" data-rcx="${esc(r.id)}"><div class="rc-f">${r.fotos.map(id => `<img data-rf="${esc(id)}" alt="">`).join('')}${r.fotos.length < 2 && daGestao() ? `<label class="rc-mais">+ foto<input type="file" accept="image/*" data-rff="${esc(r.id)}" hidden></label>` : ''}</div><b>${esc(r.t || 'Sem nome')}</b><div class="rc-b"><button type="button" class="btn link" data-red="${esc(r.id)}" aria-expanded="${editando === r.id}">Texto</button><button type="button" class="btn link" data-rc="${esc(r.id)}">Tirar</button></div>${editando === r.id ? `<label class="fld"><span>Texto nesta proposta</span><textarea data-rx="${esc(r.id)}" rows="5">${esc(pr.recTx?.[r.id] ?? r.x)}</textarea></label>` : ''}</div>`).join('')}</div>
    ${resto.length ? `<p class="mini">Incluir também:</p><div class="chips">${resto.map(r => `<button type="button" class="chip" data-rc="${esc(r.id)}">+ ${esc(r.t || 'Sem nome')}</button>`).join('')}</div>` : ''}
    <p class="mini">As fotos dos recursos ficam guardadas para as próximas propostas. Para mudar os textos ou criar outro, vá em <a class="t" href="#/gestao/precos/recursos">Recursos</a>.</p>`;
}
export function ligarFotos({ C, E, s, pr, guardar, grava, re }) {
  const q = x => C.app.querySelector(x), qs = x => C.app.querySelectorAll(x), por = (i, id) => C.urlFoto(id).then(u => { if (u) i.src = u; else i.closest('button')?.remove(); });
  if (q('[data-cheia]')) { q('[data-cheia]').onclick = () => { pr.modo = 'c'; guardar(); re(); }; return; }
  const todos = recursosDe(E), ids = idsDoServico(E, s);
  if (q('[data-capa]')) { por(q('[data-capa]'), pr.capa); ligarCampos(q('#fimov'), pr, guardar); } qs('[data-rf]').forEach(i => por(i, i.dataset.rf));
  const capa = async id => { const ant = pr.capa; pr.capa = id; await grava(); if (ant && ant !== s.enviado?.capa) await db.excluirFoto(ant); };
  if (q('[data-cft]')) q('[data-cft]').onchange = async e => { const f = e.target.files[0], volta = naTela(re); if (!f) return; const id = await guardarFoto(f, 2000); if (!id) return; await capa(id); volta(); };
  qs('[data-fvis]').forEach(b => { b.onclick = async () => { const f = await db.lerFoto(b.dataset.fvis); if (!f) return C.toast('Esta foto não está neste aparelho.'); const id = db.uid(); await db.salvarFoto(id, f); await capa(id); re(); }; });   // uma cópia: a vistoria pode mudar sem mexer na proposta
  if (q('[data-cfx]')) q('[data-cfx]').onclick = async () => { const ant = pr.capa; delete pr.capa; await grava(); if (ant !== s.enviado?.capa) await db.excluirFoto(ant); re(); };
  qs('[data-rc]').forEach(b => { b.onclick = () => { const id = b.dataset.rc; pr.rec = ids.includes(id) ? ids.filter(x => x !== id) : todos.map(r => r.id).filter(x => x === id || ids.includes(x)); guardar(); re(); }; });
  qs('[data-red]').forEach(b => { b.onclick = () => { editando = editando === b.dataset.red ? '' : b.dataset.red; re(); }; });
  qs('[data-rx]').forEach(el => { const id = el.dataset.rx, r = todos.find(x => x.id === id); el.oninput = () => { const o = (pr.recTx ||= {}); if (el.value === r.x) delete o[id]; else o[id] = el.value; guardar(); }; });
  qs('[data-rff]').forEach(el => { el.onchange = async () => { const f = el.files[0], volta = naTela(re), r = todos.find(x => x.id === el.dataset.rff); if (!f) return; const id = await guardarFoto(f, 1400); if (!id) return; const m = meuRecurso(E, r.id); m.fotos = [...r.fotos, id]; m.tem = true; cfg.salvar(E); volta(); }; });
  if (q('[data-impm]')) q('[data-impm]').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (f) (await import('./telarecursos.js')).trazerModelo(C, f, re); };
}
