// Vistoria de locação: regras. Cria a saída a partir da entrada, diz o que mudou, soma chaves, medidores e móveis e monta a conclusão.
// Usado nas telas, nas pendências, na planilha e no PDF. Não depende da tela. O documento mostra o que mudou: quem paga é assunto do contrato, da lei e das partes.
import { ehSaida, comEntradaFora, ESTADOS, MUDOU, AUTORIZ, BENS_R, MEDIDORES, PAPEIS, completarLoc } from './roteiro-locacao.js';
import { ACABAMENTOS } from './cautelar.js';
import { lerNum } from './numero.js';
import { minuscula } from './catalogo.js';
import { gruposDoAmbiente, acharItem } from './roteiro.js';
import { contarItens, ambientesOrdenados, situacaoAmb, numerarNCs, porNum, motivoNA, palavra } from './laudo.js';
import { fotosGerais } from './fotosgerais.js';
import { datasVistoria, listaTxt, plural } from './analise.js';

const cheio = s => String(s ?? '').trim() !== '';
const semPonto = s => String(s || '').trim().replace(/\.$/, '');
const dataBR = d => (d ? String(d).slice(0, 10).split('-').reverse().join('/') : '');

// ---------- partes ----------
export const PAPEL_COND = { locador: 'locador', locatario: 'locatario', imobiliaria: 'imob' };   // condição do contratante → parte da locação
// quem contratou já é uma das partes: o nome dele não é digitado de novo
export const contratou = v => PAPEL_COND[v.cliente?.condicao] || '';
export function partesLoc(v) {
  const L = v.loc || {}, k0 = contratou(v);
  return Object.fromEntries(['locador', 'locatario', 'imob'].map(k => [k, String((k === k0 && v.cliente.nome) || L[k] || '').trim()]));
}
// quem assina a ciência: locador e locatário sempre; a administradora, quando há; e quem mais for incluído. id vazio: ainda não foi preenchido
export function ciencias(v) {
  const p = partesLoc(v), l = v.loc?.ass || [], ordem = PAPEIS.map(x => x[0]);
  const faltam = ['locador', 'locatario', ...(p.imob ? ['imob'] : [])].filter(k => !l.some(x => x.papel === k)).map(k => ({ id: '', papel: k, nome: '', doc: '', ress: '', img: '' }));
  return [...l, ...faltam].sort((a, b) => ordem.indexOf(a.papel) - ordem.indexOf(b.papel)).map(x => ({ ...x, quem: cheio(x.nome) ? x.nome.trim() : p[x.papel] || '' }));
}
export const nomePapel = k => PAPEIS.find(x => x[0] === k)?.[1] || '';

