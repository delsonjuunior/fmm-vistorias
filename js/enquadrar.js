// Enquadrar a foto para o laudo: recorte (livre ou numa proporção), girar 90°, endireitar, brilho e contraste.
// A foto original nunca é alterada: o app guarda os ajustes (para reabrir) e uma cópia enquadrada, usada no laudo.

import { guardarVoltar, saidaSegura } from './seguro.js';

const ASP = [['livre', 'Livre', 0], ['4:3', '4:3', 4 / 3], ['3:4', '3:4', 3 / 4], ['1:1', '1:1', 1], ['16:9', '16:9', 16 / 9], ['3:2', '3:2', 3 / 2]];
const PADRAO = { r: 0, ang: 0, bri: 0, con: 0, asp: 'livre', crop: null };

// O Safari (iPhone, iPad e Mac) não tem filtro de brilho e contraste no desenho: lá, os pontos da foto são ajustados um a um, com a mesma conta
const TEM_FILTRO = 'filter' in document.createElement('canvas').getContext('2d');
export function ajustarTom(img, w, h, bri, con) {
  const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w)); cv.height = Math.max(1, Math.round(h));
  const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, cv.width, cv.height);
  const d = g.getImageData(0, 0, cv.width, cv.height), a = d.data, t = new Uint8ClampedArray(256);
  for (let i = 0; i < 256; i++) t[i] = (Math.min(255, i * (1 + bri / 100)) - 127.5) * (1 + con / 100) + 127.5;
  for (let i = 0; i < a.length; i += 4) { a[i] = t[a[i]]; a[i + 1] = t[a[i + 1]]; a[i + 2] = t[a[i + 2]]; }
  g.putImageData(d, 0, 0); return cv;
}

// Imagem girada (90° × r + ang) e com brilho/contraste, no tamanho da caixa que a contém
export function transformar(img, p, maxLado, filtro = TEM_FILTRO) {
  const w = img.naturalWidth, h = img.naturalHeight;
  const [W0, H0] = p.r % 2 ? [h, w] : [w, h];
  const t = Math.abs(p.ang) * Math.PI / 180;
  const BW = W0 * Math.cos(t) + H0 * Math.sin(t), BH = W0 * Math.sin(t) + H0 * Math.cos(t);
  const k = Math.min(1, maxLado / Math.max(BW, BH));
  const cv = document.createElement('canvas'); cv.width = Math.round(BW * k); cv.height = Math.round(BH * k);
  const g = cv.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
  g.translate(cv.width / 2, cv.height / 2); g.rotate(p.r * Math.PI / 2 + p.ang * Math.PI / 180); g.scale(k, k);
  const muda = p.bri || p.con, tom = muda && !filtro ? ajustarTom(img, w * k, h * k, p.bri, p.con) : null;
  if (muda && filtro) g.filter = `brightness(${1 + p.bri / 100}) contrast(${1 + p.con / 100})`;
  g.drawImage(tom || img, -w / 2, -h / 2, w, h); if (tom) tom.width = tom.height = 0;
  return { cv, BW, BH, W0, H0, t };
}
// Maior retângulo (normalizado na caixa) dentro da foto girada, com a proporção pedida (0 = a da foto)
function maiorCorte(T, asp) {
  const { W0, H0, t, BW, BH } = T;
  const s = Math.min(W0 / (W0 * Math.cos(t) + H0 * Math.sin(t)), H0 / (W0 * Math.sin(t) + H0 * Math.cos(t)));
  let w = W0 * s, h = H0 * s;
  if (asp) { if (w / h > asp) w = h * asp; else h = w / asp; }
  return { x: (BW - w) / 2 / BW, y: (BH - h) / 2 / BH, w: w / BW, h: h / BH };
}

