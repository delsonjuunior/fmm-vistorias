// QR Code desenhado pelo próprio app, sem internet: texto em bytes, correção de erro nível M (recupera até 15%), versões 1 a 20.
// Segue a norma ISO/IEC 18004. Serve para o PIX com valor e para o link de pagamento.
const ECC = [10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26];   // bytes de correção por bloco, versões 1 a 20
const BLOCOS = [1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16];

// campo finito de 256 elementos, com o polinômio 0x11D
const EXP = new Uint8Array(512), LOG = new Uint8Array(256);
for (let i = 0, x = 1; i < 255; i++) { EXP[i] = EXP[i + 255] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11D; }
const vezes = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);
function gerador(n) { let g = [1]; for (let i = 0; i < n; i++) { const r = new Array(g.length + 1).fill(0); g.forEach((c, j) => { r[j] ^= c; r[j + 1] ^= vezes(c, EXP[i]); }); g = r; } return g.slice(1); }
function correcao(dados, g) { const r = new Array(g.length).fill(0); for (const b of dados) { const f = b ^ r.shift(); r.push(0); g.forEach((c, i) => { r[i] ^= vezes(c, f); }); } return r; }

// quadradinhos livres para dados: o total menos os desenhos fixos
const alinhamento = v => { if (v === 1) return []; const n = Math.floor(v / 7) + 2, passo = Math.floor((v * 8 + n * 3 + 5) / (n * 4 - 4)) * 2, fim = v * 4 + 10; return [6, ...Array.from({ length: n - 1 }, (_, i) => fim - passo * (n - 2 - i))]; };
const bitsLivres = v => { let r = (16 * v + 128) * v + 64; if (v > 1) { const n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v > 6) r -= 36; } return r; };
const capacidade = v => Math.floor(bitsLivres(v) / 8) - ECC[v - 1] * BLOCOS[v - 1];

function palavras(bytes, v) {
  const cap = capacidade(v), bits = [], por = (n, t) => { for (let i = t - 1; i >= 0; i--) bits.push((n >> i) & 1); };
  por(4, 4); por(bytes.length, v < 10 ? 8 : 16); bytes.forEach(b => por(b, 8)); por(0, Math.min(4, cap * 8 - bits.length)); while (bits.length % 8) bits.push(0);
  const d = []; for (let i = 0; i < bits.length; i += 8) d.push(bits.slice(i, i + 8).reduce((a, b) => a << 1 | b, 0));
  for (let x = 0xEC; d.length < cap; x ^= 0xEC ^ 0x11) d.push(x);
  // separa em blocos, calcula a correção de cada um e intercala
  const nb = BLOCOS[v - 1], ne = ECC[v - 1], curto = Math.floor(cap / nb), longos = cap % nb, g = gerador(ne), bl = []; let k = 0;
  for (let i = 0; i < nb; i++) { const t = curto + (i >= nb - longos ? 1 : 0), x = d.slice(k, k += t); bl.push({ x, e: correcao(x, g) }); }
  const out = []; for (let i = 0; i <= curto; i++) bl.forEach(b => { if (i < b.x.length) out.push(b.x[i]); }); for (let i = 0; i < ne; i++) bl.forEach(b => out.push(b.e[i])); return out;
}

const MASC = [(l, c) => (l + c) % 2, l => l % 2, (l, c) => c % 3, (l, c) => (l + c) % 3, (l, c) => (Math.floor(l / 2) + Math.floor(c / 3)) % 2, (l, c) => (l * c) % 2 + (l * c) % 3, (l, c) => ((l * c) % 2 + (l * c) % 3) % 2, (l, c) => ((l + c) % 2 + (l * c) % 3) % 2];
// restos usados na faixa de formato (15 bits) e na de versão (18 bits)
export const formato = m => { let r = m; for (let i = 0; i < 10; i++) r = r << 1 ^ (r >> 9) * 0x537; return (m << 10 | r) ^ 0x5412; };   // nível M: os dois bits do nível são 00
export const faixaVersao = v => { let r = v; for (let i = 0; i < 12; i++) r = r << 1 ^ (r >> 11) * 0x1F25; return v << 12 | r; };

