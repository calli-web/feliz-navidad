// Todas las texturas se dibujan aquí con código: la página no descarga imágenes.
import * as THREE from 'three';
import { crearAzar } from './util.js';

function lienzo(ancho, alto, dibujar) {
  const c = document.createElement('canvas');
  c.width = ancho;
  c.height = alto;
  dibujar(c.getContext('2d'), ancho, alto);
  return c;
}

function textura(canvas, { color = true, rx = 1, ry = 1 } = {}) {
  const t = new THREE.CanvasTexture(canvas);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = 8;
  return t;
}

/** Tablas de madera con vetas y nudos. Devuelve color y relieve. */
export function madera({ tono = [96, 58, 32], tablas = 6, rx = 1, ry = 1, semilla = 1 } = {}) {
  const azar = crearAzar(semilla);
  const L = 1024;
  const relieve = document.createElement('canvas');
  relieve.width = relieve.height = L;
  const r = relieve.getContext('2d');
  const color = lienzo(L, L, g => {
    const h = L / tablas;
    for (let i = 0; i < tablas; i++) {
      const y0 = i * h;
      const k = 0.8 + azar() * 0.4;
      g.save(); r.save();
      for (const c of [g, r]) { c.beginPath(); c.rect(0, y0, L, h); c.clip(); }
      g.fillStyle = `rgb(${tono.map(v => v * k | 0)})`;
      g.fillRect(0, y0, L, h);
      r.fillStyle = '#999';
      r.fillRect(0, y0, L, h);
      const nudoX = azar() * L, nudoY = y0 + h * (0.25 + azar() * 0.5), fase = azar() * 9;
      for (let n = 0; n < 70; n++) {
        const base = y0 + (n / 70) * h;
        const oscuro = azar() < 0.6;
        const alfa = 0.05 + azar() * 0.2;
        g.strokeStyle = oscuro ? `rgba(22,9,3,${alfa})` : `rgba(255,205,150,${alfa * 0.45})`;
        r.strokeStyle = oscuro ? `rgba(0,0,0,${alfa})` : `rgba(255,255,255,${alfa})`;
        g.lineWidth = r.lineWidth = 0.6 + azar() * 2.4;
        g.beginPath(); r.beginPath();
        for (let x = 0; x <= L; x += 16) {
          // x repite al llegar al borde, así las tablas no muestran cortes
          const vuelta = x / L * Math.PI * 2;
          const d = base - nudoY;
          const cerca = Math.exp(-(((x - nudoX) / 70) ** 2)) * Math.sign(d || 1) * 13 * Math.exp(-((d / 45) ** 2));
          const y = base + cerca + Math.sin(vuelta * 2 + fase + n * 0.03) * 4 + Math.sin(vuelta * 5 + fase) * 1.5;
          g.lineTo(x, y); r.lineTo(x, y);
        }
        g.stroke(); r.stroke();
      }
      g.fillStyle = 'rgba(15,6,2,.55)';
      g.beginPath(); g.ellipse(nudoX, nudoY, 11, 6, 0, 0, 7); g.fill();
      for (const c of [g, r]) {
        c.fillStyle = 'rgba(0,0,0,.85)'; c.fillRect(0, y0, L, 3);
        c.fillStyle = 'rgba(255,230,200,.14)'; c.fillRect(0, y0 + 3, L, 2);
      }
      g.restore(); r.restore();
    }
  });
  return { map: textura(color, { rx, ry }), bumpMap: textura(relieve, { color: false, rx, ry }) };
}

