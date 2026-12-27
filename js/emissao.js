// Emissão do laudo: o que o app confirma antes de gerar o PDF, os PDFs guardados e o aviso ao mudar um laudo já emitido.
// Cada PDF gerado fica guardado com o laudo. O que já foi enviado ou salvo nunca é trocado: é o documento que está com o cliente.
import * as db from './db.js';
import * as cfg from './config.js';
import { esc } from './campos.js';
import { proximoNumero } from './gestao.js';
import { numeroRepetido, pedeForn, preMarcadas, semNumero, palavra } from './laudo.js';
import { proxRev } from './revisao.js';
import { comoAntes } from './fotosgerais.js';
import { plural } from './analise.js';
import { online } from './acesso.js';
import { usados } from './sinc.js';
import { foraDaqui } from './laudofora.js';

const dataBR = d => (d ? d.split('-').reverse().join('/') : '');
export const dataHora = iso => { const d = new Date(iso), n = x => String(x).padStart(2, '0'); return `${n(d.getDate())}/${n(d.getMonth() + 1)}/${d.getFullYear()} às ${n(d.getHours())}:${n(d.getMinutes())}`; };
export const mb = n => `${(n / 1048576).toFixed(1).replace('.', ',')} MB`;
export const nDig = d => plural(d.n, 'assinatura digital', 'assinaturas digitais');

// ---------- o laudo mudou depois do PDF? ----------
// Resumo do conteúdo: dois laudos iguais dão o mesmo código. Campo vazio não conta, para um campo novo do app não parecer mudança
const oco = x => x === undefined || x === null || x === '' || (typeof x === 'object' && !Object.keys(x).length);
const limpo = x => (Array.isArray(x) ? x.map(limpo) : x && typeof x === 'object' ? Object.fromEntries(Object.keys(x).sort().map(k => [k, limpo(x[k])]).filter(([, y]) => !oco(y))) : x);
function resumo(o) {
  const s = JSON.stringify(limpo(o)); let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}
// controle do app, ligação com o cadastro e mensagem ao cliente não saem no PDF
const SO_DO_APP = ['id', 'criadoEm', 'atualizadoEm', 'vez', 'por', 'versao', 'lixo', 'relato', 'emitidoEm', 'emitidos', 'mudou', 'mudaOk', 'padOk', 'eqOk', 'arq', 'servicoId', 'clienteId', 'edId', 'origem', 'cit', 'listaMat'];
export function marca(v) { const c = { ...v }; SO_DO_APP.forEach(k => delete c[k]); if (c.ia) c.ia = { ...c.ia, msg: undefined }; if (c.ambientes) c.ambientes = c.ambientes.map(comoAntes); return resumo(c); }
export function marcaEmpresa(E = cfg.ler()) { return resumo(Object.fromEntries(['nome', 'razao', 'cnpj', 'site', 'email', 'telefone', 'endereco', 'cidade', 'apresentacao', 'resp', 'cor', 'cor2', 'logoId', 'assinaturaId', 'layouts', 'layoutPadrao', 'grades', 'engenheiros', 'rtId', 'equipamentos'].map(k => [k, k === 'equipamentos' && Array.isArray(E[k]) ? E[k].map(({ quando, ...e }) => e) : E[k]]))); }   // "quando" só decide o que já vem marcado no laudo novo

