// A entrada: o que aparece antes do app no aparelho que já conhece a conta. Senha, primeiro acesso pelo convite, de quem são os dados que já estavam aqui e o aviso de quem está com o acesso fechado.
// Quem decide se o app abre é porteiro.js. Aqui ficam só as telas.
import * as N from './nuvem.js';
import * as Po from './porteiro.js';
import { ESPACO, donoDe, irPara, oQueTem } from './espaco.js';
import { acesso } from './acesso.js';
import { nomesF, resumoF } from './funcoes.js';
import { esc } from './campos.js';
import { plural, listaTxt } from './analise.js';
import { linkZap } from './clientes.js';
import { dataBR, hojeISO } from './gestao.js';
import { copiaRapida } from './telacopia.js';
import { avisoInstalar, avisoVersao } from './aparelho.js';

let C = null, est = null, cv = null, quem = '';   // cv: o convite do link. quem: o login já digitado, para não pedir de novo
export const lembrarQuem = l => { quem = l; };   // a preparação da conta já sabe quem vai criar a senha
const q = s => C.app.querySelector(s), LOGO = '<img class="ent-l" src="assets/fmm-logo-completo-terracota.svg" alt="FMM Engenharia">';
const pagina = (corpo, comeco) => { C.app.innerHTML = `<main class="ent"><div class="ent-c">${avisoVersao()}${LOGO}${comeco ? avisoInstalar() : ''}${corpo}</div></main>`; scrollTo(0, 0); };   // comeco: antes de entrar, o iPhone pede para instalar
const senhaIn = (id, rot, auto) => `<label class="fld"><span>${rot}</span><span class="ent-s"><input id="${id}" type="password" autocomplete="${auto}" autocapitalize="none" spellcheck="false" enterkeyhint="go"><button type="button" data-ver="${id}" aria-pressed="false">Mostrar</button></span></label>`;
const quemIn = (rot, v) => `<label class="fld"><span>${rot}</span><input id="enq" name="username" type="text" inputmode="email" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" value="${esc(v)}"></label>`;
const msg = e => ({ rede: 'Sem internet agora. Para entrar, o aparelho precisa estar conectado.', endereco: 'A conta não respondeu. Confira a internet e tente de novo.', demora: 'A conta demorou para responder. Tente de novo.', servidor: 'A conta está com um problema no momento. Tente de novo daqui a pouco.', limite: 'Foram muitas tentativas. Espere alguns minutos e tente de novo.' }[e?.k] || e?.message || 'Não deu certo agora. Tente de novo.');
const erro = t => { const a = q('[data-er]'); if (a) a.innerHTML = t ? `<p class="aviso">${esc(t)}</p>` : ''; };
const conta = () => (N.daCasa() ? N.conta() : cv?.conta || N.conta());
function ligarPartes() {
  C.app.querySelectorAll('[data-ver]').forEach(b => { b.onclick = () => { const i = q(`#${b.dataset.ver}`), v = i.type === 'password'; i.type = v ? 'text' : 'password'; b.textContent = v ? 'Esconder' : 'Mostrar'; b.setAttribute('aria-pressed', v); i.focus(); }; });
  C.app.querySelectorAll('input').forEach(i => i.addEventListener('input', () => erro('')));
  const l = q('#enq'); if (l) l.addEventListener('change', () => { const v = l.value.trim(); l.value = /^[\d.\-/\s]+$/.test(v) && [11, 14].includes(v.replace(/\D/g, '').length) ? C.mascaraDoc(v) : v; });
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) [...C.app.querySelectorAll('form input')].find(i => !i.value)?.focus();
}
// um formulário por vez: o botão espera a resposta, e o erro aparece acima dele
function enviar(ocupado, f) {
  const fo = q('form'), b = fo.querySelector('.prim'), t = b.textContent; fo.onsubmit = async ev => {
    ev.preventDefault(); if (b.disabled) return; erro(''); b.disabled = true; b.textContent = ocupado;
    try { if (await f() === true) return; } catch (e) { if (!e.k) console.error(e); erro(msg(e)); } if (b.isConnected) { b.disabled = false; b.textContent = t; }
  };
}

