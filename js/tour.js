// Tutorial de cada tela: escurece a página, destaca um item por vez e explica o que fazer nele.
// Abre sozinho na primeira vez em cada tela e volta quando a pessoa quiser, no "?" do topo ou em Tutoriais (telatutoriais.js). Os textos ficam em tutoriais.js.
import { LS } from './espaco.js';
import { guardarVoltar } from './seguro.js';
import { TUT, telaDe } from './tutoriais.js';

// ---------- o que a pessoa já viu, só neste aparelho ----------
const K = 'fmm-tutoriais', PEDIDO = 'fmm-tutorial-pedido';
const ler = () => { try { const o = JSON.parse(LS.getItem(K) || '{}'); return { off: !!o.off, v: o.v && typeof o.v === 'object' ? o.v : {} }; } catch { return { off: false, v: {} }; } };
const gravar = o => { try { LS.setItem(K, JSON.stringify(o)); } catch { /* sem espaço: o tutorial só aparece de novo */ } };
export const ligado = () => !ler().off;
export const ligar = s => gravar({ ...ler(), off: !s });
// v[tela]: lista com os títulos dos passos já vistos (ou pulados). O que aparece depois na tela, como o primeiro recebimento, é explicado quando surge. 1, das versões até a 4.2: tudo o que havia na época, ou seja, menos os passos marcados como novos
const vistos = k => { const x = ler().v[k]; return Array.isArray(x) ? x : x === 1 ? TUT[k].p.filter(p => !p[3]?.novo).map(p => p[1]) : []; };
export const viu = k => vistos(k).length > 0;
export const zerar = () => gravar({ off: false, v: {} });
export const quantosViu = () => Object.keys(TUT).filter(viu).length;
const marcar = (k, ps) => { const o = ler(); o.v[k] = [...new Set([...vistos(k), ...(ps || TUT[k].p).map(p => p[1])])]; gravar(o); };
// pede para um tutorial abrir quando a tela dele aparecer, mesmo que já tenha sido visto
export const pedir = k => { try { sessionStorage.setItem(PEDIDO, k); } catch { /* sem isso, a pessoa toca no "?" */ } };
const pedido = k => { try { if (sessionStorage.getItem(PEDIDO) !== k) return false; sessionStorage.removeItem(PEDIDO); return true; } catch { return false; } };

// ---------- achar o item de cada passo ----------
// dentro de um cartão recolhido o item tem medida, mas não aparece: só o título do cartão conta
const recolhido = e => { for (let d = e.closest('details:not([open])'); d; d = d.parentElement?.closest('details:not([open])')) if (e.closest('summary')?.parentElement !== d && e !== d) return true; return false; };
const visivel = e => { if (e.closest('[hidden]') || recolhido(e)) return false; const r = e.getBoundingClientRect(); return r.width > 3 && r.height > 3 && getComputedStyle(e).visibility !== 'hidden'; };
// passo: [alvo, título, texto, extra]. alvo: seletor, ou [seletor, texto que o item precisa ter]; " || " separa alternativas, na ordem. extra: { em: destaca o bloco em volta, mais: junta os próximos n irmãos }
export function achar([alvo, , , x = {}], raiz = document) {
  if (!alvo) return []; const [css, re] = Array.isArray(alvo) ? alvo : [alvo];
  for (const s of css.split(' || ')) {
    let e = [...raiz.querySelectorAll(s)].find(q => visivel(q) && (!re || re.test(q.innerText || q.getAttribute('aria-label') || ''))); if (!e) continue;
    if (x.em) e = e.closest(x.em) || e; const l = [e]; for (let i = 0; i < (x.mais || 0); i++) { const p = l.at(-1).nextElementSibling; if (!p) break; l.push(p); }
    return l.filter(visivel);
  }
  return [];
}
// só os passos que existem na tela de agora: o que não aparece (sem dados, em outro tipo de laudo) é pulado
export const passosNaTela = (k, raiz = document) => (TUT[k]?.p || []).filter(p => !p[0] || achar(p, raiz).length);
export const textoDo = (p, e = null) => (typeof p[2] === 'function' ? p[2](e) : p[2]);

