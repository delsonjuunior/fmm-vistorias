// Preços: calculadora, tabela de valores da empresa e textos-padrão da proposta. A tabela fica só neste aparelho e na cópia de segurança.
import * as db from './db.js';
import * as cfg from './config.js';
import * as G from './gestao.js';
import * as R from './clientes.js';
import * as T from './propostas.js';
import { plural } from './analise.js';
import { esc, campo, chips, dinheiro, numero, porcento, escolha, ligarCampos } from './campos.js';
import { temTaxas } from './cartao.js';
import { blocoTaxas, ligarTaxas } from './telataxas.js';
import { telaRecursos } from './telarecursos.js';
import { nesta } from './guarda.js';
import { ondeFica, daGestao, soLer } from './acesso.js';

const { cheio } = R, CH = 'fmm-calc';
let C = null, E = null, P = null, s = null;
const guardar = () => { E.precos = P; cfg.salvar(E); };
const semTabela = () => !Object.values(P.serv).some(t => t.piso > 0 || t.m2 > 0);
export async function telaPrecos(ctx, a = '', b = '') {
  const vale = nesta(); C = ctx; await db.gravarAdiados(); const x = a === 's' && b ? await db.ler('servicos', b) : null; if (!vale()) return;
  E = cfg.ler(); P = JSON.parse(JSON.stringify(G.precos(E))); s = x; if (a === 's' && !s) { location.hash = '#/gestao/precos'; return; }
  if (a === 'tabela') return telaTabela(); if (a === 'textos') return telaTextos(b); if (a === 'recursos') return telaRecursos(C, pagina); return telaCalc();
}
function pagina(aba, corpo, voltar) {
  const A = [['', 'Calcular'], ['tabela', 'Tabela de preços'], ['textos', 'Textos da proposta'], ['recursos', 'Recursos']];
  C.app.innerHTML = `${C.topo(s ? 'Preço do serviço' : 'Preços', voltar)}${s ? '' : `<nav class="abas" aria-label="Partes de Preços">${A.map(([k, t]) => `<a href="#/gestao/precos${k ? `/${k}` : ''}" class="${k === aba ? 'on' : ''}" ${k === aba ? 'aria-current="page"' : ''}>${t}</a>`).join('')}</nav>`}<main class="pad form gest">${corpo}</main>`;
  const n = C.app.querySelector('.abas'), on = n?.querySelector('.on'); if (on) n.scrollLeft = on.offsetLeft - (n.clientWidth - on.clientWidth) / 2;
}
const importar = () => `<label class="btn ${semTabela() ? 'prim' : 'sec'}">Trazer da planilha de precificação<input type="file" accept=".xlsx" data-imp hidden></label>`;
function ligarImportar(depois) {
  const i = C.app.querySelector('[data-imp]'); if (!i) return;
  i.onchange = async () => { const f = i.files[0]; i.value = ''; if (!f) return; let r = null; try { const { lerPlanilha } = await import('./xlsx.js'); r = G.precosDaPlanilha(await lerPlanilha(f)); } catch (e) { return C.modal(`<h2>Não foi possível ler a planilha</h2><p>${esc(e.message)}</p>`, [{ t: 'Fechar', prim: true, f: () => {} }]); }
    if (!r) return C.modal('<h2>Não achei a tabela de preços</h2><p>A planilha precisa ter uma aba chamada "Parâmetros", com as colunas "Serviço", "Piso" e "R$/m²".</p>', [{ t: 'Entendi', prim: true, f: () => {} }]);
    const fora = G.SERVICOS.filter(x => !x.base && x.id !== 'outro' && !r.P.serv[x.id]), nomes = l => esc(l.map(x => x.t).join(', ').toLowerCase()), fica = fora.filter(x => G.temPreco(P, x.id)), semS = fora.filter(x => !fica.includes(x));
    C.modal(`<h2>Trazer estes preços?</h2><ul class="lista-s"><li>${plural(r.n, 'serviço com preço', 'serviços com preço')}</li>${r.tem.has('fatores') ? `<li>${plural(r.P.fatores.length, 'fator de complexidade', 'fatores de complexidade')}</li>` : ''}${r.tem.has('desc') ? `<li>${plural(r.P.desc.length, 'faixa de desconto por quantidade', 'faixas de desconto por quantidade')}</li>` : ''}</ul>${semS.length ? `<p class="mini">Sem preço na planilha: ${nomes(semS)}.</p>` : ''}${semTabela() ? '' : `<p>Eles entram no lugar dos que estão no app. O que a planilha não tem continua como está${fica.length ? `: ${nomes(fica)}` : ''}.</p>`}`, [{ t: 'Cancelar', f: () => {} }, { t: 'Trazer', prim: true, f: () => { P = { ...P, ...Object.fromEntries([...r.tem].map(k => [k, r.P[k]])), serv: { ...P.serv, ...r.P.serv }, em: r.P.em }; guardar(); C.toast('Preços atualizados.'); depois(); } }]); };   // o que a planilha não tem, como as taxas do cartão, fica como está
}

