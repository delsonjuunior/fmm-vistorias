// Novo serviço: quem pediu, para qual imóvel, qual serviço e o que o cliente contou.
// O pedido pode ser colado do e-mail do site ou do WhatsApp: pedido.js separa os dados, e a pessoa confere aqui antes de criar.
import * as db from './db.js';
import * as cfg from './config.js';
import * as G from './gestao.js';
import * as R from './clientes.js';
import { listaTxt } from './analise.js';
import { esc, campo, area, chips, escolha, ligarCampos, janela } from './campos.js';
import { blocoEndereco, ligarEndereco, irAoNumero } from './telaendereco.js';
import { lerGestao, cli } from './telagestao.js';
import { lerPedido, imovelDe } from './pedido.js';
import { nesta } from './guarda.js';

const { cheio } = R, digs = s => String(s || '').replace(/\D/g, ''), fone = s => { const d = digs(s); return d.length > 11 ? d.replace(/^55/, '') : d; };
const PAPEL = [[/^síndic/, 'Síndico(a)'], [/^zelador/, 'Zelador(a)'], [/^propriet/, 'Proprietário(a)'], [/^advogad/, 'Advogado(a)'], [/^corretor/, 'Corretor(a)'], [/^inquilin/, 'Locatário(a)']], CAMPOS = [['nome', 'nome'], ['telefone', 'telefone'], ['email', 'e-mail'], ['endereco', 'endereço'], ['cidade', 'cidade'], ['servico', 'serviço']];

// cliente do cadastro que fez o pedido: pelo telefone, pelo e-mail ou pelo nome
export function quemPediu(clientes, p) {
  const t = fone(p.telefone), e = String(p.email || '').trim().toLowerCase(), de = k => (t.length > 9 && fone(k.telefone) === t) || (e && String(k.email || '').trim().toLowerCase() === e), por = n => (cheio(n) ? clientes.find(c => R.simples(c.nome) === R.simples(n)) : null);
  return clientes.find(c => de(c) || (c.contatos || []).some(de)) || por(p.predio) || por(p.nome) || null;
}

