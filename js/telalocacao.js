// Telas da vistoria de locação: a fase, as partes e o contrato (em Dados), o que se faz em cada local (fotos lado a lado, acabamentos e móveis),
// chaves, medidores e capacidade, a comparação com a entrada e a conclusão com a ciência das partes.
// As regras ficam em locacao.js. As peças comuns das telas vêm do tecnico.js, que também é quem abre estas aqui.
import * as db from './db.js';
import { C, pagina, uma, linhaT, ligarCampos, manter, autoTexto, ligarAuto, cartao, falta, escolher, perfil } from './tecnico.js';
import { ehLoc, ehSaida, comEntradaFora, FASES_LOC, ESTADOS, MUDOU, AUTORIZ, BENS_R, CHAVES, MOVEIS, CAPACIDADE, USO_LOC, MOBILIA, PAPEIS } from './roteiro-locacao.js';
import { partesLoc, contratou, ciencias, nomePapel, saidaDe, paresFotos, naEntrada, conhecido, acertarItem, tipoInicial, pedeMudanca, tipoMud, nomeMud, NOMES_MUD, ORDEM_MUD, porTipoMud, qtd, resumoBens, resumoChaves, chavesDe, medidores, leitura, consumo, ELEMENTOS, temAcab, textoAcab, textoBem, fotosSemPar, conclusaoLoc } from './locacao.js';
import { acharItem } from './roteiro.js';
import { nomeAmb, ambientesOrdenados, numerarNCs, fotoLaudo, palavra, rotuloNum } from './laudo.js';
import { resultado } from './revisao.js';
import { minuscula } from './catalogo.js';
import { plural } from './analise.js';
import { hojeISO } from './gestao.js';
import { receberFotos, noTrabalho, andamento } from './guarda.js';
import { excluirFotos, botaoArrumar, ligarPares } from './arrumarfotos.js';
import { telaArquivo } from './campos.js';
import { gravarCopia, linhaFicha, ligarFichas } from './telarevisao.js';
import { retirar, fichaVazia } from './desfazer.js';
import { assinar } from './desenho.js';

const V = () => C.v(), esc = s => C.esc(s), I = k => C.btnI(k), cheio = s => String(s ?? '').trim() !== '', maior = s => s.charAt(0).toUpperCase() + s.slice(1);

export const INFO_LOC = {
  faseLoc: ['Momento da locação', '- Entrada: antes de entregar as chaves. Mostra como o imóvel está e o que já tem defeito.\n- Saída: na devolução. Feita a partir de uma entrada deste app, ela já abre com as fotos e as respostas de antes, para comparar local por local.\n- Durante a locação: o imóvel já está alugado e não houve vistoria de entrada. Registra só o estado de hoje.\nPela Lei do Inquilinato, o dono entrega ao locatário, se ele pedir, a descrição do estado do imóvel. Na devolução, o desgaste do uso normal não conta como dano.'],
  partesLoc: ['Partes e contrato', 'Quem contratou a vistoria já entra como uma das partes. Escreva só os outros nomes.\n- Os nomes saem na identificação do laudo e na página de ciência.\n- Datas e número do contrato ajudam a ligar o laudo à locação certa.\n- Prazo para apontar diferença: alguns contratos dão ao locatário alguns dias para avisar o que não consta da entrada. Se houver, escreva: ele sai na conclusão.'],
  opcionaisLoc: ['Opcionais do laudo', 'Ligue só o que vai entrar neste laudo:\n- ART: anexa o PDF do documento de responsabilidade técnica. A lei pede ART em todo serviço de engenharia, registrada antes de começar.\n- Croqui: planta com o número de cada ocorrência no lugar certo.\n- Fotos gerais: fachada, acesso e entrada.\nDá para ligar ou desligar depois, sem perder o que já foi feito.'],
  statusLoc: ['Como marcar cada item', 'Registre como o imóvel está, sem dizer de quem é a culpa.\n- Em ordem: foi olhado ou testado e está bom.\n- Com defeito: há algo a registrar, mesmo pequeno. O app abre a ficha com foto.\n- Não existe: este local não tem o item.\n- Não verificado: existe, mas não deu para ver ou testar. Escolha o motivo.\nFuro, risco e mancha também contam: é deles que vem a dúvida na devolução.'],
  statusSai: ['Como marcar cada item', 'Compare com a entrada. Embaixo de cada item, o app mostra como ele estava.\n- Igual à entrada: continua como estava, com ou sem defeito.\n- Mudou: apareceu algo novo, um defeito piorou ou foi consertado.\n- Não existe: o local não tem o item. Se ele existia na entrada, o app abre uma ficha de falta.\n- Não verificado: não deu para ver agora. Escolha o motivo.\nO item que não foi verificado na entrada não tem com o que comparar. Nele, os botões são outros: em ordem ou com defeito.'],
  tituloLoc: ['O que foi encontrado', 'Toque num dos nomes prontos ou escreva outro, em poucas palavras: a parte do imóvel e o que há nela. Duas coisas no mesmo lugar? Escreva as duas ou abra outra ficha.\n- Bom: "Porta riscada".\n- Evite: "O inquilino quebrou a porta" (diz quem foi) ou "Porta ruim" (não diz o que há).\nO laudo mostra o estado. Quem paga é assunto do contrato e das partes.'],
  fotosLoc: ['Entrada e agora', 'Cada foto da entrada fica ao lado da de agora.\n- Toque na foto da entrada para abrir em tela cheia e procurar o mesmo ponto e o mesmo ângulo.\n- Depois, toque em "Fotografar do mesmo ponto".\nNo laudo, as duas saem lado a lado, com a data de cada uma. Foto da entrada sem a de agora sai sozinha.'],
  acabLoc: ['Acabamentos', 'Diga o material e o estado de cada parte do local.\n- Novo: sem uso, ou recém-instalado ou pintado.\n- Bom: sinais leves de uso; funciona bem.\n- Regular: desgaste visível ou pequeno defeito; ainda serve.\n- Ruim: pede reparo ou troca.\nOs materiais costumam se repetir: o app copia os do local anterior, e você só responde o estado.'],
  bensLoc: ['Móveis e equipamentos', 'Liste só o que fica no imóvel e pertence ao dono.\n- Ligue cada equipamento.\n- Anote marca, modelo e o que já tem de risco ou defeito.\n- Defeito que pode virar discussão merece ficha com foto.\nNa saída, a mesma lista volta, para responder o que está igual e o que mudou.'],
  chavesLoc: ['Chaves e controles', 'Conte as chaves de cada porta, os controles, os cartões e as tags.\nNa saída, escreva quantas foram devolvidas: o app mostra o que falta.\nUma foto de todas juntas evita dúvida.'],
  medLoc: ['Medidores', 'A leitura separa o consumo de quem entra e de quem sai.\n- Copie o número do medidor e a leitura, só os números pretos.\n- Fotografe o visor de perto.\nNa saída, o app calcula o consumo entre as duas datas.'],
  capLoc: ['Capacidade instalada', 'É o que o imóvel oferece para o uso: a ligação de energia, o disjuntor geral, os pontos de ar-condicionado, a água e o gás.\nNo ponto comercial, é a dúvida mais comum depois da mudança: a energia não aguenta os equipamentos. Registre só o que você viu ou leu no local.'],
  mudLoc: ['O que mudou', `Diga que tipo de mudança é. O laudo separa cada tipo, e não diz quem paga.\n${Object.entries(MUDOU).map(([, [t, d]]) => `- ${t}: ${d.charAt(0).toLowerCase()}${d.slice(1)}`).join('\n')}\nNa dúvida entre desgaste e dano, pense no tempo de uso e no lugar: pintura gasta em toda a parede é desgaste; furo ou quebra num ponto é dano.`],
  autLoc: ['A alteração foi autorizada?', 'A lei pede consentimento do dono, antes e por escrito, para mudar a forma interna ou externa do imóvel.\n- Autorizada por escrito: você viu o documento. Diga qual.\n- Autorização não apresentada: foi pedida e não veio.\n- A confirmar: ainda não se sabe.\nSe a alteração vai ser paga, retirada ou mantida é assunto do contrato e das partes, e não do laudo.'],
  compLoc: ['Comparação com a entrada', 'Reúne o que falta comparar:\n- As ocorrências que já existiam, com o resultado de cada uma.\n- O que apareceu de novo, com o tipo da mudança.\n- Fotos, móveis, chaves e leituras sem resposta.\nA vistoria de entrada continua guardada como foi entregue.'],
  cieLoc: ['Ciência das partes', 'Mostra que cada parte recebeu o laudo e teve espaço para escrever o que não concorda.\n- Na tela: colha a assinatura com o laudo pronto, antes de gerar o PDF final.\n- No papel: sem assinatura na tela, a página sai com a linha em branco.\n- Ressalva: escreva com as palavras da pessoa.\nAssinar não quer dizer que a pessoa concorda com tudo.'],
};

