// Proposta técnica e comercial completa em PDF: capa e capítulos, do objetivo do trabalho ao aceite.
// Usa as cores, o logo e as margens da empresa. Os textos vêm de propostas.js, e os recursos com fotos, de recursos.js.
import { revistoriaTexto } from './propextra.js';
import { KIT as K, formatarDoc } from './pdf.js';
import * as cfg from './config.js';
import * as db from './db.js';
import * as T from './propostas.js';
import { recursosDaProposta } from './recursos.js';
import { base, fazer, folha, porExtenso, rtDe, linhaAss, assinado, comTit } from './pdfproposta.js';
import { brl, extenso, dataBR, entre, tipoServ, precos, hojeISO, n1 } from './gestao.js';
import { nomeCli, nomeEd, papelTxt, cheio } from './clientes.js';
import { plural } from './analise.js';

const { C, MM, W, H } = K;
const foto = async (id, max = 1100) => { const b = id && await db.lerFoto(id); return b ? K.jpeg(b, max, 0.8) : null; };
// "Assunto: texto" em duas partes. Sem os dois-pontos perto do começo, é só texto
const emDuas = l => { const m = l.match(/^([^:.]{2,60}):\s+(.+)$/s); return m ? [m[1].trim(), m[2].trim().replace(/^./, x => x.toUpperCase())] : ['', l]; };

