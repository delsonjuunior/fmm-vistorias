// Prazos do processo e da Prefeitura, na tela: as linhas na ficha do serviço, a janela de anotar e os botões de cada prazo (os mesmos na ficha, na agenda e no Meu dia).
// As regras e a contagem ficam em intimacao.js.
import * as db from './db.js';
import * as G from './gestao.js';
import * as I from './intimacao.js';
import * as R from './clientes.js';
import * as cfg from './config.js';
import { copiar } from './receber.js';
import { esc, campo, chips, numero, escolha, ligarCampos, janela } from './campos.js';
import { quando, paraCalendario } from './telagestao.js';
import { noServico } from './telaservico.js';
import { ico } from './icones.js';

const { cheio } = R, dm = d => G.dataBR(d).slice(0, 5), DIAS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'], diaSem = d => DIAS[new Date(`${d}T12:00`).getDay()];
const DOC = { que: 'os quesitos', ass: 'o parecer', per: 'o laudo' };
// quem recebe antes do vencimento
const rotAntes = (x, s) => (x.tipo === 'pre' ? 'Termine até' : s?.tipo === 'pericia' ? 'Protocole até' : 'Envie ao advogado até');

// ---------- gravar ----------
// lê de novo antes de gravar: a tela aberta pode estar com uma cópia antiga do serviço
async function mudar(s, f) { await db.gravarAdiados(); const y = await db.ler('servicos', s.id); if (!y) return; f(y); await db.gravar('servicos', y); for (const k of ['prazos', 'dil']) if (y[k]) s[k] = y[k]; else delete s[k]; }

// ---------- o que cada prazo permite fazer ----------
// { t texto, f função, h link, p principal }. re(): refaz a tela de quem chamou
export function acoesPrazo(C, D, id, re) {
  const x = I.achar(D, id); if (!x) return []; const s = D.servicos.find(y => y.id === x.sid), h = G.hojeISO();
  const por = async em => { await mudar(s, y => I.marcar(y, x, em)); await re(); }, feito = t => ({ t, f: async () => { await por(h); C.toast(`Feito: ${I.minusc(x.t)}.`, 7000, { t: 'Desfazer', f: () => por('') }); } });
  const cal = { t: 'Levar para o calendário', f: () => paraCalendario(C, D, I.eventosPrazo(D, h).filter(e => e.id.slice(2) === x.id)) };
  if (x.vid) return [{ t: 'Abrir o laudo', h: `#/v/${x.vid}`, p: true }, ...(s && ['fechado', 'execucao'].includes(s.etapa) ? [{ t: 'Registrar a entrega', f: () => noServico(C, s.id, 'entrega', re) }] : []), { t: 'Ver a notificação', h: x.h }, ...(x.ok ? [] : [cal])];
  if (x.ok) return [{ t: 'Ainda não foi feito', f: () => por('') }, ...(x.p ? [{ t: 'Mudar', f: () => janelaPrazo(C, D, s, x.p, re) }] : [])];
  if (x.tipo === 'dil') return [{ ...feito('Já avisei'), p: true }, { t: 'Copiar o texto do aviso', f: () => copiar(C, textoDiligencia(D, s), 'Texto copiado.') }, cal];
  const d = I.MODELOS[x.p.k]?.doc, v = d && D.vistorias.filter(y => y.servicoId === s.id && y.parecer?.doc === d).sort((a, b) => (b.criadoEm || '').localeCompare(a.criadoEm || ''))[0], pronto = !DOC[d] || (v?.emitidoEm && !v.mudou);
  const doc = !DOC[d] ? [] : v ? [{ t: `Abrir ${DOC[d]}`, h: `#/v/${v.id}`, p: !pronto }] : [{ t: `Começar ${DOC[d]}`, p: true, f: () => noServico(C, s.id, 'documento', re, d) }], ok = { ...feito('Feito'), p: pronto };
  return [...(pronto ? [ok, ...doc] : [...doc, ok]), { t: 'Mudar', f: () => janelaPrazo(C, D, s, x.p, re) }, cal];
}
// comunicação aos assistentes técnicos: quem é o perito, quando e onde. A prova do envio vai para o processo
function textoDiligencia(D, s) {
  const E = cfg.ler(), c = D.clientes.find(x => x.id === s.clienteId), e = c?.edifs.find(x => x.id === s.edId), rt = E.engenheiros.find(x => x.id === s.resp) || E.engenheiros.find(x => x.id === E.rtId) || E.engenheiros[0], onde = e && [e.endereco, e.cidade].filter(cheio).join(', ');
  return `Comunico que a vistoria da perícia será em ${G.dataBR(s.vistoria)} (${diaSem(s.vistoria)})${s.hora ? `, às ${s.hora}` : ''}${onde ? `, em ${onde}` : ''}.\n\nOs assistentes técnicos indicados pelas partes podem acompanhar os trabalhos (Código de Processo Civil, art. 466, § 2º).${rt ? `\n\n${rt.nome}${cheio(rt.crea) ? `\n${rt.crea}` : ''}` : ''}`;
}

