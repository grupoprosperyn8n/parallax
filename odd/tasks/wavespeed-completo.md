# Parallax · WaveSpeed completo y claves propias (continuación de e39623f)

**Estado:** publicado por push a `main` el 20/12 a las 18:54 (commit `9448188`), desplegado en Coolify y verificado en vivo. Después: corrección de precio de gemelo (abajo), sin publicar.
**Ramo:** `feat/wavespeed-completo` en `/home/diegol/parallax-worktrees/sin-creditos`
**Base en vivo:** `9448188` — no publicar la corrección sin el OK de Diego

## Objetivo

Dejar verificado y corregido el commit `e39623f` (15 modelos WaveSpeed nuevos, precios, 4K, «Mejorar a 4K»,
claves propias en Cine/Anuncios/Apps, botón X del visor), junto con `c2f071f` (límite único de 16 trabajos)
y `b6e2391` (precio en dólares; su tope diario de US$ 3 se quitó después), sin gastar créditos reales ni publicar.

## Hecho / pendiente

- [x] Revisado el relevo y el estado de la rama.
- [x] `npm run build` OK, `npm run typecheck` OK, `npm run lint` sin errores (28 avisos ya existentes).
- [x] `npm run check:registry`: 58 modelos, 13.731 combinaciones, todas con precio exacto.
- [x] `tests/wavespeed_key.py`: 144/144. Cubre los 15 modelos nuevos, 4K, precios en dólares,
      claves propias en Apps y Anuncios (gemelos), tope diario, reinicio en medio de un trabajo,
      errores y que la clave no se filtre. El cuelgue de la corrida anterior era un `threading.Lock`
      no reentrante usado por `api_calls` dentro de otro `with lock`; se cambió a `threading.RLock`.
- [x] Cola restaurada en `tests/ads.py` y `tests/cinema.py` (el trabajo 17 espera su turno).
- [x] Suites completas corridas y comparadas contra `3e41f6e`.
- [x] Pantallas revisadas a 320, 390 y 1440 px en modo mock, con capturas.
- [x] Precios y endpoints de los 15 modelos nuevos contrastados contra wavespeed.ai (20/12/2026).
- [x] No se generó nada real ni se publicó nada.
- [x] Publicado: push a `main` el 20/12 a las 18:54 (`9448188`), desplegado en Coolify y verificado en vivo.
- [x] Precio del gemelo en Anuncios y Apps corregido (ver «Corregido después de publicar»). Sin publicar: espera el OK de Diego.

## Evidencia (20/12/2026)

### Pruebas (un puerto por prueba)

| Prueba | Resultado | Comparación con `3e41f6e` |
| --- | --- | --- |
| `tests/wavespeed_key.py` | 144/144 | Nuevo; antes quedó 43/43 sin terminar. |
| `tests/google_key.py` | 104/104 | Antes 101/104 (el campo `usd` salía en la tarjeta de Google); e39623f lo corrigió. |
| `tests/no_credits.py` | 7/7 | Antes fallaba el escaneo de textos; corregido. |
| `tests/no_credits_server.py` | 34/34 | OK. |
| `tests/account.py` | 52/52 | Igual. |
| `tests/developer.py` | 94/94 | Igual. |
| `tests/library.py` | 96/96 | Igual. |
| `tests/core_e2e.py` | 46/46 | Igual. |
| `tests/private_site.py` | 29/29 | OK. |
| `tests/ads.py` | 71/72 | Misma falla base: «campaign: spokesperson needs a presenter» (el test busca la palabra en inglés y el mensaje está en español). Cola restaurada: 16 avisos llenan el límite, el 17 espera y todos terminan. |
| `tests/cinema.py` | 95/96 | Misma falla base: «export: csv shot list». Cola restaurada: 10 trabajos ocupan 10 cupos, el lote arranca con `waiting: 1` y `submitted: 6` y nunca supera 16 activos. |
| `tests/apps.py` | 60/62 | Mismas 2 fallas base: «filter: search» y «run: missing photo is 400» (texto en español). |
| `tests/core_recovery.py` | 9/10 | Falla por texto en inglés esperado por el test vs. «Esta generación se interrumpió…» ya presente en `3e41f6e`. |
| `tests/super.py` | 105/106 | Falla porque el test espera `["Yes","No"]` y el servidor ya devuelve `["Sí","No"]` en `3e41f6e`. |
| `tests/super_hermes.py` | 69/70 | Falla porque el test espera «The member answered» y el servidor ya dice «El miembro respondió» en `3e41f6e`. |
| `tests/notify.py` | 84/86 | Falla porque el test espera «text to image» y el servidor ya devuelve «texto a imagen» en `3e41f6e`. |

- `tests/ui/*.mjs`: los recorridos de navegador existentes quedaron en inglés (anteriores a la traducción
  `627634a`) y fallan también en la base; no se tomaron como regresión. En su lugar se corrió un recorrido
  contra la app real en modo mock usando `tests/ui/browser.mjs` (script temporal fuera del repo) en
  320×800, 390×844 y 1440×900, con registro del navegador limpio y sin scroll horizontal.

