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

export async function conectar() {
  if (!disponivel()) throw new Error('Este navegador não tem Bluetooth. Use o Chrome no Android ou no computador.');
  if (dev && !dev.gatt.connected) { try { await abrir(); return nome(); } catch { /* escolhe de novo na janela */ } }
  const novo = await navigator.bluetooth.requestDevice({ filters: [{ services: [SERV] }, { namePrefix: 'GLM' }], optionalServices: [SERV] });
  if (novo !== dev) { dev = novo; dev.addEventListener('gattserverdisconnected', religar); }
  await abrir();
  return nome();
}

// ---------- barra da trena: basta pôr barra() no HTML de qualquer tela ----------
const conteudo = () => (!disponivel() ? '<span class="mini">Trena Bluetooth: use o Chrome no Android ou no computador. Dá para digitar a medida.</span>'
  : conectada() ? '<span class="mini tr-ok">● Trena conectada: toque no campo e aperte o botão da trena.</span>'
    : `<button type="button" class="btn sec mini-btn" data-trconecta>📏 Conectar a trena</button><span class="mini">${estado || 'Ou digite a medida.'}</span>`);
export const barra = () => `<div class="tr-barra" data-trbarra>${conteudo()}</div>`;
export const atualizarBarras = () => document.querySelectorAll('[data-trbarra]').forEach(b => { b.innerHTML = conteudo(); });
document.addEventListener('mousedown', e => { if (e.target.closest?.('[data-trconecta]')) e.preventDefault(); });   // o campo tocado continua ativo
document.addEventListener('click', async e => {
  if (!e.target.closest?.('[data-trconecta]')) return;
  e.preventDefault(); estado = 'Procurando… toque na trena e em "Parear" na janela que abrir.'; atualizarBarras();
  try { await conectar(); estado = ''; }
  catch (err) { estado = err.name === 'NotFoundError' ? 'Nenhuma trena escolhida. Ligue o Bluetooth da trena e feche o aplicativo MeasureOn.' : `Não conectou. Feche o aplicativo MeasureOn, ligue o Bluetooth da trena e tente de novo. (${err.message})`; }
  atualizarBarras();
});
