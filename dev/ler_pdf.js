// Ajuda dos testes: lê o texto de um PDF gerado pelo app, linha por linha, para conferir sem abrir o arquivo.
// Uso no console: const L = await import('/dev/ler_pdf.js'); (await L.linhas(blob)).filter(l => /NBR/.test(l.t))
async function lib() {
  if (!window.pdfjsLib) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = '/vendor/pdf.min.js'; s.onload = ok; s.onerror = no; document.head.append(s); });
  window.pdfjsLib.GlobalWorkerOptions.workerSrc = '/vendor/pdf.worker.min.js'; return window.pdfjsLib;
}
export async function abrir(blob) { const p = await lib(); return p.getDocument({ data: new Uint8Array(await blob.arrayBuffer()) }).promise; }
export async function linhas(blob) {
  const doc = await abrir(blob), out = [];
  for (let k = 1; k <= doc.numPages; k++) {
    const { items } = await (await doc.getPage(k)).getTextContent(), m = new Map();
    items.filter(i => i.str.trim()).forEach(i => { const y = Math.round(i.transform[5]); const c = [...m.keys()].find(v => Math.abs(v - y) < 3) ?? y; m.set(c, [...(m.get(c) || []), i]); });
    [...m.entries()].sort((a, b) => b[0] - a[0]).forEach(([y, l]) => out.push({ p: k, y, t: l.sort((a, b) => a.transform[4] - b.transform[4]).map(i => i.str).join(' ').replace(/\s+/g, ' ') }));
  }
  return out;
}
// trecho entre dois títulos (regex), já sem as linhas do cabeçalho e do rodapé
export async function trecho(blob, de, ate) { const l = await linhas(blob), i = l.findIndex((x, k) => de.test(x.t) && k > 0 && !/\.{4}|\s\d+$/.test(x.t)), j = l.findIndex((x, k) => k > i && ate.test(x.t)); return l.slice(i, j < 0 ? i + 40 : j).map(x => x.t); }
// erros comuns de montagem em qualquer página
// vazias: folhas só com cabeçalho e rodapé (as da ART não têm texto nenhum e não entram)
export async function vistoria(blob) { const l = await linhas(blob), n = {}; l.forEach(x => { n[x.p] = (n[x.p] || 0) + (x.y > 60 && x.y < 755 ? 1 : 0); }); return { paginas: Math.max(...l.map(x => x.p)), vazias: Object.keys(n).filter(p => +p > 1 && !n[p]).map(Number), ruins: l.filter(x => /undefined|NaN|\[object|null\b|\{\w+\}|  ,|,,|\.\.(?!\.)/.test(x.t) && !/\.{4}/.test(x.t)).map(x => `p${x.p}: ${x.t}`) }; }
