// Cômodo por medidas (v3.7): desenha plantas inteiras pela janela, com medidas sorteadas, e confere áreas, cotas e paredes.
// Abrir dev/croqui_cotas.html e importar este arquivo. Dados fictícios.
import { editarCroqui } from '../js/croqui.js';
const q = s => document.querySelector(s), espera = ms => new Promise(r => setTimeout(r, ms));
export const sorte = s => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
export const AMBS = ['Sala', 'Cozinha', 'Dormitório 1', 'Dormitório 2', 'Suíte', 'Banheiro social', 'Lavabo', 'Área de serviço'].map((nome, i) => ({ id: `a${i}`, nome, sigla: nome, med: {} }));
const pondo = (k, v) => { const i = q(`[data-cm="${k}"]`); i.value = v; i.dispatchEvent(new Event('input')); i.dispatchEvent(new Event('change')); };
export const virgula = v => v.toFixed(2).replace('.', ',');
// mede um cômodo pela janela. lugar = quantas vezes tocar em "Outro lugar"; volta o texto que diz onde ficou
export async function comodo(l, c, { lugar = 0, aberto = null, nome = null, botao = null, centro = false } = {}) {
  (botao || q('#dbprox') || q('[data-f="med"]')).click(); await espera(5); if (nome !== null) { q('#cmn').value = nome; q('#cmn').dispatchEvent(new Event('input')); }
  pondo('l', virgula(l)); pondo('c', virgula(c)); if (centro && !q('#cmo').hidden) { const r = q('#cmv').getBoundingClientRect(); q('#cmv').dispatchEvent(new MouseEvent('click', { clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, bubbles: true })); } for (let i = 0; i < lugar; i++) q('#cmt').click(); if (aberto !== null && !q('#cmab').hidden) { const x = q('#cmab input'); if (x.checked !== aberto) x.click(); }
  const t = q('#cmo').hidden ? '' : q('#cmd').textContent; q('.cm-jan [data-r="1"]').click(); await espera(10); return t;
}
export function abrir(op = {}) { let r; const fim = editarCroqui({ itens: [], ambientes: structuredClone(AMBS), opcoes: { esp: 0.15, cotasNC: true, medicao: true }, ...op }).then(x => { r = x; return x; }); return { fim, ler: () => r }; }
export async function salvar(e) { q('#dok').click(); await espera(60); const p = q('.pergunta [data-pg="salva"]'); const aviso = p ? q('.pergunta p').textContent : ''; p?.click(); return { ...(await e.fim), aviso }; }
// uma planta com n cômodos: medidas e lugares sorteados
export async function planta(semente, n = 7, op = {}) {
  const rnd = sorte(semente), e = abrir(op); await espera(120); const ms = [], onde = [];
  for (let i = 0; i < n; i++) { const l = Math.round((1.2 + rnd() * 3.6) * 100) / 100, c = Math.round((1.2 + rnd() * 3.6) * 100) / 100; ms.push([l, c]); onde.push(await comodo(l, c, { ...(op.junto && rnd() < 0.8 ? { centro: true } : { lugar: Math.floor(rnd() * 5) }), aberto: op.aberto ? rnd() < 0.4 : false })); }
  const r = await salvar(e), er = [], k = r.escala.upm;
  r.ambientes.slice(0, n).forEach((a, i) => { const ar = parseFloat(String(a.med.ar || '0').replace(',', '.')), at = ms[i][0] * ms[i][1]; // numa passagem aberta, a faixa de piso sob a parede que saiu (15 cm) entra em um dos dois ambientes
    if (!ar) er.push(`${a.nome}: sem área`); else if (ar < at * 0.98 || ar > at * 1.02 + (op.aberto ? 0.15 * (ms[i][0] + ms[i][1]) : 0)) er.push(`${a.nome}: ${ar} em vez de ${at.toFixed(2)}`); });
  // paredes repetidas ou uma quase em cima da outra
  const ls = r.itens.filter(o => o.t === 'linha').map(o => o.a), dir = a => { const L = Math.hypot(a[2] - a[0], a[3] - a[1]) || 1; return [(a[2] - a[0]) / L, (a[3] - a[1]) / L, L]; };
  let dupla = 0; ls.forEach((a, i) => ls.forEach((b, j) => { if (j <= i) return; const u = dir(a), v = dir(b); if (u[2] < 20 || v[2] < 20 || Math.abs(u[0] * v[0] + u[1] * v[1]) < 0.999) return; const d = Math.abs((b[0] - a[0]) * -u[1] + (b[1] - a[1]) * u[0]); if (d > 0.11 * k) return; const s = [0, 2].map(m => (b[m] - a[0]) * u[0] + (b[m + 1] - a[1]) * u[1]).sort((x, y) => x - y), so = Math.min(s[1], u[2]) - Math.max(s[0], 0); if (so > 10) dupla++; })); if (dupla) er.push(`${dupla} paredes duplas`);
  return { semente, onde, er, aviso: r.aviso, cotas: r.itens.filter(o => o.t === 'cota').length, r };
}
// o que o desenho guarda, para conferir: áreas, cotas medidas e as que não fecham
export const lido = r => { const k = r.escala?.upm; return { areas: r.ambientes.filter(a => a.med.ar).map(a => `${a.nome} ${a.med.ar}`), quadro: r.ambientes.filter(a => a.med.l || a.med.extra).map(a => `${a.nome} ${a.med.l}x${a.med.c}${a.med.pd ? ` pd ${a.med.pd}` : ''}${(a.med.extra || []).map(p => ` + ${p.l}x${p.c}`).join('')}`), medidas: r.itens.filter(o => o.t === 'cota' && o.fx).map(o => [o.vm, +(Math.hypot(o.a[2] - o.a[0], o.a[3] - o.a[1]) / k).toFixed(2)].join('=')), linhas: r.itens.filter(o => o.t === 'linha').length, div: r.itens.filter(o => o.t === 'div').length, nomes: r.itens.filter(o => o.t === 'area').map(o => o.nome || o.amb), aviso: r.aviso }; };
export async function varias(de, ate, n, op) { const out = []; for (let s = de; s < ate; s++) { const p = await planta(s, n, op); if (p.er.length || p.aviso) out.push({ s, er: p.er, aviso: p.aviso.slice(0, 160) }); } return out; }
// os outros caminhos: corredor que sobrou, parede escolhida, desfazer, quadro de ambientes, croqui avulso, sem escala, sem espessura, girado, apagar parede
export async function caminhos() {
  const R = [], ok = (n, c, x = '') => R.push(`${c ? 'ok' : 'FALHOU'} ${n}${c ? '' : ` ${JSON.stringify(x)}`}`), janela = () => q('.cm-jan'), lin = (...a) => ({ t: 'linha', a });
  const quieto = window.alert; let avisos = []; window.alert = t => avisos.push(t);
  // corredor fechado por quatro cômodos: 1,00 × 3,00 no meio
  const casa = [['ret', [200, 200, 480, 378]], ['ret', [818, 200, 480, 378]]]; let e = abrir({ escala: { upm: 120 }, itens: [lin(200, 200, 680, 200), lin(680, 200, 680, 578), lin(680, 578, 200, 578), lin(200, 578, 200, 200), lin(818, 200, 1298, 200), lin(1298, 200, 1298, 578), lin(1298, 578, 818, 578), lin(818, 578, 818, 200), lin(680, 200, 818, 200), lin(680, 578, 818, 578), { t: 'area', x: 440, y: 390, amb: 'a0' }, { t: 'area', x: 1050, y: 390, amb: 'a1' }] }); await espera(150);
  let t = await comodo(1, 3); await espera(60); let r = lido(await salvar(e)); ok('corredor que sobrou: usa o espaço fechado', /já está fechado/.test(t) && r.areas.some(x => /Dormitório 1 3/.test(x)) && r.linhas === 10 && !r.aviso, [t, r]);
  e = abrir({ escala: { upm: 120 }, itens: [lin(200, 200, 680, 200), lin(680, 200, 680, 578), lin(680, 578, 200, 578), lin(200, 578, 200, 200), { t: 'area', x: 440, y: 390, amb: 'a0' }] }); await espera(150);
  // parede escolhida: o cômodo encosta nela
  const toca = (x, y) => { const cv = q('#dcv'), b = cv.getBoundingClientRect(), p = { pointerId: 1, pointerType: 'mouse', clientX: b.left + x * b.width / 1600, clientY: b.top + y * b.height / 1240, button: 0, bubbles: true, cancelable: true }; cv.dispatchEvent(new PointerEvent('pointerdown', { ...p, buttons: 1 })); cv.dispatchEvent(new PointerEvent('pointerup', { ...p, buttons: 0 })); };
  q('[data-f="sel"]').click(); toca(440, 578); await espera(30); t = await comodo(2, 2.5, { botao: q('[data-f="med"]') }); ok('encosta na parede escolhida', /^Abaixo de Sala, alinhado à esquerda/.test(t), t);
  const antes = q('#dbar').innerText; q('#du').click(); await espera(40); ok('desfazer tira o cômodo inteiro de uma vez', antes.includes('Dormitório 1') && q('#dbar').hidden, [antes, q('#dbar').innerText]); q('#dr').click(); await espera(40);
  // quadro de ambientes: L e C digitados → desenhar
  q('[data-aba="amb"]').click(); await espera(30); const des = i => q(`[data-des="${i}"]`); ok('botão só aparece com as duas medidas', des(3).hidden, des(3).hidden); [['l', '2,20'], ['c', '1,60'], ['pd', '2,55']].forEach(([k, v]) => { const i = q(`[data-am="3"][data-k="${k}"]`); i.value = v; i.dispatchEvent(new Event('input')); }); ok('aparece depois de medir', !des(3).hidden && des(0).hidden, [des(3).hidden, des(0).hidden]); des(3).click(); await espera(30);
  ok('janela já com as medidas do quadro', q('[data-cm="l"]').value === '2,20' && q('[data-cm="c"]').value === '1,60' && q('[data-cm="pd"]').value === '2,55' && q('#cma').value === 'a3', [q('[data-cm="l"]').value, q('#cma').value]); q('.cm-jan [data-r="1"]').click(); await espera(60); ok('quadro mostra a área do croqui', /3,52 ▦/.test(q('#aba-amb').innerText), q('#aba-amb').innerText.slice(0, 300)); r = lido(await salvar(e)); ok('quadro e croqui batem', r.quadro.includes('Dormitório 2 2,20x1,60 pd 2,55') && r.areas.includes('Dormitório 2 3,52'), r);
  // cancelar pergunta antes de perder a medida
  e = abrir(); await espera(120); q('#dbprox').click(); await espera(20); pondo('l', '3'); q('.cm-jan [data-r="0"]').click(); await espera(20); ok('cancelar com medida pergunta', !!q('.pergunta')); q('[data-pg="fica"]').click(); await espera(10); q('.cm-jan [data-r="1"]').click(); await espera(10); ok('falta o comprimento', /Informe a largura e o comprimento/.test(q('#cme').textContent) && !!janela()); pondo('l', ''); q('.cm-jan [data-r="0"]').click(); await espera(20); ok('cancelar vazio fecha direto', !janela() && !q('.pergunta')); q('#dx').click(); await espera(20); ok('sem mudança, sai sem perguntar', !q('.tela-cheia.desenho')); await e.fim;
  // croqui avulso: nome digitado
  e = abrir({ avulso: true, ambientes: [] }); await espera(150); ok('avulso pede o nome', q('#dbprox').innerText.includes('Cômodo por medidas')); await comodo(4, 3, { nome: 'Loja' }); ok('avulso segue para outro', /Outro cômodo/.test(q('#dbar').innerText), q('#dbar').innerText); await comodo(1.5, 1.8, { nome: 'Lavabo' }); r = await salvar(e); ok('avulso guarda nomes', lido(r).nomes.join() === 'Loja,Lavabo' && r.vet.length > 20, lido(r));
  // parede do vizinho 11 cm fora da linha: a área do desenho não é largura × comprimento, e o app avisa. Alinhada, não avisa
  for (const [c2, avisa] of [[2.11, true], [2, false]]) {
    e = abrir(); await espera(120); await comodo(3, 2); await comodo(3, c2); q('#dbprox').click(); await espera(20); pondo('l', '6,15'); pondo('c', '2,00'); let achou = false; for (let i = 0; i < 12 && !(achou = /^Abaixo de Sala, alinhado à esquerda/.test(q('#cmd').textContent)); i++) q('#cmt').click();
    q('.cm-jan [data-r="1"]').click(); await espera(60); const d1 = q('#ddica').textContent; q('[data-aba="amb"]').click(); await espera(60); const nota = q('[data-dif="2"]'), outra = q('[data-dif="0"]');
    ok(avisa ? 'degrau na parede do vizinho: avisa a área' : 'paredes alinhadas: sem aviso', achou && /fora da linha/.test(d1) === avisa && nota.hidden === !avisa && outra.hidden && (!avisa || /comprimento: 12,30 m². No croqui: (11,9\d|12,0\d?) m²/.test(nota.textContent)), [achou, d1, nota.textContent]); await salvar(e);
  }
  // sem escala, com desenho: pede a cota antes
  e = abrir({ itens: [lin(200, 200, 680, 200)] }); await espera(120); avisos = []; q('[data-f="med"]').click(); await espera(20); ok('sem escala avisa e escolhe a cota', /ainda não tem escala/.test(avisos[0] || '') && q('[data-f="cota"]').classList.contains('on') && !janela(), avisos); q('#dx').click(); await e.fim;
  // croqui antigo, sem espessura de parede
  e = abrir({ opcoes: { esp: 0, medicao: true }, escala: { upm: 100 }, itens: [lin(200, 200, 600, 200), lin(600, 200, 600, 500), lin(600, 500, 200, 500), lin(200, 500, 200, 200), { t: 'area', x: 400, y: 350, amb: 'a0' }] }); await espera(200); q('.modal [data-o=""], .modal [data-pg]')?.click(); await espera(30); await comodo(3, 3); r = lido(await salvar(e)); ok('sem espessura: 3 × 3 = 9 (o pintado perde a linha, como antes)', r.areas.some(x => /Cozinha (9|8,9\d)$/.test(x)) && r.medidas.join() === '3=3,3=3', r);
  // planta girada 30°: o cômodo acompanha a parede
  const g = Math.PI / 6, P = (x, y) => [600 + x * Math.cos(g) - y * Math.sin(g), 300 + x * Math.sin(g) + y * Math.cos(g)].map(v => Math.round(v * 10) / 10), qd = [[0, 0], [498, 0], [498, 378], [0, 378]];
  e = abrir({ escala: { upm: 120 }, itens: [...qd.map((p, i) => lin(...P(...p), ...P(...qd[(i + 1) % 4]))), { t: 'area', x: P(240, 180)[0], y: P(240, 180)[1], amb: 'a0' }] }); await espera(150); t = await comodo(2.4, 3); r = await salvar(e); const tortas = r.itens.filter(o => o.t === 'linha').filter(o => { const a = Math.atan2(o.a[3] - o.a[1], o.a[2] - o.a[0]) * 180 / Math.PI; return Math.abs(((a % 90) + 90) % 90 - 30) > 0.5; }).length; ok('planta girada', !tortas && lido(r).areas.some(x => /Cozinha 7,(1[5-9]|2)/.test(x)) && !r.aviso, [t, tortas, lido(r)]);
  // apagar a parede entre dois cômodos medidos não muda as medidas
  e = abrir(); await espera(120); await comodo(3, 4); await comodo(2.5, 4); const g1 = await salvar(e), vs = g1.itens.filter(o => o.t === 'linha' && Math.abs(o.a[0] - o.a[2]) < 1).sort((a, b) => a.a[0] - b.a[0]), pc = vs[1].a;
  e = abrir({ itens: structuredClone(g1.itens), escala: g1.escala, ambientes: structuredClone(g1.ambientes) }); await espera(150); q('[data-f="sel"]').click(); await espera(30); toca(pc[0], (pc[1] + pc[3]) / 2); await espera(40); const sel = q('#dsel').innerText.slice(0, 40); [...document.querySelectorAll('#dsel [data-s="del"]')][0]?.click(); await espera(60); ok("excluir a parede em comum mantém as medidas", /parede/i.test(sel) && !q('#dconf').innerText && !/⚠/.test(q('.an-lado').innerText), [sel, q('#dconf').innerText]); r = lido(await salvar(e)); ok('medidas depois de excluir', r.medidas.every(m => { const [a, b] = m.split('=').map(Number); return Math.abs(a - b) < 0.011; }), r.medidas);
  window.alert = quieto; return R;
}
