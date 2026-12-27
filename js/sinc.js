// Os mesmos dados em todos os aparelhos: manda o que mudou aqui, recebe o que mudou nos outros e junta os dois lados (juncao.js).
// Vão para a conta: clientes, serviços, dinheiro, tarefas, assessoria, os dados e as imagens da empresa e uma ficha de cada laudo. Os laudos, as fotos e as assinaturas ficam nos aparelhos.
// Sem conta configurada, nada aqui acontece.
import * as db from './db.js';
import * as cfg from './config.js';
import * as loc from './local.js';
import * as N from './nuvem.js';
import { guardarAcesso, acesso, relerAcesso } from './acesso.js';
import { igual, limpo, temDado, juntar3, receber, falta, demais, partes, casar, trocarIds } from './juncao.js';
import * as Gg from './gagenda.js';
import { parada, redesenhar, ligarPelaConta, pelaConta, largarConta, logo as logoAgenda } from './ligagoogle.js';
import { VERSAO_SQL, SO_GESTAO, DO_DINHEIRO } from './sqlonline.js';
import { ehVisita } from './gestao.js';
import { nomeTipo } from './parecer.js';
import { palavra } from './laudo.js';

const CH = 'situ', GAV = db.CADASTROS, SO_AQUI = ['atualizadoEm', 'assinaturaId', 'google'];   // dados da empresa que não saem do aparelho
let C = null, indo = null, relogio = null, tentou = 0, pendente = false, sujo = true, foraMem = [], S0 = null; const curiosos = new Set();   // sujo: algo mudou aqui desde a última conversa
export const aoMudarConta = f => { curiosos.add(f); return () => curiosos.delete(f); };
const avisa = x => curiosos.forEach(f => f(x));

// ---------- a situação, só deste aparelho ----------
const vazio = url => ({ id: CH, url, uid: '', eu: null, empresa: null, equipe: [], desde: 0, marca: '', perm: '', ids: null, usados: null, em: '', erro: null, conf: [], negados: {}, espera: null, pode: false, aparelho: null, primeira: '' });
export async function situacao() { const c = N.conta(), s = await loc.ler(CH).catch(() => null); return { ...vazio(c?.url || ''), ...(s && s.url === (c?.url || '') ? s : {}) }; }
const nomeAparelho = () => { const u = navigator.userAgent, t = /iPad|Tablet|SM-[TX]/.test(u) || (/Android/.test(u) && !/Mobile/.test(u)); return /iPhone/.test(u) ? 'iPhone' : t ? 'Tablet' : /Android/.test(u) ? 'Celular' : /Macintosh/.test(u) ? 'Mac' : 'Computador'; };
let noMeio = null;   // a situação que a conversa em andamento está usando
export async function guardar(f) { const s = noMeio || await situacao(); f(s); await loc.gravar(s); S0 = s; return s; }
export const ocupado = () => !!indo, ligada = () => !!N.conta() && !!acesso();
const permDe = e => (e ? `${e.email}|${e.gestao ? 'g' : ''}${e.tudo ? 't' : ''}${e.valores ? 'v' : ''}|${e.eng}` : '');
const porAcesso = (S, e) => { S.eu = e; const a = { email: e.email, nome: e.nome, gestao: !!e.gestao, tudo: !!e.tudo, valores: !!e.valores, eng: e.eng || '' }; if (!igual(a, acesso())) { guardarAcesso(a); if (a.eng) cfg.sou(a.eng); return true; } return false; };

