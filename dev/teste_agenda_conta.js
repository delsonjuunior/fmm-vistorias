// Provas da agenda do Google ligada pela conta da empresa: cada pessoa com a sua, em todos os aparelhos dela.
//   const Kg = await import('/dev/teste_agenda_conta.js'); await Kg.agendaConta(); await Kg.agendaFalhas(); await Kg.agendaContaTelas()
// Os aparelhos (bancada), a conta (nuvem_falsa.js) e o Google (google_rest.js) são de mentira.
import * as db from '../js/db.js';
import * as cfg from '../js/config.js';
import * as loc from '../js/local.js';
import * as N from '../js/nuvem.js';
import * as Sc from '../js/sinc.js';
import * as Lg from '../js/ligagoogle.js';
import * as Gg from '../js/gagenda.js';
import * as G from '../js/gestao.js';
import { bancada, serv, muda } from './teste_conta.js';
import { servidor } from './nuvem_falsa.js';
import { empresa } from './teste_conta_telas.js';
import { google, URLG, SENHA } from './teste_v45.js';
import { BASE } from './google_rest.js';

const caderno = () => { const Q = { certos: 0, erros: [] }; return [Q, (n, ok, d = '') => { if (ok) Q.certos++; else Q.erros.push(`${n}${d === '' ? '' : ` → ${typeof d === 'string' ? d : JSON.stringify(d)}`.slice(0, 700)}`); return ok; }]; };
const espera = ms => new Promise(r => setTimeout(r, ms)), qs = (s, r) => [...(r || document).querySelectorAll(s)], q1 = (s, r) => (r || document).querySelector(s), larg = () => document.documentElement.scrollWidth - document.documentElement.clientWidth;
const ate = async (f, ms = 5000) => { const t = Date.now(); while (Date.now() - t < ms) { try { const r = await f(); if (r) return r; } catch { /* ainda não */ } await espera(40); } return null; };
const vai = async (r, s = 'main') => { if (location.hash === r) { location.hash = '#/aparelho'; await espera(250); } q1('main')?.setAttribute('data-velha', ''); location.hash = r; await ate(() => q1('main:not([data-velha])') && q1(s)); await espera(120); };
const tela = () => q1('main')?.innerText || '', jan = () => qs('.modal').at(-1), bt = re => qs('main button, main a, main summary').find(b => re.test(b.innerText)), sobra = () => { const c = qs('main button:not(.i), main a, main h2, main .chip').filter(e => e.offsetParent && !e.closest('.ms-t,.sem-h,.sem-t,.copia-l,.et-s') && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline').map(e => e.innerText.trim().slice(0, 40)).filter(Boolean); return larg() > 0 || c.length ? [larg(), c] : null; };
const h = G.hojeISO(), mais = n => G.maisDias(h, n), t0 = (d, hr) => +new Date(`${d}T${hr}:00`), ANA = 'gestora@exemplo.com', BETO = 'beto@exemplo.com', MEET = /^https:\/\/meet\.google\.com\//;

// a mesa: a conta, os aparelhos e um Google para cada e-mail
export async function mesa() {
  const X = servidor(), real = window.fetch, donos = new Map(), mortos = new Set(), de = e => { if (!donos.has(e)) donos.set(e, google({ conta: e, nome: 'Empresa de Prova' })); return donos.get(e); };
  X.chaves = { id: 'x', segredo: 'y' }; X.pessoa(BETO, { nome: 'Beto Lima', eng: 'e2', tudo: true });
  window.fetch = (u, o) => { if (!String(u).startsWith(BASE)) return real(u, o); const a = String(o?.headers?.Authorization || '').slice(7), m = X.deQuem.get(a); if (!m || mortos.has(a)) return Promise.resolve(new Response(JSON.stringify({ error: { code: 401, message: 'Invalid Credentials', errors: [{ reason: 'authError' }] } }), { status: 401 })); const g = de(m); g.z.passes.add(a); return g.z.fetch(u, o); };
  const B = bancada(X); await B.abrir(); const passe = async () => (await loc.ler('gtok'))?.a;
  return { X, B, de, mortos, passe, eu: () => Gg.ler(cfg.ler()), sit: () => Lg.situacao(), async fechar() { await B.fechar(); window.fetch = real; } };
}
const reuniao = (id, x) => ({ ...G.tarefaNova({ tipo: 'Reunião', titulo: 'Apresentar a proposta', data: mais(4), hora: '10:00', clienteId: 't47-c1', quem: 'e1', ...x }), id, meio: 'meet' });

// ---------- ligar sozinha, os aparelhos da pessoa e as outras pessoas ----------
export async function agendaConta() {
  const [Q, ve] = caderno(), M = await mesa(), { X, B, de } = M, at = id => db.ler('atividades', id);
  try {
    // o celular da gestora: entrou, autorizou, ligou
    await B.no('cel', async () => {
      await empresa(); await B.entrar(ANA); const o = M.eu(), s = await M.sit(); ve('entrar liga a agenda sozinha', o.url === `conta:${ANA}` && o.conta === ANA && !!o.ag && !s.erro && s.nome === 'Empresa de Prova', [o, s.erro]); ve('avisa que ligou', /Agenda do Google ligada: gestora@exemplo\.com/.test(q1('.toast')?.innerText || ''), q1('.toast')?.innerText); ve('a agenda do app leva a marca', de(ANA).app?.id === o.ag && /fmm-agenda-do-app/.test(de(ANA).app.desc));
      await B.agenda(); ve('os compromissos vão', !!de(ANA).de('v-t47-s1') && !!de(ANA).de('v-t47-s2') && !!de(ANA).de('e-t47-s1'), de(ANA).evs.map(e => e.tags.app)); await B.sinc(); ve('a escolha vai para a conta', X.equipe.get(ANA).agenda.agenda?.ag === o.ag && !('senha' in X.equipe.get(ANA).agenda.agenda) && !('url' in X.equipe.get(ANA).agenda.agenda), X.equipe.get(ANA).agenda);
      const n = X.pedidos.length; await B.sinc(); ve('sem mudança, a escolha não vai de novo', !X.pedidos.slice(n).some(p => /fmm_minha/.test(p.nome || p.f || p.url || '')), X.pedidos.slice(n).map(p => p.nome || p.f || p.url));
      // a reunião pelo Meet nasce uma vez
      await db.gravar('atividades', reuniao('t47-r1')); await B.agenda(); ve('com a conta, a sala espera quem marcou pedir', !(await at('t47-r1')).link && !de(ANA).conto.salas && !!de(ANA).de('t-t47-r1')); await Lg.querSala('t47-r1'); await B.agenda(); ve('pedida, a sala nasce', MEET.test((await at('t47-r1')).link) && (await at('t47-r1')).sala === 'google' && de(ANA).conto.salas === 1, await at('t47-r1')); ve('no Google dela, sem o link repetido no texto', !/meet\.google/.test(de(ANA).de('t-t47-r1').o + de(ANA).de('t-t47-r1').l), de(ANA).de('t-t47-r1').o); await B.sinc();
      cfg.salvarGoogle({ ...M.eu(), tard: true, prazo: false, em: new Date().toISOString() }); await B.agenda(); await B.sinc(); ve('desligar os prazos tira do Google', !de(ANA).de('e-t47-s1'));
    });
    // o tablet dela: mesmas escolhas, mesma agenda, nada em dobro
    const antes = { ...de(ANA).conto }, ids = de(ANA).evs.map(e => e.id).sort().join();
    await B.no('tab', async () => {
      await B.entrar(ANA); const o = M.eu(); ve('o outro aparelho liga com as mesmas escolhas', o.ag === de(ANA).app.id && o.tard === true && o.prazo === false && o.conta === ANA, o); await B.agenda(); const c = de(ANA).conto; ve('nada em dobro', de(ANA).evs.map(e => e.id).sort().join() === ids && c.criar === antes.criar && c.salas === 1, [antes, c]); ve('o que já está igual não é regravado', c.mudar - antes.mudar <= 2, [antes.mudar, c.mudar]); ve('e termina sem o link repetido', !/meet\.google/.test(de(ANA).de('t-t47-r1').l)); const c2 = { ...c }; await B.agenda(); ve('depois fica quieto', c.mudar === c2.mudar && c.criar === c2.criar);
      ve('a sala continua no app', MEET.test((await at('t47-r1')).link)); await muda('servicos', 't47-s1', { hora: '11:00' }); await B.agenda(); await B.sinc(); ve('muda a hora no tablet: vai para o Google', de(ANA).de('v-t47-s1').a === t0(mais(2), '11:00'));
    });
    await B.no('cel', async () => { const c = { ...de(ANA).conto }; await B.sinc(); ve('o celular recebe a hora nova', (await db.ler('servicos', 't47-s1')).hora === '11:00'); await B.agenda(); ve('e não mexe no que já está certo', de(ANA).conto.mudar === c.mudar && de(ANA).de('v-t47-s1').a === t0(mais(2), '11:00') && !(await M.sit()).mud.length, [c, de(ANA).conto, (await M.sit()).mud]); });
    // a outra pessoa, que vê o trabalho de todos: a agenda dela, no e-mail dela
    await B.no('beto', async () => {
      await B.entrar(BETO); ve('cada pessoa com a sua agenda', M.eu().conta === BETO && M.eu().ag === de(BETO).app.id && !M.eu().tard, M.eu()); await B.agenda(); const e = de(BETO).de('t-t47-r1'); ve('vê o que a gestora marcou', !!de(BETO).de('v-t47-s1') && !!e, de(BETO).evs.map(x => x.tags.app)); ve('a reunião leva o link escrito, sem outra sala', !de(BETO).conto.salas && MEET.test(e.l) && /Link da reunião: https:\/\/meet\.google\.com/.test(e.o), [e.l, e.o]); ve('nenhum valor em dinheiro', !/R\$/.test(JSON.stringify(de(BETO).evs.map(x => [x.t, x.o, x.l]))));
      // arrasta no Google dele: chega na gestora
      const v = de(BETO).de('v-t47-s1'); v.setTime(new Date(t0(mais(3), '15:00')), new Date(t0(mais(3), '16:00'))); await B.agenda(); const s = await db.ler('servicos', 't47-s1'); ve('arrastar no Google muda o app dele', s.vistoria === mais(3) && s.hora === '15:00', [s.vistoria, s.hora]); await B.sinc();
    });
    await B.no('cel', async () => { await B.sinc(); await B.agenda(); ve('e chega no Google da gestora', de(ANA).de('v-t47-s1').a === t0(mais(3), '15:00') && !(await M.sit()).mud.length, (await M.sit()).mud); await Sc.pessoa(BETO, { nome: 'Beto Lima', eng: 'e2', tudo: false, ativo: true }); });
    await B.no('beto', async () => { await B.sinc(); await B.agenda(); ve('sem a autorização, some da agenda dele o que é dos outros', !de(BETO).de('v-t47-s1') && !de(BETO).de('t-t47-r1') && !!de(BETO).de('v-t47-s2'), de(BETO).evs.map(x => x.tags.app)); ve('e continua na da gestora', !!de(ANA).de('v-t47-s1') && !!de(ANA).de('t-t47-r1')); });
    // acesso retirado
    await B.no('cel', async () => { await Sc.pessoa(BETO, { nome: 'Beto Lima', eng: 'e2', tudo: false, ativo: false }); }); const nb = de(BETO).evs.length, ap = de(BETO).conto.apagar;
    await B.no('beto', async () => { await B.sinc().catch(() => {}); ve('acesso retirado: a agenda se desliga', !M.eu().url && (await Sc.situacao()).erro?.k === 'retirado', [M.eu().url, (await Sc.situacao()).erro]); await B.agenda(); ve('e nada é apagado no Google dele', de(BETO).evs.length === nb && de(BETO).conto.apagar === ap, [nb, de(BETO).evs.length]); });
    // sair e tirar os dados: o Google não entende como exclusão
    await B.no('tab', async () => { await B.sinc(); await B.agenda(); const n = de(ANA).evs.length, a = de(ANA).conto.apagar; await Sc.desligar({ apagar: true }); ve('sair tira os dados e desliga a agenda', !(await db.listar('servicos')).length && !M.eu().url); await B.agenda(); ve('o Google fica como estava', de(ANA).evs.length === n && de(ANA).conto.apagar === a, [n, de(ANA).evs.length]); });
    // quem prefere não ligar, e quem já usa o texto
    await B.no('outro', async () => { await B.entrar(ANA, { agenda: false }); ve('sem marcar a agenda, não liga', !M.eu().url && !(await N.temAgenda())); await Sc.desligar(); cfg.salvarGoogle({ ...Gg.PADRAO, url: URLG, senha: SENHA, conta: 'x@exemplo.com' }); await B.entrar(ANA); ve('não troca a ligação feita pelo texto', M.eu().url === URLG && (await N.temAgenda())); await Lg.ligarPelaConta((await Sc.situacao()).minha); ve('mas passa quando a pessoa pede', M.eu().url === `conta:${ANA}` && M.eu().ag === de(ANA).app.id && M.eu().prazo === false, M.eu());
      await Sc.desligar(); ve('sair sem tirar os dados: só a agenda da conta desliga', !M.eu().url && (await db.listar('servicos')).length > 0); cfg.salvarGoogle({ ...Gg.PADRAO, url: URLG, senha: SENHA }); await Sc.desligar(); ve('a do texto continua ligada', M.eu().url === URLG); });
  } finally { await M.fechar(); }
  return Q;
}

// ---------- quando algo dá errado ----------
export async function agendaFalhas() {
  const [Q, ve] = caderno(), M = await mesa(), { X, B, de, mortos } = M, erro = async () => (await M.sit()).erro;
  try {
    await B.no('cel', async () => {
      await empresa(); await B.entrar(ANA); await B.agenda(); const g = de(ANA), n = g.evs.length; ve('ligada', n === 4 && !(await erro()), [n, await erro()]);
      // o passe
      const p1 = await M.passe(); mortos.add(p1); await B.agenda(); ve('passe vencido: renova sem perguntar', !(await erro()) && (await M.passe()) !== p1, await erro()); await loc.gravar({ ...(await loc.ler('gtok')), ate: Date.now() - 1000 }); const p2 = await M.passe(); await B.agenda(); ve('uma hora depois: renova antes de usar', !(await erro()) && (await M.passe()) !== p2);
      X.chaves = {}; mortos.add(await M.passe()); await B.agenda(); ve('sem as chaves da empresa', (await erro())?.k === 'chaves' && /ID e o segredo/.test((await erro()).m), await erro()); X.chaves = { id: 'x', segredo: 'y' }; await B.agenda(); ve('guardadas as chaves, volta sozinha', !(await erro()), await erro());
      await loc.gravar({ ...(await loc.ler('gtok')), r: 'renova-velha' }); mortos.add(await M.passe()); await B.agenda(); ve('autorização retirada no Google', (await erro())?.k === 'agenda', await erro()); await loc.gravar({ ...(await loc.ler('gtok')), r: '' }); await B.agenda(); ve('sem renovação', (await erro())?.k === 'agenda' && /Entre de novo/.test((await erro()).m)); await loc.apagar('gtok'); await B.agenda(); ve('sem o passe', (await erro())?.k === 'entrar', await erro()); ve('nada se perde no Google', g.evs.length === n); await B.entrar(ANA); await B.agenda(); ve('entrar de novo resolve, na mesma agenda', !(await erro()) && g.evs.length === n && M.eu().ag === g.app.id && g.cals.size === 2, [await erro(), g.evs.length, g.cals.size]);
      // a pessoa desmarcou uma permissão na tela do Google
      g.z.erro = [403, 'insufficientPermissions', 'Request had insufficient authentication scopes.']; await B.agenda(); ve('permissão desmarcada', (await erro())?.k === 'permissao' && /marcadas todas/.test((await erro()).m), await erro()); g.z.erro = null;
      // o mesmo compromisso gravado por dois aparelhos ao mesmo tempo
      await db.gravar('servicos', { ...serv('t47-n1', { clienteId: 't47-c1', tipo: 'insp', etapa: 'fechado', vistoria: mais(6), hora: '08:00', resp: 'e1' }) }); g.z.antes = async p => { if (p.met !== 'POST') return; g.z.antes = null; const k = g.app.createEvent('de outro aparelho', new Date(t0(mais(6), '08:00')), new Date(t0(mais(6), '09:00')), {}); g.app.evs.delete(k.id); k.id = `${p.c.id}@google.com`; k.tags.app = `v-t47-n1|2020-01-01|${k.a}|${k.b}`; g.app.evs.set(k.id, k); }; await B.agenda(); const l = g.evs.filter(e => /^v-t47-n1\|/.test(e.tags.app)); ve('dois aparelhos ao mesmo tempo: um só', l.length === 1 && l[0].t !== 'de outro aparelho' && !(await erro()), [l.map(e => e.t), await erro()]);
      // tirado e marcado de novo: o código antigo fica preso no Google
      await muda('servicos', 't47-n1', { vistoria: '', hora: '' }); await B.agenda(); ve('desmarcou: sai do Google', !g.de('v-t47-n1')); await muda('servicos', 't47-n1', { vistoria: mais(7), hora: '08:00' }); await B.agenda(); ve('marcou de novo: volta', g.de('v-t47-n1')?.a === t0(mais(7), '08:00') && !(await erro()), await erro());
      // dia inteiro e hora marcada
      await muda('servicos', 't47-n1', { hora: '' }); await B.agenda(); ve('de hora marcada para o dia inteiro', g.de('v-t47-n1').dia === true, g.de('v-t47-n1')); await muda('servicos', 't47-n1', { hora: '13:30' }); await B.agenda(); ve('e de volta', g.de('v-t47-n1').dia === false && g.de('v-t47-n1').a === t0(mais(7), '13:30'));
      // em páginas
      g.z.pagina = 3; const c = { ...g.conto }; await B.agenda(); ve('lista em páginas: não repete nem recria', g.conto.criar === c.criar && g.conto.mudar === c.mudar && !(await M.sit()).sum.length, [c, g.conto, (await M.sit()).sum]); g.z.pagina = 0;
      // outra agenda: o que recusou e o local de trabalho ficam de fora
      const f = new g.Agenda('familia@group.calendar.google.com', 'Família', '#0b8043', false), hr = (d, a, b) => [new Date(t0(mais(d), a)), new Date(t0(mais(d), b))]; f.createEvent('Dentista', ...hr(2, '08:00', '09:00')); f.createEvent('Recusado', ...hr(2, '10:00', '11:00')).st = 'NO'; f.createEvent('Casa', ...hr(2, '08:00', '18:00')).tipo = 'workingLocation'; f.createEvent('Lembrete', ...hr(2, '12:00', '12:30')).tr = 'TRANSPARENT';
      const j = await Lg.conferir(M.eu()); ve('lista as agendas da pessoa', j.outras.some(x => x.nome === 'Família' && x.cor === '#0b8043' && !x.minha) && j.conta === ANA, j.outras); cfg.salvarGoogle({ ...M.eu(), ver: [{ id: f.id, nome: f.nm, cor: f.cor, quem: '' }], em: new Date().toISOString() }); await B.agenda(); const fr = (await M.sit()).fora.filter(x => x.c === f.id); ve('lê só o que interessa', fr.map(x => x.t).sort().join() === 'Dentista,Lembrete' && fr.find(x => x.t === 'Lembrete').livre === true, fr); g.cals.delete(f.id); await B.agenda(); ve('agenda que deixou de ser compartilhada não dá erro', !(await erro()) && !(await M.sit()).fora.some(x => x.c === f.id), await erro());
      // a agenda do app apagada no Google
      const velha = M.eu().ag, n2 = g.evs.length; g.cals.delete(velha); await B.agenda(); ve('agenda apagada lá: nasce outra, com tudo', M.eu().ag !== velha && M.eu().ag === g.app.id && g.evs.length === n2 && !(await erro()), [n2, g.evs.length, await erro()]);
    });
    // voltar com outro e-mail quando era só para ligar a agenda
    await B.no('troca', async () => { await B.entrar(ANA, { agenda: false }); let u; await N.entrar({ agenda: true, volta: '#/gestao/agenda/google', email: ANA, mesmo: true }, x => { u = x; }); ve('o Google já mostra o e-mail certo', new URL(u).searchParams.get('login_hint') === ANA); let m = ''; try { await N.voltar({ search: X.autorizar(u, { email: BETO }), hash: '' }); } catch (e) { m = e.message; } ve('outro e-mail não troca a pessoa', /escolha gestora@exemplo\.com/.test(m) && (await N.entrada()).email === ANA && !(await N.temAgenda()), m); });
    // outra pessoa entra no mesmo aparelho, sem passar por "Sair"
    await B.no('cel', async () => { ve('antes, a agenda da Ana', M.eu().conta === ANA); await N.sair(); await B.entrar(BETO); ve('outra pessoa no aparelho: a agenda é a dela', M.eu().conta === BETO && M.eu().ag === de(BETO).app?.id && !M.eu().ver.length, M.eu()); await N.sair(); await B.entrar(ANA, { agenda: false }); ve('sem autorizar, a do outro não fica', !M.eu().url, M.eu()); });
  } finally { await M.fechar(); }
  return Q;
}

// ---------- as telas: rodar com dev/mesa.js aberta ----------
export async function agendaContaTelas() {
  const [Q, ve] = caderno(), M = await mesa(), { X, B, de } = M, GG = '#/gestao/agenda/google', ok = () => ve(`cabe: ${tela().split('\n')[2] || ''}`, !sobra(), sobra()), erroDe = async (k, m) => { await Lg.guardar(s => { s.erro = { k, m, em: new Date().toISOString() }; }); await vai(GG); };
  try {
    await B.no('cel', async () => {
      await vai('#/aparelho'); await empresa(); await vai(GG); ve('sem conta: explica o caminho mais fácil', /Com a conta da empresa, é um toque/.test(tela()) && !!q1('#ggliga') && !q1('#ggconta')); ok();
      N.guardarConta({ url: 'https://provaprovaprovaprova.supabase.co', chave: 'sb_publishable_prova', nome: 'Empresa de Prova' }); await vai(GG); ve('conta no aparelho, sem entrar', /Entrar na conta da empresa/.test(tela()) && !!q1('details.mais summary') && !q1('details.mais').open && !q1('#ggconta'), tela().slice(0, 300)); ok(); q1('details.mais summary').click(); await espera(80); ve('o caminho pelo texto continua ali', !!q1('#ggliga') && q1('#ggliga').offsetParent !== null); ok();
      await B.entrar(ANA, { agenda: false }); await vai(GG); ve('entrou: um toque', !!q1('#ggconta') && tela().includes(ANA) && !/desliga uma hora depois/.test(tela()), tela().slice(0, 400)); ok(); await vai('#/conta'); ve('a tela da conta mostra que falta', /Ainda não está ligada neste aparelho/.test(q1('#ctma').innerText) && /Ligar a minha agenda/.test(q1('#ctma').innerText)); ok();
      X.chaves = {}; await Sc.guardar(s => { s.empresa = { ...s.empresa, agenda: false }; }); await vai(GG); ve('faltam as chaves: a gestora guarda', /Guardar agora/.test(tela())); ok(); await Sc.guardar(s => { s.empresa = { ...s.empresa, agenda: true }; }); X.chaves = { id: 'x', segredo: 'y' };
      // autorizou no Google: um toque e pronto
      const a = 'agenda-tela'; X.deQuem.set(a, ANA); await loc.gravar({ id: 'gtok', email: ANA, a, r: 'renova-boa', ate: Date.now() + 3500000 }); await vai(GG); q1('#ggconta').click(); await ate(() => q1('#ggag')); await espera(200); ve('ligou com um toque', M.eu().url === `conta:${ANA}` && /✓ Ligado/.test(tela()), [M.eu().url, tela().slice(0, 200)]); ok(); Lg.pausar(false); await Lg.sincronizar(); Lg.pausar(true); await vai(GG);
      ve('ligada: sem código e sem texto para trocar', !q1('#ggcod') && !q1('#ggtx') && !q1('#ggtx2') && !q1('#ggpassa') && /entre com o mesmo e-mail/.test(tela())); ve('os compromissos foram', de(ANA).evs.length === 4, de(ANA).evs.length); ve('diz para quem a gestora liberou', /já aparecem para quem a gestora liberou/.test(tela())); ok();
      // uma escolha feita aqui vai para a conta
      const tard = q1('#ggmanda [data-f="tard"]'); tard.click(); await espera(150); ve('a escolha fica com data', M.eu().tard === true && Date.now() - Date.parse(M.eu().em) < 5000, M.eu()); await B.sinc(); ve('e vai para a conta', X.equipe.get(ANA).agenda.agenda.tard === true, X.equipe.get(ANA).agenda);
      // outra agenda da pessoa
      new (de(ANA).Agenda)('familia@group.calendar.google.com', 'Família', '#0b8043', false); await vai(GG); q1('#ggli').click(); await ate(() => q1('[data-ver="familia@group.calendar.google.com"]')); ve('atualizar a lista traz a agenda nova', !!q1('[data-ver="familia@group.calendar.google.com"]') && M.eu().conta === ANA); q1('[data-ver="familia@group.calendar.google.com"]').click(); await espera(200); ve('e dá para marcar', M.eu().ver.length === 1); ok();
      // erros: cada um com o que fazer
      for (const [k, sel, re] of [['entrar', '#ggentra', /Entrar de novo com o Google/], ['agenda', '#ggentra', /Entrar de novo/], ['permissao', '#ggentra', /Entrar de novo/], ['chaves', 'a[href="#/conta"]', /Guardar as chaves/], ['api', 'a[href="#/conta/preparar"]', /Ver o passo 4/]]) { await erroDe(k, `Prova do erro ${k}.`); const b = qs(`main ${sel}`).find(x => re.test(x.innerText)); ve(`erro ${k}: mostra e resolve`, tela().includes(`Prova do erro ${k}.`) && !!b && !q1('#ggtx'), tela().slice(0, 300)); ok(); }
      await erroDe('rede', 'Sem internet agora.'); ve('erro que passa sozinho não pede nada', !q1('#ggentra') && !q1('#ggtx')); await Lg.guardar(s => { s.erro = null; });
      await vai('#/conta'); ve('a tela da conta mostra ligada', /Ligada a gestora@exemplo\.com/.test(q1('#ctma').innerText), q1('#ctma').innerText); ok(); q1('details.mais summary').click(); await espera(60); q1('#ctsaix').click(); await ate(() => jan()); ve('sair e tirar os dados avisa da agenda', /A agenda do Google se desliga deste aparelho, sem apagar/.test(jan().innerText), jan().innerText); [...jan().querySelectorAll('button')].find(b => /Cancelar/.test(b.innerText)).click(); await espera(150);
      // desligar só aqui
      await vai(GG); bt(/^Desligar$/).click(); await espera(60); q1('#ggdes').click(); await ate(() => jan()); jan().querySelector('.prim, .perigo').click(); await ate(() => q1('#ggconta')); ve('desligada, volta o botão de um toque', !M.eu().url && !!q1('#ggconta')); await B.sinc(); ve('e não se liga de novo sozinha', !M.eu().url); ok();
      // quem usa o texto pode passar para a conta
      cfg.salvarGoogle({ ...Gg.PADRAO, url: URLG, senha: SENHA, conta: 'x@exemplo.com' }); await vai(GG); ve('pelo texto: oferece passar', !!q1('#ggpassa') && !!q1('#ggcod') && /apague lá a antiga/.test(tela())); ok(); q1('#ggpassa').click(); await ate(() => M.eu().url.startsWith('conta:')); ve('passou', M.eu().url === `conta:${ANA}`);
    });
    // quem não é da gestão
    await B.no('beto', async () => { X.chaves = {}; await B.entrar(BETO, { agenda: false }); await vai(GG); ve('faltam as chaves: a pessoa sabe que depende da gestora', /A gestora ainda não guardou/.test(tela()) && !/Guardar agora/.test(tela())); ok(); const a = 'agenda-beto'; X.deQuem.set(a, BETO); await loc.gravar({ id: 'gtok', email: BETO, a, r: 'renova-boa', ate: Date.now() + 3500000 }); q1('#ggconta').click(); await ate(() => q1('#ggag')); await erroDe('chaves', 'Falta guardar na conta o ID e o segredo do Google.'); ve('erro das chaves: avisa quem é da gestão', /Avise quem é da gestão/.test(tela()) && ![...qs('main a.prim')].some(x => /Guardar as chaves/.test(x.innerText))); ok(); await vai('#/conta'); ve('a tela da conta de quem não é gestor', !!q1('#ctma') && !q1('#ctgg')); ok(); });
  } finally { await vai('#/aparelho'); await M.fechar(); }
  return Q;
}

// para ver as telas: deixa a conta de prova aberta na etapa pedida. Termina com await window.fimPalco()
export async function palco(etapa = 'ligada') {
  const M = await mesa(), { X, B } = M; window.fimPalco = async () => { await vai('#/aparelho'); await M.fechar(); delete window.fimPalco; }; window.palcoM = M; await vai('#/aparelho'); await empresa(); await B.entrar(ANA, { agenda: false });
  if (etapa !== 'entrou') { const a = 'agenda-tela'; X.deQuem.set(a, ANA); new (M.de(ANA).Agenda)('familia@group.calendar.google.com', 'Família', '#0b8043', false); await loc.gravar({ id: 'gtok', email: ANA, a, r: 'renova-boa', ate: Date.now() + 3500000 }); await Lg.ligarPelaConta({}); await B.agenda(); await B.sinc(); }
  if (etapa === 'beto') { await B.no('beto', async () => { X.pessoa(BETO, { tudo: true }); await B.entrar(BETO); await B.agenda(); }); } return etapa;
}

// ---------- o tutorial em cada situação da conta: todos os passos aparecem em alguma delas ----------
export async function contaTour() {
  const [Q, ve] = caderno(), Y = await import('./teste_tour.js'), Tour = await import('../js/tour.js'), { TUT } = await import('../js/tutoriais.js'), M = await mesa(), { B } = M, falta = {}, st = document.createElement('style'); st.textContent = '.tour *{transition:none!important}'; document.head.append(st); Tour.pausar();
  const passa = async (k, r, estado) => { if (location.hash === r) await vai('#/aparelho'); const x = await Y.umaTela(k, r, { espera: 90, tela: 260 }); ve(`${estado}: abre no lugar certo`, x.tela === k && x.n > 0 && !x.out.length, x); falta[k] = (falta[k] || TUT[k].p.map(p => p[1])).filter(t => x.faltam.includes(t)); };
  try {
    await B.no('cel', async () => {
      await vai('#/aparelho'); await empresa(); await passa('conta', '#/conta', 'sem conta'); await passa('conta-preparar', '#/conta/preparar', 'preparar'); await passa('empresa', '#/empresa', 'empresa'); N.guardarConta({ url: 'https://provaprovaprovaprova.supabase.co', chave: 'sb_publishable_prova', nome: 'Empresa de Prova' }); await passa('conta', '#/conta', 'para entrar');
      await B.entrar(ANA, { agenda: false }); await Sc.guardar(s => { s.conf = [{ k: 'servicos/t47-s1', g: 'servicos', i: 't47-s1', q: BETO, t: 'campo', c: 'titulo', m: 'Um', o: 'Outro', f: 'm', d: { id: 't47-s1', titulo: 'Um' }, em: new Date().toISOString() }]; }); await passa('conta', '#/conta', 'ligada'); await passa('agenda-google', '#/gestao/agenda/google', 'um toque');
      await vai('#/empresa/equipe'); q1('main [data-g] summary').click(); await espera(80); ve('equipe: o e-mail tem explicação', Tour.passosNaTela('emp-equipe').some(p => p[1] === 'E-mail da pessoa'));
    });
    ve('conta: todos os passos aparecem', !falta.conta.length, falta.conta); ve('preparar: todos os passos aparecem', !falta['conta-preparar'].length, falta['conta-preparar']); ve('empresa: a conta aparece', !falta.empresa.includes('Conta da empresa'), falta.empresa); ve('agenda: um toque aparece', !falta['agenda-google'].includes('Ligar com um toque'), falta['agenda-google']);
  } finally { st.remove(); await vai('#/aparelho'); await M.fechar(); }
  return Q;
}
