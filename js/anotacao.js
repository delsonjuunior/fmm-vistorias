// Anotação sobre fotos: seta, seta cheia, círculo, retângulo, linha, texto, caneta livre e área oculta (borrada).
// A foto original nunca é alterada: as formas ficam numa camada (itens) e o app gera uma cópia com elas para o laudo.
// Toque longo numa forma já feita (ou toque com "Selecionar") reabre a edição: cor, espessura, borda, preenchimento e posição.

import { camadaCaneta, filtroMao } from './caneta.js';
import { podeFechar, guardarVoltar, saidaSegura } from './seguro.js';
import { recolher } from './recolher.js';

const CORES = ['#D9342B', '#B15C34', '#F27C1F', '#F2C230', '#7BC043', '#1E8E4E', '#17A2A8', '#2B7BE4', '#1B3A8A', '#7A3FC0', '#E83E8C', '#7A4B2A', '#1d1a19', '#8A8A8A', '#ffffff'];
const FERR = [['sel', '⤢', 'Selecionar'], ['seta', '↗', 'Seta'], ['bloco', '⮕', 'Seta cheia'], ['circ', '◯', 'Círculo'], ['ret', '▭', 'Retângulo'], ['linha', '╱', 'Linha'], ['texto', 'T', 'Texto'], ['livre', '✎', 'Caneta'], ['tarja', '▦', 'Ocultar'], ['apagar', '⌫', 'Borracha']];

function pedirTexto(titulo, valor = '') {
  return new Promise(ok => {
    const d = document.createElement('div');
    d.className = 'modal'; d.style.zIndex = 70;
    d.innerHTML = `<div class="caixa"><h2>${titulo}</h2><input class="txt-in" placeholder="ex.: fissura">
      <div class="mbot"><button class="btn sec" data-r="0">Cancelar</button><button class="btn prim" data-r="1">OK</button></div></div>`;
    document.body.appendChild(d);
    const inp = d.querySelector('input'); inp.value = valor; setTimeout(() => inp.focus(), 50);
    const fim = r => { d.remove(); ok(r ? inp.value.trim() : null); };
    d.querySelector('[data-r="0"]').onclick = async () => { if (await podeFechar(inp.value, valor)) fim(false); };
    d.querySelector('[data-r="1"]').onclick = () => fim(true);
    inp.onkeydown = e => { if (e.key === 'Enter') fim(true); };
  });
}

