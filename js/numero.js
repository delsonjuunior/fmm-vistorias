// Número digitado em português: "1.250,50", "7,2", "7.2", ",5" → número; sem número no começo → null.
// milhar: em área e contagem, "1.250" é mil duzentos e cinquenta. Em medida de metro, "2.610" é 2,61 (ponto usado como vírgula).
export function lerNum(s, milhar = false) {
  if (typeof s === 'number') return Number.isFinite(s) ? s : null;
  let t = String(s ?? '').match(/^\s*(?:R\$\s*)?(-?[\d.,]*\d[\d.,]*)/)?.[1]; if (!t) return null;
  t = t.replace(/[.,]+$/, '');
  const v = t.lastIndexOf(','), p = t.lastIndexOf('.');
  if (v >= 0 && p >= 0) t = v > p ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '');
  else if (v >= 0) t = t.replace(',', '.');
  else if ((milhar ? /^-?\d{1,3}(\.\d{3})+$/ : /^-?\d{1,3}(\.\d{3}){2,}$/).test(t)) t = t.replace(/\./g, '');
  const n = parseFloat(t); return Number.isFinite(n) ? n : null;
}
export const lerPos = (s, milhar) => { const n = lerNum(s, milhar); return n > 0 ? n : null; };
