// Tela "Este aparelho": confere sozinha o que o app precisa para funcionar aqui e guia os testes que dependem da pessoa (caneta, câmera, arquivo e sem internet).
// O resultado é um texto sem dados de clientes, para enviar a quem cuida do app.
import * as db from './db.js';
import * as Ap from './aparelho.js';
import { camadaCaneta } from './caneta.js';
import { errosGuardados, limparErros, nesta } from './guarda.js';
import { exemplo } from './telalayout.js';
import { telaArquivo } from './campos.js';
import * as Tema from './tema.js';
import * as Lembretes from './lembretes.js';
import * as Pasta from './pasta.js';

const MEM = 'fmm-aparelho';   // as respostas ficam guardadas: um dos testes pede para fechar o app
const mem = () => { try { return JSON.parse(localStorage.getItem(MEM)) || {}; } catch { return {}; } };
const lembrar = x => { const m = { ...mem(), ...x }; localStorage.setItem(MEM, JSON.stringify(m)); return m; };
const seg = ms => `${(ms / 1000).toFixed(1).replace('.', ',')}\u00a0s`, vir = n => String(n).replace('.', ','), mb = n => `${vir((n / 1048576).toFixed(n < 1e7 ? 1 : 0))}\u00a0MB`;
const quando = d => new Date(d).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).replace(',', ' às');
const jpg = (c, q = .9) => new Promise(r => c.toBlob(r, 'image/jpeg', q));

async function quem() {
  const u = navigator.userAgent, v = r => (u.match(r) || [])[1] || '', d = await navigator.userAgentData?.getHighEntropyValues?.(['model', 'platformVersion']).catch(() => null);
  const nav = /SamsungBrowser/.test(u) ? `Samsung Internet ${v(/SamsungBrowser\/(\d+)/)}` : /CriOS/.test(u) ? `Chrome ${v(/CriOS\/(\d+)/)}` : /Edg/.test(u) ? `Edge ${v(/Edg\w*\/(\d+)/)}` : /Firefox|FxiOS/.test(u) ? `Firefox ${v(/(?:Firefox|FxiOS)\/(\d+)/)}` : /Chrome/.test(u) ? `Chrome ${v(/Chrome\/(\d+)/)}` : /Version\//.test(u) ? `Safari ${v(/Version\/([\d.]+)/)}` : '';
  const sis = Ap.ehIOS() ? (/iPhone/.test(u) ? 'iPhone' : 'iPad') : /Android/.test(u) ? ['Android', d?.platformVersion?.split('.')[0]].filter(Boolean).join(' ') : /Windows/.test(u) ? 'Windows' : /Mac/.test(u) ? 'Mac' : 'Computador';
  return { nome: [d?.model, sis].filter(Boolean).join(' · '), nav: [nav, Ap.instalado() ? 'app instalado' : 'aberto no navegador', `tela de ${innerWidth} × ${innerHeight}`, `densidade ${vir(+(devicePixelRatio || 1).toFixed(2))}`].filter(Boolean).join(' · ') };
}

// foto pequena com a marca "girada" que as câmeras gravam: a metade vermelha tem de sair em cima
async function fotoEmPe() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 32; const g = c.getContext('2d'); g.fillStyle = '#d00'; g.fillRect(0, 0, 32, 32); g.fillStyle = '#00d'; g.fillRect(32, 0, 32, 32);
  const j = new Uint8Array(await (await jpg(c, .95)).arrayBuffer()), marca = [255, 225, 0, 34, 69, 120, 105, 102, 0, 0, 73, 73, 42, 0, 8, 0, 0, 0, 1, 0, 18, 1, 3, 0, 1, 0, 0, 0, 6, 0, 0, 0, 0, 0, 0, 0];
  const im = await createImageBitmap(await db.prepararFoto(new Blob([j.slice(0, 2), new Uint8Array(marca), j.slice(2)], { type: 'image/jpeg' })));
  c.width = im.width; c.height = im.height; g.drawImage(im, 0, 0); const cor = (x, y) => g.getImageData(x, y, 1, 1).data;
  return im.width === 32 && im.height === 64 && cor(16, 8)[0] > 150 && cor(16, 56)[2] > 150;
}

