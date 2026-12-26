// Telas do parecer técnico: assunto e processo, capítulos (texto, quesitos e fichas), normas e documentos, conclusão e a lista de capítulos do painel.
// As peças comuns das telas vêm do tecnico.js, que também é quem abre estas aqui.
import * as db from './db.js';
import { C, pagina, uma, texto, linhaT, ligarCampos, manter, autoTexto, ligarAuto, escolher, cartao, falta } from './tecnico.js';
import { ESPECIE, especie, CAPITULOS, novoCap, dicaCap, maisCaps, usaProcesso, capVazio, capFichas, numCap, titCap, trocarEspecie, blocosTexto, impresso, textoPuro, fotosCaps, sincronizar, numFoto, GRUPOS_Q, POSICAO, novoQuesito, quesitosPorGrupo, separarQuesitos, objetivoAuto, dicaConc, linhas, numeroProcesso, processoConfere, nomeReferencia, normasSemLista, REF_SUGERIDAS, respondido } from './parecer.js';
import { palavra, idsFoto, porNum, numerarNCs } from './laudo.js';
import { plural } from './analise.js';
import { umaLinha } from './campos.js';
import { caixaRelato } from './caso.js';
import { receberFotos, noTrabalho } from './guarda.js';
import { excluirFotos, botaoArrumar } from './arrumarfotos.js';
import { sairam, voltaram, TEMPO, fotosDaFicha } from './desfazer.js';
import * as Lay from './telalayout.js';

