// Tela "Google Agenda": cada pessoa liga a própria conta, escolhe o que vai e o que aparece, e resolve o que mudou lá. As regras ficam em gagenda.js; a conversa, em ligagoogle.js.
import * as db from './db.js';
import * as cfg from './config.js';
import * as G from './gestao.js';
import * as R from './clientes.js';
import * as Ag from './agenda.js';
import * as Gg from './gagenda.js';
import * as Lg from './ligagoogle.js';
import * as N from './nuvem.js';
import * as Sc from './sinc.js';
import { acesso } from './acesso.js';
import { textoGoogle, VERSAO_TEXTO } from './roteirogoogle.js';
import { plural } from './analise.js';
import { esc, chave, ligarCampos } from './campos.js';
import { ico } from './icones.js';
import { copiar } from './receber.js';
import { nesta, refazer } from './guarda.js';
import { janelaMensagem, destinos, ola } from './cobrar.js';

const { cheio } = R, DIAS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
const dm = d => G.dataBR(d).slice(0, 5), hora = x => (x.hora ? ` às ${Ag.falaHora(x.hora)}` : ''), nomeDia = d => `${DIAS[new Date(`${d}T12:00`).getDay()]}, ${+d.slice(8)} de ${G.MESES[+d.slice(5, 7) - 1]}`;
export const INFO_GOOGLE = {
  gqualquer: ['Por que "Qualquer pessoa"?', 'O app não usa o seu login do Google. Quem abre a porta é a senha que está dentro do texto que você colou.\n- Com o endereço e sem a senha, nada é mostrado e nada é gravado.\n- A senha fica no texto, na sua conta, e no app. Não mande o texto nem o código de ligação para ninguém de fora.\n- Para trocar a senha ou fechar a porta, use "Desligar" no app e apague o projeto em script.google.com.'],
  gaviso: ['O aviso "app não verificado"', 'O Google mostra esse aviso para todo texto que não passou pela análise dele. Aqui, o "app" é o texto que você mesmo acabou de colar, e ele roda só na sua conta.\n- Toque em "Avançado" e depois em "Acessar" com o nome do projeto.\n- Confira a lista de permissões: ele pede para ver e editar as suas agendas. Toque em "Permitir".\n- Se aparecer outro pedido, como e-mail ou arquivos, não continue: o texto não é o do app.'],
  gcel: ['Não aparece no Google Agenda do celular?', 'O app do Google às vezes não mostra uma agenda nova sozinho.\n- Abra o Google Agenda no celular e toque no menu, no alto.\n- Desça até o nome da agenda e marque a caixa ao lado. Se ela não estiver na lista, toque em "Configurações" e em "Mostrar mais".\n- Em "Configurações", toque na agenda e ligue "Sincronização".'],
  gsala: ['A sala do Google Meet sozinha', 'Para a sala nascer junto com a reunião marcada no app, o projeto que está no Google precisa de um serviço a mais. Sem ele, tudo funciona, e você cria a sala com um toque.\n- No computador, em script.google.com, abra o projeto do app.\n- Ao lado de "Serviços", toque em +. Escolha "Google Calendar API" e toque em "Adicionar".\n- Toque em "Implantar" e em "Gerenciar implantações". No lápis, escolha "Nova versão" e "Implantar".\n- Aqui, toque em "Atualizar agora".'],
  gvai: ['O que vai para o Google', 'Vai só o que ajuda a chegar no compromisso: tipo do serviço, nome do cliente, endereço, telefone, data e hora.\n- Laudos, fotos, propostas e valores não vão.\n- O app grava em uma agenda só dele, criada na sua conta. Nas outras, ele só lê, e só as que você marcar.\n- O aparelho fala direto com a sua conta. Não há servidor no meio.'],
};

// ---------- código para ligar outro aparelho ----------
const PRE = 'FMM-AGENDA:', b64 = s => btoa(String.fromCharCode(...new TextEncoder().encode(s))), de64 = s => new TextDecoder().decode(Uint8Array.from(atob(s), c => c.charCodeAt(0)));
export const codigo = E => PRE + b64(JSON.stringify(Gg.ler(E)));
export function lerCodigo(t) { const m = /FMM-AGENDA:([A-Za-z0-9+/=]+)/.exec(String(t ?? '').replace(/\s+/g, '')); if (!m) return null; try { const o = JSON.parse(de64(m[1])); return Gg.lerEndereco(o.url).url && cheio(o.senha) ? { ...Gg.PADRAO, ...o } : null; } catch { return null; } }

