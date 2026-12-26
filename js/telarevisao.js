// Telas das revisões do laudo: criar a revisão, marcar o resultado de cada ficha e medir de novo.
// Recebe do app o mesmo contexto das outras telas (C). As regras ficam em revisao.js.
import * as db from './db.js';
import { nomeAmb, numerarNCs, todasFotos, fotoLaudo, ambientesOrdenados, prefixo, palavra } from './laudo.js';
import { gruposDoAmbiente } from './roteiro.js';
import { plural, prazoDe, ehInsp, ehInv, ehCompra, resumoDocs, resumoManut } from './analise.js';
import * as R from './revisao.js';
import { excluirFotos, botaoArrumar } from './arrumarfotos.js';
import { blocoTempo } from './telaidas.js';
import { ehLoc, ehSaida } from './roteiro-locacao.js';

const cheio = s => String(s ?? '').trim() !== '';
const hojeISO = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const caut = v => v.tipoLaudo === 'cautelar';
export const nomeVisita = v => (ehSaida(v) ? 'Vistoria de saída' : caut(v) ? 'Nova vistoria' : v.revistoria?.tipo === 'ens' ? 'Nova medição' : 'Revistoria');

// ---------- criar ----------
export const rotuloCriar = v => (R.ehRev(v) ? `Fazer outra revisão (${R.proxRev(v.revisao)})` : v.tipoLaudo === 'parecer' || ehLoc(v) ? `Corrigir ou completar o ${palavra(v)} (R01)` : `${caut(v) ? 'Vistoriar de novo' : 'Fazer a revistoria'} ou corrigir o ${palavra(v)} (R01)`);
export function criarRevisao(C) {
  const v = C.v(), prox = R.proxRev(v.revisao);
  const m = C.modal(`<h2>Revisão ${prox} ${C.btnI('revisao')}</h2><p>O app faz uma cópia do ${palavra(v)}, e o ${v.revisao} fica guardado como está. Por que fazer a revisão?</p>
    ${v.emitidoEm ? '' : `<div class="aviso">O PDF do ${v.revisao} ainda não foi gerado. Se o ${palavra(v)} não foi entregue, corrija este mesmo, sem criar uma revisão.</div>`}
    <div class="esc-l">${R.motivos(v).map(([k, t, d]) => `<button class="btn sec" data-mt="${k}">${t}<small>${d}</small></button>`).join('')}</div>`, [{ t: 'Cancelar', f: () => {} }]);
  m.querySelectorAll('[data-mt]').forEach(b => b.onclick = async () => { m.remove(); C.toast(`Copiando o ${palavra(v)} e as fotos…`, 6000); const n = await copiarRevisao(v, b.dataset.mt); C.toast(`Revisão ${n.revisao} criada. O ${palavra(v)} anterior continua guardado.`); location.hash = `#/v/${n.id}/rev`; });
}
// grava a revisão nova, com cópia só das fotos que ela usa
export async function copiarRevisao(v, tipo, hoje = hojeISO()) {
  return gravarCopia(R.novaRevisao(v, tipo, { id: db.uid(), hoje, prazoDe: ehInsp(v) || ehInv(v) ? prazoDe : undefined }));
}
// grava um trabalho feito a partir de outro, com fotos só dele: apagar uma foto de um não mexe no outro. andar(i, total): avisa a cada foto
export async function gravarCopia(n, andar = () => {}) {
  let txt = JSON.stringify(n), i = 0; const ids = [...new Set(todasFotos(n))];
  for (const id of ids) { andar(++i, ids.length); const b = await db.lerFoto(id); if (!b) continue; const novo = db.uid(); await db.salvarFoto(novo, b); txt = txt.split(`"${id}"`).join(`"${novo}"`); }
  const cp = JSON.parse(txt); await db.salvarVistoria(cp); return cp;
}

