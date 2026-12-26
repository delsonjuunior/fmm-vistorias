// Gráficos da gestão em SVG, sem biblioteca. Todo valor do gráfico também aparece em tabela.
// Azul e terracota: par conferido para quem tem daltonismo (verde com terracota se confunde).
import { brl, val, curto, MESES, nomeMes, entre, maisDias, dataBR } from './gestao.js';

const NS = 'http://www.w3.org/2000/svg', el = (n, a = {}, pai) => { const e = document.createElementNS(NS, n); Object.entries(a).forEach(([k, v]) => e.setAttribute(k, v)); pai?.appendChild(e); return e; };
export const CORES = { rec: '#2F6FB0', desp: '#B15C34', fraco: '#D9A98F' };
const passo = max => { const b = 10 ** Math.floor(Math.log10(max || 1)); return [1, 2, 2.5, 5, 10].map(x => x * b / 2.5).find(x => max / x <= 4) || b * 4; };
const mesCurto = m => MESES[+m.slice(5, 7) - 1].slice(0, 3);
// a caixinha com os números, ao passar o mouse, tocar ou chegar com o teclado. linhas: [[texto, valor pronto, cor ou nada]]
const cria = (n, t) => { const e = document.createElement(n); if (t) e.textContent = t; return e; };
function encherDica(dica, W, xc, titulo, linhas) {
  dica.replaceChildren(cria('b', titulo), ...linhas.map(([n, v, cor]) => { const l = cria('span'), i = cria('i'); if (cor) { i.style.background = cor; l.append(i); } l.append(cria('strong', v), ` ${n}`); return l; }));
  dica.hidden = false; const w = dica.offsetWidth; dica.style.left = `${Math.max(0, Math.min(W - w, xc - w / 2))}px`;
}
function comDica(s, dica, W, g, xc, titulo, linhas) {
  const abre = () => { encherDica(dica, W, xc, titulo, linhas); s.querySelectorAll('.graf-m').forEach(m => m.classList.toggle('on', m === g)); };
  const fecha = () => { dica.hidden = true; g.classList.remove('on'); };
  g.addEventListener('pointerenter', abre); g.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') fecha(); }); g.addEventListener('focus', abre); g.addEventListener('blur', fecha); g.addEventListener('click', abre);
}
const novaDica = box => { const d = document.createElement('div'); d.className = 'graf-d'; d.hidden = true; box.appendChild(d); return d; };
// desenha agora e de novo quando a largura muda
function aoMudar(box, desenhar) { desenhar(); let w = box.clientWidth; const ob = new ResizeObserver(() => { if (!box.isConnected) return ob.disconnect(); if (box.clientWidth !== w) { w = box.clientWidth; desenhar(); } }); ob.observe(box); }
const tabela = (legenda, cab, linhas) => `<details class="graf-t"><summary>Ver em tabela</summary><table><caption>${legenda}</caption><thead><tr>${cab.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${linhas.map(([a, ...r]) => `<tr><th>${a}</th>${r.map(v => `<td>${v}</td>`).join('')}</tr>`).join('')}</tbody></table></details>`;
const menos = v => val(v).replace('-', '−');

