// Règles du jeu, sans affichage. Tout l'état tient dans un objet sauvegardable.
import { CARDS, PRODUCTS, PIDS, TYPES, SETS } from './cards.js?v=4';

export const RENT_EVERY = 7, GRACE = 3, DAILY_BILLS = 12, DEALER = .5, EXPRESS = 1.1, SHINY = 5;
export const LEVELS = [ // XP à atteindre : 40 × n × (n − 1). « soon » : l'élément prévu, pas encore dans le jeu
  { t: 'Débutant', d: ['Boosters, coffrets et displays', 'Vitrine de 4 cartes'] },
  { t: 'Vendeur', d: ['Sleeves à vendre', 'Bonnet'] },
  { t: 'Bon conseil', d: ['Deckbox à vendre', 'Oreilles de chat'] },
  { t: 'Négociateur', d: ['Remise fournisseur : −1,5 % sur tes achats', 'Lunettes de soleil'] },
  { t: 'Hôte de jeu', d: ['Agrandissement de la salle', '2 tables avec chaises', 'Chapeau de pirate et cache-œil'] },
  { t: 'Animateur', d: ['Frigo à boissons pour les joueurs', 'Chapeau de paille'] },
  { t: 'Expert', d: ['3e table', 'Remise fournisseur : −3 %'] },
  { t: 'Patron', d: ['4e table : 8 places de jeu', 'Premier employé'], soon: 'Premier employé' },
  { t: 'Collectionneur', d: ['Rachat de cartes aux clients'], soon: 'Rachat de cartes aux clients' },
  { t: 'Légende', d: ['Soirées tournoi à 8 joueurs', 'Couronne'] },
];
export const xpFor = l => 40 * l * (l - 1);
export const START_LOOK = { name: 'Milo', skin: 0, hair: 0, hc: 0, shirt: 0, apron: 0, hat: 0, face: 0 };
export const UPGRADES = {
  shelf: { n: 'Deuxième étagère', d: 'Deux fois plus de place en rayon et 3 clients de plus par jour', cost: 350 },
  case: { n: 'Grande vitrine', d: '8 cartes exposées au lieu de 4', cost: 250 },
  room: { n: 'Salle de jeu', d: 'La boutique s’agrandit : place pour les tables. Le loyer augmente de 60 € par semaine', cost: 800, lvl: 5 },
  t1: { n: 'Table et 2 chaises', d: '2 clients de plus par jour, et des joueurs qui restent et rachètent', cost: 150, lvl: 5, need: 'room' },
  t2: { n: 'Deuxième table', d: '2 clients de plus par jour et 2 places de jeu', cost: 150, lvl: 5, need: 't1' },
  t3: { n: 'Troisième table', d: '2 clients de plus par jour et 2 places de jeu', cost: 150, lvl: 7, need: 't2' },
  t4: { n: 'Quatrième table', d: '2 clients de plus par jour. Avec 8 places, tu pourras organiser des tournois', cost: 150, lvl: 8, need: 't3' },
};
export const pids = s => PIDS.filter(p => s.lvl >= (PRODUCTS[p].lvl || 1) && (PRODUCTS[p].kind !== 'drink' || s.up.room));
export const tables = s => (s.up.t1 || 0) + (s.up.t2 || 0) + (s.up.t3 || 0) + (s.up.t4 || 0);
let rnd = Math.random;
export const setRandom = f => { rnd = f; };
const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pick = a => a[Math.floor(rnd() * a.length)];
export const cents = v => Math.round(v * 100) / 100;
const niceRound = v => v < 2 ? Math.max(.05, Math.round(v * 20) / 20) : v < 20 ? Math.round(v * 10) / 10 : Math.round(v * 2) / 2;