async function montar(s, c, ed, { previa = false, word = false } = {}) {
  const E = cfg.ler(), P = precos(E), rt = rtDe(E), { rec, logo, M } = await base(E), { LARG, ESC, ML, L } = M, t = tipoServ(s.tipo), pr = s.prop || {}, tx = k => T.textoDe(E, s, k), li = k => T.linhas(tx(k)), em = s.propEm || hojeISO();
  const nome = cheio(s.titulo) ? s.titulo : t.t, resp = (c?.contatos || []).find(k => k.faz?.includes('aprova') && cheio(k.nome)) || (c?.perfil === 'pessoa' ? null : (c?.contatos || []).find(k => cheio(k.nome))), pessoa = c?.perfil === 'pessoa', fem = /engenheira|arquiteta|tecnóloga|técnica/i.test(rt?.titulo || '');
  const ops = T.formasDe(s, P), comp = T.compDe(E, s).filter(x => cheio(x.t)), soma = T.somaComp(comp), abate = comp.some(x => x.k === 'abat'), recs = recursosDaProposta(E, s), doc = formatarDoc(c?.doc), ass = await assinado(E, pr.assina && !previa);
  let n = 0, m = 0; const sec = tit => { m = 0; return K.h2(`${++n}. ${tit}`); }, sub = tit => ({ text: `${n}.${++m} ${tit}`, font: 'Mont', bold: true, fontSize: 10.2 * ESC, color: C.graf, margin: [0, 5, 0, 5], headlineLevel: 1 }), par = (text, o = {}) => ({ text, style: 'p', ...o });
  const destaque = text => ({ table: { widths: ['*'], body: [[{ text, alignment: 'justify', fillColor: C.terraClaro }]] }, layout: { hLineWidth: () => 0, vLineWidth: i => (i ? 0 : 3), vLineColor: () => C.terra, paddingLeft: () => 12, paddingRight: () => 12, paddingTop: () => 8, paddingBottom: () => 7 }, margin: [0, 3, 0, 9], unbreakable: true });
  // um item não se parte entre duas folhas, e o título nunca fica longe do primeiro item
  const lista = (l, fim = 5) => { const u = K.ul(l); return l.length ? [{ ...u, margin: [5, 0, 0, fim], ul: u.ul.map(x => ({ ...x, unbreakable: true })) }] : []; }, comLista = (tit, l) => (l.length < 5 ? [comTit(tit, ...lista(l))] : [comTit(tit, ...lista(l.slice(0, 1), 0)), ...lista(l.slice(1))]), v = s.valor || 0;

  // ---------- capa ----------
  const cap = await foto(pr.capa || (s.propEm ? s.enviado?.capa : ''), 1700), lw = 46 * MM, logoC = logo.svg ? { ...logo, width: lw } : { ...logo, width: logo.width * 1.15 }, corpo = nome.length > 60 ? 20 : nome.length > 34 ? 24 : 28, dias = s.validade ? entre(em, s.validade) : 0, onde = ed && [ed.endereco, ed.cidade].filter(cheio).join(', ');
  const dados = [['Proposta', `${s.numero || '___'}${s.rev ? ` · rev. ${String(s.rev).padStart(2, '0')}` : ''}`], ['Cliente', c ? nomeCli(c) : 'A definir'], ...(resp ? [['Aos cuidados de', [resp.nome, papelTxt(resp)].filter(x => cheio(x) && !/\(/.test(x)).join(', ')]] : []), ...(ed && nomeEd(ed) !== nomeCli(c) && nomeEd(ed) !== ed.endereco ? [['Imóvel', nomeEd(ed)]] : []), ...(cheio(onde) ? [['Endereço', onde]] : []), ...(pr.area ? [[s.tipo === 'assess' ? 'Área comum' : 'Área considerada', `${n1(pr.area)} m²`]] : []), ...(pr.un > 1 ? [['Unidades', String(pr.un)]] : []),
    ['Data de emissão', porExtenso(em)], ...(s.validade ? [['Validade', `${dias > 0 ? `${plural(dias, 'dia corrido', 'dias corridos')}, ` : ''}até ${dataBR(s.validade)}`]] : []), ...(rt ? [[fem ? 'Responsável técnica' : 'Responsável técnico', [rt.nome, rt.titulo, rt.crea].filter(cheio).join(' · ')]] : [])];
  const hf = Math.min(74 * MM, cap ? LARG * cap.h / cap.w : 0), wf = cap ? hf * cap.w / cap.h : 0, regua = (w, cor = C.terra, e = 1) => ({ canvas: [{ type: 'line', x1: (LARG - w) / 2, y1: 0, x2: (LARG + w) / 2, y2: 0, lineWidth: e, lineColor: cor }] });
  const capa = [{ ...logoC, alignment: 'center', margin: [logo.svg ? (LARG - lw) / 2 : 0, cap ? 0 : 14 * MM, 0, 7 * MM] }, { ...regua(LARG, C.linha, 0.7), margin: [0, 0, 0, cap ? 9 * MM : 24 * MM] },
    { text: 'PROPOSTA TÉCNICA E COMERCIAL', font: 'Mont', fontSize: 8.6, characterSpacing: 2.4, color: C.cinza, alignment: 'center' }, { text: nome, font: 'Mont', bold: true, fontSize: corpo, color: C.terra, alignment: 'center', lineHeight: 1.05, margin: [0, 8, 0, 6] },
    ...(cheio(tx('sub')) ? [{ text: tx('sub'), font: 'Mont', fontSize: 10.5, color: C.texto2, alignment: 'center', lineHeight: 1.25, margin: [12 * MM, 0, 12 * MM, 0] }] : []),
    ...(cap ? [{ image: cap.url, width: wf, alignment: 'center', margin: [0, 7 * MM, 0, 0] }, ...(cheio(pr.capaLeg) ? [{ text: pr.capaLeg, style: 'leg', alignment: 'center' }] : [])] : []),
    { stack: [K.kv(dados)], margin: [0, cap ? 7 * MM : 26 * MM, 0, 0], pageBreak: 'after' }];

  // ---------- capítulos ----------
  const apres = li('apres'), fins = li('fins'), inc = li('inc'), nao = li('nao'), obs = li('obs'), ent = li('ent'), prec = li('prec'), nrm = li('normas').map(T.nomeDaNorma), lei = li('lei'), met = li('met').map(emDuas), cond = [s.validade ? ['Validade', `Esta proposta vale até ${dataBR(s.validade)}. Depois dessa data, o preço e o prazo podem mudar.`] : ['Validade', 'Esta proposta vale por 30 dias, contados da data de emissão. Depois desse prazo, o preço e as condições podem mudar.'], ...li('cond').map(emDuas)];
  // número em coluna fixa: o texto fica alinhado do primeiro ao último item, mesmo com a lista em duas partes
  const num = (l, ini) => l.map(([a, b], i) => ({ columns: [{ width: 17 * ESC, text: `${ini + i}.`, color: C.terra }, { width: '*', text: a ? [{ text: `${a}. `, bold: true }, b] : b, alignment: 'justify' }], fontSize: 10 * ESC, margin: [2, 0, 0, 3.2], unbreakable: true }));
  const recursos = [];
  for (const r of recs) {
    const fs = (await Promise.all(r.fotos.slice(0, 2).map(id => foto(id)))).filter(Boolean), G = 4 * MM, h = fs.length ? Math.min(54 * MM, fs.length > 1 ? (LARG - G) / fs.reduce((a, f) => a + f.w / f.h, 0) : 112 * MM * fs[0].h / fs[0].w) : 0, lf = fs.reduce((a, f) => a + h * f.w / f.h, G * (fs.length - 1));
    recursos.push({ unbreakable: true, margin: [0, 2, 0, 6], stack: [{ text: r.t, style: 'lbl', fontSize: 9 * ESC, margin: [0, 0, 0, 2] }, par(r.x, { margin: [0, 0, 0, fs.length ? 5 : 2] }), ...(fs.length ? [{ columns: fs.map(f => ({ width: h * f.w / f.h, image: f.url })), columnGap: G, margin: [(LARG - lf) / 2, 0, 0, 0] }, ...(cheio(r.leg) ? [{ text: r.leg, style: 'leg', alignment: 'center', margin: [0, 3, 0, 0] }] : [])] : [])] });
  }
  const total = { fillColor: C.terraClaro, bold: true, color: C.graf }, val = x => (x.k === 'val' ? brl(x.v || 0) : x.k === 'abat' ? `– ${brl(x.v || 0)}` : 'Incluso');
  const banco = [['Banco', E.banco], ['Favorecido', cheio(E.pixNome) ? E.pixNome : cheio(E.razao) ? E.razao : E.nome], ['CNPJ', formatarDoc(E.cnpj)], ['Agência', E.agencia], ['Conta', E.conta], ['Chave PIX', E.pix]].filter(x => cheio(x[1])), comBanco = (cheio(E.pix) || cheio(E.conta)) && (t.mensal || ops.some(o => /PIX/.test(o.f)));
  const LA = (LARG - 14 * MM) / 2 - 16, caixa = o => ({ width: 'auto', columns: [{ width: 13, canvas: [{ type: 'rect', x: 0, y: 1.5, w: 8.5, h: 8.5, lineWidth: 0.8, lineColor: C.graf }] }, { width: 'auto', text: o.f, fontSize: 9.6 }], columnGap: 3 });
  const quadro = { table: { widths: ['*', '*'], body: [[K.th('Contratante'), K.th('Contratada')], [
    { stack: [{ text: c ? nomeCli(c) : ' ', bold: true }, { text: `${doc && doc.length > 14 ? 'CNPJ' : doc ? 'CPF' : 'CPF ou CNPJ'}: ${doc || '____________________________'}`, fontSize: 9.6 }, ...(pessoa ? [{ text: ' ', fontSize: 9.6 }] : [{ text: `Representado por: ${resp ? resp.nome : '______________________'}`, fontSize: 9.6 }]), linhaAss(LA, [{ text: 'Assinatura', color: C.nota }]), { text: 'Data: ____/____/________', margin: [0, 7, 0, 2] }] },
    { stack: [{ text: cheio(E.razao) ? E.razao : E.nome, bold: true }, { text: cheio(E.cnpj) ? `CNPJ: ${formatarDoc(E.cnpj)}` : ' ', fontSize: 9.6 }, { text: rt ? `Representada por: ${rt.nome}` : ' ', fontSize: 9.6 }, linhaAss(LA, [{ text: [rt?.titulo, rt?.crea].filter(cheio).join(' · ') || 'Assinatura', color: C.nota }], ass), { text: 'Data: ____/____/________', margin: [0, 7, 0, 2] }] }]] }, layout: 'fmm', margin: [0, 6, 0, 0] };
  const inicio = t.vis ? 'marcar a visita' : ['assist', 'assess', 'outro'].includes(s.tipo) ? 'começar o trabalho' : 'marcar a vistoria', noPar = comp.length ? [K.tabela(['*', 36 * MM], [[K.th('Composição do serviço'), K.th('Valor')], ...comp.map(x => [x.t, { text: val(x), noWrap: true }]), [{ text: t.mensal ? 'VALOR POR MÊS' : abate ? 'VALOR A PAGAR' : 'VALOR TOTAL', ...total }, { text: brl(v), noWrap: true, ...total }]])] : [];
  const ct = [...capa,
    ...(apres.length || cheio(tx('espera')) ? [sec('Apresentação'), ...apres.map(x => par(x)), ...(cheio(tx('espera')) ? [destaque([{ text: 'O que você pode esperar de nós: ', bold: true, color: C.terra }, tx('espera').replace(/\n+/g, ' ').replace(/^./, x => x.toLowerCase())])] : [])] : []),
    ...(cheio(tx('obj')) || fins.length ? [sec('Objeto da proposta'), ...(cheio(tx('obj')) ? [par(tx('obj'))] : []), ...(fins.length ? [comTit({ text: 'Este trabalho serve para:', margin: [0, 2, 0, 4] }, ...lista(fins))] : [])] : []),
    ...(inc.length || nao.length || ent.length || obs.length || prec.length ? [sec('Escopo do serviço'), ...[['O que está incluído', inc], ['O que não está incluído', nao], ['Observações', obs], ['O que você recebe', ent], ['O que precisamos de você', prec]].filter(x => x[1].length).flatMap(([tit, l]) => comLista(sub(tit), l))] : []),
    ...(nrm.length ? [comTit(sec(lei.length ? 'Base normativa e legal' : 'Base normativa'), par('O trabalho segue estas referências, no que se aplicar ao caso:'), ...lista(nrm))] : lei.length ? [sec('Base legal')] : []),
    ...lei.map((x, i) => ({ unbreakable: true, stack: [...(i ? [] : [{ ...sub('O que diz a lei'), headlineLevel: undefined }]), ...lista([x], i === lei.length - 1 ? 5 : 0), ...(i === lei.length - 1 ? [{ text: 'Estas informações são uma orientação e não substituem a consulta a um advogado.', style: 'leg', margin: [0, 0, 0, 6] }] : [])] })),
    ...(met.length || recursos.length ? [...(met.length ? [comTit(sec('Metodologia'), par(`O trabalho segue ${{ 2: 'duas', 3: 'três', 4: 'quatro', 5: 'cinco', 6: 'seis' }[met.length] || met.length} ${met.length === 1 ? 'etapa' : 'etapas'}.`), met.some(x => x[0]) ? K.tabela([15 * MM, 38 * MM, '*'], [[K.th('Etapa'), K.th('Fase'), K.th('O que acontece')], ...met.map(([a, b], i) => [{ text: String(i + 1), font: 'Mont', bold: true, color: C.terra, alignment: 'center' }, { text: a, bold: true }, b])]) : { ol: met.map(x => x[1]), markerColor: C.terra, margin: [5, 0, 0, 6] })] : [sec('Metodologia')]),
      ...(recursos.length ? [comTit(sub('Recursos técnicos'), par(tx('recI')), recursos[0]), ...recursos.slice(1)] : [])] : []),
    ...(cheio(tx('prz')) ? [comTit(sec('Prazo'), ...li('prz').map(x => par(x)))] : []),
    comTit(sec('Investimento'), ...noPar, par([`${t.mensal ? 'O valor mensal é de ' : abate ? 'O valor a pagar é de ' : 'O valor total é de '}`, { text: brl(v), bold: true }, ` (${extenso(v)}).`]), ...(pr.unV > 0 ? [par([`${cheio(pr.unT) ? pr.unT.trim().replace(/^./, x => x.toUpperCase()) : 'Unidade adicional'}: `, { text: brl(pr.unV), bold: true }, ' cada, nas mesmas condições.'])] : []), ...(cheio(pr.obsPag) ? [par(pr.obsPag)] : []), ...(revistoriaTexto(s) ? [par(revistoriaTexto(s))] : [])),
    ...(ops.length ? [comTit(sub('Formas de pagamento'), K.tabela([40 * MM, '*', 42 * MM], [[K.th('Forma'), K.th('Condição'), K.th('Valor')], ...ops.map(o => [{ text: o.f, bold: true }, o.c, { text: o.v, bold: true }])]))] : []),
    ...(comBanco ? [comTit({ text: 'Dados para pagamento por PIX', style: 'lbl', fontSize: 9 * ESC, margin: [0, 2, 0, 4] }, K.kv(banco))] : []),
    ...(cond.length ? [comTit(sec('Condições gerais'), ...num(cond.slice(0, 1), 1)), ...num(cond.slice(1), 2)] : []),
    { unbreakable: true, stack: [{ ...sec('Aceite da proposta'), headlineLevel: undefined }, par('Para contratar, escolha uma destas formas:', { margin: [0, 0, 0, 4] }), K.ul(['Assine o quadro abaixo e devolva esta proposta por e-mail ou WhatsApp.', { text: ['Ou responda à mensagem de envio com a palavra ', { text: 'ACEITO', bold: true }, `, o nome completo e o ${pessoa || !c ? 'CPF' : 'CPF de quem responde pelo contratante'}.`] }].map(x => x.text || x)),
      par(`Depois do aceite${t.mensal ? '' : ' e do pagamento combinado para a contratação'}, a ${E.nome} entra em contato para ${inicio}.`), ...(ops.length > 1 ? [{ text: 'Forma de pagamento escolhida:', margin: [0, 2, 0, 3] }, { columns: ops.slice(0, 3).map(caixa), columnGap: 18, margin: [0, 0, 0, 3] }, ...(ops[3] ? [{ columns: ops.slice(3).map(caixa), columnGap: 18, margin: [0, 0, 0, 3] }] : [])] : []), quadro] },
  ];

  // ---------- folha ----------
  const f = folha(E, M, `Proposta ${s.numero || ''} – ${nome}`, s.numero ? `Proposta ${s.numero} · ` : ''), lp = logo.svg ? { ...logo, width: 24 * MM } : { ...logo, width: logo.width * 0.6 }, larg = 105 * MM; let marca = null;
  if (L.marca !== 'nao') { const alfa = L.marca === 'media' ? 0.11 : 0.06, b = E.logoId ? await db.lerFoto(E.logoId) : null; if (b) { const i = await K.sobreBranco(b, 1000, alfa); marca = { image: i.url, width: larg, h: larg * i.h / i.w }; } else marca = { svg: rec.simbolo.replace(/fill="#B15C34"/gi, `fill="${C.terra}" fill-opacity="${alfa}"`), width: larg, h: larg * 0.62 }; }
  const contato = [[E.nome, cheio(E.cnpj) && `CNPJ ${formatarDoc(E.cnpj)}`, E.cidade].filter(cheio).join(' · '), [E.telefone, E.email, E.site].filter(cheio).join(' · ')].filter(Boolean);
  return fazer({ ...f, pageMargins: [ML, 27 * MM, ML, 26 * MM], content: ct,
    header: pg => (pg === 1 ? null : { margin: [ML, 9 * MM, ML, 0], columns: [{ width: '*', text: '' }, { width: 'auto', stack: [lp] }] }),
    footer: (pg, tot) => (pg === 1 ? { margin: [ML, 5 * MM, ML, 0], stack: contato.map(x => ({ text: x, font: 'Mont', fontSize: 7.4, color: C.cinza, alignment: 'center', margin: [0, 0, 0, 2] })) } : f.footer(pg, tot)),
    background: pg => [...(marca && pg > 1 ? [{ ...marca, absolutePosition: { x: (W - larg) / 2, y: (H - marca.h) / 2 } }] : []), ...(L.fundo === 'faixa' ? f.background() : [])] }, rec, word);
}
export const gerarPropostaCompleta = K.naFila(montar);