// ---------- calcular ----------
const vazio = () => ({ tipo: 'insp', area: 0, un: 1, horas: 0, km: 0, dias: 1, pessoas: 1, outros: 0, fat: [] });
function telaCalc() {
  let x; if (s) { const c = s.calc || {}; x = { ...vazio(), ...c, tipo: s.tipo, semCartao: !T.pagDe(s, P).cartao }; } else { try { x = { ...vazio(), ...JSON.parse(sessionStorage.getItem(CH) || '{}') }; } catch { x = vazio(); } if (!sessionStorage.getItem(CH) && !G.precoDe(P, x.tipo)) x.tipo = G.SERVICOS.find(y => y.id !== 'outro' && G.precoDe(P, y.id))?.id || x.tipo; }   // começa em um serviço que já tem preço
  if (semTabela() && !daGestao()) return void pagina('', `<section class="cx"><h2>Ainda sem preços</h2><p>A calculadora usa a tabela da empresa, que ainda está vazia. Quem é da gestão preenche em Gestão › Preços.</p>${s ? `<a class="btn sec" href="#/s/${s.id}/proposta">Voltar e digitar o valor</a>` : ''}</section>`, s ? `#/s/${s.id}/proposta` : undefined);
  if (semTabela()) { pagina('', `<section class="cx"><h2>Primeiro, os seus preços</h2><p>A calculadora usa a tabela da empresa: valor mínimo de cada serviço, valor por m² e custos. Se você já tem a planilha de precificação, o app lê os valores dela.</p>${importar()}<a class="btn sec" href="#/gestao/precos/tabela">Preencher à mão</a><p class="mini">Os preços ficam ${ondeFica()}.</p></section>${s ? `<a class="btn link" href="#/s/${s.id}/proposta">Voltar e digitar o valor</a>` : ''}`, s ? `#/s/${s.id}/proposta` : undefined); return ligarImportar(telaCalc); }
  const monta = async () => {
    const t = G.tipoServ(x.tipo), pr = G.precoDe(P, x.tipo), base = t.base && !P.serv[t.id] ? G.tipoServ(t.base).t : '', gr = [...new Set(P.fatores.map(f => f.g || 'Outros'))], cs = s ? await db.ler('clientes', s.clienteId) : null, ed = cs?.edifs?.find(e => e.id === s.edId); if (s && !x.area) x.area = G.num(s.prop?.area) || G.num(ed?.area) || 0; if (s && !s.calc && s.prop?.un > 1 && x.un === 1) x.un = s.prop.un;
    pagina('', `${s ? `<p class="mini">${esc([cs && R.nomeCli(cs), G.tipoServ(s.tipo).t].filter(Boolean).join(' · '))}</p>` : ''}<div class="calc"><div class="form" id="cent">
      ${s ? '' : escolha(x, 'tipo', 'Serviço', G.SERVICOS.filter(y => y.id !== 'outro').map(y => [y.id, y.t]))}
      ${pr ? (base ? `<p class="mini">Usa os preços de "${esc(base)}".</p>` : '') : `<div class="aviso">Este serviço não tem preço na tabela. <a class="t" href="#/gestao/precos/tabela">Preencher agora</a></div>`}
      <div class="linha2">${numero(x, 'area', t.id === 'assess' ? 'Área comum' : 'Área', 'm²')}${numero(x, 'un', t.id === 'caut' ? 'Imóveis' : 'Unidades iguais', '', 'inputmode="numeric"')}</div>
      ${gr.length ? `<div class="partes">${gr.map(g => { const l = P.fatores.filter(f => (f.g || 'Outros') === g), n = l.filter(f => x.fat.includes(f.id)); return `<details class="mais" ${n.length ? 'open' : ''}><summary>${esc(g)} <small>${n.length ? `<b class="t">+${G.n1(n.reduce((a, f) => a + f.p, 0) * 100)}%</b> · ${esc(n.map(f => f.t.toLowerCase()).join(', '))}` : plural(l.length, 'fator', 'fatores')}</small></summary><div class="fats">${l.map(f => `<label class="chk"><input type="checkbox" data-ft="${f.id}" ${x.fat.includes(f.id) ? 'checked' : ''}><span>${esc(f.t)}${f.x ? `<small>${esc(f.x)}</small>` : ''}</span><b>+${G.n1(f.p * 100)}%</b></label>`).join('')}</div></details>`; }).join('')}</div>` : ''}
      <details class="mais" ${x.horas || x.km || x.outros ? 'open' : ''}><summary>Horas a mais e custos <small>${esc([x.horas && `${G.n1(x.horas)} h`, x.km && `${G.n1(x.km)} km`, x.outros && G.brl(x.outros)].filter(Boolean).join(' · ') || 'reuniões, deslocamento, ensaios')}</small></summary><div class="form"><div class="linha2">${numero(x, 'horas', 'Horas a mais por unidade', 'h')}${numero(x, 'km', 'Deslocamento, ida e volta', 'km')}</div><div class="linha2">${numero(x, 'dias', 'Dias de campo', '', 'inputmode="numeric"')}${numero(x, 'pessoas', 'Pessoas em campo', '', 'inputmode="numeric"')}</div>${dinheiro(x, 'outros', 'Outros custos: ensaios, aluguel, taxas')}</div></details></div>
      <div id="cres"></div></div>`, s ? `#/s/${s.id}/proposta` : undefined);
    ligarCampos(C.$('#cent'), x, () => conta(), k => { if (k === 'tipo') monta(); });
    C.app.querySelectorAll('[data-ft]').forEach(i => { i.onchange = () => { x.fat = P.fatores.map(f => f.id).filter(id => id === i.dataset.ft ? i.checked : x.fat.includes(id)); const d = i.closest('details'), n = P.fatores.filter(f => x.fat.includes(f.id) && d.querySelector(`[data-ft="${f.id}"]`)); d.querySelector('summary small').innerHTML = n.length ? `<b class="t">+${G.n1(n.reduce((a, f) => a + f.p, 0) * 100)}%</b> · ${esc(n.map(f => f.t.toLowerCase()).join(', '))}` : plural(d.querySelectorAll('[data-ft]').length, 'fator', 'fatores'); conta(); }; });
    conta();
  };
  const conta = () => {
    if (!s) sessionStorage.setItem(CH, JSON.stringify(x)); const r = G.calcular(P, x), pr = G.precoDe(P, x.tipo), t = G.tipoServ(x.tipo), l = (a, b, k = '') => `<div class="${k}"><dt>${a}</dt><dd>${b}</dd></div>`, varias = x.un > 1;
    C.$('#cres').innerHTML = !pr ? '' : `<section class="cx preco"><span class="mini">${t.mensal ? 'Preço por mês' : 'Preço sugerido'}</span><b class="preco-v">${G.brl(r.preco)}</b>${varias ? `<span class="mini">${G.brl(r.un)} por unidade</span>` : ''}
      <dl class="conta">${l('Valor mínimo mais área', G.brl(r.base))}${r.compl ? l(`Complexidade, +${G.n1(r.compl * 100)}%`, G.brl(r.base * r.compl)) : ''}${x.horas ? l('Horas a mais', G.brl(x.horas * P.hora)) : ''}${varias ? l(`${Math.round(x.un)} unidades${r.desc ? `, com ${G.n1(r.desc * 100)}% de desconto` : ''}`, G.brl(r.porUn * x.un * (1 - r.desc))) : ''}${r.custos ? l('ART, impressão, deslocamento e outros custos', G.brl(r.custos)) : ''}${r.impostos ? l(`Impostos, ${G.n1(P.imposto * 100)}%`, G.brl(r.impostos)) : ''}${r.taxaCartao ? l(`Taxa do cartão ${P.parcelas > 1 ? `em ${P.parcelas} vezes` : 'à vista'}, ${G.n1(r.tx * 100)}%`, G.brl(r.taxaCartao)) : ''}</dl>
      ${t.mensal ? '' : `<p class="mini">${[P.pix && `À vista no PIX: ${G.brl(r.pix)}`, `2 × ${G.brl(r.duas)} no PIX`, P.parcelas > 1 && !x.semCartao && `${P.parcelas} × ${G.brl(r.cartao)} no cartão`].filter(Boolean).join(' · ')}</p>${!x.semCartao && P.parcelas > 1 && !temTaxas(P) ? '<p class="mini">A taxa do cartão não está neste preço. <a class="t" href="#/gestao/precos/tabela">Digite as taxas em Tabela de preços</a>.</p>' : ''}`}
      ${r.horas ? `<p class="mini">Estimativa de ${G.n1(r.horas)} h de trabalho, ou ${G.brl0(r.porHora)} por hora.${r.ok ? '' : ` <b class="t">⚠ Abaixo do mínimo de ${G.brl0(P.minHora)} por hora: reveja a área, a complexidade ou o valor.</b>`}</p>` : ''}
      <button class="btn prim grande" id="cusar">${s ? 'Usar neste serviço' : 'Criar um serviço com este preço'}</button></section>`;
    if (C.$('#cusar')) C.$('#cusar').onclick = async () => { const { tipo, semCartao, ...calc } = x, dados = { valor: r.preco, calc, prazo: diasDe(r.prazo), horasEst: r.horas, txEmb: r.tx, txEmbV: r.preco }; if (!s) { sessionStorage.setItem('fmm-calc-novo', JSON.stringify({ tipo, dados, area: G.num(x.area), un: x.un })); location.hash = '#/gestao/novo'; return; }
      Object.assign(s, dados, { prazo: s.prazo || dados.prazo }); s.prop = { ...(s.prop || {}), area: G.num(x.area) || 0, un: Math.round(x.un) || 1 }; await db.gravar('servicos', s); C.toast('Preço levado para a proposta.'); location.hash = `#/s/${s.id}/proposta`; };
  };
  monta();
}
// "7 a 10 dias úteis" → "10"
const diasDe = t => { const n = String(t ?? '').match(/\d+/g); return n ? n.at(-1) : ''; };

