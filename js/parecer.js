// Parecer técnico: documento livre, com capítulos escritos por quem assina. Aqui ficam as regras, sem tela: tipos de documento, capítulos sugeridos,
// marcas do texto, quesitos e citações de fotos e fichas. Usado nas telas (telaparecer.js), nas pendências e no PDF (pdfparecer.js).
// Base: Código de Processo Civil (arts. 465 a 477) e ABNT NBR 13752. Textos próprios.
import { uid } from './db.js';
import { norma, nomeNorma } from './normas.js';
import { minuscula } from './catalogo.js';
import { numerarNCs } from './laudo.js';
import { TIPOS_LAUDO, OPCOES_LAUDO } from './roteiro.js';
import { ehAuto } from './roteiro-inspecao.js';

const cheio = s => String(s ?? '').trim() !== '';
export const ehPar = v => v?.tipoLaudo === 'parecer';

// t, d: nome e explicação na escolha; nome: como o documento é chamado no texto; sobre, capa: as linhas do título na capa; ctrl: tipo na folha de controle
// vist: resposta de partida para "houve vistoria?"; jud: pede os dados do processo; conc: a conclusão faz falta (r), vale conferir (a) ou não existe ('')
export const ESPECIE = {
  par: { t: 'Parecer técnico', d: 'Responde a uma dúvida técnica de quem contratou, com ou sem ida ao local.', nome: 'Parecer Técnico', sobre: 'ANÁLISE TÉCNICA', capa: 'Parecer\nTécnico', ctrl: 'Parecer técnico (consulta)', vist: '', conc: 'r' },
  ass: { t: 'Parecer do assistente técnico', d: 'Analisa o laudo do perito em nome de uma das partes do processo.', nome: 'Parecer Técnico', sobre: 'ASSISTÊNCIA TÉCNICA JUDICIAL', capa: 'Parecer\nTécnico', ctrl: 'Parecer do assistente técnico (Código de Processo Civil, art. 477, § 1º)', vist: '', jud: true, conc: 'r' },
  per: { t: 'Laudo pericial', d: 'Para quem foi nomeado perito. Descreve o método e responde a todos os quesitos.', nome: 'Laudo Pericial', sobre: 'PERÍCIA DE ENGENHARIA', capa: 'Laudo\nPericial', ctrl: 'Laudo pericial (Código de Processo Civil, art. 473)', vist: 'sim', jud: true, conc: 'r' },
  con: { t: 'Laudo de constatação', d: 'Registra o estado de um local numa data. Não trata de causa, responsável nem solução.', nome: 'Laudo de Constatação', sobre: 'VISTORIA TÉCNICA', capa: 'Laudo de\nConstatação', ctrl: 'Vistoria de constatação (ABNT NBR 13752:2024, itens 6.4.1 e 7.3.3.1)', vist: 'sim', conc: 'a' },
  rel: { t: 'Relatório técnico', d: 'Registra uma visita, uma vistoria acompanhada, uma reunião ou o andamento de um serviço.', nome: 'Relatório Técnico', sobre: 'REGISTRO TÉCNICO', capa: 'Relatório\nTécnico', ctrl: 'Relatório técnico', vist: 'sim', conc: 'a' },
  que: { t: 'Quesitos técnicos', d: 'Perguntas ao perito, para o advogado juntar ao processo.', nome: 'Documento de Quesitos Técnicos', sobre: 'ASSISTÊNCIA TÉCNICA JUDICIAL', capa: 'Quesitos\nTécnicos', ctrl: 'Quesitos técnicos (Código de Processo Civil, art. 465, § 1º)', vist: 'nao', jud: true, conc: '' },
};
export const especie = v => ESPECIE[v.parecer?.doc] || ESPECIE.par;
export const JUDICIAIS = Object.keys(ESPECIE).filter(k => ESPECIE[k].jud);   // peças de um processo: não vão para a lista que o condomínio recebe
// nome do trabalho nas listas e nos avisos; no parecer, o tipo de documento; na inspeção predial, a finalidade
export const nomeTipo = v => (ehPar(v) ? especie(v).t : (ehAuto(v) ? OPCOES_LAUDO.find(t => t.o === 'auto') : TIPOS_LAUDO.find(t => t.id === v.tipoLaudo))?.nome || 'Laudo');

