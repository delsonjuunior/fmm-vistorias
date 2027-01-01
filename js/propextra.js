// Na aba Proposta: a revistoria, a assinatura digital do PDF e a proposta que foi feita fora do app.
// Os arquivos anexados ficam no aparelho e entram na cópia de segurança.
import * as db from './db.js';
import * as G from './gestao.js';
import * as R from './clientes.js';
import { esc, campo, dinheiro, chips, ligarCampos, telaArquivo } from './campos.js';
import { naTela, andamento, naoGravou } from './guarda.js';

const { cheio } = R;
export const temRevistoria = s => ['receb', 'areas', 'obra'].includes(G.tipoServ(s.tipo).id);
// frase que entra no capítulo do investimento e na mensagem de envio
export function revistoriaTexto(s) {
  const p = s.prop || {}; if (!temRevistoria(s) || !p.revi) return '';
  const depois = p.revDepois > 0 ? G.brl(p.revDepois) : '';
  if (p.revi === 'inc') return `O valor desta proposta já inclui uma revistoria, para conferir os reparos.${depois ? ` Outras revistorias são contratadas à parte, por ${depois} cada.` : ''}`;
  const agora = p.revVal > 0 ? G.brl(p.revVal) : ''; if (!agora || !depois) return '';
  return `Revistoria, para conferir os reparos: contratada junto com este serviço, por mais ${agora}${s.valor > 0 ? ` (total de ${G.brl(G.r2(s.valor + p.revVal))})` : ''}; ou contratada depois, separadamente, por ${depois}.`;
}
export function blocoRevistoria(D, s) {
  if (!temRevistoria(s)) return '';
  const p = s.prop || {}, ult = [...D.servicos].reverse().find(x => x.id !== s.id && x.prop?.revDepois > 0)?.prop || {};
  const x = { revi: p.revi || '', revVal: p.revVal ?? ult.revVal ?? 0, revDepois: p.revDepois ?? ult.revDepois ?? 0 };
  return `<h2>Revistoria</h2><div id="previ" class="form">${chips(x, 'revi', 'Na proposta', [['', 'Não citar'], ['opc', 'Oferecer as duas formas'], ['inc', 'Já está no valor']], true)}
    ${x.revi ? `<div class="linha2">${x.revi === 'opc' ? dinheiro(x, 'revVal', 'Junto com a contratação (a mais)') : ''}${dinheiro(x, 'revDepois', 'Contratada depois, separada')}</div>` : ''}
    ${x.revi === 'opc' && x.revDepois > 0 && !(x.revDepois > x.revVal) ? '<p class="aviso">O valor contratado depois está igual ou menor que o da contratação. A ideia é que depois custe mais.</p>' : ''}
    ${x.revi === 'opc' && !(x.revVal > 0 && x.revDepois > 0) ? '<p class="mini">Preencha os dois valores para o texto entrar na proposta.</p>' : ''}</div>`;
}
export function ligarRevistoria(cx, D, s, pr, guardar, re) {
  if (!cx) return; const ult = [...D.servicos].reverse().find(x => x.id !== s.id && x.prop?.revDepois > 0)?.prop || {};
  const x = { revi: pr.revi || '', revVal: pr.revVal ?? ult.revVal ?? 0, revDepois: pr.revDepois ?? ult.revDepois ?? 0 };
  const grava = () => { Object.assign(pr, x); guardar(); };
  ligarCampos(cx, x, grava, () => { grava(); re(); });
}

// ---------- arquivos anexados ----------
const LIMITE = 25 * 1048576, mb = n => `${(n / 1048576).toFixed(1).replace('.', ',')} MB`;
async function anexar(C, f, av) {
  if (f.size > LIMITE) { C.toast(`O arquivo tem ${mb(f.size)}. O limite é 25 MB.`, 5000); return null; }
  const id = db.uid(); try { await db.salvarFoto(id, new Blob([await f.arrayBuffer()], { type: f.type || 'application/pdf' })); } catch (e) { naoGravou(e, av); return null; }
  return { id, nome: f.name, tam: f.size, em: G.hojeISO() };
}
const linha = (a, k) => `<div class="cartao"><b>${esc(a.nome)}</b><span>${mb(a.tam)} · guardado em ${G.dataBR(a.em)}</span></div>
  <div class="linha2 bts"><button type="button" class="btn sec" data-av="${k}">Ver</button><button type="button" class="btn sec" data-ac2="${k}">Compartilhar</button></div><button type="button" class="btn link" data-ax="${k}">Remover este arquivo</button>`;
