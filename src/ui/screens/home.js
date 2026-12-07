// Accueil (M23 lot B, « La table ») : un seul écran, mobile et ordinateur, première visite et visites suivantes.
// Premier écran (hero-home.js) : wordmark, série, FR · EN ; « Tu signes ou tu perds. » ; la carte du héros sur son paquet
// (première visite : l'exemple ; ensuite : le deal du jour, ou le deal suivant une fois le deal du jour fait) ; « Jouer
// le deal du jour → » ; la ligne des chiffres ; le bandeau « Head of Sales ? ». Sous le pli : le deal de la semaine
// (Team), l'édition complète, la ligne des éditions, la campagne (mobile : « Tes prochains deals »), puis les accès.
// Profil, semaine, défi, roue et CA signé vivent dans Profil.
import { config } from '../../config.js';
import { texts } from '../../content/texts.js';
import { h } from '../dom.js';
import { dayKey, dailyPool, dailyDealId, currentStreak } from '../../game/daily.js';
import { fullEditionCard, offersButton, editionLine } from './campaign.js';
import { teamRole, teamState, fetchTeam, weekPlayed, weekReminderDue, notifyWeek } from '../../access/team.js';
import { weekCard, weekTitle } from './team.js';
import { isDesktop } from '../desktop.js';
import { dailyDone, nextToPlay, tomorrowLine, campaignSection, nextDealsBlock } from './home-desktop.js';
import { isFirstVisit, buyReady, firstDeal } from './first-visit.js';
import { heroData, cardData, homeFirst } from './hero-home.js';

export { isDesktop };

// Série (M17-B ; M23 : dès config.daily.streakFrom jour) : pastille miel « Série 3 j », vers Profil.
function streakChip(ctx, key, rose = false) {
  const n = currentStreak(ctx.save, key);
  if (n < config.daily.streakFrom) return null;
  return h(`button.streak-chip${rose ? '.fx-bump' : ''}`, { type: 'button', title: texts.ui.streakDays(n), onclick: () => ctx.go('profile') },
    h('span.streak-long', {}, texts.ui.streakChip(n)), h('span.streak-short', {}, texts.ui.streakChipShort(n))); // M23 retouches mobiles : court sous 430 px
}

// Ligne sous le bouton : les deals gratuits de l'édition (joueur gratuit) ou tous ses deals, la durée, « sans compte ».
const metaLine = (ctx) => (ctx.deals.length
  ? (ctx.partial() ? texts.ui.homeMetaFree : texts.ui.homeMetaDeals)(ctx.deals.length, config.ui.dealMinutes) : '');

// La carte et le bouton selon le jour : deal du jour à jouer, essai abandonné, deal du jour fait (deal suivant), Pack Live.
function fillToday(ctx, first, { exampleFirst, firstVisit }) {
  const ui = texts.ui;
  const key = dayKey();
  const go = (params) => (i) => ctx.go('game', i === undefined ? params : { ...params, pick: i });
  if (!ctx.deals.length) {
    first.setPlay(null, null);
    first.setStatus(h('p.muted', {}, ui.noDeals));
    return;
  }
  if (ctx.edition.live) { // M19 : pas de deal du jour, le prochain deal de la séance
    const deal = ctx.deals.find((d) => !ctx.save.best[d.id]) ?? ctx.deals[0];
    first.setCard(cardData(deal), { note: ui.heroNoteNext, money: ctx.money(deal.value), onPick: go({ id: deal.id }) });
    first.setPlay(ui.fvPlay, go({ id: deal.id }));
    return;
  }
  const pool = dailyPool(ctx.deals, { dev: ctx.dev }).deals;
  const deal = pool.find((d) => d.id === dailyDealId(pool, ctx.edition.id, key));
  if (!deal) {
    first.setPlay(null, null);
    first.setStatus(h('p.muted', {}, ui.dailyEmpty));
    return;
  }
  const daily = go({ id: deal.id, daily: key });
  const done = dailyDone(ctx, deal, key); // M22 lot B : fait aujourd'hui, par la carte ou par un autre chemin
  const entry = ctx.save.daily?.[key];
  if (done) {
    const next = nextToPlay(ctx, deal.id);
    const shown = next ?? deal;
    first.setCard(cardData(shown), { note: next ? ui.heroNoteNext : ui.heroNoteDaily, money: ctx.money(shown.value), onPick: next ? go({ id: next.id }) : daily });
    first.setPlay(next ? ui.dailyNext : null, next ? go({ id: next.id }) : null);
    first.setStatus(
      h('p.daily-fait', {}, h('span', {}, ui.dailyFait), ' ',
        h(`span.daily-result.${done.verdict}`, {}, ui.dailyResult(texts.verdicts[done.verdict], done.revenue, deal.value, ctx.edition.valueUnit))),
      h('button.link.daily-replay', { type: 'button', onclick: () => daily() }, ui.dailyReplay),
      h('p.small.muted.daily-done', {}, ui.dailyDone), // M17-B : la série
      tomorrowLine(ctx, pool, key));
    return;
  }
  // Première visite : la carte montre l'exemple — le héros (AE), sinon le premier deal imposé de l'édition (M17-A) —, ses
  // options ouvrent ce deal ; le bouton lance le deal du jour.
  const example = firstVisit && !exampleFirst ? firstDeal(pool, ctx.edition.id) : null;
  if (example) first.setCard(cardData(example), { note: ui.heroExample, money: ctx.money(example.value), onPick: go({ id: example.id }) });
  else if (!exampleFirst) first.setCard(cardData(deal), { note: ui.heroNoteDaily, money: ctx.money(deal.value), onPick: daily });
  first.setPlay(entry ? ui.dailyReplay : ui.dailyPlay, daily);
  first.setStatus(entry ? h('p.small.muted', {}, ui.dailyAbandoned) : null);
}