// ---------- tabela ----------
let aberto = '';
function telaTabela() {
  const { app, $ } = C, l = G.SERVICOS.filter(x => x.id !== 'outro');
  pagina('tabela', `${importar()}<p class="mini">${P.em ? `Trazida da planilha em ${G.dataBR(P.em)}. ` : ''}Cada mudança é gravada na hora. Os preços ficam ${ondeFica()}.</p>
    <h2>Serviços</h2><div class="partes">${l.map(t => { const v = P.serv[t.id], h = t.base && P.serv[t.base]; return `<details class="mais" data-sv="${t.id}" ${aberto === t.id ? 'open' : ''}><summary>${esc(t.t)} <small>${v && (v.piso || v.m2) ? esc([v.piso && `mínimo ${G.brl0(v.piso)}`, v.m2 && `${G.brl(v.m2)}/m²`].filter(Boolean).join(' + ')) : h ? `usa os preços de "${esc(G.tipoServ(t.base).t.toLowerCase())}"` : 'sem preço'}</small></summary><div class="form" data-svf="${t.id}">
      <div class="linha2">${dinheiro(v || {}, 'piso', t.mensal ? 'Valor mínimo por mês' : 'Valor mínimo')}${dinheiro(v || {}, 'm2', 'Mais, por m²')}</div>${campo(v || {}, 'prazo', 'Prazo de entrega', 'placeholder="ex.: 10 dias úteis"')}<div class="linha2">${numero(v || {}, 'hBase', 'Horas fixas de trabalho', 'h')}${numero(v || {}, 'hM2', 'Mais horas, por m²', 'h')}</div></div></details>`; }).join('')}</div>
    <h2>Custos diretos</h2><div class="form" data-g><div class="linha2">${dinheiro(P, 'art', 'ART')}${dinheiro(P, 'impr', 'Impressão e encadernação')}</div><div class="linha2">${dinheiro(P, 'km', 'Deslocamento, por km')}${dinheiro(P, 'alim', 'Alimentação, por pessoa e dia')}</div></div>
    <h2>Horas</h2><div class="form" data-g><div class="linha2">${dinheiro(P, 'hora', 'Hora a mais (cobrada)')}${dinheiro(P, 'custoHora', 'Quanto a sua hora custa')}</div>${dinheiro(P, 'minHora', 'Avisar se o serviço render menos que, por hora')}</div>
    ${blocoTaxas(P)}
    <h2>Pagamento e proposta</h2><div class="form" data-g><div class="linha2">${porcento(P, 'pix', 'Desconto à vista no PIX')}${numero(P, 'validade', 'Validade da proposta', 'dias', 'inputmode="numeric"')}</div>${porcento(P, 'imposto', 'Impostos sobre o preço')}<div class="linha2">${numero(P, 'fator', 'Multiplicar todos os preços por')}${dinheiro(P, 'arred', 'Arredondar para cima, de')}</div></div>
    <div id="pdep">${chips({ d: E.prazoDe === 'aceite' ? 'aceite' : 'vistoria' }, 'd', 'O prazo de entrega conta a partir', [['vistoria', 'Da vistoria e dos documentos'], ['aceite', 'Do aceite da proposta']])}</div>
    <h2>Desconto por quantidade</h2><p class="mini">Vale para várias unidades iguais no mesmo contrato.</p><div class="form">${P.desc.map((d, i) => `<div class="tab-l" data-dl="${i}">${numero({ n: d[0] }, 'n', 'A partir de', 'un', 'inputmode="numeric"')}${porcento({ p: d[1] }, 'p', 'Desconto')}<button type="button" class="rem" data-dx="${i}" aria-label="Excluir a faixa">🗑</button></div>`).join('')}</div><div class="form" data-g>${porcento(P, 'repet', 'Tempo gasto em cada unidade repetida, em relação à primeira')}</div><button class="btn sec" id="dadd">+ Faixa de desconto</button>
    <h2>Fatores de complexidade <small>${P.fatores.length || ''}</small></h2><p class="mini">O que encarece o serviço: idade do prédio, altura, urgência, dificuldade de acesso. Na calculadora, basta marcar.</p>
    ${P.fatores.length ? `<div class="partes">${[...new Set(P.fatores.map(f => f.g || ''))].map(g => `<details class="mais" data-gr="${esc(g)}" ${aberto === `g-${g}` ? 'open' : ''}><summary>${esc(g || 'Sem grupo')} <small>${plural(P.fatores.filter(f => (f.g || '') === g).length, 'fator', 'fatores')}</small></summary><div class="form">${P.fatores.filter(f => (f.g || '') === g).map(f => `<div class="fat-e" data-fe="${f.id}">${campo(f, 't', 'Fator')}<div class="tab-l">${porcento(f, 'p', 'Acréscimo')}${campo(f, 'g', 'Grupo')}<button type="button" class="rem" data-fx="${f.id}" aria-label="Excluir o fator">🗑</button></div></div>`).join('')}</div></details>`).join('')}</div>` : ''}
    <button class="btn sec" id="fadd">+ Fator</button>`);
  ligarImportar(telaTabela); const re = () => { const y = scrollY; telaTabela(); scrollTo(0, y); };
  app.querySelectorAll('[data-svf]').forEach(cx => { const k = cx.dataset.svf, o = { piso: 0, m2: 0, prazo: '', hBase: 0, hM2: 0, ...(P.serv[k] || {}) }; ligarCampos(cx, o, () => { if (o.piso || o.m2 || o.hBase || cheio(o.prazo)) P.serv[k] = o; else delete P.serv[k]; guardar(); }); });
  app.querySelectorAll('[data-sv]').forEach(d => { d.ontoggle = () => { if (d.open) aberto = d.dataset.sv; else if (aberto === d.dataset.sv) aberto = ''; }; }); app.querySelectorAll('[data-gr]').forEach(d => { d.ontoggle = () => { if (d.open) aberto = `g-${d.dataset.gr}`; else if (aberto === `g-${d.dataset.gr}`) aberto = ''; }; });
  app.querySelectorAll('[data-g]').forEach(cx => ligarCampos(cx, P, guardar)); ligarTaxas(C, P, guardar, re);
  const d = { d: E.prazoDe === 'aceite' ? 'aceite' : 'vistoria' }; ligarCampos($('#pdep'), d, () => { E.prazoDe = d.d || 'vistoria'; guardar(); re(); });
  app.querySelectorAll('[data-dl]').forEach(cx => { const i = +cx.dataset.dl, o = { n: P.desc[i][0], p: P.desc[i][1] }; ligarCampos(cx, o, () => { P.desc[i] = [Math.max(1, Math.round(o.n) || 1), o.p]; guardar(); }); });
  app.querySelectorAll('[data-dx]').forEach(b => { b.onclick = () => { P.desc.splice(+b.dataset.dx, 1); if (!P.desc.length) P.desc = [[1, 0]]; guardar(); re(); }; });
  $('#dadd').onclick = () => { P.desc.push([(P.desc.at(-1)?.[0] || 1) + 1, 0]); guardar(); re(); };
  app.querySelectorAll('[data-fe]').forEach(cx => { const f = P.fatores.find(y => y.id === cx.dataset.fe); ligarCampos(cx, f, guardar, k => { if (k === 'g') { aberto = `g-${f.g}`; re(); } }); });
  app.querySelectorAll('[data-fx]').forEach(b => { b.onclick = () => { const f = P.fatores.find(y => y.id === b.dataset.fx); C.confirmar(`Excluir o fator "${f.t || 'sem nome'}"?`, 'Excluir', () => { P.fatores = P.fatores.filter(y => y !== f); guardar(); re(); }); }; });
  $('#fadd').onclick = () => { const g = aberto.startsWith('g-') ? aberto.slice(2) : P.fatores.at(-1)?.g || ''; P.fatores.push({ id: `f${db.uid()}`, t: '', p: 0, g, x: '' }); aberto = `g-${g}`; guardar(); re(); setTimeout(() => { const f = [...C.app.querySelectorAll('[data-fe] [data-f="t"]')].find(i => !i.value); f?.scrollIntoView({ block: 'center' }); f?.focus({ preventScroll: true }); }, 60); }; soLer(app.querySelector('main'), 'precos');
}

