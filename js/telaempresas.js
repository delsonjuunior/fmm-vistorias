// Tela "Empresas clientes": quem usa o app, até quando, o que o plano libera, os pagamentos e o uso. Só a gestão geral do aplicativo chega aqui.
// Ela cuida do acesso. Os dados de cada cliente (laudos, cadastro, valores) não aparecem nem para ela: só as quantidades. O app não cobra nem recebe: anota o que foi pago.
import * as G from './gestao.js';
import * as N from './nuvem.js';
import { acesso } from './acesso.js';
import { TODAS, nomesF, resumoF, tiposTxt } from './funcoes.js';
import { esc, campo, area, chave, chips, dinheiro, numero, ligarCampos, janela } from './campos.js';
import { plural, listaTxt } from './analise.js';
import { nesta, refazer } from './guarda.js';
import { faz } from './telagagenda.js';
import { telaUsuarios, daqui, dataPrazo, htmlPrazo, txtPrazo, erroPrazo, htmlChaves, pintarChaves, ligarChaves, erroChaves, htmlHist, janelaConvite } from './telausuarios.js';

export const INFO_EMPRESAS = {
  eplano: ['O plano da empresa', 'O prazo e as funções valem para todos os usuários da empresa.\n- O gestor dela só consegue liberar o que o plano tem.\n- Com "Tudo o que o app tem", a empresa também recebe as funções que o app ganhar depois.\n- Vencido o prazo, o app não abre para ninguém dela. Nada é apagado, e o gestor ainda pode baixar a cópia dos dados.'],
  eve: ['O que você vê dos clientes', 'Só o acesso: usuários, prazo, pagamentos e quantos registros existem.\n- Clientes, serviços, valores e laudos de outra empresa não aparecem para você.\n- Os laudos e as fotos nem saem do aparelho de quem fez.'],
  eespaco: ['O espaço da conta', 'O plano gratuito do Supabase guarda 500 MB, somando todas as empresas.\n- Passou do limite: o serviço restringe o uso até você passar para o plano pago. Não há cobrança automática.\n- Para vender o app, o plano pago é o caminho: não pausa por falta de uso e faz cópia de segurança.'],
};

const cheio = s => String(s ?? '').trim() !== '', AVISA = 7, MB = 1048576, LIVRE = 500, mb = n => (n < MB ? 'menos de 1 MB' : `${Math.round(n / MB)} MB`);
const PLANO = { '7d': 'Teste', '1m': 'Mensal', '3m': 'Trimestral', '6m': 'Semestral', '12m': 'Anual', data: 'Prazo combinado', '': 'Sem prazo' }, FORMAS = [['PIX', 'PIX'], ['Cartão', 'Cartão'], ['Outra', 'Outra']];
let C = null, D = null, em = 0;   // D: a resposta de fmm_empresas. em: quando chegou
const achar = id => D?.empresas.find(x => x.id === id);
async function buscar() { const era = JSON.stringify(D), r = await N.pedir('fmm_empresas', {}); D = r; em = Date.now(); return JSON.stringify(r) !== era; }
// a situação da empresa: ok, al (pede atenção) ou at (fechada)
export function estadoEmp(x, h = D?.hoje || G.hojeISO()) {
  if (!x.ativo) return ['at', 'Suspensa']; if (x.ate && x.ate < h) return ['at', `Venceu em ${G.dataBR(x.ate)}`]; if (!x.entraram) return ['al', 'O gestor ainda não entrou'];
  const n = x.ate ? G.entre(h, x.ate) : null; return n !== null && n <= AVISA ? ['al', n ? `Vence em ${plural(n, 'dia', 'dias')}` : 'Vence hoje'] : ['ok', x.ate ? `Até ${G.dataBR(x.ate)}` : 'Sem prazo'];
}
const parada = x => (x.visto ? Math.floor((Date.now() - Date.parse(x.visto)) / 864e5) : null);
const onde = x => ({ id: x.id, nome: x.nome, casa: x.casa, limite: x.funcoes || null, max: x.pessoas || 0, ate: x.ate || '', base: `#/empresas/${x.id}/u`, volta: `#/empresas/${x.id}` });

