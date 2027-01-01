// Outros anexos do laudo: certificados, projetos e documentos, em PDF ou foto. Entram no fim, uma página por folha.
import * as db from './db.js';
import * as cfg from './config.js';
import { letrasDoLaudo, palavra } from './laudo.js';
import { esc, campo, chave, ligarCampos } from './campos.js';
import { naTela, noTrabalho, andamento, naoGravou } from './guarda.js';
import { docsDoEd } from './clientes.js';
import { plural } from './analise.js';

const SUGESTOES = ['Certificado de calibração', 'Projeto aprovado', 'Planta fornecida pela construtora', 'Memorial descritivo', 'Habite-se', 'AVCB', 'Laudo de terceiro', 'Relatório de ensaio', 'Contrato', 'Registro de reclamação', 'Notificação enviada'];
export const resumoAnexos = v => { const l = v.anexos || [], n = l.reduce((s, a) => s + a.pags.length, 0); return l.length ? `${plural(l.length, 'anexo', 'anexos')} · ${plural(n, 'página', 'páginas')}` : `nenhum · certificados, projetos e documentos que acompanham o ${palavra(v)}`; };
export const cartaoAnexos = v => `<a class="cartao fino" href="#/v/${v.id}/anexos"><b>Outros anexos</b><span>${resumoAnexos(v)}</span></a>`;
let C = null;

// nome do arquivo vira título, menos os que o aparelho inventa (IMG_1234, scan 3…)
const tituloDe = nome => { const t = String(nome || '').replace(/\.[a-z0-9]{2,4}$/i, '').replace(/[_]+/g, ' ').replace(/\s+/g, ' ').trim(); return /^(scan|scanner|img|image|imagem|foto|doc|documento?|document|pdf|arquivo|file|whatsapp.*|screenshot.*|captura.*)?[\s\d().:-]*$/i.test(t) ? '' : t.slice(0, 90); };
const ehPdf = f => /pdf/i.test(f.type) || /\.pdf$/i.test(f.name || '');
const quais = (nome, n) => new Promise(ok => {
  const m = C.modal(`<h2>Este PDF tem ${n} páginas</h2><p>${esc(nome)}</p><p class="mini">Traga só as que interessam: o ${palavra(C.v())} fica mais leve e expõe menos dados.</p><div class="linha2"><label class="fld"><span>Da página</span><input id="pde" inputmode="numeric" value="1"></label><label class="fld"><span>Até a página</span><input id="pate" inputmode="numeric" value="${n}"></label></div>`,
    [{ t: 'Cancelar', f: () => ok(null) }, { t: 'Trazer', prim: true, f: () => { const q = s => Math.min(n, Math.max(1, parseInt(m.querySelector(s).value, 10) || 1)), a = q('#pde'), b = q('#pate'); ok([Math.min(a, b), Math.max(a, b)]); } }]);
  m.onclick = null;
});
async function paginasDe(f, av) {
  if (!ehPdf(f)) return [await db.prepararFoto(f, 2400)];
  const { abrirPdf } = await import('./artpdf.js'), pdf = await abrirPdf(f), out = [];
  try {
    const r = pdf.n > 12 ? await quais(f.name, pdf.n) : [1, pdf.n]; if (!r) return [];
    for (let i = r[0]; i <= r[1]; i++) { av.texto(`Lendo a página ${i - r[0] + 1} de ${r[1] - r[0] + 1}…`); const cv = await pdf.pagina(i, 1654); out.push(await new Promise(ok => cv.toBlob(ok, 'image/jpeg', 0.88))); cv.width = cv.height = 0; }
  } finally { pdf.fechar(); }
  return out;
}
// itens: [{ f: arquivo, t: título }]. Com alvo, as páginas entram naquele anexo; sem alvo, cada PDF vira um anexo e as fotos avulsas, um só
async function trazer(itens, alvo = '') {
  const id0 = C.v().id, volta = naTela(desenhar), av = andamento('Lendo o arquivo…'); let n = 0, fotos = '';
  try {
    for (const { f, t } of itens) {
      let bs; try { bs = await paginasDe(f, av); } catch (e) { console.error(e); C.toast(`${f.name}: ${(ehPdf(f) ? e?.message || 'o arquivo não abriu' : 'não é um PDF nem uma imagem que o app abra').replace(/\.$/, '')}.`, 6000); continue; }
      const pags = []; for (const b of bs) { const id = db.uid(); await db.salvarFoto(id, b); pags.push({ id }); }
      if (!pags.length) continue; const solta = !ehPdf(f) && !t;
      const foi = await noTrabalho(id0, v => { const l = v.anexos ??= []; let a = l.find(x => x.id === (alvo || (solta && fotos))); if (!a) { if (alvo) return false; a = { id: db.uid(), t: t || (ehPdf(f) ? tituloDe(f.name) : ''), pags: [] }; l.push(a); if (solta) fotos = a.id; } a.pags.push(...pags); });
      if (foi) n += pags.length; else for (const p of pags) await db.excluirFoto(p.id);
    }
  } catch (e) { naoGravou(e, 'O anexo'); } finally { av.fim(); }
  volta(); if (n) C.toast(`${plural(n, 'página anexada', 'páginas anexadas')}.`);
}
async function girar(p) {
  const b = await db.lerFoto(p.id); if (!b) return; const im = await createImageBitmap(b), c = document.createElement('canvas'), g = c.getContext('2d');
  c.width = im.height; c.height = im.width; g.translate(c.width, 0); g.rotate(Math.PI / 2); g.drawImage(im, 0, 0); im.close?.();
  const novo = await new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.9)), id = db.uid(), ant = p.id; await db.salvarFoto(id, novo); p.id = id; C.soltarFoto(ant); C.salvar();
}
// arquivos já guardados na ficha do cliente (documentos do imóvel do laudo)
async function docsDoCliente(v) {
  const c = v.clienteId && await db.ler('clientes', v.clienteId), ed = c?.edifs?.find(e => e.id === v.edId) || (c?.edifs?.length === 1 ? c.edifs[0] : null);
  return ed ? docsDoEd(ed).flatMap(d => (ed.docs?.[d.k]?.arq || []).map(a => ({ t: d.t, a }))) : [];
}