// ---------- a janela ----------
let T = null, avisar = () => {};   // T: o tutorial aberto
const caixa = l => { const r = l.map(e => e.getBoundingClientRect()), x = Math.min(...r.map(a => a.left)), y = Math.min(...r.map(a => a.top)); return { x, y, x1: Math.max(...r.map(a => a.right)), y1: Math.max(...r.map(a => a.bottom)) }; };
// até onde vai a parte de cima que fica parada na tela: a barra e as abas
const barra = () => Math.max(0, ...[...document.querySelectorAll('.topo,.abas,.indice')].filter(visivel).map(e => e.getBoundingClientRect()).filter(r => r.top < 130).map(r => r.bottom));
const PARADO = '.topo,.abas,.indice,.tela-cheia,#menu,.arr-b';
function trazer(l) {
  const e = l[0]; e.scrollIntoView({ block: 'nearest', inline: 'center' }); if (e.closest(PARADO)) return;
  const r = caixa(l), t = barra(), h = innerHeight - t, c = T.card.offsetHeight + 30, alto = Math.min(r.y1 - r.y, Math.max(80, h - c - 24));
  if (r.y >= t + 8 && r.y1 <= innerHeight - 10 && (r.y1 + c <= innerHeight || r.y - c >= 6)) return;   // já cabe onde está: a página não se mexe
  scrollBy(0, Math.round(r.y - t - Math.max(14, (h - c - alto) / 2)));   // o item e o cartão juntos, no meio da parte livre
}
function por() {
  if (!T) return; const { card, luz, no } = T, borda = parseFloat(getComputedStyle(no).paddingBottom) || 0, W = document.documentElement.clientWidth, H = innerHeight - borda, cw = card.offsetWidth, ch = card.offsetHeight, M = 12, V = 15;   // borda: a faixa de gestos do aparelho
  if (T.l.length && !T.l[0].isConnected) T.l = achar(T.ps[T.i], T.raiz);   // a tela foi refeita por baixo
  no.classList.toggle('so', !T.l.length); const lim = (v, a, b) => Math.min(Math.max(v, a), Math.max(a, b));
  if (!T.l.length) { luz.style.cssText = `left:${W / 2}px;top:${H / 2}px;width:0;height:0`; card.style.left = `${(W - cw) / 2}px`; card.style.top = `${Math.max(M, (H - ch) / 2)}px`; card.dataset.lado = ''; return; }
  const r = caixa(T.l), P = 6, t = T.l[0].closest(PARADO) ? 3 : Math.max(3, barra() + 2), x = lim(r.x - P, 3, W - 20), x1 = lim(r.x1 + P, x + 16, W - 3); let y = lim(r.y - P, t, H - 40), y1 = lim(r.y1 + P, y + 16, H - 3), top, left = lim((x + x1) / 2 - cw / 2, M, W - cw - M), lado;
  if (y1 + V + ch <= H - M) { top = y1 + V; lado = 'b'; }
  else if (y - V - ch >= M) { top = y - V - ch; lado = 'c'; }
  else if (x1 + V + cw <= W - M) { left = x1 + V; top = lim(y, M, H - ch - M); lado = 'd'; }
  else if (x - V - cw >= M) { left = x - V - cw; top = lim(y, M, H - ch - M); lado = 'e'; }
  else { y1 = Math.max(y + 48, H - M - ch - V); top = Math.min(y1 + V, H - ch - M); lado = 'b'; }   // item alto demais: destaca o começo dele e deixa o cartão embaixo
  luz.style.cssText = `left:${x}px;top:${y}px;width:${x1 - x}px;height:${y1 - y}px`; card.style.left = `${left}px`; card.style.top = `${top}px`; card.dataset.lado = lado;
  card.style.setProperty('--seta', `${lado === 'b' || lado === 'c' ? lim((x + x1) / 2 - left, 24, cw - 24) : lim((y + y1) / 2 - top, 24, ch - 24)}px`);
}
function passo(i) {
  const n = T.ps.length; T.i = i; const p = T.ps[i]; T.l = achar(p, T.raiz); if (p[0] && !T.l.length && n > 1) { T.ps.splice(i, 1); return passo(Math.min(i, n - 2)); }   // sumiu enquanto a pessoa lia
  const { card } = T, $ = s => card.querySelector(s); $('b').textContent = p[1]; $('p').textContent = textoDo(p, T.l[0]); $('.tour-n').textContent = n > 1 ? `${i + 1} de ${n}` : '';
  $('[data-tr="v"]').hidden = !i; $('[data-tr="x"]').hidden = i === n - 1; $('[data-tr="p"]').textContent = i === n - 1 ? 'Entendi' : 'Próximo'; $('[data-tr="p"]').focus({ preventScroll: true });
  if (T.l.length) trazer(T.l); por();
}
const andar = d => { if (!T) return; const i = T.i + d; if (i < 0) return; if (i >= T.ps.length) return fechar(true); passo(i); };
// fim: a pessoa terminou ou pulou, e o tutorial não abre mais sozinho. Sem isso (mudou de tela no meio), ele volta na próxima vez
export function fechar(fim = false) {
  if (!T) return; const { k, no, foco, y, h, soltar, rel, i, ps, rol, folga } = T; T = null; clearInterval(rel); no.remove(); folga.remove(); removeEventListener('resize', por); removeEventListener('scroll', por, true); document.removeEventListener('keydown', tecla, true); soltar();
  if (fim) { const primeira = !quantosViu(), acabou = i === ps.length - 1; marcar(k, acabou ? ps : null); if (primeira && !acabou) avisar('Para rever, toque no "?" no topo da tela.', 4500); }
  rol.forEach(([e, t, l]) => { e.scrollTop = t; e.scrollLeft = l; }); if (location.hash === h) scrollTo(0, y); if (foco?.isConnected) foco.focus({ preventScroll: true });
}
function tecla(e) {
  if (!T) return; const bs = [...T.card.querySelectorAll('button')].filter(b => !b.hidden), a = bs.indexOf(document.activeElement);
  if (e.key === 'Escape') fechar(true); else if (e.key === 'ArrowRight') andar(1); else if (e.key === 'ArrowLeft') andar(-1); else if (e.key === 'Tab') bs[(a + (e.shiftKey ? -1 : 1) + bs.length) % bs.length].focus(); else if (e.key === 'Enter' || e.key === ' ') { e.stopPropagation(); return; }
  e.preventDefault(); e.stopPropagation();
}
export function mostrar(k, raiz = document, ps = passosNaTela(k, raiz)) {
  fechar(); clearTimeout(espera); if (!ps.length) return false;
  const aj = achar(['[data-tour]'], raiz); if (!quantosViu() && aj.length) ps = ps.concat([['[data-tour]', 'Reveja quando quiser', 'Este passo a passo abre só na primeira vez em cada tela. Para ver de novo, toque aqui. Para desligar, abra o menu e entre em Tutoriais.']]);
  const nova = viu(k) && ps.every(p => p[3]?.novo) ? '<small class="tour-nv">Novo nesta tela</small>' : '';   // a pessoa já conhecia a tela: diz por que o tutorial voltou
  const no = document.createElement('div'); no.className = 'tour'; no.innerHTML = `<div class="tour-l"></div><div class="tour-c" role="dialog" aria-modal="true" aria-label="Como usar esta tela"><div aria-live="polite">${nova}<b></b><p></p></div><div class="tour-b"><span class="tour-n"></span><button type="button" class="btn link" data-tr="x">Pular</button><button type="button" class="btn sec" data-tr="v">Voltar</button><button type="button" class="btn prim" data-tr="p">Próximo</button></div></div>`;
  T = { k, raiz, ps, i: 0, l: [], no, luz: no.firstChild, card: no.lastChild, foco: document.activeElement, y: scrollY, h: location.hash, rol: [...raiz.querySelectorAll('.abas,.indice,.ferr,.an-lado')].map(e => [e, e.scrollTop, e.scrollLeft]), soltar: guardarVoltar(() => fechar(true)), rel: setInterval(por, 300) };
  T.folga = document.createElement('div'); T.folga.className = 'tour-f'; if (raiz === document) document.body.append(T.folga);   // no fim da página, o último item também precisa subir para dar lugar ao cartão
  document.body.append(no);
  no.addEventListener('click', e => { const b = e.target.closest('[data-tr]'); if (b) return b.dataset.tr === 'x' ? fechar(true) : andar(b.dataset.tr === 'v' ? -1 : 1); if (!e.target.closest('.tour-c') && T?.l.length) { const r = T.luz.getBoundingClientRect(); if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) andar(1); } });   // tocar no item destacado também avança
  no.addEventListener('wheel', e => e.preventDefault(), { passive: false }); no.addEventListener('touchmove', e => { if (!e.target.closest('.tour-c')) e.preventDefault(); }, { passive: false });
  addEventListener('resize', por); addEventListener('scroll', por, true); document.addEventListener('keydown', tecla, true);
  passo(0); requestAnimationFrame(() => no.classList.add('on')); return true;
}
export const aberto = () => T?.k || '';

