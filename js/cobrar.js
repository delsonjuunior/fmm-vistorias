// Cobrança: mensagem pronta com valor, vencimento e PIX. Quem envia é a pessoa: o app só abre o WhatsApp ou o e-mail com o texto.
import * as db from './db.js';
import * as cfg from './config.js';
import * as G from './gestao.js';
import * as R from './clientes.js';
import { lerChave, copiaECola } from './pix.js';
import { esc, chips, ligarCampos } from './campos.js';

const { cheio } = R;
export const emAberto = l => l.tipo === 'rec' && !l.pago && !l.semData && !!l.venc;
export const naHora = (l, h = G.hojeISO()) => emAberto(l) && G.entre(h, l.venc) <= 5;   // vencido, ou perto de vencer
// quem recebe a cobrança vem primeiro; depois o financeiro, o próprio cliente e quem responde por ele
export function destinos(c) {
  if (!c) return []; const K = c.contatos || [], eu = { id: 'cli', nome: c.nome, telefone: c.telefone, email: c.email, papel: '' }, l = [...K.filter(k => k.faz?.includes('cobra')), ...K.filter(k => /^financeiro/i.test(k.papel || '')), eu, R.responsavel(c)];
  return l.filter((x, i) => x && l.indexOf(x) === i && (R.linkZap(x.telefone) || cheio(x.email)));
}
export function texto(l, { c, s, quem, E = cfg.ler(), h = G.hojeISO() }) {
  const n = G.entre(h, l.venc), ed = c?.edifs?.find(e => e.id === s?.edId), px = lerChave(E.pix), pessoa = quem && (quem.id !== 'cli' || c?.perfil === 'pessoa') && cheio(quem.nome) && !/^(administradora|construtora|portaria|conselho)/i.test(quem.papel || '');
  return [`Olá${pessoa ? `, ${quem.nome.trim().split(/\s+/)[0]}` : ''}! Tudo bem?`,
    n < 0 ? `Passando para lembrar deste pagamento, que venceu em ${G.dataBR(l.venc)}:` : n === 0 ? 'Passando para lembrar deste pagamento, que vence hoje:' : `Passando para avisar deste pagamento, que vence em ${G.dataBR(l.venc)}:`,
    [s && `Serviço: ${[cheio(s.titulo) ? s.titulo.trim() : G.tipoServ(s.tipo).t, ed && R.nomeEd(ed)].filter(Boolean).join(', ')}`, cheio(l.desc) && (!s || l.desc.trim() !== G.tipoServ(s.tipo).t) && `Referente a: ${l.desc.trim()}`, `Valor: ${G.brl(l.valor)}`, l.nf === 'ok' && cheio(l.nfNum) && `Nota fiscal: ${l.nfNum.trim()}`].filter(Boolean).join('\n'),
    px?.k && `Chave PIX (${px.tipo}): ${px.v}\nEm nome de: ${(cheio(E.pixNome) ? E.pixNome : cheio(E.razao) ? E.razao : E.nome).trim()}`,
    `${n < 0 ? 'Se já foi pago, desconsidere esta mensagem e, se puder, me envie o comprovante.' : 'Depois de pagar, me envie o comprovante, por favor.'} Qualquer dúvida, estou à disposição.`, E.nome].filter(Boolean).join('\n\n').replace(/\u00A0/g, ' ');
}
// D: dados da gestão (clientes e serviços). depois(): refaz a tela
export function janelaCobrar(C, D, l, depois) {
  const s = D.servicos.find(x => x.id === l.servicoId), c = D.clientes.find(x => x.id === (l.clienteId || s?.clienteId)), E = cfg.ler(), h = G.hojeISO(), ds = destinos(c), px = lerChave(E.pix), x = { para: ds[0]?.id || '' }, n = G.entre(h, l.venc);
  const quem = () => ds.find(d => d.id === x.para) || null, assunto = `Pagamento de ${G.brl(l.valor).replace(/\u00A0/g, ' ')}: ${E.nome}`;
  const m = C.modal(`<h2>Cobrar ${G.brl(l.valor)}</h2><p class="mini">${esc([c && R.nomeCli(c), n < 0 ? `venceu há ${-n} ${n === -1 ? 'dia' : 'dias'}` : n ? `vence em ${G.dataBR(l.venc)}` : 'vence hoje', l.cobr?.length && `cobrado em ${G.dataBR(l.cobr.at(-1)).slice(0, 5)}`].filter(Boolean).join('\u00A0· '))}</p>
    <div class="form">${ds.length > 1 ? `<div data-ds></div>` : ''}<label class="fld"><span>Mensagem</span><textarea id="cmsg" rows="9"></textarea></label></div>
    <div class="linha3 bts"><button class="btn sec" data-cv="copia">Copiar</button><button class="btn sec" data-cv="zap">WhatsApp</button><button class="btn sec" data-cv="mail">E-mail</button></div>
    ${ds.length ? '' : `<p class="mini">${c ? `Para enviar direto, cadastre o telefone ou o e-mail na <a class="t" href="#/c/${c.id}/contatos">ficha do cliente</a>.` : 'Este recebimento está sem cliente. Copie a mensagem e envie por onde quiser.'}</p>`}
    ${px?.k ? '<button class="btn sec grande" data-px>Copiar o código PIX com o valor</button><p class="mini">É o "copia e cola". Mande em outra mensagem: o cliente paga sem digitar a chave nem o valor.</p>' : `<div class="aviso">${px?.erro ? 'A chave PIX da empresa parece errada e não entrou na mensagem.' : 'A empresa ainda não tem chave PIX no app, e ela não entrou na mensagem.'} <a class="t" href="#/empresa/dados">${px?.erro ? 'Conferir a chave' : 'Cadastrar a chave'}</a></div>`}`, [{ t: 'Fechar', prim: true, f: () => depois() }]);
  m.onclick = null; const area = m.querySelector('#cmsg'); let meu = '';
  const oi = t => t.split('\n')[0], por = () => { const t = texto(l, { c, s, quem: quem(), E, h }); if (area.value === meu) area.value = t; else if (oi(area.value) === oi(meu)) area.value = oi(t) + area.value.slice(oi(meu).length); meu = t; m.querySelector('[data-cv="zap"]').disabled = !R.linkZap(quem()?.telefone); m.querySelector('[data-cv="mail"]').disabled = !cheio(quem()?.email); };   // o que a pessoa já mudou no texto fica: só o nome da saudação acompanha
  const des = () => { const b = m.querySelector('[data-ds]'); if (!b) return; b.innerHTML = chips(x, 'para', 'Para quem', ds.map(d => [d.id, [d.nome || 'Cliente', d.papel && R.papelTxt(d)].filter(Boolean).join(', ')])); ligarCampos(b, x, () => {}, () => { x.para ||= ds[0].id; des(); por(); }); };
  des(); por();
  const copiar = async (t, ok) => { try { await navigator.clipboard.writeText(t); } catch { const a = document.createElement('textarea'); a.value = t; m.append(a); a.select(); document.execCommand('copy'); a.remove(); } C.toast(ok, 3500); };
  const anotar = async copiou => { if (l.cobr?.at(-1) === h) return; (l.cobr ||= []).push(h); await db.gravar('lancamentos', l); C.toast(`${copiou ? 'Mensagem copiada. ' : ''}Anotado: cobrado hoje.`, 6000, { t: 'Desfazer', f: async () => { l.cobr.pop(); await db.gravar('lancamentos', l); depois(); } }); };
  m.querySelectorAll('[data-cv]').forEach(b => { b.onclick = async () => { const t = area.value, k = b.dataset.cv, q = quem(); if (k === 'copia') await copiar(t, 'Mensagem copiada.'); else window.open(k === 'zap' ? R.linkZap(q.telefone, t) : `mailto:${encodeURIComponent(q.email.trim())}?subject=${encodeURIComponent(assunto)}&body=${encodeURIComponent(t)}`, k === 'zap' ? '_blank' : '_self'); await anotar(k === 'copia'); }; });
  if (m.querySelector('[data-px]')) m.querySelector('[data-px]').onclick = () => copiar(copiaECola({ chave: E.pix, nome: cheio(E.pixNome) ? E.pixNome : E.razao || E.nome, cidade: E.cidade, valor: G.r2(l.valor) }), 'Código PIX copiado.');
  return m;
}