// ---------- os laudos que estão nos outros aparelhos ----------
export const laudosFora = () => foraMem;
// números já usados por outros, para não repetir: de laudos (nos outros aparelhos) e de propostas que esta pessoa não vê
export const usados = k => [...(S0?.usados?.[k] || []), ...(k === 'laudos' ? foraMem.filter(x => x.tipo !== 'croqui').map(x => x.numero) : [])].filter(Boolean);
const montarFora = (B, meus, ap) => { const m = new Map(); for (const [k, b] of B) if (b.g === 'laudos' && b.d && b.d.ap !== ap && !meus.has(b.d.id)) { const a = m.get(b.d.id); if (!a || a.em < b.d.em) m.set(b.d.id, b.d); } foraMem = [...m.values()].sort((a, b) => String(b.em).localeCompare(String(a.em))); };
const nomeDe = v => { try { return C.nomeTrab(C.normalizar(v)); } catch (e) { console.error(e); return v.cliente?.nome || ''; } };   // um laudo com problema não para a conversa
const fichaLaudo = (v, ap) => limpo({ id: v.id, numero: v.numero || '', tipo: v.tipoLaudo, nome: nomeDe(v), clienteId: v.clienteId || '', servicoId: v.servicoId || '', edId: v.edId || '', saiu: String(v.emitidoEm || '').slice(0, 10), em: String(v.atualizadoEm || v.criadoEm || '').slice(0, 10), mudou: v.mudou ? 1 : 0, origem: v.origem || '', doc: nomeTipo(v), pal: palavra(v), ap: ap.id, onde: ap.nome });

// ---------- o que há neste aparelho ----------
const semAss = E => { const o = {}; for (const [k, v] of Object.entries(E)) if (!SO_AQUI.includes(k) && v !== undefined) o[k] = k === 'engenheiros' ? v.map(({ assinaturaId, assinaturaMeta, ...e }) => e) : v === null ? '' : v; return limpo(o); };   // sem logo e sem responsável: vai vazio, porque a conta não guarda "nada"
const imagensDe = (E, servs) => { const ass = new Set([E.assinaturaId, ...(E.engenheiros || []).map(e => e.assinaturaId)]); return new Set([...cfg.imagens(E), ...servs.flatMap(s => (s.enviado?.rec || []).flatMap(r => r.fotos || []))].filter(i => i && !ass.has(i))); };
async function olhar(S) {
  const L = new Map(), l = await Promise.all(GAV.map(g => db.listar(g))), E = cfg.ler(); GAV.forEach((g, n) => l[n].forEach(o => { const { _v = 0, ...d } = o; L.set(`${g}/${o.id}`, { g, i: o.id, d: limpo(d), st: _v }); }));
  for (const [k, d] of Object.entries(semAss(E))) L.set(`empresa/${k}`, { g: 'empresa', i: k, d, st: 0 });
  const vs = await db.listarVistorias(), meus = new Set(vs.map(v => v.id)); for (const v of vs) L.set(`laudos/${v.id}@${S.aparelho.id}`, { g: 'laudos', i: `${v.id}@${S.aparelho.id}`, d: fichaLaudo(v, S.aparelho), st: 0 });
  return { L, E, meus, imgs: imagensDe(E, l[GAV.indexOf('servicos')]) };
}
const lerBase = async () => new Map((await loc.todos('b:')).map(b => [b.id.slice(2), b])), linhaBase = (k, b) => ({ ...b, id: `b:${k}` });
// grava aqui o que veio. Se a pessoa mexeu no registro depois da leitura (antes), a mudança dela entra junto.
// Os dados da empresa entram no mesmo objeto que as telas usam; as assinaturas deste aparelho continuam nele
const semCarimbo = ({ _v, ...d }) => limpo(d);
const diaPago = s => s.entregueEm || (ehVisita(s.tipo) ? s.vistoria : s.entrega) || '';   // quando vence o pagamento combinado para a entrega
async function aplicar(por, tirar, antes = new Map()) {
  const E = cfg.ler(), novo = {}, P = cfg.padrao(), dias = new Map(); let n = 0;
  for (const [k, x] of por) {
    if (x.g === 'empresa') { if (!SO_AQUI.includes(x.i)) novo[x.i] = x.i === 'engenheiros' ? x.d.map(e => { const a = E.engenheiros.find(y => y.id === e.id); return a?.assinaturaId ? { ...e, assinaturaId: a.assinaturaId, assinaturaMeta: a.assinaturaMeta || null } : e; }) : x.d === '' && P[x.i] === null ? null : x.d; }
    else if (GAV.includes(x.g)) { const v = antes.get(k)?.d; await db.mexer(x.g, x.i, at => { const a = at && semCarimbo(at), d = a && v && !igual(a, v) ? juntar3(v, a, x.d, 'm') : x.d; if (x.g === 'servicos' && a && diaPago(d) && diaPago(a) !== diaPago(d)) dias.set(x.i, [diaPago(a), diaPago(d)]); return { ...d, ...(x.st ? { _v: x.st } : {}) }; }); n++; }
  }
  for (const k of tirar.keys()) { const i = k.indexOf('/'), g = k.slice(0, i), id = k.slice(i + 1), v = antes.get(k)?.d; if (g === 'empresa') { if (DO_DINHEIRO.includes(id)) novo[id] = P[id]; } else if (GAV.includes(g)) { await db.mexer(g, id, at => (at && v && !igual(semCarimbo(at), v) ? undefined : null)); n++; } }
  // a data da entrega mudou em outro aparelho: o pagamento combinado para ela acompanha. Quem mudou a data pode não ver a parte financeira
  if (dias.size && noMeio?.eu?.valores) for (const l of await db.listar('lancamentos')) { const d = l.naEntrega && !l.pago && dias.get(l.servicoId); if (d && l.venc !== d[1] && (!d[0] || l.venc === d[0])) { l.venc = d[1]; await db.gravar('lancamentos', l); } }
  if (Object.keys(novo).length) { Object.assign(E, novo); cfg.salvar(E); n++; } return n;
}
const deBlob = b => new Promise((ok, erro) => { const f = new FileReader(); f.onload = () => ok(String(f.result).split(',')[1] || ''); f.onerror = () => erro(f.error); f.readAsDataURL(b); }), paraBlob = d => new Blob([Uint8Array.from(atob(d.b), c => c.charCodeAt(0))], { type: d.tipo || 'image/jpeg' });

