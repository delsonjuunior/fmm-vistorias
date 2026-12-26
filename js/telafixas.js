// Contas fixas e saldo do banco: a tela e as janelas. As regras estão em fixas.js e caixa.js.
import * as db from './db.js';
import * as G from './gestao.js';
import * as F from './fixas.js';
import { saldoEm, gravarSaldo } from './caixa.js';
import { plural } from './analise.js';
import { esc, campo, area, chips, dinheiro, numero, escolha, chave, ligarCampos, janela } from './campos.js';
import { lerGestao, rs, olho, ligarOlho, janelaLanc } from './telagestao.js';
import { nesta, refazer } from './guarda.js';

const data = d => /^20\d{2}-\d{2}-\d{2}$/.test(d);
const curta = m => `${G.MESES[+m.slice(5) - 1].slice(0, 3)}/${m.slice(0, 4)}`;
// "todo mês, dia 10", "uma vez por ano, em março, dia 10"
const mesQ = f => (F.proxima(f) || G.hojeISO()).slice(0, 7);   // o que a tela mostra é a próxima cobrança: a mudança de valor ou de dia já aparece
export const vezes = f => { const r = F.regra(f, mesQ(f)), c = Number(f.cada) || 1; return `${F.nomeCada(c).toLowerCase()}${c === 12 ? `, em ${G.MESES[+f.de.slice(5) - 1]}` : ''}, dia ${r.dia}`; };

// ---------- lista ----------
export async function telaFixas(C) {
  const vale = nesta(), D = await lerGestao(C); if (!vale()) return; const h = G.hojeISO(), m = h.slice(0, 7), re = refazer(() => telaFixas(C)), nome = (a, b) => a.desc.localeCompare(b.desc, 'pt-BR'), vivas = D.fixas.filter(f => !f.ate || f.ate >= m).sort(nome), fim = D.fixas.filter(f => f.ate && f.ate < m).sort(nome), par = F.parecidas(D, h), px = f => F.aberta(f, D.lancamentos, h), mq = f => (px(f) ? F.mesDe(px(f)) : m), total = G.soma(vivas.filter(px), f => F.porMes(f, mq(f)));
  const linha = f => { const r = F.regra(f, mq(f)), p = px(f)?.venc, c = Number(f.cada) || 1; return `<div class="lan"><button type="button" class="lan-t" data-fx="${esc(f.id)}"><b>${esc(f.desc || f.cat || 'Conta fixa')}</b><small>${esc([vezes(f), r.auto && 'débito automático', f.ate ? (f.ate < m ? `encerrada em ${curta(f.ate)}` : `até ${curta(f.ate)}`) : p && `próxima em ${G.dataBR(p).slice(0, G.entre(h, p) > 180 ? 10 : 5)}`].filter(Boolean).join('\u00A0· '))}</small></button><span class="lan-v">${rs(r.valor)}${c > 1 ? `<small>${rs(F.porMes(f, mq(f)))} por mês</small>` : ''}</span></div>`; };
  C.app.innerHTML = `${C.topo('Contas fixas', '#/gestao/financeiro')}<main class="pad gest">
    ${vivas.length ? `<p class="res"><span>Por mês, em média <b>${rs(total)}</b></span><span>${plural(vivas.length, 'conta', 'contas')}</span></p>${olho()}` : `<section class="cx"><h2>O que a empresa paga todo mês</h2><p>Contador, internet, aluguel, pró-labore, programas, seguro, anuidade do Crea. Cada conta é cadastrada uma vez, sem data para acabar, e a despesa de cada mês aparece sozinha no financeiro.</p><p class="mini">Com elas, o app calcula quanto precisa entrar por mês e até quando o caixa aguenta.</p></section>`}
    <button type="button" class="btn prim grande" data-nova>+ Conta fixa</button>
    ${vivas.length ? `<div class="lans" id="fixas">${vivas.map(linha).join('')}</div>` : ''}
    ${par.length ? `<h2>Despesas que já se repetem <small>${par.length}</small></h2><p class="mini">Aparecem em três ou mais dos últimos seis meses. Se continuam todo mês, viram conta fixa e você não precisa lançar de novo.</p><div class="lans">${par.map((x, i) => `<div class="lan cb"><span class="lan-t"><b>${esc(x.desc)}</b><small>${esc([x.cat, `${x.n} dos últimos 6 meses`].filter(Boolean).join('\u00A0· '))}</small></span><span class="lan-v">${rs(x.valor)}</span><span class="lan-b"><button type="button" class="btn sec mini-btn" data-par="${i}">Tornar fixa</button></span></div>`).join('')}</div>` : ''}
    ${fim.length ? `<details class="mais"><summary>Encerradas <small>${fim.length}</small></summary><div class="lans">${fim.map(linha).join('')}</div></details>` : ''}
    ${vivas.length ? '<a class="btn link" href="#/gestao/situacao">Ver a situação da empresa</a>' : ''}</main>`;
  const { app } = C; ligarOlho(re); app.querySelector('[data-nova]').onclick = () => janelaFixa(C, D, {}, re, true);
  app.querySelectorAll('[data-fx]').forEach(b => { b.onclick = () => janelaFixa(C, D, D.fixas.find(f => f.id === b.dataset.fx), re); });
  app.querySelectorAll('[data-par]').forEach(b => { b.onclick = () => { const x = par[+b.dataset.par], ab = x.abertas.map(l => l.venc).sort()[0], mm = G.mesMais(x.ult, 1); janelaFixa(C, D, { desc: x.desc, cat: x.cat, valor: x.valor, pri: ab || `${mm}-${String(Math.min(x.dia, 28)).padStart(2, '0')}`, abertas: x.abertas }, re, true); }; });
}

