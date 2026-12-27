// ajudas para percorrer as telas como uma pessoa faria e anotar o nome exato de cada botão (guia de testes)
export const pausa = ms => new Promise(r => setTimeout(r, ms));
const visivel = e => e.offsetParent !== null || getComputedStyle(e).position === 'fixed';
const raiz = () => [...document.querySelectorAll('.tela-cheia, .modal')].filter(visivel).at(-1) || document.querySelector('#app');
export const pula = () => { const b = [...document.querySelectorAll('.tour button, .tour a')].find(x => x.innerText.trim() === 'Pular'); b?.click(); return !!b; };
export const ver = (n = 1200, de = 0) => (location.hash + ' :: ' + raiz().innerText.replace(/\n+/g, ' | ')).slice(de, de + n);
export const vai = async (h, n = 1200) => { location.hash = h; await pausa(900); pula(); await pausa(200); return ver(n); };
export const toca = async (re, n = 1200, i = 0) => {
  const l = [...raiz().querySelectorAll('button, a, label, summary, [role=button]')].filter(b => visivel(b) && re.test(b.innerText.trim()));
  if (!l[i]) return 'NÃO ACHEI ' + re; l[i].click(); await pausa(900); pula(); await pausa(200); return ver(n);
};
export const poe = (rot, v, i = 0) => {
  const c = [...raiz().querySelectorAll('input, textarea, select')].filter(x => visivel(x) && (x.closest('label')?.innerText || x.getAttribute('aria-label') || x.placeholder || '').trim().startsWith(rot))[i];
  if (!c) return rot + ' ?'; c.focus(); c.value = v; c.dispatchEvent(new Event('input', { bubbles: true })); c.dispatchEvent(new Event('change', { bubbles: true })); c.blur(); return 'ok';
};
export const foto = (t, w = 1600, h = 1200) => new Promise(ok => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  g.fillStyle = '#b9a48c'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = '600 80px sans-serif'; g.fillText(t, 80, h / 2);
  c.toBlob(b => ok(new File([b], t + '.jpg', { type: 'image/jpeg' })), 'image/jpeg', .9);
});
export const arquivos = async (sel, fs) => { const i = raiz().querySelector(sel) || document.querySelector(sel), d = new DataTransfer(); fs.forEach(f => d.items.add(f)); i.files = d.files; i.dispatchEvent(new Event('change', { bubbles: true })); await pausa(1800); return ver(400); };
export const botoes = () => [...raiz().querySelectorAll('button, a.btn, label.btn, summary')].filter(visivel).map(b => (b.innerText || b.getAttribute('aria-label') || b.title || '').trim().replace(/\s+/g, ' ').slice(0, 60)).filter(Boolean);
export const ligar = () => Object.assign(window, { pausa, pula, ver, vai, toca, poe, foto, arquivos, botoes });
