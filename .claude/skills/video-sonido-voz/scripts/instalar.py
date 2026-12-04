#!/usr/bin/env python3
"""Instala lo necesario para sonorizar videos: un entorno de Python con Piper TTS,
Kokoro y numpy, y voces en español. Todo queda en ~/.cache/video-sonido-voz/.

Uso:  python3 instalar.py            (en Windows: py instalar.py)
Se puede volver a ejecutar sin problema: solo descarga lo que falte.
"""
import hashlib
import io
import os
import subprocess
import sys
import tarfile
import urllib.request
import venv
from pathlib import Path

BASE = Path.home() / ".cache" / "video-sonido-voz"
VENV = BASE / "venv"
VOCES = BASE / "voces"

# Voces de Piper en español publicadas en GitHub (release v0.0.2 de rhasspy/piper).
# Hash SHA-256 del modelo .onnx para comprobar que la descarga es la esperada.
VOCES_ES = {
    "es-carlfm-x-low": "d69677323a907cd4963f42b29c20a98b5d6bfa7f3e64df339915e4650c00d125",   # dominio público
    "es-mls_10246-low": "3f9d76d2778778942297aab052aa7b2e67248d3f43614c889ee82901a230e197",  # CC BY 4.0
    "es-mls_9972-low": "afdd61beb26d3aba18245c0352a8173e7f96196fbe4979e115590e8f775c95f0",   # CC BY 4.0
}
URL = "https://github.com/rhasspy/piper/releases/download/v0.0.2/voice-{nombre}.tar.gz"

# Kokoro (Apache 2.0, uso comercial permitido): voces más naturales, en español
# em_alex y em_santa (hombre) y ef_dora (mujer). Modelo publicado en GitHub por kokoro-onnx.
KOKORO_URL = "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/{archivo}"
KOKORO = {
    "kokoro-v1.0.int8.onnx": "6e742170d309016e5891a994e1ce1559c702a2ccd0075e67ef7157974f6406cb",
    "voices-v1.0.bin": "bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d",
}


def python_venv() -> Path:
    return VENV / ("Scripts/python.exe" if os.name == "nt" else "bin/python")


def instalar_entorno() -> None:
    if not python_venv().exists():
        print("Creando entorno de Python en", VENV)
        venv.EnvBuilder(with_pip=True).create(VENV)
    print("Instalando piper-tts, kokoro-onnx y numpy…")
    subprocess.check_call([str(python_venv()), "-m", "pip", "install", "-q", "--upgrade", "piper-tts", "kokoro-onnx", "numpy"])


def sha256(ruta: Path) -> str:
    h = hashlib.sha256()
    with open(ruta, "rb") as f:
        for bloque in iter(lambda: f.read(1 << 20), b""):
            h.update(bloque)
    return h.hexdigest()


def descargar_voz(nombre: str, esperado: str) -> None:
    destino = VOCES / nombre
    modelo = destino / f"{nombre}.onnx"
    if modelo.exists() and sha256(modelo) == esperado:
        print("Voz lista:", nombre)
        return
    print("Descargando voz:", nombre)
    datos = urllib.request.urlopen(URL.format(nombre=nombre), timeout=300).read()
    destino.mkdir(parents=True, exist_ok=True)
    with tarfile.open(fileobj=io.BytesIO(datos), mode="r:gz") as tar:
        for m in tar.getmembers():
            nombre_archivo = Path(m.name).name
            if m.isfile() and nombre_archivo in (f"{nombre}.onnx", f"{nombre}.onnx.json", "MODEL_CARD"):
                (destino / nombre_archivo).write_bytes(tar.extractfile(m).read())
    if sha256(modelo) != esperado:
        modelo.unlink(missing_ok=True)
        sys.exit(f"La voz {nombre} no coincide con el hash esperado; se borró la descarga.")


def descargar_kokoro() -> None:
    d = BASE / "kokoro"
    d.mkdir(parents=True, exist_ok=True)
    for archivo, esperado in KOKORO.items():
        ruta = d / archivo
        if ruta.exists() and sha256(ruta) == esperado:
            print("Kokoro listo:", archivo)
            continue
        print("Descargando Kokoro:", archivo, "(puede tardar)")
        urllib.request.urlretrieve(KOKORO_URL.format(archivo=archivo), ruta)
        if sha256(ruta) != esperado:
            ruta.unlink(missing_ok=True)
            sys.exit(f"{archivo} no coincide con el hash esperado; se borró la descarga.")


def comprobar_ffmpeg() -> None:
    try:
        subprocess.run(["ffmpeg", "-version"], capture_output=True, check=True)
    except (OSError, subprocess.CalledProcessError):
        print("AVISO: falta ffmpeg. En Windows: winget install Gyan.FFmpeg · Mac: brew install ffmpeg · Linux: apt install ffmpeg")


if __name__ == "__main__":
    BASE.mkdir(parents=True, exist_ok=True)
    instalar_entorno()
    for n, h in VOCES_ES.items():
        descargar_voz(n, h)
    descargar_kokoro()
    comprobar_ffmpeg()
    print("Listo. Python del entorno:", python_venv())
