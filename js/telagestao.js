// Telas da gestão: painel, serviços, agenda e financeiro. As regras estão em gestao.js; o novo serviço, em telapedido.js; a ficha do serviço, em telaservico.js.
import * as db from './db.js';
import * as cfg from './config.js';
import * as G from './gestao.js';
import * as R from './clientes.js';
import * as F from './fixas.js';
import * as Dc from './decisoes.js';
import * as Cx from './caixa.js';
import { plural } from './analise.js';
import { esc, campo, area, chips, dinheiro, escolha, chave, ligarCampos, janela } from './campos.js';
import { colunasMes, barras, CORES } from './graficos.js';
import { emAberto, naHora, janelaCobrar } from './cobrar.js';
import { janelaBaixa, janelaNota, camposNota, limparNota, notaPadrao, noCartao } from './receber.js';
import { provaDe, campoProva, ligarProva, fecharProva } from './comprovante.js';
import { janelaFixa, vezes } from './telafixas.js';
import { eventos, choque, diaParado, duraTar, DURAS } from './agenda.js';
import * as Dia from './dia.js';
import * as Pz from './prazo.js';
import { ico, icoAviso } from './icones.js';
import { linkTudo } from './menu.js';
import { nesta, refazer } from './guarda.js';
export { eventos, notaPadrao };

const { cheio } = R;
let C = null, D = null;
export async function lerGestao(ctx) { C = ctx; D = await G.lerTudo(cfg.ler()); D.vistorias = D.vistorias.map(C.normalizar); return D; }
export const cli = id => D.clientes.find(c => c.id === id), serv = id => D.servicos.find(s => s.id === id);
// valores escondidos: para abrir a gestão na frente de outra pessoa
export const oculto = () => localStorage.getItem('fmm-oculta') === '1';
export const rs = n => (oculto() ? 'R$ •••' : G.brl(n)), rs0 = n => (oculto() ? 'R$ •••' : G.brl0(n));
export const olho = () => `<button type="button" class="olho" data-olho aria-pressed="${oculto()}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="2.800"/>${oculto() ? '<path d="M4 20 20 4"/>' : ''}</svg>${oculto() ? 'Mostrar' : 'Esconder'} valores</button>`;
export const ligarOlho = f => { const b = C.$('[data-olho]'); if (b) b.onclick = () => { localStorage.setItem('fmm-oculta', oculto() ? '0' : '1'); f(); }; };
export const quando = n => (n === 0 ? 'hoje' : n === 1 ? 'amanhã' : n === -1 ? 'ontem' : n < 0 ? `há ${-n} dias` : `em ${n} dias`);
export const tile = (t, v, s = '', al = '', h = '') => `<${h ? `a href="${h}"` : 'div'} class="tile"><span>${t}</span><b>${v}</b>${s ? `<small class="${al}">${s}</small>` : ''}</${h ? 'a' : 'div'}>`;

// caixa de hoje e em 90 dias, para o painel e para o Meu dia. Sem o saldo, convida: true mostra o caminho
export function cartaoCaixa(convida = true) {
  if (!D.saldo) return convida ? '<a class="cx caixa-l" href="#/gestao/situacao"><span><b>Situação da empresa</b><small>Informe o saldo do banco e veja até quando o caixa aguenta.</small></span><i aria-hidden="true">›</i></a>' : '';
  const P = G.precos(cfg.ler()), pv = Cx.previsao(D, P), f = Cx.frase(pv, Cx.minimo(D, P)), v = pv.partes.at(-1).v, al = f.tom === 'ok' ? '' : 'al';
  return `<a class="cx caixa-l" href="#/gestao/situacao"><span><small>Caixa hoje</small><b>${rs0(pv.ini)}</b></span><span><small>Em 90 dias, sem vender mais</small><b class="${al}">${al ? '⚠ ' : ''}${rs0(v)}</b></span><i aria-hidden="true">›</i></a>`;
}

// ---------- painel ----------
// com os valores escondidos, o aviso aparece sem o número
export const semValor = t => (oculto() ? t.replace(/R\$\s[\d.,]+/g, 'R$ •••') : t);
export const linhaFaz = a => `<a class="faz ${a.n < 0 ? 'at' : ''}" href="${a.h}"><i>${ico(icoAviso(a))}</i><span><b>${esc(semValor(a.t))}</b><small>${esc(a.s)}</small></span><em>${quando(a.n)}</em></a>`;
// "Fazer agora", junto por assunto. Com pouca coisa, tudo aberto; com muita, só o primeiro assunto
function blocoFazer(x) {
  const gs = Dia.grupos(x.agora), linha = (t, l, k, ab, at = 0) => `<details ${ab ? 'open' : ''}><summary><i>${ico(k, 1.8)}</i><b>${t}</b>${at ? `<em class="al">${at === l.length ? 'em atraso' : `${at} em atraso`}</em>` : ''}</summary>${l.map(linhaFaz).join('')}</details>`;
  return `<h2>Fazer agora <small>${x.agora.length || ''}</small></h2>${gs.length || x.depois.length || x.acomp.length ? `<div class="fazer por-a">${gs.map((g, i) => linha(Dia.frase(g), g.l, Dia.ICONE[g.k], !i || x.agora.length < 7, Dia.atrasados(g.l))).join('')}
    ${x.depois.length ? linha('Próximos dias', x.depois, 'vistoria', false) : ''}${x.acomp.length ? linha('Para acompanhar', x.acomp, 'renovar', false) : ''}</div>` : '<p class="vazio">Nada pendente para os próximos dias.</p>'}
    ${x.agora.length > 1 ? '<a class="btn sec grande" href="#/dia/um">Fazer um por um</a>' : ''}${x.adiados.length ? `<a class="btn link" href="#/dia">${plural(x.adiados.length, 'aviso adiado', 'avisos adiados')}</a>` : ''}`;
}
export async function telaPainel(ctx) {
  const vale = nesta(); await lerGestao(ctx); if (!vale()) return; const h = G.hojeISO(), mes = h.slice(0, 7), M = G.doMes(D.lancamentos, mes), ant = G.doMes(D.lancamentos, G.mesMais(mes, -1)), av = Dia.separar(D, C.nomeTrab), temAv = av.agora.length + av.depois.length + av.acomp.length + av.adiados.length, vazio = !D.servicos.length && !D.lancamentos.length && !D.atividades.length;
  const aRec = D.lancamentos.filter(l => l.tipo === 'rec' && !l.pago && !l.semData), atraso = G.soma(aRec.filter(l => l.venc < h)), prox = aRec.filter(l => l.venc >= h).map(l => l.venc).sort()[0], props = D.servicos.filter(s => s.etapa === 'proposta'), cv = G.conversao(D.servicos), serie = G.serie(D.lancamentos, mes), temGraf = serie.some(x => x.rec || x.desp);
  C.app.innerHTML = `${C.topo('Gestão')}<main class="pad gest">
    <div class="atalhos"><a class="btn prim" href="#/gestao/novo">+ Novo serviço</a><button class="btn sec" data-nl="rec">+ Recebimento</button><button class="btn sec" data-nl="desp">+ Despesa</button><button class="btn sec" data-nt>+ Tarefa</button></div>
    ${vazio ? `<section class="cx"><h2>Do pedido ao pagamento, em um lugar só</h2><ol class="lista-s"><li><b>Anote o pedido.</b> Cada serviço guarda o cliente, a proposta, a vistoria, o laudo e os pagamentos.</li><li><b>Monte o preço e a proposta.</b> Em Preços, traga a sua planilha de precificação ou preencha os valores.</li><li><b>Acompanhe.</b> Esta tela mostra o que fazer hoje, o que falta receber e quais propostas estão sem resposta.</li></ol><p class="mini">Os valores ficam só neste aparelho e na sua cópia de segurança.</p></section>` : `
    <div class="tiles">${tile('Recebido no mês', rs0(M.recebido), `${G.MESES[+G.mesMais(mes, -1).slice(5) - 1]}: ${rs0(ant.recebido)}`, '', '#/gestao/financeiro')}
      ${tile('A receber', rs0(G.soma(aRec)), atraso ? `⚠ ${rs0(atraso)} em atraso` : prox ? `próximo em ${G.dataBR(prox).slice(0, 5)}` : 'nada em aberto', atraso ? 'al' : '', '#/gestao/financeiro')}
      ${tile('Propostas abertas', String(props.length), props.length ? rs0(G.soma(props)) : 'nenhuma', '', '#/gestao/servicos')}
      ${tile('Propostas aceitas', cv.pct === null ? '–' : `${cv.pct}%`, cv.pct === null ? 'sem respostas ainda' : `${cv.sim} de ${cv.sim + cv.nao} em 12 meses`)}</div>
    ${olho()}${cartaoCaixa()}`}
    ${temAv || !vazio ? blocoFazer(av) : ''}
    ${vazio ? '' : `<div class="duas-c"><section class="cx"><h2>Recebido e pago, 6 meses</h2>${temGraf ? (oculto() ? '<p class="vazio">Valores escondidos.</p>' : '<div id="gmes"></div>') : '<p class="vazio">O gráfico aparece depois do primeiro pagamento registrado.</p>'}</section>
      <section class="cx"><h2>Serviços por etapa</h2><div id="gfun"></div><p class="mini">Quantidade e soma dos valores em cada etapa.</p></section></div>`}
  </main>`;
  const { app } = C;
  if (app.querySelector('#gmes')) colunasMes(app.querySelector('#gmes'), serie);
  if (app.querySelector('#gfun')) barras(app.querySelector('#gfun'), G.ETAPAS.slice(0, 5).map(([k, t]) => { const l = D.servicos.filter(s => s.etapa === k); return { t, v: l.length, r: String(l.length), h: '#/gestao/servicos', x: G.soma(l) ? rs0(G.soma(l)) : '' }; }));
  const re = refazer(() => telaPainel(C)); ligarOlho(re); ligarNovos(re);
}
// botões "+ Recebimento", "+ Despesa" e "+ Tarefa"
function ligarNovos(re, x = {}) {
  C.app.querySelectorAll('[data-nl]').forEach(b => { b.onclick = () => janelaLanc(C, D, G.lancNovo({ tipo: b.dataset.nl, cat: b.dataset.nl === 'rec' ? 'Serviços' : '', nf: b.dataset.nl === 'rec' ? notaPadrao() : '', ...x }), re, true); });
  C.app.querySelectorAll('[data-nt]').forEach(b => { b.onclick = () => janelaTarefa(C, D, G.tarefaNova(), re, true); });
}

