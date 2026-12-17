// Ferramentas de desenho em tela cheia: croqui da planta e assinatura com a S Pen.
// Funcionam com caneta, dedo e mouse (Pointer Events). Com a S Pen, toques da mão são ignorados.

const LW = 1600, LH = 1240;   // tamanho lógico do croqui (proporção do Anexo B)
const GRADE = 20;             // passo da grade (unidades lógicas)

function telaCheia(html) {
  const m = document.createElement('div');
  m.className = 'tela-cheia desenho';
  m.innerHTML = html;
  document.body.appendChild(m);
  document.body.style.overflow = 'hidden';
  const fechar = () => { m.remove(); document.body.style.overflow = ''; };
  return { m, fechar };
}

function pedirTexto(titulo, valor = '') {
  return new Promise(ok => {
    const d = document.createElement('div');
    d.className = 'modal';
    d.innerHTML = `<div class="caixa"><h2>${titulo}</h2><input class="txt-in" value="${valor.replace(/"/g, '&quot;')}" placeholder="ex.: DORM. 1">
      <div class="mbot"><button class="btn sec" data-r="0">Cancelar</button><button class="btn prim" data-r="1">OK</button></div></div>`;
    d.style.zIndex = 70;
    document.body.appendChild(d);
    const inp = d.querySelector('input'); setTimeout(() => inp.focus(), 50);
    const fim = r => { d.remove(); ok(r ? inp.value.trim() : null); };
    d.querySelector('[data-r="0"]').onclick = () => fim(false);
    d.querySelector('[data-r="1"]').onclick = () => fim(true);
    inp.onkeydown = e => { if (e.key === 'Enter') fim(true); };
  });
}

