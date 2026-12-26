// Tela do ensaio: o que muda nas medições com desenho (nível por lados e pontos, perda de água pela altura e caimento com referência).
// As contas e os desenhos estão em medicoes.js. A tela do ensaio está em tecnico.js.
import { MAX_LADOS, MAX_PONTOS, REF_DE, letra, nomeLado } from './medicoes.js';
import { chips, esc, escolha, ligarCampos } from './campos.js';
import { desenhoEnsaio } from './ensaios.js';
import { lerNum } from './numero.js';

const cheio = s => String(s ?? '').trim() !== '';
const medida = (o, k, rot, un, ph = '') => `<label class="fld"><span>${rot}</span><span class="com-un"><input data-f="${k}" inputmode="decimal" autocomplete="off" value="${esc(o[k] ?? '')}" placeholder="${esc(ph)}">${un ? `<i>${un}</i>` : ''}</span></label>`;
const cfgLados = g => ({ lados: g.lados.length, pontos: Math.max(...g.lados.map(l => l.v.length)), forma: g.forma, maior: g.maior, ref: g.ref || '' });
const lado = (g, i) => `<div class="md-l"><div class="md-t"><b>${nomeLado(g, i)}</b><button class="btn mini-btn" data-gm="${i}" aria-label="Tirar o último ponto: ${nomeLado(g, i)}">− ponto</button><button class="btn mini-btn" data-ga="${i}" aria-label="Acrescentar ponto: ${nomeLado(g, i)}">+ ponto</button></div>
  <div class="md-p">${g.lados[i].v.map((x, j) => `<label><small>${letra(i)}${j + 1}</small><input data-gi="${i}" data-gj="${j}" inputmode="decimal" enterkeyhint="next" autocomplete="off" value="${esc(x)}"></label>`).join('')}</div></div>`;

// antes das leituras; no nível por lados, é a própria grade
export function antesDasLeituras(e) {
  if (e.tp === 'lados') { const g = e.grade, o = cfgLados(g); return `<div class="form" id="mdcfg"><div class="linha2">${medida(o, 'lados', g.forma === 'm' ? 'Quantas linhas' : 'Quantos lados', '')}${medida(o, 'pontos', 'Pontos em cada', '')}</div>
    ${chips(o, 'forma', 'Onde estão os pontos', [['c', 'Em volta, por lados'], ['m', 'Em linhas paralelas']], true)}${chips(o, 'maior', 'A leitura maior é a do ponto', [['baixo', 'mais baixo'], ['alto', 'mais alto']], true)}
    <p class="mini">${g.maior === 'alto' ? 'Quando se mede a altura do ponto acima de uma referência.' : 'Quando se usa nível a laser e régua: quanto mais baixo o ponto, maior a leitura.'}</p>${medida(o, 'ref', 'Limite para comparar (opcional)', 'mm', 'do projeto ou do fabricante')}</div>
    <h2>Leituras, em mm <button class="btn mini-btn" id="mdsinal">Trocar sinal ±</button></h2><p class="mini">Digite na ordem. O botão de avançar do teclado vai para o próximo ponto.</p>${g.lados.map((_, i) => lado(g, i)).join('')}`; }
  if (e.tp === 'altura') return `<div class="form" id="mdcfg">${medida({ area: e.area }, 'area', 'Área da água (opcional, para o resultado em litros)', 'm²')}</div>`;
  if (e.tp === 'caim') { const o = { modo: e.modo || '', ref: e.ref || '', refUn: e.refUn || '', refDe: e.refDe || '' }; return `<div class="form" id="mdcfg">${chips(o, 'modo', 'Como foi medido', [['', 'Desnível e distância'], ['g', 'Ângulo (°)'], ['c', 'Porcentagem (%)']], true)}
    <div class="linha2">${medida(o, 'ref', 'Mínimo para comparar (opcional)', '')}${escolha(o, 'refUn', 'Unidade', [['', '%'], ['g', 'graus (°)']])}</div>${cheio(o.ref) || o.refDe ? chips(o, 'refDe', 'De onde vem esse valor', REF_DE.map(([k, t]) => [k, t.replace(/^d[oa] /, '').replace(/^./, c => c.toUpperCase())])) : ''}</div>`; }
  return '';
}
export const desenhoDaTela = (C, e) => { const s = desenhoEnsaio(e, Math.max(300, Math.min(640, (C.app.querySelector('.pad') || C.app).clientWidth - 40)), true); return s ? s.replace('<svg ', '<svg role="img" aria-label="Desenho das leituras. Os valores estão nos campos e no resultado." ') : ''; };

