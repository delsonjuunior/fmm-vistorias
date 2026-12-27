// A conversa com a conta online da empresa: um projeto gratuito no Supabase, criado por ela. Só o caminho: entrar com o Google, manter a entrada em dia e chamar as funções do banco (sqlonline.js).
// O endereço e a chave pública não são segredo. A entrada da pessoa fica só neste aparelho, fora da cópia de segurança.
import * as loc from './local.js';

const CH = 'fmm-online', SESSAO = 'sessao', IDA = 'ida', AGENDA = 'gtok';
export class Falha extends Error { constructor(k, m) { super(m); this.k = k; this.name = 'FalhaConta'; } }
const FALHAS = {
  rede: 'Sem internet agora. O app envia quando ela voltar.',
  demora: 'A conta demorou para responder. O app tenta de novo daqui a pouco.',
  endereco: 'O endereço não respondeu. Confira a internet e o endereço do projeto.',
  chave: 'O projeto recusou a chave. Copie de novo a chave pública (publishable).',
  sql: 'O projeto respondeu, mas ainda não foi preparado. Cole o texto do banco no SQL Editor e toque em Run.',
  versao: 'O texto do banco é de uma versão antiga do app. Copie o texto novo, cole no SQL Editor e toque em Run.',
  pausada: 'A conta está pausada por falta de uso. Abra o painel do Supabase e reative o projeto. Os dados continuam lá.',
  limite: 'A conta pediu uma pausa. O app tenta de novo daqui a pouco.',
  servidor: 'A conta está com um problema no momento. O app tenta de novo daqui a pouco.',
  entrar: 'A sua entrada venceu. Entre de novo com o Google.',
  fora: 'Este e-mail não está na equipe. Peça para a gestora incluir.',
  retirado: 'O seu acesso à conta da empresa foi encerrado.',
  google: 'Entre com o Google, com o e-mail que a gestora cadastrou.',
  gestao: 'Só quem é da gestão pode fazer isso.',
  email: 'Confira o e-mail.',
  outra: 'Este e-mail já está em outra empresa.',
  ultima: 'Precisa sobrar uma pessoa da gestão que já tenha entrado na conta.',
  pedido: 'O pedido não foi aceito. Atualize o app e tente de novo.',
};
export const falha = (k, extra = '') => new Falha(k, `${FALHAS[k] || 'A conta recusou o pedido.'}${extra ? ` (${extra})` : ''}`);
const PASSA = ['rede', 'demora', 'limite', 'servidor'];   // passam sozinhas: não pedem nada à pessoa
export const passageira = e => PASSA.includes(e?.k);

