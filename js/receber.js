// Receber: baixa de um pagamento (inteiro, em partes ou no cartão, com a taxa e o dia em que o dinheiro cai), nota fiscal e QR Code do PIX.
// O app não movimenta dinheiro: a pessoa confere no banco e registra aqui.
import * as db from './db.js';
import * as cfg from './config.js';
import * as G from './gestao.js';
import * as R from './clientes.js';
import * as K from './cartao.js';
import { plural } from './analise.js';
import { lerChave, copiaECola } from './pix.js';
import { qrSvg } from './qr.js';
import { esc, campo, chips, dinheiro, porcento, escolha, ligarCampos, janela } from './campos.js';
import { provaDe, campoProva, ligarProva, fecharProva } from './comprovante.js';

const { cheio } = R;
const cliDe = (D, l) => D.clientes.find(c => c.id === (l.clienteId || D.servicos.find(s => s.id === l.servicoId)?.clienteId));

// ---------- nota fiscal ----------
// de um recebimento: a emitir, emitida (com número e data) ou não precisa. A empresa que sempre emite liga isso no cadastro dela
const NF = [['emitir', 'A emitir'], ['ok', 'Emitida'], ['nao', 'Não precisa']];
export const notaPadrao = () => (cfg.ler().nota ? 'emitir' : '');
export const camposNota = x => `${chips(x, 'nf', 'Nota fiscal', NF)}${x.nf === 'ok' ? `<div class="linha2">${campo(x, 'nfNum', 'Número da nota', 'autocomplete="off"')}${campo(x, 'nfData', 'Emitida em', '', 'date')}</div>` : ''}`;
export const limparNota = o => { if (o.tipo !== 'rec') o.nf = ''; if (o.nf !== 'ok') { delete o.nfNum; delete o.nfData; } if (!o.nf) delete o.nf; };
export function janelaNota(C, D, l, re) {
  const c = cliDe(D, l), x = { nfNum: '', nfData: G.hojeISO() }, m = janela(C, 'Nota fiscal emitida', `<p class="mini">${esc([G.brl(l.valor), l.desc, c && R.nomeCli(c)].filter(cheio).join('\u00A0· '))}</p><div class="linha2">${campo(x, 'nfNum', 'Número da nota', 'autocomplete="off"')}${campo(x, 'nfData', 'Emitida em', '', 'date')}</div>`, async () => { Object.assign(l, x, { nf: 'ok' }); await G.gravarLanc(l); C.toast('Nota registrada.'); re(); }); ligarCampos(m, x, () => {}); setTimeout(() => m.querySelector('[data-f="nfNum"]')?.focus(), 80); return m;
}

