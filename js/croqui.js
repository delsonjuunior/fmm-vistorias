// Editor do croqui (v3): paredes, cômodos, portas, elementos com encaixe na parede, seleção, cota e escala por dois pontos.
// Abas: Elementos (inserir e ajustar) e Ambientes (medidas L × C, área e pé-direito, para a medição de áreas do laudo).
// Funciona com S Pen, dedo e mouse. Com a S Pen, toques da mão são ignorados.

const LW = 1600, LH = 1240;   // tamanho lógico (proporção do Anexo B)
const GRADE = 20;
const MEIA_PAREDE = 3.5;      // metade da espessura do traço da parede
const UPM_PADRAO = 120;       // unidades por metro enquanto a escala não é ajustada

// Biblioteca de elementos: largura × profundidade em metros; "parede" = fica dentro da parede (janela)
const LIB = {
  bacia: { n: 'Bacia sanitária', w: 0.38, d: 0.68, enc: true },
  lavatorio: { n: 'Lavatório', w: 0.5, d: 0.42, enc: true },
  chuveiro: { n: 'Chuveiro / box', w: 0.9, d: 0.9, enc: true },
  ralo: { n: 'Ralo', w: 0.15, d: 0.15, enc: false },
  pia: { n: 'Pia de cozinha', w: 1.2, d: 0.55, enc: true },
  tanque: { n: 'Tanque', w: 0.6, d: 0.55, enc: true },
  fogao: { n: 'Fogão', w: 0.55, d: 0.6, enc: true },
  geladeira: { n: 'Geladeira', w: 0.7, d: 0.7, enc: true },
  quadro: { n: 'Quadro elétrico', w: 0.45, d: 0.12, enc: true },
  ar: { n: 'Ar-condicionado', w: 0.85, d: 0.22, enc: true },
  gas: { n: 'Ponto de gás', w: 0.25, d: 0.25, enc: true },
  registro: { n: 'Registro', w: 0.14, d: 0.14, enc: true },
  janela: { n: 'Janela', w: 1.2, d: 0.15, enc: true, parede: true },
};