const V = () => C.v(), esc = s => C.esc(s), I = k => C.btnI(k), cheio = s => String(s ?? '').trim() !== '';
const corta = (s, n = 90) => { const t = String(s || '').replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n).replace(/\s+\S*$/, '')}…` : t; };
const palavras = s => (textoPuro(s).match(/\S+/g) || []).length;

export const INFO_PARECER = {
  especiePar: ['Tipo de documento', 'Cada tipo já vem com os capítulos mais comuns, e você pode mudar tudo.\n- Parecer técnico: a sua opinião fundamentada sobre uma dúvida.\n- Parecer do assistente técnico: a análise do laudo do perito para uma das partes.\n- Laudo pericial: só para quem foi nomeado perito pelo juízo ou pelo tribunal arbitral.\n- Laudo de constatação: o estado de um local numa data, sem causa nem solução.\n- Relatório técnico: o registro de uma visita, de uma reunião ou do andamento de um serviço.\n- Quesitos técnicos: perguntas para o perito responder.\nAo trocar o tipo, o que já foi escrito continua.'],
  vistPar: ['Houve vistoria?', 'Quem lê precisa saber se você foi ao local.\n- Sim: informe a data e quem acompanhou. Os equipamentos usados também saem no documento.\n- Não: o documento diz que a análise foi feita só com o que você recebeu. A conclusão precisa respeitar esse limite.'],
  opcionaisPar: ['Opcionais do documento', 'Ligue só o que vai entrar:\n- ART: anexa o PDF do documento de responsabilidade técnica. A lei pede ART em todo serviço de engenharia, e parecer e perícia também são serviços.\n- Croqui: planta com o número de cada ficha no lugar certo. Serve para o documento que tem o capítulo de fichas.\n- Fotos gerais: fachada, entorno e entrada, juntas, antes dos capítulos.\nDá para ligar ou desligar depois, sem perder o que já foi feito.'],
  assuntoPar: ['Assunto', 'Uma frase curta, com o elemento, o problema e o lugar. Ela sai na capa e na identificação.\n- Infiltração no teto do apartamento 82.\n- Fissuras no muro de divisa.\n- Análise do laudo pericial sobre o revestimento da fachada.'],
  objPar: ['Objetivo', 'Diz para que o documento serve. O app escreve um texto inicial com o assunto e o tipo de documento.\nSe você editar, o seu texto passa a valer. Para voltar ao automático, use "Refazer o texto automático".'],
  limPar: ['Limites', 'O que o documento não alcança, e por quê. Escreva um por linha.\n- A laje não foi aberta.\n- O projeto estrutural foi pedido e não chegou.\n- O ensaio não foi autorizado.\nDizer isso protege quem lê e quem assina.'],
  procPar: ['Dados do processo', 'Copie da capa do processo ou da intimação.\n- Número: são 20 dígitos. O app põe os pontos e confere o dígito.\n- Vara e comarca: como aparecem na decisão.\n- Nomes das partes: só o necessário. O documento vai para o processo, que pode ser público.\n- Prazos: anote a intimação na ficha do serviço, em Gestão. O app conta em dias úteis e lembra antes. Confirme a data com o advogado.'],
  capsPar: ['Capítulos', 'O documento é montado com os capítulos desta lista, nesta ordem.\n- Toque em um para escrever e pôr fotos.\n- "Organizar" mostra as setas de ordem e a lixeira.\n- Capítulo vazio não sai no PDF.\nIdentificação, objetivo, normas e encerramento são montados pelo app.'],
  textoPar: ['Como escrever', 'Escreva normalmente. Cada linha é um parágrafo.\n- Subtítulo: a linha vira um subtítulo com número, como 4.1.\n- Lista: um item por linha. A tecla Enter continua a lista.\n- Negrito: escolha o trecho antes de tocar.\n- Citar foto e Citar ficha: escrevem o número certo. Se a ordem mudar, o app corrige o número no texto.\n"Ver como fica" mostra o resultado.\nNo celular, o microfone do teclado escreve o que você fala.'],
  fotosCap: ['Fotos do capítulo', 'As fotos têm uma numeração só no documento inteiro.\n- "Citar no texto" põe o número da foto onde estava o cursor.\n- Junto do texto: a foto sai logo depois do parágrafo que a cita. As que não foram citadas saem no fim do capítulo.\n- No fim: todas saem juntas, depois do texto.\nNa legenda, diga o que a foto mostra, e não o que você concluiu.'],
  quesPar: ['Quesitos', 'Copie cada pergunta como foi escrita. "Colar vários" separa uma lista pela numeração.\n- No laudo pericial, todos precisam de resposta. Se não for possível responder, diga por quê.\n- Pergunta sobre direito, culpa ou valor de indenização: responda que não é matéria técnica.\n- Se a resposta já está em um capítulo, resuma e cite o item.\nA numeração recomeça em cada grupo, como no processo.'],
  quesDoc: ['Como fazer um bom quesito', 'Cada pergunta deve pedir algo que o perito possa conferir.\n- Uma pergunta por vez.\n- Peça a medida, o ponto medido e o instrumento.\n- Peça a norma ou o projeto usado na comparação.\n- Evite pergunta de opinião, de culpa ou de direito.\nEm "Por que perguntar", anote para vocês o que a resposta deve mostrar. Isso só sai no documento se você ligar a opção no fim da lista.'],
  fichasPar: ['Fichas', 'Use uma ficha para cada ponto constatado: foto, local exato, medida e descrição.\nA numeração segue a ordem desta lista. Para citar uma ficha em outro capítulo, use "Citar ficha".\nNo laudo de constatação, descreva só o que se vê: a causa e a solução ficam de fora.'],
  tituloPar: ['Título', 'Diga em poucas palavras o elemento e o que foi visto.\n- Mancha de umidade no teto.\n- Fissura inclinada na parede.\n- Ralo sem caimento.\nEscreva só o que se vê. A causa, quando o documento trata dela, vai na análise.'],
  localPar: ['Local exato', 'Descreva de um jeito que outra pessoa ache o ponto sem você: o cômodo, a parede ou o teto, o canto e a altura.\nExemplo: "banheiro da suíte, parede do box, a 1,20 m do piso".'],
  descPar: ['Descrição', 'Escreva o que você viu e mediu, sem opinião.\nO app começa com o título e o local. Depois que você edita, ele não refaz mais o texto sozinho.'],
  docsPar: ['Documentos analisados', 'Escreva um por linha, com data e folhas quando houver.\n- Laudo pericial, fls. 210 a 245.\n- Projeto de impermeabilização, revisão 2, de 10/03/2024.\nListe só o que você leu. O que foi pedido e não veio entra em "Limites".'],
  refsPar: ['Normas e referências', 'Escreva uma por linha. Se digitar só o número, como NBR 9575, o app completa o título e o ano em vigor.\nEm obra antiga pode valer a edição da época: escreva o ano, como NBR 9575:2003, e o app mantém o seu.\nO app avisa quando uma norma citada no texto não está na lista.'],
  concPar: ['Conclusão', 'É a parte mais lida. Escreva para quem não é engenheiro.\n- Responda primeiro e explique depois.\n- Conclua só o que a análise mostrou.\n- Separe o que é certo do que é provável.\nO app não escreve a conclusão por você.'],
};

// ---------- texto com marcas: barra de botões, lista que continua sozinha e citações ----------
export const htmlTexto = (v, txt) => {
  const vale = new Set([...fotosCaps(v).map(f => numFoto(v, f.id)), ...v.ncs.map(n => numFoto(v, n.id))]);
  const r = s => impresso(s).map(x => { const ruim = (x.r || []).filter(y => !vale.has(y)); return x.c ? `<b class="t">${esc(x.t)}</b>${ruim.length ? ` <b class="ruim">[não existe: ${esc(ruim.join(', '))}]</b>` : ''}` : x.b ? `<b>${esc(x.t)}</b>` : esc(x.t); }).join('');
  return blocosTexto(txt).map(b => (b.h ? `<h3>${esc(b.h)}</h3>` : b.ul ? `<ul class="passos">${b.ul.map(s => `<li>${r(s)}</li>`).join('')}</ul>` : b.ol ? `<ol class="passos" start="${b.de}">${b.ol.map(s => `<li>${r(s)}</li>`).join('')}</ol>` : `<p>${r(b.p)}</p>`)).join('');
};
let cursor = { k: '', a: 0, b: 0 };   // onde a pessoa estava escrevendo: a citação entra ali, mesmo depois de tocar em outra parte da tela
const lugar = (t, k) => { const n = t.value.length; return document.activeElement === t ? [t.selectionStart, t.selectionEnd] : cursor.k === k ? [Math.min(cursor.a, n), Math.min(cursor.b, n)] : [n, n]; };
// troca o trecho de a até b. Com foco, usa a digitação do navegador, para o "desfazer" do teclado continuar funcionando
function trocar(t, a, b, novo, foco = true, ini = a + novo.length, fim = ini) {
  const certo = t.value.slice(0, a) + novo + t.value.slice(b);
  if (foco) { t.focus({ preventScroll: true }); t.setSelectionRange(a, b); try { document.execCommand(novo ? 'insertText' : 'delete', false, novo); } catch { /* sem esse recurso */ } }
  if (t.value !== certo) { t.value = certo; t.dispatchEvent(new Event('input', { bubbles: true })); }
  if (foco) t.setSelectionRange(ini, fim); cursor = { k: t.dataset.tx, a: ini, b: fim };
}
const linhaDe = (s, a, b) => { const i = s.lastIndexOf('\n', a - 1) + 1; let j = s.indexOf('\n', b); if (j < 0) j = s.length; return [i, j]; };
const BOTOES = {
  h: t => { const [i, j] = linhaDe(t.value, t.selectionStart, t.selectionStart), l = t.value.slice(i, j); trocar(t, i, j, /^#+\s/.test(l) ? l.replace(/^#+\s+/, '') : `## ${l.replace(/^([-•*]|\d+[.)])\s+/, '')}`); },
  ul: t => { const [i, j] = linhaDe(t.value, t.selectionStart, t.selectionEnd), ls = t.value.slice(i, j).split('\n'), tem = ls.every(l => !l.trim() || /^[-•*]\s/.test(l)) && ls.some(l => l.trim()); trocar(t, i, j, ls.map(l => (tem ? l.replace(/^[-•*]\s+/, '') : l.trim() || ls.length === 1 ? `- ${l.replace(/^([-•*]|\d+[.)]|#+)\s+/, '')}` : l)).join('\n')); },
  b: t => {
    let [a, b] = [t.selectionStart, t.selectionEnd]; const s = t.value;
    if (a === b) { while (a > 0 && /\S/.test(s[a - 1])) a--; while (b < s.length && /\S/.test(s[b])) b++; }
    while (a < b && /\s/.test(s[a])) a++; while (b > a && /\s/.test(s[b - 1])) b--;
    if (a === b) return C.toast('Escolha o trecho que vai ficar em negrito.'); const m = s.slice(a, b); if (m.includes('\n')) return C.toast('Escolha um trecho dentro de um parágrafo só.');
    const x = /^\*\*(.+)\*\*$/.exec(m); if (x) return trocar(t, a, b, x[1]);
    if (s.slice(a - 2, a) === '**' && s.slice(b, b + 2) === '**') return trocar(t, a - 2, b + 2, m); trocar(t, a, b, `**${m.replace(/\*\*/g, '')}**`);
  },
};
// espaço antes e depois da citação, só onde falta
const citar = (t, r, foco = true) => { const [a, b] = lugar(t, t.dataset.tx), s = t.value, x = `${a && !/[\s(]/.test(s[a - 1]) ? ' ' : ''}[${r}]${b < s.length && !/[\s.,;:)!?]/.test(s[b]) ? ' ' : ''}`; trocar(t, a, b, x, foco); };
function escolherFoto(t) {
  const v = V(), l = fotosCaps(v); if (!l.length) return C.toast('Ainda não há foto nos capítulos. Ponha a foto no capítulo e depois cite.', 4000);
  const [a, b] = lugar(t, t.dataset.tx); cursor = { k: t.dataset.tx, a, b };
  const m = C.modal(`<h2>Citar qual foto?</h2><div class="arr-g">${l.map((f, i) => `<button type="button" class="arr-f" data-cf="Foto ${i + 1}" aria-label="Foto ${i + 1}${f.leg ? `, ${esc(f.leg)}` : ''}"><img data-foto="${esc(f.vis || f.enqId || f.id)}" alt=""><b>${i + 1}</b><small>${esc(f.leg || '')}</small></button>`).join('')}</div>`, [{ t: 'Fechar', f: () => {} }]);
  m.querySelectorAll('[data-foto]').forEach(im => C.urlFoto(im.dataset.foto).then(u => { im.src = u; }));
  m.querySelectorAll('[data-cf]').forEach(x => { x.onclick = () => { m.remove(); citar(t, x.dataset.cf); }; });
}
function escolherFicha(t) {
  const v = V(), nums = numerarNCs(v); if (!v.ncs.length) return C.toast(`Ainda não há ficha. ${capFichas(v) ? 'Crie a primeira' : 'Para usar, acrescente'} ${capFichas(v) ? `no capítulo "${titCap(capFichas(v))}"` : 'o capítulo "O que foi constatado"'}.`, 4000);
  const [a, b] = lugar(t, t.dataset.tx); cursor = { k: t.dataset.tx, a, b };
  escolher({ titulo: 'Citar qual ficha?', lista: [...v.ncs].sort(porNum(nums)).map(n => ({ id: nums[n.id], t: `${nums[n.id]} · ${n.titulo || 'sem título'}`, d: n.local })), f: r => citar(t, r) });
}
// campo de texto grande com a barra. k: nome do campo, usado para lembrar onde estava o cursor. curta: só as citações
const areaTexto = (k, valor, ph, rot, { curta = false, rows = 12 } = {}) => `<div class="tx"${curta ? '' : ' data-alvo="txt"'}><div class="tx-b" role="toolbar" aria-label="Formatar o texto">${curta ? '' : '<button type="button" data-tb="h">Subtítulo</button><button type="button" data-tb="ul">Lista</button><button type="button" data-tb="b"><b>Negrito</b></button>'}<button type="button" data-tb="f">Citar foto</button><button type="button" data-tb="n">Citar ficha</button>${curta ? '' : `<button type="button" data-tb="v">Ver como fica</button>${I('textoPar')}`}</div>
  <textarea class="tx-t${curta ? ' peq' : ''}" data-tx="${k}" rows="${rows}" aria-label="${esc(rot)}" placeholder="${esc(ph)}">${esc(valor)}</textarea></div>`;