// certificados guardados no cadastro dos equipamentos: entra no laudo só o que for escolhido, um por um
const comCert = () => (cfg.ler().equipamentos || []).filter(e => e.cert?.pags?.length);
const tituloCert = e => `Certificado de calibração: ${[e.nome, e.modelo].filter(Boolean).join(' ')}`.slice(0, 90);
function escolherCert() {
  const v = C.v(), ja = new Set((v.anexos || []).map(a => a.t));
  const m = C.modal(`<h2>Certificado de qual equipamento?</h2><div class="opcoes esq rola">${comCert().map(e => `<button class="btn sec" data-eqc="${e.id}" ${ja.has(tituloCert(e)) ? 'disabled' : ''}>${esc(e.nome)}<small>${ja.has(tituloCert(e)) ? 'já está anexado' : esc([e.modelo, e.calVal && `validade ${e.calVal.split('-').reverse().join('/')}`].filter(Boolean).join(' · '))}</small></button>`).join('')}</div>`, [{ t: 'Cancelar', f: () => {} }]);
  m.querySelectorAll('[data-eqc]').forEach(b => { b.onclick = async () => { m.remove(); const volta = naTela(desenhar); await anexarCert(v.id, comCert().find(x => x.id === b.dataset.eqc)); volta(); }; });
}
async function anexarCert(vid, e) {
  const pags = [];
  try { for (const p of e.cert.pags) { const blob = await db.lerFoto(p.id); if (!blob) continue; const id = db.uid(); await db.salvarFoto(id, blob); pags.push({ id }); } } catch (x) { naoGravou(x, 'O certificado'); return false; }
  if (!pags.length) { C.toast('O arquivo do certificado não está neste aparelho.', 5000); return false; }
  const foi = await noTrabalho(vid, w => { (w.anexos ??= []).push({ id: db.uid(), t: tituloCert(e), pags }); });
  if (!foi) for (const p of pags) await db.excluirFoto(p.id); return !!foi;
}
// na lista de equipamentos do laudo: cada certificado entra ou sai dos anexos com um toque
export const certNoLaudo = (v, e) => (v.anexos || []).find(a => a.t === tituloCert(e));
export async function trocarCert(ctx, v, e) {
  C = ctx; const a = certNoLaudo(v, e); if (!a) return anexarCert(v.id, e);
  const foi = await noTrabalho(v.id, w => { w.anexos = w.anexos.filter(x => x.id !== a.id); }); if (foi) for (const p of a.pags) await db.excluirFoto(p.id); return !!foi;
}

