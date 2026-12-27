// Meu dia: tudo o que pede ação, junto por assunto, e o modo "um por um", que abre os itens em sequência. As regras estão em dia.js.
import * as db from './db.js';
import * as cfg from './config.js';
import * as G from './gestao.js';
import * as R from './clientes.js';
import * as M from './dia.js';
import * as Ass from './assessoria.js';
import { plural } from './analise.js';
import { esc, campo, ligarCampos, janela } from './campos.js';
import { ico, icoAviso } from './icones.js';
import { onde, lugar, contato, FAZ, falaHora } from './agenda.js';
import { janelaGoogle } from './telagagenda.js';
import { avisoVersao } from './aparelho.js';
import { avisoPrazo } from './porteiro.js';
import { palavra } from './laudo.js';
import { situacao } from './pendencias.js';
import { pode, podeTarefa, veValores } from './acesso.js';
import { lerGestao, cli, serv, quando, semValor, rs, janelaTarefa, janelaLanc, cartaoCaixa } from './telagestao.js';
import { janelaBaixa, janelaNota, janelaQr } from './receber.js';
import { janelaCobrar, janelaMensagem, destinos, textoPedido, textoRetomar } from './cobrar.js';
import { noServico } from './telaservico.js';
import { janelaNegociar } from './negociar.js';
import { janelaHoras, naoPedir } from './horas.js';
import { numArt } from './depois.js';
import { acoesDepois } from './teladepois.js';
import { acoesPrazo } from './telaintimacao.js';
import { cabeGuia, rotuloEnvio } from './guiacliente.js';
import { janelaReuniao, novaReuniao, acoesReuniao, comoFoi } from './telareuniao.js';

const { cheio } = R, maiu = t => t.replace(/^./, x => x.toUpperCase());
let C = null, D = null, X = null, modo = '', ender = '', fila = null, aberto = '';   // ender: o endereço da tela aberta; X: as listas do dia; fila: { ks chaves na ordem, i posição } do modo um por um; aberto: a linha aberta na lista
export async function telaDia(ctx, a = '') {
  const h = location.hash; C = ctx; await db.gravarAdiados(); const d = await lerGestao(ctx); if (location.hash !== h) return undefined; D = d; ender = h; X = M.separar(D, C.nomeTrab); modo = a; if (a === 'um') return telaUm(); fila = null; return telaLista(a);
}
const re = async () => { if (location.hash !== ender) return; const y = scrollY; await telaDia(C, modo === 'um' ? 'um' : ''); if (modo !== 'um' && location.hash === ender) scrollTo(0, y); };
const vai = h => { location.hash = h; };