// Capítulos que o app sugere: [título, tipo, o que escrever]. Tipo: txt (texto e fotos), ques (quesitos) ou fichas. Todos podem mudar de nome, de ordem ou sair
export const CAPITULOS = {
  caso: ['O caso', 'txt', 'O que aconteceu, desde quando e qual é a dúvida. Diga quem deu cada informação.'],
  crono: ['Cronologia', 'txt', 'Datas e fatos em ordem, um por linha, com o documento que comprova cada um.'],
  ver: ['O que foi verificado', 'txt', 'O que você viu, mediu ou leu, ainda sem opinião. Cite as fotos e os documentos.'],
  ana: ['Análise técnica', 'txt', 'O que cada evidência mostra, com qual norma ou referência ela foi comparada e quais explicações foram descartadas.'],
  res: ['Resumo do laudo do perito', 'txt', 'O que o perito concluiu e por qual método, com o número das folhas do processo.'],
  acordo: ['Pontos de concordância', 'txt', 'Em que o laudo do perito está correto. Reconhecer isso dá força às divergências.'],
  diverg: ['Pontos de divergência', 'txt', 'Um subtítulo para cada ponto: o que o laudo diz, o que a evidência mostra e a norma ou a medição que apoia.'],
  acomp: ['Vistoria acompanhada', 'txt', 'Data, quem estava, o que o perito examinou e o que ficou sem exame.'],
  hist: ['Histórico do processo', 'txt', 'Resumo do pedido, da defesa e do que o juízo quer esclarecer, com o número das folhas.'],
  met: ['Método', 'txt', 'Como o trabalho foi feito: documentos lidos, vistoria, medições, ensaios e critério de comparação. Explique por que o método é aceito na área.'],
  vis: ['Vistoria', 'txt', 'Dia, hora, quem estava e o que foi examinado em cada local.'],
  imo: ['Descrição do imóvel', 'txt', 'Tipo, pavimentos, sistema construtivo, acabamentos, idade aparente e uso no dia da vistoria.'],
  fic: ['O que foi constatado', 'fichas', ''],
  fei: ['O que foi feito', 'txt', 'Dia, local, quem participou e o objetivo da visita ou da reunião.'],
  nex: ['O que não foi examinado', 'txt', 'Locais fechados, itens sem acesso e testes que não foram feitos, com o motivo.'],
  rec: ['Recomendações', 'txt', 'O que fazer, em que ordem, quem executa e qual projeto ou ART é preciso.'],
  qtd: ['Quantidades e custos', 'txt', 'Serviços, quantidades, fonte dos preços e data de referência.'],
  pro: ['Próximos passos', 'txt', 'Quem faz o quê e até quando.'],
  ques: ['Quesitos', 'ques', ''],
};
const SUGERIDOS = { par: ['caso', 'ver', 'ana'], ass: ['res', 'acordo', 'diverg', 'ques'], per: ['hist', 'met', 'vis', 'ana', 'ques'], con: ['imo', 'fic', 'nex'], rel: ['fei', 'fic', 'nex', 'pro'], que: ['caso', 'ques'] };
export const novoCap = m => ({ id: uid(), m, k: CAPITULOS[m]?.[1] || 'txt', t: CAPITULOS[m]?.[0] || '', txt: '', fotos: [], lay: '' });
export const sugeridos = doc => (SUGERIDOS[doc] || SUGERIDOS.par).map(novoCap);
export const dicaCap = c => CAPITULOS[c.m]?.[2] || 'Escreva o capítulo. Uma linha em branco separa os parágrafos.';
// o que ainda pode ser acrescentado: os modelos que não estão no documento. Quesitos e fichas entram uma vez só
export const maisCaps = v => { const tem = new Set(v.parecer.caps.map(c => c.m)), ks = new Set(v.parecer.caps.map(c => c.k)); return Object.entries(CAPITULOS).filter(([m, [, k]]) => !tem.has(m) && (k === 'txt' || !ks.has(k))).map(([m, [t]]) => [m, t]); };

export const processoVazio = () => ({ num: '', vara: '', autor: '', reu: '', perito: '', laudo: '', parte: '' });
export function parecerVazio(d) { const doc = ESPECIE[d] ? d : 'par'; return { doc, assunto: '', obj: '', vist: ESPECIE[doc].vist, proc: processoVazio(), caps: sugeridos(doc), ques: [], docs: '', refs: '', lim: '', conc: '', mot: false }; }
export function completar(v) {   // trabalho gravado sem algum campo
  const o = v.parecer || {}, p = parecerVazio(o.doc);
  v.parecer = { ...p, ...o, doc: p.doc, proc: { ...p.proc, ...o.proc }, caps: (o.caps || p.caps).map(c => ({ ...c, fotos: c.fotos || [] })), ques: o.ques || [] };
}