function simbolo(c, tipo, w, d) {
  const x0 = -w / 2, y0 = -d / 2;
  const R = (x, y, ww, hh) => c.strokeRect(x, y, ww, hh);
  const E = (cx, cy, rx, ry, fill) => { c.beginPath(); c.ellipse(cx, cy, Math.max(rx, 0.5), Math.max(ry, 0.5), 0, 0, 2 * Math.PI); fill ? c.fill() : c.stroke(); };
  const T = (s, size) => { c.font = `700 ${size}px Mont, Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, 0, 0); };
  switch (tipo) {
    case 'bacia': R(x0, y0, w, d * 0.26); E(0, y0 + d * 0.26 + d * 0.37, w * 0.46, d * 0.36); break;
    case 'lavatorio': R(x0, y0, w, d); E(0, d * 0.06, w * 0.34, d * 0.3); E(0, -d * 0.3, w * 0.04, w * 0.04, true); break;
    case 'chuveiro': R(x0, y0, w, d); c.beginPath(); c.moveTo(x0, y0); c.lineTo(-x0, -y0); c.moveTo(-x0, y0); c.lineTo(x0, -y0); c.stroke(); E(0, 0, w * 0.07, w * 0.07); break;
    case 'ralo': E(0, 0, w / 2, d / 2); c.beginPath(); c.moveTo(-w * 0.3, 0); c.lineTo(w * 0.3, 0); c.moveTo(0, -d * 0.3); c.lineTo(0, d * 0.3); c.stroke(); break;
    case 'pia': R(x0, y0, w, d); R(x0 + w * 0.08, y0 + d * 0.2, w * 0.4, d * 0.62); E(x0 + w * 0.28, y0 + d * 0.51, w * 0.03, w * 0.03, true); break;
    case 'tanque': R(x0, y0, w, d); R(x0 + w * 0.12, y0 + d * 0.16, w * 0.76, d * 0.7); break;
    case 'fogao': R(x0, y0, w, d); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => E(a * w * 0.22, b * d * 0.2, w * 0.13, w * 0.13)); break;
    case 'geladeira': R(x0, y0, w, d); c.beginPath(); c.moveTo(x0, y0 + d * 0.16); c.lineTo(-x0, y0 + d * 0.16); c.stroke(); T('GEL', d * 0.26); break;
    case 'quadro': c.fillRect(x0, y0, w, d); break;
    case 'ar': R(x0, y0, w, d); T('AC', d * 0.62); break;
    case 'gas': E(0, 0, w / 2, d / 2); T('G', d * 0.6); break;
    case 'registro': E(0, 0, w / 2, d / 2, true); break;
    case 'janela': {
      c.save(); c.strokeStyle = '#fff'; c.lineWidth = d * 0.9; c.beginPath(); c.moveTo(x0, 0); c.lineTo(-x0, 0); c.stroke(); c.restore();
      R(x0, y0, w, d); c.beginPath(); c.moveTo(x0, 0); c.lineTo(-x0, 0); c.stroke(); break;
    }
  }
}

function pedirTexto(titulo, valor = '', ph = '', modo = 'text') {
  return new Promise(ok => {
    const d = document.createElement('div');
    d.className = 'modal'; d.style.zIndex = 70;
    d.innerHTML = `<div class="caixa"><h2>${titulo}</h2><input class="txt-in" placeholder="${ph}" inputmode="${modo}">
      <div class="mbot"><button class="btn sec" data-r="0">Cancelar</button><button class="btn prim" data-r="1">OK</button></div></div>`;
    document.body.appendChild(d);
    const inp = d.querySelector('input'); inp.value = valor; setTimeout(() => inp.focus(), 50);
    const fim = r => { d.remove(); ok(r ? inp.value.trim() : null); };
    d.querySelector('[data-r="0"]').onclick = () => fim(false);
    d.querySelector('[data-r="1"]').onclick = () => fim(true);
    inp.onkeydown = e => { if (e.key === 'Enter') fim(true); };
  });
}
const num = s => { const v = parseFloat(String(s ?? '').replace(',', '.')); return Number.isFinite(v) ? v : null; };
const fmt = (v, c = 2) => v.toFixed(c).replace('.', ',');
const escHtml = s => String(s ?? '').replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

const FERR = [['sel', '⤢ Selecionar'], ['linha', '▁ Parede'], ['ret', '▭ Cômodo'], ['porta', '◜ Porta'], ['livre', '✎ Livre'], ['texto', 'T Texto'], ['cota', '↔ Cota'], ['escala', '⤡ Escala'], ['apagar', '⌫ Apagar']];
const DICAS = {
  sel: 'Toque num elemento ou traço para selecionar. Arraste para mover; a bolinha azul gira o elemento.',
  linha: 'Parede: arraste de um ponto a outro. As linhas encaixam na grade e em ângulos de 45°.',
  ret: 'Cômodo: arraste na diagonal para desenhar o retângulo.',
  porta: 'Porta: arraste ao longo da parede, do batente até o fim do vão.',
  livre: 'Livre: desenhe à mão (detalhes).',
  texto: 'Texto: toque onde vai o nome do ambiente.',
  cota: 'Cota: arraste entre dois pontos. Com a escala ajustada, a medida aparece sozinha.',
  escala: 'Escala: arraste entre dois pontos de medida conhecida (ex.: uma parede medida com a trena) e informe a medida real.',
  apagar: 'Apagar: toque sobre um traço, elemento ou texto.',
};

export function editarCroqui({ itens = [], fundo = null, escala = null, ambientes = [], areaMemorial = '', trena = null } = {}) {
  return new Promise(resolver => {
    const m = document.createElement('div');
    m.className = 'tela-cheia desenho';
    m.innerHTML = `
      <div class="tc-topo"><b>Croqui</b><div class="tc-bt">
        <button class="btn sec ico" id="du" title="Desfazer">↶</button><button class="btn sec ico" id="dr" title="Refazer">↷</button>
        <button class="btn sec" id="dx">Cancelar</button><button class="btn prim" id="dok">Salvar</button></div></div>
      <div class="ferr" role="toolbar">${FERR.map(([k, t]) => `<button data-f="${k}" class="${k === 'linha' ? 'on' : ''}">${t}</button>`).join('')}<button id="dlimpa">Limpar</button></div>
      <div class="an-corpo">
        <div class="pap an-tela"><canvas id="dcv"></canvas></div>
        <div class="an-lado">
          <div class="an-abas"><button data-aba="el" class="on">Elementos</button><button data-aba="amb">Ambientes</button></div>
          <div id="aba-el">
            <p class="mini" id="desc"></p>
            <div class="el-grade">${Object.entries(LIB).map(([k, l]) => `<button data-el="${k}" title="Inserir ${l.n}"><canvas width="88" height="60" data-ico="${k}"></canvas>${l.n.split(' ')[0]}<span class="cnt" data-cnt="${k}"></span></button>`).join('')}</div>
            <div id="dsel"></div>
          </div>
          <div id="aba-amb" hidden></div>
          <p class="mini dica" id="ddica">${DICAS.linha}</p>
        </div>
      </div>`;
    document.body.appendChild(m);
    document.body.style.overflow = 'hidden';
    const $ = s => m.querySelector(s);
    const cv = $('#dcv'), g = cv.getContext('2d');
    let ferr = 'linha', atual = null, penVisto = false, sel = -1, acao = null, kTela = 1;
    let esc = escala ? { ...escala } : null;
    const pilha = JSON.parse(JSON.stringify(itens || []));
    const ambs = JSON.parse(JSON.stringify(ambientes || []));
    const hist = [JSON.stringify({ pilha, esc })], refazer = [];
    const upm = () => esc?.upm || UPM_PADRAO;
    const grava = () => { const s = JSON.stringify({ pilha, esc }); if (s !== hist[hist.length - 1]) { hist.push(s); refazer.length = 0; } contar(); };
    const fundoImg = fundo ? Object.assign(new Image(), { src: fundo }) : null;
    if (fundoImg) fundoImg.onload = () => desenhar();

    function tamanho() {
      const t = $('.an-tela'); const wMax = t.clientWidth - 12, hMax = t.clientHeight - 12;
      if (wMax <= 0) return;
      kTela = Math.min(wMax / LW, hMax / LH);
      const dpr = window.devicePixelRatio || 1;
      cv.style.width = `${Math.floor(LW * kTela)}px`; cv.style.height = `${Math.floor(LH * kTela)}px`;
      cv.width = Math.floor(LW * kTela * dpr); cv.height = Math.floor(LH * kTela * dpr);
      desenhar();
    }
    const ponto = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * LW / r.width, (e.clientY - r.top) * LH / r.height]; };
    const snap = v => Math.round(v / GRADE) * GRADE;
    function snapLinha(x1, y1, x2, y2) {
      const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy);
      const ang = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4);
      return [x1, y1, snap(x1 + Math.cos(ang) * L), snap(y1 + Math.sin(ang) * L)];
    }
    const medida = L => (esc ? `${fmt(L / esc.upm)} m` : '');
    const dimEl = el => { const l = LIB[el.k]; return [l.w * upm(), l.d * upm()]; };

    // ---- elementos: geometria e encaixe na face da parede ----
    const rot = (el, lx, ly) => { const c = Math.cos(el.r), s = Math.sin(el.r); if (el.m) lx = -lx; return [el.x + lx * c - ly * s, el.y + lx * s + ly * c]; };
    const local = (el, x, y) => { const c = Math.cos(-el.r), s = Math.sin(-el.r), dx = x - el.x, dy = y - el.y; let lx = dx * c - dy * s; const ly = dx * s + dy * c; if (el.m) lx = -lx; return [lx, ly]; };
    const alcaGiro = el => { const [, d] = dimEl(el); return rot(el, 0, d / 2 + 38); };
    function paredes() {
      const s = [];
      pilha.forEach(it => {
        if (it.t === 'linha') s.push(it.a);
        else if (it.t === 'ret') { const [x, y, w, h] = it.a; s.push([x, y, x + w, y], [x + w, y, x + w, y + h], [x, y + h, x + w, y + h], [x, y, x, y + h]); }
      });
      return s;
    }
    function encaixar(el) {
      el.ok = false;
      if (!el.enc) return;
      let best = null;
      for (const [x1, y1, x2, y2] of paredes()) {
        const dx = x2 - x1, dy = y2 - y1, L2 = dx * dx + dy * dy; if (!L2) continue;
        const t = Math.max(0, Math.min(1, ((el.x - x1) * dx + (el.y - y1) * dy) / L2));
        const qx = x1 + t * dx, qy = y1 + t * dy, d = Math.hypot(el.x - qx, el.y - qy);
        if (!best || d < best.d) best = { d, qx, qy, ux: dx / Math.sqrt(L2), uy: dy / Math.sqrt(L2) };
      }
      const [, dd] = dimEl(el);
      if (!best || best.d > Math.max(90, dd * 1.2)) return;
      let nx = -best.uy, ny = best.ux;
      if ((el.x - best.qx) * nx + (el.y - best.qy) * ny < 0) { nx = -nx; ny = -ny; }
      if (LIB[el.k].parede) { el.x = best.qx; el.y = best.qy; el.r = Math.atan2(best.uy, best.ux); }
      else { el.r = Math.atan2(-nx, ny); const off = MEIA_PAREDE + dd / 2; el.x = best.qx + nx * off; el.y = best.qy + ny * off; }
      el.ok = true;
    }

    // ---- desenho ----
    function desenharItem(c, it, k, cor = '#3A2E29') {
      c.save(); c.scale(k, k); c.strokeStyle = cor; c.fillStyle = cor; c.lineCap = 'round'; c.lineJoin = 'round';
      if (it.t === 'linha') { c.lineWidth = 7; c.beginPath(); c.moveTo(it.a[0], it.a[1]); c.lineTo(it.a[2], it.a[3]); c.stroke(); }
      else if (it.t === 'ret') { c.lineWidth = 7; c.strokeRect(it.a[0], it.a[1], it.a[2], it.a[3]); }
      else if (it.t === 'livre') { c.lineWidth = 3.5; c.beginPath(); c.moveTo(it.p[0], it.p[1]); for (let i = 2; i < it.p.length; i += 2) c.lineTo(it.p[i], it.p[i + 1]); c.stroke(); }
      else if (it.t === 'porta') {
        const [x1, y1, x2, y2] = it.a, L = Math.hypot(x2 - x1, y2 - y1), ang = Math.atan2(y2 - y1, x2 - x1), lado = it.m ? 1 : -1;
        c.lineWidth = 9; c.strokeStyle = '#fff'; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
        c.strokeStyle = cor; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x1 + Math.cos(ang + lado * Math.PI / 2) * L, y1 + Math.sin(ang + lado * Math.PI / 2) * L); c.stroke();
        c.setLineDash([8, 6]); c.beginPath(); lado < 0 ? c.arc(x1, y1, L, ang - Math.PI / 2, ang) : c.arc(x1, y1, L, ang, ang + Math.PI / 2); c.stroke(); c.setLineDash([]);
      } else if (it.t === 'texto') { c.font = '600 34px Mont, Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(it.s, it.x, it.y); }
      else if (it.t === 'cota') {
        const [x1, y1, x2, y2] = it.a, ang = Math.atan2(y2 - y1, x2 - x1), nx = -Math.sin(ang) * 9, ny = Math.cos(ang) * 9;
        c.lineWidth = 1.8; c.strokeStyle = '#2B5F8A'; c.fillStyle = '#2B5F8A';
        c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.moveTo(x1 - nx, y1 - ny); c.lineTo(x1 + nx, y1 + ny); c.moveTo(x2 - nx, y2 - ny); c.lineTo(x2 + nx, y2 + ny); c.stroke();
        const s = medida(Math.hypot(x2 - x1, y2 - y1)) || 'sem escala';
        c.font = '600 22px Mont, Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
        const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, w = c.measureText(s).width + 10;
        c.save(); c.translate(mx, my); let a = ang; if (a > Math.PI / 2 || a < -Math.PI / 2) a += Math.PI; c.rotate(a);
        c.fillStyle = '#fff'; c.fillRect(-w / 2, -24, w, 22); c.fillStyle = '#2B5F8A'; c.fillText(s, 0, -13); c.restore();
      } else if (it.t === 'el') {
        const [w, d] = dimEl(it);
        c.translate(it.x, it.y); c.rotate(it.r); if (it.m) c.scale(-1, 1);
        c.lineWidth = 2.4; c.fillStyle = cor; simbolo(c, it.k, w, d);
      }
      c.restore();
    }
    function caixaDe(it) {
      if (it.t === 'el') { const [w, d] = dimEl(it); return [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([a, b]) => rot(it, a, b)); }
      let xs = [], ys = [];
      if (it.t === 'linha' || it.t === 'porta' || it.t === 'cota') { xs = [it.a[0], it.a[2]]; ys = [it.a[1], it.a[3]]; }
      else if (it.t === 'ret') { xs = [it.a[0], it.a[0] + it.a[2]]; ys = [it.a[1], it.a[1] + it.a[3]]; }
      else if (it.t === 'livre') { for (let i = 0; i < it.p.length; i += 2) { xs.push(it.p[i]); ys.push(it.p[i + 1]); } }
      else if (it.t === 'texto') { xs = [it.x - 60, it.x + 60]; ys = [it.y - 22, it.y + 22]; }
      const x0 = Math.min(...xs) - 8, x1 = Math.max(...xs) + 8, y0 = Math.min(...ys) - 8, y1 = Math.max(...ys) + 8;
      return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    }
    function desenhar() {
      const k = cv.width / LW;
      g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
      if (fundoImg?.complete && fundoImg.naturalWidth) {
        const s = Math.min(cv.width / fundoImg.naturalWidth, cv.height / fundoImg.naturalHeight);
        const w = fundoImg.naturalWidth * s, h = fundoImg.naturalHeight * s;
        g.globalAlpha = 0.45; g.drawImage(fundoImg, (cv.width - w) / 2, (cv.height - h) / 2, w, h); g.globalAlpha = 1;
      }
      g.strokeStyle = '#efe7dd'; g.lineWidth = 1;
      for (let x = 0; x <= LW; x += GRADE * 2) { g.beginPath(); g.moveTo(x * k, 0); g.lineTo(x * k, cv.height); g.stroke(); }
      for (let y = 0; y <= LH; y += GRADE * 2) { g.beginPath(); g.moveTo(0, y * k); g.lineTo(cv.width, y * k); g.stroke(); }
      pilha.forEach(it => desenharItem(g, it, k));
      if (atual) {
        desenharItem(g, atual, k, atual.t === 'escala' ? '#2B7BE4' : '#B15C34');
        if (atual.t === 'escala') { g.save(); g.scale(k, k); g.strokeStyle = '#2B7BE4'; g.lineWidth = 4; g.setLineDash([10, 6]); g.beginPath(); g.moveTo(atual.a[0], atual.a[1]); g.lineTo(atual.a[2], atual.a[3]); g.stroke(); g.restore(); }
        // medida ao vivo
        const L = atual.t === 'ret' ? null : atual.a && Math.hypot(atual.a[2] - atual.a[0], atual.a[3] - atual.a[1]);
        const s = atual.t === 'ret' ? (esc ? `${fmt(atual.a[2] / esc.upm)} × ${fmt(atual.a[3] / esc.upm)} m` : '') : atual.t !== 'livre' && atual.t !== 'cota' && atual.t !== 'escala' ? medida(L) : '';
        if (s) { g.save(); g.scale(k, k); g.font = '700 26px Mont, Arial, sans-serif'; const x = atual.a[2] ?? 0, y = (atual.a[3] ?? 0) - 26; const w = g.measureText(s).width + 14; g.fillStyle = 'rgba(29,26,25,.85)'; g.fillRect(x - w / 2, y - 18, w, 32); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y - 2); g.restore(); }
      }
      const it = pilha[sel];
      if (it) {
        g.save(); g.scale(k, k);
        const pts = caixaDe(it);
        g.strokeStyle = '#2B7BE4'; g.lineWidth = 2.2; g.setLineDash([8, 5]);
        g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.stroke(); g.setLineDash([]);
        if (it.t === 'el') {
          if (it.ok && !LIB[it.k].parede) { const [w, d] = dimEl(it); const [a1, b1] = rot(it, -w / 2, -d / 2 - MEIA_PAREDE), [a2, b2] = rot(it, w / 2, -d / 2 - MEIA_PAREDE); g.strokeStyle = '#2F7D5B'; g.lineWidth = 6; g.beginPath(); g.moveTo(a1, b1); g.lineTo(a2, b2); g.stroke(); }
          const [hx, hy] = alcaGiro(it), [cx, cy] = rot(it, 0, dimEl(it)[1] / 2);
          g.strokeStyle = '#2B7BE4'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx, cy); g.lineTo(hx, hy); g.stroke();
          g.fillStyle = '#2B7BE4'; g.beginPath(); g.arc(hx, hy, 12, 0, 2 * Math.PI); g.fill();
        }
        g.restore();
      }
    }
    function perto(it, x, y) {
      const dSeg = (x1, y1, x2, y2) => { const L2 = (x2 - x1) ** 2 + (y2 - y1) ** 2; const t = L2 ? Math.max(0, Math.min(1, ((x - x1) * (x2 - x1) + (y - y1) * (y2 - y1)) / L2)) : 0; return Math.hypot(x - (x1 + t * (x2 - x1)), y - (y1 + t * (y2 - y1))); };
      if (it.t === 'linha' || it.t === 'porta' || it.t === 'cota') return dSeg(...it.a);
      if (it.t === 'ret') { const [a, b, w, h] = it.a; return Math.min(dSeg(a, b, a + w, b), dSeg(a + w, b, a + w, b + h), dSeg(a, b + h, a + w, b + h), dSeg(a, b, a, b + h)); }
      if (it.t === 'livre') { let d = 1e9; for (let i = 2; i < it.p.length; i += 2) d = Math.min(d, dSeg(it.p[i - 2], it.p[i - 1], it.p[i], it.p[i + 1])); return d; }
      if (it.t === 'texto') return Math.hypot(x - it.x, y - it.y) - 30;
      if (it.t === 'el') { const [w, d] = dimEl(it), [lx, ly] = local(it, x, y); return Math.max(Math.abs(lx) - w / 2, Math.abs(ly) - d / 2, 0); }
      return 1e9;
    }
    function acerta(x, y) {
      const tol = Math.max(22, 16 / kTela);
      let mi = -1, md = tol;
      // elementos e textos têm prioridade sobre as paredes
      pilha.forEach((it, i) => { const d = perto(it, x, y) - (it.t === 'el' || it.t === 'texto' ? tol * 0.6 : 0); if (d < md) { md = d; mi = i; } });
      return mi;
    }

    // ---- painel ----
    const nomeItem = it => (it.t === 'el' ? LIB[it.k].n : { linha: 'Parede', ret: 'Cômodo', porta: 'Porta', livre: 'Traço livre', texto: `Texto "${it.s}"`, cota: 'Cota' }[it.t]);
    function painelSel() {
      const it = pilha[sel], box = $('#dsel');
      if (!it) { box.innerHTML = ''; return; }
      const el = it.t === 'el';
      const graus = el ? Math.round(((it.r * 180 / Math.PI) % 360 + 360) % 360) : null;
      box.innerHTML = `<div class="an-rot">Selecionado: ${escHtml(nomeItem(it))}${el ? `<span>${graus}°</span>` : ''}</div>
        <div class="sel-bar">
          ${el || it.t === 'porta' ? '<button data-s="esq">⟲ 90°</button><button data-s="dir">⟳ 90°</button><button data-s="esp">⇋ Espelhar</button>' : ''}
          ${it.t === 'texto' ? '<button data-s="txt">✎ Renomear</button>' : ''}
          <button data-s="dup">⧉ Duplicar</button><button data-s="del" class="perigo">✕ Excluir</button>
        </div>
        ${el ? `<label class="chk"><input type="checkbox" id="denc" ${it.enc ? 'checked' : ''}> Encaixe na face da parede ${it.enc ? (it.ok ? '<b class="ok">✓ encaixado</b>' : '<small>(aproxime de uma parede)</small>') : ''}</label>` : ''}`;
      box.querySelectorAll('[data-s]').forEach(b => b.onclick = async () => {
        const s = b.dataset.s;
        if (s === 'del') { pilha.splice(sel, 1); sel = -1; }
        else if (s === 'dup') { const d = JSON.parse(JSON.stringify(it)); if (d.t === 'el' || d.t === 'texto') { d.x += 40; d.y += 40; } else if (d.p) d.p = d.p.map(v => v + 40); else d.a = d.a.map((v, i) => (d.t === 'ret' && i > 1 ? v : v + 40)); if (d.t === 'el') encaixar(d); pilha.push(d); sel = pilha.length - 1; }
        else if (s === 'esp') it.m = !it.m;
        else if (s === 'txt') { const t = await pedirTexto('Nome do ambiente', it.s); if (t) it.s = t; }
        else if (it.t === 'porta') { const [x1, y1, x2, y2] = it.a; it.a = [x2, y2, x1, y1]; if (s === 'esq') it.m = !it.m; }
        else { it.r += (s === 'dir' ? 1 : -1) * Math.PI / 2; it.enc = false; it.ok = false; }
        grava(); painelSel(); desenhar();
      });
      const enc = $('#denc'); if (enc) enc.onchange = () => { it.enc = enc.checked; encaixar(it); grava(); painelSel(); desenhar(); };
    }
    function selecionar(i) { sel = i; painelSel(); desenhar(); }
    function contar() {
      const n = {}; pilha.forEach(it => { if (it.t === 'el') n[it.k] = (n[it.k] || 0) + 1; });
      m.querySelectorAll('[data-cnt]').forEach(s => { s.textContent = n[s.dataset.cnt] ? `×${n[s.dataset.cnt]}` : ''; });
      $('#desc').innerHTML = esc ? `Escala ajustada: 1 m = ${Math.round(esc.upm)} unidades. <button class="btn link" id="desc2">Ajustar de novo</button>` : 'Escala ainda não ajustada: use <b>⤡ Escala</b> numa medida conhecida para as cotas e os elementos saírem no tamanho certo.';
      const b = $('#desc2'); if (b) b.onclick = () => usar('escala');
    }
    m.querySelectorAll('[data-ico]').forEach(cvs => {
      const c = cvs.getContext('2d'), l = LIB[cvs.dataset.ico], s = Math.min(70 / l.w, 44 / l.d, 160);
      c.translate(44, 30); c.strokeStyle = '#3A2E29'; c.fillStyle = '#3A2E29'; c.lineWidth = 2; simbolo(c, cvs.dataset.ico, l.w * s, l.d * s);
    });
    m.querySelectorAll('[data-el]').forEach(b => b.onclick = () => {
      // insere mais um, já selecionado, no centro da área visível (ou ao lado do último do mesmo tipo)
      const ult = [...pilha].reverse().find(it => it.t === 'el' && it.k === b.dataset.el);
      const el = { t: 'el', k: b.dataset.el, x: ult ? ult.x + 50 : LW / 2, y: ult ? ult.y + 50 : LH / 2, r: ult ? ult.r : 0, m: false, enc: LIB[b.dataset.el].enc };
      encaixar(el); pilha.push(el); grava(); usar('sel'); selecionar(pilha.length - 1);
    });

    // ---- aba Ambientes ----
    function abaAmb() {
      const box = $('#aba-amb');
      const tot = () => ambs.reduce((s, a) => { const l = num(a.med?.l), c = num(a.med?.c); return s + (l && c ? l * c : 0); }, 0);
      const mem = num(areaMemorial);
      box.innerHTML = `<p class="mini">Medidas internas de cada ambiente (face a face das paredes). ${trena?.conectada?.() ? '<b>Trena conectada:</b> toque num campo e meça.' : 'Com a trena Bosch conectada, toque num campo e meça.'}</p>
        <table class="amb-t"><tr><th>Ambiente</th><th>L (m)</th><th>C (m)</th><th>Área</th><th>P.D.</th></tr>
        ${ambs.map((a, i) => `<tr><td class="nm" title="${escHtml(a.nome)}">${escHtml(a.sigla || a.nome)}</td>
          ${['l', 'c'].map(k => `<td><input data-am="${i}" data-k="${k}" value="${escHtml(a.med?.[k] || '')}" inputmode="decimal"></td>`).join('')}
          <td data-ar="${i}"></td><td><input data-am="${i}" data-k="pd" value="${escHtml(a.med?.pd || '')}" inputmode="decimal"></td></tr>`).join('')}</table>
        <div class="amb-tot" id="atot"></div>`;
      const atual = () => {
        ambs.forEach((a, i) => { const l = num(a.med?.l), c = num(a.med?.c); box.querySelector(`[data-ar="${i}"]`).textContent = l && c ? fmt(l * c) : '—'; });
        const t = tot();
        box.querySelector('#atot').innerHTML = `Área total medida: <b>${t ? `${fmt(t)} m²` : '—'}</b>${mem && t ? `<br>Memorial: ${fmt(mem)} m² · diferença ${t >= mem ? '+' : '−'}${fmt(Math.abs(t - mem) / mem * 100, 1)}%<br><small>A área privativa do memorial inclui as paredes; por isso a soma das áreas internas costuma ser menor.</small>` : ''}`;
      };
      box.querySelectorAll('[data-am]').forEach(inp => inp.oninput = () => { const a = ambs[inp.dataset.am]; a.med = { ...a.med, [inp.dataset.k]: inp.value.trim() }; atual(); });
      atual();
    }
    if (trena?.receberEm) trena.receberEm(v => {
      const el = document.activeElement;
      if (el?.dataset?.am !== undefined && m.contains(el)) { el.value = fmt(v); el.dispatchEvent(new Event('input')); const nx = [...m.querySelectorAll('[data-am]')]; const i = nx.indexOf(el); if (nx[i + 1]) nx[i + 1].focus(); }
    });
    m.querySelectorAll('[data-aba]').forEach(b => b.onclick = () => {
      m.querySelectorAll('[data-aba]').forEach(x => x.classList.toggle('on', x === b));
      $('#aba-el').hidden = b.dataset.aba !== 'el'; $('#aba-amb').hidden = b.dataset.aba !== 'amb';
      if (b.dataset.aba === 'amb') abaAmb();
    });

    // ---- toque ----
    function usar(f) {
      ferr = f; m.querySelectorAll('[data-f]').forEach(x => x.classList.toggle('on', x.dataset.f === f));
      $('#ddica').textContent = DICAS[f];
      if (f !== 'sel') selecionar(-1);
    }
    cv.addEventListener('pointerdown', async e => {
      if (e.pointerType === 'pen') penVisto = true;
      if (penVisto && e.pointerType === 'touch') return; // apoio da mão sobre a tela
      e.preventDefault();
      const [x, y] = ponto(e);
      const it = pilha[sel];
      if (it?.t === 'el') { const [hx, hy] = alcaGiro(it); if (Math.hypot(hx - x, hy - y) < Math.max(26, 18 / kTela)) { cv.setPointerCapture(e.pointerId); acao = { tipo: 'girar' }; return; } }
      if (ferr === 'sel') {
        const i = acerta(x, y); selecionar(i);
        if (i >= 0) { cv.setPointerCapture(e.pointerId); acao = { tipo: 'mover', x0: x, y0: y, orig: JSON.parse(JSON.stringify(pilha[i])) }; }
        return;
      }
      if (ferr === 'texto') { const s = await pedirTexto('Nome do ambiente', '', 'ex.: DORM. 1'); if (s) { pilha.push({ t: 'texto', x: snap(x), y: snap(y), s }); grava(); desenhar(); } return; }
      if (ferr === 'apagar') { const i = acerta(x, y); if (i >= 0) { pilha.splice(i, 1); sel = -1; grava(); painelSel(); desenhar(); } return; }
      cv.setPointerCapture(e.pointerId);
      const livreP = ferr === 'livre' || ferr === 'escala';
      acao = { tipo: 'novo', ini: livreP ? [x, y] : [snap(x), snap(y)] };
      atual = ferr === 'livre' ? { t: 'livre', p: [x, y] } : null;
    });
    cv.addEventListener('pointermove', e => {
      if (!acao || (penVisto && e.pointerType === 'touch')) return;
      const [x, y] = ponto(e);
      if (acao.tipo === 'girar') {
        const it = pilha[sel]; let a = Math.atan2(y - it.y, x - it.x) - Math.PI / 2;
        const q = Math.round(a / (Math.PI / 2)) * (Math.PI / 2); if (Math.abs(a - q) < 0.14) a = q; // ímã a cada 90°
        it.r = a; it.enc = false; it.ok = false; painelSel(); desenhar(); return;
      }
      if (acao.tipo === 'mover') {
        const it = pilha[sel], o = acao.orig, dx = x - acao.x0, dy = y - acao.y0;
        if (it.t === 'el') { it.x = o.x + dx; it.y = o.y + dy; encaixar(it); }
        else if (it.t === 'texto') { it.x = snap(o.x + dx); it.y = snap(o.y + dy); }
        else if (it.t === 'livre') it.p = o.p.map((v, i) => v + (i % 2 ? dy : dx));
        else { const sx = snap(dx), sy = snap(dy); it.a = o.a.map((v, i) => (it.t === 'ret' && i > 1 ? v : v + (i % 2 ? sy : sx))); }
        desenhar(); return;
      }
      const ini = acao.ini;
      if (ferr === 'livre') atual.p.push(Math.round(x), Math.round(y));
      else if (ferr === 'ret') atual = { t: 'ret', a: [Math.min(ini[0], snap(x)), Math.min(ini[1], snap(y)), Math.abs(snap(x) - ini[0]), Math.abs(snap(y) - ini[1])] };
      else if (ferr === 'escala') atual = { t: 'escala', a: [ini[0], ini[1], x, y] };
      else atual = { t: ferr, a: snapLinha(ini[0], ini[1], x, y) };
      desenhar();
    });
    const soltar = async () => {
      if (!acao) return;
      const a = acao; acao = null;
      if (a.tipo !== 'novo') { grava(); painelSel(); desenhar(); return; }
      const n = atual; atual = null;
      if (n?.t === 'escala') {
        const L = Math.hypot(n.a[2] - n.a[0], n.a[3] - n.a[1]); desenhar();
        if (L < 20) return;
        const r = await pedirTexto('Quanto mede esse trecho na realidade? (em metros)', '', 'ex.: 3,85', 'decimal');
        const v = num(r);
        if (v && v > 0) { esc = { upm: L / v }; pilha.forEach(it => { if (it.t === 'el') encaixar(it); }); grava(); usar('sel'); }
        desenhar(); return;
      }
      if (n) {
        const ok = n.t === 'livre' ? n.p.length > 4 : n.t === 'ret' ? n.a[2] > 0 && n.a[3] > 0 : (n.a[0] !== n.a[2] || n.a[1] !== n.a[3]);
        if (ok) { pilha.push(n); grava(); }
      }
      desenhar();
    };
    cv.addEventListener('pointerup', soltar);
    cv.addEventListener('pointercancel', soltar);

    m.querySelectorAll('[data-f]').forEach(b => b.onclick = () => usar(b.dataset.f));
    const volta = s => { const o = JSON.parse(s); pilha.length = 0; pilha.push(...o.pilha); esc = o.esc; sel = -1; painelSel(); contar(); desenhar(); };
    $('#du').onclick = () => { if (hist.length < 2) return; refazer.push(hist.pop()); volta(hist[hist.length - 1]); };
    $('#dr').onclick = () => { if (!refazer.length) return; const s = refazer.pop(); hist.push(s); volta(s); };
    $('#dlimpa').onclick = () => {
      if (!pilha.length) return;
      const d = document.createElement('div'); d.className = 'modal'; d.style.zIndex = 70;
      d.innerHTML = '<div class="caixa"><h2>Apagar todo o desenho?</h2><p>As paredes, os elementos, os textos e as cotas saem. A planta de fundo fica.</p><div class="mbot"><button class="btn sec" data-r="0">Cancelar</button><button class="btn prim" data-r="1">Apagar</button></div></div>';
      document.body.appendChild(d);
      d.querySelector('[data-r="0"]').onclick = () => d.remove();
      d.querySelector('[data-r="1"]').onclick = () => { d.remove(); pilha.length = 0; sel = -1; grava(); painelSel(); desenhar(); };
    };
    const sair = r => { if (trena?.receberEm) trena.receberEm(null); m.remove(); document.body.style.overflow = ''; removeEventListener('resize', tamanho); resolver(r); };
    $('#dx').onclick = () => sair(null);
    $('#dok').onclick = async () => {
      const k = 1.4, out = document.createElement('canvas'); out.width = LW * k; out.height = LH * k;
      const c = out.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, out.width, out.height);
      if (fundoImg?.complete && fundoImg.naturalWidth) {
        const s = Math.min(out.width / fundoImg.naturalWidth, out.height / fundoImg.naturalHeight);
        const w = fundoImg.naturalWidth * s, h = fundoImg.naturalHeight * s;
        c.globalAlpha = 0.5; c.drawImage(fundoImg, (out.width - w) / 2, (out.height - h) / 2, w, h); c.globalAlpha = 1;
      }
      pilha.forEach(it => desenharItem(c, it, k));
      const blob = await new Promise(r => out.toBlob(r, 'image/png'));
      sair({ blob, itens: pilha, escala: esc, ambientes: ambs });
    };
    contar();
    addEventListener('resize', tamanho);
    requestAnimationFrame(tamanho);
  });
}
