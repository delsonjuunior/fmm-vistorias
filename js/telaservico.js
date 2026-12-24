// Ficha do serviço: do primeiro contato ao recebimento. Regras em gestao.js; textos da proposta em propostas.js.
import * as db from './db.js';
import * as cfg from './config.js';
import * as G from './gestao.js';
import * as R from './clientes.js';
import * as T from './propostas.js';
import { plural } from './analise.js';
import { situacao } from './pendencias.js';
import { rotuloNum } from './laudo.js';
import { botaoProposta as botaoIA } from './telaia.js';
import { TIPOS_LAUDO } from './roteiro.js';
import { esc, campo, area, chips, dinheiro, numero, escolha, chave, ligarCampos, janela, telaArquivo } from './campos.js';
import { lerGestao, cli, rs, rs0, olho, ligarOlho, quando, oculto, notaPadrao, janelaLanc, janelaTarefa, linhaLanc, ligarLancs, linhaTarefa, ligarTarefas, eventos, paraCalendario } from './telagestao.js';
import { naHora, janelaCobrar } from './cobrar.js';

const { cheio } = R;
let C = null, D = null, s = null, aba = '';
const guardar = () => db.adiar('servicos', s), grava = () => db.gravar('servicos', s), cliente = () => cli(s.clienteId), imovel = () => cliente()?.edifs.find(e => e.id === s.edId) || null;
const laudos = () => D.vistorias.filter(v => v.servicoId === s.id).sort((a, b) => (b.criadoEm || '').localeCompare(a.criadoEm || ''));
const re = async () => { const y = scrollY; await telaServico(C, s.id, aba); scrollTo(0, y); };
const nomeTipoLaudo = v => TIPOS_LAUDO.find(t => t.id === v.tipoLaudo)?.nome || 'Laudo';

export async function telaServico(ctx, id, a = '') {
  C = ctx; await db.gravarAdiados(); D = await lerGestao(ctx); s = D.servicos.find(x => x.id === id); if (!s) { location.hash = '#/gestao/servicos'; return; }
  aba = a; ({ proposta: abaProposta, valores: abaValores, tarefas: abaTarefas }[a] || abaResumo)();
}
function pagina(corpo) {
  const c = cliente(), tar = D.atividades.filter(x => x.servicoId === s.id && !x.feitoEm), r = G.resumoServ(s, D.lancamentos), A = [['', 'Resumo'], ['proposta', 'Proposta'], ['valores', 'Valores', r.D.length + r.R.length], ['tarefas', 'Tarefas e horas', tar.length]], i = s.etapa === 'perdido' ? -1 : G.ETAPAS.findIndex(e => e[0] === s.etapa);
  C.app.innerHTML = `${C.topo(c ? R.nomeCli(c) : 'Serviço', '#/gestao/servicos')}<nav class="abas" aria-label="Partes do serviço">${A.map(([k, t, n]) => `<a href="#/s/${s.id}${k ? `/${k}` : ''}" class="${k === aba ? 'on' : ''}" ${k === aba ? 'aria-current="page"' : ''}>${t}${n ? ` <small>${n}</small>` : ''}</a>`).join('')}</nav>
    <main class="pad form ficha gest"><div class="srv-cab"><span class="mini t">${esc(G.tipoServ(s.tipo).t)}${s.numero ? ` · proposta ${esc(s.numero)}${s.rev ? ` rev. ${String(s.rev).padStart(2, '0')}` : ''}` : ''}</span><b>${esc(s.titulo || (imovel() ? R.nomeEd(imovel()) : c ? R.nomeCli(c) : 'Serviço'))}</b><span>${s.valor ? rs(s.valor) : 'sem valor definido'}${G.tipoServ(s.tipo).mensal && s.valor ? ' por mês' : ''}</span></div>
    <ol class="et-s" aria-label="Etapas do serviço">${G.ETAPAS.map(([k, t], j) => `<li class="${j < i ? 'f' : j === i ? 'on' : ''}"><button type="button" data-et="${k}" ${j === i ? 'aria-current="step"' : ''}><i>${j < i ? '✓' : j + 1}</i>${t}</button></li>`).join('')}</ol>${corpo}</main>`;
  const n = C.app.querySelector('.abas'), on = n.querySelector('.on'); if (on) n.scrollLeft = on.offsetLeft - (n.clientWidth - on.clientWidth) / 2;
  C.app.querySelectorAll('[data-et]').forEach(b => { b.onclick = () => mudar(b.dataset.et); });
}
// trocar a etapa à mão, tocando nela
function mudar(k) {
  if (k === s.etapa) return; if (k === 'fechado' && ['contato', 'proposta', 'perdido'].includes(s.etapa)) return aceitou(); if (k === 'entregue' && s.etapa !== 'fim') return entregar();
  C.modal(`<h2>Mudar para "${G.nomeEtapa(k)}"?</h2><p>Agora o serviço está em "${G.nomeEtapa(s.etapa)}". Os lançamentos e as tarefas não mudam.</p>`, [{ t: 'Cancelar', f: () => {} }, { t: 'Mudar', prim: true, f: async () => { G.mudarEtapa(s, k); await grava(); re(); } }]);
}