/** Ladrillos de la chimenea. */
export function ladrillos(rx = 1, ry = 1) {
  const azar = crearAzar(7);
  const L = 512, filas = 8, w = L / 4, h = L / filas;
  const relieve = lienzo(L, L, g => { g.fillStyle = '#333'; g.fillRect(0, 0, L, L); });
  const r = relieve.getContext('2d');
  const color = lienzo(L, L, g => {
    g.fillStyle = '#54483f'; g.fillRect(0, 0, L, L);
    for (let f = 0; f < filas; f++) for (let c = -1; c < 5; c++) {
      const x = c * w + (f % 2) * w / 2, y = f * h, k = 0.65 + azar() * 0.5;
      g.fillStyle = `rgb(${122 * k | 0},${70 * k | 0},${54 * k | 0})`;
      r.fillStyle = `rgb(${[0, 0, 0].map(() => 165 + azar() * 60 | 0)})`;
      for (const q of [g, r]) { q.beginPath(); q.roundRect(x + 4, y + 4, w - 8, h - 8, 5); q.fill(); }
      for (let n = 0; n < 45; n++) {
        g.fillStyle = `rgba(${azar() < 0.5 ? '0,0,0' : '255,210,180'},${azar() * 0.14})`;
        g.fillRect(x + 5 + azar() * (w - 12), y + 5 + azar() * (h - 12), 1 + azar() * 6, 1 + azar() * 4);
      }
    }
  });
  return { map: textura(color, { rx, ry }), bumpMap: textura(relieve, { color: false, rx, ry }) };
}

