// Guia da visita, na ficha do serviço: a tela em que ele é montado, visto e enviado ao cliente. Regras e textos em guiacliente.js; o PDF em pdfguia.js.
import * as cfg from './config.js';
import * as G from './gestao.js';
import * as R from './clientes.js';
import * as U from './guiacliente.js';
import { plural } from './analise.js';
import { esc, campo, ligarCampos, telaArquivo } from './campos.js';
import { destinos, janelaMensagem, ola } from './cobrar.js';
import { mudaEmpresa } from './acesso.js';

const { cheio } = R, { MAX_AP } = U;
let aberta = '';   // a parte aberta continua aberta quando a tela é refeita
export const INFO_GUIA = {
  guiaPara: ['Para quem é este guia', 'Na vistoria cautelar, o guia é para o morador do imóvel vizinho, que não conhece a empresa nem pediu a visita.\nEscreva o endereço, a data e a hora de cada imóvel, gere o PDF e mande. Depois, troque os dados e gere o do próximo.'],
  guiaTexto: ['Textos do guia', 'Já vêm prontos para este tipo de serviço. Mude o que quiser: a mudança vale só para este guia.\nPara usar o seu texto também nos próximos, toque em "Guardar como modelo".'],
};
// linha da ficha do serviço: em que pé está o guia
export function linhaGuia(D, s) {
  if (!U.temGuia(s)) return ''; const a = U.avisado(D, s), viz = U.doVizinho(s), envs = (viz && s.guia?.envs) || [];
  return `<a class="cartao fino" href="#/s/${s.id}/guia"><b>Guia da visita para ${viz ? 'o vizinho' : 'o cliente'}</b><span>${a === 'mudou' ? `<b class="t">A data ${s.guia.data ? 'mudou' : 'foi marcada'} depois do envio</b>` : envs.length ? `enviado para ${plural(envs.length, 'imóvel', 'imóveis')}` : a ? `enviado em ${G.dataBR(s.guia.em).slice(0, 5)}` : 'o que vai acontecer no dia e o que pedimos'}</span></a>`;
}
// x: o que a ficha do serviço empresta. marcar(): janela da data; outra(): mais uma visita na agenda
export function telaGuia({ C, D, s, re, pagina, guardar, grava, c, ed, marcar, outra }) {
  const E = cfg.ler(), g = s.guia || {}, meu = () => (s.guia ||= {}), viz = U.doVizinho(s), vs = U.visitasDe(D, s), n = U.quantasVis(D, s), p = U.palavraVis(s), t = G.tipoServ(s.tipo), a = U.avisado(D, s), eqs = E.engenheiros.filter(e => cheio(e.nome)), quem = U.idsQuem(E, s), ap = U.recursosGuia(E), ids = U.idsAparelhos(E, s), tx = g.tx || {}, tempo = U.tempoGuia(E, s);
  const x = { tempo, mais: g.mais || '', onde: g.viz?.onde || '', d: g.viz?.d || '', h: g.viz?.h || '' }, chip = (k, v, on, r) => `<button type="button" class="chip ${on ? 'on' : ''}" aria-pressed="${!!on}" data-${k}="${esc(v)}">${esc(r)}</button>`;
  const parte = ([k, r, a2]) => {
    if (k === 'eq') return !ap.length ? '' : `<details class="mais" data-gp="eq" ${aberta === 'eq' ? 'open' : ''}><summary>Aparelhos que ${viz ? 'o morador pode' : 'o cliente vai'} ver <small>${ids.length ? plural(ids.length, 'aparelho', 'aparelhos') : 'nenhum'}</small></summary><div class="form"><div class="chips" role="group" aria-label="Aparelhos">${ap.map(y => chip('ga', y.id, ids.includes(y.id), y.t)).join('')}</div><p class="mini">Cada um sai com uma linha que explica para que serve.</p></div></details>`;
    if (k === 'entre' && n < 2) return ''; const v = U.textoGuia(E, s, k), l = U.linhas(v), mod = tx[k] !== undefined;
    return `<details class="mais" data-gp="${k}" ${aberta === k ? 'open' : ''}><summary>${r} <small>${mod ? '<b class="t">mudado aqui</b> · ' : ''}${k === 'ini' ? `${esc(v.slice(0, 60))}${v.length > 60 ? '…' : ''}` : l.length ? plural(l.length, k === 'fazer' ? 'passo' : 'item', k === 'fazer' ? 'passos' : 'itens') : k === 'entre' ? '<b class="t">escolha um modelo ou escreva</b>' : 'vazio'}</small></summary><div class="form">${k === 'entre' ? `<div class="chips" role="group" aria-label="Modelos">${U.ENTRE.map(([id, r2, l2]) => chip('ge', id, v === l2.join('\n'), r2)).join('')}</div>` : ''}<label class="fld"><span>${a2}</span><textarea data-gt="${k}" rows="${k === 'ini' ? 4 : Math.min(12, Math.max(4, l.length * 2))}">${esc(v)}</textarea></label>${mod ? `<button type="button" class="btn link" data-gv="${k}">Voltar ao texto do modelo</button>` : ''}</div></details>`;
  };
  pagina(`<h2>Guia da visita${viz ? ` ${C.btnI('guiaPara')}` : ''}</h2><p class="mini">Explica ${viz ? 'ao morador do imóvel vizinho' : 'ao cliente'} o que vai acontecer no dia, o que pedimos e o que vem depois. Sai em PDF, com uma mensagem pronta para o WhatsApp.</p>
    ${a === 'mudou' ? `<div class="aviso forte" role="status">${g.data ? 'A data ou a hora mudou depois do envio. Avise de novo.' : 'A data foi marcada depois do envio. Avise o cliente.'}</div>` : a && viz && !cheio(x.onde) ? '' : a ? `<div class="aviso bom" role="status">✓ Enviado em ${G.dataBR(g.em)}.</div>` : ''}
    ${viz ? `<div id="gviz" class="form">${campo(x, 'onde', 'Imóvel que vai ser vistoriado', 'placeholder="ex.: Rua Exemplo, 100, casa 2"')}<div class="linha2">${campo(x, 'd', 'Data', '', 'date')}${campo(x, 'h', 'Hora', '', 'time')}</div></div>${g.envs?.length ? `<p class="mini" id="genvs"><b>Já enviado para:</b><br>${g.envs.map(y => esc([y.onde || 'imóvel sem endereço', y.d && U.quandoFalado(y), `enviado em ${G.dataBR(y.em).slice(0, 5)}`].filter(Boolean).join('\u00A0· '))).join('<br>')}</p>` : ''}`
    : `<div class="aviso neutro acao"><span>${vs.length ? vs.map((v, i) => `${n > 1 ? `${i + 1}ª visita: ` : ''}<b>${esc(n > 1 ? U.quandoFalado(v) : U.quandoFalado(v).replace(/^./, y => y.toUpperCase()))}</b>`).join('<br>') : `A ${p} ainda não tem data. O guia sai com "a combinar".`}</span><button type="button" class="btn sec mini-btn" data-gm>${s.vistoria ? 'Mudar a data' : 'Marcar a data'}</button></div>${n > 1 && vs.length < n ? `<button type="button" class="btn link" data-go>+ Marcar a ${Math.max(2, vs.length + 1)}ª visita na agenda</button>` : ''}`}
    <div id="gdados" class="form">
      ${campo(x, 'tempo', 'Quanto tempo leva no local', 'placeholder="ex.: cerca de 3 horas"')}<div class="chips" role="group" aria-label="Tempos prontos">${U.TEMPOS.map(([y, r]) => chip('gh', y, y === tempo, r)).join('')}</div>
      ${viz ? '' : `<div class="fld"><span>Quantas visitas</span><div class="chips" role="group" aria-label="Quantas visitas">${[1, 2, 3].map(y => chip('gn', y, y === n, y === 1 ? 'Uma' : y === 2 ? 'Duas' : 'Três')).join('')}</div></div>`}
      ${eqs.length ? `<div class="fld"><span>Quem vai</span><div class="chips" role="group" aria-label="Quem vai">${eqs.map(e => chip('gq', e.id, quem.includes(e.id), e.nome)).join('')}</div></div>` : ''}
      ${campo(x, 'mais', 'Quem mais vai (opcional)', 'placeholder="ex.: Fulano, técnico em edificações"')}</div>
    <h2>Textos ${C.btnI('guiaTexto')}</h2><div class="partes">${U.PARTES.map(parte).join('')}</div>
    ${Object.keys(tx).length && mudaEmpresa('guias') ? `<button type="button" class="btn sec" data-gmod>Guardar como modelo de "${esc(t.c)}"</button>` : ''}
    <div class="acoes"><button type="button" class="btn prim grande" data-genv>Enviar ${viz ? 'ao morador' : 'ao cliente'}</button><button type="button" class="btn sec" data-gver>Ver o guia em PDF</button></div>`);
  const q = y => C.app.querySelector(y), qs = y => C.app.querySelectorAll(y);
  ligarCampos(q('#gdados'), x, k => { meu()[k] = x[k]; guardar(); }, k => { if (k === 'tempo') re(); });
  if (viz) ligarCampos(q('#gviz'), x, () => { meu().viz = { onde: x.onde, d: x.d, h: x.h }; guardar(); });
  qs('[data-gh]').forEach(b => { b.onclick = () => { meu().tempo = b.dataset.gh; guardar(); re(); }; }); qs('[data-gn]').forEach(b => { b.onclick = () => { const y = +b.dataset.gn; if (y < vs.length) return C.toast(`Há ${plural(vs.length, 'visita marcada', 'visitas marcadas')} na agenda para este serviço.`, 4000); meu().vis = y; if (y > 1) aberta = 'entre'; guardar(); re(); }; });
  qs('[data-gq]').forEach(b => { b.onclick = () => { const id = b.dataset.gq; meu().quem = quem.includes(id) ? quem.filter(y => y !== id) : eqs.map(e => e.id).filter(y => y === id || quem.includes(y)); guardar(); re(); }; });
  qs('[data-ga]').forEach(b => { b.onclick = () => { const id = b.dataset.ga; if (!ids.includes(id) && ids.length >= MAX_AP) return C.toast(`No guia cabem até ${MAX_AP} aparelhos. Desmarque um antes.`, 4000); meu().eq = ids.includes(id) ? ids.filter(y => y !== id) : ap.map(r => r.id).filter(y => y === id || ids.includes(y)); guardar(); re(); }; });
  if (q('[data-gm]')) q('[data-gm]').onclick = () => marcar(); if (q('[data-go]')) q('[data-go]').onclick = () => outra();
  qs('[data-gp]').forEach(d => { d.ontoggle = () => { if (d.open) aberta = d.dataset.gp; else if (aberta === d.dataset.gp) aberta = ''; }; });
  const por = (k, v) => { const m = (meu().tx ||= {}); if (v === U.baseGuia(E, s, k)) { delete m[k]; if (!Object.keys(m).length) delete s.guia.tx; } else m[k] = v; guardar(); };
  qs('[data-gt]').forEach(el => { el.oninput = () => por(el.dataset.gt, el.value); }); qs('[data-gv]').forEach(b => { b.onclick = () => { por(b.dataset.gv, U.baseGuia(E, s, b.dataset.gv)); re(); }; });
  qs('[data-ge]').forEach(b => { b.onclick = () => { por('entre', U.ENTRE.find(y => y[0] === b.dataset.ge)[2].join('\n')); re(); }; });
  if (q('[data-gmod]')) q('[data-gmod]').onclick = async () => { U.guardarModelo(E, s); cfg.salvar(E); await grava(); C.toast(`Pronto. Os próximos guias de "${t.c}" já nascem com estes textos.`, 4500); re(); };
  const pdf = async (b, f) => {
    const r = b.textContent; b.disabled = true; b.textContent = 'Montando o guia…';
    try { const { gerarGuia } = await import('./pdfguia.js'); await f(await gerarGuia(D, s, c, ed), nomeArq(s, c)); } catch (e) { console.error(e); C.toast(`Não foi possível montar o guia: ${e.message}`, 5000); } finally { if (b.isConnected) { b.disabled = false; b.textContent = r; } }
  };
  q('[data-gver]').onclick = e => pdf(e.currentTarget, async (b, nome) => { telaArquivo(C, b, nome); });
  q('[data-genv]').onclick = e => pdf(e.currentTarget, async (b, nome) => {
    const pode = !!navigator.canShare?.({ files: [new File([b], nome, { type: b.type })] });
    janelaMensagem(C, { t: viz ? 'Enviar ao morador' : 'Enviar o guia', sub: [viz ? U.ondeGuia(s) : c && R.nomeCli(c), vs[0] && U.quandoFalado(vs[0])].filter(Boolean).join('\u00A0· '), c: viz ? null : c, ds: viz ? [] : destinos(c, 'visita'), sem: viz ? 'Este guia é para o morador do imóvel vizinho. Copie a mensagem e mande para ele.' : undefined, assunto: `Guia da ${p}: ${E.nome}`, texto: k => U.mensagemGuia(D, s, { oi: viz ? 'Olá!' : ola(k, c), c, ed, E }),
      meio: `<p class="mini">1. Compartilhe ou salve o PDF. 2. Envie a mensagem. 3. Marque como enviado.</p><button type="button" class="btn sec grande" data-cp>${pode ? 'Compartilhar o PDF' : 'Salvar o PDF'}</button>`,
      ligar: m => { m.querySelector('[data-cp]').onclick = () => C.entregar(b, nome, pode); }, botoes: [{ t: 'Fechar', f: () => {} }, { t: 'Marcar como enviado', prim: true, f: async () => { U.anotarEnvio(D, s); await grava(); C.toast('Guia marcado como enviado.'); re(); } }] });
  });
}
const nomeArq = (s, c) => `Guia da ${U.palavraVis(s)} - ${U.doVizinho(s) ? String(s.guia?.viz?.onde || 'imóvel vizinho').slice(0, 60) : c ? R.nomeCli(c) : 'cliente'}.pdf`.replace(/[\\/:*?"<>|]+/g, ' ');