// Sous le pli : deal de la semaine (joueur Team), édition complète (joueur gratuit, après 2 deals), éditions, campagne,
// accès.
function belowFold(ctx, more) {
  const ui = texts.ui;
  const { save, edition } = ctx;
  const role = teamRole();
  // M11 lot C : pour un joueur d'équipe, le deal de la semaine ; à J+3 s'il n'est pas joué, une notification si la PWA
  // a la permission, sinon un bandeau.
  if (role === 'team' && teamState().pseudo) {
    const week = h('div.stack.week-slot');
    more.append(week);
    const deals = new Promise((ok) => ctx.onDeals(ok, ok));
    Promise.all([fetchTeam(), deals]).then(async ([r]) => {
      if (!r.ok || !r.data.week || !more.contains(week)) return;
      const w = r.data.week;
      const due = weekReminderDue(w, weekPlayed(w));
      const notified = due && await notifyWeek(ui.weekReminder(weekTitle(ctx, w)), { day: dayKey() });
      week.replaceChildren(...[due && !notified ? h('div.banner', { role: 'status' }, ui.weekReminder(weekTitle(ctx, w))) : null, weekCard(ctx, w)].filter(Boolean));
    }).catch(() => {});
  }
  const slot = h('div.home-campaign', {}, h('p.muted', { role: 'status' }, ui.dealsLoading));
  more.append(editionLine(ctx), slot);
  more.append(h('nav.home-links', { 'aria-label': ui.homeMoreAria },
    h('button.link', { type: 'button', onclick: () => ctx.go('profile') }, ui.profileButton),
    h('button.link', { type: 'button', onclick: () => ctx.go('training') }, ui.trainingButton),
    role ? h('button.link', { type: 'button', onclick: () => ctx.go('team') }, ui.teamButton) : null,
    h('button.link', { type: 'button', onclick: () => ctx.go('options') }, ui.optionsButton),
    offersButton(ctx, 'button.solid.offers-button'))); // M23 retouches mobiles : bouton plein, plus un lien souligné
  ctx.onDeals(() => {
    if (!more.isConnected && !more.parentNode) return;
    const parts = [];
    if (ctx.dev && ctx.invalid.length) parts.push(h('div.banner', {}, ui.dealsInvalid(ctx.invalid.length)));
    if (ctx.partial() && buyReady(save)) parts.push(fullEditionCard(ctx)); // M17-A : après 2 deals
    // M23 campagne compacte : sous 768 px, « Tes prochains deals » à la place de la campagne (bascule en CSS : rien ne se
    // reconstruit quand la fenêtre change de largeur) ; au-delà, la campagne complète, inchangée.
    if (ctx.deals.length) parts.push(h('div.home-campaign-full', {}, campaignSection(ctx)), nextDealsBlock(ctx));
    else parts.push(h('section.card.empty', {}, h('p', {}, ui.noDeals), h('p.muted', {}, ui.noDealsHint)));
    slot.replaceChildren(...parts);
    // entete-preuve : « Les N deals » d'une page du site (…/#campagne) mène à la campagne, dessinée après les deals
    if (globalThis.location?.hash === '#campagne') requestAnimationFrame(() => document.getElementById('campagne')?.scrollIntoView());
  }, () => slot.replaceChildren(ctx.dealsFailed()));
  return edition;
}

export function homeScreen(root, params, ctx) {
  const desktop = params?.desktop ?? isDesktop();
  root.classList.toggle('wide', desktop); // M16 : ordinateur, colonne large
  const { save, dev, edition } = ctx;
  const ui = texts.ui;
  if (dev) root.append(h('div.banner', {}, ui.devBanner));
  const hero = heroData(ctx); // M22 : héros de l'accueil (édition AE)
  const exampleFirst = Boolean(hero && isFirstVisit(save)); // première visite : l'exemple dans la carte
  const first = homeFirst(ctx, exampleFirst ? hero : null, { money: hero ? ctx.money(hero.value) : '' });
  root.append(first.node);
  if (exampleFirst) first.setPick((i) => ctx.go('game', { id: hero.id, pick: i })); // M22 : l'option touchée ouvre l'exemple
  const rose = ctx.streakRose; // M18 : la série vient d'augmenter : un pop, une fois (sur les deux exemplaires)
  ctx.streakRose = false;
  first.setStreak(() => streakChip(ctx, dayKey(), rose));
  first.setPlay(ui.dailyPlay, () => ctx.onDeals(() => fillToday(ctx, first, { exampleFirst, firstVisit: isFirstVisit(save) }) || first.node.querySelector('.hero-play').click(), () => {}));
  if (exampleFirst) queueMicrotask(() => first.node.querySelector('.hero-play').focus({ preventScroll: true }));
  const more = h('div.home-more');
  root.append(more);
  belowFold(ctx, more);
  ctx.onDeals(() => {
    if (!root.contains(first.node)) return;
    first.setDeals(ctx.offer?.all ?? 0);
    first.setMeta(metaLine(ctx));
    fillToday(ctx, first, { exampleFirst, firstVisit: isFirstVisit(save) });
  }, () => { if (root.contains(first.node)) first.setStatus(ctx.dealsFailed()); });
  return { cleanup() { first.stop(); root.classList.remove('wide'); } };
}
