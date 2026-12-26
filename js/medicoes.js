// Medições com desenho: nível por lados e pontos, perda de água pela altura e caimento comparado com uma referência.
// As contas e os desenhos servem à tela do ensaio e ao PDF. A tela está em telamedicoes.js. Textos próprios.
import { lerNum as N } from './numero.js';

const F = (x, d = 1) => Number(x).toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: d });
const xml = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const r6 = x => Math.round(x * 1e6) / 1e6;   // 1,1 − 0,4 dá 0,7000000000000001 no computador: sem arredondar, passaria de um limite de 0,7
const COR = { terra: '#B15C34', forte: '#A04E29', graf: '#3A2E29', linha: '#d9cdbd', cinza: '#6B5E57', fundo: '#faf7f3' };
const e3 = l => (l.length > 3 ? `${l.slice(0, 3).join(', ')} e mais ${l.length - 3}` : l.length > 1 ? `${l.slice(0, -1).join(', ')} e ${l.at(-1)}` : l[0]);
const folha = o => { // caixa: fundo branco para a letra não se misturar com as linhas do desenho
  const caixa = (x, y, t, s, a = 'start') => { const w = String(t).length * s * 0.62 + 6; o.push(`<rect x="${(a === 'end' ? x - w + 3 : x - 3).toFixed(1)}" y="${(y - s).toFixed(1)}" width="${w.toFixed(1)}" height="${(s + 4).toFixed(1)}" fill="#ffffff"/>`); };
  const txt = (x, y, t, c = COR.graf, s = 12, b = false, a = 'middle') => o.push(`<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-family="Mont" font-size="${s.toFixed(1)}" font-weight="${b ? 700 : 400}" fill="${c}" text-anchor="${a}">${xml(t)}</text>`); return { txt, caixa, fim: (W, H) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${o.join('')}</svg>` }; };

// ---------- nível por lados e pontos ----------
// e.grade: { forma: 'c' contorno | 'm' malha, maior: 'baixo' | 'alto' (o que a leitura maior quer dizer), ref: limite em mm, lados: [{ v: ['0', '2', …] }] }
export const MAX_LADOS = 12, MAX_PONTOS = 30;
export const gradeNova = (lados = 4, pontos = 5) => ({ forma: 'c', maior: 'baixo', ref: '', lados: Array.from({ length: lados }, () => ({ v: Array(pontos).fill('') })) });
export const letra = i => String.fromCharCode(65 + i);
export const nomeLado = (g, i) => `${g?.forma === 'm' ? 'Linha' : 'Lado'} ${letra(i)}`;
const mm = x => `${F(x)} mm`;
export function lerGrade(g) {
  const lados = (g?.lados || []).map((l, i) => { const pts = (l.v || []).map((x, j) => ({ i, j, cod: `${letra(i)}${j + 1}`, v: N(x) })).filter(p => p.v !== null), vs = pts.map(p => p.v); return { i, pts, dif: vs.length > 1 ? r6(Math.max(...vs) - Math.min(...vs)) : null }; });
  const pts = lados.flatMap(l => l.pts), ref = N(g?.ref), n = pts.length; if (n < 2) return { pts, lados, n, dif: null, altos: [], baixos: [], ref, acima: false, t: '', s: '' };
  const vs = pts.map(p => p.v), mi = Math.min(...vs), ma = Math.max(...vs), dif = r6(ma - mi), pega = x => (dif ? pts.filter(p => p.v === x) : []), [baixos, altos] = g.maior === 'alto' ? [pega(mi), pega(ma)] : [pega(ma), pega(mi)];
  const acima = ref !== null && dif > ref, q = lados.filter(l => l.pts.length).length, c = l => e3(l.map(p => p.cod));
  const par = dif ? [altos[0], baixos[0]].sort((x, y) => x.i - y.i || x.j - y.j) : [], limite = ref === null ? '' : ` ${acima ? 'O valor passa' : 'O valor está dentro'} do limite informado, de ${mm(ref)}.`;
  const t = !dif ? `Os ${n} pontos medidos estão no mesmo nível.` : `A maior diferença de nível é de ${mm(dif)}, entre os pontos ${par[0].cod} e ${par[1].cod}. ${altos.length > 1 ? `Os mais altos são ${c(altos)}` : `O mais alto é ${c(altos)}`}, e ${baixos.length > 1 ? 'os mais baixos' : 'o mais baixo'}, ${c(baixos)}.`;
  return { pts, lados, n, dif, altos, baixos, ref, acima, t: `${t}${dif ? limite : ''} Foram medidos ${n} pontos em ${q} ${g.forma === 'm' ? (q > 1 ? 'linhas' : 'linha') : q > 1 ? 'lados' : 'lado'}.`, s: ref === null ? '' : acima ? 'al' : 'ok' };
}
// W: largura do desenho. Na tela, a do aparelho, para a letra não encolher no celular
export function desenhoGrade(g, W = 560) {
  if (!g?.lados?.length) return '';
  const L = lerGrade(g), q = g.lados.length, ns = g.lados.map(l => Math.max(1, l.v.length)), maxP = Math.max(...ns), malha = g.forma === 'm', o = [], { txt, fim } = folha(o), peq = W < 460, X0 = malha ? 40 : peq ? 50 : 78, X1 = W - (malha ? 24 : X0), Y0 = 46;
  const H = malha ? 96 + (q - 1) * 46 : q <= 2 ? 190 : q === 4 ? Math.min(480, Math.max(peq ? 220 : 250, 96 + (Math.max(ns[1], ns[3]) + 0.8) * (peq ? 20 : 29))) : Math.min(420, Math.max(300, W * 0.7)), Y1 = H - 50, cy = (Y0 + Y1) / 2, cx = W / 2;
  // os lados, no sentido horário a partir do canto de cima à esquerda: [x1, y1, x2, y2, nx, ny], com n apontando para fora
  let S; if (malha) S = g.lados.map((_, i) => { const y = q === 1 ? cy : Y0 + ((Y1 - Y0) * i) / (q - 1); return [X0, y, X1, y, 0, -1]; });
  else if (q <= 2) S = [[X0, Y0, X1, Y0, 0, -1], [X1, Y1, X0, Y1, 0, 1]].slice(0, q);
  else { const a0 = -Math.PI / 2 - Math.PI / q, V = q === 4 ? [[X0, Y0], [X1, Y0], [X1, Y1], [X0, Y1]] : g.lados.map((_, i) => { const a = a0 + (2 * Math.PI * i) / q; return [cx + ((X1 - X0) / 2) * Math.cos(a), cy + ((Y1 - Y0) / 2) * Math.sin(a)]; });
    S = V.map(([x1, y1], i) => { const [x2, y2] = V[(i + 1) % q], c = Math.hypot(x2 - x1, y2 - y1) || 1; return [x1, y1, x2, y2, (y2 - y1) / c, -(x2 - x1) / c]; }); }
  const P = (s, j, n) => { const t = malha ? (n > 1 ? j / (n - 1) : 0.5) : (j + 0.9) / (n + 0.8); return [s[0] + (s[2] - s[0]) * t, s[1] + (s[3] - s[1]) * t]; };
  // o tamanho da letra acompanha o espaço entre os pontos. Sem espaço, só o mais alto e o mais baixo mostram o código
  const passo = (s, i) => Math.hypot(s[2] - s[0], s[3] - s[1]) / Math.max(1, malha ? ns[i] - 1 : ns[i] + 0.8), esp = Math.min(...S.map((s, i) => (Math.abs(s[5]) > 0.35 ? passo(s, i) : 99))), comp = Math.max(2, ...L.pts.map(p => F(p.v).length)), tam = Math.max(7, Math.min(13, (esp - 3) / (0.62 * comp), Math.min(...S.map(passo)))), cods = !peq && esp >= 17 && Math.min(...S.map(passo)) >= 12;
  if (!malha && q > 2) o.push(`<path d="M${S.map(s => `${s[0].toFixed(1)},${s[1].toFixed(1)}`).join(' L')} Z" fill="${COR.fundo}" stroke="${COR.graf}" stroke-width="1.6"/>`);
  else { if (malha && q > 1 && ns.every(n => n === maxP)) for (let j = 0; j < maxP; j++) { const x = P(S[0], j, maxP)[0].toFixed(1); o.push(`<line x1="${x}" y1="${S[0][1]}" x2="${x}" y2="${S[q - 1][1]}" stroke="${COR.linha}" stroke-width="1"/>`); }
    S.forEach(s => o.push(`<line x1="${s[0]}" y1="${s[1].toFixed(1)}" x2="${s[2]}" y2="${s[3].toFixed(1)}" stroke="${COR.graf}" stroke-width="${malha ? 1 : 1.6}"/>`)); }
  S.forEach((s, i) => {
    const [nx, ny] = [s[4], s[5]], ancora = d => (d > 0.35 ? 'start' : d < -0.35 ? 'end' : 'middle'), base = d => (d < -0.35 ? 0 : d > 0.35 ? 9 : 4.5);
    if (malha) txt(X0 - 16, s[1] + 4, letra(i), COR.cinza, 12, true, 'end');
    else { const dentro = Math.abs(nx) > 0.35 ? (peq ? 34 : 58) : 32; txt((s[0] + s[2]) / 2 - nx * dentro, (s[1] + s[3]) / 2 - ny * dentro + 4, peq ? letra(i) : nomeLado(g, i), COR.cinza, 11.5, true); }
    g.lados[i].v.forEach((bruto, j) => {
      const [x, y] = P(s, j, ns[i]), v = N(bruto), cod = `${letra(i)}${j + 1}`, tem = l => l.some(p => p.cod === cod), ex = tem(L.altos) ? 1 : tem(L.baixos) ? -1 : 0;
      if (ex) o.push(`<path d="M${x.toFixed(1)},${(y - ex * 8).toFixed(1)} L${(x + 7.5).toFixed(1)},${(y + ex * 5.5).toFixed(1)} L${(x - 7.5).toFixed(1)},${(y + ex * 5.5).toFixed(1)} Z" fill="${COR.terra}" stroke="#ffffff" stroke-width="1.2"/>`);
      else o.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.8" fill="${v === null ? '#ffffff' : COR.graf}" stroke="${COR.graf}" stroke-width="1.2"/>`);
      if (v !== null) txt(x + nx * 12, y + ny * 13 + base(ny), F(v), ex ? COR.forte : COR.graf, tam, true, ancora(nx));
      if (cods || ex) txt(x - nx * 11, y - ny * 12 + base(-ny), cod, ex ? COR.forte : COR.cinza, 8.5, !!ex, ancora(-nx));
    });
  });
  if (!malha && q > 2 && L.dif !== null) { txt(cx, cy + 3, mm(L.dif), COR.forte, peq ? 18 : 22, true); txt(cx, cy + 18, 'maior diferença', COR.cinza, 10.5); }
  if (L.dif) { const y = H - 8, tri = (x, s) => o.push(`<path d="M${x},${s > 0 ? y - 9 : y} L${x + 6},${s > 0 ? y : y - 9} L${x - 6},${s > 0 ? y : y - 9} Z" fill="${COR.terra}"/>`); tri(12, 1); txt(22, y, 'mais alto', COR.cinza, 10.5, false, 'start'); tri(86, -1); txt(96, y, 'mais baixo', COR.cinza, 10.5, false, 'start'); }
  txt(W - 6, H - 8, 'em mm, sem escala', COR.cinza, 10.5, false, 'end');
  return fim(W, H);
}