export function anotarFoto({ src, itens = [], titulo = 'Anotar a foto' }) {
  return new Promise(resolver => {
    const m = document.createElement('div');
    m.className = 'tela-cheia desenho'; m.dataset.tut = 'e-foto';
    m.innerHTML = `
      <div class="tc-topo"><b>${titulo}</b><div class="tc-bt">
        <button class="btn sec ico" id="nu" title="Desfazer">↶</button><button class="btn sec ico" id="nr" title="Refazer">↷</button>
        <button class="btn sec" id="nx">Cancelar</button><button class="btn prim" id="nok"><span class="vt">✓&nbsp;</span>Concluir</button></div></div>
      <div class="ferr" role="toolbar">${FERR.map(([k, s, t]) => `<button data-f="${k}" class="${k === 'seta' ? 'on' : ''}" title="${t}">${s} ${t}</button>`).join('')}</div>
      <div class="an-corpo">
        <div class="pap an-tela"><canvas id="ncv"></canvas></div>
        <div class="an-lado">
          <p class="an-tit" id="nsel">Nova forma</p>
          <div class="an-seg" id="nalvo"><button data-al="cor"><i class="am-cor" id="nac"></i>Contorno</button><button data-al="cf"><i class="am-cor" id="naf"></i>Preenchimento</button></div>
          <div class="an-rot" id="nalt">Cor do contorno</div>
          <div class="an-cores">${CORES.map(c => `<button data-cor="${c}" style="background:${c}" aria-label="Cor ${c}"></button>`).join('')}<input type="color" id="ncor" aria-label="Outra cor"></div>
          <div class="an-rot">Espessura <span id="nesv"></span></div>
          <input type="range" id="nesp" min="1" max="12" step="1">
          <div class="an-seg" id="ntrac"><button data-tr="0">— contínua</button><button data-tr="1">- - tracejada</button></div>
          <div id="nhal"><div class="an-rot">Contorno em volta</div><div class="an-seg" id="nh"><button data-hl="1">Com</button><button data-hl="0">Sem</button></div></div>
          <div id="nprew"><div class="an-rot">Preenchimento</div>
          <div class="an-seg tres" id="npre"><button data-pr="sem">Sem</button><button data-pr="sol">Sólido</button><button data-pr="tra">Transparente</button></div>
          <div id="nopw"><div class="an-rot">Opacidade <span id="nopv"></span></div><input type="range" id="nop" min="5" max="90" step="1"></div></div>
          <div id="ngiro" hidden><div class="an-rot">Girar e espelhar</div><div class="sel-bar"><button data-g="esq">⟲ 90°</button><button data-g="dir">⟳ 90°</button><button data-g="hor">⇋ Espelhar</button><button data-g="ver">⇅ Espelhar</button></div></div>
          <div class="an-acoes"><button class="btn sec" id="ndel" disabled>Excluir forma</button><button class="btn prim" id="ndup" disabled>Duplicar</button></div>
          <p class="mini" id="ndica">Arraste sobre a foto para desenhar. Toque longo numa forma para editá-la.</p>
        </div>
      </div>`;
    document.body.appendChild(m);
    document.body.style.overflow = 'hidden';
    const $ = s => m.querySelector(s);
    const cv = $('#ncv'), g = cv.getContext('2d');
    const tela = $('.an-tela');
    const rec = recolher($('.an-lado'), { mudar: f => { f(); tamanho(); }, excluir: () => $('#ndel').click() });
    const foto = new Image();
    let W = 1, H = 1, base = 1, kTela = 1, dpr = 1;
    let ferr = 'seta', sel = -1, acao = null, longo = null, penHover = false, dono = null, donoT = ''; const mao = filtroMao();
    const pilha = JSON.parse(JSON.stringify(itens || []));
    const hist = [JSON.stringify(pilha)], refazer = [];
    const padrao = { cor: '#D9342B', e: 5, trac: false, pre: 'sem', op: 0.22, h: 1 };   // vermelho com contorno branco: aparece em tijolo, cerâmica, reboco e concreto
    const padBloco = { cor: '#ffffff', cf: '#F27C1F', e: 3, trac: false, pre: 'sol', op: 0.5 };   // seta cheia: contorno branco e miolo laranja
    // cor, espessura e contorno escolhidos por último valem para a próxima foto, neste aparelho
    const CHAVE = 'fmm-traco'; try { const g = JSON.parse(localStorage.getItem(CHAVE) || '{}'); Object.assign(padrao, g.p); Object.assign(padBloco, g.b); } catch { /* fica o de fábrica */ }
    const lembra = () => { try { localStorage.setItem(CHAVE, JSON.stringify({ p: padrao, b: padBloco })); } catch { /* sem espaço: só não lembra */ } };
    const padDe = t => (t === 'bloco' ? padBloco : padrao);
    const semMiolo = t => t === 'seta' || t === 'linha' || t === 'livre' || t === 'tarja';
    let alvoCor = 'cor';   // o que a paleta está mudando: contorno (cor) ou preenchimento (cf)

    const grava = () => { const s = JSON.stringify(pilha); if (s !== hist[hist.length - 1]) { hist.push(s); refazer.length = 0; } };
    const px = it => it.e * base;                                  // espessura em pixels da foto
    const norm = a => [Math.min(a[0], a[2]), Math.min(a[1], a[3]), Math.max(a[0], a[2]), Math.max(a[1], a[3])];

    function tamanho() {
      const t = $('.an-tela'); const wMax = t.clientWidth - 12, hMax = t.clientHeight - 12;
      if (!W || wMax <= 0) return;
      kTela = Math.min(wMax / W, hMax / H);
      dpr = window.devicePixelRatio || 1;
      cv.style.width = `${Math.floor(W * kTela)}px`; cv.style.height = `${Math.floor(H * kTela)}px`;
      cv.width = Math.floor(W * kTela * dpr); cv.height = Math.floor(H * kTela * dpr);
      desenhar();
    }
    const ponto = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };

    const clara = hex => { const n = parseInt(hex.slice(1), 16); return 0.299 * (n >> 16 & 255) + 0.587 * (n >> 8 & 255) + 0.114 * (n & 255) > 183; };
    function corA(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; }
    // Ocultar: troca a área por quadrados grandes com a cor média (rosto, placa, documento). Os detalhes não ficam na cópia do laudo.
    function tarja(c, it, k) {
      const [x0, y0, x1, y1] = norm(it.a).map((v, i) => Math.max(0, Math.min(i % 2 ? H : W, v))), w = x1 - x0, h = y1 - y0; if (w < 2 || h < 2 || !foto.naturalWidth) return;
      const q = Math.max(Math.min(w, h) / 3, Math.max(W, H) / 45), nx = Math.max(1, Math.round(w / q)), ny = Math.max(1, Math.round(h / q));
      const t = document.createElement('canvas'); t.width = nx * 8; t.height = ny * 8; const tc = t.getContext('2d', { willReadFrequently: true }); tc.imageSmoothingQuality = 'high'; tc.drawImage(foto, x0, y0, w, h, 0, 0, t.width, t.height);
      const d = tc.getImageData(0, 0, t.width, t.height).data; c.save();
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        let r = 0, g = 0, b = 0; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const p = ((j * 8 + y) * t.width + i * 8 + x) * 4; r += d[p]; g += d[p + 1]; b += d[p + 2]; }
        c.fillStyle = `rgb(${r >> 6},${g >> 6},${b >> 6})`; const ax = Math.floor((x0 + w * i / nx) * k), ay = Math.floor((y0 + h * j / ny) * k); c.fillRect(ax, ay, Math.ceil((x0 + w * (i + 1) / nx) * k) - ax, Math.ceil((y0 + h * (j + 1) / ny) * k) - ay);
      }
      c.restore();
    }
    const naOrdem = l => [...l.filter(i => i.t === 'tarja'), ...l.filter(i => i.t !== 'tarja')];   // o que oculta fica por baixo das setas e textos
    function forma(c, it, k) {
      if (it.t === 'tarja') return tarja(c, it, k);
      const lw = px(it) * k;
      if (it.r && !comPontos(it)) { const [cx, cy] = centro(it); c.save(); c.translate(cx * k, cy * k); c.rotate(it.r); c.translate(-cx * k, -cy * k); forma(c, { ...it, r: 0 }, k); c.restore(); return; }
      c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = it.cor; c.lineWidth = lw;
      if (it.trac) c.setLineDash([lw * 2.6, lw * 1.8]);
      // it.h: a forma tem um contorno em volta do traço, branco, ou escuro quando a cor é clara. As feitas antes desta versão continuam sem ele
      const hw = it.h ? Math.max(lw * 0.42, 1.3 * k * base) : 0, traco = () => { if (hw) { c.save(); c.setLineDash([]); c.strokeStyle = clara(it.cor) ? 'rgba(29,26,25,.8)' : '#ffffff'; c.lineWidth = lw + 2 * hw; c.stroke(); c.restore(); } c.stroke(); };
      const cf = it.cf || it.cor, enche = () => { if (it.pre === 'sem') return; c.fillStyle = it.pre === 'sol' ? cf : corA(cf, it.op); c.fill(); };
      if (it.t === 'bloco') { c.lineJoin = 'miter'; c.beginPath(); poliBloco(it).forEach(([x, y], i) => (i ? c.lineTo(x * k, y * k) : c.moveTo(x * k, y * k))); c.closePath(); enche(); c.stroke(); }
      if (it.t === 'linha' || it.t === 'seta') {
        const [x1, y1, x2, y2] = it.a.map(v => v * k);
        const ang = Math.atan2(y2 - y1, x2 - x1), cab = Math.max(lw * 4.2, 14 * k * base / 2);
        const fimX = it.t === 'seta' ? x2 - Math.cos(ang) * cab * 0.6 : x2, fimY = it.t === 'seta' ? y2 - Math.sin(ang) * cab * 0.6 : y2;
        const ponta = () => { c.beginPath(); c.moveTo(x2, y2); c.lineTo(x2 - Math.cos(ang - 0.42) * cab, y2 - Math.sin(ang - 0.42) * cab); c.lineTo(x2 - Math.cos(ang + 0.42) * cab, y2 - Math.sin(ang + 0.42) * cab); c.closePath(); };
        if (it.t === 'seta' && hw) { c.save(); c.setLineDash([]); c.strokeStyle = clara(it.cor) ? 'rgba(29,26,25,.8)' : '#ffffff'; c.lineWidth = 2 * hw; ponta(); c.stroke(); c.restore(); }
        c.beginPath(); c.moveTo(x1, y1); c.lineTo(fimX, fimY); traco();
        if (it.t === 'seta') { c.setLineDash([]); c.fillStyle = it.cor; ponta(); c.fill(); }
      } else if (it.t === 'ret') {
        const [x1, y1, x2, y2] = norm(it.a).map(v => v * k);
        c.beginPath(); c.rect(x1, y1, x2 - x1, y2 - y1); enche(); traco();
      } else if (it.t === 'circ') {
        const [x1, y1, x2, y2] = norm(it.a).map(v => v * k);
        c.beginPath(); c.ellipse((x1 + x2) / 2, (y1 + y2) / 2, Math.max(1, (x2 - x1) / 2), Math.max(1, (y2 - y1) / 2), 0, 0, 2 * Math.PI); enche(); traco();
      } else if (it.t === 'livre') {
        c.beginPath(); c.moveTo(it.p[0] * k, it.p[1] * k); for (let i = 2; i < it.p.length; i += 2) c.lineTo(it.p[i] * k, it.p[i + 1] * k); traco();
      } else if (it.t === 'texto') {
        const fs = px(it) * 6 * k; c.setLineDash([]);
        c.font = `700 ${fs}px Mont, Arial, sans-serif`; c.textBaseline = 'top';
        const w = c.measureText(it.s).width, pad = fs * 0.22;
        if (it.pre !== 'sem') { c.fillStyle = it.pre === 'sol' ? cf : corA(cf, it.op); c.fillRect(it.a[0] * k - pad, it.a[1] * k - pad, w + 2 * pad, fs * 1.15 + 2 * pad); }
        c.fillStyle = it.pre === 'sol' && !it.cf ? (it.cor === '#ffffff' ? '#1d1a19' : '#ffffff') : it.cor;
        c.lineWidth = Math.max(1, fs * 0.08); c.strokeStyle = it.cor === '#ffffff' ? 'rgba(0,0,0,.55)' : 'rgba(255,255,255,.85)';
        if (it.pre === 'sem' && it.h !== 0) c.strokeText(it.s, it.a[0] * k, it.a[1] * k);
        c.fillText(it.s, it.a[0] * k, it.a[1] * k);
      }
      c.restore();
    }
    // seta cheia: a = [início, ponta], lg = largura da cabeça (em pixels da foto)
    function poliBloco(it) {
      const [x1, y1, x2, y2] = it.a, L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L, lg = it.lg || L * 0.6, cab = Math.min(L * 0.75, lg * 0.62), P = (s, h) => [x1 + ux * s - uy * h, y1 + uy * s + ux * h];
      const c = lg * 0.25, d = L - cab; return [P(0, -c), P(d, -c), P(d, -lg / 2), P(L, 0), P(d, lg / 2), P(d, c), P(0, c)];
    }
    function caixa(it) {
      if (it.t === 'bloco') { const p = poliBloco(it), xs = p.map(q => q[0]), ys = p.map(q => q[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; }
      if (it.t === 'livre') { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = 0; i < it.p.length; i += 2) { x0 = Math.min(x0, it.p[i]); x1 = Math.max(x1, it.p[i]); y0 = Math.min(y0, it.p[i + 1]); y1 = Math.max(y1, it.p[i + 1]); } return [x0, y0, x1, y1]; }
      if (it.t === 'texto') { const fs = px(it) * 6; g.save(); g.font = `700 ${fs}px Mont, Arial, sans-serif`; const w = g.measureText(it.s).width; g.restore(); return [it.a[0], it.a[1], it.a[0] + w, it.a[1] + fs * 1.15]; }
      return norm(it.a);
    }
    // giro e espelho: seta, linha e caneta giram os próprios pontos; retângulo, círculo e texto guardam o ângulo (it.r)
    const comPontos = it => it.t === 'seta' || it.t === 'bloco' || it.t === 'linha' || it.t === 'livre';
    const centro = it => { const [x0, y0, x1, y1] = caixa(it); return [(x0 + x1) / 2, (y0 + y1) / 2]; };
    const gira = (x, y, [cx, cy], a) => { const c = Math.cos(a), s = Math.sin(a), dx = x - cx, dy = y - cy; return [cx + dx * c - dy * s, cy + dx * s + dy * c]; };
    const mapear = (it, f) => { const v = it.p || it.a; for (let i = 0; i < v.length; i += 2) [v[i], v[i + 1]] = f(v[i], v[i + 1]); };
    function girarItem(it, a, base = it) { if (comPontos(it)) { const c = centro(base), v = (base.p || base.a).slice(); it[it.p ? 'p' : 'a'] = v; mapear(it, (x, y) => gira(x, y, c, a)); } else it.r = (base.r || 0) + a; }
    function espelhar(it, vert) { const c = centro(it); if (comPontos(it)) mapear(it, (x, y) => (vert ? [x, 2 * c[1] - y] : [2 * c[0] - x, y])); else it.r = -(it.r || 0); }
    const alcaGiro = it => { const [x0, y0, x1, y1] = caixa(it), c = centro(it), d = 34 / kTela, fora = y0 - d < 6 / kTela; return gira(c[0], fora ? y1 + d : y0 - d, c, it.r || 0); };
    // alças: extremidades (seta/linha) ou cantos da caixa (demais, exceto texto)
    function alcas(it) {
      if (it.t === 'seta' || it.t === 'linha') return [[it.a[0], it.a[1]], [it.a[2], it.a[3]]];
      if (it.t === 'texto') return [];
      if (it.t === 'bloco') return [[it.a[0], it.a[1]], [it.a[2], it.a[3]], poliBloco(it)[2]];
      const [x0, y0, x1, y1] = caixa(it), c = centro(it); return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(p => gira(p[0], p[1], c, it.r || 0));
    }
    function desenhar() {
      const k = cv.width / W;
      g.clearRect(0, 0, cv.width, cv.height);
      if (foto.naturalWidth) g.drawImage(foto, 0, 0, cv.width, cv.height);
      naOrdem(pilha).forEach(it => forma(g, it, k));
      if (acao?.nova) forma(g, acao.nova, k);
      const it = pilha[sel];
      if (it) {
        const [x0, y0, x1, y1] = caixa(it), pad = 6 * dpr;
        const [ccx, ccy] = centro(it), [gx, gy] = alcaGiro(it);
        g.save(); g.translate(ccx * k, ccy * k); g.rotate(it.r || 0); g.translate(-ccx * k, -ccy * k);
        g.strokeStyle = '#2B7BE4'; g.lineWidth = 1.6 * dpr; g.setLineDash([6 * dpr, 4 * dpr]);
        g.strokeRect(x0 * k - pad, y0 * k - pad, (x1 - x0) * k + 2 * pad, (y1 - y0) * k + 2 * pad); g.restore(); g.save(); g.strokeStyle = '#2B7BE4'; g.lineWidth = 2 * dpr;
        if (it.t !== 'tarja') { g.beginPath(); g.arc(gx * k, gy * k, 10 * dpr, 0, 2 * Math.PI); g.fillStyle = '#2B7BE4'; g.fill(); g.strokeStyle = '#fff'; g.stroke(); g.beginPath(); g.arc(gx * k, gy * k, 4.5 * dpr, -2.4, 1.6); g.stroke(); g.strokeStyle = '#2B7BE4'; }
        alcas(it).forEach(([x, y]) => { g.beginPath(); g.arc(x * k, y * k, 9 * dpr, 0, 2 * Math.PI); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 2.4 * dpr; g.stroke(); });
        g.restore();
      }
    }
    function acerta(xT, yT) {
      const tol = 14 / kTela;
      const dSegP = (x, y, x1, y1, x2, y2) => { const L2 = (x2 - x1) ** 2 + (y2 - y1) ** 2; const t = L2 ? Math.max(0, Math.min(1, ((x - x1) * (x2 - x1) + (y - y1) * (y2 - y1)) / L2)) : 0; return Math.hypot(x - (x1 + t * (x2 - x1)), y - (y1 + t * (y2 - y1))); };
      for (let i = pilha.length - 1; i >= 0; i--) {
        const it = pilha[i], t = tol + px(it) / 2, [x, y] = it.r && !comPontos(it) ? gira(xT, yT, centro(it), -it.r) : [xT, yT];
        const dSeg = (...q) => dSegP(x, y, ...q);
        if (it.t === 'seta' || it.t === 'linha') { if (dSeg(...it.a) < t) return i; }
        else if (it.t === 'bloco') { const P = poliBloco(it); let d = false; for (let a = 0, b = P.length - 1; a < P.length; b = a++) { if (dSeg(...P[b], ...P[a]) < t) return i; if ((P[a][1] > y) !== (P[b][1] > y) && x < (P[b][0] - P[a][0]) * (y - P[a][1]) / (P[b][1] - P[a][1]) + P[a][0]) d = !d; } if (d) return i; }
        else if (it.t === 'livre') { for (let j = 2; j < it.p.length; j += 2) if (dSeg(it.p[j - 2], it.p[j - 1], it.p[j], it.p[j + 1]) < t) return i; }
        else if (it.t === 'texto') { const [x0, y0, x1, y1] = caixa(it); if (x >= x0 - t && x <= x1 + t && y >= y0 - t && y <= y1 + t) return i; }
        else {
          const [x0, y0, x1, y1] = norm(it.a);
          const dentro = x >= x0 && x <= x1 && y >= y0 && y <= y1;
          if (it.t === 'tarja') { if (dentro) return i; }
          else if (it.t === 'ret') { const borda = Math.min(dSeg(x0, y0, x1, y0), dSeg(x1, y0, x1, y1), dSeg(x0, y1, x1, y1), dSeg(x0, y0, x0, y1)); if (borda < t || (dentro && it.pre !== 'sem')) return i; }
          else { const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = Math.max(1, (x1 - x0) / 2), ry = Math.max(1, (y1 - y0) / 2); const d = Math.hypot((x - cx) / rx, (y - cy) / ry); if (Math.abs(d - 1) * Math.min(rx, ry) < t || (d < 1 && it.pre !== 'sem')) return i; }
        }
      }
      return -1;
    }
    // botão da S Pen (ou ponta de borracha, ou botão direito do mouse); também vale o botão visto enquanto a caneta paira sobre a tela
    const botaoCaneta = e => !!((e.buttons & 2) || (e.buttons & 32) || e.button === 2 || e.button === 5);
    const borracha = e => e.pointerType !== 'touch' && (botaoCaneta(e) || (e.pointerType === 'pen' && penHover));
    function apagarEm(x, y) {
      const i = acerta(x, y);
      if (i >= 0) { pilha.splice(i, 1); sel = -1; acao.apagou = true; selecionar(-1); }
    }

    function selecionar(i) {
      sel = i; const it = pilha[i];
      $('#nsel').textContent = it ? `Editando: ${FERR.find(f => f[0] === it.t)[2].toLowerCase()}` : 'Nova forma';
      $('#ndel').disabled = $('#ndup').disabled = !it;  $('#ngiro').hidden = !it || it.t === 'tarja';
      painel(it || padDe(ferr)); desenhar();
    }
    function painel(p) {
      const t = pilha[sel]?.t || ferr, so = semMiolo(t), al = so ? 'cor' : alvoCor, atualCor = al === 'cf' ? p.cf || p.cor : p.cor;
      $('.an-lado').classList.toggle('so-tarja', t === 'tarja');
      $('#nalvo').hidden = $('#nprew').hidden = so; $('#nalt').textContent = so ? 'Cor' : al === 'cf' ? 'Cor do preenchimento' : t === 'texto' ? 'Cor da letra' : 'Cor do contorno';
      m.querySelectorAll('[data-al]').forEach(b => b.classList.toggle('on', b.dataset.al === al)); $('#nac').style.background = p.cor; $('#naf').style.background = p.pre === 'sem' ? 'transparent' : p.cf || p.cor;
      m.querySelectorAll('[data-cor]').forEach(b => b.classList.toggle('on', b.dataset.cor === atualCor));
      $('#ncor').value = atualCor; $('#nesp').value = p.e; $('#nesv').textContent = p.e;
      m.querySelectorAll('[data-tr]').forEach(b => b.classList.toggle('on', +b.dataset.tr === (p.trac ? 1 : 0)));
      m.querySelectorAll('[data-pr]').forEach(b => b.classList.toggle('on', b.dataset.pr === p.pre));
      $('#nhal').hidden = t === 'bloco' || t === 'tarja'; const comH = t === 'texto' ? p.h !== 0 : !!p.h; m.querySelectorAll('[data-hl]').forEach(b => b.classList.toggle('on', +b.dataset.hl === (comH ? 1 : 0)));
      $('#nopw').hidden = p.pre !== 'tra'; $('#nop').value = Math.round(p.op * 100); $('#nopv').textContent = `${Math.round(p.op * 100)}%`;
      const it = pilha[sel], oculta = t === 'tarja';
      rec.dizer(it ? (oculta ? 'Área oculta' : `Editando: ${FERR.find(f => f[0] === t)[2].toLowerCase()}`) : oculta ? 'Ocultar parte da foto' : 'Cor e espessura',
        { dica: !it ? $('#ndica').textContent : oculta ? 'Arraste para mover ou puxe os cantos' : 'Toque aqui para mudar a cor ou a espessura, girar ou duplicar', tinta: oculta || t === 'apagar' ? '' : t === 'bloco' && p.pre !== 'sem' ? p.cf || p.cor : p.cor, sel: !!it });
    }
    // muda a forma selecionada (e o padrão das próximas)
    function ajusta(prop, val) { const it = pilha[sel], pd = padDe(it?.t || ferr); pd[prop] = val; lembra(); if (it) { it[prop] = val; grava(); } painel(it || pd); desenhar(); }
    // cor escolhida na paleta: contorno ou preenchimento. Mudar só o contorno não mexe no miolo, e vice-versa.
    function pintar(cor) {
      const it = pilha[sel], t = it?.t || ferr, p = it || padDe(t);
      if (semMiolo(t) || alvoCor === 'cor') { if (p.pre !== 'sem' && !p.cf && !semMiolo(t)) ajusta('cf', p.cor); ajusta('cor', cor); }
      else { if (p.pre === 'sem') ajusta('pre', 'sol'); ajusta('cf', cor); }
    }

    // traço com o botão da S Pen apertado (ver caneta.js)
    let apagouBotao = false;
    const noPapel = (cx, cy) => { const r = cv.getBoundingClientRect(); return cx >= r.left && cx <= r.right && cy >= r.top && cy <= r.bottom; };
    const camada = camadaCaneta({
      tela, cv,
      apagar: (cx, cy) => { mao.usou(); if (!noPapel(cx, cy)) return; clearTimeout(longo); acao = { tipo: 'borracha' }; apagarEm(...ponto({ clientX: cx, clientY: cy })); if (acao.apagou) apagouBotao = true; acao = null; },
      fim: () => { if (apagouBotao) { apagouBotao = false; grava(); desenhar(); } },
    });
    tela.addEventListener('pointerdown', async e => {
      mao.ver(e); if (mao.mao(e)) return;   // mão apoiada enquanto a caneta está em uso
      if (acao) { if ((e.pointerType === 'pen' && donoT === 'touch') || (e.isPrimary && donoT === e.pointerType)) { clearTimeout(longo); if (acao.orig && pilha[sel]) pilha[sel] = acao.orig; acao = null; desenhar(); } else return; }
      if (!noPapel(e.clientX, e.clientY)) return;
      dono = e.pointerId; donoT = e.pointerType;
      if (e.pointerType === 'pen') penHover = penHover || botaoCaneta(e);
      e.preventDefault();
      const [x, y] = ponto(e);
      // botão da S Pen (ou ponta de borracha) e ferramenta Borracha: apagam a forma sob a caneta
      if (borracha(e) || ferr === 'apagar') { cv.setPointerCapture(e.pointerId); acao = { tipo: 'borracha' }; apagarEm(x, y); return; }
      // alça da forma selecionada
      const it = pilha[sel];
      if (it) {
        const [gx, gy] = alcaGiro(it); if (it.t !== 'tarja' && Math.hypot(gx - x, gy - y) < 24 / kTela) { cv.setPointerCapture(e.pointerId); const orig = JSON.parse(JSON.stringify(it)), c = centro(it); acao = { tipo: 'giro', orig, c, a0: Math.atan2(y - c[1], x - c[0]), x0: x, y0: y }; return; }
        const hi = alcas(it).findIndex(([hx, hy]) => Math.hypot(hx - x, hy - y) < 22 / kTela);
        if (hi >= 0) { cv.setPointerCapture(e.pointerId); acao = { tipo: 'alca', hi, orig: JSON.parse(JSON.stringify(it)), x0: x, y0: y }; return; }
      }
      if (ferr === 'sel') {
        const i = acerta(x, y); selecionar(i);
        if (i >= 0) { cv.setPointerCapture(e.pointerId); acao = { tipo: 'mover', x0: x, y0: y, orig: JSON.parse(JSON.stringify(pilha[i])) }; }
        return;
      }
      if (ferr === 'texto') {
        const i = acerta(x, y);
        if (i >= 0) { selecionar(i); return; }
        const s = await pedirTexto('Texto na foto'); if (!s) return;
        pilha.push({ t: 'texto', a: [x, y], s, cor: padrao.cor, ...(padrao.cf ? { cf: padrao.cf } : {}), e: padrao.e, trac: false, pre: padrao.pre, op: padrao.op, h: padrao.h }); grava(); selecionar(pilha.length - 1); return;
      }
      cv.setPointerCapture(e.pointerId);
      const nova = ferr === 'livre' ? { t: 'livre', p: [x, y] } : { t: ferr, a: [x, y, x, y] };
      const pd = padDe(ferr); Object.assign(nova, { cor: pd.cor, ...(pd.cf && !semMiolo(ferr) ? { cf: pd.cf } : {}), e: pd.e, trac: pd.trac, pre: semMiolo(ferr) ? 'sem' : pd.pre, op: pd.op, ...(ferr === 'bloco' || ferr === 'tarja' ? {} : { h: pd.h }) });
      acao = { tipo: 'nova', nova, x0: x, y0: y };
      selecionar(-1);
      // toque longo sobre uma forma existente: abre a edição dela
      clearTimeout(longo);
      const alvo = acerta(x, y);
      if (alvo >= 0) longo = setTimeout(() => { if (acao?.tipo === 'nova' && !acao.moveu) { acao = { tipo: 'mover', x0: x, y0: y, orig: JSON.parse(JSON.stringify(pilha[alvo])) }; selecionar(alvo); if (navigator.vibrate) navigator.vibrate(15); } }, 480);
    });
    tela.addEventListener('pointerleave', e => { if (e.pointerType === 'pen') penHover = false; });
    tela.addEventListener('pointermove', e => {
      mao.ver(e);       if (e.pointerType === 'pen') penHover = botaoCaneta(e);
      if (!acao || e.pointerId !== dono) return;
      const [x, y] = ponto(e);
      if (acao.tipo !== 'borracha' && borracha(e)) { clearTimeout(longo); acao = { tipo: 'borracha' }; }   // apertou o botão da caneta no meio do traço
      if (acao.tipo === 'borracha') { if (ferr === 'apagar' || borracha(e)) apagarEm(x, y); return; }
      const dx = x - acao.x0, dy = y - acao.y0;
      if (Math.hypot(dx, dy) * kTela > 8) acao.moveu = true;
      if (acao.tipo === 'nova') {
        const n = acao.nova;
        if (n.t === 'livre') n.p.push(Math.round(x), Math.round(y));
        else { n.a[2] = x; n.a[3] = y; if (n.t === 'bloco') n.lg = Math.min(Math.hypot(dx, dy) * 0.6, Math.max(W, H) * 0.12); if (e.shiftKey && (n.t === 'circ' || n.t === 'ret')) { const l = Math.max(Math.abs(dx), Math.abs(dy)); n.a[2] = acao.x0 + Math.sign(dx) * l; n.a[3] = acao.y0 + Math.sign(dy) * l; } }
      } else if (acao.tipo === 'mover') {
        const it = pilha[sel], o = acao.orig;
        if (it.t === 'livre') it.p = o.p.map((v, i) => v + (i % 2 ? dy : dx));
        else it.a = o.a.map((v, i) => v + (i % 2 ? dy : dx));
      } else if (acao.tipo === 'giro') {
        let a = Math.atan2(y - acao.c[1], x - acao.c[0]) - acao.a0; const f = (comPontos(acao.orig) ? 0 : acao.orig.r || 0) + a, q = Math.round(f / (Math.PI / 4)) * (Math.PI / 4); if (Math.abs(f - q) < 0.07) a += q - f;   // ímã a cada 45°
        girarItem(pilha[sel], a, acao.orig);
      } else if (acao.tipo === 'alca') {
        const it = pilha[sel], o = acao.orig;
        if (it.t === 'bloco' && acao.hi === 2) { const [x1, y1, x2, y2] = o.a, L = Math.hypot(x2 - x1, y2 - y1) || 1; it.lg = Math.max(12 / kTela, Math.abs(-(x - x1) * (y2 - y1) + (y - y1) * (x2 - x1)) / L * 2); }
        else if (it.t === 'seta' || it.t === 'linha' || it.t === 'bloco') { it.a[acao.hi * 2] = x; it.a[acao.hi * 2 + 1] = y; }
        else {
          const [x0, y0, x1, y1] = o.t === 'livre' ? caixa(o) : norm(o.a);
          const fx = acao.hi === 0 || acao.hi === 3 ? x1 : x0, fy = acao.hi < 2 ? y1 : y0; // canto oposto fica fixo
          if (it.t === 'livre') {
            const sx = (x - fx) / ((acao.hi === 0 || acao.hi === 3 ? x0 : x1) - fx || 1), sy = (y - fy) / ((acao.hi < 2 ? y0 : y1) - fy || 1);
            it.p = o.p.map((v, i) => (i % 2 ? fy + (v - fy) * sy : fx + (v - fx) * sx));
          } else if (o.r) {   // forma girada: o canto oposto fica parado na tela
            const c0 = centro(o), F = gira(fx, fy, c0, o.r), nc = [(F[0] + x) / 2, (F[1] + y) / 2], [ax, ay] = gira(F[0], F[1], nc, -o.r), [bx, by] = gira(x, y, nc, -o.r); it.a = [ax, ay, bx, by];
          } else it.a = [fx, fy, x, y];
        }
      }
      desenhar();
    });
    const soltar = e => {
      if (e) { mao.ver(e); if (e.pointerId !== dono) return; }
      clearTimeout(longo);
      if (!acao) return;
      const a = acao; acao = null;
      if (a.tipo === 'borracha') { if (a.apagou) grava(); desenhar(); return; }
      if (a.tipo === 'nova') {
        const n = a.nova, min = 10 / kTela;
        const ok = n.t === 'livre' ? n.p.length > 4 : Math.hypot(n.a[2] - n.a[0], n.a[3] - n.a[1]) > min;
        if (ok) { pilha.push(n); grava(); selecionar(pilha.length - 1); }
      } else grava();
      desenhar();
    };
    tela.addEventListener('pointerup', soltar);
    tela.addEventListener('pointercancel', soltar);

    m.querySelectorAll('[data-f]').forEach(b => b.onclick = () => {
      ferr = b.dataset.f; m.querySelectorAll('[data-f]').forEach(x => x.classList.toggle('on', x === b));
      $('#ndica').textContent = ferr === 'sel' ? 'Toque numa forma para editá-la. Arraste para mover; as bolinhas brancas redimensionam e a azul gira.' : ferr === 'texto' ? 'Toque onde vai o texto.' : ferr === 'tarja' ? 'Arraste sobre o que não deve aparecer no laudo: rosto, placa, documento ou objeto pessoal. A área fica borrada na cópia do laudo; a foto sem o borrão continua só no aparelho.' : ferr === 'apagar' ? 'Borracha: toque ou passe sobre uma forma para apagá-la. Se a caneta do aparelho tiver botão, ele também apaga.' : 'Arraste sobre a foto para desenhar. Toque longo numa forma para editá-la.';
      if (ferr !== 'sel') selecionar(-1); else painel(pilha[sel] || padrao);
    });
    m.querySelectorAll('[data-cor]').forEach(b => b.onclick = () => pintar(b.dataset.cor));
    $('#ncor').oninput = e => pintar(e.target.value);
    m.querySelectorAll('[data-al]').forEach(b => b.onclick = () => { alvoCor = b.dataset.al; painel(pilha[sel] || padDe(ferr)); });
    $('#nesp').oninput = e => ajusta('e', +e.target.value);
    m.querySelectorAll('[data-tr]').forEach(b => b.onclick = () => ajusta('trac', b.dataset.tr === '1'));
    m.querySelectorAll('[data-pr]').forEach(b => b.onclick = () => ajusta('pre', b.dataset.pr));
    m.querySelectorAll('[data-hl]').forEach(b => b.onclick = () => ajusta('h', +b.dataset.hl));
    $('#nop').oninput = e => ajusta('op', +e.target.value / 100);
    $('#ndel').onclick = () => { if (sel < 0) return; pilha.splice(sel, 1); grava(); selecionar(-1); };
    $('#ndup').onclick = () => {
      const it = pilha[sel]; if (!it) return;
      const d = JSON.parse(JSON.stringify(it)), off = 24 / kTela;
      if (d.p) d.p = d.p.map(v => v + off); else d.a = d.a.map(v => v + off);
      pilha.push(d); grava(); selecionar(pilha.length - 1);
    };
    m.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { const it = pilha[sel]; if (!it) return; const g0 = b.dataset.g; if (g0 === 'esq' || g0 === 'dir') girarItem(it, (g0 === 'dir' ? 1 : -1) * Math.PI / 2, JSON.parse(JSON.stringify(it))); else espelhar(it, g0 === 'ver'); grava(); desenhar(); });
    const volta = s => { pilha.length = 0; pilha.push(...JSON.parse(s)); selecionar(-1); };
    $('#nu').onclick = () => { if (hist.length < 2) return; refazer.push(hist.pop()); volta(hist[hist.length - 1]); };
    $('#nr').onclick = () => { if (!refazer.length) return; const s = refazer.pop(); hist.push(s); volta(s); };

    const sair = async r => { camada.remover(); m.remove(); document.body.style.overflow = ''; removeEventListener('resize', tamanho); await soltarVoltar(); resolver(r); };
    const ini = JSON.stringify(pilha), cancelar = saidaSegura({ mudou: () => JSON.stringify(pilha) !== ini, texto: 'As marcações que você fez nesta foto ainda não foram salvas.', salvar: () => $('#nok').click(), sair }), soltarVoltar = guardarVoltar(cancelar);
    $('#nx').onclick = cancelar;
    $('#nok').onclick = async () => {
      if (!pilha.length) return sair({ blob: null, itens: [] });
      const out = document.createElement('canvas'); out.width = W; out.height = H;
      const c = out.getContext('2d'); c.drawImage(foto, 0, 0); naOrdem(pilha).forEach(it => forma(c, it, 1));
      const blob = await new Promise(r => out.toBlob(r, 'image/jpeg', 0.9));
      sair({ blob, itens: pilha });
    };

    painel(padrao);
    foto.onload = () => { W = foto.naturalWidth; H = foto.naturalHeight; base = Math.max(W, H) / 400; tamanho(); };
    foto.src = src;
    addEventListener('resize', tamanho);
  });
}