// ---------- baixa ----------
// texto de um recebimento no cartão, para as listas e para o recibo
export const noCartao = l => (l.tipo === 'rec' && l.forma === 'Cartão' && l.parc ? K.descricao(l) : '');
// recebi ou paguei. No cartão, o lançamento guarda o total que o cliente pagou, e a taxa vira uma despesa ligada a ele
export function janelaBaixa(C, D, l, depois, { forma = '', em = '' } = {}) {
  const E = cfg.ler(), P = G.precos(E), h = G.hojeISO(), rec = l.tipo === 'rec', s = D.servicos.find(y => y.id === l.servicoId), c = cliDe(D, l), devido = l.orig || l.valor, ate = K.semJuros(P);
  const x = { valor: devido, pago: l.pago || h, passou: l.passou || l.pago || em || h, forma: forma || l.forma || 'PIX', meio: l.meio || 'maq', band: l.band || 'vm', parc: String(l.parc || 1), taxa: 0, total: 0, resto: 'aberto', restoEm: G.maisDias(h, 30), nf: l.nf || '', nfNum: l.nfNum || '', nfData: l.nfData || '' };
  // sugestão da tabela da empresa. O que a pessoa digitar vale mais
  const sugerir = () => { const o = K.opcoes(P, x.valor, { meio: x.meio, band: x.band })[Number(x.parc) - 1]; x.taxa = o.t; x.total = o.total; };
  const cair = () => { x.pago = G.maisUteis(x.passou || h, Math.max(0, Math.round(P.cai ?? 1))); };
  if (l.pago && l.parc) { x.taxa = l.taxa || 0; x.total = l.valor; } else if (x.forma === 'Cartão') { sugerir(); cair(); }
  const cart = () => rec && x.forma === 'Cartão', falta = () => (rec ? G.r2(devido - x.valor) : 0), pv = provaDe(l);
  const m = janela(C, `${rec ? 'Receber' : 'Pagar'} ${G.brl(devido)}`, `<p class="mini">${esc([l.desc, c && R.nomeCli(c)].filter(cheio).join('\u00A0· '))}</p>${rec ? dinheiro(x, 'valor', 'Valor recebido') : ''}<div data-cxr class="form"></div><div data-cxf class="form"></div>`, salvar, { t: rec ? 'Recebi' : 'Paguei' });
  const conta = () => {
    const b = m.querySelector('[data-conta]'); if (!b) return; const n = Number(x.parc), r = K.receber(P, x.total, { t: x.taxa }), deles = x.total > x.valor + 0.004;
    b.innerHTML = `O cliente paga <b>${n > 1 ? `${n} × ${G.brl(x.total / n)}` : G.brl(x.total)}</b>${n > 1 ? `, total de ${G.brl(x.total)}` : ''}. ${r.txv ? `A taxa é de ${G.brl(r.txv)}${deles ? ', por conta do cliente' : ''}. ` : ''}Cai na conta: <b>${G.brl(r.liq)}</b>.${x.taxa ? '' : ` <a class="t" href="#/gestao/precos/tabela">Preencher as taxas</a> evita digitar toda vez.`}`;
  };
  const resto = () => { const b = m.querySelector('[data-cxr]'); if (!b) return; const f = falta(); b.innerHTML = f > 0.004 ? `${chips(x, 'resto', `Faltam ${G.brl(f)}`, [['aberto', 'Fica em aberto'], ['desc', 'Foi desconto']], true)}${x.resto === 'aberto' ? campo(x, 'restoEm', 'O restante vence em', '', 'date') : ''}` : f < -0.004 ? `<p class="mini">São ${G.brl(-f)} a mais do que estava lançado.</p>` : ''; ligarCampos(b, x, () => {}, k => { if (k === 'resto') resto(); }); };
  const montar = () => {
    const b = m.querySelector('[data-cxf]');
    b.innerHTML = `${chips(x, 'forma', 'Forma', G.formas(l.forma, l.tipo).map(y => [y, y]), true)}${cart() ? `
      ${chips(x, 'meio', 'Por onde passou', K.MEIOS, true)}${x.meio === 'maq' ? chips(x, 'band', 'Bandeira', K.BANDS, true) : ''}
      ${escolha(x, 'parc', 'Parcelas', Array.from({ length: K.MAX }, (_, i) => [i + 1, `${plural(i + 1, 'vez', 'vezes')}: ${i < ate ? 'taxa por nossa conta' : 'taxa por conta do cliente'}`]))}
      <div class="linha2">${dinheiro(x, 'total', 'Total cobrado no cartão')}${porcento(x, 'taxa', 'Taxa')}</div><p class="mini" data-conta role="status"></p>
      <div class="linha2">${campo(x, 'passou', 'O cliente pagou em', '', 'date')}${campo(x, 'pago', 'Cai na conta em', '', 'date')}</div>` : campo(x, 'pago', rec ? 'Recebido em' : 'Pago em', '', 'date')}
      ${rec && x.forma === 'PIX' && lerChave(E.pix)?.k && !l.pago ? '<button type="button" class="btn link" data-qr>Mostrar o QR Code do PIX</button>' : ''}${rec ? camposNota(x) : ''}${campoProva(pv)}`;
    ligarCampos(b, x, k => { if (['total', 'taxa'].includes(k)) conta(); }, k => {
      if (['meio', 'band', 'parc'].includes(k)) sugerir(); if (k === 'passou') cair();
      if (k === 'forma') { if (cart()) { sugerir(); x.passou = h; cair(); } else x.pago = l.pago || h; } if (k === 'nf' && x.nf === 'ok') x.nfData ||= h;
      if (['forma', 'meio', 'band', 'parc', 'passou', 'nf'].includes(k)) montar(); });
    const q = b.querySelector('[data-qr]'); if (q) q.onclick = () => janelaQr(C, { valor: x.valor, sub: [l.desc, c && R.nomeCli(c)].filter(cheio).join('\u00A0· ') }); ligarProva(C, b, pv, montar); conta();
  };
  async function salvar() {
    if (!(x.valor > 0)) { C.toast('Informe o valor recebido.'); return false; } if (!x.pago || (cart() && !x.passou)) { C.toast('Informe a data.'); return false; }
    if (cart() && !(x.total > 0)) { C.toast('Informe o total cobrado no cartão.'); return false; } if (cart() && !(x.taxa >= 0 && x.taxa < 0.5)) { C.toast('Confira a taxa: ela precisa ficar entre 0% e 50%.'); return false; }
    const f = falta(), sobra = f > 0.004 && x.resto === 'aberto' ? G.restante({ ...l, valor: devido }, x.valor, x.restoEm || h) : null, limpa = await fecharProva(C, l, pv); if (!limpa) return false;
    for (const k of ['parc', 'meio', 'band', 'taxa', 'txv', 'liq', 'passou', 'orig']) delete l[k];
    Object.assign(l, { valor: G.r2(x.valor), pago: x.pago, forma: x.forma }); delete l.semData;
    if (cart() && /^Cartão em \d+ vez(es)?$/.test(l.desc || '')) l.desc = G.descCartao(Number(x.parc));   // na hora de pagar, o cliente mudou o número de vezes
    if (cart()) { const t = G.r2(x.total), r = K.receber(P, t, { t: x.taxa }); Object.assign(l, { valor: t, parc: Number(x.parc), meio: x.meio, taxa: r.t, txv: r.txv, liq: r.liq, passou: x.passou, ...(x.meio === 'maq' ? { band: x.band } : {}), ...(Math.abs(t - x.valor) > 0.004 ? { orig: G.r2(x.valor) } : {}) }); }
    if (rec) { Object.assign(l, { nf: x.nf, nfNum: x.nfNum, nfData: x.nfData }); limparNota(l); }
    await G.gravarLanc(l); await limpa(); if (sobra) { await G.gravarLanc(sobra); D.lancamentos.push(sobra); }
    if (f > 0.004 && !sobra && s && s.valor && !G.tipoServ(s.tipo).mensal) { s.valor = G.r2(Math.max(0, s.valor - f)); (s.hist ||= []).push({ em: h, e: s.etapa, obs: `desconto de ${G.brl(f)} no pagamento` }); await db.gravar('servicos', s); }
    C.toast(rec ? (sobra ? `Recebimento registrado. Faltam ${G.brl(sobra.valor)}.` : 'Recebimento registrado.') : 'Pagamento registrado.');
    if (rec && s?.etapa === 'entregue') await concluirSePuder(C, D, s); depois();
  }
  ligarCampos(m.querySelector('.form'), x, () => {}, k => { if (k !== 'valor') return; if (cart()) { sugerir(); montar(); } resto(); }); montar(); resto(); return m;
}
// tudo pago depois da entrega: conclui sozinho só quando não falta mais nada
async function concluirSePuder(C, D, s) {
  const r = G.resumoServ(s, D.lancamentos); if (r.falta || r.semLanc) return; const f = G.faltas(s, D);
  if (f.length) return C.toast(`Tudo pago. Antes de concluir: ${f[0].t.replace(/^./, y => y.toLowerCase())}${f.length > 1 ? ` e mais ${f.length - 1}` : ''}.`, 5000);
  G.mudarEtapa(s, 'fim'); await db.gravar('servicos', s); C.toast('Tudo pago: serviço concluído.', 3500);
}

