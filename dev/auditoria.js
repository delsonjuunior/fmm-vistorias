// Varredura das telas do app: o que passa da largura, texto cortado, toque pequeno, letra pequena, contraste baixo, campo ou botão sem nome.
// Uso, no console do app aberto: const { varrer } = await import('/dev/auditoria.js'); await varrer(['#/empresa', '#/clientes'])
const vis = e => { if (e.closest('details:not([open])') && !e.closest('summary')) return null; const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > .05 ? r : null; };
const nomeEl = e => `${e.tagName.toLowerCase()}${e.id ? `#${e.id}` : ''}${typeof e.className === 'string' && e.className ? `.${e.className.trim().split(/\s+/).slice(0, 3).join('.')}` : ''}`;
const txt = e => (e.innerText || e.value || e.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 32);
const cor = s => { const m = String(s).match(/[\d.]+/g)?.map(Number); return m ? { r: m[0], g: m[1], b: m[2], a: m[3] ?? 1 } : { r: 0, g: 0, b: 0, a: 0 }; };
const sobre = (c, f) => ({ r: c.r * c.a + f.r * (1 - c.a), g: c.g * c.a + f.g * (1 - c.a), b: c.b * c.a + f.b * (1 - c.a), a: 1 });
const lum = c => { const f = x => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }; return .2126 * f(c.r) + .7152 * f(c.g) + .0722 * f(c.b); };
const razao = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
// fundo real: junta as cores dos elementos de trás; com imagem ou degradê, não dá para calcular
function fundo(e) { const l = []; for (let x = e; x; x = x.parentElement) { const s = getComputedStyle(x); if (s.backgroundImage !== 'none') return null; const c = cor(s.backgroundColor); if (c.a > 0) { l.push(c); if (c.a >= 1) break; } } return l.reverse().reduce((f, c) => sobre(c, f), { r: 255, g: 255, b: 255, a: 1 }); }
// a área de toque pode ser maior que o desenho (::after com folga): testa pontos a 18 px do centro
function area(e, r) { let x = r.left + r.width / 2, y = r.top + r.height / 2; if (y < 60 || y > innerHeight - 24) { e.scrollIntoView({ block: 'center' }); const q = e.getBoundingClientRect(); x = q.left + q.width / 2; y = q.top + q.height / 2; } return [[0, -18], [0, 18], [-18, 0], [18, 0]].every(([a, b]) => { const p = document.elementFromPoint(x + a, y + b); return p && (p === e || e.contains(p)); }); }
export function olhar(raiz = document) {
  const out = {}, por = (k, t) => { (out[k] ||= new Map()).set(t, (out[k].get(t) || 0) + 1); }, W = document.documentElement.clientWidth;
  if (document.documentElement.scrollWidth > W + 1) por('passa da largura', `página com ${document.documentElement.scrollWidth} de ${W}`);
  const rola = e => { for (let x = e.parentElement; x; x = x.parentElement) { const s = getComputedStyle(x); if (/auto|scroll|hidden|clip/.test(s.overflowX) && x !== document.body && x !== document.documentElement) return true; } return false; };
  raiz.querySelectorAll('body *').forEach(e => {
    if (e.closest('svg,canvas') && e.tagName !== 'svg') return; const r = vis(e); if (!r) return; const s = getComputedStyle(e), proprio = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
    if (r.right > W + 1 && !rola(e) && s.position !== 'fixed') por('passa da largura', `${nomeEl(e)} "${txt(e)}" +${Math.round(r.right - W)}`);
    if (proprio && e.scrollWidth > e.clientWidth + 2 && e.clientWidth > 0 && /hidden|clip/.test(s.overflowX)) por('texto cortado', `${nomeEl(e)} "${txt(e)}"`);
    if (proprio) {
      const px = parseFloat(s.fontSize); if (px < 12) por('letra menor que 12', `${nomeEl(e)} ${px} "${txt(e)}"`);
      const f = fundo(e); if (f && !e.disabled && !e.closest('[disabled],[aria-disabled=true]')) { const q = razao(sobre(cor(s.color), f), f), gr = px >= 24 || (px >= 18.6 && +s.fontWeight >= 700); if (q < (gr ? 3 : 4.5)) por('contraste baixo', `${nomeEl(e)} ${q.toFixed(1)} "${txt(e)}"`); }
      if (/\bundefined\b|\bNaN\b|\[object|\bnull\b/.test(e.textContent) && e.children.length === 0) por('texto com defeito', `${nomeEl(e)} "${txt(e)}"`);
    }
    if (e.matches('a[href],button,input:not([type=hidden]),select,textarea,summary,[role=button],[role=tab]')) {
      const lab = e.closest('label'), a = lab && /checkbox|radio|file/.test(e.type) ? lab.getBoundingClientRect() : r;
      if (!e.disabled && !(e.matches('a,button') && s.display === 'inline') && (a.height < 40 || a.width < 40) && !area(e, a)) por('toque pequeno', `${nomeEl(e)} ${Math.round(a.width)}×${Math.round(a.height)} "${txt(e)}"`);
      const nome = e.getAttribute('aria-label') || e.title || (e.matches('input,select,textarea') ? lab?.innerText.trim() || (e.id && document.querySelector(`label[for="${CSS.escape(e.id)}"]`)?.innerText) || (e.getAttribute('aria-labelledby') ? 'ok' : '') : e.innerText.trim() || e.querySelector('img[alt]:not([alt=""])')?.alt);
      if (!nome) por('sem nome', `${nomeEl(e)} "${e.placeholder || ''}"`);
      if (e.matches('input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=range]):not([type=color]),select,textarea') && parseFloat(s.fontSize) < 16) por('campo com letra menor que 16', `${nomeEl(e)} ${s.fontSize}`);
      if (e.matches('input,select,textarea')) { const c = naoCabe(e); if (c) por('campo cortado', `${nomeEl(e)}[${e.dataset.f || e.dataset.c || e.name || e.closest('label')?.innerText.slice(0, 24).replace(/\n/g, ' ') || ''}] ${c}`); }
    }
    if (e.tagName === 'IMG' && !e.hasAttribute('alt')) por('imagem sem descrição', nomeEl(e));
  });
  const ids = new Map(); document.querySelectorAll('[id]').forEach(e => ids.set(e.id, (ids.get(e.id) || 0) + 1)); ids.forEach((q, i) => { if (q > 1) por('id repetido', `${i} ×${q}`); });
  return Object.fromEntries(Object.entries(out).map(([k, m]) => [k, [...m].map(([t, q]) => (q > 1 ? `${t} (×${q})` : t))]));
}
// o que está escrito no campo (ou o exemplo, se vazio) cabe nele? Lista de escolha: a opção escolhida, com a folga da seta
const regua = document.createElement('canvas').getContext('2d');
function naoCabe(e) {
  if (e.matches('textarea')) return e.scrollHeight > e.clientHeight + 3 ? `texto de ${e.scrollHeight} em ${e.clientHeight} de altura` : '';
  if (!e.matches('select') && !/^(text|search|tel|email|url|)$/.test(e.getAttribute('type') || '')) return '';
  const s = getComputedStyle(e), t = e.matches('select') ? e.selectedOptions[0]?.textContent.trim() : e.value || e.placeholder, livre = e.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight) - (e.matches('select') && s.appearance !== 'none' ? 18 : 0); if (!t) return '';
  regua.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`; const w = regua.measureText(t).width; return w > livre + 1 ? `"${t.slice(0, 60)}" ${Math.round(w)} em ${Math.round(livre)}` : '';
}
const dorme = ms => new Promise(r => setTimeout(r, ms));
export async function varrer(telas, { espera = 450, so = null, max = 6 } = {}) {
  const res = {}; for (const t of telas) {
    location.hash = t; await dorme(espera); for (let i = 0; i < 10 && !document.querySelector('#app')?.children.length; i++) await dorme(200);
    document.querySelectorAll('#app details:not([open])').forEach(d => { d.open = true; }); await dorme(60);   // o que está recolhido também conta
    const o = olhar(), l = {}; for (const [k, v] of Object.entries(o)) if (!so || so.includes(k)) l[k] = v.length > max ? [...v.slice(0, max), `… mais ${v.length - max}`] : v; res[t] = l;
  } return res;
}
// junta por tipo de problema e por elemento, com as telas onde aparece
export async function resumo(telas, op) { const r = await varrer(telas, { ...op, max: 999 }), m = {}; for (const [t, o] of Object.entries(r)) for (const [k, l] of Object.entries(o)) for (const x of l) { const c = x.replace(/"[^"]*"|\(×\d+\)|\+\d+/g, '').replace(/\d+×\d+/, z => z).trim(); (m[k] ||= {}); (m[k][c] ||= { q: 0, ex: x, em: new Set() }).q++; m[k][c].em.add(t.replace(/^#\//, '')); } return Object.fromEntries(Object.entries(m).map(([k, o]) => [k, Object.values(o).sort((a, b) => b.em.size - a.em.size).map(x => `${x.ex} · ${x.em.size} tela${x.em.size > 1 ? 's' : ''}: ${[...x.em].slice(0, 3).join(', ')}`)])); }
