// M22 — le héros dans l'accueil ; M23 lot B — le premier écran entier (« La table »), le même en première visite et
// ensuite, sur mobile et sur ordinateur : en-tête, titre, carte sur son paquet, bouton principal, ligne des chiffres,
// bandeau « Head of Sales ? ». Le balisage vient de ui/hero.js, le même que le premier écran statique publié dans
// index.html (repris tel quel en première visite).
import { config } from '../../config.js';
import { texts } from '../../content/texts.js';
import { heroFor } from '../../content/hero.js';
import { h } from '../dom.js';
import { heroCard, heroPage, mountHero, toDom, allLine, offersPath, proofLine } from '../hero.js';
import { num } from '../../core/price.js';
import { savedAccess } from '../../access/client.js';

// L'étape du héros pour l'édition et la langue en cours, ou null (autre édition, Pack Live, langue sans ce deal).
export function heroData(ctx, cfg = config) {
  if (ctx.edition.live || ctx.edition.id !== cfg.content.hero.edition) return null;
  return heroFor(ctx.lang, cfg);
}

// M23 lot B : la première étape d'un deal du jeu, au format du héros (deal du jour, deal suivant), telle quelle.
export function cardData(deal, step = 0) {
  const s = deal.steps[step];
  return {
    edition: deal.edition, id: deal.id, step, title: deal.title, value: deal.value, contact: deal.contact, steps: deal.steps.length,
    context: s.context, question: s.question,
    options: s.options.map((o) => ({ grade: o.grade, text: o.text, feedback: o.feedback, ...(o.event ? { event: o.event } : {}) })),
  };
}

const fromTree = (tree) => toDom(tree, h);

// entete-preuve : les chiffres de la preuve (« 200 situations · 1 000 décisions · 3 000 réponses commentées »), comptés
// au build sur le catalogue de la langue (index publié, offer) ; null sans ces chiffres (serveur de développement).
export function proofCounts(offer, lang) {
  if (!offer?.all || !offer.decisions || !offer.answers) return null;
  return { situations: num(offer.all, lang), decisions: num(offer.decisions, lang), answers: num(offer.answers, lang) };
}

// Le premier écran. `data` : l'étape montrée tout de suite (héros), ou null (carte d'attente jusqu'aux deals).
// Retourne le nœud et de quoi le remplir : setCard (autre étape, la boucle repart), setPlay (bouton principal),
// setMeta, setStatus, setStreak ; stop arrête la boucle.
export function homeFirst(ctx, data, { note = null, money = '' } = {}) {
  const ui = texts.ui;
  const reuse = data && ctx.staticPage?.querySelector('.hero-opt');
  const node = reuse ? ctx.staticPage : fromTree(heroPage(data, texts, { lang: ctx.lang, all: ctx.offer?.all ?? 0, proof: proofCounts(ctx.offer, ctx.lang), money, note }));
  ctx.staticPage = null;
  const q = (sel) => node.querySelector(sel);
  for (const b of node.querySelector('.snav-lang').querySelectorAll('button')) b.addEventListener('click', () => ctx.setLang(b.getAttribute('data-lang')));
  // entete-preuve : « J'ai un code » ouvre l'écran de saisie sans recharger (le lien ?code= sert sans JavaScript)
  q('.snav-code').addEventListener('click', (e) => {
    if (e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return; // nouvel onglet : le lien
    e.preventDefault();
    ctx.go('code');
  });
  if (ctx.play) for (const x of [q('.snav-offers'), q('.home-banner')]) x?.remove(); // M13 : pas d'offres dans l'app Play
  const allOffer = !ctx.play && !savedAccess()?.kind; // M23 retouches mobiles : la ligne « Tout KLOZIO », joueur gratuit hors app Play
  if (!allOffer) q('.home-all-line')?.remove();
  if (!reuse && !ctx.offer?.all) q('.snav-deals')?.remove(); // page publiée : le chiffre du build reste jusqu'à setDeals
  let loop = null;
  let pick = null; // clic sur une option : la boucle s'arrête, ce deal s'ouvre, l'option prise en compte
  const stop = () => { loop?.stop(); };
  const start = (card, d) => {
    card.addEventListener('click', (e) => {
      const b = e.target.closest('.hero-opt');
      if (!b || !pick) return;
      stop();
      pick(Number(b.getAttribute('data-i')));
    });
    queueMicrotask(() => { if (card.isConnected && card.ownerDocument === globalThis.document) loop = mountHero(card, d, texts, { options: ctx.prefs.options }); });
  };
  if (data) start(q('.hero'), data);
  const play = q('.hero-play');
  let onPlay = null;
  play.addEventListener('click', () => onPlay?.());
  return {
    node,
    stop,
    // Une autre étape dans la carte (deal du jour, deal suivant) ; `same` : déjà montrée, rien ne bouge.
    setCard(d, { note: n = null, money: m = '', onPick }) {
      pick = onPick;
      const cur = q('.hero');
      if (cur?.getAttribute('data-hero') === d.id && !cur.classList.contains('pending')) {
        if (n) q('.hero-note').textContent = n;
        return;
      }
      stop();
      const card = fromTree(heroCard(d, texts, { money: m, note: n }));
      q('.hero-deck').replaceChildren(card);
      start(card, d);
    },
    setPick(fn) { pick = fn; },
    setPlay(label, fn) {
      play.hidden = !fn;
      if (label) play.textContent = label;
      onPlay = fn;
    },
    setMeta(text) { q('.home-meta').textContent = text || ''; },
    setStatus(...nodes) { q('.home-status').replaceChildren(...nodes.filter(Boolean)); },
    setStreak(make) { // `make` : fabrique de la pastille ; deux exemplaires, l'en-tête (≥ 430 px) et sous le bouton (CSS)
      q('.streak-slot').replaceChildren(...[make()].filter(Boolean));
      q('.streak-slot-m').replaceChildren(...[make()].filter(Boolean));
    },
    setDeals(n) { // « Les N deals » (ordinateur) et les chiffres de la preuve, quand ils arrivent
      const proof = proofCounts(ctx.offer, ctx.lang);
      q('.home-nums').textContent = proofLine(ui, proof);
      const line = q('.home-all-line');
      if (!n || !allOffer) line?.remove();
      else if (line) line.textContent = allLine(ui, n);
      else q('.home-proof').after(h('a.home-all-line', { href: offersPath(ctx.lang) }, allLine(ui, n)));
      const link = q('.snav-deals');
      if (!n) return link?.remove();
      if (link) { link.textContent = ui.navDeals(n); return; }
      q('.snav').prepend(h('a.snav-deals', { href: '#campagne' }, ui.navDeals(n)));
    },
  };
}