function ligarTexto(k, grava) {
  const t = C.app.querySelector(`[data-tx="${CSS.escape(k)}"]`); if (!t) return;
  t.addEventListener('input', () => { grava(t.value); C.salvar(); });
  t.addEventListener('blur', () => { cursor = { k, a: t.selectionStart, b: t.selectionEnd }; });
  // Enter dentro de uma lista: o próximo item já começa; Enter num item vazio termina a lista
  t.addEventListener('beforeinput', e => {
    if (!/^insert(LineBreak|Paragraph)$/.test(e.inputType) || !e.cancelable || t.selectionStart !== t.selectionEnd) return;
    const a = t.selectionStart, [i, j] = linhaDe(t.value, a, a), m = /^([-•*]|(\d+)([.)]))\s+(.*)$/.exec(t.value.slice(i, j)); if (!m || a < i + m[0].length - m[4].length) return;
    e.preventDefault(); if (!m[4].trim()) return trocar(t, i, j, ''); trocar(t, a, a, `\n${m[2] ? `${+m[2] + 1}${m[3]}` : m[1]} `);
  });
  t.closest('.tx').querySelectorAll('[data-tb]').forEach(b => {
    b.addEventListener('mousedown', e => e.preventDefault());   // o cursor continua no texto
    b.onclick = () => {
      const x = b.dataset.tb; if (x === 'f') return escolherFoto(t); if (x === 'n') return escolherFicha(t);
      if (x === 'v') return C.modal(`<h2>Como fica</h2><div class="tx-v">${htmlTexto(V(), t.value) || '<p class="vazio">Nada escrito ainda.</p>'}</div>`, [{ t: 'Fechar', prim: true, f: () => {} }]);
      if (document.activeElement !== t) { const [a, c] = lugar(t, k); t.focus({ preventScroll: true }); t.setSelectionRange(a, c); } BOTOES[x](t);
    };
  });
}

