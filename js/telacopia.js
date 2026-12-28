// Telas da cópia de segurança: guardar, abrir, cópia automática em pasta e o aviso da tela inicial. Os dados estão em copia.js.
import * as db from './db.js';
import * as cfg from './config.js';
import * as Cp from './copia.js';
import * as Pasta from './pasta.js';
import { ehIOS } from './aparelho.js';
import { chave, ligarCampos } from './campos.js';
import { andamento, nesta } from './guarda.js';
import { plural, listaTxt } from './analise.js';
import { online, daGestao } from './acesso.js';
import { pausar, daCopia } from './sinc.js';

const NOMES = { vistorias: ['trabalho', 'trabalhos'], clientes: ['cliente', 'clientes'], servicos: ['serviço', 'serviços'], lancamentos: ['lançamento', 'lançamentos'], atividades: ['atividade', 'atividades'], demandas: ['demanda', 'demandas'], visitas: ['visita técnica', 'visitas técnicas'] };
const dias = iso => Math.floor((Date.now() - new Date(iso)) / 864e5), n2 = x => String(x).padStart(2, '0'), hora = d => `${n2(d.getHours())}:${n2(d.getMinutes())}`;
export const dataH = iso => { const d = new Date(iso); return `${n2(d.getDate())}/${n2(d.getMonth() + 1)}/${d.getFullYear()} às ${hora(d)}`; };
export const mb = n => (n >= 1e9 ? `${(n / 1e9).toFixed(1)} GB` : n >= 1e6 ? `${Math.round(n / 1e6)} MB` : `${Math.max(1, Math.round(n / 1e3))} KB`).replace('.', ',');
// o que há no aparelho, em uma linha: serve para conferir com outro. Contas fixas, saldo e meses fechados vão junto na cópia, sem entrar na contagem de lançamentos
const so = (g, l) => (g === 'lancamentos' ? (l || []).filter(x => x.tipo === 'rec' || x.tipo === 'desp') : l || []);
export const contagem = t => Cp.GAVETAS.filter(g => so(g, t[g]).length).map(g => plural(so(g, t[g]).length, ...NOMES[g]).replace(' ', '\u00a0')).join(' · ');
export const nomeArq = (t, d = new Date()) => `FMM Engenharia - ${t} ${d.getFullYear()}-${n2(d.getMonth() + 1)}-${n2(d.getDate())} ${n2(d.getHours())}h${n2(d.getMinutes())}.zip`;

// aviso de andamento, com os botões da tela parados até terminar. Texto vazio: terminou
export function progresso(tela) {
  let av = null; return t => { if (!t) { av?.fim(); av = null; } else if (av) av.texto(t); else av = andamento(t); tela.querySelectorAll('.btn').forEach(b => { b.toggleAttribute('aria-disabled', !!t); b.style.pointerEvents = t ? 'none' : ''; }); };
}

