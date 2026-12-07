// Outils de l'accueil (M16 lot A ; M23 lot B : l'accueil est un seul écran, home.js) : la campagne groupée par secteur,
// le deal du jour fait (M22 lot B), le prochain deal, la ligne « Demain », et deux cartes passées dans Profil (M23) :
// la semaine du joueur et « Défier un collègue ». Tout se calcule depuis ce que le jeu garde sur l'appareil.
import { config } from '../../config.js';
import { texts } from '../../content/texts.js';
import { duelSegment } from '../../content/editions/index.js';
import { h, svg } from '../dom.js';
import { lockIcon } from '../icons.js';
import { weakSpot, mastery } from '../../game/progress.js';
import { campaignOrder } from '../../game/campaign.js';
import { dayKey, nextDayKey, dailyDealId, currentStreak } from '../../game/daily.js';
import { encodeDuel, duelLink } from '../../game/duel.js';
import { savedAccess } from '../../access/client.js';
import { pagePath } from '../../core/lang.js';
import { lockedCount, unlockParts } from './campaign.js';

export { isDesktop } from '../desktop.js';
import { homeScreen } from './home.js';

// Statut d'accès : Tout KLOZIO (code all, team, manager), une édition (code edition), ou gratuit.
export function accessStatus(ctx, access = savedAccess()) {
  const ui = texts.ui;
  const offer = ctx.offer ?? {};
  if (ctx.edition.live) return { paid: true, text: `${ctx.edition.name} · ${ctx.deals?.length ?? 0} deals` }; // M19
  if (access?.kind === 'live') return { paid: false, text: ui.dkAccessFree(ctx.deals?.length ?? 0) }; // M19 : gratuits, hors de son édition
  if (access?.kind && access.kind !== 'edition') return { paid: true, text: ui.dkAccessAll(offer.all ?? ctx.deals?.length ?? 0) };
  if (access?.kind === 'edition' && access.editions?.includes(ctx.edition.id)) {
    return { paid: true, text: ui.dkAccessEdition(duelSegment(ctx.edition.id), offer.edition ?? ctx.deals?.length ?? 0) };
  }
  return { paid: false, text: ui.dkAccessFree(ctx.deals?.length ?? 0) }; // M17-B : les gratuits de l'édition, comme le CA
}

// Statut d'un deal sur sa carte : Nouveau, ou le meilleur verdict obtenu (vocabulaire de l'édition).
const statusOf = (best) => (best ? { cls: best.verdict, text: texts.bestVerdicts[best.verdict] } : { cls: 'new', text: texts.ui.dkNew });

// Ordre « À jouer » : non joués, puis reportés et perdus, signés en dernier ; à égalité, l'ordre de la campagne.
const PRIORITY = { none: 0, delayed: 1, lost: 1, signed: 2 };
export const toPlayOrder = (deals, save) => deals.map((d, i) => ({ d, i, p: PRIORITY[save.best[d.id]?.verdict ?? 'none'] }))
  .sort((a, b) => a.p - b.p || a.i - b.i).map((x) => x.d);
const campaignDeals = (ctx) => (ctx.edition.live ? ctx.deals : ctx.edition.saleTypes.flatMap((t) => campaignOrder(ctx.deals.filter((d) => d.saleType === t))));

// M17-B : le prochain deal non joué (ordre « À jouer »), hors `except`.
export const nextToPlay = (ctx, except) => toPlayOrder(campaignDeals(ctx), ctx.save).find((d) => !ctx.save.best[d.id] && d.id !== except) ?? null;

// M17-B : la série, à partir de config.daily.streakFrom jours d'affilée (compteur miel) ; sinon rien.
export function streakLine(ctx, key) {
  const n = currentStreak(ctx.save, key);
  const rose = ctx.streakRose; // M18 : la série vient d'augmenter : un pop, une fois
  ctx.streakRose = false;
  return n >= config.daily.streakFrom ? h(`p.streak${rose ? '.fx-bump' : ''}`, {}, texts.ui.streakDays(n)) : null;
}

// M17-B : « Demain : un deal Grands comptes. » — le secteur du deal de demain (même tirage), jamais son titre.
export function tomorrowLine(ctx, pool, key) {
  const id = dailyDealId(pool, ctx.edition.id, nextDayKey(key));
  const deal = pool.find((d) => d.id === id);
  return deal ? h('p.small.muted.tomorrow', {}, texts.ui.tomorrow(ctx.et.saleTypes[deal.saleType] ?? deal.sector)) : null;
}

