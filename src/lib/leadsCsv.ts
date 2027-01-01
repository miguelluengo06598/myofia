import type { Lead } from '@/app/portal/leads/context';
import { statusMeta } from '@/components/portal/leadMeta';
import { answerRows } from '@/lib/analisis/questions';
import { callLabel } from '@/lib/analisis/calls';
import { PRIORITY_LABEL, priorityOf } from '@/lib/analisis/scoring';
import { reportRows } from '@/lib/demo/report';

const ANSWERS = ['Sector', 'Qué necesita', 'Cómo gestiona sus clientes', 'Publicidad actual', 'Presupuesto al mes', 'Cuándo quiere empezar'];

/** Una celda que empieza por = + - @ la ejecutaría Excel como fórmula; un teléfono con + es inofensivo. */
const safe = (v: string) => (/^[=@\t\r]|^[+-](?![\d\s()]+$)/.test(v) ? `'${v}` : v);

/** Descarga todas las solicitudes como CSV compatible con Excel. */
export function exportLeadsCsv(leads: Lead[]) {
  const headers = ['Nombre', 'Email', 'Teléfono', 'Empresa', 'Estado', 'Mensaje', 'Notas', 'Recibida', 'Web o Instagram', ...ANSWERS, 'Puntuación', 'Prioridad', 'Campaña', 'Fuente', 'Acepta comunicaciones', 'Demo interactiva', 'Llamada'];
  const escape = (v: string) => `"${safe(v || '').replace(/"/g, '""')}"`;
  const rows = leads.map((l) => {
    const answers = l.questionnaire ? answerRows(l.questionnaire.answers) : [];
    const score = l.score_manual ?? l.score ?? null;
    return [
      l.name, l.email, l.phone || '', l.company || '', statusMeta(l.status).label, l.message, l.notes || '', new Date(l.created_at).toLocaleString('es-ES'),
      l.website || '', ...ANSWERS.map((a) => answers.find((r) => r.label === a)?.value || ''),
      score === null ? '' : String(score), score === null ? '' : PRIORITY_LABEL[priorityOf(score, l.score_detail?.levels)],
      l.attribution?.utm_campaign || '', l.attribution?.utm_source || '', l.consents?.commercial ? (l.consents.commercial.granted ? 'Sí' : 'No') : '',
      l.questionnaire?.demo ? reportRows(l.questionnaire.demo).map((r) => `${r.label}: ${r.value}`).join('. ') : '',
      l.questionnaire?.call ? `${callLabel(l.questionnaire.call)} (${l.questionnaire.call.date})` : l.questionnaire?.call === null ? 'Sin hora: llamar' : '',
    ].map(escape).join(',');
  });
  const csv = [headers.join(','), ...rows].join('\n');

  const blob = new Blob([`﻿${csv}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `solicitudes-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
