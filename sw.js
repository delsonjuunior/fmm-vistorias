// Guarda os arquivos do app para abrir sem internet ou com sinal fraco. Ao mudar qualquer arquivo, aumente a versão.
// O app abre sempre pela cópia guardada: na hora, e com todos os arquivos da mesma versão. A versão nova é baixada inteira por trás e espera a pessoa tocar em "Atualizar" (ou fechar o app).
const V = 'fmm-v41', LEMB = 'fmm-lembretes';
const ARQ = ['./', 'index.html', 'css/app.css', 'js/app.js', 'js/inicio.js', 'js/trocartipo.js', 'js/arrumarfotos.js', 'js/comodo.js', 'js/pix.js', 'js/cobrar.js', 'js/telamodelos.js', 'js/assessoria.js', 'js/telaassessoria.js', 'js/telavisita.js', 'js/pdfassessoria.js', 'js/local.js', 'js/telacopia.js', 'js/arquivar.js', 'js/pasta.js', 'js/db.js', 'js/laudo.js', 'js/roteiro.js', 'js/trena.js', 'js/pdf.js', 'js/config.js', 'js/desenho.js', 'js/comotestar.js', 'js/comotestar2.js', 'js/artpdf.js', 'js/croqui.js', 'js/anotacao.js', 'js/recolher.js', 'js/fotodados.js', 'js/desfazer.js', 'js/aproveitar.js', 'js/telaambientes.js', 'js/ajuste.js', 'js/caneta.js', 'js/seguro.js', 'js/cad.js', 'js/pacotes.js', 'js/roteiro-cautelar.js', 'js/enquadrar.js', 'js/pdfcautelar.js', 'js/pendencias.js', 'js/planilha.js', 'js/zip.js', 'js/xlsx.js', 'js/gestao.js', 'js/campos.js', 'js/graficos.js', 'js/propostas.js', 'js/pdfproposta.js', 'js/telagestao.js', 'js/telaservico.js', 'js/telaprecos.js', 'js/ia.js', 'js/telaia.js', 'js/telaempresa.js', 'js/indice.js', 'js/guarda.js', 'js/emissao.js', 'js/lixeira.js', 'js/numero.js', 'js/telaanexos.js',
  'js/tour.js', 'js/tutoriais.js', 'js/telatutoriais.js', 'js/toque.js', 'js/dia.js', 'js/teladia.js', 'js/agenda.js', 'js/icones.js', 'js/pedido.js', 'js/telapedido.js', 'js/propextra.js', 'js/cortar.js', 'js/tema.js', 'js/word.js', 'js/lembretes.js', 'js/escada.js', 'js/barracad.js', 'js/calendario.js', 'js/fotosproposta.js', 'js/telainvest.js', 'js/aceite.js', 'js/negociar.js', 'js/cartao.js', 'js/telataxas.js', 'js/receber.js', 'js/qr.js', 'js/link.js', 'js/telaproposta.js', 'js/pdfcomercial.js', 'js/recursos.js', 'js/telarecursos.js', 'js/caso.js',
  'js/endereco.js', 'js/telamudar.js', 'js/casa.js', 'js/espaco.js', 'js/funcoes.js', 'js/porteiro.js', 'js/telaentrar.js', 'js/telapreparar.js', 'js/telausuarios.js', 'js/telaempresas.js', 'js/logradouro.js', 'js/telaendereco.js', 'js/visitasserv.js', 'js/acesso.js', 'js/nuvem.js', 'js/juncao.js', 'js/sinc.js', 'js/sqlonline.js', 'js/telaonline.js', 'js/laudofora.js', 'js/gcalrest.js',
  'js/idas.js', 'js/telaidas.js', 'js/roteirogoogle.js', 'js/gagenda.js', 'js/ligagoogle.js', 'js/telagagenda.js', 'js/telames.js', 'js/reuniao.js', 'js/telareuniao.js', 'js/origemfoto.js', 'js/parfoto.js', 'js/teladadosfoto.js', 'js/fixas.js', 'js/telafixas.js', 'js/caixa.js', 'js/comprovante.js', 'js/decisoes.js', 'js/telasituacao.js', 'js/painel.js', 'js/telapainel.js', 'js/pdfmes.js', 'js/horas.js', 'js/prazo.js', 'js/telasemana.js', 'js/depois.js', 'js/teladepois.js',
  'js/compra.js', 'js/roteiro-compra.js', 'js/telacompra.js', 'js/pdfcompra.js', 'js/parecer.js', 'js/telaparecer.js', 'js/pdfparecer.js', 'js/busca.js', 'js/telabusca.js',
  'js/tecnico.js', 'js/autovistoria.js', 'js/telaauto.js', 'js/intimacao.js', 'js/telaintimacao.js', 'js/roteiro-locacao.js', 'js/locacao.js', 'js/telalocacao.js', 'js/pdflocacao.js', 'js/visitatecnica.js', 'js/telavisitatec.js', 'js/pdfvisita.js', 'js/guiacliente.js', 'js/telaguia.js', 'js/pdfguia.js', 'js/listamateriais.js', 'js/telamateriais.js', 'js/roteirocampo.js', 'js/pdfroteiro.js', 'js/telaroteiro.js', 'js/pdfmateriais.js', 'js/analise.js', 'js/catalogo.js', 'js/catalogo2.js', 'js/variacoes.js', 'js/terapias.js', 'js/terapias2.js', 'js/ensaios.js', 'js/medicoes.js', 'js/telamedicoes.js', 'js/objetivos.js', 'js/hipoteses.js', 'js/roteiro-inspecao.js', 'js/roteiro-investigacao.js', 'js/normas.js', 'js/telanormas.js', 'js/pdftec.js', 'js/pdfinspecao.js', 'js/pdfinvestigacao.js', 'js/revisao.js', 'js/telarevisao.js', 'js/pdfrevisao.js', 'js/cautelar.js', 'js/telacautelar.js', 'js/layout.js', 'js/telalayout.js', 'js/pdfcapa.js', 'js/menu.js', 'js/clientes.js', 'js/telaclientes.js', 'js/pedirdocs.js', 'js/fotosgerais.js', 'js/pdfassinado.js', 'js/copia.js', 'js/aparelho.js', 'js/telaaparelho.js',
  'vendor/pdfmake.min.js', 'vendor/pdf.min.js', 'vendor/pdf.worker.min.js',
  'manifest.webmanifest', 'assets/icone-180.png', 'assets/icone-192.png', 'assets/icone-512.png', 'assets/icone-512-m.png', 'assets/fmm-logo-completo-terracota.svg', 'assets/fmm-logo-simbolo-terracota.svg',
  'assets/Montserrat_400Regular.ttf', 'assets/Montserrat_600SemiBold.ttf', 'assets/Montserrat_700Bold.ttf',
  'assets/Carlito-Regular.ttf', 'assets/Carlito-Bold.ttf', 'assets/Carlito-Italic.ttf', 'assets/Carlito-BoldItalic.ttf'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(ARQ.map(a => new Request(a, { cache: 'reload' }))))));   // reload: não aproveita arquivo velho da memória do navegador
