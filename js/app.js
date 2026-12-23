// FMM Vistorias — protótipo 2.5 (recebimento de imóvel, de obra e de áreas comuns; inspeção predial; investigação de manifestações patológicas; vistoria cautelar; revistoria)
import * as db from './db.js';
import * as trena from './trena.js';
import * as cfg from './config.js';
import { assinar } from './desenho.js';
import { editarCroqui } from './croqui.js';
import { anotarFoto } from './anotacao.js';
import { enquadrarFoto } from './enquadrar.js';
import { COMO_TESTAR } from './comotestar.js';
import { COMO_MAIS, OQUE } from './comotestar2.js';
import { TIPOS_AMBIENTE, AMBIENTES_SUGERIDOS, AMBIENTES_AREAS, MOTIVOS_NA, TIPOS_LAUDO, TIPOS_IMOVEL, CONDICOES, PACOTES, pacote, docsDe, gruposDoAmbiente, acharItem, ITENS_SEPARADOS } from './roteiro.js';
import { PACOTES_PADRAO } from './pacotes.js';
import { TIPOS_AMB_CAUTELAR, AMBIENTES_CAUTELAR, ROTULOS_CAUTELAR, CONSERVACAO, anomalias, acharAnom, classeFissura } from './roteiro-cautelar.js';
import { inspecaoVazia } from './roteiro-inspecao.js';
import { investVazia } from './roteiro-investigacao.js';
import { plural } from './analise.js';
import * as Tec from './tecnico.js';
import { telaNormas } from './telanormas.js';
import { pendencias, situacao, SECOES } from './pendencias.js';
import { numerarNCs, progressoAmbiente, ambientesOrdenados, pavNome, pavDe, nomeAmb, plantaDoAmb, todasFotos, idsPlanta, prefixo } from './laudo.js';

// ---------- máscaras: telefone, CPF/CNPJ ----------
const digitos = s => String(s || '').replace(/\D/g, '');
export function mascaraTel(s) {
  const d = digitos(s).slice(0, 11);
  if (!d) return '';
  if (d.length <= 2) return `(${d}`;
  const dd = d.slice(0, 2), n = d.slice(2);
  if (d.length === 11) return `(${dd}) ${n.slice(0, 5)}-${n.slice(5)}`; // celular
  return n.length > 4 ? `(${dd}) ${n.slice(0, 4)}-${n.slice(4)}` : `(${dd}) ${n}`; // fixo (ou celular ainda sendo digitado)
}
export function mascaraDoc(s) {
  const d = digitos(s).slice(0, 14);
  if (d.length <= 11) return d.replace(/^(\d{3})(\d)/, '$1.$2').replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3').replace(/\.(\d{3})(\d{1,2})$/, '.$1-$2');
  return d.replace(/^(\d{2})(\d)/, '$1.$2').replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3').replace(/\.(\d{3})(\d)/, '.$1/$2').replace(/(\d{4})(\d{1,2})$/, '$1-$2');
}
function docValido(s) {
  const d = digitos(s);
  const dv = (base, pesos) => { const r = base.split('').reduce((t, n, i) => t + +n * pesos[i], 0) % 11; return r < 2 ? 0 : 11 - r; };
  if (d.length === 11 && !/^(\d)\1+$/.test(d)) {
    const p1 = [10, 9, 8, 7, 6, 5, 4, 3, 2], p2 = [11, 10, 9, 8, 7, 6, 5, 4, 3, 2];
    return dv(d.slice(0, 9), p1) === +d[9] && dv(d.slice(0, 10), p2) === +d[10];
  }
  if (d.length === 14 && !/^(\d)\1+$/.test(d)) {
    const p1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2], p2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    return dv(d.slice(0, 12), p1) === +d[12] && dv(d.slice(0, 13), p2) === +d[13];
  }
  return false;
}
function ligarMascaras(raiz = app) {
  raiz.querySelectorAll('[data-mask]').forEach(el => {
    const f = el.dataset.mask === 'tel' ? mascaraTel : mascaraDoc;
    const dica = el.parentElement.querySelector('.dica-doc');
    const ver = () => { if (!dica) return; const n = digitos(el.value).length; dica.textContent = !n ? '' : (n === 11 || n === 14) ? (docValido(el.value) ? `${n === 11 ? 'CPF' : 'CNPJ'} válido ✓` : `Confira o ${n === 11 ? 'CPF' : 'CNPJ'}: os dígitos não conferem`) : ''; dica.classList.toggle('t', (n === 11 || n === 14) && !docValido(el.value)); };
    el.addEventListener('input', () => { const v = f(el.value); if (v !== el.value) { el.value = v; el.dispatchEvent(new Event('input')); } ver(); });
    ver();
  });
}

const $ = s => document.querySelector(s);
const app = $('#app');
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const hojeLocal = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const dataBR = d => d ? d.split('-').reverse().join('/') : '';

let V = null;
let timer = null;
const urls = new Map();

let pendente = null;   // o que falta gravar: guardado à parte, porque a pessoa pode mudar de tela antes dos 0,3 s
async function gravarJa() { clearTimeout(timer); const v = pendente; pendente = null; if (!v) return; await db.salvarVistoria(v); const s = $('#salvo'); if (s) s.textContent = 'salvo ✓'; }
function salvar() {
  clearTimeout(timer); if (pendente && pendente !== V) db.salvarVistoria(pendente); pendente = V;
  const s = $('#salvo'); if (s) s.textContent = 'salvando…';
  timer = setTimeout(gravarJa, 300);
}
addEventListener('pagehide', gravarJa); document.addEventListener('visibilitychange', () => { if (document.hidden) gravarJa(); });
async function urlFoto(id) {
  if (!urls.has(id)) { const b = await db.lerFoto(id); urls.set(id, b ? URL.createObjectURL(b) : ''); }
  return urls.get(id);
}
function toast(msg, ms = 2800) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('on');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), ms);
}

