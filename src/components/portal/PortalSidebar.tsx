'use client';

import { useEffect, useMemo, useState } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { ExternalLink, LogOut, Menu, PanelLeftClose, PanelLeftOpen, Search, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import KineticWordmark from '@/components/home/KineticWordmark';
import { useAuth } from '@/components/AuthContext';
import { useLeadsContext, newRequests } from '@/app/portal/leads/context';
import { usePortalRoleContext } from '@/app/portal/context';
import { OPEN_SEARCH_EVENT } from '@/components/portal/CommandPalette';
import { NAV, NAV_ITEMS, isActive, type NavItem } from '@/components/portal/nav';
import { ROLE_LABEL } from '@/lib/roles';

const OPEN_MENU_EVENT = 'portal-open-menu';
const COLLAPSE_KEY = 'portal-nav-collapsed';

function useBadges() {
  const { leads } = useLeadsContext();
  return useMemo(() => ({ leads: newRequests(leads).length }), [leads]);
}

const openSearch = () => window.dispatchEvent(new Event(OPEN_SEARCH_EVENT));

function NavLink({ item, collapsed, onNavigate }: { item: NavItem; collapsed?: boolean; onNavigate?: () => void }) {
  const active = isActive(item, usePathname());
  const badges = useBadges();
  const n = item.badge ? badges[item.badge] : 0;
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? 'page' : undefined}
      aria-label={collapsed ? item.label : undefined}
      title={collapsed ? item.label : undefined}
      className={cn('pn-nav', collapsed && 'justify-center px-0!')}
    >
      <Icon className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
      {!collapsed && <span className="flex-1 truncate">{item.label}</span>}
      {n > 0 && (collapsed ? <span className="pn-dot" /> : <span className="pn-count">{n > 99 ? '99+' : n}</span>)}
    </Link>
  );
}

function NavList({ collapsed, onNavigate }: { collapsed?: boolean; onNavigate?: () => void }) {
  return (
    <nav className="flex flex-col gap-5" aria-label="Navegación del panel">
      {NAV.map((group, i) => (
        <div key={group.label ?? 'inicio'} className="flex flex-col gap-0.5">
          {group.label && !collapsed && <span className="px-3 mb-1 text-[13px] text-white/60">{group.label}</span>}
          {collapsed && i > 0 && <span className="h-px bg-[var(--portal-line)] mx-2 mb-2" aria-hidden="true" />}
          {group.items.map((item) => <NavLink key={item.href} item={item} collapsed={collapsed} onNavigate={onNavigate} />)}
        </div>
      ))}
    </nav>
  );
}

function Account({ collapsed }: { collapsed?: boolean }) {
  const { user, signOut } = useAuth();
  const { teamRole } = usePortalRoleContext();
  const logout = async () => {
    await signOut();
    window.location.href = '/auth';
  };
  return (
    <div className="flex flex-col gap-1 border-t border-[var(--portal-line)] pt-3">
      <a href="/" target="_blank" rel="noopener" aria-label={collapsed ? 'Ver la web' : undefined} title={collapsed ? 'Ver la web' : undefined} className={cn('pn-nav', collapsed && 'justify-center px-0!')}>
        <ExternalLink className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
        {!collapsed && 'Ver la web'}
      </a>
      <div className={cn('flex items-center gap-2', collapsed ? 'justify-center' : 'pl-3')}>
        {!collapsed && (
          <div className="min-w-0 flex-1">
            <div className="text-sm truncate" title={user?.email || undefined}>{user?.email}</div>
            <div className="text-[13px] text-white/60">{ROLE_LABEL[teamRole ?? 'member']}</div>
          </div>
        )}
        <button onClick={logout} className="pn-icon-btn" aria-label="Cerrar sesión" title="Cerrar sesión">
          <LogOut className="w-[18px] h-[18px]" />
        </button>
      </div>
    </div>
  );
}