// ---------- CROQUI ----------
// itens: { t:'linha', a:[x1,y1,x2,y2] } · { t:'ret', a:[x,y,w,h] } · { t:'livre', p:[x,y,...] } · { t:'porta', a:[x1,y1,x2,y2] } · { t:'texto', x, y, s }
export function editarCroqui({ itens = [], fundo = null } = {}) {
  return new Promise(resolver => {
    const { m, fechar } = telaCheia(`
      <div class="tc-topo"><b>Desenhar o croqui</b><div class="tc-bt"><button class="btn sec" id="dx">Cancelar</button><button class="btn prim" id="dok">Salvar</button></div></div>
      <div class="ferr" role="toolbar">
        <button data-f="linha" class="on" title="Parede reta">▁ Parede</button>
        <button data-f="ret" title="Cômodo retangular">▭ Cômodo</button>
        <button data-f="porta" title="Porta (abertura)">◜ Porta</button>
        <button data-f="livre" title="Traço livre">✎ Livre</button>
        <button data-f="texto" title="Nome do ambiente">T Texto</button>
        <button data-f="apagar" title="Toque num traço para apagar">⌫ Apagar</button>
        <button id="dund" title="Desfazer">↶</button>
        <button id="dlimpa" title="Limpar tudo">Limpar</button>
      </div>
      <div class="tc-corpo pap"><canvas id="dcv"></canvas></div>
      <p class="mini dica" id="ddica">Parede: arraste de um ponto a outro. As linhas encaixam na grade e em ângulos de 45°.</p>`);
    const cv = m.querySelector('#dcv'), g = cv.getContext('2d');
    let ferr = 'linha', atual = null, penVisto = false;
    const pilha = [...itens];
    const fundoImg = fundo ? Object.assign(new Image(), { src: fundo }) : null;
    if (fundoImg) fundoImg.onload = () => desenhar();
    const dicas = { linha: 'Parede: arraste de um ponto a outro. As linhas encaixam na grade e em ângulos de 45°.', ret: 'Cômodo: arraste na diagonal para desenhar o retângulo.',
      porta: 'Porta: arraste ao longo da parede, do batente até o fim do vão.', livre: 'Livre: desenhe à mão (bancadas, louças, detalhes).', texto: 'Texto: toque onde vai o nome do ambiente.', apagar: 'Apagar: toque sobre um traço ou texto.' };

    function tamanho() {
      const corpo = m.querySelector('.tc-corpo');
      const wMax = corpo.clientWidth - 8, hMax = corpo.clientHeight - 8;
      const k = Math.min(wMax / LW, hMax / LH);
      const dpr = window.devicePixelRatio || 1;
      cv.style.width = `${Math.floor(LW * k)}px`; cv.style.height = `${Math.floor(LH * k)}px`;
      cv.width = Math.floor(LW * k * dpr); cv.height = Math.floor(LH * k * dpr);
      desenhar();
    }
    const esc = () => cv.width / LW;
    const ponto = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * LW / r.width, (e.clientY - r.top) * LH / r.height]; };
    const snap = v => Math.round(v / GRADE) * GRADE;
    function snapLinha(x1, y1, x2, y2) {
      const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy);
      const ang = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4);
      return [x1, y1, snap(x1 + Math.cos(ang) * L), snap(y1 + Math.sin(ang) * L)];
    }

    function desenharItem(c, it, k, cor = '#3A2E29') {
      c.save(); c.scale(k, k); c.strokeStyle = cor; c.fillStyle = cor; c.lineCap = 'round'; c.lineJoin = 'round';
      if (it.t === 'linha') { c.lineWidth = 7; c.beginPath(); c.moveTo(it.a[0], it.a[1]); c.lineTo(it.a[2], it.a[3]); c.stroke(); }
      else if (it.t === 'ret') { c.lineWidth = 7; c.strokeRect(it.a[0], it.a[1], it.a[2], it.a[3]); }
      else if (it.t === 'livre') { c.lineWidth = 3.5; c.beginPath(); c.moveTo(it.p[0], it.p[1]); for (let i = 2; i < it.p.length; i += 2) c.lineTo(it.p[i], it.p[i + 1]); c.stroke(); }
      else if (it.t === 'porta') {
        const [x1, y1, x2, y2] = it.a, L = Math.hypot(x2 - x1, y2 - y1), ang = Math.atan2(y2 - y1, x2 - x1);
        c.lineWidth = 9; c.strokeStyle = '#fff'; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
        c.strokeStyle = cor; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x1 + Math.cos(ang - Math.PI / 2) * L, y1 + Math.sin(ang - Math.PI / 2) * L); c.stroke();
        c.setLineDash([8, 6]); c.beginPath(); c.arc(x1, y1, L, ang - Math.PI / 2, ang); c.stroke(); c.setLineDash([]);
      } else if (it.t === 'texto') { c.font = '600 34px Mont, Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(it.s, it.x, it.y); }
      c.restore();
    }
    function desenhar() {
      const k = esc();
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
      if (atual) desenharItem(g, atual, k, '#B15C34');
    }
    function perto(it, x, y) {
      const dSeg = (x1, y1, x2, y2) => { const L2 = (x2 - x1) ** 2 + (y2 - y1) ** 2; const t = L2 ? Math.max(0, Math.min(1, ((x - x1) * (x2 - x1) + (y - y1) * (y2 - y1)) / L2)) : 0; return Math.hypot(x - (x1 + t * (x2 - x1)), y - (y1 + t * (y2 - y1))); };
      if (it.t === 'linha' || it.t === 'porta') return dSeg(...it.a);
      if (it.t === 'ret') { const [a, b, w, h] = it.a; return Math.min(dSeg(a, b, a + w, b), dSeg(a + w, b, a + w, b + h), dSeg(a, b + h, a + w, b + h), dSeg(a, b, a, b + h)); }
      if (it.t === 'livre') { let d = 1e9; for (let i = 2; i < it.p.length; i += 2) d = Math.min(d, dSeg(it.p[i - 2], it.p[i - 1], it.p[i], it.p[i + 1])); return d; }
      if (it.t === 'texto') return Math.hypot(x - it.x, y - it.y) - 30;
      return 1e9;
    }

    let ini = null;
    cv.addEventListener('pointerdown', async e => {
      if (e.pointerType === 'pen') penVisto = true;
      if (penVisto && e.pointerType === 'touch') return; // apoio da mão sobre a tela
      e.preventDefault();
      const [x, y] = ponto(e);
      if (ferr === 'texto') { const s = await pedirTexto('Nome do ambiente'); if (s) { pilha.push({ t: 'texto', x: snap(x), y: snap(y), s }); desenhar(); } return; }
      if (ferr === 'apagar') {
        let mi = -1, md = 28;
        pilha.forEach((it, i) => { const d = perto(it, x, y); if (d < md) { md = d; mi = i; } });
        if (mi >= 0) { pilha.splice(mi, 1); desenhar(); }
        return;
      }
      cv.setPointerCapture(e.pointerId);
      ini = ferr === 'livre' ? [x, y] : [snap(x), snap(y)];
      atual = ferr === 'livre' ? { t: 'livre', p: [x, y] } : null;
    });
    cv.addEventListener('pointermove', e => {
      if (!ini || (penVisto && e.pointerType === 'touch')) return;
      const [x, y] = ponto(e);
      if (ferr === 'livre') atual.p.push(Math.round(x), Math.round(y));
      else if (ferr === 'ret') atual = { t: 'ret', a: [Math.min(ini[0], snap(x)), Math.min(ini[1], snap(y)), Math.abs(snap(x) - ini[0]), Math.abs(snap(y) - ini[1])] };
      else atual = { t: ferr, a: snapLinha(ini[0], ini[1], x, y) };
      desenhar();
    });
    const soltar = () => {
      if (!ini) return;
      ini = null;
      if (atual) {
        const ok = atual.t === 'livre' ? atual.p.length > 4 : atual.t === 'ret' ? atual.a[2] > 0 && atual.a[3] > 0 : (atual.a[0] !== atual.a[2] || atual.a[1] !== atual.a[3]);
        if (ok) pilha.push(atual);
      }
      atual = null; desenhar();
    };
    cv.addEventListener('pointerup', soltar);
    cv.addEventListener('pointercancel', soltar);

    m.querySelectorAll('[data-f]').forEach(b => b.onclick = () => {
      ferr = b.dataset.f; m.querySelectorAll('[data-f]').forEach(x => x.classList.toggle('on', x === b));
      m.querySelector('#ddica').textContent = dicas[ferr];
    });
    m.querySelector('#dund').onclick = () => { pilha.pop(); desenhar(); };
    m.querySelector('#dlimpa').onclick = () => { if (pilha.length && confirm('Apagar todo o desenho?')) { pilha.length = 0; desenhar(); } };
    m.querySelector('#dx').onclick = () => { fechar(); removeEventListener('resize', tamanho); resolver(null); };
    m.querySelector('#dok').onclick = async () => {
      // exporta em alta resolução, sem a grade
      const k = 1.4, out = document.createElement('canvas'); out.width = LW * k; out.height = LH * k;
      const c = out.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, out.width, out.height);
      if (fundoImg?.complete && fundoImg.naturalWidth) {
        const s = Math.min(out.width / fundoImg.naturalWidth, out.height / fundoImg.naturalHeight);
        const w = fundoImg.naturalWidth * s, h = fundoImg.naturalHeight * s;
        c.globalAlpha = 0.5; c.drawImage(fundoImg, (out.width - w) / 2, (out.height - h) / 2, w, h); c.globalAlpha = 1;
      }
      pilha.forEach(it => desenharItem(c, it, k));
      const blob = await new Promise(r => out.toBlob(r, 'image/png'));
      fechar(); removeEventListener('resize', tamanho);
      resolver({ blob, itens: pilha });
    };
    addEventListener('resize', tamanho);
    requestAnimationFrame(tamanho);
  });
}

