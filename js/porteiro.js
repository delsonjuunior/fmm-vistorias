// O porteiro: diz se este aparelho pode abrir o app agora, e para quem. Aparelho que não conhece nenhuma conta fica livre, como sempre foi.
// Quem confere a senha e o prazo é o servidor. Aqui fica a última resposta dele, para o app abrir também sem internet, por até 30 dias.
import * as N from './nuvem.js';
import * as db from './db.js';
import { acesso, guardarAcesso, relerAcesso, lerAcesso } from './acesso.js';
import { ESPACO, doEspaco, espacos, espacoDe, donoDe, novoEspaco, anotarEspaco, soltarEspaco, apagarEspaco, irPara, gravarEm, limparEm, oQueTem } from './espaco.js';
import { VERSAO_SQL } from './sqlonline.js';

const DIA = 864e5, LONGE = 30, AVISA = 7;
// a hora do servidor, pela diferença anotada na última conversa. Relógio atrasado de propósito não estica o prazo
const agoraDe = a => Math.max(Date.now() + (a.dif || 0), a.visto || 0), hojeDe = a => new Date(agoraDe(a)).toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' });
// a versão 4.5 guardava o endereço da conta antes de alguém entrar, e a entrada dela era pelo Google. Num aparelho assim, o app continua aberto, com o que já havia nele, e o endereço e a chave passam para a preparação da conta
export async function daAntiga() {
  const c = N.conta(), solta = !!c && !c.v && !N.daCasa(); if (!solta && (!acesso() || acesso().id)) return false;
  await limparEm('', x => ['situ', 'sessao', 'ida', 'gtok'].includes(x) || x.startsWith('b:')); guardarAcesso(null); N.relerEntrada(); if (!solta) return true;
  let p = null; try { p = JSON.parse(localStorage.getItem('fmm-preparo')); } catch { /* ilegível: fica só o endereço */ } localStorage.setItem('fmm-preparo', JSON.stringify({ ...p, url: p?.url || c.url, chave: p?.chave || c.chave })); N.guardarConta(null); return true;
}
// livre: sem conta · aberto · entrar: pede a senha · venceu, suspensa, retirado: não entra · longe: muito tempo sem internet
export async function estado() {
  if (!N.conta()) return { k: 'livre' }; const e = await N.entrada(), a = acesso(); if (!e || !a) return { k: 'entrar' };
  if (e.venceu || a.motivo === 'entrar') return { k: 'entrar', a, m: 'A sua entrada neste aparelho terminou. Entre de novo para continuar: nada se perdeu.' };
  return { k: a.motivo || (a.ate && a.ate < hojeDe(a) ? 'venceu' : agoraDe(a) - (a.visto || 0) > LONGE * DIA ? 'longe' : 'aberto'), a };
}
export const passa = est => est.k === 'livre' || est.k === 'aberto';
// a resposta do servidor, guardada. Só grava quando mudou ou quando já faz dez minutos
export function anotar(r) { const a = acesso(), n = lerAcesso(r, a), so = ({ visto, dif, ...x }) => JSON.stringify(x); if (a && so(a) === so(n) && n.visto - (a.visto || 0) < 6e5) return false; guardarAcesso(n); return !a || so(a) !== so(n); }
// pergunta de novo se a pessoa pode entrar
export async function conferir() { const r = await N.pedir('fmm_eu', {}); if (r.eu) anotar(r); else if (acesso()) guardarAcesso({ ...acesso(), motivo: 'entrar' }); return estado(); }
// o acesso terminou no meio do uso: a próxima tela já é a do aviso
export const barrar = motivo => { if (acesso()) guardarAcesso({ ...acesso(), motivo }); };

