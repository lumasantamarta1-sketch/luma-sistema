---
name: video-sonido-voz
description: Agrega voz en off en español, música de fondo y efectos de sonido a videos (MP4), gratis y sin servicios en la nube, con voces Kokoro y Piper y música sintetizada libre de derechos. También convierte animaciones HTML en MP4 sin licencias pagas (alternativa gratuita a Remotion). Úsala cuando pidan sonido, voz, locución, narración, música o efectos para un video, o un video promocional para LUMA.
---

# Sonido y voz para videos

Todo es gratuito y funciona sin internet una vez instalado: voz con **Kokoro** y
**Piper TTS** (voces en español), música y efectos **sintetizados por código** (sin
derechos de autor) y mezcla con **ffmpeg**. Los scripts están en `scripts/` junto a
este archivo.

## 1. Instalar (una vez por máquina o sesión)

```bash
python3 scripts/instalar.py        # Windows: py scripts\instalar.py
```

Crea `~/.cache/video-sonido-voz/` con un entorno de Python (piper-tts, kokoro-onnx,
numpy) y descarga las voces desde releases de GitHub, comprobando su hash (Kokoro
pesa ~120 MB). Necesita `ffmpeg` en el PATH, compilado con `rubberband` para
cambiar el tono (en Windows: `winget install Gyan.FFmpeg`).

Voces (`"modelo"` en el guion):

| voz | notas |
|---|---|
| `kokoro:em_alex` (por defecto) | hombre, la más natural. Con `"tono": -3` queda **gruesa y cálida** (la elegida para los videos de LUMA) |
| `kokoro:em_santa` | hombre, estilo Papá Noel |
| `kokoro:ef_dora` | mujer |
| `es-carlfm-x-low` | Piper, robótica; solo si Kokoro no está instalado |
| `es-mls_10246-low`, `es-mls_9972-low` | Piper, pausas largas; CC BY 4.0 |

Kokoro es Apache 2.0 y `es-carlfm` dominio público: sirven para uso comercial.
`"tono"` va en semitonos (negativo = más grave; de −2 a −4 suena natural porque
conserva los formantes). Si el usuario quiere una voz humana de verdad, la mejor
opción gratuita es que grabe su propia voz: ver «Audio propio» abajo.

## 2. Escribir el guion (`guion.json`)

```json
{
  "voz": {"modelo": "kokoro:em_alex", "tono": -3, "velocidad": 0.9, "volumen": 1.0},
  "lineas": [
    {"t": 0.6, "texto": "¡Ven a la feria de Manzanares!"},
    {"t": 3.8, "texto": "Este cinco y seis de diciembre, LUMA te espera."}
  ],
  "musica": {"estilo": "feria", "volumen": 0.4, "bajar_con_voz": 0.6},
  "efectos": [{"t": 0.35, "tipo": "tada", "volumen": 0.5}]
}
```

- `t` = segundo en que empieza cada línea o efecto.
- Escribe los números y fechas **en letras** («cinco y seis de diciembre»); las
  voces leen mejor así.
- `musica.estilo`: `alegre` (112 bpm), `feria` (124 bpm, festivo), `navidad`
  (campanas y cascabeles, tranquila), `nochebuena` (fiesta decembrina de 132 bpm:
  marimba, bajo de cumbia, guacharaca, cascabeles y palmas; la familia celebrando),
  `emotivo` (lento, piano y colchón, sin batería).
  `caribe` (142 bpm: marimba, bajo de cumbia, tambora, maracas y metales; para ferias y humor costeño).
  `documental` (ver receta completa en `ESTILO-DATO-CURIOSO-3D.md`; dron grave oscuro con pulso tipo latido y brillos lejanos; para datos curiosos estilo 3D/documental). Efectos que lo acompañan: `boom` (golpe grave con cola), `riser` (subida de tensión de 1,6 s: ponlo 1,6 s antes del momento clave), `impacto` (boom + golpe metálico para revelar) y `retumbo` (grave continuo de 2,5 s).
  `"inicio"` retrasa la entrada de la música (p. ej. después de un despertador).
  O `{"archivo": "cancion.mp3", "volumen": 0.4}` para usar un audio que suba el usuario.
  La música baja sola mientras habla la voz (`bajar_con_voz`, 0–1).
- `efectos.tipo`: `pop`, `whoosh` (transiciones), `campana`, `ding`, `tada`
  (aparición del título o cierre), `brillo`, `brindis` (copas), `aplausos`,
  `fuegos` (pólvora), `cascabeles`.
  Comedia: `alarma` (despertador), `vibrar` (celular), `golpe` (caída), `boing`, `silbato`
  (momento torpe), `puerta` (portazo), `llaves`, `zas` (corte rápido), `estrellas` (mareo).
- Si el usuario no quiere voz, deja `"lineas": []`, sube la música (0.75) y usa
  `"bajar_con_voz": 0`. A LUMA no le gustaron las voces sintéticas para Navidad:
  pregunta antes de ponerle voz a un video.
- Una línea puede llevar su propia `"voz"`, `"velocidad"` o `"tono"`.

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

Para usar una locución grabada por el usuario (nota de voz del celular, .m4a/.mp3/.wav) en
lugar de la voz sintética, ponla en `"locucion"`; se limpia el ruido de fondo y la música baja
sola mientras habla:

```json
{"locucion": {"archivo": "voz.m4a", "recorte": 3.0, "t": 0, "volumen": 1.0},
 "musica": {"estilo": "nochebuena", "volumen": 0.45, "bajar_con_voz": 0.85}, "efectos": []}
```

`recorte` quita los primeros segundos de la grabación (el silencio antes de hablar). Ajusta el
video a los tiempos de la grabación, no al revés: detecta las pausas con
`ffmpeg -i voz.m4a -af silencedetect=noise=-25dB:d=0.3 -f null -` y cuadra cada frase con ellas.
No pongas efectos fuertes (`tada`, `ding`) encima de las palabras: tapan la voz.

## Ejemplo completo

`ejemplos/feria/` tiene el video de invitación a la feria de Manzanares: `feria.html`
(animación, espera `fonts/*.woff2` de @fontsource Fredoka y Nunito y `logo-luma.png`
en la misma carpeta) y `guion.json` (voz, música `feria` y efectos sincronizados).