// ---------- assunto, objetivo e processo ----------
function telaAssunto() {
  const v = V(), P = v.parecer, de = manter(telaAssunto), jud = usaProcesso(v), D = palavra(v), ruim = processoConfere(P.proc.num) === false;
  const proc = `${linhaT('Número do processo', 'parecer.proc.num', '0000000-00.0000.0.00.0000', 'inputmode="numeric" type="text"')}<p class="mini ruim" id="nproc" ${ruim ? '' : 'hidden'}>O dígito não confere: compare o número com o da capa do processo.</p>
    ${linhaT('Vara e comarca, ou câmara arbitral', 'parecer.proc.vara', 'ex.: 3ª Vara Cível de Praia Grande/SP')}
    ${linhaT('Autor ou requerente', 'parecer.proc.autor')}${linhaT('Réu ou requerido', 'parecer.proc.reu')}
    ${P.doc === 'per' ? '' : `${linhaT('Parte para quem vocês trabalham', 'parecer.proc.parte', 'ex.: réu, Condomínio Edifício Exemplo')}${linhaT('Perito do juízo', 'parecer.proc.perito')}`}
    ${P.doc === 'ass' ? linhaT('Laudo analisado (data e folhas)', 'parecer.proc.laudo', 'ex.: laudo de 12/03/2027, fls. 210 a 245') : ''}`;
  pagina('Assunto e objetivo', `${caixaRelato(v)}
    ${linhaT(`Assunto ${I('assuntoPar')}`, 'parecer.assunto', 'ex.: infiltração no teto do apartamento 82')}
    ${jud ? `<h2>Processo ${I('procPar')}</h2>${proc}` : `<details class="cfg abre"><summary>Este ${D} é para um processo judicial ou arbitral?</summary><div class="form"><p class="mini rot"><span>Preencha só se houver ação ou arbitragem</span> ${I('procPar')}</p>${proc}</div></details>`}
    ${autoTexto('Objetivo', 'parecer.obj', [objetivoAuto(v)], 'objPar', 5)}
    <h2>Limites ${I('limPar')}</h2>
    ${texto(P.vist === 'nao' ? 'Um por linha. A falta de vistoria já entra sozinha' : 'Um por linha', 'parecer.lim', 'ex.: a laje não foi aberta', 4)}`, '', 'Continuar para os capítulos ›');
  ligarCampos(de); ligarAuto('parecer.obj', de);
  C.app.querySelectorAll('[data-c^="parecer."]').forEach(el => el.addEventListener('input', () => { if (!cheio(P.obj)) C.$('#autotxt').value = objetivoAuto(v); }));   // o objetivo automático acompanha o que se digita
  const n = C.app.querySelector('[data-c="parecer.proc.num"]');
  n.addEventListener('change', () => { const x = numeroProcesso(n.value); if (x !== n.value) { n.value = P.proc.num = x; C.salvar(); } C.$('#nproc').hidden = processoConfere(x) !== false; });
}

