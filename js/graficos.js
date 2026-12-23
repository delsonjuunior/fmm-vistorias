// Gráficos da gestão em SVG, sem biblioteca. Todo valor do gráfico também aparece em tabela.
// Azul e terracota: par conferido para quem tem daltonismo (verde com terracota se confunde).
import { brl, val, curto, MESES } from './gestao.js';

const NS = 'http://www.w3.org/2000/svg', el = (n, a = {}, pai) => { const e = document.createElementNS(NS, n); Object.entries(a).forEach(([k, v]) => e.setAttribute(k, v)); pai?.appendChild(e); return e; };
export const CORES = { rec: '#2F6FB0', desp: '#B15C34' };
const passo = max => { const b = 10 ** Math.floor(Math.log10(max || 1)); return [1, 2, 2.5, 5, 10].map(x => x * b / 2.5).find(x => max / x <= 4) || b * 4; };
const mesCurto = m => MESES[+m.slice(5, 7) - 1].slice(0, 3);

// colunas por mês, duas séries. dados: [{ m: 'aaaa-mm', rec, desp }]
export function colunasMes(cx, dados, nomes = ['Recebido', 'Pago']) {
  const S = [['rec', nomes[0]], ['desp', nomes[1]]], max = Math.max(...dados.flatMap(d => [d.rec, d.desp]));
  cx.classList.add('graf'); cx.innerHTML = `<div class="graf-l">${S.map(([k, t]) => `<span><i style="background:${CORES[k]}"></i>${t}</span>`).join('')}</div><div class="graf-c"></div><details class="graf-t"><summary>Ver em tabela</summary><table><caption>valores em reais</caption><thead><tr><th>Mês</th>${S.map(s => `<th>${s[1]}</th>`).join('')}<th>Resultado</th></tr></thead><tbody>${dados.map(d => `<tr><th>${mesCurto(d.m)}/${d.m.slice(2, 4)}</th><td>${val(d.rec)}</td><td>${val(d.desp)}</td><td>${val(d.rec - d.desp).replace('-', '−')}</td></tr>`).join('')}</tbody></table></details>`;
  const box = cx.querySelector('.graf-c');
  const desenhar = () => {
    const W = box.clientWidth; if (!W) return; const H = 190, B = 24, T = 10, st = passo(max), topo = Math.max(st, Math.ceil(max / st) * st), E = 14 + 7 * Math.max(...Array.from({ length: Math.round(topo / st) + 1 }, (_, i) => curto(i * st, topo).length)), pw = W - E, ph = H - B - T, y = v => T + ph - (v / topo) * ph;
    box.innerHTML = ''; const s = el('svg', { width: W, height: H, viewBox: `0 0 ${W} ${H}`, role: 'group', 'aria-label': `${nomes.join(' e ')} por mês` }, box);
    for (let v = 0; v <= topo + 1e-9; v += st) { el('line', { x1: E, x2: W, y1: y(v), y2: y(v), stroke: v ? '#EDE5DA' : '#B9ACA0', 'stroke-width': 1 }, s); el('text', { x: E - 8, y: y(v) + 4, 'text-anchor': 'end', class: 'graf-e' }, s).textContent = curto(v, topo); }
    const bw = pw / dados.length, lb = Math.min(24, (bw - 14) / 2);
    const dica = document.createElement('div'); dica.className = 'graf-d'; dica.hidden = true; box.appendChild(dica);
    dados.forEach((d, i) => {
      const x0 = E + i * bw, xc = x0 + bw / 2, g = el('g', { tabindex: 0, role: 'img', class: 'graf-m', 'aria-label': `${MESES[+d.m.slice(5, 7) - 1]} de ${d.m.slice(0, 4)}: ${nomes[0].toLowerCase()} ${brl(d.rec)}, ${nomes[1].toLowerCase()} ${brl(d.desp)}` }, s);
      el('rect', { x: x0, y: 0, width: bw, height: H, class: 'graf-h' }, g);
      S.forEach(([k], j) => { const h = Math.max(d[k] ? 1.5 : 0, (d[k] / topo) * ph); if (!h) return; const x = xc + (j ? 1 : -1 - lb), yy = T + ph - h, r = Math.min(4, h, lb / 2); el('path', { d: `M${x},${T + ph}V${yy + r}Q${x},${yy} ${x + r},${yy}H${x + lb - r}Q${x + lb},${yy} ${x + lb},${yy + r}V${T + ph}Z`, fill: CORES[k] }, g); });
      el('text', { x: xc, y: H - 7, 'text-anchor': 'middle', class: 'graf-e' }, g).textContent = mesCurto(d.m);
      const abre = () => { dica.textContent = ''; const t = document.createElement('b'); t.textContent = `${MESES[+d.m.slice(5, 7) - 1]} de ${d.m.slice(0, 4)}`; dica.append(t);
        S.forEach(([k, n]) => { const l = document.createElement('span'), i2 = document.createElement('i'), b = document.createElement('strong'); i2.style.background = CORES[k]; b.textContent = brl(d[k]); l.append(i2, b, ` ${n.toLowerCase()}`); dica.append(l); });
        const r = document.createElement('span'), b = document.createElement('strong'); b.textContent = brl(d.rec - d.desp); r.append(b, ' de resultado'); dica.append(r);
        dica.hidden = false; const w = dica.offsetWidth; dica.style.left = `${Math.max(0, Math.min(W - w, xc - w / 2))}px`; s.querySelectorAll('.graf-m').forEach(m => m.classList.toggle('on', m === g)); };
      const fecha = () => { dica.hidden = true; g.classList.remove('on'); };
      g.addEventListener('pointerenter', abre); g.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') fecha(); }); g.addEventListener('focus', abre); g.addEventListener('blur', fecha); g.addEventListener('click', abre);
    });
  };
  desenhar(); let w = box.clientWidth; const ob = new ResizeObserver(() => { if (!box.isConnected) return ob.disconnect(); if (box.clientWidth !== w) { w = box.clientWidth; desenhar(); } }); ob.observe(box);
}

// barras deitadas, uma cor só. itens: [{ t nome, v valor, r rótulo na ponta, h link, x texto da coluna à direita }]
export function barras(cx, itens, cor = CORES.desp) {
  const max = Math.max(1e-9, ...itens.map(i => i.v)); cx.classList.add('barras'); cx.classList.toggle('com-x', itens.some(i => i.x)); cx.style.setProperty('--rot', `${Math.max(...itens.map(i => String(i.r).length)) * 8 + 12}px`); cx.innerHTML = '';
  for (const i of itens) {
    const l = document.createElement(i.h ? 'a' : 'div'); l.className = 'barra-l'; if (i.h) l.href = i.h;
    const t = document.createElement('span'), p = document.createElement('span'), b = document.createElement('i'), r = document.createElement('b'); t.className = 'barra-t'; t.textContent = i.t; p.className = 'barra-p'; b.style.cssText = `width:${(i.v / max) * 100}%;background:${cor}`; if (!i.v) b.style.display = 'none'; r.textContent = i.r; p.append(b, r); l.append(t, p);
    if (cx.classList.contains('com-x')) { const x = document.createElement('span'); x.className = 'barra-x'; x.textContent = i.x || ''; l.append(x); }
    cx.append(l);
  }
}
