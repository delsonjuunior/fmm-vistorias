// Juntar o que duas pessoas mudaram no mesmo registro. Só contas, sem tela e sem internet: o motor está em sinc.js.
const obj = x => !!x && typeof x === 'object' && !Array.isArray(x);
// igual no conteúdo, sem ligar para a ordem dos campos. Campo ausente e campo indefinido são a mesma coisa
export function igual(a, b) {
  if (a === b) return true; if (typeof a !== typeof b || a === null || b === null || typeof a !== 'object') return false; if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a)) return a.length === b.length && a.every((x, i) => igual(x, b[i]));
  const ka = Object.keys(a).filter(k => a[k] !== undefined), kb = Object.keys(b).filter(k => b[k] !== undefined); return ka.length === kb.length && ka.every(k => igual(a[k], b[k]));
}
export const temDado = b => !!b && b.d !== null && b.d !== undefined;   // a base conhece o conteúdo. Vazio, zero e "não" também são conteúdo
export const limpo = d => (d === undefined ? undefined : JSON.parse(JSON.stringify(d)));   // como o registro volta do banco

const porId = l => l.every(x => obj(x) && x.id !== undefined);
// base: como estava na última conversa · m: como está aqui · t: como está na conta · ganha: 'm' ou 't', quando os dois mudaram o mesmo campo. conf recebe esses casos
export function juntar3(base, m, t, ganha = 't', conf = [], cam = '') {
  if (igual(m, t) || igual(t, base)) return m; if (igual(m, base)) return t;
  if (cam === 'atualizadoEm') return String(m || '') > String(t || '') ? m : t;
  if (obj(m) && obj(t)) { const B = obj(base) ? base : {}, o = {}; for (const k of new Set([...Object.keys(t), ...Object.keys(m)])) { const r = juntar3(B[k], m[k], t[k], ganha, conf, cam ? `${cam}.${k}` : k); if (r !== undefined) o[k] = r; } return o; }
  if (Array.isArray(m) && Array.isArray(t)) {
    const A = Array.isArray(base) ? base : [];
    if (porId([...m, ...t, ...A])) {
      const M = new Map(m.map(x => [x.id, x])), T = new Set(t.map(x => x.id)), Z = new Map(A.map(x => [x.id, x])), out = [];
      for (const x of t) { if (M.has(x.id)) out.push(juntar3(Z.get(x.id), M.get(x.id), x, ganha, conf, `${cam}[${x.id}]`)); else if (!Z.has(x.id) || !igual(Z.get(x.id), x)) out.push(x); }   // o que saiu aqui e não mudou lá, sai
      for (const x of m) if (!T.has(x.id) && (!Z.has(x.id) || !igual(Z.get(x.id), x))) out.push(x); return out;
    }
    const n = A.length; if (m.length >= n && t.length >= n && A.every((x, i) => igual(x, m[i]) && igual(x, t[i]))) { const de = t.slice(n); return [...t, ...m.slice(n).filter(x => !de.some(y => igual(x, y)))]; }   // listas que só crescem, como o histórico
  }
  conf.push({ c: cam, m, t }); return ganha === 'm' ? m : t;
}
// dados da empresa sem base (a primeira ligação deste aparelho): vale o que está na conta, e daqui entra o que falta lá.
// p: o que vem de fábrica no app, que não é escolha de ninguém e por isso não muda a conta
export function juntarDados(m, t, p, fundo = false) {
  const nada = x => x === undefined || x === null || x === '' || (!fundo && x === 0) || (Array.isArray(x) && !x.length) || (obj(x) && !Object.keys(x).length);
  if (t === undefined) return m; if (nada(m) || igual(m, p)) return t; if (nada(t)) return m;
  if (Array.isArray(m) && Array.isArray(t) && porId([...m, ...t])) { const P = new Map((Array.isArray(p) ? p : []).map(x => [x.id, x])), M = new Map(m.map(x => [x.id, x])), T = new Set(t.map(x => x.id)); return [...t.map(x => (M.has(x.id) ? juntarDados(M.get(x.id), x, P.get(x.id), true) : x)), ...m.filter(x => !T.has(x.id) && !igual(x, P.get(x.id)))]; }
  if (obj(m) && obj(t)) { const o = { ...t }; for (const k of Object.keys(m)) o[k] = juntarDados(m[k], t[k], p?.[k], true); return limpo(o); } return t;
}
const quando = d => String(d?.atualizadoEm || d?.criadoEm || '');