// ---------- perda de água pela altura ----------
// cada leitura: d data, h hora, v distância da borda até a água (cm), e evaporação desde a leitura anterior (mm), o observação
export function diaTxt(s) {   // "2026-12-10", "10/12/2026" ou "10/12/26" → "2026-12-10"; ano incompleto ou outro texto → ''
  const t = String(s ?? '').trim(), i = /^(\d{4})-(\d\d)-(\d\d)$/.exec(t), m = i ? [0, i[3], i[2], i[1]] : /^(\d{1,2})\s*[/.-]\s*(\d{1,2})\s*[/.-]\s*(\d{4}|\d\d)$/.exec(t); if (!m) return '';
  const a = m[3].length === 2 ? `20${m[3]}` : m[3], [d, e] = [+m[1], +m[2]]; return +a > 1949 && d > 0 && d < 32 && e > 0 && e < 13 ? `${a}-${String(e).padStart(2, '0')}-${String(d).padStart(2, '0')}` : '';
}
const horas = s => { const m = /^\s*(\d{1,2})\s*(?:[:h.]\s*(\d{1,2})?)?/i.exec(String(s ?? '')); return m && +m[1] < 24 ? +m[1] + Math.min(59, +(m[2] || 0)) / 60 : null; };
// a perda "quase para" quando cai a um quarto da maior. Abaixo de RAPIDA (mm por dia), é lenta demais para comparar alturas. Até EVAP, sem a medida do balde, pode ser só evaporação
const br = d => `${d.slice(8, 10)}/${d.slice(5, 7)}`, ACABA = 0.25, RAPIDA = 3, EVAP = 10, NADA = 1;
export function lerAltura(L, area = '') {
  const pts = (L || []).map(r => { const d = diaTxt(r.d), v = N(r.v); if (!d || v === null) return null; const [a, m, k] = d.split('-').map(Number); return { r, d, v, ev: N(r.e), t: Date.UTC(a, m - 1, k) / 864e5 + (horas(r.h) ?? 12) / 24 }; }).filter(Boolean).sort((a, b) => a.t - b.t).filter((p, i, l) => !i || p.t > l[i - 1].t);
  const T = pts.slice(1).map((p, i) => { const a = pts[i], dias = p.t - a.t, queda = r6((p.v - a.v) * 10); return { de: a, ate: p, dias, sobe: queda < 0, taxa: r6(Math.max(0, queda - (p.ev || 0)) / dias) }; });
  const desce = T.filter(x => !x.sobe).sort((a, b) => a.de.v - b.de.v || a.de.t - b.de.t), sobe = desce.length < T.length;   // da água mais alta para a mais baixa
  if (!desce.length) return { pts, T, max: null, para: null, t: '', s: '' };
  const max = desce.reduce((a, b) => (b.taxa > a.taxa ? b : a)), menor = desce.reduce((a, b) => (b.taxa < a.taxa ? b : a)), fundo = desce.at(-1), comEv = desce.filter(x => x.ate.ev !== null).length, semEv = comEv === desce.length, m2 = N(area);
  // a altura a partir da qual, dali para baixo, tudo fica lento
  let para = null; if (max.taxa >= RAPIDA) for (let k = desce.indexOf(max) + 1; k < desce.length; k++) if (desce.slice(k).every(x => x.taxa <= max.taxa * ACABA)) { para = { v: desce[k].de.v, taxa: Math.max(...desce.slice(k).map(x => x.taxa)) }; break; }
  const f = x => F(x, x < 10 ? 1 : 0), dia = x => `${f(x)} mm por dia${m2 ? ` (${F(x * m2, 0)} litros)` : ''}`, faixa = f(menor.taxa) === f(max.taxa) ? dia(max.taxa) : `${f(menor.taxa)} a ${dia(max.taxa)}`, rapida = `A perda mais rápida foi de ${dia(max.taxa)}, entre ${br(max.de.d)} e ${br(max.ate.d)}.`;
  const tot = pts.at(-1).v - pts[0].v, nD = Math.round(pts.at(-1).t - pts[0].t), baixou = !sobe && tot > 0 ? `O nível baixou ${F(tot)} cm em ${nD > 1 ? `${nD} dias` : nD === 1 ? '1 dia' : 'menos de 1 dia'}.` : '';
  const [t, s] = semEv && max.taxa <= NADA ? ['Descontada a evaporação, a perda fica dentro do erro da medida.', 'ok']
    : para ? [`${rapida} A ${F(para.v)} cm abaixo da borda, ela cai para ${dia(para.taxa)} e quase para. A falha deve estar perto dessa altura.`, 'al']
      : !semEv && max.taxa <= EVAP ? [`A perda foi de ${faixa}, valor que pode ser só evaporação. Sem a medida do balde, não dá para dizer se há vazamento.`, '']
        : desce.length === 1 ? [`A perda foi de ${dia(max.taxa)}. Só com novas leituras, com a água mais baixa, dá para saber em que altura ela para.`, 'al']
          : max.taxa < RAPIDA ? [`A perda foi de ${faixa}, pequena demais para mostrar a altura da falha.`, 'al']
            : !semEv && fundo.taxa <= EVAP ? [`${rapida} Nas leituras mais baixas, ela caiu para ${dia(fundo.taxa)}, valor que pode ser só evaporação. Sem a medida do balde, não dá para indicar a altura da falha.`, 'al']
              : [`A perda foi de ${faixa} e continua na leitura mais baixa, a ${F(fundo.ate.v)} cm abaixo da borda. A falha está abaixo dessa altura, no fundo ou na tubulação.`, 'al'];
  const evap = semEv ? (max.taxa > NADA ? 'A evaporação já foi descontada.' : '') : comEv ? 'A evaporação foi descontada só em parte das leituras.' : 'As leituras incluem a evaporação.';
  return { pts, T, max, para, semEv, t: [baixou, t, evap, sobe ? 'O nível subiu em parte do período, por chuva ou enchimento, e esse trecho não entrou na conta.' : ''].filter(Boolean).join(' '), s };
}
export function lerTrecho(r, L) { const x = lerAltura(L).T.find(y => y.ate.r === r); return x ? { t: x.sobe ? 'O nível subiu: trecho fora da conta' : `Perda de ${F(x.taxa, x.taxa < 10 ? 1 : 0)} mm por dia`, s: '' } : null; }
const passoBom = x => { const p = 10 ** Math.floor(Math.log10(x)), r = x / p; return (r <= 1 ? 1 : r <= 2 ? 2 : r <= 5 ? 5 : 10) * p; };
// nível da água ao longo dos dias. A borda fica em cima, como na piscina. dica: na tela, o valor aparece ao passar o mouse
export function desenhoAltura(L, W = 560, dica = false) {
  const R = lerAltura(L), P = R.pts; if (P.length < 2) return '';
  const H = 250, X0 = 44, X1 = W - 14, Y0 = 26, Y1 = H - 40, t0 = P[0].t, t1 = P.at(-1).t, vs = P.map(p => p.v), mi = Math.min(...vs), ma = Math.max(...vs), ps = passoBom(Math.max(0.5, (ma - mi) / 4)), v0 = Math.floor(mi / ps) * ps, v1 = Math.max(v0 + ps, Math.ceil((ma + ps * 0.15) / ps) * ps), o = [], { txt, caixa, fim } = folha(o);
  const X = t => X0 + ((X1 - X0) * (t - t0)) / (t1 - t0), Y = v => Y0 + ((Y1 - Y0) * (v - v0)) / (v1 - v0);
  for (let k = 0, v = v0; v <= v1 + ps / 100; v = v0 + ps * ++k) { o.push(`<line x1="${X0}" y1="${Y(v).toFixed(1)}" x2="${X1}" y2="${Y(v).toFixed(1)}" stroke="${COR.linha}" stroke-width="0.8"/>`); txt(X0 - 7, Y(v) + 3.6, F(v), COR.cinza, 10.5, false, 'end'); }
  txt(4, 12, 'cm abaixo da borda', COR.cinza, 10.5, false, 'start');
  // um dia pode ter mais de uma leitura: a data aparece uma vez, e só onde cabe
  let livre = -99, ant = ''; P.forEach(p => { const x = X(p.t); if (p.d === ant || x - livre < 40) return; ant = p.d; livre = x; o.push(`<line x1="${x.toFixed(1)}" y1="${Y1}" x2="${x.toFixed(1)}" y2="${Y1 + 4}" stroke="${COR.cinza}" stroke-width="0.8"/>`); txt(x, Y1 + 16, br(p.d), COR.cinza, 10.5, false, x > X1 - 16 ? 'end' : 'middle'); });
  if (R.para) { const y = Y(R.para.v); o.push(`<line x1="${X0}" y1="${y.toFixed(1)}" x2="${X1}" y2="${y.toFixed(1)}" stroke="${COR.terra}" stroke-width="1.4" stroke-dasharray="5 4"/>`); const yt = y + 17 > Y1 - 2 ? y - 7 : y + 15, t = `quase para a ${F(R.para.v)} cm`; caixa(X0 + 6, yt, t, 11.5); txt(X0 + 6, yt, t, COR.forte, 11.5, true, 'start'); }
  // onde o nível subiu, a linha se interrompe
  let d = ''; P.forEach((p, i) => { d += `${i && !R.T[i - 1].sobe ? 'L' : 'M'}${X(p.t).toFixed(1)},${Y(p.v).toFixed(1)} `; }); o.push(`<path d="${d.trim()}" fill="none" stroke="${COR.graf}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`);
  P.forEach((p, i) => { const x = X(p.t), y = Y(p.v); o.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4" fill="${COR.graf}" stroke="#ffffff" stroke-width="1.6">${dica ? `<title>${br(p.d)}: ${F(p.v)} cm</title>` : ''}</circle>`); if (i && i < P.length - 1) return;
    // a primeira e a última leitura mostram o valor, do lado em que não encostam na linha da parada
    const t = `${F(p.v)} cm`, perto = R.para && i && y - Y(R.para.v) > -4 && y - Y(R.para.v) < 28, yt = !i ? y - 7 : perto && y + 20 < Y1 ? y + 19 : y - 10; caixa(i ? x : x + 9, yt, t, 11, i ? 'end' : 'start'); txt(i ? x : x + 9, yt, t, COR.graf, 11, true, i ? 'end' : 'start'); });
  txt((X0 + X1) / 2, H - 6, 'data da leitura', COR.cinza, 10.5);
  return fim(W, H);
}