const pintar = () => C.app.querySelectorAll('img[data-foto]').forEach(i => { if (!i.src) C.urlFoto(i.dataset.foto).then(u => { i.src = u; }); });
const abrirFoto = async (f, nome) => { const b = await db.lerFoto(fotoLaudo(f)); if (b) telaArquivo(C, b, nome, 'image/jpeg'); };

// ---------- começar ----------
const nomeCurto = v => [v.imovel?.empreendimento, v.imovel?.unidade].filter(cheio).map(s => s.trim()).join(', ') || String(v.imovel?.endereco || '').trim() || 'Imóvel sem nome';
const soUltimas = l => l.filter(v => !l.some(w => w.origem === v.id));   // de cada laudo, a revisão mais nova
const daLocacao = async () => (await db.listarVistorias()).filter(ehLoc);
export const entradas = async () => soUltimas(await daLocacao()).filter(v => (v.loc?.fase || 'ent') === 'ent').sort((a, b) => String(b.vistoria?.data || '').localeCompare(String(a.vistoria?.data || '')));
// criar(tipo, fase): laudo em branco. pronta(n): o que mais gravar na saída copiada (o serviço da Gestão, por exemplo). perto: { edId, clienteId }, para mostrar primeiro as entradas deste imóvel e deste cliente
export function escolherFase(criar, pronta, perto = {}) {
  const m = C.modal(`<h2>Vistoria de locação ${I('faseLoc')}</h2><p>Em que momento da locação?</p>
    <div class="esc-l">${FASES_LOC.map(([k, t, d]) => `<button class="btn sec" data-fl="${k}">${t}<small>${d}</small></button>`).join('')}</div>`, [{ t: 'Cancelar', f: () => {} }]);
  m.querySelectorAll('[data-fl]').forEach(b => { b.onclick = async () => {
    const k = b.dataset.fl, pt = v => (perto.edId && v.edId === perto.edId ? 2 : 0) + (perto.clienteId && v.clienteId === perto.clienteId ? 1 : 0), l = k === 'sai' ? (await entradas()).map((v, i) => [v, pt(v), i]).sort((a, b) => b[1] - a[1] || a[2] - b[2]).map(x => x[0]) : []; m.remove(); if (!l.length) return criar('locacao', k);
    escolher({ titulo: 'Qual é a vistoria de entrada?', ajuda: 'O app copia os locais, as respostas e as fotos dela para a saída.',
      lista: [...l.map(v => ({ id: v.id, t: nomeCurto(v), d: [`entrada de ${C.dataBR(v.vistoria?.data) || 'data não informada'}`, cheio(v.cliente?.nome) && v.cliente.nome.trim(), !v.emitidoEm && 'PDF ainda não gerado'].filter(Boolean).join(' · ') })), { id: 'fora', t: 'A entrada não está neste app', d: 'A saída começa em branco e registra o estado de hoje' }],
      f: id => (id === 'fora' ? criar('locacao', 'sai') : comecarSaida(l.find(v => v.id === id), pronta)) });
  }; });
}
// a saída contratada pela outra parte: quem contratou a entrada continua no laudo, no papel que tinha
export function outroContratante(n, trocar) { const k = contratou(n), nome = n.cliente?.nome; trocar(); if (k && cheio(nome) && contratou(n) !== k && !cheio(n.loc[k])) n.loc[k] = nome.trim(); }
// cria a saída a partir da entrada. Se ela já tem uma saída, pergunta antes
export async function comecarSaida(entrada, pronta = () => {}) {
  const base = C.normalizar(entrada), ja = soUltimas(await daLocacao()).find(v => v.loc?.ent?.id === base.id);
  const fazer = async () => {
    const av = andamento('Copiando a entrada…');
    try { const n = saidaDe(base, { id: db.uid(), hoje: hojeISO() }); await pronta(n); const g = await gravarCopia(n, (i, t) => av.texto(`Copiando a foto ${i} de ${t}…`)); C.toast('Saída criada, com os locais, as respostas e as fotos da entrada.', 5000); location.hash = `#/v/${g.id}/dados`; } finally { av.fim(); }
  };
  if (!ja) return fazer();
  C.modal(`<h2>Esta entrada já tem saída</h2><p>Há uma vistoria de saída de ${C.dataBR(ja.vistoria?.data) || 'data não informada'} feita a partir dela.</p>`, [{ t: 'Fazer outra', f: fazer }, { t: 'Abrir a que existe', prim: true, f: () => { location.hash = `#/v/${ja.id}`; } }]);
}

// ---------- Dados ----------
export function blocoFase() {
  const v = V(), E = v.loc.ent;
  if (E) return `<p class="aviso neutro" id="fase">Vistoria de saída. A comparação é com a entrada de <b>${C.dataBR(E.data) || 'data não informada'}</b>, laudo ${esc(rotuloNum(E))}${E.revisao && E.revisao !== 'R00' ? ` (${esc(E.revisao)})` : ''}.</p>`;
  return `<div class="fld" id="fase"><span class="rot">Momento da locação ${I('faseLoc')}</span><div class="chips">${FASES_LOC.map(([k, t]) => `<button type="button" class="chip ${v.loc.fase === k ? 'on' : ''}" data-lfase="${k}" aria-pressed="${v.loc.fase === k}">${t}</button>`).join('')}</div>${v.loc.fase === 'sai' ? '<small class="mini" id="fase-d">Sem a entrada no app, a saída registra o estado de hoje. Para comparar foto com foto, comece por "Novo trabalho" e escolha a entrada.</small>' : ''}</div>`;
}
export function blocoPartes() {
  const v = V(), eu = contratou(v), p = partesLoc(v);
  const lin = (k, rot, ph) => (k === eu ? `<p class="mini" data-alvo="loc.${k}"><b>${rot}:</b> ${p[k] ? esc(p[k]) : falta('preencha o nome do contratante, acima')}. É quem contratou.</p>` : C.campo(rot, `loc.${k}`, 'text', `placeholder="${ph}"`));
  return `<p class="mini rot"><span>Saem na identificação e na página de ciência</span> ${I('partesLoc')}</p>
    ${lin('locador', 'Locador(a), dono(a) do imóvel', 'ex.: Maria Souza')}
    ${lin('locatario', 'Locatário(a), quem aluga', 'ex.: João Lima')}
    ${lin('imob', 'Administradora ou imobiliária (se houver)', 'ex.: Imobiliária Centro')}
    ${uma('Uso do imóvel', 'loc.uso', USO_LOC)}
    ${uma('Como é alugado', 'loc.mob', MOBILIA)}
    ${C.campo('Número do contrato (se houver)', 'loc.contrato.n')}
    <div class="linha2">${C.campo('Início do contrato', 'loc.contrato.ini', 'date')}${C.campo('Fim', 'loc.contrato.fim', 'date')}</div>
    ${v.loc.fase === 'ent' ? C.campo('Dias que o contrato dá para apontar diferença (se houver)', 'loc.contrato.dias', 'text', 'inputmode="numeric" maxlength="3"') : ''}`;
}
export function resumoPartes() {
  const p = partesLoc(V()), l = [['locador', 'locador'], ['locatario', 'locatário']], sem = l.filter(([k]) => !p[k]).map(x => x[1]);
  return [...l.filter(([k]) => p[k]).map(([k, t]) => `${t}: ${esc(p[k])}`), sem.length && falta(`falta ${sem.join(' e ')}`)].filter(Boolean).join(' · ');
}
export function ligarDados(refaz) {
  const v = V();
  C.app.querySelectorAll('[data-lfase]').forEach(b => { b.onclick = () => { if (v.loc.fase === b.dataset.lfase) return; v.loc.fase = b.dataset.lfase; C.salvar(); refaz(); }; });
}