export async function telaEmpresas(ctx, id = '', sub = '', a = '', b = '') {
  C = ctx; const vale = nesta(), re = refazer(() => telaEmpresas(C, id, sub, a, b)), velha = Date.now() - em > 20000; scrollTo(0, 0);
  if (!D) { C.app.innerHTML = `${C.topo('Empresas clientes', '#/')}<main class="pad gest"><div class="gerando"><div class="spin"></div></div></main>`; try { await buscar(); } catch (e) { if (!e.k) console.error(e); if (vale()) { C.app.querySelector('main').innerHTML = `<section class="cx"><p>${esc(e.k === 'rede' ? 'Esta parte precisa de internet.' : e.message)}</p><button type="button" class="btn sec" id="emde">Tentar de novo</button></section>`; C.app.querySelector('#emde').onclick = re; } return undefined; } if (!vale()) return undefined; }
  else if (velha && !['nova', 'plano', 'dados', 'u'].includes(sub || id)) buscar().then(m => { if (m && vale()) re(); }).catch(e => { em = Date.now(); if (!e.k) console.error(e); });
  if (id === 'nova') return formulario(null, 'nova'); if (!id) return lista(); const x = achar(id); if (!x) return void (location.hash = '#/empresas');
  if (sub === 'u') return x.casa ? void (location.hash = '#/usuarios') : telaUsuarios(C, a, b, onde(x)); if (sub === 'dados' || (sub === 'plano' && !x.casa)) return formulario(x, sub); return ficha(x, re);
}

