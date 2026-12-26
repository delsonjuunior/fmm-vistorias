// Vistoria de locação: textos, sumário e seções do PDF. Base: ABNT NBR 13752 (vistoria) e Lei 8.245/1991, arts. 22 e 23. Textos próprios.
// O corpo segue os cômodos: acabamentos, fotos, itens, móveis e ocorrências de cada um. Na saída, a entrada e a saída aparecem lado a lado.
// O documento mostra o estado do imóvel e o que mudou. Não diz quem paga por reparo: isso é assunto do contrato, da lei e das partes.
// As peças de layout vêm do pdf.js no objeto X; as que servem também aos outros laudos técnicos estão em pdftec.js.
import { ehSaida, comEntradaFora, ESTADOS, MUDOU, BENS_R, CAPACIDADE, USO_LOC, MOBILIA } from './roteiro-locacao.js';
import * as Lo from './locacao.js';
import { gradeSobra, TAM } from './layout.js';
import { listaClara, palavra, Palavra, situacaoAmb, docsRespondidos } from './laudo.js';
import { docsDe } from './roteiro.js';
import { conclusaoDe, listaTxt } from './analise.js';
import * as K from './pdftec.js';
import { quemFoi } from './idas.js';
import { dataBR } from './gestao.js';

const { cheio, ponto, frase, minuscula } = K, semFim = s => String(s || '').trim().replace(/\.$/, '');
const compara = v => ehSaida(v) || comEntradaFora(v);   // o documento diz o que mudou
const FASE = {
  ent: ['Vistoria de Entrada\npara Locação', 'Vistoria de Entrada para Locação', 'Vistoria de entrada para locação', 'Estado do imóvel, dos móveis e das chaves antes do início da locação'],
  sai: ['Vistoria de Saída\nde Locação', 'Vistoria de Saída de Locação', 'Vistoria de saída de locação', 'Estado do imóvel na devolução'],
  dur: ['Vistoria de\nImóvel Alugado', 'Vistoria de Imóvel Alugado', 'Vistoria de imóvel alugado', 'Estado atual do imóvel, com a locação em andamento'],
};
export function perfil(v) {
  const [capa, curto, tipo, sub] = FASE[v.loc?.fase] || FASE.ent;
  return { capa, curto, tipoCtrl: `${tipo} (ABNT NBR 13752:2024)`, sobre: `${palavra(v).toUpperCase()} TÉCNICO DE`, nome: `${Palavra(v)} Técnico de ${curto}`,
    obj: 'o imóvel', objDe: 'do imóvel', amb: 'local', ambs: 'locais', termo: 'ocorrência', termos: 'ocorrências', execRot: 'Locatário(a)', execDe: 'do(a) locatário(a)',
    rotulos: { c: 'EM ORDEM', nc: ehSaida(v) ? 'MUDOU' : 'COM DEFEITO', na: 'NÃO VERIFICADO', in: 'NÃO EXISTE' }, sub: () => (v.loc?.fase === 'sai' && compara(v) ? 'O que mudou no imóvel entre a entrada e a devolução' : sub) };
}
export const capa = X => ({ rot: 'IMÓVEL VISTORIADO', nome: K.nomeIm(X), linhas: [cheio(X.im.empreendimento) || cheio(X.im.unidade) ? K.ender(X) : X.im.cidade, X.nomeC && `Contratante: ${X.nomeC}`] });
export const cabecalho = X => (K.nomeIm(X) === '—' ? '' : K.nomeIm(X));

const EXPLICA = { ...Object.fromEntries(Object.entries(MUDOU).map(([k, x]) => [k, x[1]])), rep: 'Estava com defeito na entrada e foi reparada durante a locação.', ja: 'Consta da vistoria de entrada e continua igual.', nv: 'Consta da vistoria de entrada, mas não pôde ser vista na saída.' };
// o que existe neste documento e a numeração dos itens
function partes(X) {
  const { v } = X, L = v.loc, S = ehSaida(v), cmp = compara(v), G = Lo.porTipoMud(v), B = Lo.resumoBens(v), Q = Lo.resumoChaves(v), med = Lo.medidores(v).filter(m => m.tem), cap = CAPACIDADE.filter(([k]) => cheio(L.cap[k]) || (S && cheio(L.ent.cap?.[k])));
  const estados = v.ambientes.some(a => Object.values(a.acab || {}).some(x => x.e) || (a.bens || []).some(b => b.e || b.ent?.e));
  const num = (n, l) => l.filter(x => x[2]).map((x, i) => ({ id: x[0], t: `${n}.${i + 1} ${x[1]}` }));
  const s4 = num(4, [['s4-1', 'Capacidade instalada', cap.length]]), s5 = num(5, [['s5-1', 'Como a vistoria foi feita', true], ['s5-2', 'Estado dos acabamentos e dos móveis', estados], ['s5-3', 'Tipos de mudança', cmp], ['s5-4', 'Equipamentos', true], ['s5-5', 'Normas e referências', true]]);
  const s6 = num(6, [['s6-1', 'Chaves e controles', true], ['s6-2', 'Medidores', true]]), s7 = num(7, [['s7-1', 'Croqui de localização das ocorrências', X.temCq], ['s7-2', cmp ? 'O que mudou' : 'Ocorrências registradas', v.ncs.length], ['s7-3', 'Situação por local', true]]);
  const todos = [...s4, ...s5, ...s6, ...s7], acha = id => todos.find(x => x.id === id)?.t || '';
  return { S, cmp, G, B, Q, med, cap, s4, s5, s6, s7, mudou: ['dano', 'falta', 'alt', 'apu', 'desg', 'semb', ''].flatMap(k => G[k]), tit: acha, item: id => acha(id).split(' ')[0] };
}
const ANTES = v => { const e = v.loc.ent; return `${X_data(e.data)}${/[1-9]\d*\s*[-/]/.test(e.numero || '') ? ` (laudo ${e.numero})` : ''}`; }, X_data = d => (d ? String(d).slice(0, 10).split('-').reverse().join('/') : 'data não informada');

