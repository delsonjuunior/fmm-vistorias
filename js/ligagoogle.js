// A conversa com o Google Agenda: manda o que mudou, lê o que voltou e guarda a situação neste aparelho.
// Só fala com o endereço que a empresa criou na própria conta. Sem ligação configurada, nada aqui acontece.
import * as db from './db.js';
import * as cfg from './config.js';
import * as loc from './local.js';
import * as G from './gestao.js';
import * as Gg from './gagenda.js';
import * as Gr from './gcalrest.js';
import * as N from './nuvem.js';
import { semSala } from './reuniao.js';
import { online } from './acesso.js';

const CH = 'gcal', LOTE = 20, ANTES = 45, DEPOIS = 400, VER = [35, 120];   // dias que o app acompanha na agenda dele e nas outras
let C = null, indo = null, relogio = null, tentou = 0, outraVez = 0; const curiosos = new Set();   // outraVez: 1 algo foi gravado aqui durante a conversa; 2 ficou uma mudança do Google por aplicar
export const aoMudar = f => { curiosos.add(f); return () => curiosos.delete(f); };
const avisa = x => curiosos.forEach(f => f(x));

// ---------- a situação, só deste aparelho ----------
// salas: reuniões com a sala do Meet nesta agenda, ou que este aparelho pediu para criar ·
// env: o que já foi mandado · fora: compromissos lidos · mud: o que o Google mudou no app · sum: apagados lá · pegar: criados lá que passaram a ser do app
const vazio = url => ({ id: CH, url, agenda: '', env: {}, salas: [], fora: [], mud: [], sum: [], pegar: [], em: '', erro: null, versao: 0, sala: false });
export async function situacao() { const { url } = Gg.ler(cfg.ler()), s = await loc.ler(CH).catch(() => null); return s && s.url === url ? { ...vazio(url), ...s } : vazio(url); }
let naMao = null;   // a situação que a conversa em andamento está usando: quem mexe em um aviso no meio dela mexe nesta mesma, e nada se perde
export const guardar = async f => { const lida = naMao || await situacao(), s = naMao || lida; f(s); await loc.gravar(s); return s; };
export const esquecer = () => loc.apagar(CH);
const comSala = (s, l) => { s.salas = [...new Set([...(s.salas || []), ...l])].slice(-200); };
export const querSala = id => guardar(s => { delete s.env[`t-${id}`]; comSala(s, [`t-${id}`]); });   // a próxima conversa pede a sala do Meet desta reunião
export const ocupado = () => !!indo;
// os compromissos do Google, prontos para a agenda do app
export async function lidos(E = cfg.ler()) { return Gg.ligado(E) ? Gg.paraAgenda((await situacao()).fora, E) : []; }