function castigo(q) {   // quanto menor, mais fácil de ler
  const n = q.length; let s = 0, pretos = 0; const linha = f => { for (let a = 0; a < n; a++) { let cor = -1, seq = 0; const h = []; for (let b = 0; b < n; b++) { const x = f(a, b); h.push(x); if (x === cor) { seq++; if (seq === 5) s += 3; else if (seq > 5) s++; } else { cor = x; seq = 1; } } const t = h.join(''); for (const p of ['10111010000', '00001011101']) for (let i = t.indexOf(p); i >= 0; i = t.indexOf(p, i + 1)) s += 40; } };
  linha((a, b) => q[a][b]); linha((a, b) => q[b][a]);
  for (let l = 0; l < n; l++) for (let c = 0; c < n; c++) { pretos += q[l][c]; if (l && c && q[l][c] === q[l - 1][c] && q[l][c] === q[l][c - 1] && q[l][c] === q[l - 1][c - 1]) s += 3; }
  return s + Math.floor(Math.abs(pretos * 20 - n * n * 10) / (n * n)) * 10;
}

// texto → { v versão, m máscara, q matriz de 0 e 1 }
export function matriz(texto, forcar = -1) {
  const bytes = [...new TextEncoder().encode(texto)]; let v = 1; while (v <= 20 && bytes.length > capacidade(v) - (v < 10 ? 2 : 3)) v++; if (v > 20) throw new Error('texto grande demais para um QR Code');
  const n = v * 4 + 17, base = Array.from({ length: n }, () => new Array(n).fill(0)), fixo = Array.from({ length: n }, () => new Array(n).fill(false)), por = (l, c, x) => { if (l >= 0 && c >= 0 && l < n && c < n) { base[l][c] = x ? 1 : 0; fixo[l][c] = true; } };
  for (let i = 0; i < n; i++) { por(6, i, i % 2 === 0); por(i, 6, i % 2 === 0); }
  for (const [l, c] of [[3, 3], [3, n - 4], [n - 4, 3]]) for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) { const d = Math.max(Math.abs(a), Math.abs(b)); por(l + a, c + b, d !== 2 && d !== 4); }
  const al = alinhamento(v), u = al.length - 1; al.forEach((l, i) => al.forEach((c, j) => { if ((!i && !j) || (!i && j === u) || (i === u && !j)) return; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) por(l + a, c + b, Math.max(Math.abs(a), Math.abs(b)) !== 1); }));
  const fmt = (q, m) => { const f = formato(m), b = i => (f >> i) & 1, p = (l, c, x) => { q[l][c] = x; fixo[l][c] = true; };
    for (let i = 0; i < 6; i++) p(i, 8, b(i)); p(7, 8, b(6)); p(8, 8, b(7)); p(8, 7, b(8)); for (let i = 9; i < 15; i++) p(8, 14 - i, b(i));
    for (let i = 0; i < 8; i++) p(8, n - 1 - i, b(i)); for (let i = 8; i < 15; i++) p(n - 15 + i, 8, b(i)); p(n - 8, 8, 1); };
  fmt(base, 0); if (v > 6) { const f = faixaVersao(v); for (let i = 0; i < 18; i++) { const x = (f >> i) & 1, a = n - 11 + i % 3, b = Math.floor(i / 3); por(b, a, x); por(a, b, x); } }
  // dados em zigue-zague, de baixo para cima, a partir da direita
  const w = palavras(bytes, v), livre = []; for (let dir = n - 1; dir > 0; dir -= 2) { if (dir === 6) dir = 5; for (let k = 0; k < n; k++) for (let j = 0; j < 2; j++) { const c = dir - j, sobe = ((dir + 1) & 2) === 0, l = sobe ? n - 1 - k : k; if (!fixo[l][c]) livre.push([l, c]); } }
  livre.forEach(([l, c], i) => { base[l][c] = i < w.length * 8 ? (w[i >> 3] >> (7 - (i & 7))) & 1 : 0; });
  let bom = null; for (let m = 0; m < 8; m++) { if (forcar >= 0 && m !== forcar) continue; const q = base.map(x => [...x]); livre.forEach(([l, c]) => { if (!MASC[m](l, c)) q[l][c] ^= 1; }); fmt(q, m); const s = castigo(q); if (!bom || s < bom.s) bom = { v, m, q, s }; } return bom;
}
// desenho em SVG, com a margem clara de 4 quadradinhos que a norma pede
export function qrSvg(texto, { rotulo = 'QR Code' } = {}) {
  const { q } = matriz(texto), n = q.length + 8; let d = '';
  q.forEach((l, y) => { for (let x = 0; x < l.length;) { if (!l[x]) { x++; continue; } let k = x; while (k < l.length && l[k]) k++; d += `M${x + 4} ${y + 4}h${k - x}v1h${x - k}z`; x = k; } });
  return `<svg class="qr" viewBox="0 0 ${n} ${n}" role="img" aria-label="${rotulo}" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${n}v${n}H0z"/><path fill="#000" d="${d}"/></svg>`;
}
