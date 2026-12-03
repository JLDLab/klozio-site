import { color, palette } from './tokens.js';

// Contraste WCAG entre deux couleurs : #rrggbb, ou rgba(r,g,b,a) aplatie sur la couleur qui est dessous (M23 : verre
// sur la nuit, filets translucides).
const channel = (c) => {
  const v = c / 255;
  return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};

const rgb = (c) => {
  if (c.startsWith('#')) { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 1]; }
  const m = c.match(/rgba?\(([^)]+)\)/);
  if (!m) throw new Error(`couleur illisible : ${c}`);
  const [r, g, b, a = 1] = m[1].split(',').map(Number);
  return [r, g, b, a];
};

// Couleur opaque #rrggbb : `c` posée sur `under` (opaque).
export function flat(c, under = '#000000') {
  const [r, g, b, a] = rgb(c);
  if (a >= 1) return c.startsWith('#') ? c : `#${[r, g, b].map((x) => x.toString(16).padStart(2, '0')).join('')}`;
  const [R, G, B] = rgb(flat(under));
  return `#${[[r, R], [g, G], [b, B]].map(([x, y]) => Math.round(x * a + y * (1 - a)).toString(16).padStart(2, '0')).join('')}`;
}

export function luminance(hex) {
  const [r, g, b] = rgb(hex);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

// `under` : la couleur sous les deux (pour les couleurs translucides).
export function contrast(a, b, under = '#000000') {
  const back = flat(b, under);
  const [hi, lo] = [luminance(flat(a, back)), luminance(back)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// Contraste d'une paire de rôles dans son contexte (M23) : les translucides sont aplaties sur la nuit ou sur la carte.
// Ici et non dans tokens.js : le jeu n'en a pas besoin au démarrage (un module de moins sur le chemin critique).
export function pairRatio(fg, bg, ctx = 'night', extra = {}) {
  return contrast(color(fg, ctx, extra), color(bg, ctx, extra), ctx === 'card' ? palette.surface : palette.bg);
}