// ---------- caimento ----------
// e.modo: '' desnível e distância | 'g' ângulo | 'c' porcentagem. e.ref: valor de comparação, em e.refUn ('' % | 'g' graus), de e.refDe (projeto, fabricante ou norma)
export const emGraus = pc => (Math.atan(pc / 100) * 180) / Math.PI, emPct = g => Math.tan((g * Math.PI) / 180) * 100;
export function caimento(r, modo = '') { const g = N(r.g), v = N(r.v), d = N(r.d); return modo === 'c' ? N(r.c) : modo === 'g' ? (g !== null && Math.abs(g) < 89 ? emPct(g) : null) : v !== null && d ? v / (d * 10) : null; }
export const REF_DE = [['projeto', 'do projeto'], ['fabricante', 'do fabricante'], ['norma', 'da norma']];
export function refCaim(e) { const x = N(e?.ref), de = REF_DE.find(y => y[0] === e?.refDe)?.[1]; if (x === null || x <= 0 || (e.refUn === 'g' && x >= 89)) return null; const pc = e.refUn === 'g' ? emPct(x) : x; return { pc, t: `${e.refUn === 'g' ? `${F(x, 2)}° (${F(pc, 2)}%)` : `${F(x, 2)}%`}${de ? ` ${de}` : ''}` }; }
const abaixo = (c, R) => Math.round(c * 100) < Math.round(R.pc * 100);
export function lerCaim(r, e) {
  const c = caimento(r, e?.modo), R = refCaim(e); if (c === null) return null; const t = `Caimento de ${F(c, 2)}%${R || e?.modo ? ` (${F(emGraus(c))}°)` : ''}`;
  return R ? (abaixo(c, R) ? { t: `${t}: abaixo de ${R.t}`, s: 'al' } : { t: `${t}: atende ao mínimo de ${R.t}`, s: 'ok' }) : { t, s: c < 0.5 ? 'al' : c < 1 ? '' : 'ok' };
}
// só há leitura do conjunto quando existe um valor para comparar
export function lerCaims(L, e) {
  const R = refCaim(e), l = (L || []).map((r, i) => ({ n: String(r.p || '').trim() || `trecho ${i + 1}`, c: caimento(r, e?.modo) })).filter(x => x.c !== null); if (!R || !l.length) return null;
  const b = l.filter(x => abaixo(x.c, R)), cs = l.map(x => x.c), [mi, ma] = [F(Math.min(...cs), 2), F(Math.max(...cs), 2)], q = l.length;
  const res = !b.length ? `${q > 1 ? 'Todos os trechos atendem' : 'O trecho atende'} ao mínimo de ${R.t}.` : b.length === q ? `${q > 1 ? 'Todos os trechos estão' : 'O trecho está'} abaixo do mínimo de ${R.t}.` : `${b.length > 1 ? `${b.length} dos ${q} trechos estão` : `Um dos ${q} trechos está`} abaixo do mínimo de ${R.t}: ${e3(b.map(x => x.n))}.`;
  return { t: `O caimento medido é ${mi === ma ? `de ${ma}%` : `de ${mi}% a ${ma}%`}. ${res}`, s: b.length ? 'al' : 'ok' };
}
