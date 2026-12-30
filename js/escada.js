// Escadas no croqui: o desenho em planta de cada tipo e o detalhamento à parte, em planta e corte, com a conferência dos degraus.
import { esc } from './campos.js';

export const ESCADAS = {
  escReta: { n: 'Escada reta (um lance)', s: 'Reta', w: 1.0, d: 4.2, enc: true, g: 'v' },
  escL: { n: 'Escada em L, com patamar', s: 'Em L', w: 3.0, d: 3.0, enc: true, g: 'v' },
  escU: { n: 'Escada em U, com patamar', s: 'Em U', w: 2.1, d: 3.0, enc: true, g: 'v' },
  escLeque: { n: 'Escada com degraus em leque', s: 'Em leque', w: 3.2, d: 3.2, enc: true, g: 'v' },
  escCaracol: { n: 'Escada caracol (helicoidal)', s: 'Caracol', w: 1.6, d: 1.6, enc: false, g: 'v', ed: 'prop' },
};
export const ehEscada = k => !!ESCADAS[k];
const PADRAO = { escReta: 16, escL: 16, escU: 16, escLeque: 16, escCaracol: 16 };
export const degraus = it => it.q || PADRAO[it.k] || 16;
const larguraLance = (it, w, d, u) => Math.min((it.lg || (it.k === 'escU' ? 1.0 : 0.9)) * u, it.k === 'escU' ? w / 2 : Math.min(w, d) * 0.75);

// c já está no centro do elemento, com w × d em pontos do desenho. A seta mostra o sentido de subida
export function desenharEscada(c, k, w, d, u, it = {}) {
  const x0 = -w / 2, y0 = -d / 2, n = degraus({ ...it, k }), lg = larguraLance({ ...it, k }, w, d, u);
  const linha = (a, b, x, y) => { c.moveTo(a, b); c.lineTo(x, y); };
  const seta = p => {
    c.beginPath(); c.arc(p[0][0], p[0][1], Math.max(2, lg * 0.05), 0, 2 * Math.PI); c.fill();
    c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
    const [x, y] = p[p.length - 1], [px, py] = p[p.length - 2], a = Math.atan2(y - py, x - px), h = Math.max(6, lg * 0.16);
    c.beginPath(); linha(x, y, x - h * Math.cos(a - 0.45), y - h * Math.sin(a - 0.45)); linha(x, y, x - h * Math.cos(a + 0.45), y - h * Math.sin(a + 0.45)); c.stroke();
  };
  c.beginPath();
  if (k === 'escCaracol') {
    const r = Math.min(w, d) / 2, r0 = r * 0.16, volta = 2 * Math.PI * 0.875, a0 = Math.PI / 2;
    c.arc(0, 0, r, 0, 2 * Math.PI); c.moveTo(r0, 0); c.arc(0, 0, r0, 0, 2 * Math.PI);
    for (let i = 0; i <= n; i++) { const a = a0 + volta * i / n; linha(r0 * Math.cos(a), r0 * Math.sin(a), r * Math.cos(a), r * Math.sin(a)); }
    c.stroke(); const m = r * 0.6, pts = []; for (let i = 0; i <= 20; i++) { const a = a0 + volta * (0.04 + 0.9 * i / 20); pts.push([m * Math.cos(a), m * Math.sin(a)]); } seta(pts);
    return;
  }
  if (k === 'escReta') {
    c.strokeRect(x0, y0, w, d); for (let i = 1; i < n; i++) { const y = -y0 - d * i / n; linha(x0, y, -x0, y); }
    c.stroke(); seta([[0, -y0 - d / n / 2], [0, y0 + d / n * 0.6]]); return;
  }
  if (k === 'escU') {
    const pat = Math.min(lg, d * 0.45), corre = d - pat, meio = Math.ceil(n / 2), ye = y0 + pat;
    c.strokeRect(x0, y0, w, d); linha(x0, ye, -x0, ye); linha(x0 + lg, ye, x0 + lg, -y0); linha(-x0 - lg, ye, -x0 - lg, -y0);
    for (let i = 1; i < meio; i++) { const y = -y0 - corre * i / meio; linha(x0, y, x0 + lg, y); }
    for (let i = 1; i < n - meio; i++) { const y = ye + corre * i / (n - meio); linha(-x0 - lg, y, -x0, y); }
    c.stroke(); seta([[x0 + lg / 2, -y0 - 6], [x0 + lg / 2, y0 + pat / 2], [-x0 - lg / 2, y0 + pat / 2], [-x0 - lg / 2, -y0 - 6]]); return;
  }
  // em L: sobe por baixo (lance vertical, à esquerda) e vira para a direita no canto de cima
  const meio = Math.ceil(n / 2), cx = x0 + lg, cy = y0 + lg;
  linha(x0, -y0, x0, y0); linha(x0, y0, -x0, y0); linha(-x0, y0, -x0, cy); linha(-x0, cy, cx, cy); linha(cx, cy, cx, -y0); linha(cx, -y0, x0, -y0);
  const sobe = k === 'escL' ? meio : Math.max(1, meio - 2), vai = k === 'escL' ? n - meio : Math.max(1, n - sobe - 4);
  for (let i = 1; i <= sobe; i++) { const y = -y0 - (-y0 - cy) * i / sobe; linha(x0, y, cx, y); }
  for (let i = 0; i < vai; i++) { const x = cx + (-x0 - cx) * i / vai; linha(x, y0, x, cy); }
  if (k === 'escLeque') { const q = 4; for (let i = 1; i < q; i++) { const a = (Math.PI / 2) * i / q, t = Math.tan(a); const fx = t <= 1 ? x0 : cx - lg / t, fy = t <= 1 ? cy - lg * t : y0; linha(cx, cy, fx, fy); } }
  c.stroke(); seta([[x0 + lg / 2, -y0 - 6], [x0 + lg / 2, y0 + lg / 2], [-x0 - 6, y0 + lg / 2]]);
}

