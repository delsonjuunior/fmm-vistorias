// Barra de ferramentas e linha de comando do croqui: ícones em traço, como nos programas de desenho técnico, com o nome em português e o apelido do comando.
const P = {
  sel: '<path d="M5 3l11 8-5 .8L14 17l-2.3 1.2L9 12.6 5 16z"/>', multi: '<path d="M3 3h14v14H3z" stroke-dasharray="3 2"/><path d="M6.5 10l2.5 2.5 4.5-5"/>',
  mao: '<path d="M10 2v16M2 10h16M7.5 4.5L10 2l2.5 2.5M7.5 15.5L10 18l2.5-2.5M4.5 7.5L2 10l2.5 2.5M15.5 7.5L18 10l-2.5 2.5"/>',
  linha: '<path d="M4 16L16 4"/><path d="M2.5 14.5h3v3h-3zM14.5 2.5h3v3h-3z" fill="#fff"/>', ret: '<path d="M3 5h14v10H3z"/><path d="M1.8 3.8h2.4v2.4H1.8zM15.8 13.8h2.4v2.4h-2.4z" fill="#fff"/>',
  med: '<path d="M6 3h11v9H6zM6 16h11M3 3v9M5 15l-1 2M18 15l-1 2M2 4l2-2M2 13l2-2"/>', livre: '<path d="M2 13c3-9 5-9 6-3s3 5 4 0 3-5 6-3"/>', texto: '<path d="M4 6V4h12v2M10 4v12M7.5 16h5"/>',
  porta: '<path d="M2 17h3M15 17h3M5 17V6M5 6a11 11 0 0 1 10.5 11"/>', janela: '<path d="M2 7v6M18 7v6M2 7h16M2 13h16M2 10h16"/>', escada: '<path d="M2 17h4v-4h4V9h4V5h4"/>',
  cota: '<path d="M3 4v12M17 4v12M3 10h14M6 7.5L3 10l3 2.5M14 7.5l3 2.5-3 2.5"/>', area: '<path d="M3 3h14v14H3zM3 9l6-6M3 15L15 3M5 17L17 5M11 17l6-6"/>', div: '<path d="M3 3h14v14H3z"/><path d="M10 3v14" stroke-dasharray="3 2"/>',
  mover: '<path d="M2 11h7v7H2z" stroke-dasharray="2.5 1.8"/><path d="M11 2h7v7h-7zM8 12l4-4M9.5 8H12v2.5"/>', copiar: '<path d="M3 3h10v10H3z"/><path d="M7 7h10v10H7z" fill="#fff"/>',
  girar: '<path d="M4 11a6.5 6.5 0 1 1 2 4.5M4 7v4h4"/>', espelhar: '<path d="M10 2v16" stroke-dasharray="3 2"/><path d="M8 5v10H2zM12 5v10h6z"/>', paralela: '<path d="M4 17V7a4 4 0 0 1 4-4h9M9 17v-7a2 2 0 0 1 2-2h6"/>',
  aparar: '<path d="M14 2v16M2 10h12"/><path d="M14 10h4.5" stroke-dasharray="1.8 1.8"/>', estender: '<path d="M17 2v16M2 10h7"/><path d="M9 10h7M13.5 7.5L16 10l-2.5 2.5" stroke-dasharray="none"/>',
  unir: '<path d="M4 17V4h13"/><circle cx="4" cy="4" r="2.3" fill="#fff"/>', apagar: '<path d="M3 13l8-9 6 5-7 8H6zM7 8.5l6 5.5M4 18h13"/>', limpar: '<path d="M4 6h12M8 6V4h4v2M5.5 6l1 12h7l1-12"/>',
};
export const icone = k => `<svg viewBox="0 0 20 20" aria-hidden="true">${(P[k] || '')}</svg>`;
// chave: [nome, apelidos, o que fazer]. O primeiro apelido aparece no botão
export const CMD = {
  sel: ['Selecionar', ['S', 'SELECIONAR'], ''], multi: ['Múltipla', ['MS', 'MULTIPLA'], ''], mao: ['Mover a tela', ['P', 'PAN', 'TELA'], ''],
  linha: ['Parede', ['L', 'PL', 'LINHA', 'PAREDE'], ''], ret: ['Cômodo', ['REC', 'RET', 'RETANGULO', 'COMODO'], ''], med: ['Cômodo por medidas', ['CM', 'MEDIDAS'], ''], porta: ['Porta', ['PO', 'PORTA'], ''], janela: ['Janela', ['JA', 'JANELA'], ''], escada: ['Escada', ['ES', 'ESCADA'], ''],
  livre: ['Livre', ['SK', 'LIVRE'], ''], texto: ['Texto', ['T', 'DT', 'MT', 'TEXTO'], ''],
  mover: ['Mover', ['M', 'MOVER'], 'Toque no item que vai mudar de lugar e arraste.'], copiar: ['Copiar', ['CO', 'CP', 'COPIAR'], 'Toque no item que vai ser copiado.'], girar: ['Girar 90°', ['RO', 'GIRAR', 'ROTACIONAR'], 'Toque no item que vai girar 90°.'], espelhar: ['Espelhar', ['MI', 'ESPELHAR'], 'Toque no item que vai ser espelhado.'],
  aparar: ['Aparar', ['TR', 'APARAR'], ''], estender: ['Estender', ['EX', 'ESTENDER'], ''], unir: ['Unir', ['J', 'F', 'UNIR'], ''], paralela: ['Paralela', ['O', 'PARALELA', 'DESLOCAR'], ''], apagar: ['Apagar', ['E', 'APAGAR'], ''], limpar: ['Limpar tudo', ['LIMPAR'], ''],
  cota: ['Cota', ['DIM', 'DLI', 'DAL', 'COTA'], ''], area: ['Área', ['AA', 'H', 'AREA'], ''], div: ['Dividir área', ['DIV', 'DIVIDIR'], ''],
  excluir: ['Excluir a seleção', ['DEL', 'EXCLUIR'], ''], desfazer: ['Desfazer', ['U', 'DESFAZER'], ''], refazer: ['Refazer', ['REDO', 'REFAZER'], ''], ver: ['Ver tudo', ['Z', 'ZOOM', 'VER'], ''],
};
const FIXAS = ['sel', 'multi', 'mao'], GRUPOS = [['des', 'Desenhar', ['linha', 'ret', 'med', 'porta', 'janela', 'escada', 'livre', 'texto']], ['mod', 'Modificar', ['mover', 'copiar', 'girar', 'espelhar', 'aparar', 'estender', 'unir', 'paralela', 'apagar', 'limpar']], ['med', 'Medir', ['cota', 'area', 'div']]];
// ferramentas que ficam em uso (data-f); as outras agem na hora (data-c)
export const FERRAMENTAS = ['sel', 'multi', 'mao', 'linha', 'ret', 'med', 'porta', 'livre', 'texto', 'cota', 'area', 'div', 'aparar', 'estender', 'unir', 'paralela', 'apagar'];
export const grupoDe = f => GRUPOS.find(([, , l]) => l.includes(f))?.[0];
const CURTO = { mao: 'Tela', med: 'Medidas', girar: 'Girar', limpar: 'Limpar', div: 'Dividir' };
const botao = k => { const [n, [a]] = CMD[k], id = k === 'limpar' ? ' id="dlimpa"' : '', alvo = FERRAMENTAS.includes(k) ? `data-f="${k}"` : k === 'limpar' ? '' : `data-c="${k}"`; return `<button type="button"${id} ${alvo} class="${k === 'sel' ? 'on' : ''}" title="${n} (comando ${a})">${icone(k)}<span>${CURTO[k] || n}</span>${a.length > 4 ? '' : `<kbd>${a}</kbd>`}</button>`; };
export const barraHtml = () => `<div class="ferr cad" role="toolbar" aria-label="Ferramentas" data-gr="des"><div class="fg fixas">${FIXAS.map(botao).join('')}</div><div class="fg-abas" role="tablist">${GRUPOS.map(([k, t], i) => `<button type="button" role="tab" data-gr="${k}" aria-selected="${!i}" class="${i ? '' : 'on'}">${t}</button>`).join('')}</div>${GRUPOS.map(([k, t, l]) => `<div class="fg" data-g="${k}"><em>${t}</em><div>${l.map(botao).join('')}</div></div>`).join('')}</div>`;
export const linhaHtml = () => '<div class="cmd-lin"><div class="cmd-sug" hidden></div><label><b>Comando</b><input id="dcmd" class="cmd" placeholder="digite o apelido ou o nome, e Enter" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Linha de comando"></label><span class="cmd-msg" role="status"></span></div>';

