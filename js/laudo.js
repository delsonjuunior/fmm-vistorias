// Gera o laudo de recebimento a partir dos dados (textos: Textos_Padrao_Recebimento.md v0.3)
import { GRUPOS, itensDoTipo } from './roteiro.js';

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const dataBR = d => d ? d.split('-').reverse().join('/') : '___/___/____';
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const extenso = d => { const x = new Date(d + 'T12:00'); return `${x.getDate()} de ${MESES[x.getMonth()]} de ${x.getFullYear()}`; };
const lista = arr => arr.length <= 1 ? (arr[0] || '') : `${arr.slice(0, -1).join(', ')} e ${arr.at(-1)}`;
const pl = (n, s, p) => `${n} ${n === 1 ? s : p}`;

export function progressoAmbiente(a) {
  const itens = itensDoTipo(a.tipo).flatMap(g => g.itens);
  return { total: itens.length, feitos: itens.filter(i => a.itens[i.id]?.s).length };
}

// NC-01, NC-02… na ordem do percurso (ordem dos ambientes, depois a ordem do roteiro)
export function numerarNCs(v) {
  const ordemItem = {}; let k = 0;
  for (const g of GRUPOS) for (const i of g.itens) ordemItem[i.id] = k++;
  const ordemAmb = Object.fromEntries(v.ambientes.map((a, i) => [a.id, i]));
  const ord = [...v.ncs].sort((a, b) => (ordemAmb[a.ambId] - ordemAmb[b.ambId]) || (ordemItem[a.itemId] - ordemItem[b.itemId]) || a.criadoEm.localeCompare(b.criadoEm));
  return Object.fromEntries(ord.map((n, i) => [n.id, `NC-${String(i + 1).padStart(2, '0')}`]));
}

function statusGrupo(v, a, g, nums) {
  const ncs = v.ncs.filter(n => n.ambId === a.id && g.itens.some(i => i.id === n.itemId)).map(n => nums[n.id]).sort();
  if (ncs.length) return { cls: 'nc', t: `Não conforme · ${ncs.join(', ')}` };
  const st = g.itens.map(i => a.itens[i.id] || {});
  if (st.every(r => r.s === 'IN')) return { cls: 'in', t: 'Inexistente' };
  const na = st.filter(r => r.s === 'NA' || !r.s);
  if (na.length === st.length) return { cls: 'na', t: `Não avaliado${motivos(na)}` };
  if (na.length) return { cls: 'c', t: `Conforme · ${pl(na.length, 'item não avaliado', 'itens não avaliados')}${motivos(na)}` };
  return { cls: 'c', t: 'Conforme' };
}
const motivos = arr => { const m = [...new Set(arr.map(r => r.motivo || 'sem resposta'))]; return ` (${m.join(', ').toLowerCase()})`; };
const MOTIVO_TXT = { 'sem energia': 'ausência de energia elétrica', 'sem água': 'ausência de abastecimento de água', 'sem gás': 'fornecimento de gás não ligado', 'sem acesso': 'falta de acesso', 'exige ensaio específico': 'necessidade de ensaio específico', 'outro': 'outros motivos', 'sem resposta': 'não terem sido verificados em campo' };
const semPonto = s => String(s ?? '').replace(/\.+$/, '');

