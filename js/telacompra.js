// Telas da vistoria para compra de imóvel usado: negócio e histórico, documentos e áreas, reparos, o que ficou sem verificar, mudanças e conclusão.
// As peças comuns das telas vêm do tecnico.js, que também é quem abre estas aqui.
import * as db from './db.js';
import * as cfg from './config.js';
import { C, pagina, uma, texto, linhaT, ligarCampos, manter, autoTexto, ligarAuto, secao, cartao, falta } from './tecnico.js';
import { FASES, OCUPACAO, HISTORICO, HIST_COND, AREAS, emCond, VIAVEL, MUDANCAS, DIVERGENCIAS, QUANDO, PORTES, gruposCompra } from './roteiro-compra.js';
import { porteDe, porteSugerido, nomePorte, custoDe, textoCusto, somaCusto, estadoSistemas, nomeEstado, compararAreas, docsCompra, naoVerificados, passosAuto, tituloPassos } from './compra.js';
import { planoDeAcao, conclusaoAuto, aplicarManif, tecDe, plural, artNome } from './analise.js';
import { CRITERIOS, patamar } from './roteiro-inspecao.js';
import { nomeAmb, palavra } from './laudo.js';
import { minuscula } from './catalogo.js';
import { caixaRelato, ligarRelato } from './caso.js';
import { textoPedido, responsavel } from './clientes.js';
import { pedirDocs } from './pedirdocs.js';
import { hojeISO } from './gestao.js';
import { cartaoLista } from './telamateriais.js';

const V = () => C.v(), esc = s => C.esc(s), I = k => C.btnI(k), cheio = s => String(s ?? '').trim() !== '';

