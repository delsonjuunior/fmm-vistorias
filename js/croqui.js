// Editor do croqui (v4): paredes, cômodos, portas (de giro e de correr), elementos com encaixe na parede, seleção simples e múltipla,
// medidas editáveis (comprimento da parede, largura e profundidade dos elementos) e escala pela cota (desenhe a cota e informe a medida real).
// Abas: Elementos (inserir e ajustar) e Ambientes (medidas L × C, partes extras para ambientes em L, área e pé-direito).
// Funciona com S Pen, dedo e mouse. Com a S Pen, toques da mão são ignorados; o botão da caneta (ou a ponta de borracha) apaga.

const LW0 = 1600, LH0 = 1240;   // papel inicial (proporção do Anexo B); pode ser ampliado
const GRADE = 20;
const MEIA_PAREDE = 3.5;      // metade da espessura do traço da parede
const UPM_PADRAO = 120;       // unidades por metro enquanto a escala não é ajustada

// Biblioteca de elementos: largura × profundidade em metros; "parede" = fica dentro da parede (janela); h = planta humanizada.
// ed = como o tamanho pode ser editado: 'wd' (largura e profundidade, padrão), 'w' (só a largura) ou 'prop' (só o tamanho, sempre proporcional)
const LIB = {
  bacia: { n: 'Bacia sanitária', s: 'Bacia', w: 0.38, d: 0.68, enc: true, ed: 'prop' },
  lavatorio: { n: 'Lavatório', s: 'Lavatório', w: 0.5, d: 0.42, enc: true },
  chuveiro: { n: 'Chuveiro / box', s: 'Box', w: 0.9, d: 0.9, enc: true },
  ralo: { n: 'Ralo', s: 'Ralo', w: 0.15, d: 0.15, enc: false, ed: 'prop' },
  pia: { n: 'Pia de cozinha', s: 'Pia', w: 1.2, d: 0.55, enc: true },
  tanque: { n: 'Tanque', s: 'Tanque', w: 0.6, d: 0.55, enc: true },
  quadro: { n: 'Quadro de luz', s: 'Q. de luz', w: 0.45, d: 0.12, enc: true, ed: 'w' },
  ar: { n: 'Ar-condicionado', s: 'Ar-cond.', w: 0.85, d: 0.22, enc: true, ed: 'prop' },
  gas: { n: 'Ponto de gás', s: 'Gás', w: 0.25, d: 0.25, enc: true, ed: 'prop' },
  registro: { n: 'Registro', s: 'Registro', w: 0.14, d: 0.14, enc: true, ed: 'prop' },
  janela: { n: 'Janela', s: 'Janela', w: 1.2, d: 0.15, enc: true, parede: true, ed: 'w' },
  fogao: { n: 'Fogão', s: 'Fogão', w: 0.55, d: 0.6, enc: true, h: true, ed: 'prop' },
  geladeira: { n: 'Geladeira', s: 'Geladeira', w: 0.7, d: 0.7, enc: true, h: true, ed: 'prop' },
  tv: { n: 'TV / painel', s: 'TV', w: 1.0, d: 0.1, enc: true, h: true, ed: 'w' },
  cama: { n: 'Cama', s: 'Cama', w: 1.4, d: 1.9, enc: false, h: true },
  sofa: { n: 'Sofá', s: 'Sofá', w: 2.0, d: 0.9, enc: true, h: true },
  mesa: { n: 'Mesa', s: 'Mesa', w: 1.6, d: 0.9, enc: false, h: true },
  armario: { n: 'Guarda-roupa / armário', s: 'Armário', w: 1.8, d: 0.6, enc: true, h: true },
};