// ---------- painel ----------
export function cartaoRevisao(C) {
  const v = C.v(), { esc } = C; if (!R.ehRev(v)) return '';
  if (R.soTexto(v)) return `<a class="cartao fino destaque-rev" href="#/v/${v.id}/rev"><b>Revisão ${esc(v.revisao)}: correção do ${palavra(v)} ${C.btnI('revisao')}</b><span>${cheio(v.revistoria.comp.desc) ? esc(v.revistoria.comp.desc) : '<b class="t">escreva o que mudou</b>'}</span></a>`;
  const r = R.resultado(v), falta = r.ant.filter(n => !n.rev?.s).length, T = R.resultados(v);
  const l = [...Object.entries(T).filter(([k]) => k !== 'x' && r[k].length).map(([k, t]) => plural(r[k].length, t[1], t[2])), r.x.length - falta > 0 && plural(r.x.length - falta, T.x[1], T.x[2]), r.novas.length && plural(r.novas.length, 'nova', 'novas'), falta && `<b class="t">${falta} a verificar</b>`].filter(Boolean);
  return `<a class="cartao fino destaque-rev" href="#/v/${v.id}/rev"><b>${nomeVisita(v)} ${esc(v.revisao)} ${C.btnI('revisao')}</b><span>${l.join(' · ') || `nenhuma ficha do ${palavra(v)} anterior`}</span></a>`;
}
// resultado da ficha, para as listas
export function etiqueta(v, n) {
  if (!R.comVisita(v)) return ''; if (n.novaRev) return ' · <b>nova</b>';
  const s = n.rev?.s; return s ? ` · <b class="${['C', 'NA'].includes(R.corRes(v, s)) ? 'ok' : 't'}">${R.nomeRes(v, s).toLowerCase()}</b>` : ' · <b class="t">a verificar</b>';
}

const botoes = (v, n, attr) => { const e = Object.entries(R.resultados(v)); return `<div class="sts rvs q${e.length}">${e.map(([k, t]) => `<button class="st st-${R.corRes(v, k)} ${n.rev?.s === k ? 'on' : ''}" ${attr(k)}>${t[0]}</button>`).join('')}</div>`; };
// tocar de novo no resultado marcado desmarca; o que vinha resolvido de antes passa a valer pela vistoria de agora
const marcar = (n, s) => { n.rev = { fotos: [], obs: '', ...n.rev, s: n.rev?.s === s ? '' : s }; delete n.rev.em; };
// ficha do laudo anterior numa lista, com os botões de resultado. Usada também na saída da locação
export function linhaFicha(C, n, nums) {
  const v = C.v(), { esc } = C, a = v.ambientes.find(x => x.id === n.ambId), u = (n.revs || []).at(-1), f = (n.rev?.fotos || []).length;
  return `<div class="cartao rev-item"><a href="#/v/${v.id}/nc/${n.id}"><b>${nums[n.id]} · ${esc(n.titulo || 'sem título')}</b><span class="mini">${esc(a ? nomeAmb(v, a) : '')}${f ? ` · ${plural(f, 'foto nova', 'fotos novas')}` : ''}${u?.s ? ` · na ${esc(u.rev)}: ${esc((u.t || R.nomeRes(v, u.s)).toLowerCase())}` : ''}</span></a>${botoes(v, n, k => `data-rv="${n.id}" data-s="${k}"`)}</div>`;
}
export function ligarFichas(C, f) { C.app.querySelectorAll('[data-rv]').forEach(b => { b.onclick = () => { const n = C.v().ncs.find(x => x.id === b.dataset.rv); marcar(n, b.dataset.s); f(n, b); }; }); }