export async function telaNovoServico(ctx, cliId, edId) {
  const C = ctx, vale = nesta(), D = await lerGestao(ctx); if (!vale()) return; const { app, $ } = C, imVazio = () => ({ tipo: '', nome: '', unidade: '', cep: '', endereco: '', cidade: '' });
  const x = { busca: '', c: null, ed: '', tipo: sessionStorage.getItem('fmm-tipo-novo') || '', perfil: 'cond', contato: '', papel: '', telefone: '', email: '', origem: '', obs: sessionStorage.getItem('fmm-obs-novo') || '', im: imVazio(), leu: null };
  const escolher = (c, ed = '') => { x.c = c; x.ed = ed || (c.edifs.length === 1 ? c.edifs[0].id : ''); x.origem = G.origemDe(D, c); }; if (cli(cliId)) escolher(cli(cliId), edId);
  let calc = null; try { calc = JSON.parse(sessionStorage.getItem('fmm-calc-novo') || 'null'); } catch { calc = null; } if (calc) x.tipo = calc.tipo;   // veio da calculadora
  let vis = null; try { vis = JSON.parse(sessionStorage.getItem('fmm-visita-novo') || 'null'); } catch { vis = null; } sessionStorage.removeItem('fmm-visita-novo'); if (vis && (vis.cli || '') !== (cliId || '')) vis = null;   // veio de uma visita técnica: { id, cli, area, un }
  const volta = vis ? `#/s/${vis.id}` : calc ? '#/gestao/precos' : x.c ? `#/c/${x.c.id}/servicos` : x.tipo === 'assess' ? '#/gestao/assessoria' : '#/gestao/servicos'; sessionStorage.removeItem('fmm-tipo-novo'); sessionStorage.removeItem('fmm-obs-novo');

  const des = () => {
    app.innerHTML = `${C.topo('Novo serviço', volta)}<main class="pad form">${vis ? '<p class="mini">Depois da visita técnica: o que foi visto já está no relato. Confira o serviço e crie.</p>' : `<button type="button" class="btn sec grande" id="ncolar">Colar o pedido do cliente</button>
      ${x.leu ? lido() : '<p class="mini">O e-mail do formulário do site ou a conversa do WhatsApp. O app separa os dados, e você confere.</p>'}`}
      <h2>Quem pediu?</h2>
      ${x.c ? `<div class="cartao fino esc-c"><span><b>${esc(R.nomeCli(x.c))}</b><small>${esc([R.nomePerfil(x.c.perfil), x.c.telefone].filter(cheio).join('\u00A0· '))}</small></span><button class="btn link" id="ntroca">Trocar</button></div>`
        : `<label class="fld"><span>Nome do cliente ou do condomínio</span><input id="nbusca" autocomplete="off" value="${esc(x.busca)}"></label><div id="nach"></div>`}
      <div id="nimv"></div>
      <h2>Qual serviço?</h2>${calc ? `<p class="mini">O preço calculado, ${G.brl(calc.dados.valor)}, vai junto se o serviço for "${esc(G.tipoServ(calc.tipo).t)}".</p>` : ''}<div class="chips" id="nserv">${G.SERVICOS.map(s => `<button type="button" class="chip ${x.tipo === s.id ? 'on' : ''}" aria-pressed="${x.tipo === s.id}" data-ts="${s.id}">${s.t}</button>`).join('')}</div>
      ${area(x, 'obs', 'O que o cliente contou', 'placeholder="ex.: infiltração no teto da garagem há 2 meses; quer o laudo antes da assembleia do dia 20"')}<p class="mini">Vai para o documento que este serviço abrir.</p>
      <div id="norig"></div>
      <button class="btn prim grande" id="ncria">Criar o serviço</button></main>`;
    app.querySelector('[data-f="obs"]').oninput = e => { x.obs = e.target.value; };
    app.querySelectorAll('[data-ts]').forEach(b => { b.onclick = () => { x.tipo = b.dataset.ts; app.querySelectorAll('[data-ts]').forEach(y => { y.classList.toggle('on', y === b); y.setAttribute('aria-pressed', y === b); }); }; });
    if ($('#ntroca')) $('#ntroca').onclick = () => { x.c = null; x.ed = ''; x.busca = ''; x.origem = ''; des(); $('#nbusca').focus(); };
    if ($('#nbusca')) { $('#nbusca').oninput = e => { x.busca = e.target.value; achados(); }; achados(); } else imovel();
    app.querySelectorAll('[data-fala]').forEach(b => { b.onclick = () => ler(x.leu.txt, b.dataset.fala); });
    origem(); if ($('#ncolar')) $('#ncolar').onclick = colar; $('#ncria').onclick = criar;
  };
  // o que o app leu no pedido colado, e o que ficou faltando
  const lido = () => { const p = x.leu, sim = CAMPOS.filter(([k]) => cheio(p[k])).map(k => k[1]), nao = CAMPOS.filter(([k]) => !cheio(p[k])).map(k => k[1]);
    return `<div class="aviso acao"><b>${sim.length ? `Li no pedido: ${listaTxt(sim)}.` : 'Não reconheci os dados: o texto foi para o relato.'}</b> ${nao.length ? `Não achei: ${listaTxt(nao)}.` : ''} Confira antes de criar.${p.falantes?.length > 1 ? `<div class="fld"><span>Quem é o cliente nesta conversa?</span><div class="chips">${p.falantes.map(f => `<button type="button" class="chip ${f === p.falante ? 'on' : ''}" data-fala="${esc(f)}">${esc(f)}</button>`).join('')}</div></div>` : ''}</div>`; };
  const origem = () => { const b = $('#norig'); b.innerHTML = chips(x, 'origem', 'Como chegou até a empresa', R.COMO_CHEGOU.map(y => [y, y])); ligarCampos(b, x, () => {}, origem); };

  // ---------- cliente ----------
  const achados = () => {
    const ps = R.simples(x.busca).split(' ').filter(Boolean), at = D.clientes.filter(c => !c.arquivado), l = ps.length ? at.filter(c => { const t = R.simples([c.nome, c.doc, c.telefone, ...c.edifs.flatMap(e => [e.nome, e.endereco]), ...c.contatos.map(k => k.nome)].join(' ')); return ps.every(p => t.includes(p)); }) : at.sort((a, b) => (b.atualizadoEm || '').localeCompare(a.atualizadoEm || '')), cx = $('#nach');
    cx.innerHTML = `${l.length ? `<p class="mini">${ps.length ? 'Já no cadastro:' : 'Clientes recentes:'}</p><div class="opcoes esq">${l.slice(0, ps.length ? 6 : 3).map(c => `<button class="btn sec" data-c="${c.id}">${esc(R.nomeCli(c))}<small>${esc([R.nomePerfil(c.perfil), c.telefone || c.edifs[0]?.endereco].filter(cheio).join('\u00A0· '))}</small></button>`).join('')}</div>` : ''}
      ${novo() ? `<div class="cx nv"><b>Cliente novo${cheio(x.busca) ? `: ${esc(x.busca.trim())}` : ''}</b>${chips(x, 'perfil', 'Tipo', R.PERFIS, true)}${x.perfil === 'pessoa' ? '' : `<div class="linha2">${campo(x, 'contato', 'Quem pediu')}${escolha(x, 'papel', 'Função', [['', 'Não informada'], ...R.PAPEIS.map(p => [p, p])])}</div>`}<div class="linha2"><label class="fld"><span>Telefone</span><input type="tel" data-f="telefone" data-mask="tel" inputmode="tel" value="${esc(x.telefone)}" placeholder="(13) 90000-0000"></label>${campo(x, 'email', 'E-mail', 'autocomplete="off"', 'email')}</div><p class="mini">Fala com mais de uma pessoa (um casal, por exemplo)? Anote a outra aqui. Dá para incluir mais depois, na ficha do cliente.</p><div class="linha2">${campo(x, 'nome2', 'Outro contato (opcional)', 'autocomplete="off"')}<label class="fld"><span>Telefone do outro contato</span><input type="tel" data-f="tel2" data-mask="tel" inputmode="tel" value="${esc(x.tel2 || '')}" placeholder="(13) 90000-0000"></label></div></div>` : ''}`;
    cx.querySelectorAll('[data-c]').forEach(b => { b.onclick = () => { escolher(cli(b.dataset.c)); des(); }; });
    ligarCampos(cx, x, () => {}, k => { if (k === 'perfil') achados(); }); C.mascarar(cx); imovel();
  };
  // nome que ainda não está no cadastro, ou pedido lido sem o nome do condomínio
  const novo = () => !x.c && (cheio(x.busca) ? !R.acharCliente(D.clientes, { nome: x.busca }) : !!x.leu);

  // ---------- imóvel ----------
  const imovel = () => {
    const b = $('#nimv'), c = x.c, cond = !c && x.perfil === 'cond', e = x.im, abre = c ? x.ed === '+' || !c.edifs.length : novo();
    b.innerHTML = !c && !abre ? '' : `<h2>Onde é?</h2>${c?.edifs.length ? `<div class="fld"><span>Imóvel ou obra</span><div class="chips">${c.edifs.map(y => `<button type="button" class="chip ${x.ed === y.id ? 'on' : ''}" data-ed="${y.id}">${esc(R.nomeEd(y))}</button>`).join('')}<button type="button" class="chip ${x.ed === '+' ? 'on' : ''}" data-ed="+">Outro imóvel</button><button type="button" class="chip ${x.ed ? '' : 'on'}" data-ed="">Definir depois</button></div></div>` : ''}
      ${abre ? `<div class="cx nv">${c && cheio(c.endereco) ? `<button type="button" class="btn sec" data-endc>Usar o endereço do cliente<br><small>${esc([c.endereco, c.cidade].filter(cheio).join(' · '))}</small></button>` : ''}${cond ? '' : `${chips(e, 'tipo', 'Tipo', R.TIPOS_ED, true)}${campo(e, 'nome', 'Condomínio ou empreendimento')}`}
        ${blocoEndereco(e, { un: !cond })}<p class="mini">Vai para a proposta, a rota e o laudo. Se ainda não souber, deixe em branco.</p></div>` : ''}`;
    b.querySelectorAll('[data-ed]').forEach(y => { y.onclick = () => { x.ed = y.dataset.ed; imovel(); }; });
    ligarCampos(b, e, () => {}, k => { if (k === 'tipo') imovel(); }); ligarEndereco(b, e); C.mascarar(b);
    const uc = b.querySelector('[data-endc]'); if (uc) uc.onclick = () => { e.cep = c.cep || ''; e.endereco = c.endereco; e.cidade = c.cidade || ''; imovel(); C.toast('Endereço do cliente preenchido.'); };
    const q = b.querySelector('[data-cep]'); if (q) q.onclick = async () => { const t = q.textContent; q.disabled = true; q.textContent = 'Buscando…'; try { if (!navigator.onLine) throw new Error('sem internet agora'); const num = await R.preencherCep(e); if (b.isConnected) { imovel(); irAoNumero(b); } C.toast(num ? 'Endereço preenchido.' : 'Endereço preenchido. Escreva o número.'); } catch (er) { C.toast(`CEP: ${er.name === 'AbortError' ? 'o serviço demorou a responder' : er.message === 'Failed to fetch' ? 'sem resposta do serviço' : er.message}. Preencha à mão.`, 4500); if (q.isConnected) { q.disabled = false; q.textContent = t; } } };
  };

  // ---------- pedido colado ----------
  const colar = () => {
    const m = janela(C, 'Colar o pedido', '<p class="mini">Cole o e-mail do formulário do site ou a conversa do WhatsApp. A leitura acontece neste aparelho: nada é enviado.</p><button type="button" class="btn sec" data-pcol>Colar o que foi copiado</button><label class="fld"><span>Pedido do cliente</span><textarea id="ptxt" rows="9"></textarea></label>', async () => { const t = m.querySelector('#ptxt').value; if (!cheio(t)) { C.toast('Cole o texto do pedido.'); return false; } ler(t); }, { t: 'Ler o pedido' }), tx = m.querySelector('#ptxt');
    m.querySelector('[data-pcol]').onclick = async () => { let t = ''; try { t = await navigator.clipboard.readText(); } catch { t = ''; } if (cheio(t)) tx.value = t; else { C.toast('O aparelho não deixou colar sozinho. Toque e segure no campo e escolha "Colar".', 4500); tx.focus(); } };
  };
  const ler = (txt, quem = '') => {
    const E = cfg.ler(), p = lerPedido(txt, [E.nome, ...E.engenheiros.map(e => e.nome)].filter(cheio), quem), c = quemPediu(D.clientes.filter(k => !k.arquivado), p), tipoIm = imovelDe(p.imovel, R.TIPOS_ED), cond = tipoIm === 'edificio' || (cheio(p.predio) && /^(síndic|zelador)/.test(p.papel));
    x.leu = { ...p, txt }; x.obs = [p.relato, cheio(p.bairro) && !p.relato.includes(p.bairro) && `Bairro: ${p.bairro}`].filter(cheio).join('\n'); if (p.servico) x.tipo = p.servico;
    x.im = { ...imVazio(), tipo: cond ? 'edificio' : tipoIm, nome: p.predio, endereco: p.endereco, cidade: p.cidade };
    if (c) { escolher(c); if (cheio(p.endereco)) x.ed = R.acharEd(c, x.im)?.id || c.edifs.find(e => R.simples(e.endereco) === R.simples(p.endereco))?.id || '+'; }
    else { x.c = null; x.ed = ''; Object.assign(x, { perfil: cond ? 'cond' : 'pessoa', busca: cond ? p.predio : p.nome, contato: cond ? p.nome : '', papel: PAPEL.find(([re]) => re.test(p.papel))?.[1] || '', telefone: p.telefone, email: p.email, origem: p.rotulos > 3 ? 'Site' : '' }); }
    des(); C.toast(c ? `${R.nomeCli(c)} já está no cadastro.` : !x.busca ? (cond ? 'Falta o nome do condomínio.' : 'Falta o nome do cliente.') : 'Pedido lido. Confira os dados.', 3500);
  };

  // ---------- criar ----------
  const criar = async () => {
    const im = x.im, temIm = ['nome', 'unidade', 'cep', 'endereco', 'cidade'].some(k => cheio(im[k])), dados = () => Object.fromEntries(Object.entries(im).map(([k, v]) => [k, String(v || '').trim()]));
    if (!x.c && !cheio(x.busca)) { C.toast('Escreva o nome do cliente.'); return $('#nbusca').focus(); } if (!x.tipo) return C.toast('Escolha o serviço.');
    const c0 = x.c || R.acharCliente(D.clientes, { nome: x.busca }), pede = c0 ? (x.ed === '+' || !c0.edifs.length) && temIm : x.perfil !== 'cond' && temIm; if (pede && !im.tipo) { C.toast('Escolha o tipo do imóvel.'); return $('#nimv').scrollIntoView({ block: 'center' }); }
    if (c0) { x.c = c0; if (pede) { const e = R.edNova(dados()); c0.edifs.push(e); x.ed = e.id; await db.gravar('clientes', c0); } else if (x.ed === '+') x.ed = ''; }
    else {
      const ct = x.perfil !== 'pessoa' && cheio(x.contato); x.c = R.clienteNovo(x.perfil, { nome: x.busca.trim(), origem: x.origem, ...(ct ? {} : { telefone: x.telefone, email: x.email.trim() }) });
      if (ct) x.c.contatos.push(R.contatoNovo({ nome: x.contato.trim(), papel: x.papel, telefone: x.telefone, email: x.email.trim(), faz: ['laudo', 'aprova'] }));
      if (cheio(x.nome2) || cheio(x.tel2)) x.c.contatos.push(R.contatoNovo({ nome: String(x.nome2 || '').trim() || 'Outro contato', telefone: String(x.tel2 || '').trim(), faz: ['laudo'] }));
      if (x.perfil === 'cond' || pede) { const e = R.edNova(x.perfil === 'cond' ? { ...dados(), tipo: 'edificio', nome: x.c.nome, unidade: '' } : dados()); x.c.edifs.push(e); x.ed = e.id; } else x.ed = '';
      await db.gravar('clientes', x.c);
    }
    const s = G.servicoNovo({ clienteId: x.c.id, edId: x.ed, tipo: x.tipo, obs: x.obs.trim(), origem: x.origem || x.c.origem || '', resp: x.c.cuida || '' }); if (calc?.tipo === x.tipo) { Object.assign(s, calc.dados); s.prop = { area: calc.area || 0, un: Math.round(G.num(calc.un)) || 1 }; } if (vis && (!vis.cli || s.clienteId === vis.cli)) { s.deVisita = vis.id; if (!s.prop && (vis.area > 0 || vis.un > 1)) s.prop = { area: vis.area || 0, un: vis.un || 1 }; } sessionStorage.removeItem('fmm-calc-novo'); await db.gravar('servicos', s); location.replace(`#/s/${s.id}${s.calc ? '/proposta' : ''}`);
  };
  des();
}
