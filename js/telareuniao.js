// Reunião com o cliente: marcar, criar a sala do Google Meet e avisar. As regras e os textos ficam em reuniao.js.
// Primeiro a reunião é gravada; só depois o app leva a pessoa ao Google. Se o celular fechar o app no meio, nada se perde.
import * as db from './db.js';
import * as cfg from './config.js';
import * as G from './gestao.js';
import * as R from './clientes.js';
import * as Ag from './agenda.js';
import * as Gg from './gagenda.js';
import * as Lg from './ligagoogle.js';
import * as Re from './reuniao.js';
import { esc, campo, area, chips, escolha, ligarCampos, janela } from './campos.js';
import { ico } from './icones.js';
import { copiar } from './receber.js';
import { janelaMensagem, destinos, ola } from './cobrar.js';
import { avisoChoque } from './telagestao.js';

const { cheio } = R, junta = l => l.filter(cheio).join('\u00A0· ');
export const INFO_REUNIAO = {
  rmeet: ['Reunião pelo Google Meet', 'O app marca a reunião, guarda o link e avisa o cliente. A chamada acontece no Google Meet, na sua conta do Google, sem custo.\n- Quem não tem conta do Google também entra, mas alguém da reunião precisa autorizar.\n- Na conta gratuita, com três pessoas ou mais, a chamada vai até 60 minutos. Com duas, o limite é bem maior.\n- Se o cliente mandar um link do Zoom, do Teams ou de outro serviço, cole no mesmo campo: funciona igual.'],
};
const MEIOS = [['meet', 'Google Meet'], ['pres', 'Presencial'], ['tel', 'Telefone']];
const partes = (D, a) => { const s = D.servicos.find(x => x.id === a.servicoId) || null; return { s, c: D.clientes.find(x => x.id === (a.clienteId || s?.clienteId)) || null }; };
const pessoas = (c, a) => Re.ordenar(destinos(c, Ag.FAZ[a.tipo] || 'aprova'), a), quando = a => `${Re.dia(a.data)}, às ${Ag.falaHora(a.hora)}`;
const endereco = (a, c, s) => { const o = Ag.lugar(a, c, s?.edId); return o ? [o.endereco, o.cidade].filter(cheio).join(', ') : ''; };
// a próxima hora livre do próximo dia útil: a pessoa só confere
export function novaReuniao(D, x = {}) { const data = x.data || G.maisUteis(G.hojeISO(), 1); return G.tarefaNova({ tipo: 'Reunião', meio: 'meet', data, hora: Ag.vagaNoDia(D, data, 60, { desde: 9 * 60, quem: x.quem || '' }) || '10:00', ...x }); }
// o compromisso que a pessoa salvou no Google, pelo link já preenchido, não acompanha o que muda aqui
export const foraDoGoogle = a => !!a.noGoogle && (a.noGoogle.data !== a.data || a.noGoogle.hora !== a.hora);
export const comoFoi = Re.como, faltaSala = a => Re.semSala(a) && !a.feitoEm && a.data >= G.hojeISO();