export function apresentacao(X) {
  const { v } = X, doc = palavra(v), d = K.datasVist(X), D = partes(X), fase = v.loc.fase, fim = `A conclusão está no item 9.`;
  if (D.S) return `O presente ${doc} compara o imóvel identificado no item 1, visto na devolução em ${d}, com a vistoria de entrada de ${ANTES(v)}. Ele mostra, local por local, o que continua igual e o que mudou, com as fotos das duas datas lado a lado.${v.ncs.length ? ` O resumo das mudanças está no item ${D.item('s7-2')}.` : ''} ${fim}`;
  const quando = fase === 'sai' ? 'na devolução' : fase === 'dur' ? 'com a locação em andamento' : 'antes do início da locação', fora = fase === 'ent' ? 'Ele serve de base para comparar o imóvel na devolução.' : D.cmp ? 'As ocorrências foram comparadas com a vistoria de entrada apresentada, que não foi feita nesta vistoria.' : `${fase === 'sai' ? 'A vistoria de entrada não foi apresentada' : 'Não há vistoria de entrada'}. Por isso, o ${doc} não diz o que mudou durante a locação.`;
  return `O presente ${doc} registra o estado do imóvel identificado no item 1 ${quando}, conforme a vistoria de ${d}. Ele descreve cada local, com fotos, acabamentos, itens verificados, móveis e equipamentos, e traz em ficha própria cada defeito ou marca. ${fora} ${fim}`;
}

// ---------- cartões, tabelas e legendas ----------
const CARD = { dano: ['dano', 'danos'], falta: ['falta', 'faltas'], alt: ['alteração', 'alterações'], desg: ['desgaste do uso', 'desgastes do uso'], apu: ['causa a apurar', 'causas a apurar'], semb: ['sem registro na entrada', 'sem registro na entrada'] };
function cartoes(X, D) {
  const { v, MM } = X, n = l => l.length, um = (q, a, b) => (q === 1 ? a : b), nLoc = K.locaisVistos(X).length;
  const l = D.cmp ? ['dano', 'falta', 'alt', 'desg', ...['apu', 'semb'].filter(k => n(D.G[k]))].map(k => X.card(n(D.G[k]), um(n(D.G[k]), ...CARD[k]), !!n(D.G[k]) && !['desg', 'semb'].includes(k)))
    : [X.card(nLoc, um(nLoc, 'local vistoriado', 'locais vistoriados')), X.card(X.nVer, um(X.nVer, 'item verificado', 'itens verificados')), X.card(n(v.ncs), um(n(v.ncs), 'ocorrência', 'ocorrências'), !!n(v.ncs)), ...(n(D.B.l) ? [X.card(n(D.B.l), um(n(D.B.l), 'móvel ou equipamento', 'móveis e equipamentos'))] : []), ...(D.Q.q ? [X.card(D.Q.q, um(D.Q.q, 'chave ou controle', 'chaves e controles'))] : [])];
  return { columns: l, columnGap: 3 * MM, margin: [0, 2, 0, 10] };
}
const semOcorrencia = (X, D) => (!X.nVer ? 'Nenhum item foi verificado. Por isso, não há constatações a apresentar.' : D.cmp ? 'Não foi constatada mudança em relação à entrada nos itens verificados.' : `Não foi registrado defeito nem marca ${X.nVer === 1 ? 'no único item verificado' : `nos ${X.nVer} itens verificados`}.`);
const etq = (X, k) => (k ? X.centro([X.tag(`m${k}`)]) : K.cel(X, 'A definir'));
const lerMed = (s, un) => (cheio(s) ? `${Lo.leitura(s, un)} ${un}` : '—');
export function resumo(X) {
  const { v, pl } = X, D = partes(X), l = D.cmp ? D.mudou : Lo.mudancas(v), top = l.slice(0, 6), cod = k => listaTxt(D.G[k].map(x => x.num)), B = D.B, M = D.med.filter(m => (D.S ? m.uso !== null : cheio(v.loc.fase === 'sai' ? m.m.sai : m.m.ent))), ig = (q, a, b) => q && `${q} ${q > 1 ? b : a}`;
  const linhas = [D.cmp && D.G.ja.length && ['Já existia', `${cod('ja')}: ${D.S ? 'igual à entrada' : 'consta da vistoria de entrada'}.`], D.G.rep.length && ['Reparada', `${cod('rep')}, durante a locação.`],
    B.ant.length ? ['Móveis', `${listaTxt([ig(B.igual.length, 'igual', 'iguais'), ig(B.desg.length, 'com desgaste do uso', 'com desgaste do uso'), ig(B.dano.length, 'com dano', 'com dano'), ig(B.falta.length, 'em falta', 'em falta'), ig(B.sem.length, 'sem conferência', 'sem conferência'), ig(B.novos.length, 'que não constava da lista', 'que não constavam da lista')].filter(Boolean))} (item 8).`] : B.l.length && ['Móveis', `${pl(B.l.length, 'item', 'itens')} na lista, com o estado de cada um (item 8).`],
    D.Q.l.length && ['Chaves', `${v.loc.fase === 'sai' ? (D.Q.faltam.length ? `Falta devolver: ${Lo.faltaTxt(D.Q).replace(/ \((\d+ de \d+)\)/g, ', $1')}` : D.Q.resp ? `${pl(D.Q.dev, 'devolvida', 'devolvidas')}${D.S ? ', nenhuma em falta' : ''}` : 'Devolução não registrada') : D.Q.q ? pl(D.Q.q, 'chave ou controle', 'chaves e controles') : 'Quantidade não registrada'} (item 6.1).`],
    M.length && ['Medidores', `${D.S ? 'Consumo entre as duas datas: ' : ''}${listaClara(M.map(m => `${minuscula(m.t)} ${D.S ? Lo.consumo(m) : lerMed(v.loc.fase === 'sai' ? m.m.sai : m.m.ent, m.un)}`))} (item 6.2).`],
    X.nNA && ['Não verificado', `${pl(X.nNA, 'item', 'itens')}, com o motivo no quadro de cada local (item 8).`]].filter(Boolean).map(([k, t]) => [k, t.charAt(0).toUpperCase() + t.slice(1)]);
  return [X.h3(`Resumo do ${palavra(v)}`, undefined, false), cartoes(X, D),
    ...(top.length ? [D.cmp ? K.tabelaV(X, [14, '*', 48, 34], [['Ficha', 1], ['O que mudou'], ['Local'], ['Tipo', 1]], top.map(x => [K.codigo(X, x.num), x.n.titulo || '—', x.a ? X.nomeA(x.a) : '—', etq(X, x.k)])) : K.tabelaV(X, [14, '*', 62], [['Ficha', 1], [v.loc.fase === 'ent' ? 'O que já existia' : 'O que foi encontrado'], ['Local']], top.map(x => [K.codigo(X, x.num), x.n.titulo || '—', x.a ? X.nomeA(x.a) : '—']))] : [X.p(semOcorrencia(X, D))]),
    ...(l.length > top.length ? [X.p(`A lista continua no item ${D.item('s7-2')}, com ${pl(l.length - top.length, 'outro registro', 'outros registros')}.`)] : []), ...K.quadroResumo(X, linhas)];
}

