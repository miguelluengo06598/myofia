import { Bot, FileText, KanbanSquare, Megaphone, type LucideIcon } from 'lucide-react';

/** Servicios de la web: los usan la sección «Servicios» y el desplegable de la navegación. */
export const SERVICES: { id: string; icon: LucideIcon; title: string; short: string; text: string }[] = [
  {
    id: 'propuesta-campana', icon: FileText, title: 'Propuesta de campaña', short: 'El plan completo, antes de invertir.',
    text: 'Un plan por escrito antes de invertir: objetivo, públicos, mensajes, presupuesto y qué pasa con cada contacto que llega.',
  },
  {
    id: 'campanas', icon: Megaphone, title: 'Campañas y anuncios', short: 'Meta y TikTok, con los anuncios incluidos.',
    text: 'Configuramos las campañas en Meta y TikTok y creamos los anuncios que necesitan, con guiones que apruebas tú.',
  },
  {
    id: 'crm', icon: KanbanSquare, title: 'CRM a medida', short: 'Cada contacto en su fase, con su siguiente paso.',
    text: 'Con las fases, los campos y los avisos de tu negocio. Tu equipo ve quién ha escrito, en qué punto está y qué toca hacer.',
  },
  {
    id: 'bots', icon: Bot, title: 'Bots de WhatsApp', short: 'Responden con plantillas que apruebas tú.',
    text: 'Conectamos los bots a tu WhatsApp de empresa y preparamos los mensajes contigo. No se activa ninguna plantilla sin tu visto bueno.',
  },
];
