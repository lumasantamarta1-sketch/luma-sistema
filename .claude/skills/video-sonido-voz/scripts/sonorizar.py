#!/usr/bin/env python3
"""Agrega voz en off, música y efectos de sonido a un video, sin servicios pagos.

  medir     guion.json                      -> duración de cada línea de voz (para cuadrar el video)
  muestras  carpeta/                        -> una muestra de cada voz y de cada estilo de música
  mezclar   guion.json video.mp4 salida.mp4 -> video final con voz, música y efectos

Requiere haber ejecutado instalar.py (crea ~/.cache/video-sonido-voz). El script se
vuelve a lanzar solo con el Python de ese entorno si hace falta.
"""
import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path

BASE = Path.home() / ".cache" / "video-sonido-voz"
VENV_PY = BASE / "venv" / ("Scripts/python.exe" if os.name == "nt" else "bin/python")

try:
    import numpy as np
    try:
        import piper_tts  # noqa: F401
        PIPER_MOD = "piper_tts"
    except ImportError:
        import piper  # noqa: F401
        PIPER_MOD = "piper"
except ImportError:
    if VENV_PY.exists() and Path(sys.executable).resolve() != VENV_PY.resolve():
        os.execv(str(VENV_PY), [str(VENV_PY), *sys.argv])
    sys.exit("Falta el entorno. Ejecuta primero: python3 instalar.py")

SR = 44100
VOCES_KOKORO = ("em_alex", "em_santa", "ef_dora")  # español: hombre, hombre (Papá Noel), mujer
ESTILOS = ("alegre", "feria", "navidad", "nochebuena", "caribe", "emotivo", "documental")
EFECTOS = ("pop", "whoosh", "campana", "ding", "tada", "brillo", "brindis", "aplausos", "fuegos", "cascabeles",
           "alarma", "vibrar", "golpe", "boing", "silbato", "puerta", "llaves", "zas", "estrellas",
           "boom", "riser", "impacto", "retumbo")


# ---------------------------------------------------------------- audio io
def leer_audio(ruta: Path) -> "np.ndarray":
    """Cualquier audio -> mono float32 a 44.1 kHz (vía ffmpeg)."""
    crudo = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(ruta), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
        capture_output=True, check=True,
    ).stdout
    return np.frombuffer(crudo, dtype=np.float32).copy()


def escribir_wav(ruta: Path, x: "np.ndarray") -> None:
    x = np.clip(x, -1, 1)
    subprocess.run(
        ["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", str(ruta)],
        input=x.astype(np.float32).tobytes(), check=True,
    )


def duracion_video(ruta: Path) -> float:
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(ruta)],
        capture_output=True, text=True, check=True,
    ).stdout
    return float(out.strip())


# ---------------------------------------------------------------- voz
_KOKORO = None


def kokoro():
    global _KOKORO
    if _KOKORO is None:
        try:
            from kokoro_onnx import Kokoro
        except ImportError:
            sys.exit("Falta Kokoro. Ejecuta instalar.py de nuevo.")
        d = BASE / "kokoro"
        _KOKORO = Kokoro(str(d / "kokoro-v1.0.int8.onnx"), str(d / "voices-v1.0.bin"))
    return _KOKORO


def voz_por_defecto() -> str:
    return "kokoro:em_alex" if (BASE / "kokoro" / "voices-v1.0.bin").exists() else "es-carlfm-x-low"


def modelo_voz(nombre: str) -> Path:
    ruta = BASE / "voces" / nombre / f"{nombre}.onnx"
    if not ruta.exists():
        sys.exit(f"No encuentro la voz {nombre}. Ejecuta instalar.py. Voces: {', '.join(p.name for p in (BASE / 'voces').glob('*'))}")
    return ruta


def bajar_tono(x: "np.ndarray", semitonos: float) -> "np.ndarray":
    """Cambia el tono sin cambiar la duración ni deformar la voz (rubberband de ffmpeg)."""
    if not semitonos:
        return x
    with tempfile.TemporaryDirectory() as d:
        a, b = Path(d) / "a.wav", Path(d) / "b.wav"
        escribir_wav(a, x)
        subprocess.run(
            ["ffmpeg", "-v", "error", "-y", "-i", str(a), "-af",
             f"rubberband=pitch={2 ** (semitonos / 12):.4f}:formant=preserved:pitchq=quality", str(b)], check=True)
        return leer_audio(b)


