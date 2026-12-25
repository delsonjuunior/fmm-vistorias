// Telas da gestão: painel, serviços, novo serviço, agenda e financeiro. As regras estão em gestao.js; a ficha do serviço, em telaservico.js.
import * as db from './db.js';
import * as cfg from './config.js';
import * as G from './gestao.js';
import * as R from './clientes.js';
import { plural } from './analise.js';
import { esc, campo, area, chips, dinheiro, escolha, chave, ligarCampos, janela } from './campos.js';
import { colunasMes, barras, CORES } from './graficos.js';
import { emAberto, naHora, janelaCobrar } from './cobrar.js';
import { eventosAssess } from './assessoria.js';
import { linkTudo } from './menu.js';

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

// ---------- painel ----------
const IC = { tarefa: 'M5 12l4 4L19 6', receber: 'M12 4v16M8 8.500C8 6.500 10 6 12 6s4 .8 4 2.800-2 2.700-4 3.200-4 1.200-4 3.200S10 18 12 18s4-.5 4-2.500', pagar: 'M4 7h16v11H4zM4 11h16M8 15h3', contato: 'M4 5h16v11H9l-5 4z', proposta: 'M6 3h9l4 4v14H6zM9 12h7M9 16h5', vistoria: 'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5', entrega: 'M3 12l18-8-7 17-3-7z', concluir: 'M5 12l4 4L19 6', nota: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6', renovar: 'M20 11A8 8 0 1 0 18 17M20 5v6h-6', doc: 'M6 3h9l4 4v14H6zM12 11v3M12 17v.01', equip: 'M12 7v5l3 2M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16z', demanda: 'M6 5h12v15H6zM9 3h6v4H9zM9 12h6M9 16h4', obra: 'M4 18h16M6 18v-3a6 6 0 0 1 12 0v3M10 9V6h4v3' };
export const linhaFaz = a => `<a class="faz ${a.n < 0 ? 'at' : ''}" href="${a.h}"><i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${IC[a.k]}"/></svg></i><span><b>${esc(oculto() ? a.t.replace(/R\$\s[\d.,]+/, 'R$ •••') : a.t)}</b><small>${esc(a.s)}</small></span><em>${quando(a.n)}</em></a>`;
export async function telaPainel(ctx) {
  await lerGestao(ctx); const h = G.hojeISO(), mes = h.slice(0, 7), M = G.doMes(D.lancamentos, mes), ant = G.doMes(D.lancamentos, G.mesMais(mes, -1)), av = G.avisos(D), vazio = !D.servicos.length && !D.lancamentos.length && !D.atividades.length;
  const aRec = D.lancamentos.filter(l => l.tipo === 'rec' && !l.pago && !l.semData), atraso = G.soma(aRec.filter(l => l.venc < h)), prox = aRec.filter(l => l.venc >= h).map(l => l.venc).sort()[0], props = D.servicos.filter(s => s.etapa === 'proposta'), cv = G.conversao(D.servicos), serie = G.serie(D.lancamentos, mes), temGraf = serie.some(x => x.rec || x.desp);
  C.app.innerHTML = `${C.topo('Gestão')}<main class="pad gest">
    <div class="atalhos"><a class="btn prim" href="#/gestao/novo">+ Novo serviço</a><button class="btn sec" data-nl="rec">+ Recebimento</button><button class="btn sec" data-nl="desp">+ Despesa</button><button class="btn sec" data-nt>+ Tarefa</button></div>
    ${vazio ? `<section class="cx"><h2>Do pedido ao pagamento, em um lugar só</h2><ol class="lista-s"><li><b>Anote o pedido.</b> Cada serviço guarda o cliente, a proposta, a vistoria, o laudo e os pagamentos.</li><li><b>Monte o preço e a proposta.</b> Em Preços, traga a sua planilha de precificação ou preencha os valores.</li><li><b>Acompanhe.</b> Esta tela mostra o que fazer hoje, o que falta receber e quais propostas estão sem resposta.</li></ol><p class="mini">Os valores ficam só neste aparelho e na sua cópia de segurança.</p></section>` : `
    <div class="tiles">${tile('Recebido no mês', rs0(M.recebido), `${G.MESES[+G.mesMais(mes, -1).slice(5) - 1]}: ${rs0(ant.recebido)}`, '', '#/gestao/financeiro')}
      ${tile('A receber', rs0(G.soma(aRec)), atraso ? `⚠ ${rs0(atraso)} em atraso` : prox ? `próximo em ${G.dataBR(prox).slice(0, 5)}` : 'nada em aberto', atraso ? 'al' : '', '#/gestao/financeiro')}
      ${tile('Propostas abertas', String(props.length), props.length ? rs0(G.soma(props)) : 'nenhuma', '', '#/gestao/servicos')}
      ${tile('Propostas aceitas', cv.pct === null ? '–' : `${cv.pct}%`, cv.pct === null ? 'sem respostas ainda' : `${cv.sim} de ${cv.sim + cv.nao} em 12 meses`)}</div>
    ${olho()}`}
    ${av.length || !vazio ? `<h2>Fazer agora <small>${av.length || ''}</small></h2>${av.length ? `<div class="fazer">${av.slice(0, 6).map(linhaFaz).join('')}${av.length > 6 ? `<details><summary>Ver mais ${av.length - 6}</summary>${av.slice(6).map(linhaFaz).join('')}</details>` : ''}</div>` : '<p class="vazio">Nada pendente para os próximos dias.</p>'}` : ''}
    ${vazio ? '' : `<div class="duas-c"><section class="cx"><h2>Recebido e pago, 6 meses</h2>${temGraf ? (oculto() ? '<p class="vazio">Valores escondidos.</p>' : '<div id="gmes"></div>') : '<p class="vazio">O gráfico aparece depois do primeiro pagamento registrado.</p>'}</section>
      <section class="cx"><h2>Serviços por etapa</h2><div id="gfun"></div><p class="mini">Quantidade e soma dos valores em cada etapa.</p></section></div>`}
  </main>`;
  const { app } = C;
  if (app.querySelector('#gmes')) colunasMes(app.querySelector('#gmes'), serie);
  if (app.querySelector('#gfun')) barras(app.querySelector('#gfun'), G.ETAPAS.slice(0, 5).map(([k, t]) => { const l = D.servicos.filter(s => s.etapa === k); return { t, v: l.length, r: String(l.length), h: '#/gestao/servicos', x: G.soma(l) ? rs0(G.soma(l)) : '' }; }));
  const re = () => telaPainel(C); ligarOlho(re); ligarNovos(re);
}
// botões "+ Recebimento", "+ Despesa" e "+ Tarefa"
function ligarNovos(re, x = {}) {
  C.app.querySelectorAll('[data-nl]').forEach(b => { b.onclick = () => janelaLanc(C, D, G.lancNovo({ tipo: b.dataset.nl, cat: b.dataset.nl === 'rec' ? 'Serviços' : '', nf: b.dataset.nl === 'rec' ? notaPadrao() : '', ...x }), re, true); });
  C.app.querySelectorAll('[data-nt]').forEach(b => { b.onclick = () => janelaTarefa(C, D, G.tarefaNova(), re, true); });
}

// ---------- janelas: lançamento e tarefa ----------
// nota fiscal de um recebimento: a emitir, emitida (com número e data) ou não precisa. A empresa que sempre emite liga isso no cadastro dela
const NF = [['emitir', 'A emitir'], ['ok', 'Emitida'], ['nao', 'Não precisa']];
export const notaPadrao = () => (cfg.ler().nota ? 'emitir' : '');
const camposNota = x => `${chips(x, 'nf', 'Nota fiscal', NF)}${x.nf === 'ok' ? `<div class="linha2">${campo(x, 'nfNum', 'Número da nota', 'autocomplete="off"')}${campo(x, 'nfData', 'Emitida em', '', 'date')}</div>` : ''}`;
const limparNota = o => { if (o.tipo !== 'rec') o.nf = ''; if (o.nf !== 'ok') { delete o.nfNum; delete o.nfData; } if (!o.nf) delete o.nf; };
function janelaNota(l, re) {
  const x = { nfNum: '', nfData: G.hojeISO() }, m = janela(C, 'Nota fiscal emitida', `<p class="mini">${esc([G.brl(l.valor), l.desc, cli(l.clienteId) && R.nomeCli(cli(l.clienteId))].filter(cheio).join('\u00A0· '))}</p><div class="linha2">${campo(x, 'nfNum', 'Número da nota', 'autocomplete="off"')}${campo(x, 'nfData', 'Emitida em', '', 'date')}</div>`, async () => { Object.assign(l, x, { nf: 'ok' }); await db.gravar('lancamentos', l); C.toast('Nota registrada.'); re(); }); ligarCampos(m, x, () => {}); setTimeout(() => m.querySelector('[data-f="nfNum"]')?.focus(), 80);
}
const opServ = () => [['', 'Nenhum'], ...[...D.servicos].sort((a, b) => (b.atualizadoEm || '').localeCompare(a.atualizadoEm || '')).map(s => [s.id, [cli(s.clienteId) && R.nomeCli(cli(s.clienteId)), G.nomeServ(s, D.clientes)].filter(Boolean).join('\u00A0· ')])];
export function janelaLanc(ctx, dados, l, depois, novo = false) {
  C = ctx; D = dados; const x = { ...l, foi: !!l.pago, rep: 1 }; let m;
  const html = () => `${novo && !l.servicoId ? chips(x, 'tipo', 'Tipo', [['rec', 'Recebimento'], ['desp', 'Despesa']]) : ''}
    <div class="linha2">${dinheiro(x, 'valor', 'Valor')}${campo(x, 'venc', x.tipo === 'rec' ? 'Vence em' : 'Vencimento', '', 'date')}</div>
    ${campo(x, 'desc', 'Descrição', `placeholder="${x.tipo === 'rec' ? 'ex.: entrada do laudo' : 'ex.: ART do serviço'}" autocomplete="off"`)}
    ${escolha(x, 'cat', 'Categoria', [['', 'Escolher'], ...[...new Set([...G.CATS[x.tipo], ...(x.cat ? [x.cat] : [])])].map(c => [c, c])])}
    ${l.servicoId && novo ? '' : escolha(x, 'servicoId', 'Serviço ligado', opServ())}
    <div class="chaves">${chave(x, 'foi', x.tipo === 'rec' ? 'Já foi recebido' : 'Já foi pago')}</div>
    ${x.foi ? `<div class="linha2">${campo({ pago: x.pago || G.hojeISO() }, 'pago', x.tipo === 'rec' ? 'Recebido em' : 'Pago em', '', 'date')}${escolha(x, 'forma', 'Forma', [['', 'Escolher'], ...G.FORMAS.map(f => [f, f])])}</div>` : ''}
    ${x.tipo === 'rec' ? camposNota(x) : ''}
    ${novo ? `<label class="fld"><span>Repetir por quantos meses</span><input type="number" min="1" max="60" data-rep value="${x.rep}" inputmode="numeric"></label>` : ''}
    ${campo(x, 'obs', 'Observação', `placeholder="${x.tipo === 'rec' ? 'ex.: pago pela administradora' : 'ex.: comprada para a obra da Rua A'}"`)}
    ${!novo && emAberto(l) ? '<button type="button" class="btn sec" data-cob>Cobrar por mensagem</button>' : ''}`;
  const montar = () => { const f = m.querySelector('.form'); f.innerHTML = html(); ligarCampos(f, x, k => { if (k === 'foi') { x.pago = x.foi ? x.pago || G.hojeISO() : ''; montar(); } if (k === 'servicoId') x.clienteId = serv(x.servicoId)?.clienteId || ''; }, k => { if (k === 'tipo') { x.tipo ||= l.tipo; x.cat = x.tipo === 'rec' ? 'Serviços' : ''; x.nf = x.tipo === 'rec' ? notaPadrao() : ''; montar(); } if (k === 'nf') { if (x.nf === 'ok') x.nfData ||= G.hojeISO(); montar(); } }); const b = f.querySelector('[data-cob]'); if (b) b.onclick = () => { m.remove(); janelaCobrar(C, D, l, depois); }; const r = f.querySelector('[data-rep]'); if (r) r.oninput = () => { x.rep = Math.max(1, Math.min(60, Math.round(G.num(r.value)) || 1)); }; };
  const irmaos = l.serie ? D.lancamentos.filter(y => y.serie === l.serie && !y.pago && y.venc > l.venc) : [];   // os próximos, ainda em aberto, de um lançamento que se repete
  const apagar = () => { const so = async ls => { for (const y of ls) await db.excluir('lancamentos', y.id); C.toast(plural(ls.length, 'lançamento excluído', 'lançamentos excluídos')); depois(); };
    if (irmaos.length) return C.modal(`<h2>Excluir este lançamento?</h2><p>Ele se repete todo mês. Há mais ${plural(irmaos.length, 'lançamento em aberto', 'lançamentos em aberto')} depois dele.</p>`, [{ t: 'Só este', f: () => so([l]) }, { t: 'Este e os próximos', perigo: true, f: () => so([l, ...irmaos]) }, { t: 'Cancelar' }]);
    C.confirmar(`Excluir "${l.desc || G.brl(l.valor)}"?`, 'Excluir', () => so([l])); };
  m = janela(C, novo ? (x.tipo === 'rec' ? 'Novo recebimento' : 'Nova despesa') : x.tipo === 'rec' ? 'Recebimento' : 'Despesa', html(), async () => {
    if (!(x.valor > 0)) { C.toast('Informe o valor.'); return false; } if (!x.venc) { C.toast('Informe a data de vencimento.'); return false; }
    const { foi, rep, ...o } = x; limparNota(o); o.pago = foi ? o.pago || G.hojeISO() : ''; if (o.pago) delete o.semData; o.valor = G.r2(o.valor); const s = serv(o.servicoId); if (s) o.clienteId = s.clienteId;
    if (rep > 1) { o.serie = o.id; for (let i = 0; i < rep; i++) await db.gravar('lancamentos', { ...o, id: i ? db.uid() + i : o.id, venc: G.maisMeses(o.venc, i), pago: i ? '' : o.pago, ...(i && o.nf === 'ok' ? { nf: 'emitir', nfNum: '', nfData: '' } : {}) }); C.toast(`${rep} lançamentos criados, um por mês.`); } else await db.gravar('lancamentos', o);
    // o que mudou vai também para os próximos, se a pessoa quiser. Descrição só quando é igual em todos ("Mensalidade 3 de 12" não é)
    const mud = novo ? [] : ['valor', 'desc', 'cat', 'servicoId', 'clienteId', 'venc'].filter(k => (l[k] || '') !== (o[k] || '') && (k !== 'desc' || irmaos.every(y => y.desc === l.desc)));
    const mes = d => +d.slice(0, 4) * 12 + +d.slice(5, 7), novoVal = (y, k) => (k === 'venc' ? G.maisMeses(o.venc, mes(y.venc) - mes(l.venc)) : o[k]);
    if (mud.length && irmaos.length) C.modal(`<h2>Mudar também os próximos?</h2><p>Este lançamento se repete todo mês. Há mais ${plural(irmaos.length, 'lançamento em aberto', 'lançamentos em aberto')} depois dele.</p>`, [{ t: 'Só este', f: depois }, { t: 'Mudar os próximos', prim: true, f: async () => { for (const y of irmaos) await db.gravar('lancamentos', { ...y, ...Object.fromEntries(mud.map(k => [k, novoVal(y, k)])) }); C.toast(`${plural(irmaos.length + 1, 'lançamento mudado', 'lançamentos mudados')}.`); depois(); } }]); else depois(); }, novo ? {} : { outro: { t: 'Excluir', f: apagar } });
  montar(); if (novo) setTimeout(() => m.querySelector('[data-f="valor"]')?.focus(), 80); return m;
}
// baixa rápida: recebido ou pago hoje
export function darBaixa(ctx, dados, l, depois) {
  C = ctx; D = dados; const x = { pago: G.hojeISO(), forma: l.forma || 'PIX', nf: l.nf || '', nfNum: l.nfNum || '', nfData: l.nfData || '' }, rec = l.tipo === 'rec', s = l.servicoId && serv(l.servicoId);
  const m = janela(C, `${rec ? 'Receber' : 'Pagar'} ${G.brl(l.valor)}`, `<p class="mini">${esc([l.desc, cli(l.clienteId) && R.nomeCli(cli(l.clienteId))].filter(cheio).join('\u00A0· '))}</p>${campo(x, 'pago', rec ? 'Recebido em' : 'Pago em', '', 'date')}<div data-cxf></div>`, async () => {
    if (!x.pago) { C.toast('Informe a data.'); return false; } l.pago = x.pago; l.forma = x.forma; if (rec) { Object.assign(l, { nf: x.nf, nfNum: x.nfNum, nfData: x.nfData }); limparNota(l); } await db.gravar('lancamentos', l); C.toast(rec ? 'Recebimento registrado.' : 'Pagamento registrado.');
    if (rec && s?.etapa === 'entregue') { const r = G.resumoServ(s, D.lancamentos); if (!r.falta && !r.semLanc) { G.mudarEtapa(s, 'fim'); await db.gravar('servicos', s); C.toast('Tudo pago: serviço concluído.', 3500); } }
    depois(); }, { t: rec ? 'Recebi' : 'Paguei' });
  const f = () => { const b = m.querySelector('[data-cxf]'); b.innerHTML = `${chips(x, 'forma', 'Forma', G.FORMAS.map(y => [y, y]))}${rec ? camposNota(x) : ''}`; ligarCampos(b, x, () => {}, k => { if (k === 'nf' && x.nf === 'ok') x.nfData ||= G.hojeISO(); if (k === 'nf' || k === 'forma') f(); }); }; ligarCampos(m.querySelector('.form'), x, () => {}); f();
}
export function janelaTarefa(ctx, dados, a, depois, novo = false) {
  C = ctx; D = dados; const x = { ...a }, eq = cfg.ler().engenheiros.filter(e => cheio(e.nome)); let m;
  const html = () => `${chips(x, 'tipo', 'Tipo', G.TAREFAS.map(t => [t, t]))}${campo(x, 'titulo', 'O que fazer', `placeholder="${esc(x.tipo && x.tipo !== 'Outra' ? x.tipo : 'ex.: conferir as fotos do laudo')}" autocomplete="off"`)}<div class="linha2">${campo(x, 'data', 'Data', '', 'date')}${campo(x, 'hora', 'Hora (opcional)', '', 'time')}</div>
    ${a.servicoId && novo ? '' : escolha(x, 'servicoId', 'Serviço ligado', opServ())}${eq.length > 1 ? escolha(x, 'quem', 'Quem faz', [['', 'Não definido'], ...eq.map(e => [e.id, e.nome])]) : ''}${area(x, 'obs', 'Observação', 'placeholder="ex.: levar a escada; portaria pede documento"')}`;
  const montar = () => { const f = m.querySelector('.form'); f.innerHTML = html(); ligarCampos(f, x, k => { if (k === 'servicoId') x.clienteId = serv(x.servicoId)?.clienteId || ''; }, k => { if (k === 'tipo') { x.tipo ||= 'Outra'; montar(); } }); };
  m = janela(C, novo ? 'Nova tarefa' : 'Tarefa', html(), async () => { if (!cheio(x.titulo)) x.titulo = x.tipo === 'Outra' ? '' : x.tipo; if (!cheio(x.titulo)) { C.toast('Escreva o que fazer.'); return false; } await db.gravar('atividades', x); depois(); },
    novo ? {} : { outro: { t: 'Excluir', f: () => C.confirmar(`Excluir a tarefa "${x.titulo}"?`, 'Excluir', async () => { await db.excluir('atividades', a.id); depois(); }) } });
  montar();
}
export const linhaTarefa = (a, semCli = false) => { const c = semCli === true ? null : cli(a.clienteId), n = a.data ? G.entre(G.hojeISO(), a.data) : null; return `<div class="tar ${a.feitoEm ? 'ok' : n !== null && n < 0 ? 'at' : ''}"><button type="button" class="tar-c" data-tf="${a.id}" aria-label="${a.feitoEm ? 'Reabrir' : 'Marcar como feita'}: ${esc(a.titulo)}">${a.feitoEm ? '✓' : ''}</button><button type="button" class="tar-t" data-te="${a.id}"><b>${esc(a.titulo || a.tipo)}</b><small>${esc([a.data ? `${G.dataBR(a.data).slice(0, 5)}${a.hora ? ` às ${a.hora}` : ''}${a.feitoEm ? '' : ` · ${quando(n)}`}` : 'sem data', c && R.nomeCli(c)].filter(Boolean).join('\u00A0· '))}</small></button></div>`; };
export function ligarTarefas(re, cx = C.app) {
  cx.querySelectorAll('[data-tf]').forEach(b => { b.onclick = async () => { const a = D.atividades.find(x => x.id === b.dataset.tf); a.feitoEm = a.feitoEm ? '' : G.hojeISO(); await db.gravar('atividades', a); re(); }; });
  cx.querySelectorAll('[data-te]').forEach(b => { b.onclick = () => janelaTarefa(C, D, D.atividades.find(x => x.id === b.dataset.te), re); });
}

// ---------- lista de serviços ----------
export const cartaoServ = (s, av = []) => { const c = cli(s.clienteId), e = c?.edifs.find(x => x.id === s.edId), a = av.find(x => x.h === `#/s/${s.id}` || x.sid === s.id), r = G.resumoServ(s, D.lancamentos);
  const info = a ? `<b class="t">${esc(oculto() ? a.t.replace(/R\$\s[\d.,]+/, 'R$ •••') : a.t)}</b> · ${quando(a.n)}` : s.etapa === 'proposta' && s.validade ? `proposta vale até ${G.dataBR(s.validade).slice(0, 5)}` : s.etapa === 'fim' ? `concluído em ${G.dataBR(s.fimEm)}` : s.etapa === 'perdido' ? esc([`em ${G.dataBR(s.perdidoEm)}`, s.motivo.toLowerCase()].filter(Boolean).join(': ')) : s.entrega && ['fechado', 'execucao'].includes(s.etapa) ? `entregar até ${G.dataBR(s.entrega).slice(0, 5)}` : '';
  return `<a class="cartao srv" href="#/s/${s.id}"><span class="mini t">${esc(G.tipoServ(s.tipo).t)}</span><b>${esc(c ? R.nomeCli(c) : 'Cliente não informado')}</b>${e && R.nomeEd(e) !== (c && R.nomeCli(c)) || cheio(s.titulo) ? `<span>${esc([s.titulo, e && R.nomeEd(e) !== R.nomeCli(c) ? R.nomeEd(e) : ''].filter(cheio).join('\u00A0· '))}</span>` : ''}<span class="srv-v">${s.valor ? `${rs0(s.valor)}${G.tipoServ(s.tipo).mensal ? ' por mês' : ''}` : 'sem valor'}${s.numero ? ` <small>proposta ${esc(s.numero)}</small>` : ''}${s.etapa === 'entregue' && r.falta ? ` <small>falta ${rs0(r.falta)}</small>` : ''}</span>${info ? `<span class="mini">${info}</span>` : ''}</a>`; };
export async function telaServicos(ctx) {
  await lerGestao(ctx); const av = G.avisos(D), { app, $ } = C, l = [...D.servicos].sort((a, b) => (b.atualizadoEm || '').localeCompare(a.atualizadoEm || ''));
  const GR = [['aberto', 'Em aberto', G.aberto], ['fim', 'Concluídos', s => s.etapa === 'fim'], ['perdido', 'Não fecharam', s => s.etapa === 'perdido']].map(g => [...g, l.filter(g[2]).length]); let f = sessionStorage.getItem('fmm-filtro-serv') || 'aberto', busca = '';
  if (!GR.some(g => g[0] === f && g[3])) f = 'aberto';
  app.innerHTML = `${C.topo('Serviços')}<main class="pad gest larga"><a class="btn prim grande" href="#/gestao/novo">+ Novo serviço</a>
    ${l.length > 3 ? '<input class="txt-in" id="busca" type="search" placeholder="Cliente, endereço ou nº" aria-label="Procurar serviço por cliente, endereço ou número da proposta">' : ''}
    ${GR.filter(g => g[3]).length > 1 ? `<div class="chips filtros">${GR.filter(g => g[3]).map(([k, t, , n]) => `<button class="chip ${f === k ? 'on' : ''}" data-gr="${k}">${t} <small>${n}</small></button>`).join('')}</div>` : ''}${l.length ? olho() : ''}<div id="srvs"></div><div id="tudo" hidden>${linkTudo}</div></main>`;
  const txt = s => { const c = cli(s.clienteId), e = c?.edifs.find(x => x.id === s.edId); return R.simples([G.tipoServ(s.tipo).t, s.titulo, s.numero, c?.nome, e?.nome, e?.unidade, e?.endereco, ...(c?.contatos || []).map(k => k.nome)].join(' ')); };
  const des = () => { const ps = R.simples(busca).split(' ').filter(Boolean), v = l.filter(s => GR.find(g => g[0] === f)[2](s) && ps.every(p => txt(s).includes(p))); $('#tudo').hidden = !ps.length;
    $('#srvs').innerHTML = !v.length ? `<p class="vazio">${l.length ? 'Nenhum serviço aqui.' : 'Nenhum serviço ainda. Comece pelo próximo pedido de cliente.'}</p>` : f !== 'aberto' ? `<div class="lista grade">${v.map(s => cartaoServ(s, av)).join('')}</div>`
      : `<div class="quadro">${G.ETAPAS.slice(0, 5).map(([k, t, d]) => { const x = v.filter(s => s.etapa === k); return `<section class="${x.length ? '' : 'sem'}"><h2>${t} <small>${x.length}</small></h2><p class="mini">${G.soma(x) ? rs0(G.soma(x)) : d}</p>${x.map(s => cartaoServ(s, av)).join('')}</section>`; }).join('')}</div>`; };
  des(); app.querySelectorAll('[data-gr]').forEach(b => { b.onclick = () => { f = b.dataset.gr; sessionStorage.setItem('fmm-filtro-serv', f); app.querySelectorAll('[data-gr]').forEach(x => x.classList.toggle('on', x === b)); des(); }; });
  if ($('#busca')) $('#busca').oninput = e => { busca = e.target.value; des(); }; ligarOlho(() => telaServicos(C));
}

// ---------- novo serviço ----------
export async function telaNovoServico(ctx, cliId, edId) {
  await lerGestao(ctx); const { app, $ } = C, x = { busca: '', c: cli(cliId) || null, ed: edId || '', tipo: sessionStorage.getItem('fmm-tipo-novo') || '', perfil: 'cond', telefone: '', origem: '', obs: '' }; if (x.c && !x.ed && x.c.edifs.length === 1) x.ed = x.c.edifs[0].id;
  let calc = null; try { calc = JSON.parse(sessionStorage.getItem('fmm-calc-novo') || 'null'); } catch { calc = null; } if (calc) x.tipo = calc.tipo;   // veio da calculadora
  const volta = calc ? '#/gestao/precos' : x.c ? `#/c/${x.c.id}/servicos` : x.tipo === 'assess' ? '#/gestao/assessoria' : '#/gestao/servicos'; sessionStorage.removeItem('fmm-tipo-novo');
  const des = () => {
    app.innerHTML = `${C.topo('Novo serviço', volta)}<main class="pad form"><h2>Quem pediu?</h2>
      ${x.c ? `<div class="cartao fino esc-c"><span><b>${esc(R.nomeCli(x.c))}</b><small>${esc([R.nomePerfil(x.c.perfil), x.c.telefone].filter(cheio).join('\u00A0· '))}</small></span><button class="btn link" id="ntroca">Trocar</button></div>
        ${x.c.edifs.length ? `<div class="fld"><span>Imóvel ou obra</span><div class="chips">${x.c.edifs.map(e => `<button type="button" class="chip ${x.ed === e.id ? 'on' : ''}" data-ed="${e.id}">${esc(R.nomeEd(e))}</button>`).join('')}<button type="button" class="chip ${x.ed ? '' : 'on'}" data-ed="">Definir depois</button></div></div>` : ''}`
        : `<label class="fld"><span>Nome do cliente ou do condomínio</span><input id="nbusca" autocomplete="off" value="${esc(x.busca)}"></label><div id="nach"></div>`}
      <h2>Qual serviço?</h2>${calc ? `<p class="mini">O preço calculado, ${G.brl(calc.dados.valor)}, vai junto se o serviço for "${esc(G.tipoServ(calc.tipo).t)}".</p>` : ''}<div class="chips">${G.SERVICOS.map(s => `<button type="button" class="chip ${x.tipo === s.id ? 'on' : ''}" data-ts="${s.id}">${s.t}</button>`).join('')}</div>
      ${area(x, 'obs', 'O que o cliente contou', 'placeholder="ex.: infiltração no teto da garagem há 2 meses; quer o laudo antes da assembleia do dia 20"')}
      <button class="btn prim grande" id="ncria">Criar o serviço</button></main>`;
    app.querySelector('[data-f="obs"]').oninput = e => { x.obs = e.target.value; };
    app.querySelectorAll('[data-ts]').forEach(b => { b.onclick = () => { x.tipo = b.dataset.ts; app.querySelectorAll('[data-ts]').forEach(y => y.classList.toggle('on', y === b)); }; });
    app.querySelectorAll('[data-ed]').forEach(b => { b.onclick = () => { x.ed = b.dataset.ed; app.querySelectorAll('[data-ed]').forEach(y => y.classList.toggle('on', y === b)); }; });
    if ($('#ntroca')) $('#ntroca').onclick = () => { x.c = null; x.ed = ''; x.busca = ''; des(); $('#nbusca').focus(); };
    if ($('#nbusca')) { $('#nbusca').oninput = e => { x.busca = e.target.value; achados(); }; achados(); }
    $('#ncria').onclick = criar;
  };
  const achados = () => {
    const ps = R.simples(x.busca).split(' ').filter(Boolean), at = D.clientes.filter(c => !c.arquivado), l = ps.length ? at.filter(c => { const t = R.simples([c.nome, c.doc, c.telefone, ...c.edifs.flatMap(e => [e.nome, e.endereco]), ...c.contatos.map(k => k.nome)].join(' ')); return ps.every(p => t.includes(p)); }) : at.sort((a, b) => (b.atualizadoEm || '').localeCompare(a.atualizadoEm || '')), cx = $('#nach'), igual = R.acharCliente(D.clientes, { nome: x.busca });
    cx.innerHTML = `${l.length ? `<p class="mini">${ps.length ? 'Já no cadastro:' : 'Clientes recentes:'}</p><div class="opcoes esq">${l.slice(0, ps.length ? 6 : 3).map(c => `<button class="btn sec" data-c="${c.id}">${esc(R.nomeCli(c))}<small>${esc([R.nomePerfil(c.perfil), c.telefone || c.edifs[0]?.endereco].filter(cheio).join('\u00A0· '))}</small></button>`).join('')}</div>` : ''}
      ${cheio(x.busca) && !igual ? `<div class="cx nv"><b>Cliente novo: ${esc(x.busca.trim())}</b>${chips(x, 'perfil', 'Tipo', R.PERFIS)}<label class="fld"><span>Telefone (opcional)</span><input type="tel" data-f="telefone" data-mask="tel" inputmode="tel" value="${esc(x.telefone)}" placeholder="(13) 90000-0000"></label>${chips(x, 'origem', 'Como chegou até a empresa', R.COMO_CHEGOU.map(y => [y, y]))}</div>` : ''}`;
    cx.querySelectorAll('[data-c]').forEach(b => { b.onclick = () => { x.c = cli(b.dataset.c); x.ed = x.c.edifs.length === 1 ? x.c.edifs[0].id : ''; des(); }; });
    ligarCampos(cx, x, () => {}, k => { if (k === 'telefone') return; x.perfil ||= 'cond'; achados(); }); C.mascarar(cx);
  };
  const criar = async () => {
    if (!x.c && !cheio(x.busca)) { C.toast('Escreva o nome do cliente.'); return $('#nbusca').focus(); } if (!x.tipo) return C.toast('Escolha o serviço.');
    if (!x.c) { x.c = R.acharCliente(D.clientes, { nome: x.busca }); if (!x.c) { x.c = R.clienteNovo(x.perfil, { nome: x.busca.trim(), telefone: x.telefone, origem: x.origem }); if (x.perfil === 'cond') { const e = R.edNova({ tipo: 'edificio', nome: x.c.nome }); x.c.edifs.push(e); x.ed = e.id; } await db.gravar('clientes', x.c); } }
    const s = G.servicoNovo({ clienteId: x.c.id, edId: x.ed, tipo: x.tipo, obs: x.obs, origem: x.origem || x.c.origem || '', resp: x.c.cuida || '' }); if (calc?.tipo === x.tipo) { Object.assign(s, calc.dados); s.prop = { area: calc.area || 0, un: Math.round(G.num(calc.un)) || 1 }; } sessionStorage.removeItem('fmm-calc-novo'); await db.gravar('servicos', s); location.replace(`#/s/${s.id}${s.calc ? '/proposta' : ''}`);
  };
  des();
}

// ---------- agenda ----------
export function eventos(D, h = G.hojeISO()) {   // vistorias e entregas marcadas nos serviços, visitas e demandas da assessoria
  const l = []; for (const s of D.servicos) { if (!['fechado', 'execucao', 'contato', 'proposta'].includes(s.etapa)) continue; const c = D.clientes.find(x => x.id === s.clienteId), e = c?.edifs.find(x => x.id === s.edId), nome = `${c ? R.nomeCli(c) : 'Cliente'} · ${G.tipoServ(s.tipo).t}`, local = e ? [e.endereco, e.cidade].filter(cheio).join(', ') : '';
    if (s.vistoria && s.vistoria >= h) l.push({ id: `v-${s.id}`, t: 'Vistoria', s: nome, data: s.vistoria, hora: s.hora, min: 180, h: `#/s/${s.id}`, local, tel: c?.telefone }); if (s.entrega && ['fechado', 'execucao'].includes(s.etapa)) l.push({ id: `e-${s.id}`, t: G.tipoServ(s.tipo).mensal ? 'Prazo do serviço' : `Entregar o ${G.nomeDoc(s.tipo)}`, s: nome, data: s.entrega, h: `#/s/${s.id}`, k: 'entrega' }); } return [...l, ...eventosAssess(D, h)];
}
// leva para o calendário do aparelho, tudo ou um compromisso só. l: o que vem de eventos() ou de tarefaEv()
const tarefaEv = a => ({ id: a.id, t: [a.titulo || a.tipo, cli(a.clienteId) && R.nomeCli(cli(a.clienteId))].filter(Boolean).join(' · '), data: a.data, hora: a.hora, obs: a.obs });
export function paraCalendario(ctx, dados, l) {
  C = ctx; D = dados; const h = G.hojeISO(), v = l.filter(e => e.data >= h).map(e => (e.s ? { ...e, t: `${e.t}: ${e.s}`, obs: cheio(e.tel) ? `Contato: ${e.tel}` : '' } : e)); if (!v.length) return C.toast('Não há nada marcado daqui para a frente.');
  C.entregar(G.ics(v), l.length === 1 ? `${`${G.dataBR(v[0].data).slice(0, 5).replace('/', '-')} ${v[0].t}`.replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').slice(0, 90).trim()}.ics` : `Agenda FMM ${h}.ics`);
}
const botCal = (id, t) => `<button type="button" class="tar-k" data-cal="${id}" aria-label="Levar para o calendário: ${esc(t)}" title="Levar para o calendário"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11V6H4v14h8M4 10h16M8 3v5M16 3v5M18 15v6M15 18h6"/></svg></button>`;
export async function telaAgenda(ctx) {
  await lerGestao(ctx); const h = G.hojeISO(), re = () => { const y = scrollY; telaAgenda(C).then(() => scrollTo(0, y)); }, tar = D.atividades.filter(a => !a.feitoEm), ev = eventos(D, h), feitas = D.atividades.filter(a => a.feitoEm).sort((a, b) => b.feitoEm.localeCompare(a.feitoEm)).slice(0, 30);
  const itens = [...tar.map(a => ({ d: a.data || '9', hr: a.hora || '99', x: a.data >= h ? linhaTarefa(a).replace(/<\/div>$/, `${botCal(a.id, a.titulo || a.tipo)}</div>`) : linhaTarefa(a) })), ...ev.map(e => ({ d: e.data, hr: e.hora || '00', x: `<div class="tar ev ${e.data < h ? 'at' : ''}"><a class="tar-l" href="${e.h}"><i class="tar-c"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${IC[e.k || 'vistoria']}"/></svg></i><span class="tar-t"><b>${esc(e.t)}${e.hora ? ` às ${esc(e.hora)}` : ''}</b><small>${esc([`${G.dataBR(e.data).slice(0, 5)} · ${quando(G.entre(h, e.data))}`, e.s].join('\u00A0· '))}</small></span></a>${e.data >= h ? botCal(e.id, `${e.t}, ${e.s}`) : ''}</div>` }))].sort((a, b) => a.d.localeCompare(b.d) || a.hr.localeCompare(b.hr));
  const S = [['Atrasadas', d => d < h], ['Hoje', d => d === h], ['Próximos 7 dias', d => d > h && d <= G.maisDias(h, 7)], ['Depois', d => d > G.maisDias(h, 7) && d !== '9'], ['Sem data', d => d === '9']];
  C.app.innerHTML = `${C.topo('Agenda')}<main class="pad gest"><button class="btn prim grande" data-nt>+ Nova tarefa</button>
    ${S.map(([t, f]) => { const l = itens.filter(i => f(i.d)); return l.length ? `<h2 class="${t === 'Atrasadas' ? 'al' : ''}">${t} <small>${l.length}</small></h2><div class="tars">${l.map(i => i.x).join('')}</div>` : ''; }).join('') || '<p class="vazio">Nada marcado. Vistorias, visitas, prazos de entrega e demandas da assessoria aparecem aqui sozinhos.</p>'}
    ${itens.length ? '<button class="btn sec grande" id="aics">Levar tudo para o calendário do aparelho</button><p class="mini">O app gera um arquivo de calendário com o que está marcado daqui para a frente. Abra o arquivo para incluir no Google Agenda, no calendário do iPhone ou no Outlook. Para levar um compromisso só, use o botão ao lado dele. Se algo mudar aqui, leve de novo.</p><p class="mini">O lembrete toca um dia e uma hora antes; no que não tem hora, às 9 h da véspera e às 9 h do dia. Alguns calendários, como o Google Agenda, podem usar no lugar o aviso padrão da sua conta: confira no primeiro que levar.</p>' : ''}
    ${feitas.length ? `<details class="mais"><summary>Feitas <small>as últimas ${feitas.length}</small></summary><div class="tars">${feitas.map(linhaTarefa).join('')}</div></details>` : ''}</main>`;
  ligarNovos(re); ligarTarefas(re);
  const levar = [...ev, ...tar.filter(a => a.data).map(tarefaEv)];
  if (C.$('#aics')) C.$('#aics').onclick = () => paraCalendario(C, D, levar);
  C.app.querySelectorAll('[data-cal]').forEach(b => { b.onclick = () => paraCalendario(C, D, levar.filter(e => e.id === b.dataset.cal)); });
}

// ---------- financeiro ----------
export const linhaLanc = (l, h = G.hojeISO(), semCli = false) => { const e = G.estado(l, h), c = !semCli && cli(l.clienteId), d = l.pago || (l.semData ? '' : l.venc), cb = naHora(l, h); return `<div class="lan ${e} ${l.tipo}${cb ? ' cb' : ''}"><button type="button" class="lan-t" data-le="${l.id}"><b>${esc(l.desc || l.cat || (l.tipo === 'rec' ? 'Recebimento' : 'Despesa'))}</b><small>${esc([e === 'pago' ? (d ? `${l.tipo === 'rec' ? 'recebido' : 'pago'} em ${G.dataBR(d).slice(0, 5)}${l.forma ? `, ${l.forma}` : ''}` : 'sem data') : `vence ${G.dataBR(d).slice(0, 5)}${e === 'atraso' ? ` · ${quando(G.entre(h, d))}` : ''}`, e !== 'pago' && l.cobr?.length && `cobrado em ${G.dataBR(l.cobr.at(-1)).slice(0, 5)}`, l.nf === 'ok' ? `nota ${l.nfNum || 'emitida'}` : l.nf === 'emitir' && 'nota a emitir', c && R.nomeCli(c), !c && l.tipo === 'desp' ? l.cat : ''].filter(Boolean).join('\u00A0· '))}</small></button><span class="lan-v">${l.tipo === 'desp' ? '−' : ''}${rs(l.valor)}</span>${e === 'pago' ? `<i class="lan-ok" aria-label="${l.tipo === 'rec' ? 'recebido' : 'pago'}">✓</i>` : `<span class="lan-b">${cb ? `<button type="button" class="btn sec mini-btn" data-lk="${l.id}">Cobrar</button>` : ''}<button type="button" class="btn sec mini-btn" data-lb="${l.id}">${l.tipo === 'rec' ? 'Recebi' : 'Paguei'}</button></span>`}</div>`; };
// recebimento com a nota por emitir
const linhaNota = l => { const c = cli(l.clienteId); return `<div class="lan cb"><button type="button" class="lan-t" data-le="${l.id}"><b>${esc(l.desc || l.cat || 'Recebimento')}</b><small>${esc([l.pago ? `recebido em ${G.dataBR(l.pago).slice(0, 5)}` : `vence ${G.dataBR(l.venc).slice(0, 5)}`, c && R.nomeCli(c)].filter(Boolean).join('\u00A0· '))}</small></button><span class="lan-v">${rs(l.valor)}</span><span class="lan-b"><button type="button" class="btn sec mini-btn" data-ln="${l.id}">Emitida</button></span></div>`; };
export function ligarLancs(re, cx = C.app) {
  cx.querySelectorAll('[data-le]').forEach(b => { b.onclick = () => janelaLanc(C, D, D.lancamentos.find(l => l.id === b.dataset.le), re); });
  cx.querySelectorAll('[data-lb]').forEach(b => { b.onclick = () => darBaixa(C, D, D.lancamentos.find(l => l.id === b.dataset.lb), re); });
  cx.querySelectorAll('[data-lk]').forEach(b => { b.onclick = () => janelaCobrar(C, D, D.lancamentos.find(l => l.id === b.dataset.lk), re); });
  cx.querySelectorAll('[data-ln]').forEach(b => { b.onclick = () => janelaNota(D.lancamentos.find(l => l.id === b.dataset.ln), re); });
}
let filtroFin = '';
export async function telaFinanceiro(ctx, mes) {
  await lerGestao(ctx); const h = G.hojeISO(); mes = /^\d{4}-\d{2}$/.test(mes || '') ? mes : h.slice(0, 7); const M = G.doMes(D.lancamentos, mes, h), re = () => { const y = scrollY; telaFinanceiro(C, mes).then(() => scrollTo(0, y)); }, dia = l => l.pago || l.venc, semD = D.lancamentos.filter(l => l.semData && !l.pago), semNota = D.lancamentos.filter(l => l.nf === 'emitir').sort((a, b) => dia(a).localeCompare(dia(b))), notas = semNota.filter(l => l.pago || l.venc.slice(0, 7) <= h.slice(0, 7)), notasF = semNota.length - notas.length;   // as de meses à frente só são contadas
  const l = M.l.filter(x => !filtroFin || x.tipo === filtroFin).sort((a, b) => !!a.pago - !!b.pago || dia(a).localeCompare(dia(b))), velhos = M.velhos.filter(x => !filtroFin || x.tipo === filtroFin).sort((a, b) => a.venc.localeCompare(b.venc)), cats = G.porGrupo(M.l.filter(x => x.tipo === 'desp'), x => x.cat), ir = n => `#/gestao/financeiro/${G.mesMais(mes, n)}`;
  C.app.innerHTML = `${C.topo('Financeiro')}<main class="pad gest"><nav class="mes" aria-label="Mês"><a href="${ir(-1)}" aria-label="Mês anterior">‹</a><b>${G.nomeMes(mes)}</b><a href="${ir(1)}" aria-label="Próximo mês">›</a></nav>
    <div class="tiles">${tile('Recebido', rs0(M.recebido))}${tile('A receber', rs0(M.aReceber))}${tile('Pago', rs0(M.pago))}${tile('A pagar', rs0(M.aPagar))}</div>
    <p class="res"><span>Resultado do mês <b>${rs(M.saldo)}</b></span>${M.previsto !== M.saldo ? `<span>Previsto até o fim <b>${rs(M.previsto)}</b></span>` : ''}</p>${olho()}
    <div class="atalhos"><button class="btn prim" data-nl="rec">+ Recebimento</button><button class="btn sec" data-nl="desp">+ Despesa</button></div>
    ${notas.length ? `<details class="mais notas" ${notas.length < 4 ? 'open' : ''}><summary>Notas fiscais a emitir <small>${notas.length}</small></summary><div class="lans">${notas.map(linhaNota).join('')}${notasF ? `<p class="mini">E mais ${notasF} de meses à frente: ${notasF > 1 ? 'entram' : 'entra'} aqui no mês do vencimento.</p>` : ''}</div></details>` : ''}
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
  const b = await criarPlanilha({ aba: 'Lançamentos', titulo: `Lançamentos: ${nome}`, sub: [`${E.nome} · gerado em ${G.dataBR(G.hojeISO())}`], cor: E.cor, cols: [['Tipo', 13], ['Data', 12, 'data'], ['Situação', 12], ['Descrição', 38], ['Categoria', 22], ['Cliente', 30], ['CPF ou CNPJ', 20], ['Proposta', 12], ['Forma', 13], ['Entrada (R$)', 14, 'valor'], ['Saída (R$)', 14, 'valor'], ['Nota fiscal', 13], ['Nº da nota', 12], ['Data da nota', 12, 'data'], ['Observação', 30]], total: [9, 10],
    linhas: l.map(x => { const c = cli(x.clienteId), s = serv(x.servicoId), r = x.tipo === 'rec'; return [r ? 'Recebimento' : 'Despesa', x.pago || x.venc, x.pago ? (r ? 'Recebido' : 'Pago') : x.venc < G.hojeISO() ? 'Em atraso' : 'Em aberto', x.desc, x.cat, c ? R.nomeCli(c) : '', c?.doc || '', s?.numero || '', x.forma, r ? x.valor : '', r ? '' : x.valor, { emitir: 'A emitir', ok: 'Emitida', nao: 'Não precisa' }[x.nf] || '', x.nfNum || '', x.nfData || '', x.obs]; }) });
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
