import * as E from './engine.js?v=4';
import * as A from './art.js?v=4';
import { CARDS, PRODUCTS, SETS, TYPES, RARITY } from './cards.js?v=4';
import { avatar, SKIN, HAIR, SHIRT, APRON, CUTS, HATS, FACES } from './avatar.js?v=4';
import { Shop, DAY } from './shop.js?v=4';
const V = '4';
const $ = q => document.querySelector(q), KEY = 'boutique-tcg-v1';
const eur = v => (Math.round(v * 100) / 100).toLocaleString('fr-FR', { minimumFractionDigits: Number.isInteger(Math.round(v * 100) / 100) ? 0 : 2, maximumFractionDigits: 2 }) + ' €';
const eur0 = v => Math.round(v).toLocaleString('fr-FR') + ' €';
const pl = (n, a, b = a + 's') => `${n} ${n > 1 ? b : a}`;
const load = () => { try { const s = JSON.parse(localStorage.getItem(KEY)); return s?.v === 1 ? E.upgradeSave(s) : null; } catch { return null; } };
let s = load() || E.newGame(), tab = 'shop', speed = 1, filter = 'all', page = 0, paused = false, pack = null;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { toast('Sauvegarde impossible sur cet appareil'); } };
if (s.pending.length) E.recover(s);