// aviso na tela inicial: mudou algo há mais de 7 dias da última cópia (ou nunca houve cópia). Com a cópia automática em dia, a de fora do aparelho é lembrada a cada 30
export function lembrete(lista) {
  const p = Pasta.resumo(), u = Cp.ultima();
  if (p?.pede) return '<div class="aviso acao" data-lembra><span><b>A cópia automática parou.</b> O navegador pede a sua permissão de novo para gravar na pasta.</span><button type="button" class="btn sec" data-pasta-ok>Permitir e continuar</button></div>';
  if (p?.erro) return `<div class="aviso acao" data-lembra><span><b>A cópia automática parou:</b> ${p.erro}.</span><a class="btn sec" href="#/copia">Ver a cópia</a></div>`;
  const auto = Pasta.emDia(p); if (auto && p.nuvem) return '';
  const l = lista.filter(v => !u || (v.atualizadoEm || '') > u.em), velho = l.map(v => v.criadoEm || v.atualizadoEm || '').sort()[0], lim = auto ? 30 : 7;
  if (!l.length || (u ? dias(u.em) < lim : !velho || dias(velho) < lim)) return '';
  return `<div class="aviso acao" data-lembra><span>${auto ? `A cópia automática está em dia, mas fica neste aparelho. ${u ? `A última guardada fora dele foi há ${dias(u.em)} dias.` : 'Guarde também uma fora dele.'}` : `${u ? `Última cópia de segurança há ${dias(u.em)} dias` : 'Ainda não há cópia de segurança'}. ${plural(l.length, 'trabalho está só neste aparelho', 'trabalhos estão só neste aparelho')}.`}</span><a class="btn sec" href="#/copia">Fazer a cópia</a></div>`;
}
let C0 = null; export const ligar = C => { C0 = C; }, ligarAutomatica = Pasta.ligarRelogio;
document.addEventListener('click', async e => {
  const b = e.target.closest?.('[data-pasta-ok]'); if (!b) return; b.disabled = true;
  try { if (await Pasta.continuar()) { b.closest('.aviso')?.remove(); C0?.toast('A cópia automática continua.'); Pasta.gravar().catch(x => console.error(x)); } else b.disabled = false; } catch (x) { console.error(x); b.disabled = false; location.hash = '#/copia'; }
});

// uma parte por vez: a seguinte só é preparada depois que esta foi guardada, para não encher a memória. anda(texto): o aviso de andamento. depois(): refaz a tela
async function fazerCopia(C, modo, anda, depois = () => {}) {
  const { esc, modal, toast } = C, h = new Date(), rot = { tudo: 'cópia completa', mudou: 'o que mudou', empresa: 'dados da empresa' }[modo]; let total = 0;
  try {
    anda('Preparando a cópia…');
    for await (const x of Cp.partes(modo, { aviso: (i, n) => anda(`Lendo as fotos: ${i} de ${n}`) })) {
      anda(''); const varias = x.parte > 1 || !x.ultima, nome = nomeArq(`${rot}${varias ? ` parte ${x.parte}${x.ultima ? ' (última)' : ''}` : ''}`, h);
      // o arquivo é entregue em um toque: no iPhone, a janela de compartilhar só abre logo depois do toque. Quem desiste dela pode tentar de novo
      let ok = null; while (ok === null) ok = await new Promise(r => { const m = modal(`<h2>${varias ? `Parte ${x.parte} pronta` : 'Cópia pronta'}</h2><p>${esc(nome)}<br><span class="mini">${mb(x.blob.size)}</span></p>${x.ultima ? '' : '<p class="mini">São fotos demais para um arquivo só. Guarde esta parte, e o app prepara a próxima.</p>'}`, [{ t: varias ? 'Parar aqui' : 'Fechar', f: () => r(false) }, { t: x.ultima ? 'Guardar o arquivo' : 'Guardar e continuar', prim: true, f: async () => r(await C.entregar(x.blob, nome) || null) }]); m.onclick = null; });
      if (!ok) { if (varias) toast(x.parte > 1 ? 'A cópia ficou incompleta. Use "Copiar só o que mudou" para levar o resto.' : 'A cópia não foi guardada.', 6000); break; }
      total += x.blob.size; if (modo !== 'empresa') await Cp.anotarCopia(modo, x, total); if (!x.ultima) anda('Preparando a próxima parte…');
    }
    anda(''); depois();
  } catch (e) { console.error(e); anda(''); toast(`Não foi possível fazer a cópia: ${e.message}.`, 6000); }
}
export const copiaRapida = (C, depois) => fazerCopia(C, 'tudo', progresso(C.app), depois);   // na tela de entrada, com o app fechado, e na mudança de endereço

