// Ajuste das paredes pela medida real (só geometria, sem tela).
// As paredes viram uma rede de nós (cantos e encontros) e trechos. Uma medida informada move um nó, arrasta as paredes ligadas
// e respeita as medidas já confirmadas, as paredes que eram retas e os vãos de porta.

const TOL = 8;

// linhas: [[x1,y1,x2,y2], …] já partidas nos encontros; vao = maior vão de porta considerado (em unidades)
export function montarRede(linhas, vao = 320) {
  const nos = [], ar = [];
  const no = (x, y, criar = false, tol = TOL) => {
    let b = -1, bd = tol; nos.forEach((n, i) => { const d = Math.hypot(n[0] - x, n[1] - y); if (d < bd) { bd = d; b = i; } });
    if (b < 0 && criar) { nos.push([x, y]); b = nos.length - 1; } return b;
  };
  linhas.forEach((a, l) => { const i = no(a[0], a[1], true), j = no(a[2], a[3], true); if (i !== j) ar.push({ i, j, l }); });
  const dir = (p, q) => { const dx = nos[q][0] - nos[p][0], dy = nos[q][1] - nos[p][1], L = Math.hypot(dx, dy) || 1; return [dx / L, dy / L, L]; };
  // vãos (portas): ponta solta de parede com a continuação logo à frente
  const grau = nos.map(() => 0); ar.forEach(e => { grau[e.i]++; grau[e.j]++; });
  const virt = new Set(), vaos = [];
  ar.forEach(e => [[e.i, e.j], [e.j, e.i]].forEach(([p, q]) => {
    if (grau[q] !== 1) return;
    const [ux, uy] = dir(p, q); let b = -1, bt = vao;
    nos.forEach((n, k) => { if (k === p || k === q) return; const dx = n[0] - nos[q][0], dy = n[1] - nos[q][1], t = dx * ux + dy * uy; if (t > TOL && t < bt && Math.abs(-dx * uy + dy * ux) < 10) { bt = t; b = k; } });
    if (b < 0) return; const ch = Math.min(q, b) + '-' + Math.max(q, b);
    if (!virt.has(ch)) { virt.add(ch); vaos.push({ i: q, j: b, virt: true }); }
  }));
  ar.push(...vaos);
  // sequências retas: trechos alinhados um após o outro
  const viz = nos.map(() => []); ar.forEach((e, k) => { viz[e.i].push(k); viz[e.j].push(k); });
  const segue = (p, q, k) => { // quem continua depois de ir de p a q pelo trecho k
    const [ux, uy] = dir(p, q); let b = null, ba = 0.16;
    viz[q].forEach(m => { if (m === k) return; const o = ar[m].i === q ? ar[m].j : ar[m].i, [vx, vy] = dir(q, o), a = Math.acos(Math.max(-1, Math.min(1, ux * vx + uy * vy))); if (a < ba) { ba = a; b = [o, m]; } });
    return b;
  };
  const retas = [], vistas = new Set();
  ar.forEach((e, k) => {
    const ns = [e.i, e.j], ks = [k];
    for (let s; (s = segue(ns[ns.length - 2], ns[ns.length - 1], ks[ks.length - 1])) && !ns.includes(s[0]);) { ns.push(s[0]); ks.push(s[1]); }
    for (let s; (s = segue(ns[1], ns[0], ks[0])) && !ns.includes(s[0]);) { ns.unshift(s[0]); ks.unshift(s[1]); }
    const ch = ks.slice().sort((a, b) => a - b).join(); if (vistas.has(ch)) return; vistas.add(ch); retas.push({ ns, ks });
  });
  return { nos, ar, retas, no };
}

const medir = (nos, a, b, u) => { const dx = nos[b][0] - nos[a][0], dy = nos[b][1] - nos[a][1]; return u ? dx * u[0] + dy * u[1] : Math.hypot(dx, dy); };