// ---------- a conversa ----------
class Espera extends Error {}   // há o que gravar aqui, mas a pessoa está escrevendo: tenta já já
async function rodar() {
  const c = N.conta(), s = await N.entrada(); if (!c || !s || !C) return null; const S = noMeio = await situacao(); let mudou = 0, veioAlgo = false; const h0 = Date.now();
  S.aparelho ||= { id: db.uid(), nome: nomeAparelho() };
  if (!S.eu || S.uid !== s.uid || Date.now() - Date.parse(S.viu || '2000-01-01') > 36e5) {
    const r = await N.pedir('fmm_eu', { p_nome: s.nome }); if (!r?.ok) throw N.falha(r?.motivo || 'pedido', r?.email && r.motivo !== 'retirado' ? r.email : ''); if (r.versao < VERSAO_SQL) throw N.falha('versao');
    if (S.uid !== s.uid) Object.assign(S, { desde: 0, marca: '', perm: '' }); Object.assign(S, { uid: s.uid, eu: r.eu, empresa: r.empresa, equipe: r.equipe || [], minha: r.minha || {}, viu: new Date().toISOString() });
  }
  // 1. o que chegou. Se as permissões mudaram, lê tudo de novo: o que a pessoa deixou de ver sai deste aparelho
  let reler = permDe(S.eu) !== S.perm, eraGestao = !!S.eu.gestao, desde = reler ? 0 : S.desde, marca = reler ? '' : S.marca, r; const veio = new Map();
  for (let i = 0; i < 200; i++) {
    r = await N.pedir('fmm_novidades', { p_desde: desde, p_marca: marca, p_max: 300 }); if (r.versao < VERSAO_SQL) throw N.falha('versao');
    if (permDe(r.eu) !== permDe(S.eu)) { S.eu = r.eu; if (permDe(r.eu) !== S.perm) { reler = true; desde = 0; marca = ''; veio.clear(); continue; } }
    S.eu = r.eu; r.itens.forEach(x => veio.set(`${x.g}/${x.i}`, x)); if (r.ids) { S.ids = r.ids; S.usados = r.usados; marca = r.marca; } desde = r.vez; if (!r.mais) break;
  }
  if (S.eu.tudo) { S.ids = null; S.usados = null; }
  if (!!S.eu.gestao !== eraGestao) { const z = await N.pedir('fmm_eu', { p_nome: s.nome }); if (z?.ok) S.equipe = z.equipe || []; }   // virou gestora agora: já vê a lista de pessoas. Deixou de ser: a lista sai
  const B = await lerBase(); if (reler && !B.size && !S.primeira) { await retrato(S); await casarAqui(S, veio); }
  if (S.ids) { const nao = S.ids.filter(k => !B.has(k) && !veio.has(k)); for (let i = 0; i < nao.length; i += 200) (await N.pedir('fmm_buscar', { p_ids: nao.slice(i, i + 200) })).forEach(x => veio.set(`${x.g}/${x.i}`, x)); }
  const ve = S.ids ? new Set(S.ids) : null, sumiu = [...B.keys()].filter(k => { const g = B.get(k).g; if (B.get(k).d === null) return false; if (g === 'laudos' && B.get(k).d?.ap === S.aparelho.id) return false; if (reler && !veio.has(k)) return g !== 'imagens'; return ve && !ve.has(k) && !['empresa', 'imagens'].includes(g) && !veio.has(k); });
  if (N.conta()?.url !== c.url) return null;
  if (!sujo && !reler && !veio.size && !sumiu.length && !S.espera) { S.desde = desde; S.marca = marca; S.em = new Date().toISOString(); S.erro = null; await loc.gravar(S); S0 = S; return { mudou: 0 }; }   // nada novo dos dois lados
  sujo = false;

  // 2. junta com o que há aqui e grava. As telas guardam o registro aberto na memória: só mexe com a pessoa parada, e redesenha em seguida
  let X; const juntarTudo = async (chegou, saiu) => {
    const img = [...chegou].filter(([, x]) => x.g === 'imagens'); img.forEach(([k, x]) => { chegou.delete(k); if (x.x) B.delete(k); else B.set(k, { g: 'imagens', i: x.i, v: x.v, d: 1, ap: 0 }); });
    await db.gravarAdiados(); X = await olhar(S); const antes = new Map(X.L), res = receber(X.L, B, chegou, saiu, { deFabrica: cfg.padrao(), soConta: i => !podeEmpresa(S.eu, i), relendo: reler }), porAqui = [...res.por.values()].some(x => x.g !== 'laudos') || [...res.tirar.keys()].some(k => !k.startsWith('laudos/'));
    if (porAqui && !parada()) { sujo = true; throw new Espera(); } veioAlgo ||= porAqui;
    if (saiu.length) await loc.varios([], saiu.map(k => `b:${k}`));   // primeiro esquece, depois tira: se parar no meio, nada é mandado como exclusão
    if (porAqui) mudou += await aplicar(res.por, res.tirar, antes);
    await loc.varios([...[...res.base].map(k => linhaBase(k, B.get(k))), ...img.filter(([, x]) => !x.x).map(([k]) => linhaBase(k, B.get(k)))], [...[...res.tirarBase].map(k => `b:${k}`), ...img.filter(([, x]) => x.x).map(([k]) => `b:${k}`)]);
    for (const x of [...X.L.keys()]) if (x.startsWith('laudos/') && !x.endsWith(`@${S.aparelho.id}`)) X.L.delete(x);   // a ficha dos laudos dos outros fica só na base
    if (res.conf.length) S.conf = [...res.conf.map(y => ({ ...y, em: new Date().toISOString() })), ...S.conf].slice(0, 40);
  };
  await juntarTudo(veio, sumiu); const novoAcesso = porAcesso(S, S.eu); S.desde = desde; S.marca = marca; S.perm = permDe(S.eu); await loc.gravar(S);

  // 3. manda o que mudou aqui
  const dono = `@${S.aparelho.id}`, manda = b => GAV.includes(b.g) || (b.g === 'laudos' && b.i.endsWith(dono));
  for (let volta = 0; volta < 4; volta++) {
    const f0 = falta(X.L, B, { negados: S.negados, mandaTirar: manda }), tira = f0.tira, envia = f0.envia.filter(x => x.g !== 'empresa' || B.has(`empresa/${x.i}`) || podeEmpresa(S.eu, x.i)), total = [...B.values()].filter(b => GAV.includes(b.g)).length, muitos = tira.filter(x => GAV.includes(x.g)); let tirar = tira;
    if (demais(muitos, total) && !S.pode) { S.espera = { n: muitos.length, ks: muitos.map(x => `${x.g}/${x.i}`) }; tirar = tira.filter(x => !GAV.includes(x.g)); } else S.espera = null;
    const itens = [...envia, ...tirar]; if (!itens.length) break; const voltou = new Map();
    for (const p of partes(itens)) {
      const z = await N.pedir('fmm_guardar', { p_itens: p, p_aparelho: S.aparelho.nome }), sim = [], fora = [];
      for (const f of z.feito) { const k = `${f.g}/${f.i}`, it = p.find(x => x.g === f.g && x.i === f.i), a = B.get(k); if (it.x) { B.delete(k); fora.push(`b:${k}`); } else { B.set(k, { g: f.g, i: f.i, v: f.v, d: it.d, ap: a?.ap ?? X.L.get(k)?.st ?? 0, ants: a?.ants || [] }); sim.push(linhaBase(k, B.get(k))); } }
      for (const m of z.mudou) voltou.set(`${m.g}/${m.i}`, m);
      for (const f of z.negado) { const k = `${f.g}/${f.i}`, b = B.get(k), l = X.L.get(k); if (temDado(b) && f.m === 'acesso') { voltou.set(k, { ...b, v: -1 }); if (l) X.L.set(k, { ...l, d: b.d, volta: 1 }); } else if (l) S.negados[k] = l.d; }
      await loc.varios(sim, fora);
    }
    S.pode = false; const recusadas = [...voltou].filter(([, m]) => m.v === -1).map(([k]) => k); recusadas.forEach(k => voltou.delete(k));
    if (recusadas.length) { if (!parada()) { sujo = true; throw new Espera(); } const por = new Map(recusadas.map(k => [k, { ...X.L.get(k) || { g: B.get(k).g, i: B.get(k).i, st: B.get(k).ap }, d: B.get(k).d }])); mudou += await aplicar(por, new Map()); veioAlgo = true; por.forEach((x, k) => X.L.set(k, x)); S.conf = [...recusadas.map(k => ({ k, g: B.get(k).g, i: B.get(k).i, t: 'negado', d: B.get(k).d, em: new Date().toISOString() })), ...S.conf].slice(0, 40); }
    if (!voltou.size) break; await juntarTudo(voltou, []);
  }

  // 4. as imagens da empresa, uma por vez
  const tem = new Set(await db.chavesFotos()); X.imgs = imagensDe(cfg.ler(), await db.listar('servicos'));
  if (S.eu.tudo) for (const i of X.imgs) if (!B.has(`imagens/${i}`) && tem.has(i)) {
    const b = await db.lerFoto(i); if (!b || b.size > 2500000) continue; const z = await N.pedir('fmm_guardar', { p_itens: [{ g: 'imagens', i, v: 0, d: { tipo: b.type, b: await deBlob(b) } }], p_aparelho: S.aparelho.nome }), f = z.feito[0] || z.mudou[0]; if (f) { B.set(`imagens/${i}`, { g: 'imagens', i, v: f.v, d: 1, ap: 0 }); await loc.gravar(linhaBase(`imagens/${i}`, B.get(`imagens/${i}`))); }
  }
  for (const i of X.imgs) if (!tem.has(i) && B.has(`imagens/${i}`)) { const [x] = await N.pedir('fmm_buscar', { p_ids: [`imagens/${i}`] }); if (x?.d?.b) { await db.salvarFoto(i, paraBlob(x.d)); mudou++; veioAlgo = true; } }
  montarFora(B, X.meus, S.aparelho.id); S.em = new Date().toISOString(); S.erro = null; S.desdeQuando ||= S.em; await loc.gravar(S); S0 = S;
  return { mudou, veioAlgo, novoAcesso, ms: Date.now() - h0 };
}
const podeEmpresa = (eu, i) => eu.gestao || (eu.tudo && !SO_GESTAO.includes(i));
// na primeira vez, acerta os códigos: a pessoa cadastrada à mão em cada aparelho passa a ser uma só, com os serviços e as tarefas dela
async function casarAqui(S, veio) {
  const E = cfg.ler(), t = Object.fromEntries([...veio.values()].filter(x => x.g === 'empresa' && !x.x).map(x => [x.i, x.d])), T = casar(semAss(E), t, S.eu.gestao, db.uid); if (!T.size) return; const eu = cfg.eu(E)?.id; if (eu && T.has(eu)) cfg.sou(T.get(eu));
  for (const g of GAV) for (const o of await db.listar(g)) { const n = trocarIds(o, T); if (!igual(n, o)) await db.gravar(g, n, true); }
  Object.assign(E, trocarIds({ ...E }, T)); cfg.salvar(E);
}
// antes da primeira vez, um retrato do cadastro e da gestão deste aparelho, para poder voltar atrás
async function retrato(S) { const o = { id: 'antes-conta', em: new Date().toISOString(), E: cfg.bruto(), d: Object.fromEntries(await Promise.all(GAV.map(async g => [g, await db.listar(g)]))) }; if (GAV.some(g => o.d[g].length) || o.E) await loc.gravar(o); S.primeira = o.em; }