// ---------- uma conta ----------
// nova: f traz o que já se sabe { desc, cat, valor, pri: primeiro vencimento, abertas: despesas futuras que ela substitui }
export function janelaFixa(C, D, f, depois, nova = false) {
  const h = G.hojeISO(), m0 = h.slice(0, 7), deste = nova ? null : D.lancamentos.find(l => l.fixa === f.id && F.mesDe(l) === m0), px = nova ? null : F.aberta(f, D.lancamentos, h), r = nova ? {} : F.regra(f, (deste && !deste.pago) || !px ? m0 : F.mesDe(px)), pulos = nova ? [] : D.pulos.filter(p => p.fixa === f.id).map(p => p.id.slice(-7)).sort();
  const x = { desc: f.desc || '', cat: f.cat || '', obs: f.obs || '', valor: nova ? f.valor || 0 : r.valor, dia: r.dia || 0, auto: !!r.auto, cada: String(f.cada || 1), pri: f.pri || h, antes: 'pagas', tira: true, desde: deste && !deste.pago ? m0 : G.mesMais(m0, 1) };
  const cats = [['', 'Escolher'], ...[...new Set([...G.CATS.desp.filter(c => c !== 'Taxa do cartão'), ...(x.cat ? [x.cat] : [])])].map(c => [c, c])], mudou = () => !nova && (x.valor !== r.valor || Math.round(x.dia) !== r.dia || x.auto !== !!r.auto);
  const ult = deste && deste.pago ? m0 : G.mesMais(m0, -1), so = !nova && !!(f.ate || f.de > ult);   // ult: último mês que fica se a conta parar hoje. so: já parou ou nem começou, e só cabe excluir
  let ab = [];   // ab: despesas futuras lançadas à mão que esta conta substitui
  const m = janela(C, nova ? 'Nova conta fixa' : 'Conta fixa', `${campo(x, 'desc', 'O que é', 'placeholder="ex.: contador" autocomplete="off"')}
    <div class="linha2">${dinheiro(x, 'valor', 'Valor')}${nova ? campo(x, 'pri', 'Primeiro vencimento', '', 'date') : numero(x, 'dia', 'Dia do vencimento', '', 'inputmode="numeric"')}</div>
    ${nova ? escolha(x, 'cada', 'Repete', F.CADA.map(([k, t]) => [String(k), t])) : `<p class="mini">${esc(F.nomeCada(f.cada))}, desde ${G.nomeMes(f.de)}${f.ate ? `, até ${G.nomeMes(f.ate)}` : ''}.</p>`}
    ${escolha(x, 'cat', 'Categoria', cats)}<div class="chaves">${chave(x, 'auto', 'Débito automático', 'O app dá como paga no dia do vencimento, sem você marcar.')}</div><div data-cxm class="form"></div>
    ${area(x, 'obs', 'Observação', 'placeholder="ex.: contrato com reajuste em março"')}${pulos.length ? `<button type="button" class="btn link" data-volta>Voltar ${pulos.length > 1 ? `os ${pulos.length} meses excluídos` : `o mês excluído, ${curta(pulos[0])}`}</button>` : ''}`, salvar, nova ? {} : { outro: { t: so ? 'Excluir' : 'Encerrar ou excluir', f: sair } });
  const cx = m.querySelector('[data-cxm]'); cx.hidden = true;
  // nova com vencimento que já passou: pergunta se os anteriores foram pagos. Mudança de valor, dia ou forma: pergunta a partir de quando
  const extra = () => {
    const ig = nova && data(x.pri) ? F.iguais(D, x.desc, x.pri) : { abertas: [], pagas: [] }, ult = ig.pagas.map(l => (l.venc || l.pago).slice(0, 7)).sort().at(-1); ab = nova ? [...new Set([...(f.abertas || []), ...ig.abertas])] : [];
    const passou = nova && x.pri && x.pri < h && !x.auto, t = `${ult ? `<p class="mini al-t">⚠ "${esc(x.desc.trim())}" já está paga em ${G.nomeMes(ult)}. Para não contar duas vezes, comece no mês seguinte.</p><button type="button" class="btn sec" data-prox="${G.mesMais(ult, 1)}">Começar em ${G.nomeMes(G.mesMais(ult, 1))}</button>` : ''}${passou ? chips(x, 'antes', 'Os vencimentos até ontem', [['pagas', 'Já foram pagos'], ['abertas', 'Estão em aberto']], true) : ''}${ab.length ? `<div class="chaves">${chave(x, 'tira', `Tirar ${ab.length > 1 ? `as ${ab.length} despesas futuras iguais` : 'a despesa futura igual'}`, ab.length > 1 ? 'Foram lançadas uma a uma e contariam duas vezes.' : 'Foi lançada à mão e contaria duas vezes.')}</div>` : ''}${mudou() ? escolha(x, 'desde', 'A mudança vale a partir de', [0, 1, 2, 3].map(i => G.mesMais(m0, i)).map(y => [y, G.nomeMes(y)])) : ''}`;
    if (cx.dataset.t === t) return; cx.dataset.t = t; cx.innerHTML = t; cx.hidden = !t; ligarCampos(cx, x, () => {}, k => { if (k === 'antes') { cx.dataset.t = ''; extra(); } });
    const b = cx.querySelector('[data-prox]'); if (b) b.onclick = () => { x.pri = `${b.dataset.prox}-${String(Math.min(+x.pri.slice(8), 28)).padStart(2, '0')}`; m.querySelector('[data-f="pri"]').value = x.pri; extra(); };
  };
  async function salvar() {
    if (!x.desc.trim()) { C.toast('Escreva o que é a conta.'); return false; } if (!(x.valor > 0)) { C.toast('Informe o valor.'); return false; }
    if (nova) {
      if (!data(x.pri)) { C.toast('Informe o primeiro vencimento.'); return false; } if (x.pri < G.maisMeses(h, -60)) { C.toast('Use um primeiro vencimento dos últimos 5 anos.', 3500); return false; }
      const de = x.pri.slice(0, 7), n = F.fixaNova({ desc: x.desc.trim(), cat: x.cat, cada: Number(x.cada) || 1, de, pagoAte: x.pri < h && x.antes === 'pagas' ? G.maisDias(h, -1) : '', regras: [{ de, valor: G.r2(x.valor), dia: +x.pri.slice(8), auto: x.auto }], obs: x.obs.trim() });
      await db.gravar('lancamentos', n); if (x.tira) for (const l of ab) await G.excluirLanc(l); C.toast('Conta fixa cadastrada. As próximas despesas já estão no financeiro.', 4000); return void depois();
    }
    const dia = Math.round(x.dia); if (!(dia >= 1 && dia <= 31)) { C.toast('O dia do vencimento vai de 1 a 31.'); return false; }
    Object.assign(f, { desc: x.desc.trim(), cat: x.cat, obs: x.obs.trim() }); if (mudou()) await F.mudarDe(f, x.desde, { valor: G.r2(x.valor), dia, auto: x.auto }, D.lancamentos); else await F.renomear(f, D.lancamentos); C.toast('Conta fixa atualizada.'); depois();
  }
  function sair() {
    const nunca = !f.ate && so && !(deste && deste.venc <= h), acaba = { t: 'Encerrar', prim: true, f: async () => { await F.encerrar(f, ult, D.lancamentos); C.toast('Conta encerrada. O que já passou continua no financeiro.', 4000); depois(); } };
    C.modal(`<h2>${so ? 'Excluir esta conta?' : 'Encerrar ou excluir?'}</h2>${so ? '' : `<p><b>Encerrar:</b> não há mais cobrança a partir de ${G.nomeMes(G.mesMais(ult, 1))}. Os meses anteriores continuam no financeiro.</p>`}${nunca ? '<p>Ela ainda não teve nenhum vencimento. As despesas futuras dela somem do financeiro, e o que já passou não muda.</p>' : '<p><b>Excluir:</b> a conta foi cadastrada por engano. Ela some de todos os meses, menos das despesas que você marcou como pagas uma a uma.</p>'}`, [{ t: 'Cancelar', f: () => {} }, ...(so ? [] : [acaba]), { t: 'Excluir', perigo: true, f: async () => { await F.excluirFixa(f, D); C.toast('Conta fixa excluída.'); depois(); } }]);
  }
  ligarCampos(m.querySelector('.form'), x, extra); const v = m.querySelector('[data-volta]'); if (v) v.onclick = async () => { for (const p of D.pulos.filter(y => y.fixa === f.id)) await db.excluir('lancamentos', p.id); m.remove(); C.toast(pulos.length > 1 ? 'Os meses voltaram.' : 'O mês voltou.'); depois(); };
  extra(); if (nova && !x.desc) setTimeout(() => m.querySelector('[data-f="desc"]')?.focus(), 80); return m;
}

