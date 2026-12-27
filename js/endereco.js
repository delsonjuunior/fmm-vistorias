// O app mudou de endereço. O navegador guarda os dados por endereço: o que foi feito no antigo não aparece no novo, e vai para lá pela cópia de segurança.
// Aqui ficam os dois endereços e em que ponto da mudança este aparelho está. As telas estão em telamudar.js.
// Quem tem o app instalado no antigo continua abrindo pela cópia guardada no aparelho, sem receber versão nova. Por isso o próprio app precisa avisar.
const CH = 'fmm-endereco', MESMO = 'fmm-endereco-abre';
const prova = (() => { try { return (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && JSON.parse(sessionStorage.getItem('prova-endereco'))) || {}; } catch { return {}; } })();   // só no computador de quem desenvolve
const ANTIGO = prova.antigo || 'delsonjuunior.github.io';
export const NOVO = prova.novo || 'https://app.fmmengenharia.com.br/', nomeNovo = new URL(NOVO).host;
export const noAntigo = () => location.host === ANTIGO, noNovo = () => location.host === nomeNovo;

// vivo: quando o endereço novo respondeu · foi: a pessoa conferiu tudo no novo e encerrou este · nao: no novo, quem já trouxe a cópia ou não usava o app antes
const ler = () => { try { return JSON.parse(localStorage.getItem(CH)) || {}; } catch { return {}; } };
export const anotar = x => { try { localStorage.setItem(CH, JSON.stringify({ ...ler(), ...x })); } catch { /* sem espaço: pergunta de novo */ } };
export const mudou = () => noAntigo() && !!ler().vivo;
export const dispensou = () => !!ler().nao;
// o antigo, já encerrado, só aponta para o novo. "Abrir mesmo assim" vale até fechar a janela
export const encerrado = () => { let m = ''; try { m = sessionStorage.getItem(MESMO); } catch { /* sem essa memória, mostra o aviso */ } return mudou() && !!ler().foi && !m; };
export const encerrar = () => { anotar({ foi: new Date().toISOString() }); try { sessionStorage.removeItem(MESMO); } catch { /* não estava marcado */ } location.reload(); };
export const abrirMesmo = () => { try { sessionStorage.setItem(MESMO, '1'); } catch { anotar({ foi: '' }); } location.reload(); };

// O endereço novo já está no ar? true: a resposta mudou. null: não respondeu (sem internet, ou ele ainda não existe), e vale o que já se sabia
export async function procurar() {
  if (!noAntigo()) return false; let r; try { r = await fetch(`${NOVO}manifest.webmanifest?${Date.now()}`, { cache: 'no-store', credentials: 'omit' }); } catch { return null; }
  const era = !!ler().vivo, ok = r.ok && await r.json().then(m => !!m.start_url, () => false); if (ok === era) return false;
  anotar({ vivo: ok ? new Date().toISOString() : '' }); return true;
}
// procura ao abrir, quando a internet volta e quando a pessoa volta ao app, no máximo uma vez por hora
export function vigiar(avisar) {
  if (!noAntigo()) return; let ult = 0;
  const ve = async () => { if (document.hidden || navigator.onLine === false || Date.now() - ult < 36e5) return; ult = Date.now(); const r = await procurar(); if (r === null) ult -= 33e5; else if (r && mudou()) avisar(); };   // sem resposta: pode tentar de novo em 5 minutos
  ve(); addEventListener('online', ve); document.addEventListener('visibilitychange', ve);
}

// aparece junto do aviso de versão nova (aparelho.js). Na tela de entrada, com o app fechado, só aponta para o novo
export function avisoMudanca() {
  if (!mudou()) return ''; const porta = document.body.classList.contains('na-porta');
  return `<div class="aviso acao" data-mudanca><span><b>O app mudou de endereço.</b> ${porta ? `Entre por <b>${nomeNovo}</b>.` : `Agora ele fica em <b>${nomeNovo}</b>. Leve para lá o que está neste aparelho.`}</span>${porta ? `<a class="btn prim" href="${NOVO}">Abrir o novo</a>` : '<a class="btn prim" href="#/mudar">Fazer a mudança</a>'}</div>`;
}
