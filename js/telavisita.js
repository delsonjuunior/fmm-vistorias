// Visita do mês da assessoria condominial: marcar, seguir o roteiro do prédio, fotografar e transformar em demanda o que aparecer.
// O roteiro sai dos sistemas do prédio (assessoria.js). A tela é aberta por telaassessoria.js, que entrega o contexto em P.
import * as db from './db.js';
import * as G from './gestao.js';
import * as A from './assessoria.js';
import * as T from './telaassessoria.js';
import { cheio, simples } from './clientes.js';
import { plural } from './analise.js';
import { esc, campo, area, escolha, chave, numero, umaLinha, ligarCampos, janela } from './campos.js';
import { pelasFotos, anotar } from './horas.js';
import { eventos, paraCalendario, quando, avisoChoque } from './telagestao.js';

const eng = P => P.E.engenheiros.filter(e => cheio(e.nome)), quemPadrao = P => (eng(P).find(e => e.id === (P.s.resp || P.E.rtId)) || eng(P)[0])?.nome || '';
const campoQuem = (x, P) => (eng(P).length > 1 ? escolha(x, 'quem', 'Quem faz a visita', [['', 'Não definido'], ...eng(P).map(e => [e.nome, e.nome])]) : '');

// ---------- lista ----------
export function abaVisitas(_, P) {
  const { C, D, s, lk, re, pagina } = P, h = G.hojeISO(), vs = A.visitasDe(D, s.id), px = A.proximaVisita(vs), ul = A.ultimaVisita(vs), feitas = vs.filter(v => v.feitaEm), outras = vs.filter(v => !v.feitaEm && v !== px);
  const n = v => { const k = A.contaV(v); return [plural(k.vistos, 'ponto visto', 'pontos vistos'), k.at && `${k.at} com atenção`, k.nv && `${k.nv} não ${k.nv === 1 ? 'visto' : 'vistos'}`].filter(Boolean).join(' · '); };
  pagina(`${px ? `<section class="prox"><h2>Visita em ${G.dataBR(px.data)}${px.hora ? ` às ${px.hora}` : ''}</h2><p>${quando(G.entre(h, px.data)).replace(/^./, x => x.toUpperCase())}${cheio(px.quem) ? `, com ${esc(px.quem)}` : ''}.${Object.keys(px.itens).length ? ` ${n(px)}.` : ''}</p><div class="prox-b"><a class="btn prim" href="${lk(`visitas/${px.id}`)}">${Object.keys(px.itens).length ? 'Continuar a visita' : 'Começar a visita'}</a><button type="button" class="btn sec" data-mv="${px.id}">Mudar a data</button>${px.data >= h ? '<button type="button" class="btn sec" id="vcal">Levar para o calendário</button>' : ''}</div></section>`
    : `<section class="prox"><h2>Nenhuma visita marcada</h2><p>${ul ? `A última foi em ${G.dataBR(ul.feitaEm)}.` : 'O roteiro já vem montado com os sistemas deste prédio.'}</p><div class="prox-b"><button type="button" class="btn prim" id="vagora">Começar agora</button><button type="button" class="btn sec" id="vmarca">Marcar a data</button></div></section>`}
    ${outras.length ? `<h2>Outras marcadas <small>${outras.length}</small></h2><div class="cxl">${outras.map(v => `<a class="dl" href="${lk(`visitas/${v.id}`)}"><span><b>${G.dataBR(v.data)}${v.hora ? ` às ${v.hora}` : ''}</b><small>${quando(G.entre(h, v.data))}</small></span></a>`).join('')}</div>` : ''}
    ${feitas.length ? `<h2>Concluídas <small>${feitas.length}</small></h2><div class="cxl">${feitas.map(v => `<a class="dl" href="${lk(`visitas/${v.id}`)}"><span><b>${G.dataBR(v.feitaEm)}</b><small>${esc([n(v), v.quem].filter(cheio).join(' · '))}</small></span></a>`).join('')}</div>` : ''}
    ${px ? '<button type="button" class="btn sec" id="vmarca">Marcar outra visita</button>' : ''}`);
  const abrir = async x => { const v = A.visitaNova(s, { quem: quemPadrao(P), ...x }); await db.gravar('visitas', v); if (s.etapa === 'fechado' || s.vistoria) { if (s.etapa === 'fechado') G.mudarEtapa(s, 'execucao'); if (s.vistoria) { s.vistoria = ''; s.hora = ''; } await db.gravar('servicos', s); } return v; };   // a visita anotada antes no serviço passa a ser esta
  if (C.$('#vagora')) C.$('#vagora').onclick = async e => { const b = e.currentTarget; b.disabled = true; try { const v = await abrir({}); location.hash = lk(`visitas/${v.id}`); } catch (x) { b.disabled = false; throw x; } };
  C.$('#vmarca').onclick = () => { const x = { data: s.vistoria >= h ? s.vistoria : ul ? G.maisMeses(ul.feitaEm, 1) : h, hora: s.hora || '09:00', quem: quemPadrao(P) }; if (x.data < h) x.data = h; janelaData(P, 'Marcar a visita', x, async () => { await abrir(x); re(); }); };
  C.app.querySelectorAll('[data-mv]').forEach(b => { b.onclick = () => { const v = vs.find(y => y.id === b.dataset.mv), x = { data: v.data, hora: v.hora, quem: v.quem }; janelaData(P, 'Mudar a data da visita', x, async () => { Object.assign(v, x); await db.gravar('visitas', v); re(); }, v.id); }; });
  if (C.$('#vcal')) C.$('#vcal').onclick = () => paraCalendario(C, D, eventos(D).filter(e => e.id === `a-${px.id}`));
}
function janelaData(P, titulo, x, ok, id = '') {
  const { C, D, s } = P, m = janela(C, titulo, `<div class="linha2">${campo(x, 'data', 'Data', '', 'date')}${campo(x, 'hora', 'Hora', '', 'time')}</div>${campoQuem(x, P)}<div data-chq role="status"></div><p class="mini">Aparece no Meu dia, na agenda e nas próximas datas do relatório.</p>`, async () => { if (!x.data) { C.toast('Escolha a data.'); return false; } await ok(); C.toast(`Visita marcada para ${G.dataBR(x.data)}.`); }, { t: 'Marcar' });
  const chq = () => { const k = avisoChoque({ ...D, servicos: D.servicos.map(y => (y.id === s.id ? { ...y, vistoria: '' } : y)) }, { data: x.data, hora: x.hora, id: `a-${id}`, quem: eng(P).find(e => e.nome === x.quem)?.id || '' }); m.querySelector('[data-chq]').innerHTML = k.html; m.querySelector('.mbot .prim').textContent = k.bate ? 'Marcar assim mesmo' : 'Marcar'; };   // a data anotada no próprio serviço vira esta visita: não conta como outro compromisso
  ligarCampos(m, x, chq); chq();
}