// Textos dos botões "i"
const INFO = {
  tipoImovel: ['Tipo de imóvel', 'Escolha o que está sendo vistoriado. O app usa essa resposta para:\n- sugerir os ambientes;\n- ligar os grupos de itens mais comuns daquele imóvel;\n- escrever a descrição no laudo.\nSe você trocar o tipo depois, os pacotes voltam ao padrão do novo tipo. Confira a lista de pacotes.'],
  pacotes: ['Pacotes de itens', 'Um pacote é um grupo de verificações do imóvel como um todo (telhado, bombas, incêndio…). Ele é verificado uma vez só e não se repete em cada ambiente.\n- O app já liga os mais comuns para o tipo de imóvel.\n- Ligue ou desligue conforme o que existe no local.\n- Na dúvida, deixe ligado: dentro dele dá para marcar um item como "Inexistente".'],
  complementos: ['Complementos', 'São verificações extras, usadas só em alguns imóveis:\n- Alto padrão: banheira de hidromassagem, piso aquecido, automação, pedras naturais.\n- Unidade acessível: medidas da NBR 9050 (norma de acessibilidade), como largura das portas e altura do lavatório.\nLigue só se o imóvel tiver esses itens ou se o contrato pedir.'],
  pavs: ['Pavimentos e blocos', 'Use em prédios. Cada pavimento, faixa de andares iguais (ex.: 3º ao 10º) ou bloco vira uma pasta, com ambientes, planta e croqui próprios.\nO que atende o prédio inteiro (elevador, incêndio, para-raios) não entra aqui: fica nos pacotes e é verificado uma vez.'],
  amostra: ['Unidades por amostragem', 'Quando há muitas unidades, vistoria-se uma parte delas.\nCritério da empresa:\n- no mínimo 10% das unidades, arredondado para cima, e nunca menos de 3;\n- ao menos uma de cada planta;\n- andares baixo, intermediário e último.\nO app faz o sorteio e guarda o registro. O laudo informa que a amostragem não é estatística, ou seja, o resultado vale para as unidades vistas.'],
  lay: ['Arranjo das fotos', 'Escolha como as fotos desta ficha aparecem no laudo:\n- Automático: o app decide pela quantidade. Use este se tiver dúvida.\n- Par: duas lado a lado.\n- Três: três em linha.\n- Grade: duas por linha, em duas linhas.\n- Destaque: uma grande e duas pequenas.\n- Termográfica: foto comum e foto térmica lado a lado, com a mesma altura.\n- Faixa: foto larga ocupando a página.'],
  tolDim: ['Tolerância das dimensões', 'É a diferença aceita entre a medida do projeto e a medida no local, em porcentagem.\nExemplo: com 5%, um quarto de 3,00 m no projeto é aceito entre 2,85 m e 3,15 m.\nFora disso, o app sugere registrar uma não conformidade. Confira o contrato e combine o valor com o responsável técnico.'],
  engenheiro: ['Quem fez a vistoria', 'Selecione quem foi ao local e escreveu o laudo. Pode ser engenheiro, arquiteto, técnico em edificações ou estagiário.\nO responsável técnico da empresa é outra pessoa no laudo: ele aparece sempre, em todos os documentos. Quem não pode assinar sozinho, como o estagiário, precisa da assinatura dele.\nPara incluir alguém, use "editar a equipe".'],
  cautelarObj: ['O que será vistoriado', 'A vistoria cautelar registra como o vizinho estava antes da obra. Faça um laudo para cada:\n- Edificação: uma casa, um prédio ou um galpão, por dentro e por fora;\n- Via pública: um trecho de rua, com pista, guias, calçadas, drenagem e sinalização.'],
  ocupante: ['Proprietário ou ocupante', 'É quem abriu a porta e acompanhou a vistoria: dono, inquilino, síndico ou responsável.\nNão precisa ser quem contratou. Na cautelar, quem contrata costuma ser a obra ao lado.\nPeça o nome completo e diga que o laudo só registra o estado do imóvel, sem apontar culpados.'],
  anom: ['Tipo de anomalia', 'Anomalia é o defeito encontrado. Escolha na lista o que mais se parece com o que você vê.\nPara fissuras, encoste o fissurômetro (cartão com linhas de várias larguras) e digite a abertura em milímetros: o app escolhe sozinho entre fissura, trinca, rachadura, fenda ou brecha.'],
  revisao: ['Revistoria', 'É a volta ao imóvel depois dos reparos.\n- O app copia o laudo anterior, que continua guardado como estava.\n- Em cada não conformidade, marque: corrigida, parcialmente corrigida ou não corrigida.\n- Tire uma foto nova do mesmo ponto e do mesmo ângulo da anterior.\n- Defeito que não existia antes entra como não conformidade nova.'],
  opcionais: ['Opcionais do laudo', 'Ligue só o que vai entrar neste laudo:\n- ART: anexa o PDF do documento de responsabilidade técnica.\n- Croqui: a planta do imóvel, com o número de cada não conformidade no lugar certo.\n- Fotos gerais: fachada, entrada e porta da unidade.\n- Medição de áreas: largura, comprimento e altura dos ambientes, comparados com o projeto ou memorial.\nDá para ligar ou desligar depois, sem perder o que já foi feito.'],
  condicao: ['Condição do contratante', 'É a relação de quem contratou com o imóvel: proprietário, síndico, representante…\nO app ajusta o texto do laudo ao tratamento escolhido. Com "Sra.", por exemplo, escreve "proprietária" e "inscrita".'],
  doc: ['CPF ou CNPJ', 'Digite só os números: o app coloca os pontos e o traço. São 11 números para CPF e 14 para CNPJ.\nSe aparecer aviso, algum número foi digitado errado: confira com o documento.'],
  assinatura: ['Equipe e assinaturas', 'Cadastre aqui quem faz vistorias, com cargo e registro profissional (CREA, CAU ou CFT).\nPara assinar:\n- use a caneta ou o dedo no espaço da tela;\n- assine com o aparelho deitado, para ter mais espaço;\n- se errar, use a borracha ou limpe e refaça.\nA assinatura fica salva neste aparelho e entra no fim do laudo, acima do nome.'],
  status: ['Como marcar cada item', 'Olhe ou teste o item e toque em uma opção:\n- Conforme: foi verificado e está certo.\n- Não conforme: tem defeito ou está diferente do previsto. O app abre a ficha para descrever e fotografar.\n- Inexistente: este ambiente não tem esse item (ex.: não há forro).\n- Não avaliado: o item existe, mas não deu para verificar (sem água, sem energia, sem acesso). Escolha o motivo.\nO "i" de cada item mostra o passo a passo do teste. Na dúvida entre conforme e não conforme, fotografe e fale com o responsável técnico.'],
  statusCaut: ['Como marcar cada item', 'Na cautelar não se julga se está certo ou errado: registra-se o que existe.\n- Sem anomalia: foi olhado e não há dano visível.\n- Com anomalia: há fissura, mancha ou outro dano. O app abre a ficha para descrever, medir e fotografar.\n- Inexistente: o local não tem esse item.\n- Não verificado: existe, mas não deu para ver (móveis, sem acesso, não autorizado). Escolha o motivo.\nRegistre também os danos pequenos e antigos: é o que permite comparar depois da obra.'],
  titulo: ['Título', 'Escreva em poucas palavras o elemento e o defeito.\n- Bom: "Caimento insuficiente do piso do box".\n- Evite: "Problema no banheiro" (vago) ou "Piso mal feito" (opinião).\nNão escreva a causa nem a palavra "vício": no recebimento, o laudo só constata (NBR 13752, 7.3.3.6).'],
  local: ['Local exato', 'Descreva de um jeito que outra pessoa ache o ponto sem você.\n- Diga a parede, o canto e a altura.\n- Exemplo: "parede da janela, a 1,20 m do piso, à direita".\nO nome do ambiente já entra sozinho.'],
  descricao: ['Descrição no laudo', 'O app monta o texto com o título e o local. Complete, se precisar, com:\n- tamanho ou quantidade (ex.: "em 4 peças");\n- como foi constatado (ex.: "por percussão com martelo").\nDescreva só o que viu e mediu, sem opinião. Depois que você edita à mão, o app não refaz mais o texto sozinho.'],
  requisito: ['Requisito de referência', 'É a regra que o item deveria atender: uma norma técnica, com o número do item, ou o memorial descritivo (a lista de materiais prometidos).\nO app já sugere quando há critério no roteiro. Se não souber qual norma usar, deixe a sugestão ou deixe em branco e consulte o responsável técnico. Não invente número de norma.'],
  medida: ['Valor medido', 'Digite o número lido no instrumento indicado, na unidade que aparece ao lado (mm, m ou %).\n- Meça duas vezes e anote o pior resultado.\n- Fotografe o instrumento no local, com o número visível.\n- Medidas em metros podem vir direto da trena com Bluetooth.'],
  destaque: ['Destaque', 'Chama a atenção para o que é mais urgente:\n- Uso: impede ou atrapalha o uso normal (tomada sem energia, porta que não fecha).\n- Segurança: pode machucar alguém (guarda-corpo solto, falta de DR no quadro).\n- Nenhum: os demais casos, como defeitos de acabamento.\nSe houver risco imediato, avise o responsável na hora, sem esperar o laudo.'],
  croqui: ['Local no croqui', 'Toque na planta, no ponto onde está o defeito. Aparece um número, o mesmo que identifica a não conformidade no laudo.\nTocou no lugar errado? Toque de novo no ponto certo.'],
  medAmb: ['Medidas do ambiente', 'Como medir:\n- Encoste a trena numa parede e aponte para a parede em frente, reta, a cerca de 1 m do piso.\n- Largura e comprimento são de face a face, ou seja, só o espaço livre entre as paredes prontas.\n- Pé-direito é a altura do piso pronto até o teto ou forro.\nCom a trena conectada, toque no campo e meça: o valor entra sozinho. Sem ela, digite.\nA área é calculada pelo app (largura × comprimento). Se o ambiente for em L, acrescente outra parte ou pinte a área no croqui.\nOs campos "no projeto" são opcionais e servem para comparar com a planta. Tudo sai no quadro de áreas do laudo.'],
  fotos: ['Fotos', 'Tire pelo menos duas por não conformidade:\n- uma de longe, para mostrar onde é;\n- uma de perto, com o defeito nítido e, se houver medida, o instrumento encostado.\nNa legenda, diga o que a foto mostra (ex.: "água parada após o teste"). Em Anotar, use setas e círculos para apontar o defeito.\nEvite pessoas, documentos e objetos pessoais na foto. Se aparecerem, use Anotar › Ocultar: a área fica borrada no laudo e no pacote de fotos. A foto original, sem borrão, continua só neste aparelho e na cópia de segurança.'],
  emitir: ['Para emitir', 'O app confere o que falta antes de gerar o laudo.\n- Vermelho: faz falta no laudo (item sem resposta, ficha sem foto, contratante sem nome).\n- Amarelo: vale conferir, mas o laudo sai completo sem isso.\n- Verde: nada a fazer.\nToque numa pendência para ir direto ao lugar onde ela se resolve. Depois use o botão "‹ Pendências" para voltar aqui.\nO app não impede a emissão: a decisão é sua.'],
  arquivos: ['Outros arquivos', 'Acompanham o laudo e são opcionais:\n- Planilha: abre no Excel ou no Google Planilhas, com uma linha para cada registro e colunas para responsável, prazo e situação. Serve para cobrar os reparos.\n- Fotos: um arquivo .zip com as fotos como saem no laudo, com o número da ficha no nome.\nO laudo assinado continua sendo o documento técnico.'],
  modelos: ['Meus modelos', 'São os textos que você já usou e quer aproveitar.\n- Guardar: salva o texto desta ficha para este item do checklist. Na inspeção predial, a análise vai junto: causas, origem, prioridade e tratamento.\n- Usar: na próxima ficha do mesmo item, o texto entra pronto, já com o nome do ambiente certo.\nConfira sempre o texto antes de emitir. Medidas, local e fotos não são guardados. Os modelos ficam neste aparelho.'],
  repetir: ['Repetir em outro lugar', 'Use quando o mesmo defeito aparece em mais de um ambiente. O app cria uma ficha em cada lugar escolhido, com o mesmo título, requisito e destaque.\nO local exato, a medida e a foto ficam em branco, porque são próprios de cada lugar. O que faltar aparece em "Para emitir".'],
};
Object.assign(INFO, Tec.INFO_TEC);
// monta o texto do "i": linhas que começam com "- " viram lista
function textoInfo(k) {
  const [t, s] = INFO[k] || ['Ajuda', 'Sem informação para este campo.']; let h = '', lista = false;
  s.split('\n').forEach(l => { const it = l.startsWith('- '); if (it !== lista) { h += it ? '<ul class="passos">' : '</ul>'; lista = it; } const x = esc(it ? l.slice(2) : l), m = it && x.match(/^([^:.(]{2,28}):(.*)$/s); h += it ? `<li>${m ? `<b>${m[1]}:</b>${m[2]}` : x}</li>` : `<p>${x}</p>`; });
  return `<h2>${esc(t)}</h2>${h}${lista ? '</ul>' : ''}`;
}
const btnI = k => `<button class="i" type="button" data-ajuda="${k}" aria-label="Ajuda: ${INFO[k]?.[0] || ''}">i</button>`;
// um só ouvinte para todas as telas: nenhum "i" fica sem funcionar por falta de ligação na tela
document.addEventListener('click', e => { const b = e.target.closest?.('[data-ajuda]'); if (!b) return; e.preventDefault(); e.stopPropagation(); modal(textoInfo(b.dataset.ajuda), [{ t: 'Entendi', prim: true, f: () => {} }]); }, true);
// Cargos sugeridos (o campo aceita qualquer texto); o registro muda conforme o conselho: CREA, CAU ou CFT
const CARGOS = ['Engenheiro Civil', 'Engenheira Civil', 'Arquiteto e Urbanista', 'Arquiteta e Urbanista', 'Técnico em Edificações', 'Técnica em Edificações', 'Engenheiro de Segurança do Trabalho', 'Engenheira de Segurança do Trabalho', 'Tecnólogo em Construção Civil', 'Tecnóloga em Construção Civil', 'Estagiário(a) de Engenharia'];

function novaVistoria(tipoLaudo, objeto = 'edificacao') {
  const E = cfg.ler(), eng = E.engenheiros[0];
  if (tipoLaudo === 'croqui') return normalizar({ id: db.uid(), criadoEm: new Date().toISOString(), tipoLaudo, revisao: 'R00', numero: '', ambientes: [], ncs: [], pacotes: [], equipamentos: [], responsavel: { nome: eng.nome, titulo: eng.titulo, crea: eng.crea, engId: eng.id, art: '' } });
  const caut = tipoLaudo === 'cautelar', insp = tipoLaudo === 'inspecao', inv = tipoLaudo === 'patologia';
  const nomeG = caut ? (objeto === 'viario' ? 'Geral do logradouro' : 'Geral da edificação') : tipoLaudo === 'areas' || insp ? 'Geral da edificação' : 'Geral do imóvel';
  const tipoIm = tipoLaudo === 'areas' || insp ? 'edificio' : tipoLaudo === 'obra' || caut ? 'casa' : 'apartamento';
  const v = normalizar({
    id: db.uid(), criadoEm: new Date().toISOString(), tipoLaudo, revisao: 'R00', numero: `000/${new Date().getFullYear()}`,
    ambientes: inv ? [] : [{ id: db.uid(), nome: nomeG, sigla: 'GERAL', tipo: 'G', itens: {}, extras: [] }], ncs: [],
    cliente: tipoLaudo === 'areas' || insp ? { tratamento: 'Sr.', condicao: 'sindico' } : caut ? { tratamento: 'Empresa', condicao: 'representante' } : undefined,
    imovel: { tipo: tipoIm },
    cautelar: caut ? { objeto } : undefined,
    opcionais: insp ? { art: true } : undefined,   // a inspeção predial exige ART ou RRT
    pacotes: caut || insp || inv ? [] : [...(PACOTES_PADRAO[tipoIm] || [])],
    responsavel: { nome: eng.nome, titulo: eng.titulo, crea: eng.crea, engId: eng.id, art: '' },
    equipamentos: E.equipamentos.filter(e => e.marcado).map(e => e.id),
  });
  if (caut || insp || inv) v.vistoria.gas = v.vistoria.energia = v.vistoria.agua = true;
  sincronizarPacotes(v);
  return v;
}
// Completa campos de versões anteriores
function normalizar(v) {
  v.tipoLaudo ??= 'recebimento';
  v.cliente = { tratamento: 'Sr.', nome: '', cpf: '', exibirCpf: false, condicao: 'proprietario', telefone: '', email: '', ...v.cliente };
  if (!CONDICOES.some(c => c.id === v.cliente.condicao)) v.cliente.condicao = /promitente/.test(v.cliente.condicao) ? 'promitente' : /s[ií]ndic/.test(v.cliente.condicao) ? 'sindico' : 'proprietario';
  v.imovel = { tipo: 'apartamento', unidade: '', empreendimento: '', construtora: '', endereco: '', cidade: '', areaMemorial: '', ...v.imovel };
  v.vistoria = { data: hojeLocal(), acompanhantes: '', representante: '', energia: true, agua: true, gas: false, naoAcessados: '', ...v.vistoria };
  v.pacotes ??= []; v.pavs ??= []; v.historico ??= [];
  v.documentos = { ...Object.fromEntries(docsDe(v).map(d => [d.k, !!d.pad])), ...v.documentos };
  v.responsavel = { ...cfg.ler().resp, art: '', ...v.responsavel };
  v.opcionais = { art: false, croqui: false, fotosImovel: true, tolDim: '1', passos: true, ...v.opcionais };
  v.equipamentos ??= cfg.ler().equipamentos.filter(e => e.marcado).map(e => e.id);
  v.fotosImovel ??= []; v.artFotos ??= []; v.planta ??= null; v.assinatura ??= null;
  if (v.tipoLaudo === 'cautelar') v.cautelar = { objeto: 'edificacao', ocupante: '', ocupanteCond: 'Proprietário(a)', ocupanteTel: '', uso: 'Residencial', pavimentos: '', idade: '', estrutura: '', cobertura: '', padrao: '', conservacao: '', extensao: '', largura: '', pavimento: '', calcadas: '', drenagem: '', trafego: '', assOcupante: null, ...v.cautelar, obra: { desc: '', executora: '', endereco: '', distancia: '', inicio: '', ...(v.cautelar?.obra || {}) } };
  if (Tec.ehInsp(v)) { const o = v.inspecao || {}, p = inspecaoVazia(); v.inspecao = { ...p, ...o, resp: { ...p.resp, ...o.resp }, usoEd: { ...p.usoEd, ...o.usoEd }, prox: { ...p.prox, ...o.prox } }; }
  if (Tec.ehInv(v)) v.invest = { ...investVazia(), ...v.invest };
  if (v.tipoLaudo === 'croqui') { v.croqui = { titulo: 'Croqui da edificação', assunto: '', obs: '', mostrarAutor: true, papel: 'A4', orient: 'auto', modo: 'tec', folhas: [], ...v.croqui }; if (!v.croqui.folhas.length) v.croqui.folhas.push({ id: db.uid(), nome: '', planta: null }); }
  v.lista ??= ITENS_SEPARADOS().some(id => v.ambientes.some(a => a.itens?.[id]?.s)) ? 1 : 2;
  v.ncs.forEach(n => { n.medida2 ??= ''; if (n.descricao?.includes('{local preciso}')) n.descricao = ''; });
  return v;
}
const feminino = () => V.cliente.tratamento === 'Sra.' || V.cliente.tratamento === 'Empresa';
const ehCaut = () => V.tipoLaudo === 'cautelar';
const ehVia = () => ehCaut() && V.cautelar.objeto === 'viario';
const rotFotos = () => `Fotos gerais d${ehVia() ? 'a via' : Tec.ehInsp(V) ? 'a edificação' : 'o imóvel'}`;
// na inspeção e na investigação, o prédio não é só as áreas comuns
const nomeTipo = t => (t?.id === 'edificio' && Tec.ehTec(V) ? 'Edifício ou condomínio' : t?.nome);
const termoNC = (pl = false) => Tec.perfil(V)?.termo[pl ? 1 : 0] || (ehCaut() ? (pl ? 'anomalias' : 'anomalia') : (pl ? 'não conformidades' : 'não conformidade'));
// nome do trabalho na lista do início e no topo do painel
const nomeTrab = v => (Tec.ehTec(v) ? [v.imovel.empreendimento, v.imovel.unidade].filter(Boolean).join(' · ') || v.imovel.endereco || (Tec.ehInsp(v) ? 'Edificação' : 'Imóvel')
  : v.tipoLaudo === 'croqui' ? `${v.croqui.titulo || 'Croqui'}${v.imovel.endereco ? ` · ${v.imovel.endereco}` : ''}` : v.tipoLaudo === 'cautelar' ? `${v.cautelar?.objeto === 'viario' ? 'Via pública' : 'Edificação'} · ${v.imovel.endereco || 'endereço?'}` : `${v.imovel.empreendimento || 'Sem empreendimento'} · ${v.imovel.unidade || 'unidade?'}`);
// Cada pacote ligado vira um "ambiente" de itens (tipo P), antes do geral. O pacote I (documentos) só soma documentos.
function sincronizarPacotes(v) {
  for (const id of v.pacotes) {
    const p = pacote(id);
    if (!p?.grupos.length || v.ambientes.some(a => a.tipo === 'P' && a.pac === id)) continue;
    const g = v.ambientes.findIndex(a => a.tipo === 'G');
    v.ambientes.splice(g < 0 ? v.ambientes.length : g, 0, { id: db.uid(), nome: p.nome, sigla: p.sigla, tipo: 'P', pac: id, itens: {}, extras: [] });
  }
  v.documentos = { ...Object.fromEntries(docsDe(v).map(d => [d.k, !!d.pad])), ...v.documentos };
}
const excluirFotosNC = n => { n.fotos.forEach(excluirFotoAnot); (n.rev?.fotos || []).forEach(excluirFotoAnot); };
// retira fichas com as fotos e desfaz a ligação delas com os ensaios e as causas da investigação
const tirarNCs = l => { l.forEach(excluirFotosNC); const ids = new Set(l.map(n => n.id)); V.ncs = V.ncs.filter(n => !ids.has(n.id)); if (V.invest) [...V.invest.hip, ...V.invest.ens].forEach(x => { x.ncs = (x.ncs || []).filter(k => !ids.has(k)); }); };

// ---------- rotas ----------
const TELAS_TEC = /^(edif|docs|manut|conc|relato|causas|terapia)$/;   // telas em que o último trecho do endereço é um campo
async function rota() {
  document.querySelectorAll('.modal.jan').forEach(m => m.remove());   // "voltar" do aparelho com uma pergunta aberta: ela sai junto com a tela
  trena.receberEm(null); await gravarJa();
  const p = location.hash.replace(/^#\/?/, '').split('/');
  const alvo = p[0] === 'v' ? (p[2] === 'a' || p[2] === 'nc' ? p[4] : p[2] === 'dados' || TELAS_TEC.test(p[2]) ? p[3] : '') : '';
  if (p[0] !== 'v' || !p[2] || p[2] === 'pend' || p[2] === 'laudo' || p[2] === 'previa') dePend = false;
  $('#volta-pend')?.remove();
  if (dePend) document.body.insertAdjacentHTML('beforeend', `<a id="volta-pend" class="btn prim" href="#/v/${esc(p[1])}/pend">‹ Pendências</a>`);
  if (alvo) setTimeout(() => irPara(p[2], alvo), 80);
  if (p[0] === 'nova') return telaTipoLaudo();
  if (p[0] === 'empresa') { V = null; return p[1] === 'normas' ? telaNormas(CTX) : telaEmpresa(); }
  if (p[0] === 'v' && p[1]) {
    if (!V || V.id !== p[1]) { const v = await db.lerVistoria(p[1]); V = v && normalizar(v); }
    if (!V) { location.hash = ''; return; }
    if (V.tipoLaudo === 'croqui') return telaCroqui();
    const t = { dados: telaDados, fotos: telaFotosImovel, art: telaArt, laudo: () => telaLaudo(), previa: () => telaLaudo(true), pavs: telaPavs, rev: telaRevistoria, pend: telaPendencias };
    if (p[2] === 'planta') return telaPlanta(p[3] || null);
    if (t[p[2]]) return t[p[2]]();
    if (p[2] === 'a' && p[3]) return telaAmbiente(p[3]);
    if (p[2] === 'nc' && p[3]) return telaNC(p[3]);
    if (Tec.temTela(V, p[2])) return Tec.abrirTela(p[2], p[3]);
    return telaVistoria();
  }
  V = null;
  return telaInicio();
}
window.addEventListener('hashchange', rota);
// quem veio da lista de pendências: a tela abre no campo certo, e um botão leva de volta à lista
let dePend = false;
function irPara(tela, alvo) {
  const el = tela === 'dados' ? app.querySelector(alvo === 'numero' ? '[data-raiz="numero"]' : `[data-c="${CSS.escape(alvo)}"]`)
    : TELAS_TEC.test(tela) ? app.querySelector(`[data-c="${CSS.escape(alvo)}"]`) || Tec.abrirSecao(alvo)
      : tela === 'a' ? app.querySelector({ itens: '.item:not(.feito)', foto: '.fotogeral', medidas: '.med-amb' }[alvo] || '#nada')
        : app.querySelector({ titulo: '[data-n="titulo"]', local: '[data-n="local"]', fotos: '#cam', croqui: '#marcar', revistoria: '.rev-bloco' }[alvo] || '#nada') || (Tec.ehTec(V) ? Tec.abrirSecao(alvo) : null);
  if (!el) return;
  const cx = el.id === 'cam' ? el.closest('.linha2') : el.closest('.fld') || el;
  cx.style.scrollMarginTop = '72px'; cx.scrollIntoView({ block: cx.offsetHeight > innerHeight * .6 ? 'start' : 'center' });   // bloco alto: começa pelo título, abaixo da barra
  cx.classList.add('aqui'); setTimeout(() => cx.classList.remove('aqui'), 2600);
  if (el.matches('input:not([type=file]),textarea')) el.focus({ preventScroll: true });
}

function topo(titulo, voltar) {
  return `<header class="topo">${voltar ? `<a class="voltar" href="${voltar}" aria-label="Voltar">‹</a>` : '<img src="assets/fmm-logo-simbolo-terracota.svg" class="logo" alt="FMM">'}
    <h1>${esc(titulo)}</h1><span id="salvo" class="salvo"></span></header>`;
}

// ---------- início ----------
async function telaInicio() {
  const lista = (await db.listarVistorias()).map(normalizar).sort((a, b) => (b.atualizadoEm || '').localeCompare(a.atualizadoEm || ''));
  const sit = new Map(lista.map(v => [v, situacao(v)]));
  const GR = [['todos', 'Todos'], ['andamento', 'Em andamento'], ['emitido', 'Emitidos'], ['croqui', 'Croquis']].map(([k, t]) => [k, t, lista.filter(v => k === 'todos' || sit.get(v).grupo === k).length]).filter(g => g[2]);
  let filtro = sessionStorage.getItem('fmm-filtro') || 'todos', busca = ''; if (!GR.some(g => g[0] === filtro)) filtro = 'todos';
  const etapas = s => (s.etapas ? `<span class="etapas" aria-label="Etapas">${['Dados', 'Vistoria', 'Emissão'].map((t, i) => `<span class="et e${s.etapas[i]}"><i></i>${t}${i === 1 && s.etapas[1] === 1 ? ` ${s.pct}%` : ''}</span>`).join('')}</span>` : '');
  const resumo = (v, s) => (!s.etapas ? '' : s.grupo === 'emitido' ? `<span class="mini">PDF gerado em ${dataBR(v.emitidoEm)}${s.abertos ? ` · <b class="t">${s.abertos} itens sem resposta</b>` : ""}</span>` : `<span class="mini">Próximo passo: <b class="t">${esc(s.prox)}</b>${s.dias > 4 ? ` · sem mudanças há ${s.dias} dias` : ''}</span>`);
  const semAc = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const textoDe = v => semAc([v.numero, v.cliente.nome, v.imovel.empreendimento, v.imovel.unidade, v.imovel.endereco, v.imovel.cidade, v.imovel.construtora, v.croqui?.titulo, dataBR(v.vistoria.data)].join(' '));
  app.innerHTML = `${topo('FMM Vistorias')}
  <main class="pad">
    <a class="btn prim grande" href="#/nova">+ Nova vistoria ou croqui</a>
    <a class="cartao fino" href="#/empresa"><b>Empresa</b><span>Dados da empresa, logo e cores do laudo, responsável técnico, assinatura e equipamentos</span></a>
    <h2>Trabalhos neste aparelho <small>${lista.length}</small></h2>
    ${lista.length > 3 ? '<input class="txt-in" id="busca" type="search" placeholder="Procurar por nome, endereço, unidade ou nº do laudo" aria-label="Procurar trabalho">' : ''}
    ${GR.length > 2 ? `<div class="chips filtros">${GR.map(([k, t, n]) => `<button class="chip ${filtro === k ? 'on' : ''}" data-gr="${k}">${t} <small>${n}</small></button>`).join('')}</div>` : ''}
    <div class="lista" id="trabs">${lista.map((v, i) => `<a class="cartao" data-i="${i}" href="#/v/${v.id}">
        <span class="mini t">${esc(TIPOS_LAUDO.find(t => t.id === v.tipoLaudo)?.nome)}</span>
        <b>${esc(nomeTrab(v))}</b>
        <span>${esc(v.cliente.nome || 'Contratante não informado')} · ${dataBR(v.revistoria?.data || v.vistoria.data)}</span>
        <span class="mini">${v.tipoLaudo === 'croqui' ? plural(v.croqui.folhas.filter(f => f.planta).length, 'desenho', 'desenhos') : `${v.ambientes.filter(a => a.tipo !== 'G' && a.tipo !== 'P').length} ${Tec.ehTec(v) ? 'locais' : 'ambientes'} · ${v.ncs.length} ${prefixo(v)} · laudo ${esc(v.numero)} <b class="t">${esc(v.revisao)}</b>`}</span>${etapas(sit.get(v))}${resumo(v, sit.get(v))}</a>`).join('') || '<p class="vazio">Nenhuma vistoria ou croqui ainda.</p>'}</div>
    <p class="vazio" id="nadaf" hidden>Nenhum trabalho encontrado.</p>
    <label class="btn sec">Importar cópia de segurança (.json)<input type="file" accept=".json,application/json" id="imp" hidden></label>
    <p class="nota">Protótipo 2.5 · os dados ficam neste aparelho e funcionam sem internet. Faça a cópia de segurança de cada vistoria.</p>
  </main>`;
  const filtrar = () => { let n = 0; app.querySelectorAll('#trabs [data-i]').forEach(el => { const v = lista[+el.dataset.i], ok = (filtro === 'todos' || sit.get(v).grupo === filtro) && semAc(busca).split(/\s+/).every(p => textoDe(v).includes(p)); el.hidden = !ok; n += ok; }); $('#nadaf').hidden = !!n || !lista.length; };
  app.querySelectorAll('[data-gr]').forEach(b => b.onclick = () => { filtro = b.dataset.gr; sessionStorage.setItem('fmm-filtro', filtro); app.querySelectorAll('[data-gr]').forEach(x => x.classList.toggle('on', x === b)); filtrar(); });
  if ($('#busca')) $('#busca').oninput = e => { busca = e.target.value; filtrar(); };
  filtrar();
  $('#imp').onchange = async e => {
    try { const v = await db.importarVistoria(await e.target.files[0].text()); location.hash = `#/v/${v.id}`; }
    catch (err) { modal(`<p>${esc(err.message)}</p>`, [{ t: 'Fechar', prim: true, f: () => {} }]); }
  };
}

function telaTipoLaudo() {
  app.innerHTML = `${topo('Novo trabalho', '#/')}
  <main class="pad">
    <h2>O que será feito?</h2>
    <div class="lista">${TIPOS_LAUDO.map(t => `<button class="cartao opc ${t.ativo ? '' : 'off'}" data-tl="${t.id}" ${t.ativo ? '' : 'disabled'}>
      <b>${esc(t.nome)}</b><span>${esc(t.desc)}</span>${t.ativo ? '' : '<span class="selo">em breve</span>'}</button>`).join('')}</div>
  </main>`;
  const criar = async (tl, obj) => { const v = novaVistoria(tl, obj); await db.salvarVistoria(v); V = v; location.hash = `#/v/${v.id}${tl === 'croqui' ? '' : '/dados'}`; };
  app.querySelectorAll('[data-tl]').forEach(b => b.onclick = () => {
    if (b.dataset.tl !== 'cautelar') return criar(b.dataset.tl);
    modal(`<h2>Vistoria cautelar: o que será vistoriado?</h2>${textoInfo('cautelarObj').replace(/^<h2>.*?<\/h2>/, '')}`, [
      { t: 'Cancelar', f: () => {} }, { t: 'Via pública (uma rua)', f: () => criar('cautelar', 'viario') }, { t: 'Edificação (casa ou prédio)', prim: true, f: () => criar('cautelar', 'edificacao') }]);
  });
}

// ---------- dados ----------
// Copia o que se repete entre trabalhos (várias unidades do mesmo prédio, ou o mesmo cliente). Só preenche campos vazios.
function aproveitarDados(lista, depois) {
  const ord = [...lista].sort((a, b) => (b.atualizadoEm || '').localeCompare(a.atualizadoEm || '')).slice(0, 30);
  const m = modal(`<h2>Aproveitar os dados</h2><p class="mini">Só os campos vazios são preenchidos. Unidade, datas, fotos, medidas e respostas não são copiadas.</p>
    <label class="chk"><input type="checkbox" id="apim" checked> Empreendimento, endereço e construtora</label>
    <label class="chk"><input type="checkbox" id="apcl"> Contratante (nome, documento e contatos)</label>
    <div class="opcoes">${ord.map((v, i) => `<button class="btn sec" data-ap="${i}">${esc(v.imovel?.empreendimento || v.imovel?.endereco || v.cliente?.nome)}${v.imovel?.unidade ? ` · ${esc(v.imovel.unidade)}` : ''}<small>${esc(v.cliente?.nome || 'sem contratante')} · ${dataBR(v.vistoria?.data)}</small></button>`).join('')}</div>`, [{ t: 'Cancelar', f: () => {} }]);
  m.querySelectorAll('[data-ap]').forEach(b => b.onclick = () => {
    const o = ord[+b.dataset.ap], im = m.querySelector('#apim').checked, cl = m.querySelector('#apcl').checked;
    if (!im && !cl) return toast('Marque o que deve ser copiado.');
    const leva = (de, para, ks) => ks.forEach(k => { if (!String(para[k] || '').trim() && de?.[k]) para[k] = de[k]; });
    if (im) leva(o.imovel, V.imovel, ['empreendimento', 'endereco', 'cidade', ...(ehCaut() ? [] : ['construtora'])]);
    if (im && ehCaut()) leva(o.cautelar?.obra, V.cautelar.obra, ['desc', 'executora', 'endereco', 'inicio']);
    if (im && Tec.ehInsp(V) && o.inspecao) { leva(o.imovel, V.imovel, ['areaMemorial']); leva(o.inspecao, V.inspecao, ['ocup', 'habite', 'nPav', 'nTipo', 'nSub', 'nUn', 'vagas', 'nElev', 'expo', 'tipObs']); if (!Object.keys(V.inspecao.tip).length) V.inspecao.tip = JSON.parse(JSON.stringify(o.inspecao.tip || {})); }
    if (cl) { leva(o.cliente, V.cliente, ['nome', 'cpf', 'telefone', 'email']); V.cliente.tratamento = o.cliente?.tratamento || V.cliente.tratamento; if (!ehCaut() && CONDICOES.some(c => c.id === o.cliente?.condicao)) V.cliente.condicao = o.cliente.condicao; }
    m.remove(); salvar(); depois(); toast('Dados copiados. Confira antes de seguir.');
  });
}
const pegar = caminho => caminho.split('.').reduce((o, k) => o?.[k], V);
function definir(caminho, val) { const ks = caminho.split('.'); let o = V; ks.slice(0, -1).forEach(k => { o = o[k] ??= {}; }); o[ks.at(-1)] = val; }
function campo(rotulo, caminho, tipo = 'text', extra = '') {
  const val = pegar(caminho);
  if (tipo === 'check') return `<label class="chk"><input type="checkbox" data-c="${caminho}" ${val ? 'checked' : ''}> ${rotulo}</label>`;
  if (tipo === 'area') return `<label class="fld">${rotulo}<textarea data-c="${caminho}" rows="2" ${extra}>${esc(val)}</textarea></label>`;
  return `<label class="fld">${rotulo}<input type="${tipo}" data-c="${caminho}" value="${esc(val)}" ${extra}></label>`;
}
const chave = (rotulo, caminho, desc, extra = '') => `<label class="chave"><span><b>${rotulo}</b>${desc ? `<small>${desc}</small>` : ''}</span>${extra}<input type="checkbox" role="switch" data-c="${caminho}" ${pegar(caminho) ? 'checked' : ''}><i></i></label>`;
// Chips de escolha única gravados num caminho (ex.: cautelar.conservacao)
const opcoes = (rotulo, caminho, lista) => `<div class="fld">${rotulo}<div class="chips">${lista.map(o => `<button class="chip ${pegar(caminho) === o ? 'on' : ''}" data-op="${caminho}" data-v="${esc(o)}">${esc(o)}</button>`).join('')}</div></div>`;

function telaDados() {
  const ti = TIPOS_IMOVEL.find(t => t.id === V.imovel.tipo);
  const caut = ehCaut(), via = ehVia(), K = V.cautelar, insp = Tec.ehInsp(V), inv = Tec.ehInv(V), tecn = insp || inv;
  const E = cfg.ler();
  const pacs = PACOTES.filter(p => !p.comp), comps = PACOTES.filter(p => p.comp);
  const chPac = p => `<label class="chave" for="pac-${p.id}"><span><b>${esc(p.id)}. ${esc(p.nome)}</b><small>${esc(p.info.split('.')[0])}.</small></span><button class="i" type="button" data-pinfo="${p.id}" aria-label="O que entra">i</button><input type="checkbox" role="switch" id="pac-${p.id}" data-pac="${p.id}" ${V.pacotes.includes(p.id) ? 'checked' : ''}><i></i></label>`;
  const rotDados = caut ? (via ? 'Via pública vistoriada' : 'Edificação vistoriada') : V.tipoLaudo === 'obra' ? 'Obra' : V.tipoLaudo === 'areas' || insp ? 'Edificação' : 'Imóvel';
  app.innerHTML = `${topo('Dados da vistoria', `#/v/${V.id}`)}
  <main class="pad form">
    <p class="mini t">${esc(TIPOS_LAUDO.find(t => t.id === V.tipoLaudo)?.nome)}${caut ? ` · ${via ? 'via pública' : 'edificação'}` : ''}${V.revisao !== 'R00' ? ` · revisão ${esc(V.revisao)}` : ''}</p>
    ${via ? '' : `<h2>Tipo de imóvel ${btnI(tecn ? 'tipoImovelTec' : 'tipoImovel')}</h2>
    <div class="chips">${TIPOS_IMOVEL.map(t => `<button class="chip ${V.imovel.tipo === t.id ? 'on' : ''}" data-ti="${t.id}">${esc(nomeTipo(t))}</button>`).join('')}</div>`}
    ${caut || tecn ? '' : `<h2>Pacotes de itens ${btnI('pacotes')}</h2>
    <div class="chaves">${pacs.map(chPac).join('')}</div>
    <h2>Complementos ${btnI('complementos')}</h2>
    <div class="chaves">${comps.map(chPac).join('')}</div>`}
    <h2>Opcionais do laudo ${btnI(tecn ? 'opcionaisTec' : 'opcionais')}</h2>
    <div class="chaves">
      ${chave('ART', 'opcionais.art', insp ? 'Exigida na inspeção predial. Anexo A: o PDF da ART, cada página numa folha inteira' : 'Anexo A: o PDF da ART, cada página numa folha inteira')}
      ${chave('Croqui', 'opcionais.croqui', caut || tecn ? `Planta ou croqui com a localização de cada ${termoNC()}; sai no item 7` : 'Envie a planta ou desenhe o croqui antes de começar; sai no item 7')}
      ${chave(rotFotos(), 'opcionais.fotosImovel', via ? 'Vista geral do trecho, esquinas, referências' : 'Fachada, acesso, porta da unidade')}
      ${tecn ? chave('Passo a passo dos serviços', 'opcionais.passos', 'Etapas, materiais e cuidados de cada serviço indicado. Desligue para um laudo mais curto: fica só a lista dos serviços') : ''}
      ${caut || tecn ? '' : chave('Medição de áreas', 'opcionais.areas', 'Medidas de cada ambiente (trena), conferência com o projeto e comparação com o memorial; item 4.2')}
      ${chave('Exibir o CPF ou CNPJ no laudo', 'cliente.exibirCpf', 'O documento é sempre pedido no cadastro')}
    </div>
    ${V.opcionais.areas && !caut && !tecn ? `<label class="fld"><span class="rot">Tolerância das dimensões em relação ao projeto (%) ${btnI('tolDim')}</span><input data-c="opcionais.tolDim" value="${esc(V.opcionais.tolDim)}" inputmode="decimal"></label>` : ''}
    <h2>Laudo</h2>
    <label class="fld">Número do laudo<input data-raiz="numero" value="${esc(V.numero)}"></label>
    <button class="btn sec" id="copiard" hidden>Aproveitar os dados de outro trabalho</button>
    <h2>Contratante</h2>
    <div class="fld">Tratamento<div class="chips">${['Sr.', 'Sra.', 'Empresa', 'Condomínio'].map(o => `<button class="chip ${V.cliente.tratamento === o ? 'on' : ''}" data-trat="${o}">${o}</button>`).join('')}</div></div>
    ${campo(V.cliente.tratamento === 'Empresa' ? 'Razão social' : V.cliente.tratamento === 'Condomínio' ? 'Nome do condomínio' : 'Nome completo', 'cliente.nome')}
    <label class="fld"><span class="rot">CPF ou CNPJ (para a nota fiscal) ${btnI('doc')}</span><input data-c="cliente.cpf" data-mask="doc" value="${esc(V.cliente.cpf)}" inputmode="numeric" placeholder="000.000.000-00"><small class="dica-doc mini"></small></label>
    ${caut ? '' : `<div class="fld"><span class="rot">Condição do contratante ${btnI('condicao')}</span><div class="chips">${CONDICOES.map(o => `<button class="chip ${V.cliente.condicao === o.id ? 'on' : ''}" data-cond="${o.id}">${esc(feminino() ? o.f : o.m)}</button>`).join('')}</div></div>`}
    <div class="linha2"><label class="fld">Telefone<input type="tel" data-c="cliente.telefone" data-mask="tel" value="${esc(V.cliente.telefone)}" inputmode="tel" placeholder="(13) 98102-4454"></label>${campo('E-mail', 'cliente.email', 'email')}</div>
    ${caut ? `<h2>Obra vizinha</h2>
    ${campo('O que será executado (ex.: construção de edifício de 12 pavimentos, com subsolo)', 'cautelar.obra.desc', 'area')}
    ${campo('Responsável pela obra (construtora ou órgão)', 'cautelar.obra.executora')}
    ${campo('Endereço da obra', 'cautelar.obra.endereco')}
    <div class="linha2">${campo('Distância aproximada do imóvel (m)', 'cautelar.obra.distancia', 'text', 'inputmode="decimal" data-tm')}${campo('Início previsto da obra', 'cautelar.obra.inicio', 'date')}</div>${trena.barra()}` : ''}
    <h2>${rotDados}</h2>
    ${caut ? '' : campo(V.tipoLaudo === 'obra' ? 'Nome da obra ou do local (opcional)' : tecn ? 'Nome da edificação ou do condomínio (se houver)' : 'Empreendimento', 'imovel.empreendimento')}
    ${caut || V.tipoLaudo === 'areas' || insp ? '' : campo(V.tipoLaudo === 'obra' ? 'Complemento (ex.: casa 2, lote 14)' : inv ? 'Unidade ou complemento (ex.: Apto 52, casa 2)' : 'Unidade (ex.: Apto 52, Bloco B, vaga 31)', 'imovel.unidade')}
    ${caut ? '' : campo(V.tipoLaudo === 'obra' ? 'Empresa executora (construtora ou empreiteira)' : tecn ? 'Construtora (se souber)' : 'Construtora / incorporadora', 'imovel.construtora')}
    ${campo(via ? 'Logradouro e trecho (ex.: Rua das Flores, do nº 100 ao nº 300)' : 'Endereço (rua e número)', 'imovel.endereco')}
    ${caut && !via ? campo('Complemento (ex.: casa 2, apto 31)', 'imovel.unidade') : ''}
    <div class="linha2">${campo('Cidade/UF', 'imovel.cidade')}${caut ? (via ? campo('Extensão do trecho (m)', 'cautelar.extensao', 'text', 'inputmode="decimal" data-tm') : campo('Área construída aproximada (m²)', 'imovel.areaMemorial', 'text', 'inputmode="decimal"')) : campo(V.tipoLaudo === 'recebimento' ? 'Área privativa no memorial (m²)' : V.tipoLaudo === 'obra' ? 'Área da obra no projeto (m²)' : inv ? 'Área do imóvel (m²), se souber' : 'Área construída (m²)', 'imovel.areaMemorial', 'text', 'inputmode="decimal"')}</div>
    ${caut && !via ? `${opcoes('Uso', 'cautelar.uso', ['Residencial', 'Comercial', 'Misto', 'Industrial', 'Institucional'])}
    <div class="linha2">${campo('Nº de pavimentos', 'cautelar.pavimentos', 'text', 'inputmode="numeric"')}${campo('Idade aparente (anos)', 'cautelar.idade', 'text', 'inputmode="numeric"')}</div>
    ${opcoes('Estrutura', 'cautelar.estrutura', ['Concreto armado', 'Alvenaria estrutural', 'Alvenaria autoportante', 'Metálica', 'Madeira'])}
    ${opcoes('Cobertura', 'cautelar.cobertura', ['Telha cerâmica', 'Telha de fibrocimento', 'Telha metálica', 'Laje impermeabilizada', 'Telha de concreto'])}
    ${opcoes('Padrão construtivo', 'cautelar.padrao', ['Simples', 'Médio', 'Alto'])}` : ''}
    ${via ? `<div class="linha2">${campo('Largura da pista (m)', 'cautelar.largura', 'text', 'inputmode="decimal" data-tm')}${campo('Calçadas (material)', 'cautelar.calcadas')}</div>
    ${trena.barra()}
    ${opcoes('Pavimento da pista', 'cautelar.pavimento', ['Asfalto', 'Paralelepípedo', 'Bloco intertravado', 'Concreto', 'Sem pavimento'])}
    ${opcoes('Drenagem', 'cautelar.drenagem', ['Bocas de lobo e galerias', 'Só sarjetas', 'Inexistente'])}
    ${opcoes('Tráfego', 'cautelar.trafego', ['Leve', 'Médio', 'Pesado'])}` : ''}
    ${caut ? opcoes('Estado geral de conservação', 'cautelar.conservacao', CONSERVACAO) : ''}
    ${caut ? `<h2>${via ? 'Quem acompanhou pela via (opcional)' : 'Proprietário ou ocupante'} ${btnI('ocupante')}</h2>
    ${campo('Nome', 'cautelar.ocupante')}
    ${via ? '' : opcoes('Condição', 'cautelar.ocupanteCond', ['Proprietário(a)', 'Locatário(a)', 'Síndico(a)', 'Responsável', 'Ocupante'])}
    <label class="fld">Telefone<input type="tel" data-c="cautelar.ocupanteTel" data-mask="tel" value="${esc(K.ocupanteTel)}" inputmode="tel"></label>
    <div class="ass-prev">${K.assOcupante ? '<img id="assoc" alt="Assinatura do ocupante">' : '<span class="mini">Sem assinatura de quem acompanhou. Ela entra no termo de acompanhamento (último anexo).</span>'}</div>
    <button class="btn sec" id="assocb">${K.assOcupante ? 'Colher a assinatura de novo' : 'Colher a assinatura de quem acompanhou'}</button>` : ''}
    <h2>Vistoria</h2>
    ${campo('Data da vistoria', 'vistoria.data', 'date')}
    ${campo(caut ? 'Quem acompanhou (além do ocupante, se houver)' : 'Quem acompanhou (ex.: Sr. João Silva, contratante)', 'vistoria.acompanhantes')}
    ${tecn ? `${campo('Outras datas de vistoria (se houver)', 'vistoria.outrasDatas', 'text', 'placeholder="ex.: 15/01/2027 e 18/01/2027"')}${campo('Equipe que participou (nome e função)', 'vistoria.equipe', 'text', 'placeholder="ex.: João Silva, estagiário de engenharia"')}` : ''}
    ${caut || tecn ? '' : campo(V.tipoLaudo === 'obra' ? 'Representante da empresa executora (se houver)' : 'Representante da construtora (se houver)', 'vistoria.representante')}
    ${caut || tecn ? '' : `<div class="linha3">${campo('Com energia', 'vistoria.energia', 'check')}${campo('Com água', 'vistoria.agua', 'check')}${campo('Com gás', 'vistoria.gas', 'check')}</div>`}
    ${campo(via ? 'Trechos não vistoriados e motivo (se houver)' : 'Locais não acessados e motivo (se houver)', 'vistoria.naoAcessados', 'area')}
    ${insp ? '' : `<h2>Documentos recebidos</h2>
    <div class="linha2">${docsDe(V).map(d => campo(esc(d.t), `documentos.${d.k}`, 'check')).join('')}</div>`}
    <h2>Equipamentos usados <small><a class="t" href="#/empresa">editar a lista</a></small></h2>
    <div class="eqs">${E.equipamentos.map(e => `<label class="chk"><input type="checkbox" data-eq="${e.id}" ${V.equipamentos.includes(e.id) ? 'checked' : ''}> <span>${esc(e.nome)}<small>${esc(e.modelo)}</small></span></label>`).join('')}</div>
    <h2>Quem fez a vistoria e o laudo ${btnI('engenheiro')} <small><a class="t" href="#/empresa">editar a equipe</a></small></h2>
    <p class="mini">Responsável técnico da empresa: <b>${esc(E.resp.titulo)} ${esc(E.resp.nome)}</b>${E.resp.crea ? ` · ${esc(E.resp.crea)}` : ''}. Ele(a) consta em todos os laudos. Se quem elaborou for outra pessoa, ela aparece na folha de controle e na assinatura.</p>
    ${E.engenheiros.length > 1 ? `<div class="chips">${E.engenheiros.map(e => `<button class="chip ${V.responsavel.engId === e.id || (!V.responsavel.engId && V.responsavel.nome === e.nome) ? 'on' : ''}" data-eng="${e.id}">${esc(e.nome || 'sem nome')}</button>`).join('')}</div>` : ''}
    ${campo('Nome de quem elaborou', 'responsavel.nome')}
    <div class="linha2">${campo('Cargo', 'responsavel.titulo')}${campo('Registro (CREA, CAU, CFT)', 'responsavel.crea')}</div>
    ${V.opcionais.art ? campo('Nº da ART', 'responsavel.art', 'text', 'inputmode="numeric"') : ''}
    <button class="btn prim grande" id="seguir">${insp ? 'Continuar: edificação e histórico ›' : inv ? 'Continuar: relato e triagem ›' : V.opcionais.croqui && !V.planta ? 'Continuar: planta ou croqui ›' : 'Continuar para os ambientes ›'}</button>
  </main>`;
  const redesenhar = () => { const y = scrollY; telaDados(); scrollTo(0, y); };
  // campos em metros: a medida da trena vai para o campo tocado por último
  let campoM = null; app.querySelectorAll('[data-tm]').forEach(i => i.addEventListener('focus', () => { campoM = i; }));
  trena.receberEm(m => { if (!campoM?.isConnected) return; campoM.value = f2(m); campoM.dispatchEvent(new Event('input')); navigator.vibrate?.(60); toast(`Medida recebida: ${campoM.value} m`); });
  app.querySelectorAll('[data-c]').forEach(el => el.addEventListener(el.type === 'checkbox' ? 'change' : 'input', () => {
    definir(el.dataset.c, el.type === 'checkbox' ? el.checked : el.value);
    salvar();
    if (el.dataset.c.startsWith('opcionais.') && el.type === 'checkbox') redesenhar();
  }));
  app.querySelectorAll('[data-op]').forEach(b => b.onclick = () => { definir(b.dataset.op, pegar(b.dataset.op) === b.dataset.v ? '' : b.dataset.v); salvar(); redesenhar(); });
  db.listarVistorias().then(l => { const b = $('#copiard'), outros = l.filter(x => x.id !== V?.id && (x.cliente?.nome || x.imovel?.endereco || x.imovel?.empreendimento)); if (b && outros.length && !V.cliente.nome && V.revisao === 'R00') { b.hidden = false; b.onclick = () => aproveitarDados(outros, redesenhar); } });
  app.querySelectorAll('[data-pinfo]').forEach(b => b.onclick = e => { e.preventDefault(); const p = pacote(b.dataset.pinfo); modal(`<h2>${esc(p.id)}. ${esc(p.nome)}</h2><p>${esc(p.info)}</p>${p.grupos.length ? `<p class="mini">${p.grupos.reduce((s, g) => s + g.itens.length, 0)} itens: ${esc(p.grupos.map(g => g.nome).join(', '))}.</p>` : ''}`, [{ t: 'Entendi', prim: true, f: () => {} }]); });
  app.querySelectorAll('[data-pac]').forEach(el => el.onchange = () => {
    const id = el.dataset.pac;
    if (el.checked) { V.pacotes.push(id); sincronizarPacotes(V); salvar(); return redesenhar(); }
    const a = V.ambientes.find(x => x.tipo === 'P' && x.pac === id);
    const tirar = () => { V.pacotes = V.pacotes.filter(x => x !== id); salvar(); redesenhar(); };
    if (!a) return tirar();
    const ncs = V.ncs.filter(n => n.ambId === a.id);
    if (!ncs.length && !Object.keys(a.itens).length) { V.ambientes = V.ambientes.filter(x => x !== a); return tirar(); }
    el.checked = true;
    confirmar(`Desligar o pacote "${pacote(id).nome}"? As respostas dele${ncs.length ? ` e ${plural(ncs.length, 'ficha', 'fichas')}, com as fotos,` : ''} serão excluídas.`, 'Desligar', () => {
      tirarNCs(ncs); V.ambientes = V.ambientes.filter(x => x !== a); tirar();
    });
  });
  app.querySelectorAll('[data-ti]').forEach(b => b.onclick = () => {
    if (V.imovel.tipo === b.dataset.ti) return;
    V.imovel.tipo = b.dataset.ti;
    if (!caut && !tecn) { const novos = (PACOTES_PADRAO[V.imovel.tipo] || []).filter(p => !V.pacotes.includes(p)); V.pacotes.push(...novos); sincronizarPacotes(V); if (novos.length) toast(`Pacotes ligados: ${novos.join(', ')}. Desligue os que não fizerem parte.`, 4000); }
    salvar(); redesenhar();
  });
  app.querySelectorAll('[data-trat]').forEach(b => b.onclick = () => { V.cliente.tratamento = b.dataset.trat; salvar(); redesenhar(); });
  app.querySelectorAll('[data-cond]').forEach(b => b.onclick = () => { V.cliente.condicao = b.dataset.cond; salvar(); redesenhar(); });
  app.querySelectorAll('[data-eng]').forEach(b => b.onclick = () => { const e = cfg.engenheiro(b.dataset.eng); V.responsavel = { ...V.responsavel, nome: e.nome, titulo: e.titulo, crea: e.crea, engId: e.id }; salvar(); redesenhar(); });
  ligarMascaras();
  app.querySelectorAll('[data-eq]').forEach(el => el.onchange = () => {
    V.equipamentos = [...app.querySelectorAll('[data-eq]')].filter(x => x.checked).map(x => x.dataset.eq); salvar();
  });
  app.querySelector('[data-raiz]').oninput = e => { V.numero = e.target.value; salvar(); };
  if (caut) {
    if (K.assOcupante) urlFoto(K.assOcupante.id).then(u => { const i = $('#assoc'); if (i) i.src = u; });
    $('#assocb').onclick = async () => {
      const r = await assinar({ nome: esc(K.ocupante || ''), semPadrao: true, titulo: 'Assinatura de quem acompanhou' });
      if (!r?.blob) return;
      if (K.assOcupante) await db.excluirFoto(K.assOcupante.id);
      K.assOcupante = { id: db.uid(), em: new Date().toISOString(), meta: r.meta || null }; await db.salvarFoto(K.assOcupante.id, r.blob); urls.delete(K.assOcupante.id);
      await db.salvarVistoria(V); redesenhar();
    };
  }
  $('#seguir').onclick = () => { location.hash = `#/v/${V.id}${insp ? '/edif' : inv ? '/relato' : V.opcionais.croqui && !V.planta ? '/planta' : ''}`; };
}

// ---------- painel ----------
const temPavs = () => V.pavs.length > 0 || ['edificio', 'galpao'].includes(V.imovel.tipo) || V.tipoLaudo === 'areas';
function telaVistoria() {
  const nums = numerarNCs(V);
  const caut = ehCaut(), via = ehVia(), pre = prefixo(V), pf = Tec.perfil(V);
  const sem = caut || pf ? [] : [!V.vistoria.energia && 'energia', !V.vistoria.agua && 'água', !V.vistoria.gas && 'gás'].filter(Boolean);
  const ti = TIPOS_IMOVEL.find(t => t.id === V.imovel.tipo);
  const titulo = pf ? nomeTrab(V) : caut ? (V.imovel.endereco || (via ? 'Via pública' : 'Edificação')) : `${V.imovel.empreendimento || 'Vistoria'} · ${V.imovel.unidade || ''}`;
  const ord = ambientesOrdenados(V);
  const comPlanta = V.ncs.filter(n => n.croqui).length;
  const nPlantas = (V.planta ? 1 : 0) + V.pavs.filter(p => p.planta).length;
  const rev = V.revisao !== 'R00';
  const revCont = rev ? { c: V.ncs.filter(n => n.rev?.s === 'c').length, p: V.ncs.filter(n => n.rev?.s === 'p').length, n: V.ncs.filter(n => n.rev?.s === 'n').length } : null;
  let grupoAtual = null;
  const cab = a => {
    const g = a.tipo === 'G' ? 'geral' : a.tipo === 'P' ? 'pac' : (pavDe(V, a)?.id || 'sem');
    if (g === grupoAtual) return '';
    grupoAtual = g;
    if (g === 'pac') return `<h3 class="sub-amb">Pacotes de itens <small>verificados uma vez</small></h3>`;
    if (g === 'geral') return '';
    if (g === 'sem') return V.pavs.length ? `<h3 class="sub-amb">${V.tipoLaudo === 'inspecao' ? 'Áreas comuns e sistemas' : 'Sem pavimento'}</h3>` : '';
    return `<h3 class="sub-amb">${esc(pavNome(pavDe(V, a)))}</h3>`;
  };
  app.innerHTML = `${topo(titulo, '#/')}
  <main class="pad">
    ${rev ? `<a class="cartao fino destaque-rev" href="#/v/${V.id}/rev"><b>Revistoria ${esc(V.revisao)} ${btnI('revisao')}</b><span>${plural(revCont.c, 'corrigida', 'corrigidas')} · ${plural(revCont.p, 'parcial', 'parciais')} · ${plural(revCont.n, 'não corrigida', 'não corrigidas')} · ${V.ncs.length - revCont.c - revCont.p - revCont.n} a verificar</span></a>` : ''}
    <a class="cartao fino" href="#/v/${V.id}/dados"><b>Dados da vistoria</b><span>${via ? 'Via pública' : esc(nomeTipo(ti))} · ${esc(V.cliente.nome || 'preencher contratante')} · ${dataBR(V.vistoria.data)}${sem.length ? ` · <em>sem ${sem.join(', ')}</em>` : ''}${V.pacotes.length ? ` · pacotes ${V.pacotes.join(', ')}` : ''}</span></a>
    ${pf ? Tec.cartoesAntes() : ''}
    ${temPavs() && !caut ? `<a class="cartao fino" href="#/v/${V.id}/pavs"><b>Pavimentos, blocos e amostragem</b><span>${V.pavs.length ? plural(V.pavs.length, 'pavimento ou unidade', 'pavimentos e unidades') : 'organizar os ambientes por pavimento'}${V.amostra?.unidades?.length ? ` · amostra de ${V.amostra.unidades.length} unidades` : ''}</span></a>` : ''}
    ${V.opcionais.croqui ? `<a class="cartao fino" href="#/v/${V.id}/planta"><b>Planta e croqui</b><span>${nPlantas ? `${nPlantas > 1 ? `${nPlantas} plantas · ` : ''}${comPlanta} de ${V.ncs.length} ${pre} marcadas` : '<b class="t">enviar a planta</b>'}</span></a>` : ''}
    ${V.opcionais.fotosImovel ? `<a class="cartao fino" href="#/v/${V.id}/fotos"><b>${rotFotos()}</b><span>${plural(V.fotosImovel.length, 'foto', 'fotos')} · ${via ? 'vista do trecho, esquinas' : 'fachada, acesso, porta'}</span></a>` : ''}
    ${V.opcionais.art ? `<a class="cartao fino" href="#/v/${V.id}/art"><b>ART</b><span>${V.responsavel.art ? `nº ${esc(V.responsavel.art)}` : 'sem número'} · ${plural(V.artFotos.length, 'página', 'páginas')}</span></a>` : ''}
    <a class="cartao fino" href="#/v/${V.id}/pend"><b>Para emitir</b>${semaforo(listaPend())}</a>
    <h2>${via ? 'Trechos' : pf ? 'Locais' : 'Ambientes'} <small>na ordem do percurso</small></h2>
    ${pf && !ord.some(a => a.tipo !== 'G') ? '<button class="btn prim" id="locais">Criar a lista de locais</button>' : ''}
    <div class="lista">${ord.map(a => {
      const i = V.ambientes.indexOf(a);
      const p = progressoAmbiente(a, V);
      const nNc = V.ncs.filter(n => n.ambId === a.id).length;
      return `${cab(a)}<div class="amb-row"><a class="cartao amb" href="#/v/${V.id}/a/${a.id}">
        <b><span class="sigla">${esc(a.sigla)}</span> ${esc(a.nome)}</b>
        <span class="barra"><i style="width:${p.total ? Math.round(100 * p.feitos / p.total) : 0}%"></i></span>
        <span class="mini">${p.feitos} de ${p.total} itens${nNc ? ` · <b class="t">${nNc} ${pre}</b>` : ''}${a.fotoGeral ? ' · com foto' : ''}</span></a>
        ${a.tipo !== 'G' && a.tipo !== 'P' ? `<div class="ordem"><button data-sobe="${i}" aria-label="Subir">▲</button><button data-desce="${i}" aria-label="Descer">▼</button></div>
        <button class="rem" data-rem="${a.id}" aria-label="Remover ${esc(a.nome)} do laudo" title="Remover do laudo">🗑</button>` : ''}</div>`;
    }).join('')}</div>
    <details class="add"><summary class="btn sec">+ Adicionar ${via ? 'trecho' : pf ? 'local' : 'ambiente'}</summary>
      <div class="sug">${sugeridos().map((s, i) => `<button class="chip" data-sug="${i}">${esc(s.nome)}</button>`).join('')}</div>
      <div class="form">
        <label class="fld">${via ? 'Nome do trecho (ex.: Trecho 1 – do nº 100 ao nº 180, lado par)' : pf ? 'Nome do local' : caut ? 'Nome do ambiente' : 'Nome (como na planta da construtora)'}<input id="an"></label>
        <label class="fld">Sigla no croqui<input id="as" placeholder="${via ? 'ex.: T1' : pf ? 'ex.: GAR. 2' : 'ex.: DORM. 3'}"></label>
        <label class="fld">Tipo<select id="at">${Object.entries(tiposAmb()).map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select></label>
        ${V.pavs.length ? `<label class="fld">Pavimento<select id="ap"><option value="">Sem pavimento</option>${V.pavs.map(p => `<option value="${p.id}">${esc(pavNome(p))}</option>`).join('')}</select></label>` : ''}
        <button class="btn prim" id="addamb">Adicionar</button>
      </div>
    </details>
    <h2>${pf ? pf.lista : caut ? 'Anomalias registradas' : 'Não conformidades'} <small>${V.ncs.length}</small></h2>
    <div class="lista">${[...V.ncs].sort((x, y) => nums[x.id].localeCompare(nums[y.id])).map(n => {
      const a = V.ambientes.find(x => x.id === n.ambId);
      const rs = n.rev?.s ? { c: 'corrigida', p: 'parcialmente corrigida', n: 'não corrigida' }[n.rev.s] : '';
      return `<a class="cartao fino" href="#/v/${V.id}/nc/${n.id}"><b>${nums[n.id]} · ${esc(n.titulo || 'sem título')}</b><span>${esc(a ? nomeAmb(V, a) : '')}${pf ? Tec.resumoNC(n) : ''}${n.destaque ? ` · <b class="t">${n.destaque === 'seg' ? 'SEGURANÇA' : 'USO'}</b>` : ''} · ${plural(n.fotos.length, 'foto', 'fotos')}${rev ? ` · <b class="${n.rev?.s === 'c' ? 'ok' : 't'}">${rs || 'a verificar'}</b>` : ''}${n.novaRev ? ' · nova na revistoria' : ''}</span></a>`;
    }).join('') || `<p class="vazio">Nenhuma ${termoNC()} registrada.</p>`}</div>
    ${pf ? Tec.cartoesDepois() : ''}
    <div class="acoes">
      <a class="btn prim grande" id="fin" href="#/v/${V.id}/pend">Finalizar e gerar o PDF</a>
      ${caut || pf ? '' : `<button class="btn sec" id="revnova">${rev ? `Nova revistoria (R${String(+V.revisao.slice(1) + 1).padStart(2, '0')})` : 'Iniciar a revistoria (R01)'}</button>`}
      <button class="btn sec" id="exp">Cópia de segurança (.json)</button>
      <button class="btn perigo" id="del">Excluir vistoria</button>
    </div>
  </main>`;
  if ($('#locais')) $('#locais').onclick = () => Tec.criarLocais(telaVistoria);
  app.querySelectorAll('[data-rem]').forEach(b => b.onclick = () => removerAmbiente(V.ambientes.find(a => a.id === b.dataset.rem)));
  app.querySelectorAll('[data-sug]').forEach(b => b.onclick = () => {
    const s = sugeridos()[b.dataset.sug];
    $('#an').value = s.nome; $('#as').value = s.sigla; $('#at').value = s.tipo;
  });
  $('#addamb').onclick = () => {
    const nome = $('#an').value.trim();
    if (!nome) return toast('Informe o nome.');
    const geral = V.ambientes.findIndex(a => a.tipo === 'G' || a.tipo === 'P');
    V.ambientes.splice(geral < 0 ? V.ambientes.length : geral, 0, { id: db.uid(), nome, sigla: $('#as').value.trim() || nome.toUpperCase().slice(0, 8), tipo: $('#at').value, pavId: $('#ap')?.value || undefined, itens: {}, extras: [] });
    salvar(); telaVistoria();
  };
  // sobe ou desce dentro do mesmo grupo (mesmo pavimento)
  const mover = (i, d) => {
    const a = V.ambientes[i], mesmo = x => x.tipo !== 'G' && x.tipo !== 'P' && (pavDe(V, x)?.id || '') === (pavDe(V, a)?.id || '');
    let j = i + d;
    while (j >= 0 && j < V.ambientes.length && !mesmo(V.ambientes[j])) j += d;
    if (j < 0 || j >= V.ambientes.length) return;
    [V.ambientes[i], V.ambientes[j]] = [V.ambientes[j], V.ambientes[i]];
    salvar(); telaVistoria();
  };
  app.querySelectorAll('[data-sobe]').forEach(b => b.onclick = () => mover(+b.dataset.sobe, -1));
  app.querySelectorAll('[data-desce]').forEach(b => b.onclick = () => mover(+b.dataset.desce, 1));
  const rn = $('#revnova'); if (rn) rn.onclick = iniciarRevistoria;
  $('#exp').onclick = async () => {
    const blob = await db.exportarVistoria(V, todasFotos(V));
    baixar(blob, `vistoria_${slug(V.imovel.empreendimento || V.imovel.endereco)}_${slug(V.imovel.unidade)}_${V.revisao}_${V.vistoria.data}.json`);
  };
  $('#del').onclick = () => confirmar('Excluir esta vistoria e as fotos dela deste aparelho? Não dá para desfazer.', 'Excluir', async () => {
    for (const id of todasFotos(V)) await db.excluirFoto(id);
    clearTimeout(timer); pendente = null; await db.excluirVistoria(V.id); location.hash = '';
  });
}
const tiposAmb = () => (Tec.perfil(V) ? Tec.perfil(V).locais : ehCaut() ? TIPOS_AMB_CAUTELAR[V.cautelar.objeto] : Object.fromEntries(Object.entries(TIPOS_AMBIENTE).filter(([k]) => k !== 'G')));
const sugeridos = () => (Tec.ehTec(V) ? Tec.locaisSugeridos(V) : ehCaut() ? AMBIENTES_CAUTELAR[V.cautelar.objeto] : V.tipoLaudo === 'areas' ? AMBIENTES_AREAS : AMBIENTES_SUGERIDOS);
// Remove o ambiente do laudo (com as NCs e as fotos dele)
function removerAmbiente(a, aoFim = () => telaVistoria()) {
  if (!a || a.tipo === 'G' || a.tipo === 'P') return;
  const ncs = V.ncs.filter(n => n.ambId === a.id);
  confirmar(`Remover "${a.nome}" do laudo?${ncs.length ? ` ${ncs.length > 1 ? `As ${ncs.length} fichas deste ${Tec.ehTec(V) ? 'local' : 'ambiente'} e as fotos delas também serão excluídas` : `A ficha deste ${Tec.ehTec(V) ? 'local' : 'ambiente'} e as fotos dela também serão excluídas`}.` : ''} Não dá para desfazer.`, 'Remover', () => {
    tirarNCs(ncs);
    if (a.fotoGeral) db.excluirFoto(a.fotoGeral);
    (V.invest?.ens || []).forEach(e => { if (e.ambId === a.id) e.ambId = ''; });
    V.ambientes = V.ambientes.filter(x => x !== a);
    salvar(); toast(`${a.nome} removido do laudo.`); aoFim();
  });
}
const slug = s => String(s || 'imovel').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\W+/g, '_');
// Fotos: a original fica em f.id; a cópia enquadrada em f.enqId (ajustes em f.enq); a cópia com as marcações em f.vis (formas em f.anot).
const figFoto = (f, i, legPh, alt = '', pre = '') => `<figure><img data-foto="${f.vis || f.enqId || f.id}" data-${pre}anot="${i}" alt="${alt}">
      ${f.vis || f.enqId ? `<span class="marca-anot">${[f.enqId && 'enquadrada', f.vis && 'anotada'].filter(Boolean).join(' · ')}</span>` : ''}
      <div class="foto-bts"><button class="foto-anot" data-${pre}anot="${i}">✎ ${f.vis ? 'Marcas' : 'Anotar'}</button><button class="foto-anot" data-${pre}enq="${i}">⛶ Enquadrar</button></div>
      <input class="leg" data-${pre}leg="${i}" value="${esc(f.leg)}" placeholder="${legPh}">
      <button class="x" data-${pre}xf="${i}" aria-label="Excluir foto">×</button></figure>`;
function ligarFotos(lista, depois, pre = '') {
  app.querySelectorAll(`[data-${pre}anot]`).forEach(el => el.onclick = async () => {
    const f = lista[+el.getAttribute(`data-${pre}anot`)]; if (!f) return;
    const r = await anotarFoto({ src: await urlFoto(f.enqId || f.id), itens: f.anot || [] });
    if (!r) return;
    if (f.vis) { await db.excluirFoto(f.vis); urls.delete(f.vis); }
    if (r.blob) { f.vis = db.uid(); await db.salvarFoto(f.vis, r.blob); f.anot = r.itens; }
    else { delete f.vis; delete f.anot; }
    salvar(); depois();
  });
  app.querySelectorAll(`[data-${pre}enq]`).forEach(el => el.onclick = async () => {
    const f = lista[+el.getAttribute(`data-${pre}enq`)]; if (!f) return;
    const abrir = async () => {
      const r = await enquadrarFoto({ src: await urlFoto(f.id), params: f.enq || null });
      if (!r) return;
      if (f.enqId) { await db.excluirFoto(f.enqId); urls.delete(f.enqId); delete f.enqId; delete f.enq; }
      if (f.vis) { await db.excluirFoto(f.vis); urls.delete(f.vis); delete f.vis; delete f.anot; }
      if (r.blob) { f.enqId = db.uid(); await db.salvarFoto(f.enqId, r.blob); f.enq = r.params; }
      salvar(); depois();
    };
    if (f.vis) confirmar('Esta foto tem marcações. Ao enquadrar de novo, as marcações são apagadas (refaça depois de enquadrar). Continuar?', 'Enquadrar', abrir);
    else abrir();
  });
}
const excluirFotoAnot = f => { db.excluirFoto(f.id); if (f.vis) db.excluirFoto(f.vis); if (f.enqId) db.excluirFoto(f.enqId); };
function baixar(blob, nome) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; document.body.appendChild(a); a.click(); a.remove(); }