const shop = new Shop($('#scene'), {
  tap: c => { if (c === shop.first()) checkout(); else if (c.st === 'queue') toast('Sers d’abord le premier de la file'); },
  change: () => { dayPanel(); hud(); shop.draw(s); }, end: endDay,
});
// ---------- petits outils ----------
let toastT; function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2200); }
const short = c => toast(`Il te manque ${eur(c - s.cash)}`);
let ac; function snd(...f) { if (s.mute) return; try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume?.(); f.forEach((q, i) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * .07; o.type = 'triangle'; o.frequency.value = q; g.gain.setValueAtTime(.09, t); g.gain.exponentialRampToValueAtTime(.001, t + .22); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .24); }); } catch { /* pas de son */ } }
const trend = h => { const a = h.at(-1), b = h.at(-2) ?? a, p = Math.round((a / b - 1) * 100); return `<span class="tr ${p > 0 ? 'up' : p < 0 ? 'dn' : ''}">${p > 0 ? '▲ +' : p < 0 ? '▼ ' : '= '}${p} %</span>`; };
const spark = h => { if (h.length < 2) return ''; const a = Math.min(...h), b = Math.max(...h) - a || 1; return `<svg class="spark" viewBox="0 0 60 22" aria-hidden="true"><polyline points="${h.map((v, i) => `${(i * 56 / (h.length - 1) + 2).toFixed(1)},${(19 - (v - a) / b * 16).toFixed(1)}`).join(' ')}"/></svg>`; };
function sheet(html, cls = '') { $('#sheet').innerHTML = `<div class="box ${cls}">${html}</div>`; $('#sheet').hidden = false; $('#sheet .box').scrollTop = 0; }
const close = () => { $('#sheet').hidden = true; $('#sheet').innerHTML = ''; };
const esc = t => String(t).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const btn = (a, t, c = '', x = '') => `<button class="btn ${c}" data-a="${a}" ${x}>${t}</button>`;
const qty = p => ['coffret', 'display'].includes(PRODUCTS[p].kind) ? [1, 2] : [1, 5, 10];
const basket = b => (b.p ? `${b.n} × ${PRODUCTS[b.p].n}` : E.parseKey(b.card).c.n) + (b.x || []).map(a => ' + ' + PRODUCTS[a].n).join('');
// ---------- affichage ----------
const starsRep = () => { const n = Math.round(s.rep / 10) / 2; return `<span class="rep" aria-label="Réputation ${n} sur 5"><i style="width:${n * 20}%">★★★★★</i>★★★★★</span>`; };
function hud() {
  const d = E.daysToRent(s), late = s.debtUntil && s.cash < 0;
  $('#hud').innerHTML = `<div class="pill">Jour ${s.day}</div><div class="mid">${starsRep()}<span class="rent ${d <= 1 || late ? 'warn' : ''}">${late ? s.day >= s.debtUntil ? 'Dernier jour pour rembourser !' : `Dette : ${pl(s.debtUntil - s.day, 'jour')} pour te rattraper` : s.phase === 'evening' && d === 0 ? 'Loyer payé' : d === 0 ? `Loyer ce soir : ${E.rent(s)} €` : `Loyer dans ${pl(d, 'jour')} : ${E.rent({ day: s.day + d, up: s.up })} €`}</span></div><div class="pill gold ${s.cash < 0 ? 'neg' : ''}">${eur0(s.cash)}</div>`;
  const a = E.xpFor(s.lvl), b = E.xpFor(s.lvl + 1), top = s.lvl >= E.LEVELS.length;
  $('#xp').innerHTML = `<i style="width:${top ? 100 : (s.xp - a) / (b - a) * 100}%"></i><span>Niveau ${s.lvl} · ${E.LEVELS[s.lvl - 1].t}</span><span>${top ? 'Niveau maximum' : `${Math.floor(s.xp - a)}/${b - a} XP`}</span>`;
}
function render() {
  hud(); shop.draw(s); document.body.dataset.phase = s.phase; document.body.dataset.tab = tab;
  const day = s.phase === 'day', live = s.event?.live; if (live) { tab = 'shop'; document.body.dataset.tab = tab; shop.host(s.event, playing); } $('#nav').hidden = day || !!live; $('#scenewrap').hidden = tab !== 'shop' && !day;
  document.querySelectorAll('#nav button').forEach(b => b.setAttribute('aria-current', b.dataset.v === tab ? 'page' : 'false'));
  if (day) return dayPanel();
  $('#panel').innerHTML = { shop: homeView, stock: stockView, cards: cardsView, album: albumView, more: moreView }[tab]();
}
const go = () => E.eventTonight(s) ? btn('evgo', 'Lancer la soirée tournoi', 'main') : s.phase === 'morning' ? btn('open', 'Ouvrir la boutique', 'main') : btn('next', 'Jour suivant', 'main');
function homeView() {
  if (s.event?.live) return eventPanel();
  const empty = E.pids(s).filter(p => PRODUCTS[p].kind === 'booster' && s.shelf[p] + s.reserve[p] < 12), dear = E.pids(s).filter(p => s.shelf[p] + s.reserve[p] > 0 && s.price[p] / E.market(s, p) > 1.12), low = E.pids(s).filter(p => s.shelf[p] + s.reserve[p] > 0 && s.price[p] / E.market(s, p) < .92);
  const tips = [];
  if (s.cash >= 0) {
    if (empty.length) tips.push(['stock', `Stock faible : ${empty.map(p => PRODUCTS[p].n).join(', ')}`]);
    if (dear.length) tips.push(['stock', `Au-dessus du marché : ${dear.map(p => PRODUCTS[p].n).join(', ')}`]);
    if (low.length) tips.push(['stock', `Vendu trop bas : ${low.map(p => PRODUCTS[p].n).join(', ')}`]);
    if (s.lvl >= 5 && !s.up.room) tips.push(['more', 'Tu peux agrandir la salle (onglet Plus)']);
    if (s.showcase.length < E.slots(s) && Object.keys(s.cards).length) tips.push(['cards', `Il reste ${pl(E.slots(s) - s.showcase.length, 'place')} en vitrine`]);
  }
  const news = s.news.filter(n => n.end >= s.day);
  return `${s.cash < 0 ? `<div class="note bad"><b>Tu es à découvert de ${eur(-s.cash)}</b>Repasse au-dessus de 0 € avant la fin du jour ${s.debtUntil}, sinon c’est la faillite. Tu peux vendre des cartes ou du stock au grossiste.</div>` : ''}
  <div class="news"><h2>Actualités du marché</h2>${news.length ? news.map(n => `<p><span class="tr ${n.up ? 'up' : 'dn'}">${n.up ? '▲' : '▼'}</span>${n.txt}${n.day === s.day ? ' <em>nouveau</em>' : ''}</p>`).join('') : '<p class="muted">Rien de spécial aujourd’hui.</p>'}</div>
  ${s.event ? `<button class="tip" data-a="event">Tournoi ${s.event.day === s.day ? 'ce soir' : 'demain soir'} · entrée ${s.event.fee} €<span aria-hidden="true">›</span></button>` : E.eventReady(s) && E.eventDay(s) >= (s.nextEvent || 0) ? '<button class="tip" data-a="event">Organiser une soirée tournoi<span aria-hidden="true">›</span></button>' : ''}
  ${tips.map(([v, t]) => `<button class="tip" data-a="tab" data-v="${v}">${t}<span aria-hidden="true">›</span></button>`).join('')}${go()}`;
}
function stockView() {
  return `<div class="bar"><span>Tous les prix :</span>${[[.95, '−5 %'], [1, 'Marché'], [1.05, '+5 %'], [1.1, '+10 %']].map(([f, t]) => btn('all', t, 'sm', `data-v="${f}"`)).join('')}</div>` +
    E.pids(s).map(p => { const mk = E.market(s, p), r = s.price[p] / mk, c = E.wholesale(s, p), qs = qty(p); return `<section class="row">${A.productSvg(p)}<div class="grow"><h3>${PRODUCTS[p].n}</h3>
    <div class="line"><span>Marché <b>${eur(mk)}</b></span>${trend(s.hp[p])}${spark(s.hp[p])}</div>
    <div class="line"><span>Rayon <b>${s.shelf[p]}/${E.cap(s, p)}</b></span><span>Réserve <b>${s.reserve[p]}</b></span></div>
    <div class="line price"><span>Ton prix</span><button class="rnd" data-a="pr" data-p="${p}" data-v="-1" aria-label="Baisser le prix">−</button><b class="pv ${r > 1.12 ? 'dn' : r < .92 ? 'low' : 'up'}">${eur(s.price[p])}</b><button class="rnd" data-a="pr" data-p="${p}" data-v="1" aria-label="Augmenter le prix">+</button><small>${r > 1.005 ? '+' : ''}${Math.round((r - 1) * 100)} %</small></div>
    ${`<div class="line buy">${qs.map(q => btn('buy', `+${q}<small>${eur(c * q)}</small>`, 'sm buyb', `data-p="${p}" data-v="${q}" ${c * q > s.cash ? 'aria-disabled="true"' : ''}`)).join('')}</div>`}
    <div class="line acts">${s.bought[p] && s.reserve[p] ? btn('back', 'Annuler 1 achat', 'link', `data-p="${p}"`) : ''}${PRODUCTS[p].packs && s.shelf[p] + s.reserve[p] ? btn('openp', 'Ouvrir pour ma collection', 'link', `data-p="${p}"`) : ''}${s.cash < 0 && s.shelf[p] + s.reserve[p] ? btn('dump', `Revendre 1 · ${eur(E.wholesale(s, p) * .8)}`, 'sm ghost', `data-p="${p}"`) : ''}</div></div></section>`; }).join('');
}
function cardsView() {
  const ks = Object.keys(s.cards).filter(k => { const { c, shiny } = E.parseKey(k); return filter === 'all' || c.set === filter || (filter === 'new' && !E.inAlbum(s, k)) || (filter === 'star' && (c.r > 1 || shiny)); }).sort((a, b) => E.cardValue(s, b) - E.cardValue(s, a));
  const bulk = E.bulkKeys(s), bv = bulk.reduce((a, k) => a + E.dealerValue(s, k) * s.cards[k], 0);
  return `<h2>Vitrine <small>${s.showcase.length}/${E.slots(s)}</small></h2><div class="case">${Array.from({ length: E.slots(s) }, (_, i) => { const x = s.showcase[i]; if (!x) return '<div class="slot">Libre</div>'; const r = x.price / E.cardValue(s, x.k); return `<div class="cslot"><button class="plain" data-a="uncase" data-v="${i}" aria-label="Retirer de la vitrine">${A.cardSvg(x.k)}</button><b class="pv ${r > 1.12 ? 'dn' : r < .92 ? 'low' : 'up'}">${eur(x.price)}</b><div><button class="rnd" data-a="cp" data-i="${i}" data-v="-1" aria-label="Baisser">−</button><button class="rnd" data-a="cp" data-i="${i}" data-v="1" aria-label="Augmenter">+</button></div><small>marché ${eur(E.cardValue(s, x.k))}</small></div>`; }).join('')}</div>
  <h2>Mes cartes <small>${Object.values(s.cards).reduce((a, b) => a + b, 0)}</small></h2><div class="bar">${[['all', 'Toutes'], ['new', 'Pas dans l’album'], ['star', 'Rares'], ['c', 'Créatures'], ['p', 'Pirates']].map(([v, t]) => `<button class="btn sm ${filter === v ? 'on' : ''}" data-a="filter" data-v="${v}" aria-pressed="${filter === v}">${t}</button>`).join('')}</div>
  ${bulk.length ? btn('bulk', `Vendre les doublons communs au grossiste · ${eur(bv)}`, 'wide') : ''}
  ${ks.length ? `<div class="grid">${ks.map(k => `<button class="plain cc" data-a="card" data-k="${k}">${A.cardSvg(k)}${s.cards[k] > 1 ? `<i>×${s.cards[k]}</i>` : ''}<span>${eur(E.cardValue(s, k))}</span></button>`).join('')}</div>` : `<p class="muted ctr">${Object.keys(s.cards).length ? 'Aucune carte dans ce filtre.' : 'Ouvre un booster depuis l’onglet Stock pour trouver tes premières cartes.'}</p>`}`;
}
function albumView() {
  const n = Object.keys(s.album).length, ids = Array.from({ length: 10 }, (_, i) => page * 10 + i), have = ids.filter(i => s.album[i]).length;
  return `<h2>Mon album <small>${n}/60</small></h2><div class="bar">${[0, 1, 2, 3, 4, 5].map(p => `<button class="btn sm ${p === page ? 'on' : ''}" data-a="page" data-v="${p}" aria-pressed="${p === page}">${p < 3 ? 'Créat.' : 'Pirates'} ${p % 3 + 1}${E.pageDone(s, p) ? ' ✓' : ''}</button>`).join('')}</div>
  <p class="muted ctr">${E.pageDone(s, page) ? 'Page complète : +2 clients par jour !' : `${have}/10 · une page complète attire 2 clients de plus par jour`}</p>
  <div class="grid alb">${ids.map(i => s.album[i] ? `<button class="plain" data-a="acard" data-v="${i}">${A.cardSvg(s.album[i])}</button>` : `<div class="hole"><b>?</b><span>${CARDS[i].num}/30</span><small>${A.stars(CARDS[i].r)}</small></div>`).join('')}</div>`;
}
function moreView() {
  const lock = u => s.lvl < (u.lvl || 1) ? `Niveau ${u.lvl}` : u.need && !s.up[u.need] ? `D’abord : ${E.UPGRADES[u.need].n.toLowerCase()}` : '';
  return `<section class="row me"><div class="mini">${avatar(s.look, '-150 -80 310 300')}</div><div class="grow"><h3>${esc(s.look.name)}</h3><p>Niveau ${s.lvl} · ${E.LEVELS[s.lvl - 1].t}</p><div class="line">${btn('look', 'Personnaliser', 'sm')}${btn('levels', 'Voir les niveaux', 'sm')}</div></div></section>
  ${btn('flow', 'Mes clients et mon loyer', 'wide')}${btn('event', E.eventReady(s) ? 'Soirée tournoi' : `Soirée tournoi · niveau ${E.EVENT_LVL} et 4 tables`, 'wide')}
  <h2>Améliorer la boutique</h2>${Object.entries(E.UPGRADES).map(([k, u]) => `<section class="row"><div class="grow"><h3>${u.n}</h3><p>${u.d}</p>${s.up[k] ? '<b class="pv up">Installée</b>' : lock(u) ? `<b class="lock">${lock(u)}</b>` : btn('up', `Acheter · ${u.cost} €`, 'sm', `data-v="${k}" ${s.cash < u.cost ? 'aria-disabled="true"' : ''}`)}</div></section>`).join('')}
  <h2>Partie</h2><section class="row"><div class="grow"><p>Record : <b>jour ${s.best || s.day}</b> · version ${V}</p><div class="line">${btn('help', 'Comment jouer', 'sm')}${btn('mute', s.mute ? 'Activer le son' : 'Couper le son', 'sm')}${btn('reset', 'Recommencer', 'sm ghost')}</div></div></section>`;
}
// ---------- journée ----------
function dayPanel() {
  if (s.phase !== 'day') return;
  const c = shop.first(), b = c?.b, n = shop.queue.length;
  $('#panel').innerHTML = `<div class="dayb"><div class="time"><i id="tbar" style="width:${(shop.t / DAY * 100).toFixed(1)}%"></i><span>${shop.t > 0 ? 'Boutique ouverte' : 'Fermeture : derniers clients'}</span></div>${btn('speed', '×' + speed, 'sm', 'aria-label="Vitesse"')}${btn('pause', paused ? '▶' : '❚❚', 'sm', `aria-label="${paused ? 'Reprendre' : 'Pause'}"`)}${btn('express', 'Commander', 'sm')}</div>
  <button class="btn main cash" data-a="cash" ${b ? '' : 'aria-disabled="true"'}>${b ? `Encaisser ${eur(b.total)}<small>${basket(b)}${n > 1 ? ` · ${n - 1} en attente` : ''}</small>` : 'En attente de clients<small>Remplis tes rayons pendant ce temps</small>'}</button>
  <div class="tiles" style="--n:${Math.ceil((E.pids(s).length + 1) / 2)}">${E.pids(s).map(p => { const f = s.shelf[p] / E.cap(s, p), can = s.reserve[p] > 0 && f < 1; return `<button class="tile ${f === 0 && !s.reserve[p] && PRODUCTS[p].kind !== 'booster' ? 'none' : f === 0 ? 'zero' : f <= .3 ? 'few' : ''} ${can ? 'can' : ''}" data-a="fill" data-p="${p}" aria-label="${s.reserve[p] ? 'Remplir' : 'Commander'} ${PRODUCTS[p].n}">${A.productSvg(p)}<span><b>${s.shelf[p]}/${E.cap(s, p)}</b><small>${s.reserve[p] ? 'Réserve ' + s.reserve[p] : '+ Acheter'}</small></span></button>`; }).join('')}<button class="tile ${s.showcase.length ? '' : 'few'}" data-a="vitrine" aria-label="Remplir la vitrine">${A.cardBack('p')}<span><b>${s.showcase.length}/${E.slots(s)}</b><small>Vitrine</small></span></button></div>`;
}
function express() { // le temps s'arrête tant que cette fenêtre est ouverte
  const top = $('#sheet .box')?.scrollTop || 0;
  sheet(`<h1>Livraison express</h1><p>Tu as <b>${eur(s.cash)}</b> · livré tout de suite, 10 % plus cher que le matin ou le soir</p>${E.pids(s).map(p => `<section class="row xp">${A.productSvg(p)}<div class="grow"><h3>${PRODUCTS[p].n}</h3><div class="line"><span>Rayon <b>${s.shelf[p]}/${E.cap(s, p)}</b></span><span>Réserve <b>${s.reserve[p]}</b></span></div><div class="line buy">${(qty(p)).map(q => btn('xbuy', `+${q}<small>${eur(E.buyCost(s, p, q))}</small>`, 'sm buyb', `data-p="${p}" data-v="${q}" ${E.buyCost(s, p, q) > s.cash ? 'aria-disabled="true"' : ''}`)).join('')}</div></div></section>`).join('')}${btn('close', 'Retour à la boutique', 'main stick')}`);
  $('#sheet .box').scrollTop = top;
}
function vitrine() { // en journée : le temps s'arrête aussi
  const top = $('#sheet .box')?.scrollTop || 0, free = E.slots(s) - s.showcase.length, ks = Object.keys(s.cards).sort((a, b) => E.cardValue(s, b) - E.cardValue(s, a)).slice(0, 40);
  sheet(`<h1>Vitrine <small>${s.showcase.length}/${E.slots(s)}</small></h1>${s.showcase.length ? `<div class="case">${s.showcase.map((x, i) => { const r = x.price / E.cardValue(s, x.k); return `<div class="cslot"><button class="plain" data-a="vout" data-v="${i}" aria-label="Retirer de la vitrine">${A.cardSvg(x.k)}</button><b class="pv ${r > 1.12 ? 'dn' : r < .92 ? 'low' : 'up'}">${eur(x.price)}</b><div><button class="rnd" data-a="vcp" data-i="${i}" data-v="-1" aria-label="Baisser">−</button><button class="rnd" data-a="vcp" data-i="${i}" data-v="1" aria-label="Augmenter">+</button></div></div>`; }).join('')}</div>` : ''}
  <p>${!ks.length ? 'Tu n’as plus de carte à exposer. Ouvre des boosters ce soir pour en trouver.' : free ? `Touche une carte pour l’exposer · ${pl(free, 'place libre', 'places libres')}` : 'La vitrine est pleine. Touche une carte exposée pour la retirer.'}</p>
  <div class="grid">${ks.map(k => `<button class="plain cc" data-a="vput" data-k="${k}">${A.cardSvg(k)}${s.cards[k] > 1 ? `<i>×${s.cards[k]}</i>` : ''}<span>${eur(E.cardValue(s, k))}</span></button>`).join('')}</div>${btn('close', 'Retour à la boutique', 'main stick')}`);
  $('#sheet .box').scrollTop = top;
}
// ---------- personnage et niveaux ----------
function lookSheet() {
  const l = s.look, top = $('#sheet .opts')?.scrollTop || 0;
  const sw = (t, k, a) => `<h3>${t}</h3><div class="sws">${a.map((c, i) => `<button class="sw" style="background:${c}" data-a="setlook" data-k="${k}" data-v="${i}" aria-label="${t} ${i + 1}" aria-pressed="${l[k] === i}"></button>`).join('')}</div>`;
  const op = (t, k, a) => `<h3>${t}</h3><div class="sws">${a.map((o, i) => { const [n, lv] = [].concat(o), no = s.top < (lv || 1); return `<button class="btn sm ${l[k] === i ? 'on' : ''}" data-a="setlook" data-k="${k}" data-v="${i}" ${no ? `aria-disabled="true" data-l="${lv}"` : ''} aria-pressed="${l[k] === i}">${n}${no ? ` · niv. ${lv}` : ''}</button>`; }).join('')}</div>`;
  sheet(`<div class="who">${avatar(l)}</div><label class="nm">Prénom <input id="nm" maxlength="10" value="${esc(l.name)}" autocomplete="off" enterkeyhint="done"></label><div class="opts">${op('Coiffure', 'hair', CUTS)}${sw('Cheveux', 'hc', HAIR)}${sw('Peau', 'skin', SKIN)}${op('Chapeau', 'hat', HATS)}${op('Visage', 'face', FACES)}${sw('Haut', 'shirt', SHIRT)}${sw('Tablier et chapeau', 'apron', APRON)}</div>${btn('close', 'C’est tout moi', 'main')}`, 'look');
  $('#sheet .opts').scrollTop = top;
}
const levels = () => sheet(`<h1>Tes niveaux</h1><p>Tu gagnes de l’XP à chaque client servi, à chaque journée terminée et pour chaque nouvelle carte de ton album.</p>${E.LEVELS.map((l, i) => `<section class="row lv ${i + 1 <= s.lvl ? 'got' : ''}"><b class="num">${i + 1}</b><div class="grow"><h3>${l.t}${i + 1 === s.lvl ? ' · toi' : ''}</h3><p>${l.d.join(' · ')}</p>${l.soon ? '<small class="soon">${l.soon} : prochaine étape du jeu</small>' : ''}</div></section>`).join('')}${btn('close', 'Fermer', 'main stick')}`);
function levelUp() {
  const got = E.LEVELS.slice(s.lvlSeen, s.lvl); s.lvlSeen = s.lvl; save(); snd(523, 659, 784, 1046);
  sheet(`<div class="milo">${avatar(s.look)}</div><h1>Niveau ${s.lvl} !</h1><p>Tu deviens <b>${E.LEVELS[s.lvl - 1].t}</b>.</p><ul class="help">${got.flatMap(l => l.d.map(d => `<li>${d}${l.soon === d ? ' <em>prochaine étape du jeu</em>' : ''}</li>`)).join('')}</ul>${btn('close', 'Super !', 'main')}`);
}
function flow() {
  const t = E.traffic(s), n = Math.round(t.reduce((a, x) => a + x[1], 0)), d = E.daysToRent(s), w = s.day + d;
  sheet(`<h1>Mes clients et mon loyer</h1><h2>Environ ${n} clients par jour</h2><table>${t.map(([a, b]) => `<tr><td>${a}</td><td>${b ? '+' : ''}${Math.round(b)}</td></tr>`).join('')}</table>
  <p class="say">La réputation monte quand tu sers un client. Elle baisse s’il trouve un prix trop haut, un rayon vide, ou s’il attend trop longtemps.</p>
  <h2>Loyer : tous les 7 jours</h2><table>${[0, 7, 14, 21].map(k => `<tr><td>Soir du jour ${w + k}</td><td>${E.rent({ day: w + k, up: s.up })} €</td></tr>`).join('')}</table><p class="say">S’y ajoutent ${E.DAILY_BILLS} € de factures chaque soir.${s.up.room ? ' Ta salle de jeu compte pour 60 € dans le loyer.' : ''} À découvert, tu as ${E.GRACE} jours pour revenir au-dessus de 0 €.</p>${btn('close', 'Fermer', 'main')}`);
}
function checkout() {
  const c = shop.first(); if (!c) return; const lv = s.lvl; E.cashIn(s, c.b); shop.served(c, '+' + eur(c.b.total), s); if (s.lvl > lv) toast(`Niveau ${s.lvl} ! À découvrir ce soir`); snd(660, 990); s.tuto = false; save(); hud(); dayPanel();
}
function startDay(resume) { if (!resume) E.openShop(s); tab = 'shop'; paused = false; shop.start(s); save(); render(); }
function endDay() {
  E.closeShop(s); save(); render(); snd(523, 659, 784); const d = s.last, net = d.sales + d.dealer + (d.event || 0) - d.spent - d.bills - d.rent;
  const adv = [[d.dear, `${pl(d.dear, 'client')} ont trouvé tes prix trop hauts. Vise +5 % au-dessus du marché.`], [d.empty, `${pl(d.empty, 'client')} n’ont pas trouvé leur produit. Commande plus et remplis les rayons.`], [d.wait, `${pl(d.wait, 'client')} ont trop attendu à la caisse.`]].sort((a, b) => b[0] - a[0])[0];
  sheet(`<div class="milo">${avatar(s.look)}</div><h1>Bilan du jour ${s.day}</h1><table>${[['Ventes', d.sales], ['Tournoi', d.event || 0], ['Grossiste', d.dealer], ['Commandes', -d.spent], ['Factures', -d.bills], ['Loyer', -d.rent]].filter(x => x[1]).map(([t, v]) => `<tr><td>${t}</td><td>${v > 0 ? '+' : '−'}${eur(Math.abs(v))}</td></tr>`).join('')}<tr class="tot"><td>Résultat</td><td class="${net < 0 ? 'dn' : 'up'}">${net < 0 ? '−' : '+'}${eur(Math.abs(net))}</td></tr></table>
  <p>${pl(d.clients, 'client')} · ${pl(d.sold, 'article vendu', 'articles vendus')}<br>Réputation ${d.rep >= 0 ? '+' : '−'}${Math.abs(d.rep / 20).toFixed(1).replace('.', ',')} ★</p><p class="say">${s.cash < 0 ? `Il manque ${eur(-s.cash)}. Il faut revenir au-dessus de 0 € avant la fin du jour ${s.debtUntil} !` : adv[0] > 1 ? adv[1] : 'Belle journée, les clients sont repartis contents !'}</p>${btn('close', 'Continuer', 'main')}`);
}
function gameOver() {
  sheet(`<h1>Faillite…</h1><p>Ta boutique a tenu <b>${pl(s.day, 'jour')}</b>. Record : jour ${s.best}.</p><p>Tu gardes ton album (${Object.keys(s.album).length}/60 cartes) pour ta prochaine boutique.</p>${btn('restart', 'Ouvrir une nouvelle boutique', 'main')}`, 'over'); snd(392, 330, 262);
}
// ---------- soirée tournoi ----------
let plan = { fee: 5, lots: {} }, playing = false;
const lotTxt = l => Object.entries(l).filter(x => x[1]).map(([p, n]) => `${n} × ${PRODUCTS[p].n}`).join(', ');
function eventSheet() {
  if (!E.eventReady(s)) return sheet(`<h1>Soirée tournoi</h1><p>8 joueurs, une entrée payante, des lots à gagner. Il te faut le <b>niveau ${E.EVENT_LVL}</b> et les <b>4 tables</b>.</p><p class="say">Tu es niveau ${s.lvl}, avec ${pl(E.tables(s), 'table')}.</p>${btn('close', 'Fermer', 'main')}`);
  if (s.event) return sheet(`<h1>Tournoi ${s.event.day === s.day ? 'ce soir' : 'demain soir'}</h1><p>Entrée : <b>${s.event.fee} €</b><br>Lots : <b>${lotTxt(s.event.lots)}</b></p><p class="say">Il commence après la fermeture de la boutique.</p>${btn('close', 'Fermer', 'main')}${btn('evno', 'Annuler et reprendre les lots', 'wide ghost')}`);
  if (E.eventDay(s) < (s.nextEvent || 0)) return sheet(`<h1>Soirée tournoi</h1><p>Les joueurs se reposent. Prochain tournoi possible le <b>jour ${s.nextEvent}</b>.</p>${btn('close', 'Fermer', 'main')}`);
  const ids = E.pids(s).filter(p => PRODUCTS[p].kind !== 'drink' && s.shelf[p] + s.reserve[p]), top = $('#sheet .box')?.scrollTop || 0;
  for (const p of Object.keys(plan.lots)) plan.lots[p] = Math.min(plan.lots[p], s.shelf[p] + s.reserve[p]);
  const v = E.prizeValue(s, plan.lots), t = E.turnout(s, plan.fee, plan.lots), any = v > 0;
  sheet(`<h1>Soirée tournoi</h1><p>${s.phase === 'morning' ? 'Ce soir' : 'Demain soir'}, après la fermeture</p><h3>Prix d’entrée</h3><div class="sws mid4">${E.FEES.map(f => `<button class="btn sm ${plan.fee === f ? 'on' : ''}" data-a="evfee" data-v="${f}" aria-pressed="${plan.fee === f}">${f} €</button>`).join('')}</div>
  <p class="say">${!any ? 'Ajoute des lots pour attirer des joueurs.' : t < 4.5 ? '<b class="dn">Peu d’inscrits attendus.</b> Sous 4 joueurs, le tournoi est annulé.' : t < 7 ? `<b class="low">Environ ${Math.round(t)} joueurs attendus.</b>` : '<b class="up">Salle pleine attendue !</b>'}</p>
  <h3>Lots, pris dans ton stock</h3>${ids.map(p => `<div class="lot">${A.productSvg(p)}<span>${PRODUCTS[p].n}<small>${s.shelf[p] + s.reserve[p]} en stock</small></span><button class="rnd" data-a="evlot" data-p="${p}" data-v="-1" aria-label="Retirer un lot : ${PRODUCTS[p].n}">−</button><b>${plan.lots[p] || 0}</b><button class="rnd" data-a="evlot" data-p="${p}" data-v="1" aria-label="Ajouter un lot : ${PRODUCTS[p].n}">+</button></div>`).join('') || '<p>Ton stock est vide.</p>'}
  <table><tr><td>Valeur des lots</td><td>${eur(v)}</td></tr><tr><td>Entrées si c’est complet</td><td>${eur(plan.fee * 8)}</td></tr><tr><td>Organisation</td><td>−${E.EVENT_COST} €</td></tr></table>
  ${btn('evok', 'Annoncer le tournoi', 'main stick', any && s.cash >= E.EVENT_COST ? '' : 'aria-disabled="true"')}${btn('close', 'Plus tard', 'wide ghost')}`);
  $('#sheet .box').scrollTop = top;
}
const ROUND = ['Quarts de finale', 'Demi-finales', 'Finale'];
function eventPanel() {
  const e = s.event, k = e.rounds.length - 1, over = k === 3, r = over ? 2 : k, c = e.rounds[r], w = e.rounds[r + 1], nm = i => i === null ? '<i>sans adversaire</i>' : e.players[i].n;
  return `<div class="news"><h2>${ROUND[r]}</h2><div class="duels">${Array.from({ length: c.length / 2 }, (_, i) => `<p>${[c[2 * i], c[2 * i + 1]].map(x => w && x !== null && w[i] === x ? `<b class="up">${nm(x)} ✓</b>` : nm(x)).join('<span>contre</span>')}</p>`).join('')}</div></div>
  ${btn(over ? 'evend' : 'evround', playing ? 'Les parties sont en cours…' : over ? 'Remettre les lots' : `Jouer ${['les quarts', 'les demi-finales', 'la finale'][k]}`, 'main', playing ? 'aria-disabled="true"' : '')}`;
}
function eventEnd() {
  const r = E.endEvent(s); shop.reset(); save(); render(); snd(523, 659, 784, 1046); const net = E.cents(r.fees + r.drinks + r.shop - r.cost - E.EVENT_COST);
  sheet(`<h1>${r.winner.n} gagne le tournoi !</h1><div class="champ"><svg viewBox="-40 -78 80 84">${A.person(r.winner.v)}</svg></div><p>Lots remis : ${lotTxt(r.lots)}</p><table>${[[`Entrées (${r.n} joueurs)`, r.fees], ['Boissons', r.drinks], ['Boosters vendus', r.shop], ['Coût d’achat des lots', -r.cost], ['Organisation', -E.EVENT_COST]].filter(x => x[1]).map(([t, v]) => `<tr><td>${t}</td><td>${v > 0 ? '+' : '−'}${eur(Math.abs(v))}</td></tr>`).join('')}<tr class="tot"><td>Résultat</td><td class="${net < 0 ? 'dn' : 'up'}">${net < 0 ? '−' : '+'}${eur(Math.abs(net))}</td></tr></table>
  <p class="say">${['Les joueurs ont trouvé les lots bien maigres.', 'Une soirée correcte. De plus beaux lots marqueraient les esprits.', 'Une super soirée, tout le quartier en parle&nbsp;!'][r.mood]}${r.buzz ? `<br>Demain : environ ${pl(r.buzz, 'client')} de plus.` : ''}</p>${btn('close', 'Continuer', 'main')}`);
}
// ---------- boosters ----------
function openPack(p) { const cards = E.openPack(s, p); if (!cards) return; save(); pack = { p, cards, i: -1, fresh: cards.map((k, i) => !E.inAlbum(s, k) && cards.findIndex(x => E.albumId(x) === E.albumId(k)) === i) }; packView(); }
function packView() {
  const { p, cards, i } = pack, total = cards.reduce((a, k) => a + E.cardValue(s, k), 0);
  if (i < 0) return sheet(`<h1>${PRODUCTS[p].n}</h1><button class="plain bigpack" data-a="flip" aria-label="Ouvrir">${A.productSvg(p)}</button><p>Touche pour ouvrir</p>`, 'pack');
  if (i < cards.length) { const k = cards[i], { c, shiny } = E.parseKey(k); snd(...(c.r > 1 || shiny ? [523, 659, 784, 1046] : [440 + c.r * 120]));
    return sheet(`<p class="cnt">${i + 1}/${cards.length}</p><button class="plain reveal r${c.r}" data-a="flip" aria-label="Carte suivante">${A.cardSvg(k)}</button><h1>${c.n}</h1><p><b>${RARITY[c.r]}${shiny ? ' brillante' : ''}</b> · ${eur(E.cardValue(s, k))}${pack.fresh[i] ? ' · <em>nouvelle !</em>' : ''}</p>${cards.length > 5 ? btn('skip', 'Tout voir', 'sm ghost') : ''}`, 'pack'); }
  const nw = [...new Set(cards.filter((k, j) => pack.fresh[j] && s.cards[k] && !E.inAlbum(s, k)))];
  sheet(`<h1>Ton ouverture</h1><p>Valeur du marché : <b>${eur(total)}</b> · prix d’achat : ${eur(E.wholesale(s, p))}</p><div class="grid five">${cards.map((k, j) => `<div class="cc">${A.cardSvg(k)}${pack.fresh[j] ? '<i>nouv.</i>' : ''}<span>${eur(E.cardValue(s, k))}</span></div>`).join('')}</div>${nw.length ? btn('albnew', `Ranger ${pl(nw.length, 'nouvelle carte', 'nouvelles cartes')} dans l’album`, 'main') : ''}${s.shelf[p] + s.reserve[p] ? btn('openp', `En ouvrir un autre (${s.shelf[p] + s.reserve[p]})`, 'wide', `data-p="${p}"`) : ''}${btn('packend', nw.length ? 'Décider plus tard' : 'Terminer', 'wide ghost')}`, 'pack'); 
}
function cardSheet(k, alb) {
  const { c, shiny } = E.parseKey(k), v = E.cardValue(s, k), h = s.hc[c.id].map(x => x * (shiny ? E.SHINY : 1)), old = E.inAlbum(s, k);
  sheet(`<div class="big">${A.cardSvg(k)}</div><h1>${c.n}</h1><p>${RARITY[c.r]}${shiny ? ' brillante' : ''} · ${TYPES[c.type].n}</p><div class="line ctr"><span>Cote <b>${eur(v)}</b></span>${trend(h)}${spark(h)}</div>
  ${alb ? btn('unalb', 'Retirer de l’album', 'wide', `data-v="${c.id}"`) : `${old !== k ? btn('toalb', old ? 'Remplacer dans l’album' : 'Garder dans l’album', 'main', `data-k="${k}"`) : ''}${s.showcase.length < E.slots(s) ? btn('tocase', `Mettre en vitrine · ${eur(v * 1.05)}`, 'wide', `data-k="${k}"`) : '<p class="muted">La vitrine est pleine.</p>'}${btn('deal', `Vendre au grossiste · ${eur(E.dealerValue(s, k))}`, 'wide', `data-k="${k}"`)}`}${btn('close', 'Fermer', 'wide ghost')}`);
}
function help() {
  sheet(`<div class="milo">${avatar(s.look)}</div><h1>Bienvenue dans ta boutique !</h1><ul class="help"><li><b>Le matin</b>, lis les actualités, commande des boosters et ajuste tes prix. Le marché bouge tous les jours.</li><li><b>La journée</b>, touche « Encaisser » pour servir la file et touche un produit pour remplir le rayon. En rupture ? Commande en express, 10 % plus cher.</li><li><b>Le soir</b>, refais ton stock, ouvre des boosters, complète ton album ou expose tes cartes rares en vitrine.</li><li><b>Gagne de l’XP</b> pour débloquer des accessoires, puis une salle avec des tables de jeu.</li><li><b>Tous les 7 jours</b>, le loyer tombe et il augmente. À découvert plus de 3 jours, c’est la faillite !</li></ul>${btn('close', 'C’est parti', 'main')}`);
}
// ---------- actions ----------
const act = {
  tab: d => { tab = d.v; render(); scrollTo(0, 0); $('#panel').scrollTop = 0; }, close: () => { close(); render(); if (s.phase !== 'day' && s.lvl > s.lvlSeen && !s.over) levelUp(); },
  open: () => { if (!E.pids(s).some(p => s.shelf[p] + s.reserve[p]) && !s.showcase.length && !d_ok) { d_ok = true; return toast('Tes rayons sont vides ! Touche encore pour ouvrir quand même.'); } d_ok = false; startDay(); },
  next: () => { if (!E.nextDay(s)) { save(); return gameOver(); } tab = 'shop'; save(); render(); const n = s.news.find(x => x.day === s.day); if (n) toast('Nouvelle actualité du marché'); },
  all: d => { E.priceAll(s, +d.v); toast('Tous les prix sont à jour'); }, pr: d => E.setPrice(s, d.p, s.price[d.p] + d.v * E.priceStep(s.price[d.p] - (d.v < 0 ? .01 : 0))),
  cp: d => { const x = s.showcase[d.i]; x.price = Math.max(.05, E.cents(x.price + d.v * E.priceStep(x.price - (d.v < 0 ? .01 : 0)))); },
  buy: d => { if (E.buy(s, d.p, +d.v)) snd(520); else short(E.buyCost(s, d.p, +d.v)); }, back: d => E.giveBack(s, d.p, 1), dump: d => { const v = E.dumpSealed(s, d.p); if (v) toast(`Vendu ${eur(v)}`); },
  openp: d => openPack(d.p), flip: () => { pack.i++; packView(); }, skip: () => { pack.i = pack.cards.length; packView(); },
  albnew: () => { [...new Set(pack.cards)].forEach(k => { if (!E.inAlbum(s, k)) E.toAlbum(s, k); }); pack = null; close(); toast('Cartes rangées dans l’album'); }, packend: () => { pack = null; close(); },
  card: d => cardSheet(d.k), acard: d => cardSheet(s.album[d.v], true), filter: d => { filter = d.v; }, page: d => { page = +d.v; },
  toalb: d => { E.toAlbum(s, d.k); close(); toast('Carte rangée dans l’album'); }, unalb: d => { E.fromAlbum(s, d.v); close(); }, tocase: d => { E.toShowcase(s, d.k); close(); }, uncase: d => E.fromShowcase(s, +d.v),
  deal: d => { const v = E.sellDealer(s, d.k); close(); toast(`Vendue ${eur(v)}`); snd(660, 880); }, bulk: () => { let v = 0; E.bulkKeys(s).forEach(k => { v += E.sellDealer(s, k, 999); }); toast(`Doublons vendus : ${eur(v)}`); snd(660, 880); },
  up: d => { if (E.buyUpgrade(s, d.v)) { E.restockAll(s); if (d.v === 'room') { tab = 'shop'; $('#panel').scrollTop = 0; } toast('Amélioration installée !'); snd(523, 784); } else short(E.UPGRADES[d.v].cost); }, help, mute: () => { s.mute = !s.mute; },
  reset: () => sheet(`<h1>Recommencer ?</h1><p>Ta boutique repart de zéro. Ton album est conservé.</p>${btn('restart', 'Oui, recommencer', 'main')}${btn('close', 'Annuler', 'wide ghost')}`),
  restart: () => { const m = s.mute; s = E.newGame(s.album, Math.max(s.best, s.day), s.runs + 1, s.look, s.top); s.mute = m; tab = 'shop'; shop.reset(); close(); },
  look: lookSheet, levels, flow, setlook: d => { if (d.l) return toast(`Débloqué au niveau ${d.l}`); s.look[d.k] = +d.v; lookSheet(); },
  event: eventSheet, evfee: d => { plan.fee = +d.v; eventSheet(); }, evlot: d => { plan.lots[d.p] = Math.max(0, Math.min(s.shelf[d.p] + s.reserve[d.p], (plan.lots[d.p] || 0) + +d.v)); eventSheet(); },
  evok: () => { if (!E.prizeValue(s, plan.lots)) return toast('Ajoute au moins un lot'); if (s.cash < E.EVENT_COST) return short(E.EVENT_COST); if (E.planEvent(s, plan.fee, plan.lots)) { close(); snd(523, 784); toast('Tournoi annoncé !'); } },
  evno: () => { E.cancelEvent(s); close(); toast('Tournoi annulé, lots remis en réserve'); },
  evgo: () => { const r = E.startEvent(s); tab = 'shop'; if (r.ok) snd(523, 659, 784); else sheet(`<h1>Tournoi annulé</h1><p>${r.n ? `Seulement ${pl(r.n, 'inscrit')}` : 'Aucun inscrit'} : il faut au moins 4 joueurs. Tes lots retournent en réserve.</p><p class="say">Baisse le prix d’entrée ou propose de plus beaux lots.</p>${btn('close', 'Continuer', 'main')}`); },
  evround: () => { if (playing) return; playing = true; setTimeout(() => { playing = false; E.playRound(s); snd(660, 880); save(); render(); }, 2600); }, evend: eventEnd,
  vitrine, vput: d => { if (E.toShowcase(s, d.k)) snd(520); else toast('La vitrine est pleine'); vitrine(); }, vout: d => { E.fromShowcase(s, +d.v); vitrine(); }, vcp: d => { act.cp(d); vitrine(); },
  cash: checkout, express, xbuy: d => { if (E.buy(s, d.p, +d.v)) { E.restock(s, d.p); snd(520); } else short(E.buyCost(s, d.p, +d.v)); express(); },
  fill: d => { const n = E.restock(s, d.p); if (n) snd(330); else if (s.shelf[d.p] < E.cap(s, d.p)) express(); else toast('Le rayon est déjà plein'); }, speed: () => { speed = speed === 1 ? 2 : 1; }, pause: () => { paused = !paused; },
};
let d_ok = false;
const QUIET = new Set(['card', 'acard', 'help', 'reset', 'flip', 'skip', 'openp', 'next', 'cash', 'look', 'levels', 'flow', 'close', 'event', 'evfee', 'evlot', 'evend']);
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]');
  if (b) { const a = b.dataset.a; if (a !== 'open') d_ok = false; act[a](b.dataset); if (!QUIET.has(a)) { save(); const y = $('#panel').scrollTop; render(); if (a !== 'tab') $('#panel').scrollTop = y; } return; }
  if (e.target.closest('[data-shelf]')) { if (s.phase === 'day') { const n = E.restockAll(s); if (n) { snd(330); toast(`${pl(n, 'article remis', 'articles remis')} en rayon`); } save(); render(); } else act.tab({ v: 'stock' }); }
  else if (e.target.closest('[data-case]')) { if (s.phase === 'day') vitrine(); else act.tab({ v: 'cards' }); }
  else if (e.target.closest('[data-me]') && s.phase !== 'day') lookSheet();
});
document.addEventListener('input', e => { if (e.target.id === 'nm') { s.look.name = e.target.value.trim() || 'Milo'; save(); } });
document.addEventListener('change', e => { if (e.target.id === 'nm') $('.who').innerHTML = avatar(s.look); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (s.phase === 'day') paused = true; save(); } else if (s.phase === 'day') dayPanel(); });
let last = 0, had = null, acc = 0; function frame(t) {
  const dt = Math.min(.05, (t - last) / 1000 || 0); last = t;
  if (s.phase === 'day' && !paused && $('#sheet').hidden) { for (let i = 0; i < speed; i++) if (s.phase === 'day') shop.tick(dt, s); const f = shop.first(); if (f !== had) { had = f; dayPanel(); } const b = $('#tbar'); if (b) b.style.width = shop.t / DAY * 100 + '%'; if ((acc += dt) > 5) { acc = 0; save(); } }
  requestAnimationFrame(frame);
}
render(); if (s.over) gameOver(); else if (s.phase === 'day') { startDay(true); paused = true; dayPanel(); toast('Partie en pause : touche ▶ pour reprendre'); } else if (s.tuto && s.day === 1) help();
requestAnimationFrame(frame);
if ('serviceWorker' in navigator && !['localhost', '127.0.0.1'].includes(location.hostname)) navigator.serviceWorker.register('sw.js');
if (location.hostname === 'localhost') window.__jeu = { get s() { return s; }, E, shop, render };
