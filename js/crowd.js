/* The opening scene: a colossal black stone M in orange light, and the crowd in front of it.
 *
 *   import {mountCrowd} from './js/crowd.js';
 *   const crowd = mountCrowd(hostElement, {onReady(info){}});   // info.live is false when the stills are used
 *   crowd.setFixed(true);    // they walk in
 *   crowd.setFixed(false);   // they hesitate and turn away
 *   crowd.destroy();
 *
 * How it stays cheap: one draw call for all the people, one for all their shadows. The walk itself is worked
 * out on the graphics card. Shadows are the same figures flattened on the floor in one flat colour, so there
 * is no shadow map. The floor and the air are never drawn: they are simply the page's --hot.
 */

const THREE_URL = '../vendor/three.module.min.js';

/* The mark. x runs -1..1, y runs 0..1, and the real width is ASPECT times the height. Change the logo here. */
const MARK = [[-1,1],[-.4,1],[0,.6],[.4,1],[1,1],[1,0],[.49,0],[.49,.66],[.31,.66],[.31,0],[-.31,0],[-.31,.66],[-.49,.66],[-.49,0],[-1,0]];
const ASPECT = .655;
const DOOR = {inner: .31, outer: .49, top: .66};

/* Two framings. One unit is the height of one person.
 *  H, T, yaw   the stone: height, thickness, turn
 *  D, h, cx    the camera: distance, height above the floor, how far left of the stone it stands
 *  size        stone height as a share of the hero's height
 *  ax, base    where the middle of the stone's foot sits, as a share of the hero's width and height
 *  left, right how far the crowd may spread, measured on the plane of the stone */
const FRAMING = {
  wide:  {H: 21, T: 5.4, yaw: .13, D: 46, h: 15.5, cx: -10, size: .60, ax: .72, base: .72, left: -12, right: 26, count: 340},
  phone: {H: 13.5, T: 3.5, yaw: .13, D: 33, h: 11, cx: -6.5, size: .312, ax: .49, base: .872, left: -15.5, right: 15.5, count: 215}
};
const SUN = [-.80, .44, -.40];           // towards the sun: low, from the left and a little behind
const isPhone = (w, h) => w <= h;        // the same rule as the container query in crowd.css

