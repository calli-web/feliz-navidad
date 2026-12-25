// Llamas, fósforo, vela y partículas de luz.
import * as THREE from 'three';
import { malla, mezclar } from './util.js';
import { halo } from './texturas.js';

let texturaHalo;
export const obtenerHalo = () => (texturaHalo ??= halo());

export function crearBrillo(color, tamano, fuerza = 1) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({
    map: obtenerHalo(), color, opacity: fuerza, transparent: true,
    blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
  }));
  s.scale.setScalar(tamano);
  return s;
}

const VERTICE_LLAMA = /* glsl */`
  varying vec2 vUv;
  void main() {
    vUv = uv;
    // La llama siempre mira a la cámara, pero se mantiene vertical.
    vec3 centro = (modelMatrix * vec4(0., 0., 0., 1.)).xyz;
    vec3 haciaCamara = cameraPosition - centro;
    vec3 lado = normalize(vec3(haciaCamara.z, 0., -haciaCamara.x));
    float escala = length(modelMatrix[1].xyz);
    vec3 p = centro + lado * position.x * escala + vec3(0., position.y * escala, 0.);
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
  }`;

const FRAGMENTO_LLAMA = /* glsl */`
  uniform float uTiempo, uVida, uFase, uAncho;
  varying vec2 vUv;
  float azar(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float ruido(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(azar(i), azar(i + vec2(1, 0)), f.x), mix(azar(i + vec2(0, 1)), azar(i + vec2(1, 1)), f.x), f.y);
  }
  void main() {
    float t = uTiempo + uFase;
    float y = vUv.y;
    float x = (vUv.x - .5) * 2.;
    x += (ruido(vec2(uFase, y * 2.2 - t * 2.4)) - .5) * .75 * y * y + (ruido(vec2(t * .8, uFase)) - .5) * .35 * y;
    float alto = .86 + ruido(vec2(t * 3., uFase)) * .14;
    float h = y / alto;
    float ancho = uAncho * pow(max(h, 0.), .42) * pow(max(1. - h, 0.), .8) * 1.55;
    float d = abs(x) / max(ancho, .001);
    float cuerpo = smoothstep(1., .25, d) * step(h, 1.);
    float centro = smoothstep(.62, .0, d) * smoothstep(.85, .15, h);
    vec3 color = mix(vec3(1., .28, .03), vec3(1., .66, .2), cuerpo);
    color = mix(color, vec3(1., .93, .68), centro);
    color = mix(vec3(.12, .25, 1.), color, smoothstep(.02, .24, h));
    float hueco = 1. - .55 * smoothstep(.28, .0, length(vec2(x * 2.2, h - .16)));
    gl_FragColor = vec4(color * 1.25 * hueco, cuerpo * uVida * smoothstep(0., .06, h));
  }`;

export class Llama extends THREE.Mesh {
  constructor(alto = 0.2, ancho = 0.45) {
    super(new THREE.PlaneGeometry(alto * 0.8, alto).translate(0, alto / 2, 0), new THREE.ShaderMaterial({
      vertexShader: VERTICE_LLAMA, fragmentShader: FRAGMENTO_LLAMA,
      uniforms: { uTiempo: { value: 0 }, uVida: { value: 0 }, uFase: { value: Math.random() * 40 }, uAncho: { value: ancho } },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    }));
    this.frustumCulled = false;
  }
  set vida(v) { this.material.uniforms.uVida.value = v; this.visible = v > 0.01; }
  get vida() { return this.material.uniforms.uVida.value; }
  avanzar(tiempo) { this.material.uniforms.uTiempo.value = tiempo; }
}

/** Parpadeo natural de una llama. */
export const parpadeo = (t, fase = 0) =>
  0.9 + 0.06 * Math.sin(t * 11 + fase) + 0.05 * Math.sin(t * 23.7 + fase * 2) + 0.05 * Math.sin(t * 5.3 + fase * 3);

export class Fosforo extends THREE.Group {
  constructor() {
    super();
    const palito = malla(new THREE.BoxGeometry(0.016, 0.3, 0.016), new THREE.MeshStandardMaterial({ color: 0xd9b27c, roughness: 0.8 }), 0, -0.16, 0, false);
    const cabeza = malla(new THREE.SphereGeometry(0.018, 12, 10).scale(1, 1.4, 1), new THREE.MeshStandardMaterial({ color: 0x33110c, roughness: 0.9 }), 0, 0, 0, false);
    this.llama = new Llama(0.17);
    this.brillo = crearBrillo(0xff9a3c, 0.9, 0);
    this.luz = new THREE.PointLight(0xff9a4a, 0, 4, 1.8);
    this.luz.position.set(0, 0.1, 0.12);
    this.add(palito, cabeza, this.llama, this.brillo, this.luz);
    this.rotation.z = 0.35;
    this.destino = new THREE.Vector3();
    this.vida = 0;
  }
  avanzar(dt, t) {
    this.position.lerp(this.destino, 1 - Math.exp(-dt * 11));
    this.llama.avanzar(t);
    this.llama.vida = this.vida;
    this.brillo.material.opacity = this.vida * 0.42 * parpadeo(t);
    this.luz.intensity = this.vida * 1.7 * parpadeo(t);
  }
}

