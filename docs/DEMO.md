# Demo interactiva (`/demo`)

El visitante escribe su empresa, ve un anuncio, se pone en la piel de «Lucía», habla con el asistente, reserva una cita de prueba, la ve en un CRM de demostración y termina en el formulario real.

## Qué es de verdad y qué no

| Parte | Dónde vive | ¿Llega al CRM real? |
| --- | --- | --- |
| Fases 1 a 6 (Lucía, cita, contactos del CRM) | Solo en el navegador, `sessionStorage` clave `demo` | Nunca |
| Conversación predefinida | Memoria de la pestaña | Nunca |
| Conversación con la IA | Tabla `demo_turns`; el texto se borra a partir de una hora | Nunca |
| Formulario final | `POST /api/public/analisis` | Sí: una oportunidad con origen `demo_interactiva_myofia` |

La solicitud guarda en `questionnaire.demo` solo el resumen: fases vistas, número de mensajes, si reservó y si abrió el CRM. En el panel aparece la etiqueta «Ha probado la demo».

## Encender la IA

Sin configurar nada, la demo funciona entera con respuestas predefinidas y coste cero. Para usar Claude hacen falta las tres cosas:

1. Aplicar `migrations/2026-12-28-demo-ia.sql` en Supabase (se puede repetir; se deshace con el archivo `.down.sql`).
2. Poner en Vercel `DEMO_IA_ENABLED=true`, `ANTHROPIC_API_KEY`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY` y `TURNSTILE_SECRET_KEY`, y volver a desplegar.
3. Encender el interruptor en Panel → Landing de análisis → Asistente IA de la demo.

Opcionales: `DEMO_IA_MODEL`, `DEMO_IA_DAILY_USD` (0.50), `DEMO_IA_MONTHLY_USD` (5) y `DEMO_IA_MAX_PER_IP` (3).

## Límites (los aplica el servidor)

- Una demostración con IA por visitante cada 24 h, 5 mensajes, 3 minutos, 250 caracteres por mensaje y 150 tokens por respuesta.
- Antes de cada llamada se reserva en Postgres el coste máximo, de forma atómica; después se ajusta al real. Si no se sabe lo cobrado, la reserva se queda.
- Si no se puede comprobar el presupuesto, no se llama a Claude.
- Un mensaje a la vez por sesión; repetir el mismo envío no se paga dos veces.
- Al llegar a un límite, la conversación sigue con respuestas predefinidas y se avisa.

## Archivos

- `src/app/demo/` página y estilos; `src/components/demo/` una pantalla por fase, `DemoApp` las une.
- `src/lib/demo/`: `sectors` (textos por sector), `rules` (respuestas predefinidas y ficha), `agenda`, `crm`, `report` (resumen), `server`, `pricing` y `prompt` (IA).
- El formulario es el de `/analisis` (`AnalisisForm`) con la opción `demo`.

## Medición

Eventos propios, sin datos personales: `demo_view`, `demo_start`, `demo_config_complete`, `demo_ad_view`, `demo_simulated_lead`, `demo_chat_start`, `demo_chat_complete`, `demo_booking_simulated`, `demo_crm_view`, `demo_complete`, `demo_form_start`, `demo_form_submit` y `demo_real_lead_created` (este lo cuenta el servidor). A Meta solo se envía `Lead` al guardar la solicitud real y con consentimiento.
