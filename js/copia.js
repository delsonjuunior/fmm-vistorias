// Cópia de segurança completa: laudos, fotos, clientes, gestão e dados da empresa em um arquivo .zip.
// Dentro dele: dados.json (tudo o que é texto) e arquivos/ (fotos e PDFs). Serve para guardar e para passar tudo a outro aparelho.
import * as db from './db.js';
import * as cfg from './config.js';
import { criarZip, lerZip } from './zip.js';
import { todasFotos } from './laudo.js';
import { plural } from './analise.js';


const FORMATO = 'fmm-copia-1', ULTIMA = 'fmm-copia', GAVETAS = ['vistorias', ...db.CADASTROS];
const NOMES = { vistorias: ['laudo ou croqui', 'laudos e croquis'], clientes: ['cliente', 'clientes'], servicos: ['serviço', 'serviços'], lancamentos: ['lançamento', 'lançamentos'], atividades: ['atividade', 'atividades'] };
const lerTudo = async () => Object.fromEntries(await Promise.all(GAVETAS.map(async g => [g, await (g === 'vistorias' ? db.listarVistorias() : db.listar(g))])));
export const ultima = () => { try { return JSON.parse(localStorage.getItem(ULTIMA) || 'null'); } catch { return null; } };
const dias = iso => Math.floor((Date.now() - new Date(iso)) / 864e5), dataH = iso => new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const mb = n => (n > 1073741824 ? `${(n / 1073741824).toFixed(1)} GB` : n > 1048576 ? `${Math.round(n / 1048576)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`).replace('.', ',');

// aviso na tela inicial: mudou algo há mais de 7 dias da última cópia (ou nunca houve cópia)
export function lembrete(lista) {
  const u = ultima(), l = lista.filter(v => !u || (v.atualizadoEm || '') > u.em), velho = l.map(v => v.criadoEm || v.atualizadoEm || '').sort()[0];
  if (!l.length || (u ? dias(u.em) < 7 : !velho || dias(velho) < 7)) return '';
  return `<div class="aviso acao"><span>${u ? `Última cópia de segurança há ${dias(u.em)} dias` : 'Ainda não há cópia de segurança'}. ${plural(l.length, 'trabalho está só neste aparelho', 'trabalhos estão só neste aparelho')}.</span><a class="btn sec" href="#/copia">Fazer a cópia</a></div>`;
}

export async function fazer(soEmpresa = false, aviso = () => {}) {
  const fora = new Set((await db.listarLixo()).flatMap(todasFotos));   // fotos de trabalhos excluídos não entram na cópia
  const E = cfg.bruto() || cfg.ler(), T = soEmpresa ? {} : await lerTudo(), ids = soEmpresa ? cfg.imagens(E) : (await db.chavesFotos()).filter(k => !String(k).startsWith('rasc-') && !fora.has(k)), tipos = {};
  const n = ids.length, arquivos = ids.map(id => ({ nome: `arquivos/${id}`, dados: async () => { const b = await db.lerFoto(id); tipos[id] = b?.type || ''; return b || ''; } }));
  arquivos.push({ nome: 'dados.json', dados: () => JSON.stringify({ formato: FORMATO, em: new Date().toISOString(), empresa: E, soEmpresa, ...T, tipos }) });   // por último: os tipos já foram lidos
  let i = 0; const blob = await criarZip(arquivos, 'application/zip', new Date(), () => { if (++i % 10 === 0 || i === n) aviso(i, n); });
  if (blob.size > 4294967000 || arquivos.length > 65000) throw new Error('a cópia passou de 4 GB. Exclua trabalhos antigos já guardados e tente de novo');
  return { blob, n, T };
}
// abre a cópia e compara com o que há no aparelho
export async function abrir(arq) {
  if (/\.json$/i.test(arq.name) || arq.type === 'application/json') return { umLaudo: await db.importarVistoria(await arq.text()) };
  const z = await lerZip(arq), d = z.get('dados.json') && JSON.parse(await z.get('dados.json').texto()); if (d?.formato !== FORMATO) throw new Error('Este arquivo não é uma cópia de segurança do app.');
  const aqui = await lerTudo(), r = { z, d, plano: {}, igualEmpresa: JSON.stringify({ ...d.empresa, atualizadoEm: 0 }) === JSON.stringify({ ...(cfg.bruto() || {}), atualizadoEm: 0 }) };
  for (const g of GAVETAS) { const m = new Map(aqui[g].map(o => [o.id, o])), p = r.plano[g] = { novos: [], trocar: [], iguais: 0, velhos: 0 };
    for (const o of d[g] || []) { const a = m.get(o.id), da = a?.atualizadoEm || '', dn = o.atualizadoEm || ''; if (!a) p.novos.push(o); else if (dn > da) p.trocar.push(o); else if (dn < da) p.velhos++; else if (o.clienteId && !a.clienteId) p.trocar.push(o); else p.iguais++; } }
  return r;
}
export async function aplicar(r, comEmpresa, aviso = () => {}) {
  const tem = new Set(await db.chavesFotos()), l = [...r.z.keys()].filter(k => k.startsWith('arquivos/')).map(k => k.slice(9)), so = r.d.soEmpresa || comEmpresa ? new Set(cfg.imagens(r.d.empresa)) : new Set(), quer = new Set(so);
  if (!r.d.soEmpresa) l.forEach(k => quer.add(k));
  let i = 0; for (const id of l) { i++; if (quer.has(id) && !tem.has(id)) { const e = r.z.get(`arquivos/${id}`); if (e.tam) await db.salvarFoto(id, new Blob([await (await e.blob()).arrayBuffer()], { type: r.d.tipos?.[id] || 'image/jpeg' })); } if (i % 10 === 0) aviso(i, l.length); }
  for (const g of GAVETAS) for (const o of [...r.plano[g].novos, ...r.plano[g].trocar]) await (g === 'vistorias' ? db.salvarVistoria(o, true, true) : db.gravar(g, o, true));
  if (comEmpresa) cfg.trocar(r.d.empresa);
}