export const legenda = X => [['OC-01, OC-02…', `Ocorrência: ${compara(X.v) ? 'defeito, marca ou mudança' : 'defeito ou marca'} com ficha própria. O número é o mesmo no quadro-resumo, no quadro do local${X.temCq ? ', no croqui' : ''} e na ficha.${ehSaida(X.v) ? ' As que vieram da entrada mantêm o número que tinham.' : ''}`], ...(compara(X.v) && X.v.ncs.length ? [['Tipo de mudança', `Dano, falta, alteração, desgaste e outros: o que quer dizer cada um está no item ${partes(X).item('s5-3')}.`]] : [])];
export function status(X) {
  const { v } = X, S = ehSaida(v), sem = S && v.ambientes.some(a => Lo.itensDoLocal(v, a).C.some(x => !Lo.conhecido(a, x.i.id))), dest = ['seg', 'uso'].filter(k => v.ncs.some(n => n.destaque === k));
  return [...(S ? [[['mig'], 'Item que continua como estava na entrada.'], [['nc'], 'Item que mudou desde a entrada, descrito em ficha.'], ...(sem ? [[['c'], 'Item em ordem agora, que não tinha sido verificado na entrada.']] : [])] : [[['c'], 'Item verificado, sem defeito aparente na data da vistoria.'], [['nc'], 'Item com defeito ou marca, descrito em ficha com foto.']]),
    [['na'], 'Item que existe, mas não pôde ser verificado. O motivo está no quadro do local.'], [['in'], 'Item que não existe no local.'], ...(dest.length ? [[dest, `Destaque: afeta ${dest.length > 1 ? 'a segurança ou o uso normal' : dest[0] === 'seg' ? 'a segurança de quem usa' : 'o uso normal'} do imóvel.`]] : [])];
}
export function sumario(X) {
  const D = partes(X), sub = l => l.map(x => [x.t, x.id, 2]);
  return K.sumarioCurto([['Folha de controle e legenda', 'controle', 1], ['1. Identificação', 's1', 1], ...(X.fotosImovel.length ? [['1.1 Fotos gerais do imóvel', 's1-1', 2]] : []), ['2. Objetivo e finalidade', 's2', 1], ['3. Pressupostos, ressalvas e condições limitantes', 's3', 1],
    ['4. O imóvel', 's4', 1], ...sub(D.s4), ['5. Metodologia', 's5', 1], ...sub(D.s5), ['6. Chaves e medidores', 's6', 1], ...sub(D.s6), ['7. Quadro-resumo', 's7', 1], ...sub(D.s7),
    ['8. Vistoria de cada local', 's8', 1], ...X.ordem.map((a, i) => [`8.${i + 1} ${X.nomeA(a)}`, `s8-${i + 1}`, 2]), ['9. Conclusão', 's9', 1], ['10. Encerramento', 's10', 1]], 's8-');
}

// ---------- ficha ----------
// na saída, o cabeçalho da ficha mostra o tipo da mudança; o resultado da comparação sai logo abaixo dela
export const tags = (n, v) => { const k = compara(v) ? Lo.tipoMud(v, n) : ''; return k ? [`m${k}`] : []; };
export function dados(X, n) {
  const { T, dt } = X, aut = Lo.textoAut(n), t = n.descManual && cheio(n.descricao) ? ponto(n.descricao) : Lo.descricaoLoc({ ...n, medida: '', local: '' }, { tipo: 'G' });   // o lugar e a medida têm campo próprio
  return { a: [], b: [dt('Descrição'), T(t), ...K.quadroMedidas(X, n), ...(aut ? [dt('Autorização'), T(frase(aut))] : [])] };
}
export const analise = () => null;

// documentos que a empresa recebeu: só o que foi marcado no laudo
function docsTxt(v) {
  const l = docsDe(v).filter(d => v.documentos?.[d.k]).map(d => d.frase);
  return l.length ? `${l.length > 1 ? 'Documentos consultados' : 'Documento consultado'}: ${listaTxt(l)}.` : docsRespondidos(v) ? 'Nenhum documento foi apresentado.' : 'Os documentos apresentados não foram informados.';
}

// blocos que não se separam na troca de folha
const junto = (...nos) => ({ stack: nos, unbreakable: true });