// a agenda do Google da pessoa: liga sozinha logo depois que ela entra e autoriza. As escolhas (o que vai, o que aparece) andam com a pessoa, de um aparelho para o outro: vale a mais nova
async function acertarAgenda() {
  const S = await situacao(); if (!S.eu) return; if (await N.agendaNova()) { const m = await ligarPelaConta(S.minha, true); if (m) C.toast(`Agenda do Google ligada: ${m}.`, 4500); }
  if (!pelaConta()) return; if (Gg.ler(cfg.ler()).conta !== S.eu.email) return void await largarConta(); const l = Gg.ler(cfg.ler()), t = S.minha?.agenda, { url, senha, conta, ...x } = l;
  if (t && (t.em || '') > (l.em || '')) { cfg.salvarGoogle({ ...l, ...t }); logoAgenda(500); } else if (!t || (l.em || '') > (t.em || '')) { await N.pedir('fmm_minha', { p_dados: { ...(S.minha || {}), agenda: x } }); await guardar(s => { s.minha = { ...(s.minha || {}), agenda: x }; }); }
}

let espera = 0, pausa = false;
// enquanto uma cópia de segurança está sendo aberta, nada vai pela metade. Espera a conversa que já tinha começado
export const pausar = v => { pausa = v; if (v) return indo ? indo.catch(() => {}) : Promise.resolve(); sujo = true; logo(1500); return Promise.resolve(); };
export function sincronizar({ agora = false } = {}) {
  if (indo) return indo; if (!C || pausa || !N.conta()) return Promise.resolve(null); tentou = Date.now(); pendente = false;
  const vai = async () => {
    try { const r = await rodar(); espera = 0; await acertarAgenda().catch(e => { if (!e.k) console.error(e); }); if (r?.veioAlgo) db.avisarJanelas({ t: 'conta' }); if (r?.veioAlgo || r?.novoAcesso) await redesenhar(true); return r; }
    catch (e) {
      if (e instanceof Espera) { espera++; logo(Math.min(30000, 4000 * espera)); return null; }
      sujo = true; if (e.k === 'retirado') await tirarDados(); if (!e.k) console.error(e);
      await guardar(s => { s.erro = { k: e.k || 'falha', m: e.message, em: new Date().toISOString() }; }).catch(() => {}); if (agora) throw e; return null;
    } finally { noMeio = null; indo = null; avisa('fim'); if (pendente) logo(4000); }
  };
  indo = navigator.locks ? navigator.locks.request('fmm-conta', { ifAvailable: true }, l => (l ? vai() : ((indo = null), avisa('fim'), null))) : vai(); avisa('comeca'); return indo;
}
export function logo(ms = 4000) { clearTimeout(relogio); relogio = setTimeout(() => { if (indo) return logo(3000); sincronizar(); return undefined; }, ms); }