def decir(texto: str, voz: str, velocidad: float, tmp: Path, tono: float = 0.0) -> "np.ndarray":
    wav = tmp / f"voz_{abs(hash((texto, voz, velocidad)))}.wav"
    if voz.startswith("kokoro:"):
        audio, sr = kokoro().create(texto, voice=voz.split(":", 1)[1], speed=velocidad, lang="es")
        crudo = tmp / "kokoro.f32"
        crudo.write_bytes(np.asarray(audio, dtype=np.float32).tobytes())
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(sr), "-ac", "1", "-i", str(crudo), str(wav)], check=True)
    else:
        subprocess.run(
            [sys.executable, "-m", PIPER_MOD, "-m", str(modelo_voz(voz)), "-f", str(wav),
             "--length-scale", f"{1 / max(velocidad, 0.3):.3f}", "--sentence-silence", "0.15"],
            input=texto.encode("utf-8"), capture_output=True, check=True,
        )
    x = bajar_tono(leer_audio(wav), tono)
    # recorta silencios del principio y del final
    activo = np.where(np.abs(x) > 0.01)[0]
    if len(activo):
        x = x[max(0, activo[0] - 400): activo[-1] + 2000]
    return x / (np.max(np.abs(x)) + 1e-9) * 0.9


def pulir_voz(x: "np.ndarray") -> "np.ndarray":
    """Limpia retumbes, da cuerpo y presencia y comprime un poco (cadena de ffmpeg)."""
    with tempfile.TemporaryDirectory() as d:
        a, b = Path(d) / "a.wav", Path(d) / "b.wav"
        escribir_wav(a, x)
        subprocess.run(
            ["ffmpeg", "-v", "error", "-y", "-i", str(a), "-af",
             "highpass=f=70,bass=g=2.5:f=150,equalizer=f=3000:t=q:w=1.2:g=2.5,acompressor=threshold=0.12:ratio=3:attack=5:release=120,"
             "aecho=0.8:0.5:35:0.12", str(b)], check=True)
        return leer_audio(b)


def pulir_grabacion(x: "np.ndarray") -> "np.ndarray":
    """Para una voz grabada con el celular: quita ruido de fondo y retumbes, da presencia y empareja el volumen."""
    with tempfile.TemporaryDirectory() as d:
        a, b = Path(d) / "a.wav", Path(d) / "b.wav"
        escribir_wav(a, x / (np.max(np.abs(x)) + 1e-9) * 0.9)
        subprocess.run(
            ["ffmpeg", "-v", "error", "-y", "-i", str(a), "-af",
             "highpass=f=80,afftdn=nf=-30,equalizer=f=3000:t=q:w=1.2:g=2,"
             "acompressor=threshold=0.1:ratio=3:attack=5:release=150,agate=threshold=0.015:ratio=3:release=200", str(b)], check=True)
        y = leer_audio(b)
    return y / (np.max(np.abs(y)) + 1e-9) * 0.9


def pulir_documental(x: "np.ndarray", limpiar: bool = False) -> "np.ndarray":
    """Voz estilo documental/dato curioso: seca (sin eco), cálida y oscura, muy comprimida y al frente."""
    with tempfile.TemporaryDirectory() as d:
        a, b = Path(d) / "a.wav", Path(d) / "b.wav"
        escribir_wav(a, x / (np.max(np.abs(x)) + 1e-9) * 0.9)
        cadena = ("highpass=f=75," + ("afftdn=nf=-28," if limpiar else "") +
                  "equalizer=f=120:t=q:w=1:g=1.5,equalizer=f=350:t=q:w=1.2:g=-1.5,equalizer=f=800:t=q:w=1:g=2,equalizer=f=2500:t=q:w=1.4:g=3,"
                  "equalizer=f=7000:t=q:w=1:g=-2,deesser=i=0.4,"
                  "acompressor=threshold=0.06:ratio=5:attack=3:release=80:makeup=2,alimiter=limit=0.95:attack=2:release=40")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(a), "-af", cadena, str(b)], check=True)
        y = leer_audio(b)
    return y / (np.max(np.abs(y)) + 1e-9) * 0.95


# ---------------------------------------------------------------- síntesis
def nota(n: int) -> float:  # número MIDI -> Hz
    return 440.0 * 2 ** ((n - 69) / 12)


def env(n: int, ataque: float, caida: float) -> "np.ndarray":
    t = np.arange(n) / SR
    return np.minimum(1, t / max(ataque, 1e-4)) * np.exp(-t / caida)


