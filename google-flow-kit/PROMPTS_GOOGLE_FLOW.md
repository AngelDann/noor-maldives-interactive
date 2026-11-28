# Google Flow (Veo 3 / 3.1) — Guía Exacta Sin Cortes (Frames to Video)

## Por qué antes Veo hacía un "corte" (Jump Cut) y cómo lo arreglamos
En **Google Flow / Veo 3**, cuando el **Start Frame** y el **End Frame** tienen distinta hora del día (mediodía vs. atardecer) o geometría distinta (otro edificio o fondo incompatible), el modelo asume lenguaje de cine tradicional e inserta un **corte duro** o un **fundido**.

Acabamos de regenerar la cadena completa usando **edición encadenada por referencia** (cada imagen se generó mirando la anterior):
- `01_aerial_lagoon_villas.jpg` → **`02_villa_pool_deck.jpg`** *(misma villa central, mismo techo de 3 aguas, misma piscina turquesa, daybed, sombrilla, escaleras, palmeras y misma luz de tarde)*.
- `02_villa_pool_deck.jpg` → **`03_master_suite.jpg`** *(misma cama blanca con cojines azul marino, mismo cabecero con dos franjas verticales de luz ámbar y ventana al mar turquesa que ya se ven a través de la puerta abierta de `02`)*.
- `03_master_suite.jpg` → **`04_living_room.jpg`** *(misma madera de teca, mismo techo abovedado con LED ámbar y mismos pisos)*.

---

## Reglas de Oro en Google Flow (antes de gastar créditos)
1. **Prueba primero en modo Fast (`Veo 3.1 Fast`):** cuesta muchos menos créditos diarios y te permite confirmar en segundos que no hay cortes ni deformaciones. Cuando el movimiento salga perfecto, lo tiras en Quality si lo deseas.
2. **Modo exacto:** `Frames to Video` → sube **Start Frame** (izquierda) y **End Frame** (derecha) → formato **16:9 Landscape**.
3. **Estructura del prompt en Veo:** Veo prioriza las **primeras palabras**. Por eso TODOS los prompts empiezan por `[Movimiento único de cámara + Continuidad]` y describen el **recorrido físico**, no una descripción estática de la foto.
4. **Encadenado perfecto (Scenebuilder):** Si al generar el Clip 1A ves que el último frame varió 1 milímetro respecto a `02_villa_pool_deck.jpg`, usa el **último frame extraído del Clip 1A** (o **Add to Scene / Extend** en Flow) como Start Frame del Clip 1B.

---

## Clip 1A · Dron Aéreo → Frente a la Piscina de la Villa
- **Start Frame:** `01_aerial_lagoon_villas.jpg`
- **End Frame:** `02_villa_pool_deck.jpg`
- **Guardar descarga como:** `google-flow-kit/raw-videos/clip1a_aerial_to_deck.mp4`
- **Posición y recorrido exacto:** La cámara parte alta sobre la laguna mirando las 3 villas y hace **un único movimiento continuo hacia adelante y ligeramente hacia abajo** (dolly-in recto de dron) acercándose a la villa central hasta detenerse flotando a 2 metros sobre el agua, justo frente a la piscina turquesa rectangular.
- **Prompt exacto (copiar y pegar):**
```text
Unbroken single-take continuous slow drone push-in forward, steady smooth descent, zero jump cuts, zero cross-fades, stable perspective. Starting high over the turquoise Maldives lagoon facing the three thatched overwater villas, the camera flies smoothly straight forward and gently descends toward the central villa, keeping the symmetrical three-gable thatched roof, pale stone infinity plunge pool, left rattan daybed, right beige umbrella, and wooden lagoon stairs locked in consistent geometry as the camera settles hovering just in front of the turquoise pool looking straight at the open center sliding glass doors. Consistent bright afternoon tropical sunlight, gentle lagoon water ripples, crisp architectural lines, photorealistic, subtle ocean breeze ambience, no music, no text.
```

---

