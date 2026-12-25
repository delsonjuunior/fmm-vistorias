// Arquivar laudos antigos: guarda dados, fotos e PDF em um arquivo, confere esse arquivo e só então libera as fotos deste aparelho.
// O laudo continua na lista, com os dados, os croquis e o PDF. Para mudar, criar revisão ou fazer a revistoria, as fotos voltam do arquivo.
import * as db from './db.js';
import * as cfg from './config.js';
import * as Cp from './copia.js';
import * as Em from './emissao.js';
import { mb, nomeArq, progresso } from './telacopia.js';
import { rotuloNum, todasFotos, palavra, Palavra } from './laudo.js';
import { nomeTipo } from './parecer.js';
import { jogarFora, DIAS } from './lixeira.js';
import { hojeISO, maisDias, dataBR } from './gestao.js';
import { plural } from './analise.js';
import { esc } from './campos.js';
import { nesta } from './guarda.js';

const ANTIGO = 180, dia = iso => new Date(iso).toLocaleDateString('pt-BR');
const { fotosDe } = Cp;
// só o laudo emitido, com o PDF guardado no app e sem mudança depois dele
export const podeArquivar = (v, tem) => v.tipoLaudo !== 'croqui' && !!v.emitidoEm && !v.mudou && !v.arq && tem.has(Em.ultimoPdf(v)?.id) && fotosDe(v).some(id => tem.has(id));
// fotos usadas em outro lugar (outro laudo, cadastro, serviço, demanda, visita, empresa): essas nunca saem do aparelho
async function emUso(fora) { const T = await Cp.lerTudo(), ids = new Set(fora.map(v => v.id)); return Cp.citados([T.vistorias.filter(v => !ids.has(v.id)), await db.listarLixo(), ...db.CADASTROS.map(g => T[g]), cfg.ler()]); }
async function iguais(a, b) {
  if (!a || !b || a.size !== b.size) return false; const x = new Uint8Array(await a.arrayBuffer()), y = new Uint8Array(await b.arrayBuffer());
  for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return false; return x.length === a.size && y.length === a.size;
}
// compara, foto por foto, o arquivo guardado com o que está no aparelho. bons: podem ser liberados; nao: os outros, com o motivo
// marcados: quando o arquivo é uma cópia de segurança, e não um arquivo de laudos, só valem os laudos marcados na tela
export async function conferir(arqs, marcados, aviso = () => {}) {
  const r = await Cp.lerArquivos(arqs), tem = new Set(await db.chavesFotos()), aqui = new Map((await db.listarVistorias()).map(v => [v.id, v])), l = r.d.vistorias.filter(o => aqui.has(o.id) && (r.d.arquivo || marcados.has(o.id)) && podeArquivar(aqui.get(o.id), tem)), usa = await emUso(l), bons = [], nao = [];
  const total = l.reduce((n, o) => n + todasFotos(aqui.get(o.id)).length, 0); let i = 0;
  for (const o of l) {
    const v = aqui.get(o.id), todas = todasFotos(v).filter(id => tem.has(id)); if (Em.marca(o) !== Em.marca(v)) { nao.push([v, 'mudou depois que o arquivo foi feito']); i += todas.length; continue; }
    let bom = true, tam = 0; const solta = new Set(fotosDe(v).filter(id => tem.has(id) && !usa.has(id)));
    for (const id of todas) { const a = await db.lerFoto(id), e = r.z.get(`arquivos/${id}`); if (++i % 5 === 0 || i === total) aviso(i, total); if (!e || !await iguais(a, await e.blob())) { bom = false; break; } if (solta.has(id)) tam += a.size; }   // o PDF também precisa estar no arquivo
    if (bom && solta.size) bons.push({ v, ids: [...solta], tam }); else nao.push([v, bom ? 'as fotos dele são usadas em outro lugar' : 'o arquivo não tem todas as fotos dele']);
  }
  return { bons, nao };
}
export async function liberar(bons, nome) { let n = 0, tam = 0; for (const b of bons) if (await db.arquivarVistoria(b.v.id, { em: new Date().toISOString(), nome, n: b.ids.length, tam: b.tam }, b.ids, b.v.vez)) { n++; tam += b.tam; } return { n, tam }; }

