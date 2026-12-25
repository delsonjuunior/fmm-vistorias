// Toque, cursor e data digitada quando a tela se refaz.
// Ao sair de um campo, muitas telas se refazem para atualizar contas e avisos. O botão ou o campo que a pessoa acabou de tocar some junto, e o navegador
// descarta o toque: seria preciso tocar duas vezes. Aqui o toque vale para o item igual que ficou no lugar, e o cursor volta para onde estava ou para onde ia.
import { ehIOS } from './aparelho.js';

const CAMPO = 'input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=range]),select,textarea', TOCA = 'button,a[href],summary,label,input,select,textarea', JANELA = '.modal,.tela-cheia,.tour';
const DATA = /^(date|time|month)$/, IDENT = /^(data-|id$|href$|name$|type$|aria-label$)/, LIMITE = 1500, agora = () => performance.now(), ehCampo = e => !!e.matches?.(CAMPO);

// o que identifica um item: as marcas dele, as de quem está em volta e, em um botão, o texto sem os números. Endereço de fora (mapa, WhatsApp) muda com o que foi digitado e não conta
const marcas = e => [...e.attributes].filter(a => IDENT.test(a.name) && !(a.name === 'href' && a.value[0] !== '#')).map(a => `[${a.name}="${CSS.escape(a.value)}"]`).join('');
const volta = e => { let t = ''; for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) if (p.id || p.matches(JANELA) || Object.keys(p.dataset).length) t += `${p.localName}${marcas(p)} `; return t; };
const texto = e => (ehCampo(e) ? '' : e.textContent.replace(/[\d\s.,]+/g, '').slice(0, 60));
const iguais = a => [...document.querySelectorAll(a.sel)].filter(e => volta(e) === a.em && texto(e) === a.txt);
const anotar = (e, x) => { const a = { e, sel: e.localName + marcas(e), em: volta(e), txt: texto(e), h: location.hash, era: e.value, ...x }, l = iguais(a); a.n = l.indexOf(e); a.de = l.length; return a; };
function achar(a) {
  const l = iguais(a), e = l.length === a.de ? l[a.n] : l.length === 1 ? l[0] : null; if (!e || e.disabled) return null;
  const j = [...document.querySelectorAll(JANELA)].at(-1); return j && !j.contains(e) ? null : e;   // uma janela abriu por cima: o que está atrás dela não vale mais
}

// alvo: onde o cursor está (foi) ou deve ficar. toque: o que foi apertado. espera: a data que ainda está sendo digitada
let alvo = null, toque = null, clicou = false, mouse = -1e4, dedo = -1e4, tecla = { k: '', t: -1e4, e: null }, espera = null, rel = 0;
const abrir = e => { if (e.localName !== 'select' && !(DATA.test(e.type) && matchMedia('(pointer: coarse)').matches)) return; try { e.showPicker(); } catch { /* o navegador não deixa abrir sozinho */ } };

// ---------- toque ----------
function resgatar(a) {
  if (clicou || a !== toque || ehCampo(a.e) || a.e.isConnected || a.h !== location.hash) return; toque = null;
  const b = achar(a); if (b && !b.matches('.perigo')) b.click();   // apagar nunca vale por tabela
}
addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') dedo = agora(); }, true);
addEventListener('mousedown', e => {
  if (e.button) return; toque = alvo = null; clicou = false; mouse = agora(); let b = e.target.closest?.(TOCA); if (b?.localName === 'label') b = b.control; if (!b) return;
  const a = toque = anotar(b, { x: e.clientX, y: e.clientY, foi: document.activeElement === b }); if (ehCampo(b)) alvo = a;
  if (mouse - dedo < 800) setTimeout(() => resgatar(a));   // no toque com o dedo, apertar e soltar chegam juntos
}, true);
addEventListener('click', e => { if (e.isTrusted && e.target.closest?.(TOCA)) clicou = true; }, true);
addEventListener('mouseup', e => { const a = toque; if (a && !e.button && Math.hypot(e.clientX - a.x, e.clientY - a.y) < 12) setTimeout(() => resgatar(a)); }, true);