// ---------- o que cada item permite fazer ----------
const lancDe = a => D.lancamentos.find(l => l.id === a.lid), tarDe = a => (a.a === 'tarefa' ? D.atividades.find(t => t.id === a.id) : null), servDe = a => serv(a.sid), cliDe = a => cli(a.cid || servDe(a)?.clienteId || lancDe(a)?.clienteId);
const QUEM = { pedido: 'aprova', enviar: 'aprova', proposta: 'aprova', receber: 'cobra', nota: 'cobra', vistoria: 'visita', marcar: 'visita', passou: 'visita', visitou: 'visita', entregar: 'laudo', prazo: 'laudo', mudou: 'laudo' };
// depois de responder ou de retomar, o app lembra de novo em alguns dias úteis. Com uma tarefa já marcada para o serviço, nada muda
async function lembrar(s, titulo, dias = 2) {
  if (D.atividades.some(t => t.servicoId === s.id && !t.feitoEm && t.data)) return; const t = G.tarefaNova({ tipo: 'Ligar ou escrever', titulo, data: G.maisUteis(X.h, dias), servicoId: s.id, clienteId: s.clienteId, quem: s.resp || '' });
  await db.gravar('atividades', t); D.atividades.push(t); C.toast(`Anotado. O app lembra em ${G.dataBR(t.data).slice(0, 5)}, se não houver resposta.`, 6000, { t: 'Desfazer', f: async () => { await db.excluir('atividades', t.id); re(); } });
}
const VER = 'Ver a resposta do cliente', retoma = s => `Retomar a proposta${s.numero ? ` ${s.numero}` : ''}`;
function escrever(s, c, retomar) {
  const E = cfg.ler(), ed = c?.edifs.find(e => e.id === s.edId), sv = G.tipoServ(s.tipo).t;
  janelaMensagem(C, { t: retomar ? retoma(s) : 'Responder ao pedido', sub: [c && R.nomeCli(c), sv].filter(Boolean).join('\u00A0· '), c, ds: destinos(c, 'aprova'), texto: quem => (retomar ? textoRetomar : textoPedido)(s, { c, ed, quem, E }), assunto: retomar ? `Proposta ${s.numero || ''}: ${E.nome}`.replace(' :', ':') : `${sv}: ${E.nome}`, anotar: () => lembrar(s, retomar ? retoma(s) : VER, retomar ? 3 : 2), fim: re });
}
async function feito(t) { const por = async d => { t.feitoEm = d; await db.gravar('atividades', t); await re(); }; await por(X.h); C.toast(`Feito: ${t.titulo || t.tipo}.`, 7000, { t: 'Desfazer', f: () => por('') }); }
function outraData(titulo, d, f, rot = 'Nova data') { const x = { d }, m = janela(C, titulo, campo(x, 'd', rot, '', 'date'), async () => { if (!x.d) { C.toast('Escolha a data.'); return false; } await f(x.d); re(); }); ligarCampos(m, x, () => {}); }
async function semNota(l) { const ant = l.nf; l.nf = 'nao'; await G.gravarLanc(l); await re(); C.toast('Marcado: não precisa de nota.', 6000, { t: 'Desfazer', f: async () => { l.nf = ant; await G.gravarLanc(l); re(); } }); }