// ---------- no local: fotos ----------
// na saída, cada foto da entrada com a de agora ao lado. "fgin" e "fggal" são ligados pela tela do local, como nos outros laudos
export function fotosDaSaida(a) {
  const v = V(), { pares, soltas } = paresFotos(a), d = C.dataBR(v.loc.ent.data), ger = `#/v/${v.id}/a/${a.id}/gerais`;
  const leg = (r, f) => `<figcaption><b>${r}</b>${cheio(f.leg) ? ` ${esc(f.leg)}` : ''}</figcaption>`;
  return `<div class="fotogeral" data-alvo="pares">
    <div class="fg-t"><b>Entrada e agora${pares.length ? ` <small>${pares.filter(p => p.sai).length} de ${pares.length}</small>` : ''}</b>${I('fotosLoc')}${a.fotos?.length ? `<a class="btn link" href="${ger}">Legendas e marcas ›</a>` : ''}</div>
    ${pares.map((p, i) => `<div class="par-es"><figure><button type="button" class="par-f" data-pv="${i}" aria-label="Abrir a foto ${i + 1} da entrada"><img data-foto="${fotoLaudo(p.ent)}" alt="Entrada, foto ${i + 1}"></button>${leg(`Entrada · ${d}`, p.ent)}</figure>
      ${p.sai ? `<figure><a class="par-f" href="${ger}"><img data-foto="${fotoLaudo(p.sai)}" alt="Agora, foto ${i + 1}"></a>${leg('Agora', p.sai)}</figure>` : `<div class="par-b"><label class="btn prim">Fotografar do mesmo ponto<input type="file" accept="image/*" capture="environment" data-pc="${i}" hidden></label><label class="btn link">Da galeria<input type="file" accept="image/*" data-pg="${i}" hidden></label></div>`}</div>`).join('') || '<p class="mini">Este local não tem foto na entrada.</p>'}
    ${soltas.length ? `<div class="tira gerais">${soltas.map((f, i) => `<a href="${ger}"><img data-foto="${fotoLaudo(f)}" alt="Outra foto de agora ${i + 1}">${cheio(f.leg) ? `<span>${esc(f.leg)}</span>` : ''}</a>`).join('')}</div>` : ''}
    <div class="linha2"><label class="btn sec">${pares.length ? 'Outra foto' : 'Tirar foto'}<input type="file" accept="image/*" capture="environment" id="fgin" hidden></label><label class="btn sec">Da galeria<input type="file" accept="image/*" multiple id="fggal" hidden></label></div></div>`;
}

// ---------- no local: acabamentos e móveis ----------
const abertas = new Set();   // partes abertas nesta sessão: continuam abertas enquanto a pessoa mexe nelas
const dobra = (a, k, t, resumo, ok, html) => `<details class="tec-sec" data-dobra="${k}" data-alvo="${k}" ${abertas.has(`${a.id}-${k}`) ? 'open' : ''}><summary><i class="${ok ? 'p-v' : 'p-a'}"></i><span><b>${t}</b><small>${resumo}</small></span><em>›</em></summary><div class="form">${html}</div></details>`;
const opt = (v, t, on) => `<option value="${esc(v)}" ${on ? 'selected' : ''}>${esc(t)}</option>`;
const estados = e => `${opt('', 'Estado', !e)}${Object.entries(ESTADOS).map(([k, [t]]) => opt(k, t, e === k)).join('')}`;
// local anterior, na ordem da vistoria, que já tem os materiais: costumam ser os mesmos
const comMateriais = a => { const l = ambientesOrdenados(V()), i = l.indexOf(a); return l.slice(0, i).reverse().find(x => temAcab(x) && ELEMENTOS.some(([k]) => cheio(x.acab?.[k]?.m))); };
function blocoAcab(a) {
  const v = V(), S = ehSaida(v), A = a.acab || {}, resp = ELEMENTOS.filter(([k]) => A[k]?.e), ant = !ELEMENTOS.some(([k]) => cheio(A[k]?.m)) && comMateriais(a);
  const lin = ([k, t, l]) => { const x = A[k] || {}, livre = x.x || (cheio(x.m) && !l.includes(x.m)), e = S && a.ent?.acab?.[k];
    return `<div class="acb"><b>${t}</b><select data-acm="${k}" aria-label="${t}: material">${opt('', 'Material', !x.m && !livre)}${l.map(m => opt(m, m, x.m === m)).join('')}${opt('*', 'Outro…', livre)}</select><select data-ace="${k}" aria-label="${t}: estado">${estados(x.e)}</select>
      ${livre ? `<input data-aco="${k}" value="${esc(x.m || '')}" placeholder="Qual material?" aria-label="${t}: qual material">` : ''}${e ? `<small>Na entrada: ${esc(textoAcab(e) || 'não informado')}</small>` : ''}</div>`; };
  return dobra(a, 'acab', 'Acabamentos', resp.length ? resp.map(([k, t]) => `${t.toLowerCase()}: ${esc(textoAcab(A[k]))}`).join(' · ') : S ? 'como está o estado de cada um agora?' : 'material e estado do piso, da parede, do teto e das portas', resp.length === ELEMENTOS.length,
    `<p class="mini rot"><span>${S ? 'O material veio da entrada. Mude só se foi trocado' : 'Material e estado'}</span> ${I('acabLoc')}</p>${ant ? `<button type="button" class="btn sec" id="acrep">Repetir os materiais de ${esc(ant.nome)}</button>` : ''}${ELEMENTOS.map(lin).join('')}`);
}
const fichasDoBem = b => V().ncs.filter(n => n.bem === b.id);
function blocoBens(a, nums) {
  const v = V(), S = ehSaida(v), l = a.bens || [], usados = new Set(l.map(b => b.t)), sem = S ? l.filter(b => b.ent && !b.r).length : l.filter(b => !b.e).length;
  const fichas = b => `${fichasDoBem(b).map(n => `<a class="btn mini-btn" href="#/v/${v.id}/nc/${n.id}">Abrir ${nums[n.id]} ›</a>`).join('')}${(S && b.ent ? ['dano', 'falta', 'desg'].includes(b.r) && !fichasDoBem(b).some(n => n.novaRev) : !fichasDoBem(b).length) ? `<button type="button" class="btn link" data-bf="${b.id}">Abrir ficha com foto</button>` : ''}`;
  const velho = b => `<div class="bloco bem" data-bem="${b.id}"><b>${esc(b.t)}</b><small>Na entrada: ${esc(textoBem(b.ent) || 'sem estado informado')}</small>
      <div class="sts rvs q4">${Object.entries(BENS_R).map(([k, [t]]) => `<button type="button" class="st st-${{ igual: 'C', desg: 'NA', dano: 'NC', falta: 'AG' }[k]} ${b.r === k ? 'on' : ''}" data-br="${k}">${t}</button>`).join('')}</div>
      ${b.r === 'falta' && qtd(b.ent.q) > 1 ? `<label class="fld">Quantos ainda estão no imóvel<input data-bk="q" value="${esc(b.q || '')}" inputmode="numeric" maxlength="4"></label>` : ''}
      ${b.r && b.r !== 'igual' ? `<label class="fld">O que mudou<input data-bk="obs" value="${esc(b.obs || '')}" placeholder="ex.: rasgo no encosto"></label>` : ''}<div class="nc-links">${fichas(b)}</div></div>`;
  const novo = b => `<div class="bloco bem" data-bem="${b.id}"><div class="chv"><label class="fld">Item<input data-bk="t" value="${esc(b.t)}" maxlength="60"></label><label class="fld">Quantos<input data-bk="q" value="${esc(b.q || '')}" inputmode="numeric" maxlength="4"></label><button type="button" class="btn link" data-bx aria-label="Tirar ${esc(b.t || 'este')} da lista">×</button></div>
      ${S ? '<small>Não constava da lista de entrada</small>' : ''}<div class="chips">${Object.entries(ESTADOS).map(([k, [t]]) => `<button type="button" class="chip ${b.e === k ? 'on' : ''}" data-be="${k}">${t}</button>`).join('')}</div>
      <label class="fld">Marca, modelo e marcas de uso (opcional)<input data-bk="obs" value="${esc(b.obs || '')}"></label><div class="nc-links">${fichas(b)}</div></div>`;
  const op = (MOVEIS[a.tipo] || []).filter(t => !usados.has(t));
  return dobra(a, 'bens', 'Móveis e equipamentos', l.length ? `${plural(l.length, 'na lista', 'na lista')}${sem ? ` · ${falta(`${sem} sem resposta`)}` : ''}` : 'nenhum na lista', !sem,
    `<p class="mini rot"><span>${S ? 'Como está cada um agora?' : 'Só o que fica no imóvel'}</span> ${I('bensLoc')}</p>${l.map(b => (S && b.ent ? velho(b) : novo(b))).join('')}
    <div class="fld"><span>Acrescentar</span><div class="chips">${op.map(t => `<button type="button" class="chip" data-bm="${esc(t)}">+ ${esc(t)}</button>`).join('')}<button type="button" class="chip" data-bm="">+ Outro</button></div></div>`);
}
// fica entre as fotos e a lista de itens
export function blocoLocal(a) {
  if (a.tipo === 'G') return '';
  const v = V(), bens = v.loc.mob !== 'nao' || a.bens?.length, l = [temAcab(a) && blocoAcab(a), bens && MOVEIS[a.tipo] && blocoBens(a, numerarNCs(v))].filter(Boolean);
  return l.length ? `<div class="tec-secs loc-secs">${l.join('')}</div>` : '';
}
// como o item estava na entrada, embaixo do nome dele
export function linhaEntrada(a, itemId) {
  if (!ehSaida(V()) || !a.antes) return '';
  const s = naEntrada(a, itemId); return `<small class="ant">Na entrada: ${{ C: 'em ordem', NC: 'com defeito', IN: 'não existia', NA: 'não foi verificado' }[s] || 'não foi verificado'}</small>`;
}
// na saída, o item que não foi verificado na entrada não tem com o que comparar: usa os nomes da entrada
export const rotulosDe = (v, a, itemId) => (ehSaida(v) && !conhecido(a, itemId) ? perfil({ ...v, loc: { fase: 'ent' } }).rot : perfil(v).rot);

