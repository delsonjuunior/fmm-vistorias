// Ficha do serviço: do primeiro contato ao recebimento. Regras em gestao.js; a aba Proposta em telaproposta.js; o aceite em aceite.js.
import * as db from './db.js';
import * as cfg from './config.js';
import * as G from './gestao.js';
import * as R from './clientes.js';
import * as Ass from './assessoria.js';
import { plural, listaTxt } from './analise.js';
import { situacao } from './pendencias.js';
import { rotuloNum, palavra, Palavra } from './laudo.js';
import { nomeTipo } from './parecer.js';
import { esc, campo, area, chips, numero, escolha, chave, ligarCampos, janela, telaArquivo } from './campos.js';
import { lerGestao, cli, rs, olho, ligarOlho, quando, oculto, semValor, notaPadrao, janelaLanc, janelaTarefa, linhaLanc, ligarLancs, linhaTarefa, ligarTarefas, eventos, paraCalendario, avisoChoque } from './telagestao.js';
import { naHora, janelaCobrar } from './cobrar.js';
import { janelaAceite, blocoAceite, ligarAceite } from './aceite.js';
import { telaProposta } from './telaproposta.js';
import { noCartao } from './receber.js';
import { duraServ, duras } from './agenda.js';
import { EM_QUE } from './horas.js';
import { criar } from './depois.js';
import { blocoDepois, ligarDepois } from './teladepois.js';
import { blocoVisitas, janelaVisitas } from './visitasserv.js';
import { blocoPrazos, ligarPrazos } from './telaintimacao.js';
import * as Vt from './visitatecnica.js';
import { blocoRegistro, blocoVeioDe, telaRegistro } from './telavisitatec.js';
import { temGuia, cabeGuia, rotuloEnvio } from './guiacliente.js';
import { linhaGuia, telaGuia } from './telaguia.js';
import { janelaReuniao, novaReuniao } from './telareuniao.js';
import { pode, veValores, online } from './acesso.js';
import { cartaoFora } from './laudofora.js';

const { cheio } = R;
let C = null, D = null, s = null, aba = '', onde = '', depois = null;   // onde: o endereço da ficha aberta. depois: quem abriu uma janela do serviço de outra tela (Meu dia) e quer a tela dele de volta
// quem mais fala pelo cliente (casal, síndico e zelador…): ligar e WhatsApp direto da ficha do serviço
const contatosDe = c => {
  const l = (c.contatos || []).filter(k => cheio(k.telefone) || cheio(k.email));
  return `${l.length ? `<div class="lista">${l.map(k => `<div class="cartao fino"><b>${esc(k.nome || 'Contato')}</b><span>${esc([R.papelTxt(k), k.telefone, k.email].filter(cheio).join('\u00A0· '))}</span>${cheio(k.telefone) ? `<span class="linha-c"><a class="btn link" href="tel:${k.telefone.replace(/\D/g, '')}">Ligar</a>${R.linkZap(k.telefone) ? `<a class="btn link" href="${R.linkZap(k.telefone)}" target="_blank" rel="noopener">WhatsApp</a>` : ''}</span>` : ''}</div>`).join('')}</div>` : ''}<div class="linha-c"><button type="button" class="btn link" data-ac="contato">+ Outro contato</button>${l.length ? `<a class="btn link" href="#/c/${c.id}/contatos">Mudar os contatos</a>` : ''}</div>`;
};
// outro contato do cliente, sem sair do serviço
function janelaContato() {
  const c = cliente(), x = R.contatoNovo({ papel: c.perfil === 'pessoa' ? 'Cônjuge ou companheiro(a)' : '' });
  const m = janela(C, 'Outro contato', `${campo(x, 'nome', 'Nome')}${escolha(x, 'papel', 'Quem é', [['', 'Não informar'], ...R.PAPEIS.map(p => [p, p])])}<div class="linha2">${campo(x, 'telefone', 'Telefone', 'inputmode="tel" autocomplete="off"', 'tel')}${campo(x, 'email', 'E-mail', 'autocomplete="off"', 'email')}</div><div class="fld"><span>O que esta pessoa faz (opcional)</span><div class="chips">${R.FUNCOES.map(([k, t]) => `<button type="button" class="chip" aria-pressed="false" data-fz="${k}">${t}</button>`).join("")}</div></div>`, async () => {
    if (!cheio(x.nome)) { C.toast('Informe o nome.'); return false; } if (!cheio(x.telefone) && !cheio(x.email)) { C.toast('Informe o telefone ou o e-mail.'); return false; }
    c.contatos.push(x); await db.gravar('clientes', c); C.toast('Contato guardado na ficha do cliente.'); re(); });
  ligarCampos(m, x, () => {}); m.querySelectorAll("[data-fz]").forEach(b => { b.onclick = () => { const k = b.dataset.fz, on = !x.faz.includes(k); x.faz = on ? [...x.faz, k] : x.faz.filter(y => y !== k); b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); }; });
}
const guardar = () => db.adiar('servicos', s), grava = () => db.gravar('servicos', s), cliente = () => cli(s.clienteId), imovel = () => cliente()?.edifs.find(e => e.id === s.edId) || null;
const laudos = () => D.vistorias.filter(v => v.servicoId === s.id).sort((a, b) => (b.criadoEm || '').localeCompare(a.criadoEm || ''));
const re = async () => { if (depois) return depois(); if (location.hash !== onde) return; const y = scrollY; await telaServico(C, s.id, aba); if (location.hash === onde) scrollTo(0, y); };   // quem já trocou de tela não é puxado de volta
const comLaudo = () => pode('laudos') && G.tipoServ(s.tipo).laudo;   // o tipo de laudo deste serviço, para quem pode fazer laudos
const outroNome = () => { const n = G.nomeDoc(s.tipo); return n === 'documento' && !G.tipoServ(s.tipo).docs ? 'laudo' : n; };   // serviço sem documento próprio: o botão continua "Novo laudo"

