// Campagne : deals par type de vente, verdict obtenu et valeur. Deals ouverts au fil des signatures.
import { config } from '../../config.js';
import { texts } from '../../content/texts.js';
import { contactLine } from '../../content/contact.js';
import { h, svg } from '../dom.js';
import { gradeIcon, lockIcon } from '../icons.js';
import { saleTypeIllustration } from '../illustrations.js';
import { campaignGroups } from '../../game/campaign.js';
import { duelSegment } from '../../content/editions/index.js';
import { pagePath } from '../../core/lang.js';
import { buyReady } from './first-visit.js';
import { campaignSection } from './home-desktop.js';

// M10-A : sous la liste, quand seuls les deals gratuits sont publiés.
// M12 : « J'ai un code » ouvre l'édition complète (codes du test fermé, puis achats du lot B).
// M13 : « Voir les offres » ouvre la page offres/ du site ; absent de l'app Play (pas de prix dans l'app).
export function offersButton(ctx, spec = 'button.ghost.offers-button') {
  if (ctx.play) return null;
  return h(spec, { type: 'button', onclick: () => location.assign(pagePath('offres', ctx.lang)) }, texts.ui.offersButton);
}

// M10-B lot B : « Acheter » ouvre le Payment Link Stripe de l'édition ; Stripe renvoie ensuite sur code/ (le code).
// Absent de l'app Play, comme les offres.
// M17-A : un seul bouton bleu plein par écran ; « Acheter » ne l'est que là où il est l'action principale (campagne).
// M21 : « Acheter » mène à l'offre de l'édition sur offres/, où la case des CGV (exécution immédiate, renonciation au
// droit de rétractation) doit être cochée avant le paiement ; jamais directement au lien Stripe.
function buyButton(ctx, primary = false) {
  if (ctx.play || !config.offers.buy[ctx.edition.id] || !config.offers.edition[ctx.edition.id]) return null;
  const url = `${pagePath('offres', ctx.lang)}#offre-${ctx.edition.id}`;
  return h(primary ? 'button.cta' : 'button.ghost', { type: 'button', onclick: () => location.assign(url) }, texts.ui.buyButton(texts.ui.price(config.offers.edition[ctx.edition.id])));
}

// Chiffres : ceux des offres (index publié, M13), sinon le total de l'édition complète.
export function fullEditionCard(ctx, { primary = false } = {}) {
  const ui = texts.ui;
  return h('section.card.full-edition', {},
    h('span.eyebrow', {}, ui.fullEditionTitle(duelSegment(ctx.edition.id))),
    h('h2', {}, ui.fullEditionCount(ctx.offer?.edition ?? ctx.dealsTotal, duelSegment(ctx.edition.id))),
    ctx.offer ? h('p.mono', {}, ui.fullEditionAll(ctx.offer.all)) : null,
    h('p', {}, ctx.play ? ui.fullEditionPlay : ui.fullEditionBody(config.offers.seats)),
    buyButton(ctx, primary),
    h('button.ghost', { type: 'button', onclick: () => ctx.go('code') }, ui.codeButton),
    offersButton(ctx));
}

// M17-A : au débrief, sous « Deal suivant », une ligne vers les offres, à partir de 2 deals terminés ; ni dans l'app
// Play, ni une fois l'édition débloquée.
export function unlockLine(ctx) {
  if (ctx.play || !ctx.partial?.() || !buyReady(ctx.save) || !config.offers.edition[ctx.edition.id]) return null;
  return h('a.unlock-line', { href: pagePath('offres', ctx.lang) },
    texts.ui.unlockLine(ctx.offer?.edition ?? ctx.dealsTotal, duelSegment(ctx.edition.id), texts.ui.price(config.offers.edition[ctx.edition.id])));
}

// M17-B : joueur gratuit, deals de l'édition encore fermés = deals de l'édition à son prix (offre publiée) moins les
// gratuits ; jamais le catalogue entier.
export const lockedCount = (ctx) => Math.max(0, (ctx.offer?.edition ?? ctx.dealsTotal) - ctx.deals.length);

// M23 retouches mobiles : sur la carte verrouillée, le prix de l'édition (config) et un vrai bouton bleu « Débloquer · prix » qui
// ouvre la feuille de confirmation de offres/ (?o= : la feuille s'ouvre au chargement ; #offre- : l'offre sans
// JavaScript). Ni dans l'app Play, ni pour une édition sans prix ou sans lien de paiement.
export function unlockParts(ctx) {
  const ui = texts.ui;
  const id = ctx.edition.id;
  const price = config.offers.edition[id];
  if (ctx.play || !price || !config.offers.buy[id]) return null;
  return [
    h('p.locked-price', {}, h('b.mono', {}, ui.price(price)), h('span.small.muted', {}, ui.fullEditionBody(config.offers.seats))),
    h('a.cta.locked-unlock', { href: `${pagePath('offres', ctx.lang)}?o=${id}#offre-${id}` }, ui.unlockButton(ui.price(price))),
  ];
}

// Les deals de l'édition complète, sous un cadenas : leur nombre, puis les offres (ou « J'ai un code » dans l'app Play).
function lockedMore(ctx) {
  const ui = texts.ui;
  const more = lockedCount(ctx);
  const buy = unlockParts(ctx);
  if (buy) {
    return h('div.deal-card.locked-more.locked-buy', {},
      svg(lockIcon(18)),
      h('span.main', {}, h('b', {}, ui.dkLockedMore(more, duelSegment(ctx.edition.id))), ...buy));
  }
  return h('button.deal-card.locked-more', {
    type: 'button',
    onclick: () => (ctx.play ? ctx.go('code') : location.assign(pagePath('offres', ctx.lang))),
  },
  svg(lockIcon(18)),
  h('span.main', {}, h('b', {}, ui.dkLockedMore(more, duelSegment(ctx.edition.id))), h('span.small.muted', {}, ctx.play ? ui.codeButton : ui.dkLockedOpen(duelSegment(ctx.edition.id)))));
}

