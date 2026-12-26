// Tela Dados: o tempo no dia da vistoria e as outras idas ao local. As regras e os textos do laudo estão em idas.js.
import { uid } from './db.js';
import { CLIMAS, ANTES, idaVazia, doTexto } from './idas.js';
import { umaLinha } from './campos.js';

const cheio = s => String(s ?? '').trim() !== '';
const linhaChips = (o, base, k, rot, l) => `<div class="fld"><span class="rot">${rot}</span><div class="chips">${l.map(([c, t]) => `<button class="chip ${o?.[k] === c ? 'on' : ''}" data-op="${base}.${k}" data-v="${c}" aria-pressed="${o?.[k] === c}">${t}</button>`).join('')}</div></div>`;
// base: 'vistoria', 'revistoria' ou 'vistoria.visitas.0'. Os botões são ligados pela tela, como os outros de uma escolha só
export const blocoTempo = (C, o, base) => `<div class="tempo-l">${linhaChips(o, base, 'clima', `Tempo no dia ${base.includes('visitas') ? '' : C.btnI('tempo')}`, CLIMAS)}${linhaChips(o, base, 'antes', 'Nos dias anteriores', ANTES)}</div>`;

const linha = (C, rot, caminho, val, ph) => `<div class="fld"><span>${rot}</span>${umaLinha(val || '', `data-c="${caminho}" aria-label="${rot}" placeholder="${ph}"`)}</div>`;
// com mais de uma ida, a primeira também diz o que foi feito
export const blocoFeito = C => { const vi = C.v().vistoria; return vi.visitas?.length || cheio(vi.feito) ? linha(C, 'O que foi feito nesse dia', 'vistoria.feito', vi.feito, 'ex.: percurso por todos os locais e fotos gerais') : ''; };
export function blocoIdas(C) {
  const vi = C.v().vistoria, l = vi.visitas || [], velho = cheio(vi.outrasDatas);
  return `${velho ? `${C.campo('Outras datas de vistoria', 'vistoria.outrasDatas')}<button class="btn link" type="button" id="idatxt">Passar estas datas para a lista de visitas</button>` : ''}
    ${l.map((x, i) => `<div class="bloco ida"><div class="rot"><b>${i + 2}ª visita</b><button class="btn link" type="button" data-idx="${i}">Excluir</button></div>
      ${C.campo('Data', `vistoria.visitas.${i}.data`, 'date')}${blocoTempo(C, x, `vistoria.visitas.${i}`)}
      ${linha(C, 'Quem acompanhou', `vistoria.visitas.${i}.quem`, x.quem, 'ex.: Sr. João Silva, zelador')}${linha(C, 'O que foi feito', `vistoria.visitas.${i}.feito`, x.feito, 'ex.: ensaio de percussão na fachada dos fundos')}</div>`).join('')}
    <button class="btn sec" type="button" id="idamais">+ Outra visita ao local</button>`;
}
export function ligarIdas(C, refaz) {
  const { app, $ } = C, vi = C.v().vistoria; if (!$('#idamais')) return;
  const hoje = (d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`)(new Date());
  $('#idamais').onclick = () => { const l = (vi.visitas ??= []); l.push({ id: uid(), ...idaVazia(hoje > (vi.data || '') && !l.some(x => x.data === hoje) ? hoje : '') }); C.salvar(); refaz(); app.querySelector(`[data-c="vistoria.visitas.${l.length - 1}.${l.at(-1).data ? 'feito' : 'data'}"]`)?.focus(); };
  app.querySelectorAll('[data-idx]').forEach(b => b.onclick = () => { const x = vi.visitas[+b.dataset.idx], tira = () => { vi.visitas.splice(vi.visitas.indexOf(x), 1); C.salvar(); refaz(); }; if (['clima', 'antes', 'quem', 'feito'].some(k => cheio(x[k]))) C.confirmar('Excluir esta visita do laudo?', 'Excluir', tira); else tira(); });
  if ($('#idatxt')) $('#idatxt').onclick = () => { const l = doTexto(vi.outrasDatas); if (!l) return C.toast('Escreva só as datas, neste formato: 18/01/2027 e 25/01/2027.', 5000); vi.visitas ??= []; l.filter(d => d !== vi.data && !vi.visitas.some(x => x.data === d)).forEach(d => vi.visitas.push({ id: uid(), ...idaVazia(d) })); vi.outrasDatas = ''; C.salvar(); refaz(); C.toast('Datas na lista de visitas. Complete o que foi feito em cada uma.'); };
}
