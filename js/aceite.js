// Aceite da proposta: valor combinado, como o cliente vai pagar, a prova do aceite, o prazo e a ART.
// Ao fechar, o app lança os recebimentos, a taxa da ART e o lembrete de registrá-la.
import * as db from './db.js';
import * as cfg from './config.js';
import * as G from './gestao.js';
import * as R from './clientes.js';
import * as K from './cartao.js';
import { plural } from './analise.js';
import { pagDe, opcoesDe } from './propostas.js';
import { notaPadrao } from './receber.js';
import { guardarArquivo } from './comprovante.js';
import { cabe } from './prazo.js';
import { esc, campo, area, chips, dinheiro, numero, escolha, chave, ligarCampos, janela, telaArquivo } from './campos.js';

const { cheio } = R;
export const COMO = [['zap', 'WhatsApp'], ['mail', 'E-mail'], ['ass', 'Proposta assinada'], ['tel', 'Telefone'], ['pes', 'Pessoalmente']];
const nomeComo = k => (COMO.find(c => c[0] === k) || ['', ''])[1];
export const quemAprova = c => (c && ((c.contatos || []).find(k => k.faz?.includes('aprova') && cheio(k.nome)) || R.responsavel(c))) || null;

// ---------- prova do aceite ----------
// x: { como, quem, txt }; o arquivo (print ou proposta assinada) só é gravado quando a janela é confirmada
const camposProva = (x, arq) => `${chips(x, 'como', 'Como o cliente aceitou', COMO)}${campo(x, 'quem', 'Quem aceitou', 'placeholder="nome e CPF, como na resposta"')}
  ${['zap', 'mail'].includes(x.como) ? area(x, 'txt', 'Mensagem do aceite', 'placeholder="cole aqui a resposta do cliente"') : ''}
  ${x.como && x.como !== 'tel' ? `<div class="linha2 bts"><label class="btn sec">${arq ? 'Trocar o arquivo' : x.como === 'ass' ? 'Anexar a proposta assinada' : 'Anexar o print'}<input type="file" accept="image/*,application/pdf" data-prova hidden></label>${arq ? `<p class="mini">${esc(arq.nome)}</p>` : ''}</div>` : ''}`;

const provaDe = (x, em, ant) => ({ ...(ant || {}), em, como: x.como, quem: x.quem.trim(), txt: ['zap', 'mail'].includes(x.como) ? x.txt.trim() : '' });
// guardar ou completar a prova de um serviço já fechado
export function janelaProva(C, s, fim) {
  const a = s.aceite || {}, x = { em: a.em || s.fechadoEm || G.hojeISO(), como: a.como || '', quem: a.quem || '', txt: a.txt || '' }; let arq = a.arq || null, novo = null;
  const m = janela(C, 'Aceite da proposta', '', async () => {
    if (!x.como) { C.toast('Escolha como o cliente aceitou.'); return false; } let g = a.arq; if (novo) { try { g = await guardarArquivo(novo); } catch (e) { C.toast(`O arquivo não foi guardado: ${e.message}`, 5000); return false; } if (a.arq) await db.excluirFoto(a.arq.id); }
    s.aceite = { ...provaDe(x, x.em, a), ...(g ? { arq: g } : {}) }; await db.gravar('servicos', s); C.toast('Aceite guardado.'); fim(); });
  const des = () => { const f = m.querySelector('.form'); f.innerHTML = `${campo(x, 'em', 'Aceito em', '', 'date')}${camposProva(x, arq)}`; ligarCampos(f, x, () => {}, k => { if (k === 'como') des(); }); const i = f.querySelector('[data-prova]'); if (i) i.onchange = () => { if (i.files[0]) { novo = i.files[0]; arq = { nome: novo.name }; des(); } }; }; des();
}
export function blocoAceite(s) {
  const a = s.aceite, por = a && [a.em && `em ${G.dataBR(a.em)}`, a.como && { ass: 'com a proposta assinada', tel: 'por telefone', pes: 'pessoalmente' }[a.como] || a?.como && `por ${nomeComo(a.como)}`, cheio(a.quem) && `por ${a.quem}`].filter(Boolean).join(', ');
  if (!s.fechadoEm || s.etapa === 'perdido') return ''; if (!a?.como) return '<div class="cx aceite"><b>Aceite do cliente</b><p class="mini">Guarde a resposta do cliente: ela é a prova do que foi combinado.</p><button type="button" class="btn sec" data-ace="mudar">Guardar o aceite</button></div>';
  return `<div class="cx aceite"><b>Aceite do cliente</b><p class="mini">${esc(por.replace(/^./, x => x.toUpperCase()))}.</p>${cheio(a.txt) ? `<blockquote>${esc(a.txt)}</blockquote>` : ''}<div class="linha2 bts">${a.arq ? `<button type="button" class="btn sec" data-ace="ver">${a.como === 'ass' ? 'Ver a proposta assinada' : 'Ver o arquivo'}</button>` : ''}<button type="button" class="btn sec" data-ace="mudar">Mudar</button></div></div>`;
}
export const ligarAceite = (C, s, re) => C.app.querySelectorAll('[data-ace]').forEach(b => { b.onclick = async () => { if (b.dataset.ace === 'mudar') return janelaProva(C, s, re); const f = await db.lerFoto(s.aceite.arq.id); if (f) telaArquivo(C, f, s.aceite.arq.nome, s.aceite.arq.tipo); else C.toast('O arquivo não está neste aparelho.'); }; });