// cada ação: { t texto, f função } ou { t, h link }. p: a principal
function acoesDe(a) {
  const s = servDe(a), c = cliDe(a), l = lancDe(a), t = tarDe(a), vs = s ? D.vistorias.filter(v => v.servicoId === s.id) : [], v = vs.find(y => !y.emitidoEm) || vs.find(y => y.mudou) || vs[0], of = s && !v && (D.fora || []).find(y => y.servicoId === s.id), din = veValores();   // of: o laudo já existe, em outro aparelho da equipe
  const B = (tx, f, p) => ({ t: tx, f, p }), A = (tx, h, p) => ({ t: tx, h, p }), S = (tx, ac, p) => B(tx, () => noServico(C, s.id, ac, re), p), dataL = B('Mudar a data', () => outraData('Mudar o vencimento', l.venc, async d => { l.venc = d; await G.gravarLanc(l); }, 'Vence em'));
  const doc = s ? G.nomeDoc(s.tipo) : 'laudo', tl = s && pode('laudos') && G.tipoServ(s.tipo).laudo, abrir = p => (v ? A(`Abrir o ${palavra(v)}`, `#/v/${v.id}${situacao(v).tela || ''}`, p) : of ? A(`Ver onde está o ${of.pal}`, `#/v/${of.id}`, p) : S(tl ? `Começar o ${doc}` : 'Começar', 'laudo', p));
  switch (a.a) {
    case 'tarefa': { if (t.meio && G.ehReuniao(t)) { const r = acoesReuniao(C, D, t, re); return [...r, B('Feito', () => feito(t), !r.some(x => x.p)), B('Mudar', () => janelaTarefa(C, D, t, re))]; } const msg = s && c && t.tipo === 'Ligar ou escrever' && ['contato', 'proposta'].includes(s.etapa); return [...(msg ? [B('Escrever', () => escrever(s, c, s.etapa === 'proposta'), true)] : []), B('Feito', () => feito(t), !msg), B('Mudar a data', () => outraData('Mudar a data da tarefa', t.data, async d => { t.data = d; await db.gravar('atividades', t); })), B('Editar', () => janelaTarefa(C, D, t, re))]; }
    case 'nota': return [B('Já emiti', () => janelaNota(C, D, l, re), true), B('Não precisa', () => semNota(l))];
    case 'receber': return [B('Cobrar', () => janelaCobrar(C, D, l, re), true), B('Recebi', () => janelaBaixa(C, D, l, re)), B('QR Code', () => janelaQr(C, { valor: l.valor, sub: [l.desc, c && R.nomeCli(c)].filter(cheio).join('\u00A0· '), fechou: re, recebi: () => janelaBaixa(C, D, l, re, { forma: 'PIX' }) })), dataL];
    case 'pagar': return [B('Paguei', () => janelaBaixa(C, D, l, re), true), dataL];
    case 'imposto': return [B('Lançar a guia', () => janelaLanc(C, D, G.lancNovo({ tipo: 'desp', cat: 'Impostos', desc: `Imposto de ${G.nomeMes(a.id)}`, valor: a.v, venc: a.d }), re, true), true), A('Ver a situação', a.h)];
    case 'pedido': return [B('Responder', () => escrever(s, c, false), true), ...(pode('precos') ? [A('Montar a proposta', `#/s/${s.id}/proposta`)] : []), S('Marcar visita', 'visita'), B('Já respondi', async () => { await lembrar(s, VER); re(); }), ...(din ? [S('Não fechou', 'perdeu')] : [])];
    case 'enviar': return [A('Abrir a proposta', `#/s/${s.id}/proposta`, true), S('Não fechou', 'perdeu')];
    case 'proposta': return [B('Retomar', () => escrever(s, c, true), true), S('Cliente aceitou', 'aceitou'), ...(G.tipoServ(s.tipo).mensal || !s.valor ? [] : [B('Negociar', () => janelaNegociar(C, D, s, re))]), S('Não fechou', 'perdeu')];
    case 'marcar': return [S('Marcar a data', 'vistoria', true), ...(G.ehVisita(s.tipo) ? [] : [abrir()])];
    case 'vistoria': { const g = cabeGuia(s) && s.vistoria > X.h ? rotuloEnvio(D, s) : ''; return [...(g ? [A(g, `#/s/${s.id}/guia`, true)] : []), G.ehVisita(s.tipo) ? S('Registrar a visita', 'visitou', !g) : abrir(!g), S('Mudar a data', 'vistoria')]; }
    case 'laudo': return [A('Abrir', a.h, true)];
    case 'passou': return [abrir(true), S('Mudar a data', 'vistoria')];
    case 'visitou': return [S('Registrar a visita', 'visitou', true), S('Mudar a data', 'vistoria')];
    case 'mudou': return [A(`Abrir o ${doc}`, a.h, true), S('Registrar a entrega', 'entrega')];
    case 'entregar': return [S('Registrar a entrega', 'entrega', true), abrir()];
    case 'prazo': return [Ass.ehAssess(s) ? A('Abrir o painel do prédio', `#/a/${s.id}`, true) : abrir(true), S('Registrar a entrega', 'entrega'), B('Mudar a data', () => outraData('Mudar o prazo de entrega', s.entrega, async d => { s.entrega = d; await db.gravar('servicos', s); }, 'Entregar até'))];
    case 'valor': return [S('Lançar o valor', 'lancar', true), S('Concluir', 'concluir')];
    case 'lancar': return [S('Lançar o recebimento', 'lancar', true), S('Concluir', 'concluir')];
    case 'concluir': return [S('Concluir o serviço', 'concluir', true)];
    case 'horas': return [B('Anotar as horas', () => janelaHoras(C, s, v, re), true), B('Não anotar neste serviço', async () => { await naoPedir(s.id); await re(); C.toast('O app não pede mais as horas deste serviço.', 6000, { t: 'Desfazer', f: async () => { await naoPedir(s.id, false); re(); } }); })];
    case 'depois': return acoesDepois(C, D, s, a.pk, re);
    case 'proc': return acoesPrazo(C, D, a.id, re);
    case 'renovar': return [B('Novo serviço', () => { sessionStorage.setItem('fmm-tipo-novo', a.tp || 'insp'); vai(`#/gestao/novo/${a.cid}${a.eid ? `/${a.eid}` : ''}`); }, true), A(a.tp === 'loc' ? 'Abrir a vistoria de entrada' : 'Abrir o imóvel', a.h)];
    default: return [A('Abrir', a.h, true)];
  }
}
// o que ajuda a resolver sem abrir outra tela: contato, endereço, relato, valor e datas
function detalhe(a) {
  const s = servDe(a), c = cliDe(a), l = lancDe(a), t = tarDe(a), ed = c?.edifs.find(e => e.id === s?.edId), out = [], por = (r, v) => { if (cheio(v)) out.push([r, v]); }, vai2 = ['vistoria', 'marcar', 'passou', 'visitou', 'laudo'].includes(a.a) || t?.tipo === 'Visita', loc = a.local || (vai2 ? onde(c, s?.edId) : t?.meio ? lugar(t, c, s?.edId) : null);
  if (['pedido', 'enviar', 'proposta'].includes(a.a)) { por('Serviço', s.titulo || G.tipoServ(s.tipo).t); if (a.a !== 'proposta') por('Pedido em', G.dataBR(s.criadoEm)); por('Imóvel', ed && [R.nomeEd(ed) !== R.nomeCli(c) && R.nomeEd(ed), ed.cidade].filter(cheio).join(', ')); }
  if (a.a === 'proposta' || a.a === 'enviar') { por('Valor', s.valor ? rs(s.valor) : ''); por('Enviada em', s.propEm && G.dataBR(s.propEm)); por('Vale até', s.validade && G.dataBR(s.validade)); }
  if (l) { por(l.pago ? 'Recebido em' : 'Vence em', G.dataBR(l.pago || l.venc)); por('Cobrado em', (l.cobr || []).map(d => G.dataBR(d).slice(0, 5)).join(', ')); por('Observação', l.obs); }
  if (t?.meio) por('Como', comoFoi(t)); if (loc) por('Endereço', [loc.endereco, loc.cidade].filter(cheio).join(', ')); if (t) por('Observação', t.obs); if (a.pk === 'art') por('Nº da ART', numArt(D, s)); if (a.pk) por('Entregue em', s.entregueEm && G.dataBR(s.entregueEm));
  const p = a.tel !== undefined ? { tel: a.tel, nome: '' } : contato(c, QUEM[a.a] || FAZ[t?.tipo] || 'aprova'), tel = String(p.tel || '').replace(/\D/g, ''), rota = loc && R.linkRota(loc), pn = cheio(p.nome) ? ` para ${esc(p.nome.trim().split(' ')[0])}` : '';
  return `${out.length ? `<dl class="dia-f">${out.map(([r, v]) => `<div><dt>${r}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}${a.a === 'pedido' && cheio(s.obs) ? `<blockquote>${esc(s.obs)}</blockquote>` : ''}${a.nota ? `<p class="mini">${esc(a.nota)}</p>` : ''}
    <div class="rapidos">${rota ? `<a href="${esc(rota)}" target="_blank" rel="noopener">${ico('rota', 1.8)}Rota</a>` : ''}${tel.length > 7 ? `<a href="tel:${tel}">${ico('tel', 1.8)}Ligar${pn}</a>` : ''}${s ? `<a href="#/s/${s.id}">${ico('doc', 1.8)}Serviço</a>` : ''}${c ? `<a href="#/c/${c.id}">${ico('contato', 1.8)}Cliente</a>` : ''}</div>`;
}
const botoes = a => acoesDe(a).map((x, i) => (x.h ? `<a class="btn ${x.p ? 'prim' : 'sec'}" href="${esc(x.h)}" ${x.fora ? 'target="_blank" rel="noopener"' : ''}>${esc(x.t)}</a>` : `<button type="button" class="btn ${x.p ? 'prim' : 'sec'}" data-da="${i}">${esc(x.t)}</button>`)).join('');
const ligarBotoes = (cx, a) => { const l = acoesDe(a); cx.querySelectorAll('[data-da]').forEach(b => { b.onclick = () => l[+b.dataset.da].f(); }); };
// compromisso com hora não se adia: muda-se a data
const adiavel = a => !['vistoria', 'laudo'].includes(a.a);
function janelaAdiar(a) {
  const h = X.h, t = tarDe(a), x = { d: '' }; let seg = G.maisDias(h, 1); while (new Date(`${seg}T12:00`).getDay() !== 1) seg = G.maisDias(seg, 1);
  const por = async d => { m.remove(); if (t) { t.data = d; await db.gravar('atividades', t); } else M.adiar(a, d); await re(); C.toast(`Volta em ${G.dataBR(d)}.`, 5000, { t: 'Desfazer', f: async () => { if (t) { t.data = a.d; await db.gravar('atividades', t); } else M.adiar(a); re(); } }); };
  const m = C.modal(`<h2>Adiar para quando?</h2><p class="mini">${t ? 'A data da tarefa muda.' : 'Só o aviso some até lá. As datas do serviço e do pagamento não mudam.'}</p><div class="opcoes esq">${[...new Map([[G.maisDias(h, 1), 'Amanhã'], [G.maisDias(h, 3), 'Daqui a 3 dias'], [seg, 'Segunda-feira']])].map(([d, r]) => `<button class="btn sec" data-ad="${d}">${r}<small>${G.dataBR(d)}</small></button>`).join('')}</div><div class="form">${campo(x, 'd', 'Outra data', `min="${G.maisDias(h, 1)}"`, 'date')}</div>`, [{ t: 'Cancelar', f: () => {} }, { t: 'Adiar', prim: true, f: () => {} }]);
  ligarCampos(m, x, () => {}); m.querySelectorAll('[data-ad]').forEach(b => { b.onclick = () => por(b.dataset.ad); }); m.querySelector('.mbot .prim').onclick = () => (x.d > h ? por(x.d) : C.toast('Escolha um dia depois de hoje.'));
}

// ---------- lista ----------
const item = a => { const k = M.chaveDe(a); return `<details class="dia-i ${(a.n < 0 || a.al) && !['pedido', 'proposta', 'acomp'].includes(a.g) ? 'at' : ''}" data-k="${esc(k)}" ${aberto === k ? 'open' : ''}><summary class="faz"><i>${ico(icoAviso(a))}</i><span><b>${esc(semValor(a.t))}</b><small>${esc(a.s)}</small></span><em>${quando(a.n)}</em></summary><div class="dia-c"></div></details>`; };
function telaLista(ass) {
  const gs = M.grupos(X.agora), n = X.agora.length, goo = D.google.filter(e => e.data === X.h), bloco = (t, l, x = item) => `<details class="mais"><summary>${t} <small class="n">${l.length}</small></summary><div class="fazer">${l.map(x).join('')}</div></details>`;
  C.app.innerHTML = `${C.topo('Meu dia')}<main class="pad gest dia">${avisoVersao()}${avisoPrazo()}<p class="dia-d">${maiu(new Date(`${X.h}T12:00`).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }))}</p>
    ${n > 1 ? `<a class="btn prim grande" href="#/dia/um">Fazer um por um: ${n} itens</a>` : ''}
    ${podeTarefa() ? `<div class="atalhos ${pode('servicos') ? 'tres' : ''}">${pode('servicos') ? '<a class="btn sec" href="#/gestao/novo">+ Serviço</a>' : ''}<button class="btn sec" data-nt>+ Tarefa</button><button class="btn sec" data-nr>+ Reunião</button></div>` : ''}
    ${gs.map(g => `<section data-ass="${g.k}"><h2>${g.t} <small>${g.l.length}</small></h2><div class="fazer">${g.l.map(item).join('')}</div></section>`).join('') || (podeTarefa() ? `<div class="cx"><b>Tudo em dia.</b><p class="mini">${pode('servicos') ? 'Pedidos, compromissos, prazos' : 'Compromissos, prazos'}${veValores() ? ', pagamentos e propostas' : ' e tarefas'} aparecem aqui quando pedirem ação.${X.depois.length || !pode('servicos') ? '' : ' Para começar, cadastre o próximo pedido em "+ Serviço".'}</p></div>` : '<div class="cx"><b>Nada para hoje.</b><p class="mini">Aqui aparecem os compromissos e os prazos das partes do app que foram liberadas para você.</p><a class="btn sec" href="#/conta">Ver o que foi liberado</a></div>')}
    ${goo.length ? `<h2>No Google, hoje <small>${goo.length}</small></h2><div class="fazer dep">${goo.map(e => `<button type="button" class="faz" data-gg="${esc(e.id)}"><i>${ico('agenda')}</i><span><b>${esc(e.t)}</b><small>${esc([e.hora ? `às ${falaHora(e.hora)}` : 'dia todo', e.s].join('\u00A0· '))}</small></span></button>`).join('')}</div>` : ''}${X.depois.length ? bloco('Próximos dias', X.depois) : ''}${X.acomp.length ? bloco('Para acompanhar', X.acomp) : ''}
    ${X.adiados.length ? bloco('Adiados', X.adiados, a => `<div class="faz ad"><i>${ico(icoAviso(a))}</i><span><b>${esc(semValor(a.t))}</b><small>${esc([`volta em ${G.dataBR(a.ate).slice(0, 5)}`, a.s].join('\u00A0· '))}</small></span><button type="button" class="btn sec mini-btn" data-tz="${esc(M.chaveDe(a))}">Trazer de volta</button></div>`) : ''}
    ${cartaoCaixa()}<a class="btn link" href="#/gestao/agenda">Abrir a agenda completa</a></main>`;
  const todos = new Map([...X.agora, ...X.depois, ...X.acomp].map(a => [M.chaveDe(a), a]));
  // os botões de cada linha só são montados quando ela abre. Uma linha aberta de cada vez
  const encher = d => { const a = todos.get(d.dataset.k), cx = d.querySelector('.dia-c'); if (!a || cx.firstChild) return; cx.innerHTML = `${detalhe(a)}<div class="prox-b">${botoes(a)}${adiavel(a) ? '<button type="button" class="btn link" data-adia>Adiar</button>' : ''}</div>`; ligarBotoes(cx, a); const b = cx.querySelector('[data-adia]'); if (b) b.onclick = () => janelaAdiar(a); };
  C.app.querySelectorAll('.dia-i').forEach(d => { if (d.open) encher(d); d.ontoggle = () => { if (d.open) { encher(d); aberto = d.dataset.k; C.app.querySelectorAll('.dia-i[open]').forEach(o => { if (o !== d) o.open = false; }); } else if (aberto === d.dataset.k) aberto = ''; }; });
  C.app.querySelectorAll('[data-gg]').forEach(b => { b.onclick = () => janelaGoogle(C, goo.find(e => e.id === b.dataset.gg), re); });
  if (podeTarefa()) { C.app.querySelector('[data-nt]').onclick = () => janelaTarefa(C, D, G.tarefaNova(), re, true); C.app.querySelector('[data-nr]').onclick = () => janelaReuniao(C, D, novaReuniao(D), re, true); }
  C.app.querySelectorAll('[data-tz]').forEach(b => { b.onclick = () => { const a = X.adiados.find(y => M.chaveDe(y) === b.dataset.tz); M.adiar(a); re(); }; });
  const g = ass && C.app.querySelector(`[data-ass="${CSS.escape(ass)}"]`); if (g) setTimeout(() => g.scrollIntoView({ block: 'start' }), 60);
}

// ---------- um por um ----------
// a ordem é a da lista por assunto. O que se resolve sai da fila; o que nasce no caminho (a nota de um pagamento, por exemplo) entra no fim
function telaUm() {
  const ord = M.grupos(X.agora).flatMap(g => g.l), vivos = new Map(ord.map(a => [M.chaveDe(a), a])); fila ||= { ks: [...vivos.keys()], i: 0 };
  for (const k of vivos.keys()) if (!fila.ks.includes(k)) fila.ks.push(k); while (fila.i < fila.ks.length && !vivos.has(fila.ks[fila.i])) fila.i++;
  let ant = fila.i - 1; while (ant >= 0 && !vivos.has(fila.ks[ant])) ant--; const n = fila.ks.length, a = vivos.get(fila.ks[fila.i]), ad = X.adiados.filter(y => fila.ks.includes(M.chaveDe(y))).length, ok = fila.ks.filter(k => !vivos.has(k)).length - ad, resta = vivos.size;
  if (!a) {
    C.app.innerHTML = `${C.topo('Um por um', '#/dia')}<main class="pad gest dia"><section class="cx um-c"><h2 tabindex="-1">${!n ? 'Nada para agora' : resta ? 'Você passou por tudo' : 'Tudo resolvido'}</h2>${n ? `<p>${[ok && plural(ok, 'item resolvido', 'itens resolvidos'), ad && plural(ad, 'adiado', 'adiados'), resta && plural(resta, 'ficou para depois', 'ficaram para depois')].filter(Boolean).join(', ')}.</p>` : '<p>Não há pedidos, prazos ou pagamentos pedindo ação hoje.</p>'}
      <div class="prox-b">${resta ? '<button type="button" class="btn prim" data-de-novo>Rever os que ficaram</button>' : ''}<a class="btn ${resta ? 'sec' : 'prim'}" href="#/dia">Ver a lista</a><a class="btn sec" href="#/">Ir para o início</a></div></section></main>`;
    const b = C.app.querySelector('[data-de-novo]'); if (b) b.onclick = () => { fila = null; telaUm(); }; C.app.querySelector('.um-c h2').focus({ preventScroll: true }); return;
  }
  C.app.innerHTML = `${C.topo('Um por um', '#/dia')}<main class="pad gest dia"><div class="um-p"><span>${fila.i + 1} de ${n}</span><i><b style="width:${Math.round((100 * (fila.i + 1)) / n)}%"></b></i></div>
    <section class="cx um-c ${(a.n < 0 || a.al) && !['pedido', 'proposta', 'acomp'].includes(a.g) ? 'at' : ''}"><span class="mini t">${G.ASSUNTOS.find(y => y[0] === a.g)[1]} · ${quando(a.n)}</span><h2 tabindex="-1">${esc(semValor(a.t))}</h2><p>${esc(a.s)}</p>${detalhe(a)}<div class="prox-b" data-bts>${botoes(a)}</div></section>
    <div class="linha3 bts um-n"><button type="button" class="btn sec" data-u="ant" ${ant < 0 ? 'disabled' : ''}>‹ Voltar</button><button type="button" class="btn sec" data-u="adiar" ${adiavel(a) ? '' : 'disabled'}>Adiar</button><button type="button" class="btn sec" data-u="pular">Pular ›</button></div></main>`;
  ligarBotoes(C.app.querySelector('[data-bts]'), a); const muda = i => { fila.i = i; telaUm(); scrollTo(0, 0); };
  C.app.querySelectorAll('[data-u]').forEach(b => { b.onclick = () => (b.dataset.u === 'ant' ? muda(ant) : b.dataset.u === 'pular' ? muda(fila.i + 1) : janelaAdiar(a)); }); C.app.querySelector('.um-c h2').focus({ preventScroll: true });
}