export async function telaArquivar(C) {
  const vale = nesta(), { app, $, topo, modal, toast } = C, tem = new Set(await db.chavesFotos()), todos = (await db.listarVistorias()).map(C.normalizar), l = todos.filter(v => podeArquivar(v, tem)).sort((a, b) => a.emitidoEm.localeCompare(b.emitidoEm)), est = await navigator.storage?.estimate?.().catch(() => null), media = tem.size && db.espacoDados(est) > 1e5 ? db.espacoDados(est) / tem.size : 5e5; if (!vale()) return;
  const lim = maisDias(hojeISO(), -ANTIGO), semPdf = todos.filter(v => v.tipoLaudo !== 'croqui' && v.emitidoEm && !v.arq && !Em.ultimoPdf(v)).length, mud = todos.filter(v => v.emitidoEm && v.mudou && !v.arq).length, ja = todos.filter(v => v.arq);
  const sel = new Set(l.filter(v => v.emitidoEm < lim).map(v => v.id)), nf = v => fotosDe(v).filter(id => tem.has(id)).length;
  app.innerHTML = `${topo('Arquivar laudos antigos', '#/copia')}<main class="pad form ficha">
    <p class="mini">As fotos são o que mais ocupa espaço. Aqui você guarda laudos já emitidos em um arquivo e libera as fotos deste aparelho. Cada laudo continua na lista, com os dados, os croquis e o PDF. Se um dia precisar mudar ou revisar, é só trazer as fotos de volta do arquivo.</p>
    <h2>1. Escolha e guarde</h2>
    ${l.length ? `<div class="opcoes arq-l">${l.map(v => `<label class="chk"><input type="checkbox" data-ar="${esc(v.id)}" ${sel.has(v.id) ? 'checked' : ''}> <span>${esc(C.nomeTrab(v) || 'Sem nome')}<small class="mini"> ${palavra(v)} ${esc(rotuloNum(v))} ${esc(v.revisao)} · emitido em ${dataBR(v.emitidoEm)} · ${plural(nf(v), 'foto', 'fotos').replace(' ', '&nbsp;')}</small></span></label>`).join('')}</div>
    <p class="mini">${sel.size ? 'Os marcados foram emitidos há mais de 6 meses.' : 'Nenhum foi emitido há mais de 6 meses. Marque os que quiser arquivar.'}</p>
    <button type="button" class="btn prim grande" id="arg"></button>` : '<p class="vazio">Nenhum laudo pronto para arquivar.</p>'}
    ${semPdf ? `<p class="mini">${plural(semPdf, 'laudo emitido em versão antiga do app não tem', 'laudos emitidos em versões antigas do app não têm')} o PDF guardado. Para arquivar, abra o laudo e gere o PDF de novo.</p>` : ''}
    ${mud ? `<p class="mini">${plural(mud, 'laudo mudou', 'laudos mudaram')} depois do PDF: gere outro antes de arquivar.</p>` : ''}
    <h2>2. Confira e libere</h2>
    <p class="mini">Depois de guardar o arquivo fora do aparelho, escolha-o aqui. O app compara cada foto com a do arquivo e só então pergunta se pode liberar o espaço. Também serve uma cópia de segurança completa: nesse caso, valem os laudos marcados acima.</p>
    <label class="btn sec">Escolher o arquivo guardado<input type="file" accept=".zip,application/zip" id="arc" multiple hidden></label>
    ${ja.length ? `<h2>Já arquivados <small>${ja.length}</small></h2><div class="pends">${ja.sort((a, b) => b.arq.em.localeCompare(a.arq.em)).map(v => `<a class="pend" href="#/v/${v.id}"><i class="p-v"></i><span><b>${esc(C.nomeTrab(v) || 'Sem nome')}</b><small>${palavra(v)} ${esc(rotuloNum(v))} ${esc(v.revisao)} · ${plural(v.arq.n, 'foto', 'fotos')} em ${esc(v.arq.nome)}</small></span><em>›</em></a>`).join('')}</div>` : ''}</main>`;
  const anda = progresso(app.querySelector('main')), erro = e => { console.error(e); anda(''); modal(`<p>${esc(e.message)}</p>`, [{ t: 'Fechar', prim: true, f: () => {} }]); };
  const conta = () => { const b = $('#arg'), f = l.filter(v => sel.has(v.id)).reduce((n, v) => n + nf(v), 0); if (b) { b.disabled = !sel.size; b.textContent = sel.size ? `Guardar ${plural(sel.size, 'laudo', 'laudos')} em um arquivo (cerca de ${mb(f * media)})` : 'Marque pelo menos um laudo'; } return f * media; };
  app.querySelectorAll('[data-ar]').forEach(c => { c.onchange = () => { if (c.checked) sel.add(c.dataset.ar); else sel.delete(c.dataset.ar); conta(); }; }); conta();
  if ($('#arg')) $('#arg').onclick = async () => {
    if (conta() > Cp.LIMITE) return toast(`São fotos demais para um arquivo só. Marque menos laudos, até cerca de ${mb(Cp.LIMITE)}.`, 6000);
    try {
      anda('Preparando o arquivo…'); const so = (await db.listarVistorias()).filter(v => sel.has(v.id)), x = (await Cp.partes('arquivo', { so, limite: 4e9, aviso: (i, n) => anda(`Lendo as fotos: ${i} de ${n}`) }).next()).value; anda(''); const nome = nomeArq('laudos arquivados');
      const m = modal(`<h2>Arquivo pronto</h2><p>${esc(nome)}<br><span class="mini">${mb(x.blob.size)}</span></p><p class="mini">Guarde fora do aparelho: Google Drive ou computador. Depois volte aqui e confira o arquivo guardado. Até lá, nada sai do app.</p>`, [{ t: 'Fechar', f: () => {} }, { t: 'Guardar o arquivo', prim: true, f: async () => { if (await C.entregar(x.blob, nome)) $('#arc')?.closest('label').scrollIntoView({ block: 'center' }); } }]); m.onclick = null;
    } catch (e) { erro(e); }
  };
  $('#arc').onchange = async e => {
    const fs = [...e.target.files]; e.target.value = ''; if (!fs.length) return;
    try {
      anda('Lendo o arquivo…'); const r = await conferir(fs, sel, (i, n) => anda(`Conferindo as fotos: ${i} de ${n}`)); anda('');
      const nao = r.nao.length ? `<p>${r.nao.length > 1 ? 'Estes ficam' : 'Este fica'} como ${r.nao.length > 1 ? 'estão' : 'está'}:</p><ul class="lista-s">${r.nao.map(([v, t]) => `<li>${esc(C.nomeTrab(C.normalizar(v)) || 'Sem nome')}: ${t}.</li>`).join('')}</ul>` : '';
      if (!r.bons.length) return void modal(`<h2>Nada para liberar</h2>${nao || '<p>Os laudos deste arquivo não estão neste aparelho, já foram arquivados ou ainda não podem ser.</p>'}`, [{ t: 'Fechar', prim: true, f: () => {} }]);
      const nome = fs.map(f => f.name).join(' e '), q = r.bons.reduce((n, b) => n + b.ids.length, 0), tam = r.bons.reduce((n, b) => n + b.tam, 0);
      const m = modal(`<h2>Arquivo conferido</h2><p>${plural(r.bons.length, 'laudo', 'laudos')} e ${plural(q, 'foto', 'fotos')}: tudo igual ao que está neste aparelho.</p>${nao}<p><b>Liberar ${mb(tam)}?</b> As fotos saem daqui e ficam só em "${esc(nome)}". Sem esse arquivo, não há como recuperar as fotos: guarde-o também fora do aparelho.</p>`,
        [{ t: 'Agora não', f: () => {} }, { t: 'Liberar as fotos', perigo: true, f: async () => { try { anda('Liberando o espaço…'); const f = await liberar(r.bons, nome); anda(''); toast(`${plural(f.n, 'laudo arquivado', 'laudos arquivados')}. ${mb(f.tam)} liberados.`, 6000); if (vale()) telaArquivar(C); } catch (x) { erro(x); } } }]); m.onclick = null;
    } catch (x) { erro(x); }
  };
}

