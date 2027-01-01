// Editor do croqui (v4): paredes, cômodos, portas (de giro e de correr), elementos com encaixe na parede, seleção simples e múltipla,
// medidas editáveis (comprimento da parede, largura e profundidade dos elementos) e escala pela cota (desenhe a cota e informe a medida real).
// Abas: Elementos (inserir e ajustar) e Ambientes (medidas L × C, partes extras para ambientes em L, área e pé-direito).
// Funciona com S Pen, dedo e mouse. Com a S Pen, toques da mão são ignorados; o botão da caneta (ou a ponta de borracha) apaga.

import { montarRede, acharAlvo, esticar, resolver as ajustarRede } from './ajuste.js';
import { camadaCaneta, filtroMao } from './caneta.js';
import { gravador, cortarParede } from './cad.js';
import { perguntar, podeFechar, guardarVoltar, saidaSegura } from './seguro.js';
import { lerNum } from './numero.js';
import { recolher, celular } from './recolher.js';
import { pedirComodo, encaixe, dentroDe } from './comodo.js';
import { ESCADAS, ehEscada, desenharEscada, degraus, janelaDetalhe, folhaEscada, temLance, larguraLance, numeros, conferir as conferirEscada, sugerir as sugerirEscada } from './escada.js';
import { CMD, FERRAMENTAS, grupoDe, barraHtml, linhaHtml, ligarBarra } from './barracad.js';
import { aparar, estender, unir } from './cortar.js';
import { entregar } from './aparelho.js';

const LW0 = 1600, LH0 = 1240;   // papel inicial (proporção do Anexo B); pode ser ampliado
const GRADE = 20;
const MEIA_PAREDE = 3.5;      // metade da espessura do traço da parede
const UPM_PADRAO = 120;       // unidades por metro enquanto a escala não é ajustada
const ESP_PADRAO = 0.15;      // espessura das paredes (m) em um croqui novo

// Biblioteca de elementos: largura × profundidade em metros; "parede" = fica dentro da parede (janela); h = planta humanizada.
// ed = como o tamanho pode ser editado: 'wd' (largura e profundidade, padrão), 'w' (só a largura) ou 'prop' (só o tamanho, sempre proporcional)
const LIB = {
  bacia: { n: 'Bacia sanitária', s: 'Bacia', w: 0.38, d: 0.68, enc: true, ed: 'prop' },
  lavatorio: { n: 'Lavatório', s: 'Lavatório', w: 0.5, d: 0.42, enc: true },
  chuveiro: { n: 'Box / área molhada', s: 'Box', w: 0.9, d: 0.9, enc: true, cx: true },   // cx = gruda por qualquer lado, sem girar sozinho
  ralo: { n: 'Ralo', s: 'Ralo', w: 0.15, d: 0.15, enc: false, ed: 'prop' },
  pia: { n: 'Pia de cozinha', s: 'Pia', w: 1.2, d: 0.55, enc: true },
  tanque: { n: 'Tanque', s: 'Tanque', w: 0.6, d: 0.55, enc: true },
  quadro: { n: 'Quadro de luz', s: 'Q. de luz', w: 0.45, d: 0.12, enc: true, ed: 'w' },
  ar: { n: 'Ar-condicionado', s: 'Ar-cond.', w: 0.85, d: 0.22, enc: true, ed: 'prop' },
  gas: { n: 'Ponto de gás', s: 'Gás', w: 0.25, d: 0.25, enc: true, ed: 'prop' },
  registro: { n: 'Registro', s: 'Registro', w: 0.14, d: 0.14, enc: true, ed: 'prop' },
  janela: { n: 'Janela', s: 'Janela', w: 1.2, d: 0.15, enc: true, parede: true, ed: 'w' },
  // estrutura e shafts (g = 'e'): traço técnico, com a identificação dentro
  pilar: { n: 'Pilar', s: 'Pilar', w: 0.3, d: 0.3, enc: false, g: 'e' },
  viga: { n: 'Viga (projeção)', s: 'Viga', w: 3, d: 0.15, enc: false, g: 'e' },
  shaftE: { n: 'Shaft de esgoto', s: 'Shaft esgoto', w: 0.5, d: 0.5, enc: true, g: 'e' },
  shaftP: { n: 'Shaft de água pluvial', s: 'Shaft pluvial', w: 0.5, d: 0.5, enc: true, g: 'e' },
  shaftA: { n: 'Shaft de água pressurizada', s: 'Shaft água', w: 0.5, d: 0.5, enc: true, g: 'e' },
  shaftC: { n: 'Shaft de ar-condicionado', s: 'Shaft ar-cond.', w: 0.4, d: 0.4, enc: true, g: 'e' },
  shaftO: { n: 'Shaft (outro uso)', s: 'Shaft outro', w: 0.5, d: 0.5, enc: true, g: 'e' },
  ...ESCADAS,
  fogao: { n: 'Fogão', s: 'Fogão', w: 0.55, d: 0.6, enc: true, h: true, ed: 'prop' },
  geladeira: { n: 'Geladeira', s: 'Geladeira', w: 0.7, d: 0.7, enc: true, h: true, ed: 'prop' },
  tv: { n: 'TV / painel', s: 'TV', w: 1.0, d: 0.1, enc: true, h: true, ed: 'w' },
  cama: { n: 'Cama', s: 'Cama', w: 1.4, d: 1.9, enc: false, h: true },
  sofa: { n: 'Sofá', s: 'Sofá', w: 2.0, d: 0.9, enc: true, h: true },
  mesa: { n: 'Mesa', s: 'Mesa', w: 1.6, d: 0.9, enc: false, h: true },
  mesar: { n: 'Mesa redonda', s: 'Mesa redonda', w: 1.1, d: 1.1, enc: false, h: true, ed: 'prop' },
  armario: { n: 'Guarda-roupa / armário', s: 'Armário', w: 1.8, d: 0.6, enc: true, h: true },
  cadeira: { n: 'Cadeira', s: 'Cadeira', w: 0.45, d: 0.5, enc: false, h: true },
  lavar: { n: 'Máquina de lavar roupa', s: 'Lava-roupa', w: 0.65, d: 0.65, enc: true, h: true },
  louca: { n: 'Máquina de lavar louça', s: 'Lava-louça', w: 0.6, d: 0.6, enc: true, h: true },
  micro: { n: 'Forno / micro-ondas', s: 'Forno / micro', w: 0.6, d: 0.45, enc: true, h: true },
  poltrona: { n: 'Poltrona', s: 'Poltrona', w: 0.85, d: 0.85, enc: false, h: true },
  centro: { n: 'Mesa de centro', s: 'Mesa centro', w: 1.0, d: 0.6, enc: false, h: true },
  criado: { n: 'Criado-mudo', s: 'Criado-mudo', w: 0.45, d: 0.4, enc: true, h: true },
  escriv: { n: 'Escrivaninha', s: 'Escrivaninha', w: 1.2, d: 0.6, enc: true, h: true },
  banheira: { n: 'Banheira', s: 'Banheira', w: 1.6, d: 0.75, enc: true, h: true },
};

// cadeiras ao redor da mesa: [x, y, giro] em metros; primeiro os lados maiores, depois as cabeceiras
const MAX_CAD = 8, FORA_CAD = 0.36;
function cadeiras(q, w, d) {
  const [a, b, e, r] = [[0, 0, 0, 0], [1, 0, 0, 0], [1, 1, 0, 0], [1, 1, 1, 0], w >= 1.15 ? [2, 2, 0, 0] : [1, 1, 1, 1], [2, 2, 1, 0], [2, 2, 1, 1], [3, 3, 1, 0], [3, 3, 1, 1]][Math.max(0, Math.min(MAX_CAD, q || 0))], out = [];
  const lado = (n, y, g) => { for (let i = 0; i < n; i++) out.push([w * ((i + 0.5) / n - 0.5), y, g, Math.min(0.45, w / n * 0.86)]); };
  lado(a, -d / 2 - 0.14, 0); lado(b, d / 2 + 0.14, Math.PI);
  if (e) out.push([-w / 2 - 0.14, 0, -Math.PI / 2, Math.min(0.45, d * 0.86)]); if (r) out.push([w / 2 + 0.14, 0, Math.PI / 2, Math.min(0.45, d * 0.86)]);
  return out;
}

const bancada = (it, w, d, u) => (it.fm ? Math.min((it.b || 0.55) * u, d, w / (it.fm === 'U' ? 2.2 : 1)) : d);   // profundidade da bancada da pia em L ou U
function simbolo(c, tipo, w, d, u, it = {}) {
  const x0 = -w / 2, y0 = -d / 2;
  const R = (x, y, ww, hh) => c.strokeRect(x, y, ww, hh);
  const E = (cx, cy, rx, ry, fill) => { c.beginPath(); c.ellipse(cx, cy, Math.max(rx, 0.5), Math.max(ry, 0.5), 0, 0, 2 * Math.PI); fill ? c.fill() : c.stroke(); };
  // rótulo do elemento: fica em pé mesmo com o elemento girado (it.tr = giro próprio do rótulo, quando o desenho é girado com os textos)
  const gt = (it.tr || 0) - (it.r || 0), deLado = Math.abs(Math.sin(gt)) > 0.7;
  const T = (s, size, x = 0, y = 0) => { c.save(); c.translate(x, y); if (it.m) c.scale(-1, 1); c.rotate(gt); c.font = `700 ${size}px Mont, Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, 0, 0); c.restore(); };
  if (ehEscada(tipo)) return desenharEscada(c, tipo, w, d, u, it);
  switch (tipo) {
    case 'bacia': R(x0, y0, w, d * 0.26); E(0, y0 + d * 0.26 + d * 0.37, w * 0.46, d * 0.36); break;
    case 'lavatorio': { R(x0, y0, w, d); const rx = Math.min(0.17 * u, w * 0.4), ry = Math.min(0.13 * u, d * 0.38); E(0, 0, rx, ry); E(0, -(d / 2 + ry) / 2, Math.min(w, d) * 0.04, Math.min(w, d) * 0.04, true); break; }
    case 'chuveiro': R(x0, y0, w, d); c.beginPath(); c.moveTo(x0, y0); c.lineTo(-x0, -y0); c.moveTo(-x0, y0); c.lineTo(x0, -y0); c.stroke(); E(0, 0, Math.min(w, d) * 0.07, Math.min(w, d) * 0.07); break;
    case 'ralo': E(0, 0, w / 2, d / 2); c.beginPath(); c.moveTo(-w * 0.3, 0); c.lineTo(w * 0.3, 0); c.moveTo(0, -d * 0.3); c.lineTo(0, d * 0.3); c.stroke(); break;
    case 'pia': {
      const U = it.fm === 'U', b = bancada(it, w, d, u), d2 = U ? Math.min(d, (it.d2 || d / u) * u) : 0;
      if (b === d && !it.fm) R(x0, y0, w, d);
      else { c.beginPath(); [[x0, y0], [-x0, y0], ...(U ? [[-x0, y0 + d2], [-x0 - b, y0 + d2], [-x0 - b, y0 + b]] : [[-x0, y0 + b]]), [x0 + b, y0 + b], [x0 + b, y0 + d], [x0, y0 + d]].forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.stroke(); }
      // cuba(s): no fundo ou em um dos braços; cq = quanto anda do meio do trecho (m)
      const q = !it.fm ? 'f' : it.cl === 'd' && !U ? 'f' : it.cl || 'f', a0 = q === 'f' ? x0 + (it.fm ? b : 0) : y0 + b, a1 = q === 'f' ? -x0 - (U ? b : 0) : y0 + (q === 'd' ? d2 : d), L = Math.max(a1 - a0, b * 0.3);
      const n = it.nc || 1, vao = 0.05 * u, cw = Math.min(0.5 * u, L * 0.8 / n), cd = Math.min(0.36 * u, b * 0.72), tot = n * cw + (n - 1) * vao, f = Math.max(0, (L - tot) / 2 - 0.04 * u), an = (a0 + a1) / 2 + Math.max(-f, Math.min(f, (it.cq || 0) * u));
      c.save(); if (q === 'f') c.translate(an, y0 + b / 2); else { c.translate(q === 'e' ? x0 + b / 2 : -x0 - b / 2, an); c.rotate(q === 'e' ? -Math.PI / 2 : Math.PI / 2); }
      for (let i = 0; i < n; i++) { const cx = -tot / 2 + cw / 2 + i * (cw + vao); R(cx - cw / 2, -cd / 2, cw, cd); E(cx, -(b / 2 + cd / 2) / 2, Math.min(L, b) * 0.03, Math.min(L, b) * 0.03, true); }
      c.restore(); break;
    }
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
    case 'mesa': cadeiras(it.q, w / u, d / u).forEach(([x, y, g, l]) => { c.save(); c.translate(x * u, y * u); c.rotate(g); c.strokeRect(-l * u / 2, -0.2 * u, l * u, 0.34 * u); c.strokeRect(-l * u * 0.44, -0.27 * u, l * u * 0.88, 0.07 * u); c.restore(); });
      c.save(); c.fillStyle = '#fff'; c.fillRect(x0, y0, w, d); c.restore(); R(x0, y0, w, d); R(x0 + w * 0.06, y0 + d * 0.1, w * 0.88, d * 0.8); break;
    case 'mesar': {
      const q = Math.min(MAX_CAD, it.q || 0), l = Math.min(0.45, q ? Math.PI * (w / u + 0.2) / q * 0.8 : 0.45) * u;
      for (let i = 0; i < q; i++) { c.save(); c.rotate(2 * Math.PI * i / q); c.translate(0, -w / 2 - 0.14 * u); c.strokeRect(-l / 2, -0.2 * u, l, 0.34 * u); c.strokeRect(-l * 0.44, -0.27 * u, l * 0.88, 0.07 * u); c.restore(); }
      c.save(); c.fillStyle = '#fff'; E(0, 0, w / 2, w / 2, true); c.restore(); E(0, 0, w / 2, w / 2); E(0, 0, w * 0.42, w * 0.42); break;
    }
    case 'armario': R(x0, y0, w, d); c.beginPath(); c.moveTo(x0, y0); c.lineTo(-x0, -y0); c.moveTo(-x0, y0); c.lineTo(x0, -y0); c.stroke(); break;
    case 'pilar': { R(x0, y0, w, d); c.beginPath(); const n = 4; for (let i = 1; i < n * 2; i++) { const a = i / n, x1 = Math.min(1, a), y1 = Math.max(0, a - 1); c.moveTo(x0 + w * x1, y0 + d * y1); c.lineTo(x0 + w * y1, y0 + d * x1); } c.stroke(); break; }
    case 'viga': c.setLineDash([12, 7]); c.beginPath(); c.moveTo(x0, y0); c.lineTo(-x0, y0); c.lineTo(-x0, -y0); c.lineTo(x0, -y0); c.closePath(); c.stroke(); c.setLineDash([]); if (w > u * 0.5) { c.save(); c.translate(0, -y0 + 0.11 * u); if (Math.cos(gt) < -0.01 || (Math.abs(Math.cos(gt)) <= 0.01 && Math.sin(gt) < 0)) c.rotate(Math.PI); c.font = `700 ${Math.max(0.12 * u, 11)}px Mont, Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('VIGA', 0, 0); c.restore(); } break;
    case 'shaftE': case 'shaftP': case 'shaftA': case 'shaftC': case 'shaftO': {
      const s = it.s || ROT_SHAFT[tipo], [tw, td] = deLado ? [d, w] : [w, d], m = Math.min(w, d) * 0.1;
      if (it.fm === 'tri') {   // canto: os dois lados retos encostam nas paredes
        const tri = (a, p, q) => { c.beginPath(); c.moveTo(x0 + a, y0 + a); c.lineTo(x0 + p, y0 + a); c.lineTo(x0 + a, y0 + q); c.closePath(); c.stroke(); }, f = m * (1 + Math.hypot(w, d) / Math.max(w, d));
        tri(0, w, d); tri(m, w - f * w / Math.min(w, d) * 0.9, d - f * d / Math.min(w, d) * 0.9); T(s, Math.min(tw * 0.5 / s.length * 1.4, td * 0.2), x0 + w * 0.33, y0 + d * 0.32); break;
      }
      R(x0, y0, w, d); R(x0 + m, y0 + m, w - 2 * m, d - 2 * m); c.beginPath(); c.moveTo(x0 + m, y0 + m); c.lineTo(-x0 - m, -y0 - m); c.stroke();
      const t = Math.min(tw / s.length * 1.15, td * 0.34); c.save(); if (it.m) c.scale(-1, 1); c.rotate(gt); c.fillStyle = '#fff'; c.fillRect(-t * s.length * 0.36, -t * 0.62, t * s.length * 0.72, t * 1.24); c.restore(); T(s, t); break;
    }
    case 'cadeira': R(x0, y0 + d * 0.14, w, d * 0.86); R(x0 + w * 0.06, y0, w * 0.88, d * 0.14); break;
    case 'lavar': R(x0, y0, w, d); c.beginPath(); c.moveTo(x0, y0 + d * 0.16); c.lineTo(-x0, y0 + d * 0.16); c.stroke(); E(0, d * 0.08, Math.min(w, d) * 0.33, Math.min(w, d) * 0.33); T('LR', Math.min(w, d) * 0.24); break;
    case 'louca': R(x0, y0, w, d); R(x0 + w * 0.1, y0 + d * 0.1, w * 0.8, d * 0.66); c.beginPath(); c.moveTo(x0, y0 + d * 0.86); c.lineTo(-x0, y0 + d * 0.86); c.stroke(); T('LL', Math.min(w, d) * 0.26); break;
    case 'micro': R(x0, y0, w, d); R(x0 + w * 0.08, y0 + d * 0.14, w * 0.62, d * 0.72); [-0.2, 0, 0.2].forEach(q => E(w * 0.36, d * q, Math.min(w, d) * 0.04, Math.min(w, d) * 0.04, true)); break;
    case 'poltrona': R(x0, y0, w, d); R(x0, y0, w, d * 0.24); R(x0, y0 + d * 0.24, w * 0.18, d * 0.76); R(x0 + w * 0.82, y0 + d * 0.24, w * 0.18, d * 0.76); break;
    case 'centro': R(x0, y0, w, d); break;
    case 'criado': R(x0, y0, w, d); E(0, 0, Math.min(w, d) * 0.25, Math.min(w, d) * 0.25); break;
    case 'escriv': { R(x0, y0, w, d); const cw = Math.min(0.42 * u, w * 0.6); R(-cw / 2, -y0 + 0.05 * u, cw, 0.4 * u); break; }
    case 'banheira': { R(x0, y0, w, d); const m = Math.min(w, d) * 0.12, r = (d - 2 * m) / 2, xb = -x0 - m - r; c.beginPath(); c.moveTo(xb, -r); c.lineTo(x0 + m, -r); c.lineTo(x0 + m, r); c.lineTo(xb, r); c.moveTo(xb, -r); c.arc(xb, 0, r, -Math.PI / 2, Math.PI / 2); c.stroke(); E(x0 + m * 2.2, 0, m * 0.3, m * 0.3); break; }
  }
}

// reg(f): registra uma função que recebe a medida da trena enquanto a janela está aberta (reg(null) ao fechar)
function pedirTexto(titulo, valor = '', ph = '', modo = 'text', { nota = '', reg = null, barra = null, lado = null, un = 'm' } = {}) {
  return new Promise(ok => {
    const d = document.createElement('div');
    d.className = 'modal'; d.style.zIndex = 70;
    d.innerHTML = `<div class="caixa"><h2>${titulo}</h2>${nota ? `<p class="mini">${nota}</p>` : ''}<input class="txt-in" placeholder="${ph}" inputmode="${modo}">${lado ? `<div class="an-seg lado-med"><button type="button" data-lm="in">Por dentro<small>de face a face, no ambiente</small></button><button type="button" data-lm="ex">Por fora<small>total, com as paredes</small></button></div>` : ''}${barra ? barra() : ''}
      <div class="mbot"><button class="btn sec" data-r="0">Cancelar</button><button class="btn prim" data-r="1">OK</button></div></div>`;
    document.body.appendChild(d);
    const inp = d.querySelector('input'); inp.value = valor; setTimeout(() => { inp.focus(); inp.select(); }, 50);
    if (reg) reg(v => { inp.value = un === 'cm' ? fmtCm(v) : fmt(v); if (navigator.vibrate) navigator.vibrate(60); });
    let lm = lado?.v; const marca = () => d.querySelectorAll('[data-lm]').forEach(b => { b.classList.toggle('on', b.dataset.lm === lm); b.onmousedown = e => e.preventDefault(); b.onclick = () => { lm = b.dataset.lm; marca(); }; }); marca();
    const fim = r => { if (reg) reg(null); d.remove(); if (r && lado) lado.f(lm); ok(r ? inp.value.trim() : null); };
    d.querySelector('[data-r="0"]').onclick = async () => { if (await podeFechar(inp.value, valor)) fim(false); };
    d.querySelector('[data-r="1"]').onclick = () => fim(true);
    inp.onkeydown = e => { if (e.key === 'Enter') fim(true); };
  });
}
// janela com botões de escolha: devolve a chave da opção ou null (cancelar)
function pedirOpcao(titulo, nota, opcoes) {
  return new Promise(ok => {
    const d = document.createElement('div');
    d.className = 'modal'; d.style.zIndex = 70;
    d.innerHTML = `<div class="caixa"><h2>${titulo}</h2><div class="mini nota-op">${nota}</div>
      <div class="opcoes">${opcoes.map(([k, t, sub]) => `<button class="btn ${k === opcoes[0][0] ? 'prim' : 'sec'}" data-o="${k}">${t}${sub ? `<small>${sub}</small>` : ''}</button>`).join('')}</div>
      <div class="mbot"><button class="btn link" data-o="">Cancelar</button></div></div>`;
    document.body.appendChild(d);
    d.querySelectorAll('[data-o]').forEach(b => b.onclick = () => { d.remove(); ok(b.dataset.o || null); });
  });
}
const num = s => lerNum(s);
const fmt = (v, c = 2) => v.toFixed(c).replace('.', ',');
const fmtCm = v => fmt(v * 100, 1).replace(',0', '');   // metros → texto em cm
const escHtml = s => String(s ?? '').replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));


const DICAS = {
  mao: 'Mover tela: arraste para deslocar o desenho quando estiver ampliado. Com dois dedos também dá para aproximar (pinça) e deslocar.',
  sel: 'Toque para selecionar (não move). Arraste o elemento para mover. Arraste no vazio para circular vários itens. A bolinha azul gira; os quadradinhos ajustam o tamanho.',
  multi: 'Seleção múltipla: toque nos itens para juntar ou tirar do grupo, ou arraste no vazio para circular. Arraste um item do grupo para mover todos.',
  linha: 'Parede: arraste de um ponto a outro. As linhas encaixam na grade e em ângulos de 45°. Depois, selecione para digitar o comprimento.',
  ret: 'Cômodo: arraste na diagonal para desenhar o retângulo.',
  porta: 'Porta de giro: arraste ao longo da parede, do batente até o fim do vão. Depois dá para escolher 1 ou 2 folhas.',
  portac: 'Porta de correr: arraste ao longo da parede, de uma ponta à outra do vão. Depois dá para escolher 1 ou 2 folhas.',
  portacam: 'Porta camarão (sanfonada): arraste ao longo da parede, de uma ponta à outra do vão. Depois dá para escolher o número de folhas.',
  area: 'Área: toque dentro de um cômodo fechado pelas paredes. O app pinta o cômodo, calcula a área (mesmo fora de esquadro) e preenche a aba Ambientes. Toque numa área já pintada para trocar o ambiente ou remover.',
  div: 'Dividir área: arraste uma linha onde um ambiente termina e o outro começa (ex.: entre a sala e a cozinha sem parede). Leve as duas pontas até uma parede ou até outra linha de divisão. Ela não é parede: serve só para separar as áreas.',
  livre: 'Livre: desenhe à mão (detalhes).',
  aparar: 'Aparar (comando TR): toque no pedaço de parede que sobra. Sai o trecho entre os cruzamentos com outras paredes.',
  estender: 'Estender (comando EX): toque perto da ponta da parede. Ela cresce até a primeira parede que estiver à frente.',
  unir: 'Unir (comando J): toque em uma parede e depois na outra. Na mesma reta, viram uma só; em ângulo, fecham o canto.',
  paralela: 'Paralela (comando O): toque na parede e depois no lado em que a nova vai ficar.',
  texto: 'Texto: toque onde vai o nome do ambiente.',
  cota: 'Cota: arraste entre dois pontos e informe a medida real (digitada ou da trena Bluetooth). A primeira cota define a escala do croqui; as seguintes podem corrigir a parede em que estão.',
  apagar: 'Apagar: toque ou passe sobre um traço. Paredes e linhas apagam só um trecho (meio quadrado por vez); elementos, portas e textos saem inteiros. Se a caneta do aparelho tiver botão, ele também apaga.',
};