const TIT_BEM = { dano: t => `${t} com dano`, falta: t => `${t}: falta no imóvel`, desg: t => `${t} com desgaste` };
function fichaDoBem(a, b) {
  const v = V(), r = ehSaida(v) && b.ent ? b.r : '', n = C.novaNC(a, 'lo-bens', { bem: b.id, titulo: (TIT_BEM[r] || (t => `${t} com defeito`))(b.t || 'Móvel'), titManual: true, ...(r ? { mud: { k: r } } : ehSaida(v) ? { mud: { k: '' } } : {}) });
  a.itens['lo-bens'] = { ...(a.itens['lo-bens'] || {}), s: 'NC' }; delete a.itens['lo-bens'].motivo; C.salvar(); location.hash = `#/v/${v.id}/nc/${n.id}`;
}
export function ligarLocal(a, redesenhar) {
  const v = V(), { app } = C, { pares } = ehSaida(v) ? paresFotos(a) : { pares: [] }, grava = () => C.salvar();
  pintar();
  app.querySelectorAll('[data-dobra]').forEach(d => { d.ontoggle = () => { if (d.isConnected) abertas[d.open ? 'add' : 'delete'](`${a.id}-${d.dataset.dobra}`); }; });
  app.querySelectorAll('[data-pv]').forEach(b => { b.onclick = () => { const f = pares[+b.dataset.pv].ent; abrirFoto(f, f.leg || `Entrada, ${nomeAmb(v, a)}`); }; });
  app.querySelectorAll('[data-pc],[data-pg]').forEach(el => { const cam = 'pc' in el.dataset, f = pares[+(cam ? el.dataset.pc : el.dataset.pg)].ent; el.onchange = e => receberFotos(e.target.files, w => { const x = w.ambientes.find(y => y.id === a.id); return x && (x.fotos ??= []); }, redesenhar, 2000, cam, f.leg || '', { de: f.id }); });
  // acabamentos
  const acab = k => { a.acab ??= {}; return (a.acab[k] ??= { m: '', e: '' }); };
  app.querySelectorAll('[data-acm]').forEach(s => { s.onchange = () => { const x = acab(s.dataset.acm); delete x.x; if (s.value === '*') { x.m = ''; x.x = true; } else x.m = s.value; grava(); redesenhar(); if (x.x) app.querySelector(`[data-aco="${s.dataset.acm}"]`)?.focus(); }; });
  app.querySelectorAll('[data-ace]').forEach(s => { s.onchange = () => { acab(s.dataset.ace).e = s.value; grava(); redesenhar(); }; });
  app.querySelectorAll('[data-aco]').forEach(i => { i.oninput = () => { acab(i.dataset.aco).m = i.value; grava(); }; });
  const rep = C.$('#acrep'); if (rep) rep.onclick = () => { const de = comMateriais(a); ELEMENTOS.forEach(([k]) => { const m = de.acab?.[k]; if (cheio(m?.m)) Object.assign(acab(k), { m: m.m, ...(m.x ? { x: true } : {}) }); }); grava(); redesenhar(); C.toast(`Materiais de "${de.nome}" copiados. Responda o estado de cada um.`); };
  // móveis
  const bem = el => a.bens.find(b => b.id === el.closest('[data-bem]').dataset.bem);
  app.querySelectorAll('[data-bm]').forEach(b => { b.onclick = () => { (a.bens ??= []).push({ id: db.uid(), t: b.dataset.bm, q: '1', e: '', obs: '' }); grava(); redesenhar(); if (!b.dataset.bm) app.querySelector(`[data-bem="${a.bens.at(-1).id}"] [data-bk="t"]`)?.focus(); }; });
  app.querySelectorAll('[data-bk]').forEach(i => { i.oninput = () => { bem(i)[i.dataset.bk] = i.value; grava(); }; });
  app.querySelectorAll('[data-be]').forEach(b => { b.onclick = () => { const x = bem(b); x.e = x.e === b.dataset.be ? '' : b.dataset.be; grava(); redesenhar(); }; });
  app.querySelectorAll('[data-br]').forEach(b => { b.onclick = () => { const x = bem(b); x.r = x.r === b.dataset.br ? '' : b.dataset.br; grava(); redesenhar(); }; });
  app.querySelectorAll('[data-bf]').forEach(b => { b.onclick = () => fichaDoBem(a, a.bens.find(x => x.id === b.dataset.bf)); });
  app.querySelectorAll('[data-bx]').forEach(b => { b.onclick = () => { const x = bem(b), i = a.bens.indexOf(x), sai = () => { a.bens.splice(a.bens.indexOf(x), 1); grava(); redesenhar(); C.toast(`"${x.t || 'Item'}" saiu da lista.`, 8000, { t: 'Desfazer', f: async () => { await noTrabalho(v.id, w => { const y = w.ambientes.find(z => z.id === a.id); if (!y) return false; (y.bens ??= []).splice(i, 0, x); }); C.rota(); } }); }; if (fichasDoBem(x).length) return C.confirmar('Este móvel tem ficha, que continua no laudo. Tirar o móvel da lista?', 'Tirar', sai); sai(); }; });
}

