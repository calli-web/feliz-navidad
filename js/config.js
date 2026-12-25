// ─────────────────────────────────────────────────────────────
//  AQUÍ CAMBIAS LOS TEXTOS Y LA MÚSICA. No hace falta tocar nada más.
// ─────────────────────────────────────────────────────────────

/** Tu canción: copia el archivo en la carpeta "audio" y escribe aquí su nombre. */
export const MUSICA = 'audio/musica.mp3';
export const VOLUMEN = 0.55; // de 0 (silencio) a 1 (máximo)

export const FIRMA = 'Kevin';

export const TEXTOS = {
  buscarVela: 'Hay una vela escondida en la oscuridad',
  comoBuscar: 'Mueve el fósforo y acércalo a la mecha',
  abrirVentana: 'Abre la ventana',
  tituloArbol: 'Feliz Navidad',
  subtituloArbol: 'Hay un regalo esperándote',
  buscarRegalo: 'Encuentra tu regalo',
  comoBuscarRegalo: 'Gira el árbol y toca los regalos',
  tocaTuNombre: 'Toca el regalito con tu nombre',
  tocaParaAbrir: 'Toca el regalito para abrir la carta',
  volver: 'Volver al árbol',
  terminar: 'Terminar',
  final: 'Que nunca falten los momentos en familia',
};

/** Palabras que aparecen al tocar la pantalla. */
export const DESEOS = ['Feliz Navidad', 'Paz', 'Amor', 'Alegría', 'Esperanza', 'Fe', 'Unión', 'Gratitud', 'Luz'];

/** Mensajes de los regalos que no son de nadie en especial. */
export const SORPRESAS = [
  'Aquí había un abrazo muy fuerte. ¡Ya es tuyo!',
  'Una taza de chocolate caliente para el corazón.',
  'Un poquito de paz para guardar todo el año.',
  'Una carcajada en familia, de esas que no se olvidan.',
  'Una estrella para que nunca te falte luz.',
  'Un año nuevo lleno de sueños por cumplir.',
  'Fuerza para los días difíciles y alegría para los demás.',
  'Un villancico para cantar todos juntos, aunque desafinen.',
  'Una bendición para cada rincón de tu hogar.',
  'Un recuerdo bonito que todavía está por venir.',
  'Esperanza recién envuelta. No tiene fecha de vencimiento.',
  'Una tarde entera para estar con quienes más quieres.',
  'Amor del bueno. Alcanza para compartir.',
  'Un plato de picana y una mesa llena de gente.',
  'Un respiro profundo. Todo va a estar bien.',
  'Una amistad de las que duran toda la vida.',
  'Un poco de nieve, aunque afuera haga calor.',
  'Ganas de empezar de nuevo, todas las veces que haga falta.',
];

/**
 * Regalos grandes. Cada uno guarda un regalito por persona.
 * Cada "id" debe existir en privado/claves.json y tener su carta en privado/cartas.
 */
export const GRUPOS = [
  {
    etiqueta: 'Familia Bautista', lema: 'Con mucho cariño para ustedes', papel: 'dorado',
    personas: [
      { id: 'david', etiqueta: 'David' },
      { id: 'carolina', etiqueta: 'Carolina' },
      { id: 'nicole', etiqueta: 'Nicole' },
      { id: 'belen', etiqueta: 'Belén' },
      { id: 'familia', etiqueta: 'Toda la familia' },
    ],
  },
  {
    etiqueta: 'Hombres Jóvenes', lema: '«Anda conmigo» · Moisés 6:34', papel: 'azul',
    personas: [
      { id: 'jared', etiqueta: 'Jared', rol: 'Presidente' },
      { id: 'alvaro', etiqueta: 'Álvaro', rol: 'Consejero' },
      { id: 'cristian', etiqueta: 'Cristian', rol: 'Secretario' },
    ],
  },
  {
    etiqueta: 'Mujeres Jóvenes', lema: 'Presidencia de Mujeres Jóvenes', papel: 'vino',
    personas: [
      { id: 'abby', etiqueta: 'Abigail', rol: 'Presidenta' },
      { id: 'sherin', etiqueta: 'Sherin', rol: 'Primera consejera' },
      { id: 'marjorie', etiqueta: 'Marjorie', rol: 'Segunda consejera' },
      { id: 'belen-mj', etiqueta: 'Belén', rol: 'Secretaria' },
    ],
  },
  {
    etiqueta: 'Los Desvelados', lema: 'Un mensaje para todos ustedes', papel: 'verde',
    personas: [
      { id: 'desvelados', etiqueta: 'Los Desvelados', rol: 'Para todos' },
    ],
  },
];
