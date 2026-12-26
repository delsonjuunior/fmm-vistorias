// Depois da entrega, na tela: as mensagens, os botões de cada lembrete (os mesmos na ficha do serviço e no Meu dia) e as linhas da ficha. As regras ficam em depois.js.
import * as db from './db.js';
import * as G from './gestao.js';
import * as cfg from './config.js';
import * as R from './clientes.js';
import { ICO, titulo, porque, volta, criar, oferece, estado, texto, numArt } from './depois.js';
import { copiar } from './receber.js';
import { destinos, janelaMensagem, ola, nomeDoServ } from './cobrar.js';
import { janelaTarefa } from './telagestao.js';
import { esc, campo, ligarCampos } from './campos.js';
import { ico } from './icones.js';

const { cheio } = R, br = d => G.dataBR(d).slice(0, 5);

// ---------- mensagens ----------
export function mensagem(k, s, { c, quem, E = cfg.ler() }) {
  const ed = c?.edifs?.find(e => e.id === s.edId), doc = G.nomeDoc(s.tipo), de = `${doc} (${nomeDoServ(s, ed)})`, oi = `${ola(quem, c)} Tudo bem?`;
  if (k === 'apr') return [oi, `O ${de} já está com você. Quero explicar os pontos principais e tirar as suas dúvidas.`, `Pode ser por vídeo ou pessoalmente.${c?.perfil === 'cond' ? ' Se preferir, apresento ao conselho ou na assembleia.' : ''} Que dia e horário ficam bons para você?`, E.nome].join('\n\n');
  if (k === 'aval') return [oi, 'Agradeço a confiança no nosso trabalho. Se puder, conte em poucas palavras como foi: a sua opinião ajuda quem ainda não nos conhece.', cheio(E.linkAval) ? E.linkAval.trim() : 'Pode responder por aqui mesmo.', E.nome].join('\n\n');
  const lugar = [cheio(s.titulo) && s.titulo.trim(), ed && R.nomeEd(ed)].filter(Boolean).join(', '), fiz = G.ehVisita(s.tipo) ? `fiz a visita técnica${lugar ? ` (${lugar})` : ''}` : `entreguei o ${de}`;   // a visita de orientação não tem documento
  return [oi, `Em ${G.dataBR(s.entregueEm || s.fimEm || G.hojeISO())}, ${fiz}.`, volta(s.tipo).p, E.nome].join('\n\n');
}

// ---------- ações ----------
// lê de novo antes de gravar: a tela aberta pode estar com uma cópia antiga do serviço. Sem data em x, a do lembrete continua
const por = async (s, k, x) => { const y = await db.ler('servicos', s.id); if (!y?.pos?.[k]) return; y.pos[k] = { d: y.pos[k].d, ...x }; await db.gravar('servicos', y); if (s.pos) s.pos[k] = y.pos[k]; };
// o que fazer em cada lembrete, na ordem dos botões: { t texto, f função, p principal }. Usado na ficha do serviço e no Meu dia. re(): refaz a tela
export function acoesDepois(C, D, s, k, re) {
  const h = G.hojeISO(), c = D.clientes.find(x => x.id === s.clienteId), art = numArt(D, s);
  const desfaz = { t: 'Desfazer', f: async () => { await por(s, k, {}); re(); } }, marcar = (x, tx) => async () => { await por(s, k, x); await re(); C.toast(tx, 6000, desfaz); }, feito = t => ({ t, f: marcar({ ok: h }, `Feito: ${titulo(k, s.tipo).replace(/^./, y => y.toLowerCase())}.`) }), nao = { t: 'Não se aplica', f: marcar({ nao: true }, 'O app não lembra mais disto neste serviço.') };
  const escrever = t => ({ t, p: true, f: () => janelaMensagem(C, { t: titulo(k, s.tipo), sub: [c && R.nomeCli(c), G.tipoServ(s.tipo).t].filter(Boolean).join('\u00A0· '), c, ds: destinos(c, k === 'apr' ? 'laudo' : 'aprova'), texto: quem => mensagem(k, s, { c, quem }), assunto: `${G.tipoServ(s.tipo).t}: ${cfg.ler().nome}`,
    extra: k === 'aval' ? `<p class="mini">${porque(k)}${cheio(cfg.ler().linkAval) ? '' : ' Para o cliente avaliar por lá, cole o endereço em <a class="t" href="#/empresa/dados">Empresa</a>.'}</p>` : '',
    // a conversa para marcar a apresentação ainda não é a apresentação: o app lembra de novo em três dias úteis
    anotar: async () => { if (k === 'apr') { const d = G.maisUteis(h, 3); await por(s, k, { d }); C.toast(`Anotado. O app lembra em ${br(d)}, se a apresentação não for marcada.`, 6000); } else { await por(s, k, { ok: h }); C.toast('Anotado como feito.', 6000, desfaz); } }, fim: re }) });
  // já marcada na agenda: feita aqui, feita lá também
  const tar = k === 'apr' && estado(D, s).find(y => y.k === k)?.tar, faz = async em => { tar.feitoEm = em; await db.gravar('atividades', tar); await re(); };
  if (tar) return [{ t: 'Já apresentei', p: true, f: async () => { await faz(h); C.toast(`Feito: ${titulo(k, s.tipo).replace(/^./, y => y.toLowerCase())}.`, 6000, { t: 'Desfazer', f: () => faz('') }); } }, { t: 'Abrir a tarefa', f: () => janelaTarefa(C, D, tar, re) }];
  if (k === 'apr') return [escrever('Combinar a data'), { t: 'Marcar na agenda', f: () => janelaTarefa(C, D, G.tarefaNova({ tipo: 'Apresentar o laudo', titulo: titulo(k, s.tipo), data: G.maisUteis(h, 1), hora: '10:00', servicoId: s.id, clienteId: s.clienteId, quem: s.resp || '' }), re, true) }, feito('Já apresentei'), nao];
  if (k === 'art') return [{ ...feito('Já dei baixa'), p: true }, ...(art ? [{ t: 'Copiar o nº da ART', f: () => copiar(C, art, 'Número copiado.') }] : []), nao];
  if (k === 'aval') return [escrever('Escrever'), feito('Já pedi'), nao];
  return volta(s.tipo).sem ? [{ ...feito('Já conferi'), p: true }, nao] : [escrever('Escrever'), feito('Já falei'), nao];
}

