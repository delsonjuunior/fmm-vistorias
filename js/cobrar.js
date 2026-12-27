// Mensagens prontas: cobrança, resposta a um pedido, retomada de proposta e condições de pagamento. Quem envia é a pessoa: o app só abre o WhatsApp ou o e-mail com o texto.
import * as db from './db.js';
import * as cfg from './config.js';
import * as G from './gestao.js';
import * as R from './clientes.js';
import * as K from './cartao.js';
import { lerChave } from './pix.js';
import { criarLink, lerTag } from './link.js';
import { codigoPix, copiar, janelaQr, janelaBaixa } from './receber.js';
import { esc, campo, chips, dinheiro, ligarCampos, janela } from './campos.js';

const { cheio } = R, semNb = t => t.replace(/\u00A0/g, ' ');
export const emAberto = l => l.tipo === 'rec' && !l.pago && !l.semData && !!l.venc;
export const naHora = (l, h = G.hojeISO()) => emAberto(l) && G.entre(h, l.venc) <= 5;   // vencido, ou perto de vencer
// quem cuida daquilo vem primeiro (cobra, aprova…); na cobrança, depois vem o financeiro. Em seguida, o próprio cliente e quem responde por ele
export function destinos(c, faz = 'cobra') {
  if (!c) return []; const L = c.contatos || [], eu = { id: 'cli', nome: c.nome, telefone: c.telefone, email: c.email, papel: '' }, l = [...L.filter(k => k.faz?.includes(faz)), ...(faz === 'cobra' ? L.filter(k => /^financeiro/i.test(k.papel || '')) : []), eu, R.responsavel(c)];
  return l.filter((x, i) => x && l.indexOf(x) === i && (R.linkZap(x.telefone) || cheio(x.email)));
}
const ehPessoa = (quem, c) => quem && (quem.id !== 'cli' || c?.perfil === 'pessoa') && cheio(quem.nome) && !/^(administradora|construtora|portaria|conselho)/i.test(quem.papel || '');
export const ola = (quem, c) => `Olá${ehPessoa(quem, c) ? `, ${quem.nome.trim().split(/\s+/)[0]}` : ''}!`;
export const nomeDoServ = (s, ed) => [cheio(s.titulo) ? s.titulo.trim() : G.tipoServ(s.tipo).t, ed && R.nomeEd(ed)].filter(Boolean).join(', ');
const linkVale = l => !!l.link?.url && G.r2(l.link.valor) === G.r2(l.valor);   // mudou o valor depois de criar o link: ele não serve mais