// ---------- normas e documentos ----------
function telaRefs() {
  const v = V(), P = v.parecer, de = manter(telaRefs), fora = normasSemLista(v), jud = usaProcesso(v), tem = linhas(P.refs).map(nomeReferencia);
  const sug = REF_SUGERIDAS.filter(([, so]) => !so || jud).map(([t]) => t).filter(t => !tem.includes(nomeReferencia(t)));
  const por = t => { P.refs = [...linhas(P.refs), t].join('\n'); C.salvar(); de(); };
  pagina('Normas e documentos', `
    <h2 data-alvo="docs">Documentos analisados ${I('docsPar')}</h2>
    ${texto('Um por linha', 'parecer.docs', 'ex.: Laudo pericial, fls. 210 a 245', 6)}
    <h2 data-alvo="refs">Normas e referências ${I('refsPar')}</h2>
    ${fora.length ? `<div class="aviso">Citadas no texto e fora da lista: ${fora.map(t => `<button class="btn mini-btn" data-ref="${esc(t)}">+ ${esc(t)}</button>`).join(' ')}</div>` : ''}
    ${texto('Uma por linha', 'parecer.refs', 'ex.: NBR 9575', 6)}
    ${sug.length ? `<div class="chips">${sug.map(t => `<button class="chip" data-ref="${esc(t)}">+ ${esc(t)}</button>`).join('')}</div>` : ''}
    <div id="reflista"></div>`);
  ligarCampos(de);
  const lista = () => { const l = linhas(P.refs).map(nomeReferencia); C.$('#reflista').innerHTML = l.length ? `<p class="mini"><b>Como sai:</b></p><ul class="passos mini">${l.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''; };
  C.app.querySelector('[data-c="parecer.refs"]').addEventListener('input', lista); lista();
  C.app.querySelectorAll('[data-ref]').forEach(b => { b.onclick = () => por(b.dataset.ref); });
}

// ---------- conclusão ----------
function telaConc() {
  const v = V(), P = v.parecer; if (sincronizar(v)) C.salvar();
  pagina('Conclusão', `<div class="como-marcar"><span>${esc(dicaConc(v))}</span>${I('concPar')}</div>${areaTexto('conc', P.conc, 'Escreva a conclusão', 'Conclusão')}`);
  ligarTexto('conc', s => { P.conc = s; });
}

// ---------- capítulo ----------

const proximo = (v, c) => v.parecer.caps[v.parecer.caps.indexOf(c) + 1];
const depoisDe = (v, c) => { const p = proximo(v, c); return p ? `<a class="btn sec" href="#/v/${v.id}/cap/${p.id}">Próximo capítulo: ${esc(titCap(p))} ›</a>` : ESPECIE[v.parecer.doc].conc ? `<a class="btn sec" href="#/v/${v.id}/conc">Ir para a conclusão ›</a>` : `<a class="btn sec" href="#/v/${v.id}/refs">Ir para normas e documentos ›</a>`; };
function telaCap(id, alvo) {
  const v = V(), c = v.parecer.caps.find(x => x.id === id); if (!c) { location.replace(`#/v/${v.id}`); return; }
  if (sincronizar(v)) C.salvar(); const de = manter(() => telaCap(id));
  const tit = `<label class="fld"><span>Título do capítulo</span>${umaLinha(c.t, `data-ct placeholder="${esc(CAPITULOS[c.m]?.[0] || 'ex.: Medições no telhado')}"`)}</label>`, topoCap = `Capítulo ${numCap(v, c)}`;
  if (c.k === 'ques') return telaQues(c, tit, topoCap, de, alvo);
  if (c.k === 'fichas') return telaFichas(c, tit, topoCap, de);
  const k = `cap-${c.id}`;
  pagina(topoCap, `${tit}<p class="mini">${esc(dicaCap(c))}</p>
    ${areaTexto(k, c.txt, 'Escreva aqui', `Texto do capítulo ${titCap(c)}`)}
    <h2 data-alvo="fotos">Fotos <small>${c.fotos.length}</small> ${I('fotosCap')}</h2>
    <div class="fotos">${c.fotos.map((f, i) => { const r = numFoto(v, f.id); return C.figFoto(f, i, 'Legenda: o que a foto mostra', r, 'c', `<div class="cita"><b>${r}</b><button type="button" class="btn link" data-cita="${r}">Citar no texto</button></div>`); }).join('')}</div>
    ${botaoArrumar(C, k, c.fotos.length)}
    <div class="linha2 bts"><label class="btn sec">Tirar foto<input type="file" accept="image/*" capture="environment" id="ccam" hidden></label><label class="btn sec">Da galeria<input type="file" accept="image/*" multiple id="cgal" hidden></label></div>
    ${c.fotos.length ? `${uma('Onde as fotos saem', `parecer.caps.${v.parecer.caps.indexOf(c)}.fpos`, [['', 'Junto do texto que cita'], ['fim', 'No fim do capítulo']])}` : ''}
    ${c.fotos.length > 1 ? Lay.escolherGrade(c.lay, I('lay')) : ''}
    ${depoisDe(v, c)}`, '', 'Voltar para a lista ›');
  const { app, $ } = C, lista = x => x.parecer?.caps.find(y => y.id === id)?.fotos;
  ligarTitulo(c); ligarTexto(k, s => { c.txt = s; }); if (c.fotos.length) ligarCampos(de);
  app.querySelectorAll('[data-foto]').forEach(im => C.urlFoto(im.dataset.foto).then(u => { im.src = u; }));
  app.querySelectorAll('[data-cleg]').forEach(el => { el.oninput = () => { c.fotos[el.dataset.cleg].leg = el.value; C.salvar(); }; });
  app.querySelectorAll('[data-cxf]').forEach(b => { b.onclick = () => { const f = c.fotos[+b.dataset.cxf], r = numFoto(v, f.id); C.confirmar(textoComeca(v, r) ? `Excluir a ${r}? Ela é citada no texto.` : `Excluir a ${r}?`, 'Excluir', () => excluirFotos(C, lista, [f.id], de)); }; });
  C.ligarFotos(c.fotos, de, 'c'); Lay.ligarGrade(C, x => { c.lay = x; C.salvar(); });
  const t = app.querySelector(`[data-tx="${CSS.escape(k)}"]`);
  app.querySelectorAll('[data-cita]').forEach(b => { b.addEventListener('mousedown', e => e.preventDefault()); b.onclick = () => { const [a] = lugar(t, k); citar(t, b.dataset.cita, false); const p = t.value.slice(0, a).trim().split('\n').pop(); C.toast(`${b.dataset.cita} citada ${p ? `depois de "…${p.slice(-28)}"` : 'no começo do texto'}.`, 3500); }; });
  const poe = (files, cam) => receberFotos(files, lista, de, 2000, cam);
  $('#ccam').onchange = e => poe(e.target.files, true); $('#cgal').onchange = e => poe(e.target.files, false);
}
const textoComeca = (v, r) => [...v.parecer.caps.map(c => c.txt), v.parecer.conc, ...v.parecer.ques.flatMap(q => [q.r, q.rp])].some(s => String(s || '').includes(`[${r}]`));
const ligarTitulo = c => { const t = C.app.querySelector('[data-ct]'); t.addEventListener('input', () => { c.t = t.value; C.salvar(); }); };

// ---------- capítulo de quesitos ----------
let aberto = '';   // quesito aberto
const nomesDe = v => { const jud = usaProcesso(v), usados = new Set(v.parecer.ques.map(q => q.de)); return Object.entries(GRUPOS_Q).filter(([k]) => usados.has(k) || (jud ? k !== 'contr' : k === 'contr')).map(([k, [t]]) => [k, t]); };
function telaQues(c, tit, topoCap, de, alvo) {
  const v = V(), P = v.parecer, doc = P.doc, gs = quesitosPorGrupo(v), nomes = nomesDe(v); if (alvo) aberto = alvo;
  const um = ({ q, n }, l) => {
    const i = P.ques.indexOf(q), b = `parecer.ques.${i}`, ok = respondido(v, q);
    return `<details class="tec-sec" data-qid="${q.id}" data-alvo="${q.id}" ${aberto === q.id ? 'open' : ''}><summary><i class="${ok ? 'p-v' : 'p-a'}"></i><span><b>${n}. ${esc(corta(q.p) || 'Quesito sem texto')}</b><small>${doc === 'que' ? (cheio(q.mt) ? 'com o motivo anotado' : 'sem o motivo anotado') : ok ? esc(corta(textoPuro(q.r), 60)) : falta('sem resposta')}</small></span><em>›</em></summary><div class="form">
      ${nomes.length > 1 && doc !== 'que' ? uma('Quem perguntou', `${b}.de`, nomes) : ''}
      ${texto('Quesito', `${b}.p`, 'Copie a pergunta como foi escrita', 3)}
      ${doc === 'ass' ? `${texto('O que o perito respondeu', `${b}.rp`, 'ex.: afirma que a infiltração vem do rejunte (fls. 228)', 2)}${uma('Posição do assistente técnico', `${b}.ps`, Object.entries(POSICAO))}` : ''}
      ${doc === 'que' ? texto('Por que perguntar (anotação de vocês)', `${b}.mt`, 'ex.: a resposta mostra se o caimento foi medido', 2) : `<div class="fld"><span>${doc === 'ass' ? 'Comentário do assistente técnico' : 'Resposta'}</span>${areaTexto(`q-${q.id}`, q.r, 'Responda de forma direta e cite o item, a foto ou a medida', `Resposta do quesito ${n}`, { curta: true, rows: 5 })}</div>`}
      <div class="q-bts"><button type="button" class="btn sec" data-qs="${i}" ${l[0].q === q ? 'disabled' : ''} aria-label="Subir o quesito ${n}">▲</button><button type="button" class="btn sec" data-qd="${i}" ${l.at(-1).q === q ? 'disabled' : ''} aria-label="Descer o quesito ${n}">▼</button><button type="button" class="btn link" data-qx="${i}">Excluir este quesito</button></div></div></details>`;
  };
  pagina(topoCap, `${tit}
    <div class="como-marcar"><span>${doc === 'que' ? 'Perguntas que o perito possa conferir no local, por medição ou por documento' : 'Copie as perguntas e responda uma a uma'}</span>${I(doc === 'que' ? 'quesDoc' : 'quesPar')}</div>
    ${gs.map(g => `${g.t && (gs.length > 1 || g.k !== 'contr') ? `<h2>${g.t} <small>${g.l.length}</small></h2>` : ''}<div class="tec-secs">${g.l.map(x => um(x, g.l)).join('')}</div>`).join('') || '<p class="vazio">Nenhum quesito ainda.</p>'}
    <div class="linha2 bts"><button class="btn sec" id="qmais">+ Um quesito</button><button class="btn sec" id="qcola">Colar vários</button></div>
    ${doc === 'que' && P.ques.length ? `<label class="chave"><span><b>Imprimir o motivo de cada quesito</b><small>Desligado, a anotação fica só no app. O documento vai para o processo, e a outra parte também lê</small></span><input type="checkbox" role="switch" id="qmot" ${P.mot ? 'checked' : ''}><i></i></label>` : ''}
    ${depoisDe(v, c)}`, '', 'Voltar para a lista ›');
  const { app, $ } = C; ligarTitulo(c); ligarCampos(de);
  app.querySelectorAll('[data-qid]').forEach(d => {
    const q = P.ques.find(x => x.id === d.dataset.qid); d.addEventListener('toggle', () => { if (d.open) aberto = q.id; else if (aberto === q.id) aberto = ''; });
    ligarTexto(`q-${q.id}`, s => { q.r = s; });
    d.addEventListener('input', () => { const ok = respondido(v, q); d.querySelector('summary i').className = ok ? 'p-v' : 'p-a'; });
  });
  $('#qmais').onclick = () => { const q = novoQuesito(v); P.ques.push(q); aberto = q.id; C.salvar(); telaCap(c.id, q.id); app.querySelector(`[data-qid="${q.id}"] textarea`)?.focus(); };
  $('#qcola').onclick = () => colar(nomes, de);
  if ($('#qmot')) $('#qmot').onchange = e => { P.mot = e.target.checked; C.salvar(); };
  // sobe ou desce dentro do grupo de quem perguntou
  const mover = (i, d) => { const q = P.ques[i], l = quesitosPorGrupo(v).find(g => g.l.some(x => x.q === q)).l.map(x => x.q), o = l[l.indexOf(q) + d]; if (!o) return; const j = P.ques.indexOf(o); [P.ques[i], P.ques[j]] = [P.ques[j], P.ques[i]]; C.salvar(); de(); };
  app.querySelectorAll('[data-qs]').forEach(b => { b.onclick = () => mover(+b.dataset.qs, -1); }); app.querySelectorAll('[data-qd]').forEach(b => { b.onclick = () => mover(+b.dataset.qd, 1); });
  app.querySelectorAll('[data-qx]').forEach(b => { b.onclick = () => {
    const i = +b.dataset.qx, q = P.ques[i], id0 = v.id, tirar = () => { P.ques.splice(i, 1); C.salvar(); de(); C.toast('Quesito excluído.', TEMPO, { t: 'Desfazer', f: async () => { await noTrabalho(id0, w => { if (!w.parecer || w.parecer.ques.some(x => x.id === q.id)) return false; w.parecer.ques.splice(Math.min(i, w.parecer.ques.length), 0, q); }); C.rota(); } }); };
    if (cheio(q.p) || cheio(q.r) || cheio(q.rp)) C.confirmar('Excluir este quesito?', 'Excluir', tirar); else tirar();
  }; });
}
function colar(nomes, de) {
  const v = V(), P = v.parecer; let g = P.ques.at(-1)?.de || nomes[0]?.[0] || 'contr'; if (P.ques.length && nomes.length > 1) g = nomes.find(([k]) => !P.ques.some(q => q.de === k))?.[0] || g;
  const m = C.modal(`<h2>Colar vários quesitos</h2><div class="form">${nomes.length > 1 && P.doc !== 'que' ? `<div class="fld"><span>Quem perguntou</span><div class="chips">${nomes.map(([k, t]) => `<button type="button" class="chip ${k === g ? 'on' : ''}" data-cg="${k}">${t}</button>`).join('')}</div></div>` : ''}
    <label class="fld"><span>Cole a lista, com a numeração</span><textarea id="qtxt" rows="9" placeholder="1. Qual é a origem da infiltração?&#10;2. O caimento do piso do box foi medido?"></textarea></label><div id="qprev" class="mini" role="status"></div></div>`, [{ t: 'Cancelar', f: () => {} }, { t: 'Acrescentar', prim: true, f: () => {
    const l = separarQuesitos(m.querySelector('#qtxt').value); if (!l.length) return C.toast('Nenhum quesito encontrado no texto colado.');
    P.ques.push(...l.map(p => novoQuesito(v, p, g))); C.salvar(); de(); C.toast(`${plural(l.length, 'quesito acrescentado', 'quesitos acrescentados')}.`);
  } }]);
  m.onclick = null; m.querySelectorAll('[data-cg]').forEach(b => { b.onclick = () => { g = b.dataset.cg; m.querySelectorAll('[data-cg]').forEach(x => x.classList.toggle('on', x === b)); }; });
  m.querySelector('#qtxt').oninput = e => { const l = separarQuesitos(e.target.value); m.querySelector('#qprev').innerHTML = l.length ? `<p><b>${plural(l.length, 'quesito', 'quesitos')}.</b> Confira se a divisão está certa:</p><ol class="passos">${l.map(x => `<li>${esc(corta(x, 110))}</li>`).join('')}</ol>` : ''; };
  m.querySelector('#qtxt').focus();
}

// ---------- capítulo de fichas ----------
// as fichas ficam num local só, que não aparece nas telas nem no documento: o lugar de cada uma é escrito em "Local exato"
export const localFichas = v => { let g = v.ambientes.find(a => a.tipo === 'G'); if (!g) { g = { id: db.uid(), nome: 'Geral', sigla: 'GERAL', tipo: 'G', itens: {}, extras: [] }; v.ambientes.push(g); } return g; };
export const novaFicha = v => { const g = localFichas(v), n = C.novaNC(g, 'par-ficha'); g.itens['par-ficha'] = { s: 'NC' }; C.salvar(); return n; };
function telaFichas(c, tit, topoCap, de) {
  const v = V(), nums = numerarNCs(v), l = [...v.ncs].sort(porNum(nums)), k = `cap-${c.id}`;
  pagina(topoCap, `${tit}
    <div class="como-marcar"><span>Uma ficha para cada ponto: foto, local, medida e descrição</span>${I('fichasPar')}</div>
    <button class="btn prim" id="fmais">+ Nova ficha</button>
    <div class="lista">${l.map((n, i) => `<div class="amb-row"><a class="cartao fino" href="#/v/${v.id}/nc/${n.id}"><b>${nums[n.id]} · ${esc(n.titulo || 'sem título')}</b><span>${[esc(n.local), plural(n.fotos.length, 'foto', 'fotos')].filter(Boolean).join(' · ')}</span></a>${l.length > 1 ? `<div class="ordem"><button data-fs="${i}" ${i ? '' : 'disabled'} aria-label="Subir a ${nums[n.id]}">▲</button><button data-fd="${i}" ${i < l.length - 1 ? '' : 'disabled'} aria-label="Descer a ${nums[n.id]}">▼</button></div>` : ''}</div>`).join('') || '<p class="vazio">Nenhuma ficha ainda.</p>'}</div>
    <details class="cfg abre" ${cheio(c.txt) ? 'open' : ''}><summary>Texto antes das fichas (opcional)</summary>${areaTexto(k, c.txt, 'ex.: As fichas seguem o percurso da vistoria, da entrada para os fundos.', 'Texto antes das fichas', { rows: 5 })}</details>
    ${depoisDe(v, c)}`, '', 'Voltar para a lista ›');
  const { app, $ } = C; ligarTitulo(c); ligarTexto(k, s => { c.txt = s; });
  $('#fmais').onclick = () => { const n = novaFicha(v); location.hash = `#/v/${v.id}/nc/${n.id}`; };
  const mover = (i, d) => { const o = [...l]; [o[i], o[i + d]] = [o[i + d], o[i]]; o.forEach((n, j) => { n.ord = j + 1; }); C.salvar(); de(); };
  app.querySelectorAll('[data-fs]').forEach(b => { b.onclick = () => mover(+b.dataset.fs, -1); }); app.querySelectorAll('[data-fd]').forEach(b => { b.onclick = () => mover(+b.dataset.fd, 1); });
}
export const voltaFicha = v => { const c = capFichas(v); return `#/v/${v.id}${c ? `/cap/${c.id}` : ''}`; };

// ---------- painel ----------
let organizando = false;
const resumoCap = (v, c) => {
  if (c.k === 'ques') { const n = v.parecer.ques.length, r = v.parecer.ques.filter(q => respondido(v, q)).length; return !n ? falta('nenhum quesito') : v.parecer.doc === 'que' ? plural(n, 'quesito', 'quesitos') : `${plural(n, 'quesito', 'quesitos')} · ${r === n ? 'todos respondidos' : falta(`${n - r} sem resposta`)}`; }
  const f = c.fotos.length ? plural(c.fotos.length, 'foto', 'fotos') : '';
  if (c.k === 'fichas') return v.ncs.length ? plural(v.ncs.length, 'ficha', 'fichas') : falta('nenhuma ficha');
  return [cheio(c.txt) ? plural(palavras(c.txt), 'palavra', 'palavras') : falta('sem texto'), f].filter(Boolean).join(' · ');
};
export function cartoesAntes() {
  const v = V(), P = v.parecer;
  return cartao('assunto', 'Assunto e objetivo', [cheio(P.assunto) ? esc(corta(P.assunto, 110)) : falta('escrever o assunto'), especie(v).jud || cheio(P.proc.num) ? (cheio(P.proc.num) ? `processo ${esc(P.proc.num)}` : falta('número do processo')) : ''].filter(Boolean).join(' · '));
}
export function blocoPainel() {
  const v = V(), P = v.parecer, E = especie(v), nd = linhas(P.docs).length, nr = linhas(P.refs).length, fora = normasSemLista(v).length; sincronizar(v);
  return `<h2>Capítulos <small>na ordem do documento</small> ${I('capsPar')}${P.caps.length > 1 ? `<button class="btn link org" id="organiza" aria-pressed="${organizando}">${organizando ? 'Pronto' : 'Organizar'}</button>` : ''}</h2>
    <div class="lista grade">${P.caps.map((c, i) => `<div class="amb-row"><a class="cartao amb" href="#/v/${v.id}/cap/${c.id}"><b><span class="sigla">${capVazio(v, c) ? '–' : numCap(v, c)}</span> ${esc(titCap(c))}</b><span class="mini">${resumoCap(v, c)}</span></a>${organizando ? `<div class="ordem"><button data-csobe="${i}" ${i ? '' : 'disabled'} aria-label="Subir ${esc(titCap(c))}">▲</button><button data-cdesce="${i}" ${i < P.caps.length - 1 ? '' : 'disabled'} aria-label="Descer ${esc(titCap(c))}">▼</button></div><button class="rem" data-crem="${c.id}" aria-label="Remover ${esc(titCap(c))}" title="Remover do ${palavra(v)}">🗑</button>` : ''}</div>`).join('') || '<p class="vazio">Nenhum capítulo.</p>'}</div>
    <button class="btn sec larga" id="addcap">+ Acrescentar capítulo</button>
    <h2>Fechamento</h2><div class="lista grade">
    ${E.conc ? cartao('conc', 'Conclusão', cheio(P.conc) ? plural(palavras(P.conc), 'palavra', 'palavras') : E.conc === 'r' ? falta('escrever') : 'opcional') : ''}
    ${cartao('refs', 'Normas e documentos', `${nd || nr ? [nd && plural(nd, 'documento', 'documentos'), nr && plural(nr, 'norma ou referência', 'normas e referências')].filter(Boolean).join(' · ') : 'o que foi lido e as normas citadas'}${fora ? ` · ${falta(fora > 1 ? `${fora} normas fora da lista` : '1 norma fora da lista')}` : ''}`)}</div>`;
}
export function ligarPainel(refazer) {
  const v = V(), P = v.parecer, { app, $ } = C, de = manter(refazer);
  if ($('#organiza')) $('#organiza').onclick = () => { organizando = !organizando; de(); $('#organiza')?.focus({ preventScroll: true }); };
  const mover = (i, d) => { [P.caps[i], P.caps[i + d]] = [P.caps[i + d], P.caps[i]]; C.salvar(); de(); };
  app.querySelectorAll('[data-csobe]').forEach(b => { b.onclick = () => mover(+b.dataset.csobe, -1); }); app.querySelectorAll('[data-cdesce]').forEach(b => { b.onclick = () => mover(+b.dataset.cdesce, 1); });
  app.querySelectorAll('[data-crem]').forEach(b => { b.onclick = () => remover(P.caps.find(c => c.id === b.dataset.crem), de); });
  $('#addcap').onclick = () => escolher({ titulo: 'Acrescentar capítulo', lista: [{ id: '-', t: 'Outro capítulo', d: 'Você escreve o título' }, ...maisCaps(v).map(([m, t]) => ({ id: m, t, d: m === 'ques' ? 'Perguntas e respostas, numeradas' : m === 'fic' ? 'Uma ficha para cada ponto, com foto e medida' : CAPITULOS[m][2] }))], f: m => {
    const c = novoCap(m === '-' ? '' : m); P.caps.push(c); C.salvar(); location.hash = `#/v/${v.id}/cap/${c.id}`;
  } });
}
// tira o capítulo com o que está nele. O aviso traz "Desfazer"
function remover(c, de) {
  const v = V(), id0 = v.id, P = v.parecer, i = P.caps.indexOf(c), qs = c.k === 'ques' ? P.ques : [], ns = c.k === 'fichas' ? v.ncs : [], g = localFichas(v), rf = g.itens['par-ficha'];
  const tirar = () => {
    P.caps.splice(i, 1); if (qs.length) P.ques = []; if (ns.length) { v.ncs = []; delete g.itens['par-ficha']; }
    const k = sairam(id0, [...c.fotos.flatMap(idsFoto), ...ns.flatMap(fotosDaFicha)]); C.salvar(); de();
    C.toast(`"${titCap(c)}" saiu do ${palavra(v)}.`, TEMPO, { t: 'Desfazer', f: async () => {
      voltaram(k); await noTrabalho(id0, w => { if (!w.parecer || w.parecer.caps.some(x => x.id === c.id)) return false; w.parecer.caps.splice(Math.min(i, w.parecer.caps.length), 0, c); if (qs.length) w.parecer.ques = [...qs, ...w.parecer.ques]; if (ns.length) { w.ncs = [...ns, ...w.ncs]; localFichas(w).itens['par-ficha'] = rf; } }); C.rota();
    } });
  };
  if (capVazio(v, c)) return tirar();
  C.confirmar(`Remover "${titCap(c)}" do ${palavra(v)}, com ${qs.length ? plural(qs.length, 'quesito', 'quesitos') : ns.length ? `${plural(ns.length, 'ficha', 'fichas')} e as fotos` : c.fotos.length ? 'o texto e as fotos' : 'o texto'}?`, 'Remover', tirar);
}

// ---------- escolha do tipo ----------
// criar: janela que aparece ao escolher "Parecer técnico" em "Novo trabalho"
// antes: os que combinam com o serviço de onde se veio, na ordem; eles sobem na lista
export function escolherEspecie(criar, antes = []) {
  const ordem = [...antes, ...Object.keys(ESPECIE).filter(k => !antes.includes(k))].map(k => [k, ESPECIE[k]]);
  const m = C.modal(`<h2>Qual documento?</h2><div class="esc-l">${ordem.map(([k, e]) => `<button class="btn sec" data-ep="${k}">${esc(e.t)}<small>${esc(e.d)}</small></button>`).join('')}</div>`, [{ t: 'Cancelar', f: () => {} }]);
  m.querySelectorAll('[data-ep]').forEach(b => { b.onclick = () => { m.remove(); criar(b.dataset.ep); }; });
}
export const chipsEspecie = v => `<div class="fld" id="especie"><span class="rot">Tipo de documento ${I('especiePar')}</span><div class="chips">${Object.entries(ESPECIE).map(([k, e]) => `<button class="chip ${v.parecer.doc === k ? 'on' : ''}" data-ep="${k}">${esc(e.t)}</button>`).join('')}</div></div>`;
export function ligarEspecie(refazer) {
  const v = V(); C.app.querySelectorAll('#especie [data-ep]').forEach(b => { b.onclick = () => { if (v.parecer.doc === b.dataset.ep) return; const antes = v.parecer.caps.map(titCap).join(), n = v.parecer.caps.filter(c => !capVazio(v, c)).length; trocarEspecie(v, b.dataset.ep); C.salvar(); refazer(); if (v.parecer.caps.map(titCap).join() !== antes) C.toast(`Capítulos ajustados para ${ESPECIE[b.dataset.ep].t.toLowerCase()}.${n ? ' O que você escreveu continua.' : ''}`, 4000); }; });
}

export const TELAS_PARECER = { assunto: telaAssunto, refs: telaRefs, conc: telaConc, cap: telaCap };
