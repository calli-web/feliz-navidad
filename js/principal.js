// Dirige toda la historia: oscuridad → vela → cuarto → ventana → árbol → regalos → final.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { GRUPOS, SORPRESAS, TEXTOS } from './config.js';
import { descartar, limitar, mezclar, Reloj, Ritmo } from './util.js';
import { Chispas, Fosforo } from './fuego.js';
import { Cuarto, PARED, VENTANA } from './cuarto.js';
import { ARBOL_Z, Exterior, SUELO } from './exterior.js';
import { ALTO, Arbol } from './arbol.js';
import { Montana } from './regalos.js';
import { Buzon } from './cartas.js';
import { Interfaz } from './interfaz.js';
import { Sonido } from './sonido.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

class Experiencia {
  constructor(interfaz, sonido, letras3d) {
    this.interfaz = interfaz;
    this.sonido = sonido;
    this.movil = matchMedia('(pointer: coarse)').matches || innerWidth < 760;
    this.quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.reloj = new Reloj();
    this.puntero = { x: 0, y: 0, activo: false };
    this.mirada = V(0, 0, 0);
    this.giro = { x: 0, y: 0 };

    const r = this.renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('escena'), antialias: this.movil, powerPreference: 'high-performance' });
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.12;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.shadowMap.autoUpdate = false;
    this.nitidez = Math.min(devicePixelRatio, this.movil ? 1.6 : 2);

    this.escena = new THREE.Scene();
    this.escena.background = new THREE.Color(0x000000);
    this.escena.fog = new THREE.FogExp2(0x16264a, 0.0095);
    this.crearReflejos();
    this.camara = new THREE.PerspectiveCamera(50, 1, 0.05, 400);

    this.cuarto = new Cuarto(letras3d);
    this.exterior = new Exterior(this.movil);
    this.exterior.visible = false;
    this.arbol = new Arbol(this.movil);
    this.arbol.crecer(0);
    this.montana = new Montana(GRUPOS, SORPRESAS);
    // El árbol y los regalos giran juntos; la luna y las luces se quedan quietas.
    this.giratorio = new THREE.Group();
    this.giratorio.position.set(0, SUELO, ARBOL_Z);
    this.giratorio.add(this.arbol, this.montana);
    this.arbol.luz.position.add(this.giratorio.position);
    this.vuelta = { angulo: 0, impulso: 0, subir: 0, subirFin: 0, cerca: 1, cercaFin: 1, descanso: 5 };
    this.rafaga = 0;
    this.primerPlano = new THREE.Group();
    this.velo = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), new THREE.MeshBasicMaterial({ color: 0x050a1c, transparent: true, opacity: 0, depthWrite: false, depthTest: false, fog: false }));
    this.velo.visible = false;
    this.velo.renderOrder = 6;
    this.fosforo = new Fosforo();
    this.chispas = new Chispas();
    this.chispas.renderOrder = 9;
    this.escena.add(this.cuarto, this.exterior, this.giratorio, this.arbol.luz, this.primerPlano, this.velo, this.fosforo, this.chispas);

    if (!this.movil) {
      this.compositor = new EffectComposer(r, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
      this.compositor.addPass(new RenderPass(this.escena, this.camara));
      this.resplandor = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.32, 0.55, 0.88);
      this.compositor.addPass(this.resplandor);
      this.compositor.addPass(new OutputPass());
    }
    this.vista = 'mesa';
    this.ajustar();
    addEventListener('resize', () => this.ajustar());
    this.escucharPuntero();
  }

  /** Reflejos para el oro, las esferas y el satén: una "habitación" de luces. */
  crearReflejos() {
    const e = new THREE.Scene();
    e.background = new THREE.Color(0x0a1020);
    const foco = (color, fuerza, w, h, x, y, z) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(fuerza), side: THREE.DoubleSide }));
      m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m);
    };
    foco(0xffb266, 7, 5, 4, 6, 2.5, 5); foco(0x86aeff, 4, 6, 5, -7, 4, 3); foco(0xffe0b0, 9, 2, 1.4, -1.5, 6, 6);
    foco(0xff7a3c, 4, 4, 2, 4, -3, 6); foco(0x35508c, 1.5, 24, 8, 0, 3, -10); foco(0x59678c, 0.9, 22, 22, 0, -7, 0);
    for (let i = 0; i < 26; i++) { const a = i * 2.4; foco([0xffd08a, 0xff7a5a, 0xffe6bd][i % 3], 22, 0.24, 0.24, Math.cos(a) * 8, (i % 7) - 2.4, Math.sin(a) * 8); }
    const p = new THREE.PMREMGenerator(this.renderer);
    this.escena.environment = p.fromScene(e, 0.015).texture;
    this.escena.environmentIntensity = 0;
    p.dispose();
  }

  // ── Cámara ────────────────────────────────────────────────
  /** Encuadra cada momento según la forma de la pantalla. */
  encuadre(vista) {
    const tan = Math.tan(THREE.MathUtils.degToRad(this.camara.fov / 2)), asp = this.camara.aspect;
    const lejos = (ancho, alto) => Math.max(ancho / (2 * tan * asp), alto / (2 * tan));
    switch (vista) {
      case 'mesa': return { p: V(0, 1.42, 0.25 + lejos(1.35, 1.15)), m: V(0, 1.12, 0.2) };
      case 'cuarto': { const z = limitar(PARED + lejos(3.7, 4.4), 3.3, 5.9); return { p: V(0, 1.95, z), m: V(0, 2.0, PARED) }; }
      case 'marco': return { p: V(0, 2.05, PARED + 1.3), m: V(0, 1.95, PARED - 6) };
      case 'afuera': return { p: V(0, 2.1, PARED - 1.6), m: V(0, 2.2, ARBOL_Z) };
      case 'arbol': { const d = Math.min(lejos(5.9, 10.4), 15.4); return { p: V(0, 2.7, ARBOL_Z + d), m: V(0, asp < 1 ? 3.7 : 3.35, ARBOL_Z) }; }
      case 'regalos': {
        const { subir, cerca } = this.vuelta;
        const d = Math.min(lejos(6.5, 6.6) + 1.9, 15.4) * cerca, m = V(0, mezclar(1.1, asp < 1 ? 2.5 : 1.45, cerca), ARBOL_Z + 0.8);
        const a = (asp < 1 ? 0.09 : 0.14) + subir;
        return { p: V(0, m.y + Math.sin(a) * d, m.z + Math.cos(a) * (d - 0.8)), m };
      }
      default: return { p: V(0, 5.2, ARBOL_Z + Math.min(lejos(9, 11), 17)), m: V(0, 5.4, ARBOL_Z) };
    }
  }

  async irA(vista, segundos, ritmo) {
    const p0 = this.camara.position.clone(), m0 = this.mirada.clone();
    this.vista = null;
    await this.reloj.animar(segundos, t => {
      const e = this.encuadre(vista);
      this.camara.position.lerpVectors(p0, e.p, t);
      this.mirada.lerpVectors(m0, e.m, t);
    }, ritmo);
    this.vista = vista;
  }

  ajustar() {
    const w = innerWidth, h = innerHeight;
    this.camara.aspect = w / h;
    this.camara.fov = w < h ? 62 : 48;
    this.camara.updateProjectionMatrix();
    this.renderer.setPixelRatio(this.nitidez);
    this.renderer.setSize(w, h, false);
    this.compositor?.setPixelRatio(this.nitidez);
    this.compositor?.setSize(w, h);
    if (this.vista) {
      const e = this.encuadre(this.vista);
      this.camara.position.copy(e.p);
      this.mirada.copy(e.m);
    }
  }

  // ── Dedo o ratón ──────────────────────────────────────────
  escucharPuntero() {
    const lienzo = this.renderer.domElement;
    const rayo = new THREE.Raycaster();
    const leer = e => {
      this.puntero.x = e.clientX / innerWidth * 2 - 1;
      this.puntero.y = 1 - e.clientY / innerHeight * 2;
      this.puntero.tactil = e.pointerType !== 'mouse';
      this.puntero.activo = true;
    };
    this.apuntar = objetos => {
      rayo.setFromCamera(new THREE.Vector2(this.puntero.x, this.puntero.y), this.camara);
      return rayo.intersectObjects(objetos, false)[0]?.object;
    };
    this.puntoEn = z => {
      rayo.setFromCamera(new THREE.Vector2(this.puntero.x, this.puntero.y), this.camara);
      return rayo.ray.intersectPlane(new THREE.Plane(V(0, 0, 1), -z), V(0, 0, 0));
    };
    const dedos = new Map();
    const separacion = () => { const [a, b] = [...dedos.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
    let recorrido = 0, abertura = 0;

    lienzo.addEventListener('pointerdown', e => {
      leer(e);
      lienzo.setPointerCapture?.(e.pointerId);
      dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (dedos.size === 1) recorrido = 0;
      if (dedos.size === 2) { abertura = separacion(); recorrido = 99; }
    });
    addEventListener('pointermove', e => {
      leer(e);
      const antes = dedos.get(e.pointerId), v = this.vuelta, girable = this.puedeGirar && !this.ocupado && !this.grupoAbierto;
      if (antes) {
        const dx = e.clientX - antes.x, dy = e.clientY - antes.y;
        antes.x = e.clientX; antes.y = e.clientY;
        recorrido += Math.hypot(dx, dy);
        if (girable && dedos.size === 1) {
          const k = 4.2 / Math.min(innerWidth, 900); // un arrastre completo da media vuelta o más
          v.angulo += dx * k;
          v.impulso = limitar(mezclar(v.impulso, dx * k * 60, 0.35), -2.4, 2.4);
          v.subirFin = limitar(v.subirFin + dy * 0.0035, -0.1, 0.75);
          v.descanso = 7;
        } else if (girable && dedos.size === 2) {
          const ahora = separacion();
          v.cercaFin = limitar(v.cercaFin * abertura / ahora, 0.55, 1.12);
          abertura = ahora;
        }
      }
      lienzo.style.cursor = this.tocables && this.apuntar(this.tocables()) ? 'pointer' : girable ? (antes ? 'grabbing' : 'grab') : '';
    });
    const soltar = e => {
      if (!dedos.delete(e.pointerId)) return;
      if (e.type === 'pointerup' && !dedos.size && recorrido < 14) { this.vuelta.impulso = 0; this.alTocar?.(); }
    };
    addEventListener('pointerup', soltar);
    addEventListener('pointercancel', soltar);
    lienzo.addEventListener('wheel', e => {
      e.preventDefault();
      if (this.puedeGirar) this.vuelta.cercaFin = limitar(this.vuelta.cercaFin * Math.exp(e.deltaY * 0.001), 0.55, 1.12);
    }, { passive: false });
    addEventListener('keydown', e => {
      const lado = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (lado && this.puedeGirar && !this.ocupado) { this.vuelta.impulso = lado * 1.6; this.vuelta.descanso = 7; }
    });
  }

  /** Inercia, giro suave en reposo y acercamiento. */
  girar(dt) {
    const v = this.vuelta, quieto = this.ocupado || this.grupoAbierto;
    if (quieto) v.impulso = 0;
    else {
      v.descanso = Math.max(0, v.descanso - dt);
      const reposo = this.quieto || v.descanso > 0 || !(this.puedeGirar || this.fin) ? 0 : 0.1;
      v.impulso = mezclar(v.impulso, reposo, 1 - Math.exp(-dt * 2.2));
      v.angulo += v.impulso * dt;
    }
    const s = 1 - Math.exp(-dt * 8);
    v.subir += (v.subirFin - v.subir) * s;
    v.cerca += (v.cercaFin - v.cerca) * s;
    if (Math.abs(v.angulo - this.giratorio.rotation.y) > 0.0005) {
      this.giratorio.rotation.y = v.angulo;
      this.turnoSombra = ((this.turnoSombra ?? 0) + 1) % 3;
      if (!this.turnoSombra) this.renderer.shadowMap.needsUpdate = true;
    }
    if (this.vista === 'regalos' && !quieto) {
      const e = this.encuadre('regalos');
      this.camara.position.copy(e.p);
      this.mirada.copy(e.m);
    }
  }

  // ── La historia ───────────────────────────────────────────
  async contar() {
    await this.encenderVela();
    await this.mostrarCuarto();
    await this.salirPorLaVentana();
    await this.nacerArbol();
    this.buscarRegalos();
  }

  async encenderVela() {
    const { interfaz, reloj, sonido, fosforo } = this;
    const vela = this.cuarto.vela;
    this.renderer.shadowMap.needsUpdate = true;
    interfaz.guia(TEXTOS.buscarVela, 'La oscuridad guarda una sorpresa');
    fosforo.position.set(0, 1.3, 0.9);
    fosforo.destino.copy(fosforo.position);
    interfaz.listo();
    await interfaz.boton('Encender un fósforo');
    sonido.despertar();
    sonido.fosforo();
    this.chispas.estallar(fosforo.position, { cuantas: 34, fuerza: 0.7, dura: 0.5, peso: 1, arriba: 0.2 });
    this.chispas.material.size = 0.03;
    interfaz.guia(TEXTOS.buscarVela, TEXTOS.comoBuscar);
    this.puntero.x = 0; this.puntero.y = 0.12;
    this.buscando = true;
    reloj.animar(0.7, t => { fosforo.vida = t; });
    // Si pasa un rato sin encontrarla, la mecha empieza a brillar como pista.
    let pista = 0;
    reloj.esperar(9).then(() => { pista = 1; });

    await new Promise(fin => {
      this.alAvanzar = () => {
        const p = this.puntoEn(this.cuarto.vela.mecha.z + 0.03);
        if (p) {
          p.y += this.puntero.tactil ? 0.1 : 0; // la llama queda visible sobre el dedo
          fosforo.destino.set(limitar(p.x, -0.95, 0.95), limitar(p.y, 0.95, 2), p.z);
        }
        if (pista) { vela.brillo.material.opacity = 0.13 + 0.1 * Math.sin(reloj.tiempo * 3); }
        const mecha = vela.mecha;
        if (Math.hypot(fosforo.position.x - mecha.x, fosforo.position.y - mecha.y) < 0.12) {
          this.alAvanzar = null;
          this.buscando = false;
          fin();
        }
      };
    });
    fosforo.destino.copy(vela.mecha).add(V(0.02, 0.03, 0.03));
    interfaz.guia();
    sonido.llama();
    await reloj.animar(1.1, t => { vela.vida = t; }, Ritmo.salir);
    this.chispas.estallar(vela.mecha, { cuantas: 60, fuerza: 0.9, dura: 1.3, peso: 0.2, arriba: 0.3 });
    fosforo.destino.set(vela.mecha.x + 1.4, 0.9, 1.3);
    await reloj.animar(0.8, t => { fosforo.vida = 1 - t; });
    fosforo.visible = false;
  }

  async mostrarCuarto() {
    const { reloj, interfaz, sonido, exterior } = this;
    exterior.visible = true;
    sonido.ponerMusica(reloj);
    reloj.animar(5, t => {
      this.escena.environmentIntensity = t * 0.42;
      exterior.noche = t * 0.55;
    });
    this.renderer.shadowMap.needsUpdate = true;
    const luz = this.cuarto.iluminar(reloj);
    await this.irA('cuarto', 5.2);
    await luz;
    interfaz.guia('Afuera te espera algo más');
    this.tocables = () => [this.cuarto.zonaVentana];
    this.alTocar = () => { if (this.apuntar(this.tocables())) interfaz.pulsar(); else this.celebrar(); };
    await interfaz.boton(TEXTOS.abrirVentana);
    this.alTocar = this.tocables = null;
    interfaz.guia();
  }

  async salirPorLaVentana() {
    const { reloj, sonido, exterior, cuarto } = this;
    sonido.ventana();
    const abrir = cuarto.abrirVentana(reloj);
    reloj.animar(2.5, t => { exterior.nieve.material.uniforms.uAdentro.value = t; });
    await reloj.esperar(0.7);
    await this.irA('marco', 2.9, Ritmo.suave);
    await abrir;
    reloj.animar(2, t => {
      exterior.noche = mezclar(0.55, 1, t);
      this.escena.environmentIntensity = mezclar(0.42, 0.6, t);
      cuarto.ambiente.intensity = 15 * (1 - t);
    });
    await this.irA('afuera', 1.9, Ritmo.salir);
    cuarto.fuego = 0;
    cuarto.vela.vida = 0;
    cuarto.avanzar(reloj.tiempo);
    exterior.nieve.material.uniforms.uAdentro.value = 0;
    this.escena.remove(cuarto);
    descartar(cuarto);
    this.cuarto = null;
  }

  async nacerArbol() {
    const { reloj, sonido, arbol, chispas, interfaz } = this;
    chispas.material.size = 0.17;
    this.alTocar = () => this.celebrar();
    const viaje = this.irA('arbol', 6.5);
    await reloj.esperar(1.6);
    chispas.estallar(V(0, SUELO + 0.3, ARBOL_Z), { cuantas: 80, fuerza: 2, dura: 1.6 });
    sonido.acorde([392, 494, 587, 784], 0.14);
    await reloj.animar(6, t => arbol.crecer(t), t => t * t * (3 - 2 * t));
    await viaje;
    this.renderer.shadowMap.needsUpdate = true;
    await arbol.adornar(reloj, sonido, chispas);
    document.body.classList.add('jardin');
    interfaz.titulo(true);
    await reloj.esperar(2.4);
    this.irA('regalos', 3);
    await reloj.esperar(0.6);
    await this.montana.llegar(reloj, sonido);
    this.renderer.shadowMap.needsUpdate = true;
  }

  buscarRegalos() {
    this.alJardin();
    this.puedeGirar = true;
    this.tocables = () => (this.ocupado ? [] : this.regalitosAfuera ?? this.montana.tocables);
    this.alTocar = () => {
      const zona = this.apuntar(this.tocables());
      if (!zona) return this.celebrar();
      const r = zona.regalo;
      this.interfaz.quitarAviso();
      if (r.grupo) this.abrirGrupo(r);
      else if (r.persona) this.abrirPersonal(r);
      else this.abrirSorpresa(r);
    };
  }

  /** Textos y botón del jardín. "Terminar" aparece después de leer una carta. */
  alJardin() {
    const { interfaz } = this;
    document.body.classList.add('jardin');
    interfaz.titulo(true);
    interfaz.guia(TEXTOS.buscarRegalo, TEXTOS.comoBuscarRegalo);
    if (this.leyo) interfaz.boton(TEXTOS.terminar).then(() => this.terminar());
  }

  /** Al tocar la pantalla: copos desde el dedo, más nieve y una palabra. */
  celebrar() {
    const { camara, puntero, chispas, sonido, interfaz } = this;
    const rumbo = V(puntero.x, puntero.y, 0.5).unproject(camara).sub(camara.position).normalize();
    const cerca = this.cuarto ? 2 : 6;
    chispas.estallar(camara.position.clone().addScaledVector(rumbo, cerca), {
      cuantas: 46, fuerza: cerca * 0.3, dura: 2.2, peso: cerca * 0.12, arriba: cerca * 0.1,
      colores: this.cuarto ? [0xffd27a, 0xffb050] : [0xffffff, 0xcfe4ff, 0xfff0d0],
    });
    this.rafaga = 1;
    sonido.adorno(Math.random() * 5 | 0);
    interfaz.deseo((puntero.x + 1) / 2 * innerWidth, (1 - puntero.y) / 2 * innerHeight);
  }

  async abrirSorpresa(r) {
    const { reloj, sonido, chispas, interfaz } = this;
    if (r.moviendo) return;
    r.moviendo = true;
    sonido.sorpresa();
    await r.saltar(reloj);
    r.abrir(reloj, 0.8);
    chispas.estallar(r.localToWorld(V(0, r.alto, 0)), { cuantas: 60, fuerza: 2.2, arriba: 1.8 });
    interfaz.aviso(r.sorpresa, 'Pero este no es tu regalo. ¡Sigue buscando!');
    await reloj.esperar(2.8);
    await r.cerrar(reloj);
    r.moviendo = false;
  }

  /** Punto delante de la cámara; x, y van de -1 a 1 en la pantalla. */
  delante(x, y, distancia) {
    const { camara } = this;
    camara.lookAt(this.mirada);
    camara.updateMatrixWorld();
    const p = V(x, y, 0.5).unproject(camara).sub(camara.position);
    return p.multiplyScalar(distancia / p.dot(camara.getWorldDirection(V(0, 0, 0)))).add(camara.position);
  }

  /** Lugar de cada regalito: en fila en pantallas anchas, de a dos en el celular. */
  repartir(n) {
    const D = 4.6, { camara } = this;
    const alto = 2 * D * Math.tan(THREE.MathUtils.degToRad(camara.fov / 2)), ancho = alto * camara.aspect;
    const columnas = camara.aspect > 1 ? n : 2, filas = Math.ceil(n / columnas);
    const escala = Math.min(ancho * 0.92 / columnas / 0.98, alto * (camara.aspect > 1 ? 0.6 : 0.55) / filas / 0.98, 1.5);
    return Array.from({ length: n }, (_, i) => {
      const f = i / columnas | 0, enFila = Math.min(columnas, n - f * columnas), c = i % columnas;
      const x = (c - (enFila - 1) / 2) * Math.min(2 * 0.92 / columnas, 2 * escala * 1.35 / ancho);
      const y = ((filas - 1) / 2 - f) * 2 * escala * 1.08 / alto + (camara.aspect > 1 ? 0 : 0.09);
      const p = this.delante(x, y, D);
      p.y -= 0.3 * escala;
      return { p, escala };
    });
  }

  async abrirGrupo(r) {
    const { reloj, sonido, chispas, interfaz, montana, primerPlano, velo } = this;
    this.ocupado = true;
    interfaz.guia(); interfaz.quitarBoton(); interfaz.titulo(false);
    sonido.regalo();
    await r.saltar(reloj);
    primerPlano.attach(r);
    r.adelante = true;
    const destino = this.delante(0, -0.12, 4.6);
    destino.y -= r.alto / 2;
    velo.visible = true;
    velo.position.copy(this.delante(0, 0, 5.4));
    velo.quaternion.copy(this.camara.quaternion);
    reloj.animar(1.4, t => { velo.material.opacity = t * 0.62; });
    await r.acercar(reloj, destino, this.camara);
    sonido.estrella();
    r.abrir(reloj);
    const boca = r.localToWorld(V(0, r.alto, 0));
    chispas.estallar(boca, { cuantas: 170, fuerza: 3, dura: 2, arriba: 2 });
    document.body.classList.replace('jardin', 'grupo');
    interfaz.titulo(true, r.grupo.etiqueta, r.grupo.lema);
    await reloj.esperar(0.5);

    const chicos = montana.sacar(r), lugares = this.repartir(chicos.length);
    const guia = new THREE.Object3D();
    const salida = Promise.all(chicos.map(async (c, i) => {
      const { p, escala } = lugares[i];
      primerPlano.add(c);
      c.flotando = false; c.visible = false;
      guia.position.copy(p); guia.lookAt(this.camara.position.x, p.y, this.camara.position.z);
      const frente = guia.rotation.y; // cada regalito mira a la cámara
      await reloj.esperar(i * 0.16);
      c.visible = true;
      await reloj.animar(1.1, t => {
        c.position.lerpVectors(boca, p, t);
        c.position.y += Math.sin(t * Math.PI) * 0.5;
        c.scale.setScalar(Math.max(0.001, t * escala));
        c.rotation.set(0.12, frente + (1 - t) * 5 - 0.1, 0);
      }, Ritmo.salir);
      c.base = c.position.y; c.flotando = true;
    }));
    await reloj.esperar(0.4);
    const devuelto = r.volver(reloj);
    await Promise.all([salida, devuelto]);
    montana.attach(r);
    r.adelante = false;
    this.grupoAbierto = r;
    this.vistaGrupo();
  }

  vistaGrupo() {
    const { interfaz } = this, r = this.grupoAbierto;
    this.regalitosAfuera = r.regalitos.map(c => c.zona);
    this.ocupado = false;
    interfaz.titulo(true, r.grupo.etiqueta, r.grupo.lema);
    interfaz.guia(r.regalitos.length > 1 ? TEXTOS.tocaTuNombre : TEXTOS.tocaParaAbrir);
    interfaz.boton(TEXTOS.volver).then(() => this.cerrarGrupo());
  }

  async cerrarGrupo() {
    const { reloj, interfaz, velo } = this, r = this.grupoAbierto;
    this.ocupado = true;
    interfaz.titulo(false); interfaz.guia();
    const hacia = r.getWorldPosition(V(0, 0, 0));
    await Promise.all(r.regalitos.map(c => {
      const p0 = c.position.clone(), e0 = c.scale.x;
      c.flotando = false;
      return reloj.animar(0.9, t => {
        c.position.lerpVectors(p0, hacia, t);
        c.scale.setScalar(Math.max(0.001, e0 * (1 - t)));
        velo.material.opacity = Math.min(velo.material.opacity, 0.62 * (1 - t));
      });
    }));
    r.regalitos.forEach(c => { c.visible = false; });
    velo.visible = false;
    this.regalitosAfuera = this.grupoAbierto = null;
    document.body.classList.remove('grupo');
    this.alJardin();
    this.ocupado = false;
  }

  async abrirPersonal(r) {
    const { reloj, sonido, chispas, interfaz, camara } = this;
    this.ocupado = true;
    interfaz.guia(); interfaz.quitarBoton(); interfaz.titulo(false);
    sonido.papel();
    const otros = this.grupoAbierto.regalitos.filter(c => c !== r);
    const verOtros = (desde, hasta) => {
      const tam = r.scale.x;
      return reloj.animar(0.6, t => otros.forEach(c => c.scale.setScalar(Math.max(0.001, tam * mezclar(desde, hasta, t)))));
    };
    r.flotando = false;
    verOtros(1, 0);
    // Frente a la cámara: arriba en el celular, a la izquierda en pantallas anchas.
    const ancha = camara.aspect > 1.2;
    const destino = this.delante(ancha ? -0.42 : 0, ancha ? 0 : 0.45, ancha ? 3.4 : 4.4);
    const tamano = 1.5;
    destino.y -= r.alto * tamano / 2;
    const escalaCasa = r.scale.x;
    await r.acercar(reloj, destino, camara, tamano);
    chispas.estallar(r.localToWorld(V(0, r.alto / 2, 0)), { cuantas: 50, fuerza: 1.5, peso: 0.5 });
    const carta = await interfaz.pedirClave(r.persona);
    if (carta) {
      this.leyo = true;
      sonido.estrella();
      r.abrir(reloj);
      chispas.estallar(r.localToWorld(V(0, r.alto, 0)), { cuantas: 200, fuerza: 3.4, dura: 2.2, arriba: 2 });
      await reloj.esperar(1.5);
      await interfaz.carta(carta, 'Cerrar mi carta');
    }
    await r.volver(reloj);
    r.base = r.position.y; r.flotando = true;
    await reloj.animar(0.5, t => otros.forEach(c => c.scale.setScalar(Math.max(0.001, escalaCasa * t))));
    this.vistaGrupo();
  }

  async terminar() {
    const { reloj, sonido, chispas, interfaz } = this;
    this.ocupado = true;
    this.puedeGirar = false;
    this.tocables = null;
    this.alTocar = () => this.celebrar();
    interfaz.guia(); interfaz.titulo(false); interfaz.quitarAviso();
    document.body.classList.remove('jardin');
    chispas.material.size = 0.3;
    this.irA('final', 6);
    const colores = [[0xffd27a, 0xffffff], [0xff5a5a, 0xffc0a0], [0x7fc4ff, 0xffffff], [0x7be0a4, 0xfff0c0]];
    for (let i = 0; i < 9; i++) {
      await reloj.esperar(i ? 0.62 : 1.4);
      sonido.cohete();
      const lado = Math.min(4.6, 6 * this.camara.aspect);
      chispas.estallar(V((Math.random() * 2 - 1) * lado, 6.8 + Math.random() * 3.4, ARBOL_Z - 2), { cuantas: 100, fuerza: 5.2, dura: 1.9, peso: 1.3, arriba: 0.4, colores: colores[i % 4] });
      if (i === 5) interfaz.final();
    }
    this.fin = true;
    this.ocupado = false; // el árbol sigue girando de fondo
  }

  // ── Cuadro a cuadro ───────────────────────────────────────
  avanzar(dt) {
    const { reloj, camara, giro, puntero } = this;
    reloj.avanzar(dt);
    const t = reloj.tiempo;
    this.alAvanzar?.();
    if (!this.cuarto) this.girar(dt);
    this.rafaga = Math.max(0, this.rafaga - dt / 7);
    this.exterior.nieve.material.uniforms.uRafaga.value = this.rafaga;
    if (this.fosforo.visible) this.fosforo.avanzar(dt, t);
    const punto = this.renderer.domElement.height / (2 * Math.tan(THREE.MathUtils.degToRad(camara.fov / 2)));
    this.cuarto?.avanzar(t);
    this.exterior.avanzar(t, punto);
    this.arbol.avanzar(t, punto);
    this.montana.avanzar(t);
    this.chispas.avanzar(dt);
    // La vista se inclina apenas hacia donde está el dedo o el ratón.
    const k = this.quieto || this.buscando || this.ocupado || this.grupoAbierto || this.puedeGirar ? 0 : 1, s = 1 - Math.exp(-dt * 2.5);
    giro.x += (puntero.x * k - giro.x) * s;
    giro.y += (puntero.y * k - giro.y) * s;
    const d = camara.position.distanceTo(this.mirada) * (this.cuarto ? 0.1 : 0.045);
    this.desvio = V(giro.x * d, giro.y * d * 0.5, 0);
  }

  dibujar() {
    const { camara } = this;
    camara.position.add(this.desvio);
    camara.lookAt(this.mirada);
    camara.updateMatrixWorld();
    if (this.compositor) this.compositor.render();
    else this.renderer.render(this.escena, camara);
    camara.position.sub(this.desvio);
  }

  /** Si el equipo va lento, baja la nitidez hasta que vaya fluido. */
  cuidarFluidez(dt) {
    this.cuadros = (this.cuadros ?? 0) + 1;
    this.suma = (this.suma ?? 0) + dt;
    if (this.cuadros < 50) return;
    const media = this.suma / this.cuadros;
    this.cuadros = this.suma = 0;
    if (media < 1 / 32) return;
    if (this.compositor && this.nitidez <= 1) { this.compositor.dispose(); this.compositor = null; }
    else if (this.nitidez > 0.75) this.nitidez = Math.max(0.75, this.nitidez * 0.78);
    else return;
    this.ajustar();
  }

  iniciar() {
    let antes = performance.now();
    this.renderer.setAnimationLoop(ahora => {
      const dt = Math.max(0, (ahora - antes) / 1000);
      antes = ahora;
      if (dt < 0.5) this.cuidarFluidez(dt); // ignora las pausas al cambiar de pestaña
      this.avanzar(Math.min(dt, 0.1));
      this.dibujar();
    });
  }
}

async function arrancar() {
  const sonido = new Sonido();
  const interfaz = new Interfaz(new Buzon(), sonido);
  try {
    const [letras3d] = await Promise.all([
      fetch('fuentes/letras3d.json').then(r => r.json()),
      document.fonts.load('60px "Great Vibes"'),
      document.fonts.load('500 20px Cormorant'),
    ]);
    const historia = window.navidad = new Experiencia(interfaz, sonido, letras3d);
    historia.iniciar();
    await historia.contar();
  } catch (error) {
    console.error(error);
    interfaz.sinTresD(GRUPOS);
  }
}

arrancar();
