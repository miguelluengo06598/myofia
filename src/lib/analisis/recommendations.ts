import type { Answers, SectorId, ServiceId } from './questions';

/**
 * Recomendación preliminar por reglas fijas: las mismas respuestas dan siempre el mismo resultado.
 * No promete resultados ni cifras; solo ordena qué áreas encajan con lo que ha contestado la persona.
 */

export type RecommendationId = 'captacion' | 'contenido' | 'campanas' | 'whatsapp' | 'telefono' | 'crm' | 'tareas';
export interface Recommendation { id: RecommendationId; title: string; text: string }

const FOR_SECTOR: Record<SectorId, string> = {
  salud: 'para clínicas y centros de salud o estética',
  inmobiliaria: 'para captar compradores y propietarios',
  reformas: 'para recibir solicitudes de obra y reforma',
  formacion: 'para llegar a nuevos alumnos',
  ecommerce: 'para tu tienda online',
  restauracion: 'para atraer reservas y pedidos',
  servicios: 'para llegar a quien busca tus servicios',
  otro: 'adaptadas a tu sector',
};

const BY_SERVICE: Partial<Record<ServiceId, RecommendationId>> = {
  clientes: 'captacion', videos: 'contenido', campanas: 'campanas', whatsapp: 'whatsapp', telefono: 'telefono', crm: 'crm', tareas: 'tareas',
};

function describe(id: RecommendationId, a: Answers): Recommendation {
  switch (id) {
    case 'captacion':
      return { id, title: 'Captación de clientes', text: `Campañas en Instagram y Facebook ${FOR_SECTOR[a.sector ?? 'otro']}, con un camino claro desde el anuncio hasta el contacto.` };
    case 'contenido':
      return { id, title: 'Anuncios en vídeo con IA', text: 'Vídeos verticales con guiones que apruebas tú, listos para usar en tus campañas.' };
    case 'campanas':
      return a.ads === 'no'
        ? { id, title: 'Tu primera campaña', text: 'Objetivo, públicos, mensajes y presupuesto por escrito antes de invertir.' }
        : { id, title: 'Mejora de campañas', text: 'Revisión de lo que ya tienes en marcha, con nuevos mensajes, públicos y anuncios que probar.' };
    case 'whatsapp':
      return { id, title: 'Automatización de WhatsApp', text: 'Primera respuesta y seguimiento de quien pregunta, con mensajes que apruebas tú y aviso a tu equipo cuando hace falta una persona.' };
    case 'telefono':
      return { id, title: 'Atención telefónica automatizada', text: 'Un asistente recoge el motivo de la llamada y deja el siguiente paso preparado para tu equipo.' };
    case 'crm':
      return a.management === 'crm'
        ? { id, title: 'Tu CRM, mejor aprovechado', text: 'Revisamos el que ya usas y vemos si conviene conectarlo o adaptar uno a tu forma de trabajar.' }
        : { id, title: 'CRM personalizado', text: a.management === 'excel' ? 'Tus hojas de cálculo pasan a un solo sitio, con contactos, conversaciones y oportunidades.' : 'Contactos, conversaciones y oportunidades en un solo sitio, con el siguiente paso de cada uno.' };
    case 'tareas':
      return { id, title: 'Automatización de tareas', text: 'Recordatorios, avisos y seguimientos que hoy se hacen a mano, sin perder el control de cada paso.' };
  }
}

export function recommend(a: Answers): Recommendation[] {
  const ids: RecommendationId[] = [];
  const add = (id: RecommendationId | undefined) => { if (id && !ids.includes(id)) ids.push(id); };

  // 1. Lo que ha pedido, en el orden del cuestionario
  a.services.forEach((s) => add(BY_SERVICE[s]));

  // 2. Si pide consejo, se completa con lo que se deduce de cómo trabaja hoy
  if (a.services.includes('asesoria')) {
    if (a.management === 'whatsapp') { add('whatsapp'); add('crm'); }
    else if (a.management) add('crm');
    add('captacion');
  }

  return ids.slice(0, 3).map((id) => describe(id, a));
}
