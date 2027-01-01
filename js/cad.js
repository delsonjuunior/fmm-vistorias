// Croqui para CAD: grava o desenho como linhas, arcos e textos (por camada) e gera um arquivo DXF (AutoCAD R12),
// que abre no AutoCAD, ZWCAD, BricsCAD, QCAD, SketchUp e Revit. 1 unidade do arquivo = 1 metro. No AutoCAD, "Salvar como" gera o DWG.

// Contexto de desenho "falso": recebe os mesmos comandos do canvas e guarda a geometria (y para baixo, em unidades do croqui)
export function gravador() {
  const itens = []; let m = [1, 0, 0, 1, 0, 0], pilha = [], cam = [], arcos = [], atual = null;
  const est = { strokeStyle: '#000', fillStyle: '#000', font: '', textBaseline: 'alphabetic' }; let tracejado = false;
  const R = v => Math.round(v * 100) / 100, pt = (x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
  const mult = n => { m = [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]]; };
  const branco = c => /^(#fff(fff)?|white|rgba?\(\s*255,\s*255,\s*255)/i.test(String(c)), det = () => m[0] * m[3] - m[1] * m[2];
  const add = o => itens.push({ c: g.camada, ...(tracejado ? { tr: 1 } : {}), ...o });
  const poli = (ps, fe = false) => { if (ps.length > 1) add({ k: 'l', p: ps.flatMap(q => [R(q[0]), R(q[1])]), ...(fe ? { fe: 1 } : {}) }); };
  const curva = (cx, cy, rx, ry, a0, a1, anti = false) => {
    const volta = Math.abs(a1 - a0) >= 2 * Math.PI - 1e-6; if (anti && !volta) [a0, a1] = [a1, a0];
    while (a1 < a0) a1 += 2 * Math.PI;
    if (Math.abs(rx - ry) < 0.01) {
      const [x, y] = pt(cx, cy), r = rx * Math.sqrt(Math.abs(det())); if (volta) { arcos.push({ k: 'c', x: R(x), y: R(y), r: R(r) }); return; }
      const ang = a => { const [px, py] = pt(cx + rx * Math.cos(a), cy + rx * Math.sin(a)); return Math.atan2(py - y, px - x); };
      let [i, f] = [ang(a0), ang(a1)]; if (det() < 0) [i, f] = [f, i];
      arcos.push({ k: 'a', x: R(x), y: R(y), r: R(r), i, f }); return;
    }
    const n = 36, ps = []; for (let q = 0; q < (volta ? n : n + 1); q++) { const a = a0 + (a1 - a0) * q / n; ps.push(pt(cx + rx * Math.cos(a), cy + ry * Math.sin(a))); }
    cam.push(Object.assign(ps, { fe: volta }));
  };
  const soltar = cor => { if (!branco(cor)) { cam.forEach(q => poli(q, q.fe)); arcos.forEach(add); } };
  const g = {
    camada: '0', itens,
    save() { pilha.push([m.slice(), { ...est }, tracejado]); }, restore() { const p = pilha.pop(); if (p) { m = p[0]; Object.assign(est, p[1]); tracejado = p[2]; } },
    translate(x, y) { mult([1, 0, 0, 1, x, y]); }, rotate(a) { mult([Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0]); }, scale(x, y) { mult([x, 0, 0, y, 0, 0]); },
    beginPath() { cam = []; arcos = []; atual = null; }, closePath() { if (atual) atual.fe = true; },
    moveTo(x, y) { atual = [pt(x, y)]; cam.push(atual); }, lineTo(x, y) { if (!atual) g.moveTo(x, y); else atual.push(pt(x, y)); },
    arc(x, y, r, a, b, anti) { curva(x, y, r, r, a, b, anti); }, ellipse(x, y, rx, ry, _g, a, b, anti) { curva(x, y, rx, ry, a, b, anti); },
    rect(x, y, w, h) { cam.push(Object.assign([pt(x, y), pt(x + w, y), pt(x + w, y + h), pt(x, y + h)], { fe: true })); },
    stroke() { soltar(est.strokeStyle); }, fill() { soltar(est.fillStyle); },
    strokeRect(x, y, w, h) { if (!branco(est.strokeStyle)) poli([pt(x, y), pt(x + w, y), pt(x + w, y + h), pt(x, y + h)], true); },
    fillRect(x, y, w, h) { if (!branco(est.fillStyle)) poli([pt(x, y), pt(x + w, y), pt(x + w, y + h), pt(x, y + h)], true); },
    fillText(s, x, y) {
      const [px, py] = pt(x, y), t = parseFloat((/([\d.]+)px/.exec(est.font) || [0, 20])[1]) * Math.sqrt(Math.abs(det())), d = det() < 0 ? Math.PI : 0;
      add({ k: 't', x: R(px), y: R(py), s: String(s), h: R(t * 0.72), r: Math.atan2(m[1], m[0]) + d, v: est.textBaseline === 'middle' ? 2 : 1 });
    },
    strokeText() {}, drawImage() {}, setLineDash(d) { tracejado = d.length > 0; }, measureText: s => ({ width: String(s).length * 10 }),
  };
  ['strokeStyle', 'fillStyle', 'font', 'textBaseline'].forEach(k => Object.defineProperty(g, k, { get: () => est[k], set: v => { est[k] = v; } }));
  return g;
}

// tira da parede os trechos ocupados por portas e janelas (no CAD não há como "pintar de branco" por cima)
export function cortarParede([x1, y1, x2, y2], aberturas) {
  const L = Math.hypot(x2 - x1, y2 - y1); if (L < 1) return [];
  const ux = (x2 - x1) / L, uy = (y2 - y1) / L; let livres = [[0, L]];
  aberturas.forEach(([a, b, c, d]) => {
    const h = (x, y) => Math.abs(-(x - x1) * uy + (y - y1) * ux), t = (x, y) => (x - x1) * ux + (y - y1) * uy; if (h(a, b) > 12 || h(c, d) > 12) return;
    const i = Math.min(t(a, b), t(c, d)), f = Math.max(t(a, b), t(c, d));
    livres = livres.flatMap(([p, q]) => (f <= p || i >= q ? [[p, q]] : [[p, i], [f, q]].filter(z => z[1] - z[0] > 0.5)));
  });
  return livres.map(([p, q]) => [x1 + ux * p, y1 + uy * p, x1 + ux * q, y1 + uy * q]);
}

const CAMADAS = { PAREDES: 7, PORTAS: 30, JANELAS: 4, ELEMENTOS: 8, ESTRUTURA: 1, SHAFTS: 3, COTAS: 5, TEXTOS: 7, AREAS: 34, ESCADAS: 2, LIVRE: 6, TITULO: 14 };
// desenhos: [{ nome, vet, upm (unidades por metro), escala (true se a escala foi definida) }], postos lado a lado
export function gerarDXF(desenhos, titulo = 'Croqui') {
  const ent = [], n = v => (Math.round(v * 1e5) / 1e5).toString(); let dx = 0, x0 = 0, y0 = 0, x1 = 1, y1 = 1;
  const texto = (c, x, y, h, r, s, v, hc = 1) => ent.push(0, 'TEXT', 8, c, 10, n(x), 20, n(y), 30, 0, 40, n(h), 1, s, 50, n(r), 72, hc, 11, n(x), 21, n(y), 31, 0, 73, v);
  desenhos.forEach(({ nome, vet, upm, escala }) => {
    const xs = [], ys = []; vet.forEach(o => { if (o.p) o.p.forEach((v, i) => (i % 2 ? ys : xs).push(v)); else { const r = o.r && o.k !== 't' ? o.r : 0; xs.push(o.x - r, o.x + r); ys.push(o.y - r, o.y + r); } });
    if (!xs.length) return;
    const mx = Math.min(...xs), my = Math.max(...ys), X = v => dx + (v - mx) / upm, Y = v => (my - v) / upm, gr = a => ((a * 180 / Math.PI) % 360 + 360) % 360;
    vet.forEach(o => {
      const c = [8, o.c, ...(o.tr ? [6, 'DASHED'] : [])];
      if (o.k === 'l') {
        const ps = []; for (let i = 0; i < o.p.length; i += 2) ps.push([X(o.p[i]), Y(o.p[i + 1])]);
        if (ps.length === 2) { ent.push(0, 'LINE', ...c, 10, n(ps[0][0]), 20, n(ps[0][1]), 30, 0, 11, n(ps[1][0]), 21, n(ps[1][1]), 31, 0); return; }
        ent.push(0, 'POLYLINE', ...c, 66, 1, 10, 0, 20, 0, 30, 0, 70, o.fe ? 1 : 0); ps.forEach(p => ent.push(0, 'VERTEX', 8, o.c, 10, n(p[0]), 20, n(p[1]), 30, 0)); ent.push(0, 'SEQEND', 8, o.c);
      } else if (o.k === 'c') ent.push(0, 'CIRCLE', ...c, 10, n(X(o.x)), 20, n(Y(o.y)), 30, 0, 40, n(o.r / upm));
      else if (o.k === 'a') ent.push(0, 'ARC', ...c, 10, n(X(o.x)), 20, n(Y(o.y)), 30, 0, 40, n(o.r / upm), 50, n(gr(-o.f)), 51, n(gr(-o.i)));
      else if (o.k === 't') texto(o.c, X(o.x), Y(o.y), o.h / upm, gr(-o.r), o.s, o.v);
    });
    const w = (Math.max(...xs) - mx) / upm, h = (my - Math.min(...ys)) / upm, t = Math.max(0.12, Math.max(w, h) * 0.025);
    texto('TITULO', dx, h + t * 3.2, t * 1.3, 0, nome || titulo, 1, 0);
    texto('TITULO', dx, h + t * 1.4, t * 0.8, 0, escala ? 'Unidade: metro' : 'SEM ESCALA (medidas aproximadas)', 1, 0);
    x1 = Math.max(x1, dx + w); y1 = Math.max(y1, h + t * 5); dx += w + Math.max(2, w * 0.25);
  });
  const cam = Object.entries(CAMADAS).flatMap(([k, c]) => [0, 'LAYER', 2, k, 70, 0, 62, c, 6, 'CONTINUOUS']);
  const tags = [0, 'SECTION', 2, 'HEADER', 9, '$ACADVER', 1, 'AC1009', 9, '$DWGCODEPAGE', 3, 'ANSI_1252', 9, '$EXTMIN', 10, n(x0), 20, n(y0), 30, 0, 9, '$EXTMAX', 10, n(x1), 20, n(y1), 30, 0, 9, '$LTSCALE', 40, 0.25, 0, 'ENDSEC',
    0, 'SECTION', 2, 'TABLES',
    0, 'TABLE', 2, 'VPORT', 70, 1, 0, 'VPORT', 2, '*ACTIVE', 70, 0, 10, 0, 20, 0, 11, 1, 21, 1, 12, n(x1 / 2), 22, n(y1 / 2), 13, 0, 23, 0, 14, 1, 24, 1, 15, 0, 25, 0, 16, 0, 26, 0, 36, 1, 17, 0, 27, 0, 37, 0, 40, n(Math.max(y1, x1 / 1.6) * 1.1), 41, 1.6, 42, 50, 43, 0, 44, 0, 50, 0, 51, 0, 71, 0, 72, 100, 73, 1, 74, 1, 75, 0, 76, 0, 77, 0, 78, 0, 0, 'ENDTAB',
    0, 'TABLE', 2, 'LTYPE', 70, 2, 0, 'LTYPE', 2, 'CONTINUOUS', 70, 0, 3, 'Solid line', 72, 65, 73, 0, 40, 0, 0, 'LTYPE', 2, 'DASHED', 70, 0, 3, '__ __ __', 72, 65, 73, 2, 40, 0.75, 49, 0.5, 49, -0.25, 0, 'ENDTAB',
    0, 'TABLE', 2, 'LAYER', 70, Object.keys(CAMADAS).length + 1, 0, 'LAYER', 2, '0', 70, 0, 62, 7, 6, 'CONTINUOUS', ...cam, 0, 'ENDTAB',
    0, 'TABLE', 2, 'STYLE', 70, 1, 0, 'STYLE', 2, 'STANDARD', 70, 0, 40, 0, 41, 1, 50, 0, 71, 0, 42, 0.2, 3, 'arial.ttf', 4, '', 0, 'ENDTAB', 0, 'ENDSEC',
    0, 'SECTION', 2, 'ENTITIES', ...ent, 0, 'ENDSEC', 0, 'EOF'];
  const linhas = []; for (let i = 0; i < tags.length; i += 2) linhas.push(String(tags[i]).padStart(3), String(tags[i + 1]).replace(/[\r\n]+/g, ' '));
  const s = linhas.join('\r\n') + '\r\n', b = new Uint8Array(s.length);   // texto em Windows-1252 (acentos)
  for (let i = 0; i < s.length; i++) { const k = s.charCodeAt(i); b[i] = k < 256 ? k : /[–—]/.test(s[i]) ? 45 : 63; }
  return new Blob([b], { type: 'application/dxf' });
}
