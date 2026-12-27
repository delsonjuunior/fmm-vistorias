// Registro interno da visita técnica, na ficha do serviço: o que foi visto, o que foi dito, as fotos e o próximo passo. As regras ficam em visitatecnica.js.
import * as db from './db.js';
import * as G from './gestao.js';
import * as R from './clientes.js';
import * as V from './visitatecnica.js';
import { esc, campo, area, chips, numero, escolha, umaLinha, ligarCampos, telaArquivo } from './campos.js';
import { guardarFoto, naTela, andamento } from './guarda.js';
import { plural } from './analise.js';

const { cheio } = R;
export const INFO_VIS = { regVis: ['Registro interno da visita', 'É a memória da visita: o que foi visto, o que você disse e quem estava lá. Se surgir dúvida depois, ele mostra a orientação dada naquele dia.\n- Não é documento técnico: não define a causa e não fica no lugar de laudos e pareceres.\n- Não vai para o cliente: a proposta da visita de orientação diz que o resultado é falado. Se o cliente pedir algo por escrito, proponha o serviço adequado.\n- Fica guardado: os textos e as fotos ficam no serviço e entram na cópia de segurança.\nEscreva só o que viu e o que disse. Suposição sobre a causa vai marcada como suposição.'] };

// a visita aberta na tela. A foto que termina de gravar depois de a pessoa sair entra no serviço guardado, sem desfazer o que mudou nele
let vivo = null;
async function noServico(id, fn) {
  if (vivo?.s.id === id && location.hash === vivo.onde) { fn(vivo.s); await db.gravar('servicos', vivo.s); return true; }
  await db.gravarAdiados(); const o = await db.ler('servicos', id); if (!o) return false; fn(o); await db.gravar('servicos', o); return true;
}
async function receber(C, files, id, depois) {
  const fs = [...files], volta = naTela(depois); if (!fs.length) return; const av = andamento(fs.length > 1 ? `Guardando a foto 1 de ${fs.length}…` : 'Guardando a foto…'); let ruins = 0, i = 0;
  for (const f of fs) { if (i++) av.texto(`Guardando a foto ${i} de ${fs.length}…`); const foto = await guardarFoto(f, 2000, av, true); if (foto === false) break; if (!foto) { ruins++; continue; } if (!await noServico(id, s => { ((s.reg ||= {}).fotos ||= []).push({ id: foto, leg: '' }); })) { await db.excluirFoto(foto); break; } }
  av.fim(); volta(); if (ruins) C.toast(`${plural(ruins, 'foto não abriu e ficou', 'fotos não abriram e ficaram')} de fora. Use JPG ou PNG.`, 6000);
}

// ---------- cartão na aba Resumo ----------
export function blocoRegistro(s) {
  const tem = V.temRegistro(s) || cheio(V.visto(s)), feita = ['entregue', 'fim'].includes(s.etapa);
  return `<h2>Registro da visita</h2><a class="cartao fino" href="#/s/${s.id}/visita"><b>${tem ? (feita && s.entregueEm ? `Visita de ${G.dataBR(s.entregueEm)}` : 'Registro começado') : 'Nada anotado ainda'}</b><span>${esc(tem ? V.resumoReg(s) || 'abrir o registro' : 'O que foi visto, o que foi dito e as fotos. É interno: não vai para o cliente.')}</span></a>`;
}
// no serviço que nasceu de uma visita: o caminho de volta para o que foi visto
export function blocoVeioDe(D, s) {
  const v = s.deVisita && D.servicos.find(x => x.id === s.deVisita); if (!v) return '';
  return `<a class="cartao fino" href="#/s/${v.id}/visita"><b>Visita técnica${v.entregueEm ? ` de ${G.dataBR(v.entregueEm)}` : ''}</b><span>${esc(V.resumoReg(v) || 'ver o que foi visto')}</span></a>`;
}

