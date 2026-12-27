// Tela "Minha conta": quem está usando este aparelho, a senha, o que foi liberado, a conversa entre os aparelhos e a saída. Sem conta, explica o login e leva aos passos.
// A entrada fica em telaentrar.js, a preparação em telapreparar.js, quem cuida dos acessos usa telausuarios.js, e a conversa é de sinc.js.
import * as db from './db.js';
import * as cfg from './config.js';
import * as G from './gestao.js';
import * as R from './clientes.js';
import * as N from './nuvem.js';
import * as Po from './porteiro.js';
import * as Sc from './sinc.js';
import * as Gg from './gagenda.js';
import * as Lg from './ligagoogle.js';
import { ESPACO, donoDe, oQueTem, apagarEspaco } from './espaco.js';
import { acesso, inicioDe, pode, vigiarLinks } from './acesso.js';
import { plural } from './analise.js';
import { esc, campo, escolha, ligarCampos, janela } from './campos.js';
import { nesta, refazer } from './guarda.js';
import { janelaMensagem } from './cobrar.js';
import { juntarAntes } from './telacopia.js';
import { faz } from './telagagenda.js';
import { contar } from './telaentrar.js';
import { estadoDe, htmlPode, iniciais, loginTxt, papelTxt } from './telausuarios.js';
import { pintarAreas } from './menu.js';

const { cheio } = R, prim = n => String(n || '').trim().split(/\s+/)[0] || '';
export const INFO_CONTA = {
  cvai: ['O que vai para a conta', 'Vai o que a equipe precisa ver junto.\n- Vai: clientes, serviços, agenda, tarefas, assessoria, financeiro, os dados da empresa e uma lista dos laudos.\n- Não vai: os laudos com as fotos, os PDFs, os arquivos anexados e as assinaturas. Eles continuam no aparelho em que foram feitos.\n- Sem internet, o app funciona igual e envia quando ela voltar.\n- A conta não substitui a cópia de segurança: continue fazendo a sua.'],
  cnverif: ['O aviso "app não verificado"', 'O Google mostra esse aviso para todo projeto que não passou pela análise dele. Aqui, o projeto é da própria empresa.\n- Toque em "Avançado" e em "Acessar" com o nome do projeto.\n- O pedido é para ver as suas agendas e para criar e mudar só a agenda do app. Marque todas as caixas e toque em "Continuar".\n- Se aparecer pedido de e-mails, contatos ou arquivos, não continue: não é do app.'],
  csair: ['Sair não apaga nada', 'Ao sair, os seus dados ficam guardados neste aparelho, fechados.\n- Eles abrem de novo quando você entrar.\n- Outra pessoa pode entrar no mesmo aparelho com a senha dela. Ela não vê o que é seu, e você não vê o que é dela.\n- A separação é do app. Quem conhece computador e tem o aparelho desbloqueado na mão consegue chegar aos arquivos: use a senha ou a digital do próprio aparelho.'],
};

let C = null, S = null, cls = [];
// a situação em poucas palavras: na tela, no menu e na página Empresa
export function resumoConta(s) {
  if (!acesso()) return ['', 'Cada pessoa com a sua senha, e os mesmos dados em todos os aparelhos']; if (Sc.ocupado()) return ['', 'Falando com a conta…'];
  if (s.erro && !N.passageira(s.erro)) return ['at', 'Precisa de atenção']; if (s.espera) return ['at', 'Precisa de uma resposta sua'];
  if (s.erro) return ['', s.erro.k === 'rede' ? 'Envia quando a internet voltar' : 'Tenta de novo daqui a pouco']; return s.em ? ['ok', `Em dia, ${faz(s.em)}`] : ['', 'Começa em instantes'];
}

export async function telaConta(ctx) {
  C = ctx; if (!acesso()) return semConta(); const vale = nesta(); S = await Sc.situacao(); cls = S.conf.length ? await db.listar('clientes') : [];
  const ret = await Sc.temRetrato(), antes = ESPACO && !donoDe('') ? await oQueTem('').then(contar).catch(() => '') : ''; if (!vale()) return undefined; pintarMenu(S);
  C.app.innerHTML = `${C.topo('Minha conta', inicioDe())}<main class="pad gest gg us">${dentro(ret, antes)}</main>`; return ligar(refazer(() => telaConta(C)));
}

