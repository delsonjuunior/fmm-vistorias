// Tela "Usuários": quem entra no app, o que cada pessoa pode abrir e até quando. Antes de liberar, a gestão confere a lista do que a pessoa vai e do que não vai ver.
// As mesmas telas servem aos usuários de uma empresa cliente, abertas pela gestão geral (telaempresas.js). Quem garante cada regra é o servidor (sqlonline.js).
import * as db from './db.js';
import * as cfg from './config.js';
import * as G from './gestao.js';
import * as N from './nuvem.js';
import * as Sc from './sinc.js';
import { acesso, ehGeral } from './acesso.js';
import { DINHEIRO, FUNCOES, GRUPOS_F, MODELOS_F, TIPOS_F, TODOS_TIPOS, funcao, ligar, desligar, modeloDe, cabe, nomesF, resumoF, tiposTxt } from './funcoes.js';
import { esc, campo, chave, chips, escolha, ligarCampos, janela } from './campos.js';
import { plural, listaTxt } from './analise.js';
import { nesta, refazer } from './guarda.js';
import { janelaMensagem } from './cobrar.js';
import { faz } from './telagagenda.js';

export const INFO_USUARIOS = {
  uprazo: ['O prazo de acesso', 'A pessoa usa o app até o fim do dia escolhido.\n- Sete dias antes, o app avisa a pessoa e a lista mostra quem está perto de vencer.\n- Vencido, o app não abre, e nada é apagado: é só renovar.\n- Renovar conta a partir da data que já valia. Se já venceu, conta a partir de hoje.\n- A gestão geral do aplicativo não tem prazo, para ninguém ficar trancado para fora.'],
  utudo: ['Vê o trabalho de todos', 'Vale para clientes, serviços, agenda, tarefas e a lista de laudos.\n- Ligado: a pessoa vê o de toda a equipe.\n- Desligado: vê só o que criou e o que está no nome dela. O resto nem chega ao aparelho.\n- Os laudos com as fotos ficam sempre no aparelho em que foram feitos.'],
  uconvite: ['O convite', 'É o que prova que a pessoa foi liberada por você.\n- Leva um código que vale uma vez, por 7 dias.\n- Com o código e o e-mail ou CPF que você cadastrou, a pessoa cria a própria senha. Ninguém mais fica sabendo qual é.\n- Perdeu ou venceu? Mande outro: o anterior deixa de valer.'],
  ufecha: ['Bloquear, vencer e tirar', 'São três coisas diferentes.\n- Vencido: o app não abre para a pessoa, e nada sai do aparelho dela.\n- Bloqueado: na próxima vez que o aparelho dela falar com a conta, os dados da empresa saem dele. Os laudos feitos lá ficam guardados. Dá para liberar de novo.\n- Tirado da lista: além disso, o e-mail e o CPF ficam livres para outro cadastro. O nome continua no histórico.\n- Aparelho sem internet só fica sabendo quando voltar a se conectar, em até 30 dias.'],
};

const cheio = s => String(s ?? '').trim() !== '', dm = d => G.dataBR(d).slice(0, 5), so = s => String(s || '').replace(/\D/g, ''), prim = n => String(n || '').trim().split(/\s+/)[0] || '';
export const iniciais = t => String(t || '?').trim().split(/\s+/).filter((x, i, l) => !i || i === l.length - 1).map(x => x[0]).join('').toUpperCase();
const AVISA = 7;

// ---------- o prazo ----------
export const PRAZOS = [['', 'Sem prazo'], ['7d', '1 semana'], ['1m', '1 mês'], ['3m', '3 meses'], ['6m', '6 meses'], ['12m', '1 ano'], ['data', 'Outra data']];
export const venceEm = (k, de) => (k === '7d' ? G.maisDias(de, 7) : /^\d+m$/.test(k) ? G.maisMeses(de, parseInt(k, 10)) : '');
export const daqui = (ate, h = G.hojeISO()) => (ate && ate > h ? ate : h);   // de onde a renovação conta
// as escolhas de prazo e a data em que dá. x: { prz, dt }. de: de quando conta. Devolve a data, ou vazio sem prazo
export const dataPrazo = (x, de) => (x.prz === 'data' ? x.dt || '' : venceEm(x.prz, de));
export const htmlPrazo = (x, de, extra = '') => `${chips(x, 'prz', 'Prazo', PRAZOS, true)}${x.prz === 'data' ? campo(x, 'dt', 'Vale até', `min="${G.hojeISO()}"`, 'date') : ''}<p class="mini" data-przt role="status">${txtPrazo(x, de)}</p>${extra}`;
export const txtPrazo = (x, de) => { const d = dataPrazo(x, de); return x.prz === 'data' && !d ? 'Escolha a data.' : d ? `Vale até ${G.dataBR(d)}, inclusive.` : 'Vale até alguém da gestão bloquear.'; };
export const erroPrazo = (x, de) => { const d = dataPrazo(x, de); return x.prz !== 'data' ? '' : !d ? 'Escolha a data do prazo.' : d < G.hojeISO() ? 'A data do prazo já passou.' : ''; };

