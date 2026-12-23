// La boutique vivante : décor, clients qui marchent, file d'attente.
import * as A from './art.js?v=3';
import * as E from './engine.js?v=3';
import { PIDS } from './cards.js?v=3';
export const D = 240, DAY = 110, PATIENCE = 24;
const NS = 'http://www.w3.org/2000/svg', el = (n, h = '') => { const g = document.createElementNS(NS, n); g.innerHTML = h; return g; };
const CX = 108, CY = 148, DOOR = [76, 264];
export class Shop {
  constructor(svg, on) {
    this.svg = svg; this.on = on; svg.setAttribute('viewBox', '-212 -134 424 390');
    this.base = el('g', A.room(D)); this.furn = el('g'); this.back = el('g'); this.desk = el('g', `<g transform="translate(${A.iso(158, 134, 17).join(' ')}) scale(1.05)">${A.person(0, true)}</g>` + A.at(CX, CY, A.counter())); this.front = el('g'); this.fx = el('g');
    svg.replaceChildren(this.base, this.furn, this.back, this.desk, this.front, this.fx); this.reset();
  }
  reset() { this.list = []; this.queue = []; this.running = false; this.back.replaceChildren(); this.front.replaceChildren(); this.fx.replaceChildren(); }
  draw(s) {
    const caps = Object.fromEntries(PIDS.map(p => [p, E.cap(s, p)]));
    const key = JSON.stringify([s.shelf, s.showcase.map(x => x.k), s.up]); if (key === this.key) return; this.key = key;
    this.furn.innerHTML = `<g data-shelf="1">${A.at(14, 3, A.shelf(s.shelf, caps))}</g>` + (s.up.shelf ? `<g data-shelf="1">${A.at(122, 3, A.shelf(s.shelf, caps))}</g>` : A.plant(134, 16, 0, .9) + A.plant(222, 18, 0, 1.1))
      + `<g data-case="1"><g transform="scale(-1 1)">${A.at(34, 3, A.showcase(s.showcase, s.up.case))}</g></g>` + A.plant(16, 222, 0, .85);
  }
  start(s) { this.reset(); this.running = true; this.t = s.timeLeft ?? DAY; this.gap = this.t * .86 / Math.max(1, s.toCome); this.next = .6; }
  spot(i) { return i < 4 ? [150 - i * 30, 198] : [60, 198 - (i - 3) * 26]; }
  spawn(s) {
    s.toCome--; const c = { x: DOOR[0], y: DOOR[1], v: Math.floor(Math.random() * 9999), st: 'in', wait: 0, path: [], g: el('g') };
    c.g.innerHTML = `<g class="p">${A.person(c.v)}</g><g class="b"></g>`; c.g.setAttribute('class', 'client'); c.g.addEventListener('click', () => this.on.tap(c));
    const card = s.showcase.length && Math.random() < .3; c.path = card ? [[58, 160], [58, 60 + Math.random() * 40]] : [[70, 160], [70, 70], [40 + Math.random() * (s.up.shelf ? 160 : 55), 46 + Math.random() * 10]];
    this.list.push(c); this.front.append(c.g);
  }
  say(c, k, t = 2.4) { c.g.querySelector('.b').innerHTML = k ? A.bubble(k) : ''; c.say = k ? t : 0; }
  leave(c, k) { c.st = 'out'; c.path = [[84, 215], DOOR]; if (c.y < 110) c.path.unshift([70, 90]); if (k) this.say(c, k, 3); }
  requeue() { this.queue.forEach((c, i) => { c.path = [this.spot(i)]; }); }
  first() { const c = this.queue[0]; return c && !c.path.length ? c : null; }
  served(c, txt) { this.queue.shift(); this.leave(c, 'love'); this.requeue(); this.float(c, txt); }
  float(c, txt) { const [a, b] = A.iso(c.x, c.y), g = el('g', `<text class="gain" x="${a}" y="${b - 66}" text-anchor="middle">${txt}</text>`); this.fx.append(g); setTimeout(() => g.remove(), 1200); }
  tick(dt, s) {
    if (!this.running) return;
    this.t = Math.max(0, this.t - dt); s.timeLeft = this.t; this.next -= dt;
    if (this.next <= 0 && s.toCome > 0 && this.list.length < 11) { this.spawn(s); this.next = this.gap * (.6 + Math.random() * .8); }
    for (const c of [...this.list]) {
      if (c.say > 0 && (c.say -= dt) <= 0) this.say(c, null);
      if (c.path.length) {
        const [tx, ty] = c.path[0], dx = tx - c.x, dy = ty - c.y, d = Math.hypot(dx, dy), m = 78 * dt; c.walk = true;
        if (d <= m) { c.x = tx; c.y = ty; c.path.shift(); if (!c.path.length) this.arrive(c, s); } else { c.x += dx / d * m; c.y += dy / d * m; }
      } else {
        c.walk = false;
        if (c.st === 'look' && (c.wait += dt) > 1.6) {
          const r = E.decide(s); c.wait = 0;
          if (r.ok) { c.b = r.b; c.st = 'queue'; this.queue.push(c); c.path = [[70, 90], [70, 165], this.spot(this.queue.length - 1)]; } else this.leave(c, r.why);
          this.on.change(r);
        }
      }
      if (c.st === 'queue') { if (!c.path.length) c.wait += dt; if (c.wait > PATIENCE) { E.giveUp(s, c.b); this.queue = this.queue.filter(q => q !== c); this.leave(c, 'wait'); this.requeue(); this.on.change(); } }
      if (!this.list.includes(c)) continue; // parti : ne pas le redessiner
      const [a, b] = A.iso(c.x, c.y); c.g.setAttribute('transform', `translate(${a.toFixed(1)} ${b.toFixed(1)})`); c.g.classList.toggle('walk', !!c.walk);
      c.g.classList.toggle('angry', c.st === 'queue' && c.wait > PATIENCE * .6);
      const lay = c.y > 172 || c.x < 95 ? this.front : this.back; if (c.g.parentNode !== lay) lay.append(c.g);
    }
    for (const l of [this.back, this.front]) { const cs = this.list.filter(c => c.g.parentNode === l).sort((p, q) => p.x + p.y - q.x - q.y); if (cs.some((c, i) => l.children[i] !== c.g)) l.append(...cs.map(c => c.g)); }
    if (this.t <= 0) s.toCome = 0;
    if (!s.toCome && !this.list.length) { this.running = false; this.on.end(); }
  }
  arrive(c, s) { if (c.st === 'in') { c.st = 'look'; c.wait = 0; } else if (c.st === 'out') { c.g.remove(); this.list = this.list.filter(x => x !== c); } }
}