// que distância a cota q = [x1,y1,x2,y2] está medindo? Um trecho, vários trechos alinhados (com portas e divisórias no meio)
// ou a distância entre dois cantos desencontrados (u = direção da medida).
export function acharAlvo(rede, q) {
  const { nos, retas } = rede, Lc = Math.hypot(q[2] - q[0], q[3] - q[1]); if (Lc < 10) return null;
  const longe = Math.max(260, Lc * 0.6); let best = null;
  const tenta = (a, b, score, L, u) => { if (!best || score < best.score - 1e-9) best = { a, b, score, L, u }; };
  retas.forEach(({ ns }) => {
    for (let i = 0; i < ns.length; i++) for (let j = i + 1; j < ns.length; j++) {
      let a = ns[i], b = ns[j], L = medir(nos, a, b); if (L < 10) continue;
      let ux = (nos[b][0] - nos[a][0]) / L, uy = (nos[b][1] - nos[a][1]) / L;
      if (ux * (q[2] - q[0]) + uy * (q[3] - q[1]) < 0) { [a, b] = [b, a]; ux = -ux; uy = -uy; }
      const ang = Math.acos(Math.min(1, (ux * (q[2] - q[0]) + uy * (q[3] - q[1])) / Lc)); if (ang > 0.42) continue;
      const t1 = (q[0] - nos[a][0]) * ux + (q[1] - nos[a][1]) * uy, t2 = (q[2] - nos[a][0]) * ux + (q[3] - nos[a][1]) * uy;
      const mx = (q[0] + q[2]) / 2 - nos[a][0], my = (q[1] + q[3]) / 2 - nos[a][1], perp = Math.abs(-mx * uy + my * ux), erro = Math.abs(t1) + Math.abs(t2 - L);
      if (perp > longe || erro > Math.max(60, 0.6 * Math.min(L, Lc))) continue;
      tenta(a, b, erro / Lc + perp / 500 + ang * 0.8, L);
    }
  });
  const ux = (q[2] - q[0]) / Lc, uy = (q[3] - q[1]) / Lc;
  const perto = (x, y) => nos.map((n, k) => { const dx = n[0] - x, dy = n[1] - y; return [k, Math.abs(dx * ux + dy * uy), Math.abs(-dx * uy + dy * ux)]; }).filter(c => c[1] < 30 && c[2] < longe);
  const c2 = perto(q[2], q[3]);
  perto(q[0], q[1]).forEach(([a, e1, p1]) => c2.forEach(([b, e2, p2]) => { if (a === b) return; const L = medir(nos, a, b, [ux, uy]); if (L > 10) tenta(a, b, (e1 + e2) / Lc + (p1 + p2) / 1000 + 0.35, L, [ux, uy]); }));
  return best;
}

