// Lista de materiais para os reparos do laudo: o que comprar, o que especificar, quanto e em que serviço entra. Regras; a tela está em telamateriais.js e o PDF em pdfmateriais.js.
// v.listaMat: { it: { id do catálogo: { fora, add, q, p, o } }, mais: [{ id, t, f, e, q, p, o }] }. q quantidade; p produto de referência; o observação
// O catálogo do app não traz marcas. O produto de referência é escrito por quem usa e fica neste aparelho (E.produtos), para ser sugerido na lista seguinte.
import { uid } from './db.js';
import { tratamentos, plural } from './analise.js';
import { semAcento } from './catalogo.js';
import { material, MATERIAIS } from './terapias.js';

const COM_TRAT = ['inspecao', 'patologia', 'compra'], CAMPOS = ['q', 'p', 'o'], MAX_PROD = 6;
const txt = s => String(s ?? '').trim(), dados = y => ({ fora: !!y?.fora, ...Object.fromEntries(CAMPOS.map(k => [k, txt(y?.[k])])) });

// em: tratamentos do laudo que usam o material. proj: só entra em serviço que pede projeto
export function materiais(v) {
  if (!COM_TRAT.includes(v.tipoLaudo)) return [];
  const m = new Map(), L = v.listaMat || {}, it = L.it || {}, por = id => { if (!m.has(id)) m.set(id, { ...material(id), em: [] }); return m.get(id); };
  for (const x of tratamentos(v)) for (const id of x.t.mt || []) if (MATERIAIS[id]) por(id).em.push(x);
  for (const [id, y] of Object.entries(it)) if (y.add && MATERIAIS[id]) por(id);
  return [...[...m.values()].map(x => ({ ...x, ...dados(it[x.id]), proj: x.em.length > 0 && x.em.every(y => y.t.qm === 'eng') })),
    ...(L.mais || []).filter(x => txt(x.t)).map(x => ({ id: x.id, t: txt(x.t), f: txt(x.f), e: txt(x.e), n: '', em: [], proj: false, meu: true, ...dados(x) }))];
}
export const naLista = v => materiais(v).filter(x => !x.fora);
export const temLista = v => materiais(v).length > 0;
// os serviços do laudo e o que cada um usa do que ficou na lista
export function servicosDaLista(v) { const on = new Set(naLista(v).map(x => x.id)); return tratamentos(v).map(x => ({ ...x, mats: (x.t.mt || []).filter(id => on.has(id)).map(material) })).filter(x => x.mats.length); }
export function fraseLista(v) {
  const l = naLista(v), q = l.filter(x => x.q).length, p = l.filter(x => x.p).length; if (!l.length) return 'nenhum material na lista';
  return [plural(l.length, 'material', 'materiais'), q && `${q} com quantidade`, p && `${p} com produto`].filter(Boolean).join('\u00A0· ');
}

// ---------- mudanças ----------
const caixa = v => (v.listaMat ||= {});
const meu = (v, id) => (v.listaMat?.mais || []).find(x => x.id === id);
const limpar = v => { const L = v.listaMat; if (!L) return; for (const [id, y] of Object.entries(L.it || {})) if (!Object.values(y).some(Boolean)) delete L.it[id]; if (L.it && !Object.keys(L.it).length) delete L.it; if (L.mais && !L.mais.length) delete L.mais; if (!Object.keys(L).length) delete v.listaMat; };
export function anotar(v, id, k, valor) { const o = meu(v, id) || ((caixa(v).it ||= {})[id] ||= {}); if (txt(valor)) o[k] = valor; else delete o[k]; limpar(v); }
// material que algum tratamento já usa e tinha saído: só volta. Os outros entram como acrescentados à mão
export function doCatalogo(v, id) { if (materiais(v).some(x => x.id === id && x.em.length)) return devolver(v, id); const o = ((caixa(v).it ||= {})[id] ||= {}); o.add = true; delete o.fora; }
export function acrescentar(v, x) { const n = { id: uid(), t: txt(x.t), f: txt(x.f), e: txt(x.e) }; (caixa(v).mais ||= []).push(n); return n.id; }
// o que veio dos tratamentos sai da lista mas pode voltar; o que foi acrescentado à mão sai de vez
export function tirar(v, id) {
  if (meu(v, id)) v.listaMat.mais = v.listaMat.mais.filter(x => x.id !== id);
  else if (materiais(v).find(x => x.id === id)?.em.length) ((caixa(v).it ||= {})[id] ||= {}).fora = true;
  else if (v.listaMat?.it) delete v.listaMat.it[id];
  limpar(v);
}
export function devolver(v, id) { if (v.listaMat?.it?.[id]) delete v.listaMat.it[id].fora; limpar(v); }

// ---------- produtos que a empresa já usou ----------
const chaveProd = x => (x.meu ? `x:${semAcento(x.t).trim()}` : x.id);
export const produtosDe = (E, x) => E.produtos?.[chaveProd(x)] || [];
export function lembrarProduto(E, x, nome) {
  const n = txt(nome); if (!n) return false; const k = chaveProd(x), l = produtosDe(E, x); if (l[0] === n) return false;
  (E.produtos ||= {})[k] = [n, ...l.filter(y => semAcento(y) !== semAcento(n))].slice(0, MAX_PROD); return true;
}
export function esquecerProdutos(E, x) { if (!E.produtos) return; delete E.produtos[chaveProd(x)]; if (!Object.keys(E.produtos).length) delete E.produtos; }

export const CUIDADOS = [
  'Antes de comprar, peça a ficha técnica e confira se o produto atende ao que está em "O que especificar".',
  'Feche a quantidade com quem vai executar, depois de medir. Ela muda com a área, a espessura e a perda.',
  'Na entrega, confira a validade, o lote e se a embalagem está fechada. Guarde a nota fiscal e a ficha técnica.',
  'Siga o preparo, o consumo, o número de demãos e o tempo de secagem que o fabricante indica.',
  'Produtos aplicados um sobre o outro precisam ser compatíveis. Na dúvida, pergunte ao fabricante.',
  'Guarde em lugar seco e à sombra. Produto inflamável fica longe de fogo e de tomada.',
];
