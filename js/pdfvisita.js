// Registro interno da visita técnica em PDF, para a pasta do serviço: os dados, o que foi visto, o que foi dito e as fotos.
// Sai marcado como uso interno: a proposta da visita diz ao cliente que não há documento escrito.
import { KIT as K } from './pdf.js';
import * as cfg from './config.js';
import * as db from './db.js';
import * as G from './gestao.js';
import { base, rtDe, fazer, cabecalho, folha, porExtenso } from './pdfproposta.js';
import { nomeCli, nomeEd, cheio } from './clientes.js';
import { visto, nomeUrg, indicado, NADA } from './visitatecnica.js';

const { C, MM } = K, AVISO = 'Uso interno. Este registro não é laudo nem parecer e não é entregue ao cliente.';
async function montar(s, c, ed) {
  const E = cfg.ler(), { rec, logo, M } = await base(E), { LARG } = M, r = s.reg || {}, ori = s.tipo === 'orient', em = s.entregueEm || s.vistoria || G.hojeISO(), quem = E.engenheiros.find(e => e.id === s.resp) || rtDe(E), h = G.soma((s.horas || []).filter(x => x.t === 'Vistoria'), x => x.h), prox = indicado(s), t = v => String(v || '').trim();
  const fotos = []; for (const f of r.fotos || []) { const b = await db.lerFoto(f.id); if (b) try { fotos.push({ im: await K.jpeg(b, 900, 0.75, { cantos: true, borda: true }), leg: f.leg }); } catch { /* foto que não abre fica de fora */ } }
  const cheios = l => l.filter(x => cheio(x[1]));
  // junta: letras, títulos e fotos menores, para o registro cheio caber em uma folha
  const conteudo = junta => {
    const tit = x => (junta ? { text: x, font: 'Mont', bold: true, fontSize: 10, color: C.terra, margin: [0, 3, 0, 3] } : { ...K.h2(x), headlineLevel: undefined }), bloco = (x, l) => (cheios(l).length ? [{ stack: [tit(x), K.kv(cheios(l))] }] : []), grade = K.blocoFotos(fotos, junta ? [[fotos.length > 8 ? 5 : 4, fotos.length > 8 ? 20 : 24]] : fotos.length > 3 ? [[4, 33]] : [[3, 44]], LARG);
    return [
      cabecalho(logo, 'REGISTRO INTERNO DE VISITA', ori ? 'Orientação técnica' : 'Levantamento', porExtenso(em)), { canvas: [{ type: 'rect', x: 0, y: 0, w: LARG, h: 2.4, color: C.terra }], margin: [0, 8, 0, 8] },
      { table: { widths: ['*'], body: [[{ text: AVISO, bold: true, color: C.terra, fillColor: C.terraClaro, alignment: 'center' }]] }, layout: { hLineWidth: () => 0, vLineWidth: () => 0, paddingTop: () => 5, paddingBottom: () => 4 }, margin: [0, 0, 0, 8] },
      K.kv(cheios([['Assunto', t(s.titulo)], ['Cliente', c ? nomeCli(c) : ''], ['Local', ed ? [nomeEd(ed) !== nomeCli(c || {}) && nomeEd(ed) !== ed.endereco && nomeEd(ed), ed.endereco, ed.cidade].filter(cheio).join(', ') : ''], ['Data', [`${G.dataBR(em)}${cheio(s.hora) ? ` às ${s.hora}` : ''}`, h > 0 && `${G.n1(h)} h, com o deslocamento`].filter(Boolean).join(', ')], ['Quem foi', [quem?.nome, quem?.crea].filter(cheio).join(', ')], ['Quem acompanhou', t(r.acomp)], ...(junta && ori && cheio(s.numero) ? [['Proposta e ART', `${t(s.numero)} · ART ${t(r.art) || 'sem número anotado'}`]] : [['Proposta', t(s.numero)], ['ART', ori ? t(r.art) || 'sem número anotado' : '']])])),
      ...bloco('O que foi visto', [['Pedido do cliente', t(s.obs)], ['Visto no local', visto(s)], ['Medições', t(r.med)], ['Não deu para ver', t(r.sem)]]),
      ...bloco(ori ? 'O que foi orientado' : 'Para montar a proposta', [['Orientação dada', ori ? t(r.orient) : ''], ['Urgência aparente', nomeUrg(r.urg)], ['Risco avisado', r.urg === 'ja' ? t(r.risco) || 'sem anotação de quem foi avisado' : ''], ...(ori ? [] : [['Acessos', t(r.acesso)], ['Equipe e equipamentos', t(r.recursos)], ['Tamanho', [r.area > 0 && `${G.n1(r.area)} m²`, r.un > 1 && `${G.n1(r.un)} unidades iguais`].filter(Boolean).join(', ')]]), ['Próximo passo', prox ? G.tipoServ(prox).t : r.rec === NADA ? 'Nenhum serviço a propor' : '']]),
      ...(grade.length ? [{ unbreakable: true, stack: [tit('Fotos'), { ...grade[0], unbreakable: false }] }, ...grade.slice(1)] : []),
    ];
  };
  let folhas = 0; const gerar = junta => { const d = folha(E, M, 'Registro interno de visita', 'Uso interno · '), pe = d.footer; if (junta) d.defaultStyle = { ...d.defaultStyle, fontSize: d.defaultStyle.fontSize * 0.9, lineHeight: Math.min(d.defaultStyle.lineHeight, 1.05) }; return fazer({ ...d, footer: (pg, tot) => { folhas = tot; return pe(pg, tot); }, content: conteudo(junta) }, rec); };
  const b = await gerar(false); return folhas > 1 ? gerar(true) : b;
}
export const gerarRegistro = K.naFila(montar);
