// Funções comuns do laudo (ordem dos ambientes, pavimentos, numeração das NCs e progresso). O PDF é gerado em pdf.js.
import { TODOS_GRUPOS, gruposDoAmbiente } from './roteiro.js';

export function progressoAmbiente(a, v) {
  const itens = gruposDoAmbiente(a, v).flatMap(g => g.itens);
  return { total: itens.length, feitos: itens.filter(i => a.itens[i.id]?.s).length };
}

// Pavimentos, faixas de pavimentos-tipo e unidades da amostragem (edifícios)
export function pavNome(p) {
  if (!p) return '';
  const base = p.tipo === 'faixa' ? `${p.de === p.ate ? `${p.de}º pavimento` : `${p.de}º ao ${p.ate}º pavimento`}${p.rotulo ? ` (${p.rotulo})` : ''}` : (p.nome || 'Pavimento');
  return p.bloco ? `Bloco ${p.bloco} · ${base}` : base;
}
export const pavDe = (v, a) => (a?.pavId ? (v.pavs || []).find(p => p.id === a.pavId) : null);
export const nomeAmb = (v, a) => { const p = pavDe(v, a); return p ? `${pavNome(p)} · ${a.nome}` : a.nome; };

// Ordem do percurso: ambientes sem pavimento, depois cada pavimento na ordem da lista, depois os pacotes e o geral
export function ambientesOrdenados(v) {
  const idx = Object.fromEntries((v.pavs || []).map((p, i) => [p.id, i + 1]));
  const peso = a => (a.tipo === 'G' ? 3e6 : a.tipo === 'P' ? 2e6 : (idx[a.pavId] || 0) * 1000);
  return v.ambientes.map((a, i) => ({ a, k: peso(a) + i })).sort((x, y) => x.k - y.k).map(x => x.a);
}

// Planta (croqui) de cada ambiente: a do pavimento, se ele tiver uma; senão a planta geral
export function plantaDoAmb(v, a) { const p = pavDe(v, a); return p?.planta || v.planta || null; }
export function plantas(v) {
  const out = [];
  if (v.planta) out.push({ chave: 'geral', nome: '', planta: v.planta, ambs: v.ambientes.filter(a => !pavDe(v, a)?.planta) });
  for (const p of v.pavs || []) if (p.planta) out.push({ chave: p.id, nome: pavNome(p), planta: p.planta, ambs: v.ambientes.filter(a => a.pavId === p.id) });
  return out;
}

// NC-01, NC-02… na ordem do percurso (ordem dos ambientes, depois a ordem do roteiro). AN: anomalia (cautelar e inspeção); MP: manifestação patológica
// Na revisão do laudo, a ficha antiga mantém o número que já tinha (n.num) e a nova continua a contagem.
export const prefixo = v => ({ cautelar: 'AN', inspecao: 'AN', patologia: 'MP' }[v.tipoLaudo] || 'NC');
export function numerarNCs(v) {
  const ordemItem = {}; let k = 0;
  for (const g of TODOS_GRUPOS) for (const i of g.itens) ordemItem[i.id] = k++;
  const ordemAmb = Object.fromEntries(ambientesOrdenados(v).map((a, i) => [a.id, i]));
  const ord = [...v.ncs].sort((a, b) => (ordemAmb[a.ambId] - ordemAmb[b.ambId]) || ((ordemItem[a.itemId] ?? 9e9) - (ordemItem[b.itemId] ?? 9e9)) || a.criadoEm.localeCompare(b.criadoEm));
  const pre = prefixo(v); let ult = Math.max(0, ...v.ncs.map(n => n.num || 0));
  return Object.fromEntries(ord.map(n => [n.id, `${pre}-${String(n.num || ++ult).padStart(2, '0')}`]));
}
// ordem pelo número da ficha (com 100 fichas ou mais, a ordem alfabética erraria)
export const porNum = nums => (a, b) => parseInt(nums[a.id].slice(3), 10) - parseInt(nums[b.id].slice(3), 10);

// Foto usada no laudo: a cópia anotada, senão a enquadrada, senão a original
export const fotoLaudo = f => f.vis || f.enqId || f.id;
const idsFoto = f => [f.id, f.vis, f.enqId];
export const idsPlanta = p => (p ? [p.id, p.idMed, p.desenho?.fundoId, ...(p.hist || []).flatMap(idsPlanta)] : []);
// Todas as fotos da vistoria (para excluir, copiar ou exportar)
export function todasFotos(v) {
  return [...new Set([
    ...v.ambientes.map(a => a.fotoGeral),
    ...v.ncs.flatMap(n => [...n.fotos.flatMap(idsFoto), ...(n.rev?.fotos || []).flatMap(idsFoto)]),
    ...(v.fotosImovel || []).flatMap(idsFoto), ...(v.artFotos || []).map(f => f.id),
    ...idsPlanta(v.planta), ...(v.pavs || []).flatMap(p => idsPlanta(p.planta)),
    ...(v.croqui?.folhas || []).flatMap(f => idsPlanta(f.planta)),
    ...(v.invest?.ens || []).flatMap(e => (e.fotos || []).flatMap(idsFoto)),
    ...(v.fotosObra || []).flatMap(idsFoto), ...(v.cautelar?.situacao?.img ? idsFoto(v.cautelar.situacao.img) : []),
    v.assinatura?.id, v.cautelar?.assOcupante?.id,
  ].filter(Boolean))];
}