// ---------- sem conta: o que é, o convite e o começo ----------
function semConta() {
  C.app.innerHTML = `${C.topo('Login e conta online', '#/empresa')}<main class="pad gest gg"><section class="cx"><h2>Cada pessoa com a sua senha</h2><p>Com a conta online, o app pede login antes de abrir. Cada pessoa entra com o próprio e-mail ou CPF e vê só o que a gestão liberou para ela.</p>
    <ul class="passos"><li><b>Os mesmos dados em todos os aparelhos.</b> O que uma pessoa anota aparece para as outras.</li><li><b>Sem internet, funciona igual.</b> O app envia quando ela voltar.</li><li><b>Sem custo novo.</b> Usa o plano gratuito de um banco de dados, no nome da empresa. ${C.btnI('pgratis')}</li><li><b>Laudos e fotos ficam no aparelho.</b> Vão o cadastro, a agenda e a gestão. ${C.btnI('cvai')}</li></ul></section>
    <section class="cx"><h2>Recebi um convite</h2><p>Abra o link neste aparelho. Se ele abrir fora do app, copie e cole na próxima tela.</p><a class="btn prim" href="#/entrar/primeiro">Tenho um convite</a></section>
    <section class="cx"><h2>Vou preparar a conta</h2><p>Uma pessoa prepara, uma vez só. É mais fácil no computador: são quatro passos, e dá para parar e continuar depois.</p><a class="btn sec" href="#/conta/preparar">${localStorage.getItem('fmm-preparo') ? 'Continuar os passos' : 'Ver os passos'}</a></section></main>`;
}