let C = null, st = null, testando = '', eu = null, minha = null;   // eu: quem entrou neste aparelho, se há login. minha: as escolhas que a pessoa já fez em outro aparelho
const gravar = f => { const o = Gg.ler(cfg.ler()); f(o); if (Lg.pelaConta()) { o.em = new Date().toISOString(); Sc.logo(2500); } cfg.salvarGoogle(o); return cfg.ler(); };   // pela conta, as escolhas acompanham a pessoa nos outros aparelhos
const texto = E => textoGoogle({ senha: E.google.senha, nome: cheio(E.nome) ? E.nome.trim() : 'Agenda do app' });
async function copiarTexto() { let E = cfg.ler(); if (!E.google?.senha) E = gravar(o => { o.senha = Gg.novaSenha(); }); await copiar(C, texto(E), 'Texto copiado. Agora cole no Google.'); }

// ---------- a linha de situação e os avisos, usados na semana, no mês e na lista ----------
const NOVO = 'https://script.google.com/home';
export const faz = em => { const d = G.iso(new Date(em)), h = G.hojeISO(), t = new Date(em).toTimeString().slice(0, 5); return d === h ? `às ${Ag.falaHora(t)}` : d === G.maisDias(h, -1) ? `ontem, às ${Ag.falaHora(t)}` : `em ${dm(d)}`; };
export function linhaSituacao(E, s) {
  if (!Gg.ligado(E)) return `<a class="gg-l" href="#/gestao/agenda/google"><i>${ico('agenda', 1.8)}</i><span>Ligar ao Google Agenda</span><em aria-hidden="true">›</em></a>`;
  const [cl, t] = Lg.ocupado() ? ['', 'Falando com o Google Agenda…'] : s.erro ? [s.erro.k === 'rede' ? '' : 'at', s.erro.k === 'rede' ? 'Google Agenda: envia quando a internet voltar' : 'Google Agenda: precisa de atenção'] : s.em ? ['ok', `Google Agenda em dia, ${faz(s.em)}`] : ['', 'Google Agenda: começa em instantes'];
  return `<a class="gg-l ${cl}" href="#/gestao/agenda/google"><i>${ico('agenda', 1.8)}</i><span>${cl === 'at' ? '⚠ ' : ''}${esc(t)}</span><em aria-hidden="true">›</em></a>`;
}
// o que mudou no Google e o que foi apagado lá: a pessoa decide. D: dados da gestão
export function avisosGoogle(D, E, s) {
  if (!Gg.ligado(E)) return ''; const l = Gg.compromissos(D, E), mud = s.mud.filter(m => Gg.dono(D, m.i).o).slice(-3), sum = s.sum.map(i => l.find(x => x.i === i)).filter(Boolean).slice(0, 3);
  return mud.map(m => `<div class="aviso bom acao" role="status"><span>✓ <b>${esc(m.t)}</b> mudou ${m.outro ? 'em outro aparelho' : 'no Google Agenda'}: era ${dm(m.de.data)}${hora(m.de)}, agora é ${dm(m.para.data)}${hora(m.para)}.${m.i.startsWith('v-') ? ' O cliente ainda não sabe da mudança.' : ''}</span>${m.i.startsWith('v-') ? `<button type="button" class="btn prim mini-btn" data-ggav="${esc(m.i)}">Avisar o cliente</button>` : ''}<button type="button" class="btn sec mini-btn" data-ggde="${esc(m.i)}">Desfazer</button><button type="button" class="btn sec mini-btn" data-ggok="${esc(m.i)}">Certo</button></div>`).join('')
    + sum.map(x => `<div class="aviso acao"><span>⚠ <b>${esc(x.t)}</b>, ${dm(x.data)}${hora(x)}, foi apagado no Google Agenda. O que fazer aqui?</span>${Gg.podeTirar(x.i) ? `<button type="button" class="btn sec mini-btn" data-ggti="${esc(x.i)}">${x.i.startsWith('v-') ? 'Tirar a data' : 'Excluir a tarefa'}</button>` : `<button type="button" class="btn sec mini-btn" data-ggso="${esc(x.i)}">Deixar só no app</button>`}<button type="button" class="btn prim mini-btn" data-ggpo="${esc(x.i)}">Pôr de novo lá</button></div>`).join('');
}
export function ligarAvisos(ctx, D, cx, re) {
  C = ctx; const l = sel => cx.querySelectorAll(`[data-${sel}]`), no = (sel, f) => l(sel).forEach(b => { b.onclick = async () => { b.disabled = true; await f(b.dataset[sel]); re(); }; });
  no('ggok', i => Lg.guardar(s => { s.mud = s.mud.filter(m => m.i !== i); }));
  no('ggde', async i => { const m = (await Lg.situacao()).mud.find(x => x.i === i), a = m && Gg.voltarAtras(D, i, m.antes); if (a) await db.gravar(a.loja, a.o); await Lg.guardar(s => { s.mud = s.mud.filter(x => x.i !== i); }); C.toast('Voltou para o horário de antes. O Google Agenda acompanha.', 4000); });
  no('ggpo', async i => { await Lg.guardar(s => { delete s.env[i]; s.sum = s.sum.filter(x => x !== i); }); Lg.logo(300); C.toast('O app põe de novo no Google Agenda.', 3500); });
  no('ggso', i => Lg.guardar(s => { s.sum = s.sum.filter(x => x !== i); }));
  no('ggti', async i => { const { loja, o } = Gg.dono(D, i); if (!o) return; const antes = structuredClone(o); if (loja === 'atividades') await db.excluir(loja, o.id); else { o.vistoria = ''; o.hora = ''; await db.gravar(loja, o); } await Lg.guardar(s => { s.sum = s.sum.filter(x => x !== i); });
    C.toast(loja === 'atividades' ? 'Tarefa excluída.' : 'A vistoria ficou sem data.', 6000, { t: 'Desfazer', f: async () => { await db.gravar(loja, antes); await Lg.guardar(s => { delete s.env[i]; }); re(); } }); });
  l('ggav').forEach(b => { b.onclick = async () => { const s = await Lg.situacao(), m = s.mud.find(x => x.i === b.dataset.ggav), sv = Gg.dono(D, m.i).o, c = D.clientes.find(x => x.id === sv?.clienteId), E = cfg.ler(), q = G.ehVisita(sv.tipo) ? 'visita' : 'vistoria', mesmoDia = m.de.data === m.para.data; let foi = false;   // só some da tela depois de copiar ou enviar
    janelaMensagem(C, { t: 'Avisar a mudança', sub: [c && R.nomeCli(c), nomeDia(m.para.data)].filter(Boolean).join('\u00A0· '), c, ds: destinos(c, 'visita'), assunto: `Nova data da ${q}: ${E.nome}`, texto: k => `${ola(k, c)} Tudo bem?\n\nPreciso ajustar a ${q} ${mesmoDia ? `de ${nomeDia(m.de.data)}: em vez das ${Ag.falaHora(m.de.hora || '08:00')}, seria às ${Ag.falaHora(m.para.hora || '08:00')}` : `que estava marcada para ${nomeDia(m.de.data)}${hora(m.de)}. A nova data seria ${nomeDia(m.para.data)}${hora(m.para)}`}.\n\nEsse horário funciona para você? Se não der, me diga qual é o melhor.\n\n${E.nome}`, anotar: () => { foi = true; }, fim: async () => { if (foi) await Lg.guardar(x => { x.mud = x.mud.filter(y => y.i !== m.i); }); re(); } }); }; });
}
// o que veio do Google Agenda: aqui só se vê. O que foi criado direto na agenda do app pode virar tarefa
export function janelaGoogle(ctx, e, re) {
  const rota = cheio(e.local) && !/^https?:/.test(e.local.trim()) && R.linkRota({ endereco: e.local }), de = e.hora ? e.hora.split(':').reduce((a, n) => a * 60 + +n, 0) : 0, l = [['Quando', `${nomeDia(e.data)}${e.hora ? `, das ${Ag.falaHora(de)} às ${Ag.falaHora(Math.min(1439, de + (e.min || 60)))}` : ''}`.replace(/^./, x => x.toUpperCase())], ['Agenda', e.s], ['Local', e.local]].filter(x => cheio(x[1]));
  ctx.modal(`<h2>${esc(e.t)}</h2><dl class="dia-f">${l.map(([r, v]) => `<div><dt>${r}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl><div class="rapidos">${rota ? `<a href="${esc(rota)}" target="_blank" rel="noopener">${ico('rota', 1.8)}Rota</a>` : ''}<a href="${Gg.linkDia(e.data)}" target="_blank" rel="noopener">${ico('agenda', 1.8)}Abrir no Google</a></div><p class="mini">${e.traz ? 'Foi criado direto na agenda do app, dentro do Google. Traga para cá para ele virar tarefa.' : 'Para mudar, abra no Google Agenda.'}</p>`, [{ t: 'Fechar', f: () => {} }, ...(e.traz ? [{ t: 'Trazer para o app', prim: true, f: () => trazer(ctx, e, re) }] : [])]);
}
// vira tarefa e passa a andar junto
async function trazer(ctx, e, re) {
  C = ctx; const a = G.tarefaNova({ tipo: 'Outra', titulo: e.t, data: e.data, hora: e.hora || '', obs: e.local || '' }); if (e.hora && e.min) a.dur = e.min; await db.gravar('atividades', a);
  await Lg.guardar(s => { s.pegar = [...s.pegar, { i: `t-${a.id}`, g: e.g }]; s.fora = s.fora.filter(x => x.g !== e.g); }); Lg.logo(500); C.toast('Virou tarefa no app. O horário acompanha os dois lados.', 4000); re();
}

// ---------- a tela ----------
let revi = 0;   // quando perguntou à conta, pela última vez, se as chaves do Google já chegaram
export async function telaGoogle(ctx) {
  const vale = nesta(); C = ctx; st = await Lg.situacao(); const S = await Sc.situacao(); if (!vale()) return; eu = acesso(); minha = S.minha; const re = refazer(() => telaGoogle(C)), E = cfg.ler();
  C.app.innerHTML = `${C.topo('Google Agenda', '#/gestao/agenda')}<main class="pad gest gg">${Gg.ligado(E) ? ligada(E) : porLigar(E)}</main>`; (Gg.ligado(E) ? ligarLigada : ligarPassos)(re, E);
  if (eu && !temChave() && Date.now() - revi > 15000) { revi = Date.now(); Sc.reverAcesso().then(() => { if (acesso()?.empresa?.agenda && vale()) re(); }).catch(() => {}); }   // a gestão pode ter acabado de guardar: sem isto, a pessoa só veria o botão uma hora depois
}
const passo = (n, t, corpo) => `<li><b>${t}</b>${corpo}</li>`;
const COLAR = `<p>Entre com a sua conta do Google, a do e-mail em que você quer ver a agenda, e toque em <b>Novo projeto</b>. Apague o que estiver escrito na página e cole o texto. Depois toque em <b>Salvar</b> (o disquete).</p><p>Opcional, para a sala do Google Meet nascer sozinha nas reuniões: ao lado de <b>Serviços</b>, toque em <b>+</b>, escolha <b>Google Calendar API</b> e toque em <b>Adicionar</b>.</p><a class="btn sec" href="${NOVO}" target="_blank" rel="noopener">Abrir script.google.com</a>`;
// com login, a agenda se liga com um toque: o Google pergunta qual é a conta e devolve a pessoa para cá. Só funciona depois que a gestão geral guarda as chaves do Google (telapreparar.js)
const temChave = () => !!eu?.empresa?.agenda, fala = () => esc(eu?.fala?.nome || 'quem cuida do aplicativo');
const umToque = () => (temChave() ? `<section class="cx"><h2>Ligar a sua agenda</h2><p>Toque no botão e escolha a sua conta do Google. Pode ser outro e-mail, diferente do que você usa para entrar no app.</p><button type="button" class="btn prim grande" id="ggconta">Ligar a minha agenda</button><div class="como-marcar"><p class="mini">O Google pede a sua confirmação. Deixe marcadas as permissões da agenda.</p>${C.btnI('cnverif')}</div></section>`
  : eu?.geral ? '<section class="cx"><h2>Ligar com um toque</h2><p>Para cada pessoa ligar a própria agenda com um toque, falta criar o projeto da empresa no Google e guardar as chaves dele na conta. É uma vez só, e de graça.</p><a class="btn sec" href="#/conta/preparar">Ver os passos</a></section>'
    : eu ? `<p class="aviso neutro">Para ligar com um toque, falta uma etapa que é de ${fala()}. Até lá, dá para ligar só neste aparelho, pelos passos abaixo.</p>` : '');
async function pelaConta(b, re) { b.disabled = true; b.textContent = 'Falando com o Google…'; try { if (await N.temAgenda()) { await Lg.ligarPelaConta(minha); Sc.logo(1500); await re(); scrollTo(0, 0); } else await N.autorizarAgenda({ id: eu.empresa.agenda, email: eu.email }); } catch (x) { if (!x.k) console.error(x); C.toast(x.message, 6000); re(); } }
function porLigar(E) {
  const [abre, fecha] = temChave() ? ['<details class="mais"><summary>Ligar de outro jeito, só neste aparelho</summary>', '</details>'] : ['', ''], cx = t => (temChave() ? `<div class="gg-sem">${t}</div>` : `<section class="cx">${t}</section>`);
  return `${umToque()}<section class="cx"><h2>O mesmo calendário nos dois lugares</h2><p>O que você marca aqui aparece no seu Google Agenda. O que está nas suas agendas do Google aparece aqui, e o app avisa quando dois horários batem.</p>
    <ul class="passos"><li><b>Cada um com a sua.</b> A ligação é da pessoa, não da empresa: cada um liga ${temChave() ? 'a própria conta, com um toque em cada aparelho' : 'o próprio e-mail, no próprio aparelho'}.</li><li><b>De graça.</b> Usa a conta do Google que você já tem.</li><li><b>Mudou de um lado, muda do outro.</b> Arraste no Google e o app acompanha.</li><li><b>Só a agenda.</b> Laudos, fotos e valores não vão. ${C.btnI('gvai')}</li></ul></section>
    ${abre}${cx(`<h2>Ligar, uma vez só</h2><p class="mini">Leva uns 10 minutos e é mais fácil no computador. Os nomes dos botões do Google podem variar um pouco.</p>
    <ol class="gg-p">${passo(1, 'Copie o texto do app', '<p>É ele que faz a ponte. Já leva uma senha só desta ligação.</p><button type="button" class="btn prim" data-copia>Copiar o texto</button>')}
    ${passo(2, 'Cole no Google', COLAR)}
    ${passo(3, 'Publique', `<ul class="passos"><li>Toque em <b>Implantar</b> e em <b>Nova implantação</b>.</li><li>Na engrenagem, escolha <b>App da Web</b>.</li><li>Em <b>Executar como</b>, deixe <b>Eu</b>.</li><li>Em <b>Quem pode acessar</b>, escolha <b>Qualquer pessoa</b>. ${C.btnI('gqualquer')}</li><li>Toque em <b>Implantar</b> e depois em <b>Autorizar acesso</b>. O Google avisa que não verificou o app. ${C.btnI('gaviso')}</li></ul>`)}
    ${passo(4, 'Traga o endereço', `<p>Copie a <b>URL do app da Web</b>, que termina com /exec, e cole aqui.</p><label class="fld"><span>Endereço do app da Web</span><textarea class="gg-url" rows="2" id="ggurl" placeholder="https://script.google.com/macros/s/…/exec" autocapitalize="off" autocorrect="off" spellcheck="false">${esc(testando)}</textarea></label><div data-ggr role="status"></div><button type="button" class="btn prim grande" id="ggliga">Ligar</button>`)}</ol>`)}
    ${cx('<h2>Já ligou em outro aparelho seu?</h2><p>Lá, abra esta tela e toque em "Ligar outro aparelho". Copie o código, mande para você mesmo e cole no campo do passo 4.</p>')}${fecha}
    ${eu ? '' : '<section class="cx"><h2>Com o login, é um toque</h2><p>Com a conta online da empresa, cada pessoa tem o próprio login e liga a própria agenda sem colar nada.</p><a class="btn sec" href="#/conta">Ver como funciona o login</a></section>'}`;
}
function ligarPassos(re) {
  const q = s => C.app.querySelector(s), bc = q('#ggconta'); if (bc) bc.onclick = () => pelaConta(bc, re); q('[data-copia]').onclick = copiarTexto; const tx = q('#ggurl'), r = q('[data-ggr]'), b = q('#ggliga'); tx.oninput = () => { testando = tx.value; r.innerHTML = ''; };
  b.onclick = async () => {
    const c = lerCodigo(tx.value), x = c ? { url: c.url } : Gg.lerEndereco(tx.value), diz = t => { r.innerHTML = t ? `<p class="aviso">${esc(t)}</p>` : ''; }; if (x.erro) return diz(x.erro);
    if (!c && !cfg.ler().google?.senha) return diz('Primeiro copie o texto do passo 1 e cole no Google: ele leva a senha desta ligação.');
    b.disabled = true; b.textContent = 'Falando com o Google…'; diz('');
    try {
      const o = c || { ...Gg.ler(cfg.ler()), url: x.url }, j = await Lg.conferir(o); await Lg.esquecer(); gravar(g => Object.assign(g, o, { conta: j.conta || '' }));
      await Lg.guardar(s => { s.outras = j.outras; s.agenda = j.agenda.id; s.nome = j.agenda.nome; s.versao = j.versao; }); testando = ''; C.toast('Ligado ao Google Agenda.', 3500); await re(); scrollTo(0, 0); Lg.sincronizar();
    } catch (e) { diz(e.message); b.disabled = false; b.textContent = 'Ligar'; }
    return undefined;
  };
}
function ligada(E) {
  const dc = Lg.pelaConta(E), k = s => s.erro?.k, o = Gg.ler(E), s = st, eq = E.engenheiros.filter(e => cheio(e.nome)), n = Object.values(s.env).filter(x => !x.sumiu && x.d >= G.hojeISO()).length, velho = !dc && s.versao && s.versao < VERSAO_TEXTO, outras = [...(s.outras || []), ...o.ver.filter(v => !(s.outras || []).some(x => x.id === v.id))];
  return `<section class="cx gg-s"><h2>${s.erro && s.erro.k !== 'rede' ? '⚠ Precisa de atenção' : '✓ Ligado'}</h2><dl class="dia-f">${[['Conta', o.conta], ['Agenda do app', s.nome || E.nome], ['Última conversa', s.em ? faz(s.em).replace(/^às/, 'hoje, às') : 'ainda não terminou a primeira'], ['No Google', n ? plural(n, 'compromisso deste aparelho', 'compromissos deste aparelho') : 'nenhum compromisso deste aparelho'], ['Sala do Meet', s.em ? (s.sala ? 'nasce junto com a reunião' : 'criada com um toque, na hora de marcar') : '']].filter(x => cheio(x[1])).map(([r, v]) => `<div><dt>${r}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
    ${s.erro ? `<p class="aviso ${s.erro.k === 'rede' ? 'neutro' : ''}">${esc(s.erro.m)}</p>` : ''}<div data-gga role="status"></div><div class="linha2 bts"><button type="button" class="btn prim" id="ggag">Atualizar agora</button><a class="btn sec" href="${Gg.linkDia(G.hojeISO())}" target="_blank" rel="noopener">Abrir o Google Agenda</a></div><div class="como-marcar"><p class="mini">Não aparece no Google Agenda do celular?</p>${C.btnI('gcel')}</div>${s.em && !s.sala && !dc ? `<div class="como-marcar"><p class="mini">Quer que a sala do Meet nasça sozinha?</p>${C.btnI('gsala')}</div>` : ''}
    ${dc && ['entrar', 'agenda', 'permissao'].includes(k(s)) ? '<button type="button" class="btn prim grande" id="ggentra">Ligar a agenda de novo</button>' : ''}${dc && ['chaves', 'api'].includes(k(s)) ? (eu?.geral ? '<a class="btn prim grande" href="#/conta/preparar">Ver os passos do Google</a>' : `<p class="mini">Avise ${fala()}: resolve em Minha conta › Conta online.</p>`) : ''}
    ${!dc && (velho || ['senha', 'permissao', 'resposta'].includes(k(s))) ? `<div class="aviso acao"><span>${velho ? 'Há um texto novo do app para colar no Google.' : 'Confira o texto que está no Google.'}</span><button type="button" class="btn sec mini-btn" id="ggtx">Como trocar</button></div>` : ''}</section>
    <section class="cx" id="ggmanda"><div class="como-marcar"><h2>O que vai para o Google</h2>${C.btnI('gvai')}</div>${Gg.MANDA.map(([k, t, d]) => chave(o, k, t, d)).join('')}${eq.length > 1 ? `<label class="fld"><span>De quem</span><select id="ggso"><option value="">De toda a equipe</option>${eq.map(e => `<option value="${esc(e.id)}" ${o.so === e.id ? 'selected' : ''}>Só de ${esc(e.nome.trim().split(/\s+/)[0])} e o que não tem responsável</option>`).join('')}</select></label>` : ''}</section>
    <section class="cx" id="ggver"><h2>O que aparece aqui</h2><p class="mini">Escolha as agendas da conta que o app mostra. Ele só lê: nada é gravado nelas.</p>${outras.length ? `<div class="gg-a">${outras.map(x => { const v = o.ver.find(y => y.id === x.id); return `<div class="gg-ag"><label class="chk"><input type="checkbox" data-ver="${esc(x.id)}" ${v ? 'checked' : ''}><i class="gg-c" style="--cor:${esc(/^#[0-9a-f]{3,8}$/i.test(x.cor || '') ? x.cor : '#888')}"></i><span>${esc(x.nome)}</span></label>${v && eq.length > 1 ? `<select data-de="${esc(x.id)}" aria-label="De quem é a agenda ${esc(x.nome)}"><option value="">De todos</option>${eq.map(e => `<option value="${esc(e.id)}" ${v.quem === e.id ? 'selected' : ''}>${esc(e.nome.trim().split(/\s+/)[0])}</option>`).join('')}</select>` : ''}</div>`; }).join('')}</div>${eq.length > 1 && o.ver.length ? '<p class="mini">Diga de quem é cada agenda: o app só avisa que dois horários batem quando são da mesma pessoa.</p>' : ''}` : '<p class="mini">Nenhuma outra agenda nesta conta.</p>'}<button type="button" class="btn link" id="ggli">Atualizar a lista de agendas</button></section>
    ${!dc && temChave() ? '<section class="cx"><h2>Passar para o seu login</h2><p>Pelo login, a agenda se liga com um toque em cada aparelho seu, sem texto nem código, e as suas escolhas vão junto.</p><p class="mini">O app cria outra agenda no Google. Depois, apague lá a antiga, para não ver tudo em dobro.</p><button type="button" class="btn sec" id="ggpassa">Passar para o meu login</button></section>' : ''}
    <section class="cx"><h2>Mostrar para outra pessoa</h2><p>${dc ? 'Quem tem a agenda liberada pela gestão já vê os compromissos do app. Para a pessoa ver também uma agenda particular sua, libere no próprio Google.' : 'Quem é dono da agenda pode liberar para o e-mail de outra pessoa da equipe, no próprio Google. Ela passa a ver os seus compromissos no app dela.'}</p><button type="button" class="btn sec" id="ggmos">Como liberar</button></section>
    <section class="cx"><h2>Outro aparelho seu</h2>${dc ? '<p>Entre nele com o mesmo login, abra esta tela e toque em "Ligar a minha agenda". As suas escolhas já vão estar lá.</p>' : '<p>Para o seu celular e o seu tablet usarem a mesma ligação, leve o código deste para o outro.</p><button type="button" class="btn sec" id="ggcod">Ligar outro aparelho</button>'}</section>
    <details class="mais"><summary>${dc ? 'Desligar' : 'Trocar o texto ou desligar'}</summary>${dc ? '' : '<button type="button" class="btn sec grande" id="ggtx2">Trocar o texto que está no Google</button>'}<button type="button" class="btn sec grande perigo" id="ggdes">Desligar do Google Agenda</button><p class="mini">Desligar não apaga nada: o que já está no Google continua lá.${dc ? ' Os seus outros aparelhos continuam ligados.' : ''}</p></details>`;
}
function janelaTrocar() {
  C.modal(`<h2>Trocar o texto no Google</h2><ol class="passos"><li>Toque em "Copiar o texto".</li><li>Em <a class="t" href="${NOVO}" target="_blank" rel="noopener">script.google.com</a>, abra o projeto que você criou.</li><li>Apague tudo, cole o texto novo e salve (o disquete).</li><li>Toque em <b>Implantar</b> e em <b>Gerenciar implantações</b>.</li><li>Toque no lápis (Editar). Em <b>Versão</b>, escolha <b>Nova versão</b> e toque em <b>Implantar</b>.</li></ol><p class="mini">O endereço continua o mesmo: não precisa colar de novo aqui.</p>`, [{ t: 'Fechar', f: () => {} }, { t: 'Copiar o texto', prim: true, f: copiarTexto }]);
}
function ligarLigada(re, E) {
  const q = s => C.app.querySelector(s), qs = s => C.app.querySelectorAll(s), o = Gg.ler(E), muda = f => { gravar(f); Lg.logo(1500); };
  q('#ggag').onclick = async () => { q('#ggag').disabled = true; await Lg.sincronizar(); re(); };
  ligarCampos(q('#ggmanda'), o, k => muda(g => { g[k] = o[k]; }));
  qs('[data-ver]').forEach(c => { c.onchange = () => { const x = (st.outras || []).find(y => y.id === c.dataset.ver); muda(g => { g.ver = c.checked ? [...g.ver.filter(v => v.id !== c.dataset.ver), { id: x.id, nome: x.nome, cor: x.cor, quem: '' }] : g.ver.filter(v => v.id !== c.dataset.ver); }); re(); }; });
  qs('[data-de]').forEach(c => { c.onchange = () => muda(g => { g.ver = g.ver.map(v => (v.id === c.dataset.de ? { ...v, quem: c.value } : v)); }); });
  q('#ggli').onclick = async () => { const b = q('#ggli'); b.disabled = true; b.textContent = 'Procurando…'; try { const j = await Lg.conferir(o); await Lg.guardar(s => { s.outras = j.outras; s.nome = j.agenda.nome; }); gravar(g => { if (!Lg.pelaConta()) g.conta = j.conta || g.conta; g.ver = g.ver.map(v => { const n = j.outras.find(x => x.id === v.id); return n ? { ...v, nome: n.nome, cor: n.cor } : v; }); }); } catch (e) { C.toast(e.message, 6000); } re(); };
  if (q('#ggso')) q('#ggso').onchange = () => muda(g => { g.so = q('#ggso').value; }); q('#ggmos').onclick = () => janelaMostrar(Lg.pelaConta(E) ? 'a agenda que você quer mostrar' : st.nome || E.nome); if (q('#ggcod')) q('#ggcod').onclick = () => janelaCodigo();
  const be = q('#ggentra'), bp = q('#ggpassa'); if (be) be.onclick = async () => { be.disabled = true; try { await N.autorizarAgenda({ id: eu?.empresa?.agenda, email: o.conta }); } catch (x) { if (!x.k) console.error(x); C.toast(x.message, 6000); be.disabled = false; } }; if (bp) bp.onclick = () => pelaConta(bp, re); [q('#ggtx'), q('#ggtx2')].forEach(b => { if (b) b.onclick = janelaTrocar; });
  q('#ggdes').onclick = () => C.confirmar('Desligar do Google Agenda? O que já está lá continua, mas deixa de acompanhar o app.', 'Desligar', async () => { if (Lg.pelaConta()) await N.largarAgenda(); cfg.salvarGoogle(null); await Lg.esquecer(); re(); });   // na próxima vez, o Google pergunta de novo qual é a conta
}
function janelaMostrar(nome) {
  C.modal(`<h2>Mostrar para outra pessoa</h2><p class="mini">Isto é feito no Google, pela pessoa dona da agenda. É mais fácil no computador.</p><ol class="passos"><li>Abra o Google Agenda. Na lista à esquerda, ache <b>${esc(nome)}</b>.</li><li>Toque em <b>Mais</b> (os três pontos) e em <b>Configurações e compartilhamento</b>.</li><li>Em <b>Compartilhado com</b>, toque em <b>Adicionar participantes e grupos</b> e digite o e-mail da pessoa.</li><li>Escolha <b>Ver detalhes do evento</b> e toque em <b>Enviar</b>.</li><li>A outra pessoa abre o e-mail do Google e toca no link. Depois, no app dela, abre esta tela, toca em "Atualizar a lista de agendas" e marca a sua.</li></ol><p class="mini">Para deixar de mostrar, tire o e-mail da mesma lista.</p>`, [{ t: 'Fechar', f: () => {} }, { t: 'Abrir o Google Agenda', prim: true, f: () => { window.open('https://calendar.google.com/calendar/r', '_blank', 'noopener'); } }]);
}
function janelaCodigo() {
  const c = codigo(cfg.ler()); C.modal(`<h2>Ligar outro aparelho</h2><ol class="passos"><li>Copie o código e mande só para você mesmo.</li><li>No outro aparelho, abra Agenda › Google Agenda.</li><li>Cole o código no campo do passo 4 e toque em "Ligar".</li></ol><p class="aviso">Trate este código como uma senha: quem tiver ele vê e muda a sua agenda. Depois de usar, apague a mensagem.</p>`, [{ t: 'Fechar', f: () => {} }, { t: 'Copiar o código', prim: true, f: () => copiar(C, c, 'Código copiado.') }]);
}
// a tela aberta acompanha a conversa: quando termina, mostra o que chegou
export function acompanhar(ctx) {
  C = ctx; Lg.aoMudar(x => {
    const h = location.hash; if (!/^#\/gestao\/agenda/.test(h)) return; const cx = C.app.querySelector('[data-gga]');
    if (x.falta && cx) cx.innerHTML = `<p class="mini">Enviando… faltam ${x.falta}.</p>`;
    if (x.fim && (x.novo || /google$/.test(h))) Lg.redesenhar(); else if (x.fim) { const l = C.app.querySelector('.gg-l'); if (l && x.s) l.outerHTML = linhaSituacao(cfg.ler(), x.s); } else if (x.comeca) { const l = C.app.querySelector('.gg-l span'); if (l) l.textContent = 'Falando com o Google Agenda…'; }
  });
}