// antes de ligar a conta, a mesma pessoa cadastrada em dois aparelhos ficou com códigos diferentes. Acha os pares: código daqui → código da conta
const so = t => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9@. ]/g, ' ').replace(/\s+/g, ' ').trim(), dig = t => String(t ?? '').replace(/\D/g, ''), pontas = t => { const p = so(t).split(' '); return p.length > 1 ? `${p[0]} ${p.at(-1)}` : ''; };
export const mesmaPessoa = (a, b) => (!!so(a.nome) && so(a.nome) === so(b.nome)) || (!!pontas(a.nome) && pontas(a.nome) === pontas(b.nome)) || (!!so(a.email) && so(a.email) === so(b.email)) || (dig(a.crea).length > 5 && dig(a.crea) === dig(b.crea));
export function casar(meus, conta, entra, uid) {
  const T = new Map(), semId = ({ id, ...x }) => x;
  for (const [k, m] of Object.entries(meus)) {
    const t = conta[k]; if (!Array.isArray(m) || !Array.isArray(t) || !porId([...m, ...t])) continue;
    for (const x of m) {
      const mesmo = t.find(z => z.id === x.id);
      if (k !== 'engenheiros') { const y = !mesmo && t.find(z => igual(semId(z), semId(x))); if (y) T.set(x.id, y.id); continue; }
      if (!so(x.nome) || (mesmo && mesmaPessoa(mesmo, x))) continue; const y = t.find(z => mesmaPessoa(z, x)); if (y) T.set(x.id, y.id); else if (mesmo && so(mesmo.nome)) T.set(x.id, entra ? uid() : '');   // o mesmo código para duas pessoas
    }
  } return T;
}
export const trocarIds = (o, T) => (typeof o === 'string' ? (T.has(o) ? T.get(o) : o) : Array.isArray(o) ? o.map(x => trocarIds(x, T)) : obj(o) ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, trocarIds(v, T)])) : o);