// ---------- quando abre ----------
let espera = 0, parado = false, digitou = false, tocou = 0;
addEventListener('input', () => { digitou = true; }, true); addEventListener('pointerdown', () => { tocou = Date.now(); }, true);
export const pausar = (s = true) => { parado = s; if (s) { clearTimeout(espera); fechar(); } };   // testes: nada abre sozinho
// chamado quando uma tela aparece. direto: a pessoa veio resolver um campo certo (de uma pendência), então o tutorial fica para depois
export function chegou(k, { raiz = document, direto = false } = {}) {
  clearTimeout(espera); if (T && T.raiz === document && (T.h !== location.hash || T.k !== k)) fechar(); if (T || !TUT[k]) return;
  const quer = pedido(k), ja = vistos(k); if (!quer && (parado || direto || !ligado() || TUT[k].p.every(p => ja.includes(p[1])))) return;
  const h = location.hash; let n = 0; digitou = false;
  const vai = () => {
    if (location.hash !== h || T || (raiz !== document && !raiz.isConnected) || digitou) return;   // quem já começou a escrever sabe o que quer: fica para a próxima vez
    if (document.hidden || document.body.classList.contains('menu-on') || document.querySelector('.modal,[data-antes]') || (raiz === document && document.querySelector('.tela-cheia')) || Date.now() - tocou < 450) { if (++n < 600) espera = setTimeout(vai, 400); return; }
    if (TUT[k].ate && !raiz.querySelector(TUT[k].ate) && ++n < 12) { espera = setTimeout(vai, 400); return; }   // a parte que demora a aparecer também entra na explicação
    const ps = passosNaTela(k, raiz); mostrar(k, raiz, quer ? ps : ps.filter(p => !ja.includes(p[1])));
  };
  espera = setTimeout(vai, 550);
}
const PONTO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.300 9.400a2.750 2.750 0 1 1 4 2.450c-.850.450-1.300 1-1.300 1.900M12 16.900v.1"/></svg>';
export const botaoTour = k => (TUT[k] ? `<button type="button" class="lupa aj" data-tour="${k}" aria-label="Como usar esta tela">${PONTO}</button>` : '');
export function iniciarTour({ toast }) {
  avisar = toast;
  document.addEventListener('click', e => { const b = e.target.closest?.('[data-tour]'); if (b && !T) mostrar(b.dataset.tour, b.closest('.tela-cheia') || document); });
  // editores de tela cheia (croqui, fotos, assinatura): trazem data-tut com o nome do tutorial, e o "?" entra ao lado do título
  new MutationObserver(l => l.forEach(m => m.addedNodes.forEach(n => { const k = n.dataset?.tut; if (!k || !TUT[k]) return; n.querySelector('.tc-topo b')?.insertAdjacentHTML('afterend', botaoTour(k)); chegou(k, { raiz: n }); }))).observe(document.body, { childList: true });
}
export { telaDe };