// ---------- janelas: lançamento e tarefa ----------
const opServ = () => [['', 'Nenhum'], ...[...D.servicos].sort((a, b) => (b.atualizadoEm || '').localeCompare(a.atualizadoEm || '')).map(s => [s.id, [cli(s.clienteId) && R.nomeCli(cli(s.clienteId)), G.nomeServ(s, D.clientes)].filter(Boolean).join('\u00A0· ')])];
// desfaz a parte do cartão de um lançamento: o valor volta ao combinado, sem o que o cliente pagou de taxa
const semCartao = o => { if (o.orig) o.valor = o.orig; for (const k of ['parc', 'meio', 'band', 'taxa', 'txv', 'liq', 'passou', 'orig']) delete o[k]; };
export function janelaLanc(ctx, dados, l, depois, novo = false) {
  C = ctx; D = dados; if (l.doRec) { const pai = D.lancamentos.find(y => y.id === l.doRec); if (pai) l = pai; }   // a taxa do cartão muda junto com o recebimento dela
  const fx = l.fixa ? D.fixas?.find(f => f.id === l.fixa) : null, x = { ...l, foi: !!l.pago, rep: 2, rpt: '' }, pv = provaDe(l), card = noCartao(l); let m;
  const html = () => `${novo && !l.servicoId ? chips(x, 'tipo', 'Tipo', [['rec', 'Recebimento'], ['desp', 'Despesa']], true) : ''}
    ${l.fixa ? `<p class="mini">${fx ? `Conta fixa: ${esc(vezes(fx))}. <button type="button" class="btn link junto" data-fixa>Abrir a conta fixa</button>` : 'Veio de uma conta fixa que foi excluída.'}</p>` : ''}
    <div class="linha2">${dinheiro(x, 'valor', 'Valor')}${campo(x, 'venc', x.tipo === 'rec' ? 'Vence em' : 'Vencimento', '', 'date')}</div>
    ${campo(x, 'desc', 'Descrição', `placeholder="${x.tipo === 'rec' ? 'ex.: entrada do laudo' : 'ex.: ART do serviço'}" autocomplete="off"`)}
    ${escolha(x, 'cat', 'Categoria', [['', 'Escolher'], ...[...new Set([...G.CATS[x.tipo], ...(x.cat ? [x.cat] : [])])].map(c => [c, c])])}
    ${l.fixa || (l.servicoId && novo) ? '' : escolha(x, 'servicoId', 'Serviço ligado', opServ())}
    <div class="chaves">${chave(x, 'foi', x.tipo === 'rec' ? 'Já foi recebido' : 'Já foi pago')}</div>
    ${x.foi && card ? `<div class="cx"><b>Cartão: ${esc(card)}</b><p class="mini">${G.brl(l.valor)} cobrados${l.txv ? `, menos ${G.brl(l.txv)} de taxa` : ''}. Na conta: ${G.brl(l.liq ?? l.valor)}, em ${G.dataBR(l.pago)}.</p><button type="button" class="btn sec" data-card>Mudar parcelas, taxa ou data</button></div>` : x.foi ? `<div class="linha2">${campo({ pago: x.pago || G.hojeISO() }, 'pago', x.tipo === 'rec' ? 'Recebido em' : 'Pago em', '', 'date')}${escolha(x, 'forma', 'Forma', [['', 'Escolher'], ...G.formas(x.forma, x.tipo).map(f => [f, f])])}</div>${x.tipo === 'rec' && x.forma === 'Cartão' ? '<p class="mini">Ao salvar, o app pergunta as parcelas e a taxa.</p>' : ''}` : ''}
    ${x.tipo === 'rec' ? camposNota(x) : ''}
    ${x.foi ? campoProva(pv) : x.tipo === 'desp' ? campoProva(pv, 'Boleto ou nota') : ''}
    ${novo ? `${chips(x, 'rpt', 'Repete', [['', 'Não'], ['n', 'Por alguns meses'], ...(x.tipo === 'desp' && !x.servicoId ? [['f', 'Todo mês, sem data para acabar']] : [])], true)}${x.rpt === 'n' ? `<label class="fld"><span>Quantos meses, contando este</span><input type="number" min="2" max="60" data-rep value="${x.rep}" inputmode="numeric"></label>` : ''}` : ''}
    ${campo(x, 'obs', 'Observação', `placeholder="${x.tipo === 'rec' ? 'ex.: pago pela administradora' : 'ex.: comprada para a obra da Rua A'}"`)}
    ${!novo && emAberto(l) ? '<button type="button" class="btn sec" data-cob>Cobrar por mensagem</button>' : ''}`;
  const montar = () => {
    const f = m.querySelector('.form'), q = s => f.querySelector(s); f.innerHTML = html(); ligarProva(C, f, pv, montar);
    ligarCampos(f, x, k => { if (k === 'foi') { x.pago = x.foi ? x.pago || G.hojeISO() : ''; montar(); } if (k === 'servicoId') { x.clienteId = serv(x.servicoId)?.clienteId || ''; if (novo) montar(); } }, k => {
      if (k === 'tipo') { x.cat = x.tipo === 'rec' ? 'Serviços' : ''; x.nf = x.tipo === 'rec' ? notaPadrao() : ''; montar(); } if (k === 'nf') { if (x.nf === 'ok') x.nfData ||= G.hojeISO(); montar(); } if (k === 'forma' && x.tipo === 'rec') montar();
      if (k === 'rpt') { if (x.rpt !== 'f') return montar(); m.remove(); janelaFixa(C, D, { desc: x.desc, cat: x.cat, valor: x.valor, pri: x.venc, obs: x.obs }, depois, true); } });   // sem data para acabar: é uma conta fixa, com janela própria
    if (q('[data-cob]')) q('[data-cob]').onclick = () => { m.remove(); janelaCobrar(C, D, l, depois); }; if (q('[data-card]')) q('[data-card]').onclick = () => { m.remove(); janelaBaixa(C, D, l, depois); }; if (q('[data-fixa]')) q('[data-fixa]').onclick = () => { m.remove(); janelaFixa(C, D, fx, depois); };
    const r = q('[data-rep]'); if (r) r.oninput = () => { x.rep = Math.max(1, Math.min(60, Math.round(G.num(r.value)) || 1)); };
  };
  const irmaos = l.serie ? D.lancamentos.filter(y => y.serie === l.serie && !y.pago && y.venc > l.venc) : [];   // os próximos, ainda em aberto, de um lançamento que se repete
  const apagar = () => { const so = async ls => { for (const y of ls) await G.excluirLanc(y); C.toast(plural(ls.length, 'lançamento excluído', 'lançamentos excluídos')); depois(); };
    if (fx) return C.modal(`<h2>Excluir a despesa de ${G.nomeMes(F.mesDe(l))}?</h2><p>Ela vem da conta fixa "${esc(fx.desc)}".</p>`, [{ t: 'Só este mês', f: () => so([l]) }, { t: 'Encerrar a conta', perigo: true, f: async () => { const M = F.mesDe(l); await F.encerrar(fx, G.mesMais(M, -1), D.lancamentos); await so([l]); } }, { t: 'Cancelar', f: () => {} }]);
    if (irmaos.length) return C.modal(`<h2>Excluir este lançamento?</h2><p>Ele se repete todo mês. Há mais ${plural(irmaos.length, 'lançamento em aberto', 'lançamentos em aberto')} depois dele.</p>`, [{ t: 'Só este', f: () => so([l]) }, { t: 'Este e os próximos', perigo: true, f: () => so([l, ...irmaos]) }, { t: 'Cancelar', f: () => {} }]);
    C.confirmar(`Excluir "${l.desc || G.brl(l.valor)}"?`, 'Excluir', () => so([l])); };
  m = janela(C, novo ? (x.tipo === 'rec' ? 'Novo recebimento' : 'Nova despesa') : x.tipo === 'rec' ? 'Recebimento' : 'Despesa', html(), async () => {
    if (!(x.valor > 0)) { C.toast('Informe o valor.'); return false; } if (!x.venc) { C.toast('Informe a data de vencimento.'); return false; }
    const { foi, rep: vezesRep, rpt, ...o } = x, rep = rpt === 'n' ? vezesRep : 1; limparNota(o); o.pago = foi ? o.pago || G.hojeISO() : ''; if (o.pago) delete o.semData; o.valor = G.r2(o.valor); const s = serv(o.servicoId); if (s) o.clienteId = s.clienteId;
    if (card) { if (!foi) { const v = o.valor; semCartao(o); if (v !== l.valor) o.valor = v; } else if (o.valor !== l.valor) { o.txv = G.r2(o.valor * (o.taxa || 0)); o.liq = G.r2(o.valor - o.txv); delete o.orig; } }
    if (!foi && o.tipo === 'rec') { pv.novo = null; pv.tem = null; } const limpa = await fecharProva(C, o, pv); if (!limpa) return false;
    // recebido no cartão: fica em aberto até a segunda janela, que pergunta as parcelas, a taxa e o dia em que o dinheiro cai
    if (foi && !card && o.tipo === 'rec' && o.forma === 'Cartão' && rep < 2) { const em = o.pago; o.pago = ''; await G.gravarLanc(o); await limpa(); const i = D.lancamentos.findIndex(y => y.id === o.id); if (i < 0) D.lancamentos.push(o); else D.lancamentos[i] = o; await depois(); const vivo = D.lancamentos.find(y => y.id === o.id) || o; janelaBaixa(C, D, vivo, depois, { forma: 'Cartão', em }); return; }
    if (fx) {   // despesa de uma conta fixa: o que mudou vale só para este mês ou deste mês em diante
      const M = F.mesDe(l), so = async () => { await G.gravarLanc(o); await limpa(); depois(); }, dia = o.venc !== l.venc && o.venc.slice(0, 7) === M ? { dia: +o.venc.slice(8) } : {};
      if (o.valor === l.valor && o.desc === l.desc && o.cat === l.cat && o.venc === l.venc) return void await so();
      C.modal(`<h2>Mudar também os próximos meses?</h2><p>Esta despesa vem de uma conta fixa.</p>`, [{ t: 'Só este mês', f: so }, { t: 'Deste mês em diante', prim: true, f: async () => { Object.assign(fx, { desc: o.desc, cat: o.cat }); await F.mudarDe(fx, M, { valor: o.valor, ...dia }, D.lancamentos); await so(); } }]).onclick = null; return;
    }
    if (rep > 1) { const { prova, pgEm, ...b } = o; o.serie = b.serie = o.id; await G.gravarLanc(o); for (let i = 1; i < rep; i++) await G.gravarLanc({ ...b, id: db.uid() + i, venc: G.maisMeses(o.venc, i), pago: '', ...(o.nf === 'ok' ? { nf: 'emitir', nfNum: '', nfData: '' } : {}) }); C.toast(`${rep} lançamentos criados, um por mês.`); } else await G.gravarLanc(o);
    await limpa();
    // o que mudou vai também para os próximos, se a pessoa quiser. Descrição só quando é igual em todos ("Mensalidade 3 de 12" não é)
    const mud = novo ? [] : ['valor', 'desc', 'cat', 'servicoId', 'clienteId', 'venc'].filter(k => (l[k] || '') !== (o[k] || '') && (k !== 'desc' || irmaos.every(y => y.desc === l.desc)));
    const mes = d => +d.slice(0, 4) * 12 + +d.slice(5, 7), novoVal = (y, k) => (k === 'venc' ? G.maisMeses(o.venc, mes(y.venc) - mes(l.venc)) : o[k]);
    if (mud.length && irmaos.length) C.modal(`<h2>Mudar também os próximos?</h2><p>Este lançamento se repete todo mês. Há mais ${plural(irmaos.length, 'lançamento em aberto', 'lançamentos em aberto')} depois dele.</p>`, [{ t: 'Só este', f: depois }, { t: 'Mudar os próximos', prim: true, f: async () => { for (const y of irmaos) await db.gravar('lancamentos', { ...y, ...Object.fromEntries(mud.map(k => [k, novoVal(y, k)])) }); C.toast(`${plural(irmaos.length + 1, 'lançamento mudado', 'lançamentos mudados')}.`); depois(); } }]); else depois(); }, novo ? {} : { outro: { t: 'Excluir', f: apagar } });
  montar(); if (novo) setTimeout(() => m.querySelector('[data-f="valor"]')?.focus(), 80); return m;
}
// baixa rápida: recebido ou pago hoje
export const darBaixa = (ctx, dados, l, depois) => { C = ctx; D = dados; return janelaBaixa(ctx, dados, l, depois); };
// o que já está marcado para o mesmo dia. No mesmo horário, o aviso é forte; no resto do dia, é só informação
export function avisoChoque(dados, x) {
  const k = choque(dados, x), dia = diaParado(x.data), l = e => `<li>${e.hora ? `${esc(e.hora)}: ` : ''}<a class="t" href="${e.h}">${esc(e.t)}</a>${e.s ? `, ${esc(e.s)}` : ''}</li>`;
  return { bate: k.bate.length, html: `${k.bate.length ? `<div class="aviso forte"><b>Já existe compromisso neste horário:</b><ul class="lista-s">${k.bate.map(l).join('')}</ul></div>` : ''}${k.dia.length ? `<div class="mini">${k.bate.length ? 'Também' : 'Já marcado'} neste dia:<ul class="lista-s">${k.dia.map(l).join('')}</ul></div>` : ''}${dia ? `<p class="mini">${dia}</p>` : ''}` };
}
export function janelaTarefa(ctx, dados, a, depois, novo = false) {
  C = ctx; D = dados; const x = { ...a }, eq = cfg.ler().engenheiros.filter(e => cheio(e.nome)); let m;
  const dur = () => (x.hora ? escolha({ dur: duraTar(x) }, 'dur', 'Duração', DURAS) : '');
  const html = () => `${chips(x, 'tipo', 'Tipo', G.TAREFAS.map(t => [t, t]), true)}${campo(x, 'titulo', 'O que fazer', `placeholder="${esc(x.tipo && x.tipo !== 'Outra' ? x.tipo : 'ex.: conferir as fotos do laudo')}" autocomplete="off"`)}<div class="linha2">${campo(x, 'data', 'Data', '', 'date')}${campo(x, 'hora', 'Hora (opcional)', '', 'time')}</div><div data-dur>${dur()}</div><div data-chq role="status"></div>
    ${a.servicoId && novo ? '' : escolha(x, 'servicoId', 'Serviço ligado', opServ())}${eq.length > 1 ? escolha(x, 'quem', 'Quem faz', [['', 'Não definido'], ...eq.map(e => [e.id, e.nome])]) : ''}${area(x, 'obs', 'Observação', 'placeholder="ex.: levar a escada; portaria pede documento"')}`;
  const chq = () => { const b = m.querySelector('[data-chq]'), c = x.data && (x.hora || x.tipo === 'Visita') ? avisoChoque(D, { data: x.data, hora: x.hora, id: a.id, quem: x.quem, min: duraTar(x) }) : { bate: 0, html: '' }; b.innerHTML = c.html; m.querySelector('.mbot .prim').textContent = c.bate ? 'Marcar assim mesmo' : 'Salvar'; };
  // a duração só aparece com hora marcada. Ela começa pela do tipo de tarefa e muda junto com ele, até a pessoa escolher outra
  const ligDur = () => { const s = m.querySelector('[data-dur] select'); if (s) s.onchange = () => { x.dur = +s.value; chq(); }; };
  const montar = () => { const f = m.querySelector('.form'); f.innerHTML = html(); ligarCampos(f, x, k => { if (k === 'servicoId') x.clienteId = serv(x.servicoId)?.clienteId || ''; if (k === 'hora') { const d = f.querySelector('[data-dur]'); if (!!x.hora !== !!d.firstElementChild) { d.innerHTML = dur(); ligDur(); } } if (['data', 'hora', 'quem'].includes(k)) chq(); }, k => { if (k === 'tipo') montar(); }); ligDur(); chq(); };
  m = janela(C, novo ? 'Nova tarefa' : 'Tarefa', html(), async () => { if (!x.hora) delete x.dur; if (!cheio(x.titulo)) x.titulo = x.tipo === 'Outra' ? '' : x.tipo; if (!cheio(x.titulo)) { C.toast('Escreva o que fazer.'); return false; } await db.gravar('atividades', x); depois(); },
    novo ? {} : { outro: { t: 'Excluir', f: () => C.confirmar(`Excluir a tarefa "${x.titulo}"?`, 'Excluir', async () => { await db.excluir('atividades', a.id); depois(); }) } });
  montar();
}
export const linhaTarefa = (a, semCli = false) => { const c = semCli === true ? null : cli(a.clienteId), n = a.data ? G.entre(G.hojeISO(), a.data) : null; return `<div class="tar ${a.feitoEm ? 'ok' : n !== null && n < 0 ? 'at' : ''}"><button type="button" class="tar-c" data-tf="${a.id}" aria-label="${a.feitoEm ? 'Reabrir' : 'Marcar como feita'}: ${esc(a.titulo)}">${a.feitoEm ? '✓' : ''}</button><button type="button" class="tar-t" data-te="${a.id}"><b>${esc(a.titulo || a.tipo)}</b><small>${esc([a.data ? `${G.dataBR(a.data).slice(0, 5)}${a.hora ? ` às ${a.hora}` : ''}${a.feitoEm ? '' : ` · ${quando(n)}`}` : 'sem data', c && R.nomeCli(c)].filter(Boolean).join('\u00A0· '))}</small></button></div>`; };
export function ligarTarefas(re, cx = C.app) {
  cx.querySelectorAll('[data-tf]').forEach(b => { b.onclick = async () => { const a = D.atividades.find(x => x.id === b.dataset.tf); a.feitoEm = a.feitoEm ? '' : G.hojeISO(); await db.gravar('atividades', a); re(); }; });
  cx.querySelectorAll('[data-te]').forEach(b => { b.onclick = () => janelaTarefa(C, D, D.atividades.find(x => x.id === b.dataset.te), re); });
}