export const INFO_COMPRA = {
  statusCompra: ['Como marcar cada item', 'Olhe e teste como quem vai morar ou trabalhar ali.\n- Sem problema aparente: foi olhado ou testado e está em ordem.\n- Com ocorrência: precisa de reparo, de documento ou de investigação. O app abre a ficha.\n- Não existe: este local não tem o item.\n- Não verificado: existe, mas não deu para ver. Escolha o motivo, porque o que ficou de fora sai numa lista própria.\nO "i" de cada item mostra o que procurar.'],
  docCompra: ['Nome do documento', 'Os dois nomes são aceitos.\n- Laudo técnico: é como a ABNT NBR 13752 chama o documento que sai de uma vistoria.\n- Parecer técnico: use se foi esse o nome combinado na proposta.\nO conteúdo é o mesmo. O nome escolhido aparece na capa, nos textos e no nome do arquivo. Aberto por um serviço da Gestão, o documento já vem com o nome que está na proposta.'],
  faseCompra: ['Fase da compra', 'A fase muda as recomendações do fim do documento.\n- Antes de assinar: o que pedir, esclarecer e colocar no contrato.\n- Com o contrato assinado: o documento orienta a procurar um advogado, porque o Código Civil (arts. 441 a 446) tem prazo para reclamar de defeito oculto.\nO app não calcula prazo jurídico.'],
  histCompra: ['Histórico informado', 'Pergunte ao vendedor, ao morador, ao corretor ou ao zelador, e anote quem respondeu.\nNo documento, sai como informação recebida, e não como constatação. O que a pessoa não souber responder também é útil: escreva "não soube informar".'],
  docsCompra: ['Documentos', 'Marque só o que você recebeu e leu. Os que faltaram saem numa lista, com o que fica sem conferir por causa disso.\nPara unidade em condomínio, o app pede também a convenção, as atas, a inspeção predial e o AVCB.\nA análise é técnica: dívidas, ônus e validade da matrícula ficam com o advogado.'],
  areasCompra: ['Áreas', 'Digite a área de cada documento e a que você mediu. O app calcula a diferença.\nAntes de concluir, confira se são do mesmo tipo: área privativa, área construída e área total são diferentes, e a do IPTU pode incluir garagem e parte das áreas comuns.\nAcima de 5%, a diferença sai em destaque.'],
  difCompra: ['Diferenças', 'Registre o que existe no local e não aparece nos documentos, ou o contrário: ampliação, parede retirada, cômodo a mais, vaga trocada.\nEscreva o que o documento mostra, o que há no local e o que fazer. Se precisar de regularização, transforme em ocorrência: ela entra na lista de prioridades.'],
  quandoCompra: ['Quando resolver', 'A prioridade vem do efeito do problema, e não do tamanho dele. Os três níveis são os da ABNT NBR 16747, com nomes que ajudam quem compra:\n- 1, antes de ocupar: segurança, saúde, sistema que pode parar ou dano que encarece depressa.\n- 2, no primeiro ano: atrapalha parte do uso, sem risco.\n- 3, pode ser programado: aparência ou desgaste que não avança.\nEscolha a frase que explica o motivo: ela sai na ficha.'],
  porteCompra: ['Tamanho do serviço', 'Responde à pergunta mais comum de quem compra: é um reparo pontual ou o sistema todo precisa ser trocado?\nO app sugere pelo tratamento da ficha. Se a causa ainda não é conhecida, use "Investigar antes".'],
  custoCompra: ['Ordem de grandeza do custo', 'É opcional. Digite uma faixa de valor com base na sua experiência ou em orçamento recente.\n- O texto avisa que é uma referência para negociar, e não um orçamento.\n- Sem valor digitado, nada aparece.\nO app não sugere preço.'],
  sistemasCompra: ['Situação de cada sistema', 'O app junta as fichas de cada sistema e mostra a situação mais pesada entre elas: troca, reforma de uma parte, reparo pontual ou investigação.\nSistema sem ficha aparece como sem problema aparente, se foi verificado, ou como não verificado.'],
  limitesCompra: ['O que não foi possível verificar', 'O comprador precisa saber o que continua desconhecido. O app traz tudo o que ficou como "Não verificado" ou sem resposta, com o motivo e um jeito de completar.\nAcrescente aqui o que não está na lista. Fundação, ferragem e tubulação embutida já entram sozinhas no texto.'],
  mudCompra: ['Mudanças pretendidas', 'Responda se a mudança que o comprador quer fazer é possível, do ponto de vista técnico.\n- Viável: não depende de verificação.\n- Viável com condições: diga quais.\n- Não recomendada: diga por quê.\n- Depende de verificação: diga qual projeto ou avaliação falta.\nO app traz um texto inicial. Ajuste ao que você viu no local.'],
  passosCompra: ['Passos', 'O app monta esta lista com o que você registrou: documentos que faltam, dúvidas para o vendedor, investigações, orçamentos e o que ficou sem verificar.\nEla muda quando os dados mudam. Se quiser incluir outros passos, escreva um por linha.'],
};

// ---------- negócio e histórico ----------
function telaNegocio() {
  const v = V(), K = v.compra, de = manter(telaNegocio);
  pagina('Negócio e histórico', `
    <h2>O negócio ${I('faseCompra')}</h2>
    ${uma('Em que ponto está a compra', 'compra.fase', FASES)}
    ${caixaRelato(v, 'compra.preoc')}${texto('O que mais preocupa o comprador', 'compra.preoc', 'ex.: a mancha no teto do quarto e a idade da fiação')}
    <h2>O imóvel no dia</h2>
    ${uma('Como estava', 'compra.ocup', OCUPACAO)}
    ${K.ocup && K.ocup !== 'vazio' ? '<p class="mini">Móveis e objetos escondem paredes, pisos e tomadas. No que não deu para ver, marque "Não verificado".</p>' : ''}
    ${linhaT('Ano ou idade da construção', 'compra.ano', 'ex.: 1995, ou cerca de 30 anos')}
    <h2>Histórico informado ${I('histCompra')}</h2>
    ${linhaT('Quem informou', 'compra.inf', 'ex.: Sr. João Silva, vendedor')}
    ${HISTORICO.map(([k, t, ex]) => texto(t, `compra.anam.${k}`, ex)).join('')}
    ${emCond(v) ? `<h2>Condomínio</h2>${HIST_COND.map(([k, t, ex]) => texto(t, `compra.anam.${k}`, ex)).join('')}` : ''}`);
  ligarCampos(de); ligarRelato(C, v);
}