// ---------- cursor ----------
addEventListener('focusin', e => { const t = e.target; if (ehCampo(t) || t.matches?.(TOCA) && t.matches(':focus-visible')) alvo = anotar(t, { foi: true }); }, true);
addEventListener('focusout', e => {
  if (espera === e.target) terminar(); const a = alvo;
  if (a?.e === e.target) setTimeout(() => { if (alvo === a && a.e.isConnected && document.activeElement !== a.e) alvo = null; });
}, true);
addEventListener('keydown', e => {
  const t = e.target; tecla = { k: e.key, t: agora(), e: t };
  if (e.key === 'Enter') { if (t.matches?.('input,select,textarea.cresce')) alvo = null; if (espera === t) terminar(); return; }   // terminou o campo: o teclado do celular não abre de novo
  if (e.key !== 'Tab' || e.altKey || e.ctrlKey || e.metaKey) return;
  const r = [...document.querySelectorAll(JANELA)].at(-1) || document, l = [...r.querySelectorAll('button,a[href],summary,input,select,textarea,[tabindex]')].filter(x => !x.disabled && x.tabIndex >= 0 && x.getClientRects().length), i = l.indexOf(document.activeElement), p = i < 0 ? null : l[i + (e.shiftKey ? -1 : 1)], antes = alvo;
  alvo = p ? anotar(p, { tab: true }) : null; setTimeout(() => { if (antes && antes.e === document.activeElement) alvo = antes; });   // dentro de uma data, a tecla Tab só passa do dia para o mês
}, true);

// ---------- data digitada ----------
// no computador, o navegador avisa a mudança a cada número da data, e no iPhone, a cada giro da roda. A tela só se refaz quando a pessoa termina e sai do campo
addEventListener('change', e => {
  const t = e.target, q = agora(); if (!ehCampo(t)) return;
  if (e.isTrusted && DATA.test(t.type)) {
    // entre o dia e o mês, o cursor some por um instante: só depois dá para saber se a pessoa saiu mesmo do campo
    if (tecla.e === t && q - tecla.t < LIMITE || ehIOS() || toque?.e === t && q - mouse < 700 && document.activeElement !== t) { e.stopImmediatePropagation(); espera = t; setTimeout(() => { if (espera === t && document.activeElement !== t) terminar(); }); return; }
    espera = null; ano(t);
  }
  if (toque?.e === t) toque = null;   // lista em que a pessoa já escolheu: não abre de novo
  if (document.hasFocus() && q - mouse > 700 && !(q - tecla.t < 300 && (tecla.k === 'Tab' || t.localName === 'select'))) alvo = null;   // saiu sem tocar em outro lugar (o "OK" do teclado): o cursor não volta
}, true);
// ano com dois números: 27 é 2027, 85 é 1985
function ano(t) {
  const a = /^\d+-/.test(t.value) ? parseInt(t.value, 10) : 100; if (a > 99) return;
  t.value = `${(a > new Date().getFullYear() % 100 + 20 ? 1900 : 2000) + a}${t.value.slice(4)}`; t.dispatchEvent(new Event('input', { bubbles: true }));
}
function terminar() { const t = espera; espera = null; if (t?.isConnected) { ano(t); t.dispatchEvent(new Event('change', { bubbles: true })); } }
addEventListener('hashchange', terminar, true); addEventListener('pagehide', terminar, true);

// ---------- a tela se refez ----------
function voltar() {
  const a = alvo; if (!a || a.e.isConnected) return; const at = document.activeElement;
  if (a.h !== location.hash || at && at !== document.body || agora() - (a.sumiu ||= agora()) > LIMITE) { alvo = null; return; }
  const e = achar(a); if (!e) return;   // a tela ainda está sendo montada: a próxima mudança chama de novo
  const abre = toque?.e === a.e && agora() - mouse < 900, v = a.foi && a.e.value !== a.era ? a.e.value : null; let c = null; try { if (a.foi) c = [a.e.selectionStart, a.e.selectionEnd]; } catch { /* campo sem cursor */ }
  if (toque?.e === a.e) toque = null; e.focus({ preventScroll: true }); if (abre) abrir(e); if (!e.matches('input,textarea') || DATA.test(e.type)) return;
  if (v !== null && e.value !== v) { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }   // o que foi digitado enquanto a tela se refazia
  try { const n = e.value.length; e.setSelectionRange(...(c?.[0] != null ? [Math.min(c[0], n), Math.min(c[1], n)] : a.tab ? [0, e.localName === 'input' ? n : 0] : [n, n])); } catch { /* campo de número não tem cursor */ }   // pela tecla Tab, o navegador já marca o texto inteiro
}
new MutationObserver(() => { if (!alvo || alvo.e.isConnected) return; if (alvo.foi) voltar(); clearTimeout(rel); rel = setTimeout(voltar); }).observe(document.documentElement, { childList: true, subtree: true });
