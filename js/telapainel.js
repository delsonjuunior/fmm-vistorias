// Painel da empresa: a primeira tela da Gestão. Resume caixa, mês, propostas, trabalho e pendências, com o que fazer agora ao lado. As regras de cada sinal estão em painel.js.
import { LS } from './espaco.js';
import * as cfg from './config.js';
import * as G from './gestao.js';
import * as Cx from './caixa.js';
import * as Dia from './dia.js';
import * as Pn from './painel.js';
import { avisoVersao } from './aparelho.js';
import { avisoPrazo } from './porteiro.js';
import { listaTxt } from './analise.js';
import { esc } from './campos.js';
import { nomeCli } from './clientes.js';
import { colunasMes, barras, linhaDias } from './graficos.js';
import { lerGestao, cli, rs0, oculto, olho, ligarOlho, semValor, blocoFazer, ligarNovos } from './telagestao.js';
import { frase, dm } from './telasituacao.js';
import { janelaSaldo } from './telafixas.js';
import { nesta, refazer } from './guarda.js';
import { pode, podeTarefa, veValores, veTudo, online, ondeFica } from './acesso.js';

const escondido = '<p class="vazio">Valores escondidos.</p>', MARCA = { al: '⚠', aten: '!', ok: '✓', neu: '–', info: 'i' };
const sinal = a => `<i class="pn-i ${a.tom}" aria-hidden="true">${MARCA[a.tom]}</i>`, dito = a => `<span class="pn-s"><span class="so-leitor">${Pn.SINAL[a.tom]}: </span>${esc(semValor(a.s))}</span>`;
const numero = a => (a.v === undefined ? a.q || String(a.n) : rs0(a.v)), medidor = a => (a.p === null || a.p === undefined ? '' : `<span class="medidor" aria-hidden="true"><i style="width:${oculto() ? 0 : a.p * 100}%"></i></span>`);
const cartao = a => `<a class="pn-c" href="${a.h}" data-ar="${a.k}">${sinal(a)}<b>${a.t}</b><strong>${numero(a)}</strong><small>${a.r}</small>${medidor(a)}${dito(a)}</a>`;
function blocoCaixa(a) {
  const pv = a.pv, tem = pv.ini !== null, ruim = ['al', 'aten'].includes(a.tom), n = (t, v, s = '', al = '') => `<div><dt>${t}</dt><dd class="${al}">${v}${s ? `<small>${s}</small>` : ''}</dd></div>`;
  return `<section class="cx pn-cx" data-ar="caixa"><h2>${sinal(a)}<span>Caixa</span>${tem ? '<a class="t" href="#/gestao/situacao">Ver a conta ›</a>' : ''}</h2>
    <dl class="trio">${tem ? n('Hoje', rs0(pv.ini)) : ''}${n('A receber', rs0(a.receber), a.prox ? `próximo: ${dm(a.prox)}` : '')}${tem ? n('Em 90 dias', rs0(pv.partes.at(-1).v), 'sem vender mais', ruim ? 'al' : '') : ''}</dl>
    ${tem ? (oculto() ? '' : '<div id="gdias"></div>') : ''}${dito(a)}${tem ? '' : '<button type="button" class="btn sec" data-saldo>Informar o saldo</button>'}</section>`;
}
const REGRAS = () => pode('caixa') ? COM : [...(pode('servicos') ? [COM[2], COM[3]] : []), ['Pendências', pode('financeiro') ? 'urgente com conta vencida; atenção com recebimento em atraso, nota a emitir ou calibração vencida.' : 'atenção com a calibração de um equipamento vencida.']];
const COM = [['Caixa', 'urgente quando o dinheiro acaba dentro de 90 dias; atenção quando fica menor do que um mês de contas fixas.'], ['Mês', `atenção, depois do dia ${Pn.CEDO}, quando o que entrou e o que ainda vence não chegam ao mínimo ou à meta.`], ['Propostas', `atenção quando um pedido espera resposta há ${Pn.ESPERA} dias, quando uma proposta está parada ou quando não há nada em aberto.`], ['Trabalho', 'urgente com entrega atrasada; atenção quando uma entrega não cabe no prazo, com a fila de hoje, ou quando não há serviço em andamento.'], ['Pendências', 'urgente com conta vencida; atenção com recebimento em atraso, nota a emitir, imposto perto de vencer ou calibração vencida.']];
// a tela em que o app abre neste aparelho (app.js lê ao começar). Vazio: Laudos e vistorias
const CH = 'fmm-abre', ABRE = [['', 'Laudos e vistorias'], ['dia', 'Meu dia'], ['gestao', 'Este painel']], abre = () => { const k = LS.getItem(CH) || ''; return ABRE.some(x => x[0] === k) ? k : ''; };

