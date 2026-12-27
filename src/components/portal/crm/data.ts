/** Datos inventados de la demo del CRM. Nada de esto se guarda ni sale del navegador. */

export type Phase = 'nuevo' | 'respondido' | 'cita' | 'cliente';
export type Sender = 'bot' | 'lead' | 'team';
export interface Message { from: Sender; text: string }
export interface Contact {
  id: string;
  name: string;
  source: 'Instagram' | 'Facebook' | 'TikTok';
  interest: string;
  phase: Phase;
  next: string;
  /** true: responde el bot; false: lo lleva una persona */
  bot: boolean;
  messages: Message[];
}

export const PHASES: { id: Phase; label: string }[] = [
  { id: 'nuevo', label: 'Nuevo' },
  { id: 'respondido', label: 'Respondido' },
  { id: 'cita', label: 'Cita' },
  { id: 'cliente', label: 'Cliente' },
];

export const GREETING = 'Hola, soy el asistente automático de la clínica. ¿Qué tratamiento te interesa?';

export const CONTACTS: Contact[] = [
  {
    id: 'marta', name: 'Marta', source: 'Instagram', interest: 'Sin indicar', phase: 'nuevo', next: 'Esperar su respuesta', bot: true,
    messages: [{ from: 'lead', text: 'Hola, he visto vuestro anuncio' }, { from: 'bot', text: GREETING }],
  },
  {
    id: 'ivan', name: 'Iván', source: 'TikTok', interest: 'Depilación láser', phase: 'respondido', next: 'Resolver su duda sobre medicación', bot: false,
    messages: [
      { from: 'lead', text: 'Hola, quería información de la depilación láser' },
      { from: 'bot', text: 'Claro. ¿En qué zona la necesitas?' },
      { from: 'lead', text: 'Espalda. Estoy tomando medicación, ¿puedo hacérmela?' },
      { from: 'bot', text: 'Eso te lo tiene que responder una persona del equipo. Ya les he avisado.' },
    ],
  },
  {
    id: 'laura', name: 'Laura', source: 'Facebook', interest: 'Higiene facial', phase: 'respondido', next: 'Proponer hora', bot: true,
    messages: [
      { from: 'lead', text: 'Hola, ¿hacéis higiene facial?' },
      { from: 'bot', text: 'Sí. ¿Prefieres venir por la mañana o por la tarde?' },
      { from: 'lead', text: 'Por la tarde' },
    ],
  },
  {
    id: 'diego', name: 'Diego', source: 'Instagram', interest: 'Limpieza facial', phase: 'cita', next: 'Enviar recordatorio el miércoles', bot: true,
    messages: [
      { from: 'lead', text: 'Quiero reservar una limpieza facial' },
      { from: 'bot', text: 'Tengo el jueves a las 10:00 o a las 17:30. ¿Cuál prefieres?' },
      { from: 'lead', text: 'A las 17:30' },
      { from: 'bot', text: 'Hecho. Te esperamos el jueves a las 17:30.' },
    ],
  },
  {
    id: 'nuria', name: 'Nuria', source: 'Facebook', interest: 'Bono de 5 sesiones', phase: 'cliente', next: 'Preguntar cómo ha ido', bot: true,
    messages: [
      { from: 'bot', text: 'Hola, Nuria. ¿Qué tal tu primera sesión?' },
      { from: 'lead', text: 'Muy bien, me quedo con el bono' },
      { from: 'team', text: 'Genial, Nuria. Lo dejamos preparado para el próximo día.' },
    ],
  },
];

export const ARRIVALS: Pick<Contact, 'name' | 'source' | 'interest'>[] = [
  { name: 'Sara', source: 'Instagram', interest: 'Limpieza facial' },
  { name: 'Hugo', source: 'TikTok', interest: 'Depilación láser' },
  { name: 'Elena', source: 'Facebook', interest: 'Masaje facial' },
];

export type TemplateStatus = 'borrador' | 'cliente' | 'whatsapp';
export interface Template { id: string; name: string; when: string; text: string; status: TemplateStatus }

export const TEMPLATES: Template[] = [
  { id: 'cita', name: 'Recordatorio de cita', when: 'El día antes de la cita', status: 'whatsapp', text: 'Hola, {nombre}. Te recordamos tu cita de mañana a las {hora}. ¿Nos confirmas que vienes?' },
  { id: 'seguimiento', name: 'Seguimiento', when: 'Si no responde en dos días', status: 'cliente', text: 'Hola, {nombre}. Hace unos días nos preguntaste por {tratamiento}. ¿Quieres que te busquemos hora?' },
  { id: 'despues', name: 'Después de la visita', when: 'Al día siguiente de la cita', status: 'borrador', text: 'Hola, {nombre}. ¿Qué tal fue tu sesión de ayer? Si tienes cualquier duda, escríbenos por aquí.' },
];

const SAMPLE: Record<string, string> = { nombre: 'Laura', hora: '17:30', tratamiento: 'la higiene facial' };
export const fillTemplate = (text: string) => text.replace(/\{(\w+)\}/g, (all, key: string) => SAMPLE[key] ?? all);
