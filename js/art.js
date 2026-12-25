// Tous les dessins du jeu, en SVG : cartes, boosters, meubles en relief, clients.
import { CARDS, TYPES, RARITY, PRODUCTS, ROLES } from './cards.js?v=4';
import { parseKey } from './engine.js?v=4';
import { smallHead } from './avatar.js?v=4';
const O = '#5A3A2E';
export const shade = (c, f) => '#' + [1, 3, 5].map(i => { const a = parseInt(c.slice(i, i + 2), 16); return Math.max(0, Math.min(255, Math.round(f <= 1 ? a * f : a + (255 - a) * (f - 1)))).toString(16).padStart(2, '0'); }).join('');
const P = (d, f = 'none', s = O, w = 2.5, x = '') => `<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" ${x}/>`;
const E = (x, y, a, b, f, s = 'none', w = 0, e = '') => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" stroke="${s}" stroke-width="${w}" ${e}/>`;
const R = (x, y, w, h, f, r = 0, s = 'none', sw = 0, e = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" stroke="${s}" stroke-width="${sw}" ${e}/>`;
const both = f => f(-1) + f(1);
const star = (x, y, r, f, s = 'none', w = 0) => { let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .48 : r; d += (i ? 'L' : 'M') + (x + q * Math.cos(a)).toFixed(1) + ' ' + (y + q * Math.sin(a)).toFixed(1); } return P(d + 'z', f, s, w); };
const eyes = (x, y, r, c = '#4B2E22') => both(k => E(50 + k * x, y, r, r * 1.25, c) + E(50 + k * x - r * .3, y - r * .45, r * .38, r * .45, '#fff'));

