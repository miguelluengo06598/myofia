'use client';

import { createContext, useContext } from 'react';
import type { Answers } from '@/lib/analisis/questions';
import type { Recommendation } from '@/lib/analisis/recommendations';
import type { ScoreDetail } from '@/lib/analisis/scoring';
import type { Call } from '@/lib/analisis/calls';
import type { DemoReport } from '@/lib/demo/report';

export interface Lead {
  id: string;
  name: string;
  email: string;
  company: string | null;
  phone: string | null;
  message: string;
  status: 'new' | 'contacted' | 'won' | 'lost';
  source: string;
  notes: string | null;
  created_at: string;
  /** Solo en las solicitudes de /analisis y /demo (`demo`: qué probó antes de pedir la propuesta) */
  website?: string | null;
  questionnaire?: { version: string; answers: Answers; comments: string | null; recommendations: Recommendation[]; seconds: number; demo?: DemoReport; call?: Call | null } | null;
  attribution?: Record<string, string> | null;
  consents?: { commercial?: { granted: boolean; at: string } } | null;
  score?: number | null;
  score_detail?: ScoreDetail | null;
  /** Puntuación corregida por el equipo: manda sobre `score` */
  score_manual?: number | null;
}

interface LeadsContextValue {
  leads: Lead[];
  loading: boolean;
  refetch: () => Promise<void>;
}

export const LeadsContext = createContext<LeadsContextValue>({
  leads: [],
  loading: true,
  refetch: async () => {},
});

export function useLeadsContext() {
  return useContext(LeadsContext);
}

/** Solicitudes que todavía esperan la primera respuesta. */
export function newRequests(leads: Lead[]): Lead[] {
  return leads.filter((l) => l.status === 'new');
}
