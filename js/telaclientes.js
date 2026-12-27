// Telas de Clientes: lista e ficha (dados, imóveis, documentos, laudos, contatos). As regras estão em clientes.js.
import { LS } from './espaco.js';
import * as db from './db.js';
import * as cfg from './config.js';
import * as R from './clientes.js';
import { OPCOES_LAUDO, CONDICOES, condDe } from './roteiro.js';
import { GRUPOS_DOC, USOS_ED, EXPOSICAO, TIPOLOGIAS, idadeEd, prazoDaLei, textoMeses } from './roteiro-inspecao.js';
import { plural } from './analise.js';
import { rotuloNum, palavra, Palavra } from './laudo.js';
import { campo, area, chips, umaLinha, ligarCampos, telaArquivo } from './campos.js';
import { naTela, nesta, guardarFoto, andamento, naoGravou } from './guarda.js';
import { linhaDoc, noLugar, pedirDocs } from './pedirdocs.js';
import * as G from './gestao.js';
import * as TG from './telagestao.js';
import { emAberto } from './cobrar.js';
import { ativo as assessAtiva } from './assessoria.js';
import { linkTudo } from './menu.js';
import { prazos, levarNotificacao } from './intimacao.js';
import { janelaReuniao, novaReuniao } from './telareuniao.js';
import { ico as icone } from './icones.js';
import { pode, podeTipo, veValores, veTudo, online } from './acesso.js';
import { foraDaqui, cartaoFora } from './laudofora.js';

const { cheio } = R, hojeISO = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
let C = null, c = null, vs = [], vf = [], servs = [], lancs = [];   // o que o app empresta às telas, o cliente aberto, os trabalhos (vf: os que estão em outro aparelho da equipe), os serviços e os recebimentos dele
const esc = s => C.esc(s), guardar = () => db.adiar('clientes', c);
const ICO = { tel: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1.5 1.5 0 0 1-1.6 1.5C10.600 20 4 13.400 3.500 5.600A1.500 1.500 0 0 1 5 4z', zap: 'M4 20l1.300-4A8 8 0 1 1 8.500 19zM9 9.500c.3 2.700 2.600 5 5.500 5.500', mail: 'M3 6h18v12H3zM3 7l9 6 9-6', mapa: 'M12 21s7-6.200 7-11.500A7 7 0 0 0 5 9.500C5 14.800 12 21 12 21zM12 12a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z' };
const ico = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICO[k]}"/></svg>`;
const rapidos = (x, mapa, mais = '') => { const l = [cheio(x.telefone) && [`tel:${x.telefone.replace(/\D/g, '')}`, 'tel', 'Ligar'], R.linkZap(x.telefone) && [R.linkZap(x.telefone), 'zap', 'WhatsApp'], cheio(x.email) && [`mailto:${encodeURIComponent(x.email.trim())}`, 'mail', 'E-mail'], mapa && R.linkMapa(mapa) && [R.linkMapa(mapa), 'mapa', 'Mapa']].filter(Boolean); return l.length || mais ? `<div class="rapidos">${l.map(([h, i, t]) => `<a href="${esc(h)}" ${/^http/.test(h) ? 'target="_blank" rel="noopener"' : ''}>${ico(i)}${t}</a>`).join('')}${mais}</div>` : ''; };
const PREFIXO = /^((condom[ií]nio|edif[ií]cio|residencial|ed\.?)\s+)+/i;
const iniciais = s => (String(s || '?').replace(PREFIXO, '').match(/\p{L}+/gu) || ['?']).filter((x, i, l) => i === 0 || i === l.length - 1).map(x => x[0].toUpperCase()).join('');
const fotoDe = x => x.fotoId || x.edifs?.find(e => e.fotoId)?.fotoId || '';
const avatar = (x, g = '') => `<span class="av ${g}">${fotoDe(x) ? `${imgDe(fotoDe(x), iniciais(R.nomeCli(x)))}` : esc(iniciais(R.nomeCli(x)))}</span>`;
const imgDe = (id, ini) => `<img data-foto="${id}" data-ini="${esc(ini)}" alt="">`;   // a foto pode estar só no aparelho em que foi tirada: aí ficam as iniciais
const fotos = () => C.app.querySelectorAll('[data-foto]').forEach(i => C.urlFoto(i.dataset.foto).then(u => { if (u) i.src = u; else if (i.dataset.ini) i.replaceWith(i.dataset.ini); }));
const textoAviso = a => (a.tipo === 'loc' ? `${a.t}: ${C.dataBR(a.data)}${a.dias < 0 ? ' (passou da data)' : ''}` : a.tipo === 'insp' ? `Próxima inspeção predial: ${a.data.slice(5, 7)}/${a.data.slice(0, 4)}${a.dias < 0 ? ' (passou da data)' : ''}` : `${a.t}: ${a.dias < 0 ? `vencido há ${plural(-a.dias, 'dia', 'dias')}` : a.dias ? `vence em ${plural(a.dias, 'dia', 'dias')}` : 'vence hoje'}`);
const sai = '<em class="sai">sai no laudo</em>';

// ---------- formulários: cada campo grava na hora ----------

const doc = (o, rot, buscar) => `<div class="com-bt"><label class="fld"><span>${rot}</span><input data-f="doc" data-mask="doc" value="${esc(o.doc || '')}" inputmode="numeric"><small class="dica-doc mini"></small></label>${buscar ? '<button type="button" class="btn sec" data-cnpj>Buscar pelo CNPJ</button>' : ''}</div>${buscar ? '<p class="mini">A busca envia só o número a um serviço público e traz nome, endereço e telefone da Receita Federal.</p>' : ''}`;
const cep = o => `<div class="com-bt"><label class="fld"><span>CEP</span><input data-f="cep" data-mask="cep" value="${esc(o.cep || '')}" inputmode="numeric" placeholder="00000-000"></label><button type="button" class="btn sec" data-cep>Buscar endereço</button></div>`;
const tel = o => `<label class="fld"><span>Telefone</span><input type="tel" data-f="telefone" data-mask="tel" value="${esc(o.telefone || '')}" inputmode="tel" placeholder="(13) 90000-0000"></label>`;
function ligar(cx, o, refazer) {
  if (!cx) return;
  ligarCampos(cx, o, guardar); cx.querySelectorAll('[data-fc]').forEach(b => { const f = b.onclick; b.onclick = () => { f(); refazer(); }; });
  const consulta = (sel, nome, f) => { const b = cx.querySelector(sel); if (b) b.onclick = async () => { const t = b.textContent; b.disabled = true; b.textContent = 'Buscando…'; try { if (!navigator.onLine) throw new Error('sem internet agora'); await f(); guardar(); refazer(); } catch (e) { C.toast(`${nome}: ${e.name === 'AbortError' ? 'o serviço demorou a responder' : e.message === 'Failed to fetch' ? 'sem resposta do serviço' : e.message}. Preencha à mão.`, 4500); if (b.isConnected) { b.disabled = false; b.textContent = t; } } }; };
  consulta('[data-cep]', 'CEP', async () => { C.toast(await R.preencherCep(o) ? 'Endereço preenchido.' : 'Endereço preenchido. Falta o número.'); });
  consulta('[data-cnpj]', 'CNPJ', async () => {
    const r = await R.buscarCnpj(o.doc), alvo = o.perfil === 'cond' ? (o.edifs[0] ||= R.edNova({ tipo: 'edificio' })) : o;
    if (!cheio(o.nome)) o.nome = r.nome; for (const k of ['endereco', 'cidade', 'cep']) if (!cheio(alvo[k])) alvo[k] = r[k]; if (alvo !== o && !cheio(alvo.nome)) alvo.nome = o.nome;
    if (!cheio(o.telefone)) o.telefone = C.mascaraTel(r.telefone); if (!cheio(o.email)) o.email = r.email;
    C.toast(/ativa/i.test(r.situacao) ? 'Dados do CNPJ preenchidos. Confira.' : `Atenção: situação do CNPJ na Receita: ${r.situacao.toLowerCase() || 'não informada'}.`, 4500);
  });
  C.mascarar(cx);
}

