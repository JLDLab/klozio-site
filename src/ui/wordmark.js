// M23 contact : le wordmark se dimensionne par la hauteur de ses lettres, pas par sa boîte. Mesures du dessin
// (public/brand/klozio_wordmark_*.svg, viewBox 475 × 156, mesuré dans Chrome par getBBox) : les capitales K, L, I vont
// de y = 67,2 à y = 150 (82,8 unités) ; l'encre (O et Z compris) tient dans x 23 → 456, y 66 → 151. Le reste de la boîte
// est vide : des marges négatives le retirent, l'en-tête ne grandit que de la hauteur des lettres.
export const WORDMARK = Object.freeze({ box: [475, 156], cap: [67.2, 150], ink: [23, 66, 456, 151] });
export const WORDMARK_LETTERS = Object.freeze({ mobile: 26, desktop: 34 }); // px de hauteur de lettre

const r1 = (n) => Math.round(n * 10) / 10;

// Hauteur de l'image et marges pour des lettres de `px` pixels.
export function wordmarkBox(px, g = WORDMARK) {
  const s = px / (g.cap[1] - g.cap[0]); // px par unité
  const [x0, y0, x1, y1] = g.ink;
  return { height: r1(g.box[1] * s), top: r1(y0 * s), right: r1((g.box[0] - x1) * s), bottom: r1((g.box[1] - y1) * s), left: r1(x0 * s) };
}

// Règle CSS : `sel{height:…;margin:…}` (width:auto, display:block ajoutés avec `base`).
export function wordmarkCss(sel, px, { base = true } = {}) {
  const b = wordmarkBox(px);
  return `${sel}{${base ? 'display:block;width:auto;' : ''}height:${b.height}px;margin:-${b.top}px -${b.right}px -${b.bottom}px -${b.left}px}`;
}
