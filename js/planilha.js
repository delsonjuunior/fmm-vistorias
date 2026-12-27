// Arquivos que acompanham o laudo: planilha de acompanhamento das não conformidades (.xlsx) e fotos numeradas (.zip).
import { criarZip } from './zip.js';
import { numerarNCs, nomeAmb, fotoLaudo, plantas, prefixo, ambientesOrdenados, palavra, Palavra } from './laudo.js';
import { fotosGerais } from './fotosgerais.js';
import { acharItem, grupoDoItem } from './roteiro.js';
import { acharAnom } from './roteiro-cautelar.js';
import { ehInsp, ehInv, ehCompra, comPrioridade, planoDeAcao, limiteDe, nomeSis, nomeOrigem, nomeNatureza, codTratamentos, codEnsaio } from './analise.js';
import { comVisita, dataRef, medidasRev, modo, resultados, nomeRes } from './revisao.js';
import { minuscula } from './catalogo.js';
import { textoPrazo, ehAuto } from './roteiro-inspecao.js';
import { SITUACAO_HIP } from './roteiro-investigacao.js';
import { ensaio } from './ensaios.js';
import { QUANDO } from './roteiro-compra.js';
import { nomePorte, custoDe, textoCusto } from './compra.js';
import { ehPar, temVistoria, fotosCaps } from './parecer.js';
import { ehLoc, ehSaida, comEntradaFora } from './roteiro-locacao.js';
import { listasEntrega, nomeMud, tipoMud, textoAut } from './locacao.js';
import * as cfg from './config.js';

const dataBR = d => (d ? d.split('-').reverse().join('/') : '');
const limpo = s => String(s ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '');   // caracteres que o Excel não aceita
const xml = s => limpo(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const nomeArq = (s, max = 60) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, max);
const col = i => String.fromCharCode(65 + i);   // até 26 colunas
const ordenadas = v => { const nums = numerarNCs(v); return { nums, ncs: [...v.ncs].sort((a, b) => parseInt(nums[a.id].slice(3), 10) - parseInt(nums[b.id].slice(3), 10)) }; };

// nome de cada foto: o mesmo no .zip e na coluna "Fotos" da planilha
// par de foto normal e térmica: dois arquivos, o segundo com "_termica" no nome
const comTermica = (nome, f) => [{ f, nome }, ...(f.term ? [{ f: f.term, nome: nome.replace(/(\.\w+)$/, '_termica$1') }] : [])];
const nomesFotos = (n, num, S = false) => [...n.fotos.flatMap((f, i) => comTermica(`${num}_${S && !n.novaRev ? 'entrada' : 'foto'}${i + 1}.jpg`, f)), ...(n.rev?.fotos || []).flatMap((f, i) => comTermica(`${num}_${S ? 'saida' : 'revistoria'}${i + 1}.jpg`, f))];

// opções da coluna "Situação". Na cautelar, só existe depois de uma nova vistoria: é a comparação com a anterior
const situacoes = v => (ehLoc(v) ? ['Pendente', 'Em reparo', 'Reparada', 'Aceita como está'] : v.tipoLaudo === 'cautelar' ? Object.values(resultados(v)).map(t => t[0]) : ['Pendente', 'Em reparo', ...Object.entries(resultados({ tipoLaudo: v.tipoLaudo })).filter(([k]) => k !== 'x').map(([, t]) => t[0])]);

// data no formato do Excel (número de dias), a partir de 'aaaa-mm-dd'
const dataExcel = iso => { const [a, m, d] = String(iso).slice(0, 10).split('-').map(Number); return Math.round(Date.UTC(a, m - 1, d) / 864e5) + 25569; };