def pulsado(f: float, dur: float, brillo: float = 1.0) -> "np.ndarray":
    n = int(dur * SR); t = np.arange(n) / SR
    s = sum((brillo ** (k - 1)) / k * np.sin(2 * np.pi * f * k * t) * np.exp(-t * (2 + k * 1.5)) for k in range(1, 7))
    return s * env(n, 0.004, dur * 0.6)


def campana(f: float, dur: float = 1.6) -> "np.ndarray":
    n = int(dur * SR); t = np.arange(n) / SR
    parciales = [(1, 1, 1.4), (2.0, .55, .9), (2.76, .4, .6), (5.4, .25, .35), (8.93, .12, .2)]
    return sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t / d) for r, a, d in parciales) * env(n, 0.002, 10) * 0.5


def colchon(fs, dur: float) -> "np.ndarray":
    n = int(dur * SR); t = np.arange(n) / SR
    s = sum(np.sin(2 * np.pi * f * t + np.sin(2 * np.pi * 0.3 * t)) + 0.3 * np.sin(2 * np.pi * f * 2.003 * t) for f in fs)
    a = np.minimum(1, t / 0.4) * np.minimum(1, (dur - t) / 0.4)
    return s * a / len(fs)


def bombo(dur: float = 0.35) -> "np.ndarray":
    n = int(dur * SR); t = np.arange(n) / SR
    f = 45 + 90 * np.exp(-t * 30)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9)


def ruido(dur: float, caida: float, agudo: bool = True, semilla: int = 0) -> "np.ndarray":
    n = int(dur * SR)
    r = np.random.default_rng(semilla).uniform(-1, 1, n)
    if agudo:
        r = np.diff(r, prepend=0) * 0.5
    return r * np.exp(-np.arange(n) / SR / caida)


def poner(pista: "np.ndarray", sonido: "np.ndarray", t: float, vol: float = 1.0) -> None:
    i = int(t * SR)
    if i >= len(pista) or i < 0:
        return
    j = min(len(pista), i + len(sonido))
    pista[i:j] += sonido[: j - i] * vol


ACORDES = {  # grados en Do mayor, notas MIDI
    "I": [60, 64, 67], "V": [55, 59, 62], "vi": [57, 60, 64], "IV": [53, 57, 60], "ii": [50, 53, 57], "iii": [52, 55, 59],
}
PROG = {
    "alegre": ("I V vi IV", 112, 0),
    "feria": ("I IV V IV", 124, 2),      # en Re
    "navidad": ("I vi IV V", 96, 7),     # en Sol
    "emotivo": ("vi IV I V", 76, 0),
}


def marimba(f: float, dur: float = 0.6) -> "np.ndarray":
    n = int(dur * SR); t = np.arange(n) / SR
    s = np.sin(2 * np.pi * f * t) * np.exp(-t * 5) + 0.35 * np.sin(2 * np.pi * f * 3.9 * t) * np.exp(-t * 18) \
        + 0.12 * np.sin(2 * np.pi * f * 9.2 * t) * np.exp(-t * 40)
    return s * env(n, 0.002, 10)


def cascabel(dur: float = 0.12, semilla: int = 0) -> "np.ndarray":
    n = int(dur * SR); t = np.arange(n) / SR
    r = np.random.default_rng(semilla)
    s = np.diff(r.uniform(-1, 1, n), prepend=0) * 0.4
    for f in (5200, 6300, 7400, 8900):
        s += 0.25 * np.sin(2 * np.pi * f * (1 + r.uniform(-.02, .02)) * t)
    return s * np.exp(-t / 0.035)