// ---------- laudo arquivado: só leitura, com o PDF à mão ----------
export const selo = v => (v.arq ? ' · <b class="t">arquivado</b>' : '');
export function telaArquivado(C, volta) {
  const v = C.v(), { app, $, topo, modal, toast } = C, a = v.arq;
  app.innerHTML = `${topo(C.nomeTrab(v) || Palavra(v), volta)}<main class="pad form">
    <div class="cartao"><span class="mini t">${esc(nomeTipo(v))}</span><b>${Palavra(v)} ${esc(rotuloNum(v))} ${esc(v.revisao)}</b><span>${esc([v.cliente.nome, [v.imovel.endereco, v.imovel.cidade].filter(Boolean).join(', ')].filter(Boolean).join(' · '))}</span><span class="mini">${v.revistoria?.data || v.vistoria.data ? `Vistoria em ${dataBR(v.revistoria?.data || v.vistoria.data)} · ` : ''}${v.parecer && !v.ncs.length ? '' : `${plural(v.ncs.length, 'ficha', 'fichas')} · `}PDF gerado em ${dataBR(v.emitidoEm)}</span></div>
    <div class="aviso"><b>Arquivado em ${dia(a.em)}.</b> ${a.n > 1 ? `As ${a.n} fotos estão` : 'A foto está'} no arquivo "${esc(a.nome)}", que você guardou. Os dados, os croquis e o PDF continuam aqui.</div>
    <h2>PDF</h2><div class="pends">${Em.linhasPdf(v)}</div>
    <h2>${v.parecer ? 'Mudar ou revisar' : 'Mudar, revisar ou fazer a revistoria'}</h2>
    <p class="mini">Primeiro traga as fotos de volta. Escolha o arquivo em que elas foram guardadas, ou uma cópia de segurança que tenha este ${palavra(v)}.</p>
    <label class="btn prim grande">Trazer as fotos de volta<input type="file" accept=".zip,application/zip" id="arv" multiple hidden></label>
    <button type="button" class="btn link" id="arx">Excluir este ${palavra(v)}</button></main>`;
  Em.ligarPdfs(C, v);
  const anda = progresso(app.querySelector('main'));
  $('#arx').onclick = () => C.confirmar(`Excluir este ${palavra(v)}? Ele fica ${DIAS} dias em "Excluídos". O arquivo que você guardou não muda.`, 'Excluir', () => jogarFora(C, v));
  $('#arv').onchange = async e => {
    const fs = [...e.target.files]; e.target.value = ''; if (!fs.length) return;
    try {
      anda('Lendo o arquivo…'); const r = await Cp.lerArquivos(fs), tem = new Set(await db.chavesFotos()), faltam = todasFotos(v).filter(id => !tem.has(id)), ha = faltam.filter(id => r.z.has(`arquivos/${id}`));
      if (faltam.length && !ha.length) throw new Error(`Este arquivo não tem as fotos deste ${palavra(v)}. Procure por "${a.nome}".`);
      await Cp.trazerFotos(r, ha, (i, n) => anda(`Trazendo as fotos: ${i} de ${n}`)); await Cp.conferirArquivados(); anda('');
      const novo = await db.lerVistoria(v.id); if (novo.arq) return void modal(`<h2>Ainda faltam fotos</h2><p>Vieram ${ha.length} de ${faltam.length}. As outras estão em outro arquivo.</p>`, [{ t: 'Fechar', prim: true, f: () => {} }]);
      toast(`As fotos voltaram. O ${palavra(v)} está completo de novo.`, 4000); C.reabrir(v.id);
    } catch (x) { console.error(x); anda(''); modal(`<p>${esc(/quota/i.test(x.name + x.message) ? 'Falta espaço neste aparelho para as fotos.' : x.message)}</p>`, [{ t: 'Fechar', prim: true, f: () => {} }]); }
  };
}