// ---------- o pedido ----------
export class Falha extends Error { constructor(k, m) { super(m); this.k = k; } }
const FALHAS = {
  rede: 'Sem internet agora. O app envia quando ela voltar.',
  demora: 'O Google demorou para responder. O app tenta de novo daqui a pouco.',
  acesso: 'O Google não deixou o app entrar. Em "Quem pode acessar", a implantação precisa estar em "Qualquer pessoa". Se já está, confira a internet e o endereço.',
  resposta: 'O endereço respondeu, mas não é o texto do app. Confira se copiou o endereço do App da Web.',
  senha: 'O texto que está no Google tem outra senha. Copie o texto de novo, cole por cima do antigo e implante uma nova versão.',
  permissao: 'Falta autorizar o texto a usar a sua agenda. Abra o projeto no Google e implante de novo: ele pede a autorização.',
  limite: 'O Google pediu uma pausa, por excesso de pedidos hoje. O app tenta de novo mais tarde.',
  ocupado: 'A agenda está sendo atualizada por outro aparelho. O app tenta de novo daqui a pouco.',
};
export const falha = (k, extra = '') => new Falha(k, extra ? `${FALHAS[k]} (${extra})` : FALHAS[k]);
const doGoogle = m => (/permiss|authoriz|autoriza/i.test(m) ? falha('permissao') : /too many|limit|quota|muitas vezes|cota/i.test(m) ? falha('limite') : /lock|bloque/i.test(m) ? falha('ocupado') : new Falha('falha', `O Google recusou o pedido: ${String(m).slice(0, 160)}`));
// texto simples, sem cabeçalho próprio: é o que o Google aceita de um aplicativo no navegador
const nomeAgenda = E => (String(E.nome || '').trim() || 'Agenda do app');
export async function pedir(o, corpo, tempo = 100000) {
  if (Gr.daConta(o.url)) return Gr.responder(o, corpo, nomeAgenda(cfg.ler())); const { url, senha } = o;   // pela conta da empresa: direto com o Google, sem o texto colado
  if (navigator.onLine === false) throw falha('rede');
  const c = new AbortController(), t = setTimeout(() => c.abort(), tempo); let txt, j;
  try { const r = await fetch(url, { method: 'POST', body: JSON.stringify({ senha, ...corpo }), signal: c.signal, credentials: 'omit', referrerPolicy: 'no-referrer' }); txt = await r.text(); }
  catch (e) { throw falha(e?.name === 'AbortError' ? 'demora' : navigator.onLine === false ? 'rede' : 'acesso'); } finally { clearTimeout(t); }
  try { j = JSON.parse(txt); } catch { throw falha('resposta'); }
  if (!j || typeof j !== 'object' || !('ok' in j)) throw falha('resposta');
  if (!j.ok) throw j.erro === 'senha' ? falha('senha') : doGoogle(j.msg || j.erro || ''); return j;
}
// quem está ligado e que agendas existem na conta. Na primeira vez, cria a agenda do app
export const conferir = o => pedir(o, { faz: 'oi' }, 60000);
export const pelaConta = (E = cfg.ler()) => Gr.daConta(Gg.ler(E).url);
// quem entrou na conta da empresa com o Google já autorizou a agenda: liga com as escolhas que a pessoa fez em outro aparelho. Devolve o e-mail ligado, ou vazio
// sozinho: logo depois de entrar. Não troca uma ligação que já funciona pelo texto
export async function ligarPelaConta(minha, sozinho = false) {
  const e = await N.entrada(), E = cfg.ler(), aqui = Gg.ler(E); if (!e || !(await N.temAgenda()) || (sozinho && Gg.ligado(E) && !pelaConta())) return '';
  const { url, senha, conta, ...escolhas } = pelaConta() && aqui.conta === e.email ? aqui : { ...Gg.PADRAO, ...(Gg.ligado(E) && !pelaConta() ? aqui : {}), ...(minha?.agenda || {}) }; cfg.salvarGoogle({ ...escolhas, url: `conta:${e.email}`, senha: 'conta', conta: e.email });
  try { const j = await conferir(Gg.ler(cfg.ler())); guardarAgenda(j.agenda.id); await guardar(s => { Object.assign(s, { outras: j.outras, agenda: j.agenda.id, nome: j.agenda.nome, versao: j.versao, sala: j.sala, conta: e.email, erro: null }); }); logo(200); }
  catch (x) { await guardar(s => { s.conta = e.email; s.erro = { k: x.k || 'falha', m: x.message, em: new Date().toISOString() }; }); if (!x.k) console.error(x); logo(60000); }   // fica ligada e mostra o que falta: a próxima conversa tenta de novo
  return e.email;
}
const guardarAgenda = id => { const o = Gg.ler(cfg.ler()); if (Gr.daConta(o.url) && id && o.ag !== id) cfg.salvarGoogle({ ...o, ag: id, em: new Date().toISOString() }); };
// saiu da conta da empresa: a agenda que dependia dela desliga. O que já está no Google continua lá
// tudo: também a ligada pelo texto. É para quando os dados saem do aparelho: ligada, a agenda entenderia que foram excluídos e apagaria os compromissos do Google
export async function largarConta(tudo = false) { if (!(tudo ? Gg.ligado(cfg.ler()) : pelaConta())) return; cfg.salvarGoogle(null); await esquecer(); }
let pausa = false; export const pausar = v => { pausa = v; };   // para as provas com vários aparelhos