// M22 lot B : le deal du jour est fait aujourd'hui — essai officiel terminé, ou joué aujourd'hui par un autre chemin
// (campagne, première visite) avant que le jeu ne le compte comme deal du jour. Retourne { verdict, revenue } ou null.
export function dailyDone(ctx, deal, key) {
  const entry = ctx.save.daily?.[key];
  if (entry?.status === 'done') return entry;
  const today = (ctx.save.deals || []).filter((d) => d.id === deal.id && d.at && dayKey(new Date(d.at)) === key).at(-1);
  return today ? { verdict: today.verdict, revenue: today.revenue } : null;
}

// M22 lot B : deal du jour fait : « Fait » avec le verdict et le CA, puis le bouton principal « Deal suivant » (le prochain
// deal non joué de la campagne) et « Rejouer en entraînement » en lien. Jamais deux fois le même deal en bouton principal
// le même jour : sans deal non joué, pas de bouton principal.
export function dailyDoneBlock(ctx, deal, key, done) {
  const ui = texts.ui;
  const next = nextToPlay(ctx, deal.id);
  return [
    h('p.daily-fait', {}, h('span', {}, ui.dailyFait), ' ',
      h(`span.daily-result.${done.verdict}`, {}, ui.dailyResult(texts.verdicts[done.verdict], done.revenue, deal.value, ctx.edition.valueUnit))),
    ctx.save.daily?.[key]?.status === 'done' ? h('p.daily-done', {}, ui.dailyDone) : null, // M17-B : la série
    next ? h('button.cta', { type: 'button', onclick: () => ctx.go('game', { id: next.id }) }, ui.dailyNext) : null,
    h('button.link.daily-replay', { type: 'button', onclick: () => ctx.go('game', { id: deal.id, daily: key }) }, ui.dailyReplay),
  ].filter(Boolean);
}

// M23 campagne compacte (mobile) : un deal en une ligne, sans carte — titre en gras, rôle en petit dessous, montant en
// mono à droite et, s'il a été joué, son statut en pastille. Signé : le CA signé (la pastille dit « Signé »), sinon la valeur.
export function dealRow(ctx, deal) {
  const ui = texts.ui;
  const best = ctx.save.best[deal.id] ?? null;
  return h('button.deal-row', { type: 'button', onclick: () => ctx.go('game', { id: deal.id }) },
    h('span.deal-row-main', {}, h('b', {}, deal.title), h('span.small.muted', {}, deal.contact.role)),
    h('span.deal-row-side', {},
      h('span.mono', {}, best?.verdict === 'signed' && best.revenue ? ui.amount(best.revenue, ctx.edition.valueUnit) : ctx.money(deal.value)),
      best ? h(`span.dk-status.${best.verdict}`, {}, texts.bestVerdicts[best.verdict]) : null));
}

// Carte cadenas des deals de l'édition complète (joueur gratuit) : prix et « Débloquer · prix » (M23 retouches mobiles),
// sinon un lien vers les offres (dans l'app Play, « J'ai un code »).
export function lockedDkCard(ctx) {
  const ui = texts.ui;
  const more = lockedCount(ctx);
  const buy = unlockParts(ctx);
  if (buy) {
    return h('div.dk-card.locked.locked-buy', {},
      h('span.dk-card-top', {}, svg(lockIcon(18))),
      h('span.dk-card-title', {}, ui.dkLockedMore(more, duelSegment(ctx.edition.id))),
      ...buy);
  }
  return h('button.dk-card.locked', {
    type: 'button',
    onclick: () => (ctx.play ? ctx.go('code') : location.assign(pagePath('offres', ctx.lang))),
  },
  h('span.dk-card-top', {}, svg(lockIcon(18))),
  h('span.dk-card-title', {}, ui.dkLockedMore(more, duelSegment(ctx.edition.id))),
  h('span.small', {}, ctx.play ? ui.codeButton : ui.dkLockedOpen(duelSegment(ctx.edition.id)))); // M17-A : « Voir les offres » une seule fois (en-tête)
}

// M23 campagne compacte : accueil mobile (< 768 px), à la place de la campagne : les 3 prochains deals (ordre « À jouer » :
// non joués d'abord), « Voir les N deals gratuits → » vers l'écran Campagne, puis la carte cadenas.
export const NEXT_DEALS = 3;
export function nextDealsBlock(ctx) {
  const ui = texts.ui;
  const next = toPlayOrder(campaignDeals(ctx), ctx.save).slice(0, NEXT_DEALS);
  const n = ctx.deals.length;
  return h('section.home-next', { 'aria-label': ui.nextDealsTitle },
    h('h2', {}, ui.nextDealsTitle),
    h('div.deal-rows', {}, next.map((d) => dealRow(ctx, d))),
    h('button.ghost.next-all', { type: 'button', onclick: () => ctx.go('campaign') }, (ctx.partial() ? ui.nextDealsFree : ui.nextDealsAll)(n)),
    ctx.partial() && lockedCount(ctx) ? lockedDkCard(ctx) : null);
}