// ---------- resumo ----------
const aCobrar = () => D.lancamentos.filter(l => l.servicoId === s.id && naHora(l)).sort((a, b) => a.venc.localeCompare(b.venc))[0];   // o mais antigo primeiro
function proximo() {
  const r = G.resumoServ(s, D.lancamentos), l = laudos(), e = s.etapa, sit = l.find(v => !v.emitidoEm), mud = l.find(v => v.mudou), tl = G.tipoServ(s.tipo).laudo && (l.length ? 'Abrir o laudo' : 'Começar o laudo');
  if (e === 'contato') return ['Visite o local ou monte a proposta', 'Com a área e o tipo de imóvel, o preço sai na tela Preços.', [['Montar a proposta', 'proposta', 1], ['Marcar visita', 'visita']]];
  if (e === 'proposta') return ['Esperando a resposta do cliente', [s.propEm && `Enviada em ${G.dataBR(s.propEm)} (${quando(-G.entre(s.propEm, G.hojeISO()))})`, s.validade && `vale até ${G.dataBR(s.validade)}`].filter(Boolean).join(', ') || 'Registre o retorno quando ele vier.', [['Cliente aceitou', 'aceitou', 1], ['Não fechou', 'perdeu'], ['Marcar retorno', 'retorno']]];
  if (e === 'fechado') return s.vistoria ? [`Vistoria em ${G.dataBR(s.vistoria)}${s.hora ? ` às ${s.hora}` : ''}`, `${quando(G.entre(G.hojeISO(), s.vistoria)).replace(/^./, x => x.toUpperCase())}.`, [[tl || 'Começar', 'laudo', 1], ['Mudar a data', 'vistoria']]] : [tl ? 'Marque a vistoria' : 'Marque a visita ou comece o trabalho', 'O app põe a data na agenda e no laudo.', [['Marcar a data', 'vistoria', 1], [tl || 'Começar', 'laudo']]];
  if (e === 'execucao') return mud && !sit ? [`Laudo ${rotuloNum(mud)} ${mud.revisao}`, 'Mudou depois do PDF. Gere outro antes de entregar ao cliente.', [['Abrir o laudo', 'abrir', 1], ['Registrar a entrega', 'entrega']]] : l.length && !sit ? ['Laudo pronto', `PDF gerado em ${G.dataBR(l[0].emitidoEm)}. Falta entregar ao cliente.`, [['Registrar a entrega', 'entrega', 1], ['Abrir o laudo', 'abrir']]] : sit ? [`Laudo ${rotuloNum(sit)} ${sit.revisao}`, `Próximo passo: ${situacao(sit).prox || 'conferir e emitir'}.${s.entrega ? ` Entrega ${quando(G.entre(G.hojeISO(), s.entrega))} (${G.dataBR(s.entrega)}).` : ''}`, [['Abrir o laudo', 'abrir', 1], ['Registrar a entrega', 'entrega']]] : ['Trabalho em andamento', s.entrega ? `Entrega ${quando(G.entre(G.hojeISO(), s.entrega))} (${G.dataBR(s.entrega)}).` : 'Quando terminar, registre a entrega.', [['Registrar a entrega', 'entrega', 1], ...(tl ? [[tl, 'laudo']] : [])]];
  if (e === 'entregue') return r.semLanc && !r.R.length ? ['Lance o pagamento', `O serviço é de ${rs(s.valor)} e não há recebimento lançado.`, [['Lançar o recebimento', 'lancar', 1], ['Concluir assim mesmo', 'concluir']]] : r.falta ? [`Falta receber ${rs(r.falta)}`, 'Quando o pagamento cair, registre em Valores.', [...(aCobrar() ? [['Cobrar', 'cobrar', 1]] : []), ['Ver os recebimentos', 'valores', aCobrar() ? 0 : 1], ['Concluir assim mesmo', 'concluir']]] : ['Entregue', s.valor ? 'Tudo pago.' : 'Sem valor informado.', [['Concluir o serviço', 'concluir', 1]]];
  if (e === 'perdido') return ['Não fechou', [s.perdidoEm && `Em ${G.dataBR(s.perdidoEm)}`, s.motivo].filter(Boolean).join('\u00A0· '), [['Reabrir', 'reabrir']]];
  const dias = [s.entregueEm && `entregue em ${G.dataBR(s.entregueEm)}`, s.fimEm && `encerrado em ${G.dataBR(s.fimEm)}`].filter(Boolean).join(' e ');
  return ['Serviço concluído', dias ? `${dias[0].toUpperCase()}${dias.slice(1)}.` : 'Sem a data da entrega.', [['Reabrir', 'reabrir']]];
}
function abaResumo() {
  const c = cliente(), ed = imovel(), l = laudos(), [tit, txt, bts] = proximo(), E = cfg.ler(), eq = E.engenheiros.filter(e => cheio(e.nome)), soltos = D.vistorias.filter(v => !v.servicoId && v.clienteId && v.clienteId === s.clienteId && v.tipoLaudo !== 'croqui'), tl = G.tipoServ(s.tipo).laudo;
  pagina(`<section class="prox"><h2>${esc(tit)}</h2>${txt ? `<p>${esc(oculto() ? txt.replace(/R\$\s[\d.,]+/g, 'R$ •••') : txt)}</p>` : ''}<div class="prox-b">${bts.map(([t, a, p]) => `<button type="button" class="btn ${p ? 'prim' : 'sec'}" data-ac="${a}">${t}</button>`).join('')}</div></section>
    ${c ? `<a class="cartao fino" href="#/c/${c.id}"><b>${esc(R.nomeCli(c))}</b><span>${esc([R.nomePerfil(c.perfil), (R.responsavel(c)?.nome && c.perfil === 'cond') ? R.responsavel(c).nome : c.telefone].filter(cheio).join('\u00A0· '))} · abrir a ficha</span></a>` : '<div class="aviso">Este serviço está sem cliente.</div>'}
    <h2>Laudos <small>${l.length || ''}</small></h2>${l.length ? `<div class="lista">${l.map(v => `${C.cartaoTrab(v)}<button class="btn link solta" data-sl="${v.id}">Tirar deste serviço</button>`).join('')}</div>` : `<p class="mini">${tl ? 'O laudo aberto por aqui já nasce com os dados do cliente e do imóvel.' : 'Este tipo de serviço não tem laudo pronto no app. Se precisar, ligue um que já exista.'}</p>`}
    <div class="linha2 bts"><button class="btn sec" data-ac="laudo2">+ Novo laudo</button><button class="btn sec" data-ac="ligar" ${soltos.length ? '' : 'disabled'}>Ligar um já feito</button></div>
    <h2>Dados do serviço</h2><div id="sdados" class="form">
      ${escolha(s, 'tipo', 'Tipo', G.SERVICOS.map(x => [x.id, x.t]))}
      ${c?.edifs.length ? escolha(s, 'edId', 'Imóvel ou obra', [['', 'Não definido'], ...c.edifs.map(e => [e.id, R.nomeEd(e)])]) : ''}
      ${campo(s, 'titulo', 'Nome do serviço (opcional)', `placeholder="${esc(G.tipoServ(s.tipo).t)}"`)}
      <div class="linha2">${campo(s, 'vistoria', 'Vistoria', '', 'date')}${campo(s, 'hora', 'Hora', '', 'time')}</div>
      ${eventos(D).some(e => e.id === `v-${s.id}`) ? '<button type="button" class="btn link" data-ac="calend">Levar a vistoria para o calendário</button>' : ''}
      <div class="linha2">${campo(s, 'entrega', 'Entregar até', '', 'date')}${eq.length > 1 ? escolha(s, 'resp', 'Quem cuida', [['', 'Não definido'], ...eq.map(e => [e.id, e.nome])]) : escolha(s, 'origem', 'Como chegou', [['', 'Não informado'], ...R.COMO_CHEGOU.map(x => [x, x])])}</div>
      ${eq.length > 1 ? escolha(s, 'origem', 'Como chegou até a empresa', [['', 'Não informado'], ...R.COMO_CHEGOU.map(x => [x, x])]) : ''}
      ${area(s, 'obs', 'Anotações', 'placeholder="ex.: o que o cliente pediu, combinados por telefone"')}</div>
    <details class="mais"><summary>Histórico <small>${plural(s.hist?.length || 0, 'mudança de etapa', 'mudanças de etapa')}</small></summary><ul class="lista-s">${(s.hist || []).map(h => `<li>${G.dataBR(h.em)}: ${esc(G.nomeEtapa(h.e))}${h.obs ? ` (${esc(h.obs)})` : ''}</li>`).join('')}</ul></details>
    <div class="acoes">${['fim', 'perdido'].includes(s.etapa) ? '' : '<button class="btn sec" data-ac="perdeu">O cliente não fechou ou desistiu</button>'}<button class="btn perigo" data-ac="excluir">Excluir o serviço</button></div>`);
  ligarCampos(C.$('#sdados'), s, k => { if (k === 'tipo' && s.enviado) delete s.enviado.tx; guardar(); }, k => { if (['tipo', 'edId', 'vistoria', 'hora', 'entrega', 'titulo'].includes(k)) db.gravarAdiados().then(() => (k === 'entrega' && s.entrega ? vencerNaEntrega(s.entrega) : 0)).then(re); });
  C.app.querySelectorAll('[data-ac]').forEach(b => { b.onclick = () => ACOES[b.dataset.ac](); });
  C.app.querySelectorAll('[data-sl]').forEach(b => { b.onclick = async () => { await db.mudarVistoria(b.dataset.sl, v => { v.servicoId = ''; }); re(); }; });
}
// o pagamento combinado para a entrega acompanha a data dela
async function vencerNaEntrega(d) { for (const l of D.lancamentos.filter(y => y.servicoId === s.id && y.naEntrega && !y.pago && y.venc !== d)) { l.venc = d; await db.gravar('lancamentos', l); } }
const ir = a => { location.hash = `#/s/${s.id}${a ? `/${a}` : ''}`; };
const tarefa = (tipo, x = {}) => janelaTarefa(C, D, G.tarefaNova({ tipo, titulo: tipo === 'Visita' ? 'Visita ao local' : tipo === 'Ligar ou escrever' ? 'Retomar a proposta' : '', servicoId: s.id, clienteId: s.clienteId, quem: s.resp || '', data: G.maisUteis(G.hojeISO(), 2), ...x }), re, true);
const ACOES = {
  proposta: () => ir('proposta'), valores: () => ir('valores'), visita: () => tarefa('Visita'), retorno: () => tarefa('Ligar ou escrever', { titulo: `Retomar a proposta${s.numero ? ` ${s.numero}` : ''}` }), aceitou: () => aceitou(), perdeu: () => perdeu(), entrega: () => entregar(),
  vistoria: () => { const x = { vistoria: s.vistoria, hora: s.hora || '09:00' }, m = janela(C, 'Marcar a vistoria', `<div class="linha2">${campo(x, 'vistoria', 'Data', '', 'date')}${campo(x, 'hora', 'Hora', '', 'time')}</div><p class="mini">Aparece na agenda. O laudo aberto por este serviço já nasce com esta data.</p>`, async () => { if (!x.vistoria) { C.toast('Escolha a data.'); return false; } Object.assign(s, x); if (cfg.ler().prazoDe !== 'aceite' && Number(s.prazo)) { s.entrega = G.maisUteis(s.vistoria, Number(s.prazo)); await vencerNaEntrega(s.entrega); C.toast(`Entrega até ${G.dataBR(s.entrega)}, já sem os feriados nacionais.`, 3500); } await grava(); re(); }, { t: 'Marcar' }); ligarCampos(m, x, () => {}); },
  abrir: () => { const l = laudos(), v = l.find(x => !x.emitidoEm) || l.find(x => x.mudou) || l[0]; if (v) C.abrirTrab(v, situacao(v).tela || ''); },
  laudo: async () => { if (!G.tipoServ(s.tipo).laudo) { G.mudarEtapa(s, 'execucao'); await grava(); return re(); } const l = laudos(); if (l.length) return ACOES.abrir(); ACOES.laudo2(); },
  laudo2: async () => { const c = cliente(); if (!c) return C.toast('Ligue o serviço a um cliente primeiro.'); const { novoLaudoDoServico } = await import('./telaclientes.js'), abre = tipo => novoLaudoDoServico(C, c, imovel(), tipo, s), tipo = G.tipoServ(s.tipo).laudo;
    if (s.tipo !== 'compra') return abre(tipo);
    // ainda não há modelo para imóvel usado: avisa antes de abrir o de recebimento
    C.modal('<h2>Laudo para compra de imóvel</h2><p>O app ainda não tem um modelo para a compra de imóvel usado. O mais próximo é o de recebimento, feito para imóvel novo entregue pela construtora. Ele:</p><ul class="lista-s"><li>compara o imóvel com o memorial descritivo;</li><li>chama os problemas de não conformidades da construtora;</li><li>conclui se o imóvel pode ser recebido.</li></ul><p>Serve se o imóvel for novo. Para um usado, escolha outro modelo ou revise todos os textos antes de entregar.</p>', [{ t: 'Cancelar', f: () => {} }, { t: 'Abrir o de recebimento', f: () => abre(tipo) }, { t: 'Escolher outro modelo', prim: true, f: () => abre('') }]); },
  ligar: () => { const l = D.vistorias.filter(v => !v.servicoId && v.clienteId === s.clienteId && v.tipoLaudo !== 'croqui').sort((a, b) => (b.atualizadoEm || '').localeCompare(a.atualizadoEm || '')), m = C.modal(`<h2>Ligar um laudo</h2><div class="opcoes esq rola">${l.map(v => `<button class="btn sec" data-v="${v.id}">${esc(nomeTipoLaudo(v))}<small>${esc(`laudo ${rotuloNum(v)} ${v.revisao} · ${C.nomeTrab(v)}`)}</small></button>`).join('')}</div>`, [{ t: 'Cancelar', f: () => {} }]);
    m.querySelectorAll('[data-v]').forEach(b => { b.onclick = async () => { m.remove(); await db.mudarVistoria(b.dataset.v, v => { v.servicoId = s.id; }); if (s.etapa === 'fechado') { G.mudarEtapa(s, 'execucao'); await grava(); } re(); }; }); },
  lancar: () => janelaLanc(C, D, G.lancNovo({ servicoId: s.id, clienteId: s.clienteId, valor: G.resumoServ(s, D.lancamentos).semLanc, desc: `${G.tipoServ(s.tipo).t}`, cat: 'Serviços', nf: notaPadrao() }), re, true),
  cobrar: () => { const l = aCobrar(); if (l) janelaCobrar(C, D, l, re); },
  calend: () => paraCalendario(C, D, eventos(D).filter(e => e.id === `v-${s.id}`)),
  concluir: async () => { G.mudarEtapa(s, 'fim'); await grava(); C.toast('Serviço concluído.'); re(); },
  reabrir: async () => { const h = [...(s.hist || [])].reverse().find(x => !['fim', 'perdido'].includes(x.e)); if (s.etapa === 'fim') s.fimEm = ''; G.mudarEtapa(s, h?.e || 'contato'); await grava(); re(); },
  excluir: () => { const l = D.lancamentos.filter(x => x.servicoId === s.id), pg = l.filter(x => x.pago).length, t = D.atividades.filter(a => a.servicoId === s.id), v = laudos();
    if (pg) return C.modal(`<h2>Este serviço tem ${plural(pg, 'pagamento registrado', 'pagamentos registrados')}</h2><p>Para não perder o histórico do caixa, conclua o serviço ou marque que o cliente desistiu. Para excluir mesmo assim, exclua antes os pagamentos na aba Valores.</p>`, [{ t: 'Entendi', prim: true, f: () => {} }]);
    C.confirmar(`Excluir este serviço${l.length || t.length ? `, com ${[l.length && plural(l.length, 'lançamento em aberto', 'lançamentos em aberto'), t.length && plural(t.length, 'tarefa', 'tarefas')].filter(Boolean).join(' e ')}` : ''}?${v.length ? ' Os laudos continuam na lista de laudos.' : ''} Não dá para desfazer.`, 'Excluir', async () => { db.esquecer(s.id); for (const x of l) await db.excluir('lancamentos', x.id); for (const a of t) await db.excluir('atividades', a.id); for (const x of v) await db.mudarVistoria(x.id, y => { y.servicoId = ''; }); await db.excluir('servicos', s.id); location.replace('#/gestao/servicos'); }); },
};
function aceitou() {
  const E = cfg.ler(), t = G.tipoServ(s.tipo), P = G.precos(E), h = G.hojeISO(), ja = D.lancamentos.some(l => l.servicoId === s.id && l.tipo === 'rec'), x = { valor: s.valor || 0, cond: s.cond || (t.mensal ? 'parc' : 'duas'), n: t.mensal ? 12 : Math.max(2, P.parcelas), prazo: s.prazo || '', em: h, entrega: s.entrega || '', art: !D.atividades.some(a => a.servicoId === s.id && /\bART\b/.test(a.titulo)) }, temArt = !x.art;
  const fim = () => x.entrega || (Number(x.prazo) ? G.maisUteis(E.prazoDe !== 'aceite' && s.vistoria ? s.vistoria : x.em, Number(x.prazo)) : ''), lista = () => (t.mensal ? Array.from({ length: Math.max(1, Math.round(x.n) || 1) }, (_, i) => ({ desc: `Mensalidade ${i + 1} de ${Math.round(x.n)}`, valor: G.r2(x.valor), venc: G.maisMeses(x.em, i) })) : G.parcelas(x.cond === 'avista' && P.pix && x.pix ? G.r2(x.valor * (1 - P.pix)) : x.valor, x.cond, { hoje: x.em, entrega: fim(), n: x.n }));
  const m = janela(C, 'Cliente aceitou', '', async () => {
    const l = ja ? [] : lista(), v = !t.mensal && l.length ? G.soma(l) : G.r2(x.valor), serie = t.mensal && l.length > 1 ? db.uid() : ''; Object.assign(s, { valor: v, cond: x.cond, prazo: x.prazo, entrega: fim() }); G.mudarEtapa(s, 'fechado', x.em);
    for (const p of l) await db.gravar('lancamentos', G.lancNovo({ ...p, servicoId: s.id, clienteId: s.clienteId, cat: 'Serviços', naEntrega: /na entrega/i.test(p.desc), ...(notaPadrao() ? { nf: notaPadrao() } : {}), ...(serie ? { serie } : {}) }));
    if (x.art && !temArt) await db.gravar('atividades', G.tarefaNova({ titulo: 'Registrar a ART', data: [G.maisUteis(h, 1), s.vistoria].filter(d => d >= h).sort()[0], obs: 'Antes de começar o serviço.', servicoId: s.id, clienteId: s.clienteId, quem: s.resp || '' }));
    await grava(); C.toast(['Serviço fechado.', l.length && `${plural(l.length, 'recebimento lançado', 'recebimentos lançados')}.`, x.art && !temArt && 'Lembrete da ART na agenda.'].filter(Boolean).join(' '), 3500); aba = ''; if (location.hash !== `#/s/${s.id}`) location.hash = `#/s/${s.id}`; else re(); }, { t: 'Fechar o serviço' });
  const f = m.querySelector('.form'), des = () => { f.innerHTML = `<div class="linha2">${dinheiro(x, 'valor', t.mensal ? 'Valor por mês' : 'Valor combinado')}${campo(x, 'em', 'Aceito em', '', 'date')}</div>${ja ? '<p class="mini">Os recebimentos deste serviço já estão lançados.</p>' : `${t.mensal ? numero(x, 'n', 'Quantos meses lançar', '', 'inputmode="numeric"') : `${chips(x, 'cond', 'Pagamento', G.COND_PAG)}${x.cond === 'parc' ? numero(x, 'n', 'Quantas parcelas', '', 'inputmode="numeric"') : ''}${x.cond === 'avista' && P.pix ? `<div class="chaves">${chave(x, 'pix', `Com ${G.n1(P.pix * 100)}% de desconto no PIX`)}</div>` : ''}`}<div data-prev></div>`}
      <div class="linha2">${numero(x, 'prazo', 'Prazo', 'dias úteis', 'inputmode="numeric"')}${campo(x, 'entrega', 'Entregar até', '', 'date')}</div><p class="mini" data-fim></p>${temArt ? '' : `<div class="chaves">${chave(x, 'art', 'Lembrar de registrar a ART', 'Ela precisa ser registrada antes de o serviço começar')}</div>`}`; ligarCampos(f, x, k => { if (k === 'pix') des(); else prev(); }, k => { if (k === 'cond') { x.cond ||= 'depois'; des(); } }); prev(); };
  const prev = () => { const p = f.querySelector('[data-prev]'), q = f.querySelector('[data-fim]'); q.textContent = !x.entrega && fim() ? `Sem data escolhida, fica ${G.dataBR(fim())}: ${plural(Number(x.prazo), 'dia útil', 'dias úteis')} depois ${E.prazoDe !== 'aceite' && s.vistoria ? 'da vistoria' : 'do aceite'}${E.prazoDe !== 'aceite' && !s.vistoria ? ', até você marcar a vistoria' : ''}.` : ''; if (!p) return; const l = lista(); p.innerHTML = l.length ? `<p class="mini">O app lança:</p><ul class="lista-s">${l.slice(0, 4).map(y => `<li>${G.dataBR(y.venc)}: ${G.brl(y.valor)}, ${esc(y.desc.toLowerCase())}</li>`).join('')}${l.length > 4 ? `<li>e mais ${l.length - 4}, um por mês</li>` : ''}</ul>` : '<p class="mini">Nada é lançado agora. Lance depois, na aba Valores.</p>'; }; des();
}
function perdeu() {
  const x = { motivo: s.motivo || '', obs: '' }, ab = D.lancamentos.filter(l => l.servicoId === s.id && !l.pago);
  const m = janela(C, 'Não fechou', '', async () => { G.mudarEtapa(s, 'perdido'); s.motivo = x.motivo; if (cheio(x.obs)) s.hist.at(-1).obs = x.obs.trim(); for (const l of ab) await db.excluir('lancamentos', l.id); for (const a of D.atividades.filter(y => y.servicoId === s.id && !y.feitoEm)) await db.excluir('atividades', a.id); await grava(); C.toast('Registrado. O serviço saiu da lista em aberto.', 3500); re(); }, { t: 'Registrar' });
  const f = m.querySelector('.form'), des = () => { f.innerHTML = `${chips(x, 'motivo', 'Por quê?', G.MOTIVOS.map(y => [y, y]))}${campo(x, 'obs', 'Detalhe (opcional)', 'placeholder="ex.: fechou por R$ 400 a menos"')}<p class="mini">Saber o motivo ajuda a acertar o preço e a abordagem. ${ab.length ? `${plural(ab.length, 'recebimento em aberto será excluído', 'recebimentos em aberto serão excluídos')}.` : ''}</p>`; ligarCampos(f, x, () => {}, k => { if (k === 'motivo') des(); }); }; des();
}
function entregar() {
  const x = { em: G.hojeISO(), obs: '' }, m = janela(C, 'Registrar a entrega', `${campo(x, 'em', 'Entregue em', '', 'date')}${campo(x, 'obs', 'Como e para quem (opcional)', 'placeholder="ex.: PDF por e-mail ao síndico"')}<p class="mini">O pagamento combinado para a entrega passa a vencer nesta data.</p>`, async () => {
    if (!x.em) return false; s.entregueEm = x.em; G.mudarEtapa(s, 'entregue', x.em); if (cheio(x.obs)) s.hist.at(-1).obs = x.obs.trim(); await vencerNaEntrega(x.em);
    for (const a of D.atividades.filter(y => y.servicoId === s.id && !y.feitoEm && y.tipo === 'Entregar')) { a.feitoEm = x.em; await db.gravar('atividades', a); } await grava(); C.toast('Entrega registrada.'); re(); }, { t: 'Registrar' }); ligarCampos(m, x, () => {});
}
// chamada da tela do laudo em PDF: oferece registrar a entrega no serviço
export async function blocoEntrega(ctx, cx, v) {
  if (!v?.servicoId || !cx?.isConnected) return; const x = await db.ler('servicos', v.servicoId); if (!x || !cx.isConnected) return;
  cx.innerHTML = `<h2>Serviço</h2><a class="cartao fino" href="#/s/${x.id}"><b>${['fechado', 'execucao'].includes(x.etapa) ? 'Registrar a entrega deste laudo' : 'Abrir o serviço'}</b><span>${esc(G.nomeEtapa(x.etapa))}${x.entrega && ['fechado', 'execucao'].includes(x.etapa) ? ` · prazo ${G.dataBR(x.entrega)}` : ''}</span></a>`;
}

