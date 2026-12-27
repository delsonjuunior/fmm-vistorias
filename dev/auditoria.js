// Varredura das telas do app: o que passa da largura, texto cortado, toque pequeno, letra pequena, contraste baixo, campo ou botão sem nome.
// Uso, no console do app aberto: const { varrer } = await import('/dev/auditoria.js'); await varrer(['#/empresa', '#/clientes'])
const fechado = e => { for (let d = e.closest('details:not([open])'); d; d = d.parentElement?.closest('details:not([open])')) if (!d.querySelector(':scope>summary')?.contains(e)) return true; return false; };   // dentro de uma parte recolhida, mesmo que ela esteja dentro de outra
const vis = e => { if (fechado(e)) return null; const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > .05 ? r : null; };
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
  encostados(raiz).forEach(t => por('textos encostados', t));
  const ids = new Map(); document.querySelectorAll('[id]').forEach(e => ids.set(e.id, (ids.get(e.id) || 0) + 1)); ids.forEach((q, i) => { if (q > 1) por('id repetido', `${i} ×${q}`); });
  return Object.fromEntries(Object.entries(out).map(([k, m]) => [k, [...m].map(([t, q]) => (q > 1 ? `${t} (×${q})` : t))]));
}
// textos de blocos diferentes que se tocam ou se cobrem na mesma linha, como dois valores lado a lado sem espaço
export function encostados(raiz = document) {
  const emLinha = e => /^(inline|contents)$/.test(getComputedStyle(e).display), bloco = e => { while (e.parentElement && emLinha(e)) e = e.parentElement; return e; };
  const solto = e => { for (let x = e; x && x !== document.body; x = x.parentElement) if (/fixed|sticky/.test(getComputedStyle(x).position)) return true; return false; };
  const corte = e => { let c = [-9e4, 9e4]; for (let x = e; x && x !== document.body; x = x.parentElement) if (/hidden|clip|auto|scroll/.test(getComputedStyle(x).overflowX)) { const r = x.getBoundingClientRect(); c = [Math.max(c[0], r.left), Math.min(c[1], r.right)]; } return c; };   // o que passa da caixa some, com reticências
  const l = [], w = document.createTreeWalker(raiz.querySelector('#app main') || document.body, NodeFilter.SHOW_TEXT), g = document.createRange();
  for (let n = w.nextNode(); n; n = w.nextNode()) { const e = n.parentElement; if (!n.textContent.trim() || !e || e.closest('svg,script,style,option,textarea') || !vis(e) || solto(e)) continue; g.selectNodeContents(n); const b = bloco(e), c = corte(e); for (const q of g.getClientRects()) { const r = { left: Math.max(q.left, c[0]), right: Math.min(q.right, c[1]), top: q.top, bottom: q.bottom, height: q.height }; if (r.right - r.left > 1 && r.height > 4) l.push({ r, b, t: n.textContent.trim().replace(/\s+/g, ' ').slice(0, 24) }); } }
  l.sort((a, b) => a.r.top - b.r.top); const out = new Set();
  for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length && l[j].r.top < l[i].r.bottom; j++) {
    const [a, b] = [l[i], l[j]]; if (a.b === b.b || a.b.contains(b.b) || b.b.contains(a.b)) continue; const v = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top); if (v < Math.min(a.r.height, b.r.height) * 0.6) continue;
    const h = Math.max(a.r.left, b.r.left) - Math.min(a.r.right, b.r.right); if (h < 3) { const [x, y] = a.r.left <= b.r.left ? [a, b] : [b, a]; out.add(`${nomeEl(x.b)} "${x.t}" e ${nomeEl(y.b)} "${y.t}" ${Math.round(h)}`); }
  }
  return [...out];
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
// Botões que a tela refaz ao sair de um campo. Quem digita e toca direto em um deles pode perder o toque: o navegador só entrega o clique quando o botão é o mesmo do começo ao fim.
// Muda cada campo de cada tela, com dados de teste, e devolve quantos botões foram trocados ao sair (na hora e até 90 ms depois).
const mudado = e => ({ date: '2027-01-15', time: '10:30', month: '2027-01', number: '12', email: 'a@exemplo.com', tel: '13900001111', url: 'https://exemplo.com' }[e.type] || (/decimal|numeric/.test(e.inputMode) ? '12' : `${e.value} x`.trim()));
const nomeCampo = e => (e.closest('label')?.innerText || e.getAttribute('aria-label') || e.placeholder || e.id || e.name || '').trim().split('\n')[0].slice(0, 40) || nomeEl(e);
export async function trocados(telas, { espera = 450, depois = 90, raiz = '#app' } = {}) {
  const res = {}, bts = () => [...document.querySelectorAll('#app button, #app a[href], #app summary, #app label.btn, #app label.chave, .modal button, .modal label.btn')].filter(vis);
  const campos = () => [...document.querySelectorAll(`${raiz} input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=range]), ${raiz} textarea`)].filter(e => vis(e) && !e.disabled && !e.readOnly);
  for (const t of telas) {
    const abre = async () => { location.hash = t; await dorme(espera); document.querySelectorAll('#app details:not([open])').forEach(d => { d.open = true; }); await dorme(40); }, l = {}; if (t) await abre();
    for (let i = 0, n = campos().length; i < n; i++) {
      const e = campos()[i]; if (!e) break; const nome = nomeCampo(e), antes = bts(), foi = () => antes.filter(b => !b.isConnected);
      e.focus(); e.value = mudado(e); e.dispatchEvent(new Event('input', { bubbles: true })); const dig = foi().length; e.dispatchEvent(new Event('change', { bubbles: true })); const sai = foi().length; await dorme(depois); const fim = foi();
      if (fim.length > dig) l[`${i + 1}. ${nome}`] = `${dig ? `${dig} ao digitar, ` : ''}${sai - dig} ao sair, ${fim.length - sai} logo depois, de ${antes.length}: ${[...new Set(fim.map(txt))].slice(0, 5).join(' | ')}`;
      if (t && (location.hash !== t || document.querySelector('.modal'))) { document.querySelectorAll('.modal').forEach(m => m.remove()); if (location.hash !== t) await abre(); }
    }
    if (Object.keys(l).length) res[t || 'janela'] = l;
  } return res;
}
// O toque que segue a digitação: em cada campo, muda o valor e aperta em seguida outro item, um botão e depois o campo seguinte, com o tempo de uma pessoa entre apertar e soltar.
// Devolve o que se perdeu: o clique que não chegou, o cursor que não ficou no campo e a letra digitada enquanto a tela se refazia. Os cliques param aqui: nenhum botão age de verdade.
// dedo: o celular entrega apertar e soltar juntos. abrir: função que abre a janela a conferir naquela tela, com raiz = '.modal'
export async function toques(telas, { espera = 450, solta = 70, depois = 260, raiz = '#app main', dedo = false, abrir = null } = {}) {
  const res = {}, cont = { campos: 0, refez: 0 }, C = 'input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=range]),textarea,select', cam = () => [...document.querySelectorAll(raiz)].at(-1)?.querySelectorAll(C) || [], campos = () => [...cam()].filter(e => vis(e) && !e.disabled && !e.readOnly);
  const botoes = () => [...([...document.querySelectorAll(raiz)].at(-1)?.querySelectorAll('button,a[href],summary') || [])].filter(b => vis(b) && !b.disabled && !b.matches('.perigo')), quem = e => (e ? `${e.localName} ${e.dataset?.f || e.dataset?.c || e.id || ''} ${e.localName === 'textarea' || e.localName === 'input' ? '' : txt(e)}`.replace(/\d+/g, '').trim() : 'nada');
  let chegou = []; const pega = e => { chegou.push(quem(e.target.closest('button,a[href],summary,label'))); e.preventDefault(); e.stopImmediatePropagation(); }, ev = (t, e, r) => e.dispatchEvent(new (/pointer/.test(t) ? PointerEvent : MouseEvent)(t, { bubbles: true, cancelable: true, composed: true, button: 0, pointerType: dedo ? 'touch' : 'mouse', clientX: r.x + r.width / 2, clientY: r.y + r.height / 2 }));
  for (const t of telas) {
    const abre = async () => { removeEventListener('click', pega, true); document.querySelectorAll('.modal').forEach(m => m.remove()); if (t && location.hash !== t) location.hash = t; else if (t) dispatchEvent(new Event('hashchange')); if (abrir) await abrir(); await dorme(espera); document.querySelectorAll(`${raiz} details:not([open])`).forEach(d => { d.open = true; }); await dorme(40); addEventListener('click', pega, true); }, l = {}; await abre();
    for (let i = 0, n = campos().length; i < n; i++) for (const para of ['botão', 'campo']) {
      let e = campos()[i]; if (!e) { await abre(); e = campos()[i]; if (!e) break; } if (e.localName === 'select') continue; const nome = nomeCampo(e), depoisDele = b => e.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING;
      e.focus(); e.value = mudado(e); e.dispatchEvent(new Event('input', { bubbles: true })); await dorme(40); if (!e.isConnected) { l[`${i + 1}. ${nome}`] = 'a tela se refaz enquanto a pessoa digita'; continue; }
      const alvo = para === 'campo' ? campos()[i + 1] || campos()[i - 1] : botoes().find(b => depoisDele(b) && !b.closest('label')) || botoes()[0]; if (!alvo || alvo === e) continue; cont.campos++; const eq = quem(alvo), r = alvo.getBoundingClientRect(), app = document.querySelector(raiz); chegou = [];
      if (dedo) ev('pointerup', alvo, r); ev('mousedown', alvo, r); e.dispatchEvent(new Event('change', { bubbles: true })); if (alvo.isConnected) alvo.focus({ preventScroll: true }); else if (e.isConnected) e.blur();
      if (!dedo) await dorme(solta); const ficou = alvo.isConnected; if (ficou || !dedo) ev('mouseup', ficou ? alvo : document.body, r); if (ficou && dedo) await dorme(0);
      if (para === 'campo') { await dorme(20); const a = document.activeElement; if (a?.matches('textarea,input:not([type=date]):not([type=time]):not([type=month])') && quem(a) === eq) { a.value += '7'; a.dispatchEvent(new Event('input', { bubbles: true })); } }
      await dorme(depois); const refez = !alvo.isConnected, at = document.activeElement; if (refez) cont.refez++;
      if (para === 'botão' && !ficou && !chegou.includes(eq)) l[`${i + 1}. ${nome} › ${eq}`] = `clique perdido (${chegou.join(', ') || 'nenhum'})`;
      if (para === 'campo' && quem(at) !== eq) l[`${i + 1}. ${nome} › ${eq}`] = `cursor em ${quem(at)}`; else if (para === 'campo' && refez && at.matches('textarea,input:not([type=date]):not([type=time]):not([type=month])') && !/7/.test(at.value)) l[`${i + 1}. ${nome} › ${eq}`] = `a letra digitada se perdeu: ${at.value.slice(0, 30)}`;
      if (t && location.hash !== t || !app?.isConnected && !document.querySelector(raiz) || !abrir && document.querySelector('.modal')) { l.saiu = (l.saiu || 0) + 1; await abre(); }
    }
    removeEventListener('click', pega, true); if (Object.keys(l).length) res[t || 'janela'] = l;
  } return { ...cont, perdidos: res };
}