// ---------- pôr os dois lados em dia ----------
// com a equipe na mesma conta, a sala do Meet nasce em uma agenda só: a de quem marcou. Nas outras, a reunião leva o link escrito
async function dados(E, s) { const D = await G.lerTudo(E); D.vistorias = D.vistorias.map(C.normalizar); if (online()) D.salas = new Set(s.salas || []); return D; }
// só mexe nos dados quando a pessoa não está no meio de um campo ou de uma janela
export const parada = () => !document.querySelector('.modal, .tela-cheia') && !document.activeElement?.matches?.('input:not([type=checkbox]):not([type=radio]), textarea, select');
const zero = d => new Date(`${d}T00:00:00`).getTime();
// as telas da gestão guardam na memória o registro aberto: depois de uma mudança que veio de fora, são desenhadas de novo
// todas: também as da empresa, quando os dados dela vieram de outro aparelho (sinc.js)
export const redesenhar = todas => { if (parada() && !(todas ? /^#\/(v|nova|copia)(\/|$)/ : /^#\/(v|nova|empresa|copia|conta)(\/|$)/).test(location.hash)) return C.rota(); return undefined; };
async function rodar() {
  const s = await situacao(), saiu = () => Gg.ler(cfg.ler()).url !== s.url, foto = () => JSON.stringify([s.fora, s.mud, s.sum, s.erro?.k || '']), era = foto(); let mudou = false; naMao = s; tentou = Date.now();   // saiu: a ligação foi desfeita ou trocada no meio da conversa
  try {
    const forca = new Set(), espera = new Set(), vezes = new Map(), forcar = i => { const n = vezes.get(i) || 0; if (n < 2) { vezes.set(i, n + 1); forca.add(i); } else espera.add(i); }; let deLa = [];   // espera: fica para a próxima conversa
    for (let volta = 0; volta < 60; volta++) {
      await db.gravarAdiados(); const E = cfg.ler(), o = Gg.ler(E); if (!Gg.ligado(E) || o.url !== s.url) return null;
      const h = G.hojeISO(), D = await dados(E, s); if (saiu()) return null; const l = Gg.compromissos(D, E, h), p = Gg.plano(D, l, s.env, h), pegar = s.pegar; for (const i of p.solta) delete s.env[i];
      const por = [...l.filter(x => forca.has(x.i)).map(x => ({ ...x, f: true })), ...p.por.filter(x => !forca.has(x.i) && !espera.has(x.i))]; if (volta && !por.length && !p.tirar.length) break;
      const lote = por.slice(0, LOTE), tirar = p.tirar.slice(0, LOTE), fim = l.reduce((a, x) => (x.data > a ? x.data : a), G.maisDias(h, DEPOIS)); avisa({ falta: por.length });
      const r = await pedir(o, { faz: 'juntar', de: zero(G.maisDias(h, -ANTES)), ate: zero(G.maisDias(fim, 2)), por: lote.map(Gg.envio), tirar, pegar, ver: volta ? [] : o.ver.map(v => v.id), vde: zero(G.maisDias(h, -VER[0])), vate: zero(G.maisDias(h, VER[1])) });
      if (saiu()) return null; guardarAgenda(r.agenda); comSala(s, r.meus.filter(m => m.s).map(m => m.i)); s.versao = r.versao; s.sala = !!r.sala; if (volta) r.fora = [...r.fora.filter(e => e.c === 'app'), ...deLa]; else deLa = r.fora.filter(e => e.c !== 'app');
      if (s.agenda && s.agenda !== r.agenda) { s.agenda = r.agenda; s.env = {}; forca.clear(); continue; }   // a agenda do app foi apagada no Google e nasceu outra: manda tudo de novo
      s.agenda = r.agenda; const v = Gg.lerVolta(D, l, s.env, r, h, Gg.compromissos(D, E, G.maisDias(h, -ANTES))); s.env = v.env; s.pegar = s.pegar.filter(x => !pegar.includes(x)); for (const x of lote) forca.delete(x.i); v.forcar.forEach(forcar);
      s.sum = [...s.sum.filter(i => s.env[i]?.sumiu), ...v.sumidos]; s.fora = v.fora;
      for (const x of v.salas) { const a = await db.ler('atividades', x.i.slice(2)); if (!a || !semSala(a)) continue; a.link = x.link; a.sala = 'google'; await db.gravar('atividades', a); mudou = true; }   // lê de novo: a pessoa pode ter mudado a reunião durante a conversa. Só preenche o link que faltava, sem esperar ela sair do campo
      if (v.mudar.length && parada()) {
        for (const m of v.mudar) {
          const a = Gg.levar(D, m.i, m.q); if (!a) { espera.add(m.i); continue; } await db.gravar(a.loja, a.o); mudou = true; forcar(m.i);
          const velha = s.mud.find(x => x.i === m.i); s.mud = [...s.mud.filter(x => x.i !== m.i), { i: m.i, t: m.x.t, k: m.x.k, de: velha?.de || { data: m.x.data, hora: m.x.hora, min: m.x.min }, para: m.q, antes: velha?.antes || a.antes, em: new Date().toISOString(), ...(m.outro ? { outro: true } : {}) }].slice(-12);
        }
        await loc.gravar(s); await redesenhar();
      } else { for (const m of v.mudar) espera.add(m.i); if (v.mudar.length) outraVez = 2; await loc.gravar(s); }   // a pessoa está no meio de um campo: fica para daqui a pouco
    }
    s.em = new Date().toISOString(); s.erro = null;
  } catch (e) { s.erro = { k: e.k || 'falha', m: e.message, em: new Date().toISOString() }; if (!e.k) console.error(e); if (['demora', 'ocupado'].includes(e.k)) logo(180000); }
  finally { if (!saiu()) await loc.gravar(s); naMao = null; }
  return { s, mudou, novo: foto() !== era };
}
// uma vez por vez, mesmo com o app aberto em duas janelas
export function sincronizar() {
  if (indo) return indo; if (!C || pausa || !Gg.ligado(cfg.ler())) return Promise.resolve(null); clearTimeout(relogio);
  indo = (async () => { try { return await (navigator.locks ? navigator.locks.request('fmm-google', { ifAvailable: true }, t => (t ? rodar() : null)) : rodar()); } catch (e) { console.error(e); return null; } finally { indo = null; } })();
  avisa({ comeca: true }); return indo.then(r => { avisa({ fim: true, s: r?.s, novo: !r || r.novo || r.mudou }); const q = outraVez; outraVez = 0; if (q) { clearTimeout(relogio); relogio = setTimeout(q > 1 || r?.s?.erro ? sincronizar : conferirAqui, 15000); } return r; });
}
export function logo(ms = 6000) { if (!C || !Gg.ligado(cfg.ler())) return; clearTimeout(relogio); relogio = setTimeout(sincronizar, ms); }
// ao abrir a agenda ou voltar ao app: só se faz tempo que não conversa
export function seVelho(ms = 60000) { if (Date.now() - tentou > ms) sincronizar(); }
// algo foi gravado: só fala com o Google se houver o que mandar
async function conferirAqui() {
  if (indo) return logo(4000); const E = cfg.ler(); if (!C || !Gg.ligado(E)) return undefined;
  try { const s = await situacao(), D = await dados(E, s), p = Gg.plano(D, Gg.compromissos(D, E), s.env); if (p.por.length || p.tirar.length) await sincronizar(); } catch (e) { console.error(e); } return undefined;
}
export function ligar(ctx) {
  C = ctx; let t = null, tv = null; db.aoMudar(g => {
    if (['fotos', 'lancamentos'].includes(g) || !Gg.ligado(cfg.ler())) return; if (indo) { outraVez ||= 1; return; }
    if (g === 'vistorias') { tv ||= setTimeout(() => { tv = null; conferirAqui(); }, 45000); return; }   // o laudo grava a cada letra e quase nunca muda a agenda
    clearTimeout(t); t = setTimeout(conferirAqui, 5000);
  });
  addEventListener('online', () => logo(3000)); document.addEventListener('visibilitychange', () => { if (!document.hidden) seVelho(300000); });
  setInterval(() => { if (!document.hidden) seVelho(600000); }, 120000); logo(3000);
}