export const ultimoPdf = v => v.emitidos?.at(-1) || null;
// saiu do app? Dos laudos emitidos até a versão 3.3 não há registro: na dúvida, vale como entregue
export const entregue = v => { const u = ultimoPdf(v); return u ? !!u.entregue : !!v.emitidoEm; };
// antes de gravar uma mudança. ref: como o laudo estava no último PDF (ou ao ser aberto, nos antigos). Devolve true quando falta perguntar
export function conferirMudanca(v, ref) {
  if (!v.emitidoEm || v.tipoLaudo === 'croqui' || !ref) return false;
  const mudou = marca(v) !== ref; if (mudou && !v.mudou && !v.mudaOk && entregue(v)) return true;
  v.mudou = ultimoPdf(v) ? mudou : !!v.mudou || mudou; return false;
}
export function perguntarMudanca(C, v, { corrigir, revisar }) {
  const u = ultimoPdf(v), prox = proxRev(v.revisao), doc = palavra(v);
  const m = C.modal(`<h2>Este ${doc} já foi emitido</h2><p>${u ? `O PDF de ${dataHora(u.em)} já saiu do app.` : `O PDF foi gerado em ${dataBR(v.emitidoEm)}.`} O cliente já recebeu?</p>
    <ul class="lista-s"><li><b>Sim:</b> crie a ${prox}. O ${esc(v.revisao)} fica como foi entregue, e o ${doc} novo diz o que mudou. O que você acabou de mudar aqui precisa ser refeito na revisão.</li><li><b>Ainda não:</b> corrija este ${doc} e gere o PDF outra vez.${u?.dig ? ' Ele vai precisar de outra assinatura digital.' : ''}</li></ul>`, [{ t: `Corrigir este ${doc}`, f: corrigir }, { t: `Criar a ${prox}`, prim: true, f: revisar }]);
  m.onclick = null; return m;   // só sai com uma resposta
}
// o que muda o laudo por um botão (assinar de novo, por exemplo) pergunta antes de fazer
export function antesDeMudar(C, v, fazer, revisar) { if (v.mudou || v.mudaOk || !entregue(v)) return fazer(); perguntarMudanca(C, v, { corrigir: () => { v.mudaOk = true; fazer(); }, revisar }); }

// ---------- PDFs guardados ----------
// Um PDF que não saiu do app é rascunho e dá lugar ao novo. O que foi enviado ou salvo fica
export async function guardarPdf(C, v, blob, nome) {
  const e = { id: db.uid(), em: new Date().toISOString(), rev: v.revisao, numero: v.numero, nome, tam: blob.size, ass: !!v.assinatura, marca: marca(v), empresa: marcaEmpresa() }, ult = ultimoPdf(v), rasc = ult && !ult.entregue && ult.rev === e.rev ? ult : null;
  try { await db.salvarFoto(e.id, blob); } catch (x) { console.error(x); C.toast('O PDF não coube na memória do aparelho e não ficou guardado no app. Salve ou envie agora.', 7000); return null; }
  v.emitidos = [...(v.emitidos || []).filter(x => x !== rasc), e]; v.mudou = v.mudaOk = false;
  return { e, limpar: () => (rasc ? db.excluirFoto(rasc.id) : null) };   // o rascunho só é apagado depois que o laudo foi gravado
}
// Cada um pode ter também o arquivo assinado digitalmente (dig), que é o que vale para o cliente
export async function arquivoDe(e) { const d = e.dig && await db.lerFoto(e.dig.id); return d ? { b: d, nome: e.dig.nome, dig: true } : { b: await db.lerFoto(e.id), nome: e.nome, dig: false }; }
export const linhasPdf = v => [...(v.emitidos || [])].reverse().map(e => { const x = e.dig || e; return `<button type="button" class="pend" data-pdfg="${e.id}"><i class="p-${x.entregue ? 'v' : 'a'}"></i><span><b>${esc(e.rev)} · ${dataHora(e.em)}</b><small>${[x.entregue ? `enviado ou salvo em ${dataHora(x.entregue)}` : `${e.dig ? 'o assinado ' : ''}não saiu do app`, e.dig ? nDig(e.dig) : e.ass ? 'assinado' : 'sem assinatura', mb(x.tam)].join(' · ')}</small></span><em>›</em></button>`; }).join('');
export function ligarPdfs(C, v) {
  C.app.querySelectorAll('[data-pdfg]').forEach(b => { b.onclick = async () => { const e = v.emitidos.find(x => x.id === b.dataset.pdfg), a = e && await arquivoDe(e); if (a?.b) C.verArquivo(a.b, a.nome, e.id, a.dig); else C.toast('Este PDF não está neste aparelho.', 4000); }; });
}