// ---------- ASSINATURA ----------
// Traço com espessura variável pela pressão da S Pen (ou pela velocidade, no dedo), suavizado como no Samsung Notes.
export function assinar({ salva = null, nome = '' } = {}) {
  return new Promise(resolver => {
    const { m, fechar } = telaCheia(`
      <div class="tc-topo"><b>Assinatura</b><div class="tc-bt"><button class="btn sec" id="ax">Cancelar</button><button class="btn prim" id="aok">Usar esta assinatura</button></div></div>
      <div class="ferr">
        <button data-cor="#1d1a19" class="on">● Preta</button><button data-cor="#1b3a8a">● Azul</button>
        <button data-esp="2.2">Fina</button><button data-esp="3.2" class="on">Média</button><button data-esp="4.6">Grossa</button>
        <button id="aund">↶ Desfazer</button><button id="alimpa">Limpar</button>

      </div>
      <div class="tc-corpo pap"><div class="ass-area"><canvas id="acv"></canvas><div class="ass-linha"></div><div class="ass-nome">${nome}</div></div></div>
      ${salva ? '<button id="asalva" class="ass-usar">✓ Usar a assinatura salva</button>' : ''}
      <label class="chk ass-pad"><input type="checkbox" id="apad"> Guardar como minha assinatura padrão (tela Empresa)</label>`);
    const cv = m.querySelector('#acv'), g = cv.getContext('2d');
    let cor = '#1d1a19', esp = 3.2, penVisto = false, tr = null, ult = null;
    const tracos = [];
    let dpr = 1;
    function tamanho() {
      const r = cv.parentElement.getBoundingClientRect();
      dpr = Math.max(2, window.devicePixelRatio || 1);
      cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
      cv.style.width = `${r.width}px`; cv.style.height = `${r.height}px`;
      redesenhar();
    }
    // segmento com curva quadrática entre pontos médios e espessura do ponto
    function segmento(c, a, b, cc, k) {
      c.strokeStyle = cc.cor; c.lineCap = 'round'; c.lineJoin = 'round';
      c.lineWidth = Math.max(0.6, (a.w + b.w) / 2) * k;
      c.beginPath(); c.moveTo(a.mx * k, a.my * k); c.quadraticCurveTo(a.x * k, a.y * k, b.mx * k, b.my * k); c.stroke();
    }
    function desenharTraco(c, t, k) {
      if (t.p.length === 1) { const q = t.p[0]; c.fillStyle = t.cor; c.beginPath(); c.arc(q.x * k, q.y * k, q.w * k / 2, 0, 2 * Math.PI); c.fill(); return; }
      for (let i = 1; i < t.p.length; i++) segmento(c, t.p[i - 1], t.p[i], t, k);
    }
    function redesenhar() { g.clearRect(0, 0, cv.width, cv.height); tracos.forEach(t => desenharTraco(g, t, dpr)); }
    const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    function largura(e, x, y) {
      if (e.pointerType === 'pen' && e.pressure > 0) return esp * (0.35 + e.pressure * 1.15);
      if (!ult) return esp;
      const dt = Math.max(1, e.timeStamp - ult.t), v = Math.hypot(x - ult.x, y - ult.y) / dt; // px/ms
      const alvo = esp * Math.max(0.45, Math.min(1.25, 1.3 - v * 0.45));
      return ult.w + (alvo - ult.w) * 0.35;
    }
    function add(e) {
      const [x, y] = pos(e);
      if (ult && Math.hypot(x - ult.x, y - ult.y) < 0.8) return;
      const w = largura(e, x, y);
      const ant = tr.p[tr.p.length - 1];
      const q = { x, y, w, mx: ant ? (ant.x + x) / 2 : x, my: ant ? (ant.y + y) / 2 : y };
      tr.p.push(q);
      if (ant) segmento(g, ant, q, tr, dpr);
      ult = { x, y, w, t: e.timeStamp };
    }
    cv.addEventListener('pointerdown', e => {
      if (e.pointerType === 'pen') penVisto = true;
      if (penVisto && e.pointerType === 'touch') return;
      e.preventDefault(); cv.setPointerCapture(e.pointerId);
      tr = { cor, p: [] }; ult = null; tracos.push(tr); add(e);
      if (tr.p.length === 1) desenharTraco(g, tr, dpr);
    });
    cv.addEventListener('pointermove', e => {
      if (!tr || (penVisto && e.pointerType === 'touch')) return;
      const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      (evs.length ? evs : [e]).forEach(add);
    });
    const fim = () => { if (tr) { const u = tr.p[tr.p.length - 1]; if (tr.p.length > 1) { tr.p.push({ ...u, mx: u.x, my: u.y }); redesenhar(); } } tr = null; ult = null; };
    cv.addEventListener('pointerup', fim); cv.addEventListener('pointercancel', fim);

    m.querySelectorAll('[data-cor]').forEach(b => b.onclick = () => { cor = b.dataset.cor; m.querySelectorAll('[data-cor]').forEach(x => x.classList.toggle('on', x === b)); });
    m.querySelectorAll('[data-esp]').forEach(b => b.onclick = () => { esp = +b.dataset.esp; m.querySelectorAll('[data-esp]').forEach(x => x.classList.toggle('on', x === b)); });
    m.querySelector('#aund').onclick = () => { tracos.pop(); redesenhar(); };
    m.querySelector('#alimpa').onclick = () => { tracos.length = 0; redesenhar(); };
    const sair = r => { fechar(); removeEventListener('resize', tamanho); resolver(r); };
    m.querySelector('#ax').onclick = () => sair(null);
    const bs = m.querySelector('#asalva'); if (bs) bs.onclick = () => sair({ usarSalva: true });
    m.querySelector('#aok').onclick = async () => {
      if (!tracos.some(t => t.p.length)) { alert('Assine no espaço acima da linha.'); return; }
      // recorta o espaço vazio e exporta em PNG transparente
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      tracos.forEach(t => t.p.forEach(q => { x0 = Math.min(x0, q.x - q.w); y0 = Math.min(y0, q.y - q.w); x1 = Math.max(x1, q.x + q.w); y1 = Math.max(y1, q.y + q.w); }));
      const pad = 6, k = 3, out = document.createElement('canvas');
      out.width = Math.ceil((x1 - x0 + 2 * pad) * k); out.height = Math.ceil((y1 - y0 + 2 * pad) * k);
      const c = out.getContext('2d'); c.translate((pad - x0) * k, (pad - y0) * k);
      tracos.forEach(t => desenharTraco(c, t, k));
      const blob = await new Promise(r => out.toBlob(r, 'image/png'));
      sair({ blob, padrao: m.querySelector('#apad').checked });
    };
    addEventListener('resize', tamanho);
    requestAnimationFrame(tamanho);
  });
}