// ---------- o que a pessoa decide ----------
export async function decidirExclusao(excluir) {
  if (excluir) await guardar(s => { s.pode = true; }); else { const s = await situacao(), B = await lerBase(), por = new Map((s.espera?.ks || []).filter(k => B.get(k)?.d).map(k => [k, { ...B.get(k), st: B.get(k).ap }])); await aplicar(por, new Map()); await guardar(x => { x.espera = null; }); } sujo = true; return sincronizar();
}
// troca o valor que ficou pelo outro, num campo que duas pessoas mudaram
export async function usarOutro(c) {
  if (c.t === 'versao') { await db.gravar(c.g, { ...c.d }); await tirarConf(c); return true; }
  const outro = c.f === 'm' ? c.o : c.m, i = c.k.indexOf('/'), g = c.k.slice(0, i), id = c.k.slice(i + 1), o = g === 'empresa' ? cfg.ler() : await db.ler(g, id); if (!o) return false; const p = (g === 'empresa' ? [id, c.c] : [c.c]).filter(Boolean).join('.').replace(/\[([^\]]+)\]/g, '.#$1').split('.'); let y = o;
  for (const k of p.slice(0, -1)) { y = k[0] === '#' ? y?.find?.(z => String(z.id) === k.slice(1)) : y?.[k]; if (!y) return false; }
  y[p.at(-1)] = outro; if (g === 'empresa') cfg.salvar(o); else await db.gravar(g, o); await tirarConf(c); return true;
}
// c: um aviso, ou nada para tirar todos
export const tirarConf = c => guardar(s => { s.conf = c ? s.conf.filter(z => !(z.k === c.k && z.c === c.c && z.em === c.em)) : []; });
export const nomearAparelho = async n => { await guardar(s => { s.aparelho = { id: s.aparelho?.id || db.uid(), nome: String(n).trim().slice(0, 40) || nomeAparelho() }; }); sujo = true; return sincronizar(); };
export async function pessoa(email, dados) { const l = await N.pedir('fmm_pessoa', { p_email: email, p_dados: dados }); await guardar(s => { s.equipe = l; s.viu = ''; }); return l; }
// registros que uma cópia de segurança pôs aqui. novos: se a conta os tinha como excluídos, voltam para todos.
// trocados: como estavam antes de a versão da cópia entrar no lugar; ficam na lista "Para conferir", para poder voltar atrás
export async function daCopia(novos, trocados) {
  if (!ligada()) return; const B = await lerBase(), em = new Date().toISOString(); await loc.varios(novos.filter(([g, o]) => !B.has(`${g}/${o.id}`)).map(([g, o]) => linhaBase(`${g}/${o.id}`, { g, i: o.id, v: 0, d: null, ap: o._v || 0 })));
  if (trocados.length) await guardar(s => { s.conf = [...trocados.map(([g, o]) => ({ k: `${g}/${o.id}`, g, i: o.id, t: 'versao', o: 'copia', d: semCarimbo(o), em })), ...s.conf].slice(0, 40); });
}
export async function trazer(x) { const r = await N.pedir('fmm_guardar', { p_itens: [{ g: x.g, i: x.i, v: x.v, d: x.d }], p_aparelho: (await situacao()).aparelho?.nome || '' }); await sincronizar(); return !!r.feito.length; }

