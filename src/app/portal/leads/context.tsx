'use client';

import { createContext, useContext } from 'react';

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
