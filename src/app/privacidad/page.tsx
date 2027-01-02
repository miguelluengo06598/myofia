import type { Metadata } from 'next';
import LegalPage, { H2, Legal } from '@/components/legal/LegalPage';
import { LEGAL } from '@/lib/legal';

export const metadata: Metadata = { title: `Política de privacidad — ${LEGAL.brand}`, robots: { index: true, follow: true } };

export default function PrivacidadPage() {
  return (
    <LegalPage title="Política de privacidad">
      <p>
        En {LEGAL.brand} tratamos tus datos personales conforme al Reglamento (UE) 2016/679 (RGPD) y a la Ley Orgánica 3/2018 (LOPDGDD). Esta política
        explica qué datos recogemos, para qué, con qué base legal y qué derechos tienes.
      </p>

      <H2>1. Responsable del tratamiento</H2>
      <ul>
        <li>Responsable: <Legal v={LEGAL.name} /> — NIF/CIF: <Legal v={LEGAL.taxId} /></li>
        <li>Domicilio: <Legal v={LEGAL.address} /></li>
        <li>Email de contacto y de ejercicio de derechos: <Legal v={LEGAL.email} /></li>
      </ul>

      <H2>2. Qué datos tratamos, para qué y con qué base legal</H2>
      <table tabIndex={0}>
        <thead>
          <tr><th>Finalidad</th><th>Datos</th><th>Base legal</th></tr>
        </thead>
        <tbody>
          <tr>
            <td>Atender las solicitudes que nos envías desde el formulario</td>
            <td>Nombre, email, teléfono, empresa, sector, web o redes, objetivo, presupuesto, servicios que te interesan, cuándo quieres empezar, cómo gestionas tus contactos, publicidad que haces, comentarios y la campaña o página desde la que llegaste</td>
            <td>Medidas precontractuales a petición tuya (art. 6.1.b RGPD)</td>
          </tr>
          <tr>
            <td>Ordenar las solicitudes por prioridad, para que nuestro equipo decida cuáles atender antes. Es una puntuación orientativa que revisa una persona y no descarta a nadie.</td>
            <td>Presupuesto, plazo y servicios que nos indicas</td>
            <td>Interés legítimo en organizar nuestra atención comercial (art. 6.1.f). Puedes oponerte escribiéndonos.</td>
          </tr>
          <tr>
            <td>Enviarte novedades y ofertas por correo o WhatsApp</td>
            <td>Nombre, email y teléfono</td>
            <td>Tu consentimiento (art. 6.1.a), que es opcional y puedes retirar cuando quieras</td>
          </tr>
          <tr>
            <td>Gestionar la contratación y la facturación</td>
            <td>Nombre, email, teléfono, dirección de facturación, NIF de empresa e importes</td>
            <td>Ejecución del contrato (art. 6.1.b) y obligaciones legales fiscales y contables (art. 6.1.c)</td>
          </tr>
          <tr>
            <td>Prestarte el servicio contratado y atenderte por soporte</td>
            <td>Nombre, email, mensajes que nos envías y datos de tus cuentas publicitarias a las que nos des acceso</td>
            <td>Ejecución del contrato (art. 6.1.b) e interés legítimo en atender tus consultas (art. 6.1.f)</td>
          </tr>
          <tr>
            <td>Medir el rendimiento de la web y de nuestros anuncios</td>
            <td>Estadísticas anónimas y agregadas de visitas y de los pasos completados en los formularios (sin cookies) e identificadores de análisis y de publicidad (solo si aceptas esas cookies)</td>
            <td>Interés legítimo (art. 6.1.f) para las estadísticas anónimas; tu consentimiento (art. 6.1.a) para las cookies de análisis y de publicidad, que puedes retirar en cualquier momento</td>
          </tr>
          <tr>
            <td>Ofrecerte la demostración del asistente de inteligencia artificial y evitar que se abuse de ella</td>
            <td>Lo que escribes en la demostración (mensajes y configuración) y un código cifrado de tu IP y tu navegador, que no permite saber cuáles son. No escribas datos personales en ella.</td>
            <td>Prestarte la demostración que pides (art. 6.1.b) e interés legítimo en limitar su uso (art. 6.1.f)</td>
          </tr>
          <tr>
            <td>Seguridad de la web y prevención del fraude</td>
            <td>Dirección IP, tipo de dispositivo y registros técnicos. Si detectamos intentos de acceso no autorizado o ataques, guardamos la IP y bloqueamos el acceso desde ella.</td>
            <td>Interés legítimo (art. 6.1.f)</td>
          </tr>
        </tbody>
      </table>
      <p>
        No tomamos decisiones automatizadas con efectos jurídicos sobre ti. Los datos que nos facilitas deben ser veraces; si no los aportas, es
        posible que no podamos atender tu solicitud o prestarte el servicio.
      </p>

      <H2>3. Destinatarios y encargados del tratamiento</H2>
      <p>Solo compartimos datos con los proveedores necesarios para prestarte el servicio, con los que tenemos un contrato de encargado del tratamiento:</p>
      <ul>
        <li><strong>Supabase</strong> y el proveedor de alojamiento de la Web (p. ej. Vercel) — almacenamiento de datos, hospedaje y estadísticas anónimas de visitas.</li>
        <li><strong>Anthropic</strong> — genera las respuestas de la demostración del asistente de inteligencia artificial, solo si la usas.</li>
        <li><strong>Cloudflare</strong> (Turnstile) — comprueba que quien usa esa demostración es una persona.</li>
        <li><strong>Google</strong> (Google Analytics) — estadísticas de uso de la web, solo si aceptas las cookies de análisis.</li>
        <li>Proveedor de correo electrónico transaccional — envío de avisos, facturas e invitaciones.</li>
        <li>Herramientas de comunicación que utilices para hablar con nosotros (WhatsApp, Telegram, videollamadas), bajo sus propias políticas.</li>
        <li>Asesoría fiscal y contable, y las Administraciones públicas cuando la ley lo exija.</li>
      </ul>
      <p>No vendemos tus datos a terceros.</p>

      <H2>4. Transferencias internacionales</H2>
      <p>
        Algunos de estos proveedores pueden tratar datos fuera del Espacio Económico Europeo (por ejemplo, en Estados Unidos). En ese caso, la
        transferencia se ampara en una decisión de adecuación de la Comisión Europea (Marco de Privacidad de Datos UE-EE. UU.) o en cláusulas
        contractuales tipo.
      </p>

      <H2>5. Plazo de conservación</H2>
      <ul>
        <li>Solicitudes que no acaban en contratación: hasta 24 meses desde el último contacto, salvo que pidas antes su supresión.</li>
        <li>Datos de contratación y facturas: el tiempo que exija la normativa mercantil y tributaria (generalmente entre 4 y 6 años).</li>
        <li>Datos del servicio: mientras lo tengas contratado, y después, bloqueados durante los plazos de prescripción de posibles responsabilidades.</li>
        <li>Demostración del asistente: los mensajes se borran a partir de una hora, y los códigos que limitan su uso, a partir de dos días, cuando se abre la siguiente demostración.</li>
        <li>Consentimiento de cookies: 6 meses.</li>
      </ul>

      <H2>6. Tus derechos</H2>
      <p>
        Puedes ejercer los derechos de acceso, rectificación, supresión, oposición, limitación del tratamiento y portabilidad, y retirar tu
        consentimiento cuando lo hayas dado, escribiendo a <Legal v={LEGAL.email} /> e indicando el derecho que quieres ejercer. Podemos pedirte que
        acredites tu identidad.
      </p>
      <p>
        Si consideras que no hemos tratado tus datos correctamente, puedes presentar una reclamación ante la Agencia Española de Protección de Datos
        (<a href="https://www.aepd.es" target="_blank" rel="noopener noreferrer">www.aepd.es</a>).
      </p>

      <H2>7. Seguridad</H2>
      <p>
        Aplicamos medidas técnicas y organizativas adecuadas: conexiones cifradas (HTTPS), control de accesos, cifrado de credenciales sensibles y
        copias de seguridad.
      </p>

      <H2>8. Menores</H2>
      <p>Nuestros servicios están dirigidos a empresas y mayores de edad. No recogemos conscientemente datos de menores de 14 años.</p>

      <H2>9. Cambios en esta política</H2>
      <p>Podemos actualizar esta política; la fecha de la última revisión figura arriba. Si el cambio es relevante, te lo comunicaremos.</p>
    </LegalPage>
  );
}
