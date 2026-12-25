"""Cartas y su cifrado.

Cada carta se cierra con AES-256-GCM. La llave se obtiene de la contraseña de
la persona, así que en la página publicada solo queda texto ilegible.
"""
from __future__ import annotations

import base64
import hashlib
import json
import os
import unicodedata
from dataclasses import dataclass
from pathlib import Path
from string import ascii_lowercase, digits

from cryptography.hazmat.primitives.ciphers.aead import AESGCM

from .claves import nueva

VUELTAS = 600_000   # repeticiones de PBKDF2: hace lento probar contraseñas
BLOQUE = 4096       # todas las cartas se rellenan para no revelar su largo


def normalizar(clave: str) -> str:
    """Deja solo letras y números, sin tildes. js/cartas.js hace lo mismo."""
    texto = unicodedata.normalize("NFD", clave.lower())
    return "".join(c for c in texto if c in ascii_lowercase + digits)


@dataclass(frozen=True)
class Carta:
    """Una carta con su destinatario."""

    id: str
    para: str
    texto: str

    def a_bytes(self) -> bytes:
        datos = json.dumps({"para": self.para, "texto": self.texto},
                           ensure_ascii=False).encode("utf-8")
        relleno = -len(datos) % BLOQUE
        return datos + b" " * relleno


class Cofre:
    """Cierra cartas con contraseña."""

    def cerrar(self, carta: Carta, clave: str) -> dict[str, str]:
        sal, vector = os.urandom(16), os.urandom(12)
        llave = hashlib.pbkdf2_hmac("sha256", normalizar(clave).encode(),
                                    sal, VUELTAS, dklen=32)
        cerrado = AESGCM(llave).encrypt(vector, carta.a_bytes(),
                                        carta.id.encode())
        a_texto = lambda b: base64.b64encode(b).decode()
        return {"sal": a_texto(sal), "vector": a_texto(vector),
                "datos": a_texto(cerrado)}


class Buzon:
    """Lee la carpeta privada y escribe el archivo cifrado de la página."""

    def __init__(self, privado: Path, destino: Path) -> None:
        self.privado = privado
        self.destino = destino
        self.cofre = Cofre()

    def completar_claves(self) -> dict:
        """Crea una contraseña para quien no tenga y actualiza la lista."""
        ruta = self.privado / "claves.json"
        personas = json.loads(ruta.read_text(encoding="utf-8"))
        for datos in personas.values():
            datos["clave"] = datos["clave"] or nueva()
        lineas = ",\n".join(f"  {json.dumps(i)}: {json.dumps(d, ensure_ascii=False)}"
                            for i, d in personas.items())
        ruta.write_text("{\n" + lineas + "\n}\n", encoding="utf-8")

        lista, grupo = ["CONTRASEÑAS (solo para ti, no las subas)"], None
        for datos in personas.values():
            if datos["grupo"] != grupo:
                grupo = datos["grupo"]
                lista += ["", grupo]
            lista.append(f"  {datos['para']}: {datos['clave']}")
        (self.privado / "LISTA-DE-CLAVES.txt").write_text(
            "\n".join(lista) + "\n", encoding="utf-8")
        return personas

    def publicar(self) -> list[str]:
        personas = self.completar_claves()
        cerradas = {}
        for id_, datos in personas.items():
            texto = (self.privado / "cartas" / f"{id_}.txt").read_text(
                encoding="utf-8").strip()
            carta = Carta(id_, datos["para"], texto)
            cerradas[id_] = self.cofre.cerrar(carta, datos["clave"])
        salida = {"vueltas": VUELTAS, "cartas": cerradas}
        self.destino.parent.mkdir(exist_ok=True)
        self.destino.write_text(json.dumps(salida, indent=1), encoding="utf-8")
        return list(cerradas)