// ---------- lista ----------
export async function telaClientes(ctx) {
  const vale = nesta(), [lista, brutos] = await Promise.all([db.listar('clientes'), db.listarVistorias()]); if (!vale()) return;
  C = ctx; c = null; const { app, $, topo } = C, trabs = brutos.map(C.normalizar), hoje = hojeISO();
  const deFora = foraDaqui().filter(x => !trabs.some(v => v.id === x.id)), dele = new Map(lista.map(x => [x.id, [...trabs, ...deFora].filter(v => v.clienteId === x.id)])), soltos = trabs.filter(R.podeCadastrar);
  const uso = x => [x.atualizadoEm || '', ...dele.get(x.id).map(v => v.atualizadoEm || v.em || '')].sort().at(-1);
  // de A a Z vale o nome sem "Condomínio", "Edifício": é a mesma letra que aparece no círculo
  const usos = new Map(lista.map(x => [x.id, uso(x)])), letra = new Map(lista.map(x => [x.id, R.simples(R.nomeCli(x).replace(PREFIXO, '')) || R.simples(R.nomeCli(x))])), ORD = { uso: (a, b) => usos.get(b.id).localeCompare(usos.get(a.id)), az: (a, b) => letra.get(a.id).localeCompare(letra.get(b.id)) };
  let ordem = LS.getItem('fmm-ordem-cli') === 'az' ? 'az' : 'uso'; lista.sort(ORD[ordem]);
  const arq = lista.filter(x => x.arquivado).length, GR = [['todos', 'Todos', lista.length - arq], ...R.PERFIS.map(([k, t]) => [k, { cond: 'Condomínios', pessoa: 'Pessoas', empresa: 'Empresas' }[k] || t, lista.filter(x => x.perfil === k && !x.arquivado).length]), ['arq', 'Arquivados', arq]].filter(g => g[2]);
  let filtro = sessionStorage.getItem('fmm-filtro-cli') || 'todos', busca = ''; if (!GR.some(g => g[0] === filtro)) filtro = 'todos';
  const cartao = (x, i) => { const l = dele.get(x.id), and = l.filter(v => !v.emitidoEm).length, av = x.arquivado ? [] : R.vencimentos(x, l.filter(v => !v.fora), hoje);
    return `<a class="cartao cli" data-i="${i}" href="#/c/${x.id}">${avatar(x)}<span class="cli-t"><b>${esc(R.nomeCli(x))}</b><span>${esc([R.nomePerfil(x.perfil), x.cidade || x.edifs.find(e => e.cidade)?.cidade].filter(Boolean).join(' · '))}</span><span class="mini">${l.length ? plural(l.length, 'laudo', 'laudos') + (and ? ` · ${and} em andamento` : '') : 'sem laudo ainda'}</span>${av.length ? `<span class="mini"><b class="t">${esc(textoAviso(av[0]))}</b>${av.length > 1 ? ` · mais ${av.length - 1}` : ''}</span>` : ''}</span></a>`; };
  app.innerHTML = `${topo('Clientes')}
  <main class="pad">
    <button class="btn prim grande" id="cnovo">+ Novo cliente</button>
    ${soltos.length ? `<div class="aviso acao"><span>${plural(soltos.length, 'trabalho tem contratante', 'trabalhos têm contratante')} fora do cadastro. O app pode criar as fichas com os dados que já estão nos laudos.</span><button class="btn sec" id="ctodos">Criar as fichas</button></div>` : ''}
    ${lista.length > 3 ? '<input class="txt-in" id="busca" type="search" placeholder="Nome, endereço ou contato" aria-label="Procurar cliente por nome, endereço, contato ou documento">' : ''}
    ${GR.length > 2 ? `<div class="chips filtros">${GR.map(([k, t, n]) => `<button class="chip ${filtro === k ? 'on' : ''}" data-gr="${k}">${t} <small>${n}</small></button>`).join('')}</div>` : ''}
    ${lista.length > 1 ? `<div class="ordena"><span id="rot-or">Ordem</span><div class="seg" role="group" aria-labelledby="rot-or">${[['uso', 'Últimos usados'], ['az', 'De A a Z']].map(([k, t]) => `<button type="button" data-or="${k}" class="${ordem === k ? 'on' : ''}" aria-pressed="${ordem === k}">${t}</button>`).join('')}</div></div>${lista.some(x => PREFIXO.test(R.nomeCli(x))) ? `<p class="mini" id="orn" ${ordem === 'az' ? '' : 'hidden'}>Sem contar "Condomínio", "Edifício" e "Residencial" no começo do nome.</p>` : ''}` : ''}
    <div class="lista grade" id="clis">${lista.map(cartao).join('')}</div>
    <p class="vazio" id="nadaf" hidden></p><div id="tudo" hidden>${linkTudo}</div>
  </main>`;
  const txt = lista.map(x => R.simples([x.nome, x.doc, x.endereco, x.cidade, x.telefone, ...x.edifs.flatMap(e => [e.nome, e.unidade, e.endereco, e.cidade]), ...x.contatos.flatMap(k => [k.nome, k.telefone, k.papel])].join(' ')));
  const filtrar = () => { let n = 0; const ps = R.simples(busca).split(' ').filter(Boolean); app.querySelectorAll('#clis [data-i]').forEach(el => { const x = lista[+el.dataset.i], ok = (filtro === 'arq' ? x.arquivado : !x.arquivado && (filtro === 'todos' || x.perfil === filtro)) && ps.every(p => txt[+el.dataset.i].includes(p)); el.hidden = !ok; n += ok; });
    $('#nadaf').hidden = !!n; $('#tudo').hidden = !ps.length; $('#nadaf').textContent = lista.length ? 'Nenhum cliente encontrado.' : soltos.length ? 'Nenhum cliente ainda. Cadastre o primeiro ou crie as fichas a partir dos laudos.' : 'Nenhum cliente ainda. A ficha guarda imóveis, documentos, contatos e laudos, e preenche o próximo laudo do cliente.'; };
  app.querySelectorAll('[data-gr]').forEach(b => { b.onclick = () => { filtro = b.dataset.gr; sessionStorage.setItem('fmm-filtro-cli', filtro); app.querySelectorAll('[data-gr]').forEach(x => x.classList.toggle('on', x === b)); filtrar(); }; });
  if ($('#busca')) $('#busca').oninput = e => { busca = e.target.value; filtrar(); };
  app.querySelectorAll('[data-or]').forEach(b => { b.onclick = () => { ordem = b.dataset.or; LS.setItem('fmm-ordem-cli', ordem); if ($('#orn')) $('#orn').hidden = ordem !== 'az'; app.querySelectorAll('[data-or]').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); }); const el = [...app.querySelectorAll('#clis [data-i]')]; $('#clis').append(...el.sort((a, b2) => ORD[ordem](lista[+a.dataset.i], lista[+b2.dataset.i]))); }; });
  filtrar(); fotos();
  $('#cnovo').onclick = () => novoCliente(lista);
  if ($('#ctodos')) $('#ctodos').onclick = async () => { const r = await cadastrarTodos(soltos, lista); C.toast(`${plural(r.novos, 'ficha criada', 'fichas criadas')} · ${plural(r.n, 'laudo ligado', 'laudos ligados')} ao cadastro.`, 4500); telaClientes(C); };
}
async function cadastrarTodos(l, lista) {
  let novos = 0; const muda = new Set();
  for (const v of [...l].sort((a, b) => (b.criadoEm || '').localeCompare(a.criadoEm || ''))) await db.mudarVistoria(v.id, x => { const r = R.cadastrar(x, lista); novos += r.novo; muda.add(r.c); });   // do mais novo para o mais antigo: vale o dado mais recente
  for (const x of muda) await db.gravar('clientes', x);
  return { novos, n: l.length };
}
function novoCliente(lista) {
  let perfil = 'cond'; const rot = { cond: 'Nome do condomínio', pessoa: 'Nome completo', empresa: 'Razão social ou nome da empresa' };
  const m = C.modal(`<h2>Novo cliente</h2><div class="form"><div class="chips">${R.PERFIS.map(([k, t]) => `<button type="button" class="chip ${k === perfil ? 'on' : ''}" data-pf="${k}">${t}</button>`).join('')}</div>
    <label class="fld"><span id="nrot">${rot[perfil]}</span><input id="nnome" autocomplete="off"></label><p class="mini" id="nja" hidden></p></div>`, [{ t: 'Cancelar', f: () => {} }, { t: 'Criar a ficha', prim: true, f: () => {} }]);
  const inp = m.querySelector('#nnome'), igual = () => R.acharCliente(lista, { nome: inp.value });
  m.querySelectorAll('[data-pf]').forEach(b => { b.onclick = () => { perfil = b.dataset.pf; m.querySelectorAll('[data-pf]').forEach(x => x.classList.toggle('on', x === b)); m.querySelector('#nrot').textContent = rot[perfil]; inp.focus(); }; });
  inp.oninput = () => { const g = igual(), p = m.querySelector('#nja'); p.hidden = !g; if (g) p.innerHTML = `Já existe uma ficha com este nome. <a class="t" href="#/c/${g.id}">Abrir</a>`; };
  const ok = m.querySelector('.mbot [data-i="1"]');
  ok.onclick = async () => { const nome = inp.value.trim(); if (!nome) { inp.focus(); return C.toast('Escreva o nome.'); }
    const x = R.clienteNovo(perfil, { nome }); if (perfil === 'cond') x.edifs.push(R.edNova({ tipo: 'edificio', nome })); m.remove(); await db.gravar('clientes', x); location.hash = `#/c/${x.id}`; };
  inp.onkeydown = e => { if (e.key === 'Enter') ok.click(); }; setTimeout(() => inp.focus(), 60);
}