// colunas por mês, duas séries. dados: [{ m: 'aaaa-mm', rec, desp }]
export function colunasMes(cx, dados, nomes = ['Recebido', 'Pago']) {
  const S = [['rec', nomes[0]], ['desp', nomes[1]]], max = Math.max(...dados.flatMap(d => [d.rec, d.desp]));
  cx.classList.add('graf'); cx.innerHTML = `<div class="graf-l">${S.map(([k, t]) => `<span><i style="background:${CORES[k]}"></i>${t}</span>`).join('')}</div><div class="graf-c"></div>${tabela('valores em reais', ['Mês', ...S.map(s => s[1]), 'Resultado'], dados.map(d => [`${mesCurto(d.m)}/${d.m.slice(2, 4)}`, val(d.rec), val(d.desp), menos(d.rec - d.desp)]))}`;
  const box = cx.querySelector('.graf-c');
  const desenhar = () => {
    const W = box.clientWidth; if (!W) return; const H = 190, B = 24, T = 10, st = passo(max), topo = Math.max(st, Math.ceil(max / st) * st), E = 14 + 7 * Math.max(...Array.from({ length: Math.round(topo / st) + 1 }, (_, i) => curto(i * st, topo).length)), pw = W - E, ph = H - B - T, y = v => T + ph - (v / topo) * ph;
    box.innerHTML = ''; const s = el('svg', { width: W, height: H, viewBox: `0 0 ${W} ${H}`, role: 'group', 'aria-label': `${nomes.join(' e ')} por mês` }, box);
    for (let v = 0; v <= topo + 1e-9; v += st) { el('line', { x1: E, x2: W, y1: y(v), y2: y(v), stroke: v ? '#EDE5DA' : '#B9ACA0', 'stroke-width': 1 }, s); el('text', { x: E - 8, y: y(v) + 4, 'text-anchor': 'end', class: 'graf-e' }, s).textContent = curto(v, topo); }
    const bw = pw / dados.length, lb = Math.min(24, (bw - 14) / 2), dica = novaDica(box);
    dados.forEach((d, i) => {
      const x0 = E + i * bw, xc = x0 + bw / 2, g = el('g', { tabindex: 0, role: 'img', class: 'graf-m', 'aria-label': `${MESES[+d.m.slice(5, 7) - 1]} de ${d.m.slice(0, 4)}: ${nomes[0].toLowerCase()} ${brl(d.rec)}, ${nomes[1].toLowerCase()} ${brl(d.desp)}` }, s);
      el('rect', { x: x0, y: 0, width: bw, height: H, class: 'graf-h' }, g);
      S.forEach(([k], j) => { const h = Math.max(d[k] ? 1.5 : 0, (d[k] / topo) * ph); if (!h) return; const x = xc + (j ? 1 : -1 - lb), yy = T + ph - h, r = Math.min(4, h, lb / 2); el('path', { d: `M${x},${T + ph}V${yy + r}Q${x},${yy} ${x + r},${yy}H${x + lb - r}Q${x + lb},${yy} ${x + lb},${yy + r}V${T + ph}Z`, fill: CORES[k] }, g); });
      el('text', { x: xc, y: H - 7, 'text-anchor': 'middle', class: 'graf-e' }, g).textContent = mesCurto(d.m);
      comDica(s, dica, W, g, xc, nomeMes(d.m), [...S.map(([k, n]) => [n.toLowerCase(), brl(d[k]), CORES[k]]), ['de resultado', brl(d.rec - d.desp)]]);
    });
  };
  aoMudar(box, desenhar);
}

// colunas para cima e para baixo do zero, uma série só: azul quando sobra, terracota quando falta. O número fica na ponta de cada uma
// dados: [{ t embaixo, s segunda linha, v, r número na ponta, al: número em alerta, nome: o que o leitor de tela diz, dica: [[texto, valor]] }]. tab: { legenda, cab, linhas }
export function colunasZero(cx, dados, { rotulo, tab, larg = 56, alt = 190 }) {
  cx.classList.add('graf'); cx.innerHTML = `<div class="graf-c"></div>${tabela(tab.legenda, tab.cab, tab.linhas)}`; const box = cx.querySelector('.graf-c'), duas = dados.some(d => d.s);
  aoMudar(box, () => {
    const W = box.clientWidth; if (!W) return; const mx = Math.max(0, ...dados.map(d => d.v)), mn = Math.min(0, ...dados.map(d => d.v)), T = mx > 0 ? 20 : 6, B = (duas ? 40 : 24) + (mn < 0 ? 18 : 0), ph = alt - T - B, y = v => T + ((mx - v) / (mx - mn || 1)) * ph, bw = W / dados.length, lb = Math.min(larg, bw * 0.62);
    box.innerHTML = ''; const s = el('svg', { width: W, height: alt, viewBox: `0 0 ${W} ${alt}`, role: 'group', 'aria-label': rotulo }, box), dica = novaDica(box); el('line', { x1: 0, x2: W, y1: y(0), y2: y(0), stroke: '#B9ACA0', 'stroke-width': 1 }, s);
    dados.forEach((d, i) => {
      const xc = i * bw + bw / 2, x = xc - lb / 2, g = el('g', { tabindex: 0, role: 'img', class: 'graf-m', 'aria-label': d.nome }, s), h = Math.max(d.v ? 1.5 : 0, Math.abs(y(d.v) - y(0))), r = Math.min(4, h, lb / 2), z = y(0), p = d.v < 0 ? z + h : z - h, k = d.v < 0 ? -1 : 1;
      el('rect', { x: i * bw, y: 0, width: bw, height: alt, class: 'graf-h' }, g);
      if (h) el('path', { d: `M${x},${z}V${p + k * r}Q${x},${p} ${x + r},${p}H${x + lb - r}Q${x + lb},${p} ${x + lb},${p + k * r}V${z}Z`, fill: d.v < 0 ? CORES.desp : CORES.rec }, g);
      el('text', { x: xc, y: d.v < 0 ? p + 14 : p - 6, 'text-anchor': 'middle', class: `graf-n${d.al ? ' al' : ''}` }, g).textContent = d.r;
      el('text', { x: xc, y: alt - (duas ? 22 : 6), 'text-anchor': 'middle', class: 'graf-e' }, g).textContent = d.t; if (d.s) el('text', { x: xc, y: alt - 6, 'text-anchor': 'middle', class: 'graf-e' }, g).textContent = d.s;
      comDica(s, dica, W, g, xc, d.tit || d.t, d.dica);
    });
  });
}

