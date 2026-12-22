// Botão da S Pen no Chrome e no Samsung Internet (Android).
// Com o botão da caneta apertado, o navegador trata o traço como "selecionar texto" e NÃO entrega o toque à página (nenhum pointerdown chega).
// O que chega é: no toque simples, um "contextmenu"; no traço arrastado, uma seleção de texto que acompanha a caneta.
// Por isso há uma camada transparente de texto sobre o desenho: a seleção feita nela diz por onde a caneta passou, e ali a borracha apaga.

export function camadaCaneta({ tela, cv, apagar, fim, info = () => {} }) {
  const cam = document.createElement('div');
  cam.className = 'cam-caneta'; cam.setAttribute('aria-hidden', 'true');
  const txt = document.createTextNode(''); cam.appendChild(txt); tela.appendChild(cam);
  let tam = '';
  function posicionar() {
    cam.style.display = 'none';   // sem a camada, a rolagem volta ao limite real do papel
    const w = tela.clientWidth, h = tela.clientHeight, l = tela.scrollLeft, t = tela.scrollTop;
    cam.style.display = '';
    Object.assign(cam.style, { left: `${l}px`, top: `${t}px`, width: `${w}px`, height: `${h}px` });
    if (tam !== `${w}x${h}`) { tam = `${w}x${h}`; const li = '.'.repeat(Math.ceil(w / 3) + 2); txt.data = Array(Math.ceil(h / 10) + 1).fill(li).join('\n'); }
  }
  const aoRolar = () => { cam.style.left = `${tela.scrollLeft}px`; cam.style.top = `${tela.scrollTop}px`; };
  tela.addEventListener('scroll', aoRolar);
  const ro = new ResizeObserver(posicionar); ro.observe(tela); ro.observe(cv); posicionar();

  // toques normais não podem selecionar texto nem abrir o menu do navegador
  const nosso = e => e.target === cam || e.target === cv;
  tela.addEventListener('touchstart', e => { if (nosso(e) && e.cancelable) e.preventDefault(); }, { passive: false });
  tela.addEventListener('mousedown', e => { if (nosso(e)) e.preventDefault(); });
  tela.addEventListener('dragstart', e => e.preventDefault());

  const contato = new Map(); let ultMouse = 0, ult = null, menu = null, relogio = 0, usando = false;
  const encerrar = () => {
    clearTimeout(relogio); if (!usando) return; usando = false; ult = null;
    const s = getSelection(); if (s && s.rangeCount && cam.contains(s.anchorNode)) s.removeAllRanges();
    fim();
  };
  const passar = (x, y, origem) => {
    usando = true; clearTimeout(relogio); relogio = setTimeout(encerrar, 1500);
    const [a, b] = ult || [x, y], n = Math.max(1, Math.ceil(Math.hypot(x - a, y - b) / 2));
    for (let i = ult ? 1 : n; i <= n; i++) apagar(a + (x - a) * i / n, b + (y - b) * i / n);
    ult = [x, y]; info(`Caneta: botão apertado (${origem}) → BORRACHA`);
  };
  tela.addEventListener('pointerdown', e => {
    encerrar(); contato.set(e.pointerId, [e.clientX, e.clientY, e.pointerType]);
    // a medida que estava sendo digitada é confirmada; se ela abrir uma pergunta, este toque não desenha
    const at = document.activeElement; if (nosso(e) && at && /^(INPUT|TEXTAREA|SELECT)$/.test(at.tagName)) { at.blur(); if (document.querySelector('.modal')) { e.stopImmediatePropagation(); e.preventDefault(); } }
  }, true);
  tela.addEventListener('pointermove', e => { if (e.pointerType === 'pen') encerrar(); const c = contato.get(e.pointerId); if (c) { c[0] = e.clientX; c[1] = e.clientY; } }, true);
  const solta = e => { contato.delete(e.pointerId); if (e.pointerType === 'mouse') ultMouse = performance.now(); };
  addEventListener('pointerup', solta, true); addEventListener('pointercancel', solta, true);
  // há um toque normal em andamento neste ponto? (então o evento não veio do botão da caneta)
  const tocando = (x, y) => [...contato.values()].some(c => c[2] !== 'touch' || Math.hypot(c[0] - x, c[1] - y) < 60);

  tela.addEventListener('contextmenu', e => {
    e.preventDefault();
    if (tocando(e.clientX, e.clientY) || performance.now() - ultMouse < 400) return;
    menu = [e.clientX, e.clientY, performance.now()]; ult = null;
    passar(e.clientX, e.clientY, 'toque');
  });
  const lugar = (no, off) => {
    if (no !== txt) return null; const r = document.createRange(), k = Math.min(off, txt.length - 1);
    r.setStart(txt, k); r.setEnd(txt, k + 1); const c = r.getClientRects()[0]; return c ? [off > k ? c.right : c.left, c.top + c.height / 2] : null;
  };
  const aoSelecionar = () => {
    const s = getSelection(); if (!s || !s.rangeCount || !cam.contains(s.anchorNode) || !cam.contains(s.focusNode)) return;
    const f = lugar(s.focusNode, s.focusOffset), a = lugar(s.anchorNode, s.anchorOffset); if (!f) return;
    if (tocando(...f)) { s.removeAllRanges(); return; }
    if (menu && performance.now() - menu[2] < 500 && Math.hypot(menu[0] - f[0], menu[1] - f[1]) < 25) return;   // mesma batida já tratada
    if (!ult && a) passar(a[0], a[1], 'traço');
    passar(f[0], f[1], 'traço');
  };
  document.addEventListener('selectionchange', aoSelecionar);
  return { remover() { clearTimeout(relogio); ro.disconnect(); document.removeEventListener('selectionchange', aoSelecionar); removeEventListener('pointerup', solta, true); removeEventListener('pointercancel', solta, true); } };
}

// Caneta e dedo convivem: o dedo desenha normalmente. Só é ignorado (mão apoiada) enquanto a caneta está em uso:
// encostada, pairando sobre a tela ou usada há menos de 1 segundo; ou quando a área de contato é grande demais para um dedo.
export function filtroMao() {
  let ult = -1e9, contato = false, usou = false;
  return {
    ver(e) { if (e.pointerType !== 'pen') return; usou = true; ult = performance.now(); if (e.type === 'pointerdown') contato = true; if (e.type === 'pointerup' || e.type === 'pointercancel') contato = false; },
    usou() { usou = true; ult = performance.now(); },
    mao: e => e.pointerType === 'touch' && (contato || performance.now() - ult < 1000 || (usou && Math.max(e.width || 0, e.height || 0) > 70)),
  };
}