const verdictGrade = { signed: 3, delayed: 1, lost: 0 };

export function dealCard(deal, best, ctx, { locked = false } = {}) {
  const ui = texts.ui;
  return h('button.deal-card', {
    type: 'button',
    disabled: locked,
    'aria-label': locked ? `${deal.title}, ${ui.locked}` : null,
    onclick: locked ? null : () => ctx.go('game', { id: deal.id }),
  },
  h('span.main', {},
    deal.status !== config.content.publicStatus ? h('span.draft', {}, ui.draftBanner) : null,
    h('h3', {}, deal.title),
    h('span.who', {}, contactLine(deal.contact)),
    config.content.showDifficulty ? h('span.who', {}, ui.difficulty(deal.difficulty, config.deal.maxDifficulty)) : null),
  h('span.side', {},
    h('span.val', {}, ctx.money(deal.value)),
    locked
      ? h('span.st', {}, ui.locked)
      : best
        ? h(`span.st.${best.verdict}`, {}, svg(gradeIcon(verdictGrade[best.verdict], 14)),
          best.verdict === 'signed' && best.revenue ? ui.bestAmount(best.revenue, ctx.edition.valueUnit) : texts.bestVerdicts[best.verdict])
        : h('span.st', {}, ui.notPlayed)));
}

// M23 lot B : choix d'édition (accueil sous le pli, campagne, Profil) : une ligne discrète, l'édition en cours marquée
// (aria-pressed) ; une autre édition : le jeu redémarre dessus (chaque édition a sa sauvegarde). Éditions à venir :
// cadenas, non cliquables. Rien si une seule édition existe.
export function editionLine(ctx) {
  const ui = texts.ui;
  const active = (ctx.catalogue || []).filter((e) => e.status === 'active');
  const soon = (ctx.catalogue || []).filter((e) => e.status !== 'active' && !e.hidden);
  if (active.length + soon.length < 2) return null;
  return h('nav.edition-line', { 'aria-label': ui.editionLineAria },
    active.map((e) => h('button.edition-pick', {
      type: 'button',
      'aria-pressed': String(e.id === ctx.edition.id),
      onclick: () => {
        if (e.id === ctx.edition.id) return;
        ctx.prefs.edition = e.id;
        ctx.persistPrefs();
        location.reload();
      },
    }, e.name)),
    soon.map((e) => h('span.edition-soon', { 'aria-label': ui.editionAria(e.name) }, svg(lockIcon(14)), e.name)));
}

export function campaignScreen(root, _params, ctx) {
  const ui = texts.ui;
  if (ctx.dev) root.append(h('div.banner', {}, ui.devBanner));
  root.append(h('div.topbar', {},
    h('button.ghost', { type: 'button', onclick: () => history.back() }, ui.home),
    h('h1.page-title', {}, ui.campaignTitle)));
  const line = editionLine(ctx); // M23 lot B : l'édition se choisit aussi ici
  if (line) root.append(line);
  if (!ctx.edition.live) root.append(h('p.muted', {}, config.campaign.lockEnabled ? ui.campaignHintLocked : ui.campaignHint)); // M19 : pas de types de vente en Live

  // M23 campagne compacte : ouvert depuis l'accueil mobile (« Voir les N deals gratuits ») : filtres sur une ligne, deals en
  // lignes compactes, carte cadenas ; avec l'ouverture progressive (lockEnabled), les groupes et leurs cadenas d'avant.
  if (!config.campaign.lockEnabled && ctx.deals.length) {
    root.append(campaignSection(ctx, { compact: true }));
    if (ctx.partial() && buyReady(ctx.save)) root.append(fullEditionCard(ctx, { primary: true }));
    return { onKey(ev) { if (ev.key === 'Escape') history.back(); } };
  }
  const groups = campaignGroups(ctx.deals, ctx.save, ctx.edition, { dev: ctx.dev });
  if (groups.length === 0) {
    root.append(h('section.card.empty', {}, h('p', {}, ui.noDeals), h('p.muted', {}, ui.noDealsHint)));
  }
  for (const g of groups) {
    const locked = g.entries.some((e) => !e.unlocked);
    root.append(h('section.group', { 'aria-label': ctx.et.saleTypes[g.type] },
      h('div.group-head', {},
        ctx.edition.live ? null : svg(saleTypeIllustration(g.type)),
        h('div', {}, h('h2', {}, ctx.et.saleTypes[g.type]), h('p.mono.muted', {}, ui.groupProgress(g.signed, g.total)))),
      h('div.deals', {}, g.entries.map((e) => dealCard(e.deal, e.best, ctx, { locked: !e.unlocked }))),
      locked ? h('p.muted.small', {}, ui.lockedHint) : null));
  }
  // M17-A : avant 2 deals terminés, pas de carte d'achat ; les deals non publiés restent derrière un cadenas qui mène
  // aux offres (dans l'app Play, à « J'ai un code »)
  if (ctx.partial()) root.append(buyReady(ctx.save) ? fullEditionCard(ctx, { primary: true }) : lockedMore(ctx));
  return { onKey(ev) { if (ev.key === 'Escape') history.back(); } };
}
