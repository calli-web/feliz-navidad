"""Prepara la página.

    python taller/construir.py            cifra las cartas
    python taller/construir.py --musica   además vuelve a crear la caja musical

Antes de la primera vez:  pip install -r taller/requisitos.txt
"""
import argparse
from pathlib import Path

from navidad.cartas import Buzon

RAIZ = Path(__file__).resolve().parent.parent


def main() -> None:
    opciones = argparse.ArgumentParser(description="Prepara la página navideña")
    opciones.add_argument("--musica", action="store_true",
                          help="crea audio/caja-musical.wav")
    args = opciones.parse_args()

    listas = Buzon(RAIZ / "privado", RAIZ / "datos" / "cartas.json").publicar()
    print("Cartas cifradas:", ", ".join(listas))

    if args.musica:
        from navidad.musica import CajaMusical
        ruta = RAIZ / "audio" / "caja-musical.wav"
        CajaMusical().guardar(ruta)
        print("Música creada:", ruta)


if __name__ == "__main__":
    main()