// ---------- registros à espera de uma decisão ----------
const EMP = { engenheiros: 'Equipe', equipamentos: 'Equipamentos', modelos: 'Modelos de ficha', recursos: 'Recursos da proposta', precos: 'Preços', propostas: 'Textos da proposta', guias: 'Textos do guia do cliente', layouts: 'Layouts do laudo', grades: 'Grades de fotos', normas: 'Normas citadas', apresentacao: 'Texto de apresentação' }, GAV = { clientes: 'Cliente', servicos: 'Serviço', lancamentos: 'Lançamento', atividades: 'Tarefa', demandas: 'Demanda', visitas: 'Visita', empresa: 'Dados da empresa' };
const CAMPO = { titulo: 'o título', obs: 'as observações', valor: 'o valor', vistoria: 'a data da vistoria', hora: 'a hora', entrega: 'o prazo de entrega', etapa: 'a etapa', resp: 'o responsável', quem: 'o responsável', nome: 'o nome', telefone: 'o telefone', email: 'o e-mail', endereco: 'o endereço', data: 'a data', feitoEm: 'a conclusão', numero: 'o número', prazo: 'o prazo', venc: 'o vencimento', pago: 'o pagamento', desc: 'a descrição', tipo: 'o tipo', dur: 'a duração', link: 'o link', local: 'o local', clienteId: 'o cliente', horasEst: 'as horas previstas' };
const nomeReg = (g, d, i) => { try { return g === 'empresa' ? EMP[i] || GAV.empresa : !d ? GAV[g] : g === 'clientes' ? R.nomeCli(d) || GAV[g] : g === 'servicos' ? G.nomeServ(d, cls) : d.titulo || d.desc || (d.data ? `${d.tipo || GAV[g]} de ${G.dataBR(d.data)}` : GAV[g]); } catch { return GAV[g] || 'Registro'; } };
const ultimo = c => String(c || '').split('.').pop().replace(/\[.*?\]/g, ''), quemE = m => S.nomes?.[m] || 'outra pessoa';
const valTxt = (k, v) => (v === undefined || v === null || v === '' ? 'vazio' : typeof v === 'object' ? 'outro conteúdo' : /^\d{4}-\d\d-\d\d$/.test(v) ? G.dataBR(v) : k === 'etapa' ? G.nomeEtapa(v) : k === 'resp' || k === 'quem' ? cfg.ler().engenheiros.find(e => e.id === v)?.nome || 'outra pessoa' : k === 'valor' ? G.brl(v) : v === true ? 'sim' : v === false ? 'não' : `"${String(v).slice(0, 60)}${String(v).length > 60 ? '…' : ''}"`);
function linhaConf(c, i) {
  const nome = `<b>${esc(nomeReg(c.g, c.d, c.i))}</b>`, k = ultimo(c.c), outro = c.f === 'm' ? c.o : c.m, ficou = c.f === 'm' ? c.m : c.o, simples = typeof outro !== 'object' && typeof ficou !== 'object';
  const t = c.t === 'campo' ? `${nome}: você e ${esc(quemE(c.q))} mudaram ${CAMPO[k] || (c.g === 'empresa' && !c.c ? 'este dado' : 'o mesmo dado')}. ${simples ? `Ficou ${esc(valTxt(k, ficou))}, e o outro era ${esc(valTxt(k, outro))}.` : 'Ficou o mais novo.'}`
    : c.t === 'versao' ? `${nome} ${c.o === 'copia' ? 'estava mais novo na cópia de segurança, e a versão da cópia ficou no lugar.' : 'tinha duas versões quando este aparelho entrou na conta. Ficou a mais nova.'}` : c.t === 'volta' ? `${nome} ${c.o === 'copia' ? `tinha sido excluído por ${esc(quemE(c.q))} e voltou com a cópia de segurança.` : `foi excluído por ${esc(quemE(c.q))}, mas tinha mudado aqui. Continua no app.`}` : c.t === 'ficou' ? `${nome} foi excluído aqui, mas ${esc(quemE(c.q))} mudou alguma coisa nele. Voltou.` : `${nome}: a sua mudança não foi aceita, porque o seu usuário não muda este dado.`;
  return `<div class="aviso neutro acao"><span>${t}</span>${c.t === 'versao' || (c.t === 'campo' && simples) ? `<button type="button" class="btn sec mini-btn" data-cou="${i}">${c.t === 'versao' ? (c.o === 'copia' ? 'Voltar ao que era' : 'Usar a outra versão') : `Usar ${esc(valTxt(k, outro))}`}</button>` : ''}<button type="button" class="btn sec mini-btn" data-cok="${i}">Certo</button></div>`;
}

