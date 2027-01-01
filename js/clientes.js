// Cadastro de clientes: regras e ligação com os laudos. As telas estão em telaclientes.js.
// O laudo guarda uma cópia dos dados: mudar o cadastro não altera laudo já feito.
import * as db from './db.js';
import { TIPOS_IMOVEL, docsDe } from './roteiro.js';
import { DOCS_INSP, situacaoDoc, proximaSugerida, ehAuto } from './roteiro-inspecao.js';
import { dataRef } from './revisao.js';
import { idsPlanta } from './laudo.js';
import { lerEnd, juntarEnd } from './logradouro.js';

export const cheio = s => s !== false && !!String(s ?? '').trim();   // false aparece nas listas montadas com "condição && texto": é vazio
const digs = s => String(s || '').replace(/\D/g, '');
export const simples = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const copia = o => JSON.parse(JSON.stringify(o ?? null));

export const PERFIS = [['cond', 'Condomínio'], ['pessoa', 'Pessoa'], ['empresa', 'Empresa']];
export const nomePerfil = k => (PERFIS.find(p => p[0] === k) || PERFIS[1])[1];
export const PAPEIS = ['Síndico(a)', 'Subsíndico(a)', 'Administradora', 'Zelador(a)', 'Gerente predial', 'Portaria', 'Conselho', 'Proprietário(a)', 'Cônjuge ou companheiro(a)', 'Familiar', 'Locatário(a)', 'Corretor(a)', 'Advogado(a)', 'Responsável da obra', 'Construtora', 'Financeiro', 'Outro'];
export const COMO_CHEGOU = ['Indicação', 'Site', 'Instagram', 'Google', 'Administradora', 'Construtora ou imobiliária', 'Advogado(a)', 'Cliente antigo', 'Outro'];
export const FUNCOES = [['laudo', 'Recebe o laudo'], ['visita', 'Abre o imóvel e acompanha a vistoria'], ['aprova', 'Aprova a proposta'], ['cobra', 'Recebe a cobrança']];
export const TIPOS_ED = [...TIPOS_IMOVEL.map(t => [t.id, t.id === 'edificio' ? 'Edifício ou condomínio' : t.nome]), ['obra', 'Obra (vistorias cautelares)']];
export const nomeTipoEd = k => (TIPOS_ED.find(t => t[0] === k) || ['', 'Imóvel'])[1];
export const ehPredio = ed => ['edificio', 'galpao'].includes(ed?.tipo);

export const clienteNovo = (perfil = 'cond', x = {}) => ({ id: db.uid(), perfil, trat: { pessoa: '', empresa: 'Empresa', cond: 'Condomínio' }[perfil], condicao: { pessoa: 'proprietario', empresa: 'representante', cond: 'sindico' }[perfil],
  nome: '', doc: '', telefone: '', email: '', cep: '', endereco: '', cidade: '', origem: '', indicadoPor: '', obs: '', fotoId: null, arquivado: false, cuida: '', vistoria: '', contatos: [], edifs: [], ...x });
export const edNova = (x = {}) => ({ id: db.uid(), tipo: 'apartamento', nome: '', unidade: '', construtora: '', cep: '', endereco: '', cidade: '', area: '', ocup: '', habite: '', uso: '', nEd: '', nPav: '', nTipo: '', nSub: '', nUn: '', nElev: '', vagas: '', expo: '', tip: {}, tipObs: '', anam: {}, docs: {}, mais: [], inicio: '', fotoId: null, obs: '', ...x });
export const contatoNovo = (x = {}) => ({ id: db.uid(), nome: '', papel: '', trat: '', telefone: '', email: '', doc: '', obs: '', faz: [], ...x });