// ---------- marcar na saída ----------
const abrirNC = n => { location.hash = `#/v/${V().id}/nc/${n.id}`; };
const dizer = (n, k, obs = '') => { n.rev = { fotos: [], obs: '', ...n.rev, s: k }; if (cheio(obs) && !cheio(n.rev.obs)) n.rev.obs = obs; };
const nova = (a, itemId, k, extra = {}) => { a.itens[itemId] = { ...(a.itens[itemId] || {}), s: 'NC' }; delete a.itens[itemId].motivo; const n = C.novaNC(a, itemId, { mud: { k }, ...extra }); C.salvar(); abrirNC(n); };
// A resposta do item compara com a entrada, e as fichas antigas acompanham. pedirMotivo e redesenhar vêm da tela do local
export function marcarSaida(a, itemId, s, { pedirMotivo, redesenhar }) {
  const v = V(), r = a.itens[itemId] || {}, fs = v.ncs.filter(n => n.ambId === a.id && n.itemId === itemId), ants = fs.filter(n => !n.novaRev), novas = fs.filter(n => n.novaRev), antes = naEntrada(a, itemId), it = acharItem(itemId) || {};
  const por = (st, mot) => { a.itens[itemId] = { ...(a.itens[itemId] || {}), s: st }; if (mot) a.itens[itemId].motivo = mot; else delete a.itens[itemId].motivo; C.salvar(); redesenhar(); };
  // resposta que não combina com ficha nova: ela sai, com "Desfazer"
  const semNovas = f => {
    if (!novas.length) return f(); const tira = () => { retirar({ ncs: novas, resp: [[a, itemId]] }, `${novas.length > 1 ? 'As fichas novas deste item saíram' : 'A ficha nova deste item saiu'} do ${palavra(v)}.`); f(); };
    if (novas.every(fichaVazia)) return tira();
    C.confirmar(`Este item tem ${novas.length > 1 ? `${novas.length} fichas novas` : 'uma ficha nova'}. Trocar a resposta tira ${novas.length > 1 ? 'as fichas' : 'a ficha'} do ${palavra(v)}, com as fotos. Continuar?`, 'Trocar', tira);
  };
  if (s === 'NA') return pedirMotivo(it.o, r.s === 'NA' ? r.motivo : '', m => semNovas(() => { ants.forEach(n => dizer(n, 'x', m)); por('NA', m); }));
  if (s === 'C') return semNovas(() => { ants.forEach(n => dizer(n, 'n')); por(antes === 'IN' ? 'IN' : 'C'); });
  if (s === 'IN') {
    if (!['C', 'NC'].includes(antes)) return semNovas(() => por('IN'));
    const nums = numerarNCs(v), nome = minuscula(it.o || 'este item').replace(/:.*$/, ''), m = C.modal(`<h2>Existia na entrada</h2><p>${esc(maior(nome))}: a entrada registrou este item${ants.length ? ` com ${ants.map(n => nums[n.id]).join(', ')}` : ' em ordem'}. O que aconteceu?</p>
      <div class="esc-l"><button class="btn sec" data-in="falta">Não está mais no imóvel<small>Abre uma ficha de falta, com foto do lugar</small></button><button class="btn sec" data-in="alt">Foi retirado em uma obra ou troca<small>Abre uma ficha de alteração</small></button>${ants.length ? '' : '<button class="btn sec" data-in="nunca">Nunca existiu<small>A entrada marcou por engano. O item sai como "não existe"</small></button>'}</div>`, [{ t: 'Cancelar', f: () => {} }]);
    m.querySelectorAll('[data-in]').forEach(b => { b.onclick = () => { m.remove(); if (b.dataset.in === 'nunca') return semNovas(() => por('IN')); nova(a, itemId, b.dataset.in); }; }); return;
  }
  // NC: o que mudou?
  if (novas.length) return por('NC');
  if (!ants.length) return nova(a, itemId, tipoInicial(a, itemId));
  const nums = numerarNCs(v), m = C.modal(`<h2>O que mudou?</h2><p class="mini">${esc(it.o || '')}</p><div class="esc-l">${ants.map((n, i) => `<button class="btn sec" data-vn="${i}">${nums[n.id]} · ${esc(n.titulo || 'sem título')}<small>Piorou ou foi consertada</small></button>`).join('')}<button class="btn sec" data-vn="">Apareceu algo novo<small>Abre outra ficha neste item</small></button></div>`, [{ t: 'Cancelar', f: () => {} }]);
  m.querySelectorAll('[data-vn]').forEach(b => { b.onclick = () => { m.remove(); if (b.dataset.vn === '') return nova(a, itemId, ''); abrirNC(ants[+b.dataset.vn]); }; });
}
// Marca de uma vez os itens sem resposta de um grupo. As fichas da entrada acompanham, e o "Desfazer" volta tudo.
// como 'n': iguais à entrada (o que ela não verificou continua sem resposta). como 'x': não verificados, com o motivo
export function marcarGrupo(a, itens, como, { motivo = '', nome = '', redesenhar }) {
  const v = V(), vagos = itens.filter(i => !a.itens[i.id]?.s), l = vagos.filter(i => como === 'x' || conhecido(a, i.id)), fora = vagos.length - l.length; if (!l.length) return;
  const ids = new Set(l.map(i => i.id)), fs = v.ncs.filter(n => n.ambId === a.id && !n.novaRev && ids.has(n.itemId) && !n.rev?.s), eram = fs.map(n => [n.id, n.rev]), itAntes = new Map(l.map(i => [i.id, a.itens[i.id]]));
  fs.forEach(n => dizer(n, como, motivo));
  l.forEach(({ id }) => {
    if (v.ncs.some(n => n.ambId === a.id && n.itemId === id && !n.novaRev)) return acertarItem(v, a, id);
    a.itens[id] = { ...(a.itens[id] || {}), ...(como === 'x' ? { s: 'NA', motivo } : { s: naEntrada(a, id) === 'IN' ? 'IN' : 'C' }) };
  });
  const ficou = new Map(l.map(i => [i.id, a.itens[i.id]?.s]));
  C.salvar(); redesenhar();
  const txt = como === 'x' ? plural(l.length, 'item marcado como não verificado', 'itens marcados como não verificados') : `${nome}: ${plural(l.length, 'item igual', 'itens iguais')} à entrada${fora ? `. ${plural(fora, 'item não foi verificado', 'itens não foram verificados')} na entrada: responda ${fora > 1 ? 'um a um' : 'à parte'}` : ''}`;
  C.toast(`${txt}.`, 8000, { t: 'Desfazer', f: async () => {
    await noTrabalho(v.id, w => {
      const y = w.ambientes.find(z => z.id === a.id); if (!y) return false;
      eram.forEach(([id, r]) => { const n = w.ncs.find(q => q.id === id); if (n?.rev?.s === como) n.rev = r; });
      itAntes.forEach((o, id) => { if (y.itens[id]?.s !== ficou.get(id)) return; if (o) y.itens[id] = o; else delete y.itens[id]; });
    }); C.rota();
  } });
}

