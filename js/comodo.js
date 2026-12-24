// Cômodo por medidas: a pessoa digita ou mede a largura e o comprimento (por dentro) e o app desenha as quatro paredes,
// encostadas no que já existe. Aqui ficam a geometria (onde o cômodo cabe e que paredes faltam) e a janela.
// Quem muda o desenho é o croqui.js.
//
// Cada lugar tem um referencial próprio: O = canto de partida, no eixo da parede em que o cômodo encosta; u = ao longo dela;
// n = para dentro do cômodo novo. Um ponto é (s, t): s ao longo de u e t ao longo de n.
// ctx = { ps: [{ a: [x1, y1, x2, y2], e, o }], salas: [{ P, nome }], k: unidades por metro, esp: espessura padrão (m), vazio: [x, y] do primeiro cômodo }

import { lerNum } from './numero.js';
import { podeFechar } from './seguro.js';

const MIN = 8;        // trecho menor que isto (unidades) não vira parede nova: a vizinha se estica até o canto
const ENC = 0.12;     // paredes paralelas a menos de 12 cm são a mesma parede
const FOLGA = 0.15;   // o miolo do cômodo novo, sem esta borda, não passa por cima de outro ambiente

const prod = (x, y, u) => x * u[0] + y * u[1];
const deitada = u => Math.abs(u[0]) >= Math.abs(u[1]) - 1e-6;
export const dentroDe = (P, x, y) => { let d = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) d = !d; return d; };

