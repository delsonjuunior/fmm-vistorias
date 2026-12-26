// Investigação: o que foi vistoriado, que dá nome ao laudo, e os objetivos combinados com o contratante, com a resposta de cada um.
// Sem esses campos, o laudo sai como sempre saiu. Aqui ficam só as regras; os campos estão em tecnico.js e o texto, em pdfinvestigacao.js. Textos próprios.
import { tema } from './roteiro-investigacao.js';
import { minuscula } from './catalogo.js';
import { criterio } from './roteiro-inspecao.js';
import { resultadoEnsaio } from './ensaios.js';
import { situHip, tratamentos, nomeEnsaio, codEnsaio, ncsOrdenadas, temCompl, listaTxt } from './analise.js';
import { contarItens, listaClara } from './laudo.js';
import { resolvida } from './revisao.js';

const cheio = s => String(s ?? '').trim() !== '', semPonto = s => String(s || '').trim().replace(/[.;,\s]+$/, '');
const mai = s => s.charAt(0).toUpperCase() + s.slice(1), ponto = s => { s = String(s || '').trim(); return !s || /[.!?]$/.test(s) ? s : `${s}.`; };

// ---------- o objeto e o título do laudo ----------
export const OBJETOS = {
  umi: ['cobertura', 'laje de cobertura', 'fachada', 'banheiro', 'garagem'],
  fis: ['paredes', 'fachada', 'estrutura de concreto'],
  rev: ['fachada', 'revestimento cerâmico', 'piso'],
  cor: ['estrutura de concreto', 'marquise', 'sacadas'],
  agu: ['piscina', 'reservatório de água', 'instalação hidráulica'],
  mov: ['muro', 'muro de arrimo', 'talude', 'piso externo'],
  out: ['unidade', 'cobertura', 'fachada'],
};
export const objetosDe = temas => [...new Set((temas?.length ? temas : ['out']).flatMap(k => OBJETOS[k] || []))].slice(0, 9);
// "da piscina", "a piscina" e "Piscina." valem como "piscina"
export const objeto = v => semPonto(v.invest?.nomeObj).replace(/^(?:d?[ao]s?|de|n[ao]s?|em)\s+/i, '');
const LIGA = /^(?:d[aeo]s?|e|em|n[ao]s?|com|sem|para|por|ao?s?|os?)$/i;
const emTitulo = s => s.split(/\s+/).map((p, i) => (i && LIGA.test(p) ? p.toLowerCase() : mai(p))).join(' ');
// o título da capa sai em linhas curtas, sem terminar em "de"
function linhas(s, max = 17) {
  const out = [], ps = s.split(' '); let at = '';
  for (let i = 0; i < ps.length; i++) { let p = ps[i]; while (LIGA.test(ps[i]) && i + 1 < ps.length) p += ` ${ps[++i]}`; if (at && `${at} ${p}`.length > max) { out.push(at); at = p; } else at = at ? `${at} ${p}` : p; }
  return at ? [...out, at] : out;
}
export function tituloDe(v) { const o = objeto(v); return o ? { capa: `Inspeção de\n${linhas(emTitulo(o)).join('\n')}`, curto: `Inspeção de ${emTitulo(o)}` } : null; }
const FIM_SUB = 'registro dos danos, análise das causas e orientação para a recuperação';
export function subtituloAuto(v) { const t = (v.invest?.temas || []).filter(k => k !== 'out').map(k => minuscula(tema(k)?.t || '')).filter(Boolean); return objeto(v) && t.length ? `${mai(t.some(x => / e /.test(x)) ? t.join(', ') : listaTxt(t))}: ${FIM_SUB}` : mai(FIM_SUB); }
export const subtitulo = v => (cheio(v.invest?.sub) ? semPonto(v.invest.sub) : subtituloAuto(v));

