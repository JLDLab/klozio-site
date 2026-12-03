
// Palette unique : M23 « La table » (fond nuit, cartes blanches, bleu, miel, corail), injectée en variables CSS au
// démarrage, contrôlée par le selftest (A2). Remplace la palette crème / bleu / chocolat de M8 v2.
//
// Deux contextes, deux encres : un élément posé sur la nuit (fond d'app, blocs en verre) et un élément dans une carte
// blanche (`cardScope`). Les rôles (`roles`) prennent la bonne valeur selon le contexte, par simple héritage CSS :
// --fg, --muted, --line… valent la crème sur la nuit et l'encre dans une carte. Les composants n'écrivent que des rôles.
//
// Noms du brief M23 → noms du jeu : surface-ink = encre sur carte, fg / muted / faint (sur nuit) = night-fg,
// night-muted, night-faint ; « good » du brief (miel, ça passe) = mid ici ; le réflexe senior reste `good` = le bleu
// `accent` ; corail = bad. Le bleu d'action n'est jamais un texte sur la nuit (3,5:1) : les liens y prennent accent-link.
export const palette = {
  bg: '#0F1530', // fond d'app, nuit
  'bg-glow-1': 'rgba(47,91,255,0.5)', // halo haut gauche (bleu)
  'bg-glow-2': 'rgba(255,179,65,0.22)', // halo bas droit (miel), ordinateur
  'bg-glow-2-m': 'rgba(255,179,65,0.28)', // halo bas droit, mobile
  'night-fg': '#F4F1EA', // texte sur la nuit
  'night-muted': '#A7ABBF', // secondaire sur la nuit
  'night-faint': '#8B90A8', // tertiaire sur la nuit (5,7:1 : aucune restriction de taille)
  glass: 'rgba(255,255,255,0.06)', // bloc posé sur la nuit (remplace l'aplat chocolat)
  'glass-line': 'rgba(255,255,255,0.10)', // bordure d'un bloc en verre, filets sur la nuit
  'glass-strong': 'rgba(255,255,255,0.35)', // M23 lot B : contour d'un bouton secondaire sur la nuit (« Voir → »)
  'chip-on': 'rgba(255,255,255,0.16)', // M23 campagne compacte : fond du filtre actif (texte blanc 700, bordure accent-link)
  'mid-glass': 'rgba(255,179,65,0.16)', 'mid-glass-line': 'rgba(255,179,65,0.35)', // M23 lot B : pastille « Série » (miel sur verre)
  deck: '#DDE3FF', // M23 lot B : la seconde carte du paquet, derrière le héros (décor, sans texte)
  surface: '#FFFFFF', // carte de jeu
  'surface-ink': '#14172B', // texte sur carte
  'surface-muted': '#5C6180', // secondaire sur carte
  'surface-faint': '#6B7090', // tertiaire sur carte
  'surface-line': 'rgba(20,23,43,0.12)', // filets et bordures discrètes dans une carte
  'cell-mid': '#EEF0F6', // aplat secondaire dans une carte (puces, tableau manager 50–69 %)
  accent: '#2F5BFF', // bleu : l'action principale et le réflexe senior
  'accent-ink': '#FFFFFF', // texte sur bleu
  'accent-soft': '#EDF1FF', // fond de l'option « réflexe senior »
  'accent-soft-ink': '#1F3FBF', // texte bleu sur accent-soft
  'accent-link': '#7FA0FF', // lien et texte bleu sur la nuit
  good: '#2F5BFF', // réflexe senior = bleu
  mid: '#FFB341', // ça passe (miel) : aplat sous l'encre, bordure, jamais texte sur carte
  'mid-soft': '#FFF5E3', // fond de l'option « ça passe »
  bad: '#FF6B4A', // faute (corail) : aplat sur la nuit, sous l'encre
  'bad-soft': '#FFE0D6', // faute dans une carte : fond…
  'bad-ink': '#B8321A', // … et son texte
  hot: '#FF6B4A', // jauge : chaud
  cold: '#7FA0FF', // jauge : froid
  'delta-up': '#EDF1FF', // M18 : fond du delta de température, montée
  'delta-down': '#FFE0D6', // M18 : fond du delta de température, baisse
};