// o PDF assinado ainda corresponde à proposta: mesmo valor e mesma revisão
export const assinadaVale = s => !!s.propAssinada && (s.propAssinada.valor === undefined || s.propAssinada.valor === s.valor && s.propAssinada.rev === (s.rev || 0));
export function blocoArquivos(s) {
  const a = s.propAssinada, e = s.propExt, vale = assinadaVale(s);
  return `<details class="mais" id="pass-dig" ${a ? 'open' : ''}><summary>Assinatura digital <small>${a ? (vale ? 'assinada' : 'assinar de novo') : 'gov.br, gratuita e com validade legal'}</small></summary><div class="form">
      ${a && !vale ? '<p class="aviso">O valor ou a revisão mudou depois da assinatura. Remova este arquivo e assine a proposta nova.</p>' : ''}${a ? `${linha(a, 'propAssinada')}${vale ? '<button type="button" class="btn prim" data-eass>Enviar a proposta assinada</button>' : ''}` : `<ol class="passo-l"><li><b>Salve o PDF da proposta</b><p>Confira antes o valor, as fotos e os textos.</p><button type="button" class="btn sec" data-spdf>Salvar o PDF</button></li><li><b>Assine no site do gov.br</b><p>Entre com a sua conta (prata ou ouro) e escolha o PDF.</p><a class="btn sec" href="https://assinador.iti.br" target="_blank" rel="noopener">Abrir assinador.iti.br</a></li><li><b>Guarde aqui o PDF assinado</b><p>Baixe pelo próprio site: imprimir em PDF estraga a assinatura.</p><label class="btn sec">Escolher o PDF assinado<input type="file" accept="application/pdf,.pdf" data-af="propAssinada" hidden></label></li><li><b>Envie ao cliente</b><p>Com o arquivo guardado, o botão "Enviar" passa a mandar o PDF assinado.</p></li></ol>`}
      <p class="mini">O cliente também pode assinar: pelo gov.br dele, no papel ou respondendo ACEITO na mensagem. Ao registrar que ele aceitou, anexe o arquivo ou o print.</p></div></details>
    <details class="mais" ${e ? 'open' : ''}><summary>Proposta feita fora do app <small>${e ? 'arquivo guardado' : 'clientes antigos'}</small></summary><div class="form">
      <p class="mini">Guarde aqui uma proposta que você já fez no Word ou em outro programa. Informe o número e o valor nos campos acima.</p>
      ${e ? linha(e, 'propExt') : ''}
      <div id="pfora">${campo({ propEm: s.propEm || '' }, 'propEm', 'Enviada ao cliente em', '', 'date')}</div>
      <label class="btn sec">${e ? 'Trocar o arquivo' : 'Escolher o arquivo (PDF, Word ou foto)'}<input type="file" accept=".pdf,.doc,.docx,application/pdf,image/*" data-af="propExt" hidden></label></div></details>`;
}
export function ligarArquivos({ C, s, grava, guardar, re }) {
  const qs = x => C.app.querySelectorAll(x);
  qs('[data-af]').forEach(el => { el.onchange = async () => {
    const [f] = el.files; el.value = ''; if (!f) return; const k = el.dataset.af, volta = naTela(re);
    if (k === 'propAssinada') { const { assinaturas } = await import('./pdfassinado.js'); if (!(await assinaturas(f)).length) return C.toast('Este PDF não tem assinatura digital. Baixe o arquivo assinado no site e escolha esse.', 6000); }
    const av = andamento('Guardando o arquivo…'); let a; try { a = await anexar(C, f, 'O arquivo'); } finally { av.fim(); } if (!a) return;
    const ant = s[k]?.id; s[k] = k === 'propAssinada' ? { ...a, valor: s.valor, rev: s.rev || 0 } : a; if (k === 'propExt' && ['contato', 'perdido'].includes(s.etapa)) { s.propEm ||= G.hojeISO(); G.mudarEtapa(s, 'proposta', s.propEm); }
    await grava(); if (ant) await db.excluirFoto(ant); volta(); C.toast('Arquivo guardado neste aparelho.');
  }; });
  const abre = async k => { const b = await db.lerFoto(s[k].id); if (!b) C.toast('O arquivo não está neste aparelho. Ele fica onde foi guardado.', 5000); return b; };
  qs('[data-av]').forEach(b => { b.onclick = async () => { const k = b.dataset.av, x = await abre(k); if (!x) return; if (/pdf|^image/.test(x.type)) telaArquivo(C, x, s[k].nome); else C.entregar(x, s[k].nome); }; });
  qs('[data-ac2]').forEach(b => { b.onclick = async () => { const k = b.dataset.ac2, x = await abre(k); if (x) C.entregar(x, s[k].nome, true); }; });
  qs('[data-ax]').forEach(b => { b.onclick = () => C.confirmar('Remover o arquivo guardado?', 'Remover', async () => { const k = b.dataset.ax, id = s[k].id; delete s[k]; await grava(); await db.excluirFoto(id); re(); }); });
  const fora = C.$('#pfora'); if (fora) { const x = { propEm: s.propEm || '' }; ligarCampos(fora, x, () => {}, () => { s.propEm = x.propEm || null; if (x.propEm && ['contato', 'perdido'].includes(s.etapa)) G.mudarEtapa(s, 'proposta', x.propEm); guardar(); re(); }); }
}