/* ------------------------------------------------------------------ small helpers */
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const wrap = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
function seeded(a) {                     // the same crowd every time, so the still and the first live frame match
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

/* ------------------------------------------------------------------ the crowd's behaviour */
const ARRIVE = 0, LOOK = 1, CLOSER = 2, LEAVE = 3, ENTER = 4, WAIT = 5;
const FLOATS = 12;                       // what each person sends to the graphics card every frame

function makeCrowd(F) {
  const rnd = seeded(20), N = F.count, half = F.H * ASPECT / 2;
  const cos = Math.cos(F.yaw), sin = Math.sin(F.yaw);
  const toWorld = (lx, lz) => [lx * cos + lz * sin, -lx * sin + lz * cos];
  const localX = (x, z) => x * cos - z * sin, localZ = (x, z) => x * sin + z * cos;
  // A floor point from where it appears on the plane of the stone (sx sideways, sy up).
  const floorAt = (sx, sy) => { const s = (F.h - sy) / F.h; return [F.cx + (sx - F.cx) / s, F.D - F.D / s]; };
  const seenX = (x, z) => F.cx + (x - F.cx) * F.D / (F.D - z);
  const V = F.H / F.size, low = -V * (1 - F.base);   // bottom edge of the hero on the plane of the stone
  const phone = F.left < -15;

  const doorX = (DOOR.inner + DOOR.outer) / 2 * half, doorHalf = (DOOR.outer - DOOR.inner) / 2 * half;
  const front = F.T / 2;

  /* The streams: curves from the edges of the view to the doorways. */
  const rivers = [];
  const river = (sx, sy, door, bend) => {
    const a = floorAt(sx, sy), b = floorAt(...bend), c = toWorld(door * doorX, front + F.H * .42), d = toWorld(door * doorX, front + .2);
    const pts = [];
    for (let i = 0; i <= 60; i++) {
      const t = i / 60, u = 1 - t;
      pts.push([0, 1].map(k => u*u*u*a[k] + 3*u*u*t*b[k] + 3*u*t*t*c[k] + t*t*t*d[k]));
    }
    pts.push(toWorld(door * doorX, -front - 1.5));
    const len = [0];
    for (let i = 1; i < pts.length; i++) len.push(len[i-1] + Math.hypot(pts[i][0]-pts[i-1][0], pts[i][1]-pts[i-1][1]));
    rivers.push({pts, len, total: len[len.length-1], doorAt: len[len.length-2], next: 0, queue: 0, door});
  };
  if (phone) {
    river(-15, low - 3, -1, [-9, low * .8]); river(-3, low - 3, -1, [-3, low]);
    river(15, low - 3, 1, [9, low * .8]);    river(4, low - 3, 1, [3, low]);
  } else {
    river(-10, low - 3, -1, [-8, low * .7]); river(7, low - 3, -1, [6, low * .8]);
    river(17, low - 3, 1, [11, low * .7]);   river(F.right + 1, -4.5, 1, [15, -4.5]);
  }
  const at = (r, s) => {
    let lo = 0, hi = r.len.length - 1; s = clamp(s, 0, r.total);
    while (hi - lo > 1) { const m = lo + hi >> 1; if (r.len[m] <= s) lo = m; else hi = m; }
    const t = (s - r.len[lo]) / (r.len[hi] - r.len[lo]), a = r.pts[lo], b = r.pts[hi], l = r.len[hi] - r.len[lo];
    return [mix(a[0], b[0], t), mix(a[1], b[1], t), (b[0]-a[0]) / l, (b[1]-a[1]) / l];
  };

  /* Somewhere just out of view. */
  const edge = () => {
    const r = rnd();
    if (phone) {
      if (r < .40) return floorAt(mix(-13, 13, rnd()), low - 2);
      return floorAt((r < .7 ? -1 : 1) * 16, mix(low * .8, F.h * .62, Math.pow(rnd(), 1.4)));
    }
    if (r < .52) return floorAt(mix(-11, 22, rnd()), low - 2);
    return floorAt(F.right + rnd() * 2, mix(low * .9, F.h * .72, Math.pow(rnd(), 1.3)));
  };
  /* A place in front of the doors where someone stops and has a look. */
  const pause = () => {
    for (let i = 0; i < 12; i++) {
      const r = front + 2.2 + F.H * .75 * Math.pow(rnd(), .85), a = (rnd() - .5) * 2.5, side = rnd() < .5 ? -1 : 1;
      const p = toWorld(side * doorX * .8 + Math.sin(a) * r, Math.max(front + 1.8, Math.cos(a) * r));
      const sx = seenX(p[0], p[1]);
      if (sx > F.left + 1 && sx < F.right - 6) return p;
    }
    return toWorld(0, front + 6);
  };

  const people = [];
  for (let i = 0; i < N; i++) people.push({
    x: 0, z: 0, a: 0, v: 0, state: WAIT, wait: 0, gx: 0, gz: 0, looks: 0, river: null, s: 0, lane: rnd() * 2 - 1,
    size: mix(.88, 1.1, rnd()) * (rnd() < .06 ? .72 : 1), pace: mix(.62, .98, rnd()), phase: rnd(), stride: 0,
    look: 0, lookTo: 0, lookWait: 0, tilt: 0, hand: 0, slump: 0, near: false, phoner: rnd() < .3, react: 0, fixed: false, seed: rnd()
  });

  const pickRiver = () => rivers[Math.floor(rnd() * rivers.length)];
  const setOut = (p) => {                // start again from an edge
    p.v = p.pace; p.looks = rnd() < .45 ? 2 : 1; p.slump = 0; p.hand = 0; p.fixed = goal;
    if (goal) {
      const r = pickRiver();
      if (r.next > time) { p.wait = .2 + rnd(); p.state = WAIT; p.x = 999; return; }
      r.next = time + (phone ? .64 : .50) * (r.queue > 14 ? 1.7 : 1);
      const q = at(r, 0); join(p, r, 0);
      p.x = q[0] + q[3] * p.lane * 1.5; p.z = q[1] - q[2] * p.lane * 1.5; p.a = Math.atan2(q[2], q[3]);
      return;
    }
    const e = edge(); p.x = e[0]; p.z = e[1];
    if (rnd() < .012) { const r = nearest(p); join(p, r[0], r[1]); }
    else { const g = pause(); p.gx = g[0]; p.gz = g[1]; p.state = ARRIVE; }
    p.a = Math.atan2(p.gx - p.x, p.gz - p.z);
  };
  const join = (p, r, s) => { p.river = r; p.s = s; p.state = ENTER; const q = at(r, s + 2); p.gx = q[0]; p.gz = q[1]; };
  const nearest = (p) => {               // the easiest stream to join from here
    let best = 1e9, out = [rivers[0], 0];
    for (const r of rivers) for (let i = 0; i < r.pts.length - 4; i += 2) {
      const d = Math.hypot(r.pts[i][0] - p.x, r.pts[i][1] - p.z), side = localX(p.x, p.z) * r.door < -1.5 ? 4 : 0;
      const c = d * 1.6 + (r.doorAt - r.len[i]) * .35 + side; if (c < best) { best = c; out = [r, r.len[i]]; }
    }
    return out;
  };
  const leave = (p) => { const e = edge(); p.gx = e[0]; p.gz = e[1]; p.state = LEAVE; p.hand = 0; };

  /* A cheap grid so people only check their neighbours. */
  const cell = 1.7, grid = new Map(), key = (x, z) => (Math.floor(x / cell) + 200) * 1000 + Math.floor(z / cell) + 200;
  let goal = false, time = 0;

  function step(dt) {
    time += dt;
    grid.clear();
    for (const r of rivers) r.queue = 0;
    for (const p of people) if (p.state === ENTER && p.near) p.river.queue++;
    for (const p of people) if (p.state !== WAIT) { const k = key(p.x, p.z), g = grid.get(k); g ? g.push(p) : grid.set(k, [p]); }

    for (const p of people) {
      if (p.state === WAIT) { if ((p.wait -= dt) <= 0) setOut(p); continue; }

      // Everyone notices the change in their own time.
      if (p.fixed !== goal && (p.react -= dt) <= 0) {
        p.fixed = goal; p.hand = 0;
        if (goal) { const r = nearest(p); join(p, r[0], r[1]); }
        else if (localZ(p.x, p.z) > front + .4) {
          const g = pause(); p.gx = g[0]; p.gz = g[1]; p.state = ARRIVE; p.looks = 1;
          if (Math.hypot(p.x, p.z) < F.H * .8) { p.state = LOOK; p.wait = 1 + rnd() * 3.5; }
        }
      }

      let want = p.pace, near = 1e9;
      if (p.state === ENTER) {
        const r = p.river, q = at(r, p.s);
        p.s = Math.max(p.s, p.s + clamp((p.x - q[0]) * q[2] + (p.z - q[1]) * q[3], 0, 1.2));
        const left = r.doorAt - p.s, t = at(r, p.s + (left < 3 ? .9 : 1.9)), file = Math.sign(p.lane) * doorHalf * .42;
        const wide = mix(file, p.lane * 1.8, smooth(1.5, 13, left)); p.near = left < 5;
        p.gx = t[0] + t[3] * wide; p.gz = t[1] - t[2] * wide;
        want = goal ? mix(1.25, 1.5, p.seed) + (p.near ? (phone ? 1.3 : .9) : 0) : p.pace;
        if (localZ(p.x, p.z) < -.9) { p.state = WAIT; p.wait = goal ? rnd() * 1.5 : rnd() * 3; p.x = 999; continue; }
      } else {
        near = Math.hypot(p.gx - p.x, p.gz - p.z);
        if (p.state === ARRIVE || p.state === CLOSER) {
          want *= clamp(near / 4 + .25, .3, 1);
          if (near < .5) { p.state = LOOK; p.wait = 2 + rnd() * 5; p.lookWait = 0; p.hand = p.phoner && rnd() < .6 ? 1 : 0; }
        } else if (p.state === LEAVE) {
          want *= .9; if (near < 1.2) { p.state = WAIT; p.wait = rnd() * 2; p.x = 999; continue; }
        } else if (p.state === LOOK) {
          want = 0;
          if ((p.wait -= dt) <= 0) {
            p.looks--;
            if (p.looks > 0) {           // a few unsure steps closer
              const k = Math.min(.45, 4 / Math.max(4, Math.hypot(p.x, p.z)));
              const lz = localZ(p.x, p.z), lx = localX(p.x, p.z), q = toWorld(mix(lx, Math.sign(lx || 1) * doorX, k), Math.max(front + 1.6, lz * (1 - k)));
              p.gx = q[0]; p.gz = q[1]; p.state = CLOSER; p.hand = 0;
            } else leave(p);
          }
        }
      }

      // Which way to go. If the stone is in the way, aim for its nearest corner first.
      let gx = p.gx - p.x, gz = p.gz - p.z;
      if (p.state !== LOOK && !(p.state === ENTER && (p.near || localZ(p.x, p.z) > front))) {
        const ax = localX(p.x, p.z), az = localZ(p.x, p.z), bx = localX(p.gx, p.gz), bz = localZ(p.gx, p.gz), m = 1.1;
        if ((az > front) !== (bz > front) || Math.min(az, bz) < front && Math.abs(ax) < half + m) {
          const t = clamp((front - az) / (bz - az || 1e-6), 0, 1), t2 = clamp((-front - az) / (bz - az || 1e-6), 0, 1);
          if (Math.min(Math.abs(mix(ax, bx, t)), Math.abs(mix(ax, bx, t2))) < half + .5) {
            const side = Math.sign(ax + bx || 1), q = toWorld(side * (half + m), (Math.abs(ax) < half + .7 ? Math.sign(az) : Math.sign(bz)) * (front + m));
            gx = q[0] - p.x; gz = q[1] - p.z;
          }
        }
      }
      const gl = Math.hypot(gx, gz) || 1; gx /= gl; gz /= gl;

      // Keep clear of each other: step round people who are about to be in the way.
      let px = 0, pz = 0, slow = 1;
      const fx = Math.sin(p.a), fz = Math.cos(p.a), ci = Math.floor(p.x / cell) + 200, cj = Math.floor(p.z / cell) + 200;
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
        const g = grid.get((ci + i) * 1000 + cj + j); if (!g) continue;
        for (const o of g) {
          if (o === p) continue;
          const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz) || .01; if (d > 1.7) continue;
          const queue = p.state === ENTER && o.state === ENTER, room = queue ? (p.near ? .40 : .55) : .78;
          if (d < room) { const k = (room - d) / room * 1.5; px += dx / d * k; pz += dz / d * k; }
          const ahead = -(dx * fx + dz * fz) / d;
          if (p.state === ENTER) { if (ahead > .82 && queue) slow = Math.min(slow, clamp((d - .36) / .36, .15, 1)); }
          if (ahead > .55 && p.v > .1 && !(queue && p.near)) {
            const rx = Math.sin(o.a) * o.v - fx * p.v, rz = Math.cos(o.a) * o.v - fz * p.v, rr = rx * rx + rz * rz;
            const t = rr > .01 ? (dx * rx + dz * rz) / rr : 0;
            if (t > 0 && t < 2.2) {
              const side = -dx * fz + dz * fx, miss = Math.abs(-(dx - rx * t) * fz + (dz - rz * t) * fx);
              if (miss < .75) { const s = (side > 0 ? -1 : 1) * (1 - t / 2.4) * .55; px += fz * s; pz -= fx * s; }
            }
          }
        }
      }
      want *= slow;

      let to, speed;
      if (want > 0) {
        const wx = gx * want + px * .8, wz = gz * want + pz * .8;
        to = Math.atan2(wx, wz); speed = Math.min(Math.hypot(wx, wz), want * 1.15);
      } else {
        to = p.state === LOOK ? Math.atan2(-p.x, -p.z) + (p.seed - .5) * 1.4 : p.a; speed = 0;
      }
      const off = wrap(to - p.a), turn = clamp(off * 5, -1, 1) * (p.fixed ? 3.6 : 2.5) * dt;
      const turned = Math.abs(turn) < Math.abs(off) ? turn : off;
      p.a = wrap(p.a + turned);
      speed *= Math.max(.12, Math.cos(off));
      p.v += clamp(speed - p.v, -2.2 * dt, 1.7 * dt);
      p.x += Math.sin(p.a) * p.v * dt; p.z += Math.cos(p.a) * p.v * dt;

      // Steps follow distance covered, which is what stops feet from sliding.
      const stride = (.40 + .46 * Math.min(p.v, 1.4)) * p.size, spin = Math.abs(turned) * .16;
      p.phase = (p.phase + p.v * dt / stride + spin) % 1;
      const amp = clamp(p.v / .3, 0, 1); p.stride += (Math.max(amp * stride / p.size, spin > .002 ? .16 : 0) - p.stride) * Math.min(1, 9 * dt);

      // Heads: they look about while deciding, look down as they go, and look ahead when it works.
      if ((p.lookWait -= dt) <= 0) {
        p.lookWait = .7 + rnd() * 1.5;
        p.lookTo = p.state === LOOK ? (rnd() - .5) * 2.3 : p.fixed ? 0 : (rnd() - .5) * .8;
      }
      p.look += (p.lookTo - p.look) * Math.min(1, 6 * dt);
      p.tilt += ((p.state === LOOK ? (p.hand > .5 ? .5 : -.32) : p.state === LEAVE ? .42 : 0) - p.tilt) * Math.min(1, 3 * dt);
      p.slump += ((p.state === LEAVE ? 1 : 0) - p.slump) * Math.min(1, 2 * dt);
    }

    // Nobody stands inside anybody, and nobody walks through stone.
    for (const p of people) {
      if (p.state === WAIT) continue;
      const ci = Math.floor(p.x / cell) + 200, cj = Math.floor(p.z / cell) + 200;
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
        const g = grid.get((ci + i) * 1000 + cj + j); if (!g) continue;
        for (const o of g) {
          if (o === p || o.state === WAIT) continue;
          const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz) || .01;
          if (d < .46) { const k = (.46 - d) * .5 * Math.min(1, 7 * dt) / d; p.x += dx * k; p.z += dz * k; o.x -= dx * k; o.z -= dz * k; }
        }
      }
      let lx = localX(p.x, p.z), lz = localZ(p.x, p.z);
      const pad = .34, ox = half + pad - Math.abs(lx), oz = front + pad - Math.abs(lz);
      if (ox > 0 && oz > 0) {
        const side = Math.sign(lx) || 1, inDoor = p.state === ENTER && Math.abs(Math.abs(lx) - doorX) < doorHalf + .25;
        if (inDoor) { const k = Math.max(.02, doorHalf - .26); lx = side * clamp(Math.abs(lx), doorX - k, doorX + k); }
        else if (ox < oz) lx = Math.sign(lx) * (half + pad); else lz = Math.sign(lz) * (front + pad);
        const q = toWorld(lx, lz); p.x = q[0]; p.z = q[1];
      }
    }
  }

  function setFixed(on) {
    if (goal === on) return; goal = on;
    for (const r of rivers) r.next = time;
    for (const p of people) {
      p.react = rnd() * .55 + Math.hypot(p.x, p.z) * .012;
      if (p.state === WAIT) p.wait = on ? rnd() * 6 : rnd() * rnd() * 26;   // newcomers trickle in, they don't arrive as a wall
    }
  }

  /* Fill the scene as if it had been running for a while. Split into slices so it never blocks the page. */
  const WARM = 220, DT = 1 / 12; let warmed = 0;
  function seat() {
    for (const p of people) {
      if (goal) {
        const r = pickRiver(); if (rnd() > (phone ? .36 : .56)) { p.wait = rnd() * 18; continue; }
        const s = rnd() * (r.doorAt - 1), q = at(r, s); join(p, r, s); p.fixed = true;
        p.x = q[0] + q[3] * p.lane; p.z = q[1] - q[2] * p.lane; p.a = Math.atan2(q[2], q[3]); p.v = 1.3; continue;
      }
      const e = edge(), g = pause(), k = rnd(), t = rnd();
      p.looks = rnd() < .45 ? 2 : 1;
      if (k < .36) { p.x = g[0]; p.z = g[1]; p.state = LOOK; p.wait = rnd() * 7; p.a = Math.atan2(-g[0], -g[1]); continue; }
      p.x = mix(e[0], g[0], t); p.z = mix(e[1], g[1], t); p.v = p.pace;
      if (k < .70) { p.gx = g[0]; p.gz = g[1]; p.state = ARRIVE; } else { p.gx = e[0]; p.gz = e[1]; p.state = LEAVE; p.slump = 1; }
      p.a = Math.atan2(p.gx - p.x, p.gz - p.z);
    }
  }
  function warm(ms) {
    const end = performance.now() + ms;
    if (!warmed) seat();
    while (warmed < WARM) { step(DT); warmed++; if (performance.now() > end) return false; }
    return true;
  }

  function write(out) {
    let i = 0;
    for (const p of people) {
      const gone = p.state === WAIT;
      out[i++] = p.x; out[i++] = p.z; out[i++] = p.a; out[i++] = gone ? 0 : p.size;
      out[i++] = p.phase; out[i++] = p.stride * 1.75; out[i++] = p.v; out[i++] = p.seed;
      out[i++] = p.look; out[i++] = p.tilt; out[i++] = p.hand; out[i++] = p.slump;
    }
  }
  return {people, step, warm, write, setFixed, half, front, doorX, doorHalf, localX, localZ};
}