export const nomeEd = ed => [ed.nome, ed.unidade].filter(cheio).join(' · ') || ed.endereco || nomeTipoEd(ed.tipo);
export const nomeCli = c => c.nome || c.edifs?.map(nomeEd)[0] || 'Cliente sem nome';
// "Síndico(a)" vira "síndica" ou "síndico"
export const papelTxt = ct => (ct.trat ? String(ct.papel || '').replace(/o\(a\)/, ct.trat === 'Sra.' ? 'a' : 'o').replace(/r\(a\)/, ct.trat === 'Sra.' ? 'ra' : 'r') : String(ct.papel || '')).toLowerCase();   // sem o tratamento, fica "síndico(a)": o app não adivinha
// quem responde pelo cliente: no condomínio, o síndico
export const responsavel = c => (c.contatos || []).find(x => /^síndico/i.test(x.papel)) || (c.contatos || []).find(x => x.faz?.includes('aprova')) || (c.perfil === 'pessoa' ? null : c.contatos?.[0]) || null;

// ---------- documentos ----------
const DOCS_UNID = [
  { k: 'memorial', t: 'Memorial descritivo', q: 'lista os materiais prometidos: é a base do laudo de recebimento' },
  { k: 'planta', t: 'Planta da unidade', q: 'base do croqui e do nome dos ambientes' },
  { k: 'manual', t: 'Manual do proprietário', q: 'traz os prazos de garantia e os cuidados de uso (ABNT NBR 14037)' },
  { k: 'projetos', t: 'Projetos de arquitetura, estrutura e instalações', q: 'mostram o que foi previsto e evitam furos em tubulações' },
  { k: 'contrato', t: 'Contrato de compra ou de obra', q: 'define o escopo, os prazos e quem responde por cada parte' },
  { k: 'entrega', t: 'Termo de vistoria ou de entrega das chaves', q: 'a data da entrega é o início da contagem das garantias' },
  { k: 'matricula', t: 'Matrícula do imóvel', q: 'identifica o dono, a área averbada e as alterações registradas' },
  { k: 'iptu', t: 'Carnê do IPTU', q: 'traz a área lançada pela prefeitura' },
  { k: 'habite', t: 'Habite-se', q: 'mostra a idade e a regularidade da construção' },
  { k: 'reclam', t: 'Reclamações à construtora e respostas', q: 'comprovam quando o problema foi comunicado' },
  { k: 'reformas', t: 'Documentos das reformas (projeto, ART ou RRT)', q: 'mostram o que mudou depois da entrega' },
  { k: 'laudos', t: 'Laudos anteriores', q: 'permitem comparar a evolução das anomalias' },
];
const DOCS_OBRA = [
  { k: 'obraDesc', t: 'Projeto ou descrição da obra', q: 'define o que será feito e os riscos para os vizinhos' },
  { k: 'cronograma', t: 'Cronograma da obra', q: 'as vistorias cautelares precisam ficar prontas antes do início' },
  { k: 'estudoArea', t: 'Estudo da área de influência (solo, fundação e escavação)', q: 'base para escolher quais imóveis vistoriar' },
  { k: 'lista', t: 'Lista dos imóveis a vistoriar', q: 'com endereço e contato de cada vizinho' },
  { k: 'alvaraObra', t: 'Alvará da obra', q: 'comprova que a obra foi aprovada na prefeitura', val: true },
  { k: 'artObra', t: 'ART ou RRT da obra', q: 'mostra quem responde pela execução' },
  { k: 'redes', t: 'Cadastro das redes enterradas', q: 'água, esgoto, gás e energia que passam pelo trecho' },
];
export const docsDoEd = ed => [...(ehPredio(ed) ? DOCS_INSP : ed.tipo === 'obra' ? DOCS_OBRA : DOCS_UNID), ...(ed.mais || []).map(m => ({ k: m.k, t: m.t, meu: true, val: true, q: 'documento incluído por você' }))];
export const SIT_DOC = { r: 'Recebido', p: 'Pedido', x: 'Não existe', a: 'Não se aplica' };
export function resumoDocsEd(ed, hoje) {
  const l = docsDoEd(ed).map(d => { const r = ed.docs?.[d.k] || {}; return { d, r, s: r.s === 'p' ? { t: 'Pedido', c: 'pd' } : situacaoDoc(d, r, hoje) }; });
  return { l, tem: l.filter(x => x.r.s === 'r').length, pedidos: l.filter(x => x.r.s === 'p').length, sem: l.filter(x => !x.r.s).length, venc: l.filter(x => x.s.t === 'Vencido') };
}