/** Escritorio: barra lateral plegable. Móvil: cabecera fina; el menú completo se abre desde «Más». */
export default function PortalSidebar() {
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [businessName, setBusinessName] = useState('myofia');
  const pathname = usePathname();

  useEffect(() => {
    fetch('/api/public/branding')
      .then((r) => r.json())
      .then((data) => { if (data.business_name) setBusinessName(data.business_name); })
      .catch(() => {});
    try {
      setCollapsed(localStorage.getItem(COLLAPSE_KEY) === '1');
    } catch { /* sin almacenamiento: se queda desplegada */ }
    const onOpen = () => setOpen(true);
    window.addEventListener(OPEN_MENU_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_MENU_EVENT, onOpen);
  }, []);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  const toggle = () => {
    try { localStorage.setItem(COLLAPSE_KEY, collapsed ? '0' : '1'); } catch { /* ignore */ }
    setCollapsed(!collapsed);
  };

  const brand = (
    <Link href="/portal" className="min-w-0" aria-label={`${businessName}, inicio del panel`}>
      <KineticWordmark name={businessName} className="text-lg" />
    </Link>
  );

  return (
    <>
      <aside className={cn('pn-sidebar hidden md:flex shrink-0 flex-col justify-between gap-6 px-3 py-4 overflow-y-auto overflow-x-hidden', collapsed ? 'w-[72px]' : 'w-60')}>
        <div className="flex flex-col gap-5">
          <div className={cn('flex items-center h-10', collapsed ? 'justify-center' : 'justify-between pl-3')}>
            {!collapsed && brand}
            <button onClick={toggle} className="pn-icon-btn" aria-label={collapsed ? 'Desplegar menú' : 'Plegar menú'} title={collapsed ? 'Desplegar menú' : 'Plegar menú'}>
              {collapsed ? <PanelLeftOpen className="w-[18px] h-[18px]" /> : <PanelLeftClose className="w-[18px] h-[18px]" />}
            </button>
          </div>
          <button onClick={openSearch} className={cn('pn-nav border border-[var(--portal-line)]!', collapsed && 'justify-center px-0!')} aria-label="Buscar" title="Buscar (Ctrl K)">
            <Search className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
            {!collapsed && <><span className="flex-1 text-left">Buscar</span><kbd className="text-xs text-white/60">Ctrl K</kbd></>}
          </button>
          <NavList collapsed={collapsed} />
        </div>
        <Account collapsed={collapsed} />
      </aside>

      <header className="pn-sidebar md:hidden flex-shrink-0 h-14 pl-4 pr-2 flex items-center justify-between">
        {brand}
        <button onClick={openSearch} className="pn-icon-btn" aria-label="Buscar"><Search className="w-5 h-5" /></button>
      </header>

      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 md:hidden bg-black/60" onClick={() => setOpen(false)}>
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'tween', duration: 0.24 }}
              role="dialog"
              aria-modal="true"
              aria-label="Menú"
              className="card-liquid absolute! inset-x-0 bottom-0 max-h-[88dvh] flex flex-col gap-5 rounded-b-none! px-4 pt-3 pb-6 overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between pl-3">
                <span className="text-base font-semibold">Menú</span>
                <button onClick={() => setOpen(false)} className="pn-icon-btn" aria-label="Cerrar menú"><X className="w-5 h-5" /></button>
              </div>
              <NavList onNavigate={() => setOpen(false)} />
              <Account />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

const QUICK = ['/portal', '/portal/leads', '/portal/videos', '/portal/propuestas'].map((href) => NAV_ITEMS.find((i) => i.href === href)!);

/** Móvil: barra inferior con lo más usado y «Más» para el menú completo. */
export function PortalBottomNav() {
  const pathname = usePathname();
  const badges = useBadges();
  const tab = 'relative flex flex-col items-center justify-center gap-1 py-2 text-xs font-medium';
  return (
    <nav aria-label="Navegación rápida" className="pn-sidebar md:hidden flex-shrink-0 grid grid-cols-5" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
      {QUICK.map((item) => {
        const active = isActive(item, pathname);
        const n = item.badge ? badges[item.badge] : 0;
        const Icon = item.icon;
        return (
          <Link key={item.href} href={item.href} aria-current={active ? 'page' : undefined} className={cn(tab, active ? 'text-[var(--signal)]' : 'text-white/70')}>
            <span className="relative">
              <Icon className="w-5 h-5" aria-hidden="true" />
              {n > 0 && <span className="pn-count absolute -top-2 left-3">{n > 99 ? '99+' : n}</span>}
            </span>
            {item.label}
          </Link>
        );
      })}
      <button onClick={() => window.dispatchEvent(new Event(OPEN_MENU_EVENT))} className={cn(tab, 'text-white/70 cursor-pointer')} aria-label="Abrir menú completo">
        <Menu className="w-5 h-5" aria-hidden="true" />
        Más
      </button>
    </nav>
  );
}
