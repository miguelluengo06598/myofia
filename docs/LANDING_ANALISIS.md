# Landing /analisis

Cuestionario de 6 pasos que guarda la solicitud en `leads` (panel → Solicitudes).

## Dónde se cambia cada cosa

| Qué | Dónde |
|---|---|
| Preguntas, opciones y condición del paso 3 | `src/lib/analisis/questions.ts` (sube `QUESTIONNAIRE_VERSION` al cambiarlas) |
| Recomendaciones finales | `src/lib/analisis/recommendations.ts` |
| Pesos de la puntuación | Panel → Ajustes → Puntuación (valores de partida en `scoring.ts`) |
| Textos y secciones | `src/app/analisis/page.tsx` |
| Vídeos | `public/media` (MP4 de 540 px y portada WebP con el mismo nombre) |

## Botones opcionales

Sin configurar no aparecen. Tras cambiarlos hay que volver a desplegar.

- `NEXT_PUBLIC_BOOKING_URL`: página de reservas (https). Para contar reuniones reservadas de verdad, la herramienta debe volver al terminar a `/analisis?reunion=confirmada`.
- `NEXT_PUBLIC_WHATSAPP_NUMBER`: número con prefijo.

## Enlaces de los anuncios

`https://www.myofia.com/analisis?utm_source=instagram&utm_medium=cpc&utm_campaign=NOMBRE&utm_content=ANUNCIO`

## Base de datos

`migrations/2026-12-27-analisis.sql` solo añade columnas y dos tablas. La deshace `2026-12-27-analisis.down.sql`, que borra respuestas, puntuaciones y recuentos, pero conserva las solicitudes.

## Medición

- Embudo propio: recuentos diarios sin IP ni identificadores (`funnel_daily`). Se ve en Panel → Landing de análisis.
- Meta recibe `Lead` una vez, después de guardar, y solo si se aceptan las cookies de publicidad. Nunca recibe respuestas ni datos de contacto.

## Pruebas

Las pruebas locales con `.env.local` escriben en la base real. Usa otro proyecto de Supabase para probar envíos.