// ---------- a lista ----------
function lista() {
  const casa = D.empresas.find(x => x.casa), l = D.empresas.filter(x => !x.casa), h = D.hoje, mes = h.slice(0, 7), rec = l.flatMap(x => x.pagamentos).filter(p => p.em.slice(0, 7) === mes).reduce((t, p) => t + p.valor, 0), n = k => l.filter(x => estadoEmp(x)[0] === k).length, pc = D.banco / (LIVRE * MB);
  const ordem = { at: 1, al: 0, ok: 2 }, li = x => { const [c, t] = estadoEmp(x), d = parada(x); return `<a class="cartao emp-l" href="#/empresas/${x.id}"><span><b>${esc(x.nome)}</b><span>${esc([x.plano, plural(x.n, 'pessoa', 'pessoas')].filter(Boolean).join(' · '))}</span>${c === 'ok' ? `<span>${esc(t)}${d > 20 ? `, sem uso há ${d} dias` : ''}</span>` : `<em>${esc(t)}</em>`}</span><i aria-hidden="true">›</i></a>`; };
  C.app.innerHTML = `${C.topo('Empresas clientes', '#/')}<main class="pad gest us"><a class="btn prim grande" href="#/empresas/nova">+ Nova empresa</a>
    ${l.length ? `<section class="cx"><dl class="dia-f">${[['Em dia', String(n('ok'))], ['Pedem atenção', n('al') ? String(n('al')) : ''], ['Fechadas', n('at') ? String(n('at')) : ''], ['Recebido no mês', rec ? G.brl(rec) : '']].filter(x => cheio(x[1])).map(([r, v]) => `<div><dt>${r}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></section>${l.sort((x, y) => ordem[estadoEmp(x)[0]] - ordem[estadoEmp(y)[0]] || x.nome.localeCompare(y.nome, 'pt-BR')).map(li).join('')}`
    : `<section class="cx"><h2>Nenhum cliente ainda</h2><p>Cada empresa cliente fica separada: usuários, prazo e dados só dela. Você diz o que o plano tem e até quando vale, e o gestor dela cuida da própria equipe.</p></section>`}
    ${casa ? `<h2>A sua empresa</h2><a class="cartao emp-l us-casa" href="#/empresas/${casa.id}"><span><b>${esc(casa.nome)}</b><span>${esc([casa.telefone, casa.email].filter(cheio).join(' · ') || 'sem contato cadastrado')}</span></span><i aria-hidden="true">›</i></a>` : ''}
    <div class="como-marcar"><p class="mini${pc > 0.8 ? ' al' : ''}">Espaço da conta: ${mb(D.banco)} de ${LIVRE} MB.</p>${C.btnI('eespaco')}</div></main>`;
}

// ---------- uma empresa ----------
const htmlPlano = l => { if (!l) return '<p>Tudo o que o app tem, e o que ele ganhar depois.</p>'; const r = resumoF(l), t = tiposTxt(l); return `<dl class="us-p">${r.pode.map(([g, f]) => `<div><dt>${esc(g)}</dt><dd>${esc(nomesF(f))}</dd></div>`).join('')}${t ? `<div><dt>Tipos de laudo</dt><dd>${esc(t.replace(/^todos os tipos de laudo$/, 'todos'))}</dd></div>` : ''}</dl>${r.nao.length ? `<p class="mini"><b>Fora do plano:</b> ${esc(nomesF(r.nao))}</p>` : ''}`; };
const dl = l => `<dl class="dia-f">${l.filter(x => cheio(x[1])).map(([r, v]) => `<div><dt>${r}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;
function ficha(x, re) {
  const [c, t] = estadoEmp(x), u = x.uso, d = parada(x), g = x.gestores, falta = g.filter(p => !p.tem), venceu = x.ate && x.ate < D.hoje, b = (k, a, s, cl = 'sec') => `<button type="button" class="btn ${cl}" data-fz="${k}">${a}<small>${s}</small></button>`;
  C.app.innerHTML = `${C.topo('Empresa', '#/empresas')}<main class="pad gest us"><section class="cx"><h2>${esc(x.nome)}</h2>${c === 'ok' || x.casa ? '' : `<p class="aviso ${c === 'al' ? 'neutro' : ''}">${esc(t)}.</p>`}
    ${dl([['CNPJ ou CPF', x.docv], ['E-mail', x.email], ['Telefone', x.telefone], ...(x.casa ? [] : [['Plano', x.plano], ['Prazo', x.ate ? `até ${G.dataBR(x.ate)}` : 'sem prazo'], ['Usuários', `${x.n}${x.pessoas ? ` de ${x.pessoas}` : ''}`], ['Gestão', listaTxt(g.map(p => p.nome || p.email))]]), ['Cliente desde', x.casa ? '' : G.dataBR(G.iso(new Date(x.criada)))]])}
    ${x.casa ? '<p class="mini">O nome, o e-mail e o telefone daqui aparecem para o cliente quando o acesso dele está perto de vencer ou vencido.</p>' : ''}${cheio(x.obs) ? `<p class="mini"><b>Anotação:</b> ${esc(x.obs)}</p>` : ''}<a class="btn sec" href="#/empresas/${x.id}/dados">Corrigir o cadastro</a></section>
    ${x.casa ? '<section class="cx"><h2>Usuários da sua empresa</h2><p>Quem entra, o que cada um abre e até quando.</p><a class="btn sec" href="#/usuarios">Abrir os usuários</a></section>' : `
    <section class="cx"><div class="como-marcar"><h2>Cuidar do acesso</h2>${C.btnI('eplano')}</div><div class="us-a">${x.ativo ? b('renovar', x.ate ? 'Renovar o acesso' : 'Pôr um prazo', x.ate ? `${venceu ? 'venceu em' : 'vale até'} ${G.dataBR(x.ate)}` : 'hoje, sem prazo', venceu || c === 'al' ? 'prim' : 'sec') : b('reativar', 'Reativar a empresa', 'o app volta a abrir para os usuários dela', 'prim')}
      <a class="btn sec" href="#/empresas/${x.id}/u">Usuários da empresa<small>${falta.length ? `${esc(listaTxt(falta.map(p => p.nome || p.email)))} ainda não ${falta.length > 1 ? 'entraram' : 'entrou'}` : 'ver, incluir, mandar convite'}</small></a><a class="btn sec" href="#/empresas/${x.id}/plano">Mudar o plano<small>funções e limite de pessoas</small></a>${x.ativo ? b('suspender', 'Suspender a empresa', 'o app deixa de abrir para todos os usuários dela', 'perigo') : b('apagar', 'Apagar a empresa', 'com os usuários e os dados dela na conta', 'perigo')}</div></section>
    <section class="cx"><h2>O que o plano tem</h2>${htmlPlano(x.funcoes)}</section>
    <section class="cx"><h2>Pagamentos</h2>${x.pagamentos.length ? `<div class="pes ex">${x.pagamentos.slice(0, 12).map(p => `<div><span><b>${G.brl(p.valor)}</b><small>${esc([G.dataBR(p.em), p.forma, p.ate && `renovou até ${G.dataBR(p.ate)}`].filter(Boolean).join(' · '))}</small>${cheio(p.obs) ? `<small>${esc(p.obs)}</small>` : ''}</span><button type="button" class="btn sec mini-btn" data-tp="${p.id}" aria-label="Tirar o pagamento de ${G.dataBR(p.em)}">Tirar</button></div>`).join('')}</div>` : '<p class="mini">Nenhum anotado. O app não cobra nem recebe: aqui você anota o que a empresa pagou.</p>'}<button type="button" class="btn sec" data-fz="pagar">Anotar um pagamento</button></section>
    <section class="cx"><div class="como-marcar"><h2>Uso</h2>${C.btnI('eve')}</div>${dl([['Entraram', `${x.entraram} de ${x.n}`], ['Último uso', x.visto ? `${faz(x.visto).replace(/^às/, 'hoje, às')}${d > 20 ? ` (há ${d} dias)` : ''}` : 'ninguém entrou ainda'], ['Clientes', String(u.clientes)], ['Serviços', String(u.servicos)], ['Laudos', String(u.laudos)], ['Espaço', mb(u.bytes)]])}</section>`}
    <details class="mais" id="ushi"><summary>Histórico da empresa</summary><div data-hi><div class="gerando"><div class="spin"></div></div></div></details></main>`;
  const hi = C.app.querySelector('#ushi'); hi.ontoggle = async () => { if (!hi.open || hi.dataset.ok) return; hi.dataset.ok = 1; hi.querySelector('[data-hi]').innerHTML = await htmlHist('', x.id); };
  const muda = async (dados, ok) => { try { await N.pedir('fmm_empresa', { p_id: x.id, p_dados: dados }); await buscar(); C.toast(ok, 3000); re(); } catch (e) { if (!e.k) console.error(e); C.toast(e.message, 6000); } };
  const F = { renovar: () => janelaRenovar(x, re, true), pagar: () => janelaRenovar(x, re, false), suspender: () => C.confirmar(`Suspender ${x.nome}? O app deixa de abrir para ${plural(x.n, 'usuário', 'usuários')} na próxima vez que o aparelho falar com a conta. Nada é apagado, e você pode reativar quando quiser.`, 'Suspender', () => muda({ ativo: false }, 'Empresa suspensa.')), reativar: () => muda({ ativo: true }, venceu ? 'Empresa reativada. O prazo dela já venceu: renove.' : 'Empresa reativada.'), apagar: () => janelaApagar(x) };
  C.app.querySelectorAll('[data-fz]').forEach(y => { y.onclick = () => F[y.dataset.fz](); });
  C.app.querySelectorAll('[data-tp]').forEach(y => { y.onclick = () => { const p = x.pagamentos.find(z => z.id === y.dataset.tp); C.confirmar(`Tirar o pagamento de ${G.brl(p.valor)}, de ${G.dataBR(p.em)}? O prazo da empresa não muda.`, 'Tirar', async () => { try { await N.pedir('fmm_pagamento', { p_empresa: x.id, p_dados: { tira: p.id } }); await buscar(); re(); } catch (e) { C.toast(e.message, 6000); } }); }; });
}
// renova o prazo, com ou sem pagamento, ou só anota um pagamento
function janelaRenovar(x, re, prazo) {
  const de = daqui(x.ate, D.hoje), y = { prz: '1m', dt: '', valor: 0, forma: 'PIX', em: D.hoje, obs: '' }; let er = '', m = null; const era = Object.entries(PLANO).find(([, t]) => t === x.plano)?.[0]; if (['1m', '3m', '6m', '12m'].includes(era)) y.prz = era;
  const por = () => { const cx = m.querySelector('.form'); cx.innerHTML = `${prazo ? `<p class="mini">${x.ate ? (x.ate < D.hoje ? `Venceu em ${G.dataBR(x.ate)}. A renovação conta a partir de hoje.` : `Vale até ${G.dataBR(x.ate)}. A renovação conta a partir dessa data.`) : 'Hoje, sem prazo. O prazo conta a partir de hoje.'}</p>${htmlPrazo(y, de)}<h3>Pagamento (opcional)</h3>` : ''}<div class="linha2">${dinheiro(y, 'valor', 'Valor recebido')}${campo(y, 'em', 'Data', '', 'date')}</div>${chips(y, 'forma', 'Forma', FORMAS, true)}${campo(y, 'obs', 'Anotação', 'maxlength="200"')}<div data-er role="alert">${er ? `<p class="aviso">${esc(er)}</p>` : ''}</div>`; ligarCampos(cx, y, () => { const t = cx.querySelector('[data-przt]'); if (t) t.innerHTML = txtPrazo(y, de); }, k => { if (['prz', 'forma'].includes(k)) { er = ''; por(); } }); };
  m = janela(C, prazo ? `Prazo da ${x.nome}` : 'Anotar um pagamento', '', async () => {
    er = prazo ? erroPrazo(y, de) : y.valor > 0 ? '' : 'Informe o valor.'; const ate = prazo ? dataPrazo(y, de) : '', plano = prazo ? PLANO[y.prz] : x.plano;
    if (!er) try { if (y.valor > 0) await N.pedir('fmm_pagamento', { p_empresa: x.id, p_dados: { em: y.em || D.hoje, valor: G.r2(y.valor), forma: y.forma, obs: y.obs.trim(), ...(ate ? { ate, plano } : {}) } }); if (prazo && !(y.valor > 0 && ate)) await N.pedir('fmm_empresa', { p_id: x.id, p_dados: { ate, plano } }); await buscar(); } catch (e) { if (!e.k) console.error(e); er = e.message; }
    if (er) { por(); return false; } C.toast(prazo ? (ate ? `Acesso até ${G.dataBR(ate)}.` : 'Acesso sem prazo.') : 'Pagamento anotado.', 3500); re(); return true;
  }, { t: prazo ? 'Gravar o prazo' : 'Anotar' }); por();
}
function janelaApagar(x) {
  const y = { n: '' }, m = janela(C, 'Apagar a empresa', `<p class="aviso"><b>Não dá para desfazer.</b> Saem da conta os usuários, os clientes, os serviços e toda a gestão da ${esc(x.nome)}. O que estiver nos aparelhos dela continua lá.</p>${campo(y, 'n', `Para confirmar, escreva: ${esc(x.nome)}`, 'autocomplete="off"')}<div data-er role="alert"></div>`, async () => {
    const er = t => { m.querySelector('[data-er]').innerHTML = `<p class="aviso">${esc(t)}</p>`; return false; }; if (y.n.trim().toLowerCase() !== x.nome.trim().toLowerCase()) return er('O nome está diferente.');
    try { await N.pedir('fmm_empresa_apagar', { p_id: x.id, p_nome: y.n }); await buscar(); } catch (e) { return er(e.message); } C.toast('Empresa apagada.', 3000); location.hash = '#/empresas'; return true;
  }, { t: 'Apagar de vez' }); ligarCampos(m, y, () => {});
}

// ---------- incluir, corrigir o cadastro ou mudar o plano ----------
let R = null; const CHR = 'fmm-empresa-nova';
function formulario(x, parte) {
  const nova = parte === 'nova', dados = parte !== 'plano', plano = parte !== 'dados', h = D.hoje, de = `${x?.id || ''}|${parte}`, pai = x ? `#/empresas/${x.id}` : '#/empresas';
  if (R?.de !== de) { let g = null; try { g = JSON.parse(sessionStorage.getItem(CHR)); } catch { /* ilegível: começa de novo */ } R = g?.de === de ? g : { de, nome: x?.nome || '', doc: '', email: x?.email || '', telefone: x?.telefone || '', obs: x?.obs || '', prz: '7d', dt: '', tem: !x?.funcoes, funcoes: x?.funcoes || [...TODAS], max: x?.pessoas || 0, gn: '', ge: '', gd: '' }; }
  const guarda = () => { try { sessionStorage.setItem(CHR, JSON.stringify(R)); } catch { /* sem espaço: vale até fechar a tela */ } }, larga = () => { R = null; sessionStorage.removeItem(CHR); };
  const doc = (k, rot, ph) => `<label class="fld"><span>${rot}</span><input data-f="${k}" value="${esc(R[k])}" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="${ph}"></label>`;
  C.app.innerHTML = `${C.topo(nova ? 'Nova empresa' : dados ? 'Corrigir o cadastro' : 'Mudar o plano', pai)}<main class="pad gest us"><p class="mini">${nova ? 'Preencha, confira o que o plano libera e só então libere.' : `<b>${esc(x.nome)}</b>`}</p>
    ${dados ? `<section class="cx form" id="emd"><h2>A empresa</h2>${campo(R, 'nome', 'Nome')}${doc('doc', 'CNPJ ou CPF', x?.docv ? esc(x.docv) : '00.000.000/0000-00')}${x?.docv ? '<p class="mini">Em branco, o CNPJ ou CPF continua o mesmo.</p>' : ''}${campo(R, 'email', 'E-mail', 'autocapitalize="none" autocomplete="off" spellcheck="false"', 'email')}<label class="fld"><span>Telefone</span><input type="tel" data-f="telefone" data-mask="tel" value="${esc(R.telefone)}"></label>${area(R, 'obs', 'Anotação (só a gestão geral vê)')}</section>` : ''}
    ${nova ? `<section class="cx form"><h2>Prazo do acesso</h2><div data-prz></div></section>` : ''}
    ${plano ? `<section class="cx form" id="emp"><div class="como-marcar"><h2>O que o plano tem</h2>${C.btnI('eplano')}</div><div class="chaves">${chave(R, 'tem', 'Tudo o que o app tem', 'desligada: você escolhe função por função')}</div><div data-fs>${htmlChaves(null, true)}</div>${numero(R, 'max', 'Limite de pessoas (vazio: sem limite)', '', 'placeholder="sem limite"')}</section>` : ''}
    ${nova ? `<section class="cx form" id="emg"><h2>Quem vai cuidar da conta dela</h2><p class="mini">É o gestor da empresa: entra primeiro, vê tudo o que o plano tem e inclui os outros usuários.</p>${campo(R, 'gn', 'Nome')}${campo(R, 'ge', 'E-mail', 'autocapitalize="none" autocomplete="off" spellcheck="false"', 'email')}${doc('gd', 'CPF', '000.000.000-00')}<p class="mini">Basta um dos dois. O CNPJ e o e-mail da empresa também servem para entrar, enquanto só uma pessoa for da gestão dela.</p></section>` : ''}
    <div data-er role="alert"></div><button type="button" class="btn prim grande" id="emok">${nova ? 'Conferir antes de liberar' : plano ? 'Conferir a mudança' : 'Gravar'}</button></main>`;
  const q = s => C.app.querySelector(s), erro = t => { q('[data-er]').innerHTML = t ? `<p class="aviso">${esc(t)}</p>` : ''; if (t) q('[data-er]').scrollIntoView({ block: 'nearest' }); }, mudou = () => { guarda(); erro(''); };
  const mascara = k => { const v = R[k].trim(); if (/^[\d.\-/\s]+$/.test(v) && [11, 14].includes(v.replace(/\D/g, '').length)) { R[k] = C.mascaraDoc(v); q(`[data-f="${k}"]`).value = R[k]; guarda(); } };
  if (dados) { C.mascarar(q('#emd')); ligarCampos(q('#emd'), R, mudou, k => { if (k === 'doc') mascara(k); }); } if (nova) ligarCampos(q('#emg'), R, mudou, k => { if (k === 'gd') mascara(k); });
  const pintar = () => { mudou(); q('[data-fs]').hidden = R.tem; pintarChaves(q('[data-fs]'), R, null); };
  if (plano) { ligarCampos(q('#emp'), R, k => { if (k === 'tem') pintar(); else mudou(); }); ligarChaves(q('[data-fs]'), R, null, pintar); pintar(); }
  const porPrazo = () => { const cx = q('[data-prz]'); if (!cx) return; cx.innerHTML = htmlPrazo(R, h); ligarCampos(cx, R, () => { guarda(); cx.querySelector('[data-przt]').innerHTML = txtPrazo(R, h); }, () => { mudou(); porPrazo(); }); }; porPrazo();
  const docRuim = v => cheio(v) && !(C.docValido(v) || (/[A-Z]/i.test(v) && /^[0-9A-Z]{12}\d\d$/.test(v.toUpperCase().replace(/[^0-9A-Z]/g, '')))), mailRuim = v => cheio(v) && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.trim());
  q('#emok').onclick = async () => {
    const f = (dados && (!cheio(R.nome) ? 'Escreva o nome da empresa.' : docRuim(R.doc) ? 'Confira o CNPJ ou CPF da empresa: os dígitos não conferem.' : mailRuim(R.email) ? 'Confira o e-mail da empresa.' : '')) || (nova && erroPrazo(R, h)) || (plano && !R.tem && erroChaves(R.funcoes)) || (nova && (!cheio(R.gn) ? 'Escreva o nome de quem vai cuidar da conta.' : !cheio(R.ge) && !cheio(R.gd) ? 'Preencha o e-mail ou o CPF de quem vai cuidar da conta.' : mailRuim(R.ge) ? 'Confira o e-mail de quem vai cuidar da conta.' : docRuim(R.gd) ? 'Confira o CPF de quem vai cuidar da conta: os dígitos não conferem.' : '')); if (f) return erro(f);
    const max = Math.round(R.max) || 0, ate = nova ? dataPrazo(R, h) : x.ate || '', d = { ...(dados ? { nome: R.nome.trim(), email: R.email.trim().toLowerCase(), telefone: R.telefone, obs: R.obs.trim(), ...(cheio(R.doc) ? { doc: R.doc.trim() } : {}) } : {}), ...(plano ? { funcoes: R.tem ? null : R.funcoes, pessoas: max ? String(max) : '' } : {}), ...(nova ? { ate, plano: PLANO[R.prz], gestor: { nome: R.gn.trim(), email: R.ge.trim().toLowerCase(), doc: R.gd.trim() } } : {}) };
    const grava = async () => { const r = await N.pedir('fmm_empresa', { p_id: x?.id || null, p_dados: d }); await buscar().catch(() => {}); return r; };
    if (!plano) { const b = q('#emok'); b.disabled = true; try { await grava(); larga(); C.toast('Gravado.', 2500); location.hash = pai; } catch (e) { b.disabled = false; erro(e.message); } return undefined; }
    const g = d.gestor, menos = !nova && x.funcoes !== d.funcoes && d.funcoes && (x.funcoes || TODAS).some(k => !d.funcoes.includes(k) && !(k.startsWith('t-') && d.funcoes.includes('t-todos')));
    const m = janela(C, nova ? 'Confira antes de liberar' : 'Confira a mudança', `<p><b>${esc(nova ? R.nome.trim() : x.nome)}</b></p>${dl([['CNPJ ou CPF', nova ? R.doc : ''], ['Prazo', nova ? (ate ? `até ${G.dataBR(ate)}, inclusive (${PLANO[R.prz].toLowerCase()})` : 'sem prazo') : ''], ['Pessoas', max ? `até ${max}` : 'sem limite'], ['Gestão', g ? g.nome : ''], ['Entra com', g ? [g.email, g.doc].filter(Boolean).join(' ou ') : '']])}<h3>O plano vai ter</h3>${htmlPlano(d.funcoes)}
      ${nova ? '<p class="aviso neutro">A empresa começa vazia e separada da sua: ela não vê nada seu, e você não vê os clientes, os valores nem os laudos dela.</p>' : menos ? '<p class="aviso">O que sai do plano deixa de aparecer para todos os usuários da empresa. Os dados continuam na conta e voltam se a função voltar.</p>' : ''}${!nova && max && max < x.n ? `<p class="aviso">A empresa tem ${x.n} usuários com acesso. Eles continuam, mas o gestor só inclui outro quando ficar abaixo do limite.</p>` : ''}<div data-er role="alert"></div>`, async () => {
      try { const r = await grava(); larga(); if (!nova) { C.toast('Plano atualizado.', 3000); location.hash = pai; return true; } history.replaceState(null, '', '#/empresas'); janelaConvite({ id: r.pessoa, nome: g.nome, email: g.email, docv: g.doc, ate }, r.codigo, false, { nome: acesso()?.empresa?.nome || 'FMM Engenharia', ctx: C, fim: () => { location.hash = `#/empresas/${r.id}`; } }); return true; }
      catch (e) { if (!e.k) console.error(e); const a = m.querySelector('[data-er]'); a.innerHTML = `<p class="aviso">${esc(e.message)}</p>`; a.scrollIntoView({ block: 'nearest' }); return false; }
    }, { t: nova ? 'Liberar o acesso' : 'Confirmar a mudança', nao: 'Voltar e ajustar' }); m.classList.add('us-conf'); return undefined;
  };
  return undefined;
}