// ---------- documentos, áreas e diferenças ----------
// as diferenças acima de 5% saem juntas, num aviso só, com a explicação mais provável
const linhasArea = v => {
  const l = compararAreas(v), g = l.filter(x => x.muito);
  return `${g.length ? `<p class="aviso">${g.map(x => esc(x.t)).join('<br>')}<br>Confira se as áreas são do mesmo tipo.${g.some(x => x.d > 0) ? ' Se forem, a área maior pode ser ampliação sem registro.' : ''}${g.some(x => x.d < 0) ? ' A área menor pode ter outra causa: o documento talvez some garagem ou área comum.' : ''}</p>` : ''}${l.filter(x => !x.muito).map(x => `<p class="mini">${esc(x.t)}</p>`).join('')}`;
};
// diferença que precisa de providência vira ficha no local "Geral", para entrar na lista de prioridades
function fichaDif(x) {
  const v = V(); let g = v.ambientes.find(a => a.tipo === 'G');
  if (!g) { g = { id: db.uid(), nome: 'Geral do imóvel', sigla: 'GERAL', tipo: 'G', itens: {}, extras: [] }; v.ambientes.push(g); }
  const it = gruposCompra('G').flatMap(y => y.itens).find(i => i.id === 'cp-ges1'), n = C.novaNC(g, it.id), p = s => { s = String(s || '').trim(); return !s ? '' : ` ${/[.!?]$/.test(s) ? s : `${s}.`}`; };
  aplicarManif(n, 'ges-area', v); n.titManual = n.descManual = true; n.doc = 'conf'; n.titulo = x.o.trim() || n.titulo;
  n.descricao = `Há diferença entre o imóvel e os documentos.${cheio(x.d) ? ` Nos documentos:${p(x.d)}` : ''}${cheio(x.l) ? ` No local:${p(x.l)}` : ''}`; if (cheio(x.ef)) tecDe(n).rec = x.ef.trim();
  x.nc = n.id; g.itens[it.id] = { ...(g.itens[it.id] || {}), s: 'NC' }; C.salvar(); location.hash = `#/v/${v.id}/nc/${n.id}`;
}
function telaConfronto() {
  const v = V(), K = v.compra, de = manter(telaConfronto), D = docsCompra(v), usadas = new Set(K.conf.map(x => x.o)), ficha = x => v.ncs.find(n => n.id === x.nc);
  pagina('Documentos e áreas', `
    <h2 data-alvo="docsrec">Documentos recebidos <small>${D.rec.length} de ${D.todos.length}</small> ${I('docsCompra')}</h2>
    <div class="eqs">${D.todos.map(d => `<label class="chk"><input type="checkbox" data-dk="${d.k}" ${v.documentos[d.k] ? 'checked' : ''}> <span>${esc(d.t)}<small>${esc(d.obs)}</small></span></label>`).join('')}
      <label class="chk"><input type="checkbox" id="docnen" ${v.docsNenhum ? 'checked' : ''}> <span>Nenhum documento foi recebido</span></label></div>
    ${D.falta.length ? '<button class="btn sec" id="dpedir">Pedir os que faltam por mensagem</button>' : ''}
    <h2 data-alvo="areas">Áreas (m²) ${I('areasCompra')}</h2>
    <div class="linha2">${AREAS.slice(0, 2).map(([k, t]) => linhaT(t, `compra.areas.${k}`, '', 'inputmode="decimal"')).join('')}</div>
    <div class="linha2">${AREAS.slice(2).map(([k, t]) => linhaT(t, `compra.areas.${k}`, '', 'inputmode="decimal"')).join('')}</div>
    <div id="difareas">${linhasArea(v)}</div>
    <h2 data-alvo="conf">Diferenças encontradas <small>${K.conf.length}</small> ${I('difCompra')}</h2>
    ${K.conf.map((x, i) => `<div class="bloco" data-alvo="${x.id}"><div class="rot"><b>Diferença ${i + 1}</b><button class="btn link" data-cx="${i}">Excluir</button></div>
      ${linhaT('O que é diferente', `compra.conf.${i}.o`, 'ex.: cobertura da garagem')}${linhaT('Nos documentos', `compra.conf.${i}.d`, 'ex.: não aparece na planta nem na matrícula')}${linhaT('No local', `compra.conf.${i}.l`, 'ex.: telhado metálico de cerca de 18 m²')}${linhaT('O que fazer', `compra.conf.${i}.ef`, 'ex.: confirmar na prefeitura e regularizar')}
      ${ficha(x) ? `<a class="btn mini-btn" href="#/v/${v.id}/nc/${x.nc}">Abrir a ficha ›</a>` : `<button class="btn mini-btn" data-cf="${i}">Registrar como ocorrência</button>`}</div>`).join('') || '<p class="mini">Nenhuma diferença registrada.</p>'}
    <div class="fld"><span>Acrescentar</span><div class="chips">${DIVERGENCIAS.filter(t => !usadas.has(t)).map(t => `<button class="chip" data-cmais="${esc(t)}">+ ${esc(t)}</button>`).join('')}<button class="chip" data-cmais="">+ Outra</button></div></div>`);
  ligarCampos(de); const { app, $ } = C;
  app.querySelectorAll('[data-dk]').forEach(el => { el.onchange = () => { v.documentos[el.dataset.dk] = el.checked; if (el.checked) v.docsNenhum = false; C.salvar(); de(); }; });
  $('#docnen').onchange = e => { v.docsNenhum = e.target.checked; if (v.docsNenhum) D.todos.forEach(d => { v.documentos[d.k] = false; }); C.salvar(); de(); };
  app.querySelectorAll('[data-c^="compra.areas."]').forEach(el => el.addEventListener('input', () => { $('#difareas').innerHTML = linhasArea(v); }));
  app.querySelectorAll('[data-cmais]').forEach(b => { b.onclick = () => { K.conf.push({ id: db.uid(), o: b.dataset.cmais, d: '', l: '', ef: '', nc: '' }); C.salvar(); de(); const bl = app.querySelector(`[data-alvo="${K.conf.at(-1).id}"]`), cs = [...(bl?.querySelectorAll('[data-c]') || [])]; (cs.find(c => !c.value) || cs[0])?.focus({ preventScroll: true }); bl?.scrollIntoView({ block: 'center' }); }; });
  app.querySelectorAll('[data-cx]').forEach(b => { b.onclick = () => { const x = K.conf[+b.dataset.cx], faz = () => { K.conf.splice(K.conf.indexOf(x), 1); C.salvar(); de(); }; if ([x.d, x.l, x.ef].some(cheio)) C.confirmar(`Excluir esta diferença?${ficha(x) ? ' A ficha dela continua no laudo.' : ''}`, 'Excluir', faz); else faz(); }; });
  app.querySelectorAll('[data-cf]').forEach(b => { b.onclick = () => fichaDif(K.conf[+b.dataset.cf]); });
  if ($('#dpedir')) $('#dpedir').onclick = async () => {
    const c = v.clienteId ? await db.ler('clientes', v.clienteId) : null, R = c && responsavel(c), cli = v.cliente, achar = k => [R?.[k], c?.[k], cli[k]].find(cheio) || '', im = v.imovel, alvo = [im.empreendimento, im.unidade].filter(cheio).map(s => s.trim()).join(', ');
    pedirDocs(C, { lista: D.falta.map(d => ({ k: d.k, t: d.t, nota: v.compra.ped?.[d.k] ? `<small class="mini">pedido em ${C.dataBR(v.compra.ped[d.k])}</small>` : '', on: true })),
      texto: l => textoPedido([R?.nome, ['Sr.', 'Sra.'].includes(cli.tratamento) ? cli.nome : cli.repr].find(cheio), `a vistoria d${alvo ? artNome(alvo, 'imóvel').replace(/^a imóvel/, 'o imóvel') : 'o imóvel'}`, l, cfg.ler().nome), tel: achar('telefone'), email: achar('email'), assunto: `Documentos para a vistoria${alvo ? `: ${alvo}` : ''}`,
      semContato: `Preencha o telefone ou o e-mail em <a class="t" href="#/v/${v.id}/dados/cliente.telefone">Dados da vistoria</a> para enviar direto.`,
      depois: l => { if (v.emitidoEm) return; v.compra.ped = { ...v.compra.ped, ...Object.fromEntries(l.map(x => [x.k, hojeISO()])) }; C.salvar(); if (C.v() === v && $('#dpedir')) de(); } });
  };
}