// ---------- ligação com os laudos ----------
const ler = (o, p) => p.split('.').reduce((x, k) => x?.[k], o);
const por = (o, p, val) => { const ks = p.split('.'); ks.slice(0, -1).forEach(k => { o = o[k] ??= {}; }); o[ks.at(-1)] = val; };
// cada linha liga um campo do laudo (p) a um campo do cadastro (o[k])
function pares(v, c, ed) {
  const R = responsavel(c), l = [['Nome', 'cliente.nome', c, 'nome'], ['CPF ou CNPJ', 'cliente.cpf', c, 'doc'], ['Telefone', 'cliente.telefone', cheio(c.telefone) || !R ? c : R, 'telefone'], ['E-mail', 'cliente.email', cheio(c.email) || !R ? c : R, 'email']];
  if (ed && v.tipoLaudo === 'cautelar') { if (ed.tipo === 'obra') l.push(['Obra', 'cautelar.obra.desc', ed, 'nome'], ['Responsável pela obra', 'cautelar.obra.executora', ed, 'construtora'], ['Endereço da obra', 'cautelar.obra.endereco', ed, 'endereco'], ['Início da obra', 'cautelar.obra.inicio', ed, 'inicio']); }
  else if (ed && ed.tipo !== 'obra') {
    const curto = ['compra', 'parecer', 'locacao'].includes(v.tipoLaudo);   // estes não perguntam a construtora nem a área do memorial
    l.push(['Edificação', 'imovel.empreendimento', ed, 'nome'], ['Unidade', 'imovel.unidade', ed, 'unidade'], ...(curto ? [] : [['Construtora', 'imovel.construtora', ed, 'construtora']]), ['Endereço', 'imovel.endereco', ed, 'endereco'], ['Cidade', 'imovel.cidade', ed, 'cidade'], ...(curto ? [] : [['Área', 'imovel.areaMemorial', ed, 'area']]));
    if (v.inspecao) { l.push(...[['Início da ocupação', 'ocup'], ['Habite-se', 'habite'], ['Uso', 'uso'], ['Edificações', 'nEd'], ['Pavimentos', 'nPav'], ['Andares-tipo', 'nTipo'], ['Subsolos', 'nSub'], ['Unidades', 'nUn'], ['Elevadores', 'nElev'], ['Vagas', 'vagas'], ['Ambiente em volta', 'expo'], ['Observações da edificação', 'tipObs']].map(([r, k]) => [r, `inspecao.${k}`, ed, k])); if (R) l.push(['Responsável legal', 'inspecao.resp.nome', R, 'nome'], ['Documento do responsável', 'inspecao.resp.doc', R, 'doc']); }
  }
  return l;
}
// quem compra ainda não é dono; quem já avaliou uma compra não é "interessado" nos outros laudos; e locador, locatário e administradora só existem na locação
const DA_LOC = { locador: 'proprietario', locatario: 'responsavel', imobiliaria: 'representante' };
export function condicaoNo(v, c) {
  if (v.tipoLaudo === 'locacao') return DA_LOC[c.condicao] || c.condicao === 'representante' ? c.condicao : 'locador';
  const k = DA_LOC[c.condicao] || c.condicao; return v.tipoLaudo === 'compra' ? (k === 'representante' ? k : 'interessado') : k === 'interessado' ? v.cliente.condicao : k;
}
// leva o cadastro para o laudo. tudo: também troca o que já estava preenchido
export function paraLaudo(v, c, ed, tudo = false) {
  let n = 0; v.clienteId = c.id; v.edId = ed?.id || '';
  const novo = !cheio(v.cliente.nome) || tudo;
  // cadastro ainda sem o tratamento: o que já foi escolhido no laudo para a mesma pessoa continua
  const fica = ['Sr.', 'Sra.'].includes(v.cliente.tratamento) && (!cheio(v.cliente.nome) || simples(v.cliente.nome) === simples(c.nome)) ? v.cliente.tratamento : '';
  if (novo) { v.cliente.tratamento = c.trat || fica; if (v.tipoLaudo !== 'cautelar') v.cliente.condicao = condicaoNo(v, c); }
  for (const [, p, o, k] of pares(v, c, ed)) { const a = ler(v, p), b = o[k]; if (cheio(b) && String(a ?? '').trim() !== String(b).trim() && (tudo || !cheio(a) || (p === 'inspecao.uso' && novo) || (p === 'inspecao.nEd' && a === '1'))) { por(v, p, b); n++; } }
  const R = responsavel(c);
  if (R && c.perfil !== 'pessoa' && cheio(R.nome) && (tudo || !cheio(v.cliente.repr))) v.cliente.repr = [R.nome, papelTxt(R)].filter(Boolean).join(', ');
  if (R && v.inspecao && !v.inspecao.resp.cargo && /^síndico|^administradora|^proprietário/i.test(R.papel)) v.inspecao.resp.cargo = R.papel;
  if (ed && v.tipoLaudo !== 'cautelar' && ed.tipo !== 'obra') {
    v.imovel.tipo = ed.tipo;
    if (v.inspecao) for (const g of ['tip', 'anam']) for (const [k, x] of Object.entries(ed[g] || {})) if ((Array.isArray(x) ? x.length : cheio(x)) && (tudo || !(v.inspecao[g][k]?.length))) v.inspecao[g][k] = copia(x);
    docsParaLaudo(v, ed, tudo);
  }
  return n;
}
// documentos da inspeção: o que tem resposta de um lado e falta do outro, ou está com validade mais nova. Devolve os códigos
export function docsDiferentes(v, ed) {
  const L = v.inspecao?.docs || {}, E = ed?.docs || {}, sim = r => ['r', 'x', 'a'].includes(r?.s), nova = (a, b) => a.s === 'r' && b.s === 'r' && (a.val || '') > (b.val || ''), ks = DOCS_INSP.map(d => d.k);
  const mesmo = (a, b) => a.s === 'r' && b?.s === 'p' && !!b.val && (a.val || '') <= b.val;   // vencido, e o novo já foi pedido
  return { trazer: ks.filter(k => sim(E[k]) && (!L[k]?.s || nova(E[k], L[k]))), levar: ks.filter(k => sim(L[k]) && (sim(E[k]) ? nova(L[k], E[k]) : !mesmo(L[k], E[k]))) };
}
const docCopia = (r, a) => ({ ...a, s: r.s, em: r.em || a?.em || '', val: r.val || a?.val || '', obs: r.obs || a?.obs || '' });
export function docsParaLaudo(v, ed, tudo = true) {
  if (!v.inspecao) return docsDe(v).forEach(d => { if (ed.docs?.[d.k]?.s === 'r') v.documentos[d.k] = true; });
  const L = v.inspecao.docs; docsDiferentes(v, ed).trazer.filter(k => tudo || !L[k]?.s).forEach(k => { L[k] = docCopia(ed.docs[k], L[k]); });
  DOCS_INSP.forEach(({ k }) => { const r = ed.docs?.[k]; if (r?.s === 'p' && r.ped && !L[k]?.s) L[k] = { ...L[k], ped: r.ped }; });
}
export function docsParaCadastro(v, ed) { docsDiferentes(v, ed).levar.forEach(k => { ed.docs[k] = docCopia(v.inspecao.docs[k], ed.docs[k]); }); }
// o que está diferente entre o laudo e o cadastro
export const diferencas = (v, c, ed) => pares(v, c, ed).map(([r, p, o, k]) => ({ r, laudo: String(ler(v, p) ?? '').trim(), cad: String(o[k] ?? '').trim(), p, o, k })).filter(d => d.laudo !== d.cad && !(d.k === 'nEd' && d.laudo === '1' && !d.cad) && !(d.k === 'uso' && d.laudo === 'Residencial' && !d.cad) && digsIguais(d));
const digsIguais = d => !(/CPF|Telefone|Documento/.test(d.r) && digs(d.laudo) && digs(d.laudo) === digs(d.cad));
// leva o laudo para o cadastro: completa o que falta e, com tudo, troca o que está diferente
export function paraCadastro(v, c, ed, tudo = false) {
  let n = 0;
  diferencas(v, c, ed).forEach(d => { if (cheio(d.laudo) && (tudo || !cheio(d.cad))) { d.o[d.k] = d.laudo; n++; } });
  if (c.perfil === 'pessoa' && ['Sr.', 'Sra.'].includes(v.cliente.tratamento) && (tudo || !c.trat)) c.trat = v.cliente.tratamento;
  if (ed && v.inspecao) {
    for (const k of ['uso', 'nEd']) if (!cheio(ed[k]) && cheio(v.inspecao[k])) ed[k] = v.inspecao[k];   // vêm preenchidos no laudo e não contam como diferença
    for (const g of ['tip', 'anam']) for (const [k, x] of Object.entries(v.inspecao[g] || {})) if ((Array.isArray(x) ? x.length : cheio(x)) && (tudo || !(ed[g][k]?.length))) ed[g][k] = copia(x);
    docsParaCadastro(v, ed);
  } else if (ed) docsDe(v).forEach(d => { if (v.documentos?.[d.k] && docsDoEd(ed).some(x => x.k === d.k) && !ed.docs[d.k]?.s) ed.docs[d.k] = { s: 'r' }; });
  return n;
}