// ---------- textos ----------
export function texto(l, { c, s, quem, E = cfg.ler(), h = G.hojeISO() }) {
  const n = G.entre(h, l.venc), ed = c?.edifs?.find(e => e.id === s?.edId), px = lerChave(E.pix);
  return semNb([`${ola(quem, c)} Tudo bem?`,
    n < 0 ? `Passando para lembrar deste pagamento, que venceu em ${G.dataBR(l.venc)}:` : n === 0 ? 'Passando para lembrar deste pagamento, que vence hoje:' : `Passando para avisar deste pagamento, que vence em ${G.dataBR(l.venc)}:`,
    [s && `Serviço: ${nomeDoServ(s, ed)}`, cheio(l.desc) && (!s || l.desc.trim() !== G.tipoServ(s.tipo).t) && `Referente a: ${l.desc.trim()}`, `Valor: ${G.brl(l.valor)}`, l.nf === 'ok' && cheio(l.nfNum) && `Nota fiscal: ${l.nfNum.trim()}`].filter(Boolean).join('\n'),
    px?.k && l.forma !== 'Cartão' && `Chave PIX (${px.tipo}): ${px.v}\nEm nome de: ${(cheio(E.pixNome) ? E.pixNome : cheio(E.razao) ? E.razao : E.nome).trim()}`, linkVale(l) && `Para pagar com cartão: ${l.link.url}`,
    `${n < 0 ? 'Se já foi pago, desconsidere esta mensagem e, se puder, me envie o comprovante.' : 'Depois de pagar, me envie o comprovante, por favor.'} Qualquer dúvida, estou à disposição.`, E.nome].filter(Boolean).join('\n\n'));
}
// resposta a um pedido: pede só o que ainda falta para montar a proposta
export function textoPedido(s, { c, ed, quem, E = cfg.ler() }) {
  const cond = c?.perfil === 'cond', falta = [!cheio(ed?.endereco) && 'Endereço completo do imóvel', !(G.num(ed?.area) > 0) && (cond ? 'Número de blocos, pavimentos e unidades' : 'Área aproximada, em m²'), ['invest', 'parecer', 'const'].includes(s.tipo) && 'Fotos do problema e quando ele começou', ['receb', 'areas', 'obra'].includes(s.tipo) && 'Data prevista para a entrega e o memorial descritivo', 'Um bom horário para conversarmos'].filter(Boolean);
  return [`${ola(quem, c)} Aqui é da ${E.nome}. Recebi o seu pedido sobre ${G.tipoServ(s.tipo).id === 'outro' ? 'o serviço' : G.tipoServ(s.tipo).t.replace(/^./, x => x.toLowerCase())}${cheio(ed?.cidade) ? `, em ${ed.cidade.split('/')[0].trim()}` : ''}.`, `Para preparar a proposta, preciso de:\n${falta.map(f => `• ${f}`).join('\n')}`, 'Pode responder por aqui mesmo.', E.nome].join('\n\n');
}
export function textoRetomar(s, { c, ed, quem, E = cfg.ler(), h = G.hojeISO() }) {
  const n = s.validade ? G.entre(h, s.validade) : null;
  return [`${ola(quem, c)} Tudo bem?`, `${s.propEm ? `Em ${G.dataBR(s.propEm)}, enviei` : 'Enviei'} a proposta${s.numero ? ` ${s.numero}` : ''} para ${nomeDoServ(s, ed)}. Conseguiu avaliar?`, n === null ? '' : n < 0 ? `O prazo dela terminou em ${G.dataBR(s.validade)}. Se ainda houver interesse, eu renovo.` : `Ela vale até ${G.dataBR(s.validade)}.`, 'Se quiser mudar o escopo ou a forma de pagamento, é só me dizer.', E.nome].filter(Boolean).join('\n\n');
}

// ---------- janela de mensagem ----------
// o: { t título, sub, c cliente, ds destinatários, texto(quem), assunto, meio (html antes da mensagem), extra (html depois dos botões), anotar(copiou), ligar(m, api), fim(), sem (aviso sem contato), livre (sem telefone ou e-mail, a pessoa escolhe o contato no WhatsApp ou no e-mail) }
export function janelaMensagem(C, o) {
  const ds = o.ds || [], x = { para: ds[0]?.id || '' }, quem = () => ds.find(d => d.id === x.para) || null;
  const m = C.modal(`<h2>${esc(o.t)}</h2>${o.sub ? `<p class="mini">${esc(o.sub)}</p>` : ''}
    <div class="form">${o.meio || ''}${ds.length > 1 ? '<div data-ds></div>' : ''}<label class="fld"><span>Mensagem</span><textarea id="cmsg" rows="9"></textarea></label></div>
    <div class="linha3 bts"><button class="btn sec" data-cv="copia">Copiar</button><button class="btn sec" data-cv="zap">WhatsApp</button><button class="btn sec" data-cv="mail">E-mail</button></div>
    ${ds.length ? '' : `<p class="mini">${o.c ? `Para enviar direto, cadastre o telefone ou o e-mail na <a class="t" href="#/c/${o.c.id}/contatos">ficha do cliente</a>.` : o.sem || 'Este serviço está sem cliente. Copie a mensagem e envie por onde quiser.'}</p>`}${o.extra || ''}`, o.botoes || [{ t: 'Fechar', prim: true, f: () => o.fim?.() }]);
  m.onclick = null; const area = m.querySelector('#cmsg'); let meu = '';
  const oi = t => t.split('\n')[0], por = (tudo = false) => { const t = o.texto(quem()); if (tudo || area.value === meu) area.value = t; else if (oi(area.value) === oi(meu)) area.value = oi(t) + area.value.slice(oi(meu).length); meu = t; m.querySelector('[data-cv="zap"]').disabled = !o.livre && !R.linkZap(quem()?.telefone); m.querySelector('[data-cv="mail"]').disabled = !o.livre && !cheio(quem()?.email); };   // o que a pessoa já mudou no texto fica: só o nome da saudação acompanha
  const des = () => { const b = m.querySelector('[data-ds]'); if (!b) return; b.innerHTML = chips(x, 'para', 'Para quem', ds.map(d => [d.id, [d.nome || 'Cliente', d.papel && R.papelTxt(d)].filter(Boolean).join(', ')]), true); ligarCampos(b, x, () => {}, () => { des(); por(); }); };
  m.querySelectorAll('[data-cv]').forEach(b => { b.onclick = async () => { const t = area.value, k = b.dataset.cv, q = quem(); if (k === 'copia') await copiar(C, t, 'Mensagem copiada.'); else window.open(k === 'zap' ? R.linkZap(q?.telefone, t) || `https://wa.me/?text=${encodeURIComponent(t)}` : `mailto:${encodeURIComponent((q?.email || '').trim())}?subject=${encodeURIComponent(o.assunto || '')}&body=${encodeURIComponent(t)}`, k === 'zap' ? '_blank' : '_self'); await o.anotar?.(k === 'copia'); }; });
  des(); por(); o.ligar?.(m, { refazer: () => por(true), texto: () => area.value }); return m;
}