// ---------- criar a saída ----------
// A saída é um laudo novo, com número, data e ART próprios. Leva da entrada os locais, as respostas, as fichas (com o número que já tinham), as fotos,
// os acabamentos, os móveis, as chaves e os medidores. Quem chama copia as fotos. A lista de itens é a mesma da entrada, para dar para comparar.
export function saidaDe(V, { id, hoje }) {
  const n = JSON.parse(JSON.stringify(V)), nums = numerarNCs(V), L = completarLoc(n.loc);
  Object.assign(n, { id, criadoEm: new Date().toISOString(), revisao: 'R00', numero: `000/${hoje.slice(0, 4)}`, historico: [], assinatura: null, emitidoEm: null, emitidos: [], mudou: false, mudaOk: false, eqOk: false,
    artFotos: [], artAss: null, anexos: [], fotosImovel: [], docsNenhum: false, documentos: { ...n.documentos, entrada: true, autoriz: false, contas: false } });
  for (const k of ['vez', 'por', 'origem', 'revistoria', 'ia', 'servicoId', 'fotoCapa', 'padOk']) delete n[k];
  n.responsavel = { ...n.responsavel, art: '' };
  n.vistoria = { data: hoje, acompanhantes: '', representante: '', energia: null, agua: null, gas: null, naoAcessados: '' };
  n.loc = { ...L, fase: 'sai', ent: { id: V.id, numero: V.numero, revisao: V.revisao, data: V.vistoria?.data || '', emitido: V.emitidoEm || '', cap: { ...L.cap } }, ass: [], conc: '',
    chaves: L.chaves.filter(c => cheio(c.t)).map(c => ({ ...c, ent: true, dev: '' })), chFotosS: [], med: Object.fromEntries(MEDIDORES.map(([k]) => [k, { ...L.med[k], sai: '', fotosS: [] }])) };
  for (const a of n.ambientes) {
    a.antes = Object.fromEntries(Object.entries(a.itens || {}).map(([k, x]) => [k, x.s || '']));
    a.ent = { fotos: fotosGerais(a), acab: a.acab || {} }; delete a.fotoGeral; delete a.fotoDados;
    a.itens = {}; a.fotos = [];
    a.acab = Object.fromEntries(Object.entries(a.acab || {}).map(([k, x]) => [k, { m: x.m || '', e: '' }]));   // o material costuma ser o mesmo: só o estado é respondido de novo
    a.bens = (a.bens || []).filter(b => cheio(b.t)).map(b => ({ id: b.id, t: b.t, ent: { q: b.q, e: b.e, obs: b.obs }, q: '', e: '', obs: '', r: '' }));
  }
  for (const x of n.ncs) { x.num = parseInt(nums[x.id].slice(3), 10); for (const k of ['novaRev', 'revs', 'desde', 'mud']) delete x[k]; x.rev = { s: '', obs: '', fotos: [] }; }
  return n;
}
// cada foto da entrada com a de agora, tirada do mesmo ponto, e as fotos que só existem na saída
export function paresFotos(a) {
  const ent = a.ent?.fotos || [], sai = a.fotos || [], ids = new Set(ent.map(f => f.id));
  return { pares: ent.map(f => ({ ent: f, sai: sai.find(x => x.de === f.id) || null })), soltas: sai.filter(x => !ids.has(x.de)) };
}
export const fotosSemPar = a => paresFotos(a).pares.filter(p => !p.sai).map(p => p.ent);   // da entrada, sem a de agora

// ---------- respostas da saída ----------
const fichasDo = (v, a, itemId) => v.ncs.filter(n => n.ambId === a.id && n.itemId === itemId);
// o que a entrada dizia do item: 'C', 'NC', 'IN', 'NA' (não verificado) ou '' (o local não fazia parte)
export const naEntrada = (a, itemId) => (a.antes ? a.antes[itemId] || 'NA' : '');
export const conhecido = (a, itemId) => ['C', 'NC', 'IN'].includes(naEntrada(a, itemId));
// a resposta do item acompanha o resultado das fichas que vieram da entrada
export function acertarItem(v, a, itemId) {
  const l = fichasDo(v, a, itemId), ant = l.filter(n => !n.novaRev); if (!ant.length) return;
  const ss = ant.map(n => n.rev?.s || ''), s = l.length > ant.length || ss.some(x => x === 'a' || x === 'c') ? 'NC' : ss.includes('') ? '' : ss.includes('x') ? 'NA' : 'C';
  if (!s) { delete a.itens[itemId]; return; }
  a.itens[itemId] = { ...(a.itens[itemId] || {}), s, ...(s === 'NA' ? { motivo: ant.find(n => n.rev.s === 'x').rev.obs || a.itens[itemId]?.motivo || '' } : {}) };
}
// ficha nova na saída: o tipo da mudança já vem marcado quando a entrada responde por si
export const tipoInicial = (a, itemId) => { const s = naEntrada(a, itemId); return s === 'IN' ? 'alt' : s === 'NA' || !s ? 'semb' : ''; };

