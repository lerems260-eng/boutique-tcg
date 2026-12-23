// Règles du jeu, sans affichage. Tout l'état tient dans un objet sauvegardable.
import { CARDS, PRODUCTS, PIDS, TYPES, SETS } from './cards.js?v=3';

export const RENT_EVERY = 7, GRACE = 3, DAILY_BILLS = 12, DEALER = .5, EXPRESS = 1.1, SHINY = 5;
export const UPGRADES = {
  shelf: { n: 'Deuxième étagère', d: 'Deux fois plus de place en rayon et 3 clients de plus par jour', cost: 350 },
  case: { n: 'Grande vitrine', d: '8 cartes exposées au lieu de 4', cost: 250 },
};
let rnd = Math.random;
export const setRandom = f => { rnd = f; };
const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pick = a => a[Math.floor(rnd() * a.length)];
export const cents = v => Math.round(v * 100) / 100;
const niceRound = v => v < 2 ? Math.max(.05, Math.round(v * 20) / 20) : v < 20 ? Math.round(v * 10) / 10 : Math.round(v * 2) / 2;

export function newGame(album = {}, best = 0, runs = 0) {
  const s = {
    v: 1, day: 1, phase: 'morning', cash: 200, rep: 50, reserve: {}, shelf: {}, price: {}, bought: {}, cards: {}, showcase: [],
    album, up: {}, news: [], mp: {}, mc: CARDS.map(() => 1), hp: {}, hc: CARDS.map(() => []), pending: [], debtUntil: 0,
    today: blankDay(), last: null, best, runs, over: false, tuto: runs === 0, mute: false, timeLeft: null,
  };
  for (const p of PIDS) { s.reserve[p] = 0; s.shelf[p] = 0; s.mp[p] = 1; s.hp[p] = []; }
  s.reserve.bc = 16; s.reserve.bp = 14;
  for (let i = 0; i < 6; i++) stepMarket(s);
  for (const p of PIDS) s.price[p] = niceRound(market(s, p) * 1.05);
  restockAll(s);
  return s;
}
export const blankDay = () => ({ sales: 0, sold: 0, clients: 0, dear: 0, empty: 0, wait: 0, spent: 0, dealer: 0, rep: 0 });

// ---------- marché ----------
export const market = (s, p) => PRODUCTS[p].base * s.mp[p];
export const wholesale = (s, p) => cents(PRODUCTS[p].base * .62 * (.45 + .55 * s.mp[p]));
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
export function buyUpgrade(s, u) { if (s.up[u] || s.cash < UPGRADES[u].cost) return false; s.cash = cents(s.cash - UPGRADES[u].cost); s.up[u] = 1; return true; }
// ---------- cartes ----------
export const slots = s => s.up.case ? 8 : 4;
const addCard = (s, k, n = 1) => { s.cards[k] = (s.cards[k] || 0) + n; if (s.cards[k] <= 0) delete s.cards[k]; };
export function openPack(s, p) {
  if (s.phase === 'day') return null;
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
  addCard(s, k, -1); if (old) addCard(s, old); s.album[albumId(k)] = k; return true;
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
export const clientCount = s => Math.round(13 + s.rep * .2 + pagesDone(s) * 2 + (s.up.shelf ? 3 : 0) + (rnd() * 4 - 2));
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
  const w = { booster: .42, coffret: .055, display: .025 };
  let tot = 0; const ws = PIDS.map(p => tot += w[PRODUCTS[p].kind] * s.mp[p]), r = rnd() * tot;
  let p = PIDS[ws.findIndex(v => r <= v)];
  if (!s.shelf[p] && (rnd() < .45 || PRODUCTS[p].kind !== 'booster')) { const alt = PIDS.filter(q => PRODUCTS[q].kind === 'booster' && s.shelf[q]); if (alt.length) p = pick(alt); }
  if (!s.shelf[p]) { s.today.empty++; addRep(s, -.9); return { ok: false, why: 'empty', p }; }
  if (s.price[p] > market(s, p) * tol) { s.today.dear++; addRep(s, -.8); return { ok: false, why: 'dear', p }; }
  const n = PRODUCTS[p].kind === 'booster' ? Math.min(s.shelf[p], 1 + Math.floor(rnd() * 3)) : 1;
  s.shelf[p] -= n; const b = { id: rnd(), p, n, total: cents(n * s.price[p]), ratio: s.price[p] / market(s, p) }; s.pending.push(b); return { ok: true, b };
}
const drop = (s, b) => { s.pending = s.pending.filter(x => x.id !== b.id); };
export function cashIn(s, b) { drop(s, b); s.cash = cents(s.cash + b.total); s.today.sales = cents(s.today.sales + b.total); s.today.sold += b.n || 1; addRep(s, b.ratio < 1 ? .9 : .5); }
export function giveUp(s, b) { giveBackItems(s, b); s.today.wait++; addRep(s, -1.5); }
function giveBackItems(s, b) { drop(s, b); if (b.p) s.reserve[b.p] += b.n; else if (s.showcase.length < slots(s)) s.showcase.push({ k: b.card, price: b.price }); else addCard(s, b.card); }
export function recover(s) { [...s.pending].forEach(b => giveBackItems(s, b)); } // après une fermeture de l'app en pleine journée
export const rent = s => Math.min(620, 230 + 60 * (Math.ceil(s.day / RENT_EVERY) - 1));
export const daysToRent = s => (RENT_EVERY - s.day % RENT_EVERY) % RENT_EVERY;
export function closeShop(s) {
  recover(s); s.phase = 'evening';
  const r = daysToRent(s) === 0 ? rent(s) : 0;
  s.cash = cents(s.cash - DAILY_BILLS - r); s.last = { ...s.today, bills: DAILY_BILLS, rent: r };
  s.today = blankDay(); s.bought = {}; s.carry = true; // les achats du soir comptent dans le bilan du lendemain
  if (s.cash < 0 && !s.debtUntil) s.debtUntil = s.day + GRACE;
  if (s.cash >= 0) s.debtUntil = 0;
}
export function nextDay(s) {
  if (s.cash >= 0) s.debtUntil = 0;
  if (s.debtUntil && s.day >= s.debtUntil) { s.over = true; s.best = Math.max(s.best, s.day); return false; }
  s.day++; s.best = Math.max(s.best, s.day); s.phase = 'morning'; if (!s.carry) s.today = blankDay(); s.carry = false; s.bought = {};
  stepMarket(s); rollNews(s); return true;
}