/* ------------------------------------------------------------------ one little person, about 1.75 m tall */
/* Every point knows which part of the body it belongs to, so the shader can bend it at the right joint. */
const PART = {torso: 0, head: 1, hair: 2, thigh: 3, shin: 4, foot: 5, arm: 6, fore: 7, longHair: 8, pack: 9, hand: 10};
function makeFigure(THREE) {
  const pos = [], nor = [], part = [], idx = [];
  // A tube through a list of rings [y, halfWidth, halfDepth, zOffset], closed at both ends.
  const tube = (id, side, rings, n = 8, ox = 0, hem = 0) => {
    const start = pos.length / 3;
    rings.forEach(([y, rx, rz, z = 0], r) => {
      const a = rings[Math.max(0, r - 1)], b = rings[Math.min(rings.length - 1, r + 1)];
      const slope = (b[1] - a[1]) / ((b[0] - a[0]) || 1e-3);
      for (let i = 0; i < n; i++) {
        const t = i / n * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
        pos.push(ox + c * rx, y, z + s * rz);
        const l = Math.hypot(c / rx, s / rz) || 1, nx = c / rx / l, nz = s / rz / l, ny = -clamp(slope, -4, 4), m = Math.hypot(1, ny);
        nor.push(nx / m, ny / m, nz / m); part.push(id, side, r === 0 ? hem : 0);
      }
    });
    for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < n; i++) {
      const a = start + r * n + i, b = start + r * n + (i + 1) % n; idx.push(a, a + n, b, b, a + n, b + n);
    }
    for (const [r, up] of [[0, -1], [rings.length - 1, 1]]) {
      const c = pos.length / 3; pos.push(ox, rings[r][0], rings[r][3] || 0); nor.push(0, up, 0); part.push(id, side, r === 0 ? hem : 0);
      for (let i = 0; i < n; i++) { const a = start + r * n + i, b = start + r * n + (i + 1) % n; up > 0 ? idx.push(a, c, b) : idx.push(a, b, c); }
    }
  };
  const ball = (id, y, z, rx, ry, rz, n = 9, m = 6) => {
    const rings = [];
    for (let i = 0; i <= m; i++) { const t = (i / m - .5) * Math.PI * .97; rings.push([y + Math.sin(t) * ry, Math.max(.004, Math.cos(t) * rx), Math.max(.004, Math.cos(t) * rz), z]); }
    tube(id, 0, rings, n);
  };
  // Torso: hem, hips, waist, chest, shoulders, neck. Height measured from the hips.
  tube(PART.torso, 0, [[-.11,.176,.138],[.02,.168,.128],[.20,.148,.108],[.38,.178,.128],[.47,.182,.115],[.545,.118,.082],[.60,.055,.055],[.67,.050,.050]], 10, 0, 1);
  ball(PART.head, .775, .012, .102, .130, .114);
  ball(PART.hair, .804, -.020, .113, .121, .119);
  tube(PART.longHair, 0, [[.52,.075,.035,-.10],[.66,.105,.055,-.085],[.80,.10,.06,-.06]], 8);
  tube(PART.pack, 0, [[.10,.13,.07,-.19],[.16,.145,.09,-.20],[.42,.14,.085,-.19],[.50,.10,.05,-.16]], 8);
  for (const s of [-1, 1]) {
    tube(PART.thigh, s, [[-.46,.062,.066],[-.22,.080,.086],[0,.092,.098]], 7);
    tube(PART.shin, s, [[-.45,.043,.047],[-.2,.060,.066],[.02,.062,.066]], 7);
    tube(PART.foot, s, [[-.08,.050,.135,.055],[-.04,.052,.130,.050],[.02,.042,.062,0]], 7);
    tube(PART.arm, s, [[-.30,.046,.050],[-.12,.054,.058],[.02,.058,.060]], 6);
    tube(PART.fore, s, [[-.25,.036,.040],[-.1,.046,.050],[.03,.046,.050]], 6);
    tube(PART.hand, s, [[-.355,.022,.034],[-.30,.034,.042],[-.24,.028,.032]], 6);
  }
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('part', new THREE.Float32BufferAttribute(part, 3));
  g.setIndex(idx);
  return g;
}

