// Comprovante de um recebimento ou de uma despesa: foto ou PDF guardado junto do lançamento. A prova do aceite (aceite.js) usa a mesma gravação.
import * as db from './db.js';
import { esc, telaArquivo } from './campos.js';

// a foto é reduzida; o PDF fica como veio. Devolve { id, nome, tipo }
export async function guardarArquivo(f) { const b = f.type.startsWith('image/') ? await db.prepararFoto(f, 2000) : f, id = db.uid(), tipo = b.type || f.type; await db.salvarFoto(id, new Blob([b], { type: tipo })); return { id, nome: f.name, tipo }; }

// p: { tem: o que já está guardado, novo: o arquivo escolhido agora }. Nada é gravado antes de a janela ser confirmada
export const provaDe = l => ({ tem: l.prova || null, novo: null });
export const campoProva = (p, rot = 'Comprovante') => { const n = p.novo?.name || p.tem?.nome; return `<div class="fld prova"><span>${rot}</span><div class="linha-c"><label class="btn sec">${n ? 'Trocar' : 'Anexar foto ou PDF'}<input type="file" accept="image/*,application/pdf" data-pnovo hidden></label>${p.tem && !p.novo ? '<button type="button" class="btn sec" data-pver>Ver</button>' : ''}${n ? '<button type="button" class="btn sec" data-ptira>Tirar</button>' : ''}</div>${n ? `<p class="mini">${esc(n)}</p>` : ''}</div>`; };
export function ligarProva(C, cx, p, refaz) {
  const q = s => cx.querySelector(s); if (!q('[data-pnovo]')) return;
  q('[data-pnovo]').onchange = e => { const f = e.target.files[0]; if (!f) return; if (!/^image\/|pdf/.test(f.type || '') && !/\.pdf$/i.test(f.name)) return C.toast('Escolha uma foto ou um PDF.', 3500); p.novo = f; refaz(); };
  if (q('[data-pver]')) q('[data-pver]').onclick = () => verProva(C, p.tem); if (q('[data-ptira]')) q('[data-ptira]').onclick = () => { p.novo = null; p.tem = null; refaz(); };
}
export async function verProva(C, a) { const b = await db.lerFoto(a.id); if (b) telaArquivo(C, b, a.nome, a.tipo); else C.toast('O arquivo não está neste aparelho.', 3500); }
// na confirmação: grava o arquivo novo e põe em l. Devolve a limpeza do antigo, para depois que o lançamento estiver gravado, ou null se não deu
export async function fecharProva(C, l, p) {
  const ant = l.prova; if (p.novo) { try { l.prova = await guardarArquivo(p.novo); } catch (e) { C.toast(`O comprovante não foi guardado: ${e.message}`, 5000); return null; } } else if (!p.tem) delete l.prova;
  return async () => { if (ant && ant.id !== l.prova?.id) await db.excluirFoto(ant.id); };
}