// ---------- créatures (100 x 100) ----------
function creature(c) {
  const col = TYPES[c.type].c, alt = c.line > 4, main = alt ? shade(col, 1.28) : col, dark = shade(col, .72), lite = shade(col, 1.72), st = c.stage;
  let s = E(50, 92, 28 + st * 4, 5, shade(col, .5), 'none', 0, 'opacity=".25"');
  const tail = {
    flamme: P('M70 78q24-4 18-30q-5 8-9 7q2-12-6-18q0 14-9 22z', '#F6C45C', O) + P('M74 72q11-4 9-15q-6 6-9 5q-3 5-4 9z', '#E5704A', 'none', 0),
    poisson: P('M68 76q14-4 24-20q3 14-4 20q7 5 4 16q-14-6-24-12z', dark), feuille: P('M68 76q8-26 26-28q2 24-22 34z', '#A6CC7A') + P('M73 74q8-12 16-20', 'none', '#5F8A4D', 2),
    massue: P('M68 78q12 0 16-10', 'none', dark, 8) + E(86, 60, 10, 10, main, O, 2.5) + P('M80 52l-2-6 7 4M92 53l6-4-2 8', lite, O, 2), volute: P('M68 80q26 0 22-20q-4-12-14-6q-6 6 2 10', 'none', O, 9) + P('M68 80q26 0 22-20q-4-12-14-6q-6 6 2 10', 'none', main, 4.5),
  }[c.tail];
  s += tail;
  if (st === 2) s += { feu: both(k => P(`M${50 + k * 20} 60q${k * 26} -30 ${k * 28} -34q${k * 2} 14 ${k * -4} 20q${k * 3} 2 ${k * 4} 8q${k * -10} 14 ${k * -28} 14z`, '#E5704A')), eau: both(k => P(`M${50 + k * 22} 62q${k * 16} -22 ${k * 26} -20q${k * -2} 24 ${k * -24} 30z`, lite)), plante: both(k => P(`M${50 + k * 20} 60q${k * 8} -30 ${k * 28} -30q${k * 2} 28 ${k * -26} 38z`, '#A6CC7A')), roche: both(k => P(`M${50 + k * 24} 66l${k * 8} -20 ${k * 8} 10 ${k * 6} -8 ${k * -2} 26z`, dark)), brume: both(k => P(`M${50 + k * 20} 62q${k * 12} -34 ${k * 27} -22q${k * -8} 4 ${k * -6} 10q${k * -2} 12 ${k * -20} 18z`, lite)) }[c.type];
  // corps
  s += both(k => E(50 + k * 13, 89, 9, 5.5, dark, O, 2.5)) + E(50, 73, 19 + st * 2, 18, main, O, 2.5) + E(50, 78, 12 + st, 11, lite) + both(k => E(50 + k * (19 + st), 70, 5, 8, main, O, 2.5, `transform="rotate(${k * -25} ${50 + k * 19} 70)"`));
  if (st) s += P(`M44 74h12M45 80h10`, 'none', main, 2);
  const h = 6 * st, ear = {
    pointe: both(k => P(`M${50 + k * 10} 26L${50 + k * 25} ${8 - h * .6}L${50 + k * 28} 34z`, main) + P(`M${50 + k * 17} 25L${50 + k * 23} ${16 - h * .5}L${50 + k * 24} 30z`, lite, 'none', 0)),
    rond: both(k => E(50 + k * 21, 19, 9 + st, 9 + st, main, O, 2.5) + E(50 + k * 21, 20, 5 + st * .6, 5 + st * .6, lite)),
    corne: both(k => P(`M${50 + k * 11} 24q${k * 4} -${14 + h} ${k * 17} -${15 + h}q${k * -1} ${12 + h * .6} ${k * -4} ${20 + h}z`, '#FFF1D6')),
    feuille: both(k => P(`M${50 + k * 8} 26q${k * 2} -${24 + h} ${k * 24} -${22 + h}q${k * 4} 20 ${k * -10} ${28 + h}z`, '#A6CC7A')) + (st ? P('M50 24q-10-14 0-24q10 10 0 24z', '#C3DE95') : ''),
    nageoire: both(k => P(`M${50 + k * 22} 34q${k * 10} -${20 + h} ${k * 22} -${12 + h * .5}q${k * -4} 6 ${k * -2} 11q${k * -6} 0 ${k * -6} 8q${k * -8} 0 ${k * -14} 5z`, lite)) + (st ? P(`M44 20q2-${14 + h} 12-${15 + h * .6}q-4 8 0 ${15 + h * .6}z`, dark) : ''),
  }[c.ears];
  s += ear + P('M22 44q0-26 28-26t28 26q0 21-28 21t-28-21z', main);
  s += { feu: P('M44 19q2 10 6 12q4-2 6-12q-6-3-12 0z', '#F6C45C', 'none', 0), eau: E(50, 26, 5, 4, lite), plante: E(36, 27, 3, 2.4, dark) + E(63, 25, 3.5, 2.6, dark) + E(50, 23, 2.4, 2, dark), roche: P('M34 28l6 4-2 5M62 23l-2 6 6 3', 'none', dark, 2), brume: P('M50 22q-7 1-6 7q1 5 7 5q-6-4-1-12z', lite, 'none', 0) }[c.type];
  s += E(50, 54, 13, 8.5, lite) + eyes(13, 43, 4.6 - st * .3) + both(k => E(50 + k * 21, 52, 4, 2.8, '#F08A7B', 'none', 0, 'opacity=".7"'));
  if (st === 2) s += both(k => P(`M${50 + k * 7} 36l${k * 11} -3`, 'none', O, 2.5));
  s += P('M48 49h4l-2 2.5z', O, O, 1.5) + (st ? P('M43 55q7 7 14 0z', '#A8443E', O, 2) + P('M45.500 56l1.500 3 1.500-2.600', '#fff', 'none', 0) : P('M45 54.500q2.500 3 5 0q2.500 3 5 0', 'none', O, 2));
  if (c.r === 3) s += star(50, 12, 7, '#F6D27A', O, 2);
  return s;
}
// ---------- pirates (100 x 100) ----------
function pirate(c) {
  const col = TYPES[c.type].c, dark = shade(col, .68), lite = shade(col, 1.65), ro = c.role, cap = ro === 5, coat = ['#6C93A8', '#F3EBDD', '#C8665B', '#5B8A8A', '#5D4A72', '#A8443E'][ro];
  let s = '';
  if (c.type === 'poulpe') s += both(k => P(`M${50 + k * 16} 80q${k * 22} 2 ${k * 20} -14M${50 + k * 14} 88q${k * 28} 8 ${k * 30} -8`, 'none', O, 9) + P(`M${50 + k * 16} 80q${k * 22} 2 ${k * 20} -14M${50 + k * 14} 88q${k * 28} 8 ${k * 30} -8`, 'none', col, 5));
  if (c.type === 'crabe') s += both(k => P(`M${50 + k * 20} 78q${k * 12} 0 ${k * 16} -14`, 'none', O, 8) + P(`M${50 + k * 20} 78q${k * 12} 0 ${k * 16} -14`, 'none', col, 4) + P(`M${50 + k * 30} 66q${k * -6} -18 ${k * 8} -20l${k * -1} 9 ${k * 7} -7q${k * 6} 12 ${k * -5} 20z`, col));
  if (cap) s += P('M24 100q-4-28 12-38h28q16 10 12 38z', '#5D4A72');
  s += P('M29 100q-2-30 21-30t21 30z', coat) + { 0: P('M31 84q19 5 38 0M30 92q20 5 40 0', 'none', '#fff', 4), 1: P('M40 72h20l4 28h-28z', '#fff', O, 2) + P('M44 82h12', 'none', '#C8665B', 2), 2: P('M36 74q14 10 28 0l-3 8q-11 6-22 0z', '#F6D27A', O, 2), 3: P('M50 72v28', 'none', O, 2) + both(k => E(50 + k * 5, 84, 1.8, 1.8, '#F6D27A') + E(50 + k * 5, 92, 1.8, 1.8, '#F6D27A')), 4: P('M34 78l32 22', 'none', '#8A5B41', 6) + R(46, 85, 9, 8, '#F6D27A', 1, O, 1.5), 5: P('M44 72l6 28 6-28z', '#FFF6E5', O, 2) + both(k => E(50 + k * 17, 78, 6, 3, '#F6D27A', O, 1.8)) + both(k => E(50 + k * 12, 90, 1.8, 1.8, '#F6D27A')) }[ro];
  // tête selon l'espèce
  s += { chat: both(k => P(`M${50 + k * 10} 28L${50 + k * 25} 12L${50 + k * 27} 38z`, col)), ours: both(k => E(50 + k * 22, 26, 8, 8, col, O, 2.5) + E(50 + k * 22, 26, 4, 4, lite)), crabe: both(k => P(`M${50 + k * 12} 32l${k * 3} -9`, 'none', O, 4)), perroquet: P('M44 22q-8-12-14-14q10-2 17 6q0-10-4-14q12 4 12 20z', '#E5704A'), poulpe: '' }[c.type];
  s += c.type === 'poulpe' ? P('M24 48q-4-34 26-34t26 34q0 20-26 20t-26-20z', col) : P('M23 46q0-24 27-24t27 24q0 23-27 23t-27-23z', col);
  s += { chat: P('M50 22v7M42 23l2 6M58 23l-2 6', 'none', dark, 2.5) + E(50, 57, 12, 8, lite) + both(k => P(`M${50 + k * 17} 56l${k * 14} -3M${50 + k * 17} 60l${k * 13} 2`, 'none', O, 1.6)), ours: E(50, 57, 13, 9, lite), crabe: E(35, 60, 2, 1.5, dark) + E(65, 60, 2, 1.5, dark) + E(50, 34, 3, 2, lite), poulpe: E(31, 58, 3, 3, lite) + E(69, 58, 3, 3, lite) + E(40, 63, 2, 2, lite), perroquet: both(k => E(50 + k * 13, 46, 9, 10, '#FFF6E5')) }[c.type];
  s += eyes(13, 46, 4);
  s += c.type === 'perroquet' ? P('M42 52q8-7 16 0q0 13-8 16q-8-6-8-16z', '#F2B544') + P('M43 56q7 3 14 0', 'none', O, 1.8) : (c.type === 'crabe' || c.type === 'poulpe' ? '' : P('M47 52h6l-3 3.500z', O, O, 1.5)) + (ro > 3 ? P('M42 59q8 7 16-2', 'none', O, 2.5) : P('M44 59q6 6 12 0z', '#A8443E', O, 2));
  if (c.type === 'ours' && ro > 1) s += P('M34 60q2 18 16 20q14-2 16-20q-8 8-16 4q-8 4-16-4z', '#F4F1EA', O, 2) + P('M45 64q5 3 10 0', 'none', O, 2);
  if (ro === 2 || ro === 5) s += P('M24 36L74 44', 'none', '#3A2B35', 2.5) + E(63, 46, 7.5, 7, '#3A2B35');
  if (ro === 4) s += P('M32 36l6 16M31 45l8-3', 'none', '#fff', 1.8);
  s += [
    P('M25 34q4-20 25-20t25 20q-25-9-50 0z', '#C8665B') + E(40, 23, 2, 2, '#fff') + E(56, 21, 2, 2, '#fff') + P('M73 32l12-3-3 7 6 5-13-2z', '#C8665B', O, 2),
    P('M32 28q-12-14 4-20q4-8 14-6q10-3 15 5q16 4 4 21z', '#fff') + R(30, 26, 40, 8, '#fff', 2, O, 2.5),
    P('M26 32q2-16 24-16t24 16z', '#F6D27A') + R(22, 29, 56, 6, '#F6D27A', 3, O, 2.5) + P('M64 26l16-12 5 6-16 12z', '#B98B66', O, 2),
    P('M28 32q-2-18 22-18t22 18z', '#FFF6E5') + R(27, 27, 46, 7, '#5B8A8A', 3, O, 2.5) + star(50, 21, 4.5, '#F6D27A'),
    P('M25 34q4-22 25-22t25 22q-25-8-50 0z', '#5D4A72') + both(k => E(74 + k * 2, 62, 2.6, 2.6, '#F6D27A', O, 1.2)),
    P('M12 32q14-6 16-22q22-14 44 0q2 16 16 22q-38-12-76 0z', '#4A3550') + P('M15 30q35-11 70 0', 'none', '#F6D27A', 2.5) + star(50, 15, 6.5, '#FFF6E5') + P('M74 12q16-12 18 4q-8-4-16 4z', '#E5704A', O, 2),
  ][ro];
  if (c.r === 3) s += both(k => star(50 + k * 38, 84, 5, '#F6D27A', O, 1.5));
  return s;
}
function scenery(c) {
  const b = TYPES[c.type].bg, d = shade(b, .88);
  if (c.set === 'p') return R(0, 0, 100, 100, b) + E(82, 18, 9, 9, '#FFF6E5', 'none', 0, 'opacity=".8"') + P('M0 70q12-7 25 0t25 0t25 0t25 0v30h-100z', shade('#8CC3D6', .95), 'none', 0) + P('M0 82q12-7 25 0t25 0t25 0t25 0v18h-100z', '#6FA9C0', 'none', 0);
  return R(0, 0, 100, 100, b) + { feu: P('M0 74l22-30 12 14 18-34 20 32 10-12 18 30v26h-100z', d, 'none', 0), eau: P('M0 66q25-12 50 0t50 0v34h-100z', d, 'none', 0) + E(16, 28, 4, 4, '#fff', 'none', 0, 'opacity=".7"') + E(86, 40, 3, 3, '#fff', 'none', 0, 'opacity=".7"'), plante: E(18, 60, 22, 26, d) + E(84, 58, 24, 30, d), roche: P('M0 60l24-22 20 20 26-30 30 32v40h-100z', d, 'none', 0), brume: E(80, 22, 12, 12, '#FFF6E5') + E(20, 66, 30, 9, d) + E(78, 72, 34, 10, d) }[c.type] + E(50, 98, 62, 14, shade(b, .78));
}
export const portrait = c => scenery(c) + (c.set === 'c' ? creature(c) : pirate(c));
const FR = ['#C9B49C', '#8FB3C2', '#E3B64F', '#B07AC2'];
export const stars = r => '★'.repeat(r + 1);
export function cardSvg(k, cls = '') {
  const { c, shiny } = parseKey(k), t = TYPES[c.type], id = 'c' + k.replace('*', 's');
  return `<svg class="card ${cls} ${shiny ? 'shiny' : ''}" viewBox="0 0 120 168" role="img" aria-label="${c.n}${shiny ? ' brillante' : ''}, ${RARITY[c.r]}">${R(1, 1, 118, 166, FR[c.r], 10)}${R(6, 6, 108, 156, '#FFFAF0', 7)}<text x="12" y="19" class="cn" ${c.n.length > 15 ? 'textLength="96" lengthAdjust="spacingAndGlyphs"' : ''}>${c.n}</text><svg x="10" y="25" width="100" height="100" viewBox="0 0 100 100">${portrait(c)}</svg>${R(10, 25, 100, 100, 'none', 4, FR[c.r], 2.5)}${shiny ? `<path d="M10 95L60 25h18L10 118zM42 125L110 32v14L56 125z" fill="#fff" opacity=".38"/>${star(100, 36, 8, '#FFF3B8', '#B8862B', 1.5)}${star(19, 114, 6, '#FFF3B8', '#B8862B', 1.5)}` : ''}<text x="12" y="139" class="ct">${t.n}</text><text x="108" y="139" class="cx" text-anchor="end">${c.num}/30</text><text x="12" y="153" class="cr" fill="${shade(FR[c.r], .55)}">${stars(c.r)}</text><text x="108" y="153" class="cx" text-anchor="end">${c.set === 'c' ? 'Stade ' + (c.stage + 1) : ROLES[c.role]}</text></svg>`;
}
export const cardBack = set => `<svg class="card" viewBox="0 0 120 168" aria-hidden="true">${R(1, 1, 118, 166, set === 'p' ? '#4F7F92' : '#C8665B', 10)}${R(8, 8, 104, 152, 'none', 6, '#FFF1D6', 2)}${E(60, 84, 32, 32, '#FFF1D6')}${star(60, 84, 22, '#E3B64F')}</svg>`;
// ---------- produits ----------
export function productSvg(p) {
  if (p === 'sl') return `<svg class="prod" viewBox="0 0 100 120" aria-hidden="true">${[['#6FAEC4', -10], ['#B08FC7', 2], ['#C8665B', 14]].map(([c, r]) => `<g transform="rotate(${r} 50 100)">${R(26, 14, 48, 70, shade(c, 1.5), 4, O, 2.5)}${R(31, 19, 38, 60, c, 3)}${star(50, 48, 11, '#FFF1D6')}</g>`).join('')}${P('M18 62h64l-4 50h-56z', '#FFF6E5')}${P('M20 74h60l-1 14h-58z', '#86B567', 'none', 0)}${E(50, 98, 5, 5, '#F2CE6B', O, 2)}</svg>`;
  if (p === 'db') return `<svg class="prod" viewBox="0 0 100 120" aria-hidden="true">${R(28, 14, 40, 30, '#FFF6E5', 3, O, 2.5)}${P('M34 20h28', 'none', '#6FAEC4', 3)}${P('M16 40l10-10h58l-10 10z', '#7A5A9A')}${P('M74 40l10-10v68l-10 12z', '#5D4A72')}${R(16, 40, 58, 70, '#8E78B8', 4, O, 2.5)}${P('M16 58q29 22 58 0', '#A794CC', O, 2.5)}${E(45, 68, 8, 8, '#F2CE6B', O, 2.5)}</svg>`;
  if (p === 'bo') return `<svg class="prod" viewBox="0 0 100 120" aria-hidden="true">${P('M58 30l8-24h12', 'none', '#C8665B', 5)}${P('M24 34h52l-7 78h-38z', '#BFE3EC')}${P('M27 56h46l-5 53h-36z', '#F2A65A', 'none', 0)}${P('M24 34h52l-7 78h-38z')}${R(20, 26, 60, 11, '#FFF6E5', 4, O, 2.5)}${E(42, 76, 6, 6, '#FBE0C2') + E(57, 88, 5, 5, '#FBE0C2')}</svg>`;
  const x = PRODUCTS[p], c = x.set === 'c' ? '#EE9A55' : '#5E9DB6', d = shade(c, .7), l = shade(c, 1.6);
  const art = `<svg x="22" y="36" width="56" height="56" viewBox="0 0 100 100">${x.set === 'c' ? creature(CARDS[x.kind === 'booster' ? 0 : x.kind === 'coffret' ? 1 : 2]) : pirate(CARDS[x.kind === 'booster' ? 33 : x.kind === 'coffret' ? 35 : 41])}</svg>`;
  if (x.kind === 'booster') return `<svg class="prod" viewBox="0 0 100 120" aria-hidden="true">${P('M16 6h68v108h-68z', c)}${P('M16 6l4 5 4.500-5 4.500 5 4.500-5 4.500 5 4.500-5 4.500 5 4.500-5 4.500 5 4.500-5 4.500 5 4.500-5 4.500 5 4.500-5 4.500 5 1.500-3v14h-68z', l, O, 2)}${E(50, 64, 29, 31, l)}${art}${P('M23 26v78', 'none', '#fff', 4, 'opacity=".5"')}${R(26, 98, 48, 9, '#FFF6E5', 3)}${star(50, 102.500, 4, d)}</svg>`;
  const big = x.kind === 'display';
  return `<svg class="prod" viewBox="0 0 100 120" aria-hidden="true">${P('M10 32l12-14h70l-10 14z', l)}${P('M82 32l10-14v76l-10 14z', d)}${R(10, 32, 72, 76, c, 3, O, 2.5)}${big ? [0, 1, 2, 3].map(i => R(15 + i * 16, 10, 13, 26, [l, '#F6D27A', '#FFF6E5', '#B79BC9'][i], 2, O, 2)).join('') + R(10, 32, 72, 76, c, 3, O, 2.5) : P('M40 18l-6 14v76M50 18l-6 14v76', 'none', '#FFF1D6', 3)}${E(46, 68, 27, 27, l)}<g transform="translate(-4 4)">${art}</g>${R(20, 95, 52, 9, '#FFF6E5', 3)}</svg>`;
}
// ---------- relief ----------
export const iso = (x, y, z = 0) => [(x - y) * .866, (x + y) * .5 - z];
const Q = (pts, f, e = '') => `<polygon points="${pts.map(p => iso(...p).map(v => v.toFixed(1)).join()).join(' ')}" fill="${f}" ${e}/>`;
const box = (x, y, z, w, d, h, c, e = '') => { const a = x + w, b = y + d, t = z + h; return Q([[x, b, z], [a, b, z], [a, b, t], [x, b, t]], shade(c, .86), e) + Q([[a, y, z], [a, b, z], [a, b, t], [a, y, t]], shade(c, .68), e) + Q([[x, y, t], [a, y, t], [a, b, t], [x, b, t]], shade(c, 1.12), e); };
const FL = (a, b, z, t, y, c, e) => Q([[a, y, z], [b, y, z], [b, y, t], [a, y, t]], c, e), RT = (a, b, z, t, x, c, e) => Q([[x, a, z], [x, b, z], [x, b, t], [x, a, t]], c, e), TP = (x, y, w, d, z, c, e) => Q([[x, y, z], [x + w, y, z], [x + w, y + d, z], [x, y + d, z]], c, e);
const shad = (x, y, w, d) => TP(x - 4, y + 3, w + 11, d + 8, 0, '#4A2E3B', 'opacity=".18"');
const W = '#C48A5E', PC = { bc: '#F2A65A', bp: '#6FAEC4', kc: '#E07B62', kp: '#4F8794', dc: '#E3B64F', dp: '#8E78B8' };
const CC = ['#6FAEC4', '#C8665B', '#86B567', '#B08FC7'];
const at = (x, y, s) => { const [a, b] = iso(x, y); return `<g transform="translate(${a} ${b})">${s}</g>`; };
function item(x, y, z, p) {
  const k = PRODUCTS[p].kind, c = PC[p], [w, d, h] = k === 'booster' ? [9, 3, 15] : k === 'coffret' ? [13, 8, 14] : [18, 11, 13];
  return box(x, y, z, w, d, h, c) + FL(x + w * .2, x + w * .8, z + h * .25, z + h * .7, y + d + .1, '#FFF1D6') + FL(x + w * .36, x + w * .64, z + h * .36, z + h * .6, y + d + .2, shade(c, .7)) + (k === 'booster' ? FL(x + .5, x + w - .5, z + h - 2.500, z + h - .8, y + d + .1, '#FFF1D6') : '');
}
export function shelf(stock, caps) {
  const w = 96, d = 21, h = 104; let s = shad(0, 0, w, d) + box(0, 0, 0, w, 2, h, shade(W, .72)) + box(0, 0, 0, 3, d, h, W);
  const rows = [['dc', 'dp'], ['kc', 'kp'], ['bp'], ['bc']], n = { bc: 8, bp: 8, kc: 3, kp: 3, dc: 2, dp: 2 }, zs = [4, 28, 53, 78];
  rows.forEach((r, i) => { const z = zs[i]; s += box(3, 2, z, w - 6, d - 2, 3, shade(W, 1.12)); let x = 6;
    r.forEach((p, j) => { const show = Math.ceil(stock[p] / caps[p] * n[p]), st = { booster: 10.7, coffret: 14.300, display: 21 }[PRODUCTS[p].kind]; x = j ? 50 : 6; for (let q = 0; q < show; q++) s += item(x + q * st, 9, z + 3, p); if (!stock[p]) s += FL(x + 4, x + (r.length > 1 ? 34 : 60), z + 7, z + 13, 6, '#FFF1D6', 'opacity=".35"'); s += FL(x + 6, x + 22, z - 2, z + 3.500, d + .2, '#FFF1D6'); });
  });
  return s + box(w - 3, 0, 0, 3, d, h, W) + box(-2, -1, h, w + 4, d + 3, 5, shade(W, 1.05));
}
const leaf = (x, y, z, k = 1) => { const [a, b] = iso(x, y, z); return `<g transform="translate(${a} ${b}) scale(${k})">${P('M-13-20h26l-4 22q-9 5-18 0z', '#C96F58', 'none', 0)}${E(0, -20, 13, 5, '#DD8B72')}${E(0, -20, 10, 3.500, '#5B3B32')}${[[-62, 34, '#5E8F5A'], [60, 34, '#4F7D4E'], [-34, 44, '#79AA68'], [34, 44, '#639657'], [-10, 52, '#8DBD78'], [14, 48, '#73A563']].map(([r, l, c]) => `<g transform="translate(0 -20) rotate(${r})">${P(`M0 0q-13 -${l * .6} 0 -${l}q13 ${l * .4} 0 ${l}z`, c, 'none', 0)}${P(`M0 0v-${l - 6}`, 'none', '#CFE3B4', 1.2)}</g>`).join('')}</g>`; };
export const plant = leaf;
export function showcase(list, big) {
  const w = big ? 112 : 78, d = 27, h = 32, t = h + 46, n = big ? 8 : 4, cols = n / 2; let s = shad(0, 0, w, d) + box(0, 0, 0, w, d, h, W);
  for (let i = 0; i < 2; i++) { const a = 4 + i * (w / 2 - 2), b = a + w / 2 - 6; s += FL(a, b, 4, h - 4, d + .1, shade(W, .66)) + FL(a + 1.500, b - 1.500, 5.500, h - 5.500, d + .2, shade(W, .95)); }
  s += TP(3, 3, w - 6, d - 6, h + .3, '#9C5269');
  for (let i = 0; i < n; i++) { const back = i < cols, x = 8 + (i % cols) * ((w - 10) / cols), y = back ? 5 : 16, z = h + (back ? 14 : 1); if (back && i === 0) s += box(3, 3, h, w - 6, 9, 14, '#7E3F55');
    if (list[i]) { const { c, shiny } = parseKey(list[i].k); s += box(x, y, z, 12, 2, 17, '#FFF6E5') + FL(x + 1.200, x + 10.800, z + 7, z + 15.500, y + 2.100, TYPES[c.type].c) + FL(x + 3.500, x + 8.500, z + 9, z + 13.500, y + 2.200, shiny ? '#FFF3B8' : shade(TYPES[c.type].c, 1.65)); } else s += FL(x + 1, x + 11, z, z + 3, y + 2, '#E7AD3C', 'opacity=".55"'); }
  s += FL(0, w, h, t, d, '#DDF3F5', 'opacity=".2"') + RT(0, d, h, t, w, '#A9D3DA', 'opacity=".35"') + Q([[10, d, h + 2], [18, d, h + 2], [34, d, t - 2], [26, d, t - 2]], '#fff', 'opacity=".4"');
  return s + box(0, d - 1.500, h, 1.500, 1.500, 46, '#8A5B41') + box(w - 1.500, 0, h, 1.500, 1.500, 46, '#8A5B41') + box(w - 1.500, d - 1.500, h, 1.500, 1.500, 46, '#8A5B41') + box(-2, -2, t, w + 4, d + 4, 4, '#DDB083') + FL(5, w - 5, t - 2, t - .5, d + .5, '#FFE9A8');
}
// Présentoir à accessoires, et frigo à boissons
export function rack(stock, caps, db) {
  const w = 52, d = 18; let s = shad(0, 0, w, d) + box(0, 0, 0, w, d, 6, shade(W, .8)) + box(0, 0, 6, w, 2, 46, shade(W, .72)) + box(0, 0, 6, 2, d, 46, W);
  [[db && 'db', 6, 4, 13, 10], ['sl', 30, 6, 7, 14]].forEach(([p, z, n, a, h]) => { s += box(2, 2, z, w - 4, d - 2, 2, shade(W, 1.12)); if (p) for (let i = 0, k = Math.ceil(stock[p] / caps[p] * (p === 'db' ? 3 : n)); i < k; i++) { const x = 5 + i * (p === 'db' ? 14 : 7.3); s += box(x, 7, z + 2, p === 'db' ? 11 : 5.5, p === 'db' ? 8 : 2, h, CC[i % 4]) + FL(x + 1.2, x + (p === 'db' ? 9.8 : 4.3), z + 5, z + 8, p === 'db' ? 15.1 : 9.1, '#FFF1D6'); } });
  return s + box(w - 2, 0, 6, 2, d, 46, W) + box(-1, -1, 52, w + 2, d + 2, 3, '#DDB083');
}
export function fridge(n, cap) {
  let s = shad(0, 0, 30, 24) + box(0, 0, 0, 30, 24, 84, '#D9695C') + FL(3, 27, 10, 70, 24.2, '#7B3B3B') + FL(5, 25, 12, 68, 24.3, '#DDF3F5');
  for (let r = 0, k = Math.ceil(n / cap * 12); r < 3; r++) { s += FL(5, 25, 12 + r * 19, 14 + r * 19, 24.4, '#A9D3DA'); for (let i = 0; i < 4; i++) if (r * 4 + i < k) s += FL(6.5 + i * 4.6, 9.8 + i * 4.6, 14 + r * 19, 25 + r * 19, 24.5, ['#F2A65A', '#86B567', '#6FAEC4'][r]); }
  return s + FL(4, 26, 73, 80, 24.3, '#FFF1D6') + FL(22.5, 24, 34, 48, 24.8, '#7B3B3B');
}
export const chair = () => shad(-7, -7, 14, 14) + [[-7, -7], [4, -7], [-7, 4], [4, 4]].map(([x, y]) => box(x, y, 0, 3, 3, 13, shade(W, .7))).join('') + box(-8, -8, 13, 16, 16, 3, '#5F8A5B') + box(-8, -8, 16, 16, 2.5, 17, W);
export function table(i) {
  const w = 38, d = 40; let s = `<g transform="translate(${iso(-w / 2, -d / 2).join(' ')})">` + shad(0, 0, w, d) + [[2, 2], [w - 6, 2], [2, d - 6], [w - 6, d - 6]].map(([x, y]) => box(x, y, 0, 4, 4, 22, shade(W, .7))).join('') + box(-1, -1, 22, w + 2, d + 2, 4, '#DDB083');
  s += TP(3, 3, w - 6, d - 6, 26.2, ['#4F8794', '#8C5A7A', '#5F8A5B'][i % 3]) + TP(4.5, 4.500, w - 9, d - 9, 26.3, ['#6BA3B0', '#A8739A', '#7FA873'][i % 3]);
  for (const x of [8, 21]) for (let k = 0; k < 3; k++) s += TP(x, 8 + k * 9, 8, 6, 26.5, '#FFF6E5') + TP(x + 1.200, 9.200 + k * 9, 5.600, 3.600, 26.6, CC[(i + k + x) % 4]);
  return s + '</g>';
}
export function counter() {
  const w = 100, d = 32, h = 38; let s = shad(0, 0, w, d) + box(0, 0, 0, w, d, 4, shade(W, .6)) + box(1, 1, 4, w - 2, d - 2, h - 4, W) + FL(5, w - 5, 9, h - 6, d - .9, shade(W, .72)) + FL(6.500, w - 6.500, 10.500, h - 7.500, d - .8, '#4F8791');
  Object.values(PC).slice(0, 6).forEach((c, i) => { s += FL(12 + i * 14, 20 + i * 14, 17, 27, d - .7, c) + FL(14 + i * 14, 18 + i * 14, 20, 25, d - .6, '#FFF1D6'); });
  const z = h + 4; s += RT(5, 26, 10, 32, w - .9, shade(W, .55)) + RT(6.500, 24.500, 11.500, 30.500, w - .8, shade(W, .74)) + box(-3, -3, h, w + 6, d + 6, 4, '#DDB083') + box(5, 5, z, 28, 22, 6, '#54677F') + box(7, 5, z + 6, 24, 10, 11, '#647A95') + FL(9, 29, z + 8, z + 15, 15.100, '#BFE8CF');
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) s += TP(8 + c * 5.500, 17 + r * 3, 4, 2, z + 6.200, c === 3 ? '#F2CE6B' : '#FFF1D6');
  return s + TP(42, 5, 27, 23, z + .2, '#8C5A7A') + TP(43.500, 6.500, 24, 20, z + .3, '#A8739A') + box(76, 6, z, 20, 15, 9, '#D9785F') + [0, 1, 2].map(i => box(78 + i * 5, 9 + i * 2, z + 7, 8, 2, 13, ['#6FAEC4', '#B08FC7', '#86B567'][i])).join('');
}
export function room(D, X = D) { // X : largeur, plus grande avec la salle de jeu
  let s = Q([[0, 0, 0], [X, 0, 0], [X, 0, 128], [0, 0, 128]], '#F6DFCB') + Q([[0, 0, 0], [0, D, 0], [0, D, 128], [0, 0, 128]], '#EFD0B8');
  for (let i = 1; i < 12; i++) s += FL(i * D / 12, i * D / 12 + 1, 34, 128, 0, '#EFD3BB') + RT(i * D / 12, i * D / 12 + 1, 34, 128, 0, '#E6C3A8');
  for (let x = D + 20; x < X; x += 20) s += FL(x, x + 1, 34, 128, 0, '#EFD3BB');
  s += FL(0, X, 0, 32, .1, '#D9A57C') + RT(0, D, 0, 32, .1, '#C8916A') + FL(0, X, 32, 35, .2, '#A66F4C') + RT(0, D, 32, 35, .2, '#956040');
  s += TP(0, 0, X, D, 0, '#E3B98F'); for (let i = 1; i < 16; i++) s += TP(0, i * D / 16, X, 1, 0, '#D3A478');
  if (X > D) s += TP(D + 6, 34, X - D - 10, D - 42, .1, '#4F7A86') + TP(D + 9, 37, X - D - 16, D - 48, .2, '#8DBAC2') + FL(D + 36, X - 8, 72, 112, .3, '#A66F4C') + FL(D + 39, X - 11, 75, 109, .4, '#FFF1D6') + [0, 1, 2].map(i => FL(D + 44 + i * 18, D + 56 + i * 18, 82, 102, .5, CC[i])).join('');
  // fenêtre, affiche, guirlande
  s += RT(148, 206, 48, 108, .4, '#8A5B41') + RT(152, 202, 52, 104, .5, '#BFE3EC') + RT(152, 202, 52, 66, .6, '#A9CF93') + RT(175.500, 178.500, 52, 104, .7, '#8A5B41') + RT(152, 202, 77, 79.500, .7, '#8A5B41') + RT(145, 209, 44, 48, 1, '#A66F4C');
  s += TP(62, 80, 104, 62, .1, '#B9604F') + TP(66, 84, 96, 54, .2, '#E7BE8B') + TP(69, 87, 90, 48, .3, '#C9705D');
  s += TP(54, D - 34, 46, 28, .1, '#5F8A5B') + TP(57, D - 31, 40, 22, .2, '#7FA873');
  return s + Q([[0, D, 0], [X, D, 0], [X, D, -9], [0, D, -9]], '#B07B52') + Q([[X, 0, 0], [X, D, 0], [X, D, -9], [X, 0, -9]], '#8F5F3F');
}
// ---------- petits personnages (style A) : pieds en 0,0 ----------
const SK = ['#FFE0C4', '#F3C49C', '#D39B70', '#A56E4A'], HA = ['#A65F42', '#3D2B33', '#E0B062', '#6B4636', '#C96F4A', '#8E8A94'], SH = ['#86B567', '#6FAEC4', '#C8665B', '#B08FC7', '#E3B64F', '#5B8A8A', '#E58A8A'];
export function person(v, look = null) {
  const clerk = !!look, me = clerk && smallHead(look);
  const sk = me ? me.sk : SK[v % 4], ha = HA[(v >> 2) % 6], sh = me ? me.sh : SH[(v >> 4) % 7], st = clerk ? 0 : (v >> 3) % 5, o = 1.500, x = (v >> 5) % 5;
  let s = E(0, 0, 13, 4, '#4A2E3B', 'none', 0, 'opacity=".2"') + `<g class="bob">`;
  s += both(k => P(`M${k * 1} -13h${k * 7}l${k * -1} 11h${k * -5}z`, v % 3 ? '#5D7391' : '#6B5660', O, o) + P(`M${k * 1} -3q${k * 7} -2 ${k * 9} 3h${k * -9}z`, '#F5EBDD', O, o));
  if (me) s += me.back;
  if (st === 1) s += P('M-17-38q-3 20 3 26h28q6-6 3-26z', ha, O, o);
  s += both(k => P(`M${k * 8} -25q${k * 7} 2 ${k * 7} 11l${k * -4} 1q${k * -1} -5 ${k * -4} -7z`, sh, O, o) + E(k * 13, -12.500, 2.600, 2.600, sk, O, 1.200)) + P('M-9-24q9-4 18 0l2 14q-11 4-22 0z', sh, O, o);
  if (clerk) s += P('M-5-24l-1 5q-3 1-3 4l-1 6q10 3 20 0l-1-6q0-3-3-4l-1-5q-5 2-10 0z', me.ap, O, o) + R(-5, -14, 10, 5, shade(me.ap, .85), 1, O, 1) + E(-3, -18.500, 1.500, 1.500, '#F2CE6B'); else s += star(0, -16, 3.500, '#FFF6E5');
  s += both(k => E(k * 15.500, -37, 3, 3.600, sk, O, o)) + P('M-15-40q0-13 15-13t15 13q1 17-15 18q-16-1-15-18z', sk, O, o);
  s += both(k => E(k * 6.200, -37, 2.300, 3, '#4B2E22') + E(k * 6.200 - .7, -38.200, .8, 1, '#fff') + E(k * 9.500, -32, 2.600, 1.600, '#F08A7B', 'none', 0, 'opacity=".55"') + P(`M${k * 4} -42.500q${k * 2.500} -1.500 ${k * 5} 0`, 'none', ha, 1.200)) + `<g class="mouth">${P('M-2.500-30.500q2.500 2.800 5 0', 'none', O, 1.200)}</g>`;
  if (me) return s + me.top + '</g>';
  s += [P('M-16-38q-3-18 16-18t16 18q-2-2-4-8q-3 2-6 1l2-3q-6 5-13 4l2-3q-5 2-9 1q-3 3-4 8z', ha, O, o), P('M-17-36q-4-21 17-21t17 21q-3-8-9-11q-8 5-19 4q-4 2-6 7z', ha, O, o), P('M-16-39q0-17 16-17t16 17l-4-6-4 3-4-4-4 4-5-4-4 4-3-2z', ha, O, o) + P('M-7-55l2-5 4 4 4-6 2 6 5-2-1 5z', ha, O, o), P('M-16-40q-6 0-5-7q0-6 6-6q3-7 9-5q6-4 11 1q7-1 7 6q6 3 2 9q-2 3-5 2q-3-7-8-6q-5 3-9 0q-5 1-8 6z', ha, O, o), P('M-16-40q0-16 16-16t16 16q-8-5-16-5t-16 5z', ha, O, o)][st];
  if (st === 4 || x === 1) s += P('M-16-43q0-15 16-15t16 15q-16-5-32 0z', SH[(v >> 1) % 7], O, o) + E(0, -59, 3, 3, '#FFF1D6', O, 1.200);
  if (x === 2) s += both(k => E(k * 6.200, -37, 4.300, 4.300, 'none', '#3A2B35', 1.300)) + P('M-2-37h4', 'none', '#3A2B35', 1.300);
  return s + '</g>';
}
export function bubble(kind, val) {
  const t = { dear: 'Trop cher !', empty: 'Rupture…', wait: 'Trop long !', love: '', shop: '' }[kind], w = t ? 66 : 28;
  const c = { dear: '#A8443E', empty: '#7B5560', wait: '#A8443E' }[kind];
  return P(`M${-w / 2 + 6} -92h${w - 12}q6 0 6 6v10q0 6-6 6h${-(w / 2 - 6 - 4)}l-4 5-4-5h${-(w / 2 - 6 - 4)}q-6 0-6-6v-10q0-6 6-6z`, '#FFFAF0', O, 1.500) + (t ? `<text x="0" y="-77" text-anchor="middle" class="bt" fill="${c}">${t}</text>` : kind === 'love' ? P('M0-74q-9-6-7-10.500q3-4 7 0q4-4 7 0q2 4.500-7 10.500z', '#D9605A', 'none', 0) : '');
}
export { box, FL, TP, at };