// ---------- cada pessoa, em palavras ----------
// a situação: ok, al (pede atenção) ou at (fechado)
export function estadoDe(p, h = G.hojeISO()) {
  if (!p.ativo) return ['at', 'Acesso bloqueado']; if (p.ate && p.ate < h) return ['at', `Venceu em ${G.dataBR(p.ate)}`];
  if (!p.tem) return p.convite && Date.parse(p.convite) > Date.now() ? ['al', `Ainda não entrou. O convite vale até ${dm(G.iso(new Date(p.convite)))}`] : ['al', 'Ainda não entrou, e o convite venceu'];
  if (!p.ate) return ['ok', 'Sem prazo']; const n = G.entre(h, p.ate); return n > AVISA ? ['ok', `Até ${G.dataBR(p.ate)}`] : ['al', n ? `Vence em ${plural(n, 'dia', 'dias')}, em ${dm(p.ate)}` : 'Vence hoje'];
}
const nF = l => l.filter(k => funcao(k)).length;
export const papelTxt = p => (p.geral ? 'Gestão geral do aplicativo' : p.gestao ? 'Gestão da conta' : modeloDe(p.funcoes || [], p.tudo)?.t || plural(nF(p.funcoes || []), 'função liberada', 'funções liberadas'));
export const loginTxt = p => [p.email, p.docv && `${docNome(p.docv)} ${p.docv}`].filter(Boolean);
const docNome = d => (String(d).includes('/') ? 'CNPJ' : 'CPF');
// o que a pessoa pode, em grupos. A mesma lista aparece na conferência, na ficha e em "Minha conta"
export function htmlPode(p, limite = null) {
  if (p.geral) return '<p>Tudo, mais os usuários e as empresas clientes.</p>'; if (p.gestao) return '<p>Tudo o que a empresa tem, mais os usuários dela.</p>';
  const r = resumoF(p.funcoes || [], limite), t = tiposTxt(p.funcoes || []);
  return `<dl class="us-p">${r.pode.map(([g, l]) => `<div><dt>${esc(g)}</dt><dd>${esc(nomesF(l))}</dd></div>`).join('') || '<div><dd>Nenhuma função.</dd></div>'}${t ? `<div><dt>Tipos de laudo</dt><dd>${esc(t.replace(/^todos os tipos de laudo$/, 'todos'))}</dd></div>` : ''}<div><dt>Trabalho</dt><dd>${p.tudo ? 'vê o de todos' : 'só o que a pessoa criou e o que está no nome dela'}</dd></div></dl>`;
}
const htmlNao = (p, limite) => { const r = resumoF(p.funcoes || [], limite); return p.gestao || p.geral || !r.nao.length ? '' : `<p>${esc(nomesF(r.nao))}</p>`; };

// ---------- onde: a própria empresa ou uma cliente ----------
// { id (null: a própria), nome, casa, limite (funções do plano), max (pessoas do plano), ate, base (endereço das telas), volta, lista }
let C = null, O = null, R = null; const listas = new Map(), lidas = new Map(), CHR = 'fmm-usuario';
async function minha() { const S = await Sc.situacao(), e = S.empresa || acesso()?.empresa || {}; return { id: null, nome: e.nome || '', casa: !!e.casa, limite: e.funcoes || null, max: e.pessoas || 0, ate: e.ate || '', base: '#/usuarios', volta: '#/empresa', lista: S.equipe || [] }; }
async function guardarLista(l) { lidas.set(O.id, Date.now()); listas.set(O.id, l); O.lista = l; if (O.id === null) await Sc.guardarEquipe(l); }
async function buscar() { const era = JSON.stringify(O.lista), o = O, r = await N.pedir('fmm_equipe', { p_empresa: o.id }); if (O !== o) return false; await guardarLista(r.equipe); return JSON.stringify(r.equipe) !== era; }
async function gravar(id, dados) { const r = await N.pedir('fmm_pessoa', { p_id: id || null, p_dados: dados, p_empresa: O.id }); await guardarLista(r.equipe); return r; }
const vivos = () => O.lista.filter(p => !p.saiu), souEu = p => p.id === acesso()?.id, posso = p => !souEu(p) && (!p.geral || ehGeral());
const daEquipe = id => (O?.id === null && id ? cfg.ler().engenheiros.find(e => e.id === id) : null);

export async function telaUsuarios(ctx, sub = '', arg = '', onde = null) {
  const vale = nesta(); C = ctx; const o = onde ? { ...onde, lista: listas.get(onde.id) || onde.lista || [] } : await minha(); if (!vale()) return undefined; O = o; scrollTo(0, 0);
  const re = refazer(() => telaUsuarios(C, sub, arg, onde)), velha = Date.now() - (lidas.get(O.id) || 0) > 20000;
  if (sub === 'novo') return formulario(null, 'novo'); if (sub === 'historico') return historico();
  if (sub) { const p = vivos().find(x => x.id === sub); if (p && ['acesso', 'dados'].includes(arg)) return formulario(p, arg); if (p) ficha(p, re); else if (!velha) return semPessoa(); else C.app.innerHTML = `${C.topo('Usuário', O.base)}<main class="pad gest"><div class="gerando"><div class="spin"></div></div></main>`; } else lista(re);
  if (velha) buscar().then(mudou => { if ((mudou || !O.lista.length || (sub && !vivos().some(x => x.id === sub))) && vale()) re(); }).catch(e => { if (!e.k) console.error(e); lidas.set(O.id, Date.now()); if (!vale()) return; if (sub && !vivos().some(x => x.id === sub)) return void re(); const a = C.app.querySelector('[data-rede]'); if (a) a.innerHTML = `<p class="aviso neutro">${e.k === 'rede' ? 'Sem internet: esta é a última lista recebida. Para mudar alguma coisa, o aparelho precisa estar conectado.' : esc(e.message)}</p>`; });
  return undefined;
}
const semPessoa = () => { C.app.innerHTML = `${C.topo('Usuário', O.base)}<main class="pad gest"><section class="cx"><h2>Não está mais na lista</h2><p>O acesso desta pessoa foi tirado. O nome continua no histórico.</p><a class="btn sec" href="${O.base}">Ver os usuários</a></section></main>`; };