// ---------- ficha do cliente ----------
export async function telaCliente(ctx, id, aba = '', sub = '', doServ = '') {
  const vale = nesta(), k = await db.ler('clientes', id), [trabs, todos, lans] = await Promise.all([db.listarVistorias(), db.listar('servicos'), db.listar('lancamentos')]); if (!vale()) return;
  C = ctx; c = k; if (!c) { location.hash = '#/clientes'; return; }
  c = { ...R.clienteNovo(c.perfil), ...c }; c.edifs = c.edifs.map(e => ({ ...R.edNova(), ...e }));
  vs = trabs.filter(v => v.clienteId === id).map(C.normalizar).sort((a, b) => (b.atualizadoEm || '').localeCompare(a.atualizadoEm || '')); vf = foraDaqui().filter(x => x.clienteId === id && !trabs.some(v => v.id === x.id));
  servs = todos.filter(s => s.clienteId === id).sort((a, b) => (b.atualizadoEm || '').localeCompare(a.atualizadoEm || ''));
  lancs = doCliente(lans, servs, id);
  const f = { imoveis: sub ? abaImovel : abaImoveis, docs: abaDocs, laudos: abaLaudos, servicos: abaServicos, contatos: abaContatos }[aba] || abaDados;
  f(sub, doServ);
}
function pagina(aba, corpo, titulo = R.nomeCli(c), voltar = '#/clientes') {
  const h = hojeISO(), dv = c.edifs.reduce((n, e) => n + R.resumoDocsEd(e, h).venc.length, 0);
  const A = [['', 'Dados'], ['imoveis', 'Imóveis', c.edifs.length], ['docs', 'Documentos', dv, dv > 0], ['laudos', 'Laudos', vs.length + vf.length], ['servicos', 'Serviços', servs.length], ['contatos', 'Contatos e acesso', c.contatos.length]];
  C.app.innerHTML = `${C.topo(titulo, voltar === '#/clientes' ? C.volta(`#/c/${c.id}`, voltar) : voltar)}<nav class="abas" aria-label="Partes da ficha">${A.map(([k, t, n, al]) => `<a href="#/c/${c.id}${k ? `/${k}` : ''}" class="${k === aba ? 'on' : ''}" ${k === aba ? 'aria-current="page"' : ''}>${t}${n ? ` <small class="${al ? 'al' : ''}">${n}</small>` : ''}</a>`).join('')}</nav><main class="pad form ficha">${corpo}</main>`;
  const n = C.app.querySelector('.abas'), on = n.querySelector('.on'); if (on) n.scrollLeft = on.offsetLeft - (n.clientWidth - on.clientWidth) / 2;
  fotos();
}
const manter = f => () => { const y = scrollY; f(); scrollTo(0, y); };
// recebimentos do cliente. Do serviço que não fechou, só vale o que já foi pago
const doCliente = (l, servs, id) => l.filter(x => { const s = servs.find(y => y.id === x.servicoId); return x.tipo === 'rec' && (x.clienteId || s?.clienteId) === id && (x.pago || s?.etapa !== 'perdido'); });
// situação do cliente em quatro números, cada um com o caminho para o detalhe
function situacaoCli(h) {
  const lk = a => `#/c/${c.id}/${a}`, din = veValores(), lt = [...vs, ...vf], ab = servs.filter(G.aberto), fim = servs.filter(s => s.etapa === 'fim').length, rec = lancs.filter(emAberto), atraso = G.soma(rec.filter(l => l.venc < h)), prox = rec.map(l => l.venc).sort()[0], and = lt.filter(v => !v.emitidoEm).length, ult = lt.map(v => v.emitidoEm || '').sort().at(-1);
  const px = R.vencimentos({ edifs: c.edifs.map(e => ({ ...e, docs: {} })) }, vs, h, 36500).find(a => a.tipo === 'insp'), pred = c.edifs.some(R.ehPredio), mes = d => `${d.slice(5, 7)}/${d.slice(0, 4)}`;
  const quando = d => { const m = Math.round(d / 30.44); return d < 0 ? 'passou da data' : m < 1 ? 'neste mês' : m < 24 ? `em ${plural(m, 'mês', 'meses')}` : `em ${plural(Math.round(m / 12), 'ano', 'anos')}`; };
  // o próximo passo dos serviços abertos: a data mais próxima ou, sem data, o que falta no último mexido
  const dia = d => (d === h ? 'hoje' : d === G.maisDias(h, 1) ? 'amanhã' : `em ${G.dataBR(d).slice(0, 5)}`), passos = ab.flatMap(s => [['contato', 'proposta', 'fechado'].includes(s.etapa) && s.vistoria && [s.vistoria, 'vistoria'], ['fechado', 'execucao'].includes(s.etapa) && s.entrega && [s.entrega, 'entrega'], ...prazos({ vistorias: vs }, s).filter(x => !x.ok).map(x => [x.f < h ? x.v : x.f, 'prazo'])].filter(Boolean)).sort((a, b) => a[0].localeCompare(b[0]))[0];
  const passo = passos ? (passos[0] < h ? `⚠ ${passos[1] === 'prazo' ? 'prazo vencido' : `${passos[1]} atrasada`}` : `${passos[1]} ${dia(passos[0])}`) : ab.length ? { contato: 'falta a proposta', proposta: 'esperando resposta', fechado: assessAtiva(ab[0]) ? 'contrato fechado' : 'falta a vistoria', execucao: 'em execução', entregue: 'falta encerrar' }[ab[0].etapa] : '';
  return { px, html: `<div class="tiles">${TG.tile('Serviços em aberto', String(ab.length), passo || (fim ? plural(fim, 'concluído', 'concluídos') : 'nenhum ainda'), passo[0] === '⚠' ? 'al' : '', lk('servicos'))}
    ${!din ? TG.tile('Concluídos', String(fim), fim ? (fim > 1 ? 'serviços' : 'serviço') : 'nenhum ainda', '', lk('servicos')) : TG.tile('A receber', TG.rs0(G.soma(rec)), atraso ? `⚠ ${TG.rs0(atraso)} em atraso` : prox ? (prox === h ? 'vence hoje' : `vence em ${G.dataBR(prox).slice(0, 5)}`) : 'nada em aberto', atraso ? 'al' : '', lk('servicos'))}
    ${TG.tile('Laudos', String(lt.length), and ? `${and} em andamento` : ult ? `o último em ${G.dataBR(ult)}` : 'nenhum ainda', '', lk('laudos'))}
    ${pred || px ? TG.tile('Próxima inspeção', px ? mes(px.data) : '–', px ? `${quando(px.dias)}${c.edifs.length > 1 ? ` · ${esc(R.nomeEd(px.ed))}` : ''}` : 'sem inspeção emitida', px && px.dias < 0 ? 'al' : '', px ? lk(`imoveis/${px.ed.id}`) : lk('imoveis')) : !din ? TG.tile('Imóveis', String(c.edifs.length), c.edifs.length ? 'no cadastro' : 'nenhum ainda', '', lk('imoveis')) : TG.tile('Já pagou', TG.rs0(G.soma(lancs.filter(l => l.pago))), 'no total', '', lk('servicos'))}</div>` };
}

