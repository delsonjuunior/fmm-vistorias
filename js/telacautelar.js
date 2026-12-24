// Telas da vistoria cautelar que ficam em "Dados da vistoria": obra vizinha, posição em relação a ela, nível, descrição do imóvel e acesso.
import * as db from './db.js';
import * as trena from './trena.js';
import * as K from './cautelar.js';
import { naTela, noTrabalho, guardarFoto } from './guarda.js';

export const INFO_CAUT = {
  nivelCaut: ['Nível da vistoria', 'É o quanto a vistoria detalha o imóvel (norma do IBAPE/SP):\n- Nível 1: só por fora. Use quando não há acesso ao interior.\n- Nível 2: por fora e por dentro, ambiente por ambiente.\n- Nível 3: o nível 2, mais telhado, água da chuva, pisos externos, vegetação e cursos d\'água. O checklist ganha esses itens.\nCombine o nível com o contratante antes de ir ao local. Ele sai escrito no laudo.'],
  situacaoObra: ['Situação da obra', 'Diga como a obra estava no dia da vistoria. O ideal é vistoriar antes da demolição e antes da escavação.\nSe a obra já começou, o laudo continua valendo como registro dessa data, mas não mostra como o imóvel era antes. O app ajusta as frases sozinho.'],
  posicaoObra: ['Posição em relação à obra', 'Fique na rua, de frente para a obra, e diga onde está o imóvel vistoriado: à direita, à esquerda, nos fundos…\nCom essa resposta e a distância, o app desenha um croqui simples. A norma do IBAPE/SP pede esse croqui no laudo.\nSe preferir, use uma imagem com a obra e o imóvel marcados: foto aérea, mapa ou desenho. Escreva de onde ela veio.'],
  areaInfl: ['Quem escolheu os imóveis', 'Quais vizinhos vistoriar depende do solo, da fundação, da escavação e da idade das construções. O ideal é partir de um estudo de especialista em solo, fornecido por quem contratou.\nO contratante pode reduzir a lista, por conta dele. Imóvel não vistoriado fica sem registro do estado anterior: avise isso por escrito.'],
  acessoCaut: ['Acesso ao imóvel', 'Marque o que aconteceu na visita:\n- Autorizado: a entrada foi permitida. Quem autorizou assina o termo.\n- Só na parte de fora: a pessoa não quis a entrada nos ambientes.\n- Recusado ou ninguém no local: anote as datas e como você tentou (interfone, bilhete, telefone).\nSem acesso, o contratante deve mandar uma notificação por escrito, pelo correio ou pelo cartório. Ela prova que a vistoria foi oferecida.'],
  conservCaut: ['Estado geral de conservação', `Pense no que seria preciso para deixar o imóvel em ordem e escolha a classe:\n${K.CLASSES_CONSERVACAO.map(c => `- ${c[1]}: ${c[2]}.`).join('\n')}\nSão as nove classes usadas pelo IBAPE/SP. Na dúvida entre duas, fale com o responsável técnico.`],
  padraoCaut: ['Padrão construtivo', 'É a qualidade dos materiais e do acabamento, e não o estado em que eles estão:\n- Econômico: só o básico, com acabamento mínimo.\n- Simples: acabamento comum e barato, sem detalhes.\n- Médio: cerâmica, gesso e esquadrias comuns de loja.\n- Superior: materiais melhores e áreas maiores.\n- Fino: projeto próprio, pedra, porcelanato ou esquadria sob medida.\n- Luxo: materiais nobres em todos os ambientes.\nUm imóvel fino pode estar mal conservado, e um simples pode estar novo.'],
  acabCaut: ['Acabamentos', 'Marque o que predomina no imóvel. Pode marcar mais de um em cada linha.\nEssa lista descreve o padrão construtivo e sai no item 4 do laudo.\nEm "itens fixos", anote o que está preso no imóvel e pode ser afetado: armário embutido, painel de madeira, ar-condicionado.'],
};