/* The walk. Feet are pinned to the floor for as long as they carry weight, and the knees are solved from there. */
const RIG = /* glsl */`
attribute vec3 part;
attribute vec4 iA, iB, iC, iV;           // place and size, step, head and hands, clothes
uniform float uFixed;
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
void bend(inout vec3 p,inout vec3 n,float a){p.yz=rot(a)*p.yz;n.yz=rot(a)*n.yz;}   // forward swing is negative
void turnY(inout vec3 p,inout vec3 n,float a){mat2 m=rot(-a);p.xz=m*p.xz;n.xz=m*n.xz;}
void body(out vec3 p,out vec3 n){
  p=position;n=normal;
  float id=part.x,side=part.y,ph=iB.x,L=iB.y,go=clamp(L/1.1,0.,1.);
  const float D=.62;                     // share of each step with the foot on the floor
  float reach=.5*D*L;
  float hip=.958-.46*reach*reach+.014*go*cos(ph*12.566+.6);
  float sway=.022*go*sin(ph*6.283+1.1);
  float leg=side>0.?0.:.5;
  if(id>2.5&&id<5.5){
    float t=fract(ph+leg),z,y,tip;
    if(t<D){float k=t/D;z=mix(reach,-reach,k);y=.13*go*smoothstep(.72,1.,k);tip=mix(-.32*go,0.,smoothstep(0.,.16,k))+.85*go*smoothstep(.68,1.,k);}
    else{float k=(t-D)/(1.-D),e=k*k*(3.-2.*k);z=mix(-reach,reach,e);y=mix(.13,.02,smoothstep(0.,1.,k))*go+.10*go*sin(3.1416*k);tip=mix(.85,-.32,smoothstep(0.,.75,k))*go;}
    vec2 h=vec2(0.,hip),a=vec2(z,y+.08),d=a-h;
    const float A=.445,B=.440;
    float l=clamp(length(d),.2,A+B-.002),base=atan(d.x,-d.y);
    float up=base+acos(clamp((A*A+l*l-B*B)/(2.*A*l),-1.,1.));
    vec2 knee=h+A*vec2(sin(up),-cos(up)),foot=h+d/length(d)*l;
    float low=atan(foot.x-knee.x,knee.y-foot.y);
    if(id<3.5){bend(p,n,-up);p.y+=h.y;}
    else if(id<4.5){bend(p,n,-low);p.yz+=vec2(knee.y,knee.x);}
    else{bend(p,n,tip);p.yz+=vec2(foot.y,foot.x);}
    p.x+=side*(.088-.018*go)+sway;
  }else{
    float swing=sin((ph+leg)*6.283+.75)*.52*go;
    if(id>5.5&&id<7.5||id>9.5){
      float hold=side>0.?iC.z:0.,sh=mix(swing*-1.+.05,-.72,hold),el=mix(-.22-.30*go-.25*max(0.,-swing),-1.75,hold);
      if(id>6.5){bend(p,n,el);p.y-=.285;}
      bend(p,n,sh);
      p.xy=rot(side*(.07-.07*hold))*p.xy;
      p.x+=side*(.192-.05*hold*step(6.5,id));p.y+=.462;
    }
    if(id<.5&&part.z>.5){                // coats and dresses reach down and follow the legs
      p.y-=iV.x*.46;p.xz*=1.+iV.x*vec2(.22,.30);p.z*=1.+reach*iV.x*1.5;p.z+=iV.x*.05*sin(ph*12.566);
    }
    if(id>7.5&&id<8.5)p=mix(vec3(0.,.8,0.),p,iV.y);
    if(id>8.5&&id<9.5)p=mix(vec3(0.,.3,0.),p,iV.z);
    if(id>.5&&id<2.5||id>7.5&&id<8.5){   // the head turns and tips on the neck
      p.y-=.66;bend(p,n,iC.y);turnY(p,n,iC.x);p.y+=.66;
    }
    turnY(p,n,-.10*go*sin(ph*6.283+.75));
    bend(p,n,.07*go+.10*iC.w);           // a slight lean, and a slump on the way out
    p.y+=hip;p.x+=sway;
  }
  p.x*=iV.w;
  p*=iA.w/1.75;
  turnY(p,n,iA.z);
  p.xz+=iA.xy;
}`;