// ---------- tela da revisão ----------
export function telaRevisao(C) {
  const v = C.v(), { app, esc, campo, salvar, definir, dataBR } = C;
  if (!R.ehRev(v)) { location.hash = `#/v/${v.id}`; return; }
  const ligar = () => {
    app.querySelectorAll('[data-c]').forEach(el => el.oninput = () => { definir(el.dataset.c, el.value); salvar(); });
    app.querySelectorAll('[data-op]').forEach(b => b.onclick = () => { const k = b.dataset.op, val = C.pegar(k) === b.dataset.v ? '' : b.dataset.v; definir(k, val); salvar(); app.querySelectorAll(`[data-op="${k}"]`).forEach(x => { x.classList.toggle('on', x.dataset.v === val); x.setAttribute('aria-pressed', x.dataset.v === val); }); });
  };
  const fim = `<a class="btn prim grande" href="#/v/${v.id}">Concluir ›</a>`;
  if (R.soTexto(v)) {
    app.innerHTML = `${C.topo(`Revisão ${v.revisao}`, `#/v/${v.id}`)}
    <main class="pad form">
      <p>Corrija o que for preciso em qualquer parte do ${palavra(v)}. Depois, escreva aqui o que mudou.</p>
      <label class="fld"><span class="rot">O que mudou neste ${palavra(v)} ${C.btnI('revisao')}</span><textarea data-c="revistoria.comp.desc" rows="3" placeholder="ex.: corrigido o número da unidade e incluída a ART">${esc(v.revistoria.comp.desc)}</textarea></label>
      <p class="mini">O texto sai no histórico de revisões e na apresentação do ${palavra(v)}.${cheio(v.revistoria.data) ? ` O resultado da vistoria de ${dataBR(v.revistoria.data)} continua neste ${palavra(v)}.` : ''}</p>
      ${fim}
    </main>`;
    ligar(); return;
  }
  const nums = numerarNCs(v), r = R.resultado(v), base = R.revisaoBase(v), cmp = R.modo(v) === 'cmp', pre = prefixo(v);
  const agora = r.agora, antigas = r.ant.filter(n => n.rev?.em);
  const linha = n => linhaFicha(C, n, nums);
  // o que ficou sem verificação na vistoria anterior e continua assim
  const semVer = ambientesOrdenados(v).map(a => ({ a, q: gruposDoAmbiente(a, v).flatMap(g => g.itens).filter(i => a.antes && ['NA', undefined, ''].includes(a.antes[i.id]) && ['NA', undefined, ''].includes(a.itens[i.id]?.s)).length })).filter(x => x.q);
  const D = ehInsp(v) && resumoDocs(v), M = ehInsp(v) && resumoManut(v), cart = (rota, t, s) => `<a class="cartao fino" href="#/v/${v.id}/${rota}"><b>${t}</b><span>${s}</span></a>`;
  const mais = ehInsp(v) ? [cart('docs', 'Documentos', D.pend.length ? `${plural(D.pend.length, 'pendente', 'pendentes')}: veja o que já foi entregue` : 'nenhum pendente'), cart('manut', 'Manutenção e uso', M.N.length ? `${plural(M.N.length, 'aspecto não atendia', 'aspectos não atendiam')}` : 'confira se nada mudou'), cart('conc', 'Conclusão', 'condição da edificação e próxima inspeção')]
    : ehInv(v) ? [cart('ensaios', 'Ensaios e medições', 'registre os novos'), cart('causas', 'Causas', 'mude a situação do que foi confirmado ou descartado'), cart('terapia', 'Recuperação', 'ajuste o que falta fazer')]
    : ehCompra(v) ? [cart('confronto', 'Documentos e áreas', 'marque o que chegou depois da vistoria anterior'), cart('limites', 'O que não foi verificado', 'veja se agora deu para verificar'), cart('conc', 'Passos e conclusão', 'o texto muda com o resultado')] : [];
  app.innerHTML = `${C.topo(`${nomeVisita(v)} ${v.revisao}`, `#/v/${v.id}`)}
  <main class="pad form">
    <p>${cmp ? `Compare cada ficha com a vistoria de ${dataBR(base.vistoria)} (${esc(base.rev)})` : `Verifique cada ficha do ${palavra(v)} de ${dataBR(base.vistoria)} (${esc(base.rev)})`} e toque no resultado. Abra a ficha para medir, fotografar e anotar.</p>
    ${campo(caut(v) ? 'Data da nova vistoria' : v.revistoria.tipo === 'ens' ? 'Data da nova medição' : 'Data da revistoria', 'revistoria.data', 'date')}
    ${blocoTempo(C, v.revistoria, 'revistoria')}
    ${caut(v) ? `<div class="fld"><span>Fase da obra vizinha</span><div class="chips">${['Durante a obra', 'Depois da obra'].map(x => `<button class="chip ${v.revistoria.fase === x ? 'on' : ''}" data-fase="${x}">${x}</button>`).join('')}</div></div>` : ''}
    ${campo('Quem acompanhou', 'revistoria.acompanhantes')}
    ${v.tipoLaudo === 'obra' || v.tipoLaudo === 'recebimento' || v.tipoLaudo === 'areas' ? campo(v.tipoLaudo === 'obra' ? 'Representante da empresa executora (se houver)' : 'Representante da construtora (se houver)', 'revistoria.representante') : ''}
    <h2>Fichas do ${palavra(v)} anterior <small>${agora.length}</small></h2>
    <div class="lista">${agora.map(linha).join('') || '<p class="vazio">Nenhuma ficha para verificar.</p>'}</div>
    ${antigas.length ? `<details class="cfg"><summary>Já ${T(v, 'c', antigas.length)} antes (${antigas.length})</summary><div class="form"><p class="mini">Só mude se o problema voltou.</p><div class="lista">${antigas.map(linha).join('')}</div></div></details>` : ''}
    <h2>Algo novo <small>${r.novas.length}</small></h2>
    <p class="mini">Abra o local na lista da vistoria e marque o item. A ficha sai como nova e continua a numeração.</p>
    ${r.novas.length ? `<div class="lista">${r.novas.map(n => cart(`nc/${n.id}`, `${nums[n.id]} · ${esc(n.titulo || 'sem título')}`, esc(nomeAmb(v, v.ambientes.find(a => a.id === n.ambId))))).join('')}</div>` : ''}
    ${semVer.length ? `<h2>Itens que ficaram sem verificar</h2><p class="mini">Se agora deu para ver, responda.</p><div class="lista">${semVer.map(x => cart(`a/${x.a.id}`, esc(nomeAmb(v, x.a)), plural(x.q, 'item', 'itens'))).join('')}</div>` : ''}
    ${mais.length ? `<h2>Atualize também</h2><div class="lista">${mais.join('')}</div>` : ''}
    ${fim}
  </main>`;
  ligar();
  app.querySelectorAll('[data-fase]').forEach(b => b.onclick = () => { v.revistoria.fase = v.revistoria.fase === b.dataset.fase ? '' : b.dataset.fase; salvar(); app.querySelectorAll('[data-fase]').forEach(x => x.classList.toggle('on', x.dataset.fase === v.revistoria.fase)); });
  ligarFichas(C, (n, b) => { salvar(); b.parentElement.querySelectorAll('button').forEach(x => x.classList.toggle('on', x.dataset.s === n.rev.s)); });
}
const T = (v, k, q) => R.resultados(v)[k][q === 1 ? 1 : 2];

// ---------- ficha do laudo anterior ----------
// op: { it, sempre: medidas que a ficha sempre pede (fissura na cautelar), depois: o que fazer quando o resultado muda }
const PH = { cor: 'ex.: piso refeito; caimento conferido com água', tec: 'ex.: trecho tratado e pintado, sem armadura aparente', cmp: 'ex.: a fissura avançou até a verga da janela' };
export function blocoFicha(C, n, op = {}) {
  const v = C.v(), { esc } = C, u = (n.revs || []).at(-1), base = R.revisaoBase(v), ms = R.medidasRev(n, op), dono = n.desde && n.desde !== 'R00' ? n.desde : 'R00', S = ehSaida(v);
  return `<div class="bloco rev-bloco"><span class="rot"><span>${S ? 'Na saída' : `${nomeVisita(v)} ${esc(v.revistoria?.rev || v.revisao)}`}</span> ${C.btnI(S ? 'compLoc' : 'revisao')}</span>
    <p class="mini">Ficha d${S ? 'a entrada' : `o ${palavra(v)} ${esc(dono)}`}${u?.s ? `. Na ${esc(u.rev)}: <b>${esc((u.t || R.nomeRes(v, u.s)).toLowerCase())}</b>${cheio(u.obs) ? ` (${esc(u.obs)})` : ''}` : `, vistoria de ${C.dataBR(base.vistoria)}`}.</p>
    ${n.fotos.length ? `<div class="tira">${n.fotos.slice(0, 6).map((f, i) => `<img data-foto="${fotoLaudo(f)}" alt="Foto anterior ${i + 1}">`).join('')}</div><p class="mini">Fotos anteriores: repita o mesmo ponto e o mesmo ângulo.</p>` : ''}
    <div class="linha2"><label class="btn prim">Tirar foto<input type="file" accept="image/*" capture="environment" id="rcam" hidden></label><label class="btn sec">Da galeria<input type="file" accept="image/*" multiple id="rgal" hidden></label></div>
    ${n.rev?.fotos?.length ? `<div class="fotos">${n.rev.fotos.map((f, i) => C.figFoto(f, i, 'Legenda (opcional)', `Foto nova ${i + 1}`, 'r')).join('')}</div>${botaoArrumar(C, `rev-${n.id}`, n.rev.fotos.length)}` : ''}
    ${botoes(v, n, k => `data-rvs="${k}"`)}
    ${ms.length ? `<div class="linha2">${ms.map(m => `<label class="fld"><span>${esc(m.rot)} agora${m.un ? ` (${esc(m.un)})` : ''}<small class="ant">antes: ${esc(String((n.revs || []).filter(r => cheio(r[m.r])).at(-1)?.[m.r] || n[m.k] || 'não medida').replace('.', ','))}</small></span><input data-rm="${m.r}" ${m.un === 'm' || m.un === 'cm' ? 'data-trena' : ''} value="${esc(n.rev?.[m.r] || '')}" inputmode="decimal"></label>`).join('')}</div>
    <p class="mini" id="rvmsg">${mensagem(v, n, op)}</p>${ms.some(m => m.un === 'm' || m.un === 'cm') ? C.trena.barra() : ''}` : ''}
    <label class="fld">O que foi visto agora<textarea id="rvobs" rows="2" placeholder="${S ? 'ex.: a mancha aumentou e chegou ao rodapé' : PH[R.modo(v)]}">${esc(n.rev?.obs || '')}</textarea></label>
  </div>`;
}
function mensagem(v, n, op) {
  const l = R.compararMedidas(n, op); if (!l.length) return '';
  return `${l.map(m => `${m.rot}: ${m.ini || 'sem medida anterior'} → ${m.agora}${m.un ? ` ${m.un}` : ''}${m.dif === null || !m.ini ? '' : ` (<b class="${m.mudou ? 't' : 'ok'}">${R.txtDif(m.dif, m.un)}</b>)`}`).join('<br>')}${l.some(m => m.tol !== null && m.dif > 0 && !m.mudou) ? '<br>Diferença tão pequena pode ser só da leitura.' : ''}${R.contradiz(v, n, op) ? `<br><b class="t">A medida aumentou. Confira se o resultado não é "${R.nomeRes(v, 'a')}".</b>` : ''}`;
}
export function ligarBloco(C, n, op, redesenhar, addFotos) {
  const v = C.v(), { app, $, salvar } = C; n.rev ??= { s: '', obs: '', fotos: [] }; n.rev.fotos ??= [];
  const pinta = () => { app.querySelectorAll('[data-rvs]').forEach(x => x.classList.toggle('on', x.dataset.rvs === n.rev.s)); const m = $('#rvmsg'); if (m) m.innerHTML = mensagem(v, n, op); };
  let espera;   // só marca sozinho depois que a pessoa termina de digitar
  app.querySelectorAll('[data-rvs]').forEach(b => b.onclick = () => { marcar(n, b.dataset.rvs); salvar(); pinta(); op.depois?.(); });
  app.querySelectorAll('[data-rm]').forEach(el => el.oninput = () => {
    n.rev[el.dataset.rm] = el.value; pinta(); salvar(); clearTimeout(espera);
    espera = setTimeout(() => { if (!n.rev.s && R.resultados(v).a && R.compararMedidas(n, op).some(x => x.cresceu)) { marcar(n, 'a'); if (el.isConnected) pinta(); salvar(); C.toast(`Medida maior que a anterior: marcado como "${R.nomeRes(v, 'a')}".`); op.depois?.(); } }, 900);   // a pessoa pode trocar
  });
  // as medidas da vistoria anterior ficam como estavam: as de agora têm campo próprio
  app.querySelectorAll('[data-n]').forEach(el => { if (/^(abertura|medida2|area|areaL|areaC|medida)$/.test(el.dataset.n)) { el.readOnly = true; el.removeAttribute('data-trena'); } });
  app.querySelectorAll('.tr-barra').forEach(b => { if (!b.closest('.rev-bloco')) b.remove(); });
  app.querySelectorAll('[data-medx]').forEach(b => b.remove());
  $('#rvobs').oninput = e => { n.rev.obs = e.target.value; salvar(); };
  app.querySelectorAll('[data-rleg]').forEach(el => el.oninput = () => { n.rev.fotos[el.dataset.rleg].leg = el.value; salvar(); });
  app.querySelectorAll('[data-rxf]').forEach(b => b.onclick = () => C.confirmar(`Excluir esta foto da ${ehSaida(v) ? 'saída' : 'revistoria'}?`, 'Excluir', () => excluirFotos(C, w => w.ncs.find(x => x.id === n.id)?.rev?.fotos, [n.rev.fotos[+b.dataset.rxf].id], redesenhar)));
  C.ligarFotos(n.rev.fotos, redesenhar, 'r');
  $('#rcam').onchange = e => addFotos(e.target.files, x => x.rev?.fotos, true);
  $('#rgal').onchange = e => addFotos(e.target.files, x => x.rev?.fotos);
}