// ---------- a lista ----------
let filtro = '', busca = '';
const linha = p => { const [c, t] = estadoDe(p), v = p.visto ? `, usou ${faz(p.visto)}` : ''; return `<button type="button" data-us="${p.id}"><span class="av p">${esc(iniciais(p.nome || p.email))}</span><span><b>${esc(p.nome || p.email)}</b><small>${esc(papelTxt(p))}${souEu(p) ? ' (você)' : ''}</small><small${c === 'ok' ? '' : ' class="al"'}>${esc(t)}${c === 'ok' ? esc(v) : ''}</small></span><i aria-hidden="true">›</i></button>`; };
export const htmlLista = l => `<div class="pes us-l">${l.map(linha).join('')}</div>`;
export const ligarLista = (cx, base) => cx.querySelectorAll('[data-us]').forEach(b => { b.onclick = () => { location.hash = `${base}/${b.dataset.us}`; }; });
function lista(re) {
  const l = vivos(), n = k => l.filter(p => estadoDe(p)[0] === k).length, com = l.filter(p => p.ativo).length, muitos = l.length > 6, G2 = [['', `Todos ${l.length}`], ['ok', `Em dia ${n('ok')}`], ['al', `Pedem atenção ${n('al')}`], ['at', `Fechados ${n('at')}`]].filter(([k], i) => !i || n(k));
  const limpa = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), passa = p => (!filtro || estadoDe(p)[0] === filtro) && (!busca || limpa(`${p.nome} ${p.email}`).includes(limpa(busca)));
  C.app.innerHTML = `${C.topo('Usuários', O.volta)}<main class="pad gest us">${O.id ? `<p class="mini">Usuários da <b>${esc(O.nome)}</b></p>` : ''}<div data-rede></div>
    <a class="btn prim grande" href="${O.base}/novo">+ Novo usuário</a>
    ${muitos ? `<label class="fld us-b"><span>Procurar</span><input type="search" id="usb" value="${esc(busca)}" autocomplete="off"></label>${G2.length > 2 ? `<div class="chips">${G2.map(([k, t]) => `<button type="button" class="chip ${filtro === k ? 'on' : ''}" aria-pressed="${filtro === k}" data-ff="${k}">${t}</button>`).join('')}</div>` : ''}` : ''}
    <section class="cx"><div class="como-marcar"><h2>${plural(com, 'pessoa com acesso', 'pessoas com acesso')}</h2>${C.btnI('ufecha')}</div>${O.max ? `<p class="mini">O plano permite até ${plural(O.max, 'pessoa', 'pessoas')}.</p>` : ''}<div data-l></div></section>
    <a class="btn link" href="${O.base}/historico">Histórico: quem liberou o quê, e quando</a></main>`;
  const por = () => { const x = muitos ? l.filter(passa) : l, cx = C.app.querySelector('[data-l]'); cx.innerHTML = x.length ? htmlLista(x) : `<p class="vazio">${l.length ? 'Ninguém com esse filtro.' : 'Buscando a lista…'}</p>`; ligarLista(cx, O.base); }; por();
  C.app.querySelectorAll('[data-ff]').forEach(b => { b.onclick = () => { filtro = b.dataset.ff; re(); }; }); const i = C.app.querySelector('#usb'); if (i) i.oninput = () => { busca = i.value; por(); };
}