// ---------- QR Code do PIX ----------
export const codigoPix = (E, valor) => copiaECola({ chave: E.pix, nome: cheio(E.pixNome) ? E.pixNome : E.razao || E.nome, cidade: E.cidade, valor: G.r2(valor) });
export const copiar = async (C, t, ok) => { try { await navigator.clipboard.writeText(t); } catch { const a = document.createElement('textarea'); a.value = t; (document.querySelector('.modal:last-of-type') || document.body).append(a); a.select(); document.execCommand('copy'); a.remove(); } C.toast(ok, 3500); };
export const avisoPix = px => `<div class="aviso">${px?.erro ? 'A chave PIX da empresa parece errada.' : 'A empresa ainda não tem chave PIX no app.'} <a class="t" href="#/empresa/dados">${px?.erro ? 'Conferir a chave' : 'Cadastrar a chave'}</a></div>`;
// recebi: o que fazer quando o pagamento cair. O valor pode ser mudado na hora, por exemplo para uma entrada
export function janelaQr(C, { valor = 0, sub = '', recebi = null, fechou = () => {} } = {}) {
  const E = cfg.ler(), px = lerChave(E.pix); if (!px?.k) return C.modal(`<h2>Receber por PIX</h2>${avisoPix(px)}`, [{ t: 'Fechar', prim: true, f: fechou }]);
  const x = { valor }, dono = (cheio(E.pixNome) ? E.pixNome : cheio(E.razao) ? E.razao : E.nome).trim();
  const m = C.modal(`<h2>Receber por PIX</h2>${sub ? `<p class="mini">${esc(sub)}</p>` : ''}<div class="form">${dinheiro(x, 'valor', 'Valor')}</div><div class="qr-cx" data-qrs></div><p class="mini centro">${esc(dono)} · chave ${esc(px.tipo)}: ${esc(px.v)}</p><button type="button" class="btn sec grande" data-cc>Copiar o código PIX</button>
    <p class="mini">O cliente lê o código com o aplicativo do banco dele, e o valor já vem preenchido. Confira no seu banco se o dinheiro caiu: o app não tem essa informação.</p>`, [{ t: 'Fechar', f: fechou }, ...(recebi ? [{ t: 'Recebi', prim: true, f: recebi }] : [])]);
  m.onclick = null; const des = () => { m.querySelector('[data-qrs]').innerHTML = `${qrSvg(codigoPix(E, x.valor), { rotulo: `QR Code do PIX de ${x.valor > 0 ? G.brl(x.valor) : 'valor livre'}` })}<b>${x.valor > 0 ? G.brl(x.valor) : 'Sem valor: o cliente digita'}</b>`; };
  ligarCampos(m.querySelector('.form'), x, des); m.querySelector('[data-cc]').onclick = () => copiar(C, codigoPix(E, x.valor), 'Código PIX copiado.'); des(); return m;
}
