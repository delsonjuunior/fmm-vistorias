// Peças de formulário usadas nos cadastros e na gestão. Cada campo grava na hora, sem botão de salvar.
import { num, val } from './gestao.js';

export const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// texto de uma linha que cresce: nome, título e endereço compridos aparecem inteiros no celular. Campo com lista ou teclado próprio continua como era
export const umaLinha = (valor, ex = '', classe = '') => `<textarea class="cresce${classe ? ` ${classe}` : ''}" rows="1" enterkeyhint="done" ${ex}>${esc(valor)}</textarea>`;
export const ehTexto = (tipo, ex) => tipo === 'text' && !/\b(list|inputmode)=/.test(ex);
export const campo = (o, k, rot, ex = '', tipo = 'text') => `<label class="fld"><span>${rot}</span>${ehTexto(tipo, ex) ? umaLinha(o[k] ?? '', `data-f="${k}" ${ex}`) : `<input type="${tipo}" data-f="${k}" value="${esc(o[k] ?? '')}" ${ex}>`}</label>`;
const SOZINHO = CSS.supports('field-sizing', 'content');   // navegador antigo não ajusta a altura: o app calcula
const altura = t => { if (SOZINHO || !t.offsetParent) return; t.style.height = 'auto'; t.style.height = `${t.scrollHeight + t.offsetHeight - t.clientHeight}px`; };
document.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing && e.target.matches?.('.cresce')) { e.preventDefault(); e.target.blur(); } });
document.addEventListener('input', e => {   // antes de quem grava: não entra quebra de linha
  const t = e.target; if (!t.matches?.('.cresce')) return;
  if (/[\r\n]/.test(t.value)) { if (/LineBreak|Paragraph/.test(e.inputType) || e.data === '\n') { t.value = t.value.replace(/[\r\n]+/g, ''); setTimeout(() => t.blur()); } else t.value = t.value.trim().replace(/\s*[\r\n]+\s*/g, ' '); }   // Enter do teclado do celular: sai do campo. Texto colado ou ditado: as linhas viram uma só
  altura(t);
}, true);
if (!SOZINHO) {
  new MutationObserver(l => l.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1) [n, ...n.querySelectorAll('.cresce')].forEach(x => { if (x.matches('.cresce')) altura(x); }); }))).observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener('toggle', e => e.target.querySelectorAll?.('.cresce').forEach(altura), true);
}
export const area = (o, k, rot, ex = '') => `<label class="fld"><span>${rot}</span><textarea data-f="${k}" rows="2" ${ex}>${esc(o[k] ?? '')}</textarea></label>`;
// so: uma opção fica sempre marcada. Tocar de novo na mesma não desmarca (forma de pagamento, tipo de tarefa)
export const chips = (o, k, rot, lista, so = false) => `<div class="fld"><span>${rot}</span><div class="chips">${lista.map(([v, t]) => `<button type="button" class="chip ${o[k] === v ? 'on' : ''}" aria-pressed="${o[k] === v}" data-fc="${k}" data-v="${esc(v)}"${so ? ' data-so' : ''}>${esc(t)}</button>`).join('')}</div></div>`;
// valores: em R$, em % (guardado como fração) ou número comum
export const dinheiro = (o, k, rot, ex = '') => `<label class="fld"><span>${rot}</span><span class="com-un"><i>R$</i><input data-f="${k}" data-tn="rs" inputmode="decimal" autocomplete="off" value="${o[k] ? val(o[k]) : ''}" placeholder="0,00" ${ex}></span></label>`;
const br = (n, c = 4) => String(Math.round(n * 10 ** c) / 10 ** c).replace('.', ',');
export const numero = (o, k, rot, un = '', ex = '') => `<label class="fld"><span>${rot}</span><span class="com-un"><input data-f="${k}" data-tn="n" inputmode="decimal" autocomplete="off" value="${o[k] || o[k] === 0 ? br(o[k]) : ''}" ${ex}>${un ? `<i>${un}</i>` : ''}</span></label>`;
export const porcento = (o, k, rot, ex = '') => `<label class="fld"><span>${rot}</span><span class="com-un"><input data-f="${k}" data-tn="p" inputmode="decimal" autocomplete="off" value="${o[k] || o[k] === 0 ? br(o[k] * 100, 2) : ''}" ${ex}><i>%</i></span></label>`;
export const escolha = (o, k, rot, lista, ex = '') => `<label class="fld"><span>${rot}</span><select data-f="${k}" ${ex}>${lista.map(([v, t]) => `<option value="${esc(v)}" ${String(o[k] ?? '') === String(v) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
export const chave = (o, k, t, sub = '') => `<label class="chave"><span><b>${t}</b>${sub ? `<small>${sub}</small>` : ''}</span><input type="checkbox" role="switch" data-f="${k}" ${o[k] ? 'checked' : ''}><i></i></label>`;
// liga os campos ao objeto. grava(k) roda a cada mudança; refaz(k) roda ao sair do campo ou ao tocar numa opção
export function ligarCampos(cx, o, grava, refaz = () => {}) {
  if (!cx) return;
  cx.querySelectorAll('[data-f]').forEach(el => { const k = el.dataset.f, tn = el.dataset.tn, le = () => (el.type === 'checkbox' ? el.checked : tn ? (tn === 'p' ? num(el.value) / 100 : num(el.value)) : el.value);
    el.addEventListener(el.type === 'checkbox' || el.tagName === 'SELECT' ? 'change' : 'input', () => { o[k] = le(); grava(k); });
    el.addEventListener('change', () => { if (tn === 'rs') el.value = o[k] ? val(o[k]) : ''; refaz(k); }); });
  cx.querySelectorAll('[data-fc]').forEach(b => { b.onclick = () => { const k = b.dataset.fc, ja = o[k] === b.dataset.v; if (ja && 'so' in b.dataset) return; o[k] = ja ? '' : b.dataset.v; grava(k); refaz(k); }; });
}
// passo numerado que abre e fecha, para o que se faz uma vez só: preparar a conta e mudar de endereço. ok: já feito
export const passo = (n, t, h, ok, aberto) => `<details class="cx prep ${ok ? 'ok' : ''}" data-passo="${n}" ${aberto ? 'open' : ''}><summary><i>${ok ? '✓' : n}</i><b>${t}</b></summary><div>${h}</div></details>`;
// janela com campos: não fecha ao tocar fora, e só fecha no botão principal se ok() não devolver false
export function janela(C, titulo, html, ok, { t = 'Salvar', nao = 'Cancelar', outro = null } = {}) {
  const m = C.modal(`<h2>${esc(titulo)}</h2><div class="form">${html}</div>`, [{ t: nao, f: () => {} }, { t, prim: true, f: () => {} }, ...(outro ? [{ t: outro.t, perigo: true, f: outro.f }] : [])]);
  m.onclick = null; const b = m.querySelector('.mbot .prim');
  b.onclick = async () => { b.disabled = true; try { if (await ok(m) !== false) m.remove(); } finally { b.disabled = false; } }; return m;
}
// mostra um PDF ou uma imagem dentro do app: funciona igual no celular, no iPhone e no computador
// "Imprimir" só aparece no computador, onde o navegador abre o PDF com o botão de impressão. No celular, a impressão fica em Salvar › compartilhar. C.imprime === false tira o botão (PDF do laudo: a entrega precisa ficar registrada)
export async function telaArquivo(C, b, nome, tipo = b.type) {
  const pc = C.imprime !== false && (/pdf/.test(tipo) || /\.pdf$/i.test(nome)) && navigator.pdfViewerEnabled && matchMedia('(hover: hover) and (pointer: fine)').matches;
  const t = document.createElement('div'); t.className = 'tela-cheia ver-arq'; t.innerHTML = `<div class="tc-topo"><b>${esc(nome)}</b><div class="tc-bt">${pc ? '<button class="btn sec" data-imp>Imprimir</button>' : ''}<button class="btn sec" data-b>Salvar</button><button class="btn prim" data-f>Fechar</button></div></div><div class="tc-corpo"><div class="previa"></div></div>`;
  document.body.appendChild(t); const cx = t.querySelector('.previa'); let pdf = null; const { guardarVoltar } = await import('./seguro.js');
  const sair = () => { t.remove(); pdf?.fechar(); soltar(); }, soltar = guardarVoltar(sair); t.querySelector('[data-f]').onclick = sair; t.querySelector('[data-b]').onclick = () => C.entregar(b, /\.\w{2,5}$/.test(nome) ? nome : `${nome.slice(0, 80)}.${{ 'image/png': 'png', 'image/webp': 'webp', 'application/pdf': 'pdf' }[tipo] || 'jpg'}`);   // a foto aberta leva a legenda como nome
  if (pc) t.querySelector('[data-imp]').onclick = () => { const u = URL.createObjectURL(b); if (!window.open(u, '_blank')) C.toast('O navegador bloqueou a outra aba. Toque em "Salvar" e imprima pelo arquivo.', 5000); setTimeout(() => URL.revokeObjectURL(u), 600000); };
  if (/pdf/.test(tipo) || /\.pdf$/i.test(nome)) { try { pdf = await (await import('./artpdf.js')).folhasNaTela(b, cx); } catch (e) { cx.innerHTML = `<p class="vazio">Não foi possível abrir o PDF: ${esc(e.message)}. Use "Salvar".</p>`; } }
  else { const i = document.createElement('img'); i.src = URL.createObjectURL(b); i.alt = nome; cx.appendChild(i); }
}