// cliente e imóvel que um laudo descreve
function doLaudo(v) {
  // sem o tratamento escolhido, o nome e o documento dizem se é condomínio ou empresa; senão, é uma pessoa e o tratamento fica por escolher
  const c = v.cliente || {}, im = v.imovel || {}, O = v.cautelar?.obra, trat = c.tratamento || (/^(condom[ií]nio|edif[ií]cio|residencial)\s/i.test((c.nome || '').trim()) ? 'Condomínio' : digs(c.cpf).length === 14 ? 'Empresa' : ''), pred = v.tipoLaudo === 'inspecao' || v.tipoLaudo === 'areas';
  const contato = { telefone: c.telefone || '', email: c.email || '' };
  let cli;
  // laudo do prédio pedido pelo síndico em nome próprio: o cliente é o condomínio, e o síndico entra como contato
  if (pred && ['Sr.', 'Sra.', ''].includes(trat) && c.condicao === 'sindico' && cheio(im.empreendimento)) cli = { perfil: 'cond', trat: 'Condomínio', condicao: 'sindico', nome: im.empreendimento.trim(), contatos: cheio(c.nome) ? [{ nome: c.nome.trim(), papel: 'Síndico(a)', trat, doc: c.cpf || '', ...contato, faz: ['laudo', 'aprova'] }] : [] };
  else cli = { perfil: trat === 'Empresa' ? 'empresa' : trat === 'Condomínio' ? 'cond' : 'pessoa', trat, condicao: c.condicao === 'locador' ? 'proprietario' : c.condicao, nome: (c.nome || '').trim(), doc: c.cpf || '', ...contato };
  const ed = O ? (cheio(O.desc) || cheio(O.endereco) ? { tipo: 'obra', nome: O.desc?.trim() || '', construtora: O.executora || '', endereco: O.endereco || '', inicio: O.inicio || '', cidade: im.cidade || '' } : null)
    : cheio(im.endereco) || cheio(im.empreendimento) ? { tipo: im.tipo || 'apartamento', nome: im.empreendimento || '', unidade: pred ? '' : im.unidade || '', construtora: im.construtora || '', endereco: im.endereco || '', cidade: im.cidade || '', area: im.areaMemorial || '' } : null;
  return { cli, ed };
}
export function acharCliente(lista, x) {
  const d = digs(x.doc), n = simples(x.nome);
  return lista.find(c => d.length >= 11 && digs(c.doc) === d) || lista.find(c => n && simples(c.nome) === n && !(d.length >= 11 && digs(c.doc).length >= 11)) || null;
}
export function acharEd(c, x) {
  const e = simples(x.endereco), n = simples(x.nome), u = simples(x.unidade);
  return (c.edifs || []).find(k => (k.tipo === 'obra') === (x.tipo === 'obra') && simples(k.unidade) === u && ((e && simples(k.endereco) === e) || (n && simples(k.nome) === n && (!e || !cheio(k.endereco))))) || null;
}
export const podeCadastrar = v => v.tipoLaudo !== 'croqui' && !v.clienteId && cheio(doLaudo(v).cli.nome);
// guarda o cliente e o imóvel de um laudo no cadastro. Devolve { c, ed, novo }
export function cadastrar(v, lista) {
  const x = doLaudo(v); let c = acharCliente(lista, x.cli), novo = false, ed = null;
  if (!c) { c = clienteNovo(x.cli.perfil, { ...x.cli, contatos: (x.cli.contatos || []).map(contatoNovo) }); lista.push(c); novo = true; }
  else (x.cli.contatos || []).forEach(k => { if (!c.contatos.some(y => simples(y.nome) === simples(k.nome))) c.contatos.push(contatoNovo(k)); });
  if (x.ed) { ed = acharEd(c, x.ed); if (!ed) { ed = edNova(x.ed); c.edifs.push(ed); } }
  paraCadastro(v, c, ed); v.clienteId = c.id; v.edId = ed?.id || '';
  return { c, ed, novo };
}

