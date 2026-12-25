# Guía paso a paso

## 1. Publicar la página gratis

1. Descomprime `feliz-navidad.zip`.
2. En GitHub Desktop elige el repositorio **feliz-navidad** y abre **Repository → Show in Explorer**.
3. Copia dentro de esa carpeta todo lo que hay dentro del zip. El archivo `index.html` debe quedar directamente ahí, no dentro de otra carpeta.
4. Vuelve a GitHub Desktop. Abajo a la izquierda, en **Summary**, escribe `Página de Navidad`, presiona **Commit to main** y luego **Push origin**.
5. En github.com abre el repositorio y entra a **Settings → Pages**. En **Branch** elige `main` y `/ (root)`, y presiona **Save**.
6. Espera uno o dos minutos. Tu página estará en `https://TU-CUENTA.github.io/feliz-navidad/`.

El repositorio debe ser público para que GitHub Pages sea gratis.

> **Nunca subas la carpeta `privado`.** Ahí están las cartas sin cifrar y las contraseñas.
> El archivo `.gitignore` la oculta de GitHub Desktop. Si alguna vez la ves en la lista de cambios, no hagas el commit.

## 2. Verla en tu computadora

Abre la carpeta en Visual Studio Code, luego **Terminal → New Terminal**, y escribe:

    python ver.py

Si Windows no reconoce `python`, prueba con `py ver.py`. Abrir `index.html` con doble clic no funciona: el navegador bloquea los archivos 3D.

## 3. Poner tu canción

Copia tu canción en la carpeta `audio` con el nombre `musica.mp3` y reemplaza la que está. Haz commit y push.
Si usas otro nombre, escríbelo en `js/config.js`, en la línea `MUSICA`.

La canción que viene es "Noche de paz", hecha con Python. Es de dominio público.

## 4. Cambiar los textos de la página

Los títulos, los grupos y los mensajes de los regalos sorpresa están en `js/config.js`.

## 5. Cambiar una carta o agregar a otra persona

1. Descomprime `privado.zip` dentro de la carpeta del proyecto. Debe quedar `privado/cartas` y `privado/claves.json`.
2. Edita la carta en `privado/cartas`.
   Para agregar a alguien, crea su carta (`privado/cartas/ana.txt`), añade su línea en `privado/claves.json` con la clave vacía (`"clave": ""`) y ponla en su grupo en `js/config.js`. El programa inventa la contraseña.
3. En la terminal de Visual Studio Code escribe:

       pip install -r taller/requisitos.txt
       python taller/construir.py

4. Mira la lista actualizada en `privado/LISTA-DE-CLAVES.txt`.
5. Haz commit y push. La carpeta `privado` no debe aparecer en la lista de cambios.

## Qué hace cada archivo

| Archivo | Para qué sirve |
| --- | --- |
| `index.html`, `css/estilo.css` | Botones, títulos, contraseña y cartas |
| `js/principal.js` | Dirige la historia, la cámara y el giro del árbol |
| `js/fuego.js` | Fósforo, vela, llamas y chispas |
| `js/cuarto.js` | Cuarto, chimenea y ventana |
| `js/exterior.js` | Cielo, montañas, bosque y nieve |
| `js/arbol.js` | Árbol que crece y se adorna |
| `js/regalos.js` | Regalos, moños y etiquetas |
| `js/texturas.js` | Dibuja madera, ladrillos y papeles |
| `js/sonido.js` | Música y efectos |
| `js/cartas.js` | Abre las cartas cifradas |
| `taller/` | Python: cifra las cartas y crea la música |
| `lib/three/` | Three.js, la biblioteca 3D (licencia MIT) |