// Rôles : variables CSS dont la valeur dépend du contexte. Chaque valeur est un nom de la palette.
export const roles = {
  night: {
    fg: 'night-fg', muted: 'night-muted', faint: 'night-faint', line: 'glass-line', 'line-strong': 'night-fg',
    'on-fg': 'bg', 'surface-2': 'glass', link: 'accent-link', 'bad-bg': 'bad', 'bad-on': 'surface-ink', ground: 'bg',
  },
  card: {
    fg: 'surface-ink', muted: 'surface-muted', faint: 'surface-faint', line: 'surface-line', 'line-strong': 'surface-muted',
    'on-fg': 'surface', 'surface-2': 'cell-mid', link: 'accent', 'bad-bg': 'bad-soft', 'bad-on': 'bad-ink', ground: 'surface',
  },
};

// Éléments à fond blanc : ils (et tout ce qu'ils contiennent) prennent l'encre de carte.
export const cardScope = ['.card', '.opt', '.dg-opt', '.deal-card', '.dk-card', '.switch', '.code-input', '.toast', '.seg.now', '.dk-chip'];

// Pages de lecture longue (/cgv, /confidentialite, /code) et /offres jusqu'au lot D : papier clair, même accent.
// Proposition M23 lot A, en attente de validation.
export const paper = {
  bg: '#F6F5F2', surface: '#FFFFFF', 'surface-2': '#ECEAE4', line: '#DEDAD2', fg: '#15110F', muted: '#5A544C',
  accent: '#2F5BFF', 'accent-ink': '#FFFFFF', mid: '#FFB341', 'delta-down': '#FFE0D6', 'bad-ink': '#B8321A',
};

// Valeur d'un nom (rôle, palette, ou couleur d'édition passée dans `extra`) dans un contexte.
export function color(name, ctx = 'night', extra = {}) {
  const v = extra[name] ?? (name === 'skill-ink' ? 'var(--accent-ink)' : roles[ctx]?.[name] ? `var(--${roles[ctx][name]})` : palette[name]);
  if (v === undefined) throw new Error(`couleur inconnue : ${name}`);
  const m = /^var\(--(.+)\)$/.exec(v);
  return m ? color(m[1], ctx, extra) : v;
}

// pairRatio (contraste d'une paire dans son contexte) : src/ui/contrast.js, hors du chemin de démarrage.

// M22 : formes, ombres et mouvement, centralisés ici comme les couleurs. Injectés en variables CSS par themeCss :
// --r-*, --shadow-*, --ease*, --dur-*. M23 : rayons du brief (carte 20, option 12, bouton 14–16, pastille 999).
export const shape = {
  'r-xs': '4px', // barres fines
  'r-s': '7px', // pastilles d'étape
  'r-m': '8px', // bandeau, tampon
  'r-ml': '10px', // onglets, lignes de classement
  'r-l': '12px', // options, champs
  'r-xl': '14px', // boutons
  'r-2xl': '16px', // bouton principal, cartes ordinateur
  'r-3xl': '20px', // cartes de jeu, bandeau du débrief
  'r-pill': '999px', // pastilles, jauges
  'r-round': '50%', // ronds
};
// Ombres : jamais de noir pur, la nuit la plus sombre (#050714) à la place.
export const shadow = {
  'shadow-card': '0 30px 60px rgba(5,7,20,0.45), 0 0 0 1px rgba(255,255,255,0.06)', // carte blanche sur la nuit
  'shadow-opt': '0 1px 2px rgba(20,23,43,0.08)', // option au repos
  'shadow-senior': '0 0 0 4px rgba(47,91,255,0.12)', // halo du réflexe senior
  'shadow-cta': '0 14px 34px rgba(47,91,255,0.45)', // bouton principal
  'shadow-marker': '0 1px 3px rgba(5,7,20,0.5)', // repère de la jauge
  'shadow-float': '0 6px 20px rgba(5,7,20,0.4)', // toast
};
export const motion = {
  ease: 'cubic-bezier(0.32, 0.72, 0, 1)', // M22 : courbe des nouvelles animations (héros), 120 à 300 ms par étape
  'ease-splash-out': 'cubic-bezier(.22,1,.36,1)', // écran d'ouverture (M8 v2)
  'ease-splash-inout': 'cubic-bezier(.65,0,.35,1)',
  'ease-splash-pop': 'cubic-bezier(.34,1.4,.64,1)',
  'dur-switch': '150ms', // interrupteur des options
  'dur-toast': '200ms', // toast
  'dur-boot': '250ms', // fondu de l'écran de démarrage (index.html)
};

// Notes et verdicts en aplat : fond et texte. Senior : bleu, texte blanc ; passe : miel, encre ; faute : corail et
// encre sur la nuit, corail clair et rouge brique dans une carte (rôles bad-bg / bad-on).
export const gradeInk = { good: 'accent-ink', mid: 'surface-ink', 'bad-bg': 'bad-on' };

