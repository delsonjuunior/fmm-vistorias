// Trena Bosch GLM 50-27 C via Bluetooth (Web Bluetooth: Chrome no Android e no computador; não funciona no iPhone).
// Protocolo confirmado em 12/12/2026 (Integracao_Trena_Bosch.md): serviço 02a6c0d0…, característica 02a6c0d1 (INDICATE + WRITE).
// Comando de medida: C0 55 02 01 00 1A. Resposta C0 55 10 06 …, distância em float little-endian nos bytes 7 a 10.
const SERV = '02a6c0d0-0451-4000-b000-fb3210111989';
const CHAR = '02a6c0d1-0451-4000-b000-fb3210111989';
const CMD_MEDIR = new Uint8Array([0xC0, 0x55, 0x02, 0x01, 0x00, 0x1A]);

let ch = null, dev = null;
const ouvintes = new Set();

export const disponivel = () => !!navigator.bluetooth;
export const conectada = () => !!(dev && dev.gatt.connected);
export const aoMedir = fn => { ouvintes.add(fn); return () => ouvintes.delete(fn); };

export async function conectar() {
  if (!disponivel()) throw new Error('Este navegador não tem Bluetooth. Use o Chrome no Android.');
  dev = await navigator.bluetooth.requestDevice({ filters: [{ services: [SERV] }], optionalServices: [SERV] });
  const srv = await (await dev.gatt.connect()).getPrimaryService(SERV);
  ch = await srv.getCharacteristic(CHAR);
  ch.addEventListener('characteristicvaluechanged', e => {
    const v = e.target.value;
    if (v.byteLength >= 11 && v.getUint8(0) === 0xC0 && v.getUint8(1) === 0x55 && v.getUint8(2) === 0x10) {
      const m = v.getFloat32(7, true);
      if (m > 0 && m < 100) ouvintes.forEach(fn => fn(m));
    }
  });
  await ch.startNotifications();
  return dev.name || 'GLM 50-27 C';
}

// Dispara a medida pelo app (a medida feita no botão da própria trena também chega)
export async function medir() {
  if (!conectada()) await conectar();
  await ch.writeValue(CMD_MEDIR);
}