export async function telaCopia(C) {
  const { app, $, esc, topo, modal, toast } = C, T = await lerTudo(), ids = await db.chavesFotos(), est = await navigator.storage?.estimate?.().catch(() => null), fixo = await navigator.storage?.persisted?.().catch(() => null), u = ultima();
  const cont = t => GAVETAS.filter(g => t[g]?.length).map(g => plural(t[g].length, ...NOMES[g])).join(' · ');

  app.innerHTML = `${topo('Cópia de segurança')}
  <main class="pad form ficha">
    <p class="mini">Tudo o que você faz no app fica só neste aparelho. A cópia protege contra perda, troca de celular e limpeza do navegador, e também passa os trabalhos para outro aparelho.</p>
    <h2>Guardar</h2>
    <div class="cartao"><b>${cont(T) || 'Nada para guardar ainda'}</b><span>${plural(ids.length, 'foto ou arquivo', 'fotos e arquivos')}${est?.usage ? ` · cerca de ${mb(est.usage)}` : ''}</span><span class="mini">${u ? `Última cópia completa: ${dataH(u.em)}${dias(u.em) ? ` (há ${plural(dias(u.em), 'dia', 'dias')})` : ''}` : 'Nenhuma cópia completa feita neste aparelho'}</span></div>
    <button class="btn prim grande" id="tudo">Fazer a cópia completa</button>
    <p class="mini">Guarde o arquivo fora do aparelho: Google Drive, e-mail ou computador. Ele contém dados de clientes: não deixe em pasta compartilhada.</p>
    <button class="btn sec" id="emp">Copiar só os dados da empresa</button>
    <p class="mini">Logo, equipe, assinaturas, equipamentos, layouts e modelos de texto, para deixar outro aparelho igual a este. Para enviar um laudo só, use "Cópia de segurança" dentro dele.</p>
    <h2>Abrir uma cópia</h2>
    <label class="btn sec">Escolher o arquivo (.zip ou .json)<input type="file" accept=".zip,.json,application/zip,application/json" id="abrir" hidden></label>
    <p class="mini">Nada é apagado. O app junta os dados: traz o que falta aqui e, quando o mesmo trabalho existe nos dois, fica com a versão mais recente.</p>
    <h2>Armazenamento</h2>
    <div class="cartao"><b>${est ? `${mb(est.usage || 0)} em uso` : 'Este navegador não informa o espaço usado'}</b><span>${est?.quota ? `O navegador deixa o app usar até ${mb(est.quota)}, se o aparelho tiver esse espaço livre. ` : ''}${fixo ? 'O navegador está avisado para não apagar os dados do app.' : 'Quando falta espaço, o navegador pode apagar os dados de sites pouco usados.'}</span></div>
    ${fixo || !navigator.storage?.persist ? '' : '<button class="btn sec" id="fixar">Pedir ao navegador para não apagar</button>'}
    <div id="cp-anda" class="gerando" hidden><div class="spin"></div><p></p></div>
  </main>`;
  const anda = t => { const e = $('#cp-anda'); if (!e) return; e.hidden = !t; if (t) { e.querySelector('p').textContent = t; e.scrollIntoView({ block: 'center' }); } app.querySelectorAll('main .btn').forEach(b => { b.toggleAttribute('aria-disabled', !!t); b.style.pointerEvents = t ? 'none' : ''; }); };
  const guardar = async so => {
    try { anda('Preparando a cópia…'); const h = new Date(), { blob } = await fazer(so, (i, n) => anda(`Lendo as fotos: ${i} de ${n}`)); anda('');
      const nome = `FMM Vistorias - ${so ? 'dados da empresa' : 'cópia completa'} ${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, '0')}-${String(h.getDate()).padStart(2, '0')}.zip`;
      // o arquivo é entregue em um toque: no iPhone, a janela de compartilhar só abre logo depois do toque
      modal(`<h2>Cópia pronta</h2><p>${esc(nome)}<br><span class="mini">${mb(blob.size)}</span></p>`, [{ t: 'Fechar', f: () => {} }, { t: 'Guardar o arquivo', prim: true, f: async () => { if (await C.entregar(blob, nome) && !so) { localStorage.setItem(ULTIMA, JSON.stringify({ em: h.toISOString(), tam: blob.size })); telaCopia(C); } } }]);
    } catch (e) { console.error(e); anda(''); toast(`Não foi possível fazer a cópia: ${e.message}.`, 6000); }
  };
  $('#tudo').onclick = () => guardar(false); $('#emp').onclick = () => guardar(true);
  if ($('#fixar')) $('#fixar').onclick = async () => { const ok = await navigator.storage.persist(); toast(ok ? 'Pronto: o navegador não vai apagar os dados sozinho.' : 'O navegador não aceitou agora. Instale o app na tela inicial e tente de novo.', 5000); if (ok) telaCopia(C); };
  $('#abrir').onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try {
      anda('Lendo o arquivo…'); const r = await abrir(f); anda('');
      if (r.umLaudo) { toast('Trabalho importado.'); location.hash = `#/v/${r.umLaudo.id}`; return; }
      if (r.igualEmpresa && !GAVETAS.some(g => r.plano[g].novos.length || r.plano[g].trocar.length)) return void modal('<h2>Nada novo nesta cópia</h2><p>Tudo o que está no arquivo já está neste aparelho, na mesma versão ou mais recente.</p>', [{ t: 'Fechar', prim: true, f: () => {} }]);
      const lin = GAVETAS.map(g => { const p = r.plano[g], x = [p.novos.length && plural(p.novos.length, 'novo', 'novos'), p.trocar.length && `${p.trocar.length} mais ${p.trocar.length > 1 ? 'recentes' : 'recente'} na cópia`, p.velhos && `${p.velhos} mais ${p.velhos > 1 ? 'recentes' : 'recente'} aqui`, p.iguais && plural(p.iguais, 'igual', 'iguais')].filter(Boolean); return x.length ? `<li><b>${NOMES[g][1][0].toUpperCase()}${NOMES[g][1].slice(1)}</b>: ${x.join(', ')}</li>` : ''; }).join('');
      const m = modal(`<h2>Juntar esta cópia?</h2><p class="mini">Feita em ${dataH(r.d.em)}</p>${lin ? `<ul class="lista-s">${lin}</ul>` : '<p>Esta cópia traz só os dados da empresa.</p>'}${r.igualEmpresa ? '' : `<label class="chk"><input type="checkbox" id="cemp" ${r.d.soEmpresa || !cfg.bruto() ? 'checked' : ''}> <span>Trocar os dados da empresa deste aparelho pelos da cópia<small class="mini"> (logo, equipe, layouts e modelos)</small></span></label>`}`,
        [{ t: 'Cancelar', f: () => {} }, { t: 'Juntar', prim: true, f: async () => { const emp = !!m.querySelector('#cemp')?.checked; try { anda('Trazendo os dados…'); await aplicar(r, emp, (i, n) => anda(`Trazendo as fotos: ${i} de ${n}`)); toast('Cópia juntada aos dados deste aparelho.', 4000); telaCopia(C); } catch (er) { console.error(er); anda(''); toast(/quota/i.test(er.name + er.message) ? 'Falta espaço neste aparelho para as fotos da cópia.' : `Não foi possível juntar: ${er.message}`, 6000); } } }]);
    } catch (er) { console.error(er); anda(''); modal(`<p>${esc(er.message)}</p>`, [{ t: 'Fechar', prim: true, f: () => {} }]); }
  };
}
