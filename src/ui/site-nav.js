// entete-preuve — l'en-tête commun du jeu, de /equipe, de /offres (et sa confirmation) et des pages de lecture (code/,
// CGV, confidentialité, mentions). Sur ordinateur : « Les N deals » en lien simple, « Pour ton équipe » en pastille de
// verre précédée d'un point miel, « Offres » en pastille bleue pleine, « J'ai un code » en pastille contour avec une
// clé, FR | EN en contrôle segmenté (langue active en blanc plein, texte encre). Sur mobile : « Offres », la clé seule
// et la langue vers laquelle basculer.
//
// Pastilles de 40 px ; chaque cible est agrandie à 44 px au moins par un ::before (rien ne bouge à l'écran). Une
// seule feuille, pour la nuit (jeu, /offres, /equipe) et le papier clair (pages de lecture) : `tone` ne change que
// les couleurs. Le balisage vient de ui/hero.js (siteNav), le même au build et en jeu.
import { config } from '../config.js';
import { palette, paper } from './tokens.js';

export const NAV_PILL_PX = 40; // hauteur visible des pastilles
export const NAV_TARGET_PX = 44; // cible minimale (::before)

// Clé (contour, couleur du texte) : « J'ai un code ».
export const KEY_ICON = Object.freeze({ circle: { cx: '8', cy: '16', r: '4.5' }, d: 'M11.2 12.8 21 3M17 7l2.5 2.5M19.5 4.5l2 2' });

const TONES = {
  night: {
    fg: palette['night-fg'], muted: palette['night-muted'], glass: palette.glass, line: palette['glass-line'], edge: palette['glass-strong'],
    hover: palette['chip-on'], on: palette.surface, onInk: palette['surface-ink'], focus: palette['accent-link'],
  },
  paper: {
    fg: paper.fg, muted: paper.muted, glass: 'rgba(21,17,15,0.05)', line: 'rgba(21,17,15,0.12)', edge: 'rgba(21,17,15,0.35)',
    hover: 'rgba(21,17,15,0.09)', on: paper.surface, onInk: paper.fg, focus: paper.accent,
  },
};

// Feuille de l'en-tête. `min` : largeur à partir de laquelle la navigation complète s'affiche (jeu : 1024 px ; pages du
// site : 900 px) ; `tone` : « night » ou « paper » ; `narrowOne` : sous cette largeur, seule la langue vers laquelle
// basculer reste (jeu : 500 px, place du wordmark, de la série et des pastilles à 360 px).
export function navCss({ min, tone = 'night', narrowOne = min } = {}) {
  const c = TONES[tone];
  const pill = `height:${NAV_PILL_PX}px;border-radius:999px;display:inline-flex;align-items:center;gap:8px;white-space:nowrap;text-decoration:none;font:700 14px/1 var(--body)`;
  const grow = (NAV_TARGET_PX - NAV_PILL_PX) / 2;
  return `.snav{display:flex;align-items:center;gap:8px;margin-left:auto}`
    + `.snav a,.snav button{position:relative;-webkit-tap-highlight-color:transparent}`
    + `.snav :is(a,button)::before{content:"";position:absolute;inset:-${grow}px -${grow / 2}px}` // cible de 44 px
    + `.snav :is(a,button):focus-visible{outline:3px solid ${c.focus};outline-offset:2px}`
    + `.snav-deals{min-height:${NAV_TARGET_PX}px;align-items:center;padding:0 6px;color:${c.fg};font:700 14px/1 var(--body);text-decoration:none;white-space:nowrap}`
    + `.snav-deals:hover{text-decoration:underline;text-underline-offset:5px;text-decoration-thickness:2px}`
    + `.snav-team{${pill};padding:0 16px 0 14px;color:${c.fg};background:${c.glass};border:1px solid ${c.line};-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}`
    + `.snav-team:hover{background:${c.hover};border-color:${c.edge}}`
    + `.snav-dot{flex:none;width:8px;height:8px;border-radius:50%;background:${palette.mid}}`
    + `.snav-offers{${pill};padding:0 16px;color:${palette['accent-ink']};background:${palette.accent};border:0}`
    + `.snav-offers:hover{background:color-mix(in srgb,${palette.accent} 86%,#000)}`
    + `.snav-offers[aria-current],.snav-team[aria-current],.snav-code[aria-current]{box-shadow:0 0 0 2px ${c.focus}}`
    + `.snav-deals,.snav-team{display:none}` // mobile : « Pour ton équipe » reste dans le bandeau bas
    + `.snav-code{${pill};justify-content:center;width:${NAV_PILL_PX}px;padding:0;color:${c.fg};background:none;border:1.5px solid ${c.edge}}`
    + `.snav-code:hover{background:${c.hover}}`
    + `.snav-code svg{flex:none;width:18px;height:18px}`
    + `.snav-code .snav-label{display:none}`
    + `.snav-lang{height:${NAV_PILL_PX}px;display:inline-flex;align-items:stretch;padding:0;border-radius:999px;background:${c.glass};border:1px solid ${c.line}}`
    + `.snav-lang :is(a,button,span){min-width:${NAV_TARGET_PX}px;display:inline-flex;align-items:center;justify-content:center;margin:0;padding:3px;border:0;border-radius:999px;`
    + `background:none;background-clip:content-box;color:${c.muted};font:700 12px/1 var(--body);letter-spacing:.08em;text-decoration:none}`
    + `.snav-lang :is(a,button):hover{color:${c.fg}}`
    + `.snav-lang :is([aria-pressed="true"],[aria-current]){background-color:${c.on};color:${c.onInk};cursor:default}`
    + `@media (max-width:${narrowOne - 1}px){.snav-lang{background:none;border:0}.snav-lang :is([aria-pressed="true"],[aria-current]){display:none}.snav-lang :is(a,button){color:${c.fg}}}`
    + `@media (min-width:${min}px){.snav{gap:12px}.snav-deals,.snav-team{display:inline-flex}.snav-deals{margin-right:6px}`
    + `.snav-code{width:auto;padding:0 16px 0 13px}.snav-code .snav-label{display:inline}}`;
}

// Le jeu : navigation complète à partir de config.ui.desktopMinPx ; sous 500 px, la seule langue vers laquelle basculer
// (M23 contact : wordmark de 136 px, série, « Offres » et la clé à 360 px). Posée avec les variables du thème
// (ui/theme.js en jeu, style#tokens au build).
export const gameNavCss = () => navCss({ min: config.ui.desktopMinPx, narrowOne: 500 });