// ---------- sair ----------
const esquecer = async () => { const b = await loc.todos('b:'); await loc.varios([], [...b.map(x => x.id), CH]); guardarAcesso(null); foraMem = []; S0 = null; };
// tira deste aparelho o que é da conta. O que ainda não tinha ido fica
async function tirarDados() {
  await largarConta(true); const B = await lerBase(); for (const [k, b] of B) { if (!GAV.includes(b.g)) continue; const o = await db.ler(b.g, b.i); if (!o) continue; const { _v, ...d } = o; if (b.d && igual(limpo(d), b.d)) await db.excluir(b.g, b.i); else if (_v) await db.gravar(b.g, d, true); void k; }
  const E = cfg.ler(), p = cfg.padrao(); DO_DINHEIRO.forEach(k => { if (p[k] === undefined) delete E[k]; else E[k] = p[k]; }); cfg.salvar(E); await esquecer();
}
export async function desligar({ apagar = false } = {}) { clearTimeout(relogio); if (indo) await indo.catch(() => {}); if (apagar) await tirarDados(); else await esquecer(); await largarConta(); await N.sair(); avisa('fim'); await redesenhar(true); }
export const temRetrato = async () => (await loc.ler('antes-conta').catch(() => null))?.em || '';
// volta ao que havia neste aparelho antes de ligar a conta. A conta não muda
export async function voltarAntes() { const o = await loc.ler('antes-conta'); if (!o) return false; await largarConta(true); await esquecer(); for (const g of GAV) { for (const x of await db.listar(g)) await db.excluir(g, x.id); for (const x of o.d[g]) await db.gravar(g, x, true); } if (o.E) cfg.trocar(o.E); await N.sair(); await loc.apagar('antes-conta'); avisa('fim'); return true; }

