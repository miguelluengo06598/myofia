'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Play } from 'lucide-react';
import { UTM_KEYS } from '@/lib/analisis/attribution';

/** Lleva a /demo sin perder la campaña. El sector y los servicios ya marcados los lee la demo de esta misma pestaña. */
export default function DemoLink() {
  const [href, setHref] = useState('/demo');
  useEffect(() => {
    const here = new URLSearchParams(window.location.search);
    const keep = new URLSearchParams();
    UTM_KEYS.forEach((k) => { const v = here.get(k); if (v) keep.set(k, v); });
    if (keep.size) setHref(`/demo?${keep}`);
  }, []);
  return <Link href={href} className="btn-main az-try"><Play className="w-4 h-4 shrink-0 fill-current" aria-hidden="true" /> Probar la demo interactiva</Link>;
}