// Campagne groupée par secteur (type de vente) : titre, signés / total, 6 cartes puis « Voir les N autres ».
// Filtres : « À jouer » (par défaut, ordre de priorité), « Tous » (ordre de la campagne), ou un seul secteur.
// M23 campagne compacte : `compact` (écran Campagne, mobile) — lignes au lieu des cartes, tous les deals de chaque
// secteur, filtres sur une ligne qui défile ; l'écran porte déjà le titre « Campagne ».
const PER_SECTION = 6;
export function campaignSection(ctx, { compact = false } = {}) {
  const ui = texts.ui;
  // M19 : l'édition Live est une seule section, dans l'ordre de la séance
  const byType = ctx.edition.live ? { live: ctx.deals } : Object.fromEntries(ctx.edition.saleTypes.map((t) => [t, campaignOrder(ctx.deals.filter((d) => d.saleType === t))]));
  const types = Object.keys(byType).filter((t) => byType[t].length);
  const count = types.reduce((n, t) => n + byType[t].length, 0);
  let filter = 'play';
  const open = new Set(); // secteurs dépliés
  const body = h('div.dk-sections');
  const card = (deal) => {
    const best = ctx.save.best[deal.id] ?? null;
    const st = statusOf(best);
    return h('button.dk-card', { type: 'button', onclick: () => ctx.go('game', { id: deal.id }) },
      h('span.dk-card-top', {}, h('span.dk-type', {}, ctx.et.saleTypes[deal.saleType] ?? deal.sector), h(`span.dk-status.${st.cls}`, {}, st.text)),
      h('span.dk-card-title', {}, deal.title),
      h('span.small.muted', {}, deal.contact.role),
      h('span.mono.dk-card-value', {}, best?.verdict === 'signed' && best.revenue ? ui.bestAmount(best.revenue, ctx.edition.valueUnit) : ctx.money(deal.value)));
  };
  // M10-A : les deals de l'édition complète ne sont pas publiés ; une carte cadenas les résume et mène aux offres
  // (dans l'app Play, à « J'ai un code »).
  const more = ctx.partial() ? lockedCount(ctx) : 0;
  const section = (t) => {
    const list = filter === 'all' || ctx.edition.live ? byType[t] : toPlayOrder(byType[t], ctx.save); // M19 : Live, ordre de séance
    const signed = byType[t].filter((d) => ctx.save.best[d.id]?.verdict === 'signed').length;
    const shown = open.has(t) || compact ? list : list.slice(0, PER_SECTION);
    const rest = list.length - shown.length;
    const toggle = rest > 0
      ? h('button.link.dk-more', { type: 'button', onclick: () => { open.add(t); fill(); } }, ui.dkSeeMore(rest))
      : list.length > PER_SECTION ? h('button.link.dk-more', { type: 'button', onclick: () => { open.delete(t); fill(); } }, ui.dkSeeLess) : null;
    return h('section.dk-sector', { 'aria-label': ctx.et.saleTypes[t] },
      h('div.dk-sector-head', {}, h('h3', {}, ctx.et.saleTypes[t]), h('span.mono.muted', {}, ui.groupProgress(signed, byType[t].length))),
      compact ? h('div.deal-rows', {}, shown.map((d) => dealRow(ctx, d))) : h('div.dk-grid-cards', {}, shown.map(card)),
      toggle);
  };
  const fill = () => body.replaceChildren(...types.filter((t) => ['play', 'all', t].includes(filter)).map(section),
    ...(more && ['play', 'all'].includes(filter) ? [h('div.dk-grid-cards', {}, lockedDkCard(ctx))] : []));
  const options = [['play', ui.dkToPlay], ['all', ui.dkFilterAll], ...(types.length > 1 ? types.map((t) => [t, ctx.et.saleTypes[t]]) : [])];
  const chips = h('div.dk-filters', { role: 'group', 'aria-label': ui.dkFilterAria },
    options.map(([value, label]) => h('button.dk-chip', {
      type: 'button',
      'aria-pressed': String(value === filter),
      onclick: (ev) => {
        filter = value;
        for (const b of ev.currentTarget.parentNode.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b === ev.currentTarget));
        fill();
      },
    }, label)));
  fill();
  // M17-B : joueur gratuit, « 9 deals gratuits · 41 de plus dans l'édition » ; jamais le catalogue entier
  const countLine = ctx.partial() ? ui.dkCampaignFree(count, lockedCount(ctx)) : ui.dkCampaignCount(count, types.length);
  if (compact) return h('section.dk-campaign.compact', {}, h('p.muted', {}, countLine), ctx.edition.live ? null : chips, body);
  return h('section.dk-campaign', { id: 'campagne' }, // M23 : « Les N deals » de l'en-tête y mène
    h('div.dk-section-head', {}, h('h2', {}, ui.campaignTitle), h('span.muted', {}, countLine)),
    ctx.edition.live ? null : chips, body); // M19 : pas de filtres, l'ordre de la séance
}