let pediu = '';   // a janela em que a pessoa tocou em "Atualizar": ela se recarrega sozinha
self.addEventListener('message', e => {
  if (e.data === 'atualizar') { pediu = e.source?.id || ''; self.skipWaiting(); }
  if (e.data === 'conferir') e.waitUntil(caches.open(V).then(c => Promise.all(ARQ.map(a => c.match(a)))).then(l => e.ports[0]?.postMessage({ versao: V, tem: l.filter(Boolean).length, total: ARQ.length })));   // para a tela "Este aparelho"
});
// As outras janelas do app também passam para a versão nova: na antiga, já não daria para gravar. Não se espera a recarga aqui, porque ela depende de esta versão estar ativa
const recarregarOutras = l => { if (pediu) l.forEach(c => { if (c.id !== pediu) c.navigate?.(c.url.split('#')[0]).catch(() => 0); }); };
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k !== LEMB).map(k => caches.delete(k)))).then(() => self.clients.claim()).then(() => self.clients.matchAll({ type: 'window' })).then(recarregarOutras)));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;   // consulta de CEP e CNPJ: não passa pela cópia guardada
  e.respondWith(caches.open(V).then(c => c.match(e.request, { ignoreSearch: true })).then(g => g || fetch(e.request)));
});
// lembretes com o app fechado: o navegador acorda este arquivo de tempos em tempos (js/lembretes.js). Entre 7 h e 21 h, avisa o que ainda não foi avisado no dia
self.addEventListener('periodicsync', e => { if (e.tag === LEMB) e.waitUntil(avisar()); });
async function avisar() {
  const agora = new Date(), h = agora.getHours(); if (h < 7 || h > 20) return;
  const c = await caches.open(LEMB), le = async k => (await c.match(`./${k}`))?.json(), hoje = agora.toLocaleDateString('sv'), m = await le('ja'), ja = m?.d === hoje ? m.l : [], l = ((await le('dias'))?.[hoje] || []).filter(x => !ja.includes(x.id)).slice(0, 6);
  for (const x of l) { await self.registration.showNotification(x.titulo, { body: x.corpo, icon: 'assets/icone-192.png', tag: x.id, data: { h: x.h } }); ja.push(x.id); }
  if (l.length) await c.put('./ja', new Response(JSON.stringify({ d: hoje, l: ja })));
}
// toque em um lembrete: volta para o app, na tela do compromisso
self.addEventListener('notificationclick', e => {
  e.notification.close(); const h = e.notification.data?.h || '';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async l => { const c = l[0]; if (!c) return self.clients.openWindow(`./${h}`); await c.focus(); if (h) return c.navigate(`./${h}`).catch(() => {}); }));
});
