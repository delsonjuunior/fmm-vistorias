// Autovistoria nas telas. Em Dados: para que serve o laudo, a lei e a notificação. Na conclusão: a segurança, a estabilidade e a ciência do responsável legal.
// As regras e os textos do laudo estão em autovistoria.js.
import * as db from './db.js';
import * as cfg from './config.js';
import { leiLocal, textoMeses } from './roteiro-inspecao.js';
import { leiDe, nomeLei, comLei, entregarAte, textoGar, chaveCad } from './autovistoria.js';
import { uma, texto } from './tecnico.js';
import { noTrabalho } from './guarda.js';
import { assinar } from './desenho.js';
import { mudaEmpresa } from './acesso.js';

const cheio = s => String(s ?? '').trim() !== '', chave = v => chaveCad(v, cfg.ler().rtId);

export const INFO_AUTO = {
  finInsp: ['Para que serve este laudo', 'Os itens, as fichas e o plano de ação são os mesmos. Muda o que está em volta:\n- Gestão do prédio: a inspeção predial feita por decisão do condomínio.\n- Autovistoria: a que a lei do município exige ou que a Prefeitura pediu por notificação. O título muda, o laudo cita a lei e o prazo e termina com a ciência do responsável legal.\nDá para mudar a escolha a qualquer momento, sem perder nada.'],
  autoLei: ['Lei e notificação', 'A lei vem da cidade do imóvel. Santos, São Vicente, Guarujá e Praia Grande já estão no app. Em outra cidade, escreva o número e o ano.\n- Notificação: é o aviso da Prefeitura que pede o laudo. Copie o número e a data em que ele chegou.\n- Prazo: o app conta a partir do dia seguinte. Confira no documento se os dias são corridos ou úteis.\n- Cadastro: algumas cidades só aceitam laudo de profissional cadastrado. Escreva o número de quem assina como responsável técnico. O app o guarda para o próximo laudo.'],
  autoGar: ['Segurança e estabilidade', 'A lei de Santos pede que o laudo diga por quanto tempo a segurança e a estabilidade estão garantidas e, se for o caso, o que fazer para restituí-las.\n- Garantidas por um prazo: a frase sai com a condição de os serviços serem feitos no prazo e de a manutenção continuar em dia.\n- Só depois dos reparos: a frase diz o que precisa ser concluído antes.\nÉ uma declaração de quem assina o laudo, com peso legal. Por isso, o app não sugere o prazo.'],
  autoCie: ['Ciência do responsável legal', 'Mostra que o síndico ou o proprietário recebeu o laudo e sabe o que precisa fazer e até quando.\n- Na tela: colha a assinatura com o laudo pronto, antes de gerar o PDF final.\n- No papel: sem assinatura na tela, o PDF sai com a linha em branco.\nAssinar não quer dizer que a pessoa concorda com o laudo.'],
};

// ---------- Dados ----------
export function blocoFinalidade(C) {
  const s = C.v().inspecao.auto.s;
  return `<div class="fld" id="finalidade"><span class="rot">Para que serve este laudo? ${C.btnI('finInsp')}</span><div class="chips">${[['', 'Gestão do prédio'], ['sim', 'Autovistoria, para a Prefeitura']].map(([k, t]) => `<button type="button" class="chip ${s === k ? 'on' : ''}" data-fin="${k}" aria-pressed="${s === k}">${t}</button>`).join('')}</div></div>`;
}
const ateTxt = v => { const d = entregarAte(v); return d ? `Entregar até <b>${d.split('-').reverse().join('/')}</b>.` : 'Com a data e o prazo, o app calcula o último dia para entregar.'; };
export function resumoLei(C, falta) {
  const v = C.v(), a = v.inspecao.auto, l = leiDe(v), d = entregarAte(v);
  return [l ? C.esc(l.nome) : falta('falta a lei'), a.not === 'nao' ? 'sem notificação' : !a.not ? falta('houve notificação?') : d ? `entregar até ${d.split('-').reverse().join('/')}` : falta('completar a notificação')].join(' · ');
}
const avisoLei = C => { const { cidade } = C.v().imovel, l = leiLocal(cidade); return l ? `Pela cidade do imóvel, vale a <b>${C.esc(nomeLei(l))}</b>. ${C.esc(l.obs)}` : cheio(cidade) ? `O app não conhece a lei de ${C.esc(cidade.trim())}. Procure no site da Prefeitura ou da Câmara e escreva abaixo.` : 'Preencha a cidade do imóvel, acima, para o app procurar a lei.'; };
export function blocoLei(C) {
  const v = C.v(), a = v.inspecao.auto, { esc, campo } = C, l = leiLocal(v.imovel.cidade), guardado = cfg.ler().cadPref?.[chave(v)];
  return `<p class="mini">${avisoLei(C)}</p>
      ${campo(l ? 'Outra lei (só se a de cima não valer)' : 'Lei do município (número e ano)', 'inspecao.auto.lei', 'text', 'placeholder="ex.: Lei 1.234/2020"')}
      <div class="fld" id="auto-not"><span class="rot">Houve notificação da Prefeitura? ${C.btnI('autoLei')}</span><div class="chips">${[['sim', 'Sim'], ['nao', 'Não']].map(([k, t]) => `<button type="button" class="chip ${a.not === k ? 'on' : ''}" data-op="inspecao.auto.not" data-v="${k}" aria-pressed="${a.not === k}">${t}</button>`).join('')}</div></div>
      ${a.not === 'sim' ? `${campo('Número da notificação', 'inspecao.auto.num')}
      <div class="linha2">${campo('Chegou em', 'inspecao.auto.rec', 'date')}${campo('Prazo, em dias', 'inspecao.auto.dias', 'text', 'inputmode="numeric" maxlength="3"')}</div>
      <div class="fld"><span>Como contar</span><div class="chips">${[['', 'Dias corridos'], ['u', 'Dias úteis']].map(([k, t]) => `<button type="button" class="chip ${a.conta === k ? 'on' : ''}" data-conta="${k}" aria-pressed="${a.conta === k}">${t}</button>`).join('')}</div></div>
      <p class="mini" id="auto-ate" role="status">${ateTxt(v)}</p>` : ''}
      ${campo('Nº do cadastro do responsável técnico na Prefeitura', 'inspecao.auto.cad')}
      ${cheio(guardado) && guardado !== a.cad ? `<button class="btn link" type="button" id="autocad">Usar ${esc(guardado)}, do último laudo nesta cidade</button>` : ''}`;
}
export function ligarDados(C, refaz, { aoLigar = () => {} } = {}) {
  const v = C.v(), a = v.inspecao.auto, { app, $ } = C;
  app.querySelectorAll('[data-fin]').forEach(b => { b.onclick = () => { if (a.s === b.dataset.fin) return; a.s = b.dataset.fin; if (a.s) aoLigar(); C.salvar(); refaz(); }; });
  app.querySelectorAll('[data-conta]').forEach(b => { b.onclick = () => { a.conta = b.dataset.conta; C.salvar(); refaz(); }; });
  ['rec', 'dias'].forEach(k => app.querySelector(`[data-c="inspecao.auto.${k}"]`)?.addEventListener('input', () => { $('#auto-ate').innerHTML = ateTxt(v); }));
  const era = avisoLei(C), cid = a.s && app.querySelector('[data-c="imovel.cidade"]'); if (cid) cid.addEventListener('change', () => { if (avisoLei(C) !== era) refaz(); });   // outra cidade, outra lei
  const cad = app.querySelector('[data-c="inspecao.auto.cad"]'), guarda = () => { const E = cfg.ler(), k = chave(v), n = a.cad.trim(); if (k && n && E.cadPref?.[k] !== n && mudaEmpresa('cadPref')) { E.cadPref = { ...E.cadPref, [k]: n }; cfg.salvar(E); } };
  if (cad) cad.addEventListener('change', guarda);
  if ($('#autocad')) $('#autocad').onclick = () => { a.cad = cfg.ler().cadPref[chave(v)]; C.salvar(); refaz(); };
}