// leva a distância a→b para v (unidades). confirmadas = [{a, b, u?}] mantêm o comprimento atual. fixo = nó preferido para ficar parado.
// Medida que começa no meio de uma parede: { A: [[nó, peso], …], B: [[nó, peso], …], u, L } (o ponto é a média das pontas da parede).
// Devolve { nos, conflitos: [índices das confirmadas que não fecham com a nova medida] }.
export function resolver(rede, alvo, v, confirmadas = [], fixo = alvo.a) {
  const { ar, retas } = rede, p0 = rede.nos;
  const mesmo = c => (c.a === alvo.a && c.b === alvo.b) || (c.a === alvo.b && c.b === alvo.a);
  const meias = confirmadas.map((c, k) => ({ ...c, k })).filter(c => c.A), em = (p, C, u) => C.reduce((s, [n, q]) => s + q * (p[n][0] * u[0] + p[n][1] * u[1]), 0);
  const conf = confirmadas.map((c, k) => (c.A ? { a: 0, b: 0 } : { ...c, k })).map((c, k) => ({ ...c, k, L: c.L ?? medir(p0, c.a, c.b, c.u) })).filter(c => c.a !== c.b && !(mesmo(c) && !c.u === !alvo.u));
  const usos = n => conf.filter(c => c.a === n || c.b === n).length + meias.filter(c => [...c.A, ...c.B].some(q => q[0] === n)).length;
  let F = fixo, M = fixo === alvo.a ? alvo.b : alvo.a;
  if (usos(M) > usos(F)) [F, M] = [M, F];   // anda a ponta menos comprometida com medidas já confirmadas
  const ini = p0.map(n => n.slice()), L0 = medir(p0, alvo.a, alvo.b, alvo.u), D = v - L0;
  const s = M === alvo.b ? 1 : -1, ux = s * (alvo.u ? alvo.u[0] : (p0[alvo.b][0] - p0[alvo.a][0]) / L0), uy = s * (alvo.u ? alvo.u[1] : (p0[alvo.b][1] - p0[alvo.a][1]) / L0);
  const reta = !alvo.u && retas.find(r => r.ns.includes(F) && r.ns.includes(M));
  if (reta) {   // o trecho livre mais perto da ponta que anda absorve a diferença; vãos e trechos confirmados ficam como estão
    let i = reta.ns.indexOf(F), j = reta.ns.indexOf(M); const ns = i < j ? reta.ns.slice(i, j + 1) : reta.ns.slice(j, i + 1).reverse();
    let q = -1;
    for (let k = ns.length - 1; k > 0 && q < 0; k--) {
      const a = ns[k - 1], b = ns[k], l = medir(p0, a, b);
      const livre = !ar.some(e => e.virt && ((e.i === a && e.j === b) || (e.i === b && e.j === a))) && !conf.some(c => (c.a === a && c.b === b) || (c.a === b && c.b === a));
      if (livre && l + D > Math.max(15, l * 0.2)) q = k;
    }
    if (q > 0) for (let k = q; k < ns.length; k++) { ini[ns[k]][0] += ux * D; ini[ns[k]][1] += uy * D; }
    else ns.slice(1).forEach(n => { const t = medir(p0, F, n) / L0; ini[n][0] += ux * D * t; ini[n][1] += uy * D * t; });
  } else { ini[M][0] += ux * D; ini[M][1] += uy * D; }

  const meio = [];   // nós no meio de paredes retas continuam alinhados com as pontas
  retas.forEach(({ ns }) => { const A = ns[0], B = ns[ns.length - 1], L = medir(p0, A, B) || 1; ns.slice(1, -1).forEach(n => { const d = Math.abs((p0[n][0] - p0[A][0]) * (p0[B][1] - p0[A][1]) - (p0[n][1] - p0[A][1]) * (p0[B][0] - p0[A][0])) / L; if (d < 10) meio.push([n, A, B]); }); });
  const vaos = ar.filter(e => e.virt).map(e => ({ a: e.i, b: e.j, L: medir(p0, e.i, e.j) }));
  const novo = { a: alvo.a, b: alvo.b, u: alvo.u, L: v };

  const rodar = (comVaos, comMeio) => {
    const p = ini.map(n => n.slice()), w = n => (n === F ? 0 : 1);
    const dist = c => {
      let dx = p[c.b][0] - p[c.a][0], dy = p[c.b][1] - p[c.a][1], d;
      if (c.u) { d = dx * c.u[0] + dy * c.u[1]; [dx, dy] = c.u; } else { d = Math.hypot(dx, dy) || 1e-6; dx /= d; dy /= d; }
      const e = d - c.L, wa = w(c.a), wb = w(c.b), W = wa + wb; if (!W) return Math.abs(e);
      p[c.a][0] += dx * e * wa / W; p[c.a][1] += dy * e * wa / W; p[c.b][0] -= dx * e * wb / W; p[c.b][1] -= dy * e * wb / W; return Math.abs(e);
    };
    const distMeia = c => {
      const e = em(p, c.B, c.u) - em(p, c.A, c.u) - c.L, W = [...c.A, ...c.B].reduce((s, [n, q]) => s + q * q * w(n), 0); if (!W) return Math.abs(e);
      c.B.forEach(([n, q]) => { const k = e * q * w(n) / W; p[n][0] -= c.u[0] * k; p[n][1] -= c.u[1] * k; }); c.A.forEach(([n, q]) => { const k = e * q * w(n) / W; p[n][0] += c.u[0] * k; p[n][1] += c.u[1] * k; }); return Math.abs(e);
    };
    const alinha = ([n, A, B]) => {
      const dx = p[B][0] - p[A][0], dy = p[B][1] - p[A][1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
      const rx = p[n][0] - p[A][0], ry = p[n][1] - p[A][1], e = rx * nx + ry * ny, t = Math.max(0, Math.min(1, (rx * dx + ry * dy) / (L * L)));
      const W = w(n) + w(A) * (1 - t) ** 2 + w(B) * t * t; if (!W) return 0; const k = e / W;
      p[n][0] -= nx * k * w(n); p[n][1] -= ny * k * w(n); p[A][0] += nx * k * (1 - t) * w(A); p[A][1] += ny * k * (1 - t) * w(A); p[B][0] += nx * k * t * w(B); p[B][1] += ny * k * t * w(B);
      return Math.abs(e);
    };
    for (let it = 0; it < 3000; it++) {
      let m = 0; if (comMeio) meio.forEach(c => { m = Math.max(m, alinha(c)); }); if (comVaos) vaos.forEach(c => { m = Math.max(m, dist(c)); });
      conf.forEach(c => { m = Math.max(m, dist(c)); }); meias.forEach(c => { m = Math.max(m, distMeia(c)); }); m = Math.max(m, dist(novo)); if (m < 0.02) break;
    }
    dist(novo);
    return { nos: p, conflitos: conf.filter(c => Math.abs(medir(p, c.a, c.b, c.u) - c.L) > (c.tol ?? Math.max(1, c.L * 0.004))).map(c => c.k).concat(meias.filter(c => Math.abs(em(p, c.B, c.u) - em(p, c.A, c.u) - c.L) > (c.tol ?? 1)).map(c => c.k)) };
  };
  let r = rodar(true, true);
  if (r.conflitos.length) r = rodar(false, true);
  if (r.conflitos.length) { const q = rodar(false, false); if (q.conflitos.length < r.conflitos.length) r = q; }
  return r;
}

// Ajuste da parede INTEIRA: tudo se move só na direção da cota, por faixas, como o "esticar" do CAD. Retas continuam retas e esquadros continuam no esquadro.
// niveis = posições das paredes nessa direção; alvo = {s0, s1, v}: a distância entre os níveis s0 e s1 passa a ser v;
// fixas = [{s0, s1, v?, tol?, opc?}]: distâncias já medidas (v = valor, tol = diferença aceita), que não mudam. A diferença é repartida em proporção
// entre as faixas livres. opc = medida que já não fechava: entra na conta se couber, sem contar como conflito.
// Devolve { f: posição antiga → nova, conflitos: [índices das fixas que não fecham] }.
export function esticar(niveis, alvo, fixas = []) {
  const t = []; [...niveis, alvo.s0, alvo.s1, ...fixas.flatMap(c => [c.s0, c.s1])].sort((a, b) => a - b).forEach(x => { if (!t.length || x - t[t.length - 1] > 0.6) t.push(x); });
  const n = t.length - 1, g = t.slice(1).map((x, i) => x - t[i]);
  const ind = x => t.reduce((b, y, i) => (Math.abs(y - x) < Math.abs(t[b] - x) ? i : b), 0);
  const cond = (c, v) => ({ i: ind(Math.min(c.s0, c.s1)), j: ind(Math.max(c.s0, c.s1)), v, tol: c.tol });
  const tenta = cs => {   // menor mudança proporcional que atende a todas as medidas ao mesmo tempo
    const m = cs.length, soma = (i, j) => { let s = 0; for (let k = i; k < j; k++) s += g[k]; return s; };
    const A = cs.map((a, r) => [...cs.map(b => soma(Math.max(a.i, b.i), Math.min(a.j, b.j))), a.v - soma(a.i, a.j), r]);
    const lam = Array(m).fill(0), piv = [];
    for (let c = 0; c < m; c++) {   // na ordem da lista: a medida repetida (que depende das anteriores) sobra, e só é aceita se couber na tolerância
      if (Math.abs(A[c][c]) < 1e-6 * (1 + soma(0, n))) continue;
      for (let k = 0; k < m; k++) if (k !== c) { const f = A[k][c] / A[c][c]; for (let q = 0; q <= m; q++) A[k][q] -= f * A[c][q]; }
      piv.push(c);
    }
    piv.forEach(c => { lam[c] = A[c][m] / A[c][c]; });
    const novo = g.map((x, k) => x * (1 + cs.reduce((s, c, q) => s + (k >= c.i && k < c.j ? lam[q] : 0), 0)));
    const ok = cs.every(c => { let s = 0; for (let k = c.i; k < c.j; k++) s += novo[k]; return Math.abs(s - c.v) < Math.max(0.5, c.v * 0.002, c.tol || 0); }) && novo.every((x, k) => x > g[k] * 0.12);
    return ok ? novo : null;
  };
  const a = cond(alvo, alvo.v), fx = fixas.map((c, k) => ({ ...cond(c, c.v ?? Math.abs(c.s1 - c.s0)), k, opc: c.opc })).filter(c => c.j > c.i);
  const certas = fx.filter(c => !c.opc), conflitos = []; let boas = [...certas, a], r = tenta(boas);   // as já medidas primeiro: valem mais que a nova
  if (!r) { boas = [{ ...a, tol: 0 }]; r = tenta(boas); certas.forEach(c => { const q = r && tenta([...boas, c]); if (q) { boas.push(c); r = q; } else conflitos.push(c.k); }); }
  fx.filter(c => c.opc).forEach(c => { const q = r && tenta([...boas, c]); if (q) { boas.push(c); r = q; } });
  if (!r) r = g.map((x, k) => (k >= a.i && k < a.j ? x * alvo.v / Math.abs(alvo.s1 - alvo.s0) : x));
  const nt = [t[0]]; r.forEach(x => nt.push(nt[nt.length - 1] + x));
  const f = s => { if (s <= t[0]) return s; if (s >= t[n]) return s + nt[n] - t[n]; let k = 0; while (s > t[k + 1]) k++; return nt[k] + (s - t[k]) / g[k] * r[k]; };
  return { f, conflitos };
}
