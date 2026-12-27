'use client';

import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { fillTemplate, type Template, type TemplateStatus } from './data';

const STEPS: { id: TemplateStatus; label: string }[] = [
  { id: 'borrador', label: 'Borrador' },
  { id: 'cliente', label: 'Aprobada por el cliente' },
  { id: 'whatsapp', label: 'Validada por WhatsApp' },
];

export default function TemplatesPanel({ templates, onChange }: { templates: Template[]; onChange: (id: string, patch: Partial<Template>) => void }) {
  return (
    <div className="space-y-4">
      <p className="text-sm text-white/65 max-w-2xl">
        Las plantillas sirven para escribir primero o cuando han pasado más de 24 horas desde el último mensaje del contacto. Si cambias el texto, hay que aprobarla otra vez.
      </p>
      {templates.map((t) => {
        const at = STEPS.findIndex((s) => s.id === t.status);
        return (
          <section key={t.id} className="card-liquid p-4 md:p-6" aria-labelledby={`tpl-${t.id}`}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <h2 id={`tpl-${t.id}`} className="text-base font-semibold">{t.name}</h2>
              <p className="text-sm text-white/70">{t.when}</p>
            </div>
            <ol className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm">
              {STEPS.map((s, i) => (
                <li key={s.id} aria-current={i === at ? 'step' : undefined} className={cn('inline-flex items-center gap-1.5', i <= at ? 'font-medium text-[var(--signal)]' : 'text-white/70')}>
                  <span className={cn('w-4 h-4 rounded-full border flex items-center justify-center', i <= at ? 'bg-[var(--signal)] border-[var(--signal)]' : 'border-[var(--portal-line-strong)]')} aria-hidden="true">
                    {i <= at && <Check className="w-3 h-3 text-[#0c1208]" strokeWidth={3} />}
                  </span>
                  {s.label}
                </li>
              ))}
            </ol>
            <div className="mt-4 grid md:grid-cols-2 gap-4">
              <div>
                <label htmlFor={`txt-${t.id}`} className="block text-sm text-white/70 mb-1.5">Texto</label>
                <textarea
                  id={`txt-${t.id}`}
                  rows={4}
                  value={t.text}
                  onChange={(e) => onChange(t.id, { text: e.target.value, status: 'borrador' })}
                  className="w-full rounded-lg border border-[var(--portal-line-strong)] px-3 py-2.5 text-sm leading-relaxed resize-y"
                />
              </div>
              <div>
                <p className="text-sm text-white/70 mb-1.5">Así lo recibe Laura</p>
                <p className="rounded-2xl rounded-tl-md bg-[#d3ff3c] text-[#0c1208] px-4 py-3 text-sm leading-relaxed break-words whitespace-pre-wrap">{fillTemplate(t.text) || '…'}</p>
              </div>
            </div>
            {t.status !== 'whatsapp' && (
              <button
                type="button"
                disabled={!t.text.trim()}
                onClick={() => onChange(t.id, { status: t.status === 'borrador' ? 'cliente' : 'whatsapp' })}
                className="pn-btn portal-cta mt-4"
              >
                {t.status === 'borrador' ? 'Aprobar como cliente' : 'Simular validación de WhatsApp'}
              </button>
            )}
          </section>
        );
      })}
    </div>
  );
}