// L: o que há neste aparelho (nome → {g, i, d, st}) · B: a última conversa (nome → {g, i, v, d, ap, ants}) · veio: o que chegou (nome → {g, i, v, q, d | x})
// sumiu: nomes que a pessoa deixou de poder ver. Muda L e B no lugar e devolve o que gravar e tirar daqui.
// st e ap: o carimbo da versão que veio da conta. Se uma tela aberta gravar por cima a partir de um registro antigo, o carimbo dela não bate, e a mudança é refeita sobre a versão certa.
// deFabrica: os dados da empresa que vêm no app · soConta: os que esta pessoa não pode mudar
// relendo: as permissões mudaram, e a mesma versão pode ter chegado com ou sem os valores
export function receber(L, B, veio, sumiu = [], { deFabrica = {}, soConta = () => false, relendo = false } = {}) {
  const por = new Map(), tirar = new Map(), tirarBase = new Set(), base = new Set(), conf = [];
  const poe = (k, x) => { L.set(k, x); por.set(k, x); tirar.delete(k); }, some = k => { L.delete(k); por.delete(k); tirar.set(k, 1); }, soBase = (k, b) => { B.set(k, b); base.add(k); tirarBase.delete(k); }, semBase = k => { B.delete(k); base.delete(k); tirarBase.add(k); };
  for (const [k, l] of L) {
    const b = B.get(k); if (!temDado(b) || (l.st || 0) === (b.ap || 0)) continue;
    const a = (b.ants || []).find(x => (x.ap || 0) === (l.st || 0)); poe(k, { ...l, d: a ? juntar3(a.d, l.d, b.d, 'm') : l.d, st: b.ap || 0 });
  }
  for (const [k, x] of veio) {
    const b = B.get(k), l = L.get(k); if (b && b.v === x.v && (!relendo || x.x || igual(b.d, x.d))) continue; const ants = temDado(b) ? [{ ap: b.ap || 0, d: b.d }, ...(b.ants || [])].slice(0, 3) : [];
    if (x.x) {
      if (!l) semBase(k); else if (!b || igual(l.d, b.d)) { some(k); semBase(k); } else { soBase(k, { g: x.g, i: x.i, v: x.v, d: null, ap: l.st || 0 }); conf.push({ k, g: x.g, i: x.i, q: x.q, t: 'volta', ...(b.d === null && !b.v ? { o: 'copia' } : {}), d: l.d }); } continue;
    }
    if (!l) { if (temDado(b) && x.g !== 'laudos') conf.push({ k, g: x.g, i: x.i, q: x.q, t: 'ficou', d: x.d }); const st = x.g === 'empresa' ? 0 : x.v; poe(k, { g: x.g, i: x.i, d: x.d, st }); soBase(k, { g: x.g, i: x.i, v: x.v, d: x.d, ap: st, ants }); continue; }   // os dados da empresa não levam carimbo
    if (igual(l.d, x.d)) { soBase(k, { g: x.g, i: x.i, v: x.v, d: x.d, ap: l.st || 0, ants: b?.ants || [] }); continue; }
    if (!temDado(b)) {   // primeira vez deste registro aqui, ou excluído lá e trazido de volta
      const E = x.g === 'empresa', d = E ? (soConta(x.i) ? x.d : juntarDados(l.d, x.d, deFabrica[x.i])) : quando(l.d) > quando(x.d) ? l.d : x.d; if (!E && x.g !== 'laudos') conf.push({ k, g: x.g, i: x.i, q: x.q, t: 'versao', f: d === l.d ? 'm' : 't', d: d === l.d ? x.d : l.d }); if (igual(d, l.d)) { soBase(k, { g: x.g, i: x.i, v: x.v, d: x.d, ap: l.st || 0 }); continue; }
      poe(k, { g: x.g, i: x.i, d, st: E ? 0 : x.v }); soBase(k, { g: x.g, i: x.i, v: x.v, d: x.d, ap: E ? 0 : x.v, ants: [{ ap: l.st || 0, d: l.d }] }); continue;
    }
    const cs = [], d = juntar3(b.d, l.d, x.d, quando(l.d) > quando(x.d) ? 'm' : 't', cs), st = x.g === 'empresa' ? 0 : x.v; cs.forEach(c => conf.push({ k, g: x.g, i: x.i, q: x.q, t: 'campo', c: c.c, m: c.m, o: c.t, f: quando(l.d) > quando(x.d) ? 'm' : 't', d: x.d }));
    if (igual(d, l.d)) soBase(k, { g: x.g, i: x.i, v: x.v, d: x.d, ap: l.st || 0, ants }); else { poe(k, { g: x.g, i: x.i, d, st }); soBase(k, { g: x.g, i: x.i, v: x.v, d: x.d, ap: st, ants }); }
  }
  for (const k of sumiu) { if (veio.has(k) && !veio.get(k).x) continue; if (L.has(k)) some(k); semBase(k); }
  return { por, tirar, base, tirarBase, conf };
}
// o que falta mandar: o que é novo ou mudou aqui, e o que foi excluído aqui
export function falta(L, B, { negados = {}, mandaTirar = () => true } = {}) {
  const envia = [], tira = [];
  for (const [k, l] of L) { const b = B.get(k); if (temDado(b) && igual(l.d, b.d)) continue; if (negados[k] && igual(negados[k], l.d)) continue; envia.push({ g: l.g, i: l.i, v: b?.v || 0, d: l.d }); }
  for (const [k, b] of B) if (!L.has(k) && mandaTirar(b)) tira.push({ g: b.g, i: b.i, v: b.v, x: true });
  return { envia, tira };
}
// excluir muita coisa de uma vez costuma ser engano ou aparelho com problema: pergunta antes
export const demais = (tira, total) => tira.length > 20 || (tira.length > 4 && tira.length > total * 0.3);
// em partes que cabem num pedido
export function partes(l, n = 200, bytes = 800000) { const out = [[]]; let t = 0; for (const x of l) { const q = JSON.stringify(x).length; if (out.at(-1).length && (out.at(-1).length >= n || t + q > bytes)) { out.push([]); t = 0; } out.at(-1).push(x); t += q; } return out.filter(p => p.length); }