// uma ação da ficha, feita a partir de outra tela. fim(): refaz a tela de quem chamou
export async function noServico(ctx, id, acao, fim, x) { C = ctx; await db.gravarAdiados(); D = await lerGestao(ctx); s = D.servicos.find(y => y.id === id); if (!s) return fim(); aba = ''; depois = fim === re ? null : fim; return ACOES[acao](x); }   // chamada pela própria ficha: quem refaz a tela é ela mesma
export async function telaServico(ctx, id, a = '') {
  const h = location.hash; C = ctx; depois = null; await db.gravarAdiados(); const d = await lerGestao(ctx); if (location.hash !== h) return; D = d; onde = h; s = D.servicos.find(x => x.id === id); if (!s) { location.hash = '#/gestao/servicos'; return; }
  const pz = a === 'prazos', vis = G.ehVisita(s.tipo); aba = pz || (a === 'visita' && !vis) || (a === 'guia' && !temGuia(s)) ? '' : a; ({ proposta: abaProposta, valores: abaValores, tarefas: abaTarefas, ...(vis ? { visita: abaVisita } : {}), ...(temGuia(s) ? { guia: abaGuia } : {}) }[a] || abaResumo)();
  if (pz) requestAnimationFrame(() => C.app.querySelector('#sprazos')?.scrollIntoView({ block: 'center' }));   // vindo de um aviso: já para no prazo
}
function pagina(corpo) {
  const c = cliente(), tar = D.atividades.filter(x => x.servicoId === s.id && !x.feitoEm), r = G.resumoServ(s, D.lancamentos), din = veValores(), A = [['', 'Resumo'], ...(G.ehVisita(s.tipo) ? [['visita', 'Visita']] : []), ...(pode('precos') ? [['proposta', 'Proposta']] : []), ...(din ? [['valores', 'Valores', r.D.length + r.R.length]] : []), ['tarefas', 'Tarefas e horas', tar.length]], i = s.etapa === 'perdido' ? -1 : G.ETAPAS.findIndex(e => e[0] === s.etapa);
  C.app.innerHTML = `${C.topo(c ? R.nomeCli(c) : 'Serviço', aba === 'guia' ? `#/s/${s.id}` : C.volta(`#/s/${s.id}`, '#/gestao/servicos'))}<nav class="abas" aria-label="Partes do serviço">${A.map(([k, t, n]) => `<a href="#/s/${s.id}${k ? `/${k}` : ''}" class="${k === aba ? 'on' : ''}" ${k === aba ? 'aria-current="page"' : ''}>${t}${n ? ` <small>${n}</small>` : ''}</a>`).join('')}</nav>
    <main class="pad form ficha gest"><div class="srv-cab"><span class="mini t">${esc(G.tipoServ(s.tipo).t)}${s.numero ? ` · proposta ${esc(s.numero)}${s.rev ? ` rev. ${String(s.rev).padStart(2, '0')}` : ''}` : ''}</span><b>${esc(s.titulo || (imovel() ? R.nomeEd(imovel()) : c ? R.nomeCli(c) : 'Serviço'))}</b>${din ? `<span>${s.valor ? rs(s.valor) : 'sem valor definido'}${G.tipoServ(s.tipo).mensal && s.valor ? ' por mês' : ''}</span>` : ''}</div>
    <ol class="et-s" aria-label="Etapas do serviço">${G.ETAPAS.map(([k, t], j) => `<li class="${j < i ? 'f' : j === i ? 'on' : ''}"><button type="button" data-et="${k}" ${j === i ? 'aria-current="step"' : ''}><i>${j < i ? '✓' : j + 1}</i>${t}</button></li>`).join('')}</ol>${corpo}</main>`;
  const n = C.app.querySelector('.abas'), on = n.querySelector('.on'); if (on) n.scrollLeft = on.offsetLeft - (n.clientWidth - on.clientWidth) / 2;
  C.app.querySelectorAll('[data-et]').forEach(b => { b.onclick = () => mudar(b.dataset.et); });
}
// conta online: o aceite, o pagamento e o encerramento ficam com quem vê a parte financeira
const soComValores = o => C.toast(`${o} fica com quem vê a parte financeira.`, 4000);
// trocar a etapa à mão, tocando nela
function mudar(k) {
  if (k === s.etapa) return; if (!veValores() && (k === 'fim' || (k === 'fechado' && ['contato', 'proposta', 'perdido'].includes(s.etapa)))) return soComValores(k === 'fim' ? 'Encerrar o serviço' : 'Registrar o aceite do cliente'); if (k === 'fechado' && ['contato', 'proposta', 'perdido'].includes(s.etapa)) return aceitou(); if (k === 'entregue' && s.etapa !== 'fim') return entregar(); if (k === 'fim') return concluir();
  C.modal(`<h2>Mudar para "${G.nomeEtapa(k)}"?</h2><p>Agora o serviço está em "${G.nomeEtapa(s.etapa)}". Os lançamentos e as tarefas não mudam.</p>`, [{ t: 'Cancelar', f: () => {} }, { t: 'Mudar', prim: true, f: async () => { G.mudarEtapa(s, k); await grava(); re(); } }]);
}

// ---------- concluir ----------
// itens que ainda faltam: o link leva para onde se resolve; sem link próprio, abre a janela da própria ficha
const listaFaltas = l => `<ul class="faltas">${l.map(f => `<li>${f.ac ? `<button type="button" data-fac="${f.ac}">${esc(semValor(f.t))}</button>` : `<a href="${f.h}">${esc(semValor(f.t))}</a>`}</li>`).join('')}</ul>`;
const ligarFaltas = (cx, sair = () => {}) => { cx.querySelectorAll('[data-fac]').forEach(b => { b.onclick = () => { sair(); ACOES[b.dataset.fac](); }; }); cx.querySelectorAll('.faltas a').forEach(a => a.addEventListener('click', sair)); };
async function concluir() {
  const f = G.faltas(s, D), fecha = async obs => { if (!s.entregueEm) criar(s, cfg.ler()); G.mudarEtapa(s, 'fim'); if (obs) s.hist.at(-1).obs = obs; await grava(); C.toast('Serviço concluído.'); re(); }; if (!f.length) return fecha();
  const x = { obs: '' }, m = janela(C, 'Ainda falta neste serviço', `${listaFaltas(f)}<p class="mini">Toque em um item para resolver agora.</p>${campo(x, 'obs', 'Para concluir assim mesmo, escreva o motivo', 'placeholder="ex.: a ART ficou por conta do cliente"')}`, async () => { if (!cheio(x.obs)) { C.toast('Escreva o motivo. Ele fica no histórico do serviço.', 3500); return false; } await fecha(x.obs.trim()); }, { t: 'Concluir assim mesmo' });
  ligarCampos(m, x, () => {}); ligarFaltas(m, () => m.remove());
}

// ---------- resumo ----------
const aCobrar = () => D.lancamentos.filter(l => l.servicoId === s.id && naHora(l)).sort((a, b) => a.venc.localeCompare(b.venc))[0];   // o mais antigo primeiro
// visita técnica contratada: a proposta, a data, o registro e, depois dela, o serviço que ela indicou
const passoVisita = () => { const rec = Vt.indicado(s); return Vt.servicoDaVisita(D, s) ? [['Abrir o serviço proposto', 'proposto']] : s.reg?.rec === Vt.NADA ? [] : [[rec ? `Propor: ${G.tipoServ(rec).c.replace(/^./, x => x.toLowerCase())}` : 'Propor o próximo serviço', 'seguinte']]; };
// antes da visita: mandar o guia. Depois de mandado, só volta a aparecer se a data mudar. No dia, o que importa é começar
const passoGuia = () => { const r = cabeGuia(s) && s.vistoria > G.hojeISO() && rotuloEnvio(D, s); return r ? [[r, 'guia', 1]] : []; };
function proximoVisita(e, r) {
  const ori = s.tipo === 'orient', h = G.hojeISO(), lig = Vt.servicoDaVisita(D, s), passo = passoVisita().map(b => [...b, 1]), feita = ['Visita feita'], fecha = p => (e === 'fim' ? ['Reabrir', 'reabrir'] : ['Concluir o serviço', 'concluir', p]);
  if (e === 'contato') return ['Envie a proposta da visita', ori ? 'Ela diz o que está incluído e que a orientação é falada, sem documento escrito.' : 'O valor, a parte que reserva a data e a que é paga no dia saem na proposta resumida.', [['Montar a proposta', 'proposta', 1], ['Cliente aceitou', 'aceitou'], ['Agendar reunião', 'reuniao']]];
  if (['fechado', 'execucao'].includes(e)) return s.vistoria ? [`Visita em ${G.dataBR(s.vistoria)}${s.hora ? ` às ${s.hora}` : ''}`, s.vistoria > h ? `${quando(G.entre(h, s.vistoria)).replace(/^./, x => x.toUpperCase())}.` : 'Anote o que foi visto, as fotos e o que foi dito. Depois, conclua a visita.', [...passoGuia(), [Vt.temRegistro(s) ? 'Continuar o registro' : 'Registrar a visita', 'visitou', s.vistoria > h ? 0 : 1], ['Mudar a data', 'vistoria']]] : ['Marque a visita', 'O app avisa se já houver outro compromisso no mesmo horário.', [['Marcar a data', 'vistoria', 1], ['Registrar a visita', 'visitou']]];
  if (!['entregue', 'fim'].includes(e) || r.falta || r.semLanc) return null;
  if (lig) return [...feita, `O serviço proposto depois dela está em "${G.nomeEtapa(lig.etapa)}".`, [...passo, fecha(0)]];
  return passo.length ? [...feita, `${ori ? 'Se o cliente quiser seguir, monte a proposta do serviço indicado.' : 'Agora monte a proposta do serviço.'} O valor desta visita pode ser abatido.`, [...passo, fecha(0)]] : [...feita, ori ? 'A orientação bastou: não há serviço a propor.' : 'Não há serviço a propor.', [fecha(1)]];
}
// os passos de quem não cuida das propostas ou não vê a parte financeira: a proposta, o aceite e o pagamento não aparecem como tarefa dela
function proximoSem(e, vis) {
  if (e === 'contato') return ['Visite o local ou fale com o cliente', 'A proposta e o preço ficam com quem tem a função "Preços e propostas".', [['Marcar visita', 'visita', 1], ['Agendar reunião', 'reuniao']]];
  if (e === 'proposta') return ['Esperando a resposta do cliente', s.propEm ? `A proposta foi enviada em ${G.dataBR(s.propEm)}.` : 'A proposta ainda não foi enviada.', [...(veValores() ? [['Cliente aceitou', 'aceitou']] : []), ['Marcar retorno', 'retorno', 1], ['Agendar reunião', 'reuniao']]];
  if (e === 'entregue') return [vis ? 'Visita feita' : 'Entregue', 'O pagamento e o encerramento ficam com quem vê a parte financeira.', []];
  if (e === 'fim' || e === 'perdido') return [e === 'fim' ? 'Serviço concluído' : 'Não fechou', [s.entregueEm && `Entregue em ${G.dataBR(s.entregueEm)}`, e === 'perdido' && s.motivo].filter(Boolean).join('\u00A0· '), []];
  return null;
}
function proximo() {
  const sem = (!veValores() || (!pode('precos') && ['contato', 'proposta'].includes(s.etapa))) && proximoSem(s.etapa, G.ehVisita(s.tipo)); if (sem) return sem;
  const r = G.resumoServ(s, D.lancamentos), l = laudos(), e = s.etapa, vis = G.ehVisita(s.tipo), daVis = vis && proximoVisita(e, r), sit = l.find(v => !v.emitidoEm), mud = l.find(v => v.mudou), modelo = comLaudo(), tl = modelo && (l.length ? `Abrir o ${palavra(l[0])}` : `Começar o ${G.nomeDoc(s.tipo)}`);
  if (daVis) return daVis;
  if (e === 'contato') return ['Visite o local ou monte a proposta', 'Com a área e o tipo de imóvel, o preço sai na tela Preços.', [['Montar a proposta', 'proposta', 1], ['Marcar visita', 'visita'], ['Agendar reunião', 'reuniao']]];
  if (e === 'proposta' && s.rev && !s.propEm) return [`Envie a revisão ${String(s.rev).padStart(2, '0')}`, 'A proposta mudou, e o cliente ainda não recebeu esta versão.', [['Abrir a proposta', 'proposta', 1], ['Cliente aceitou', 'aceitou'], ['Não fechou', 'perdeu']]];
  if (e === 'proposta') return ['Esperando a resposta do cliente', [s.propEm && `Enviada em ${G.dataBR(s.propEm)} (${quando(-G.entre(s.propEm, G.hojeISO()))})`, s.validade && `vale até ${G.dataBR(s.validade)}`].filter(Boolean).join(', ') || 'Registre o retorno quando ele vier.', [['Cliente aceitou', 'aceitou', 1], ['Não fechou', 'perdeu'], ['Marcar retorno', 'retorno'], ['Agendar reunião', 'reuniao']]];
  if (Ass.ativo(s)) { const n = Ass.numeros(D, s), dm = n.ab.length; return [e === 'fechado' ? 'Contrato fechado' : 'Contrato em andamento', n.l.length || n.vs.length ? `${dm ? `${plural(dm, 'demanda aberta', 'demandas abertas')}${n.p1 ? `, ${n.p1} de prioridade 1` : ''}` : 'Nenhuma demanda aberta'}. ${n.px?.data ? `Próxima visita em ${G.dataBR(n.px.data)}.` : 'Sem visita marcada.'}` : 'As demandas, as visitas do mês, os documentos e o relatório para o condomínio ficam no painel do prédio.', [['Abrir o painel do prédio', 'painel', 1]]]; }
  const of = !l.length && ['fechado', 'execucao'].includes(e) && outros()[0];   // o laudo já existe, em outro aparelho: não oferece começar outro
  if (of) return [`${of.pal.replace(/^./, x => x.toUpperCase())} ${rotuloNum(of)}`, `Está em outro aparelho: ${of.onde || 'sem nome'}. ${of.emitidoEm ? `PDF gerado em ${G.dataBR(of.emitidoEm)}. Falta entregar ao cliente.` : 'Ainda sem PDF.'}`, [['Registrar a entrega', 'entrega', of.emitidoEm ? 1 : 0], [s.vistoria ? 'Mudar a data' : 'Marcar a data', 'vistoria']]];
  if (e === 'fechado') return s.vistoria ? [`Vistoria em ${G.dataBR(s.vistoria)}${s.hora ? ` às ${s.hora}` : ''}`, `${quando(G.entre(G.hojeISO(), s.vistoria)).replace(/^./, x => x.toUpperCase())}.`, [...passoGuia(), [tl || 'Começar', 'laudo', passoGuia().length ? 0 : 1], ['Mudar a data', 'vistoria']]] : [G.comVistoria(s.tipo) ? 'Marque a vistoria' : tl ? 'Marque a vistoria ou comece o documento' : 'Marque a visita ou comece o trabalho', `O app põe a data na agenda e no ${modelo ? G.nomeDoc(s.tipo) : 'laudo'}.`, [['Marcar a data', 'vistoria', 1], [tl || 'Começar', 'laudo']]];
  if (e === 'execucao') return mud && !sit ? [`${Palavra(mud)} ${rotuloNum(mud)} ${mud.revisao}`, 'Mudou depois do PDF. Gere outro antes de entregar ao cliente.', [[`Abrir o ${palavra(mud)}`, 'abrir', 1], ['Registrar a entrega', 'entrega']]] : l.length && !sit ? [`${Palavra(l[0])} pronto`, `PDF gerado em ${G.dataBR(l[0].emitidoEm)}. Falta entregar ao cliente.`, [['Registrar a entrega', 'entrega', 1], [`Abrir o ${palavra(l[0])}`, 'abrir']]] : sit ? [`${Palavra(sit)} ${rotuloNum(sit)} ${sit.revisao}`, `Próximo passo: ${situacao(sit).prox || 'conferir e emitir'}.${s.entrega ? ` Entrega ${quando(G.entre(G.hojeISO(), s.entrega))} (${G.dataBR(s.entrega)}).` : ''}`, [[`Abrir o ${palavra(sit)}`, 'abrir', 1], ['Registrar a entrega', 'entrega']]] : ['Trabalho em andamento', s.entrega ? `Entrega ${quando(G.entre(G.hojeISO(), s.entrega))} (${G.dataBR(s.entrega)}).` : 'Quando terminar, registre a entrega.', [['Registrar a entrega', 'entrega', 1], ...(tl ? [[tl, 'laudo']] : [])]];
  const mais = vis ? passoVisita() : [];   // a proposta do serviço seguinte não espera o pagamento da visita
  if (e === 'entregue') return r.semLanc && !r.R.length ? ['Lance o pagamento', `O serviço é de ${rs(s.valor)} e não há recebimento lançado.`, [['Lançar o recebimento', 'lancar', 1], ...mais, ['Concluir assim mesmo', 'concluir']]] : r.falta ? [`Falta receber ${rs(r.falta)}`, 'Quando o pagamento cair, registre em Valores.', [...(aCobrar() ? [['Cobrar', 'cobrar', 1]] : []), ['Ver os recebimentos', 'valores', aCobrar() ? 0 : 1], ...mais, ['Concluir assim mesmo', 'concluir']]] : r.semLanc ? [`Faltam ${rs(r.semLanc)} sem lançamento`, `O serviço é de ${rs(s.valor)}, e os recebimentos lançados somam ${rs(r.total)}.`, [['Lançar o que falta', 'lancar', 1], ...mais, ['Concluir assim mesmo', 'concluir']]] : ['Entregue', s.valor ? 'Tudo pago.' : 'Sem valor informado.', [['Concluir o serviço', 'concluir', 1]]];
  if (e === 'perdido') return ['Não fechou', [s.perdidoEm && `Em ${G.dataBR(s.perdidoEm)}`, s.motivo].filter(Boolean).join('\u00A0· '), [['Reabrir', 'reabrir']]];
  const dias = [s.entregueEm && `entregue em ${G.dataBR(s.entregueEm)}`, s.fimEm && `encerrado em ${G.dataBR(s.fimEm)}`].filter(Boolean).join(' e ');
  return ['Serviço concluído', dias ? `${dias[0].toUpperCase()}${dias.slice(1)}.` : 'Sem a data da entrega.', [['Reabrir', 'reabrir']]];
}
const abaVisita = () => telaRegistro({ C, D, s, re, pagina, guardar, c: cliente(), ed: imovel(), concluir: () => entregar(), seguinte: () => ACOES.seguinte() });
// os laudos deste serviço que estão em outro aparelho
const outros = () => (D.fora || []).filter(x => x.servicoId === s.id);
function abaResumo() {
  const vis = G.ehVisita(s.tipo), din = veValores(), c = cliente(), ed = imovel(), l = laudos(), lf = outros(), [tit, txt, bts] = proximo(), E = cfg.ler(), eq = E.engenheiros.filter(e => cheio(e.nome)), soltos = D.vistorias.filter(v => !v.servicoId && v.clienteId && v.clienteId === s.clienteId && v.tipoLaudo !== 'croqui'), falta = s.etapa === 'entregue' || s.etapa === 'fim' || (s.etapa === 'execucao' && l.length + lf.length && [...l, ...lf].every(v => v.emitidoEm)) ? G.faltas(s, D) : [], bate = s.vistoria >= G.hojeISO() && !Ass.ehAssess(s) ? avisoChoque(D, { data: s.vistoria, hora: s.hora, id: `v-${s.id}`, quem: s.resp, min: duraServ(s) }) : null, tl = G.tipoServ(s.tipo).laudo, preso = Ass.ehAssess(s) && (Ass.demandasDe(D, s.id).length || Ass.visitasDe(D, s.id).length), datas = !Ass.ehAssess(s) || s.vistoria || s.entrega;   // na assessoria, as visitas e os prazos ficam no painel do prédio
  pagina(`<section class="prox"><h2>${esc(tit)}</h2>${txt ? `<p>${esc(semValor(txt))}</p>` : ''}${bts.length ? `<div class="prox-b">${bts.map(([t, a, p]) => `<button type="button" class="btn ${p ? 'prim' : 'sec'}" data-ac="${a}">${t}</button>`).join('')}</div>` : ''}</section>
    ${falta.length ? `<details class="mais" ${s.etapa === 'fim' ? '' : 'open'}><summary>${s.etapa === 'fim' ? 'Ficou pendente' : 'O que falta para concluir'} <small class="n">${falta.length}</small></summary>${listaFaltas(falta)}</details>` : ''}${blocoPrazos(D, s)}${blocoDepois(D, s)}
    ${c ? `<a class="cartao fino" href="#/c/${c.id}"><b>${esc(R.nomeCli(c))}</b><span>${esc([R.nomePerfil(c.perfil), (R.responsavel(c)?.nome && c.perfil === 'cond') ? R.responsavel(c).nome : c.telefone].filter(cheio).join('\u00A0· '))} · abrir a ficha</span></a>` : '<div class="aviso">Este serviço está sem cliente.</div>'}${blocoVeioDe(D, s)}${cabeGuia(s) || (s.guia?.em && !['entregue', 'fim', 'perdido'].includes(s.etapa)) ? linhaGuia(D, s) : ''}
    ${c ? contatosDe(c) : ''}
    ${Ass.ehAssess(s) ? '' : blocoVisitas(D, s, vis ? 'Visita' : 'Vistoria')}${vis ? blocoRegistro(s) : ''}${vis && !l.length && !lf.length ? '' : `<h2>${G.tipoServ(s.tipo).docs ? 'Documentos' : 'Laudos'} <small>${l.length + lf.length || ''}</small></h2>${l.length || lf.length ? `<div class="lista">${l.map(v => `${C.cartaoTrab(v)}<button class="btn link solta" data-sl="${v.id}">Tirar deste serviço</button>`).join('')}${lf.map(cartaoFora).join('')}</div>` : `<p class="mini">${pode('laudos') ? `O ${tl ? G.nomeDoc(s.tipo) : 'laudo, parecer ou relatório'} aberto por aqui já nasce com os dados do cliente e do imóvel.` : 'Nenhum ainda. O que a equipe fizer para este serviço aparece aqui.'}</p>`}
    ${pode('laudos') ? `<div class="linha2 bts"><button class="btn sec" data-ac="laudo2">+ Novo ${outroNome()}</button><button class="btn sec" data-ac="ligar" ${soltos.length ? '' : 'disabled'}>Ligar um já feito</button></div>` : ''}`}
    ${din ? blocoAceite(s) : ''}
    <h2>Dados do serviço</h2><div id="sdados" class="form">
      ${escolha(s, 'tipo', 'Tipo', G.SERVICOS.map(x => [x.id, x.t]), preso ? 'disabled' : '')}${preso ? '<p class="mini">O tipo não muda porque este serviço já tem demandas ou visitas no painel do prédio.</p>' : ''}
      ${c?.edifs.length ? escolha(s, 'edId', 'Imóvel ou obra', [['', 'Não definido'], ...c.edifs.map(e => [e.id, R.nomeEd(e)])]) : ''}
      ${campo(s, 'titulo', 'Nome do serviço (opcional)', `placeholder="${esc(G.tipoServ(s.tipo).t)}"`)}
      ${datas ? `<div class="linha2">${campo(s, 'vistoria', Ass.ehAssess(s) || vis ? 'Visita' : 'Vistoria', '', 'date')}${campo(s, 'hora', 'Hora', '', 'time')}</div>` : ''}${bate?.bate ? bate.html : ''}
      ${datas && eq.length > 1 ? `<div class="fld"><span>Quem vai à ${vis || Ass.ehAssess(s) ? 'visita' : 'vistoria'}</span><div class="chips">${eq.map(e => `<button type="button" class="chip ${(s.equipe || []).includes(e.id) ? 'on' : ''}" aria-pressed="${(s.equipe || []).includes(e.id)}" data-vai="${e.id}">${esc(e.nome)}</button>`).join('')}</div></div>` : ''}
      ${eventos(D).some(e => e.id === `v-${s.id}`) ? '<button type="button" class="btn link" data-ac="calend">Levar a data para o calendário</button>' : ''}
      <div class="${datas || eq.length > 1 ? 'linha2' : ''}">${datas ? campo(s, 'entrega', 'Entregar até', '', 'date') : ''}${eq.length > 1 ? escolha(s, 'resp', 'Quem cuida', [['', 'Não definido'], ...eq.map(e => [e.id, e.nome])]) : escolha(s, 'origem', 'Como chegou', [['', 'Não informado'], ...R.COMO_CHEGOU.map(x => [x, x])])}</div>
      ${eq.length > 1 ? escolha(s, 'origem', 'Como chegou até a empresa', [['', 'Não informado'], ...R.COMO_CHEGOU.map(x => [x, x])]) : ''}
      ${area(s, 'obs', 'Anotações', 'placeholder="ex.: o que o cliente pediu, combinados por telefone"')}</div>
    <details class="mais"><summary>Histórico <small>${plural(s.hist?.length || 0, 'mudança de etapa', 'mudanças de etapa')}</small></summary><ul class="lista-s">${(s.hist || []).map(h => `<li>${G.dataBR(h.em)}: ${esc(G.nomeEtapa(h.e))}${h.obs ? ` (${esc(h.obs)})` : ''}</li>`).join('')}</ul></details>
    ${din ? `<div class="acoes">${['fim', 'perdido'].includes(s.etapa) ? '' : '<button class="btn sec" data-ac="perdeu">O cliente não fechou ou desistiu</button>'}<button class="btn perigo" data-ac="excluir">Excluir o serviço</button></div>` : ''}`);
  ligarCampos(C.$('#sdados'), s, k => { if (k === 'tipo' && s.enviado) delete s.enviado.tx; guardar(); }, k => { if (['tipo', 'edId', 'vistoria', 'hora', 'entrega', 'titulo'].includes(k)) db.gravarAdiados().then(() => (k === 'entrega' && s.entrega ? vencerNaEntrega(s.entrega) : 0)).then(re); });
  C.app.querySelectorAll('[data-vai]').forEach(b => { b.onclick = async () => { const l = new Set(s.equipe || []); if (l.has(b.dataset.vai)) l.delete(b.dataset.vai); else l.add(b.dataset.vai); s.equipe = [...l]; await grava(); re(); }; });
  C.app.querySelectorAll('[data-ac]').forEach(b => { b.onclick = () => ACOES[b.dataset.ac](); }); ligarFaltas(C.app); ligarTarefas(re); ligarAceite(C, s, re); ligarPrazos(C, D, s, re); ligarDepois(C, D, s, re);
  C.app.querySelectorAll('[data-sl]').forEach(b => { b.onclick = async () => { await db.mudarVistoria(b.dataset.sl, v => { v.servicoId = ''; }); re(); }; });
}
// o pagamento combinado para a entrega acompanha a data dela
async function vencerNaEntrega(d) { for (const l of D.lancamentos.filter(y => y.servicoId === s.id && y.naEntrega && !y.pago && y.venc !== d)) { l.venc = d; await G.gravarLanc(l); } }
const ir = a => { location.hash = `#/s/${s.id}${a ? `/${a}` : ''}`; };
const tarefa = (tipo, x = {}) => janelaTarefa(C, D, G.tarefaNova({ tipo, titulo: tipo === 'Visita' ? 'Visita ao local' : tipo === 'Ligar ou escrever' ? 'Retomar a proposta' : '', servicoId: s.id, clienteId: s.clienteId, quem: s.resp || '', data: G.maisUteis(G.hojeISO(), 2), ...x }), re, true);
const ACOES = {
  painel: () => { location.hash = `#/a/${s.id}`; }, guia: () => ir('guia'), proposta: () => ir('proposta'), valores: () => ir('valores'), visita: () => tarefa('Visita'), maisvisitas: () => janelaVisitas(C, D, s, re), reuniao: () => janelaReuniao(C, D, novaReuniao(D, { servicoId: s.id, clienteId: s.clienteId, quem: s.resp || '' }), re, true), retorno: () => tarefa('Ligar ou escrever', { titulo: `Retomar a proposta${s.numero ? ` ${s.numero}` : ''}` }), aceitou: () => aceitou(), perdeu: () => perdeu(), entrega: () => entregar(), visitou: () => ir('visita'), proposto: () => { const x = Vt.servicoDaVisita(D, s); if (x) location.hash = `#/s/${x.id}`; },
  // depois da visita paga: o serviço de verdade, com o tipo indicado, o relato, o que foi visto e a área
  seguinte: () => { const r = s.reg || {}, rec = Vt.indicado(s); sessionStorage.setItem('fmm-obs-novo', [s.obs, Vt.relato(s)].filter(cheio).join('\n')); if (rec) sessionStorage.setItem('fmm-tipo-novo', rec); sessionStorage.setItem('fmm-visita-novo', JSON.stringify({ id: s.id, cli: s.clienteId || '', area: G.num(r.area) || 0, un: Math.round(G.num(r.un)) || 1 })); location.hash = `#/gestao/novo/${s.clienteId}${s.edId ? `/${s.edId}` : ''}`; },
  // ja: { vistoria, hora } já escolhidos na agenda
  vistoria: ja => { const x = { vistoria: s.vistoria, hora: s.hora || '09:00', dur: duraServ(s), ...(ja || {}) }, chq = () => { const k = x.vistoria ? avisoChoque(D, { data: x.vistoria, hora: x.hora, id: `v-${s.id}`, quem: s.resp, min: +x.dur }) : { bate: 0, html: '' }; m.querySelector('[data-chq]').innerHTML = k.html; m.querySelector('.mbot .prim').textContent = k.bate ? 'Marcar assim mesmo' : 'Marcar'; }, m = janela(C, G.ehVisita(s.tipo) ? 'Marcar a visita' : 'Marcar a vistoria', `<div class="linha2">${campo(x, 'vistoria', 'Data', '', 'date')}${campo(x, 'hora', 'Hora', '', 'time')}</div>${escolha(x, 'dur', 'Duração, com o deslocamento', duras(x.dur))}<div data-chq role="status"></div><p class="mini">Aparece na agenda.${G.ehVisita(s.tipo) ? ' A parte combinada para o dia da visita passa a vencer nesta data.' : ' O laudo aberto por este serviço já nasce com esta data.'}</p>`, async () => { if (!x.vistoria) { C.toast('Escolha a data.'); return false; } Object.assign(s, x, { dur: +x.dur }); if (G.ehVisita(s.tipo)) await vencerNaEntrega(s.vistoria); else if (cfg.ler().prazoDe !== 'aceite' && Number(s.prazo)) { s.entrega = G.maisUteis(s.vistoria, Number(s.prazo)); await vencerNaEntrega(s.entrega); C.toast(`Entrega até ${G.dataBR(s.entrega)}, já sem os feriados nacionais.`, 3500); } await grava(); re(); }, { t: 'Marcar' }); ligarCampos(m, x, chq); chq(); },
  abrir: () => { const l = laudos(), v = l.find(x => !x.emitidoEm) || l.find(x => x.mudou) || l[0]; if (v) C.abrirTrab(v, situacao(v).tela || ''); },
  laudo: async () => { if (!G.tipoServ(s.tipo).laudo || (!pode('laudos') && s.etapa === 'fechado')) { G.mudarEtapa(s, 'execucao'); await grava(); return re(); } if (!pode('laudos')) return C.toast('Os laudos ficam com quem tem a função "Vistorias e laudos".', 4500); const l = laudos(); if (l.length) return ACOES.abrir(); ACOES.laudo2(); },
  laudo2: async () => { const c = cliente(); if (!c) return C.toast('Ligue o serviço a um cliente primeiro.'); (await import('./telaclientes.js')).novoLaudoDoServico(C, c, imovel(), G.tipoServ(s.tipo).laudo, s, laudos()); },
  // um documento certo, pedido pelo prazo do processo: os quesitos, o parecer ou o laudo
  documento: async doc => { const c = cliente(); if (!c) return C.toast('Ligue o serviço a um cliente primeiro.'); return (await import('./telaclientes.js')).novoLaudoDoServico(C, c, imovel(), 'parecer', s, laudos(), doc); },
  entregarAte: async d => { s.entrega = d; await grava(); await vencerNaEntrega(d); re(); },
  ligar: () => { const l = D.vistorias.filter(v => !v.servicoId && v.clienteId === s.clienteId && v.tipoLaudo !== 'croqui').sort((a, b) => (b.atualizadoEm || '').localeCompare(a.atualizadoEm || '')), m = C.modal(`<h2>Ligar um já feito</h2><div class="opcoes esq rola">${l.map(v => `<button class="btn sec" data-v="${v.id}">${esc(nomeTipo(v))}<small>${esc(`${palavra(v)} ${rotuloNum(v)} ${v.revisao} · ${C.nomeTrab(v)}`)}</small></button>`).join('')}</div>`, [{ t: 'Cancelar', f: () => {} }]);
    m.querySelectorAll('[data-v]').forEach(b => { b.onclick = async () => { m.remove(); await db.mudarVistoria(b.dataset.v, v => { v.servicoId = s.id; }); if (s.etapa === 'fechado') { G.mudarEtapa(s, 'execucao'); await grava(); } re(); }; }); },
  lancar: () => janelaLanc(C, D, G.lancNovo({ servicoId: s.id, clienteId: s.clienteId, valor: G.resumoServ(s, D.lancamentos).semLanc, desc: `${G.tipoServ(s.tipo).t}`, cat: 'Serviços', nf: notaPadrao() }), re, true),
  cobrar: () => { const l = aCobrar(); if (l) janelaCobrar(C, D, l, re); },
  contato: janelaContato, calend: () => paraCalendario(C, D, eventos(D).filter(e => e.id === `v-${s.id}`)),
  concluir: () => concluir(),
  reabrir: async () => { const h = [...(s.hist || [])].reverse().find(x => !['fim', 'perdido'].includes(x.e)); if (s.etapa === 'fim') s.fimEm = ''; G.mudarEtapa(s, h?.e || 'contato'); await grava(); re(); },
  excluir: () => { const l = D.lancamentos.filter(x => x.servicoId === s.id), pg = l.filter(x => x.pago).length, t = D.atividades.filter(a => a.servicoId === s.id), v = laudos(), of = outros(), q = [[l.length, 'lançamento em aberto', 'lançamentos em aberto'], [t.length, 'tarefa', 'tarefas'], [Ass.demandasDe(D, s.id).length, 'demanda', 'demandas'], [Ass.visitasDe(D, s.id).length, 'visita técnica', 'visitas técnicas'], [Ass.ajustes(s).envios.length, 'relatório guardado', 'relatórios guardados']].filter(x => x[0]).map(x => plural(...x));
    if (pg) return C.modal(`<h2>Este serviço tem ${plural(pg, 'pagamento registrado', 'pagamentos registrados')}</h2><p>Para não perder o histórico do caixa, conclua o serviço ou marque que o cliente desistiu. Para excluir mesmo assim, exclua antes os pagamentos na aba Valores.</p>`, [{ t: 'Entendi', prim: true, f: () => {} }]);
    C.confirmar(`Excluir este serviço${q.length ? `, com ${listaTxt(q)}` : ''}?${v.length || of.length ? ' Os laudos continuam na lista de laudos.' : ''} ${online() ? 'Sai de todos os aparelhos; a gestão pode trazer de volta por 90 dias.' : 'Não dá para desfazer.'}`, 'Excluir', async () => { db.esquecer(s.id); await Ass.apagarDoServico(s); for (const x of l) await G.excluirLanc(x); for (const a of t) await db.excluir('atividades', a.id); for (const id of G.arquivosDoServico(s)) await db.excluirFoto(id); for (const x of v) await db.mudarVistoria(x.id, y => { y.servicoId = ''; }); await db.excluir('servicos', s.id); location.replace('#/gestao/servicos'); }); },
};
function aceitou() { janelaAceite(C, D, s, () => { if (depois) return depois(); aba = ''; if (location.hash !== `#/s/${s.id}`) location.hash = `#/s/${s.id}`; else re(); }); }
function perdeu() {
  const x = { motivo: s.motivo || '', obs: '' }, ab = D.lancamentos.filter(l => l.servicoId === s.id && !l.pago);
  const m = janela(C, 'Não fechou', '', async () => { G.mudarEtapa(s, 'perdido'); s.motivo = x.motivo; if (cheio(x.obs)) s.hist.at(-1).obs = x.obs.trim(); for (const l of ab) await G.excluirLanc(l); for (const a of D.atividades.filter(y => y.servicoId === s.id && !y.feitoEm)) await db.excluir('atividades', a.id); await grava(); C.toast('Registrado. O serviço saiu da lista em aberto.', 3500); re(); }, { t: 'Registrar' });
  const f = m.querySelector('.form'), des = () => { f.innerHTML = `${chips(x, 'motivo', 'Por quê?', G.MOTIVOS.map(y => [y, y]))}${campo(x, 'obs', 'Detalhe (opcional)', 'placeholder="ex.: fechou por R$ 400 a menos"')}<p class="mini">Saber o motivo ajuda a acertar o preço e a abordagem. ${ab.length ? `${plural(ab.length, 'recebimento em aberto será excluído', 'recebimentos em aberto serão excluídos')}.` : ''}</p>`; ligarCampos(f, x, () => {}, k => { if (k === 'motivo') des(); }); }; des();
}
function entregar() {
  const vis = G.ehVisita(s.tipo), semNota = vis && !cheio(Vt.visto(s)), an = G.horasDe(s), pedeH = !s.semHoras && !G.tipoServ(s.tipo).mensal, x = { em: vis && s.vistoria && s.vistoria < G.hojeISO() ? s.vistoria : G.hojeISO(), obs: '', h: '' }, m = janela(C, vis ? 'Concluir a visita' : 'Registrar a entrega', `${campo(x, 'em', vis ? 'Feita em' : 'Entregue em', '', 'date')}${vis ? (semNota ? area(x, 'obs', 'O que foi visto (opcional)', 'placeholder="ex.: mancha no teto do banheiro; orçar investigação com termografia"') : '') : campo(x, 'obs', 'Como e para quem (opcional)', 'placeholder="ex.: PDF por e-mail ao síndico"')}${pedeH ? `${numero(x, 'h', vis ? 'Horas gastas, com o deslocamento (opcional)' : 'Horas que faltou anotar (opcional)', 'h', 'placeholder="ex.: 3,5"')}${vis ? '' : `<p class="mini">${an ? `Já anotadas: ${G.n1(an)} h${s.horasEst ? ` de ${G.n1(s.horasEst)} previstas` : ''}.` : `Nenhuma hora anotada ainda${s.horasEst ? `. O previsto era ${G.n1(s.horasEst)} h` : ''}.`} É o que mostra se o preço cobre o trabalho.</p>`}` : ''}<p class="mini">O pagamento combinado para ${vis ? 'o dia da visita' : 'a entrega'} passa a vencer nesta data.</p>`, async () => {
    if (!x.em) return false; if (x.h < 0 || x.h > 400) { C.toast('Confira as horas informadas.'); return false; } if (x.h > 0) { const v = laudos()[0]; (s.horas ||= []).push({ id: db.uid(), d: x.em, h: G.r2(x.h), t: vis ? 'Vistoria' : 'Laudo', ...(v ? { v: v.id, rev: v.revisao || '' } : {}) }); } s.entregueEm = x.em; G.mudarEtapa(s, 'entregue', x.em); if (cheio(x.obs)) { if (vis) (s.reg ||= {}).visto = x.obs.trim(); else s.hist.at(-1).obs = x.obs.trim(); } criar(s, cfg.ler(), x.em); await vencerNaEntrega(x.em);
    for (const a of D.atividades.filter(y => y.servicoId === s.id && !y.feitoEm && y.tipo === 'Entregar')) { a.feitoEm = x.em; await db.gravar('atividades', a); } await grava(); C.toast(`${vis ? 'Visita concluída' : 'Entrega registrada'}.${Object.keys(s.pos || {}).length ? ' O que vem depois está nesta ficha, com a data em que o app lembra.' : ''}`, 4500); re(); }, { t: vis ? 'Concluir' : 'Registrar' }); ligarCampos(m, x, () => {});
}
// chamada da tela do laudo em PDF: oferece registrar a entrega no serviço
export async function blocoEntrega(ctx, cx, v) {
  if (!v?.servicoId || !cx?.isConnected) return; const x = await db.ler('servicos', v.servicoId); if (!x || !cx.isConnected) return;
  cx.innerHTML = `<h2>Serviço</h2><a class="cartao fino" href="#/s/${x.id}"><b>${['fechado', 'execucao'].includes(x.etapa) ? `Registrar a entrega deste ${palavra(v)}` : 'Abrir o serviço'}</b><span>${esc(G.nomeEtapa(x.etapa))}${x.entrega && ['fechado', 'execucao'].includes(x.etapa) ? ` · prazo ${G.dataBR(x.entrega)}` : ''}</span></a>`;
}

// ---------- guia da visita ----------
const abaGuia = () => telaGuia({ C, D, s, re, pagina, guardar, grava, c: cliente(), ed: imovel(), marcar: () => ACOES.vistoria(), outra: () => tarefa('Visita', { titulo: 'Próxima visita', data: s.vistoria ? G.maisDias(s.vistoria, 1) : G.maisUteis(G.hojeISO(), 3), hora: s.hora || '' }) });

// ---------- proposta ----------
const abaProposta = () => telaProposta({ C, D, s, re, pagina, guardar, grava, c: cliente(), ed: imovel() });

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
  if (C.$('#vrec')) C.$('#vrec').onclick = () => { const f = async (l, assina) => { try { const { gerarRecibo } = await import('./pdfproposta.js'); telaArquivo(C, await gerarRecibo(l, s, cliente(), imovel(), { assina }), `Recibo - ${R.nomeCli(cliente() || {})} - ${G.dataBR(l.passou || l.pago).replace(/\//g, '-')}.pdf`); } catch (e) { console.error(e); C.toast(`Não foi possível gerar o recibo: ${e.message}`, 5000); } }, E = cfg.ler(), rt = E.engenheiros.find(e => e.id === E.rtId) || E.engenheiros[0], x = { assina: false };
    const m = C.modal(`<h2>Recibo de qual pagamento?</h2>${rt?.assinaturaId ? `<div class="chaves">${chave(x, 'assina', `Incluir a assinatura salva de ${esc(rt.nome.split(' ')[0])}`)}</div>` : ''}<div class="opcoes esq rola">${pagos.sort(por).map(l => `<button class="btn sec" data-l="${l.id}">${G.brl(l.valor)}<small>${esc([G.dataBR(l.passou || l.pago), noCartao(l) && 'cartão', l.desc].filter(cheio).join('\u00A0· '))}</small></button>`).join('')}</div>`, [{ t: 'Cancelar', f: () => {} }]); ligarCampos(m, x, () => {}); m.querySelectorAll('[data-l]').forEach(b => { b.onclick = () => { m.remove(); f(pagos.find(l => l.id === b.dataset.l), x.assina); }; }); };
}