// ---------- a aba ----------
// x: o que a ficha empresta: { C, D, s, re, pagina, guardar, c cliente, ed imóvel, concluir(), seguinte() }
export function telaRegistro({ C, D, s, re, pagina, guardar, c, ed, concluir, seguinte }) {
  const r = (s.reg ||= {}), ori = s.tipo === 'orient', feita = ['entregue', 'fim'].includes(s.etapa), fs = r.fotos || [], ligado = V.servicoDaVisita(D, s), rec = V.indicado(s); vivo = { s, onde: location.hash };
  if (!cheio(r.visto) && cheio(V.visto(s))) r.visto = V.visto(s);   // a anotação que ficava no histórico vem para o campo
  if (!ori && !r.area && ed?.area) r.area = G.num(ed.area);
  pagina(`<div class="como-marcar"><span>${ori ? 'A orientação é falada. Aqui fica a memória interna: <b>não vai para o cliente</b>.' : 'Memória interna do que foi visto: <b>não vai para o cliente</b>.'}</span>${C.btnI('regVis')}</div>
    <h2>No local</h2><div id="vt1" class="form">${campo(r, 'acomp', 'Quem acompanhou', 'placeholder="ex.: Carlos, zelador"')}
      ${area(r, 'visto', 'O que foi visto', 'placeholder="ex.: mancha de umidade de 1 m no teto do banheiro, com pintura solta"')}
      ${campo(r, 'med', 'Medições (opcional)', 'placeholder="ex.: umidade alta em 4 pontos do teto; fissura de 0,3 mm"')}
      ${campo(r, 'sem', 'O que não deu para ver (opcional)', 'placeholder="ex.: apartamento de cima, sem ninguém"')}</div>
    <h2>Fotos <small>${fs.length || ''}</small></h2>${fs.length ? `<div class="fotos" id="vtf">${fs.map((f, j) => `<figure><div class="foto-cx"><img data-foto="${f.id}" data-ver="${j}" alt="${esc(f.leg || `Foto ${j + 1}`)}"><button type="button" class="x" data-fx="${j}" aria-label="Excluir a foto ${j + 1}">×</button></div>${umaLinha(f.leg || '', `data-fl="${j}" aria-label="Legenda da foto ${j + 1}" placeholder="Legenda"`, 'leg')}</figure>`).join('')}</div>` : ''}
    <div class="linha2 bts"><label class="btn sec">Tirar foto<input type="file" accept="image/*" capture="environment" data-ft hidden></label><label class="btn sec">Da galeria<input type="file" accept="image/*" multiple data-ft hidden></label></div>
    <div id="vt2" class="form">${ori ? `<h2>O que foi orientado</h2>${area(r, 'orient', 'O que você disse ao cliente', 'placeholder="ex.: não pintar antes de descobrir a causa; pedir teste de vazamento no apartamento de cima"')}
      <details class="mais"><summary>Frases prontas <small>um toque põe no texto</small></summary><div class="chips">${V.FRASES.map(([t], i) => `<button type="button" class="chip" data-fr="${i}">${esc(t)}</button>`).join('')}</div></details>` : ''}
      ${chips(r, 'urg', 'Urgência aparente', V.URG)}${r.urg === 'ja' ? area(r, 'risco', 'Quem foi avisado, quando e o que foi dito', 'placeholder="ex.: síndica avisada no local, às 10h40: isolar a calçada e chamar empresa para retirar o reboco solto"') : ''}
      ${ori ? '' : `<h2>Para montar a proposta</h2>${campo(r, 'acesso', 'Acessos', 'placeholder="ex.: telhado por escada de 7 m; fachada só com balancim"')}${campo(r, 'recursos', 'Equipe e equipamentos', 'placeholder="ex.: 2 pessoas, câmera térmica, 1 dia"')}<div class="linha2">${numero(r, 'area', 'Área a vistoriar', 'm²')}${numero(r, 'un', 'Unidades iguais', '', 'inputmode="numeric"')}</div>`}
      <h2>Próximo passo</h2>${escolha(r, 'rec', ori ? 'Serviço indicado ao cliente' : 'Serviço a propor', V.opcoesRec())}
      ${ori ? campo(r, 'art', 'Nº da ART desta visita', 'inputmode="numeric" autocomplete="off"') : ''}</div>
    <div class="acoes">${feita ? (ligado ? `<a class="btn prim grande" href="#/s/${ligado.id}">Abrir o serviço proposto</a>` : r.rec === V.NADA ? '' : `<button type="button" class="btn prim grande" data-vs>${rec ? `Propor: ${esc(G.tipoServ(rec).c.replace(/^./, x => x.toLowerCase()))}` : 'Propor o próximo serviço'}</button>`) : '<button type="button" class="btn prim grande" data-vc>Concluir a visita</button>'}
      <button type="button" class="btn sec" data-vp>Ver o registro em PDF</button></div>`);
  const { app } = C;
  for (const id of ['#vt1', '#vt2']) ligarCampos(C.$(id), r, guardar, k => { if (k === 'urg' || k === 'rec') db.gravarAdiados().then(re); });
  app.querySelectorAll('[data-foto]').forEach(i => C.urlFoto(i.dataset.foto).then(u => { if (u) i.src = u; }));
  app.querySelectorAll('[data-ft]').forEach(i => { i.onchange = () => receber(C, i.files, s.id, re); });
  app.querySelectorAll('[data-fl]').forEach(t => { t.oninput = () => { fs[+t.dataset.fl].leg = t.value; guardar(); }; });
  app.querySelectorAll('[data-ver]').forEach(i => { i.onclick = async () => { const f = fs[+i.dataset.ver], b = await db.lerFoto(f.id); if (b) telaArquivo(C, b, cheio(f.leg) ? f.leg : 'Foto', b.type); }; });
  app.querySelectorAll('[data-fx]').forEach(b => { b.onclick = () => C.confirmar('Excluir esta foto?', 'Excluir', async () => { const [f] = fs.splice(+b.dataset.fx, 1); await db.gravar('servicos', s); await db.excluirFoto(f.id); re(); }); });
  app.querySelectorAll('[data-fr]').forEach(b => { b.onclick = () => { const t = V.FRASES[+b.dataset.fr][1], a = app.querySelector('[data-f="orient"]'), ja = String(r.orient || '').trim(); if (ja.includes(t)) return C.toast('Esta frase já está no texto.'); r.orient = ja ? `${ja}\n${t}` : t; a.value = r.orient; a.dispatchEvent(new Event('input', { bubbles: true })); }; });
  if (app.querySelector('[data-vc]')) app.querySelector('[data-vc]').onclick = concluir; if (app.querySelector('[data-vs]')) app.querySelector('[data-vs]').onclick = seguinte;
  app.querySelector('[data-vp]').onclick = async e => {
    const b = e.currentTarget; if (!V.temRegistro(s)) return C.toast('Ainda não há nada anotado nesta visita.'); b.disabled = true;
    try { await db.gravarAdiados(); const { gerarRegistro } = await import('./pdfvisita.js'); await telaArquivo(C, await gerarRegistro(s, c, ed), `Registro interno - ${R.nomeCli(c || {})} - ${G.dataBR(s.entregueEm || s.vistoria || G.hojeISO()).replace(/\//g, '-')}.pdf`); } catch (x) { console.error(x); C.toast(`Não foi possível gerar o registro: ${x.message}`, 5000); } finally { b.disabled = false; }
  };
}