// ---------- Conclusão ----------
export function blocoGarantia(C) {
  const v = C.v(), a = v.inspecao.auto, l = leiDe(v), t = textoGar(v);
  return `<h2 data-alvo="auto-gar">Segurança e estabilidade ${C.btnI('autoGar')}</h2>
    <p class="mini">${l?.gar && !l.dig ? `O laudo precisa dizer por quanto tempo elas estão garantidas: é exigência ${C.esc(comLei('da', l))}.` : 'Responda se a lei do município ou a notificação pedir.'} A decisão é de quem assina.</p>
    ${uma('', 'inspecao.auto.gar', [['sim', 'Garantidas por um prazo'], ['nao', 'Só depois dos reparos']])}
    ${a.gar === 'sim' ? uma('Por quanto tempo, a contar da vistoria', 'inspecao.auto.garM', [6, 12, 24, 36, 60].map(m => [String(m), textoMeses(m)])) : ''}
    ${a.gar ? texto('Ressalva (opcional)', 'inspecao.auto.garTxt', 'ex.: a marquise da entrada só pode ser liberada depois do reforço') : ''}
    <div class="aviso" id="auto-frase" ${t ? '' : 'hidden'}><b>No laudo:</b> <span>${C.esc(t)}</span></div>`;
}
export function blocoCiencia(C) {
  const a = C.v().inspecao.auto.ass;
  return `<h2 data-alvo="auto-cie">Ciência do responsável legal ${C.btnI('autoCie')}</h2>
    <div class="ass-prev" id="cie">${a ? '<img id="ciei" alt="Assinatura do responsável legal">' : '<span class="mini">Sem assinatura, o PDF sai com a linha em branco, para assinar no papel.</span>'}</div>
    <button class="btn sec" type="button" id="cieb">${a ? 'Colher a assinatura de novo' : 'Colher a assinatura na tela'}</button>${a ? '<button class="btn link" type="button" id="ciex">Tirar a assinatura</button>' : ''}`;
}
export function ligarConclusao(C, refaz) {
  const v = C.v(), { $ } = C, a = v.inspecao.auto, troca = async nova => { const velha = v.inspecao.auto.ass; await noTrabalho(v.id, w => { w.inspecao.auto.ass = nova; }); if (velha) C.soltarFoto(velha.id); };
  C.app.querySelector('[data-c="inspecao.auto.garTxt"]')?.addEventListener('input', () => { $('#auto-frase span').textContent = textoGar(v); });
  if (a.ass) C.urlFoto(a.ass.id).then(u => { const i = $('#ciei'); if (i) i.src = u; });
  $('#cieb').onclick = async () => {
    const r = await assinar({ nome: C.esc(v.inspecao.resp.nome || ''), semPadrao: true, titulo: 'Ciência do responsável legal' }); if (!r?.blob) return;
    const id = db.uid(); await db.salvarFoto(id, r.blob); await troca({ id, em: new Date().toISOString(), meta: r.meta || null }); refaz();
  };
  if ($('#ciex')) $('#ciex').onclick = () => C.confirmar('Tirar a assinatura do responsável legal deste laudo?', 'Tirar', async () => { await troca(null); refaz(); });
}