// o saldo dia a dia, em degraus: azul acima do zero, terracota abaixo. pts: [{ d, v, rec, desp }], um por dia em que o saldo muda, a partir de hoje. marcas: [{ d, t }] embaixo. min: { d, v }, o ponto mais baixo, marcado quando preocupa: o valor e o dia ficam na frase embaixo do gráfico
// Passar o mouse, tocar ou usar as setas do teclado mostra o dia. A conta inteira, em tabela, fica na tela do caixa
let nLinha = 0;
export function linhaDias(cx, pts, { fim, rotulo, marcas = [], min = null, alt = 112 }) {
  cx.classList.add('graf'); cx.innerHTML = '<div class="graf-c baixa"></div>'; const box = cx.firstChild, ini = pts[0].d, dias = Math.max(1, entre(ini, fim)), id = `gl${++nLinha}`;
  aoMudar(box, () => {
    const W = box.clientWidth; if (!W) return; const vs = pts.map(p => p.v), mx = Math.max(0, ...vs), mn = Math.min(0, ...vs), T = 12, B = 20, y = v => T + ((mx - v) / (mx - mn || 1)) * (alt - T - B), x = d => (entre(ini, d) / dias) * W, z = y(0), linha = `M0,${y(pts[0].v)}${pts.slice(1).map(p => `H${x(p.d)}V${y(p.v)}`).join('')}H${W}`;
    box.innerHTML = ''; const s = el('svg', { width: W, height: alt, viewBox: `0 0 ${W} ${alt}`, role: 'img', tabindex: 0, class: 'graf-x', 'aria-label': rotulo }, box), dica = novaDica(box), defs = el('defs', {}, s);
    marcas.forEach((m, i) => { const xm = x(m.d); if (i && i < marcas.length - 1) el('line', { x1: xm, x2: xm, y1: T, y2: alt - B, stroke: '#EDE5DA', 'stroke-width': 1 }, s); el('text', { x: xm, y: alt - 5, 'text-anchor': !i ? 'start' : i === marcas.length - 1 ? 'end' : 'middle', class: 'graf-e' }, s).textContent = m.t; });
    [['a', 0, z, CORES.rec], ['b', z, alt - z, CORES.desp]].forEach(([k, yy, hh, cor]) => { el('rect', { x: -2, y: yy, width: W + 4, height: Math.max(0, hh) }, el('clipPath', { id: id + k }, defs)); const g = el('g', { 'clip-path': `url(#${id}${k})` }, s); el('path', { d: `${linha}V${z}H0Z`, fill: cor, 'fill-opacity': 0.14 }, g); el('path', { d: linha, fill: 'none', stroke: cor, 'stroke-width': 2, 'stroke-linejoin': 'round' }, g); });
    el('line', { x1: 0, x2: W, y1: z, y2: z, stroke: '#B9ACA0', 'stroke-width': 1 }, s);
    if (min) el('circle', { cx: Math.min(W - 6, Math.max(6, x(min.d))), cy: Math.max(T, Math.min(alt - B, y(min.v))), r: 4.5, fill: min.v < 0 ? CORES.desp : CORES.rec, stroke: '#fff', 'stroke-width': 2 }, s);
    const g = el('g', { visibility: 'hidden' }, s), fio = el('line', { y1: T, y2: alt - B, stroke: '#3A2E29', 'stroke-width': 1 }, g), pt = el('circle', { r: 4.5, stroke: '#fff', 'stroke-width': 2 }, g); let i = 0;
    const mostrar = d => { let k = 0; pts.forEach((p, j) => { if (p.d <= d) k = j; }); i = k; const p = pts[k], xx = x(d), cor = p.v < 0 ? CORES.desp : CORES.rec, no = p.d === d; fio.setAttribute('x1', xx); fio.setAttribute('x2', xx); pt.setAttribute('cx', xx); pt.setAttribute('cy', y(p.v)); pt.setAttribute('fill', cor); g.setAttribute('visibility', 'visible'); encherDica(dica, W, xx, d === ini ? 'Hoje' : dataBR(d), [['no caixa', brl(p.v), cor], ...(no && p.rec ? [['entram', brl(p.rec)]] : []), ...(no && p.desp ? [['saem', brl(p.desp)]] : [])]); };
    const some = () => { dica.hidden = true; g.setAttribute('visibility', 'hidden'); }, noPonto = e => { const px = e.clientX - box.getBoundingClientRect().left, p = pts.reduce((a, b) => (Math.abs(x(b.d) - px) < Math.abs(x(a.d) - px) ? b : a)); mostrar(Math.abs(x(p.d) - px) < 7 ? p.d : maisDias(ini, Math.max(0, Math.min(dias, Math.round((px / W) * dias))))); };
    s.addEventListener('pointermove', noPonto); s.addEventListener('pointerdown', noPonto); s.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') some(); }); s.addEventListener('focus', () => { if (dica.hidden) mostrar(pts[0].d); }); s.addEventListener('blur', some);
    s.addEventListener('keydown', e => { const n = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!n) return; e.preventDefault(); mostrar(pts[Math.max(0, Math.min(pts.length - 1, i + n))].d); });
  });
}

