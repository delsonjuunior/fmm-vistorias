// Ícones das listas da gestão, do Meu dia e do Início.
const IC = {
  painel: 'M4 20V11M10 20V5M16 20v-7M21 20H3',
  prazo: 'M7 4h10M7 20h10M8 4v3.500l4 4.500 4-4.500V4M8 20v-3.500l4-4.500 4 4.500V20',
  tarefa: 'M5 12l4 4L19 6', receber: 'M12 4v16M8 8.500C8 6.500 10 6 12 6s4 .8 4 2.800-2 2.700-4 3.200-4 1.200-4 3.200S10 18 12 18s4-.5 4-2.500', pagar: 'M4 7h16v11H4zM4 11h16M8 15h3', contato: 'M4 5h16v11H9l-5 4z', proposta: 'M6 3h9l4 4v14H6zM9 12h7M9 16h5', vistoria: 'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5',
  entrega: 'M3 12l18-8-7 17-3-7z', concluir: 'M5 12l4 4L19 6', nota: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6', renovar: 'M20 11A8 8 0 1 0 18 17M20 5v6h-6', doc: 'M6 3h9l4 4v14H6zM12 11v3M12 17v.01', equip: 'M12 7v5l3 2M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16z', demanda: 'M6 5h12v15H6zM9 3h6v4H9zM9 12h6M9 16h4', obra: 'M4 18h16M6 18v-3a6 6 0 0 1 12 0v3M10 9V6h4v3',
  video: 'M4 7h11v10H4zM15 11l5-3v8l-5-3', gente: 'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3.500 19a5.500 5.500 0 0 1 11 0M16 11a2.500 2.500 0 1 0 0-5M17 14a4.500 4.500 0 0 1 3.500 5',
  agenda: 'M5 6h14v14H5zM5 10.500h14M9 3.500v4M15 3.500v4', nuvem: 'M7 18.500a4 4 0 0 1-.500-8A5.500 5.500 0 0 1 17 9a4.700 4.700 0 0 1 .500 9.500z',
  avalia: 'M12 4l2.500 5 5.500.800-4 3.900 1 5.500-5-2.600-5 2.600 1-5.500-4-3.900 5.500-.800z', relogio: 'M12 7v5l3 2M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16z', apresenta: 'M4 5h16v10H4zM12 15v3M8 21l4-3 4 3', escreve: 'M5 19l1-4L16 5l3 3L9 18zM14 7l3 3',
  lista: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01', rota: 'M12 21s7-6.200 7-11.500A7 7 0 0 0 5 9.500C5 14.800 12 21 12 21zM12 12a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z', tel: 'M5 4h4l2 5-2.5 1.500a11 11 0 0 0 5 5L15 13l5 2v4a1.500 1.500 0 0 1-1.600 1.500C10.600 20 4 13.400 3.500 5.600A1.500 1.500 0 0 1 5 4z',
};
export const ico = (k, g = 1.9) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${g}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${IC[k] || IC.lista}"/></svg>`;
// ícone de cada tipo de tarefa e o de um aviso do Meu dia. O ✓ fica só para o que já foi feito
const TAREFA = { 'Ligar ou escrever': 'tel', 'Reunião': 'gente', Visita: 'vistoria', 'Enviar proposta': 'proposta', 'Pedir documentos': 'doc', 'Escrever o laudo': 'escreve', Entregar: 'entrega', 'Apresentar o laudo': 'apresenta', Cobrar: 'receber' };
export const icoTarefa = (tipo, meio = '') => ({ meet: 'video', tel: 'tel' }[meio] || TAREFA[tipo] || 'lista');
export const icoAviso = a => (a.k === 'tarefa' ? icoTarefa(a.tt, a.meio) : a.k);
