import { ChartNoAxesColumn, Clapperboard, Inbox, KanbanSquare, LayoutDashboard, LockKeyhole, Settings, ShieldCheck, type LucideIcon } from 'lucide-react';

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  /** Solo coincidencia exacta (el inicio vive en /portal, prefijo de todo lo demás) */
  exact?: boolean;
  badge?: 'leads';
}

/** Único sitio donde se define el menú: lo usan la barra lateral, la barra del móvil y el buscador. */
export const NAV: { label?: string; items: NavItem[] }[] = [
  { items: [{ label: 'Inicio', href: '/portal', icon: LayoutDashboard, exact: true }] },
  {
    label: 'Captar clientes',
    items: [
      { label: 'Solicitudes', href: '/portal/leads', icon: Inbox, badge: 'leads' },
      { label: 'Landing de análisis', href: '/portal/analisis', icon: ChartNoAxesColumn },
      { label: 'Propuesta', href: '/portal/propuestas', icon: LockKeyhole },
      { label: 'Demo del CRM', href: '/portal/crm', icon: KanbanSquare },
    ],
  },
  { label: 'Producción', items: [{ label: 'Vídeos', href: '/portal/videos', icon: Clapperboard }] },
  {
    label: 'Tu agencia',
    items: [
      { label: 'Seguridad', href: '/portal/security', icon: ShieldCheck },
      { label: 'Ajustes', href: '/portal/settings', icon: Settings },
    ],
  },
];

export const NAV_ITEMS = NAV.flatMap((g) => g.items);

export const isActive = (item: NavItem, pathname: string | null) => (item.exact ? pathname === item.href : !!pathname?.startsWith(item.href));