// barras deitadas, uma cor só. itens: [{ t nome, v valor, r rótulo na ponta, h link, x texto da coluna à direita, fraco: fica abaixo do limite }]. lim: { v, t }, o limite, em linha tracejada
export function barras(cx, itens, cor = CORES.desp, lim = null) {
  const max = Math.max(1e-9, ...itens.map(i => i.v), lim ? lim.v * 1.05 : 0); cx.classList.add('barras'); cx.classList.toggle('com-x', !!lim || itens.some(i => i.x)); cx.classList.toggle('com-lim', !!lim); cx.style.setProperty('--rot', lim ? '0px' : `${Math.max(...itens.map(i => String(i.r).length)) * 8 + 12}px`); cx.innerHTML = '';   // com o limite, o número vai para a coluna da direita: a linha tracejada passaria por cima dele
  for (const i of itens) {
    const l = document.createElement(i.h ? 'a' : 'div'); l.className = 'barra-l'; if (i.h) l.href = i.h;
    const t = document.createElement('span'), p = document.createElement('span'), b = document.createElement('i'), r = document.createElement('b'); t.className = 'barra-t'; t.textContent = i.t; p.className = 'barra-p'; b.style.cssText = `width:${(Math.max(0, i.v) / max) * 100}%;background:${i.fraco ? CORES.fraco : cor}`; if (!(i.v > 0)) b.style.display = 'none'; r.textContent = i.r; p.append(b, ...(lim ? [] : [r])); l.append(t, p);
    if (lim) { const u = document.createElement('u'); u.style.left = `calc((100% - var(--rot)) * ${lim.v / max})`; if (i === itens[0]) u.dataset.t = lim.t; p.append(u); }
    if (cx.classList.contains('com-x')) { const x = document.createElement('span'); x.className = 'barra-x'; x.textContent = (lim ? i.r : i.x) || ''; l.append(x); }
    cx.append(l);
  }
}
