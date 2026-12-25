"""Abre la página en tu computadora:  python ver.py   (Ctrl + C para salir)"""
import webbrowser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


class Servidor(SimpleHTTPRequestHandler):
    # Windows a veces no conoce estos tipos y el navegador rechaza el archivo.
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map,
                      ".js": "text/javascript", ".json": "application/json",
                      ".mp3": "audio/mpeg", ".woff2": "font/woff2"}

    def end_headers(self) -> None:
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, *_) -> None:
        pass


if __name__ == "__main__":
    carpeta = str(Path(__file__).resolve().parent)
    servidor = ThreadingHTTPServer(("127.0.0.1", 0),
                                   partial(Servidor, directory=carpeta))
    direccion = f"http://localhost:{servidor.server_port}"
    print("Tu página está en", direccion, "  (Ctrl + C para salir)")
    webbrowser.open(direccion)
    try:
        servidor.serve_forever()
    except KeyboardInterrupt:
        print("\n¡Feliz Navidad!")