// ---------- o que mudou ----------
export const pedeMudanca = v => ehSaida(v) || comEntradaFora(v);   // a ficha pede o tipo da mudança
// 'ja' já existia e continua igual · 'rep' reparada durante a locação · 'nv' não verificada agora · uma das chaves de MUDOU · '' falta dizer
export function tipoMud(v, n) {
  if (!ehSaida(v) || n.novaRev) return n.mud?.k || '';
  return { n: 'ja', c: 'rep', x: 'nv', a: n.mud?.k || '' }[n.rev?.s] ?? '';
}
export const NOMES_MUD = { ...Object.fromEntries(Object.entries(MUDOU).map(([k, x]) => [k, x[0]])), rep: 'Reparada durante a locação', nv: 'Não verificada na saída' };
export const nomeMud = (v, n) => NOMES_MUD[tipoMud(v, n)] || '';
export const ORDEM_MUD = ['dano', 'falta', 'alt', 'apu', 'desg', 'semb', 'rep', 'ja', 'nv', ''];
// todas as fichas, com o tipo de mudança: [{ n, num, a, k }]
export function mudancas(v) {
  const nums = numerarNCs(v);
  return [...v.ncs].sort(porNum(nums)).map(n => ({ n, num: nums[n.id], a: v.ambientes.find(a => a.id === n.ambId), k: tipoMud(v, n) }));
}
export function porTipoMud(v) { const g = Object.fromEntries(ORDEM_MUD.map(k => [k, []])); for (const x of mudancas(v)) (g[x.k] || g['']).push(x); return g; }
export const MUDARAM = ['dano', 'falta', 'alt', 'apu', 'desg'];   // o que não existia na entrada
export const textoAut = n => (n.mud?.k === 'alt' && AUTORIZ[n.mud.aut] ? `${AUTORIZ[n.mud.aut][1]}${n.mud.aut === 'sim' && cheio(n.mud.doc) ? ` (${semPonto(n.mud.doc)})` : ''}` : '');

// texto da ficha: o local, o que foi encontrado, onde e a medida. Sem "constatou-se": os títulos da locação já dizem o estado
export function descricaoLoc(n, a) {
  const t = semPonto(n.titulo) || '…', it = acharItem(n.itemId) || {}, un = String(n.unidade || it.medida || '').trim(), med = cheio(n.medida) ? `, com ${/abertura/i.test(it.mlabel || '') ? 'abertura' : 'medida'} de ${String(n.medida).trim().replace('.', ',')}${un ? ` ${un}` : ''}` : '';
  return `${a.tipo === 'G' ? t.charAt(0).toUpperCase() + t.slice(1) : `${a.nome}: ${minuscula(t)}`}${cheio(n.local) ? `, ${semPonto(n.local)}` : ''}${med}.`.replace('….', '…');
}

