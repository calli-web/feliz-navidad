import { MUSICA, VOLUMEN } from './config.js';

/** Música y efectos. Los efectos se crean en vivo, sin archivos. */
export class Sonido {
  constructor() {
    this.musica = new Audio(MUSICA);
    this.musica.loop = true;
    this.musica.preload = 'auto';
    this.callado = false;
    // Si la persona cambia de pestaña o bloquea el teléfono, la música espera.
    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      if (document.hidden) { this.musica.pause(); this.ctx.suspend(); }
      else { this.ctx.resume(); if (this.sonando && !this.callado) this.musica.play().catch(() => {}); }
    });
  }

  /** Los navegadores solo permiten sonido después de un toque. */
  despertar() {
    if (this.ctx) return;
    this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.salida = this.ctx.createGain();
    this.salida.connect(this.ctx.destination);
    const n = this.ctx.sampleRate * 2;
    this.ruido = this.ctx.createBuffer(1, n, this.ctx.sampleRate);
    const d = this.ruido.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    // iPhone: hay que tocar el audio dentro del primer toque.
    this.musica.volume = 0;
    this.musica.play().then(() => { if (!this.sonando) this.musica.pause(); }).catch(() => {});
  }

  ponerMusica(reloj) {
    this.sonando = true;
    this.musica.currentTime = 0;
    if (!this.callado) this.musica.play().catch(() => {});
    reloj.animar(4, t => { this.musica.volume = t * VOLUMEN; });
  }

  alternar() {
    this.callado = !this.callado;
    if (this.salida) this.salida.gain.value = this.callado ? 0 : 1;
    if (this.callado) this.musica.pause();
    else if (this.sonando) this.musica.play().catch(() => {});
    return this.callado;
  }

  soplo({ dura = 0.5, desde = 2000, hasta = 800, q = 1, fuerza = 0.2, ataque = 0.02 }) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const f = this.ctx.createBufferSource(); f.buffer = this.ruido; f.loop = true;
    const b = this.ctx.createBiquadFilter(); b.type = 'bandpass'; b.Q.value = q;
    b.frequency.setValueAtTime(desde, t); b.frequency.exponentialRampToValueAtTime(hasta, t + dura);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(fuerza, t + ataque);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dura);
    f.connect(b).connect(g).connect(this.salida);
    f.start(t); f.stop(t + dura);
  }

  tono(hz, { dura = 1.2, fuerza = 0.1, demora = 0, tipo = 'sine' } = {}) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + demora;
    const o = this.ctx.createOscillator(); o.type = tipo; o.frequency.value = hz;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(fuerza, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dura);
    o.connect(g).connect(this.salida);
    o.start(t); o.stop(t + dura);
  }

  fosforo() { this.soplo({ dura: 0.28, desde: 5200, hasta: 2600, fuerza: 0.35 }); this.soplo({ dura: 1.1, desde: 1800, hasta: 380, fuerza: 0.3, ataque: 0.2 }); }
  llama() { this.soplo({ dura: 0.9, desde: 900, hasta: 240, fuerza: 0.35, ataque: 0.1 }); this.acorde([523, 659, 784]); }
  ventana() { this.soplo({ dura: 3.4, desde: 260, hasta: 900, q: 2.5, fuerza: 0.5, ataque: 0.9 }); }
  acorde(notas, paso = 0.09) { notas.forEach((n, i) => { this.tono(n, { demora: i * paso }); this.tono(n * 2, { demora: i * paso, fuerza: 0.03 }); }); }
  adorno(i) { this.tono([1047, 1175, 1319, 1568, 1760][i % 5], { dura: 0.7, fuerza: 0.035 }); }
  estrella() { this.acorde([523, 659, 784, 1047, 1319, 1568], 0.11); }
  papel() { this.soplo({ dura: 0.3, desde: 3200, hasta: 5200, q: 0.7, fuerza: 0.16 }); }
  sorpresa() { this.papel(); this.acorde([784, 988, 1175], 0.07); }
  regalo() { this.papel(); this.acorde([523, 659, 784, 1047], 0.1); }
  error() { this.tono(220, { dura: 0.35, fuerza: 0.12, tipo: 'triangle' }); this.tono(196, { dura: 0.5, fuerza: 0.12, demora: 0.14, tipo: 'triangle' }); }
  cohete() { this.soplo({ dura: 0.8, desde: 700, hasta: 160, q: 0.6, fuerza: 0.28 }); }
}
