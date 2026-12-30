// Aparar, estender e unir paredes, como no CAD. Contas puras: recebem os segmentos [x1, y1, x2, y2] e devolvem os novos.
const R = v => Math.round(v * 10) / 10;
const ponto = (a, t) => [R(a[0] + (a[2] - a[0]) * t), R(a[1] + (a[3] - a[1]) * t)];
// onde as retas de a e de b se cruzam: t ao longo de a e s ao longo de b (0 a 1 = dentro do segmento). null se forem paralelas
export function cruzam(a, b) {
  const rx = a[2] - a[0], ry = a[3] - a[1], sx = b[2] - b[0], sy = b[3] - b[1], den = rx * sy - ry * sx;
  if (Math.abs(den) < 1e-3 * Math.hypot(rx, ry) * Math.hypot(sx, sy)) return null;
  const qx = b[0] - a[0], qy = b[1] - a[1]; return { t: (qx * sy - qy * sx) / den, s: (qx * ry - qy * rx) / den };
}
const tDe = (a, x, y) => { const dx = a[2] - a[0], dy = a[3] - a[1], L2 = dx * dx + dy * dy; return L2 ? ((x - a[0]) * dx + (y - a[1]) * dy) / L2 : 0; };
const folga = a => 3 / (Math.hypot(a[2] - a[0], a[3] - a[1]) || 1);   // 3 pontos do papel: encostou é cruzamento
// tira o pedaço tocado, entre os dois cruzamentos vizinhos. Sem cruzamento, sai a parede inteira
export function aparar(a, outros, x, y) {
  const f = folga(a), cortes = [];
  outros.forEach(b => { const c = cruzam(a, b); if (c && c.t > f && c.t < 1 - f && c.s > -folga(b) && c.s < 1 + folga(b)) cortes.push(c.t); });
  cortes.sort((p, q) => p - q); const t = tDe(a, x, y), antes = [...cortes].reverse().find(c => c <= t) ?? 0, depois = cortes.find(c => c > t) ?? 1, sobra = [];
  if (antes > f) sobra.push([a[0], a[1], ...ponto(a, antes)]);
  if (depois < 1 - f) sobra.push([...ponto(a, depois), a[2], a[3]]);
  return sobra;
}
// leva a ponta mais próxima do toque até a primeira parede à frente dela. null se não houver nenhuma
export function estender(a, outros, x, y) {
  const fim = tDe(a, x, y) > 0.5, f = folga(a); let melhor = null;
  outros.forEach(b => {
    const c = cruzam(a, b); if (!c || c.s < -folga(b) || c.s > 1 + folga(b)) return;
    if (fim ? c.t > 1 + f : c.t < -f) if (melhor === null || Math.abs(c.t - (fim ? 1 : 0)) < Math.abs(melhor - (fim ? 1 : 0))) melhor = c.t;
  });
  if (melhor === null) return null;
  return fim ? [a[0], a[1], ...ponto(a, melhor)] : [...ponto(a, melhor), a[2], a[3]];
}
// na mesma reta: viram uma só. Em ângulo: as duas vão (ou voltam) até o canto. Paralelas afastadas: null
export function unir(a, b) {
  const c = cruzam(a, b);
  if (!c) {
    const L = Math.hypot(a[2] - a[0], a[3] - a[1]) || 1, longe = (x, y) => Math.abs((a[2] - a[0]) * (y - a[1]) - (a[3] - a[1]) * (x - a[0])) / L;
    if (longe(b[0], b[1]) > 6 || longe(b[2], b[3]) > 6) return null;
    const t = [0, 1, tDe(a, b[0], b[1]), tDe(a, b[2], b[3])]; return [[...ponto(a, Math.min(...t)), ...ponto(a, Math.max(...t))]];
  }
  const canto = ponto(a, c.t), ajusta = (s, t) => (t < 0.5 ? [...canto, s[2], s[3]] : [s[0], s[1], ...canto]);   // mexe na ponta mais perto do canto
  return [ajusta(a, c.t), ajusta(b, c.s)];
}
