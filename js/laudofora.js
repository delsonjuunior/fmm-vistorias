// Conta online: laudos feitos em outro aparelho da equipe. Aqui só existe a ficha (nome, número e onde está);
// os textos e as fotos continuam no aparelho em que o laudo foi feito.
import * as G from './gestao.js';
import { laudosFora } from './sinc.js';
import { esc } from './campos.js';
import { rotuloNum } from './laudo.js';
import { linkTudo } from './menu.js';

// com os nomes que as listas, os avisos e as pendências do serviço já leem
export const foraDaqui = () => laudosFora().map(x => ({ id: x.id, numero: x.numero, tipoLaudo: x.tipo, doc: x.doc || 'Laudo', pal: x.pal || 'laudo', nome: x.nome, clienteId: x.clienteId, servicoId: x.servicoId, edId: x.edId, emitidoEm: x.saiu, mudou: !!x.mudou, em: x.em, onde: x.onde, origem: x.origem || '', fora: true }));
const estado = x => (x.emitidoEm ? `PDF gerado em ${G.dataBR(x.emitidoEm)}${x.mudou ? ', mudou depois' : ''}` : `sem PDF, mexido em ${G.dataBR(x.em)}`);
export const cartaoFora = x => `<a class="cartao lf" href="#/v/${esc(x.id)}"><span class="mini t">${esc(x.doc)}</span><b>${esc(x.nome || 'Sem nome')}</b><span class="mini">${esc(x.pal)} ${esc(rotuloNum(x))} · ${estado(x)}</span><span class="mini">Está em outro aparelho: <b class="t">${esc(x.onde || 'sem nome')}</b></span></a>`;
// a lista recolhida, para a tela inicial e a ficha do cliente
export const blocoFora = l => (l.length ? `<details class="mais"><summary>Nos outros aparelhos da equipe <small class="n">${l.length}</small></summary><div class="lista grade">${l.slice(0, 60).map(cartaoFora).join('')}</div>${l.length > 60 ? `<p class="mini">Aparecem os 60 mexidos por último. Os outros estão na busca.</p>${linkTudo}` : ''}</details>` : '');

// o endereço de um laudo que não está aqui
export function telaFora(C, x) {
  const s = x.servicoId && `#/s/${x.servicoId}`, c = x.clienteId && `#/c/${x.clienteId}`;
  C.app.innerHTML = `${C.topo(x.nome || 'Laudo', C.volta(`#/v/${x.id}`, '#/'))}<main class="pad form">
    <section class="cx"><h2>Este ${esc(x.pal)} está em outro aparelho</h2><dl class="dia-f">${[['Documento', x.doc], ['Número', rotuloNum(x)], ['Onde está', x.onde || 'aparelho sem nome'], ['Situação', estado(x)]].map(([r, v]) => `<div><dt>${r}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
      <p>A conta da empresa guarda só estes dados. Os textos e as fotos ficam no aparelho em que o ${esc(x.pal)} foi feito.</p>${s || c ? `<div class="linha2 bts">${s ? `<a class="btn sec" href="${s}">Abrir o serviço</a>` : ''}${c ? `<a class="btn sec" href="${c}">Abrir o cliente</a>` : ''}</div>` : ''}</section>
    <section class="cx"><h2>Para abrir aqui</h2><ol class="passos"><li>No outro aparelho, abra o ${esc(x.pal)} e toque em "Salvar uma cópia", no fim da página.</li><li>Mande o arquivo para este aparelho, por exemplo pelo Google Drive.</li><li>Aqui, abra a cópia de segurança e escolha esse arquivo em "Abrir uma cópia".</li></ol><a class="btn prim" href="#/copia">Abrir a cópia de segurança</a>
      <p class="mini">Combine quem continua o trabalho: o que mudar em um aparelho não passa para o outro.</p></section></main>`;
}