def musica_nochebuena(dur: float, bpm: int = 132, caribe: bool = False) -> "np.ndarray":
    """Fiesta decembrina: marimba con melodía propia, bajo de cumbia, guacharaca,
    cascabeles, palmas y campanas. Composición original, libre de derechos."""
    raiz = 62                                # Re mayor
    grado = {1: 0, 2: 2, 3: 4, 4: 5, 5: 7, 6: 9, 7: 11, 8: 12, 9: 14}
    acordes = {"I": (0, 4, 7), "IV": (5, 9, 12), "V": (7, 11, 14)}
    prog = ["I", "IV", "V", "I", "I", "IV", "V", "I"]
    melodia = [
        [5, 0, 5, 6, 5, 0, 3, 0], [4, 0, 4, 5, 6, 0, 4, 0], [7, 0, 5, 0, 9, 0, 7, 0], [8, 0, 5, 0, 3, 0, 1, 0],
        [3, 4, 5, 0, 8, 0, 5, 0], [6, 0, 6, 5, 4, 0, 6, 0], [5, 0, 4, 3, 2, 0, 0, 0], [1, 0, 3, 5, 8, 0, 0, 0],
    ]
    pista = np.zeros(int((dur + 3) * SR))
    beat, ocho = 60 / bpm, 30 / bpm
    compases = int(np.ceil(dur / (4 * beat))) + 1
    for c in range(compases):
        t0 = c * 4 * beat
        ac = acordes[prog[c % 8]]
        fila = melodia[c % 8]
        for k, g in enumerate(fila):
            if g:
                largo = next((j for j in range(k + 1, 8) if fila[j]), 8) - k
                poner(pista, marimba(nota(raiz + 12 + grado[g]), max(0.35, largo * ocho * 1.2)), t0 + k * ocho, 0.30)
                if not caribe:
                    poner(pista, campana(nota(raiz + 24 + grado[g]), 0.6), t0 + k * ocho, 0.035)
        for b in range(4):                    # bajo de cumbia: tónica y quinta
            tb = t0 + b * beat
            poner(pista, pulsado(nota(raiz - 24 + ac[0] + (7 if b % 2 else 0)), beat * 0.8, 0.35), tb, 0.38)
            poner(pista, bombo(0.25), tb, 0.45 if b % 2 == 0 else 0.2)
            if b % 2:
                poner(pista, ruido(0.18, 0.045, True, c * 4 + b), tb, 0.28)             # palmas
            for n in ac:                      # acordes en contratiempo
                poner(pista, pulsado(nota(raiz + n), ocho * 0.9, 0.6), tb + ocho, 0.055)
        for k in range(16):                   # guacharaca
            acento = 0.16 if k % 4 in (0, 2) else 0.07
            poner(pista, ruido(0.07, 0.02, True, 900 + c * 16 + k), t0 + k * beat / 4, acento)
        if caribe:                            # tambora y maracas, metales en el remate de cada 2 compases
            for k in range(8):
                if k in (0, 3, 6):
                    poner(pista, bombo(0.3) * 0.8 + ruido(0.3, 0.03, False, 40 + c * 8 + k) * 0.3, t0 + k * ocho, 0.35)
                poner(pista, ruido(0.05, 0.012, True, 600 + c * 8 + k), t0 + k * ocho, 0.12)
            if c % 2 == 1:
                for k, n in enumerate((ac[0] + 12, ac[1] + 12, ac[2] + 12)):
                    poner(pista, pulsado(nota(raiz + n), 0.22, 0.95), t0 + 3 * beat + k * ocho / 2, 0.22)
        else:
            for k in range(8):                # cascabeles
                poner(pista, cascabel(0.12, 300 + c * 8 + k), t0 + k * ocho, 0.10 if k % 2 else 0.16)
    pista = pista[: int(dur * SR)]
    fi, fo = int(0.15 * SR), int(min(2.0, dur / 4) * SR)
    pista[:fi] *= np.linspace(0, 1, fi)
    pista[-fo:] *= np.linspace(1, 0, fo)
    return pista / (np.max(np.abs(pista)) + 1e-9) * 0.8