// ---------- vencimentos: documentos, próxima inspeção e fim da locação ----------
const maisMeses = (iso, m) => { const d = new Date(`${iso}T12:00`); d.setMonth(d.getMonth() + m); return d.toISOString().slice(0, 10); };
export function proximaInsp(v) { const m = Number(v.inspecao?.prox?.meses) || (v.inspecao && proximaSugerida(v).meses), d = dataRef(v); return m && d ? maisMeses(d, m) : ''; }
// avisos do cliente em ordem de data: [{ tipo: 'doc'|'insp'|'loc', ed, t, data, dias }]
export function vencimentos(c, vs, hoje, ate = 60) {
  const out = [], dias = d => Math.round((new Date(`${d}T12:00`) - new Date(`${hoje}T12:00`)) / 864e5);
  for (const ed of c.edifs || []) {
    for (const d of docsDoEd(ed)) { const r = ed.docs?.[d.k]; if (r?.s === 'r' && r.val && dias(r.val) <= ate) out.push({ tipo: 'doc', ed, t: d.t, data: r.val, dias: dias(r.val) }); }
    const l = vs.filter(v => v.tipoLaudo === 'inspecao' && v.emitidoEm && v.edId === ed.id).sort((a, b) => dataRef(b).localeCompare(dataRef(a)))[0], p = l && proximaInsp(l);
    if (p && dias(p) <= Math.max(ate, 180)) out.push({ tipo: 'insp', ed, t: `Próxima ${ehAuto(l) ? 'autovistoria' : 'inspeção'} predial`, data: p, dias: dias(p) });
  }
  // contrato de locação perto do fim: hora de combinar a vistoria de saída. O aviso some quando ela é criada, ou um mês depois da data
  for (const v of vs) {
    const f = v.tipoLaudo === 'locacao' && v.loc?.fase === 'ent' && v.emitidoEm && v.loc.contrato?.fim; if (!f || dias(f) > Math.max(ate, 45) || dias(f) < -30 || vs.some(x => x.origem === v.id || (x.loc?.ent && [v.id, v.origem].includes(x.loc.ent.id)))) continue;
    out.push({ tipo: 'loc', vid: v.id, ed: (c.edifs || []).find(e => e.id === v.edId) || { nome: v.imovel?.empreendimento || '', unidade: v.imovel?.unidade || '', endereco: v.imovel?.endereco || '', tipo: v.imovel?.tipo || 'apartamento' }, t: 'Fim do contrato de locação', data: f, dias: dias(f) });
  }
  return out.sort((a, b) => a.data.localeCompare(b.data));
}