// ---------- cobrar ----------
// D: dados da gestão (clientes e serviços). depois(): refaz a tela
export function janelaCobrar(C, D, l, depois) {
  const s = D.servicos.find(x => x.id === l.servicoId), c = D.clientes.find(x => x.id === (l.clienteId || s?.clienteId)), E = cfg.ler(), h = G.hojeISO(), px = lerChave(E.pix), n = G.entre(h, l.venc), velho = l.link?.url && !linkVale(l);
  const anotar = async copiou => { if (l.cobr?.at(-1) === h) return; (l.cobr ||= []).push(h); await db.gravar('lancamentos', l); C.toast(`${copiou ? 'Mensagem copiada. ' : ''}Anotado: cobrado hoje.`, 6000, { t: 'Desfazer', f: async () => { l.cobr.pop(); await db.gravar('lancamentos', l); depois(); } }); };
  return janelaMensagem(C, { t: `Cobrar ${G.brl(l.valor)}`, sub: [c && R.nomeCli(c), n < 0 ? `venceu há ${-n} ${n === -1 ? 'dia' : 'dias'}` : n ? `vence em ${G.dataBR(l.venc)}` : 'vence hoje', l.cobr?.length && `cobrado em ${G.dataBR(l.cobr.at(-1)).slice(0, 5)}`].filter(Boolean).join('\u00A0· '), c, ds: destinos(c), sem: 'Este recebimento está sem cliente. Copie a mensagem e envie por onde quiser.',
    texto: quem => texto(l, { c, s, quem, E, h }), assunto: `Pagamento de ${semNb(G.brl(l.valor))}: ${E.nome}`, anotar, fim: depois,
    meio: l.forma === 'Cartão' && !linkVale(l) ? `<div class="aviso acao"><span>Pagamento combinado no cartão${l.parc > 1 ? `, em ${l.parc} vezes` : ''}. ${l.meio === 'maq' ? 'Passe na maquininha ou crie o link: ele entra na mensagem.' : 'Crie o link, e ele entra na mensagem.'}</span><button type="button" class="btn sec mini-btn" data-lkc>Criar o link</button></div>` : '',
    extra: `${px?.k ? '<div class="linha2 bts"><button class="btn sec" data-px>Copiar o código PIX</button><button class="btn sec" data-qr>Mostrar o QR Code</button></div><p class="mini">O código é o "copia e cola", já com o valor. Mande em outra mensagem: o cliente paga sem digitar nada.</p>' : `<div class="aviso">${px?.erro ? 'A chave PIX da empresa parece errada e não entrou na mensagem.' : 'A empresa ainda não tem chave PIX no app, e ela não entrou na mensagem.'} <a class="t" href="#/empresa/dados">${px?.erro ? 'Conferir a chave' : 'Cadastrar a chave'}</a></div>`}
      ${linkVale(l) ? `<p class="mini">O link do cartão, criado em ${G.dataBR(l.link.em).slice(0, 5)}, já está na mensagem.</p>` : `${l.forma === 'Cartão' ? '' : '<button class="btn sec grande" data-lkc>Criar um link para pagar com cartão</button>'}${velho ? '<p class="mini">O valor mudou depois do último link: ele saiu da mensagem.</p>' : ''}`}`,
    ligar: m => {
      if (m.querySelector('[data-px]')) { m.querySelector('[data-px]').onclick = () => copiar(C, codigoPix(E, l.valor), 'Código PIX copiado.'); m.querySelector('[data-qr]').onclick = () => { m.remove(); janelaQr(C, { valor: l.valor, sub: [l.desc, c && R.nomeCli(c)].filter(cheio).join('\u00A0· '), fechou: depois, recebi: () => janelaBaixa(C, D, l, depois, { forma: 'PIX' }) }); }; }
      if (m.querySelector('[data-lkc]')) m.querySelector('[data-lkc]').onclick = () => { m.remove(); janelaLink(C, D, l, depois); };
    } });
}

