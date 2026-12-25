import * as THREE from 'three';

/** Azar con semilla: la escena sale igual en todos los teléfonos. */
export function crearAzar(semilla) {
  let s = semilla >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const limitar = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mezclar = (a, b, t) => a + (b - a) * t;
export const suave = (a, b, x) => {
  const t = limitar((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

export const Ritmo = {
  lineal: t => t,
  suave: t => t * t * t * (t * (6 * t - 15) + 10),
  salir: t => 1 - (1 - t) ** 3,
  entrar: t => t * t * t,
  rebote: t => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2,
};

/** Reloj de animaciones: todas avanzan juntas con cada cuadro. */
export class Reloj {
  constructor() {
    this.tareas = new Set();
    this.tiempo = 0;
  }

  animar(segundos, alAvanzar, ritmo = Ritmo.suave) {
    return new Promise(fin => {
      this.tareas.add({ pasado: 0, segundos, alAvanzar, ritmo, fin });
    });
  }

  esperar(segundos) {
    return this.animar(segundos, () => {});
  }

  avanzar(dt) {
    this.tiempo += dt;
    for (const tarea of [...this.tareas]) {
      tarea.pasado += dt;
      const t = limitar(tarea.pasado / tarea.segundos);
      tarea.alAvanzar(tarea.ritmo(t));
      if (t === 1) {
        this.tareas.delete(tarea);
        tarea.fin();
      }
    }
  }
}

/** Atajo para crear una malla con posición y sombra. */
export function malla(geometria, material, x = 0, y = 0, z = 0, sombra = true) {
  const m = new THREE.Mesh(geometria, material);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = sombra;
  return m;
}

/** Libera la memoria de un grupo que ya no se verá. */
export function descartar(grupo) {
  grupo.removeFromParent();
  grupo.traverse(o => {
    o.geometry?.dispose();
    for (const m of [o.material].flat()) m?.dispose();
  });
}
