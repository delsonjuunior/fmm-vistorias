// Guarda os arquivos do app para abrir sem internet. Ao mudar qualquer arquivo, aumente a versão.
const V = 'fmm-v21';
const ARQ = ['./', 'index.html', 'css/app.css', 'js/app.js', 'js/db.js', 'js/laudo.js', 'js/roteiro.js', 'js/trena.js', 'js/pdf.js', 'js/config.js', 'js/desenho.js', 'js/comotestar.js', 'js/comotestar2.js', 'js/artpdf.js', 'js/croqui.js', 'js/anotacao.js', 'js/ajuste.js', 'js/caneta.js', 'js/seguro.js', 'js/cad.js', 'js/pacotes.js', 'js/roteiro-cautelar.js', 'js/enquadrar.js', 'js/pdfcautelar.js', 'js/pendencias.js', 'js/planilha.js', 'js/zip.js', 'js/xlsx.js', 'js/gestao.js', 'js/campos.js', 'js/graficos.js', 'js/propostas.js', 'js/pdfproposta.js', 'js/telagestao.js', 'js/telaservico.js', 'js/telaprecos.js', 'js/ia.js', 'js/telaia.js', 'js/telaempresa.js', 'js/indice.js', 'js/guarda.js', 'js/lixeira.js', 'js/numero.js', 'js/telaanexos.js',
  'js/tecnico.js', 'js/analise.js', 'js/catalogo.js', 'js/catalogo2.js', 'js/variacoes.js', 'js/terapias.js', 'js/terapias2.js', 'js/ensaios.js', 'js/hipoteses.js', 'js/roteiro-inspecao.js', 'js/roteiro-investigacao.js', 'js/normas.js', 'js/telanormas.js', 'js/pdftec.js', 'js/pdfinspecao.js', 'js/pdfinvestigacao.js', 'js/revisao.js', 'js/telarevisao.js', 'js/pdfrevisao.js', 'js/cautelar.js', 'js/telacautelar.js', 'js/layout.js', 'js/telalayout.js', 'js/pdfcapa.js', 'js/menu.js', 'js/clientes.js', 'js/telaclientes.js', 'js/copia.js',
  'vendor/pdfmake.min.js', 'vendor/pdf.min.js', 'vendor/pdf.worker.min.js',
  'manifest.webmanifest', 'assets/fmm-logo-completo-terracota.svg', 'assets/fmm-logo-simbolo-terracota.svg',
  'assets/Montserrat_400Regular.ttf', 'assets/Montserrat_600SemiBold.ttf', 'assets/Montserrat_700Bold.ttf',
  'assets/Carlito-Regular.ttf', 'assets/Carlito-Bold.ttf', 'assets/Carlito-Italic.ttf', 'assets/Carlito-BoldItalic.ttf'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(ARQ)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())));
// Rede primeiro (pega a versão nova quando houver internet); sem rede, usa a cópia guardada
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;   // consulta de CEP e CNPJ: não passa pela cópia guardada
  e.respondWith(fetch(e.request).then(r => { const cp = r.clone(); caches.open(V).then(c => c.put(e.request, cp)); return r; }).catch(() => caches.match(e.request)));
});
