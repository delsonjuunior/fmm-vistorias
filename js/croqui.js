// Editor do croqui (v4): paredes, cômodos, portas (de giro e de correr), elementos com encaixe na parede, seleção simples e múltipla,
// medidas editáveis (comprimento da parede, largura e profundidade dos elementos) e escala pela cota (desenhe a cota e informe a medida real).
// Abas: Elementos (inserir e ajustar) e Ambientes (medidas L × C, partes extras para ambientes em L, área e pé-direito).
// Funciona com S Pen, dedo e mouse. Com a S Pen, toques da mão são ignorados; o botão da caneta (ou a ponta de borracha) apaga.

const LW = 1600, LH = 1240;   // tamanho lógico (proporção do Anexo B)
const GRADE = 20;
const MEIA_PAREDE = 3.5;      // metade da espessura do traço da parede
const UPM_PADRAO = 120;       // unidades por metro enquanto a escala não é ajustada

// Biblioteca de elementos: largura × profundidade em metros; "parede" = fica dentro da parede (janela); h = planta humanizada
const LIB = {
  bacia: { n: 'Bacia sanitária', s: 'Bacia', w: 0.38, d: 0.68, enc: true },
  lavatorio: { n: 'Lavatório', s: 'Lavatório', w: 0.5, d: 0.42, enc: true },
  chuveiro: { n: 'Chuveiro / box', s: 'Box', w: 0.9, d: 0.9, enc: true },
  ralo: { n: 'Ralo', s: 'Ralo', w: 0.15, d: 0.15, enc: false },
  pia: { n: 'Pia de cozinha', s: 'Pia', w: 1.2, d: 0.55, enc: true },
  tanque: { n: 'Tanque', s: 'Tanque', w: 0.6, d: 0.55, enc: true },
  quadro: { n: 'Quadro de luz', s: 'Q. de luz', w: 0.45, d: 0.12, enc: true },
  ar: { n: 'Ar-condicionado', s: 'Ar-cond.', w: 0.85, d: 0.22, enc: true },
  gas: { n: 'Ponto de gás', s: 'Gás', w: 0.25, d: 0.25, enc: true },
  registro: { n: 'Registro', s: 'Registro', w: 0.14, d: 0.14, enc: true },
  janela: { n: 'Janela', s: 'Janela', w: 1.2, d: 0.15, enc: true, parede: true },
  fogao: { n: 'Fogão', s: 'Fogão', w: 0.55, d: 0.6, enc: true, h: true },
  geladeira: { n: 'Geladeira', s: 'Geladeira', w: 0.7, d: 0.7, enc: true, h: true },
  tv: { n: 'TV / painel', s: 'TV', w: 1.0, d: 0.1, enc: true, h: true },
  cama: { n: 'Cama', s: 'Cama', w: 1.4, d: 1.9, enc: false, h: true },
  sofa: { n: 'Sofá', s: 'Sofá', w: 2.0, d: 0.9, enc: true, h: true },
  mesa: { n: 'Mesa', s: 'Mesa', w: 1.6, d: 0.9, enc: false, h: true },
  armario: { n: 'Guarda-roupa / armário', s: 'Armário', w: 1.8, d: 0.6, enc: true, h: true },
};

