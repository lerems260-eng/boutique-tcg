// La boutique vivante : décor, clients qui marchent, file d'attente.
import * as A from './art.js?v=4';
import * as E from './engine.js?v=4';
import { PIDS } from './cards.js?v=4';
export const D = 240, DAY = 110, PATIENCE = 24;
const NS = 'http://www.w3.org/2000/svg', el = (n, h = '') => { const g = document.createElementNS(NS, n); g.innerHTML = h; return g; };
const CX = 108, CY = 148, DOOR = [76, 264], TABLE = i => [300, 42 + i * 52], PLAY = 15;
export class Shop {
  constructor(svg, on) {
    this.svg = svg; this.on = on; this.props = [];
    this.base = el('g'); this.furn = el('g'); this.back = el('g'); this.desk = el('g'); this.front = el('g'); this.fx = el('g');
    svg.replaceChildren(this.base, this.furn, this.back, this.desk, this.front, this.fx); this.reset();
  }
  reset() { this.hosted = ''; this.list = []; this.queue = []; this.running = false; this.back.replaceChildren(); this.front.replaceChildren(...this.props.map(p => p.g)); this.fx.replaceChildren(); }
  draw(s) {
    const caps = Object.fromEntries(PIDS.map(p => [p, E.cap(s, p)]));
    const key = JSON.stringify([s.shelf, s.showcase.map(x => x.k), s.up, s.look, s.lvl]); if (key === this.key) return; this.key = key;
    const big = !!s.up.room, id = E.pids(s);
    if (big !== this.big) { this.big = big; this.svg.setAttribute('viewBox', big ? '-212 -134 524 446' : '-212 -134 424 390'); this.base.innerHTML = A.room(D, big ? D + 114 : D); }
    this.desk.innerHTML = `<g data-me="1" transform="translate(${A.iso(158, 134, 17).join(' ')}) scale(1.05)">${A.person(0, s.look)}</g>` + A.at(CX, CY, A.counter());
    if (this.props.length !== E.tables(s) * 3) {
      this.props.forEach(p => p.g.remove()); this.props = [];
      for (let i = 0; i < E.tables(s); i++) { const [x, y] = TABLE(i); this.props.push({ x, y, g: el('g', A.at(x, y, A.table(i))) }, ...[-1, 1].map(k => ({ x: x + k * 33, y, chair: 1, g: el('g', A.at(x + k * 33, y, A.chair())) }))); }
      this.front.append(...this.props.map(p => p.g));
    }
    this.furn.innerHTML = `<g data-shelf="1">${A.at(14, 3, A.shelf(s.shelf, caps))}</g>` + (s.up.shelf ? `<g data-shelf="1">${A.at(122, 3, A.shelf(s.shelf, caps))}</g>` : A.plant(134, 16, 0, .9) + (big ? '' : A.plant(222, 18, 0, 1.1)))
      + (id.includes('sl') ? `<g data-shelf="1"><g transform="scale(-1 1)">${A.at(152, 3, A.rack(s.shelf, caps, id.includes('db')))}</g></g>` : '') + (id.includes('bo') ? `<g data-shelf="1">${A.at(236, 3, A.fridge(s.shelf.bo, caps.bo))}</g>` : '')
      + `<g data-case="1"><g transform="scale(-1 1)">${A.at(34, 3, A.showcase(s.showcase, s.up.case))}</g></g>` + A.plant(16, 222, 0, .85);
  }
  start(s) { this.reset(); this.running = true; this.t = s.timeLeft ?? DAY; this.gap = this.t * .86 / Math.max(1, s.toCome); this.next = .6; }
  host(e, playing) { // soirée tournoi : les joueurs en lice sont assis, les autres regardent
    const c = e.rounds.at(-1), sig = e.rounds.length + (playing ? 'p' : ''); if (sig === this.hosted) return; this.reset(); this.hosted = sig;
    const seats = this.props.filter(p => p.chair), out = e.players.map((_, i) => i).filter(i => !c.includes(i));
    const all = [...c.map((p, i) => p === null ? null : { p, x: seats[i].x, y: seats[i].y, z: 11 }), ...out.map((p, i) => ({ p, x: 224 - i * 27, y: 212 + i % 2 * 14, z: 0 }))].filter(Boolean);
    all.forEach(o => { o.g = el('g', A.person(e.players[o.p].v)); o.g.setAttribute('class', playing && o.z ? 'walk' : ''); o.g.setAttribute('transform', `translate(${A.iso(o.x, o.y, o.z).join(' ')})`); });
    const z = o => o.x + o.y - (o.chair ? 1 : 0); this.front.append(...[...all, ...this.props].sort((a, b) => z(a) - z(b)).map(o => o.g));
  }
  spot(i) { return i < 4 ? [150 - i * 30, 198] : [60, 198 - (i - 3) * 26]; }
  spawn(s) {
    s.toCome--; const c = { x: DOOR[0], y: DOOR[1], v: Math.floor(Math.random() * 9999), st: 'in', wait: 0, path: [], g: el('g') };
    c.g.innerHTML = `<g class="p">${A.person(c.v)}</g><g class="b"></g>`; c.g.setAttribute('class', 'client'); c.g.addEventListener('click', () => this.on.tap(c));
    const card = s.showcase.length && Math.random() < .3; c.path = card ? [[58, 160], [58, 60 + Math.random() * 40]] : [[70, 160], [70, 70], [40 + Math.random() * (s.up.shelf ? 160 : 55), 46 + Math.random() * 10]];
    this.list.push(c); this.front.append(c.g);
  }
  say(c, k, t = 2.4) { c.g.querySelector('.b').innerHTML = k ? A.bubble(k) : ''; c.say = k ? t : 0; }
  leave(c, k) { c.st = 'out'; c.path = [[84, 215], DOOR]; if (c.x > 226) c.path.unshift([234, c.y], [234, 224], [150, 224]); else if (c.y < 110) c.path.unshift([70, 90]); if (k) this.say(c, k, 3); }
  requeue() { this.queue.forEach((c, i) => { c.path = [this.spot(i)]; }); }
  first() { const c = this.queue[0]; return c && !c.path.length ? c : null; }
  served(c, txt, s) {
    this.queue.shift(); this.float(c, txt);
    const seats = this.props.filter(p => p.chair), busy = this.list.filter(x => x.seat).map(x => x.seat), free = seats.filter(p => !busy.includes(p));
    if (this.t > 12 && free.length && E.wantsSeat(s, busy.length)) { c.seat = free[Math.floor(Math.random() * free.length)]; c.st = 'goplay'; c.b = null; c.path = [[150, 224], [234, 224], [234, c.seat.y], [c.seat.x, c.seat.y]]; this.say(c, 'love'); } else this.leave(c, 'love');
    this.requeue();
  }
  play(c, dt, s) { // un joueur assis : boisson à mi-partie, puis il rachète ou s'en va
    c.play += dt;
    if (!c.drank && c.play > PLAY * .4) { c.drank = true; const v = E.drink(s); if (v) { this.float(c, '+' + v.toLocaleString('fr-FR', { minimumFractionDigits: 2 }) + ' €'); this.on.change(); } }
    if (c.play > PLAY || this.t <= 0) { c.seat = null; if (this.t > 5 && E.again(s)) { c.st = 'in'; c.path = [[234, c.y], [234, 100], [130, 70], [60 + Math.random() * 40, 48]]; } else this.leave(c, 'love'); }
  }
  float(c, txt) { const [a, b] = A.iso(c.x, c.y), g = el('g', `<text class="gain" x="${a}" y="${b - 66}" text-anchor="middle">${txt}</text>`); this.fx.append(g); setTimeout(() => g.remove(), 1200); }
  tick(dt, s) {
    if (!this.running) return;
    this.t = Math.max(0, this.t - dt); s.timeLeft = this.t; this.next -= dt;
    if (this.next <= 0 && s.toCome > 0 && this.list.filter(c => !c.seat).length < 11) { this.spawn(s); this.next = this.gap * (.6 + Math.random() * .8); }
    for (const c of [...this.list]) {
      if (c.say > 0 && (c.say -= dt) <= 0) this.say(c, null);
      if (c.path.length) {
        const [tx, ty] = c.path[0], dx = tx - c.x, dy = ty - c.y, d = Math.hypot(dx, dy), m = 78 * dt; c.walk = true;
        if (d <= m) { c.x = tx; c.y = ty; c.path.shift(); if (!c.path.length) this.arrive(c, s); } else { c.x += dx / d * m; c.y += dy / d * m; }
      } else {
        c.walk = false; if (c.st === 'play') this.play(c, dt, s);
        if (c.st === 'look' && (c.wait += dt) > 1.6) {
          const r = E.decide(s); c.wait = 0;
          if (r.ok) { c.b = r.b; c.st = 'queue'; this.queue.push(c); c.path = [[70, 90], [70, 165], this.spot(this.queue.length - 1)]; } else this.leave(c, r.why);
          this.on.change(r);
        }
      }
      if (c.st === 'queue') { if (!c.path.length) c.wait += dt; if (c.wait > PATIENCE) { E.giveUp(s, c.b); this.queue = this.queue.filter(q => q !== c); this.leave(c, 'wait'); this.requeue(); this.on.change(); } }
      if (!this.list.includes(c)) continue; // parti : ne pas le redessiner
      const [a, b] = A.iso(c.x, c.y, c.st === 'play' ? 11 : 0); c.g.setAttribute('transform', `translate(${a.toFixed(1)} ${b.toFixed(1)})`); c.g.classList.toggle('walk', !!c.walk);
      c.g.classList.toggle('angry', c.st === 'queue' && c.wait > PATIENCE * .6);
      const lay = c.y > 172 || c.x < 95 || c.x > 222 ? this.front : this.back; if (c.g.parentNode !== lay) lay.append(c.g);
    }
    for (const l of [this.back, this.front]) { const z = c => c.x + c.y - (c.chair ? 1 : 0), cs = [...this.list, ...this.props].filter(c => c.g.parentNode === l).sort((p, q) => z(p) - z(q)); if (cs.some((c, i) => l.children[i] !== c.g)) l.append(...cs.map(c => c.g)); }
    if (this.t <= 0) s.toCome = 0;
    if (!s.toCome && !this.list.length) { this.running = false; this.on.end(); }
  }
  arrive(c, s) { if (c.st === 'in') { c.st = 'look'; c.wait = 0; } else if (c.st === 'goplay') { c.st = 'play'; c.play = 0; c.drank = false; } else if (c.st === 'out') { c.g.remove(); this.list = this.list.filter(x => x !== c); } }
}
