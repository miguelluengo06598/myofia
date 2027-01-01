# Landing /analisis

Cuestionario de 6 pasos que guarda la solicitud en `leads` (panel → Solicitudes).

## Dónde se cambia cada cosa

| Qué | Dónde |
|---|---|
| Preguntas, opciones y condición del paso 3 | `src/lib/analisis/questions.ts` (sube `QUESTIONNAIRE_VERSION` al cambiarlas) |
| Recomendaciones finales | `src/lib/analisis/recommendations.ts` |
| Pesos de la puntuación | Panel → Ajustes → Puntuación (valores de partida en `scoring.ts`) |
| Textos y secciones | `src/app/analisis/page.tsx` |
| Fases de la metodología | `src/components/analisis/Method.tsx` |
| Cifra de resultados (« < 14 € ») | `src/lib/analisis/results.ts` |
| Vídeos del abanico | `src/lib/analisis/portfolio.ts` y `public/media` |
| Portada: planes de ejemplo por negocio | `src/components/analisis/PlanStage.tsx` (clips mudos `public/media/<id>-clip.mp4`) |
| Escena «De la idea a la cita» | `src/components/analisis/ProcessFilm.tsx` (animación, sin IA ni datos reales) |

## Cifra de resultados

No se publica hasta tener datos que la respalden. En `results.ts` rellena sector, periodo, qué se cuenta como lead y contexto, y pon `verified: true`. Si falta algo, sigue oculta.

## Añadir un vídeo

Hacen falta tres archivos con el mismo nombre en `public/media` y una línea en `portfolio.ts`. El MP4 no se descarga hasta que alguien lo abre.

```
ffmpeg -i original.mp4 -vf scale=720:1280 -c:v libx264 -crf 25 -preset slow -pix_fmt yuv420p -c:a aac -b:a 96k -movflags +faststart nombre-720.mp4
ffmpeg -ss 1 -i original.mp4 -frames:v 1 -vf scale=540:960 -quality 74 nombre.webp
ffmpeg -ss 1 -i original.mp4 -frames:v 1 -vf scale=400:711 -quality 74 nombre-400.webp
```

## Botones opcionales

Sin configurar no aparecen. Tras cambiarlos hay que volver a desplegar.

- `NEXT_PUBLIC_BOOKING_URL`: página de reservas (https). Para contar reuniones reservadas de verdad, la herramienta debe volver al terminar a `/analisis?reunion=confirmada`.
- `NEXT_PUBLIC_WHATSAPP_NUMBER`: número con prefijo.

## Enlaces de los anuncios

`https://www.myofia.com/analisis?utm_source=instagram&utm_medium=cpc&utm_campaign=NOMBRE&utm_content=ANUNCIO`

## Base de datos

`migrations/2026-12-27-analisis.sql` solo añade columnas y dos tablas. La deshace `2026-12-27-analisis.down.sql`, que borra respuestas, puntuaciones y recuentos, pero conserva las solicitudes.

## Medición

- Los vídeos abiertos y el botón de la demostración se cuentan en el mismo embudo.
- Embudo propio: recuentos diarios sin IP ni identificadores (`funnel_daily`). Se ve en Panel → Landing de análisis.
- Meta recibe `Lead` una vez, después de guardar, y solo si se aceptan las cookies de publicidad. Nunca recibe respuestas ni datos de contacto.

## Pruebas

Las pruebas locales con `.env.local` escriben en la base real. Usa otro proyecto de Supabase para probar envíos.

## Reserva de llamada

La página vende y termina en una llamada. El calendario aparece en la portada y al final, y comparten la hora elegida.

- **Días, horas, duración, antelación y días cerrados:** `src/lib/analisis/calls.ts` (`CALL`). Es el único sitio donde se cambian. Todo va en hora peninsular.
- **Recorrido:** elegir hora → 5 preguntas → datos de contacto. También se puede pedir que llame Myofia, sin hora.
- **Dónde se guarda:** `leads.questionnaire.call` (`{ date, time }`, o `null` si prefiere que llamemos). No necesita migración.
- **Horas ocupadas:** `GET /api/public/analisis/agenda` devuelve solo fechas y horas pedidas. Al enviar se comprueba de nuevo. Descartar una solicitud libera su hora.
- **Límite conocido:** no está conectado a ningún calendario externo. Dos envíos en el mismo instante pueden coincidir, y por eso la web dice que la hora se confirma.
- **Panel:** «Próximas llamadas» en Solicitudes, la hora en la ficha y una columna en el CSV.
- **Medición:** `call_slot` (elige hora) y `call_requested` (solicitud guardada con hora). No se envía ningún evento nuevo a Meta.
- Si se configura `NEXT_PUBLIC_BOOKING_URL`, el enlace externo solo se ofrece a quien no ha elegido hora.
