// Barra com as partes de uma tela comprida: fica presa abaixo do título, leva direto à parte tocada e mostra onde a pessoa está.
const raiz = document.querySelector('#app');
let visto = null, lado = { h: '', x: 0 };
// a altura do título muda quando o nome ocupa duas linhas: o que fica preso abaixo dele acompanha
const ro = new ResizeObserver(() => { if (visto?.isConnected) document.documentElement.style.setProperty('--topo', `${visto.offsetHeight}px`); });
new MutationObserver(() => { const t = raiz.querySelector('.topo'); if (t && t !== visto) { ro.disconnect(); visto = t; ro.observe(t); } }).observe(raiz, { childList: true });

const CURTOS = { 'Pacotes de itens': 'Pacotes', 'Opcionais do laudo': 'Opcionais', 'Número e opcionais do laudo': 'Número e opcionais', 'Documentos recebidos': 'Documentos', 'Equipamentos usados': 'Equipamentos', 'Quem fez a vistoria e o laudo': 'Responsável', 'Descrição do imóvel': 'Descrição', 'Descrição da via': 'Descrição', 'Proprietário ou ocupante': 'Ocupante', 'Quem acompanhou pela via (opcional)': 'Acompanhante', 'Edificação vistoriada': 'Edificação', 'Via pública vistoriada': 'Via', 'Nível da vistoria': 'Nível', 'O que será investigado': 'Temas', 'Pedido e relato': 'Pedido', 'Causas que combinam com o relato': 'Causas', 'Sintoma em detalhe': 'Sintoma' };
const curto = t => (/^Quem fez o /.test(t) ? 'Responsável' : 0) || CURTOS[t] || CURTOS[t.replace(/(parecer|relatório|documento)$/, 'laudo')] || t.replace(/: triagem$/, '');
export const partesDosTitulos = (cx = raiz) => [...cx.querySelectorAll('main h2')].map(el => ({ el, t: curto([...el.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join(' ').trim()) })).filter(p => p.t);

// partes: [{ el, t: nome, n: '3/9', ok: tudo pronto }]; frente: botão fixo à esquerda { t, ok, f }; min: com menos partes que isso, a barra não aparece
export function indice(partes, frente = null, min = 4) {
  raiz.querySelector('.indice')?.remove();
  const topo = raiz.querySelector('.topo'); if (!topo || partes.length < min) return null;
  const nav = document.createElement('nav'); nav.className = 'indice'; nav.setAttribute('aria-label', 'Partes desta tela');
  const bt = (cl, t) => { const b = document.createElement('button'); b.type = 'button'; b.className = cl; b.append(t); return b; };
  if (frente) { const b = bt(`ind-f${frente.ok ? ' ok' : ''}`, frente.t); if (frente.f) b.onclick = frente.f; else b.disabled = true; nav.append(b); }
  const sai = new AbortController(), op = { passive: true, signal: sai.signal };   // a barra saiu da tela: para de acompanhar a rolagem
  let alvo = -1; ['wheel', 'touchmove'].forEach(e => addEventListener(e, () => { alvo = -1; }, op));   // parte tocada: vale no fim da tela, onde o título não chega a subir
  const bs = partes.map((p, i) => {
    const b = bt(`ind-p${p.ok ? ' ok' : ''}`, p.t); if (p.n && !p.ok) { const s = document.createElement('small'); s.textContent = p.n; b.append(' ', s); }
    b.onclick = () => { alvo = i; ir(p.el); marcar(); }; nav.append(b); return b;
  });
  topo.after(nav); if (lado.h === location.hash) nav.scrollLeft = lado.x;
  let on = -1, pede = 0;
  const ver = () => {
    pede = 0; if (!nav.isConnected) return sai.abort();
    const r = nav.getBoundingClientRect().bottom, tops = partes.map(p => (p.el.isConnected ? p.el.getBoundingClientRect().top : 1e9)), fim = scrollY + innerHeight >= document.documentElement.scrollHeight - 4;
    // vale o primeiro título logo abaixo da barra; sem título ali, a parte que está passando por ela
    let k = tops.findIndex(t => t >= r - 8 && t <= r + Math.min(120, innerHeight * 0.15)); if (k < 0) k = tops.reduce((a, t, i) => (t < r ? i : a), 0); if (fim && partes.at(-1).el.getBoundingClientRect().top < innerHeight) k = alvo >= 0 && tops[alvo] < innerHeight ? alvo : partes.length - 1;
    if (k === on) return; bs[on]?.classList.remove('on'); bs[on]?.removeAttribute('aria-current'); on = k; const b = bs[k]; b.classList.add('on'); b.setAttribute('aria-current', 'true');
    const f = nav.querySelector('.ind-f')?.offsetWidth || 0, a = b.offsetLeft - f - 12, z = b.offsetLeft + b.offsetWidth + 12 - nav.clientWidth;
    if (nav.scrollLeft > a) nav.scrollLeft = a; else if (nav.scrollLeft < z) nav.scrollLeft = z; lado = { h: location.hash, x: nav.scrollLeft };
  };
  const marcar = () => { if (!pede) pede = requestAnimationFrame(ver); };
  addEventListener('scroll', marcar, op); nav.addEventListener('scroll', () => { lado = { h: location.hash, x: nav.scrollLeft }; }, { passive: true }); marcar();
  // bolinha na parte que tem algo a preencher: 'r' falta, 'a' conferir, '' nada
  return { nav, sinal: (el, g) => { const b = bs[partes.findIndex(p => p.el === el)]; if (!b) return; if (g) b.dataset.p = g; else delete b.dataset.p; b.title = g === 'r' ? 'Falta preencher algo aqui' : g === 'a' ? 'Há algo para conferir aqui' : ''; } };
}
const calmo = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const abrirEm = el => { for (let d = el?.closest('details'); d; d = d.parentElement.closest('details')) d.open = true; };   // o que está dentro de uma parte fechada só aparece com ela aberta
export function ir(el, bloco = 'start') { abrirEm(el); el.scrollIntoView({ block: bloco, behavior: calmo() ? 'auto' : 'smooth' }); }
// "Faltam N": vai ao primeiro ponto sem resposta dali para baixo; com ele ainda na tela, o toque seguinte vai para o próximo. els: pontos sem resposta; chave(el): o código de cada um
let ultimo = '', quando = 0;
export function irAoProximo(els, chave) {
  const l = [...els], y = (raiz.querySelector('.indice')?.getBoundingClientRect().bottom || 60) + 90, i = l.findIndex(x => chave(x) === ultimo), r = l[i]?.getBoundingClientRect();
  const e = (r && ((r.top > y - 90 && r.top < innerHeight) || Date.now() - quando < 1200) ? l[i + 1] : l.find(x => x.getBoundingClientRect().top > y)) || l[0]; if (!e) return;
  ultimo = chave(e); quando = Date.now(); ir(e, 'center'); e.classList.add('aqui'); setTimeout(() => e.classList.remove('aqui'), 1800);
}