// ---------- lista de serviços ----------
export const cartaoServ = (s, av = []) => { const c = cli(s.clienteId), e = c?.edifs.find(x => x.id === s.edId), a = av.find(x => x.sid === s.id), r = G.resumoServ(s, D.lancamentos);
  const info = a ? `<b class="t">${esc(semValor(a.t))}</b> · ${quando(a.n)}` : s.etapa === 'proposta' && s.validade ? `proposta vale até ${G.dataBR(s.validade).slice(0, 5)}` : s.etapa === 'fim' ? `concluído em ${G.dataBR(s.fimEm)}` : s.etapa === 'perdido' ? esc([`em ${G.dataBR(s.perdidoEm)}`, s.motivo.toLowerCase()].filter(Boolean).join(': ')) : s.entrega && ['fechado', 'execucao'].includes(s.etapa) ? `entregar até ${G.dataBR(s.entrega).slice(0, 5)}` : '';
  return `<a class="cartao srv" href="#/s/${s.id}"><span class="mini t">${esc(G.tipoServ(s.tipo).t)}</span><b>${esc(c ? R.nomeCli(c) : 'Cliente não informado')}</b>${e && R.nomeEd(e) !== (c && R.nomeCli(c)) || cheio(s.titulo) ? `<span>${esc([s.titulo, e && R.nomeEd(e) !== R.nomeCli(c) ? R.nomeEd(e) : ''].filter(cheio).join('\u00A0· '))}</span>` : ''}<span class="srv-v">${s.valor ? `${rs0(s.valor)}${G.tipoServ(s.tipo).mensal ? ' por mês' : ''}` : 'sem valor'}${s.numero ? ` <small>proposta ${esc(s.numero)}</small>` : ''}${s.etapa === 'entregue' && r.falta ? ` <small>falta ${rs0(r.falta)}</small>` : ''}</span>${info ? `<span class="mini">${info}</span>` : ''}</a>`; };