function abaDados() {
  const E = cfg.ler(), { $ } = C, re = manter(abaDados), cond = c.perfil === 'cond', sit = situacaoCli(hojeISO()), av = R.vencimentos(c, vs, hojeISO()).filter(a => !(sit.px && a.tipo === 'insp' && a.ed.id === sit.px.ed.id));   // a inspeção mais próxima já está no resumo
  const mais = ['origem', 'indicadoPor', 'cuida', 'vistoria', 'obs'], nm = mais.filter(k => cheio(c[k])).length, eq = E.engenheiros.filter(e => cheio(e.nome)).map(e => [e.id, e.nome]), Rsp = R.responsavel(c);
  pagina('', `
    <div class="cli-cab"><label class="av-l" title="Trocar a foto">${avatar(c, 'g')}<input type="file" accept="image/*" id="cfoto" hidden><small>${fotoDe(c) ? 'trocar' : '+ foto'}</small></label><div><b>${esc(R.nomeCli(c))}</b><span>${esc([R.nomePerfil(c.perfil), cond && Rsp ? `${R.papelTxt(Rsp)}: ${Rsp.nome}` : ''].filter(Boolean).join(' · '))}</span>${rapidos(cheio(c.telefone) || cheio(c.email) || !Rsp ? c : Rsp, cond ? c.edifs[0] || c : c, `<button type="button" id="creu">${icone('video', 1.8)}Reunião</button>`)}</div></div>
    ${sit.html}
    ${servs.filter(assessAtiva).map(s => { const e = c.edifs.find(x => x.id === s.edId); return `<a class="cartao fino" href="#/a/${s.id}"><b>Assessoria condominial</b><span>${e && c.edifs.length > 1 ? `${esc(R.nomeEd(e))}: demandas` : 'Demandas'}, visitas do mês e relatório · abrir o painel do prédio</span></a>`; }).join('')}
    ${av.length ? `<div class="aviso">${av.slice(0, 4).map(a => `<div><b class="t">${esc(textoAviso(a))}</b>${c.edifs.length > 1 ? ` · ${esc(R.nomeEd(a.ed))}` : ''}</div>`).join('')}${av.length > 4 ? `<div>e mais ${av.length - 4}</div>` : ''}</div>` : ''}
    ${btNovo('prim grande', '+ Novo laudo para este cliente')}
    <div id="fcli" class="form"><h2>Dados do cliente</h2>
      ${chips(c, 'perfil', 'Tipo', R.PERFIS, true)}
      ${c.perfil === 'pessoa' ? chips(c, 'trat', `Tratamento ${sai}`, [['Sr.', 'Sr.'], ['Sra.', 'Sra.']]) + (c.trat ? '' : '<p class="mini"><b class="t">Escolha o tratamento.</b> O laudo usa para escrever "o Sr." ou "a Sra.". Enquanto faltar, sai só o nome.</p>') : ''}
      ${campo(c, 'nome', `${{ cond: 'Nome do condomínio', empresa: 'Razão social' }[c.perfil] || 'Nome completo'} ${sai}`)}
      ${doc(c, c.perfil === 'pessoa' ? 'CPF' : 'CNPJ', c.perfil !== 'pessoa')}
      <div class="linha2 solta">${tel(c)}${campo(c, 'email', 'E-mail', 'inputmode="email" autocapitalize="none"', 'email')}</div>
      ${cond ? '' : chips(c, 'condicao', `Relação com o imóvel ${sai}`, CONDICOES.filter(o => o.id !== 'locador' || c.condicao === o.id).map(o => [o.id, condDe(o.id, c.trat)]))}
      ${cond ? `<p class="mini">O endereço e os dados técnicos do prédio ficam em <a class="t" href="#/c/${c.id}/imoveis${c.edifs[0] ? `/${c.edifs[0].id}` : ''}">Imóveis</a>. Síndico, zelador e administradora ficam em <a class="t" href="#/c/${c.id}/contatos">Contatos e acesso</a>.</p>` : `<h2>Endereço para contrato e nota fiscal</h2>${cep(c)}${campo(c, 'endereco', 'Endereço')}${campo(c, 'cidade', 'Cidade/UF')}`}
      <details class="mais" ${nm ? 'open' : ''}><summary>Mais detalhes <small>${nm} de ${mais.length} preenchidos · não saem no laudo</small></summary><div class="form">
        ${chips(c, 'origem', 'Como chegou até a empresa', R.COMO_CHEGOU.map(x => [x, x]))}
        ${campo(c, 'indicadoPor', 'Quem indicou')}
        ${eq.length > 1 ? chips(c, 'cuida', 'Quem da equipe cuida deste cliente', eq) + chips(c, 'vistoria', 'Quem costuma fazer as vistorias', eq) : ''}
        ${area(c, 'obs', 'Observações internas', 'placeholder="ex.: prefere receber o laudo impresso; portaria pede documento"')}</div></details>
    </div>
    <div class="acoes"><button class="btn sec" id="carq">${c.arquivado ? 'Tirar do arquivo' : 'Arquivar cliente'}</button><button class="btn perigo" id="cdel">Excluir cliente</button></div>
    <p class="mini">Arquivar só tira o cliente da lista: a ficha e os laudos continuam guardados.</p>`);
  const cx = $('#fcli'); ligar(cx, c, re);
  cx.querySelectorAll('[data-fc="perfil"]').forEach(b => { b.onclick = () => { const p = b.dataset.v; if (p === c.perfil) return; const n = R.clienteNovo(p); c.perfil = p; c.trat = n.trat; c.condicao = n.condicao; if (p === 'cond' && !c.edifs.length) c.edifs.push(R.edNova({ tipo: 'edificio', nome: c.nome, endereco: c.endereco, cidade: c.cidade, cep: c.cep })); guardar(); re(); }; });
  cx.querySelectorAll('[data-fc="trat"],[data-fc="condicao"]').forEach(b => { b.onclick = () => { c[b.dataset.fc] = b.dataset.v; guardar(); re(); }; });   // aqui não fica sem escolha
  $('#cfoto').onchange = async e => { const fl = e.target.files[0], volta = naTela(re); if (!fl) return; const id = await guardarFoto(fl, 1600); if (!id) return; const dono = !c.fotoId && cond && c.edifs[0] ? c.edifs[0] : c, ant = dono.fotoId; dono.fotoId = id; guardar(); if (ant) await db.excluirFoto(ant); volta(); };
  ligarNovo(() => novoLaudo(c));
  $('#creu').onclick = async () => { const n = nesta(); await db.gravarAdiados(); const D = await TG.lerGestao(C), ab = D.servicos.filter(s => s.clienteId === c.id && G.aberto(s)); if (n()) janelaReuniao(C, D, novaReuniao(D, { clienteId: c.id, ...(ab.length === 1 ? { servicoId: ab[0].id, quem: ab[0].resp || '' } : {}) }), re, true); };
  $('#carq').onclick = async () => { c.arquivado = !c.arquivado; await db.gravar('clientes', c); C.toast(c.arquivado ? 'Cliente arquivado.' : 'Cliente de volta à lista.'); location.hash = '#/clientes'; };
  $('#cdel').onclick = () => { const nl = vs.length + vf.length; if (!nl && !servs.length && !veTudo()) return C.modal('<h2>Peça à gestão</h2><p>Pode haver serviços deste cliente que não aparecem para você. Quem vê o trabalho de todos consegue excluir a ficha.</p>', [{ t: 'Entendi', prim: true, f: () => {} }]);
    if (nl || servs.length) return C.modal(`<h2>Este cliente tem ${[nl && plural(nl, 'laudo', 'laudos'), servs.length && plural(servs.length, 'serviço', 'serviços')].filter(Boolean).join(' e ')}</h2><p>Para não perder essa ligação, arquive o cliente. A exclusão só vale para ficha sem laudo e sem serviço.</p>`, [{ t: 'Fechar', f: () => {} }, { t: 'Arquivar', prim: true, f: () => $('#carq').click() }]);
    C.confirmar(`Excluir a ficha de "${R.nomeCli(c)}"${c.edifs.length ? `, com ${plural(c.edifs.length, 'imóvel', 'imóveis')} e os documentos anexados` : ''}? ${online() ? 'Sai de todos os aparelhos da equipe. A gestão pode trazer a ficha de volta por 90 dias, sem os arquivos anexados.' : 'Não dá para desfazer.'}`, 'Excluir', async () => { db.esquecer(c.id); for (const x of arquivosDe(c)) await db.excluirFoto(x); await db.excluir('clientes', c.id); location.hash = '#/clientes'; }); };
}
export const arquivosDe = x => [x.fotoId, ...(x.edifs || []).flatMap(e => [e.fotoId, ...Object.values(e.docs || {}).flatMap(d => (d.arq || []).map(a => a.id))])].filter(Boolean);