let acabAberto = false;
const uma = (C, rot, caminho, pares) => `<div class="fld">${rot ? `<span class="rot">${rot}</span>` : ''}<div class="chips">${pares.map(([k, t]) => `<button class="chip ${C.pegar(caminho) === k ? 'on' : ''}" data-op="${caminho}" data-v="${C.esc(k)}">${C.esc(t)}</button>`).join('')}</div></div>`;
const varias = (C, rot, caminho, lista) => `<div class="fld"><span>${rot}</span><div class="chips">${lista.map(t => `<button class="chip ${(C.pegar(caminho) || []).includes(t) ? 'on' : ''}" data-mul="${caminho}" data-v="${C.esc(t)}">${C.esc(t)}</button>`).join('')}</div></div>`;
const iguais = l => l.map(x => [x, x]);

// croqui automático ou a imagem escolhida pela pessoa
const previa = (C, v) => { const f = v.cautelar.situacao.img; return f ? C.figFoto(f, 0, 'De onde veio a imagem (ex.: foto aérea de 10/12/2026)', '', 'sit-') : K.croquiSituacao(v) || '<p class="mini">Escolha a posição para o app desenhar o croqui.</p>'; };

export function blocoObra(C) {
  const v = C.v(), { campo, btnI } = C, via = K.ehViario(v), ja = K.jaComecou(v), im = v.cautelar.situacao.img;
  return `${campo('O que será executado (ex.: construção de edifício de 12 pavimentos, com subsolo)', 'cautelar.obra.desc', 'area')}
    ${campo('Responsável pela obra (construtora ou órgão)', 'cautelar.obra.executora')}
    ${campo('Endereço da obra', 'cautelar.obra.endereco')}
    ${uma(C, `Situação da obra no dia da vistoria ${btnI('situacaoObra')}`, 'cautelar.obra.situacao', iguais(K.SITUACOES_OBRA))}
    ${ja ? '<div class="aviso">A obra já tinha começado. O laudo vai dizer que o registro vale para a data da vistoria e não mostra como o imóvel era antes.</div>' : ''}
    <div class="linha2">${campo(`Distância aproximada d${via ? 'a via' : 'o imóvel'} (m)`, 'cautelar.obra.distancia', 'text', 'inputmode="decimal" data-tm')}${campo(ja ? 'Início da obra' : 'Início previsto da obra', 'cautelar.obra.inicio', 'date')}</div>${trena.barra()}
    <div id="situacao">${uma(C, `Posição d${via ? 'a via' : 'o imóvel'} em relação à obra ${btnI('posicaoObra')}`, 'cautelar.situacao.pos', K.posicoes(v))}</div>
    <div class="sit-prev ${im ? 'fotos' : ''}" id="sitprev">${previa(C, v)}</div>
    <label class="btn sec">${im ? 'Trocar a imagem' : 'Usar uma imagem no lugar do croqui'}<input type="file" accept="image/*" id="sitimg" hidden></label>
    ${uma(C, `Quem definiu os imóveis a vistoriar ${btnI('areaInfl')}`, 'cautelar.obra.area', K.AREA_POR.map(x => [x[0], x[1]]))}`;
}
export const blocoNivel = C => { const v = C.v(); return `<div id="nivel">${uma(C, `O quanto a vistoria detalha o imóvel ${C.btnI('nivelCaut')}`, 'cautelar.nivel', K.NIVEIS.map(n => [n[0], n[1]]))}</div>
    ${K.nivelDe(v) ? `<p class="mini">${C.esc(K.textoNivel(v).replace(/^Nível \d: (.)/, (m, a) => a.toUpperCase()))}.</p>` : ''}`; };

