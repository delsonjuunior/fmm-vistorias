// Trena Bosch GLM 50-27 C via Bluetooth (Web Bluetooth: Chrome no Android e no computador; não funciona no iPhone).
// Protocolo confirmado em 12/12/2026 (Integracao_Trena_Bosch.md): serviço 02a6c0d0…, característica 02a6c0d1 (INDICATE + WRITE).
// Logo depois de conectar é preciso enviar C0 55 02 01 00 1A: esse comando LIGA o envio automático. Sem ele, a medida feita no botão da trena não chega.
// Resposta C0 55 10 06 …, distância em float little-endian nos bytes 7 a 10.
const SERV = '02a6c0d0-0451-4000-b000-fb3210111989';
const CHAR = '02a6c0d1-0451-4000-b000-fb3210111989';
const CMD_ENVIO = new Uint8Array([0xC0, 0x55, 0x02, 0x01, 0x00, 0x1A]);

let ch = null, dev = null, pronta = false, estado = '';   // estado = aviso mostrado na barra (procurando, erro…)
let destino = null;      // uma única função recebe a medida (o campo aberto na tela)
let ultima = 0;

export const disponivel = () => !!navigator.bluetooth;
export const conectada = () => !!(dev && dev.gatt.connected && pronta);
export const nome = () => dev?.name || 'GLM 50-27 C';
// Define quem recebe a próxima medida (null = ninguém). Substitui o anterior, nunca acumula.
export const receberEm = fn => { destino = fn; };

export function aoValor(e) {
  const v = e.target.value;
  if (v.byteLength < 11 || v.getUint8(0) !== 0xC0 || v.getUint8(1) !== 0x55 || v.getUint8(2) !== 0x10) return;
  const m = v.getFloat32(7, true);
  const agora = Date.now();
  if (!(m > 0 && m < 100) || agora - ultima < 400) return; // ignora repetições muito próximas
  ultima = agora;
  const fn = destino;
  if (fn) setTimeout(() => fn(m), 0); // fora do evento do Bluetooth, para não travar a tela
}

async function abrir() {
  const srv = await (await dev.gatt.connect()).getPrimaryService(SERV);
  if (ch) ch.removeEventListener('characteristicvaluechanged', aoValor);
  ch = await srv.getCharacteristic(CHAR);
  ch.addEventListener('characteristicvaluechanged', aoValor);
  await ch.startNotifications();
  await ch.writeValue(CMD_ENVIO);
  pronta = true;
}
// a trena desliga sozinha para poupar bateria: tenta voltar sem pedir para parear de novo
async function religar() {
  pronta = false; const d = dev;
  for (let i = 0; i < 20 && dev === d; i++) {
    estado = 'A trena desligou. Ligue-a de novo: o app reconecta sozinho.'; atualizarBarras();
    await new Promise(r => setTimeout(r, 3000));
    if (dev !== d || conectada()) return;
    try { await abrir(); estado = ''; atualizarBarras(); return; } catch { /* tenta de novo */ }
  }
  if (dev === d) { estado = 'Trena desconectada.'; atualizarBarras(); }
}

// achou = avisa a tela assim que a pessoa escolhe o aparelho na lista (antes de a conexão terminar)
export async function conectar(achou = () => {}) {
  if (!disponivel()) throw new Error('Este navegador não tem Bluetooth.');
  if (dev && !dev.gatt.connected) { try { await abrir(); return nome(); } catch { /* escolhe de novo na janela */ } }
  const novo = await navigator.bluetooth.requestDevice({ filters: [{ services: [SERV] }, { namePrefix: 'GLM' }], optionalServices: [SERV] });
  if (novo !== dev) { dev = novo; dev.addEventListener('gattserverdisconnected', religar); }
  achou(dev.name || 'Trena');
  await abrir();
  return nome();
}

