import { preload } from 'react-dom';

// Mismos archivos que ya usa la hoja de estilos: webpack les da la misma dirección, así que no se descargan dos veces
const FONTS = [
  new URL('@fontsource-variable/unbounded/files/unbounded-latin-wght-normal.woff2', import.meta.url),
  new URL('@fontsource-variable/inter/files/inter-latin-wght-normal.woff2', import.meta.url),
];

/** Pide ya las dos fuentes de la primera pantalla, para que el titular no cambie de forma al cargar. */
export default function PreloadFonts() {
  FONTS.forEach((f) => preload(f.pathname, { as: 'font', type: 'font/woff2', crossOrigin: 'anonymous' }));
  return null;
}
