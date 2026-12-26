// O que muda conforme o caso: os equipamentos que já vêm marcados, as normas citadas e o relato do cliente dentro do laudo.
import * as cfg from './config.js';
import { EQUIPAMENTOS } from './roteiro.js';
import { ensaio } from './ensaios.js';
import { cheio, simples } from './clientes.js';
import { esc } from './campos.js';

// ---------- equipamentos ----------
// Cada equipamento da empresa pode vir marcado conforme o laudo ('auto'), sempre ou nunca. Em cadastro anterior à versão 4.2 havia só "já vem marcado":
// se estava como o app entregou, vale 'auto'; se a empresa mudou, vale o que ela escolheu
const DE_FABRICA = new Map(EQUIPAMENTOS.map(e => [e.id, e.marcado]));
export const QUANDO = [['auto', 'Conforme o laudo'], ['sempre', 'Sempre'], ['nunca', 'Só quando eu marcar']];
export const doApp = id => DE_FABRICA.has(id);
export const quandoDe = e => (e.quando === 'auto' && !doApp(e.id) ? 'sempre' : e.quando) || (doApp(e.id) && !!e.marcado === DE_FABRICA.get(e.id) ? 'auto' : e.marcado ? 'sempre' : 'nunca');
const ENTREGA = ['cel', 'trena', 'incl', 'martelo', 'tomada', 'multi', 'fiss', 'regua'];
const POR_TIPO = { recebimento: ENTREGA, obra: ENTREGA, areas: ENTREGA, compra: ['cel', 'trena', 'incl', 'martelo', 'tomada', 'multi', 'fiss', 'umid'], locacao: ['cel', 'trena', 'tomada', 'fiss'], inspecao: ['cel', 'trena', 'fiss', 'martelo'], cautelar: ['cel', 'trena', 'fiss'], patologia: ['cel', 'trena'], parecer: ['cel', 'trena'] };
const POR_TEMA = { umi: ['umid', 'termo'], fis: ['fiss'], rev: ['martelo'], cor: ['martelo', 'fiss'], agu: ['umid', 'endo'], mov: ['incl', 'fiss'] };
export function equipamentosDoCaso(v, E = cfg.ler()) {
  const l = new Set([...(POR_TIPO[v.tipoLaudo] || []), ...(v.tipoLaudo === 'patologia' ? (v.invest?.temas || []).flatMap(k => POR_TEMA[k] || []) : [])]);
  return E.equipamentos.filter(e => { const q = quandoDe(e); return q === 'sempre' || (q === 'auto' && l.has(e.id)); }).map(e => e.id);
}
// a lista que ninguém conferiu acompanha a troca de tipo e de tema. O que entrou por causa de um ensaio continua
export function refazerEquip(v, E = cfg.ler()) {
  if (v.eqOk || v.emitidoEm || v.revisao !== 'R00') return; const ens = (v.invest?.ens || []).map(e => e.eq || ensaio(e.tp)?.ins).filter(id => id && v.equipamentos.includes(id)); v.equipamentos = [...new Set([...equipamentosDoCaso(v, E), ...ens])];
}

// ---------- normas da investigação ----------
// As normas de cada ficha, ensaio e tratamento já entram por eles. Aqui entram as do objeto examinado: piscina, reservatório, fachada, muro
export function normasDoCaso(v) {
  const J = v.invest; if (!J) return []; const tem = k => (J.temas || []).includes(k), todos = v.ambientes.filter(a => a.tipo !== 'G'), usados = todos.filter(a => Object.values(a.itens || {}).some(i => i?.s) || v.ncs.some(n => n.ambId === a.id)), locs = usados.length ? usados : todos;
  const nomes = simples(locs.map(a => a.nome).join(' ')), txt = `${nomes} ${simples([J.motivo, J.sist, J.desc].filter(Boolean).join(' '))}`, fora = locs.some(a => a.tipo === 'n'), dentro = locs.some(a => 'abc'.includes(a.tipo)), out = [];
  const reserv = /reservatorio|caixa d.? ?agua|cisterna/;
  if (tem('umi')) out.push(9575);
  if (tem('fis') && /concreto|laje|viga|pilar/.test(txt)) out.push(6118);
  if (tem('rev')) { if (/ceramic|azulejo|porcelanato|pastilha/.test(txt)) out.push(...(fora ? [13755] : []), ...(dentro ? [13753, 13754] : [])); if (/reboco|emboco|argamassa/.test(txt)) out.push(13749); }
  if (tem('cor')) out.push(6118, 14931);
  if (tem('agu')) { const p = /piscina/.test(txt), r = reserv.test(p ? nomes : txt); if (p) out.push(10339, 9575); if (r) out.push(5626, 9575); if (!p && !r) out.push(5626); }
  if (tem('mov')) out.push(11682, 6122);
  return [...new Set(out)].map(n => `ABNT NBR ${n}`);
}

// ---------- relato do cliente ----------
// O que o cliente contou no pedido fica no trabalho para consulta. Só entra no documento quando a pessoa leva o texto para um campo e o revisa
export const cartaoRelato = (v, doc) => (cheio(v.relato) ? `<details class="mais relato"><summary>O que o cliente contou <small>não sai no ${esc(doc)}</small></summary><p>${esc(v.relato).replace(/\n/g, '<br>')}</p></details>` : '');
export const caixaRelato = (v, alvo = '') => (cheio(v.relato) ? `<div class="cx relato"><b>O que o cliente contou</b><p>${esc(v.relato).replace(/\n/g, '<br>')}</p>${alvo ? `<button type="button" class="btn sec mini-btn" data-relato="${alvo}">Levar para o campo abaixo</button>` : ''}</div>` : '');
// o texto vai para o campo (data-c) e o cursor também, para a pessoa revisar
export function ligarRelato(C, v) {
  C.app.querySelectorAll('[data-relato]').forEach(b => { b.onclick = () => { const el = C.app.querySelector(`[data-c="${b.dataset.relato}"]`); if (!el) return; const leva = () => { el.value = [el.value.trim(), v.relato.trim()].filter(Boolean).join('\n'); el.dispatchEvent(new Event('input', { bubbles: true })); el.focus(); C.toast('Revise o texto: ele sai no documento.', 4000); }; if (el.value.includes(v.relato.trim())) return el.focus(); leva(); }; });
}