// ---------- a visita ----------
const abertos = new Set();   // itens com a anotação aberta
let locais = { v: '', s: new Set() };   // locais do prédio abertos na tela, da visita em andamento
const diaV = v => (v.data && v.data <= G.hojeISO() ? v.data : G.hojeISO());   // visita feita antes do dia marcado vale a data de hoje
export function telaVisita(id, P) {
  const v = A.visitasDe(P.D, P.s.id).find(x => x.id === id); if (!v) { location.hash = P.lk('visitas'); return; }
  T.abrirVivo('visitas', v); return v.feitaEm ? telaFeita(v, P) : telaRoteiro(v, P);
}
const itensDe = P => A.roteiro(P.s, P.ed).flatMap(g => g.itens);
function telaRoteiro(v, P) {
  const { C, D, s, ed, lk, re, pagina } = P, dems = A.demandasDe(D, s.id), ant = A.ultimaVisita(A.visitasDe(D, s.id).filter(x => x.id !== v.id)), ver = A.paraVer(dems, v), dem = k => dems.find(d => d.id === k), guarda = () => db.adiar('visitas', v);
  const rot = () => A.roteiro(s, ed), R = k => v.itens[k] || {};
  const antes = k => { const a = ant?.itens[k], d = a?.dem && dem(a.dem); if (!a) return ''; const q = `em ${G.dataBR(ant.feitaEm).slice(0, 5)}`; return a.s === 'at' ? `Atenção ${q}${d ? `: ${A.cod(d)}, ${A.situacaoD(d).toLowerCase()}` : cheio(a.obs) ? `: ${A.resumir(a.obs, 90)}` : ''}` : a.s === 'nv' ? `Não visto ${q}` : ''; };
  const cartao = i => { const r = R(i.id), d = r.dem && dem(r.dem), fs = r.fotos || [], mais = r.s === 'at' || abertos.has(i.id) || cheio(r.obs) || fs.length, an = antes(i.id); return `<div class="item ${r.s ? 'feito' : ''} ${r.s === 'at' ? 'at' : ''}" data-it="${i.id}"><div class="it-t"><span>${esc(i.o)}${i.c ? `<small class="sub-it">Em ordem: ${esc(i.c.replace(/^./, x => x.toLowerCase()))}</small>` : ''}${an ? `<small class="ant">${esc(an)}</small>` : ''}</span></div>
      <div class="sts peq">${A.RESP_V.map(([k, t, cl]) => `<button type="button" class="st st-${cl} ${r.s === k ? 'on' : ''}" data-r="${k}" aria-pressed="${r.s === k}">${t}</button>`).join('')}</div>
      ${r.s && mais ? `<label class="fld"><span>${r.s === 'at' ? 'O que foi visto' : r.s === 'nv' ? 'Por que não foi visto' : 'Anotação'}</span>${umaLinha(r.obs || '', 'data-ob')}</label>${fs.length ? `<div class="fotos">${fs.map((f, j) => `<figure><div class="foto-cx"><img data-foto="${f.id}" data-vf="${j}" alt="Foto ${j + 1}"><button type="button" class="x" data-xf="${j}" aria-label="Excluir a foto ${j + 1}">×</button></div></figure>`).join('')}</div>` : ''}${T.botoesFoto(i.id)}` : r.s ? '<button type="button" class="btn link" data-mais>+ Foto ou anotação</button>' : ''}
      ${r.s === 'at' ? (d ? `<a class="btn sec" href="${lk(`d/${d.id}`)}">${A.cod(d)}: ${esc(d.titulo)}</a>` : `<div class="linha2 bts"><button type="button" class="btn prim" data-abre>Abrir demanda</button><button type="button" class="btn sec" data-liga ${dems.some(A.abertaD) ? '' : 'disabled'}>Já é uma demanda</button></div>`) : ''}</div>`; };
  const feitos = l => l.filter(i => R(i.id).s).length, cab = () => { const l = rot().flatMap(g => g.itens), f = feitos(l), at = l.filter(i => R(i.id).s === 'at').length; return `<b>${f} de ${l.length}</b> pontos${at ? ` · <b class="t">${at} com atenção</b>` : ''}`; };
  if (locais.v !== v.id) { const l = rot(); locais = { v: v.id, s: new Set([(l.find(g => feitos(g.itens) < g.itens.length) || l[0])?.t]) }; }
  const grupo = g => { const f = feitos(g.itens), falta = g.itens.length - f; return `<details class="vg" data-gp="${esc(g.t)}" ${locais.s.has(g.t) ? 'open' : ''}><summary><h2>${esc(g.t)} <small class="${falta ? '' : 'ok'}">${f} de ${g.itens.length}</small></h2></summary><div class="grupo">${g.itens.map(cartao).join('')}${g.itens.length > 1 ? `<button type="button" class="btn link" data-resto ${falta ? '' : 'hidden'}>${f ? `Os outros ${falta}` : 'Todos'} em ordem</button>` : ''}</div></details>`; };
  pagina(`<div class="srv-cab"><b>Visita ${v.data ? `de ${G.dataBR(v.data)}` : ''}</b><span>${esc([v.hora, v.quem].filter(cheio).join(' · ')) || 'sem hora marcada'}</span></div><div class="como-marcar"><span id="vcab">${cab()}</span>${C.btnI('statusVis')}</div>
    ${ver.length ? `<h2>Ver nesta visita <small>${ver.length}</small></h2><div class="cxl">${ver.map(d => `<div class="dl"><a href="${lk(`d/${d.id}`)}"><span><b>${esc(d.titulo)}</b><small>${esc([A.cod(d), A.situacaoD(d), cheio(d.falta) && d.falta].filter(Boolean).join(' · '))}</small></span></a><button type="button" class="btn sec mini-btn" data-nd="${d.id}">Anotar</button></div>`).join('')}</div>` : ''}
    <div id="vrot">${rot().map(grupo).join('')}</div>
    <button type="button" class="btn sec" id="vmeu">+ Outro ponto deste prédio</button>
    <div class="acoes"><button type="button" class="btn prim grande" id="vfim">Concluir a visita</button><button type="button" class="btn perigo" id="vdel">Excluir esta visita</button></div>`, 'Visita do mês', lk('visitas'));
  const cx = C.$('#vrot'), item = k => rot().flatMap(g => g.itens).find(i => i.id === k);
  const redes = k => { const e = cx.querySelector(`[data-it="${k}"]`), g = rot().find(x => x.itens.some(i => i.id === k)); if (!e || !g) return; e.outerHTML = cartao(item(k)); const n = cx.querySelector(`[data-it="${k}"]`), sec = n.closest('.vg'); T.verFotos(n); const q = sec.querySelector('h2 small'); q.textContent = `${feitos(g.itens)} de ${g.itens.length}`; q.classList.toggle('ok', feitos(g.itens) === g.itens.length); const b = sec.querySelector('[data-resto]'), falta = g.itens.length - feitos(g.itens); if (b) { b.hidden = !falta; b.textContent = `${feitos(g.itens) ? `Os outros ${falta}` : 'Todos'} em ordem`; } C.$('#vcab').innerHTML = cab(); };
  const tira = async k => { const r = R(k), fs = r.fotos || [], i = item(k); delete v.itens[k]; A.listaDe(s, 'fora').push(k); await db.gravar('visitas', v); await db.gravar('servicos', s); for (const f of fs) await db.excluirFoto(f.id); const y = scrollY; await re(); scrollTo(0, y);
    C.toast(`"${A.resumir(i.o, 50)}" saiu do roteiro deste prédio.`, 7000, { t: 'Desfazer', f: async () => { s.assess.fora = s.assess.fora.filter(x => x !== k); await db.gravar('servicos', s); re(); } }); };
  cx.addEventListener('toggle', e => { const t = e.target.dataset.gp; if (t) locais.s[e.target.open ? 'add' : 'delete'](t); }, true);
  cx.onclick = async e => {
    const b = e.target.closest('button,img'); if (!b) return; const el = b.closest('[data-it]'), k = el?.dataset.it, r = k && R(k), d0 = b.dataset;
    if ('resto' in d0) { const g = rot().find(x => x.t === b.closest('.vg').dataset.gp), l = g.itens.filter(i => !R(i.id).s); return C.modal(`<h2>Marcar ${plural(l.length, 'ponto', 'pontos')} como em ordem?</h2><p>Use só se você olhou cada um nesta visita.</p>`, [{ t: 'Cancelar', f: () => {} }, { t: 'Em ordem', prim: true, f: () => { l.forEach(i => { v.itens[i.id] = { s: 'ok' }; }); guarda(); l.forEach(i => redes(i.id)); } }]); }
    if (!k) return;
    if (d0.r === 'ne') return r.fotos?.length ? C.confirmar(`Este ponto tem ${plural(r.fotos.length, 'foto', 'fotos')}. Tirar do roteiro e excluir ${r.fotos.length > 1 ? 'as fotos' : 'a foto'}?`, 'Tirar do roteiro', () => tira(k)) : tira(k);
    if (d0.r) { const o = (v.itens[k] ||= {}); o.s = o.s === d0.r ? '' : d0.r; const a = ant?.itens[k]?.dem && dem(ant.itens[k].dem); if (o.s === 'at' && !o.dem && a && A.abertaD(a)) o.dem = a.id; if (!o.s && !cheio(o.obs) && !o.fotos?.length) delete v.itens[k]; guarda(); return redes(k); }
    if ('mais' in d0) { abertos.add(k); redes(k); return cx.querySelector(`[data-it="${k}"] [data-ob]`)?.focus(); }
    if (d0.vf) return T.abrirFoto(r.fotos[+d0.vf]); if (d0.xf) return C.confirmar('Excluir esta foto?', 'Excluir', async () => { const [f] = r.fotos.splice(+d0.xf, 1); await db.gravar('visitas', v); await db.excluirFoto(f.id); redes(k); });
    if ('abre' in d0) return abrirDemanda(k); if ('liga' in d0) return ligarDemanda(k);
  };
  cx.oninput = e => { const k = e.target.closest('[data-it]')?.dataset.it; if (k && 'ob' in e.target.dataset) { (v.itens[k] ||= {}).obs = e.target.value; guarda(); } };
  cx.onchange = e => { const k = e.target.dataset?.ft; if (k) T.receber(e.target.files, 'visitas', v.id, (o, f) => { const r = (o.itens[k] ||= { s: 'at' }); (r.fotos ||= []).push(f); }, () => redes(k)); };
  // a foto passa para a demanda: fica em um lugar só
  const passa = async (k, d) => { const r = v.itens[k]; r.dem = d.id; r.fotos = []; await db.gravar('visitas', v); };
  function abrirDemanda(k) {
    const i = item(k), r = R(k), obs = String(r.obs || '').trim(); T.janelaDemanda({ titulo: obs ? A.resumir(obs, 90).replace(/\.$/, '') : i.o, desc: obs.length > 90 ? obs : '', sis: i.sis, fotos: (r.fotos || []).map(f => ({ ...f })), recebidaEm: diaV(v), origem: { t: 'visita', visitaId: v.id, em: diaV(v), k } }, async d => { await passa(k, d); C.toast(`${A.cod(d)} criada.`); re(); }, 'Demanda desta visita');
  }
  function ligarDemanda(k) {
    const i = item(k), r = R(k), l = A.ordenarD(dems.filter(A.abertaD)).sort((a, b) => (b.sis === i.sis) - (a.sis === i.sis)), m = C.modal(`<h2>Qual demanda?</h2><p class="mini">A anotação e as fotos deste ponto entram no andamento dela.</p><div class="opcoes esq rola">${l.map(d => `<button class="btn sec" data-d="${d.id}">${esc(d.titulo)}<small>${esc([A.cod(d), d.local].filter(cheio).join(' · '))}</small></button>`).join('')}</div>`, [{ t: 'Cancelar', f: () => {} }]);
    m.querySelectorAll('[data-d]').forEach(b => { b.onclick = async () => { m.remove(); const d = dem(b.dataset.d); d.fotos.push(...(r.fotos || [])); (d.and ||= []).push({ id: db.uid(), em: diaV(v), q: Date.now(), t: `Visita técnica: ${cheio(r.obs) ? r.obs.trim() : 'o problema continua'}`, so: true }); await db.gravar('demandas', d); await passa(k, d); C.toast(`Anotado na ${A.cod(d)}.`); re(); }; });
  }
  C.app.querySelectorAll('[data-nd]').forEach(b => { b.onclick = () => T.janelaNota(dem(b.dataset.nd)); });
  C.$('#vmeu').onclick = () => { const x = { t: '' }, m = janela(C, 'Outro ponto deste prédio', `${campo(x, 't', 'O que olhar', 'placeholder="ex.: trinca do muro dos fundos"')}<p class="mini">Entra no roteiro de todas as próximas visitas deste prédio.</p>`, async () => { if (!cheio(x.t)) return false; const t = x.t.trim(), l = A.listaDe(s, 'meus'); if (!l.some(y => simples(y.t) === simples(t))) l.push({ id: `m-${db.uid()}`, t }); await db.gravar('servicos', s); re(); }, { t: 'Incluir' }); ligarCampos(m, x, () => {}); setTimeout(() => m.querySelector('[data-f]')?.focus(), 80); };
  C.$('#vfim').onclick = () => concluir(v, P); C.$('#vdel').onclick = () => excluir(v, P);
}
function excluir(v, P) {
  const n = A.fotosDaVisita(v).length; P.C.confirmar(`Excluir a visita${v.feitaEm ? ` de ${G.dataBR(v.feitaEm)}` : ''}${n ? `, com ${plural(n, 'foto', 'fotos')}` : ''}? As demandas abertas nela continuam. Não dá para desfazer.`, 'Excluir', async () => { await A.apagarVisita(v); P.C.toast('Visita excluída.'); location.replace(P.lk('visitas')); });
}
function concluir(v, P) {
  const { C, s, lk } = P, l = itensDe(P), sem = l.filter(i => !v.itens[i.id]?.s), at = l.filter(i => v.itens[i.id]?.s === 'at' && !v.itens[i.id].dem), v2 = { ...v, itens: { ...v.itens, ...Object.fromEntries(sem.map(i => [i.id, { s: 'nv' }])) } };
  if (sem.length === l.length) return C.modal('<h2>Nenhum ponto foi marcado</h2><p>Marque ao menos um ponto do roteiro antes de concluir.</p>', [{ t: 'Entendi', prim: true, f: () => {} }]);
  const sug = A.resumoSugerido(v2), x = { feitaEm: diaV(v), quem: v.quem || quemPadrao(P), resumo: v.resumo || sug, pub: v.pub !== false, h: '' }, f = pelasFotos(v, diaV(v));
  const m = janela(C, 'Concluir a visita', `${at.length ? `<div class="aviso">${plural(at.length, 'ponto com atenção ainda não é demanda', 'pontos com atenção ainda não são demandas')}: ${esc(at.map(i => A.resumir(i.o, 60)).join('; '))}. Sem demanda, ninguém acompanha.</div>` : ''}${sem.length ? `<p class="mini">${plural(sem.length, 'ponto sem resposta fica', 'pontos sem resposta ficam')} como não ${sem.length === 1 ? 'visto' : 'vistos'}. Eles voltam marcados na próxima visita.</p>` : ''}
    ${campo(x, 'feitaEm', 'Feita em', '', 'date')}${campoQuem(x, P)}${area(x, 'resumo', 'Resumo para o relatório', 'rows="5"')}${s.semHoras ? '' : `${numero(x, 'h', 'Horas nesta visita (opcional)', 'h', 'placeholder="ex.: 2,5"')}<p class="mini">${f ? `Pelas fotos, das ${f.de} às ${f.ate}: ${G.n1(f.h)} h. ` : ''}Não aparece no relatório.</p>`}<div class="chaves">${chave(x, 'pub', 'Mostrar esta visita no relatório', 'Saem a data, os números e o resumo')}</div>`, async () => {
    if (!x.feitaEm) { C.toast('Escolha a data.'); return false; } const { h: hv, ...dx } = x; if (hv < 0 || hv > 24) { C.toast('Confira as horas informadas.'); return false; } if (hv > 0) { const r = await anotar(s.id, [{ t: 'Vistoria', h: hv, d: x.feitaEm }]); if (r) s.horas = r.s.horas; } Object.assign(v, dx, { itens: v2.itens, resumo: x.resumo.trim(), quem: x.quem || quemPadrao(P) }); await db.gravar('visitas', v); abertos.clear();
    const prox = G.maisMeses(v.feitaEm, 1), temPx = A.proximaVisita(A.visitasDe(P.D, s.id).filter(y => y.id !== v.id));
    C.modal(`<h2>Visita concluída</h2><p>${temPx ? `A próxima já está marcada para ${G.dataBR(temPx.data)}.` : 'Quer deixar a próxima marcada?'}</p>`, [{ t: 'Fechar', f: () => P.re() }, ...(temPx ? [] : [{ t: `Marcar ${G.dataBR(prox).slice(0, 5)}`, f: async () => { await db.gravar('visitas', A.visitaNova(s, { data: prox, hora: v.hora || '09:00', quem: v.quem })); C.toast(`Próxima visita em ${G.dataBR(prox)}.`); location.hash = lk('enviar'); } }]), { t: 'Conferir e enviar o relatório', prim: true, f: () => { location.hash = lk('enviar'); } }]).onclick = null; }, { t: 'Concluir' });
  ligarCampos(m, x, () => {});
}
// visita concluída: o que ficou registrado
function telaFeita(v, P) {
  const { C, D, s, lk, re, pagina } = P, dems = A.demandasDe(D, s.id), l = Object.entries(v.itens).map(([k, r]) => ({ i: A.itemV(k, s), r, d: dems.find(d => d.id === r.dem) })).filter(x => x.i && x.r.s), g = k => l.filter(x => x.r.s === k), n = A.contaV(v), abertas = dems.filter(d => d.origem?.visitaId === v.id && !l.some(x => x.d === d));
  const lin = x => `<div class="dl"><span>${esc(x.i.o)}${cheio(x.r.obs) ? `<small>${esc(x.r.obs)}</small>` : ''}</span>${x.d ? `<a class="btn sec mini-btn" href="${lk(`d/${x.d.id}`)}">${A.cod(x.d)}</a>` : ''}</div>${(x.r.fotos || []).length ? `<div class="tira">${x.r.fotos.map(f => `<img data-foto="${f.id}" alt="">`).join('')}</div>` : ''}`, bloco = (t, k, fecha) => { const a = g(k); return !a.length ? '' : fecha ? `<details class="mais"><summary>${t} <small>${a.length}</small></summary><div class="cxl">${a.map(lin).join('')}</div></details>` : `<h2>${t} <small>${a.length}</small></h2><div class="cxl">${a.map(lin).join('')}</div>`; };
  pagina(`<div class="srv-cab"><b>Visita de ${G.dataBR(v.feitaEm)}</b><span>${esc([v.quem, `${n.vistos} vistos, ${n.at} com atenção, ${n.nv} não vistos`].filter(cheio).join(' · '))}</span></div>
    <div id="vres" class="form">${area(v, 'resumo', 'Resumo para o relatório', 'rows="4"')}<div class="chaves">${chave(v, 'pub', 'Mostrar esta visita no relatório')}</div></div>
    ${bloco('Com atenção', 'at')}${abertas.length ? `<h2>Outras demandas abertas nela <small>${abertas.length}</small></h2><div class="dems">${abertas.map(d => T.cartaoD(d)).join('')}</div>` : ''}${bloco('Não vistos', 'nv', true)}${bloco('Em ordem', 'ok', true)}
    <div class="acoes"><a class="btn prim" href="${lk('enviar')}">Conferir e enviar o relatório</a><button type="button" class="btn sec" id="vreab">Reabrir a visita</button><button type="button" class="btn perigo" id="vdel">Excluir esta visita</button></div>`, 'Visita do mês', lk('visitas'));
  ligarCampos(C.$('#vres'), v, () => db.adiar('visitas', v)); C.$('#vdel').onclick = () => excluir(v, P);
  C.$('#vreab').onclick = async () => { v.data = v.feitaEm; v.feitaEm = ''; await db.gravar('visitas', v); re(); };
}
