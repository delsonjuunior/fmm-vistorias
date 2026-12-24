// Fotos gerais de cada ambiente: quantas forem precisas, com legenda. Na cautelar, o app diz o que ainda falta fotografar.
// Base: Norma de Vistoria Cautelar de Vizinhança do IBAPE/SP (2025), que pede fotos suficientes para mostrar os acabamentos. Textos próprios.
import { gruposDoAmbiente } from './roteiro.js';
import { nivelDe } from './cautelar.js';

// a.fotos: [{ id, leg, em, gps, vis, enqId… }]. Até a versão 3.5 havia uma foto só, em a.fotoGeral (com o dia e o local em a.fotoDados)
export const fotosGerais = a => a.fotos || (a.fotoGeral ? [{ id: a.fotoGeral, leg: '', ...a.fotoDados }] : []);
// a lista para mudar: passa o ambiente para o formato novo
export function listaGerais(a) { if (!a.fotos) { a.fotos = fotosGerais(a); delete a.fotoGeral; delete a.fotoDados; } return a.fotos; }
// uma foto só, sem legenda e sem marcas, é igual nos dois formatos: passar de um para o outro não conta como mudança no laudo
export function comoAntes(a) {
  const f = a.fotos?.length === 1 && a.fotos[0]; if (!f || f.leg || f.vis || f.enqId) return a;
  const { id, leg, ...dados } = f, { fotos, ...r } = a; return { ...r, fotoGeral: id, fotoDados: dados };
}

// ---------- cautelar: o que as fotos de cada ambiente devem mostrar ----------
// t: nome, que vira a legenda; re: o que na legenda mostra que já foi fotografado; g: grupo do checklist. A primeira é sempre a vista do conjunto
const P = (t, re, g = '') => ({ t, re, g });
const VISTA = P('Vista geral', /geral|inteir/);
const INTERNO = [VISTA, P('Piso', /piso/, 'cI-piso'), P('Paredes', /parede/, 'cI-par'), P('Teto', /teto|forro|laje/, 'cI-teto'), P('Portas e janelas', /porta|janela|esquadria/, 'cI-esq')];
const FACHADA = [P('Fachada inteira', /geral|inteir/), P('Revestimento e pintura', /revest|pintura|textura|pastilha/), P('Janelas e portas', /porta|janela|esquadria/)];
const EXTERNO = [VISTA, P('Muros e portão', /muro|port[aã]o|grad/, 'cX-muro'), P('Piso externo', /piso|cal[cç]ada/, 'cX-piso')];
const EXTERNO_3 = [P('Ralos e canaletas', /ralo|canaleta|grelha/, 'cX-agua'), P('Vegetação', /vegeta|[aá]rvore|planta|jardim/, 'cX-veg')];
const COBERTURA = [VISTA, P('Telhas', /telha|laje/), P('Calhas e rufos', /calha|rufo/), P('Estrutura do telhado', /estrutura|madeir/)];
const VIA = [VISTA, P('Pista', /pista|paviment|asfalt/, 'cR-pav'), P('Guias e sarjetas', /guia|sarjeta/, 'cR-guia'), P('Calçadas', /cal[cç]ada/, 'cR-calc'), P('Bocas de lobo e tampas', /boca|tampa|bueiro|grelha/, 'cR-dren')];
export const partesDaFoto = (v, a) => (v.tipoLaudo !== 'cautelar' ? [] : a.tipo === 'X' ? (/fachada/i.test(a.nome) ? FACHADA : [...EXTERNO, ...(nivelDe(v) === '3' ? EXTERNO_3 : [])]) : { I: INTERNO, T: COBERTURA, R: VIA }[a.tipo] || []);
// o que ainda não está em nenhuma legenda. Foto sem legenda vale como vista geral; o que foi marcado como inexistente não se pede
export function faltaFotografar(v, a) {
  const l = partesDaFoto(v, a); if (!l.length) return [];
  const legs = fotosGerais(a).map(f => (f.leg || '').trim().toLowerCase()), sem = new Set(gruposDoAmbiente(a, v).filter(g => g.itens.length && g.itens.every(i => a.itens?.[i.id]?.s === 'IN')).map(g => g.id));
  return l.filter((p, i) => !sem.has(p.g) && !legs.some(t => p.re.test(t) || (!i && !t)));
}
const juntar = l => (l.length > 1 && !/ e /.test(l.at(-1)) ? `${l.slice(0, -1).join(', ')} e ${l.at(-1)}` : l.join(', '));
export const nomesPartes = l => juntar(l.map(p => p.t.toLowerCase()));
// "já aparecem na foto": a legenda da primeira foto passa a dizer o que ela mostra
export function dizerNaPrimeira(v, a) {
  const f = listaGerais(a)[0], P0 = partesDaFoto(v, a)[0], l = faltaFotografar(v, a).filter(p => p !== P0); if (!f || !l.length) return;
  const leg = (f.leg || '').trim().replace(/[.;,]+$/, ''); f.leg = `${leg || P0.t}${/, com /.test(leg) ? ', ' : ', com '}${nomesPartes(l)}`;
}
// nível 2 ou 3: o que a norma pede para mostrar por dentro e ainda não aparece nas fotos
export const semFotoDe = (v, a) => (a.tipo === 'I' && Number(nivelDe(v)) > 1 && fotosGerais(a).length ? faltaFotografar(v, a).filter(p => p.g) : []);