// ---------- a tela ----------
const dl = l => `<dl class="dia-f">${l.filter(x => cheio(x[1])).map(([r, v]) => `<div><dt>${r}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;
const linha = (h, t, s, al = '') => `<a class="cartao emp-l" href="${h}"><span><b>${t}</b><span>${esc(s)}</span>${al ? `<em>${esc(al)}</em>` : ''}</span><i aria-hidden="true">›</i></a>`;
const vivos = () => (S.equipe || []).filter(p => !p.saiu), livres = () => cfg.ler().engenheiros.filter(e => cheio(e.nome) && !vivos().some(p => p.eng === e.id));
function dentro(ret, antes) {
  const s = S, a = acesso(), er = s.erro, passa = N.passageira(er), [cl] = resumoConta(s), neg = Object.values(s.negados || {}).length, fora = Sc.laudosFora().length, na = cfg.ler().engenheiros.find(e => e.id === a.eng), x = a.empresa || {}, us = vivos(), al = us.filter(p => estadoDe(p)[0] === 'al').length, banco = ['sql', 'versao'].includes(er?.k);
  return `${s.espera ? `<div class="aviso acao"><span>⚠ <b>${plural(s.espera.n, 'registro foi excluído', 'registros foram excluídos')} neste aparelho.</b> Excluir para toda a equipe também?</span><button type="button" class="btn prim mini-btn" id="ctvolta">Trazer de volta</button><button type="button" class="btn sec mini-btn" id="ctexc">Excluir para todos</button></div>` : ''}${Po.avisoPrazo()}
    <section class="cx" id="cteu"><div class="us-t"><span class="av p">${esc(iniciais(a.nome || a.email))}</span><div><h2>${esc(a.nome || a.email)}</h2><p class="mini">${esc([papelTxt(a), x.nome].filter(Boolean).join(', '))}</p></div></div>
    ${dl([['Entra com', loginTxt(a).join(' ou ')], ['Prazo', a.ate ? `até ${G.dataBR(a.ate)}` : 'sem prazo'], ['Na equipe', na?.nome || (a.gestao ? '' : 'não aparece')]])}<div class="linha2 bts"><button type="button" class="btn sec" id="ctdad">Mudar os meus dados</button><button type="button" class="btn sec" id="ctsen">Trocar a senha</button></div></section>
    ${a.gestao && !na && s.em ? `<section class="cx form" id="cteq"><h2>Quem é você na equipe?</h2><p>É por aqui que o app sabe quais serviços e tarefas são seus.</p>${escolha({ e: '' }, 'e', 'Na equipe', [['', 'Escolha'], ...livres().map(e => [e.id, e.nome]), ['novo', `Incluir ${prim(a.nome)} na equipe`]])}<button type="button" class="btn sec" id="cteqb">Gravar</button></section>` : ''}
    ${a.gestao ? '' : `<section class="cx" id="ctpode"><h2>O que você pode usar</h2>${htmlPode(a, x.funcoes)}${a.fala?.nome ? `<p class="mini">Precisa de outra parte? Fale com ${esc(a.fala.nome)}.</p>` : ''}</section>`}
    ${a.gestao ? `${linha('#/usuarios', 'Usuários', plural(us.filter(p => p.ativo).length, 'pessoa com acesso', 'pessoas com acesso'), al ? plural(al, 'pede atenção', 'pedem atenção') : '')}${a.geral ? `${linha('#/empresas', 'Empresas clientes', 'Prazo, plano, pagamentos e uso de cada uma')}${linha('#/conta/preparar', 'Conta online', 'O banco, a entrada no app de todos e as chaves do Google', banco ? 'O banco precisa do texto novo' : '')}` : ''}` : ''}
    <section class="cx gg-s" id="ctsit"><h2>${cl === 'at' ? '⚠ Precisa de atenção' : s.em ? '✓ Os dados estão em dia' : 'Juntando os dados…'}</h2>${s.em || er ? '' : '<p>O app está recebendo o que há na conta e mandando o que há neste aparelho. Na primeira vez, pode levar um minuto.</p><div class="gerando"><div class="spin"></div></div>'}
    ${dl([['Última conversa', s.em ? faz(s.em).replace(/^às/, 'hoje, às') : ''], ['Este aparelho', s.aparelho?.nome], ['Laudos em outros aparelhos', fora ? String(fora) : '']])}
    ${er ? `<p class="aviso ${passa ? 'neutro' : ''}">${esc(er.m)}${er.k === 'rede' && navigator.onLine !== false && s.em && Date.now() - new Date(s.em) > 3 * 864e5 ? ' A conta não responde há mais de três dias. Se este aparelho tem internet, o projeto pode estar pausado no Supabase.' : ''}</p>` : ''}${neg ? `<p class="aviso neutro">${plural(neg, 'registro ficou', 'registros ficaram')} só neste aparelho: o seu usuário não pode gravar ${neg > 1 ? 'esses dados' : 'esse dado'} na conta.</p>` : ''}
    <div class="linha2 bts"><button type="button" class="btn ${s.em ? 'sec' : 'prim'}" id="ctag">Atualizar agora</button>${banco && a.geral ? '<a class="btn prim" href="#/conta/preparar">Ver o texto do banco</a>' : '<button type="button" class="btn sec" id="ctap">Dar nome ao aparelho</button>'}</div><div class="como-marcar"><p class="mini">O que vai para a conta e o que fica aqui</p>${C.btnI('cvai')}</div></section>
    ${s.conf.length ? `<section class="cx" id="ctconf"><h2>Para conferir <small>${s.conf.length}</small></h2>${s.conf.slice(0, 8).map(linhaConf).join('')}${s.conf.length > 1 ? '<button type="button" class="btn link" id="ctlimpa">Está tudo certo, limpar a lista</button>' : ''}</section>` : ''}
    ${antes ? `<section class="cx" id="ctantes"><h2>Dados de antes do login</h2><p>Este aparelho guarda, à parte, o que foi feito sem login: <b>${antes}</b>. Se forem seus, junte ao seu acesso.</p><button type="button" class="btn sec" id="ctjunta">Juntar ao meu acesso</button>${a.gestao ? '<button type="button" class="btn link" id="ctfora">Já juntei, apagar os antigos</button>' : ''}</section>` : ''}
    ${pode('agenda') ? `<section class="cx" id="ctma"><h2>A sua agenda do Google</h2><p>${Lg.pelaConta() ? `✓ Ligada a <b>${esc(Gg.ler(cfg.ler()).conta || 'sua conta')}</b>. O que você marca aqui aparece no seu Google Agenda.` : Gg.ligado(cfg.ler()) ? '✓ Ligada neste aparelho, pelo texto colado no Google.' : 'Ainda não está ligada. Ligada, o que você marca aqui aparece no seu Google Agenda, e o que você muda lá volta para o app.'}</p><a class="btn sec" href="#/gestao/agenda/google">${Gg.ligado(cfg.ler()) ? 'Ver e escolher o que vai' : 'Ligar a minha agenda'}</a></section>` : ''}
    <section class="cx" id="ctoutro"><h2>Usar em outro aparelho</h2><p>${N.daCasa() ? 'Abra o app nele e entre com o mesmo login e a mesma senha.' : 'Mande o link para você e abra no outro aparelho. Lá, entre com o mesmo login e a mesma senha.'} Os laudos com as fotos continuam no aparelho em que foram feitos.</p><button type="button" class="btn sec" id="ctlk">Mandar o link para mim</button></section>
    ${a.gestao ? '<section class="cx"><h2>Excluído por engano?</h2><p>O que alguém da equipe excluiu fica guardado por 90 dias.</p><button type="button" class="btn sec" id="ctlixo">Ver os excluídos</button></section>' : ''}
    <section class="cx" id="ctfim"><div class="como-marcar"><h2>Sair</h2>${C.btnI('csair')}</div><p>Os seus dados ficam guardados neste aparelho e abrem de novo quando você entrar.</p><button type="button" class="btn sec grande" id="ctsai">Sair deste aparelho</button>
    <details class="mais"><summary>Outras opções</summary><button type="button" class="btn sec grande perigo" id="ctapaga">Sair e apagar tudo deste aparelho</button>${Po.podeSoltar(a) ? `<button type="button" class="btn sec grande" id="ctsolta">Usar sem login neste aparelho</button>${ret ? '<button type="button" class="btn sec grande perigo" id="ctret">Voltar ao que era antes de entrar</button>' : ''}` : ''}</details></section>`;
}
function ligar(re) {
  const q = s => C.app.querySelector(s), qs = s => C.app.querySelectorAll(s), no = (s, f) => { if (q(s)) q(s).onclick = f; }, vai = (b, f) => async () => { q(b).disabled = true; try { await f(); } catch (e) { if (!e.k) console.error(e); C.toast(e.message, 6000); } re(); };
  no('#ctag', vai('#ctag', () => Sc.sincronizar({ agora: true }))); no('#ctvolta', vai('#ctvolta', () => Sc.decidirExclusao(false)));
  no('#ctexc', () => C.confirmar(`Excluir ${plural(S.espera.n, 'registro', 'registros')} para toda a equipe? A gestão pode trazer de volta por 90 dias.`, 'Excluir para todos', async () => { await Sc.decidirExclusao(true); re(); }));
  no('#ctdad', () => janelaDados(re)); no('#ctsen', () => janelaSenha()); no('#ctlixo', () => janelaLixo(re)); no('#ctlk', janelaLink);
  const eq = q('#cteq select'); no('#cteqb', () => (eq.value ? vai('#cteqb', () => ligarEquipe(eq.value))() : C.toast('Escolha o seu nome.', 3000)));
  no('#ctap', () => { const x = { n: S.aparelho?.nome || '' }, m = janela(C, 'Nome deste aparelho', `${campo(x, 'n', 'Nome', 'maxlength="40" placeholder="ex.: Celular da obra"')}<p class="mini">Aparece na lista dos laudos que estão em outros aparelhos.</p>`, async () => { await Sc.nomearAparelho(x.n); re(); }); ligarCampos(m, x, () => {}); });
  qs('[data-cok]').forEach(b => { b.onclick = async () => { await Sc.tirarConf(S.conf[+b.dataset.cok]); re(); }; }); no('#ctlimpa', async () => { await Sc.tirarConf(); re(); });
  qs('[data-cou]').forEach(b => { b.onclick = async () => { b.disabled = true; const ok = await Sc.usarOutro(S.conf[+b.dataset.cou]); C.toast(ok ? 'Trocado. Vai para os outros aparelhos.' : 'Este dado não existe mais.', 3500); if (!ok) await Sc.tirarConf(S.conf[+b.dataset.cou]); re(); }; });
  no('#ctjunta', () => juntarAntes(C, re)); no('#ctfora', () => C.confirmar('Apagar os dados de antes do login? O que não foi juntado ao seu acesso se perde de vez, com as fotos.', 'Apagar os antigos', async () => { await apagarEspaco(''); C.toast('Dados antigos apagados.', 3000); re(); }));
  no('#ctsai', async () => { const n = await faltaEnviar(); C.confirmar(`Sair deste aparelho? Os seus dados continuam guardados nele.${n}`, 'Sair', async () => { await Sc.parar(); await Po.sair(); }); }); no('#ctapaga', janelaApagar);
  no('#ctsolta', async () => { const n = await faltaEnviar(); C.confirmar(`Usar sem login neste aparelho? O app volta a abrir sem senha, com os dados que estão aqui, e eles deixam de acompanhar os outros aparelhos. A conta continua no ar.${n}`, 'Usar sem login', async () => { await Sc.parar(); await Lg.largarConta(); await Po.soltar(); }); });
  no('#ctret', async () => { const d = await Sc.temRetrato(); C.confirmar(`Voltar este aparelho ao que era em ${G.dataBR(G.iso(new Date(d)))}, antes de entrar na conta? O que foi feito depois no cadastro e na gestão sai daqui e continua na conta. Os laudos ficam. O app volta a abrir sem senha.`, 'Voltar', () => Sc.voltarAntes()); });
}
const faltaEnviar = async () => { const n = await Sc.porEnviar().catch(() => 0); return n ? ` ${plural(n, 'mudança ainda não foi', 'mudanças ainda não foram')} para a conta: com internet, toque antes em "Atualizar agora".` : ''; };
// a pessoa da gestão diz quem ela é na lista da equipe, ou entra nela
async function ligarEquipe(v) {
  const a = acesso(), id = v === 'novo' ? db.uid() : v, r = await N.pedir('fmm_pessoa', { p_id: a.id, p_dados: { eng: id }, p_empresa: null }); await Sc.guardarEquipe(r.equipe);
  if (v === 'novo') { const E = cfg.ler(); E.engenheiros.push({ id, nome: a.nome, titulo: '', crea: '', email: a.email, assinaturaId: null }); cfg.salvar(E); } cfg.sou(id); await Sc.reverAcesso(); C.toast('Pronto. Os seus serviços e as suas tarefas aparecem no seu nome.', 4000);
}