// ---------- o que já foi escrito ----------
export const PARTES = { autor: 'autor', reu: 'réu' };
export const usaProcesso = v => !!especie(v).jud || Object.values(v.parecer.proc).some(cheio);
export const temVistoria = v => v.parecer.vist === 'sim';
export const respondido = (v, q) => (v.parecer.doc === 'que' ? cheio(q.p) : cheio(q.r) || (v.parecer.doc === 'ass' && !!q.ps));   // do assistente técnico, a posição já vale
export const capPronto = (v, c) => (c.k === 'ques' ? v.parecer.ques.length > 0 && v.parecer.ques.every(q => respondido(v, q)) : c.k === 'fichas' ? v.ncs.length > 0 : cheio(c.txt));
export const capVazio = (v, c) => !cheio(c.txt) && !c.fotos.length && !(c.k === 'ques' && v.parecer.ques.length) && !(c.k === 'fichas' && v.ncs.length);
export const capFichas = v => v.parecer?.caps.find(c => c.k === 'fichas');
export const numCap = (v, c) => 3 + v.parecer.caps.filter(x => !capVazio(v, x) || x === c).indexOf(c);   // 1 Identificação, 2 Objetivo; capítulo vazio não sai no documento
export const titCap = c => (cheio(c.t) ? c.t.trim() : 'Capítulo sem título');
// trocar o tipo do documento: o que foi escrito fica; os capítulos vazios dão lugar aos sugeridos para o tipo novo
export function trocarEspecie(v, doc) {
  const P = v.parecer, de = ESPECIE[P.doc], ficam = P.caps.filter(c => !capVazio(v, c)), usados = new Set();
  const novos = sugeridos(doc).map(s => { const j = ficam.find(c => c.m === s.m || (s.k !== 'txt' && c.k === s.k)); if (j) usados.add(j.id); return j || s; }), sobra = ficam.filter(c => !usados.has(c.id)), q = novos.findIndex(c => c.k === 'ques');
  novos.splice(q < 0 ? novos.length : q, 0, ...sobra); P.caps = novos;
  if (!P.vist || P.vist === de?.vist) P.vist = ESPECIE[doc].vist; P.doc = doc;
}

