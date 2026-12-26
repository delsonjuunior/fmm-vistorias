// Parecer técnico, laudo pericial, laudo de constatação, relatório e quesitos: capa, sumário e seções do PDF. O texto dos capítulos é de quem assina;
// aqui ficam só a ordem, os títulos e as frases que se repetem. As regras (marcas do texto, quesitos e citações) estão em parecer.js.
// As peças de layout vêm do pdf.js no objeto X.
import { especie, usaProcesso, temVistoria, capVazio, titCap, blocosTexto, impresso, citadas, numFoto, quesitosPorGrupo, respondido, objetivoAuto, linhas, nomeReferencia } from './parecer.js';
import { palavra } from './laudo.js';
import { semAcento } from './catalogo.js';
import * as LAY from './layout.js';
import * as K from './pdftec.js';
import { quemFoi } from './idas.js';

const { cheio, ponto, frase, minuscula } = K, POS = { c: 'ac', p: 'ap', d: 'ad' };

const cortar = (s, n) => (s.length <= n ? s : `${s.slice(0, n).replace(/[\s,;:.]+\S*$/, '')}…`);
export const perfil = v => { const E = especie(v); return { capa: E.capa, curto: E.capa.replace('\n', ' '), tipoCtrl: E.ctrl, obj: 'o local', objDe: 'do local', amb: 'local', ambs: 'locais', termo: 'constatação', termos: 'constatações', execRot: 'Representante', execDe: '', rotulos: {}, sub: (ti, x) => cortar(String(x.parecer.assunto || '').trim().replace(/\.+$/, ''), 200), sobre: E.sobre, nome: E.nome }; };
const ender = X => [X.im.endereco, X.im.cidade].filter(cheio).map(X.semPonto).join(' – '), predio = X => [X.im.empreendimento, X.im.unidade].filter(cheio).map(X.semPonto).join(' · ');
const processo = X => (usaProcesso(X.v) && cheio(X.v.parecer.proc.num) ? `nº\u00a0${X.v.parecer.proc.num.trim()}` : '');
const pedido = X => (!X.nomeC ? '' : X.trat && /^[OA] /.test(X.quem) ? `d${X.quem[0].toLowerCase()}${X.quem.slice(1)}` : `de ${X.nomeC}`);   // "do Condomínio X", "da Sra. Y", "de Z"
export function capa(X) {
  const p = X.v.parecer.proc, n = processo(X), lugar = predio(X) || ender(X), parte = n && X.nomeC && [p.autor, p.reu].some(x => semAcento(x).includes(semAcento(X.nomeC))), ctr = X.nomeC && !parte && `Contratante: ${X.nomeC}`;
  if (n) return { rot: 'PROCESSO', nome: n, linhas: [p.vara, [cheio(p.autor) && `Autor: ${p.autor.trim()}`, cheio(p.reu) && `Réu: ${p.reu.trim()}`].filter(Boolean).join(' · '), ctr] };
  return lugar ? { rot: temVistoria(X.v) ? 'LOCAL VISTORIADO' : 'LOCAL', nome: lugar, linhas: [predio(X) ? ender(X) : '', ctr] } : X.nomeC ? { rot: 'CONTRATANTE', nome: X.nomeC, linhas: [] } : null;
}
export const cabecalho = X => (processo(X) ? `Processo ${processo(X)}` : predio(X) || '');