// ---------- saldo ----------
export function janelaSaldo(C, D, depois) {
  const h = G.hojeISO(), tem = !!D.saldo, x = { valor: 0, em: h, neg: false }; let digitou = false;
  const m = janela(C, tem ? 'Corrigir o saldo' : 'Saldo do banco', `<p class="mini">${tem ? `Pelo que está lançado, o app calcula <b>${rs(saldoEm(D, h))}</b> para hoje. Olhe no banco e digite o valor certo.` : 'Olhe no banco quanto a empresa tem hoje. Se há mais de uma conta, some todas.'}</p>
    <div class="linha2">${dinheiro(x, 'valor', 'Saldo no banco')}${campo(x, 'em', 'No dia', `max="${h}"`, 'date')}</div><div class="chaves">${chave(x, 'neg', 'A conta está negativa')}</div>
    <p class="mini">Daqui para a frente, o app soma o que você marcar como recebido e desconta o que marcar como pago. Ele não consulta o banco.</p>`, async () => {
    if (!digitou && !x.valor) { C.toast('Digite o saldo.'); return false; } if (!data(x.em) || x.em > h) { C.toast('Use a data de hoje ou de um dia que já passou.', 3500); return false; }
    const { dif, ts } = await gravarSaldo(D, x.neg ? -Math.abs(x.valor) : x.valor, x.em); await depois(); if (!dif) return void C.toast('Saldo guardado.');
    C.modal(`<h2>${dif > 0 ? 'Há mais no banco do que o app esperava' : 'Há menos no banco do que o app esperava'}</h2><p>O saldo foi guardado. A diferença é de <b>${rs(Math.abs(dif))}</b>. Pode ser ${dif > 0 ? 'um recebimento' : 'uma despesa'} que ninguém lançou.</p><p class="mini">Lançar serve para o resultado do mês ficar certo. O saldo já está corrigido dos dois jeitos.</p>`, [{ t: 'Deixar assim', f: () => {} }, { t: `Lançar ${dif > 0 ? 'o recebimento' : 'a despesa'}`, prim: true, f: () => janelaLanc(C, D, G.lancNovo({ tipo: dif > 0 ? 'rec' : 'desp', valor: Math.abs(dif), venc: x.em, pago: x.em, pgEm: ts, cat: '', desc: '' }), depois, true) }]);
  }, { t: 'Guardar' });
  ligarCampos(m.querySelector('.form'), x, k => { if (k === 'valor') digitou = true; }); setTimeout(() => m.querySelector('[data-f="valor"]')?.focus(), 80); return m;
}