// ---------- a conta ----------
export const conta = () => { try { const c = JSON.parse(localStorage.getItem(CH)); return c?.url && c?.chave ? c : null; } catch { return null; } };
export function guardarConta(c) { if (c) localStorage.setItem(CH, JSON.stringify(c)); else localStorage.removeItem(CH); }
export const ref = url => (String(url).match(/^https:\/\/([a-z0-9-]+)\.supabase\.co/) || [])[1] || '';
// aceita o endereço do projeto, o do painel ou só o código dele
export function lerEndereco(t) {
  const s = String(t || '').trim(), m = s.match(/https?:\/\/([a-z0-9]{12,40})\.supabase\.(?:co|in)/i) || s.match(/supabase\.com\/dashboard\/project\/([a-z0-9]{12,40})/i) || s.match(/^([a-z0-9]{20})$/i);
  if (m) return { url: `https://${m[1].toLowerCase()}.supabase.co` };
  return { erro: s ? 'Este não parece o endereço do projeto. Abra o projeto no Supabase e copie o que está na barra de endereço do navegador.' : 'Cole o endereço do projeto.' };
}
const miolo = jwt => { try { return JSON.parse(new TextDecoder().decode(de64(jwt.split('.')[1]))); } catch { return null; } };
// só a chave pública. A secreta abre o banco inteiro: nunca entra no app
export function lerChave(t) {
  const s = String(t || '').trim(); if (!s) return { erro: 'Cole a chave pública do projeto.' };
  if (/^sb_secret_/.test(s) || miolo(s)?.role === 'service_role') return { erro: 'Esta é a chave secreta. Não use aqui nem mande para ninguém. Copie a chave pública (publishable).' };
  if (/^sb_publishable_[A-Za-z0-9_-]{10,}$/.test(s) || miolo(s)?.role === 'anon') return { chave: s };
  return { erro: 'Esta não parece a chave pública. Ela começa com sb_publishable_' };
}
const para64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), de64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
// endereço do app, sem a parte da tela: para onde o Google devolve a pessoa
export const casa = () => location.origin + location.pathname.replace(/index\.html$/, '');
// o convite leva só o endereço e a chave pública. Quem não estiver na equipe não entra
export const convite = (c = conta()) => `${casa()}#/conta/ligar/${para64(new TextEncoder().encode(JSON.stringify({ u: c.url, k: c.chave, n: c.nome || '' })))}`;
export function lerConvite(t) {
  const m = String(t || '').match(/#\/conta\/ligar\/([\w-]+)/) || String(t || '').trim().match(/^([\w-]{40,})$/); if (!m) return null;
  try { const o = JSON.parse(new TextDecoder().decode(de64(m[1]))), u = lerEndereco(o.u), k = lerChave(o.k); return u.url && k.chave ? { url: u.url, chave: k.chave, nome: String(o.n || '').slice(0, 80) } : null; } catch { return null; }
}

// ---------- o pedido ----------
async function ir(c, caminho, corpo, cab = {}, tempo = 40000) {   // corpo null: só lê
  if (navigator.onLine === false) throw falha('rede'); const a = new AbortController(), t = setTimeout(() => a.abort(), tempo); let r, j = null;
  try { r = await fetch(c.url + caminho, { ...(corpo === null ? { method: 'GET', headers: { apikey: c.chave, ...cab } } : { method: 'POST', headers: { apikey: c.chave, 'Content-Type': 'application/json', ...cab }, body: JSON.stringify(corpo ?? {}) }), signal: a.signal, credentials: 'omit', referrerPolicy: 'no-referrer' }); const x = await r.text(); try { j = x ? JSON.parse(x) : null; } catch { /* não é do banco */ } }
  catch (e) { throw falha(e?.name === 'AbortError' ? 'demora' : navigator.onLine === false ? 'rede' : 'endereco'); } finally { clearTimeout(t); }
  return { st: r.status, j };
}
function erroDe({ st, j }) {
  const m = String(j?.message || j?.msg || j?.error_description || j?.error || ''), f = m.match(/fmm:(\w+)/);
  if (f) return falha(f[1]); if (st === 540) return falha('pausada'); if (st === 429) return falha('limite'); if (st >= 500) return falha('servidor', String(st));
  if (j?.code === 'PGRST202' || j?.code === '42883' || (st === 404 && !/api.?key/i.test(m))) return falha('sql'); if (/api.?key/i.test(m)) return falha('chave'); if (j?.code === '42501') return falha('entrar');
  if (st === 401 || st === 403) return falha('entrar'); return new Falha('falha', `A conta recusou o pedido: ${m.slice(0, 160) || st}`);
}
// o projeto existe, a chave vale e o banco foi preparado?
export async function testar(c) { const r = await ir(c, '/rest/v1/rpc/fmm_versao'); if (r.st >= 300 || !r.j?.ok) throw r.st < 300 ? falha('sql') : erroDe(r); return r.j.versao; }
// como está a entrada do projeto. O Supabase mostra isto sem pedir quem é. Só conta como desligado o que ele diz que está
export async function lerEntrada(c, tempo = 15000) {
  const r = await ir(c, '/auth/v1/settings', null, {}, tempo); if (!r.j?.external) throw r.st < 300 || r.st === 404 ? new Falha('falha', 'O Supabase não informou como está a entrada. Confira você, item por item.') : erroDe(r);
  return { google: r.j.external.google !== false, email: r.j.external.email === true, novos: r.j.disable_signup !== true };
}

let sessao; export const relerEntrada = () => { sessao = undefined; };   // undefined: ainda não lida
export async function entrada() { if (sessao === undefined) sessao = (await loc.ler(SESSAO).catch(() => null)) || null; const c = conta(); return sessao && c && sessao.url === c.url ? sessao : null; }
const guardarEntrada = async (c, j) => { sessao = { id: SESSAO, url: c.url, a: j.access_token, r: j.refresh_token, ate: Date.now() + (Number(j.expires_in) || 3600) * 1000, uid: j.user?.id || sessao?.uid || '', email: String(j.user?.email || sessao?.email || '').toLowerCase(), nome: j.user?.user_metadata?.full_name || j.user?.user_metadata?.name || sessao?.nome || '' }; await loc.gravar(sessao); return sessao; };
const sozinho = (n, f) => (navigator.locks ? navigator.locks.request(n, f) : f());
// o passe vale uma hora, e o de renovar serve uma vez: uma janela renova por vez, e as outras usam o resultado
async function renovar(c, velho) {
  return sozinho('fmm-entrada', async () => {
    sessao = undefined; const s = await entrada(); if (!s) throw falha('entrar'); if (s.a !== velho && s.ate - Date.now() > 60000) return s;
    const r = await ir(c, '/auth/v1/token?grant_type=refresh_token', { refresh_token: s.r });
    if (r.st >= 300 || !r.j?.access_token) { const e = r.st >= 500 || r.st === 429 ? erroDe(r) : falha('entrar'); if (e.k === 'entrar') { s.venceu = true; await loc.gravar(s); } throw e; }
    return guardarEntrada(c, r.j);
  });
}
export async function pedir(nome, corpo, tempo) {
  const c = conta(); let s = await entrada(); if (!c || !s || s.venceu) throw falha('entrar'); if (s.ate - Date.now() < 60000) s = await renovar(c, s.a);
  for (let i = 0; ; i++) {
    const r = await ir(c, `/rest/v1/rpc/${nome}`, corpo, { Authorization: `Bearer ${s.a}` }, tempo); if (r.st < 300) return r.j;
    const e = erroDe(r); if (i || e.k !== 'entrar') throw e; s = await renovar(c, s.a);
  }
}

// ---------- entrar com o Google ----------
// a agenda própria do app, a lista de agendas e a leitura das outras. Nada de e-mail, arquivos ou contatos
export const ESCOPOS = ['https://www.googleapis.com/auth/calendar.app.created', 'https://www.googleapis.com/auth/calendar.calendarlist.readonly', 'https://www.googleapis.com/auth/calendar.events.readonly'];
// email: o que o Google já mostra escolhido. mesmo: só vale esse e-mail (ligar a agenda não pode trocar a pessoa que está no aparelho)
// Sem e-mail definido, pede a lista de contas: com um Google só aberto no navegador, ele entraria direto com o dono do computador
export async function entrar({ agenda = true, volta = '#/conta', email = '', mesmo = false } = {}, vai = u => { location.href = u; }) {
  const c = conta(); if (!c) throw falha('endereco'); if (navigator.onLine === false) throw falha('rede');
  // com o Google desligado no projeto, a pessoa cairia numa página de erro em inglês. Sem resposta clara, segue
  const x = await lerEntrada(c, 6000).catch(e => { if (e.k === 'pausada') throw e; return null; }); if (x && !x.google) throw new Falha('preparo', 'A entrada com o Google ainda não está ligada no Supabase. Quem preparou a conta confere o passo 5.');
  const v = para64(crypto.getRandomValues(new Uint8Array(48))), h = para64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v)));
  await loc.gravar({ id: IDA, v, em: Date.now(), volta, agenda, url: c.url, so: mesmo ? email : '' });
  vai(`${c.url}/auth/v1/authorize?${new URLSearchParams({ provider: 'google', redirect_to: casa(), ...(agenda ? { scopes: ESCOPOS.join(' ') } : {}), code_challenge: h, code_challenge_method: 's256', ...(agenda ? { access_type: 'offline', prompt: email ? 'consent' : 'select_account consent' } : { prompt: 'select_account' }), ...(email ? { login_hint: email } : {}) })}`);
}
// por que o Google ou o Supabase não completaram, com o que fazer
function porque(q) {
  const k = q.get('error_code') || '', d = q.get('error_description') || '';
  if (k === 'signup_disabled') return 'O Supabase não está aceitando pessoas novas. Quem preparou a conta liga "Allow new users to sign up", no passo 5.';
  if (/exchange external code/i.test(d)) return 'O Supabase não conseguiu confirmar a entrada com o Google. Quem preparou a conta confere o Client ID e o Client secret, no passo 5.';
  if (/^(bad_oauth|oauth|flow_state)_/.test(k)) return 'A entrada demorou e venceu. Toque em "Entrar com o Google" de novo.';
  return q.get('error') === 'access_denied' ? 'A entrada foi cancelada na tela do Google.' : `O Google não completou a entrada: ${(d || q.get('error') || k).slice(0, 160)}`;
}
export const voltando = (l = location) => /[?&#](code|error|error_code)=/.test(l.search + l.hash) && !/^#\//.test(l.hash);
// a volta do Google: troca o código pela entrada. Devolve a tela em que a pessoa estava
export async function voltar(l = location) {
  const q = new URLSearchParams(l.search.replace(/^\?/, '') || l.hash.replace(/^#/, '')), ida = await loc.ler(IDA).catch(() => null), c = conta(); await loc.apagar(IDA).catch(() => {}); const tela = ida?.volta || '#/conta';
  if (q.get('error') || q.get('error_code')) throw Object.assign(new Falha('falha', porque(q)), { tela });
  if (!ida || !c || ida.url !== c.url) throw Object.assign(new Falha('falha', 'A entrada começou em outro navegador ou venceu. Toque em "Entrar com o Google" de novo.'), { tela });
  const r = await ir(c, '/auth/v1/token?grant_type=pkce', { auth_code: q.get('code'), code_verifier: ida.v }); if (r.st >= 300 || !r.j?.access_token) throw Object.assign(r.st >= 500 ? erroDe(r) : new Falha('falha', 'O código de entrada venceu. Toque em "Entrar com o Google" de novo.'), { tela });
  const veio = r.j.user?.email || ''; if (ida.so && veio && veio.toLowerCase() !== ida.so.toLowerCase()) throw Object.assign(new Falha('falha', `Na tela do Google foi escolhido outro e-mail (${veio}). Para ligar a agenda, escolha ${ida.so}.`), { tela });
  sessao = null; const s = await guardarEntrada(c, r.j);
  if (ida.agenda && r.j.provider_token) await loc.gravar({ id: AGENDA, email: s.email, a: r.j.provider_token, r: r.j.provider_refresh_token || '', ate: Date.now() + 3500000, novo: true }); return tela;
}
export async function sair() {
  const c = conta(), s = await entrada(); sessao = null; await loc.apagar(SESSAO).catch(() => {}); await loc.apagar(AGENDA).catch(() => {});
  if (c && s) await ir(c, '/auth/v1/logout?scope=local', {}, { Authorization: `Bearer ${s.a}` }, 8000).catch(() => {});
}

// ---------- o passe da agenda do Google, que vence a cada hora ----------
export async function passeAgenda(novo = false) {
  const g = await loc.ler(AGENDA).catch(() => null); if (!g) throw falha('entrar', 'para ligar a agenda'); if (!novo && g.ate - Date.now() > 60000) return g.a;
  if (!g.r) throw new Falha('agenda', 'O Google não deu a renovação da agenda. Entre de novo com o Google e marque todas as permissões da agenda.');
  return sozinho('fmm-agenda-passe', async () => {
    const x = await loc.ler(AGENDA); if (x && x.a !== g.a && x.ate - Date.now() > 60000) return x.a; const r = await pedir('fmm_google', { p_renova: g.r });
    if (!r?.ok) throw r?.motivo === 'chaves' ? new Falha('chaves', 'Falta guardar na conta o ID e o segredo do Google, para a agenda continuar ligada depois da primeira hora.') : r?.motivo === 'vencida' ? new Falha('agenda', 'A autorização da agenda venceu. Entre de novo com o Google.') : new Falha('servidor', `O Google não renovou a agenda agora${r?.msg ? `: ${r.msg}` : ''}. O app tenta de novo.`);
    await loc.gravar({ ...g, a: r.a, ate: Date.now() + (r.s || 3600) * 1000 }); return r.a;
  });
}
// a pessoa acabou de autorizar a agenda? Só responde sim uma vez
export async function agendaNova() { const g = await loc.ler(AGENDA).catch(() => null); if (!g?.novo) return false; delete g.novo; await loc.gravar(g); return true; }
export const temAgenda = async () => { const g = await loc.ler(AGENDA).catch(() => null); return !!g; };