### Pantallas (320 / 390 / 1440)

- Configuración › Claves de IA: se guarda una clave WaveSpeed de prueba desde el formulario; la tarjeta
  muestra el texto nuevo («hasta 4K») y queda «Conectada · termina en abcd».
- `/image`: arranca en `Nano Banana Pro · WaveSpeed`, muestra «Gasto estimado en tu WaveSpeed» y genera una
  imagen mock.
- Visor: exactamente una X visible; en 320 y 390 queda sobre la imagen, en 1440 en la cabecera del panel
  lateral; nunca sobre el texto de la indicación.
- «Mejorar a 4K»: abre el diálogo, muestra las herramientas (Mejorar imagen / Quitar fondo), el valor
  «Gasto estimado en tu WaveSpeed: US$ 0,010», encola el trabajo y `wavespeed-image-upscaler` termina con un
  archivo nuevo. Cerrar con Escape y con la X deja el visor limpio.
- `/video`: arranca en `LTX 2.5 · WaveSpeed`.
- Capturas: `ui-shots/upscale-ui-320/`, `ui-shots/upscale-ui-390/`, `ui-shots/upscale-ui-1440/` (ignoradas
  por git). Revisadas a ojo: el diálogo y la X entran completos en pantalla en los tres anchos.

### Precios y endpoints contra wavespeed.ai (20/12/2026)

- Todas las tablas de `src/registry/wavespeed-prices.ts` coinciden con las páginas públicas y su
  `/llms.txt`: Gemini Omni Flash `0,023 / 0,07 / 0,105 / 0,21` por segundo; Kling 4.0 SDR
  `0,1413 / 0,2115 / 0,4941`; Seedance 2.6 `0,342 / 0,855 / 1,368`; Vidu Q4
  `0,045 / 0,08 / 0,08 / 0,16 / 0,32`; LTX 2.5 `0,10 / 0,14 / 0,21 / 0,33`; InfiniteTalk `0,03 / 0,06`
  por segundo de audio (mínimo 3 s, máximo 600 s); Video Upscaler `0,005 / 0,005 / 0,01 / 0,02` y Pro
  `0,02 / 0,04 / 0,06 / 0,08` por segundo de entrada; Image Upscaler `0,01` e Image Background Remover
  `0,004` por imagen; Nano Banana Pro `0,126 / 0,126 / 0,216`; GPT Image 2 por calidad y resolución con
  `+0,0114` por foto extra en edición; FLUX 3 Klein texto `0,01 / 0,02 / 0,04` y edición
  `0,016 / 0,021 / 0,026` (1K) etc.; MiniMax Speech 2.6 `0,06` por 1.000 caracteres; MiniMax Music 2.5
  `0,15` por tema. Seedream 5.5, MiniMax H3 y Wan 3.0 también coinciden, incluido el recargo de edición
  de Seedream (`+0,0076` por foto).
- Las rutas `/api/v3/...` y los campos/opciones de los 15 modelos nuevos coinciden con el esquema de
  WaveSpeed (p. ej. `last_image`, `generate_audio`, `target_resolution`, `language_boost`, `lyrics` y las
  opciones de voz de Speech).
- Los valores por defecto propios de Parallax que difieren del proveedor (Gemini Omni 5 s en vez de 8,
  upscalers en 4K en vez de 1080p, emoción neutra en vez de happy) se envían explícitamente en el cuerpo y
  están cubiertos por las pruebas de estimación.

### Corregido después de publicar: precio del gemelo en Anuncios y Apps

- Causa: `submit` (Anuncios) y `runApp` (Apps) corrían el gemelo WaveSpeed, pero `plan`/`quoteCampaign`,
  el costo guardado de cada aviso (`ad_items.cost`), `priceForm` y el precio típico del catálogo cotizaban
  el modelo de gateway (hero-shot 1.400; restyle 2.100) y no mostraban el estimado en US$.
- Arreglo: una sola función, `ownKeyRun` (`src/registry/own-key.ts`, sobre `ownKeyTwin`/`twinValues`), que
  usan la cotización, el costo guardado y el envío. La cotización de la campaña y `POST /api/apps/:id/price`
  agregan `estimatedUsd` (sólo con clave propia; `null` si se desconoce); el catálogo de formatos muestra el
  precio del gemelo para quien tiene la clave. Sin tabla de precios paralela.
- Pendiente menor: la lista de apps (`price` por defecto, con caché) sigue mostrando el precio del modelo de
  créditos hasta que el formulario pide `/price`.
- Evidencia: prueba escrita primero (4 verificaciones nuevas en `tests/wavespeed_key.py`, 144/148 antes del
  arreglo); después `wavespeed_key` 148/148, `google_key` 104/104, `ads` 71/72 y `apps` 60/62 (sólo las
  fallas previas), build, typecheck, lint (0 errores) y `check:registry` OK. Mock, sin gastar nada real.