/* Shared by every shader: the light, the haze and where the stone's own shadow falls. */
const COMMON = /* glsl */`
uniform vec3 uHot,uShade,uSun,uCam;uniform vec4 uStone;uniform vec2 uTurn,uRes;uniform float uFixed;
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float haze(vec3 w){                      // far things and things at the very bottom of the hero melt into the light
  float d=uCam.z-w.z;
  return max(smoothstep(uCam.z*1.25,uCam.z*3.2,d)*.92,1.-smoothstep(0.,.075,gl_FragCoord.y/uRes.y));
}
float stoneAt(vec2 p){                   // is this point on the face of the M
  float x=abs(p.x)/uStone.x,y=p.y/uStone.y;
  if(x>1.||y>1.||y<0.)return 0.;
  if(y>.6+x)return 0.;
  if(x>${DOOR.inner}&&x<${DOOR.outer}&&y<${DOOR.top})return 0.;
  return 1.;
}
float shaded(vec3 w){                    // does the stone stand between this point and the sun
  vec3 p=vec3(uTurn.x*w.x-uTurn.y*w.z,w.y,uTurn.y*w.x+uTurn.x*w.z),s=vec3(uTurn.x*uSun.x-uTurn.y*uSun.z,uSun.y,uTurn.y*uSun.x+uTurn.x*uSun.z);
  float r=0.;
  for(int i=0;i<3;i++){float t=(float(i-1)*uStone.z-p.z)/s.z;if(t>0.)r=max(r,stoneAt((p+s*t).xy));}
  return r;
}`;

const PERSON_V = RIG + /* glsl */`
attribute vec3 cTop,cLeg,cSkin,cHair;varying vec3 vC,vN,vW;
void main(){
  vec3 p,n;body(p,n);float id=part.x;
  vC=id<.5?cTop:id<1.5?cSkin:id<2.5?cHair:id<4.5?cLeg:id<5.5?cHair*.35:id<7.5?cTop:id<8.5?cHair:id<9.5?cLeg*.6:cSkin;
  if(id<.5&&position.y>.58)vC=cSkin;
  vN=n;vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`;
const PERSON_F = COMMON + /* glsl */`
varying vec3 vC,vN,vW;
void main(){
  vec3 n=normalize(vN),v=normalize(uCam-vW);
  float s=1.-shaded(vW),key=max(0.,dot(n,uSun));
  vec3 c=vC*(vec3(1.05,.98,.92)*key*1.25*s+uHot*(.20+.16*max(0.,-n.y))+vec3(.24,.19,.18)*(.55+.45*n.y));
  c+=uHot*pow(1.-max(0.,dot(n,v)),3.)*.16;
  // The doorway lights whoever is close to it.
  vec3 l=vec3(uTurn.x*vW.x-uTurn.y*vW.z,vW.y,uTurn.y*vW.x+uTurn.x*vW.z);
  float dx=abs(abs(l.x)-uStone.x*.4),dz=l.z-uStone.z;
  float g=exp(-max(0.,dx-.5)*1.1-max(0.,dz)*.30)*uFixed,back=max(0.,dot(n,vec3(-uTurn.y,.15,-uTurn.x)));
  c+=vec3(1.,.72,.42)*g*back*(vC*.8+.12);
  c=mix(c,vec3(1.,.80,.55),smoothstep(-.5,-uStone.z,dz)*step(dx,1.2)*uFixed*.6);
  gl_FragColor=vec4(mix(c,uHot,haze(vW)),1.);
  #include <colorspace_fragment>
}`;

/* The crowd, faintly mirrored in the polished face. Each point is flipped through the face, then kept only
   where the line of sight really does pass through stone. */
const MIRROR_V = RIG + /* glsl */`
attribute vec3 cTop,cLeg,cSkin,cHair;uniform vec2 uTurn;uniform vec4 uStone;varying vec3 vC,vL;varying float vD;
void main(){
  vec3 p,n;body(p,n);float id=part.x;
  vC=id<.5||id>5.5&&id<7.5?cTop:id<1.5||id>9.5?cSkin:id>2.5&&id<4.5?cLeg:cHair;
  vec3 l=vec3(uTurn.x*p.x-uTurn.y*p.z,p.y,uTurn.y*p.x+uTurn.x*p.z);
  vD=l.z-uStone.z;l.z=uStone.z-vD;vL=l;
  p=vec3(uTurn.x*l.x+uTurn.y*l.z,l.y,-uTurn.y*l.x+uTurn.x*l.z);
  float at=uTurn.y*iA.x+uTurn.x*iA.y-uStone.z;             // leave out whole people, never single points
  gl_Position=at>0.&&at<8.?projectionMatrix*viewMatrix*vec4(p,1.):vec4(2.,2.,2.,1.);
}`;
const MIRROR_F = COMMON + /* glsl */`
varying vec3 vC,vL;varying float vD;
void main(){
  vec3 e=vec3(uTurn.x*uCam.x-uTurn.y*uCam.z,uCam.y,uTurn.y*uCam.x+uTurn.x*uCam.z);
  vec3 h=mix(e,vL,(e.z-uStone.z)/(e.z-vL.z));
  if(vD<0.||stoneAt(h.xy)<.5)discard;
  gl_FragColor=vec4(vC*.22+uHot*.012,.60*exp(-vD*.40)*(1.-smoothstep(4.,8.,vD)));
  #include <colorspace_fragment>
}`;