// ---------- para emitir: o que falta, com o caminho para resolver ----------
function listaPend() {
  const E = cfg.ler(), eng = E.engenheiros.find(e => e.id === V.responsavel.engId) || E.engenheiros.find(e => e.nome === V.responsavel.nome), rt = rtDaEmpresa(E), d = digitos(V.cliente.cpf);
  return pendencias(V, { docRuim: !!d.length && !docValido(d), rt: rt && precisaAssRT(E, eng) && !rt.assinaturaId ? rt.nome : '' });
}
// uma bolinha por parte do laudo: vermelha, amarela ou verde
const corSec = (l, s) => { const x = l.filter(p => p.sec === s); return x.some(p => p.g === 'r') ? 'r' : x.length ? 'a' : 'v'; };
const NOMECOR = { r: 'falta', a: 'conferir', v: 'pronto' };
const temSec = s => (s === 'tec' ? Tec.ehTec(V) : s === 'croqui' ? V.opcionais.croqui : s === 'anexos' ? V.opcionais.art || V.opcionais.fotosImovel : s === 'fichas' ? V.ncs.length : true);
const semaforo = l => `<span class="semaf">${SECOES.filter(s => temSec(s[0])).map(([k, t]) => { const c = corSec(l, k); return `<span class="sm" aria-label="${t}: ${NOMECOR[c]}"><i class="p-${c}"></i>${t}</span>`; }).join('')}</span>`;
function telaPendencias() {
  const l = listaPend(), nr = l.filter(p => p.g === 'r' && p.sec !== 'ass').length, na = l.filter(p => p.g === 'a').length;
  const linha = p => { const c = `<i class="p-${p.g}"></i><span><b>${esc(p.t)}</b>${p.det ? `<small>${esc(p.det)}</small>` : ''}</span><em>›</em>`; return p.acao ? `<button class="pend" data-pa="${p.acao}">${c}</button>` : `<a class="pend" href="${p.link}">${c}</a>`; };
  app.innerHTML = `${topo('Para emitir', `#/v/${V.id}`)}
  <main class="pad">
    <div class="como-marcar pend-res"><span>${nr || na ? `${nr ? `<b class="t">${nr > 1 ? `${nr} pontos fazem` : '1 ponto faz'} falta no laudo</b>` : 'Nada em falta'}${na ? ` · ${na} para conferir` : ''}. Toque para resolver.` : 'Tudo preenchido.'}</span>${btnI('emitir')}</div>
    ${semaforo(l)}
    ${SECOES.map(([k, t]) => { const x = l.filter(p => p.sec === k).sort((a, b) => (a.g === b.g ? 0 : a.g === 'r' ? -1 : 1)); if (!x.length) return ''; const mais = x.length > 8; return `<h2>${t} <small>${x.length}</small></h2><div class="pends">${x.slice(0, mais ? 6 : 8).map(linha).join('')}${mais ? `<details><summary>Ver mais ${x.length - 6}</summary>${x.slice(6).map(linha).join('')}</details>` : ''}</div>`; }).join('')}
    <h2>Emissão</h2>
    ${l.some(p => p.sec === 'itens' && p.link.endsWith('/itens')) ? `<p class="mini">Se emitir assim, os itens sem resposta saem como <b>${Tec.ehTec(V) ? Tec.perfil(V).rot.NA : ehCaut() ? ROTULOS_CAUTELAR.NA : 'Não avaliado'}</b> no laudo.</p>` : ''}
    <div class="acoes topo0">
      <a class="btn sec" href="#/v/${V.id}/previa">Ver uma prévia do laudo inteiro</a>
      <button class="btn prim grande" id="emitir">${V.assinatura ? 'Gerar o PDF' : 'Assinar e gerar o PDF'}</button>
      ${V.assinatura ? '<button class="btn link" id="reass2">Assinar de novo e gerar</button>' : '<button class="btn link" id="semass">Gerar sem assinatura</button>'}
    </div>
    ${outrosArquivos()}
  </main>`;
  scrollTo(0, 0);
  const irPDF = () => { location.hash = `#/v/${V.id}/laudo`; }, comAss = () => assinarLaudo(irPDF);
  // com pontos vermelhos, pergunta uma vez antes de emitir
  const emitir = f => (nr ? modal(`<h2>Emitir com pendências?</h2><p>${nr > 1 ? `Há ${nr} pontos que fazem` : 'Há 1 ponto que faz'} falta no laudo. Você pode emitir assim ou resolver antes.</p>`, [{ t: 'Resolver antes', prim: true, f: () => {} }, { t: 'Emitir assim', f }]) : f());
  $('#emitir').onclick = () => emitir(V.assinatura ? irPDF : comAss);
  if ($('#reass2')) $('#reass2').onclick = () => emitir(comAss);
  if ($('#semass')) $('#semass').onclick = () => emitir(irPDF);
  app.querySelectorAll('a.pend').forEach(a => a.onclick = () => { dePend = true; });
  app.querySelectorAll('[data-pa]').forEach(b => b.onclick = () => (b.dataset.pa === 'rt' ? assinarRT(telaPendencias) : assinarLaudo(telaPendencias)));
  ligarArquivos();
}