// ---------- textos da proposta ----------
const ONDE = { c: 'só na completa', r: 'só na resumida' };
const etiqueta = ([k, , , m], v, mudou, so) => [mudou && '<b class="t">editado</b>', !mudou && so, ONDE[m], !mudou && !so && (T.ehTexto(k) ? '' : plural(T.linhas(v).length, 'item', 'itens'))].filter(Boolean).join(' · ');
// so: texto comum, na lista do serviço. Enquanto não é mudado, segue o geral; a chave na tela leva "sv-" na frente
const parte = ([k, r, a, m], v, mudou, so = '') => `<details class="mais" data-pt="${so && 'sv-'}${k}" ${aberto === `t-${so && 'sv-'}${k}` ? 'open' : ''}><summary>${r} <small>${etiqueta([k, r, a, m], v, mudou, so)}</small></summary><div class="form"><label class="fld"><span>${a.replace(/^./, x => x.toUpperCase())}</span><textarea data-tx="${so && 'sv-'}${k}" rows="5">${esc(v)}</textarea></label><button class="btn link" data-tv="${so && 'sv-'}${k}" ${mudou ? '' : 'hidden'}>${so ? 'Voltar ao texto geral' : 'Voltar ao texto do app'}</button></div></details>`;
function telaTextos(tipo) {
  const { app } = C, k0 = G.SERVICOS.some(x => x.id === tipo) ? tipo : 'insp', x = { tipo: k0 }, PP = E.propostas || {}, meu = PP[k0] || {}, mudou = k => meu[k] !== undefined, deQuem = k => (T.ehPropria(k0, k) ? 'só deste serviço' : 'igual ao geral');
  pagina('textos', `<p class="mini">É o modelo que toda proposta nova usa. Os textos que vêm no app são um ponto de partida: confira e ajuste ao jeito da empresa. Propostas já enviadas não mudam.</p>${escolha(x, 'tipo', 'Serviço', G.SERVICOS.map(y => [y.id, `${y.t}${PP[y.id] && Object.keys(PP[y.id]).length ? ' (editado)' : ''}`]))}
    <div class="partes" id="ptx">${T.PARTES.map(p => parte(p, T.daEmpresa(E, k0, p[0]), mudou(p[0]))).join('')}${T.EM_TODAS.filter(p => T.VARIAM.includes(p[0])).map(p => parte(p, T.daEmpresa(E, k0, p[0]), mudou(p[0]), deQuem(p[0]))).join('')}</div>
    <h2>Em todas as propostas</h2><p class="mini">Valem para todos os serviços. Se um deles precisa de um texto diferente, mude na lista do serviço, acima. O que está entre chaves o app completa sozinho: {serviço}, {documento} (laudo, parecer ou relatório), {apresentação}, {prazo} e {conta}, que diz de quando o prazo conta. A apresentação vem da tela <a class="t" href="#/empresa/dados">Empresa</a>. Preço, validade e formas de pagamento também entram sozinhos.</p>
    <div class="partes">${T.EM_TODAS.map(p => parte(p, PP[p[0]] ?? T.comumDoApp('', p[0]), PP[p[0]] !== undefined)).join('')}</div>`);
  ligarCampos(app.querySelector('main'), x, () => { location.hash = `#/gestao/precos/textos/${x.tipo}`; });
  const doServ = k => k.startsWith('sv-'), comum = k => T.EM_TODAS.some(p => p[0] === k), doAppL = k => (doServ(k) ? T.geralDe(E, k0, k.slice(3)) : comum(k) ? T.comumDoApp('', k) : T.doApp(k0, k)), botao = k => app.querySelector(`[data-tv="${k}"]`);
  app.querySelectorAll('[data-pt]').forEach(d => { d.ontoggle = () => { if (d.open) aberto = `t-${d.dataset.pt}`; else if (aberto === `t-${d.dataset.pt}`) aberto = ''; }; });
  app.querySelectorAll('[data-tx]').forEach(el => { const c = el.dataset.tx, k = c.replace(/^sv-/, ''); el.oninput = () => {
    const pp = (E.propostas ||= {}), o = comum(c) ? pp : (pp[k0] ||= {}); if (el.value === doAppL(c)) delete o[k]; else o[k] = el.value; cfg.salvar(E); botao(c).hidden = o[k] === undefined;
    app.querySelector(`[data-pt="${c}"] summary small`).innerHTML = etiqueta([...T.PARTES, ...T.EM_TODAS].find(p => p[0] === k), el.value, o[k] !== undefined, doServ(c) ? deQuem(k) : '');
    const sv = comum(c) && app.querySelector(`[data-tx="sv-${k}"]`); if (sv && pp[k0]?.[k] === undefined) sv.value = T.daEmpresa(E, k0, k);   // o serviço que segue o geral muda junto
  }; });
  app.querySelectorAll('[data-tv]').forEach(b => { b.onclick = () => { const k = b.dataset.tv, el = app.querySelector(`[data-tx="${k}"]`); C.confirmar(doServ(k) ? 'Trocar pelo texto geral? O texto feito só para este serviço será apagado.' : 'Trocar pelo texto do app? O texto da empresa nesta parte será apagado.', 'Trocar', () => { el.value = doAppL(k); el.oninput(); }); }; }); soLer(app.querySelector('main'), 'propostas', '[data-f="tipo"]');
}
