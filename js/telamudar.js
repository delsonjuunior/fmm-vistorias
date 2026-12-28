// A mudança de endereço. No antigo: guardar a cópia, abrir o novo, conferir e encerrar. No novo: trazer a cópia.
// O que vai de um para o outro é a cópia de segurança de sempre (copia.js). Nada é apagado no antigo.
import * as cfg from './config.js';
import * as Cp from './copia.js';
import * as En from './endereco.js';
import { copiaRapida, ligarAbrir, contagem, dataH } from './telacopia.js';
import { ehIOS, instalado, riscoIOS, passosInstalar } from './aparelho.js';
import { acesso } from './acesso.js';
import { passo } from './campos.js';
import { copiar } from './receber.js';
import { plural } from './analise.js';
import { nesta, refazer } from './guarda.js';

export const INFO_MUDAR = {
  mtrazer: ['Trazer do endereço antigo', 'O navegador guarda os dados por endereço. O que você fez no antigo continua lá e vem para cá em um arquivo.\n- Onde fazer a cópia: abra o app antigo pelo ícone de sempre. No início dele, toque em "Fazer a mudança" e siga os passos.\n- Se o antigo não abrir mais: ligue o modo avião e abra pelo ícone de sempre.\n- Ao juntar: nada do que já está aqui é apagado.'],
};

// ---------- no endereço antigo ----------
export async function telaMudar(C) {
  if (!En.mudou()) return void (location.hash = '#/');
  const vale = nesta(), T = await Cp.lerTudo(), ids = await Cp.idsDaCopia(), novos = await Cp.idsNovos(); if (!vale()) return undefined;
  const { nomeNovo, NOVO } = En, u = Cp.ultima(), feita = !!u && !u.parcial, emDia = feita && !Cp.mexidos(T, u) && novos?.length === 0 && (cfg.bruto()?.atualizadoEm || '') <= u.em, tudo = contagem(T), nada = !tudo && !ids.length && !cfg.bruto(), ios = ehIOS();
  const abrir = `<ol class="passos">${passosInstalar(nomeNovo).map(p => `<li>${p}</li>`).join('')}</ol>${!ios && instalado() && /Android/.test(navigator.userAgent) ? '<p class="mini">Se ele abrir dentro deste app, toque nos três pontinhos e em <b>Abrir no Chrome</b>.</p>' : ''}<div class="linha2 bts"><a class="btn ${emDia || nada ? 'prim' : 'sec'}" href="${NOVO}" target="_blank" rel="noopener">Abrir o novo</a><button type="button" class="btn sec" data-mend>Copiar o endereço</button></div>`, fim = t => `<button type="button" class="btn sec" data-mfim>${t}</button>`;
  C.app.innerHTML = `${C.topo('Mudança de endereço', '#/')}<main class="pad gest gg">
    <section class="cx"><h2>O app agora fica em ${nomeNovo}</h2><p>${nada ? 'Neste aparelho não há trabalhos nem dados para levar. São só dois passos.' : 'O que você fez neste aparelho não aparece sozinho lá, porque o navegador guarda os dados por endereço. Leve pela cópia de segurança, nestes quatro passos.'}</p><p class="mini">Aqui o app continua abrindo, mas não recebe mais versões novas.</p></section>
    ${nada ? `${passo(1, 'Abra e instale o app novo', abrir, false, true)}${passo(2, 'Encerre este', `<p>Com o novo aberto, encerre este, para ninguém usar o antigo por engano.</p>${fim('Já uso o novo')}`, false, true)}` : `${passo(1, 'Guarde a cópia', `<p>Vai tudo: trabalhos, fotos, clientes, gestão e os dados da empresa. Só não vão os excluídos, as preferências das telas e o que você ligou neste aparelho, como a pasta da cópia automática e a sua agenda do Google.</p>${feita ? `<p class="mini">${emDia ? `Feita em ${dataH(u.em)}. ${ios ? 'O arquivo está onde você salvou, em Arquivos.' : 'O arquivo está na pasta Downloads.'}` : `A última é de ${dataH(u.em)}. Faça outra, para levar tudo o que há aqui.`}</p>` : ''}<button type="button" class="btn ${emDia ? 'sec' : 'prim'}" data-mcp>${emDia ? 'Fazer de novo' : 'Fazer a cópia completa'}</button>`, emDia, true)}
    ${passo(2, 'Abra e instale o app novo', abrir, false, true)}
    ${passo(3, 'Traga a cópia', `<ol class="passos"><li>Abra o app novo pelo ícone dele.</li><li>No início, toque em <b>Trazer a cópia</b> e escolha o arquivo do passo 1. O nome começa com "FMM Engenharia - cópia completa".</li><li>Confira o resumo e toque em <b>Juntar</b>.</li></ol><p class="mini">Se a cópia saiu em partes, escolha todas de uma vez. Se o botão não aparecer, abra o menu e toque em <b>Cópia de segurança</b>.</p>`, false, true)}
    ${passo(4, 'Confira e encerre este', `<p>No app novo, abra o menu e toque em <b>Cópia de segurança</b>. Tem de aparecer o mesmo que há aqui:</p><div class="cartao"><b>${tudo || 'Só os dados da empresa'}</b><span>${plural(ids.length, 'foto ou arquivo', 'fotos e arquivos')}</span></div><p>Se estiver tudo lá, encerre este, para ninguém usar o antigo por engano. Nada é apagado.</p>${fim('Já está tudo no novo')}`, false, true)}`}
  </main>`;
  const $ = s => C.app.querySelector(s); $('[data-mend]').onclick = () => copiar(C, NOVO, 'Endereço copiado.');
  $('[data-mfim]').onclick = () => (nada ? En.encerrar() : C.confirmar(emDia ? 'Encerrar o app neste endereço? Os dados continuam guardados aqui, e daqui em diante vale o app novo.' : 'O que está aqui não tem uma cópia completa em dia. Encerrar mesmo assim? Os dados continuam guardados neste endereço.', 'Encerrar', En.encerrar));
  if (!nada) $('[data-mcp]').onclick = () => copiaRapida(C, refazer(() => telaMudar(C)));
  return undefined;
}