export function enquadrarFoto({ src, params = null, titulo = 'Enquadrar a foto' }) {
  return new Promise(resolver => {
    const p = { ...PADRAO, ...(params || {}) };
    const m = document.createElement('div');
    m.className = 'tela-cheia desenho'; m.dataset.tut = 'e-enquadrar';
    m.innerHTML = `
      <div class="tc-topo"><b>${titulo}</b><div class="tc-bt">
        <button class="btn sec" id="ex">Cancelar</button><button class="btn prim" id="eok"><span class="vt">✓&nbsp;</span>Concluir</button></div></div>
      <div class="an-corpo">
        <div class="pap an-tela"><canvas id="ecv"></canvas></div>
        <div class="an-lado">
          <div class="an-rot">Proporção do recorte</div>
          <div class="chips">${ASP.map(([k, t]) => `<button class="chip" data-asp="${k}">${t}</button>`).join('')}</div>
          <div class="an-rot">Girar</div>
          <div class="an-seg"><button id="egl">⟲ 90°</button><button id="egr">⟳ 90°</button></div>
          <div class="an-rot">Endireitar <span id="eangv"></span></div>
          <input type="range" id="eang" min="-15" max="15" step="0.5">
          <div class="an-rot">Brilho <span id="ebriv"></span></div>
          <input type="range" id="ebri" min="-50" max="50" step="1">
          <div class="an-rot">Contraste <span id="econv"></span></div>
          <input type="range" id="econ" min="-50" max="50" step="1">
          <div class="an-acoes"><button class="btn sec" id="ezer">Desfazer ajustes</button><button class="btn sec" id="eorig">Usar a original</button></div>
          <p class="mini">Arraste o quadro para mover o recorte; puxe os cantos para mudar o tamanho. A foto sem o recorte continua guardada.</p>
        </div>
      </div>`;
    document.body.appendChild(m);
    document.body.style.overflow = 'hidden';
    const $ = s => m.querySelector(s);
    const cv = $('#ecv'), g = cv.getContext('2d');
    const img = new Image();
    let T = null, kTela = 1, acao = null;
    let ini = null; const estado = () => JSON.stringify(p);
    const sair = async r => { m.remove(); document.body.style.overflow = ''; removeEventListener('resize', tamanho); await soltarVoltar(); resolver(r); };
    const cancelar = saidaSegura({ mudou: () => ini !== null && estado() !== ini, texto: 'Os ajustes desta foto ainda não foram salvos.', salvar: () => $('#eok').click(), sair }), soltarVoltar = guardarVoltar(cancelar);
    const aspV = () => ASP.find(a => a[0] === p.asp)?.[2] || 0;

    function refazer(novoCorte) {
      T = transformar(img, p, 1400);
      if (novoCorte || !p.crop) p.crop = maiorCorte(T, aspV());
      tamanho();
    }
    function tamanho() {
      if (!T) return;
      const t = $('.an-tela'), wMax = t.clientWidth - 16, hMax = t.clientHeight - 16;
      kTela = Math.min(wMax / T.cv.width, hMax / T.cv.height);
      const dpr = devicePixelRatio || 1;
      cv.style.width = `${Math.floor(T.cv.width * kTela)}px`; cv.style.height = `${Math.floor(T.cv.height * kTela)}px`;
      cv.width = Math.floor(T.cv.width * kTela * dpr); cv.height = Math.floor(T.cv.height * kTela * dpr);
      desenhar();
    }
    function desenhar() {
      const W = cv.width, H = cv.height, c = p.crop;
      g.clearRect(0, 0, W, H); g.drawImage(T.cv, 0, 0, W, H);
      const x = c.x * W, y = c.y * H, w = c.w * W, h = c.h * H;
      g.fillStyle = 'rgba(29,26,25,.55)';
      g.fillRect(0, 0, W, y); g.fillRect(0, y + h, W, H - y - h); g.fillRect(0, y, x, h); g.fillRect(x + w, y, W - x - w, h);
      g.strokeStyle = '#fff'; g.lineWidth = 2 * (devicePixelRatio || 1); g.strokeRect(x, y, w, h);
      g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 1;
      for (let i = 1; i < 3; i++) { g.beginPath(); g.moveTo(x + w * i / 3, y); g.lineTo(x + w * i / 3, y + h); g.moveTo(x, y + h * i / 3); g.lineTo(x + w, y + h * i / 3); g.stroke(); }
      const r = 9 * (devicePixelRatio || 1);
      g.fillStyle = '#fff';
      for (const [cx, cy] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]) { g.beginPath(); g.arc(cx, cy, r, 0, 2 * Math.PI); g.fill(); }
      $('#eangv').textContent = `${String(p.ang).replace('.', ',')}°`; $('#ebriv').textContent = `${p.bri > 0 ? '+' : ''}${p.bri}`; $('#econv').textContent = `${p.con > 0 ? '+' : ''}${p.con}`;
      m.querySelectorAll('[data-asp]').forEach(b => b.classList.toggle('on', b.dataset.asp === p.asp));
    }
    const ponto = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
    cv.onpointerdown = e => {
      const [u, v] = ponto(e), c = p.crop, r = cv.getBoundingClientRect(), tol = 28;
      const cantos = [[c.x, c.y, 'nw'], [c.x + c.w, c.y, 'ne'], [c.x, c.y + c.h, 'sw'], [c.x + c.w, c.y + c.h, 'se']];
      const canto = cantos.find(([x, y]) => Math.hypot((x - u) * r.width, (y - v) * r.height) < tol);
      if (canto) acao = { t: canto[2], c0: { ...c } };
      else if (u > c.x && u < c.x + c.w && v > c.y && v < c.y + c.h) acao = { t: 'mover', u0: u, v0: v, c0: { ...c } };
      else return;
      cv.setPointerCapture(e.pointerId); e.preventDefault();
    };
    cv.onpointermove = e => {
      if (!acao) return;
      const [u, v] = ponto(e), c0 = acao.c0, min = 0.06, R = aspV() ? aspV() * T.cv.height / T.cv.width : 0;
      const lim = x => Math.min(1, Math.max(0, x));
      if (acao.t === 'mover') {
        p.crop = { ...c0, x: Math.min(1 - c0.w, Math.max(0, c0.x + u - acao.u0)), y: Math.min(1 - c0.h, Math.max(0, c0.y + v - acao.v0)) };
      } else {
        const fx = acao.t.includes('w') ? c0.x + c0.w : c0.x, fy = acao.t.includes('n') ? c0.y + c0.h : c0.y; // canto fixo
        let w = Math.max(min, Math.abs(lim(u) - fx)), h = Math.max(min, Math.abs(lim(v) - fy));
        if (R) { if (w / h > R) w = h * R; else h = w / R; }
        const x = acao.t.includes('w') ? fx - w : fx, y = acao.t.includes('n') ? fy - h : fy;
        if (x >= -1e-6 && y >= -1e-6 && x + w <= 1 + 1e-6 && y + h <= 1 + 1e-6) p.crop = { x, y, w, h };
      }
      desenhar();
    };
    cv.onpointerup = cv.onpointercancel = () => { acao = null; };
    m.querySelectorAll('[data-asp]').forEach(b => b.onclick = () => { p.asp = b.dataset.asp; refazer(true); });
    $('#egl').onclick = () => { p.r = (p.r + 3) % 4; refazer(true); };
    $('#egr').onclick = () => { p.r = (p.r + 1) % 4; refazer(true); };
    const faixa = (id, k, novo) => { const el = $(id); el.value = p[k]; el.oninput = () => { p[k] = +el.value; refazer(novo); }; };
    faixa('#eang', 'ang', true); faixa('#ebri', 'bri', false); faixa('#econ', 'con', false);
    $('#ezer').onclick = () => { Object.assign(p, PADRAO); ['#eang', '#ebri', '#econ'].forEach(s => { $(s).value = 0; }); refazer(true); };
    $('#eorig').onclick = () => sair({ remover: true });
    $('#ex').onclick = cancelar;
    $('#eok').onclick = () => {
      const F = transformar(img, p, 4000), c = p.crop;
      const sw = c.w * F.cv.width, sh = c.h * F.cv.height, k = Math.min(1, 2000 / Math.max(sw, sh));
      const out = document.createElement('canvas'); out.width = Math.round(sw * k); out.height = Math.round(sh * k);
      out.getContext('2d').drawImage(F.cv, c.x * F.cv.width, c.y * F.cv.height, sw, sh, 0, 0, out.width, out.height);
      out.toBlob(blob => sair({ blob, params: { ...p } }), 'image/jpeg', 0.9);
    };
    addEventListener('resize', tamanho);
    img.onload = () => { refazer(!p.crop); ini = estado(); };
    img.src = src;
  });
}