// ---------- abrir ----------
// anda: o aviso de andamento. re(): refaz a tela depois de juntar
function abrirCopia(C, anda, re) {
  const { esc, modal, toast } = C, erro = e => { console.error(e); anda(''); modal(`<p>${esc(e.message)}</p>`, [{ t: 'Fechar', prim: true, f: () => {} }]); };
  const trazer = async (r, emp) => {
    try { anda('Trazendo os dados…'); await pausar(true); const novos = db.CADASTROS.flatMap(g => r.plano[g].novos.map(o => [g, o])), antes = online() ? (await Promise.all(db.CADASTROS.map(async g => { const s = new Set(r.plano[g].trocar.map(o => o.id)); return s.size ? (await db.listar(g)).filter(o => s.has(o.id)).map(o => [g, o]) : []; }))).flat() : []; const f = await Cp.aplicar(r, emp, (i, n) => anda(`Trazendo as fotos: ${i} de ${n}`)); await daCopia(novos, antes); anda(''); await re(); if (f.n) modal(`<h2>Falta outro arquivo</h2><p>Os dados foram juntados, mas ${f.n > 1 ? `${f.n} fotos ou arquivos` : '1 foto ou arquivo'} de ${plural(f.em, 'registro', 'registros')} não ${f.n > 1 ? 'estavam' : 'estava'} nesta cópia. ${online() ? `${f.n > 1 ? 'Podem estar' : 'Pode estar'} em outro aparelho da equipe, porque a conta não guarda fotos nem arquivos, ou em outro arquivo da cópia.` : 'Abra também a completa, as outras partes ou as do que mudou.'}</p>`, [{ t: 'Entendi', prim: true, f: () => {} }]); else toast('Cópia juntada aos dados deste aparelho.', 4000); return true; }
    catch (er) { console.error(er); anda(''); toast(/quota/i.test(er.name + er.message) ? 'Falta espaço neste aparelho para as fotos da cópia.' : `Não foi possível juntar: ${er.message}`, 6000); return false; }
    finally { pausar(false); }
  };
  const perguntar = (r, depois = () => {}, titulo = 'Juntar esta cópia?', porque = '', arq = true) => {   // arq: veio de um arquivo, com data
    if (r.igualEmpresa && !r.fotos && !Cp.GAVETAS.some(g => r.plano[g].novos.length || r.plano[g].trocar.length)) { modal(arq ? '<h2>Nada novo nesta cópia</h2><p>Tudo o que está nela já está neste aparelho, na mesma versão ou mais recente.</p>' : '<h2>Nada a juntar</h2><p>Tudo o que havia antes do login já está no seu acesso.</p>', [{ t: 'Fechar', prim: true, f: () => {} }]); return depois(); }
    const lin = Cp.GAVETAS.map(g => { const q = r.plano[g], x = [q.novos.length && plural(q.novos.length, 'novo', 'novos'), q.trocar.length && `${q.trocar.length} mais ${q.trocar.length > 1 ? 'recentes' : 'recente'} na cópia`, q.velhos && `${q.velhos} mais ${q.velhos > 1 ? 'recentes' : 'recente'} aqui`, q.iguais && plural(q.iguais, 'igual', 'iguais')].filter(Boolean); return x.length ? `<li><b>${NOMES[g][1][0].toUpperCase()}${NOMES[g][1].slice(1)}</b>: ${x.join(', ')}</li>` : ''; }).join('') + (r.fotos && !r.d.soEmpresa ? `<li><b>Fotos e arquivos</b>: ${plural(r.fotos, 'novo', 'novos')}</li>` : '') + (r.arqs ? `<li>${plural(r.arqs, 'foto', 'fotos')} de laudos arquivados não ${r.arqs > 1 ? 'voltam' : 'volta'} por aqui. Para trazer, abra o laudo.</li>` : '');
    const conta = online(), emp = r.igualEmpresa ? '' : !daGestao() ? '<p class="mini">Os dados da empresa não mudam: só quem é da gestão troca esses dados.</p>' : `<label class="chk"><input type="checkbox" id="cemp" ${!conta && (r.d.soEmpresa || !cfg.bruto()) ? 'checked' : ''}> <span>Trocar os dados da empresa ${conta ? 'de toda a equipe' : 'deste aparelho'} ${arq ? 'pelos da cópia' : 'pelos de antes do login'}<small class="mini"> (logo, equipe, layouts e modelos)</small></span></label>`;   // com a conta, a troca vale para todos: nunca vem marcada
    const m = modal(`<h2>${titulo}</h2>${porque}${arq ? `<p class="mini">Feita em ${dataH(r.d.em)}</p>` : ''}${lin ? `<ul class="lista-s">${arq ? lin : lin.replace(/ na cópia/g, ' lá').replace(/ aqui/g, ' no seu acesso')}</ul>` : `<p>${arq ? 'Esta cópia traz' : 'Há'} só os dados da empresa.</p>`}${conta && lin ? '<p class="mini">Os clientes, os serviços e a agenda que entrarem aqui vão também para a conta da empresa.</p>' : ''}${emp}`,
      [{ t: 'Cancelar', f: () => {} }, { t: 'Juntar', prim: true, f: async () => { if (await trazer(r, !!m.querySelector('#cemp')?.checked)) depois(); } }]);
  };
  return { erro, perguntar };
}
// os arquivos que a pessoa escolheu
const escolhidos = (C, anda, { erro, perguntar }) => async e => {
  const fs = [...e.target.files]; e.target.value = ''; if (!fs.length) return;
  try { anda('Lendo o arquivo…'); const r = await Cp.abrir(fs); anda(''); if (r.umLaudo) { C.toast('Trabalho importado.'); location.hash = `#/v/${r.umLaudo.id}`; return; } perguntar(r); } catch (er) { erro(er); }
};
// o mesmo botão em outra tela: no início do endereço novo (telamudar.js)
export function ligarAbrir(C, el, re) { const anda = progresso(C.app.querySelector('main')); el.onchange = escolhidos(C, anda, abrirCopia(C, anda, re)); }
// os dados que já estavam no aparelho antes do login entram como se fossem uma cópia de segurança. Os antigos continuam guardados à parte
export async function juntarAntes(C, re) {
  const anda = progresso(C.app.querySelector('main')), { erro, perguntar } = abrirCopia(C, anda, re);
  try { anda('Lendo os dados…'); const r = await Cp.planejar(await Cp.deOutro('')); anda(''); perguntar(r, () => {}, 'Juntar ao seu acesso?', '<p>O que já estava neste aparelho antes do login passa a abrir com o seu usuário.</p>', false); } catch (e) { erro(e); }
}