// ---------- objetivos ----------
// [de onde sai a resposta automática, objetivo]. Sem a primeira parte, quem responde é a pessoa
const COMUNS = [['dano', 'Registrar os danos existentes, com fotos e medidas'], ['causa', 'Identificar a causa mais provável do problema'], ['seg', 'Dizer se há risco para quem usa o local'], ['imed', 'Indicar o que deve ser feito de imediato'], ['rec', 'Orientar a recuperação e a ordem dos serviços']];
const DO_TEMA = {
  umi: [['causa', 'Descobrir de onde vem a água'], ['ens:umid,termo', 'Delimitar a área atingida pela umidade'], ['', 'Dizer se a origem está na unidade, na área comum ou na unidade vizinha']],
  fis: [['ens:selo', 'Verificar se as fissuras estão em movimento'], ['', 'Dizer se as fissuras atingem só o acabamento ou também a estrutura']],
  rev: [['ens:perc', 'Delimitar a área de revestimento solto'], ['seg', 'Dizer se há risco de queda de peças']],
  cor: [['ens:paco,carb,pot', 'Verificar até onde a corrosão avançou'], ['', 'Dizer se é preciso avaliação estrutural']],
  agu: [['ens:altura,balde,reserv,hidrom', 'Confirmar se há perda de água além da evaporação'], ['ens:altura,press,corante', 'Localizar a região da perda: tanque, tubulação ou acessórios'], ['ens:lados,nivel', 'Verificar o nível das bordas']],
  mov: [['ens:lados,prumo,nivel', 'Medir a inclinação e os desníveis'], ['ens:selo', 'Dizer se o movimento continua']],
};
export const objetivos = v => (v.invest?.objs || []).filter(o => cheio(o.t));
const igual = (a, b) => semPonto(a).toLowerCase() === semPonto(b).toLowerCase();
export function prontos(v) {
  const ja = v.invest?.objs || [], l = [...(v.invest?.temas || []).flatMap(k => DO_TEMA[k] || []), ...COMUNS];
  return l.filter(([, t], i) => l.findIndex(x => igual(x[1], t)) === i && !ja.some(o => igual(o.t, t))).map(([k, t]) => ({ k, t }));
}

// ---------- resposta que sai dos dados do laudo ----------
const depende = v => `A confirmação depende ${temCompl(v) ? 'da investigação complementar (item 11)' : 'de investigação complementar'}.`;
const RESPOSTA = {
  dano(v) {
    const n = v.ncs.length, l = new Set(v.ncs.map(x => x.ambId)).size;
    return n ? `${n > 1 ? `Foram registradas ${n} manifestações` : 'Foi registrada uma manifestação'} ${l > 1 ? `em ${l} locais` : 'em um local'}, nas fichas do item 8.` : contarItens(v).ver ? 'Nenhum dano foi registrado nos itens verificados.' : '';
  },
  causa(v) {
    const [c, p, a] = ['conf', 'prov', 'aberta'].map(s => situHip(v, s).filter(h => cheio(h.t)).map(h => minuscula(semPonto(h.t))));
    if (c.length) return `${c.length > 1 ? 'As causas confirmadas são' : 'A causa confirmada é'}: ${listaClara(c)}.${p.length ? ` ${p.length > 1 ? 'Também são prováveis' : 'Também é provável'}: ${listaClara(p)}.` : ''}`;
    if (p.length) return `${p.length > 1 ? 'As causas prováveis são' : 'A causa provável é'}: ${listaClara(p)}. ${depende(v)}`;
    return a.length ? `Com os dados disponíveis, não foi possível definir a causa. ${depende(v)}` : '';
  },
  seg(v) {
    const l = ncsOrdenadas(v).filter(x => !resolvida(v, x.n) && criterio(x.n.tec?.pc)?.k === 'p1-seg').map(x => x.num);
    return l.length ? `Sim. ${l.length > 1 ? 'As fichas' : 'A ficha'} ${listaTxt(l)} ${l.length > 1 ? 'registram danos que podem' : 'registra dano que pode'} afetar a saúde ou a segurança das pessoas.` : '';
  },
  imed: v => (cheio(v.invest?.imed) ? ponto(v.invest.imed) : ''),
  rec(v) { const T = tratamentos(v); return T.length ? `A recuperação segue esta ordem: ${listaTxt(T.map(x => `${x.cod} (${minuscula(semPonto(x.t.t))})`))}. Os serviços estão no item 11.` : ''; },
  ens(v, ids) { const l = ids.split(','); return (v.invest?.ens || []).map((e, i) => ({ e, i, r: resultadoEnsaio(e) })).filter(x => l.includes(x.e.tp) && x.r).map(x => `${codEnsaio(x.i)}, ${minuscula(nomeEnsaio(x.e))}: ${ponto(minuscula(x.r))}`).join(' '); },
};
export const respostaAuto = (v, o) => { const [k, x] = String(o.k || '').split(':'); return RESPOSTA[k]?.(v, x) || ''; };
export const respostaDe = (v, o) => (cheio(o.r) ? ponto(o.r) : respostaAuto(v, o));