// ---------- acabamentos, móveis, chaves e medidores ----------
export const ELEMENTOS = ACABAMENTOS.filter(([k]) => k !== 'fach');   // piso, parede, teto e portas; a fachada é item da lista
export const temAcab = a => [...'qmbcvg'].includes(a.tipo);
export const nomeEst = e => ESTADOS[e]?.[0].toLowerCase() || '';
export const textoAcab = x => [cheio(x?.m) && minuscula(x.m.trim()), nomeEst(x?.e)].filter(Boolean).join(', ');   // "cerâmica, bom"
export const textoBem = b => [[qtd(b?.q) > 1 && `${qtd(b.q)} unidades`, nomeEst(b?.e)].filter(Boolean).join(', '), semPonto(b?.obs)].filter(Boolean).join('; ');   // "2 unidades, bom; risco na porta"
export const quantosFaltam = b => { const e = qtd(b.ent?.q), q = qtd(b.q); return b.r === 'falta' && e > 1 && q !== null && q < e ? `${e - q} de ${e}` : ''; };   // "1 de 4"
export const qtd = s => { const n = lerNum(s); return n === null ? null : Math.max(0, n); };
export const bensDe = v => ambientesOrdenados(v).flatMap(a => (a.bens || []).filter(b => cheio(b.t)).map(b => ({ a, b })));
export function resumoBens(v) {
  const l = bensDe(v), g = k => l.filter(x => x.b.r === k), ant = l.filter(x => x.b.ent);
  return { l, ant, novos: ehSaida(v) ? l.filter(x => !x.b.ent) : [], sem: ant.filter(x => !BENS_R[x.b.r]), ...Object.fromEntries(Object.keys(BENS_R).map(k => [k, g(k)])) };
}
// o que a entrada dizia do móvel de uma ficha
export function antesDoBem(v, n) { const b = v.ambientes.flatMap(a => a.bens || []).find(x => x.id === n.bem); return b?.ent ? `Na lista de entrada: ${textoBem(b.ent) || 'sem estado informado'}.` : 'Não constava da lista de entrada.'; }
export const chavesDe = v => (v.loc?.chaves || []).filter(c => cheio(c.t));
export function resumoChaves(v) {
  const l = chavesDe(v), S = v.loc?.fase === 'sai', q = l.reduce((s, c) => s + (qtd(c.q) || 0), 0), resp = l.filter(c => qtd(c.dev) !== null), dev = resp.reduce((s, c) => s + qtd(c.dev), 0);
  return { l, q, dev, resp: resp.length, faltam: S ? resp.filter(c => qtd(c.q) !== null && qtd(c.dev) < qtd(c.q)).map(c => ({ c, n: qtd(c.q) - qtd(c.dev) })) : [] };
}
export const faltaTxt = K => listaTxt(K.faltam.map(x => `${minuscula(semPonto(x.c.t))} (${x.n} de ${qtd(x.c.q)})`));   // "porta de entrada (1 de 3)"
// leitura como foi digitada, com vírgula nos decimais. Em energia, "15.230" é quinze mil; em m³, o ponto vale como vírgula
export const leitura = (s, un) => { const t = String(s ?? '').trim(); return t.includes(',') || (un === 'kWh' && /^\d{1,3}(\.\d{3})+$/.test(t)) ? t : t.replace('.', ','); };
export const consumo = m => (m.uso === null ? '' : `${m.uso.toLocaleString('pt-BR', { maximumFractionDigits: 3 })} ${m.un}`);
// os três medidores, com o consumo entre as duas datas quando as leituras são números e a de saída não é menor
export function medidores(v) {
  return MEDIDORES.map(([k, t, un]) => { const m = v.loc?.med?.[k] || {}, mil = un === 'kWh', a = lerNum(m.ent, mil), b = lerNum(m.sai, mil); return { k, t, un, m, tem: cheio(m.n) || cheio(m.ent) || cheio(m.sai), uso: a !== null && b !== null && b >= a ? Math.round((b - a) * 1000) / 1000 : null, menor: a !== null && b !== null && b < a }; });
}

// Listas de fotos das chaves e de cada medidor. antes: a da entrada, vista na saída; pega(v): a lista dentro do trabalho
export function listasEntrega(v) {
  if (!v.loc) return []; const S = ehSaida(v), sai = v.loc.fase === 'sai';
  const g = [['ch', 'Chaves e controles', 'chaves', 'chFotos', 'chFotosS', w => w.loc], ...[['luz', 'energia'], ['agua', 'água'], ['gas', 'gás']].map(([k, n]) => [`med-${k}`, `Medidor de ${n}`, `med-${k}`, 'fotos', 'fotosS', w => w.loc?.med?.[k]])];
  return g.flatMap(([k, t, alvo, e, s, de]) => [...(S ? [{ k: `${k}-e`, t, alvo, antes: true, pega: w => de(w)?.[e] }] : []), { k, t, alvo, antes: false, pega: w => de(w)?.[sai ? s : e] }]);
}

