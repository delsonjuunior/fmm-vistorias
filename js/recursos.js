// Recursos técnicos da proposta completa: o que é cada um e o que ele mostra ao cliente. A empresa ajusta os textos e inclui as fotos dela em Preços › Recursos.
// eq: o equipamento da lista da empresa que libera o recurso. para: os serviços em que ele já vem marcado
export const RECURSOS = [
  { id: 'termo', t: 'Termografia', eq: 'termo', para: ['insp', 'invest', 'compra', 'pericia', 'orient'], x: 'A câmera térmica mostra as diferenças de temperatura da superfície. Partes úmidas costumam aparecer mais frias, e conexões elétricas com problema, mais quentes. Assim é possível ver até onde o problema vai antes de abrir a parede.' },
  { id: 'umid', t: 'Medidor de umidade', eq: 'umid', para: ['invest', 'compra', 'pericia', 'orient'], x: 'Compara a umidade em vários pontos da parede e do piso. As medidas delimitam a área atingida e ajudam a mostrar de onde a água vem.' },
  { id: 'dtect', t: 'Detector de tubulações e ferragens', eq: 'dtect', para: ['invest'], x: 'Localiza barras de aço, tubos e cabos dentro de paredes, pisos e lajes, sem quebrar. Orienta a investigação e evita danos nas instalações.' },
  { id: 'fiss', t: 'Medição de fissuras', eq: 'fiss', para: ['insp', 'caut', 'invest', 'auto', 'compra', 'loc', 'const', 'pericia', 'orient'], x: 'O fissurômetro mede a abertura da fissura em décimos de milímetro. A medida ajuda a avaliar a importância dela e serve de comparação no futuro.' },
  { id: 'percussao', t: 'Teste de percussão', eq: 'martelo', para: ['insp', 'receb', 'areas', 'obra', 'auto'], x: 'O som do revestimento ao toque mostra peças soltas ou ocas, que podem trincar ou cair.' },
  { id: 'nivel', t: 'Nível e caimento', eq: 'incl', para: ['receb', 'areas', 'obra', 'caut'], x: 'O inclinômetro mede a inclinação de pisos, paredes e áreas molhadas. Confirma se a água corre para o ralo e se há desnível fora do aceitável.' },
  { id: 'eletrica', t: 'Testes das instalações elétricas', eq: 'tomada', para: ['receb', 'areas', 'obra', 'compra', 'loc'], x: 'O testador e o multímetro verificam a tensão, a ligação dos fios e o aterramento de cada tomada. Apontam ligações erradas que podem danificar aparelhos ou dar choque.' },
  { id: 'medidas', t: 'Medição dos ambientes', eq: 'trena', para: ['receb', 'obra', 'const'], x: 'A trena a laser registra as medidas dos ambientes, que são comparadas com a planta ou com o memorial descritivo.' },
  { id: 'endo', t: 'Câmera endoscópica', eq: 'endo', para: ['invest'], x: 'Câmera fina, que entra em ralos, frestas e forros. Mostra o interior de locais fechados sem abertura ou com uma abertura mínima.' },
  { id: 'higro', t: 'Termo-higrômetro', eq: 'higro', para: ['invest'], x: 'Mede a temperatura e a umidade do ar. Ajuda a separar a condensação da infiltração.' },
  { id: 'tracador', t: 'Traçador de vazamento', eq: '', para: [], x: 'Um corante próprio é colocado na água para mostrar o caminho dela. Confirma a origem do vazamento sem abrir o revestimento.' },
  { id: 'drone', t: 'Imagens com drone', eq: '', para: ['insp', 'areas', 'auto', 'compra'], x: 'O drone fotografa telhados e fachadas de perto, sem andaime e sem pôr ninguém em risco. O voo depende do clima e das regras do local.' },
];
// recurso com o que a empresa mudou: { id, t, x, leg legenda, fotos [ids], tem: true ou false, dep }. Sem marcação da empresa, vale a lista de equipamentos dela
export function recursosDe(E) {
  const meus = E.recursos || [], eq = new Set((E.equipamentos || []).map(e => e.id)), junto = r => { const m = meus.find(x => x.id === r.id) || {}, o = { leg: '', fotos: [], ...r, ...Object.fromEntries(Object.entries(m).filter(([, v]) => v !== undefined)) }; o.tem = m.tem ?? (r.eq ? eq.has(r.eq) : false); return o; };
  // os criados pela empresa vêm no fim ou logo depois do recurso indicado em "dep"
  const l = RECURSOS.map(junto); for (const m of meus) { if (RECURSOS.some(r => r.id === m.id)) continue; const o = { t: '', x: '', leg: '', fotos: [], para: [], ...m, tem: m.tem !== false, meu: true }, i = l.findIndex(r => r.id === m.dep); if (i < 0) l.push(o); else l.splice(i + 1, 0, o); }
  return l;
}
// onde a empresa grava a mudança de um recurso
export function meuRecurso(E, id) { const l = (E.recursos ||= []); let m = l.find(x => x.id === id); if (!m) l.push(m = { id }); return m; }
export const fotosRecursos = E => (E.recursos || []).flatMap(r => r.fotos || []);
// os que entram na proposta: os escolhidos nela ou, sem escolha, os do tipo de serviço que a empresa tem
export const idsDoServico = (E, s) => s.prop?.rec ?? s.enviado?.rec?.map(r => r.id) ?? recursosDe(E).filter(r => r.tem && (r.para || []).includes(s.tipo)).map(r => r.id);
// prontos para o PDF. A proposta já enviada guarda os textos com que saiu; o texto mudado só nesta proposta (recTx) vale mais
export function recursosDaProposta(E, s) {
  const l = recursosDe(E), foi = s.propEm ? s.enviado?.rec || [] : [], tx = s.prop?.recTx || {};
  return idsDoServico(E, s).map(id => { const r = foi.find(x => x.id === id) || l.find(x => x.id === id) || (s.enviado?.rec || []).find(x => x.id === id); return r && { id, t: r.t, x: tx[id] ?? r.x, leg: r.leg || '', fotos: [...(r.fotos || [])] }; }).filter(r => r && r.t);
}