// além do grupo (em aberto, concluídos, não fecharam): tipo, quem cuida e período. origem, motivo e "sem horas" vêm da tela Decisões
const SEM = { tipo: '', quem: '', per: '', origem: '', motivo: '', sem: '', de: '' }; let filtro = { ...SEM }, filtAb = false;
export function filtrarServicos(x) { filtro = { ...SEM, ...x }; sessionStorage.setItem('fmm-filtro-serv', x.motivo ? 'perdido' : 'todos'); }
const PERS = [['', 'Qualquer período'], ['mes', 'Neste mês'], ['3', 'Últimos 3 meses'], ['12', 'Últimos 12 meses'], ['ano', 'Neste ano']], desdeDe = (p, h) => ({ mes: `${h.slice(0, 7)}-01`, 3: G.maisMeses(h, -3), 12: G.maisMeses(h, -12), ano: `${h.slice(0, 4)}-01-01` }[p] || '');
// a data que vale para o período: quando concluiu, quando deixou de fechar ou quando o pedido chegou
const dataDo = s => (s.etapa === 'fim' ? s.fimEm : s.etapa === 'perdido' ? s.perdidoEm : '') || G.diaDe(s.criadoEm || '');
export async function telaServicos(ctx) {
  const vale = nesta(); await lerGestao(ctx); if (!vale()) return; const av = G.avisos(D), h = G.hojeISO(), { app, $ } = C, l = [...D.servicos].sort((a, b) => (b.atualizadoEm || '').localeCompare(a.atualizadoEm || '')), eq = cfg.ler().engenheiros.filter(e => cheio(e.nome)), F2 = filtro, deDec = F2.origem || F2.motivo || F2.sem, GR = [['aberto', 'Em aberto', G.aberto], ['fim', 'Concluídos', s => s.etapa === 'fim'], ['perdido', 'Não fecharam', s => s.etapa === 'perdido'], ['todos', 'Todos', () => true]];
  let f = sessionStorage.getItem('fmm-filtro-serv') || 'aberto', busca = '';
  const passa = s => (!F2.tipo || s.tipo === F2.tipo) && (!F2.quem || (F2.quem === '-' ? !eq.some(e => e.id === s.resp) : s.resp === F2.quem)) && (!F2.per || dataDo(s) >= desdeDe(F2.per, h)) && (!F2.origem || (Dc.respondido(s, F2.de) && Dc.origemDo(s) === F2.origem)) && (!F2.motivo || (Dc.perdido(s, F2.de) && Dc.motivoDo(s) === F2.motivo)) && (!F2.sem || (!!Dc.entregou(s) && Dc.entregou(s) >= F2.de && !G.tipoServ(s.tipo).mensal && !G.horasDe(s) && !s.semHoras)), base = l.filter(passa), conta = g => base.filter(g[2]).length;
  if (!GR.some(g => g[0] === f && (g[0] === 'todos' ? deDec : l.some(g[2])))) f = 'aberto';
  const grupos = GR.filter(g => g[0] !== 'todos' && l.some(g[2])), ligados = [F2.tipo, F2.quem, F2.per].filter(Boolean).length, tipos = G.SERVICOS.filter(t => l.some(s => s.tipo === t.id)), comResp = eq.length > 1 || l.some(s => s.resp), sel = (id, k, rot, ops) => `<select class="chip ${F2[k] ? 'on' : ''}" id="${id}" aria-label="${rot}">${ops.map(([v, t]) => `<option value="${esc(v)}" ${F2[k] === v ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
  app.innerHTML = `${C.topo('Serviços')}<main class="pad gest larga"><a class="btn prim grande" href="#/gestao/novo">+ Novo serviço</a>
    ${l.length > 3 ? '<input class="txt-in" id="busca" type="search" placeholder="Cliente, endereço ou nº" aria-label="Procurar serviço por cliente, endereço ou número da proposta">' : ''}
    ${deDec ? `<div class="chips filtros"><button type="button" class="chip on" data-tirar>${esc(F2.origem ? `Origem: ${F2.origem}` : F2.motivo ? `Não fecharam: ${F2.motivo}` : 'Entregues sem horas')}${F2.de ? ' <small>12 meses</small>' : ''} ×</button></div>` : grupos.length > 1 || l.length > 3 ? `<div class="chips filtros">${grupos.length > 1 ? grupos.map(g => `<button class="chip ${f === g[0] ? 'on' : ''}" data-gr="${g[0]}">${g[1]} <small>${conta(g)}</small></button>`).join('') : ''}${l.length > 3 ? `<button type="button" class="chip bt-filt ${ligados ? 'on' : ''}" aria-expanded="${filtAb || !!ligados}" aria-controls="self">Filtros${ligados ? ` <small>${ligados}</small>` : ''}</button>` : ''}</div>` : ''}
    ${!deDec && l.length > 3 ? `<div class="chips filtros sel-f ${filtAb || ligados ? '' : 'sel-x'}" id="self">${tipos.length > 1 ? sel('ftipos', 'tipo', 'Tipo de serviço', [['', 'Todos os tipos'], ...tipos.map(t => [t.id, t.c])]) : ''}${comResp ? sel('fquem', 'quem', 'Quem cuida', [['', 'Toda a equipe'], ...eq.map(e => [e.id, e.nome]), ['-', 'Sem responsável']]) : ''}${sel('fper', 'per', 'Período', PERS)}${ligados ? '<button type="button" class="btn link" data-limpa>Limpar</button>' : ''}</div>` : ''}${l.length ? olho() : ''}<div id="carga"></div><div id="srvs"></div><div id="tudo" hidden>${linkTudo}</div></main>`;
  const txt = s => { const c = cli(s.clienteId), e = c?.edifs.find(x => x.id === s.edId); return R.simples([G.tipoServ(s.tipo).t, s.titulo, s.numero, c?.nome, e?.nome, e?.unidade, e?.endereco, ...(c?.contatos || []).map(k => k.nome)].join(' ')); };
  const des = () => { const ps = R.simples(busca).split(' ').filter(Boolean), v = base.filter(s => GR.find(g => g[0] === f)[2](s) && ps.every(p => txt(s).includes(p))), filtrado = F2.tipo || F2.quem || F2.per; $('#tudo').hidden = !ps.length; if ($('#carga')) $('#carga').hidden = f !== 'aberto' || !!ps.length;
    $('#srvs').innerHTML = !v.length ? `<p class="vazio">${filtrado ? 'Nenhum serviço com esses filtros.' : l.length ? 'Nenhum serviço aqui.' : 'Nenhum serviço ainda. Comece pelo próximo pedido de cliente.'}</p>${filtrado ? '<button type="button" class="btn sec" data-limpa>Limpar os filtros</button>' : ''}` : f !== 'aberto' ? `<div class="lista grade">${v.map(s => cartaoServ(s, av)).join('')}</div>`
      : `<div class="quadro">${G.ETAPAS.slice(0, 5).map(([k, t, d]) => { const x = v.filter(s => s.etapa === k); return `<section class="${x.length ? '' : 'sem'}"><h2>${t} <small>${x.length}</small></h2><p class="mini">${G.soma(x) ? rs0(G.soma(x)) : d}</p>${x.map(s => cartaoServ(s, av)).join('')}</section>`; }).join('')}</div>`;
    app.querySelectorAll('[data-limpa]').forEach(b => { b.onclick = () => { filtro = { ...SEM }; re(); }; }); };
  const re = refazer(() => telaServicos(C)), muda = (id, k) => { const e = $(id); if (e) e.onchange = () => { filtro = { ...filtro, [k]: e.value }; re(); }; };
  des(); app.querySelectorAll('[data-gr]').forEach(b => { b.onclick = () => { f = b.dataset.gr; sessionStorage.setItem('fmm-filtro-serv', f); app.querySelectorAll('[data-gr]').forEach(x => x.classList.toggle('on', x === b)); des(); }; });
  const bf = app.querySelector('.bt-filt'); if (bf) bf.onclick = () => { filtAb = $('#self').classList.toggle('sel-x') === false; bf.setAttribute('aria-expanded', filtAb); };   // no computador, os três ficam sempre à vista
  muda('#ftipos', 'tipo'); muda('#fquem', 'quem'); muda('#fper', 'per'); const t = app.querySelector('[data-tirar]'); if (t) t.onclick = () => { filtro = { ...SEM }; sessionStorage.setItem('fmm-filtro-serv', 'aberto'); re(); };
  if ($('#busca')) $('#busca').oninput = e => { busca = e.target.value; des(); }; ligarOlho(re);
  if (!deDec && eq.length > 1) blocoCarga($('#carga'), Pz.carga(D, cfg.ler(), h), F2.quem, id => { filtro = { ...filtro, quem: filtro.quem === id ? '' : id }; re(); });
}
// quem está com o quê. Tocar em uma pessoa mostra só os serviços dela; tocar de novo volta a mostrar todos
let cargaAb = false;
function blocoCarga(cx, l, quem, escolher) {
  const max = Math.max(1, ...l.map(x => x.falta)), tot = G.soma(l, x => x.falta); if (!l.some(x => x.n || x.tar)) return;
  const linha = x => [x.n ? plural(x.n, 'serviço em andamento', 'serviços em andamento') : 'nenhum serviço em andamento', x.tar && plural(x.tar, 'tarefa', 'tarefas'), x.prazo && `próximo prazo ${G.dataBR(x.prazo).slice(0, 5)}`].filter(Boolean).join('\u00A0· ');
  cx.innerHTML = `<details class="mais" ${cargaAb ? 'open' : ''}><summary>Carga de cada um${tot ? ` <small>faltam ${G.n1(tot)} h de laudo</small>` : ''}</summary><div class="cgs">${l.map(x => `<button type="button" class="cg ${quem === (x.id || '-') ? 'on' : ''}" data-cg="${esc(x.id || '-')}" aria-pressed="${quem === (x.id || '-')}"><span class="cg-t"><b>${esc(x.nome)}</b><span>${x.falta ? `${G.n1(x.falta)} h` : x.sem ? 'horas a definir' : '0 h'}</span></span><span class="cg-b" aria-hidden="true"><i style="width:${Math.round((100 * x.falta) / max)}%"></i></span><small>${linha(x)}</small>${x.atraso ? `<small class="cg-a">⚠ ${plural(x.atraso, 'prazo vencido', 'prazos vencidos')}</small>` : ''}</button>`).join('')}</div>${l.some(x => x.sem) ? '<p class="mini">Serviço sem horas previstas não entra na soma. As horas vêm da proposta ou da tabela de preços.</p>' : ''}</details>`;
  cx.firstChild.ontoggle = e => { cargaAb = e.target.open; }; cx.querySelectorAll('[data-cg]').forEach(b => { b.onclick = () => escolher(b.dataset.cg); });
}

// ---------- agenda ----------
// leva para o calendário do aparelho, tudo ou um compromisso só. l: o que vem de eventos() ou de tarefaEv()
const tarefaEv = a => ({ id: a.id, t: [a.titulo || a.tipo, cli(a.clienteId) && R.nomeCli(cli(a.clienteId))].filter(Boolean).join(' · '), data: a.data, hora: a.hora, min: duraTar(a), obs: a.obs });
export function paraCalendario(ctx, dados, l) {
  C = ctx; D = dados; const h = G.hojeISO(), v = l.filter(e => e.data >= h).map(e => (e.s ? { ...e, t: `${e.t}: ${e.s}`, obs: cheio(e.tel) ? `Contato: ${e.tel}` : '' } : e)); if (!v.length) return C.toast('Não há nada marcado daqui para a frente.');
  C.entregar(G.ics(v), l.length === 1 ? `${`${G.dataBR(v[0].data).slice(0, 5).replace('/', '-')} ${v[0].t}`.replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').slice(0, 90).trim()}.ics` : `Agenda FMM ${h}.ics`);
}
const botCal = (id, t) => `<button type="button" class="tar-k" data-cal="${id}" aria-label="Levar para o calendário: ${esc(t)}" title="Levar para o calendário"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11V6H4v14h8M4 10h16M8 3v5M16 3v5M18 15v6M15 18h6"/></svg></button>`;
// a agenda em lista. A da semana fica em telasemana.js, que abre uma ou outra
export async function telaLista(ctx) {
  const vale = nesta(); await lerGestao(ctx); if (!vale()) return; const h = G.hojeISO(), re = refazer(() => telaLista(C)), tar = D.atividades.filter(a => !a.feitoEm), ev = eventos(D, h), feitas = D.atividades.filter(a => a.feitoEm).sort((a, b) => b.feitoEm.localeCompare(a.feitoEm)).slice(0, 30);
  const junto = x => (x.data >= h && x.hora && choque(D, x).bate.length ? '<em class="junto">⚠ no mesmo horário de outro compromisso</em>' : '');   // dois compromissos que se encontram aparecem marcados nos dois
  const itens = [...tar.map(a => ({ d: a.data || '9', hr: a.hora || '99', x: (y => y.replace(/<\/small><\/button>/, `</small>${junto({ id: a.id, data: a.data, hora: a.hora, quem: a.quem, min: duraTar(a) })}</button>`))(a.data >= h ? linhaTarefa(a).replace(/<\/div>$/, `${botCal(a.id, a.titulo || a.tipo)}</div>`) : linhaTarefa(a)) })), ...ev.map(e => ({ d: e.data, hr: e.hora || '00', x: `<div class="tar ev ${e.data < h ? 'at' : ''}"><a class="tar-l" href="${e.h}"><i class="tar-c">${ico(e.k || 'vistoria', 2)}</i><span class="tar-t"><b>${esc(e.t)}${e.hora ? ` às ${esc(e.hora)}` : ''}</b><small>${esc([`${G.dataBR(e.data).slice(0, 5)} · ${quando(G.entre(h, e.data))}`, e.s].join('\u00A0· '))}</small>${e.k ? '' : junto(e)}</span></a>${e.data >= h ? botCal(e.id, `${e.t}, ${e.s}`) : ''}</div>` }))].sort((a, b) => a.d.localeCompare(b.d) || a.hr.localeCompare(b.hr));
  const S = [['Atrasadas', d => d < h], ['Hoje', d => d === h], ['Próximos 7 dias', d => d > h && d <= G.maisDias(h, 7)], ['Depois', d => d > G.maisDias(h, 7) && d !== '9'], ['Sem data', d => d === '9']];
  C.app.innerHTML = `${C.topo('Agenda')}<main class="pad gest"><nav class="visoes" aria-label="Como ver a agenda"><a href="#/gestao/agenda/semana">Semana</a><a href="#/gestao/agenda/lista" class="on" aria-current="page">Lista</a></nav><button class="btn prim grande" data-nt>+ Nova tarefa</button>
    ${S.map(([t, f]) => { const l = itens.filter(i => f(i.d)); return l.length ? `<h2 class="${t === 'Atrasadas' ? 'al' : ''}">${t} <small>${l.length}</small></h2><div class="tars">${l.map(i => i.x).join('')}</div>` : ''; }).join('') || '<p class="vazio">Nada marcado. Vistorias, visitas, prazos de entrega e demandas da assessoria aparecem aqui sozinhos.</p>'}
    ${itens.length ? '<button class="btn sec grande" id="aics">Levar tudo para o calendário do aparelho</button><p class="mini">O app gera um arquivo de calendário com o que está marcado daqui para a frente. Abra o arquivo para incluir no Google Agenda, no calendário do iPhone ou no Outlook. Para levar um compromisso só, use o botão ao lado dele. Se algo mudar aqui, leve de novo.</p><p class="mini">O lembrete toca um dia e uma hora antes; no que não tem hora, às 9 h da véspera e às 9 h do dia. Alguns calendários, como o Google Agenda, podem usar no lugar o aviso padrão da sua conta: confira no primeiro que levar.</p>' : ''}
    ${feitas.length ? `<details class="mais"><summary>Feitas <small>as últimas ${feitas.length}</small></summary><div class="tars">${feitas.map(linhaTarefa).join('')}</div></details>` : ''}</main>`;
  ligarNovos(re); ligarTarefas(re);
  const levar = [...ev, ...tar.filter(a => a.data).map(tarefaEv)];
  if (C.$('#aics')) C.$('#aics').onclick = () => paraCalendario(C, D, levar);
  C.app.querySelectorAll('[data-cal]').forEach(b => { b.onclick = () => paraCalendario(C, D, levar.filter(e => e.id === b.dataset.cal)); });
}

// ---------- financeiro ----------
export const linhaLanc = (l, h = G.hojeISO(), semCli = false) => { const e = G.estado(l, h), c = !semCli && cli(l.clienteId), d = l.pago || (l.semData ? '' : l.venc), cb = naHora(l, h), card = noCartao(l); return `<div class="lan ${e} ${l.tipo}${cb ? ' cb' : ''}"><button type="button" class="lan-t" data-le="${l.id}"><b>${esc(l.desc || l.cat || (l.tipo === 'rec' ? 'Recebimento' : 'Despesa'))}</b><small>${esc([e === 'pago' ? (d ? `${l.tipo === 'rec' ? (card && d > h ? 'cai' : 'recebido') : l.doRec ? 'descontada' : 'pago'} em ${G.dataBR(d).slice(0, 5)}${l.forma && !l.doRec ? `, ${l.forma}${l.parc > 1 && card ? ` ${l.parc}×` : ''}` : ''}` : 'sem data') : `${l.auto ? 'débito automático em' : 'vence'} ${G.dataBR(d).slice(0, 5)}${e === 'atraso' ? ` · ${quando(G.entre(h, d))}` : ''}`, l.fixa && 'conta fixa', l.prova && 'com comprovante', e !== 'pago' && l.cobr?.length && `cobrado em ${G.dataBR(l.cobr.at(-1)).slice(0, 5)}`, l.nf === 'ok' ? `nota ${l.nfNum || 'emitida'}` : l.nf === 'emitir' && 'nota a emitir', c && R.nomeCli(c), !c && l.tipo === 'desp' ? l.cat : ''].filter(Boolean).join('\u00A0· '))}</small></button><span class="lan-v">${l.tipo === 'desp' ? '−' : ''}${rs(l.valor)}</span>${e === 'pago' ? `<i class="lan-ok" aria-label="${l.tipo === 'rec' ? 'recebido' : 'pago'}">✓</i>` : `<span class="lan-b">${cb ? `<button type="button" class="btn sec mini-btn" data-lk="${l.id}">Cobrar</button>` : ''}${l.auto ? '' : `<button type="button" class="btn sec mini-btn" data-lb="${l.id}">${l.tipo === 'rec' ? 'Recebi' : 'Paguei'}</button>`}</span>`}</div>`; };
// recebimento com a nota por emitir
const linhaNota = l => { const c = cli(l.clienteId); return `<div class="lan cb"><button type="button" class="lan-t" data-le="${l.id}"><b>${esc(l.desc || l.cat || 'Recebimento')}</b><small>${esc([l.pago ? `recebido em ${G.dataBR(l.pago).slice(0, 5)}` : `vence ${G.dataBR(l.venc).slice(0, 5)}`, c && R.nomeCli(c)].filter(Boolean).join('\u00A0· '))}</small></button><span class="lan-v">${rs(l.valor)}</span><span class="lan-b"><button type="button" class="btn sec mini-btn" data-ln="${l.id}">Emitida</button></span></div>`; };
export function ligarLancs(re, cx = C.app) {
  cx.querySelectorAll('[data-le]').forEach(b => { b.onclick = () => janelaLanc(C, D, D.lancamentos.find(l => l.id === b.dataset.le), re); });
  cx.querySelectorAll('[data-lb]').forEach(b => { b.onclick = () => darBaixa(C, D, D.lancamentos.find(l => l.id === b.dataset.lb), re); });
  cx.querySelectorAll('[data-lk]').forEach(b => { b.onclick = () => janelaCobrar(C, D, D.lancamentos.find(l => l.id === b.dataset.lk), re); });
  cx.querySelectorAll('[data-ln]').forEach(b => { b.onclick = () => janelaNota(C, D, D.lancamentos.find(l => l.id === b.dataset.ln), re); });
}
let filtroFin = '';
export async function telaFinanceiro(ctx, mes) {
  const vale = nesta(); await lerGestao(ctx); if (!vale()) return; const h = G.hojeISO(); mes = /^\d{4}-\d{2}$/.test(mes || '') ? mes : h.slice(0, 7); const M = G.doMes(D.lancamentos, mes, h), re = refazer(() => telaFinanceiro(C, mes)), dia = l => l.pago || l.venc, semD = D.lancamentos.filter(l => l.semData && !l.pago), semNota = D.lancamentos.filter(l => l.nf === 'emitir').sort((a, b) => dia(a).localeCompare(dia(b))), notas = semNota.filter(l => l.pago || l.venc.slice(0, 7) <= h.slice(0, 7)), notasF = semNota.length - notas.length;   // as de meses à frente só são contadas
  const l = M.l.filter(x => !filtroFin || x.tipo === filtroFin).sort((a, b) => !!a.pago - !!b.pago || dia(a).localeCompare(dia(b))), velhos = M.velhos.filter(x => !filtroFin || x.tipo === filtroFin).sort((a, b) => a.venc.localeCompare(b.venc)), cats = G.porGrupo(M.l.filter(x => x.tipo === 'desp'), x => x.cat), ir = n => `#/gestao/financeiro/${G.mesMais(mes, n)}`;
  C.app.innerHTML = `${C.topo('Financeiro')}<main class="pad gest"><nav class="mes" aria-label="Mês"><a href="${ir(-1)}" aria-label="Mês anterior">‹</a><b>${G.nomeMes(mes)}</b><a href="${ir(1)}" aria-label="Próximo mês">›</a></nav>
    <div class="tiles">${tile('Recebido', rs0(M.recebido))}${tile('A receber', rs0(M.aReceber))}${tile('Pago', rs0(M.pago))}${tile('A pagar', rs0(M.aPagar))}</div>
    <p class="res"><span>Resultado do mês <b>${rs(M.saldo)}</b></span>${M.previsto !== M.saldo ? `<span>Previsto até o fim <b>${rs(M.previsto)}</b></span>` : ''}</p>${M.velhos.length ? `<p class="res"><span class="al">Em atraso, de outros meses: <b>${[M.velhoRec && `${rs(M.velhoRec)} a receber`, M.velhoDesp && `${rs(M.velhoDesp)} a pagar`].filter(Boolean).join(' e ')}</b></span><span>Com eles, a previsão vai a <b>${rs(M.comVelhos)}</b></span></p>` : ''}${olho()}
    <div class="atalhos"><button class="btn prim" data-nl="rec">+ Recebimento</button><button class="btn sec" data-nl="desp">+ Despesa</button></div>
    <nav class="linha3 bts vai" aria-label="Mais sobre o dinheiro da empresa"><a class="btn sec" href="#/gestao/financeiro/fixas">Contas fixas</a><a class="btn sec" href="#/gestao/situacao">Situação</a><a class="btn sec" href="#/gestao/situacao/fechar/${mes}">Fechar o mês</a></nav>
    ${notas.length ? `<details class="mais notas" ${notas.length < 4 ? 'open' : ''}><summary>Notas fiscais a emitir <small>${notas.length}</small></summary><div class="lans">${notas.map(linhaNota).join('')}${notasF ? `<p class="mini">${notasF > 1 ? `Outras ${notasF} vencem em meses à frente: entram` : 'Outra vence em um mês à frente: entra'} aqui no mês do vencimento.</p>` : ''}</div></details>` : ''}
    ${velhos.length ? `<h2 class="al">Em atraso, de meses anteriores <small>${velhos.length}</small></h2><div class="lans">${velhos.map(x => linhaLanc(x, h)).join('')}</div>` : ''}
    <h2>Lançamentos do mês <small>${l.length}</small></h2>${M.l.length ? `<div class="chips filtros">${[['', 'Todos'], ['rec', 'Recebimentos'], ['desp', 'Despesas']].map(([k, t]) => `<button class="chip ${filtroFin === k ? 'on' : ''}" data-ff="${k}">${t}</button>`).join('')}</div>` : ''}
    <div class="lans">${l.map(x => linhaLanc(x, h)).join('') || '<p class="vazio">Nenhum lançamento neste mês.</p>'}</div>
    ${cats.length > 1 && !oculto() ? '<section class="cx"><h2>Despesas por categoria</h2><div id="gcat"></div></section>' : ''}
    ${semD.length ? `<details class="mais"><summary>Sem data <small>${plural(semD.length, 'lançamento trazido', 'lançamentos trazidos')} da planilha sem a data do pagamento. Não ${semD.length > 1 ? 'entram' : 'entra'} em nenhum mês.</small></summary><div class="lans">${semD.map(x => linhaLanc(x, h)).join('')}</div></details>` : ''}
    <h2>Planilhas</h2><div class="bts linha2"><button class="btn sec" id="fexp">Exportar para o Excel</button><label class="btn sec">Trazer de uma planilha<input type="file" accept=".xlsx" id="fimp" hidden></label></div>
    <p class="mini">A exportação serve para o contador: um arquivo com os lançamentos do mês ou do ano. Para trazer, a planilha precisa ter colunas como "Valor recebido" ou "Item", "Valor" e "Data da compra".</p></main>`;
  if (C.$('#gcat')) barras(C.$('#gcat'), cats.map(([t, v]) => ({ t, v, r: G.brl0(v) })), CORES.desp);
  C.app.querySelectorAll('[data-ff]').forEach(b => { b.onclick = () => { filtroFin = b.dataset.ff; re(); }; });
  const hj = mes === h.slice(0, 7); ligarOlho(re); ligarNovos(re, hj ? {} : { venc: `${mes}-10` }); ligarLancs(re);
  C.$('#fexp').onclick = () => C.modal('<h2>Exportar para o Excel</h2><p>Quais lançamentos?</p>', [{ t: `Ano de ${mes.slice(0, 4)}`, f: () => exportar(mes.slice(0, 4)) }, { t: `Só ${G.nomeMes(mes)}`, prim: true, f: () => exportar(mes) }]);
  C.$('#fimp').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) importar(f, re); };
}
async function exportar(p) {
  const l = D.lancamentos.filter(x => (x.pago || (x.semData ? '' : x.venc) || '').startsWith(p)).sort((a, b) => (a.pago || a.venc).localeCompare(b.pago || b.venc)); if (!l.length) return C.toast('Não há lançamentos neste período.');
  const { criarPlanilha } = await import('./xlsx.js'), E = cfg.ler(), nome = p.length === 4 ? `ano de ${p}` : G.nomeMes(p);
  const b = await criarPlanilha({ aba: 'Lançamentos', titulo: `Lançamentos: ${nome}`, sub: [`${E.nome} · gerado em ${G.dataBR(G.hojeISO())}`], cor: E.cor, cols: [['Tipo', 13], ['Data', 12, 'data'], ['Situação', 12], ['Descrição', 38], ['Categoria', 22], ['Cliente', 30], ['CPF ou CNPJ', 20], ['Proposta', 12], ['Forma', 13], ['Entrada (R$)', 14, 'valor'], ['Saída (R$)', 14, 'valor'], ['Nota fiscal', 13], ['Nº da nota', 12], ['Data da nota', 12, 'data'], ['Comprovante', 13], ['Observação', 30]], total: [9, 10],
    linhas: l.map(x => { const c = cli(x.clienteId), s = serv(x.servicoId), r = x.tipo === 'rec'; return [r ? 'Recebimento' : 'Despesa', x.pago || x.venc, x.pago ? (r ? 'Recebido' : 'Pago') : x.venc < G.hojeISO() ? 'Em atraso' : 'Em aberto', x.desc, x.cat, c ? R.nomeCli(c) : '', c?.doc || '', s?.numero || '', x.forma, r ? x.valor : '', r ? '' : x.valor, { emitir: 'A emitir', ok: 'Emitida', nao: 'Não precisa' }[x.nf] || '', x.nfNum || '', x.nfData || '', x.prova ? 'Guardado' : '', x.obs]; }) });
  await C.entregar(b, `Lançamentos ${p}.xlsx`);
}
async function importar(f, re) {
  let l; try { const { lerPlanilha } = await import('./xlsx.js'); l = G.lancsDaPlanilha(await lerPlanilha(f)); } catch (e) { return C.modal(`<h2>Não foi possível ler a planilha</h2><p>${esc(e.message)}</p>`, [{ t: 'Fechar', prim: true, f: () => {} }]); }
  const tem = new Set(D.lancamentos.map(x => x.id)), nv = l.filter(x => !tem.has(x.id)), q = t => nv.filter(x => x.tipo === t), semD = nv.filter(x => x.semData).length;
  if (!l.length) return C.modal('<h2>Nada para trazer</h2><p>Não achei lista de recebimentos nem de compras nesta planilha. As colunas precisam ter nomes como "Valor recebido" ou "Item", "Valor" e "Data da compra".</p>', [{ t: 'Entendi', prim: true, f: () => {} }]);
  if (!nv.length) return C.toast('Tudo o que está na planilha já foi trazido.', 4000);
  const x = { rec: true, desp: true }, m = janela(C, 'Trazer da planilha', `<div class="chaves">${[['rec', 'Recebimentos'], ['desp', 'Compras e despesas']].filter(([k]) => q(k).length).map(([k, t]) => chave(x, k, t, `${plural(q(k).length, 'lançamento', 'lançamentos')} · ${rs(G.soma(q(k)))}`)).join('')}</div>${semD ? `<p class="mini">${plural(semD, 'está sem data e fica', 'estão sem data e ficam')} em uma lista à parte, fora dos meses.</p>` : ''}${nv.length < l.length ? `<p class="mini">${plural(l.length - nv.length, 'já tinha sido trazido', 'já tinham sido trazidos')} e não se ${l.length - nv.length > 1 ? 'repetem' : 'repete'}.</p>` : ''}<p class="mini">Entram como já pagos. Dá para corrigir ou excluir cada um depois.</p>`, async () => { const v = nv.filter(y => x[y.tipo]); if (!v.length) { C.toast('Marque o que deve ser trazido.'); return false; } for (const y of v) await db.gravar('lancamentos', y); C.toast(`${plural(v.length, 'lançamento trazido', 'lançamentos trazidos')}.`, 3500); re(); }, { t: 'Trazer' });
  ligarCampos(m, x, () => {});
}
