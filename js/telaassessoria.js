// Telas da assessoria condominial: prédios, painel, demandas, documentos, relatórios e o envio ao condomínio.
// Regras em assessoria.js; visita do mês em telavisita.js; relatório em pdfassessoria.js.
import * as db from './db.js';
import * as cfg from './config.js';
import * as G from './gestao.js';
import * as R from './clientes.js';
import * as A from './assessoria.js';
import * as V from './telavisita.js';
import { plural, listaTxt } from './analise.js';
import { SISTEMAS } from './catalogo.js';
import { rotuloNum } from './laudo.js';
import { esc, campo, area, chips, numero, escolha, chave, umaLinha, ligarCampos, janela, telaArquivo } from './campos.js';
import { lerGestao, tile, linhaFaz, quando } from './telagestao.js';
import { naTela, nesta, guardarFoto, andamento } from './guarda.js';
import { online } from './acesso.js';

const { cheio } = R;
let C = null, D = null, s = null, c = null, ed = null, E = null, aba = '', sub = '', onde = '';   // onde: o endereço da tela aberta
const dia = d => G.dataBR(d).slice(0, 5), mai = t => t.replace(/^./, x => x.toUpperCase()), lk = (a = '') => `#/a/${s.id}${a ? `/${a}` : ''}`, nos = () => A.sigla(E);
const re = async () => { if (location.hash !== onde) return; const y = scrollY; await telaPredio(C, s.id, aba, sub); if (location.hash === onde) scrollTo(0, y); };
// "a síndica", "o condomínio"
const doCond = () => A.quemD({ com: 'cond' }, c, E), comCond = () => mai(A.comQuem({ com: 'cond' }, c, E));

// a demanda ou a visita aberta na tela. A foto que chega depois de a pessoa sair vai para o registro certo
let vivo = null;
export const abrirVivo = (g, o) => { vivo = { g, o }; };
export async function noRegistro(g, id, fn) {
  if (vivo?.g === g && vivo.o.id === id) { if (fn(vivo.o) === false) return false; await db.gravar(g, vivo.o); return true; }
  await db.gravarAdiados(); const o = await db.ler(g, id); if (!o || fn(o) === false) return false; await db.gravar(g, o); return true;
}
// guarda as fotos uma a uma. por(registro, foto) diz onde cada uma entra
export async function receber(files, g, id, por, depois) {
  const fs = [...files], volta = naTela(depois); if (!fs.length) return; const av = andamento(fs.length > 1 ? `Guardando a foto 1 de ${fs.length}…` : 'Guardando a foto…'); let ruins = 0, i = 0;
  for (const f of fs) { if (i++) av.texto(`Guardando a foto ${i} de ${fs.length}…`); const foto = await guardarFoto(f, 2000, av, true); if (foto === false) break; if (!foto) { ruins++; continue; } if (!await noRegistro(g, id, o => por(o, { id: foto, leg: '' }))) { await db.excluirFoto(foto); break; } }
  av.fim(); volta(); if (ruins) C.toast(`${plural(ruins, 'foto não abriu e ficou', 'fotos não abriram e ficaram')} de fora. Use JPG ou PNG.`, 6000);
}
export const botoesFoto = id => `<div class="linha2 bts"><label class="btn sec">Tirar foto<input type="file" accept="image/*" capture="environment" data-ft="${id}" hidden></label><label class="btn sec">Da galeria<input type="file" accept="image/*" multiple data-ft="${id}" hidden></label></div>`;
export const verFotos = (cx = C.app) => cx.querySelectorAll('[data-foto]').forEach(i => C.urlFoto(i.dataset.foto).then(u => { if (u) i.src = u; }));
export async function abrirFoto(f) { const b = await db.lerFoto(f.id); if (b) telaArquivo(C, b, cheio(f.leg) ? f.leg : 'Foto', b.type); }

// ---------- lista de prédios ----------
export async function telaPredios(ctx) {
  const vale = nesta(); C = ctx; await db.gravarAdiados(); const d = await lerGestao(ctx); if (!vale()) return; D = d; E = cfg.ler(); const h = G.hojeISO(), l = D.servicos.filter(A.ehAssess), nome = x => A.nomePredio(x, D.clientes.find(k => k.id === x.clienteId)), por = (a, b) => R.simples(nome(a)).localeCompare(R.simples(nome(b))), at = l.filter(A.ativo).sort(por), pro = l.filter(x => ['contato', 'proposta'].includes(x.etapa)).sort(por), fim = l.filter(x => ['entregue', 'fim', 'perdido'].includes(x.etapa)).sort(por);
  const cartao = x => { const k = D.clientes.find(y => y.id === x.clienteId), n = A.numeros(D, x, h), a = A.avisosAssess(D, h, { so: x.id, ate: 7 })[0], r = k && R.responsavel(k); return `<a class="cartao pred" href="#/a/${x.id}"><b>${esc(nome(x))}</b>${r && cheio(r.nome) ? `<span class="mini">${esc(mai(R.papelTxt(r)))}: ${esc(r.nome)}</span>` : ''}
    <span class="pred-n"><i><b>${n.ab.length}</b>${n.ab.length === 1 ? 'demanda aberta' : 'demandas abertas'}</i><i class="${n.p1 ? 'al' : ''}"><b>${n.p1}</b>de prioridade 1</i><i><b>${n.cond}</b>${esc(A.comQuem({ com: 'cond' }, k, E))}</i></span>${a ? `<span class="mini"><b class="t">${esc(a.t)}</b> · ${quando(a.n)}</span>` : ''}</a>`; };
  const simples = x => `<a class="cartao fino" href="#/${['contato', 'proposta'].includes(x.etapa) ? 's' : 'a'}/${x.id}"><b>${esc(nome(x))}</b><span>${esc(G.nomeEtapa(x.etapa))}</span></a>`;
  C.app.innerHTML = `${C.topo('Assessoria condominial')}<main class="pad gest larga">
    ${at.length ? `<div class="lista grade">${at.map(cartao).join('')}</div>` : `<section class="cx"><h2>Um painel para cada prédio com contrato mensal</h2><ol class="lista-s"><li><b>Demandas.</b> Cada pedido, item de laudo ou problema visto na visita ganha número, prioridade, prazo e com quem está.</li><li><b>Visita do mês.</b> Um roteiro montado com os sistemas do prédio. O que aparece vira demanda, com a foto.</li><li><b>Relatório para o condomínio.</b> Um PDF em linguagem simples, só com o que você liberar.</li></ol><p class="mini">O painel abre quando o serviço "Assessoria condominial" está fechado.</p></section>`}
    <button class="btn ${at.length ? 'sec' : 'prim'} grande" id="anovo">+ Novo contrato de assessoria</button>
    ${pro.length ? `<h2>Ainda sem contrato fechado <small>${pro.length}</small></h2><div class="lista grade">${pro.map(simples).join('')}</div>` : ''}
    ${fim.length ? `<details class="mais"><summary>Contratos encerrados <small>${fim.length}</small></summary><div class="lista grade">${fim.map(simples).join('')}</div></details>` : ''}
    ${online() ? '' : '<p class="mini">As demandas e as visitas ficam neste aparelho. Para a equipe ver no aparelho dela, prepare o <a class="t" href="#/conta">login da empresa</a> ou use a cópia de segurança.</p>'}</main>`;
  C.$('#anovo').onclick = () => { sessionStorage.setItem('fmm-tipo-novo', 'assess'); location.hash = '#/gestao/novo'; };
}

