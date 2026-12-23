// Simulation : vérifie que bien gérer permet de survivre et que mal gérer mène à la faillite.
import * as E from '../js/engine.js'; import { PIDS, PRODUCTS, CARDS } from '../js/cards.js';
import assert from 'node:assert';
const DAYS = 60, N = 300;
function run(st) {
  const s = E.newGame();
  while (s.day <= DAYS && !s.over) {
    E.priceAll(s, st.f);
    if (st.up && s.cash > 700) { E.buyUpgrade(s, 'shelf'); if (s.cash > 700) E.buyUpgrade(s, 'case'); }
    const have = p => s.reserve[p] + s.shelf[p];
    if (st.all) { let g = 1; while (g) { g = 0; for (const p of PIDS) if (E.buy(s, p, 1)) g = 1; } }
    else {
      const keep = E.daysToRent(s) <= 2 ? Math.min(E.rent(s), s.cash * .7) : 0;
      for (const [p, q] of Object.entries(st.q)) { while (have(p) < q && s.cash - E.wholesale(s, p) > keep) if (!E.buy(s, p, 1)) break; }
    }
    for (let i = 0; i < (st.open || 0); i++) E.openPack(s, i % 2 ? 'bp' : 'bc');
    if (st.open) { for (const k of Object.keys(s.cards).sort((a, b) => E.cardValue(s, b) - E.cardValue(s, a))) { if (E.cardValue(s, k) > 1) while (E.toShowcase(s, k)); if (!E.inAlbum(s, k)) E.toAlbum(s, k); } for (const k of E.bulkKeys(s)) E.sellDealer(s, k, 99); }
    E.openShop(s);
    for (let i = 0; i < s.toCome; i++) { if (i % 3 === 0 && !st.lazy) E.restockAll(s); const d = E.decide(s); if (d.ok) (st.slow && Math.random() < st.slow) ? E.giveUp(s, d.b) : E.cashIn(s, d.b); }
    E.closeShop(s);
    assert(!s.pending.length); assert(PIDS.every(p => s.shelf[p] >= 0 && s.reserve[p] >= 0)); assert(Number.isFinite(s.cash));
    E.nextDay(s);
  }
  return s;
}
const q = { bc: 24, bp: 24, kc: 2, kp: 2, dc: 1, dp: 1 };
const S = {
  'bonne gestion': { f: 1.05, q, up: 1 }, 'bonne gestion + 2 boosters ouverts/j': { f: 1.05, q, up: 1, open: 2 },
  'prix au marché': { f: 1, q, up: 1 }, 'trop cher (+25 %)': { f: 1.25, q }, 'bradé (-20 %)': { f: .8, q }, 'commande tout': { f: 1.05, all: 1 },
  'rayons jamais remplis': { f: 1.05, q, lazy: 1 }, 'petit stock': { f: 1.05, q: { bc: 6, bp: 6 } }, 'ouvre 8 boosters/j': { f: 1.05, q, open: 8 }, 'caisse lente': { f: 1.05, q, slow: .4 },
};
const res = {};
for (const [n, st] of Object.entries(S)) {
  const r = Array.from({ length: N }, () => run(st)), ok = r.filter(s => !s.over), med = a => a.sort((x, y) => x - y)[a.length >> 1];
  res[n] = ok.length / N;
  console.log(n.padEnd(38), `survie 60 j ${(100 * ok.length / N).toFixed(0).padStart(3)} %`, `| faillite médiane j${med(r.filter(s => s.over).map(s => s.day)) ?? '-'}`, `| argent médian ${Math.round(med(ok.map(s => s.cash)) ?? 0)} €`, `| rép. ${Math.round(med(r.map(s => s.rep)))}`);
}
// valeur moyenne d'un booster ouvert
const s = E.newGame(); let v = 0; s.reserve.bc = 5000; for (let i = 0; i < 5000; i++) v += E.openPack(s, 'bc').reduce((a, k) => a + E.cardValue(s, k), 0);
// achats possibles à tout moment, sans argent créé ni perdu
{ const g = E.newGame(), w = E.wholesale(g, 'bc'); g.cash = 500;
  assert(E.buy(g, 'bc', 1)); assert.equal(g.cash, E.cents(500 - w)); E.giveBack(g, 'bc', 1); assert.equal(g.cash, 500);
  E.openShop(g); let c = g.cash; const x = E.buyCost(g, 'bc', 10); assert(E.buy(g, 'bc', 10)); assert.equal(g.cash, E.cents(c - x)); assert(x > w * 10); assert.equal(E.giveBack(g, 'bc', 1), 0);
  E.closeShop(g); assert.equal(g.last.spent, x); c = g.cash; const y = E.buyCost(g, 'bp', 5); assert(E.buy(g, 'bp', 5)); assert.equal(g.cash, E.cents(c - y)); assert.equal(E.giveBack(g, 'bc', 10), 0);
  E.nextDay(g); assert.equal(g.today.spent, y); g.cash = 1; assert(!E.buy(g, 'dp', 1)); g.cash = -5; assert(!E.buy(g, 'bc', 1)); console.log('achats matin / jour / soir : OK'); }
console.log('valeur moyenne booster créatures', (v / 5000).toFixed(2), 'coût', E.wholesale(s, 'bc'), '| cartes', CARDS.length);
assert.equal(CARDS.length, 60); assert.equal(new Set(CARDS.map(c => c.n)).size, 60);
if (process.argv.includes('--check')) { assert(res['bonne gestion'] > .85); assert(res['trop cher (+25 %)'] < .2); assert(res['bradé (-20 %)'] < .3); console.log('OK'); }