// ---------- imóveis ----------
const laudosDoEd = ed => vs.filter(v => v.edId === ed.id), foraDoEd = ed => vf.filter(x => x.edId === ed.id);
function abaImoveis() {
  pagina('imoveis', `<p class="mini">Cada prédio, apartamento, casa ou obra do cliente. Os dados daqui preenchem os laudos novos, e as plantas e os ambientes do último laudo podem ser aproveitados no próximo.</p>
    <div class="lista grade">${c.edifs.map(e => { const l = [...laudosDoEd(e), ...foraDoEd(e)], px = R.vencimentos({ edifs: [e] }, vs, hojeISO(), 400).find(a => a.tipo === 'insp'); return `<a class="cartao cli" href="#/c/${c.id}/imoveis/${e.id}"><span class="av">${e.fotoId ? imgDe(e.fotoId, iniciais(R.nomeEd(e))) : esc(iniciais(R.nomeEd(e)))}</span><span class="cli-t"><b>${esc(R.nomeEd(e))}</b><span>${esc([R.nomeTipoEd(e.tipo), [e.endereco, e.cidade].filter(cheio).join(', ')].filter(Boolean).join(' · '))}</span><span class="mini">${l.length ? plural(l.length, 'laudo', 'laudos') : 'sem laudo ainda'}${px ? ` · <b class="t">${esc(textoAviso(px))}</b>` : ''}</span></span></a>`; }).join('') || '<p class="vazio">Nenhum imóvel cadastrado.</p>'}</div>
    <button class="btn sec" id="edadd">+ Adicionar imóvel ou obra</button>`);
  C.$('#edadd').onclick = async () => { const e = R.edNova({ tipo: c.perfil === 'empresa' ? 'obra' : c.perfil === 'cond' ? 'edificio' : 'apartamento', cidade: c.cidade || c.edifs.at(-1)?.cidade || '' }); c.edifs.push(e); await db.gravar('clientes', c); location.hash = `#/c/${c.id}/imoveis/${e.id}`; };
}
function abaImovel(edId) {
  const e = c.edifs.find(x => x.id === edId), { $ } = C, re = manter(() => abaImovel(edId)); if (!e) { location.hash = `#/c/${c.id}/imoveis`; return; }
  const pred = R.ehPredio(e), obra = e.tipo === 'obra', casa = e.tipo === 'casa' || e.tipo === 'casacond', l = laudosDoEd(e), lf = foraDoEd(e), nu = 'inputmode="numeric"', D = R.resumoDocsEd(e, hojeISO());
  const falso = { vistoria: { data: hojeISO() }, imovel: { cidade: e.cidade, areaMemorial: e.area }, inspecao: e, ncs: [] }, id = idadeEd(falso), pl = pred || casa ? prazoDaLei(falso) : null, ult = l.find(v => v.tipoLaudo === 'inspecao' && v.emitidoEm), px = ult && R.proximaInsp(ult);
  const tec = ['ocup', 'habite', 'uso', 'nPav', 'nUn', 'nElev', 'vagas', 'expo'], nt = tec.filter(k => cheio(e[k])).length;
  pagina('imoveis', `
    <div class="cli-cab"><label class="av-l" title="Trocar a foto"><span class="av g">${e.fotoId ? imgDe(e.fotoId, iniciais(R.nomeEd(e))) : esc(iniciais(R.nomeEd(e)))}</span><input type="file" accept="image/*" id="efoto" hidden><small>${e.fotoId ? 'trocar' : '+ foto'}</small></label><div><b>${esc(R.nomeEd(e))}</b><span>${esc(R.nomeCli(c))}</span>${rapidos({}, e)}</div></div>
    <div class="linha2 bts">${btNovo('prim', '+ Novo laudo')}<a class="btn sec" href="#/c/${c.id}/docs/${e.id}">Documentos${D.tem ? ` <small>${D.tem}</small>` : ''}</a></div>
    <div id="fed" class="form"><h2>Identificação</h2>
      ${chips(e, 'tipo', 'Tipo', R.TIPOS_ED, true)}
      ${campo(e, 'nome', `${obra ? 'O que será executado (ex.: edifício de 12 pavimentos, com subsolo)' : pred ? 'Nome do edifício ou condomínio' : 'Empreendimento ou condomínio (se houver)'} ${sai}`)}
      ${pred || obra ? '' : campo(e, 'unidade', `Unidade ou complemento ${sai}`, 'placeholder="ex.: Apto 52, Bloco B"')}
      ${campo(e, 'construtora', `${obra ? 'Responsável pela obra (construtora ou órgão)' : 'Construtora ou incorporadora'} ${sai}`)}
      ${cep(e)}
      ${campo(e, 'endereco', `Endereço (rua e número) ${sai}`)}
      <div class="linha2">${campo(e, 'cidade', `Cidade/UF ${sai}`)}${obra ? campo(e, 'inicio', 'Início previsto', '', 'date') : campo(e, 'area', `${pred || casa ? 'Área construída' : 'Área privativa'} (m²)`, 'inputmode="decimal"')}</div>
      ${pred || casa ? `<details class="mais" ${nt && pred ? 'open' : ''}><summary>Idade, porte e uso <small>${nt} de ${tec.length} preenchidos · usados na inspeção predial</small></summary><div class="form">
        <div class="linha2">${campo(e, 'ocup', 'Início da ocupação', 'placeholder="ex.: 08/1994"')}${campo(e, 'habite', 'Habite-se', 'placeholder="ex.: 06/1994"')}</div>
        ${id !== null || pl ? `<p class="mini">${id !== null ? `Idade aproximada: <b>${plural(id, 'ano', 'anos')}</b>. ` : ''}${pl ? `Há lei municipal: ${esc(pl.lei.nome)}.${pl.meses ? ` Para este imóvel, a inspeção é a cada <b>${textoMeses(pl.meses)}</b>.` : pl.fora ? ' Este imóvel está fora do alcance dela.' : pl.falta.length ? ` Para calcular o prazo, falta ${esc(pl.falta.join(' e '))}.` : ''}` : ''}</p>` : ''}
        ${px ? `<p class="mini">Última inspeção: laudo ${esc(ult.numero)} ${esc(ult.revisao)}. Próxima: <b class="t">${px.slice(5, 7)}/${px.slice(0, 4)}</b>.</p>` : ''}
        <div class="linha3">${campo(e, 'nEd', 'Edificações', nu)}${campo(e, 'nPav', 'Pavimentos', nu)}${campo(e, 'nTipo', 'Andares-tipo', nu)}</div>
        <div class="linha3">${campo(e, 'nSub', 'Subsolos', nu)}${campo(e, 'nUn', 'Unidades', nu)}${campo(e, 'nElev', 'Elevadores', nu)}</div>
        ${campo(e, 'vagas', 'Vagas', nu)}
        ${chips(e, 'uso', 'Uso', USOS_ED.map(x => [x, x]))}
        ${chips(e, 'expo', 'Ambiente em volta', EXPOSICAO.map(x => [x[0], x[1]]))}</div></details>
      <details class="mais"><summary>Como é a edificação <small>${Object.values(e.tip).filter(x => x?.length).length} de ${TIPOLOGIAS.length} preenchidos</small></summary><div class="form">
        ${TIPOLOGIAS.map(([k, t, op]) => `<div class="fld"><span>${esc(t)}</span><div class="chips">${op.map(x => `<button type="button" class="chip ${e.tip[k]?.includes(x) ? 'on' : ''}" data-tp="${k}" data-v="${esc(x)}">${esc(x)}</button>`).join('')}</div></div>`).join('')}
        ${area(e, 'tipObs', 'Observações da edificação', 'placeholder="ex.: prédio ampliado em 2008"')}</div></details>` : ''}
      ${area(e, 'obs', 'Observações internas (não saem no laudo)', 'placeholder="ex.: chave com o zelador; vaga de visitante para a equipe"')}
    </div>
    <h2>Laudos deste imóvel <small>${l.length + lf.length}</small></h2>
    <div class="lista grade">${l.map(v => C.cartaoTrab(v)).join('') + lf.map(cartaoFora).join('') || '<p class="vazio">Nenhum laudo ainda.</p>'}</div>
    <div class="acoes"><button class="btn perigo" id="edel">Excluir este imóvel do cadastro</button></div>`, R.nomeEd(e), `#/c/${c.id}/imoveis`);
  ligar($('#fed'), e, re);
  C.app.querySelectorAll('[data-fc="tipo"]').forEach(b => { b.onclick = () => { e.tipo = b.dataset.v; guardar(); re(); }; });
  C.app.querySelectorAll('[data-tp]').forEach(b => { b.onclick = () => { const x = e.tip[b.dataset.tp] ||= [], i = x.indexOf(b.dataset.v); if (i < 0) x.push(b.dataset.v); else x.splice(i, 1); guardar(); b.classList.toggle('on', i < 0); }; });
  ['ocup', 'habite', 'nPav', 'nTipo', 'area', 'cidade'].forEach(k => C.app.querySelector(`#fed [data-f="${k}"]`)?.addEventListener('change', re));   // refaz a idade e o prazo da lei
  ligarNovo(() => novoLaudo(c, e));
  $('#efoto').onchange = async x => { const fl = x.target.files[0], volta = naTela(re); if (!fl) return; const id = await guardarFoto(fl, 1600); if (!id) return; const ant = e.fotoId; e.fotoId = id; guardar(); if (ant) await db.excluirFoto(ant); volta(); };
  $('#edel').onclick = () => { const ns = servs.filter(s => s.edId === e.id).length, nl = l.length + lf.length; if (!nl && !ns && !veTudo()) return C.toast('Pode haver serviços deste imóvel que não aparecem para você. Peça a quem vê o trabalho de todos.', 5000); if (nl || ns) return C.toast(`Este imóvel tem ${[nl && plural(nl, 'laudo', 'laudos'), ns && plural(ns, 'serviço', 'serviços')].filter(Boolean).join(' e ')} e precisa continuar no cadastro.`, 4500);
    C.confirmar(`Excluir "${R.nomeEd(e)}" do cadastro, com os documentos anexados?`, 'Excluir', async () => { for (const x of arquivosDe({ edifs: [e] })) await db.excluirFoto(x); c.edifs = c.edifs.filter(x => x !== e); await db.gravar('clientes', c); location.hash = `#/c/${c.id}/imoveis`; }); };
}