// ---------- itens de um local, separados pela resposta ----------
export function itensDoLocal(v, a) {
  const l = gruposDoAmbiente(a, v).flatMap(g => g.itens.map(i => ({ i, g, r: a.itens[i.id] || {}, antes: naEntrada(a, i.id) }))), g = k => l.filter(x => x.r.s === k);
  return { l, C: g('C'), NC: g('NC'), IN: g('IN'), NA: l.filter(x => !x.r.s || x.r.s === 'NA').map(x => ({ ...x, mot: motivoNA(x.r) })) };
}

// ---------- conclusão automática ----------
export const piorou = n => n.rev?.s === 'a';   // já existia na entrada e piorou
const cita = l => listaTxt(l.map(x => `${x.num} (${minuscula(semPonto(x.n.titulo))}${piorou(x.n) ? '; já existia e piorou' : ''})`));
const codigos = l => listaTxt(l.map(x => x.num));
export function conclusaoLoc(v) {
  const Q = contarItens(v), L = v.loc || {}, doc = palavra(v), S = ehSaida(v), F = comEntradaFora(v); if (!Q.ver) return ['Nenhum item foi verificado até agora. A conclusão depende do que for verificado na vistoria.'];
  const out = [], d = datasVistoria(v), n = v.ncs.length, q = v.ambientes.filter(a => a.tipo !== 'G' && situacaoAmb(a, v) === 'visto').length, onde = `${plural(Q.ver, 'item', 'itens')}${q ? ` em ${plural(q, 'local', 'locais')}` : ''}`, G = porTipoMud(v), B = resumoBens(v), K = resumoChaves(v);
  if (S) out.push(`A vistoria de saída, feita em ${d}, comparou o imóvel com a vistoria de entrada de ${dataBR(L.ent.data)}, local por local. Foram verificados ${onde}.`);
  else if (L.fase === 'sai') out.push(`A vistoria de saída, feita em ${d}, registrou o estado do imóvel na devolução. Foram verificados ${onde}. ${F ? 'A comparação foi feita com a vistoria de entrada apresentada, que não foi elaborada nesta vistoria.' : 'A vistoria de entrada não foi apresentada. Por isso, não é possível dizer o que mudou durante a locação.'}`);
  else if (L.fase === 'dur') out.push(`A vistoria, feita em ${d}, registrou o estado atual do imóvel, com a locação em andamento. Foram verificados ${onde}. ${F ? 'A comparação foi feita com a vistoria de entrada apresentada, que não foi elaborada nesta vistoria.' : 'Não há vistoria de entrada. Por isso, não é possível dizer o que já existia no início da locação.'}`);
  else out.push(`A vistoria de entrada, feita em ${d}, registrou o estado do imóvel antes do início da locação. Foram verificados ${onde}.`);

  if (S || F) {
    const mud = MUDARAM.flatMap(k => G[k]), ruins = [...B.dano, ...B.falta];
    if (!mud.length && !G.semb.length && !G[''].length && !ruins.length) out.push('Não foi constatada mudança em relação à entrada nos itens verificados.');
    if (G.dano.length) out.push(`${G.dano.length > 1 ? 'Danos ocorridos' : 'Dano ocorrido'} depois da entrada: ${cita(G.dano)}.`);
    if (G.falta.length) out.push(`Estava no imóvel na entrada e não está mais: ${cita(G.falta)}.`);
    if (G.alt.length) out.push(`${G.alt.length > 1 ? 'Alterações feitas' : 'Alteração feita'} depois da entrada: ${listaTxt(G.alt.map(x => { const t = textoAut(x.n); return `${x.num} (${minuscula(semPonto(x.n.titulo))}${piorou(x.n) ? '; já existia e piorou' : ''}${t ? `; ${t}` : ''})`; }))}.`);
    if (G.apu.length) out.push(`${G.apu.length > 1 ? 'Apareceram' : 'Apareceu'} depois da entrada, com causa a apurar: ${cita(G.apu)}. A vistoria é visual e não mostra a origem.`);
    if (G.desg.length) out.push(`Desgaste que vem do uso normal: ${cita(G.desg)}.`);
    if (G.semb.length) out.push(`Sem registro na entrada, e por isso sem como dizer quando ${G.semb.length > 1 ? 'surgiram' : 'surgiu'}: ${codigos(G.semb)}.`);
    if (G.ja.length) out.push(`${G.ja.length > 1 ? 'Já existiam na entrada e continuam iguais' : 'Já existia na entrada e continua igual'}: ${codigos(G.ja)}.`);
    if (G.rep.length) out.push(`${G.rep.length > 1 ? 'Foram reparadas' : 'Foi reparada'} durante a locação: ${codigos(G.rep)}.`);
    if (G.nv.length) out.push(`${G.nv.length > 1 ? 'Não puderam ser verificadas' : 'Não pôde ser verificada'} na saída: ${codigos(G.nv)}.`);
    const nome = l => listaTxt(l.map(x => minuscula(semPonto(x.b.t))));
    if (B.ant.length) { const p = [B.igual.length && `${B.igual.length} ${B.igual.length > 1 ? 'estão iguais' : 'está igual'}`, B.desg.length && `${B.desg.length} com desgaste do uso`, B.dano.length && `${B.dano.length} com dano (${nome(B.dano)})`, B.falta.length && `${B.falta.length} em falta (${B.falta.map(x => [minuscula(semPonto(x.b.t)), quantosFaltam(x.b)].filter(Boolean).join(', ')).join('; ')})`].filter(Boolean); if (p.length) out.push(`Dos móveis e equipamentos da lista de entrada: ${listaTxt(p)}.`); }
    if (B.novos.length) out.push(`${plural(B.novos.length, 'móvel ou equipamento não constava', 'móveis e equipamentos não constavam')} da lista de entrada: ${nome(B.novos)}.`);
  } else {
    out.push(n ? `${n > 1 ? `Foram registradas ${n} ocorrências` : 'Foi registrada uma ocorrência'}, ${n > 1 ? 'descritas' : 'descrita'} em ficha com foto.${L.fase === 'ent' ? ` ${n > 1 ? 'Elas existiam' : 'Ela existia'} antes do início da locação.` : ''}` : 'Não foi registrado defeito nem marca nos itens verificados.');
    if (B.l.length) out.push(`${plural(B.l.length, 'móvel ou equipamento está listado', 'móveis e equipamentos estão listados')} com o estado de cada um.`);
  }
  if (L.fase === 'sai' && K.resp) out.push(K.faltam.length ? `${K.faltam.reduce((s, x) => s + x.n, 0) > 1 ? 'Chaves e controles que não foram devolvidos' : 'Chave ou controle que não foi devolvido'}: ${faltaTxt(K)}.` : S && K.resp === K.l.length ? 'Todas as chaves e os controles entregues na entrada foram devolvidos.' : `${K.dev > 1 ? `Foram devolvidos ${K.dev} itens` : K.dev ? 'Foi devolvido um item' : 'Não foi devolvido nenhum item'} entre chaves e controles.`);
  else if (L.fase === 'ent' && K.q) out.push(`${K.q > 1 ? `Foram relacionados ${K.q} itens` : 'Foi relacionado um item'} entre chaves e controles.`);
  if (Q.nao) out.push(`${plural(Q.nao, 'item não pôde ser verificado', 'itens não puderam ser verificados')}, e a situação ${Q.nao > 1 ? 'deles' : 'dele'} é desconhecida.`);
  if (L.fase === 'ent') {
    if (qtd(L.contrato?.dias)) out.push(`Pelo contrato, há ${plural(qtd(L.contrato.dias), 'dia', 'dias')} para apontar diferença em relação a este registro.`);
    out.push(`Na devolução, o imóvel deve ser comparado com este ${doc}, local por local.`);
  } else if (S || F) out.push(`Este ${doc} mostra o que mudou entre as duas datas. Quem responde por cada reparo depende do contrato, da lei e do acordo entre as partes.`);
  else out.push(`Este ${doc} serve de base para comparar o imóvel com vistorias futuras.`);
  return out;
}