function simbolo(c, tipo, w, d, u) {
  const x0 = -w / 2, y0 = -d / 2;
  const R = (x, y, ww, hh) => c.strokeRect(x, y, ww, hh);
  const E = (cx, cy, rx, ry, fill) => { c.beginPath(); c.ellipse(cx, cy, Math.max(rx, 0.5), Math.max(ry, 0.5), 0, 0, 2 * Math.PI); fill ? c.fill() : c.stroke(); };
  const T = (s, size) => { c.font = `700 ${size}px Mont, Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, 0, 0); };
  switch (tipo) {
    case 'bacia': R(x0, y0, w, d * 0.26); E(0, y0 + d * 0.26 + d * 0.37, w * 0.46, d * 0.36); break;
    case 'lavatorio': { R(x0, y0, w, d); const rx = Math.min(0.17 * u, w * 0.4), ry = Math.min(0.13 * u, d * 0.38); E(0, 0, rx, ry); E(0, -(d / 2 + ry) / 2, Math.min(w, d) * 0.04, Math.min(w, d) * 0.04, true); break; }
    case 'chuveiro': R(x0, y0, w, d); c.beginPath(); c.moveTo(x0, y0); c.lineTo(-x0, -y0); c.moveTo(-x0, y0); c.lineTo(x0, -y0); c.stroke(); E(0, 0, Math.min(w, d) * 0.07, Math.min(w, d) * 0.07); break;
    case 'ralo': E(0, 0, w / 2, d / 2); c.beginPath(); c.moveTo(-w * 0.3, 0); c.lineTo(w * 0.3, 0); c.moveTo(0, -d * 0.3); c.lineTo(0, d * 0.3); c.stroke(); break;
    case 'pia': { R(x0, y0, w, d); const cw = Math.min(0.5 * u, w * 0.8), cd = Math.min(0.36 * u, d * 0.72); R(-cw / 2, -cd / 2, cw, cd); E(0, -(d / 2 + cd / 2) / 2, Math.min(w, d) * 0.03, Math.min(w, d) * 0.03, true); break; }
    case 'tanque': { R(x0, y0, w, d); const cw = Math.min(0.44 * u, w * 0.8), cd = Math.min(0.36 * u, d * 0.76); R(-cw / 2, -cd / 2, cw, cd); break; }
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
// janela com botões de escolha: devolve a chave da opção ou null (cancelar)
function pedirOpcao(titulo, nota, opcoes) {
  return new Promise(ok => {
    const d = document.createElement('div');
    d.className = 'modal'; d.style.zIndex = 70;
    d.innerHTML = `<div class="caixa"><h2>${titulo}</h2><p class="mini">${nota}</p>
      <div class="opcoes">${opcoes.map(([k, t, sub]) => `<button class="btn ${k === opcoes[0][0] ? 'prim' : 'sec'}" data-o="${k}">${t}${sub ? `<small>${sub}</small>` : ''}</button>`).join('')}</div>
      <div class="mbot"><button class="btn link" data-o="">Cancelar</button></div></div>`;
    document.body.appendChild(d);
    d.querySelectorAll('[data-o]').forEach(b => b.onclick = () => { d.remove(); ok(b.dataset.o || null); });
  });
}
const num = s => { const v = parseFloat(String(s ?? '').replace(',', '.')); return Number.isFinite(v) ? v : null; };
const fmt = (v, c = 2) => v.toFixed(c).replace('.', ',');
const escHtml = s => String(s ?? '').replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

const FERR = [['sel', '⤢ Selecionar'], ['multi', '☑ Múltipla'], ['mao', '✋ Mover tela'], ['linha', '▁ Parede'], ['ret', '▭ Cômodo'], ['livre', '✎ Livre'], ['texto', 'T Texto'], ['cota', '↔ Cota'], ['apagar', '⌫ Apagar']];
const DICAS = {
  mao: 'Mover tela: arraste para deslocar o desenho quando estiver ampliado. Com dois dedos também dá para aproximar (pinça) e deslocar.',
  sel: 'Toque para selecionar (não move). Arraste o elemento para mover. Arraste no vazio para circular vários itens. A bolinha azul gira; os quadradinhos ajustam o tamanho.',
  multi: 'Seleção múltipla: toque nos itens para juntar ou tirar do grupo, ou arraste no vazio para circular. Arraste um item do grupo para mover todos.',
  linha: 'Parede: arraste de um ponto a outro. As linhas encaixam na grade e em ângulos de 45°. Depois, selecione para digitar o comprimento.',
  ret: 'Cômodo: arraste na diagonal para desenhar o retângulo.',
  porta: 'Porta de giro: arraste ao longo da parede, do batente até o fim do vão.',
  portac: 'Porta de correr: arraste ao longo da parede, de uma ponta à outra do vão.',
  livre: 'Livre: desenhe à mão (detalhes).',
  texto: 'Texto: toque onde vai o nome do ambiente.',
  cota: 'Cota: arraste entre dois pontos e informe a medida real (digitada ou da trena Bluetooth). A primeira cota define a escala do croqui; as seguintes podem corrigir a parede em que estão.',
  apagar: 'Apagar: toque ou passe sobre um traço. Paredes e linhas apagam só um trecho (meio quadrado por vez); elementos, portas e textos saem inteiros. Com a S Pen, o botão da caneta também apaga.',
};

export function editarCroqui({ itens = [], fundo = null, escala = null, ambientes = [], areaMemorial = '', trena = null, papel = null } = {}) {
  return new Promise(resolver => {
    const m = document.createElement('div');
    m.className = 'tela-cheia desenho';
    m.innerHTML = `
      <div class="tc-topo"><b>Croqui</b><div class="tc-bt">
        <button class="btn sec ico" id="du" title="Desfazer">↶</button><button class="btn sec ico" id="dr" title="Refazer">↷</button>
        <button class="btn sec" id="dx">Cancelar</button><button class="btn prim" id="dok">Salvar</button></div></div>
      <div class="ferr" role="toolbar">${FERR.map(([k, t]) => `<button data-f="${k}" class="${k === 'linha' ? 'on' : ''}">${t}</button>`).join('')}<button id="dlimpa">Limpar</button></div>
      <div class="an-corpo">
        <div class="an-tw"><div class="pap an-tela"><canvas id="dcv"></canvas></div>
          <div class="zoom-flut"><button id="zmenos" title="Afastar">－</button><span id="zpct">100%</span><button id="zmais" title="Aproximar">＋</button><button id="zfit" title="Ver o papel inteiro">⤢</button></div>
          <div class="pen-diag" id="dpen" hidden></div></div>
        <div class="an-lado">
          <div class="an-abas"><button data-aba="el" class="on">Elementos</button><button data-aba="amb">Ambientes</button></div>
          <div id="aba-el">
            <div id="dsel"></div>
            <p class="mini" id="desc"></p>
            <div id="egrade"></div>
            <div class="an-rot">Portas</div>
            <div class="el-grade">
              <button data-f="porta" title="Porta de giro"><canvas width="88" height="60" data-pico="giro"></canvas>Porta de giro</button>
              <button data-f="portac" title="Porta de correr"><canvas width="88" height="60" data-pico="correr"></canvas>Porta de correr</button>
            </div>
            <label class="chk"><input type="checkbox" id="dhum"> Planta humanizada (cama, sofá, mesa, TV, fogão, geladeira…)</label>
            <label class="chk"><input type="checkbox" id="dmed"> Mostrar a medida de todas as paredes</label>
            <div class="an-rot">Papel quadriculado <span id="ptam"></span></div>
            <p class="mini">Precisa de mais espaço? Amplie o papel (10 quadrados por vez) para continuar o desenho.</p>
            <div class="sel-bar papel-bar"><button data-amp="e">← Esquerda</button><button data-amp="t">↑ Cima</button><button data-amp="b">↓ Baixo</button><button data-amp="d">→ Direita</button></div>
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
    let LW = papel?.w || LW0, LH = papel?.h || LH0;   // papel quadriculado (pode ser ampliado)
    const LW_ini = LW, LH_ini = LH;
    let desl = [0, 0];                                 // quanto o desenho andou por ampliar para a esquerda/cima
    let fr = papel?.fr ? [...papel.fr] : null;         // onde fica a planta de fundo (fixa no papel original)
    let zoom = 1, penHover = false;
    const toques = new Map(); let gest = null;
    let esc = escala ? { ...escala } : null;
    const pilha = JSON.parse(JSON.stringify(itens || []));
    const ambs = JSON.parse(JSON.stringify(ambientes || []));
    const foto = () => JSON.stringify({ pilha, esc, papel: [LW, LH, ...desl, fr] });
    const hist = [foto()], refazer = [];
    const upm = () => esc?.upm || UPM_PADRAO;
    const mostrarMed = () => !!(esc && esc.mostrar);
    const grava = () => { const s = foto(); if (s !== hist[hist.length - 1]) { hist.push(s); refazer.length = 0; } contar(); };
    const fundoImg = fundo ? Object.assign(new Image(), { src: fundo }) : null;
    if (fundoImg) fundoImg.onload = () => desenhar();
    const unico = () => (ids.length === 1 ? pilha[ids[0]] : null);
    const fundoRect = () => fr || [0, 0, LW, LH];

    // tamanho na tela = ajuste ao espaço disponível × zoom; o desenho interno tem um teto de pixels
    function tamanho() {
      const t = $('.an-tela'); const wMax = t.clientWidth - 12, hMax = t.clientHeight - 12;
      if (wMax <= 0) return;
      const fit = Math.min(wMax / LW, hMax / LH);
      kTela = fit * zoom;
      const dpr = window.devicePixelRatio || 1, ps = Math.min(dpr * kTela, 4096 / Math.max(LW, LH));
      cv.style.width = `${Math.floor(LW * kTela)}px`; cv.style.height = `${Math.floor(LH * kTela)}px`;
      cv.width = Math.floor(LW * ps); cv.height = Math.floor(LH * ps);
      $('#zpct').textContent = `${Math.round(zoom * 100)}%`;
      const q = $('#ptam'); if (q) q.textContent = `${Math.round(LW / (GRADE * 2))} × ${Math.round(LH / (GRADE * 2))} quadrados`;
      desenhar();
    }
    const ponto = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * LW / r.width, (e.clientY - r.top) * LH / r.height]; };
    // aproxima/afasta mantendo o ponto (cx, cy da tela) no mesmo lugar
    function zoomar(z, cx, cy) {
      const t = $('.an-tela'), r = t.getBoundingClientRect();
      if (cx == null) { cx = r.left + r.width / 2; cy = r.top + r.height / 2; }
      const [lx, ly] = ponto({ clientX: cx, clientY: cy });
      zoom = Math.max(1, Math.min(6, z)); tamanho();
      const r2 = cv.getBoundingClientRect();
      t.scrollLeft += r2.left + lx * kTela - cx; t.scrollTop += r2.top + ly * kTela - cy;
    }
    // amplia o papel (10 quadrados) para um dos lados; para a esquerda/cima o desenho é deslocado junto
    function ampliar(lado) {
      const P = GRADE * 2 * 10;
      if (Math.max(LW, LH) + P > 6400) { alert('O papel já está no tamanho máximo.'); return; }
      if (!fr) fr = [0, 0, LW, LH];
      if (lado === 'd') LW += P; else if (lado === 'b') LH += P;
      else {
        const dx = lado === 'e' ? P : 0, dy = lado === 't' ? P : 0;
        if (dx) LW += P; if (dy) LH += P;
        desl = [desl[0] + dx, desl[1] + dy]; fr = [fr[0] + dx, fr[1] + dy, fr[2], fr[3]];
        pilha.forEach(it => {
          if (it.t === 'el' || it.t === 'texto') { it.x += dx; it.y += dy; }
          else if (it.t === 'livre') it.p = it.p.map((v, i) => v + (i % 2 ? dy : dx));
          else it.a = it.a.map((v, i) => (it.t === 'ret' && i > 1 ? v : v + (i % 2 ? dy : dx)));
        });
      }
      grava(); tamanho();
      const t = $('.an-tela'); if (lado === 'd') t.scrollLeft = t.scrollWidth; if (lado === 'b') t.scrollTop = t.scrollHeight;
    }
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
    const metadeTexto = it => [Math.max(36, String(it.s || '').length * 10.5), 22];
    const rotT = (it, a, b) => { const c = Math.cos(it.r || 0), s = Math.sin(it.r || 0); return [it.x + a * c - b * s, it.y + a * s + b * c]; };
    const alcaTexto = it => rotT(it, 0, -(metadeTexto(it)[1] + 34));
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
      } else if (it.t === 'texto') { c.translate(it.x, it.y); c.rotate(it.r || 0); c.font = '600 34px Mont, Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(it.s, 0, 0); }
      else if (it.t === 'cota') {
        const [x1, y1, x2, y2] = it.a, ang = Math.atan2(y2 - y1, x2 - x1), nx = -Math.sin(ang) * 9, ny = Math.cos(ang) * 9;
        c.lineWidth = 1.8; c.strokeStyle = '#2B5F8A'; c.fillStyle = '#2B5F8A';
        c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.moveTo(x1 - nx, y1 - ny); c.lineTo(x1 + nx, y1 + ny); c.moveTo(x2 - nx, y2 - ny); c.lineTo(x2 + nx, y2 + ny); c.stroke();
        const s = it.v ? `${fmt(it.v)} m` : (medida(Math.hypot(x2 - x1, y2 - y1)) || 'sem escala');
        etiqueta(c, s, (x1 + x2) / 2, (y1 + y2) / 2, ang, '#2B5F8A', 22);
      } else if (it.t === 'el') {
        const [w, d] = dimEl(it);
        c.translate(it.x, it.y); c.rotate(it.r); if (it.m) c.scale(-1, 1);
        c.lineWidth = 2.4; c.fillStyle = cor; simbolo(c, it.k, w, d, upm());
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
      else if (it.t === 'texto') { const [hw, hh] = metadeTexto(it); const q = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].map(([a, b]) => rotT(it, a, b)); xs = q.map(p => p[0]); ys = q.map(p => p[1]); }
      const x0 = Math.min(...xs) - 8, x1 = Math.max(...xs) + 8, y0 = Math.min(...ys) - 8, y1 = Math.max(...ys) + 8;
      return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    }
    const bbox = it => { const p = caixaDe(it); const xs = p.map(q => q[0]), ys = p.map(q => q[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
    // pontas de ajuste do item selecionado
    function alcasDe(it) {
      if (it.t === 'linha' || it.t === 'cota' || it.t === 'porta') return [{ k: 'p', i: 0, p: [it.a[0], it.a[1]] }, { k: 'p', i: 1, p: [it.a[2], it.a[3]] }];
      if (it.t === 'ret') { const [x, y, w, h] = it.a; return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map((p, i) => ({ k: 'c', i, p })); }
      if (it.t === 'el') return [{ k: 'giro', p: alcaGiro(it) }, { k: 'larg', p: alcaLarg(it) }, ...((LIB[it.k].ed || 'wd') === 'wd' ? [{ k: 'prof', p: alcaProf(it) }] : [])];
      if (it.t === 'texto') return [{ k: 'giro', p: alcaTexto(it) }];
      return [];
    }
    function desenhar() {
      const k = cv.width / LW;
      g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
      if (fundoImg?.complete && fundoImg.naturalWidth) {
        const [rx, ry, rw, rh] = fundoRect(), s = Math.min(rw * k / fundoImg.naturalWidth, rh * k / fundoImg.naturalHeight);
        const w = fundoImg.naturalWidth * s, h = fundoImg.naturalHeight * s;
        g.globalAlpha = 0.45; g.drawImage(fundoImg, rx * k + (rw * k - w) / 2, ry * k + (rh * k - h) / 2, w, h); g.globalAlpha = 1;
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
        if (it.t === 'texto') { const [hx, hy] = alcaTexto(it), [cx, cy] = rotT(it, 0, -metadeTexto(it)[1]); g.strokeStyle = '#2B7BE4'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx, cy); g.lineTo(hx, hy); g.stroke(); }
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
      if (it.t === 'texto') { const [hw, hh] = metadeTexto(it), c = Math.cos(-(it.r || 0)), s = Math.sin(-(it.r || 0)), dx = x - it.x, dy = y - it.y, lx = dx * c - dy * s, ly = dx * s + dy * c; return Math.max(Math.abs(lx) - hw, Math.abs(ly) - hh, 0); }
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
      const it = unico(), el = it.t === 'el', ed = el ? (LIB[it.k].ed || 'wd') : null;
      const graus = el || it.t === 'texto' ? Math.round((((it.r || 0) * 180 / Math.PI) % 360 + 360) % 360) : null;
      const sobra = it.t === 'cota' && esc ? paredeSobCota(it) : null;
      let dims = '';
      if (el) {
        const l = LIB[it.k], cmW = Math.round((it.w ?? l.w) * 100), cmD = Math.round((it.d ?? l.d) * 100);
        dims = ed === 'prop' ? `<div class="dim-grid">${dimInput('dw', 'Tamanho (largura, cm)', cmW, 'cm')}</div><p class="mini">Este item só muda de tamanho de forma proporcional.</p>`
          : ed === 'w' ? `<div class="dim-grid">${dimInput('dw', 'Largura (cm)', cmW, 'cm')}</div>`
          : `<div class="dim-grid">${dimInput('dw', 'Largura (cm)', cmW, 'cm')}${dimInput('dd', 'Profundidade (cm)', cmD, 'cm')}</div>${['pia', 'lavatorio', 'tanque'].includes(it.k) ? '<p class="mini">A cuba mantém o tamanho e fica no centro; só a bancada cresce.</p>' : ''}`;
      }
      else if (it.t === 'linha' || it.t === 'porta') dims = esc ? `<div class="dim-grid">${dimInput('dl', it.t === 'porta' ? 'Largura do vão (m)' : 'Comprimento (m)', fmt(comprimento(it) / esc.upm))}</div>${it.t === 'linha' ? '<p class="mini">Ao mudar a medida, a ponta final anda e as paredes ligadas nela acompanham. Para ajustar pelo outro lado, use "Trocar ponta".</p>' : ''}` : '<p class="mini">Para digitar medidas, defina a escala com uma ↔ Cota.</p>';
      else if (it.t === 'cota') dims = `<div class="dim-grid">${dimInput('dl', esc ? 'Medida real informada (m)' : 'Medida real (m) — define a escala', esc ? fmt(it.v || comprimento(it) / esc.upm) : '')}</div>${esc ? '<p class="mini">Escolha abaixo o que esta medida deve ajustar.</p>' : ''}`;
      else if (it.t === 'ret') dims = esc ? `<div class="dim-grid">${dimInput('dw', 'Largura (m)', fmt(it.a[2] / esc.upm))}${dimInput('dd', 'Comprimento (m)', fmt(it.a[3] / esc.upm))}</div>` : '<p class="mini">Para digitar medidas, defina a escala com uma ↔ Cota.</p>';
      box.innerHTML = `<div class="an-rot">Selecionado: ${escHtml(nomeItem(it))}${graus != null ? `<span>${graus}°</span>` : ''}</div>
        ${dims}
        <div class="sel-bar">
          ${it.t === 'porta' ? `<button data-s="tipo">${it.k === 'correr' ? '◜ Virar porta de giro' : '⇄ Virar porta de correr'}</button>` : ''}
          ${it.t === 'linha' ? '<button data-s="troca">⇄ Trocar ponta</button>' : ''}
          ${it.t === 'cota' && esc ? `<button data-s="cesc">↔ Ajustar a escala por esta cota</button>${sobra ? '<button data-s="cpar">▁ Corrigir a parede sob a cota</button>' : ''}` : ''}
          ${el || it.t === 'porta' || it.t === 'texto' ? `<button data-s="esq">⟲ 90°</button><button data-s="dir">⟳ 90°</button>` : ''}
          ${el || it.t === 'porta' ? `<button data-s="esp">${it.t === 'porta' ? '⇅ Lado da abertura' : '⇋ Espelhar'}</button>` : ''}
          ${it.t === 'texto' ? '<button data-s="txt">✎ Renomear</button>' : ''}
          <button data-s="dup">⧉ Duplicar</button><button data-s="del" class="perigo">✕ Excluir</button>
        </div>
        ${el ? `<label class="chk"><input type="checkbox" id="denc" ${it.enc ? 'checked' : ''}> Encaixe na face da parede ${it.enc ? (it.ok ? '<b class="ok">✓ encaixado</b>' : '<small>(aproxime de uma parede)</small>') : ''}</label>` : ''}`;
      box.querySelectorAll('[data-s]').forEach(b => b.onclick = () => acaoPainel(b.dataset.s));
      const enc = $('#denc'); if (enc) enc.onchange = () => { it.enc = enc.checked; encaixar(it); grava(); painelSel(); desenhar(); };
      const mudou = (id, fn) => { const i = $(id); if (i) i.onchange = () => { const v = num(i.value); if (v && v > 0) { fn(v); grava(); painelSel(); desenhar(); } else painelSel(); }; };
      const lim = v => Math.min(Math.max(v / 100, 0.05), 20);
      if (el) {
        if (ed === 'prop') mudou('#dw', v => { const l = LIB[it.k], w = lim(v), f = w / (it.w ?? l.w); it.d = (it.d ?? l.d) * f; it.w = w; encaixar(it); });
        else {
          mudou('#dw', v => { it.w = lim(v); encaixar(it); });
          mudou('#dd', v => { it.d = lim(v); encaixar(it); });
        }
      } else if (it.t === 'cota') {
        mudou('#dl', v => {
          if (!esc) { const L = comprimento(it); if (L > 0) { esc = { upm: L / v }; pilha.forEach(x => { if (x.t === 'el') encaixar(x); }); } }
          else it.v = v;
        });
      } else if (it.t === 'linha') {
        mudou('#dl', v => ajustarParede(it, v * esc.upm));
      } else if (it.t === 'porta') {
        mudou('#dl', v => { const L = comprimento(it) || 1, ux = L > 1 ? (it.a[2] - it.a[0]) / L : 1, uy = L > 1 ? (it.a[3] - it.a[1]) / L : 0; it.a[2] = Math.round((it.a[0] + ux * v * esc.upm) * 10) / 10; it.a[3] = Math.round((it.a[1] + uy * v * esc.upm) * 10) / 10; });
      } else if (it.t === 'ret') {
        mudou('#dw', v => { it.a[2] = Math.round(v * esc.upm * 10) / 10; });
        mudou('#dd', v => { it.a[3] = Math.round(v * esc.upm * 10) / 10; });
      }
    }
    // paredes ligadas pela ponta (mesmo ponto) acompanham quando uma delas é esticada ou encurtada
    function acoplados(px, py, exceto) {
      const r = [];
      pilha.forEach(o => { if (o === exceto || o.t !== 'linha') return; [0, 1].forEach(i => { if (Math.hypot(o.a[i * 2] - px, o.a[i * 2 + 1] - py) < 2) r.push([o, i]); }); });
      return r;
    }
    function ajustarParede(it, Lnovo) {
      const [x1, y1, x2, y2] = it.a, L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = L > 1 ? (x2 - x1) / L : 1, uy = L > 1 ? (y2 - y1) / L : 0;
      const nx = Math.round((x1 + ux * Lnovo) * 10) / 10, ny = Math.round((y1 + uy * Lnovo) * 10) / 10;
      acoplados(x2, y2, it).forEach(([o, i]) => { o.a[i * 2] = nx; o.a[i * 2 + 1] = ny; });
      it.a[2] = nx; it.a[3] = ny;
    }
    // parede (ou lado de cômodo) paralela e encostada na cota: é ela que a medida informada pode corrigir
    function paredeSobCota(c) {
      const [x1, y1, x2, y2] = c.a, ang = Math.atan2(y2 - y1, x2 - x1);
      let best = null;
      const cand = (tipo, it, dist, eixo) => { if (dist < 80 && (!best || dist < best.dist)) best = { tipo, it, dist, eixo }; };
      pilha.forEach(o => {
        if (o.t === 'linha') {
          const [a, b, cc, d] = o.a; let da = Math.abs(((ang - Math.atan2(d - b, cc - a)) % Math.PI + Math.PI) % Math.PI); da = Math.min(da, Math.PI - da);
          if (da < 0.1) cand('linha', o, Math.max(dSegPt(x1, y1, a, b, cc, d), dSegPt(x2, y2, a, b, cc, d)));
        } else if (o.t === 'ret') {
          const [rx, ry, rw, rh] = o.a, hor = Math.abs(y2 - y1) < Math.abs(x2 - x1) * 0.1, ver = Math.abs(x2 - x1) < Math.abs(y2 - y1) * 0.1;
          const lados = hor ? [[rx, ry, rx + rw, ry], [rx, ry + rh, rx + rw, ry + rh]] : ver ? [[rx, ry, rx, ry + rh], [rx + rw, ry, rx + rw, ry + rh]] : [];
          lados.forEach(s => cand('ret', o, Math.max(dSegPt(x1, y1, ...s), dSegPt(x2, y2, ...s)), hor ? 'w' : 'h'));
        }
      });
      return best;
    }
    // a medida real da cota (v) corrige a parede sob ela, na proporção; a cota passa a ter exatamente esse comprimento
    function corrigirParede(c, alvo, v) {
      const cur = comprimento(c) / esc.upm, f = v / cur;
      if (alvo.tipo === 'linha') ajustarParede(alvo.it, comprimento(alvo.it) * f);
      else if (alvo.eixo === 'w') alvo.it.a[2] = Math.round(alvo.it.a[2] * f * 10) / 10; else alvo.it.a[3] = Math.round(alvo.it.a[3] * f * 10) / 10;
      const L = comprimento(c), k = v * esc.upm / L;
      c.a[2] = Math.round((c.a[0] + (c.a[2] - c.a[0]) * k) * 10) / 10; c.a[3] = Math.round((c.a[1] + (c.a[3] - c.a[1]) * k) * 10) / 10; delete c.v;
      pilha.forEach(x => { if (x.t === 'el') encaixar(x); });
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
        else if (s === 'troca') it.a = [it.a[2], it.a[3], it.a[0], it.a[1]];
        else if (s === 'cesc') { const v = it.v || comprimento(it) / esc.upm, L = comprimento(it); if (L > 0) { esc = { ...esc, upm: L / v }; delete it.v; pilha.forEach(x => { if (x.t === 'el') encaixar(x); }); } }
        else if (s === 'cpar') { const alvo = paredeSobCota(it); if (alvo) corrigirParede(it, alvo, it.v || comprimento(it) / esc.upm); }
        else if (s === 'txt') { const t = await pedirTexto('Nome do ambiente', it.s); if (t) it.s = t; }
        else if (it.t === 'porta') { const [x1, y1, x2, y2] = it.a; it.a = [x2, y2, x1, y1]; if (s === 'esq') it.m = !it.m; }
        else { it.r = (it.r || 0) + (s === 'dir' ? 1 : -1) * Math.PI / 2; if (it.t === 'el') { it.enc = false; it.ok = false; } }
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
        c.translate(44, 30); c.strokeStyle = '#3A2E29'; c.fillStyle = '#3A2E29'; c.lineWidth = 2; simbolo(c, cvs.dataset.ico, l.w * s, l.d * s, s);
      });
      m.querySelectorAll('[data-el]').forEach(b => b.onclick = () => inserir(b.dataset.el));
      contar();
    }
    // procura um lugar livre perto do centro para o novo elemento não cair em cima de outro
    function inserir(k) {
      const l = LIB[k], ult = [...pilha].reverse().find(it => it.t === 'el' && it.k === k);
      const els = pilha.filter(it => it.t === 'el');
      const [w, d] = [l.w * upm(), l.d * upm()], r0 = Math.max(w, d) / 2 + 20;
      const rt = $('.an-tela').getBoundingClientRect(), [vx, vy] = ponto({ clientX: rt.left + rt.width / 2, clientY: rt.top + rt.height / 2 });
      const cx0 = Math.max(60, Math.min(LW - 60, vx)), cy0 = Math.max(60, Math.min(LH - 60, vy));
      let x = cx0, y = cy0;
      const livre = (px, py) => els.every(o => { const [ow, od] = dimEl(o); return Math.hypot(o.x - px, o.y - py) > r0 + Math.max(ow, od) / 2; });
      outer: for (let anel = 0; anel < 12; anel++) {
        const passos = anel === 0 ? 1 : anel * 6;
        for (let p = 0; p < passos; p++) { const a = (2 * Math.PI * p) / passos, px = cx0 + Math.cos(a) * anel * 70, py = cy0 + Math.sin(a) * anel * 70; if (livre(px, py)) { x = px; y = py; break outer; } }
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
      cv.style.cursor = f === 'mao' ? 'grab' : '';
      if (f !== 'sel' && f !== 'multi') selecionar([]);
    }
    // botão da S Pen (ou ponta de borracha, ou botão direito do mouse) = borracha
    const botaoCaneta = e => !!((e.buttons & 2) || (e.buttons & 32) || e.button === 2 || e.button === 5);
    const borracha = e => e.pointerType !== 'touch' && (botaoCaneta(e) || (e.pointerType === 'pen' && penHover));
    function diag(e) {   // mostra o que a caneta está enviando (ajuda a achar problemas com o botão)
      if (e.pointerType !== 'pen') return;
      const d = $('#dpen'); d.hidden = false; d.textContent = `Caneta: botões ${e.buttons}${botaoCaneta(e) ? ' · botão apertado → borracha' : ''}`;
    }
    // apaga em (x, y): paredes e traços livres só no trecho tocado (meio quadrado); o resto sai inteiro
    function apagarEm(x, y) {
      const i = acerta(x, y); if (i < 0) return;
      const it = pilha[i];
      acao.apagou = true; ids = [];
      if (it.t === 'ret') {
        const [a, b, w, h] = it.a;
        pilha.splice(i, 1, ...[[a, b, a + w, b], [a + w, b, a + w, b + h], [a + w, b + h, a, b + h], [a, b + h, a, b]].map(p => ({ t: 'linha', a: p })));
        return apagarEm(x, y);
      }
      if (it.t === 'linha') {
        const [x1, y1, x2, y2] = it.a, dx = x2 - x1, dy = y2 - y1, L2 = dx * dx + dy * dy;
        const n = Math.max(1, Math.round(Math.max(Math.abs(dx), Math.abs(dy)) / GRADE));
        const s = L2 ? ((x - x1) * dx + (y - y1) * dy) / Math.sqrt(L2) : 0, cs = Math.sqrt(L2) / n;   // posição ao longo da parede e tamanho do trecho
        const j = Math.max(0, Math.min(n - 1, Math.floor(s / cs)));
        if (Math.abs(s - (j + 0.5) * cs) > cs / 2 + 4) return;   // a ponta da borracha não está sobre nenhum trecho dessa parede
        const P = q => [Math.round((x1 + dx * q / n) * 10) / 10, Math.round((y1 + dy * q / n) * 10) / 10];
        const novas = [];
        if (j > 0) novas.push({ t: 'linha', a: [x1, y1, ...P(j)] });
        if (j < n - 1) novas.push({ t: 'linha', a: [...P(j + 1), x2, y2] });
        pilha.splice(i, 1, ...novas);
      } else if (it.t === 'livre') {
        const den = [];   // adensa o traço para a borracha pegar mesmo em movimentos rápidos
        for (let q = 2; q < it.p.length; q += 2) {
          const ax = it.p[q - 2], ay = it.p[q - 1], bx = it.p[q], by = it.p[q + 1], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 6));
          if (q === 2) den.push([ax, ay]);
          for (let s = 1; s <= n; s++) den.push([ax + (bx - ax) * s / n, ay + (by - ay) * s / n]);
        }
        const runs = []; let cur = [];
        den.forEach(([px, py]) => { if (Math.hypot(px - x, py - y) < 16) { if (cur.length > 1) runs.push(cur); cur = []; } else cur.push([px, py]); });
        if (cur.length > 1) runs.push(cur);
        pilha.splice(i, 1, ...runs.map(r => ({ t: 'livre', p: r.flatMap(([a, b]) => [Math.round(a * 10) / 10, Math.round(b * 10) / 10]) })));
      } else pilha.splice(i, 1);
      painelSel(); desenhar();
    }
    cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener('pointerleave', e => { if (e.pointerType === 'pen') penHover = false; });
    const pxTela = (dx, dy) => Math.hypot(dx, dy) * kTela;
    // dois dedos: aproximar (pinça) e deslocar
    const centroToques = () => { const p = [...toques.values()]; return [(p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2, Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]) || 1]; };
    function cancelarAcao() {
      if (acao?.tipo === 'mover' && acao.moveu) acao.origs.forEach(([k, o]) => { pilha[k] = JSON.parse(JSON.stringify(o)); });
      if (acao?.tipo === 'alca' && ids.length === 1) { pilha[ids[0]] = JSON.parse(JSON.stringify(acao.orig)); (acao.acopl || []).forEach(([o, i, ox, oy]) => { o.a[i * 2] = ox; o.a[i * 2 + 1] = oy; }); }
      acao = null; atual = null; marq = null; painelSel(); desenhar();
    }
    cv.addEventListener('pointerdown', async e => {
      if (e.pointerType === 'touch') {
        toques.set(e.pointerId, [e.clientX, e.clientY]);
        if (toques.size === 2) { cancelarAcao(); const [cx, cy, d] = centroToques(); gest = { d0: d, z0: zoom, cx, cy }; return; }
        if (gest) return;
      }
      if (e.pointerType === 'pen') { penVisto = true; penHover = penHover || botaoCaneta(e); diag(e); }
      if (ferr === 'mao') { e.preventDefault(); const t = $('.an-tela'); cv.setPointerCapture(e.pointerId); acao = { tipo: 'pan', sx: e.clientX, sy: e.clientY, l: t.scrollLeft, tp: t.scrollTop }; return; }
      if (penVisto && e.pointerType === 'touch') return; // apoio da mão sobre a tela
      e.preventDefault();
      const [x, y] = ponto(e);
      if (borracha(e)) { cv.setPointerCapture(e.pointerId); atual = null; acao = { tipo: 'borracha' }; apagarEm(x, y); return; }
      const it = unico();
      // alças do item selecionado (giro, largura, profundidade, pontas, cantos)
      if (it) {
        const raio = Math.max(26, 20 / kTela);
        const h = alcasDe(it).find(a => Math.hypot(a.p[0] - x, a.p[1] - y) < raio);
        if (h) {
          cv.setPointerCapture(e.pointerId);
          const acopl = it.t === 'linha' && h.k === 'p' ? acoplados(it.a[h.i * 2], it.a[h.i * 2 + 1], it).map(([o, i]) => [o, i, o.a[i * 2], o.a[i * 2 + 1]]) : [];
          acao = { tipo: 'alca', h, orig: JSON.parse(JSON.stringify(it)), moveu: true, acopl }; return;
        }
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
      if (ferr === 'texto') { const s = await pedirTexto('Nome do ambiente', '', 'ex.: DORM. 1'); if (s) { pilha.push({ t: 'texto', x: snap(x), y: snap(y), s, r: 0 }); grava(); desenhar(); } return; }
      if (ferr === 'apagar') { cv.setPointerCapture(e.pointerId); atual = null; acao = { tipo: 'borracha', ferr: true }; apagarEm(x, y); return; }
      cv.setPointerCapture(e.pointerId);
      acao = { tipo: 'novo', ini: ferr === 'livre' ? [x, y] : [snap(x), snap(y)] };
      atual = ferr === 'livre' ? { t: 'livre', p: [x, y] } : null;
    });
    cv.addEventListener('pointermove', e => {
      if (e.pointerType === 'pen') { penHover = botaoCaneta(e); diag(e); }
      if (e.pointerType === 'touch' && toques.has(e.pointerId)) toques.set(e.pointerId, [e.clientX, e.clientY]);
      if (gest) {
        if (toques.size >= 2) { const [cx, cy, d] = centroToques(), t = $('.an-tela'); t.scrollLeft -= cx - gest.cx; t.scrollTop -= cy - gest.cy; gest.cx = cx; gest.cy = cy; zoomar(gest.z0 * d / gest.d0, cx, cy); }
        return;
      }
      if (!acao || (penVisto && e.pointerType === 'touch' && acao.tipo !== 'pan')) return;
      if (acao.tipo === 'pan') { const t = $('.an-tela'); t.scrollLeft = acao.l - (e.clientX - acao.sx); t.scrollTop = acao.tp - (e.clientY - acao.sy); return; }
      const [x, y] = ponto(e);
      // o botão da caneta foi apertado no meio de um traço: vira borracha
      if (acao.tipo !== 'borracha' && borracha(e)) { cancelarAcao(); atual = null; marq = null; acao = { tipo: 'borracha' }; }
      if (acao.tipo === 'borracha') { if (acao.ferr || e.pointerType === 'touch' || borracha(e)) apagarEm(x, y); return; }
      if (acao.tipo === 'alca') {
        const it = unico(), o = acao.orig, h = acao.h;
        if (h.k === 'giro') {
          let a = it.t === 'texto' ? Math.atan2(y - it.y, x - it.x) + Math.PI / 2 : Math.atan2(y - it.y, x - it.x) - Math.PI / 2;
          const q = Math.round(a / (Math.PI / 2)) * (Math.PI / 2); if (Math.abs(a - q) < 0.14) a = q; // ímã a cada 90°
          it.r = a; if (it.t === 'el') { it.enc = false; it.ok = false; }
        } else if (h.k === 'larg') {
          const [lx] = local(it, x, y), w = Math.max(0.05, Math.round(Math.abs(lx) * 2 / upm() * 100) / 100);
          if ((LIB[it.k].ed || 'wd') === 'prop') { const l = LIB[it.k]; it.d = Math.round(w * ((o.d ?? l.d) / (o.w ?? l.w)) * 1000) / 1000; }
          it.w = w; encaixar(it);
        }
        else if (h.k === 'prof') { const [, ly] = local(it, x, y); it.d = Math.max(0.05, Math.round(Math.abs(ly) * 2 / upm() * 100) / 100); encaixar(it); }
        else if (h.k === 'p') { const nx = snap(x), ny = snap(y); it.a[h.i * 2] = nx; it.a[h.i * 2 + 1] = ny; (acao.acopl || []).forEach(([ob, i]) => { ob.a[i * 2] = nx; ob.a[i * 2 + 1] = ny; }); }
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
      if (a.tipo === 'pan') return;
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
          nota: esc ? 'A escala já está definida. Se a medida for diferente da desenhada, você escolhe a seguir o que ajustar.' : 'Esta primeira medida define a escala do croqui: tudo passa a sair no tamanho real.' + (trena?.conectada?.() ? ' Trena conectada: faça a medida agora.' : ''),
          reg: f => { recebe = f || recebeAmb; },
        });
        if (r === null) { desenhar(); return; }
        const v = num(r);
        if (!(v && v > 0)) { desenhar(); return; }
        if (!esc) { esc = { upm: L / v }; pilha.forEach(it => { if (it.t === 'el') encaixar(it); }); pilha.push(n); }
        else if (Math.abs(v - cur) / cur > 0.004) {
          const alvo = paredeSobCota(n);
          const op = await pedirOpcao('A medida é diferente da desenhada', `Desenhado: ${fmt(cur)} m · Informado: ${fmt(v)} m. O que você quer ajustar?`, [
            ...(alvo ? [['parede', 'Corrigir a parede', 'a parede sob a cota passa a ter essa medida (as ligadas nela acompanham)']] : []),
            ['anotar', 'Só anotar a medida', 'a cota mostra o valor informado e o desenho não muda'],
            ['escala', 'Ajustar a escala de todo o croqui', 'todas as medidas mudam na mesma proporção']]);
          if (!op) { desenhar(); return; }
          pilha.push(n);
          if (op === 'parede') corrigirParede(n, alvo, v);
          else if (op === 'escala') { esc = { ...esc, upm: L / v }; pilha.forEach(it => { if (it.t === 'el') encaixar(it); }); }
          else n.v = v;
        } else pilha.push(n);
        grava(); painelSel(); desenhar(); return;
      }
      if (n) {
        const ok = n.t === 'livre' ? n.p.length > 4 : n.t === 'ret' ? n.a[2] > 0 && n.a[3] > 0 : (n.a[0] !== n.a[2] || n.a[1] !== n.a[3]);
        if (ok) { pilha.push(n); grava(); if (n.t === 'porta') { usar('sel'); selecionar([pilha.length - 1]); } }
      }
      desenhar();
    };
    const fimToque = e => {
      if (e.pointerType === 'pen') penHover = botaoCaneta(e) && e.type === 'pointerup' ? penHover : false;
      if (e.pointerType === 'touch') { toques.delete(e.pointerId); if (gest) { if (!toques.size) gest = null; return; } }
      soltar();
    };
    cv.addEventListener('pointerup', fimToque);
    cv.addEventListener('pointercancel', fimToque);
    $('.an-tela').addEventListener('wheel', e => { if (e.ctrlKey) { e.preventDefault(); zoomar(zoom * (e.deltaY < 0 ? 1.15 : 1 / 1.15), e.clientX, e.clientY); } }, { passive: false });
    $('#zmais').onclick = () => zoomar(zoom * 1.35);
    $('#zmenos').onclick = () => zoomar(zoom / 1.35);
    $('#zfit').onclick = () => { zoom = 1; tamanho(); const t = $('.an-tela'); t.scrollLeft = 0; t.scrollTop = 0; };
    m.querySelectorAll('[data-amp]').forEach(b => b.onclick = () => ampliar(b.dataset.amp));

    m.querySelectorAll('[data-f]').forEach(b => b.onclick = () => usar(b.dataset.f));
    const volta = s => {
      const o = JSON.parse(s); pilha.length = 0; pilha.push(...o.pilha); esc = o.esc; ids = [];
      if (o.papel) { LW = o.papel[0]; LH = o.papel[1]; desl = [o.papel[2], o.papel[3]]; fr = o.papel[4] || null; }
      painelSel(); grade(); tamanho();
    };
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
      const k = Math.min(1.4, 2600 / Math.max(LW, LH)), out = document.createElement('canvas'); out.width = Math.round(LW * k); out.height = Math.round(LH * k);
      const c = out.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, out.width, out.height);
      if (fundoImg?.complete && fundoImg.naturalWidth) {
        const [rx, ry, rw, rh] = fundoRect(), s = Math.min(rw * k / fundoImg.naturalWidth, rh * k / fundoImg.naturalHeight);
        const w = fundoImg.naturalWidth * s, h = fundoImg.naturalHeight * s;
        c.globalAlpha = 0.5; c.drawImage(fundoImg, rx * k + (rw * k - w) / 2, ry * k + (rh * k - h) / 2, w, h); c.globalAlpha = 1;
      }
      pilha.forEach(it => desenharItem(c, it, k));
      const blob = await new Promise(r => out.toBlob(r, 'image/png'));
      sair({ blob, itens: pilha, escala: esc, ambientes: ambs, papel: { w: LW, h: LH, ...(fr ? { fr } : {}) }, mapa: { w0: LW_ini, h0: LH_ini, ox: desl[0], oy: desl[1], w1: LW, h1: LH } });
    };
    grade();
    m.querySelectorAll('[data-pico]').forEach(cvs => { const c = cvs.getContext('2d'); desenharItem(c, { t: 'porta', k: cvs.dataset.pico, a: cvs.dataset.pico === 'giro' ? [16, 50, 56, 50] : [8, 36, 80, 36] }, 1); });
    addEventListener('resize', tamanho);
    requestAnimationFrame(tamanho);
  });
}