// ---------- cliente aceitou ----------
// fim(): refaz a tela de quem chamou
export function janelaAceite(C, D, s, fim) {
  const E = cfg.ler(), t = G.tipoServ(s.tipo), P = G.precos(E), h = G.hojeISO(), c = D.clientes.find(k => k.id === s.clienteId), dele = l => l.servicoId === s.id, ja = D.lancamentos.some(l => dele(l) && l.tipo === 'rec'), pg = pagDe(s, P), ate = K.semJuros(P);
  const temArt = D.atividades.some(a => a.servicoId === s.id && /\bART\b/.test(a.titulo)), temCusto = D.lancamentos.some(l => dele(l) && l.tipo === 'desp' && l.cat === 'ART e taxas');
  const vis = G.ehVisita(s.tipo), semArt = s.tipo === 'visita', x = { valor: s.valor || 0, cond: s.cond || (t.mensal ? 'parc' : ''), n: t.mensal ? 12 : 2, vezes: String(pg.c12 ? pg.cn || 12 : ate), meio: pg.cm || 'link', prazo: s.prazo || '', em: h, entrega: s.entrega || '', pix: P.pix > 0, art: !temArt && !semArt, artC: !temCusto && !semArt && P.art > 0, artV: P.art || 0, como: '', quem: quemAprova(c)?.nome || (c?.perfil === 'pessoa' ? c.nome : ''), txt: '' }; let novo = null;
  const deVist = E.prazoDe !== 'aceite', entregaEm = () => x.entrega || (Number(x.prazo) ? G.maisUteis(deVist && s.vistoria ? s.vistoria : x.em, Number(x.prazo)) : '');
  const lista = () => (t.mensal ? Array.from({ length: Math.max(1, Math.round(x.n) || 1) }, (_, i) => ({ desc: `Mensalidade ${i + 1} de ${Math.round(x.n)}`, valor: G.r2(x.valor), venc: G.maisMeses(x.em, i) })) : G.parcelas(x.cond === 'avista' && P.pix && x.pix ? G.r2(x.valor * (1 - P.pix)) : x.valor, x.cond, { hoje: x.em, entrega: entregaEm(), n: x.cond === 'cartao' ? x.vezes : x.n, meio: x.meio, ent: pg.ent, visita: vis }));
  const diaArt = () => [G.maisUteis(h, 1), s.vistoria].filter(d => d >= h).sort()[0];
  const m = janela(C, 'Cliente aceitou', '', async () => {
    if (!ja && !x.cond) { C.toast('Escolha como o cliente vai pagar, ou "Combinar depois".', 3500); return false; } if (!ja && x.cond !== 'depois' && !(x.valor > 0)) { C.toast('Informe o valor combinado.'); return false; }
    let arq = s.aceite?.arq || null; if (novo) { try { arq = await guardarArquivo(novo); } catch (e) { C.toast(`O arquivo não foi guardado: ${e.message}`, 5000); return false; } }
    const l = ja ? [] : lista(), v = !t.mensal && l.length ? G.soma(l) : G.r2(x.valor), serie = t.mensal && l.length > 1 ? db.uid() : ''; Object.assign(s, { valor: v, cond: x.cond, prazo: x.prazo, entrega: entregaEm(), aceite: { ...provaDe(x, x.em, s.aceite), ...(arq ? { arq } : {}) } }); G.mudarEtapa(s, 'fechado', x.em);
    for (const p of l) await G.gravarLanc(G.lancNovo({ ...p, servicoId: s.id, clienteId: s.clienteId, cat: 'Serviços', ...(notaPadrao() ? { nf: notaPadrao() } : {}), ...(serie ? { serie } : {}) }));
    if (x.art && !temArt) await db.gravar('atividades', G.tarefaNova({ titulo: 'Registrar a ART', data: diaArt(), obs: 'Antes de começar o serviço.', servicoId: s.id, clienteId: s.clienteId, quem: s.resp || '' }));
    const custo = !temCusto && x.artC && x.artV > 0; if (custo) await G.gravarLanc(G.lancNovo({ tipo: 'desp', cat: 'ART e taxas', desc: 'ART do serviço', valor: G.r2(x.artV), venc: diaArt(), servicoId: s.id, clienteId: s.clienteId }));
    await db.gravar('servicos', s); C.toast(['Serviço fechado.', l.length && `${plural(l.length, 'recebimento lançado', 'recebimentos lançados')}.`, x.art && !temArt && 'Lembrete da ART na agenda.', custo && 'Taxa da ART nos custos.'].filter(Boolean).join(' '), 4000); fim(); }, { t: 'Fechar o serviço' });
  const f = m.querySelector('.form');
  const pagar = () => { if (ja) return '<p class="mini">Os recebimentos deste serviço já estão lançados.</p>'; if (t.mensal) return `${numero(x, 'n', 'Quantos meses lançar', '', 'inputmode="numeric"')}<div data-prev></div>`;
    const op = opcoesDe(s, P, x.valor, { meio: x.meio });
    return `${chips(x, 'cond', 'Como o cliente vai pagar', G.COND_PAG, true)}${x.cond === 'parc' ? numero(x, 'n', 'Quantas parcelas', '', 'inputmode="numeric"') : ''}${x.cond === 'avista' && P.pix ? `<div class="chaves">${chave(x, 'pix', `Com ${G.n1(P.pix * 100)}% de desconto no PIX`)}</div>` : ''}
      ${x.cond === 'cartao' ? `${escolha(x, 'vezes', 'Em quantas vezes', op.map(o => [o.n, `${o.n > 1 ? `${o.n} × ` : ''}${G.brl(o.parcela)}${o.nosso ? (o.n > 1 ? ', sem juros' : '') : o.sem ? ', falta a taxa em Preços' : `, total de ${G.brl(o.total)} com a taxa`}`]))}${chips(x, 'meio', 'Por onde vai passar', K.MEIOS, true)}` : ''}<div data-prev></div>`; };
  const prev = () => {
    const p = f.querySelector('[data-prev]'), q = f.querySelector('[data-fim]'); q.textContent = !x.entrega && entregaEm() ? `Sem data escolhida, fica ${G.dataBR(entregaEm())}: ${plural(Number(x.prazo), 'dia útil', 'dias úteis')} depois ${deVist && s.vistoria ? 'da vistoria' : 'do aceite'}${deVist && !s.vistoria ? ', até você marcar a vistoria' : ''}.` : ''; const cb = !t.mensal && !vis && entregaEm() ? cabe(D, E, s, h) : null; f.querySelector('[data-fila]').innerHTML = cb && cb.fim > entregaEm() ? `⚠ Com a fila de hoje, este serviço fica pronto em ${G.dataBR(cb.fim)}. Combine outra data ou reserve mais horas.` : ''; if (!p) return;
    if (!t.mensal && !x.cond) { p.innerHTML = ''; return; } const l = lista(); p.innerHTML = l.length ? `<p class="mini">O app lança:</p><ul class="lista-s">${l.slice(0, 4).map(y => `<li>${G.dataBR(y.venc)}: ${G.brl(y.valor)}, ${esc(y.desc.replace(/^./, z => z.toLowerCase()))}</li>`).join('')}${l.length > 4 ? `<li>e mais ${l.length - 4}, um por mês</li>` : ''}</ul>${x.cond === 'cartao' ? '<p class="mini">A taxa do cartão entra quando você registrar o recebimento.</p>' : ''}` : '<p class="mini">Nada é lançado agora. Lance depois, na aba Valores.</p>'; };
  const des = () => {
    f.innerHTML = `<div class="linha2">${dinheiro(x, 'valor', t.mensal ? 'Valor por mês' : 'Valor combinado')}${campo(x, 'em', 'Aceito em', '', 'date')}</div>${pagar()}
      <h2>Prova do aceite</h2>${camposProva(x, novo && { nome: novo.name })}
      ${t.mensal ? '' : `<h2>Prazo</h2><div class="linha2">${numero(x, 'prazo', 'Prazo', 'dias úteis', 'inputmode="numeric"')}${campo(x, 'entrega', 'Entregar até', '', 'date')}</div>`}<p class="mini" data-fim></p><p class="mini al-t" data-fila></p>
      ${semArt || (temArt && temCusto) ? '' : `<h2>ART</h2><div class="chaves">${temArt ? '' : chave(x, 'art', 'Lembrar de registrar a ART', 'ela precisa ser registrada antes de o serviço começar')}${temCusto ? '' : chave(x, 'artC', 'Lançar a taxa da ART nos custos')}</div>${!temCusto && x.artC ? dinheiro(x, 'artV', 'Valor da taxa') : ''}`}`;
    const i = f.querySelector('[data-prova]'); if (i) i.onchange = () => { if (i.files[0]) { novo = i.files[0]; des(); } };
    ligarCampos(f, x, k => { if (['pix', 'artC'].includes(k)) des(); else prev(); }, k => { if (['cond', 'como', 'meio', 'valor'].includes(k)) des(); }); prev();
  }; des(); return m;
}
