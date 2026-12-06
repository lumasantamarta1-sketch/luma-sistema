"""Ejemplo de la skill moviepy: texto exacto sobre un clip generado, en un solo build.py.

Toma el video de arte generativo (02) y le pone los mensajes de Lumi con PIL
(no TextClip, que recorta tildes y colas de letras), más la música de fondo.
Uso (desde herramientas/video-toolkit):
  uv run python ../../videos-lumi/ejemplos-skills/moviepy/build.py
"""
from pathlib import Path

import numpy as np
from moviepy import AudioFileClip, CompositeVideoClip, ImageClip, VideoFileClip, afx, vfx
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "out/ejemplos/02-algorithmic-art-corrientes.mp4"
MUSIC = ROOT / "public/audio/musica.wav"
OUT = ROOT / "out/ejemplos/03-moviepy-textos-lumi.mp4"
BOLD = "/usr/share/fonts/opentype/inter/InterDisplay-Bold.otf"
SEMI = "/usr/share/fonts/opentype/inter/Inter-SemiBold.otf"
W, H = 1080, 1920
CY = (91, 227, 255)
AMBER = (255, 190, 90)


def texto(lineas, tam, color, fuente=BOLD, espaciado=1.15, sombra=True):
    """Renderiza líneas centradas con PIL y devuelve un ImageClip con alfa."""
    font = ImageFont.truetype(fuente, tam)
    medir = ImageDraw.Draw(Image.new("RGBA", (1, 1)))
    cajas = [medir.textbbox((0, 0), l, font=font) for l in lineas]
    ancho = max(b[2] - b[0] for b in cajas) + 80
    alto_linea = int(tam * espaciado)
    alto = alto_linea * len(lineas) + 80
    img = Image.new("RGBA", (ancho, alto), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    for i, (l, b) in enumerate(zip(lineas, cajas)):
        x = (ancho - (b[2] - b[0])) // 2 - b[0]
        y = 40 + i * alto_linea - b[1]
        if sombra:
            for dx, dy in [(0, 4), (0, 6)]:
                d.text((x + dx, y + dy), l, font=font, fill=(0, 0, 0, 140))
        d.text((x, y), l, font=font, fill=(*color, 255))
    return ImageClip(np.array(img))


def entra(clip, inicio, fin, y):
    """Aparece subiendo 30 px con fundido y se va con fundido."""
    dur = fin - inicio
    c = clip.with_start(inicio).with_duration(dur)
    c = c.with_position(lambda t: ("center", y + 30 * max(0, 1 - t / 0.4)))
    return c.with_effects([vfx.CrossFadeIn(0.4), vfx.CrossFadeOut(0.4)])


fondo = VideoFileClip(str(SRC)).subclipped(0, 10)
capas = [
    fondo,
    entra(texto(["Cada noche llegan", "mensajes."], 96, (255, 255, 255)), 0.3, 3.3, 1380),
    entra(texto(["Preguntas, citas, precios…"], 48, AMBER, SEMI), 1.0, 3.3, 1640),
    entra(texto(["Ninguno se queda", "sin respuesta."], 96, CY), 3.6, 6.6, 1380),
    entra(texto(["LUMI"], 190, (255, 255, 255)), 6.9, 10.0, 1330),
    entra(texto(["Tu asistente de WhatsApp · by advance"], 44, CY, SEMI), 7.2, 10.0, 1560),
    entra(texto(["Pruébala gratis · link en la bio"], 42, (220, 230, 255), SEMI), 7.6, 10.0, 1640),
]
video = CompositeVideoClip(capas, size=(W, H)).with_duration(10)
musica = AudioFileClip(str(MUSIC)).subclipped(0, 10).with_effects([afx.AudioFadeOut(1.0), afx.MultiplyVolume(0.9)])
video = video.with_audio(musica)
video.write_videofile(str(OUT), fps=30, codec="libx264", audio_codec="aac", preset="medium", ffmpeg_params=["-crf", "18", "-pix_fmt", "yuv420p"], logger=None)
print("ok", OUT)