// ---------- o que existe neste documento e a numeração dos itens ----------
const sub = (n, l) => l.map((t, i) => ({ id: `s${n}-${i + 1}`, t: `${n}.${i + 1} ${t}` }));
const subtitulos = txt => blocosTexto(txt).filter(b => b.h).map(b => b.h);
function partes(X) {
  const { v } = X, P = v.parecer, docs = linhas(P.docs), refs = linhas(P.refs).map(nomeReferencia); let n = 2;
  const caps = P.caps.filter(c => !capVazio(v, c)).map(c => {
    const g = c.k === 'ques' ? quesitosPorGrupo(v) : [], croqui = c.k === 'fichas' && X.temCq, fic = c.k === 'fichas' && v.ncs.length > 0; n++;
    return { c, n, g, croqui, fic, s: sub(n, [...subtitulos(c.txt), ...g.map(x => x.t).filter(Boolean), ...(croqui ? ['Croqui de localização'] : []), ...(croqui && fic ? ['Fichas'] : [])]) };
  });
  const item = (t, tem) => (tem ? { n: ++n, t: `${n}. ${t}`, id: `s${n}` } : null), ref = item(docs.length && refs.length ? 'Normas e documentos' : docs.length ? 'Documentos analisados' : 'Normas e referências', docs.length || refs.length);
  if (ref) ref.s = docs.length && refs.length ? sub(ref.n, ['Documentos analisados', 'Normas e referências']) : [];
  return { caps, docs, refs, ref, conc: item('Conclusão', especie(v).conc === 'r' || cheio(P.conc)), fim: item('Encerramento', true) };
}
const temFotosGerais = X => X.fotosImovel.length > 0;
export function sumario(X) {
  const D = partes(X), subs = l => (l || []).map(s => [s.t, s.id, 2]), um = x => (x ? [[x.t, x.id, 1], ...subs(x.s)] : []);
  return K.sumarioCurto([['Folha de controle e legenda', 'controle', 1], ['1. Identificação', 's1', 1], ...(temFotosGerais(X) ? [['1.1 Fotos gerais do local', 's1-1', 2]] : []), ['2. Objetivo e limites', 's2', 1],
    ...D.caps.flatMap(x => [[`${x.n}. ${titCap(x.c)}`, `s${x.n}`, 1], ...subs(x.s)]), ...um(D.ref), ...um(D.conc), ...um(D.fim)], 's');
}
export const legenda = X => {
  const { v } = X, P = v.parecer, fls = /\bfls?\.\s*\d/i.test([...P.caps.map(c => c.txt), ...P.ques.flatMap(q => [q.p, q.r, q.rp]), P.conc, P.docs, P.proc.laudo].join('\n'));
  return [...(v.ncs.length ? [['CT-01, CT-02…', `Constatação: cada ponto registrado em ficha, com foto e local. O número é o mesmo na ficha${X.temCq ? ', no croqui' : ''} e no texto.`]] : []),
    ...(P.caps.some(c => c.fotos.length) ? [['Foto 1, Foto 2…', 'Fotos dos capítulos, em uma numeração só. As fotos das fichas levam o código da ficha.']] : []), ...(fls ? [['fls.', 'Folhas do processo.']] : [])];
};
export const status = () => [];

// ---------- primeira folha ----------
const seguidos = (a, b) => (a === b ? `no item ${a}` : b - a === 1 ? `nos itens ${a} e ${b}` : `nos itens ${a} a ${b}`);
export function apresentacao(X) {
  const D = partes(X), doc = palavra(X.v), a = D.caps[0]?.n, b = D.caps.at(-1)?.n, l = ['o objetivo e os limites, no item 2', a && `o conteúdo, ${seguidos(a, b)}`, D.conc && `a conclusão, no item ${D.conc.n}`].filter(Boolean);
  return `Este ${doc} foi elaborado ${pedido(X) ? `a pedido ${pedido(X)}` : processo(X) ? 'para o processo indicado abaixo' : `pela ${X.E.nome}`}. A identificação está no item 1; ${l.join('; ')}.`;
}
const emLinhas = txt => blocosTexto(txt).flatMap(b => (b.h ? [b.h] : b.p ? [b.p] : (b.ul || b.ol).map((s, i) => `${b.ul ? '–' : `${b.de + i}.`} ${s}`))).map(s => impresso(s).map(x => x.t).join(''));
// até o limite de letras; o que passar fica para o item da conclusão
function comeco(txt, max, item) { const l = emLinhas(txt), out = []; let t = 0; for (const s of l) { if (out.length && t + s.length > max) return `${out.join('\n')}\nContinua no item ${item}.`; out.push(s); t += s.length; } return out.join('\n'); }
export function resumo(X) {
  const { v, MM, pl } = X, D = partes(X), P = v.parecer, nc = X.ncsOrd, top = nc.slice(0, nc.length > 9 ? 8 : 9), itF = D.caps.find(x => x.fic)?.n, itQ = D.caps.find(x => x.g.length)?.n, qs = P.ques, por = k => qs.filter(q => q.ps === k).length;
  const conta = P.doc === 'ass' && qs.some(q => q.ps) ? [['c', 'concordância', 'concordâncias'], ['p', 'concordância em parte', 'concordâncias em parte'], ['d', 'discordância', 'discordâncias']].map(([k, a, b]) => por(k) && pl(por(k), a, b)).filter(Boolean) : [];
  const quadro = K.quadroResumo(X, [['Assunto', frase(P.assunto).replace(/\.$/, '')], processo(X) && ['Processo', processo(X)], temVistoria(v) && ['Vistoria', K.datasVist(X)], qs.length && ['Quesitos', `${pl(qs.length, 'quesito', 'quesitos')} (item ${itQ})${conta.length ? `. Sobre as respostas do perito: ${X.lista(conta)}` : ''}`], D.conc && cheio(P.conc) && ['Conclusão', comeco(P.conc, nc.length ? 500 : 900, D.conc.n)]]);
  return !quadro.length && !top.length ? [] : [X.h3(`Resumo do ${palavra(v)}`, undefined, false), ...quadro,
    ...(top.length ? [K.tabelaV(X, [14, '*', 74], [['Ficha', 1], ['O que foi registrado'], ['Local']], top.map(n => [K.codigo(X, X.nums[n.id]), n.titulo || '—', cheio(n.local) ? frase(n.local).replace(/\.$/, '') : '—'])), ...(nc.length > top.length ? [X.p(`A lista continua no item ${itF}, com mais ${nc.length - top.length} fichas.`)] : [])] : [])];
}