// ---------- uma pessoa ----------
function ficha(p, re) {
  const [c, t] = estadoDe(p), eu = souEu(p), e = daEquipe(p.eng), pode = posso(p), n = esc(prim(p.nome) || 'a pessoa'), venceu = p.ate && p.ate < G.hojeISO();
  const b = (k, a, s, cl = 'sec') => `<button type="button" class="btn ${cl}" data-fz="${k}">${a}<small>${s}</small></button>`;
  C.app.innerHTML = `${C.topo('Usuário', O.base)}<main class="pad gest us"><div data-rede></div><section class="cx"><div class="us-t"><span class="av p">${esc(iniciais(p.nome || p.email))}</span><div><h2>${esc(p.nome || p.email)}</h2><p class="mini">${esc(papelTxt(p))}${O.id ? `, ${esc(O.nome)}` : ''}</p></div></div>
    ${c === 'ok' ? '' : `<p class="aviso ${c === 'al' ? 'neutro' : ''}">${esc(t)}.</p>`}<dl class="dia-f">${[['Entra com', loginTxt(p).join(' ou ')], ['Prazo', p.ate ? `até ${G.dataBR(p.ate)}` : 'sem prazo'], ['Último uso', p.visto ? faz(p.visto).replace(/^às/, 'hoje, às') : 'ainda não entrou'], ['Na equipe', O.id === null ? e?.nome || 'não aparece' : '']].filter(x => cheio(x[1])).map(([r, v]) => `<div><dt>${r}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></section>
    <section class="cx"><h2>O que pode usar</h2>${htmlPode(p, O.limite)}${p.gestao ? '' : `<h3>Não vê</h3>${htmlNao(p, O.limite) || '<p>Vê todas as funções.</p>'}`}${pode ? `<a class="btn sec" href="${O.base}/${p.id}/acesso">Mudar o que pode usar</a>` : ''}</section>
    ${eu ? '<section class="cx"><h2>Este é o seu usuário</h2><p>Ninguém muda o próprio acesso: quem faz isso é outra pessoa da gestão. O seu e-mail, o seu CPF e a sua senha ficam em Minha conta.</p><a class="btn sec" href="#/conta">Abrir a minha conta</a></section>'
    : !pode ? '<section class="cx"><p>Só quem é da gestão geral do aplicativo muda este acesso.</p></section>'
    : `<section class="cx"><div class="como-marcar"><h2>Cuidar do acesso</h2>${C.btnI('ufecha')}</div><div class="us-a">${p.ativo ? `${p.geral ? '' : b('renovar', venceu ? 'Renovar o acesso' : p.ate ? 'Renovar ou mudar o prazo' : 'Pôr um prazo', p.ate ? `${venceu ? 'venceu' : 'vale até'} ${venceu ? 'em ' : ''}${G.dataBR(p.ate)}` : 'hoje, sem prazo', venceu ? 'prim' : 'sec')}${p.tem ? b('senha', 'Criar um código para senha nova', `quando ${n} esquecer a senha`) : b('convite', 'Mandar o convite', 'cria um código novo, que vale 7 dias', 'prim')}` : b('liberar', 'Liberar de novo', 'você confere antes o que a pessoa vai ver', 'prim')}
      <a class="btn sec" href="${O.base}/${p.id}/dados">Corrigir nome, e-mail ou CPF<small>o que a pessoa usa para entrar</small></a>${p.ativo ? b('bloquear', 'Bloquear o acesso', 'os dados da empresa saem do aparelho dela', 'perigo') : ''}${b('tirar', 'Tirar da lista', 'para quem não trabalha mais com a empresa', 'perigo')}</div></section>`}
    <details class="mais" id="ushi"><summary>Histórico deste usuário</summary><div data-hi><div class="gerando"><div class="spin"></div></div></div></details></main>`;
  const hi = C.app.querySelector('#ushi'); hi.ontoggle = async () => { if (!hi.open || hi.dataset.ok) return; hi.dataset.ok = 1; hi.querySelector('[data-hi]').innerHTML = await htmlHist(p.id); };
  const F = { renovar: () => janelaRenovar(p, re), liberar: () => conferir({ ...p, ativo: true }, p, async () => { await gravar(p.id, { ativo: true }); C.toast('Acesso liberado de novo.', 3000); if (!p.tem) return convidar(p, false); return re(); }), convite: () => convidar(p, false),
    senha: () => C.confirmar(`Criar um código para ${prim(p.nome) || 'a pessoa'} fazer uma senha nova? A senha atual deixa de valer agora, e o app pede para entrar de novo em todos os aparelhos dela. Nenhum dado se perde.`, 'Criar o código', () => convidar(p, true)),
    bloquear: () => C.confirmar(`Bloquear o acesso de ${p.nome || p.email}? Na próxima vez que o aparelho falar com a conta, os dados da empresa saem dele. Os laudos feitos lá continuam guardados. Você pode liberar de novo quando quiser.`, 'Bloquear', () => faz1(() => gravar(p.id, { ativo: false }), 'Acesso bloqueado.', re)),
    tirar: () => C.confirmar(`Tirar ${p.nome || p.email} da lista de vez? O acesso termina, e o e-mail e o CPF ficam livres para outro cadastro. O que a pessoa fez continua com a empresa.`, 'Tirar da lista', () => faz1(async () => { const r = await N.pedir('fmm_tirar', { p_id: p.id }); await guardarLista(r.equipe); }, 'Usuário tirado da lista.', () => { location.hash = O.base; })) };
  C.app.querySelectorAll('[data-fz]').forEach(x => { x.onclick = () => F[x.dataset.fz](); });
}
async function faz1(f, ok, depois) { try { await f(); C.toast(ok, 3000); depois(); } catch (e) { if (!e.k) console.error(e); C.toast(e.message, 6000); } }
// um código novo. O anterior deixa de valer
async function convidar(p, senha) { try { const r = await N.pedir('fmm_codigo_novo', { p_id: p.id }); await guardarLista(r.equipe); janelaConvite(p, r.codigo, senha); } catch (e) { if (!e.k) console.error(e); C.toast(e.message, 6000); } }

function janelaRenovar(p, re) {
  const h = G.hojeISO(), de = daqui(p.ate, h), x = { prz: p.ate ? '1m' : '', dt: '' }; let er = '', m = null;
  const por = () => { const cx = m.querySelector('.form'); cx.innerHTML = `<p class="mini">${p.ate ? (p.ate < h ? `Venceu em ${G.dataBR(p.ate)}. A renovação conta a partir de hoje.` : `Vale até ${G.dataBR(p.ate)}. A renovação conta a partir dessa data.`) : 'Hoje, sem prazo. O prazo conta a partir de hoje.'}</p>${htmlPrazo(x, de)}${O.ate ? `<p class="mini">O acesso da empresa vai até ${G.dataBR(O.ate)}: vale o que vencer primeiro.</p>` : ''}<div data-er role="alert">${er ? `<p class="aviso">${esc(er)}</p>` : ''}</div>`; ligarCampos(cx, x, () => { cx.querySelector('[data-przt]').innerHTML = txtPrazo(x, de); }, () => { er = ''; por(); }); };
  m = janela(C, `Prazo de ${prim(p.nome) || 'acesso'}`, '', async () => { er = erroPrazo(x, de); if (!er) try { await gravar(p.id, { ate: dataPrazo(x, de) }); } catch (e) { er = e.message; } if (er) { por(); return false; } const d = dataPrazo(x, de); C.toast(d ? `Acesso até ${G.dataBR(d)}.` : 'Acesso sem prazo.', 3500); re(); return true; }, { t: 'Gravar o prazo' }); por();
}

// ---------- as chaves das funções ----------
// servem ao acesso de uma pessoa e ao plano de uma empresa cliente. x.funcoes: o que está ligado. limite: só o que o plano tem. geral: no plano, a palavra "pessoa" não cabe
const temK = (limite, k) => !limite || limite.includes(k), tiposDe = limite => TIPOS_F.filter(t => temK(limite, TODOS_TIPOS) || temK(limite, t.k));
export const htmlChaves = (limite, geral = false) => GRUPOS_F.map(([g, t]) => { const l = FUNCOES.filter(f => f.g === g && temK(limite, f.k)); return l.length ? `<h3>${t}</h3><div class="chaves">${l.map(f => `<label class="chave"><span><b>${f.t}</b><small>${f.s}</small></span><input type="checkbox" role="switch" data-fn="${f.k}"><i></i></label>`).join('')}${g === 'laudo' ? `<label class="chave" data-tt><span><b>Todos os tipos de laudo</b><small>desligada: você escolhe quais ${geral ? 'entram no plano' : 'a pessoa pode começar'}</small></span><input type="checkbox" role="switch" data-fn="${TODOS_TIPOS}"><i></i></label>` : ''}</div>${g === 'laudo' ? `<div class="us-tp" data-tl>${tiposDe(limite).map(x => `<label class="chk"><input type="checkbox" data-fn="${x.k}"><span>${esc(x.t)}</span></label>`).join('')}</div>` : ''}` : ''; }).join('');
export function pintarChaves(cx, x, limite) {
  cx.querySelectorAll('[data-fn]').forEach(i => { i.checked = x.funcoes.includes(i.dataset.fn); }); const l = x.funcoes.includes('laudos'), tt = cx.querySelector('[data-tt]'), tl = cx.querySelector('[data-tl]');
  if (tt) tt.hidden = !l || !temK(limite, TODOS_TIPOS); if (tl) tl.hidden = !l || x.funcoes.includes(TODOS_TIPOS);
}
export const ligarChaves = (cx, x, limite, depois) => cx.querySelectorAll('[data-fn]').forEach(i => { i.onchange = () => {
  const k = i.dataset.fn, tp = tiposDe(limite).map(t => t.k), tinha = x.funcoes.includes('laudos'); if (k === TODOS_TIPOS) x.funcoes = i.checked ? [...x.funcoes.filter(y => !y.startsWith('t-')), k] : [...x.funcoes.filter(y => y !== k), ...tp]; else x.funcoes = cabe(i.checked ? ligar(x.funcoes, k) : desligar(x.funcoes, k), limite);
  if (!tinha && x.funcoes.includes('laudos') && !temK(limite, TODOS_TIPOS)) x.funcoes = [...new Set([...x.funcoes, ...tp])]; depois();
}; });
export const erroChaves = l => (!nF(l) ? 'Ligue pelo menos uma função.' : l.includes('laudos') && !l.some(k => k.startsWith('t-')) ? 'Escolha pelo menos um tipo de laudo.' : '');

// ---------- incluir ou mudar ----------
// R: o que está sendo preenchido. Fica guardado nesta janela até terminar, para um toque errado em "voltar" não perder nada
const chaveR = (p, parte) => `${O.id || ''}|${p?.id || ''}|${parte}`, guardaR = () => { try { sessionStorage.setItem(CHR, JSON.stringify(R)); } catch { /* sem espaço: vale até fechar a tela */ } }, largaR = () => { R = null; sessionStorage.removeItem(CHR); };
// na lista da equipe, "Incluir em Usuários" já leva quem é a pessoa
export const novoDe = e => { R = null; try { sessionStorage.setItem(CHR, JSON.stringify({ de: '||novo', nome: e.nome || '', email: e.email || '', doc: '', tipo: 'usuario', eng: e.id, prz: '', dt: '', tudo: false, funcoes: [] })); } catch { /* sem espaço: a tela abre em branco */ } };
function abrirR(p, parte) {
  const de = chaveR(p, parte); if (R?.de !== de) { let g = null; try { g = JSON.parse(sessionStorage.getItem(CHR)); } catch { /* ilegível: começa de novo */ } R = g?.de === de ? g : { de, nome: p?.nome || '', email: p?.email || '', doc: '', tipo: p?.geral ? 'geral' : p?.gestao ? 'gestao' : 'usuario', eng: p ? p.eng || '' : O.id === null ? 'novo' : '', prz: '', dt: '', tudo: !!p?.tudo && !p?.gestao, funcoes: p?.gestao ? [] : cabe(p?.funcoes || [], O.limite) }; }
}
const TIPO = { usuario: ['Usuário', 'Abre só o que você ligar aqui embaixo.'], gestao: ['Gestão da conta', 'Vê e muda tudo da empresa, inclusive os valores, e cuida dos usuários.'], geral: ['Gestão geral', 'Tudo isso, mais as empresas clientes. É o seu tipo de acesso, e não tem prazo.'] };
function formulario(p, parte) {
  abrirR(p, parte); const novo = parte === 'novo', dados = parte !== 'acesso', func = parte !== 'dados', h = G.hojeISO(), E = cfg.ler(), na = O.id === null ? E.engenheiros.filter(e => cheio(e.nome) && (e.id === p?.eng || !vivos().some(y => y.eng === e.id))) : [], pai = p ? `${O.base}/${p.id}` : O.base;
  const mods = MODELOS_F.map(m => ({ ...m, f: cabe(m.f, O.limite) })).filter(m => m.f.some(k => funcao(k)));
  C.app.innerHTML = `${C.topo(novo ? 'Novo usuário' : dados ? 'Corrigir os dados' : 'O que pode usar', pai)}<main class="pad gest us"><p class="mini">${novo ? `Preencha, confira o que a pessoa vai ver e só então libere${O.id ? `. Empresa: <b>${esc(O.nome)}</b>` : ''}.` : `<b>${esc(p.nome || p.email)}</b>`}</p>
    ${dados ? `<section class="cx form" id="usd"><h2>Quem é</h2>${O.id === null ? `${escolha(R, 'eng', 'Na equipe', [...(novo ? [['novo', 'Incluir com este nome']] : []), ...na.map(e => [e.id, e.nome]), ['', 'Não aparece na equipe']])}<p class="mini">A equipe é a lista de quem pode receber serviços e tarefas. É por ela que o app sabe o que é de cada um.</p>` : ''}${campo(R, 'nome', 'Nome')}${campo(R, 'email', 'E-mail', 'autocapitalize="none" autocomplete="off" spellcheck="false"', 'email')}
      <label class="fld"><span>CPF ou CNPJ</span><input data-f="doc" value="${esc(R.doc)}" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="${p?.docv ? esc(p.docv) : '000.000.000-00'}"></label><p class="mini">${p?.docv ? 'Em branco, o CPF ou CNPJ continua o mesmo. ' : ''}Basta um dos dois: é com ele que a pessoa entra. Do CPF, a conta guarda só uma marca e os números do meio.</p></section>` : ''}
    ${func ? `<section class="cx form"><h2>Tipo de usuário</h2><div class="chips" role="group" aria-label="Tipo de usuário">${['usuario', 'gestao', ...(O.casa && ehGeral() ? ['geral'] : [])].map(k => `<button type="button" class="chip" data-tp="${k}">${TIPO[k][0]}</button>`).join('')}</div><p class="mini" data-tpt></p></section>` : ''}
    ${novo ? `<section class="cx form" data-s="prz"><div class="como-marcar"><h2>Até quando</h2>${C.btnI('uprazo')}</div><div data-prz></div></section>` : ''}
    ${func ? `<section class="cx form" data-s="fn"><h2>O que vai poder usar</h2><p class="mini">Comece por um modelo e ajuste, ou ligue uma por uma.</p><div class="chips" role="group" aria-label="Modelos">${mods.map(m => `<button type="button" class="chip" data-mo="${m.k}">${esc(m.t)}</button>`).join('')}</div><p class="mini" data-mot></p>${htmlChaves(O.limite)}
      <div class="como-marcar"><h3>De quem é o trabalho que aparece</h3>${C.btnI('utudo')}</div><div class="chaves">${chave(R, 'tudo', 'Vê o trabalho de todos', 'desligada: só o que a pessoa criou e o que está no nome dela')}</div></section>` : ''}
    <div data-er role="alert"></div><button type="button" class="btn prim grande" id="usok">${novo ? 'Conferir antes de liberar' : func ? 'Conferir a mudança' : 'Gravar'}</button></main>`;
  const q = s => C.app.querySelector(s), qs = s => C.app.querySelectorAll(s), erro = t => { q('[data-er]').innerHTML = t ? `<p class="aviso">${esc(t)}</p>` : ''; if (t) q('[data-er]').scrollIntoView({ block: 'nearest' }); };
  // acerta as chaves e os textos sem desenhar a tela de novo: a pessoa continua onde estava
  const pintar = () => {
    guardaR(); erro(''); qs('[data-tp]').forEach(b => { const on = b.dataset.tp === R.tipo; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); if (q('[data-tpt]')) q('[data-tpt]').textContent = TIPO[R.tipo][1];
    const fn = q('[data-s="fn"]'), pr = q('[data-s="prz"]'); if (fn) fn.hidden = R.tipo !== 'usuario'; if (pr) pr.hidden = R.tipo === 'geral'; if (!fn) return;
    pintarChaves(fn, R, O.limite); q('[data-f="tudo"]').checked = R.tudo; const m = mods.find(x => x.tudo === R.tudo && x.f.length === R.funcoes.length && x.f.every(k => R.funcoes.includes(k))); qs('[data-mo]').forEach(b => { const on = b.dataset.mo === m?.k; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); q('[data-mot]').textContent = m ? m.s : R.funcoes.length ? 'Escolha feita por você.' : 'Nada ligado ainda.';
  };
  if (dados) ligarCampos(q('#usd'), R, () => { guardaR(); erro(''); }, k => {
    if (k === 'eng') { const e = na.find(y => y.id === R.eng); if (e && novo) { if (!cheio(R.nome)) R.nome = e.nome; if (!cheio(R.email)) R.email = e.email || ''; guardaR(); formulario(p, parte); } }
    if (k === 'nome' && novo && R.eng === 'novo') { const e = na.find(y => y.nome.trim().toLowerCase() === R.nome.trim().toLowerCase()); if (e) { R.eng = e.id; q('[data-f="eng"]').value = e.id; guardaR(); } }   // já estava na equipe: usa o mesmo cadastro
    if (k === 'doc') { const v = R.doc.trim(); if (/^[\d.\-/\s]+$/.test(v) && [11, 14].includes(so(v).length)) { R.doc = C.mascaraDoc(v); q('[data-f="doc"]').value = R.doc; guardaR(); } }
  });
  qs('[data-tp]').forEach(b => { b.onclick = () => { R.tipo = b.dataset.tp; pintar(); }; }); qs('[data-mo]').forEach(b => { b.onclick = () => { const m = mods.find(x => x.k === b.dataset.mo); R.funcoes = [...m.f]; R.tudo = m.tudo; pintar(); }; });
  if (func) ligarChaves(q('[data-s="fn"]'), R, O.limite, pintar); if (func) q('[data-f="tudo"]').onchange = e => { R.tudo = e.target.checked; pintar(); };
  const porPrazo = () => { const cx = q('[data-prz]'); if (!cx) return; cx.innerHTML = htmlPrazo(R, h, O.ate ? `<p class="mini">O acesso da empresa vai até ${G.dataBR(O.ate)}: vale o que vencer primeiro.</p>` : ''); ligarCampos(cx, R, () => { guardaR(); cx.querySelector('[data-przt]').innerHTML = txtPrazo(R, h); }, () => { guardaR(); erro(''); porPrazo(); }); };
  porPrazo(); pintar();
  q('#usok').onclick = async () => {
    const f = (dados && erroDados(p)) || (novo && R.tipo !== 'geral' && erroPrazo(R, h)) || (func && erroFuncoes()); if (f) return erro(f);
    const d = { ...(dados ? { nome: R.nome.trim(), email: R.email.trim().toLowerCase(), ...(cheio(R.doc) ? { doc: R.doc.trim() } : {}) } : {}), ...(func ? { ...(O.casa && ehGeral() ? { geral: R.tipo === 'geral' } : {}), gestao: R.tipo !== 'usuario', tudo: R.tipo !== 'usuario' || R.tudo, funcoes: R.tipo === 'usuario' ? R.funcoes : [] } : {}), ...(novo ? { ate: R.tipo === 'geral' ? '' : dataPrazo(R, h) } : {}) };
    if (!func) { const b = q('#usok'); b.disabled = true; try { await gravar(p.id, { ...d, ...(O.id === null ? { eng: R.eng } : {}) }); largaR(); C.toast('Gravado.', 2500); location.hash = pai; } catch (e) { b.disabled = false; erro(e.message); } return undefined; }
    const eng = novo && O.id === null ? (R.eng === 'novo' ? db.uid() : R.eng) : null, depois = { ...(p || {}), ...d, docv: cheio(R.doc) ? R.doc : p?.docv || '', ativo: true };
    return conferir(depois, p, async () => {
      const r = await gravar(p?.id, { ...d, ...(eng === null ? {} : { eng }) }); if (novo && R.eng === 'novo' && eng) { const X = cfg.ler(); X.engenheiros.push({ id: eng, nome: d.nome, titulo: '', crea: '', email: d.email, assinaturaId: null }); cfg.salvar(X); }
      largaR(); if (!novo) { C.toast('Acesso atualizado.', 3000); location.hash = pai; return; } history.replaceState(null, '', O.base); janelaConvite({ ...depois, id: r.id }, r.codigo, false);
    });
  };
  return undefined;
}
function erroDados(p) {
  const n = so(R.doc), m = R.email.trim(); if (!cheio(R.nome)) return 'Escreva o nome da pessoa.'; if (!m && !cheio(R.doc) && !p?.docv) return 'Preencha o e-mail ou o CPF: é com ele que a pessoa entra.';
  if (m && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m)) return 'Confira o e-mail.'; if (cheio(R.doc) && !(C.docValido(R.doc) || (/[A-Z]/i.test(R.doc) && /^[0-9A-Z]{12}\d\d$/.test(R.doc.toUpperCase().replace(/[^0-9A-Z]/g, ''))))) return `Confira o ${n.length > 11 ? 'CNPJ' : 'CPF'}: ${[11, 14].includes(n.length) ? 'os dígitos não conferem' : 'faltam ou sobram números'}.`;
  const o = vivos().find(x => x.id !== p?.id && m && x.email === m.toLowerCase()); return o ? `Este e-mail já é o login de ${o.nome}.` : '';
}
const erroFuncoes = () => (R.tipo === 'usuario' ? erroChaves(R.funcoes) : '');

// as funções que mudaram, na ordem da lista. Os tipos de laudo vêm num item só, e saem quando a mudança é na própria função dos laudos
const mudou = (ks, l) => { const t = ks.filter(k => k.startsWith('t-')), laudos = ks.includes('laudos'); return [...FUNCOES.filter(f => ks.includes(f.k)).map(f => (f.k === 'laudos' && l ? `${f.t}: ${tiposTxt(l)}` : f.t)), ...(laudos || !t.length ? [] : [t.includes(TODOS_TIPOS) ? 'Todos os tipos de laudo' : `${t.length === 1 ? 'Tipo' : 'Tipos'} de laudo: ${TIPOS_F.filter(x => t.includes(x.k)).map(x => x.t).join(', ')}`])]; };

// ---------- confira antes de liberar ----------
const VALOR = { precos: 'o preço dos serviços e as propostas', financeiro: 'o que a empresa recebe, paga e tem para cobrar', caixa: 'o saldo, as metas, os impostos e as contas fixas' };
// p: como vai ficar. era: como está hoje, ou nada quando é uma pessoa nova. libera(): grava. Só fecha se der certo
function conferir(p, era, libera) {
  const nova = !era || !era.ativo, din = p.gestao ? [] : DINHEIRO.filter(k => p.funcoes.includes(k)), fs = x => (x.gestao ? cabe([...FUNCOES.map(f => f.k), TODOS_TIPOS], O.limite) : x.funcoes || []);
  const ganha = nova ? [] : mudou(fs(p).filter(k => !fs(era).includes(k) && !(k.startsWith('t-') && fs(era).includes(TODOS_TIPOS))), fs(p)), perde = nova ? [] : mudou(fs(era).filter(k => !fs(p).includes(k) && !(k.startsWith('t-') && fs(p).includes(TODOS_TIPOS)) && k !== TODOS_TIPOS)), menosTipos = !nova && fs(era).includes(TODOS_TIPOS) && fs(p).includes('laudos') && !fs(p).includes(TODOS_TIPOS), ve = !nova && !!p.tudo !== !!era.tudo, papel = !nova && papelBase(p) !== papelBase(era);
  if (!nova && !ganha.length && !perde.length && !menosTipos && !ve && !papel) return C.toast('Nada mudou no acesso.', 3000);
  const al = [p.geral && (nova || !era.geral) && '<b>Gestão geral do aplicativo.</b> A pessoa vê e muda tudo, cuida das empresas clientes e pode bloquear qualquer usuário, inclusive você. Este acesso não vence.', !p.geral && p.gestao && (nova || !era.gestao) && '<b>Gestão da conta.</b> A pessoa vê e muda tudo da empresa, inclusive os valores, e pode liberar e bloquear usuários.', din.length && `<b>Inclui dinheiro.</b> A pessoa vai ver ${esc(listaTxt(din.map(k => VALOR[k])))}.`].filter(Boolean);
  const nao = htmlNao(p, O.limite), l = (t, x) => (x.length ? `<h3>${t}</h3><ul class="us-m">${x.map(y => `<li>${esc(y)}</li>`).join('')}</ul>` : ''); let er = '';
  const m = janela(C, nova ? 'Confira antes de liberar' : 'Confira a mudança', `<div class="us-t"><span class="av p">${esc(iniciais(p.nome || p.email))}</span><div><b>${esc(p.nome || p.email)}</b><small>${esc(p.geral || p.gestao ? papelTxt(p) : 'Usuário')}</small></div></div>
    <dl class="dia-f"><div><dt>Entra com</dt><dd>${esc(loginTxt(p).join(' ou '))}</dd></div><div><dt>Prazo</dt><dd>${p.ate ? `até ${G.dataBR(p.ate)}, inclusive${p.ate < G.hojeISO() ? ' (já venceu: renove depois de liberar)' : ''}` : 'sem prazo'}</dd></div></dl>${al.map(t => `<p class="aviso">${t}</p>`).join('')}
    ${nova ? `<h3>Vai poder usar</h3>${htmlPode(p, O.limite)}${nao ? `<h3>Não vai ver</h3>${nao}` : ''}` : `${papel ? `<p>Era <b>${esc(papelBase(era))}</b> e passa a ser <b>${esc(papelBase(p))}</b>.</p>` : ''}${l('Passa a poder', [...ganha, ...(ve && p.tudo ? ['Ver o trabalho de todos'] : [])])}${l('Deixa de poder', [...perde, ...(menosTipos ? [`Começar qualquer tipo de laudo: fica só ${tiposTxt(p.funcoes)}`] : []), ...(ve && !p.tudo ? ['Ver o trabalho de todos: fica só o que é da própria pessoa'] : [])])}${perde.length || (ve && !p.tudo) ? '<p class="mini">O que a pessoa deixa de ver sai do aparelho dela na próxima conversa com a conta.</p>' : ''}`}<div data-er role="alert"></div>`, async () => {
    try { await libera(); return true; } catch (e) { if (!e.k) console.error(e); er = e.message; const x = m.querySelector('[data-er]'); x.innerHTML = `<p class="aviso">${esc(er)}</p>`; x.scrollIntoView({ block: 'nearest' }); return false; }
  }, { t: nova ? 'Liberar o acesso' : 'Confirmar a mudança', nao: 'Voltar e ajustar' }); m.classList.add('us-conf'); return m;
}
const papelBase = p => (p.geral ? 'Gestão geral' : p.gestao ? 'Gestão da conta' : 'Usuário');

// ---------- o convite ----------
export function textoConvite(p, cod, senha, emp, c = N.conta()) {
  const n = prim(p.nome), com = p.email && p.docv ? 'o seu e-mail ou o seu CPF' : p.email ? `o e-mail ${p.email}` : `o seu ${docNome(p.docv)}`;
  return `Olá${n ? `, ${n}` : ''}!\n\n${senha ? `Este é o código para você criar uma senha nova no aplicativo da ${emp}.` : `O seu acesso ao aplicativo da ${emp} foi liberado${p.ate ? ` até ${G.dataBR(p.ate)}` : ''}.`}\n\n1. Abra este link no aparelho em que você vai usar o aplicativo:\n${N.convite(cod, c)}\n2. Escreva ${com} e toque em Continuar.\n3. Crie a sua senha. Daqui em diante, você entra com ela.\n\nO código é ${N.verCodigo(cod)}. Ele vale uma vez, por 7 dias.\n\nNo iPhone, instale o aplicativo antes. Depois, abra pelo ícone, toque em Primeiro acesso e cole este link.`;
}
// ctx: quem chama de outra tela (preparo da conta e empresas clientes) manda o apoio das telas, porque esta aqui pode nem ter sido aberta
export function janelaConvite(p, cod, senha, { nome = O?.nome || '', fim = null, c = N.conta(), ctx = C } = {}) {
  const e = daEquipe(p.eng), w = p.email && p.docv ? 'o e-mail ou o CPF cadastrado' : p.email || `o ${docNome(p.docv)} cadastrado`;
  return janelaMensagem(ctx, { t: senha ? 'Mande o código da senha nova' : 'Acesso liberado. Mande o convite', sub: `Só entra quem tiver este código e ${w}.`, meio: `<div class="us-cod"><span>Código</span><b>${N.verCodigo(cod)}</b></div><p class="mini">Vale uma vez, por 7 dias. Depois de fechar, o app não mostra este código de novo. Se precisar, é só criar outro.</p>`, ds: [{ id: 'p', nome: p.nome, telefone: e?.telefone || '', email: p.email }], livre: true, assunto: `Acesso ao aplicativo da ${nome}`, texto: () => textoConvite(p, cod, senha, nome, c), fim: fim || (() => { const h = `${O.base}/${p.id}`; if (location.hash === h) C.rota(); else location.hash = h; }) });
}

// ---------- histórico ----------
const NOMEC = { nome: 'o nome', email: 'o e-mail', docv: 'o CPF ou CNPJ', eng: 'a ligação com a equipe', telefone: 'o telefone', plano: 'o plano', pessoas: 'o limite de pessoas' };
const prazoTxt = d => (d ? `até ${G.dataBR(d)}` : 'sem prazo');
function mudancas(det) {
  const o = [], d = det || {};
  if (d.geral) o.push(d.geral[1] ? 'passou para a gestão geral' : 'saiu da gestão geral'); else if (d.gestao) o.push(d.gestao[1] ? 'passou para a gestão da conta' : 'saiu da gestão da conta');
  if (d.funcoes) { const [a, b] = d.funcoes.map(x => x || []), mais = b.filter(k => !a.includes(k)), menos = a.filter(k => !b.includes(k)); if (!d.funcoes[1]) o.push('todas as funções no plano'); else { if (mais.length) o.push(`ligou ${mudou(mais).join(', ')}`); if (menos.length) o.push(`desligou ${mudou(menos).join(', ')}`); } }
  if (d.tudo && !d.gestao && !d.geral) o.push(d.tudo[1] ? 'passou a ver o trabalho de todos' : 'passou a ver só o próprio trabalho'); if (d.ate) o.push(`prazo ${prazoTxt(d.ate[1])} (era ${prazoTxt(d.ate[0])})`);
  Object.keys(NOMEC).filter(k => d[k]).forEach(k => o.push(['plano', 'pessoas'].includes(k) ? `${NOMEC[k]} passou de ${d[k][0] || 'nenhum'} para ${d[k][1] || 'nenhum'}` : `mudou ${NOMEC[k]}`)); return o.join('; ');
}
export function fraseHist(h) {
  const q = `<b>${esc(h.quem || 'Preparo da conta')}</b>`, a = `<b>${esc(h.nome)}</b>`, m = ['incluiu', 'criou'].includes(h.acao) ? '' : esc(mudancas(h.det)), d = h.det || {};   // quem acabou de ser incluído não tem antes e depois: vem a ficha inteira
  if (!h.alvo) return { criou: `${q} incluiu a empresa ${a}`, mudou: `${q} mudou a empresa: ${m || 'dados do cadastro'}`, renovou: `${q} renovou o acesso da empresa: ${m}`, suspendeu: `${q} suspendeu a empresa`, reativou: `${q} reativou a empresa`, apagou: `${q} apagou a empresa ${a}` }[h.acao] || `${q}: ${esc(h.acao)}`;
  return { incluiu: `${q} liberou o acesso de ${a}${typeof d.ate === 'string' ? ` até ${G.dataBR(d.ate)}` : ''}`, mudou: `${q} mudou o acesso de ${a}: ${m || 'dados do cadastro'}`, prazo: `${q} mudou o prazo de ${a}: ${m.replace(/^prazo /, '')}`, bloqueou: `${q} bloqueou o acesso de ${a}`, liberou: `${q} liberou de novo o acesso de ${a}`, tirou: `${q} tirou ${a} da lista`, senha: `${q} criou um código para ${a} fazer uma senha nova`, convite: `${q} criou um convite novo para ${a}`, entrou: `${a} criou a senha e entrou`, dados: `${a} mudou os próprios dados: ${m || 'cadastro'}` }[h.acao] || `${q}: ${esc(h.acao)}`;
}
export async function htmlHist(alvo = '', empresa = O?.id ?? null) {
  try { const l = (await N.pedir('fmm_historico', { p_empresa: empresa })).filter(h => !alvo || h.alvo === alvo); return l.length ? `<ul class="us-h">${l.map(h => `<li><span>${fraseHist(h)}.</span><small>${esc(faz(h.em).replace(/^às/, 'hoje, às').replace(/^em (\d\d\/\d\d)$/, () => G.dataBR(G.iso(new Date(h.em)))))}</small></li>`).join('')}</ul>` : '<p class="vazio">Nada registrado ainda.</p>'; } catch (e) { if (!e.k) console.error(e); return `<p class="aviso neutro">${esc(e.k === 'rede' ? 'Sem internet agora. O histórico fica na conta.' : e.message)}</p>`; }
}
async function historico() {
  const vale = nesta(); C.app.innerHTML = `${C.topo('Histórico de acessos', O.base)}<main class="pad gest us"><p class="mini">Quem liberou, mudou ou bloqueou cada acesso. Ninguém apaga esta lista pelo app.</p><section class="cx" data-hi><div class="gerando"><div class="spin"></div></div></section></main>`;
  const t = await htmlHist(); if (vale()) C.app.querySelector('[data-hi]').innerHTML = t;
}