const limpo = t => t.trim().toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export const acharComando = t => { const q = limpo(t); return q ? Object.entries(CMD).find(([, c]) => c[1].includes(q))?.[0] || null : null; };
export function sugestoes(t) {
  const q = limpo(t); if (!q) return []; const nota = ([, c]) => (c[1].includes(q) ? 0 : c[1].some(a => a.startsWith(q)) ? 1 : limpo(c[0]).includes(q) ? 2 : 9);
  return Object.entries(CMD).map(e => [nota(e), e]).filter(([n]) => n < 9).sort((a, b) => a[0] - b[0]).slice(0, 6).map(([, [k, c]]) => [k, c[0], c[1][0]]);
}
// liga as abas de grupo e a linha de comando. fazer(k): executa o comando k
export function ligarBarra(m, fazer, erro) {
  const b = m.querySelector('.ferr.cad'), i = m.querySelector('#dcmd'), s = m.querySelector('.cmd-sug'); let ultimo = null, marcado = -1;
  const grupo = g => { b.dataset.gr = g; b.querySelectorAll('[role=tab]').forEach(x => { x.classList.toggle('on', x.dataset.gr === g); x.setAttribute('aria-selected', x.dataset.gr === g); }); };
  b.querySelectorAll('[role=tab]').forEach(x => { x.onclick = () => grupo(x.dataset.gr); });
  const roda = k => { ultimo = k; fazer(k); }, fecha = () => { s.hidden = true; marcado = -1; };
  const mostra = () => { const l = sugestoes(i.value); marcado = -1; s.hidden = !l.length; s.innerHTML = l.map(([k, n, a]) => `<button type="button" data-k="${k}">${icone(k)}<b>${a}</b> ${n}</button>`).join(''); s.querySelectorAll('button').forEach(x => { x.onpointerdown = e => e.preventDefault(); x.onclick = () => { i.value = ''; fecha(); i.blur(); roda(x.dataset.k); }; }); };
  i.oninput = mostra; i.onblur = fecha;
  i.onkeydown = e => {
    const op = [...s.querySelectorAll('button')];
    if (!s.hidden && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); marcado = (marcado + (e.key === 'ArrowDown' ? 1 : op.length - 1 + (marcado < 0 ? 1 : 0))) % op.length; op.forEach((x, j) => x.classList.toggle('on', j === marcado)); return; }
    if (e.key === 'Escape') { e.stopPropagation(); i.value = ''; fecha(); i.blur(); return; }
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault(); const t = i.value, k = marcado >= 0 ? op[marcado].dataset.k : t.trim() ? acharComando(t) : ultimo; i.value = ''; fecha(); i.blur(); if (k) roda(k); else if (t.trim()) erro(t.trim());
  };
  return { grupo, roda, repetir: () => ultimo && roda(ultimo), dizer: t => { m.querySelector('.cmd-msg').textContent = t; } };
}