// ---------- reparos: prioridade, tamanho e custo ----------
const COR = { sist: 'p1', parc: 'p2', pont: 'p2', inv: 'p2', doc: 'p2', reg: 'p2', ok: 'ok', nao: 'p0' };
function telaReparos() {
  const v = V(), l = planoDeAcao(v), E = estadoSistemas(v), S = somaCusto(l), fim = v.ncs.length - l.length;
  const linha = x => { const c = custoDe(x.n); return `<a class="cartao fino" href="#/v/${v.id}/nc/${x.n.id}/quando"><b>${x.num} · ${esc(x.n.titulo || 'sem título')}</b><span>${esc(x.amb ? nomeAmb(v, x.amb) : '')} · ${esc(x.sis)}</span><span class="mini">${porteDe(x.n) ? esc(nomePorte(x.n)) : falta('sem o tamanho do serviço')}${c ? ` · ${textoCusto(c)}` : ''}${x.n.tec?.antes ? ' · esclarecer com o vendedor' : ''}</span></a>`; };
  pagina('Reparos', `<div class="como-marcar"><span>${plural(l.length, 'ocorrência a resolver', 'ocorrências a resolver')}${fim ? `. ${plural(fim, 'já resolvida', 'já resolvidas')}` : ''}</span>${I('quandoCompra')}</div>
    ${[1, 2, 3, 0].map(p => { const g = l.filter(x => x.p === p), s = somaCusto(g); return g.length ? `<h2>${p ? `<span class="prio p${p}">${p}</span> ${QUANDO[p][0]}` : 'Sem prioridade'} <small>${g.length}</small></h2>${p ? `<p class="mini">${QUANDO[p][1]}${s.com ? ` <b>Custo informado: ${textoCusto(s)}</b>${s.com < s.tot ? ` (${s.com} de ${s.tot})` : ''}.` : ''}</p>` : ''}<div class="lista">${g.map(linha).join('')}</div>` : ''; }).join('') || `<p class="vazio">${fim ? 'Não falta nada: tudo foi resolvido.' : 'Nenhuma ocorrência registrada.'}</p>`}
    ${cartaoLista(v)}
    ${S.com ? `<p class="mini"><b>Custo informado no total:</b> ${textoCusto(S)}${S.com < S.tot ? `, em ${S.com} das ${S.tot} ocorrências` : ''}. O texto avisa que é referência, e não orçamento.</p>` : ''}
    <h2>Situação de cada sistema ${I('sistemasCompra')}</h2>
    <div class="sis-c">${E.map(x => `<div><span>${esc(x.nome)}${x.fichas.length ? `<small>${x.fichas.map(f => f.num).join(', ')}</small>` : ''}</span><span class="prio ${COR[x.st]}">${nomeEstado(x.st)}</span></div>`).join('') || '<p class="mini">Responda os itens da vistoria para ver a situação de cada sistema.</p>'}</div>`);
}

