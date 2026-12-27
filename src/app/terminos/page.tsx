import type { Metadata } from 'next';
import LegalPage, { H2, Legal } from '@/components/legal/LegalPage';
import { LEGAL } from '@/lib/legal';

export const metadata: Metadata = { title: `Términos y condiciones — ${LEGAL.brand}`, robots: { index: true, follow: true } };

export default function TerminosPage() {
  return (
    <LegalPage title="Términos y condiciones">
      <p>
        Estas condiciones regulan la contratación de los servicios que <Legal v={LEGAL.name} /> (NIF/CIF <Legal v={LEGAL.taxId} />, en adelante
        «{LEGAL.brand}») ofrece a través de {LEGAL.domain}. Al aceptar una propuesta nuestra, aceptas también estas condiciones. Si la propuesta dice algo distinto, manda la propuesta.
      </p>

      <H2>1. Servicios</H2>
      <p>
        {LEGAL.brand} prepara propuestas de campaña y monta sistemas de captación para empresas: campañas publicitarias en Meta (Facebook e Instagram) y
        TikTok con sus anuncios, un CRM a medida y bots de WhatsApp. El sistema puede entregarse montado o gestionarse cada mes. El alcance y los plazos
        de cada encargo son los que figuran en la propuesta aceptada.
      </p>

      <H2>2. Contratación y precios</H2>
      <ul>
        <li>El contrato se perfecciona cuando aceptas por escrito (también por email) la propuesta que te enviamos.</li>
        <li>Los precios se expresan en euros. La propuesta indica el precio del montaje, la cuota mensual si la hay, lo que incluye cada uno y el IVA aplicable.</li>
        <li>Los trabajos no incluidos en la propuesta se presupuestan aparte y no se empiezan sin tu aprobación.</li>
        <li>El análisis inicial es gratuito y no obliga a contratar.</li>
      </ul>

      <H2>3. Pago</H2>
      <p>
        La forma y los plazos de pago se indican en la propuesta aceptada o en la factura. {LEGAL.brand} no almacena datos de tarjetas
        bancarias.
      </p>

      <H2>4. Servicios mensuales</H2>
      <p>
        Los servicios con cuota mensual se renuevan automáticamente cada mes hasta que los canceles, salvo que la propuesta fije otra duración. Puedes
        cancelarlos en cualquier momento escribiendo a <Legal v={LEGAL.email} />; la cancelación surte efecto al final del periodo ya pagado y no genera
        reembolso del mes en curso. Si una cuota no se paga, podremos suspender el servicio hasta que se regularice.
      </p>

      <H2>5. Campañas publicitarias</H2>
      <ul>
        <li>La inversión en anuncios no está incluida en nuestra cuota: la pagas directamente a cada plataforma, con el presupuesto que hayas aprobado.</li>
        <li>Las cuentas publicitarias, sus datos y su historial son tuyos. Nos das acceso para gestionarlas y puedes retirarlo al terminar el servicio.</li>
        <li>Cada plataforma aplica sus propias normas y puede rechazar anuncios o limitar cuentas. No controlamos esas decisiones, aunque te ayudaremos a resolverlas.</li>
        <li>Eres responsable de que tus productos, ofertas y afirmaciones comerciales sean veraces y cumplan la normativa de tu sector.</li>
        <li>Si para prestar el servicio tratamos datos personales de tus clientes o contactos, lo haremos como encargados del tratamiento, con el contrato que exige el RGPD.</li>
      </ul>

      <H2>6. CRM, bots y plantillas</H2>
      <ul>
        <li>Montamos el CRM según las fases, los campos y los avisos acordados en la propuesta. Los cambios de alcance posteriores se presupuestan aparte.</li>
        <li>Los bots solo usan plantillas que hayas aprobado. WhatsApp valida además las plantillas y puede rechazarlas, pausarlas o limitar el número según sus normas; esas decisiones no dependen de nosotros.</li>
        <li>Los bots se presentan como asistentes automáticos y permiten pasar a una persona.</li>
        <li>La propuesta detalla los costes de terceros (alojamiento, mensajes de WhatsApp u otras herramientas) y quién los paga.</li>
        <li>Los datos de tus contactos son tuyos: eres el responsable del tratamiento y debes contar con base legal para escribirles por WhatsApp. Al terminar el servicio podrás pedir una copia.</li>
        <li>Si contratas la entrega sin gestión mensual, el soporte incluido es el que indique la propuesta.</li>
      </ul>

      <H2>7. Entrega y colaboración del cliente</H2>
      <p>
        Los plazos son orientativos y empiezan cuando recibimos los accesos, el material y la información necesarios y, en las piezas con guion, cuando lo
        apruebas (no producimos antes de ese visto bueno). Te comprometes a facilitarlos a tiempo y a garantizar que tienes derecho a usar los logotipos,
        imágenes, textos, voces y marcas que nos entregues. Las revisiones incluidas son las indicadas en la propuesta; las adicionales pueden tener coste.
      </p>

      <H2>8. Contenido generado con inteligencia artificial</H2>
      <p>
        Los vídeos pueden incluir imágenes, voces o escenas generadas con IA. {LEGAL.brand} informa de ello y el cliente es responsable de indicar, cuando
        la ley o la plataforma de publicación lo exijan, que el contenido está generado o modificado con IA. El cliente no debe pedirnos contenido que
        suplante a personas reales sin su consentimiento, que sea engañoso, ilícito o que vulnere derechos de terceros; podremos rechazarlo.
      </p>

      <H2>9. Propiedad intelectual</H2>
      <p>
        Una vez pagado íntegramente el servicio, {LEGAL.brand} cede al cliente una licencia de uso de los vídeos y materiales finales entregados para su
        actividad comercial, en todo el mundo y sin límite de tiempo, salvo las limitaciones de las licencias de terceros (música, fuentes, herramientas) que
        se indiquen. {LEGAL.brand} conserva los derechos sobre sus métodos, plantillas y material de trabajo, y podrá mostrar el resultado como ejemplo de su
        trabajo salvo que el cliente se oponga por escrito.
      </p>

      <H2>10. Derecho de desistimiento</H2>
      <p>
        <strong>Clientes empresa o profesionales:</strong> al ser contratación entre profesionales, no existe derecho legal de desistimiento; cualquier
        devolución se valorará caso por caso.
      </p>
      <p>
        <strong>Consumidores y usuarios:</strong> tienes 14 días naturales para desistir del contrato sin indicar motivo. Como se trata de un servicio
        personalizado que empieza a prestarse de inmediato, al contratar solicitas expresamente que la ejecución comience ya y reconoces que, una vez
        completamente ejecutado el servicio, pierdes el derecho de desistimiento; si desistes antes, abonarás la parte proporcional del servicio ya prestado.
        Para desistir, escribe a <Legal v={LEGAL.email} /> indicando el servicio contratado.
      </p>

      <H2>11. Garantía y responsabilidad</H2>
      <p>
        {LEGAL.brand} se compromete a entregar el servicio con la diligencia profesional debida y conforme a lo descrito. Si no cumple lo contratado, el
        cliente puede reclamar su corrección o, en su defecto, el reembolso proporcional. {LEGAL.brand} no garantiza resultados comerciales concretos
        (ventas, contactos, visualizaciones o rendimiento de anuncios), que dependen de factores ajenos. Salvo dolo o negligencia grave y lo que la ley
        imponga, la responsabilidad total de {LEGAL.brand} se limita al importe pagado por el servicio afectado.
      </p>

      <H2>12. Protección de datos</H2>
      <p>
        Tratamos tus datos conforme a la <a href="/privacidad">Política de privacidad</a> y usamos cookies según la <a href="/cookies">Política de cookies</a>.
      </p>

      <H2>13. Modificaciones, ley aplicable y reclamaciones</H2>
      <p>
        Podemos modificar estas condiciones; se aplicarán a las contrataciones posteriores a su publicación. El contrato se rige por la legislación
        española. Los consumidores pueden acudir a los tribunales de su domicilio. Para cualquier reclamación,
        escribe a <Legal v={LEGAL.email} />.
      </p>
    </LegalPage>
  );
}