// Paires texte / fond réellement affichées, vérifiées à 4,5:1 : [texte, fond, contexte].
export const textPairs = [
  ['fg', 'ground', 'night'], ['muted', 'ground', 'night'], ['faint', 'ground', 'night'], ['link', 'ground', 'night'],
  ['fg', 'surface-2', 'night'], ['muted', 'surface-2', 'night'], ['faint', 'surface-2', 'night'], ['link', 'surface-2', 'night'], // verre
  ['mid', 'ground', 'night'], ['bad', 'ground', 'night'], // miel et corail en texte sur la nuit (série, prix)
  ['surface', 'chip-on', 'night'], // M23 campagne compacte : filtre actif, texte blanc sur verre clair
  ['mid', 'mid-glass', 'night'], ['accent', 'ground', 'card'], // M23 lot B : « Série 3 j » ; en-tête bleu de la carte du héros
  ['on-fg', 'fg', 'night'], ['on-fg', 'fg', 'card'], // aplat plein (FR / EN actif, onglet actif)
  ['fg', 'ground', 'card'], ['muted', 'ground', 'card'], ['faint', 'ground', 'card'], ['link', 'ground', 'card'],
  ['fg', 'surface-2', 'card'], ['muted', 'surface-2', 'card'],
  ['accent-ink', 'accent', 'night'], // bouton principal
  ['surface-ink', 'accent-soft', 'card'], ['accent-soft-ink', 'accent-soft', 'card'], // option « réflexe senior »
  ['surface-ink', 'mid-soft', 'card'], // option « ça passe »
  ...Object.entries(gradeInk).flatMap(([bg, ink]) => [[ink, bg, 'night'], [ink, bg, 'card']]), // pastilles de note
  ['surface-ink', 'delta-up', 'night'], ['accent-soft-ink', 'delta-up', 'night'], ['bad-ink', 'delta-down', 'night'], // M18 : delta
];

// A11, A13 : éléments graphiques visibles sur leur fond (≥ 3:1). Bordure d'un élément interactif, jauge, accent.
export const gaugeStops = ['cold', 'hot'];
export const graphicPairs = [
  ['line-strong', 'ground', 'night'], ['line-strong', 'ground', 'card'],
  ['accent', 'ground', 'night'], ['accent', 'ground', 'card'], // la bordure miel de « ça passe » est décorative : la pastille écrite porte la note
  ['cold', 'ground', 'night'], ['hot', 'ground', 'night'], ['surface', 'ground', 'night'],
];

// Couleurs propres à une édition. Depuis M8 v2, une seule palette : les étapes faites (aplats) prennent le bleu ; le
// nom d'une étape écrit en couleur prend le rôle `link` (bleu lisible sur la nuit comme sur la carte).
export function editionTones(edition) {
  const out = { sig: 'var(--accent)' };
  for (const s of edition.stages) out[`stage-${s.key}`] = 'var(--accent)';
  return out;
}

// Paires d'une édition : texte sur l'aplat d'étape (bleu).
export function editionPairs(edition) {
  return edition.stages.map((s) => ['skill-ink', `stage-${s.key}`]);
}
export const skillInk = 'accent-ink';

const vars = (o) => Object.entries(o).map(([k, v]) => `--${k}:${v}`).join(';');
const roleVars = (ctx) => vars(Object.fromEntries(Object.entries(roles[ctx]).map(([k, v]) => [k, `var(--${v})`])));

export function themeCss(edition) {
  const root = vars({ ...palette, ...(edition ? editionTones(edition) : {}), 'skill-ink': 'var(--accent-ink)', ...shape, ...shadow, ...motion });
  // Fond nuit et ses deux halos, fixés à la fenêtre : les bandeaux collés le reprennent (background:var(--night)) et
  // se fondent dans le fond. « dark » : la page gère le sombre, le navigateur ne l'assombrit pas lui-même.
  const night = (w1, w2, g2) => `--night:radial-gradient(${w1},var(--bg-glow-1),transparent 70%) fixed,radial-gradient(${w2},${g2},transparent 70%) fixed,var(--bg)`;
  return `:root{${root};${roleVars('night')};${night('520px 420px at 10% -10%', '420px 360px at 110% 95%', 'var(--bg-glow-2-m)')};color-scheme:dark}`
    + `@media (min-width:1024px){:root{${night('900px 600px at 0% -10%', '700px 500px at 100% 100%', 'var(--bg-glow-2)')}}}`
    + `:is(${cardScope.join(',')}){${roleVars('card')};color:var(--fg)}`; // la couleur héritée est déjà calculée : on la repose
}