// ---------- o que não foi possível verificar ----------
function telaLimites() {
  const v = V(), K = v.compra, de = manter(telaLimites), l = naoVerificados(v).filter(x => !x.meu);
  pagina('O que não foi verificado', `<div class="como-marcar"><span>${l.length ? `${plural(l.length, 'linha veio', 'linhas vieram')} das respostas da vistoria` : 'Nenhum item ficou sem verificar'}</span>${I('limitesCompra')}</div>
    ${l.length ? `<div class="cats">${l.map(x => `<div class="cat-l"><div class="cat-n"><b>${esc(x.o)}</b><small>${esc(x.locais.join(', '))}: ${esc(x.mot.join(', '))}</small>${x.como ? `<small><b>Para completar:</b> ${esc(x.como)}</small>` : ''}</div></div>`).join('')}</div>` : ''}
    <h2>Outros pontos <small>${K.nver.length}</small></h2>
    ${K.nver.map((x, i) => `<div class="bloco" data-alvo="${x.id}"><div class="rot"><b>Ponto ${i + 1}</b><button class="btn link" data-vx="${i}">Excluir</button></div>${linhaT('O que não foi verificado', `compra.nver.${i}.t`, 'ex.: apartamento de cima')}${linhaT('Motivo', `compra.nver.${i}.m`, 'ex.: morador ausente')}${linhaT('Como completar', `compra.nver.${i}.c`, 'ex.: nova visita com o morador')}</div>`).join('')}
    <button class="btn sec" id="vmais">+ Acrescentar</button>`);
  ligarCampos(de); const { app, $ } = C;
  $('#vmais').onclick = () => { K.nver.push({ id: db.uid(), t: '', m: '', c: '' }); C.salvar(); de(); app.querySelector(`[data-c="compra.nver.${K.nver.length - 1}.t"]`)?.focus(); };
  app.querySelectorAll('[data-vx]').forEach(b => { b.onclick = () => { K.nver.splice(+b.dataset.vx, 1); C.salvar(); de(); }; });
}