### Detectado, fuera de este pase

- `tests/ui/*.mjs` desactualizados respecto de la traducción al español.

### Se quitó el tope diario en dólares (20/12/2026)

- Diego nunca pidió un tope en dólares con la clave propia de WaveSpeed; lo había sumado `b6e2391`. Se quitó sólo
  eso: el campo «Dólares por día», el límite guardado (`usd`), el rechazo 429 `daily_limit` por dólares en
  `jobs.ts` y su texto. El PATCH de límites ignora un `usd` suelto.
- Se mantiene: el precio en dólares antes de generar, `ownKeyUsage` (ahora «Gastado hoy (estimado, últimas 24 h)»
  sólo como información), el rechazo por precio desconocido (`price_unknown`) y los límites diarios por cantidad
  (30 imágenes, 6 videos), que Diego todavía no decidió. La columna `daily_usd` queda sin uso en la base.
- Prueba: en `tests/wavespeed_key.py` el bloque «cap» pasó a «no dollar cap»: seis videos de US$ 0,50 pasan, el
  séptimo se rechaza por cantidad (no por dólares) y una generación que lleva el día a más de US$ 3 se acepta.

### Voz, labios y sonido de ElevenLabs y Sync sobre clave propia de WaveSpeed (20/12/2026)

Ruta: un solo escritor, delegado (más de 2 archivos no triviales). TDD: sin modo fijado; pruebas del archivo existente.

- [x] TTS: `wavespeed-elevenlabs-v3-timing` («ElevenLabs v3 · voz con tiempos (WaveSpeed)», guion hasta 5.000
      con `[pause]`/`[short pause]`/`[long pause]`), `wavespeed-elevenlabs-v4` y `wavespeed-elevenlabs-v4-turbo`
      (hasta 10.000, similitud 0-1). Voz: menú con Alicia, Aria, Callum, Charlotte, Adam, Bella, más un campo
      «ID de voz de ElevenLabs» que, si se completa, manda en `voice_id`. Estabilidad 0-1 (0,5).
- [x] Labios: `wavespeed-sync-react-1` (video + audio, emoción, `lips|face|head`), `wavespeed-sync-lipsync-3`,
      `wavespeed-sync-lipsync-3-avatar` (retrato + audio), `wavespeed-kling-lipsync` (video + audio).
- [x] Sonido: `wavespeed-elevenlabs-music` (5-300 s, instrumental) y `wavespeed-elevenlabs-sound-effects-v3`
      (0,5-30 s, loop, fidelidad al texto) para el golpe de impacto.
- [x] Precios (tablas de cada `/llms.txt`, 20/12/2026, mismo mecanismo `wavespeedPrices`): v3 US$ 0,20, v4 0,08 y
      turbo 0,04 por 1.000 caracteres; react-1 0,167/s de audio (tope 15 s); lipsync-3 0,135/s (tope 600 s) y
      avatar 0,135/s (tope 300 s); Kling 0,03/s (3 s mínimo); música 0,10/s; efectos 0,002/s redondeado hacia
      arriba. Los de labios cobran por el AUDIO: `own-price.ts` ahora mira primero las ranuras de audio.
- [x] Tiempos: `wavespeedPoll` aparta de los archivos lo que WaveSpeed manda aparte (campos `*timestamp*`/`*timing*`/
      `*alignment*` de `data`, salidas en objeto o texto JSON, archivo `.json`), el worker lo guarda en `jobs.meta`
      (`timestamps` tal cual, `words` = palabra, inicio, fin en segundos si trae alineación de caracteres de
      ElevenLabs) y la API pública lo devuelve como `timings` en la generación (y en el webhook).
- Sin confirmar offline: el nombre y la forma exacta del campo de tiempos (la página de WaveSpeed dice que hay
  marcas por carácter pero no describe el campo). Se tomó la forma de ElevenLabs y se guarda lo recibido sin
  tocar. Verificar con una sola llamada real barata antes de publicar. Tampoco hay lista completa de voces
  preestablecidas: sólo las seis nombradas. v4 dice «redondeado hacia arriba» sin decir a qué; se estimó prorrateado.
- Sin `ownDefault` en estos modelos: los valores por defecto de cada sección no cambian.

## Gemini Omni con referencias (22/12/2026, rama `feat/omni-referencias`, sin publicar)

- [x] `wavespeed-gemini-omni-reference`: ranuras `refs` (1-10 fotos) y `videos` (0-3, hasta 3 s, `maxSeconds`),
      endpoint `wavespeed.gemini-omni-flash.reference-to-video`, precio por segundo de salida.
- [x] El límite de 3 s se valida al generar (servidor y compositor) con la duración leída al subir.
- Sin confirmar: WaveSpeed no publica cuánto suman los videos de referencia (su FAQ dice que «pueden contar»
      en los segundos). El estimado no lo incluye: verificar con una llamada real barata antes de publicar.
