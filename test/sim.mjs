// Simulation : vérifie que bien gérer permet de survivre et que mal gérer mène à la faillite.
import * as E from '../js/engine.js'; import { PIDS, PRODUCTS, CARDS } from '../js/cards.js';
import assert from 'node:assert';
const DAYS = 60, N = 300;
function run(st) {
  const s = E.newGame();
  while (s.day <= DAYS && !s.over) {
    E.priceAll(s, st.f);
    if (st.up && s.cash > 700) { E.buyUpgrade(s, 'shelf'); if (s.cash > 700) E.buyUpgrade(s, 'case'); if (s.cash > 1300) E.buyUpgrade(s, 'room'); for (const t of ['t1', 't2', 't3', 't4']) if (s.cash > 700) E.buyUpgrade(s, t); }
    const have = p => s.reserve[p] + s.shelf[p];
    if (st.all) { let g = 1; while (g) { g = 0; for (const p of PIDS) if (E.buy(s, p, 1)) g = 1; } }
    else {
      const keep = E.daysToRent(s) <= 2 ? Math.min(E.rent(s), s.cash * .7) : 0;
      for (const [p, q] of Object.entries(st.acc ? { ...st.q, sl: 8, db: 6, bo: 18, ...(st.ev && E.eventReady(s) ? { bc: 24 + st.ev[1] + 6, bp: 30 } : {}) } : st.q)) { if (!E.pids(s).includes(p)) continue; while (have(p) < q && s.cash - E.wholesale(s, p) > keep) if (!E.buy(s, p, 1)) break; }
    }
    for (let i = 0; i < (st.open || 0); i++) E.openPack(s, i % 2 ? 'bp' : 'bc');
    if (st.open) { for (const k of Object.keys(s.cards).sort((a, b) => E.cardValue(s, b) - E.cardValue(s, a))) { if (E.cardValue(s, k) > 1) while (E.toShowcase(s, k)); if (!E.inAlbum(s, k)) E.toAlbum(s, k); } for (const k of E.bulkKeys(s)) E.sellDealer(s, k, 99); }
    if (st.ev && E.planEvent(s, st.ev[0], { bc: st.ev[1] })) s.nb = (s.nb || 0) + 1;
    E.openShop(s);
    let seats = E.tables(s) * 8; // une place sert environ 4 fois par jour
    for (let i = 0; i < s.toCome; i++) { if (i % 3 === 0 && !st.lazy) E.restockAll(s); const d = E.decide(s); if (d.ok) { if (st.slow && Math.random() < st.slow) E.giveUp(s, d.b); else { E.cashIn(s, d.b); if (seats > 0 && E.wantsSeat(s, 0)) { seats--; E.drink(s); if (E.again(s)) i--; } } } }
    E.closeShop(s);
    if (E.eventTonight(s)) { const c0 = s.cash, r0 = s.rep; if (E.startEvent(s).ok) { while (E.playRound(s)); const r = E.endEvent(s); assert(r.winner); assert.equal(s.cash, E.cents(c0 + r.fees + r.drinks + r.shop)); s.gain = (s.gain || 0) + r.fees + r.drinks + r.shop - r.cost - 20; } else s.ko = (s.ko || 0) + 1; assert(!s.event); }
    assert(!s.pending.length); assert(PIDS.every(p => s.shelf[p] >= 0 && s.reserve[p] >= 0)); assert(Number.isFinite(s.cash));
    for (let l = 2; l <= s.lvl; l++) if (!(s.at ||= {})[l]) s.at[l] = s.day;
    E.nextDay(s);
  }
  return s;
}
const q = { bc: 24, bp: 24, kc: 2, kp: 2, dc: 1, dp: 1 };
const S = {
  'idem + tournois généreux (5 €, 8 lots)': { f: 1.05, q, up: 1, acc: 1, ev: [5, 8] }, 'idem + tournois radins (12 €, 3 lots)': { f: 1.05, q, up: 1, acc: 1, ev: [12, 3] },
  'bonne gestion + accessoires et tables': { f: 1.05, q, up: 1, acc: 1 },
  'bonne gestion': { f: 1.05, q, up: 1 }, 'bonne gestion + 2 boosters ouverts/j': { f: 1.05, q, up: 1, open: 2 },
  'prix au marché': { f: 1, q, up: 1 }, 'trop cher (+25 %)': { f: 1.25, q }, 'bradé (-20 %)': { f: .8, q }, 'commande tout': { f: 1.05, all: 1 },
  'rayons jamais remplis': { f: 1.05, q, lazy: 1 }, 'petit stock': { f: 1.05, q: { bc: 6, bp: 6 } }, 'ouvre 8 boosters/j': { f: 1.05, q, open: 8 }, 'caisse lente': { f: 1.05, q, slow: .4 },
};
const res = {};
for (const [n, st] of Object.entries(S)) {
  const r = Array.from({ length: N }, () => run(st)), ok = r.filter(s => !s.over), med = a => a.sort((x, y) => x - y)[a.length >> 1];
  res[n] = ok.length / N; (res.cash ||= {})[n] = med(ok.map(s => s.cash));
  console.log(n.padEnd(38), `survie 60 j ${(100 * ok.length / N).toFixed(0).padStart(3)} %`, `| faillite médiane j${med(r.filter(s => s.over).map(s => s.day)) ?? '-'}`, `| argent médian ${Math.round(med(ok.map(s => s.cash)) ?? 0)} €`, `| rép. ${Math.round(med(r.map(s => s.rep)))}`, st.acc ? (st.ev ? `\n   tournois ${med(ok.map(s => s.nb || 0))}, annulés ${med(ok.map(s => s.ko || 0))}, gain direct ${Math.round(med(ok.map(s => s.gain || 0)))} €` : '') + '\n   niveaux atteints au jour : ' + [2, 3, 4, 5, 6, 7, 8, 9, 10].map(l => `${l}→${med(ok.map(s => s.at[l] ?? 99))}`).join(' ') : '');
}
// valeur moyenne d'un booster ouvert
const s = E.newGame(); let v = 0; s.reserve.bc = 5000; for (let i = 0; i < 5000; i++) v += E.openPack(s, 'bc').reduce((a, k) => a + E.cardValue(s, k), 0);
// achats possibles à tout moment, sans argent créé ni perdu
{ const g = E.newGame(), w = E.wholesale(g, 'bc'); g.cash = 500;
  assert(E.buy(g, 'bc', 1)); assert.equal(g.cash, E.cents(500 - w)); E.giveBack(g, 'bc', 1); assert.equal(g.cash, 500);
  E.openShop(g); let c = g.cash; const x = E.buyCost(g, 'bc', 10); assert(E.buy(g, 'bc', 10)); assert.equal(g.cash, E.cents(c - x)); assert(x > w * 10); assert.equal(E.giveBack(g, 'bc', 1), 0);
  E.closeShop(g); assert.equal(g.last.spent, x); c = g.cash; const y = E.buyCost(g, 'bp', 5); assert(E.buy(g, 'bp', 5)); assert.equal(g.cash, E.cents(c - y)); assert.equal(E.giveBack(g, 'bc', 10), 0);
  E.nextDay(g); assert.equal(g.today.spent, y); g.cash = 1; assert(!E.buy(g, 'dp', 1)); g.cash = -5; assert(!E.buy(g, 'bc', 1)); console.log('achats matin / jour / soir : OK'); }
{ // une ancienne partie (version 3) est complétée sans rien perdre
  const g = E.newGame(); g.day = 9; g.cash = 321; for (const k of ['xp', 'lvl', 'lvlSeen', 'top', 'look', 'seen']) delete g[k]; for (const o of ['reserve', 'shelf', 'mp', 'hp', 'price']) for (const p of ['sl', 'db', 'bo']) delete g[o][p];
  E.upgradeSave(g); assert.equal(g.cash, 321); assert.equal(g.day, 9); assert.equal(g.xp, 400); assert.equal(g.lvl, 3); assert(g.price.sl > 0); E.openShop(g); E.closeShop(g); assert(Number.isFinite(g.cash)); E.nextDay(g);
  const x = E.newGame(); assert(!E.buyUpgrade(x, 'room')); x.cash = 5000; assert(!E.buyUpgrade(x, 'room')); E.addXp(x, 800); assert.equal(x.lvl, 5); assert(!E.buyUpgrade(x, 't1')); const r = E.rent(x); assert(E.buyUpgrade(x, 'room')); assert.equal(E.rent(x), r + 60); assert(E.buyUpgrade(x, 't1'));
  x.cards['3'] = 1; const xp = x.xp; E.toAlbum(x, '3'); E.fromAlbum(x, '3'); E.toAlbum(x, '3'); assert.equal(x.xp, xp + 5);
  E.fromAlbum(x, '3'); x.phase = 'day'; assert(E.toShowcase(x, '3')); assert.equal(E.openPack(x, 'sl'), null); { const t = E.newGame(); t.cash = 5000; E.addXp(t, 3600); assert.equal(t.lvl, 10); assert(!E.planEvent(t, 5, { bc: 2 })); for (const u of ['room', 't1', 't2', 't3', 't4']) assert(E.buyUpgrade(t, u));
    const n0 = t.reserve.bc + t.shelf.bc; assert(!E.planEvent(t, 5, { bc: 99 })); assert(!E.planEvent(t, 5, {})); assert(E.planEvent(t, 5, { bc: 12 })); assert.equal(t.reserve.bc + t.shelf.bc, n0 - 12); assert(E.cancelEvent(t)); assert.equal(t.reserve.bc + t.shelf.bc, n0); assert(E.planEvent(t, 5, { bc: 12 }));
    E.openShop(t); E.closeShop(t); assert(E.eventTonight(t)); assert(E.startEvent(t).ok); assert(!E.cancelEvent(t)); let k = 0; while (E.playRound(t)) k++; assert.equal(k, 3); E.endEvent(t); assert(!E.planEvent(t, 5, { bp: 1 })); }
  console.log('tournoi, niveaux, salle, ancienne partie, vitrine en journée : OK'); }
console.log('valeur moyenne booster créatures', (v / 5000).toFixed(2), 'coût', E.wholesale(s, 'bc'), '| cartes', CARDS.length);
assert.equal(CARDS.length, 60); assert.equal(new Set(CARDS.map(c => c.n)).size, 60);
res.tournoi = res.cash['idem + tournois généreux (5 €, 8 lots)'] - res.cash['idem + tournois radins (12 €, 3 lots)'];
if (process.argv.includes('--check')) { assert(res['bonne gestion'] > .85); assert(res['trop cher (+25 %)'] < .2); assert(res['bradé (-20 %)'] < .3); assert(res.tournoi > 0, 'un bon tournoi doit rapporter'); console.log('OK'); }