export function newGame(album = {}, best = 0, runs = 0, look = START_LOOK, top = 1) {
  const s = {
    v: 1, day: 1, phase: 'morning', cash: 200, rep: 50, reserve: {}, shelf: {}, price: {}, bought: {}, cards: {}, showcase: [],
    album, up: {}, news: [], mp: {}, mc: CARDS.map(() => 1), hp: {}, hc: CARDS.map(() => []), pending: [], debtUntil: 0,
    today: blankDay(), last: null, best, runs, over: false, tuto: runs === 0, mute: false, timeLeft: null,
    xp: 0, lvl: 1, lvlSeen: 1, top, look: { ...look }, seen: Object.fromEntries(Object.keys(album).map(k => [k, 1])),
  };
  for (const p of PIDS) { s.reserve[p] = 0; s.shelf[p] = 0; s.mp[p] = 1; s.hp[p] = []; }
  s.reserve.bc = 16; s.reserve.bp = 14;
  for (let i = 0; i < 6; i++) stepMarket(s);
  for (const p of PIDS) s.price[p] = niceRound(market(s, p) * 1.05);
  restockAll(s);
  return s;
}
// Une partie commencée avec une version plus ancienne reçoit ce qui lui manque, et de l'XP pour ses jours joués.
export function upgradeSave(s) {
  for (const p of PIDS) if (s.mp[p] === undefined) { s.reserve[p] = 0; s.shelf[p] = 0; s.mp[p] = 1; s.hp[p] = [PRODUCTS[p].base]; s.price[p] = niceRound(PRODUCTS[p].base * 1.05); }
  if (s.xp === undefined) { s.lvl = s.lvlSeen = s.top = 1; s.look = { ...START_LOOK }; s.seen = Object.fromEntries(Object.keys(s.album).map(k => [k, 1])); s.xp = 0; addXp(s, Math.min(xpFor(5), (s.day - 1) * 50)); }
  return s;
}
export function addXp(s, n) {
  s.xp += n;
  while (s.lvl < LEVELS.length && s.xp >= xpFor(s.lvl + 1)) { const had = pids(s); s.lvl++; s.top = Math.max(s.top, s.lvl); for (const p of pids(s)) if (!had.includes(p)) s.price[p] = niceRound(market(s, p) * 1.05); }
}
export const discount = s => s.lvl >= 7 ? .03 : s.lvl >= 4 ? .015 : 0;
export const blankDay = () => ({ sales: 0, sold: 0, clients: 0, dear: 0, empty: 0, wait: 0, spent: 0, dealer: 0, rep: 0, event: 0 });

