// El cuarto: cabaña de madera con chimenea, ventana, mesa y la vela escondida.
import * as THREE from 'three';
import { Font } from 'three/addons/loaders/FontLoader.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import { crearAzar, limitar, malla, mezclar, Ritmo, suave } from './util.js';
import { alfombra, escarcha, ladrillos, madera, ramaPino } from './texturas.js';
import { crearBrillo, Llama, obtenerHalo, parpadeo, Vela } from './fuego.js';

export const PARED = -3;                    // z de la pared con la ventana
export const VENTANA = { y: 2.05, ancho: 2.1, alto: 1.9 };
const MESA = 0.82;                          // altura de la mesa

const mat = (color, roughness = 0.8, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const torno = puntos => new THREE.LatheGeometry(puntos.map(p => new THREE.Vector2(...p)), 40);

export class Cuarto extends THREE.Group {
  constructor(letras3d) {
    super();
    this.azar = crearAzar(77);
    this.luces = 0;      // luces de la guirnalda y del letrero
    this.fuego = 0;      // chimenea
    this.viento = 0;
    this.crearParedes();
    this.crearVentana();
    this.crearCortinas();
    this.crearChimenea();
    this.crearRincon();
    this.crearMesa();
    this.crearGuirnalda();
    this.crearLetrero(letras3d);
    this.ambiente = new THREE.PointLight(0xffdcb4, 0, 13, 1.2);
    this.ambiente.position.set(-0.6, 3.5, 1.2);
    this.add(this.ambiente);
  }

  crearParedes() {
    const pared = new THREE.MeshStandardMaterial({ ...madera({ tono: [122, 78, 46], tablas: 6, rx: 0.32, ry: 0.32, semilla: 3 }), bumpScale: 2.5, roughness: 0.78 });
    const { y, ancho, alto } = VENTANA;
    const forma = new THREE.Shape([[-4.5, 0], [4.5, 0], [4.5, 4.3], [-4.5, 4.3]].map(p => new THREE.Vector2(...p)));
    forma.holes.push(new THREE.Path([[-ancho / 2, y - alto / 2], [-ancho / 2, y + alto / 2], [ancho / 2, y + alto / 2], [ancho / 2, y - alto / 2]].map(p => new THREE.Vector2(...p))));
    this.add(malla(new THREE.ExtrudeGeometry(forma, { depth: 0.22, bevelEnabled: false }), pared, 0, 0, PARED - 0.22));

    const lados = new THREE.MeshStandardMaterial({ ...madera({ tono: [116, 73, 43], tablas: 6, rx: 2.6, ry: 1.4, semilla: 4 }), bumpScale: 2.5, roughness: 0.8 });
    for (const s of [-1, 1]) {
      const m = malla(new THREE.PlaneGeometry(9.5, 4.3), lados, s * 4.5, 2.15, 1.7);
      m.rotation.y = -s * Math.PI / 2;
      this.add(m);
    }
    const piso = new THREE.MeshStandardMaterial({ ...madera({ tono: [92, 52, 28], tablas: 7, rx: 2.2, ry: 2.2, semilla: 9 }), bumpScale: 1.5, roughness: 0.42 });
    const suelo = malla(new THREE.PlaneGeometry(9, 9.5), piso, 0, 0, 1.7);
    suelo.rotation.x = -Math.PI / 2;
    const techo = malla(new THREE.PlaneGeometry(9, 9.5), lados, 0, 4.3, 1.7, false);
    techo.rotation.x = Math.PI / 2;
    this.add(suelo, techo);
    const viga = mat(0x3a2113, 0.85);
    for (const z of [-2.2, 0, 2.2]) this.add(malla(new THREE.BoxGeometry(9, 0.24, 0.26), viga, 0, 4.18, z));
    this.add(malla(new THREE.BoxGeometry(9, 0.17, 0.05), viga, 0, 0.085, PARED + 0.025));

    const tapete = malla(new THREE.PlaneGeometry(4.6, 2.9), new THREE.MeshStandardMaterial({ map: alfombra(), roughness: 1 }), 0, 0.012, 0.3);
    tapete.rotation.x = -Math.PI / 2;
    this.add(tapete);
  }

  crearVentana() {
    const { y, ancho, alto } = VENTANA;
    const blanco = mat(0xe9dfcf, 0.5);
    const marco = new THREE.Group();
    marco.position.set(0, y, PARED);
    for (const s of [-1, 1]) {
      marco.add(malla(new THREE.BoxGeometry(0.14, alto + 0.28, 0.1), blanco, s * (ancho / 2 + 0.07), 0, 0.04));
      marco.add(malla(new THREE.BoxGeometry(ancho + 0.28, 0.14, 0.1), blanco, 0, s * (alto / 2 + 0.07), 0.04));
    }
    marco.add(malla(new THREE.BoxGeometry(ancho + 0.5, 0.06, 0.36), blanco, 0, -alto / 2 - 0.02, 0.12));
    marco.add(malla(new THREE.BoxGeometry(ancho + 0.1, 0.09, 0.2), mat(0xf4f8ff, 0.9), 0, -alto / 2 + 0.03, -0.26, false));

    const vidrio = new THREE.MeshStandardMaterial({ map: escarcha(), color: 0xe8f2ff, transparent: true, opacity: 0.85, roughness: 0.15, depthWrite: false, side: THREE.DoubleSide });
    this.hojas = [-1, 1].map(s => {
      const hoja = new THREE.Group();
      hoja.position.set(s * ancho / 2, 0, -0.1);
      const w = ancho / 2 - 0.01, cx = -s * w / 2, g = 0.075;
      for (const q of [-1, 1]) {
        hoja.add(malla(new THREE.BoxGeometry(g, alto, 0.06), blanco, cx + q * (w / 2 - g / 2), 0, 0));
        hoja.add(malla(new THREE.BoxGeometry(w, g, 0.06), blanco, cx, q * (alto / 2 - g / 2), 0));
      }
      hoja.add(malla(new THREE.BoxGeometry(w, 0.035, 0.045), blanco, cx, 0, 0), malla(new THREE.BoxGeometry(0.035, alto, 0.045), blanco, cx, 0, 0));
      hoja.add(malla(new THREE.PlaneGeometry(w, alto), vidrio, cx, 0, 0, false));
      hoja.add(malla(new THREE.SphereGeometry(0.028, 14, 10), mat(0xc79a4b, 0.25, 1), cx - s * (w / 2 - g / 2), -0.05, 0.05, false));
      marco.add(hoja);
      return hoja;
    });
    this.zonaVentana = new THREE.Mesh(new THREE.PlaneGeometry(ancho + 0.3, alto + 0.3), new THREE.MeshBasicMaterial({ visible: false }));
    this.zonaVentana.position.z = 0.15;
    marco.add(this.zonaVentana);
    this.add(marco);
  }

  crearCortinas() {
    const tela = new THREE.MeshPhysicalMaterial({ color: 0x86111f, roughness: 0.85, sheen: 1, sheenColor: new THREE.Color(0xff6a6a), sheenRoughness: 0.45, side: THREE.DoubleSide });
    this.uniformsTela = { uViento: { value: 0 }, uTiempo: { value: 0 } };
    tela.onBeforeCompile = s => {
      Object.assign(s.uniforms, this.uniformsTela);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uViento, uTiempo;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          float cae = clamp(.5 - position.y / 2.7, 0., 1.);
          transformed.z += uViento * cae * cae * (.55 + .25 * sin(uTiempo * 4. + position.y * 3. + position.x * 5.));
          transformed.x += uViento * cae * .1 * sin(uTiempo * 3. + position.y * 2.);`);
    };
    for (const s of [-1, 1]) {
      const g = new THREE.PlaneGeometry(0.72, 2.7, 56, 26);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), cae = 0.5 - y / 2.7;
        // recogida hacia el lado, como con un lazo
        const cintura = Math.exp(-(((cae - 0.62) / 0.2) ** 2));
        p.setX(i, x * (1 - cintura * 0.55) + s * cintura * 0.13);
        p.setZ(i, Math.sin(x * 52) * 0.045 * (0.7 + cae * 0.6) + 0.03 * Math.sin(x * 21 + y));
      }
      g.computeVertexNormals();
      this.add(malla(g, tela, s * (VENTANA.ancho / 2 + 0.27), VENTANA.y - 0.02, PARED + 0.17));
      this.add(malla(new THREE.TorusGeometry(0.13, 0.018, 10, 30).scale(1.25, 0.5, 0.8), mat(0xc99a45, 0.4, 0.8), s * (VENTANA.ancho / 2 + 0.4), VENTANA.y - 0.35, PARED + 0.17, false));
    }
    const barra = malla(new THREE.CylinderGeometry(0.026, 0.026, 3.4, 14), mat(0xb8863b, 0.3, 1), 0, VENTANA.y + 1.34, PARED + 0.17);
    barra.rotation.z = Math.PI / 2;
    this.add(barra);
  }

  crearChimenea() {
    const g = new THREE.Group();
    g.position.set(3.05, 0, PARED);
    const piedra = (rx, ry) => new THREE.MeshStandardMaterial({ ...ladrillos(rx, ry), bumpScale: 3, roughness: 0.92 });
    for (const s of [-1, 1]) g.add(malla(new THREE.BoxGeometry(0.42, 1.5, 0.75), piedra(0.55, 1.6), s * 0.82, 0.75, 0.38));
    g.add(malla(new THREE.BoxGeometry(2.06, 0.42, 0.75), piedra(2.4, 0.5), 0, 1.45, 0.38));
    g.add(malla(new THREE.BoxGeometry(1.7, 2.6, 0.55), piedra(2, 3), 0, 2.95, 0.27));
    g.add(malla(new THREE.BoxGeometry(1.3, 1.3, 0.08), mat(0x120b08, 1), 0, 0.65, 0.05, false));
    g.add(malla(new THREE.BoxGeometry(2.4, 0.12, 0.95), new THREE.MeshStandardMaterial({ ...madera({ tono: [80, 44, 23], tablas: 2, semilla: 12 }), roughness: 0.55 }), 0, 1.72, 0.44));
    g.add(malla(new THREE.BoxGeometry(2.3, 0.08, 1.15), mat(0x4a403a, 0.9), 0, 0.04, 0.55));
    const corteza = mat(0x2c1a10, 1);
    for (const [x, y, z, r] of [[-0.12, 0.17, 0.36, 0.1], [0.14, 0.17, 0.5, -0.12], [0, 0.3, 0.42, 0.35]]) {
      const l = malla(new THREE.CylinderGeometry(0.075, 0.085, 0.85, 12), corteza, x, y, z);
      l.rotation.set(0, r, Math.PI / 2);
      g.add(l);
    }
    this.llamas = [[-0.24, 0.62], [0.02, 0.86], [0.26, 0.58], [-0.1, 0.5], [0.14, 0.7]].map(([x, h], i) => {
      const l = new Llama(h, 0.52);
      l.position.set(x, 0.24, 0.4 + (i % 3) * 0.05);
      g.add(l);
      return l;
    });
    this.brilloFuego = crearBrillo(0xff7a2c, 3, 0);
    this.brilloFuego.position.set(0, 0.65, 0.75);
    this.luzFuego = new THREE.PointLight(0xff7630, 0, 10, 1.4);
    this.luzFuego.position.set(0, 0.8, 1.35);
    g.add(this.brilloFuego, this.luzFuego);

    // Cuatro medias, una por cada integrante de la familia.
    const forma = new THREE.Shape();
    forma.moveTo(-0.09, 0); forma.lineTo(0.09, 0); forma.lineTo(0.09, -0.26);
    forma.bezierCurveTo(0.1, -0.32, 0.25, -0.3, 0.24, -0.4); forma.bezierCurveTo(0.23, -0.48, -0.09, -0.48, -0.09, -0.36); forma.closePath();
    const media = new THREE.ExtrudeGeometry(forma, { depth: 0.04, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.025, bevelSegments: 4 });
    [0xa3172a, 0x1d5a40, 0xa3172a, 0x1d5a40].forEach((c, i) => {
      const m = malla(media, mat(c, 0.95), -0.84 + i * 0.52, 1.6, 0.92);
      m.rotation.z = (this.azar() - 0.5) * 0.12;
      m.add(malla(new THREE.CapsuleGeometry(0.05, 0.17, 6, 14).rotateZ(Math.PI / 2), mat(0xf4efe6, 1), 0, 0.01, 0.02));
      g.add(m);
    });
    // Corona sobre la chimenea
    const corona = this.crearRamas(130, i => {
      const a = i / 130 * Math.PI * 2;
      return { p: [Math.cos(a) * 0.36, Math.sin(a) * 0.36, (this.azar() - 0.5) * 0.08], r: [this.azar() * 6, (this.azar() - 0.5) * 0.9, a + 1.1 + (this.azar() - 0.5)], s: 0.23 };
    });
    corona.position.set(0, 2.6, 0.62);
    for (let i = 0; i < 9; i++) { const a = i * 0.7; corona.add(malla(new THREE.SphereGeometry(0.035, 16, 12), mat(i % 3 ? 0xb3101f : 0xe0b04e, 0.2, 0.7), Math.cos(a) * 0.36, Math.sin(a) * 0.36, 0.1, false)); }
    g.add(corona);
    this.add(g);
  }

  /** Librero, sillón y una lámpara apagada en el lado izquierdo. */
  crearRincon() {
    const { azar } = this;
    const g = new THREE.Group();
    g.position.set(-3.25, 0, PARED + 0.24);
    const m = new THREE.MeshStandardMaterial({ ...madera({ tono: [74, 40, 21], tablas: 3, semilla: 21 }), roughness: 0.6 });
    for (const s of [-1, 1]) g.add(malla(new THREE.BoxGeometry(0.06, 3, 0.44), m, s * 0.9, 1.5, 0));
    for (let i = 0; i < 6; i++) g.add(malla(new THREE.BoxGeometry(1.8, 0.05, 0.44), m, 0, 0.08 + i * 0.58, 0));
    g.add(malla(new THREE.BoxGeometry(1.8, 3, 0.03), m, 0, 1.5, -0.21));
    const libros = [];
    for (let e = 0; e < 5; e++) for (let x = -0.84; x < 0.78;) {
      const w = 0.035 + azar() * 0.05, h = 0.3 + azar() * 0.18;
      if (azar() > 0.1) libros.push([x + w / 2, 0.105 + e * 0.58 + h / 2, w, h, (azar() - 0.5) * 0.06]);
      x += w + 0.004;
    }
    const colores = [0x6d1420, 0x1f4a38, 0x23375c, 0x8a5a24, 0xb99a63, 0x3c2a3c];
    const lote = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 0.3), mat(0xffffff, 0.75), libros.length);
    const o = new THREE.Object3D(), c = new THREE.Color();
    libros.forEach(([x, y, w, h, r], i) => {
      o.position.set(x, y, 0.02); o.scale.set(w, h, 1); o.rotation.z = r; o.updateMatrix();
      lote.setMatrixAt(i, o.matrix); lote.setColorAt(i, c.set(colores[azar() * colores.length | 0]).multiplyScalar(0.7 + azar() * 0.6));
    });
    lote.castShadow = lote.receiveShadow = true;
    g.add(lote);
    this.add(g);

    const tela = new THREE.MeshPhysicalMaterial({ color: 0x24503f, roughness: 0.9, sheen: 0.8, sheenColor: new THREE.Color(0x8fd0b0) });
    const s = new THREE.Group();
    const cojin = (w, h, d, x, y, z, rx = 0) => { const q = malla(new THREE.CapsuleGeometry(0.5, 0.35, 8, 20).scale(w, h / 1.35, d), tela, x, y, z); q.rotation.x = rx; s.add(q); };
    cojin(1.05, 0.42, 1, 0, 0.42, 0); cojin(1.05, 1.15, 0.4, 0, 0.92, -0.42, -0.14);
    for (const q of [-1, 1]) cojin(0.3, 0.68, 1, q * 0.56, 0.52, 0);
    const pata = mat(0x3a2113, 0.5);
    for (const x of [-0.45, 0.45]) for (const z of [-0.35, 0.38]) s.add(malla(new THREE.CylinderGeometry(0.035, 0.022, 0.2, 10), pata, x, 0.1, z));
    s.position.set(-3, 0, -0.9); s.rotation.y = 0.85;
    this.add(s);
  }

  crearMesa() {
    const g = new THREE.Group();
    g.position.set(0, 0, 0.25);
    const m = new THREE.MeshStandardMaterial({ ...madera({ tono: [104, 60, 32], tablas: 5, semilla: 15 }), bumpScale: 1.2, roughness: 0.38 });
    g.add(malla(torno([[0, MESA - 0.06], [0.78, MESA - 0.06], [0.82, MESA - 0.04], [0.82, MESA - 0.015], [0.8, MESA], [0, MESA]]), m));
    g.add(malla(new THREE.CircleGeometry(0.8, 60).rotateX(-Math.PI / 2), m, 0, MESA + 0.001, 0));
    g.add(malla(torno([[0, 0], [0.42, 0], [0.4, 0.05], [0.16, 0.1], [0.09, 0.2], [0.12, 0.42], [0.07, 0.6], [0.14, MESA - 0.06], [0, MESA - 0.06]]), m));
    g.add(malla(new THREE.CylinderGeometry(0.56, 0.56, 0.008, 60).translate(0, MESA + 0.005, 0), new THREE.MeshPhysicalMaterial({ color: 0x7d1522, roughness: 0.95, sheen: 1, sheenColor: new THREE.Color(0xff7777) })));

    // La vela se esconde a un lado distinto en cada visita.
    this.vela = new Vela();
    this.vela.position.set(Math.random() < 0.5 ? -0.36 : 0.36, MESA + 0.01, -0.02);
    g.add(this.vela);
    const otro = -Math.sign(this.vela.position.x);

    const taza = new THREE.Group();
    const loza = new THREE.MeshPhysicalMaterial({ color: 0xc02b35, roughness: 0.25, clearcoat: 1 });
    taza.add(malla(torno([[0, 0], [0.075, 0], [0.085, 0.02], [0.088, 0.17], [0.08, 0.17], [0.076, 0.03], [0, 0.03]]), loza));
    taza.add(malla(new THREE.TorusGeometry(0.045, 0.012, 10, 24), loza, 0.1, 0.09, 0));
    taza.add(malla(new THREE.CircleGeometry(0.078, 30).rotateX(-Math.PI / 2), mat(0x3b1d10, 0.35), 0, 0.145, 0, false));
    for (const [x, z] of [[0.02, 0.02], [-0.03, 0], [0.01, -0.035]]) taza.add(malla(new THREE.CapsuleGeometry(0.014, 0.012, 5, 10), mat(0xfff6ec, 0.9), x, 0.15, z, false));
    taza.position.set(otro * 0.4, MESA + 0.01, 0.12);
    g.add(taza);

    const libros = new THREE.Group();
    [[0.42, 0.06, 0.3, 0x1f4a38, 0.1], [0.37, 0.05, 0.27, 0x6d1420, -0.14]].reduce((y, [w, h, d, c, r]) => {
      const b = malla(new THREE.BoxGeometry(w, h, d), mat(c, 0.6), 0, y + h / 2, 0); b.rotation.y = r;
      const hojas = malla(new THREE.BoxGeometry(w - 0.02, h * 0.7, d + 0.004), mat(0xe8dcc0, 1), 0.012, y + h / 2, 0, false); hojas.rotation.y = r;
      libros.add(b, hojas);
      return y + h;
    }, 0);
    libros.position.set(otro * 0.28, MESA + 0.01, -0.36);
    g.add(libros);

    for (const [x, z, s] of [[0.02, 0.32, 1], [-otro * 0.13, -0.33, 0.85]]) {
      const pina = this.crearPina();
      pina.position.set(x, MESA + 0.06 * s, z); pina.scale.setScalar(s); pina.rotation.set(1.2, x * 5, 0.4);
      g.add(pina);
    }
    for (const [x, z, c, r] of [[-0.1, 0.42, 0xb3101f, 0.045], [0.17, 0.38, 0xe0b04e, 0.038], [-otro * 0.5, 0.36, 0xe0b04e, 0.042]]) {
      g.add(malla(new THREE.SphereGeometry(r, 28, 20), mat(c, 0.16, 0.85), x, MESA + r + 0.01, z));
    }
    const ramas = this.crearRamas(46, i => {
      const a = i * 2.4;
      return { p: [Math.cos(a) * 0.16 + 0.02, 0.02 + this.azar() * 0.03, Math.sin(a) * 0.09], r: [0, -a, 0.15 + this.azar() * 0.2], s: 0.22 };
    });
    ramas.position.set(0, MESA, 0.34);
    g.add(ramas);
    this.add(g);
  }

  crearPina() {
    const n = 72, l = new THREE.InstancedMesh(new THREE.SphereGeometry(0.026, 8, 6).scale(1, 0.32, 0.9).translate(0.018, 0, 0), mat(0x6a4226, 0.85), n);
    const o = new THREE.Object3D(); o.rotation.order = 'YXZ';
    for (let i = 0; i < n; i++) {
      const t = i / n, a = i * 2.39996, r = Math.sin((0.12 + t * 0.86) * Math.PI) * 0.045;
      o.position.set(Math.cos(a) * r, t * 0.15 - 0.07, -Math.sin(a) * r);
      o.rotation.set(0, a, 0.55); o.updateMatrix(); l.setMatrixAt(i, o.matrix);
    }
    l.castShadow = true;
    return l;
  }

  crearRamas(n, colocar) {
    this.matRama ??= new THREE.MeshStandardMaterial({ map: ramaPino(0), color: 0x9fb0a4, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.85 });
    const l = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 0.5).rotateX(-Math.PI / 2).translate(0.35, 0, 0), this.matRama, n);
    const o = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      const { p, r, s } = colocar(i);
      o.position.set(...p); o.rotation.set(...r); o.scale.setScalar(s * (0.8 + this.azar() * 0.5)); o.updateMatrix();
      l.setMatrixAt(i, o.matrix);
    }
    l.frustumCulled = false;
    return l;
  }

  /** Guirnalda de pino con luces alrededor de la ventana. */
  crearGuirnalda() {
    const curva = new THREE.CatmullRomCurve3([[-1.62, 2.5], [-1.5, 3.32], [-0.75, 3.2], [0, 3.36], [0.75, 3.2], [1.5, 3.32], [1.62, 2.5]].map(([x, y]) => new THREE.Vector3(x, y, PARED + 0.3)));
    const { azar } = this;
    this.add(this.crearRamas(330, i => {
      const t = i / 329, p = curva.getPoint(t), d = curva.getTangent(t);
      return { p: [p.x, p.y, p.z + (azar() - 0.5) * 0.06], r: [azar() * 6.3, (azar() - 0.5) * 1.3, Math.atan2(d.y, d.x) + (azar() - 0.5) * 1.5], s: 0.27 };
    }));
    const pos = [], color = [], c = new THREE.Color();
    const paleta = [0xffc46b, 0xff5a48, 0xffd9a0, 0x6fd08c, 0xffb04a, 0x7fc4ff];
    this.nLuces = 74;
    for (let i = 0; i < this.nLuces; i++) {
      const p = curva.getPoint(i / (this.nLuces - 1));
      pos.push(p.x + (azar() - 0.5) * 0.12, p.y + (azar() - 0.5) * 0.14, p.z + 0.09);
      color.push(...c.set(paleta[i % paleta.length]));
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
    this.focos = new THREE.Points(g, new THREE.PointsMaterial({ map: obtenerHalo(), size: 0.27, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    g.setDrawRange(0, 0);
    this.add(this.focos);
    for (let i = 0; i < 13; i++) {
      const p = curva.getPoint((i + 0.5) / 13);
      this.add(malla(new THREE.SphereGeometry(0.055, 22, 16), mat([0xb3101f, 0xe0b04e, 0xd9d4cc][i % 3], 0.17, 0.85), p.x, p.y - 0.1, p.z + 0.07, false));
    }
  }

  crearLetrero(datos) {
    const g = new TextGeometry('Feliz Navidad', { font: new Font(datos), size: 0.52, depth: 0.05, curveSegments: 7, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.007, bevelSegments: 3 });
    g.computeBoundingBox();
    const b = g.boundingBox;
    g.translate(-(b.min.x + b.max.x) / 2, -(b.min.y + b.max.y) / 2, 0);
    this.matLetrero = new THREE.MeshStandardMaterial({ color: 0xffcf73, metalness: 0.85, roughness: 0.25, emissive: 0xff9d2e, emissiveIntensity: 0 });
    const letrero = malla(g, this.matLetrero, 0, 3.8, PARED + 0.3);
    letrero.scale.setScalar(3.15 / (b.max.x - b.min.x));
    this.brilloLetrero = crearBrillo(0xffa744, 1, 0);
    this.brilloLetrero.scale.set(5, 1.7, 1);
    this.brilloLetrero.position.set(0, 3.8, PARED + 0.2);
    this.add(letrero, this.brilloLetrero);
  }

  /** De la vela sola al cuarto entero iluminado. */
  async iluminar(reloj) {
    reloj.animar(4.5, t => { this.ambiente.intensity = t * 15; });
    await reloj.esperar(0.8);
    reloj.animar(3, t => { this.fuego = t; });
    await reloj.esperar(0.9);
    await reloj.animar(3, t => { this.luces = t; });
  }

  abrirVentana(reloj) {
    reloj.animar(2.2, t => { this.viento = Math.sin(t * Math.PI * 0.5); });
    return reloj.animar(2.8, t => {
      this.hojas[0].rotation.y = t * 1.95;
      this.hojas[1].rotation.y = -t * 1.95;
    });
  }

  avanzar(t) {
    this.vela.avanzar(t);
    this.uniformsTela.uTiempo.value = t;
    this.uniformsTela.uViento.value = this.viento;
    const p = parpadeo(t * 0.8, 5);
    for (const l of this.llamas) { l.avanzar(t); l.vida = this.fuego; }
    this.luzFuego.intensity = this.fuego * 8 * p;
    this.brilloFuego.material.opacity = this.fuego * 0.24 * p;
    this.focos.geometry.setDrawRange(0, Math.ceil(limitar(this.luces * 1.25) * this.nLuces));
    this.focos.material.opacity = 0.85 + 0.15 * Math.sin(t * 2.4);
    const letras = suave(0.35, 1, this.luces);
    this.matLetrero.emissiveIntensity = letras * 0.62;
    this.brilloLetrero.material.opacity = letras * 0.2;
  }
}