// ---------- mudanças que o comprador quer fazer ----------
function telaMudancas() {
  const v = V(), K = v.compra, de = manter(telaMudancas), tem = new Set(K.mud.map(x => x.t));
  pagina('Mudanças pretendidas', `<div class="como-marcar"><span>${K.mud.length ? plural(K.mud.length, 'mudança analisada', 'mudanças analisadas') : 'O que o comprador pensa em mudar?'}</span>${I('mudCompra')}</div>
    ${K.mud.map((x, i) => `<div class="bloco" data-alvo="${x.id}"><div class="rot"><b>Mudança ${i + 1}</b><button class="btn link" data-mx="${i}">Excluir</button></div>${linhaT('O que o comprador quer fazer', `compra.mud.${i}.t`, 'ex.: juntar a cozinha com a sala')}${uma('Do ponto de vista técnico', `compra.mud.${i}.r`, Object.entries(VIAVEL))}${texto('Por quê e o que exige', `compra.mud.${i}.j`, '', 3)}</div>`).join('')}
    <div class="fld"><span>Acrescentar</span><div class="chips">${MUDANCAS.map(([t], i) => (tem.has(t) ? '' : `<button class="chip" data-mmais="${i}">+ ${esc(t)}</button>`)).join('')}<button class="chip" data-mmais="">+ Outra</button></div></div>`);
  ligarCampos(de); const { app } = C;
  app.querySelectorAll('[data-mmais]').forEach(b => { b.onclick = () => { const [t, r, j] = MUDANCAS[b.dataset.mmais === '' ? -1 : +b.dataset.mmais] || ['', '', '']; K.mud.push({ id: db.uid(), t, r, j }); C.salvar(); de(); app.querySelector(`[data-alvo="${K.mud.at(-1).id}"]`)?.scrollIntoView({ block: 'center' }); if (!t) app.querySelector(`[data-c="compra.mud.${K.mud.length - 1}.t"]`)?.focus({ preventScroll: true }); }; });
  app.querySelectorAll('[data-mx]').forEach(b => { b.onclick = () => C.confirmar('Excluir esta mudança da análise?', 'Excluir', () => { K.mud.splice(+b.dataset.mx, 1); C.salvar(); de(); }); });
}

