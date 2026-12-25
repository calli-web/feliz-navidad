// La noche afuera: cielo, montañas nevadas, bosque, casitas y nieve.
import * as THREE from 'three';
import { crearAzar, malla, mezclar, suave } from './util.js';
import { pinoLejano } from './texturas.js';
import { crearBrillo, obtenerHalo } from './fuego.js';

export const ARBOL_Z = -21;
export const SUELO = -0.35;

/** Altura de la nieve en cada punto: plana junto al árbol, con lomas alrededor. */
function altura(x, z) {
  const d = Math.hypot(x * 0.9, z - ARBOL_Z);
  const lomas = Math.sin(x * 0.16 + 1.3) * Math.cos(z * 0.12) * 0.9 + Math.sin(x * 0.37 + z * 0.21) * 0.3 + suave(18, 60, d) * 3.2;
  return SUELO + lomas * suave(6, 20, d) * suave(-3, -9, z) + Math.sin(x * 1.7) * Math.cos(z * 1.4) * 0.03;
}

export class Exterior extends THREE.Group {
  constructor(movil) {
    super();
    this.azar = crearAzar(1225);
    this.uniforms = { uTiempo: { value: 0 }, uTamano: { value: 1 } };
    this.crearCielo();
    this.crearMontanas();
    this.crearSuelo();
    this.crearBosque(movil ? 90 : 150);
    this.crearCasitas();
    this.crearFugaz();
    this.crearNieve(movil ? 4200 : 8000);

    this.luna = new THREE.DirectionalLight(0xa9c4ff, 0);
    this.luna.position.set(-9, 15, ARBOL_Z + 12);
    this.luna.target.position.set(0, 0, ARBOL_Z + 1.5);
    this.luna.castShadow = true;
    this.luna.shadow.mapSize.set(1024, 1024);
    Object.assign(this.luna.shadow.camera, { left: -5, right: 5, top: 8, bottom: -5, near: 4, far: 34 });
    this.luna.shadow.radius = 4;
    this.luna.shadow.normalBias = 0.03;
    this.cielo = new THREE.HemisphereLight(0x7f9fe0, 0x3a4668, 0);
    this.add(this.luna, this.luna.target, this.cielo);
  }