## Clip 1B · Piscina → Interior de la Master Suite
- **Start Frame:** `02_villa_pool_deck.jpg` *(o el último frame real del Clip 1A)*
- **End Frame:** `03_master_suite.jpg`
- **Guardar descarga como:** `google-flow-kit/raw-videos/clip1b_deck_to_suite.mp4`
- **Posición y recorrido exacto:** Desde el borde de la piscina turquesa, la cámara hace **un único movimiento continuo hacia adelante** cruzando por encima del agua y atravesando las puertas corredizas de vidrio abiertas en el centro, y al entrar gira suavemente ~20° a la derecha para encuadrar la cama blanca con cojines azul marino a la izquierda y la puerta cerrada de madera oscura a la derecha.
- **Prompt exacto (copiar y pegar):**
```text
Unbroken single-take continuous forward Steadicam dolly-in, zero jump cuts, zero cross-fades, smooth temporal interpolation. Starting hovering directly in front of the turquoise infinity plunge pool, the camera glides smoothly forward across the calm pool and wooden deck, passing straight through the wide-open central dark-teak sliding glass doors into the bedroom interior, then gently angling slightly right to frame the white king bed with dark navy pillows and warm amber-backlit headboard on the left, the bright turquoise ocean window on the far left, and the closed dark-teak wooden door with brushed brass handle on the right. Locked dark-teak wood textures, seamless transition from bright afternoon exterior daylight into warm interior lighting, perfectly straight vertical lines, photorealistic, soft interior ambience, no music, no text.
```

---

## Clip 2 · Puerta de Madera Abriéndose → Living Room
- **Start Frame:** `03_master_suite.jpg` *(Tip: si Veo intenta cortar porque la puerta está en el tercio derecho, usa `03b_master_suite_door.jpg` donde la puerta está más centrada)*
- **End Frame:** `04_living_room.jpg`
- **Guardar descarga como:** `google-flow-kit/raw-videos/clip2_suite_to_living.mp4`
- **Posición y recorrido exacto:** La cámara avanza suavemente en línea recta hacia la puerta cerrada de teca oscura a la derecha; la puerta se abre hacia adentro con suavidad revelando el salón luminoso, y la cámara cruza el umbral hasta detenerse en el plano simétrico central del Living Room mirando el muelle turquesa.
- **Prompt exacto (copiar y pegar):**
```text
Unbroken single-take continuous forward tracking shot, zero jump cuts, zero cross-fades, smooth physical door opening. The camera glides steadily forward toward the closed dark-teak wooden door with brushed brass lever handle on the right; the brass handle turns and the solid teak door swings smoothly open inward away from the camera, revealing a bright sunlit overwater Living Room directly beyond. The camera glides seamlessly through the open doorway, continuing forward until settling symmetrically inside the vaulted warm teak-ceiling Living Room with cream linen sofa on the left, wooden dining table on the right, and wide-open sliding glass doors framing the turquoise Maldives lagoon and wooden pier straight ahead. Consistent warm teak wood floors and amber cove ceiling lighting, realistic physics, no morphing walls, photorealistic, subtle footsteps and gentle sea breeze, no music, no text.
```

---

## Si un clip sigue haciendo un pequeño corte en Flow (Plan B inmediato)
Si en alguno de los 3 clips Veo sigue intentando cortar por la distancia física:
1. **Genera solo con Start Frame (Image-to-Video SIN End Frame)** en el primer intento usando el mismo prompt de cámara para ver hasta dónde llega naturalmente, **O**
2. **Dime exactamente en qué clip pasó** y te genero en 10 segundos un **frame intermedio** (a mitad de camino) a partir de las mismas referencias para acortar la distancia física entre Start y End.

---

## Al terminar tus descargas
Guarda los MP4 en `google-flow-kit/raw-videos/` y avísame (o corre `npm run build-flow-videos`): FFmpeg cose `clip1a + clip1b`, crea todas las versiones en reversa exacta cuadro por cuadro y los activa directo en `http://127.0.0.1:5173/`.