// ---------- o detalhamento ----------
// e = espelho (altura do degrau) e p = piso (onde se pisa), em metros. Referências usuais da NBR 9050 e a relação de Blondel
export function conferir(e, p) {
  const s = 2 * e + p, l = [];
  if (e < 0.16 - 1e-6 || e > 0.18 + 1e-6) l.push(`espelho de ${cm(e)} cm (o usual é de 16 a 18 cm)`);
  if (p < 0.28 - 1e-6 || p > 0.32 + 1e-6) l.push(`piso de ${cm(p)} cm (o usual é de 28 a 32 cm)`);
  if (s < 0.63 - 1e-6 || s > 0.65 + 1e-6) l.push(`2 espelhos + 1 piso = ${cm(s)} cm (o confortável é de 63 a 65 cm)`);
  return l;
}
const cm = v => String(Math.round(v * 1000) / 10).replace('.', ',');
const br = v => v.toFixed(2).replace('.', ',');

function cota(c, a, b, texto, lado = 1) {
  const [x1, y1] = a, [x2, y2] = b, ang = Math.atan2(y2 - y1, x2 - x1);
  c.save(); c.lineWidth = 1; c.strokeStyle = c.fillStyle = '#7a5548'; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2);
  [a, b].forEach(([x, y]) => { c.moveTo(x - 5, y + 5); c.lineTo(x + 5, y - 5); }); c.stroke();
  c.translate((x1 + x2) / 2, (y1 + y2) / 2); c.rotate(Math.abs(ang) > Math.PI / 2 ? ang + Math.PI : ang); c.font = '600 20px Mont, Arial'; c.textAlign = 'center'; c.fillText(texto, 0, lado > 0 ? -7 : 22); c.restore();
}
// uma folha com a planta em cima e o corte desenvolvido embaixo (os lances abertos em sequência)
export function folhaEscada(it, { larg, comp, alt }) {
  const n = degraus(it), e = alt / n, W = 1400, H = 1700, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
  c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); c.fillStyle = '#3A2E29'; c.textAlign = 'left'; c.font = '700 30px Mont, Arial'; c.fillText(ESCADAS[it.k].n, 60, 60);
  c.font = '700 24px Mont, Arial'; c.fillText('PLANTA', 60, 110); c.fillText('CORTE DESENVOLVIDO', 60, 900);
  // planta
  const u = Math.min(900 / larg, 620 / comp); c.save(); c.translate(W / 2, 470); c.strokeStyle = c.fillStyle = '#3A2E29'; c.lineWidth = 2.5; desenharEscada(c, it.k, larg * u, comp * u, u, it); c.restore();
  cota(c, [W / 2 - larg * u / 2, 470 + comp * u / 2 + 35], [W / 2 + larg * u / 2, 470 + comp * u / 2 + 35], `${br(larg)} m`, -1);
  cota(c, [W / 2 - larg * u / 2 - 35, 470 + comp * u / 2], [W / 2 - larg * u / 2 - 35, 470 - comp * u / 2], `${br(comp)} m`);
  // corte: o piso vem do comprimento em planta que os degraus percorrem (patamar descontado)
  const lg = it.lg || (it.k === 'escU' ? 1.0 : 0.9), pat = it.k === 'escL' || it.k === 'escU' ? lg : 0, meio = Math.ceil(n / 2);
  const percurso = it.k === 'escReta' ? comp : it.k === 'escU' ? 2 * (comp - lg) : it.k === 'escCaracol' ? 2 * Math.PI * 0.875 * Math.min(larg, comp) * 0.33 : larg + comp - 2 * lg;
  const pisos = it.k === 'escReta' || it.k === 'escCaracol' ? n - 1 : it.k === 'escLeque' ? n - 1 : n - 2, p = percurso / Math.max(1, pisos) * (it.k === 'escLeque' ? 1 : 1);
  const total = p * (n - 1) + pat, k = Math.min(1180 / total, 560 / alt), X0 = 110, Y0 = 1550; let x = X0, y = Y0;
  c.strokeStyle = '#3A2E29'; c.lineWidth = 3; c.beginPath(); c.moveTo(x - 60, y); c.lineTo(x, y); const perfil = [[x, y]];
  for (let i = 1; i <= n; i++) { y -= e * k; perfil.push([x, y]); if (i < n) { x += (pat && i === meio ? Math.max(pat, p) : p) * k; perfil.push([x, y]); } }
  perfil.forEach(([a, b]) => c.lineTo(a, b)); c.lineTo(x + 70, y); c.stroke();
  c.lineWidth = 1.5; c.setLineDash([9, 7]); c.beginPath(); c.moveTo(X0 + p * k, Y0); c.lineTo(x + 70, y + e * k); c.stroke(); c.setLineDash([]);
  cota(c, [x + 100, Y0], [x + 100, y], `${br(alt)} m`, -1); cota(c, [X0, Y0 + 40], [x, Y0 + 40], `${br((x - X0) / k)} m`, -1);
  c.fillStyle = '#3A2E29'; c.textAlign = 'left'; c.font = '600 24px Mont, Arial';
  c.fillText(`${n} espelhos de ${cm(e)} cm · pisos de ${cm(p)} cm · largura do lance ${cm(lg)} cm`, 60, 950);
  const av = conferir(e, p); c.fillStyle = av.length ? '#a3261b' : '#2e6b3a'; c.font = '600 22px Mont, Arial';
  (av.length ? av.map(t => `Conferir: ${t}.`) : ['Degraus dentro das referências usuais de conforto.']).forEach((t, i) => c.fillText(t, 60, 990 + i * 32));
  c.fillStyle = '#7a6e68'; c.font = '18px Mont, Arial'; c.fillText('Desenho esquemático, calculado a partir das medidas informadas. Não substitui o projeto.', 60, H - 30);
  return { cv, e, p, avisos: av };
}
// janela: informa a altura a vencer e vê o detalhe. salvar: entrega a imagem
export function janelaDetalhe(C, it, medidas, salvar, gravar) {
  const d = document.createElement('div'); d.className = 'modal'; d.style.zIndex = 70;
  const v = { alt: it.alt || 2.8, n: degraus(it) };
  d.innerHTML = `<div class="caixa larga-esc"><h2>Detalhe da escada</h2><div class="linha2"><label class="fld"><span>Altura a vencer (m), de piso a piso</span><input data-a inputmode="decimal" value="${br(v.alt)}"></label><label class="fld"><span>Número de degraus (espelhos)</span><input data-n inputmode="numeric" value="${v.n}"></label></div>
    <div class="esc-fl" style="max-height:52vh;overflow:auto;border:1px solid var(--linha);border-radius:10px"></div><p class="mini">${esc('Referências: NBR 9050 (espelho de 16 a 18 cm, piso de 28 a 32 cm) e 2 espelhos + 1 piso entre 63 e 65 cm. Rotas de fuga seguem a NBR 9077 e o Corpo de Bombeiros.')}</p>
    <div class="mbot"><button class="btn sec" data-x>Fechar</button><button class="btn prim" data-s>Salvar a imagem</button></div></div>`;
  document.body.appendChild(d);
  const num = s => parseFloat(String(s).replace(',', '.'));
  let fl;
  const des = () => { fl = folhaEscada({ ...it, q: v.n }, { ...medidas, alt: v.alt }); fl.cv.style.width = '100%'; d.querySelector('.esc-fl').replaceChildren(fl.cv); };
  d.querySelector('[data-a]').onchange = e => { const a = num(e.target.value); if (a > 0.3 && a < 12) { v.alt = a; gravar({ alt: a }); } des(); };
  d.querySelector('[data-n]').onchange = e => { const n = Math.round(num(e.target.value)); if (n >= 3 && n <= 40) { v.n = n; gravar({ q: n }); } des(); };
  d.querySelector('[data-x]').onclick = () => d.remove();
  d.querySelector('[data-s]').onclick = () => fl.cv.toBlob(b => salvar(b), 'image/png');
  des(); return d;
}