// ---------- janelas ----------
const erroEm = m => t => { m().querySelector('[data-er]').innerHTML = t ? `<p class="aviso">${esc(t)}</p>` : ''; return false; };
function janelaDados(re) {
  const a = acesso(), x = { nome: a.nome, email: a.email, doc: '' }; let m = null; const diz = erroEm(() => m);
  m = janela(C, 'Os meus dados', `${campo(x, 'nome', 'Nome')}${campo(x, 'email', 'E-mail', 'autocapitalize="none" autocomplete="off" spellcheck="false"', 'email')}<label class="fld"><span>CPF ou CNPJ</span><input data-f="doc" data-mask="doc" value="" inputmode="numeric" autocomplete="off" placeholder="${a.docv ? esc(a.docv) : '000.000.000-00'}"><small class="dica-doc mini"></small></label><p class="mini">${a.docv ? 'Em branco, o CPF ou CNPJ continua o mesmo. ' : ''}Você entra com o e-mail ou com o CPF, e a senha é a mesma. Do CPF, a conta guarda só uma marca e os números do meio.</p><div data-er role="alert"></div>`, async () => {
    const e = x.email.trim().toLowerCase(), d = x.doc.trim(); if (!cheio(x.nome)) return diz('Escreva o seu nome.'); if (!e && !d && !a.docv) return diz('Preencha o e-mail ou o CPF: é com ele que você entra.'); if (e && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) return diz('Confira o e-mail.'); if (d && !C.docValido(d)) return diz('Confira o CPF ou o CNPJ: os dígitos não conferem.');
    try { await N.pedir('fmm_meus_dados', { p_dados: { nome: x.nome.trim(), email: e, ...(d ? { doc: d } : {}) } }); await Sc.reverAcesso(); } catch (y) { if (!y.k) console.error(y); return diz(y.message); } C.toast('Dados atualizados.', 3000); re(); return true;
  }, { t: 'Gravar' }); C.mascarar(m); ligarCampos(m, x, () => diz(''));
}
function janelaSenha() {
  const a = acesso(), s = (id, rot, auto) => `<label class="fld"><span>${rot}</span><input type="password" id="${id}" autocomplete="${auto}" autocapitalize="none" spellcheck="false"></label>`; let m = null; const diz = erroEm(() => m), v = id => m.querySelector(`#${id}`).value;
  m = janela(C, 'Trocar a senha', `${a.email ? `<input class="ent-u" id="tsq" name="username" autocomplete="username" value="${esc(a.email)}" readonly tabindex="-1" aria-hidden="true">` : '<label class="fld"><span>Seu CPF ou CNPJ</span><input id="tsq" name="username" autocomplete="username" inputmode="numeric"></label>'}${s('ts0', 'Senha atual', 'current-password')}${s('ts1', 'Senha nova', 'new-password')}${s('ts2', 'Repita a senha nova', 'new-password')}<p class="mini">Pelo menos 8 letras, números ou símbolos. Nos seus outros aparelhos, o app pede a senha nova na próxima vez que falar com a conta.</p><div data-er role="alert"></div>`, async () => {
    const q = v('tsq').trim(), n = v('ts1'); if (!q || !v('ts0')) return diz(q ? 'Escreva a senha atual.' : 'Escreva o seu CPF.'); const f = N.senhaFraca(n, q, a.nome); if (f) return diz(f); if (n !== v('ts2')) return diz('As duas senhas novas estão diferentes.');
    try { await N.trocarSenha(q, v('ts0'), n); } catch (e) { if (!e.k) console.error(e); return diz(e.message); } C.toast('Senha trocada.', 3500); return true;
  }, { t: 'Trocar a senha' }); m.querySelectorAll('input').forEach(i => i.addEventListener('input', () => diz('')));
}
async function janelaApagar() {
  const t = contar(await oQueTem(ESPACO).catch(() => ({}))), n = await faltaEnviar(), x = { ok: false }; let m = null; const diz = erroEm(() => m);
  m = janela(C, 'Sair e apagar tudo daqui', `${t ? `<p>Saem deste aparelho: <b>${t}</b>, com as fotos e as assinaturas.</p>` : ''}<p class="aviso">O cadastro e a gestão continuam na conta. Os laudos e as fotos não: sem uma cópia de segurança, eles se perdem de vez.</p>${n ? `<p class="aviso">${n.trim()}</p>` : ''}<label class="chk"><input type="checkbox" data-f="ok"><span>Já tenho a cópia do que preciso</span></label><div data-er role="alert"></div>`, async () => { if (!x.ok) return diz('Faça a cópia de segurança antes e marque a caixa.'); await Sc.parar(); await Po.sairApagando(); return true; }, { t: 'Apagar e sair' }); ligarCampos(m, x, () => diz(''));
}
function janelaLink() {
  const a = acesso(), u = N.daCasa() ? N.casa() : N.convite(), n = N.conta()?.nome || cfg.ler().nome;
  janelaMensagem(C, { t: 'Mandar o link para mim', sub: 'O link não leva a sua senha. Só entra quem souber.', ds: [{ id: 'p', nome: a.nome, telefone: '', email: a.email }], livre: true, assunto: `Aplicativo da ${n}`, texto: () => `Aplicativo da ${n}\n\n1. Abra este link no outro aparelho:\n${u}\n2. Entre com o mesmo e-mail ou CPF e a mesma senha.\n\nNo iPhone, instale o aplicativo antes. Depois, abra pelo ícone${N.daCasa() ? '' : ', toque em Primeiro acesso e cole este link'}.` });
}
async function janelaLixo(re) {
  let l; try { l = await N.pedir('fmm_lixo', {}); } catch (e) { return C.toast(e.message, 6000); } cls = [...await db.listar('clientes'), ...l.filter(x => x.g === 'clientes').map(x => x.d)];
  const m = C.modal(`<h2>Excluídos</h2>${l.length ? `<div class="pes ex">${l.map((x, i) => `<div><span><b>${esc(nomeReg(x.g, x.d, x.i))}</b><small>${GAV[x.g]}, excluído ${esc(faz(x.em))} por ${esc(quemE(x.q))}</small></span><button type="button" class="btn sec mini-btn" data-tz="${i}">Trazer de volta</button></div>`).join('')}</div>` : '<p class="vazio">Nada foi excluído nos últimos 90 dias.</p>'}`, [{ t: 'Fechar', prim: true, f: re }]); m.onclick = null;
  m.querySelectorAll('[data-tz]').forEach(b => { b.onclick = async () => { b.disabled = true; try { const ok = await Sc.trazer(l[+b.dataset.tz]); b.textContent = ok ? 'Voltou ✓' : 'Já mudou'; } catch (e) { b.disabled = false; C.toast(e.message, 5000); } }; }); return m;
}

