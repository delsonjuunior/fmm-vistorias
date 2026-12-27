// O aparelho em uso: iPhone ou não, app instalado ou aberto no navegador, versão nova e entrega de arquivos (guardar e enviar).
import { avisoMudanca } from './endereco.js';

let C = null, convite = null, nova = null, trocando = false;

const UA = () => navigator.userAgent;
export const ehIOS = () => /iP(hone|ad|od)/.test(UA()) || (/Mac/.test(UA()) && navigator.maxTouchPoints > 1);   // o iPad se apresenta como Mac
export const instalado = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;

// ---------- instalar ----------
const LINK = '<button class="btn link" type="button" data-instalar>Instalar o app neste aparelho</button>';
const porConvite = () => { const e = document.getElementById('inst'); if (e) e.innerHTML = convite && !instalado() ? LINK : ''; };
addEventListener('beforeinstallprompt', e => { e.preventDefault(); convite = e; porConvite(); });
addEventListener('appinstalled', () => { convite = null; porConvite(); });
document.addEventListener('click', e => { if (e.target.closest?.('[data-instalar]')) instalar(); });

export const riscoIOS = () => ehIOS() && !instalado();
export const avisoInstalar = () => (riscoIOS() ? '<div class="aviso acao"><span><b>Instale o app antes de usar.</b> Aberto pelo navegador, o iPhone pode apagar os trabalhos se o app ficar 7 dias sem uso.</span><button class="btn prim" type="button" data-instalar>Como instalar</button></div>' : '');
export const linkInstalar = () => `<div id="inst">${convite && !instalado() ? LINK : ''}</div>`;

const PASSOS = {
  ios: ['Abra esta página no Safari.', 'Toque em <b>Compartilhar</b> (o quadrado com a seta para cima).', 'Toque em <b>Adicionar à Tela de Início</b>. Se não aparecer, toque em "Editar Ações", no fim da lista, e inclua essa opção.', 'Deixe <b>Abrir como App da Web</b> ligado e toque em <b>Adicionar</b>.', 'Daqui em diante, abra o app sempre pelo ícone.'],
  android: ['Abra esta página no Chrome.', 'Toque nos três pontinhos, no alto da tela.', 'Toque em <b>Adicionar à tela inicial</b> e depois em <b>Instalar</b>.', 'Daqui em diante, abra o app pelo ícone.'],
  pc: ['Abra esta página no Chrome ou no Edge.', 'Clique no ícone de instalar, no fim da barra de endereço (ou no menu do navegador, em <b>Instalar</b>).', 'Daqui em diante, abra o app pelo ícone.'],
};
const plataforma = () => (ehIOS() ? 'ios' : /Android/.test(UA()) ? 'android' : 'pc');
export const passosInstalar = onde => PASSOS[plataforma()].map(p => p.replace('esta página', `<b>${onde}</b>`));   // onde: um endereço que não é o desta página (telamudar.js)
export async function instalar() {
  if (convite) { const c = convite; c.prompt(); const r = await c.userChoice.catch(() => null); if (r?.outcome === 'accepted') { convite = null; porConvite(); } return; }
  const k = plataforma(), porta = document.body.classList.contains('na-porta');   // porta: ainda na tela de entrada
  C.modal(`<h2>Instalar o app</h2><ol class="passos">${PASSOS[k].map(p => `<li>${p}</li>`).join('')}</ol>${k === 'ios' && porta ? '<p class="mini">O app instalado começa vazio, e a senha se cria nele. Se você recebeu um convite, copie o link antes: no app instalado, toque em <b>Primeiro acesso</b> e cole o link.</p>' : k === 'ios' ? '<p class="mini">O app instalado começa vazio: os trabalhos feitos no navegador não passam sozinhos. Se já houver algum, faça antes uma cópia de segurança e abra essa cópia no app instalado.</p>' : ''}`,
    [...(k === 'ios' && !porta ? [{ t: 'Fazer a cópia', f: () => { location.hash = '#/copia'; } }] : []), { t: 'Entendi', prim: true, f: () => {} }]);
}

