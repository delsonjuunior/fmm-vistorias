// Quem tirou a foto. Quando não foi a equipe (contratante, autos do processo, construtora…), a legenda diz de quem ela veio e de quando é.
// f.forn: '' (nossa) | 'cli' | 'aut' | 'out'. f.fornQ: de quem, ou onde está nos autos. f.fornEm: o dia em que foi tirada, quando a câmera não gravou
import { diaFoto } from './fotodados.js';

const limpo = s => String(s ?? '').trim().replace(/[.;,\s]+$/, ''), br = d => d.split('-').reverse().join('/');
export const ORIGENS = [['', 'Nossa equipe'], ['cli', 'Contratante'], ['aut', 'Autos do processo'], ['out', 'Outra pessoa']];
export const recebida = f => !!f?.forn;
export const diaOrigem = f => (/^[12]\d{3}-\d\d-\d\d$/.test(f?.fornEm || '') ? f.fornEm : diaFoto(f));

// "a construtora" e "construtora" viram "pela construtora"; nome de pessoa fica "por Maria Souza"
const ELA = /^(construtora|incorporadora|administradora|imobiliária|seguradora|empresa|síndica|zeladora|moradora|proprietária|vizinha|vendedora|corretora|inquilina|locatária|arquiteta|engenheira|parte|equipe)(?=\s|$)/i, ELE = /^(síndico|zelador|morador|proprietário|vizinho|vendedor|corretor|inquilino|locatário|perito|arquiteto|engenheiro|pedreiro|porteiro|condomínio|cliente|encarregado|instalador)(?=\s|$)/i;
function por(q) {
  const m = /^(o|a|os|as)\s+(.+)$/i.exec(q), x = m ? `${m[1].toLowerCase()} ${m[2]}` : /^(por|pel[oa]s?)\s/i.test(q) ? '' : ELA.test(q) ? `a ${q[0].toLowerCase()}${q.slice(1)}` : ELE.test(q) ? `o ${q[0].toLowerCase()}${q.slice(1)}` : null;
  return x === null ? `por ${q}` : x ? `pel${x}` : `${q[0].toLowerCase()}${q.slice(1)}`;
}
// o que a legenda diz: "fornecida pelo contratante, tirada em 10/12/2026"
export function textoOrigem(f) {
  if (!recebida(f)) return ''; const q = limpo(f.fornQ), dia = diaOrigem(f);
  return `${f.forn === 'cli' ? 'fornecida pelo contratante' : f.forn === 'aut' ? `reproduzida dos autos${q ? `, ${q}` : ''}` : q ? `fornecida ${por(q)}` : 'fornecida por outra pessoa'}${dia ? `, tirada em ${br(dia)}` : ''}`;
}
// a linha curta do cartão da foto
export const linhaOrigem = f => { const q = limpo(f.fornQ), dia = diaOrigem(f); return [f.forn === 'cli' ? 'do contratante' : f.forn === 'aut' ? `dos autos${q ? `, ${q}` : ''}` : q ? `de: ${q}` : 'de outra pessoa', dia ? br(dia) : 'sem a data'].join(' · '); };

// guarda a origem em uma ou várias fotos; "nossa equipe" limpa os três campos
export function porOrigem(fotos, x) {
  for (const f of fotos) { delete f.forn; delete f.fornQ; delete f.fornEm; if (!x.forn) continue; f.forn = x.forn; if (x.forn !== 'cli' && limpo(x.fornQ)) f.fornQ = limpo(x.fornQ); if (x.fornEm && x.fornEm !== diaFoto(f)) f.fornEm = x.fornEm; }
}
// a origem que todas têm em comum, para abrir a janela já preenchida
export function origemComum(fotos) { const k = f => JSON.stringify([f.forn || '', limpo(f.fornQ), f.forn ? diaOrigem(f) : '']), a = fotos[0]; return a && fotos.every(f => k(f) === k(a)) ? { forn: a.forn || '', fornQ: a.fornQ || '', fornEm: a.forn ? diaOrigem(a) : fotos.length === 1 ? diaFoto(a) : '' } : { forn: '', fornQ: '', fornEm: '' }; }

// linha da folha de controle, com as fotos que saem no documento
export function resumoOrigem(fotos) {
  const l = fotos.filter(recebida), n = l.length; if (!n) return ''; const so = n === 1, aut = l.filter(f => f.forn === 'aut').length;
  return `${n} ${so ? 'foto' : 'fotos'}, ${so ? 'indicada' : 'indicadas'} na legenda. ${so ? 'Não foi tirada' : 'Não foram tiradas'} na vistoria: o local e a data ${so ? 'são' : 'delas são'} os informados ${aut === n ? 'nos autos' : aut ? 'por quem as forneceu ou nos autos' : so ? 'por quem a forneceu' : 'por quem as forneceu'}.`;
}
