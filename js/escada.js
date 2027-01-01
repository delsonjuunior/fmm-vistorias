// Escadas no croqui: o desenho em planta de cada tipo e a folha de detalhamento, com planta numerada, corte e conferência dos degraus.
// Todas as contas são em metros. Cada tipo vira uma lista de pisos (degraus e patamares) e a linha de quem sobe; o desenho e o corte saem dessa lista.
// n = número de espelhos (as subidas). Uma escada com n espelhos tem n - 1 pisos, porque o último espelho já chega no andar de cima.
import { esc } from './campos.js';

export const ESCADAS = {
  escReta: { n: 'Escada reta, um lance', s: 'Reta', w: 1.0, d: 4.2, enc: true, g: 'v' },
  escRetaP: { n: 'Escada reta com patamar', s: 'Reta c/ patamar', w: 1.0, d: 5.0, enc: true, g: 'v' },
  escL: { n: 'Escada em L com patamar', s: 'Em L', w: 2.9, d: 2.9, enc: true, g: 'v' },
  escLeque: { n: 'Escada em L com degraus em leque', s: 'L em leque', w: 2.6, d: 2.6, enc: true, g: 'v' },
  escU: { n: 'Escada em U com patamar', s: 'Em U', w: 2.1, d: 3.0, enc: true, g: 'v' },
  escULeque: { n: 'Escada em U com degraus em leque', s: 'U em leque', w: 2.0, d: 2.6, enc: true, g: 'v' },
  escU3: { n: 'Escada em U, três lances', s: 'U, 3 lances', w: 3.0, d: 2.6, enc: true, g: 'v' },
  escS: { n: 'Escada em S (Z), dois patamares', s: 'Em S', w: 3.0, d: 4.0, enc: true, g: 'v' },
  escT: { n: 'Escada dupla, com lances laterais', s: 'Dupla', w: 3.6, d: 3.1, enc: true, g: 'v' },
  escArco: { n: 'Escada em U com curva', s: 'U com curva', w: 2.4, d: 3.0, enc: true, g: 'v' },
  escCaracol: { n: 'Escada caracol', s: 'Caracol', w: 1.8, d: 1.8, enc: false, g: 'v', ed: 'prop' },
  escMar: { n: 'Escada marinheiro', s: 'Marinheiro', w: 0.45, d: 0.2, enc: true, g: 'v' },
};
export const ehEscada = k => !!ESCADAS[k];
export const degraus = it => it.q || (it.k === 'escMar' ? 10 : 16);
const SO_LARGURA = ['escReta', 'escRetaP', 'escCaracol', 'escMar'];   // a largura do lance já é a largura do desenho
export const temLance = k => !SO_LARGURA.includes(k);
export const larguraLance = it => it.lg || (it.k === 'escU' || it.k === 'escULeque' ? 1.0 : 0.9);
const MAXLG = { escU: 2, escULeque: 2, escU3: 2.6, escT: 3, escArco: 2.4 };
const lance = (it, w, d) => (SO_LARGURA.includes(it.k) ? w : Math.max(0.3, Math.min(larguraLance(it), w / (MAXLG[it.k] || 1.35), d / 1.35)));