const ROT_SHAFT = { shaftE: 'ESG', shaftP: 'PLUV', shaftA: 'ÁGUA', shaftC: 'AR', shaftO: 'SHAFT' };
export function editarCroqui({ itens = [], fundo = null, escala = null, ambientes = [], areaMemorial = '', trena = null, papel = null, opcoes = {}, avulso = false, rascunho = null, pinos = [] } = {}) {
  return new Promise(resolver => {
    const m = document.createElement('div');
    m.className = 'tela-cheia desenho'; m.dataset.tut = 'e-croqui';
    m.innerHTML = `
      <div class="tc-topo"><b>Croqui</b><div class="tc-bt">
        <button class="btn sec ico" id="du" title="Desfazer">↶</button><button class="btn sec ico" id="dr" title="Refazer">↷</button>
        <button class="btn sec" id="dx">Cancelar</button><button class="btn prim" id="dok">Salvar</button></div></div>
      ${barraHtml()}
      <div class="an-corpo">
        <div class="an-tw com-cmd"><div class="pap an-tela"><canvas id="dcv"></canvas></div>${linhaHtml()}
          <div class="zoom-flut"><button id="zmenos" title="Afastar">－</button><span id="zpct">100%</span><button id="zmais" title="Aproximar">＋</button><button id="zfit" title="Ver o desenho inteiro; toque de novo para ver o papel todo">⤢</button></div>
          <div class="sel-flut" id="dbar" hidden></div></div>
        <div class="an-lado">
          <div class="an-abas" ${avulso ? 'hidden' : ''}><button data-aba="el" class="on">Elementos</button><button data-aba="amb">Ambientes</button></div>
          <div id="aba-el">
            <div id="dconf"></div>
            <div id="dsel"></div>
            <p class="mini" id="desc"></p>
            <div id="egrade"></div>
            <div class="an-rot">Portas</div>
            <div class="el-grade">
              <button data-f="porta" title="Porta de giro"><canvas width="88" height="60" data-pico="giro"></canvas>Porta de giro</button>
              <button data-f="portac" title="Porta de correr"><canvas width="88" height="60" data-pico="correr"></canvas>Porta de correr</button>
              <button data-f="portacam" title="Porta camarão (sanfonada)"><canvas width="88" height="60" data-pico="camarao"></canvas>Porta camarão</button>
            </div>
            <label class="chk"><input type="checkbox" id="dhum"> Planta humanizada (móveis e eletrodomésticos)</label>
            <div class="an-rot">Cotas das paredes</div>
            <div class="sel-bar"><button id="cgerar">＋ Gerar as cotas dos ambientes</button><button id="cremover" class="perigo">✕ Remover as geradas</button></div>
            <p class="mini">Saem só as cotas necessárias: largura e comprimento de cada ambiente e o total por fora. Toque numa cota para digitar a medida real (a parede é corrigida), arrastar para mudar de lugar, ocultar ou excluir.</p>
            <div class="an-rot">Espessura das paredes</div>
            <div id="cespav"></div>
            <div class="dim-grid"><label class="fld dim"><span>Todas as paredes (cm)</span><input id="cesp" data-un="cm" inputmode="decimal"></label></div>
            ${trena?.barra?.() || ''}
            <p class="mini">As cotas e as áreas são de face a face: o app desconta a espessura. Para uma parede diferente das outras, selecione a parede e mude só nela.</p>
            <label class="chk"><input type="checkbox" id="cver"> Desenhar as paredes com a espessura (aparece ${avulso ? 'no projeto' : 'no laudo'})</label>
            <div class="an-rot">Tamanho das letras</div>
            <div class="let-lin"><span>Nomes e áreas</span><button data-let="ft" data-d="-1" aria-label="Diminuir">A−</button><b id="lft"></b><button data-let="ft" data-d="1" aria-label="Aumentar">A＋</button></div>
            <div class="let-lin"><span>Cotas</span><button data-let="fc" data-d="-1" aria-label="Diminuir">A−</button><b id="lfc"></b><button data-let="fc" data-d="1" aria-label="Aumentar">A＋</button></div>
            <div class="an-rot">${avulso ? 'O que aparece na folha' : 'Croquis no laudo'}</div>
            <label class="chk"><input type="checkbox" id="cnc"> ${avulso ? 'Mostrar as cotas' : 'Mostrar as cotas no croqui de não conformidades'}</label>
            <label class="chk"><input type="checkbox" id="cmed"> ${avulso ? 'Mostrar as áreas pintadas' : 'Incluir também um croqui de medidas (cotas e áreas)'}</label>
            <div class="an-rot">Girar o desenho</div>
            <div class="sel-bar"><button id="gesq">⟲ 90° para a esquerda</button><button id="gdir">⟳ 90° para a direita</button></div>
            <label class="chk"><input type="checkbox" id="gjunto"> Textos e cotas giram junto (desmarcado: ficam em pé, prontos para ler)</label>
            <div class="an-rot">Papel quadriculado <span id="ptam"></span></div>
            <p class="mini">Aumentar (＋) ou reduzir (－) cada lado, 10 quadrados por vez. A redução nunca corta o desenho.</p>
            <div class="papel-lados">${[['e', '← Esquerda'], ['d', '→ Direita'], ['t', '↑ Cima'], ['b', '↓ Baixo']].map(([k, t]) => `<div><button data-red="${k}" aria-label="Reduzir: ${t.slice(2)}">－</button><span>${t}</span><button data-amp="${k}" aria-label="Aumentar: ${t.slice(2)}">＋</button></div>`).join('')}</div>
            <div class="sel-bar"><button id="pajusta">⤡ Ajustar o papel ao desenho</button></div>
            <p class="mini" id="pmsg" role="status"></p>
          </div>
          <div id="aba-amb" hidden></div>
          <p class="mini dica" id="ddica">${DICAS.sel}</p>
        </div>
      </div>`;
    document.body.appendChild(m);
    document.body.style.overflow = 'hidden';
    const $ = s => m.querySelector(s);
    const cv = $('#dcv'), g = cv.getContext('2d');
    const tela = $('.an-tela');
    // painel que recolhe nas telas pequenas: ao abrir ou fechar, o desenho continua inteiro à vista ou centrado no mesmo ponto
    const rec = recolher($('.an-lado'), { excluir: () => acaoPainel('del'), mudar: f => {
      const v = tela.getBoundingClientRect(); let [lx, ly] = ponto({ clientX: v.left + v.width / 2, clientY: v.top + v.height / 2 }); f();
      if (vista === 'desenho') return verDesenho();
      tamanho(); const it = unico(); if (it) { const b = bbox(it), x = (b[0] + b[2]) / 2, y = (b[1] + b[3]) / 2; if (Math.abs(x - lx) * kTela > tela.clientWidth * 0.45 || Math.abs(y - ly) * kTela > tela.clientHeight * 0.45) [lx, ly] = [x, y]; }
      centrar(lx, ly);
    } });
    let vista = '', dicaAgora = [DICAS.sel, false];   // vista: 'desenho' (ajustada ao que foi desenhado), 'papel' (folha inteira) ou '' (zoom escolhido pela pessoa)
    let cad = null, espera = null, par = null;   // cad: a barra e a linha de comando; espera: comando de modificar que aguarda o toque no item; par: parede escolhida para a paralela
    let ferr = 'sel', atual = null, ids = [], acao = null, kTela = 1, recebe = null, marq = null;
    let LW = papel?.w || LW0, LH = papel?.h || LH0;   // papel quadriculado (pode ser ampliado)
    const LW_ini = LW, LH_ini = LH;
    let giros = 0, desl = [0, 0];                                 // quanto o desenho andou por ampliar para a esquerda/cima
    let fr = papel?.fr ? [...papel.fr] : null;         // onde fica a planta de fundo (fixa no papel original)
    let zoom = 1, penHover = false, expo = null;   // expo = {cotas, areas} enquanto gera as imagens do laudo
    // esp = espessura das paredes (m): as cotas medem de face a face. 0 = medida pelo eixo (croquis feitos antes da versão 2.1)
    const antigo = opcoes.esp == null && (itens || []).some(o => o.t === 'linha' || o.t === 'ret');
    const opc = { cotasNC: opcoes.cotasNC ?? avulso, medicao: opcoes.medicao ?? avulso, esp: opcoes.esp ?? (antigo ? 0 : ESP_PADRAO), verEsp: !!opcoes.verEsp, ft: opcoes.ft || 1, fc: opcoes.fc || 1 };
    const opcSai = () => ({ cotasNC: opc.cotasNC, medicao: opc.medicao, ...(antigo && !opc.esp && !recusou ? {} : { esp: opc.esp }), ...(opc.verEsp ? { verEsp: true } : {}), ...(opc.ft !== 1 ? { ft: opc.ft } : {}), ...(opc.fc !== 1 ? { fc: opc.fc } : {}) });
    let recusou = false;
    const areaCache = new WeakMap();
    const toques = new Map(); let gest = null;
    let esc = escala ? { ...escala } : null;
    const pilha = JSON.parse(JSON.stringify(itens || []));
    const ambs = JSON.parse(JSON.stringify(ambientes || []));
    const foto = () => JSON.stringify({ pilha, esc, papel: [LW, LH, ...desl, fr, giros], op: [opc.esp, opc.verEsp, opc.ft, opc.fc] });
    const hist = [foto()], refazer = [];
    const upm = () => esc?.upm || UPM_PADRAO;

    const grava = () => { recalcTodas(); const s = foto(); if (s !== hist[hist.length - 1]) { hist.push(s); refazer.length = 0; } if (pilha.some(o => o.t === 'area')) sincAreas(); contar(); barraSel(); rascunhar(); };
    // rascunho automático: se o app fechar ou a tela for trocada, o desenho pode ser recuperado
    let tRasc = 0, fechado = false;
    const gravarRasc = () => { clearTimeout(tRasc); tRasc = 0; if (rascunho && !fechado) rascunho.gravar({ s: foto(), ambs: JSON.parse(JSON.stringify(ambs)), nc: opc.cotasNC, med: opc.medicao, em: Date.now() }).catch(e => console.warn('rascunho:', e.message)); };
    const rascunhar = () => { if (!rascunho || fechado) return; clearTimeout(tRasc); tRasc = setTimeout(gravarRasc, 400); };
    const aoEsconder = () => { if (tRasc) gravarRasc(); };
    document.addEventListener('visibilitychange', aoEsconder); addEventListener('pagehide', aoEsconder);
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
      vista = ''; zoom = Math.max(1, Math.min(6, z)); tamanho();
      const r2 = cv.getBoundingClientRect();
      t.scrollLeft += r2.left + lx * kTela - cx; t.scrollTop += r2.top + ly * kTela - cy;
    }
    // deixa o ponto (lx, ly) do desenho no meio da tela
    function centrar(lx, ly) { const v = tela.getBoundingClientRect(), r = cv.getBoundingClientRect(); tela.scrollLeft += r.left + lx * kTela - v.left - v.width / 2; tela.scrollTop += r.top + ly * kTela - v.top - v.height / 2; }
    function verPapel() { vista = 'papel'; zoom = 1; tamanho(); tela.scrollLeft = 0; tela.scrollTop = 0; }
    // o desenho inteiro, com uma folga em volta. No celular o croqui abre assim: com a folha toda na tela, os números ficam pequenos demais
    function verDesenho() {
      const cx = pilha.map(bbox).filter(b => b.every(Number.isFinite)), w = tela.clientWidth - 12, h = tela.clientHeight - 12; if (!cx.length || w <= 0) return verPapel();
      const f = 36, x0 = Math.max(0, Math.min(...cx.map(b => b[0])) - f), y0 = Math.max(0, Math.min(...cx.map(b => b[1])) - f), x1 = Math.min(LW, Math.max(...cx.map(b => b[2])) + f), y1 = Math.min(LH, Math.max(...cx.map(b => b[3])) + f), fit = Math.min(w / LW, h / LH);
      vista = 'desenho'; zoom = Math.max(1, Math.min(6, 0.9 / fit, Math.min(w / (x1 - x0), h / (y1 - y0)) / fit)); tamanho(); centrar((x0 + x1) / 2, (y0 + y1) / 2);
    }
    const ajustarVista = () => (vista === 'desenho' ? verDesenho() : tamanho());

    const QD = GRADE * 2;
    // muda o papel em cada lado (valores negativos reduzem), sem mexer no desenho
    function mudarPapel({ e = 0, t = 0, d = 0, b = 0 }) {
      if (!fr) fr = [0, 0, LW, LH];
      LW += e + d; LH += t + b;
      if (e || t) {
        const dx = e, dy = t;
        desl = [desl[0] + dx, desl[1] + dy]; fr = [fr[0] + dx, fr[1] + dy, ...fr.slice(2)];
        pilha.forEach(it => {
          if (it.t === 'el' || it.t === 'texto' || it.t === 'area') { it.x += dx; it.y += dy; }
          else if (it.t === 'livre') it.p = it.p.map((v, i) => v + (i % 2 ? dy : dx));
          else { it.a = it.a.map((v, i) => (it.t === 'ret' && i > 1 ? v : v + (i % 2 ? dy : dx))); if (it.b) it.b = it.b.map((v, i) => v + (i % 2 ? dy : dx)); }
        });
      }
    }
    // espaço ocupado: desenho, planta de fundo e marcações de não conformidades já feitas sobre o croqui
    function ocupado() {
      const cx = pilha.map(bbox); if (fundoImg) { const [a, b, c, d] = fundoRect(); cx.push([a, b, a + c, b + d]); }
      (pinos || []).forEach(p => { let x = p.x * LW_ini, y = p.y * LH_ini; for (let i = 0; i < giros; i++) [x, y] = [-y, x]; x += desl[0]; y += desl[1]; cx.push([x - 30, y - 30, x + 30, y + 30]); });
      return cx.length ? [Math.min(...cx.map(c => c[0])), Math.min(...cx.map(c => c[1])), Math.max(...cx.map(c => c[2])), Math.max(...cx.map(c => c[3]))] : null;
    }
    const PAPEL_MIN = QD * 10;
    // quanto cada lado pode diminuir (quadrados inteiros), deixando `mg` quadrados de folga em volta do desenho
    function sobras(mg) {
      const o = ocupado() || [LW / 2, LH / 2, LW / 2, LH / 2], q = v => Math.max(0, Math.floor((v - mg * QD) / QD + 1e-6) * QD), s = { e: q(o[0]), t: q(o[1]), d: q(LW - o[2]), b: q(LH - o[3]) };
      return s;
    }
    const msgPapel = t => { const p = $('#pmsg'); if (p) p.textContent = t; };
    function reduzir(lado) {
      const c = Math.min(QD * 10, sobras(1)[lado], Math.max(0, (lado === 'e' || lado === 'd' ? LW : LH) - PAPEL_MIN));
      if (c <= 0) { msgPapel('Este lado já está no limite: há desenho perto da borda.'); return; }
      vista = ''; mudarPapel({ [lado]: -c }); msgPapel(''); grava(); tamanho();
    }
    function ajustarPapel() {
      if (!ocupado()) { if (LW === LW0 && LH === LH0) return msgPapel('O papel já está no tamanho inicial.'); mudarPapel({ d: LW0 - LW, b: LH0 - LH }); }
      else {
        const s = sobras(2), corta = (a, b, tam) => { let f = s[a] + s[b] - Math.max(0, tam - PAPEL_MIN); if (f > 0) { f = Math.ceil(f / QD) * QD; const x = Math.min(s[b], f); s[b] -= x; s[a] = Math.max(0, s[a] - (f - x)); } }; corta('e', 'd', LW); corta('t', 'b', LH);
        if (!(s.e + s.t + s.d + s.b)) return msgPapel('O papel já está justo ao desenho.');
        mudarPapel({ e: -s.e, t: -s.t, d: -s.d, b: -s.b });
      }
      vista = 'papel'; zoom = 1; msgPapel('Papel ajustado. Para voltar, use desfazer (↶).'); grava(); tamanho();
    }
    // amplia o papel (10 quadrados) para um dos lados
    function ampliar(lado, quieto = false) {
      const P = QD * 10;
      if ((lado === 'e' || lado === 'd' ? LW : LH) + P > 6400) { if (!quieto) msgPapel('O papel já está no tamanho máximo.'); return; }
      mudarPapel({ [lado]: P }); msgPapel('');
      if (quieto) { ajustarVista(); return; }
      vista = ''; grava(); tamanho();
      const t = $('.an-tela'); if (lado === 'd') t.scrollLeft = t.scrollWidth; if (lado === 'b') t.scrollTop = t.scrollHeight;
    }
    const snap = v => Math.round(v / GRADE) * GRADE;
    // pontas novas grudam nos cantos e nas paredes existentes, que podem estar fora da grade depois de corrigidas
    function ima(x, y, { parede = true, fora = [] } = {}) {
      const ls = pilha.filter(o => !fora.includes(o)).flatMap(lados); let b = null, bd = 15;
      ls.forEach(a => [0, 2].forEach(i => { const d = Math.hypot(a[i] - x, a[i + 1] - y); if (d < bd) { bd = d; b = [a[i], a[i + 1]]; } }));
      if (b) return b;
      if (parede) ls.forEach(([x1, y1, x2, y2]) => {
        const d = dSegPt(x, y, x1, y1, x2, y2); if (d >= Math.min(bd, 12)) return; bd = d;
        const L2 = (x2 - x1) ** 2 + (y2 - y1) ** 2, hor = Math.abs(y2 - y1) < 0.5, ver = Math.abs(x2 - x1) < 0.5, t = ((x - x1) * (x2 - x1) + (y - y1) * (y2 - y1)) / L2;
        b = hor ? [snap(x), y1] : ver ? [x1, snap(y)] : [R1(x1 + t * (x2 - x1)), R1(y1 + t * (y2 - y1))];
      });
      return b || [snap(x), snap(y)];
    }
    function snapLinha(x1, y1, x2, y2, parede = true) {
      const i = ima(x2, y2, { parede }); if ((i[0] !== snap(x2) || i[1] !== snap(y2)) && Math.hypot(i[0] - x1, i[1] - y1) > 12) return [x1, y1, ...i];
      const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy);
      const q = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)), ang = q * (Math.PI / 4);
      return [x1, y1, q % 4 === 2 || q % 4 === -2 ? x1 : snap(x1 + Math.cos(ang) * L), q % 4 === 0 ? y1 : snap(y1 + Math.sin(ang) * L)];
    }
    const medida = L => (esc ? `${fmt(L / esc.upm)} m` : '');
    const dimEl = el => { const l = LIB[el.k]; return [(el.w ?? l.w) * upm(), (el.d ?? l.d) * upm()]; };
    const humanizado = k => !!LIB[k]?.h;

    // ---- elementos: geometria e encaixe na face da parede ----
    const rot = (el, lx, ly) => { const c = Math.cos(el.r), s = Math.sin(el.r); if (el.m) lx = -lx; return [el.x + lx * c - ly * s, el.y + lx * s + ly * c]; };
    const local = (el, x, y) => { const c = Math.cos(-el.r), s = Math.sin(-el.r), dx = x - el.x, dy = y - el.y; let lx = dx * c - dy * s; const ly = dx * s + dy * c; if (el.m) lx = -lx; return [lx, ly]; };
    const alcaGiro = el => { const [, d] = dimEl(el); return rot(el, 0, d / 2 + 38); };
    const alcaLarg = el => { const [w] = dimEl(el); return rot(el, w / 2, 0); };
    // lados do elemento: sx/sy = -1, 0 ou 1 no sentido dele (sem contar o espelhamento)
    const eixos = el => { const c = Math.cos(el.r || 0), s = Math.sin(el.r || 0); return [[c, s], [-s, c]]; };
    const noLado = (el, lx, ly) => { const [u, v] = eixos(el); return [el.x + u[0] * lx + v[0] * ly, el.y + u[1] * lx + v[1] * ly]; };
    const alcasBorda = el => {
      const [w, d] = dimEl(el), ed = LIB[el.k].ed || 'wd'; if (ed === 'prop') return [];
      const frente = el.fm && el.k === 'pia' ? (el.m ? 1 : -1) * (w - bancada(el, w, d, upm())) / 2 : 0;   // na pia em L ou U a alça fica na ponta do braço
      return [[-1, 0], [1, 0], ...(ed === 'wd' ? [[0, -1], [0, 1]] : [])].map(([sx, sy]) => ({ k: 'bd', sx, sy, p: noLado(el, sx ? sx * w / 2 : sy > 0 ? frente : 0, sy * d / 2) })).concat(el.k === 'pia' && el.fm === 'U' ? [{ k: 'd2', p: noLado(el, -frente, -d / 2 + Math.min(d, (el.d2 || d / upm()) * upm())) }] : []);
    };
    // partes ocupadas pelo elemento, em coordenadas dele: uma só, ou o fundo e os braços da pia em L e em U
    const partes = el => {
      const [w, d] = dimEl(el), x = w / 2, y = d / 2; if (el.k !== 'pia' || !el.fm) return [[-x, -y, x, y]];
      const b = bancada(el, w, d, upm()); return [[-x, -y, x, -y + b], [-x, -y, -x + b, y], ...(el.fm === 'U' ? [[x - b, -y, x, -y + Math.min(d, (el.d2 || d / upm()) * upm())]] : [])];
    };
    const semGiro = el => !!LIB[el.k].cx || (el.k === 'pia' && !!el.fm);   // encosta por qualquer lado e não gira sozinho
    const letra = it => opc.ft * (it.tf || 1);
    // na tela, medidas e nomes têm um tamanho mínimo para ler, em qualquer zoom. Nas imagens do laudo e no arquivo do CAD vale sempre o tamanho do desenho
    const LER = 11.5, noMinimo = (u, px, max = Infinity) => (expo ? u : Math.max(u, Math.min(px / kTela, max)));
    const metadeTexto = it => [Math.max(36, String(it.s || '').length * 10.5 * letra(it)), 22 * letra(it)];
    const maisTexto = it => { const b = 34 * letra(it); return noMinimo(b, LER, b * 1.4) / b; }, meiaTela = it => metadeTexto(it).map(v => v * maisTexto(it));   // quanto o texto digitado cresce na tela
    const rotT = (it, a, b) => { const c = Math.cos(it.r || 0), s = Math.sin(it.r || 0); return [it.x + a * c - b * s, it.y + a * s + b * c]; };
    const alcaTexto = it => rotT(it, 0, -(meiaTela(it)[1] + 34));
    function paredes() {
      const s = [];
      pilha.forEach(it => {
        if (it.t === 'linha') s.push(it.a);
        else if (it.t === 'ret') { const [x, y, w, h] = it.a; s.push([x, y, x + w, y], [x + w, y, x + w, y + h], [x, y + h, x + w, y + h], [x, y, x, y + h]); }
      });
      return s;
    }
    // linhas em que a borda do elemento pode grudar: faces de parede e bordas dos itens vizinhos.
    // ax = 0 (borda lateral) ou 1 (fundo/frente); s = lado do elemento que encosta; q = posição a partir do centro dele
    const SEM_BORDA = ['ralo', 'registro', 'gas', 'viga', 'ar', 'quadro', 'janela'];
    function bordasPerto(el) {
      const [u, v] = eixos(el), at = (x, y, n) => (x - el.x) * n[0] + (y - el.y) * n[1], r = [];
      const poe = (ax, p0, p1, a, b) => { r.push({ ax, s: 1, q: p0, a, b }, { ax, s: -1, q: p1, a, b }); };
      trechos().forEach(({ a: [x1, y1, x2, y2], e }) => {
        const L = Math.hypot(x2 - x1, y2 - y1); if (L < 1) return; const mu = Math.abs((x2 - x1) * u[0] + (y2 - y1) * u[1]) / L, ax = mu > 0.9995 ? 1 : mu < 0.03 ? 0 : -1; if (ax < 0) return;
        const n = ax ? v : u, o = ax ? u : v, q = (at(x1, y1, n) + at(x2, y2, n)) / 2, h = grossas() ? e * esc.upm / 2 : MEIA_PAREDE, k = [at(x1, y1, o), at(x2, y2, o)];
        poe(ax, q - h, q + h, Math.min(...k), Math.max(...k));
      });
      pilha.forEach(o => {
        if (o === el || o.t !== 'el' || SEM_BORDA.includes(o.k)) return; const g = Math.abs(Math.sin(2 * ((o.r || 0) - (el.r || 0)))); if (g > 0.03) return;
        partes(o).forEach(([a, b, c, d]) => {
          const ps = [[a, b], [c, b], [c, d], [a, d]].map(p => rot(o, ...p)), X = ps.map(p => at(...p, u)), Y = ps.map(p => at(...p, v)), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y);
          poe(0, x0, x1, y0, y1); poe(1, y0, y1, x0, x1);
        });
      });
      return r;
    }
    // encosta o elemento pelo eixo ax na borda mais próxima. so = lado já encostado (0 = qualquer um)
    function grudar(el, ax, tol, so = 0) {
      const dm = dimEl(el), h = dm[ax] / 2, ho = dm[1 - ax] / 2; let b = null;
      bordasPerto(el).forEach(c => { if (c.ax !== ax || (so && c.s !== so) || Math.min(c.b, ho) - Math.max(c.a, -ho) < 2) return; const m = c.q - c.s * h; if (Math.abs(m) <= tol && (!b || Math.abs(m) < Math.abs(b.m) - 0.01)) b = { m, s: c.s }; });
      if (!b) return 0; const n = eixos(el)[ax]; el.x += n[0] * b.m; el.y += n[1] * b.m; return b.s;
    }
    const marcaLado = (el, gx, gy) => { if (gx) el.gx = gx; else delete el.gx; if (gy) el.gy = gy; else delete el.gy; };
    const IMA = () => Math.max(12, Math.min(22, 14 / kTela));
    // novo tamanho mantendo no lugar o lado que está encostado
    function tamanhoEl(el, w, d) {
      const [w0, d0] = dimEl(el), gy = semGiro(el) ? el.gy || (el.ok && !el.gx ? -1 : 0) : el.ok && !LIB[el.k].parede ? -1 : 0; el.w = w; el.d = d; const [w1, d1] = dimEl(el);
      [el.x, el.y] = noLado(el, (el.gx || 0) * (w0 - w1) / 2, gy * (d0 - d1) / 2); encaixar(el);
    }
    // arr = a pessoa está arrastando (procura onde grudar); senão, só mantém encostado o que já estava
    function encaixar(el, arr = false) {
      const era = el.ok, gx = el.gx || 0, gy = el.gy || 0, [u0, v0] = eixos(el);
      el.ok = false; marcaLado(el, 0, 0);
      if (!el.enc) return;
      let best = null, preso = null;
      for (const { a: [x1, y1, x2, y2], e } of trechos()) {
        const dx = x2 - x1, dy = y2 - y1, L2 = dx * dx + dy * dy; if (!L2) continue;
        const t = Math.max(0, Math.min(1, ((el.x - x1) * dx + (el.y - y1) * dy) / L2));
        const qx = x1 + t * dx, qy = y1 + t * dy, d = Math.hypot(el.x - qx, el.y - qy);
        const c = { d, qx, qy, e, ux: dx / Math.sqrt(L2), uy: dy / Math.sqrt(L2) };
        if (!best || d < best.d) best = c;
        // a parede em que as costas já estão tem preferência: assim o item chega ao canto sem virar para a outra parede
        if (era && !LIB[el.k].parede && Math.abs(c.ux * u0[0] + c.uy * u0[1]) > 0.999 && t > 0 && t < 1 && (el.x - qx) * v0[0] + (el.y - qy) * v0[1] > 0) {
          c.f = Math.abs(d - dimEl(el)[1] / 2 - (grossas() ? e * esc.upm / 2 : MEIA_PAREDE)); if (c.f < (arr ? 40 : 90) && (!preso || c.f < preso.f)) preso = c;
        }
      }
      const [, dd] = dimEl(el);
      if (semGiro(el)) {
        if (best && best.d < Math.max(90, Math.max(...dimEl(el)) * 0.9)) { const a = Math.atan2(best.uy, best.ux), q = Math.PI / 2, dif = (el.r || 0) - a, k = Math.round(dif / q) * q; if (Math.abs(dif - k) > 1e-4) el.r = a + k; }   // fica no esquadro da parede
        if (arr) marcaLado(el, grudar(el, 0, IMA()), grudar(el, 1, IMA()));
        else { const y = gy || (era && !gx ? -1 : 0); marcaLado(el, gx && grudar(el, 0, 60, gx), y && grudar(el, 1, 60, y)); }
        el.ok = !!(el.gx || el.gy); return;
      }
      if (preso) best = preso;
      if (!best || (best !== preso && best.d > Math.max(90, dd * 1.2))) return;
      let nx = -best.uy, ny = best.ux;
      if ((el.x - best.qx) * nx + (el.y - best.qy) * ny < 0) { nx = -nx; ny = -ny; }
      if (LIB[el.k].parede) { el.x = best.qx; el.y = best.qy; el.r = Math.atan2(best.uy, best.ux); if (best.e > 0) el.d = best.e; }
      else { el.r = Math.atan2(-nx, ny); const off = (grossas() ? best.e * esc.upm / 2 : MEIA_PAREDE) + dd / 2; el.x = best.qx + nx * off; el.y = best.qy + ny * off; }
      el.ok = true;
      if (!LIB[el.k].parede && (arr || gx)) marcaLado(el, grudar(el, 0, arr ? IMA() : 60, arr ? 0 : gx), 0);
    }
    // arrasta uma borda: o lado oposto fica parado e a borda gruda na parede ou no item próximo
    function puxarBorda(it, o, h, x, y, x0, y0) {
      const ax = h.sx ? 0 : 1, s = h.sx || h.sy, n = eixos(o)[ax], dm = dimEl(o), t0 = dm[ax], ho = dm[1 - ax] / 2, p = s * t0 / 2 + (x - x0) * n[0] + (y - y0) * n[1], min = 0.05 * upm();
      let b = null; bordasPerto({ ...o, x: o.x, y: o.y }).forEach(c => { if (c.ax !== ax || c.s !== s || Math.min(c.b, ho) - Math.max(c.a, -ho) < 2) return; const f = Math.abs(c.q - p); if (f <= IMA() && s * c.q + t0 / 2 >= min && (!b || f < b.f)) b = { f, q: c.q }; });
      const t1 = b ? s * b.q + t0 / 2 : Math.min(20, Math.max(0.05, Math.round((s * p + t0 / 2) / upm() * 100) / 100)) * upm(), m = Math.round(t1 / upm() * 1e4) / 1e4;
      it[ax ? 'd' : 'w'] = m; const k = s * (t1 - t0) / 2; let lx = ax ? 0 : k, ly = ax ? k : 0;
      if (o.fm === 'quad') { it[ax ? 'w' : 'd'] = m; if (ax) lx = (o.gx || 0) * (t0 - t1) / 2; else ly = (t1 - t0) / 2; }
      if (it.k === 'pia' && it.d2 && ax) it.d2 = Math.min(m, o.d2);
      [it.x, it.y] = noLado(o, lx, ly);
      const cola = (era, eixo) => (eixo !== ax ? era || 0 : b ? s : era === s ? 0 : era || 0);
      it.ok = o.ok; marcaLado(it, cola(o.gx, 0), semGiro(it) ? cola(o.gy || (o.ok && !o.gx ? -1 : 0), 1) : 0);
      if (semGiro(it)) it.ok = !!(it.gx || it.gy); else if (ax && s < 0 && !LIB[it.k].parede) { it.ok = !!b; if (o.ok && !b) it.enc = false; else it.enc = o.enc; }
    }

    // ---- espessura: as paredes são guardadas pelo eixo; as medidas são tomadas de face a face ----
    const espDe = o => o.e ?? opc.esp;                      // espessura desta parede (m)
    const grossas = () => !!(opc.verEsp && esc);            // desenhar com a espessura real?
    const trechos = () => { const r = []; pilha.forEach(o => { if (o.t === 'linha' || o.t === 'ret') lados(o).forEach(a => r.push({ a, e: espDe(o) })); }); return r; };
    // parede que atravessa o ponto (x, y): meia espessura na direção u (m) e de que lados de u ela está
    function cruza(x, y, u, ts = trechos()) {
      let h = 0, torta = false; const lad = new Set();
      ts.forEach(({ a: [x1, y1, x2, y2], e }) => {
        const L = Math.hypot(x2 - x1, y2 - y1); if (L < 6) return;
        const s = Math.abs((x2 - x1) * u[1] - (y2 - y1) * u[0]) / L; if (s < 0.42 || dSegPt(x, y, x1, y1, x2, y2) > 8) return;
        h = Math.max(h, e / 2 / s); if (s < 0.98) torta = true;
        [[x1, y1], [x2, y2]].forEach(([px, py]) => { const k = (py - y) * u[0] - (px - x) * u[1]; if (Math.abs(k) > 10) lad.add(Math.sign(k)); });
      });
      return { h, lad, torta };
    }
    const dirDe = p => { const L = Math.hypot(p[2] - p[0], p[3] - p[1]) || 1; return [(p[2] - p[0]) / L, (p[3] - p[1]) / L]; };
    // face em que a medida começa e termina: i = face de dentro, x = face de fora, e = eixo. Num canto que "sai", a face do ambiente vai até a face de fora.
    const fcPadrao = (p, u, lado, pp) => (pp || !lado ? 'ii' : [0, 2].map(i => { const c = cruza(p[i], p[i + 1], u); return c.lad.has(lado) || !c.lad.size ? 'i' : divisaoEm(p[i], p[i + 1], u, lado) ? 'e' : 'x'; }).join(''));
    const divisaoEm = (x, y, u, lado) => pilha.some(o => o.t === 'div' && dSegPt(x, y, ...o.a) < 8 && [0, 2].some(i => ((o.a[i + 1] - y) * u[0] - (o.a[i] - x) * u[1]) * lado > 10));   // o ambiente termina numa linha de divisão
    const SINAL = { i: 1, x: -1, e: 0 };
    const descontos = (p, u, fc = 'ii', ts) => [0, 1].map(j => SINAL[fc[j]] * cruza(p[j * 2], p[j * 2 + 1], u, ts).h);   // em metros
    const dentroPol = (P, x, y) => { let d = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) d = !d; return d; };
    // lado da parede em que fica o ambiente medido (1 ou -1; 0 = não há ambiente fechado ao lado)
    function ladoSala(p, u, off) {
      if (Math.abs((p[3] - p[1]) * u[0] - (p[2] - p[0]) * u[1]) > 10) return 0;   // cantos desencontrados: não corre ao longo de uma parede
      const n = [-u[1], u[0]], mx = (p[0] + p[2]) / 2, my = (p[1] + p[3]) / 2, s = off < 0 ? -1 : 1, sl = salas(), ha = k => sl.some(P => dentroPol(P, mx + n[0] * k, my + n[1] * k));
      return ha(off) || ha(30 * s) ? s : ha(-30 * s) ? -s : 0;
    }
    const fcLinha = o => { const u = dirDe(o.a), f = [1, -1].map(l => fcPadrao(o.a, u, l)); return f.sort((a, b) => b.split('i').length - a.split('i').length)[0]; };
    const medLin = o => { const u = dirDe(o.a), [a, b] = descontos(o.a, u, fcLinha(o)); return comprimento(o) - (a + b) * upm(); };   // comprimento da parede de face a face
    // ambientes fechados: contornos (pelo eixo) formados pelas paredes, vãos de porta e linhas de divisão
    let salasMem = { sig: '', r: [] }, extras = null;
    function salas() {
      const sig = sigParedes(); if (salasMem.sig === sig) return salasMem.r;
      const ls = paredes(), solto = o => o.t === 'div' || (o.t === 'porta' && !ls.some(a => dSegPt((o.a[0] + o.a[2]) / 2, (o.a[1] + o.a[3]) / 2, ...a) < 8));
      extras = new Set(pilha.filter(solto)); let ps; try { ps = pecasDeParedes(); } finally { extras = null; }
      const { nos, ar } = montarRede(ps, 1.3 * upm()), viz = nos.map(() => new Set()); ar.forEach(e => { viz[e.i].add(e.j); viz[e.j].add(e.i); });
      for (let mudou = true; mudou;) { mudou = false; viz.forEach((v, i) => { if (v.size === 1) { const j = [...v][0]; v.clear(); viz[j].delete(i); mudou = true; } }); }   // tira pontas soltas
      const ord = viz.map((v, i) => [...v].sort((a, b) => Math.atan2(nos[a][1] - nos[i][1], nos[a][0] - nos[i][0]) - Math.atan2(nos[b][1] - nos[i][1], nos[b][0] - nos[i][0])));
      const vistos = new Set(), r = [];
      ord.forEach((v, i) => v.forEach(j => {
        let p = i, q = j; const f = []; while (!vistos.has(`${p}>${q}`)) { vistos.add(`${p}>${q}`); f.push(nos[p]); const o = ord[q], k = o.indexOf(p); [p, q] = [q, o[(k - 1 + o.length) % o.length]]; }
        let s = 0; f.forEach((a, k) => { const b = f[(k + 1) % f.length]; s += a[0] * b[1] - b[0] * a[1]; }); if (s / 2 > 0.2 * upm() ** 2) r.push(f);
      }));
      salasMem = { sig, r }; return r;
    }
    // espessura da parede em que está a porta
    const espEm = o => { const u = dirDe(o.a), mx = (o.a[0] + o.a[2]) / 2, my = (o.a[1] + o.a[3]) / 2; let b = opc.esp, bd = 10; trechos().forEach(({ a, e }) => { const d = dSegPt(mx, my, ...a), v = dirDe(a); if (d < bd && Math.abs(v[0] * u[0] + v[1] * u[1]) > 0.9) { bd = d; b = e; } }); return b; };
    // paredes com a espessura real: contorno escuro e miolo claro, com os encontros unidos
    function pontasGrossas(ts) {
      return ts.map(({ a, e }) => {
        const u = dirDe(a), pt = [0, 1].map(j => { const x = a[j * 2], y = a[j * 2 + 1], c = cruza(x, y, u, ts); return { x, y, h: c.torta ? 0 : c.h * upm(), torta: c.torta, livre: !c.lad.size && !ts.some(o => o.a !== a && [0, 2].some(i => Math.hypot(o.a[i] - x, o.a[i + 1] - y) < 8)) }; });
        return { u, pt, W: Math.max(6, e * upm()) };
      });
    }
    function tracarGrossas(c, segs, folga) {
      segs.forEach(({ u, pt, W }) => {
        const [A, B] = pt, ea = A.livre ? -folga : A.h ? A.h - folga : 0.7, eb = B.livre ? -folga : B.h ? B.h - folga : 0.7;
        c.lineWidth = Math.max(0.5, W - 2 * folga); c.beginPath(); c.moveTo(A.x - u[0] * ea, A.y - u[1] * ea); c.lineTo(B.x + u[0] * eb, B.y + u[1] * eb); c.stroke();
        pt.forEach(p => { if (p.torta) { c.beginPath(); c.arc(p.x, p.y, Math.max(0.2, W / 2 - folga), 0, 2 * Math.PI); c.fill(); } });
      });
    }
    function paredesGrossas(c, k) {
      const segs = pontasGrossas(trechos()); c.save(); c.scale(k, k); c.lineCap = 'butt';
      c.strokeStyle = c.fillStyle = '#3A2E29'; tracarGrossas(c, segs, 0); c.strokeStyle = c.fillStyle = '#DDD6CF'; tracarGrossas(c, segs, 2.4); c.restore();
    }
    // no CAD, as duas faces de cada parede, já aparadas nos encontros e interrompidas nos vãos
    function facesCad(abert) {
      const ps = pecasDeParedes(true), out = [], vz = [];
      ps.forEach(({ a, e }) => {
        const u = dirDe(a), n = [-u[1], u[0]], h = e * upm() / 2;
        const canto = j => { const x = a[j * 2], y = a[j * 2 + 1], fora = j ? [-u[0], -u[1]] : u; let segue = false; const r = { 1: null, '-1': null };
          ps.forEach(o => { if (o.a === a) return; [0, 2].forEach(i => { if (Math.hypot(o.a[i] - x, o.a[i + 1] - y) > 8) return; const v = dirDe(i ? [o.a[2], o.a[3], o.a[0], o.a[1]] : o.a), co = v[0] * fora[0] + v[1] * fora[1], lado = Math.sign(v[0] * n[0] + v[1] * n[1]), se = Math.abs(v[0] * n[0] + v[1] * n[1]); if (se < 0.2) { segue = true; return; } const t = (o.e * upm() / 2 + h * co) / se; if (r[lado] === null || t > r[lado]) r[lado] = t; }); });
          [1, -1].forEach(l => { if (r[l] === null) r[l] = segue ? 0 : r[-l] !== null ? -r[-l] : null; }); return r; };
        const c0 = canto(0), c1 = canto(1);
        cortarParede(a, abert).forEach(s => {
          const ini = Math.hypot(s[0] - a[0], s[1] - a[1]) < 1, fim = Math.hypot(s[2] - a[2], s[3] - a[3]) < 1;
          [1, -1].forEach(l => { const t0 = ini ? c0[l] || 0 : 0, t1 = fim ? c1[l] || 0 : 0; out.push([s[0] + u[0] * t0 + n[0] * h * l, s[1] + u[1] * t0 + n[1] * h * l, s[2] - u[0] * t1 + n[0] * h * l, s[3] - u[1] * t1 + n[1] * h * l]); });
          if (!ini || c0[1] === null) vz.push([s[0], s[1]]); if (!fim || c1[1] === null) vz.push([s[2], s[3]]);
          vz.splice(0).forEach(([x, y]) => out.push([x + n[0] * h, y + n[1] * h, x - n[0] * h, y - n[1] * h]));
        });
      });
      return out;
    }

    // ---- desenho ----
    function etiqueta(c, s, x, y, ang = 0, cor = '#2B5F8A', tam = 22) {
      const t = noMinimo(tam, LER + 1); c.save(); c.font = `600 ${t}px Mont, Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
      const w = c.measureText(s).width + t / 2;
      c.translate(x, y); let a = leitura(ang); c.rotate(a);
      c.fillStyle = 'rgba(255,255,255,.92)'; c.fillRect(-w / 2, -4 - t, w, t); c.fillStyle = cor; c.fillText(s, 0, -4 - t / 2); c.restore();
    }
    function medLinha(c, a, cor, val) {
      const [x1, y1, x2, y2] = a, L = Math.hypot(x2 - x1, y2 - y1); if (!esc || L < 8) return;
      const ang = Math.atan2(y2 - y1, x2 - x1);
      etiqueta(c, medida(val ?? L), (x1 + x2) / 2 - Math.sin(ang) * 6, (y1 + y2) / 2 + Math.cos(ang) * 6, ang, cor, 20);
    }
    // na tela, os números maiores desviam das cotas que passam por eles. Devolve o maior trecho livre entre `lim[0]` e `lim[1]`, medido a partir de (x, y) na direção (ux, uy);
    // `alt` é a altura ocupada pelo texto dos dois lados da linha (o nome do cômodo desvia também do número da outra cota)
    function trechoLivre(fora, x, y, ux, uy, lim, alt = 0) {
      const ts = noMinimo(21 * opc.fc, LER), bl = [];
      pilha.forEach(o => {
        if (o === fora || o.t !== 'cota' || o.oc) return;
        const [a, b, c, d] = o.a, m = Math.hypot(c - a, d - b) || 1, vx = (c - a) / m, vy = (d - b) / m; if (Math.abs(ux * vx + uy * vy) > 0.3) return;
        const t = (a - x) * ux + (b - y) * uy, s = (x - a) * vx + (y - b) * vy; if (s < -6 - alt || s > m + 6 + alt) return;   // t: onde a outra linha cruza esta; s: a altura do cruzamento na outra
        const g0 = leitura(Math.atan2(vy, vx)) + (o.tv ? Math.PI : 0), lado = Math.sin(g0) * ux - Math.cos(g0) * uy, n = alt && Math.abs(s - m / 2) < 1.8 * ts + alt ? ts + 5 : 0;   // lado em que está o número da outra cota
        bl.push([t - 4 - (lado < 0 ? n : 0), t + 4 + (lado > 0 ? n : 0)]);
      });
      let ini = lim[0], r = [lim[0], lim[0]]; [...bl.sort((p, q) => p[0] - q[0]), [lim[1], lim[1]]].forEach(([p, q]) => { p = Math.min(p, lim[1]); if (p - ini > r[1] - r[0]) r = [ini, p]; ini = Math.max(ini, q); });
      return r[1] > r[0] ? r : lim;
    }
    const noTrecho = ([a, b], w) => (b - a < w ? (a + b) / 2 : Math.max(a + w / 2, Math.min(b - w / 2, 0)));   // desvio do centro: o menor que faz o texto caber no trecho
    // letra do nome da área: diminui em ambientes estreitos para não ficar embaixo das cotas
    function rotuloArea(it, r) {
      const am = ambs.find(x => x.id === it.amb), n = Math.max(7, String(am ? (am.sigla || am.nome) : (it.nome || 'Área')).length), l = letra(it), cabe = r?.cv ? r.cv.width * r.cell - 72 : 1e4, tl = l * Math.min(1, Math.max(0.6, cabe / (n * 14 * l)));
      return { tl, w: n * 7 * tl, h: 28 * tl };
    }
    const leitura = a => { while (a >= Math.PI / 2 - 0.01) a -= Math.PI; while (a < -Math.PI / 2 - 0.01) a += Math.PI; return a; };   // texto da cota nunca de cabeça para baixo; na vertical, lido da direita
    const FOLHAS_PADRAO = { giro: 1, correr: 2, camarao: 4 };
    const folhas = it => it.f || FOLHAS_PADRAO[it.k] || 1;
    const NOME_PORTA = { giro: 'Porta de giro', correr: 'Porta de correr', camarao: 'Porta camarão' };
    function desenharItem(c, it, k, cor = '#3A2E29') {
      if (expo && it.t === 'cota' && (!expo.cotas || it.oc)) return;
      if (expo && (it.t === 'area' || it.t === 'div') && !expo.areas) return;
      c.save(); c.scale(k, k); c.strokeStyle = cor; c.fillStyle = cor; c.lineCap = 'round'; c.lineJoin = 'round';
      if (it.t === 'linha') { c.lineWidth = 7; c.beginPath(); c.moveTo(it.a[0], it.a[1]); c.lineTo(it.a[2], it.a[3]); c.stroke(); }
      else if (it.t === 'ret') { c.lineWidth = 7; c.strokeRect(it.a[0], it.a[1], it.a[2], it.a[3]); }
      else if (it.t === 'div') { c.strokeStyle = cor === '#3A2E29' ? '#8A7F78' : cor; c.lineWidth = 2.2; c.setLineDash([11, 8]); c.beginPath(); c.moveTo(it.a[0], it.a[1]); c.lineTo(it.a[2], it.a[3]); c.stroke(); c.setLineDash([]); }
      else if (it.t === 'livre') { c.lineWidth = 3.5; c.beginPath(); c.moveTo(it.p[0], it.p[1]); for (let i = 2; i < it.p.length; i += 2) c.lineTo(it.p[i], it.p[i + 1]); c.stroke(); }
      else if (it.t === 'porta') {
        const [x1, y1, x2, y2] = it.a, L = Math.hypot(x2 - x1, y2 - y1), ang = Math.atan2(y2 - y1, x2 - x1), lado = it.m ? 1 : -1, nf = folhas(it);
        const ux = Math.cos(ang), uy = Math.sin(ang), sx = -uy * lado, sy = ux * lado;   // (sx, sy) aponta para o lado em que a porta abre
        const he = grossas() ? espEm(it) * esc.upm / 2 : 0;
        if (he) c.lineCap = 'butt';
        c.lineWidth = he ? 2 * he + 2 : 9; c.strokeStyle = '#fff'; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.lineCap = 'round';
        c.strokeStyle = cor;
        if (he) {   // batentes nas duas pontas do vão; a folha abre a partir da face da parede
          if (!c.camada) { c.lineWidth = 2.4; c.beginPath(); [[x1, y1], [x2, y2]].forEach(([px, py]) => { c.moveTo(px - sx * he, py - sy * he); c.lineTo(px + sx * he, py + sy * he); }); c.stroke(); }
          if (it.k !== 'correr') c.translate(sx * he, sy * he);
        }
        if (it.k === 'correr') {
          c.lineWidth = 3; c.beginPath();
          if (nf >= 2) {   // duas folhas paralelas, uma de cada lado da linha da parede, com sobreposição no meio
            c.moveTo(x1 - sx * 4.5, y1 - sy * 4.5); c.lineTo(x1 + ux * L * 0.58 - sx * 4.5, y1 + uy * L * 0.58 - sy * 4.5);
            c.moveTo(x1 + ux * L * 0.42 + sx * 4.5, y1 + uy * L * 0.42 + sy * 4.5); c.lineTo(x2 + sx * 4.5, y2 + sy * 4.5); c.stroke();
          } else {   // uma folha que corre ao longo da parede (seta mostra o sentido)
            c.moveTo(x1 + ux * L * 0.4 + sx * 4.5, y1 + uy * L * 0.4 + sy * 4.5); c.lineTo(x2 + sx * 4.5, y2 + sy * 4.5); c.stroke();
            c.lineWidth = 1.4; c.setLineDash([5, 4]); c.beginPath(); c.moveTo(x1 + ux * L * 0.4 + sx * 4.5, y1 + uy * L * 0.4 + sy * 4.5); c.lineTo(x1 + ux * 8 + sx * 4.5, y1 + uy * 8 + sy * 4.5); c.stroke(); c.setLineDash([]);
            c.beginPath(); c.moveTo(x1 + ux * 8 + sx * 4.5, y1 + uy * 8 + sy * 4.5); c.lineTo(x1 + ux * 16 + sx * 9.5, y1 + uy * 16 + sy * 9.5); c.moveTo(x1 + ux * 8 + sx * 4.5, y1 + uy * 8 + sy * 4.5); c.lineTo(x1 + ux * 16 + sx * -0.5, y1 + uy * 16 + sy * -0.5); c.stroke();
          }
          c.lineWidth = 1.6; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x1 + ux * 6, y1 + uy * 6); c.moveTo(x2, y2); c.lineTo(x2 - ux * 6, y2 - uy * 6); c.stroke();
        } else if (it.k === 'camarao') {   // sanfonada: folhas em zigue-zague
          const n = Math.max(2, nf), h = L / n * 0.55;
          c.lineWidth = 2.6; c.beginPath(); c.moveTo(x1, y1);
          for (let i = 1; i <= n; i++) { const o = i % 2 && i < n ? h : 0; c.lineTo(x1 + ux * L * i / n + sx * o, y1 + uy * L * i / n + sy * o); }
          c.stroke();
          c.lineWidth = 1.6; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x1 + ux * 6, y1 + uy * 6); c.moveTo(x2, y2); c.lineTo(x2 - ux * 6, y2 - uy * 6); c.stroke();
        } else if (nf >= 2) {   // duas folhas, cada uma com meia largura e dobradiça numa ponta
          const r = L / 2;
          c.lineWidth = 2.5; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x1 + sx * r, y1 + sy * r); c.moveTo(x2, y2); c.lineTo(x2 + sx * r, y2 + sy * r); c.stroke();
          c.setLineDash([8, 6]); c.beginPath();
          if (lado < 0) { c.arc(x1, y1, r, ang - Math.PI / 2, ang); c.moveTo(x2 + Math.cos(ang - Math.PI) * r, y2 + Math.sin(ang - Math.PI) * r); c.arc(x2, y2, r, ang - Math.PI, ang - Math.PI / 2); }
          else { c.arc(x1, y1, r, ang, ang + Math.PI / 2); c.moveTo(x2 + Math.cos(ang + Math.PI / 2) * r, y2 + Math.sin(ang + Math.PI / 2) * r); c.arc(x2, y2, r, ang + Math.PI / 2, ang + Math.PI); }
          c.stroke(); c.setLineDash([]);
        } else {
          c.lineWidth = 2.5; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x1 + sx * L, y1 + sy * L); c.stroke();
          c.setLineDash([8, 6]); c.beginPath(); lado < 0 ? c.arc(x1, y1, L, ang - Math.PI / 2, ang) : c.arc(x1, y1, L, ang, ang + Math.PI / 2); c.stroke(); c.setLineDash([]);
        }
      } else if (it.t === 'texto') { c.translate(it.x, it.y); c.rotate(it.r || 0); c.font = `600 ${Math.round(34 * letra(it) * maisTexto(it))}px Mont, Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(it.s, 0, 0); }
      else if (it.t === 'cota') {
        const [x1, y1, x2, y2] = it.a, ang = Math.atan2(y2 - y1, x2 - x1), ux = Math.cos(ang), uy = Math.sin(ang), nx = -uy, ny = ux, dv = !expo && diverge(it), az = dv ? '#C22F22' : '#2B5F8A';   // vermelho = medida que não fecha com o desenho (só na tela)
        c.strokeStyle = az; c.fillStyle = az; c.lineWidth = noMinimo(1.5, 1); c.lineCap = 'butt';
        if (it.oc) { c.globalAlpha = 0.3; c.setLineDash([6, 4]); }
        c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2);
        if (it.b) {   // linhas de chamada: da parede até um pouco além da linha de cota
          // a chamada sai da face da parede em que a medida começa ou termina
          [[it.b[0], it.b[1], x1, y1], [it.b[2], it.b[3], x2, y2]].forEach(([bx, by, px, py]) => {
            const h = (px - bx) * nx + (py - by) * ny, s = (h || it.off) < 0 ? -1 : 1, ini = Math.min(Math.max(0, Math.abs(h) - 6), grossas() ? opc.esp * esc.upm / 2 + 3 : 4);
            c.moveTo(px + nx * (s * ini - h), py + ny * (s * ini - h)); c.lineTo(px + nx * 8 * s, py + ny * 8 * s);
          });
        } else { c.moveTo(x1 - nx * 9, y1 - ny * 9); c.lineTo(x1 + nx * 9, y1 + ny * 9); c.moveTo(x2 - nx * 9, y2 - ny * 9); c.lineTo(x2 + nx * 9, y2 + ny * 9); }
        const vx = (ux + nx) * 5, vy = (uy + ny) * 5;   // marcas oblíquas (45°) nas pontas, como no desenho técnico
        c.moveTo(x1 - vx, y1 - vy); c.lineTo(x1 + vx, y1 + vy); c.moveTo(x2 - vx, y2 - vy); c.lineTo(x2 + vx, y2 + vy);
        c.stroke(); c.setLineDash([]);
        const medL = it.b ? medCota(it) : Math.hypot(x2 - x1, y2 - y1);
        const s = it.b && it.fx && it.vm && esc ? `${dv ? '⚠ ' : ''}${fmt(it.vm)} m` : !it.b && it.v ? `${fmt(it.v)} m` : (medida(medL) || 'sem escala');
        const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, a = leitura(ang) + (it.tv ? Math.PI : 0); let tc = Math.round(21 * opc.fc), dv0 = 0; const tc0 = tc;
        c.font = `600 ${tc}px Mont, Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'bottom';
        if (!expo) {   // cresce até onde cabe na própria cota, para não cobrir a vizinha nem as que cruzam
          const L = Math.hypot(x2 - x1, y2 - y1), v = trechoLivre(it, mx, my, ux, uy, [3 - L / 2, L / 2 - 3]), w = c.measureText(s).width;
          tc = noMinimo(tc, LER, tc * (v[1] - v[0]) / w); dv0 = noTrecho(v, w * tc / tc0); if (tc !== tc0) c.font = `600 ${tc}px Mont, Arial, sans-serif`;
        }
        c.translate(mx + ux * dv0, my + uy * dv0); c.rotate(a);
        c.lineWidth = 5 * tc / tc0; c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineJoin = 'round'; c.strokeText(s, 0, -4); c.fillText(s, 0, -4);
      } else if (it.t === 'area') {
        const r = regiaoDe(it), am = ambs.find(x => x.id === it.amb), nome = am ? (am.sigla || am.nome) : (it.nome || 'Área');
        if (r?.cv) { c.globalAlpha = 0.4; c.drawImage(r.cv, r.bx, r.by, r.cv.width * r.cell, r.cv.height * r.cell); c.globalAlpha = 1; }
        const px = r?.cx ?? it.x, py = r?.cy ?? it.y, cy = 0; let cx = 0; c.translate(px, py); if (it.r) c.rotate(it.r);
        const l2 = r?.area ? `${fmt(r.area)} m²` : (r?.erro === 'aberto' ? 'cômodo aberto' : '—'), tl0 = rotuloArea(it, r).tl; let tl = tl0;
        if (!expo && r?.cv && Math.abs(Math.sin(2 * (it.r || 0))) < 0.1) {   // na tela, cresce até a largura livre do cômodo
          c.font = `700 ${24 * tl}px Mont, Arial, sans-serif`; const w1 = c.measureText(nome).width; c.font = `600 ${22 * tl}px Mont, Arial, sans-serif`;
          const w = Math.max(w1, c.measureText(l2).width), ex = Math.round(Math.cos(it.r || 0)), ey = Math.round(Math.sin(it.r || 0)), q = [(r.bx - px) * ex + (r.by - py) * ey, (r.bx + r.cv.width * r.cell - px) * ex + (r.by + r.cv.height * r.cell - py) * ey].sort((p, n) => p - n);
          const v = trechoLivre(it, px, py, ex, ey, [q[0] + 7, q[1] - 7], 24 * noMinimo(tl, LER / 22)); tl = noMinimo(tl, LER / 22, tl * (v[1] - v[0]) / w); cx = noTrecho(v, w * tl / tl0);
        }
        const dy = 14 * tl;
        c.font = `700 ${Math.round(24 * tl)}px Mont, Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 5 * tl / tl0; c.strokeStyle = 'rgba(255,255,255,.92)'; c.fillStyle = '#5a3a28';
        c.strokeText(nome, cx, cy - dy); c.fillText(nome, cx, cy - dy);
        c.font = `600 ${Math.round(22 * tl)}px Mont, Arial, sans-serif`; c.strokeText(l2, cx, cy + dy); c.fillText(l2, cx, cy + dy);
      } else if (it.t === 'el') {
        const [w, d] = dimEl(it);
        c.translate(it.x, it.y); c.rotate(it.r); if (it.m) c.scale(-1, 1);
        c.lineWidth = 2.4; c.fillStyle = cor; simbolo(c, it.k, w, d, upm(), it);
      }
      c.restore();
    }
    function desenharTudo(c, k) {
      recalcTodas(); const gr = grossas();
      pilha.forEach(it => { if (it.t === 'area') desenharItem(c, it, k); }); if (gr) paredesGrossas(c, k);
      pilha.forEach(it => { if (it.t !== 'area' && !(gr && (it.t === 'linha' || it.t === 'ret'))) desenharItem(c, it, k); });
    }
    function caixaDe(it, meia = metadeTexto) {
      if (it.t === 'el') { let [w, d] = dimEl(it); if (/^mesa/.test(it.k) && it.q) { w += 2 * FORA_CAD * upm(); d += 2 * FORA_CAD * upm(); } return [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([a, b]) => rot(it, a, b)); }
      let xs = [], ys = [];
      if (it.t === 'linha' || it.t === 'cota' || it.t === 'div') { xs = [it.a[0], it.a[2]]; ys = [it.a[1], it.a[3]]; if (it.b) { xs.push(it.b[0], it.b[2]); ys.push(it.b[1], it.b[3]); } }
      else if (it.t === 'porta') {
        const [x1, y1, x2, y2] = it.a; xs = [x1, x2]; ys = [y1, y2];
        const L = Math.hypot(x2 - x1, y2 - y1), ang = Math.atan2(y2 - y1, x2 - x1), lado = it.m ? 1 : -1, sx = -Math.sin(ang) * lado, sy = Math.cos(ang) * lado, nf = folhas(it);
        if (it.k === 'camarao') { const h = L / Math.max(2, nf) * 0.55; xs.push((x1 + x2) / 2 + sx * h); ys.push((y1 + y2) / 2 + sy * h); }
        else if (it.k !== 'correr') { const r = nf >= 2 ? L / 2 : L; xs.push(x1 + sx * r); ys.push(y1 + sy * r); if (nf >= 2) { xs.push(x2 + sx * r); ys.push(y2 + sy * r); } }
      }
      else if (it.t === 'area') { const r = regiaoDe(it); if (r?.cv) { xs = [r.bx, r.bx + r.cv.width * r.cell]; ys = [r.by, r.by + r.cv.height * r.cell]; } else { xs = [it.x - 12, it.x + 12]; ys = [it.y - 12, it.y + 12]; } }
      else if (it.t === 'ret') { xs = [it.a[0], it.a[0] + it.a[2]]; ys = [it.a[1], it.a[1] + it.a[3]]; }
      else if (it.t === 'livre') { for (let i = 0; i < it.p.length; i += 2) { xs.push(it.p[i]); ys.push(it.p[i + 1]); } }
      else if (it.t === 'texto') { const [hw, hh] = meia(it); const q = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].map(([a, b]) => rotT(it, a, b)); xs = q.map(p => p[0]); ys = q.map(p => p[1]); }
      const x0 = Math.min(...xs) - 8, x1 = Math.max(...xs) + 8, y0 = Math.min(...ys) - 8, y1 = Math.max(...ys) + 8;
      return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    }
    const bbox = it => { const p = caixaDe(it); const xs = p.map(q => q[0]), ys = p.map(q => q[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
    // pontas de ajuste do item selecionado
    function alcasDe(it) {
      if (it.t === 'cota' && it.b) return [{ k: 'ca', i: 0, p: [it.a[0], it.a[1]] }, { k: 'ca', i: 1, p: [it.a[2], it.a[3]] }, { k: 'off', p: [(it.a[0] + it.a[2]) / 2, (it.a[1] + it.a[3]) / 2] }];
      if (it.t === 'linha' || it.t === 'cota' || it.t === 'porta' || it.t === 'div') return [{ k: 'p', i: 0, p: [it.a[0], it.a[1]] }, { k: 'p', i: 1, p: [it.a[2], it.a[3]] }];
      if (it.t === 'ret') { const [x, y, w, h] = it.a; return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map((p, i) => ({ k: 'c', i, p })); }
      if (it.t === 'el') return [{ k: 'giro', p: alcaGiro(it) }, ...((LIB[it.k].ed || 'wd') === 'prop' ? [{ k: 'larg', p: alcaLarg(it) }] : alcasBorda(it))];
      if (it.t === 'texto') return [{ k: 'giro', p: alcaTexto(it) }];
      return [];
    }
    function desenhar() {
      const k = cv.width / LW;
      g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
      desenharFundo(g, k, 0.45);
      g.strokeStyle = '#efe7dd'; g.lineWidth = 1;
      for (let x = 0; x <= LW; x += GRADE * 2) { g.beginPath(); g.moveTo(x * k, 0); g.lineTo(x * k, cv.height); g.stroke(); }
      for (let y = 0; y <= LH; y += GRADE * 2) { g.beginPath(); g.moveTo(0, y * k); g.lineTo(cv.width, y * k); g.stroke(); }
      desenharTudo(g, k);
      if (atual) {
        desenharItem(g, atual, k, '#B15C34');
        const L = atual.t === 'ret' ? null : atual.a && Math.hypot(atual.a[2] - atual.a[0], atual.a[3] - atual.a[1]);
        const s = atual.t === 'ret' ? (esc ? `${fmt(Math.max(0, atual.a[2] / esc.upm - opc.esp))} × ${fmt(Math.max(0, atual.a[3] / esc.upm - opc.esp))} m` : '') : atual.t !== 'livre' && atual.t !== 'cota' ? medida(L) : '';
        if (s) {   // medida ao vivo: perto da ponta que está sendo puxada, sem ficar embaixo do dedo nem fora da tela
          const t = noMinimo(26, 15), v = tela.getBoundingClientRect(), p = cv.getBoundingClientRect(), v0 = (v.left - p.left) / kTela, v1 = (v.right - p.left) / kTela, vt = (v.top - p.top) / kTela;
          g.save(); g.scale(k, k); g.font = `700 ${t}px Mont, Arial, sans-serif`; const w = g.measureText(s).width + t * 0.54, h = t * 1.23, longe = Math.max(28, (donoT === 'touch' ? 50 : 20) / kTela);
          let [x, y] = atual.t === 'ret' && acao?.em ? acao.em : [atual.a[2], atual.a[3]]; const lado = x > (v0 + v1) / 2 ? -1 : 1;
          y -= longe; if (y - h / 2 < vt) { y = vt + h / 2 + 4 / kTela; x += lado * (w / 2 + longe); }
          x = Math.max(v0 + w / 2, Math.min(v1 - w / 2, x));
          g.fillStyle = 'rgba(29,26,25,.85)'; g.fillRect(x - w / 2, y - h / 2, w, h); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y); g.restore();
        }
      }
      g.save(); g.scale(k, k);
      ids.forEach(i => {
        const it = pilha[i]; if (!it) return;
        const pts = caixaDe(it, meiaTela);
        g.strokeStyle = '#2B7BE4'; g.lineWidth = noMinimo(2.2, 1.4); g.setLineDash([8, 5]);
        g.beginPath(); pts.forEach(([x, y], j) => (j ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.stroke(); g.setLineDash([]);
      });
      const it = unico();
      if (it) {
        if (it.t === 'el' && !LIB[it.k].parede && (it.ok || it.gx)) {   // lados encostados, em verde
          const [w, d] = dimEl(it).map(v => v / 2), z = MEIA_PAREDE, gy = semGiro(it) ? it.gy || (it.gx ? 0 : -1) : it.ok ? -1 : 0;
          g.strokeStyle = '#2F7D5B'; g.lineWidth = 6; g.beginPath();
          if (gy) { g.moveTo(...noLado(it, -w, gy * (d + z))); g.lineTo(...noLado(it, w, gy * (d + z))); }
          if (it.gx) { g.moveTo(...noLado(it, it.gx * (w + z), -d)); g.lineTo(...noLado(it, it.gx * (w + z), d)); }
          g.stroke();
        }
        if (it.t === 'el') { const [hx, hy] = alcaGiro(it), [cx, cy] = rot(it, 0, dimEl(it)[1] / 2); g.strokeStyle = '#2B7BE4'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx, cy); g.lineTo(hx, hy); g.stroke(); }
        if (it.t === 'texto') { const [hx, hy] = alcaTexto(it), [cx, cy] = rotT(it, 0, -meiaTela(it)[1]); g.strokeStyle = '#2B7BE4'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx, cy); g.lineTo(hx, hy); g.stroke(); }
        if (it.t === 'linha') medLinha(g, it.a, '#2B7BE4', medLin(it));
        if (it.t === 'ret') { const [x, y, w, h] = it.a, z = espDe(it) * upm(); medLinha(g, [x, y, x + w, y], '#2B7BE4', w - z); medLinha(g, [x + w, y, x + w, y + h], '#2B7BE4', h - z); }
        if (it.t === 'porta' || it.t === 'div') medLinha(g, it.a, '#2B7BE4');
        const ra = noMinimo(12, 6.5), rq = ra * 0.84;
        alcasDe(it).forEach(h => {
          g.fillStyle = h.k === 'giro' || h.k === 'off' ? '#2B7BE4' : '#fff'; g.strokeStyle = '#2B7BE4'; g.lineWidth = noMinimo(2.4, 1.4);
          if (h.k === 'giro' || h.k === 'p' || h.k === 'ca' || h.k === 'off') { g.beginPath(); g.arc(h.p[0], h.p[1], ra, 0, 2 * Math.PI); g.fill(); g.stroke(); }
          else { g.beginPath(); g.rect(h.p[0] - rq, h.p[1] - rq, 2 * rq, 2 * rq); g.fill(); g.stroke(); }
        });
      }
      if (marq) { const [x0, y0, x1, y1] = marq; g.fillStyle = 'rgba(43,123,228,.10)'; g.strokeStyle = '#2B7BE4'; g.lineWidth = 2; g.setLineDash([8, 5]); g.fillRect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0)); g.strokeRect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0)); g.setLineDash([]); }
      g.restore();
    }
    const dSegPt = (x, y, x1, y1, x2, y2) => { const L2 = (x2 - x1) ** 2 + (y2 - y1) ** 2; const t = L2 ? Math.max(0, Math.min(1, ((x - x1) * (x2 - x1) + (y - y1) * (y2 - y1)) / L2)) : 0; return Math.hypot(x - (x1 + t * (x2 - x1)), y - (y1 + t * (y2 - y1))); };
    // alça mais próxima do toque; num elemento, a borda inteira também serve, e o miolo fica livre para mover
    function alcaEm(it, x, y, raio) {
      const dist = a => Math.hypot(a.p[0] - x, a.p[1] - y), el = it.t === 'el', [w, d] = el ? dimEl(it) : [0, 0];
      const [u, v] = el ? eixos(it) : [], lx = u ? (x - it.x) * u[0] + (y - it.y) * u[1] : 0, ly = u ? (x - it.x) * v[0] + (y - it.y) * v[1] : 0;
      let b = null, bd = raio;
      alcasDe(it).forEach(a => {
        let q = dist(a); if (a.k === 'larg' && (it.m ? -lx : lx) < w * 0.22) return;
        if (a.k === 'bd') {
          const t = a.sx ? w : d, o = a.sx ? d : w, fora = a.sx ? a.sx * lx - w / 2 : a.sy * ly - d / 2, ao = Math.abs(a.sx ? ly : lx);
          if (fora < -0.28 * t) return;                                        // miolo do elemento: mover
          if (ao < o / 2 + 4 && Math.abs(fora) < raio * 0.45 && perto(it, x, y) < raio * 0.45) q = Math.min(q, Math.abs(fora) + raio * 0.5);
        }
        if (q < bd) { bd = q; b = a; }
      });
      return b;
    }
    function perto(it, x, y) {
      const dSeg = (x1, y1, x2, y2) => dSegPt(x, y, x1, y1, x2, y2);
      if (it.t === 'porta') {
        const [x1, y1, x2, y2] = it.a, dl = dSeg(x1, y1, x2, y2);
        if (it.k === 'correr') return Math.max(0, dl - 12);
        const L = Math.hypot(x2 - x1, y2 - y1), ang = Math.atan2(y2 - y1, x2 - x1), lado = it.m ? 1 : -1, nf = folhas(it);
        const ux = Math.cos(ang), uy = Math.sin(ang), sx = -uy * lado, sy = ux * lado, al = (x - x1) * ux + (y - y1) * uy, pp = (x - x1) * sx + (y - y1) * sy;
        if (it.k === 'camarao') return al >= 0 && al <= L && pp >= -8 && pp <= L / Math.max(2, nf) * 0.55 + 8 ? 0 : dl;
        if (nf >= 2) return al >= 0 && al <= L && pp >= -4 && pp <= L / 2 ? 0 : dl;
        const dx = x - x1, dy = y - y1, r = Math.hypot(dx, dy);
        const da = ((Math.atan2(dy, dx) - ang + 3 * Math.PI) % (2 * Math.PI)) - Math.PI;
        const dentro = r <= L && (lado < 0 ? da <= 0 && da >= -Math.PI / 2 : da >= 0 && da <= Math.PI / 2);
        return dentro ? 0 : dl;   // toda a área de abertura da porta seleciona a porta
      }
      if (it.t === 'linha' || it.t === 'cota' || it.t === 'div') return dSeg(...it.a);
      if (it.t === 'ret') { const [a, b, w, h] = it.a; return Math.min(dSeg(a, b, a + w, b), dSeg(a + w, b, a + w, b + h), dSeg(a, b + h, a + w, b + h), dSeg(a, b, a, b + h)); }
      if (it.t === 'livre') { let d = 1e9; for (let i = 2; i < it.p.length; i += 2) d = Math.min(d, dSeg(it.p[i - 2], it.p[i - 1], it.p[i], it.p[i + 1])); return d; }
      if (it.t === 'texto') { const [hw, hh] = meiaTela(it), c = Math.cos(-(it.r || 0)), s = Math.sin(-(it.r || 0)), dx = x - it.x, dy = y - it.y, lx = dx * c - dy * s, ly = dx * s + dy * c; return Math.max(Math.abs(lx) - hw, Math.abs(ly) - hh, 0); }
      if (it.t === 'el') { const [lx, ly] = local(it, x, y); return Math.min(...partes(it).map(([a, b, c, d]) => Math.max(a - lx, lx - c, b - ly, ly - d, 0))); }
      return 1e9;
    }
    function acerta(x, y) {
      const tol = Math.max(22, 16 / kTela);
      let mi = -1, md = tol;
      // elementos, portas e textos têm prioridade sobre as paredes; em empate, vale o desenhado por último
      pilha.forEach((it, i) => { const d = it.t === 'area' ? 1e9 : perto(it, x, y) - (it.t === 'el' || it.t === 'texto' || it.t === 'porta' ? tol * 0.6 : 0); if (d <= md) { md = d; mi = i; } });
      return mi;
    }

    // ---- paredes: cada "parede" é o vão entre duas junções (T ou cruzamento) ----
    const R1 = v => Math.round(v * 10) / 10;
    const mesmoPar = (p, q) => (Math.hypot(p[0] - q[0], p[1] - q[1]) < 8 && Math.hypot(p[2] - q[2], p[3] - q[3]) < 8) || (Math.hypot(p[0] - q[2], p[1] - q[3]) < 8 && Math.hypot(p[2] - q[0], p[3] - q[1]) < 8);
    function lados(o) { if (o.t === 'linha' || extras?.has(o)) return [o.a]; if (o.t === 'ret') { const [x, y, w, h] = o.a; return [[x, y, x + w, y], [x + w, y, x + w, y + h], [x, y + h, x + w, y + h], [x, y, x, y + h]]; } return []; }
    // pontos onde outras paredes encostam ou cruzam esta (ordenados ao longo dela)
    function cortesDe(L, dono = L) {
      const [x1, y1, x2, y2] = L.a, dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy); if (len < 30) return [];
      const eps = 8 / len, cs = [];
      pilha.forEach(o => {
        if (o === dono) return;
        lados(o).forEach(([a, b, c, d]) => {
          [[a, b], [c, d]].forEach(([px, py]) => { if (dSegPt(px, py, x1, y1, x2, y2) < 6) { const t = ((px - x1) * dx + (py - y1) * dy) / (len * len); if (t > eps && t < 1 - eps) cs.push([t, px, py]); } });
          const ex = c - a, ey = d - b, den = dx * ey - dy * ex; if (Math.abs(den) < 1e-6) return;
          const t = ((a - x1) * ey - (b - y1) * ex) / den, u = ((a - x1) * dy - (b - y1) * dx) / den;
          if (t > eps && t < 1 - eps && u > 0.02 && u < 0.98) cs.push([t, x1 + t * dx, y1 + t * dy]);
        });
      });
      cs.sort((p, q) => p[0] - q[0]);
      const out = []; cs.forEach(c => { if (!out.length || (c[0] - out[out.length - 1][0]) * len > 8) out.push(c); });
      return out;
    }
    // parte a linha i em vãos; devolve os índices dos pedaços
    function dividir(i) {
      const L = pilha[i], cs = cortesDe(L); if (!cs.length) return [i];
      if (L.fx && esc && !pilha.some(o => o.t === 'cota' && o.fx && o.b && mesmoPar(o.b, L.a))) {   // a parede medida vai ser partida: a medida continua numa cota
        const u = dirDe(L.a); cotaMedida(L.a, vmDe(L), 34 * (ladoSala(L.a, u, 30) || 1), fcLinha(L));
      }
      const pts = [[L.a[0], L.a[1]], ...cs.map(c => [R1(c[1]), R1(c[2])]), [L.a[2], L.a[3]]], novas = [];
      for (let q = 0; q < pts.length - 1; q++) novas.push({ t: 'linha', a: [...pts[q], ...pts[q + 1]], ...(L.e != null ? { e: L.e } : {}) });
      pilha.splice(i, 1, ...novas); return novas.map((_, q) => i + q);
    }
    function retParaLinhas(i) {
      const R0 = pilha[i], [a, b, w, h] = R0.a, e = R0.e, bate = (v, L) => v && esc && Math.abs(L / esc.upm - espDe(R0) - v) <= tolM(v), vw = bate(R0.vw, w), vd = bate(R0.vd, h);
      pilha.splice(i, 1, ...[[a, b, a + w, b], [a + w, b, a + w, b + h], [a + w, b + h, a, b + h], [a, b + h, a, b]].map(p => ({ t: 'linha', a: p, ...(e != null ? { e } : {}) })));
      if (vw) cotaMedida([a, b, a + w, b], R0.vw, 34); if (vd) cotaMedida([a, b, a, b + h], R0.vd, -34);   // largura e comprimento medidos no cômodo
      return [i, i + 1, i + 2, i + 3];
    }
    function cotaMedida(b, vm, off, fc) { const c = { t: 'cota', a: [0, 0, 0, 0], b: b.map(R1), off, man: 1, fx: 1, vm, ...(fc && fc !== 'ii' ? { fc } : {}) }; pilha.push(c); recalcCota(c); }
    // ---- medidas tiradas no local: vm = valor medido (m). Ele nunca é trocado pelo valor do desenho; se os dois não baterem, a cota fica marcada ----
    const tolM = v => Math.max(0.02, v * 0.003);   // diferença normal de medição (reboco, posição da trena)
    const medida1 = o => !!(o.fx && (o.t === 'linha' || (o.t === 'cota' && o.b)));
    const medO = o => (o.t === 'cota' ? medCota(o) : medLin(o)) / upm();
    const vmDe = o => o.vm ?? Math.round(medO(o) * 1000) / 1000;
    const outraArea = (ar, lc) => Math.abs(ar - lc) > Math.max(0.05, lc * 0.02);   // área do desenho diferente de largura × comprimento
    const diverge = o => !!(esc && medida1(o) && o.vm && Math.abs(medO(o) - o.vm) > tolM(o.vm));
    const selar = () => { if (esc) pilha.forEach(o => { if (medida1(o) && o.vm == null) o.vm = vmDe(o); }); };   // croquis de versões anteriores não guardavam o valor
    const esquecer = o => { delete o.fx; delete o.vm; };
    function normalizar() { const g0 = ids.map(i => pilha[i]); normalizarParedes(); ids = g0.map(o => pilha.indexOf(o)).filter(i => i >= 0); }
    const maisPerto = (idx, x, y) => idx.reduce((b, k) => (perto(pilha[k], x, y) < perto(pilha[b], x, y) ? k : b), idx[0]);
    // toque numa parede: seleciona só o vão tocado (cômodos e linhas compridas são partidos nas junções)
    function paredeEm(i, x, y) {
      if (pilha[i].t === 'ret') i = maisPerto(retParaLinhas(i), x, y);
      if (pilha[i].t !== 'linha') return i;
      return maisPerto(dividir(i), x, y);
    }
    function normalizarParedes() {
      for (let i = pilha.length - 1; i >= 0; i--) if (pilha[i].t === 'ret') retParaLinhas(i);
      for (let i = pilha.length - 1; i >= 0; i--) if (pilha[i].t === 'linha') dividir(i);
      for (let i = pilha.length - 1; i > 0; i--) if (pilha[i].t === 'linha' && pilha.some((o, k) => k < i && o.t === 'linha' && mesmoPar(o.a, pilha[i].a))) pilha.splice(i, 1);   // parede desenhada duas vezes
    }
    // vãos como estão hoje, sem alterar o desenho (para procurar a parede de uma cota)
    function pecasDeParedes(comEsp = false) {
      const r = [];
      pilha.forEach(o => lados(o).forEach(a => {
        const L = { a }, cs = cortesDe(L, o), pts = [[a[0], a[1]], ...cs.map(c => [c[1], c[2]]), [a[2], a[3]]];
        for (let q = 0; q < pts.length - 1; q++) { const s = [...pts[q], ...pts[q + 1]]; r.push(comEsp ? { a: s, e: espDe(o) } : s); }
      }));
      return r;
    }

    // ---- cotas ligadas às paredes (padrão do desenho técnico) ----
    const eixoCota = c => { if (c.u) return c.u; const dx = c.b[2] - c.b[0], dy = c.b[3] - c.b[1], L = Math.hypot(dx, dy) || 1; return [dx / L, dy / L]; };
    const eixoLen = c => { const [ux, uy] = eixoCota(c); return (c.b[2] - c.b[0]) * ux + (c.b[3] - c.b[1]) * uy; };   // distância entre os eixos das paredes
    const medCota = (c, ts) => { const [a, b] = descontos(c.b, eixoCota(c), c.fc, ts); return eixoLen(c) - (a + b) * upm(); };   // medida mostrada: de face a face
    const recalcTodas = () => { const ts = trechos(); pilha.forEach(o => { if (o.t === 'cota' && o.b) recalcCota(o, ts); }); };
    const offEm = (c, x, y) => { const [ux, uy] = eixoCota(c); let off = Math.round((-(x - c.b[0]) * uy + (y - c.b[1]) * ux) / 2) * 2; if (Math.abs(off) < 12) off = off < 0 ? -12 : 12; return off; };
    const recalcCota = (c, ts) => {
      if (!c.b) return; const [ux, uy] = eixoCota(c), [d0, d1] = descontos(c.b, [ux, uy], c.fc, ts), L = eixoLen(c) - (d0 + d1) * upm(), x = c.b[0] - uy * c.off + ux * d0 * upm(), y = c.b[1] + ux * c.off + uy * d0 * upm();
      c.a = [R1(x), R1(y), R1(x + ux * L), R1(y + uy * L)];
    };
    // Cotas necessárias: largura e comprimento de cada ambiente (e os trechos que faltarem em ambientes em L ou com recorte),
    // o total por fora e as paredes que não fecham ambiente. Trechos seguidos da mesma parede contam como um só.
    function gerarCotas() {
      if (!esc) { alert('Defina a escala primeiro: desenhe uma ↔ Cota sobre uma medida conhecida.'); return; }
      const ps = pecasDeParedes().filter(a => Math.hypot(a[2] - a[0], a[3] - a[1]) > 4);
      if (!ps.length) { alert('Desenhe as paredes primeiro.'); return; }
      for (let i = pilha.length - 1; i >= 0; i--) { const c = pilha[i]; if (c.t === 'cota' && c.b && !c.man && !c.fx && !c.oc) pilha.splice(i, 1); }   // refaz só as geradas que ninguém mediu
      const ts = trechos(), sl = salas(), eixos = eixosPlanta(), tol = Math.max(8, 0.06 * esc.upm), meia = grossas() ? opc.esp * esc.upm / 2 : 4, novas = [];
      const P = (u, x, y) => x * u[0] + y * u[1], feitas = () => pilha.filter(o => o.t === 'cota' && o.b);
      const nova = (b, u, off, fc, comU) => { const c = { t: 'cota', a: [0, 0, 0, 0], b: b.map(R1), off, ...(comU ? { u } : {}), ...(fc !== 'ii' ? { fc } : {}) }; recalcCota(c, ts); return c; };
      const poe = c => { pilha.push(c); novas.push(c); };
      // quanto o texto da cota atrapalharia ali (sobre elementos, portas, nomes e outras cotas)
      const estorvos = pilha.filter(o => ['el', 'texto', 'porta', 'area'].includes(o.t)).map(o => { if (o.t !== 'area') return bbox(o); const r = regiaoDe(o), x = r?.cx ?? o.x, y = r?.cy ?? o.y, z = rotuloArea(o, r); return [x - z.w, y - z.h, x + z.w, y + z.h]; });
      const caixaTxt = c => { const v = Math.abs(c.a[2] - c.a[0]) < Math.abs(c.a[3] - c.a[1]), mx = (c.a[0] + c.a[2]) / 2, my = (c.a[1] + c.a[3]) / 2, l = 40 * opc.fc, a = 13 * opc.fc; return v ? [mx - 2 * a, my - l, mx + 4, my + l] : [mx - l, my - 2 * a, mx + l, my + 4]; };
      const bate = (p, q) => Math.max(0, Math.min(p[2], q[2]) - Math.max(p[0], q[0])) * Math.max(0, Math.min(p[3], q[3]) - Math.max(p[1], q[1])) / Math.max(1, (p[2] - p[0]) * (p[3] - p[1]));
      const peso = c => { const t = caixaTxt(c); return [...estorvos, ...feitas().map(caixaTxt)].reduce((s, q) => s + Math.min(1, bate(t, q)), 0); };
      const igual = (b, u, c) => { const v = eixoCota(c); if (Math.abs(v[0] * u[0] + v[1] * u[1]) < 0.97) return false; const p = [P(u, b[0], b[1]), P(u, b[2], b[3])].sort((x, y) => x - y), q = [P(u, c.b[0], c.b[1]), P(u, c.b[2], c.b[3])].sort((x, y) => x - y); return Math.abs(p[0] - q[0]) < tol && Math.abs(p[1] - q[1]) < tol; };
      sl.forEach(V0 => {
        // vértices de verdade (junta os trechos alinhados)
        const V = V0.filter((p, i) => { const a = V0[(i - 1 + V0.length) % V0.length], b = V0[(i + 1) % V0.length], u = dirDe([...a, ...p]), v = dirDe([...p, ...b]); return Math.abs(u[0] * v[1] - u[1] * v[0]) > 0.05; }); if (V.length < 3) return;
        const arestas = V.map((p, i) => [...p, ...V[(i + 1) % V.length]]);
        const opcoesDe = (b, u) => {   // posições possíveis da cota, do lado de dentro do ambiente
          const n = [-u[1], u[0]], mx = (b[0] + b[2]) / 2, my = (b[1] + b[3]) / 2, s = dentroPol(V, mx + n[0] * 12, my + n[1] * 12) ? 1 : -1, fc = fcPadrao(b, u, s);
          return [28, 54, 82, 112].map((k, i) => { const c = nova(b, u, s * Math.round(k + meia), fc), m = [(c.a[0] + c.a[2]) / 2, (c.a[1] + c.a[3]) / 2]; return { c, p: peso(c) + i * 0.12 + (dentroPol(V, m[0] + n[0] * s * 20, m[1] + n[1] * s * 20) ? 0 : 3) }; });
        };
        eixos.forEach(u => {
          const niveis = []; const niv = x => { let k = niveis.findIndex(v => Math.abs(v - x) < tol); if (k < 0) { niveis.push(x); k = niveis.length - 1; } return k; };
          V.forEach(p => niv(P(u, p[0], p[1])));
          const pai = niveis.map((_, i) => i), raiz = i => (pai[i] === i ? i : raiz(pai[i])), perto2 = x => niveis.findIndex(v => Math.abs(v - x) < tol);
          const retas = arestas.map(a => { const v = dirDe(a), k = v[0] * u[0] + v[1] * u[1]; if (Math.abs(k) < 0.985) return null; const b = k > 0 ? a : [a[2], a[3], a[0], a[1]]; return { b, i: niv(P(u, b[0], b[1])), j: niv(P(u, b[2], b[3])), L: Math.hypot(a[2] - a[0], a[3] - a[1]) }; }).filter(r => r && r.i !== r.j);
          feitas().forEach(c => {   // o que já está cotado neste ambiente não se repete
            const v = eixoCota(c); if (Math.abs(v[0] * u[0] + v[1] * u[1]) < 0.97) return; const i = perto2(P(u, c.b[0], c.b[1])), j = perto2(P(u, c.b[2], c.b[3])); if (i < 0 || j < 0 || i === j) return;
            if (dentroPol(V, (c.a[0] + c.a[2]) / 2, (c.a[1] + c.a[3]) / 2) || retas.some(r => mesmoPar(r.b, c.b))) pai[raiz(i)] = raiz(j);
          });
          retas.sort((a, b) => b.L - a.L).forEach(r => {
            if (raiz(r.i) === raiz(r.j)) return; pai[raiz(r.i)] = raiz(r.j);
            const cand = retas.filter(q => Math.min(q.i, q.j) === Math.min(r.i, r.j) && Math.max(q.i, q.j) === Math.max(r.i, r.j)).flatMap(q => opcoesDe(q.b, u));
            poe(cand.reduce((m, q) => (q.p < m.p - 1e-6 ? q : m)).c);
          });
        });
        arestas.forEach(a => {   // paredes inclinadas: medida ao longo delas
          const v = dirDe(a); if (eixos.some(u => Math.abs(v[0] * u[0] + v[1] * u[1]) > 0.985) || Math.hypot(a[2] - a[0], a[3] - a[1]) < 25 || feitas().some(c => mesmoPar(c.b, a))) return;
          poe(opcoesDe(a, v).reduce((m, q) => (q.p < m.p - 1e-6 ? q : m)).c);
        });
      });
      // paredes que não fazem parte do contorno de nenhum ambiente fechado
      const xs = ps.flatMap(a => [a[0], a[2]]), ys = ps.flatMap(a => [a[1], a[3]]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
      const soltas = ps.filter(a => { const mx = (a[0] + a[2]) / 2, my = (a[1] + a[3]) / 2; return !sl.some(V => V.some((p, i) => dSegPt(mx, my, ...p, ...V[(i + 1) % V.length]) < 6)); });
      if (soltas.length) { const { nos, retas } = montarRede(soltas, 0); retas.forEach(({ ns }) => {
        const b = [...nos[ns[0]], ...nos[ns[ns.length - 1]]], L = Math.hypot(b[2] - b[0], b[3] - b[1]), u = dirDe(b); if (L < 40 || feitas().some(c => igual(b, u, c) && Math.abs((c.b[0] - b[0]) * -u[1] + (c.b[1] - b[1]) * u[0]) < tol)) return;
        const s = ((b[0] + b[2]) / 2 - cx) * -u[1] + ((b[1] + b[3]) / 2 - cy) * u[0] >= 0 ? 1 : -1; poe(nova(b, u, s * Math.round(42 + meia), 'ii'));
      }); }
      // total por fora, em cada direção
      if (sl.length) eixos.forEach(u => {
        const n = [-u[1], u[0]], pts = sl.flat(), s = pts.map(p => P(u, ...p)), q = pts.map(p => P(n, ...p)), s0 = Math.min(...s), s1 = Math.max(...s), q0 = Math.min(...q), q1 = Math.max(...q);
        const lado = [-1, 1].find(k => { const y = k < 0 ? q0 - 78 : q1 + 78, m = [u[0] * (s0 + s1) / 2 + n[0] * y, u[1] * (s0 + s1) / 2 + n[1] * y]; return m[0] > 24 && m[1] > 24 && m[0] < LW - 24 && m[1] < LH - 24; }) || -1;
        const base = lado < 0 ? q0 : q1, ponta = z => pts.filter(p => Math.abs(P(u, ...p) - z) < tol).reduce((b, p) => (Math.abs(P(n, ...p) - base) < Math.abs(P(n, ...b) - base) ? p : b));
        const b = [...ponta(s0), ...ponta(s1)], fora = c => { const y = P(n, (c.a[0] + c.a[2]) / 2, (c.a[1] + c.a[3]) / 2); return y < q0 || y > q1; };
        if (feitas().some(c => igual(b, u, c) && (fora(c) || !opc.esp))) return;
        const ext = feitas().filter(c => fora(c) && (P(n, c.a[0], c.a[1]) - base) * lado > 0).map(c => (P(n, c.a[0], c.a[1]) - base) * lado), d = Math.min(120, Math.max(54 + meia, ...ext.map(z => z + 36)));
        poe(nova(b, u, Math.round(base + lado * d - P(n, b[0], b[1])), 'xx', true));
      });
      ids = []; grava(); painelSel(); desenhar();
      if (!novas.length) alert('Todos os ambientes já têm as cotas necessárias.');
    }
    function removerCotasGeradas() { for (let i = pilha.length - 1; i >= 0; i--) if (pilha[i].t === 'cota' && pilha[i].b && !pilha[i].man && !pilha[i].fx) pilha.splice(i, 1); ids = []; grava(); painelSel(); desenhar(); }
    // cotas coladas na ponta (px, py) de uma parede: [cota, 0|1]
    const cotasLigadas = (px, py) => { const r = []; pilha.forEach(o => { if (o.t === 'cota' && o.b) [0, 1].forEach(j => { if (Math.hypot(o.b[j * 2] - px, o.b[j * 2 + 1] - py) < 6) r.push([o, j]); }); }); return r; };

    // ---- áreas pelo croqui ("croqui iluminado"): o cômodo é preenchido dentro das paredes, mesmo fora de esquadro ----
    const PALETA = ['232,160,110', '120,170,220', '130,200,150', '220,190,90', '190,140,210', '230,130,150', '110,200,200', '180,180,120'];
    function preencher(x, y, cor) {
      const cell = LW * LH <= 4e6 ? 1 : LW * LH <= 16e6 ? 2 : 4, w = Math.ceil(LW / cell), h = Math.ceil(LH / cell);
      const cv2 = document.createElement('canvas'); cv2.width = w; cv2.height = h;
      const c2 = cv2.getContext('2d', { willReadFrequently: true }), lw = Math.max(2.4, cell * 1.8);
      c2.scale(1 / cell, 1 / cell); c2.strokeStyle = '#000'; c2.lineWidth = lw; c2.lineCap = 'round'; c2.beginPath();
      pilha.forEach(o => { if (o.t === 'linha' || o.t === 'porta' || o.t === 'div') { c2.moveTo(o.a[0], o.a[1]); c2.lineTo(o.a[2], o.a[3]); } else if (o.t === 'ret') c2.rect(...o.a); });
      c2.stroke();
      const d = c2.getImageData(0, 0, w, h).data;
      // faixa ocupada pela espessura das paredes: não conta como área de piso
      let gz = null; const ts = trechos();
      if (esc && ts.some(t => t.e > 0)) {
        const cv3 = document.createElement('canvas'); cv3.width = w; cv3.height = h; const c3 = cv3.getContext('2d', { willReadFrequently: true });
        c3.scale(1 / cell, 1 / cell); c3.strokeStyle = c3.fillStyle = '#000'; c3.lineCap = 'butt'; tracarGrossas(c3, pontasGrossas(ts).map((s, i) => ({ ...s, W: ts[i].e * esc.upm })).filter(s => s.W > 0), 0);
        pilha.forEach(o => { if (o.t !== 'porta') return; c3.lineWidth = Math.max(0.1, espEm(o) * esc.upm); c3.beginPath(); c3.moveTo(o.a[0], o.a[1]); c3.lineTo(o.a[2], o.a[3]); c3.stroke(); });
        gz = c3.getImageData(0, 0, w, h).data;
      }
      const sx = Math.floor(x / cell), sy = Math.floor(y / cell);
      if (sx < 0 || sy < 0 || sx >= w || sy >= h || d[(sy * w + sx) * 4 + 3] > 40) return { erro: 'parede' };
      const reg = new Uint8Array(w * h), pil = new Int32Array(w * h); let sp = 0, n = 0, piso = 0, sxs = 0, sys = 0, x0 = w, x1 = 0, y0 = h, y1 = 0, borda = false, bc = 0;
      pil[sp++] = sy * w + sx; reg[sy * w + sx] = 1;
      const livre = q => !reg[q] && d[q * 4 + 3] <= 40;
      while (sp) {
        const p = pil[--sp], px = p % w, py = (p / w) | 0; n++; sxs += px; sys += py;
        if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py;
        if (px === 0 || py === 0 || px === w - 1 || py === h - 1) borda = true;
        let fora = false;
        if (px > 0) { if (livre(p - 1)) { reg[p - 1] = 1; pil[sp++] = p - 1; } else if (!reg[p - 1]) fora = true; }
        if (px < w - 1) { if (livre(p + 1)) { reg[p + 1] = 1; pil[sp++] = p + 1; } else if (!reg[p + 1]) fora = true; }
        if (py > 0) { if (livre(p - w)) { reg[p - w] = 1; pil[sp++] = p - w; } else if (!reg[p - w]) fora = true; }
        if (py < h - 1) { if (livre(p + w)) { reg[p + w] = 1; pil[sp++] = p + w; } else if (!reg[p + w]) fora = true; }
        if (gz) { const z = gz[p * 4 + 3] / 255; piso += 1 - z; if (fora && z < 0.5) bc++; } else { piso++; if (fora) bc++; }
      }
      if (borda || n > 0.85 * w * h) return { erro: 'aberto' };
      const bw = x1 - x0 + 1, bh = y1 - y0 + 1, out = document.createElement('canvas'); out.width = bw; out.height = bh;
      const oc = out.getContext('2d'), im = oc.createImageData(bw, bh), [cr, cg, cb] = cor.split(',').map(Number);
      for (let yy = 0; yy < bh; yy++) for (let xx = 0; xx < bw; xx++) if (reg[(y0 + yy) * w + x0 + xx]) { const o = (yy * bw + xx) * 4; im.data[o] = cr; im.data[o + 1] = cg; im.data[o + 2] = cb; im.data[o + 3] = 255; }
      oc.putImageData(im, 0, 0);
      // o traço das paredes come meia espessura de cada lado: devolve essa faixa à área (perímetro × meia espessura)
      const areaU = piso * cell * cell + bc * cell * (lw / 2 + 0.35 * cell);
      return { ok: true, cv: out, bx: x0 * cell, by: y0 * cell, cell, w, reg, area: esc ? areaU / (esc.upm * esc.upm) : 0, cx: sxs / n * cell, cy: sys / n * cell };
    }
    const sigParedes = () => JSON.stringify([LW, LH, esc?.upm, opc.esp, pilha.filter(o => o.t === 'linha' || o.t === 'ret' || o.t === 'porta' || o.t === 'div').map(o => [o.t, o.a, o.e])]);
    function regiaoDe(it) {
      const sig = sigParedes() + (esc?.upm || 0), e = areaCache.get(it);
      if (e && (e.sig === sig || acao)) return e.r;   // durante um arrasto, usa o último cálculo
      const i = it.amb ? ambs.findIndex(a => a.id === it.amb) : pilha.filter(o => o.t === 'area').indexOf(it), cor = PALETA[(i < 0 ? 0 : i) % PALETA.length]; let r = preencher(it.x, it.y, cor);
      for (let k = 0; r.erro === 'parede' && k < 8; k++) { const a = k * Math.PI / 4 + 0.4, x = Math.round(it.x + 13 * Math.cos(a)), y = Math.round(it.y + 13 * Math.sin(a)), q = preencher(x, y, cor); if (q.ok) { r = q; it.x = x; it.y = y; } }   // uma linha passou bem em cima do ponto pintado
      areaCache.set(it, { sig, r }); return r;
    }
    const naRegiao = (it, x, y) => { const r = regiaoDe(it); if (!r?.ok) return false; const ix = Math.floor(x / r.cell), iy = Math.floor(y / r.cell); return !!r.reg[iy * r.w + ix]; };
    // soma as áreas pintadas de cada ambiente e grava em med.ar (a aba Ambientes e o laudo usam esse valor)
    function sincAreas() {
      const soma = new Map();
      pilha.forEach(o => { if (o.t === 'area' && o.amb) { const r = regiaoDe(o); if (r?.ok) soma.set(o.amb, (soma.get(o.amb) || 0) + r.area); } });
      ambs.forEach(a => {
        if (soma.has(a.id)) a.med = { ...a.med, ar: String(Math.round(soma.get(a.id) * 100) / 100).replace('.', ',') };
        else if (a.med?.ar) { const mm = { ...a.med }; delete mm.ar; a.med = mm; }
      });
    }
    async function escolherAmb(area) {
      if (!ambs.length) { const t = await pedirTexto('Nome da área', '', 'ex.: Sala', 'text', { nota: `Área calculada: ${fmt(area)} m².` }); return t ? { nome: t } : null; }
      const op = await pedirOpcao('Qual é este ambiente?', `Área calculada: ${fmt(area)} m². Escolha o ambiente para preencher a aba Ambientes (se o ambiente tiver mais de um trecho, pinte cada um e as áreas se somam).`,
        [...ambs.map((a, i) => [String(i), a.nome + (a.sigla && a.sigla !== a.nome ? ` (${a.sigla})` : ''), a.med?.ar ? `já tem ${a.med.ar} m² pelo croqui` : '']), ...(avulso ? [] : [['novo', 'Ambiente que ainda não está na lista', 'entra no laudo com o mesmo nome']]), ['txt', 'Só um nome no desenho (não é ambiente vistoriado)', '']]);
      if (op === null) return null;
      if (op === 'novo') { const t = await pedirTexto('Nome do ambiente', '', 'ex.: Varanda gourmet'); if (!t) return null; const id = `cq${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`; ambs.push({ id, nome: t, sigla: t.toUpperCase().slice(0, 8).trim(), med: {}, novo: true }); return { amb: id }; }
      if (op === 'txt') { const t = await pedirTexto('Nome da área', '', 'ex.: Varanda'); return t ? { nome: t } : null; }
      return { amb: ambs[+op].id };
    }
    async function tocarArea(x, y) {
      if (!esc) { alert('Defina a escala primeiro: desenhe uma ↔ Cota sobre uma medida conhecida.'); return; }
      const ex = pilha.find(o => o.t === 'area' && naRegiao(o, x, y));
      if (ex) {
        const op = await pedirOpcao('Área já pintada', `${fmt(regiaoDe(ex).area)} m²`, [['troca', 'Trocar o ambiente', ''], ['div', 'Dividir em mais de um ambiente', 'quando não há parede entre eles (ex.: sala e cozinha)'], ['del', 'Remover esta área', '']]);
        if (op === 'div') usar('div');
        else if (op === 'del') { pilha.splice(pilha.indexOf(ex), 1); grava(); desenhar(); }
        else if (op === 'troca') { const r = await escolherAmb(regiaoDe(ex).area); if (r) { delete ex.amb; delete ex.nome; Object.assign(ex, r); areaCache.delete(ex); grava(); desenhar(); } }
        return;
      }
      const r = preencher(x, y, PALETA[0]);
      if (r.erro === 'parede') { alert('Toque dentro do cômodo, longe das linhas das paredes.'); return; }
      if (r.erro === 'aberto') { alert('Este cômodo não está fechado: há um vão nas paredes (ou um trecho foi apagado). Feche o vão com uma parede e toque de novo.'); return; }
      const esco = await escolherAmb(r.area); if (!esco) return;
      pilha.push({ t: 'area', x: Math.round(x), y: Math.round(y), ...esco }); grava(); desenhar();
    }

    // linha de divisão recém-desenhada: encosta as pontas nas paredes e oferece o nome da parte que ficou sem pintura
    async function dividiu(n) {
      const u = dirDe(n.a), outras = pilha.filter(o => o.t === 'div' && o !== n);
      [0, 2].forEach(i => {
        const x = n.a[i], y = n.a[i + 1], w = paredeNaPonta(x, y, u, 70); let t = w ? w.t : null;
        outras.forEach(o => { const v = dirDe(o.a), den = u[0] * v[1] - u[1] * v[0]; if (Math.abs(den) < 0.3) return; const rx = o.a[0] - x, ry = o.a[1] - y, k = (rx * v[1] - ry * v[0]) / den, q = (rx * u[1] - ry * u[0]) / den; if (q > -8 && q < comprimento(o) + 8 && Math.abs(k) < 70 && (t === null || Math.abs(k) < Math.abs(t))) t = k; });
        if (t !== null) { n.a[i] = R1(x + u[0] * t); n.a[i + 1] = R1(y + u[1] * t); }
      });
      grava(); desenhar(); if (!esc) return;
      const mx = (n.a[0] + n.a[2]) / 2, my = (n.a[1] + n.a[3]) / 2, ps = [[mx - u[1] * 14, my + u[0] * 14], [mx + u[1] * 14, my - u[0] * 14]], dono = ps.map(p => pilha.find(o => o.t === 'area' && naRegiao(o, ...p)));
      if (dono[0] && dono[0] === dono[1]) { alert('A linha ainda não separa os ambientes: leve as duas pontas até uma parede ou até outra linha de divisão.'); return; }
      const k = dono[0] && !dono[1] ? 1 : dono[1] && !dono[0] ? 0 : -1;
      if (k < 0) { if (!dono[0]) dica('Divisão feita. Agora escolha ▦ Área e toque em cada parte para pintar e dar o nome.', true); return; }
      const r = preencher(...ps[k], PALETA[0]); if (!r.ok) return;
      const nova = { t: 'area', x: Math.round(ps[k][0]), y: Math.round(ps[k][1]), nome: 'Nova parte' }; pilha.push(nova); desenhar();   // mostra qual parte está sendo nomeada
      const e = await escolherAmb(r.area), i = pilha.indexOf(nova); if (i < 0) return;
      if (e) { delete nova.nome; Object.assign(nova, e); areaCache.delete(nova); } else pilha.splice(i, 1);
      grava(); desenhar();
    }

    // ---- painel de seleção ----
    const nomeItem = it => (it.t === 'el' ? LIB[it.k].n : it.t === 'porta' ? `${NOME_PORTA[it.k] || 'Porta'} (${folhas(it)} folha${folhas(it) > 1 ? 's' : ''})` : { area: 'Área', div: 'Linha de divisão', linha: 'Parede', ret: 'Cômodo', livre: 'Traço livre', texto: `Texto "${it.s}"`, cota: it.b ? 'Cota da parede' : 'Cota' }[it.t]);
    const comprimento = it => Math.hypot(it.a[2] - it.a[0], it.a[3] - it.a[1]);
    const dimInput = (id, rot, val, un = 'm') => `<label class="fld dim"><span>${rot}</span><input id="${id}" data-un="${un}" inputmode="decimal" value="${val}" placeholder="${un}"></label>`;
    // valor da trena (m) para um campo em m ou cm, como se tivesse sido digitado
    const porNoCampo = (i, v) => { i.value = i.dataset.un === 'cm' ? fmtCm(v) : fmt(v); i.dispatchEvent(new Event('change')); };
    let alvoDim = null;   // campo que recebe a próxima medida da trena (ex.: depois da largura, a profundidade)
    const camposDim = () => [...m.querySelectorAll('#dsel input[data-un]')];
    // barra do painel recolhido: o que está selecionado, o aviso de medidas para conferir ou a dica da ferramenta
    const dica = (t, toda = false) => { $('#ddica').textContent = t; cad?.dizer(t); dicaAgora = [t, toda]; barra(); };
    function barra(n = esc ? pilha.filter(diverge).length : 0) {
      const it = unico(), sel = ids.length > 0, aviso = !sel && n > 0 && !dicaAgora[1];
      rec.dizer(ids.length > 1 ? `${ids.length} itens selecionados` : it ? nomeItem(it) : aviso ? `⚠ ${n > 1 ? `${n} medidas` : '1 medida'} para conferir` : avulso ? 'Elementos e opções' : 'Elementos, ambientes e opções',
        { sel, dica: ids.length > 1 ? 'Arraste um deles para mover o grupo' : it ? 'Toque aqui para ver as medidas e as opções' : aviso ? 'Toque aqui para ver quais são' : dicaAgora[0], toda: dicaAgora[1] });
    }
    // lista das medidas que não fecham com o desenho
    function conferir() {
      const rs = esc ? pilha.filter(diverge) : [], box = $('#dconf'); barra(rs.length); if (!rs.length) { box.innerHTML = ''; return; }
      box.innerHTML = `<div class="aviso">⚠ <b>${rs.length > 1 ? `${rs.length} medidas para conferir no local` : '1 medida para conferir no local'}</b><br>Não ${rs.length > 1 ? 'fecham' : 'fecha'} com o desenho. Toque para ver o motivo provável.<div class="sel-bar">${rs.map(o => `<button data-dv="${pilha.indexOf(o)}">${fmt(o.vm)} m</button>`).join('')}</div></div>`;
      box.querySelectorAll('[data-dv]').forEach(b => b.onclick = () => { usar('sel'); selecionar([+b.dataset.dv]); });
    }
    // botão flutuante sobre o desenho: abre a medida da cota ou da parede selecionada
    function barraSel() {
      const pq = ids.length ? null : paredes().length ? proximo : fundoImg ? null : { rot: '▭ Cômodo por medidas' };   // croqui vazio: o jeito mais rápido de começar; depois de um cômodo medido: o próximo
      if (pq) { $('#dbar').hidden = false; $('#dbar').innerHTML = `<button id="dbprox">${escHtml(pq.rot)}</button>`; $('#dbprox').onclick = () => porMedidas(pq.id); return; }
      const b = $('#dbar'), it = unico(), par = it && (it.t === 'cota' || (it.t === 'linha' && esc)), cs = it && !par ? camposDim() : []; b.hidden = !par && !cs.length; if (b.hidden) return;
      if (!par) {   // porta, janela, móvel, cômodo: um botão para cada medida
        const rot = i => i.closest('label').querySelector('span').textContent.replace(/\s*\([^)]*\)\s*$/, ''), prox = cs.find(i => i.id === alvoDim) || cs[0];
        b.innerHTML = cs.map(i => `<button data-dm="${i.id}">✎ ${rot(i)}: ${i.value} ${i.dataset.un}</button>`).join('') + (trena?.conectada?.() ? `<span>ou meça com a trena${cs.length > 1 ? `: ${rot(prox).toLowerCase()}` : ''}</span>` : '');
        b.querySelectorAll('[data-dm]').forEach(x => x.onclick = async () => {
          const i = $(`#${x.dataset.dm}`), un = i.dataset.un, r = await pedirTexto(`${rot(i)} (em ${un === 'cm' ? 'centímetros' : 'metros'})`, i.value, un === 'cm' ? 'ex.: 80' : 'ex.: 0,80', 'decimal', { un, reg: f => { recebe = f || recebeGeral; }, barra: trena?.barra });
          const v = r === null ? null : num(r), j = $(`#${x.dataset.dm}`); if (v > 0 && j) { j.value = r; j.dispatchEvent(new Event('change')); }
        });
        return;
      }
      const L = it.t === 'cota' && it.b ? medCota(it) : it.t === 'linha' ? medLin(it) : comprimento(it), v = medida1(it) && it.vm ? `${fmt(it.vm)} m` : !it.b && it.v ? `${fmt(it.v)} m` : medida(L);
      b.innerHTML = `<button id="dbmed">✎ ${v || 'Informar a medida'}</button>${trena?.conectada?.() ? '<span>ou meça com a trena</span>' : ''}`; $('#dbmed').onclick = () => editarMedida(it);
    }
    function painelSel() {
      const box = $('#dsel'); conferir();
      if (!ids.length) { box.innerHTML = ''; barraSel(); return; }
      if (ids.length > 1) {
        box.innerHTML = `<div class="an-rot">${ids.length} itens selecionados</div>
          <div class="sel-bar"><button data-s="dup">⧉ Duplicar</button><button data-s="tgir">⟳ Girar 90°</button><button data-s="tesp">⇋ Espelhar</button><button data-s="del" class="perigo">✕ Excluir</button><button data-s="nada">Limpar seleção</button></div>
          <p class="mini">Arraste um dos itens para mover o grupo todo.</p>`;
        box.querySelectorAll('[data-s]').forEach(b => b.onclick = () => acaoPainel(b.dataset.s)); barraSel();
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
          : it.k === 'pia' && it.fm ? `<div class="dim-grid">${dimInput('dw', 'Fundo (cm)', cmW, 'cm')}${dimInput('dd', it.fm === 'U' ? 'Braço maior (cm)' : 'Braço (cm)', cmD, 'cm')}${it.fm === 'U' ? dimInput('dd2', 'Outro braço (cm)', Math.round(Math.min(it.d2 || it.d, it.d) * 100), 'cm') : ''}${dimInput('db', 'Bancada (cm)', Math.round((it.b || 0.55) * 100), 'cm')}</div><p class="mini">Medidas por fora, junto às paredes. "Espelhar" troca o lado do braço.</p>`
          : `<div class="dim-grid">${dimInput('dw', 'Largura (cm)', cmW, 'cm')}${dimInput('dd', 'Profundidade (cm)', cmD, 'cm')}</div>${['pia', 'lavatorio', 'tanque'].includes(it.k) ? '<p class="mini">A cuba mantém o tamanho e fica no centro; só a bancada cresce.</p>' : ''}`;
      }
      else if (it.t === 'linha' || it.t === 'porta') dims = esc ? `<div class="dim-grid">${dimInput('dl', it.t === 'porta' ? 'Largura do vão (m)' : 'Comprimento (m)', fmt(it.t === 'linha' ? (it.fx && it.vm) || medO(it) : comprimento(it) / esc.upm))}${it.t === 'linha' ? dimInput('de', 'Espessura desta parede (cm)', fmtCm(espDe(it)), 'cm') : ''}</div>${it.t === 'linha' ? '<p class="mini">Comprimento de face a face. Ao mudar a medida, a parede é corrigida e as paredes ligadas nela acompanham.</p>' : ''}${diverge(it) ? avisoDiverge(it) : ''}` : '<p class="mini">Para digitar medidas, defina a escala com uma ↔ Cota.</p>';
      else if (it.t === 'cota' && it.b) dims = esc ? `<div class="dim-grid">${dimInput('dl', 'Medida real da parede (m)', fmt(it.fx && it.vm ? it.vm : medO(it)))}</div>${diverge(it) ? avisoDiverge(it) : it.fx && it.vm && Math.abs(medO(it) - it.vm) > 0.006 ? `<p class="mini">No desenho: ${fmt(medO(it))} m. A diferença é pequena e está dentro da tolerância de medição.</p>` : ''}<p class="mini">Toque de novo na cota para digitar ou medir com a trena. Se a medida for outra, você escolhe entre mover a parede inteira ou puxar só o ponto. As bolinhas das pontas mudam o início e o fim. Arraste a cota para afastá-la ou aproximá-la da parede.</p>${trechos().some(t => t.e > 0) ? `<div class="an-rot">Medida entre</div><div class="sel-bar">${[['ii', 'Faces de dentro'], ['xx', 'Faces de fora'], ['ix', 'Dentro → fora'], ['xi', 'Fora → dentro'], ['ee', 'Eixos']].map(([k, t]) => `<button data-s="fc-${k}" class="${(it.fc || 'ii') === k ? 'on' : ''}">${t}</button>`).join('')}</div>` : ''}` : '';
      else if (it.t === 'cota') dims = `<div class="dim-grid">${dimInput('dl', esc ? 'Medida real informada (m)' : 'Medida real (m) — define a escala', esc ? fmt(it.v || comprimento(it) / esc.upm) : '')}</div>${esc ? '<p class="mini">Ao digitar outra medida, o app pergunta se deve corrigir a parede, só anotar ou ajustar a escala.</p>' : ''}`;
      else if (it.t === 'ret') dims = esc ? `<div class="dim-grid">${dimInput('dw', 'Largura interna (m)', fmt(it.a[2] / esc.upm - espDe(it)))}${dimInput('dd', 'Comprimento interno (m)', fmt(it.a[3] / esc.upm - espDe(it)))}</div>` : '<p class="mini">Para digitar medidas, defina a escala com uma ↔ Cota.</p>';
      box.innerHTML = `<div class="an-rot">Selecionado: ${escHtml(nomeItem(it))}${graus != null ? `<span>${graus}°</span>` : ''}</div>
        ${dims}${dims.includes('data-un') && trena?.barra ? trena.barra() : ''}
        <div class="sel-bar">
          ${it.t === 'porta' ? ['giro', 'correr', 'camarao'].map(k => `<button data-s="k-${k}" class="${it.k === k ? 'on' : ''}">${NOME_PORTA[k].replace('Porta de ', '').replace('Porta ', '')}</button>`).join('') + (it.k === 'camarao' ? [2, 4, 6] : [1, 2]).map(n => `<button data-s="f-${n}" class="${folhas(it) === n ? 'on' : ''}">${n} folha${n > 1 ? 's' : ''}</button>`).join('') : ''}
          ${it.t === 'linha' ? '<button data-s="tgir">⟳ Girar 90°</button><button data-s="troca">⇄ Trocar ponta</button>' : ''}
          ${it.t === 'cota' && it.b ? `<button data-s="oc">${it.oc ? '◉ Mostrar no croqui' : '◌ Ocultar do croqui'}</button>` : ''}
          ${it.t === 'cota' && esc && !it.b ? `<button data-s="cesc">↔ Ajustar a escala por esta cota</button>${sobra ? '<button data-s="cpar">▁ Corrigir a parede sob a cota</button>' : ''}` : ''}
          ${el || it.t === 'texto' ? `<button data-s="esq">⟲ 90°</button><button data-s="dir">⟳ 90°</button>` : ''}${it.t === 'porta' ? '<button data-s="esq">⟲ 90°</button><button data-s="dir">⟳ 90°</button>' : ''}
          ${el ? '<button data-s="esp">⇋ Espelhar</button>' : ''}
          ${it.t === 'texto' ? '<button data-s="txt">✎ Renomear</button><button data-s="tf-m">A− Letra menor</button><button data-s="tf-p">A＋ Letra maior</button>' : ''}
          ${/^shaft/.test(it.k) ? '<button data-s="rot">✎ Identificação</button>' : ''}
          ${it.t === 'area' && ambs.length ? `<button data-s="amb">⇄ Trocar o ambiente</button>${it.amb ? '<button data-s="ren">✎ Corrigir o nome</button>' : ''}` : ''}${it.t === 'area' && !it.amb ? '<button data-s="ren">✎ Corrigir o nome</button>' : ''}
          <button data-s="dup">⧉ Duplicar</button><button data-s="del" class="perigo">✕ Excluir</button>
        </div>
        ${it.t === 'porta' ? `<div class="an-rot">Lado da abertura</div><div class="ab-gr">${abertas(it).map(([p, on], i) => `<button data-s="ab-${p}" class="${on ? 'on' : ''}" aria-label="Posição ${i + 1} da abertura" aria-pressed="${on}"><canvas width="108" height="88" data-ab="${p}"></canvas></button>`).join('')}</div>` : ''}
        ${/^shaft/.test(it.k) ? `<div class="an-rot">Formato do shaft</div><div class="sel-bar">${[['quad', '◻ Quadrado'], ['ret', '▭ Retangular'], ['tri', '◺ Triangular']].map(([k, t]) => `<button data-s="fm-${k}" class="${fmShaft(it) === k ? 'on' : ''}">${t}</button>`).join('')}</div>` : ''}
        ${el && ehEscada(it.k) ? painelEscada(it) : ''}
        ${it.k === 'pia' ? `<div class="an-rot">Formato da pia</div><div class="sel-bar">${[['', '▬ Reta'], ['L', 'Em L'], ['U', 'Em U']].map(([k, t]) => `<button data-s="pf-${k}" class="${(it.fm || '') === k ? 'on' : ''}">${t}</button>`).join('')}</div>
        <div class="an-rot">Cuba</div><div class="sel-bar">${it.fm ? [['f', 'No fundo'], ['e', it.fm === 'U' ? 'Braço maior' : 'No braço'], ...(it.fm === 'U' ? [['d', 'Outro braço']] : [])].map(([k, t]) => `<button data-s="pl-${k}" class="${(it.cl || 'f') === k ? 'on' : ''}">${t}</button>`).join('') : ''}</div><div class="sel-bar duas"><button data-s="pq--">◀ Mover</button><button data-s="pq-+">Mover ▶</button>${[1, 2].map(n => `<button data-s="pn-${n}" class="${(it.nc || 1) === n ? 'on' : ''}">${n} cuba${n > 1 ? 's' : ''}</button>`).join('')}</div>` : ''}
        ${/^mesa/.test(it.k) ? `<div class="an-rot">Cadeiras</div><div class="sel-bar cad-bar">${Array.from({ length: MAX_CAD + 1 }, (_, n) => `<button data-s="q-${n}" class="${(it.q || 0) === n ? 'on' : ''}">${n || 'sem'}</button>`).join('')}</div>` : ''}
        ${el ? `<label class="chk"><input type="checkbox" id="denc" ${it.enc ? 'checked' : ''}> Encaixe na face da parede ${it.enc ? (it.ok ? '<b class="ok">✓ encaixado</b>' : '<small>(aproxime de uma parede)</small>') : ''}</label>` : ''}`;
      box.querySelectorAll('[data-s]').forEach(b => b.onclick = () => acaoPainel(b.dataset.s));
      const enc = $('#denc'); if (enc) enc.onchange = () => { it.enc = enc.checked; encaixar(it, true); grava(); painelSel(); desenhar(); };
      const mudou = (id, fn) => { const i = $(id); if (i) i.onchange = () => { const v = num(i.value); if (v && v > 0) { fn(v); grava(); painelSel(); desenhar(); } else painelSel(); }; };
      const lim = v => Math.min(Math.max(v / 100, 0.05), 20);
      // medidas que mexem nas paredes podem abrir perguntas: só grava depois da resposta
      const medir = fn => { const i = $('#dl'); if (i) i.onchange = async () => { const v = num(i.value); if (v && v > 0) { await fn(v); ids = [pilha.indexOf(it)].filter(k => k >= 0); grava(); } painelSel(); desenhar(); }; };
      box.querySelectorAll('[data-ab]').forEach(x => desenharAbertura(x, it, +x.dataset.ab));
      if (el && ehEscada(it.k)) {
        mudou('#dn', v => { it.q = Math.max(3, Math.min(60, Math.round(v))); }); mudou('#dlg', v => { it.lg = Math.max(0.5, Math.min(3, v / 100)); }); mudou('#dalt', v => { it.alt = Math.max(0.3, Math.min(12, v > 20 ? v / 100 : v)); });
        box.querySelectorAll('[data-eo]').forEach(c => { c.onchange = () => { const [k, liga, desl2] = { num: ['num', undefined, false], tc: ['tc', undefined, false], ac: ['ac', 'sup', undefined], det: ['det', true, undefined] }[c.dataset.eo]; if ((c.checked ? liga : desl2) === undefined) delete it[k]; else it[k] = c.checked ? liga : desl2; grava(); painelSel(); desenhar(); }; });
      }
      if (el) {
        if (ed === 'prop') mudou('#dw', v => { const l = LIB[it.k], w = lim(v), f = w / (it.w ?? l.w); tamanhoEl(it, w, (it.d ?? l.d) * f); });
        else {
          const quad = /^shaft/.test(it.k) && fmShaft(it) === 'quad' && it.fm === 'quad';
          const l = LIB[it.k];
          mudou('#dw', v => { const w = lim(v); tamanhoEl(it, w, quad ? w : it.d ?? l.d); });
          mudou('#dd', v => { const d = lim(v); tamanhoEl(it, quad ? d : it.w ?? l.w, d); if (it.d2 > d) it.d2 = d; });
          mudou('#db', v => { it.b = Math.min(lim(v), 1.5); }); mudou('#dd2', v => { it.d2 = Math.min(lim(v), it.d ?? l.d); });
        }
      } else if (it.t === 'cota') {
        medir(v => aplicarMedida(it, v));
      } else if (it.t === 'linha') {
        medir(v => medirParede(it, v));
        const de = $('#de'); if (de) de.onchange = async () => { const v = num(de.value); if (v !== null && v >= 0 && v <= 100) { await comEspessura(() => { if (Math.abs(v / 100 - opc.esp) < 0.0005) delete it.e; else it.e = v / 100; }); ids = [pilha.indexOf(it)].filter(k => k >= 0); } painelSel(); desenhar(); };
      } else if (it.t === 'porta') {
        mudou('#dl', v => { if (v >= 20) v /= 100;   // digitou em centímetros
          const L = comprimento(it) || 1, ux = L > 1 ? (it.a[2] - it.a[0]) / L : 1, uy = L > 1 ? (it.a[3] - it.a[1]) / L : 0; it.a[2] = Math.round((it.a[0] + ux * v * esc.upm) * 10) / 10; it.a[3] = Math.round((it.a[1] + uy * v * esc.upm) * 10) / 10; });
      } else if (it.t === 'ret') {
        mudou('#dw', v => { it.a[2] = R1((v + espDe(it)) * esc.upm); it.vw = v; });
        mudou('#dd', v => { it.a[3] = R1((v + espDe(it)) * esc.upm); it.vd = v; });
      }
      if (trena?.conectada?.() && !['cota', 'linha'].includes(it.t)) (camposDim().find(i => i.id === alvoDim) || camposDim()[0])?.classList.add('alvo');
      barraSel();
    }
    function painelEscada(it) {
      const l = LIB[it.k], w = it.w ?? l.w, d = it.d ?? l.d, mar = it.k === 'escMar', N = numeros(it, w, d), av = mar || it.k === 'escCaracol' ? [] : conferirEscada(N.e, N.p), op = (k, on, t) => `<label class="chk"><input type="checkbox" data-eo="${k}" ${on ? 'checked' : ''}> ${t}</label>`;
      return `<div class="an-rot">Escada</div><div class="dim-grid"><label class="fld dim"><span>Altura, de piso a piso (m)</span><input id="dalt" inputmode="decimal" value="${fmt(it.alt || 2.8)}"></label><label class="fld dim"><span>${mar ? 'Número de barras' : 'Espelhos (subidas)'}</span><input id="dn" inputmode="numeric" value="${degraus(it)}"></label>${temLance(it.k) ? dimInput('dlg', 'Largura do lance (cm)', Math.round(larguraLance(it) * 100), 'cm') : ''}</div>
        ${mar ? '' : `<p class="mini">Cada degrau: espelho de <b>${fmtCm(N.e)} cm</b> e piso de <b>${fmtCm(N.p)} cm</b>.${av.length ? ` <span class="ruim">Fora do usual: ${escHtml(av.join('; '))}.</span>` : ''}</p>`}
        <div class="sel-bar duas"><button data-s="det" class="forte">Detalhe: planta e corte</button>${mar ? '' : '<button data-s="sug">Ajustar os degraus</button>'}</div>
        ${mar ? '' : `${op('num', it.num !== false, 'Numerar os degraus')}${op('tc', it.tc !== false, 'Tracejar o trecho acima do corte')}${op('ac', it.ac === 'sup', 'Este é o andar de cima (a seta diz "DESCE")')}`}${avulso ? '' : op('det', !!it.det, 'Incluir a planta e o corte no laudo')}
        <p class="mini">A bolinha marca o primeiro degrau. Use Espelhar e 90° para acertar o lado.</p>`;
    }
    // as posições possíveis da abertura, vistas no desenho: dobradiça em uma ponta ou na outra, abrindo para um lado ou para o outro
    const ladoPorta = it => { const [x1, y1, x2, y2] = it.a, h = x1 < x2 || (x1 === x2 && y1 < y2); return [h, (h ? 1 : -1) * (it.m ? 1 : -1)]; }, GIROS = [[true, 1], [false, 1], [false, -1], [true, -1]];
    const abertas = it => { const [h, p] = ladoPorta(it), i = GIROS.findIndex(([a, b]) => a === h && b === p); return it.k === 'giro' && folhas(it) === 2 ? [[i === 0 || i === 3 ? 0 : 1, GIROS[i][1] === 1], [i === 0 || i === 3 ? 3 : 2, GIROS[i][1] === -1]].map(([g2, on]) => [g2, on]) : [0, 1, 2, 3].map(g2 => [g2, g2 === i]); };
    const porAbertura = (it, i) => { const [nh, np] = GIROS[i], [h] = ladoPorta(it); if (nh !== h) it.a = [it.a[2], it.a[3], it.a[0], it.a[1]]; it.m = np * (nh ? 1 : -1) > 0; };
    function desenharAbertura(cvs, it, i) {
      const c = cvs.getContext('2d'), L = comprimento(it) || 1, [h] = ladoPorta(it), s = h ? 1 : -1, ux = (it.a[2] - it.a[0]) / L * s, uy = (it.a[3] - it.a[1]) / L * s, np = GIROS[i][1], R = it.k === 'giro' ? (folhas(it) === 2 ? 56 : 46) : 64, ab = it.k === 'giro' ? (folhas(it) === 2 ? 14 : 22) : 0;
      const mx = 54 + uy * np * ab, my = 44 - ux * np * ab, t = { t: 'porta', k: it.k, f: it.f, a: [mx - ux * R / 2, my - uy * R / 2, mx + ux * R / 2, my + uy * R / 2] }; porAbertura(t, i);
      c.strokeStyle = '#3A2E29'; c.lineWidth = 7; c.lineCap = 'butt'; c.beginPath(); [[-1], [1]].forEach(([q]) => { c.moveTo(mx + ux * q * R / 2, my + uy * q * R / 2); c.lineTo(mx + ux * q * (R / 2 + 18), my + uy * q * (R / 2 + 18)); }); c.stroke();
      const e0 = esc; esc = null; try { desenharItem(c, t, 1); } finally { esc = e0; }
    }
    // gira 90° ou espelha qualquer conjunto de itens em volta do centro dele
    function transformar(tipo) {
      const its = ids.map(i => pilha[i]), cx = its.map(bbox), x0 = snap((Math.min(...cx.map(b => b[0])) + Math.max(...cx.map(b => b[2]))) / 2), y0 = snap((Math.min(...cx.map(b => b[1])) + Math.max(...cx.map(b => b[3]))) / 2), gira = tipo === 'girar';
      const pt = (x, y) => (gira ? [x0 - (y - y0), y0 + (x - x0)] : [2 * x0 - x, y]).map(R1), pares = a => { const r = []; for (let i = 0; i < a.length; i += 2) r.push(...pt(a[i], a[i + 1])); return r; };
      its.forEach(o => {
        if (o.t === 'ret') { const [x, y, w, h] = o.a, [ax, ay, bx, by] = pares([x, y, x + w, y + h]); o.a = [Math.min(ax, bx), Math.min(ay, by), Math.abs(bx - ax), Math.abs(by - ay)]; if (gira) [o.vw, o.vd] = [o.vd, o.vw]; ['vw', 'vd'].forEach(k => o[k] === undefined && delete o[k]); }
        else if (o.t === 'livre') o.p = pares(o.p);
        else if (o.a) { o.a = pares(o.a); if (o.b) { o.b = pares(o.b); if (o.u) o.u = gira ? [-o.u[1], o.u[0]] : [-o.u[0], o.u[1]]; if (!gira && o.off) o.off = -o.off; } if (o.t === 'porta' && !gira) o.m = !o.m; }
        else { [o.x, o.y] = pt(o.x, o.y); areaCache.delete(o); if (o.t === 'el') { if (gira) o.r = (o.r || 0) + Math.PI / 2; else { o.r = -(o.r || 0); o.m = !o.m; } } }
      });
      its.filter(o => o.t === 'el').forEach(o => { o.ok = false; marcaLado(o, 0, 0); encaixar(o); });
    }
    // ---- cota de parede a parede e ajuste da parede inteira ----
    // direção principal da planta (quase sempre 0°: horizontal e vertical)
    function eixosPlanta() {
      const h = {}; let b = null;
      const as = paredes().map(([a, c, d, e]) => { const L = Math.hypot(d - a, e - c), g0 = Math.atan2(e - c, d - a) * 180 / Math.PI; return [((g0 + 45) % 90 + 90) % 90 - 45, L]; });
      as.forEach(([g0, L]) => { const k = Math.round(g0); h[k] = (h[k] || 0) + L; if (b === null || h[k] > h[b]) b = k; });
      let s = 0, p = 0; as.forEach(([g0, L]) => { if (Math.abs(g0 - b) < 1.5) { s += g0 * L; p += L; } }); let r = p ? s / p : 0; if (Math.abs(r) < 0.6) r = 0;
      const c = Math.cos(r * Math.PI / 180), q = Math.sin(r * Math.PI / 180); return [[c, q], [-q, c]];
    }
    // eixo da planta mais próximo da direção (dx, dy), no mesmo sentido dela; null se estiver muito inclinada
    function eixoPara(dx, dy) {
      const L = Math.hypot(dx, dy) || 1; let b = null, bc = Math.cos(20 * Math.PI / 180);
      eixosPlanta().forEach(u => { const c = (dx * u[0] + dy * u[1]) / L; if (Math.abs(c) > bc) { bc = Math.abs(c); b = c < 0 ? [-u[0], -u[1]] : u; } }); return b;
    }
    // parede atravessada na ponta da cota: devolve o ponto exato sobre ela
    function paredeNaPonta(x, y, u, tol = 34) {
      let b = null;
      paredes().forEach(([x1, y1, x2, y2]) => {
        const L = Math.hypot(x2 - x1, y2 - y1); if (L < 12) return; const dx = (x2 - x1) / L, dy = (y2 - y1) / L; if (Math.abs(dx * u[0] + dy * u[1]) > 0.42) return;
        const den = u[0] * dy - u[1] * dx, rx = x1 - x, ry = y1 - y, t = (rx * dy - ry * dx) / den, w = (rx * u[1] - ry * u[0]) / den;
        if (w < -8 || w > L + 8 || Math.abs(t) > tol || (b && Math.abs(t) >= Math.abs(b.t))) return; b = { t, x: x + u[0] * t, y: y + u[1] * t };
      });
      return b;
    }
    function deParedeAParede(q) {
      const u = eixoPara(q[2] - q[0], q[3] - q[1]); if (!u) return null;
      const mx = -u[1], my = u[0], md = ((q[0] + q[2]) * mx + (q[1] + q[3]) * my) / 2, pr = (x, y) => { const d = md - (x * mx + y * my); return [x + mx * d, y + my * d]; };
      const A = paredeNaPonta(...pr(q[0], q[1]), u), B = paredeNaPonta(...pr(q[2], q[3]), u); if (!A || !B) return null;
      const L = (B.x - A.x) * u[0] + (B.y - A.y) * u[1]; return L > 15 ? { pp: true, pts: [A.x, A.y, B.x, B.y], u, L } : null;
    }
    // dá para mover a parede inteira? devolve a direção e os dois níveis que a medida separa
    function faixaDe(al, v) {
      const [a, b, c, d] = al.pts, u = eixoPara(...(al.u || [c - a, d - b])); if (!u) return null;
      const s0 = a * u[0] + b * u[1], s1 = c * u[0] + d * u[1], h = al.u ? 0 : Math.abs(-(c - a) * u[1] + (d - b) * u[0]), alvo = (v + (al.dm || 0)) * esc.upm;
      if (Math.abs(s1 - s0) < 12 || alvo <= h * 1.02) return null; return { u, s0, s1, v: Math.sqrt(alvo * alvo - h * h) };
    }
    function caberNoPapel(mg = 10) {   // a planta cresceu para fora do papel: amplia
      for (let q = 0; q < 12 && Math.max(LW, LH) + GRADE * 20 <= 6400; q++) {
        const ls = paredes(); if (!ls.length) return; const xs = ls.flatMap(a => [a[0], a[2]]), ys = ls.flatMap(a => [a[1], a[3]]);
        const l = Math.min(...xs) < mg ? 'e' : Math.min(...ys) < mg ? 't' : Math.max(...xs) > LW - mg ? 'd' : Math.max(...ys) > LH - mg ? 'b' : ''; if (!l) break; ampliar(l, true);
      }
    }
    // tirar uma parede não muda o que já foi cotado: a cota que terminava na face dela continua terminando no mesmo ponto
    function semMudarCotas(f) {
      const antes = pilha.filter(o => o.t === 'cota' && o.b).map(o => [o, eixoCota(o), descontos(o.b, eixoCota(o), o.fc)]); f(); const ts = trechos(), k = upm();
      antes.forEach(([o, u, d]) => { if (!pilha.includes(o)) return; const n = descontos(o.b, u, o.fc, ts); [0, 1].forEach(j => { const x = (d[j] - n[j]) * k * (j ? -1 : 1); if (Math.abs(x) > 0.4) { o.b[j * 2] = R1(o.b[j * 2] + u[0] * x); o.b[j * 2 + 1] = R1(o.b[j * 2 + 1] + u[1] * x); } }); recalcCota(o, ts); });
    }

    // ---- cômodo por medidas (comodo.js): a pessoa mede a largura e o comprimento e o app desenha as paredes ----
    let proximo = null, ultCom = null;   // ultCom = meio do último cômodo desenhado assim: o próximo encosta nele
    const nomeDe = o => (o.t === 'texto' ? o.s : ambs.find(a => a.id === o.amb)?.nome || o.nome || '');
    function ctxComodo(real) {
      const ls = paredes(), portas = pilha.filter(o => o.t === 'porta' && !ls.some(a => dSegPt((o.a[0] + o.a[2]) / 2, (o.a[1] + o.a[3]) / 2, ...a) < 8)), nomes = pilha.filter(o => o.t === 'area').concat(pilha.filter(o => o.t === 'texto')), oc = ocupado(), v = tela.getBoundingClientRect();
      return { k: upm(), esp: opc.esp, vazio: fundoImg ? ponto({ clientX: v.left + v.width / 3, clientY: v.top + v.height / 3 }).map(snap) : oc ? [snap(oc[2] + 80), snap(Math.max(100, oc[1]))] : [200, 200],
        ps: [...(real ? pilha.filter(o => o.t === 'linha').map(o => ({ a: o.a, e: espDe(o), o })) : pecasDeParedes(true).map(p => ({ ...p, o: true }))), ...portas.map(o => ({ a: o.a, e: opc.esp }))],
        salas: salas().map(P => { const o = nomes.find(q => dentroDe(P, q.x, q.y)); return { P, nome: o ? nomeDe(o) : '', id: o?.amb || null }; }) };
    }
    async function porMedidas(id = null) {
      if (!esc && (paredes().length || fundoImg)) { alert('Este desenho ainda não tem escala. Meça antes uma parede com a ↔ Cota; depois, os cômodos por medidas saem no tamanho certo.'); usar('cota'); return; }
      const ctx = ctxComodo(), it = unico(), meio = it?.t === 'area' ? [it.x, it.y] : ultCom ? [ultCom[0] + desl[0], ultCom[1] + desl[1]] : null, ar = pilha.filter(o => o.t === 'area'), feitos = new Set(ar.map(o => o.amb).filter(Boolean));
      const ref = it?.t === 'linha' ? { a: it.a } : (meio && ctx.salas.find(s => dentroDe(s.P, ...meio))) || (ar.length ? ctx.salas.find(s => dentroDe(s.P, ar[ar.length - 1].x, ar[ar.length - 1].y)) : null) || null;
      const r = await pedirComodo({ ambs, feitos, ctx, ref, id, trena, receber: f => { recebe = f || recebeGeral; } }); if (!r || fechado) return;
      if (!esc) { esc = { upm: UPM_PADRAO }; encaixarTudo(); } selar(); normalizar();
      const am = ambs.find(a => a.id === r.amb), mesmo = !!(r.aberto && am && r.lugar.viz?.id === am.id), e = encaixe(ctxComodo(true), r.lugar, r.aberto, mesmo), { u, n } = r.lugar;
      semMudarCotas(() => {
        e.tira.forEach(({ p, a, b }) => {   // aberto para o vizinho: sai o trecho de parede em comum
          const o = p.o, v = dirDe(o.a), s = ([x, y]) => (x - o.a[0]) * v[0] + (y - o.a[1]) * v[1], q = [s(a), s(b)].sort((x, y) => x - y), L = comprimento(o), P = x => [R1(o.a[0] + v[0] * x), R1(o.a[1] + v[1] * x)];
          pilha.splice(pilha.indexOf(o), 1, ...[[0, q[0]], [q[1], L]].filter(([x, y]) => y - x > 1).map(([x, y]) => ({ t: 'linha', a: [...P(x), ...P(y)], ...(o.e != null ? { e: o.e } : {}) })));
        });
        e.estica.forEach(({ p, j, x }) => { p.o.a[j * 2] = R1(x[0]); p.o.a[j * 2 + 1] = R1(x[1]); });
        e.novas.forEach(a => pilha.push({ t: 'linha', a: a.map(R1) })); normalizar();
      });
      if (r.aberto && !mesmo && e.div) pilha.push({ t: 'div', a: e.div.map(R1) });
      if (!mesmo && (am || r.nome)) pilha.push({ t: 'area', x: Math.round(e.centro[0]), y: Math.round(e.centro[1]), ...(am ? { amb: am.id } : { nome: r.nome }) });
      // as duas medidas ficam como cotas tiradas no local, na parede em que fecham melhor (no empate, em cima e à esquerda)
      const cota = (ops, eixo, v, fc) => {
        const d = Math.abs(eixo[0]) > Math.abs(eixo[1]) ? eixo[0] : eixo[1], w = d < 0 ? eixo.map(x => -x) : eixo;
        const cs = ops.map(([p, q]) => { const b = (d < 0 ? [...q, ...p] : [...p, ...q]).map(R1), s = (e.centro[0] - b[0]) * -w[1] + (e.centro[1] - b[1]) * w[0] < 0 ? -1 : 1, f = d < 0 ? [...fc].reverse().join('') : fc, c = { t: 'cota', a: [0, 0, 0, 0], b, off: 34 * s, man: 1, fx: 1, vm: v, ...(f !== 'ii' ? { fc: f } : {}) }; if (Math.abs((b[2] - b[0]) * w[1] - (b[3] - b[1]) * w[0]) > 0.5) c.u = w; recalcCota(c); return c; });
        const c = cs.sort((p, q) => Math.round((Math.abs(medO(p) - v) - Math.abs(medO(q) - v)) * 100) || (p.b[0] + p.b[1]) - (q.b[0] + q.b[1]))[0], ja = pilha.findIndex(o => o.t === 'cota' && o.b && mesmoPar(o.b, c.b) && (o.off > 0) === (c.off > 0)); if (ja >= 0) pilha.splice(ja, 1, c); else pilha.push(c);
      };
      const [A, B, C, D] = e.cantos, lim = e.limite; cota(lim ? [[D, C]] : [[A, B], [D, C]], u, r.lugar.w, 'ii'); cota(lim ? [[lim[0], D], [lim[1], C]] : [[A, D], [B, C]], n, r.lugar.d, lim ? 'ei' : 'ii');
      if (am) {   // o quadro de ambientes recebe as mesmas medidas; o segundo trecho de um ambiente em L entra como parte
        const p = { l: fmt(r.l), c: fmt(r.c) }; if (!feitos.has(am.id)) am.med = { ...am.med, ...p }; else if (am.med?.l && am.med?.c) am.med = { ...am.med, extra: [...(am.med.extra || []), p] }; if (r.pd) am.med = { ...am.med, pd: fmt(r.pd) };
      }
      if (am) feitos.add(am.id); const pr = ambs.find(a => !feitos.has(a.id)); usar('sel'); proximo = ambs.length && !pr ? null : { id: pr?.id, rot: pr ? `▭ Próximo: ${pr.nome}` : '▭ Outro cômodo' };
      ultCom = [e.centro[0] - desl[0], e.centro[1] - desl[1]]; caberNoPapel(80); grava(); if (!$('#aba-amb').hidden) abaAmb(); if (vista === 'desenho' || celular()) verDesenho(); else ajustarVista();
      const pint = pilha.filter(o => o.t === 'area').at(-1), m2 = !mesmo && pint && (am ? pint.amb === am.id : pint.nome === r.nome) ? regiaoDe(pint)?.area : 0;
      const quem = am?.nome || r.nome || 'Cômodo', lc = r.l * r.c, torto = m2 && !r.aberto && outraArea(m2, lc);   // o cômodo não ficou um retângulo com essas medidas
      dica(torto ? `${quem}: no desenho a área deu ${fmt(m2)} m², e ${fmt(r.l)} × ${fmt(r.c)} m dá ${fmt(lc)} m². A parede de um vizinho está fora da linha ou uma medida não fecha: confira no local.` : `${quem}: ${fmt(r.l)} × ${fmt(r.c)} m, ${fmt(m2 || lc)} m². ${proximo ? 'Siga para o próximo ou use as outras ferramentas.' : 'Todos os ambientes já estão no croqui.'}`, true);
    }
    // calcula (sem mexer no desenho) como a parede inteira andaria e quais medidas já tiradas deixariam de fechar
    function planoInteira(c, al, v, so = null) {
      const fx = faixaDe(al, v); if (!fx) return null;
      const { u } = fx, P = (x, y) => x * u[0] + y * u[1], conf = [];
      pilha.forEach(o => {
        const q = o === c || !o.fx || (so && !so.includes(o)) ? null : o.t === 'cota' ? o.b : o.t === 'linha' ? o.a : null; if (!q || (o.u && Math.abs(o.u[0] * u[0] + o.u[1] * u[1]) < 0.9)) return;   // medida em outra direção não limita esta
        const s0 = P(q[0], q[1]), s1 = P(q[2], q[3]); if (Math.abs(s1 - s0) > 3) conf.push({ s0, s1, o, v: Math.max(1, Math.abs(s1 - s0) + (vmDe(o) - medO(o)) * esc.upm), tol: tolM(vmDe(o)) * esc.upm, opc: !so && diverge(o) });
      });
      const r = esticar(paredes().flatMap(a => [P(a[0], a[1]), P(a[2], a[3])]), { ...fx, tol: so ? 0 : tolM(v) * esc.upm }, conf);
      const antes = Math.abs(fx.s1 - fx.s0); return { u, P, r, fora: r.conflitos.map(k => conf[k].o), parado: Math.abs(Math.abs(r.f(fx.s1) - r.f(fx.s0)) - antes) < 0.3 && Math.abs(fx.v - antes) >= 0.3 };
    }
    // move a parede inteira na direção da medida. c = cota ou parede medida. Devolve 'ok' ou false.
    // As medidas que não couberem continuam guardadas e ficam marcadas para conferir.
    // so = lista das medidas a respeitar (usada ao mudar a espessura); devolve false se não fechar.
    async function corrigirInteira(c, al, v, so = null) {
      const pl = planoInteira(c, al, v, so); if (!pl || (so && pl.fora.length)) return false;
      const { u, P, r } = pl;
      normalizar();
      const pt = (x, y) => { const s = P(x, y), d = r.f(s) - s; return [x + u[0] * d, y + u[1] * d]; }, par = a => [...pt(a[0], a[1]), ...pt(a[2], a[3])].map(R1);
      const soltas = pilha.filter(o => o.t === 'linha').flatMap(o => [[o.a[0], o.a[1]], [o.a[2], o.a[3]]]), naPonta = (x, y) => soltas.some(q => Math.hypot(q[0] - x, q[1] - y) < 8), pts = par(al.pts);
      pilha.forEach(o => {
        if (o.t === 'linha' || o.t === 'div') o.a = par(o.a);
        else if (o.t === 'porta') {   // a porta mantém a largura; só estica se for o próprio vão entre duas paredes
          if (naPonta(o.a[0], o.a[1]) && naPonta(o.a[2], o.a[3])) o.a = par(o.a);
          else { const mx = (o.a[0] + o.a[2]) / 2, my = (o.a[1] + o.a[3]) / 2, [nx, ny] = pt(mx, my); o.a = o.a.map((z, i) => R1(z + (i % 2 ? ny - my : nx - mx))); }
        } else if (o.t === 'el' || o.t === 'texto' || o.t === 'area') [o.x, o.y] = pt(o.x, o.y);
        else if (o.t === 'livre') { for (let i = 0; i < o.p.length; i += 2) { const [a, b] = pt(o.p[i], o.p[i + 1]); o.p[i] = R1(a); o.p[i + 1] = R1(b); } }
        else if (o.t === 'cota' && o !== c) { if (o.b) { o.b = par(o.b); recalcCota(o); } else o.a = par(o.a); }
      });
      if (c.t === 'cota') ligarCota(c, pts, al.u ? u : undefined, al.pp, al.fc); else c.fx = 1;
      if (so) return 'ok';
      caberNoPapel(); pilha.forEach(x => { if (x.t === 'el') encaixar(x); });
      return 'ok';
    }
    // cotas de parede a parede acompanham a parede em que encostam quando ela é arrastada
    const presas = () => pilha.filter(c => c.t === 'cota' && c.pp && c.b).flatMap(c => [0, 1].flatMap(j => {
      let b = null, bd = 5; pilha.forEach(o => { if (o.t !== 'linha') return; const d = dSegPt(c.b[j * 2], c.b[j * 2 + 1], ...o.a); if (d < bd) { bd = d; b = o; } }); if (!b) return [];
      const [x1, y1, x2, y2] = b.a, L2 = (x2 - x1) ** 2 + (y2 - y1) ** 2 || 1; return [[c, j, b, ((c.b[j * 2] - x1) * (x2 - x1) + (c.b[j * 2 + 1] - y1) * (y2 - y1)) / L2]];
    }));
    const segurar = pr => (pr || []).forEach(([c, j, o, t]) => { c.b[j * 2] = o.a[0] + (o.a[2] - o.a[0]) * t; c.b[j * 2 + 1] = o.a[1] + (o.a[3] - o.a[1]) * t; recalcCota(c); });   // a medida tirada continua valendo; se a parede saiu do lugar, a cota avisa
    // arrastar a ponta de uma cota: gruda no canto ou na parede mais próxima
    function moverPonta(c, j, x, y) {
      const u = eixoCota(c), n = [-u[1], u[0]], P = (a, b) => a * u[0] + b * u[1], N = (a, b) => a * n[0] + b * n[1], s = P(x, y), la = N(c.a[0], c.a[1]), k = 1 - j;
      const outro = P(c.b[k * 2], c.b[k * 2 + 1]); if ((j ? s - outro : outro - s) < 12) return;
      const na = [u[0] * s + n[0] * la, u[1] * s + n[1] * la], pw = paredeNaPonta(na[0], na[1], u, 22); let q = null;
      if (c.pp && pw) q = [pw.x, pw.y];
      else { let bd = 20; const base = N(c.b[k * 2], c.b[k * 2 + 1]); paredes().forEach(a => [0, 2].forEach(i => { const d = Math.abs(P(a[i], a[i + 1]) - s) + Math.abs(N(a[i], a[i + 1]) - base) / 60; if (d < bd) { bd = d; q = [a[i], a[i + 1]]; } })); if (!q && pw) q = [pw.x, pw.y]; }
      if (!q) { const bn = c.pp ? la : N(c.b[j * 2], c.b[j * 2 + 1]); q = [u[0] * s + n[0] * bn, u[1] * s + n[1] * bn]; }
      c.u = u; c.b[j * 2] = R1(q[0]); c.b[j * 2 + 1] = R1(q[1]); c.off = la - N(c.b[0], c.b[1]); c.man = 1; esquecer(c);
      if (c.fc !== 'xx' && c.fc !== 'ee') c.fc = fcPadrao(c.b, u, ladoSala(c.b, u, c.off), c.pp); recalcCota(c);
    }
    function deslizar(c, x, y) {   // cota de parede a parede levada para o lado
      const u = eixoCota(c), n = [-u[1], u[0]], la = x * n[0] + y * n[1];
      [0, 1].forEach(j => { const d = la - (c.b[j * 2] * n[0] + c.b[j * 2 + 1] * n[1]); c.b[j * 2] += n[0] * d; c.b[j * 2 + 1] += n[1] * d; });
      const r = deParedeAParede(c.b); if (r) { const L0 = medCota(c); c.b = r.pts.map(R1); if (Math.abs(medCota(c) - L0) > 1) esquecer(c); } c.off = 0; recalcCota(c);
    }
    async function editarMedida(it) {   // toque na cota (ou na parede): digitar ou medir com a trena
      const L = it.t === 'cota' ? (it.b ? medCota(it) : comprimento(it)) : medLin(it), at = (medida1(it) && it.vm) || it.v || (esc ? L / esc.upm : null);
      const r = await pedirTexto('Medida real (em metros)', at ? fmt(at) : '', 'ex.: 3,85', 'decimal', { lado: it.t === 'cota' ? ladoMedida(it) : null, nota: esc ? (at ? `No desenho: ${fmt(L / esc.upm)} m.` : '') : 'Esta primeira medida define a escala do croqui.', reg: f => { recebe = f || recebeGeral; }, barra: trena?.barra });
      const v = r === null ? null : num(r); if (v && v > 0) await informar(it, v);
    }
    // na janela da medida: por dentro (entre as faces dos ambientes) ou por fora (inclui as paredes)
    const ladoMedida = c => (opc.esp > 0 ? { v: c.fc === 'xx' ? 'ex' : 'in', f: k => { if (k === 'ex') c.fc = 'xx'; else if (c.fc === 'xx') delete c.fc; } } : null);
    async function informar(it, v) {
      if (it.t === 'cota') await aplicarMedida(it, v); else await medirParede(it, v);
      ids = [pilha.indexOf(it)].filter(k => k >= 0); grava(); painelSel(); desenhar();
    }
    // comprimento digitado (ou da trena) numa parede selecionada
    async function medirParede(it, v) {
      if (!esc) { alert('Defina a escala primeiro: desenhe uma ↔ Cota sobre uma medida conhecida.'); return; }
      selar(); const fc = fcLinha(it); normalizar();
      if (!pilha.includes(it)) {   // outras paredes encostam no meio desta: a medida do total fica numa cota
        const u = dirDe(it.a), c = { t: 'cota', a: [0, 0, 0, 0], b: it.a.slice(), off: 34 * (ladoSala(it.a, u, 30) || 1), man: 1, ...(fc !== 'ii' ? { fc } : {}) };
        recalcCota(c); pilha.push(c); if (!await aplicarMedida(c, v)) { const i = pilha.indexOf(c); if (i >= 0) pilha.splice(i, 1); } return;
      }
      const al = { pts: it.a.slice(), E: comprimento(it), L: medLin(it) }; al.dm = (al.E - al.L) / esc.upm;
      await decidir(it, al, v, al, (k = v) => { it.fx = 1; it.vm = k; });
    }
    const quais = os => [...new Set(os.map(o => `${fmt(vmDe(o))} m`))].join(', ');
    // Compara com o desenho e com as outras medidas e pergunta o que fazer. As medidas já tiradas têm prioridade: primeiro vêm as opções que mantêm todas.
    // Devolve true (resolvido) ou false (desistiu).
    async function decidir(c, alvo, v, puxa, liga) {
      const L = alvo ? alvo.L : comprimento(c), cur = L / esc.upm;
      if (Math.abs(v - cur) / cur <= 0.004) { liga(); return true; }
      const outras = pilha.filter(o => o !== c && medida1(o)), A = alvo && planoInteira(c, alvo, v), B = puxa && planoParede(c, puxa, v), okA = A && !A.fora.length, okB = B && !B.fora.length;
      if (okA && A.parado) { liga(); dica(`Medida de ${fmt(v)} m guardada. No desenho são ${fmt(cur)} m: a diferença é pequena e o desenho continua com as medidas já tiradas.`, true); return true; }
      const mantem = outras.length ? ' Mantém todas as medidas já tiradas.' : '', perde = p => `Deixam de fechar e ficam marcadas para conferir: ${quais(p.fora)}.`;
      const oA = A && ['inteira', 'Mover a parede inteira', `Os cantos continuam no esquadro.${okA ? mantem : ` ${perde(A)}`}`], oB = B && ['parede', 'Puxar só este ponto', `Move só o canto medido: use quando o ambiente é fora de esquadro.${okB ? mantem : ` ${perde(B)}`}`];
      const guarda = alvo ? ['anotar', 'Guardar a medida e conferir depois', 'O desenho e as outras medidas não mudam. A cota fica marcada com ⚠.'] : ['anotar', 'Só anotar a medida', 'A cota mostra o valor informado e o desenho não muda.'];
      const falha = !!(alvo && (A || B) && !okA), novo = ['novo', 'Medir de novo', 'Volta para informar a medida.'];
      const ops = !falha ? [oA, okB && oB, guarda, !okB && oB, !outras.length && ['escala', 'Ajustar a escala de todo o croqui', 'Todas as medidas mudam na mesma proporção.']] : [guarda, novo, okB && oB, oA, !okB && oB];
      const op = await pedirOpcao(falha ? 'As medidas não fecham: confira no local' : 'A medida é diferente da desenhada',
        `<p>Desenhado: ${fmt(cur)} m · Informado: <b>${fmt(v)} m</b>.${alvo ? '' : ' Não há parede nas pontas nem ao lado desta cota para corrigir: desenhe a cota de uma parede até a outra.'}</p>${falha ? diagnostico(c, alvo, v, (A || B).fora) : ''}`, ops.filter(Boolean));
      if (!op) return await perguntar('Descartar esta medida?', `A medida de ${fmt(v)} m ainda não foi guardada no croqui.`, [['fica', 'Voltar', 'prim'], ['sai', 'Descartar', 'perigo']]) === 'sai' ? false : decidir(c, alvo, v, puxa, liga);
      if (op === 'novo') {
        const r = await pedirTexto('Medida real (em metros)', fmt(v), 'ex.: 3,85', 'decimal', { reg: f => { recebe = f || recebeGeral; }, barra: trena?.barra }), n = r === null ? null : num(r);
        return decidir(c, alvo, n > 0 ? n : v, puxa, k => liga(k ?? (n > 0 ? n : v)));
      }
      if (op === 'escala') { esc = { ...esc, upm: alvo ? alvo.E / (v + alvo.dm) : L / v }; liga(); encaixarTudo(); return true; }
      let r = 'anotar'; if (op === 'inteira') r = await corrigirInteira(c, alvo, v); else if (op === 'parede') r = await corrigirParede(c, puxa, v);
      if (r === 'ok') { c.fx = 1; c.vm = v; } else if (alvo) liga(); else { ['b', 'u', 'off', 'fx', 'vm', 'pp', 'fc'].forEach(k => delete c[k]); c.v = v; }
      return true;
    }
    // Por que a medida não fecha? Procura a soma de trechos ou a parede oposta e aponta o que conferir no local.
    function diagnostico(c, al, v, fora = []) {
      const u = al.u || dirDe(al.pts), P = (x, y) => x * u[0] + y * u[1], tol = Math.max(6, 0.06 * upm()), cm = d => `${fmtCm(Math.abs(d))} cm`;
      const faixa = (p, val, dm, o) => { const [a, b] = [P(p[0], p[1]), P(p[2], p[3])].sort((x, y) => x - y); return { a, b, v: val, dm, o }; };
      const eu = faixa(al.pts, v, al.dm || 0, c), outros = pilha.filter(o => o !== c && medida1(o)).map(o => { const p = o.t === 'cota' ? o.b : o.a, w = o.t === 'cota' ? eixoCota(o) : dirDe(o.a); if (Math.abs(w[0] * u[0] + w[1] * u[1]) < 0.97) return null; const f = faixa(p, vmDe(o), 0, o); f.dm = (f.b - f.a) / upm() - medO(o); return f; }).filter(Boolean);
      const igual = (x, y) => Math.abs(x - y) < tol, todos = [eu, ...outros];
      const cadeia = (T, pos, usados) => { if (igual(pos, T.b)) return usados.length > 1 && (T === eu || usados.includes(eu)) ? usados : null; for (const p of todos) if (p !== T && igual(p.a, pos) && p.b > pos + tol && p.b < T.b + tol && !(igual(p.a, T.a) && igual(p.b, T.b))) { const r = cadeia(T, p.b, [...usados, p]); if (r) return r; } return null; };
      let d = null, txt = '', fato = 'x';
      for (const T of todos) {
        const ps = cadeia(T, T.a, []); if (!ps) continue;
        const soma = ps.reduce((s, p) => s + p.v, 0), par = ps.reduce((s, p) => s + p.dm, 0) - T.dm, q = T.v - soma - par; if (Math.abs(q) <= tolM(T.v)) continue;
        d = q; fato = 'soma'; txt = `Soma dos trechos: ${ps.map(p => fmt(p.v)).join(' + ')} = ${fmt(soma)} m${Math.abs(par) > 0.005 ? `; ${par > 0 ? 'com' : 'descontando'} ${cm(par)} de paredes, ${fmt(soma + par)} m` : ''}. Total medido: ${fmt(T.v)} m. <b>Diferença: ${cm(q)}.</b>`; break;
      }
      if (!txt) { const o = outros.find(p => igual(p.a, eu.a) && igual(p.b, eu.b) && Math.abs(p.v + p.dm - eu.v - eu.dm) > tolM(v)); if (o) { d = eu.v + eu.dm - o.v - o.dm; fato = 'oposta'; txt = `Entre as mesmas duas paredes já foi medido ${fmt(o.v)} m${Math.abs(o.dm - eu.dm) > 0.005 ? ' (com outra referência de faces)' : ''}. <b>Diferença: ${cm(d)}.</b>`; } }
      if (!txt) txt = fora.length ? `Com esta medida, não dá para manter também: ${quais(fora)}.` : `No desenho este trecho tem ${fmt(medO(c))} m. <b>Diferença: ${cm(v - medO(c))}.</b>`;
      if (d === null && !fora.length) d = v - medO(c);
      const n = d !== null && opc.esp > 0 ? [1, 2, 3].find(k => Math.abs(Math.abs(d) - k * opc.esp) <= 0.025) : 0, dicas = [];
      if (n) dicas.push(`<b>A diferença é parecida com a espessura de ${n > 1 ? `${n} paredes` : '1 parede'}.</b> Veja se alguma parede foi contada a mais ou a menos, ou se uma medida foi por dentro e outra por fora.`);
      else if (opc.esp > 0) dicas.push(`Paredes: todas têm ${fmtCm(opc.esp)} cm? As medidas foram de face a face, sem incluir a parede?`);
      dicas.push(fato === 'oposta' ? 'Geometria: se as duas medidas estão certas, o ambiente é fora de esquadro. Use "Puxar só este ponto".' : 'Geometria: há recuo, pilar, shaft ou canto fora de esquadro que ainda não está no desenho?');
      dicas.push('Trena: estava encostada na parede, nivelada e apontada para a parede certa?');
      return `<p>${txt}</p><p><b>Confira no local:</b></p><ul class="confere">${dicas.map(t => `<li>${t}</li>`).join('')}</ul>`;
    }
    const alvoDe = o => (o.t === 'cota' ? paredeSobCota(o) : { pts: o.a.slice(), dm: comprimento(o) / upm() - medO(o) });
    const avisoDiverge = o => { const al = alvoDe(o); return `<div class="aviso">⚠ <b>Medido: ${fmt(o.vm)} m · no desenho: ${fmt(medO(o))} m</b>${al ? diagnostico(o, al, o.vm) : ''}<div class="sel-bar"><button data-s="dv-ajusta">Ajustar o desenho</button><button data-s="dv-solta">Usar o valor do desenho</button></div></div>`; };
    // paredes ligadas pela ponta (mesmo ponto) acompanham quando a ponta de uma delas é arrastada
    function acoplados(px, py, exceto) {
      const r = [];
      pilha.forEach(o => { if (o === exceto || o.t !== 'linha') return; [0, 1].forEach(i => { if (Math.hypot(o.a[i * 2] - px, o.a[i * 2 + 1] - py) < 8) r.push([o, i]); }); });
      return r;
    }
    const maiorVao = () => 3.2 * upm();   // maior abertura (porta) entendida como continuação da mesma parede
    // o que a cota está medindo: de parede a parede, um vão, uma parede inteira (com divisórias e portas no meio) ou a distância entre dois cantos
    function paredeSobCota(c) {
      // E = distância entre eixos (unidades), dm = desconto das paredes (m), L = medida de face a face (unidades)
      const comFaces = al => {
        if (!al) return al; const u = al.u || dirDe(al.pts), n = [-u[1], u[0]], off = ((c.a[0] + c.a[2]) / 2 - (al.pts[0] + al.pts[2]) / 2) * n[0] + ((c.a[1] + c.a[3]) / 2 - (al.pts[1] + al.pts[3]) / 2) * n[1];
        const fc = c.fc || fcPadrao(al.pts, u, al.pp ? 0 : ladoSala(al.pts, u, off), al.pp), [d0, d1] = descontos(al.pts, u, fc); return { ...al, E: al.L, fc, dm: d0 + d1, L: al.L - (d0 + d1) * upm() };
      };
      const rede = montarRede(pecasDeParedes(), maiorVao()), nosDe = al => al && comFaces({ pts: [...rede.nos[al.a], ...rede.nos[al.b]], u: al.u, L: al.L });
      if (c.b && c.pp) return { ...comFaces({ pp: true, pts: c.b.slice(), u: eixoCota(c), L: eixoLen(c) }), nos: nosDe(acharAlvo(rede, c.a)) };
      if (c.b) { const a = rede.no(c.b[0], c.b[1]), b = rede.no(c.b[2], c.b[3]); return a >= 0 && b >= 0 && a !== b ? nosDe({ a, b, u: c.u, L: eixoLen(c) }) : comFaces({ pts: c.b.slice(), u: eixoCota(c), L: eixoLen(c), semNo: true }); }
      const al = nosDe(acharAlvo(rede, c.a)), pp = comFaces(deParedeAParede(c.a)); return pp ? { ...pp, nos: al } : al;
    }
    // muda a espessura (de todas as paredes ou de uma) e mantém as medidas já informadas, que são de face a face. Devolve quantas não fecharam.
    async function trocarEspessura(muda) {
      selar(); if (!esc || !pilha.some(o => o.t === 'cota' && o.b)) { muda(); encaixarTudo(); return 0; }
      normalizarParedes();
      const med = pilha.filter(o => o.fx && (o.t === 'linha' || (o.t === 'cota' && o.b))).map(o => [o, vmDe(o), diverge(o)]).filter(q => !q[2]).sort((a, b) => a[1] - b[1]);
      muda(); pilha.forEach(o => { if (o.t === 'cota' && o.b && !o.fc && !o.pp) { const u = eixoCota(o), f = fcPadrao(o.b, u, ladoSala(o.b, u, o.off)); if (f !== 'ii') o.fc = f; } });
      const feitas = []; let ruins = 0;
      for (const [o, v] of med) {
        const al = o.t === 'cota' ? paredeSobCota(o) : { pts: o.a.slice(), E: comprimento(o), L: medLin(o), dm: (comprimento(o) - medLin(o)) / esc.upm };
        if (Math.abs(al.L - v * esc.upm) < 0.6 || await corrigirInteira(o, al, v, feitas) === 'ok') feitas.push(o); else ruins++;
      }
      caberNoPapel(); encaixarTudo(); return ruins;
    }
    const encaixarTudo = () => pilha.forEach(x => { if (x.t === 'el') encaixar(x); });
    // prende a cota na parede: daqui em diante ela mostra sempre o tamanho real da parede e anda junto com ela
    function ligarCota(c, pts, u, pp, fc) {
      const nova = !c.b, mx = (c.a[0] + c.a[2]) / 2, my = (c.a[1] + c.a[3]) / 2;
      c.b = pts.map(R1); if (u) c.u = u; else delete c.u; delete c.v; c.fx = 1;
      if (pp) { c.pp = 1; c.man = 1; c.off = 0; } else if (nova || c.pp) { delete c.pp; c.man = 1; c.off = offEm(c, mx, my); }
      if (fc && fc !== 'ii') c.fc = fc; else delete c.fc;
      recalcCota(c);
    }
    // a medida real v (em metros) corrige as paredes. As ligadas são arrastadas (podem sair de esquadro); medidas já confirmadas são mantidas.
    // planoParede só calcula; quem chama já deixou as paredes normalizadas.
    function planoParede(c, alvo, v) {
      if (!alvo || !esc) return null;
      const lins = pilha.filter(o => o.t === 'linha'), rede = montarRede(lins.map(o => o.a), maiorVao());
      const p = alvo.pts, al = { a: rede.no(p[0], p[1]), b: rede.no(p[2], p[3]), u: alvo.u }; if (al.a < 0 || al.b < 0 || al.a === al.b) return null;
      const conf = [];
      pilha.forEach(o => {
        const q = o === c || !medida1(o) || diverge(o) ? null : o.t === 'cota' ? o.b : o.a; if (!q) return;
        const a = rede.no(q[0], q[1]), b = rede.no(q[2], q[3]); if (a === b && a >= 0) return;
        if (a < 0 || b < 0) {   // medida que começa ou termina no meio de uma parede
          if (o.t !== 'cota') return; const w = eixoCota(o), peso = (n, x, y) => { if (n >= 0) return [[n, 1]]; let e = null, bd = 6; rede.ar.forEach(k => { const d = dSegPt(x, y, ...rede.nos[k.i], ...rede.nos[k.j]); if (d < bd) { bd = d; e = k; } }); if (!e) return null; const A = rede.nos[e.i], B = rede.nos[e.j], t = ((x - A[0]) * (B[0] - A[0]) + (y - A[1]) * (B[1] - A[1])) / ((B[0] - A[0]) ** 2 + (B[1] - A[1]) ** 2 || 1); return [[e.i, 1 - t], [e.j, t]]; };
          const A = peso(a, q[0], q[1]), B = peso(b, q[2], q[3]); if (A && B) conf.push({ A, B, u: w, o, L: eixoLen(o) + (vmDe(o) - medO(o)) * esc.upm, tol: tolM(vmDe(o)) * esc.upm }); return;
        }
        const w = o.t === 'cota' ? o.u : undefined, dx = rede.nos[b][0] - rede.nos[a][0], dy = rede.nos[b][1] - rede.nos[a][1];
        conf.push({ a, b, u: w, o, L: (w ? dx * w[0] + dy * w[1] : Math.hypot(dx, dy)) + (vmDe(o) - medO(o)) * esc.upm, tol: tolM(vmDe(o)) * esc.upm });
      });
      const V = (v + (alvo.dm || 0)) * esc.upm, P0 = al.a, d0 = [rede.nos[al.b][0] - rede.nos[P0][0], rede.nos[al.b][1] - rede.nos[P0][1]], D = Math.abs(V - (al.u ? d0[0] * al.u[0] + d0[1] * al.u[1] : Math.hypot(...d0)));
      let r = ajustarRede(rede, al, V, conf), usa = conf;
      // para manter uma medida do meio do ambiente, os cantos andariam muito mais que a diferença: não é um ambiente real, então ela não entra na conta
      if (conf.some(c => c.A) && r.nos.some((n, k) => Math.hypot(n[0] - rede.nos[k][0], n[1] - rede.nos[k][1]) > 1.6 * D + 2)) { usa = conf.filter(c => !c.A); r = ajustarRede(rede, al, V, usa); }
      const em = (C, u) => C.reduce((s, [n, q]) => s + q * (r.nos[n][0] * u[0] + r.nos[n][1] * u[1]), 0);
      const fora = [...r.conflitos.map(k => usa[k].o), ...(usa === conf ? [] : conf.filter(c => c.A && Math.abs(em(c.B, c.u) - em(c.A, c.u) - c.L) > c.tol).map(c => c.o))];
      return { lins, rede, al, r, fora };
    }
    async function corrigirParede(c, alvo, v, volta = 0) {   // devolve 'ok' ou false (não achou a parede)
      normalizar(); const pl = planoParede(c, alvo, v); if (!pl) return false;
      const { lins, rede, al, r } = pl;
      // portas e elementos presos às paredes acompanham o trecho em que estão
      const anexos = [];
      pilha.forEach(o => {
        const pt = o.t === 'porta' ? [(o.a[0] + o.a[2]) / 2, (o.a[1] + o.a[3]) / 2] : o.t === 'el' && o.enc && o.ok ? [o.x, o.y] : null; if (!pt) return;
        let b = null, bd = o.t === 'porta' ? 16 : 1.2 * upm();
        rede.ar.forEach(e => { const A = rede.nos[e.i], B = rede.nos[e.j], d = dSegPt(pt[0], pt[1], A[0], A[1], B[0], B[1]); if (d < bd) { bd = d; b = e; } });
        if (b) anexos.push([o, pt, b]);
      });
      const novo = n => r.nos[n].map(R1), trechoEm = (x, y) => { let b = null, bd = 6; rede.ar.forEach(e => { const d = dSegPt(x, y, ...rede.nos[e.i], ...rede.nos[e.j]); if (d < bd) { bd = d; b = e; } }); return b; };
      const levar = (n, e) => {   // posição e giro de um ponto ligado ao trecho e, depois do ajuste
        const g = N => { const A = N[e.i], B = N[e.j], L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1; return { A, L, ux: (B[0] - A[0]) / L, uy: (B[1] - A[1]) / L }; };
        const o = g(rede.nos), d = g(r.nos), dx = n[0] - o.A[0], dy = n[1] - o.A[1], t = (dx * o.ux + dy * o.uy) / o.L * d.L, h = -dx * o.uy + dy * o.ux;
        return { x: d.A[0] + d.ux * t - d.uy * h, y: d.A[1] + d.uy * t + d.ux * h, giro: Math.atan2(d.uy, d.ux) - Math.atan2(o.uy, o.ux) };
      };
      anexos.forEach(([o, pt, e]) => {
        const n = levar(pt, e);
        if (o.t === 'el') { o.x = n.x; o.y = n.y; o.r = (o.r || 0) + n.giro; return; }
        const hx = (o.a[2] - o.a[0]) / 2, hy = (o.a[3] - o.a[1]) / 2, co = Math.cos(n.giro), se = Math.sin(n.giro), vx = hx * co - hy * se, vy = hx * se + hy * co;
        o.a = [n.x - vx, n.y - vy, n.x + vx, n.y + vy].map(R1);
      });
      const cotas = pilha.filter(o => o.t === 'cota' && o.b && o !== c).map(o => [o, rede.no(o.b[0], o.b[1]), rede.no(o.b[2], o.b[3])]);
      rede.ar.forEach(e => { if (!e.virt) lins[e.l].a = [...novo(e.i), ...novo(e.j)]; });
      pilha.forEach(o => { if (o.t === 'div') [0, 2].forEach(i => { const n = rede.no(o.a[i], o.a[i + 1]), e = n < 0 && trechoEm(o.a[i], o.a[i + 1]), z = e ? levar([o.a[i], o.a[i + 1]], e) : null; [o.a[i], o.a[i + 1]] = n >= 0 ? novo(n) : z ? [R1(z.x), R1(z.y)] : [o.a[i], o.a[i + 1]]; }); });
      cotas.forEach(([o, a, b]) => { [a, b].forEach((n, j) => { let q = n >= 0 ? novo(n) : null; if (!q) { const e = trechoEm(o.b[j * 2], o.b[j * 2 + 1]); if (e) { const z = levar([o.b[j * 2], o.b[j * 2 + 1]], e); q = [R1(z.x), R1(z.y)]; } } if (q) [o.b[j * 2], o.b[j * 2 + 1]] = q; }); recalcCota(o); });
      if (c?.t === 'cota') {
        ligarCota(c, [...novo(al.a), ...novo(al.b)], al.u, false, alvo.fc);
        // a parede ligada entortou e o desconto da espessura mudou: acerta de novo
        if (volta < 4 && Math.abs(medCota(c) / esc.upm - v) > 0.004) return corrigirParede(c, { ...alvo, pts: c.b.slice(), dm: (eixoLen(c) - medCota(c)) / esc.upm }, v, volta + 1);
      }
      caberNoPapel();
      pilha.forEach(x => { if (x.t === 'el') encaixar(x); });
      return 'ok';
    }
    // medida real informada numa cota: confirma a parede ou pergunta o que deve ser ajustado. Devolve false se a pessoa cancelar.
    async function aplicarMedida(c, v) {
      if (esc) { selar(); normalizar(); }
      const alvo = paredeSobCota(c), liga = (k = v) => { if (alvo) { ligarCota(c, alvo.pts, alvo.u, alvo.pp, alvo.fc); c.vm = k; } else delete c.v; };
      if (!esc) {
        const usa = alvo && Math.abs(alvo.E - comprimento(c)) <= comprimento(c) * 0.12;
        esc = { upm: usa ? alvo.E / (v + alvo.dm) : comprimento(c) / v }; if (usa) liga(); else delete c.v;
        pilha.forEach(it => { if (it.t === 'el') encaixar(it); }); return true;
      }
      return decidir(c, alvo, v, alvo && (alvo.pp ? alvo.nos : alvo.semNo ? null : alvo), liga);
    }
    async function acaoPainel(s) {
      if (s === 'nada') return selecionar([]);
      if (s === 'det') {
        const it = unico(), l = LIB[it.k]; janelaDetalhe(null, it, { larg: it.w ?? l.w, comp: it.d ?? l.d }, b => entregar(new File([b], 'escada - planta e corte.png', { type: 'image/png' })), ({ w, d, ...x }) => { Object.assign(it, x); if (x.det === false) delete it.det; if (w) tamanhoEl(it, w, d); grava(); painelSel(); desenhar(); }, { laudo: !avulso }); return;
      }
      if (s === 'tgir' || s === 'tesp') { transformar(s === 'tgir' ? 'girar' : 'espelhar'); grava(); painelSel(); desenhar(); return; }
      if (s === 'del') { semMudarCotas(() => ids.slice().sort((a, b) => b - a).forEach(i => pilha.splice(i, 1))); ids = []; }
      else if (s === 'dup') {
        const novos = [];
        ids.forEach(i => {
          const d = JSON.parse(JSON.stringify(pilha[i]));
          if (d.t === 'area') return; ['fx', 'vm', 'vw', 'vd'].forEach(k => delete d[k]);   // a cópia não foi medida
          if (d.t === 'el' || d.t === 'texto') { d.x += 40; d.y += 40; } else if (d.p) d.p = d.p.map(v => v + 40); else { d.a = d.a.map((v, j) => (d.t === 'ret' && j > 1 ? v : v + 40)); if (d.b) d.b = d.b.map(v => v + 40); }
          if (d.t === 'el') encaixar(d);
          pilha.push(d); novos.push(pilha.length - 1);
        });
        ids = novos;
      } else {
        const it = unico(); if (!it) return;
        if (s === 'esp') it.m = !it.m;
        else if (s === 'sug') { const l = LIB[it.k], r = sugerirEscada(it, it.w ?? l.w, it.d ?? l.d, it.alt || 2.8); it.q = r.q; tamanhoEl(it, r.w, r.d); dica(`Escada ajustada: ${r.q} espelhos, ${fmt(r.w)} × ${fmt(r.d)} m. Se o espaço for outro, digite as medidas.`, true); }
        else if (s.startsWith('ab-')) porAbertura(it, +s.slice(3));
        else if (s.startsWith('k-')) { it.k = s.slice(2); it.f = FOLHAS_PADRAO[it.k]; }
        else if (s.startsWith('f-')) it.f = +s.slice(2);
        else if (s.startsWith('q-')) it.q = +s.slice(2);
        else if (s.startsWith('fc-')) { if (!diverge(it)) esquecer(it); it.fc = s.slice(3); if (it.fc === 'ii') delete it.fc; }   // medida que não fechava: pode ser só a face errada, então ela continua
        else if (s === 'dv-solta') esquecer(it);
        else if (s === 'dv-ajusta') { await informar(it, it.vm); return; }
        else if (s.startsWith('tf-')) it.tf = Math.round(Math.min(3, Math.max(0.4, (it.tf || 1) * (s === 'tf-p' ? 1.15 : 1 / 1.15))) * 100) / 100;
        else if (s.startsWith('fm-')) {
          const k = s.slice(3), l = LIB[it.k], w = it.w ?? l.w, d = it.d ?? l.d; it.fm = k;
          if (k === 'quad') tamanhoEl(it, Math.max(w, d), Math.max(w, d)); else if (k === 'ret' && Math.abs(w - d) < 0.005) tamanhoEl(it, w, Math.round(w * 60) / 100);
        }
        else if (s.startsWith('pf-')) {   // pia reta, em L ou em U: as costas ficam no lugar
          const k = s.slice(3), l = LIB.pia, w = it.w ?? l.w, d = it.d ?? l.d, antes = it.fm || '', b = antes ? it.b || 0.55 : d;
          if (k !== antes) {
            const gy = it.ok && !it.gy && !it.gx && !semGiro(it) ? -1 : it.gy, era = it.ok; if (era && gy) it.gy = gy;
            const pr = !antes && era ? -1 : 0, [, d0] = dimEl(it);
            if (k) { it.fm = k; it.b = Math.min(b, 0.9); } else { delete it.fm; delete it.b; delete it.cl; } delete it.d2; delete it.cq;
            it.w = k === 'U' ? Math.max(w, 2.2) : k ? Math.max(w, 1.6) : w; it.d = k ? Math.max(antes ? d : 0, 1.5) : b;
            const lado = pr || it.gy || -1; [it.x, it.y] = noLado(it, (it.gx || 0) * (w * upm() - it.w * upm()) / 2, lado * (d0 - it.d * upm()) / 2); encaixar(it);
            if (k && it.enc && !it.gx) { const g = grudar(it, 0, 60); if (g) { it.gx = g; it.ok = true; } }   // cresceu perto de um canto: encosta nele
          }
        }
        else if (s.startsWith('pl-')) { it.cl = s.slice(3); delete it.cq; }
        else if (s.startsWith('pn-')) it.nc = +s.slice(3);
        else if (s.startsWith('pq-')) {
          const [w, d] = [it.w ?? LIB.pia.w, it.d ?? LIB.pia.d], b = it.fm ? it.b || 0.55 : 0, lg = it.cl || 'f', L = !it.fm || lg === 'f' ? w - b * (it.fm === 'U' ? 2 : it.fm ? 1 : 0) : (lg === 'd' ? it.d2 || d : d) - b, n = it.nc || 1, f = Math.max(0, (L - n * Math.min(0.5, L * 0.8 / n) - (n - 1) * 0.05) / 2 - 0.04);
          const ang = (it.r || 0) + (it.fm && lg !== 'f' ? Math.PI / 2 : 0), ex = Math.cos(ang) * (it.m && (lg === 'f' || !it.fm) ? -1 : 1), ey = Math.sin(ang), pos = Math.abs(ex) > 0.01 ? Math.sign(ex) : Math.sign(ey);   // ◀ = esquerda (ou para cima) na tela
          it.cq = Math.round(Math.max(-f, Math.min(f, (it.cq || 0) + (s === 'pq-+' ? 0.1 : -0.1) * pos)) * 1000) / 1000;
        }
        else if (s === 'rot') { const t = await pedirTexto('Identificação do shaft', it.s || ROT_SHAFT[it.k], 'ex.: AR, GÁS, ELÉT.'); if (t) it.s = t.slice(0, 10).toUpperCase(); }
        else if (s === 'oc') it.oc = !it.oc;
        else if (s === 'troca') it.a = [it.a[2], it.a[3], it.a[0], it.a[1]];
        else if (s === 'cesc') { const v = it.v || comprimento(it) / esc.upm, L = comprimento(it); if (L > 0) { esc = { ...esc, upm: L / v }; delete it.v; pilha.forEach(x => { if (x.t === 'el') encaixar(x); }); } }
        else if (s === 'cpar') { const alvo = paredeSobCota(it); if (alvo) { await aplicarMedida(it, it.v || comprimento(it) / esc.upm); ids = [pilha.indexOf(it)]; } }
        else if (s === 'amb') { const r = await escolherAmb(regiaoDe(it)?.area || 0); if (r) { delete it.amb; delete it.nome; Object.assign(it, r); areaCache.delete(it); } }
        else if (s === 'ren') {
          const a = it.amb && ambs.find(x => x.id === it.amb), t = await pedirTexto('Nome do ambiente', a ? a.nome : it.nome || '', 'ex.: Sala', 'text', a && !avulso ? { nota: 'O nome muda também na lista de ambientes e no laudo.' } : {});
          if (t && a) { const igual = !a.sigla || a.sigla === a.nome || a.sigla === a.nome.toUpperCase().slice(0, 8); a.nome = t; if (igual) a.sigla = t.toUpperCase().slice(0, 8).trim(); a.renomeado = true; } else if (t) it.nome = t;
          areaCache.delete(it);
        }
        else if (s === 'txt') { const t = await pedirTexto('Nome do ambiente', it.s); if (t) it.s = t; }
        else if (it.t === 'porta') girarPorta(it, s === 'dir' ? 1 : -1);
        else { it.r = (it.r || 0) + (s === 'dir' ? 1 : -1) * Math.PI / 2; if (it.t === 'el') { if (semGiro(it)) encaixar(it, true); else { it.enc = false; it.ok = false; marcaLado(it, 0, 0); } } }
      }
      grava(); painelSel(); desenhar();
    }
    function selecionar(lista) { if (lista.length && !$('#aba-amb').hidden) m.querySelector('[data-aba="el"]').click(); ids = [...new Set(lista)].filter(i => i >= 0 && i < pilha.length); alvoDim = null; painelSel(); desenhar(); }
    function contar() {
      conferir();
      const n = {}; pilha.forEach(it => { if (it.t === 'el') n[it.k] = (n[it.k] || 0) + 1; });
      m.querySelectorAll('[data-cnt]').forEach(s => { s.textContent = n[s.dataset.cnt] ? `×${n[s.dataset.cnt]}` : ''; });
      $('#desc').innerHTML = esc ? `Escala ajustada: o desenho já está em metros. <button class="btn link" id="desc2">Ajustar de novo</button>` : 'Escala ainda não ajustada: desenhe uma <b>↔ Cota</b> sobre uma medida conhecida e informe o valor (digitado ou da trena) para tudo sair no tamanho certo.';
      const b = $('#desc2'); if (b) b.onclick = () => { usar('cota'); rec.fechar(); };
    }
    // grade de elementos (os de planta humanizada só aparecem quando a opção está ligada ou já há algum no desenho)
    function grade() {
      const temHum = pilha.some(it => it.t === 'el' && humanizado(it.k));
      const ver = $('#dhum').checked || temHum;
      if (temHum) $('#dhum').checked = true;
      const gr = f => `<div class="el-grade">${Object.entries(LIB).filter(([, l]) => f(l)).map(([k, l]) => `<button data-el="${k}" title="Inserir ${l.n}"><canvas width="88" height="60" data-ico="${k}"></canvas>${l.s}<span class="cnt" data-cnt="${k}"></span></button>`).join('')}</div>`;
      $('#egrade').innerHTML = `${gr(l => !l.h && !l.g)}<div class="an-rot">Escadas</div>${gr(l => l.g === 'v')}<div class="an-rot">Estrutura e shafts</div>${gr(l => l.g === 'e')}${ver ? `<div class="an-rot">Móveis e eletrodomésticos</div>${gr(l => l.h)}` : ''}`;
      m.querySelectorAll('[data-ico]').forEach(cvs => {
        const c = cvs.getContext('2d'), l = LIB[cvs.dataset.ico], s = Math.min(70 / l.w, 44 / l.d, 160);
        c.translate(44, 30); c.strokeStyle = '#3A2E29'; c.fillStyle = '#3A2E29'; c.lineWidth = 2; simbolo(c, cvs.dataset.ico, l.w * s, l.d * s, s, ...(ehEscada(cvs.dataset.ico) ? [{ q: 9, tc: false, num: false, sobe: false }] : []));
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
      const el = { t: 'el', k, x, y, r: ult ? ult.r : 0, m: false, enc: l.enc, ...(/^mesa/.test(k) ? { q: ult?.q ?? 4 } : {}), ...(/^shaft/.test(k) && ult?.fm ? { fm: ult.fm, w: ult.w, d: ult.d } : {}) };
      encaixar(el, true); pilha.push(el); grava(); usar('sel'); selecionar([pilha.length - 1]); rec.fechar();
    }
    $('#dhum').onchange = grade;
    $('#cgerar').onclick = () => { gerarCotas(); rec.fechar(); if (vista === 'desenho') verDesenho(); }; $('#cremover').onclick = () => { removerCotasGeradas(); rec.fechar(); };
    // espessura das paredes e tamanho das letras
    const fmShaft = it => { const l = LIB[it.k]; return it.fm || (Math.abs((it.w ?? l.w) - (it.d ?? l.d)) < 0.005 ? 'quad' : 'ret'); };
    function painelOpc() {
      $('#cesp').value = fmtCm(opc.esp); $('#cver').checked = opc.verEsp; $('#lft').textContent = `${Math.round(opc.ft * 100)}%`; $('#lfc').textContent = `${Math.round(opc.fc * 100)}%`;
      $('#cespav').innerHTML = !opc.esp && pilha.some(o => o.t === 'linha' || o.t === 'ret') ? '<div class="aviso">Este croqui mede pelo eixo das paredes. Informe a espessura para as cotas passarem a ser de face a face.</div>' : '';
    }
    async function comEspessura(muda) {
      const ruins = await trocarEspessura(muda); grava(); painelOpc(); painelSel(); desenhar();
      if (ruins) alert(`${ruins} ${ruins > 1 ? 'medidas informadas não fecharam' : 'medida informada não fechou'} com a espessura nova. ${ruins > 1 ? 'Elas continuam guardadas e ficaram marcadas' : 'Ela continua guardada e ficou marcada'} com ⚠ para você conferir.`);
    }
    // croqui antigo: as medidas informadas passam a valer de face a face (o desenho cresce) ou o desenho fica como está (as cotas diminuem)
    async function mudarEsp(e) {
      const de = opc.esp; if (Math.abs(e - de) < 0.0005) return;
      if (!de && esc && pilha.some(o => o.fx)) {
        const op = await pedirOpcao('Medidas que você já informou', 'Elas foram medidas entre as faces das paredes?', [['sim', 'Sim, foram de face a face', 'as medidas continuam iguais e o desenho abre espaço para as paredes'], ['nao', 'Não, foram pelo eixo', 'o desenho não muda e as cotas descontam a espessura']]);
        if (!op) return painelOpc(); if (op === 'nao') pilha.forEach(esquecer);
      }
      await comEspessura(() => { opc.esp = e; });
    }
    $('#cesp').onchange = () => { const v = num($('#cesp').value); if (v === null || v < 0 || v > 100) painelOpc(); else mudarEsp(v / 100); };
    $('#cver').onchange = () => { opc.verEsp = $('#cver').checked; if (opc.verEsp && !esc) alert('A espessura aparece depois que a escala for definida: desenhe uma ↔ Cota sobre uma medida conhecida.'); encaixarTudo(); grava(); desenhar(); };
    m.querySelectorAll('[data-let]').forEach(b => b.onclick = () => { const k = b.dataset.let; opc[k] = Math.round(Math.min(2.5, Math.max(0.5, opc[k] + 0.1 * b.dataset.d)) * 10) / 10; grava(); painelOpc(); desenhar(); });
    async function avisarAntigo() {
      if (!antigo || opc.esp || !esc) return;
      const op = await pedirOpcao('Medidas de face a face', 'Agora as cotas e as áreas podem ser medidas entre as faces das paredes. Este croqui foi feito pelo eixo. Quer passar para face a face, com paredes de 15 cm? A espessura pode ser mudada depois, na aba Elementos.', [['sim', 'Passar para face a face', ''], ['nao', 'Deixar pelo eixo', '']]);
      if (op === 'sim') await mudarEsp(ESP_PADRAO); else if (op === 'nao') recusou = true;
    }
    $('#cnc').checked = opc.cotasNC; $('#cmed').checked = opc.medicao;
    $('#cnc').onchange = () => { opc.cotasNC = $('#cnc').checked; }; $('#cmed').onchange = () => { opc.medicao = $('#cmed').checked; };

    // gira o desenho inteiro 90° (com a planta de fundo). junto = textos e cotas giram com o desenho; senão ficam em pé para leitura
    // Gira a porta 90° de verdade. Perto de um canto, ela gira em volta da ponta e passa para a outra parede; no resto, gira em volta do meio do vão.
    // O lado da abertura é outra escolha: fica nos desenhos do painel.
    function girarPorta(it, passo) {
      const [x1, y1, x2, y2] = it.a, na = a => paredes().some(p => dSegPt(a[0], a[1], ...p) < 8 && dSegPt(a[2], a[3], ...p) < 8);
      const em = (cx, cy, s) => { const q = (x, y) => [R1(cx - (y - cy) * s), R1(cy + (x - cx) * s)]; return [...q(x1, y1), ...q(x2, y2)]; }, meio = [(x1 + x2) / 2, (y1 + y2) / 2];
      const op = na(it.a) ? [[x1, y1, passo], [x2, y2, passo], [x1, y1, -passo], [x2, y2, -passo]].map(o => em(...o)).find(na) : null;
      it.a = op || em(...meio, passo); if (!na(it.a) && paredes().length) dica('Agora arraste a porta até a parede: ela acompanha a direção sozinha.', true);
    }
    // porta arrastada: perto de uma parede, fica sobre ela e na direção dela; longe, anda livre
    function portaNaParede(it, o, dx, dy) {
      const mx = (o.a[0] + o.a[2]) / 2 + dx, my = (o.a[1] + o.a[3]) / 2 + dy, L = comprimento(o), ox = (o.a[2] - o.a[0]) / L, oy = (o.a[3] - o.a[1]) / L; let b = null, bd = Math.max(26, 20 / kTela);
      paredes().forEach(p => { const Lp = Math.hypot(p[2] - p[0], p[3] - p[1]); if (Lp < L) return; const d = dSegPt(mx, my, ...p) - (Math.abs(ox * (p[2] - p[0]) + oy * (p[3] - p[1])) > 0.9 * Lp ? 4 : 0); if (d < bd) { bd = d; b = [p, Lp]; } });
      if (!b) { const sx = snap(dx), sy = snap(dy); it.a = o.a.map((v, i) => v + (i % 2 ? sy : sx)); return; }
      const [p, Lp] = b; let ux = (p[2] - p[0]) / Lp, uy = (p[3] - p[1]) / Lp, t = (mx - p[0]) * ux + (my - p[1]) * uy; const g5 = upm() * 0.05; t = Math.max(L / 2, Math.min(Lp - L / 2, L / 2 + Math.round((t - L / 2) / g5) * g5));
      const cx = p[0] + ux * t, cy = p[1] + uy * t; if (ux * ox + uy * oy < -1e-6) { ux = -ux; uy = -uy; }
      it.a = [cx - ux * L / 2, cy - uy * L / 2, cx + ux * L / 2, cy + uy * L / 2].map(R1);
    }
    function girar90() {
      const H = LH, pt = (x, y) => [H - y, x], par = a => [...pt(a[0], a[1]), ...pt(a[2], a[3])], junto = $('#gjunto').checked;
      if (!fr && fundoImg) fr = [0, 0, LW, LH];
      pilha.forEach(o => {
        const a0 = o.t === 'cota' ? Math.atan2(o.a[3] - o.a[1], o.a[2] - o.a[0]) : 0;
        if (o.t === 'ret') { const [x, y, w, h] = o.a; o.a = [H - y - h, x, h, w]; }
        else if (o.t === 'livre') { for (let i = 0; i < o.p.length; i += 2) [o.p[i], o.p[i + 1]] = pt(o.p[i], o.p[i + 1]); }
        else if (o.a) { o.a = par(o.a); if (o.b) o.b = par(o.b); if (o.u) o.u = [-o.u[1], o.u[0]]; }
        else { [o.x, o.y] = pt(o.x, o.y); if (o.t === 'el') { o.r = (o.r || 0) + Math.PI / 2; if (junto) o.tr = (o.tr || 0) + Math.PI / 2; else delete o.tr; } else o.r = junto ? (o.r || 0) + Math.PI / 2 : 0; }
        if (o.t === 'cota') { const quer = leitura(a0) + (o.tv ? Math.PI : 0) + Math.PI / 2, tem = leitura(a0 + Math.PI / 2); if (junto && Math.cos(quer - tem) < 0) o.tv = 1; else delete o.tv; }
      });
      if (fr) fr = [H - fr[1] - fr[3], fr[0], fr[3], fr[2], ((fr[4] || 0) + 1) % 4];
      desl = [H - desl[1], desl[0]]; giros = (giros + 1) % 4; [LW, LH] = [LH, LW];
    }
    function girarDesenho(n) { for (let i = 0; i < n; i++) girar90(); ids = []; ultCom = null; grava(); painelSel(); ajustarVista(); }
    $('#gesq').onclick = () => girarDesenho(3); $('#gdir').onclick = () => girarDesenho(1);
    function desenharFundo(c, k, alfa) {
      if (!(fundoImg?.complete && fundoImg.naturalWidth)) return;
      const [rx, ry, rw, rh, q = 0] = fundoRect(), [bw, bh] = q % 2 ? [rh, rw] : [rw, rh], s = Math.min(bw * k / fundoImg.naturalWidth, bh * k / fundoImg.naturalHeight), w = fundoImg.naturalWidth * s, h = fundoImg.naturalHeight * s;
      c.save(); c.globalAlpha = alfa; c.translate((rx + rw / 2) * k, (ry + rh / 2) * k); c.rotate(q * Math.PI / 2); c.drawImage(fundoImg, -w / 2, -h / 2, w, h); c.restore();
    }
    // ---- aba Ambientes (com partes extras para ambientes que não são retangulares) ----
    function abaAmb() {
      const box = $('#aba-amb');
      sincAreas();
      const porMedida = a => { const l = num(a.med?.l), c = num(a.med?.c); let s = l && c ? l * c : 0; (a.med?.extra || []).forEach(p => { const pl = num(p.l), pc = num(p.c); if (pl && pc) s += pl * pc; }); return s; }, area = a => num(a.med?.ar) || porMedida(a);
      const tot = () => ambs.reduce((s, a) => s + area(a), 0);
      const mem = lerNum(areaMemorial, true);
      box.innerHTML = `<p class="mini">Medidas internas de cada ambiente (face a face das paredes). ${trena?.conectada?.() ? '<b>Trena conectada:</b> toque num campo e meça.' : 'Com a trena conectada, toque num campo e meça.'} Ambiente em L ou de outro formato: pinte-o com a ferramenta <b>▦ Área</b> no croqui (a área marcada com ▦ vem do desenho) ou use <b>+ parte</b> e some retângulos.</p>
        <table class="amb-t"><tr><th>Ambiente</th><th>L (m)</th><th>C (m)</th><th>Área</th><th>P.D.</th></tr>
        ${ambs.map((a, i) => `<tr><td class="nm" title="${escHtml(a.nome)}">${escHtml(a.sigla || a.nome)}</td>
          ${['l', 'c'].map(k => `<td><input data-am="${i}" data-k="${k}" aria-label="${k === 'l' ? 'Largura' : 'Comprimento'} em metros, ${escHtml(a.nome)}" value="${escHtml(a.med?.[k] || '')}" inputmode="decimal"></td>`).join('')}
          <td data-ar="${i}"></td><td><input data-am="${i}" data-k="pd" aria-label="Pé-direito em metros, ${escHtml(a.nome)}" value="${escHtml(a.med?.pd || '')}" inputmode="decimal"></td></tr>
          ${(a.med?.extra || []).map((p, j) => `<tr class="ext"><td class="nm">↳ parte ${j + 2}</td>${['l', 'c'].map(k => `<td><input data-ex="${i}.${j}" data-k="${k}" aria-label="${k === 'l' ? 'Largura' : 'Comprimento'} da parte ${j + 2}, ${escHtml(a.nome)}" value="${escHtml(p[k] || '')}" inputmode="decimal"></td>`).join('')}<td data-ap="${i}.${j}"></td><td><button class="btn link" data-rex="${i}.${j}" title="Remover parte" aria-label="Remover a parte ${j + 2} de ${escHtml(a.nome)}">✕</button></td></tr>`).join('')}
          <tr class="ext"><td colspan="5"><small class="mini" data-dif="${i}" hidden></small><button class="btn link" data-aex="${i}">+ parte (ambiente em L ou irregular)</button><button class="btn link" data-des="${i}" hidden>▭ Desenhar no croqui</button></td></tr>`).join('')}</table>
        ${trena?.barra?.() || ''}<div class="amb-tot" id="atot"></div>`;
      const atual = () => {
        ambs.forEach((a, i) => {
          box.querySelector(`[data-des="${i}"]`).hidden = !(num(a.med?.l) > 0 && num(a.med?.c) > 0) || pilha.some(o => o.t === 'area' && o.amb === a.id);
          const t = area(a); box.querySelector(`[data-ar="${i}"]`).textContent = t ? fmt(t) + (a.med?.ar ? ' ▦' : '') : '—'; box.querySelector(`[data-ar="${i}"]`).title = a.med?.ar ? 'Área calculada pelo croqui (ferramenta Área)' : '';
          const lc = porMedida(a), x = box.querySelector(`[data-dif="${i}"]`); x.hidden = !(num(a.med?.ar) && lc && outraArea(num(a.med.ar), lc)); if (!x.hidden) x.textContent = `Largura × comprimento: ${fmt(lc)} m². No croqui: ${fmt(num(a.med.ar))} m² (é a que sai no laudo).`;
          (a.med?.extra || []).forEach((p, j) => { const pl = num(p.l), pc = num(p.c); box.querySelector(`[data-ap="${i}.${j}"]`).textContent = pl && pc ? fmt(pl * pc) : '—'; });
        });
        const t = tot();
        box.querySelector('#atot').innerHTML = `Área total medida: <b>${t ? `${fmt(t)} m²` : '—'}</b>${mem && t ? `<br>Memorial: ${fmt(mem)} m² · diferença ${t >= mem ? '+' : '−'}${fmt(Math.abs(t - mem) / mem * 100, 1)}%<br><small>A área privativa do memorial inclui as paredes; por isso a soma das áreas internas costuma ser menor.</small>` : ''}`;
      };
      box.querySelectorAll('[data-am]').forEach(inp => inp.oninput = () => { const a = ambs[inp.dataset.am]; a.med = { ...a.med, [inp.dataset.k]: inp.value.trim() }; atual(); rascunhar(); });
      box.querySelectorAll('[data-ex]').forEach(inp => inp.oninput = () => { const [i, j] = inp.dataset.ex.split('.').map(Number); ambs[i].med.extra[j][inp.dataset.k] = inp.value.trim(); atual(); rascunhar(); });
      box.querySelectorAll('[data-aex]').forEach(b => b.onclick = () => { const a = ambs[b.dataset.aex]; a.med = { ...a.med, extra: [...(a.med?.extra || []), { l: '', c: '' }] }; abaAmb(); });
      box.querySelectorAll('[data-rex]').forEach(b => b.onclick = () => { const [i, j] = b.dataset.rex.split('.').map(Number); ambs[i].med.extra.splice(j, 1); abaAmb(); });
      box.querySelectorAll('[data-des]').forEach(b => b.onclick = () => { rec.fechar(); porMedidas(ambs[b.dataset.des].id); });
      atual();
    }
    // medida da trena com nenhuma janela aberta: vai para a cota (ou parede) selecionada; na aba Ambientes, para o campo tocado por último
    let campoAmb = null; m.addEventListener('focusin', e => { if (e.target.dataset?.am !== undefined || e.target.dataset?.ex !== undefined) campoAmb = e.target; });
    let ocupada = false;
    const recebeGeral = async v => {
      if (ocupada || document.querySelector('.modal')) return;
      const it = unico(), foco = document.activeElement, vibra = () => navigator.vibrate?.(60);
      if (foco?.dataset?.un && m.contains(foco)) { vibra(); porNoCampo(foco, v); return; }   // campo tocado
      if (it && (it.t === 'cota' || it.t === 'linha')) { ocupada = true; vibra(); try { await informar(it, v); } finally { ocupada = false; } return; }
      if (it) {   // porta, janela, móvel, cômodo: largura e depois a outra medida
        const cs = camposDim(), i = cs.find(x => x.id === alvoDim) || cs[0]; if (!i) return;
        vibra(); alvoDim = cs[(cs.indexOf(i) + 1) % cs.length].id; porNoCampo(i, v); return;
      }
      if ($('#aba-amb').hidden) return;
      rec.abrir();   // a medida vai para um campo do painel: ele precisa estar à vista
      const cs = [...m.querySelectorAll('[data-am],[data-ex]')], el = m.contains(campoAmb) ? campoAmb : cs.find(x => !x.value); if (!el) return;
      el.value = fmt(v); el.dispatchEvent(new Event('input')); const nx = cs[cs.indexOf(el) + 1]; if (nx) { nx.focus(); campoAmb = nx; }
    };
    recebe = recebeGeral;
    if (trena?.receberEm) trena.receberEm(v => recebe && recebe(v));
    m.querySelectorAll('[data-aba]').forEach(b => b.onclick = () => {
      m.querySelectorAll('[data-aba]').forEach(x => x.classList.toggle('on', x === b));
      $('#aba-el').hidden = b.dataset.aba !== 'el'; $('#aba-amb').hidden = b.dataset.aba !== 'amb';
      if (b.dataset.aba === 'amb') abaAmb();
    });

    // ---- toque ----
    function usar(f) {
      espera = par = null; if (f === 'med') return porMedidas(); proximo = null;
      ferr = f; if (grupoDe(f)) cad?.grupo(grupoDe(f)); m.querySelectorAll('[data-f]').forEach(x => x.classList.toggle('on', x.dataset.f === f));
      dica(DICAS[f]);
      cv.style.cursor = f === 'mao' ? 'grab' : '';
      if (f !== 'sel' && f !== 'multi') selecionar([]);
    }
    // executa um comando, venha do botão ou da linha de comando
    async function fazer(k) {
      if (k === 'paralela') return usarParalela();
      if (FERRAMENTAS.includes(k)) { usar(k); return rec.fechar(); }
      if (k === 'janela') return inserir('janela'); if (k === 'escada') return escolherEscada();
      const clicar = { limpar: '#dlimpa', desfazer: '#du', refazer: '#dr', ver: '#zfit' }[k]; if (clicar) return $(clicar).click();
      if (!ids.length) { if (k === 'excluir') return usar('apagar'); usar('sel'); cad.grupo('mod'); espera = k; m.querySelectorAll('.ferr [data-c]').forEach(x => x.classList.toggle('on', x.dataset.c === k)); return dica(CMD[k][2], true); }
      return modificar(k);
    }
    async function modificar(k) {
      espera = null; m.querySelectorAll('.ferr [data-c]').forEach(x => x.classList.remove('on')); const it = unico();
      if (k === 'mover') return dica('Arraste o que está selecionado até o lugar novo.', true);
      if (k === 'excluir') return acaoPainel('del');
      if (k === 'copiar') { await acaoPainel('dup'); return dica('Cópia pronta: arraste até o lugar dela.', true); }
      if (k === 'girar') return acaoPainel(it && ['el', 'texto', 'porta'].includes(it.t) ? 'dir' : 'tgir');
      return acaoPainel(it?.t === 'el' ? 'esp' : 'tesp');
    }
    function escolherEscada() {
      const d = document.createElement('div'); d.className = 'modal'; d.style.zIndex = 70;
      d.innerHTML = `<div class="caixa larga-esc"><h2>Que escada é?</h2><div class="esc-cat">${Object.entries(ESCADAS).map(([k, l]) => `<button type="button" data-k="${k}"><canvas width="220" height="200"></canvas>${l.n.replace(/^Escada /, '').replace(/^./, x => x.toUpperCase())}</button>`).join('')}</div><p class="mini">As medidas, os degraus e o lado da subida se ajustam depois.</p><div class="mbot"><button class="btn sec" data-x>Cancelar</button></div></div>`;
      document.body.appendChild(d); d.querySelector('[data-x]').onclick = () => d.remove();
      d.querySelectorAll('[data-k]').forEach(b => { const c = b.firstChild.getContext('2d'), l = ESCADAS[b.dataset.k], s = Math.min(190 / l.w, 172 / l.d, 160); c.translate(110, 100); c.strokeStyle = c.fillStyle = '#3A2E29'; c.lineWidth = 2.4; desenharEscada(c, b.dataset.k, l.w * s, l.d * s, s, { q: 13, num: false, sobe: false, tc: false }); b.onclick = () => { d.remove(); inserir(b.dataset.k); }; });
    }
    // paralela (offset): distância livre entre as faces, a parede e o lado
    let distPar = '';
    async function usarParalela() {
      const r = await pedirTexto('Distância livre entre as paredes (em metros)', distPar, 'ex.: 1,20', 'decimal', { nota: 'É o vão entre as faces. O app soma a espessura da parede.' }), v = r === null ? null : num(r);
      if (!(v > 0)) return; distPar = r; usar('paralela'); par = { v };
    }
    function paralela(x, y) {
      if (!par) return usarParalela();
      if (!par.it) {
        let i = -1, d = Math.max(22, 16 / kTela); pilha.forEach((o, k) => { if (o.t !== 'linha' && o.t !== 'ret') return; const q = perto(o, x, y); if (q <= d) { d = q; i = k; } }); if (i < 0) return dica('Toque em cima de uma parede.', true);
        const o = pilha[i], a = lados(o).reduce((m1, s) => (dSegPt(x, y, ...s) < dSegPt(x, y, ...m1) ? s : m1)); par.it = o; par.a = a; ids = [i]; desenhar(); return dica('Agora toque no lado em que a nova parede vai ficar.', true);
      }
      const [x1, y1, x2, y2] = par.a, L = Math.hypot(x2 - x1, y2 - y1) || 1, nx = -(y2 - y1) / L, ny = (x2 - x1) / L, s = (x - x1) * nx + (y - y1) * ny >= 0 ? 1 : -1, q = (par.v + espDe(par.it)) * upm() * s;
      pilha.push({ t: 'linha', a: [x1 + nx * q, y1 + ny * q, x2 + nx * q, y2 + ny * q].map(R1), ...(par.it.e != null ? { e: par.it.e } : {}) }); par = { v: par.v }; ids = []; grava(); desenhar(); dica('Pronto. Toque em outra parede para repetir, com a mesma distância.', true);
    }
    // aparar, estender e unir: trabalham sobre as paredes (o cômodo vira quatro paredes quando é tocado)
    let unindo = null;
    function cortar(x, y) {
      const tol = Math.max(22, 16 / kTela);
      const achar = () => { let i = -1, d = tol; pilha.forEach((o, k) => { if (o.t !== 'linha' && o.t !== 'ret') return; const q = perto(o, x, y); if (q <= d) { d = q; i = k; } }); return i; };
      let i = achar(); if (i < 0) return dica('Toque em cima de uma parede.', true);
      if (pilha[i].t === 'ret') { semMudarCotas(() => retParaLinhas(i)); i = achar(); if (i < 0) { grava(); desenhar(); return; } }
      const it = pilha[i], outros = paredes().filter(a => a !== it.a), igual = o => (it.e != null ? { e: it.e, ...o } : o);
      if (ferr === 'aparar') { const novas = aparar(it.a, outros, x, y); semMudarCotas(() => pilha.splice(i, 1, ...novas.map(a => igual({ t: 'linha', a })))); }
      else if (ferr === 'estender') { const a = estender(it.a, outros, x, y); if (!a) return dica('Não há parede à frente dessa ponta.', true); semMudarCotas(() => { it.a = a; }); }
      else {
        if (!unindo || !pilha.includes(unindo) || unindo === it) { unindo = it; ids = [i]; desenhar(); return dica('Agora toque na outra parede.'); }
        const r = unir(unindo.a, it.a); if (!r) return dica('Essas duas paredes são paralelas e estão afastadas: não dá para unir.', true);
        const um = unindo; unindo = null; semMudarCotas(() => { um.a = r[0]; if (r.length > 1) it.a = r[1]; else pilha.splice(pilha.indexOf(it), 1); });
      }
      ids = []; dica(DICAS[ferr]); grava(); desenhar();
    }
    // botão da S Pen (ou ponta de borracha, ou botão direito do mouse) = borracha.
    // Na S Pen do Samsung, ao apertar o botão a caneta em contato deixa de informar o botão principal: "buttons" passa de 1 (só toque) para 0.
    const botaoCaneta = e => !!((e.buttons & 2) || (e.buttons & 32) || e.button === 2 || e.button === 5);
    const penSemPrincipal = e => e.pointerType === 'pen' && !(e.buttons & 1) && (e.type === 'pointerdown' || e.pressure > 0);
    const borracha = e => e.pointerType !== 'touch' && (botaoCaneta(e) || penSemPrincipal(e) || (e.pointerType === 'pen' && penHover));
    // apaga em (x, y): paredes e traços livres só no trecho tocado (meio quadrado); o resto sai inteiro
    function apagarEm(x, y) {
      const i = acerta(x, y); if (i < 0) return;
      const it = pilha[i];
      acao.apagou = true; ids = [];
      if (it.t === 'ret') {
        retParaLinhas(i);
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
        const ee = it.e != null ? { e: it.e } : {};
        if (j > 0) novas.push({ t: 'linha', a: [x1, y1, ...P(j)], ...ee });
        if (j < n - 1) novas.push({ t: 'linha', a: [...P(j + 1), x2, y2], ...ee });
        semMudarCotas(() => pilha.splice(i, 1, ...novas));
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

    // traço com o botão da S Pen apertado (o navegador não entrega como toque: ver caneta.js)
    let apagouBotao = false, dono = null, donoT = ''; const mao = filtroMao();
    const noPapel = (cx, cy) => { const r = cv.getBoundingClientRect(); return cx >= r.left && cx <= r.right && cy >= r.top && cy <= r.bottom; };
    const camada = camadaCaneta({
      tela, cv,
      apagar: (cx, cy) => { mao.usou(); if (!noPapel(cx, cy)) return; if (acao) cancelarAcao(); acao = { tipo: 'borracha' }; apagarEm(...ponto({ clientX: cx, clientY: cy })); if (acao.apagou) apagouBotao = true; acao = null; },
      fim: () => { if (apagouBotao) { apagouBotao = false; grava(); painelSel(); desenhar(); } },
    });
    tela.addEventListener('pointerleave', e => { if (e.pointerType === 'pen') penHover = false; });
    const pxTela = (dx, dy) => Math.hypot(dx, dy) * kTela;
    // dois dedos: aproximar (pinça) e deslocar
    const centroToques = () => { const p = [...toques.values()]; return [(p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2, Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]) || 1]; };
    function cancelarAcao() {
      if (acao?.tipo === 'mover' && acao.moveu) acao.origs.forEach(([k, o]) => { pilha[k] = JSON.parse(JSON.stringify(o)); });
      if (acao?.tipo === 'alca' && ids.length === 1) { pilha[ids[0]] = JSON.parse(JSON.stringify(acao.orig)); (acao.acopl || []).forEach(([o, i, ox, oy]) => { o.a[i * 2] = ox; o.a[i * 2 + 1] = oy; }); (acao.cl || []).forEach(([c, , ob]) => { c.b = ob.slice(); recalcCota(c); }); }
      if (acao) segurar(acao.pr);
      acao = null; atual = null; marq = null; painelSel(); desenhar();
    }
    tela.addEventListener('pointerdown', async e => {
      mao.ver(e); if (mao.mao(e)) return;   // mão apoiada enquanto a caneta está em uso
      if (!noPapel(e.clientX, e.clientY) && ferr !== 'mao' && ferr !== 'area') return;
      if (e.pointerType === 'touch') {
        toques.set(e.pointerId, [e.clientX, e.clientY]);
        if (toques.size === 2) { cancelarAcao(); const [cx, cy, d] = centroToques(); gest = { d0: d, z0: zoom, cx, cy }; return; }
        if (gest) return;
      }
      if (e.pointerType === 'pen') penHover = penHover || botaoCaneta(e);
      if (acao) { if ((e.pointerType === 'pen' && donoT === 'touch') || (e.isPrimary && donoT === e.pointerType)) cancelarAcao(); else return; }   // a caneta tem prioridade sobre a mão apoiada
      dono = e.pointerId; donoT = e.pointerType;
      if (ferr === 'mao') { e.preventDefault(); const t = $('.an-tela'); cv.setPointerCapture(e.pointerId); acao = { tipo: 'pan', sx: e.clientX, sy: e.clientY, l: t.scrollLeft, tp: t.scrollTop }; return; }
      e.preventDefault();
      const [x, y] = ponto(e);
      if (borracha(e)) { cv.setPointerCapture(e.pointerId); atual = null; acao = { tipo: 'borracha', ult: [x, y] }; apagarEm(x, y); return; }
      const it = unico();
      // alças do item selecionado (giro, largura, profundidade, pontas, cantos)
      if (it) {
        const raio = Math.max(26, 20 / kTela);
        const h = alcaEm(it, x, y, raio);
        if (h) {
          cv.setPointerCapture(e.pointerId);
          const acopl = it.t === 'linha' && h.k === 'p' ? acoplados(it.a[h.i * 2], it.a[h.i * 2 + 1], it).map(([o, i]) => [o, i, o.a[i * 2], o.a[i * 2 + 1]]) : [];
          const cl = it.t === 'linha' && h.k === 'p' ? cotasLigadas(it.a[h.i * 2], it.a[h.i * 2 + 1]).map(([c, j]) => [c, j, c.b.slice()]) : [];
          acao = { tipo: 'alca', h, x0: x, y0: y, orig: JSON.parse(JSON.stringify(it)), moveu: true, acopl, cl, pr: it.t === 'linha' ? presas() : [] }; return;
        }
      }
      if (ferr === 'sel' || ferr === 'multi') {
        const tol = Math.max(22, 16 / kTela);
        // o item já selecionado tem prioridade (assim dá para mover um elemento novo mesmo sobreposto a outro)
        let i = ids.length === 1 && perto(pilha[ids[0]], x, y) <= tol ? ids[0] : acerta(x, y);
        if (i >= 0 && ids.length > 1 && ids.includes(acerta(x, y))) i = acerta(x, y);
        const ja = i >= 0 && ids.length === 1 && ids[0] === i;
        if (i < 0) { cv.setPointerCapture(e.pointerId); acao = { tipo: 'marq', x0: x, y0: y, base: ferr === 'multi' ? ids.slice() : [], moveu: false }; if (ferr === 'sel') selecionar([]); return; }
        if (ferr === 'sel' && !ids.includes(i) && (pilha[i].t === 'linha' || pilha[i].t === 'ret')) i = paredeEm(i, x, y);   // seleciona só o vão tocado
        if (ferr === 'multi') { selecionar(ids.includes(i) ? ids.filter(k => k !== i) : [...ids, i]); }
        else if (!ids.includes(i)) selecionar([i]);
        if (!ids.includes(i)) return;
        cv.setPointerCapture(e.pointerId);
        const junto = ids.some(k => pilha[k].t === 'linha') ? pilha.map((o, k) => k).filter(k => !ids.includes(k) && pilha[k].t === 'cota' && pilha[k].b && ids.some(q => pilha[q].t === 'linha' && mesmoPar(pilha[q].a, pilha[k].b))) : [];   // a cota acompanha a parede movida
        acao = { tipo: 'mover', x0: x, y0: y, moveu: false, toque: i, ja, pr: ids.some(k => pilha[k].t === 'linha') ? presas().filter(q => !ids.includes(pilha.indexOf(q[0]))) : [], origs: [...ids, ...junto].map(k => [k, JSON.parse(JSON.stringify(pilha[k]))]) };
        return;
      }
      // Área: só pinta quando o toque termina sem arrastar; arrastando, move a folha (e dois dedos ainda dão zoom)
      if (ferr === 'area') { const t = $('.an-tela'); cv.setPointerCapture(e.pointerId); acao = { tipo: 'area', x, y, sx: e.clientX, sy: e.clientY, l: t.scrollLeft, tp: t.scrollTop, no: noPapel(e.clientX, e.clientY) }; return; }
      if (ferr === 'aparar' || ferr === 'estender' || ferr === 'unir') { cortar(x, y); return; }
      if (ferr === 'paralela') { paralela(x, y); return; }
      if (ferr === 'texto') { const s = await pedirTexto('Nome do ambiente', '', 'ex.: DORM. 1'); if (s) { pilha.push({ t: 'texto', x: snap(x), y: snap(y), s, r: 0 }); grava(); desenhar(); } return; }
      if (ferr === 'apagar') { cv.setPointerCapture(e.pointerId); atual = null; acao = { tipo: 'borracha', ferr: true, ult: [x, y] }; apagarEm(x, y); return; }
      cv.setPointerCapture(e.pointerId);
      acao = { tipo: 'novo', x0: x, y0: y, ini: ferr === 'livre' ? [x, y] : ima(x, y, { parede: ferr !== 'cota' }) };
      atual = ferr === 'livre' ? { t: 'livre', p: [x, y] } : null;
    });
    tela.addEventListener('pointermove', e => {
      mao.ver(e); if (e.pointerType === 'pen') penHover = botaoCaneta(e);
      if (e.pointerType === 'touch' && toques.has(e.pointerId)) toques.set(e.pointerId, [e.clientX, e.clientY]);
      if (!acao && !gest && ferr !== 'mao' && e.pointerType === 'pen' && penSemPrincipal(e)) { cv.setPointerCapture(e.pointerId); dono = e.pointerId; donoT = 'pen'; atual = null; acao = { tipo: 'borracha' }; const [px, py] = ponto(e); apagarEm(px, py); return; }
      if (gest) {
        if (toques.size >= 2) { const [cx, cy, d] = centroToques(), t = $('.an-tela'); t.scrollLeft -= cx - gest.cx; t.scrollTop -= cy - gest.cy; gest.cx = cx; gest.cy = cy; zoomar(gest.z0 * d / gest.d0, cx, cy); }
        return;
      }
      if (!acao || e.pointerId !== dono) return;
      if (acao.tipo === 'area' && !acao.moveu && Math.hypot(e.clientX - acao.sx, e.clientY - acao.sy) > 9) acao.moveu = true;
      if (acao.tipo === 'pan' || (acao.tipo === 'area' && acao.moveu)) { vista = ''; const t = $('.an-tela'); t.scrollLeft = acao.l - (e.clientX - acao.sx); t.scrollTop = acao.tp - (e.clientY - acao.sy); return; }
      if (acao.tipo === 'area') return;
      const [x, y] = ponto(e);
      // o botão da caneta foi apertado no meio de um traço: vira borracha
      if (acao.tipo !== 'borracha' && borracha(e)) { cancelarAcao(); atual = null; marq = null; acao = { tipo: 'borracha' }; }
      if (acao.tipo === 'borracha') {   // preenche o caminho entre dois pontos, para não pular quadradinhos em movimentos rápidos
        const [ax, ay] = acao.ult || [x, y], n = Math.max(1, Math.ceil(Math.hypot(x - ax, y - ay) / 6)), ac = acao; acao.ult = [x, y];
        for (let i = 1; i <= n; i++) { acao = ac; apagarEm(ax + (x - ax) * i / n, ay + (y - ay) * i / n); } return;
      }
      if (acao.tipo === 'alca') {
        if (!acao.andou) { if (pxTela(x - acao.x0, y - acao.y0) < 6) return; acao.andou = true; selar(); }   // só toque na alça não muda nada
        const it = unico(), o = acao.orig, h = acao.h;
        if (h.k === 'giro') {
          let a = it.t === 'texto' ? Math.atan2(y - it.y, x - it.x) + Math.PI / 2 : Math.atan2(y - it.y, x - it.x) - Math.PI / 2;
          const q = Math.round(a / (Math.PI / 2)) * (Math.PI / 2); if (Math.abs(a - q) < 0.14) a = q; // ímã a cada 90°
          it.r = a; if (it.t === 'el') { it.enc = false; it.ok = false; marcaLado(it, 0, 0); }
        } else if (h.k === 'larg') {
          const [lx] = local(it, x, y), w = Math.max(0.05, Math.round(Math.abs(lx) * 2 / upm() * 100) / 100);
          if ((LIB[it.k].ed || 'wd') === 'prop') { const l = LIB[it.k]; it.d = Math.round(w * ((o.d ?? l.d) / (o.w ?? l.w)) * 1000) / 1000; }
          it.w = w; encaixar(it);
        }
        else if (h.k === 'd2') { const v = eixos(o)[1], m = o.d ?? LIB.pia.d; it.d2 = Math.round(Math.max(bancada(o, ...dimEl(o), upm()) / upm(), Math.min(m, (o.d2 || m) + ((x - acao.x0) * v[0] + (y - acao.y0) * v[1]) / upm())) * 100) / 100; if (it.d2 >= m) delete it.d2; }
        else if (h.k === 'bd') puxarBorda(it, o, h, x, y, acao.x0, acao.y0);
        else if (h.k === 'p') { const [nx, ny] = ima(x, y, { parede: it.t !== 'cota', fora: [it, ...(acao.acopl || []).map(q => q[0])] }); it.a[h.i * 2] = nx; it.a[h.i * 2 + 1] = ny; (acao.acopl || []).forEach(([ob, i]) => { ob.a[i * 2] = nx; ob.a[i * 2 + 1] = ny; }); (acao.cl || []).forEach(([c, j]) => { c.b[j * 2] = nx; c.b[j * 2 + 1] = ny; recalcCota(c); }); segurar(acao.pr); }
        else if (h.k === 'ca') moverPonta(it, h.i, x, y);
        else if (h.k === 'off') { if (it.pp) deslizar(it, x, y); else { it.off = offEm(it, x, y); recalcCota(it); } }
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
        if (!acao.moveu) { if (pxTela(x - acao.x0, y - acao.y0) < 6) return; acao.moveu = true; selar(); }   // só toque: seleciona sem mover
        const dx = x - acao.x0, dy = y - acao.y0;
        acao.origs.forEach(([k, o]) => {
          const it = pilha[k];
          if (it.t === 'el') { it.x = o.x + dx; it.y = o.y + dy; if (acao.origs.length === 1) encaixar(it, true); }
          else if (it.t === 'texto') { it.x = snap(o.x + dx); it.y = snap(o.y + dy); }
          else if (it.t === 'area') { it.x = o.x + dx; it.y = o.y + dy; }
          else if (it.t === 'cota' && o.b) {
            if (acao.origs.length === 1 && o.pp) { it.b = o.b.slice(); const [ux, uy] = eixoCota(o), q = -dx * uy + dy * ux; deslizar(it, o.a[0] - uy * q, o.a[1] + ux * q); }
            else if (acao.origs.length === 1) {   // cota de parede: arrastar só afasta ou aproxima da parede
              const [ux, uy] = eixoCota(o); let off = Math.round((o.off - dx * uy + dy * ux) / 2) * 2; if (Math.abs(off) < 12) off = off < 0 ? -12 : 12;
              it.off = off; recalcCota(it);
            } else { const sx = snap(dx), sy = snap(dy); it.b = o.b.map((v, i) => v + (i % 2 ? sy : sx)); it.a = o.a.map((v, i) => v + (i % 2 ? sy : sx)); }
          }
          else if (it.t === 'livre') it.p = o.p.map((v, i) => v + (i % 2 ? dy : dx));
          else if (it.t === 'porta' && acao.origs.length === 1) portaNaParede(it, o, dx, dy);
          else { const sx = snap(dx), sy = snap(dy); it.a = o.a.map((v, i) => (it.t === 'ret' && i > 1 ? v : v + (i % 2 ? sy : sx))); }
        }); segurar(acao.pr);
        desenhar(); return;
      }
      const ini = acao.ini; acao.em = [x, y];
      if (ferr === 'livre') atual.p.push(Math.round(x), Math.round(y));
      else if (ferr === 'ret') { const [fx, fy] = ima(x, y); atual = { t: 'ret', a: [Math.min(ini[0], fx), Math.min(ini[1], fy), Math.abs(fx - ini[0]), Math.abs(fy - ini[1])] }; }
      else if (ferr === 'portac') atual = { t: 'porta', k: 'correr', a: snapLinha(ini[0], ini[1], x, y) };
      else if (ferr === 'portacam') atual = { t: 'porta', k: 'camarao', a: snapLinha(ini[0], ini[1], x, y) };
      else if (ferr === 'porta') atual = { t: 'porta', k: 'giro', a: snapLinha(ini[0], ini[1], x, y) };
      else atual = { t: ferr, a: snapLinha(ini[0], ini[1], x, y, ferr !== 'cota') };
      desenhar();
    });
    const soltar = async () => {
      if (!acao) return;
      const a = acao; acao = null;
      if (a.tipo === 'pan') return;
      if (a.tipo === 'area') { if (!a.moveu && a.no) await tocarArea(a.x, a.y); return; }
      if (a.tipo === 'borracha') { if (a.apagou) grava(); painelSel(); desenhar(); return; }
      if (a.tipo === 'marq') {
        if (a.moveu && marq) {
          const [x0, y0, x1, y1] = marq, rx0 = Math.min(x0, x1), ry0 = Math.min(y0, y1), rx1 = Math.max(x0, x1), ry1 = Math.max(y0, y1);
          const dentro = pilha.map((it, i) => [it, i]).filter(([it]) => { const [bx0, by0, bx1, by1] = bbox(it); return bx0 >= rx0 && bx1 <= rx1 && by0 >= ry0 && by1 <= ry1; }).map(([, i]) => i);
          marq = null; selecionar([...a.base, ...dentro]); if (espera && ids.length) { await modificar(espera); return; }
        } else {
          marq = null; desenhar();
          // toque (sem arrastar) no meio de um cômodo pintado: escolhe a área, para trocar o ambiente ou corrigir o nome
          if (ferr === 'sel') { const i = pilha.findIndex(o => o.t === 'area' && naRegiao(o, a.x0, a.y0)); if (i >= 0) selecionar([i]); }
        }
        return;
      }
      if (a.tipo === 'mover') {
        if (a.moveu) { grava(); espera = null; m.querySelectorAll('.ferr [data-c]').forEach(x => x.classList.remove('on')); }
        else if (espera) { await modificar(espera); return; }
        else if (ferr === 'sel' && a.ja && unico()?.t === 'cota') { painelSel(); desenhar(); await editarMedida(unico()); return; }   // segundo toque na cota: abre a medida
        else if (ferr === 'sel' && ids.length > 1) selecionar([a.toque]);   // toque num item do grupo (sem arrastar) = só ele
        painelSel(); desenhar(); return;
      }
      if (a.tipo === 'alca') { if (a.andou) grava(); painelSel(); desenhar(); if (!a.andou && unico()?.t === 'cota') await editarMedida(unico()); return; }   // toque no número da cota: abre a medida
      const n = atual || (ferr === 'cota' ? { t: 'cota', a: [a.x0, a.y0, a.x0, a.y0] } : null); atual = null;
      if (n?.t === 'cota') {
        const L = comprimento(n); desenhar();
        if (L < 20) {   // só um toque com a ferramenta Cota: edita a cota que está ali
          let k = -1, bd = Math.max(26, 18 / kTela); pilha.forEach((o, i) => { if (o.t !== 'cota') return; const d = perto(o, a.x0, a.y0); if (d < bd) { bd = d; k = i; } });
          if (k >= 0) { usar('sel'); selecionar([k]); await editarMedida(pilha[k]); } return;
        }
        const cur = esc ? (paredeSobCota(n)?.L ?? L) / esc.upm : null;
        const r = await pedirTexto('Quanto mede esse trecho na realidade? (em metros)', cur ? fmt(cur) : '', 'ex.: 3,85', 'decimal', { lado: ladoMedida(n),
          nota: esc ? 'Se a medida for diferente da desenhada, você escolhe a seguir o que ajustar. As medidas já tiradas são mantidas.' : 'Esta primeira medida define a escala do croqui: tudo passa a sair no tamanho real.' + (trena?.conectada?.() ? ' Trena conectada: faça a medida agora.' : ''),
          reg: f => { recebe = f || recebeGeral; }, barra: trena?.barra,
        });
        if (r === null) { desenhar(); return; }
        const v = num(r);
        if (!(v && v > 0)) { desenhar(); return; }
        pilha.push(n);
        if (!await aplicarMedida(n, v)) { const i = pilha.indexOf(n); if (i >= 0) pilha.splice(i, 1); desenhar(); return; }
        grava(); painelSel(); desenhar(); return;
      }
      if (n) {
        const ok = n.t === 'livre' ? n.p.length > 4 : n.t === 'ret' ? n.a[2] > 0 && n.a[3] > 0 : (n.a[0] !== n.a[2] || n.a[1] !== n.a[3]);
        if (ok) { pilha.push(n); grava(); if (n.t === 'div') { await dividiu(n); return; } if (n.t === 'porta') { usar('sel'); selecionar([pilha.length - 1]); } }
      }
      desenhar();
    };
    const fimToque = e => {
      if (e.pointerType === 'pen') penHover = botaoCaneta(e) && e.type === 'pointerup' ? penHover : false;
      mao.ver(e); if (e.pointerType === 'touch') { toques.delete(e.pointerId); if (gest) { if (!toques.size) gest = null; return; } }
      if (e.pointerId !== dono) return;
      soltar();
    };
    tela.addEventListener('pointerup', fimToque);
    tela.addEventListener('pointercancel', fimToque);
    $('.an-tela').addEventListener('wheel', e => { if (e.ctrlKey) { e.preventDefault(); zoomar(zoom * (e.deltaY < 0 ? 1.15 : 1 / 1.15), e.clientX, e.clientY); } }, { passive: false });
    $('#zmais').onclick = () => zoomar(zoom * 1.35);
    $('#zmenos').onclick = () => zoomar(zoom / 1.35);
    $('#zfit').onclick = () => (vista === 'desenho' ? verPapel() : verDesenho());
    m.querySelectorAll('[data-amp]').forEach(b => b.onclick = () => ampliar(b.dataset.amp)); m.querySelectorAll('[data-red]').forEach(b => b.onclick = () => reduzir(b.dataset.red)); $('#pajusta').onclick = ajustarPapel;

    // linha de comando, como no CAD: o apelido (ou o nome em português) e Enter. Enter ou espaço sem nada escrito repete o último
    cad = ligarBarra(m, fazer, t => dica(`Comando "${t}" não encontrado. Exemplos: L (parede), TR (aparar), EX (estender), J (unir), O (paralela), RO (girar).`, true));
    m.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { if (b.closest('.ferr')) return cad.roda(b.dataset.f); usar(b.dataset.f); rec.fechar(); });
    cad.dizer(DICAS.sel);
    m.querySelectorAll('.ferr [data-c]').forEach(b => b.onclick = () => cad.roda(b.dataset.c));
    const cmd = $('#dcmd');
    const teclas = e => {
      if (!m.isConnected) return document.removeEventListener('keydown', teclas);
      if (e.target.matches?.('input,textarea,select') || document.querySelector('.modal')) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); return $('#du').click(); }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); return $('#dr').click(); }
      if (e.key === 'Escape') return usar('sel');
      if (e.key === 'Delete' && ids.length) return void acaoPainel('del');
      if ((e.key === 'Enter' || e.key === ' ') && !e.target.closest?.('button,summary,a')) { e.preventDefault(); return void cad.repetir(); }
      if (!e.ctrlKey && !e.metaKey && !e.altKey && /^[a-zA-Z]$/.test(e.key)) cmd.focus();   // a letra já cai no campo
    };
    document.addEventListener('keydown', teclas);
    const volta = s => {
      const o = JSON.parse(s); proximo = ultCom = null; pilha.length = 0; pilha.push(...o.pilha); esc = o.esc; ids = [];
      if (o.op) { [opc.esp, opc.verEsp, opc.ft, opc.fc] = o.op; painelOpc(); }
      if (o.papel) { LW = o.papel[0]; LH = o.papel[1]; desl = [o.papel[2], o.papel[3]]; fr = o.papel[4] || null; giros = o.papel[5] || 0; }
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
    const soltarVoltar = guardarVoltar(() => cancelar());
    const sair = async r => { fechado = true; clearTimeout(tRasc); document.removeEventListener('visibilitychange', aoEsconder); removeEventListener('pagehide', aoEsconder); camada.remover(); if (trena?.receberEm) trena.receberEm(null); m.remove(); document.body.style.overflow = ''; removeEventListener('resize', ajustarVista); await soltarVoltar(); resolver(r); };
    const estado = () => foto() + JSON.stringify([ambs, opc.cotasNC, opc.medicao]), estadoIni = estado();
    const cancelar = saidaSegura({ mudou: () => estado() !== estadoIni, texto: 'Você fez mudanças neste croqui que ainda não foram salvas. Se descartar, elas se perdem.', salvar: () => $('#dok').click(), rotulo: 'Salvar o croqui e sair', sair });
    $('#dx').onclick = cancelar;
    async function recuperar() {
      const r = rascunho && await rascunho.ler().catch(() => null); if (!r?.s || fechado || r.s + JSON.stringify([r.ambs, r.nc, r.med]) === estado()) return false;
      const op = await perguntar('Recuperar o desenho?', `Há um desenho de ${new Date(r.em).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })} que não chegou a ser salvo.`, [['sim', 'Recuperar', 'prim'], ['nao', 'Descartar e abrir o último salvo', 'perigo']]);
      if (op !== 'sim') { await rascunho.apagar(); return false; }
      ambs.splice(0, ambs.length, ...r.ambs); opc.cotasNC = r.nc; opc.medicao = r.med; $('#cnc').checked = r.nc; $('#cmed').checked = r.med; volta(r.s); hist.push(r.s); contar(); return true;
    }
    $('#dok').onclick = async () => {
      const pend = esc ? pilha.filter(diverge) : [];
      if (pend.length && await perguntar('Há medidas para conferir', `${pend.length > 1 ? `Estas medidas não fecham` : 'Esta medida não fecha'} com o desenho: ${quais(pend)}. Dá para salvar e conferir depois: o aviso continua no croqui.`, [['volta', 'Voltar e conferir', 'prim'], ['salva', 'Salvar assim mesmo', 'sec']]) !== 'salva') { usar('sel'); selecionar([pilha.indexOf(pend[0])]); return; }
      if (pilha.some(o => o.t === 'area')) sincAreas();
      const imagem = async (cfg, rec = [0, 0, LW, LH]) => {
        const k = Math.min(3, 3600 / Math.max(rec[2], rec[3]), avulso ? 3 : 1.4);
        expo = cfg;
        const out = document.createElement('canvas'); out.width = Math.round(rec[2] * k); out.height = Math.round(rec[3] * k);
        const c = out.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, out.width, out.height); c.translate(-rec[0] * k, -rec[1] * k);
        desenharFundo(c, k, 0.5);
        desenharTudo(c, k); expo = null;
        return new Promise(r => out.toBlob(r, 'image/png'));
      };
      if (avulso) {   // croqui avulso: imagem recortada no desenho e a geometria para o CAD
        recalcTodas();
        const vis = pilha.filter(o => !(o.t === 'cota' && (o.oc || !opc.cotasNC)) && !((o.t === 'area' || o.t === 'div') && !opc.medicao)), cx = vis.map(bbox);
        if (!cx.length && !fundoImg) { alert('Desenhe alguma coisa antes de salvar.'); return; }
        if (fundoImg) { const [a, b, c, d] = fundoRect(); cx.push([a, b, a + c, b + d]); }
        const mg = 26, x0 = Math.min(...cx.map(b => b[0])) - mg, y0 = Math.min(...cx.map(b => b[1])) - mg, w = Math.max(...cx.map(b => b[2])) + mg - x0, h = Math.max(...cx.map(b => b[3])) + mg - y0;
        const blob = await imagem({ cotas: opc.cotasNC, areas: opc.medicao }, [x0, y0, w, h]);
        const g2 = gravador(), abert = pilha.filter(o => o.t === 'porta').map(o => o.a);
        pilha.forEach(o => { if (o.t === 'el' && o.k === 'janela') { const [l] = dimEl(o), [a, b] = rot(o, -l / 2, 0), [c, d] = rot(o, l / 2, 0); abert.push([a, b, c, d]); } });
        expo = { cotas: true, areas: true };
        if (grossas()) { g2.camada = 'PAREDES'; facesCad(abert).forEach(s => { g2.beginPath(); g2.moveTo(s[0], s[1]); g2.lineTo(s[2], s[3]); g2.stroke(); }); }
        pilha.forEach(o => {
          if (grossas() && (o.t === 'linha' || o.t === 'ret')) return;
          g2.camada = { linha: 'PAREDES', ret: 'PAREDES', porta: 'PORTAS', cota: 'COTAS', texto: 'TEXTOS', area: 'AREAS', div: 'AREAS', livre: 'LIVRE' }[o.t] || (o.k === 'janela' ? 'JANELAS' : o.k === 'pilar' || o.k === 'viga' ? 'ESTRUTURA' : /^shaft/.test(o.k) ? 'SHAFTS' : ehEscada(o.k) ? 'ESCADAS' : 'ELEMENTOS');
          if (o.t === 'linha' || o.t === 'ret') lados(o).forEach(a => cortarParede(a, abert).forEach(s => { g2.beginPath(); g2.moveTo(s[0], s[1]); g2.lineTo(s[2], s[3]); g2.stroke(); }));
          else desenharItem(g2, o, 1);
        });
        expo = null;
        return sair({ blob, vet: g2.itens, recorte: { w, h }, opcoes: opcSai(), itens: pilha, escala: esc, upm: upm(), papel: { w: LW, h: LH, ...(fr ? { fr } : {}) }, ambientes: ambs });
      }
      const blob = await imagem({ cotas: opc.cotasNC, areas: false });
      const blobMed = opc.medicao ? await imagem({ cotas: true, areas: true }) : null, blobsDet = [];
      for (const o of pilha) if (o.det && ehEscada(o.k)) { const l = LIB[o.k]; blobsDet.push(await new Promise(r => folhaEscada(o, { larg: o.w ?? l.w, comp: o.d ?? l.d, alt: o.alt || 2.8 }).cv.toBlob(r, 'image/png'))); }
      sair({ blob, blobMed, blobsDet, opcoes: opcSai(), itens: pilha, escala: esc, ambientes: ambs, papel: { w: LW, h: LH, ...(fr ? { fr } : {}) }, mapa: { w0: LW_ini, h0: LH_ini, ox: desl[0], oy: desl[1], w1: LW, h1: LH, q: giros } });
    };
    grade(); barraSel();
    m.querySelectorAll('[data-pico]').forEach(cvs => { const c = cvs.getContext('2d'); desenharItem(c, { t: 'porta', k: cvs.dataset.pico, a: cvs.dataset.pico === 'giro' ? [16, 50, 56, 50] : cvs.dataset.pico === 'camarao' ? [8, 22, 80, 22] : [8, 36, 80, 36] }, 1); });
    addEventListener('resize', ajustarVista);
    painelOpc(); requestAnimationFrame(async () => { if (celular()) verDesenho(); else tamanho(); if (!await recuperar()) avisarAntigo(); else if (celular()) verDesenho(); });
  });
}
