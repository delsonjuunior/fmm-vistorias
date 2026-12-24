// Documentos do prédio ou da unidade: a linha recolhida e o pedido por mensagem, usados no cadastro do cliente e na inspeção predial.
import { cheio, linkZap } from './clientes.js';
import { esc } from './campos.js';

// documento que já tem situação ocupa uma linha só, e o toque abre para mudar. cor: r verde, p amarelo, x e v terracota, a cinza
export const linhaDoc = (k, t, sub, cor, extra = '') => `<button type="button" class="doc-l ${cor}" data-do="${k}" data-doc="${k}" ${extra}><i></i><span><b>${esc(t)}</b><small>${sub}</small></span></button>`;

// redesenha a tela sem tirar do lugar o documento tocado, mesmo que outro, mais acima, tenha recolhido
export function noLugar(k, refazer) {
  const acha = () => document.querySelector(`[data-doc="${CSS.escape(k)}"]`), antes = acha()?.getBoundingClientRect().top; refazer();
  const e = acha(); if (e && antes !== undefined) scrollBy(0, e.getBoundingClientRect().top - antes);
}
// lista: [{ t, nota, on: já vem marcado }]; texto(l): mensagem com o que está marcado; semContato: o que dizer quando falta telefone e e-mail; depois(l): a mensagem foi copiada ou aberta
export function pedirDocs(C, { lista, texto, tel, email, assunto, semContato, depois }) {
  if (!lista.length) return C.toast('Não há documento em falta.');
  const m = C.modal(`<h2>Pedir documentos</h2><p class="mini">Marque o que deve ser pedido. A mensagem abre no seu aplicativo, pronta para você conferir e enviar.</p>
    <button type="button" class="btn link" data-tds></button>
    <div class="esc-docs">${lista.map((x, i) => `<label class="chk"><input type="checkbox" data-pd="${i}" ${x.on ? 'checked' : ''}> <span>${esc(x.t)}${x.nota ? ` ${x.nota}` : ''}</span></label>`).join('')}</div>
    <label class="fld"><span>Mensagem</span><textarea id="pmsg" rows="6"></textarea></label>
    <div class="linha3 bts"><button class="btn sec" data-env="copia">Copiar</button><button class="btn sec" data-env="zap" ${linkZap(tel) ? '' : 'disabled'}>WhatsApp</button><button class="btn sec" data-env="mail" ${cheio(email) ? '' : 'disabled'}>E-mail</button></div>
    ${linkZap(tel) || cheio(email) ? '' : `<p class="mini">${semContato}</p>`}`, [{ t: 'Fechar', f: () => {} }]);
  const cs = [...m.querySelectorAll('[data-pd]')], txt = m.querySelector('#pmsg'), tds = m.querySelector('[data-tds]'), esc2 = () => cs.filter(i => i.checked).map(i => lista[+i.dataset.pd]);
  const faz = () => { const l = esc2(); txt.value = l.length ? texto(l) : ''; tds.textContent = l.length < lista.length ? `Marcar todos (${lista.length})` : 'Desmarcar todos'; };
  faz(); cs.forEach(i => { i.onchange = faz; }); tds.onclick = () => { const v = esc2().length < lista.length; cs.forEach(i => { i.checked = v; }); faz(); };
  m.querySelectorAll('[data-env]').forEach(b => { b.onclick = async () => {
    const l = esc2(); if (!l.length) return C.toast('Marque pelo menos um documento.'); const t = txt.value;
    if (b.dataset.env === 'copia') { try { await navigator.clipboard.writeText(t); } catch { txt.select(); document.execCommand('copy'); } C.toast('Mensagem copiada.'); }
    else window.open(b.dataset.env === 'zap' ? linkZap(tel, t) : `mailto:${encodeURIComponent(email.trim())}?subject=${encodeURIComponent(assunto)}&body=${encodeURIComponent(t)}`, b.dataset.env === 'zap' ? '_blank' : '_self');
    m.remove(); depois(l);
  }; });
}