/** Rama de pino con miles de agujas; "nieve" va de 0 a 1. */
export function ramaPino(nieve = 0.35) {
  const azar = crearAzar(33);
  const c = lienzo(512, 256, g => {
    g.lineCap = 'round';
    const ramita = (x0, y0, ang, largo) => {
      const px = t => x0 + Math.cos(ang) * largo * t, py = t => y0 + Math.sin(ang) * largo * t;
      g.strokeStyle = '#3b2616'; g.lineWidth = 5;
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(px(1), py(1)); g.stroke();
      const cuantas = largo * 1.1;
      for (let i = 0; i < cuantas; i++) {
        const t = i / cuantas, lado = i % 2 ? 1 : -1;
        const a = ang + lado * (0.45 + azar() * 0.6), l = (20 + azar() * 16) * (1 - t * 0.35);
        const v = azar();
        g.strokeStyle = `rgb(${18 + v * 42 | 0},${62 + v * 74 | 0},${38 + v * 34 | 0})`;
        g.lineWidth = 2.6 + azar() * 1.4;
        g.beginPath(); g.moveTo(px(t), py(t)); g.lineTo(px(t) + Math.cos(a) * l, py(t) + Math.sin(a) * l); g.stroke();
      }
      for (let i = 0; i < largo * nieve; i++) {
        const t = azar();
        g.fillStyle = `rgba(${225 + azar() * 30 | 0},240,255,${0.55 + azar() * 0.45})`;
        g.beginPath(); g.arc(px(t) + (azar() - 0.5) * 20, py(t) + (azar() - 0.5) * 20, 1.5 + azar() * 4, 0, 7); g.fill();
      }
    };
    for (let i = 0; i < 6; i++) {
      const t = 0.08 + i * 0.14, l = 125 * (1 - t * 0.62);
      ramita(512 * t, 128, 0.62, l);
      ramita(512 * (t + 0.05), 128, -0.62, l);
    }
    ramita(0, 128, 0, 470);
  });
  const t = textura(c);
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

/** Pino completo para el bosque lejano. */
export function pinoLejano(semilla) {
  const azar = crearAzar(semilla);
  const c = lienzo(256, 512, (g, W, H) => {
    g.fillStyle = '#1a120d'; g.fillRect(W / 2 - 5, H - 50, 10, 50);
    for (let y = 14; y < H - 26; y += 3) {
      const t = y / H, piso = (y % 46) / 46;
      const ancho = (8 + t * 104) * (0.62 + piso * 0.42);
      for (let i = 0; i < 16 + t * 34; i++) {
        const x = (azar() * 2 - 1), k = 0.5 + azar() * 0.7;
        const nevado = azar() < 0.34 * (1 - piso);
        g.strokeStyle = nevado ? `rgba(196,214,240,${0.5 + azar() * 0.5})` : `rgb(${15 * k | 0},${40 * k | 0},${42 * k | 0})`;
        g.lineWidth = 2 + azar() * 1.5;
        const px = W / 2 + x * ancho;
        g.beginPath(); g.moveTo(px, y); g.lineTo(px + x * 13, y + 9 + azar() * 9); g.stroke();
      }
    }
  });
  const t = textura(c);
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

/** Brillo redondo y suave para luces, estrellas y nieve. */
export const halo = () => textura(lienzo(128, 128, g => {
  const d = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  d.addColorStop(0, 'rgba(255,255,255,1)');
  d.addColorStop(0.18, 'rgba(255,255,255,.55)');
  d.addColorStop(0.45, 'rgba(255,255,255,.14)');
  d.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = d; g.fillRect(0, 0, 128, 128);
}));

/** Destello con rayos para la estrella del árbol. */
export const destello = () => textura(lienzo(512, 512, g => {
  g.translate(256, 256);
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 8; i++) {
    const largo = i % 2 ? 120 : 250;
    g.save(); g.rotate(i * Math.PI / 4);
    const d = g.createLinearGradient(0, 0, largo, 0);
    d.addColorStop(0, 'rgba(255,240,205,.8)'); d.addColorStop(1, 'rgba(255,215,140,0)');
    g.fillStyle = d;
    g.beginPath(); g.moveTo(0, -7); g.lineTo(largo, 0); g.lineTo(0, 7); g.fill();
    g.restore();
  }
  const d = g.createRadialGradient(0, 0, 0, 0, 0, 190);
  d.addColorStop(0, 'rgba(255,240,205,.8)'); d.addColorStop(0.3, 'rgba(255,205,120,.2)'); d.addColorStop(1, 'rgba(255,190,90,0)');
  g.fillStyle = d; g.fillRect(-256, -256, 512, 512);
}));

/** Escarcha en los vidrios. */
export function escarcha() {
  const azar = crearAzar(5);
  return textura(lienzo(256, 512, (g, W, H) => {
    for (let i = 0; i < 1500; i++) {
      const lado = azar() * 4 | 0, d = azar() ** 2.4 * 95;
      const x = lado === 0 ? d : lado === 1 ? W - d : azar() * W;
      const y = lado === 2 ? d : lado === 3 ? H - d : azar() * H;
      g.strokeStyle = `rgba(225,240,255,${0.35 * (1 - d / 95)})`;
      g.lineWidth = 0.5 + azar();
      const a = azar() * 6.3, l = 5 + azar() * 20;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
  }));
}

/** Alfombra tejida con copos y cenefas. */
export const alfombra = () => textura(lienzo(1024, 640, (g, W, H) => {
  const azar = crearAzar(8);
  g.fillStyle = '#6d1420'; g.fillRect(0, 0, W, H);
  const marco = (m, color, grosor) => { g.strokeStyle = color; g.lineWidth = grosor; g.strokeRect(m, m, W - 2 * m, H - 2 * m); };
  marco(18, '#e2cfa3', 10); marco(46, '#1f4030', 26); marco(74, '#e2cfa3', 5);
  for (let x = 150; x < W - 100; x += 145) for (let y = 160; y < H - 100; y += 160) copo(g, x, y, 46, '#e8d8b4', 5);
  for (let i = 0; i < 26000; i++) {
    g.fillStyle = `rgba(${azar() < 0.5 ? '0,0,0' : '255,235,210'},${azar() * 0.13})`;
    g.fillRect(azar() * W, azar() * H, 1.5, 4);
  }
}));

function copo(g, x, y, r, color, grosor = 3) {
  g.save(); g.translate(x, y); g.strokeStyle = color; g.lineWidth = grosor; g.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    g.rotate(Math.PI / 3);
    g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -r);
    for (const t of [0.45, 0.72]) {
      g.moveTo(0, -r * t); g.lineTo(r * 0.24, -r * (t + 0.22));
      g.moveTo(0, -r * t); g.lineTo(-r * 0.24, -r * (t + 0.22));
    }
    g.stroke();
  }
  g.restore();
}