// ---------- marcas do texto ----------
// "## " subtítulo; "- " lista; "1. " lista numerada; **negrito**; [Foto 3] e [CT-02] são citações feitas pelos botões. Cada linha é um parágrafo
const CITA = /\[(Foto \d{1,3}|CT-\d{2,3})\]/g;
export function blocosTexto(txt) {
  const out = []; let at = null;
  for (const l0 of String(txt || '').replace(/\r/g, '').split('\n')) {
    const l = l0.trim(); if (!l) { at = null; continue; }
    const h = /^#{1,4}\s+(.+)$/.exec(l), u = /^[-•*]\s+(.+)$/.exec(l), n = /^(\d{1,3})[.)]\s+(.+)$/.exec(l);
    if (h) { out.push({ h: h[1].replace(/\*\*/g, '').trim() }); at = null; }
    else if (u) { if (!at?.ul) out.push(at = { ul: [] }); at.ul.push(u[1]); }
    else if (n) { if (!at?.ol) out.push(at = { ol: [], de: +n[1] }); at.ol.push(n[2]); }
    else { out.push({ p: l }); at = null; }
  }
  return out;
}
// pedaços de uma linha: { t: texto, b: em negrito, c: 'f' cita uma foto, 'n' cita uma ficha }
export function pedacos(s) {
  const out = [], por = (t, b) => { let i = 0; for (const m of t.matchAll(CITA)) { if (m.index > i) out.push({ t: t.slice(i, m.index), b }); out.push({ t: m[1], b, c: m[1][0] === 'F' ? 'f' : 'n' }); i = m.index + m[0].length; } if (i < t.length) out.push({ t: t.slice(i), b }); };
  String(s || '').split(/\*\*(.+?)\*\*/g).forEach((x, i) => { if (x) por(x, i % 2 === 1); }); return out;
}
// Como a citação sai no documento: "(Foto 3)" depois do que ela mostra; sem parênteses quando a frase já leva a ela ("na Foto 3", "fichas CT-01 e CT-02"). Citações seguidas saem juntas.
const LIGA = /(^|[\s("“])(a|as|o|os|à|às|na|nas|no|da|das|de|do|em|e|ou|com|pela|pelas|para|por|até|sobre|entre|após|conforme|segundo|como|vide|ver|veja|mostra|mostram|fotos?|fichas?|pontos?|itens|item)\s+$/i, SEPARA = /^\s*(,|;|e|,\s*e)?\s*$/, lista = l => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} e ${l.at(-1)}`);
export function impresso(s) {
  const l = pedacos(s), out = [];
  for (let i = 0; i < l.length; i++) {
    if (!l[i].c) { out.push({ ...l[i] }); continue; }
    const g = [l[i]]; while (l[i + 1]?.c || (l[i + 2]?.c && SEPARA.test(l[i + 1].t))) { i += l[i + 1].c ? 1 : 2; g.push(l[i]); }
    const antes = out.at(-1)?.t || '', solta = !antes || /[(\[]\s*$/.test(antes) || LIGA.test(antes), f = g.filter(x => x.c === 'f').map(x => x.t.slice(5)), n = g.filter(x => x.c === 'n').map(x => x.t);
    const t = [f.length && `${/\bfotos?\s+$/i.test(antes) ? '' : f.length > 1 ? 'Fotos ' : 'Foto '}${lista(f)}`, n.length && lista(n)].filter(Boolean).join(', ');
    out.push({ t: solta ? t : `${/\s$/.test(antes) ? '' : ' '}(${t})`, b: g[0].b, c: g[0].c, r: g.map(x => x.t) });
  }
  return out;
}
// o texto sem as marcas (para resumos e para a busca)
export const textoPuro = txt => blocosTexto(txt).flatMap(b => [b.h || b.p, ...(b.ul || b.ol || [])]).filter(Boolean).map(s => impresso(s).map(x => x.t).join('')).join(' ');

// ---------- citações de fotos e fichas ----------
// As fotos dos capítulos têm uma numeração só. Quando a ordem muda, o número muda também, e as citações do texto acompanham.
// v.cit guarda o número que cada foto e cada ficha tinha na última conferência: { r: { código: 'Foto 3' ou 'CT-02' }, x: { 'Foto 3': código da excluída } }
export const fotosCaps = v => (v.parecer?.caps || []).flatMap(c => c.fotos || []);
function rotulos(v) { const o = {}; fotosCaps(v).forEach((f, i) => { o[f.id] = `Foto ${i + 1}`; }); const nums = numerarNCs(v); v.ncs.forEach(n => { o[n.id] = nums[n.id]; }); return o; }
const camposTexto = P => [...P.caps.map(c => [c, 'txt']), ...P.ques.flatMap(q => [[q, 'p'], [q, 'r'], [q, 'rp']]), [P, 'conc'], [P, 'lim'], [P, 'obj']];
export function sincronizar(v) {
  const P = v.parecer; if (!P) return false;
  const agora = rotulos(v), antes = v.cit?.r || {}, x = { ...v.cit?.x }, troca = new Map();
  for (const [r, id] of Object.entries(x)) if (agora[id]) { troca.set(`${r} excluída`, agora[id]); delete x[r]; }   // a foto voltou, pelo "Desfazer"
  for (const [id, r] of Object.entries(antes)) {
    if (agora[id]) { if (agora[id] !== r) troca.set(r, agora[id]); continue; }
    if (x[r]) troca.set(`${r} excluída`, `${r.startsWith('Foto') ? 'Foto' : 'Ficha'} excluída`);
    troca.set(r, `${r} excluída`); x[r] = id;
  }
  let mudou = false;
  if (troca.size) for (const [o, k] of camposTexto(P)) { const s = o[k]; if (!s) continue; const n = s.replace(/\[((?:Foto \d{1,3}|CT-\d{2,3})(?: excluída)?)\]/g, (m, r) => (troca.has(r) ? `[${troca.get(r)}]` : m)); if (n !== s) { o[k] = n; mudou = true; } }
  const tudo = camposTexto(P).map(([o, k]) => o[k] || '').join('\n'); for (const r of Object.keys(x)) if (!tudo.includes(`[${r} excluída]`)) delete x[r];
  const novo = { r: agora, x }; if (JSON.stringify(novo) !== JSON.stringify(v.cit)) { v.cit = novo; mudou = true; }
  return mudou;
}
// o texto sem as citações que existem: o que sobrar entre colchetes está incompleto ou cita algo que saiu
export function semCitas(v, s) { const ok = new Set(Object.values(rotulos(v))); return String(s || '').replace(CITA, (m, r) => (ok.has(r) ? '' : m)); }
export const citadas = s => [...String(s || '').matchAll(CITA)].map(m => m[1]);
export const numFoto = (v, id) => rotulos(v)[id] || '';

// ---------- número do processo ----------
// Numeração única dos processos (Resolução CNJ 65/2008): 20 dígitos, com dois de conferência
const digitos = s => String(s || '').replace(/\D/g, ''), resto97 = s => [...s].reduce((r, c) => (r * 10 + Number(c)) % 97, 0);
export function numeroProcesso(s) { const d = digitos(s); return d.length === 20 ? `${d.slice(0, 7)}-${d.slice(7, 9)}.${d.slice(9, 13)}.${d.slice(13, 14)}.${d.slice(14, 16)}.${d.slice(16)}` : String(s || '').trim(); }
// true: confere; false: não confere; null: não tem os 20 dígitos (processo antigo ou arbitragem)
export function processoConfere(s) { const d = digitos(s); return d.length !== 20 ? null : resto97(d.slice(0, 7) + d.slice(9) + d.slice(7, 9)) === 1; }

// ---------- normas e referências ----------
export const REF_SUGERIDAS = [['ABNT NBR 13752', false], ['Lei nº 13.105/2015 – Código de Processo Civil, arts. 464 a 480 (prova pericial)', true]];   // true: só quando há processo
const SO_NBR = /^(?:ABNT\s+)?NBR\s*(ISO(?:\/CIE|\/IEC)?\s+|NM\s+|IEC\s+)?(\d{3,5})(-\d+)?(?:\s*:\s*(\d{4}))?\s*(.*)$/i, NBRS = /NBR\s*(?:ISO(?:\/CIE|\/IEC)?\s+|NM\s+|IEC\s+)?(\d{3,5})/gi;
// "NBR 9575" vira o nome completo, com o ano em vigor. Título já digitado fica como está; ano antigo digitado fica sem título, porque ele pode ter mudado de uma edição para outra
export function nomeReferencia(l) {
  l = String(l || '').trim(); const m = SO_NBR.exec(l); if (!m) return l;
  const [, pre = '', num, parte = '', ano, resto = ''] = m, d = norma(num), x = resto.trim(), abnt = /^ABNT/i.test(l) ? l : `ABNT ${l}`;
  if (x && !/^([,;(]|(itens?|tabelas?|anexos?|se[çc][ãa]o|se[çc][õo]es)\b)/i.test(x)) return abnt;
  const liga = /^[,;]/.test(x) || !x ? x : `, ${x}`, ed = String(d?.[0] || '').slice(0, 4);
  if (!d || parte || (ano && ano !== ed)) return `ABNT NBR ${pre.toUpperCase()}${num}${parte}${ano ? `:${ano}` : ''}${d && parte && !ano && d[1] ? ` – ${d[1]}` : ''}${liga}`;
  return `${nomeNorma(num, pre.toUpperCase())}${liga}`;
}
// normas citadas nos textos e nas fichas que não estão na lista. As que aparecem só na pergunta ou na resposta do perito são dos outros: não contam
export function normasSemLista(v) {
  const P = v.parecer, nums = s => [...String(s || '').matchAll(NBRS)].map(m => m[1]), tem = new Set(nums(P.refs));
  const l = [...P.caps.map(c => c.txt), ...P.ques.map(q => q.r), P.conc, P.obj, P.lim, ...v.ncs.flatMap(n => [n.descricao, n.requisito])].flatMap(nums);
  return [...new Set(l)].filter(n => !tem.has(n)).map(n => `NBR ${n}`);
}

// ---------- quesitos ----------
export const POSICAO = { c: 'Concorda', p: 'Concorda em parte', d: 'Discorda' };   // do assistente técnico, sobre a resposta do perito
export const GRUPOS_Q = { juizo: ['Juízo', 'Quesitos do juízo'], autor: ['Autor', 'Quesitos do autor'], reu: ['Réu', 'Quesitos do réu'], supl: ['Suplementares', 'Quesitos suplementares'], contr: ['Contratante', 'Perguntas do contratante'] };
export const novoQuesito = (v, p = '', de = '') => ({ id: uid(), de: de || v.parecer.ques.at(-1)?.de || (especie(v).jud ? 'juizo' : 'contr'), p, r: '', rp: '', mt: '' });
// [{ k, t, l: [{ q, n }] }]: a numeração recomeça em cada grupo. No documento de quesitos, a lista é uma só
export function quesitosPorGrupo(v) {
  const l = v.parecer.ques; if (v.parecer.doc === 'que') return l.length ? [{ k: '', t: '', l: l.map((q, i) => ({ q, n: i + 1 })) }] : [];
  return Object.entries(GRUPOS_Q).map(([k, [, t]]) => ({ k, t, l: l.filter(q => (GRUPOS_Q[q.de] ? q.de : 'contr') === k).map((q, i) => ({ q, n: i + 1 })) })).filter(g => g.l.length);
}
// Lista colada de um documento: separa pela numeração (1., 1), 1º, "Quesito 1:"), pelas letras (a), b)) ou, sem numeração, por parágrafo.
// Só começa outro quesito quando o número é o seguinte (ou volta ao 1): um "12." no meio da frase não conta
export function separarQuesitos(txt) {
  const ls = String(txt || '').replace(/\r/g, '').split('\n').map(l => l.trim());
  const DIG = /^(?:quesito\s*)?(?:n[º°o.]*\s*)?0*(\d{1,3})\s*[ºª°]?\s*[).:\-–—]+\s*(?=\D)(.*)$/i, LET = /^([a-z])\s*[).\-–]\s+(.*)$/i;
  const junta = l => l.reduce((s, x) => (!x ? s : !s ? x : /^([a-z]\)|[-•]|\d+\.\d)/i.test(x) ? `${s}\n${x}` : `${s} ${x}`), '').trim();
  const por = (re, val) => {
    const out = []; let n = 0;
    for (const l of ls) { const m = re.exec(l), x = m && val(m[1]); if (m && (x === n + 1 || (x === 1 && n > 1) || !n)) { out.push([m[2]]); n = x; } else if (out.length) out.at(-1).push(l); }
    return out.map(junta).filter(cheio);
  };
  const d = por(DIG, Number); if (d.length) return d;
  const a = por(LET, c => c.toLowerCase().charCodeAt(0) - 96); if (a.length > 1) return a;
  const pars = String(txt || '').replace(/\r/g, '').split(/\n\s*\n/).map(p => junta(p.split('\n').map(l => l.trim()))).filter(cheio);
  if (pars.length > 1) return pars;
  const linhas = ls.filter(cheio); return linhas.length > 1 && linhas.every(l => /\?$/.test(l)) ? linhas : pars;
}

// ---------- textos que o app escreve até a pessoa editar ----------
const semPonto = s => String(s || '').trim().replace(/[.\s]+$/, '');
export function objetivoAuto(v) {
  const P = v.parecer, a = minuscula(semPonto(P.assunto)), n = cheio(P.proc.num) ? ` nº ${P.proc.num.trim()}` : '';
  return {
    par: `Este parecer responde à dúvida técnica apresentada pelo contratante${a ? `: ${a}` : ''}. Reúne o que foi verificado, a análise e a conclusão.`,
    ass: `Este parecer analisa o laudo apresentado pelo perito no processo${n}. Indica os pontos de concordância e de divergência, com a justificativa técnica de cada um.`,
    per: `Este laudo apresenta o resultado da perícia determinada no processo${n}${a ? `, sobre ${a}` : ''}. Descreve o objeto, o método e a análise técnica, e responde aos quesitos apresentados.`,
    con: 'Este laudo registra o estado do local na data da vistoria, com descrição, medidas e fotos. Serve como prova do que existia naquele dia e não trata de causas, de responsáveis nem de soluções.',
    rel: `Este relatório registra o que foi feito, o que foi visto e o que ficou pendente${a ? ` no seguinte assunto: ${a}` : ''}.`,
    que: `Este documento reúne os quesitos técnicos propostos para a perícia do processo${n}. Eles pedem respostas que possam ser conferidas no local, por medição, por ensaio ou por documento.`,
  }[P.doc];
}
export const dicaConc = v => ({
  par: 'Responda à dúvida em poucas frases. Diga também o que não foi possível concluir e o que falta para isso.',
  ass: 'Diga em que pontos o laudo do perito deve ser aceito, corrigido ou completado, e por quê.',
  per: 'Responda ao que o juízo quer saber, com base no que foi apurado. Culpa, direito e valor de indenização ficam com o juiz.',
  con: 'Resuma o que foi constatado, sem causa nem solução. Se preferir, deixe em branco: o capítulo não sai.',
  rel: 'Resuma a situação e o que ficou combinado. Se preferir, deixe em branco: o capítulo não sai.',
}[v.parecer.doc] || '');
// linhas digitadas, uma por item
export const linhas = s => String(s || '').split('\n').map(l => l.trim().replace(/^[-•*]\s+/, '')).filter(Boolean);
