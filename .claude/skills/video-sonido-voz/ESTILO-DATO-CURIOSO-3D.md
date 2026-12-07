# Estilo «dato curioso 3D» (referencia que le gusta a LUMA)

Aprendido de dos reels de referencia que mandó el usuario (diciembre 2026). Usar esta receta
cuando pidan «este tipo de videos», «dato curioso en 3D» o «con ese sonido / esa voz».

## Lo que se midió en las referencias

| Rasgo | Referencia | Cómo replicarlo |
|---|---|---|
| Voz | Hombre, tono medio-grave (F0 ≈ 126–137 Hz), seca (sin eco), muy al frente | `pulir_documental` (`"estilo": "documental"` en `voz` o `locucion`) |
| Volumen | Muy alto y parejo: RMS ≈ −15 dB, pico 0 dB (comprimida y limitada) | compresor 5:1 + limitador dentro de `pulir_documental` |
| Timbre | Cálida y algo oscura: cuerpo en 150 Hz–1 kHz, poco brillo arriba de 6 kHz | EQ de `pulir_documental` |
| Ritmo | Frases muy cortas con **silencios dramáticos** casi totales (−45 a −80 dB) entre ellas | `"musica": {"solo_con_voz": true}`: la música calla en las pausas |
| Sonido | Graves profundos tipo «boom» que acompañan las frases, sin melodía alegre | estilo de música `documental` + efectos `boom`, `impacto`, `riser`, `retumbo` |
| Guion | Primera frase con un **número sorprendente** («200 metros», «10 obras», «5.600») | gancho con cifra en los primeros 2 s |
| Imagen | Animación 3D con cámara en movimiento continuo; casi sin cortes | Three.js servido por http local (`grabar_html.js` acepta URLs y espera `window.READY`) |
| Duración | 6–9 s por idea; el reel completo 15–25 s | 4–6 frases |

## Receta de guion

1. **Gancho con cifra** (≤ 2 s): «¿Sabías que…» + número grande en pantalla.
2. **Dato 1 / dato 2** en frases de 3–7 palabras, con pausa de 0,4–0,6 s entre frases.
3. **Giro**: «Pero…», «Y lo más curioso…» (con `riser` 1,6 s antes y `impacto` justo en la palabra).
4. **Puente a LUMA**: relacionar el dato con una camiseta real (foto del cliente).
5. **Cierre**: logo + WhatsApp + «LUMA, ideas que cobran vida».

## Mezcla de sonido (guion JSON)

```json
{
  "voz": {"modelo": "kokoro:em_alex", "velocidad": 0.9, "tono": -2.5, "estilo": "documental"},
  "musica": {"estilo": "documental", "volumen": 0.3, "solo_con_voz": true},
  "efectos": [{"t": 0.0, "tipo": "retumbo", "volumen": 0.4}, {"t": 0.45, "tipo": "boom", "volumen": 0.35}]
}
```

Con voz grabada por el usuario: `"locucion": {"archivo": "...", "estilo": "documental"}`.

- `boom` al inicio de las frases importantes; `impacto` en la revelación; `riser` 1,6 s antes del giro.
- Nada de efectos alegres (pop, tada) salvo en el cierre de venta.

## Límites

- **No clonar la voz del narrador de la referencia** (es la voz de otra persona). Replicar el *estilo*:
  voz sintética gratuita procesada, o una persona de LUMA grabando con `pulir_documental`.
- Al usuario no le gustaron antes las voces sintéticas: ofrecer siempre la opción de grabar.
