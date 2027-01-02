import type { NextConfig } from 'next';

// Bucket público de R2 con los vídeos de la propuesta (content/propuesta.html → MEDIA_BASE)
// Next en modo desarrollo necesita eval (recarga en caliente); en producción nunca se permite
const DEV_EVAL = process.env.NODE_ENV === 'production' ? '' : " 'unsafe-eval'";
// Solo el proyecto Supabase de esta web (no cualquier *.supabase.co)
const SUPABASE_ORIGIN = (() => {
  try { return new URL(process.env.NEXT_PUBLIC_SUPABASE_URL || '').origin; } catch { return 'https://*.supabase.co'; }
})();
// Comprobación anti-bots del chat de /demo: solo se permite si está configurada
const TURNSTILE = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ? ' https://challenges.cloudflare.com' : '';
// Google Analytics de Myofia (el ID es público). Solo en la web publicada: las pruebas no ensucian las visitas
const GA = (process.env.NEXT_PUBLIC_GA_ID || (process.env.VERCEL_ENV === 'production' ? 'G-QMEWRTH2E1' : '')).trim();
const PROPOSAL_MEDIA_ORIGIN = 'https://pub-4a8b7991c2bb4b969b73e4e63ed1fa1b.r2.dev';

const nextConfig: NextConfig = {
  // Acepta META_PIXEL_ID (sin prefijo) como alternativa: se incrusta en el navegador al compilar.
  env: {
    NEXT_PUBLIC_GA_ID: GA,
    NEXT_PUBLIC_META_PIXEL_ID: (process.env.NEXT_PUBLIC_META_PIXEL_ID || process.env.META_PIXEL_ID || '').trim(),
  },
  devIndicators: false,
  poweredByHeader: false,
  experimental: {
    optimizePackageImports: [
      'lucide-react',
      'framer-motion',
      '@supabase/supabase-js',
    ],
  },
  // La web no usa el optimizador de imágenes: sin dominios remotos permitidos (evita que se use como proxy)
  images: {
    remotePatterns: [],
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  reactStrictMode: false,
  productionBrowserSourceMaps: false,
  output: 'standalone',
  // /propuesta lee content/propuesta.html al servirla (fuera de /public para que no sea accesible sin clave)
  outputFileTracingIncludes: {
    '/propuesta': ['./content/propuesta.html'],
  },
  ...(process.env.NODE_ENV === 'production' && {
    compiler: {
      removeConsole: {
        exclude: ['error'],
      },
    },
  }),
  async headers() {
    const securityHeaders = [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
      { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
      { key: 'X-DNS-Prefetch-Control', value: 'on' },
      { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
      { key: 'Cross-Origin-Resource-Policy', value: 'same-site' },
      { key: 'X-Permitted-Cross-Domain-Policies', value: 'none' },
      // Next.js inline scripts require 'unsafe-inline'; this still blocks external script injection.
      // connect-src must allow the Supabase project directly: the browser client (src/lib/supabase.ts)
      // is initialized with NEXT_PUBLIC_SUPABASE_URL and calls it cross-origin (auth, REST, storage,
      // realtime) — without this, every supabase-js call (signUp, signInWithPassword, etc.) is silently
      // blocked by the browser itself and surfaces as a generic "Failed to fetch".
      {
        key: 'Content-Security-Policy',
        value: [
          "default-src 'self'",
          `script-src 'self' 'unsafe-inline'${DEV_EVAL} https://connect.facebook.net${GA ? ' https://www.googletagmanager.com' : ''}${TURNSTILE}`,
          "style-src 'self' 'unsafe-inline'",
          "img-src 'self' data: blob: https:",
          "font-src 'self' data:",
          "media-src 'self' https://pub-e87160a916994231bb484c99e8e7ef01.r2.dev",
          `connect-src 'self' ${SUPABASE_ORIGIN} ${SUPABASE_ORIGIN.replace('https://', 'wss://')} https://www.facebook.com https://connect.facebook.net${GA ? ' https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com' : ''}`,
          `frame-src 'self'${TURNSTILE}`,
          "object-src 'none'",
          "base-uri 'self'",
          "form-action 'self'",
          "frame-ancestors 'none'",
          "upgrade-insecure-requests",
        ].join('; '),
      },
    ];

    // La propuesta privada usa Google Fonts y los vídeos del bucket R2 de Myofia.
    const proposalCsp = [
      "default-src 'self'",
      `script-src 'self' 'unsafe-inline'${DEV_EVAL}`,
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "img-src 'self' data: https:",
      "font-src 'self' data: https://fonts.gstatic.com",
      `media-src 'self' ${PROPOSAL_MEDIA_ORIGIN}`,
      "connect-src 'self'",
      "frame-src 'none'",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
      "upgrade-insecure-requests",
    ].join('; ');

    return [
      {
        source: '/(.*)',
        headers: securityHeaders,
      },
      // Datos de clientes: ni se guardan en cachés ni se indexan
      ...['/api/:path*', '/portal/:path*', '/portal', '/auth/:path*', '/propuesta'].map((source) => ({
        source,
        headers: [
          { key: 'Cache-Control', value: 'private, no-store' },
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
        ],
      })),
      { source: '/media/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=604800, stale-while-revalidate=2592000' }] },
      {
        source: '/propuesta',
        headers: [{ key: 'Content-Security-Policy', value: proposalCsp }],
      },
    ];
  },
};

export default nextConfig;