// ---------- ficha ----------
// a ficha da entrada, na saída: só para ler. As fotos abrem em tela cheia
export function comoEstava(n) {
  const med = cheio(n.medida) ? `${n.medida} ${n.unidade || acharItem(n.itemId)?.medida || ''}`.trim() : '';
  return `<div class="bloco"><b>${esc(n.titulo || 'sem título')}</b>${[n.local, med && `medida: ${med}`].some(cheio) ? `<p class="mini">${esc([n.local, med && `medida: ${med}`].filter(cheio).join(' · '))}</p>` : ''}${cheio(n.descricao) ? `<p>${esc(n.descricao)}</p>` : ''}
    ${n.fotos.length ? `<div class="tira gerais">${n.fotos.map((f, i) => `<button type="button" data-fe="${i}" aria-label="Abrir a foto ${i + 1} da entrada"><img data-foto="${fotoLaudo(f)}" alt="Entrada, foto ${i + 1}">${cheio(f.leg) ? `<span>${esc(f.leg)}</span>` : ''}</button>`).join('')}</div>` : '<p class="mini">Sem foto na entrada.</p>'}</div>`;
}
export function titulosProntos(n, it) {
  const l = it.ex || []; if (!l.length) return '';
  return `<div class="fld" data-alvo="titulos"><span>O que foi encontrado?</span><div class="chips">${l.map(t => `<button type="button" class="chip ${n.titulo === t ? 'on' : ''}" data-tit="${esc(t)}">${esc(t)}</button>`).join('')}</div></div>`;
}
// só na ficha nova da saída, ou na antiga que piorou
export const pedeTipo = n => { const v = V(); return pedeMudanca(v) && (!ehSaida(v) || n.novaRev || n.rev?.s === 'a'); };
export function blocoMudanca(n) {
  if (!pedeTipo(n)) return '';
  const v = V(), a = v.ambientes.find(x => x.id === n.ambId), k = n.mud?.k || '', fora = [!comEntradaFora(v) && 'ja', ehSaida(v) && (n.rev?.s === 'a' || conhecido(a, n.itemId)) && 'semb'];
  return `<div class="bloco" data-alvo="mudanca"><span class="rot"><span>${n.rev?.s === 'a' && !n.novaRev ? 'Por que piorou?' : 'O que mudou desde a entrada?'}</span>${I('mudLoc')}</span>
    <div class="crits">${Object.entries(MUDOU).filter(([c]) => !fora.includes(c) || k === c).map(([c, [t, d]]) => `<button type="button" class="crit ${k === c ? 'on' : ''}" data-mud="${c}"><span><b>${t}</b><small>${d}</small></span></button>`).join('')}</div>
    ${k === 'alt' ? `<div class="fld"><span class="rot"><span>Foi autorizada?</span>${I('autLoc')}</span><div class="chips">${Object.entries(AUTORIZ).map(([c, [t]]) => `<button type="button" class="chip ${n.mud.aut === c ? 'on' : ''}" data-aut="${c}">${t}</button>`).join('')}</div></div>${n.mud.aut === 'sim' ? `<label class="fld">Documento da autorização<input data-autd value="${esc(n.mud.doc || '')}" placeholder="ex.: e-mail da administradora de 12/03/2025"></label>` : ''}` : ''}</div>`;
}
export function ligarFicha(n, refaz, refazDesc) {
  const { app } = C;
  app.querySelectorAll('[data-fe]').forEach(b => { b.onclick = () => { const f = n.fotos[+b.dataset.fe]; abrirFoto(f, f.leg || `Entrada, ${n.titulo || 'foto'}`); }; });
  app.querySelectorAll('[data-tit]').forEach(b => { b.onclick = () => { n.titulo = b.dataset.tit; n.titManual = true; const t = app.querySelector('[data-n="titulo"]'); if (t) t.value = n.titulo; app.querySelectorAll('[data-tit]').forEach(x => x.classList.toggle('on', x === b)); refazDesc(); C.salvar(); }; });
  app.querySelectorAll('[data-mud]').forEach(b => { b.onclick = () => { n.mud = { aut: '', doc: '', ...n.mud, k: n.mud?.k === b.dataset.mud ? '' : b.dataset.mud }; C.salvar(); refaz(); }; });
  app.querySelectorAll('[data-aut]').forEach(b => { b.onclick = () => { n.mud.aut = n.mud.aut === b.dataset.aut ? '' : b.dataset.aut; C.salvar(); refaz(); }; });
  const d = app.querySelector('[data-autd]'); if (d) d.oninput = () => { n.mud.doc = d.value; C.salvar(); };
}
// o resultado marcado numa ficha da entrada responde também o item da lista
export const depoisDoResultado = n => { const v = V(), a = v.ambientes.find(x => x.id === n.ambId); if (a) acertarItem(v, a, n.itemId); };

// ---------- chaves, medidores e capacidade ----------
const listaFt = (l, pre, nome) => (l.length ? `<div class="fotos">${l.map((f, i) => C.figFoto(f, i, 'Legenda (opcional)', `${nome} ${i + 1}`, pre)).join('')}</div>` : '');
const botoesFt = (pre, rot) => `<div class="linha2"><label class="btn sec">${rot}<input type="file" accept="image/*" capture="environment" data-ftc="${pre}" hidden></label><label class="btn sec">Da galeria<input type="file" accept="image/*" multiple data-ftg="${pre}" hidden></label></div>`;
const antigasFt = l => (l.length ? `<div class="tira">${l.map((f, i) => `<img data-foto="${fotoLaudo(f)}" alt="Foto da entrada ${i + 1}">`).join('')}</div><p class="mini">Foto da entrada.</p>` : '');
function ligarFt(pre, pega, re, leg = '') {
  const { app } = C, l = pega(V()), at = (el, k) => +el.getAttribute(`data-${pre}${k}`);
  app.querySelectorAll(`[data-${pre}leg]`).forEach(el => { el.oninput = () => { l[at(el, 'leg')].leg = el.value; C.salvar(); }; });
  app.querySelectorAll(`[data-${pre}xf]`).forEach(b => { b.onclick = () => C.confirmar('Excluir esta foto?', 'Excluir', () => excluirFotos(C, pega, [l[at(b, 'xf')].id], re)); });
  C.ligarFotos(l, re, pre);
  app.querySelectorAll(`[data-ftc="${pre}"],[data-ftg="${pre}"]`).forEach(i => { i.onchange = e => receberFotos(e.target.files, pega, re, 2000, 'ftc' in i.dataset, leg); });
}
function telaEntrega() {
  const v = V(), O = v.loc, S = ehSaida(v), sai = O.fase === 'sai', de = manter(telaEntrega), usadas = new Set(O.chaves.map(c => c.t)), K = resumoChaves(v), kf = sai ? 'chFotosS' : 'chFotos', mf = sai ? 'fotosS' : 'fotos';
  const falt = c => { const f = K.faltam.find(x => x.c === c); return f ? `<small class="t">${f.n > 1 ? `faltam ${f.n}` : 'falta 1'}</small>` : ''; };
  const chave = (c, i) => (S && c.ent ? `<div class="chv chv-s"><span><b>${esc(c.t)}</b><small>Na entrada: ${esc(c.q) || 'quantidade não informada'}</small>${falt(c)}</span><label class="fld">Devolvidas<input data-ck="dev" data-ci="${i}" value="${esc(c.dev || '')}" inputmode="numeric" maxlength="4"></label></div>`
    : `<div class="chv"><label class="fld">Chave ou controle<input data-ck="t" data-ci="${i}" value="${esc(c.t)}" maxlength="60"></label><label class="fld">${sai ? 'Devolvidas' : 'Quantos'}<input data-ck="${sai ? 'dev' : 'q'}" data-ci="${i}" value="${esc((sai ? c.dev : c.q) || '')}" inputmode="numeric" maxlength="4"></label><button type="button" class="btn link" data-cx="${i}" aria-label="Tirar ${esc(c.t || 'esta linha')}">×</button></div>`);
  const med = m => `<div class="bloco" data-alvo="med-${m.k}"><b>${m.t}</b>
      ${S ? `<p class="mini">${cheio(m.m.n) ? `Medidor nº ${esc(m.m.n)}. ` : ''}Leitura na entrada: ${cheio(m.m.ent) ? `<b>${esc(leitura(m.m.ent, m.un))} ${m.un}</b>` : 'não registrada'}.</p>${antigasFt(m.m.fotos)}` : linhaT('Número do medidor', `loc.med.${m.k}.n`)}
      ${linhaT(`Leitura ${sai ? 'agora' : 'no dia'} (${m.un})`, `loc.med.${m.k}.${sai ? 'sai' : 'ent'}`, '', 'inputmode="decimal"')}
      <p class="mini" data-uso="${m.k}">${textoUso(m)}</p>${listaFt(m.m[mf], `m${m.k}-`, m.t)}${botaoArrumar(C, `med-${m.k}`, m.m[mf].length, 2)}${botoesFt(`m${m.k}-`, 'Fotografar o visor')}</div>`;
  pagina('Chaves e medidores', `
    <h2 data-alvo="chaves">Chaves e controles <small>${chavesDe(v).length || ''}</small> ${I('chavesLoc')}</h2>
    ${O.chaves.map(chave).join('') || '<p class="mini">Nenhuma chave na lista.</p>'}
    <div class="fld"><span>Acrescentar</span><div class="chips">${CHAVES.filter(t => !usadas.has(t)).map(t => `<button type="button" class="chip" data-cm="${esc(t)}">+ ${esc(t)}</button>`).join('')}<button type="button" class="chip" data-cm="">+ Outra</button></div></div>
    ${S ? antigasFt(O.chFotos) : ''}${listaFt(O[kf], 'ch-', 'Chaves')}${botaoArrumar(C, 'ch', O[kf].length, 2)}${botoesFt('ch-', 'Fotografar as chaves')}
    <h2 data-alvo="medidores">Medidores ${I('medLoc')}</h2>
    ${medidores(v).map(med).join('')}
    <h2 data-alvo="capacidade">Capacidade instalada ${I('capLoc')}</h2>
    ${S ? '<p class="mini">Veio da entrada. Mude só o que está diferente.</p>' : ''}
    ${CAPACIDADE.map(([k, t, ex]) => `${linhaT(t, `loc.cap.${k}`, ex)}${S && cheio(O.ent.cap?.[k]) ? `<p class="mini" data-capd="${k}">${textoCap(k)}</p>` : ''}`).join('')}`);
  ligarCampos(de); ligarPares(C, de); pintar(); const { app } = C;
  app.querySelectorAll('[data-ck]').forEach(i => { i.oninput = () => { O.chaves[+i.dataset.ci][i.dataset.ck] = i.value; C.salvar(); }; if (i.dataset.ck === 'dev') i.onchange = de; });
  app.querySelectorAll('[data-cx]').forEach(b => { b.onclick = () => { O.chaves.splice(+b.dataset.cx, 1); C.salvar(); de(); }; });
  app.querySelectorAll('[data-cm]').forEach(b => { b.onclick = () => { O.chaves.push({ id: db.uid(), t: b.dataset.cm, q: '', dev: '' }); C.salvar(); de(); const l = app.querySelectorAll(`[data-ci="${O.chaves.length - 1}"]`); (b.dataset.cm ? l[1] : l[0])?.focus({ preventScroll: true }); }; });
  ligarFt('ch-', w => w.loc?.[kf], de, 'Chaves e controles');
  medidores(v).forEach(m => { ligarFt(`m${m.k}-`, w => w.loc?.med?.[m.k]?.[mf], de, `Medidor de ${{ luz: 'energia', agua: 'água', gas: 'gás' }[m.k]}`);
    app.querySelector(`[data-c="loc.med.${m.k}.${sai ? 'sai' : 'ent'}"]`)?.addEventListener('input', () => { app.querySelector(`[data-uso="${m.k}"]`).innerHTML = textoUso(medidores(v).find(x => x.k === m.k)); }); });
  app.querySelectorAll('[data-capd]').forEach(p => app.querySelector(`[data-c="loc.cap.${p.dataset.capd}"]`)?.addEventListener('input', () => { p.innerHTML = textoCap(p.dataset.capd); }));
}
const textoUso = m => (m.menor ? falta('A leitura de agora é menor que a da entrada. Confira os números.') : m.uso !== null ? `Consumo entre as duas datas: <b>${consumo(m)}</b>` : '');
const textoCap = k => { const o = V().loc, e = o.ent.cap[k]; return String(o.cap[k] || '').trim() === String(e).trim() ? '' : `Na entrada: <b>${esc(e)}</b>`; };

