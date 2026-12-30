// Aba Proposta da ficha do serviço: preço, formas de pagamento, formato (completa ou resumida), quadro do valor, capa, textos, recursos e envio.
// Os textos-padrão e as contas estão em propostas.js; os PDFs, em pdfproposta.js (resumida e recibo) e pdfcomercial.js (completa).
import * as db from './db.js';
import * as cfg from './config.js';
import * as G from './gestao.js';
import * as R from './clientes.js';
import * as K from './cartao.js';
import * as T from './propostas.js';
import { recursosDe, idsDoServico, recursosDaProposta } from './recursos.js';
import { plural } from './analise.js';
import { botaoProposta as botaoIA } from './telaia.js';
import { esc, campo, chips, dinheiro, numero, chave, ligarCampos, telaArquivo } from './campos.js';

import { destinos, janelaMensagem } from './cobrar.js';
import { janelaNegociar } from './negociar.js';
import { dica } from './prazo.js';
import { guardarFoto, naTela } from './guarda.js';
import { usados } from './sinc.js';
import * as X from './propextra.js';
import { pode } from './acesso.js';

const { cheio } = R;
let aberta = '';   // a parte aberta continua aberta quando a tela é refeita
// visitas técnicas pagas por este cliente que ainda não foram abatidas de nenhuma proposta
export function visitasPagas(D, s) {
  const ja = new Set(D.servicos.flatMap(x => (x.prop?.comp || []).map(l => l.de).filter(Boolean)));
  return D.servicos.filter(x => G.ehVisita(x.tipo) && x.id !== s.id && x.clienteId && x.clienteId === s.clienteId && !ja.has(x.id)).map(x => ({ s: x, v: G.r2(G.soma(D.lancamentos.filter(l => l.servicoId === x.id && l.tipo === 'rec' && l.pago))) })).filter(x => x.v > 0);
}
// x: o que a ficha do serviço empresta: { C, D, s, re, pagina, guardar, grava, c cliente, ed imóvel }
export function telaProposta({ C, D, s, re, pagina, guardar, grava, c, ed }) {
  const E = cfg.ler(), P = G.precos(E), { $ } = C, pr = (s.prop ||= {}), t = G.tipoServ(s.tipo), env = !!s.propEm, pag = T.pagDe(s, P), modo = T.modoDe(s), cheia = modo === 'c', rt = E.engenheiros.find(e => e.id === E.rtId) || E.engenheiros[0], mudou = env && s.enviado && (s.enviado.valor !== s.valor || s.enviado.rev !== (s.rev || 0));
  const prox = () => G.proximoNumero([...D.servicos.map(x => x.numero), ...usados('servicos')]), rv = n => String(n).padStart(2, '0'), ate = K.semJuros(P), vis = visitasPagas(D, s), comp = T.compDe(E, s), soma = T.somaComp(comp), difere = cheia && soma !== null && s.valor > 0 && Math.abs(soma - s.valor) > 0.009;
  const det = (k, tit, sub, corpo) => `<details class="mais" data-pt="${k}" ${aberta === k ? 'open' : ''}><summary>${tit} <small>${sub}</small></summary><div class="form">${corpo}</div></details>`, meu = k => (pr[k] !== undefined ? '<b class="t">mudado aqui</b> · ' : '');
  const texto = ([k, r, a]) => { const v = T.textoDe(E, s, k), n = T.linhas(v).length; return det(k, r, meu(k) + (T.ehTexto(k) ? esc(v.replace(/\n+/g, ' ').slice(0, 70)) + (v.length > 70 ? '…' : '') || 'vazio' : n ? plural(n, 'item', 'itens') : 'vazio'), `<label class="fld"><span>${a}</span><textarea data-tx="${k}" rows="4">${esc(v)}</textarea></label>${pr[k] !== undefined ? `<button type="button" class="btn link" data-tv="${k}">Voltar ao texto do modelo</button>` : ''}`); };
  // taxa do cartão: já está no preço, falta embutir ou ainda não há tabela de taxas
  const taxa = () => {
    if (t.mensal || !(s.valor > 0) || !pag.cartao) return ''; const tb = K.taxaBase(P), dela = x => G.r2(s.valor * (1 - x)), vz = ate > 1 ? `em ${ate} vezes` : 'à vista'; if (T.jaNoPreco(s)) return `<p class="mini">A taxa do cartão ${vz} já está no preço. Nesse caso, a empresa recebe ${G.brl(dela(s.txEmb))}.</p>`;
    if (!K.temTaxas(P)) return '<p class="mini">Para ver quanto a empresa recebe no cartão, digite as taxas em <a class="t" href="#/gestao/precos/tabela">Preços</a>.</p>'; if (!tb) return '';
    return `<div class="aviso acao"><span>No cartão ${vz}, a empresa recebe ${G.brl(dela(tb))}: a taxa leva ${G.brl(G.r2(s.valor - dela(tb)))}.</span><button type="button" class="btn sec mini-btn" data-emb>Embutir no preço</button></div>`;
  };
  const formas = T.formasDe(s, P), falta = [!cheio(s.prazo) && !t.mensal && !G.ehVisita(s.tipo) && 'O prazo de entrega está vazio.', difere && `A soma do quadro do valor (${G.brl(soma)}) é diferente do valor da proposta.`, cheia && !cheio(E.pix) && !cheio(E.conta) && 'Faltam os dados para pagamento por PIX. <a class="t" href="#/empresa/dados">Preencher</a>'].filter(Boolean);
  const dp = ['contato', 'proposta'].includes(s.etapa) ? dica(D, E, s) : null, rec = cheia ? recursosDe(E) : [], ids = cheia ? idsDoServico(E, s) : [], usa = rec.filter(r => ids.includes(r.id)), semFoto = usa.filter(r => !r.fotos.length).length;
  pagina(`<h2>Preço e prazo</h2><div id="pval" class="form">
      <a class="btn sec" href="#/gestao/precos/s/${s.id}">${s.calc ? 'Refazer o cálculo do preço' : 'Calcular o preço'}</a>
      <div class="linha2">${dinheiro(s, 'valor', t.mensal ? 'Valor por mês' : 'Valor da proposta')}${numero(s, 'prazo', 'Prazo', 'dias úteis', 'inputmode="numeric"')}</div>${dp ? `<p class="mini ${dp.al ? 'al-t' : ''}" id="pzd">${dp.al ? '⚠ ' : ''}${dp.t}${dp.n ? ` <button type="button" class="btn link junto" data-upz>Usar ${plural(dp.n, 'dia', 'dias')}</button>` : ''}</p>` : ''}
      <div class="linha2">${campo({ numero: cheio(s.numero) ? s.numero : prox() }, 'numero', 'Nº da proposta', `placeholder="${prox()}"`)}${campo(s, 'validade', 'Vale até', '', 'date')}</div></div>
    ${vis.map(x => `<div class="aviso acao"><span>Este cliente já pagou ${G.brl(x.v)} pela visita técnica${x.s.numero ? `, proposta ${esc(x.s.numero)}` : ''}.</span><button type="button" class="btn sec mini-btn" data-abv="${x.s.id}">Abater do valor</button></div>`).join('')}${taxa()}
    ${t.mensal ? '' : `<h2>Formas de pagamento</h2><div class="chips" role="group" aria-label="Formas de pagamento que aparecem">${[['pix', `PIX à vista${P.pix ? `, ${G.n1(P.pix * 100)}% de desconto` : ''}`], ['duas', 'PIX em 2 parcelas'], ['cartao', ate > 1 ? `Cartão em até ${ate} vezes, sem juros` : 'Cartão à vista'], ...(pag.c12 ? [['c12', `Cartão em até ${pag.cn} vezes, com taxa`]] : [])].map(([k, x]) => `<button type="button" class="chip ${pag[k] ? 'on' : ''}" aria-pressed="${!!pag[k]}" data-pag="${k}">${x}</button>`).join('')}</div>
      ${s.valor > 0 && formas.length ? `<ul class="formas">${formas.map(o => `<li><b>${esc(o.f)}</b><em>${esc(o.v)}</em><small>${esc(o.c)}</small></li>`).join('')}</ul>` : ''}
      ${pag.duas ? `<div id="pent" class="form">${dinheiro(pag, 'ent', 'Valor da primeira parcela do PIX (vazio: metade)')}</div>` : ''}
      ${s.valor > 0 ? '<button type="button" class="btn sec" data-neg>Negociar o pagamento</button><p class="mini">Para quando o cliente pedir outra condição: desconto ou cartão em até 12 vezes.</p>' : ''}`}
    ${X.blocoRevistoria(D, s)}
    <div id="pmodo" class="topo0">${chips({ modo }, 'modo', 'Formato', [['c', 'Completa: capa e capítulos'], ['r', 'Resumida: duas folhas']], true)}</div>
    ${falta.length ? `<div class="aviso"><b>Antes de enviar</b><ul class="lista-s">${falta.map(x => `<li>${x}</li>`).join('')}</ul></div>` : ''}
    <div class="acoes topo0"><button class="btn prim grande" id="pver">Ver a proposta em PDF</button><button class="btn sec" id="penv">${env ? 'Enviar de novo' : 'Enviar a proposta'}</button>${pode('word') ? '<button class="btn link" id="pword">Baixar em Word, para editar</button>' : ''}</div>
    ${env ? `<p class="mini">Enviada em ${G.dataBR(s.propEm)}${s.rev ? `, revisão ${rv(s.rev)}` : ''}.${mudou ? ' <b class="t">O valor mudou depois do envio.</b>' : ''} Para mandar outra versão, <button class="btn link junto" id="prev">crie a revisão ${rv((s.rev || 0) + 1)}</button>.</p>` : ''}
    <div id="parqs">${X.blocoArquivos(s)}</div>
    <h2>Conteúdo</h2><p class="mini">${s.enviado?.tx ? 'Os textos são os da última versão enviada.' : `Os textos vêm do modelo da empresa para "${esc(t.t)}".`} O que você mudar aqui vale só para esta proposta. Para mudar o modelo, vá em <a class="t" href="#/gestao/precos/textos/${s.tipo}">Textos da proposta</a>.</p>${env ? '' : botaoIA(s)}
    <div class="partes">${cheia ? det('capa', 'Capa', pr.capa ? 'com foto' : 'sem foto', `${campo({ sub: T.textoDe(E, s, 'sub') }, 'sub', 'Linha abaixo do título')}<div class="capa-f">${pr.capa ? '<img data-capa alt="Foto da capa">' : ''}</div><div class="linha2 bts"><label class="btn sec">${pr.capa ? 'Trocar a foto' : '+ Foto do imóvel'}<input type="file" accept="image/*" data-cft hidden></label>${pr.capa ? '<button type="button" class="btn sec" data-cfx>Tirar a foto</button>' : ''}</div>${pr.capa ? campo(pr, 'capaLeg', 'Legenda da foto (opcional)') : ''}`) : ''}
      ${T.partesDe(s).filter(p => !['sub', 'comp'].includes(p[0])).map(texto).join('')}
      ${cheia ? det('rec', 'Recursos técnicos', usa.length ? `${plural(usa.length, 'recurso', 'recursos')}${semFoto ? `, ${semFoto} sem foto` : ''}` : 'nenhum', `<p class="mini">Cite só o que será usado neste serviço. Os textos e as fotos do modelo ficam em <a class="t" href="#/gestao/precos/recursos">Recursos</a>.</p><div class="chips">${rec.filter(r => r.tem || ids.includes(r.id)).map(r => `<button type="button" class="chip ${ids.includes(r.id) ? 'on' : ''}" aria-pressed="${ids.includes(r.id)}" data-rc="${r.id}">${esc(r.t || 'Sem nome')}</button>`).join('') || '<p class="mini">Nenhum recurso cadastrado.</p>'}</div>${usa.map(r => `<label class="fld"><span><b>${esc(r.t)}</b>${r.fotos.length ? ` · ${plural(r.fotos.length, 'foto', 'fotos')}` : ''}</span><textarea data-rx="${r.id}" rows="3">${esc(pr.recTx?.[r.id] ?? r.x)}</textarea></label>`).join('')}`) : ''}
      ${cheia ? det('comp', 'Quadro do valor', soma === null ? plural(comp.length, 'item incluso', 'itens inclusos') : `soma ${G.brl(soma)}`, `<p class="mini">Aparece no capítulo "Investimento", antes do total.</p>${comp.map((l, i) => `<div class="cmp-l" data-cl="${i}">${campo(l, 't', `Item ${i + 1}`)}<div class="linha-c"><div class="chips">${[['', 'Incluso'], ['val', 'Valor'], ['abat', 'Abatimento']].map(([k, r]) => `<button type="button" class="chip ${l.k === k ? 'on' : ''}" aria-pressed="${l.k === k}" data-ck="${k}">${r}</button>`).join('')}</div>${l.k ? dinheiro(l, 'v', l.k === 'val' ? 'Valor' : 'Quanto abate') : ''}<button type="button" class="rem" data-cx aria-label="Excluir o item ${i + 1}">🗑</button></div></div>`).join('')}<button type="button" class="btn sec" data-cmais>+ Item</button>
        ${soma === null ? '' : `<p class="${difere ? 'aviso' : 'mini'}">Soma dos itens: <b>${G.brl(soma)}</b>.${difere ? ` O valor da proposta é ${G.brl(s.valor)}. <button type="button" class="btn link junto" data-csoma>Usar a soma</button>` : ''}</p>`}${pr.comp ? '<button type="button" class="btn link" data-tv="comp">Voltar aos itens do modelo</button>' : ''}
        <div class="linha2">${campo(pr, 'unT', 'Pode ser acrescentado (opcional)', 'placeholder="ex.: apartamento a mais na vistoria"')}${dinheiro(pr, 'unV', 'Valor de cada um')}</div>`) : ''}</div>
    <div id="pmais" class="form">${campo(pr, 'obsPag', 'Observação sobre o pagamento (opcional)', 'placeholder="ex.: valor inclui duas visitas"')}${numero(pr, 'area', t.id === 'assess' ? 'Área comum' : 'Área considerada', 'm²')}</div>
    ${rt?.assinaturaId ? `<div class="chaves" id="pass">${chave(pr, 'assina', `Incluir a assinatura salva de ${esc(rt.nome.split(' ')[0])}`, 'sai no espaço do responsável técnico')}</div>` : ''}`);
  const q = x => C.app.querySelector(x), qs = x => C.app.querySelectorAll(x); if (q('[data-upz]')) q('[data-upz]').onclick = () => { s.prazo = dp.n; guardar(); re(); };
  ligarCampos($('#pval'), s, guardar, k => { if (k === 'valor' || k === 'numero' || k === 'prazo') re(); }); ligarCampos($('#pmais'), pr, guardar); ligarCampos($('#pass'), pr, guardar);
  const mudaPag = x => { pr.pag = { ...(pr.pag || {}), ...x }; guardar(); re(); }; qs('[data-pag]').forEach(b => { b.onclick = () => mudaPag({ [b.dataset.pag]: !pag[b.dataset.pag] }); });
  if ($('#pent')) { const x = { ent: pag.ent || 0 }; ligarCampos($('#pent'), x, () => {}, () => mudaPag({ ent: x.ent || 0 })); } if (q('[data-neg]')) q('[data-neg]').onclick = () => janelaNegociar(C, D, s, re);
  X.ligarRevistoria($('#previ'), D, s, pr, guardar, re); X.ligarArquivos({ C, s, grava, guardar, re });
  const m = { modo }; ligarCampos($('#pmodo'), m, () => { pr.modo = m.modo; guardar(); re(); });
  if (q('[data-emb]')) q('[data-emb]').onclick = () => { const tb = K.taxaBase(P), novo = G.arredonda(s.valor / (1 - tb), P.arred), era = s.valor; C.modal(`<h2>Embutir a taxa no preço?</h2><p>O preço passa de ${G.brl(era)} para <b>${G.brl(novo)}</b>. Assim, mesmo no cartão ${ate > 1 ? `em ${ate} vezes` : 'à vista'}, a empresa recebe perto de ${G.brl(era)}.</p><p class="mini">O preço no PIX também sobe, porque é o mesmo valor de partida.</p>`, [{ t: 'Cancelar' }, { t: 'Embutir', prim: true, f: async () => { T.reajustarComp(s, novo); s.valor = novo; s.txEmb = tb; s.txEmbV = novo; await grava(); re(); } }]); };
  qs('[data-abv]').forEach(b => { b.onclick = async () => { const x = vis.find(y => y.s.id === b.dataset.abv), l = comp.map(y => ({ ...y })), emb = T.jaNoPreco(s); if (!(s.valor > x.v)) return C.toast('Informe antes o valor da proposta.'); if (T.somaComp(l) === null) l.push({ t: s.titulo || t.t, k: 'val', v: s.valor }); l.push({ t: `Abatimento da visita técnica${x.s.numero ? `, proposta ${x.s.numero}` : ''}`, k: 'abat', v: x.v, de: x.s.id }); pr.comp = l; s.valor = G.r2(s.valor - x.v); if (emb) s.txEmbV = s.valor; await grava(); C.toast(cheia ? 'Abatido. Aparece no quadro do valor.' : 'Abatido do valor.', 3500); re(); }; });
  qs('[data-pt]').forEach(d => { d.ontoggle = () => { if (d.open) aberta = d.dataset.pt; else if (aberta === d.dataset.pt) aberta = ''; }; });
  qs('[data-tx]').forEach(el => { const k = el.dataset.tx; el.oninput = () => { if (el.value === T.baseDe(E, s, k)) delete pr[k]; else pr[k] = el.value; guardar(); }; });
  qs('[data-tv]').forEach(b => { b.onclick = () => { delete pr[b.dataset.tv]; guardar(); re(); }; });
  // capa
  const cp = q('[data-pt="capa"]'); if (cp) { const x = { sub: T.textoDe(E, s, 'sub'), capaLeg: pr.capaLeg || '' }; ligarCampos(cp, x, k => { if (k === 'sub') { if (x.sub === T.baseDe(E, s, 'sub')) delete pr.sub; else pr.sub = x.sub; } else pr.capaLeg = x.capaLeg; guardar(); }); }
  if (q('[data-capa]')) C.urlFoto(pr.capa).then(u => { const i = q('[data-capa]'); if (i && u) i.src = u; });
  if (q('[data-cft]')) q('[data-cft]').onchange = async e => { const f = e.target.files[0], volta = naTela(re); if (!f) return; const id = await guardarFoto(f, 2000); if (!id) return; const ant = pr.capa; pr.capa = id; await grava(); if (ant && ant !== s.enviado?.capa) await db.excluirFoto(ant); volta(); };
  if (q('[data-cfx]')) q('[data-cfx]').onclick = async () => { const ant = pr.capa; delete pr.capa; await grava(); if (ant !== s.enviado?.capa) await db.excluirFoto(ant); re(); };
  // recursos
  qs('[data-rc]').forEach(b => { b.onclick = () => { const id = b.dataset.rc; pr.rec = ids.includes(id) ? ids.filter(x => x !== id) : rec.map(r => r.id).filter(x => x === id || ids.includes(x)); guardar(); re(); }; });
  qs('[data-rx]').forEach(el => { const id = el.dataset.rx, r = rec.find(x => x.id === id); el.oninput = () => { const o = (pr.recTx ||= {}); if (el.value === r.x) delete o[id]; else o[id] = el.value; guardar(); }; });
  // quadro do valor: ao mudar um item, a lista passa a ser desta proposta
  const minha = () => (pr.comp ||= comp.map(x => ({ ...x })));
  qs('[data-cl]').forEach(d => { const i = +d.dataset.cl, x = { ...comp[i] }; ligarCampos(d, x, k => { minha()[i][k] = x[k]; guardar(); }, k => { if (k === 'v') re(); }); d.querySelectorAll('[data-ck]').forEach(b => { b.onclick = () => { minha()[i].k = b.dataset.ck; guardar(); re(); }; }); d.querySelector('[data-cx]').onclick = () => { minha().splice(i, 1); guardar(); re(); }; });
  if (q('[data-cmais]')) q('[data-cmais]').onclick = () => { minha().push({ t: '', k: '', v: 0 }); guardar(); re().then(() => { const l = [...qs('[data-cl] [data-f="t"]')].at(-1); l?.focus(); }); };
  if (q('[data-csoma]')) q('[data-csoma]').onclick = async () => { s.valor = soma; await grava(); re(); }; const cq = q('[data-pt="comp"] .linha2'); if (cq) ligarCampos(cq, pr, guardar);
  // PDF e envio
  const pdf = async (b, f, op) => {
    const x = b.textContent; if (!(s.valor > 0)) return C.toast('Informe o valor da proposta.'); b.disabled = true; b.textContent = 'Montando a proposta…';
    try { if (!cheio(s.numero)) s.numero = prox(); if (!s.validade) s.validade = G.maisDias(s.propEm || G.hojeISO(), P.validade || 30); if (c && !pr.area && ed?.area) pr.area = G.num(ed.area); pr.modo ||= modo; await grava(); await f(await montar(s, c, ed, op), nomeArq(s, c)); }
    catch (e) { console.error(e); C.toast(`Não foi possível montar a proposta: ${e.message}`, 5000); } finally { if (b.isConnected) { b.disabled = false; b.textContent = x; } } };
  $('#pver').onclick = e => pdf(e.currentTarget, async (b, n) => { telaArquivo(C, b, n); });
  $('#penv').onclick = e => pdf(e.currentTarget, async (b, n) => enviar({ C, s, c, ed, grava, re }, b, n));
  if ($('#pword')) $('#pword').onclick = e => pdf(e.currentTarget, async (b, n) => C.entregar(b, n.replace(/\.pdf$/, '.docx'), false), { word: true });
  if ($('#prev')) $('#prev').onclick = async () => { T.novaRevisao(s); await grava(); C.toast(`Revisão ${rv(s.rev)} criada. Ajuste o que mudou e envie.`, 4000); re(); };
}
export async function montar(s, c, ed, op = {}) { return T.modoDe(s) === 'c' ? (await import('./pdfcomercial.js')).gerarPropostaCompleta(s, c, ed, op) : (await import('./pdfproposta.js')).gerarProposta(s, c, ed, op); }
export const nomeArq = (s, c) => `Proposta ${s.numero.replace(/[\\/:*?"<>|]+/g, '-')}${s.rev ? ` rev ${String(s.rev).padStart(2, '0')}` : ''} - ${c ? R.nomeCli(c) : 'cliente'}.pdf`.replace(/[\\/:*?"<>|]+/g, ' ');

// ---------- enviar ----------
export function textoEnvio(s, { quem, c, ed, E, P }) {
  const t = G.tipoServ(s.tipo), nome = quem && (quem.id !== 'cli' || c?.perfil === 'pessoa') && cheio(quem.nome) ? `, ${quem.nome.trim().split(/\s+/)[0]}` : '', fs = t.mensal ? [] : T.formasDe(s, P);
  return [`Olá${nome}! Segue a proposta ${s.numero}${s.rev ? `, revisão ${String(s.rev).padStart(2, '0')},` : ''} para ${(cheio(s.titulo) ? s.titulo : t.t.replace(/^./, x => x.toLowerCase()))}${ed && R.nomeEd(ed) !== R.nomeCli(c) ? `, ${R.nomeEd(ed)}` : ''}.`,
    [`Valor: ${G.brl(s.valor)}${t.mensal ? ' por mês' : ''}`, cheio(s.prazo) && `Prazo: ${/^\d+$/.test(String(s.prazo).trim()) ? plural(+s.prazo, 'dia útil', 'dias úteis') : s.prazo}`, s.validade && `Vale até ${G.dataBR(s.validade)}`].filter(Boolean).join('\n'),
    X.revistoriaTexto(s),
    fs.length > 1 ? `Formas de pagamento:\n${fs.map(o => `• ${o.f}: ${o.v}`).join('\n')}` : '', 'Para contratar, responda ACEITO, com o nome completo e o CPF. Qualquer dúvida, estou à disposição.', E.nome].filter(Boolean).join('\n\n').replace(/\u00A0/g, ' ');
}
function enviar({ C, s, c, ed, grava, re }, blob, nome) {
  const E = cfg.ler(), P = G.precos(E), pode = !!navigator.canShare?.({ files: [new File([blob], nome, { type: blob.type })] });
  const marcar = async () => {
    const h = G.hojeISO(); s.propEm = h; s.enviado = { valor: s.valor, rev: s.rev || 0, tx: T.textosDe(E, s), modo: T.modoDe(s), ...(T.modoDe(s) === 'c' ? { comp: T.compDe(E, s).map(x => ({ ...x })), rec: recursosDaProposta(E, s), ...(s.prop?.capa ? { capa: s.prop.capa } : {}) } : {}) };
    if (['contato', 'perdido'].includes(s.etapa)) G.mudarEtapa(s, 'proposta', h); else if (s.etapa === 'proposta') s.hist.push({ em: h, e: 'proposta', obs: s.rev ? `revisão ${String(s.rev).padStart(2, '0')}` : 'reenviada' }); await grava(); C.toast('Proposta marcada como enviada.'); re();
  };
  janelaMensagem(C, { t: 'Enviar a proposta', sub: [`Proposta ${s.numero}`, c && R.nomeCli(c)].filter(Boolean).join('\u00A0· '), c, ds: destinos(c, 'aprova'), assunto: `Proposta ${s.numero}: ${E.nome}`, texto: quem => textoEnvio(s, { quem, c, ed, E, P }),
    meio: `<p class="mini">1. Compartilhe ou salve o PDF. 2. Envie a mensagem. 3. Marque como enviada: o app passa a acompanhar a resposta.</p><button type="button" class="btn sec grande" data-cp>${pode ? 'Compartilhar o PDF' : 'Salvar o PDF'}</button>`,
    ligar: m => { m.querySelector('[data-cp]').onclick = () => C.entregar(blob, nome, pode); }, botoes: [{ t: 'Fechar', f: () => {} }, { t: 'Marcar como enviada', prim: true, f: marcar }] });
}