// grava: guarda e atualiza a leitura e o desenho, sem redesenhar a tela. de: redesenha
export function ligarMedicoes(C, e, grava, de) {
  const { app } = C, cx = app.querySelector('#mdcfg'); if (!cx) return;
  if (e.tp !== 'lados') { const o = { modo: '', ref: '', refUn: '', refDe: '', area: '', ...e }; return ligarCampos(cx, o, k => { e[k] = o[k]; grava(); }, k => (['modo', 'ref', 'refDe', 'refUn'].includes(k) ? de() : 0)); }
  const g = e.grade, o = cfgLados(g), campos = () => [...app.querySelectorAll('[data-gi]')], n = (x, a, b) => Math.min(b, Math.max(a, Math.round(lerNum(x) || 0)));
  ligarCampos(cx, o, k => { if (['forma', 'maior', 'ref'].includes(k)) { g[k] = o[k]; grava(); } }, k => {
    if (k === 'lados') { if (!lerNum(o.lados)) return de(); const q = n(o.lados, 1, MAX_LADOS); while (g.lados.length < q) g.lados.push({ v: g.lados[0].v.map(() => '') }); while (g.lados.length > q && !g.lados.at(-1).v.some(cheio)) g.lados.pop(); if (g.lados.length > q) C.toast(`${nomeLado(g, g.lados.length - 1)} tem leituras. Apague-as antes de tirar.`, 5000); }
    if (k === 'pontos') { if (!lerNum(o.pontos)) return de(); const q = n(o.pontos, 1, MAX_PONTOS); let fica = -1; g.lados.forEach((l, i) => { while (l.v.length < q) l.v.push(''); while (l.v.length > q && !cheio(l.v.at(-1))) l.v.pop(); if (l.v.length > q) fica = i; }); if (fica >= 0) C.toast(`${nomeLado(g, fica)} continua com ${g.lados[fica].v.length} pontos, porque já tem leituras.`, 5000); }
    if (k !== 'ref') { grava(); de(); }
  });
  let ult = null; const vai = (i, j) => { const x = app.querySelector(`[data-gi="${i}"][data-gj="${j}"]`); x?.focus(); x?.select?.(); };
  campos().forEach((x, k, l) => {
    const i = +x.dataset.gi, j = +x.dataset.gj;
    x.onfocus = () => { ult = x; }; x.oninput = () => { g.lados[i].v[j] = x.value; grava(); };
    x.onkeydown = ev => { if (ev.key !== 'Enter') return; ev.preventDefault(); if (l[k + 1]) { l[k + 1].focus(); l[k + 1].select?.(); } else x.blur(); };
    // vários números colados de uma planilha entram um em cada ponto
    x.onpaste = ev => { const t = (ev.clipboardData?.getData('text') || '').trim().split(/[\s;]+/).filter(Boolean); if (t.length < 2 || !t.every(y => lerNum(y) !== null)) return; ev.preventDefault(); let q = k; for (const y of t) { const c = l[q++]; if (!c) break; g.lados[+c.dataset.gi].v[+c.dataset.gj] = y; } grava(); de(); C.toast(q > l.length ? `Entraram ${l.length - k} de ${t.length} valores: faltaram pontos.` : `${t.length} valores colados.`); };
  });
  // o botão não tira o cursor do ponto, e o teclado do celular continua aberto
  const sinal = app.querySelector('#mdsinal'); sinal.onpointerdown = ev => ev.preventDefault();
  sinal.onclick = () => { const at = document.activeElement, x = at?.dataset?.gi ? at : ult?.isConnected ? ult : null; if (!x || !cheio(x.value)) return C.toast('Toque primeiro no ponto que terá o sinal trocado.'); x.value = /^\s*-/.test(x.value) ? x.value.replace(/^\s*-\s*/, '') : `-${x.value.trim()}`; x.dispatchEvent(new Event('input', { bubbles: true })); x.focus(); };
  app.querySelectorAll('[data-ga]').forEach(b => b.onclick = () => { const l = g.lados[+b.dataset.ga]; if (l.v.length >= MAX_PONTOS) return C.toast(`Até ${MAX_PONTOS} pontos.`); l.v.push(''); grava(); de(); vai(b.dataset.ga, l.v.length - 1); });
  app.querySelectorAll('[data-gm]').forEach(b => b.onclick = () => { const i = +b.dataset.gm, l = g.lados[i], j = l.v.length; if (j < 2) return C.toast('Fica pelo menos um ponto.'); const tira = () => { l.v.pop(); grava(); de(); }; if (cheio(l.v[j - 1])) C.confirmar(`Tirar o ponto ${letra(i)}${j}, com a leitura ${l.v[j - 1]}?`, 'Tirar', tira); else tira(); });
}
