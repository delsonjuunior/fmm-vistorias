// Roteiro de campo, para imprimir: o que levar, o que perguntar, o que medir e o que conferir em cada local. É de uso interno: não vai para o cliente.
// Serve para quem vai junto e prefere papel, e para quando o celular não pode ser usado. As respostas passam para o app depois.
// Aqui ficam as regras e os textos (próprios). O PDF está em pdfroteiro.js, e a janela, em telaroteiro.js.
import { docsDe, gruposDoAmbiente, COM_MEDIDA } from './roteiro.js';
import { ambientesOrdenados, numerarNCs, pavDe, pavNome, nomeAmb, pedeForn, FORN, palavra } from './laudo.js';
import { ehInsp, ehInv, resumoDocs, resumoManut, ncsOrdenadas, situHip } from './analise.js';
import { ehLoc, ehSaida, ROTULOS_LOC, ESTADOS } from './roteiro-locacao.js';
import { naEntrada, conhecido, temAcab, ELEMENTOS, textoAcab, textoBem, chavesDe, medidores } from './locacao.js';
import { SINTOMA } from './roteiro-investigacao.js';
import { PERGUNTAS, hipotese, triagem } from './hipoteses.js';
import { ensaio, colsEnsaio, resultadoEnsaio } from './ensaios.js';
import { faltaFotografar, fotosGerais, partesDaFoto } from './fotosgerais.js';
import { temVistoria } from './parecer.js';
import { verificando, voltou, resultados } from './revisao.js';
import { noLocal } from './pendencias.js';
import { cheio } from './clientes.js';
import { visitasDe } from './guiacliente.js';

const ehVia = v => v.tipoLaudo === 'cautelar' && v.cautelar?.objeto === 'viario', chaveTipo = v => (ehVia(v) ? 'via' : ehLoc(v) ? (v.loc.fase === 'ent' ? 'locacao' : 'saida') : v.tipoLaudo);
export const temRoteiro = v => v.tipoLaudo !== 'croqui' && (v.tipoLaudo !== 'parecer' || temVistoria(v));

// ---------- como marcar ----------
// [resposta do app, letra da coluna, o que quer dizer], na mesma ordem dos botões da tela
const S = (C, NC, IN, NA) => [['C', ...C], ['NC', ...NC], ['IN', ...IN], ['NA', ...NA]], IN = ['IN', 'inexistente'], NV = ['NV', 'não verificado'], NE = ['NE', 'não existe'];
const LETRAS = { cautelar: S(['SA', 'sem anomalia'], ['CA', 'com anomalia'], IN, NV), inspecao: S(['SA', 'sem anomalia'], ['CA', 'com anomalia'], IN, ['NI', 'não inspecionado']), patologia: S(['SM', 'sem manifestação'], ['CM', 'com manifestação'], ['NS', 'não se aplica'], NV),
  compra: S(['SP', 'sem problema aparente'], ['CO', 'com ocorrência'], NE, NV), locacao: S(['EO', 'em ordem'], ['CD', 'com defeito'], NE, NV), saida: S(['IG', 'igual à entrada'], ['MU', 'mudou'], NE, NV) };
export const letras = v => LETRAS[ehSaida(v) ? 'saida' : v.tipoLaudo] || S(['C', 'conforme'], ['NC', 'não conforme'], IN, ['NA', 'não avaliado']);
export const legenda = v => letras(v).map(([, l, t]) => `${l}\u00A0${t.replace(/ /g, '\u00A0')}`).join('  ·  ');

// ---------- o que levar ----------
const PROTECAO = 'Calçado fechado e proteção para cobertura, reservatório e casa de máquinas', RALOS = 'Balde ou jarra, para testar os ralos', MARCAR = 'Fita crepe ou giz, para marcar os pontos', LUZ = 'Lanterna';
const LEVAR = { recebimento: [LUZ, MARCAR, RALOS], obra: [LUZ, MARCAR, RALOS, 'Projeto e contrato, para comparar'], areas: [LUZ, MARCAR, PROTECAO], compra: [LUZ, RALOS], locacao: [LUZ, RALOS], saida: [LUZ, RALOS, 'Laudo da entrada'], inspecao: [LUZ, PROTECAO, 'Chaves ou autorização das áreas técnicas'],
  cautelar: [LUZ, 'Etiquetas que não marcam a parede, para numerar as fissuras'], via: ['Colete refletivo', 'Cones ou fita para sinalizar', 'Trena longa ou roda de medição'], patologia: [LUZ, MARCAR], parecer: [LUZ] };
