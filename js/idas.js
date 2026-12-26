// Idas ao local de um mesmo laudo: o dia, o tempo que fazia, quem acompanhou e o que foi feito em cada uma.
// A primeira fica em v.vistoria (data, clima, antes, acompanhantes, feito), e as outras, em v.vistoria.visitas. Na revisão, vale v.revistoria.
// Sem esses campos, o laudo sai como sempre saiu. O campo antigo de outras datas, em texto livre (outrasDatas), continua valendo.
const cheio = s => String(s ?? '').trim() !== '', br = s => (s ? s.split('-').reverse().join('/') : ''), iso = s => /^\d{4}-\d\d-\d\d$/.test(s || '') && s > '1950';
const junta = l => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} e ${l.at(-1)}`), semPonto = s => String(s || '').trim().replace(/[.;,\s]+$/, '');

// [chave, botão, na frase]
export const CLIMAS = [['sol', 'Sol', 'sol'], ['nub', 'Nublado', 'tempo nublado'], ['gar', 'Garoa', 'garoa'], ['chu', 'Chuva', 'chuva']];
export const ANTES = [['s', 'Choveu', 'chuva nos dias anteriores'], ['n', 'Não choveu', 'sem chuva nos dias anteriores']];
const acha = (l, k) => l.find(x => x[0] === k);
// para a tabela: "Sol; sem chuva nos dias anteriores"
export const tempo = x => { const s = [acha(CLIMAS, x?.clima)?.[1], acha(ANTES, x?.antes)?.[2]].filter(Boolean).join('; '); return s.charAt(0).toUpperCase() + s.slice(1); };
// para a frase, depois da data: "com sol, sem chuva nos dias anteriores"
export const tempoFrase = x => { const c = acha(CLIMAS, x?.clima)?.[2], a = acha(ANTES, x?.antes); return c ? `com ${c}${a ? (a[0] === 's' ? ` e ${a[2]}` : `, ${a[2]}`) : ''}` : a ? (a[0] === 's' ? `com ${a[2]}` : a[2]) : ''; };

export const idaVazia = data => ({ data, clima: '', antes: '', quem: '', feito: '' });
const temAlgo = x => ['data', 'clima', 'antes', 'quem', 'feito'].some(k => cheio(x[k]));
export const outras = v => (v.vistoria?.visitas || []).filter(temAlgo);
export const varias = v => outras(v).length > 0;
// todas, na ordem dos dias. A que está sem data vai para o fim
export function idas(v) {
  const vi = v.vistoria || {}, l = [{ data: vi.data || '', clima: vi.clima, antes: vi.antes, quem: vi.acompanhantes, feito: vi.feito, primeira: true }, ...outras(v)];
  return l.map((x, i) => ({ x, i })).sort((a, b) => (a.x.data || '9').localeCompare(b.x.data || '9') || a.i - b.i).map(o => o.x);
}
export const datasIdas = v => (varias(v) ? junta([...new Set(idas(v).map(x => br(x.data)).filter(Boolean))]) : br(v.vistoria?.data || ''));

// as datas escritas no campo antigo: "15/01/2027 e 18/01/2027". Sem entender uma delas, devolve null
const partesTxt = s => String(s || '').split(/\s*[;,]\s*|\s+e\s+/).map(semPonto).filter(Boolean);
export function doTexto(s) {
  const l = partesTxt(s).map(t => { const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4}|\d\d)$/.exec(t); if (!m) return ''; const a = m[3].length === 2 ? `20${m[3]}` : m[3], d = `${a}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`, x = new Date(`${d}T12:00`); return iso(d) && !Number.isNaN(+x) && x.getDate() === +m[1] ? d : ''; });
  return l.length && l.every(Boolean) ? l : null;
}
// dias em que houve ida ao local: a foto tirada em um deles não é "de outro dia"
export const diasDeIda = v => [v.vistoria?.data, v.revistoria?.data, ...outras(v).map(x => x.data), ...(doTexto(v.vistoria?.outrasDatas) || [])].filter(Boolean);

// quem acompanhou, para as condições da vistoria: a mesma pessoa em todas, ou uma frase por dia
export function fraseAcomp(v, porQuem, tambem = '') {
  const t = idas(v), l = t.filter(x => cheio(x.quem)); if (!l.length) return '';
  if (!varias(v)) return `A vistoria ${tambem}foi acompanhada ${porQuem(l[0].quem)}.`;
  if (l.length === t.length && new Set(l.map(x => semPonto(x.quem).toLowerCase())).size === 1) return `As visitas ${tambem}foram acompanhadas ${porQuem(l[0].quem)}.`;
  return l.map(x => `A visita ${x.data ? `de ${br(x.data)} ` : ''}${tambem}foi acompanhada ${porQuem(x.quem)}.`).join(' ');
}
// nomes sem repetir, para o quadro de identificação
export const quemFoi = v => (!varias(v) ? v.vistoria?.acompanhantes || '' : [...new Map(idas(v).filter(x => cheio(x.quem)).map(x => [semPonto(x.quem).toLowerCase(), semPonto(x.quem)])).values()].join('; '));

// quadro da folha de controle: só com mais de uma ida. A coluna que ninguém preencheu não sai
export function quadroIdas(v) {
  if (!varias(v)) return null;
  const mai = s => (s = semPonto(s), s.charAt(0).toUpperCase() + s.slice(1)), l = idas(v).map(x => [br(x.data) || '—', tempo(x), mai(x.quem), mai(x.feito)]), col = [0, 1, 2, 3].filter(i => !i || l.some(x => cheio(x[i])));
  return { cab: col.map(i => ['Data', 'Tempo', 'Quem acompanhou', 'O que foi feito'][i]), col, linhas: l.map(x => col.map(i => x[i] || '—')) };
}

// o que conferir: a visita sem data, sem o que foi feito ou com a data trocada
export function faltasIdas(v) {
  return (v.vistoria?.visitas || []).flatMap((x, i) => { if (!temAlgo(x)) return []; const n = `${i + 2}ª visita`, k = `dados/vistoria.visitas.${i}`;
    return [!iso(x.data) && ['r', `Data da ${n}`, `${k}.data`, ''], iso(x.data) && iso(v.vistoria.data) && x.data < v.vistoria.data && ['a', `Data da ${n}`, `${k}.data`, 'é antes da data da vistoria; se for isso mesmo, troque as duas'], !cheio(x.feito) && ['a', `O que foi feito na ${n}`, `${k}.feito`, '']].filter(Boolean); });
}