def musica_documental(dur: float) -> "np.ndarray":
    """Fondo de documental/dato curioso: dron grave oscuro, pulso de sub y brillo lejano."""
    n = int((dur + 3) * SR); t = np.arange(n) / SR
    raices = [nota(38), nota(38), nota(34), nota(36)]          # Re, Re, Sib, Do (graves)
    seg = 4.0
    f = np.array([raices[int(x // seg) % 4] for x in t])
    fase = 2 * np.pi * np.cumsum(f) / SR
    dron = (np.sin(fase) + .5 * np.sin(fase * 1.5) + .35 * np.sin(fase * 2.003) + .2 * np.sin(fase * 0.5)) * (0.75 + 0.25 * np.sin(2 * np.pi * t / 8))
    aire = np.convolve(np.random.default_rng(31).uniform(-1, 1, n), np.ones(400) / 400, "same") * 6 * (0.6 + 0.4 * np.sin(2 * np.pi * t / 5.3))
    pista = dron * 0.22 + aire * 0.25
    for k in range(int(dur / 1.0) + 2):                          # pulso tipo latido cada segundo
        poner(pista, bombo(0.5) * 0.9, k * 1.0, 0.5)
        poner(pista, bombo(0.4) * 0.6, k * 1.0 + 0.24, 0.3)
    for k in range(int(dur / 2.0) + 1):                          # destellos agudos lejanos
        poner(pista, campana(nota([86, 81, 84, 79][k % 4]), 2.5), k * 2.0 + 1.0, 0.035)
    return pista

def musica(estilo: str, dur: float) -> "np.ndarray":
    if estilo == "documental":
        return musica_documental(dur)
    if estilo == "nochebuena":
        return musica_nochebuena(dur)
    if estilo == "caribe":
        return musica_nochebuena(dur, 142, caribe=True)
    if estilo not in PROG:
        sys.exit(f"Estilo desconocido: {estilo}. Usa: {', '.join(ESTILOS)}")
    grados, bpm, tono = PROG[estilo]
    grados = grados.split()
    pista = np.zeros(int((dur + 3) * SR))
    beat = 60 / bpm
    compas = 4 * beat
    total_comp = int(np.ceil(dur / compas)) + 1
    for c in range(total_comp):
        t0 = c * compas
        acorde = [n + tono for n in ACORDES[grados[c % len(grados)]]]
        raiz = acorde[0] - 24
        if estilo == "emotivo":
            poner(pista, colchon([nota(n) for n in acorde], compas + 0.4), t0, 0.22)
            for k, n in enumerate([acorde[0], acorde[1], acorde[2], acorde[1] + 12, acorde[2], acorde[1], acorde[0] + 12, acorde[2]]):
                poner(pista, pulsado(nota(n + 12), 1.2, 0.5), t0 + k * beat / 2, 0.16)
            poner(pista, pulsado(nota(raiz + 12), compas, 0.3), t0, 0.25)
            continue
        poner(pista, colchon([nota(n) for n in acorde], compas + 0.4), t0, 0.08)
        for b in range(4):
            tb = t0 + b * beat
            poner(pista, pulsado(nota(raiz + (12 if b % 2 else 0)), beat * 0.9, 0.4), tb, 0.35)   # bajo
            poner(pista, bombo(), tb, 0.55 if b in (0, 2) or estilo == "feria" else 0.0)
            if b in (1, 3):
                poner(pista, ruido(0.2, 0.05, True, c * 4 + b), tb, 0.25)                       # palmas
            for h in range(2):
                poner(pista, ruido(0.06, 0.012, True, 100 + c * 8 + b * 2 + h), tb + h * beat / 2, 0.08)  # hi-hat
        arpegio = [0, 1, 2, 1, 2, 0, 1, 2]
        for k, idx in enumerate(arpegio):
            n = acorde[idx] + 12
            if estilo == "navidad":
                poner(pista, campana(nota(n + 12), 1.2), t0 + k * beat / 2, 0.10)
                poner(pista, ruido(0.12, 0.03, True, 500 + c * 8 + k), t0 + k * beat / 2, 0.07)   # cascabeles
            else:
                poner(pista, pulsado(nota(n), beat, 0.7), t0 + k * beat / 2, 0.16)
        if estilo == "feria" and c % 2 == 0:
            poner(pista, campana(nota(acorde[2] + 24), 1.0), t0, 0.08)
    pista = pista[: int(dur * SR)]
    # entrada y salida suaves
    fi, fo = int(0.3 * SR), int(min(2.0, dur / 4) * SR)
    pista[:fi] *= np.linspace(0, 1, fi)
    pista[-fo:] *= np.linspace(1, 0, fo)
    return pista / (np.max(np.abs(pista)) + 1e-9) * 0.8


def efecto(tipo: str) -> "np.ndarray":
    if tipo == "pop":
        n = int(0.15 * SR); t = np.arange(n) / SR
        return np.sin(2 * np.pi * np.cumsum(900 * np.exp(-t * 25) + 300) / SR) * np.exp(-t * 30)
    if tipo == "whoosh":
        n = int(0.7 * SR); t = np.arange(n) / SR
        r = np.convolve(np.random.default_rng(7).uniform(-1, 1, n), np.ones(12) / 12, "same")
        return r * np.sin(np.pi * t / t[-1]) ** 2 * 1.6
    if tipo == "campana":
        return campana(nota(84), 2.0)
    if tipo == "ding":
        return campana(nota(91), 1.0) * 0.8
    if tipo == "tada":
        x = np.zeros(int(1.8 * SR))
        for k, n in enumerate([72, 76, 79, 84]):
            poner(x, campana(nota(n), 1.5), k * 0.09, 0.6)
        return x
    if tipo == "brillo":
        x = np.zeros(int(1.2 * SR))
        for k, n in enumerate([88, 91, 95, 100, 103]):
            poner(x, campana(nota(n), 0.8), k * 0.06, 0.35)
        return x
    if tipo == "brindis":
        x = np.zeros(int(1.2 * SR)); n = int(0.9 * SR); t = np.arange(n) / SR
        for k, base in enumerate((2400, 2650)):
            golpe = sum(a * np.sin(2 * np.pi * base * r * t) * np.exp(-t / d) for r, a, d in ((1, 1, .5), (1.53, .6, .35), (2.17, .4, .25), (2.9, .25, .15)))
            poner(x, golpe * env(n, 0.001, 10) * 0.5, k * 0.11, 1.0 - k * 0.3)
        return x
    if tipo == "aplausos":
        x = np.zeros(int(2.4 * SR)); r = np.random.default_rng(11)
        for _ in range(260):
            t = r.uniform(0, 2.0)
            g = np.sin(np.pi * min(1, t / 0.4)) if t < 0.4 else np.exp(-(t - 0.4) / 0.9)
            poner(x, ruido(0.03, 0.006, True, int(r.integers(1e6))) * (1 + r.uniform(-.3, .3)), t, 0.5 * g)
        return x
    if tipo == "fuegos":
        x = np.zeros(int(2.6 * SR)); n = int(0.7 * SR); t = np.arange(n) / SR
        silbido = np.sin(2 * np.pi * np.cumsum(1400 + 1600 * t / t[-1]) / SR) * np.minimum(1, t / 0.1) * 0.25
        poner(x, silbido, 0)
        poner(x, np.convolve(ruido(1.2, 0.35, False, 21), np.ones(60) / 60, "same") * 2.5, 0.7)
        poner(x, bombo(0.8), 0.7, 0.8)
        r = np.random.default_rng(5)
        for _ in range(70):
            poner(x, ruido(0.015, 0.003, True, int(r.integers(1e6))), 0.85 + r.uniform(0, 1.4), r.uniform(.2, .6))
        return x
    if tipo == "cascabeles":
        x = np.zeros(int(1.4 * SR))
        for k in range(14):
            poner(x, cascabel(0.15, 700 + k), k * 0.075, 0.5 * (1 - k / 16))
        return x
    if tipo == "alarma":                     # despertador de campanita, insistente
        x = np.zeros(int(1.6 * SR)); n = int(0.05 * SR); t = np.arange(n) / SR
        golpe = (np.sin(2 * np.pi * 2100 * t) + .6 * np.sin(2 * np.pi * 3150 * t) + .3 * np.sign(np.sin(2 * np.pi * 1050 * t))) * np.exp(-t * 40)
        for k in range(int(1.5 / 0.05)):
            poner(x, golpe, k * 0.05, 0.5 if (k // 6) % 2 == 0 else 0.0)
        return x
    if tipo == "vibrar":                     # celular vibrando
        n = int(0.7 * SR); t = np.arange(n) / SR
        return np.sign(np.sin(2 * np.pi * 170 * t)) * 0.3 * (np.sin(2 * np.pi * 6 * t) > -0.2) * np.minimum(1, (t[-1] - t) / 0.05)
    if tipo == "golpe":                      # caída al suelo
        return bombo(0.5) * 1.2 + np.convolve(ruido(0.5, 0.06, False, 3), np.ones(30) / 30, "same") * 1.5
    if tipo == "boing":
        n = int(0.6 * SR); t = np.arange(n) / SR
        f = 220 + 140 * np.sin(2 * np.pi * 9 * t) * np.exp(-t * 4) + 120 * t
        return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 4) * 0.8
    if tipo == "silbato":                    # silbato de émbolo, bajando (momento torpe)
        n = int(0.8 * SR); t = np.arange(n) / SR
        f = 1800 - 1300 * (t / t[-1]) + 25 * np.sin(2 * np.pi * 6 * t)
        return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum(1, t / 0.03) * np.minimum(1, (t[-1] - t) / 0.1) * 0.45
    if tipo == "puerta":                     # portazo
        return bombo(0.4) + np.convolve(ruido(0.4, 0.08, False, 9), np.ones(8) / 8, "same") * 1.2
    if tipo == "llaves":
        x = np.zeros(int(0.8 * SR))
        for k in range(7):
            poner(x, cascabel(0.2, 50 + k) * 1.2, k * 0.06 + (0.02 if k % 2 else 0), 0.6)
        return x
    if tipo == "boom":                       # golpe cinematográfico grave con cola
        n = int(2.2 * SR); t = np.arange(n) / SR
        f = 32 + 70 * np.exp(-t * 9)
        sub = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 1.6)
        cola = np.convolve(np.random.default_rng(41).uniform(-1, 1, n), np.ones(220) / 220, "same") * 9 * np.exp(-t * 2.2)
        return (sub * 1.1 + cola * 0.5) * np.minimum(1, t / 0.004)
    if tipo == "riser":                      # subida de tensión (1.6 s) que termina en el tiempo indicado + 1.6
        n = int(1.6 * SR); t = np.arange(n) / SR; k = t / t[-1]
        tono = np.sin(2 * np.pi * np.cumsum(180 + 900 * k ** 2) / SR) * 0.25
        r = np.random.default_rng(43).uniform(-1, 1, n); r = r - np.convolve(r, np.ones(20) / 20, "same")
        return (tono + r * 0.5) * k ** 2.2 * 1.1
    if tipo == "impacto":                    # boom + golpe metálico para revelar algo
        x = efecto("boom")
        n = int(1.5 * SR); t = np.arange(n) / SR
        metal = sum(a * np.sin(2 * np.pi * fr * t) * np.exp(-t / d) for fr, a, d in ((220, 1, .9), (331, .6, .6), (507, .4, .4), (790, .25, .25)))
        poner(x, metal * 0.35 * np.minimum(1, t / 0.002), 0)
        return x
    if tipo == "retumbo":                    # retumbo grave continuo (2.5 s), como tierra o profundidad
        n = int(2.5 * SR); t = np.arange(n) / SR
        r = np.convolve(np.random.default_rng(47).uniform(-1, 1, n), np.ones(900) / 900, "same") * 30
        return (r + 0.5 * np.sin(2 * np.pi * 40 * t)) * np.sin(np.pi * t / t[-1]) * 0.9
    if tipo == "zas":                        # latigazo rápido de transición
        n = int(0.25 * SR); t = np.arange(n) / SR
        r = np.diff(np.random.default_rng(3).uniform(-1, 1, n), prepend=0)
        return r * np.sin(np.pi * t / t[-1]) ** 3 * 1.4
    if tipo == "estrellas":                  # pajaritos/estrellas tras el golpe
        x = np.zeros(int(1.0 * SR))
        for k, n in enumerate([96, 100, 103, 100, 96, 100]):
            poner(x, campana(nota(n), 0.3), k * 0.12, 0.25)
        return x
    sys.exit(f"Efecto desconocido: {tipo}. Usa: {', '.join(EFECTOS)}")


# ---------------------------------------------------------------- mezcla
def suavizar(x: "np.ndarray", seg: float) -> "np.ndarray":
    k = max(1, int(seg * SR))
    return np.convolve(x, np.ones(k) / k, "same")


def mezclar(guion: dict, video: Path, salida: Path) -> None:
    dur = float(guion.get("duracion") or duracion_video(video))
    n = int(dur * SR)
    voz_cfg = guion.get("voz", {})
    voz, vel = voz_cfg.get("modelo", voz_por_defecto()), float(voz_cfg.get("velocidad", 1.0))
    tono = float(voz_cfg.get("tono", 0))
    pista_voz, pista_fx = np.zeros(n), np.zeros(n)
    with tempfile.TemporaryDirectory() as d:
        tmp = Path(d)
        fin_anterior = 0.0
        for linea in guion.get("lineas", []):
            crudo = decir(linea["texto"], linea.get("voz", voz), float(linea.get("velocidad", vel)), tmp, float(linea.get("tono", tono)))
            x = pulir_documental(crudo) if voz_cfg.get("estilo") == "documental" else pulir_voz(crudo)
            t = float(linea["t"])
            if t < fin_anterior:
                print(f"AVISO: la línea en {t}s empieza antes de que termine la anterior ({fin_anterior:.2f}s)")
            if t + len(x) / SR > dur:
                print(f"AVISO: la línea en {t}s se corta al final del video")
            poner(pista_voz, x, t, float(voz_cfg.get("volumen", 1.0)))
            fin_anterior = t + len(x) / SR
        loc = guion.get("locucion")  # voz grabada por el usuario (nota de voz del celular, etc.)
        if loc:
            x = leer_audio(Path(loc["archivo"]))
            x = pulir_documental(x, limpiar=True) if loc.get("estilo") == "documental" else pulir_grabacion(x)
            x = x[int(float(loc.get("recorte", 0)) * SR):]
            if float(loc.get("t", 0)) + len(x) / SR > dur:
                print("AVISO: la locución es más larga que el video y se corta al final")
            poner(pista_voz, x, float(loc.get("t", 0)), float(loc.get("volumen", 1.0)))
        for fx in guion.get("efectos", []):
            poner(pista_fx, efecto(fx["tipo"]), float(fx["t"]), float(fx.get("volumen", 0.5)))

        m = guion.get("musica")
        pista_mus = np.zeros(n)
        if m:
            if m.get("archivo"):
                x = leer_audio(Path(m["archivo"]))[:n]
                x = x / (np.max(np.abs(x)) + 1e-9) * 0.8
                fo = int(min(2.0, dur / 4) * SR)
                if len(x) == n:
                    x[-fo:] *= np.linspace(1, 0, fo)
            else:
                x = musica(m.get("estilo", "alegre"), dur)
            ini = int(float(m.get("inicio", 0)) * SR)   # segundo en que entra la música
            x = x[: max(0, n - ini)]
            pista_mus[ini: ini + len(x)] = x * float(m.get("volumen", 0.35))
            # baja la música mientras habla la voz (ducking)
            hablando = suavizar((np.abs(pista_voz) > 0.02).astype(float), 0.25)
            hablando = np.clip(suavizar(hablando * 3, 0.3), 0, 1)
            pista_mus *= 1 - hablando * float(m.get("bajar_con_voz", 0.6))
            if m.get("solo_con_voz"):   # estilo documental: la música calla en las pausas (silencios dramáticos)
                bajo_voz = np.clip(suavizar((np.abs(pista_voz) > 0.02).astype(float), 0.12) * 4, 0, 1)
                pista_mus *= np.clip(suavizar(bajo_voz, 0.08), 0, 1)

        mezcla = pista_voz + pista_mus + pista_fx
        wav = tmp / "mezcla.wav"
        escribir_wav(wav, mezcla / max(1.0, np.max(np.abs(mezcla))))
        subprocess.run(
            ["ffmpeg", "-v", "error", "-y", "-i", str(video), "-i", str(wav),
             "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy",
             "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-ar", "48000", "-c:a", "aac", "-b:a", "192k",
             "-shortest", "-movflags", "+faststart", str(salida)], check=True)
    print("Listo:", salida)


def medir(guion: dict) -> None:
    voz_cfg = guion.get("voz", {})
    voz, vel = voz_cfg.get("modelo", voz_por_defecto()), float(voz_cfg.get("velocidad", 1.0))
    tono = float(voz_cfg.get("tono", 0))
    with tempfile.TemporaryDirectory() as d:
        fin = 0.0
        for linea in guion.get("lineas", []):
            x = decir(linea["texto"], linea.get("voz", voz), float(linea.get("velocidad", vel)), Path(d), float(linea.get("tono", tono)))
            dur = len(x) / SR
            t = float(linea.get("t", fin))
            print(f"{t:6.2f}s -> {t + dur:6.2f}s  ({dur:4.2f}s)  {linea['texto']}")
            fin = t + dur + 0.3


def muestras(carpeta: Path) -> None:
    carpeta.mkdir(parents=True, exist_ok=True)
    frase = "Hola, así suena esta voz para tus videos."
    with tempfile.TemporaryDirectory() as d:
        voces = sorted(p.name for p in (BASE / "voces").glob("*"))
        if (BASE / "kokoro" / "voices-v1.0.bin").exists():
            voces += [f"kokoro:{v}" for v in VOCES_KOKORO]
        for v in voces:
            escribir_wav(carpeta / f"voz-{v.replace(':', '-')}.wav", pulir_voz(decir(frase, v, 1.0, Path(d))))
        for v, t in (("kokoro:em_alex", -2), ("kokoro:em_alex", -3), ("kokoro:em_santa", -2)):
            if v.startswith("kokoro:") and not (BASE / "kokoro" / "voices-v1.0.bin").exists():
                continue
            escribir_wav(carpeta / f"voz-{v.replace(':', '-')}-tono{t}.wav", pulir_voz(decir(frase, v, 1.0, Path(d), t)))
    for e in ESTILOS:
        escribir_wav(carpeta / f"musica-{e}.wav", musica(e, 12) * 0.9)
    print("Muestras en", carpeta)


if __name__ == "__main__":
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    cmd = sys.argv[1]
    if cmd == "medir":
        medir(json.loads(Path(sys.argv[2]).read_text(encoding="utf-8")))
    elif cmd == "muestras":
        muestras(Path(sys.argv[2]))
    elif cmd == "mezclar" and len(sys.argv) == 5:
        mezclar(json.loads(Path(sys.argv[2]).read_text(encoding="utf-8")), Path(sys.argv[3]), Path(sys.argv[4]))
    else:
        sys.exit(__doc__)