const DO_ENSAIO = { selo: 'Selos para as fissuras e caneta permanente', lamina: 'Tampão para o ralo e fita para marcar o nível da água', corante: 'Corante de cores diferentes', asper: 'Mangueira com esguicho', plast: 'Plástico transparente e fita', balde: 'Balde e régua', altura: 'Balde, régua e fita para marcar o ponto da medição', mano: 'Manômetro',
  lados: 'Nível a laser com tripé e régua', nivel: 'Nível a laser ou mangueira de nível', prumo: 'Prumo ou nível a laser', caim: 'Régua e água para o caimento', perc: 'Giz para o contorno do som cavo', reserv: 'Régua e fita para marcar o nível', hidrom: 'Relógio, para anotar as horas das leituras' };
export function levar(v, E) {
  const eq = E.equipamentos.filter(e => e.id !== 'cel' && (v.equipamentos || []).includes(e.id)).map(e => e.nome), ens = previstos(v).map(x => DO_ENSAIO[x.tp]).filter(Boolean);
  return { eq, mais: [...new Set(['Celular carregado, com espaço livre, e carregador', 'Prancheta, caneta e este roteiro', ...(LEVAR[chaveTipo(v)] || [LUZ]), ...ens])] };
}
// documentos que ainda não chegaram. Na inspeção, também os vencidos
export function docsPedir(v) {
  if (ehInsp(v)) return resumoDocs(v).todos.filter(x => !x.r.s || x.r.s === 'n' || x.s.t === 'Vencido').map(x => `${x.d.t}${x.s.t === 'Vencido' ? ' (o que temos venceu)' : ''}`);
  return docsDe(v).filter(d => !v.documentos?.[d.k]).map(d => d.t);
}

// ---------- o que perguntar ----------
const DESDE = 'Que reformas ou reparos foram feitos, e quando?';
const PERG = {
  recebimento: ['A construtora já fez algum reparo neste imóvel? Onde?', 'Há prazo para entregar a lista de pendências?', 'O que foi combinado diferente do memorial ou da planta?'],
  obra: ['O que mudou em relação ao projeto, e quem autorizou?', 'O que ainda falta terminar?', 'Há garantia ou manual do que foi instalado?'],
  areas: ['O que já foi reclamado à construtora, e quando?', 'Que equipamentos ainda não funcionam ou não foram entregues?', 'Quem faz a manutenção hoje?'],
  compra: ['Quem mora no imóvel, ou há quanto tempo está vazio?', DESDE, 'Já houve infiltração, falta de água ou disjuntor que desarma?', 'O que fica no imóvel?', 'Há obra ou rateio aprovado no condomínio?'],
  locacao: ['Quantas chaves, controles e cartões serão entregues?', 'O que fica no imóvel?', 'Há algum defeito já conhecido?'],
  saida: ['O que foi mudado durante a locação? Houve autorização por escrito?', 'Que problemas foram comunicados, e quando?', 'O que foi reparado antes da entrega?'],
  inspecao: ['Quais são as reclamações mais comuns dos moradores?', DESDE, 'Que equipamentos estão parados ou com defeito?', 'Que obra está prevista ou aprovada?'],
  cautelar: ['Já havia fissura, infiltração ou porta emperrando antes da obra?', DESDE, 'Qual é a idade aproximada da construção?', 'Há algum cômodo que não pode ser visto hoje?'],
  via: ['Houve obra recente de água, esgoto, gás ou asfalto neste trecho?', 'Os caminhões da obra já passam por aqui?'],
  parecer: ['Desde quando o problema existe?', DESDE],
};
export const perguntas = v => PERG[chaveTipo(v)] || [];
// investigação: o que ainda não foi contado sobre o sintoma e a triagem, com o que já foi marcado. O que a triagem já pergunta não se repete
const NA_TRIAGEM = ['loc', 'qual', 'circ', 'fat'];
export const sintomaFalta = v => (ehInv(v) ? SINTOMA.filter(([k]) => !cheio(v.invest.sint?.[k]) && !(NA_TRIAGEM.includes(k) && triagemImpressa(v).length)).map(([, t]) => `${t}?`) : []);
export const triagemImpressa = v => (ehInv(v) ? (v.invest.temas || []).filter(k => PERGUNTAS[k]).flatMap(k => PERGUNTAS[k].map(([p, t, ops]) => ({ t, ops: Object.entries(ops).map(([o, x]) => ({ t: x, on: (v.invest.tri?.[k]?.[p] || []).includes(o) })) }))) : []);
// inspeção: o que se pergunta sobre a manutenção e ainda não tem resposta
export const manutFalta = v => (ehInsp(v) ? resumoManut(v).sem.map(x => x.m.t) : []);
// parecer: os quesitos sem resposta
export const quesitos = v => (v.tipoLaudo === 'parecer' ? (v.parecer?.ques || []).filter(q => cheio(q.p) && !cheio(q.r)).map(q => q.p.trim()) : []);
export const relato = v => [cheio(v.relato) && ['O que o cliente contou', v.relato], ehInv(v) && cheio(v.invest.motivo) && v.invest.motivo.trim() !== String(v.relato || '').trim() && ['O que foi pedido', v.invest.motivo], ehInv(v) && cheio(v.invest.sist) && ['O que se sabe da construção', v.invest.sist]].filter(Boolean).map(([t, x]) => [t, String(x).trim()]);