export function telaAnexos(ctx) { C = ctx; return desenhar(); }
async function desenhar() {
  const v = C.v(), l = v.anexos, doc = await docsDoCliente(v), L = letrasDoLaudo(v); if (C.v() !== v || !location.hash.startsWith(`#/v/${v.id}/anexos`)) return;
  C.app.innerHTML = `${C.topo('Outros anexos', `#/v/${v.id}`)}<main class="pad form">
    <p class="mini">Entram no fim do ${palavra(v)}, depois da ART, nesta ordem. Cada página vira uma folha. ${C.btnI('anexosLaudo')}</p>
    <datalist id="anx-sug">${SUGESTOES.map(s => `<option value="${esc(s)}">`).join('')}</datalist>
    ${l.map((a, i) => `<section class="cartao anx" data-ax="${a.id}"><div class="anx-t"><span class="sigla">${a.pags.length ? `Anexo ${L.get(a.id)}` : 'Sem páginas'}</span><span>${plural(a.pags.length, 'página', 'páginas')}</span>${l.length > 1 ? `<button data-mv="-1" aria-label="Subir este anexo" ${i ? '' : 'disabled'}>▲</button><button data-mv="1" aria-label="Descer este anexo" ${i < l.length - 1 ? '' : 'disabled'}>▼</button>` : ''}</div>
      <div class="form">${campo(a, 't', 'Título', 'list="anx-sug" placeholder="ex.: Certificado de calibração"')}
      <div class="anx-p">${a.pags.map((p, j) => `<figure><img data-im="${p.id}" alt="Página ${j + 1} de ${esc(a.t || 'anexo')}"><figcaption><button data-gira="${j}" aria-label="Girar a página ${j + 1}">↻</button><span>${j + 1}</span><button data-tira="${j}" aria-label="Tirar a página ${j + 1}">×</button></figcaption></figure>`).join('')}</div>
      <div class="linha2 bts"><label class="btn sec">+ Páginas<input type="file" accept="image/*,application/pdf,.pdf" multiple data-mais hidden></label><button class="btn sec perigo" data-rem>Remover anexo</button></div>
      <div class="chaves">${chave(a, 'cheia', 'Folha inteira, sem cabeçalho', 'para o documento sair no tamanho original, como a ART')}</div></div></section>`).join('')}
    <label class="btn ${l.length ? 'sec' : 'prim'} grande">${l.length ? '+ Outro anexo (PDF ou fotos)' : 'Anexar PDF ou fotos'}<input type="file" accept="image/*,application/pdf,.pdf" multiple id="anovo" hidden></label>
    ${comCert().length ? '<button class="btn sec" id="acert">Certificado de calibração de um equipamento</button>' : ''}
    <div class="linha2 bts"><label class="btn sec">Fotografar<input type="file" accept="image/*" capture="environment" id="acam" hidden></label>${doc.length ? `<button class="btn sec" id="adoc">Da ficha do cliente</button>` : '<span></span>'}</div>
    <a class="btn ${l.length ? 'prim' : 'sec'} grande" href="#/v/${v.id}">Concluir ›</a></main>`;
  C.app.querySelectorAll('[data-im]').forEach(m => C.urlFoto(m.dataset.im).then(u => { m.src = u; }));
  const refaz = () => { const y = scrollY; desenhar().then(() => scrollTo(0, y)); }, arq = e => [...e.target.files].map(f => ({ f, t: '' }));
  C.$('#anovo').onchange = e => trazer(arq(e)); C.$('#acam').onchange = e => trazer(arq(e));
  if (C.$('#acert')) C.$('#acert').onclick = () => escolherCert();
  C.app.querySelectorAll('[data-ax]').forEach(s => {
    const a = l.find(x => x.id === s.dataset.ax), i = l.indexOf(a), q = x => s.querySelector(x); ligarCampos(s, a, () => C.salvar());
    q('[data-mais]').onchange = e => trazer(arq(e), a.id);
    s.querySelectorAll('[data-mv]').forEach(b => { b.onclick = () => { const j = i + Number(b.dataset.mv); [l[i], l[j]] = [l[j], l[i]]; C.salvar(); refaz(); }; });
    s.querySelectorAll('[data-gira]').forEach(b => { b.onclick = async () => { b.disabled = true; try { await girar(a.pags[+b.dataset.gira]); } catch (e) { naoGravou(e, 'A página girada'); } refaz(); }; });
    s.querySelectorAll('[data-tira]').forEach(b => { b.onclick = () => { const j = +b.dataset.tira; C.confirmar(`Tirar a página ${j + 1} deste anexo?`, 'Tirar', () => { const [p] = a.pags.splice(j, 1); C.soltarFoto(p.id); C.salvar(); refaz(); }); }; });
    q('[data-rem]').onclick = () => C.confirmar(`Remover ${a.t ? `o anexo "${a.t}"` : 'este anexo'} do ${palavra(v)}?`, 'Remover', () => { l.splice(i, 1); a.pags.forEach(p => C.soltarFoto(p.id)); C.salvar(); refaz(); });
  });
  if (C.$('#adoc')) C.$('#adoc').onclick = () => {
    const m = C.modal(`<h2>Documentos da ficha do cliente</h2><div class="anx-d">${doc.map((d, i) => `<label class="chk"><input type="checkbox" value="${i}"> <span>${esc(d.t)}<small>${esc(d.a.nome)}</small></span></label>`).join('')}</div>`, [{ t: 'Cancelar', f: () => {} }, { t: 'Anexar', prim: true, f: async () => {
      const its = []; for (const x of m.querySelectorAll('input:checked')) { const d = doc[+x.value], b = await db.lerFoto(d.a.id); if (b) its.push({ f: new File([b], d.a.nome || 'documento', { type: d.a.tipo || b.type }), t: d.t }); } if (its.length) trazer(its); } }]);
  };
}
