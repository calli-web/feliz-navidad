// El árbol: crece rama por rama y después se adorna solo.
import * as THREE from 'three';
import { crearAzar, limitar, malla, mezclar, Ritmo, suave } from './util.js';
import { destello, ramaPino } from './texturas.js';
import { obtenerHalo } from './fuego.js';

export const ALTO = 6.6;
const radio = u => 2.45 * (1 - u) ** 0.88 + 0.1; // u: 0 abajo, 1 arriba
const altura = u => 0.75 + u * (ALTO - 0.85);

/** Tarjeta de rama curvada, con la base en el origen y la punta en +X. */
function geometriaRama() {
  const g = new THREE.PlaneGeometry(1, 0.56, 4, 1).rotateX(-Math.PI / 2).translate(0.5, 0, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    p.setY(i, -0.2 * x + 0.24 * x * x - Math.abs(p.getZ(i)) * 0.22);
  }
  // Normales hacia arriba y afuera: la copa recibe la luz como un volumen.
  const n = g.attributes.normal;
  for (let i = 0; i < n.count; i++) n.setXYZ(i, 0.75, 0.62, p.getZ(i) * 0.8);
  return g;
}

/** Cambia un material para que cada copia crezca a su tiempo y se mueva con el viento. */
export function materialRama(uniforms, nieve) {
  const m = new THREE.MeshStandardMaterial({ map: ramaPino(nieve), alphaTest: 0.32, side: THREE.DoubleSide, roughness: 0.85, envMapIntensity: 0.7 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aDemora; uniform float uCrece, uTiempo;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float k = clamp((uCrece * 1.3 - aDemora) / .3, 0., 1.);
        float q = k - 1.; k = 1. + 2.2 * q * q * q + 1.2 * q * q;
        transformed *= k;
        transformed.y += sin(uTiempo * 1.3 + aDemora * 25. + position.x * 2.) * .018 * position.x;`);
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);');
  };
  return m;
}

export class Arbol extends THREE.Group {
  constructor(movil) {
    super();
    this.azar = crearAzar(2412);
    this.uniforms = { uCrece: { value: 0 }, uTiempo: { value: 0 }, uLuces: { value: 0 }, uTamano: { value: 1 } };
    this.crearTronco();
    this.crearRamas(movil ? 1500 : 2300);
    this.crearEsferas(movil ? 96 : 130);
    this.crearGuirnalda();
    this.crearLuces(movil ? 300 : 420);
    this.crearEstrella();
    this.crearPolvo();
    this.luz = new THREE.PointLight(0xffb765, 0, 16, 1.5);
    this.luz.position.set(0, 2.6, 4.6); // la escena la coloca: no gira con el árbol
  }

  crearTronco() {
    this.tronco = malla(new THREE.CylinderGeometry(0.05, 0.24, ALTO, 14, 6).translate(0, ALTO / 2, 0), new THREE.MeshStandardMaterial({ color: 0x3a2415, roughness: 1 }));
    // Relleno oscuro para que no se vea el cielo a través de la copa.
    this.relleno = malla(new THREE.ConeGeometry(1.25, ALTO - 1.1, 14, 1, true).translate(0, (ALTO - 1.1) / 2 + 0.85, 0), new THREE.MeshStandardMaterial({ color: 0x04120c, roughness: 1, envMapIntensity: 0.1 }), 0, 0, 0, false);
    this.tronco.scale.setScalar(0.001);
    this.relleno.scale.setScalar(0.001);
    this.add(this.tronco, this.relleno);
  }

  crearRamas(cuantas) {
    const { azar } = this;
    const g = geometriaRama();
    const demora = new Float32Array(cuantas);
    const ramas = new THREE.InstancedMesh(g, materialRama(this.uniforms, 0.13), cuantas);
    const o = new THREE.Object3D(); o.rotation.order = 'YZX';
    const c = new THREE.Color();
    for (let i = 0; i < cuantas; i++) {
      // Las primeras 90 forman la punta; las demás se reparten por la copa.
      const crudo = i < 90 ? mezclar(0.84, 0.985, azar()) : 1 - Math.sqrt(azar());
      const pisos = 13;
      // Las ramas se agrupan por pisos, como en un abeto de verdad.
      const u = limitar(mezclar(crudo, (Math.floor(crudo * pisos) + 0.5) / pisos, 0.4), 0, 0.985);
      const R = radio(u) * mezclar(0.86, 1.08, azar());
      const dentro = azar() ** 0.75 * 0.68;
      const a = i * 2.39996 + azar() * 0.6;
      o.position.set(Math.cos(a) * R * dentro, altura(u) - dentro * R * 0.2, -Math.sin(a) * R * dentro);
      const punta = suave(0.86, 1, u);
      o.rotation.set((azar() - 0.5) * 0.9, a, mezclar(-0.22 + (azar() - 0.5) * 0.3, 0.95, punta));
      const largo = Math.max(R * (1 - dentro) * 1.05, 0.34);
      o.scale.set(largo, largo * 0.8 + 0.2, largo * 0.75 + 0.35);
      o.updateMatrix();
      ramas.setMatrixAt(i, o.matrix);
      const claro = mezclar(0.4, 1.3, dentro / 0.68) * mezclar(0.85, 1.15, azar());
      ramas.setColorAt(i, c.setRGB(claro * 0.96, claro, claro * 0.94));
      demora[i] = u * 0.92 + azar() * 0.08;
    }
    g.setAttribute('aDemora', new THREE.InstancedBufferAttribute(demora, 1));
    ramas.frustumCulled = false;
    ramas.receiveShadow = true;
    this.add(ramas);
  }

  /** Reparte puntos sobre la copa. */
  punto(u, a, fuera = 0.97) {
    const R = radio(u) * fuera;
    return new THREE.Vector3(Math.cos(a) * R, altura(u) - R * 0.16, Math.sin(a) * R);
  }

  crearEsferas(cuantas) {
    const { azar } = this;
    this.esferas = [];
    const paleta = [0xb3101f, 0xd9a33a, 0xe8e4dc, 0x8c0c1c, 0xe0b04e, 0x14633f];
    const g = new THREE.SphereGeometry(1, 24, 18);
    const mate = new THREE.MeshPhysicalMaterial({ metalness: 0.75, roughness: 0.17, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.5 });
    this.mallaEsferas = new THREE.InstancedMesh(g, mate, cuantas);
    this.mallaTapas = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.24, 0.24, 12), new THREE.MeshStandardMaterial({ color: 0xe6bd62, metalness: 1, roughness: 0.3 }), cuantas);
    for (let i = 0; i < cuantas; i++) {
      const u = limitar(1 - Math.sqrt((i + 0.5) / cuantas), 0.0, 0.93);
      const p = this.punto(u, i * 2.39996 + azar() * 0.3, 0.98 + azar() * 0.07);
      this.esferas.push({ p, r: mezclar(0.075, 0.145, azar()) * mezclar(1.1, 0.7, u), u });
      this.mallaEsferas.setColorAt(i, new THREE.Color(paleta[azar() * paleta.length | 0]));
    }
    this.mallaEsferas.frustumCulled = this.mallaTapas.frustumCulled = false;
    this.add(this.mallaEsferas, this.mallaTapas);
    this.colocarEsferas(0);
  }

  colocarEsferas(avance) {
    const o = new THREE.Object3D();
    this.esferas.forEach(({ p, r, u }, i) => {
      const k = limitar((avance * 1.25 - u) / 0.25);
      const s = r * Math.max(0.0001, Ritmo.rebote(k) * (k > 0));
      o.position.copy(p); o.position.y += (1 - k) * 0.5 - r;
      o.scale.setScalar(s); o.updateMatrix();
      this.mallaEsferas.setMatrixAt(i, o.matrix);
      o.position.y += s * 1.05; o.updateMatrix();
      this.mallaTapas.setMatrixAt(i, o.matrix);
    });
    this.mallaEsferas.instanceMatrix.needsUpdate = this.mallaTapas.instanceMatrix.needsUpdate = true;
  }

  /** Collar de cuentas doradas en espiral. */
  crearGuirnalda() {
    const cuantas = 760, vueltas = 7.5;
    this.guirnalda = new THREE.InstancedMesh(new THREE.SphereGeometry(0.03, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffcf70, metalness: 1, roughness: 0.22, envMapIntensity: 1.8 }), cuantas);
    const o = new THREE.Object3D();
    for (let i = 0; i < cuantas; i++) {
      const u = 1 - Math.sqrt(1 - i / cuantas * 0.985);
      const a = u * vueltas * Math.PI * 2;
      o.position.copy(this.punto(u, a, 1.02));
      o.position.y += Math.abs(Math.sin(a * 2.5)) * 0.13 - 0.1;
      o.updateMatrix();
      this.guirnalda.setMatrixAt(i, o.matrix);
    }
    this.guirnalda.count = 0;
    this.guirnalda.frustumCulled = false;
    this.add(this.guirnalda);
  }

  crearLuces(cuantas) {
    const { azar } = this;
    const pos = [], color = [], fase = [];
    const paleta = [0xffc46b, 0xffd9a0, 0xffb04a, 0xff5a48, 0x7fc4ff, 0xffe2b8];
    const c = new THREE.Color();
    for (let i = 0; i < cuantas; i++) {
      const u = limitar(1 - Math.sqrt((i + 0.5) / cuantas), 0, 0.97);
      pos.push(...this.punto(u, i * 2.39996 * 1.7 + azar(), 0.9 + azar() * 0.14));
      color.push(...c.set(paleta[azar() * paleta.length | 0]));
      fase.push(u, azar() * 6.3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
    g.setAttribute('aFase', new THREE.Float32BufferAttribute(fase, 2));
    const puntos = new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms: { ...this.uniforms, uHalo: { value: obtenerHalo() } },
      vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */`
        attribute vec2 aFase; uniform float uTiempo, uLuces, uTamano; varying vec3 vColor; varying float vFuerza;
        void main() {
          vColor = color;
          float prende = smoothstep(aFase.x, aFase.x + .08, uLuces * 1.1);
          vFuerza = prende * (.62 + .38 * sin(uTiempo * 1.9 + aFase.y));
          vec4 mv = modelViewMatrix * vec4(position, 1.);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = uTamano * .34 / -mv.z * (.75 + .25 * vFuerza);
        }`,
      fragmentShader: /* glsl */`
        uniform sampler2D uHalo; varying vec3 vColor; varying float vFuerza;
        void main() {
          float a = texture2D(uHalo, gl_PointCoord).a;
          float centro = smoothstep(.16, .06, length(gl_PointCoord - .5));
          gl_FragColor = vec4(mix(vColor, vec3(1., .96, .88), centro) * (a * 1.1 + centro * 1.6), a * vFuerza);
          #include <colorspace_fragment>
        }`,
    }));
    puntos.frustumCulled = false;
    this.add(puntos);
  }

  crearEstrella() {
    const forma = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = i * Math.PI / 5 + Math.PI / 2, r = i % 2 ? 0.15 : 0.36;
      forma[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
    }
    const g = new THREE.ExtrudeGeometry(forma, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.05, bevelSegments: 1 }).translate(0, 0, -0.015);
    this.estrella = new THREE.Group();
    this.estrella.position.y = ALTO + 0.18;
    this.cuerpoEstrella = malla(g, new THREE.MeshStandardMaterial({ color: 0xffd36a, metalness: 0.9, roughness: 0.2, emissive: 0xffa526, emissiveIntensity: 0.7, flatShading: true }), 0, 0, 0, false);
    this.rayos = new THREE.Sprite(new THREE.SpriteMaterial({ map: destello(), color: 0xffdfa0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, opacity: 0 }));
    this.rayos.scale.setScalar(3.4);
    this.estrella.add(this.cuerpoEstrella, this.rayos);
    this.estrella.visible = false;
    this.add(this.estrella);
  }

  /** Espiral de luz que sube mientras el árbol crece. */
  crearPolvo() {
    const n = 700, datos = new Float32Array(n * 3);
    for (let i = 0; i < datos.length; i++) datos[i] = this.azar();
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(datos, 3));
    this.polvo = new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms: { ...this.uniforms, uHalo: { value: obtenerHalo() }, uAvance: { value: 0 } },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */`
        uniform float uAvance, uTiempo, uTamano; varying float vA;
        void main() {
          float cola = position.x * position.x * .38;
          float t = uAvance * 1.4 - cola;
          float brazo = floor(position.y * 3.) * 2.094;
          float r = (2.9 * (1. - t) + .25) + (position.z - .5) * .5 * (1. + cola * 3.);
          float a = t * 17. + brazo;
          vec3 p = vec3(cos(a) * r, t * 7.2 + (position.y * 3. - floor(position.y * 3.) - .5) * .5 - cola, sin(a) * r);
          vA = step(0., t) * step(t, 1.02) * (1. - cola * 2.5) * (.6 + .4 * sin(uTiempo * 9. + position.z * 40.));
          vec4 mv = modelViewMatrix * vec4(p, 1.);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = uTamano * (.09 + .16 * position.z) / -mv.z;
        }`,
      fragmentShader: /* glsl */`
        uniform sampler2D uHalo; varying float vA;
        void main() { float a = texture2D(uHalo, gl_PointCoord).a; gl_FragColor = vec4(vec3(1., .8, .45) * 1.5, a * vA); }`,
    }));
    this.polvo.frustumCulled = false;
    this.polvo.visible = false;
    this.add(this.polvo);
  }

  /** Va de semilla (0) a árbol completo (1). */
  crecer(t) {
    this.uniforms.uCrece.value = t;
    this.tronco.scale.set(mezclar(0.12, 1, t), Math.max(0.001, t), mezclar(0.12, 1, t));
    this.relleno.scale.set(suave(0.1, 1, t) + 0.001, t + 0.001, suave(0.1, 1, t) + 0.001);
    this.polvo.visible = t > 0 && t < 1;
    this.polvo.material.uniforms.uAvance.value = t;
  }

  async adornar(reloj, sonido, chispas) {
    let ultima = 0;
    const cuentas = this.guirnalda.instanceMatrix.count;
    reloj.animar(3.4, t => { this.guirnalda.count = t * cuentas | 0; });
    await reloj.esperar(0.9);
    const bolas = reloj.animar(4.2, t => {
      this.colocarEsferas(t);
      if (t * 16 > ultima && t < 1) sonido.adorno(ultima++ * 3);
    }, Ritmo.lineal);
    await reloj.esperar(1.8);
    const luces = reloj.animar(3.4, t => { this.uniforms.uLuces.value = t; this.luz.intensity = t * 7; });
    await Promise.all([bolas, luces]);
    this.estrella.visible = true;
    await reloj.animar(1.5, t => {
      this.estrella.position.y = ALTO + 0.18 + (1 - t) * 3.4;
      this.estrella.rotation.y = (1 - t) * 12;
      this.rayos.material.opacity = t * 0.5;
    }, Ritmo.salir);
    sonido.estrella();
    chispas.estallar(this.estrella.getWorldPosition(new THREE.Vector3()), { cuantas: 220, fuerza: 5.5, dura: 2.4, peso: 1.1 });
    reloj.animar(1.4, t => {
      this.rayos.scale.setScalar(3.4 + Math.sin(t * Math.PI) * 5);
      this.rayos.material.opacity = 0.5 + Math.sin(t * Math.PI) * 0.5;
      this.quieta = t === 1;
    });
  }

  avanzar(t, tamanoPunto) {
    this.uniforms.uTiempo.value = t;
    this.uniforms.uTamano.value = tamanoPunto;
    if (this.quieta) {
      this.estrella.rotation.y = Math.sin(t * 0.5) * 0.45;
      this.rayos.material.opacity = 0.5 + 0.09 * Math.sin(t * 2.1);
    }
  }
}