export async function planilhaNCs(v) {
  const insp = ehInsp(v), inv = ehInv(v), compra = ehCompra(v), par = ehPar(v), loc = ehLoc(v), S = ehSaida(v), cmpLoc = S || comEntradaFora(v), caut = v.tipoLaudo === 'cautelar', via = caut && v.cautelar?.objeto === 'viario', E = cfg.ler(), { nums, ncs: naOrdem } = ordenadas(v);
  const prio = inv && comPrioridade(v), plano = insp || compra || prio ? planoDeAcao(v, true) : [], ncs = plano.length ? plano.map(x => x.n) : naOrdem, pl = n => plano.find(x => x.n === n);   // a inspeção, a compra e a investigação com prioridade seguem a ordem do plano de ação
  const acompanha = !caut && !(par && v.parecer.doc !== 'rel') && !(loc && v.loc.fase !== 'sai');   // no parecer, só o relatório acompanha serviço em andamento; na locação, só a saída
  const rv = comVisita(v), temSit = acompanha || (caut && rv), SIT = situacoes(v), vazia = caut ? nomeRes(v, 'x') : 'Pendente';
  // na investigação com medição nova, a ficha mostra a comparação nas observações; a situação do reparo continua com quem acompanha
  // na locação, o que já existia e o desgaste do uso saem em branco: quem combina o reparo são as partes
  const sit = n => { if (loc) { const k = cmpLoc ? tipoMud(v, n) : 'dano'; return k === 'rep' ? 'Reparada' : ['ja', 'desg', 'nv'].includes(k) ? '' : 'Pendente'; } const s = rv && !n.novaRev ? n.rev?.s : ''; return !s || s === 'x' || (inv && modo(v) === 'cmp' && s !== 'c') ? (caut && n.novaRev ? 'Nova' : vazia) : inv && modo(v) === 'cmp' ? 'Resolvida' : nomeRes(v, s); };
  if (caut && rv) SIT.push('Nova');
  const obs = n => [rv && n.novaRev && !caut && !loc ? `Nova na revisão ${v.revistoria?.rev || v.revisao}.` : '', rv && inv && modo(v) === 'cmp' && n.rev?.s ? `${nomeRes(v, n.rev.s)}.` : '', n.rev?.obs || ''].filter(Boolean).join(' ');
  const agora = (k, r) => n => (rv && n.rev?.[r]) || '', mudou = ['abertura', 'medida2', 'area', 'medida'].filter(k => rv && ncs.some(n => medidasRev(n).some(m => m.k === k && n.rev?.[m.r])));
  const colsMed = [['abertura', 'ab', 'Abertura agora (mm)'], ['medida2', 'ext', 'Extensão agora (m)'], ['area', 'ar', 'Área agora (m²)'], ['medida', 'med', 'Medido agora']].filter(x => mudou.includes(x[0])).map(([k, r, t]) => [t, 11, agora(k, r), 5]);
  const med = n => (n.medida ? `${n.medida} ${n.unidade || ''}`.trim() : '');
  const base = [
    ['Nº', 8, n => nums[n.id], 5], [via ? 'Trecho' : 'Ambiente', 24, n => nomeAmb(v, v.ambientes.find(a => a.id === n.ambId))], [caut ? 'Elemento' : 'Sistema', 22, n => grupoDoItem(n.itemId)?.nome || acharItem(n.itemId)?.grupo || ''],
    [caut ? 'Anomalia' : 'Não conformidade', 32, n => n.titulo], ['Descrição', 48, n => n.descricao]];
  const fotos = ['Fotos', 24, n => nomesFotos(n, nums[n.id], S).map(x => x.nome).join('\n')];
  const acomp = (prazo = () => '') => [...colsMed, ['Situação', 17, sit, 6], ['Responsável pelo reparo', 24, () => '', 6], ['Prazo', 13, prazo, 7], ['Concluído em', 13, () => '', 7], ['Observações', 34, obs, 6]];
  const causasDe = n => v.invest.hip.filter(h => h.st !== 'desc' && h.ncs.includes(n.id)), une = l => l.filter(Boolean).join('\n');
  const gut = ['GUT', 7, n => pl(n).gut || '', 5], prazoS = ['Prazo sugerido', 13, n => (pl(n).prazo === '' ? '' : textoPrazo(pl(n).prazo)), 5], ate = n => (l => (l && !pl(n).fim ? dataExcel(l.d) : ''))(limiteDe(v, n));
  const cols = insp ? [['Nº', 8, n => nums[n.id], 5], ['Prioridade', 11, n => pl(n).p || 'a definir', 5], gut, ['Local', 24, n => nomeAmb(v, pl(n).amb)], ['Sistema', 20, nomeSis], ['Anomalia ou falha', 32, n => n.titulo], ['Descrição', 46, n => n.descricao], ['Origem', 20, n => nomeOrigem(n.tec?.origem)],
      ['Medida imediata', 30, n => n.tec?.imed || ''], ['Tratamento', 36, n => une([...codTratamentos(v, n.tec?.trs).map(x => `${x.cod} ${x.t.t}`), n.tec?.rec])], ['Ensaio ou avaliação', 28, n => une((n.tec?.ens || []).map(k => ensaio(k)?.t))], prazoS, fotos, ...acomp(ate)]
    : inv ? [['Nº', 8, n => nums[n.id], 5], ...(prio ? [['Prioridade', 11, n => pl(n).p || 'a definir', 5], gut] : []), ['Local', 24, n => nomeAmb(v, v.ambientes.find(a => a.id === n.ambId))], ['Tema', 20, n => grupoDoItem(n.itemId)?.nome || ''], ['Manifestação', 32, n => n.titulo], ['Descrição', 46, n => n.descricao], ['Consequência', 34, n => n.tec?.conseq || ''],
      ['Causa', 34, n => une(causasDe(n).map(h => h.t))], ['Situação da causa', 15, n => une(causasDe(n).map(h => SITUACAO_HIP[h.st]?.[0])), 5], ['Origem e natureza', 24, n => une(causasDe(n).map(h => [nomeOrigem(h.o), minuscula(nomeNatureza(h.nt))].filter(Boolean).join(', ')))], ['Medida imediata', 30, n => n.tec?.imed || ''], ...(prio ? [prazoS] : []), fotos, ...(prio ? acomp(ate) : acomp())]
    : compra ? [['Nº', 8, n => nums[n.id], 5], ['Prioridade', 11, n => pl(n).p || 'a definir', 5], ['Quando resolver', 18, n => QUANDO[pl(n).p]?.[0] || '', 5], ['Local', 28, n => [nomeAmb(v, pl(n).amb), n.local].filter(Boolean).join(': ')], ['Sistema', 20, nomeSis], ['Ocorrência', 32, n => n.titulo], ['Descrição', 46, n => n.descricao],
      ['Medida imediata', 30, n => n.tec?.imed || ''], ['Serviço recomendado', 36, n => une([...codTratamentos(v, n.tec?.trs).map(x => `${x.cod} ${x.t.t}`), n.tec?.rec])], ['Tamanho do serviço', 18, nomePorte, 5], ...(ncs.some(custoDe) ? [['Faixa de custo', 20, n => textoCusto(custoDe(n)), 5]] : []), fotos, ...acomp()]
    : loc ? [['Nº', 8, n => nums[n.id], 5], ['Local', 30, n => [nomeAmb(v, v.ambientes.find(a => a.id === n.ambId)), n.local].filter(Boolean).join(': ')], ['Ocorrência', 32, n => n.titulo], ['Descrição', 44, n => n.descricao], ...(ncs.some(med) ? [['Medido', 11, med, 5]] : []),
      ...(cmpLoc ? [['Tipo de mudança', 22, n => nomeMud(v, n) || 'a definir'], ['Autorização', 26, n => textoAut(n)]] : []), ...(S ? [['Comparação com a entrada', 20, n => (n.novaRev ? 'Nova' : nomeRes(v, n.rev?.s) || 'a definir'), 5]] : []), fotos, ...(acompanha ? acomp() : [])]
    : par ? [['Nº', 8, n => nums[n.id], 5], ['Constatação', 34, n => n.titulo], ['Local', 30, n => n.local], ['Descrição', 56, n => n.descricao], ...(ncs.some(med) ? [['Medido', 11, med, 5]] : []), fotos, ...(acompanha ? acomp() : [])]
    : caut ? [...base, ['Tipo', 20, n => acharAnom(v.cautelar.objeto, n.anom)?.t || ''], ['Abertura (mm)', 11, n => n.abertura || '', 5], ['Extensão (m)', 11, n => n.medida2 || '', 5], ...colsMed, fotos, ...(rv ? [['Situação', 17, sit, 6]] : []), ['Observações', 34, obs]]
    : [...base, ['Requisito de referência', 34, n => n.requisito], ['Medido', 11, med, 5], ['Destaque', 13, n => (n.destaque === 'seg' ? 'SEGURANÇA' : n.destaque === 'uso' ? 'USO' : ''), 5],
      fotos, ...acomp()];
  const cs = i => cols.findIndex(c => c[0] === i), ult = col(cols.length - 1), L0 = 7, Lf = L0 + ncs.length;
  const im = v.imovel, local = [par && v.parecer.assunto, im.empreendimento, im.unidade, im.endereco, im.cidade].filter(Boolean).join(' · '), dia = par && !temVistoria(v) ? '' : dataBR(dataRef(v));
  const cel = (ref, txt, st) => (typeof txt === 'number' ? `<c r="${ref}" s="${st}"><v>${txt}</v></c>` : txt === '' || txt == null ? `<c r="${ref}" s="${st}"/>` : `<c r="${ref}" s="${st}" t="inlineStr"><is><t xml:space="preserve">${xml(txt)}</t></is></c>`);
  const lin = (r, cs_, alt) => `<row r="${r}"${alt ? ` ht="${alt}" customHeight="1"` : ''}>${cs_.join('')}</row>`;
  const linhas = [
    lin(1, [cel('A1', insp ? `Plano de ação da ${ehAuto(v) ? 'autovistoria' : 'inspeção'} predial` : inv ? 'Relação de manifestações patológicas' : compra ? 'Lista de reparos' : par ? 'Relação de constatações' : loc ? 'Relação de ocorrências' : caut ? 'Relação de anomalias' : 'Plano de acompanhamento das não conformidades', 1)], 26),
    lin(2, [cel('A2', `${Palavra(v)} nº ${v.numero} · revisão ${v.revisao}${dia ? ` · vistoria de ${S ? 'saída, em ' : ''}${dia}` : ''}${S ? ` · entrada em ${dataBR(v.loc.ent.data) || 'data não informada'}` : ''}`, 2)]),
    lin(3, [cel('A3', local || 'Imóvel não informado', 2)]),
    lin(4, [cel('A4', `Elaborado por ${E.nome}. Planilha de apoio: não substitui o ${palavra(v)}, que é o documento técnico assinado.`, 3)]),
  ];
  if (temSit) {   // contagem que muda sozinha quando a coluna "Situação" é atualizada
    const S = col(cs('Situação')), cont = s => ncs.filter(n => sit(n) === s).length, c = [];
    const largas = cols.map((x, i) => [x[1], i]).filter(x => x[0] >= 17).map(x => x[1]);   // nas colunas em que o texto cabe
    SIT.slice(0, largas.length).forEach((s, i) => { c.push(`<c r="${col(largas[i])}5" s="8" t="str"><f>"${s}: "&amp;COUNTIF($${S}$${L0 + 1}:$${S}$${Math.max(Lf, L0 + 1)},"${s}")</f><v>${s}: ${cont(s)}</v></c>`); });
    linhas.push(lin(5, c, 30));
  }
  linhas.push(lin(L0, cols.map((c, i) => cel(`${col(i)}${L0}`, c[0], 4)), 30));
  ncs.forEach((n, k) => {
    const r = L0 + 1 + k, tx = cols.map(c => c[2](n));
    const nl = Math.max(1, ...tx.map((t, i) => String(t || '').split('\n').reduce((s, p) => s + Math.max(1, Math.ceil(p.length * 1.12 / cols[i][1])), 0)));
    linhas.push(lin(r, tx.map((t, i) => cel(`${col(i)}${r}`, t, cols[i][3] ?? 9)), Math.min(400, Math.max(30, nl * 14 + 6))));
  });
  const listaSit = S => `<dataValidation type="list" allowBlank="1" showErrorMessage="1" sqref="${S}${L0 + 1}:${S}${Lf}"><formula1>"${SIT.join(',')}"</formula1></dataValidation>`;
  const val = caut ? (rv && ncs.length ? `<dataValidations count="1">${listaSit(col(cs('Situação')))}</dataValidations>` : '') : ncs.length && acompanha ? (() => { const S = col(cs('Situação')), P = col(cs('Prazo')), C = col(cs('Concluído em')); return `<dataValidations count="2">${listaSit(S)}<dataValidation type="date" operator="greaterThan" allowBlank="1" showErrorMessage="1" errorTitle="Data" error="Digite uma data, como 15/03/2027." sqref="${P}${L0 + 1}:${C}${Lf}"><formula1>36526</formula1></dataValidation></dataValidations>`; })() : '';
  const aba = insp ? 'Plano de ação' : inv ? 'Manifestações' : compra ? 'Reparos' : par ? 'Constatações' : loc ? 'Ocorrências' : caut ? 'Anomalias' : 'Acompanhamento', abaR = /[^A-Za-z0-9]/.test(aba) ? `'${aba}'` : aba;
  const cab = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main', REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', PK = 'http://schemas.openxmlformats.org/package/2006';
  const folha = `${cab}<worksheet xmlns="${NS}"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="A1:${ult}${Math.max(Lf, L0)}"/><sheetViews><sheetView showGridLines="0" workbookViewId="0"><pane ySplit="${L0}" topLeftCell="A${L0 + 1}" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A${L0 + 1}" sqref="A${L0 + 1}"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols>${cols.map((c, i) => `<col min="${i + 1}" max="${i + 1}" width="${c[1]}" customWidth="1"/>`).join('')}</cols><sheetData>${linhas.join('')}</sheetData><autoFilter ref="A${L0}:${ult}${Math.max(Lf, L0)}"/>${val}<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/><headerFooter><oddFooter>&amp;L${Palavra(v)} ${xml(v.numero).replace(/&amp;/g, '&amp;&amp;')} ${xml(v.revisao)}&amp;RPágina &amp;P de &amp;N</oddFooter></headerFooter></worksheet>`;
  const cor = 'FF' + String(E.cor || '#B15C34').replace('#', '').toUpperCase(), borda = '<left style="thin"><color rgb="FFE6DCCF"/></left><right style="thin"><color rgb="FFE6DCCF"/></right><top style="thin"><color rgb="FFE6DCCF"/></top><bottom style="thin"><color rgb="FFE6DCCF"/></bottom><diagonal/>';
  const al = (h, w = 1) => `<alignment horizontal="${h}" vertical="top"${w ? ' wrapText="1"' : ''}/>`;
  const xf = (font, fill, b, fmt, a) => `<xf numFmtId="${fmt}" fontId="${font}" fillId="${fill}" borderId="${b}" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">${a}</xf>`;
  const estilos = `${cab}<styleSheet xmlns="${NS}"><fonts count="5"><font><sz val="10"/><color rgb="FF3A2E29"/><name val="Calibri"/></font><font><b/><sz val="16"/><color rgb="${cor}"/><name val="Calibri"/></font><font><sz val="11"/><color rgb="FF3A2E29"/><name val="Calibri"/></font><font><i/><sz val="9"/><color rgb="FF8A7F78"/><name val="Calibri"/></font><font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts>`
    + `<fills count="5"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="${cor}"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFF9EC"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF8F4EE"/><bgColor indexed="64"/></patternFill></fill></fills>`
    + `<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border>${borda}</border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="10">`
    + [xf(0, 0, 0, 0, al('left', 0)), xf(1, 0, 0, 0, al('left', 0)), xf(2, 0, 0, 0, al('left', 0)), xf(3, 0, 0, 0, al('left', 0)), xf(4, 2, 1, 0, '<alignment horizontal="center" vertical="center" wrapText="1"/>'), xf(0, 0, 1, 0, al('center')), xf(0, 3, 1, 0, al('left')), xf(0, 3, 1, 14, al('center')), xf(0, 4, 1, 0, '<alignment horizontal="center" vertical="center" wrapText="1"/>'), xf(0, 0, 1, 0, al('left'))].join('')
    + '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
  return criarZip([
    { nome: '[Content_Types].xml', dados: `${cab}<Types xmlns="${PK}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>` },
    { nome: '_rels/.rels', dados: `${cab}<Relationships xmlns="${PK}/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>` },
    { nome: 'xl/workbook.xml', dados: `${cab}<workbook xmlns="${NS}" xmlns:r="${REL}"><sheets><sheet name="${aba}" sheetId="1" r:id="rId1"/></sheets><definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">${abaR}!$A$${L0}:$${ult}$${Math.max(Lf, L0)}</definedName><definedName name="_xlnm.Print_Titles" localSheetId="0">${abaR}!$${L0}:$${L0}</definedName></definedNames><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>` },
    { nome: 'xl/_rels/workbook.xml.rels', dados: `${cab}<Relationships xmlns="${PK}/relationships"><Relationship Id="rId1" Type="${REL}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${REL}/styles" Target="styles.xml"/></Relationships>` },
    { nome: 'xl/worksheets/sheet1.xml', dados: folha }, { nome: 'xl/styles.xml', dados: estilos },
  ], 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
}

// Fotos como saem no laudo (com marcações e enquadramento), numeradas pela não conformidade, mais fotos gerais e croquis.
export async function zipFotos(v, lerFoto) {
  const { nums, ncs } = ordenadas(v), arq = [], usados = new Set();
  const por = async (nome, id) => { const b = id && await lerFoto(id); if (!b) return; let n = nome, k = 2; while (usados.has(n)) n = nome.replace(/(\.\w+)$/, `_${k++}$1`); usados.add(n); arq.push({ nome: n, dados: b }); }, foto = async (nome, f) => { for (const x of comTermica(nome, f)) await por(x.nome, fotoLaudo(x.f)); };
  for (const [i, f] of fotosCaps(v).entries()) await foto(`Capitulos/Foto_${String(i + 1).padStart(2, '0')}${f.leg ? `_${nomeArq(f.leg)}` : ''}.jpg`, f);   // o número é o mesmo do documento
  const pasta = { AN: 'Anomalias', MP: 'Manifestacoes', OC: 'Ocorrencias', CT: 'Constatacoes' }[prefixo(v)] || 'Nao_conformidades';
  const S = ehSaida(v); for (const n of ncs) for (const x of nomesFotos(n, nums[n.id], S)) await por(`${pasta}/${x.nome}`, fotoLaudo(x.f));
  for (const [i, e] of (v.invest?.ens || []).entries()) for (const [k, f] of e.fotos.entries()) await foto(`Ensaios/${codEnsaio(i)}_foto${k + 1}.jpg`, f);
  let k = 0;
  for (const a of ambientesOrdenados(v)) {
    const l = fotosGerais(a), le = (S && a.ent?.fotos) || []; if (l.length || le.length) k++;
    for (const [pasta2, q] of [['Ambientes', l], ['Ambientes_na_entrada', le]]) for (const [i, f] of q.entries()) await foto(`${pasta2}/${String(k).padStart(2, '0')}_${nomeArq(nomeAmb(v, a))}${q.length > 1 ? `_${i + 1}` : ''}${f.leg ? `_${nomeArq(f.leg)}` : ''}.jpg`, f);
  }
  for (const x of listasEntrega(v)) for (const [i, f] of (x.pega(v) || []).entries()) await foto(`Chaves_e_medidores/${nomeArq(x.t)}${S ? (x.antes ? '_entrada' : '_saida') : ''}_${i + 1}.jpg`, f);
  for (const [i, f] of (v.fotosImovel || []).entries()) await foto(`Imovel/${String(i + 1).padStart(2, '0')}${f.leg ? `_${nomeArq(f.leg)}` : ''}.jpg`, f);
  for (const [i, f] of (v.fotosObra || []).entries()) await foto(`Obra_vizinha/${String(i + 1).padStart(2, '0')}${f.leg ? `_${nomeArq(f.leg)}` : ''}.jpg`, f);
  for (const p of plantas(v)) { const b = await lerFoto(p.planta.id); if (b) await por(`Croqui/${nomeArq(p.nome) || 'planta_geral'}.${/png/.test(b.type) ? 'png' : 'jpg'}`, p.planta.id); }
  return arq.length ? { blob: await criarZip(arq), n: arq.length } : null;
}