// ---------- ficha ----------
export const tags = () => [];
export const onde = n => String(n.local || '').trim().replace(/[.\s]+$/, '');
export const itemCroqui = X => partes(X).caps.find(x => x.croqui)?.s.find(s => /Croqui de localização$/.test(s.t))?.t.split(' ')[0] || '';
export const dados = (X, n) => ({ a: [], b: [X.dt('Descrição'), X.T(K.descricaoFicha(n)), ...(cheio(n.medida) ? [X.dt('Medida'), X.T(`${String(n.medida).trim()} ${n.unidade || ''}`.trim(), { bold: true })] : []), ...(cheio(n.requisito) ? [X.dt('Comparado com'), X.T(ponto(n.requisito))] : [])] });
export const analise = () => null;

// ---------- texto dos capítulos ----------
const trechos = (X, s) => impresso(s).map(x => (x.b ? X.T(x.t, { bold: true }) : x.t));
const letras = l => l.reduce((t, s) => t + String(s || '').length, 0);
// fotos de um capítulo: cada uma sai logo depois do trecho que a cita; as outras, no fim. Ou todas no fim, se a pessoa preferir
function fotosDo(X, c) {
  const l = c.fotos.filter(f => X.img[X.fid(f)]).map(f => ({ r: numFoto(X.v, f.id), im: X.img[X.fid(f)], f })), k = LAY.TAM[X.L.fiTam] || 1, saiu = new Set(), E = X.E;
  const lay = c.lay && c.lay !== 'auto' && LAY.acharGrade(c.lay, E).k === c.lay ? c.lay : null;
  const por = g => { g.forEach(x => saiu.add(x.r)); const q = g.map(x => ({ im: x.im, leg: X.legFoto(x.r.slice(5), x.f) })); return X.blocoFotos(q, lay || (q.length === 1 ? [[1, 76 * k, 0.6]] : LAY.gradeAuto(q).map(([n, h, w]) => [n, h * k, w]))); };
  return { de: txt => { if (c.fpos === 'fim') return []; const n = new Set(citadas(txt)); return por(l.filter(x => n.has(x.r) && !saiu.has(x.r))); }, resto: () => por(l.filter(x => !saiu.has(x.r))) };
}
// blocos do texto, com as fotos no lugar. ini: rótulo em negrito no começo do primeiro parágrafo; tit: dá o título numerado de cada subtítulo
function texto(X, txt, { fotos, tit, ini } = {}) {
  const out = [], bs = blocosTexto(txt); let r = ini ? [X.T(`${ini} `, { bold: true })] : [], lido = '';
  for (const [i, b] of bs.entries()) {
    if (b.h) { out.push(tit ? tit(b.h) : X.p([X.T(b.h, { bold: true })])); continue; }
    if (!b.p && r.length) { out.push(X.p(r)); r = []; }
    if (b.p) { out.push(X.p([...r, ...trechos(X, b.p)])); r = []; }
    else if (b.ul) out.push(X.ul(b.ul.map(s => trechos(X, s))));
    else out.push({ ol: b.ol.map(s => ({ text: trechos(X, s), margin: [0, 0, 0, 2.6], ...(s.length < 430 ? { unbreakable: true } : {}) })), start: b.de, markerColor: X.C.terra, margin: [5, 0, 0, 5], alignment: 'justify' });
    lido += [b.p, ...(b.ul || b.ol || [])].filter(Boolean).join('\n');
    if (b.p && /:\s*$/.test(b.p) && (bs[i + 1]?.ul || bs[i + 1]?.ol)) continue;   // "Foram vistos:" fica com a lista; as fotos dos dois saem depois dela
    if (fotos) out.push(...fotos.de(lido)); lido = '';
  }
  return out;
}
// pergunta em faixa, com a posição do assistente técnico à direita; embaixo, a resposta
function quesito(X, q, k, fotos) {
  const { v, T, C } = X, ass = v.parecer.doc === 'ass', pos = ass && POS[q.ps];
  if (v.parecer.doc === 'que') return [{ columns: [{ width: 20, text: `${k}.`, bold: true, color: C.terra }, { width: '*', stack: [{ text: trechos(X, q.p), alignment: 'justify' }, ...(v.parecer.mot && cheio(q.mt) ? [{ text: `Motivo: ${ponto(minuscula(q.mt.trim()))}`, fontSize: 9.2, color: C.nota, margin: [0, 1.5, 0, 0] }] : [])] }], columnGap: 2, margin: [0, 0, 0, 7], unbreakable: letras([q.p, q.mt]) < 1100 }];
  const faixa = { table: { widths: ['*'], body: [[{ columns: [{ width: '*', text: [T(`${k}. `, { bold: true, color: C.terra }), ...trechos(X, q.p || '—')] }, ...(pos ? [{ width: 'auto', stack: [X.tag(pos)], margin: [0, 1.4, 0, 0] }] : [])], columnGap: 8, fillColor: C.off }]] },
    layout: { hLineWidth: () => 0, vLineWidth: i => (i === 0 ? 3 : 0), vLineColor: () => C.terra, paddingLeft: () => 8, paddingRight: () => 8, paddingTop: () => 5, paddingBottom: () => 4 }, margin: [0, 3, 0, 5] };
  const resp = [...(ass && cheio(q.rp) ? texto(X, q.rp, { ini: 'Resposta do perito.' }) : []), ...(cheio(q.r) ? texto(X, q.r, { ini: ass ? 'Comentário.' : 'Resposta.', fotos }) : respondido(v, q) ? [] : [X.p([T(ass ? 'Comentário. ' : 'Resposta. ', { bold: true }), '__________'])])];
  const um = resp[0] && letras([q.p, resp[0].text ? (ass && cheio(q.rp) ? q.rp : q.r) : '']) < 1300;   // a pergunta não fica sozinha no pé da folha
  return um ? [{ stack: [faixa, resp[0]], unbreakable: true }, ...resp.slice(1), { text: '', margin: [0, 0, 0, 3] }] : [faixa, ...resp, { text: '', margin: [0, 0, 0, 3] }];
}

