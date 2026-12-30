// Cores do aplicativo, escolhidas em cada aparelho. As do laudo são da empresa e ficam em "Empresa".
export const PALETAS = [['FMM (terracota)', '#B15C34', '#E3D5C1'], ['Azul', '#2B5C8A', '#CFDCE8'], ['Verde', '#2F6B52', '#D2E2D8'], ['Vinho', '#8A3350', '#E6D0D6'], ['Grafite', '#3F5364', '#D9E0E6'], ['Preto', '#333333', '#DDDAD6']];
const CH = 'fmm-tema', hex = c => /^#[0-9a-f]{6}$/i.test(c || '');
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export const misturar = (a, b, t) => `#${rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * t).toString(16).padStart(2, '0')).join('')}`;
const luz = h => { const [r, g, b] = rgb(h).map(v => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
// o texto é branco em cima da cor principal: se ela for clara demais, escurece até dar para ler
export function legivel(c) { let x = c; for (let i = 0; i < 12 && 1.05 / (luz(x) + 0.05) < 4.3; i++) x = misturar(x, '#000000', 0.08); return x; }
export const temaAtual = () => { try { const c = localStorage.getItem(CH); return hex(c) ? c : ''; } catch { return ''; } };
export function aplicarTema(cor = temaAtual()) {
  const s = document.documentElement.style, meta = document.querySelector('meta[name="theme-color"]');
  if (!hex(cor) || cor.toUpperCase() === PALETAS[0][1]) { ['--terra', '--terra-t', '--terra2', '--bege'].forEach(v => s.removeProperty(v)); if (meta) meta.content = PALETAS[0][1]; return; }
  const c = legivel(cor), p = PALETAS.find(x => x[1].toLowerCase() === cor.toLowerCase());
  s.setProperty('--terra', c); s.setProperty('--terra-t', misturar(c, '#000000', 0.1)); s.setProperty('--terra2', misturar(c, '#ffffff', 0.86)); s.setProperty('--bege', p ? p[2] : misturar(c, '#ffffff', 0.75));
  if (meta) meta.content = c;
}
export function guardarTema(cor) { try { if (hex(cor)) localStorage.setItem(CH, cor); else localStorage.removeItem(CH); } catch { /* sem espaço */ } aplicarTema(cor); }