// ---------- passos e conclusão ----------
function telaConc() {
  const v = V(), de = manter(telaConc);
  pagina('Passos e conclusão', `
    <h2>${tituloPassos(v)} ${I('passosCompra')}</h2>
    <ol class="passos">${passosAuto(v).map(t => `<li>${esc(t)}</li>`).join('')}</ol>
    ${texto('Outros passos, um por linha', 'compra.passos', 'ex.: voltar ao imóvel depois de uma chuva forte', 3)}
    ${autoTexto(`Conclusão do ${palavra(v)}`, 'compra.conc', conclusaoAuto(v), 'concTec')}`);
  ligarCampos(de); ligarAuto('compra.conc', de);
}

export const TELAS_COMPRA = { negocio: telaNegocio, confronto: telaConfronto, reparos: telaReparos, limites: telaLimites, mudancas: telaMudancas, conc: telaConc };

// ---------- cartões do painel ----------
export function cartoesAntes() {
  const v = V(), K = v.compra, D = docsCompra(v), hist = Object.values(K.anam).filter(cheio).length, nome = (l, k) => l.find(x => x[0] === k)?.[1];
  return cartao('negocio', 'Negócio e histórico', [K.fase ? esc(nome(FASES, K.fase).toLowerCase()) : falta('fase da compra'), K.ocup ? `imóvel ${esc(nome(OCUPACAO, K.ocup).toLowerCase())}` : '', hist ? plural(hist, 'informação', 'informações') : 'sem histórico'].filter(Boolean).join(' · '))
    + cartao('confronto', 'Documentos e áreas', [D.rec.length ? `${D.rec.length} de ${D.todos.length} documentos` : v.docsNenhum ? 'nenhum documento recebido' : falta('documentos sem resposta'), K.conf.length ? plural(K.conf.length, 'diferença', 'diferenças') : ''].filter(Boolean).join(' · '));
}
export function cartoesDepois() {
  const v = V(), K = v.compra, l = planoDeAcao(v), c = p => l.filter(x => x.p === p).length, sem = l.filter(x => !x.p || !porteDe(x.n)).length, nv = naoVerificados(v).length;
  return `<h2>Análise</h2>${cartao('reparos', 'Reparos', !l.length && v.ncs.length ? 'tudo resolvido' : l.length ? [1, 2, 3].filter(c).map(p => `${QUANDO[p][0].toLowerCase()}: ${c(p)}`).concat(sem ? falta(`${sem} por completar`) : []).join(' · ') : 'prioridade, tamanho do serviço e custo')}${cartao('limites', 'O que não foi verificado', nv ? plural(nv, 'linha', 'linhas') : 'nada ficou de fora até agora')}${cartao('mudancas', 'Mudanças pretendidas', K.mud.length ? plural(K.mud.length, 'mudança', 'mudanças') : 'opcional: o que o comprador quer mudar')}${cartao('conc', 'Passos e conclusão', cheio(K.conc) ? 'texto editado' : 'texto automático')}`;
}
export const resumoFicha = n => { const p = patamar(n); return p ? ` · <b class="t">${QUANDO[p][0]}</b>${porteDe(n) ? ` · ${nomePorte(n).toLowerCase()}` : ''}` : ' · <b class="t">sem prioridade</b>'; };