// o antigo depois de encerrado: não abre o app nem liga nada dele, só mostra o caminho do novo
export function telaEncerrado(C) {
  document.body.classList.add('na-porta');
  C.app.innerHTML = `<main class="ent"><div class="ent-c"><img class="ent-l" src="assets/fmm-logo-completo-terracota.svg" alt="FMM Engenharia"><h1>O app mudou de endereço</h1><p>Este aparelho já usa o app novo. Abra pelo ícone dele ou em <b>${En.nomeNovo}</b>.</p><a class="btn prim grande" href="${En.NOVO}">Abrir o app novo</a>
    <section class="ent-m"><p><b>O ícone antigo já pode sair deste aparelho.</b> ${ehIOS() ? 'Segure nele e escolha a opção de remover.' : /Android/.test(navigator.userAgent) ? 'Segure nele e toque em <b>Desinstalar</b>.' : 'Abra por ele, toque nos três pontinhos da janela e em <b>Desinstalar</b>. Se for um favorito, troque pelo endereço novo.'}</p><p>Guarde o arquivo da cópia por algumas semanas.</p></section><button type="button" class="btn link" data-mabre>Abrir o antigo mesmo assim</button></div></main>`;
  C.app.querySelector('[data-mabre]').onclick = En.abrirMesmo;
}

// ---------- no endereço novo ----------
// n: quantos registros já há aqui. No iPhone, só depois de instalar: o app instalado guarda os dados à parte do navegador. Empresa cliente começou já no endereço novo. data-antes: o tutorial da tela espera a resposta
export const avisoTrazer = (C, n) => (!En.noNovo() || n || En.dispensou() || riscoIOS() || (acesso() && !acesso().empresa?.casa) ? '' : `<div class="aviso neutro acao" id="mtraz" data-antes><span><b>Já usava o app neste aparelho?</b> Ele mudou de endereço. Abra aqui a cópia feita no app antigo, e os seus trabalhos aparecem. ${C.btnI('mtrazer')}</span><label class="btn prim">Trazer a cópia<input type="file" accept=".zip,.json,application/zip,application/json" multiple hidden></label><button type="button" class="btn link">Não usava</button></div>`);
export function ligarTrazer(C, re) {
  const cx = C.app.querySelector('#mtraz'); if (!cx) return; const some = () => En.anotar({ nao: 1 });
  ligarAbrir(C, cx.querySelector('input'), () => { some(); return re(); }); cx.querySelector('button.link').onclick = () => { some(); cx.remove(); };
}