// ---------- geometria ----------
// piso: { p: cantos, f: aresta por onde se chega, s: arestas por onde se sai, pat: é patamar, r: quanto se anda nele }
const V = { c: [0, -1], b: [0, 1], e: [-1, 0], d: [1, 0] }, dir = ([x, y]) => [-y, x];   // direita de quem sobe (y cresce para baixo)
// lance reto: começa no meio da largura, em (x, y), e anda L para o lado u, em m pisos
function reto(x, y, u, lg, L, m) {
  const r = dir(u).map(v => v * lg / 2), q = [], a = L / m; for (let i = 0; i < m; i++) { const P = t => [x + u[0] * t, y + u[1] * t], [x1, y1] = P(a * i), [x2, y2] = P(a * (i + 1)); q.push({ p: [[x1 - r[0], y1 - r[1]], [x1 + r[0], y1 + r[1]], [x2 + r[0], y2 + r[1]], [x2 - r[0], y2 - r[1]]], f: 0, s: [2], r: a, c: P(a * (i + 0.5)) }); }
  return q;
}
// reparte os pisos entre os lances, na proporção do comprimento de cada um, com pelo menos um por lance
function repartir(m, Ls) {
  const T = Ls.reduce((a, b) => a + b, 0), q = Ls.map(L => Math.max(1, Math.round(m * L / T))); let s = q.reduce((a, b) => a + b, 0) - m;
  while (s !== 0) { const i = q.indexOf(s > 0 ? Math.max(...q) : Math.min(...q)); if (s > 0 && q[i] <= 1) break; q[i] -= Math.sign(s); s -= Math.sign(s); } return q;
}
// degraus em leque dentro de um retângulo [xa, ya, xb, yb], girando em volta de (px, py) do ângulo a0 ao a1
function leque(px, py, [xa, ya, xb, yb], a0, a1, q) {
  const raio = a => { const cx = Math.cos(a), sy = Math.sin(a), t = []; if (cx > 1e-6) t.push((xb - px) / cx); if (cx < -1e-6) t.push((xa - px) / cx); if (sy > 1e-6) t.push((yb - py) / sy); if (sy < -1e-6) t.push((ya - py) / sy); const k = Math.min(...t); return [px + cx * k, py + sy * k]; };
  const cantos = [[xa, ya], [xb, ya], [xb, yb], [xa, yb]].map(([x, y]) => { let a = Math.atan2(y - py, x - px); while (a < a0 - 1e-6) a += 2 * Math.PI; return [a, x, y]; }), out = [];
  for (let i = 0; i < q; i++) {
    const i0 = a0 + (a1 - a0) * i / q, i1 = a0 + (a1 - a0) * (i + 1) / q, m = raio((i0 + i1) / 2), meio = cantos.filter(([a]) => a > i0 + 1e-4 && a < i1 - 1e-4).sort((x, y) => x[0] - y[0]).map(([, x, y]) => [x, y]), p = [[px, py], raio(i0), ...meio, raio(i1)];
    out.push({ p, f: 0, s: [p.length - 1], r: (i1 - i0) * Math.min(0.5, Math.hypot(m[0] - px, m[1] - py) / 2), leq: true, c: [px + (m[0] - px) * 0.62, py + (m[1] - py) * 0.62] });
  }
  return out;
}
function anel(cx, cy, ri, re, a0, a1, q) {
  const P = (r, a) => [cx + r * Math.cos(a), cy + r * Math.sin(a)], out = []; for (let i = 0; i < q; i++) { const x = a0 + (a1 - a0) * i / q, y = a0 + (a1 - a0) * (i + 1) / q, t = k => x + (y - x) * k; out.push({ p: [P(ri, x), P(re, x), P(re, t(1 / 3)), P(re, t(2 / 3)), P(re, y), P(ri, y), P(ri, t(0.5))], f: 0, s: [4], r: (y - x) * (ri + re) / 2, leq: true, c: P((ri + re) / 2 + (re - ri) * 0.27, t(0.5)) }); } return out;
}
const pat = (p, f, s, r, c) => ({ p, f, s, r, c, pat: true });
// devolve { lg, pisos: os do caminho, outro: lance do outro lado (escada dupla), eixo: linha de quem sobe, eixo2 }
export function geometria(it, w, d) {
  const k = it.k, n = degraus(it), m = Math.max(2, n - 1), lg = lance(it, w, d), x0 = -w / 2, y0 = -d / 2, x1 = w / 2, y1 = d / 2, h = lg / 2;
  if (k === 'escMar') return { lg: w, pisos: [], eixo: [], mar: true };
  if (k === 'escReta') return { lg, pisos: reto(0, y1, V.c, lg, d, m), eixo: [[0, y1], [0, y0]] };
  if (k === 'escRetaP') {
    const P = Math.min(Math.max(lg, 0.8), d * 0.4), [a, b] = repartir(m - 1, [1, 1]), L = d - P, La = L * a / (a + b), ya = y1 - La;
    return { lg, pisos: [...reto(0, y1, V.c, lg, La, a), pat([[x0, ya], [x1, ya], [x1, ya - P], [x0, ya - P]], 0, [2], P, [0, ya - P / 2]), ...reto(0, ya - P, V.c, lg, L - La, b)], eixo: [[0, y1], [0, y0]] };
  }
  if (k === 'escL' || k === 'escLeque') {
    const q = k === 'escL' ? 1 : m >= 8 ? 3 : 2, yl = y0 + lg, xl = x0 + lg, [a, b] = repartir(m - q, [d - lg, w - lg]), eixo = [[x0 + h, y1], [x0 + h, y0 + h], [x1, y0 + h]];
    const canto = k === 'escL' ? [pat([[x0, yl], [xl, yl], [xl, y0], [x0, y0]], 0, [1], lg, [x0 + h, y0 + h])] : leque(xl, yl, [x0, y0, xl, yl], Math.PI, 1.5 * Math.PI, q);
    return { lg, pisos: [...reto(x0 + h, y1, V.c, lg, d - lg, a), ...canto, ...reto(xl, y0 + h, V.d, lg, w - lg, b)], eixo };
  }
  if (k === 'escU' || k === 'escULeque') {
    const q = k === 'escU' ? 1 : m >= 12 ? 6 : 4, yl = y0 + lg, [a, b] = repartir(m - q, [1, 1]), eixo = [[x0 + h, y1], [x0 + h, y0 + h], [x1 - h, y0 + h], [x1 - h, y1]];
    const volta = k === 'escU' ? [pat([[x0, yl], [x0 + lg, yl], [x1 - lg, yl], [x1, yl], [x1, y0], [x0, y0]], 0, [2], lg, [0, y0 + h])] : leque(0, yl, [x0, y0, x1, yl], Math.PI, 2 * Math.PI, q);
    return { lg, pisos: [...reto(x0 + h, y1, V.c, lg, d - lg, a), ...volta, ...reto(x1 - h, yl, V.b, lg, d - lg, b)], eixo };
  }
  if (k === 'escU3') {
    const yl = y0 + lg, meio = Math.max(0.2, w - 2 * lg), [a, b, c] = repartir(m - 2, [d - lg, meio, d - lg]);
    return { lg, pisos: [...reto(x0 + h, y1, V.c, lg, d - lg, a), pat([[x0, yl], [x0 + lg, yl], [x0 + lg, y0], [x0, y0]], 0, [1], lg, [x0 + h, y0 + h]), ...reto(x0 + lg, y0 + h, V.d, lg, meio, b), pat([[x1 - lg, y0], [x1 - lg, yl], [x1, yl], [x1, y0]], 0, [1], lg, [x1 - h, y0 + h]), ...reto(x1 - h, yl, V.b, lg, d - lg, c)], eixo: [[x0 + h, y1], [x0 + h, y0 + h], [x1 - h, y0 + h], [x1 - h, y1]] };
  }
  if (k === 'escS') {
    const meio = Math.max(0.2, w - 2 * lg), L = Math.max(0.2, (d - lg) / 2), [a, b, c] = repartir(m - 2, [L, meio, L]);
    return { lg, pisos: [...reto(x0 + h, y1, V.c, lg, L, a), pat([[x0, h], [x0 + lg, h], [x0 + lg, -h], [x0, -h]], 0, [1], lg, [x0 + h, 0]), ...reto(x0 + lg, 0, V.d, lg, meio, b), pat([[x1 - lg, -h], [x1 - lg, h], [x1, h], [x1, -h]], 0, [3], lg, [x1 - h, 0]), ...reto(x1 - h, -h, V.c, lg, L, c)], eixo: [[x0 + h, y1], [x0 + h, 0], [x1 - h, 0], [x1 - h, y0]] };
  }
  if (k === 'escT') {
    const yl = y0 + lg, [a, b] = repartir(m - 1, [1, 1]), v = Math.max(0, (w - 3 * lg) / 2);
    return { lg, pisos: [...reto(0, y1, V.c, lg, d - lg, a), pat([[-h, yl], [h, yl], [h + v, yl], [x1, yl], [x1, y0], [x0, y0], [x0, yl], [x0 + lg, yl]], 0, [2, 6], lg, [0, y0 + h]), ...reto(x1 - h, yl, V.b, lg, d - lg, b)], outro: reto(x0 + h, yl, V.b, lg, d - lg, b), eixo: [[0, y1], [0, y0 + h], [x1 - h, y0 + h], [x1 - h, y1]], eixo2: [[0, y0 + h], [x0 + h, y0 + h], [x0 + h, y1]] };
  }
  if (k === 'escArco') {
    const re = Math.min(w / 2, d * 0.95), ri = Math.max(0.05, re - lg), cy = y0 + re, L = y1 - cy, rm = (re + ri) / 2, arco = Math.PI * rm, [a, q, b] = repartir(m, [L, arco, L]), eixo = [[-rm, y1]]; for (let i = 0; i <= 16; i++) eixo.push([rm * Math.cos(Math.PI + Math.PI * i / 16), cy + rm * Math.sin(Math.PI + Math.PI * i / 16)]); eixo.push([rm, y1]);
    return { lg: re - ri, pisos: [...reto(-rm, y1, V.c, re - ri, L, a), ...anel(0, cy, ri, re, Math.PI, 2 * Math.PI, q), ...reto(rm, cy, V.b, re - ri, L, b)], eixo };
  }
  // caracol: gira em volta do eixo central
  const r = Math.min(w, d) / 2, ri = Math.max(0.05, r * 0.1), volta = (it.gv || 315) * Math.PI / 180, a0 = Math.PI / 2, eixo = []; for (let i = 0; i <= 24; i++) { const a = a0 + volta * (0.02 + 0.96 * i / 24); eixo.push([r * 0.48 * Math.cos(a), r * 0.48 * Math.sin(a)]); }
  return { lg: r - ri, pisos: anel(0, 0, ri, r, a0, a0 + volta, m), eixo, cheio: true, ri, r };
}
// espelho, piso e largura, com a altura alt. p é o menor piso dos lances retos; nos tipos só em curva, o do meio do degrau
export function numeros(it, w, d, alt = it.alt || 2.8) {
  const g = geometria(it, w, d), n = degraus(it), retos = g.pisos.filter(x => !x.pat && !x.leq), curvos = g.pisos.filter(x => x.leq), l = retos.length ? retos : curvos;
  return { n, e: alt / n, p: l.length ? Math.min(...l.map(x => x.r)) : 0, pl: curvos.length && retos.length ? Math.min(...curvos.map(x => x.r)) : 0, lg: g.lg, pats: g.pisos.filter(x => x.pat).length };
}

