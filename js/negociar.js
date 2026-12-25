// Negociar o pagamento: quando o cliente pede outra condição, mostra o cartão em até 12 vezes, o desconto e o que sobra para a empresa.
// Até o limite "sem juros", a empresa paga a taxa. Acima dele, quem paga é o cliente.
import * as db from './db.js';
import * as cfg from './config.js';
import * as G from './gestao.js';
import * as R from './clientes.js';
import * as K from './cartao.js';
import * as T from './propostas.js';
import { chips, porcento, ligarCampos } from './campos.js';
import { destinos, janelaMensagem } from './cobrar.js';

const { cheio } = R, semNb = t => t.replace(/\u00A0/g, ' ');
// o que sobra por hora com outro preço, pelos custos e horas do cálculo que está no serviço
export function porHora(P, s, valor, tx = 0) { if (!s.calc) return null; const r = G.calcular(P, { ...s.calc, tipo: s.tipo }), h = s.horasEst || r.horas; return h ? G.r2((valor * (1 - (P.imposto || 0) - tx) - r.custos) / h) : null; }

export function janelaNegociar(C, D, s, depois) {
  const E = cfg.ler(), P = G.precos(E), c = D.clientes.find(k => k.id === s.clienteId), ate = K.semJuros(P), pg = T.pagDe(s, P), ja = T.jaNoPreco(s), x = { meio: pg.cm, band: pg.cb, acima: pg.ca, n: pg.c12 ? pg.cn : K.MAX, desc: 0 }, tem = K.temTaxas(P);
  const valor = () => G.r2(s.valor * (1 - Math.min(0.9, Math.max(0, x.desc || 0)))), ops = () => T.opcoesDe(s, P, valor(), { meio: x.meio, band: x.band, acima: x.acima }), sel = () => ops()[x.n - 1];
  // as formas de sempre, com o desconto da conversa, e a do cartão que foi escolhida aqui
  const formas = () => T.formasDe({ ...s, valor: valor(), txEmbV: ja ? valor() : 0, prop: { ...(s.prop || {}), pag: { ...pg, pix: true, duas: true, cartao: true, c12: x.n > ate, cn: x.n, cm: x.meio, cb: x.band, ca: x.acima } } }, P);
  const texto = quem => { const nome = quem && (quem.id !== 'cli' || c?.perfil === 'pessoa') && cheio(quem.nome) ? `, ${quem.nome.trim().split(/\s+/)[0]}` : ''; return semNb([`Olá${nome}! Sobre o pagamento da proposta${cheio(s.numero) ? ` ${s.numero}` : ''}${x.desc > 0 ? `, consigo fazer por ${G.brl(valor())}, com ${G.n1(x.desc * 100)}% de desconto.\nAs formas de pagamento ficam assim` : ', temos estas opções'}:`, formas().map(o => `• ${o.f}: ${o.v}. ${o.c}.`).join('\n'), 'Qual delas fica melhor para você?', E.nome].join('\n\n')); };
  const conta = () => { const v = valor(), o = sel(), piorTx = K.embutida(P) || 0, ph = porHora(P, s, v, piorTx), min = P.minHora; return `${x.desc > 0 ? `<p>Com o desconto: <b>${G.brl(v)}</b>, ${G.brl(G.r2(s.valor - v))} a menos.</p>` : ''}${ph !== null ? `<p class="mini">Sobram ${G.brl0(ph)} por hora de trabalho, já sem imposto, custos e taxa do cartão.${min && ph < min ? ` <b class="t">⚠ Abaixo do seu mínimo de ${G.brl0(min)}.</b>` : ''}</p>` : ''}${o.sem && x.n > ate ? '' : `<p><b>${x.n > 1 ? `${x.n} × ` : ''}${G.brl(o.parcela)}</b>${o.nosso ? (x.n > 1 ? ', sem juros para o cliente' : '') : `, total de ${G.brl(o.total)}: ${G.brl(o.mais)} a mais para o cliente`}. A empresa recebe ${o.sem ? 'o valor menos a taxa' : G.brl(o.liq)}.</p>`}`; };
  const quadro = () => `<table class="neg"><thead><tr><th>Vezes</th><th>Parcela</th><th>Total</th><th>Recebemos</th></tr></thead><tbody>${ops().map(o => `<tr class="${o.n === x.n ? 'on' : ''}${o.nosso ? ' nosso' : ''}"><td><button type="button" data-nv="${o.n}" aria-pressed="${o.n === x.n}">${o.n}×</button></td><td>${!o.nosso && o.sem ? '–' : G.brl(o.parcela)}</td><td>${!o.nosso && o.sem ? 'falta a taxa' : G.brl(o.total)}</td><td>${o.sem ? '–' : G.brl(o.liq)}</td></tr>`).join('')}</tbody></table>`;
  return janelaMensagem(C, { t: 'Negociar o pagamento', sub: [cheio(s.numero) && `Proposta ${s.numero}`, c && R.nomeCli(c), G.brl(s.valor)].filter(Boolean).join('\u00A0· '), c, ds: destinos(c, 'aprova'), texto, assunto: `Proposta ${s.numero || ''}: formas de pagamento`,
    meio: `${tem ? '' : '<div class="aviso">Para calcular acima do parcelamento sem juros, digite as taxas do cartão em <a class="t" href="#/gestao/precos/tabela">Preços</a>.</div>'}<div data-ng class="form"></div><div data-nq></div><div data-nc role="status"></div>`,
    extra: `<button type="button" class="btn prim grande" data-nl>Levar para a proposta</button><p class="mini">A opção entra no quadro de formas de pagamento${s.propEm ? `, em uma nova revisão` : ''}. Os outros textos não mudam.</p>`, botoes: [{ t: 'Fechar', f: depois }],
    ligar: (m, api) => {
      const g = m.querySelector('[data-ng]'), q = m.querySelector('[data-nq]'), k = m.querySelector('[data-nc]');
      const tab = () => { q.innerHTML = quadro(); k.innerHTML = conta(); q.querySelectorAll('tr').forEach(tr => { const b = tr.querySelector('[data-nv]'); if (b) tr.onclick = () => { x.n = +b.dataset.nv; tab(); api.refazer(); q.querySelector(`[data-nv="${x.n}"]`)?.focus({ preventScroll: true }); }; }); };
      const des = () => { g.innerHTML = `${porcento(x, 'desc', 'Desconto para fechar (opcional)')}${chips(x, 'meio', 'Cartão: por onde passa', K.MEIOS, true)}${x.meio === 'maq' ? chips(x, 'band', 'Bandeira', K.BANDS, true) : ''}${ja ? chips(x, 'acima', `Acima de ${ate} vezes, o cliente paga`, [['cheia', 'A taxa inteira'], ['dif', 'Só a diferença']], true) + `<p class="mini">A taxa de ${ate} vezes já está no preço. Com "a taxa inteira", o cliente paga essa parte de novo.</p>` : ''}`; ligarCampos(g, x, y => { if (y === 'desc') { tab(); api.refazer(); } }, y => { if (y !== 'desc') { des(); api.refazer(); } }); tab(); }; des();
      m.querySelector('[data-nl]').onclick = async () => {
        const c12 = x.n > ate, v = valor(); if (c12 && sel().sem) return C.toast('Falta a taxa deste número de vezes. Digite em Preços.', 4000); const rev = !!s.propEm; if (rev) T.novaRevisao(s);
        s.prop = { ...(s.prop || {}), pag: { ...pg, ...(c12 ? { c12: true, cn: x.n, cm: x.meio, cb: x.band, ca: x.acima } : { c12: false }) } };
        if (v !== s.valor) { (s.hist ||= []).push({ em: G.hojeISO(), e: s.etapa, obs: `desconto de ${G.n1(x.desc * 100)}% na negociação: de ${semNb(G.brl(s.valor))} para ${semNb(G.brl(v))}` }); T.abaterNaComp(s, 'Desconto na negociação', G.r2(s.valor - v)); if (ja) s.txEmbV = v; s.valor = v; }
        await db.gravar('servicos', s); m.remove(); C.toast(rev ? `Revisão ${String(s.rev).padStart(2, '0')} criada. Confira e envie.` : 'Condição levada para a proposta.', 4000); const alvo = `#/s/${s.id}/proposta`; if (location.hash === alvo) depois(); else location.hash = alvo;
      };
    } });
}
