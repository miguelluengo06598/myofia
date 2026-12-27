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
| Plantillas, límites y opciones del asistente | `src/lib/demo/config.ts` |

## Cifra de resultados

No se publica hasta tener datos que la respalden. En `results.ts` rellena sector, periodo, qué se cuenta como lead y contexto, y pon `verified: true`. Si falta algo, sigue oculta.

## Añadir un vídeo

Hacen falta tres archivos con el mismo nombre en `public/media` y una línea en `portfolio.ts`. El MP4 no se descarga hasta que alguien lo abre.

```
ffmpeg -i original.mp4 -vf scale=720:1280 -c:v libx264 -crf 25 -preset slow -pix_fmt yuv420p -c:a aac -b:a 96k -movflags +faststart nombre-720.mp4
ffmpeg -ss 1 -i original.mp4 -frames:v 1 -vf scale=540:960 -quality 74 nombre.webp
ffmpeg -ss 1 -i original.mp4 -frames:v 1 -vf scale=400:711 -quality 74 nombre-400.webp
```

## Asistente IA de prueba

Sin configurar enseña una conversación de ejemplo, marcada como simulación, que no consume nada. Para usar Claude hace falta **todo** esto:

1. Ejecutar `migrations/2026-12-28-demo-ia.sql` en Supabase → SQL Editor.
2. En Vercel: `DEMO_IA_ENABLED=true`, `ANTHROPIC_API_KEY`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY` y `TURNSTILE_SECRET_KEY`. `ENCRYPTION_SECRET` ya debe existir (32 caracteres o más). Volver a desplegar.
3. Encenderlo en Panel → Landing de análisis. Ese botón es también el apagado de emergencia: corta desde el siguiente mensaje.

Conviene poner además un límite de gasto en la propia cuenta de Anthropic.

| Límite | Valor | Dónde |
|---|---|---|
| Mensajes, duración, caracteres | 5 · 3 min · 250 por mensaje · 600 de configuración | `DEMO_LIMITS` en `config.ts` |
| Respuesta | 150 tokens | `pricing.ts` |
| Gasto diario y mensual | 0,50 $ y 5 $ | `DEMO_IA_DAILY_USD`, `DEMO_IA_MONTHLY_USD` |
| Demostraciones por visitante | 1 cada 24 h (cookie firmada, o misma conexión y navegador) | `demo_start` |
| Demostraciones por conexión | 3 cada 24 h | `DEMO_IA_MAX_PER_IP` |
| Modelo | `claude-haiku-5-5` | `DEMO_IA_MODEL`; uno nuevo necesita su precio en `pricing.ts` |

Antes de cada llamada se reserva en la base el coste máximo posible; al terminar se ajusta al real. Si la respuesta se pierde, se queda contado el máximo. Si la base no responde o no hay saldo, no se llama a Claude.

## Botones opcionales

Sin configurar no aparecen. Tras cambiarlos hay que volver a desplegar.

- `NEXT_PUBLIC_BOOKING_URL`: página de reservas (https). Para contar reuniones reservadas de verdad, la herramienta debe volver al terminar a `/analisis?reunion=confirmada`.
- `NEXT_PUBLIC_WHATSAPP_NUMBER`: número con prefijo.

## Enlaces de los anuncios

`https://www.myofia.com/analisis?utm_source=instagram&utm_medium=cpc&utm_campaign=NOMBRE&utm_content=ANUNCIO`

## Base de datos

`migrations/2026-12-27-analisis.sql` solo añade columnas y dos tablas. La deshace `2026-12-27-analisis.down.sql`, que borra respuestas, puntuaciones y recuentos, pero conserva las solicitudes.

## Medición

- Vídeos abiertos, demostraciones empezadas y peticiones del asistente se cuentan en el mismo embudo.
- Embudo propio: recuentos diarios sin IP ni identificadores (`funnel_daily`). Se ve en Panel → Landing de análisis.
- Meta recibe `Lead` una vez, después de guardar, y solo si se aceptan las cookies de publicidad. Nunca recibe respuestas ni datos de contacto.

## Pruebas

Las pruebas locales con `.env.local` escriben en la base real. Usa otro proyecto de Supabase para probar envíos.
