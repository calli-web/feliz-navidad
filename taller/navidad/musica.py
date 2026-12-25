"""Una caja musical hecha con matemáticas.

Toca "Noche de paz" (Franz Xaver Gruber, 1818), que es de dominio público.
"""
from __future__ import annotations

import wave
from pathlib import Path

import numpy as np

MUESTRAS = 44_100
SEMITONOS = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}

# (nota, tiempos). Compás de 3 tiempos, en Do mayor.
MELODIA = [
    ("G4", 1.5), ("A4", .5), ("G4", 1), ("E4", 3),
    ("G4", 1.5), ("A4", .5), ("G4", 1), ("E4", 3),
    ("D5", 2), ("D5", 1), ("B4", 3), ("C5", 2), ("C5", 1), ("G4", 3),
    ("A4", 2), ("A4", 1), ("C5", 1.5), ("B4", .5), ("A4", 1),
    ("G4", 1.5), ("A4", .5), ("G4", 1), ("E4", 3),
    ("A4", 2), ("A4", 1), ("C5", 1.5), ("B4", .5), ("A4", 1),
    ("G4", 1.5), ("A4", .5), ("G4", 1), ("E4", 3),
    ("D5", 2), ("D5", 1), ("F5", 1.5), ("D5", .5), ("B4", 1),
    ("C5", 3), ("E5", 3),
    ("C5", 1), ("G4", 1), ("E4", 1), ("G4", 1.5), ("F4", .5), ("D4", 1),
    ("C4", 6),
]
# Un acorde por compás.
ACORDES = ("C C C C G G C C F F C C F F C C G G C C C G C C").split()
TRIADAS = {"C": ("C3", "G3", "E4"), "G": ("G2", "D3", "B3"),
           "F": ("F2", "C3", "A3")}


class CajaMusical:
    def __init__(self, tempo: float = 84) -> None:
        self.pulso = 60 / tempo
        self.azar = np.random.default_rng(24)

    @staticmethod
    def frecuencia(nota: str) -> float:
        midi = 12 * (int(nota[-1]) + 1) + SEMITONOS[nota[0]]
        return 440 * 2 ** ((midi - 69) / 12)

    def campana(self, nota: str, fuerza: float, brillo: float = 1) -> np.ndarray:
        """Lámina de caja musical: armónicos que se apagan a distinto ritmo."""
        f = self.frecuencia(nota)
        t = np.arange(int(MUESTRAS * 3.2)) / MUESTRAS
        parciales = [(1, 1, 1.5), (2, .32, 2.6), (3.01, .16 * brillo, 4.5),
                     (5.4, .07 * brillo, 9), (8.9, .03 * brillo, 16)]
        onda = sum(a * np.sin(2 * np.pi * f * m * t) * np.exp(-d * t)
                   for m, a, d in parciales)
        onda *= np.minimum(1, t / .004) * np.minimum(1, (3.2 - t) / .3)
        return fuerza * onda

    def componer(self) -> np.ndarray:
        tiempos = sum(d for _, d in MELODIA)
        largo = int(tiempos * self.pulso * MUESTRAS)
        pista = np.zeros((largo, 2))

        def poner(tiempo: float, nota: str, fuerza: float, lado: float, brillo=1):
            """Suma una nota; lo que sobra al final vuelve al inicio (bucle)."""
            inicio = int((tiempo * self.pulso + self.azar.uniform(0, .012)) * MUESTRAS)
            onda = self.campana(nota, fuerza, brillo)
            lugar = (inicio + np.arange(len(onda))) % largo
            pista[lugar, 0] += onda * np.sqrt(1 - lado)
            pista[lugar, 1] += onda * np.sqrt(lado)

        momento = 0.0
        for nota, dura in MELODIA:
            alta = nota[0] + str(int(nota[-1]) + 1)
            poner(momento, alta, .5, .55)
            poner(momento, nota, .22, .45, .5)
            momento += dura
        for compas, acorde in enumerate(ACORDES):
            for i, nota in enumerate(TRIADAS[acorde]):
                poner(compas * 3 + i, nota, .26 if i == 0 else .17, .35 + .15 * i, .3)
        return self.sala(pista)

    @staticmethod
    def sala(pista: np.ndarray) -> np.ndarray:
        """Eco suave, como en una habitación grande."""
        mezcla = pista.copy()
        for ms, nivel in ((37, .22), (61, .2), (97, .17), (149, .14),
                          (227, .11), (349, .08), (521, .05)):
            mezcla += nivel * np.roll(pista[:, ::-1], int(ms * MUESTRAS / 1000), axis=0)
        return mezcla / np.abs(mezcla).max() * .8

    def guardar(self, ruta: Path) -> None:
        datos = (self.componer() * 32767).astype("<i2")
        with wave.open(str(ruta), "wb") as archivo:
            archivo.setnchannels(2)
            archivo.setsampwidth(2)
            archivo.setframerate(MUESTRAS)
            archivo.writeframes(datos.tobytes())
