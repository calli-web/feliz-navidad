// Regalos con papel, cinta y moño. Algunos guardan una carta.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { crearAzar, malla, mezclar, Ritmo } from './util.js';
import { etiqueta, papel } from './texturas.js';
import { crearBrillo } from './fuego.js';

/** Tira de cinta que sigue una curva en el plano XY. */
function cinta(curva, ancho, pasos = 22) {
  const v = [], idx = [], uv = [];
  for (let i = 0; i <= pasos; i++) {
    const t = i / pasos, [x, y, w = 1] = curva(t);
    v.push(x, y, -ancho * w / 2, x, y, ancho * w / 2);
    uv.push(t, 0, t, 1);
    if (i < pasos) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Moño de satén con dos pisos de lazos y dos colas. */
function crearMono() {
  const partes = [];
  const lazo = (largo, alto, giro, subir) => {
    const g = cinta(t => {
      const a = t * Math.PI * 2;
      return [largo * (1 - Math.cos(a)) / 2, alto * Math.sin(a) * (0.55 + 0.45 * Math.sin(t * Math.PI)) + (1 - Math.cos(a)) * 0.05 + subir, 0.45 + 0.75 * Math.sin(t * Math.PI)];
    }, 0.17);
    partes.push(g.rotateY(giro));
  };
  for (let i = 0; i < 6; i++) lazo(0.44, 0.12, i * Math.PI / 3, 0.07);
  for (let i = 0; i < 5; i++) lazo(0.31, 0.13, i * Math.PI * 0.4 + 0.4, 0.15);
  for (const g of [0.5, 2.5]) partes.push(cinta(t => [0.08 + t * 0.52, 0.03 + Math.sin(t * 9) * 0.022 * t, 1], 0.12).rotateY(-g));
  partes.push(new THREE.SphereGeometry(0.075, 14, 10).translate(0, 0.17, 0));
  return mergeGeometries(partes.map(g => { const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('uv'); return n; }));
}

const ESTILOS = [
  ['copos', '#8f1020', '#f3e3c3', 0xe3b55a], ['rayas', '#f0e7d6', '#a3172a', 0xb01426],
  ['cuadros', '#12503a', '#c8313f', 0xe3b55a], ['estrellas', '#17294f', '#e2bb66', 0xdfe6ee],
  ['pinos', '#efe4cd', '#1b5a40', 0xb01426], ['puntos', '#b01a2c', '#fbf1df', 0xf2efe8],
  ['copos', '#2b6a86', '#eef7fb', 0xeef2f5], ['cuadros', '#a41b2b', '#f3dfb6', 0x155c40],
  ['estrellas', '#0f4a36', '#efd18a', 0xd9a441], ['rayas', '#1c3b66', '#d9e4f0', 0xd8dee6],
];

const ESPECIALES = {
  dorado: ['estrellas', '#dda63a', '#fff4d2', 0xa5101f],
  azul: ['estrellas', '#122a63', '#f0cf83', 0xe3b55a],
  verde: ['cuadros', '#0e4a35', '#f0cf83', 0xe8e2d4],
  vino: ['copos', '#8a1338', '#ffe3e0', 0xf4e6da],
};

export class Regalo extends THREE.Group {
  static mono;

  constructor({ ancho, alto, fondo, estilo, persona, sorpresa, especial }) {
    super();
    Object.assign(this, { persona, sorpresa, alto });
    Regalo.mono ??= crearMono();
    const [tipo, base, tinta, colorCinta] = ESPECIALES[especial] ?? ESTILOS[estilo % ESTILOS.length];
    const mapa = papel(tipo, base, tinta);
    mapa.repeat.set(ancho * 1.05, alto * 1.05);
    const envoltura = new THREE.MeshPhysicalMaterial({ map: mapa, roughness: especial ? 0.28 : 0.45, metalness: especial === 'dorado' ? 0.35 : 0, clearcoat: 0.5, clearcoatRoughness: 0.35 });
    const saten = new THREE.MeshPhysicalMaterial({ color: colorCinta, roughness: 0.32, metalness: 0.15, sheen: 1, sheenRoughness: 0.3, sheenColor: new THREE.Color(colorCinta), side: THREE.DoubleSide });

    const hTapa = Math.min(0.16, alto * 0.28), hCaja = alto - hTapa, e = 0.012, w = Math.min(0.13, ancho * 0.16);
    this.add(malla(new THREE.BoxGeometry(ancho, hCaja, fondo), envoltura, 0, hCaja / 2, 0));
    this.add(malla(new THREE.BoxGeometry(w, hCaja, fondo + e), saten, 0, hCaja / 2, 0, false), malla(new THREE.BoxGeometry(ancho + e, hCaja, w), saten, 0, hCaja / 2, 0, false));

    this.tapa = new THREE.Group();
    this.tapa.position.y = hCaja;
    const A = ancho + 0.05, F = fondo + 0.05;
    this.tapa.add(malla(new THREE.BoxGeometry(A, hTapa, F), envoltura, 0, hTapa / 2, 0));
    this.tapa.add(malla(new THREE.BoxGeometry(w, hTapa + e, F + e), saten, 0, hTapa / 2, 0, false), malla(new THREE.BoxGeometry(A + e, hTapa + e, w), saten, 0, hTapa / 2, 0, false));
    const mono = malla(Regalo.mono, saten, 0, hTapa, 0);
    mono.scale.setScalar(Math.min(ancho, fondo) * 1.05);
    this.tapa.add(mono);
    this.add(this.tapa);

    this.resplandor = crearBrillo(0xffcf7a, Math.max(ancho, alto) * 3.4, 0);
    this.resplandor.position.y = hCaja;
    this.add(this.resplandor);

    if (persona) {
      this.nombre = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.36).translate(0.3, 0, 0), new THREE.MeshStandardMaterial({ map: etiqueta(persona.etiqueta, persona.rol), transparent: true, side: THREE.DoubleSide, roughness: 0.8, emissive: 0xffffff, emissiveIntensity: 0.16 }));
      this.nombre.material.emissiveMap = this.nombre.material.map;
      const e2 = ancho * 1.3;
      this.nombre.scale.setScalar(e2);
      this.nombre.position.set(-0.3 * e2, alto * 0.42, fondo / 2 + 0.05);
      this.nombre.rotation.z = -0.05;
      this.add(this.nombre);
    }
    // Los regalos con nombre pueden dibujarse por delante del velo oscuro.
    if (persona) this.traverse(o => { if (o.material) o.material.transparent = true; });
    // Zona de toque un poco más grande que el regalo: más fácil con el dedo.
    this.zona = new THREE.Mesh(new THREE.BoxGeometry(ancho + 0.1, alto + 0.22, fondo + 0.1).translate(0, alto / 2 + 0.08, 0), new THREE.MeshBasicMaterial({ visible: false }));
    this.zona.regalo = this;
    this.add(this.zona);
  }

  /** Delante (true) o detrás (false) del velo que oscurece el fondo. */
  set adelante(si) {
    this.traverse(o => { o.renderOrder = si ? 7 : 0; });
    this.resplandor.renderOrder = si ? 8 : 0;
  }

  saltar(reloj) {
    const { x, z } = this.rotation, y = this.position.y;
    return reloj.animar(0.65, t => {
      this.position.y = y + Math.abs(Math.sin(t * Math.PI * 2)) * 0.24 * (1 - t);
      this.rotation.z = z + Math.sin(t * Math.PI * 5) * 0.1 * (1 - t);
      this.rotation.x = x;
    }, Ritmo.lineal);
  }

  abrir(reloj, cuanto = 1) {
    this.abierto = true;
    return reloj.animar(0.8, t => {
      this.tapa.position.y = (this.y0 ??= this.tapa.position.y) + Math.sin(t * Math.PI * 0.62) * 0.75 * cuanto;
      this.tapa.rotation.x = -t * 1.05 * cuanto;
      this.tapa.position.z = -t * 0.34 * cuanto;
      this.resplandor.material.opacity = t * 0.75;
    }, Ritmo.salir);
  }

  cerrar(reloj) {
    this.abierto = false;
    const { y, z } = this.tapa.position, r = this.tapa.rotation.x, o = this.resplandor.material.opacity;
    const fin = this.y0 ?? y;
    return reloj.animar(0.7, t => {
      this.tapa.position.y = mezclar(y, fin, t);
      this.tapa.position.z = mezclar(z, 0, t);
      this.tapa.rotation.x = mezclar(r, 0, t);
      this.resplandor.material.opacity = mezclar(o, 0, t);
    });
  }

  /** Se acerca a la cámara. */
  async acercar(reloj, destino, camara, tamano = this.scale.x) {
    this.casa = { p: this.position.clone(), q: this.quaternion.clone(), e: this.scale.x };
    const local = this.parent.worldToLocal(destino.clone());
    const p0 = this.position.clone(), q0 = this.quaternion.clone();
    const guia = new THREE.Object3D();
    guia.position.copy(destino);
    guia.lookAt(camara.position.x, destino.y, camara.position.z);
    const q1 = guia.quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.2, -0.16, 0)));
    await reloj.animar(1.4, t => {
      this.position.lerpVectors(p0, local, t);
      this.position.y += Math.sin(t * Math.PI) * 0.55;
      this.quaternion.slerpQuaternions(q0, q1, t);
      this.scale.setScalar(mezclar(this.casa.e, tamano, t));
      this.resplandor.material.opacity = t * 0.28;
    });
    this.flotando = true;
    this.base = this.position.y;
  }

  async volver(reloj) {
    this.flotando = false;
    const p0 = this.position.clone(), q0 = this.quaternion.clone();
    const leido = this.abierto, e0 = this.scale.x;
    if (leido) this.cerrar(reloj);
    const o = this.resplandor.material.opacity;
    await reloj.animar(1.1, t => {
      this.position.lerpVectors(p0, this.casa.p, t);
      this.quaternion.slerpQuaternions(q0, this.casa.q, t);
      this.scale.setScalar(mezclar(e0, this.casa.e, t));
      if (leido) return;
      this.resplandor.material.opacity = o * (1 - t);
    });
  }

  avanzar(t) {
    if (this.flotando) this.position.y = this.base + Math.sin(t * 1.7) * 0.035;
  }
}