// ---------- documentos ----------
let soFalta = false, docAberto = '';   // documento respondido fica em uma linha; o que está sendo preenchido fica aberto
function abaDocs(edId, doServ = '') {   // doServ: aberta pelo painel do prédio, a seta volta para ele
  const { $, app } = C, e = c.edifs.find(x => x.id === edId) || c.edifs[0], re = manter(() => abaDocs(edId, doServ)), hoje = hojeISO();
  if (!e) { pagina('docs', '<p class="vazio">Cadastre primeiro um imóvel: os documentos ficam ligados a ele.</p>'); return; }
  const D = R.resumoDocsEd(e, hoje), pred = R.ehPredio(e), gs = pred ? [...Object.entries(GRUPOS_DOC), ['', 'Outros']] : [['', 'Documentos']], cl = { r: 'C', p: 'NA', x: 'NC', a: 'IN' };
  if (!D.sem) soFalta = false;
  const resumo = ({ d, r, s }) => [s.t === 'Vencido' ? `vencido em ${C.dataBR(r.val)}` : r.s === 'r' && r.val ? `até ${C.dataBR(r.val)}` : r.s === 'p' ? `pedido em ${C.dataBR(r.ped || hoje)}` : (R.SIT_DOC[r.s] || 'conferir a situação').toLowerCase(), r.arq?.length && plural(r.arq.length, 'arquivo', 'arquivos'), r.obs].filter(Boolean).join(' · ');
  const linha = x => (x.r.s && docAberto !== x.d.k ? linhaDoc(x.d.k, x.d.t, esc(resumo(x)), x.s.t === 'Vencido' ? 'v' : x.r.s) : aberta(x));
  const aberta = ({ d, r, s }) => `<div class="item ${r.s ? 'feito' : ''}" data-doc="${d.k}"><div class="it-t"><span>${esc(d.t)}${d.per ? `<small class="sub-it">a cada ${textoMeses(d.per)}</small>` : ''}</span>${d.meu ? `<button class="i" data-dx="${d.k}" aria-label="Excluir este documento">×</button>` : `<button class="i" data-dq="${d.k}" aria-label="Para que serve">i</button>`}</div>
      <div class="sts peq">${Object.entries(R.SIT_DOC).map(([k, t]) => `<button class="st st-${cl[k]} ${r.s === k ? 'on' : ''}" data-ds="${d.k}" data-s="${k}">${t}</button>`).join('')}</div>
      ${r.s === 'p' && r.ped ? `<p class="mini">Pedido em ${C.dataBR(r.ped)}</p>` : ''}
      ${r.s === 'r' ? `<div class="linha2">${d.val || d.per ? `<label class="fld"><span>Feito em</span><input type="date" data-dc="${d.k}" data-c2="em" value="${esc(r.em || '')}"></label><label class="fld"><span>Válido até</span><input type="date" data-dc="${d.k}" data-c2="val" value="${esc(r.val || '')}"></label>` : ''}</div>` : ''}
      ${r.s && r.s !== 'a' ? `<label class="fld"><span>Número ou observação</span>${umaLinha(r.obs || '', `data-dc="${d.k}" data-c2="obs"`)}</label>` : ''}
      ${(r.arq || []).length ? `<ul class="arqs">${r.arq.map((a, i) => `<li><button data-av="${d.k}" data-i="${i}">${esc(a.nome)}<small>${tam(a.tam)}</small></button><button class="rem" data-ax="${d.k}" data-i="${i}" aria-label="Excluir ${esc(a.nome)}">🗑</button></li>`).join('')}</ul>` : ''}
      ${r.s === 'r' || r.s === 'p' ? `<label class="btn sec mini-btn">+ Anexar PDF ou foto<input type="file" accept="application/pdf,image/*" multiple data-aa="${d.k}" hidden></label>` : ''}
      ${s.c === 'al' && s.t === 'Vencido' ? `<b class="t mini">Vencido em ${C.dataBR(r.val)}</b>` : ''}</div>`;
  pagina('docs', `${c.edifs.length > 1 ? `<div class="chips">${c.edifs.map(x => `<a class="chip ${x === e ? 'on' : ''}" href="#/c/${c.id}/docs/${x.id}">${esc(R.nomeEd(x))}</a>`).join('')}</div>` : ''}
    <div class="como-marcar"><span>${plural(D.tem, 'recebido', 'recebidos')} de ${D.l.length}${D.pedidos ? ` · ${plural(D.pedidos, 'pedido', 'pedidos')}` : ''}${D.venc.length ? ` · <b class="t">${plural(D.venc.length, 'vencido', 'vencidos')}</b>` : ''}</span>${C.btnI('docsCli')}</div>
    <button class="btn sec" id="dpedir">Pedir os que faltam por mensagem</button>
    ${D.sem && D.sem < D.l.length ? `<div class="chips"><button class="chip ${soFalta ? '' : 'on'}" data-so="0">Todos</button><button class="chip ${soFalta ? 'on' : ''}" data-so="1">Sem resposta <small>${D.sem}</small></button></div>` : ''}
    ${gs.map(([g, t]) => { const l = D.l.filter(x => (x.d.g || '') === g && (!soFalta || !x.r.s)); return l.length ? `<section class="grupo"><h2>${t}</h2>${l.map(linha).join('')}</section>` : ''; }).join('')}
    <button class="btn sec" id="dmais">+ Outro documento</button>`, undefined, doServ ? `#/a/${doServ}/docs` : c.edifs.length > 1 && edId ? `#/c/${c.id}/imoveis/${e.id}` : '#/clientes');
  const doc = k => (e.docs[k] ||= {});
  app.querySelectorAll('[data-so]').forEach(b => { b.onclick = () => { soFalta = b.dataset.so === '1'; re(); }; });
  app.querySelectorAll('[data-dq]').forEach(b => { b.onclick = () => { const d = D.l.find(x => x.d.k === b.dataset.dq).d; C.modal(`<h2>${esc(d.t)}</h2><p>${esc(d.q.charAt(0).toUpperCase() + d.q.slice(1))}.</p>${d.per ? `<p class="mini">Periodicidade de referência: ${textoMeses(d.per)}. Confirme na lei do município e no contrato.</p>` : ''}`, [{ t: 'Entendi', prim: true, f: () => {} }]); }; });
  app.querySelectorAll('[data-do]').forEach(b => { b.onclick = () => { docAberto = b.dataset.do; noLugar(docAberto, re); }; });
  app.querySelectorAll('[data-ds]').forEach(b => { b.onclick = () => { const r = doc(b.dataset.ds); r.s = r.s === b.dataset.s ? '' : b.dataset.s; docAberto = ['r', 'p'].includes(r.s) ? b.dataset.ds : ''; if (r.s === 'p' && !r.ped) r.ped = hoje; guardar(); noLugar(b.dataset.ds, re); }; });
  app.querySelectorAll('[data-dc]').forEach(el => { const muda = () => { doc(el.dataset.dc)[el.dataset.c2] = el.value; guardar(); }; el.oninput = muda; if (el.type === 'date') el.onchange = () => { muda(); const d = D.l.find(x => x.d.k === el.dataset.dc).d, r = doc(d.k); if (el.dataset.c2 === 'em' && d.per && r.em && !r.val) { const x = new Date(`${r.em}T12:00`); x.setMonth(x.getMonth() + d.per); r.val = x.toISOString().slice(0, 10); guardar(); } re(); }; });
  app.querySelectorAll('[data-aa]').forEach(el => { el.onchange = async x => {
    const r = doc(el.dataset.aa), fs = [...x.target.files], volta = naTela(re), av = andamento('Guardando o arquivo…'); r.arq ||= []; let n = 0;
    try { for (const f of fs) { const img = f.type.startsWith('image/'), b = img ? await db.prepararFoto(f, 2400) : f, id = db.uid(); await db.salvarFoto(id, new Blob([b], { type: b.type || f.type })); r.arq.push({ id, nome: f.name, tipo: b.type || f.type, tam: b.size }); n++; } }
    catch (e) { naoGravou(e, 'O arquivo'); } finally { av.fim(); }
    if (!n) return; r.s = 'r'; guardar(); volta(); C.toast(n > 1 ? `${n} arquivos anexados.` : 'Arquivo anexado.');
  }; });
  app.querySelectorAll('[data-av]').forEach(b => { b.onclick = () => verArquivo(e.docs[b.dataset.av].arq[+b.dataset.i]); });
  app.querySelectorAll('[data-ax]').forEach(b => { b.onclick = () => { const l = e.docs[b.dataset.ax].arq, a = l[+b.dataset.i]; C.confirmar(`Excluir o arquivo "${a.nome}"?`, 'Excluir', async () => { l.splice(l.indexOf(a), 1); await db.excluirFoto(a.id); guardar(); re(); }); }; });
  app.querySelectorAll('[data-dx]').forEach(b => { b.onclick = () => { const k = b.dataset.dx, m = e.mais.find(x => x.k === k); C.confirmar(`Excluir "${m.t}" da lista${e.docs[k]?.arq?.length ? ', com os arquivos' : ''}?`, 'Excluir', async () => { for (const a of e.docs[k]?.arq || []) await db.excluirFoto(a.id); e.mais = e.mais.filter(x => x !== m); delete e.docs[k]; guardar(); re(); }); }; });
  $('#dmais').onclick = () => { const m = C.modal('<h2>Outro documento</h2><label class="fld"><span>Nome do documento</span><input id="dnome"></label>', [{ t: 'Cancelar', f: () => {} }, { t: 'Incluir', prim: true, f: () => { const t = m.querySelector('#dnome').value.trim(); if (!t) return; const k = `m-${db.uid()}`; e.mais.push({ k, t }); e.docs[k] = { s: 'r' }; docAberto = k; guardar(); re(); } }]); setTimeout(() => m.querySelector('#dnome').focus(), 60); };
  $('#dpedir').onclick = () => {
    const falta = D.l.filter(x => !['r', 'a', 'x'].includes(x.r.s)).concat(D.venc), Rsp = R.responsavel(c) || c, venc = x => x.s.t === 'Vencido';
    pedirDocs(C, { lista: falta.map(x => ({ k: x.d.k, t: x.d.t, obs: venc(x) ? `o que temos venceu em ${C.dataBR(x.r.val)}` : '', nota: venc(x) ? '<b class="t">vencido</b>' : x.r.s === 'p' ? '<small class="mini">já pedido</small>' : '', on: venc(x) || x.r.s === 'p' || x.d.grave || falta.length < 14 })),
      texto: l => R.textoPedido(R.quemResponde(c), `o trabalho em ${R.nomeEd(e)}`, l, cfg.ler().nome), tel: cheio(Rsp.telefone) ? Rsp.telefone : c.telefone, email: cheio(Rsp.email) ? Rsp.email : c.email, assunto: `Documentos: ${R.nomeEd(e)}`,
      semContato: `Cadastre o telefone ou o e-mail em <a class="t" href="#/c/${c.id}/contatos">Contatos e acesso</a> para enviar direto.`,
      depois: l => { l.forEach(x => { e.docs[x.k] = { ...(e.docs[x.k] || {}), s: 'p', ped: hoje }; }); guardar(); re(); } });
  };
}
const tam = n => (n > 1048576 ? `${(n / 1048576).toFixed(1).replace('.', ',')} MB` : `${Math.max(1, Math.round((n || 0) / 1024))} KB`);
async function verArquivo(a) { const b = await db.lerFoto(a.id); if (!b) return C.toast(online() ? 'Este arquivo está só no aparelho em que foi anexado.' : 'O arquivo não está neste aparelho.', 4000); telaArquivo(C, b, a.nome, b.type || a.tipo); }

// ---------- laudos do cliente ----------
function abaLaudos() {
  const lt = [...vs, ...vf], g = c.edifs.map(e => [R.nomeEd(e), [...laudosDoEd(e), ...foraDoEd(e)]]), outros = lt.filter(v => !c.edifs.some(e => e.id === v.edId)); if (outros.length) g.push([g.some(x => x[1].length) ? 'Sem imóvel ligado' : '', outros]);
  const gs = g.filter(x => x[1].length);
  pagina('laudos', `${btNovo('prim grande', '+ Novo laudo para este cliente')}${gs.map(([t, l]) => `${gs.length > 1 && t ? `<h2>${esc(t)} <small>${l.length}</small></h2>` : ''}<div class="lista grade">${l.map(v => (v.fora ? cartaoFora(v) : C.cartaoTrab(v))).join('')}</div>`).join('') || '<p class="vazio">Nenhum laudo ainda.</p>'}`);
  ligarNovo(() => novoLaudo(c));
}

// ---------- serviços: propostas, pagamentos e o que já foi feito para o cliente ----------
async function abaServicos() {
  const vale = nesta(), D = await TG.lerGestao(C); if (!vale()) return; const av = G.avisos(D), ab = servs.filter(G.aberto), ou = servs.filter(s => !G.aberto(s)), meus = doCliente(D.lancamentos, servs, c.id), pago = G.soma(meus.filter(l => l.pago)), rec = meus.filter(emAberto).sort((a, b) => a.venc.localeCompare(b.venc)), falta = G.soma(rec), re = manter(abaServicos);
  pagina('servicos', `<a class="btn prim grande" href="#/gestao/novo/${c.id}">+ Novo serviço para este cliente</a>${servs.length && veValores() ? `<p class="res"><span>Já pagou <b>${TG.rs(pago)}</b></span>${falta ? `<span>A receber <b>${TG.rs(falta)}</b></span>` : ''}</p>${TG.olho()}` : ''}
    ${rec.length ? `<h2>A receber <small>${rec.length}</small></h2><div class="lans">${rec.map(l => TG.linhaLanc(l, G.hojeISO(), true)).join('')}</div>` : ''}
    ${ab.length ? `<h2>Em aberto <small>${ab.length}</small></h2><div class="lista grade">${ab.map(s => TG.cartaoServ(s, av)).join('')}</div>` : ''}${ou.length ? `<h2>Encerrados <small>${ou.length}</small></h2><div class="lista grade">${ou.map(s => TG.cartaoServ(s, av)).join('')}</div>` : ''}${servs.length ? '' : `<p class="vazio">Nenhum serviço ainda. Aqui ${veValores() ? 'ficam as propostas, os pagamentos e' : 'fica'} o andamento de cada trabalho.</p>`}`);
  TG.ligarOlho(re); TG.ligarLancs(re);
}