// p: o endereço da tela, em pedaços
export async function telaEntrar(ctx, e, p) {
  C = ctx; est = e; const arg = p[0] === 'entrar' ? p[1] || '' : ''; cv = arg && arg !== 'primeiro' ? N.lerConvite(arg) : null;
  if (e.k === 'aberto') return comOutro(arg); if (arg && !(cv && !cv.codigo)) return primeiro(arg !== 'primeiro' && !cv ? 'O link chegou cortado. Copie de novo, do começo ao fim, ou digite o código do convite.' : '');
  if (cv) return senha(); if (e.k === 'livre') return primeiro(); return e.k === 'entrar' ? senha() : fechado();
}

// ---------- e-mail ou CPF, e a senha ----------
function senha() {
  const a = est.a, c = conta(), n = c?.nome || a?.empresa?.nome || '';
  pagina(`<h1>${a ? 'Entre de novo' : 'Entrar'}</h1>${est.m && !cv ? `<p class="aviso neutro">${esc(est.m)}</p>` : n ? `<p class="mini">${esc(n)}</p>` : ''}
    <form class="form">${quemIn('E-mail, CPF ou CNPJ', quem || a?.email || '')}${senhaIn('ens', 'Senha', 'current-password')}<div data-er role="alert"></div><button class="btn prim grande">Entrar</button></form>
    <a class="btn sec grande" href="#/entrar/primeiro">Primeiro acesso</a><button type="button" class="btn link" id="enx">Esqueci a senha</button><div id="enm"></div>`, true);
  ligarPartes(); enviar('Entrando…', async () => { const l = q('#enq').value.trim(), s = q('#ens').value; quem = l; if (!l || !s) return void erro(l ? 'Escreva a senha.' : 'Escreva o seu e-mail ou CPF.'); return chegou(await N.entrarCom(l, s, conta())); });
  q('#enx').onclick = () => C.modal('<h2>Esqueci a senha</h2><p>Peça a quem cuida dos usuários da sua empresa. A pessoa abre <b>Usuários</b>, toca no seu nome e em <b>Criar um código para senha nova</b>. Você recebe o código e cria outra senha.</p><p class="mini">Os seus dados não se perdem.</p>', [{ t: 'Entendi', prim: true, f: () => {} }]);
  mais();
}
// o que já havia no aparelho antes de alguém entrar, e a saída de quem abriu um convite por engano
async function mais() {
  const cx = q('#enm'), l = []; if (!donoDe('')) { const t = contar(await oQueTem('').catch(() => ({}))); if (t) l.push(`<div class="ent-m"><p><b>Este aparelho já tem dados sem login:</b> ${t}. Eles continuam guardados. Quando você entrar pela primeira vez, o app pergunta se são seus.</p><button type="button" class="btn sec" id="encp">Fazer uma cópia deles</button></div>`); }
  if (localStorage.getItem('fmm-preparo') && !cv) l.push('<a class="btn link" href="#/conta/preparar">Voltar à preparação da conta</a>'); if (Po.podeDesistir()) l.push('<button type="button" class="btn link" id="ensem">Usar o app sem a conta neste aparelho</button>');
  if (!cx.isConnected) return; cx.innerHTML = l.join('');
  if (q('#encp')) q('#encp').onclick = () => { if (ESPACO === '') return copiaRapida(C); irPara(''); return location.reload(); };   // a cópia lê o espaço aberto
  if (q('#ensem')) q('#ensem').onclick = () => C.confirmar('Usar o app sem a conta neste aparelho? Para entrar depois, você vai precisar do link do convite.', 'Usar sem a conta', () => Po.desistir());
}