// ---------- planta ----------
const CORTE = 1.5;   // a planta é vista de um corte a 1,50 m do piso: o que passa disso fica tracejado
// c já está no centro do elemento, com w × d em pontos do desenho e u pontos por metro
export function desenharEscada(c, k, w, d, u, it = {}) {
  const i2 = { ...it, k }, W = w / u, D = d / u, g = geometria(i2, W, D), n = degraus(i2), lw = c.lineWidth || 2;
  const giro = (it.tr || 0) - (it.r || 0), tracos = f => { c.beginPath(); f(); c.stroke(); }, seg = ([a, b], [x, y]) => { c.moveTo(a * u, b * u); c.lineTo(x * u, y * u); };
  const texto = (s, tam, x, y) => { c.save(); c.translate(x * u, y * u); if (it.m) c.scale(-1, 1); c.rotate(giro); c.font = `600 ${tam}px Mont, Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, 0, 0); c.restore(); };
  if (g.mar) {   // dois montantes presos à parede e as barras
    c.strokeRect(-w / 2, -d / 2, w, d); tracos(() => { seg([-W / 2, D / 2], [-W / 2, D / 2 + 0.06]); seg([W / 2, D / 2], [W / 2, D / 2 + 0.06]); }); c.lineWidth = lw * 2.2; tracos(() => seg([-W / 2, D / 2], [W / 2, D / 2])); c.lineWidth = lw; return;
  }
  const cortada = it.tc !== false && it.ac !== 'sup', ic = cortada ? Math.round(CORTE / ((it.alt || 2.8) / n)) : 1e9, temCorte = ic < g.pisos.length;
  const arestas = (x, ult) => x.p.map((a, i) => [a, x.p[(i + 1) % x.p.length], i]).filter(([, , i]) => ult || !x.s.includes(i));
  const fino = [], baixo = [], cima = []; g.pisos.forEach((x, i) => (i < ic ? baixo : cima).push(...arestas(x, i === g.pisos.length - 1))); (g.outro || []).forEach((x, i) => (i + g.pisos.length - g.outro.length < ic ? baixo : cima).push(...arestas(x, i === g.outro.length - 1)));
  tracos(() => baixo.forEach(([a, b]) => seg(a, b)));
  if (cima.length) { c.save(); c.setLineDash([Math.max(4, 0.09 * u), Math.max(3, 0.06 * u)]); tracos(() => cima.forEach(([a, b]) => seg(a, b))); c.restore(); }
  if (temCorte && !g.cheio) {   // linha de ruptura, em diagonal, no degrau do corte
    const x = g.pisos[ic], a = x.p[0], b = x.p[1], s = x.p[x.p.length - 1], v = [(s[0] - a[0]) * 0.9, (s[1] - a[1]) * 0.9]; if (!x.pat && !x.leq) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], P = (q, z) => [a[0] + t[0] * L * q + v[0] * z, a[1] + t[1] * L * q + v[1] * z]; fino.push([P(-0.08, 1.1), P(0.42, 0.55)], [P(0.42, 0.55), P(0.46, 1.1)], [P(0.46, 1.1), P(0.54, 0)], [P(0.54, 0), P(0.58, 0.5)], [P(0.58, 0.5), P(1.08, -0.1)]); }
  }
  c.save(); c.lineWidth = Math.max(0.8, lw * 0.6); tracos(() => fino.forEach(([a, b]) => seg(a, b)));
  // linha de quem sobe: bolinha no começo e seta na chegada
  const fim = (l, comeca) => {
    const t = l.map(q => [...q]), [x, y] = t[t.length - 1], [px, py] = t[t.length - 2], a = Math.atan2(y - py, x - px), L = Math.hypot(x - px, y - py), rec = Math.min(0.08, L * 0.2); t[t.length - 1] = [x - Math.cos(a) * rec, y - Math.sin(a) * rec];
    if (comeca) { const [qx, qy] = t[0], [rx, ry] = t[1], b = Math.atan2(ry - qy, rx - qx), z = Math.min(0.1, Math.hypot(rx - qx, ry - qy) * 0.2); t[0] = [qx + Math.cos(b) * z, qy + Math.sin(b) * z]; c.beginPath(); c.arc(t[0][0] * u, t[0][1] * u, Math.max(1.6, 0.035 * u), 0, 2 * Math.PI); c.fill(); }
    tracos(() => t.slice(1).forEach((q, i) => seg(t[i], q))); const [ex, ey] = t[t.length - 1], s = Math.min(0.2, g.lg * 0.22); tracos(() => { [0.45, -0.45].forEach(o => seg([ex, ey], [ex - s * Math.cos(a - o), ey - s * Math.sin(a - o)])); });
  };
  fim(g.eixo, true); if (g.eixo2) fim(g.eixo2, false); c.restore();
  // números: só quando cabem. Ficam ao lado da linha de quem sobe
  const tam = Math.min(0.15 * u, ...g.pisos.filter(x => !x.pat).map(x => x.r * u * 0.62)), num = it.num !== false && (it.tn || tam) >= (it.minNum ?? 7);
  if (num) { const ao = (x, i) => { const [a, b] = [x.p[0], x.p[1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, q = x.leq ? 0 : g.lg * 0.3; const t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], z = x.pat ? -g.lg * 0.26 : 0;   // no patamar, o número sai da frente da linha
    texto(String(i + 1), it.tn || tam, x.c[0] + t[0] * q + t[1] * z, x.c[1] + t[1] * q - t[0] * z); }; g.pisos.forEach(ao); (g.outro || []).forEach((x, i) => ao(x, i + g.pisos.length - g.outro.length)); }
  if (it.sobe !== false && !g.cheio) { const [[x, y], [a, b]] = g.eixo, L = Math.hypot(a - x, b - y) || 1, t = Math.min(0.17 * u, g.lg * u / 4.6); if (t >= 7) texto(it.ac === 'sup' ? 'DESCE' : 'SOBE', t, x - (a - x) / L * (t / u), y - (b - y) / L * (t / u)); }
  if (g.cheio) { c.beginPath(); c.arc(0, 0, g.ri * u, 0, 2 * Math.PI); c.stroke(); }
}

// ---------- conferência ----------
const cm = v => String(Math.round(v * 1000) / 10).replace('.', ','), br = v => v.toFixed(2).replace('.', ',');
// e = espelho (altura do degrau) e p = piso (onde se pisa), em metros. Referências usuais da NBR 9050 e a relação de Blondel
export function conferir(e, p) {
  const s = 2 * e + p, l = [];
  if (e < 0.16 - 1e-6 || e > 0.18 + 1e-6) l.push(`espelho de ${cm(e)} cm (o usual é de 16 a 18 cm)`);
  if (p < 0.28 - 1e-6 || p > 0.32 + 1e-6) l.push(`piso de ${cm(p)} cm (o usual é de 28 a 32 cm)`);
  if (s < 0.63 - 1e-6 || s > 0.65 + 1e-6) l.push(`2 espelhos + 1 piso = ${cm(s)} cm (o confortável é de 63 a 65 cm)`);
  return l;
}
// quantos degraus e que tamanho a escada precisa ter para vencer a altura com conforto. lg: largura do lance
export function sugerir(it, w, d, alt) {
  if (it.k === 'escMar') return { q: Math.max(2, Math.round(alt / 0.28)), w, d };
  if (it.k === 'escCaracol') return { q: Math.max(3, Math.round(alt / 0.18)), w, d };
  let n = Math.max(3, Math.round(alt / 0.175)); while (alt / n > 0.18) n++; while (n > 3 && alt / n < 0.16) n--;
  const e = alt / n, p = Math.round(Math.min(0.32, Math.max(0.28, 0.64 - 2 * e)) * 100) / 100, i2 = { ...it, q: n }, arr = v => Math.round(v * 100) / 100; let W = w, D = d;
  // aumenta ou reduz o comprimento até o menor piso ficar com p: vale para todos os tipos
  const lados = { escReta: 'd', escRetaP: 'd', escU: 'd', escULeque: 'd', escT: 'd', escArco: 'd', escCaracol: 'wd' }[it.k] || 'wd';
  for (let v = 0; v < 400; v++) { const x = numeros(i2, W, D, alt).p; if (Math.abs(x - p) < 0.0004) break; const f = (p - x) * (n / 3); if (lados !== 'd') W = Math.max(0.6, W + f * 0.5); D = Math.max(0.6, D + f * (lados === 'd' ? 1 : 0.5)); }
  return { q: n, w: arr(W), d: arr(D) };
}

// ---------- a folha de detalhamento ----------
const TINTA = '#3A2E29', COTA = '#7a5548';
function cota(c, a, b, texto, lado = 1, tam = 21) {
  const [x1, y1] = a, [x2, y2] = b; let ang = Math.atan2(y2 - y1, x2 - x1); if (ang > Math.PI / 2 + 0.01) ang -= Math.PI; if (ang <= -Math.PI / 2 - 0.01) ang += Math.PI;
  c.save(); c.lineWidth = 1.2; c.strokeStyle = c.fillStyle = COTA; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2);
  [a, b].forEach(([x, y]) => { c.moveTo(x - 6, y + 6); c.lineTo(x + 6, y - 6); }); c.stroke();
  c.translate((x1 + x2) / 2, (y1 + y2) / 2); c.rotate(ang); c.font = `600 ${tam}px Mont, Arial`; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillText(texto, 0, lado > 0 ? -8 : tam + 4); c.restore();
}
const LAJE = 0.12, PISO = 0.15;
// perfil de uma sequência de pisos: em cima, os degraus; embaixo, a laje; e o guarda-corpo. y cresce para cima. nv: espelhos já vencidos; chega: termina no andar
function perfil(runs, e, { nv = 0, chega = true, guarda = 1.1, sobra = 0.7 } = {}) {
  const n = runs.length, x = [0]; runs.forEach(r => x.push(x[x.length - 1] + r.r)); const y0 = nv * e, topo = [[0, y0]]; for (let i = 0; i < n; i++) topo.push([x[i], y0 + (i + 1) * e], [x[i + 1], y0 + (i + 1) * e]); const yf = y0 + (n + 1) * e; if (chega) topo.push([x[n], yf], [x[n] + sobra, yf]);
  // trechos: cada lance (degraus seguidos) ou patamar tem a sua reta de baixo e a do guarda-corpo, y = a + b·x
  const tr = []; for (let i = 0; i < n;) { if (runs[i].pat) { tr.push({ b: 0, a: y0 + (i + 1) * e - LAJE, g: y0 + (i + 1) * e + guarda, x0: x[i], x1: x[i + 1] }); i++; continue; } let j = i; while (j < n && !runs[j].pat) j++; const p = (x[j] - x[i]) / (j - i), b = e / p, tv = LAJE / Math.cos(Math.atan(b)); tr.push({ b, a: y0 + i * e - b * x[i] - tv, g: y0 + (i + 1) * e - b * x[i] + guarda, x0: x[i], x1: x[j] }); i = j; }
  if (chega) tr.push({ b: 0, a: yf - PISO, g: yf + guarda, x0: x[n], x1: x[n] + sobra });
  const junta = (k, t, u) => { const db = t.b - u.b; if (Math.abs(db) < 1e-6) return null; const X = (u[k] - t[k]) / db; return [X, t[k] + t.b * X]; }, t0 = tr[0], tz = tr[tr.length - 1];
  const baixo = [nv === 0 && t0.b > 0 && t0.a < 0 ? [(0 - t0.a) / t0.b, 0] : [t0.x0, t0.a + t0.b * t0.x0]], mao = [[t0.x0, t0.g + t0.b * t0.x0]]; for (let i = 1; i < tr.length; i++) { const q = junta('a', tr[i - 1], tr[i]), z = junta('g', tr[i - 1], tr[i]); if (q) baixo.push(q); if (z) mao.push(z); }
  baixo.push([tz.x1, tz.a + tz.b * tz.x1]); mao.push([tz.x1, tz.g + tz.b * tz.x1]); return { topo, baixo, mao, x, yf, L: chega ? x[n] + sobra : x[n] };
}
// tipo de corte: real (o que se vê cortando o primeiro lance) ou desenvolvido (os lances abertos em sequência)
const REAL = ['escReta', 'escRetaP', 'escU', 'escT'];
function desenharCorte(c, it, g, n, alt, guarda, X0, Y0, Wm, Hm) {
  const e = alt / n, emU = it.k === 'escU' || it.k === 'escT', ip = g.pisos.findIndex(x => x.pat), A = emU ? perfil(g.pisos.slice(0, ip + 1), e, { chega: false, guarda }) : perfil(g.pisos, e, { guarda }), B = emU ? perfil(g.pisos.slice(ip + 1), e, { nv: ip + 1, guarda }) : null, lp = emU ? g.pisos[ip].r : 0;
  const larg = emU ? Math.max(A.L, lp + B.L) : A.L, k = Math.min((Wm - 240) / (larg + 0.5), Hm / (alt + guarda + 0.35)), ox = X0 + 70 + (Wm - 240 - larg * k) / 2, oy = Y0 + Hm - 0.3 * k;
  const PA = ([x, y]) => [ox + (emU ? A.L - x : x) * k, oy - y * k], PB = ([x, y]) => [ox + (lp + x) * k, oy - y * k], via = (l, P, fecha) => { c.beginPath(); l.forEach((q, i) => { const [x, y] = P(q); i ? c.lineTo(x, y) : c.moveTo(x, y); }); if (fecha) c.closePath(); };
  const hachura = (l, P) => { c.save(); via(l, P, true); c.fillStyle = '#efe7e1'; c.fill(); c.clip(); c.strokeStyle = '#b9a79c'; c.lineWidth = 1; c.beginPath(); for (let i = -Hm * 2; i < Wm * 2; i += 11) { c.moveTo(X0 + i, oy + 60); c.lineTo(X0 + i + Hm + 120, oy - Hm - 60); } c.stroke(); c.restore(); };
  const corpo = P => [...P.topo, ...P.baixo.slice().reverse()];
  // piso de baixo
  c.strokeStyle = TINTA; c.fillStyle = TINTA; c.lineWidth = 3.4; const xi = ox - 46, xf = ox + larg * k + 46; c.beginPath(); c.moveTo(xi, oy); c.lineTo(xf, oy); c.stroke(); c.lineWidth = 1; c.beginPath(); for (let x = xi; x < xf; x += 14) { c.moveTo(x + 9, oy); c.lineTo(x, oy + 11); } c.stroke();
  const gc = (P, T, fraco) => { c.save(); c.lineWidth = fraco ? 1.3 : 2; c.strokeStyle = fraco ? '#8d7f77' : TINTA; via(P.mao, T); c.stroke(); c.beginPath(); const pe = xx => { let i = P.x.findIndex(v => v >= xx - 1e-6); if (i < 0) i = P.x.length - 1; return P.topo[Math.min(P.topo.length - 1, 2 * i + (xx === 0 ? 1 : 0))][1]; }; [P.mao[0], ...P.mao.slice(1, -1), P.mao[P.mao.length - 1]].forEach(q => { const [x, y] = T(q), [, y2] = T([q[0], pe(Math.min(q[0], P.x[P.x.length - 1]))]); c.moveTo(x, y); c.lineTo(x, y2); }); c.stroke(); c.restore(); };
  if (B) { c.save(); c.strokeStyle = TINTA; c.lineWidth = 1.8; via(corpo(B), PB, true); c.fillStyle = '#fff'; c.fill(); c.stroke(); c.restore(); const z = B.topo.length, ch = [[B.topo[z - 1][0], B.yf], [B.x[B.x.length - 1], B.yf], [B.x[B.x.length - 1], B.yf - PISO], [B.topo[z - 1][0], B.yf - PISO]]; hachura(ch, PB); via(ch, PB, true); c.lineWidth = 2.4; c.stroke(); gc(B, PB, true); }
  hachura(corpo(A), PA); c.lineWidth = 3; via(corpo(A), PA, true); c.stroke(); gc(A, PA);
  // níveis e cotas
  const nivel = (x, y, v) => { c.save(); c.fillStyle = COTA; c.strokeStyle = COTA; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 9, y - 13); c.lineTo(x + 9, y - 13); c.closePath(); c.fill(); c.font = '600 19px Mont, Arial'; c.textAlign = 'left'; c.fillText(v, x + 14, y - 4); c.restore(); };
  const [xa] = PA([0, 0]), xr = ox + larg * k + 92, yt = oy - alt * k; cota(c, [xr, oy], [xr, yt], `${br(alt)} m`, 1);
  nivel(emU ? xa + 24 : xi - 46, oy, '± 0,00'); g.pisos.forEach((q, i) => { if (!q.pat) return; const P = emU ? PA : PA, x = P([A.x[i] + q.r / 2, (i + 1) * e]); nivel(x[0] - 30, x[1], `+ ${br((i + 1) * e)}`); }); nivel((B ? PB([B.L - 0.45, 0]) : PA([A.L - 0.5, 0]))[0], yt, `+ ${br(alt)}`);
  const yc = oy + 52; let ini = 0; const corre = []; g.pisos.slice(0, emU ? ip + 1 : undefined).forEach((q, i, l) => { const nx = l[i + 1]; if (!nx || !!nx.pat !== !!q.pat) { corre.push([ini, i + 1]); ini = i + 1; } });
  corre.forEach(([a, b]) => { const P1 = PA([A.x[a], 0]), P2 = PA([A.x[b], 0]), q = b - a, r = A.x[b] - A.x[a], txt = g.pisos[a].pat || q === 1 ? br(r) : `${q} × ${cm(r / q)} = ${br(r)}`, cabe = Math.abs(P2[0] - P1[0]) > txt.length * 10.5; cota(c, [Math.min(P1[0], P2[0]), yc], [Math.max(P1[0], P2[0]), yc], cabe ? txt : br(r), -1, cabe ? 19 : 16); });
  return e;
}
// planta, corte e quadro em uma folha em pé
export function folhaEscada(it, { larg, comp, alt, guarda = it.gc || 1.1 }) {
  const n = degraus(it), W = 1500, H = 2000, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'), g = geometria(it, larg, comp), N = numeros({ ...it }, larg, comp, alt), mar = it.k === 'escMar';
  c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); c.fillStyle = TINTA; c.strokeStyle = TINTA; c.textAlign = 'left'; c.font = '700 36px Mont, Arial'; c.fillText(ESCADAS[it.k].n, 70, 78);
  const tit = (t, y) => { c.fillStyle = '#B15C34'; c.font = '700 25px Mont, Arial'; c.textAlign = 'left'; c.fillText(t, 70, y); c.fillRect(70, y + 12, W - 140, 2); c.fillStyle = TINTA; };
  // planta
  tit('PLANTA', 140); const Hp = mar ? 260 : 720, u = Math.min((W - 420) / larg, (Hp - 150) / comp, mar ? 420 : 400), cx = W / 2, cy = 160 + Hp / 2, x0 = cx - larg * u / 2, y0 = cy - comp * u / 2, x1 = cx + larg * u / 2, y1 = cy + comp * u / 2;
  c.save(); c.translate(cx, cy); if (it.m) c.scale(-1, 1); c.lineWidth = 2.6; desenharEscada(c, it.k, larg * u, comp * u, u, { ...it, r: 0, tr: 0, alt, minNum: 5 }); c.restore();
  cota(c, [x0, y1 + 92], [x1, y1 + 92], `${br(larg)} m`, -1); cota(c, [x0 - 52, y1], [x0 - 52, y0], `${br(comp)} m`);
  if (temLance(it.k) && !['escArco'].includes(it.k)) { const a = it.k === 'escT' ? cx - g.lg * u / 2 : x0, m = it.m && it.k !== 'escT' ? x1 - g.lg * u : a; cota(c, [m, y1 + 50], [m + g.lg * u, y1 + 50], br(g.lg), -1, 18); }
  const real = REAL.includes(it.k); if (real) {   // por onde passa o corte
    const px = (it.k === 'escU' ? -larg / 2 + g.lg / 2 : 0) * (it.m ? -1 : 1) * u + cx + g.lg * u * 0.13; c.save(); c.strokeStyle = c.fillStyle = COTA; c.lineWidth = 1.6; c.setLineDash([22, 7, 4, 7]); c.beginPath(); c.moveTo(px, y0 - 34); c.lineTo(px, y1 + 16); c.stroke(); c.setLineDash([]); [[y0 - 34]].forEach(([y]) => { c.beginPath(); c.moveTo(px, y - 16); c.lineTo(px + 20, y - 5); c.lineTo(px, y + 6); c.closePath(); c.fill(); c.font = '700 22px Mont, Arial'; c.textAlign = 'right'; c.fillText('A', px - 8, y + 3); }); c.restore();
  }
  // corte
  const yc = 172 + Hp + 70, Hc = mar ? 1050 : 640; tit(mar ? 'VISTA LATERAL' : real ? 'CORTE A-A' : 'CORTE DESENVOLVIDO (lances abertos em sequência)', yc);
  let e = alt / n; if (!mar) e = desenharCorte(c, it, g, n, alt, guarda, 70, yc + 30, W - 140, Hc - 90);
  else {
    const k = Math.min(780 / (alt + guarda), 190), X = W / 2, Y = yc + 60 + (alt + guarda) * k; c.lineWidth = 3.4; c.beginPath(); c.moveTo(X - 260, Y); c.lineTo(X + 260, Y); c.stroke(); c.fillStyle = '#efe7e1'; c.fillRect(X, Y - alt * k, 0.15 * k, alt * k); c.strokeRect(X, Y - alt * k, 0.15 * k, alt * k); c.strokeRect(X, Y - alt * k, 1.2 * k, 0.15 * k); const q = X - 0.18 * k; c.lineWidth = 5; c.beginPath(); c.moveTo(q, Y - 0.1 * k); c.lineTo(q, Y - (alt + guarda) * k); c.lineTo(X + 0.45 * k, Y - (alt + guarda) * k); c.lineTo(X + 0.45 * k, Y - alt * k); c.stroke(); c.lineWidth = 2; c.fillStyle = TINTA; for (let i = 1; i <= n; i++) { c.beginPath(); c.arc(q, Y - i * e * k, 6, 0, 2 * Math.PI); c.fill(); } cota(c, [q - 70, Y], [q - 70, Y - alt * k], `${br(alt)} m`); cota(c, [q - 30, Y - e * k], [q - 30, Y - 2 * e * k], cm(e), 1, 17);
  }
  // quadro de dados
  const yq = yc + Hc + 30; tit('DADOS E CONFERÊNCIA', yq); const av = mar ? (e < 0.25 - 1e-6 || e > 0.3 + 1e-6 ? [`distância entre barras de ${cm(e)} cm (o usual é de 25 a 30 cm)`] : []) : it.k === 'escCaracol' ? [...conferir(e, 0.3).filter(t => t.startsWith('espelho')), 'no caracol o piso é estreito: use como acesso secundário'] : conferir(e, N.p); if (!mar && N.pl && N.pl < 0.28) av.push(`degraus em leque com ${cm(N.pl)} cm na linha de quem sobe`);
  const dados = mar ? [['Altura a vencer', `${br(alt)} m`], ['Barras', String(n)], ['Distância entre barras', `${cm(e)} cm`], ['Largura', `${cm(larg)} cm`]] : [['Altura a vencer', `${br(alt)} m`], ['Espelhos', `${n} de ${cm(e)} cm`], ['Piso do degrau', `${cm(N.p)} cm`], ['Largura do lance', `${cm(N.lg)} cm`], ['2 espelhos + 1 piso', `${cm(2 * e + N.p)} cm`], ['Patamares', N.pats ? String(N.pats) : 'nenhum'], ['Guarda-corpo', `${br(guarda)} m`]];
  const lc = (W - 140) / 4; dados.forEach(([a, b], i) => { const x = 70 + (i % 4) * lc, y = yq + 50 + Math.floor(i / 4) * 74; c.fillStyle = '#7a6e68'; c.font = '19px Mont, Arial'; c.fillText(a, x, y); c.fillStyle = TINTA; c.font = '700 25px Mont, Arial'; c.fillText(b, x, y + 31); });
  const ya = yq + 50 + Math.ceil(dados.length / 4) * 74 + 8; c.font = '600 21px Mont, Arial'; c.fillStyle = av.length ? '#a3261b' : '#2e6b3a'; (av.length ? av.map(t => `Conferir: ${t}.`) : ['Medidas dentro das referências usuais.']).forEach((t, i) => c.fillText(t, 70, ya + i * 29));
  c.fillStyle = '#7a6e68'; c.font = '18px Mont, Arial'; c.fillText('Desenho esquemático, feito a partir das medidas informadas. Não substitui o projeto.', 70, H - 28); return { cv, e, p: N.p, avisos: av };
}
// janela do detalhe: muda a altura, os degraus e o guarda-corpo e vê a folha na hora.
// gravar(x): guarda no elemento o que mudou; salvar(blob): entrega a imagem; laudo: mostra a opção de sair no laudo
export function janelaDetalhe(C, it, medidas, salvar, gravar, { laudo = false } = {}) {
  const d = document.createElement('div'), mar = it.k === 'escMar'; d.className = 'modal'; d.style.zIndex = 70; const v = { ...it, alt: it.alt || 2.8, q: degraus(it), gc: it.gc || 1.1 }, md = { ...medidas }, num = s => parseFloat(String(s).replace(',', '.'));
  d.innerHTML = `<div class="caixa larga-esc"><h2>Detalhe da escada</h2><div class="esc-med"><label class="fld"><span>Altura, de piso a piso (m)</span><input data-a inputmode="decimal"></label><label class="fld"><span>${mar ? 'Número de barras' : 'Espelhos (subidas)'}</span><input data-n inputmode="numeric"></label><label class="fld"><span>Guarda-corpo (m)</span><input data-g inputmode="decimal"></label></div>
    <button type="button" class="btn sec" data-j>Ajustar os degraus para essa altura</button><p class="mini" data-m role="status"></p><div class="esc-fl"></div>
    <p class="mini">${esc(mar ? 'Referência: barras a cada 25 a 30 cm. Trabalho em altura segue as normas do Ministério do Trabalho.' : 'Referências: espelho de 16 a 18 cm, piso de 28 a 32 cm (NBR 9050) e 2 espelhos + 1 piso entre 63 e 65 cm. Saídas de emergência seguem o Corpo de Bombeiros do estado.')}</p>
    ${laudo ? `<label class="chk"><input type="checkbox" data-l ${it.det ? 'checked' : ''}> Incluir esta folha no laudo, junto com o croqui</label>` : ''}<div class="mbot"><button class="btn sec" data-s>Salvar a imagem</button><button class="btn prim" data-x>Pronto</button></div></div>`;
  document.body.appendChild(d); const q = s => d.querySelector(s); let fl;
  const des = () => { q('[data-a]').value = br(v.alt); q('[data-n]').value = v.q; q('[data-g]').value = br(v.gc); fl = folhaEscada(v, { ...md, alt: v.alt, guarda: v.gc }); q('.esc-fl').replaceChildren(fl.cv); };
  const poe = (x, aviso = '') => { Object.assign(v, x); gravar(x); q('[data-m]').textContent = aviso; des(); }, ve = (x, ok, k, erro) => (ok ? poe({ [k]: x }) : (des(), q('[data-m]').textContent = erro));
  q('[data-a]').onchange = e => { const a = num(e.target.value); ve(a, a > 0.3 && a < 12, 'alt', 'Informe a altura em metros, entre 0,30 e 12.'); };
  q('[data-n]').onchange = e => { const n = Math.round(num(e.target.value)); ve(n, n >= 3 && n <= 60, 'q', 'Informe de 3 a 60.'); };
  q('[data-g]').onchange = e => { const a = num(e.target.value); ve(a, a >= 0.5 && a <= 2, 'gc', 'Informe a altura do guarda-corpo em metros, de 0,50 a 2.'); };
  q('[data-j]').onclick = () => { const s = sugerir(v, md.larg, md.comp, v.alt), era = [md.larg, md.comp]; md.larg = s.w; md.comp = s.d; const mudou = era.some((x, i) => Math.abs(x - [s.w, s.d][i]) > 0.005); poe({ q: s.q, w: s.w, d: s.d }, mudou ? `A escada passou a medir ${br(s.w)} × ${br(s.d)} m no croqui. Se o espaço real for outro, digite as medidas na peça.` : 'Os degraus já estavam ajustados.'); };
  if (q('[data-l]')) q('[data-l]').onchange = e => gravar({ det: e.target.checked });
  q('[data-x]').onclick = () => d.remove(); q('[data-s]').onclick = () => fl.cv.toBlob(b => salvar(b), 'image/png'); des(); return d;
}