// ---------- tarefas e horas ----------
// o período é opcional: com o começo e o fim, o app faz a conta. Fim menor que o começo: passou da meia-noite
const camposHora = x => `${campo(x, 'd', 'Dia', '', 'date')}<div class="linha3">${campo(x, 'de', 'Começo', '', 'time')}${campo(x, 'ate', 'Fim', '', 'time')}${numero(x, 'h', 'Horas', 'h', 'placeholder="3,5"')}</div>`;
const duracao = x => { if (!x.de || !x.ate) return 0; const m = t => +t.slice(0, 2) * 60 + +t.slice(3, 5); return G.r2(((m(x.ate) - m(x.de) + 1440) % 1440) / 60); };
const contaHoras = (f, x) => { const h = duracao(x); if (!h) return; x.h = h; f.querySelector('[data-f="h"]').value = String(h).replace('.', ','); };
const periodo = x => (x.de && x.ate && Math.abs(duracao(x) - x.h) < 0.02 ? { de: x.de, ate: x.ate } : {});   // horas mudadas à mão: o período já não vale
function abaTarefas() {
  const t = D.atividades.filter(a => a.servicoId === s.id), ab = t.filter(a => !a.feitoEm).sort((a, b) => (a.data || '9').localeCompare(b.data || '9')), fe = t.filter(a => a.feitoEm), h = G.horasDe(s), est = s.horasEst || 0, x = { d: G.hojeISO(), de: '', ate: '', h: '', t: '', obs: '' };
  pagina(`<h2>Tarefas <small>${ab.length || ''}</small></h2><div class="tars">${ab.map(a => linhaTarefa(a, true)).join('') || '<p class="vazio">Nenhuma tarefa em aberto.</p>'}</div><div class="linha2 bts"><button class="btn sec" id="tnova">+ Tarefa</button><button class="btn sec" id="treu">Agendar reunião</button></div>
    ${fe.length ? `<details class="mais"><summary>Feitas <small>${fe.length}</small></summary><div class="tars">${fe.map(a => linhaTarefa(a, true)).join('')}</div></details>` : ''}
    <h2>Horas gastas <small>${G.n1(h)} h${est ? ` de ${G.n1(est)} previstas` : ''}</small></h2>${est ? `<div class="medidor ${h > est ? 'al' : ''}" role="img" aria-label="${G.n1(h)} horas gastas de ${G.n1(est)} previstas"><i style="width:${Math.min(100, (h / est) * 100)}%"></i></div>${h > est ? `<p class="mini"><b class="t">⚠ Passou ${G.n1(h - est)} h do previsto.</b></p>` : ''}` : ''}
    ${G.tipoServ(s.tipo).mensal ? '' : `<div id="hprev" class="hr-um">${numero(s, 'horasEst', 'Horas previstas para o serviço', 'h', 'placeholder="ex.: 12"')}</div>`}<p class="mini">Anote o tempo de campo e de escritório. É o que mostra se o preço cobre o trabalho.</p>${s.semHoras ? '<p class="mini">O app não pede as horas deste serviço. <button type="button" class="btn link junto" id="hpede">Voltar a pedir</button></p>' : ''}
    <div id="thora" class="form cx">${camposHora(x)}${chips(x, 't', 'Em quê', EM_QUE.map(y => [y, y]))}${area(x, 'obs', 'Observações (opcional)', 'placeholder="ex.: trânsito na ida, portaria demorou a liberar"')}<button class="btn sec" id="hadd">Anotar</button></div>
    ${s.horas?.length ? `<ul class="arqs">${[...s.horas].sort((a, b) => b.d.localeCompare(a.d)).map(y => `<li><button type="button" data-he="${y.id}" aria-label="Editar as horas de ${G.dataBR(y.d)}">${G.dataBR(y.d)} · ${G.n1(y.h)} h<small>${esc([y.de && y.ate ? `das ${y.de} às ${y.ate}` : '', y.t || 'sem descrição', y.obs].filter(cheio).join(' · '))}</small></button><button class="rem" data-hx="${y.id}" aria-label="Excluir">🗑</button></li>`).join('')}</ul>` : ''}`);
  C.$('#tnova').onclick = () => tarefa('Outra', { data: G.hojeISO() }); C.$('#treu').onclick = ACOES.reuniao; ligarTarefas(re); ligarCampos(C.$('#hprev'), s, guardar, () => re()); if (C.$('#hpede')) C.$('#hpede').onclick = async () => { s.semHoras = false; await grava(); re(); };
  const f = C.$('#thora'), lig = () => ligarCampos(f, x, () => {}, k => { if (k === 'de' || k === 'ate') contaHoras(f, x); if (k === 't') f.querySelectorAll('[data-fc]').forEach(b => b.classList.toggle('on', b.dataset.v === x.t)); }); lig();
  C.$('#hadd').onclick = async () => { if (!(x.h > 0) || x.h > 24) return C.toast('Informe as horas, de 0 a 24.'); (s.horas ||= []).push({ id: db.uid(), d: x.d || G.hojeISO(), h: x.h, t: x.t, ...periodo(x), ...(cheio(x.obs) ? { obs: x.obs.trim() } : {}) }); await grava(); re(); };
  // tocar numa anotação abre para corrigir o dia, o período, o assunto e a observação
  C.app.querySelectorAll('[data-he]').forEach(b => { b.onclick = () => { const y = s.horas.find(z => z.id === b.dataset.he), e = { d: y.d, de: y.de || '', ate: y.ate || '', h: y.h, t: y.t || '', obs: y.obs || '' };
    const m = janela(C, 'Editar as horas', '', async () => { if (!(e.h > 0) || e.h > 400) { C.toast('Confira as horas.'); return false; } Object.assign(y, { d: e.d || y.d, h: e.h, t: e.t }); delete y.de; delete y.ate; Object.assign(y, periodo(e)); if (cheio(e.obs)) y.obs = e.obs.trim(); else delete y.obs; await grava(); re(); });
    const f = m.querySelector('.form'), des = () => { f.innerHTML = `${camposHora(e)}${chips(e, 't', 'Em quê', EM_QUE.map(z => [z, z]))}${area(e, 'obs', 'Observações (opcional)')}`; ligarCampos(f, e, () => {}, k => { if (k === 'de' || k === 'ate') contaHoras(f, e); if (k === 't') des(); }); }; des(); }; });
  C.app.querySelectorAll('[data-hx]').forEach(b => { b.onclick = async () => { const y = s.horas.find(z => z.id === b.dataset.hx); s.horas = s.horas.filter(z => z !== y); await grava(); re(); C.toast('Horas excluídas.', 6000, { t: 'Desfazer', f: async () => { s.horas.push(y); await grava(); re(); } }); }; });
}