// ---------- contatos e acesso ----------
let aberto = '';
function abaContatos(id = '') {   // id: o contato que abre já aberto
  if (id) aberto = id; const { $, app } = C, re = manter(() => abaContatos()), pp = c.perfil === 'pessoa';
  pagina('contatos', `<p class="mini">Quem fala em nome do cliente e o que cada pessoa faz: recebe o laudo, abre o imóvel, aprova a proposta ou recebe a cobrança.</p>
    <div class="lista">${c.contatos.map(x => `<details class="cartao ctt" data-ct="${x.id}" ${aberto === x.id ? 'open' : ''}><summary><span class="av p">${esc(iniciais(x.nome))}</span><span class="cli-t"><b>${esc(x.nome || 'Sem nome')}</b><span>${esc([x.papel && R.papelTxt(x).replace(/^./, y => y.toUpperCase()), x.telefone].filter(Boolean).join(' · ') || 'toque para preencher')}</span>${x.faz.length ? `<span class="fz">${R.FUNCOES.filter(f => x.faz.includes(f[0])).map(f => `<i>${f[1].split(' e ')[0]}</i>`).join('')}</span>` : ''}</span></summary>
      ${rapidos(x)}<div class="form">${campo(x, 'nome', 'Nome')}${chips(x, 'papel', 'Função', R.PAPEIS.map(p => [p, p]))}${chips(x, 'trat', 'Tratamento', [['Sr.', 'Sr.'], ['Sra.', 'Sra.']])}<div class="linha2 solta">${tel(x)}${campo(x, 'email', 'E-mail', 'inputmode="email" autocapitalize="none"', 'email')}</div>${/^síndico|^proprietário|^administradora/i.test(x.papel) ? doc(x, 'CPF ou CNPJ (entra como responsável legal na inspeção predial)') : ''}
      <div class="chaves">${R.FUNCOES.map(([k, t]) => `<label class="chave"><span><b>${t}</b></span><input type="checkbox" role="switch" data-fz="${k}" ${x.faz.includes(k) ? 'checked' : ''}><i></i></label>`).join('')}</div>
      ${campo(x, 'obs', 'Observação', 'placeholder="ex.: atende só à tarde"')}<button class="btn link" data-cx="${x.id}">Remover este contato</button></div></details>`).join('') || `<p class="vazio">Nenhum contato. ${pp ? 'Inclua quem abre o imóvel ou responde no lugar do cliente.' : 'Inclua o síndico, o zelador e a administradora.'}</p>`}</div>
    <button class="btn sec" id="ctadd">+ Adicionar contato</button>
    <h2>Quem vê esta ficha</h2>
    <p class="mini">${online() ? 'Quem é da equipe vê esta ficha conforme o que a gestão liberou em <a class="t" href="#/usuarios">Usuários</a>.' : 'Quem usa este aparelho vê todos os clientes e laudos: proteja o aparelho com senha. Para cada pessoa da equipe entrar com a própria senha, prepare o <a class="t" href="#/conta">login da empresa</a>.'} Os contatos do cliente não entram no app: o que está marcado aqui serve para o app sugerir a quem enviar cada mensagem.</p>`);
  app.querySelectorAll('[data-ct]').forEach(cx => { const x = c.contatos.find(k => k.id === cx.dataset.ct); ligar(cx, x, re);
    cx.ontoggle = () => { if (cx.open) aberto = x.id; else if (aberto === x.id) aberto = ''; };
    cx.querySelectorAll('[data-fz]').forEach(i => { i.onchange = () => { x.faz = R.FUNCOES.map(f => f[0]).filter(k => cx.querySelector(`[data-fz="${k}"]`).checked); guardar(); }; });
    cx.querySelector('[data-cx]').onclick = () => C.confirmar(`Remover ${x.nome || 'este contato'}?`, 'Remover', () => { c.contatos = c.contatos.filter(k => k !== x); guardar(); re(); }); });
  $('#ctadd').onclick = () => { const x = R.contatoNovo({ papel: c.perfil === 'cond' && !c.contatos.some(k => /^síndico/i.test(k.papel)) ? 'Síndico(a)' : '', faz: c.contatos.length ? [] : ['laudo', 'aprova'] }); c.contatos.push(x); aberto = x.id; guardar(); re(); setTimeout(() => { const i = app.querySelector(`[data-ct="${x.id}"] [data-f="nome"]`); i?.scrollIntoView({ block: 'center' }); i?.focus({ preventScroll: true }); }, 60); };
}

// ---------- novo laudo com os dados do cadastro ----------
// quem não faz laudos não vê o botão
const btNovo = (cl, t) => (pode('laudos') ? `<button class="btn ${cl}" id="novol">${t}</button>` : ''), ligarNovo = f => { const b = C.$('#novol'); if (b) b.onclick = f; };
const SEM_TIPO = 'Este tipo de laudo não foi liberado para o seu usuário. Quem é da gestão libera em Usuários.';
let doServ = null, feitos = [];   // serviço da gestão que pediu o laudo: o laudo nasce ligado a ele. feitos: os que ele já tem
export async function novoLaudoDoServico(ctx, cli, ed, tipo, serv, ja = [], doc = '') {
  C = ctx; c = cli; vs = (await db.listarVistorias()).filter(v => v.clienteId === cli.id).map(C.normalizar); doServ = serv; feitos = ja; if (!ed && cli.edifs.length === 1) ed = cli.edifs[0];
  if (tipo) return comTipo(cli, ed, tipo, doc); escolherTipo(cli, ed || null);
}
function novoLaudo(cli, ed) {
  doServ = null;
  if (!ed && cli.edifs.length === 1) ed = cli.edifs[0];
  if (!ed && cli.edifs.length > 1) { const m = C.modal(`<h2>Para qual imóvel?</h2><div class="opcoes esq">${cli.edifs.map((e, i) => `<button class="btn sec" data-e="${i}">${esc(R.nomeEd(e))}<small>${esc(R.nomeTipoEd(e.tipo))}</small></button>`).join('')}<button class="btn sec" data-e="-1">Outro imóvel<small>preencher no laudo</small></button></div>`, [{ t: 'Cancelar', f: () => {} }]); m.querySelectorAll('[data-e]').forEach(b => { b.onclick = () => { m.remove(); escolherTipo(cli, cli.edifs[+b.dataset.e] || null); }; }); return; }
  escolherTipo(cli, ed || null);
}
function escolherTipo(cli, ed) {
  const ordem = !ed ? [] : ed.tipo === 'obra' ? ['cautelar'] : R.ehPredio(ed) ? ['inspecao', 'areas', 'patologia', 'parecer'] : ['recebimento', 'compra', 'locacao', 'patologia', 'parecer', 'inspecao'], ts = OPCOES_LAUDO.filter(t => t.ativo && t.id !== 'croqui' && podeTipo(t.id, t.o)).sort((a, b) => (ordem.indexOf(a.id) + 99) % 99 - (ordem.indexOf(b.id) + 99) % 99);
  if (!ts.length) return C.toast('Nenhum tipo de laudo foi liberado para o seu usuário.', 4500);
  const m = C.modal(`<h2>Qual laudo?</h2><p class="mini">${esc([...new Set([R.nomeCli(cli), ed && R.nomeEd(ed)].filter(Boolean))].join(' · '))}</p><div class="opcoes esq">${ts.map(t => `<button class="btn sec" data-t="${t.id}" data-to="${t.o || ''}">${esc(t.nome)}</button>`).join('')}</div>`, [{ t: 'Cancelar', f: () => {} }]);
  m.querySelectorAll('[data-t]').forEach(b => { b.onclick = () => { m.remove(); comTipo(cli, ed, b.dataset.t, b.dataset.to); }; });
}
async function comTipo(cli, ed, t, o = '') {
  if (!podeTipo(t, t === 'inspecao' && doServ?.tipo === 'auto' ? 'auto' : o)) return C.toast(SEM_TIPO, 5000);
  if (t === 'inspecao' && (o || doServ?.tipo === 'auto')) return comBase(cli, ed, t, 'auto');   // o serviço de autovistoria já abre o laudo com essa finalidade
  if (t === 'parecer') {   // o serviço já diz qual é o documento; quando pode ter mais de um, o que ainda não foi feito vem primeiro
    const sv = doServ && G.tipoServ(doServ.tipo), l = sv?.docs || [], tem = new Set(feitos.map(v => v.parecer?.doc)), abre = d => comBase(cli, ed, t, d);
    if (o) return abre(o); if (sv?.laudo && l.length === 1) return abre(l[0]);
    return (await import('./telaparecer.js')).escolherEspecie(abre, [...l].sort((a, b) => tem.has(a) - tem.has(b)));
  }
  if (t === 'locacao') {   // a saída nasce da entrada. Quem contrata agora pode ser a outra parte: os dados dela entram, e o serviço fica ligado
    const L = await import('./telalocacao.js'); return L.escolherFase((_, fase) => comBase(cli, ed, t, fase), async n => { L.outroContratante(n, () => R.paraLaudo(n, cli, ed, true)); await ligarServico(n, cli, ed); }, { edId: ed?.id, clienteId: cli.id });
  }
  if (t === 'cautelar') return C.modal('<h2>O que será vistoriado?</h2><p>Cada vizinho da obra tem o seu laudo. O endereço do vizinho você preenche na próxima tela.</p>', [{ t: 'Cancelar', f: () => {} }, { t: 'Via pública (uma rua)', f: () => comBase(cli, ed, t, 'viario') }, { t: 'Edificação (casa ou prédio)', prim: true, f: () => comBase(cli, ed, t, 'edificacao') }]);
  comBase(cli, ed, t);
}
function comBase(cli, ed, tipo, objeto) {
  const base = tipo === 'cautelar' || !ed ? null : vs.filter(v => v.edId === ed.id && v.tipoLaudo === tipo && R.resumoEstrutura(v))[0];
  if (!base) return criar(cli, ed, tipo, objeto);
  C.modal(`<h2>Começar com os mesmos locais?</h2><p>O ${palavra(base)} ${esc(rotuloNum(base))} ${esc(base.revisao)} deste imóvel tem ${esc(R.resumoEstrutura(base))}. O app pode copiar a lista e a planta, sem respostas, fichas nem fotos.</p>`, [{ t: 'Começar em branco', f: () => criar(cli, ed, tipo, objeto) }, { t: 'Copiar os locais', prim: true, f: () => criar(cli, ed, tipo, objeto, base) }]);
}
// (na compra, o documento sai com o nome prometido na proposta: laudo ou parecer)
async function criar(cli, ed, tipo, objeto, base) {
  const v = C.novaVistoria(tipo, objeto, ed && ed.tipo !== 'obra' ? ed.tipo : undefined), eng = cfg.ler().engenheiros.find(e => e.id === cli.vistoria);
  R.paraLaudo(v, cli, ed, true); if (eng) Object.assign(v.responsavel, { nome: eng.nome, titulo: eng.titulo, crea: eng.crea, engId: eng.id });
  if (ed?.fotoId && !['cautelar', 'parecer'].includes(tipo)) { const f = await db.copiarFoto(ed.fotoId); if (f) v.fotosImovel.push({ id: f, leg: 'Fachada' }); }
  if (base) await R.levarEstrutura(base, v);
  await ligarServico(v, cli, ed); await db.salvarVistoria(v); C.abrirTrab(v, '/dados');
}
// o trabalho aberto a partir de um serviço da Gestão leva a data combinada e o relato, e o serviço passa para "em execução"
async function ligarServico(v, cli, ed) {
  if (doServ) { const { mudarEtapa } = await import('./gestao.js'), s = doServ; doServ = null; v.servicoId = s.id; levarNotificacao(v, s); if (cheio(s.obs)) v.relato = s.obs.trim(); if (s.vistoria && v.vistoria && v.parecer?.vist !== 'nao') { v.vistoria.data = s.vistoria; if (v.parecer) v.parecer.vist = 'sim'; } if (v.compra && /parecer/i.test((await import('./propostas.js')).textoDe(cfg.ler(), s, 'ent'))) v.compra.doc = 'parecer'; if (s.edId === '' && ed) s.edId = ed.id; if (s.etapa === 'fechado') mudarEtapa(s, 'execucao'); await db.gravar('servicos', s); }
}