// ---------- marché ----------
export const market = (s, p) => PRODUCTS[p].base * s.mp[p];
export const wholesale = (s, p) => cents(PRODUCTS[p].base * .62 * (.45 + .55 * s.mp[p]) * (1 - discount(s)));
export const parseKey = k => ({ c: CARDS[parseInt(k)], shiny: String(k).endsWith('*') });
export const cardValue = (s, k) => { const { c, shiny } = parseKey(k); return Math.max(.05, cents(c.base * s.mc[c.id] * (shiny ? SHINY : 1))); };
const NEWS = [
  { up: 1, t: x => `Les cartes ${x} sont à la mode chez les collectionneurs` },
  { up: 1, t: x => `Un tournoi régional met les cartes ${x} à l’honneur` },
  { up: 0, t: x => `Une réédition des cartes ${x} est annoncée` },
  { up: 0, t: x => `Les joueurs se lassent des cartes ${x}` },
];
function active(s, f) { return s.news.filter(n => n.real && s.day >= n.start && s.day <= n.end && f(n)).reduce((a, n) => a * n.f, 1); }
function stepMarket(s) {
  for (const p of PIDS) {
    const target = active(s, n => n.set === PRODUCTS[p].set);
    s.mp[p] = clamp(s.mp[p] + (target - s.mp[p]) * .4 + gauss() * .035, .6, 1.7);
    s.hp[p] = [...s.hp[p], cents(market(s, p))].slice(-10);
  }
  CARDS.forEach((c, i) => {
    const target = active(s, n => n.set === c.set || n.type === c.type);
    s.mc[i] = clamp(s.mc[i] + (target - s.mc[i]) * .35 + gauss() * .07, .45, 2.4);
    s.hc[i] = [...s.hc[i], cents(c.base * s.mc[i])].slice(-10);
  });
}
function rollNews(s) {
  s.news = s.news.filter(n => n.end >= s.day);
  if (s.news.length >= 2 || rnd() > .5) return;
  const byset = rnd() < .5, key = byset ? pick(Object.keys(SETS)) : pick(Object.keys(TYPES)), t = pick(NEWS);
  if (s.news.some(n => n.set === key || n.type === key)) return;
  const name = byset ? SETS[key] : TYPES[key].n;
  s.news.push({
    txt: t.t(`« ${name} »`), up: t.up, set: byset ? key : null, type: byset ? null : key, day: s.day,
    start: s.day + 1, end: s.day + 3 + Math.floor(rnd() * 3), f: t.up ? 1.25 + rnd() * .3 : .68 + rnd() * .12, real: rnd() < .8,
  });
}
// ---------- stock ----------
export const cap = (s, p) => PRODUCTS[p].cap * (s.up.shelf ? 2 : 1);
export function restock(s, p) { const n = Math.min(cap(s, p) - s.shelf[p], s.reserve[p]); s.shelf[p] += n; s.reserve[p] -= n; return n; }
export const restockAll = s => PIDS.reduce((a, p) => a + restock(s, p), 0);
// Prix d'achat : +10 % en pleine journée (livraison express), prix normal le matin et le soir.
export const buyCost = (s, p, n) => cents(wholesale(s, p) * (s.phase === 'day' ? EXPRESS : 1) * n);
export function buy(s, p, n) {
  const c = buyCost(s, p, n);
  if (c > s.cash) return false;
  s.cash = cents(s.cash - c); s.reserve[p] += n; s.bought[p] = (s.bought[p] || 0) + n; s.today.spent = cents(s.today.spent + c); return true;
}
export function giveBack(s, p, n) { // annuler un achat, avant l'ouverture ou le changement de jour
  n = Math.min(n, s.bought[p] || 0, s.reserve[p]); if (s.phase === 'day' || n <= 0) return 0;
  const c = cents(wholesale(s, p) * n); s.cash = cents(s.cash + c); s.reserve[p] -= n; s.bought[p] -= n; s.today.spent = cents(s.today.spent - c); return n;
}
export const setPrice = (s, p, v) => { s.price[p] = clamp(cents(v), .1, 999); };
export const priceAll = (s, f) => { for (const p of PIDS) s.price[p] = niceRound(market(s, p) * f); s.showcase.forEach(x => { x.price = niceRound(cardValue(s, x.k) * f); }); };
export const priceStep = v => v < 2 ? .1 : v < 10 ? .2 : v < 30 ? .5 : 1;
export function dumpSealed(s, p) { // dépannage : revendre une unité au grossiste
  if (s.phase === 'day') return false;
  if (s.reserve[p] > 0) s.reserve[p]--; else if (s.shelf[p] > 0) s.shelf[p]--; else return false;
  if (s.bought[p]) s.bought[p] = Math.min(s.bought[p], s.reserve[p]);
  const v = cents(wholesale(s, p) * .8); s.cash = cents(s.cash + v); s.today.dealer = cents(s.today.dealer + v); return v;
}
export function buyUpgrade(s, u) { const x = UPGRADES[u]; if (s.up[u] || s.lvl < (x.lvl || 1) || x.need && !s.up[x.need] || s.cash < x.cost) return false; s.cash = cents(s.cash - UPGRADES[u].cost); s.up[u] = 1; return true; }
// ---------- cartes ----------
export const slots = s => s.up.case ? 8 : 4;
const addCard = (s, k, n = 1) => { s.cards[k] = (s.cards[k] || 0) + n; if (s.cards[k] <= 0) delete s.cards[k]; };
export function openPack(s, p) {
  if (s.phase === 'day' || !PRODUCTS[p].packs) return null;
  if (s.reserve[p] > 0) s.reserve[p]--; else if (s.shelf[p] > 0) s.shelf[p]--; else return null;
  if (s.bought[p]) s.bought[p] = Math.min(s.bought[p], s.reserve[p]);
  const set = PRODUCTS[p].set, out = [], get = r => pick(CARDS.filter(c => c.set === set && c.r === r)).id;
  for (let k = 0; k < PRODUCTS[p].packs; k++) {
    const x = rnd(), a = [get(0), get(0), get(0), get(1), get(x < .7 ? 1 : x < .96 ? 2 : 3)].map(String);
    if (rnd() < .05) { const i = Math.floor(rnd() * 5); a[i] += '*'; }
    a.sort((i, j) => cardValue(s, i) - cardValue(s, j)); out.push(...a);
  }
  out.forEach(k => addCard(s, k)); return out;
}
export const albumId = k => String(parseInt(k));
export const inAlbum = (s, k) => s.album[albumId(k)];
export function toAlbum(s, k) {
  if (!s.cards[k]) return false; const old = inAlbum(s, k); if (old === k) return false;
  addCard(s, k, -1); if (old) addCard(s, old); s.album[albumId(k)] = k;
  if (!s.seen[albumId(k)]) { s.seen[albumId(k)] = 1; addXp(s, 5); const pg = Math.floor(albumId(k) / 10); if (Array.from({ length: 10 }, (_, i) => pg * 10 + i).every(i => s.seen[i])) addXp(s, 30); }
  return true;
}
export function fromAlbum(s, id) { const k = s.album[id]; if (!k) return false; delete s.album[id]; addCard(s, k); return true; }
export const pageDone = (s, pg) => Array.from({ length: 10 }, (_, i) => pg * 10 + i).every(i => s.album[i]);
export const pagesDone = s => [0, 1, 2, 3, 4, 5].filter(p => pageDone(s, p)).length;
export function toShowcase(s, k) { if (!s.cards[k] || s.showcase.length >= slots(s)) return false; addCard(s, k, -1); s.showcase.push({ k, price: niceRound(cardValue(s, k) * 1.05) }); return true; }
export function fromShowcase(s, i) { const x = s.showcase[i]; if (!x) return false; s.showcase.splice(i, 1); addCard(s, x.k); return true; }
export const dealerValue = (s, k) => cents(cardValue(s, k) * DEALER);
export function sellDealer(s, k, n = 1) { n = Math.min(n, s.cards[k] || 0); if (!n) return 0; const v = cents(dealerValue(s, k) * n); addCard(s, k, -n); s.cash = cents(s.cash + v); s.today.dealer = cents(s.today.dealer + v); return v; }
export const bulkKeys = s => Object.keys(s.cards).filter(k => parseKey(k).c.r < 2 && !parseKey(k).shiny && inAlbum(s, k));
// ---------- journée ----------
export const traffic = s => [['Passage dans la rue', 13], ['Réputation', s.rep * .2], ['Pages d’album complètes', pagesDone(s) * 2], ['Deuxième étagère', s.up.shelf ? 3 : 0], ['Tables de jeu', tables(s) * 2], ...(s.buzz?.day >= s.day ? [['Bouche-à-oreille du tournoi', s.buzz.n]] : [])];
export const clientCount = s => Math.round(traffic(s).reduce((a, x) => a + x[1], 0) + (rnd() * 4 - 2));
export function openShop(s) { s.phase = 'day'; s.bought = {}; restockAll(s); s.toCome = clientCount(s); s.timeLeft = null; s.pending = []; }
const addRep = (s, d) => { const o = s.rep; s.rep = clamp(s.rep + d, 0, 100); s.today.rep += s.rep - o; };
// Le client choisit : renvoie {ok, items, total} ou {ok:false, why}
export function decide(s) {
  s.today.clients++;
  const tol = 1.15 + gauss() * .1 + (s.rep - 50) / 800;
  if (s.showcase.length && rnd() < .16 + .03 * s.showcase.length) {
    const i = Math.floor(rnd() * s.showcase.length), x = s.showcase[i];
    if (x.price <= Math.max(cardValue(s, x.k), .3) * tol) {
      s.showcase.splice(i, 1); const b = { id: rnd(), card: x.k, price: x.price, total: x.price, ratio: x.price / cardValue(s, x.k) }; s.pending.push(b); return { ok: true, b };
    }
    s.today.dear++; addRep(s, -.5); return { ok: false, why: 'dear', card: x.k };
  }
  const w = { booster: .42, coffret: .055, display: .025, acc: .05 }, ids = pids(s).filter(p => PRODUCTS[p].kind !== 'drink');
  let tot = 0; const ws = ids.map(p => tot += w[PRODUCTS[p].kind] * s.mp[p]), r = rnd() * tot;
  let p = ids[ws.findIndex(v => r <= v)];
  if (!s.shelf[p] && (rnd() < .45 || PRODUCTS[p].kind !== 'booster')) { const alt = PIDS.filter(q => PRODUCTS[q].kind === 'booster' && s.shelf[q]); if (alt.length) p = pick(alt); }
  if (!s.shelf[p]) { s.today.empty++; addRep(s, -.9); return { ok: false, why: 'empty', p }; }
  if (s.price[p] > market(s, p) * tol) { s.today.dear++; addRep(s, -.8); return { ok: false, why: 'dear', p }; }
  const n = PRODUCTS[p].kind === 'booster' ? Math.min(s.shelf[p], 1 + Math.floor(rnd() * 3)) : 1;
  s.shelf[p] -= n; const b = { id: rnd(), p, n, total: cents(n * s.price[p]), ratio: s.price[p] / market(s, p) };
  if (PRODUCTS[p].packs) for (const [a, f] of [['sl', .2], ['db', .12]]) if (ids.includes(a) && rnd() < f && s.shelf[a] && s.price[a] <= market(s, a) * tol) { s.shelf[a]--; (b.x ||= []).push(a); b.total = cents(b.total + s.price[a]); } // accessoire en plus
  s.pending.push(b); return { ok: true, b };
}
// ---------- salle de jeu ----------
export const wantsSeat = (s, busy) => busy < tables(s) * 2 && rnd() < .45;
export function drink(s) { // le joueur se sert au frigo et paie tout de suite
  if (!pids(s).includes('bo') || rnd() > .7 || !s.shelf.bo || s.price.bo > market(s, 'bo') * (1.3 + gauss() * .1)) return 0;
  s.shelf.bo--; const v = s.price.bo; s.cash = cents(s.cash + v); s.today.sales = cents(s.today.sales + v); s.today.sold++; addXp(s, 1); return v;
}
export const again = s => { const r = rnd() < .5; if (r) s.today.clients--; return r; }; // même client, compté une seule fois
const drop = (s, b) => { s.pending = s.pending.filter(x => x.id !== b.id); };
export function cashIn(s, b) { drop(s, b); s.cash = cents(s.cash + b.total); s.today.sales = cents(s.today.sales + b.total); s.today.sold += (b.n || 1) + (b.x?.length || 0); addXp(s, 2 + b.total / 10); addRep(s, b.ratio < 1 ? .9 : .5); }
export function giveUp(s, b) { giveBackItems(s, b); s.today.wait++; addRep(s, -1.5); }
function giveBackItems(s, b) { drop(s, b); b.x?.forEach(a => { s.reserve[a]++; }); if (b.p) s.reserve[b.p] += b.n; else if (s.showcase.length < slots(s)) s.showcase.push({ k: b.card, price: b.price }); else addCard(s, b.card); }
export function recover(s) { [...s.pending].forEach(b => giveBackItems(s, b)); } // après une fermeture de l'app en pleine journée
// ---------- soirée tournoi : 8 joueurs, entrée payante, lots pris dans le stock ----------
export const EVENT_LVL = 10, EVENT_COST = 20, FEES = [2, 5, 8, 12], EVENT_GAP = 3;
const NAMES = ['Léa', 'Tom', 'Inès', 'Hugo', 'Zoé', 'Malo', 'Nora', 'Sacha', 'Lina', 'Noé', 'Jade', 'Axel', 'Mila', 'Rayan', 'Alix', 'Yuna'];
export const eventReady = s => s.lvl >= EVENT_LVL && !!s.up.t4;
export const eventDay = s => s.phase === 'morning' ? s.day : s.day + 1;
export const prizeValue = (s, lots) => cents(Object.entries(lots).reduce((a, [p, n]) => a + market(s, p) * n, 0));
const generosity = (s, fee, lots) => prizeValue(s, lots) / (fee * 8);
export const turnout = (s, fee, lots) => clamp(1 + 6 * Math.min(generosity(s, fee, lots), 1.4) + (s.rep - 50) / 20 - Math.max(0, fee - 5) * .4, 0, 8);
export function planEvent(s, fee, lots) {
  const day = eventDay(s), L = Object.entries(lots).filter(x => x[1] > 0);
  if (!eventReady(s) || s.event || s.phase === 'day' || day < (s.nextEvent || 0) || s.cash < EVENT_COST || !L.length || L.some(([p, n]) => s.reserve[p] + s.shelf[p] < n)) return false;
  for (const [p, n] of L) { const r = Math.min(n, s.reserve[p]); s.reserve[p] -= r; s.shelf[p] -= n - r; if (s.bought[p]) s.bought[p] = Math.min(s.bought[p], s.reserve[p]); }
  s.cash = cents(s.cash - EVENT_COST); s.today.event = cents((s.today.event || 0) - EVENT_COST); s.event = { day, fee, lots: Object.fromEntries(L) }; return true;
}
export function cancelEvent(s) { if (!s.event || s.event.live) return false; for (const [p, n] of Object.entries(s.event.lots)) s.reserve[p] += n; s.event = null; return true; }
export const eventTonight = s => s.phase === 'evening' && s.event?.day === s.day;
export function startEvent(s) {
  const e = s.event, n = Math.round(clamp(turnout(s, e.fee, e.lots) + gauss() * .7, 0, 8));
  if (n < 4) { cancelEvent(s); addRep(s, -2); s.nextEvent = s.day + 1; return { ok: false, n }; }
  const names = [...NAMES].sort(() => rnd() - .5), slots = Array(8).fill(null); [0, 2, 4, 6, 1, 3, 5, 7].slice(0, n).forEach((x, i) => { slots[x] = i; });
  e.live = true; e.players = names.slice(0, n).map(nm => ({ n: nm, v: Math.floor(rnd() * 9999) })); e.rounds = [slots]; e.drinks = 0; e.fees = e.fee * n;
  s.cash = cents(s.cash + e.fees); s.today.event = cents((s.today.event || 0) + e.fees); return { ok: true, n };
}
export function playRound(s) { // un tour : chaque duel a un vainqueur, un joueur sans adversaire passe
  const e = s.event, c = e.rounds.at(-1); if (c.length === 1) return false;
  e.rounds.push(Array.from({ length: c.length / 2 }, (_, i) => { const [a, b] = [c[2 * i], c[2 * i + 1]]; return a === null ? b : b === null ? a : rnd() < .5 ? a : b; }));
  if (e.rounds.length === 2) for (const _ of e.players) e.drinks = cents(e.drinks + drink(s)); return true;
}
export function endEvent(s) {
  const e = s.event, n = e.players.length, g = generosity(s, e.fee, e.lots); let shop = 0;
  for (let i = 0; i < n; i++) if (rnd() < .75) { // la plupart repartent avec des boosters
    const ok = pids(s).filter(p => PRODUCTS[p].kind === 'booster' && s.shelf[p] + s.reserve[p] && s.price[p] <= market(s, p) * 1.2); if (!ok.length) break;
    const p = pick(ok), k = Math.min(1 + Math.floor(rnd() * 2), s.shelf[p] + s.reserve[p]), f = Math.min(k, s.shelf[p]); s.shelf[p] -= f; s.reserve[p] -= k - f; if (s.bought[p]) s.bought[p] = Math.min(s.bought[p], s.reserve[p]);
    shop = cents(shop + k * s.price[p]); s.today.sold += k;
  }
  s.cash = cents(s.cash + shop); s.today.sales = cents(s.today.sales + shop);
  const mood = g >= .8 ? 2 : g >= .45 ? 1 : 0, old = s.rep; addRep(s, [-4, 2, 5][mood]); s.buzz = { day: s.day + 1, n: Math.round(n * Math.min(g, 1.25)) }; addXp(s, 20 + 3 * n);
  const r = { winner: e.players[e.rounds.at(-1)[0]], n, mood, rep: s.rep - old, buzz: s.buzz.n, fees: e.fees, drinks: e.drinks, shop, lots: e.lots, cost: cents(Object.entries(e.lots).reduce((a, [p, k]) => a + wholesale(s, p) * k, 0)) };
  s.event = null; s.nextEvent = s.day + EVENT_GAP; return r;
}
export const rent = s => Math.min(860, 230 + 70 * (Math.ceil(s.day / RENT_EVERY) - 1)) + (s.up?.room ? 60 : 0);
export const daysToRent = s => (RENT_EVERY - s.day % RENT_EVERY) % RENT_EVERY;
export function closeShop(s) {
  recover(s); s.phase = 'evening'; if (s.today.sold) addXp(s, 10 + (s.today.dear + s.today.empty + s.today.wait ? 0 : 10));
  const r = daysToRent(s) === 0 ? rent(s) : 0;
  s.cash = cents(s.cash - DAILY_BILLS - r); s.last = { ...s.today, bills: DAILY_BILLS, rent: r };
  s.today = blankDay(); s.bought = {}; s.carry = true; // les achats du soir comptent dans le bilan du lendemain
  if (s.cash < 0 && !s.debtUntil) s.debtUntil = s.day + GRACE;
  if (s.cash >= 0) s.debtUntil = 0;
}
export function nextDay(s) {
  if (s.cash >= 0) s.debtUntil = 0;
  if (s.debtUntil && s.day >= s.debtUntil) { s.over = true; s.best = Math.max(s.best, s.day); return false; }
  if (s.event && s.event.day <= s.day) cancelEvent(s);
  s.day++; s.best = Math.max(s.best, s.day); s.phase = 'morning'; if (!s.carry) s.today = blankDay(); s.carry = false; s.bought = {};
  stepMarket(s); rollNews(s); return true;
}