// ---------- começar um laudo com a estrutura de outro ----------
export async function copiarPlanta(p) {
  if (!p) return null; const x = copia(p); delete x.hist; let t = JSON.stringify(x);
  for (const id of new Set(idsPlanta(x).filter(Boolean))) { const n = await db.copiarFoto(id); if (n) t = t.split(`"${id}"`).join(`"${n}"`); }
  return { ...JSON.parse(t), rev: undefined };
}
// pavimentos, ambientes e plantas; sem respostas, fichas nem fotos
export async function levarEstrutura(de, para, plantas = true) {
  const m = {}; para.pavs = [];
  for (const p of de.pavs || []) { const id = db.uid(); m[p.id] = id; para.pavs.push({ ...copia(p), id, planta: plantas ? await copiarPlanta(p.planta) : null }); }
  const l = de.ambientes.filter(a => a.tipo !== 'G' && a.tipo !== 'P').map(a => ({ id: db.uid(), nome: a.nome, sigla: a.sigla, tipo: a.tipo, pavId: m[a.pavId], itens: {}, extras: copia(a.extras) || [], ...(a.gruposOff ? { gruposOff: copia(a.gruposOff) } : {}) }));
  const g = para.ambientes.findIndex(a => a.tipo === 'G' || a.tipo === 'P'); para.ambientes.splice(g < 0 ? para.ambientes.length : g, 0, ...l);
  if (plantas && de.planta) para.planta = await copiarPlanta(de.planta);
  if (plantas && (de.planta || para.pavs.some(p => p.planta))) para.opcionais.croqui = true;
  if (de.amostra) para.amostra = undefined;
}
export const rotLocal = v => (['inspecao', 'patologia'].includes(v.tipoLaudo) ? ['local', 'locais'] : v.cautelar?.objeto === 'viario' ? ['trecho', 'trechos'] : ['ambiente', 'ambientes']);
export const resumoEstrutura = v => { const n = v.ambientes.filter(a => a.tipo !== 'G' && a.tipo !== 'P').length, p = (v.pavs || []).length, q = (v.planta ? 1 : 0) + (v.pavs || []).filter(x => x.planta).length; const rot = rotLocal(v); return n ? [`${n} ${rot[n > 1 ? 1 : 0]}`, p && `${p} ${p > 1 ? 'pavimentos' : 'pavimento'}`, q && (q > 1 ? `${q} plantas` : 'croqui')].filter(Boolean).join(', ') : ''; };