// ---------- causas a confirmar e ensaios ----------
// as causas em aberto e as prováveis; sem nenhuma escolhida, as que mais combinam com a triagem
export function causas(v) {
  if (!ehInv(v)) return []; const J = v.invest, l = [...situHip(v, 'prov'), ...situHip(v, 'aberta')].map(h => ({ t: h.t, h: hipotese(h.k), prov: h.st === 'prov' }));
  const x = l.length || (J.hip || []).length ? l : (J.temas || []).flatMap(k => triagem(k, J.tri?.[k] || {}).slice(0, 3)).map(c => ({ t: c.h.t, h: c.h, sug: true }));
  return x.map(({ t, h, prov, sug }) => ({ t, prov, sug, fa: h?.fa || [], co: h?.co || [], en: (h?.en || []).map(k => ensaio(k)?.t).filter(Boolean) }));
}
// o que demora entra primeiro: é o que se perde quando fica para o fim da visita
const DEMORA = { hidrom: 'Precisa de pelo menos 1 hora com tudo fechado. Anote a primeira leitura na chegada.', lamina: 'A água fica parada por horas ou dias. Encha logo na chegada.', plast: 'O plástico fica de 24 a 48 horas. Cole na primeira visita.', balde: 'Leva de 24 a 48 horas. Marque os níveis na chegada.', altura: 'Precisa de leituras em horas diferentes. Meça na chegada e na saída.',
  reserv: 'Leva pelo menos 12 horas com tudo fechado. Marque o nível na chegada.', higro: 'Meça na chegada, antes de abrir portas e janelas.', termo: 'Escolha a hora: a imagem depende da diferença de temperatura.', selo: 'A leitura se repete nas próximas visitas, sempre no mesmo ponto.' }, ORDEM = Object.keys(DEMORA);
// os ensaios do laudo que a equipe faz e que ainda não têm resultado, mais os que pedem leituras repetidas
const REPETE = ['selo', 'altura', 'nivel', 'prumo', 'balde'];
export const previstos = v => (v.invest?.ens || []).filter(e => !cheio(e.res) && ensaio(e.tp)?.on !== 'e' && (REPETE.includes(e.tp) || !cheio(resultadoEnsaio(e))));
export function ensaiosImpressos(v) {
  const p = x => { const i = ORDEM.indexOf(x.tp); return i < 0 ? 99 : i; };
  return previstos(v).map((e, i) => ({ e, i })).sort((a, b) => p(a.e) - p(b.e) || a.i - b.i).map(({ e }) => {
    const E = ensaio(e.tp), a = v.ambientes.find(x => x.id === e.ambId), cols = colsEnsaio(e).filter(c => !['r', 'calc'].includes(c[0])), ja = (e.pts || []).filter(r => cols.some(([k]) => cheio(r[k])));
    return { t: cheio(e.nome) ? e.nome.trim() : E?.t || 'Ensaio', onde: a ? nomeAmb(v, a) : '', passos: E?.c || [], demora: DEMORA[e.tp] || '', grade: e.tp === 'lados' ? e.grade || {} : null, cols: cols.map(c => [c[0], c[1], c[2] || '']), ja };
  });
}