// ---------- comparação com a entrada ----------
function telaMudou() {
  const v = V(); if (!ehSaida(v)) { location.hash = `#/v/${v.id}`; return; }
  const de = manter(telaMudou), R = resultado(v), nums = numerarNCs(v), E = v.loc.ent, B = resumoBens(v), G = porTipoMud(v), K = resumoChaves(v), sem = l => l.filter(n => !tipoMud(v, n)).length;
  const locais = ambientesOrdenados(v).filter(a => a.tipo !== 'G'), semPar = locais.map(a => ({ a, q: fotosSemPar(a).length })).filter(x => x.q), semBem = locais.map(a => ({ a, q: B.sem.filter(x => x.a === a).length })).filter(x => x.q);
  const loc = (a, s) => cartao(`a/${a.id}`, esc(nomeAmb(v, a)), s), pior = R.a.filter(n => !n.mud?.k), leit = medidores(v).filter(m => cheio(m.m.ent) && !cheio(m.m.sai)).length, devs = K.l.length - K.resp;
  pagina('Comparação com a entrada', `<div class="como-marcar"><span>Entrada de ${C.dataBR(E.data) || 'data não informada'}, laudo ${esc(rotuloNum(E))}</span>${I('compLoc')}</div>
    <button type="button" class="btn sec" id="verent" hidden>Abrir a vistoria de entrada</button>
    ${G[''].length + R.ant.length + R.novas.length ? `<div class="chips resumo-m">${ORDEM_MUD.filter(k => k && G[k].length).map(k => `<span class="chip">${NOMES_MUD[k]} <small>${G[k].length}</small></span>`).join('')}</div>` : ''}
    <h2 data-alvo="fichas">O que já existia na entrada <small>${R.ant.length}</small></h2>
    ${R.ant.length ? '<p class="mini">Toque no resultado. Abra a ficha para fotografar de novo e medir.</p>' : ''}
    <div class="lista">${R.ant.map(n => linhaFicha(C, n, nums)).join('') || '<p class="vazio">A entrada não registrou nenhuma ocorrência.</p>'}</div>
    ${pior.length ? `<p class="aviso">${pior.map(n => nums[n.id]).join(', ')}: abra a ficha e diga por que piorou.</p>` : ''}
    <h2 data-alvo="novas">O que apareceu <small>${R.novas.length}</small></h2>
    ${R.novas.length ? `<div class="lista">${R.novas.map(n => cartao(`nc/${n.id}`, `${nums[n.id]} · ${esc(n.titulo || 'sem título')}`, `${esc(nomeAmb(v, v.ambientes.find(a => a.id === n.ambId)))} · ${nomeMud(v, n) ? esc(nomeMud(v, n).toLowerCase()) : falta('dizer o tipo da mudança')}`)).join('')}</div>` : '<p class="mini">Nada até agora. Para registrar, abra o local e marque "Mudou" no item.</p>'}
    ${semPar.length ? `<h2 data-alvo="fotos">Fotos por repetir</h2><div class="lista">${semPar.map(x => loc(x.a, plural(x.q, 'foto da entrada sem a de agora', 'fotos da entrada sem a de agora'))).join('')}</div>` : ''}
    ${semBem.length ? `<h2 data-alvo="bens">Móveis sem resposta</h2><div class="lista">${semBem.map(x => loc(x.a, plural(x.q, 'móvel ou equipamento', 'móveis e equipamentos'))).join('')}</div>` : ''}
    ${devs || leit ? `<h2>Chaves e medidores</h2><div class="lista">${cartao('entrega', 'Chaves e medidores', [devs && `${plural(devs, 'chave', 'chaves')} sem a quantidade devolvida`, leit && `${plural(leit, 'medidor', 'medidores')} sem a leitura de agora`].filter(Boolean).join(' · '))}</div>` : ''}`);
  ligarFichas(C, n => { depoisDoResultado(n); C.salvar(); de(); });
  db.lerVistoria(E.id).then(x => { const b = C.$('#verent'); if (x && !x.lixo && b) { b.hidden = false; b.onclick = () => { location.hash = `#/v/${E.id}`; }; } });   // a entrada pode ter sido excluída ou estar em outro aparelho
}