// ---------- quadro de cada local ----------
const curto = i => minuscula(String(i.o).split(':')[0].trim());
const altura = (X, mm) => mm * (TAM[X.L.fiTam] || 1);
function acabDoc(X, a) {
  const { v, T, C } = X, S = ehSaida(v) && a.ent, l = Lo.ELEMENTOS.map(([k, t]) => { const x = a.acab?.[k], e = S && a.ent.acab?.[k]; return [t, x, e, Lo.textoAcab(x), e ? Lo.textoAcab(e) : '']; }).filter(x => (S ? x[1]?.e || x[4] : x[3]));
  if (!l.length) return [];
  return [K.quadros(X, l.map(([t, x, e, agora, antes]) => [t, S ? { stack: [T(`Entrada: ${antes || 'sem registro'}`, { fontSize: 8.6, color: C.cinza }), T(`Saída: ${x?.e ? agora : 'sem registro'}`, { fontSize: 8.9, margin: [0, 1, 0, 0], bold: !!x?.e && !!antes && agora !== antes })] } : `${agora.charAt(0).toUpperCase()}${agora.slice(1)}`]))];
}
function fotosDoc(X, a) {
  const { v, img, fid, MM, LARG } = X, tem = f => f && img[fid(f)], im = f => img[fid(f)];
  if (!ehSaida(v)) {
    const l = X.fotosAmb.filter(x => x.a === a).map(({ f }) => ({ im: im(f), leg: X.legGeral(f, f.leg || X.nomeA(a)) }));
    return X.blocoFotos(l, l.length === 1 ? [[1, altura(X, 62), 0.72]] : [2, 4].includes(l.length) ? [[2, altura(X, 52)]] : gradeSobra(l, X.L));
  }
  const { pares, soltas } = Lo.paresFotos(a), w = (LARG - 4 * MM) / 2, leg = (r, f, d) => `${r}${cheio(f.leg) ? ` — ${f.leg}` : ''}${X.quandoOnde(f, d)}`, d1 = v.loc.ent.data, d2 = X.vi.data;
  const emPe = f => !tem(f) || im(f).h > im(f).w, alt = p => altura(X, emPe(p.ent) && emPe(p.sai) ? 74 : 52) * MM;   // duas fotos em pé: mais altas, para não ficarem estreitas
  // sem nenhuma foto de agora no local: as da entrada saem juntas, com o aviso uma vez só
  if (pares.length && !(a.fotos || []).some(tem)) { const l = pares.map(x => x.ent).filter(tem).map(f => ({ im: im(f), leg: leg('Entrada', f, d1) })); return l.length ? [...X.blocoFotos(l, l.length === 1 ? [[1, altura(X, 54), 0.6]] : gradeSobra(l, X.L)), X.p('Este local não foi fotografado na saída.')] : []; }
  const linhas = pares.filter(p => tem(p.ent) || tem(p.sai)).flatMap(p => {
    const h = alt(p); if (!tem(p.sai)) { const e = X.figura(im(p.ent), [w, h], leg('Entrada', p.ent, d1)); return [{ columns: [{ width: '*', stack: [e] }, { width: '*', text: 'Este ponto não foi fotografado na saída.', style: 'leg', alignment: 'center', margin: [0, e.altFoto / 2 - 6, 0, 0] }], columnGap: 4 * MM, unbreakable: true }]; }
    return X.grade([p.ent, p.sai].filter(tem).map(f => X.figura(im(f), [w, h], f === p.ent ? leg('Entrada', f, d1) : leg('Saída', f, d2))), 2);
  });
  const s = soltas.filter(tem).map(f => ({ im: im(f), leg: leg('Saída', f, d2) }));
  return [...linhas, ...X.blocoFotos(s, s.length === 1 ? [[1, altura(X, 54), 0.6]] : gradeSobra(s, X.L))];
}
function itensDoc(X, a) {
  const { v, tag, centro, MM, LARG } = X, I = Lo.itensDoLocal(v, a), S = ehSaida(v), linhas = [];
  const cods = i => Lo.mudancas(v).filter(x => x.a === a && x.n.itemId === i.id).map(x => x.num), nome = x => { const c = cods(x.i); return x.i.ok && x.r.s === 'C' && !c.length ? x.i.ok : `${curto(x.i)}${c.length ? ` (${c.join(', ')})` : ''}`; }, por = (k, l) => { if (l.length) linhas.push([k, frase(l.map(nome).join('; '))]); };
  if (S) { por('mig', I.C.filter(x => Lo.conhecido(a, x.i.id))); por('c', I.C.filter(x => !Lo.conhecido(a, x.i.id))); } else por('c', I.C);
  por('nc', I.NC);
  const mot = new Map(); I.NA.forEach(x => mot.set(x.mot, [...(mot.get(x.mot) || []), nome(x)])); if (mot.size) linhas.push(['na', frase([...mot].map(([m, l]) => `${l.join('; ')} (${m})`).join('. '))]);
  por('in', I.IN);
  const W = [33 * MM + 14, LARG - 33 * MM - 14];
  return linhas.length ? [junto(X.tabela([33 * MM, '*'], linhas.map(([k, t]) => X.rowV(W, [centro([tag(k)]), t])), { semCab: true }))] : [];
}
function bensDoc(X, a) {
  const { v, T } = X, S = ehSaida(v), l = (a.bens || []).filter(b => cheio(b.t)); if (!l.length) return [];
  const cods = b => { const c = Lo.mudancas(v).filter(x => x.n.bem === b.id).map(x => x.num); return c.length ? `ficha ${c.join(', ')}` : ''; }, obs = b => { const q = Lo.quantosFaltam(b), t = [q && `faltam ${q}`.replace(/^faltam 1 /, 'falta 1 '), semFim(b.obs), cods(b)].filter(cheio).join('; '); return t ? frase(t) : '—'; }, mai = s => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '—');
  const fecha = t => [l.length > 14 ? t : junto(t)];
  if (!S) return fecha(K.tabelaV(X, ['*', 20, 24, 66], [['Móvel ou equipamento'], ['Quantos', 1], ['Estado', 1], ['Marca, modelo e marcas de uso']], l.map(b => [semFim(b.t), K.cel(X, b.q || '—'), K.cel(X, ESTADOS[b.e]?.[0] || '—'), obs(b)])));
  const agora = b => { if (!b.ent) return mai(Lo.textoBem({ q: b.q, e: b.e })); const q = Lo.qtd(b.q); return b.r === 'desg' ? 'Desgaste do uso' : b.r === 'falta' && q && Lo.qtd(b.ent.q) > 1 ? `${q} no imóvel` : BENS_R[b.r]?.[0] || 'Não informado'; };
  return fecha(K.tabelaV(X, ['*', 40, 34, 42], [['Móvel'], ['Na entrada'], ['Na saída'], ['O que mudou']], l.map(b => [semFim(b.t), b.ent ? mai(Lo.textoBem(b.ent)) : 'Não constava da lista', ['dano', 'falta'].includes(b.r) ? T(agora(b), { bold: true }) : agora(b), obs(b)])));
}
function local(X, a, i) {
  const { v, h3, p, T, C } = X, tit = h3(`8.${i} ${X.nomeA(a)}`, `s8-${i}`, false), s = situacaoAmb(a, v), novo = ehSaida(v) && !a.antes, aviso = s === 'inex' ? (a.tipo === 'G' ? '' : 'Este local não existe no imóvel.') : s === 'nao' ? (a.tipo === 'G' ? 'Os itens gerais não foram verificados.' : 'Este local não foi verificado, e a situação dele é desconhecida.') : novo ? 'Este local não fazia parte da vistoria de entrada.' : '';
  const ini = [tit, ...(aviso ? [p(aviso)] : []), ...acabDoc(X, a)], blocos = [...fotosDoc(X, a), ...(s === 'inex' ? [] : itensDoc(X, a)), ...bensDoc(X, a)], out = [];
  // o título, os acabamentos e o primeiro bloco ficam na mesma folha
  if (blocos.length) out.push({ stack: [...ini, { ...blocos[0], unbreakable: false }], unbreakable: true }, ...blocos.slice(1)); else out.push({ stack: ini, unbreakable: true });
  if (v.ncs.some(n => n.ambId === a.id)) X.fichasDe(a, [{ text: 'OCORRÊNCIAS DESTE LOCAL', font: 'Mont', bold: true, fontSize: 7, color: C.cinza, characterSpacing: 0.7, margin: [0, 2, 0, 4] }], out);
  return out;
}