export function gerarLaudo(v, fotos) {
  const nums = numerarNCs(v);
  const ncsOrd = [...v.ncs].sort((a, b) => nums[a.id].localeCompare(nums[b.id]));
  const ambs = v.ambientes.filter(a => a.tipo !== 'G');
  const c = v.cliente, im = v.imovel, vi = v.vistoria, r = v.responsavel;
  const css = s => String(s ?? '').replace(/["\\]/g, '');
  const ref = '';
  const cab = `<style>@page{@top-left{content:"Laudo nº ${css(v.numero)} · ${css(v.revisao)}  ·  Vistoria de Recebimento de Imóvel · ${css(im.unidade)}";font:600 7.5pt Mont,sans-serif;color:#B15C34;vertical-align:bottom;padding-bottom:4mm}@top-right{content:"";background:url(assets/fmm-logo-completo-terracota.svg) no-repeat right bottom/contain;width:24mm;height:10mm;margin-bottom:3mm}}@page:first{@top-left{content:none}@top-right{content:none}}</style>`;

  // contagens
  let nItens = 0, nC = 0, nNA = 0, nIN = 0;
  const naMotivos = new Set();
  for (const a of v.ambientes) for (const g of itensDoTipo(a.tipo)) for (const i of g.itens) {
    nItens++; const s = a.itens[i.id] || {};
    if (s.s === 'C') nC++; else if (s.s === 'IN') nIN++; else if (s.s === 'NA' || !s.s) { nNA++; naMotivos.add(MOTIVO_TXT[(s.motivo || 'sem resposta').toLowerCase()] || s.motivo); }
  }
  const nNC = v.ncs.length;
  const seg = ncsOrd.filter(n => n.destaque === 'seg').map(n => nums[n.id]);
  const uso = ncsOrd.filter(n => n.destaque === 'uso').map(n => nums[n.id]);
  const porSistema = {};
  for (const n of v.ncs) { const g = GRUPOS.find(g => g.itens.some(i => i.id === n.itemId)); porSistema[g.nome] = (porSistema[g.nome] || 0) + 1; }
  const top = Object.entries(porSistema).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([s, q]) => `${s.toLowerCase()} (${q})`);

  const docs = [['Memorial descritivo', 'memorial'], ['Planta da unidade', 'planta'], ['Manual do proprietário (NBR 14037)', 'manual'], ['Projetos executivos', 'projetos']];
  const faltaDoc = docs.filter(d => !v.documentos[d[1]]).map(d => d[0].replace(/ \(.*\)/, '').toLowerCase());
  const sistemas = [...new Set(v.ambientes.flatMap(a => itensDoTipo(a.tipo).map(g => g.nome.toLowerCase())))];

  const s = [cab];
  // CAPA
  s.push(`<section class="capa">
    <img src="assets/fmm-logo-completo-terracota.svg" class="capa-logo" alt="FMM Engenharia">
    <div class="capa-t"><small>Laudo técnico de</small>VISTORIA DE RECEBIMENTO DE IMÓVEL</div>
    <div class="capa-d"><b>${esc(im.empreendimento)}</b><br>${esc(im.unidade)}<br>${esc(im.cidade)}</div>
    <div class="capa-n">Laudo nº ${esc(v.numero)} · ${esc(v.revisao)}<br>Contratante: ${esc(c.nome)}</div>
  </section>`);

  s.push(`<section class="pg">${ref}
    <h2>1. Identificação</h2>
    <p>${esc(c.tratamento)} ${esc(c.nome)}, ${c.exibirCpf && c.cpf ? `inscrito(a) no CPF sob o nº ${esc(c.cpf)}, ` : ''}${esc(c.condicao)} do imóvel situado à ${esc(im.endereco)}, ${esc(im.cidade)}, solicitou a elaboração do presente Laudo Técnico de Vistoria de Recebimento de Imóvel, para constatar e documentar as condições de entrega da unidade antes do seu recebimento definitivo.</p>
    <table class="id"><tr><th>Contratante</th><td>${esc(c.nome)}</td></tr><tr><th>Imóvel</th><td>${esc(im.unidade)}</td></tr>
      <tr><th>Empreendimento</th><td>${esc(im.empreendimento)}</td></tr><tr><th>Construtora</th><td>${esc(im.construtora)}</td></tr>
      <tr><th>Endereço</th><td>${esc(im.endereco)}, ${esc(im.cidade)}</td></tr><tr><th>Data da vistoria</th><td>${dataBR(vi.data)}</td></tr>
      <tr><th>Responsável técnico</th><td>${esc(r.titulo)} ${esc(r.nome)} · ${esc(r.crea)}</td></tr></table>
    <h2>2. Objetivo e finalidade</h2>
    <p>O presente laudo tem por objetivo constatar as condições de entrega do imóvel identificado no item 1 e verificar o atendimento aos requisitos e padrões estabelecidos no memorial descritivo, no manual do proprietário, nas normas técnicas aplicáveis e nos projetos do empreendimento, identificando e caracterizando as não conformidades existentes na data da vistoria.</p>
    <p>A finalidade é subsidiar o contratante na assinatura do termo de recebimento do imóvel e na solicitação, à construtora, da correção das não conformidades constatadas, bem como documentar tecnicamente as condições da unidade na data da entrega.</p>
    <h2>3. Pressupostos, ressalvas e condições limitantes</h2>
    <ul class="lst">
      <li>A vistoria foi realizada por meio de inspeção sensorial e com o auxílio de instrumentos não destrutivos. Ela se limitou aos elementos, componentes e sistemas aparentes e acessíveis na data da vistoria.</li>
      <li>Foram realizados apenas testes de simples funcionamento das instalações e dos equipamentos, que não se confundem com ensaios de desempenho ou comissionamento (ABNT NBR 13752:2024, 7.3.3.6.5).</li>
      <li>Não foram realizados ensaios destrutivos, aberturas, desmontagens ou sondagens.</li>
      <li>Conforme a ABNT NBR 13752 (7.3.3.6.4), este laudo não indica soluções técnicas de reparo, que cabem à construtora. As correções devem ser executadas conforme as normas técnicas e as especificações do memorial descritivo.</li>
      <li>As constatações refletem as condições verificadas na data da vistoria e a documentação disponibilizada até a emissão do laudo.</li>
      <li>Foram admitidas como corretas as informações e os documentos fornecidos pelo contratante e por terceiros, de boa-fé.</li>
      <li>Este laudo não constitui certificação da edificação, garantia de desempenho ou atestado de inexistência de vícios ocultos, que podem se manifestar com o uso.</li>
      <li>Não integram o objeto deste laudo análises de natureza jurídica, documental, fiscal ou registral, nem a definição de responsabilidades pelo custeio das correções.</li>
      ${!vi.energia ? '<li>Na data da vistoria, a unidade não dispunha de energia elétrica. Os testes de funcionamento das instalações elétricas e dos equipamentos elétricos não foram realizados e ficam indicados como "não avaliado", a verificar na revistoria. Eventuais falhas nesses sistemas que só se manifestem após a ligação do fornecimento poderão caracterizar vício oculto, com prazo de reclamação contado a partir da sua manifestação.</li>' : ''}
      ${!vi.agua ? '<li>Na data da vistoria, a unidade não dispunha de abastecimento de água. Os testes das instalações hidrossanitárias, do escoamento dos ralos e do caimento dos pisos com lâmina d\'água não foram realizados e ficam indicados como "não avaliado". Eventuais falhas nesses sistemas que só se manifestem após a ligação do fornecimento poderão caracterizar vício oculto, com prazo de reclamação contado a partir da sua manifestação.</li>' : ''}
      ${!vi.gas ? '<li>O fornecimento de gás não estava ligado, e o ponto de gás foi verificado apenas visualmente. Eventuais falhas nesses sistemas que só se manifestem após a ligação do fornecimento poderão caracterizar vício oculto, com prazo de reclamação contado a partir da sua manifestação.</li>' : ''}
      ${vi.naoAcessados ? `<li>Não foram acessados: ${esc(vi.naoAcessados)}. Esses locais ficam excluídos das constatações.</li>` : ''}
      ${vi.representante ? `<li>A vistoria foi acompanhada por ${esc(vi.representante)}, representante da construtora.</li>` : ''}
    </ul>
    <h2>4. Descrição do imóvel</h2>
    <p>O imóvel objeto da presente vistoria é ${esc(im.tipologia)} situado à ${esc(im.endereco)}, ${esc(im.cidade)}, ${esc(im.unidade)}, integrante do empreendimento ${esc(im.empreendimento)}, construído por ${esc(semPonto(im.construtora))}.</p>
    <p>${im.areaMemorial ? `Conforme o memorial descritivo, a unidade possui área privativa de ${esc(im.areaMemorial)} m² e é composta por` : 'A unidade é composta por'} ${esc(lista(ambs.map(a => a.nome.toLowerCase())))}.</p>
    <p><b>Sistemas vistoriados:</b> ${esc(lista(sistemas))}.</p>
    <h2>5. Diretrizes e procedimentos adotados</h2>
    <h3>5.1 Fase inicial e documental</h3>
    <ul class="lst"><li>Entrevista com o contratante para levantamento das informações sobre a unidade, o empreendimento e o agendamento da entrega;</li>
      <li>Levantamento da documentação disponibilizada, como memorial descritivo, plantas e manual do proprietário, conforme o item 6.</li></ul>
    <h3>5.2 Vistoria</h3>
    <p>A vistoria foi realizada em ${dataBR(vi.data)}, com percurso por todos os ambientes da unidade${vi.acompanhantes ? `, acompanhada por ${esc(vi.acompanhantes)}` : ''}. Em cada ambiente foram verificados os sistemas relacionados no item 7, por inspeção sensorial e testes de simples funcionamento, com o registro fotográfico das condições gerais e de cada não conformidade.</p>
    <p>Cada não conformidade foi identificada por número sequencial (NC-01, NC-02…), na ordem do percurso da vistoria, e descrita em ficha própria (item 8), com a localização, a extensão, quando mensurável, e o requisito não atendido.</p>
    <p>Foram utilizados durante a vistoria os seguintes equipamentos de auxílio à inspeção: câmera integrada ao smartphone para registros fotográficos; trena laser Bosch GLM 50-27 C para medições dimensionais; martelo de plástico duro (Tramontina PRO, borda ABS) para o ensaio de percussão; testador de tomadas Habotest HT97 para a verificação de energização e polaridade; inclinômetro digital Huepar DL141 para a verificação de caimentos; fissurômetro e lanterna para a inspeção sensorial.</p>
    <h3>5.3 Normas e referências</h3>
    <ul class="lst"><li>ABNT NBR 13752:2024 – Perícias de engenharia na construção civil;</li><li>ABNT NBR 15575:2021 e emendas – Edificações habitacionais – Desempenho;</li>
      <li>ABNT NBR 13753:1996, NBR 13754:1996 e NBR 13755:2017 – Revestimentos cerâmicos;</li><li>ABNT NBR 13749 – Revestimento de paredes e tetos de argamassas;</li>
      ${ambs.some(a => a.tipo === 'M' || a.tipo === 'C' || a.tipo === 'V') ? '<li>ABNT NBR 9575:2010 – Impermeabilização – Seleção e projeto;</li>' : ''}
      ${ambs.some(a => a.tipo === 'V') ? '<li>ABNT NBR 14718:2019 – Guarda-corpos para edificação;</li>' : ''}
      <li>ABNT NBR 5410:2004 – Instalações elétricas de baixa tensão;</li><li>ABNT NBR 14136 – Plugues e tomadas para uso doméstico;</li>
      <li>ABNT NBR 5626:2020 – Sistemas prediais de água fria e água quente;</li><li>ABNT NBR 8160:1999 – Sistemas prediais de esgoto sanitário;</li>
      <li>ABNT NBR 14037:2024 – Manual de uso, operação e manutenção das edificações;</li><li>ABNT NBR 17170:2022 – Edificações – Garantias.</li></ul>
    <h3>5.4 Status dos itens verificados</h3>
    <table class="leg"><tr><td><span class="tag c">Conforme</span></td><td>Atende ao memorial, às normas e ao funcionamento esperado.</td></tr>
      <tr><td><span class="tag nc">Não conforme</span></td><td>Não atende; é descrito em ficha própria (item 8).</td></tr>
      <tr><td><span class="tag na">Não avaliado</span></td><td>Não pôde ser verificado, com o motivo indicado.</td></tr>
      <tr><td><span class="tag in">Inexistente</span></td><td>O elemento não existe no ambiente.</td></tr>
      <tr><td><span class="tag seg">SEGURANÇA</span> <span class="tag uso">USO</span></td><td>Destaque para NC que afeta a segurança dos usuários ou o uso normal da unidade.</td></tr></table>
    <h2>6. Documentos considerados</h2>
    <p>Para a elaboração deste laudo, foram solicitados ao contratante os documentos relacionados no quadro abaixo, com a indicação dos que foram disponibilizados.</p>
    <table><tr><th>Documento</th><th>Solicitado</th><th>Recebido</th></tr>${docs.map(([t, k]) => `<tr><td>${t}</td><td>Sim</td><td class="${v.documentos[k] ? '' : 'nao'}">${v.documentos[k] ? 'Sim' : 'Não'}</td></tr>`).join('')}</table>
    ${faltaDoc.length ? `<p>Não foram disponibilizados ${esc(lista(faltaDoc))}. Na sua ausência, a verificação de conformidade dos itens correspondentes foi feita com base nos demais documentos e nas normas técnicas aplicáveis.</p>` : ''}
    ${!v.documentos.manual ? '<p>O manual de uso, operação e manutenção da unidade (ABNT NBR 14037) não foi disponibilizado. Recomenda-se que o contratante o solicite à construtora, por conter as orientações de uso e manutenção e os prazos de garantia dos sistemas.</p>' : ''}
  </section>`);

  // 7. QUADRO
  s.push(`<section class="pg">${ref}<h2>7. Quadro-resumo por ambiente</h2>
    <p>O quadro abaixo apresenta, para cada ambiente, a situação dos sistemas verificados. Os itens não conformes remetem às fichas do item 8.</p>
    ${v.ambientes.map(a => `<div class="amb">${esc(a.sigla)} · ${esc(a.nome)}</div><table class="qd">${itensDoTipo(a.tipo).map(g => {
      const st = statusGrupo(v, a, g, nums);
      const q = g.itens.filter(i => i.qtd && a.itens[i.id]?.qt).map(i => `${i.o.split(':')[0].toLowerCase()} testadas: ${a.itens[i.id].qn || 0} de ${a.itens[i.id].qt}`);
      return `<tr><td>${esc(g.nome)}${q.length ? `<br><small>${esc(q.join('; '))}</small>` : ''}</td><td><span class="tag ${st.cls}">${esc(st.t)}</span></td></tr>`;
    }).join('')}</table>`).join('')}
  </section>`);

  // 8. FICHAS
  s.push(`<section class="pg">${ref}<h2>8. Constatações — fichas de não conformidade</h2>
    ${ncsOrd.length ? `<p>As não conformidades constatadas são apresentadas a seguir, agrupadas por ambiente, na ordem do percurso da vistoria. Cada ficha contém a localização, a descrição, o requisito não atendido e o registro fotográfico correspondente.</p>
    ${ncsOrd.map(n => {
      const a = v.ambientes.find(x => x.id === n.ambId);
      const desc = n.descricao.replace('{local preciso}', n.local || '').replace(/,\s*\./, '.');
      return `<div class="ficha"><div class="fh"><span class="id">${nums[n.id]}</span><b>${esc(n.titulo)}</b>${n.destaque ? `<span class="tag ${n.destaque}">${n.destaque === 'seg' ? 'SEGURANÇA' : 'USO'}</span>` : ''}</div>
        <dl><dt>Local</dt><dd>${esc(a.nome)}${n.local ? ` · ${esc(n.local)}` : ''}</dd><dt>Descrição</dt><dd>${esc(desc)}</dd>
        ${n.requisito ? `<dt>Requisito</dt><dd>${esc(n.requisito)}</dd>` : ''}${n.medida ? `<dt>Valor medido</dt><dd>${esc(n.medida)} ${esc(n.unidade)}</dd>` : ''}</dl>
        <div class="ff">${n.fotos.map((f, i) => `<figure><img src="${fotos[f.id]}"><figcaption>Foto ${nums[n.id]}.${i + 1}${f.leg ? ` – ${esc(f.leg)}` : ''}</figcaption></figure>`).join('')}</div>
        <p class="fim">A correção deve ser executada pela construtora, conforme as normas técnicas aplicáveis e o memorial descritivo.</p></div>`;
    }).join('')}` : '<p>Não foram constatadas não conformidades na vistoria.</p>'}
  </section>`);

  // 9-11
  const conclA = `<p>Com base na vistoria realizada em ${dataBR(vi.data)}, nos testes de simples funcionamento e na documentação disponibilizada, conclui-se, em resposta ao objetivo deste laudo (item 2), que:</p>
    <p>a) <b>Condição geral:</b> o imóvel apresenta ${pl(nNC, 'não conformidade, descrita', 'não conformidades, descritas')} no item 8, em desacordo com o memorial descritivo e as normas técnicas aplicáveis;</p>
    <p>b) <b>Segurança e uso:</b> ${seg.length || uso.length ? `${[seg.length && `${lista(seg)} ${seg.length === 1 ? 'afeta' : 'afetam'} a segurança dos usuários`, uso.length && `${lista(uso)}, o uso normal da unidade`].filter(Boolean).join('; ')}, e ${seg.length + uso.length === 1 ? 'deve ser corrigida' : 'devem ser corrigidas'} antes da ocupação;` : 'não foram constatadas não conformidades que afetem a segurança dos usuários;'}</p>
    <p>c) <b>Itens não avaliados:</b> ${nNA ? `${pl(nNA, 'item não pôde ser avaliado', 'itens não puderam ser avaliados')}, por ${esc(lista([...naMotivos]))}, e ${nNA === 1 ? 'deve ser verificado' : 'devem ser verificados'} na revistoria;` : 'todos os itens previstos foram avaliados;'}</p>
    <p>d) <b>Recebimento:</b> recomenda-se que o contratante não assine o termo de recebimento sem ressalvas, que registre neste termo as não conformidades constatadas e que anexe a ele este laudo, solicitando à construtora a correção de todas elas;</p>
    <p>e) <b>Revistoria:</b> recomenda-se a revistoria do imóvel após a conclusão das correções, para a verificação de cada não conformidade, com a emissão da revisão R01 deste laudo.</p>`;
  const conclB = `<p>Com base na vistoria realizada em ${dataBR(vi.data)}, nos testes de simples funcionamento e na documentação disponibilizada, conclui-se, em resposta ao objetivo deste laudo (item 2), que:</p>
    <p>a) <b>Condição geral:</b> não foram constatadas não conformidades nos elementos e sistemas vistoriados, que se apresentaram, na data da vistoria, em conformidade com o memorial descritivo, os projetos e as normas técnicas aplicáveis, observadas as condições limitantes do item 3;</p>
    <p>b) <b>Itens não avaliados:</b> ${nNA ? `${pl(nNA, 'item não pôde ser avaliado', 'itens não puderam ser avaliados')}, por ${esc(lista([...naMotivos]))}, e ${nNA === 1 ? 'deve ser verificado' : 'devem ser verificados'} antes da ocupação.${!vi.energia || !vi.agua || !vi.gas ? ' Eventuais falhas nesses sistemas que só se manifestem após a ligação do fornecimento poderão caracterizar vício oculto, com prazo de reclamação contado a partir da sua manifestação.' : ''}` : 'todos os itens previstos foram avaliados'};</p>
    <p>c) <b>Recebimento:</b> do ponto de vista técnico, não foram identificados impedimentos ao recebimento do imóvel.${nNA ? ' Recomenda-se registrar no termo de recebimento a ressalva quanto aos itens não avaliados;' : ';'}</p>
    <p>d) <b>Uso e manutenção:</b> recomenda-se seguir o manual de uso, operação e manutenção do imóvel (ABNT NBR 14037) e realizar as manutenções previstas (ABNT NBR 5674), observando os prazos de garantia (ABNT NBR 17170).</p>`;

  s.push(`<section class="pg">${ref}<h2>9. Análise das observações</h2>
    <p>Na vistoria, foram verificados ${nItens} itens em ${v.ambientes.length} ambientes. Desses, ${nC} foram considerados conformes e ${pl(nNC, 'apresentou não conformidade, descrita', 'apresentaram não conformidades, descritas')} em ${pl(nNC, 'ficha', 'fichas')}. ${nNA ? `${pl(nNA, 'item não foi avaliado', 'itens não foram avaliados')}${nIN ? ' e ' : '.'}` : ''}${nIN ? `${pl(nIN, 'item não se aplica', 'itens não se aplicam')} à unidade.` : ''}</p>
    ${top.length ? `<p>Os sistemas com maior número de não conformidades foram ${esc(lista(top))}.${seg.length + uso.length ? ` Destacam-se, por afetarem a segurança dos usuários ou o uso normal da unidade, as não conformidades ${lista([...seg, ...uso].sort())}, cuja correção deve ser priorizada antes da ocupação.` : ''}</p>` : ''}
    <h2>10. Conclusão</h2>${nNC ? conclA : conclB}
    <div class="nota"><b>Nota:</b> O Código de Defesa do Consumidor (Lei nº 8.078/1990, arts. 18 e 26) e a ABNT NBR 17170:2022 tratam dos prazos para a reclamação de vícios e das garantias dos sistemas da edificação. Para as não conformidades aparentes, recomenda-se que a reclamação à construtora seja formalizada por escrito, com protocolo, o quanto antes após a entrega. Esta nota tem caráter apenas orientativo e não constitui parecer jurídico. Para a defesa de direitos, recomenda-se a consulta a advogado.</div>
    <div class="enc"><h2>11. Encerramento</h2>
    <p>Este Laudo Técnico de Vistoria de Recebimento de Imóvel${ambs.some(a => a.fotoGeral) ? ', acompanhado do Anexo C – Fotos gerais,' : ''} foi elaborado pela ${esc(r.titulo)} ${esc(r.nome)}${r.art ? `, conforme a ART nº ${esc(r.art)}` : ''}. A responsável técnica permanece à disposição para quaisquer esclarecimentos.</p>
    <p class="dir">${esc(im.cidade || '__________')}, ${extenso(new Date().toISOString().slice(0, 10))}.</p>
    <div class="ass"><div class="linha"></div><b>${esc(r.nome)}</b><br>${esc(r.titulo)} · ${esc(r.crea)}</div></div>
  </section>`);

  if (ambs.some(a => a.fotoGeral)) s.push(`<section class="pg">${ref}<h2>Anexo C — Fotos gerais</h2>
    <p>Registro fotográfico geral de cada ambiente, na data da vistoria, para documentar as condições de entrega da unidade.</p>
    <div class="ff g">${ambs.filter(a => a.fotoGeral).map(a => `<figure><img src="${fotos[a.fotoGeral]}"><figcaption>${esc(a.sigla)} · ${esc(a.nome)}</figcaption></figure>`).join('')}</div></section>`);

  return s.join('');
}