// ---------- seções ----------
export function corpo(X) {
  const { v, P, vi, p, ul, h2, h3, semPonto } = X, G = v.parecer, D = partes(X), out = [], vis = temVistoria(v), pr = G.proc, proc = usaProcesso(v), l1 = (k, t) => (cheio(t) ? [[k, X.inicialMai(String(t).trim())]] : []);

  // ===== 1. IDENTIFICAÇÃO =====
  const meio = [X.inscDoc, X.repr.replace(/, $/, '')].filter(Boolean).join(', '), eq = vis && X.eqs.length ? X.eqs.map((e, i) => `${i ? minuscula(e.nome) : e.nome}${[e.modelo, e.calibracao && `calibração: ${e.calibracao}`].filter(cheio).length ? ` (${[e.modelo, e.calibracao && `calibração: ${e.calibracao}`].filter(cheio).join('; ')})` : ''}`).join('; ') : '';
  out.push(h2('1. Identificação', 's1'),
    p(X.nomeC ? `${X.quem}${meio ? `, ${meio},` : ''} solicitou a elaboração do presente ${P.nome}, sobre o assunto identificado abaixo.` : proc ? `O presente ${P.nome} foi elaborado para o processo identificado abaixo${G.doc === 'per' ? ', por nomeação do juízo' : ''}.` : `O presente ${P.nome} trata do assunto identificado abaixo.`),
    ...K.quadroResumo(X, [...l1('Assunto', semPonto(G.assunto)), ...l1('Contratante', X.nomeC), ...(processo(X) ? [['Processo', processo(X)]] : []), ...(proc ? [...l1(/c[âa]mara|arbitr|centro/i.test(pr.vara) ? 'Câmara' : 'Juízo', pr.vara), ...l1('Autor', pr.autor), ...l1('Réu', pr.reu), ...l1('Perito', pr.perito), ...l1('Laudo analisado', pr.laudo), ...l1('Parte assistida', pr.parte)] : []),
      ...l1('Imóvel', predio(X)), ...l1('Endereço', ender(X)), ...(vis ? [['Vistoria', K.datasVist(X)], ...l1('Acompanhantes', quemFoi(v)), ...l1('Equipe da vistoria', vi.equipe), ...(eq ? [['Equipamentos', eq]] : [])] : [])]));
  if (temFotosGerais(X)) out.push(...X.comTitulo(h3('1.1 Fotos gerais do local', 's1-1'), X.blocoFotos(X.fotosImovel.map(f => ({ im: X.img[X.fid(f)], leg: X.legGeral(f) })), v.layFotosImovel || 'auto')));

  // ===== 2. OBJETIVO E LIMITES =====
  const lim = [G.vist === 'nao' && (G.doc === 'que' ? 'Os quesitos foram escritos com base nos documentos do processo, sem vistoria do local.' : 'Não houve vistoria do local. A análise se apoia nos documentos e nas informações recebidas.'), vis && 'A vistoria foi visual e se limitou às partes aparentes e acessíveis, salvo quando o texto indica ensaio, medição ou abertura.',
    vis && cheio(vi.naoAcessados) && `Não houve acesso a: ${X.inicialMin(semPonto(vi.naoAcessados))}.`, 'As informações e os documentos recebidos não foram verificados por outros meios, salvo quando o texto diz o contrário.', ...linhas(G.lim).map(frase)].filter(Boolean);
  out.push(h2('2. Objetivo e limites', 's2'), ...texto(X, cheio(G.obj) ? G.obj : objetivoAuto(v)), ul([...lim.map(s => trechos(X, s)), ...X.iaNota]));

  // ===== CAPÍTULOS =====
  for (const x of D.caps) {
    const { c, n } = x, fotos = fotosDo(X, c), t2 = h2(`${n}. ${titCap(c)}`, `s${n}`), colado = x.fic && !x.croqui && !cheio(c.txt) && X.L.partes !== 'todos'; let i = 0; const tit = () => { const s = x.s[i++]; return h3(s.t, s.id); };
    if (!colado) out.push(t2, ...texto(X, c.txt, { fotos, tit }));   // sem texto antes, o título vai junto da primeira ficha
    for (const g of x.g) { if (g.t) out.push(tit()); for (const { q, n: k } of g.l) out.push(...quesito(X, q, k, fotos)); }
    if (x.croqui) { const s = x.s[i++]; out.push(...X.croquiNoQuadro({ tit: s.t, id: s.id, itF: 'deste item' })); }
    if (x.fic) { const s = x.croqui && x.s[i++], f = []; X.fichas('', s ? () => h3(s.t, s.id, false) : colado ? () => ({ ...t2, headlineLevel: undefined }) : null, f); out.push(...f); }
    out.push(...fotos.resto());
  }

  // ===== NORMAS E DOCUMENTOS, CONCLUSÃO E ENCERRAMENTO =====
  if (D.ref) {
    const l = [D.docs, D.refs].filter(a => a.length).map(a => ul(a.map((t, i) => `${semPonto(t)}${i === a.length - 1 ? '.' : ';'}`)));
    out.push(h2(D.ref.t, D.ref.id), ...l.flatMap((u, i) => (D.ref.s.length ? [h3(D.ref.s[i].t, D.ref.s[i].id), u] : [u])));
  }
  if (D.conc) out.push(h2(D.conc.t, D.conc.id), ...(cheio(G.conc) ? texto(X, G.conc) : [p('__________')]));
  out.push(X.encerramento(D.fim.t, D.fim.id));
  return out;
}