// ---------- seções ----------
export function corpo(X) {
  const { v, P, vi, ti, C, MM, p, ul, h2, h3, T, th, tabela, kv, pl, semPonto } = X, L = v.loc, D = partes(X), S = D.S, fase = L.fase, out = [], B = t => T(t, { bold: true }), doc = palavra(v), partesL = Lo.partesLoc(v), nome = (l, k) => l.find(x => x[0] === k)?.[1] || '', datas = K.datasVist(X), ordem = X.ordem;

  // ===== 1. IDENTIFICAÇÃO =====
  const ct = L.contrato || {}, prazo = [ct.ini && X.dataBR(ct.ini), ct.fim && X.dataBR(ct.fim)], contrato = [cheio(ct.n) && `nº ${semPonto(ct.n)}`, prazo[0] && prazo[1] ? `de ${prazo[0]} a ${prazo[1]}` : prazo[0] ? `com início em ${prazo[0]}` : prazo[1] ? `até ${prazo[1]}` : ''].filter(Boolean).join(', ');
  out.push(h2('1. Identificação', 's1'), p(`${K.contratante(X, 'do imóvel')} solicitou a elaboração do presente ${P.nome}, referente ao imóvel identificado abaixo.`),
    kv([['Contratante', X.nomeC || '—'], ['Locador(a)', semPonto(partesL.locador) || 'Não informado'], ['Locatário(a)', semPonto(partesL.locatario) || 'Não informado'], ...(partesL.imob ? [['Administradora', semPonto(partesL.imob)]] : []), ['Imóvel', K.nomeIm(X)], ['Endereço', K.ender(X) || '—'], ...(contrato ? [['Contrato', X.inicialMai(contrato)]] : []),
      ...(S ? [['Vistoria de entrada', ANTES(v)]] : []), [fase === 'ent' ? 'Vistoria de entrada' : fase === 'sai' ? 'Vistoria de saída' : 'Vistoria', datas], ...(cheio(quemFoi(v)) ? [['Acompanhantes', X.inicialMai(semPonto(quemFoi(v)))]] : []), ...(cheio(vi.equipe) ? [['Equipe da vistoria', semPonto(vi.equipe)]] : [])]));
  if (X.fotosImovel.length) out.push(...X.comTitulo(h3('1.1 Fotos gerais do imóvel', 's1-1'), X.blocoFotos(X.fotosImovel.map((f, i) => ({ im: X.img[X.fid(f)], leg: X.legFoto(i + 1, f) })), v.layFotosImovel || 'auto')));

  // ===== 2. OBJETIVO =====
  out.push(h2('2. Objetivo e finalidade', 's2'), ...(fase === 'ent' ? [p('O objetivo é registrar o estado do imóvel antes da entrega das chaves: acabamentos, instalações, móveis, equipamentos, chaves e leitura dos medidores, com os defeitos e as marcas que já existem.'),
    p('A finalidade é dar às partes uma referência comum. O art. 22, V, da Lei 8.245/1991 prevê que o locador entregue ao locatário, se ele pedir, a descrição minuciosa do estado do imóvel, com os defeitos existentes. Na devolução, o imóvel é comparado com esse registro (art. 23, III).')]
    : S || fase === 'sai' ? [p(D.cmp ? 'O objetivo é comparar o estado do imóvel na devolução com o da entrada, item por item, e separar o que é desgaste do uso, dano, alteração, falta e o que já existia.' : 'O objetivo é registrar o estado do imóvel na devolução: acabamentos, instalações, móveis, equipamentos, chaves e leitura dos medidores.'),
      p('A finalidade é dar base técnica para o encerramento da locação. Pelo art. 23, III, da Lei 8.245/1991, o locatário devolve o imóvel no estado em que o recebeu, salvo as deteriorações do uso normal.')]
      : [p('O objetivo é registrar o estado atual do imóvel, com a locação em andamento: acabamentos, instalações, móveis, equipamentos e leitura dos medidores.'), p('A finalidade é ter uma referência com data para as partes e para a comparação na devolução (Lei 8.245/1991, art. 23, III).')]));

  // ===== 3. PRESSUPOSTOS =====
  const sem = [[vi.energia, 'energia elétrica', 'as tomadas, a iluminação e os aparelhos não foram testados'], [vi.agua, 'água', 'as torneiras, as descargas, os ralos e o esgoto não foram testados'], [vi.gas, 'gás', 'os pontos de gás não foram testados']].filter(x => x[0] === false);
  out.push(h2('3. Pressupostos, ressalvas e condições limitantes', 's3'), ul([
    ['A vistoria é visual e se limita às partes ', B('aparentes e acessíveis'), ' na data indicada. Foram feitos só testes de uso, como abrir portas e torneiras, acionar descargas e acender lâmpadas, sem ensaios, cortes ou desmontagens.'],
    'O que estava atrás ou embaixo de móveis e objetos não foi visto.',
    [`Este ${doc} mostra o estado do imóvel${D.cmp ? ' e o que mudou' : ''}. `, B('Ele não diz quem deve pagar'), ' por reparo, reposição ou indenização: isso depende do contrato, da lei e do acordo entre as partes.'],
    ...(D.cmp ? ['A separação entre desgaste do uso e dano é uma avaliação técnica, feita pelo aspecto, pelo lugar e pelo tempo de locação. Quando só olhar não basta para saber de onde vem, a ocorrência fica como "causa a apurar".',
      ...(D.G.alt.some(x => x.n.mud?.aut !== 'sim') ? ['"Autorização não apresentada" ou "a confirmar" quer dizer que o documento não foi visto até a emissão. Não quer dizer que a autorização não exista.'] : [])] : []),
    ...(comEntradaFora(v) ? ['A vistoria de entrada apresentada foi feita por terceiros. As informações dela foram aceitas como constam do documento.'] : []),
    'As informações dadas pelas partes foram recebidas de boa-fé e não foram verificadas, salvo quando citadas nas fichas.',
    `Este ${doc} não verifica a estabilidade da estrutura nem avalia o valor do aluguel ou dos reparos.`,
    'O resultado vale para a data da vistoria. O estado do imóvel muda com o tempo e com o uso.', ...X.iaNota]),
  { stack: [h3('Condições desta vistoria', undefined, false), p([...sem.map(x => `No dia, não havia ${x[1]} no imóvel. Por isso, ${x[2]}.`), K.condicoes(X)].filter(Boolean).join(' '))], unbreakable: true });

  // ===== 4. O IMÓVEL =====
  const F = [['energia', vi.energia], ['água', vi.agua], ['gás', vi.gas]], liga = x => listaTxt(F.filter(f => f[1] === x).map(f => f[0])), forn = [liga(true) && `Com ${liga(true)}`, liga(false) && `sem ${liga(false)}`].filter(Boolean).join('; ');
  out.push(h2('4. O imóvel', 's4'), K.kv2(X, [['Tipo', ti.nome === 'Edifício' ? 'Prédio inteiro' : ti.nome || '—'], ['Uso', nome(USO_LOC, L.uso) || 'Não informado'], ['Móveis', nome(MOBILIA, L.mob) || 'Não informado'], ['No dia', X.inicialMai(forn) || 'Não informado']]));
  if (D.cap.length) out.push(h3(D.tit('s4-1'), 's4-1'), p(`O que o imóvel oferece para o uso, conforme o que foi visto no local${S ? ' na entrada e na saída' : ''}:`), kv(D.cap.map(([k, t]) => { const a = semPonto(L.cap[k]), e = S ? semPonto(L.ent.cap?.[k]) : a; return [t, `${X.inicialMai(a) || 'Não registrado agora'}${S ? (a === e ? ' (igual à entrada)' : ` (na entrada: ${e || 'sem registro'})`) : ''}`]; })));

  // ===== 5. METODOLOGIA =====
  const nLoc = K.locaisVistos(X).length, passos = S ? ['Leitura da vistoria de entrada e repetição das fotos, a partir dos mesmos pontos.', 'Verificação dos mesmos itens, um a um: igual à entrada ou mudou.', `Ficha com foto para cada mudança, com o tipo dela (item ${D.item('s5-3')}).`, D.B.ant.length && 'Conferência dos móveis e equipamentos da lista de entrada.', 'Contagem das chaves devolvidas e nova leitura dos medidores.']
    : ['Percurso por todos os locais, com fotos de cada um.', 'Verificação dos itens de cada local, com testes de uso.', `Ficha com foto para cada defeito ou marca${D.cmp ? `, comparada com a vistoria de entrada apresentada (item ${D.item('s5-3')})` : ''}.`, D.B.l.length && 'Lista dos móveis e equipamentos, com o estado de cada um.', (D.Q.l.length || D.med.length) && `Contagem das chaves${fase === 'sai' ? ' devolvidas' : ''} e leitura dos medidores.`];
  out.push(h2('5. Metodologia', 's5'), h3(D.tit('s5-1'), 's5-1'), { ol: passos.filter(Boolean).map(t => ({ text: t, margin: [0, 0, 0, 2] })), markerColor: C.terra, margin: [5, 0, 0, 6] },
    p(`A vistoria foi feita em ${datas}${nLoc ? ` e percorreu ${pl(nLoc, 'local', 'locais')}` : ''}. Cada ocorrência recebeu um número (OC-01, OC-02…) e uma ficha, no quadro do local em que está${S ? '. As que vieram da entrada mantêm o número que tinham' : ''}. ${docsTxt(v)}`));
  if (D.tit('s5-2')) out.push(junto(h3(D.tit('s5-2'), 's5-2', false), tabela([30 * MM, '*'], [[th('Estado'), th('O que significa')], ...Object.values(ESTADOS).map(([t, d]) => [B(t), frase(d)])])));
  if (D.cmp) out.push(junto(h3(D.tit('s5-3'), 's5-3', false), p(`Cada ocorrência que não existia na entrada${S ? ', ou que piorou,' : ''} recebeu um destes tipos:`), K.tabelaV(X, [36, '*'], [['Tipo', 1], ['O que significa']], Object.entries(MUDOU).filter(([k]) => k !== 'ja' || !S).map(([k, x]) => [etq(X, k), x[1]]))));
  out.push(h3(D.tit('s5-4'), 's5-4'), p(K.textoEquip(X)), ...X.eqBlocos(), h3(D.tit('s5-5'), 's5-5'), ul(K.listaNormas(['ABNT NBR 13752', 'Lei 8.245/1991', 'Lei 13.709/2018'], v.ncs.map(n => n.requisito)).map((t, i, l) => `${t}${i === l.length - 1 ? '.' : ';'}`)));

  // ===== 6. CHAVES E MEDIDORES =====
  const grade3 = l => (l.length ? [...X.grade(l.map(([f, t, d]) => X.figura(X.img[X.fid(f)], [(X.LARG - 8 * MM) / 3, altura(X, 41) * MM], `${t}${cheio(f.leg) && f.leg !== t ? ` — ${f.leg}` : ''}${X.quandoOnde(f, d)}`)), 3)] : []), tem = l => (l || []).filter(f => X.img[X.fid(f)]), dEnt = S ? L.ent.data : vi.data, Q = D.Q.l, fE = tem(L.chFotos), fS = tem(L.chFotosS);
  const bloco = (id, t, n = 0) => out.push(n > 14 ? h3(D.tit(id), id) : junto(h3(D.tit(id), id, false), t), ...(n > 14 ? [t] : []));   // o título e a tabela na mesma folha
  out.push(h2('6. Chaves e medidores', 's6'));
  if (!Q.length) bloco('s6-1', p('As chaves e os controles não foram relacionados.'));
  else if (S) bloco('s6-1', K.tabelaV(X, ['*', 28, 28, 28], [['Chave ou controle'], ['Na entrada', 1], ['Na saída', 1], ['Falta', 1]], Q.map(c => { const f = D.Q.faltam.find(x => x.c === c); return [semFim(c.t), K.cel(X, c.ent ? c.q || '—' : 'Não constava'), K.cel(X, c.dev || 'Não contada'), f ? K.cel(X, f.n, { bold: true, color: C.terra }) : K.cel(X, cheio(c.dev) && cheio(c.q) ? 'Nenhuma' : '—')]; })), Q.length);
  else bloco('s6-1', K.tabelaV(X, ['*', 34], [['Chave ou controle'], [fase === 'sai' ? 'Devolvidas' : 'Quantidade', 1]], Q.map(c => [semFim(c.t), K.cel(X, (fase === 'sai' ? c.dev : c.q) || '—')])), Q.length);
  out.push(...grade3([...(fase === 'sai' && !S ? [] : fE.map(f => [f, S ? 'Chaves na entrada' : 'Chaves', dEnt])), ...fS.map(f => [f, 'Chaves devolvidas', vi.data])]));
  const M = D.med, fotosM = Lo.medidores(v).flatMap(m => [...tem(m.m.fotos).map(f => [f, `${m.t}${S ? ', na entrada' : ''}`, dEnt]), ...tem(m.m.fotosS).map(f => [f, `${m.t}, na saída`, vi.data])]);
  if (!M.length) bloco('s6-2', p('A leitura dos medidores não foi registrada.'));
  else if (S) { bloco('s6-2', K.tabelaV(X, ['*', 30, 30, 30, 28], [['Medidor'], ['Número', 1], ['Na entrada', 1], ['Na saída', 1], ['Consumo', 1]], M.map(m => [m.t, K.cel(X, m.m.n || '—'), K.cel(X, lerMed(m.m.ent, m.un)), K.cel(X, lerMed(m.m.sai, m.un)), K.cel(X, Lo.consumo(m) || '—')])));
    out.push(...(M.some(m => m.menor) ? [p(`A leitura de ${listaTxt(M.filter(m => m.menor).map(m => minuscula(m.t)))} na saída é menor que a da entrada. Isso acontece quando o medidor é trocado ou zerado, ou por erro de leitura. O consumo não foi calculado.`)] : [])); }
  else bloco('s6-2', K.tabelaV(X, ['*', 44, 44], [['Medidor'], ['Número', 1], ['Leitura no dia', 1]], M.map(m => [m.t, K.cel(X, m.m.n || '—'), K.cel(X, lerMed(fase === 'sai' ? m.m.sai : m.m.ent, m.un))])));
  out.push(...grade3(fotosM));

  // ===== 7. QUADRO-RESUMO =====
  out.push(h2('7. Quadro-resumo', 's7'), p('Resumo do que foi verificado. Os detalhes estão no quadro de cada local, no item 8.'), cartoes(X, D), ...X.croquiNoQuadro({ tit: D.tit('s7-1'), id: 's7-1' }));
  if (D.tit('s7-2')) {
    out.push(h3(D.tit('s7-2'), 's7-2')); const linha = x => [K.codigo(X, x.num), x.n.titulo || '—', x.a ? X.nomeA(x.a) : '—'];
    if (D.cmp) out.push(p(D.mudou.length ? 'As ocorrências estão separadas pelo tipo de mudança.' : semOcorrencia(X, D)), tabela([14 * MM, '*', 58 * MM], [[th('Ficha', { alignment: 'center' }), th('Ocorrência'), th('Local')],
      ...Lo.ORDEM_MUD.filter(k => D.G[k].length).flatMap(k => [K.linhaGrupo(X, 3, k ? { columns: [{ width: 'auto', stack: [X.tag(`m${k}`)] }, { width: '*', text: EXPLICA[k], fontSize: 8.6, color: C.texto2, margin: [0, 0.8, 0, 0] }], columnGap: 6 } : K.tituloGrupo(X, 'Tipo a definir')), ...D.G[k].map(x => { const [a, t, o] = linha(x), aut = [Lo.piorou(x.n) && 'já existia na entrada e piorou', Lo.textoAut(x.n)].filter(Boolean).join('; '); return [a, aut ? { stack: [t, T(frase(aut), { fontSize: 8.6, color: C.cinza })] } : t, o]; })])]));
    else out.push(p(fase === 'ent' ? 'Defeitos e marcas que já existiam antes do início da locação:' : 'Defeitos e marcas encontrados na vistoria:'), K.tabelaV(X, [14, '*', 58], [['Ficha', 1], ['Ocorrência'], ['Local']], Lo.mudancas(v).map(linha)));
  }
  out.push(h3(D.tit('s7-3'), 's7-3'), ...(ordem.length ? [K.tabelaLocais(X, [S ? 'Mudaram' : 'Com defeito', 'Não verificados'], 24)] : [p('Nenhum local foi cadastrado.')]));

  // ===== 8. LOCAIS =====
  out.push({ ...h2('8. Vistoria de cada local', 's8'), headlineLevel: 3 }, p(S ? 'Em cada local: os acabamentos e as fotos nas duas datas, a comparação de cada item, os móveis e as fichas das ocorrências.' : 'Em cada local: os acabamentos, as fotos, a situação de cada item, os móveis e as fichas das ocorrências.'));
  ordem.forEach((a, i) => out.push(...local(X, a, i + 1)));

  // ===== 9 E 10. CONCLUSÃO E ENCERRAMENTO =====
  out.push(h2('9. Conclusão', 's9'), ...conclusaoDe(v).map(t => p(t)),
    K.notaBox(X, fase === 'sai' ? `Se houver dúvida sobre algum registro, confira no imóvel antes de fazer qualquer reparo: o reparo apaga o que foi constatado.` : `Guarde este ${doc} com o contrato. O defeito que aparecer durante a locação deve ser comunicado por escrito, logo que for percebido (Lei 8.245/1991, art. 23, IV).`),
    X.encerramento('10. Encerramento', 's10'));
  return out;
}