/** Vela de cera con gotas, sobre un candelero de bronce. */
export class Vela extends THREE.Group {
  constructor() {
    super();
    const bronce = new THREE.MeshStandardMaterial({ color: 0xb8863b, metalness: 1, roughness: 0.28 });
    const perfil = puntos => new THREE.LatheGeometry(puntos.map(p => new THREE.Vector2(...p)), 48);
    this.add(malla(perfil([[0, 0], [0.17, 0], [0.185, 0.012], [0.19, 0.03], [0.175, 0.026], [0.1, 0.022], [0.062, 0.03], [0.05, 0.05], [0.066, 0.07], [0.07, 0.09], [0.055, 0.092], [0, 0.092]]), bronce));
    const asa = malla(new THREE.TorusGeometry(0.04, 0.009, 10, 28), bronce, 0.215, 0.04, 0);
    this.add(asa);

    this.cera = new THREE.MeshStandardMaterial({ color: 0xf3e6cc, roughness: 0.5, emissive: 0xff7a2a, emissiveIntensity: 0 });
    // La cera brilla por dentro cerca de la llama.
    this.cera.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vAlto;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAlto = position.y;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vAlto;')
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= smoothstep(.12, .46, vAlto) * smoothstep(.12, .46, vAlto);');
    };
    const R = 0.058;
    this.add(malla(perfil([[0, 0.08], [R, 0.08], [R * 1.02, 0.2], [R * 0.98, 0.42], [R * 1.03, 0.45], [R * 0.86, 0.46], [R * 0.6, 0.445], [0, 0.44]]), this.cera));
    for (const [a, largo] of [[0.4, 0.17], [1.5, 0.08], [2.3, 0.24], [3.6, 0.12], [4.7, 0.2], [5.5, 0.07]]) {
      const gota = malla(new THREE.CapsuleGeometry(0.011, largo, 5, 10), this.cera, Math.cos(a) * R * 0.95, 0.442 - largo / 2, Math.sin(a) * R * 0.95, false);
      this.add(gota);
    }
    this.add(malla(new THREE.CylinderGeometry(0.004, 0.005, 0.045, 8), new THREE.MeshStandardMaterial({ color: 0x1c1512 }), 0, 0.465, 0, false));

    this.llama = new Llama(0.2);
    this.llama.position.y = 0.468;
    this.brillo = crearBrillo(0xffa348, 1.5, 0);
    this.brillo.position.y = 0.56;
    this.luz = new THREE.PointLight(0xffa04d, 0, 14, 1.5);
    this.luz.position.y = 0.66;
    this.luz.castShadow = true;
    this.luz.shadow.mapSize.set(512, 512);
    this.luz.shadow.radius = 5;
    this.luz.shadow.bias = -0.002;
    this.luz.shadow.normalBias = 0.03;
    this.luz.shadow.camera.near = 0.14;
    this.add(this.llama, this.brillo, this.luz);
    this.vida = 0;
    this.potencia = 1;
  }
  get mecha() { return this.localToWorld(new THREE.Vector3(0, 0.49, 0)); }
  avanzar(t) {
    const p = parpadeo(t, 2);
    this.llama.avanzar(t);
    this.llama.vida = this.vida;
    this.cera.emissiveIntensity = this.vida * 0.55 * p;
    this.brillo.material.opacity = this.vida * 0.4 * p;
    this.luz.intensity = this.vida * this.potencia * 5 * p;
  }
}

/** Chispas que nacen en un punto, vuelan y se apagan. */
export class Chispas extends THREE.Points {
  constructor(maximo = 900) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(maximo * 3), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(maximo * 3), 3));
    super(g, new THREE.PointsMaterial({ map: obtenerHalo(), size: 0.16, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    this.frustumCulled = false;
    this.lista = Array.from({ length: maximo }, () => ({ vida: 0, dura: 1, p: new THREE.Vector3(0, -99, 0), v: new THREE.Vector3(), c: new THREE.Color(), peso: 1 }));
    this.siguiente = 0;
  }
  estallar(punto, { cuantas = 90, fuerza = 2.4, dura = 1.5, colores = [0xffd27a, 0xffffff, 0xff8a5c], peso = 1.6, arriba = 1 } = {}) {
    for (let i = 0; i < cuantas; i++) {
      const s = this.lista[this.siguiente];
      this.siguiente = (this.siguiente + 1) % this.lista.length;
      s.p.copy(punto);
      s.v.randomDirection().multiplyScalar(fuerza * mezclar(0.35, 1, Math.random()));
      s.v.y += arriba;
      s.c.set(colores[i % colores.length]);
      s.vida = s.dura = dura * mezclar(0.6, 1.2, Math.random());
      s.peso = peso;
    }
  }
  avanzar(dt) {
    const p = this.geometry.attributes.position, c = this.geometry.attributes.color;
    let vivas = false;
    this.lista.forEach((s, i) => {
      if (s.vida <= 0) return;
      vivas = true;
      s.vida -= dt;
      s.v.multiplyScalar(Math.exp(-dt * 1.3));
      s.v.y -= s.peso * dt;
      s.p.addScaledVector(s.v, dt);
      const k = Math.max(0, s.vida / s.dura) * 1.6;
      p.setXYZ(i, s.p.x, s.p.y, s.p.z);
      c.setXYZ(i, s.c.r * k, s.c.g * k, s.c.b * k);
    });
    this.visible = vivas;
    p.needsUpdate = c.needsUpdate = true;
  }
}