// ---------- ficha do serviço ----------
const linha = (x, s) => { const h = G.hojeISO(), at = !x.ok && x.f < h, t = x.ok ? `${x.vid ? 'entregue' : 'feito'} em ${G.dataBR(x.ok)}` : x.tipo === 'dil' ? `até ${G.dataBR(x.v)}, cinco dias úteis antes da vistoria` : `vence em ${G.dataBR(x.v)}${x.f < x.v ? `. ${rotAntes(x, s)} ${dm(x.f)}` : ''}`;
  return `<button type="button" class="faz ${x.ok ? 'resolv' : at ? 'at' : ''}" data-pz="${esc(x.id)}"><i>${ico(x.ok ? 'concluir' : 'prazo')}</i><span><b>${esc(x.t)}</b><small>${esc(t)}</small></span><em class="pz-q">${x.ok ? '›' : `${I.apertado(x, h) ? 'vence ' : ''}${quando(G.entre(h, at ? x.v : x.f))}`}</em></button>`; };
const CONVITE = { assist: 'Houve intimação no processo? Anote a data, e o app conta o prazo em dias úteis, sem o recesso do fórum.', pericia: 'Houve nomeação ou intimação? Anote a data, e o app conta cada prazo em dias úteis, sem o recesso do fórum.', auto: 'O cliente recebeu notificação da Prefeitura? Anote o prazo, e o app lembra antes do vencimento.' };
export function blocoPrazos(D, s) {
  const l = I.prazos(D, s), pre = I.daPrefeitura(s.tipo), pode = I.modelosDe(s.tipo).length && s.etapa !== 'perdido' && !(pre && (l.length || D.vistorias.some(v => v.servicoId === s.id)));   // com o laudo aberto, a notificação é anotada nele
  if (!l.length) return !pode ? '' : I.FORTE.includes(s.tipo) && s.etapa !== 'fim' ? `<div class="aviso neutro acao" id="sprazos"><span>${CONVITE[s.tipo]}</span><button type="button" class="btn sec mini-btn" data-pz-novo>Anotar o prazo</button></div>` : `<button type="button" class="btn link" id="sprazos" data-pz-novo>${pre ? 'Anotar o prazo da Prefeitura' : 'Anotar um prazo do processo'}</button>`;
  return `<h2 id="sprazos">${pre ? 'Prazo da Prefeitura' : 'Prazos do processo'} <small>${l.every(x => x.ok) ? 'tudo resolvido' : ''}</small></h2><div class="fazer dep">${l.map(x => linha(x, s)).join('')}</div>${pode ? '<button type="button" class="btn link" data-pz-novo>+ Anotar outro prazo</button>' : ''}`;
}
export function ligarPrazos(C, D, s, re, cx = C.app) {
  const b = cx.querySelector('[data-pz-novo]'); if (b) b.onclick = () => janelaPrazo(C, D, s, I.prazoNovo(s), re, true);
  cx.querySelectorAll('[data-pz]').forEach(y => { y.onclick = () => janelaVer(C, D, s, y.dataset.pz, re); });
}
// tudo sobre um prazo, com os botões
export function janelaVer(C, D, s, id, re) {
  const x = I.achar(D, id); if (!x) return; const ac = acoesPrazo(C, D, id, re), m0 = x.p && x.p.k !== 'pre' && I.MODELOS[x.p.k], l = [['Vence em', `${G.dataBR(x.v)}, ${diaSem(x.v)}`], x.f < x.v && [rotAntes(x, s).replace(/^Envie ao advogado até$/, 'Ao advogado até'), `${G.dataBR(x.f)}, ${diaSem(x.f)}`], x.p?.rec && x.p.conta !== 'd' && ['Intimação', `${G.dataBR(x.p.rec)}${x.p.disp ? ', no Diário' : ''}`], x.ok && ['Feito em', G.dataBR(x.ok)]].filter(Boolean);
  const m = C.modal(`<h2>${esc(x.t)}</h2><dl class="dia-f">${l.map(([r, v]) => `<div><dt>${r}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>${x.p && I.explica(x.p) ? `<p class="mini">${I.explica(x.p)}</p>` : ''}${x.tipo === 'dil' ? '<p class="mini">O perito comunica os assistentes técnicos pelo menos cinco dias antes e junta a prova no processo (Código de Processo Civil, art. 466, § 2º). Se a data da vistoria mudar, avise de novo.</p>' : m0?.art ? `<p class="mini">Código de Processo Civil, art. ${m0.art}. Confirme a data com o advogado.</p>` : ''}
    <div class="opcoes">${ac.map((a, i) => (a.h ? `<a class="btn ${a.p ? 'prim' : 'sec'}" href="${a.h}">${esc(a.t)}</a>` : `<button type="button" class="btn ${a.p ? 'prim' : 'sec'}" data-pa="${i}">${esc(a.t)}</button>`)).join('')}</div>`, [{ t: 'Fechar', f: () => {} }]);
  m.querySelectorAll('a').forEach(a => a.addEventListener('click', () => m.remove())); m.querySelectorAll('[data-pa]').forEach(b => { b.onclick = () => { m.remove(); ac[+b.dataset.pa].f(); }; });
}

// ---------- anotar ou mudar ----------
export function janelaPrazo(C, D, s, p, re, novo = false) {
  const x = { ...p }, ms = I.modelosDe(s.tipo).includes(x.k) ? I.modelosDe(s.tipo) : [...I.modelosDe(s.tipo), x.k];
  const m = janela(C, x.k === 'pre' ? 'Prazo da Prefeitura' : novo ? 'Anotar um prazo' : 'Mudar o prazo', '', async () => {
    if (x.k === 'outro' && !cheio(x.t)) { C.toast('Escreva qual é o prazo.'); return false; }
    const v = I.vence(x); if (!v) { C.toast(x.conta === 'd' ? 'Escolha a data em que o prazo vence.' : 'Preencha a data e o número de dias.'); return false; }
    await mudar(s, y => { const l = (y.prazos ||= []), i = l.findIndex(q => q.id === x.id); if (i < 0) l.push(x); else l[i] = x; }); await re();
    const f = I.fazerAte(x); if (['fechado', 'execucao'].includes(s.etapa) && s.entrega !== f && (!s.entrega || s.entrega > f)) C.toast(`Prazo anotado. A entrega deste serviço está ${s.entrega ? 'marcada para depois' : 'sem data'}.`, 8000, { t: `Usar ${dm(f)}`, f: () => noServico(C, s.id, 'entregarAte', re, f) }); else C.toast(`Prazo anotado: vence em ${G.dataBR(v)}.`, 3500); return undefined;
  }, { t: 'Guardar', outro: novo ? null : { t: 'Excluir', f: () => C.confirmar(`Excluir o prazo "${I.nome(p)}"?`, 'Excluir', async () => { await mudar(s, y => { y.prazos = (y.prazos || []).filter(q => q.id !== p.id); }); await re(); }) } });
  const cx = m.querySelector('.form'), fim = () => {
    const v = I.vence(x), f = I.fazerAte(x), e = m.querySelector('#pzfim'); if (!e) return; const velho = v && v < G.hojeISO();
    e.className = `aviso ${!v ? 'neutro' : velho ? 'forte' : 'bom'}`; e.innerHTML = v ? `<b>${velho ? 'Venceu' : 'Vence'} em ${G.dataBR(v)}, ${diaSem(v)}.</b>${I.explica(x) ? ` ${I.explica(x)}` : ''}${f < v && !velho ? ` ${rotAntes({ tipo: x.k === 'pre' ? 'pre' : 'proc' }, s)} ${dm(f)}.` : ''}` : 'Preencha a data e o número de dias para ver quando vence.';
  };
  const des = () => {
    const pre = x.k === 'pre', M = I.MODELOS[x.k], lei = !pre && M?.art ? `${M.n ? `Na lei: ${M.n} dias, a contar ${M.de}` : `O número de dias vem ${M.de}`} (Código de Processo Civil, art. ${M.art}). Se a decisão disser outro prazo, vale a decisão.` : '';
    cx.innerHTML = `${ms.length > 1 ? escolha(x, 'k', 'Qual prazo?', ms.map(k => [k, I.MODELOS[k].t])) : ''}${lei ? `<p class="mini">${lei}</p>` : ''}${x.k === 'outro' ? campo(x, 't', 'O que precisa ser feito', 'placeholder="ex.: juntar os projetos ao processo"') : ''}${pre ? campo(x, 'num', 'Número da notificação (opcional)') : ''}
      ${chips(x, 'conta', 'Como contar', [...(pre ? [['c', 'Dias corridos'], ['u', 'Dias úteis']] : [['u', 'Dias úteis'], ['c', 'Dias corridos']]), ['d', 'Já veio com a data']], true)}
      ${x.conta === 'd' ? campo(x, 'data', 'Vence em', '', 'date') : `<div class="linha2">${campo(x, 'rec', pre ? 'Chegou em' : 'Data da intimação', '', 'date')}${numero(x, 'n', 'Prazo', 'dias', 'inputmode="numeric"')}</div>
      ${pre ? '' : chips(x, 'disp', 'Esta data é', [['', 'da publicação ou da ciência'], ['d', 'em que saiu no Diário']], true)}${pre || x.conta !== 'u' ? '' : numero(x, 'local', 'Dias sem expediente no fórum (opcional)', 'dias', 'inputmode="numeric" placeholder="ex.: Carnaval, feriado da cidade"')}`}
      ${numero(x, 'folga', 'Terminar quantos dias úteis antes', 'dias', 'inputmode="numeric"')}<div id="pzfim" class="aviso neutro" role="status"></div>
      ${pre ? '' : `<p class="mini">Confirme a data com o advogado: só ele vê a intimação no processo.${x.conta === 'u' ? ' O app conhece os feriados nacionais. Os da cidade, do estado e do tribunal você soma no campo acima; sem eles, a data sai antes da real, nunca depois.' : ''}</p>`}`;
    ligarCampos(cx, x, fim, k => { if (k === 'k') { const M2 = I.MODELOS[x.k]; Object.assign(x, { n: M2.n, conta: x.k === 'pre' ? 'c' : 'u' }); } if (['k', 'conta', 'disp'].includes(k)) des(); }); fim();
  };
  des(); return m;
}
