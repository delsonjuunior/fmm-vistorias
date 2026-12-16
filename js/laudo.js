// Funções comuns do laudo (numeração das NCs e progresso). O PDF é gerado em pdf.js.
import { GRUPOS, itensDoTipo } from './roteiro.js';

export function progressoAmbiente(a) {
  const itens = itensDoTipo(a.tipo).flatMap(g => g.itens);
  return { total: itens.length, feitos: itens.filter(i => a.itens[i.id]?.s).length };
}

// NC-01, NC-02… na ordem do percurso (ordem dos ambientes, depois a ordem do roteiro)
export function numerarNCs(v) {
  const ordemItem = {}; let k = 0;
  for (const g of GRUPOS) for (const i of g.itens) ordemItem[i.id] = k++;
  const ordemAmb = Object.fromEntries(v.ambientes.map((a, i) => [a.id, i]));
  const ord = [...v.ncs].sort((a, b) => (ordemAmb[a.ambId] - ordemAmb[b.ambId]) || (ordemItem[a.itemId] - ordemItem[b.itemId]) || a.criadoEm.localeCompare(b.criadoEm));
  return Object.fromEntries(ord.map((n, i) => [n.id, `NC-${String(i + 1).padStart(2, '0')}`]));
}