// ---------- primeiro acesso: o convite, o que foi liberado e a senha ----------
function primeiro(m = '') {
  const c = conta();
  pagina(`<h1>Primeiro acesso</h1><p class="mini">${c?.nome ? `${esc(c.nome)}. ` : ''}Use o e-mail ou o CPF que a gestão cadastrou.</p>
    <form class="form">${quemIn('Seu e-mail ou CPF', quem)}<label class="fld"><span>${c ? 'Código do convite' : 'Link do convite'}</span><input id="enc" type="text" autocomplete="one-time-code" autocapitalize="characters" autocorrect="off" spellcheck="false" value="${esc(N.verCodigo(cv?.codigo))}" placeholder="${c ? 'ABCD-2345' : 'https://…'}"></label><div data-er role="alert"></div><button class="btn prim grande">Continuar</button></form>
    ${c ? '<a class="btn sec grande" href="#/entrar">Já tenho senha</a>' : '<p class="mini">O convite chega por WhatsApp ou e-mail. Se o link abrir fora do app, copie e cole aqui.</p><a class="btn link" href="#/conta">Voltar</a>'}`, true);
  ligarPartes(); erro(m); enviar('Conferindo…', async () => {
    const l = q('#enq').value.trim(), x = N.lerConvite(q('#enc').value); quem = l; if (!l) return void erro('Escreva o seu e-mail ou CPF.'); if (!x) return void erro(q('#enc').value.trim() ? 'Confira o código: são 8 letras e números, como ABCD-2345.' : 'Falta o código do convite.');
    if (x.conta && !N.daCasa()) cv = x; else cv = { ...cv, codigo: x.codigo }; if (!conta()) return void erro('Este aparelho ainda não conhece a conta da empresa. Cole o link completo do convite.'); if (!cv.codigo) { senha(); return true; }
    criar(l, cv.codigo, await N.conferirCodigo(l, cv.codigo, conta())); return true;
  });
}
function criar(l, codigo, x) {
  const e = x.eu, n = String(x.nome || '').trim().split(/\s+/)[0], r = resumoF(e.funcoes || [], x.limite), so = e.geral ? 'Tudo, mais os usuários e as empresas clientes.' : e.gestao ? 'Tudo o que a empresa tem, mais os usuários dela.' : '';
  pagina(`<h1>Olá${n ? `, ${esc(n)}` : ''}</h1><section class="ent-r"><p><b>${esc(x.empresa)}</b> liberou o seu acesso${e.ate ? ` até ${dataBR(e.ate)}` : ''}.</p>${so ? `<p>${so}</p>` : `<dl>${r.pode.map(([t, f]) => `<div><dt>${esc(t)}</dt><dd>${esc(nomesF(f))}</dd></div>`).join('')}</dl>`}</section>
    <form class="form"><p>Agora crie a sua senha. Só você fica sabendo qual é.</p><input class="ent-u" name="username" autocomplete="username" value="${esc(l)}" readonly tabindex="-1" aria-hidden="true">${senhaIn('en1', 'Senha nova', 'new-password')}${senhaIn('en2', 'Repita a senha', 'new-password')}<p class="mini">Pelo menos 8 letras, números ou símbolos.</p><div data-er role="alert"></div><button class="btn prim grande">Criar a senha e entrar</button></form>`);
  ligarPartes(); enviar('Criando…', async () => { const a = q('#en1').value, f = N.senhaFraca(a, l, x.nome); if (f) return void erro(f); if (a !== q('#en2').value) return void erro('As duas senhas estão diferentes.'); return chegou(await N.criarSenha(x.porta, codigo, a, conta())); });
}

// ---------- entrou: de quem são os dados que já estavam aqui? ----------
const NOMES = { vistorias: ['laudo ou vistoria', 'laudos e vistorias'], clientes: ['cliente', 'clientes'], servicos: ['serviço', 'serviços'], lancamentos: ['lançamento', 'lançamentos'], atividades: ['tarefa', 'tarefas'], demandas: ['demanda', 'demandas'], visitas: ['visita', 'visitas'] };
export const contar = t => listaTxt([...Object.keys(NOMES).filter(k => t[k]).map(k => plural(t[k], ...NOMES[k])), ...(t.empresa ? ['os dados da empresa'] : [])]);
async function chegou(s) { await Po.entrou(s, perguntar, { c: conta() }); return true; }
const perguntar = (t, e, a) => new Promise(ok => {
  pagina(`<h1>Estes dados são seus?</h1><p>${e.uid ? `Este aparelho guarda dados de outra conta${e.empresa ? `, da ${esc(e.empresa)}` : ''}${e.nome ? ` (${esc(e.nome)})` : ''}` : 'Este aparelho já foi usado sem login. Ele guarda'}: <b>${contar(t)}</b>.</p>
    <p class="mini">Se forem, eles abrem com o seu acesso, e o cadastro e a gestão vão para a conta da ${esc(a.empresa?.nome || 'empresa')}. Os laudos e as fotos ficam só neste aparelho.</p>
    <button type="button" class="btn prim grande" id="ensim">Sim, são meus</button><button type="button" class="btn sec grande" id="ennao">Não são meus</button><p class="mini">Se não forem, continuam guardados aqui, fora do seu acesso.</p>`);
  const vai = v => { C.app.querySelectorAll('button').forEach(b => { b.disabled = true; }); ok(v); }; q('#ensim').onclick = () => vai(true); q('#ennao').onclick = () => vai(false);
});