// ---------- o que aparece fora desta tela ----------
function pintarMenu(s) { const a = document.querySelector('#menu .menu-c'); if (!a) return; const e = acesso(), [cl, t] = resumoConta(s); a.hidden = !e; a.className = `menu-c ${cl}${/^#\/conta/.test(location.hash) ? ' on' : ''}`; a.innerHTML = `<b>Minha conta</b><span>${cl === 'at' ? '⚠ ' : ''}${esc([prim(e?.nome), t].filter(Boolean).join(' · '))}</span>`; }
export async function linhaConta() { const s = await Sc.situacao(), [cl, t] = resumoConta(s); return { cl, t }; }
// o menu mostra a situação, e a tela aberta acompanha a conversa. Se duas pessoas mudaram a mesma coisa, avisa uma vez
export function acompanharConta(ctx) {
  C = ctx; let antes = null, dito = false; const cara = () => { const a = acesso(); return a ? JSON.stringify([a.geral, a.gestao, a.funcoes, a.empresa?.funcoes]) : ''; }; let era = cara();
  const ve = async fim => {
    const s = await Sc.situacao(), n = s.conf.length, h = location.hash; pintarMenu(s); if (era !== cara()) { era = cara(); pintarAreas(); vigiarLinks(); } if (!fim) return; if (/^#\/conta$/.test(h) && Lg.parada()) await ctx.rota();   // mudou o que a pessoa pode abrir: o menu acompanha
    if (/^#\/conta/.test(h)) { antes = n; return; } if (antes !== null && n > antes) ctx.toast('Duas pessoas mudaram a mesma coisa. Confira o que ficou.', 7000, { t: 'Conferir', f: () => { location.hash = '#/conta'; } }); else if (s.espera && !dito) { dito = true; ctx.toast('Muita coisa foi excluída neste aparelho. A conta espera a sua resposta.', 9000, { t: 'Ver', f: () => { location.hash = '#/conta'; } }); } antes = n;
  };
  Sc.aoMudarConta(x => ve(x === 'fim')); ve(false);
}