// O que falta desenhar para o cômodo ficar fechado neste lugar.
// g = { O, u, n, w, d, fixo, viz }: w = medida ao longo da parede, d = medida para dentro. aberto = sem parede entre ele e o vizinho; mesmo = é outro trecho do próprio vizinho.
export function encaixe({ ps, k, esp }, g, aberto = false, mesmo = false) {
  const { O, u, n, w, d, fixo } = g, h0 = esp * k / 2, tol = ENC * k;
  const mundo = (s, t) => [O[0] + u[0] * s + n[0] * t, O[1] + u[1] * s + n[1] * t], local = (x, y) => [prod(x - O[0], y - O[1], u), prod(x - O[0], y - O[1], n)];
  const loc = ps.map(p => ({ p, A: local(p.a[0], p.a[1]), B: local(p.a[2], p.a[3]) }));
  // paredes que já existem ao lado: i = 0 (lado ao longo de u, nível em t) ou 1 (lado ao longo de n, nível em s)
  const perto = (i, nv, a, b) => loc.flatMap(({ p, A, B }) => {
    const j = 1 - i; if (Math.abs(A[j] - B[j]) > 1.5) return [];
    const lv = (A[j] + B[j]) / 2, p0 = Math.max(a, Math.min(A[i], B[i])), p1 = Math.min(b, Math.max(A[i], B[i]));
    return Math.abs(lv - nv) <= tol && p1 - p0 > MIN ? [{ p, lv, p0, p1, h: p.e * k / 2 }] : [];
  });
  // nível de um lado: o que a medida manda ou, se já houver ali uma parede que o acompanha, o dela
  const nivel = (i, alvo, a, b) => {
    const cs = perto(i, alvo(h0), a, b).map((c, _, t) => ({ ...c, q: t.filter(o => Math.abs(o.lv - c.lv) < 1.5).reduce((s, o) => s + o.p1 - o.p0, 0) })).sort((x, y) => y.q - x.q);
    const c = cs.find(o => o.q >= (b - a) / 2 || Math.abs(o.lv - alvo(o.h)) <= 0.02 * k); return c ? { lv: c.lv, h: c.h } : { lv: alvo(h0), h: h0 };
  };
  // o lado inteiro, em trechos: paredes que já existem e as que faltam (solto = o nível pode acompanhar a parede vizinha)
  const lado = (i, nv, a, b, solto) => {
    const cs = [], r = []; let x = a;
    perto(i, nv, a, b).sort((p, q) => Math.abs(p.lv - nv) - Math.abs(q.lv - nv) || (q.p1 - q.p0) - (p.p1 - p.p0)).forEach(c => {
      let r2 = [[c.p0, c.p1]]; cs.forEach(o => { r2 = r2.flatMap(([p, q]) => (o.p1 <= p || o.p0 >= q ? [[p, q]] : [[p, o.p0], [o.p1, q]])); });
      r2.forEach(([p, q]) => { if (q - p > MIN) cs.push({ ...c, p0: p, p1: q }); });
    });
    [...cs.sort((p, q) => p.p0 - q.p0), null].forEach(c => { const ate = c ? c.p0 : b; if (ate - x > 0.4) r.push({ novo: true, p0: x, p1: ate, lv: nv }); if (c) { r.push(c); x = c.p1; } });
    r.forEach((q, j) => {
      if (!q.novo) return; const ant = r[j - 1], seg = r[j + 1], viz = [ant, seg].filter(o => o && !o.novo);
      if (q.p1 - q.p0 < MIN && viz[0]?.p.o) { q.estica = ant === viz[0] ? { p: ant.p, de: ant.p1, para: q.p1 } : { p: seg.p, de: seg.p0, para: q.p0 }; q.lv = viz[0].lv; }
      else if (solto) { const v = viz.filter(o => Math.abs(o.lv - q.lv) < MIN).sort((p, o) => (o.p1 - o.p0) - (p.p1 - p.p0))[0]; if (v) q.lv = v.lv; }
    });
    return r;
  };
  const ult = r => r[r.length - 1], hN = Math.max(0, ...perto(0, 0, 0, w * k).filter(c => Math.abs(c.lv) < 1.5).map(c => c.h)) || h0;
  const ini = fixo ? { lv: 0, h: h0 } : nivel(1, () => 0, hN, hN + d * k), s0 = ini.lv, s1 = fixo ? fixo.s1 : nivel(1, h => s0 + ini.h + w * k + h, hN, hN + d * k).lv;
  // aberto: trechos da parede do vizinho que saem. Se ela sai inteira, a medida começa no limite do vizinho; se sobra parede, a medida continua de parede a parede
  const doViz = c => !!c.p.o && Math.abs(c.lv) < 1.5 && !!g.viz && dentroDe(g.viz.P, ...mundo((c.p0 + c.p1) / 2, -0.3 * k)), sai = aberto ? perto(0, 0, s0, s1).filter(doViz) : [];
  const total = sai.length > 0 && sai.reduce((s, c) => s + c.p1 - c.p0, 0) > s1 - s0 - 2 * MIN, t0 = total ? -hN : hN, t1 = fixo ? fixo.t1 : nivel(0, h => t0 + d * k + h, s0, s1).lv;
  let I = lado(1, s0, 0, t1, true), F = lado(1, s1, 0, t1); const N = lado(0, 0, I[0].lv, F[0].lv, true), T = lado(0, t1, ult(I).lv, ult(F).lv);
  I = lado(1, s0, N[0].lv, T[0].lv, true); F = lado(1, s1, ult(N).lv, ult(T).lv);

  const novas = [], estica = [], tira = [], par = (i, lv, a, b) => (i ? [...mundo(lv, a), ...mundo(lv, b)] : [...mundo(a, lv), ...mundo(b, lv)]);
  // já existe parede atravessada ligando dois níveis no ponto x?
  const ligado = (i, x, la, lb) => loc.some(({ A, B }) => Math.abs(A[i] - x) < 2 && Math.abs(B[i] - x) < 2 && Math.min(A[1 - i], B[1 - i]) <= Math.min(la, lb) + 1 && Math.max(A[1 - i], B[1 - i]) >= Math.max(la, lb) - 1);
  [[1, I], [1, F], [0, N], [0, T]].forEach(([i, r]) => r.forEach((q, j) => {
    if (q.estica) { const { p, de, para } = q.estica, A = local(p.a[0], p.a[1]); estica.push({ p, j: Math.abs(A[i] - de) < 1 ? 0 : 1, x: mundo(...(i ? [q.lv, para] : [para, q.lv])) }); }
    else if (q.novo) novas.push(par(i, q.lv, q.p0, q.p1));
    const o = r[j + 1]; if (o && Math.abs(o.lv - q.lv) > 0.5 && !ligado(i, q.p1, q.lv, o.lv)) novas.push(par(1 - i, q.p1, q.lv, o.lv));
  }));
  // sem parede entre os dois: tira o trecho em comum e deixa uma linha de divisão na face do vizinho, que é até onde ele foi medido
  let div = null;
  if (aberto) {
    const cs = N.filter(c => !c.novo && doViz(c)); cs.forEach(c => tira.push({ p: c.p, a: mundo(c.p0, c.lv), b: mundo(c.p1, c.lv) }));
    if (cs.length) {
      const a = cs[0].p0, b = ult(cs).p1, ponta = x => { if (!ligado(0, x, 0, -hN)) novas.push([...mundo(x, 0), ...mundo(x, -hN)]); }; if (hN > 0.5 && !mesmo) { ponta(a); ponta(b); }
      div = [...mundo(a, -hN), ...mundo(b, -hN)];
    }
  }
  const q = [[I[0].lv, N[0].lv], [F[0].lv, ult(N).lv], [ult(F).lv, ult(T).lv], [ult(I).lv, T[0].lv]];
  return { novas, estica, tira, div, cantos: q.map(p => mundo(...p)), limite: total ? [mundo(q[0][0], -hN), mundo(q[1][0], -hN)] : null, s0, s1, t1, mundo, loc,
    centro: mundo((q[0][0] + q[1][0]) / 2, (t0 + t1) / 2), contato: [I, F, N, T].flat().reduce((s, c) => s + (c.novo ? 0 : c.p1 - c.p0), 0) };
}
// o miolo do cômodo novo está livre? 'dentro' = cabe dentro de um espaço fechado que ainda não tem nome
function cabe({ salas, k }, e) {
  const f = (a, b) => { const m = Math.min(FOLGA * k, Math.abs(b - a) * 0.3); return [a + m, b - m]; }, [a, b] = f(e.s0, e.s1), [c, d] = f(0, e.t1), pts = [];
  if (b <= a || d <= c) return false;
  for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) pts.push(e.mundo(a + (b - a) * i / 8, c + (d - c) * j / 8));
  let r = 'fora';
  for (const s of salas) { const q = pts.filter(p => dentroDe(s.P, ...p)).length; if (!q) continue; if (s.nome || q < pts.length) return false; r = 'dentro'; }
  // nenhuma parede solta atravessa o miolo
  const corta = ({ A, B }) => { let p = 0, q = 1; for (const [x, dx, m, M] of [[A[0], B[0] - A[0], a, b], [A[1], B[1] - A[1], c, d]]) { if (Math.abs(dx) < 1e-6) { if (x < m || x > M) return false; continue; } const u = (m - x) / dx, v = (M - x) / dx; p = Math.max(p, Math.min(u, v)); q = Math.min(q, Math.max(u, v)); } return q - p > 1e-3; };
  return e.loc.some(corta) ? false : r;
}
// Lugares em que um cômodo de l × c (m, por dentro) cabe, do mais provável ao menos provável.
// l = medida na horizontal da planta; c = na vertical. ref = { P } (contorno do ambiente ao lado) ou { a } (parede escolhida)
export function lugares(ctx, l, c, ref = null) {
  const { ps, salas, k, esp } = ctx, out = [], onde = (x, y) => salas.find(s => dentroDe(s.P, x, y)) || null;
  if (!ps.length) { const g = { O: ctx.vazio, u: [1, 0], n: [0, 1], w: l, d: c, primeiro: true }; return [{ ...g, e: encaixe(ctx, g) }]; }
  const poe = (g, livre) => {
    const e = encaixe(ctx, g), q = livre || cabe(ctx, e); if (!q) return; const x = { ...g, e, dentro: q === 'dentro' };
    const i = out.findIndex(o => Math.hypot(o.e.centro[0] - e.centro[0], o.e.centro[1] - e.centro[1]) < 4); if (i < 0) out.push(x); else if (e.contato > out[i].e.contato + 1) out[i] = x;
  };
  // espaço já fechado e sem nome com estas medidas: o corredor que sobrou entre os outros ou um cômodo desenhado à mão
  salas.filter(s => !s.nome).forEach(({ P }) => {
    let u = [1, 0], bl = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L > bl) { bl = L; u = [(q[0] - p[0]) / L, (q[1] - p[1]) / L]; } });
    if (!deitada(u)) u = [u[1], -u[0]]; if (u[0] < 0) u = [-u[0], -u[1]]; const n = [-u[1], u[0]], xs = P.map(p => prod(...p, u)), ys = P.map(p => prod(...p, n)), x0 = Math.min(...xs), y0 = Math.min(...ys), s1 = Math.max(...xs) - x0, t1 = Math.max(...ys) - y0;
    let ar = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; ar += p[0] * q[1] - q[0] * p[1]; });
    if (Math.abs(ar) / 2 < 0.9 * s1 * t1 || Math.abs(s1 / k - esp - l) > 0.3 || Math.abs(t1 / k - esp - c) > 0.3) return;
    poe({ O: [u[0] * x0 + n[0] * y0, u[1] * x0 + n[1] * y0], u, n, w: l, d: c, fixo: { s1, t1 }, viz: null }, 'fora');
  });
  // paredes com o outro lado livre: o cômodo encosta numa ponta ou na outra
  const fs = [];
  ps.forEach(({ a: [x1, y1, x2, y2] }) => {
    const L = Math.hypot(x2 - x1, y2 - y1); if (L < MIN) return; let u = [(x2 - x1) / L, (y2 - y1) / L]; if (deitada(u) ? u[0] < 0 : u[1] < 0) u = [-u[0], -u[1]];
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, p = [prod(x1, y1, u), prod(x2, y2, u)];
    [1, -1].forEach(s => {
      const n = [-u[1] * s, u[0] * s], f = 0.3 * k, la = onde(mx + n[0] * f, my + n[1] * f); if (la?.nome) return;
      fs.push({ u, n, nv: prod(x1, y1, n), s0: Math.min(...p), s1: Math.max(...p), viz: onde(mx - n[0] * f, my - n[1] * f), la, L });
    });
  });
  for (let mudou = true; mudou;) {   // junta os trechos seguidos da mesma parede
    mudou = false;
    for (let i = 0; i < fs.length && !mudou; i++) for (let j = i + 1; j < fs.length; j++) {
      const p = fs[i], q = fs[j]; if (p.la !== q.la || p.n[0] * q.n[0] + p.n[1] * q.n[1] < 0.999 || Math.abs(p.nv - q.nv) > 1.5 || p.s0 > q.s1 + MIN || q.s0 > p.s1 + MIN) continue;
      fs[i] = { ...(p.L >= q.L ? p : q), s0: Math.min(p.s0, q.s0), s1: Math.max(p.s1, q.s1), L: Math.max(p.L, q.L) }; fs.splice(j, 1); mudou = true; break;
    }
  }
  fs.forEach(f => [[f.s0, 1], [f.s1, -1]].forEach(([s, m]) => {
    const h = deitada(f.u); poe({ O: [f.u[0] * s + f.n[0] * f.nv, f.u[1] * s + f.n[1] * f.nv], u: [f.u[0] * m, f.u[1] * m], n: f.n, w: h ? l : c, d: h ? c : l, viz: f.viz, faixa: f });
  }));
  const xs = ps.flatMap(p => [p.a[0], p.a[2]]), ys = ps.flatMap(p => [p.a[1], p.a[3]]), rc = ref?.P ? ref.P.reduce((s, p) => [s[0] + p[0] / ref.P.length, s[1] + p[1] / ref.P.length], [0, 0]) : ref?.a ? [(ref.a[0] + ref.a[2]) / 2, (ref.a[1] + ref.a[3]) / 2] : [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
  const naParede = ({ faixa: f }) => { const s = prod(...rc, f.u); return Math.abs(prod(...rc, f.n) - f.nv) < 2 && s > f.s0 && s < f.s1; }, toca = g => (ref?.P ? g.viz?.P === ref.P : ref?.a && g.faixa ? naParede(g) : false);
  const lado = ({ n }) => (n[0] > 0.7 ? 0 : n[1] > 0.7 ? 1 : n[0] < -0.7 ? 2 : 3), nota = g => (g.fixo ? -1e6 : 0) + (g.dentro ? 1e6 : 0) + (toca(g) ? 0 : 1e5 + Math.hypot(g.e.centro[0] - rc[0], g.e.centro[1] - rc[1])) + lado(g) * 10 + (g.u[0] + g.u[1] > 0 ? 0 : 1);
  out.sort((p, q) => nota(p) - nota(q));
  const g = { O: [Math.max(...xs) + 1.2 * k, Math.min(...ys)], u: [1, 0], n: [0, 1], w: l, d: c, solto: true, viz: null }; return [...out, { ...g, e: encaixe(ctx, g) }];
}
// onde o cômodo está, em palavras
export function dizer(g) {
  if (g.primeiro) return 'Primeiro cômodo do croqui.'; if (g.fixo) return 'No espaço que já está fechado no desenho, com estas medidas.'; if (g.solto) return 'Separado dos outros cômodos.';
  const [x, y] = g.n, q = g.viz?.nome || 'o que já foi desenhado', onde = x > 0.7 ? 'À direita de' : x < -0.7 ? 'À esquerda de' : y > 0 ? 'Abaixo de' : 'Acima de';
  return `${onde} ${q}, alinhado ${deitada(g.u) ? (g.u[0] > 0 ? 'à esquerda' : 'à direita') : g.u[1] > 0 ? 'em cima' : 'embaixo'}.`;
}

