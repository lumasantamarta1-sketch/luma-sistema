---
name: video-sonido-voz
description: Agrega voz en off en español, música de fondo y efectos de sonido a videos (MP4), gratis y sin servicios en la nube, con voces Piper y música sintetizada libre de derechos. También convierte animaciones HTML en MP4 sin licencias pagas (alternativa gratuita a Remotion). Úsala cuando pidan sonido, voz, locución, narración, música o efectos para un video, o un video promocional para LUMA.
---

# Sonido y voz para videos

Todo es gratuito y funciona sin internet una vez instalado: voz con **Piper TTS**
(voces en español), música y efectos **sintetizados por código** (sin derechos de
autor) y mezcla con **ffmpeg**. Los scripts están en `scripts/` junto a este archivo.

## 1. Instalar (una vez por máquina o sesión)

```bash
python3 scripts/instalar.py        # Windows: py scripts\instalar.py
```

Crea `~/.cache/video-sonido-voz/` con un entorno de Python (piper-tts, numpy) y
descarga tres voces desde las releases de GitHub de rhasspy/piper, comprobando su
hash. Necesita `ffmpeg` en el PATH (en Windows: `winget install Gyan.FFmpeg`).

Voces:

| voz | notas |
|---|---|
| `es-carlfm-x-low` (por defecto) | ritmo más natural; dominio público, uso comercial libre |
| `es-mls_10246-low`, `es-mls_9972-low` | hacen pausas largas; licencia CC BY 4.0 (hay que dar crédito) |

Son voces sintéticas de calidad básica (16 kHz). Si el usuario quiere una voz más
natural, la mejor opción gratuita es que grabe su propia voz: ver «Audio propio» abajo.

## 2. Escribir el guion (`guion.json`)

```json
{
  "voz": {"modelo": "es-carlfm-x-low", "velocidad": 0.92, "volumen": 1.0},
  "lineas": [
    {"t": 0.6, "texto": "¡Ven a la feria de Manzanares!"},
    {"t": 3.8, "texto": "Este cinco y seis de diciembre, LUMA te espera."}
  ],
  "musica": {"estilo": "feria", "volumen": 0.4, "bajar_con_voz": 0.6},
  "efectos": [{"t": 0.35, "tipo": "tada", "volumen": 0.5}]
}
```

- `t` = segundo en que empieza cada línea o efecto.
- Escribe los números y fechas **en letras** («cinco y seis de diciembre»); Piper
  lee mejor así.
- `musica.estilo`: `alegre` (112 bpm), `feria` (124 bpm, festivo), `navidad`
  (campanas y cascabeles), `emotivo` (lento, piano y colchón, sin batería).
  O `{"archivo": "cancion.mp3", "volumen": 0.4}` para usar un audio que suba el usuario.
  La música baja sola mientras habla la voz (`bajar_con_voz`, 0–1).
- `efectos.tipo`: `pop`, `whoosh` (transiciones), `campana`, `ding`, `tada`
  (aparición del título o cierre), `brillo`.
- Una línea puede llevar su propia `"voz"` o `"velocidad"`.

## 3. Cuadrar tiempos y mezclar

```bash
python3 scripts/sonorizar.py medir guion.json                       # duración de cada línea
python3 scripts/sonorizar.py mezclar guion.json video.mp4 final.mp4  # video con sonido
python3 scripts/sonorizar.py muestras carpeta/                      # muestras de voces y músicas
```

Flujo recomendado: escribe el guion → `medir` → ajusta las escenas del video a esos
tiempos (cada escena debe durar lo que su frase + ~1 s) → genera el video → `mezclar`.
El resultado sale normalizado a −14 LUFS (volumen estándar de redes sociales), AAC
192 kbps, y el video se copia sin recomprimir. Avisa si una línea se monta sobre
otra o se corta al final.

## 4. Video gratis desde HTML (sin Remotion)

Para empresas de más de 3 personas, Remotion exige licencia paga. Alternativa:
una página HTML de 1080×1920 que define `window.render(t)` (dibuja el cuadro del
segundo `t` de forma determinista, sin animaciones CSS ni `setTimeout`), y:

```bash
node scripts/grabar_html.js pagina.html video-mudo.mp4 <segundos> 30
```

Usa Playwright + ffmpeg (`require('playwright')` debe estar disponible). Reglas:
- Fuentes locales con `@font-face` (no Google Fonts) y logo/imágenes en la misma carpeta.
- No repitas `id` entre elementos HTML y `clipPath`/`gradient` del SVG generado
  (un `id` repetido hace que `getElementById` toque el elemento equivocado).
- Antes de grabar, revisa con Playwright que cada texto quede entre x 80–1000 y que
  no haya errores de consola en los segundos clave.

## Marca LUMA

Colores: morado `#2d0a72`, morado claro `#3d1590`, amarillo `#febd5b`, turquesa
`#11cfdb`, rosa `#ff4d81`, naranja `#fe701e`, fondo `#fbf8ff`. Fuentes: Fredoka
(títulos) y Nunito (texto). Logo: `public/marca/logo-luma.png` (morado sobre
blanco; ponlo en una tarjeta blanca sobre fondos oscuros). Lema: «Ideas que
cobran vida». No inventes precios, direcciones, teléfonos ni promociones: pídelos.

## Audio propio

Para usar una locución grabada por el usuario en lugar de Piper, pásala como música
con `"bajar_con_voz": 0` y volumen 1, o mézclala con ffmpeg directamente.

## Ejemplo completo

`ejemplos/feria/` tiene el video de invitación a la feria de Manzanares: `feria.html`
(animación, espera `fonts/*.woff2` de @fontsource Fredoka y Nunito y `logo-luma.png`
en la misma carpeta) y `guion.json` (voz, música `feria` y efectos sincronizados).