// ---------- marcar ----------
// op.virou: era uma tarefa comum e acaba de virar reunião
export function janelaReuniao(C, D, a, depois, novo = false, op = {}) {
  const E = cfg.ler(), eq = E.engenheiros.filter(e => cheio(e.nome)), h = G.hojeISO(), fixo = novo && !!a.servicoId, x = { ...a, meio: a.meio || (novo ? 'meet' : G.meioDe(a)), link: a.link || '', local: a.local || '', com: a.com || '' }; let m;
  const cli = () => partes(D, x).c, serv = () => D.servicos.find(s => s.id === x.servicoId) || null, nomes = D.clientes.filter(c => !c.arquivado || c.id === x.clienteId).map(c => [c.id, R.nomeCli(c)]).sort((p, q) => p[1].localeCompare(q[1]));
  const servs = () => D.servicos.filter(s => s.clienteId === x.clienteId && (G.aberto(s) || s.id === x.servicoId)).map(s => [s.id, [G.tipoServ(s.tipo).t, s.titulo].filter(cheio).join(' · ')]);
  const doMeio = () => {
    const c = cli(), s = serv();
    if (x.meio === 'pres') { const e = Ag.onde(c, s?.edId), t = e && [e.endereco, e.cidade].filter(cheio).join(', '); return `${campo(x, 'local', 'Onde', `placeholder="${esc(t ? 'O endereço do imóvel' : 'ex.: salão de festas do prédio')}" autocomplete="off"`)}${t ? `<p class="mini">Em branco, vale o do imóvel: ${esc(t)}.</p>` : ''}${cheio(E.endereco) ? '<button type="button" class="btn link" data-emp>Usar o endereço da empresa</button>' : ''}`; }
    if (x.meio === 'tel') { const k = Re.ordenar(destinos(c, 'aprova'), x)[0]; return `<p class="mini">${cheio(k?.telefone) ? `Ligar para ${esc(k.telefone)}${cheio(k.nome) ? `, ${esc(k.nome)}` : ''}.` : c ? 'O cliente está sem telefone na ficha.' : 'Escolha o cliente para o app mostrar o telefone.'}</p>`; }
    return `${cheio(x.link) ? `<div class="reu-l"><i>${ico('video', 1.8)}</i><span><b>${Re.servicoDe(x.link)}</b><small>${esc(x.link.replace(/^https?:\/\//, ''))}</small></span><button type="button" class="btn link" data-troca>Trocar</button></div>` : `<div class="como-marcar"><p class="mini">${D.gsit?.sala ? 'Ao marcar, a sala do Google Meet nasce sozinha e o link entra na mensagem ao cliente.' : 'Depois de marcar, o app abre o Google com tudo preenchido para criar a sala.'}</p>${C.btnI('rmeet')}</div>`}${Ag.duraTar(x) > Re.NA_HORA ? '<p class="mini">Na conta gratuita do Google, com três pessoas ou mais, a chamada termina em 60 minutos.</p>' : ''}`;
  };
  const html = () => {
    const c = cli(), s = serv(), ds = destinos(c, Ag.FAZ[Re.tipoDe(x.titulo, x.tipo)]), sv = fixo || !c ? [] : servs(); if (!ds.some(d => d.id === x.com)) x.com = ds[0]?.id || '';
    return `${novo ? '' : `<div class="rapidos">${cheio(a.link) ? `<a href="${esc(a.link)}" target="_blank" rel="noopener">${ico('video', 1.8)}Entrar na reunião</a><button type="button" data-cop>${ico('doc', 1.8)}Copiar o link</button>` : faltaSala(a) && a.meio ? `<button type="button" data-sala>${ico('video', 1.8)}Criar a sala</button>` : ''}${a.data >= h && a.hora && c ? `<button type="button" data-av>${ico('contato', 1.8)}${Re.falta(a) ? 'Avisar' : 'Lembrar'} o cliente</button>` : ''}</div>`}
    ${fixo ? `<p class="mini">${esc(junta([c ? R.nomeCli(c) : 'Serviço sem cliente', G.tipoServ(s.tipo).t]))}</p>` : `${escolha(x, 'clienteId', 'Cliente', [['', 'Escolher'], ...nomes])}${sv.length ? escolha(x, 'servicoId', 'Serviço', [['', 'Nenhum'], ...sv]) : ''}`}
    ${ds.length > 1 ? chips(x, 'com', 'Com quem', ds.map(d => [d.id, [d.nome || 'Cliente', d.papel && R.papelTxt(d)].filter(Boolean).join(', ')]), true) : ''}
    <div class="reu-t">${campo(x, 'titulo', 'Assunto', 'placeholder="ex.: apresentar a proposta" autocomplete="off"')}<div class="chips" role="group" aria-label="Assuntos comuns">${Re.assuntos(s).map(t => `<button type="button" class="chip ${x.titulo === t ? 'on' : ''}" aria-pressed="${x.titulo === t}" data-as="${esc(t)}">${esc(t)}</button>`).join('')}</div></div>
    <div class="linha2">${campo(x, 'data', 'Dia', '', 'date')}${campo(x, 'hora', 'Hora', '', 'time')}</div><div data-dur>${escolha({ dur: Ag.duraTar(x) }, 'dur', 'Duração', Ag.duras(Ag.duraTar(x)))}</div><div data-chq role="status"></div>
    ${chips(x, 'meio', 'Como vai ser', MEIOS, true)}<div data-meio>${doMeio()}</div>
    ${eq.length > 1 ? escolha(x, 'quem', 'Quem participa pela empresa', [['', 'Não definido'], ...eq.map(e => [e.id, e.nome])]) : ''}${area(x, 'obs', 'Observação', 'placeholder="ex.: pauta, o que ficou combinado. Não vai na mensagem"')}`;
  };
  const chq = () => { const c = x.data && x.hora ? avisoChoque(D, { data: x.data, hora: x.hora, id: a.id, quem: x.quem, min: Ag.duraTar(x) }) : { bate: 0, html: '' }; m.querySelector('[data-chq]').innerHTML = c.html; m.querySelector('.mbot .prim').textContent = c.bate ? 'Marcar assim mesmo' : novo ? 'Marcar' : 'Salvar'; };
  const montar = () => {
    const f = m.querySelector('.form'), q = s => f.querySelector(s); f.innerHTML = html();
    const meio = () => { const b = q('[data-meio]'); b.innerHTML = doMeio(); ligarCampos(b, x, () => {}); if (q('[data-troca]')) q('[data-troca]').onclick = () => { m.remove(); janelaSala(C, D, a, depois, { troca: true }); }; if (q('[data-emp]')) q('[data-emp]').onclick = () => { x.local = E.endereco; meio(); }; };
    ligarCampos(f, x, k => {
      if (k === 'clienteId') { x.com = ''; const s = serv(); if (s && s.clienteId !== x.clienteId) x.servicoId = ''; const l = servs(); if (!x.servicoId && l.length === 1) x.servicoId = l[0][0]; }
      if (k === 'servicoId' && !x.quem) x.quem = serv()?.resp || ''; if (k === 'titulo') f.querySelectorAll('[data-as]').forEach(b => { const on = b.dataset.as === x.titulo; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); if (['data', 'hora', 'quem'].includes(k)) chq();
    }, k => { if (['clienteId', 'servicoId', 'meio', 'com'].includes(k)) montar(); });
    q('[data-dur] select').onchange = e => { x.dur = +e.target.value; chq(); meio(); };
    f.querySelectorAll('[data-as]').forEach(b => { b.onclick = () => { x.titulo = x.titulo === b.dataset.as ? '' : b.dataset.as; montar(); }; });
    const abre = (s, f2) => { if (q(s)) q(s).onclick = f2; }; abre('[data-cop]', () => copiar(C, a.link, 'Link copiado.')); abre('[data-av]', () => { m.remove(); avisarReuniao(C, D, a, depois); }); abre('[data-sala]', () => { m.remove(); criarSala(C, D, a, depois); });
    meio(); chq();
  };
  m = janela(C, novo ? 'Agendar reunião' : 'Reunião', '', async () => {
    if (!x.data) { C.toast('Escolha o dia da reunião.'); return false; } if (!x.hora) { C.toast('Escolha a hora da reunião.'); return false; }
    const o = { ...a, ...x, titulo: cheio(x.titulo) ? x.titulo.trim() : 'Reunião', tipo: Re.tipoDe(x.titulo, a.tipo) }; if (!o.clienteId && o.servicoId) o.clienteId = serv()?.clienteId || '';
    if (o.meio !== 'meet') { o.link = ''; delete o.sala; } if (o.meio !== 'pres') o.local = ''; for (const k of ['link', 'local', 'com']) if (!cheio(o[k])) delete o[k];
    const mexeu = novo || op.virou || Re.marca(o) !== Re.marca(a); await db.gravar('atividades', o); const i = D.atividades.findIndex(y => y.id === o.id); if (i < 0) D.atividades.push(o); else D.atividades[i] = o;
    await depois(); if (mexeu && !o.feitoEm && o.data >= h) seguir(C, D, o, depois); return undefined;
  }, { t: novo ? 'Marcar' : 'Salvar', outro: novo ? null : { t: 'Excluir', f: () => C.confirmar(`Excluir a reunião "${a.titulo || a.tipo}"?`, 'Excluir', async () => { await db.excluir('atividades', a.id); depois(); }) } });
  montar(); return m;
}
// depois de gravar: falta a sala? Senão, é hora de avisar o cliente
function seguir(C, D, a, depois) { if (Re.semSala(a)) return criarSala(C, D, a, depois); if (partes(D, a).c || cheio(a.link)) return avisarReuniao(C, D, a, depois); return C.toast('Reunião marcada.'); }

// ---------- a sala ----------
// com a agenda ligada e o serviço de reuniões acrescentado no Google, a sala nasce junto com o compromisso. Sem isso, a pessoa cria e cola o link
export async function criarSala(C, D, a, depois) { const s = Gg.ligado(cfg.ler()) ? await Lg.situacao() : null; return s?.sala ? sozinha(C, D, a, depois) : janelaSala(C, D, a, depois); }
async function sozinha(C, D, a, depois) {
  let fora = false; const m = C.modal('<h2>Criando a sala</h2><p role="status">A reunião já está marcada. O Google Meet devolve o link em alguns segundos…</p>', [{ t: 'Deixar para depois', f: () => { fora = true; depois(); } }]); m.onclick = null;
  let o = null; for (let i = 0; i < 2 && !fora; i++) { await Lg.guardar(s => { delete s.env[`t-${a.id}`]; }); await Promise.race([Lg.sincronizar(), new Promise(r => setTimeout(r, 30000))]); o = await db.ler('atividades', a.id); if (!o || !Re.semSala(o)) break; }
  if (fora) return undefined; m.remove(); await depois(); if (!o) return undefined; if (cheio(o.link)) return avisarReuniao(C, D, o, depois);
  const { erro } = await Lg.situacao(); return janelaSala(C, D, o, depois, { motivo: erro ? erro.m : 'O Google não devolveu a sala desta vez.' });
}
// op: { motivo, troca }. Guarda o link em qualquer reunião já gravada
export function janelaSala(C, D, a, depois, op = {}) {
  const E = cfg.ler(), { c } = partes(D, a), k = pessoas(c, a).find(p => cheio(p.email)), direto = Gg.ligado(E) || op.troca, abre = u => window.open(u, '_blank', 'noopener'), url = Re.linkGoogle(a, { c, email: k?.email, E });
  const sala = '<p>No Google Meet, toque em <b>Nova reunião</b> e em <b>Criar uma reunião para depois</b>.</p>';
  const m = C.modal(`<h2>${op.troca ? 'Trocar o link da reunião' : 'Criar a sala no Google Meet'}</h2><p class="mini">${esc(junta([a.titulo, c && R.nomeCli(c), quando(a)]))}</p>${op.motivo ? `<p class="aviso">${esc(op.motivo)} Dá para criar por aqui.</p>` : ''}
    <ol class="gg-p"><li><b>Crie a sala</b>${direto ? `${sala}<button type="button" class="btn prim" data-abre="meet">Abrir o Google Meet</button>` : `<p>O Google abre com o dia, a hora e a sala já preenchidos${k ? `, e com ${esc(k.email.trim())} como convidado` : ''}. Toque em <b>Salvar</b>${k ? ' e em <b>Enviar</b>, para o cliente receber o convite' : ''}.</p><button type="button" class="btn prim" data-abre="agenda">Abrir o Google Agenda</button>`}</li>
    <li><b>Traga o link</b><p>${direto ? 'Copie o link que o Meet mostrar' : 'No compromisso, copie o link que fica em <b>Participar com o Google Meet</b>'} e cole aqui. Pode ser o texto inteiro do convite.</p><div class="reu-c"><label class="fld"><span>Link da reunião</span><textarea class="cresce" rows="1" id="reul" placeholder="meet.google.com/abc-defg-hij" autocapitalize="off" autocorrect="off" spellcheck="false"></textarea></label><button type="button" class="btn sec" data-cola>Colar</button></div><div data-r role="status"></div></li></ol>
    ${direto ? '' : `<details class="mais"><summary>Só a sala, sem pôr na agenda do Google</summary>${sala}<button type="button" class="btn sec" data-abre="meet">Abrir o Google Meet</button></details>`}`, [{ t: 'Deixar para depois', f: () => { if (!op.troca) C.toast('A reunião está marcada. Para colar o link depois, toque nela na agenda.', 5000); depois(); } }, { t: 'Guardar o link', prim: true, f: () => {} }]);
  m.onclick = null; const tx = m.querySelector('#reul'), r = m.querySelector('[data-r]'), diz = t => { r.innerHTML = t ? `<p class="aviso">${esc(t)}</p>` : ''; };
  let foi = false; m.querySelectorAll('[data-abre]').forEach(b => { b.onclick = () => { foi = b.dataset.abre === 'agenda'; abre(foi ? url : Re.MEET); }; }); tx.addEventListener('input', () => diz(''));
  m.querySelector('[data-cola]').onclick = async () => { let t = ''; try { t = await navigator.clipboard.readText(); } catch { t = ''; } if (cheio(t)) { tx.value = t.trim().replace(/\s+/g, ' '); const l = Re.lerLink(t); if (l.url) { tx.value = l.url; diz(''); } else diz(l.erro); } else { tx.focus(); C.toast('Toque no campo, segure e escolha Colar.', 3500); } };
  m.querySelector('.mbot .prim').onclick = async () => {
    const l = Re.lerLink(tx.value); if (l.erro) return diz(l.erro); const o = await db.ler('atividades', a.id); if (!o) { m.remove(); return depois(); }
    o.link = l.url; o.meio = 'meet'; delete o.sala; if (foi) o.noGoogle = { data: o.data, hora: o.hora }; await db.gravar('atividades', o); m.remove(); await depois(); if (o.data >= G.hojeISO() && !o.feitoEm && Re.falta(o)) avisarReuniao(C, D, o, depois); else C.toast('Link guardado.'); return undefined;
  };
  return m;
}

// ---------- avisar ----------
const TIT = { novo: 'Avisar o cliente', hora: 'Avisar a mudança', mudou: 'Avisar a mudança', link: 'Mandar o link', '': 'Lembrar o cliente' };
export function avisarReuniao(C, D, a, depois) {
  const E = cfg.ler(), { s, c } = partes(D, a), q = Re.falta(a), onde = endereco(a, c, s);
  return janelaMensagem(C, { t: TIT[q], sub: junta([c && R.nomeCli(c), quando(a)]), c, ds: pessoas(c, a), sem: 'Esta reunião está sem cliente. Copie a mensagem e envie por onde quiser.', assunto: `${Re.titulo(a)}: ${E.nome}`, texto: k => Re.convite(a, { oi: ola(k, c), E, tel: k?.telefone || '', onde }),
    meio: Re.semSala(a) ? '<div class="aviso acao"><span>A sala ainda não foi criada, e a mensagem vai sem o link.</span><button type="button" class="btn sec mini-btn" data-sala>Criar a sala</button></div>' : foraDoGoogle(a) ? `<div class="aviso acao"><span>No Google Agenda, esta reunião ainda está em ${G.dataBR(a.noGoogle.data).slice(0, 5)}, às ${esc(Ag.falaHora(a.noGoogle.hora))}. Mude lá também, para o convite acompanhar.</span><a class="btn sec mini-btn" data-la href="${Gg.linkDia(a.noGoogle.data)}" target="_blank" rel="noopener">Abrir</a></div>` : '',
    anotar: async () => { const o = await db.ler('atividades', a.id); if (!o) return; o.avisado = { em: G.hojeISO(), q: Re.marca(a) }; a.avisado = o.avisado; await db.gravar('atividades', o); }, fim: depois,
    ligar: m => { const b = m.querySelector('[data-sala]'), g = m.querySelector('[data-la]'); if (b) b.onclick = () => { m.remove(); criarSala(C, D, a, depois); }; if (g) g.addEventListener('click', async () => { const o = await db.ler('atividades', a.id); if (o) { o.noGoogle = a.noGoogle = { data: a.data, hora: a.hora }; await db.gravar('atividades', o); } }); } });
}
// o que dá para fazer com a reunião no Meu dia e na agenda. fora: abre em outra aba
export function acoesReuniao(C, D, a, re) {
  const l = [], q = Re.falta(a), hoje = a.data <= G.hojeISO(), { c } = partes(D, a);
  if (cheio(a.link)) l.push({ t: 'Entrar na reunião', h: a.link, fora: true, p: hoje || !q }); else if (faltaSala(a)) l.push({ t: 'Criar a sala', f: () => criarSala(C, D, a, re), p: true });
  if (c && a.hora && a.data >= G.hojeISO()) l.push({ t: TIT[q], f: () => avisarReuniao(C, D, a, re), p: !!q && !l.some(x => x.p) }); return l;
}