/** Papeles de regalo. */
export function papel(tipo, fondo, tinta) {
  const azar = crearAzar(tipo.length * 31 + fondo.length);
  return textura(lienzo(512, 512, (g, L) => {
    g.fillStyle = fondo; g.fillRect(0, 0, L, L);
    g.fillStyle = g.strokeStyle = tinta;
    if (tipo === 'rayas') {
      for (let x = 0; x < L; x += 64) { g.fillRect(x, 0, 22, L); g.globalAlpha = 0.6; g.fillRect(x + 32, 0, 4, L); g.globalAlpha = 1; }
    } else if (tipo === 'puntos') {
      for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.beginPath(); g.arc(i * 64 + 32, j * 64 + (i % 2) * 32 + 16, 11, 0, 7); g.fill(); }
    } else if (tipo === 'copos') {
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) copo(g, i * 128 + 40 + (j % 2) * 48, j * 128 + 64, 30 + azar() * 14, tinta, 4);
    } else if (tipo === 'cuadros') {
      for (let i = 0; i < L; i += 128) {
        g.globalAlpha = 0.42; g.fillRect(i + 20, 0, 48, L); g.fillRect(0, i + 20, L, 48);
        g.globalAlpha = 0.9; g.fillRect(i + 94, 0, 4, L); g.fillRect(0, i + 94, L, 4);
      }
      g.globalAlpha = 1;
    } else if (tipo === 'estrellas') {
      for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
        const x = i * 102 + 28 + (j % 2) * 50, y = j * 102 + 50, r = 12 + azar() * 17;
        g.beginPath();
        for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 - 1.57, q = k % 2 ? r * 0.42 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
        g.fill();
      }
    } else if (tipo === 'pinos') {
      for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) {
        const x = i * 102 + 25 + (j % 2) * 51, y = j * 128 + 24;
        for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(x, y + k * 18); g.lineTo(x + 13 + k * 7, y + 30 + k * 20); g.lineTo(x - 13 - k * 7, y + 30 + k * 20); g.fill(); }
        g.fillRect(x - 4, y + 68, 8, 13);
      }
    }
    // fibras del papel
    for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(${azar() < 0.5 ? '0,0,0' : '255,255,255'},${azar() * 0.05})`; g.fillRect(azar() * L, azar() * L, 3, 1.5); }
  }));
}

/** Etiqueta de cartón con un nombre. */
export function etiqueta(nombre, rol = 'Para') {
  return textura(lienzo(768, 384, (g, W, H) => {
    g.beginPath();
    g.moveTo(90, 10); g.lineTo(W - 10, 10); g.lineTo(W - 10, H - 10); g.lineTo(90, H - 10); g.lineTo(10, H / 2); g.closePath();
    g.fillStyle = '#f6ead0'; g.fill();
    g.strokeStyle = '#b48a3c'; g.lineWidth = 7; g.stroke();
    g.beginPath(); g.arc(72, H / 2, 17, 0, 7); g.fillStyle = '#b48a3c'; g.fill();
    g.fillStyle = '#6d1420'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '500 58px Cormorant, serif'; g.fillText(rol, W / 2 + 40, 74);
    // Los nombres largos van en dos líneas para que se lean de lejos.
    const corte = nombre.lastIndexOf(' ');
    const lineas = nombre.length > 10 && corte > 0 ? [nombre.slice(0, corte), nombre.slice(corte + 1)] : [nombre];
    let t = 186; do g.font = `${t -= 6}px "Great Vibes", cursive`; while (t * lineas.length > 262 || lineas.some(l => g.measureText(l).width > W - 170));
    lineas.forEach((l, i) => g.fillText(l, W / 2 + 40, H / 2 + 42 + (i - (lineas.length - 1) / 2) * t * 0.92));
  }));
}
