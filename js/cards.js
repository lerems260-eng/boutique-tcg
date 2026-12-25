// Les 60 cartes originales : 30 créatures (10 familles x 3 stades) et 30 pirates (5 équipages x 6 rôles).
export const RARITY = ['Commune', 'Peu commune', 'Rare', 'Légendaire'];
export const SETS = { c: 'Créatures', p: 'Pirates' };
export const TYPES = {
  feu: { n: 'Feu', c: '#EE9A55', bg: '#FBE0C2' }, eau: { n: 'Eau', c: '#6FB3CC', bg: '#D5ECF3' },
  plante: { n: 'Plante', c: '#86B567', bg: '#E1EFCF' }, roche: { n: 'Roche', c: '#B59A7E', bg: '#EDE2D4' },
  brume: { n: 'Brume', c: '#A78BC6', bg: '#E9DFF2' },
  chat: { n: 'Griffes Rousses', c: '#D98A5B', bg: '#CFE6EA' }, crabe: { n: 'Pinces de Corail', c: '#DB6A5C', bg: '#F7DDBE' },
  perroquet: { n: 'Plumes du Large', c: '#5FA97C', bg: '#FBE8B8' }, poulpe: { n: 'Huit-Bras', c: '#8E78B8', bg: '#CFE0EE' },
  ours: { n: 'Barbes Givrées', c: '#8A6A55', bg: '#DDE9EE' },
};
// [type, ears, tail, noms des 3 stades]
const LINES = [
  ['feu', 'pointe', 'flamme', ['Braisou', 'Braisard', 'Brasélion']],
  ['eau', 'nageoire', 'poisson', ['Gouttin', 'Ondulou', 'Maréozar']],
  ['plante', 'feuille', 'feuille', ['Feuillou', 'Ramurel', 'Sylvadon']],
  ['roche', 'corne', 'massue', ['Caillotin', 'Rocaillon', 'Montagrul']],
  ['brume', 'rond', 'volute', ['Brumy', 'Voilombre', 'Nébulune']],
  ['feu', 'corne', 'flamme', ['Tisonnet', 'Fumerol', 'Volcandre']],
  ['eau', 'rond', 'poisson', ['Bulleron', 'Écumard', 'Abyssaure']],
  ['plante', 'rond', 'volute', ['Moussi', 'Champilou', 'Forestige']],
  ['roche', 'pointe', 'massue', ['Gravillon', 'Quartzin', 'Cristalor']],
  ['brume', 'pointe', 'volute', ['Songeot', 'Rêvélune', 'Astrombre']],
];
const CREWS = [
  ['chat', ['Titi Moustache', 'Croquette', 'Félix Longue-Vue', 'Minette Boussole', 'Rouquin Double-Sabre', 'Capitaine Grisemine']],
  ['crabe', ['Pinçot', 'Marmitou', 'Corail Vigie', 'Nacre des Cartes', 'Tenaille', 'Capitaine Carapace']],
  ['perroquet', ['Piou le Mousse', 'Graine-au-Vent', 'Plume d’Azur', 'Cap-à-l’Est', 'Bec d’Acier', 'Capitaine Tempête']],
  ['poulpe', ['Ventousin', 'Encrier', 'Tentaculine', 'Mille-Marées', 'Octavio Canon', 'Capitaine Abysse']],
  ['ours', ['Ourson des Quais', 'Miel-de-Mer', 'Barbe-Neige', 'Étoile Polaire', 'Gros-Boulet', 'Capitaine Banquise']],
];
export const ROLES = ['Mousse', 'Cuisine', 'Vigie', 'Pilote', 'Second', 'Capitaine'];
export const CARDS = [];
const VAL = [[.1, .3], [.35, .8], [2, 5.5], [15, 32]];
function add(o) {
  const k = CARDS.length, [a, b] = VAL[o.r], f = ((k * 37) % 29) / 28; // valeur fixe, propre à chaque carte
  CARDS.push({ id: k, num: (k % 30) + 1, base: a + (b - a) * f, ...o });
}
LINES.forEach(([type, ears, tail, names], l) => names.forEach((n, st) => {
  const r = st === 0 ? 0 : st === 1 ? (l < 4 ? 0 : 1) : l === 5 || l === 9 ? 3 : l === 3 || l === 7 ? 1 : 2;
  add({ n, set: 'c', type, ears, tail, stage: st, line: l, r });
}));
CREWS.forEach(([type, names], l) => names.forEach((n, role) => {
  const r = role < 2 ? 0 : role === 2 ? (l === 4 ? 1 : 0) : role === 3 ? 1 : role === 4 ? 2 : l === 1 || l === 3 ? 3 : 2;
  add({ n, set: 'p', type, role, line: l, r });
}));
export const PRODUCTS = {
  bc: { n: 'Booster Créatures', set: 'c', kind: 'booster', base: 4.5, packs: 1, cap: 10 },
  bp: { n: 'Booster Pirates', set: 'p', kind: 'booster', base: 5.5, packs: 1, cap: 10 },
  kc: { n: 'Coffret Créatures', set: 'c', kind: 'coffret', base: 20, packs: 4, cap: 4 },
  kp: { n: 'Coffret Pirates', set: 'p', kind: 'coffret', base: 24, packs: 4, cap: 4 },
  dc: { n: 'Display Créatures', set: 'c', kind: 'display', base: 42, packs: 10, cap: 2 },
  dp: { n: 'Display Pirates', set: 'p', kind: 'display', base: 51, packs: 10, cap: 2 },
  sl: { n: 'Sleeves', kind: 'acc', base: 6, cap: 8, lvl: 2 },
  db: { n: 'Deckbox', kind: 'acc', base: 10, cap: 6, lvl: 3 },
  bo: { n: 'Boisson', kind: 'drink', base: 2.5, cap: 12, lvl: 6 },
};
export const PIDS = Object.keys(PRODUCTS);