// ---------- conclusão e ciência ----------
function telaConc() {
  const v = V(), O = v.loc, de = manter(telaConc), liga = O.cie !== 'nao', l = ciencias(v), padrao = new Set(['locador', 'locatario']);
  const bloco = (x, i) => `<div class="bloco" data-alvo="cie-${x.papel}" data-cie="${i}"><div class="rot"><b>${nomePapel(x.papel)}</b>${x.id && !(padrao.has(x.papel) && l.filter(y => y.papel === x.papel).length < 2) ? '<button type="button" class="btn link" data-cz>Excluir</button>' : ''}</div>
      <label class="fld">Nome<input data-cc="nome" value="${esc(x.quem)}" maxlength="90"></label>
      <label class="fld">CPF ou CNPJ (opcional)<input data-cc="doc" data-mask="doc" value="${esc(x.doc || '')}" inputmode="numeric"></label>
      <label class="fld">Ressalva (se houver)<textarea data-cc="ress" rows="2" placeholder="ex.: não concordo com a OC-03; a mancha já existia">${esc(x.ress || '')}</textarea></label>
      <div class="ass-prev">${x.img ? `<img data-foto="${x.img}" alt="Assinatura: ${esc(nomePapel(x.papel))}">` : '<span class="mini">Sem assinatura, a página sai com a linha em branco.</span>'}</div>
      <button type="button" class="btn sec" data-ca>${x.img ? 'Colher a assinatura de novo' : 'Colher a assinatura na tela'}</button>${x.img ? '<button type="button" class="btn link" data-ct>Tirar a assinatura</button>' : ''}</div>`;
  pagina('Conclusão e ciência', `${autoTexto(`Conclusão do ${palavra(v)}`, 'loc.conc', conclusaoLoc(v), 'concTec')}
    <h2 data-alvo="ciencia">Ciência das partes ${I('cieLoc')}</h2>
    <label class="chave"><span><b>Página para as partes assinarem</b><small>Sai no fim do ${palavra(v)}, com espaço para ressalva</small></span><input type="checkbox" role="switch" id="ciesw" ${liga ? 'checked' : ''}><i></i></label>
    ${liga ? `${l.map(bloco).join('')}<div class="fld"><span>Mais alguém assina?</span><div class="chips">${PAPEIS.map(([k, t]) => `<button type="button" class="chip" data-cp="${k}">+ ${t}</button>`).join('')}</div></div>` : ''}`);
  ligarCampos(de); ligarAuto('loc.conc', de); pintar(); const { app, $ } = C;
  // a linha que vem pronta só entra no trabalho quando alguém escreve ou assina
  const dono = el => { const i = +el.closest('[data-cie]').dataset.cie; if (!l[i].id) { const n = { id: db.uid(), papel: l[i].papel, nome: '', doc: '', ress: '', img: '', em: '', meta: null }; O.ass.push(n); l[i].id = n.id; } return O.ass.find(x => x.id === l[i].id); };
  const troca = async (id, img, meta = null) => { const velha = O.ass.find(x => x.id === id)?.img; await noTrabalho(v.id, w => { const y = w.loc.ass.find(z => z.id === id); if (!y) return false; Object.assign(y, { img, meta, em: img ? new Date().toISOString() : '' }); }); if (velha) C.soltarFoto(velha); };
  $('#ciesw').onchange = e => { O.cie = e.target.checked ? '' : 'nao'; C.salvar(); de(); };
  app.querySelectorAll('[data-cc]').forEach(el => el.addEventListener('input', () => { dono(el)[el.dataset.cc] = el.value; C.salvar(); }));
  app.querySelectorAll('[data-cp]').forEach(b => { b.onclick = () => { O.ass.push({ id: db.uid(), papel: b.dataset.cp, nome: '', doc: '', ress: '', img: '', em: '', meta: null }); C.salvar(); de(); }; });
  app.querySelectorAll('[data-cz]').forEach(b => { b.onclick = () => { const x = dono(b), faz = () => { if (x.img) C.soltarFoto(x.img); O.ass.splice(O.ass.indexOf(x), 1); C.salvar(); de(); }; if ([x.nome, x.doc, x.ress, x.img].some(cheio)) C.confirmar('Excluir esta pessoa da página de ciência?', 'Excluir', faz); else faz(); }; });
  app.querySelectorAll('[data-ca]').forEach(b => { b.onclick = async () => {
    const i = +b.closest('[data-cie]').dataset.cie, x = dono(b); C.salvar();
    const r = await assinar({ nome: esc(x.nome || l[i].quem), semPadrao: true, titulo: `Ciência: ${nomePapel(x.papel)}` }); if (!r?.blob) return;
    const id = db.uid(); await db.salvarFoto(id, r.blob); await troca(x.id, id, r.meta || null); de();
  }; });
  app.querySelectorAll('[data-ct]').forEach(b => { b.onclick = () => { const x = dono(b); C.confirmar(`Tirar a assinatura deste ${palavra(v)}?`, 'Tirar', async () => { await troca(x.id, ''); de(); }); }; });
}

export const TELAS_LOC = { entrega: telaEntrega, mudou: telaMudou, conc: telaConc };

// ---------- painel ----------
export function cartaoSaida() {
  const v = V(); if (!ehSaida(v)) return '';
  const R = resultado(v), G = porTipoMud(v), aberto = G[''].length, l = ORDEM_MUD.filter(k => k && G[k].length).map(k => `${NOMES_MUD[k].toLowerCase()}: ${G[k].length}`), f = ambientesOrdenados(v).reduce((s, a) => s + fotosSemPar(a).length, 0);
  return `<a class="cartao fino destaque-rev" href="#/v/${v.id}/mudou"><b>Comparação com a entrada de ${C.dataBR(v.loc.ent.data) || 'data não informada'} ${I('compLoc')}</b><span>${[...l, aberto && falta(`${aberto} a verificar`), f && `${plural(f, 'foto', 'fotos')} por repetir`].filter(Boolean).join(' · ') || (R.ant.length ? '' : 'nenhuma ocorrência na entrada')}</span></a>`;
}
export function cartoesAntes() {
  const v = V(), K = resumoChaves(v), M = medidores(v), sai = v.loc.fase === 'sai', lidos = M.filter(m => cheio(sai ? m.m.sai : m.m.ent)).length, cap = CAPACIDADE.filter(([k]) => cheio(v.loc.cap[k])).length;
  const ch = !K.l.length ? falta('listar as chaves') : sai ? (K.resp ? `${plural(K.dev, 'chave devolvida', 'chaves devolvidas')}${K.faltam.length ? ` · ${falta(`falta${K.faltam.reduce((s, x) => s + x.n, 0) > 1 ? 'm' : ''} ${K.faltam.reduce((s, x) => s + x.n, 0)}`)}` : ''}` : falta('contar as devolvidas')) : K.q ? plural(K.q, 'chave ou controle', 'chaves e controles') : falta('dizer quantas');
  return cartao('entrega', 'Chaves, medidores e capacidade', [ch, lidos ? plural(lidos, 'leitura', 'leituras') : falta('leituras'), cap ? `capacidade: ${plural(cap, 'dado', 'dados')}` : ''].filter(Boolean).join(' · '));
}
export function cartoesDepois() {
  const v = V(), c = ciencias(v), ass = c.filter(x => x.img).length;
  return `<h2>Fechamento</h2>${cartao('conc', 'Conclusão e ciência das partes', `${cheio(v.loc.conc) ? 'texto editado' : 'texto automático'} · ${v.loc.cie === 'nao' ? 'sem página de ciência' : ass ? `${ass} de ${c.length} assinaram na tela` : 'ciência para assinar no papel'}`)}`;
}
export const resumoFicha = n => { const v = V(); if (!pedeMudanca(v)) return ''; const t = nomeMud(v, n); return t ? ` · ${t.toLowerCase()}` : ` · ${falta(ehSaida(v) && !n.novaRev && !n.rev?.s ? 'comparar' : 'dizer o tipo da mudança')}`; };
export function ajudaItem(it) {
  const v = V(), S = ehSaida(v);
  return `<h2>${esc(it.o)}</h2><p>${esc(it.c)}</p>${it.instr ? `<p class="mini"><b>O que usar:</b> ${esc(it.instr)}.</p>` : ''}<p><b>O que costuma aparecer</b></p><ul class="passos">${(it.ex || []).map(t => `<li>${esc(t)}</li>`).join('')}</ul>
    <p class="mini">${S ? 'Se algo está diferente da entrada, marque <b>MUDOU</b>, fotografe do mesmo ponto e diga o tipo da mudança.' : 'Viu um destes sinais? Marque <b>COM DEFEITO</b> e fotografe de perto e de longe.'}</p>`;
}