let C = null, PDF = null, res = {};
// cada teste devolve [ 'ok' | 'av' | 'ruim', texto ]
const TESTES = [
  ['guardar', 'Guardar os trabalhos', async () => {
    const a = new Uint8Array(3e6), id = `teste-${db.uid()}`, t = performance.now(); for (let i = 0; i < a.length; i++) a[i] = (i * 31 + (i >> 8)) & 255;
    try {
      await db.limparTestes(); await db.salvarFoto(id, new Blob([a], { type: 'image/jpeg' })); await db.salvarFoto(`${id}b`, await db.lerFoto(id));   // grava, copia (como na revisão do laudo) e lê a cópia
      const r = new Uint8Array(await (await db.lerFoto(`${id}b`)).arrayBuffer()); if (r.length !== a.length || r.some((x, i) => x !== a[i])) return ['ruim', 'O que foi lido não é igual ao que foi gravado. Não use este navegador para vistorias.'];
      return ['ok', `3 MB gravados, copiados e lidos em ${seg(performance.now() - t)}.`];
    } finally { await db.excluirFoto(id); await db.excluirFoto(`${id}b`); }
  }],
  ['limpeza', 'Proteção dos dados', async () => {
    if (Ap.riscoIOS()) return ['ruim', 'O app não está instalado: o iPhone pode apagar os trabalhos depois de 7 dias sem uso.'];
    const s = navigator.storage, e = await s?.estimate?.().catch(() => null), uso = e?.usage ? ` ${mb(e.usage)} em uso, contando o próprio app.` : '';
    return await s?.persisted?.() || await s?.persist?.() ? ['ok', `O navegador não apaga os trabalhos por conta própria.${uso}`] : ['av', `Se faltar espaço no aparelho, o navegador pode apagar os trabalhos. Instale o app e faça cópias de segurança.${uso}`];
  }],
  ['offline', 'Abrir sem internet', async () => {
    const w = (await navigator.serviceWorker?.getRegistration?.())?.active; if (!w) return ['ruim', 'O app não ficou guardado neste navegador: sem internet, ele não abre aqui.'];
    const r = await new Promise(ok => { const c = new MessageChannel(); c.port1.onmessage = e => ok(e.data); w.postMessage('conferir', [c.port2]); setTimeout(() => ok(null), 4000); });
    return !r ? ['av', 'Não foi possível conferir. Feche o app, abra de novo com internet e repita.'] : r.tem === r.total ? ['ok', `Os ${r.total} arquivos do app estão guardados aqui.`] : ['av', `${r.tem} de ${r.total} arquivos guardados. Deixe o app aberto com internet por um minuto e repita.`];
  }],
  ['fotos', 'Fotos', async () => {
    const c = document.createElement('canvas'); c.width = 4000; c.height = 3000; const g = c.getContext('2d'), l = g.createLinearGradient(0, 0, 4000, 3000); l.addColorStop(0, '#6d5344'); l.addColorStop(1, '#eaf0f1'); g.fillStyle = l; g.fillRect(0, 0, 4000, 3000);
    for (let i = 0; i < 400; i++) { g.fillStyle = `hsl(${i * 37 % 360} 40% 55%)`; g.fillRect(i * 173 % 3900, i * 311 % 2900, 90, 60); }
    const f = await jpg(c); c.width = c.height = 0; const t = performance.now(), b = await db.prepararFoto(f), ms = performance.now() - t;
    if (!await fotoEmPe()) return ['ruim', 'As fotos tiradas em pé entram deitadas. Atualize o navegador ou o sistema do aparelho.'];
    return [ms > 4000 ? 'av' : 'ok', `Foto de 12 MP preparada em ${seg(ms)} (${mb(b.size)}). Fotos em pé entram na posição certa.`];
  }],
  ['pdf', 'Gerar o laudo em PDF', async viva => {
    const { gerarPDF } = await import('./pdf.js'), { abrirPdf } = await import('./artpdf.js'), ex = await exemplo(C), t = performance.now(), s = {};
    PDF = await gerarPDF({ ...structuredClone(ex.v), assinatura: null }, { lerFoto: ex.lerFoto, saida: s, etapa: () => { if (!viva()) throw new Error('parar'); } }); const ms = performance.now() - t;
    const d = await abrirPdf(PDF); await d.pagina(1, 400); d.fechar(); return [ms > 6e4 ? 'av' : 'ok', `Laudo de exemplo com ${s.total} folhas em ${seg(ms)}.`];
  }],
  ['enviar', 'Compartilhar arquivos', async () => (navigator.canShare?.({ files: [new File(['x'], 'teste.pdf', { type: 'application/pdf' })] }) ? ['ok', 'O laudo pode ir direto para o WhatsApp, o e-mail e outros aplicativos.'] : ['av', 'Este navegador não abre a janela de compartilhar: o PDF vai para a pasta Downloads.'])],
  ['pasta', 'Cópia automática em uma pasta', async () => {
    if (!Pasta.existe()) return ['av', Ap.ehIOS() ? 'O iPhone e o iPad não deixam o app gravar sozinho. Faça as cópias na tela Cópia de segurança.' : 'Este navegador não deixa o app gravar sozinho em uma pasta. Use o Chrome atualizado ou faça as cópias na tela Cópia de segurança.'];
    return !Pasta.resumo() ? ['ok', 'Este navegador aceita. Para ligar, abra Cópia de segurança.'] : Pasta.emDia() ? ['ok', 'Ligada e em dia.'] : ['av', 'Ligada, mas ainda sem gravação completa. Veja em Cópia de segurança.'];
  }],
  ['trena', 'Trena por Bluetooth', async () => {
    if (!navigator.bluetooth) return ['av', Ap.ehIOS() ? 'O iPhone e o iPad não conectam a trena: digite as medidas.' : 'Este navegador não conecta a trena. Use o Chrome.'];
    return await navigator.bluetooth.getAvailability?.().catch(() => true) === false ? ['av', 'O aparelho está com o Bluetooth desligado ou não tem Bluetooth.'] : ['ok', 'Pronto para conectar.'];
  }],
];
const SINAL = { ok: ['✓', 'certo'], av: ['!', 'atenção'], ruim: ['×', 'problema'] };