export function blocoDescricao(C) {
  const v = C.v(), c = v.cautelar, { campo, btnI } = C, nAc = Object.values(c.acab).reduce((s, l) => s + l.length, 0) + (c.aderidos ? 1 : 0);
  return `<div id="descimovel">${uma(C, 'Uso', 'cautelar.uso', iguais(['Residencial', 'Comercial', 'Misto', 'Industrial', 'Institucional']))}</div>
    ${uma(C, 'Ocupação', 'cautelar.ocupacao', iguais(K.OCUPACOES))}
    <div class="linha2">${campo('Nº de pavimentos', 'cautelar.pavimentos', 'text', 'inputmode="numeric"')}${campo('Idade aparente (anos)', 'cautelar.idade', 'text', 'inputmode="numeric"')}</div>
    ${uma(C, 'Estrutura', 'cautelar.estrutura', iguais(['Concreto armado', 'Alvenaria estrutural', 'Alvenaria autoportante', 'Metálica', 'Madeira']))}
    ${uma(C, 'Paredes', 'cautelar.vedacoes', iguais(K.VEDACOES))}
    ${uma(C, 'Cobertura', 'cautelar.cobertura', iguais(['Telha cerâmica', 'Telha de fibrocimento', 'Telha metálica', 'Laje impermeabilizada', 'Telha de concreto']))}
    ${uma(C, 'Terreno, da rua para os fundos', 'cautelar.terreno', iguais(K.TERRENOS))}
    ${uma(C, 'Nível do imóvel em relação ao terreno da obra', 'cautelar.nivelObra', iguais(K.NIVEIS_OBRA))}
    ${uma(C, 'Contenção do terreno', 'cautelar.contencao', iguais(K.CONTENCOES))}
    <details class="cfg" id="acab" ${nAc || acabAberto ? 'open' : ''}><summary>Acabamentos${nAc ? ` · ${nAc} ${nAc === 1 ? 'marcado' : 'marcados'}` : ' (toque para abrir)'}</summary>
      <p class="mini">Marque o que predomina ${btnI('acabCaut')}</p>
      ${K.ACABAMENTOS.map(([k, t, l]) => varias(C, t, `cautelar.acab.${k}`, l)).join('')}
      ${campo('Itens fixos relevantes (ex.: armário embutido na sala, painel de madeira)', 'cautelar.aderidos', 'area')}</details>
    ${uma(C, `Padrão construtivo ${btnI('padraoCaut')}`, 'cautelar.padrao', iguais(K.comAntigo(K.PADROES, c.padrao)))}
    ${uma(C, `Estado geral de conservação ${btnI('conservCaut')}`, 'cautelar.conservacao', iguais(K.comAntigo(K.CLASSES_CONSERVACAO.map(x => x[1]), c.conservacao)))}`;
}

export const blocoAcesso = C => { const v = C.v(); return K.ehViario(v) ? '' : `<div id="acesso">${uma(C, `Acesso ao imóvel ${C.btnI('acessoCaut')}`, 'cautelar.acesso', K.ACESSOS.map(a => [a[0], a[1]]))}</div>
    ${K.semAcesso(v) ? C.campo('Tentativas de contato: datas e como foi feito', 'cautelar.tentativas', 'area', 'placeholder="ex.: 12/01 e 14/01, interfone e bilhete na caixa de correio"') : ''}`; };

export function ligar(C, redesenhar) {
  const v = C.v(), { app, $ } = C, S = v.cautelar.situacao;
  const det = $('#acab'); if (det) det.ontoggle = () => { acabAberto = det.open; };
  app.querySelectorAll('[data-mul]').forEach(b => b.onclick = () => { const s = new Set(C.pegar(b.dataset.mul) || []), k = b.dataset.v; if (s.has(k)) s.delete(k); else s.add(k); C.definir(b.dataset.mul, [...s]); C.salvar(); b.classList.toggle('on', s.has(k)); });
  const dist = app.querySelector('[data-c="cautelar.obra.distancia"]'); if (dist && !S.img) dist.addEventListener('input', () => { $('#sitprev').innerHTML = previa(C, v); });
  const up = $('#sitimg'); if (up) up.onchange = async e => {
    const f = e.target.files[0], id0 = v.id, volta = naTela(redesenhar); if (!f) return; const id = await guardarFoto(f, 2200); if (!id) return;
    let ant = null; if (!await noTrabalho(id0, x => { const s = x.cautelar.situacao; ant = s.img; s.img = { id, leg: ant?.leg || '' }; })) await db.excluirFoto(id); if (ant) C.excluirFotoAnot(ant); volta();
  };
  if (S.img) {
    app.querySelectorAll('#sitprev [data-foto]').forEach(i => C.urlFoto(i.dataset.foto).then(u => { i.src = u; }));
    C.ligarFotos([S.img], redesenhar, 'sit-');
    app.querySelectorAll('[data-sit-leg]').forEach(el => { el.oninput = () => { S.img.leg = el.value; C.salvar(); }; });
    app.querySelectorAll('[data-sit-xf]').forEach(b => { b.onclick = () => C.confirmar('Excluir esta imagem? O croqui automático volta a ser usado.', 'Excluir', () => { C.excluirFotoAnot(S.img); S.img = null; C.salvar(); redesenhar(); }); });
  }
}
