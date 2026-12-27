// Os campos do endereço: CEP, rua, número, complemento, bairro e cidade. A leitura e a montagem do texto estão em logradouro.js.
import { esc, campo } from './campos.js';
import { lerEnd, juntarEnd } from './logradouro.js';

const parte = (p, k, rot, ex = '') => `<label class="fld"><span>${rot}</span><input data-en="${k}" value="${esc(p[k])}" autocomplete="off" ${ex}></label>`;
// un: o cadastro tem campo próprio para a unidade (apartamento, sala). Nesse caso ela fica ao lado do número, e o complemento só aparece se já houver um escrito
export function blocoEndereco(o, { un = false, sai = '' } = {}) {
  const p = lerEnd(o.endereco);
  return `<div class="com-bt"><label class="fld"><span>CEP</span><input data-f="cep" data-mask="cep" value="${esc(o.cep || '')}" inputmode="numeric" placeholder="00000-000"></label><button type="button" class="btn sec" data-cep>Buscar endereço</button></div>
    ${parte(p, 'rua', `Rua, avenida ou praça ${sai}`)}
    <div class="linha2 end-n">${parte(p, 'num', `Número ${sai}`, 'placeholder="ex.: 120 ou s/n"')}${un ? campo(o, 'unidade', `Unidade ou complemento ${sai}`, 'placeholder="ex.: Apto 52, Bloco B"') : parte(p, 'compl', `Complemento ${sai}`, 'placeholder="ex.: Bloco B, fundos"')}</div>
    ${un && p.compl ? parte(p, 'compl', `Outro complemento ${sai}`) : ''}
    <div class="linha2">${parte(p, 'bairro', `Bairro ${sai}`)}${campo(o, 'cidade', `Cidade/UF ${sai}`)}</div>`;
}
// os outros campos (CEP, unidade, cidade) são ligados por ligarCampos
export function ligarEndereco(cx, o, grava = () => {}) {
  const l = [...(cx?.querySelectorAll('[data-en]') || [])]; if (!l.length) return; const p = lerEnd(o.endereco);
  l.forEach(el => { el.oninput = () => { p[el.dataset.en] = el.value; o.endereco = juntarEnd(p); grava(); }; });
}
// depois da busca pelo CEP, o que falta é o número: o cursor já vai para ele
export const irAoNumero = cx => { const n = cx?.querySelector('[data-en="num"]'); if (n && !n.value) n.focus(); };
