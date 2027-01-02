import type { Metadata } from 'next';
import LegalPage, { H2, Legal } from '@/components/legal/LegalPage';
import CookieSettingsLink from '@/components/legal/CookieSettingsLink';
import { LEGAL } from '@/lib/legal';

export const metadata: Metadata = { title: `Política de cookies — ${LEGAL.brand}`, robots: { index: true, follow: true } };

export default function CookiesPage() {
  return (
    <LegalPage title="Política de cookies">
      <p>
        Esta política explica qué son las cookies, cuáles usa <strong>{LEGAL.domain}</strong> y cómo puedes gestionarlas, conforme al artículo 22.2 de
        la LSSI-CE y al RGPD. El responsable es <Legal v={LEGAL.name} /> (ver <a href="/aviso-legal">Aviso legal</a>).
      </p>

      <H2>1. Qué son las cookies</H2>
      <p>
        Son pequeños archivos que un sitio web guarda en tu navegador. Otras tecnologías similares, como el almacenamiento local (localStorage),
        se tratan igual en esta política.
      </p>

      <H2>2. Qué usamos</H2>
      <table tabIndex={0}>
        <thead>
          <tr><th>Nombre</th><th>Tipo</th><th>Finalidad</th><th>Duración</th></tr>
        </thead>
        <tbody>
          <tr>
            <td><code>cookie_consent</code> / <code>cookie_consent</code> (localStorage)</td>
            <td>Técnica (propia)</td>
            <td>Recordar tu elección sobre cookies.</td>
            <td>6 meses</td>
          </tr>
          <tr>
            <td><code>sb-…-auth-token</code> (Supabase)</td>
            <td>Técnica (propia)</td>
            <td>Mantener tu sesión iniciada en el panel.</td>
            <td>Sesión / hasta cerrar sesión</td>
          </tr>
          <tr>
            <td><code>myofia_demo</code></td>
            <td>Técnica (propia)</td>
            <td>Mantener tu conversación con el asistente de la demo interactiva y limitarla a una al día. Solo se guarda si usas la inteligencia artificial.</td>
            <td>24 horas</td>
          </tr>
          <tr>
            <td><code>demo</code> (sessionStorage)</td>
            <td>Técnica (propia)</td>
            <td>Recordar la empresa que has escrito en la demo interactiva y por qué fase vas. No incluye la conversación ni datos personales.</td>
            <td>Hasta que cierras la pestaña</td>
          </tr>
          <tr>
            <td><code>myofia_pp_propuesta</code></td>
            <td>Técnica (propia)</td>
            <td>Recordar que has introducido la clave de una propuesta privada, para no pedírtela en cada visita.</td>
            <td>14 días</td>
          </tr>
          <tr>
            <td><code>analisis</code>, <code>analisis_reunion</code> (sessionStorage)</td>
            <td>Técnica (propia)</td>
            <td>Conservar lo que has contestado en el cuestionario de análisis mientras lo rellenas y la campaña desde la que llegaste. No incluye tu nombre ni tus datos de contacto.</td>
            <td>Hasta que lo envías o cierras la pestaña</td>
          </tr>
          <tr>
            <td>Vercel Web Analytics</td>
            <td>Estadística (sin cookies)</td>
            <td>Cuenta visitas y páginas vistas de forma anónima y agregada. No usa cookies ni te identifica, y no mide el panel de administración.</td>
            <td>No guarda cookies</td>
          </tr>
          <tr>
            <td>Google Analytics (<code>_ga</code>, <code>_ga_…</code>)</td>
            <td>Análisis (terceros)</td>
            <td>Saber cuántas personas visitan la web, desde dónde llegan y qué páginas usan. No enviamos a Google lo que escribes en los formularios ni tus datos de contacto. <strong>Solo se carga si aceptas las cookies de análisis.</strong></td>
            <td>Hasta 2 años</td>
          </tr>
          <tr>
            <td>Meta Pixel (<code>_fbp</code>, <code>fr</code>)</td>
            <td>Publicidad (terceros)</td>
            <td>Medir conversiones y mejorar nuestros anuncios en Meta. <strong>Solo se cargan si aceptas las cookies de publicidad.</strong></td>
            <td>Hasta 90 días</td>
          </tr>
        </tbody>
      </table>
      <p>
        Las cookies técnicas son necesarias para que la web funcione y no requieren tu consentimiento. Las de análisis y publicidad solo se
        instalan si las aceptas, y no se activa ninguna antes de que elijas.
      </p>

      <H2>3. Cómo cambiar tu elección</H2>
      <p>
        Puedes aceptar, rechazar o personalizar las cookies en cualquier momento:{' '}
        <CookieSettingsLink className="underline underline-offset-4 cursor-pointer" />. Retirar el consentimiento es tan fácil como
        darlo.
      </p>
      <p>
        También puedes borrarlas o bloquearlas desde tu navegador:{' '}
        <a href="https://support.google.com/chrome/answer/95647" target="_blank" rel="noopener noreferrer">Chrome</a>,{' '}
        <a href="https://support.mozilla.org/es/kb/habilitar-y-deshabilitar-cookies-sitios-web-rastrear-preferencias" target="_blank" rel="noopener noreferrer">Firefox</a>,{' '}
        <a href="https://support.apple.com/es-es/guide/safari/sfri11471/mac" target="_blank" rel="noopener noreferrer">Safari</a>,{' '}
        <a href="https://support.microsoft.com/es-es/microsoft-edge/eliminar-las-cookies-en-microsoft-edge-63947406-40ac-c3b8-57b9-2a946a29ae09" target="_blank" rel="noopener noreferrer">Edge</a>.
        Si bloqueas las técnicas, parte de la web (como iniciar sesión) puede dejar de funcionar.
      </p>

      <H2>4. Más información</H2>
      <p>
        Para saber cómo tratamos tus datos, consulta la <a href="/privacidad">Política de privacidad</a>. Puedes escribirnos a <Legal v={LEGAL.email} />.
        Puedes reclamar ante la Agencia Española de Protección de Datos (<a href="https://www.aepd.es" target="_blank" rel="noopener noreferrer">www.aepd.es</a>).
      </p>
    </LegalPage>
  );
}