// ---------- fichas a conferir: nova vistoria e saída da locação ----------
export function fichasConferir(v) {
  if (!verificando(v)) return []; const ops = Object.values(resultados(v)).map(r => r[0]);
  return ncsOrdenadas(v).filter(x => !x.n.novaRev && !x.n.rev?.s).map(({ n, num }) => { const a = v.ambientes.find(y => y.id === n.ambId); return { num, t: cheio(n.titulo) ? n.titulo.trim() : 'Ficha sem título', onde: a ? nomeAmb(v, a) : '', d: String(n.descricao || '').trim().replace(/\s+/g, ' '), med: [n.medida, n.medida && n.unidade].filter(cheio).join(' '), ops }; });
}

// ---------- os locais ----------
const curto = s => String(s || '').replace(/\s*\([^)]*\)\s*$/, '');
// so: 'tudo' ou 'falta' (o que ainda não tem resposta). ids: os locais escolhidos; sem nada, todos
export function locais(v, { so = 'tudo', ids = null } = {}) {
  const nums = numerarNCs(v), S0 = ehSaida(v), conf = v.opcionais?.areas && v.tipoLaudo !== 'cautelar';
  return ambientesOrdenados(v).filter(a => !ids || ids.includes(a.id)).map(a => {
    const todos = gruposDoAmbiente(a, v).map(g => ({ nome: g.nome, itens: g.itens.map(i => { const r = a.itens?.[i.id] || {}, e = S0 ? naEntrada(a, i.id) : '';
      return { o: i.o, seg: i.d === 'seg', c: i.c || '', ref: i.ref || '', med: i.medida || '', ml: curto(i.mlabel), mais: i.extra || '', qtd: !!i.qtd, s: r.s || '', mot: r.s === 'NA' ? r.motivo || '' : '', fichas: v.ncs.filter(n => n.ambId === a.id && n.itemId === i.id).map(n => nums[n.id]), ent: e && e !== 'C' ? ROTULOS_LOC[e].toLowerCase() : '', novo: S0 && !conhecido(a, i.id) }; }) }));
    const itens = todos.flatMap(g => g.itens), semResp = itens.filter(i => !i.s).length, geral = !['G', 'P'].includes(a.tipo), partes = geral ? partesDaFoto(v, a) : [], semFoto = geral && (partes.length ? faltaFotografar(v, a).length > 0 : !fotosGerais(a).length);
    return { id: a.id, tipo: a.tipo, sigla: a.sigla, nome: a.nome, novo: itens.length > 0 && itens.every(i => i.novo), pav: pavDe(v, a) ? pavNome(pavDe(v, a)) : '', total: itens.length, semResp, semFoto, geral, partes: (so === 'falta' ? faltaFotografar(v, a) : partes).map(p => p.t),
      med: conf && COM_MEDIDA.includes(a.tipo) && (so === 'tudo' || !cheio(a.med?.l)) ? { l: a.med?.l || '', c: a.med?.c || '', pd: a.med?.pd || '' } : null,
      acab: ehLoc(v) && temAcab(a) ? ELEMENTOS.map(([k, t]) => ({ t, x: a.acab?.[k] || {}, ent: S0 ? textoAcab(a.ent?.acab?.[k]) : '' })).filter(x => so === 'tudo' || !cheio(x.x.e)) : [], bens: ehLoc(v) && temAcab(a) ? (a.bens || []).filter(b => cheio(b.t)).map(b => ({ t: b.t.trim(), r: b.r || '', ent: b.ent ? textoBem(b.ent) : '', x: textoBem(b) })) : [],
      grupos: todos.map(g => ({ ...g, itens: g.itens.filter(i => so === 'tudo' || !i.s) })).filter(g => g.itens.length) };
  }).filter(l => (so === 'tudo' ? l.total || l.geral : l.grupos.length || l.semFoto || l.acab.length || l.med));
}
export const comecou = v => v.ambientes.some(a => Object.values(a.itens || {}).some(r => r?.s));
export const mobiliado = v => ehLoc(v) && v.loc.mob !== 'nao';
export const estados = () => Object.entries(ESTADOS).map(([k, e]) => [k, e[0].toLowerCase()]);
export const estadosBem = () => [['igual', 'igual'], ['desg', 'desgaste'], ['dano', 'dano'], ['falta', 'falta']];