export async function telaPainel(C) {
  const vale = nesta(), D = await lerGestao(C); if (!vale()) return; const E = cfg.ler(), h = G.hojeISO(), av = Dia.separar(D, C.nomeTrab), re = refazer(() => telaPainel(C)), din = veValores(), fin = pode('financeiro'), atalhos = `<div class="atalhos"><a class="btn prim" href="#/gestao/novo">+ Novo serviço</a>${fin ? '<button class="btn sec" data-nl="rec">+ Recebimento</button><button class="btn sec" data-nl="desp">+ Despesa</button>' : ''}${podeTarefa() ? '<button class="btn sec" data-nt>+ Tarefa</button>' : ''}</div>`;
  // aparelho sem nada anotado: o painel aparece inteiro, com o começo explicado em cima
  const comeco = Pn.usa(D) || D.atividades.length ? '' : `<section class="cx pn-0"><h2>Do pedido ao pagamento, em um lugar só</h2><ol class="lista-s"><li><b>Anote o pedido.</b> Cada serviço guarda o cliente, a proposta, a vistoria, o laudo e os pagamentos.</li>${pode('precos') ? '<li><b>Monte o preço e a proposta.</b> Em Preços, traga a sua planilha de precificação ou preencha os valores.</li>' : ''}<li><b>Acompanhe.</b> Esta tela resume a situação da empresa: ${pode('caixa') ? 'caixa, mês, ' : ''}propostas, trabalho e pendências.</li></ol>${din ? `<p class="mini">Os valores ficam ${ondeFica()}.</p>` : ''}${online() || !pode('copia') ? '' : '<p class="mini">Já usa o app em outro aparelho? O que está lá não aparece aqui sozinho. <a class="t" href="#/copia">Trazer uma cópia</a></p>'}</section>`;
  const R = Pn.resumo(D, E, av, h), cx = R.areas.find(a => a.k === 'caixa'), resto = R.areas.filter(a => a !== cx), serie = G.serie(D.lancamentos, h.slice(0, 7)), temGraf = serie.some(x => x.rec || x.desp), ano = Cx.resultados(D, h).anos, tp = Pn.porTipo(D, h), mc = tp.maior && cli(tp.maior.id), pct = p => `${Math.round(p * 100)}%`;
  C.app.innerHTML = `${C.topo('Painel da empresa')}<main class="pad gest sit pn">${avisoVersao()}${avisoPrazo()}${comeco}${frase(R)}${veTudo() ? '' : '<p class="mini">Aqui aparece o que foi criado por você ou está no seu nome.</p>'}<div class="sit-o">${olho()}</div>
    <div class="pn-g"><div>${cx ? blocoCaixa(cx) : ''}<div class="pn-l">${resto.map(cartao).join('')}</div>${R.falta.length ? `<p class="mini pn-f">Para o resumo ficar completo, ${listaTxt(R.falta)}. <a class="t" href="#/gestao/situacao">Completar</a></p>` : ''}</div><div>${atalhos}${blocoFazer(av)}</div></div>
    <div class="pn-gr">${!fin ? '' : `<section class="cx"><h2>Recebido e pago <small>6 meses</small></h2>${temGraf ? (oculto() ? escondido : '<div id="gmes"></div>') : '<p class="vazio">O gráfico aparece depois do primeiro pagamento registrado.</p>'}${ano.map(a => `<p class="mini">Em ${a.ano}, entraram ${rs0(a.rec)} e saíram ${rs0(a.desp)}. ${a.res < 0 ? 'Faltaram' : 'Sobraram'} ${rs0(Math.abs(a.res))}.</p>`).join('')}</section>`}
      ${pode('servicos') ? `<section class="cx"><h2>Serviços por etapa</h2><div id="gfun"></div><p class="mini">${din ? 'Quantidade e soma dos valores em cada etapa.' : 'Quantos serviços há em cada etapa.'}</p></section>` : ''}
      ${fin ? `<section class="cx"><h2>De onde veio o dinheiro <small>12 meses</small></h2>${tp.tot ? '<div id="gtipo"></div>' : '<p class="vazio">Quanto cada tipo de serviço trouxe. Aparece depois do primeiro recebimento.</p>'}${mc ? `<p class="mini">${tp.maior.p >= 0.5 ? `⚠ ${tp.maior.p > 0.5 ? 'Mais da metade' : 'Metade'} veio de um cliente só: ${esc(nomeCli(mc))}, com ${pct(tp.maior.p)}.` : `Quem mais pagou: ${esc(nomeCli(mc))}, com ${pct(tp.maior.p)} do total.`}</p>` : ''}</section>` : ''}</div>
    <details class="mais"><summary>Como o app decide o que pede atenção</summary><ul class="lista-s">${REGRAS().map(([t, x]) => `<li><b>${t}:</b> ${x}</li>`).join('')}</ul><p class="mini">O painel usa só o que está anotado no app${veTudo() ? '' : ', e no seu caso só o que você vê'}.</p></details>
    <section class="cx pn-ab"><h2>Ao abrir o app neste aparelho</h2><div class="chips" role="group" aria-label="Tela em que o app abre">${ABRE.map(([k, t]) => `<button type="button" class="chip ${abre() === k ? 'on' : ''}" aria-pressed="${abre() === k}" data-abre="${k}">${t}</button>`).join('')}</div><p class="mini">Vale só aqui. No computador do escritório, pode ser este painel; no celular da vistoria, os laudos.</p></section></main>`;
  const { app } = C, q = s => app.querySelector(s);
  if (q('#gdias')) { const pts = Pn.porDia(cx.pv), m = cx.pv.min, ruim = ['al', 'aten'].includes(cx.tom); linhaDias(q('#gdias'), pts, { fim: cx.pv.fim, marcas: [{ d: h, t: 'hoje' }, ...cx.pv.partes.map(p => ({ d: p.d, t: dm(p.d) }))], min: ruim ? m : null, rotulo: `Caixa dia a dia: hoje, ${G.brl(cx.pv.ini)}; em 90 dias, ${G.brl(cx.pv.partes.at(-1).v)}; o ponto mais baixo é ${G.brl(m.v)}, em ${G.dataBR(m.d)}` }); }
  if (q('#gmes')) colunasMes(q('#gmes'), serie);
  if (q('#gfun')) barras(q('#gfun'), G.ETAPAS.slice(0, 5).map(([k, t]) => { const l = D.servicos.filter(s => s.etapa === k); return { t, v: l.length, r: String(l.length), h: '#/gestao/servicos', x: G.soma(l) ? rs0(G.soma(l)) : '' }; }));
  if (q('#gtipo')) barras(q('#gtipo'), tp.itens.map(x => ({ t: x.t, v: x.v, r: pct(x.p), x: rs0(x.v) })));
  ligarOlho(re); ligarNovos(re); app.querySelectorAll('[data-saldo]').forEach(b => { b.onclick = () => janelaSaldo(C, D, re); });
  app.querySelectorAll('[data-abre]').forEach(b => { b.onclick = () => { LS.setItem(CH, b.dataset.abre); app.querySelectorAll('[data-abre]').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); C.toast(`Neste aparelho, o app abre em ${b.dataset.abre === 'gestao' ? 'Painel da empresa' : b.textContent}.`); }; });
}
