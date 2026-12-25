// Taxas do cartão, dentro da Tabela de preços: até quantas vezes a empresa paga, quem paga acima disso e as tabelas da maquininha e do link.
import * as K from './cartao.js';
import { n1 } from './gestao.js';
import { chips, chave, numero, porcento, ligarCampos, janela } from './campos.js';

let aberta = '';
const lista = (P, k) => P.taxas?.[k] || [];
const resumo = (P, k) => { const l = lista(P, k), n = K.semJuros(P), t = l[n - 1]; return l.some(x => x > 0) ? `${l[0] ? `à vista ${n1(l[0] * 100)}%` : ''}${t && n > 1 ? `${l[0] ? ', ' : ''}${n}× ${n1(t * 100)}%` : ''}${l[11] ? `, 12× ${n1(l[11] * 100)}%` : ''}` : 'sem taxas'; };
export function blocoTaxas(P) {
  const n = K.semJuros(P), emb = K.embutida(P), vz = n > 1 ? `em ${n} vezes` : 'à vista';
  return `<h2>Cartão de crédito</h2><p class="mini">Até o limite abaixo, o cliente não paga juros: a taxa sai da empresa, e o app a inclui no preço. Acima disso, quem paga é o cliente.</p>
    <div class="form" data-cartao>${numero(P, 'parcelas', 'Sem juros para o cliente até', 'vezes', 'inputmode="numeric"')}<div class="chaves">${chave(P, 'taxaNoPreco', 'Incluir a taxa no preço calculado', emb ? `hoje, ${n1(emb * 100)}%: a taxa do cartão ${vz}` : 'vale quando houver taxas digitadas')}</div>
      ${P.taxaNoPreco ? chips(P, 'taxaDe', 'Qual taxa entra no preço', [['maq', 'Maquininha'], ['elo', 'Elo e outras'], ['link', 'Link'], ['maior', 'A maior']], true) : ''}${chips(P, 'acima', `Acima de ${n} ${n > 1 ? 'vezes' : 'vez'}, o cliente paga`, [['cheia', 'A taxa inteira'], ['dif', 'Só a diferença']], true)}${numero(P, 'cai', 'O dinheiro cai na conta em', 'dias úteis', 'inputmode="numeric"')}</div>
    <div class="partes">${K.TABELAS.map(([k, t]) => `<details class="mais" data-tk="${k}" ${aberta === k ? 'open' : ''}><summary>${t} <small>${resumo(P, k)}</small></summary><div class="form"><button type="button" class="btn sec" data-colar="${k}">Colar as taxas</button><div class="taxas" data-tt="${k}">${Array.from({ length: K.MAX }, (_, i) => porcento({ [i]: lista(P, k)[i] || '' }, i, i ? `${i + 1}×` : 'À vista')).join('')}</div></div></details>`).join('')}</div>`;
}
export function ligarTaxas(C, P, guardar, re) {
  const { app } = C; ligarCampos(app.querySelector('[data-cartao]'), P, guardar, k => { if (k === 'parcelas') P.parcelas = K.semJuros(P); guardar(); re(); });
  app.querySelectorAll('[data-tk]').forEach(d => { d.ontoggle = () => { if (d.open) aberta = d.dataset.tk; else if (aberta === d.dataset.tk) aberta = ''; }; });
  app.querySelectorAll('[data-tt]').forEach(cx => { const k = cx.dataset.tt, l = Array.from({ length: K.MAX }, (_, i) => lista(P, k)[i] || 0); ligarCampos(cx, l, () => { (P.taxas ||= K.taxasVazias())[k] = l.map(x => (x > 0 && x < 0.4 ? x : 0)); guardar(); cx.closest('details').querySelector('summary small').textContent = resumo(P, k); }); });
  app.querySelectorAll('[data-colar]').forEach(b => { b.onclick = () => {
    const k = b.dataset.colar, m = janela(C, `Colar as taxas: ${K.TABELAS.find(t => t[0] === k)[1]}`, '<p class="mini">Copie a tabela do aplicativo da maquininha e cole aqui. Ou digite as doze taxas em ordem, da primeira à décima segunda.</p><label class="fld"><span>Taxas</span><textarea rows="6" data-t placeholder="1x 3,00%&#10;2x 5,00%&#10;…"></textarea></label><div data-r role="status"></div>', () => {
      const l = K.lerTaxas(m.querySelector('[data-t]').value); if (!l) { C.toast('Não reconheci as taxas. Confira se há doze números ou "1x", "2x"…', 4500); return false; } (P.taxas ||= K.taxasVazias())[k] = l; aberta = k; guardar(); re(); }, { t: 'Usar estas taxas' });
    const t = m.querySelector('[data-t]'); t.oninput = () => { const l = K.lerTaxas(t.value); m.querySelector('[data-r]').innerHTML = l ? `<p class="mini">${l.map((x, i) => (x ? `${i + 1}× ${n1(x * 100)}%` : `<b class="t">${i + 1}× ?</b>`)).join(' · ')}</p>` : t.value.trim() ? '<p class="mini">Ainda não reconheci doze taxas.</p>' : ''; }; t.focus(); }; });
}
