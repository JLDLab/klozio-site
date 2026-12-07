// M22 — héros de l'accueil, « le jeu qui joue » : une vraie étape d'un deal gratuit (config.content.hero), sa question
// et ses trois options, exactement comme dans le jeu. Une boucle sans son la rejoue : lecture, toucher sur l'option
// « ça passe », verdict miel sous la carte, bonne option en bleu, température qui monte de la vraie valeur du jeu,
// puis fondu et reprise. Un clic sur une option arrête la boucle et lance ce deal, l'option prise en compte.
//
// Le balisage est une chaîne, la même au build (index.html et en/index.html, lisibles sans JavaScript) et en jeu :
// le premier écran publié et celui que dessine le jeu sont identiques. La boucle ne démarre que si html.js, ne lit ni
// n'écrit la sauvegarde, et n'envoie aucun événement de mesure (le deal_start part de l'écran de partie, au clic).
import { config } from '../config.js';
import { contactLine } from '../content/contact.js';
import { countTo } from './feel.js';
import { KEY_ICON } from './site-nav.js';

const typo = (s) => String(s).replace(/ »/g, ' »');
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const esc = (s) => typo(s).replace(/[&<>"]/g, (c) => ESC[c]);

// Arbre neutre : n('tag.classe', { attributs }, ...enfants). Rendu en chaîne au build (toHtml), en nœuds en jeu (toDom,
// avec dom.js h) : le même balisage des deux côtés.
const n = (spec, attrs = {}, ...children) => ({ spec, attrs, children: children.flat().filter((c) => c !== null && c !== undefined && c !== false) });
export function toHtml(node) {
  if (typeof node !== 'object') return esc(node);
  const [tag, ...classes] = node.spec.split('.');
  const attrs = { ...(classes.length ? { class: classes.join(' ') } : {}), ...node.attrs };
  const list = Object.entries(attrs).filter(([, v]) => v !== null && v !== undefined && v !== false)
    .map(([k, v]) => (v === true ? ` ${k}` : ` ${k}="${esc(v)}"`)).join('');
  return `<${tag}${list}>${node.children.map(toHtml).join('')}</${tag}>`;
}
export const toDom = (node, h) => (typeof node !== 'object' ? String(node) : h(node.spec, node.attrs, ...node.children.map((c) => toDom(c, h))));

// Option « ça passe » rejouée par la boucle, bonne option, et variation réelle de température (config.deal).
export function heroPlan(data, cfg = config) {
  const grades = data.options.map((o) => o.grade);
  const pick = grades.indexOf(1);
  const best = grades.indexOf(Math.max(...cfg.deal.grades));
  const option = data.options[pick];
  const raw = cfg.deal.startTemp + cfg.deal.delta[option.grade] + (option.event?.temp ?? 0);
  const to = Math.min(cfg.deal.maxTemp, Math.max(cfg.deal.minTemp, raw));
  return { pick, best, from: cfg.deal.startTemp, to, delta: to - cfg.deal.startTemp };
}

// La carte du héros (M23 : « La table »). `t` : les textes de la langue (texts en jeu, textsFor au build). `money` : la
// valeur du deal mise en forme ; `note` : la mention sous les options (exemple, deal du jour, deal suivant).
export function heroCard(data, t, { money = '', note = null, cfg = config } = {}) {
  const ui = t.ui;
  const head = [data.title, money, ui.heroStep(data.step + 1, data.steps)].filter(Boolean).join(' · ');
  return n('section.card.hero', { 'aria-label': ui.heroAria, 'data-hero': data.id },
    n('div.hero-top', {}, n('span.hero-head', {}, head),
      n('span.hero-temp', {}, n('span.sr-only', {}, ui.temperature), n('b.mono.hero-num', {}, String(cfg.deal.startTemp)), n('span.delta.up.hero-delta', { 'aria-hidden': 'true' }))),
    n('p.hero-ctx', {}, data.context),
    n('h2.hero-ask', { id: 'hero-ask' }, data.question),
    n('div.opts.hero-opts', { role: 'group', 'aria-labelledby': 'hero-ask' }, data.options.map((o, i) => n('button.opt.hero-opt', {
      type: 'button', 'data-i': String(i), // M23 : nom accessible = texte visible (Lighthouse)
    }, n('span.num', {}, String(i + 1)), n('span.txt', {}, o.text)))),
    n('div.hero-verdict', { 'aria-live': 'polite' }),
    n('p.hero-note', {}, note ?? ui.heroExample));
}

// Adresse de /equipe (M23 lot C) dans la langue : equipe/ en français, en/team/ en anglais.
export const teamPath = (lang, cfg = config) => (lang === cfg.i18n.default ? 'equipe/' : `${lang}/team/`);
export const offersPath = (lang, cfg = config) => `${lang === cfg.i18n.default ? '' : `${lang}/`}offres/`;

// M23 retouches mobiles : « Tout KLOZIO · 200 situations · 99 € » sous le bouton principal (mobile), vers offres/.
export const allLine = (ui, all, cfg = config) => ui.homeAllLine(all, ui.price(cfg.offers.all));

// « J'ai un code » : le jeu ouvre l'écran de saisie (?code= vide, src/main.js) ; un vrai lien, aussi sans JavaScript.
export const codeHref = (lang, cfg = config) => (lang === cfg.i18n.default ? `?${cfg.pwa.codeParam}=` : `?${cfg.i18n.param}=${lang}&${cfg.pwa.codeParam}=`);

const keyIcon = () => n('svg', { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true', focusable: 'false' },
  n('circle', KEY_ICON.circle), n('path', { d: KEY_ICON.d }));

// entete-preuve — la navigation de l'en-tête (feuille : ui/site-nav.js), la même sur le jeu et sur les pages du site.
// `href` : { deals, team, offers, code } (deals absent : pas de lien « Les N deals ») ; `current` : la page en cours
// (« team », « offers », « code ») ; `langs` : [{ lang, href }] (pages du site : liens) ou rien (jeu : boutons) ;
// `offers: false` : pas d'offres (app Play).
export function siteNav(t, { lang, href, all = 0, current = null, langs = null, offers = true, cfg = config }) {
  const ui = t.ui;
  const names = { fr: ui.langFr, en: ui.langEn };
  const here = (k) => (current === k ? 'page' : null);
  return n('nav.snav', { 'aria-label': cfg.brand.name },
    all && href.deals ? n('a.snav-deals', { href: href.deals }, ui.navDeals(all)) : null,
    n('a.snav-team', { href: href.team, 'aria-current': here('team') }, n('span.snav-dot', { 'aria-hidden': 'true' }), ui.navTeam),
    offers ? n('a.snav-offers', { href: href.offers, 'aria-current': here('offers') }, ui.navOffers) : null,
    n('a.snav-code', { href: href.code, 'aria-label': ui.codeButton, 'aria-current': here('code') }, keyIcon(), n('span.snav-label', {}, ui.codeButton)),
    n('div.snav-lang', { role: 'group', 'aria-label': ui.langTitle }, cfg.i18n.langs.map((l) => {
      if (!langs) return n('button', { type: 'button', lang: l, 'data-lang': l, 'aria-pressed': String(l === lang), title: names[l] }, l.toUpperCase());
      const to = langs.find((x) => x.lang === l);
      return l === lang ? n('span', { lang: l, 'aria-current': 'true', title: names[l] }, l.toUpperCase())
        : n('a', { href: to.href, lang: l, hreflang: l, title: names[l] }, l.toUpperCase());
    })));
}

// entete-preuve — sous « Jouer le deal du jour » : l'auteur (photo ronde de 28 px), puis les chiffres du catalogue de
// la langue en mono (`proof` : { situations, decisions, answers }, déjà mis en forme ; absent : la ligne seule).
// Ligne des chiffres : chaque chiffre et son mot insécables, la coupure tombe après « · » (jamais un point en début de
// ligne sur mobile).
export const proofLine = (ui, p) => (p ? ui.proofNums(p.situations, p.decisions, p.answers).split(' · ').map((x) => x.replace(/ /g, ' ')).join(' · ') : '');

export function proofBlock(t, proof, cfg = config) {
  const ui = t.ui;
  return n('div.home-proof', {},
    n('p.home-by', {}, n('img', { src: cfg.brand.authorPhoto, alt: '', width: '28', height: '28', decoding: 'async' }), n('span', {}, ui.proofBy(cfg.brand.author))),
    n('p.home-nums.mono', {}, proofLine(ui, proof)));
}

// Le premier écran de l'accueil (M23 lot B), le même en première visite et ensuite, au build (index.html, lisible sans
// JavaScript) et en jeu : en-tête (wordmark, navigation, série, FR | EN), titre, carte du héros sur son paquet, bouton
// principal, ligne des chiffres, preuve (entete-preuve), bandeau « Head of Sales ? ». `all` : nombre de deals du
// catalogue (lien « Les N deals », absent sans ce chiffre) ; `meta` : la ligne sous le bouton ; `proof` : chiffres.
export function heroPage(data, t, { lang = config.i18n.default, all = 0, meta = '', proof = null, money = '', note = null, play = null, cfg = config } = {}) {
  const ui = t.ui;
  return n('div.home-first', {},
    n('header.home-head', {},
      n('div.home-logo', {}, n('img', { src: cfg.brand.wordmark, alt: cfg.brand.name, width: '475', height: '156' })),
      n('div.home-tools', {}, n('span.streak-slot'),
        siteNav(t, { lang, all, cfg, href: { deals: '#campagne', team: teamPath(lang, cfg), offers: offersPath(lang, cfg), code: codeHref(lang, cfg) } }))),
    n('div.home-hero', {},
      n('div.home-copy', {}, n('h1.home-title', {}, ui.homeTitle), n('p.home-sub', {}, ui.homeSub)),
      n('div.hero-deck', {}, data ? heroCard(data, t, { money, note, cfg }) : n('section.card.hero.pending', { 'aria-busy': 'true' }, n('p.muted', {}, ui.dealsLoading))),
      n('div.home-act', {},
        n('button.cta.hero-play', { type: 'button' }, play ?? ui.dailyPlay),
        n('div.streak-slot-m'), // entete-preuve : la série sous le bouton sous 430 px (l'en-tête n'a plus la place)
        n('p.home-meta', {}, meta),
        proofBlock(t, proof, cfg),
        all ? n('a.home-all-line', { href: offersPath(lang, cfg) }, allLine(ui, all, cfg)) : null, // M23 retouches mobiles
        n('div.home-status'))),
    n('aside.home-banner', {},
      n('div', {}, n('span.home-banner-kicker', {}, ui.bannerKicker), n('b', {}, ui.bannerText)),
      n('a.home-banner-link', { href: teamPath(lang, cfg) }, ui.bannerLink, n('span.sr-only', {}, ` · ${ui.bannerLinkHint}`))));
}

// Moments de la boucle, en ms depuis son début (config.hero) ; « out » : fondu, puis reprise à loopMs.
export function heroTimeline(cfg = config) {
  const x = cfg.hero;
  const touch = x.readMs;
  const pick = touch + x.touchMs;
  const best = pick + x.pressMs + x.verdictMs + x.bestAfterMs;
  const temp = best + x.revealMs + x.tempAfterMs;
  const out = x.loopMs - x.fadeMs;
  return [{ at: touch, name: 'touch' }, { at: pick, name: 'pick' }, { at: best, name: 'best' }, { at: temp, name: 'temp' }, { at: out, name: 'out' }, { at: x.loopMs, name: 'in' }];
}

// Anime la carte `card` (balisage de heroCard) ; le clic sur une option est géré par l'accueil (hero-home.js).
// Après config.hero.loops passages, la boucle s'arrête seule, figée sur l'état révélé (verdict, bonne option, +2).
// Pause : survol à la souris seulement (jamais au toucher), focus dans la carte, onglet caché, carte hors écran.
export function mountHero(card, data, t, { options = {}, cfg = config } = {}) {
  const plan = heroPlan(data, cfg);
  const steps = heroTimeline(cfg);
  const q = (sel) => card.querySelector(sel);
  const buttons = card.querySelectorAll('.hero-opt');
  const [verdict, number, delta, doc] = [q('.hero-verdict'), q('.hero-num'), q('.hero-delta'), card.ownerDocument];
  const stopper = new AbortController();
  const on = (target, type, fn) => target?.addEventListener?.(type, fn, { signal: stopper.signal });
  const holds = new Set();
  let index = 0;
  let elapsed = 0;
  let since = 0;
  let timer = null;
  let loops = 0;
  const line = (o, cls) => { // verdict, annoncé à la première boucle seulement
    const p = doc.createElement('p');
    const pill = doc.createElement('span');
    p.className = `hero-v g${o.grade} ${cls}`;
    if (loops > 0 || cls === 'probe') p.setAttribute('aria-hidden', 'true');
    pill.className = 'pill';
    pill.textContent = t.ui.gradeDelta(t.grades[o.grade], cfg.deal.delta[o.grade]); // M23 : la note et son delta
    p.append(pill, doc.createTextNode(` ${typo(o.feedback)}`));
    return p;
  };
  // entete-preuve : la place des deux verdicts est réservée sous la carte, dans le paquet (--hero-room), et non plus dans
  // la carte : pendant la lecture, la carte s'arrête à ses options, sans vide blanc. Chaque verdict qui paraît prend sa
  // hauteur à cette réserve, dans la même image : la carte grandit, rien ne bouge sous le paquet.
  const deck = card.parentElement;
  let full = 0;
  const room = () => deck?.style.setProperty('--hero-room', `${Math.max(0, full - verdict.getBoundingClientRect().height)}px`); // au sous-pixel près
  const reserve = () => {
    const shown = [...verdict.childNodes];
    verdict.replaceChildren(line(data.options[plan.pick], 'probe'), line(data.options[plan.best], 'probe'));
    full = verdict.getBoundingClientRect().height;
    verdict.replaceChildren(...shown);
    room();
  };
  const reset = () => {
    for (const x of steps) card.classList.remove(`h-${x.name}`);
    buttons.forEach((b) => b.classList.remove('picked', 'best', 'dim'));
    verdict.replaceChildren();
    room();
    number.textContent = String(plan.from);
    delta.textContent = '';
  };
  const apply = (name) => {
    if (name === 'in') {
      loops += 1;
      reset();
      setTimeout(() => card.classList.remove('h-in'), cfg.hero.fadeMs);
    }
    card.classList.add(`h-${name}`);
    if (name === 'pick') {
      buttons[plan.pick].classList.add('picked');
      verdict.append(line(data.options[plan.pick], 'first'));
      room();
    }
    if (name === 'best') {
      buttons.forEach((b, i) => { if (i !== plan.pick) b.classList.add(i === plan.best ? 'best' : 'dim'); });
      verdict.append(line(data.options[plan.best], 'second'));
      room();
    }
    if (name === 'temp') {
      number.textContent = String(plan.to);
      delta.textContent = t.ui.tempDelta(plan.delta);
      countTo(number, { from: plan.from, to: plan.to, ms: cfg.feel.tempCountMs, options });
      if (loops + 1 >= cfg.hero.loops) {
        card.classList.add('h-done');
        stop();
      }
    }
  };
  const schedule = () => {
    if (stopper.signal.aborted || holds.size || timer) return;
    if (!card.isConnected) return stop();
    const step = steps[index];
    since = performance.now();
    timer = setTimeout(() => {
      timer = null;
      apply(step.name);
      if (stopper.signal.aborted) return;
      index = (index + 1) % steps.length;
      elapsed = index === 0 ? 0 : step.at;
      schedule();
    }, Math.max(0, step.at - elapsed));
  };
  const hold = (why, yes) => {
    if (yes === holds.has(why)) return;
    if (yes) holds.add(why); else holds.delete(why);
    if (yes && timer) {
      clearTimeout(timer);
      timer = null;
      elapsed += performance.now() - since;
    }
    schedule();
  };
  function stop() {
    stopper.abort();
    clearTimeout(timer);
    timer = null;
    if (!card.classList.contains('h-done')) touch.remove();
  }
  on(card, 'pointerenter', (e) => { if (e.pointerType === 'mouse') hold('hover', true); });
  on(card, 'pointerleave', (e) => { if (e.pointerType === 'mouse') hold('hover', false); });
  on(card, 'focusin', () => hold('focus', true));
  on(card, 'focusout', (e) => { if (!card.contains(e.relatedTarget)) hold('focus', false); });
  on(doc, 'visibilitychange', () => hold('hidden', doc.visibilityState === 'hidden'));
  on(globalThis, 'resize', reserve);
  if (globalThis.IntersectionObserver) {
    const io = new IntersectionObserver(([en]) => hold('away', !en.isIntersecting));
    io.observe(card);
    stopper.signal.addEventListener('abort', () => io.disconnect());
  }
  const touch = doc.createElement('span'); // empreinte du toucher, sur l'option « ça passe »
  touch.className = 'hero-touch';
  touch.setAttribute('aria-hidden', 'true');
  buttons[plan.pick].append(touch);
  reset();
  reserve();
  schedule();
  return { stop, get loops() { return loops; } };
}
