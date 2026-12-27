// Telas do apoio de IA: levar o pedido à ferramenta que a pessoa já usa, colar a resposta e aprovar texto por texto. As regras ficam em ia.js.
// O app não fala com nenhuma ferramenta: quem copia, cola e decide é a pessoa.
import * as db from './db.js';
import * as cfg from './config.js';
import * as I from './ia.js';
import * as G from './gestao.js';
import * as R from './clientes.js';
import * as P from './propostas.js';
import { numerarNCs, nomeAmb, fotoLaudo, semNumero, palavra, Palavra } from './laudo.js';
import { ehTec } from './analise.js';
import { ehLoc } from './roteiro-locacao.js';
import { ehPar } from './parecer.js';

import { esc, chave, ligarCampos } from './campos.js';
import { nesta } from './guarda.js';
import { soLer } from './acesso.js';

const { cheio } = R;
let C = null;
// o que foi colado e o que já foi decidido ficam na sessão: trocar de aplicativo no celular não perde o trabalho
const lerS = k => { try { return JSON.parse(sessionStorage.getItem(`fmm-ia:${k}`)) || {}; } catch { return {}; } }, guardaS = (k, o) => { try { sessionStorage.setItem(`fmm-ia:${k}`, JSON.stringify(o)); } catch { /* sem espaço: segue só na tela */ } };
const usaIA = () => I.cfgIA(cfg.ler()).uso !== false, mudaE = x => { const E = cfg.ler(); E.ia = { ...(E.ia || {}), ...x }; cfg.salvar(E); }, escolhe = x => { if (!I.minhaIA(x)) mudaE(x); };
const copiar = async t => { try { await navigator.clipboard.writeText(t); return true; } catch { const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;top:0;opacity:0'; document.body.appendChild(a); a.select(); const ok = document.execCommand('copy'); a.remove(); return ok; } };
const avisosHtml = l => (l.length ? `<ul class="ia-av">${l.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '');

// botões que as outras telas mostram
export const botaoFicha = (v, n) => (usaIA() ? `<a class="btn sec ia-bt" href="#/v/${v.id}/ia/nc/${n.id}">✦ Escrever com apoio de IA</a>` : '');
const temTexto = v => v.ncs.length || (ehPar(v) && (cheio(v.parecer.conc) || v.parecer.caps.some(c => cheio(c.txt)) || v.parecer.ques.some(q => cheio(q.p))));
export const cartaoLaudo = v => (usaIA() && temTexto(v) ? `<a class="cartao fino" href="#/v/${v.id}/ia/laudo"><b>✦ Conferir os textos com apoio de IA</b><span>Procura contradição, texto vago e erro de português ${ehPar(v) ? (v.parecer.doc === 'que' ? 'nos quesitos' : 'nos capítulos e na conclusão') : `nas fichas${ehTec(v) || ehLoc(v) ? ' e na conclusão' : ''}`}</span></a>` : '');
export const cartaoUso = v => { const q = I.usosAtivos(v).length; return q ? `<a class="cartao fino" href="#/v/${v.id}/ia"><b>${q > 1 ? `${q} textos` : '1 texto'} com apoio de IA</b><span>${v.ia.ok ? `Conferido${q > 1 ? 's' : ''} em ${G.dataBR(v.ia.ok)}` : 'Falta conferir'}</span></a>` : ''; };
export const cartaoMsg = v => `<a class="cartao fino" href="#/v/${v.id}/ia/mensagem"><b>Mensagem para o cliente</b><span>Resumo em linguagem simples, para enviar junto com o ${palavra(v)}</span></a>`;
export const botaoProposta = s => (usaIA() ? `<a class="btn sec ia-bt" href="#/s/${s.id}/ia">✦ Ajustar os textos ao pedido, com apoio de IA</a>` : '');

// ---------- levar o pedido e colar a resposta ----------
const blocoPedido = E => { const nome = I.nomeIA(E), link = I.linkIA(E), q = I.cfgIA(E).qual;
  return `<section class="ia-p" id="iap"><h2>1. Leve o pedido ${nome ? `para o ${esc(nome)}` : 'para a sua ferramenta'} ${q ? '<small><button class="btn link junto" data-troca>trocar</button></small>' : ''}</h2>
    <div class="fld" data-quais ${q ? 'hidden' : ''}><span>Qual ferramenta você usa?</span><div class="chips">${I.IAS.map(([k, t]) => `<button type="button" class="chip ${q === k ? 'on' : ''}" data-qual="${k}">${t}</button>`).join('')}</div></div>
    <p class="mini">Nome, endereço, documento e contato saem do pedido e voltam depois. <button class="btn link junto" data-ver>Ver o que vai ser enviado</button></p>
    <div data-ped hidden><label class="fld"><span>Pode apagar ou mudar antes de copiar</span><textarea data-ptx rows="10" spellcheck="false"></textarea></label></div>
    <div class="linha2"><button class="btn prim" data-copiar>Copiar o pedido</button>${link ? `<a class="btn sec" href="${link}" target="_blank" rel="noopener" data-abrir>Abrir o ${esc(nome)}</a>` : '<button class="btn sec" data-comp>Compartilhar</button>'}</div>
    ${link ? '<button class="btn link" data-comp>Compartilhar com o aplicativo</button>' : ''}
    <h2>2. Cole a resposta</h2>
    <label class="fld"><span class="so-leitor">Resposta da ferramenta</span><textarea data-resp rows="3" spellcheck="false" placeholder="Cole aqui a resposta inteira"></textarea></label>
    <button class="btn sec" data-colar>Colar a resposta</button><p class="mini ia-msg" data-msg role="status"></p></section>`; };
// pedido(): { texto, … }; fotos(): arquivos já prontos; leu(resposta, textoColado): mostra as sugestões e devolve a mensagem de erro, se houver
function ligarPedido(cx, { pedido, fotos = () => [], resp = '', leu, refaz }) {
  const $ = s => cx.querySelector(s), ptx = $('[data-ptx]'), rtx = $('[data-resp]'), msg = $('[data-msg]'); let mudado = false;
  const texto = () => (mudado ? ptx.value : pedido().texto), pinta = () => { if (!mudado) ptx.value = pedido().texto; };
  rtx.value = resp; pinta(); ptx.oninput = () => { mudado = true; };
  $('[data-ver]').onclick = () => { const d = $('[data-ped]'); d.hidden = !d.hidden; $('[data-ver]').textContent = d.hidden ? 'Ver o que vai ser enviado' : 'Esconder o pedido'; pinta(); };
  if ($('[data-troca]')) $('[data-troca]').onclick = () => { $('[data-quais]').hidden = !$('[data-quais]').hidden; };
  cx.querySelectorAll('[data-qual]').forEach(b => { b.onclick = () => { escolhe({ qual: b.dataset.qual }); refaz(); }; });
  $('[data-copiar]').onclick = async () => { const f = fotos().length; C.toast(await copiar(texto()) ? `Pedido copiado. Cole na ferramenta${f ? ` e anexe ${f > 1 ? `as ${f} fotos` : 'a foto'}` : ''}.` : 'Não foi possível copiar. Abra o pedido, selecione tudo e copie.', 4500); };
  $('[data-comp]').onclick = async () => {
    const t = texto(), a = fotos(), d = a.length && navigator.canShare?.({ files: a }) ? { text: t, files: a } : { text: t }; copiar(t);   // copia também: algumas ferramentas recebem só as fotos
    if (!navigator.share) return C.toast('Este navegador não compartilha. O pedido foi copiado: cole na ferramenta.', 4500);
    try { await navigator.share(d); C.toast('Se o texto não apareceu na ferramenta, cole: ele também foi copiado.', 5000); } catch (e) { if (e.name !== 'AbortError') C.toast('Não foi possível compartilhar. O pedido foi copiado: cole na ferramenta.', 4500); }
  };
  const ler = (rola = true) => { const t = rtx.value; msg.textContent = ''; if (!cheio(t)) return; const r = I.lerResposta(t), erro = r.pedido ? 'Você colou o próprio pedido. Copie a resposta da ferramenta e cole aqui.' : !r.achou && leu.livre !== true ? 'Não encontrei os blocos da resposta. Copie a resposta inteira, com as marcas entre colchetes duplos, ou peça à ferramenta para responder no formato do pedido.' : leu(r, t); if (erro) { msg.textContent = erro; return; } if (rola) setTimeout(() => cx.parentElement.querySelector('.ia-r')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60); };
  let esp = 0; const jaLe = rola => { if (!esp) return; clearTimeout(esp); esp = 0; if (rtx.isConnected) ler(rola); }; rtx.oninput = () => { clearTimeout(esp); esp = setTimeout(jaLe, 450, true); }; rtx.onchange = () => jaLe(false);   // saiu do campo logo depois de colar: lê antes de a tela trocar
  $('[data-colar]').onclick = async () => { try { const t = await navigator.clipboard.readText(); if (!cheio(t)) throw 0; rtx.value = t; ler(); } catch { rtx.focus(); C.toast('Toque no campo, segure e escolha Colar.', 3500); } };
  if (cheio(resp)) ler(false);
  return { pinta };
}

// ---------- uma sugestão: como está × como ficaria ----------
// x: { rot, sub, prob, de(), sug, base, v, usado, max, usar(texto), desfazer(), mudou(texto), extra }
function cartaoSug(cx, x) {
  const s = document.createElement('section'); s.className = 'ia-s'; cx.appendChild(s);
  const pinta = () => {
    const de = String(x.de?.() || '').trim(), sug = String(x.sug || ''), igual = !x.usado && de === sug.trim();
    s.classList.toggle('ok', !!x.usado); s.classList.toggle('fora', !!x.fora);
    s.innerHTML = `<h3>${esc(x.rot)}${x.sub ? ` <small>${esc(x.sub)}</small>` : ''}</h3>${x.prob ? `<p class="ia-prob">${esc(x.prob)}</p>` : ''}${x.nota ? `<p class="mini">${esc(x.nota)}</p>` : ''}
      ${!cheio(sug) ? (x.prob ? '' : '<p class="mini">Sem sugestão: o texto atual pode ficar.</p>') : igual ? '<p class="mini">A sugestão é igual ao texto atual.</p>'
        : `${x.usado ? '' : `<div class="ia-de"><span>${x.nota ? 'Trecho citado' : 'Como está'}</span><p ${de.length > 320 ? 'class="curto"' : ''}>${de ? esc(de) : '<i>vazio</i>'}</p>${de.length > 320 ? '<button class="btn link junto" data-tudo>Ver tudo</button>' : ''}</div>`}<label class="fld"><span>${x.usado ? 'Texto usado' : 'Sugestão: pode ajustar antes de usar'}</span><textarea data-sg rows="${linhasTx(sug)}" ${x.usado ? 'readonly' : ''}>${esc(sug)}</textarea></label><div data-av></div>`}
      <div class="ia-b">${x.usado ? '<b class="ia-ok">✓ Usado</b><button class="btn link" data-des>Desfazer</button>' : cheio(sug) && !igual && x.usar ? `<button class="btn prim" data-us>Usar este texto</button>${x.ignorar ? '<button class="btn sec" data-ig>Ignorar</button>' : ''}` : x.ignorar ? '<button class="btn sec" data-ig>Ignorar</button>' : ''}${x.extra || ''}</div>`;
    const t = s.querySelector('[data-sg]'), av = s.querySelector('[data-av]'), confere = () => { if (av) av.innerHTML = x.usado ? '' : avisosHtml(I.conferir(t.value, { base: x.base, v: x.v })); };
    if (t) { confere(); let e; t.oninput = () => { x.sug = t.value; x.mudou?.(t.value); clearTimeout(e); e = setTimeout(confere, 400); }; }
    const b = q => s.querySelector(q); if (b('[data-tudo]')) b('[data-tudo]').onclick = e => { b('.ia-de p').classList.remove('curto'); e.currentTarget.remove(); };
    if (b('[data-us]')) b('[data-us]').onclick = () => { if (!cheio(x.sug)) return; x.usado = x.usar(x.sug.trim(), I.conferir(x.sug, { base: x.base, v: x.v })); pinta(); }; if (b('[data-des]')) b('[data-des]').onclick = () => { x.desfazer(x.usado); x.usado = null; pinta(); }; if (b('[data-ig]')) b('[data-ig]').onclick = () => { x.ignorar(); s.remove(); };
  }; pinta(); return s;
}
const linhasTx = t => Math.min(14, Math.max(3, String(t).split('\n').reduce((s, l) => s + Math.max(1, Math.ceil(l.length / 40)), 0)));
const lista = t => String(t || '').split('\n').map(x => x.replace(/^[-•*\d.)\s]+/, '').trim()).filter(Boolean);

// ---------- rotas do laudo ----------
export async function telaIa(ctx, sub, id) { C = ctx; const v = C.v(); return sub === 'nc' ? telaFicha(v, id) : sub === 'laudo' ? telaLaudo(v, Number(id) || 0) : sub === 'mensagem' ? telaMsg(v) : telaUso(v); }

// ---------- uma ficha ----------
async function telaFicha(v, id) {
  const n = v.ncs.find(x => x.id === id); if (!n) { location.hash = `#/v/${v.id}`; return; }
  const E = cfg.ler(), num = numerarNCs(v)[n.id], a = v.ambientes.find(x => x.id === n.ambId), K = `${v.id}:nc:${id}`, st = { modo: 'escrever', ft: [], resp: '', sug: null, uso: {}, ...lerS(K) }, camp = I.camposDaFicha(v, n), tem = camp.some(k => cheio(I.CAMPOS[k].ler(n))), fts = (camp[0] === 'obsRev' ? n.rev?.fotos || [] : n.fotos).flatMap(f => (f.term ? [f, f.term] : [f]));
  if (!tem) st.modo = 'escrever'; st.ft = st.ft.filter(f => fts.some(x => x.id === f)); let arqs = [];
  const refaz = () => { const y = scrollY; telaFicha(v, id).then(() => scrollTo(0, y)); }, guarda = () => guardaS(K, st), pedido = () => I.pedidoFicha(v, n, { modo: st.modo, fotos: st.ft.length, E: cfg.ler() });
  C.app.innerHTML = `${C.topo(`${num} com apoio de IA`, `#/v/${v.id}/nc/${n.id}`)}<main class="pad form ia">
    <div class="srv-cab"><span class="mini t">${esc(a ? nomeAmb(v, a) : '')}</span><b>${esc(n.titulo || 'Ficha sem título')}</b></div>
    <p class="mini">A IA escreve um rascunho com o que você registrou. Nada muda no ${palavra(v)} sem você aprovar.</p>
    ${tem ? `<div class="chips">${[['escrever', 'Escrever os textos'], ['melhorar', 'Só corrigir o que já existe']].map(([k, t]) => `<button type="button" class="chip ${st.modo === k ? 'on' : ''}" data-modo="${k}">${t}</button>`).join('')}</div>` : ''}
    <label class="fld"><span>Conte o que viu, do seu jeito (pode ditar pelo teclado). Não sai no ${palavra(v)}.</span><textarea id="ianot" rows="3" placeholder="ex.: bate e soa oco em quase metade da sala, solta perto da porta, o morador disse que piorou no calor">${esc(n.anot || '')}</textarea></label>
    ${fts.length ? `<div class="fld"><span>Fotos para mandar junto (opcional): toque para escolher</span><div class="ia-fts">${fts.map((f, i) => `<button type="button" data-ft="${f.id}" aria-pressed="${st.ft.includes(f.id)}" aria-label="Foto ${i + 1}"><img data-foto="${fotoLaudo(f)}" alt=""></button>`).join('')}</div><small id="iaft"></small></div>` : ''}
    ${blocoPedido(E)}<div class="ia-r" id="iar"></div></main>`;
  C.app.querySelectorAll('[data-foto]').forEach(i => C.urlFoto(i.dataset.foto).then(u => { i.src = u; }));
  C.app.querySelectorAll('[data-modo]').forEach(b => { b.onclick = () => { st.modo = b.dataset.modo; guarda(); refaz(); }; });
  // as fotos vão como saem no laudo (com o que foi borrado) e sem os dados que a câmera grava
  const preparar = async () => { const q = st.ft, l = []; for (const f of q) { const x = fts.find(y => y.id === f), b = x && await db.lerFoto(fotoLaudo(x)); if (b) l.push(new File([await db.prepararFoto(b, 1600)], `${num}-foto${l.length + 1}.jpg`, { type: 'image/jpeg' })); } if (q === st.ft) arqs = l; const m = C.$('#iaft'); if (m) m.innerHTML = st.ft.length ? `Vão como saem no ${palavra(v)}. Confira se não aparece rosto, placa ou documento. ${navigator.canShare?.({ files: arqs }) ? '' : '<button class="btn link junto" id="iabx">Baixar as fotos escolhidas</button>'}` : ''; if (C.$('#iabx')) C.$('#iabx').onclick = async () => { for (const f of arqs) await C.entregar(f, f.name); }; };
  const an = C.$('#ianot'); let lig; an.oninput = () => { n.anot = an.value; C.salvar(); lig.pinta(); };
  C.app.querySelectorAll('[data-ft]').forEach(b => { b.onclick = () => { const f = b.dataset.ft, on = st.ft.includes(f); if (!on && st.ft.length >= 5) return C.toast('Escolha até 5 fotos.'); st.ft = on ? st.ft.filter(x => x !== f) : [...st.ft, f]; b.setAttribute('aria-pressed', String(!on)); guarda(); lig.pinta(); preparar(); }; }); preparar();
  const mostrar = () => {
    const cx = C.$('#iar'), p = pedido(); cx.innerHTML = `<h2>3. Aprove o que serve</h2>`; if (!st.sug) { cx.innerHTML = ''; return; }
    camp.forEach(k => { if (!(k in st.sug)) return; const ac = I.acesso(v, `nc:${n.id}`, k), u = v.ia?.usos?.find(x => x.id === st.uso[k]);
      cartaoSug(cx, { rot: ac.r, v, base: p.base, de: () => (u ? u.de : ac.ler()), sug: st.sug[k], usado: u?.id, mudou: t => { st.sug[k] = t; guarda(); }, usar: (t, av) => { const y = I.usar(v, `nc:${n.id}`, k, t.slice(0, ac.max), I.nomeIA(cfg.ler()), av); st.uso[k] = y.id; st.sug[k] = t; guarda(); C.salvar(); C.toast('Texto levado para a ficha.'); return y.id; }, desfazer: i => { I.desfazer(v, i); delete st.uso[k]; guarda(); C.salvar(); C.toast('Voltou ao texto anterior.'); } }); });
    const fl = lista(st.falta); if (fl.length) { cx.insertAdjacentHTML('beforeend', `<section class="ia-s falta"><h3>Vale verificar no local</h3><ul>${fl.map(x => `<li>${esc(x)}</li>`).join('')}</ul><div class="ia-b"><button class="btn sec" data-gv>Guardar na anotação da ficha</button></div></section>`); cx.querySelector('[data-gv]').onclick = e => { n.anot = [n.anot, `Verificar: ${fl.join('; ')}`].filter(cheio).join('\n'); an.value = n.anot; C.salvar(); e.currentTarget.disabled = true; e.currentTarget.textContent = 'Guardado na anotação ✓'; }; }
    cx.insertAdjacentHTML('beforeend', `<a class="btn sec grande" href="#/v/${v.id}/nc/${n.id}">Voltar para a ficha</a>`);
  };
  const leu = (r, t) => {   // resposta igual à já lida mantém o que foi decidido
    if (t === st.resp && st.sug) { mostrar(); return ''; } const nomes = { titulo: 'titulo', descricao: 'descricao', causaTxt: 'causa', conseq: 'consequencia', imed: 'imediata', rec: 'recomendacao', obsRev: 'agora' }, l = pedido().l, s = {}; camp.forEach(k => { const c = nomes[k]; if (c in r.campos) s[k] = I.voltarDados(r.campos[c], l); });
    if (!Object.keys(s).length) return 'A resposta não traz nenhum texto desta ficha.'; st.sug = s; st.falta = I.voltarDados(r.campos.falta || '', l); st.uso = {}; st.resp = t; guarda(); mostrar(); return '';
  };
  lig = ligarPedido(C.$('#iap'), { pedido, fotos: () => arqs, resp: st.resp, leu, refaz });
}

// ---------- o laudo inteiro, antes de emitir ----------
async function telaLaudo(v, parte) {
  const E = cfg.ler(), ps = I.pedidosLaudo(v, E), K = `${v.id}:laudo`, st = { resp: {}, pts: [], ...lerS(K) }, guarda = () => guardaS(K, st), i = Math.min(parte, Math.max(0, ps.length - 1)), refaz = () => telaLaudo(v, i);
  C.app.innerHTML = `${C.topo('Conferir os textos com IA', `#/v/${v.id}/pend`)}<main class="pad form ia">
    <p class="mini">A ferramenta lê ${ehPar(v) ? 'os textos' : 'as fichas'} como um colega faria e aponta contradição, texto vago, afirmação sem apoio e erro de português. Você decide ponto a ponto.</p>
    ${ps.length > 1 ? `<div class="fld"><span>O ${palavra(v)} é longo e vai em ${ps.length} partes. Faça uma de cada vez.</span><div class="chips">${ps.map((p, j) => `<a class="chip ${j === i ? 'on' : ''}" href="#/v/${v.id}/ia/laudo/${j}">Parte ${j + 1}${st.resp[j] ? ' ✓' : ''}</a>`).join('')}</div></div>` : ''}
    ${ps.length ? blocoPedido(E) : `<p class="vazio">Ainda não há ${ehPar(v) ? 'texto' : 'ficha'} para conferir.</p>`}<div class="ia-r" id="iar"></div></main>`; if (!ps.length) return;
  const mostrar = () => {
    const cx = C.$('#iar'), l = st.pts.filter(x => x.parte === i && !x.fora), base = ps[i].base; if (!st.resp[i]) { cx.innerHTML = ''; return; }
    cx.innerHTML = `<h2>3. Pontos apontados <small>${l.length}</small></h2>${l.length ? '' : '<p class="vazio">Nenhum ponto em aberto nesta parte.</p>'}`;
    l.forEach(x => {
      // capítulo e conclusão do parecer: a sugestão entra no lugar do trecho copiado. Sem achar o trecho, a pessoa muda à mão
      const al = I.alvoDoPonto(v, x), ac0 = al.alvo && al.k ? I.acesso(v, al.alvo, al.k) : null, u = v.ia?.usos?.find(y => y.id === x.uso), tr = !!ac0 && 'trecho' in al, novo = t => I.trocarTrecho(ac0.ler(), al.trecho, t), ac = tr && !u && !novo('x') ? null : ac0;
      cartaoSug(cx, { rot: [al.num, ac?.r || (al.nome ? '' : cheio(x.ficha) && !/^geral$/i.test(x.ficha) ? x.ficha : Palavra(v))].filter(Boolean).join(' · ') || x.ficha, sub: al.num && al.nome !== ac0?.r ? al.nome : '', prob: x.problema, nota: tr && !ac && cheio(x.sugestao) ? (cheio(al.trecho) ? 'O app não achou este trecho no texto, ou ele aparece mais de uma vez. Abra o texto e troque à mão.' : 'A resposta não disse qual trecho trocar. Abra o texto e troque à mão.') : '', v, base, de: tr ? () => al.trecho : ac ? () => (u ? u.de : ac.ler()) : null, sug: x.sugestao, usado: u?.id, mudou: t => { x.sugestao = t; guarda(); },
        usar: ac ? (t, av) => { const y = tr ? (z => z && I.usar(v, al.alvo, al.k, z, I.nomeIA(cfg.ler()), av, { de: al.trecho, para: t }))(novo(t)) : I.usar(v, al.alvo, al.k, t.slice(0, ac.max), I.nomeIA(cfg.ler()), av); if (!y) { C.toast('O trecho mudou. Abra o texto e troque à mão.', 4500); return null; } x.uso = y.id; x.sugestao = t; guarda(); C.salvar(); C.toast(`Texto trocado no ${palavra(v)}.`); return y.id; } : null, desfazer: j => { I.desfazer(v, j); x.uso = ''; guarda(); C.salvar(); C.toast('Voltou ao texto anterior.'); }, ignorar: () => { x.fora = true; guarda(); const q = cx.querySelector('h2 small'); if (q) q.textContent = st.pts.filter(y => y.parte === i && !y.fora).length; }, extra: al.link ? `<a class="btn sec" href="#/v/${v.id}/${al.link}">${/^nc\//.test(al.link) ? 'Abrir a ficha' : 'Abrir'}</a>` : '' }); });
    if (ps[i + 1]) cx.insertAdjacentHTML('beforeend', `<a class="btn sec grande" href="#/v/${v.id}/ia/laudo/${i + 1}">Ir para a parte ${i + 2} ›</a>`); else cx.insertAdjacentHTML('beforeend', `<a class="btn sec grande" href="#/v/${v.id}/pend">Voltar para emitir</a>`);
  };
  const leu = (r, t) => { if (t === st.resp[i]) { mostrar(); return ''; } if (!r.pontos.length && Object.keys(r.campos).length) return 'A resposta não é desta conferência. Copie a resposta do pedido acima.'; st.resp[i] = t; st.pts = [...st.pts.filter(x => x.parte !== i), ...r.pontos.map(p => ({ ...p, problema: I.voltarDados(p.problema, ps[i].l), sugestao: I.voltarDados(p.sugestao, ps[i].l), parte: i }))]; guarda(); mostrar(); return ''; };
  ligarPedido(C.$('#iap'), { pedido: () => ps[i], resp: st.resp[i] || '', leu, refaz });
}

// ---------- mensagem para o cliente ----------
async function telaMsg(v) {
  const vale = nesta(), E = cfg.ler(), cl = v.clienteId && await db.ler('clientes', v.clienteId); if (!vale()) return; const ct = (cl?.contatos || []).filter(k => k.faz?.includes('laudo') && cheio(k.nome)), qs = ct.length ? ct : [{ nome: v.cliente.repr || v.cliente.nome, telefone: v.cliente.telefone, email: v.cliente.email }], K = `${v.id}:msg`, st = { resp: '', q: 0, ...lerS(K) }, q = qs[Math.min(st.q, qs.length - 1)] || {}, base = I.mensagemPadrao(v, E), quem = /condom|empresa/i.test(v.cliente.tratamento || '') && q.nome === v.cliente.nome ? '' : q.nome, txt = I.nomeNaMensagem(v.ia?.msg || base, quem);
  const guarda = () => guardaS(K, st), refaz = () => { const y = scrollY; telaMsg(v).then(() => scrollTo(0, y)); };
  C.app.innerHTML = `${C.topo('Mensagem para o cliente', `#/v/${v.id}/${v.emitidoEm ? 'laudo' : 'pend'}`)}<main class="pad form ia">
    <p class="mini">Para enviar junto com o PDF do ${palavra(v)}. O app escreve a versão abaixo; mude o que quiser.</p>
    ${qs.length > 1 ? `<div class="fld"><span>Para quem</span><div class="chips">${qs.map((k, j) => `<button type="button" class="chip ${k === q ? 'on' : ''}" data-q="${j}">${esc(k.nome)}</button>`).join('')}</div></div>` : ''}
    <label class="fld"><span>Mensagem <small id="mtam"></small></span><textarea id="mtx" rows="9">${esc(txt)}</textarea></label>
    <div class="linha3 bts"><button class="btn sec" data-env="copia">Copiar</button><button class="btn sec" data-env="zap" ${R.linkZap(q.telefone) ? '' : 'disabled'}>WhatsApp</button><button class="btn sec" data-env="mail" ${cheio(q.email) ? '' : 'disabled'}>E-mail</button></div>
    ${v.ia?.msg ? '<button class="btn link" id="mvolta">Voltar ao texto do app</button>' : ''}
    ${usaIA() ? `<details class="mais" id="miad" ${st.resp || st.ab ? 'open' : ''}><summary>✦ Pedir um texto mais explicado à IA <small>a partir do que está no ${palavra(v)}, sem nomes</small></summary><div class="form">${blocoPedido(E)}<div class="ia-r" id="iar"></div></div></details>` : ''}</main>`;
  const m = C.$('#mtx'), tam = () => { C.$('#mtam').textContent = `${m.value.length} caracteres`; }, grava = t => { v.ia = { usos: [], ...v.ia, msg: t }; C.salvar(); }; tam();
  m.oninput = () => { grava(m.value); tam(); }; if (C.$('#mvolta')) C.$('#mvolta').onclick = () => { delete v.ia.msg; C.salvar(); refaz(); };
  C.app.querySelectorAll('[data-q]').forEach(b => { b.onclick = () => { st.q = +b.dataset.q; guarda(); refaz(); }; });
  C.app.querySelectorAll('[data-env]').forEach(b => { b.onclick = async () => { const x = m.value, ab = I.temAberto(x); if (ab) return C.toast(`Complete o trecho ${ab} antes de enviar.`, 4000); if (b.dataset.env === 'copia') C.toast(await copiar(x) ? 'Mensagem copiada.' : 'Não foi possível copiar.'); else window.open(b.dataset.env === 'zap' ? R.linkZap(q.telefone, x) : `mailto:${encodeURIComponent(q.email.trim())}?subject=${encodeURIComponent(semNumero(v) ? Palavra(v) : `${Palavra(v)} ${v.numero}`)}&body=${encodeURIComponent(x)}`, b.dataset.env === 'zap' ? '_blank' : '_self'); }; });
  if (!usaIA()) return; C.$('#miad').ontoggle = () => { st.ab = C.$('#miad').open; guarda(); };
  const ped = I.pedidoMensagem(v, E), leu = (r, t) => { const s = I.semNada(r.campos.mensagem || (r.achou ? '' : t.trim())); if (!cheio(s)) return 'Não encontrei a mensagem na resposta.'; st.resp = t; if (st.lido !== t) { st.lido = t; st.sug = I.nomeNaMensagem(I.voltarDados(s, ped.l), quem).trim(); st.sug += E.nome && !st.sug.includes(E.nome) ? `\n\n${E.nome}` : ''; st.us = null; } guarda(); const cx = C.$('#iar'); cx.innerHTML = '<h2>3. Aprove o texto</h2>';
    cartaoSug(cx, { rot: 'Mensagem', v, base: `${ped.base}\n${base}`, de: () => st.us ?? m.value, sug: st.sug, usado: st.us !== null && st.us !== undefined, mudou: y => { st.sug = y; guarda(); }, usar: y => { st.us = m.value; st.sug = y; m.value = y; grava(y); tam(); guarda(); C.toast('Mensagem trocada.'); return true; }, desfazer: () => { m.value = st.us; grava(st.us); st.us = null; tam(); guarda(); } }); return ''; };
  leu.livre = true; ligarPedido(C.$('#iap'), { pedido: () => ped, resp: st.resp, leu, refaz });
}

// ---------- o que a IA escreveu neste laudo ----------
function telaUso(v) {
  const l = I.usosAtivos(v), E = cfg.ler(), c = I.cfgIA(E), nums = numerarNCs(v), refaz = () => { const y = scrollY; telaUso(v); scrollTo(0, y); };
  C.app.innerHTML = `${C.topo('Textos com apoio de IA', `#/v/${v.id}/pend`)}<main class="pad form ia">
    <p class="mini">Leia cada texto antes de emitir. Quem assina responde por eles, como por todo o ${palavra(v)}.</p>
    ${l.length ? `<label class="chave solta"><span><b>Conferi todos estes textos</b><small>${v.ia.ok ? `marcado em ${G.dataBR(v.ia.ok)}` : 'marque depois de ler; um texto novo desmarca'}</small></span><input type="checkbox" role="switch" id="iaok" ${v.ia.ok ? 'checked' : ''}><i></i></label>` : `<p class="vazio">Nenhum texto deste ${palavra(v)} veio da IA.</p>`}
    ${l.map((u, i) => { const n = u.o.n, t = u.tr ? u.tr.para : u.o.ler(), de = u.tr ? u.tr.de : u.de; return `<section class="ia-s"><h3>${esc([n ? nums[n.id] : '', u.o.r].filter(Boolean).join(' · '))}${n ? ` <small>${esc(n.titulo)}</small>` : ''}</h3><p class="ia-tx">${esc(t)}</p><p class="mini">${esc([`Usado em ${G.dataBR(u.em)}`, u.ia, u.mudou ? 'depois ajustado por você' : ''].filter(Boolean).join(' · '))}</p>${avisosHtml([I.temAberto(t) ? `Falta completar: ${I.temAberto(t)}.` : '', ...(u.mudou ? [] : u.av || []).filter(y => !/trecho para você completar/.test(y))].filter(Boolean))}<details><summary>Ver o texto anterior</summary><p class="ia-tx">${de ? esc(de) : '<i>vazio</i>'}</p></details><div class="ia-b"><a class="btn sec" href="#/v/${v.id}/${u.o.link}">Abrir</a><button class="btn link" data-des="${i}">Voltar ao texto anterior</button></div></section>`; }).join('')}
    ${l.length ? `<h2>No ${palavra(v)}</h2><p class="mini">${c.nota === false ? 'O aviso sobre o apoio de IA está desligado.' : `O item ${ehPar(v) ? 2 : 3} vai trazer: "${esc(I.notaIA(v, E))}"`} <a class="t" href="#/empresa/ia">Mudar</a></p>` : ''}</main>`;
  if (C.$('#iaok')) C.$('#iaok').onchange = e => { v.ia.ok = e.target.checked ? G.hojeISO() : ''; C.salvar(); refaz(); };
  C.app.querySelectorAll('[data-des]').forEach(b => { b.onclick = () => { const u = l[+b.dataset.des]; C.confirmar(u.tr ? 'Voltar ao trecho anterior? O resto do texto fica como está.' : 'Voltar ao texto anterior? O texto de agora será apagado.', 'Voltar', () => { if (I.desfazer(v, u.id) === false) C.toast('O trecho já tinha mudado, e o texto ficou como está.', 4500); C.salvar(); refaz(); }); }; });
}

// ---------- textos da proposta ----------
export async function telaIaProposta(ctx, id) {
  C = ctx; const vale = nesta(), s = await db.ler('servicos', id), c = s?.clienteId ? await db.ler('clientes', s.clienteId) : null; if (!vale()) return; if (!s) { location.hash = '#/gestao/servicos'; return; }
  const E = cfg.ler(), ed = c?.edifs?.find(e => e.id === s.edId), K = `s:${id}`, st = { resp: '', sug: null, us: {}, ...lerS(K) }, guarda = () => guardaS(K, st), refaz = () => { const y = scrollY; telaIaProposta(ctx, id).then(() => scrollTo(0, y)); };
  const l = I.pessoais({ cliente: { nome: c?.nome, tratamento: c?.perfil === 'pessoa' ? '' : 'Empresa' }, imovel: { empreendimento: ed?.nome, endereco: ed?.endereco }, vistoria: { acompanhantes: (c?.contatos || []).map(k => k.nome).filter(cheio).join(', ') } }, E), pr = (s.prop ||= {}), PT = I.partesProp(P.modoDe(s)), tx = () => Object.fromEntries(Object.keys(PT).map(k => [k, P.textoDe(E, s, k)]));
  const pedido = () => I.pedidoProposta(s, tx(), { tipo: G.tipoServ(s.tipo).t, imovel: ed ? R.nomeTipoEd(ed.tipo) : '', l, nota: s.pedido || s.obs, modo: P.modoDe(s) });
  C.app.innerHTML = `${C.topo('Textos da proposta com IA', `#/s/${id}/proposta`)}<main class="pad form ia">
    <div class="srv-cab"><span class="mini t">${esc(G.tipoServ(s.tipo).t)}</span><b>${esc(c ? R.nomeCli(c) : 'Serviço')}</b></div>
    <p class="mini">A ferramenta parte do texto da empresa e muda só o que o pedido do cliente exige. Preço e prazo não vão.</p>
    <label class="fld"><span>O que o cliente pediu</span><textarea id="sped" rows="4" placeholder="ex.: quer a vistoria das duas torres, com foco na fachada, e pediu um resumo para a assembleia">${esc(s.pedido || s.obs || '')}</textarea></label>
    ${blocoPedido(E)}<div class="ia-r" id="iar"></div></main>`;
  let lig; const pe = C.$('#sped'), grava = () => db.gravar('servicos', s); pe.oninput = () => { s.pedido = pe.value; db.adiar('servicos', s); lig.pinta(); };
  const mostrar = () => { const cx = C.$('#iar'); if (!st.sug) return; cx.innerHTML = '<h2>3. Aprove o que serve</h2>'; const base = pedido().base;
    Object.keys(PT).forEach(k => { if (!(k in st.sug)) return; const era = st.us[k];
      cartaoSug(cx, { rot: P.PARTES.find(p => p[0] === k)[1], base, de: () => (era ? era.de : P.textoDe(E, s, k)), sug: st.sug[k], usado: !!era, mudou: t => { st.sug[k] = t; guarda(); }, usar: t => { st.us[k] = { de: P.textoDe(E, s, k), tinha: pr[k] !== undefined }; pr[k] = k === 'obj' ? t : P.linhas(t).join('\n'); st.sug[k] = pr[k]; grava(); guarda(); C.toast('Texto levado para a proposta.'); return true; }, desfazer: () => { const u = st.us[k]; if (u.tinha) pr[k] = u.de; else delete pr[k]; delete st.us[k]; grava(); guarda(); } }); });
    const fl = lista(st.falta); if (fl.length) cx.insertAdjacentHTML('beforeend', `<section class="ia-s falta"><h3>Pergunte ao cliente antes de enviar</h3><ul>${fl.map(x => `<li>${esc(x)}</li>`).join('')}</ul></section>`);
    cx.insertAdjacentHTML('beforeend', `<a class="btn sec grande" href="#/s/${id}/proposta">Voltar para a proposta</a>`); };
  const leu = (r, t) => { if (t === st.resp && st.sug) { mostrar(); return ''; } const g = {}; for (const [k, m] of Object.entries(PT)) if (m in r.campos) g[k] = k === 'obj' ? I.voltarDados(r.campos[m], l) : P.linhas(I.voltarDados(r.campos[m], l)).join('\n'); if (!Object.keys(g).length) return 'A resposta não traz nenhum texto da proposta.'; st.sug = g; st.falta = I.voltarDados(r.campos.falta || '', l); st.us = {}; st.resp = t; guarda(); mostrar(); return ''; };
  lig = ligarPedido(C.$('#iap'), { pedido, resp: st.resp, leu, refaz });
}

// ---------- Empresa › Inteligência artificial ----------
export function telaIaEmpresa(ctx) {
  C = ctx; const E = cfg.ler(), c = I.cfgIA(E), x = I.IAS.find(i => i[0] === c.qual), refaz = () => { const y = scrollY; telaIaEmpresa(ctx); scrollTo(0, y); };
  C.app.innerHTML = `${C.topo('Inteligência artificial', '#/empresa')}<main class="pad form ia">
    <p class="mini">O app monta o pedido com o que você registrou. Você leva para a ferramenta que já usa, cola a resposta e aprova texto por texto.</p>
    <div class="chaves" id="iacf">${chave(c, 'uso', 'Mostrar os botões de IA no app', 'nas fichas, na emissão e nas propostas')}${chave(c, 'nota', 'Avisar no laudo quando houver texto com apoio de IA', 'uma frase no item 3, "Pressupostos e ressalvas"')}</div>
    <h2>Ferramenta</h2><div class="chips">${I.IAS.map(([k, t]) => `<button type="button" class="chip ${c.qual === k ? 'on' : ''}" data-qual="${k}">${t}</button>`).join('')}</div>
    ${c.qual === 'outra' ? `<label class="fld"><span>Nome da ferramenta</span><input id="ianome" value="${esc(c.nome)}"></label>` : ''}
    <div class="cx"><h2>Antes de usar</h2><p>${x?.[3] ? `No ${esc(x[1])}, desligue o uso das suas conversas para treinar a ferramenta: ${esc(x[3])} <a class="t" href="${x[4]}" target="_blank" rel="noopener">Ver a explicação oficial</a>` : 'Desligue, nas configurações da ferramenta, o uso das suas conversas para treinamento.'}</p><p class="mini">Contas de empresa costumam vir com isso desligado. Os menus mudam: se não encontrar, siga a página oficial.</p></div>
    <h2>O que vai e o que não vai</h2>
    <ul class="ia-l"><li><b>Vai:</b> tipo de trabalho, local da ficha, medidas, textos, causas marcadas e a sua anotação.</li><li><b>Não vai:</b> nome, endereço, CPF, CNPJ, telefone e e-mail. O app troca por marcas como [CONTRATANTE] e põe os nomes de volta na resposta.</li><li><b>Fotos:</b> só as que você escolher, como saem no laudo. O que você borrou continua borrado.</li><li><b>Antes de copiar,</b> você pode ver e mudar o pedido.</li></ul>
    <h2>Como o app confere a resposta</h2>
    <ul class="ia-l"><li>Avisa quando aparece norma, item, lei ou valor que não estava nos dados.</li><li>Avisa quando sobra trecho entre colchetes para completar.</li><li>Guarda o que veio da IA em cada laudo, com o texto anterior, para o responsável técnico conferir.</li><li>A IA não emite laudo, não assina, não apaga e não envia nada.</li></ul>
    <h2>Ligação direta</h2><p class="mini">Por enquanto o pedido é copiado e colado. A ligação direta exige uma chave paga, que não pode ficar no aparelho nem no site.</p></main>`;
  ligarCampos(C.$('#iacf'), c, () => mudaE({ uso: c.uso, nota: c.nota })); C.app.querySelectorAll('[data-qual]').forEach(b => { b.onclick = () => { escolhe({ qual: b.dataset.qual }); refaz(); }; });
  if (C.$('#ianome')) C.$('#ianome').oninput = e => escolhe({ nome: e.target.value }); soLer(C.app.querySelector('main'), 'ia', '[data-qual],#ianome', 'As duas primeiras opções valem para a empresa toda: só quem vê o trabalho de todos muda. A ferramenta é escolha sua.');
}