// ---------- o acesso está fechado ----------
const FECHOU = {
  venceu: a => [`O seu acesso venceu${a?.ate && a.ate < hojeISO() ? ` em ${dataBR(a.ate)}` : ''}`, 'Nada foi apagado. Os dados voltam a abrir quando o acesso for renovado.', 'O meu acesso ao app venceu. Pode renovar?'],
  suspensa: a => [`O acesso da ${esc(a?.empresa?.nome || 'empresa')} está suspenso`, 'Nada foi apagado. Os dados voltam a abrir quando o acesso for liberado.', 'O acesso da empresa ao app está suspenso. Pode ver?'],
  retirado: () => ['O seu acesso foi bloqueado', 'Os laudos feitos neste aparelho continuam guardados nele.', 'O meu acesso ao app foi bloqueado. Pode ver?'],
  longe: () => ['Falta conferir o seu acesso', 'Este aparelho está há mais de 30 dias sem falar com a conta. Ligue a internet e toque em "Conferir agora".', ''],
};
function fechado() {
  const a = est.a || acesso(), f = a?.fala, [t, s, z] = (FECHOU[est.k] || FECHOU.longe)(a), zap = z && linkZap(f?.telefone, `Olá! ${z}`);
  pagina(`<h1>${t}</h1><p>${s}</p>${z && f?.nome ? `<section class="ent-r"><p>Fale com <b>${esc(f.nome)}</b>${[f.telefone, f.email].filter(Boolean).length ? `: ${esc([f.telefone, f.email].filter(Boolean).join(' · '))}` : ''}.</p>${zap ? `<a class="btn sec" href="${esc(zap)}" target="_blank" rel="noopener">Mandar pelo WhatsApp</a>` : f.email ? `<a class="btn sec" href="mailto:${encodeURIComponent(f.email)}?body=${encodeURIComponent(`Olá! ${z}`)}">Mandar um e-mail</a>` : ''}</section>` : ''}
    <form><div data-er role="alert"></div><button class="btn prim grande">Conferir agora</button></form>${Po.podeCopiar(est) ? '<button type="button" class="btn sec grande" id="encp">Fazer uma cópia dos meus dados</button>' : ''}<button type="button" class="btn link" id="ensai">Entrar com outro usuário</button>${a?.nome ? `<p class="mini">Aberto como ${esc(a.nome)}</p>` : ''}`);
  const ver = async () => { const n = await Po.conferir(); if (Po.passa(n)) { location.reload(); return true; } if (n.k !== est.k) { est = n; return n.k === 'entrar' ? senha() : fechado(); } return n; };
  enviar('Conferindo…', async () => { const r = await ver(); if (r === true) return true; if (r?.k) erro(est.k === 'longe' ? 'A conta ainda não respondeu. Tente de novo.' : 'Conferido agora: o acesso continua fechado.'); return false; });
  q('#ensai').onclick = () => C.confirmar('Sair deste usuário? Os dados dele ficam guardados neste aparelho e abrem de novo quando ele entrar.', 'Sair', () => Po.sair()); if (q('#encp')) q('#encp').onclick = () => copiaRapida(C);
  if (navigator.onLine !== false) ver().catch(() => {});   // pode ter sido renovado enquanto o app estava fechado
}
// convite aberto num aparelho em que outra pessoa já está
function comOutro(arg) {
  const a = acesso(); if (!arg || arg === 'primeiro' || !a) { location.hash = '#/'; return; }
  pagina(`<h1>Este aparelho está com ${esc(a.nome || a.email)}</h1><p>Para usar o convite, é preciso sair deste usuário. Os dados dele ficam guardados aqui e abrem de novo quando ele entrar.</p><button type="button" class="btn prim grande" id="ensai">Sair e usar o convite</button><a class="btn sec grande" href="#/">Continuar como ${esc((a.nome || a.email).split(/\s+/)[0])}</a>`);
  q('#ensai').onclick = async ev => { ev.target.disabled = true; await Po.sair(`#/entrar/${arg}`); };
}