// ---------- link de pagamento ----------
export function janelaLink(C, D, l, depois) {
  const E = cfg.ler(), P = G.precos(E), t = lerTag(E.linkTag), s = D.servicos.find(x => x.id === l.servicoId), ate = K.semJuros(P), x = { valor: l.valor, desc: s ? G.tipoServ(s.tipo).t : l.desc || 'Serviço de engenharia' };
  if (!t?.tag) return C.modal(`<h2>Link de pagamento</h2><p>${t?.erro ? esc(t.erro) : 'Para o app criar o link, ele precisa da InfiniteTag: o nome da empresa na InfinitePay.'}</p><p class="mini">Ela aparece no aplicativo da InfinitePay com um cifrão na frente. Digite no app sem o cifrão. Nenhuma senha é pedida.</p>`, [{ t: 'Fechar', f: depois }, { t: 'Cadastrar', prim: true, f: () => { location.hash = '#/empresa/dados'; } }]);
  const m = janela(C, 'Link de pagamento', `<div>${dinheiro(x, 'valor', 'Valor do link')}</div>${campo(x, 'desc', 'O que o cliente vai ver', 'maxlength="100"')}
    <p class="mini">O app envia à InfinitePay só o valor, esta descrição e a InfiniteTag ${esc(t.tag)}. Dados do cliente não vão.</p>
    <p class="mini">Quem paga a taxa das parcelas é definido na sua conta: em Configurações do Checkout, "Parcelamento e taxas", deixe a empresa pagando até ${ate} ${ate > 1 ? 'vezes' : 'vez'}. Por isso, o valor aqui vai sem acréscimo.</p>
    <div class="aviso">Confira o valor antes: este link não vence, não pode ser cancelado e aceita mais de um pagamento.</div>`, async () => {
    if (!(x.valor > 0)) { C.toast('Informe o valor.'); return false; }
    try { const url = await criarLink({ tag: t.tag, valor: G.r2(x.valor), desc: x.desc, ref: `${l.id}-${(l.link?.n || 0) + 1}` }); l.link = { url, em: G.hojeISO(), valor: G.r2(x.valor), n: (l.link?.n || 0) + 1 }; l.meio = 'link'; await db.gravar('lancamentos', l); } catch (e) { C.toast(e.message, 7000); return false; }
    if (linkVale(l)) { C.toast('Link criado. Ele já está na mensagem.', 3500); janelaCobrar(C, D, l, depois); } else C.modal(`<h2>Link criado</h2><p>Ele é de ${G.brl(x.valor)}, diferente do valor lançado. Por isso não entra sozinho na mensagem de cobrança.</p><p class="mini quebra">${esc(l.link.url)}</p>`, [{ t: 'Fechar', f: depois }, { t: 'Copiar o link', prim: true, f: async () => { await copiar(C, l.link.url, 'Link copiado.'); depois(); } }]); }, { t: 'Criar o link' });
  ligarCampos(m, x, () => {}); return m;
}
