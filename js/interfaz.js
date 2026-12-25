// Todo lo que se escribe y se toca encima de la escena 3D.
import { DESEOS, FIRMA, TEXTOS } from './config.js';

const $ = id => document.getElementById(id);

export class Interfaz {
  constructor(buzon, sonido) {
    this.buzon = buzon;
    this.sonido = sonido;
    // Un doble toque en "Abrir" no debe recargar la página.
    $('formulario').addEventListener('submit', e => e.preventDefault());
    $('sonido').addEventListener('click', () => {
      const callado = sonido.alternar();
      $('sonido').setAttribute('aria-pressed', callado);
      $('sonido').setAttribute('aria-label', callado ? 'Activar sonido' : 'Silenciar');
    });
  }

  listo() { $('carga').classList.add('fuera'); }

  guia(titulo = '', detalle = '') {
    $('guia').classList.toggle('visible', !!titulo);
    if (titulo) { $('guia-titulo').textContent = titulo; $('guia-detalle').textContent = detalle; }
  }

  /** Muestra un botón y espera a que lo toquen. */
  boton(texto) {
    const b = $('accion');
    b.textContent = texto;
    b.classList.add('visible');
    return new Promise(fin => {
      this.alPulsar = () => { b.classList.remove('visible'); b.onclick = null; this.alPulsar = null; fin(); };
      b.onclick = this.alPulsar;
    });
  }
  pulsar() { this.alPulsar?.(); }

  quitarBoton() { $('accion').classList.remove('visible'); $('accion').onclick = this.alPulsar = null; }

  titulo(visible, grande = TEXTOS.tituloArbol, chico = TEXTOS.subtituloArbol) {
    if (visible) { $('titulo-grande').textContent = grande; $('titulo-familia').textContent = chico; }
    $('titulo').classList.toggle('visible', visible);
  }

  aviso(mensaje, nota) {
    $('aviso-texto').textContent = mensaje;
    $('aviso-nota').textContent = nota;
    $('aviso').classList.add('visible');
    clearTimeout(this.cierre);
    this.cierre = setTimeout(() => this.quitarAviso(), 5200);
  }
  quitarAviso() { $('aviso').classList.remove('visible'); }

  /** Una palabra bonita que sube desde donde se tocó. */
  deseo(x, y) {
    this.turno = ((this.turno ?? -1) + 1) % DESEOS.length;
    const n = Object.assign(document.createElement('span'), { className: 'deseo', textContent: DESEOS[this.turno] });
    n.style.left = `clamp(80px, ${x}px, calc(100vw - 80px))`;
    n.style.top = `${y}px`;
    n.addEventListener('animationend', () => n.remove());
    document.body.append(n);
  }

  /** Pide la contraseña. Devuelve la carta abierta, o null si la persona sigue buscando. */
  pedirClave({ id, etiqueta }) {
    const caja = $('clave'), campo = $('campo'), error = $('error'), abrir = $('abrir');
    $('clave-nombre').textContent = etiqueta;
    campo.value = ''; error.textContent = '';
    caja.classList.add('visible');
    if (matchMedia('(hover: hover)').matches) campo.focus({ preventScroll: true });
    return new Promise(fin => {
      const cerrar = carta => {
        caja.classList.remove('visible');
        campo.blur();
        $('formulario').onsubmit = $('seguir').onclick = null;
        fin(carta);
      };
      $('seguir').onclick = () => { if (!abrir.disabled) cerrar(null); };
      $('formulario').onsubmit = async e => {
        e.preventDefault();
        if (abrir.disabled) return;
        if (!campo.value.trim()) { error.textContent = 'Escribe tu contraseña.'; return; }
        abrir.disabled = true; abrir.textContent = 'Abriendo…'; error.textContent = '';
        let carta = null, fallo = 'Esa no es la contraseña. Inténtalo otra vez.';
        try { carta = await this.buzon.abrir(id, campo.value); }
        catch { fallo = 'No se pudo cargar la carta. Revisa tu conexión y vuelve a intentar.'; }
        abrir.disabled = false; abrir.textContent = 'Abrir mi regalo';
        if (carta) return cerrar(carta);
        error.textContent = fallo;
        this.sonido.error();
        caja.firstElementChild.animate([0, -9, 8, -5, 3, 0].map(x => ({ transform: `translateX(${x}px)` })), 420);
        campo.select();
      };
    });
  }

  /** Muestra la carta y espera a que la cierren. */
  carta({ para, texto }, boton) {
    $('carta-para').textContent = para;
    $('carta-firma').textContent = FIRMA;
    $('carta-cerrar').textContent = boton;
    const cuerpo = $('carta-texto');
    cuerpo.replaceChildren();
    texto.split(/\n\s*\n/).forEach(bloque => {
      const lineas = bloque.split('\n');
      const esLista = lineas.every(l => l.startsWith('•'));
      const nodo = document.createElement(esLista ? 'ul' : 'p');
      if (esLista) for (const l of lineas) nodo.append(Object.assign(document.createElement('li'), { textContent: l.slice(1).trim() }));
      else nodo.textContent = bloque;
      nodo.style.setProperty('--orden', cuerpo.children.length);
      cuerpo.append(nodo);
    });
    $('carta').classList.add('visible');
    $('carta').scrollTop = 0;
    $('carta-hoja').focus({ preventScroll: true });
    return new Promise(fin => {
      $('carta-cerrar').onclick = () => {
        $('carta').classList.remove('visible');
        $('carta-cerrar').onclick = null;
        cuerpo.replaceChildren(); // la carta no queda en la página al cerrarla
        fin();
      };
    });
  }

  final() {
    $('final-frase').textContent = TEXTOS.final;
    $('final').classList.add('visible');
    $('repetir').onclick = () => location.reload();
  }

  /** Para equipos sin 3D: los regalos en una lista sencilla. */
  async sinTresD(grupos) {
    this.listo();
    document.body.classList.add('sencillo');
    this.titulo(true);
    this.guia(TEXTOS.buscarRegalo, 'Toca tu nombre para abrir tu carta');
    for (const g of grupos) {
     $('lista').append(Object.assign(document.createElement('h2'), { textContent: g.etiqueta }));
     for (const p of g.personas) {
      const b = Object.assign(document.createElement('button'), { textContent: p.etiqueta, className: 'boton' });
      b.onclick = async () => { const c = await this.pedirClave(p); if (c) this.carta(c, 'Cerrar carta'); };
      $('lista').append(b);
     }
    }
  }
}