/** Todos los regalos alrededor del árbol. */
export class Montana extends THREE.Group {
  constructor(grupos, sorpresas) {
    super();
    const azar = crearAzar(91);
    const papeles = Object.keys(ESPECIALES);
    let cual = 0;
    const poner = (angulo, r, y, datos, giro = 0) => {
      const g = new Regalo({ estilo: cual * 3 + (cual / 10 | 0), sorpresa: datos.persona ? null : sorpresas[cual % sorpresas.length], ...datos });
      cual++;
      g.position.set(Math.sin(angulo) * r, y, Math.cos(angulo) * r);
      g.rotation.y = angulo + giro;
      g.visible = false;
      this.add(g);
      return g;
    };
    const vuelta = Math.PI * 2, paso = vuelta / grupos.length;

    // Un regalo grande por grupo, repartidos para que haya que girar el árbol.
    this.grupos = grupos.map((grupo, i) => {
      const g = poner(i * paso, 2.75, 0, { ancho: 1.05, alto: 0.95, fondo: 0.95, especial: grupo.papel ?? papeles[i % papeles.length], persona: grupo });
      g.grupo = grupo;
      return g;
    });

    // Los demás regalos llenan los espacios sin tapar a los grandes.
    this.sorpresas = [];
    const libre = (a, margen) => { const d = ((a % paso) + paso) % paso; return Math.min(d, paso - d) > margen; };
    for (let i = 0; i < 15; i++) {
      const a = (i + 0.5) / 15 * vuelta;
      if (!libre(a, 0.3)) continue;
      const alto = mezclar(0.55, 0.95, azar()), ancho = mezclar(0.72, 0.92, azar());
      this.sorpresas.push(poner(a, 2.15 + azar() * 0.15, 0, { ancho, alto, fondo: ancho * 0.9 }, (azar() - 0.5) * 0.6));
      if (i % 3 === 1) this.sorpresas.push(poner(a, 2.1, alto, { ancho: 0.56, alto: 0.42, fondo: 0.54 }, azar() - 0.5));
    }
    for (let i = 0; i < 18; i++) {
      const a = (i + 0.5) / 18 * vuelta;
      if (!libre(a, 0.26)) continue;
      const ancho = mezclar(0.44, 0.62, azar());
      this.sorpresas.push(poner(a, 3 + azar() * 0.25, 0, { ancho, alto: mezclar(0.32, 0.56, azar()), fondo: ancho }, (azar() - 0.5) * 0.8));
    }
    this.regalos = [...this.sorpresas, ...this.grupos];
    this.regalitos = [];
  }