// a memória desta janela, lida de novo: ao abrir o app e quando outra janela recebe dados, entra ou sai
export async function recomecar() {
  sujo = true; N.relerEntrada(); relerAcesso(); cfg.reler(); foraMem = []; S0 = null; if (!N.conta()) return; S0 = await situacao();
  if (S0.aparelho) montarFora(await lerBase(), new Set((await db.listarVistorias()).map(v => v.id)), S0.aparelho.id);
}
export const outraJanela = async () => { await recomecar(); avisa('fim'); await redesenhar(true); };
export function ligar(ctx) {
  C = ctx; let tv = null; const algo = (ms = 4000) => { sujo = true; if (!ligada()) return; if (indo) { pendente = true; return; } logo(ms); };
  db.aoMudar(g => { if (g === 'fotos') return; sujo = true; if (g === 'vistorias') { tv ||= setTimeout(() => { tv = null; algo(500); }, 40000); return; } algo(); }); cfg.aoSalvar(() => algo());
  addEventListener('online', () => logo(2000)); document.addEventListener('visibilitychange', () => { if (!N.conta()) return; if (!document.hidden) { if (Date.now() - tentou > 15000) logo(300); } else if (relogio && ligada() && !indo) logo(0); });
  setInterval(() => { if (document.hidden || !ligada() || indo) return; const parou = S0?.erro && !N.passageira(S0.erro); if (Date.now() - tentou > (parou ? 600000 : 60000)) sincronizar(); }, 15000);
  inicio = recomecar().catch(e => console.error(e)); inicio.then(async () => { if (await N.entrada()) logo(1500); }).catch(e => console.error(e));
}
// ao abrir o app: espera a leitura da situação guardada (as fichas dos laudos de fora, os números usados). Sem conta, não espera nada
let inicio = null;
export const pronta = () => (N.conta() && inicio ? Promise.race([inicio, new Promise(r => { setTimeout(r, 1500); })]) : Promise.resolve());
