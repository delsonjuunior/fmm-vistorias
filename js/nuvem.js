// A conversa com a conta online: um projeto gratuito no Supabase, criado pela empresa dona do app. Só o caminho: entrar com a senha, manter a entrada em dia e chamar as funções do banco (sqlonline.js).
// O endereço e a chave pública não são segredo. A entrada da pessoa fica só no espaço dela neste aparelho, fora da cópia de segurança. A senha não fica em lugar nenhum do app.
import * as loc from './local.js';
import { doEspaco } from './espaco.js';
import { CASA } from './casa.js';

const CH = 'fmm-online', SESSAO = 'sessao', IDA = 'ida', AGENDA = 'gtok';
export class Falha extends Error { constructor(k, m) { super(m); this.k = k; this.name = 'FalhaConta'; } }
const FALHAS = {
  rede: 'Sem internet agora. O app envia quando ela voltar.',
  demora: 'A conta demorou para responder. O app tenta de novo daqui a pouco.',
  endereco: 'O endereço não respondeu. Confira a internet e o endereço do projeto.',
  chave: 'O projeto recusou a chave. Copie de novo a chave pública (publishable).',
  sql: 'O projeto respondeu, mas ainda não foi preparado. Cole o texto do banco no SQL Editor e toque em Run.',
  versao: 'O texto do banco é de uma versão antiga do app. Quem é da gestão geral copia o texto novo, cola no SQL Editor e toca em Run.',
  pausada: 'A conta está pausada por falta de uso. Abra o painel do Supabase e reative o projeto. Os dados continuam lá.',
  limite: 'Foram muitos pedidos em pouco tempo. Espere alguns minutos e tente de novo.',
  servidor: 'A conta está com um problema no momento. O app tenta de novo daqui a pouco.',
  entrar: 'A sua entrada neste aparelho terminou. Entre de novo com a sua senha.',
  retirado: 'O seu acesso foi bloqueado.', suspensa: 'O acesso da sua empresa está suspenso.', venceu: 'O seu acesso venceu.',
  senha: 'E-mail, CPF ou senha não conferem. No primeiro acesso, use o link do convite para criar a senha.',
  varios: 'Este CNPJ ou e-mail é da empresa, que tem mais de uma pessoa na gestão. Entre com o seu CPF ou o seu e-mail.',
  codigo: 'Este código não confere ou já foi usado. Se você já criou a senha, toque em Entrar. Se não, peça um convite novo a quem cuida dos usuários.',
  vencido: 'Este convite venceu. Peça um novo a quem cuida dos usuários.',
  espera: 'Foram muitos códigos errados. Espere dez minutos e tente de novo.',
  gestao: 'Só quem é da gestão pode fazer isso.', geral: 'Só a gestão geral do aplicativo pode fazer isso.',
  si: 'Ninguém muda o próprio acesso. Peça a outra pessoa da gestão.',
  pessoas: 'O plano da empresa não permite mais pessoas. Bloqueie ou tire alguém, ou fale com quem cuida do plano.',
  ultima: 'Precisa sobrar uma pessoa da gestão que já tenha criado a senha.',
  usado: 'Este e-mail, CPF ou CNPJ já é o login de outra pessoa.',
  login: 'Preencha o e-mail ou o CPF: é com ele que a pessoa entra.',
  nome: 'Falta o nome.', email: 'Confira o e-mail.', doc: 'Confira o CPF ou o CNPJ.',
  pessoa: 'Esta pessoa não está mais na lista.', empresa: 'Esta empresa não está mais na lista.',
  apagar: 'Para apagar, a empresa precisa estar suspensa e o nome, escrito igual.',
  pedido: 'O pedido não foi aceito. Atualize o app e tente de novo.',
};
export const falha = (k, extra = '') => new Falha(k, `${FALHAS[k] || 'A conta recusou o pedido.'}${extra ? ` (${extra})` : ''}`);
const PASSA = ['rede', 'demora', 'limite', 'servidor'];   // passam sozinhas: não pedem nada à pessoa
export const passageira = e => PASSA.includes(e?.k);
export const BARRA = ['entrar', 'retirado', 'suspensa', 'venceu'];   // fecham o app para a pessoa (porteiro.js)