  get tocables() { return this.regalos.filter(r => r.visible).map(r => r.zona); }

  /** Crea los regalitos que salen de un regalo grande (la primera vez). */
  sacar(regalo) {
    return regalo.regalitos ??= regalo.grupo.personas.map((persona, i) => {
      const r = new Regalo({ ancho: 0.62, alto: 0.56, fondo: 0.6, estilo: i * 4 + 1, persona });
      r.adelante = true;
      this.regalitos.push(r);
      return r;
    });
  }

  /** Caen del cielo uno tras otro. */
  async llegar(reloj, sonido) {
    await Promise.all(this.regalos.map(async (r, i) => {
      const y = r.position.y, giro = r.rotation.y;
      await reloj.esperar(0.05 + i * 0.09 + (y > 0 ? 1.4 : 0));
      r.visible = true;
      await reloj.animar(0.95, t => {
        const caida = t < 0.62 ? 1 - (t / 0.62) ** 2 : 0;
        const bote = t >= 0.62 ? Math.sin((t - 0.62) / 0.38 * Math.PI) * 0.045 : 0;
        r.position.y = y + caida * 5.5 + bote;
        r.rotation.y = giro + caida * 2;
      }, Ritmo.lineal);
      if (i % 3 === 0) sonido.papel();
    }));
  }

  avanzar(t) {
    for (const r of this.regalos) r.avanzar(t);
    for (const r of this.regalitos) r.avanzar(t);
  }
}
