# Google Analytics 4

1. Entra en https://analytics.google.com → Administrar → Crear → Propiedad. Zona horaria España, moneda euro.
2. Crea un flujo de datos **Web** con la dirección de la web.
3. En ese flujo, **desactiva «Medición mejorada»**. La web ya cuenta las páginas; con las dos cosas saldrían visitas repetidas.
4. Copia el **ID de medición** (`G-…`).
5. El de Myofia ya está en `next.config.ts` y solo mide en la web publicada. Para usar otro, crea `NEXT_PUBLIC_GA_ID` en Vercel y vuelve a desplegar.
6. Para ver las solicitudes como conversión: Administrar → Eventos clave → `generate_lead`.

Solo mide a quien acepta las cookies de análisis, así que saldrán menos visitas que en Vercel Analytics, que cuenta a todos sin cookies.

No mide `/portal`, `/cliente`, `/propuesta`, `/auth` ni `/invite`. De la dirección solo se envían la ruta y los `utm_`. Los eventos llevan su nombre y el número de paso, nunca las respuestas ni los datos de contacto.