// ---------- anexo: ciência das partes ----------
export function termo(X) {
  const { v, P, T, p, h2, C, MM, LARG } = X, LA = 72 * MM, linha = w => ({ canvas: [{ type: 'line', x1: 0, y1: 0, x2: w, y2: 0, lineWidth: 0.5, lineColor: C.cinza2 }], margin: [0, 13, 0, 0] }), wE = LARG - LA - 16 - 7 * MM;
  const quadro = c => { const im = X.assLoc?.[c.id]; return { table: { widths: ['*'], dontBreakRows: true, body: [[{ columns: [{ width: '*', stack: [
    { text: Lo.nomePapel(c.papel).toUpperCase(), font: 'Mont', bold: true, fontSize: 7, color: C.terra, characterSpacing: 0.6, margin: [0, 0, 0, 3] }, T(c.quem || 'Nome: ____________________________________', { bold: !!c.quem }), T(cheio(c.doc) ? `CPF ou CNPJ: ${X.formatarDoc(c.doc)}` : 'CPF ou CNPJ: __________________________', { fontSize: 9.4, margin: [0, 2, 0, 0] }),
    { text: 'RESSALVA', font: 'Mont', bold: true, fontSize: 6.6, color: C.cinza, characterSpacing: 0.6, margin: [0, 7, 0, 0] }, ...(cheio(c.ress) ? [T(ponto(c.ress), { fontSize: 9.6, margin: [0, 2, 0, 0] })] : im ? [T('Nenhuma.', { fontSize: 9.6, margin: [0, 2, 0, 0] })] : [linha(wE), linha(wE)])] },
  { width: LA, stack: [im ? X.imgAss(im, c.meta, LA) : X.brancoAss(), { canvas: [{ type: 'line', x1: 0, y1: 0, x2: LA, y2: 0, lineWidth: 0.8, lineColor: C.graf }], margin: [0, 0, 0, 4] }, { text: im && c.em ? `Assinado em ${dataBR(c.em)}` : 'Assinatura e data', fontSize: 9, alignment: 'center', color: C.cinza }] }], columnGap: 7 * MM }]] },
  layout: { hLineWidth: () => 0.6, vLineWidth: () => 0.6, hLineColor: () => C.linha, vLineColor: () => C.linha, paddingLeft: () => 8, paddingRight: () => 8, paddingTop: () => 7, paddingBottom: () => 8 }, unbreakable: true, margin: [0, 0, 0, 8] }; };
  return [h2(X.titAnexo('termo'), 'anx-termo'), p(`As partes abaixo receberam o ${P.nome} nº ${v.numero}, com a vistoria de ${K.datasVist(X)}, e puderam conferir o que ele descreve. A assinatura confirma o recebimento. Quem discorda de algum registro escreve a ressalva no próprio quadro.`), ...Lo.ciencias(v).map(quadro),
    T('Os dados pessoais e as fotos deste documento são usados só para esta finalidade (Lei 13.709/2018).', { fontSize: 8.6, color: C.cinza })];
}