// ---------- ficha do serviço ----------
// as linhas da ficha, entre a próxima ação e os dados do cliente. Serviço entregue antes desta versão ganha um botão para criar os lembretes
export function blocoDepois(D, s) {
  if (!['entregue', 'fim'].includes(s.etapa)) return ''; const l = estado(D, s);
  if (oferece(s, cfg.ler())) return '<div class="aviso neutro acao"><span>O app pode lembrar do que vem depois da entrega: apresentar o trabalho, dar baixa na ART, pedir uma avaliação e voltar a falar com o cliente.</span><button type="button" class="btn sec mini-btn" data-pos-cria>Criar os lembretes</button></div>';
  return l.length ? `<h2>Depois da ${G.ehVisita(s.tipo) ? 'visita' : 'entrega'} <small>${l.every(x => x.ok || x.nao) ? 'tudo resolvido' : ''}</small></h2><div class="fazer dep">${l.map(x => `<button type="button" class="faz ${x.ok ? 'resolv' : x.nao ? 'resolv na' : ''}" data-pos="${x.k}"><i>${ico(x.ok ? 'concluir' : ICO[x.k])}</i><span><b>${esc(x.t)}</b><small>${esc(texto(x))}</small></span><em aria-hidden="true">›</em></button>`).join('')}</div>` : '';
}
export function ligarDepois(C, D, s, re, cx = C.app) {
  const b = cx.querySelector('[data-pos-cria]'); if (b) b.onclick = async () => { criar(s, cfg.ler()); await db.gravar('servicos', s); await re(); C.toast('Lembretes criados. Eles aparecem no Meu dia quando chegar a data.', 4500); };
  cx.querySelectorAll('[data-pos]').forEach(y => { y.onclick = () => janelaDepois(C, D, s, y.dataset.pos, re); });
}
function janelaDepois(C, D, s, k, re) {
  const h = G.hojeISO(), x = estado(D, s).find(y => y.k === k), art = k === 'art' && numArt(D, s), o = { d: x.d }, fim = x.ok || x.nao, ac = fim ? [] : acoesDepois(C, D, s, k, re); let mudou = false; const sair = async () => { m.remove(); if (mudou) await re(); };
  const m = C.modal(`<h2>${esc(x.t)}</h2><p>${esc(porque(k, s.tipo))}</p>${art ? `<p class="mini">Nº da ART: <b>${esc(art)}</b></p>` : ''}${fim || x.tar ? `<p class="mini">${esc(texto(x).replace(/^./, y => y.toUpperCase()))}.</p>` : `<div class="form">${campo(o, 'd', 'Lembrar em', `min="${h}"`, 'date')}</div>`}${ac.length ? `<div class="opcoes">${ac.map((a, i) => `<button type="button" class="btn ${a.p ? 'prim' : 'sec'}" data-ap="${i}">${esc(a.t)}</button>`).join('')}</div>` : ''}`,
    [{ t: 'Fechar', f: () => { if (mudou) re(); } }, ...(fim && (s.pos[k].ok || x.nao) ? [{ t: 'Voltar a lembrar', f: async () => { await por(s, k, { d: x.d > h ? x.d : G.maisUteis(h, 1) }); re(); } }] : [])]);
  ligarCampos(m, o, async () => { if (!/^\d{4}-\d\d-\d\d$/.test(o.d) || o.d < h) return; mudou = true; await por(s, k, { d: o.d }); });
  m.onclick = e => { if (e.target === m) sair(); }; m.querySelectorAll('[data-ap]').forEach(b => { b.onclick = async () => { await sair(); ac[+b.dataset.ap].f(); }; });
}