export async function telaAparelho(ctx) {
  C = ctx; const vale = nesta(), { app, $, esc, topo, toast } = C, m = mem(), q = await quem(), err = errosGuardados(); if (!vale()) return; res = {}; PDF = null;
  const viva = () => document.contains(raiz), simNao = (k, t) => `<div class="tst-q"><span>${t}</span><div class="chips">${[['s', 'Sim'], ['n', 'Não']].map(([v, r]) => `<button type="button" class="chip ${m[k] === v ? 'on' : ''}" data-resp="${k}:${v}">${r}</button>`).join('')}</div></div>`;
  app.innerHTML = `${topo('Este aparelho')}
  <main class="pad form ficha tst">
    ${Ap.avisoVersao()}${Ap.avisoInstalar()}
    <div class="cartao"><b>${esc(q.nome)}</b><span>${esc(q.nav)}</span><span class="mini">Versão ${C.versao} do app, em ${esc(location.host)}</span></div>${Ap.linkInstalar()}
    <h2>Cores do aplicativo</h2>
    <div class="cartao"><span>Vale só neste aparelho. As cores do laudo são escolhidas em Gestão, na tela da empresa.</span><div class="chips">${Tema.PALETAS.map(([n, c], i) => `<button type="button" class="chip ${(Tema.temaAtual() || Tema.PALETAS[0][1]).toLowerCase() === c.toLowerCase() ? 'on' : ''}" data-tema="${i ? c : ''}"><i class="bola" style="background:${c}"></i>${n}</button>`).join('')}</div>
      <label class="fld"><span>Outra cor</span><input type="color" id="tcor" value="${Tema.temaAtual() || Tema.PALETAS[0][1]}"></label></div>
    <h2>Lembretes</h2>
    <div class="cartao"><span>Notificação do que é de hoje e, um dia antes, das visitas, reuniões e prazos. Ela sai quando o app está aberto ou em segundo plano.</span><span id="tlemb-f">Com o app fechado, só o Android avisa, com o app instalado e sem hora certa. Para avisos na hora marcada, e no iPhone, ligue o Google Agenda em Agenda.</span>
      <button class="btn sec" id="tlemb">${Lembretes.ligados() ? 'Desligar os lembretes' : 'Ligar os lembretes'}</button></div>
    <h2>O que o app confere sozinho</h2>
    <ul class="tst-l">${TESTES.map(([k, t]) => `<li data-t="${k}"><i aria-hidden="true">…</i><div><b>${t}</b><span>Aguardando a vez</span></div></li>`).join('')}</ul>
    <button class="btn sec" id="tdn">Conferir de novo</button>
    <h2>O que você confere</h2>
    <div class="cartao"><b>1. Caneta e dedo</b><span>Risque com a caneta e depois com o dedo. Se a caneta tiver botão, aperte e risque de novo: o traço deve sumir.</span><div class="tst-tela"><canvas aria-label="Área para riscar"></canvas></div><span class="mini" id="tcn"></span></div>
    <div class="cartao"><b>2. Câmera</b><span>Tire uma foto com o aparelho em pé. Ela não é guardada.</span><label class="btn sec">Tirar uma foto<input type="file" accept="image/*" capture="environment" id="tcam" hidden></label><div id="tft"></div>${simNao('cam', 'A foto apareceu em pé e nítida?')}</div>
    <div class="cartao"><b>3. Arquivo do laudo</b><span>Use o laudo de exemplo: abra, envie para alguém e salve.</span><div class="linha3 bts"><button class="btn sec" data-arq="ver" disabled>Ver</button><button class="btn sec" data-arq="env" disabled>Enviar</button><button class="btn sec" data-arq="sal" disabled>Salvar</button></div>${simNao('arq', 'O arquivo abriu e chegou aonde você escolheu?')}</div>
    <div class="cartao"><b>4. Sem internet</b><span>Ligue o modo avião, feche o app, abra de novo pelo ícone e volte a esta tela.</span><span class="mini" id="trd">${m.semRede ? `O app abriu sem internet em ${quando(m.semRede)} ✓` : 'Ainda não aberto sem internet neste aparelho.'}</span></div>
    <h2>Resultado</h2>
    <p class="mini">Envie para quem cuida do app. Vai só o que está nesta tela: nenhum dado de cliente.</p>
    <button class="btn prim grande" id="tenv">Enviar o resultado</button><button class="btn sec" id="tcp">Copiar o resultado</button>
    ${err.length ? `<details class="mais"><summary>Erros registrados: ${err.length}</summary><ul class="tst-e">${err.map(e => `<li><b>${quando(e.em)}</b>${e.n > 1 ? ` (${e.n} vezes)` : ''} ${esc(e.m)} <span class="mini">${esc([e.tela, e.pilha].filter(Boolean).join(' · '))}</span></li>`).join('')}</ul><button class="btn link" id="terr">Apagar o registro</button></details>` : '<p class="mini">Nenhum erro registrado neste aparelho.</p>'}
  </main>`;
  const raiz = app.querySelector('.tst');
  const pintar = cor => { Tema.guardarTema(cor); const atual = (cor || Tema.PALETAS[0][1]).toLowerCase(); raiz.querySelectorAll('[data-tema]').forEach(b => b.classList.toggle('on', (b.dataset.tema || Tema.PALETAS[0][1]).toLowerCase() === atual)); $('#tcor').value = atual; };
  raiz.querySelectorAll('[data-tema]').forEach(b => b.onclick = () => pintar(b.dataset.tema));
  $('#tcor').onchange = e => pintar(e.target.value);
  const fechado = async () => { if (Lembretes.ligados() && await Lembretes.comAppFechado() && $('#tlemb-f')) $('#tlemb-f').textContent = 'Com o app fechado, este aparelho também avisa, entre 7 h e 21 h, sem hora certa. Para avisos na hora marcada, ligue o Google Agenda em Agenda.'; }; fechado();
  $('#tlemb').onclick = async () => {
    if (Lembretes.ligados()) { Lembretes.desligar(); $('#tlemb').textContent = 'Ligar os lembretes'; return; }
    const r = await Lembretes.ligar();
    if (r === 'ok') { $('#tlemb').textContent = 'Desligar os lembretes'; toast('Lembretes ligados neste aparelho'); fechado(); }
    else toast(r === 'sem' ? 'Este navegador não mostra notificações. No iPhone, instale o app na tela de início.' : 'As notificações estão bloqueadas. Libere nas configurações do navegador para este app.');
  };

  const mostra = (k, s, t) => { const li = raiz.querySelector(`[data-t="${k}"]`); li.className = s && `t-${s}`; li.querySelector('i').textContent = SINAL[s]?.[0] || '…'; li.querySelector('span').innerHTML = `${SINAL[s] ? `<span class="so-leitor">${SINAL[s][1]}: </span>` : ''}${esc(t)}`; };
  let vez = 0;
  const rodar = async () => {
    const n = ++vez, segue = () => viva() && n === vez; $('#tdn').disabled = true; raiz.querySelectorAll('[data-arq]').forEach(b => { b.disabled = true; });
    for (const [k, , f] of TESTES) {
      mostra(k, '', 'Conferindo…'); let r; try { r = await f(segue); } catch (e) { r = ['ruim', `Não funcionou: ${e.message || e.name}.`]; }
      if (!segue()) return; res[k] = r; mostra(k, ...r); if (k === 'pdf' && PDF) raiz.querySelectorAll('[data-arq]').forEach(b => { b.disabled = false; });
    }
    $('#tdn').disabled = false;
  };
  $('#tdn').onclick = rodar;

  // caneta e dedo: o que o navegador entrega de cada um
  const cx = raiz.querySelector('.tst-tela'), cv = cx.querySelector('canvas'), g = cv.getContext('2d'), k = Math.min(2, devicePixelRatio || 1), P = { ...(m.pen || {}) }, ult = new Map();
  cv.width = cx.clientWidth * k; cv.height = cx.clientHeight * k; g.lineCap = 'round'; g.strokeStyle = '#3A2E29';
  const conta = () => [P.pen ? `Caneta: sim, pressão de ${vir(P.min.toFixed(2))} a ${vir(P.max.toFixed(2))}` : '', P.bot ? 'botão da caneta: sim' : P.pen ? 'botão da caneta: ainda não' : '', P.touch ? 'dedo: sim' : '', P.mouse ? 'mouse: sim' : ''].filter(Boolean).join(' · ');
  const dizer = () => { $('#tcn').textContent = conta() || 'Nada riscado ainda.'; }; dizer();
  const ponto = (x, y) => { const r = cv.getBoundingClientRect(); return [(x - r.left) * k, (y - r.top) * k]; };
  const apagar = (x, y) => { P.bot = true; const [a, b] = ponto(x, y); g.clearRect(a - 14 * k, b - 14 * k, 28 * k, 28 * k); dizer(); };
  cv.onpointerdown = e => { cv.setPointerCapture?.(e.pointerId); ult.set(e.pointerId, ponto(e.clientX, e.clientY)); e.preventDefault(); };
  cv.onpointermove = e => {
    const de = ult.get(e.pointerId); if (!de) return; if (e.pointerType === 'pen' && e.buttons & 34) return apagar(e.clientX, e.clientY);
    const ate = ponto(e.clientX, e.clientY); g.lineWidth = (e.pointerType === 'pen' ? 1 + e.pressure * 5 : 2.5) * k; g.beginPath(); g.moveTo(...de); g.lineTo(...ate); g.stroke(); ult.set(e.pointerId, ate);
    P[e.pointerType] = true; if (e.pointerType === 'pen') { P.min = Math.min(P.min ?? 1, e.pressure); P.max = Math.max(P.max ?? 0, e.pressure); } dizer();
  };
  const solta = () => lembrar({ pen: P }); cv.onpointerup = cv.onpointercancel = e => { ult.delete(e.pointerId); solta(); };
  const cam = camadaCaneta({ tela: cx, cv, apagar, fim: solta }); addEventListener('hashchange', () => cam.remover(), { once: true });

  $('#tcam').onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return; const t = performance.now();
    try { const b = await db.prepararFoto(f), i = new Image(); i.src = URL.createObjectURL(b); i.alt = 'Foto do teste'; await i.decode(); $('#tft').replaceChildren(i); const s = document.createElement('span'); s.className = 'mini'; s.textContent = `${i.naturalWidth} × ${i.naturalHeight}, ${mb(b.size)}, pronta em ${seg(performance.now() - t)}`; $('#tft').append(s); lembrar({ camEm: s.textContent }); }
    catch (x) { console.error(x); toast('A foto não abriu neste navegador.', 4000); lembrar({ camEm: 'não abriu' }); }
  };
  const NOME = 'Teste do aparelho.pdf'; raiz.querySelectorAll('[data-arq]').forEach(b => { b.onclick = () => (b.dataset.arq === 'ver' ? telaArquivo(C, PDF, NOME, 'application/pdf') : C.entregar(PDF, NOME, b.dataset.arq === 'env')); });
  raiz.querySelectorAll('[data-resp]').forEach(b => { b.onclick = () => { const [kk, v] = b.dataset.resp.split(':'), novo = mem()[kk] === v ? '' : v; lembrar({ [kk]: novo }); raiz.querySelectorAll(`[data-resp^="${kk}:"]`).forEach(x => x.classList.toggle('on', x.dataset.resp === `${kk}:${novo}`)); }; });

  const texto = () => { const n = mem(), sn = x => ({ s: 'sim', n: 'NÃO' }[x] || 'não respondido'); return [`FMM Engenharia ${C.versao}: teste do aparelho em ${quando(Date.now())}`, `${q.nome} · ${q.nav} · ${location.host}`, '',
    ...TESTES.map(([kk, t]) => (res[kk] ? `${{ ok: 'Certo', av: 'Atenção', ruim: 'PROBLEMA' }[res[kk][0]]} – ${t}: ${res[kk][1]}` : `Sem resposta – ${t}`)), '',
    `Caneta e dedo: ${conta() || 'não testado'}`, `Câmera em pé e nítida: ${sn(n.cam)}${n.camEm ? ` (${n.camEm})` : ''}`, `Arquivo abriu e chegou ao destino: ${sn(n.arq)}`, `Abriu sem internet: ${n.semRede ? quando(n.semRede) : 'não testado'}`, '',
    `Erros registrados: ${err.length || 'nenhum'}`, ...err.map(e => `- ${quando(e.em)}${e.n > 1 ? ` (${e.n}x)` : ''} ${e.m} [${[e.tela, e.pilha].filter(Boolean).join(' · ')}]`)].join('\n'); };
  const copiar = async () => { const t = texto(); try { await navigator.clipboard.writeText(t); } catch { const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;top:0;opacity:0'; document.body.append(a); a.select(); document.execCommand('copy'); a.remove(); } toast('Resultado copiado.'); };
  $('#tcp').onclick = copiar;
  $('#tenv').onclick = async () => { if (!navigator.share) return copiar(); try { await navigator.share({ text: texto() }); } catch (e) { if (e.name !== 'AbortError') copiar(); } };
  if ($('#terr')) $('#terr').onclick = () => { limparErros(); telaAparelho(C); };
  rodar();
}