// ---------- versão nova: é baixada inteira por trás e só entra quando a pessoa aceita, para não trocar arquivos no meio de uma vistoria ----------
// antes dela, o aviso de que o app mudou de endereço: no antigo, não chega mais versão nova
export const avisoVersao = () => avisoMudanca() + (nova ? '<div class="aviso acao"><span><b>Há uma versão nova do app.</b> A troca leva alguns segundos e não mexe nos seus trabalhos.</span><button class="btn prim" type="button" data-atualizar>Atualizar</button></div>' : '');
document.addEventListener('click', e => { const b = e.target.closest?.('[data-atualizar]'); if (!b || !nova) return; b.disabled = true; b.textContent = 'Atualizando…'; trocando = true; nova.postMessage('atualizar'); setTimeout(() => location.reload(), 6000); });
export function ligarAparelho(ctx, chegou) {
  C = ctx; if (!navigator.onLine) try { localStorage.setItem('fmm-aparelho', JSON.stringify({ ...JSON.parse(localStorage.getItem('fmm-aparelho') || '{}'), semRede: Date.now() })); } catch { /* sem espaço */ }   // responde sozinho ao teste "sem internet"
  const sw = navigator.serviceWorker; if (!sw || location.protocol === 'file:') return;
  // no computador de quem desenvolve, o app lê sempre os arquivos da pasta. Com ?sw no endereço, funciona como o publicado (para testar sem internet)
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && !/[?&]sw\b/.test(location.search)) { sw.getRegistrations().then(l => l.forEach(r => r.unregister())).catch(() => {}); return; }
  sw.addEventListener('controllerchange', () => { if (trocando) location.reload(); });
  sw.register('sw.js').then(reg => {
    const pronta = w => { if (sw.controller && w !== nova) { nova = w; chegou(); } };   // sem controller é a primeira vez: não há o que atualizar
    if (reg.waiting) pronta(reg.waiting);
    reg.addEventListener('updatefound', () => { const w = reg.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed') pronta(w); }); });
    let ult = Date.now(); document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - ult > 36e5) { ult = Date.now(); reg.update().catch(() => {}); } });   // quem deixa o app aberto por dias
  }).catch(() => {});
}

// ---------- arquivos ----------
export const nomeGuardar = () => (ehIOS() ? 'Salvar em Arquivos' : 'Salvar na pasta Downloads');
function baixar(b) { const a = document.createElement('a'), u = URL.createObjectURL(b); a.href = u; a.download = b.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 6e4); }
// Guardar: vai para Downloads; no iPhone e no iPad, abre a janela de compartilhar, que tem "Salvar em Arquivos" (baixar direto prende o app instalado em uma tela sem volta).
// Enviar: abre a janela de compartilhar; onde ela não existe, o arquivo vai para Downloads.
export async function entregar(arqs, enviar = false, denovo = false) {
  const l = [arqs].flat(), quer = enviar || ehIOS();
  if (quer && navigator.canShare?.({ files: l })) {
    try { await navigator.share(ehIOS() ? { files: l } : { files: l, title: l[0].name.replace(/\.\w+$/, '') }); return true; }
    catch (e) {
      if (/AbortError|InvalidStateError/.test(e.name)) return false;   // desistiu, ou a janela já estava aberta
      // a janela só abre logo depois de um toque: se o arquivo demorou para ficar pronto, pede outro
      if (e.name === 'NotAllowedError' && !denovo) return new Promise(ok => { C.modal(`<h2>${l.length > 1 ? 'Arquivos prontos' : 'Arquivo pronto'}</h2><p>${l.map(a => C.esc(a.name)).join('<br>')}</p>`, [{ t: 'Fechar', f: () => ok(false) }, { t: enviar ? 'Compartilhar' : 'Guardar ou enviar', prim: true, f: () => ok(entregar(l, enviar, true)) }]); });
      console.error(e);
    }
  }
  l.forEach((a, i) => setTimeout(() => baixar(a), i * 400));
  C.toast(enviar ? 'A janela de compartilhar não abriu aqui. O arquivo foi salvo em Downloads.' : l.length > 1 ? `${l.length} arquivos salvos em Downloads.` : `Salvo em Downloads: ${l[0].name}`, 4000); return true;
}
