// Funções comuns do laudo (ordem dos ambientes, pavimentos, numeração das NCs e progresso). O PDF é gerado em pdf.js.
import { TODOS_GRUPOS, gruposDoAmbiente, docsDe } from './roteiro.js';
import { acessoDe } from './cautelar.js';
import { fotosGerais } from './fotosgerais.js';
import { semResultado } from './revisao.js';

export function progressoAmbiente(a, v) {
  const itens = gruposDoAmbiente(a, v).flatMap(g => g.itens);
  return { total: itens.length, feitos: itens.filter(i => a.itens[i.id]?.s).length };
}

// Contagem dos itens. Previsto: o que existe no local. Verificado: só o que foi olhado ou testado (conforme ou com ficha).
// Item sem resposta ou marcado como não avaliado nunca conta como verificado, e a conclusão do laudo depende disso.
export function contarItens(v) {
  const n = { C: 0, NC: 0, IN: 0, NA: 0, '': 0 };
  for (const a of v.ambientes) for (const g of gruposDoAmbiente(a, v)) for (const i of g.itens) n[a.itens[i.id]?.s || '']++;
  const ver = n.C + n.NC, nao = n.NA + n[''];
  return { ver, nao, prev: ver + nao, c: n.C, nc: n.NC, inex: n.IN, vazio: n[''] };
}
// 'visto': algo foi verificado ali; 'inex': tudo foi dado como inexistente; 'nao': nada foi verificado
export function situacaoAmb(a, v) {
  const l = gruposDoAmbiente(a, v).flatMap(g => g.itens).map(i => a.itens[i.id]?.s || '');
  return !l.length || l.some(s => s === 'C' || s === 'NC') ? 'visto' : l.every(s => s === 'IN') ? 'inex' : 'nao';
}
// Sem nada verificado não há o que concluir: sai só a prévia. Vale também para a nova vistoria sem nenhum resultado marcado.
// A cautelar em que a entrada foi recusada, ou em que não havia ninguém, registra justamente isso
export const nadaVerificado = v => (v.tipoLaudo === 'parecer' ? nadaEscrito(v) : (!contarItens(v).ver || semResultado(v)) && !(v.tipoLaudo === 'cautelar' && ['nao', 'aus'].includes(acessoDe(v))));
export const textoNada = v => (v.tipoLaudo === 'parecer' ? 'Nenhum capítulo foi escrito' : contarItens(v).ver ? 'Nenhuma ficha tem o resultado da nova vistoria' : 'Nenhum item foi verificado');
// parecer: não há checklist; conta o que foi escrito
const nadaEscrito = v => { const o = v.parecer || {}, tem = s => String(s || '').trim() !== ''; return !v.ncs.length && !tem(o.conc) && !(o.caps || []).some(c => tem(c.txt) || c.fotos?.length) && !(o.ques || []).some(q => tem(q.p) || tem(q.r)); };
// enumeração depois de dois-pontos: se algum nome já tem vírgula ou "e", separa com ponto e vírgula
export const listaClara = l => (l.length > 1 && l.some(x => /,| e /.test(x)) ? l.join('; ') : l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} e ${l.at(-1)}`);
// documentos: vale como resposta marcar os recebidos ou dizer que nenhum foi recebido
export const docsRespondidos = v => !!v.docsNenhum || docsDe(v).some(d => v.documentos?.[d.k]);
// motivo de um item não ter sido avaliado, como sai no laudo
export const motivoNA = r => { const t = String(r?.s === 'NA' ? r.motivo || 'motivo não informado' : 'sem resposta').trim(); return t.charAt(0).toLowerCase() + t.slice(1); };

// Energia, água e gás no dia: null é sem resposta, e o laudo diz isso. Na cautelar, na inspeção e na investigação não se pergunta
export const FORN = [['energia', 'Energia'], ['agua', 'Água'], ['gas', 'Gás']];
export const pedeForn = v => ['recebimento', 'obra', 'areas', 'compra', 'locacao'].includes(v.tipoLaudo || 'recebimento');
export const semForn = v => (pedeForn(v) ? FORN.filter(([k]) => v.vistoria[k] !== true && v.vistoria[k] !== false).map(x => x[1].toLowerCase()) : []);
// motivo que não bate com a resposta dada em Dados: "Sem energia" num dia em que havia energia
export const motivoContra = (v, m) => pedeForn(v) && FORN.some(([k, t]) => String(m || '').toLowerCase() === `sem ${t.toLowerCase()}` && v.vistoria[k] === true);
// Até a versão 3.3, tratamento, energia, água, gás e parte dos documentos já vinham marcados num laudo novo. Num laudo daqueles, ainda não emitido, vale conferir
export const antesDe34 = v => { const [m, n] = String(v.versao || '0.0').split('.').map(Number); return m < 3 || (m === 3 && n < 4); };
export function preMarcadas(v) {
  if (v.emitidoEm || v.padOk || v.tipoLaudo === 'croqui' || !antesDe34(v)) return [];
  const sn = x => (x === true ? 'sim' : x === false ? 'não' : 'sem resposta'), d = docsDe(v), rec = d.filter(x => v.documentos?.[x.k]).map(x => x.t);
  return [v.cliente?.tratamento && ['Tratamento do contratante', v.cliente.tratamento], ...(pedeForn(v) ? FORN.map(([k, t]) => [`${t} no dia da vistoria`, sn(v.vistoria[k])]) : []),
    d.length && v.tipoLaudo !== 'patologia' && ['Documentos recebidos', rec.join(', ') || 'nenhum']].filter(Boolean);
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

// Nome do documento no meio da frase, sempre no masculino: "este laudo", "do parecer". Quem escolhe é a pessoa, na compra e no parecer
export const ESPECIES = { par: 'parecer', ass: 'parecer', per: 'laudo', con: 'laudo', rel: 'relatório', que: 'documento' };
export const palavra = v => (v?.tipoLaudo === 'compra' ? (v.compra?.doc === 'parecer' ? 'parecer' : 'laudo') : v?.tipoLaudo === 'parecer' ? ESPECIES[v.parecer?.doc] || 'parecer' : 'laudo');
export const Palavra = v => { const p = palavra(v); return p.charAt(0).toUpperCase() + p.slice(1); };
// Texto fixo escrito para laudo, usado também no parecer e no relatório: troca a palavra. "Laudo de terceiro", "laudo do perito" e o nome da tela "Layout do laudo" ficam
export const naPalavra = (v, t) => (palavra(v) === 'laudo' ? t : t.replace(/\b([Ll])audo\b(?! (?:de terceiro|do perito|pericial))/g, (m, l, i, s) => (/Layout do $/.test(s.slice(0, i)) ? m : l === 'L' ? Palavra(v) : palavra(v))));

// NC-01, NC-02… na ordem do percurso (ordem dos ambientes, depois a ordem do roteiro). AN: anomalia (cautelar e inspeção); MP: manifestação patológica; OC: ocorrência (compra e locação); CT: constatação (parecer)
// Na revisão do laudo, a ficha antiga mantém o número que já tinha (n.num) e a nova continua a contagem.
export const prefixo = v => ({ cautelar: 'AN', inspecao: 'AN', patologia: 'MP', compra: 'OC', locacao: 'OC', parecer: 'CT' }[v.tipoLaudo] || 'NC');
export function numerarNCs(v) {
  const ordemItem = {}; let k = 0;
  for (const g of TODOS_GRUPOS) for (const i of g.itens) ordemItem[i.id] = k++;
  const ordemAmb = Object.fromEntries(ambientesOrdenados(v).map((a, i) => [a.id, i]));
  const ord = [...v.ncs].sort((a, b) => (ordemAmb[a.ambId] - ordemAmb[b.ambId]) || ((ordemItem[a.itemId] ?? 9e9) - (ordemItem[b.itemId] ?? 9e9)) || ((a.ord ?? 1e6) - (b.ord ?? 1e6)) || a.criadoEm.localeCompare(b.criadoEm));   // ord: ordem escolhida pela pessoa, no parecer
  const pre = prefixo(v); let ult = Math.max(0, ...v.ncs.map(n => n.num || 0));
  return Object.fromEntries(ord.map(n => [n.id, `${pre}-${String(n.num || ++ult).padStart(2, '0')}`]));
}
// ordem pelo número da ficha (com 100 fichas ou mais, a ordem alfabética erraria)
export const porNum = nums => (a, b) => parseInt(nums[a.id].slice(3), 10) - parseInt(nums[b.id].slice(3), 10);

// Foto usada no laudo: a cópia anotada, senão a enquadrada, senão a original
export const fotoLaudo = f => f.vis || f.enqId || f.id;
// Anexos do laudo, com letras seguidas (A, B, C…): ART, croqui de medidas, termo da cautelar (ou ciência das partes, na locação) e os que a pessoa juntou
export const letrasAnexos = ks => new Map(ks.map((k, i) => [k, (i > 25 ? 'A' : '') + String.fromCharCode(65 + i % 26)]));
export const temTermo = v => { const c = v.cautelar; return v.tipoLaudo === 'locacao' ? v.loc?.cie !== 'nao' : v.tipoLaudo === 'cautelar' && !!((c?.ocupante && !['nao', 'aus'].includes(c.acesso)) || c?.assOcupante); };
export const letrasDoLaudo = v => letrasAnexos([v.opcionais?.art && 'art', v.opcionais?.croqui && plantas(v).some(p => p.planta.idMed || p.planta.idsDet?.length) && 'croqui', temTermo(v) && 'termo', ...(v.anexos || []).filter(a => a.pags.length).map(a => a.id)].filter(Boolean));

// Número do laudo: "007/2026" e "7-2026" são o mesmo. As revisões de um laudo usam o mesmo número e se ligam por "origem"
const chaveNumero = s => { const t = String(s || '').trim(), m = t.match(/^(\d{1,6})\s*[-/_.]\s*(\d{4})\b/); return m ? (Number(m[1]) ? `${Number(m[1])}/${m[2]}` : '') : t.toLowerCase(); };
export const semNumero = v => !chaveNumero(v.numero);
export const rotuloNum = v => (semNumero(v) ? 'sem número' : v.numero);   // nas telas: "000/2026" é só o número provisório
export function numeroRepetido(v, todos) {
  const k = chaveNumero(v.numero), porId = new Map(todos.map(x => [x.id, x])); if (!k) return null; porId.set(v.id, v);
  const raiz = x => { const foi = new Set(); while (x.origem && porId.has(x.origem) && !foi.has(x.id)) { foi.add(x.id); x = porId.get(x.origem); } return x.origem || x.id; };
  return todos.find(x => x.id !== v.id && x.tipoLaudo !== 'croqui' && chaveNumero(x.numero) === k && raiz(x) !== raiz(v)) || null;
}

export const idsFoto = f => [f.id, f.vis, f.enqId, ...(f.term ? [f.term.id, f.term.vis, f.term.enqId] : [])];   // e a térmica, quando a foto é um par
export const idsPlanta = p => (p ? [p.id, p.idMed, ...(p.idsDet || []), p.desenho?.fundoId, ...(p.hist || []).flatMap(idsPlanta)] : []);
// na locação: fotos das chaves e dos medidores, da entrada e da saída
export const fotosEntrega = v => (v.loc ? [...(v.loc.chFotos || []), ...(v.loc.chFotosS || []), ...Object.values(v.loc.med || {}).flatMap(m => [...(m.fotos || []), ...(m.fotosS || [])])] : []);
// as fotos com legenda, de todas as listas do trabalho
export const listaFotos = v => [...(v.ambientes || []).flatMap(a => [...fotosGerais(a), ...(a.ent?.fotos || [])]), ...fotosEntrega(v), ...(v.ncs || []).flatMap(n => [...n.fotos, ...(n.rev?.fotos || [])]), ...(v.fotosImovel || []), ...(v.fotosObra || []), ...(v.invest?.ens || []).flatMap(e => e.fotos || []), ...(v.parecer?.caps || []).flatMap(c => c.fotos || [])];
// Todas as fotos da vistoria (para excluir, copiar ou exportar)
export function todasFotos(v) {
  return [...new Set([
    ...listaFotos(v).flatMap(idsFoto), ...(v.artFotos || []).map(f => f.id),
    ...idsPlanta(v.planta), ...(v.pavs || []).flatMap(p => idsPlanta(p.planta)),
    ...(v.croqui?.folhas || []).flatMap(f => idsPlanta(f.planta)),
    ...(v.anexos || []).flatMap(a => a.pags.map(p => p.id)), ...(v.cautelar?.situacao?.img ? idsFoto(v.cautelar.situacao.img) : []),
    v.assinatura?.id, v.cautelar?.assOcupante?.id, v.inspecao?.auto?.ass?.id, ...(v.loc?.ass || []).map(x => x.img), ...(v.emitidos || []).flatMap(e => [e.id, e.dig?.id]),   // e os PDFs já gerados, que ficam guardados, com o assinado digitalmente
  ].filter(Boolean))];
}