// ---------- no laudo: escolher do cadastro, completar e comparar ----------
export const blocoCliente = () => '<div id="clbloco" class="form"></div>';
export async function ligarBloco(ctx, refazer) {
  C = ctx; const v = C.v(), lista = await db.listar('clientes'), cx = C.$('#clbloco'); if (!cx || C.v() !== v) return;
  const x = lista.find(k => k.id === v.clienteId), ed = x?.edifs.find(e => e.id === v.edId), grava = () => db.gravar('clientes', x);
  const desenhar = () => {
    if (!cx.isConnected) return;
    if (!x) {
      cx.innerHTML = lista.some(k => !k.arquivado) ? '<button class="btn sec" id="clesc">Escolher do cadastro de clientes</button>' : ''; const b = cx.querySelector('#clesc'); if (b) b.onclick = () => escolherCliente(v, lista.filter(k => !k.arquivado), refazer);
      return;
    }
    const d = R.diferencas(v, x, ed), falta = d.filter(k => cheio(k.cad) && !cheio(k.laudo)), novo = d.filter(k => cheio(k.laudo) && !cheio(k.cad)), dif = d.filter(k => cheio(k.laudo) && cheio(k.cad));
    cx.innerHTML = `<a class="cartao fino" href="#/c/${x.id}"><b>Cliente: ${esc(R.nomeCli(x))}</b><span>${ed ? `${esc(R.nomeEd(ed))} · ` : ''}abrir a ficha</span></a>
      ${d.length ? `<div class="aviso">${dif.length ? `Diferente do cadastro: <b>${esc(dif.map(k => k.r.toLowerCase()).join(', '))}</b>. ` : ''}${falta.length ? `O cadastro tem e o ${palavra(v)} não: <b>${esc(falta.map(k => k.r.toLowerCase()).join(', '))}</b>. ` : ''}${novo.length && !dif.length && !falta.length ? `O ${palavra(v)} tem dados que o cadastro não tem: ${esc(novo.map(k => k.r.toLowerCase()).join(', '))}. ` : ''}<div class="linha2 bts">${dif.length || falta.length ? `<button class="btn sec" data-tz="l">Trazer para o ${palavra(v)}</button>` : ''}<button class="btn sec" data-tz="c">Atualizar o cadastro</button></div></div>` : ''}`;
    cx.querySelectorAll('[data-tz]').forEach(b => { b.onclick = async () => { if (b.dataset.tz === 'l') { R.paraLaudo(v, x, ed, true); C.salvar(); refazer(); C.toast(`${Palavra(v)} atualizado com o cadastro.`); } else { R.paraCadastro(v, x, ed, true); await grava(); desenhar(); C.toast(`Cadastro atualizado com o ${palavra(v)}.`); } }; });
  };
  desenhar(); C.app.querySelectorAll('[data-c]').forEach(el => el.addEventListener('change', () => { if (x) desenhar(); }));
}
function escolherCliente(v, lista, refazer) {
  const op = lista.flatMap(k => (k.edifs.length > 1 ? k.edifs.map(e => [k, e]) : [[k, k.edifs[0] || null]])).sort((a, b) => (b[0].atualizadoEm || '').localeCompare(a[0].atualizadoEm || ''));
  const m = C.modal(`<h2>Escolher do cadastro</h2>${op.length > 5 ? '<input class="txt-in" id="ebusca" type="search" placeholder="Procurar" aria-label="Procurar cliente">' : ''}<div class="opcoes esq rola">${op.map(([k, e], i) => `<button class="btn sec" data-e="${i}">${esc(R.nomeCli(k))}<small>${esc([R.nomePerfil(k.perfil), e && R.nomeEd(e) !== R.nomeCli(k) ? R.nomeEd(e) : e?.endereco].filter(Boolean).join(' · '))}</small></button>`).join('')}</div>`, [{ t: 'Cancelar', f: () => {} }]);
  const b = m.querySelector('#ebusca'); if (b) b.oninput = () => { const ps = R.simples(b.value).split(' ').filter(Boolean); m.querySelectorAll('[data-e]').forEach(el => { const [k, e] = op[+el.dataset.e], t = R.simples([k.nome, k.doc, e?.nome, e?.unidade, e?.endereco, ...k.contatos.map(y => y.nome)].join(' ')); el.hidden = !ps.every(p => t.includes(p)); }); };
  m.querySelectorAll('[data-e]').forEach(el => { el.onclick = () => { const [k, e] = op[+el.dataset.e]; m.remove();
    const usar = tudo => { R.paraLaudo(v, k, e, tudo); C.salvar(); refazer(); C.toast(`Dados do cadastro no ${palavra(v)}. Confira antes de seguir.`); };
    const p = R.diferencas(v, k, e).filter(d => cheio(d.laudo) && cheio(d.cad));
    if (!p.length) return usar(false);
    C.modal(`<h2>O ${palavra(v)} já tem dados</h2><p>Diferente do cadastro: <b>${esc(p.map(d => d.r.toLowerCase()).join(', '))}</b>.</p>`, [{ t: 'Só completar o que falta', f: () => usar(false) }, { t: 'Usar o cadastro', prim: true, f: () => usar(true) }]); }; });
}
// ao terminar os dados do laudo: o contratante novo entra no cadastro, e o já conhecido é ligado a ele
export async function ligarAoCadastro(ctx) {
  C = ctx; const v = C.v(); if (!v || !R.podeCadastrar(v)) return; const lista = await db.listar('clientes'), r = R.cadastrar(v, lista);
  await db.gravar('clientes', r.c); C.salvar(); C.toast(r.novo ? `${R.nomeCli(r.c)} entrou em Clientes.` : `${Palavra(v)} ligado à ficha de ${R.nomeCli(r.c)}.`, 3500);
}
// depois de gerar o PDF: quem deve receber
export async function quemRecebe(ctx, cx) {
  C = ctx; const v = C.v(), x = v?.clienteId && await db.ler('clientes', v.clienteId); if (!x || !cx?.isConnected) return;
  const l = x.contatos.filter(k => k.faz?.includes('laudo') && cheio(k.nome)); if (!l.length) return;
  cx.innerHTML = `<h2>Recebem este ${palavra(v)}</h2><div class="lista">${l.map(k => `<div class="cartao fino"><b>${esc(k.nome)}</b><span>${esc([R.papelTxt(k), k.telefone, k.email].filter(cheio).join(' · '))}</span>${rapidos(k)}</div>`).join('')}</div><p class="mini">Compartilhe o PDF pelo botão acima e escolha a conversa com a pessoa.</p>`;
}