// ---------- entrar: acha o espaço da pessoa, guarda a entrada nele e abre o app de novo ----------
const HA = ['vistorias', 'clientes', 'servicos', 'lancamentos', 'atividades', 'demandas', 'visitas', 'empresa'];
// espaços que podem ser de quem está entrando: o de antes das contas e os de uma conta que não é mais a deste aparelho
const soltos = c => [...(donoDe('') ? [] : [{ id: '' }]), ...espacos().filter(e => e.uid && e.url !== c.url)];
// perguntar(o que há, de quem era, quem entrou): a pessoa diz se os dados que já estavam no aparelho são dela. c: a conta, que o aparelho só passa a conhecer aqui, quando a entrada deu certo
export async function entrou(s, perguntar, { c = N.conta(), tela = '#/' } = {}) {
  const r = await N.pedirCom(s, 'fmm_eu', {}, c); if (!r.eu || r.motivo === 'retirado') throw N.falha(r.motivo || (r.versao && r.versao < VERSAO_SQL ? 'versao' : 'entrar'));   // com o texto do banco antigo, entra: é de dentro que a gestão geral copia o novo
  const a = lerAcesso(r); let id = espacoDe(a.id)?.id ?? null;
  if (id === null) for (const e of soltos(c)) { const t = await oQueTem(e.id); if (HA.some(k => t[k]) ? await perguntar(t, e, a) : e.id === '') { id = e.id; if (e.uid) await limparEm(id, x => x === 'situ' || x === 'gtok' || x.startsWith('b:')); break; } }   // de outra conta: o que já tinha ido para lá precisa ir de novo
  id ??= novoEspaco(); if (!N.daCasa()) N.guardarConta({ url: c.url, chave: c.chave, nome: a.empresa?.nome || c.nome || '' }); await gravarEm(id, s); localStorage.setItem(doEspaco('fmm-acesso', id), JSON.stringify(a)); anotarEspaco(id, { uid: a.id, url: c.url, nome: a.nome, empresa: a.empresa?.nome || '', em: new Date().toISOString() }); localStorage.removeItem('fmm-preparo'); irPara(id); reabrir(tela);   // o CPF e os códigos digitados na preparação saem daqui
}
export function reabrir(tela = '#/') { db.avisarJanelas({ t: 'porta' }); history.replaceState(null, '', N.casa() + tela); location.reload(); }

// ---------- sair ----------
// os dados ficam guardados no espaço da pessoa e voltam quando ela entrar de novo
export async function sair(tela) { await N.sair(); guardarAcesso(null); reabrir(tela); }
export async function sairApagando() { await N.sair(); await apagarEspaco(ESPACO); reabrir(); }
// voltar a usar sem conta, com os dados que estão aqui. É da gestão, e só onde o endereço da conta não vem no app
export const podeSoltar = a => !N.daCasa() && !!a?.gestao;
export async function soltar() { await N.sair(); await limparEm(ESPACO, x => x === 'situ' || x === 'gtok' || x.startsWith('b:')); guardarAcesso(null); soltarEspaco(ESPACO); N.guardarConta(null); reabrir(); }
// aparelho que recebeu o endereço da conta e em que ninguém entrou: dá para desistir
export const podeDesistir = () => !N.daCasa() && !!N.conta() && !espacos().some(e => e.uid && e.url === N.conta().url);
export function desistir() { N.guardarConta(null); reabrir(); }
// com o app fechado, dá para fazer a cópia: do que já estava aqui antes de alguém entrar, e do que é da gestão de uma empresa com o acesso vencido
export const podeCopiar = est => (est.k === 'entrar' && ESPACO === '' && !donoDe('')) || (!!est.a?.gestao && ['venceu', 'suspensa', 'longe'].includes(est.k));

// o acesso terminou com o app aberto? Só com o que está guardado, sem ler o banco: roda a cada tela
export function fechou() { const a = acesso(); return !!a && !!N.conta() && (!!a.motivo || (!!a.ate && a.ate < hojeDe(a)) || agoraDe(a) - (a.visto || 0) > LONGE * DIA); }

// ---------- o prazo perto do fim ----------
export function faltam() { const a = acesso(); if (!a?.ate) return null; const n = Math.round((Date.parse(`${a.ate}T12:00:00Z`) - Date.parse(`${hojeDe(a)}T12:00:00Z`)) / DIA); return n >= 0 && n <= AVISA ? { n, ate: a.ate, empresa: !!a.empresa?.ate && a.empresa.ate <= a.ate, fala: a.fala } : null; }

export function avisoPrazo() {
  const f = faltam(); if (!f) return ''; const quando = f.n ? `vence em ${f.n} ${f.n === 1 ? 'dia' : 'dias'}, em ${f.ate.split('-').reverse().join('/')}` : 'vence hoje', x = f.fala?.nome;
  return `<div class="aviso"><b>${f.empresa ? 'O acesso da empresa' : 'O seu acesso'} ${quando}.</b>${x ? ` Para renovar, fale com ${x.replace(/[&<>"]/g, '')}.` : ''} Nada é apagado quando vence.</div>`;
}

// outra janela entrou ou saiu enquanto esta estava parada
document.addEventListener('visibilitychange', () => { if (document.hidden || !acesso()) return; relerAcesso(); if (!acesso()) location.reload(); });