function simbolo(c, tipo, w, d) {
  const x0 = -w / 2, y0 = -d / 2;
  const R = (x, y, ww, hh) => c.strokeRect(x, y, ww, hh);
  const E = (cx, cy, rx, ry, fill) => { c.beginPath(); c.ellipse(cx, cy, Math.max(rx, 0.5), Math.max(ry, 0.5), 0, 0, 2 * Math.PI); fill ? c.fill() : c.stroke(); };
  const T = (s, size) => { c.font = `700 ${size}px Mont, Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, 0, 0); };
  switch (tipo) {
    case 'bacia': R(x0, y0, w, d * 0.26); E(0, y0 + d * 0.26 + d * 0.37, w * 0.46, d * 0.36); break;
    case 'lavatorio': R(x0, y0, w, d); E(0, d * 0.06, w * 0.34, d * 0.3); E(0, -d * 0.3, Math.min(w, d) * 0.04, Math.min(w, d) * 0.04, true); break;
    case 'chuveiro': R(x0, y0, w, d); c.beginPath(); c.moveTo(x0, y0); c.lineTo(-x0, -y0); c.moveTo(-x0, y0); c.lineTo(x0, -y0); c.stroke(); E(0, 0, Math.min(w, d) * 0.07, Math.min(w, d) * 0.07); break;
    case 'ralo': E(0, 0, w / 2, d / 2); c.beginPath(); c.moveTo(-w * 0.3, 0); c.lineTo(w * 0.3, 0); c.moveTo(0, -d * 0.3); c.lineTo(0, d * 0.3); c.stroke(); break;
    case 'pia': R(x0, y0, w, d); R(x0 + w * 0.08, y0 + d * 0.2, w * 0.4, d * 0.62); E(x0 + w * 0.28, y0 + d * 0.51, Math.min(w, d) * 0.04, Math.min(w, d) * 0.04, true); break;
    case 'tanque': R(x0, y0, w, d); R(x0 + w * 0.12, y0 + d * 0.16, w * 0.76, d * 0.7); break;
    case 'fogao': R(x0, y0, w, d); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => E(a * w * 0.22, b * d * 0.2, Math.min(w, d) * 0.13, Math.min(w, d) * 0.13)); break;
    case 'geladeira': R(x0, y0, w, d); c.beginPath(); c.moveTo(x0, y0 + d * 0.16); c.lineTo(-x0, y0 + d * 0.16); c.stroke(); T('GEL', Math.min(w, d) * 0.3); break;
    case 'quadro': c.fillRect(x0, y0, w, d); break;
    case 'ar': R(x0, y0, w, d); T('AC', d * 0.62); break;
    case 'gas': E(0, 0, w / 2, d / 2); T('G', d * 0.6); break;
    case 'registro': E(0, 0, w / 2, d / 2, true); break;
    case 'janela': {
      c.save(); c.strokeStyle = '#fff'; c.lineWidth = d * 0.9; c.beginPath(); c.moveTo(x0, 0); c.lineTo(-x0, 0); c.stroke(); c.restore();
      R(x0, y0, w, d); c.beginPath(); c.moveTo(x0, 0); c.lineTo(-x0, 0); c.stroke(); break;
    }
    case 'tv': R(x0, y0, w, d); c.fillRect(x0, y0, w, d * 0.35); break;
    case 'cama': R(x0, y0, w, d); R(x0 + w * 0.07, y0 + d * 0.04, w * 0.38, d * 0.16); R(x0 + w * 0.55, y0 + d * 0.04, w * 0.38, d * 0.16); c.beginPath(); c.moveTo(x0, y0 + d * 0.36); c.lineTo(-x0, y0 + d * 0.36); c.stroke(); break;
    case 'sofa': R(x0, y0, w, d); R(x0, y0, w, d * 0.28); R(x0, y0, w * 0.1, d); R(x0 + w * 0.9, y0, w * 0.1, d); break;
    case 'mesa': R(x0, y0, w, d); R(x0 + w * 0.06, y0 + d * 0.1, w * 0.88, d * 0.8); break;
    case 'armario': R(x0, y0, w, d); c.beginPath(); c.moveTo(x0, y0); c.lineTo(-x0, -y0); c.moveTo(-x0, y0); c.lineTo(x0, -y0); c.stroke(); break;
  }
}

// reg(f): registra uma função que recebe a medida da trena enquanto a janela está aberta (reg(null) ao fechar)
function pedirTexto(titulo, valor = '', ph = '', modo = 'text', { nota = '', reg = null } = {}) {
  return new Promise(ok => {
    const d = document.createElement('div');
    d.className = 'modal'; d.style.zIndex = 70;
    d.innerHTML = `<div class="caixa"><h2>${titulo}</h2>${nota ? `<p class="mini">${nota}</p>` : ''}<input class="txt-in" placeholder="${ph}" inputmode="${modo}">
      <div class="mbot"><button class="btn sec" data-r="0">Cancelar</button><button class="btn prim" data-r="1">OK</button></div></div>`;
    document.body.appendChild(d);
    const inp = d.querySelector('input'); inp.value = valor; setTimeout(() => { inp.focus(); inp.select(); }, 50);
    if (reg) reg(v => { inp.value = fmt(v); });
    const fim = r => { if (reg) reg(null); d.remove(); ok(r ? inp.value.trim() : null); };
    d.querySelector('[data-r="0"]').onclick = () => fim(false);
    d.querySelector('[data-r="1"]').onclick = () => fim(true);
    inp.onkeydown = e => { if (e.key === 'Enter') fim(true); };
  });
}
const num = s => { const v = parseFloat(String(s ?? '').replace(',', '.')); return Number.isFinite(v) ? v : null; };
const fmt = (v, c = 2) => v.toFixed(c).replace('.', ',');
const escHtml = s => String(s ?? '').replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

const FERR = [['sel', '⤢ Selecionar'], ['multi', '☑ Múltipla'], ['linha', '▁ Parede'], ['ret', '▭ Cômodo'], ['porta', '◜ Porta'], ['portac', '⇄ Porta de correr'], ['livre', '✎ Livre'], ['texto', 'T Texto'], ['cota', '↔ Cota'], ['apagar', '⌫ Apagar']];
const DICAS = {
  sel: 'Toque para selecionar (não move). Arraste o elemento para mover. Arraste no vazio para circular vários itens. A bolinha azul gira; os quadradinhos ajustam o tamanho.',
  multi: 'Seleção múltipla: toque nos itens para juntar ou tirar do grupo, ou arraste no vazio para circular. Arraste um item do grupo para mover todos.',
  linha: 'Parede: arraste de um ponto a outro. As linhas encaixam na grade e em ângulos de 45°. Depois, selecione para digitar o comprimento.',
  ret: 'Cômodo: arraste na diagonal para desenhar o retângulo.',
  porta: 'Porta de giro: arraste ao longo da parede, do batente até o fim do vão.',
  portac: 'Porta de correr: arraste ao longo da parede, de uma ponta à outra do vão.',
  livre: 'Livre: desenhe à mão (detalhes).',
  texto: 'Texto: toque onde vai o nome do ambiente.',
  cota: 'Cota: arraste entre dois pontos e informe a medida real (digitada ou da trena Bluetooth). Isso ajusta a escala do croqui.',
  apagar: 'Apagar: toque sobre um traço, elemento ou texto. Com a S Pen, o botão da caneta também apaga.',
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
            <div id="dsel"></div>
            <p class="mini" id="desc"></p>
            <div id="egrade"></div>
            <label class="chk"><input type="checkbox" id="dhum"> Planta humanizada (cama, sofá, mesa, TV, fogão, geladeira…)</label>
            <label class="chk"><input type="checkbox" id="dmed"> Mostrar a medida de todas as paredes</label>
          </div>
          <div id="aba-amb" hidden></div>
          <p class="mini dica" id="ddica">${DICAS.linha}</p>
        </div>
      </div>`;
    document.body.appendChild(m);
    document.body.style.overflow = 'hidden';
    const $ = s => m.querySelector(s);
    const cv = $('#dcv'), g = cv.getContext('2d');
    let ferr = 'linha', atual = null, penVisto = false, ids = [], acao = null, kTela = 1, recebe = null, marq = null;
    let esc = escala ? { ...escala } : null;
    const pilha = JSON.parse(JSON.stringify(itens || []));
    const ambs = JSON.parse(JSON.stringify(ambientes || []));
    const hist = [JSON.stringify({ pilha, esc })], refazer = [];
    const upm = () => esc?.upm || UPM_PADRAO;
    const mostrarMed = () => !!(esc && esc.mostrar);
    const grava = () => { const s = JSON.stringify({ pilha, esc }); if (s !== hist[hist.length - 1]) { hist.push(s); refazer.length = 0; } contar(); };
    const fundoImg = fundo ? Object.assign(new Image(), { src: fundo }) : null;
    if (fundoImg) fundoImg.onload = () => desenhar();
    const unico = () => (ids.length === 1 ? pilha[ids[0]] : null);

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
    const dimEl = el => { const l = LIB[el.k]; return [(el.w ?? l.w) * upm(), (el.d ?? l.d) * upm()]; };
    const humanizado = k => !!LIB[k]?.h;

    // ---- elementos: geometria e encaixe na face da parede ----
    const rot = (el, lx, ly) => { const c = Math.cos(el.r), s = Math.sin(el.r); if (el.m) lx = -lx; return [el.x + lx * c - ly * s, el.y + lx * s + ly * c]; };
    const local = (el, x, y) => { const c = Math.cos(-el.r), s = Math.sin(-el.r), dx = x - el.x, dy = y - el.y; let lx = dx * c - dy * s; const ly = dx * s + dy * c; if (el.m) lx = -lx; return [lx, ly]; };
    const alcaGiro = el => { const [, d] = dimEl(el); return rot(el, 0, d / 2 + 38); };
    const alcaLarg = el => { const [w] = dimEl(el); return rot(el, w / 2, 0); };
    const alcaProf = el => { const [, d] = dimEl(el); return rot(el, 0, -d / 2); };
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
    function etiqueta(c, s, x, y, ang = 0, cor = '#2B5F8A', tam = 22) {
      c.save(); c.font = `600 ${tam}px Mont, Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
      const w = c.measureText(s).width + 10;
      c.translate(x, y); let a = ang; if (a > Math.PI / 2 || a < -Math.PI / 2) a += Math.PI; c.rotate(a);
      c.fillStyle = 'rgba(255,255,255,.92)'; c.fillRect(-w / 2, -24, w, tam); c.fillStyle = cor; c.fillText(s, 0, -24 + tam / 2); c.restore();
    }
    function medLinha(c, a, cor) {
      const [x1, y1, x2, y2] = a, L = Math.hypot(x2 - x1, y2 - y1); if (!esc || L < 8) return;
      const ang = Math.atan2(y2 - y1, x2 - x1);
      etiqueta(c, medida(L), (x1 + x2) / 2 - Math.sin(ang) * 6, (y1 + y2) / 2 + Math.cos(ang) * 6, ang, cor, 20);
    }
    function desenharItem(c, it, k, cor = '#3A2E29') {
      c.save(); c.scale(k, k); c.strokeStyle = cor; c.fillStyle = cor; c.lineCap = 'round'; c.lineJoin = 'round';
      if (it.t === 'linha') { c.lineWidth = 7; c.beginPath(); c.moveTo(it.a[0], it.a[1]); c.lineTo(it.a[2], it.a[3]); c.stroke(); if (mostrarMed()) medLinha(c, it.a, '#6b5a50'); }
      else if (it.t === 'ret') {
        c.lineWidth = 7; c.strokeRect(it.a[0], it.a[1], it.a[2], it.a[3]);
        if (mostrarMed()) { const [x, y, w, h] = it.a; medLinha(c, [x, y, x + w, y], '#6b5a50'); medLinha(c, [x + w, y, x + w, y + h], '#6b5a50'); }
      }
      else if (it.t === 'livre') { c.lineWidth = 3.5; c.beginPath(); c.moveTo(it.p[0], it.p[1]); for (let i = 2; i < it.p.length; i += 2) c.lineTo(it.p[i], it.p[i + 1]); c.stroke(); }
      else if (it.t === 'porta') {
        const [x1, y1, x2, y2] = it.a, L = Math.hypot(x2 - x1, y2 - y1), ang = Math.atan2(y2 - y1, x2 - x1), lado = it.m ? 1 : -1;
        c.lineWidth = 9; c.strokeStyle = '#fff'; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
        c.strokeStyle = cor;
        if (it.k === 'correr') {
          // duas folhas paralelas, uma de cada lado da linha da parede, com sobreposição no meio
          const nx = -Math.sin(ang) * 4.5 * lado * -1, ny = Math.cos(ang) * 4.5 * lado * -1, ux = Math.cos(ang), uy = Math.sin(ang);
          c.lineWidth = 3; c.beginPath();
          c.moveTo(x1 + nx, y1 + ny); c.lineTo(x1 + ux * L * 0.58 + nx, y1 + uy * L * 0.58 + ny);
          c.moveTo(x1 + ux * L * 0.42 - nx, y1 + uy * L * 0.42 - ny); c.lineTo(x2 - nx, y2 - ny); c.stroke();
          c.lineWidth = 1.6; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x1 + ux * 6, y1 + uy * 6); c.moveTo(x2, y2); c.lineTo(x2 - ux * 6, y2 - uy * 6); c.stroke();
        } else {
          c.lineWidth = 2.5; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x1 + Math.cos(ang + lado * Math.PI / 2) * L, y1 + Math.sin(ang + lado * Math.PI / 2) * L); c.stroke();
          c.setLineDash([8, 6]); c.beginPath(); lado < 0 ? c.arc(x1, y1, L, ang - Math.PI / 2, ang) : c.arc(x1, y1, L, ang, ang + Math.PI / 2); c.stroke(); c.setLineDash([]);
        }
      } else if (it.t === 'texto') { c.font = '600 34px Mont, Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(it.s, it.x, it.y); }
      else if (it.t === 'cota') {
        const [x1, y1, x2, y2] = it.a, ang = Math.atan2(y2 - y1, x2 - x1), nx = -Math.sin(ang) * 9, ny = Math.cos(ang) * 9;
        c.lineWidth = 1.8; c.strokeStyle = '#2B5F8A'; c.fillStyle = '#2B5F8A';
        c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.moveTo(x1 - nx, y1 - ny); c.lineTo(x1 + nx, y1 + ny); c.moveTo(x2 - nx, y2 - ny); c.lineTo(x2 + nx, y2 + ny); c.stroke();
        const s = medida(Math.hypot(x2 - x1, y2 - y1)) || 'sem escala';
        etiqueta(c, s, (x1 + x2) / 2, (y1 + y2) / 2, ang, '#2B5F8A', 22);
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
      if (it.t === 'linha' || it.t === 'cota') { xs = [it.a[0], it.a[2]]; ys = [it.a[1], it.a[3]]; }
      else if (it.t === 'porta') {
        const [x1, y1, x2, y2] = it.a; xs = [x1, x2]; ys = [y1, y2];
        if (it.k !== 'correr') { const L = Math.hypot(x2 - x1, y2 - y1), ang = Math.atan2(y2 - y1, x2 - x1), lado = it.m ? 1 : -1; xs.push(x1 + Math.cos(ang + lado * Math.PI / 2) * L); ys.push(y1 + Math.sin(ang + lado * Math.PI / 2) * L); }
      }
      else if (it.t === 'ret') { xs = [it.a[0], it.a[0] + it.a[2]]; ys = [it.a[1], it.a[1] + it.a[3]]; }
      else if (it.t === 'livre') { for (let i = 0; i < it.p.length; i += 2) { xs.push(it.p[i]); ys.push(it.p[i + 1]); } }
      else if (it.t === 'texto') { xs = [it.x - 60, it.x + 60]; ys = [it.y - 22, it.y + 22]; }
      const x0 = Math.min(...xs) - 8, x1 = Math.max(...xs) + 8, y0 = Math.min(...ys) - 8, y1 = Math.max(...ys) + 8;
      return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    }
    const bbox = it => { const p = caixaDe(it); const xs = p.map(q => q[0]), ys = p.map(q => q[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
    // pontas de ajuste do item selecionado
    function alcasDe(it) {
      if (it.t === 'linha' || it.t === 'cota' || it.t === 'porta') return [{ k: 'p', i: 0, p: [it.a[0], it.a[1]] }, { k: 'p', i: 1, p: [it.a[2], it.a[3]] }];
      if (it.t === 'ret') { const [x, y, w, h] = it.a; return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map((p, i) => ({ k: 'c', i, p })); }
      if (it.t === 'el') return [{ k: 'giro', p: alcaGiro(it) }, { k: 'larg', p: alcaLarg(it) }, { k: 'prof', p: alcaProf(it) }];
      return [];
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
        desenharItem(g, atual, k, '#B15C34');
        const L = atual.t === 'ret' ? null : atual.a && Math.hypot(atual.a[2] - atual.a[0], atual.a[3] - atual.a[1]);
        const s = atual.t === 'ret' ? (esc ? `${fmt(atual.a[2] / esc.upm)} × ${fmt(atual.a[3] / esc.upm)} m` : '') : atual.t !== 'livre' && atual.t !== 'cota' ? medida(L) : '';
        if (s) { g.save(); g.scale(k, k); g.font = '700 26px Mont, Arial, sans-serif'; const x = atual.a[2] ?? 0, y = (atual.a[3] ?? 0) - 26; const w = g.measureText(s).width + 14; g.fillStyle = 'rgba(29,26,25,.85)'; g.fillRect(x - w / 2, y - 18, w, 32); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y - 2); g.restore(); }
      }
      g.save(); g.scale(k, k);
      ids.forEach(i => {
        const it = pilha[i]; if (!it) return;
        const pts = caixaDe(it);
        g.strokeStyle = '#2B7BE4'; g.lineWidth = 2.2; g.setLineDash([8, 5]);
        g.beginPath(); pts.forEach(([x, y], j) => (j ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.stroke(); g.setLineDash([]);
      });
      const it = unico();
      if (it) {
        if (it.t === 'el' && it.ok && !LIB[it.k].parede) { const [w, d] = dimEl(it); const [a1, b1] = rot(it, -w / 2, -d / 2 - MEIA_PAREDE), [a2, b2] = rot(it, w / 2, -d / 2 - MEIA_PAREDE); g.strokeStyle = '#2F7D5B'; g.lineWidth = 6; g.beginPath(); g.moveTo(a1, b1); g.lineTo(a2, b2); g.stroke(); }
        if (it.t === 'el') { const [hx, hy] = alcaGiro(it), [cx, cy] = rot(it, 0, dimEl(it)[1] / 2); g.strokeStyle = '#2B7BE4'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx, cy); g.lineTo(hx, hy); g.stroke(); }
        if (it.t === 'linha') medLinha(g, it.a, '#2B7BE4');
        if (it.t === 'ret') { const [x, y, w, h] = it.a; medLinha(g, [x, y, x + w, y], '#2B7BE4'); medLinha(g, [x + w, y, x + w, y + h], '#2B7BE4'); }
        if (it.t === 'porta') medLinha(g, it.a, '#2B7BE4');
        alcasDe(it).forEach(h => {
          g.fillStyle = h.k === 'giro' ? '#2B7BE4' : '#fff'; g.strokeStyle = '#2B7BE4'; g.lineWidth = 2.4;
          if (h.k === 'giro' || h.k === 'p') { g.beginPath(); g.arc(h.p[0], h.p[1], 12, 0, 2 * Math.PI); g.fill(); g.stroke(); }
          else { g.beginPath(); g.rect(h.p[0] - 10, h.p[1] - 10, 20, 20); g.fill(); g.stroke(); }
        });
      }
      if (marq) { const [x0, y0, x1, y1] = marq; g.fillStyle = 'rgba(43,123,228,.10)'; g.strokeStyle = '#2B7BE4'; g.lineWidth = 2; g.setLineDash([8, 5]); g.fillRect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0)); g.strokeRect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0)); g.setLineDash([]); }
      g.restore();
    }
    const dSegPt = (x, y, x1, y1, x2, y2) => { const L2 = (x2 - x1) ** 2 + (y2 - y1) ** 2; const t = L2 ? Math.max(0, Math.min(1, ((x - x1) * (x2 - x1) + (y - y1) * (y2 - y1)) / L2)) : 0; return Math.hypot(x - (x1 + t * (x2 - x1)), y - (y1 + t * (y2 - y1))); };
    function perto(it, x, y) {
      const dSeg = (x1, y1, x2, y2) => dSegPt(x, y, x1, y1, x2, y2);
      if (it.t === 'porta') {
        const [x1, y1, x2, y2] = it.a, dl = dSeg(x1, y1, x2, y2);
        if (it.k === 'correr') return Math.max(0, dl - 12);
        const L = Math.hypot(x2 - x1, y2 - y1), ang = Math.atan2(y2 - y1, x2 - x1), lado = it.m ? 1 : -1;
        const dx = x - x1, dy = y - y1, r = Math.hypot(dx, dy);
        const da = ((Math.atan2(dy, dx) - ang + 3 * Math.PI) % (2 * Math.PI)) - Math.PI;
        const dentro = r <= L && (lado < 0 ? da <= 0 && da >= -Math.PI / 2 : da >= 0 && da <= Math.PI / 2);
        return dentro ? 0 : dl;   // toda a área de abertura da porta seleciona a porta
      }
      if (it.t === 'linha' || it.t === 'cota') return dSeg(...it.a);
      if (it.t === 'ret') { const [a, b, w, h] = it.a; return Math.min(dSeg(a, b, a + w, b), dSeg(a + w, b, a + w, b + h), dSeg(a, b + h, a + w, b + h), dSeg(a, b, a, b + h)); }
      if (it.t === 'livre') { let d = 1e9; for (let i = 2; i < it.p.length; i += 2) d = Math.min(d, dSeg(it.p[i - 2], it.p[i - 1], it.p[i], it.p[i + 1])); return d; }
      if (it.t === 'texto') return Math.hypot(x - it.x, y - it.y) - 30;
      if (it.t === 'el') { const [w, d] = dimEl(it), [lx, ly] = local(it, x, y); return Math.max(Math.abs(lx) - w / 2, Math.abs(ly) - d / 2, 0); }
      return 1e9;
    }
    function acerta(x, y) {
      const tol = Math.max(22, 16 / kTela);
      let mi = -1, md = tol;
      // elementos, portas e textos têm prioridade sobre as paredes; em empate, vale o desenhado por último
      pilha.forEach((it, i) => { const d = perto(it, x, y) - (it.t === 'el' || it.t === 'texto' || it.t === 'porta' ? tol * 0.6 : 0); if (d <= md) { md = d; mi = i; } });
      return mi;
    }

    // ---- painel de seleção ----
    const nomeItem = it => (it.t === 'el' ? LIB[it.k].n : it.t === 'porta' ? (it.k === 'correr' ? 'Porta de correr' : 'Porta de giro') : { linha: 'Parede', ret: 'Cômodo', livre: 'Traço livre', texto: `Texto "${it.s}"`, cota: 'Cota' }[it.t]);
    const comprimento = it => Math.hypot(it.a[2] - it.a[0], it.a[3] - it.a[1]);
    const dimInput = (id, rot, val, un = 'm') => `<label class="fld dim"><span>${rot}</span><input id="${id}" inputmode="decimal" value="${val}" placeholder="${un}"></label>`;
    function painelSel() {
      const box = $('#dsel');
      if (!ids.length) { box.innerHTML = ''; return; }
      if (ids.length > 1) {
        box.innerHTML = `<div class="an-rot">${ids.length} itens selecionados</div>
          <div class="sel-bar"><button data-s="dup">⧉ Duplicar</button><button data-s="del" class="perigo">✕ Excluir</button><button data-s="nada">Limpar seleção</button></div>
          <p class="mini">Arraste um dos itens para mover o grupo todo.</p>`;
        box.querySelectorAll('[data-s]').forEach(b => b.onclick = () => acaoPainel(b.dataset.s));
        return;
      }
      const it = unico(), el = it.t === 'el';
      const graus = el ? Math.round(((it.r * 180 / Math.PI) % 360 + 360) % 360) : null;
      let dims = '';
      if (el) { const l = LIB[it.k]; dims = `<div class="dim-grid">${dimInput('dw', 'Largura (cm)', Math.round((it.w ?? l.w) * 100), 'cm')}${dimInput('dd', 'Profundidade (cm)', Math.round((it.d ?? l.d) * 100), 'cm')}</div>`; }
      else if (it.t === 'linha' || it.t === 'porta') dims = esc ? `<div class="dim-grid">${dimInput('dl', it.t === 'porta' ? 'Largura do vão (m)' : 'Comprimento (m)', fmt(comprimento(it) / esc.upm))}</div>` : '<p class="mini">Para digitar medidas, ajuste a escala com uma ↔ Cota.</p>';
      else if (it.t === 'cota') dims = `<div class="dim-grid">${dimInput('dl', 'Medida real (m) — ajusta a escala', esc ? fmt(comprimento(it) / esc.upm) : '')}</div>`;
      else if (it.t === 'ret') dims = esc ? `<div class="dim-grid">${dimInput('dw', 'Largura (m)', fmt(it.a[2] / esc.upm))}${dimInput('dd', 'Comprimento (m)', fmt(it.a[3] / esc.upm))}</div>` : '<p class="mini">Para digitar medidas, ajuste a escala com uma ↔ Cota.</p>';
      box.innerHTML = `<div class="an-rot">Selecionado: ${escHtml(nomeItem(it))}${el ? `<span>${graus}°</span>` : ''}</div>
        ${dims}
        <div class="sel-bar">
          ${it.t === 'porta' ? `<button data-s="tipo">${it.k === 'correr' ? '◜ Virar porta de giro' : '⇄ Virar porta de correr'}</button>` : ''}
          ${el || it.t === 'porta' ? `<button data-s="esq">⟲ 90°</button><button data-s="dir">⟳ 90°</button><button data-s="esp">${it.t === 'porta' ? '⇅ Lado da abertura' : '⇋ Espelhar'}</button>` : ''}
          ${it.t === 'texto' ? '<button data-s="txt">✎ Renomear</button>' : ''}
          <button data-s="dup">⧉ Duplicar</button><button data-s="del" class="perigo">✕ Excluir</button>
        </div>
        ${el ? `<label class="chk"><input type="checkbox" id="denc" ${it.enc ? 'checked' : ''}> Encaixe na face da parede ${it.enc ? (it.ok ? '<b class="ok">✓ encaixado</b>' : '<small>(aproxime de uma parede)</small>') : ''}</label>` : ''}`;
      box.querySelectorAll('[data-s]').forEach(b => b.onclick = () => acaoPainel(b.dataset.s));
      const enc = $('#denc'); if (enc) enc.onchange = () => { it.enc = enc.checked; encaixar(it); grava(); painelSel(); desenhar(); };
      const mudou = (id, fn) => { const i = $(id); if (i) i.onchange = () => { const v = num(i.value); if (v && v > 0) { fn(v); grava(); painelSel(); desenhar(); } else painelSel(); }; };
      if (el) {
        mudou('#dw', v => { it.w = Math.min(Math.max(v / 100, 0.05), 20); encaixar(it); });
        mudou('#dd', v => { it.d = Math.min(Math.max(v / 100, 0.05), 20); encaixar(it); });
      } else if (it.t === 'cota') {
        mudou('#dl', v => { const L = comprimento(it); if (L > 0) { esc = { ...(esc || {}), upm: L / v }; pilha.forEach(x => { if (x.t === 'el') encaixar(x); }); } });
      } else if (it.t === 'linha' || it.t === 'porta') {
        mudou('#dl', v => { const L = comprimento(it) || 1, ux = L > 1 ? (it.a[2] - it.a[0]) / L : 1, uy = L > 1 ? (it.a[3] - it.a[1]) / L : 0; it.a[2] = Math.round((it.a[0] + ux * v * esc.upm) * 10) / 10; it.a[3] = Math.round((it.a[1] + uy * v * esc.upm) * 10) / 10; });
      } else if (it.t === 'ret') {
        mudou('#dw', v => { it.a[2] = Math.round(v * esc.upm * 10) / 10; });
        mudou('#dd', v => { it.a[3] = Math.round(v * esc.upm * 10) / 10; });
      }
    }
    async function acaoPainel(s) {
      if (s === 'nada') return selecionar([]);
      if (s === 'del') { ids.slice().sort((a, b) => b - a).forEach(i => pilha.splice(i, 1)); ids = []; }
      else if (s === 'dup') {
        const novos = [];
        ids.forEach(i => {
          const d = JSON.parse(JSON.stringify(pilha[i]));
          if (d.t === 'el' || d.t === 'texto') { d.x += 40; d.y += 40; } else if (d.p) d.p = d.p.map(v => v + 40); else d.a = d.a.map((v, j) => (d.t === 'ret' && j > 1 ? v : v + 40));
          if (d.t === 'el') encaixar(d);
          pilha.push(d); novos.push(pilha.length - 1);
        });
        ids = novos;
      } else {
        const it = unico(); if (!it) return;
        if (s === 'esp') it.m = !it.m;
        else if (s === 'tipo') it.k = it.k === 'correr' ? 'giro' : 'correr';
        else if (s === 'txt') { const t = await pedirTexto('Nome do ambiente', it.s); if (t) it.s = t; }
        else if (it.t === 'porta') { const [x1, y1, x2, y2] = it.a; it.a = [x2, y2, x1, y1]; if (s === 'esq') it.m = !it.m; }
        else { it.r += (s === 'dir' ? 1 : -1) * Math.PI / 2; it.enc = false; it.ok = false; }
      }
      grava(); painelSel(); desenhar();
    }
    function selecionar(lista) { ids = [...new Set(lista)].filter(i => i >= 0 && i < pilha.length); painelSel(); desenhar(); }
    function contar() {
      const n = {}; pilha.forEach(it => { if (it.t === 'el') n[it.k] = (n[it.k] || 0) + 1; });
      m.querySelectorAll('[data-cnt]').forEach(s => { s.textContent = n[s.dataset.cnt] ? `×${n[s.dataset.cnt]}` : ''; });
      $('#desc').innerHTML = esc ? `Escala ajustada: 1 m = ${Math.round(esc.upm)} unidades. <button class="btn link" id="desc2">Ajustar de novo</button>` : 'Escala ainda não ajustada: desenhe uma <b>↔ Cota</b> sobre uma medida conhecida e informe o valor (digitado ou da trena) para tudo sair no tamanho certo.';
      const b = $('#desc2'); if (b) b.onclick = () => usar('cota');
      $('#dmed').checked = mostrarMed(); $('#dmed').disabled = !esc;
    }
    // grade de elementos (os de planta humanizada só aparecem quando a opção está ligada ou já há algum no desenho)
    function grade() {
      const temHum = pilha.some(it => it.t === 'el' && humanizado(it.k));
      const ver = $('#dhum').checked || temHum;
      if (temHum) $('#dhum').checked = true;
      $('#egrade').innerHTML = `<div class="el-grade">${Object.entries(LIB).filter(([k, l]) => ver || !l.h).map(([k, l]) => `<button data-el="${k}" title="Inserir ${l.n}"><canvas width="88" height="60" data-ico="${k}"></canvas>${l.s}<span class="cnt" data-cnt="${k}"></span></button>`).join('')}</div>`;
      m.querySelectorAll('[data-ico]').forEach(cvs => {
        const c = cvs.getContext('2d'), l = LIB[cvs.dataset.ico], s = Math.min(70 / l.w, 44 / l.d, 160);
        c.translate(44, 30); c.strokeStyle = '#3A2E29'; c.fillStyle = '#3A2E29'; c.lineWidth = 2; simbolo(c, cvs.dataset.ico, l.w * s, l.d * s);
      });
      m.querySelectorAll('[data-el]').forEach(b => b.onclick = () => inserir(b.dataset.el));
      contar();
    }
    // procura um lugar livre perto do centro para o novo elemento não cair em cima de outro
    function inserir(k) {
      const l = LIB[k], ult = [...pilha].reverse().find(it => it.t === 'el' && it.k === k);
      const els = pilha.filter(it => it.t === 'el');
      const [w, d] = [l.w * upm(), l.d * upm()], r0 = Math.max(w, d) / 2 + 20;
      let x = LW / 2, y = LH / 2;
      const livre = (px, py) => els.every(o => { const [ow, od] = dimEl(o); return Math.hypot(o.x - px, o.y - py) > r0 + Math.max(ow, od) / 2; });
      outer: for (let anel = 0; anel < 12; anel++) {
        const passos = anel === 0 ? 1 : anel * 6;
        for (let p = 0; p < passos; p++) { const a = (2 * Math.PI * p) / passos, px = LW / 2 + Math.cos(a) * anel * 70, py = LH / 2 + Math.sin(a) * anel * 70; if (livre(px, py)) { x = px; y = py; break outer; } }
      }
      const el = { t: 'el', k, x, y, r: ult ? ult.r : 0, m: false, enc: l.enc };
      encaixar(el); pilha.push(el); grava(); usar('sel'); selecionar([pilha.length - 1]);
    }
    $('#dhum').onchange = grade;
    $('#dmed').onchange = () => { if (esc) { esc.mostrar = $('#dmed').checked; grava(); desenhar(); } };

    // ---- aba Ambientes (com partes extras para ambientes que não são retangulares) ----
    function abaAmb() {
      const box = $('#aba-amb');
      const area = a => { const l = num(a.med?.l), c = num(a.med?.c); let s = l && c ? l * c : 0; (a.med?.extra || []).forEach(p => { const pl = num(p.l), pc = num(p.c); if (pl && pc) s += pl * pc; }); return s; };
      const tot = () => ambs.reduce((s, a) => s + area(a), 0);
      const mem = num(areaMemorial);
      box.innerHTML = `<p class="mini">Medidas internas de cada ambiente (face a face das paredes). ${trena?.conectada?.() ? '<b>Trena conectada:</b> toque num campo e meça.' : 'Com a trena Bosch conectada, toque num campo e meça.'} Ambiente em L ou de outro formato: use <b>+ parte</b> e some retângulos.</p>
        <table class="amb-t"><tr><th>Ambiente</th><th>L (m)</th><th>C (m)</th><th>Área</th><th>P.D.</th></tr>
        ${ambs.map((a, i) => `<tr><td class="nm" title="${escHtml(a.nome)}">${escHtml(a.sigla || a.nome)}</td>
          ${['l', 'c'].map(k => `<td><input data-am="${i}" data-k="${k}" value="${escHtml(a.med?.[k] || '')}" inputmode="decimal"></td>`).join('')}
          <td data-ar="${i}"></td><td><input data-am="${i}" data-k="pd" value="${escHtml(a.med?.pd || '')}" inputmode="decimal"></td></tr>
          ${(a.med?.extra || []).map((p, j) => `<tr class="ext"><td class="nm">↳ parte ${j + 2}</td>${['l', 'c'].map(k => `<td><input data-ex="${i}.${j}" data-k="${k}" value="${escHtml(p[k] || '')}" inputmode="decimal"></td>`).join('')}<td data-ap="${i}.${j}"></td><td><button class="btn link" data-rex="${i}.${j}" title="Remover parte">✕</button></td></tr>`).join('')}
          <tr class="ext"><td colspan="5"><button class="btn link" data-aex="${i}">+ parte (ambiente em L ou irregular)</button></td></tr>`).join('')}</table>
        <div class="amb-tot" id="atot"></div>`;
      const atual = () => {
        ambs.forEach((a, i) => {
          const t = area(a); box.querySelector(`[data-ar="${i}"]`).textContent = t ? fmt(t) : '—';
          (a.med?.extra || []).forEach((p, j) => { const pl = num(p.l), pc = num(p.c); box.querySelector(`[data-ap="${i}.${j}"]`).textContent = pl && pc ? fmt(pl * pc) : '—'; });
        });
        const t = tot();
        box.querySelector('#atot').innerHTML = `Área total medida: <b>${t ? `${fmt(t)} m²` : '—'}</b>${mem && t ? `<br>Memorial: ${fmt(mem)} m² · diferença ${t >= mem ? '+' : '−'}${fmt(Math.abs(t - mem) / mem * 100, 1)}%<br><small>A área privativa do memorial inclui as paredes; por isso a soma das áreas internas costuma ser menor.</small>` : ''}`;
      };
      box.querySelectorAll('[data-am]').forEach(inp => inp.oninput = () => { const a = ambs[inp.dataset.am]; a.med = { ...a.med, [inp.dataset.k]: inp.value.trim() }; atual(); });
      box.querySelectorAll('[data-ex]').forEach(inp => inp.oninput = () => { const [i, j] = inp.dataset.ex.split('.').map(Number); ambs[i].med.extra[j][inp.dataset.k] = inp.value.trim(); atual(); });
      box.querySelectorAll('[data-aex]').forEach(b => b.onclick = () => { const a = ambs[b.dataset.aex]; a.med = { ...a.med, extra: [...(a.med?.extra || []), { l: '', c: '' }] }; abaAmb(); });
      box.querySelectorAll('[data-rex]').forEach(b => b.onclick = () => { const [i, j] = b.dataset.rex.split('.').map(Number); ambs[i].med.extra.splice(j, 1); abaAmb(); });
      atual();
    }
    const recebeAmb = v => {
      const el = document.activeElement;
      if ((el?.dataset?.am !== undefined || el?.dataset?.ex !== undefined) && m.contains(el)) { el.value = fmt(v); el.dispatchEvent(new Event('input')); const nx = [...m.querySelectorAll('[data-am],[data-ex]')]; const i = nx.indexOf(el); if (nx[i + 1]) nx[i + 1].focus(); }
    };
    recebe = recebeAmb;
    if (trena?.receberEm) trena.receberEm(v => recebe && recebe(v));
    m.querySelectorAll('[data-aba]').forEach(b => b.onclick = () => {
      m.querySelectorAll('[data-aba]').forEach(x => x.classList.toggle('on', x === b));
      $('#aba-el').hidden = b.dataset.aba !== 'el'; $('#aba-amb').hidden = b.dataset.aba !== 'amb';
      if (b.dataset.aba === 'amb') abaAmb();
    });

    // ---- toque ----
    function usar(f) {
      ferr = f; m.querySelectorAll('[data-f]').forEach(x => x.classList.toggle('on', x.dataset.f === f));
      $('#ddica').textContent = DICAS[f];
      if (f !== 'sel' && f !== 'multi') selecionar([]);
    }
    // botão da S Pen (ou ponta de borracha) = borracha
    const borracha = e => e.pointerType === 'pen' && ((e.buttons & 32) || (e.buttons & 2) || e.button === 5 || e.button === 2);
    function apagarEm(x, y) {
      const i = acerta(x, y);
      if (i >= 0) { pilha.splice(i, 1); ids = ids.filter(k => k !== i).map(k => (k > i ? k - 1 : k)); acao.apagou = true; painelSel(); desenhar(); }
    }
    cv.addEventListener('contextmenu', e => e.preventDefault());
    const pxTela = (dx, dy) => Math.hypot(dx, dy) * kTela;
    cv.addEventListener('pointerdown', async e => {
      if (e.pointerType === 'pen') penVisto = true;
      if (penVisto && e.pointerType === 'touch') return; // apoio da mão sobre a tela
      e.preventDefault();
      const [x, y] = ponto(e);
      if (borracha(e)) { cv.setPointerCapture(e.pointerId); atual = null; acao = { tipo: 'borracha' }; apagarEm(x, y); return; }
      const it = unico();
      // alças do item selecionado (giro, largura, profundidade, pontas, cantos)
      if (it) {
        const raio = Math.max(26, 20 / kTela);
        const h = alcasDe(it).find(a => Math.hypot(a.p[0] - x, a.p[1] - y) < raio);
        if (h) { cv.setPointerCapture(e.pointerId); acao = { tipo: 'alca', h, orig: JSON.parse(JSON.stringify(it)), moveu: true }; return; }
      }
      if (ferr === 'sel' || ferr === 'multi') {
        const tol = Math.max(22, 16 / kTela);
        // o item já selecionado tem prioridade (assim dá para mover um elemento novo mesmo sobreposto a outro)
        let i = ids.length === 1 && perto(pilha[ids[0]], x, y) <= tol ? ids[0] : acerta(x, y);
        if (i >= 0 && ids.length > 1 && ids.includes(acerta(x, y))) i = acerta(x, y);
        if (i < 0) { cv.setPointerCapture(e.pointerId); acao = { tipo: 'marq', x0: x, y0: y, base: ferr === 'multi' ? ids.slice() : [], moveu: false }; if (ferr === 'sel') selecionar([]); return; }
        if (ferr === 'multi') { selecionar(ids.includes(i) ? ids.filter(k => k !== i) : [...ids, i]); }
        else if (!ids.includes(i)) selecionar([i]);
        if (!ids.includes(i)) return;
        cv.setPointerCapture(e.pointerId);
        acao = { tipo: 'mover', x0: x, y0: y, moveu: false, toque: i, origs: ids.map(k => [k, JSON.parse(JSON.stringify(pilha[k]))]) };
        return;
      }
      if (ferr === 'texto') { const s = await pedirTexto('Nome do ambiente', '', 'ex.: DORM. 1'); if (s) { pilha.push({ t: 'texto', x: snap(x), y: snap(y), s }); grava(); desenhar(); } return; }
      if (ferr === 'apagar') { const i = acerta(x, y); if (i >= 0) { pilha.splice(i, 1); ids = []; grava(); painelSel(); desenhar(); } return; }
      cv.setPointerCapture(e.pointerId);
      acao = { tipo: 'novo', ini: ferr === 'livre' ? [x, y] : [snap(x), snap(y)] };
      atual = ferr === 'livre' ? { t: 'livre', p: [x, y] } : null;
    });
    cv.addEventListener('pointermove', e => {
      if (!acao || (penVisto && e.pointerType === 'touch')) return;
      const [x, y] = ponto(e);
      // o botão da caneta foi apertado no meio de um traço: vira borracha
      if (acao.tipo !== 'borracha' && borracha(e)) { atual = null; marq = null; acao = { tipo: 'borracha' }; }
      if (acao.tipo === 'borracha') { if (e.pointerType !== 'pen' || borracha(e)) apagarEm(x, y); return; }
      if (acao.tipo === 'alca') {
        const it = unico(), o = acao.orig, h = acao.h;
        if (h.k === 'giro') {
          let a = Math.atan2(y - it.y, x - it.x) - Math.PI / 2;
          const q = Math.round(a / (Math.PI / 2)) * (Math.PI / 2); if (Math.abs(a - q) < 0.14) a = q; // ímã a cada 90°
          it.r = a; it.enc = false; it.ok = false;
        } else if (h.k === 'larg') { const [lx] = local(it, x, y); it.w = Math.max(0.05, Math.round(Math.abs(lx) * 2 / upm() * 100) / 100); encaixar(it); }
        else if (h.k === 'prof') { const [, ly] = local(it, x, y); it.d = Math.max(0.05, Math.round(Math.abs(ly) * 2 / upm() * 100) / 100); encaixar(it); }
        else if (h.k === 'p') { it.a[h.i * 2] = snap(x); it.a[h.i * 2 + 1] = snap(y); }
        else if (h.k === 'c') {
          const [ax, ay, aw, ah] = o.a, cantos = [[ax, ay], [ax + aw, ay], [ax + aw, ay + ah], [ax, ay + ah]], fx = cantos[(h.i + 2) % 4][0], fy = cantos[(h.i + 2) % 4][1], nx = snap(x), ny = snap(y);
          it.a = [Math.min(fx, nx), Math.min(fy, ny), Math.abs(nx - fx), Math.abs(ny - fy)];
        }
        painelSel(); desenhar(); return;
      }
      if (acao.tipo === 'marq') {
        if (pxTela(x - acao.x0, y - acao.y0) > 6) acao.moveu = true;
        if (acao.moveu) { marq = [acao.x0, acao.y0, x, y]; desenhar(); }
        return;
      }
      if (acao.tipo === 'mover') {
        if (!acao.moveu) { if (pxTela(x - acao.x0, y - acao.y0) < 6) return; acao.moveu = true; }   // só toque: seleciona sem mover
        const dx = x - acao.x0, dy = y - acao.y0;
        acao.origs.forEach(([k, o]) => {
          const it = pilha[k];
          if (it.t === 'el') { it.x = o.x + dx; it.y = o.y + dy; if (acao.origs.length === 1) encaixar(it); }
          else if (it.t === 'texto') { it.x = snap(o.x + dx); it.y = snap(o.y + dy); }
          else if (it.t === 'livre') it.p = o.p.map((v, i) => v + (i % 2 ? dy : dx));
          else { const sx = snap(dx), sy = snap(dy); it.a = o.a.map((v, i) => (it.t === 'ret' && i > 1 ? v : v + (i % 2 ? sy : sx))); }
        });
        desenhar(); return;
      }
      const ini = acao.ini;
      if (ferr === 'livre') atual.p.push(Math.round(x), Math.round(y));
      else if (ferr === 'ret') atual = { t: 'ret', a: [Math.min(ini[0], snap(x)), Math.min(ini[1], snap(y)), Math.abs(snap(x) - ini[0]), Math.abs(snap(y) - ini[1])] };
      else if (ferr === 'portac') atual = { t: 'porta', k: 'correr', a: snapLinha(ini[0], ini[1], x, y) };
      else if (ferr === 'porta') atual = { t: 'porta', k: 'giro', a: snapLinha(ini[0], ini[1], x, y) };
      else atual = { t: ferr, a: snapLinha(ini[0], ini[1], x, y) };
      desenhar();
    });
    const soltar = async () => {
      if (!acao) return;
      const a = acao; acao = null;
      if (a.tipo === 'borracha') { if (a.apagou) grava(); painelSel(); desenhar(); return; }
      if (a.tipo === 'marq') {
        if (a.moveu && marq) {
          const [x0, y0, x1, y1] = marq, rx0 = Math.min(x0, x1), ry0 = Math.min(y0, y1), rx1 = Math.max(x0, x1), ry1 = Math.max(y0, y1);
          const dentro = pilha.map((it, i) => [it, i]).filter(([it]) => { const [bx0, by0, bx1, by1] = bbox(it); return bx0 >= rx0 && bx1 <= rx1 && by0 >= ry0 && by1 <= ry1; }).map(([, i]) => i);
          marq = null; selecionar([...a.base, ...dentro]);
        } else { marq = null; desenhar(); }
        return;
      }
      if (a.tipo === 'mover') {
        if (a.moveu) grava();
        else if (ferr === 'sel' && ids.length > 1) selecionar([a.toque]);   // toque num item do grupo (sem arrastar) = só ele
        painelSel(); desenhar(); return;
      }
      if (a.tipo === 'alca') { grava(); painelSel(); desenhar(); return; }
      const n = atual; atual = null;
      if (n?.t === 'cota') {
        const L = comprimento(n); desenhar();
        if (L < 20) return;
        const cur = esc ? L / esc.upm : null;
        const r = await pedirTexto('Quanto mede esse trecho na realidade? (em metros)', cur ? fmt(cur) : '', 'ex.: 3,85', 'decimal', {
          nota: esc ? 'Se a medida for diferente da mostrada, a escala do croqui é ajustada.' : 'Esta medida ajusta a escala do croqui: tudo passa a sair no tamanho real.' + (trena?.conectada?.() ? ' Trena conectada: faça a medida agora.' : ''),
          reg: f => { recebe = f || recebeAmb; },
        });
        if (r === null) { desenhar(); return; }
        const v = num(r);
        if (v && v > 0 && (!cur || Math.abs(v - cur) / cur > 0.004)) { esc = { ...(esc || {}), upm: L / v }; pilha.forEach(it => { if (it.t === 'el') encaixar(it); }); }
        pilha.push(n); grava(); desenhar(); return;
      }
      if (n) {
        const ok = n.t === 'livre' ? n.p.length > 4 : n.t === 'ret' ? n.a[2] > 0 && n.a[3] > 0 : (n.a[0] !== n.a[2] || n.a[1] !== n.a[3]);
        if (ok) { pilha.push(n); grava(); if (n.t === 'porta') { usar('sel'); selecionar([pilha.length - 1]); } }
      }
      desenhar();
    };
    cv.addEventListener('pointerup', soltar);
    cv.addEventListener('pointercancel', soltar);

    m.querySelectorAll('[data-f]').forEach(b => b.onclick = () => usar(b.dataset.f));
    const volta = s => { const o = JSON.parse(s); pilha.length = 0; pilha.push(...o.pilha); esc = o.esc; ids = []; painelSel(); grade(); desenhar(); };
    $('#du').onclick = () => { if (hist.length < 2) return; refazer.push(hist.pop()); volta(hist[hist.length - 1]); };
    $('#dr').onclick = () => { if (!refazer.length) return; const s = refazer.pop(); hist.push(s); volta(s); };
    $('#dlimpa').onclick = () => {
      if (!pilha.length) return;
      const d = document.createElement('div'); d.className = 'modal'; d.style.zIndex = 70;
      d.innerHTML = '<div class="caixa"><h2>Apagar todo o desenho?</h2><p>As paredes, os elementos, os textos e as cotas saem. A planta de fundo fica.</p><div class="mbot"><button class="btn sec" data-r="0">Cancelar</button><button class="btn prim" data-r="1">Apagar</button></div></div>';
      document.body.appendChild(d);
      d.querySelector('[data-r="0"]').onclick = () => d.remove();
      d.querySelector('[data-r="1"]').onclick = () => { d.remove(); pilha.length = 0; ids = []; grava(); painelSel(); desenhar(); };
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
    grade();
    addEventListener('resize', tamanho);
    requestAnimationFrame(tamanho);
  });
}