// ---------- consulta pública de CEP e CNPJ (só quando a pessoa toca em Buscar) ----------
const pedir = async url => { const c = new AbortController(), t = setTimeout(() => c.abort(), 9000); try { const r = await fetch(url, { signal: c.signal }); if (!r.ok) throw new Error(r.status === 404 ? 'não encontrado' : `erro ${r.status}`); return await r.json(); } finally { clearTimeout(t); } };
const nomeProprio = s => String(s || '').trim().toLowerCase().replace(/(^|[\s.\-/(])(\p{L})/gu, (m, a, b) => a + b.toUpperCase()).replace(/ (D[aeo]s?|E|Em)(?= )/g, x => x.toLowerCase())
  .replace(/\b(Ii|Iii|Iv|Vi|Vii|Viii|Ix|Xi|Xii|Epp|Me|Sn)\b/g, x => x.toUpperCase()).replace(/ S\.?\/?a\.?$/i, ' S.A.').replace(/ Ltda\.?( |$)/, ' Ltda.$1');   // a Receita manda tudo em maiúsculas
export async function buscarCep(cep) {
  const d = digs(cep); if (d.length !== 8) throw new Error('o CEP tem 8 números');
  let r; try { r = await pedir(`https://viacep.com.br/ws/${d}/json/`); if (r.erro) throw new Error('não encontrado'); return { rua: r.logradouro, bairro: r.bairro, cidade: `${r.localidade}/${r.uf}` }; }
  catch (e) { if (e.message === 'não encontrado') throw e; r = await pedir(`https://brasilapi.com.br/api/cep/v1/${d}`); return { rua: r.street, bairro: r.neighborhood, cidade: `${r.city}/${r.state}` }; }
}
// põe a rua, o bairro e a cidade do CEP em um cadastro, mantendo o número e o complemento já digitados. CEP único da cidade não traz rua: fica a que estava. Devolve se havia número
export async function preencherCep(o) { const r = await buscarCep(o.cep), p = lerEnd(o.endereco); o.endereco = juntarEnd({ ...p, rua: r.rua || p.rua, bairro: r.bairro || p.bairro }); o.cidade = r.cidade; return !!p.num; }
export async function buscarCnpj(cnpj) {
  const d = digs(cnpj); if (d.length !== 14) throw new Error('o CNPJ tem 14 números');
  const r = await pedir(`https://brasilapi.com.br/api/cnpj/v1/${d}`);
  return { nome: nomeProprio(r.razao_social), fantasia: nomeProprio(r.nome_fantasia), endereco: juntarEnd({ rua: nomeProprio([r.descricao_tipo_de_logradouro, r.logradouro].filter(Boolean).join(' ')), num: r.numero, compl: nomeProprio(r.complemento), bairro: nomeProprio(r.bairro) }), cidade: r.municipio ? `${nomeProprio(r.municipio)}/${r.uf}` : '', cep: String(r.cep || '').replace(/^(\d{5})(\d{3})$/, '$1-$2'), telefone: r.ddd_telefone_1 || '', email: String(r.email || '').toLowerCase(), situacao: r.descricao_situacao_cadastral || '' };
}

// ---------- atalhos ----------
export const linkZap = (tel, txt = '') => { const d = digs(tel); return d.length >= 10 ? `https://wa.me/${d.length > 11 ? d : `55${d}`}${txt ? `?text=${encodeURIComponent(txt)}` : ''}` : ''; };
export const linkRota = x => { const q = [x.endereco, x.cidade].filter(cheio).join(', '); return q ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(q)}` : ''; };
export const linkMapa = x => { const q = [x.endereco, x.cidade].filter(cheio).join(', '); return q ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}` : ''; };
export const mascaraCep = s => digs(s).slice(0, 8).replace(/^(\d{5})(\d)/, '$1-$2');
// pedido de documentos. quem: nome da pessoa; para: "o trabalho em Edifício X"; lista: [{ t, obs }]
export const textoPedido = (quem, para, lista, empresa) => `Olá${cheio(quem) ? `, ${quem.trim().split(' ')[0]}` : ''}! Para ${para}, precisamos ${lista.length > 1 ? 'dos documentos abaixo' : 'deste documento'}:\n\n${lista.map(d => `• ${d.t}${d.obs ? `: ${d.obs}` : ''}`).join('\n')}\n\nPode enviar por aqui, em PDF ou em foto legível. Se algum não existir, é só avisar.\n\n${empresa}`;
export const quemResponde = c => responsavel(c)?.nome || (c.perfil === 'pessoa' ? c.nome : '');