export async function telaCopia(C) {
  const vale = nesta(), { app, $, esc, topo, modal, toast } = C, T = await Cp.lerTudo(), ids = await Cp.idsDaCopia(), novos = await Cp.idsNovos(), falta = await Cp.faltando(), est = await navigator.storage?.estimate?.().catch(() => null), fixo = await navigator.storage?.persisted?.().catch(() => null), u = Cp.ultima(), ch = Cp.completa(u), p = Pasta.resumo(); if (!vale()) return;
  const mexidos = Cp.mexidos(T, u), arqs = T.vistorias.filter(v => v.arq).length, emit = T.vistorias.filter(v => v.emitidoEm && !v.arq && v.tipoLaudo !== 'croqui').length;
  const quando = iso => `${dataH(iso)}${dias(iso) ? ` (há ${plural(dias(iso), 'dia', 'dias')})` : ''}`, parc = !!novos, mudou = !!novos?.length || mexidos > 0;
  const tamF = db.espacoDados(est);
  app.innerHTML = `${topo('Cópia de segurança')}
  <main class="pad form ficha">
    <p class="mini">${online() ? 'Clientes, serviços e agenda estão também na conta da empresa. Os laudos, as fotos e os arquivos ficam só neste aparelho: a cópia protege contra perda, troca de celular e limpeza do navegador, e também passa os laudos para outro aparelho.' : 'Tudo o que você faz no app fica só neste aparelho. A cópia protege contra perda, troca de celular e limpeza do navegador, e também passa os trabalhos para outro aparelho.'}</p>
    <h2>Guardar</h2>
    <div class="cartao"><b>${contagem(T) || 'Nada para guardar ainda'}</b><span>${plural(ids.length, 'foto ou arquivo', 'fotos e arquivos')}${ids.length && tamF > 1e5 ? ` · cerca de ${mb(tamF)}` : ''}</span>${arqs ? `<span class="mini">${plural(arqs, 'laudo arquivado', 'laudos arquivados')}: as fotos ${arqs > 1 ? 'deles' : 'dele'} estão no arquivo que você guardou</span>` : ''}<span class="mini">${ch ? `Última cópia completa: ${quando(ch.em)}${ch.partes > 1 ? `, em ${ch.partes} partes` : ''}` : novos ? 'A cópia completa parou no meio. Use "Copiar só o que mudou" para levar o resto.' : 'Nenhuma cópia completa feita neste aparelho'}</span>${u?.parcial ? `<span class="mini">Última do que mudou: ${quando(u.em)}</span>` : ''}</div>
    ${parc ? `<button class="btn ${mudou ? 'prim' : 'sec'} grande" data-cp="mudou">Copiar só o que mudou</button><p class="mini">${mudou ? `Desde a última cópia: ${listaTxt([mexidos && plural(mexidos, 'registro mexido', 'registros mexidos'), novos.length && plural(novos.length, 'foto ou arquivo novo', 'fotos e arquivos novos')].filter(Boolean))}. Guarde junto com as anteriores: para recuperar tudo, você vai precisar da completa e de todas as que vieram depois dela.` : 'Nada mudou desde a última cópia.'}</p>` : ''}
    <button class="btn ${parc ? 'sec' : 'prim'} grande" data-cp="tudo">${parc ? 'Fazer outra cópia completa' : 'Fazer a cópia completa'}</button>
    <p class="mini">Guarde o arquivo fora do aparelho: Google Drive, e-mail ou computador. Ele contém dados de clientes: não deixe em pasta compartilhada.${tamF > Cp.LIMITE ? ` Como são muitas fotos, ela sai em partes de até ${mb(Cp.LIMITE)}.` : ''}</p>
    <h2>Cópia automática</h2><div id="cp-auto" class="form"></div>
    ${emit || arqs ? `<h2>Liberar espaço</h2><a class="cartao emp-l" href="#/copia/arquivar"><span><b>Arquivar laudos antigos</b><span>Guarde os já emitidos em um arquivo e libere as fotos deste aparelho. Os dados e o PDF continuam no app.</span></span><i aria-hidden="true">›</i></a>` : ''}
    <h2>Abrir uma cópia</h2>
    ${falta.n ? `<div class="aviso">${falta.n > 1 ? `Faltam ${falta.n} fotos ou arquivos` : 'Falta 1 foto ou arquivo'} em ${plural(falta.em, 'registro', 'registros')}. ${online() ? `${falta.n > 1 ? 'Podem estar' : 'Pode estar'} em outro aparelho da equipe, porque a conta não guarda fotos nem arquivos, ou em outro arquivo da cópia.` : `${falta.n > 1 ? 'Estão' : 'Está'} em outro arquivo da cópia: a completa, outra parte ou a do que mudou. Abra esse arquivo também.`}</div>` : ''}
    <label class="btn sec">Escolher os arquivos da cópia<input type="file" accept=".zip,.json,application/zip,application/json" id="abrir" multiple hidden></label>
    ${Pasta.existe() ? '<button type="button" class="btn sec" id="abrirp">Abrir a pasta da cópia automática</button>' : ''}
    <p class="mini">Nada é apagado. O app junta os dados: traz o que falta aqui e, quando o mesmo trabalho existe nos dois, fica com a versão mais recente. Se a cópia tem mais de um arquivo, escolha todos de uma vez.</p>
    <h2>Só os dados da empresa</h2>
    <button class="btn sec" data-cp="empresa">Copiar só os dados da empresa</button>
    <p class="mini">Logo, equipe, assinaturas, equipamentos, layouts e modelos de texto, para deixar outro aparelho igual a este. Para enviar um trabalho só, abra-o e use "Salvar uma cópia".</p>
    <h2>Armazenamento</h2>
    <div class="cartao"><b>${est ? `${mb(est.usage || 0)} em uso, contando o próprio app` : 'Este navegador não informa o espaço usado'}</b><span>${est?.quota ? `O navegador deixa o app usar até ${mb(est.quota)}, se o aparelho tiver esse espaço livre. ` : ''}${fixo ? 'O navegador está avisado para não apagar os dados do app.' : 'Quando falta espaço, o navegador pode apagar os dados de sites pouco usados.'}</span></div>
    ${fixo || !navigator.storage?.persist ? '' : '<button class="btn sec" id="fixar">Pedir ao navegador para não apagar</button>'}
  </main>`;
  const anda = progresso(app.querySelector('main')), naqui = () => /^#\/copia$/.test(location.hash), re = (y = scrollY) => { if (naqui()) return telaCopia(C).then(() => scrollTo(0, y)); };

  app.querySelectorAll('[data-cp]').forEach(b => { b.onclick = () => fazerCopia(C, b.dataset.cp, anda, () => re(0)); });
  if ($('#fixar')) $('#fixar').onclick = async () => { const ok = await navigator.storage.persist(); toast(ok ? 'Pronto: o navegador não vai apagar os dados sozinho.' : 'O navegador não aceitou agora. Instale o app na tela inicial e tente de novo.', 5000); if (ok) re(); };

  const { erro, perguntar } = abrirCopia(C, anda, re);
  $('#abrir').onchange = escolhidos(C, anda, { erro, perguntar });
  // escolher uma pasta: quem desiste da janela do aparelho não vê erro
  const escolher = async modo => { try { return await window.showDirectoryPicker({ id: 'fmm-copia', mode: modo, startIn: 'documents' }); } catch (e) { if (e.name !== 'AbortError') erro(e.name === 'SecurityError' || e.name === 'NotAllowedError' ? new Error('O navegador não deixou usar esta pasta. Escolha outra, dentro de Documentos.') : e); return null; } };
  if ($('#abrirp')) $('#abrirp').onclick = async () => { const d = await escolher('read'); if (!d) return; try { anda('Lendo a pasta…'); const r = await Pasta.abrirPasta(d); anda(''); perguntar(r); } catch (e) { erro(e); } };

  // ---------- cópia automática ----------
  const auto = $('#cp-auto'), gravarJa = () => Pasta.gravar().catch(e => console.error(e)).then(() => pintar());
  const pintar = () => {
    if (!auto.isConnected) return; const r = Pasta.resumo(), g = Pasta.emCurso();   // a tela pode ter sido refeita enquanto a cópia era gravada
    if (!r) {
      auto.innerHTML = Pasta.existe() ? `<div class="cartao"><b>O app grava sozinho em uma pasta</b><span>Você escolhe a pasta uma vez. Daí em diante, com o app aberto, o que mudou vai para ela a cada 10 minutos.</span></div>
        <button type="button" class="btn sec grande" id="pliga">Escolher a pasta e ligar</button>
        <p class="mini"><b>No celular e no tablet,</b> a pasta fica no próprio aparelho${tamF > 5e7 ? ` e ocupa mais ${mb(tamF)}` : ''}. Ela traz tudo de volta se o navegador apagar os dados do app, mas não protege de perda ou roubo: continue guardando uma cópia fora. <b>No computador,</b> escolha uma pasta do Google Drive ou do OneDrive, e a cópia vai também para a nuvem.</p>`
        : `<p class="mini">${ehIOS() ? 'No iPhone e no iPad, o navegador não deixa o app gravar sozinho em uma pasta.' : 'Este navegador não deixa o app gravar sozinho em uma pasta. No Chrome atualizado, sim.'} Aqui, o app lembra você da cópia a cada 7 dias.</p>`;
      if ($('#pliga')) $('#pliga').onclick = ligarPasta; return;
    }
    const est2 = g ? `Gravando ${g.n ? `${g.i} de ${g.n}` : 'os dados'}… Pode continuar usando o app.` : r.erro ? `Parou: ${esc(r.erro)}.` : r.pede ? 'Parou: o navegador pede a sua permissão de novo.' : r.em ? `Última gravação: ${dataH(r.em)} · ${plural(r.n || 0, 'foto ou arquivo', 'fotos e arquivos')} na pasta` : 'Ainda não gravou.';
    auto.innerHTML = `<div class="cartao"><b>${r.erro || r.pede ? '⚠ Cópia automática parada' : '✓ Ligada'}</b><span>Pasta: ${esc(r.nome)}</span><span class="mini" id="pest" role="status">${est2}</span></div>
      ${r.pede && !g ? '<button type="button" class="btn prim grande" id="pcont">Permitir e continuar</button>' : ''}
      <div class="chaves">${chave(r, 'nuvem', 'Esta pasta vai para a nuvem', 'Google Drive ou OneDrive no computador: o app deixa de lembrar da cópia fora do aparelho')}</div>
      <div class="linha2 bts"><button type="button" class="btn sec" id="pja" ${g || r.pede ? 'disabled' : ''}>${r.erro ? 'Tentar de novo' : 'Gravar agora'}</button><button type="button" class="btn sec" id="ptroca" ${g ? 'disabled' : ''}>Trocar a pasta</button></div>
      <button type="button" class="btn link" id="pdes" ${g ? 'disabled' : ''}>Desligar a cópia automática</button>`;
    ligarCampos(auto, r, () => Pasta.anotar({ nuvem: !!r.nuvem }));
    $('#pja').onclick = gravarJa; $('#ptroca').onclick = ligarPasta; if ($('#pcont')) $('#pcont').onclick = async () => { if (await Pasta.continuar()) gravarJa(); pintar(); };
    $('#pdes').onclick = () => C.confirmar('Desligar a cópia automática? O que já está na pasta continua lá.', 'Desligar', async () => { await Pasta.desligar(); pintar(); });
  };
  const ligarPasta = async () => {
    const d = await escolher('readwrite'); if (!d) return;
    try {
      anda('Testando a pasta…'); const a = await Pasta.provar(d); anda('');
      const segue = async () => { await Pasta.ligar(a); Pasta.gravar().catch(x => console.error(x)); await re(); toast('Cópia automática ligada.', 4000); }, falta2 = a.la && (Cp.GAVETAS.some(g => a.la.plano[g].novos.length || a.la.plano[g].trocar.length) || (!cfg.bruto() && !a.la.igualEmpresa));
      // a pasta já tem uma cópia com coisas que não estão aqui (o navegador apagou o app, ou é de outro aparelho): primeiro junta, para não gravar por cima
      if (falta2) perguntar(a.la, segue, 'Esta pasta já tem uma cópia', '<p>Ela tem dados que não estão neste aparelho. Junte antes de ligar, para o app não gravar por cima deles.</p>'); else await segue();
    } catch (e) { erro(new Error(`Não deu para usar esta pasta: ${e.message}. Tente outra, dentro de Documentos.`)); }
  };
  pintar(); let ult = 0; Pasta.ouvir(() => { if (!naqui() || !auto.isConnected) return Pasta.ouvir(null); const g = Pasta.emCurso(); if (g && g.i && Date.now() - ult < 300 && $('#pest')) return; ult = Date.now(); if (g?.i && $('#pest')) $('#pest').textContent = `Gravando ${g.i} de ${g.n}… Pode continuar usando o app.`; else pintar(); });
}