// ---------- confirmações antes de emitir ----------
// Equipamentos: o app sugere os de uso comum, mas quem esteve no local confirma os que usou
export function confirmarEquip(C, depois) {
  const v = C.v(), E = cfg.ler();
  const m = C.modal(`<h2>Equipamentos usados</h2><p class="mini">Esta lista sai no ${palavra(v)}. Deixe marcado só o que foi usado nesta vistoria.</p>
    <div class="opcoes rola">${E.equipamentos.map(e => `<label class="chk"><input type="checkbox" data-cq="${esc(e.id)}" ${v.equipamentos.includes(e.id) ? 'checked' : ''}> <span>${esc(e.nome)}<small class="mini"> ${esc(e.modelo)}</small></span></label>`).join('')}</div>`,
  [{ t: 'Cancelar', f: () => {} }, { t: 'Está certo', prim: true, f: () => { const tem = new Set(E.equipamentos.map(e => e.id)), fora = v.equipamentos.filter(id => !tem.has(id)); v.equipamentos = [...[...m.querySelectorAll('[data-cq]:checked')].map(x => x.dataset.cq), ...fora]; v.eqOk = true; C.salvar(); depois(); } }]);
}
// Laudo começado até a versão 3.3: mostra o que o app tinha marcado sozinho
export function conferirAntigas(C, depois, ir) {
  const v = C.v();
  C.modal(`<h2>Confira estas respostas</h2><p class="mini">Este laudo foi começado numa versão que já trazia algumas respostas marcadas. Veja se são estas mesmo:</p><ul class="lista-s">${preMarcadas(v).map(([t, r]) => `<li>${esc(t)}: <b>${esc(r)}</b></li>`).join('')}</ul>`,
    [{ t: 'Corrigir', f: () => ir(`#/v/${v.id}/dados/${pedeForn(v) ? 'forn' : 'trat'}`) }, { t: 'Está certo', prim: true, f: () => { v.padOk = true; C.salvar(); depois(); } }]);
}
// Número: o PDF final não sai com 000. Sugere o próximo do ano e avisa se outro laudo já usa
export async function pedirNumero(C, depois) {
  const v = C.v(), todos = (await db.listarVistorias()).filter(x => x.id !== v.id), prox = proximoNumero([...todos.filter(x => x.tipoLaudo !== 'croqui').map(x => x.numero), ...usados('laudos')], new Date().getFullYear(), '/');
  const m = C.modal(`<h2>Número do ${palavra(v)}</h2><p class="mini">Este ${palavra(v)} ainda está sem número. Pelos trabalhos ${online() ? 'da equipe' : 'deste aparelho'}, o próximo é ${prox}. Se a sua numeração for outra, troque.</p><label class="fld">Número<input id="nlau" value="${prox}" maxlength="20" autocomplete="off"></label><p class="mini" id="nrep" role="status"></p>`, [{ t: 'Cancelar', f: () => {} }, { t: 'Usar este número', prim: true, f: () => {} }]);
  m.onclick = null; const c = m.querySelector('#nlau'), ok = m.querySelector('.mbot .prim');
  const ver = () => { const n = c.value.trim(), r = numeroRepetido({ ...v, numero: n }, [...todos, v, ...foraDaqui()]); ok.disabled = semNumero({ numero: n }); m.querySelector('#nrep').innerHTML = r ? `<b class="ruim">Outro trabalho já usa este número: ${esc((r.fora ? `${r.nome || 'sem nome'}, em outro aparelho` : C.nomeTrab(C.normalizar(r))) || 'sem nome')}.</b>` : ''; };
  c.oninput = ver; ver(); ok.onclick = () => { v.numero = c.value.trim(); C.salvar(); m.remove(); depois(); };
  c.onkeydown = e => { if (e.key === 'Enter' && !ok.disabled) ok.click(); };
}