// Sans Team : la semaine du joueur, depuis la sauvegarde — deals joués depuis lundi, meilleur deal signé, étape à
// travailler (le point faible, sinon la maîtrise la plus basse), avec l'entraînement existant sur cette étape.
export function soloWeekCard(ctx) {
  const ui = texts.ui;
  const { save, edition } = ctx;
  const monday = new Date();
  monday.setHours(0, 0, 0, 0);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  const played = (save.deals || []).filter((e) => e.at && new Date(e.at) >= monday).length;
  const best = Object.entries(save.best).filter(([, b]) => b.verdict === 'signed')
    .map(([id, b]) => ({ deal: ctx.allDeals?.find((d) => d.id === id), b })).filter((x) => x.deal)
    .sort((a, b) => (b.b.revenue || 0) - (a.b.revenue || 0))[0];
  const weak = weakSpot(save, edition);
  const lowest = edition.stages.map((s) => ({ s, m: mastery(save, s.key) })).filter((x) => x.m !== null).sort((a, b) => a.m - b.m)[0]?.s;
  const stage = weak ? edition.stages[weak.stage] : lowest;
  return h('section.card.dk-week', {},
    h('span.eyebrow', {}, ui.dkWeekTitle),
    h('p.dk-week-played', {}, ui.dkWeekPlayed(played)),
    h('div.dk-week-item', {}, h('span.small.muted', {}, ui.dkBestDeal),
      best ? h('p', {}, h('b', {}, best.deal.title), h('span.mono', {}, ` · ${ui.amount(best.b.revenue, edition.valueUnit)}`)) : h('p.small.muted', {}, ui.dkBestNone)),
    h('div.dk-week-item', {}, h('span.small.muted', {}, ui.dkWorkOn),
      stage
        ? h('button.ghost', { type: 'button', disabled: !ctx.deals.length, onclick: () => ctx.go('drill', { stage: stage.key, seed: Date.now() >>> 0 }) }, ui.dkWorkOnAction(stage.name.toLocaleLowerCase(ctx.lang)))
        : h('p.small.muted', {}, ui.dkWorkOnNone)));
}

// Défier un collègue : le code de défi du dernier deal joué (même deal, mêmes choix), copié avec l'adresse du jeu.
export function challengeCard(ctx) {
  const ui = texts.ui;
  const last = (ctx.save.deals || []).map((e) => ({ e, deal: ctx.allDeals?.find((d) => d.id === e.id) })).find((x) => x.deal && x.e.grades?.length === 5);
  const status = h('p.small.muted', { role: 'status' });
  const copy = async () => {
    const code = encodeDuel(ctx.edition.id, last.deal.num, last.e.grades);
    try {
      // M17-B : le lien ouvre directement le deal du défi, dans la langue de l'émetteur si le receveur n'a pas choisi
      await navigator.clipboard.writeText(`${ui.challengeText(ctx.edition.name, last.deal.title, code)}\n${duelLink(code, ctx.lang)}`);
      status.textContent = ui.challengeCopied;
    } catch {
      status.textContent = ui.challengeCopyFailed;
    }
  };
  return h('section.card.dk-challenge', {},
    h('span.eyebrow', {}, ui.challenge),
    h('p', {}, last ? ui.dkChallengeHint : ui.dkChallengeNone),
    last ? h('button.ghost', { type: 'button', onclick: copy }, ui.dkChallengeCopy) : null,
    h('button.link', { type: 'button', onclick: () => ctx.go('duel') }, ui.duelButton),
    status);
}

// M23 lot B : l'ancien accueil ordinateur est l'accueil commun, en colonne large.
export const desktopHomeScreen = (root, params, ctx) => homeScreen(root, { ...params, desktop: true }, ctx);