// ---------- o que mais só dá para fazer lá ----------
// o que a tela "Antes de sair do local" cobra e não está nas listas de cada local
export const tambem = v => noLocal(v).filter(p => p.sec !== 'itens' && !(p.sec === 'fichas' && verificando(v))).map(p => ({ t: p.t, det: p.det }));
export function entrega(v) {
  if (!ehLoc(v)) return null; const S0 = v.loc.fase === 'sai';
  return { sai: S0, chaves: chavesDe(v).map(c => ({ t: c.t.trim(), q: c.q, dev: c.dev })), med: medidores(v).map(m => ({ t: m.t, un: m.un, n: m.m.n || '', ent: m.m.ent || '', sai: m.m.sai || '' })) };
}
export function fim(v, E) {
  const eq = E.equipamentos.filter(e => e.id !== 'cel' && (v.equipamentos || []).includes(e.id)).map(e => e.nome);
  return [ehVia(v) ? 'Recolher a sinalização que foi usada.' : 'Fechar as torneiras e os registros que foram abertos. Desligar as luzes e os disjuntores que foram ligados.', ...(ehVia(v) ? [] : ['Fechar portas e janelas e devolver as chaves.']),
    ...(eq.length ? [`Guardar os equipamentos: ${eq.map((e, i) => (i ? e.replace(/^./, c => c.toLowerCase()) : e)).join(', ')}.`] : []), 'Conferir se cada local tem foto e se nenhuma linha ficou sem marcar.', 'Anotar o nome de quem acompanhou e a relação com o imóvel.', `Passar as respostas para o app no mesmo dia${v.tipoLaudo === 'parecer' ? '' : `, na ordem deste roteiro`}.`];
}

// ---------- quem, onde e quando ----------
// D: { c: cliente, s: serviço, atividades }. Sem o cadastro, valem os dados do laudo
export function quadro(v, D = {}) {
  const im = v.imovel || {}, K = v.cliente || {}, rev = voltou(v), vi = rev ? v.revistoria : v.vistoria, abre = (D.c?.contatos || []).filter(k => k.faz?.includes('visita') && (cheio(k.nome) || cheio(k.telefone))), O = v.tipoLaudo === 'cautelar' && !ehVia(v) ? v.cautelar : null;
  const hoje = new Date(), h = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-${String(hoje.getDate()).padStart(2, '0')}`, ms = D.s && !rev ? visitasDe({ atividades: D.atividades || [] }, D.s).filter(x => x.d >= h) : [];
  return { cliente: [K.nome, K.telefone].filter(cheio).join(' · '), abre: O && cheio(O.ocupante) ? [[O.ocupante, O.ocupanteCond, O.ocupanteTel].filter(cheio).join(' · ')] : abre.map(k => [k.nome, k.papel, k.telefone].filter(cheio).join(' · ')),
    onde: [[im.empreendimento, im.unidade].filter(cheio).join(', '), im.endereco, im.cidade].filter(cheio).join(' · '), quando: ms.length ? ms : vi?.data && vi.data >= h ? [{ d: vi.data, h: '' }] : [], quem: [v.responsavel?.nome, v.vistoria?.equipe].filter(cheio).join('; '), forn: pedeForn(v) && !rev ? FORN.map(([k, t]) => ({ t, on: v.vistoria[k] })) : [], doc: palavra(v), rev };
}
