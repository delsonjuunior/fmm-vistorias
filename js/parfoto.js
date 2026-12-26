// Par de foto normal e térmica do mesmo ponto. A térmica fica guardada dentro da normal (f.term): o par tem um número e uma legenda, e anda junto na lista.
// f.orig: { n: nome do arquivo na câmera, s: segundos, d: [largura, altura] }, lido quando a foto entra. Só serve para o app achar os pares; quem confirma é a pessoa.
const cheio = s => String(s ?? '').trim() !== '';


// ---------- achar os pares ----------
// Câmeras térmicas gravam duas imagens: o mesmo número com letras diferentes (0001X e 0001Y, 0012_T e 0012_W), ou números seguidos (IR_0553 e DC_0554)
const TERM = /^(ir|iv|term|termo|termic[ao]?|therm|thermal|infra|infrared)$/, NORM = /^(dc|dv|vl|vis|visual|visible|visivel|tv|rgb|photo|foto|normal|digital)$/, FIM_T = /^[tx]$/, FIM_N = /^[wvy]$/;
export function lerNome(n) {
  const p = String(n || '').replace(/\.[a-z0-9]{2,5}$/i, '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().match(/[a-z]+|\d+/g) || [], letras = p.filter(x => /[a-z]/.test(x)), nums = p.filter(x => /\d/.test(x)), u = letras.length && p.at(-1) === letras.at(-1) ? letras.at(-1) : '';
  return { nums: nums.join('-'), ult: nums.length ? Number(nums.at(-1)) : NaN, letras: letras.join('-'), c: letras.some(x => TERM.test(x)) || FIM_T.test(u) ? 't' : letras.some(x => NORM.test(x)) || FIM_N.test(u) ? 'n' : '' };
}
const pontos = f => (f.orig?.d ? f.orig.d[0] * f.orig.d[1] : 0), quando = f => (f.em && Number.isFinite(f.orig?.s) ? Date.parse(`${f.em}:${String(f.orig.s).padStart(2, '0')}`) / 1000 : NaN);
const PEQUENA = 1.4e6, PERTO = 10;   // a térmica tem poucos pontos (em geral, até 1280 × 960); as duas saem com poucos segundos de diferença
const menor = (p, q) => pontos(p) > 0 && pontos(p) <= PEQUENA && pontos(q) > pontos(p) * 1.5, peloTamanho = (f, g) => (menor(f, g) ? 'a' : menor(g, f) ? 'b' : ''), peloNome = (x, y) => (x.c === y.c ? '' : x.c === 't' || y.c === 'n' ? 'a' : 'b');
// das duas, a segunda é a térmica? Pelo nome, depois pelo tamanho; sem pista, vale a ordem em que a pessoa escolheu
export const naOrdem = (f, g) => ((peloNome(lerNome(f.orig?.n), lerNome(g.orig?.n)) || peloTamanho(f, g)) === 'a' ? [g.id, f.id] : [f.id, g.id]);
function casam(a, b) {
  const x = a.nm, y = b.nm, tam = peloTamanho(a.f, b.f), cod = peloNome(x, y), t = cod || tam, s = Math.abs(quando(a.f) - quando(b.f)); if (!t || s > 600) return null;
  const peso = x.nums.length > 2 && x.nums === y.nums && x.letras !== y.letras ? 1 : x.c && y.c && cod && Math.abs(x.ult - y.ult) === 1 ? 2 : tam && s <= PERTO ? 3 + s / 100 : 0;
  return peso ? { peso, par: t === 'a' ? [b.f.id, a.f.id] : [a.f.id, b.f.id] } : null;
}
// l: lista de fotos. Devolve [[normal, térmica], …], com os códigos. Foto que já está num par fica de fora
export function acharPares(l) {
  const s = (l || []).filter(f => !f.term && f.orig).map(f => ({ f, nm: lerNome(f.orig.n) })), c = [], foi = new Set();
  s.forEach((a, i) => s.slice(i + 1).forEach(b => { const r = casam(a, b); if (r) c.push(r); }));
  const pos = p => (l || []).findIndex(f => f.id === p[0]);
  return c.sort((a, b) => a.peso - b.peso).flatMap(({ par }) => (par.some(x => foi.has(x)) ? [] : (par.forEach(x => foi.add(x)), [par]))).sort((a, b) => pos(a) - pos(b));
}

// ---------- juntar, separar e trocar os lados ----------
// Devolve a função que desfaz, ou null. O par vai para o fim da lista: no documento ele ocupa a largura toda, e as outras fotos ficam juntas, em grade.
// Se só a térmica tinha legenda, ela passa a ser a do par
export function juntar(l, idN, idT) {
  const k = l.findIndex(f => f.id === idN), i = l.findIndex(f => f.id === idT), n = l[k], t = l[i]; if (!n || !t || n === t || n.term || t.term) return null;
  const an = { ...n }, at = { ...t }, { forn, fornQ, fornEm, ...resto } = t; [k, i].sort((a, b) => b - a).forEach(x => l.splice(x, 1)); l.push(n);
  if (!cheio(n.leg) && cheio(t.leg)) { n.leg = t.leg; resto.leg = ''; }
  if (forn && !n.forn) { n.forn = forn; if (fornQ) n.fornQ = fornQ; if (fornEm) n.fornEm = fornEm; }
  n.term = resto;
  return w => { const p = w ? w.findIndex(f => f.id === idN && f.term?.id === idT) : -1; if (p < 0) return false; w.splice(p, 1); [[k, an], [i, at]].sort((a, b) => a[0] - b[0]).forEach(([x, f]) => w.splice(Math.min(x, w.length), 0, f)); return true; };
}
export function separar(l, id) {
  const i = l.findIndex(f => f.id === id), f = l[i]; if (!f?.term) return false; const t = f.term; delete f.term;
  l.splice(i + 1, 0, { leg: '', ...t, ...Object.fromEntries(['forn', 'fornQ', 'fornEm'].filter(k => f[k]).map(k => [k, f[k]])) }); return true;
}
const IMAGEM = ['id', 'vis', 'anot', 'enqId', 'enq', 'em', 'gps', 'orig'];
export function trocarLados(f) { const t = f?.term; if (!t) return; for (const k of IMAGEM) { const a = f[k], b = t[k]; if (b === undefined) delete f[k]; else f[k] = b; if (a === undefined) delete t[k]; else t[k] = a; } }

// o que a legenda do par acrescenta: "Normal à esquerda, térmica à direita: ponto frio de 18 °C"
export const textoPar = f => (f?.term ? `Normal à esquerda, térmica à direita${cheio(f.term.leg) ? `: ${String(f.term.leg).trim()}` : ''}` : '');
