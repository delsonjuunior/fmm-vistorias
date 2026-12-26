// Visita técnica contratada: a de levantamento (antes da proposta do serviço, sem ART) e a de orientação (falada no local, com ART).
// O registro do que foi visto e do que foi dito fica no serviço (s.reg) e é interno: não é laudo nem parecer e não vai para o cliente.
import * as G from './gestao.js';

const cheio = v => v !== false && !!String(v ?? '').trim(), tx = v => String(v ?? '').trim();
// s.reg: { acomp quem acompanhou, visto, med medições, sem o que não deu para ver, orient o que foi orientado, urg, risco quem foi avisado, acesso, recursos, area, un, rec serviço indicado, art, fotos [{ id, leg }] }
const TEXTOS = ['acomp', 'visto', 'med', 'sem', 'orient', 'risco', 'acesso', 'recursos', 'art'];
export const URG = [['nao', 'Sem urgência aparente'], ['logo', 'Resolver logo'], ['ja', 'Agir agora']];
export const nomeUrg = k => URG.find(u => u[0] === k)?.[1] || '';
export const temRegistro = s => !!s.reg && (TEXTOS.some(k => cheio(s.reg[k])) || !!s.reg.urg || !!s.reg.rec || !!s.reg.fotos?.length);
// antes, a visita era registrada só com a data e uma anotação, que ficava no histórico
const notaAntiga = s => [...(s.hist || [])].reverse().find(x => x.e === 'entregue' && cheio(x.obs))?.obs || '';
export const visto = s => tx(s.reg?.visto) || tx(notaAntiga(s));

// orientações que se repetem: um toque põe a frase no texto, e a pessoa ajusta ao caso
export const FRASES = [
  ['Achar a causa antes', 'Não pintar nem revestir antes de descobrir a causa: o acabamento novo esconde o problema, e ele volta.'],
  ['Contratar a investigação', 'Contratar a investigação da causa antes de pedir orçamento de reparo.'],
  ['Isolar a área', 'Isolar a área abaixo, com barreira e aviso, até a retirada do que está solto.'],
  ['Desligar o circuito', 'Desligar o disjuntor do circuito e chamar um eletricista habilitado antes de usar de novo.'],
  ['Fechar o registro', 'Fechar o registro do trecho e chamar uma empresa para localizar o vazamento.'],
  ['Acompanhar a fissura', 'Marcar as pontas da fissura com a data, medir a abertura e fotografar uma vez por mês.'],
  ['Avisar por escrito', 'Avisar por escrito o condomínio, o vizinho ou a construtora, com fotos e data.'],
  ['Guardar os registros', 'Guardar fotos, notas fiscais, mensagens e documentos antigos sobre o problema.'],
];

// ---------- o próximo passo ----------
export const NADA = 'nada';
export const opcoesRec = () => [['', 'Ainda não definido'], ...G.SERVICOS.filter(t => !t.vis).map(t => [t.id, t.t]), [NADA, 'Nenhum serviço a propor']];
export const indicado = s => (G.SERVICOS.some(t => !t.vis && t.id === s.reg?.rec) ? s.reg.rec : '');
// o serviço que nasceu desta visita. O que não fechou só vale quando não há outro
export function servicoDaVisita(D, s) { const l = D.servicos.filter(x => x.deVisita === s.id); return l.find(x => x.etapa !== 'perdido') || l[0] || null; }
// o que a visita deixa escrito para o serviço seguinte
export function relato(s) {
  const r = s.reg || {}, em = s.entregueEm || s.vistoria, l = [['', visto(s)], ['Medições', r.med], ['Não deu para ver', r.sem], ['Orientação dada', r.orient], ['Acessos', r.acesso], ['Equipe e equipamentos', r.recursos], ['Urgência aparente', r.urg && r.urg !== 'nao' ? nomeUrg(r.urg).toLowerCase() : '']].filter(x => cheio(x[1]));
  return l.length ? [`Visita técnica${em ? ` de ${G.dataBR(em)}` : ''}:`, ...l.map(([k, v]) => (k ? `${k}: ${tx(v)}` : tx(v)))].join('\n') : '';
}

// ---------- o que falta ----------
// depois da visita. Na de orientação, o registro é a única prova do que foi dito
export function faltasVisita(s) {
  const r = s.reg || {}, out = [];
  if (s.tipo === 'orient') { if (!cheio(r.orient)) out.push('Falta escrever o que foi orientado'); if (!cheio(r.art)) out.push('Visita sem o número da ART'); }
  if (r.urg === 'ja' && !cheio(r.risco)) out.push('Falta anotar quem foi avisado do risco');
  return out;
}
// em uma linha, para o cartão da ficha
export function resumoReg(s) {
  const r = s.reg || {}, v = visto(s).replace(/\s+/g, ' '), n = r.fotos?.length || 0;
  return [v.length > 110 ? `${v.slice(0, 108).trim()}…` : v, r.urg && r.urg !== 'nao' && nomeUrg(r.urg).toLowerCase(), n && `${n} ${n > 1 ? 'fotos' : 'foto'}`].filter(Boolean).join(' · ');
}