// ---------- prédio ----------
export async function telaPredio(ctx, sid, a = '', id = '') {
  const h = location.hash; C = ctx; vivo = null; await db.gravarAdiados(); const d = await lerGestao(ctx); if (location.hash !== h) return; D = d; onde = h; E = cfg.ler(); s = D.servicos.find(x => x.id === sid); if (!A.ehAssess(s)) { location.hash = '#/gestao/assessoria'; return; }
  c = D.clientes.find(x => x.id === s.clienteId) || null; ed = A.predioDe(s, c); aba = a; sub = id;
  if (!ed) return qualPredio();
  const T = { demandas: abaDemandas, d: telaDemanda, visitas: id ? V.telaVisita : V.abaVisitas, docs: abaDocs, relatorios: abaRelatorios, enviar: telaEnviar, laudo: telaLaudo }; return (T[a] || abaPainel)(id, { C, D, s, c, ed, E, re, lk, pagina });
}
function pagina(corpo, titulo = A.nomePredio(s, c), voltar = '#/gestao/assessoria') {
  const n = A.numeros(D, s), T = [['', 'Painel'], ['demandas', 'Demandas', n.ab.length], ['visitas', 'Visitas', n.vs.length], ['docs', 'Documentos', n.venc, n.venc > 0], ['relatorios', 'Relatórios', A.ajustes(s).envios.length]], on = { d: 'demandas', laudo: 'demandas', enviar: 'relatorios' }[aba] || aba;
  C.app.innerHTML = `${C.topo(titulo, voltar === '#/gestao/assessoria' ? C.volta(`#/a/${s.id}`, voltar) : voltar)}<nav class="abas" aria-label="Partes do prédio">${T.map(([k, t, q, al]) => `<a href="${lk(k)}" class="${k === on ? 'on' : ''}" ${k === on ? 'aria-current="page"' : ''}>${t}${q ? ` <small class="${al ? 'al' : ''}">${q}</small>` : ''}</a>`).join('')}</nav><main class="pad form ficha gest ass">${corpo}</main>`;
  const nv = C.app.querySelector('.abas'), o = nv.querySelector('.on'); if (o) nv.scrollLeft = o.offsetLeft - (nv.clientWidth - o.clientWidth) / 2; verFotos();
}
// contrato ligado a um cliente com vários prédios, ou sem nenhum cadastrado
function qualPredio() {
  C.app.innerHTML = `${C.topo('Assessoria condominial', C.volta(`#/a/${s.id}`, '#/gestao/assessoria'))}<main class="pad form">${!c ? `<p class="vazio">Este serviço está sem cliente.</p><a class="btn prim grande" href="#/s/${s.id}">Abrir o serviço</a>` : !c.edifs.length ? `<h2>Falta cadastrar o prédio</h2><p class="mini">O painel usa os sistemas, os documentos e o endereço do prédio.</p><a class="btn prim grande" href="#/c/${c.id}/imoveis">Cadastrar o prédio de ${esc(R.nomeCli(c))}</a>`
    : `<h2>Qual é o prédio deste contrato?</h2><div class="opcoes esq">${c.edifs.map(e => `<button class="btn sec" data-pe="${e.id}">${esc(R.nomeEd(e))}<small>${esc([e.endereco, e.cidade].filter(cheio).join(', '))}</small></button>`).join('')}</div>`}</main>`;
  C.app.querySelectorAll('[data-pe]').forEach(b => { b.onclick = async () => { s.edId = b.dataset.pe; await db.gravar('servicos', s); re(); }; });
}

// ---------- painel ----------
function abaPainel() {
  const h = G.hojeISO(), n = A.numeros(D, s, h), r = R.responsavel(c), nov = A.novidades(D, s), pubs = n.l.filter(d => d.pub).length, L = A.laudoDoPredio(D, s, ed), itens = L ? A.itensDoLaudo(L, n.l).filter(x => !x.ja && !x.fim) : [];
  const av = [...A.avisosAssess(D, h, { so: s.id, ate: 7 }), ...n.docs.filter(d => !docCom(d.k)).map(d => ({ k: 'doc', t: `${d.t}: ${d.dias < 0 ? 'vencido' : d.dias ? 'vence logo' : 'vence hoje'}`, s: `${d.dias < 0 ? 'venceu' : 'vence'} em ${G.dataBR(d.val)}`, h: lk('docs'), d: d.val, n: d.dias }))].sort((a, b) => a.d.localeCompare(b.d));
  const fora = [n.sem && [`${plural(n.sem, 'demanda sem data', 'demandas sem data')}`, 'Sem data, ela não aparece no que fazer.'], n.semPrio && [`${plural(n.semPrio, 'demanda sem prioridade', 'demandas sem prioridade')}`, 'A prioridade define o prazo de resposta.']].filter(Boolean);
  pagina(`${A.ativo(s) ? '' : `<div class="aviso">${['contato', 'proposta'].includes(s.etapa) ? 'Este contrato ainda não foi fechado.' : 'Contrato encerrado. O histórico continua aqui.'} <a class="t" href="#/s/${s.id}">Abrir o serviço</a></div>`}
    <div class="srv-cab"><b>${mai(G.nomeMes(h.slice(0, 7)))}</b><span>${r && cheio(r.nome) ? `${esc(mai(R.papelTxt(r)))}: ${esc(r.nome)}` : `<a class="t" href="#/c/${c.id}/contatos">Cadastrar quem responde pelo condomínio</a>`}</span></div>
    <div class="tiles">${tile('Demandas abertas', String(n.ab.length), n.p1 ? `⚠ ${n.p1} de prioridade 1` : n.ab.length ? 'nenhuma de prioridade 1' : 'nenhuma no momento', n.p1 ? 'al' : '', lk('demandas/abertas'))}
      ${tile(esc(comCond()), String(n.cond), n.cond ? 'esperando resposta' : 'nada esperando', '', lk('demandas/cond'))}
      ${tile('Documentos', String(n.docs.length), n.venc ? `⚠ ${plural(n.venc, 'vencido', 'vencidos')}` : n.docs.length ? 'vencem em 30 dias' : 'nenhum vence em 30 dias', n.venc ? 'al' : '', lk('docs'))}
      ${tile('Próxima visita', n.px?.data ? dia(n.px.data) : '–', n.px?.data ? `${n.px.data < h ? '⚠ ' : ''}${quando(G.entre(h, n.px.data))}` : n.ul ? `a última em ${dia(n.ul.feitaEm)}` : 'nenhuma marcada', n.px?.data && n.px.data < h ? 'al' : '', lk('visitas'))}</div>
    <div class="linha2 bts"><button class="btn prim" data-nova>+ Nova demanda</button><a class="btn sec" href="${n.px ? lk(`visitas/${n.px.id}`) : lk('visitas')}">Visita do mês</a></div>
    <h2>O que fazer agora <small>${av.length || ''}</small></h2>${av.length ? `<div class="fazer">${av.slice(0, 6).map(linhaFaz).join('')}${av.length > 6 ? `<details><summary>Ver mais ${av.length - 6}</summary>${av.slice(6).map(linhaFaz).join('')}</details>` : ''}</div>` : '<p class="vazio">Nada pendente para os próximos 7 dias.</p>'}
    ${fora.map(([t, x]) => `<p class="mini"><a class="t" href="${lk('demandas/abertas')}">${t}</a>. ${x}</p>`).join('')}
    <section class="cx"><h2>O que o condomínio vê</h2><p>${pubs ? `${plural(pubs, 'demanda liberada', 'demandas liberadas')} de ${n.l.length}.` : 'Nenhuma demanda liberada ainda. Cada uma tem uma chave para isso.'} ${n.env ? `Último relatório em ${G.dataBR(G.diaDe(n.env.em))}. ${nov.length ? `Desde então, ${plural(nov.length, 'novidade', 'novidades')}.` : 'Nada mudou desde então.'}` : 'Nenhum relatório enviado ainda.'}</p><a class="btn ${nov.length || !n.env ? 'prim' : 'sec'}" href="${lk('enviar')}">Conferir e enviar</a></section>
    ${itens.length ? `<section class="cx"><h2>Laudo ${esc(rotuloNum(L))} ${esc(L.revisao || '')}</h2><p>O plano de ação tem ${plural(itens.length, 'item que ainda não é demanda', 'itens que ainda não são demandas')}.</p><a class="btn sec" href="${lk('laudo')}">Escolher o que trazer</a></section>` : ''}
    <div class="acoes"><a class="btn sec" href="#/s/${s.id}">Contrato e recebimentos</a><a class="btn sec" href="#/c/${c.id}/imoveis/${ed.id}">Ficha do prédio</a><button class="btn sec" id="aaj">Ajustes da assessoria</button></div>`);
  C.app.querySelector('[data-nova]').onclick = () => janelaDemanda({}, d => { location.hash = lk(`d/${d.id}`); }); C.$('#aaj').onclick = janelaAjustes;
}
function janelaAjustes() {
  const a = A.ajustes(s), pad = A.regrasPadrao(E, s), x = { resp1: a.resp1, resp: a.resp, art: a.art, regras: a.regras ?? pad };
  const m = janela(C, 'Ajustes da assessoria', `<div class="linha2">${numero(x, 'resp1', 'Resposta com risco para as pessoas', 'dias úteis', 'inputmode="numeric"')}${numero(x, 'resp', 'Resposta nos outros casos', 'dias úteis', 'inputmode="numeric"')}</div><p class="mini">Servem para o prazo de cada demanda nova e saem no relatório.</p>
    ${campo(x, 'art', 'ART do contrato (sai no relatório)', 'placeholder="número da ART"')}<label class="fld"><span>Regras no fim do relatório, uma por linha</span><textarea data-f="regras" rows="7">${esc(x.regras)}</textarea></label><button type="button" class="btn link" data-pad>Voltar ao texto padrão</button>
    ${a.fora.length ? `<p class="mini">${plural(a.fora.length, 'ponto tirado', 'pontos tirados')} do roteiro da visita. <button type="button" class="btn link" data-fora>Trazer de volta</button></p>` : ''}`, async () => {
    Object.assign((s.assess ||= {}), { resp1: Math.max(1, Math.round(x.resp1) || 1), resp: Math.max(1, Math.round(x.resp) || 5), art: x.art.trim(), regras: null }); if (x.regras.trim() !== pad.trim() && x.regras.trim() !== A.regrasPadrao(E, s).trim()) s.assess.regras = x.regras.trim(); await db.gravar('servicos', s); C.toast('Ajustes guardados.'); re(); });
  ligarCampos(m, x, () => {}); m.querySelector('[data-pad]').onclick = () => { x.regras = pad; m.querySelector('[data-f="regras"]').value = pad; };
  if (m.querySelector('[data-fora]')) m.querySelector('[data-fora]').onclick = async () => { s.assess.fora = []; await db.gravar('servicos', s); m.remove(); C.toast('O roteiro voltou a ter todos os pontos do prédio.'); };
}

// ---------- demandas ----------
const selo = p => `<i class="prio p${p || 0}" aria-label="${p ? `prioridade ${p}` : 'sem prioridade'}">${p || '?'}</i>`;
const cor = d => (d.st ? 'c' : d.etapa === 'obra' || d.etapa === 'conf' ? 'v' : '');
export const cartaoD = (d, h = G.hojeISO()) => { const at = A.abertaD(d) && d.ate && d.ate < h; return `<a class="dem" href="${lk(`d/${d.id}`)}">${selo(d.prio)}<span class="dem-c"><small>${esc([A.cod(d), A.origemTxt(d)].join(' · '))}${d.pub ? ' · <b class="lib">no relatório</b>' : ''}</small><b>${esc(d.titulo)}</b><span class="dem-l"><em class="et ${cor(d)}">${A.situacaoD(d)}</em>${d.etapa === 'conf' ? `<span>em ${G.dataBR(d.fim?.em || A.desdeD(d))}</span>` : d.st === 'adiada' ? `<span>${esc(A.resumir(d.motivo, 60))}</span>` : `<span class="quem ${at ? 'al' : ''}">${esc(A.comQuem(d, c, E))}${d.ate ? `, até ${dia(d.ate)}${at ? ` (${quando(G.entre(h, d.ate))})` : ''}` : ', sem data'}</span>`}</span></span></a>`; };
function abaDemandas(f0) {
  const l = A.demandasDe(D, s.id), NM = { abertas: 'Abertas', nos: `Com a ${nos()}`, cond: comCond(), obra: 'Em obra', acomp: 'Só acompanhar', adiadas: 'Adiadas', fim: 'Concluídas' }, GR = A.FILTROS.map(([k, f]) => [k, NM[k], l.filter(f)]).filter(g => g[2].length || g[0] === 'abertas'), K = `fmm-dem-${s.id}`;
  let f = GR.some(g => g[0] === f0) ? f0 : f0 ? 'abertas' : sessionStorage.getItem(K) || 'abertas', busca = ''; if (!GR.some(g => g[0] === f)) f = 'abertas';
  const L = A.laudoDoPredio(D, s, ed), falta = L ? A.itensDoLaudo(L, l).filter(x => !x.ja && !x.fim).length : 0;
  pagina(`<button class="btn prim grande" data-nova>+ Nova demanda</button>${L ? `<a class="btn sec" href="${lk('laudo')}">Trazer do laudo ${esc(rotuloNum(L))}${falta ? ` (${plural(falta, 'item', 'itens')})` : ''}</a>` : ''}
    ${l.length > 6 ? '<input class="txt-in" id="busca" type="search" placeholder="Título, número, local ou sistema" aria-label="Procurar demanda por título, número, local ou sistema">' : ''}
    ${l.length ? `<div class="chips filtros">${GR.map(([k, t, x]) => `<button class="chip ${f === k ? 'on' : ''}" data-gr="${k}">${esc(t)} <small>${x.length}</small></button>`).join('')}</div>` : ''}<div id="dems" class="dems"></div>`);
  const txt = d => R.simples([A.cod(d), d.titulo, d.local, d.desc, SISTEMAS[d.sis], A.origemTxt(d), d.quem].join(' '));
  const des = () => { sessionStorage.setItem(K, f); const ps = R.simples(busca).split(' ').filter(Boolean), g = GR.find(x => x[0] === f), v = (ps.length ? l : g[2]).filter(d => ps.every(p => txt(d).includes(p))), o = f === 'fim' && !ps.length ? [...v].sort((a, b) => (b.fim?.em || '').localeCompare(a.fim?.em || '')) : A.ordenarD(v);
    C.$('#dems').innerHTML = o.map(d => cartaoD(d)).join('') || `<p class="vazio">${!l.length ? 'Nenhuma demanda ainda. Registre o primeiro pedido, faça a visita do mês ou traga os itens do laudo.' : ps.length ? 'Nada encontrado.' : 'Nenhuma demanda aqui.'}</p>`; };
  des(); C.app.querySelectorAll('[data-gr]').forEach(b => { b.onclick = () => { f = b.dataset.gr; C.app.querySelectorAll('[data-gr]').forEach(x => x.classList.toggle('on', x === b)); des(); }; });
  if (C.$('#busca')) C.$('#busca').oninput = e => { busca = e.target.value; des(); };
  C.app.querySelector('[data-nova]').onclick = () => janelaDemanda({}, d => { location.hash = lk(`d/${d.id}`); });
}
const camposPrio = x => `${chips(x, 'pr', 'Prioridade', [1, 2, 3].map(p => [String(p), `${p} · ${A.PRIOS[p][0]}`]))}<p class="mini" data-px>${x.pr ? A.PRIOS[x.pr][1] : 'Define a ordem da lista e o prazo de resposta. Dá para escolher depois.'}</p>`;
// nova demanda. x0: o que já se sabe (origem, fotos, título). depois(d) roda com ela gravada
export function janelaDemanda(x0, depois, titulo = 'Nova demanda') {
  const x = { titulo: '', local: '', desc: '', og: x0.origem?.t || 'sind', pr: x0.prio ? String(x0.prio) : '', recebidaEm: G.hojeISO(), ate: '', ...x0 }, fixa = !!x0.origem, m = janela(C, titulo, '', async () => {
    if (!cheio(x.titulo)) { C.toast('Escreva o que foi pedido ou observado.'); m.querySelector('[data-f="titulo"]').focus(); return false; }
    const prio = Number(x.pr) || 0, d = A.demandaNova(s, { titulo: x.titulo.trim(), local: x.local.trim(), desc: x.desc.trim(), prio, sis: x.sis || '', recebidaEm: x.recebidaEm || G.hojeISO(), ate: x.ate || prazo(), fotos: x0.fotos || [], origem: x0.origem || { t: x.og || 'sind' }, ...(x0.falta ? { falta: x0.falta } : {}) }); d.hist[0].em = d.recebidaEm; await A.criarDemandas(s.id, [d]); depois(d); }, { t: 'Criar' });
  const f = m.querySelector('.form'), prazo = () => A.prazoResposta(s, Number(x.pr) || 0, x.recebidaEm || G.hojeISO());
  const des = () => { const og = x.og; f.innerHTML = `${campo(x, 'titulo', 'O que foi pedido ou observado', 'placeholder="ex.: infiltração no teto da garagem"')}${campo(x, 'local', 'Onde fica', 'placeholder="ex.: subsolo, perto do portão"')}${camposPrio(x)}${fixa ? '' : chips(x, 'og', 'De onde veio', A.ORIGENS_D.filter(o => !['laudo', 'visita'].includes(o[0])), true)}
      <div class="linha2">${campo(x, 'recebidaEm', 'Recebida em', '', 'date')}${campo(x, 'ate', 'Responder até', '', 'date')}</div><p class="mini" data-pz></p>${area(x, 'desc', 'Anotações da equipe (não saem no relatório)', 'placeholder="ex.: o que já foi tentado, medidas, suspeitas"')}`;
    ligarCampos(f, x, k => { if (['recebidaEm', 'ate'].includes(k)) pz(); }, k => { x.og ||= og; if (['pr', 'og'].includes(k)) des(); }); pz(); }, pz = () => { f.querySelector('[data-pz]').textContent = x.ate ? '' : `Sem data escolhida, fica ${G.dataBR(prazo())}.`; };
  des(); if (!cheio(x.titulo)) setTimeout(() => f.querySelector('[data-f="titulo"]')?.focus(), 80);
}

// ---------- uma demanda ----------
const CAD = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3"/></svg>';
function telaDemanda(id) {
  const d = A.demandasDe(D, s.id).find(x => x.id === id); if (!d) { location.hash = lk('demandas'); return; }
  abrirVivo('demandas', d); const h = G.hojeISO(), guarda = () => db.adiar('demandas', d), grava = () => db.gravar('demandas', d), conf = d.etapa === 'conf', u = (d.cli ||= {}), i = A.passoD(d.etapa), at = A.abertaD(d) && d.ate && d.ate < h, F = d.fim || {};
  const data = d.ate ? `<span class="${at ? 'al' : ''}">${d.st === 'adiada' ? 'Rever em' : 'Até'} ${G.dataBR(d.ate)}, ${quando(G.entre(h, d.ate))}</span>` : `<span>${d.st === 'adiada' ? 'Sem data para rever' : 'Sem data'}</span>`, bt = (a, t, p) => `<button type="button" class="btn ${p ? 'prim' : 'sec'}" data-ac="${a}">${t}</button>`;
  const caixa = conf ? `<section class="cq v"><h2>Conferida em ${G.dataBR(F.em || A.desdeD(d))}</h2>${cheio(F.res) ? `<p>${esc(F.res)}</p>` : ''}<p class="mini">${[cheio(F.nota) && `nota ${esc(F.nota)}`, cheio(F.art) && `ART ${esc(F.art)}`, F.garantia && `garantia até ${G.dataBR(F.garantia)}`].filter(Boolean).join(' · ') || 'Sem nota, ART ou garantia anotadas.'}</p><div class="prox-b">${bt('fim', 'Completar os dados')}${bt('reabrir', 'Reabrir')}</div></section>`
    : d.st === 'adiada' ? `<section class="cq c"><h2>Adiada</h2><p>${esc(d.motivo)}</p><p class="mini">${data}</p><div class="prox-b">${bt('retomar', 'Retomar', 1)}${bt('passar', 'Mudar')}</div></section>`
      : `<section class="cq"><h2>${d.st === 'acomp' ? 'Só acompanhar' : `Está ${esc(A.comQuem(d, c, E))}`}</h2>${cheio(d.falta) ? `<p>${esc(mai(d.falta.trim()))}</p>` : ''}<p class="mini">${data}</p><div class="prox-b">${bt('passar', 'Passar para…', 1)}${d.com === 'cond' ? bt('cobrar', 'Cobrar resposta') : ''}${bt('fim', 'Encerrar')}</div></section>`;
  const linhas = A.linhaDoTempo(d, c, E), cf = d.pub ? A.conferirD(d).filter(x => !/^texto trazido/.test(x[1])) : [];
  pagina(`<div class="dem-cab">${selo(d.prio)}<span class="mini t">${esc([A.cod(d), A.origemTxt(d), `recebida em ${G.dataBR(d.recebidaEm)}`].join(' · '))}</span>${C.btnI('etapasD')}</div><label class="fld tit"><span class="oc">Título</span>${umaLinha(d.titulo, 'data-f="titulo" aria-label="Título da demanda"')}</label>
    ${d.prio ? '' : `<section class="cx" id="dprio">${camposPrio({ pr: '' })}</section>`}
    <ol class="et-s" aria-label="Etapas da demanda">${A.ETAPAS_D.map(([k, t], j) => `<li class="${j < i || conf ? 'f' : j === i ? 'on' : ''}"><button type="button" data-et="${k}" ${j === i ? 'aria-current="step"' : ''}><i>${j < i || conf ? '✓' : j + 1}</i>${t}</button></li>`).join('')}</ol>
    ${caixa}
    <h2>Fotos <small>${d.fotos.length || ''}</small></h2>${d.fotos.length ? `<div class="fotos">${d.fotos.map((f, j) => `<figure><div class="foto-cx"><img data-foto="${f.id}" data-ver="${j}" alt="${esc(f.leg || `Foto ${j + 1}`)}"><button type="button" class="x" data-fx="${j}" aria-label="Excluir a foto ${j + 1}">×</button></div>${umaLinha(f.leg || '', `data-fl="${j}" aria-label="Legenda da foto ${j + 1}" placeholder="Legenda"`, 'leg')}${d.pub ? `<button type="button" class="fs ${f.so ? 'so' : ''}" data-fs="${j}" aria-pressed="${!f.so}">${f.so ? `${CAD} Só a ${esc(nos())}` : 'Vai no relatório'}</button>` : ''}</figure>`).join('')}</div>` : ''}${botoesFoto('d')}
    <h2>Andamento</h2><ul class="lin">${linhas.map(x => `<li class="${x.so ? 'int' : ''}"><time datetime="${x.em}">${dia(x.em)}${x.em.slice(0, 4) === h.slice(0, 4) ? '' : `<small>${x.em.slice(0, 4)}</small>`}</time>${x.auto ? `<span>${esc(x.t)}</span>` : `<button type="button" data-an="${x.id}">${esc(x.t)}</button>`}${x.so ? `<em>${CAD}só ${esc(nos())}</em>` : ''}</li>`).join('')}</ul><button type="button" class="btn sec" data-ac="nota">+ Andamento</button>
    <h2>O que o condomínio vê ${C.btnI('condVe')}</h2><div id="dcli" class="form"><div class="chaves">${chave(d, 'pub', 'Mostrar esta demanda ao condomínio', 'Ela entra no próximo relatório. Desligada, fica só com a equipe.')}</div>${d.pub ? `
      ${u.auto ? '<div class="aviso">Estes textos vieram do laudo. Troque os termos técnicos por palavras do dia a dia. <button type="button" class="btn link" data-ac="visto">Já conferi</button></div>' : ''}
      ${cf.length ? `<div class="aviso">${cf.map(x => `<div>${esc(mai(x[1]))}.</div>`).join('')}</div>` : ''}
      ${area(u, 'oque', 'O que é', 'placeholder="ex.: a água da chuva passa pela laje da garagem e pinga perto do portão"')}${area(u, 'porque', 'Por que fazer', 'placeholder="ex.: a umidade corrói o aço por dentro do concreto, e o conserto fica mais caro a cada ano"')}
      ${conf ? '' : `${area(u, 'prox', 'Próximo passo', 'placeholder="ex.: comparar três propostas e levar para a assembleia"')}${campo(u, 'gasto', 'Previsão de gasto (só no relatório do síndico e do conselho)', 'placeholder="ex.: de R$ 20 mil a R$ 30 mil"')}`}` : ''}
      <p class="mini">Também saem: título, local, prioridade, etapa, com quem está e até quando${d.pub ? ', as fotos marcadas e os andamentos sem cadeado' : ''}. Nunca saem as anotações da equipe${conf ? ' nem a nota fiscal' : ''}.</p></div>
    <details class="mais" ${sessionStorage.getItem('fmm-dem-dados') ? 'open' : ''} id="ddad"><summary>Dados da demanda <small>${esc([d.local, SISTEMAS[d.sis]].filter(cheio).join(' · ') || 'local, sistema, prioridade e anotações da equipe')}</small></summary><div class="form">
      ${campo(d, 'local', 'Onde fica')}${escolha(d, 'sis', 'Sistema do prédio', [['', 'Não definido'], ...Object.entries(SISTEMAS)])}${d.prio ? `<div id="dprio">${camposPrio({ pr: String(d.prio) })}</div>` : ''}
      <div class="linha2">${campo(d, 'recebidaEm', 'Recebida em', '', 'date')}${campo(d, 'lim', 'Limite para resolver', '', 'date')}</div>${d.origem?.t === 'laudo' ? `<p class="mini">O limite veio do prazo do laudo. ${D.vistorias.find(v => v.id === d.origem.vid)?.ncs?.some(y => y.id === d.origem.nc) ? `<a class="t" href="#/v/${d.origem.vid}/nc/${d.origem.nc}">Abrir a ficha ${esc(d.origem.ficha)}</a>` : 'O laudo não está mais neste aparelho.'}</p>` : ''}
      ${area(d, 'desc', 'Anotações da equipe (não saem no relatório)')}</div></details>
    <div class="acoes"><button type="button" class="btn perigo" data-ac="excluir">Excluir a demanda</button></div>`, A.cod(d), lk('demandas'));
  const app = C.app; ligarCampos(app.querySelector('.tit'), d, guarda, () => { if (!cheio(d.titulo)) { d.titulo = 'Demanda sem título'; guarda(); re(); } });
  ligarCampos(C.$('#ddad'), d, guarda); C.$('#ddad').ontoggle = e => { if (e.target.open) sessionStorage.setItem('fmm-dem-dados', '1'); else sessionStorage.removeItem('fmm-dem-dados'); };
  app.querySelectorAll('#dprio [data-fc="pr"]').forEach(b => { b.onclick = async () => { const novo = Number(b.dataset.v), livre = d.etapa === 'receb' && d.com === 'nos' && (!d.ate || d.ate === A.prazoResposta(s, d.prio, d.recebidaEm)); d.prio = novo; if (livre) d.ate = A.prazoResposta(s, novo, d.recebidaEm); await grava(); re(); }; });
  const cx = C.$('#dcli'); ligarCampos(cx, u, k => { if (k !== 'pub') { if (u.auto && ['oque', 'porque'].includes(k)) delete u.auto; guarda(); } });
  cx.querySelector('[data-f="pub"]').onchange = async e => { delete u.pub; d.pub = e.target.checked; await grava(); re(); };
  app.querySelectorAll('[data-ft]').forEach(el => { el.onchange = e => receber(e.target.files, 'demandas', d.id, (o, f) => { o.fotos.push(f); }, re); });
  app.querySelectorAll('[data-ver]').forEach(b => { b.onclick = () => abrirFoto(d.fotos[+b.dataset.ver]); });
  app.querySelectorAll('[data-fl]').forEach(t => { t.oninput = () => { d.fotos[+t.dataset.fl].leg = t.value; guarda(); }; });
  app.querySelectorAll('[data-fs]').forEach(b => { b.onclick = async () => { const f = d.fotos[+b.dataset.fs]; if (f.so) delete f.so; else f.so = true; await grava(); re(); }; });
  app.querySelectorAll('[data-fx]').forEach(b => { b.onclick = () => C.confirmar('Excluir esta foto?', 'Excluir', async () => { const [f] = d.fotos.splice(+b.dataset.fx, 1); await grava(); await db.excluirFoto(f.id); re(); }); });
  app.querySelectorAll('[data-et]').forEach(b => { b.onclick = () => { const k = b.dataset.et; if (k === 'conf') return janelaFim(d); if (k !== d.etapa || conf) janelaPassar(d, k); }; });
  app.querySelectorAll('[data-an]').forEach(b => { b.onclick = () => janelaNota(d, d.and.find(x => x.id === b.dataset.an)); });
  const AC = { passar: () => janelaPassar(d), fim: () => janelaFim(d), nota: () => janelaNota(d), cobrar: () => cobrar(d), visto: async () => { delete u.auto; await grava(); re(); },
    retomar: async () => { const g = A.SUGESTAO[d.etapa] || {}; A.passar(d, { com: g.com, falta: g.falta, ate: G.maisUteis(h, A.ajustes(s).resp) }); await grava(); C.toast(`De volta às abertas, ${A.comQuem(d, c, E)} até ${dia(d.ate)}.`); re(); },
    reabrir: () => janelaPassar(d, [...d.hist].reverse().find(x => x.etapa !== 'conf')?.etapa || 'analise'),
    excluir: () => { const saiu = A.ajustes(s).envios.some(e => e.marcas?.[d.id]); C.confirmar(`Excluir a ${A.cod(d)}${d.fotos.length ? ', com as fotos' : ''}?${saiu ? ' Ela já saiu em um relatório ao condomínio: se foi resolvida, prefira encerrar.' : ''} O número não volta a ser usado. Não dá para desfazer.`, 'Excluir', async () => { await A.apagarDemanda(d); C.toast(`${A.cod(d)} excluída.`); location.replace(lk('demandas')); }); } };
  app.querySelectorAll('[data-ac]').forEach(b => { b.onclick = () => AC[b.dataset.ac](); });
}
const ATALHOS = [['3 dias úteis', h => G.maisUteis(h, 3)], ['1 semana', h => G.maisDias(h, 7)], ['15 dias', h => G.maisDias(h, 15)], ['1 mês', h => G.maisMeses(h, 1)]];
// etapa, com quem fica, até quando e o que falta
function janelaPassar(d, etapa = '') {
  const h = G.hojeISO(), ini = d.etapa === 'conf' ? '' : d.st || d.etapa, x = { e: ini, com: d.com || 'nos', quem: d.quem || '', ate: d.ate || '', falta: d.falta || '', motivo: d.motivo || '' }, sug = k => { const g = A.SUGESTAO[k]; if (g) Object.assign(x, { com: g.com, falta: g.falta, quem: '' }); if (k !== ini) x.ate = ''; }; if (etapa && etapa !== ini) { x.e = etapa; sug(etapa); }
  const m = janela(C, `Passar a ${A.cod(d)}`, '', async () => {
    if (!x.e) x.e = d.etapa; if (x.e === 'adiada' && !cheio(x.motivo)) { C.toast('Escreva por que foi adiada: o motivo sai no relatório.', 3500); return false; }
    const base = d.etapa === 'conf' ? 'analise' : d.etapa, v = x.e === 'adiada' ? { etapa: base, st: 'adiada', motivo: x.motivo.trim(), com: x.com, ate: x.ate } : x.e === 'acomp' ? { etapa: base, st: 'acomp', com: 'nos', ate: x.ate, falta: x.falta.trim() } : { etapa: x.e, com: x.com || 'nos', quem: x.com === 'nos' ? '' : x.quem.trim(), ate: x.ate, falta: x.falta.trim() }, y = { st: '', motivo: '', quem: '', falta: '', ...v };
    if (Object.keys(y).every(k => (d[k] || '') === (y[k] || ''))) return; A.passar(d, v); await db.gravar('demandas', d);
    C.toast(d.st === 'adiada' ? 'Demanda adiada.' : `Agora está ${A.comQuem(d, c, E)}${d.ate ? `, até ${dia(d.ate)}` : ''}.${d.com === 'cond' && !d.pub ? ' Para sair no relatório, ligue "Mostrar esta demanda ao condomínio".' : ''}`, 5000); re(); }, { t: 'Guardar' });
  const f = m.querySelector('.form'), des = () => { const adi = x.e === 'adiada', ac = x.e === 'acomp', com = x.com;
    f.innerHTML = `${escolha(x, 'e', 'Etapa', [...A.ETAPAS_D.map(([k, t]) => [k, k === 'conf' ? 'Conferida (encerrar)' : t]), ['acomp', 'Só acompanhar'], ['adiada', 'Adiada']])}
      ${adi ? area(x, 'motivo', 'Por que foi adiada (sai no relatório)', 'placeholder="ex.: a assembleia decidiu esperar o orçamento do ano que vem"') : ac ? '<p class="mini">Sem obra por enquanto: a equipe confere nas visitas se mudou.</p>' : chips(x, 'com', 'Com quem fica', [['nos', nos()], ['cond', mai(doCond()[1])], ['emp', 'Empresa contratada']], true)}
      ${adi || ac || x.com === 'nos' ? '' : campo(x, 'quem', x.com === 'emp' ? 'Nome da empresa (opcional)' : 'Outra pessoa ou grupo (opcional)', x.com === 'emp' ? '' : 'placeholder="ex.: conselho, assembleia"')}
      ${adi ? '' : campo(x, 'falta', ac ? 'O que observar' : x.com === 'cond' ? 'O que falta (sai no relatório)' : 'O que falta (só a equipe vê)', ac ? 'placeholder="ex.: medir a abertura da trinca"' : 'placeholder="ex.: escolher a empresa"')}
      ${campo(x, 'ate', adi || ac ? 'Rever em' : 'Até quando', '', 'date')}<div class="chips">${ATALHOS.map(([t], j) => `<button type="button" class="chip" data-at="${j}">${t}</button>`).join('')}</div>${x.ate ? '' : '<p class="mini">Sem data, a demanda não aparece no que fazer nem na agenda.</p>'}`;
    ligarCampos(f, x, () => {}, k => { if (k === 'e') { if (x.e === 'conf') { m.remove(); return janelaFim(d); } sug(x.e); } if (k === 'com') { x.com ||= com; const g = Object.values(A.SUGESTAO).some(y => y.falta === x.falta); if (g) x.falta = ''; } if (['e', 'com', 'ate'].includes(k)) des(); });
    f.querySelectorAll('[data-at]').forEach(b => { b.onclick = () => { x.ate = ATALHOS[+b.dataset.at][1](h); des(); }; }); }; des();
}
function janelaFim(d) {
  const F = d.fim || {}, x = { em: F.em || G.hojeISO(), res: F.res || '', nota: F.nota || '', art: F.art || '', garantia: F.garantia || '' }, m = janela(C, d.etapa === 'conf' ? 'Dados do encerramento' : `Encerrar a ${A.cod(d)}`, `${campo(x, 'em', 'Conferida em', '', 'date')}${area(x, 'res', 'O que foi feito ou respondido', 'placeholder="ex.: laje impermeabilizada e testada com água por 72 horas"')}<div class="linha2">${campo(x, 'garantia', 'Garantia até', '', 'date')}${campo(x, 'art', 'ART da obra', 'autocomplete="off"')}</div>${campo(x, 'nota', 'Nota fiscal (só a equipe vê)', 'autocomplete="off"')}<p class="mini">O app avisa 30 dias antes de a garantia terminar, a tempo de conferir o serviço.</p>`, async () => {
    if (!x.em) { C.toast('Escolha a data.'); return false; } const ja = d.etapa === 'conf'; d.fim = { em: x.em, res: x.res.trim(), nota: x.nota.trim(), art: x.art.trim(), garantia: x.garantia }; if (!ja) A.passar(d, { etapa: 'conf' }, x.em); await db.gravar('demandas', d); C.toast(ja ? 'Dados guardados.' : `${A.cod(d)} concluída.`); re(); }, { t: d.etapa === 'conf' ? 'Guardar' : 'Encerrar' }); ligarCampos(m, x, () => {});
}
export function janelaNota(d, n = null) {
  const x = { t: n?.t || '', em: n?.em || G.hojeISO(), v: n ? (n.so ? 'so' : 'pub') : 'so' }, m = janela(C, n ? 'Andamento' : 'Novo andamento', '', async () => {
    if (!cheio(x.t)) { C.toast('Escreva o que aconteceu.'); return false; } const o = { id: n?.id || db.uid(), em: x.em || G.hojeISO(), q: n?.q || Date.now(), t: x.t.trim(), ...(x.v === 'pub' ? {} : { so: true }) }; d.and ||= []; if (n) d.and[d.and.indexOf(n)] = o; else d.and.push(o); await db.gravar('demandas', d); re(); }, n ? { outro: { t: 'Excluir', f: async () => { d.and.splice(d.and.indexOf(n), 1); await db.gravar('demandas', d); re(); } } } : {});
  const f = m.querySelector('.form'), des = () => { const v = x.v; f.innerHTML = `${area(x, 't', 'O que aconteceu', 'placeholder="ex.: pedidas três propostas de impermeabilização"')}${campo(x, 'em', 'Data', '', 'date')}${chips(x, 'v', 'Quem vê', [['so', `Só a ${nos()}`], ['pub', `${nos()} e condomínio`]], true)}<p class="mini">${x.v === 'pub' ? `Sai no relatório${d.pub ? '' : ' quando a demanda for mostrada ao condomínio'}. Não cite nome, telefone nem número de unidade de morador.` : 'Fica com um cadeado e nunca sai no relatório.'}</p>`; ligarCampos(f, x, () => {}, k => { if (k === 'v') { x.v ||= v; des(); } }); }; des(); if (!n) setTimeout(() => f.querySelector('textarea')?.focus(), 80);
}
// mensagem pronta, para copiar ou abrir no WhatsApp e no e-mail
export function janelaMensagem({ titulo, antes = '', texto, tel, email, assunto, botoes }) {
  const m = C.modal(`<h2>${esc(titulo)}</h2>${antes}<label class="fld"><span>Mensagem</span><textarea id="pmsg" rows="7">${esc(texto)}</textarea></label><div class="linha3 bts"><button class="btn sec" data-env="copia">Copiar</button><button class="btn sec" data-env="zap" ${R.linkZap(tel) ? '' : 'disabled'}>WhatsApp</button><button class="btn sec" data-env="mail" ${cheio(email) ? '' : 'disabled'}>E-mail</button></div>${R.linkZap(tel) || cheio(email) ? '' : `<p class="mini">Falta o telefone ou o e-mail de quem responde pelo condomínio, na ficha do cliente.</p>`}`, botoes);
  m.onclick = null; const t = m.querySelector('#pmsg');
  m.querySelectorAll('[data-env]').forEach(b => { b.onclick = async () => { const x = t.value; if (b.dataset.env === 'copia') { try { await navigator.clipboard.writeText(x); } catch { t.select(); document.execCommand('copy'); } C.toast('Mensagem copiada.'); } else window.open(b.dataset.env === 'zap' ? R.linkZap(tel, x) : `mailto:${encodeURIComponent(email.trim())}?subject=${encodeURIComponent(assunto)}&body=${encodeURIComponent(x)}`, b.dataset.env === 'zap' ? '_blank' : '_self'); }; }); return m;
}
const contato = (nome = '') => { const r = (cheio(nome) && (c.contatos || []).find(k => R.simples(k.nome) === R.simples(nome))) || R.responsavel(c); return { nome: r?.nome || '', tel: [r?.telefone, c.telefone].find(cheio) || '', email: [r?.email, c.email].find(cheio) || '' }; };
function cobrar(d) {
  const k = contato(d.quem), q = cheio(k.nome) ? `, ${k.nome.trim().split(' ')[0]}` : '';
  janelaMensagem({ titulo: 'Cobrar resposta', texto: `Olá${q}! Sobre a demanda ${A.cod(d)}, "${d.titulo.trim().replace(/\.+$/, '')}", ${cheio(d.falta) ? `falta ${d.falta.trim().replace(/\.+$/, '')}` : 'ainda esperamos uma resposta'}${d.ate ? `${d.ate < G.hojeISO() ? '. A data combinada era' : ', até'} ${G.dataBR(d.ate)}` : ''}.\n\nPodemos ajudar em alguma dúvida?\n\n${E.nome}`, tel: k.tel, email: k.email, assunto: `${A.cod(d)}: ${d.titulo}`,
    botoes: [{ t: 'Fechar', f: () => {} }, { t: 'Anotar a cobrança', prim: true, f: async () => { (d.and ||= []).push({ id: db.uid(), em: G.hojeISO(), q: Date.now(), t: `Resposta cobrada ${A.deQuem(d, c, E)}.`, so: true }); await db.gravar('demandas', d); C.toast('Cobrança anotada no andamento, só para a equipe.'); re(); } }] });
}

// ---------- trazer do laudo de inspeção ----------
function telaLaudo() {
  const L = A.laudoDoPredio(D, s, ed); if (!L) { location.hash = lk('demandas'); return; } const l = A.itensDoLaudo(L, A.demandasDe(D, s.id)), livre = l.filter(x => !x.ja && !x.fim), ja = l.filter(x => x.ja && !x.fim), ok = l.filter(x => x.fim && x.ja && x.ja.etapa !== 'conf'), x = { ate: G.maisUteis(G.hojeISO(), A.ajustes(s).resp) }, m = new Set(livre.filter(y => y.p === 1).map(y => y.n.id));
  const linha = y => `<label class="dl esc"><input type="checkbox" data-im="${y.n.id}" ${m.has(y.n.id) ? 'checked' : ''}><span><b>${esc(y.n.titulo || 'Item sem título')}</b><small>${esc([y.num, y.sis, y.lim && `prazo do laudo: ${G.dataBR(y.lim)}`].filter(cheio).join(' · '))}</small></span></label>`;
  pagina(`<p>Laudo <b>${esc(rotuloNum(L))} ${esc(L.revisao || '')}</b>, emitido em ${G.dataBR(G.diaDe(L.emitidoEm))}. Marque o que vira demanda: vão junto o título, o local, a prioridade, o prazo e até 4 fotos.</p>${L.arq ? '<div class="aviso">As fotos deste laudo foram arquivadas. As demandas nascem sem elas.</div>' : ''}
    ${[1, 2, 3, 0].map(p => { const g = livre.filter(y => (y.p || 0) === p); return g.length ? `<div class="gr-l"><h2>${selo(p)} ${p ? A.PRIOS[p][0] : 'Sem prioridade no laudo'}</h2><button type="button" class="btn link" data-tds="${p}">${g.every(y => m.has(y.n.id)) ? 'Desmarcar' : 'Marcar'} todos</button></div><div class="cxl">${g.map(linha).join('')}</div>` : ''; }).join('') || '<p class="vazio">Tudo o que está em aberto neste laudo já é demanda.</p>'}
    ${livre.length ? `<div id="limp" class="form">${campo(x, 'ate', 'Analisar até', '', 'date')}</div><button class="btn prim grande" id="traz"></button><p class="mini">Nada disso aparece para o condomínio antes de você liberar cada uma.</p>` : ''}
    ${ok.length ? `<h2>Resolvidos no laudo mais novo <small>${ok.length}</small></h2><p class="mini">A última vistoria deu estes itens como resolvidos, mas a demanda continua aberta.</p><div class="cxl">${ok.map(y => `<div class="dl"><span><b>${esc(y.ja.titulo)}</b><small>${A.cod(y.ja)}</small></span><button type="button" class="btn sec mini-btn" data-enc="${y.ja.id}">Encerrar</button></div>`).join('')}</div>` : ''}
    ${ja.length ? `<details class="mais"><summary>Já trazidos <small>${ja.length}</small></summary><div class="cxl">${ja.map(y => `<a class="dl" href="${lk(`d/${y.ja.id}`)}"><span><b>${esc(y.n.titulo)}</b><small>${esc(y.num)}</small></span><em class="c">${A.cod(y.ja)}</em></a>`).join('')}</div></details>` : ''}`, 'Trazer do laudo', lk('demandas'));
  const bt = C.$('#traz'), rot = () => { if (bt) { bt.textContent = m.size ? `Criar ${plural(m.size, 'demanda', 'demandas')}` : 'Marque ao menos um item'; bt.disabled = !m.size; } }; rot(); ligarCampos(C.$('#limp'), x, () => {});
  C.app.querySelectorAll('[data-im]').forEach(i => { i.onchange = () => { if (i.checked) m.add(i.dataset.im); else m.delete(i.dataset.im); rot(); }; });
  C.app.querySelectorAll('[data-tds]').forEach(b => { b.onclick = () => { const g = livre.filter(y => String(y.p || 0) === b.dataset.tds), todos = g.every(y => m.has(y.n.id)); for (const y of g) { if (todos) m.delete(y.n.id); else m.add(y.n.id); C.app.querySelector(`[data-im="${y.n.id}"]`).checked = !todos; } b.textContent = todos ? 'Marcar todos' : 'Desmarcar todos'; rot(); }; });
  C.app.querySelectorAll('[data-enc]').forEach(b => { b.onclick = () => janelaFim(A.demandasDe(D, s.id).find(d => d.id === b.dataset.enc)); });
  if (bt) bt.onclick = async () => { bt.disabled = true; const av = andamento('Criando as demandas…'), l2 = livre.filter(y => m.has(y.n.id)), ds = []; let sem = 0; try { for (const y of l2) { const r = await A.demandaDoItem(s, L, y, x.ate); ds.push(r.d); sem += r.sem; } await A.criarDemandas(s.id, ds); }
    catch (e) { await A.soltarFotos(ds.flatMap(d => d.fotos)); rot(); throw e; } finally { av.fim(); }
    C.toast(`${plural(ds.length, 'demanda criada', 'demandas criadas')}.${sem ? ` ${plural(sem, 'foto não estava', 'fotos não estavam')} neste aparelho.` : ''}`, 4500); if (location.hash === lk('laudo')) location.replace(lk('demandas/abertas')); };
}

// ---------- documentos ----------
const docCom = k => A.demandasDe(D, s.id).find(d => d.origem?.t === 'doc' && d.origem.k === k && d.origem.ed === ed.id && A.abertaD(d));
function abaDocs() {
  const h = G.hojeISO(), l = A.docsDoPredio(ed, h), g = [['Vencidos', d => d.dias !== null && d.dias < 0, 'r'], ['Vencem em 30 dias', d => d.dias !== null && d.dias >= 0 && d.dias <= 30, 'a'], ['Em dia', d => d.dias !== null && d.dias > 30, ''], ['Pedidos, ainda não recebidos', d => d.s === 'p', 'c']], sem = l.filter(d => !d.s).length;
  const linha = (d, cl) => { const j = docCom(d.k); return `<div class="dl"><span>${esc(d.t)}<small>${d.val ? `${d.dias < 0 ? 'venceu' : 'vence'} em ${G.dataBR(d.val)}` : d.ped ? `pedido em ${G.dataBR(d.ped)}` : 'pedido'}</small></span>${j ? `<a class="btn sec mini-btn" href="${lk(`d/${j.id}`)}">${A.cod(j)}</a>` : cl && cl !== 'c' ? `<button type="button" class="btn sec mini-btn" data-dd="${d.k}">+ Demanda</button>` : `<em class="${cl}">${d.val ? quando(d.dias) : 'falta'}</em>`}</div>`; };
  pagina(`${g.map(([t, f, cl]) => { const x = l.filter(f); return x.length ? `<h2 class="${cl === 'r' ? 'al' : ''}">${t} <small>${x.length}</small></h2><div class="cxl">${x.map(d => linha(d, cl)).join('')}</div>` : ''; }).join('') || '<p class="vazio">Nenhum documento com data ainda. Preencha a ficha de documentos do prédio: o app avisa antes de vencer.</p>'}
    <a class="btn prim grande" href="#/c/${c.id}/docs/${ed.id}/${s.id}">Abrir a ficha de documentos</a><p class="mini">${sem ? `${plural(sem, 'documento sem resposta', 'documentos sem resposta')} de ${l.length}. ` : ''}Na ficha dá para anexar os arquivos, mudar as datas e pedir o que falta por mensagem.</p>`);
  C.app.querySelectorAll('[data-dd]').forEach(b => { b.onclick = () => { const d = l.find(x => x.k === b.dataset.dd); janelaDemanda({ titulo: `Renovar: ${d.t}`, prio: d.dias < 0 ? 1 : 2, origem: { t: 'doc', k: d.k, ed: ed.id }, falta: 'providenciar a renovação', ate: d.dias > 5 ? G.maisDias(d.val, -5) : '' }, n => { location.hash = lk(`d/${n.id}`); }, 'Demanda para o documento'); }; });
}

// ---------- relatórios ----------
const LEIT = { sind: 'síndico e conselho', mor: 'moradores' };
function abaRelatorios() {
  const l = [...A.ajustes(s).envios].reverse(), nov = A.novidades(D, s).length;
  pagina(`<a class="btn prim grande" href="${lk('enviar')}">Conferir e enviar</a><p class="mini">${l.length ? (nov ? `${plural(nov, 'novidade', 'novidades')} desde o último relatório.` : 'Nada mudou desde o último relatório.') : 'O relatório sai em PDF, com a situação do dia em que foi gerado e só com o que você liberou.'}</p>
    ${l.length ? `<h2>Enviados <small>${l.length}</small></h2><div class="cxl">${l.map(e => `<div class="dl"><button type="button" class="dl-t" data-rv="${e.id}"><b>${esc(mai(e.mes || ''))}</b><small>${esc([`enviado em ${G.dataBR(G.diaDe(e.em))}`, LEIT[e.para], plural(e.n, 'demanda', 'demandas')].join(' · '))}</small></button><button type="button" class="btn sec mini-btn" data-re="${e.id}">Enviar de novo</button><button type="button" class="rem" data-rx="${e.id}" aria-label="Excluir o relatório de ${esc(e.mes || '')}">🗑</button></div>`).join('')}</div>` : ''}`);
  const abre = async (id, f) => { const e = l.find(x => x.id === id), b = await db.lerFoto(id); if (!b) return C.toast('Este PDF não está neste aparelho. Ele volta com a cópia de segurança.', 4500); f(b, e); };
  C.app.querySelectorAll('[data-rv]').forEach(b => { b.onclick = () => abre(b.dataset.rv, (x, e) => telaArquivo(C, x, e.nome, 'application/pdf')); });
  C.app.querySelectorAll('[data-re]').forEach(b => { b.onclick = () => abre(b.dataset.re, (x, e) => { const pode = !!navigator.canShare?.({ files: [new File([x], e.nome, { type: 'application/pdf' })] }); C.entregar(x, e.nome, pode); }); });
  C.app.querySelectorAll('[data-rx]').forEach(b => { b.onclick = () => { const e = l.find(x => x.id === b.dataset.rx); C.confirmar(`Excluir o relatório de ${e.mes}, enviado em ${G.dataBR(G.diaDe(e.em))}? Ele sai deste aparelho; quem já recebeu continua com o arquivo.${A.ultimoEnvio(s, e.para)?.id !== e.id ? '' : l.some(y => y.para === e.para && y.id !== e.id) ? ' O próximo passa a mostrar o que mudou desde o relatório anterior a este.' : ' O próximo volta a ser o primeiro para este leitor, com tudo por extenso.'}`, 'Excluir', async () => { s.assess.envios = s.assess.envios.filter(y => y.id !== e.id); await db.gravar('servicos', s); await db.excluirFoto(e.id); re(); }); }; });
}
let paraQuem = 'sind';
function telaEnviar() {
  const a = (s.assess ||= {}), x = { para: paraQuem }, h = G.hojeISO(), l = A.demandasDe(D, s.id), sim = A.ordenarD(l.filter(d => d.pub)), nao = A.ordenarD(l.filter(d => !d.pub)), nao1 = nao.filter(d => A.abertaD(d) && d.prio === 1), rel = A.paraCondominio(D, s, { para: x.para }), fora = new Set(A.ajustes(s).sem), env = A.ultimoEnvio(s, x.para), nv = new Map([...rel.abertas, ...rel.adiadas, ...rel.fim].map(d => [d.cod, d.nova])), cfs = sim.map(d => [d, A.conferirD(d)]), nCf = cfs.filter(y => y[1].length).length, iguais = env ? [...rel.abertas, ...rel.fim].filter(A.resumida).length : 0, ligadas = () => `${A.PARTES_R.filter(p => !fora.has(p[0])).length} de ${A.PARTES_R.length} ligadas`, P = { p: '' };
  const linha = (d, cf = []) => `<div class="dl ev"><a href="${lk(`d/${d.id}`)}">${selo(d.prio)}<span><b>${esc(d.titulo)}</b><small>${esc([A.cod(d), A.agoraD(d), d.pub && env && { nova: 'nova', mudou: 'mudou desde o último' }[nv.get(A.cod(d))]].filter(Boolean).join(' · '))}</small>${cf.map(y => `<small class="cf">${esc(mai(y[1]))}</small>`).join('')}</span></a><label class="chave so"><input type="checkbox" role="switch" data-pub="${d.id}" ${d.pub ? 'checked' : ''} aria-label="Mostrar ${A.cod(d)} ao condomínio"><i></i></label></div>`;
  pagina(`<div id="epara" class="form">${chips(x, 'para', 'Quem vai ler', [['sind', 'Síndico e conselho'], ['mor', 'Moradores']], true)}<p class="mini">${x.para === 'sind' ? 'Com a previsão de gasto de cada demanda.' : 'Sem nenhum valor. Quem repassa aos moradores é o condomínio.'} ${env ? `O último para este leitor saiu em ${G.dataBR(G.diaDe(env.em))}.` : 'É o primeiro para este leitor.'}</p></div>
    <div id="etxt" class="form">${area(a, 'texto', 'Recado do mês (opcional)', 'placeholder="ex.: neste mês a prioridade foi a cobertura. A obra da garagem começa em janeiro."')}${cheio(a.texto) && a.textoMes && a.textoMes !== h.slice(0, 7) ? `<div class="aviso">Este recado é de ${G.nomeMes(a.textoMes)}. Atualize ou apague antes de enviar.</div>` : ''}</div>
    ${nao1.length ? `<div class="aviso">${plural(nao1.length, 'demanda de prioridade 1 não está liberada', 'demandas de prioridade 1 não estão liberadas')}: ${esc(listaTxt(nao1.map(A.cod)))}. Risco para as pessoas precisa ser informado ao condomínio.</div>` : ''}
    <h2>Vão no relatório <small>${sim.length || ''}</small></h2>${sim.length ? `${nCf ? `<p class="mini">${plural(nCf, 'demanda pede', 'demandas pedem')} uma conferência antes de enviar.</p>` : ''}<div class="cxl">${cfs.map(y => linha(...y)).join('')}</div>` : '<p class="vazio">Nenhuma demanda liberada. Ligue a chave das que o condomínio deve ver.</p>'}
    ${nao.length ? `<h2>Ficam só com a ${esc(nos())} <small>${nao.length}</small></h2><div class="cxl">${nao.map(d => linha(d)).join('')}</div>` : ''}
    <details class="mais"><summary>Partes do relatório <small id="nparte">${ligadas()}</small></summary><div class="chaves" id="epart">${A.PARTES_R.map(([k, t]) => chave({ [k]: !fora.has(k) }, k, t, { visitas: rel.visitas.length ? `${plural(rel.visitas.length, 'visita', 'visitas')}, com o resumo` : 'nenhuma visita concluída ainda', fim: plural(rel.nFim, 'concluída', 'concluídas'), venc: 'documentos com data e os que faltam enviar', laudos: 'lista do que já foi emitido para o prédio', curto: env ? (iguais ? `${plural(iguais, 'demanda igual à do último relatório sai', 'demandas iguais às do último relatório saem')} em uma tabela, sem fotos. As de prioridade 1 em aberto saem sempre por extenso` : 'nada a resumir: o que há para mostrar mudou ou é de prioridade 1') : 'vale a partir do segundo relatório para este leitor' }[k])).join('')}</div></details>
    <div class="acoes"><button class="btn prim grande" data-pdf="enviar">Gerar e enviar</button><button class="btn sec" data-pdf="ver">Ver antes o PDF</button></div>`, 'Conferir e enviar', lk('relatorios'));
  ligarCampos(C.$('#epara'), x, () => {}, () => { paraQuem = x.para ||= paraQuem; re(); });   // tocar na opção já marcada não a desmarca
  ligarCampos(C.$('#etxt'), a, () => { a.textoMes = h.slice(0, 7); db.adiar('servicos', s); });
  C.app.querySelectorAll('[data-pub]').forEach(i => { i.onchange = async () => { const d = l.find(y => y.id === i.dataset.pub); d.pub = i.checked; await db.gravar('demandas', d); re(); }; });
  C.app.querySelectorAll('#epart [data-f]').forEach(i => { i.onchange = async () => { const k = i.dataset.f; if (i.checked) fora.delete(k); else fora.add(k); a.sem = [...fora]; C.$('#nparte').textContent = ligadas(); await db.gravar('servicos', s); }; });
  C.app.querySelectorAll('[data-pdf]').forEach(b => { b.onclick = async () => {
    const t = b.textContent; if (P.p) return; P.p = 1; b.disabled = true; b.textContent = 'Montando o relatório…';
    try { await db.gravarAdiados(); const r = A.paraCondominio(D, s, { para: x.para }), { gerarRelatorio } = await import('./pdfassessoria.js'), blob = await gerarRelatorio(r, E), nome = `Relatório da assessoria - ${r.predio.nome} - ${r.mes}${x.para === 'mor' ? ' - moradores' : ''}.pdf`.replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' '); if (!b.isConnected) return; if (b.dataset.pdf === 'ver') telaArquivo(C, blob, nome); else enviar(r, blob, nome); }
    catch (e) { console.error(e); C.toast(`Não foi possível montar o relatório: ${e.message}`, 5000); } finally { P.p = ''; if (b.isConnected) { b.disabled = false; b.textContent = t; } } }; });
}
function enviar(r, blob, nome) {
  const k = contato(), pode = !!navigator.canShare?.({ files: [new File([blob], nome, { type: 'application/pdf' })] });
  const m = janelaMensagem({ titulo: 'Enviar o relatório', antes: `<p class="mini">1. Compartilhe ou salve o PDF. 2. Envie a mensagem, se quiser. 3. Registre o envio: o app guarda uma cópia e passa a mostrar o que mudou desde ela.</p><div class="linha2 bts"><button class="btn sec" data-ve>Ver o PDF</button><button class="btn prim" data-cp>${pode ? 'Compartilhar' : 'Salvar'}</button></div>`, texto: A.mensagemRel(r, k.nome, E), tel: k.tel, email: k.email, assunto: `Relatório da assessoria: ${r.predio.nome}`,
    botoes: [{ t: 'Fechar', f: () => {} }, { t: 'Registrar o envio', prim: true, f: async () => {
      const id = db.uid(); await db.salvarFoto(id, blob); A.registrarEnvio(D, s, r, { id, nome, tam: blob.size }); await db.gravar('servicos', s); C.toast('Envio registrado. O PDF ficou guardado em Relatórios.'); location.hash = lk('relatorios'); } }] });
  m.querySelector('[data-cp]').onclick = () => C.entregar(blob, nome, pode); m.querySelector('[data-ve]').onclick = () => telaArquivo(C, blob, nome);
}