// ---------- tela de conexão, com a cara do app ----------
// A lista de aparelhos em si é do navegador (por segurança, nenhum site pode desenhá-la); a tela do app orienta antes e mostra o resultado depois.
const limpo = s => String(s).replace(/[&<>"]/g, '');
const TELAS = {
  inicio: () => ['📏', 'Conectar a trena', `<ol class="passos"><li>Ligue a trena.</li><li>Ative o Bluetooth nela (na maioria dos modelos há um botão com o símbolo do Bluetooth).</li><li>Toque em <b>Procurar trena</b>. O navegador mostra a lista de aparelhos próximos.</li><li>Quando o nome da trena aparecer na lista, ela foi identificada: toque no nome e confirme.</li></ol><p class="mini">Se a trena estiver ligada a outro aplicativo ou a outro aparelho, desconecte-a de lá primeiro.</p>`, [['Agora não', 0], ['Procurar trena', 1]]],
  procurando: () => ['', 'Procurando aparelhos…', '<p>Quando a trena aparecer na lista, toque no nome dela e confirme.</p><p class="mini">Pode levar alguns segundos. A lista fica vazia até algum aparelho ser identificado.</p>', []],
  achou: n => ['✓', 'Dispositivo identificado', `<p><b>${limpo(n)}</b></p><p>Concluindo a conexão…</p>`, []],
  pronta: n => ['✓', 'Trena conectada', `<p><b>${limpo(n)}</b></p><p>Toque no campo que quer preencher e meça com o botão da própria trena: o valor entra sozinho.</p>`, [['Concluir', 0, 1]]],
  nada: () => ['📏', 'Nenhum aparelho escolhido', '<p>Se a trena não apareceu na lista, confira:</p><ul class="passos"><li>ela está ligada e com o Bluetooth ativo;</li><li>está a menos de 5 metros de você;</li><li>não está ligada a outro aplicativo ou aparelho;</li><li>o Bluetooth deste aparelho está ligado. Alguns celulares também pedem a localização ligada.</li></ul><p class="mini">Você também pode digitar as medidas.</p>', [['Digitar as medidas', 0], ['Procurar de novo', 1]]],
  falhou: () => ['📏', 'A conexão não foi concluída', '<p>O aparelho foi identificado, mas não respondeu. Desligue e ligue a trena, espere alguns segundos e tente de novo.</p><p class="mini">Se continuar, pode ser um modelo que ainda não envia as medidas para o app. Nesse caso, digite as medidas.</p>', [['Digitar as medidas', 0], ['Tentar de novo', 1]]],
  sem: () => ['📏', 'Conexão indisponível aqui', '<p>Este navegador não permite conectar aparelhos Bluetooth. A conexão funciona no Chrome e no Edge, no Android ou no computador. No iPhone e no iPad, digite as medidas.</p>', [['Entendi', 0, 1]]],
};
export function telaConexao() {
  if (document.querySelector('.tr-tela')) return;
  const d = document.createElement('div'); d.className = 'modal tr-tela'; d.style.zIndex = 90; document.body.appendChild(d);
  d.addEventListener('mousedown', e => { if (e.target.closest('button')) e.preventDefault(); });   // o campo tocado continua ativo
  const mostra = (k, n) => {
    const [ic, tit, txt, bts] = TELAS[k](n);
    d.innerHTML = `<div class="caixa" role="dialog" aria-live="polite"><div class="tr-ic ${ic === '✓' ? 'ok' : ''}">${ic || '<div class="spin"></div>'}</div><h2>${tit}</h2>${txt}<div class="mbot">${bts.map(([t, a, p]) => `<button type="button" class="btn ${a || p ? 'prim' : 'sec'}" data-tt="${a}">${t}</button>`).join('')}</div></div>`;
    d.querySelectorAll('[data-tt]').forEach(b => b.onclick = () => (b.dataset.tt === '1' ? procurar() : fechar()));
  };
  const fechar = () => { d.remove(); atualizarBarras(); };
  async function procurar() {
    let ident = false; mostra('procurando');
    try { const n = await conectar(x => { ident = true; mostra('achou', x); }); estado = ''; mostra('pronta', n); }
    catch (e) { console.warn('trena:', e.name, e.message); mostra(ident || (dev && e.name !== 'NotFoundError') ? 'falhou' : 'nada'); }
    atualizarBarras();
  }
  mostra(disponivel() ? 'inicio' : 'sem');
}

// ---------- barra da trena: basta pôr barra() no HTML de qualquer tela ----------
const conteudo = () => (!disponivel() ? '<span class="mini">Digite a medida. A trena Bluetooth conecta pelo Chrome ou pelo Edge, no Android ou no computador.</span>'
  : conectada() ? '<span class="mini tr-ok">● Trena conectada: toque no campo e aperte o botão da trena.</span>'
    : `<button type="button" class="btn sec mini-btn" data-trconecta>📏 Conectar a trena</button><span class="mini">${estado || 'Ou digite a medida.'}</span>`);
export const barra = () => `<div class="tr-barra" data-trbarra>${conteudo()}</div>`;
export const atualizarBarras = () => document.querySelectorAll('[data-trbarra]').forEach(b => { b.innerHTML = conteudo(); });
document.addEventListener('mousedown', e => { if (e.target.closest?.('[data-trconecta]')) e.preventDefault(); });   // o campo tocado continua ativo
document.addEventListener('click', e => { if (e.target.closest?.('[data-trconecta]')) { e.preventDefault(); telaConexao(); } });