  crearCielo() {
    this.add(new THREE.Mesh(new THREE.SphereGeometry(170, 32, 24), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.uniforms,
      vertexShader: 'varying vec3 vP; void main() { vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: /* glsl */`
        varying vec3 vP; uniform float uTiempo;
        float azar(vec3 p) { return fract(sin(dot(p, vec3(12.99, 78.23, 37.72))) * 43758.55); }
        void main() {
          vec3 d = normalize(vP);
          float h = clamp(d.y, 0., 1.);
          vec3 c = mix(vec3(.075, .13, .27), vec3(.012, .028, .09), smoothstep(0., .42, h));
          c = mix(c, vec3(.004, .009, .034), smoothstep(.35, 1., h));
          // aurora muy suave
          float o = sin(d.x * 7. + uTiempo * .07 + sin(d.x * 15. - uTiempo * .1) * .5) * .5 + .5;
          c += vec3(.02, .13, .12) * o * smoothstep(.12, .3, h) * smoothstep(.62, .3, h);
          vec3 q = d * 150., celda = floor(q);
          float e = azar(celda);
          float r = length(fract(q) - .5);
          float estrella = step(.9955, e) * smoothstep(.42, .0, r) * (.6 + .4 * sin(uTiempo * 2. + e * 900.));
          c += vec3(.85, .92, 1.) * estrella * smoothstep(.06, .3, h) * 1.3;
          gl_FragColor = vec4(c, 1.);
          #include <colorspace_fragment>
        }`,
    })));
    const luna = new THREE.Mesh(new THREE.CircleGeometry(4.2, 48), new THREE.MeshBasicMaterial({ color: 0xf6f1dc, fog: false }));
    luna.position.set(-34, 62, -125);
    luna.lookAt(0, 3, -8);
    const aura = crearBrillo(0xaac6ff, 46, 0.55);
    aura.position.copy(luna.position).multiplyScalar(1.04);
    aura.renderOrder = -3;
    this.add(luna, aura);
  }

  crearMontanas() {
    const { azar } = this;
    [[-128, 46, 0x243a66, 0x93aedb], [-100, 25, 0x172a4e, 0x6e8cbf]].forEach(([z, alto, base, nieve], capa) => {
      const n = 220, pos = [], col = [], idx = [];
      const A = new THREE.Color(base), B = new THREE.Color(nieve), c = new THREE.Color();
      const f = Array.from({ length: 6 }, () => azar() * 6.3);
      const pisos = 7;
      for (let i = 0; i <= n; i++) {
        const x = (i / n - 0.5) * 340;
        let h = 0.5;
        for (let k = 0; k < 6; k++) h += (1 - Math.abs(Math.sin(x * 0.014 * 1.9 ** k + f[k]))) / 1.95 ** k * 0.62 - 0.27 / 1.95 ** k;
        h = Math.max(0.1, h) * alto;
        for (let j = 0; j <= pisos; j++) {
          const t = j / pisos;
          pos.push(x + (azar() - 0.5) * 1.4, h * t - 4, z + (azar() - 0.5) * 2);
          const blanco = suave(0.35, 1, t + (azar() - 0.5) * 0.4) * (0.45 + 0.55 * (Math.sin(x * 0.4 + f[1]) > -0.2));
          col.push(...c.copy(A).lerp(B, blanco));
          if (i < n && j < pisos) { const q = i * (pisos + 1) + j; idx.push(q, q + pisos + 1, q + 1, q + 1, q + pisos + 1, q + pisos + 2); }
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      g.setIndex(idx);
      this.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false })));
      this.children.at(-1).renderOrder = -2 + capa;
    });
  }

  crearSuelo() {
    const g = new THREE.PlaneGeometry(150, 108, 130, 110).rotateX(-Math.PI / 2).translate(0, 0, -57.3);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, altura(p.getX(i), p.getZ(i)));
    g.computeVertexNormals();
    const m = new THREE.MeshStandardMaterial({ color: 0xdfeaff, roughness: 0.82, envMapIntensity: 0.5 });
    m.onBeforeCompile = s => {
      s.uniforms.uTiempo = this.uniforms.uTiempo;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMundo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMundo = position;');
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', `#include <common>
          varying vec3 vMundo; uniform float uTiempo;
          float azarN(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
          float ruidoN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
            return mix(mix(azarN(i), azarN(i + vec2(1, 0)), f.x), mix(azarN(i + vec2(0, 1)), azarN(i + vec2(1, 1)), f.x), f.y); }`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          float lejos = smoothstep(30., 6., length(vViewPosition));
          vec2 q = vMundo.xz;
          vec2 dn = vec2(ruidoN(q * 9.) + ruidoN(q * 27.) * .5, ruidoN(q * 9. + 40.) + ruidoN(q * 27. + 70.) * .5) - .75;
          normal = normalize(normal + (viewMatrix * vec4(dn.x, 0., dn.y, 0.)).xyz * .32 * lejos);`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          vec2 gr = floor(vMundo.xz * 42.); float br = azarN(gr);
          totalEmissiveRadiance += vec3(.7, .85, 1.) * step(.994, br) * pow(.5 + .5 * sin(uTiempo * 2. + br * 4000. + vViewPosition.x * 9.), 6.) * smoothstep(16., 5., length(vViewPosition)) * .8;`);
    };
    const suelo = malla(g, m);
    suelo.castShadow = false;
    this.add(suelo);
  }

  crearBosque(n) {
    const { azar } = this;
    const lotes = [1, 2, 3].map(s => {
      const g = new THREE.PlaneGeometry(1, 2).translate(0, 1, 0);
      return new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ map: pinoLejano(s * 17), alphaTest: 0.4, side: THREE.DoubleSide, color: 0x9db4e6 }), n);
    });
    const o = new THREE.Object3D();
    for (const lote of lotes) {
      for (let i = 0; i < n; i++) {
        let x, z;
        do { x = (azar() * 2 - 1) * 62; z = -10 - azar() * 72; }
        while (Math.abs(x) < 5.5 + Math.max(0, -z - 24) * 0.02 + (z > -34 ? 2.5 : 0) || (z > -34 && Math.abs(x) < 7.5));
        const h = mezclar(2.6, 5.4, azar());
        o.position.set(x, altura(x, z) - 0.15, z);
        o.rotation.y = Math.atan2(-x, -4 - z);
        o.scale.set(h * 0.62 * (azar() < 0.5 ? -1 : 1), h, 1);
        o.updateMatrix();
        lote.setMatrixAt(i, o.matrix);
      }
      lote.frustumCulled = false;
      this.add(lote);
    }
  }

  /** Un pueblito con ventanas encendidas a lo lejos. */
  crearCasitas() {
    const pared = new THREE.MeshStandardMaterial({ color: 0x4a2f20, roughness: 1 });
    const nieve = new THREE.MeshStandardMaterial({ color: 0xdfe9fb, roughness: 1 });
    const ventana = new THREE.MeshBasicMaterial({ color: 0xffc061 });
    const techo = new THREE.Shape([[-1.5, 0], [1.5, 0], [0, 1.25]].map(p => new THREE.Vector2(...p)));
    const gTecho = new THREE.ExtrudeGeometry(techo, { depth: 2.7, bevelEnabled: false }).translate(0, 0, -1.35);
    for (const [x, z, r, e] of [[-11.5, -40, 0.5, 1.15], [10.5, -43, -0.45, 1.2], [16.5, -48, -0.3, 1], [-17.5, -47, 0.3, 1.1], [5.8, -52, -0.1, 1.05]]) {
      const c = new THREE.Group();
      c.add(malla(new THREE.BoxGeometry(2.4, 1.5, 2.3), pared, 0, 0.75, 0, false), malla(gTecho, nieve, 0, 1.45, 0, false), malla(new THREE.BoxGeometry(0.35, 0.9, 0.35), pared, 0.7, 2.2, 0, false));
      for (const q of [-0.6, 0.6]) c.add(malla(new THREE.PlaneGeometry(0.46, 0.56), ventana, q, 0.85, 1.16, false));
      const b = crearBrillo(0xffa040, 5, 0.42); b.position.set(0, 0.9, 1.5); c.add(b);
      c.position.set(x, altura(x, z) - 0.1, z); c.rotation.y = r; c.scale.setScalar(e);
      this.add(c);
    }
  }

  /** Copos que caen y dan la vuelta dentro de una caja que sigue a la cámara. */
  crearNieve(n) {
    const pos = new Float32Array(n * 3), dato = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      pos.set([this.azar(), this.azar(), this.azar()], i * 3);
      dato.set([this.azar(), this.azar() * 6.3], i * 2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aDato', new THREE.BufferAttribute(dato, 2));
    this.nieve = new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms: { ...this.uniforms, uHalo: { value: obtenerHalo() }, uAdentro: { value: 0 }, uRafaga: { value: 0 } },
      transparent: true, depthWrite: false,
      vertexShader: /* glsl */`
        attribute vec2 aDato; uniform float uTiempo, uTamano, uAdentro, uRafaga; varying float vA;
        void main() {
          vec3 caja = vec3(26., 13., 26.);
          vec3 p = position * caja;
          p.y -= uTiempo * (.55 + aDato.x * .75);
          p.x += sin(uTiempo * .6 + aDato.y) * .5 + uTiempo * .22;
          p.z += cos(uTiempo * .5 + aDato.y) * .4;
          vec3 centro = vec3(cameraPosition.x, cameraPosition.y + 1.5, cameraPosition.z - 9.);
          p = mod(p - centro + caja * .5, caja) - caja * .5 + centro;
          // La mitad de los copos solo aparece cuando alguien toca la pantalla.
          float extra = fract(aDato.y * 7.31) * .5;
          float hay = position.x + extra > .75 ? smoothstep(extra, extra + .3, uRafaga) : 1.;
          vec4 mv = viewMatrix * vec4(p, 1.);
          gl_Position = projectionMatrix * mv;
          // sin nieve dentro del cuarto
          vA = step(p.z, -3.35 + uAdentro * 3.) * smoothstep(.5, 1.6, -mv.z) * smoothstep(24., 13., -mv.z) * (.5 + .5 * aDato.x) * hay;
          gl_PointSize = uTamano * (.05 + aDato.x * .075) / max(-mv.z, .4);
        }`,
      fragmentShader: /* glsl */`
        uniform sampler2D uHalo; varying float vA;
        void main() { float a = smoothstep(.02, .6, texture2D(uHalo, gl_PointCoord).a); gl_FragColor = vec4(.93, .96, 1., a * vA); }`,
    }));
    this.nieve.frustumCulled = false;
    this.nieve.renderOrder = 5;
    this.add(this.nieve);
  }

  /** Una estrella fugaz cruza el cielo de vez en cuando. */
  crearFugaz() {
    const g = new THREE.PlaneGeometry(9, 0.16);
    g.setAttribute('color', new THREE.Float32BufferAttribute([0, 0, 0, 1, 1, 1, 0, 0, 0, 1, 1, 1], 3));
    this.fugaz = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide }));
    this.fugaz.visible = false;
    this.add(this.fugaz);
  }

  moverFugaz(t) {
    const ciclo = Math.floor(t / 11), k = (t % 11) / 1.3;
    this.fugaz.visible = k < 1;
    if (k >= 1) return;
    const lado = ciclo % 2 ? 1 : -1, x0 = ((ciclo * 37) % 50) - 25;
    this.fugaz.position.set(x0 + lado * k * 46, 50 - k * 13, -92);
    this.fugaz.rotation.z = lado > 0 ? -0.275 : Math.PI + 0.275;
    this.fugaz.material.opacity = Math.sin(k * Math.PI);
  }

  /** Enciende la luz de la luna. */
  set noche(v) { this.luna.intensity = v * 1.25; this.cielo.intensity = v * 0.6; }

  avanzar(t, tamanoPunto) {
    this.uniforms.uTiempo.value = t;
    this.uniforms.uTamano.value = tamanoPunto;
    this.moverFugaz(t);
  }
}