const FLOOR_F = COMMON + /* glsl */`
varying vec3 vW;
void main(){
  float far=length(vW.xz)/(uStone.y*2.7);
  gl_FragColor=vec4(mix(uShade,uHot,max(haze(vW),smoothstep(.35,1.,far)*.9)),1.);
  #include <colorspace_fragment>
}`;
const PERSON_SHADOW_V = RIG + /* glsl */`
uniform vec3 uSun;varying vec3 vW;
void main(){vec3 p,n;body(p,n);p.y=max(p.y,0.);p-=uSun*(p.y/uSun.y);vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
/* A second, softer shadow thrown forward by the light in the doorways. */
const DOOR_SHADOW_V = RIG + /* glsl */`
uniform vec4 uStone;uniform vec2 uTurn;varying float vA;varying vec3 vW;
void main(){
  vec3 p,n;body(p,n);
  float lx=uTurn.x*iA.x-uTurn.y*iA.y,lz=uTurn.y*iA.x+uTurn.x*iA.y,s=lx<0.?-1.:1.,off=abs(abs(lx)-uStone.x*.4);
  vec3 l=vec3(uTurn.x*s*uStone.x*.4,3.4,-uTurn.y*s*uStone.x*.4);
  p.y=clamp(p.y,0.,2.4);p=l+(p-l)*(l.y/(l.y-p.y));vW=p;
  float who=(1.-smoothstep(.5,1.5+lz*.07,off))*smoothstep(uStone.z-1.,uStone.z+1.,lz);
  vA=who*(1.-smoothstep(uStone.y*.35,uStone.y*.95,length(p.xz)));
  gl_Position=who>.01?projectionMatrix*viewMatrix*vec4(p,1.):vec4(2.,2.,2.,1.);
}`;
const DOOR_SHADOW_F = COMMON + /* glsl */`
varying float vA;varying vec3 vW;
void main(){gl_FragColor=vec4(mix(vec3(1.),vec3(.86,.60,.52),vA*uFixed),1.);}   // multiplied onto the floor
`;
const STONE_SHADOW_V = /* glsl */`
uniform vec3 uSun;varying vec3 vW;
void main(){vec3 p=(modelMatrix*vec4(position,1.)).xyz;p.y=max(p.y,0.);p-=uSun*(p.y/uSun.y);vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;

const STONE_V = /* glsl */`
varying vec3 vW,vN,vL,vM;
void main(){vL=position;vM=normal;vN=mat3(modelMatrix)*normal;vW=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`;
const STONE_F = COMMON + /* glsl */`
varying vec3 vW,vN,vL,vM;
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
void main(){
  if(vW.y<0.)discard;
  vec3 n=normalize(vN),v=normalize(uCam-vW),r=reflect(-v,n);
  float y=vW.y/uStone.y,nv=max(0.,dot(n,v)),f=pow(1.-nv,5.),face=step(.9,vM.z);
  float grain=noise(vL.xy*2.1+vL.z)*.5+noise(vL.yx*9.+vL.z*3.)*.5;
  vec3 c=vec3(.0058,.0048,.0046)*(.75+.5*grain);
  c+=vec3(1.,.27,.14)*max(0.,dot(n,uSun))*.030*(.5+.9*y)*(.9+.2*grain);   // sunlit side
  c+=uHot*f*.13;
  c+=uHot*.050*exp(-y*5.5)*(1.-max(0.,n.y));                              // floor light climbing the stone
  // One long soft reflection crossing the polished face, with a crisp lower edge.
  float d=vL.x/uStone.x*.55+vL.y/uStone.y-1.02+(uCam.x+10.)*.02;
  c+=vec3(1.,.55,.42)*.012*face*smoothstep(0.,.012,d)*exp(-max(0.,d)*2.6);
  float edge=min(abs(vM.z),1.-abs(vM.z));                    // bevels only
  c+=vec3(1.,.50,.30)*smoothstep(.02,.2,edge)*(.10+.55*pow(max(0.,dot(n,normalize(uSun+v))),6.));
  // Doorways: the inner walls carry the light, and it bleeds a little onto the face.
  float x=abs(vL.x)/uStone.x,h=vL.y/uStone.y;
  vec2 q=vec2(max(max(${DOOR.inner}-x,x-${DOOR.outer}),0.)*uStone.x,max(h-${DOOR.top},0.)*uStone.y);
  float near=length(q);
  vec3 ember=uHot*.5,warm=vec3(1.,.36,.13);
  vec3 light=mix(ember,warm,uFixed);
  float inside=step(near,.16)*step(vL.z,uStone.z-.10)*step(.5,abs(vM.x)+abs(vM.y));
  float deep=clamp((uStone.z-vL.z)/uStone.z,0.,1.);
  vec3 wall=vec3(1.05,.76,.55)*pow(vec3(deep),vec3(1.1,2.4,3.6))+uHot*.03;   // cream by the light, orange, then dark at the edge
  c+=inside*mix(ember*mix(.12,1.05,deep*deep),wall,uFixed);
  c+=light*(1.-inside)*(exp(-near*vec3(2.2,3.4,4.5))*.60+exp(-near*vec3(.75,1.1,1.5))*.060)*mix(.03,1.,uFixed)*face;
  c+=(hash(gl_FragCoord.xy)-.5)/255.;
  gl_FragColor=vec4(mix(c,uHot,haze(vW)),1.);
  #include <colorspace_fragment>
}`;

/* The light standing in each doorway. */
const GLOW_F = COMMON + /* glsl */`
varying vec3 vW;varying vec2 vUv;
void main(){
  float e=smoothstep(0.,.30,min(vUv.x,1.-vUv.x));
  vec3 lost=mix(uHot*.62,uHot*1.0,(1.-vUv.y)*.8+.2*e);
  vec3 open=mix(vec3(1.,.74,.48),vec3(1.,.97,.91),e*(1.-.35*vUv.y));
  gl_FragColor=vec4(mix(lost,open,uFixed),1.);
  #include <colorspace_fragment>
}`;
/* The light it throws on the floor, which runs out to meet people when the path is fixed. */
const LANE_V = /* glsl */`
varying vec2 vUv;varying vec3 vW;
void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
const LANE_F = COMMON + /* glsl */`
varying vec3 vW;varying vec2 vUv;uniform float uLen,uHalf,uWide;
void main(){
  float d=vUv.y*uLen,x=abs(vUv.x-.5)*2.*uWide,w=uHalf*(1.+d*.085),run=mix(2.2,uLen,uFixed);
  float a=1.-smoothstep(w-.05-d*.035,w+.05+d*.035,x);
  a*=(1.-smoothstep(run*.25,run,d))*mix(.28,.95,uFixed);
  a*=1.-(1.-smoothstep(0.,.075,gl_FragCoord.y/uRes.y));
  vec3 c=mix(vec3(1.,.93,.82),vec3(1.,.42,.17),smoothstep(0.,uLen*.42,d));
  gl_FragColor=vec4(mix(uHot,c,mix(.25,1.,uFixed)),a);
  #include <colorspace_fragment>
}`;

/* ------------------------------------------------------------------ the scene */
/* Exported so the still pictures can be made from exactly the same code. */
export function createScene(THREE, canvas, {phone, hot}) {
  const F = phone ? FRAMING.phone : FRAMING.wide, crowd = makeCrowd(F);
  const renderer = new THREE.WebGLRenderer({canvas, antialias: true, powerPreference: 'high-performance', stencil: false});
  const hotC = new THREE.Color(hot);
  renderer.setClearColor(hotC, 1);
  renderer.sortObjects = false;          // drawn in the order added: floor marks first, then the stone, then people
  renderer.info.autoReset = true;

  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera();
  camera.matrixAutoUpdate = true;
  const sun = new THREE.Vector3(...SUN).normalize(), half = crowd.half;
  const U = {
    uHot: {value: hotC}, uShade: {value: new THREE.Color(hot).multiply(new THREE.Color(.50, .40, .40))}, uSun: {value: sun},
    uCam: {value: new THREE.Vector3()}, uStone: {value: new THREE.Vector4(half, F.H, F.T / 2, 0)},
    uTurn: {value: new THREE.Vector2(Math.cos(F.yaw), Math.sin(F.yaw))}, uRes: {value: new THREE.Vector2(1, 1)}, uFixed: {value: 0}
  };
  const material = (vertexShader, fragmentShader, extra = {}) => {
    const m = new THREE.ShaderMaterial({vertexShader, fragmentShader, ...extra});
    m.uniforms = {...U, ...(extra.uniforms || {})}; return m;
  };
  const flat = {depthTest: false, depthWrite: false};
  // Blended layers leave the canvas itself fully opaque, or the page would show through it.
  const mixed = {...flat, blending: THREE.CustomBlending, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, side: THREE.DoubleSide};
  const add = (g, m, parent = scene) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; parent.add(o); return o; };

  /* The stone */
  const shape = new THREE.Shape(MARK.map(([x, y]) => new THREE.Vector2(x * half, y * F.H)));
  const bevel = .13, stoneG = new THREE.ExtrudeGeometry(shape, {depth: F.T - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 3});
  stoneG.translate(0, 0, -F.T / 2 + bevel);
  const group = new THREE.Group(); group.rotation.y = F.yaw;

  /* Light on the floor, under everything */
  const LEN = F.H * 1.15, WIDE = 4;
  const lanes = [-1, 1].map(s => {
    const g = new THREE.PlaneGeometry(WIDE * 2, LEN); g.rotateX(-Math.PI / 2); g.scale(1, 1, -1); g.translate(s * crowd.doorX, 0, LEN / 2);
    return g;
  });
  const laneM = material(LANE_V, LANE_F, {...mixed, uniforms: {uLen: {value: LEN}, uHalf: {value: crowd.doorHalf}, uWide: {value: WIDE}}});

  /* People */
  const figure = makeFigure(THREE), N = F.count, data = new Float32Array(N * FLOATS);
  const live = new THREE.InstancedInterleavedBuffer(data, FLOATS, 1); live.setUsage(THREE.DynamicDrawUsage);
  ['iA', 'iB', 'iC'].forEach((n, i) => figure.setAttribute(n, new THREE.InterleavedBufferAttribute(live, 4, i * 4)));
  const rnd = seeded(7), pick = a => a[Math.floor(rnd() * a.length)], paint = (n, f) => {
    const a = new Float32Array(N * 3), c = new THREE.Color(); for (let i = 0; i < N; i++) { c.set(f(i)); a.set([c.r, c.g, c.b], i * 3); }
    figure.setAttribute(n, new THREE.InstancedBufferAttribute(a, 3));
  };
  const BLACK = ['#141211', '#1c1918', '#100e0e'], GREY = ['#35302f', '#474140', '#2a2625'], WHITE = ['#ffffff', '#f4efec', '#e6dfdb'], RED = ['#7d1206', '#5e0d06', '#94180a'];
  paint('cTop', () => { const r = rnd(); return pick(r < .36 ? BLACK : r < .54 ? GREY : r < .86 ? WHITE : RED); });
  paint('cLeg', () => { const r = rnd(); return pick(r < .60 ? BLACK : r < .82 ? GREY : r < .92 ? WHITE : RED); });
  paint('cSkin', () => pick(['#f0c4a4', '#d9a07a', '#b87850', '#8a5434', '#5e3621', '#42261a', '#e8b490']));
  paint('cHair', () => pick(['#0f0c0b', '#17110e', '#2b1a12', '#0f0c0b', '#4a2f1e', '#8d8683', '#120e0d']));
  const wear = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) wear.set([rnd() < .38 ? mix(.45, 1, rnd()) : rnd() * .12, rnd() < .36 ? 1 : 0, rnd() < .24 ? 1 : 0, mix(.92, 1.16, rnd())], i * 4);
  figure.setAttribute('iV', new THREE.InstancedBufferAttribute(wear, 4));
  figure.instanceCount = N;

  const both = {side: THREE.DoubleSide};
  const stoneShadow = add(stoneG, material(STONE_SHADOW_V, FLOOR_F, {...flat, ...both})); stoneShadow.rotation.y = F.yaw;
  scene.add(group);
  lanes.forEach(g => add(g, laneM, group));
  const doorShadow = add(figure, material(DOOR_SHADOW_V, DOOR_SHADOW_F, {...mixed, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor}));
  add(figure, material(PERSON_SHADOW_V, FLOOR_F, {...flat, ...both}));
  const top = new THREE.Group(); top.rotation.y = F.yaw; scene.add(top);
  add(stoneG, material(STONE_V, STONE_F), top);
  const glowM = material(LANE_V, GLOW_F);
  [-1, 1].forEach(s => { const g = new THREE.PlaneGeometry(crowd.doorHalf * 2 + .3, F.H * DOOR.top + .2); g.translate(s * crowd.doorX, F.H * DOOR.top / 2, -.3); add(g, glowM, top); });
  const mirror = add(figure, material(MIRROR_V, MIRROR_F, mixed));
  add(figure, material(PERSON_V, PERSON_F, both));

  /* A shift lens, like an architect's camera: the stone stays upright and its foot never moves on screen,
     whatever the shape of the window. That is also why one wide still can stand in for every window size. */
  const V = F.H / F.size, look = {x: 0, y: 0};
  function aim(w, h) {
    const x = F.cx + look.x * 3.2, y = F.h - look.y * 1.6, near = 4, k = near / F.D, W = V * w / h;
    camera.position.set(x, y, F.D); camera.updateMatrixWorld();
    camera.projectionMatrix.makePerspective((-W * F.ax - x) * k, (W * (1 - F.ax) - x) * k, (V * F.base - y) * k, (-V * (1 - F.base) - y) * k, near, 400);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    U.uCam.value.copy(camera.position);
  }
  let size = [1, 1], goal = 0, extras = true;
  return {
    crowd, look, renderer, figure,
    resize(w, h, ratio) { size = [w, h]; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); U.uRes.value.set(w * ratio, h * ratio); },
    setFixed(on, now) { goal = on ? 1 : 0; crowd.setFixed(on); if (now) U.uFixed.value = goal; },
    warm: crowd.warm,
    setExtras(on) { extras = on; },
    compile() { return renderer.compileAsync ? renderer.compileAsync(scene, camera) : Promise.resolve(); },
    advance(dt) { crowd.step(dt); const d = goal - U.uFixed.value, m = dt / (goal ? 1.3 : .9); U.uFixed.value += clamp(d, -m, m); },
    frame(dt) {
      if (dt > 0) this.advance(dt);
      crowd.write(data); live.needsUpdate = true; mirror.visible = extras; doorShadow.visible = extras && U.uFixed.value > .02; aim(...size); renderer.render(scene, camera);
    },
    dispose() { stoneG.dispose(); figure.dispose(); renderer.dispose(); }
  };
}

/* ------------------------------------------------------------------ putting it on the page */
/* Until the first live frame, and whenever live drawing is not wanted or not possible, crowd.css shows a still.
   A still is the first frame of the same scene, so the swap is invisible: the picture simply starts to walk. */
export function mountCrowd(el, {onReady} = {}) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)'), fine = matchMedia('(hover: hover) and (pointer: fine)');
  const RATIOS = [2, 1.5, 1.25, 1, .8];
  let fixed = false, dead = false, told = false, THREE = null, scene = null, canvas = null, build = 0, asleep = null;
  let raf = 0, last = 0, seen = true, born = 0, level = 0, shape = '';
  el.classList.add('cr-scene');

  const tell = live => { if (!told && !dead) { told = true; onReady && onReady({live}); } };
  const quiet = () => reduce.matches || (navigator.connection && navigator.connection.saveData);

  function drop() {
    build++; cancelAnimationFrame(raf); raf = 0;
    if (scene) scene.dispose(); scene = null;
    if (canvas) canvas.remove(); canvas = null;
    el.classList.remove('cr-live');
  }
  const still = () => { drop(); tell(false); };

  /* Live drawing */
  function size() {
    const w = el.clientWidth, h = el.clientHeight; if (!w || !h || !scene) return;
    scene.resize(w, h, Math.min(devicePixelRatio || 1, RATIOS[level]));
  }
  const pause = () => new Promise(r => setTimeout(r));
  async function start() {
    if (dead || quiet()) return still();
    drop();
    const me = build, w = el.clientWidth, h = el.clientHeight; shape = isPhone(w, h);
    try {
      THREE = THREE || await import(THREE_URL); if (me !== build) return;
      canvas = document.createElement('canvas'); canvas.className = 'cr-canvas'; canvas.setAttribute('aria-hidden', 'true');
      canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); still(); });
      const hot = getComputedStyle(el).getPropertyValue('--hot').trim() || '#ff4a1c';
      const next = createScene(THREE, canvas, {phone: shape, hot});
      if (fixed) next.setFixed(true, true);
      while (!next.warm(8)) { await pause(); if (me !== build) return next.dispose(); }
      scene = next; size(); await next.compile(); if (me !== build) return;
      scene.setFixed(fixed); scene.frame(0);
      el.append(canvas); canvas.getBoundingClientRect(); el.classList.add('cr-live');
      born = performance.now(); last = 0; wake(); tell(true);
    } catch (e) { still(); }
  }

  /* Frames: they stop when the scene is off screen or the tab is hidden. */
  function wake() { if (!raf && scene && seen && !document.hidden) { last = 0; raf = requestAnimationFrame(tick); } }
  function sleep() { cancelAnimationFrame(raf); raf = 0; spent = count = 0; }
  const aim = {x: 0, y: 0};
  function tick(now) {
    raf = requestAnimationFrame(tick);
    const gap = last ? now - last : 16; last = now;
    const dt = Math.min(gap, 50) / 1000 * smooth(450, 1300, now - born);   // hold still for the swap, then come alive
    const k = 1 - Math.exp(-dt * 2.6);
    scene.look.x += (aim.x - scene.look.x) * k; scene.look.y += (aim.y - scene.look.y) * k;
    const t = performance.now(); scene.frame(dt); watch(gap, performance.now() - t, now);
  }

  /* Quality: if frames are slow, first drop the mirror and door shadows, then sharpness, one step at a time. */
  let spent = 0, count = 0, work = 0, before = 0, settled = false, extras = true, awful = 0;
  function watch(gap, own, now) {
    if (settled || now - born < 1500 || gap > 1500) return;
    spent += gap; work += own; count++; if (count < 6 || count < 40 && spent < 900) return;
    const avg = spent / count, mine = work / count; spent = count = work = 0;
    if (before && avg > before * .93 && mine < 9) {       // no gain: the device is holding the frame rate down itself
      settled = true; if (avg < 45) { extras = true; scene.setExtras(true); level = Math.max(0, level - 1); size(); } return;
    }
    if (avg < 21) { before = 0; return; }
    const struggling = avg > 45, had = extras;
    if (extras) { extras = false; scene.setExtras(false); before = 0; if (!struggling) return; }
    if (level < RATIOS.length - 1) {
      const dpr = devicePixelRatio || 1; do level++; while (level < RATIOS.length - 1 && RATIOS[level] >= dpr);
      before = had ? 0 : avg; size();
    } else if (avg > 140 && ++awful > 2) still();
  }

  const onMove = e => {
    if (!fine.matches || e.pointerType === 'touch') return;
    aim.x = clamp(e.clientX / innerWidth * 2 - 1, -1, 1); aim.y = clamp(e.clientY / innerHeight * 2 - 1, -1, 1);
  };
  const onHide = () => document.hidden ? sleep() : wake();
  const sight = new IntersectionObserver(([e]) => { seen = e.isIntersecting; seen ? wake() : sleep(); }, {rootMargin: '80px'});
  const resize = new ResizeObserver(() => {
    if (!scene) return; if (isPhone(el.clientWidth, el.clientHeight) !== shape) return start();
    size(); scene.frame(0);
  });
  const onReduce = () => start();

  sight.observe(el); resize.observe(el);
  addEventListener('pointermove', onMove, {passive: true}); document.addEventListener('visibilitychange', onHide);
  reduce.addEventListener('change', onReduce);

  /* The page comes first: wait for it to load and go quiet before fetching anything heavy. */
  const idle = () => { asleep = null; if (dead) return; window.requestIdleCallback ? requestIdleCallback(() => dead || start(), {timeout: 2500}) : setTimeout(() => dead || start(), 300); };
  if (quiet()) still();
  else if (document.readyState === 'complete') idle();
  else addEventListener('load', asleep = idle, {once: true});

  return {
    setFixed(on) { fixed = !!on; el.classList.toggle('cr-fixed', fixed); if (scene) scene.setFixed(fixed); },
    destroy() {
      dead = true; drop(); sight.disconnect(); resize.disconnect(); if (asleep) removeEventListener('load', asleep);
      removeEventListener('pointermove', onMove); document.removeEventListener('visibilitychange', onHide);
      reduce.removeEventListener('change', onReduce); el.classList.remove('cr-scene', 'cr-fixed');
    }
  };
}