// ---------- a conta ----------
export const conta = () => { if (CASA) return CASA; try { const c = JSON.parse(localStorage.getItem(CH)); return c?.url && c?.chave ? c : null; } catch { return null; } };
export function guardarConta(c) { if (c) localStorage.setItem(CH, JSON.stringify({ ...c, v: 2 })); else localStorage.removeItem(CH); }   // v: guardada depois de uma entrada com senha. Sem ele, é sobra da versão 4.5 (porteiro.js)
export const daCasa = () => !!CASA;   // o endereço já vem no app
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
export const casa = () => location.origin + location.pathname.replace(/index\.html$/, '');   // endereço do app, sem a parte da tela

// ---------- o convite: o código, que vale uma vez, e o endereço da conta quando o app ainda não o conhece ----------
const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const lerCodigo = t => { const s = String(t || '').toUpperCase().replace(/[^0-9A-Z]/g, ''); return s.length === 8 && [...s].every(x => LETRAS.includes(x)) ? s : ''; };
export const verCodigo = c => (c ? `${c.slice(0, 4)}-${c.slice(4)}` : '');
export const novoCodigo = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), n => LETRAS[n % 32]).join('');
export const cifrar = async c => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`fmm:${c}`))), b => b.toString(16).padStart(2, '0')).join('');   // igual à do banco (privado.cifra)
export const convite = (codigo = '', c = conta()) => `${casa()}#/entrar${CASA ? (codigo ? `/${codigo}` : '') : `/${para64(new TextEncoder().encode(JSON.stringify({ u: c.url, k: c.chave, n: c.nome || '', ...(codigo ? { c: codigo } : {}) })))}`}`;
// { conta, codigo } de um link, do que vem depois de #/entrar/ ou de um código digitado
export function lerConvite(t) {
  const s = String(t || '').trim(), m = (s.match(/#\/entrar\/([\w-]+)/) || s.match(/^([\w-]{8,})$/) || [])[1] || ''; if (lerCodigo(m) && m.length < 12) return { conta: null, codigo: lerCodigo(m) };
  try { const o = JSON.parse(new TextDecoder().decode(de64(m))), u = lerEndereco(o.u), k = lerChave(o.k); return u.url && k.chave ? { conta: { url: u.url, chave: k.chave, nome: String(o.n || '').slice(0, 80) }, codigo: lerCodigo(o.c) } : null; } catch { return null; }
}

// ---------- o pedido ----------
async function ir(c, caminho, corpo, { cab = {}, tempo = 40000, met = corpo === null ? 'GET' : 'POST' } = {}) {   // corpo null: só lê
  if (navigator.onLine === false) throw falha('rede'); const a = new AbortController(), t = setTimeout(() => a.abort(), tempo); let r, j = null;
  try { r = await fetch(c.url + caminho, { method: met, headers: { apikey: c.chave, ...(corpo === null ? {} : { 'Content-Type': 'application/json' }), ...cab }, ...(corpo === null ? {} : { body: JSON.stringify(corpo ?? {}) }), signal: a.signal, credentials: 'omit', referrerPolicy: 'no-referrer' }); const x = await r.text(); try { j = x ? JSON.parse(x) : null; } catch { /* não é do banco */ } }
  catch (e) { throw falha(e?.name === 'AbortError' ? 'demora' : navigator.onLine === false ? 'rede' : 'endereco'); } finally { clearTimeout(t); }
  return { st: r.status, j };
}
const irDentro = (...a) => ir(...a).catch(e => { throw e.k === 'endereco' ? falha('rede') : e; });   // de quem já entrou, o endereço está certo: se a conta não respondeu, é a internet
function erroDe({ st, j }) {
  const m = String(j?.message || j?.msg || j?.error_description || j?.error || ''), f = m.match(/fmm:(\w+)/);
  if (f) return falha(f[1] === 'limite' ? 'pessoas' : f[1]); if (st === 540) return falha('pausada'); if (st === 429) return falha('limite'); if (st >= 500) return falha('servidor', String(st));
  if (j?.code === 'PGRST202' || j?.code === '42883' || (st === 404 && !/api.?key/i.test(m))) return falha('sql'); if (/api.?key/i.test(m)) return falha('chave'); if (j?.code === '42501') return falha('entrar');
  if (st === 401 || st === 403) return falha('entrar'); return new Falha('falha', `A conta recusou o pedido: ${m.slice(0, 160) || st}`);
}
async function aberta(c, nome, corpo) { const r = await ir(c, `/rest/v1/rpc/${nome}`, corpo); if (r.st >= 300) throw erroDe(r); return r.j; }   // as três que respondem sem entrada
// o projeto existe, a chave vale e o banco foi preparado?
export async function testar(c) { const r = await ir(c, '/rest/v1/rpc/fmm_versao'); if (r.st >= 300 || !r.j?.ok) throw r.st < 300 ? falha('sql') : erroDe(r); return r.j.versao; }
// como está a entrada do projeto. O Supabase mostra isto sem pedir quem é. Só conta como errado o que ele diz que está
export async function lerEntrada(c, tempo = 15000) {
  const r = await ir(c, '/auth/v1/settings', null, { tempo }); if (!r.j?.external) throw r.st < 300 || r.st === 404 ? new Falha('falha', 'O Supabase não informou como está a entrada. Confira você, item por item.') : erroDe(r);
  return { email: r.j.external.email !== false, direto: r.j.mailer_autoconfirm !== false, novos: r.j.disable_signup !== true };   // direto: sem pedir confirmação por e-mail
}

// ---------- entrar ----------
const PREPARO = { email_provider_disabled: 'A entrada com senha está desligada no Supabase. Quem preparou a conta liga "Enable email provider", no passo 1.', email_not_confirmed: 'Falta desligar "Confirm email" no Supabase. Quem preparou a conta confere o passo 1.', email_address_invalid: 'Falta desligar "Confirm email" no Supabase. Quem preparou a conta confere o passo 1.', signup_disabled: 'O Supabase não está aceitando pessoas novas. Quem preparou a conta liga "Allow new users to sign up", no passo 1.' };
function erroEntrada(r, k0) {
  const k = r.j?.error_code || ''; if (PREPARO[k]) return new Falha('preparo', PREPARO[k]); if (k === 'weak_password') return new Falha('fraca', 'O servidor achou esta senha fraca. Escolha outra, com letras, números e um símbolo.'); if (k === 'same_password') return new Falha('mesma', 'A senha nova é igual à atual.');
  return r.st === 429 ? falha('limite') : r.st === 540 || (r.st >= 500 && k0 !== 'codigo') ? erroDe(r) : /api.?key/i.test(r.j?.message || r.j?.msg || '') ? falha('chave') : falha(k0);
}
const montar = (c, j) => ({ id: SESSAO, url: c.url, a: j.access_token, r: j.refresh_token, ate: Date.now() + (Number(j.expires_in) || 3600) * 1000 });
// devolve a entrada, sem guardar: quem guarda é o porteiro, no espaço da pessoa
export async function entrarCom(quem, senha, c = conta()) {
  const p = await aberta(c, 'fmm_porta', { p_quem: quem }); if (p.varios) throw falha('varios'); const r = await ir(c, '/auth/v1/token?grant_type=password', { email: p.porta, password: senha }); if (r.st >= 300 || !r.j?.access_token) throw erroEntrada(r, 'senha'); return montar(c, r.j);
}
// o convite confere? Devolve a ficha do que foi liberado
export async function conferirCodigo(quem, codigo, c = conta()) { const x = await aberta(c, 'fmm_codigo', { p_quem: quem, p_codigo: codigo }); if (!x.ok) throw falha(x.motivo); return x; }
export async function criarSenha(porta, codigo, senha, c = conta()) {
  const r = await ir(c, '/auth/v1/signup', { email: porta, password: senha, data: { codigo } }); if (r.st >= 300) throw erroEntrada(r, 'codigo'); if (!r.j?.access_token) throw new Falha('preparo', PREPARO.email_not_confirmed); return montar(c, r.j);
}
let sessao; export const relerEntrada = () => { sessao = undefined; };   // undefined: ainda não lida
export async function entrada() { if (sessao === undefined) sessao = (await loc.ler(SESSAO).catch(() => null)) || null; const c = conta(); return sessao && c && sessao.url === c.url ? sessao : null; }
export const guardarEntrada = async s => { sessao = s; await loc.gravar(s); return s; };
const sozinho = (n, f) => (navigator.locks ? navigator.locks.request(doEspaco(n), f) : f());
// o passe vale uma hora, e o de renovar serve uma vez: uma janela renova por vez, e as outras usam o resultado
async function renovar(c, velho) {
  return sozinho('fmm-entrada', async () => {
    sessao = undefined; const s = await entrada(); if (!s) throw falha('entrar'); if (s.a !== velho && s.ate - Date.now() > 60000) return s;
    const r = await irDentro(c, '/auth/v1/token?grant_type=refresh_token', { refresh_token: s.r });
    if (r.st >= 300 || !r.j?.access_token) { const e = r.st >= 500 || r.st === 429 ? erroDe(r) : /api.?key/i.test(r.j?.message || r.j?.msg || '') ? falha('chave') : falha('entrar'); if (e.k === 'entrar') { s.venceu = true; await loc.gravar(s); } throw e; }
    return guardarEntrada(montar(c, r.j));
  });
}
export async function pedirCom(s, nome, corpo, c = conta(), tempo = undefined) { const r = await irDentro(c, `/rest/v1/rpc/${nome}`, corpo, { cab: { Authorization: `Bearer ${s.a}` }, tempo }); if (r.st < 300) return r.j; throw erroDe(r); }
export async function pedir(nome, corpo, tempo) {
  const c = conta(); let s = await entrada(); if (!c || !s || s.venceu) throw falha('entrar'); if (s.ate - Date.now() < 60000) s = await renovar(c, s.a);
  for (let i = 0; ; i++) try { return await pedirCom(s, nome, corpo, c, tempo); } catch (e) { if (i || e.k !== 'entrar') throw e; s = await renovar(c, s.a); }
}
// troca a própria senha: entra com a atual, para conferir, e grava a nova. O Supabase encerra as entradas nos outros aparelhos
export async function trocarSenha(quem, atual, nova) {
  const c = conta(), s = await entrarCom(quem, atual, c).catch(e => { throw e.k === 'senha' ? new Falha('senha', 'A senha atual não confere.') : e.k === 'endereco' ? falha('rede') : e; }), r = await irDentro(c, '/auth/v1/user', { password: nova, current_password: atual }, { met: 'PUT', cab: { Authorization: `Bearer ${s.a}` } }); if (r.st >= 300) throw erroEntrada(r, 'pedido');
  await sozinho('fmm-entrada', () => guardarEntrada(s)); return true;
}
export async function sair() {
  window.caches?.delete('fmm-lembretes').catch(() => 0);   // o resumo dos lembretes
  const c = conta(), s = await entrada(), g = await loc.ler(AGENDA).catch(() => null); sessao = null; await loc.apagar(SESSAO).catch(() => {}); if (g) await loc.gravar({ ...g, a: '', ate: 0 }).catch(() => {});   // a agenda volta sozinha quando a pessoa entrar de novo: o que fica só serve com a entrada dela
  if (c && s) await ir(c, '/auth/v1/logout?scope=local', {}, { cab: { Authorization: `Bearer ${s.a}` }, tempo: 8000 }).catch(() => {});
}
// as senhas que qualquer um tentaria primeiro. quem: o CPF, o e-mail e o nome da pessoa também não servem
export function senhaFraca(s, ...quem) {
  const t = String(s || ''); if (t.length < 8) return 'Use pelo menos 8 letras, números ou símbolos.'; const l = t.toLowerCase(), so = l.replace(/[^a-z0-9]/g, '');
  if (new Set(l).size < 4 || /^(?:0123456789|1234567890|123456789|12345678|87654321|987654321|qwertyui\w*|qwerty\d*|abcdefgh\w*|abcd1234|senha\d*|password\d*|fmm\d+|engenharia\d*)$/.test(so)) return 'Esta senha é fácil de adivinhar. Escolha outra.';
  if (quem.some(q => { const x = String(q || '').toLowerCase(), n = x.replace(/[^a-z0-9]/g, ''); return n.length > 5 && (so === n || so === x.split('@')[0].replace(/[^a-z0-9]/g, '')); })) return 'Não use o seu CPF, o seu e-mail nem o seu nome como senha.'; return '';
}

// ---------- a agenda do Google de cada pessoa ----------
// a agenda própria do app, a lista de agendas e a leitura das outras. Nada de e-mail, arquivos ou contatos
export const ESCOPOS = ['https://www.googleapis.com/auth/calendar.app.created', 'https://www.googleapis.com/auth/calendar.calendarlist.readonly', 'https://www.googleapis.com/auth/calendar.events.readonly'];
// id: o Client ID que a gestão guardou na conta. O Google devolve a pessoa para o app com um código, e o banco troca o código pelo passe: o segredo do Google nunca vem para o aparelho
export async function autorizarAgenda({ id, volta = '#/gestao/agenda/google', email = '' }, vai = u => { location.href = u; }) {
  if (!id) throw new Falha('chaves', 'A gestão ainda não ligou a conta ao Google.'); if (navigator.onLine === false) throw falha('rede'); const st = para64(crypto.getRandomValues(new Uint8Array(24)));
  await loc.gravar({ id: IDA, st, em: Date.now(), volta }); vai(`https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({ client_id: id, redirect_uri: casa(), response_type: 'code', scope: ESCOPOS.join(' '), access_type: 'offline', prompt: 'consent', include_granted_scopes: 'false', state: st, ...(email ? { login_hint: email } : {}) })}`);
}
export const voltando = (l = location) => /[?&]state=/.test(l.search) && /[?&](code|error)=/.test(l.search);
const VOLTA = { chaves: 'O Google não aceitou o ID ou o segredo guardados na conta. Quem é da gestão confere os dois.', volta: 'O endereço do app não está na lista do Google. Quem é da gestão confere "Authorized redirect URIs".', vencida: 'O código do Google venceu. Toque em "Ligar a minha agenda" de novo.' };
// a volta do Google: troca o código pelo passe da agenda. Devolve a tela em que a pessoa estava
export async function voltar(l = location) {
  const q = new URLSearchParams(l.search), ida = await loc.ler(IDA).catch(() => null), tela = ida?.volta || '#/gestao/agenda/google', nao = m => Object.assign(new Falha('falha', m), { tela }); await loc.apagar(IDA).catch(() => {});
  if (q.get('error')) throw nao(q.get('error') === 'access_denied' ? 'A ligação foi cancelada na tela do Google.' : `O Google não completou a ligação: ${q.get('error').slice(0, 80)}`);
  if (!ida || ida.st !== q.get('state') || Date.now() - ida.em > 36e5) throw nao('A ligação começou em outro navegador ou venceu. Toque em "Ligar a minha agenda" de novo.');
  const r = await pedir('fmm_google_codigo', { p_codigo: q.get('code'), p_volta: casa() }).catch(e => { throw Object.assign(e, { tela }); }); if (!r?.ok) throw nao(VOLTA[r?.motivo] || `O Google não completou a ligação agora${r?.msg ? `: ${r.msg}` : ''}. Tente de novo.`);
  await loc.gravar({ id: AGENDA, a: r.a, r: r.r || '', ate: Date.now() + (r.s || 3600) * 1000, novo: true }); return tela;
}
// o passe da agenda vence a cada hora
export async function passeAgenda(novo = false) {
  const g = await loc.ler(AGENDA).catch(() => null); if (!g) throw new Falha('agenda', 'A agenda do Google não está mais ligada. Ligue de novo.'); if (!novo && g.ate - Date.now() > 60000) return g.a;
  if (!g.r) throw new Falha('agenda', 'O Google não deu a renovação da agenda. Ligue de novo e marque todas as permissões.');
  return sozinho('fmm-agenda-passe', async () => {
    const x = await loc.ler(AGENDA); if (x && x.a !== g.a && x.ate - Date.now() > 60000) return x.a; const r = await pedir('fmm_google', { p_renova: g.r });
    if (!r?.ok) throw r?.motivo === 'chaves' ? new Falha('chaves', VOLTA.chaves) : r?.motivo === 'vencida' ? new Falha('agenda', 'A autorização da agenda venceu. Ligue de novo.') : new Falha('servidor', `O Google não renovou a agenda agora${r?.msg ? `: ${r.msg}` : ''}. O app tenta de novo.`);
    await loc.gravar({ ...g, a: r.a, ate: Date.now() + (r.s || 3600) * 1000 }); return r.a;
  });
}
// a pessoa acabou de autorizar a agenda? Só responde sim uma vez
export async function agendaNova() { const g = await loc.ler(AGENDA).catch(() => null); if (!g?.novo) return false; delete g.novo; await loc.gravar(g); return true; }
export const temAgenda = async () => { const g = await loc.ler(AGENDA).catch(() => null); return !!g; };
export const largarAgenda = () => loc.apagar(AGENDA).catch(() => {});
