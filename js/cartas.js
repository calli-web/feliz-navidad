// Abre las cartas cifradas. Sin la contraseña correcta no hay nada que leer.
const aBytes = texto => Uint8Array.from(atob(texto), c => c.charCodeAt(0));

/** Igual que normalizar() en taller/navidad/cartas.py. */
const normalizar = clave =>
  clave.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');

export class Buzon {
  constructor(ruta = 'datos/cartas.json') {
    this.datos = fetch(ruta).then(r => {
      if (!r.ok) throw new Error('No se encontró ' + ruta);
      return r.json();
    });
    this.datos.catch(() => {}); // el error se muestra al abrir una carta
  }

  /** Devuelve { para, texto }, o null si la contraseña no es la correcta. */
  async abrir(id, clave) {
    const { vueltas, cartas } = await this.datos;
    const { sal, vector, datos } = cartas[id];
    const codificar = new TextEncoder();
    const base = await crypto.subtle.importKey(
      'raw', codificar.encode(normalizar(clave)), 'PBKDF2', false, ['deriveKey']);
    const llave = await crypto.subtle.deriveKey(
      { name: 'PBKDF2', hash: 'SHA-256', salt: aBytes(sal), iterations: vueltas },
      base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    try {
      const abierto = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: aBytes(vector), additionalData: codificar.encode(id) },
        llave, aBytes(datos));
      return JSON.parse(new TextDecoder().decode(abierto));
    } catch {
      return null;
    }
  }
}