// ---------- proposta ----------
let parte = '';
const proximoNum = () => G.proximoNumero(D.servicos.map(x => x.numero));
function abaProposta() {
  const E = cfg.ler(), P = G.precos(E), c = cliente(), ed = imovel(), { $ } = C, pr = (s.prop ||= {}), t = G.tipoServ(s.tipo), env = !!s.propEm, pag = { pix: P.pix > 0, duas: true, cartao: P.parcelas > 1, ...(pr.pag || {}) }, rt = E.engenheiros.find(e => e.id === E.rtId) || E.engenheiros[0], mudou = env && s.enviado && (s.enviado.valor !== s.valor || s.enviado.rev !== (s.rev || 0));
  pagina(`<h2>Preço e prazo</h2><div id="pval" class="form">
      <a class="btn sec" href="#/gestao/precos/s/${s.id}">${s.calc ? 'Refazer o cálculo do preço' : 'Calcular o preço'}</a>
      <div class="linha2">${dinheiro(s, 'valor', t.mensal ? 'Valor por mês' : 'Valor da proposta')}${numero(s, 'prazo', 'Prazo', 'dias úteis', 'inputmode="numeric"')}</div>
      <div class="linha2">${campo(s, 'numero', 'Nº da proposta', `placeholder="${proximoNum()}"`)}${campo(s, 'validade', 'Vale até', '', 'date')}</div></div>
    ${t.mensal ? '' : `<div class="fld"><span>Formas de pagamento que aparecem</span><div class="chips">${[['pix', `À vista no PIX${P.pix ? `, ${G.n1(P.pix * 100)}% de desconto` : ''}`], ['duas', '50% + 50%'], ['cartao', `Cartão, até ${Math.max(2, P.parcelas)} vezes`]].map(([k, x]) => `<button type="button" class="chip ${pag[k] ? 'on' : ''}" data-pag="${k}">${x}</button>`).join('')}</div></div>`}
    <div class="acoes topo0"><button class="btn prim grande" id="pver">Ver a proposta em PDF</button><button class="btn sec" id="penv">${env ? 'Enviar de novo' : 'Enviar a proposta'}</button></div>
    ${env ? `<p class="mini">Enviada em ${G.dataBR(s.propEm)}${s.rev ? `, revisão ${String(s.rev).padStart(2, '0')}` : ''}.${mudou ? ' <b class="t">O valor mudou depois do envio.</b>' : ''} Para mandar outra versão, <button class="btn link junto" id="prev">crie a revisão ${String((s.rev || 0) + 1).padStart(2, '0')}</button>.</p>` : ''}
    <h2>Textos</h2><p class="mini">${s.enviado?.tx ? 'São os da última versão enviada.' : `Vêm do modelo da empresa para "${esc(t.t)}".`} O que você mudar aqui vale só para esta proposta. Para mudar o modelo, vá em <a class="t" href="#/gestao/precos/textos/${s.tipo}">Textos da proposta</a>.</p>${env ? '' : botaoIA(s)}
    <div class="partes">${T.PARTES.map(([k, r, a]) => { const v = T.textoDe(E, s, k), n = k === 'obj' ? '' : T.linhas(v).length; return `<details class="mais" data-pt="${k}" ${parte === k ? 'open' : ''}><summary>${r} <small>${pr[k] !== undefined ? '<b class="t">mudado aqui</b> · ' : ''}${k === 'obj' ? esc(v.slice(0, 70)) + (v.length > 70 ? '…' : '') || 'vazio' : plural(n, 'item', 'itens')}</small></summary><div class="form"><label class="fld"><span>${a}</span><textarea data-tx="${k}" rows="4">${esc(v)}</textarea></label>${pr[k] !== undefined ? `<button class="btn link" data-tv="${k}">Voltar ao texto do modelo</button>` : ''}</div></details>`; }).join('')}
      <details class="mais" data-pt="geral" ${parte === 'geral' ? 'open' : ''}><summary>Condições gerais <small>${pr.geral !== undefined ? '<b class="t">mudado aqui</b> · ' : ''}${plural(T.linhas(T.textoDe(E, s, 'geral')).length, 'item', 'itens')}</small></summary><div class="form"><label class="fld"><span>uma por linha</span><textarea data-tx="geral" rows="4">${esc(T.textoDe(E, s, 'geral'))}</textarea></label>${pr.geral !== undefined ? '<button class="btn link" data-tv="geral">Voltar ao texto do modelo</button>' : ''}</div></details></div>
    <div id="pmais" class="form">${campo(pr, 'obsPag', 'Observação sobre o pagamento (opcional)', 'placeholder="ex.: valor inclui duas visitas"')}${numero(pr, 'area', t.id === 'assess' ? 'Área comum' : 'Área considerada', 'm²')}</div>
    ${rt?.assinaturaId ? `<div class="chaves" id="pass">${chave(pr, 'assina', `Incluir a assinatura salva de ${esc(rt.nome.split(' ')[0])}`, 'sai no espaço do responsável técnico')}</div>` : ''}`);
  ligarCampos($('#pval'), s, guardar, k => { if (k === 'valor' || k === 'numero') re(); }); ligarCampos($('#pmais'), pr, guardar); ligarCampos($('#pass'), pr, guardar);
  C.app.querySelectorAll('[data-pag]').forEach(b => { b.onclick = () => { pr.pag = { ...pag, [b.dataset.pag]: !pag[b.dataset.pag] }; guardar(); re(); }; });
  C.app.querySelectorAll('[data-pt]').forEach(d => { d.ontoggle = () => { if (d.open) parte = d.dataset.pt; else if (parte === d.dataset.pt) parte = ''; }; });
  C.app.querySelectorAll('[data-tx]').forEach(el => { const k = el.dataset.tx; el.oninput = () => { if (el.value === T.baseDe(E, s, k)) delete pr[k]; else pr[k] = el.value; guardar(); }; });
  C.app.querySelectorAll('[data-tv]').forEach(b => { b.onclick = () => { delete pr[b.dataset.tv]; guardar(); re(); }; });
  const pdf = async (b, f) => { const x = b.textContent; if (!(s.valor > 0)) return C.toast('Informe o valor da proposta.'); b.disabled = true; b.textContent = 'Montando a proposta…'; try { if (!cheio(s.numero)) s.numero = proximoNum(); if (!s.validade) s.validade = G.maisDias(s.propEm || G.hojeISO(), P.validade || 30); if (c && !pr.area && ed?.area) pr.area = G.num(ed.area); await grava(); const { gerarProposta } = await import('./pdfproposta.js'); const bl = await gerarProposta(s, c, ed); await f(bl, `Proposta ${s.numero.replace(/[\\/:*?"<>|]+/g, '-')}${s.rev ? ` rev ${String(s.rev).padStart(2, '0')}` : ''} - ${c ? R.nomeCli(c) : 'cliente'}.pdf`.replace(/[\\/:*?"<>|]+/g, ' ')); } catch (e) { console.error(e); C.toast(`Não foi possível montar a proposta: ${e.message}`, 5000); } finally { if (b.isConnected) { b.disabled = false; b.textContent = x; } } };
  $('#pver').onclick = e => pdf(e.currentTarget, async (b, n) => { telaArquivo(C, b, n); });
  $('#penv').onclick = e => pdf(e.currentTarget, async (b, n) => enviar(b, n));
  if ($('#prev')) $('#prev').onclick = async () => { (s.revs ||= []).push({ rev: s.rev || 0, em: s.propEm, valor: s.enviado?.valor ?? s.valor }); s.rev = (s.rev || 0) + 1; s.propEm = ''; s.validade = ''; await grava(); C.toast(`Revisão ${String(s.rev).padStart(2, '0')} criada. Ajuste o que mudou e envie.`, 4000); re(); };
}
function enviar(blob, nome) {
  const c = cliente(), rp = c && ((c.contatos || []).find(k => k.faz?.includes('aprova') && cheio(k.nome)) || R.responsavel(c)), quem = rp?.nome || (c?.perfil === 'pessoa' ? c.nome : ''), tl = [rp?.telefone, c?.telefone].find(cheio) || '', em = [rp?.email, c?.email].find(cheio) || '', E = cfg.ler();
  const msg = `Olá${quem ? `, ${quem.trim().split(' ')[0]}` : ''}! Segue a proposta ${s.numero} para ${G.tipoServ(s.tipo).t.toLowerCase()}${imovel() ? `, ${R.nomeEd(imovel())}` : ''}.\n\nValor: ${G.brl(s.valor)}${G.tipoServ(s.tipo).mensal ? ' por mês' : ''}${s.prazo ? `\nPrazo: ${s.prazo} dias úteis` : ''}${s.validade ? `\nVale até ${G.dataBR(s.validade)}` : ''}\n\nQualquer dúvida, estou à disposição.\n\n${E.nome}`;
  const pode = !!navigator.canShare?.({ files: [new File([blob], nome, { type: blob.type })] }), m = C.modal(`<h2>Enviar a proposta</h2><p class="mini">1. Compartilhe ou salve o PDF. 2. Envie a mensagem, se quiser. 3. Marque como enviada: o app passa a cobrar a resposta.</p><button class="btn sec grande" data-cp>${pode ? 'Compartilhar o PDF' : 'Salvar o PDF'}</button><label class="fld"><span>Mensagem</span><textarea id="pmsg" rows="6">${esc(msg)}</textarea></label>
    <div class="linha3 bts"><button class="btn sec" data-env="copia">Copiar</button><button class="btn sec" data-env="zap" ${R.linkZap(tl) ? '' : 'disabled'}>WhatsApp</button><button class="btn sec" data-env="mail" ${em ? '' : 'disabled'}>E-mail</button></div>`, [{ t: 'Fechar', f: () => {} }, { t: 'Marcar como enviada', prim: true, f: async () => { const h = G.hojeISO(); s.propEm = h; s.enviado = { valor: s.valor, rev: s.rev || 0, tx: T.textosDe(E, s) }; if (['contato', 'perdido'].includes(s.etapa)) G.mudarEtapa(s, 'proposta', h); else if (s.etapa === 'proposta') s.hist.push({ em: h, e: 'proposta', obs: s.rev ? `revisão ${String(s.rev).padStart(2, '0')}` : 'reenviada' }); await grava(); C.toast('Proposta marcada como enviada.'); re(); } }]);
  m.onclick = null; m.querySelector('[data-cp]').onclick = () => C.entregar(blob, nome, pode);
  m.querySelectorAll('[data-env]').forEach(b => { b.onclick = async () => { const x = m.querySelector('#pmsg').value; if (b.dataset.env === 'copia') { try { await navigator.clipboard.writeText(x); } catch { m.querySelector('#pmsg').select(); document.execCommand('copy'); } C.toast('Mensagem copiada.'); } else window.open(b.dataset.env === 'zap' ? R.linkZap(tl, x) : `mailto:${encodeURIComponent(em.trim())}?subject=${encodeURIComponent(`Proposta ${s.numero}`)}&body=${encodeURIComponent(x)}`, b.dataset.env === 'zap' ? '_blank' : '_self'); }; });
}

// ---------- valores ----------
function abaValores() {
  const P = G.precos(cfg.ler()), r = G.resumoServ(s, D.lancamentos, P.imposto), h = G.hojeISO(), por = (a, b) => (a.pago || a.venc).localeCompare(b.pago || b.venc), pagos = r.R.filter(l => l.pago), lin = (t, v, x = '') => `<div class="${x}"><dt>${t}</dt><dd>${v}</dd></div>`;
  const men = G.tipoServ(s.tipo).mensal;
  pagina(`${olho()}<dl class="conta">${lin(men ? 'Valor por mês' : 'Valor do serviço', s.valor ? rs(s.valor) : 'não informado')}${men && r.total ? lin(`Total de ${plural(r.R.length, 'recebimento lançado', 'recebimentos lançados')}`, rs(r.total)) : ''}${lin('Recebido', rs(r.rec))}${r.falta ? lin('Falta receber', rs(r.falta), r.R.some(l => G.estado(l, h) === 'atraso') ? 'al' : '') : ''}${r.semLanc ? lin('Ainda não lançado', rs(r.semLanc), 'al') : ''}${r.custos ? lin('Custos', `−${rs(r.custos)}`) : ''}${P.imposto ? lin(`Impostos (${G.n1(P.imposto * 100)}%)`, `−${rs(r.base * P.imposto)}`) : ''}${lin('Resultado', rs(r.liq), 'tot')}${r.h ? lin(`Por hora${['entregue', 'fim'].includes(s.etapa) ? '' : ', até agora'} (${G.n1(r.h)} h)`, `${rs(r.hora)}${P.minHora && !oculto() ? ` · mínimo ${G.brl0(P.minHora)}` : ''}`, P.minHora && r.hora < P.minHora ? 'al' : '') : ''}</dl>
    <h2>Recebimentos <small>${r.R.length || ''}</small></h2><div class="lans">${[...r.R].sort(por).map(l => linhaLanc(l, h, true)).join('') || '<p class="vazio">Nenhum recebimento lançado.</p>'}</div>
    <div class="linha2 bts"><button class="btn sec" data-nv="rec">+ Recebimento</button>${pagos.length ? '<button class="btn sec" id="vrec">Gerar recibo</button>' : ''}</div>
    <h2>Custos deste serviço <small>${r.D.length || ''}</small></h2><div class="lans">${[...r.D].sort(por).map(l => linhaLanc(l, h, true)).join('') || '<p class="vazio">ART, deslocamento, ensaios: lance para saber quanto sobrou.</p>'}</div>
    <button class="btn sec" data-nv="desp">+ Custo</button>`);
  C.app.querySelectorAll('[data-nv]').forEach(b => { b.onclick = () => { const rec = b.dataset.nv === 'rec'; janelaLanc(C, D, G.lancNovo({ tipo: b.dataset.nv, servicoId: s.id, clienteId: s.clienteId, valor: rec ? r.semLanc : 0, cat: rec ? 'Serviços' : 'ART e taxas', nf: rec ? notaPadrao() : '' }), re, true); }; });
  ligarLancs(re); ligarOlho(re);
  if (C.$('#vrec')) C.$('#vrec').onclick = () => { const f = async (l, assina) => { try { const { gerarRecibo } = await import('./pdfproposta.js'); telaArquivo(C, await gerarRecibo(l, s, cliente(), imovel(), { assina }), `Recibo - ${R.nomeCli(cliente() || {})} - ${G.dataBR(l.pago).replace(/\//g, '-')}.pdf`); } catch (e) { console.error(e); C.toast(`Não foi possível gerar o recibo: ${e.message}`, 5000); } }, E = cfg.ler(), rt = E.engenheiros.find(e => e.id === E.rtId) || E.engenheiros[0], x = { assina: false };
    const m = C.modal(`<h2>Recibo de qual pagamento?</h2>${rt?.assinaturaId ? `<div class="chaves">${chave(x, 'assina', `Incluir a assinatura salva de ${esc(rt.nome.split(' ')[0])}`)}</div>` : ''}<div class="opcoes esq rola">${pagos.sort(por).map(l => `<button class="btn sec" data-l="${l.id}">${G.brl(l.valor)}<small>${esc([G.dataBR(l.pago), l.desc].filter(cheio).join('\u00A0· '))}</small></button>`).join('')}</div>`, [{ t: 'Cancelar', f: () => {} }]); ligarCampos(m, x, () => {}); m.querySelectorAll('[data-l]').forEach(b => { b.onclick = () => { m.remove(); f(pagos.find(l => l.id === b.dataset.l), x.assina); }; }); };
}

// ---------- tarefas e horas ----------
function abaTarefas() {
  const t = D.atividades.filter(a => a.servicoId === s.id), ab = t.filter(a => !a.feitoEm).sort((a, b) => (a.data || '9').localeCompare(b.data || '9')), fe = t.filter(a => a.feitoEm), h = G.horasDe(s), est = s.horasEst || 0, x = { d: G.hojeISO(), h: '', t: '' };
  pagina(`<h2>Tarefas <small>${ab.length || ''}</small></h2><div class="tars">${ab.map(a => linhaTarefa(a, true)).join('') || '<p class="vazio">Nenhuma tarefa em aberto.</p>'}</div><button class="btn sec" id="tnova">+ Tarefa</button>
    ${fe.length ? `<details class="mais"><summary>Feitas <small>${fe.length}</small></summary><div class="tars">${fe.map(a => linhaTarefa(a, true)).join('')}</div></details>` : ''}
    <h2>Horas gastas <small>${G.n1(h)} h${est ? ` de ${G.n1(est)} previstas` : ''}</small></h2>${est ? `<div class="medidor ${h > est ? 'al' : ''}" role="img" aria-label="${G.n1(h)} horas gastas de ${G.n1(est)} previstas"><i style="width:${Math.min(100, (h / est) * 100)}%"></i></div>${h > est ? `<p class="mini"><b class="t">⚠ Passou ${G.n1(h - est)} h do previsto.</b></p>` : ''}` : ''}
    <p class="mini">Anote o tempo de campo e de escritório. É o que mostra se o preço cobre o trabalho.</p>
    <div id="thora" class="form cx"><div class="linha2">${campo(x, 'd', 'Dia', '', 'date')}${numero(x, 'h', 'Horas', 'h', 'placeholder="ex.: 3,5"')}</div>${chips(x, 't', 'Em quê', ['Vistoria', 'Análise', 'Laudo', 'Reunião', 'Deslocamento', 'Outro'].map(y => [y, y]))}<button class="btn sec" id="hadd">Anotar</button></div>
    ${s.horas?.length ? `<ul class="arqs">${[...s.horas].sort((a, b) => b.d.localeCompare(a.d)).map(y => `<li><button type="button" tabindex="-1">${G.dataBR(y.d)} · ${G.n1(y.h)} h<small>${esc(y.t || 'sem descrição')}</small></button><button class="rem" data-hx="${y.id}" aria-label="Excluir">🗑</button></li>`).join('')}</ul>` : ''}`);
  C.$('#tnova').onclick = () => tarefa('Outra', { data: G.hojeISO() }); ligarTarefas(re);
  const f = C.$('#thora'), lig = () => ligarCampos(f, x, () => {}, k => { if (k === 't') f.querySelectorAll('[data-fc]').forEach(b => b.classList.toggle('on', b.dataset.v === x.t)); }); lig();
  C.$('#hadd').onclick = async () => { if (!(x.h > 0) || x.h > 24) return C.toast('Informe as horas, de 0 a 24.'); (s.horas ||= []).push({ id: db.uid(), d: x.d || G.hojeISO(), h: x.h, t: x.t }); await grava(); re(); };
  C.app.querySelectorAll('[data-hx]').forEach(b => { b.onclick = async () => { const y = s.horas.find(z => z.id === b.dataset.hx); s.horas = s.horas.filter(z => z !== y); await grava(); re(); C.toast('Horas excluídas.', 6000, { t: 'Desfazer', f: async () => { s.horas.push(y); await grava(); re(); } }); }; });
}