// ---------- partes da ficha ----------
// x: { causas, nc, efeito, trat, nt, normas, conferi } vêm prontos do tecnico.js
export function fichaDepois(n, x) {
  const t = n.tec, p = patamar(n), cr = CRITERIOS.find(c => c.k === t.pc), sug = porteSugerido(n), po = porteDe(n), c = custoDe(n);
  const quando = `<div class="rot"><span>Por que precisa ser resolvido?</span>${I('quandoCompra')}</div>
    ${[1, 2, 3].map(q => `<div class="fld"><span><b class="t">${QUANDO[q][0]}</b></span><div class="crits">${CRITERIOS.filter(y => y.p === q).map(y => `<button class="crit ${t.pc === y.k ? 'on' : ''}" data-pc="${y.k}"><span class="prio p${q}">${q}</span><span>${esc(y.t)}</span></button>`).join('')}</div></div>`).join('')}`;
  const porte = `<div class="rot"><span>Tamanho do serviço</span>${I('porteCompra')}</div>
    <div class="crits">${Object.entries(PORTES).map(([k, [a, d]]) => `<button class="crit ${po === k ? 'on' : ''}" data-porte="${k}"><span><b>${esc(a)}${sug === k ? ' <small>(sugerido)</small>' : ''}</b><small>${esc(d)}</small></span></button>`).join('')}</div>
    <div class="rot"><span>Ordem de grandeza do custo (opcional)</span>${I('custoCompra')}</div>
    <div class="linha2"><label class="fld">De (R$)<input data-custo="de" value="${esc(t.custo?.de || '')}" inputmode="decimal"></label><label class="fld">Até (R$)<input data-custo="ate" value="${esc(t.custo?.ate || '')}" inputmode="decimal"></label></div>
    <p class="mini" id="custotxt">${textoCusto(c)}</p>`;
  return `<h2>Análise da ocorrência</h2>
    <div class="tec-secs">${secao('quando', 'Quando resolver', p ? `${QUANDO[p][0]}${cr ? ` · ${esc(minuscula(cr.t))}` : ''}` : 'escolher o motivo', !!p, quando)}
    ${secao('porte', 'Tamanho do serviço e custo', po ? `${nomePorte(n)}${c ? ` · ${textoCusto(c)}` : ''}` : 'escolher', !!po, porte)}
    ${secao('trat', 'O que fazer', x.nt || 'escolher', !!x.nt || cheio(t.rec), x.trat)}
    ${secao('efeito', 'Consequência e medida imediata', cheio(t.imed) ? 'há medida imediata' : cheio(t.conseq) ? 'sem medida imediata' : 'escrever', cheio(t.conseq), x.efeito)}
    ${secao('causas', 'Causas prováveis', x.nc || 'opcional', true, x.causas)}
    ${x.normas}</div>
    <label class="chk conf"><input type="checkbox" id="antes" ${t.antes ? 'checked' : ''}> <span>Esclarecer com o vendedor${V().compra.fase === 'assinado' ? '' : ' antes de assinar'}</span></label>
    ${x.conferi}`;
}
export function ligarFicha(n, grava) {
  const t = n.tec, { app, $ } = C;
  app.querySelectorAll('[data-porte]').forEach(b => { b.onclick = () => { t.porte = b.dataset.porte === porteSugerido(n) ? '' : b.dataset.porte; grava(); }; });
  app.querySelectorAll('[data-custo]').forEach(el => { el.oninput = () => { t.custo = { ...t.custo, [el.dataset.custo]: el.value }; $('#custotxt').textContent = textoCusto(custoDe(n)); C.salvar(); }; });
  if ($('#antes')) $('#antes').onchange = e => { t.antes = e.target.checked; C.salvar(); };
}