// ---------- planilha e fotos que acompanham o laudo ----------
const outrosArquivos = () => (V.ncs.length || V.fotosImovel.length || V.ambientes.some(a => a.fotoGeral) ? `<h2>Outros arquivos ${btnI('arquivos')}</h2>
    <div class="acoes topo0">${V.ncs.length ? `<button class="btn sec" data-arq="plan">Planilha das ${termoNC(true)} (Excel)</button>` : ''}<button class="btn sec" data-arq="zip">Fotos numeradas (.zip)</button></div>` : '');
const nomeBase = () => { const resto = (Tec.ehTec(V) ? `${Tec.ehInsp(V) ? 'Inspeção predial' : 'Investigação'} ${[V.imovel.empreendimento, V.imovel.unidade].filter(Boolean).join(' ') || V.imovel.endereco}` : ehCaut() ? `Cautelar ${V.imovel.endereco}` : `${V.imovel.empreendimento} ${V.imovel.unidade}`).trim(); return `Laudo ${V.numero.replace(/\//g, '_')} ${V.revisao}${resto ? ` - ${resto}` : ''}`.replace(/[\\/:*?"<>|]+/g, ' ').trim(); };
// iPhone e iPad: o caminho natural para guardar um arquivo é a janela de compartilhar; nos demais, vai para Downloads
async function entregar(blob, nome) {
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1), arq = new File([blob], nome, { type: blob.type });
  if (ios && navigator.canShare?.({ files: [arq] })) { try { await navigator.share({ files: [arq] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  baixar(blob, nome); toast(`Salvo em Downloads: ${nome}`, 4000);
}
function ligarArquivos() {
  app.querySelectorAll('[data-arq]').forEach(b => b.onclick = async () => {
    const txt = b.textContent; b.disabled = true; b.textContent = 'Preparando…';
    try {
      const { planilhaNCs, zipFotos } = await import('./planilha.js');
      if (b.dataset.arq === 'plan') await entregar(await planilhaNCs(V), `${nomeBase()} - ${Tec.ehInsp(V) ? 'plano de ação' : Tec.ehInv(V) ? 'relação de manifestações' : ehCaut() ? 'relação de anomalias' : 'acompanhamento'}.xlsx`);
      else { const r = await zipFotos(V, id => db.lerFoto(id)); if (r) await entregar(r.blob, `${nomeBase()} - fotos.zip`); else toast('Este trabalho ainda não tem fotos.'); }
    } catch (e) { console.error(e); toast(`Não foi possível gerar o arquivo: ${e.message}`, 5000); }
    b.disabled = false; b.textContent = txt;
  });
}

// ---------- repetir uma ficha e modelos próprios ----------
function repetirNC(n, a) {
  const alvos = ambientesOrdenados(V).filter(x => gruposDoAmbiente(x, V).some(g => g.itens.some(i => i.id === n.itemId)));
  const m = modal(`<h2>Repetir em outro lugar ${btnI('repetir')}</h2><p class="mini">Marque onde "${esc(n.titulo)}" também aparece. Cada lugar ganha uma ficha.</p>
    <div class="opcoes">${alvos.map(x => `<label class="chk"><input type="checkbox" data-rp="${x.id}"> <span>${esc(nomeAmb(V, x))}${x === a ? ' <small class="mini">(outro ponto do mesmo ambiente)</small>' : ''}</span></label>`).join('')}</div>`,
  [{ t: 'Cancelar', f: () => {} }, { t: 'Criar as fichas', prim: true, f: () => {
    const ids = [...m.querySelectorAll('[data-rp]:checked')].map(i => i.dataset.rp); if (!ids.length) return toast('Nenhum lugar marcado.');
    const mod = modeloDe(n, a), novas = ids.map((id, i) => { const b = V.ambientes.find(x => x.id === id), x = novaNC(b, n.itemId); aplicarModelo(x, b, mod); x.unidade = n.unidade; x.criadoEm = new Date(Date.now() + i).toISOString(); b.itens[n.itemId] = { ...(b.itens[n.itemId] || {}), s: 'NC' }; return x; });
    salvar();
    if (novas.length === 1) location.hash = `#/v/${V.id}/nc/${novas[0].id}`; else telaNC(n.id);
    toast(`${novas.length > 1 ? `${novas.length} fichas criadas` : 'Ficha criada'}. Complete o local, a medida e as fotos.`, 4500);
  } }]);
}
// o texto guardado troca o ambiente e o local por marcas, para servir em outro lugar
const trocar = (s, de, por_) => (de ? s.split(de).join(por_) : s);
const modeloDe = (n, a) => ({ itemId: n.itemId, tec: n.tec ? { ...JSON.parse(JSON.stringify(n.tec)), ok: false } : undefined, titulo: n.titulo, requisito: n.requisito || '', destaque: n.destaque || '', anom: n.anom, titManual: !!n.titManual, descricao: n.descManual ? trocar(trocar(n.descricao, String(n.local || '').trim(), '{local}'), a.nome, '{ambiente}') : '' });
function aplicarModelo(n, a, m) {
  n.titulo = m.titulo; n.requisito = m.requisito; n.destaque = m.destaque; n.titManual = m.titManual; if (ehCaut() && m.anom !== undefined) n.anom = m.anom; if (m.tec) n.tec = JSON.parse(JSON.stringify(m.tec));
  const loc = String(n.local || '').trim();
  n.descManual = !!m.descricao;
  if (m.descricao) n.descricao = trocar(loc ? trocar(m.descricao, '{local}', loc) : m.descricao.replace(/,?\s*\{local\}/g, ''), '{ambiente}', a.nome);
  else n.descricao = descricaoAuto(n, a);
}
function escolherModelo(n, a, depois) {
  const E = cfg.ler(), meus = (E.modelos || []).filter(x => x.itemId === n.itemId);
  const m = modal(`<h2>Meus modelos ${btnI('modelos')}</h2><p class="mini">Toque para usar nesta ficha. Local, medidas e fotos não mudam.</p>
    <div class="modelos">${meus.map(x => `<div><button class="btn sec" data-mu="${x.id}">${esc(x.titulo)}<small>${esc(x.descricao ? x.descricao.replace(/[{}]/g, '') : x.requisito || 'descrição automática')}</small></button><button class="rem" data-mx="${x.id}" aria-label="Excluir o modelo ${esc(x.titulo)}">🗑</button></div>`).join('')}</div>`, [{ t: 'Fechar', f: () => {} }]);
  m.querySelectorAll('[data-mu]').forEach(b => b.onclick = () => {
    const usar = () => { m.remove(); aplicarModelo(n, a, meus.find(x => x.id === b.dataset.mu)); salvar(); depois(); toast('Modelo aplicado. Confira o texto.'); };
    if (n.descManual) confirmar('Trocar a descrição que você escreveu nesta ficha pela do modelo?', 'Trocar', usar); else usar();
  });
  m.querySelectorAll('[data-mx]').forEach(b => b.onclick = () => confirmar('Excluir este modelo? As fichas que já usaram o texto não mudam.', 'Excluir', () => { E.modelos = E.modelos.filter(x => x.id !== b.dataset.mx); cfg.salvar(E); m.remove(); depois(); }));
}
function guardarModelo(n, a, depois) {
  const E = cfg.ler(), novo = { id: db.uid(), ...modeloDe(n, a) }; E.modelos ??= [];
  if (!n.titulo.trim()) return toast('Dê um título à ficha antes de guardar.');
  const igual = E.modelos.findIndex(x => x.itemId === n.itemId && x.titulo.trim().toLowerCase() === n.titulo.trim().toLowerCase());
  const grava = () => { if (igual >= 0) E.modelos[igual] = { ...novo, id: E.modelos[igual].id }; else E.modelos.push(novo); cfg.salvar(E); depois(); toast('Modelo guardado para este item.'); };
  if (igual >= 0) confirmar(`Já existe um modelo com o título "${n.titulo}". Substituir pelo texto desta ficha?`, 'Substituir', grava); else grava();
}

// Assinatura do laudo com a S Pen (tela cheia). Cada engenheiro tem a sua assinatura salva na tela Empresa.
async function assinarLaudo(depois) {
  const E = cfg.ler();
  const eng = E.engenheiros.find(e => e.id === V.responsavel.engId) || E.engenheiros.find(e => e.nome === V.responsavel.nome) || E.engenheiros[0];
  const r = await assinar({ salva: eng?.assinaturaId, nome: `${esc(V.responsavel.nome)} · ${esc(V.responsavel.crea)}` });
  if (!r) return;
  let blob = r.blob, meta = r.meta || null;
  if (r.usarSalva) { blob = await db.lerFoto(eng.assinaturaId); if (!blob) return toast('A assinatura salva não foi encontrada.'); meta = eng.assinaturaMeta || null; }
  const id = db.uid(); await db.salvarFoto(id, blob);
  if (r.padrao && eng) {
    if (eng.assinaturaId) await db.excluirFoto(eng.assinaturaId);
    eng.assinaturaId = db.uid(); await db.salvarFoto(eng.assinaturaId, blob); eng.assinaturaMeta = meta; cfg.salvar(E);
  }
  if (V.assinatura?.id) await db.excluirFoto(V.assinatura.id);
  V.assinatura = { id, em: new Date().toISOString(), meta };
  await db.salvarVistoria(V);
  toast('Laudo assinado.');
  // laudo de quem não é o responsável técnico: o lado dele(a) precisa de assinatura salva (colhida uma vez só)
  const rt = rtDaEmpresa(E);
  if (rt && precisaAssRT(E, eng) && !rt.assinaturaId) {
    modal(`<p><b>${esc(rt.nome)}</b> (responsável técnico) ainda não tem assinatura salva, e o lado dele(a) sairia em branco no PDF.</p><p class="mini">Passe o aparelho para ${esc(rt.nome.split(' ')[0])} assinar agora. A assinatura fica guardada na tela Empresa e entra sozinha nos próximos laudos.</p>`,
      [{ t: 'Deixar em branco', f: () => depois && depois() }, { t: 'Colher agora', prim: true, f: () => assinarRT(depois) }]);
    return;
  }
  if (depois) depois();
}
const rtDaEmpresa = E => E.engenheiros.find(e => e.id === E.rtId) || E.engenheiros[0];
// o RT só precisa assinar quando quem elaborou é outra pessoa e essa pessoa não está liberada para assinar sozinha
const precisaAssRT = (E, eng) => { const rt = rtDaEmpresa(E); return !!(rt && V.responsavel.nome && rt.nome && V.responsavel.nome.trim() !== rt.nome.trim() && !eng?.assinaSozinho); };
async function assinarRT(depois) {
  const E = cfg.ler(), rt = rtDaEmpresa(E); if (!rt) return;
  const r = await assinar({ salva: rt.assinaturaId, nome: `${esc(rt.nome)} · ${esc(rt.crea)}`, semPadrao: true, titulo: 'Assinatura do responsável técnico' });
  if (!r) { if (depois) depois(); return; }
  if (!r.usarSalva) {
    if (rt.assinaturaId) await db.excluirFoto(rt.assinaturaId);
    rt.assinaturaId = db.uid(); await db.salvarFoto(rt.assinaturaId, r.blob); rt.assinaturaMeta = r.meta || null; cfg.salvar(E);
    toast('Assinatura do responsável técnico guardada.');
  }
  if (depois) depois();
}

// ---------- revistoria (R01, R02…) ----------
// Cria uma cópia do laudo, com fotos copiadas: o laudo anterior fica guardado como foi emitido.
function iniciarRevistoria() {
  const prox = `R${String(+V.revisao.slice(1) + 1).padStart(2, '0')}`;
  if (!V.ncs.length) return toast(`Este laudo não tem ${termoNC(true)} para verificar.`);
  confirmar(`Criar a revistoria ${prox}? O app faz uma cópia deste laudo (o ${V.revisao} fica guardado como está) para você verificar cada NC depois dos reparos.`, `Criar ${prox}`, async () => {
    toast('Copiando o laudo e as fotos…', 6000);
    const mapa = {};
    for (const id of todasFotos(V)) { const b = await db.lerFoto(id); if (b) { mapa[id] = db.uid(); await db.salvarFoto(mapa[id], b); } }
    let txt = JSON.stringify(V);
    for (const [a, b] of Object.entries(mapa)) txt = txt.split(`"${a}"`).join(`"${b}"`);
    const n = JSON.parse(txt);
    n.historico = [...(V.historico || []), { rev: V.revisao, data: V.emitidoEm || hojeLocal(), vistoria: V.revistoria?.data || V.vistoria.data }];
    Object.assign(n, { id: db.uid(), origem: V.id, revisao: prox, criadoEm: new Date().toISOString(), assinatura: null, emitidoEm: null,
      revistoria: { data: hojeLocal(), acompanhantes: '', representante: '' } });
    n.ncs.forEach(x => { x.revAnt = x.rev ? { s: x.rev.s, obs: x.rev.obs } : null; x.rev = x.rev?.s === 'c' ? { ...x.rev } : { s: '', obs: '', fotos: [] }; });
    await db.salvarVistoria(n); V = normalizar(n);
    location.hash = `#/v/${n.id}/rev`;
  });
}
const REV = [['c', 'Corrigida'], ['p', 'Parcialmente corrigida'], ['n', 'Não corrigida']];
function telaRevistoria() {
  if (V.revisao === 'R00') { location.hash = `#/v/${V.id}`; return; }
  const nums = numerarNCs(V), R = V.revistoria;
  const lista = [...V.ncs].filter(n => !n.novaRev).sort((x, y) => nums[x.id].localeCompare(nums[y.id]));
  app.innerHTML = `${topo(`Revistoria ${V.revisao}`, `#/v/${V.id}`)}
  <main class="pad form">
    <p class="mini">Verifique cada NC do laudo ${esc(V.historico.at(-1)?.rev || 'R00')} depois dos reparos. Toque no resultado; abra a ficha para a observação e as fotos da revistoria. NCs novas, constatadas agora, entram pelo checklist e saem marcadas como novas.</p>
    ${campo('Data da revistoria', 'revistoria.data', 'date')}
    ${campo('Quem acompanhou', 'revistoria.acompanhantes')}
    ${campo(V.tipoLaudo === 'obra' ? 'Representante da empresa executora (se houver)' : 'Representante da construtora (se houver)', 'revistoria.representante')}
    <div class="lista">${lista.map(n => {
      const a = V.ambientes.find(x => x.id === n.ambId);
      return `<div class="cartao rev-item"><a href="#/v/${V.id}/nc/${n.id}"><b>${nums[n.id]} · ${esc(n.titulo)}</b><span class="mini">${esc(a ? nomeAmb(V, a) : '')} · ${plural((n.rev?.fotos || []).length, 'foto', 'fotos')} da revistoria${n.revAnt?.s ? ` · antes: ${esc(REV.find(r => r[0] === n.revAnt.s)?.[1].toLowerCase())}` : ''}</span></a>
        <div class="sts tres">${REV.map(([k, t]) => `<button class="st st-${k === 'c' ? 'C' : k === 'n' ? 'NC' : 'NA'} ${n.rev?.s === k ? 'on' : ''}" data-rv="${n.id}" data-s="${k}">${t}</button>`).join('')}</div></div>`;
    }).join('')}</div>
    <a class="btn prim grande" href="#/v/${V.id}">Concluir ›</a>
  </main>`;
  app.querySelectorAll('[data-c]').forEach(el => el.oninput = () => { definir(el.dataset.c, el.value); salvar(); });
  app.querySelectorAll('[data-rv]').forEach(b => b.onclick = () => {
    const n = V.ncs.find(x => x.id === b.dataset.rv); n.rev = { fotos: [], obs: '', ...n.rev, s: b.dataset.s }; salvar();
    b.parentElement.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
  });
}

function modal(html, botoes) {
  const m = document.createElement('div');
  m.className = 'modal jan';
  m.innerHTML = `<div class="caixa">${html}<div class="mbot">${botoes.map((b, i) => `<button class="btn ${b.prim ? 'prim' : b.perigo ? 'perigo' : 'sec'}" data-i="${i}">${esc(b.t)}</button>`).join('')}</div></div>`;
  document.body.appendChild(m);
  m.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { m.remove(); botoes[b.dataset.i].f(); });
  m.onclick = e => { if (e.target === m) m.remove(); };
  return m;
}
const confirmar = (txt, ok, f) => modal(`<p>${esc(txt)}</p>`, [{ t: 'Cancelar', f: () => {} }, { t: ok, perigo: true, f }]);

// ---------- listas de fotos (imóvel e ART) ----------
const LAYS = [['auto', 'Automático'], ['par', 'Par'], ['tres', 'Três'], ['grade', 'Grade 2×2'], ['destaque', 'Destaque'], ['termo', 'Termográfica'], ['faixa', 'Faixa']];
const chipsLay = atual => `<div class="fld"><span class="rot">Arranjo das fotos no laudo ${btnI('lay')}</span><div class="chips">${LAYS.map(([k, t]) => `<button class="chip ${(atual || 'auto') === k ? 'on' : ''}" data-lay="${k}">${t}</button>`).join('')}</div></div>`;
function telaListaFotos({ titulo, chaveLista, ajuda, legendaPh, extra = '', pdf = false }) {
  const lista = V[chaveLista];
  app.innerHTML = `${topo(titulo, `#/v/${V.id}`)}
  <main class="pad form">
    <p class="mini">${ajuda}</p>
    ${extra}
    ${pdf ? '' : chipsLay(V.layFotosImovel)}
    <div class="fotos ${pdf ? 'paginas' : ''}">${lista.map((f, i) => pdf ? `<figure><img data-foto="${f.id}" alt="">
      <input class="leg" data-leg="${i}" value="${esc(f.leg)}" placeholder="${legendaPh}">
      <button class="x" data-xf="${i}" aria-label="Excluir">×</button></figure>` : figFoto(f, i, legendaPh)).join('')}</div>
    ${pdf ? `<label class="btn prim grande">${lista.length ? 'Trocar pelo PDF da ART' : 'Enviar o PDF da ART'}<input type="file" accept="application/pdf,.pdf" id="pdfin" hidden></label>
      <p class="mini" id="pdfmsg">Use o PDF baixado do site do CREA. Cada página vira uma folha inteira do Anexo A, do tamanho original.</p>` : ''}
    <div class="linha2">
      <label class="btn ${pdf ? 'sec' : 'prim'}">${pdf ? 'Foto de uma página' : 'Tirar foto'}<input type="file" accept="image/*" capture="environment" id="cam" hidden></label>
      <label class="btn sec">Da galeria<input type="file" accept="image/*" multiple id="gal" hidden></label>
    </div>
    <a class="btn prim grande" href="#/v/${V.id}">Concluir ›</a>
  </main>`;
  app.querySelectorAll('[data-foto]').forEach(img => urlFoto(img.dataset.foto).then(u => img.src = u));
  app.querySelectorAll('[data-leg]').forEach(el => el.oninput = () => { lista[el.dataset.leg].leg = el.value; salvar(); });
  app.querySelectorAll('[data-lay]').forEach(b => b.onclick = () => { V.layFotosImovel = b.dataset.lay; salvar(); rota(); });
  app.querySelectorAll('[data-xf]').forEach(b => b.onclick = () => confirmar(pdf ? 'Excluir esta página?' : 'Excluir esta foto?', 'Excluir', () => {
    const [f] = lista.splice(+b.dataset.xf, 1); excluirFotoAnot(f); salvar(); rota();
  }));
  if (!pdf) ligarFotos(lista, rota);
  const add = async files => { for (const f of files) { const id = db.uid(); await db.salvarFoto(id, await db.prepararFoto(f, pdf ? 2400 : 2000)); lista.push({ id, leg: '' }); } salvar(); rota(); };
  $('#cam').onchange = e => add(e.target.files);
  $('#gal').onchange = e => add(e.target.files);
  const pin = $('#pdfin');
  if (pin) pin.onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    const msg = $('#pdfmsg');
    try {
      const { paginasDoPdf } = await import('./artpdf.js');
      const pags = await paginasDoPdf(f, (i, n) => { msg.textContent = `Lendo o PDF… página ${i} de ${n}`; });
      lista.splice(0).forEach(x => db.excluirFoto(x.id));
      for (let i = 0; i < pags.length; i++) { const id = db.uid(); await db.salvarFoto(id, pags[i]); lista.push({ id, leg: `Página ${i + 1} de ${pags.length}`, pdf: true }); }
      salvar(); toast(`ART anexada: ${plural(pags.length, 'página', 'páginas')}.`); rota();
    } catch (err) { msg.textContent = `Não foi possível ler o PDF: ${err.message}.`; msg.classList.add('t'); }
  };
  const art = $('#artnum'); if (art) art.oninput = () => { V.responsavel.art = art.value; salvar(); };
  const aa = $('#artass'); if (aa) { const g = () => { V.artAss = { on: aa.checked, local: $('#artloc').value, data: $('#artdat').value, y: +$('#arty').value || 85 }; salvar(); $('#artassc').hidden = !aa.checked; }; aa.onchange = g; ['#artloc', '#artdat', '#arty'].forEach(s => $(s).oninput = g); }
}
const telaFotosImovel = () => telaListaFotos({ titulo: rotFotos(), chaveLista: 'fotosImovel', ajuda: ehVia() ? 'Vista geral do trecho nos dois sentidos, esquinas, placas com o nome da rua e números de referência. Saem no item 1.1 do laudo.' : `Fachada do prédio ou da casa, acesso, ${Tec.ehInsp(V) ? 'entorno e cobertura' : 'porta da unidade, medidores'}. Saem no item 1.1 do laudo.`, legendaPh: 'Legenda (ex.: fachada principal)' });
const telaArt = () => telaListaFotos({ titulo: 'ART', chaveLista: 'artFotos', pdf: true, ajuda: 'A ART entra no Anexo A ocupando a folha inteira, sem cabeçalho, como o documento original. Pode ter quantas páginas forem necessárias.', legendaPh: 'Página',
  extra: `<label class="fld">Nº da ART<input id="artnum" value="${esc(V.responsavel.art)}" inputmode="numeric"></label>
    <label class="chk"><input type="checkbox" id="artass" ${V.artAss?.on ? 'checked' : ''}> Assinar a ART neste laudo (use só se a ART enviada ainda não estiver assinada)</label>
    <div id="artassc" ${V.artAss?.on ? '' : 'hidden'}><div class="linha2"><label class="fld">Local<input id="artloc" value="${esc(V.artAss?.local ?? V.imovel?.cidade ?? '')}"></label><label class="fld">Data<input id="artdat" type="date" value="${esc(V.artAss?.data ?? new Date().toISOString().slice(0, 10))}"></label></div>
    <label class="fld">Altura da assinatura na última página (% a partir do topo)<input id="arty" type="number" min="40" max="95" value="${V.artAss?.y ?? 85}"></label>
    <p class="mini">A assinatura do responsável técnico (cadastrada em Empresa) entra com local e data no rodapé da última página da ART. Ajuste a altura para cair no espaço livre.</p></div>` });

// ---------- planta e croqui (uma geral e, nos edifícios, uma por pavimento) ----------
async function telaPlanta(pavId = null) {
  const nums = numerarNCs(V);
  const pav = pavId ? V.pavs.find(p => p.id === pavId) : null;
  if (pavId && !pav) { location.hash = `#/v/${V.id}/planta`; return; }
  const dono = pav || V;
  const pl = dono.planta;
  const daPlanta = n => { const a = V.ambientes.find(x => x.id === n.ambId); return a && plantaDoAmb(V, a) === pl; };
  const ambsDaqui = V.ambientes.filter(a => a.tipo !== 'G' && a.tipo !== 'P' && (pav ? a.pavId === pav.id : !pavDe(V, a)?.planta));
  const outras = [{ id: null, nome: 'Planta geral', pl: V.planta }, ...V.pavs.map(p => ({ id: p.id, nome: pavNome(p), pl: p.planta }))];
  app.innerHTML = `${topo(pav ? `Planta · ${pavNome(pav)}` : 'Planta e croqui', `#/v/${V.id}`)}
  <main class="pad form">
    ${V.pavs.length ? `<div class="chips">${outras.map(o => `<a class="chip ${o.id === pavId ? 'on' : ''}" href="#/v/${V.id}/planta${o.id ? `/${o.id}` : ''}">${esc(o.nome)}${o.pl ? ' ✓' : ''}</a>`).join('')}</div>
      <p class="mini">Cada pavimento pode ter a sua planta. Os ambientes de um pavimento sem planta usam a planta geral.</p>` : ''}
    <p class="mini">Envie a planta (imagem ou PDF) ou desenhe o croqui no próprio app. Dá também para desenhar por cima da planta enviada. Em cada ficha, toque em "Marcar na planta". O croqui sai no item 7 do laudo, junto do quadro-resumo.</p>
    ${pl ? `<div class="planta" id="pl"><img id="plimg" alt="Planta">${V.ncs.filter(n => n.croqui && daPlanta(n)).map(n => `<span class="pino" style="left:${n.croqui.x * 100}%;top:${n.croqui.y * 100}%">${nums[n.id].slice(3)}</span>`).join('')}</div>` : '<div class="semfoto">Nenhuma planta ainda</div>'}
    <div class="linha2">
      <button class="btn prim" id="desenhar">${pl?.desenho ? 'Editar o desenho' : pl ? 'Desenhar por cima' : 'Desenhar o croqui'}</button>
      <label class="btn sec">${pl ? 'Trocar a planta' : 'Enviar a planta'}<input type="file" accept="image/*,application/pdf,.pdf" id="plin" hidden></label>
    </div>
    <p class="mini" id="plmsg"></p>
    ${listaRevisoes(pl, 'p')}
    ${pl ? '<button class="btn link" id="plrem">Remover a planta</button>' : ''}
    <a class="btn prim grande" href="#/v/${V.id}">Ir para os ambientes ›</a>
  </main>`;
  if (pl) $('#plimg').src = await urlFoto(pl.id);
  const apagarPlanta = async () => { for (const id of new Set(idsPlanta(pl).filter(Boolean))) await db.excluirFoto(id); };
  ligarRevisoes(() => dono, () => telaPlanta(pavId), () => { if (V.ncs.some(n => n.croqui && daPlanta(n))) setTimeout(() => toast('Confira as marcações das fichas: a posição pode ter mudado.', 5000), 2500); });
  app.querySelectorAll('.rev-cro [data-foto]').forEach(async i => { i.src = await urlFoto(i.dataset.foto); });
  const limparMarcas = () => V.ncs.forEach(n => { if (daPlanta(n)) n.croqui = null; });
  $('#plin').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    let blob;
    try {
      if (f.type === 'application/pdf' || /\.pdf$/i.test(f.name)) {
        $('#plmsg').textContent = 'Lendo o PDF da planta…';
        const { paginasDoPdf } = await import('./artpdf.js');
        blob = (await paginasDoPdf(f))[0];
      } else blob = await db.prepararFoto(f, 2400);
    } catch (err) { $('#plmsg').textContent = `Não foi possível ler o arquivo: ${err.message}.`; return; }
    const hist = pl?.desenho ? (({ hist: h = [], ...ant }) => [...h, ant])(pl) : pl?.hist || []; if (pl && !pl.desenho) await db.excluirFoto(pl.id);   // o desenho anterior vira revisão guardada
    const id = db.uid(); await db.salvarFoto(id, blob);
    dono.planta = { id, hist, rev: hist.length ? (hist.at(-1).rev || 0) + 1 : 0, em: new Date().toISOString() }; salvar(); telaPlanta(pavId);
  };
  $('#desenhar').onclick = async () => {
    const d = pl?.desenho, rascunho = db.rascunhoCroqui(V.id, pavId || 'geral');
    const fundoId = d ? d.fundoId : (pl?.id || null);
    const r = await editarCroqui({ itens: d?.itens || [], fundo: fundoId ? await urlFoto(fundoId) : null, escala: d?.escala || null, papel: d?.papel || null, opcoes: d?.opcoes || {},
      ambientes: ambsDaqui.map(a => ({ id: a.id, nome: a.nome, sigla: a.sigla, med: a.med || {} })), areaMemorial: pav ? '' : V.imovel.areaMemorial, trena, rascunho, pinos: V.ncs.filter(n => n.croqui && daPlanta(n)).map(n => n.croqui) });
    if (!r) return rascunho.apagar();
    const id = db.uid(); await db.salvarFoto(id, r.blob);
    let idMed = null; if (r.blobMed) { idMed = db.uid(); await db.salvarFoto(idMed, r.blobMed); }
    const desenho = { itens: r.itens, fundoId, escala: r.escala, papel: r.papel, opcoes: r.opcoes }, rv = proximaRevisao(pl, desenho);
    if (!rv) { if (pl.idMed) await db.excluirFoto(pl.idMed); if (pl.id !== fundoId) await db.excluirFoto(pl.id); }
    const mudou = pl && !d && V.ncs.some(n => n.croqui && daPlanta(n));
    r.ambientes.forEach(x => { const a = V.ambientes.find(y => y.id === x.id); if (a) a.med = x.med; });
    // papel ampliado: as marcações das NCs mudam de fração para continuarem no mesmo ponto do desenho
    if (r.mapa && d && (r.mapa.q || r.mapa.w1 !== r.mapa.w0 || r.mapa.h1 !== r.mapa.h0 || r.mapa.ox || r.mapa.oy)) V.ncs.forEach(n => {
      if (!n.croqui || !daPlanta(n)) return; let x = n.croqui.x * r.mapa.w0, y = n.croqui.y * r.mapa.h0; for (let i = 0; i < (r.mapa.q || 0); i++) [x, y] = [-y, x];
      n.croqui = { x: (x + r.mapa.ox) / r.mapa.w1, y: (y + r.mapa.oy) / r.mapa.h1 };
    });
    dono.planta = { id, ...(idMed ? { idMed } : {}), desenho, ...(rv || { rev: pl.rev || 0, em: pl.em, hist: pl.hist || [] }) }; salvar(); db.salvarVistoria(V).then(rascunho.apagar); telaPlanta(pavId);
    toast(mudou ? 'Croqui salvo. Confira as marcações já feitas: a posição pode ter mudado.' : rv ? `Croqui salvo como ${nRev(dono.planta)}.${dono.planta.hist.length ? ' A revisão anterior continua guardada.' : ''}` : 'Sem mudanças no desenho: a revisão continua a mesma.');
  };
  const rem = $('#plrem');
  if (rem) rem.onclick = () => confirmar('Remover a planta, o desenho e todas as revisões? As marcações feitas nela também saem.', 'Remover', async () => {
    limparMarcas(); await apagarPlanta(); dono.planta = null; salvar(); telaPlanta(pavId);
  });
}

// ---------- revisões do croqui: salvar nunca sobrepõe o desenho anterior ----------
const nRev = p => `R${String(p?.rev || 0).padStart(2, '0')}`;
const copiaDesenho = d => JSON.stringify([d.itens, d.escala, d.papel, d.opcoes && { ...d.opcoes, esp: d.opcoes.esp || undefined }]);
// planta anterior → { rev, em, hist } da nova; null se nada mudou no desenho
function proximaRevisao(p, desenho) {
  if (!p?.desenho) return { rev: p?.hist?.length ? (p.hist.at(-1).rev || 0) + 1 : 0, em: new Date().toISOString(), hist: p?.hist || [] };
  if (copiaDesenho(p.desenho) === copiaDesenho(desenho)) return null;
  const { hist = [], ...ant } = p; return { rev: (p.rev || 0) + 1, em: new Date().toISOString(), hist: [...hist, ant] };
}
const dataHora = s => (s ? new Date(s).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' }) : '');
const listaRevisoes = (p, chave) => (p?.hist?.length ? `<details class="cfg"><summary>Revisões anteriores (${p.hist.length}) · atual: ${nRev(p)}</summary><div class="form">${[...p.hist].reverse().map(h => `<div class="rev-cro"><img data-foto="${h.id}" alt="Croqui ${nRev(h)}"><div><b>${nRev(h)}</b> <span class="mini">${dataHora(h.em)}</span><div class="pav-b"><button class="btn sec mini-btn" data-rvolta="${chave}|${h.rev || 0}">Usar esta</button><button class="btn link" data-rexc="${chave}|${h.rev || 0}">Excluir</button></div></div></div>`).join('')}<p class="mini">"Usar esta" cria uma revisão nova igual à escolhida: nenhuma se perde.</p></div></details>` : p?.desenho ? `<p class="mini">Revisão ${nRev(p)}${p.em ? ` · ${dataHora(p.em)}` : ''}. Ao salvar uma alteração, o app cria a revisão seguinte e guarda esta.</p>` : '');
// donoDe(chave) devolve o objeto que tem .planta
function ligarRevisoes(donoDe, re, nova = () => {}) {
  app.querySelectorAll('[data-rvolta]').forEach(b => b.onclick = () => {
    const [ch, r] = b.dataset.rvolta.split('|'), o = donoDe(ch), h = o.planta.hist.find(x => (x.rev || 0) === +r); if (!h) return;
    confirmar(`Voltar ao desenho da ${nRev(h)}? A ${nRev(o.planta)} continua guardada.`, 'Usar esta', async () => {
      const { hist, ...ant } = o.planta, n = JSON.parse(JSON.stringify(h));
      for (const k of ['id', 'idMed']) if (n[k]) { const bl = await db.lerFoto(n[k]); if (bl) { n[k] = db.uid(); await db.salvarFoto(n[k], bl); } }
      o.planta = { ...n, rev: (ant.rev || 0) + 1, em: new Date().toISOString(), hist: [...hist, ...(ant.desenho ? [ant] : [])] }; nova(o); salvar(); re(); toast(`Desenho da ${nRev(h)} em uso, como ${nRev(o.planta)}.`);
    });
  });
  app.querySelectorAll('[data-rexc]').forEach(b => b.onclick = () => {
    const [ch, r] = b.dataset.rexc.split('|'), o = donoDe(ch), i = o.planta.hist.findIndex(x => (x.rev || 0) === +r); if (i < 0) return;
    confirmar(`Excluir a ${nRev(o.planta.hist[i])}? Não dá para desfazer.`, 'Excluir', async () => { const [h] = o.planta.hist.splice(i, 1), usados = new Set(idsPlanta(o.planta)); for (const id of new Set(idsPlanta(h))) if (id && !usados.has(id)) await db.excluirFoto(id); salvar(); re(); });
  });
}

// ---------- croqui avulso (sem laudo): um ou mais desenhos, folha da empresa em PDF, CAD e imagem ----------
async function telaCroqui() {
  const K = V.croqui, eng = cfg.ler().engenheiros, prontas = K.folhas.filter(f => f.planta?.vet), semEsc = prontas.filter(f => !f.planta.desenho.escala);
  const chips = (rot, cam, op) => `<div class="fld"><span class="rot">${rot}</span><div class="chips">${op.map(([k, t]) => `<button class="chip ${pegar(cam) === k ? 'on' : ''}" data-ck="${cam}" data-v="${k}">${t}</button>`).join('')}</div></div>`;
  app.innerHTML = `${topo('Croqui', '#/')}
  <main class="pad form">
    ${K.folhas.map((f, i) => `<section class="cartao folha">
      ${K.folhas.length > 1 || f.nome ? `<label class="fld">Nome deste desenho<input type="text" data-c="croqui.folhas.${i}.nome" value="${esc(f.nome)}" placeholder="ex.: Térreo, Cobertura, Detalhe do banheiro"></label>` : ''}
      ${f.planta ? `<div class="planta"><img data-foto="${f.planta.id}" alt="Croqui ${i + 1}"></div>` : '<div class="semfoto">Nenhum desenho ainda</div>'}
      <div class="linha2"><button class="btn prim" data-des="${i}">${f.planta?.desenho ? '✎ Editar o desenho' : f.planta ? '✎ Desenhar por cima' : '✎ Desenhar'}</button>
        ${f.planta ? `<button class="btn sec" data-rem="${i}">${K.folhas.length > 1 ? 'Excluir este desenho' : 'Apagar e recomeçar'}</button>` : `<label class="btn sec">Usar uma planta de fundo<input type="file" accept="image/*,application/pdf,.pdf" data-fundo="${i}" hidden></label>`}</div>
      ${listaRevisoes(f.planta, i)}
      ${!f.planta && K.folhas.length > 1 ? `<button class="btn link" data-rem="${i}">Remover esta folha</button>` : ''}
    </section>`).join('')}
    <button class="btn sec" id="mais">+ Outro desenho (pavimento, cobertura, detalhe)</button>
    <p class="mini" id="cmsg"></p>

    <h2>Dados da folha</h2>
    <p class="mini">Tudo é opcional: o que ficar em branco não aparece.</p>
    ${campo('Título', 'croqui.titulo', 'text', 'placeholder="Croqui da edificação"')}
    ${campo('Contratante', 'cliente.nome')}
    ${campo('Local (endereço, unidade)', 'imovel.endereco')}
    ${campo('Assunto', 'croqui.assunto', 'text', 'placeholder="ex.: Inspeção de infiltração"')}
    ${campo('Data da visita', 'vistoria.data', 'date')}
    ${campo('Observações', 'croqui.obs', 'area')}
    <label class="fld">Elaborado por<select id="aut"><option value="">Não mostrar</option>${eng.map(e => `<option value="${esc(e.id)}" ${K.mostrarAutor && V.responsavel.engId === e.id ? 'selected' : ''}>${esc(e.nome)}</option>`).join('')}</select></label>

    <h2>Exportar</h2>
    ${chips('Papel', 'croqui.papel', [['A4', 'A4'], ['A3', 'A3']])}
    ${chips('Posição da folha', 'croqui.orient', [['auto', 'Automática'], ['h', 'Deitada'], ['v', 'Em pé']])}
    ${chips('Tamanho do desenho', 'croqui.modo', [['tec', 'Em escala (1:50, 1:100…)'], ['fit', 'Ocupar a folha']])}
    ${semEsc.length ? '<p class="mini">⚠ Há desenho sem escala: no croqui, desenhe uma ↔ Cota e informe a medida real. Sem isso, a folha sai "Sem escala" e o CAD sai com tamanho aproximado.</p>' : ''}
    <button class="btn prim grande" id="xpdf" ${prontas.length ? '' : 'disabled'}>Folha em PDF (identidade da empresa)</button>
    <button class="btn sec grande" id="xdxf" ${prontas.length ? '' : 'disabled'}>Arquivo para AutoCAD (DXF)</button>
    <button class="btn sec grande" id="xpng" ${prontas.length ? '' : 'disabled'}>Imagem (PNG)</button>
    <p class="mini">O DXF abre direto no AutoCAD e em outros programas de CAD, em metros e com camadas separadas. Para ter o DWG, abra o DXF no AutoCAD e use "Salvar como". Para medir no papel, imprima o PDF em 100%, sem "ajustar à página".</p>

    <button class="btn link" id="exp">Salvar cópia de segurança (.json)</button>
    <button class="btn link" id="del">Excluir este croqui</button>
  </main>`;
  app.querySelectorAll('[data-foto]').forEach(async i => { i.src = await urlFoto(i.dataset.foto); });
  app.querySelectorAll('[data-c]').forEach(i => i.oninput = () => { definir(i.dataset.c, i.value); salvar(); });
  app.querySelectorAll('[data-ck]').forEach(b => b.onclick = () => { definir(b.dataset.ck, b.dataset.v); salvar(); b.parentNode.querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x === b)); });
  $('#aut').onchange = e => { const x = eng.find(g => g.id === e.target.value); K.mostrarAutor = !!x; if (x) V.responsavel = { ...V.responsavel, nome: x.nome, titulo: x.titulo, crea: x.crea, engId: x.id }; salvar(); };
  $('#mais').onclick = () => { K.folhas.push({ id: db.uid(), nome: '', planta: null }); salvar(); telaCroqui(); };
  const apagar = async p => { for (const id of new Set(idsPlanta(p).filter(Boolean))) await db.excluirFoto(id); };
  const novaRev = o => { K.rev = (K.rev ?? Math.max(0, ...K.folhas.map(f => (f === o ? 0 : f.planta?.rev || 0)))) + 1; if (K.folhas.length === 1 && o?.planta) o.planta.rev = K.rev = Math.max(K.rev, o.planta.rev || 0); };
  ligarRevisoes(i => K.folhas[+i], telaCroqui, novaRev);
  app.querySelectorAll('[data-rem]').forEach(b => b.onclick = async () => {
    const i = +b.dataset.rem, f = K.folhas[i], tirar = async () => { await apagar(f.planta); if (f.planta?.vet) novaRev(); if (K.folhas.length > 1) K.folhas.splice(i, 1); else f.planta = null; salvar(); telaCroqui(); };
    if (f.planta) confirmar('Apagar este desenho e todas as revisões dele? Não dá para desfazer.', 'Apagar', tirar); else tirar();
  });
  app.querySelectorAll('[data-fundo]').forEach(inp => inp.onchange = async e => {
    const a = e.target.files[0]; if (!a) return; const f = K.folhas[+inp.dataset.fundo];
    try {
      let blob;
      if (a.type === 'application/pdf' || /\.pdf$/i.test(a.name)) { $('#cmsg').textContent = 'Lendo o PDF da planta…'; blob = (await (await import('./artpdf.js')).paginasDoPdf(a))[0]; } else blob = await db.prepararFoto(a, 2400);
      const id = db.uid(); await db.salvarFoto(id, blob); f.planta = { id }; salvar(); telaCroqui();
    } catch (err) { $('#cmsg').textContent = `Não foi possível ler o arquivo: ${err.message}.`; }
  });
  app.querySelectorAll('[data-des]').forEach(b => b.onclick = async () => {
    const f = K.folhas[+b.dataset.des], p = f.planta, d = p?.desenho, fundoId = d ? d.fundoId : (p?.id || null), rascunho = db.rascunhoCroqui(V.id, f.id);
    const r = await editarCroqui({ itens: d?.itens || [], fundo: fundoId ? await urlFoto(fundoId) : null, escala: d?.escala || null, papel: d?.papel || null, opcoes: d?.opcoes || {}, trena, avulso: true, rascunho });
    if (!r) return rascunho.apagar();
    const desenho = { itens: r.itens, fundoId, escala: r.escala, papel: r.papel, opcoes: r.opcoes }, rv = proximaRevisao(p, desenho), primeira = !K.folhas.some(x => x.planta?.vet) && K.rev == null;
    const id = db.uid(); await db.salvarFoto(id, r.blob); if (!rv && p.id !== fundoId) await db.excluirFoto(p.id);
    f.planta = { id, vet: r.vet, recorte: r.recorte, upm: r.upm, desenho, ...(rv || { rev: p.rev || 0, em: p.em, hist: p.hist || [] }) };
    if (primeira) K.rev = 0; else if (rv) novaRev(f);
    salvar(); db.salvarVistoria(V).then(rascunho.apagar); telaCroqui(); toast(rv ? `Croqui salvo como ${nRev(f.planta)}.${f.planta.hist.length ? ' A revisão anterior continua guardada.' : ''}` : 'Sem mudanças no desenho: a revisão continua a mesma.');
  });

  const base = [K.titulo || 'Croqui', V.imovel.endereco].filter(Boolean).join(' - ').replace(/[\\/:*?"<>|]+/g, ' ').trim().slice(0, 90) + ` - ${nRev({ rev: K.rev ?? K.folhas[0]?.planta?.rev })}`;
  // oferece compartilhar (quando o aparelho aceita o tipo de arquivo) ou salvar em Downloads
  const entregar = (arqs, ver = false) => {
    const pode = navigator.canShare && navigator.canShare({ files: arqs });
    modal(`<h2>Arquivo pronto</h2><p>${arqs.map(a => `${esc(a.name)} <span class="mini">(${Math.max(1, Math.round(a.size / 1024))} KB)</span>`).join('<br>')}</p>`, [
      { t: 'Fechar', f: () => {} }, ...(ver ? [{ t: 'Ver', f: () => { location.href = URL.createObjectURL(arqs[0]); } }] : []),
      { t: 'Salvar em Downloads', prim: !pode, f: () => { arqs.forEach((a, i) => setTimeout(() => baixar(a, a.name), i * 400)); toast('Salvo em Downloads.'); } },
      ...(pode ? [{ t: 'Compartilhar', prim: true, f: async () => { try { await navigator.share({ files: arqs, title: base }); } catch (e) { if (e.name !== 'AbortError') toast('Não foi possível compartilhar. Use "Salvar em Downloads".'); } } }] : [])]);
  };
  const gerar = (id, fn) => { $(id).onclick = async () => { const b = $(id), t = b.textContent; b.disabled = true; b.textContent = 'Gerando…'; try { await fn(); } catch (e) { console.error(e); toast(`Não foi possível gerar: ${e.message}`, 5000); } b.disabled = false; b.textContent = t; }; };
  gerar('#xpdf', async () => {
    const { gerarFolhaCroqui } = await import('./pdf.js'), r = V.responsavel;
    const folhas = await Promise.all(prontas.map(async f => ({ nome: f.nome, blob: await db.lerFoto(f.planta.id), recorte: f.planta.recorte, upm: f.planta.upm, escala: !!f.planta.desenho.escala })));
    const blob = await gerarFolhaCroqui(folhas, { titulo: K.titulo, revisao: nRev({ rev: K.rev ?? K.folhas[0]?.planta?.rev }), cliente: V.cliente.nome, endereco: V.imovel.endereco, assunto: K.assunto, data: V.vistoria.data, obs: K.obs, papel: K.papel, orient: K.orient, modo: K.modo, autor: K.mostrarAutor && r.nome ? [r.nome, r.titulo, r.crea].filter(Boolean).join(' · ') : '' }, { lerFoto: id => db.lerFoto(id) });
    entregar([new File([blob], `${base}.pdf`, { type: 'application/pdf' })], true);
  });
  gerar('#xdxf', async () => {
    const { gerarDXF } = await import('./cad.js');
    const blob = gerarDXF(prontas.map(f => ({ nome: f.nome, vet: f.planta.vet, upm: f.planta.upm, escala: !!f.planta.desenho.escala })), K.titulo || 'Croqui');
    entregar([new File([blob], `${base}.dxf`, { type: 'application/dxf' })]);
  });
  gerar('#xpng', async () => entregar(await Promise.all(prontas.map(async (f, i) => new File([await db.lerFoto(f.planta.id)], `${base}${prontas.length > 1 ? ` - ${(f.nome || i + 1).toString().replace(/[\\/:*?"<>|]+/g, ' ')}` : ''}.png`, { type: 'image/png' })))));
  $('#exp').onclick = async () => baixar(await db.exportarVistoria(V, todasFotos(V)), `${base}.json`);
  $('#del').onclick = () => confirmar('Excluir este croqui deste aparelho? Não dá para desfazer.', 'Excluir', async () => { clearTimeout(timer); pendente = null; for (const id of todasFotos(V)) await db.excluirFoto(id); await db.excluirVistoria(V.id); location.hash = ''; });
}

// Marcar o local da NC tocando na planta do ambiente dela (tela cheia)
async function marcarNaPlanta(n, num, aoFim) {
  const nums = numerarNCs(V);
  const a = V.ambientes.find(x => x.id === n.ambId), pl = plantaDoAmb(V, a);
  const mesma = x => { const b = V.ambientes.find(y => y.id === x.ambId); return b && plantaDoAmb(V, b) === pl; };
  const m = document.createElement('div');
  m.className = 'tela-cheia';
  m.innerHTML = `<div class="tc-topo"><b>Toque no local da ${num}</b><button class="btn sec" id="tcx">Fechar</button></div>
    <div class="tc-corpo"><div class="planta" id="tcp"><img id="tci" alt="Planta">
    ${V.ncs.filter(x => x.croqui && x !== n && mesma(x)).map(x => `<span class="pino outro" style="left:${x.croqui.x * 100}%;top:${x.croqui.y * 100}%">${nums[x.id].slice(3)}</span>`).join('')}
    ${n.croqui ? `<span class="pino" id="atual" style="left:${n.croqui.x * 100}%;top:${n.croqui.y * 100}%">${num.slice(3)}</span>` : ''}</div></div>`;
  document.body.appendChild(m);
  m.querySelector('#tci').src = await urlFoto(pl.id);
  m.querySelector('#tcx').onclick = () => { m.remove(); aoFim(); };
  m.querySelector('#tcp').onclick = e => {
    const r = e.currentTarget.getBoundingClientRect();
    n.croqui = { x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) };
    salvar(); m.remove(); aoFim(); toast(`${num} marcada na planta.`);
  };
}

// ---------- pavimentos, blocos e amostragem de unidades (edifícios) ----------
const PAV_UNICOS = ['Subsolo', 'Térreo', 'Mezanino', 'Pavimento de lazer', 'Cobertura', 'Ático', 'Pavimento técnico', 'Barrilete'];
const AMB_UNIDADE = ['Sala de estar e jantar', 'Dormitório 1', 'Dormitório 2', 'Banheiro social', 'Cozinha', 'Área de serviço', 'Varanda'];
function copiarAmbientes(de, para) {
  V.ambientes.filter(a => a.pavId === de).forEach(a => {
    const g = V.ambientes.findIndex(x => x.tipo === 'G' || x.tipo === 'P');
    V.ambientes.splice(g < 0 ? V.ambientes.length : g, 0, { id: db.uid(), nome: a.nome, sigla: a.sigla, tipo: a.tipo, pavId: para, itens: {}, extras: [] });
  });
}
// na inspeção e na investigação cada unidade começa como um local só; dá para separar por ambiente, se for preciso
const ambsUnidade = () => (Tec.ehTec(V) ? [...Tec.perfil(V).ambs, ...AMB_UNIDADE] : AMB_UNIDADE), ambsPadrao = () => (Tec.ehTec(V) ? Tec.perfil(V).ambs : AMB_UNIDADE);
function gerarAmbientesUnidade(pavId, nomes) {
  for (const nome of nomes) {
    const s0 = AMBIENTES_SUGERIDOS.find(x => x.nome === nome) || { nome, sigla: nome === 'Unidade inteira' ? 'UNID.' : nome.toUpperCase().slice(0, 8), tipo: 'S' }, s = Tec.ehTec(V) ? { ...s0, tipo: Tec.perfil(V).unidade } : s0;
    const g = V.ambientes.findIndex(x => x.tipo === 'G' || x.tipo === 'P');
    V.ambientes.splice(g < 0 ? V.ambientes.length : g, 0, { id: db.uid(), nome: s.nome, sigla: s.sigla, tipo: s.tipo, pavId, itens: {}, extras: [] });
  }
}
// Sorteio da amostra: pavimentos inferior, intermediário e último primeiro; depois ao acaso
function sortearAmostra(unidades, n, andar) {
  const por = {}; unidades.forEach(u => { (por[andar(u)] ??= []).push(u); });
  const andares = Object.keys(por).map(Number).sort((a, b) => a - b);
  const pega = arr => arr.splice(Math.floor(Math.random() * arr.length), 1)[0];
  const out = [];
  for (const k of [...new Set([andares[0], andares[Math.floor((andares.length - 1) / 2)], andares.at(-1)])]) if (k !== undefined && out.length < n && por[k].length) out.push(pega(por[k]));
  const resto = andares.flatMap(k => por[k]);
  while (out.length < n && resto.length) out.push(pega(resto));
  return out.sort((a, b) => andar(a) - andar(b) || a.localeCompare(b, 'pt', { numeric: true }));
}
function telaPavs() {
  const A = V.amostra ||= { andarDe: '1', andarAte: '', finais: '1, 2, 3, 4', plantas: '1', blocos: '', unidades: [], data: '' };
  const contar = id => V.ambientes.filter(a => a.pavId === id).length;
  const lista = () => {
    const de = parseInt(A.andarDe, 10), ate = parseInt(A.andarAte, 10), fins = String(A.finais).split(/[,;\s]+/).filter(Boolean);
    const blocos = String(A.blocos || '').split(/[,;\s]+/).filter(Boolean);
    if (!(de >= 0) || !(ate >= de) || !fins.length) return [];
    const out = [];
    for (const b of blocos.length ? blocos : ['']) for (let k = de; k <= ate; k++) for (const f of fins) out.push(`${b ? `${b}-` : ''}${k}${f}`);
    return out;
  };
  const andar = u => parseInt(String(u).replace(/^.*-/, '').slice(0, -String(A.finais).split(/[,;\s]+/).filter(Boolean)[0]?.length || 0), 10) || 0;
  const tot = lista().length, minimo = tot ? Math.min(tot, Math.max(3, Math.ceil(tot * 0.1), parseInt(A.plantas, 10) || 1)) : 0;
  app.innerHTML = `${topo('Pavimentos e amostragem', `#/v/${V.id}`)}
  <main class="pad form">
    <h2>Pavimentos e blocos ${btnI('pavs')}</h2>
    <div class="lista">${V.pavs.map((p, i) => `<div class="cartao pav">
      <div class="pav-t"><b>${esc(pavNome(p))}</b><span class="mini">${plural(contar(p.id), Tec.ehTec(V) ? 'local' : 'ambiente', Tec.ehTec(V) ? 'locais' : 'ambientes')}${p.planta ? ' · com planta' : ''}${p.tipo === 'unidade' ? ' · unidade da amostra' : ''}</span></div>
      <div class="linha3">${p.tipo === 'faixa' ? `<label class="fld">Do<input data-pv="${i}" data-k="de" value="${p.de}" inputmode="numeric"></label><label class="fld">ao<input data-pv="${i}" data-k="ate" value="${p.ate}" inputmode="numeric"></label><label class="fld">Rótulo<input data-pv="${i}" data-k="rotulo" value="${esc(p.rotulo || '')}" placeholder="tipo A"></label>`
        : `<label class="fld">Nome<input data-pv="${i}" data-k="nome" value="${esc(p.nome)}"></label>`}<label class="fld">Bloco<input data-pv="${i}" data-k="bloco" value="${esc(p.bloco || '')}" placeholder="A"></label></div>
      <div class="pav-b"><a class="btn sec mini-btn" href="#/v/${V.id}/planta/${p.id}">Planta</a><button class="btn sec mini-btn" data-pdup="${i}">Duplicar</button>${p.tipo === 'faixa' && p.ate > p.de ? `<button class="btn sec mini-btn" data-pdiv="${i}">Dividir faixa</button>` : ''}<button class="btn sec mini-btn" data-psobe="${i}">▲</button><button class="btn link" data-prem="${i}">Remover</button></div>
    </div>`).join('') || '<p class="vazio">Nenhum pavimento. Os ambientes ficam numa lista só.</p>'}</div>
    <div class="fld"><span class="rot">Adicionar pavimento único</span><div class="chips">${PAV_UNICOS.map(n => `<button class="chip" data-pun="${esc(n)}">+ ${esc(n)}</button>`).join('')}</div></div>
    <div class="bloco"><span class="rot">Adicionar faixa de pavimentos-tipo</span>
      <div class="linha3"><label class="fld">Do<input id="fde" inputmode="numeric" placeholder="1"></label><label class="fld">ao<input id="fate" inputmode="numeric" placeholder="9"></label><label class="fld">Rótulo<input id="frot" placeholder="tipo A"></label></div>
      <button class="btn sec" id="fadd">+ Adicionar faixa</button></div>
    ${V.tipoLaudo !== 'obra' ? `<h2>Unidades por amostragem ${btnI('amostra')}</h2>
    <div class="linha3"><label class="fld">Do andar<input data-am="andarDe" value="${esc(A.andarDe)}" inputmode="numeric"></label><label class="fld">ao andar<input data-am="andarAte" value="${esc(A.andarAte)}" inputmode="numeric"></label><label class="fld">Finais<input data-am="finais" value="${esc(A.finais)}"></label></div>
    <div class="linha2"><label class="fld">Blocos (ex.: A, B)<input data-am="blocos" value="${esc(A.blocos || '')}"></label><label class="fld">Nº de plantas diferentes<input data-am="plantas" value="${esc(A.plantas)}" inputmode="numeric"></label></div>
    <p class="mini" id="amres">${tot ? `${tot} unidades · amostra mínima: <b>${minimo}</b> (10%, no mínimo 3 e ao menos 1 por planta).` : 'Informe os andares e os finais (ex.: 1, 2, 3, 4) para calcular.'}</p>
    <label class="fld">Tamanho da amostra<input id="amn" value="${A.unidades.length || minimo || ''}" inputmode="numeric"></label>
    <button class="btn sec" id="amsort" ${tot ? '' : 'disabled'}>Sortear as unidades</button>
    ${A.unidades.length ? `<div class="aviso">Sorteio de ${dataBR(A.data)}: <b>${A.unidades.map(esc).join(', ')}</b></div>
      <div class="fld"><span class="rot">Ambientes de cada unidade</span><div class="chips">${ambsUnidade().map(n => `<button class="chip ${(A.ambs || ambsPadrao()).includes(n) ? 'on' : ''}" data-amb="${esc(n)}">${esc(n)}</button>`).join('')}</div></div>
      <button class="btn prim" id="amger">Gerar os ambientes das unidades sorteadas</button>` : ''}` : ''}
    <a class="btn prim grande" href="#/v/${V.id}">Concluir ›</a>
  </main>`;
  const re = () => { const y = scrollY; telaPavs(); scrollTo(0, y); };
  app.querySelectorAll('[data-pv]').forEach(el => el.onchange = () => { const p = V.pavs[el.dataset.pv], k = el.dataset.k; p[k] = ['de', 'ate'].includes(k) ? Math.max(0, parseInt(el.value, 10) || 0) : el.value.trim(); if (p.tipo === 'faixa' && p.ate < p.de) p.ate = p.de; salvar(); re(); });
  app.querySelectorAll('[data-pun]').forEach(b => b.onclick = () => { V.pavs.push({ id: db.uid(), tipo: 'unico', nome: b.dataset.pun }); salvar(); re(); });
  $('#fadd').onclick = () => { const de = parseInt($('#fde').value, 10), ate = parseInt($('#fate').value, 10) || de; if (!(de >= 0)) return toast('Informe o primeiro andar da faixa.'); V.pavs.push({ id: db.uid(), tipo: 'faixa', de, ate: Math.max(de, ate), rotulo: $('#frot').value.trim() }); salvar(); re(); };
  app.querySelectorAll('[data-pdup]').forEach(b => b.onclick = () => {
    const p = V.pavs[+b.dataset.pdup], n = { ...JSON.parse(JSON.stringify(p)), id: db.uid(), planta: null };
    if (n.tipo !== 'faixa') n.nome = `${p.nome} (cópia)`;
    V.pavs.splice(+b.dataset.pdup + 1, 0, n); copiarAmbientes(p.id, n.id); salvar(); toast('Pavimento duplicado com os mesmos ambientes (sem respostas). A planta não é copiada.', 4000); re();
  });
  app.querySelectorAll('[data-pdiv]').forEach(b => b.onclick = () => {
    const i = +b.dataset.pdiv, p = V.pavs[i];
    const d = document.createElement('div'); d.className = 'modal';
    d.innerHTML = `<div class="caixa"><h2>Dividir ${esc(pavNome(p))}</h2><p class="mini">A partir de qual andar começa a nova faixa? Ela nasce como cópia (mesmos ambientes, sem respostas); ajuste o que muda.</p><input class="txt-in" inputmode="numeric" value="${p.de + 1}"><div class="mbot"><button class="btn sec" data-r="0">Cancelar</button><button class="btn prim" data-r="1">Dividir</button></div></div>`;
    document.body.appendChild(d);
    d.querySelector('[data-r="0"]').onclick = () => d.remove();
    d.querySelector('[data-r="1"]').onclick = () => {
      const k = parseInt(d.querySelector('input').value, 10); d.remove();
      if (!(k > p.de && k <= p.ate)) return toast(`Escolha um andar entre ${p.de + 1} e ${p.ate}.`);
      const n = { ...p, id: db.uid(), de: k, rotulo: p.rotulo ? `${p.rotulo} (2)` : '', planta: null }; p.ate = k - 1;
      V.pavs.splice(i + 1, 0, n); copiarAmbientes(p.id, n.id); salvar(); re();
    };
  });
  app.querySelectorAll('[data-psobe]').forEach(b => b.onclick = () => { const i = +b.dataset.psobe; if (i > 0) { [V.pavs[i - 1], V.pavs[i]] = [V.pavs[i], V.pavs[i - 1]]; salvar(); re(); } });
  app.querySelectorAll('[data-prem]').forEach(b => b.onclick = () => {
    const p = V.pavs[+b.dataset.prem], ambs = V.ambientes.filter(a => a.pavId === p.id), ncs = V.ncs.filter(n => ambs.some(a => a.id === n.ambId));
    confirmar(`Remover ${pavNome(p)}?${ambs.length ? ` Também serão excluídos: ${plural(ambs.length, 'ambiente dele', 'ambientes dele')}${ncs.length ? `, ${plural(ncs.length, 'ficha', 'fichas')} e as fotos` : ''}.` : ''}`, 'Remover', () => {
      tirarNCs(ncs); ambs.forEach(a => { if (a.fotoGeral) db.excluirFoto(a.fotoGeral); });
      for (const id of new Set(idsPlanta(p.planta).filter(Boolean))) db.excluirFoto(id);
      V.ambientes = V.ambientes.filter(a => !ambs.includes(a)); V.pavs = V.pavs.filter(x => x !== p);
      if (A.unidades.length) A.gerado = false;
      salvar(); re();
    });
  });
  app.querySelectorAll('[data-am]').forEach(el => el.onchange = () => { A[el.dataset.am] = el.value.trim(); salvar(); re(); });
  const so = $('#amsort');
  if (so) so.onclick = () => {
    const n = Math.max(1, Math.min(tot, parseInt($('#amn').value, 10) || minimo));
    if (n < minimo) toast(`Atenção: abaixo da amostra mínima (${minimo}).`, 4000);
    A.unidades = sortearAmostra(lista(), n, andar); A.data = hojeLocal(); A.total = tot; A.minimo = minimo; salvar(); re();
  };
  app.querySelectorAll('[data-amb]').forEach(b => b.onclick = () => { const s = new Set(A.ambs || ambsPadrao()); s.has(b.dataset.amb) ? s.delete(b.dataset.amb) : s.add(b.dataset.amb); A.ambs = [...s]; salvar(); re(); });
  const ger = $('#amger');
  if (ger) ger.onclick = () => {
    const ja = new Set(V.pavs.filter(p => p.tipo === 'unidade').map(p => p.unidade));
    const novas = A.unidades.filter(u => !ja.has(u));
    if (!novas.length) return toast('As unidades sorteadas já estão na lista.');
    for (const u of novas) { const id = db.uid(); const [b, n] = u.includes('-') ? u.split('-') : ['', u]; V.pavs.push({ id, tipo: 'unidade', nome: `Unidade ${n}`, bloco: b, unidade: u }); gerarAmbientesUnidade(id, A.ambs || ambsPadrao()); }
    if (Tec.ehInv(V)) { V.invest.unTot ||= String(A.total || tot); V.invest.unVis ||= String(A.unidades.length); }
    salvar(); toast(`${plural(novas.length, 'unidade', 'unidades')} com ${plural((A.ambs || ambsPadrao()).length, 'ambiente', 'ambientes')}${novas.length > 1 ? ' cada' : ''}.`); re();
  };
}

// ---------- checklist ----------
const numBR = s => { const x = parseFloat(String(s ?? '').replace(',', '.')); return Number.isFinite(x) && x > 0 ? x : null; };
const f2 = x => x.toFixed(2).replace('.', ',');
const pdMinimo = a => (a.tipo === 'M' || /hall|circula|corredor|vest[ií]bulo|despensa|lavabo|banheiro|\bwc\b/i.test(a.nome) ? 2.3 : 2.5);
// Conferência de dimensões: medido × projeto (tolerância em %) e pé-direito × mínimo da norma
export function conferirDim(a, tolTxt) {
  const m = a.med || {}, tol = numBR(tolTxt) ?? 1;
  const l = numBR(m.l), c = numBR(m.c), lp = numBR(m.lp), cp = numBR(m.cp), pd = numBR(m.pd), min = pdMinimo(a);
  const dif = (x, p) => (x && p ? (x - p) / p * 100 : null);
  const dl = dif(l, lp), dc = dif(c, cp);
  const temDim = dl !== null || dc !== null;
  const foraDim = [dl, dc].some(d => d !== null && Math.abs(d) > tol + 1e-9);
  return { l, c, lp, cp, pd, min, tol, dl, dc, temDim, foraDim, foraPd: pd !== null && pd < min - 1e-9 };
}
function novaNC(a, itemId, extra = {}) {
  const it = acharItem(itemId) || {};
  const n = { id: db.uid(), ambId: a.id, itemId, titulo: it.nc || 'Não conformidade', destaque: it.d || '', descricao: '', descManual: false,
    requisito: it.ref || '', medida: '', medida2: '', unidade: it.medida || '', local: '', fotos: [], croqui: null, criadoEm: new Date().toISOString(), ...extra };
  if (ehCaut()) { n.anom = it.an ?? ''; n.abertura = ''; n.destaque = ''; n.requisito = ''; n.unidade = it.medida || ''; }
  if (Tec.ehTec(V)) { Object.assign(n, { titulo: '', destaque: '', requisito: '', abertura: '', area: '', tec: Tec.tecVazio() }); if (it.mf?.length === 1) Tec.aplicarManif(n, it.mf[0], V); }
  if (V.revisao !== 'R00') { n.novaRev = true; n.rev = { s: '', obs: '', fotos: [] }; }
  V.ncs.push(n);
  return n;
}
function telaAmbiente(ambId) {
  const a = V.ambientes.find(x => x.id === ambId);
  if (!a) { location.hash = `#/v/${V.id}`; return; }
  const caut = ehCaut(), pre = prefixo(V), pac = a.tipo === 'P' ? pacote(a.pac) : null, pf = Tec.perfil(V);
  const grupos = gruposDoAmbiente(a, V);
  const semCond = g => caut || pf ? null : (g.id === 'eletrica' && !V.vistoria.energia) ? 'Sem energia'
    : (g.id === 'hidro' && !V.vistoria.agua) ? 'Sem água' : (g.id === 'gas' && !V.vistoria.gas) ? 'Sem gás' : null;
  const ROT = pf ? pf.rot : caut ? ROTULOS_CAUTELAR : { C: 'Conforme', NC: 'Não conforme', IN: 'Inexistente', NA: 'Não avaliado' };
  const nums = numerarNCs(V);

  const linha = item => {
    const r = a.itens[item.id] || {};
    const ncs = V.ncs.filter(n => n.ambId === a.id && n.itemId === item.id);
    return `<div class="item ${r.s ? 'feito' : ''}" data-item="${item.id}">
      <div class="it-t"><span>${esc(item.o)}${item.d === 'seg' ? ' <b class="t mini">segurança</b>' : ''}</span>
        <button class="i" data-info="${item.id}" aria-label="Como testar">i</button></div>
      <div class="sts${pf ? ' peq' : ''}">
        ${['C', 'NC', 'IN', 'NA'].map(k => `<button class="st st-${k} ${r.s === k ? 'on' : ''}" data-s="${k}">${ROT[k]}</button>`).join('')}
      </div>
      ${r.s === 'NA' ? `<select class="mot" data-mot>${(pf ? pf.motivos : caut ? ['Sem acesso', 'Mobiliário ou objetos impedem', 'Não autorizado pelo ocupante', 'Exige ensaio específico', 'Outro'] : MOTIVOS_NA).map(m => `<option ${r.motivo === m ? 'selected' : ''}>${m}</option>`).join('')}</select>` : ''}
      ${item.qtd && r.s && r.s !== 'IN' ? `<div class="qtd">Testadas: <input type="number" min="0" data-qn value="${r.qn ?? ''}"> de <input type="number" min="0" data-qt value="${r.qt ?? ''}"></div>` : ''}
      ${ncs.length ? `<div class="nc-links">${ncs.map(n => `<a class="btn mini-btn" href="#/v/${V.id}/nc/${n.id}">Abrir ${nums[n.id]} ›</a>`).join('')}<button class="btn link" data-outra="${item.id}">+ outra ${pf ? pf.outra : caut ? 'anomalia' : 'NC'} neste item</button></div>` : ''}
    </div>`;
  };
  const conf = V.opcionais.areas && 'SMCV'.includes(a.tipo) && !caut;
  app.innerHTML = `${topo(`${a.sigla} · ${a.nome}`, `#/v/${V.id}`)}
  <main class="pad">
    ${pavDe(V, a) ? `<p class="mini t">${esc(pavNome(pavDe(V, a)))}</p>` : ''}
    ${pac ? `<div class="aviso">${esc(pac.info)}</div>` : ''}
    ${a.tipo !== 'G' && !pac ? `<div class="fotogeral">${a.fotoGeral ? `<img id="fg" alt="Foto geral">` : '<div class="semfoto">Sem foto geral</div>'}
      <label class="btn sec">${a.fotoGeral ? 'Trocar foto geral' : (ehVia() ? 'Foto geral do trecho' : pf ? 'Foto geral do local' : 'Foto geral do ambiente')}<input type="file" accept="image/*" capture="environment" id="fgin" hidden></label></div>` : ''}
    ${pac ? '' : `<div class="linha2 nome-amb"><label class="fld">Nome do ${pf ? 'local' : 'ambiente'}<input id="enome" value="${esc(a.nome)}"></label><label class="fld">Sigla (croqui)<input id="esigla" value="${esc(a.sigla)}" maxlength="10"></label></div>
    ${(V.pavs.length && a.tipo !== 'G') || a.tipo !== 'G' ? `<details class="cfg"><summary>${V.pavs.length && a.tipo !== 'G' ? `Pavimento e remover ${pf ? 'local' : 'ambiente'}` : `Remover ${pf ? 'local' : 'ambiente'}`}</summary><div class="form">
      ${V.pavs.length && a.tipo !== 'G' ? `<label class="fld">Pavimento<select id="epav"><option value="">Sem pavimento</option>${V.pavs.map(p => `<option value="${p.id}" ${a.pavId === p.id ? 'selected' : ''}>${esc(pavNome(p))}</option>`).join('')}</select></label>` : ''}
      ${a.tipo !== 'G' ? `<button class="btn perigo" id="delamb">Remover do laudo</button>` : ''}
    </div></details>` : ''}`}
    ${conf ? `<div class="bloco med-amb"><span class="rot">Medidas do ambiente (m) ${btnI('medAmb')}</span>
      ${trena.barra()}
      <div class="linha3"><label class="fld">Largura<input data-med="l" value="${esc(a.med?.l || '')}" inputmode="decimal"></label><label class="fld">Comprimento<input data-med="c" value="${esc(a.med?.c || '')}" inputmode="decimal"></label><label class="fld">Pé-direito<input data-med="pd" value="${esc(a.med?.pd || '')}" inputmode="decimal"></label></div>
      <div class="linha3"><label class="fld">Largura no projeto<input data-med="lp" value="${esc(a.med?.lp || '')}" inputmode="decimal"></label><label class="fld">Comprimento no projeto<input data-med="cp" value="${esc(a.med?.cp || '')}" inputmode="decimal"></label><span></span></div>
      <div id="medex"></div><p class="mini" id="medar"></p><div id="medconf"></div></div>` : ''}
    <p class="mini como-marcar">Como marcar cada item ${btnI(pf ? pf.status : caut ? 'statusCaut' : 'status')}</p>
    ${grupos.map(g => {
      const cond = semCond(g);
      return `<section class="grupo" data-g="${g.id}"><h2>${esc(g.nome)}</h2>
        ${cond ? `<div class="aviso">${cond} na vistoria. <button class="btn mini-btn" data-gna="${g.id}" data-motivo="${cond}">Marcar grupo como não avaliado</button></div>` : ''}
        ${g.id === 'dim' ? '<p class="mini">Preenchidos pela conferência das medidas acima; ajuste se precisar.</p>' : ''}
        ${g.itens.map(linha).join('')}
        <div class="g-bts"><button class="btn link" data-gc="${g.id}">Marcar restantes deste grupo como ${pf ? pf.restantes : caut ? 'sem anomalia' : 'conforme'}</button>${pf && g.itens.some(i => !a.itens[i.id]?.s) ? `<button class="btn link" data-gin="${g.id}">${pf === Tec.PERFIL.inspecao ? 'Não existe neste local' : 'Não se aplica aqui'}</button>` : ''}</div></section>`;
    }).join('')}
  </main>`;

  // a medida da trena vai para o campo tocado; sem campo tocado, para o primeiro vazio (largura, comprimento, pé-direito)
  const alvoTrena = inp => trena.receberEm(v => {
    const cs = [...app.querySelectorAll('[data-med="l"],[data-med="c"],[data-med="pd"]')], c = inp && document.body.contains(inp) ? inp : cs.find(x => !x.value); if (!c) return;
    c.value = f2(v); c.oninput(); if (navigator.vibrate) navigator.vibrate(60); toast(`Medida recebida: ${c.value} m`);
    const nx = cs[cs.indexOf(c) + 1]; if (cs.includes(c) && nx && !nx.value) { inp = nx; if (document.activeElement === c) nx.focus(); }
  });
  if (conf) alvoTrena(null);
  // Partes extras (ambiente em L ou irregular): cada parte é um retângulo somado à área
  const extrasArea = () => (a.med?.extra || []).reduce((s, p) => { const l = numBR(p.l), c = numBR(p.c); return s + (l && c ? l * c : 0); }, 0);
  const desenhaExtras = () => {
    const box = $('#medex'); if (!box) return;
    box.innerHTML = `${(a.med?.extra || []).map((p, j) => `<div class="linha3 ex-linha"><label class="fld">Parte ${j + 2}: largura<input data-ex="${j}" data-k="l" value="${esc(p.l || '')}" inputmode="decimal"></label><label class="fld">Comprimento<input data-ex="${j}" data-k="c" value="${esc(p.c || '')}" inputmode="decimal"></label><button class="btn link" data-rex="${j}">Remover</button></div>`).join('')}
      <button class="btn link" id="aex">+ parte (ambiente em L ou irregular)</button>`;
    box.querySelectorAll('[data-ex]').forEach(inp => {
      inp.oninput = () => { a.med.extra[inp.dataset.ex][inp.dataset.k] = inp.value.trim(); salvar(); medAr(); };
      inp.onfocus = () => alvoTrena(inp);
    });
    box.querySelectorAll('[data-rex]').forEach(b => b.onclick = () => { a.med.extra.splice(+b.dataset.rex, 1); salvar(); desenhaExtras(); medAr(); });
    $('#aex').onclick = () => { a.med = { ...a.med, extra: [...(a.med?.extra || []), { l: '', c: '' }] }; salvar(); desenhaExtras(); };
  };
  const medAr = () => {
    const p = $('#medar'); if (!p) return;
    const k = conferirDim(a, V.opcionais.tolDim);
    p.textContent = a.med?.ar ? `Área pelo croqui: ${a.med.ar} m²${k.l && k.c ? ` (largura × comprimento: ${f2(k.l * k.c + extrasArea())} m²)` : ""}` : k.l && k.c ? `Área: ${f2(k.l * k.c + extrasArea())} m²` : (trena.conectada() ? 'Trena conectada: toque num campo e meça.' : 'Toque num campo e meça com a trena, ou digite.');
    const box = $('#medconf'), msgs = [];
    const pct = d => `${d > 0 ? '+' : ''}${d.toFixed(1).replace('.', ',')}%`;
    if (k.dl !== null) msgs.push(`Largura ${f2(k.l)} × projeto ${f2(k.lp)}: ${pct(k.dl)}`);
    if (k.dc !== null) msgs.push(`Comprimento ${f2(k.c)} × projeto ${f2(k.cp)}: ${pct(k.dc)}`);
    if (k.pd) msgs.push(`Pé-direito ${f2(k.pd)} × mínimo ${f2(k.min)} m`);
    const temNC = id => V.ncs.some(n => n.ambId === a.id && n.itemId === id);
    // status automático quando está dentro do critério e ainda não foi respondido
    let mudou = false;
    if (k.temDim && !k.foraDim && !a.itens['dim-medidas']?.s) { a.itens['dim-medidas'] = { s: 'C' }; mudou = true; }
    if (k.pd && !k.foraPd && !a.itens['dim-pd']?.s) { a.itens['dim-pd'] = { s: 'C' }; mudou = true; }
    if (mudou) { salvar(); document.querySelectorAll('[data-item="dim-medidas"] .st-C, [data-item="dim-pd"] .st-C').forEach(b => { const it = b.closest('.item').dataset.item; b.classList.toggle('on', a.itens[it]?.s === 'C'); }); }
    box.innerHTML = msgs.length ? `<p class="mini">${msgs.map(esc).join(' · ')} (tolerância ±${String(k.tol).replace('.', ',')}%)</p>
      ${k.foraDim && !temNC('dim-medidas') ? '<div class="aviso">Dimensão fora da tolerância do projeto. <button class="btn mini-btn" id="ncdim">Registrar NC de dimensão</button></div>' : ''}
      ${k.foraPd && !temNC('dim-pd') ? '<div class="aviso">Pé-direito abaixo do mínimo da norma. <button class="btn mini-btn" id="ncpd">Registrar NC de pé-direito</button></div>' : ''}` : '';
    const cria = (itemId, extra) => { a.itens[itemId] = { s: 'NC' }; const n = novaNC(a, itemId, extra); salvar(); location.hash = `#/v/${V.id}/nc/${n.id}`; };
    const bd = $('#ncdim'); if (bd) bd.onclick = () => cria('dim-medidas', { medida: [k.l && f2(k.l), k.c && f2(k.c)].filter(Boolean).join(' × '), unidade: 'm', requisito: `Projeto arquitetônico: ${[k.lp && f2(k.lp), k.cp && f2(k.cp)].filter(Boolean).join(' × ')} m; tolerância adotada de ±${String(k.tol).replace('.', ',')}%` });
    const bp = $('#ncpd'); if (bp) bp.onclick = () => cria('dim-pd', { medida: f2(k.pd), unidade: 'm' });
  };
  app.querySelectorAll('[data-med]').forEach(inp => {
    inp.onchange = inp.oninput = () => { a.med = { ...a.med, [inp.dataset.med]: inp.value.trim() }; salvar(); medAr(); };
    inp.onfocus = () => alvoTrena(inp);
  });
  desenhaExtras(); medAr();
  if (a.fotoGeral) urlFoto(a.fotoGeral).then(u => { const i = $('#fg'); if (i) i.src = u; });
  const fgin = $('#fgin');
  if (fgin) fgin.onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    if (a.fotoGeral) await db.excluirFoto(a.fotoGeral);
    a.fotoGeral = db.uid(); await db.salvarFoto(a.fotoGeral, await db.prepararFoto(f));
    salvar(); telaAmbiente(ambId);
  };
  const en = $('#enome'); if (en) en.oninput = e => { a.nome = e.target.value; salvar(); };
  const es = $('#esigla'); if (es) es.oninput = e => { a.sigla = e.target.value; salvar(); };
  const ep = $('#epav'); if (ep) ep.onchange = () => { a.pavId = ep.value || undefined; salvar(); telaAmbiente(ambId); };
  const del = $('#delamb');
  if (del) del.onclick = () => removerAmbiente(a, () => { location.hash = `#/v/${V.id}`; });

  app.querySelectorAll('[data-info]').forEach(b => b.onclick = () => {
    if (pf) return modal(Tec.ajudaItem(acharItem(b.dataset.info)), [{ t: 'Fechar', prim: true, f: () => {} }]);
    const it = acharItem(b.dataset.info), como = V.lista === 2 || caut ? { ...COMO_TESTAR, ...COMO_MAIS } : { ...COMO_MAIS, ...COMO_TESTAR }, ct = como[it.id] || como[it.como];   // na lista antiga, os itens juntos mantêm o texto antigo
    modal(`<h2>${esc(it.o)}</h2>
      ${OQUE[it.id] ? `<p><b>O que é:</b> ${esc(OQUE[it.id])}</p>` : ''}
      <p class="mini"><b>${caut ? 'Como verificar' : 'O que usar'}:</b> ${esc(it.c)}</p>
      ${ct ? `<p><b>Passo a passo</b></p><ol class="passos">${ct.p.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
        <p><b>${caut ? 'Quando marcar "Com anomalia"' : 'Quando é não conforme'}:</b> ${esc(ct.nc)}</p>${ct.obs ? `<p class="aviso">${esc(ct.obs)}</p>` : ''}` : ''}
      ${it.ref ? `<p><b>Critério de referência:</b> ${esc(it.ref)}</p>` : ''}
      ${caut ? `<p class="mini">Na cautelar não se julga conformidade: registra-se o estado encontrado. Marque <b>Com anomalia</b> para abrir a ficha com foto, abertura e extensão.</p>` : `<p class="mini"><b>Título sugerido da NC:</b> ${esc(it.nc)}</p>`}`, [{ t: 'Fechar', prim: true, f: () => {} }]);
  });
  app.querySelectorAll('.item').forEach(div => {
    const id = div.dataset.item;
    div.querySelectorAll('[data-s]').forEach(b => b.onclick = () => marcar(a, id, b.dataset.s));
    const mot = div.querySelector('[data-mot]');
    if (mot) mot.onchange = () => { a.itens[id].motivo = mot.value; salvar(); };
    const qn = div.querySelector('[data-qn]'), qt = div.querySelector('[data-qt]');
    if (qn) qn.oninput = () => { a.itens[id].qn = qn.value; salvar(); };
    if (qt) qt.oninput = () => { a.itens[id].qt = qt.value; salvar(); };
    const ou = div.querySelector('[data-outra]');
    if (ou) ou.onclick = () => { const n = novaNC(a, id); salvar(); location.hash = `#/v/${V.id}/nc/${n.id}`; };
  });
  app.querySelectorAll('[data-gc]').forEach(b => b.onclick = () => {
    const g = grupos.find(x => x.id === b.dataset.gc);
    const rest = g.itens.filter(i => !a.itens[i.id]?.s);
    if (!rest.length) return toast('Nenhum item restante.');
    confirmar(`Marcar ${plural(rest.length, 'item restante', 'itens restantes')} de "${g.nome}" como ${pf ? pf.restantes : caut ? 'sem anomalia' : 'conforme'}?`, 'Marcar', () => { rest.forEach(i => a.itens[i.id] = { s: 'C' }); salvar(); telaAmbiente(ambId); });
  });
  app.querySelectorAll('[data-gin]').forEach(b => b.onclick = () => {
    const g = grupos.find(x => x.id === b.dataset.gin), y = scrollY; g.itens.filter(i => !a.itens[i.id]?.s).forEach(i => { a.itens[i.id] = { s: 'IN' }; });
    salvar(); telaAmbiente(ambId); scrollTo(0, y); toast(`${g.nome}: marcado como ${ROT.IN.toLowerCase()}.`);
  });
  app.querySelectorAll('[data-gna]').forEach(b => b.onclick = () => {
    const g = grupos.find(x => x.id === b.dataset.gna);
    g.itens.filter(i => !a.itens[i.id]?.s).forEach(i => a.itens[i.id] = { s: 'NA', motivo: b.dataset.motivo });
    salvar(); telaAmbiente(ambId);
  });
}

function marcar(a, itemId, s) {
  const atual = a.itens[itemId]?.s;
  const ncs = V.ncs.filter(n => n.ambId === a.id && n.itemId === itemId);
  const aplicar = () => {
    a.itens[itemId] = { ...(a.itens[itemId] || {}), s };
    if (s === 'NA' && !a.itens[itemId].motivo) a.itens[itemId].motivo = Tec.perfil(V)?.motivos[0] || (ehCaut() ? 'Sem acesso' : MOTIVOS_NA[0]);
    if (s === 'NC' && !V.ncs.some(n => n.ambId === a.id && n.itemId === itemId)) {
      const novo = novaNC(a, itemId); salvar();
      location.hash = `#/v/${V.id}/nc/${novo.id}`;
      return;
    }
    salvar(); telaAmbiente(a.id);
  };
  if (atual === 'NC' && s !== 'NC' && ncs.length) {
    return confirmar(`Este item tem ${ncs.length > 1 ? `${ncs.length} fichas` : 'uma ficha'}. Trocar o status exclui ${ncs.length > 1 ? 'as fichas' : 'a ficha'} e as fotos. Continuar?`, 'Trocar', () => {
      tirarNCs(ncs); aplicar();
    });
  }
  aplicar();
}

// Descrição automática: título + ambiente + local (até a pessoa editar à mão). Na cautelar: tipo, abertura e extensão.
export function descricaoAuto(n, a) {
  if (Tec.ehTec(V)) return Tec.descricaoTec(n, a);
  const onde = a.tipo === 'G' || a.tipo === 'P' ? '' : ` ${ehVia() ? 'no' : 'no ambiente'} ${a.nome}`;
  if (ehCaut()) {
    const an = acharAnom(V.cautelar.objeto, n.anom);
    const t = (an ? an.t : n.titulo || 'anomalia').toLowerCase();
    const ab = numBR(n.abertura), ex = n.medida2;
    return `Constatou-se ${t}${onde}${n.local ? `, ${n.local}` : ''}${ab ? `, com abertura de ${String(n.abertura).replace('.', ',')} mm` : ''}${ex ? `${ab ? ' e' : ', com'} extensão aproximada de ${String(ex).replace('.', ',')} m` : ''}.`;
  }
  const t = n.titulo ? n.titulo.charAt(0).toLowerCase() + n.titulo.slice(1) : '…';
  return `Constatou-se ${t}${onde}${n.local ? `, ${n.local}` : ''}.`;
}
// ---------- ficha da NC (na cautelar, ficha da anomalia) ----------
function telaNC(ncId) {
  const n = V.ncs.find(x => x.id === ncId);
  if (!n) { location.hash = `#/v/${V.id}`; return; }
  const a = V.ambientes.find(x => x.id === n.ambId);
  const it = acharItem(n.itemId) || {};
  const num = numerarNCs(V)[n.id];
  const caut = ehCaut(), tecn = Tec.ehTec(V);
  const un = n.unidade || it.medida || '';
  const temMedida = !!(it.medida || n.medida || n.mostrarMedida);
  const pl = plantaDoAmb(V, a);
  const rev = V.revisao !== 'R00' && !n.novaRev;
  if (!n.descManual) n.descricao = descricaoAuto(n, a);
  const ANS = caut ? anomalias(V.cautelar.objeto) : [];
  const an = caut ? acharAnom(V.cautelar.objeto, n.anom) : null;
  const cls = caut && an && an.fis ? classeFissura(n.abertura) : null;
  const botTrena = () => trena.barra(), nMod = (cfg.ler().modelos || []).filter(x => x.itemId === n.itemId).length;

  app.innerHTML = `${topo(`${num} · ${a.sigla}`, `#/v/${V.id}/a/${a.id}`)}
  <main class="pad form">
    <p class="mini">${esc(nomeAmb(V, a))} · ${esc(it.grupo || '')}${n.novaRev ? ` · <b class="t">constatada na revistoria ${esc(V.revisao)}</b>` : ''}</p>
    ${caut ? `<label class="fld"><span class="rot">Tipo de anomalia ${btnI('anom')}</span><select id="anom">${ANS.map(x => `<option value="${x.k}" ${String(x.k) === String(n.anom) ? 'selected' : ''}>${esc(String(x.k))} · ${esc(x.t)}${x.d ? ` (${esc(x.d)})` : ''}</option>`).join('')}</select></label>` : ''}
    ${nMod ? `<button class="btn sec" id="usamod">★ Usar um dos meus modelos <small>(${nMod})</small></button>` : ''}
    ${tecn ? Tec.fichaAntes(n, it) : ''}
    <label class="fld"><span class="rot">Título ${btnI(tecn ? 'tituloTec' : 'titulo')}</span><input data-n="titulo" value="${esc(n.titulo)}"></label>
    <label class="fld"><span class="rot">Local exato ${btnI('local')}</span><input data-n="local" value="${esc(n.local)}" placeholder="${caut ? 'ex.: parede da janela, canto superior esquerdo' : Tec.ehInsp(V) ? 'ex.: pilar da vaga 12, a 0,40 m do piso' : tecn ? 'ex.: teto, junto à parede do banheiro' : 'ex.: junto ao ralo do box'}"></label>
    ${tecn ? Tec.fichaMedidas(n, it) : ''}
    ${caut ? `<div class="bloco"><span class="rot"><span>Abertura e extensão<br><small>abertura com o fissurômetro; extensão com a trena</small></span></span>
      <div class="linha2"><label class="fld">Abertura (mm)<input data-n="abertura" id="abert" value="${esc(n.abertura || '')}" inputmode="decimal"></label><label class="fld">Extensão (m)<input data-n="medida2" data-trena id="ext" value="${esc(n.medida2 || '')}" inputmode="decimal"></label></div>
      <p class="mini" id="clsmsg">${cls ? `Classe pela abertura: <b>${esc(cls.t)}</b> (${esc(cls.d)})` : an?.fis ? 'Informe a abertura para classificar (fissura, trinca, rachadura, fenda ou brecha).' : ''}</p>
      ${it.medida ? `<label class="fld">${esc(it.mlabel || 'Valor medido')} (${esc(un)})<input data-n="medida" id="medida" ${un === 'mm' || un === '%' ? '' : 'data-trena'} value="${esc(n.medida)}" inputmode="decimal"></label>` : ''}
      ${botTrena('Medir a extensão com a trena')}</div>` : ''}
    <label class="fld"><span class="rot">Descrição no laudo ${btnI('descricao')}</span><textarea data-n="descricao" rows="3">${esc(n.descricao)}</textarea></label>
    ${n.descManual ? '<button class="btn link" id="refaz">Refazer a descrição automática</button>' : ''}
    ${caut || tecn ? '' : `<label class="fld"><span class="rot">Requisito de referência (norma ou memorial) ${btnI('requisito')}</span><textarea data-n="requisito" rows="2" placeholder="ex.: ABNT NBR 13753, item 4.4.3; memorial descritivo, item 5.2">${esc(n.requisito)}</textarea></label>
    ${temMedida ? `<div class="bloco"><span class="rot"><span>${esc(it.mlabel || 'Valor medido')}${it.instr ? `<br><small>com ${esc(it.instr)}</small>` : ''}</span> ${btnI('medida')}</span>
      <div class="linha2"><input data-n="medida" id="medida" ${un === 'mm' || un === '%' ? '' : 'data-trena'} value="${esc(n.medida)}" inputmode="decimal" placeholder="valor"><input data-n="unidade" value="${esc(un)}" placeholder="unidade (m, mm, %)"></div>
      ${it.extra ? `<label class="fld">${esc(it.extra)}<input data-n="medida2" data-trena value="${esc(n.medida2)}" inputmode="decimal"></label>` : ''}
      ${(un !== 'mm' && un !== '%') || it.extra ? botTrena('Medir com a trena') : ''}
    </div>` : '<button class="btn link" id="addmed">+ Registrar uma medida</button>'}
    <div class="fld"><span class="rot">Destaque ${btnI('destaque')}</span>
      <div class="sts tres">${[['', 'Nenhum'], ['uso', 'USO'], ['seg', 'SEGURANÇA']].map(([k, t]) => `<button class="st ${n.destaque === k ? 'on' : ''}" data-d="${k}">${t}</button>`).join('')}</div>
    </div>`}
    ${V.opcionais.croqui ? `<div class="bloco"><span class="rot">Local no croqui ${btnI('croqui')}</span>
      ${pl ? `<button class="btn sec" id="marcar">${n.croqui ? 'Mudar o local na planta' : 'Marcar na planta'}</button>${n.croqui ? '<p class="mini">Local marcado ✓</p>' : ''}`
        : `<a class="btn sec" href="#/v/${V.id}/planta${pavDe(V, a) ? `/${pavDe(V, a).id}` : ''}">Enviar a planta primeiro</a>`}</div>` : ''}
    <h2>Fotos <small>${n.fotos.length}</small> ${btnI('fotos')}</h2>
    <div class="fotos">${n.fotos.map((f, i) => figFoto(f, i, 'Legenda (opcional)', `Foto ${i + 1}`)).join('')}</div>
    <div class="linha2">
      <label class="btn prim">Tirar foto<input type="file" accept="image/*" capture="environment" id="cam" hidden></label>
      <label class="btn sec">Da galeria<input type="file" accept="image/*" multiple id="gal" hidden></label>
    </div>
    <p class="mini">Toque em <b>✎ Anotar</b> para marcar a foto com seta, círculo, retângulo, texto ou caneta e em <b>⛶ Enquadrar</b> para recortar, endireitar ou clarear. A foto original é guardada sem alteração.</p>
    ${n.fotos.length > 1 ? chipsLay(n.lay) : ''}
    ${tecn ? Tec.fichaDepois(n) : ''}
    ${rev ? `<div class="bloco rev-bloco"><span class="rot">Revistoria ${esc(V.revisao)} ${btnI('revisao')}</span>
      <div class="sts tres">${REV.map(([k, t]) => `<button class="st st-${k === 'c' ? 'C' : k === 'n' ? 'NC' : 'NA'} ${n.rev?.s === k ? 'on' : ''}" data-rvs="${k}">${t}</button>`).join('')}</div>
      <label class="fld">Observação da revistoria<textarea id="rvobs" rows="2" placeholder="ex.: piso refeito; caimento conferido com lâmina d'água">${esc(n.rev?.obs || '')}</textarea></label>
      <div class="fotos">${(n.rev?.fotos || []).map((f, i) => figFoto(f, i, 'Legenda (opcional)', `Revistoria ${i + 1}`, 'r')).join('')}</div>
      <div class="linha2"><label class="btn sec">Foto da revistoria<input type="file" accept="image/*" capture="environment" id="rcam" hidden></label><label class="btn sec">Da galeria<input type="file" accept="image/*" multiple id="rgal" hidden></label></div>
    </div>` : ''}
    <div class="linha2 rep-mod"><span class="com-i"><button class="btn sec" id="repete">Repetir em outro lugar</button>${btnI('repetir')}</span><span class="com-i"><button class="btn sec" id="guardam">★ Guardar como modelo</button>${btnI('modelos')}</span></div>
    <button class="btn sec" id="previa">Ver a prévia desta ficha no laudo</button>
    <a class="btn prim grande" href="#/v/${V.id}/a/${a.id}">Concluir ficha ›</a>
    ${rev ? '' : '<button class="btn link" id="xnc">Excluir esta ficha</button>'}
  </main>`;

  const desc = app.querySelector('[data-n="descricao"]');
  const refazDesc = () => { if (!n.descManual) { n.descricao = descricaoAuto(n, a); desc.value = n.descricao; } };
  app.querySelectorAll('[data-n]').forEach(el => el.oninput = () => {
    n[el.dataset.n] = el.value;
    if (el === desc) n.descManual = true;
    else if (el.dataset.n === 'titulo') n.titManual = true;
    if (['titulo', 'local', 'abertura', 'medida2'].includes(el.dataset.n)) refazDesc();
    if (el.dataset.n === 'abertura' && an?.fis) {
      const c = classeFissura(n.abertura), msg = $('#clsmsg');
      if (c && String(c.k) !== String(n.anom)) { n.anom = c.k; $('#anom').value = c.k; if (!n.titManual) { n.titulo = tituloAnom(c, it); app.querySelector('[data-n="titulo"]').value = n.titulo; } refazDesc(); }
      msg.innerHTML = c ? `Classe pela abertura: <b>${esc(c.t)}</b> (${esc(c.d)})` : '';
    }
    salvar();
  });
  if (tecn) Tec.ligarFicha(n, it, () => telaNC(ncId), refazDesc);
  const sa = $('#anom');
  if (sa) sa.onchange = () => { n.anom = sa.value; const x = acharAnom(V.cautelar.objeto, n.anom); if (!n.titManual && x) n.titulo = tituloAnom(x, it); salvar(); telaNC(ncId); };
  const refaz = $('#refaz'); if (refaz) refaz.onclick = () => { n.descManual = false; salvar(); telaNC(ncId); };
  const addmed = $('#addmed'); if (addmed) addmed.onclick = () => { n.mostrarMedida = true; telaNC(ncId); };
  app.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { n.destaque = b.dataset.d; salvar(); app.querySelectorAll('[data-d]').forEach(x => x.classList.toggle('on', x === b)); });
  app.querySelectorAll('[data-lay]').forEach(b => b.onclick = () => { n.lay = b.dataset.lay; salvar(); app.querySelectorAll('[data-lay]').forEach(x => x.classList.toggle('on', x === b)); });
  app.querySelectorAll('[data-foto]').forEach(img => urlFoto(img.dataset.foto).then(u => img.src = u));
  app.querySelectorAll('[data-leg]').forEach(el => el.oninput = () => { n.fotos[el.dataset.leg].leg = el.value; salvar(); });
  app.querySelectorAll('[data-xf]').forEach(b => b.onclick = () => confirmar('Excluir esta foto?', 'Excluir', () => {
    const [f] = n.fotos.splice(+b.dataset.xf, 1); excluirFotoAnot(f); salvar(); telaNC(ncId);
  }));
  ligarFotos(n.fotos, () => telaNC(ncId));
  const addFotos = async (files, lista) => {
    for (const f of files) { const id = db.uid(); await db.salvarFoto(id, await db.prepararFoto(f)); lista.push({ id, leg: '' }); }
    salvar(); telaNC(ncId);
  };
  $('#cam').onchange = e => addFotos(e.target.files, n.fotos);
  $('#gal').onchange = e => addFotos(e.target.files, n.fotos);
  if (rev) {
    n.rev ??= { s: '', obs: '', fotos: [] }; n.rev.fotos ??= [];
    app.querySelectorAll('[data-rvs]').forEach(b => b.onclick = () => { n.rev.s = b.dataset.rvs; salvar(); app.querySelectorAll('[data-rvs]').forEach(x => x.classList.toggle('on', x === b)); });
    $('#rvobs').oninput = e => { n.rev.obs = e.target.value; salvar(); };
    app.querySelectorAll('[data-rleg]').forEach(el => el.oninput = () => { n.rev.fotos[el.dataset.rleg].leg = el.value; salvar(); });
    app.querySelectorAll('[data-rxf]').forEach(b => b.onclick = () => confirmar('Excluir esta foto da revistoria?', 'Excluir', () => {
      const [f] = n.rev.fotos.splice(+b.dataset.rxf, 1); excluirFotoAnot(f); salvar(); telaNC(ncId);
    }));
    ligarFotos(n.rev.fotos, () => telaNC(ncId), 'r');
    $('#rcam').onchange = e => addFotos(e.target.files, n.rev.fotos);
    $('#rgal').onchange = e => addFotos(e.target.files, n.rev.fotos);
  }
  const mk = $('#marcar'); if (mk) mk.onclick = () => marcarNaPlanta(n, num, () => telaNC(ncId));
  $('#previa').onclick = () => previaFicha(n, num);
  // a última ficha do item leva a resposta junto: o item volta a ficar sem resposta
  if ($('#xnc')) $('#xnc').onclick = () => confirmar(`Excluir a ficha ${num}, com as fotos? Não dá para desfazer.`, 'Excluir', () => {
    tirarNCs([n]); if (!V.ncs.some(x => x.ambId === a.id && x.itemId === n.itemId)) delete a.itens[n.itemId];
    salvar(); location.hash = `#/v/${V.id}/a/${a.id}`; toast('Ficha excluída.');
  });
  $('#repete').onclick = () => repetirNC(n, a);
  $('#guardam').onclick = () => guardarModelo(n, a, () => telaNC(ncId));
  if ($('#usamod')) $('#usamod').onclick = () => escolherModelo(n, a, () => telaNC(ncId));

  if (app.querySelector('[data-trena]')) {
    // A medida vai para o campo tocado por último (ou o primeiro campo de medida): nada de redesenhar a tela
    let alvo = app.querySelector('[data-trena]');
    app.querySelectorAll('[data-trena]').forEach(i => i.addEventListener('focus', () => { alvo = i; }));
    trena.receberEm(m => {
      if (!alvo || !document.body.contains(alvo)) return;
      const princ = alvo.dataset.n === 'medida', uAt = princ ? String(n.unidade || it.medida || 'm').trim().toLowerCase() : 'm', cm = uAt === 'cm', casas = princ ? 3 : 2;
      if (princ && uAt !== 'm' && !cm) return toast(`Este campo está em ${uAt}. A trena mede em m ou cm: troque a unidade ou digite o valor.`, 5000);
      alvo.value = (cm ? m * 100 : m).toFixed(cm ? 1 : casas).replace('.', ','); n[alvo.dataset.n] = alvo.value;
      if (princ) { n.unidade = cm ? 'cm' : 'm'; const u = app.querySelector('[data-n="unidade"]'); if (u) u.value = n.unidade; }
      refazDesc(); salvar(); if (tecn) alvo.dispatchEvent(new Event('input'));   // a área é calculada quando os dois lados chegam
      if (navigator.vibrate) navigator.vibrate(60);
      toast(`Medida recebida: ${alvo.value} ${cm ? 'cm' : 'm'}`);
    });
  }
}
// Título padrão da anomalia: o tipo + o elemento do item (ex.: "Trinca em parede")
function tituloAnom(x, it) {
  const el = (it.nc || '').replace(/^\S+(\s+\S+)?\s+(em|no|na|nos|nas|de|do|da)\s+/i, '$2 ');
  const base = x.t.replace(/\s*\(.*\)$/, '');
  return /^(em|no|na|nos|nas|de|do|da) /.test(el) && x.fis ? `${base} ${el}` : base;
}

// Prévia: gera só a ficha num PDF de uma página e mostra como imagem
async function previaFicha(n, num) {
  const m = modal(`<div class="previa-topo"><button class="btn sec" id="prvolta">‹ Voltar</button><h2>Prévia da ${esc(num)}</h2></div><div class="previa" id="prv"><div class="spin"></div><p class="mini">Montando a página…</p></div>`, [{ t: '‹ Voltar para a ficha', prim: true, f: () => {} }]);
  m.querySelector('.caixa').classList.add('larga');
  m.querySelector('#prvolta').onclick = () => m.remove();
  try {
    const [{ gerarPDF }, { paginasDoPdf }] = await Promise.all([import('./pdf.js'), import('./artpdf.js')]);
    const blob = await gerarPDF(V, { lerFoto: id => db.lerFoto(id), so: n.id });
    const pags = await paginasDoPdf(blob);
    const box = m.querySelector('#prv'); if (!box) return;
    box.innerHTML = '';
    for (const p of pags) { const i = document.createElement('img'); i.src = URL.createObjectURL(p); i.alt = 'Prévia da página'; box.appendChild(i); }
  } catch (e) { const box = m.querySelector('#prv'); if (box) box.innerHTML = `<p>Não foi possível montar a prévia: ${esc(e.message)}</p>`; }
}

// ---------- laudo em PDF ----------
async function telaLaudo(previa = false) {
  if (previa) return telaPrevia();
  const nome = `${nomeBase()}.pdf`;
  const E0 = cfg.ler(), rt0 = rtDaEmpresa(E0), engA = E0.engenheiros.find(e => e.id === V.responsavel.engId) || E0.engenheiros.find(e => e.nome === V.responsavel.nome), pedeRT = !!rt0 && precisaAssRT(E0, engA);
  app.innerHTML = `${topo('Laudo em PDF', `#/v/${V.id}/pend`)}
  <main class="pad">
    <div class="gerando" id="ger"><div class="spin"></div><p id="etapa">Preparando o laudo…</p></div>
    <div id="pronto" hidden>
      <div class="cartao"><b>${esc(nome)}</b><span id="info"></span></div>
      <button class="btn prim grande" id="compartilhar">Abrir em aplicativo padrão / Compartilhar</button>
      <button class="btn sec grande" id="baixar">Salvar na pasta Downloads</button>
      <button class="btn sec" id="ver">Ver o PDF</button>
      <button class="btn link" id="reass">${V.assinatura ? 'Refazer a assinatura e gerar de novo' : 'Assinar e gerar de novo'}</button>
      ${pedeRT ? `<button class="btn sec" id="assrt">${rt0.assinaturaId ? 'Refazer a assinatura de ' : 'Colher a assinatura de '}${esc(rt0.nome)} (responsável técnico)</button>` : ''}
      ${outrosArquivos()}
      <p class="mini">Ao compartilhar, o aparelho mostra os aplicativos disponíveis: escolha um leitor de PDF, um app de notas, de mensagens, de e-mail ou o armazenamento na nuvem. As opções mudam conforme o aparelho.</p>
    </div>
  </main>`;
  try {
    const { gerarPDF } = await import('./pdf.js');
    const blob = await gerarPDF(V, { lerFoto: id => db.lerFoto(id), etapa: t => { const e = $('#etapa'); if (e) e.textContent = t; } });
    if (!V.emitidoEm || V.emitidoEm !== hojeLocal()) { V.emitidoEm = hojeLocal(); salvar(); }
    const arq = new File([blob], nome, { type: 'application/pdf' });
    $('#ger').hidden = true; $('#pronto').hidden = false;
    $('#info').textContent = `${(blob.size / 1048576).toFixed(1).replace('.', ',')} MB`;
    $('#compartilhar').onclick = async () => {
      if (navigator.canShare && navigator.canShare({ files: [arq] })) {
        try { await navigator.share({ files: [arq], title: nome }); } catch (e) { if (e.name !== 'AbortError') toast('Não foi possível compartilhar. Use "Salvar na pasta Downloads".'); }
      } else { baixar(blob, nome); toast('Este navegador não compartilha arquivos; o PDF foi salvo em Downloads.'); }
    };
    $('#baixar').onclick = () => { baixar(blob, nome); toast('PDF salvo em Downloads.'); };
    $('#ver').onclick = () => { location.href = URL.createObjectURL(blob); };
    ligarArquivos();
    $('#reass').onclick = () => assinarLaudo(() => telaLaudo());
    if ($('#assrt')) $('#assrt').onclick = () => assinarRT(() => telaLaudo());
  } catch (e) {
    console.error(e);
    $('#ger').innerHTML = `<p>Não foi possível gerar o PDF: ${esc(e.message)}</p>`;
  }
}

// Prévia do laudo inteiro: páginas na tela, com a palavra PRÉVIA por cima e sem assinatura. Não conta como laudo emitido.
async function telaPrevia() {
  const id = V.id, aqui = () => location.hash === `#/v/${id}/previa`;
  app.innerHTML = `${topo('Prévia do laudo', `#/v/${id}/pend`)}
  <main class="pad"><div class="gerando" id="ger"><div class="spin"></div><p id="etapa">Preparando a prévia…</p></div>
    <p class="mini" id="pvn" hidden>Só para conferência: sai com a palavra PRÉVIA e sem assinatura. O laudo não fica marcado como emitido.</p>
    <div class="previa" id="pvs" hidden></div><div class="acoes" id="pva" hidden><button class="btn sec" id="pvb">Salvar esta prévia em PDF</button><a class="btn prim" href="#/v/${id}/pend">Voltar para emitir ›</a></div></main>`;
  try {
    const [{ gerarPDF }, { paginasDoPdf }] = await Promise.all([import('./pdf.js'), import('./artpdf.js')]);
    const blob = await gerarPDF(V, { lerFoto: f => db.lerFoto(f), previa: true, etapa: t => { const e = $('#etapa'); if (e) e.textContent = t; } }); if (!aqui()) return;
    $('#etapa').textContent = 'Abrindo as páginas…';
    const pags = await paginasDoPdf(blob); if (!aqui()) return;
    $('#ger').hidden = true; ['#pvn', '#pvs', '#pva'].forEach(s => { $(s).hidden = false; });
    pags.forEach((p, i) => { const im = document.createElement('img'); im.src = URL.createObjectURL(p); im.alt = `Página ${i + 1}`; im.onload = () => URL.revokeObjectURL(im.src); $('#pvs').appendChild(im); });
    $('#pvb').onclick = () => entregar(blob, `PRÉVIA - ${nomeBase()}.pdf`);
  } catch (e) { console.error(e); if (aqui()) $('#ger').innerHTML = `<p>Não foi possível montar a prévia: ${esc(e.message)}</p>`; }
}

// ---------- empresa: dados, identidade visual, engenheiros (com assinatura) e equipamentos ----------
async function telaEmpresa() {
  const E = cfg.ler();
  const f = (rot, k, extra = '') => `<label class="fld">${rot}<input data-e="${k}" value="${esc(k.split('.').reduce((o, x) => o?.[x], E))}" ${extra}></label>`;
  app.innerHTML = `${topo('Empresa', '#/')}
  <main class="pad form">
    <p class="mini">Estes dados entram em todos os laudos novos: capa, apresentação, cabeçalho, rodapé, equipamentos e assinatura. Ficam guardados neste aparelho.</p>
    <h2>Dados da empresa</h2>
    ${f('Nome (como aparece no laudo)', 'nome')}
    ${f('Razão social (opcional)', 'razao')}
    <label class="fld"><span class="rot">CNPJ</span><input data-e="cnpj" data-mask="doc" value="${esc(E.cnpj)}" inputmode="numeric" placeholder="00.000.000/0000-00"><small class="dica-doc mini"></small></label>
    <div class="linha2">${f('Site', 'site')}${f('E-mail', 'email', 'type="email"')}</div>
    <div class="linha2"><label class="fld">Telefone<input data-e="telefone" data-mask="tel" value="${esc(E.telefone)}" inputmode="tel"></label>${f('Cidade/UF', 'cidade')}</div>
    ${f('Endereço (opcional)', 'endereco')}
    <h2>Apresentação da empresa</h2>
    <label class="fld">Primeiro parágrafo da página "Apresentação"<textarea data-e="apresentacao" rows="4">${esc(E.apresentacao)}</textarea></label>
    <p class="mini">Use {empresa}, {do(a)}, {responsável} e {registro}: o app troca pelos dados. Prévia: <i id="prev">${esc(cfg.textoApresentacao(E))}</i></p>
    <h2>Responsável técnico e equipe <small>${E.engenheiros.length}</small> ${btnI('assinatura')}</h2>
    <p class="mini">O <b>responsável técnico</b> da empresa é fixo: aparece na apresentação, na capa, na folha de controle e na assinatura de todos os laudos. A <b>equipe</b> são os profissionais que fazem as vistorias: quem elaborou o laudo, se for outro, aparece na folha de controle e na assinatura ao lado do responsável técnico. O primeiro da lista é o padrão dos laudos novos.</p>
    <p class="mini">"Pode assinar sozinho(a)": o laudo sai só com a assinatura de quem elaborou. Hoje essa liberação é feita aqui, neste aparelho. Na versão com contas de usuário, ela ficará restrita ao gestor e aos co-administradores que ele indicar.</p>
    <datalist id="cargos">${CARGOS.map(c => `<option value="${esc(c)}">`).join('')}</datalist>
    <div class="lista">${E.engenheiros.map((g, i) => `<div class="cartao eng">
      <div class="form">
        <input data-en="${i}" data-k="nome" value="${esc(g.nome)}" placeholder="Nome completo">
        <div class="linha2"><input data-en="${i}" data-k="titulo" list="cargos" value="${esc(g.titulo)}" placeholder="Cargo (ex.: Engenheira Civil)"><input data-en="${i}" data-k="crea" value="${esc(g.crea)}" placeholder="Registro (CREA-SP nº …, CAU nº …, CFT nº …)"></div>
        <div class="ass-prev">${g.assinaturaId ? `<img data-engass="${g.assinaturaId}" alt="Assinatura">` : '<span class="mini">Sem assinatura salva.</span>'}</div>
        <label class="chk"><input type="radio" name="rt" data-enrt="${i}" ${E.rtId === g.id ? 'checked' : ''}> Responsável técnico da empresa</label>
        ${(E.rtId || E.engenheiros[0]?.id) !== g.id ? `<label class="chk"><input type="checkbox" data-ensoz="${i}" ${g.assinaSozinho ? 'checked' : ''}> Pode assinar os laudos sozinho(a), sem a assinatura do responsável técnico</label>` : ''}
        <div class="pav-b"><button class="btn sec mini-btn" data-enass="${i}">${g.assinaturaId ? 'Assinar de novo' : 'Criar assinatura'}</button>${i ? `<button class="btn sec mini-btn" data-enpad="${i}">Tornar padrão</button>` : '<span class="mini t">padrão de quem vistoria</span>'}${E.engenheiros.length > 1 && E.rtId !== g.id ? `<button class="btn link" data-enrem="${i}">Remover</button>` : ''}</div>
      </div></div>`).join('')}</div>
    <button class="btn sec" id="enadd">+ Adicionar profissional</button>
    <h2>Identidade visual</h2>
    <div class="idv">
      <div class="logo-prev"><img id="logoimg" alt="Logo"></div>
      <div class="form">
        <label class="btn sec">Trocar o logo (PNG ou JPG)<input type="file" accept="image/*" id="logoin" hidden></label>
        ${E.logoId ? '<button class="btn link" id="logorem">Voltar ao logo FMM</button>' : '<p class="mini">Usando o logo FMM em vetor (mais nítido). Para outro logo, prefira PNG com fundo transparente.</p>'}
      </div>
    </div>
    <div class="linha2">
      <label class="fld">Cor principal (títulos, tabelas)<input type="color" data-e="cor" value="${esc(E.cor)}"></label>
      <label class="fld">Cor secundária (onda, destaques)<input type="color" data-e="cor2" value="${esc(E.cor2)}"></label>
    </div>
    <button class="btn link" id="coresPad">Voltar às cores FMM</button>
    <div class="chaves">
      <label class="chave"><span><b>Onda no pé das páginas</b><small>Faixa curva na cor secundária</small></span><input type="checkbox" role="switch" data-eb="onda" ${E.onda !== false ? 'checked' : ''}><i></i></label>
      <label class="chave"><span><b>Marca d'água</b><small>Símbolo do logo, bem claro, no fundo das páginas</small></span><input type="checkbox" role="switch" data-eb="marcaDagua" ${E.marcaDagua !== false ? 'checked' : ''}><i></i></label>
      <label class="chave"><span><b>Rodapé com os contatos</b><small>Nome, site e telefone ao lado do número da página</small></span><input type="checkbox" role="switch" data-eb="rodape" ${E.rodape !== false ? 'checked' : ''}><i></i></label>
    </div>
    <h2>Equipamentos <small>${E.equipamentos.length}</small></h2>
    <p class="mini">Marque "já vem marcado" nos que você usa em toda vistoria. A foto aparece no item 5.3 do laudo.</p>
    <div class="lista">${E.equipamentos.map((e, i) => `<div class="eqc">
      <label class="eqfoto">${e.fotoId ? `<img data-eqimg="${e.fotoId}" alt="">` : '<span>+ foto</span>'}<input type="file" accept="image/*" data-eqf="${i}" hidden></label>
      <div class="form">
        <input data-eq="${i}" data-k="nome" value="${esc(e.nome)}" placeholder="Equipamento">
        <input data-eq="${i}" data-k="modelo" value="${esc(e.modelo)}" placeholder="Marca e modelo">
        <input data-eq="${i}" data-k="uso" value="${esc(e.uso)}" placeholder="Para que serve na vistoria">
        <input data-eq="${i}" data-k="calibracao" value="${esc(e.calibracao || '')}" placeholder="Calibração / nº de série (opcional)">
        <div class="eqrod"><label class="chk"><input type="checkbox" data-eqm="${i}" ${e.marcado ? 'checked' : ''}> Já vem marcado</label><button class="btn link" data-eqx="${i}">Remover</button></div>
      </div></div>`).join('')}</div>
    <button class="btn sec" id="eqadd">+ Adicionar equipamento</button>
    <h2>Normas</h2>
    <a class="cartao fino" href="#/empresa/normas"><b>Normas citadas nos laudos</b><span>Veja a edição de cada norma e troque o ano quando sair uma nova</span></a>
    <a class="btn prim grande" href="#/">Concluir ›</a>
  </main>`;
  ligarMascaras();
  const guardar = () => { cfg.salvar(E); const s = $('#salvo'); if (s) s.textContent = 'salvo ✓'; };
  app.querySelectorAll('[data-e]').forEach(el => el.addEventListener('input', () => {
    const ks = el.dataset.e.split('.'); let o = E; ks.slice(0, -1).forEach(k => { o = o[k]; }); o[ks.at(-1)] = el.value;
    guardar(); $('#prev').textContent = cfg.textoApresentacao(E);
  }));
  $('#logoimg').src = E.logoId ? await urlFoto(E.logoId) : 'assets/fmm-logo-completo-terracota.svg';
  $('#logoin').onchange = async e => {
    const fl = e.target.files[0]; if (!fl) return;
    if (E.logoId) await db.excluirFoto(E.logoId);
    E.logoId = db.uid(); await db.salvarFoto(E.logoId, fl.type === 'image/png' ? fl : await db.prepararFoto(fl, 1200)); guardar(); telaEmpresa();
  };
  const lr = $('#logorem'); if (lr) lr.onclick = async () => { await db.excluirFoto(E.logoId); E.logoId = null; guardar(); telaEmpresa(); };
  $('#coresPad').onclick = () => { const p = cfg.padrao(); E.cor = p.cor; E.cor2 = p.cor2; guardar(); telaEmpresa(); };
  const re = () => { const y = scrollY; telaEmpresa(); scrollTo(0, y); };
  app.querySelectorAll('[data-engass]').forEach(im => urlFoto(im.dataset.engass).then(u => im.src = u));
  app.querySelectorAll('[data-en]').forEach(el => el.oninput = () => { E.engenheiros[el.dataset.en][el.dataset.k] = el.value; guardar(); $('#prev').textContent = cfg.textoApresentacao(E); });
  app.querySelectorAll('[data-enass]').forEach(b => b.onclick = async () => {
    const g = E.engenheiros[b.dataset.enass];
    const r = await assinar({ nome: `${esc(g.nome)} · ${esc(g.crea)}`, semPadrao: true });
    if (!r?.blob) return;
    if (g.assinaturaId) await db.excluirFoto(g.assinaturaId);
    g.assinaturaId = db.uid(); await db.salvarFoto(g.assinaturaId, r.blob); g.assinaturaMeta = r.meta || null; urls.delete(g.assinaturaId); guardar(); re();
  });
  app.querySelectorAll('[data-ensoz]').forEach(el => el.onchange = () => { E.engenheiros[el.dataset.ensoz].assinaSozinho = el.checked; guardar(); });
  app.querySelectorAll('[data-enrt]').forEach(r => r.onchange = () => { E.rtId = E.engenheiros[r.dataset.enrt].id; guardar(); re(); });
  app.querySelectorAll('[data-enpad]').forEach(b => b.onclick = () => { const [g] = E.engenheiros.splice(+b.dataset.enpad, 1); E.engenheiros.unshift(g); guardar(); re(); });
  app.querySelectorAll('[data-enrem]').forEach(b => b.onclick = () => confirmar(`Remover ${E.engenheiros[b.dataset.enrem].nome || 'este engenheiro'} da lista? Os laudos já feitos não mudam.`, 'Remover', () => {
    const [g] = E.engenheiros.splice(+b.dataset.enrem, 1); if (g.assinaturaId) db.excluirFoto(g.assinaturaId); guardar(); re();
  }));
  $('#enadd').onclick = () => { E.engenheiros.push({ id: db.uid(), nome: '', titulo: '', crea: '', assinaturaId: null }); guardar(); re(); };
  app.querySelectorAll('[data-eb]').forEach(el => el.onchange = () => { E[el.dataset.eb] = el.checked; guardar(); });
  app.querySelectorAll('[data-eqimg]').forEach(im => urlFoto(im.dataset.eqimg).then(u => im.src = u));
  app.querySelectorAll('[data-eq]').forEach(el => el.oninput = () => { E.equipamentos[el.dataset.eq][el.dataset.k] = el.value; guardar(); });
  app.querySelectorAll('[data-eqm]').forEach(el => el.onchange = () => { E.equipamentos[el.dataset.eqm].marcado = el.checked; guardar(); });
  app.querySelectorAll('[data-eqf]').forEach(el => el.onchange = async e => {
    const fl = e.target.files[0]; if (!fl) return; const eq = E.equipamentos[el.dataset.eqf];
    if (eq.fotoId) await db.excluirFoto(eq.fotoId);
    eq.fotoId = db.uid(); await db.salvarFoto(eq.fotoId, await db.prepararFoto(fl, 900)); guardar(); telaEmpresa();
  });
  app.querySelectorAll('[data-eqx]').forEach(b => b.onclick = () => confirmar(`Remover "${E.equipamentos[b.dataset.eqx].nome}" da lista?`, 'Remover', () => {
    const [eq] = E.equipamentos.splice(+b.dataset.eqx, 1); if (eq.fotoId) db.excluirFoto(eq.fotoId); guardar(); telaEmpresa();
  }));
  $('#eqadd').onclick = () => { E.equipamentos.push({ id: db.uid(), nome: '', modelo: '', uso: '', marcado: true, fotoId: null, calibracao: '' }); guardar(); telaEmpresa(); scrollTo(0, document.body.scrollHeight); };
}

const CTX = { v: () => V, app, $, esc, topo, modal, confirmar, toast, salvar, btnI, dataBR, campo, opcoes, pegar, definir, urlFoto, figFoto, ligarFotos, excluirFotoAnot, novaNC, mascarar: ligarMascaras, trena };   // o que os módulos de tela recebem do app
Tec.ligar(CTX);
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
rota();
