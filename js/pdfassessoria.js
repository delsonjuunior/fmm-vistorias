// Relatório da assessoria condominial em PDF, em linguagem simples, para o síndico e o conselho ou para os moradores.
// Recebe pronto o que paraCondominio() (assessoria.js) liberou. Aqui não se lê demanda, visita nem cliente: do aparelho saem só as fotos indicadas em R.
import { KIT as K } from './pdf.js';
import * as db from './db.js';
import { base, rtDe, fazer, porExtenso, cabecalho, folha } from './pdfproposta.js';
import { PRIOS, resumida } from './assessoria.js';
import { dataBR } from './gestao.js';
import { cheio } from './clientes.js';
import { plural } from './analise.js';

const { C, MM } = K, mai = t => String(t || '').replace(/^./, x => x.toUpperCase()), ponto = t => { t = String(t || '').trim(); return !t || /[.!?…]$/.test(t) ? t : `${t}.`; };
const p = (text, o = {}) => ({ text, style: 'p', ...o }), nota = (text, o = {}) => ({ text, style: 'nota', ...o });
const MAX_FEITO = 6;   // registros de andamento por demanda; os mais antigos já saíram em relatórios anteriores

async function montar(R, E) {
  const { rec, logo, M } = await base(E), { LARG, ESC, ALT } = M, rt = rtDe(E), sind = R.para === 'sind', LV = LARG - 42 * MM - 14, ct = [], sec = t => ct.push(K.h2(t));
  // título de seção junto do primeiro bloco dela: não sobra sozinho no fim da folha
  const comSec = (t, bloco) => ct.push(...(bloco.unbreakable ? [{ stack: [{ ...K.h2(t), headlineLevel: undefined }, { ...bloco, unbreakable: false }], unbreakable: true }] : [K.h2(t), bloco]));
  // subtítulo com uma tabela embaixo (e, se for o caso, o título da seção em cima): até 4 linhas ficam na mesma folha; acima disso, só não ficam sozinhos no pé
  const comTab = (t, n, tab, { topo = 0, tit = '' } = {}) => {
    const junto = n < 5; if (tit && !junto) ct.push({ ...K.h2(tit), headlineLevel: 3 });
    ct.push({ unbreakable: junto, stack: [...(tit && junto ? [{ ...K.h2(tit), headlineLevel: undefined }] : []), { text: t, style: 'h3', ...(junto ? {} : { headlineLevel: 2 }) }, tab], margin: [0, topo, 0, 0] });
  };
  const linhasDe = (t, larg) => Math.max(1, Math.ceil(String(t || '').length * 4.75 * ESC / larg)), altKv = l => l.reduce((a, [, v]) => a + linhasDe(typeof v === 'string' ? v : v.map(x => x.text || x).join(''), LV) * 12.9 * ESC * ALT + 8.5, 0);
  // etapa atual: seis traços e o texto. A cor sozinha não diz nada: o número da etapa vem escrito
  const barra = d => { const w = (52 * MM - 10) / 6; return { columns: [...(/acompanhamento/.test(d.agora) ? [] : [{ width: 52 * MM, canvas: Array.from({ length: 6 }, (_, i) => ({ type: 'rect', x: i * (w + 2), y: 4, w, h: 4, color: i < d.passo ? C.terra : C.bege2 })) }]), { width: '*', text: /acompanhamento/.test(d.agora) ? [{ text: 'Em acompanhamento', bold: true }, ', sem obra por enquanto. A equipe confere nas visitas se algo mudou.'] : [{ text: d.agora, bold: true }, ` desde ${dataBR(d.desde)} (etapa ${d.passo} de 6)`], fontSize: 9.6 }], columnGap: 8, margin: [0, 3, 0, 5] }; };
  const novo = d => ({ nova: 'nova neste relatório', mudou: 'mudou desde o último relatório' }[d.nova] || '');
  const cab = (d, extra) => ({ columns: [{ width: '*', stack: [{ text: [[d.cod, d.local].filter(cheio).join(' · '), ...(novo(d) ? [{ text: ` · ${novo(d)}`, bold: true, color: C.terra }] : [])], fontSize: 9, color: C.nota }, { text: d.titulo, font: 'Mont', bold: true, fontSize: 11.5 * ESC, color: C.titulo, lineHeight: 1.1, margin: [0, 1, 0, 0] }, ...(extra ? [extra] : [])] }, ...(d.prio ? [{ width: 'auto', margin: [0, 2, 0, 0], stack: [K.tag(`p${d.prio}`)] }] : [])], columnGap: 10 });
  // do segundo em diante, uma linha por cima separa do anterior
  const separa = (no, i) => (i ? { table: { widths: ['*'], body: [[no]] }, layout: { hLineWidth: j => (j ? 0 : 0.6), vLineWidth: () => 0, hLineColor: () => C.linha, paddingLeft: () => 0, paddingRight: () => 0, paddingTop: () => 8, paddingBottom: () => 0 }, margin: [0, 7, 0, 0] } : no);
  const ate = (t, vazio) => (t ? [dataBR(t), ...(t < R.h ? [{ text: '\npassou da data', bold: true, color: '#A32A1E', fontSize: 9 }] : [])] : vazio);
  const feitos = d => { const l = d.feito.slice(0, MAX_FEITO), n = d.feito.length - l.length; return l.map((x, i) => [i ? '' : 'O que já foi feito', `${dataBR(x.em)}: ${ponto(x.t)}${n && i === l.length - 1 ? ` Antes disso, ${plural(n, 'registro', 'registros')}.` : ''}`]); };
  const imagens = async (d, larg = LARG) => { const l = []; for (const f of d.fotos) { const b = await db.lerFoto(f.id); if (b) try { l.push({ im: await K.jpeg(b, 900, 0.75, { cantos: true, borda: true }), leg: f.leg }); } catch { /* foto que não abre fica de fora */ } } return K.blocoFotos(l, [[3, 44]], larg); };

  // ---------- começo: para quem é, e o recado do mês ----------
  ct.push(cabecalho(logo, 'RELATÓRIO DA ASSESSORIA', mai(R.mes), `situação em ${porExtenso(R.h)}`), { canvas: [{ type: 'rect', x: 0, y: 0, w: LARG, h: 2.4, color: C.terra }], margin: [0, 8, 0, 12] },
    { text: R.predio.nome, font: 'Mont', bold: true, fontSize: 19 * ESC, color: C.terra, lineHeight: 1.05, margin: [0, 0, 0, 3] },
    { text: [R.predio.endereco, sind ? (R.sindico ? `aos cuidados de ${R.sindico.nome}, ${R.sindico.papel.toLowerCase()}` : 'para o síndico e o conselho') : 'para os moradores'].filter(cheio).map(mai).join('. '), color: C.nota, margin: [0, 0, 0, 10] });
  if (cheio(R.texto)) ct.push({ table: { widths: ['*'], body: [[{ stack: [{ text: 'RECADO DO MÊS', style: 'lbl' }, ...R.texto.split(/\n+/).map(t => ({ text: t.trim(), margin: [0, 3, 0, 0] }))], fillColor: C.terraClaro }]] }, layout: { hLineWidth: () => 0, vLineWidth: i => (i ? 0 : 3), vLineColor: () => C.terra, paddingLeft: () => 12, paddingRight: () => 10, paddingTop: () => 8, paddingBottom: () => 8 }, margin: [0, 0, 0, 8] });

  // ---------- o que depende do condomínio ----------
  if (R.decidir.length) {
    const g = R.decidir.some(d => cheio(d.gasto)), todas = sind && R.decidir.every(d => d.passo === 4);
    sec(todas ? 'Precisa da sua decisão' : 'Depende do condomínio');
    ct.push(K.tabela(['*', 24 * MM, ...(g ? [44 * MM] : [])], [[K.th('O que falta'), K.th('Até'), ...(g ? [K.th('Previsão de gasto')] : [])], ...R.decidir.map(d => [{ stack: [{ text: d.titulo, bold: true }, { text: [mai(ponto(d.falta || d.prox || d.agora)), { text: ` ${mai(d.com)} (${d.cod}).`, color: C.nota }] }] }, { text: ate(d.ate, 'a combinar') }, ...(g ? [d.gasto || 'a definir'] : [])])]));
  }

  // ---------- como está o prédio ----------
  const n = [[R.prios[1], 'agir primeiro'], [R.prios[2], 'orçar neste ano'], [R.prios[3], 'planejar'], [R.acomp, 'só acompanhar'], [R.nFim, R.nFim === 1 ? 'concluída' : 'concluídas'], [R.adiadas.length, R.adiadas.length === 1 ? 'adiada' : 'adiadas']];
  comSec('Como está o prédio', { unbreakable: true, stack: [{ columns: n.map(([v, t], i) => K.card(v, t, !i && v > 0)), columnGap: 5, margin: [0, 0, 0, 6] }, nota([1, 2, 3].flatMap((k, i) => [{ text: `${i ? ' ' : ''}${PRIOS[k][0]}: `, bold: true }, PRIOS[k][1].replace(/^./, x => x.toLowerCase())]), { margin: [0, 0, 0, 8] })] });
  const obra = R.abertas.filter(d => d.agora === 'Em obra');
  const comEla = d => mai(d.com.replace(/^com (a |o )?/, ''));
  if (obra.length) comTab('Em obra', obra.length, K.tabela(['*', 52 * MM, 26 * MM], [[K.th('Serviço'), K.th('Com quem está'), K.th('Previsão')], ...obra.map(d => [{ text: d.titulo }, comEla(d), { text: ate(d.ate, 'a definir') }])]));
  if (R.datas.length) comTab('Próximas datas', R.datas.length, K.tabela([26 * MM, '*'], R.datas.map(x => [{ text: dataBR(x.d), bold: true }, x.t]), { semCab: true }));

  // ---------- demandas abertas: por extenso as novas, as que mudaram e as de risco; as outras, a partir do segundo relatório, em uma tabela ----------
  const separar = l => { const b = R.curto ? l.filter(resumida) : []; return [l.filter(d => !b.includes(d)), b]; }, [inteiras, iguais] = separar(R.abertas), nomeLinha = (d, ...mais) => ({ stack: [{ text: d.titulo, bold: true }, { text: [d.cod, ...mais].filter(Boolean).join(' · '), fontSize: 9, color: C.nota }] });
  const titAb = `Demandas em andamento (${R.abertas.length})`;
  if (!R.abertas.length) comSec('Demandas em andamento', p('Nenhuma demanda em andamento neste momento.'));
  for (const [i, d] of inteiras.entries()) {
    const kv = [['O que é', ponto(d.oque)], ['Por que fazer', ponto(d.porque)], ['Próximo passo', ponto(d.prox)], ['Previsão de gasto', d.gasto], ['Com quem está', `${mai(d.com)}${d.ate ? `, até ${dataBR(d.ate)}${d.ate < R.h ? ' (passou da data)' : ''}` : ''}.${d.falta ? ` Falta ${d.falta.replace(/^./, x => x.toLowerCase()).replace(/\.+$/, '')}.` : ''}`], ...feitos(d)].filter(x => cheio(x[1])), fs = await imagens(d), alto = 46 + altKv(kv);
    const topo = { stack: [separa(cab(d), i), barra(d), K.kv(kv)], unbreakable: alto < 480 };
    // a primeira linha de fotos acompanha o texto quando o bloco inteiro ainda é pequeno
    const bloco = fs.length && alto < 300 ? { stack: [...topo.stack, { ...fs[0], unbreakable: false }], unbreakable: true } : topo;
    if (i) ct.push(bloco); else comSec(titAb, bloco); ct.push(...fs.slice(bloco === topo ? 0 : 1));
  }
  if (iguais.length) {
    comTab(`Sem mudança desde o relatório de ${dataBR(R.ant)}`, iguais.length, K.tabela(['*', 44 * MM, 44 * MM], [[K.th('Demanda'), K.th('Situação'), K.th('Com quem está')], ...iguais.map(d => [nomeLinha(d, d.local, d.prio && `prioridade ${d.prio}`), d.agora, { text: [comEla(d), ...(d.ate ? ['\naté ', ate(d.ate)].flat() : [])] }])]), inteiras.length ? { topo: 12 } : { tit: titAb });
    ct.push(nota('A explicação de cada uma está nos relatórios anteriores.', { margin: [0, 0, 0, 6] }));
  }

  // ---------- concluídas e adiadas ----------
  if (R.fim.length) {
    const [novas, antes] = separar(R.fim);
    for (const [i, d] of novas.entries()) {
      const f = d.fim, fs = R.primeiro || d.nova ? await imagens(d) : [], dados = [`Conferida em ${dataBR(f.em)}`, f.garantia && `garantia até ${dataBR(f.garantia)}`, cheio(f.art) && `ART da obra: ${f.art}`].filter(Boolean).join(' · ');
      const bloco = [separa(cab({ ...d, prio: 0 }, { stack: [...(cheio(f.res) ? [{ text: ponto(f.res), margin: [0, 2, 0, 0] }] : []), { text: dados, fontSize: 9.5, color: C.nota, margin: [0, 1, 0, 6] }] }), i)];
      const b = { stack: fs.length ? [...bloco, { ...fs[0], unbreakable: false }] : bloco, unbreakable: true }; if (i) ct.push(b); else comSec('Concluídas', b); ct.push(...fs.slice(1));
    }
    if (antes.length) comTab(`Já concluídas no relatório de ${dataBR(R.ant)}`, antes.length, K.tabela(['*', 30 * MM, 30 * MM], [[K.th('Demanda'), K.th('Conferida em'), K.th('Garantia até')], ...antes.map(d => [nomeLinha(d, d.local, cheio(d.fim.art) && `ART da obra: ${d.fim.art}`), dataBR(d.fim.em), d.fim.garantia ? dataBR(d.fim.garantia) : '–'])]), novas.length ? { topo: 12 } : { tit: 'Concluídas' });
    if (R.nFim > R.fim.length) ct.push(nota(`${plural(R.nFim - R.fim.length, 'outra foi concluída', 'outras foram concluídas')} há mais de um ano.`, { margin: [0, 6, 0, 0] }));
  }
  if (R.adiadas.length) { const g = R.adiadas.some(d => cheio(d.gasto)); sec('Adiadas, e por quê'); ct.push(K.tabela([46 * MM, '*', ...(g ? [34 * MM] : []), 24 * MM], [[K.th('Demanda'), K.th('Motivo'), ...(g ? [K.th('Previsão de gasto')] : []), K.th('Rever em')], ...R.adiadas.map(d => [nomeLinha(d, d.prio && `prioridade ${d.prio}`), ponto(d.motivo) || 'Sem motivo registrado.', ...(g ? [d.gasto || 'a definir'] : []), d.ate ? dataBR(d.ate) : 'a combinar'])])); }

  // ---------- visita, vencimentos e laudos ----------
  if (R.visitas.length) {
    for (const [i, v] of R.visitas.entries()) { const b = { unbreakable: v.resumo.length < 1500, stack: [{ text: `Visita de ${dataBR(v.em)}`, style: 'h3', margin: [0, 2, 0, 3] }, ...(v.resumo || `${plural(v.vistos, 'ponto verificado', 'pontos verificados')}: ${v.ok} em ordem e ${v.at} com atenção.`).split(/\n+/).map(t => p(t.trim())), ...(v.dems.length ? [p(`O que apareceu na visita e está neste relatório: ${v.dems.map(d => `${d.titulo} (${d.cod})`).join('; ')}.`)] : [])] }; if (i) ct.push(b); else comSec(R.visitas.length > 1 ? 'Visitas técnicas' : 'Visita técnica', b); }
  }
  if (R.venc.length) {
    const sit = d => (d.dias === null ? { text: d.ped ? `pedido em ${dataBR(d.ped)}` : 'pedido', color: C.nota } : d.dias < 0 ? { text: `vencido há ${plural(-d.dias, 'dia', 'dias')}`, bold: true, color: '#A32A1E' } : d.dias === 0 ? { text: 'vence hoje', bold: true, color: '#A32A1E' } : d.dias <= 60 ? { text: `vence em ${plural(d.dias, 'dia', 'dias')}`, bold: true } : 'em dia');
    sec('Vencimentos dos documentos'); ct.push(K.tabela(['*', 28 * MM, 42 * MM], [[K.th('Documento'), K.th('Validade'), K.th('Situação')], ...R.venc.map(d => [d.t, d.val ? dataBR(d.val) : 'não recebido', sit(d)])]));
  }
  if (R.laudos.length) { sec('Laudos e relatórios já entregues'); ct.push(K.tabela(['*', 28 * MM], R.laudos.map(l => [l.t, dataBR(l.em)]), { semCab: true })); }

  // ---------- fim ----------
  const quando = new Date(R.em), hora = `${String(quando.getHours()).padStart(2, '0')}:${String(quando.getMinutes()).padStart(2, '0')}`;
  ct.push({ unbreakable: true, stack: [...(R.regras.length ? [{ ...K.h2('Como funciona a assessoria'), headlineLevel: undefined }, K.ul(R.regras)] : [{ text: ' ' }]),
    { table: { widths: ['*'], body: [[{ stack: [{ text: 'RESPONSABILIDADE TÉCNICA', style: 'lbl' }, { text: rt?.nome || E.nome, bold: true, margin: [0, 3, 0, 0] }, { text: [rt?.titulo, rt?.crea, rt ? E.nome : ''].filter(cheio).join(' · ') }, ...(cheio(R.art) ? [{ text: `ART do contrato: ${R.art}` }] : []), nota(`Situação em ${dataBR(R.h)}, às ${hora}. Depois disso, as demandas podem ter mudado.`, { margin: [0, 4, 0, 0] })], fillColor: C.off }]] }, layout: { hLineWidth: () => 0.6, vLineWidth: () => 0.6, hLineColor: () => C.linha, vLineColor: () => C.linha, paddingLeft: () => 12, paddingRight: () => 10, paddingTop: () => 8, paddingBottom: () => 8 }, margin: [0, 8, 0, 0] }] });
  // título perto do pé da folha passa para a seguinte: abaixo dele cabem ao menos o cabeçalho e a primeira linha da tabela. 1: título; 2: subtítulo; 3: título com subtítulo embaixo
  const noPe = no => (no.startPosition?.verticalRatio ?? 0) > ({ 1: 0.84, 2: 0.87, 3: 0.8 }[no.headlineLevel] ?? 9);
  return fazer({ ...folha(E, M, `Relatório da assessoria – ${R.predio.nome} – ${R.mes}`), pageBreakBefore: noPe, content: ct }, rec);
}
export const gerarRelatorio = K.naFila(montar);