const fmt = v => v.toFixed(2).replace('.', ','), limpo = s => String(s ?? '').replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
// medida em metros; a partir de 50 a pessoa digitou em centímetros
export const metros = s => { const v = lerNum(s); return v > 0 ? (v >= 50 ? v / 100 : v) : null; };
const NOMES = ['Sala', 'Cozinha', 'Dormitório 1', 'Dormitório 2', 'Suíte', 'Banheiro social', 'Banheiro da suíte', 'Lavabo', 'Corredor', 'Área de serviço', 'Varanda', 'Garagem', 'Depósito'];

// Janela. ambs = ambientes do laudo ([] no croqui avulso); feitos = ids que já estão no desenho; id = ambiente escolhido ao abrir.
// receber(f) entrega as medidas da trena à janela. Devolve { amb, nome, l, c, pd, lugar, aberto } ou null.
export function pedirComodo({ ambs = [], feitos = new Set(), ctx, ref = null, id = null, trena = null, receber = () => {} }) {
  return new Promise(ok => {
    const d = document.createElement('div'); d.className = 'modal'; d.style.zIndex = 70;
    const campo = (k, rot) => `<label class="fld dim"><span>${rot}</span><input data-cm="${k}" data-un="m" inputmode="decimal" autocomplete="off" placeholder="m"></label>`;
    d.innerHTML = `<div class="caixa cm-jan"><h2>Cômodo por medidas</h2>
      ${ambs.length ? `<label class="fld"><span>Ambiente</span><select id="cma">${ambs.map(a => `<option value="${limpo(a.id)}">${limpo(a.nome)}${feitos.has(a.id) ? ' (já está no croqui)' : ''}</option>`).join('')}<option value="*">Outro nome</option></select></label>` : ''}
      <label class="fld" id="cmnl"><span>Nome do cômodo</span><input id="cmn" list="cmns" maxlength="40" placeholder="ex.: Sala" autocomplete="off"></label><datalist id="cmns">${NOMES.map(n => `<option value="${n}">`).join('')}</datalist>
      <div class="dim-grid cm-med">${campo('l', 'Largura')}${campo('c', 'Comprimento')}${ambs.length ? campo('pd', 'Pé-direito') : ''}</div>
      <p class="mini">Em metros, por dentro.${ambs.length ? ' O pé-direito é opcional.' : ''}</p>${trena?.barra?.() || ''}
      <div id="cmo" hidden><canvas id="cmv" role="img"></canvas><p class="mini" id="cmd" role="status"></p>
        <div class="sel-bar"><button type="button" id="cmt">Outro lugar</button><button type="button" id="cmg" title="Trocar a largura com o comprimento">Virar 90°</button></div>
        <label class="chk" id="cmab"><input type="checkbox"> <span></span></label></div>
      <p class="mini cm-err" id="cme" role="alert"></p>
      <div class="mbot"><button type="button" class="btn sec" data-r="0">Cancelar</button><button type="button" class="btn prim" data-r="1">Desenhar</button></div></div>`;
    document.body.appendChild(d);
    const $ = s => d.querySelector(s), sel = $('#cma'), nm = $('#cmn'), cp = k => d.querySelector(`[data-cm="${k}"]`), cv = $('#cmv'), ab = $('#cmab input');
    let ls = [], at = 0, preso = null, alvo = 'l', lv = null, abEscolhido = null;
    if (sel) sel.value = (id && ambs.some(a => a.id === id) ? id : ambs.find(a => !feitos.has(a.id))?.id) || '*';
    const amb = () => (sel && sel.value !== '*' ? ambs.find(a => a.id === sel.value) : null), nome = () => amb()?.nome || nm.value.trim();
    const marca = () => d.querySelectorAll('[data-cm]').forEach(i => i.classList.toggle('alvo', !!trena?.conectada?.() && i.dataset.cm === alvo));
    // ambiente do laudo que já tem as medidas anotadas: elas entram sozinhas (o segundo trecho de um ambiente em L começa vazio)
    const puxa = () => { const a = amb(); $('#cmnl').hidden = !!a; if (cp('pd')) cp('pd').closest('label').hidden = !a; const m = (a && !feitos.has(a.id) && a.med) || {}; ['l', 'c'].forEach(k => { cp(k).value = m[k] || ''; }); if (cp('pd')) cp('pd').value = a?.med?.pd || ''; alvo = !cp('l').value ? 'l' : !cp('c').value ? 'c' : 'l'; abEscolhido = null; lugar(true); marca(); };
    const inicial = () => [cp('l').value, cp('c').value, cp('pd')?.value || '', nm.value].join('|');
    // procura os lugares outra vez; o escolhido continua o mesmo quando só a medida muda
    function lugar(novo) {
      const l = metros(cp('l').value), c = metros(cp('c').value); $('#cme').textContent = ''; if (!l || !c || l > 50 || c > 50 || l < 0.2 || c < 0.2) { ls = []; $('#cmo').hidden = true; return; }
      const era = novo ? null : ls[at]; ls = lugares(ctx, l, c, ref); at = 0;
      if (era) { const i = ls.findIndex(g => !g.fixo === !era.fixo && !g.solto === !era.solto && Math.hypot(g.O[0] - era.O[0], g.O[1] - era.O[1]) < 3 && prod(...g.u, era.u) > 0.9 && prod(...g.n, era.n) > 0.9); if (i >= 0 && preso) at = i; }
      $('#cmo').hidden = !!ls[0].primeiro; pinta();
    }
    function pinta() {
      const g = ls[at]; if (!g || g.primeiro) return; const a = amb(), mesmo = a && g.viz?.id === a.id, podeAbrir = !!g.viz && !g.fixo;
      $('#cmab').hidden = !podeAbrir; ab.checked = podeAbrir && (abEscolhido ?? !!mesmo); $('#cmab span').textContent = mesmo ? `Continuação de ${g.viz.nome}, sem parede no meio (ambiente em L)` : `Sem parede entre ${nome() || 'ele'} e ${g.viz?.nome || 'o vizinho'}`;
      $('#cmd').textContent = `${dizer(g)}${ls.length > 1 ? ' Para mudar, toque no desenho.' : ''}`; $('#cmt').hidden = ls.length < 2;
      const W = cv.clientWidth || 300, H = 190, dpr = Math.min(3, devicePixelRatio || 1); cv.width = W * dpr; cv.height = H * dpr; cv.style.height = `${H}px`;
      // o que já existe, o cômodo novo e uma folga em volta, para dar lugar ao toque
      const e = encaixe(ctx, g, ab.checked, !!mesmo), q = [...ctx.ps.flatMap(p => [[p.a[0], p.a[1]], [p.a[2], p.a[3]]]), ...e.cantos], mg = 0.7 * ctx.k, x0 = Math.min(...q.map(p => p[0])) - mg, x1 = Math.max(...q.map(p => p[0])) + mg, y0 = Math.min(...q.map(p => p[1])) - mg, y1 = Math.max(...q.map(p => p[1])) + mg;
      const z = Math.min(W / (x1 - x0), H / (y1 - y0)), ox = (W - (x1 - x0) * z) / 2 - x0 * z, oy = (H - (y1 - y0) * z) / 2 - y0 * z, c = cv.getContext('2d'), X = p => [p[0] * z + ox, p[1] * z + oy]; lv = { z, ox, oy };
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H); c.lineCap = 'round'; c.lineJoin = 'round'; c.textAlign = 'center'; c.textBaseline = 'middle';
      const area = (P, cor) => { c.beginPath(); P.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](...X(p))); c.closePath(); c.fillStyle = cor; c.fill(); };
      // o nome encurta para caber dentro do cômodo; a medida só entra inteira
      const texto = (s, P, cor, y = 0, corta = true) => { const xs = P.map(p => X(p)[0]), ys = P.map(p => X(p)[1]), w = Math.max(...xs) - Math.min(...xs) - 6, h = Math.max(...ys) - Math.min(...ys); let t = String(s); c.font = '600 12px Mont, Arial, sans-serif'; while (corta && t.length > 2 && c.measureText(t).width > w) t = `${t.slice(0, -2).trimEnd()}…`; if (h > 13 && t.length > 2 && c.measureText(t).width <= w) { c.fillStyle = cor; c.fillText(t, (Math.max(...xs) + Math.min(...xs)) / 2, (Math.max(...ys) + Math.min(...ys)) / 2 + y); } };
      ctx.salas.forEach(s => area(s.P, s.nome ? '#EFE8DF' : '#FAF7F2')); c.strokeStyle = '#6B5E57'; c.lineWidth = Math.max(1.5, ctx.esp * ctx.k * z); c.beginPath(); ctx.ps.forEach(p => { c.moveTo(...X([p.a[0], p.a[1]])); c.lineTo(...X([p.a[2], p.a[3]])); }); c.stroke();
      e.tira.forEach(({ a, b }) => { const w = c.lineWidth; c.beginPath(); c.moveTo(...X(a)); c.lineTo(...X(b)); c.strokeStyle = '#fff'; c.lineWidth = w + 2; c.stroke(); c.strokeStyle = '#B15C34'; c.lineWidth = 1.5; c.setLineDash([5, 5]); c.stroke(); c.setLineDash([]); c.lineWidth = w; });
      ctx.salas.forEach(s => { if (s.nome) texto(s.nome, s.P, '#6B5E57'); });
      area(e.cantos, 'rgba(177,92,52,.28)'); c.strokeStyle = '#B15C34'; c.lineWidth = Math.max(2.5, ctx.esp * ctx.k * z); c.beginPath(); e.novas.forEach(p => { c.moveTo(...X([p[0], p[1]])); c.lineTo(...X([p[2], p[3]])); }); c.stroke();
      const alto = Math.abs(X(e.cantos[2])[1] - X(e.cantos[0])[1]) > 34, m = `${cp('l').value.trim()} × ${cp('c').value.trim()}`; if (nome()) texto(nome(), e.cantos, '#7A3A1C', alto ? -8 : 0); if (alto || !nome()) texto(m, e.cantos, '#7A3A1C', nome() ? 8 : 0, false);
      cv.setAttribute('aria-label', dizer(g));
    }
    cv.onclick = ev => {   // toque: o lugar com o centro mais perto do dedo
      const r = cv.getBoundingClientRect(), x = (ev.clientX - r.left - lv.ox) / lv.z, y = (ev.clientY - r.top - lv.oy) / lv.z; let b = at, bd = 1e9;
      ls.forEach((g, i) => { if (g.solto) return; const f = Math.hypot(g.e.centro[0] - x, g.e.centro[1] - y) + (dentroDe(g.e.cantos, x, y) ? 0 : 200); if (f < bd) { bd = f; b = i; } }); at = b; preso = true; abEscolhido = null; pinta();
    };
    $('#cmt').onclick = () => { at = (at + 1) % ls.length; preso = true; abEscolhido = null; pinta(); };
    $('#cmg').onclick = () => { const x = cp('l').value; cp('l').value = cp('c').value; cp('c').value = x; lugar(); };
    ab.onchange = () => { abEscolhido = ab.checked; pinta(); };
    if (sel) sel.onchange = puxa; nm.oninput = pinta;
    d.querySelectorAll('[data-cm]').forEach(i => {
      i.oninput = () => lugar(); i.onfocus = () => { alvo = i.dataset.cm; marca(); }; i.onchange = () => { const v = metros(i.value); if (v) i.value = fmt(v); lugar(); };
      i.onkeydown = e => { if (e.key !== 'Enter') return; e.preventDefault(); const s = { l: 'c', c: '' }[i.dataset.cm]; if (s && !cp(s).value) cp(s).focus(); else fim(true); };
    });
    // a trena preenche a largura, depois o comprimento e o pé-direito
    receber(v => { const i = cp(alvo); i.value = fmt(v); navigator.vibrate?.(60); lugar(); alvo = { l: 'c', c: cp('pd') && amb() ? 'pd' : 'c', pd: 'pd' }[alvo]; if (d.contains(document.activeElement) && document.activeElement.dataset?.cm) document.activeElement.blur(); marca(); });
    const relogio = setInterval(marca, 1500);   // a trena pode conectar com a janela aberta
    const fechar = r => { receber(null); clearInterval(relogio); d.remove(); ok(r); };
    const fim = async sim => {
      if (!sim) { if (await podeFechar(inicial() === era ? '' : inicial(), '')) fechar(null); return; }
      const l = metros(cp('l').value), c = metros(cp('c').value), pd = cp('pd') && amb() ? metros(cp('pd').value) : null;
      if (!l || !c) { $('#cme').textContent = 'Informe a largura e o comprimento.'; cp(l ? 'c' : 'l').focus(); return; } if (Math.min(l, c) < 0.2 || Math.max(l, c) > 50) { $('#cme').textContent = 'Confira as medidas: o cômodo vai de 0,20 m a 50 m.'; return; }
      fechar({ amb: amb()?.id || null, nome: amb() ? '' : nm.value.trim(), l, c, pd, lugar: ls[at], aberto: !$('#cmab').hidden && !ls[at].primeiro && ab.checked });
    };
    d.querySelectorAll('[data-r]').forEach(b => { b.onclick = () => fim(b.dataset.r === '1'); });
    puxa(); const era = inicial(); if (!trena?.conectada?.()) setTimeout(() => (amb() || !d.isConnected ? cp('l') : nm).focus(), 60);
  });
}
