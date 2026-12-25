// Assinatura com a S Pen em tela cheia (o editor do croqui fica em croqui.js).
// Funciona com caneta, dedo e mouse (Pointer Events). A borracha apaga só o trecho tocado; o botão da S Pen também apaga.
import { camadaCaneta, filtroMao } from './caneta.js';
import { guardarVoltar, saidaSegura } from './seguro.js';

const LW = 1600, LH = 1240;   // tamanho lógico do croqui (proporção do Anexo B)
const GRADE = 20;             // passo da grade (unidades lógicas)

function telaCheia(html) {
  const m = document.createElement('div');
  m.className = 'tela-cheia desenho'; m.dataset.tut = 'e-assinar';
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


// ---------- ASSINATURA ----------
// Traço com espessura variável pela pressão da S Pen (ou pela velocidade, no dedo), suavizado como no Samsung Notes.
export function assinar({ salva = null, nome = '', semPadrao = false, titulo = 'Assinatura' } = {}) {
  return new Promise(resolver => {
    const { m, fechar } = telaCheia(`
      <div class="tc-topo"><b>${titulo}</b><div class="tc-bt"><button class="btn sec" id="ax">Cancelar</button><button class="btn prim" id="aok">Usar esta assinatura</button></div></div>
      <div class="ferr">
        <button data-cor="#1d1a19" class="on">● Preta</button><button data-cor="#1b3a8a">● Azul</button>
        <button data-esp="2.2">Fina</button><button data-esp="3.2" class="on">Média</button><button data-esp="4.6">Grossa</button>
        <button id="aborr">⌫ Apagar</button><button id="aund">↶ Desfazer</button><button id="alimpa">Limpar tudo</button>

      </div>
      <div class="tc-corpo pap"><div class="ass-area"><canvas id="acv"></canvas><div class="ass-linha"></div><div class="ass-nome">${nome}</div></div></div>
      ${salva ? '<button id="asalva" class="ass-usar">✓ Usar a assinatura salva</button>' : ''}
      ${semPadrao ? '' : '<label class="chk ass-pad"><input type="checkbox" id="apad"> Guardar como minha assinatura padrão (tela Empresa)</label>'}`);
    const cv = m.querySelector('#acv'), g = cv.getContext('2d');
    let cor = '#1d1a19', esp = 3.2, tr = null, ult = null, borr = null, modoBorr = false, penBotao = false; const mao = filtroMao(), hist = [];
    let tracos = [];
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
    const tela = cv.parentElement, foto = () => JSON.stringify(tracos), guardar = () => { hist.push(foto()); };
    // borracha: tira só o trecho do traço que está debaixo da ponta
    function apagarEm(x, y) {
      const R = 10; let mudou = false;
      tracos = tracos.flatMap(t => {
        const perto = q => Math.hypot(q.x - x, q.y - y) < R + q.w / 2;
        if (!t.p.some((q, i) => perto(q) || (i && dSeg(x, y, t.p[i - 1], q) < R))) return [t];
        mudou = true; const den = [];   // adensa o traço para o corte sair no lugar certo
        t.p.forEach((q, i) => { const a = t.p[i - 1]; if (a) { const n = Math.ceil(Math.hypot(q.x - a.x, q.y - a.y) / 3); for (let k = 1; k < n; k++) { const f = k / n; den.push({ x: a.x + (q.x - a.x) * f, y: a.y + (q.y - a.y) * f, w: a.w + (q.w - a.w) * f }); } } den.push({ ...q }); });
        const partes = []; let cur = []; den.forEach(q => { if (perto(q)) { if (cur.length > 1) partes.push(cur); cur = []; } else cur.push(q); }); if (cur.length > 1) partes.push(cur);
        return partes.map(p => ({ cor: t.cor, p: p.map((q, i) => ({ x: q.x, y: q.y, w: q.w, mx: i ? (p[i - 1].x + q.x) / 2 : q.x, my: i ? (p[i - 1].y + q.y) / 2 : q.y })) }));
      });
      if (mudou) redesenhar(); return mudou;
    }
    const dSeg = (x, y, a, b) => { const dx = b.x - a.x, dy = b.y - a.y, L2 = dx * dx + dy * dy, t = L2 ? Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / L2)) : 0; return Math.hypot(x - a.x - t * dx, y - a.y - t * dy); };
    const passar = (x, y) => { const [a, b] = borr.ult || [x, y], n = Math.max(1, Math.ceil(Math.hypot(x - a, y - b) / 5)); for (let i = 1; i <= n; i++) if (apagarEm(a + (x - a) * i / n, b + (y - b) * i / n)) borr.fez = true; borr.ult = [x, y]; };
    const fimBorr = () => { if (borr && !borr.fez) hist.pop(); borr = null; };
    // botão da S Pen (o navegador não entrega como toque: ver caneta.js)
    const camada = camadaCaneta({ tela, cv, apagar: (cx, cy) => { mao.usou(); if (!borr) { guardar(); borr = {}; } const r = cv.getBoundingClientRect(); passar(cx - r.left, cy - r.top); }, fim: fimBorr });
    const botao = e => e.pointerType !== 'touch' && !!((e.buttons & 2) || (e.buttons & 32) || e.button === 2 || e.button === 5);
    tela.addEventListener('pointerdown', e => {
      mao.ver(e); if (tr && e.pointerType === 'pen' && tr_tipo === 'touch') { tracos.pop(); hist.pop(); tr = null; redesenhar(); }   // era a mão apoiada
      if (mao.mao(e) || tr || borr) return;
      e.preventDefault(); cv.setPointerCapture(e.pointerId); guardar();
      if (modoBorr || botao(e) || penBotao) { borr = { id: e.pointerId }; passar(...pos(e)); return; }
      tr = { cor, p: [] }; tr_id = e.pointerId; tr_tipo = e.pointerType; ult = null; tracos.push(tr); add(e);
      if (tr.p.length === 1) desenharTraco(g, tr, dpr);
    });
    let tr_id = -1, tr_tipo = '';
    tela.addEventListener('pointermove', e => {
      mao.ver(e); if (e.pointerType === 'pen') penBotao = botao(e);
      const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [], ev = evs.length ? evs : [e];
      if (borr) { if (borr.id === e.pointerId) ev.forEach(q => passar(...pos(q))); return; }
      if (tr && tr_id === e.pointerId) ev.forEach(add);
    });
    const fim = e => {
      mao.ver(e);
      if (borr && borr.id === e.pointerId) { fimBorr(); return; }
      if (!tr || tr_id !== e.pointerId) return;
      const u = tr.p[tr.p.length - 1]; if (tr.p.length > 1) { tr.p.push({ ...u, mx: u.x, my: u.y }); redesenhar(); }
      tr = null; ult = null;
    };
    tela.addEventListener('pointerup', fim); tela.addEventListener('pointercancel', fim);

    const modo = b => { modoBorr = b; m.querySelector('#aborr').classList.toggle('on', b); };
    m.querySelectorAll('[data-cor]').forEach(b => b.onclick = () => { modo(false); cor = b.dataset.cor; m.querySelectorAll('[data-cor]').forEach(x => x.classList.toggle('on', x === b)); });
    m.querySelectorAll('[data-esp]').forEach(b => b.onclick = () => { modo(false); esp = +b.dataset.esp; m.querySelectorAll('[data-esp]').forEach(x => x.classList.toggle('on', x === b)); });
    m.querySelector('#aborr').onclick = () => modo(!modoBorr);
    m.querySelector('#aund').onclick = () => { if (!hist.length) return; tracos = JSON.parse(hist.pop()); redesenhar(); };
    m.querySelector('#alimpa').onclick = () => { if (!tracos.length) return; guardar(); tracos = []; modo(false); redesenhar(); };
    const sair = async r => { camada.remover(); fechar(); removeEventListener('resize', tamanho); await soltarVoltar(); resolver(r); };
    const cancelar = saidaSegura({ mudou: () => tracos.length > 0, texto: 'A assinatura feita agora ainda não foi usada.', salvar: () => m.querySelector('#aok').click(), rotulo: 'Usar esta assinatura', sair }), soltarVoltar = guardarVoltar(cancelar);
    m.querySelector('#ax').onclick = cancelar;
    const bs = m.querySelector('#asalva'); if (bs) bs.onclick = () => sair({ usarSalva: true });
    m.querySelector('#aok').onclick = async () => {
      if (!tracos.some(t => t.p.length)) { alert('Assine no espaço acima da linha.'); return; }
      // recorta o espaço vazio e exporta em PNG transparente
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      tracos.forEach(t => t.p.forEach(q => { x0 = Math.min(x0, q.x - q.w); y0 = Math.min(y0, q.y - q.w); x1 = Math.max(x1, q.x + q.w); y1 = Math.max(y1, q.y + q.w); }));
      // o recorte vai até a linha de assinatura (se o traço passar dela, vai até o fim do traço); guarda onde a linha ficou para o PDF repetir a posição
      const cr = cv.getBoundingClientRect(), lr = m.querySelector('.ass-linha').getBoundingClientRect(), yLinha = lr.top - cr.top, lw = lr.width;
      const pad = 6, k = 3, out = document.createElement('canvas'), yTopo = y0 - pad, yFim = Math.max(y1 + pad, yLinha), altura = yFim - yTopo;
      out.width = Math.ceil((x1 - x0 + 2 * pad) * k); out.height = Math.ceil(altura * k);
      const c = out.getContext('2d'); c.translate((pad - x0) * k, -yTopo * k);
      tracos.forEach(t => desenharTraco(c, t, k));
      const blob = await new Promise(r => out.toBlob(r, 'image/png'));
      sair({ blob, padrao: !!m.querySelector('#apad')?.checked, meta: { base: Math.max(0.05, Math.min(1, (yLinha - yTopo) / altura)), w: x1 - x0 + 2 * pad, lw } });
    };
    addEventListener('resize', tamanho);
    requestAnimationFrame(tamanho);
  });
}
