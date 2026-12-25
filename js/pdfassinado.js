// Assinatura digital do laudo: o passo a passo (conta gov.br ou certificado) e o lugar do PDF assinado.
// Quem assina é o site do governo ou o programa do certificado. O app vê se o arquivo tem assinatura e se é este laudo; se ela vale, quem diz é o validador oficial.
import * as db from './db.js';
import { esc } from './campos.js';
import { ultimoPdf, dataHora, nDig, mb } from './emissao.js';
import { naTela, noTrabalho, andamento, naoGravou } from './guarda.js';
import { nomeGuardar } from './aparelho.js';
import { palavra } from './laudo.js';

const ASSINADOR = 'https://assinador.iti.br', VALIDADOR = 'https://validar.iti.gov.br', LIMITE = 100;   // sites oficiais e limite do gov.br em MB, conferidos em 24/12/2026
const MB = 1048576;
let C = null, op = {}, modo = 'gov', abriu = '';   // abriu: o PDF para o qual o site do gov.br já foi aberto

// ---------- o que há dentro do arquivo ----------
// Cada assinatura digital diz, em texto puro, que trechos do arquivo ela cobre: /ByteRange [0 tamanho recomeço tamanho]. No vão entre os dois fica a própria assinatura
export async function assinaturas(b) {
  const P = 4 * MB, letras = new TextDecoder('latin1'), ler = async (i, f) => letras.decode(await b.slice(Math.max(0, i), f).arrayBuffer()), achadas = new Map(), l = [];
  for (let i = 0; i < b.size; i += P) for (const m of (await ler(i, i + P + 300)).matchAll(/\/ByteRange\s*\[\s*\d+\s+(\d+)\s+(\d+)\s+(\d+)/g)) achadas.set(m.slice(1).join(), m.slice(1).map(Number));   // 300 a mais: a marca pode cair na emenda de dois pedaços
  for (const [a, r, c] of achadas.values()) {
    const antes = await ler(a - 3000, a), dic = antes.slice(antes.lastIndexOf(' obj') + 1) + (await ler(r, r + 3000)).split('endobj')[0];
    if (/DocTimeStamp|RFC3161/.test(dic)) continue;   // carimbo do tempo: acompanha a assinatura, mas não é de uma pessoa
    const d = /\/M\s*\(D:(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)?(Z|[+-]\d\d)?'?(\d\d)?/.exec(dic), q = d && new Date(`${d[1]}-${d[2]}-${d[3]}T${d[4]}:${d[5]}:${d[6] || '00'}${!d[7] || d[7] === 'Z' ? d[7] || '' : `${d[7]}:${d[8] || '00'}`}`);
    l.push({ fim: r + c, em: q && !isNaN(q) ? q.toISOString() : '' });
  }
  return l;
}
async function comecaIgual(b, o) {
  if (b.size < o.size) return false; const P = 4 * MB, parte = async (f, i) => new Uint8Array(await f.slice(i, Math.min(i + P, o.size)).arrayBuffer());
  for (let i = 0; i < o.size; i += P) { const x = await parte(b, i), y = await parte(o, i); if (x.some((n, j) => n !== y[j])) return false; }
  return true;
}
// Qual dos PDFs guardados é este? A assinatura entra no fim do arquivo, e o começo continua igual. Se quem assinou refez o arquivo, vale o texto das folhas
async function qualPdf(v, b) {
  const l = []; for (const e of [...v.emitidos].reverse()) { const o = await db.lerFoto(e.id); if (o) l.push([e, o]); }
  for (const [e, o] of l) if (await comecaIgual(b, o)) return e;
  const { abrirPdf } = await import('./artpdf.js'), folhas = async f => { const p = await abrirPdf(f), t = []; try { for (let i = 1; i <= p.n; i++) t.push(await p.texto(i)); return t; } finally { p.fechar(); } }, t = await folhas(b);
  for (const [e, o] of l) { const y = await folhas(o); if (y.length <= t.length && y.every((s, i) => t[i].includes(s))) return e; }
  return null;
}

// ---------- guardar ----------
const janela = (t, txt, bts) => new Promise(ok => { C.modal(`<h2>${t}</h2><p>${txt}</p>`, bts.map(([k, r, prim]) => ({ t: k, prim, f: () => ok(r) }))); });
async function receber(f) {
  const v = C.v(), volta = naTela(desenhar), av = andamento('Conferindo o PDF…'); let b, l, e = null;
  try {
    b = new Blob([await f.arrayBuffer()], { type: 'application/pdf' });
    if (!(await b.slice(0, 1024).text()).includes('%PDF-')) return C.toast('Este arquivo não é um PDF.', 4000);
    l = await assinaturas(b); if (l.length) e = await qualPdf(v, b);
  } catch (x) { console.error(x); return C.toast('Este arquivo não abriu. Baixe o PDF assinado de novo.', 5000); } finally { av.fim(); }
  if (!l.length) return janela('Este PDF não tem assinatura digital', 'Pode ser o arquivo que saiu do app, antes de assinar, ou uma cópia impressa em PDF, que perde a assinatura. Volte ao site, use o botão de baixar e escolha aquele arquivo.', [['Entendi', 0, true]]);
  if (Math.max(...l.map(x => x.fim)) > b.size) return janela('O arquivo está incompleto', 'O download parou antes do fim. Baixe o PDF assinado outra vez.', [['Entendi', 0, true]]);
  const ult = ultimoPdf(v), alvo = e || ult;
  if (!e && !await janela(`Este é o ${palavra(v)} certo?`, `O arquivo tem assinatura digital, mas o texto é diferente dos PDFs deste ${palavra(v)} que estão no app.`, [['Guardar assim mesmo', 1], ['Escolher outro', 0, true]])) return;
  if (alvo.id !== ult.id && !await janela('É a assinatura de um PDF anterior', `Ela é do PDF de ${dataHora(alvo.em)}. O ${palavra(v)} já tem um mais novo, de ${dataHora(ult.em)}, que continua sem assinatura digital.`, [['Cancelar', 0], ['Guardar com o anterior', 1, true]])) return;
  if (alvo.dig?.n > l.length && !await janela('Trocar o PDF assinado?', `O que está guardado tem ${nDig(alvo.dig)}, e este tem ${nDig({ n: l.length })}.`, [['Cancelar', 0], ['Trocar', 1, true]])) return;
  const id = db.uid(), agora = new Date().toISOString(); let ant = '';
  try { await db.salvarFoto(id, b); } catch (x) { return naoGravou(x, 'O PDF assinado'); }
  const foi = await noTrabalho(v.id, w => {
    const x = w.emitidos.find(y => y.id === alvo.id); if (!x) return false; ant = x.dig?.id; x.entregue ||= agora; if (x === w.emitidos.at(-1)) w.mudaOk = false;
    x.dig = { id, em: agora, nome: `${x.nome.replace(/\.pdf$/i, '')} - assinado.pdf`, tam: b.size, n: l.length, quando: l.map(y => y.em).sort().at(-1), ...(e ? {} : { outro: true }) };
  });
  if (!foi) { await db.excluirFoto(id); return; }
  if (ant) C.soltarFoto(ant); volta(); C.toast('PDF assinado guardado.');
}

// ---------- telas ----------
export function cartaoAssinar(v) {
  const e = ultimoPdf(v), d = e?.dig, vale = d && !v.mudou; if (!e) return '';
  const txt = vale ? `${nDig(d)}. Conferir, enviar ou trocar o arquivo` : d ? `O ${palavra(v)} mudou depois do PDF assinado. Gere outro e assine de novo` : `${v.tipoLaudo === 'cautelar' ? 'Recomendada na cautelar, para comprovar a data. ' : ''}Gratuita pela conta gov.br: veja o passo a passo e guarde aqui o PDF assinado`;
  return `<a class="cartao fino" href="#/v/${v.id}/assinar"><b>${vale ? 'Assinado digitalmente ✓' : 'Assinatura digital'}</b><span>${txt}</span></a>`;
}
// op: { volta: tela de onde se veio, nomes: quem assina o laudo, quando são duas pessoas }
export function telaAssinar(ctx, opc) { C = ctx; op = opc; return desenhar(); }
async function desenhar() {
  const v = C.v(), e = ultimoPdf(v), d = e?.dig, b = e && await db.lerFoto(e.id), s = d ? await db.lerFoto(d.id) : null; if (C.v() !== v || location.hash !== `#/v/${v.id}/assinar`) return;
  const $ = C.$, sobre = `<p class="mini">Mostra quem assinou e acusa mudança feita depois. A assinatura desenhada no app é só uma imagem. ${C.btnI('digital')}</p>`;
  const pagina = h => { C.app.innerHTML = `${C.topo('Assinatura digital', `#/v/${v.id}/${op.volta}`)}<main class="pad ass-d">${h}</main>`; };
  if (!b && !s) return pagina(`${sobre}<p>${e ? `O PDF deste ${palavra(v)} não está neste aparelho. Gere o PDF de novo para assinar.` : `Primeiro, gere o PDF do ${palavra(v)}. A assinatura digital é feita nele.`}</p><a class="btn prim grande" href="#/v/${v.id}/pend">Ir para a emissão ›</a>`);
  const arq = s ? { b: s, nome: d.nome } : { b, nome: e.nome }, saiu = s ? d.entregue : e.entregue, dois = op.nomes?.length === 2, falta = dois && s && d.n < 2;
  const li = (t, txt, bt = '', ok = false) => `<li${ok ? ' class="ok"' : ''}><b>${t}</b><p>${txt}</p>${bt}</li>`, gov = modo === 'gov', um = s ? 'com mais esta assinatura' : 'assinado', vez = !saiu ? 1 : gov && abriu !== arq.nome ? 2 : 4, cor = n => (vez === n ? 'prim' : 'sec');   // o botão cheio é o do próximo passo
  const passos = `<div class="chips" role="group" aria-label="Como vai assinar">${[['gov', 'Conta gov.br'], ['icp', 'Certificado digital']].map(([k, t]) => `<button type="button" class="chip ${modo === k ? 'on' : ''}" aria-pressed="${modo === k}" data-modo="${k}">${t}</button>`).join('')}</div>
    <ol class="passo-l">
      ${li(s ? 'Salve o PDF que já tem assinatura' : 'Salve o PDF', `${esc(arq.nome)}, ${mb(arq.b.size)}.${gov && arq.b.size > LIMITE * MB ? ` <b class="ruim">O gov.br aceita até ${LIMITE} MB.</b> Gere outro com menos fotos ou anexos, ou use um certificado digital.` : ''}`, `<button class="btn ${cor(1)}" data-sal>${nomeGuardar()}</button>`, !!saiu)}
      ${gov ? li('Assine no site do gov.br', 'Entre com a sua conta e escolha o PDF. Toque nele para marcar o lugar da assinatura e confirme com o código que chega no aplicativo gov.br. A conta precisa ser prata ou ouro.', `<a class="btn ${cor(2)}" href="${ASSINADOR}" target="_blank" rel="noopener" data-site>Abrir assinador.iti.br</a>`)
    : li('Assine com o seu certificado', 'Use o programa ou o site da sua certificadora, no formato PDF (PAdES). Se outra pessoa ainda vai assinar, não marque a opção de bloquear o arquivo.')}
      ${li(`${gov ? 'Baixe' : 'Salve'} o PDF ${um}`, `${gov ? 'Use o botão de baixar do próprio site' : 'É o arquivo que o programa cria ao assinar'}. Imprimir em PDF estraga a assinatura.`)}
      ${li('Guarde aqui', `O app confere se é este ${palavra(v)}. Daí em diante, é o PDF assinado que vai para o cliente.`, `<label class="btn ${cor(4)}">Escolher o PDF ${um}<input type="file" accept="application/pdf,.pdf" id="asin" hidden></label>`)}
    </ol>`;
  const duas = dois ? `<p class="mini">Assinam este ${palavra(v)}: <b>${esc(op.nomes[0])}</b> e <b>${esc(op.nomes[1])}</b>. A segunda pessoa assina o PDF que já tem a primeira assinatura.</p>` : '';
  const mudou = v.mudou ? `<div class="aviso">O ${palavra(v)} mudou depois deste PDF. <a class="t" href="#/v/${v.id}/pend">Gere outro</a> ${s ? 'e assine de novo' : 'antes de assinar'}.</div>` : '';
  pagina(!s ? `${sobre}${mudou}${d ? '<div class="aviso">O PDF assinado não está neste aparelho. Escolha o arquivo de novo.</div>' : ''}${duas}${passos}` : `${mudou}
    <div class="cartao assinado"><b>PDF assinado guardado ✓</b><span>${esc(d.nome)}</span><span>${[nDig(d), d.quando && `${d.n > 1 ? 'a última ' : ''}em ${dataHora(d.quando)}`, mb(d.tam)].filter(Boolean).join(' · ')}</span>${saiu ? `<span>Enviado ou salvo em ${dataHora(saiu)}</span>` : ''}</div>
    ${d.outro ? `<div class="aviso">O texto deste arquivo é diferente do PDF gerado no app. Confira se é o ${palavra(v)} certo.</div>` : ''}
    <button class="btn prim grande" id="acomp">Compartilhar o PDF assinado</button>
    <div class="linha2 bts"><button class="btn sec" id="asal">${nomeGuardar()}</button><button class="btn sec" id="aver">Ver o PDF</button></div>
    <h2>Conferir a assinatura ${C.btnI('digital')}</h2>
    <p class="mini">O app só vê que há assinatura no arquivo. Para saber de quem é e se vale, abra o validador do governo e escolha o PDF assinado. O cliente pode fazer o mesmo.</p>
    <a class="btn sec" href="${VALIDADOR}" target="_blank" rel="noopener">Abrir validar.iti.gov.br</a>
    <details class="mais" ${falta ? 'open' : ''}><summary>Outra pessoa também vai assinar</summary>${duas}${passos}</details>
    <button class="btn link" id="arem">Remover o PDF assinado</button>`);
  const refaz = async () => { const y = scrollY, ab = $('details.mais')?.open; await desenhar(); if (ab && $('details.mais')) $('details.mais').open = true; scrollTo(0, y); };
  const sai = async enviar => { if (await C.entregar(arq.b, arq.nome, enviar)) { await C.pdfSaiu(v.id, e.id, !!s); await refaz(); } };
  C.app.querySelectorAll('[data-modo]').forEach(x => { x.onclick = () => { modo = x.dataset.modo; refaz(); }; });
  if ($('[data-site]')) $('[data-site]').onclick = () => { abriu = arq.nome; setTimeout(naTela(refaz), 800); };
  $('[data-sal]').onclick = () => sai(false); $('#asin').onchange = x => { const [f] = x.target.files; x.target.value = ''; if (f) receber(f); };
  if (!s) return;
  $('#acomp').onclick = () => sai(true); $('#asal').onclick = () => sai(false); $('#aver').onclick = () => C.verArquivo(s, d.nome, e.id, true);
  $('#arem').onclick = () => C.confirmar(`Remover o PDF assinado deste ${palavra(v)}? O PDF sem a assinatura digital continua guardado.`, 'Remover', async () => { await noTrabalho(v.id, w => { const x = w.emitidos.find(y => y.id === e.id); if (!x) return false; delete x.dig; }); C.soltarFoto(d.id); desenhar(); });
}
