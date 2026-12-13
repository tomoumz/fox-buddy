// 🛷 Level 5 of the meadow adventure, "The Snowy Sled Race" on Frosty Peak.
// Sergeant Carrot pinched the scarf off the twins' snowman and is sledding away down the mountain with it.
// Timmy rides his sled after him: he always slides forward; → goes faster, ← slows down, Space / ↑ jumps.
// In the air, hold ↓ (or S) to do a flip: land it flat for a speed boost, land it upside down and he tumbles.
// Jump the crevasses, the rocks and the ice spikes; land on the snowball-throwing carrots to bonk them;
// outrun the giant snowball; then catch up with the sergeant's toboggan and land on him three times.
// It plugs into meadow.js like levels 3 and 4 (same menu, top bar, saves and test hooks).
(() => {
  const M = window.Meadow; if (!M) return;
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, rand = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const ease = (dt, rate) => 1 - Math.exp(-dt * rate);
  const TICK = 1 / 120, INV = 1.5, G = 2600, JUMP = 760, HOLD_G = 0.45, HOLD_T = 0.28, FLIP_T = 0.42, BOOST_V = 1000; // tap: a quick hop; hold: a big jump. One ↓ press: one clean flip
  const CRUISE = 470, FAST = 720, SLOW = 240, RAMP_V = 600; // a ramp always throws him well over its crevasse, even braking

  const LEVEL5 = {
    n: 5, mode: 'sled', name: 'The Snowy Sled Race', place: 'Frosty Peak', end: 11000, arena: [10000, 1e9], bg: 'run-snow',
    prize: { art: 'snow-scarf', emoji: '🧣', h: 90, name: 'scarf' },
    boss: { art: 'sled-sgt', rider: 'carrot-sgt1' },
    lines: {
      start: ['Sergeant Carrot took the snowman\'s scarf! After him! 🛷', 'Hold on, girls! I\'ll get the snowman\'s scarf back!'],
      check: ['Chili Pepper! Hot cocoa kiss! ❤️', 'A wave from Chili Pepper! ❤️'],
      boss: 'There he is! Jump and land on his toboggan!', drop: 'The scarf is flying! Catch it!',
      win: ['Got the scarf! 🧣 The snowman will be so cosy!', 'Scarf saved! 🧣 Hot cocoa for everyone!']
    },
    check: 5300, heart: { x: 9800, up: 130 },
    // the slope: points joined by smooth curves (y grows downward, so it is a real run down the mountain and the
    // camera follows him down), the jump ramps and the crevasses. Every crevasse has a ramp right at its edge, and
    // nothing sits in the 1000 px after a ramp, where he can land however fast he went and however he jumped.
    points: [[0, 500], [650, 500], [1200, 600], [1500, 615], [1800, 585], [2150, 670], [2450, 720], [2700, 790], [3200, 840], [3600, 900], [3900, 880],
      [4300, 950], [4600, 990], [4850, 1060], [5300, 1090], [5800, 1120], [6200, 1170], [6500, 1180], [6800, 1230], [7050, 1300], [7500, 1360],
      [8000, 1430], [8300, 1450], [8550, 1490], [8800, 1560], [9300, 1620], [10000, 1660]],
    kickers: [{ x: 2450, h: 70 }, { x: 4600, h: 70 }, { x: 6800, h: 75 }, { x: 8550, h: 70 }],
    bumps: [{ x: 3050, h: 45, len: 160 }, { x: 5250, h: 45, len: 160 }, { x: 7350, h: 45, len: 160 }, { x: 9300, h: 50, len: 160 }], // little snow kickers for free air, a star arc over each
    boosts: [4300, 6480, 9050], // glowing speed strips: WHOOSH up to the next ramp
    gaps: [[2450, 2600], [4600, 4750], [6800, 6950], [8550, 8700]],
    rocks: [1800, 5850],
    ices: [3550, 8000],
    throwers: [1100, 4000, 6250], // each hazard sits 500+ px before the next ramp, so hopping it never lands him in a crevasse
    chase: { x0: 6900, x1: 8950 },
    acorns: [{ x: 2780, up: 330 }, { x: 4950, up: 415 }, { x: 7160, up: 425 }] // high over three of the crevasse jumps: jump at the lip to reach them
  };

  // the height of the snow at x (null over a crevasse)
  function makeGround(L) {
    const P = L.points, last = P[P.length - 1];
    /* a smooth run down the hill (monotone cubic): the slope only goes flat at real tops and dips, not at every point, so the sled glides instead of rocking */
    const D = P.slice(1).map((q, i) => (q[1] - P[i][1]) / (q[0] - P[i][0])), M0 = P.map((q, i) => i === 0 ? 0 : i === P.length - 1 ? D[i - 1] : D[i - 1] * D[i] <= 0 ? 0 : 2 / (1 / D[i - 1] + 1 / D[i]));
    const base = (x) => {
      if (x <= P[0][0]) return P[0][1];
      if (x >= last[0]) { const t = x - last[0]; return last[1] + t * 0.08 + Math.sin(t * 0.0035) * 40 * Math.min(1, t / 600); } // past the map: endless gentle hills on down the mountain for the race with the sergeant
      let i = 1; while (P[i][0] < x) i++;
      const [x0, y0] = P[i - 1], [x1, y1] = P[i], hh = x1 - x0, t = (x - x0) / hh, t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * hh * M0[i - 1] + (-2 * t3 + 3 * t2) * y1 + (t3 - t2) * hh * M0[i];
    };
    const kick = (x) => { let r = 0; for (const k of [...L.kickers, ...(L.bumps || [])]) { const ln = k.len || 190; if (x > k.x - ln && x <= k.x) r = Math.max(r, k.h * ((x - (k.x - ln)) / ln) ** 1.4); } return r; };
    const g = (x) => { for (const [a, b] of L.gaps) if (x > a && x < b) return null; return base(x) - kick(x); };
    const gs = (x) => { const a = g(x - 4), b = g(x + 4); return a == null || b == null ? 0 : (b - a) / 8; }; // slope (dy/dx, + is downhill)
    const gAny = (x) => { const y = g(x); if (y != null) return y; for (const [a, b] of L.gaps) if (x > a && x < b) return lerp(base(a), base(b), (x - a) / (b - a)); return base(x); }; // the giant snowball rolls over the crevasses
    return { g, gs, gAny, base };
  }

  function create(env, n) {
    const L = LEVEL5, END = L.end, { g, gs, gAny, base } = makeGround(L);
    const d = { done: false, t: 0, phase: 'play', won: false, result: null, n: L.n };
    const W = () => env.W(), H = () => env.H(), u = () => H() / 900, viewW = () => W() / u();
    const art = (k) => (env.art && env.art(k)) || null;
    const sfx = (k) => { try { env.sfx && env.sfx[k] && env.sfx[k](); } catch {} };
    const say = (t, life = 3) => env.say && env.say(t, life);
    const START = 380;
    const fox = { x: START, y: g(START), vx: 300, vy: 0, ground: true, rot: 0, spin: 0, spinning: false, crash: 0, inv: 0, coyote: 0, face: 1, safeX: START, airT: 0, wob: 0, buf: 0, flipQ: 0, downWas: false, boost: 0, squash: 0 };
    const keys = new Set(); let padX = 0, padY = 0, padAct = false, actLatch = false, upWas = false;
    const has = (...c) => c.some((k) => keys.has(k));
    const left = () => has('ArrowLeft', 'KeyA') || padX < -0.3, right = () => has('ArrowRight', 'KeyD') || padX > 0.3;
    const up = () => has('ArrowUp', 'KeyW') || padY < -0.5, down = () => has('ArrowDown', 'KeyS') || padY > 0.5;
    const jumpHeld = () => up() || has('Space', 'KeyZ') || padAct;
    d.key = (code, isDown) => { if (isDown) { if ((code === 'Space' || code === 'KeyZ') && !keys.has(code)) actLatch = true; keys.add(code); } else keys.delete(code); };
    d.pad = (x, jump, y = 0, act = false) => { if (jump && !padAct) actLatch = true; padX = x; padY = act ? 1 : y; padAct = jump; };

    let acc = 0, trauma = 0, shakeT = 0, hitStop = 0, flash = 0, cam = 0, camY = 0;
    const camYFor = (x) => gAny(x + 220) - 610; // the camera follows the slope down: the snow just ahead sits ~2/3 down the screen
    const reduceMotion = (() => { try { return !!(env.reduceMotion || matchMedia('(prefers-reduced-motion: reduce)').matches); } catch { return false; } })();
    let hearts = 3, checkpoint = START, checkpointHit = false, falls = 0, hits = 0, tricks = 0, celebrateT = 0, winX = 0;
    const heart = { x: L.heart.x, y: gAny(L.heart.x) - L.heart.up, got: false };
    const acorns = L.acorns.map((a) => ({ x: a.x, y: gAny(a.x) - a.up, got: false, hint: rand(0, 2) }));
    const stars = makeStars().map((p) => ({ ...p, got: false }));
    const rocks = L.rocks.map((x) => ({ x }));
    const ices = L.ices.map((x) => ({ x }));
    const throwers = L.throwers.map((x) => ({ x, dead: false, t: rand(0.5, 1.5), squash: 0, arm: 0 }));
    const balls = [], parts = [], texts = [], flakes = [];
    for (let i = 0; i < 70; i++) flakes.push({ x: Math.random(), y: Math.random(), r: rand(1.5, 4), sp: rand(30, 80), ph: rand(0, TAU) });
    const giant = { on: false, x: 0, y: 0, rot: 0, done: false, sp: 520 };
    const boss = { x: 0, y: 0, hp: 3, inv: 0, state: 'wait', t: 0, beaten: 0, mode: 'ahead', modeT: 3, gap: 480, rot: 0, throwT: 1.2 };
    const prize = { x: 0, y: 0, vy: 0, state: 'held' };
    const pines = []; for (let x = -200; x < 13000; x += rand(260, 520)) { let ok = true; for (const [a, b] of L.gaps) if (x > a - 120 && x < b + 120) ok = false; if (ok) pines.push({ x, s: rand(0.7, 1.15) }); }

    function makeStars() { // runs of stars a little over the snow, arcs over the jumps and the crevasses
      const out = [];
      const run = (x0, x1, nn) => { for (let i = 0; i < nn; i++) { const x = lerp(x0, x1, nn === 1 ? 0.5 : i / (nn - 1)), y = g(x); if (y != null) out.push({ x, y: y - 95 }); } };
      const arc = (x0, x1, nn, hgt) => { for (let i = 0; i < nn; i++) { const t = i / (nn - 1), x = lerp(x0, x1, t); out.push({ x, y: lerp(gAny(x0), gAny(x1), t) - 110 - Math.sin(t * Math.PI) * hgt }); } };
      run(700, 950, 4); arc(1700, 1900, 3, 80); run(2150, 2380, 3); arc(2470, 2700, 4, 90); arc(3060, 3380, 5, 110); arc(3580, 3720, 3, 80);
      run(4300, 4520, 3); arc(4620, 4850, 4, 90); arc(5260, 5580, 5, 110); arc(5780, 5920, 3, 80); run(6400, 6700, 4); arc(6820, 7050, 4, 95);
      arc(7360, 7680, 5, 110); run(7720, 7860, 2); arc(7930, 8070, 3, 80); run(8250, 8470, 3); arc(8570, 8800, 4, 90); run(9000, 9200, 3); arc(9310, 9700, 6, 150); run(9700, 9900, 3);
      return out;
    }
    const burst = (x, y, nn, colors, sp = 260) => { for (let i = 0; i < nn; i++) parts.push({ x, y, vx: rand(-sp, sp), vy: rand(-sp * 1.2, -sp * 0.2), life: rand(0.5, 0.9), t: 0, c: pick(colors), r: rand(3, 7), grav: 800 }); };
    const float = (x, y, text, color = '#fff6d6') => texts.push({ x, y, text, color, t: 0 });
    const feedback = (tier) => { const T = { small: [0.12, 0], medium: [0.32, 0.05], large: [0.75, 0.12] }[tier]; trauma = Math.min(1, trauma + T[0]); hitStop = Math.max(hitStop, T[1]); };
    const near = (ax, ay, bx, by, rx, ry = rx) => ((ax - bx) / rx) ** 2 + ((ay - by) / ry) ** 2 < 1;
    const fy = () => fox.y - 55; // the middle of Timmy on his sled

    function place(x, vx = 470) { cam = Math.max(0, x - viewW() * 0.3); camY = camYFor(x); fox.x = x; fox.y = g(x) ?? gAny(x); fox.vx = vx; fox.vy = 0; fox.ground = true; fox.rot = Math.atan(gs(x)); fox.spin = 0; fox.spinning = false; fox.crash = 0; fox.inv = INV; }
    function respawn() {
      hearts = 3; place(checkpoint);
      if (boss.state === 'fight') boss.state = 'wait';
      giant.on = false; giant.done = false; balls.length = 0;
    }
    function hurt(fx, fyy, why, knock = true) { /* true when he ran out of hearts and went back to the checkpoint */
      if (fox.inv > 0 || d.phase !== 'play') return false;
      hearts--; hits++; fox.inv = INV; sfx('hurt'); feedback('medium'); flash = 0.35;
      if (knock) { fox.vx = Math.max(SLOW, fox.vx * 0.55); fox.wob = 0.5; } /* a bump slows him and wobbles the sled; it never throws him into the air */
      burst(fox.x, fy(), 10, ['#ffffff', '#dff0ff'], 200);
      if (hearts <= 0) { say(pick(['Oof! Back to the checkpoint!', 'Whoops! Let me try that again.'])); respawn(); return true; }
      if (why) say(why, 2.2);
      return false;
    }

    // ---------------------------------------------------------------- the loop
    d.update = (rdt) => {
      rdt = Math.min(rdt, 0.1);
      trauma = Math.max(0, trauma - 1.4 * rdt); shakeT += rdt; flash = Math.max(0, flash - rdt);
      for (const f of flakes) { f.y += f.sp * rdt / 900; f.x += Math.sin(d.t + f.ph) * 0.01 * rdt; if (f.y > 1.02) { f.y = -0.02; f.x = Math.random(); } }
      if (hitStop > 0) { hitStop -= rdt; return; }
      acc += rdt; let k = 0;
      while (acc >= TICK && k < 12) { step(TICK); acc -= TICK; k++; }
      if (k === 12) acc = 0;
    };
    function step(dt) {
      if (!(d.ready > 0)) d.t += dt;
      if (d.ready > 0) { const was = Math.ceil(d.ready); d.ready -= dt; const now = Math.ceil(d.ready); if (now !== was) { float(fox.x + 120, fox.y - 230, now > 0 ? String(now) : 'GO! 🛷', '#ffffff'); sfx(now > 0 ? 'blip' : 'bell'); } fox.vx = 0; }
      else if (d.phase === 'play') updateSled(dt); else if (d.phase === 'win') updateWin(dt);
      updateThings(dt); updateBoss(dt); updatePrize(dt);
      for (const p of parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.grav ?? 600) * dt; }
      for (let i = parts.length - 1; i >= 0; i--) if (parts[i].t > parts[i].life) parts.splice(i, 1);
      for (const tx of texts) { tx.t += dt; tx.y -= 60 * dt; }
      for (let i = texts.length - 1; i >= 0; i--) if (texts[i].t > 1.2) texts.splice(i, 1);
      for (const a of acorns) { a.hint -= dt; if (a.hint <= 0 && !a.got) { a.hint = rand(2.2, 3.6); for (let q = 0; q < 5; q++) parts.push({ x: a.x + rand(-30, 30), y: a.y + rand(-30, 20), vx: rand(-20, 20), vy: rand(-60, -20), life: 0.9, t: 0, c: '#ffe27a', r: 3, spark: true, grav: 0 }); } }
      const vw = viewW(), want = fox.x - vw * (0.3 + 0.08 * clamp((fox.vx - CRUISE) / 250, -1, 1));
      cam = Math.max(0, lerp(cam, want, ease(dt, 6))); camY = lerp(camY, camYFor(fox.x), ease(dt, 3.5));
    }

    // ---------------------------------------------------------------- riding
    function updateSled(dt) {
      fox.inv = Math.max(0, fox.inv - dt); fox.wob = Math.max(0, (fox.wob || 0) - dt); fox.squash *= Math.max(0, 1 - dt * 9); if (Math.abs(fox.squash) < 0.005) fox.squash = 0;
      const s = gs(fox.x);
      if (fox.crash > 0) { // tumbled off a bad landing: a moment in the snow, then on we go
        fox.crash -= dt; fox.vx += (150 - fox.vx) * ease(dt, 4); actLatch = false;
        if (fox.crash <= 0) { fox.rot = Math.atan(s); fox.inv = Math.max(fox.inv, 0.6); }
      } else {
        const tv = fox.boost > 0 ? BOOST_V : (right() ? FAST : left() ? SLOW : CRUISE) + s * 380;
        if (fox.ground) fox.vx += (tv - fox.vx) * ease(dt, right() || left() ? 2.2 : 1.4);
        else fox.vx += ((right() ? FAST : left() ? SLOW : fox.vx) - fox.vx) * ease(dt, 0.5);
        fox.boost = Math.max(0, fox.boost - dt); fox.vx = clamp(fox.vx, 120, fox.boost > 0 ? BOOST_V + 40 : Math.max(860, fox.vx - 600 * dt)); /* after a boost he eases back down to his normal top speed */
        if (fox.ground && onRamp(fox.x)) fox.vx = Math.max(fox.vx, RAMP_V); /* a ramp always carries him over its crevasse, even braking */
        const upNow = up(), jumpPress = actLatch || (upNow && !upWas); upWas = upNow; actLatch = false;
        if (jumpPress) fox.buf = 0.14; else fox.buf = Math.max(0, fox.buf - dt); /* a press just before he lands still jumps */
        if (fox.buf > 0 && (fox.ground || fox.coyote > 0)) { // jump
          fox.buf = 0; fox.vy = Math.min(fox.vy, s * fox.vx) - JUMP; fox.ground = false; fox.coyote = 0; fox.spin = 0; fox.flipQ = 0; fox.airT = 0; fox.squash = -0.12; sfx('jump');
          burst(fox.x - 30, fox.y, 8, ['#ffffff', '#e8f4ff'], 140);
        }
      }
      fox.coyote = fox.ground ? 0.12 : Math.max(0, fox.coyote - dt);
      const nx = fox.x + fox.vx * dt;
      if (fox.ground) {
        const gy = g(nx), yb = fox.y + fox.vy * dt + 0.5 * G * dt * dt;
        if (gy == null || yb < gy - 2) { fox.ground = false; fox.x = nx; fox.y = yb; fox.vy += G * dt; fox.spin = 0; fox.airT = 0; } // off a lip or a crest: into the air
        else { fox.x = nx; fox.y = gy; fox.vy = gs(nx) * fox.vx; fox.rot += (Math.atan(gs(nx)) - fox.rot) * ease(dt, 14); fox.safeX = gapAhead(fox.x) ? fox.safeX : fox.x; }
      } else {
        fox.airT += dt;
        const py = fox.y, px = fox.x;
        fox.vy += G * (fox.vy < 0 && jumpHeld() && fox.airT < HOLD_T ? HOLD_G : 1) * dt; fox.x = nx; fox.y += fox.vy * dt; /* holding jump while he rises makes it a big one */
        // flips: each press of ↓ in the air is one whole, clean flip (holding ↓ keeps flipping)
        const dn = down(); if (dn && (!fox.downWas || fox.spin >= fox.flipQ * TAU - 0.01) && fox.airT > 0.04 && fox.flipQ < 3) fox.flipQ++; fox.downWas = dn;
        if (fox.flipQ * TAU > fox.spin) {
          fox.spinning = true; const da = Math.min(TAU / FLIP_T * dt, fox.flipQ * TAU - fox.spin); fox.spin += da; fox.rot += da;
          if (!d.saidFlip) { d.saidFlip = true; say('Wheee! A flip! ↓ in the air for another!', 2.4); }
        } else {
          fox.spinning = false; const pitch = Math.atan(clamp(fox.vy / Math.max(200, fox.vx), -1, 1.2)) * 0.6, aim = pitch + Math.round((fox.rot - pitch) / TAU) * TAU; fox.rot += (aim - fox.rot) * ease(dt, 4); }
        const gy = g(fox.x);
        if (gy != null && fox.y >= gy) {
          if (py <= (g(px) ?? -1e9) + 4 || py <= gy + 40) land(gy); /* came down onto the snow */
          else if (L.gaps.some(([a, b]) => px > a && px <= b + 2 && fox.y < base(b) + 70 && fox.vx > 0)) land(gy); /* just short of the far lip: he scrambles up onto it */
          else { fox.x = px; fox.vx *= 0.3; } /* already down in the crevasse: its far wall stops him */
        }
        if (fox.y > gAny(fox.x) + 420) { // down a crevasse
          sfx('fall'); falls++; fox.inv = 0;
          if (!hurt(fox.x, fox.y, pick(['Whoa! Jump the gaps in the snow!', 'Brr! Go fast up the ramp and jump!']), false)) place(Math.max(checkpoint, fox.safeX - 450));
        }
      }
      if (!d.saidFast && d.t > 6.5) { d.saidFast = true; say('→ to go faster, ← to slow down, Space to jump!', 3); }
      // the things on the slope
      for (const r of rocks) { const gy = gAny(r.x); if (near(r.x, gy - 40, fox.x, fy(), 85, 70)) hurt(r.x, gy - 40, pick(['Ouch! Jump over the rocks!', 'Bump! Hop over those!'])); }
      for (const c of ices) { const gy = gAny(c.x); if (near(c.x, gy - 35, fox.x, fy(), 70, 62)) hurt(c.x, gy - 35, 'Ouch! Ice spikes! Jump!'); }
      for (const t of throwers) {
        if (t.dead) continue;
        const gy = gAny(t.x);
        if (Math.abs(t.x - fox.x) < 80 && fox.y > gy - 200 && fox.y < gy - 50 && fox.vy > 0 && !fox.ground) {
          t.dead = true; t.squash = 0; fox.vy = -680; fox.spin = 0; sfx('pop'); feedback('medium'); burst(t.x, gy - 60, 14, ['#ff8a2a', '#5f9a3a', '#ffffff'], 240); float(t.x, gy - 140, '+1 🥕');
          if (!d.saidStomp) { d.saidStomp = true; say('Bonk! Land on the carrots from above!', 2.4); }
        } else if (near(t.x, gy - 55, fox.x, fy(), 70, 70)) hurt(t.x, gy - 55, 'Ouch! Jump and land on that carrot!');
      }
      for (const b of balls) if (!b.dead && near(b.x, b.y, fox.x, fy(), b.r + 45, b.r + 40)) { b.dead = true; burst(b.x, b.y, 12, ['#ffffff', '#e8f4ff'], 220); hurt(b.x, b.y, pick(['Splat! Jump the snowballs!', 'Brr! Snowball in the face!'])); }
      if (giant.on && !giant.done && near(giant.x, giant.y - 140, fox.x, fy(), 190, 170)) { hurt(giant.x, giant.y, 'Squish! Hold → to outrun the snowball!'); giant.x = fox.x - 900; }
      pickups();
    }
    const onRamp = (x) => L.kickers.some((kk) => x > kk.x - 190 && x <= kk.x);
    const gapAhead = (x) => L.gaps.some(([a, b]) => x > a - 60 && x < b);
    function land(gy) { /* never a crash: a flip that is mostly done counts and snaps round; one barely started just settles flat on the runners */
      fox.y = gy; fox.ground = true; const ga = Math.atan(gs(fox.x));
      const flips = Math.floor(fox.spin / TAU + 0.3);
      fox.spinning = false; fox.flipQ = 0; fox.downWas = down();
      if (flips >= 1) { tricks += flips; fox.vx = Math.min(fox.boost > 0 ? BOOST_V : 860, fox.vx + 140 * flips); sfx('powerup'); feedback('small'); float(fox.x, gy - 200, flips > 1 ? `FLIP ×${flips}! 🌟` : 'FLIP! 🌟', '#ffe27a'); burst(fox.x, gy - 60, 18, ['#ffd24a', '#fff2a8', '#ffffff'], 240); if (!d.saidTrick) { d.saidTrick = true; say('Woohoo! A flip gives me a speed boost!', 2.4); } }
      else if (fox.vy > 900) sfx('boing');
      burst(fox.x - 20, gy - 6, 6 + Math.min(10, Math.round(fox.vy / 120)), ['#ffffff', '#e8f4ff'], 160); /* snow spray */
      fox.squash = Math.min(0.22, 0.06 + fox.vy / 6000);
      fox.rot = ga + clamp(((fox.rot - ga) % TAU + TAU + Math.PI) % TAU - Math.PI, -0.45, 0.45); fox.spin = 0; /* the riding code eases the last bit flat */
      fox.vy = gs(fox.x) * fox.vx;
      if (fox.buf > 0) { fox.buf = 0; actLatch = true; } /* pressed jump just before landing: jump again right away */
    }
    function pickups() {
      for (const bx of L.boosts) if (fox.x > bx && fox.x < bx + 130 && fox.y > gAny(fox.x) - 60 && fox.boost < 0.8 && d.phase === 'play') {
        fox.boost = 1.1; fox.vx = Math.max(fox.vx, BOOST_V * 0.92); sfx('whoosh'); feedback('small'); float(fox.x + 60, fox.y - 190, 'WHOOSH! 💨', '#bfe9ff');
        if (!d.saidBoost) { d.saidBoost = true; say('Zoom! Speed strips make me super fast!', 2.4); }
      }
      for (const s of stars) if (!s.got && near(s.x, s.y, fox.x, fy(), 75, 80)) { s.got = true; sfx('coin'); parts.push({ x: s.x, y: s.y, vx: 0, vy: -40, life: 0.4, t: 0, c: '#ffe27a', r: 6, spark: true, grav: 0 }); }
      for (const [i, a] of acorns.entries()) if (!a.got && near(a.x, a.y, fox.x, fy(), 85, 85)) {
        a.got = true; sfx('powerup'); feedback('small'); burst(a.x, a.y, 18, ['#ffd24a', '#fff2a8', '#ffffff'], 240); float(a.x, a.y - 40, `🌰 ${acorns.filter((q) => q.got).length}/3`, '#ffe27a');
        say(pick(['A secret golden acorn! 🌰', 'Ooh, shiny! A golden acorn!', 'Found one! The twins will love this. 🌰']), 2.8);
        env.onAcorn && env.onAcorn(i);
      }
      if (!heart.got && near(heart.x, heart.y, fox.x, fy(), 85)) { heart.got = true; hearts = Math.min(3, hearts + 1); sfx('bell'); burst(heart.x, heart.y, 14, ['#ff5a7a', '#ffd6e6', '#ffffff'], 200); float(heart.x, heart.y - 40, '+❤️', '#ffd6e6'); say(pick(['A heart from Chili Pepper! Here we go.', 'Full of love and ready!']), 3); }
      if (!checkpointHit && fox.x > L.check + 40) { checkpointHit = true; checkpoint = L.check; hearts = 3; sfx('bell'); say(pick(L.lines.check), 3.2); env.onCheck && env.onCheck(); }
      if (boss.state === 'wait' && fox.x > L.arena[0] - 700) { boss.state = 'fight'; checkpoint = Math.max(checkpoint, L.chase.x1 + 250); /* out of hearts in the race: try the sergeant again */ boss.t = 0; boss.x = fox.x + 900; boss.mode = 'ahead'; boss.modeT = 3.2; boss.gap = 520; say(L.lines.boss, 3.2); }
      if (prize.state === 'free' && near(prize.x, prize.y, fox.x, fy(), 110, 110)) win();
    }

    // ---------------------------------------------------------------- the snowballs, the carrots, the giant snowball
    function updateThings(dt) {
      for (const t of throwers) {
        if (t.dead) { t.squash += dt; continue; }
        t.arm = Math.max(0, t.arm - dt); t.t -= dt;
        const dx = t.x - fox.x;
        if (t.t <= 0 && dx > 450 && dx < 1250 && d.phase === 'play' && fox.ground && ![...L.rocks, ...L.ices].some((x) => x > fox.x - 60 && x < t.x)) { t.t = 2.8; t.arm = 0.35; const gy = gAny(t.x); balls.push({ x: t.x - 40, x0: t.x - 40, y: gy - 26, vx: -130, vy: 0, r: 26, air: false, rot: 0 }); sfx('throwIt'); } /* he rolls them down at Timmy: easy to see, easy to hop */
      }
      for (const b of balls) {
        if (b.dead) continue;
        b.rot += b.vx * dt / Math.max(10, b.r);
        if (b.air) { b.vy += 1300 * dt; b.x += b.vx * dt; b.y += b.vy * dt; const gy = g(b.x); if (gy != null && b.y + b.r > gy) { b.dead = true; burst(b.x, gy - 10, 8, ['#ffffff', '#e8f4ff'], 140); } if (b.y > gAny(b.x) + 500) b.dead = true; }
        else { b.x += b.vx * dt; const gy = g(b.x); if (gy == null) { b.air = true; b.vy = 0; } else b.y = gy - b.r; }
        if (b.x < cam - 400) b.dead = true;
        if (b.x0 != null && b.x0 - b.x > 550 && !b.dead) { b.dead = true; burst(b.x, b.y, 8, ['#ffffff', '#e8f4ff'], 140); } /* a thrown snowball puffs out after a short roll */
      }
      for (let i = balls.length - 1; i >= 0; i--) if (balls[i].dead) balls.splice(i, 1);
      // the giant snowball rolls down behind him
      const C = L.chase;
      if (!giant.on && !giant.done && fox.x > C.x0 && fox.x < C.x1 && d.phase === 'play') { giant.on = true; giant.x = fox.x - 950; giant.sp = 520; say('Uh-oh! A giant snowball! Hold → to go faster!', 3); sfx('boom'); }
      if (giant.on) {
        giant.sp = Math.min(650, giant.sp + 18 * dt); giant.x += giant.sp * dt; giant.x = Math.max(giant.x, cam - 600); giant.y = gAny(giant.x); giant.rot += giant.sp * dt / 150;
        if (Math.random() < dt * 20) parts.push({ x: giant.x - 120, y: giant.y - rand(0, 60), vx: rand(-120, 20), vy: rand(-200, -60), life: 0.6, t: 0, c: '#ffffff', r: rand(3, 6), grav: 900 });
        if (fox.x > C.x1 || giant.x > C.x1) { giant.on = false; giant.done = true; burst(giant.x, giant.y - 140, 40, ['#ffffff', '#e8f4ff', '#cfe6f7'], 420); feedback('large'); sfx('boom'); say('Phew! It smashed into a snow bank!', 2.6); }
      }
    }

    // ---------------------------------------------------------------- the sergeant
    function updateBoss(dt) {
      const B = boss; B.inv = Math.max(0, B.inv - dt);
      if (B.state === 'wait') return;
      if (B.state === 'beaten') { B.beaten += dt; B.x += Math.max(0, 300 - B.beaten * 300) * dt; B.y = gAny(B.x); B.rot += dt * 9 * Math.max(0, 1 - B.beaten / 1.2); return; }
      B.t += dt; B.modeT -= dt;
      const angry = B.hp < 3;
      if (B.mode === 'ahead') { // he races ahead and rolls snowballs back up the slope
        B.gap += ((angry ? 560 : 500) - B.gap) * ease(dt, 1.5); B.throwT -= dt;
        if (B.throwT <= 0 && d.phase === 'play' && B.x - fox.x > 250) { B.throwT = B.hp === 1 ? 1.1 : angry ? 1.4 : 1.8; const gy = gAny(B.x - 60); balls.push({ x: B.x - 60, y: gy - 30, vx: -160, vy: 0, r: 30, air: false, rot: 0 }); sfx('throwIt'); }
        if (B.modeT <= 0) { B.mode = 'tired'; B.modeT = B.hp === 1 ? 2.2 : 2.8; if (!d.saidTired) { d.saidTired = true; say('He\'s puffed out! Jump and land on him!', 2.6); } }
      } else { // puffed out: he slows down and drifts back to Timmy
        B.gap += (-40 - B.gap) * ease(dt, 1.1);
        if (B.modeT <= 0) { B.mode = 'ahead'; B.modeT = rand(2.6, 3.4); B.throwT = 0.8; }
      }
      B.x += clamp(fox.x + B.gap - B.x, -900 * dt, 900 * dt); B.x = Math.max(B.x, fox.x - 300); B.y = gAny(B.x);
      if (d.phase !== 'play') return;
      const top = B.y - 120;
      if (B.inv <= 0 && !fox.ground && fox.vy > 0 && Math.abs(B.x - fox.x) < 100 && fox.y > top - 70 && fox.y < B.y - 30) hitBoss();
      else if (B.inv <= 0 && near(B.x, B.y - 50, fox.x, fy(), 95, 65)) {
        if (B.mode === 'tired') { if (!d.saidSide) { d.saidSide = true; say('Jump up and land on him!', 2); } } /* puffed out, he can't hurt anyone */
        else hurt(B.x, B.y - 50, 'Ouch! Jump on his toboggan from above!');
      }
    }
    function hitBoss() {
      const B = boss; B.hp--; B.inv = 1.3; fox.vy = -760; fox.spin = 0; sfx('pop'); feedback('large');
      float(B.x, B.y - 220, B.hp > 0 ? 'BONK!' : 'KO! 🧣', '#ffd24a'); burst(B.x, B.y - 80, 18, ['#ff8a2a', '#5f9a3a', '#ffffff'], 280);
      if (B.hp > 0) { say(B.hp === 2 ? 'Ha! Two more!' : 'One more!', 1.8); B.mode = 'ahead'; B.gap = 750; B.modeT = 3; B.throwT = 1.2; return; }
      B.state = 'beaten'; B.beaten = 0; balls.length = 0; sfx('fanfare'); say(L.lines.drop, 3);
      prize.state = 'free'; prize.x = B.x; prize.y = B.y - 200; prize.vy = -380;
    }
    function updatePrize(dt) {
      if (prize.state !== 'free') return;
      prize.vy = Math.min(prize.vy + 500 * dt, 70); prize.y += prize.vy * dt; prize.x += 300 * dt + Math.sin(d.t * 2) * 30 * dt;
      prize.x = Math.max(prize.x, fox.x - 100);
      prize.y = Math.min(prize.y, gAny(prize.x) - 150);
    }
    function win() {
      if (d.phase !== 'play') return;
      d.phase = 'win'; prize.state = 'hug'; celebrateT = 0; sfx('win'); winX = fox.x + 650;
      const got = stars.filter((s) => s.got).length, nA = acorns.filter((a) => a.got).length;
      const st = 1 + (got >= Math.ceil(stars.length * 0.75) ? 1 : 0) + (nA === 3 ? 1 : 0);
      d.result = { stars: st, starsGot: got, starsTotal: stars.length, acorns: acorns.reduce((m, a, i) => m | (a.got ? 1 << i : 0), 0), nAcorns: nA, time: Math.round(d.t * 10) / 10, hits, falls, tricks };
      say(pick(L.lines.win), 3);
      for (let q = 0; q < 40; q++) parts.push({ x: fox.x + rand(-250, 500), y: camY + rand(100, 400), vx: rand(-80, 80), vy: rand(-50, 100), life: rand(1.5, 2.5), t: 0, c: pick(['#ff5a4a', '#ffd24a', '#5fb8ff', '#8fe07a', '#ff9ec0']), r: rand(4, 8), confetti: true, grav: 120 });
      env.onWin && env.onWin(d.result);
    }
    function updateWin(dt) { // he slides to a stop next to the snowman and hops for joy
      celebrateT += dt;
      fox.vx += (0 - fox.vx) * ease(dt, 1.2); if (fox.x > winX - 260) fox.vx = Math.min(fox.vx, 60);
      if (fox.ground) { const nx = fox.x + fox.vx * dt, gy = gAny(nx); fox.x = nx; fox.y = gy; fox.rot = Math.atan(gs(nx)); if (celebrateT > 1.2 && Math.floor(celebrateT * 1.6) !== Math.floor((celebrateT - dt) * 1.6)) { fox.ground = false; fox.vy = -520; } }
      else { fox.vy += G * dt; fox.x += fox.vx * dt; fox.y += fox.vy * dt; const gy = gAny(fox.x); if (fox.y >= gy) { fox.y = gy; fox.ground = true; fox.vy = 0; } }
      if (celebrateT > 5.5) d.done = true;
    }

    // ---------------------------------------------------------------- drawing
    d.draw = (ctx) => {
      const k = u(), w = W(), h = H(), sx = (x) => (x - cam) * k, sy = (y) => (y - camY) * k, vis = (x, m = 300) => x > cam - m && x < cam + viewW() + m;
      ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      const sh = reduceMotion ? 0 : trauma * trauma;
      if (sh > 0) { ctx.translate(w / 2, h / 2); ctx.rotate(0.012 * sh * Math.sin(shakeT * 33)); ctx.translate(-w / 2 + 16 * k * sh * Math.sin(shakeT * 51), -h / 2 + 11 * k * sh * Math.sin(shakeT * 69)); }
      drawBack(ctx, k, w, h);
      // pines behind the slope
      for (const p of pines) if (vis(p.x)) { const im = art('snow-pine'), y = gAny(p.x) + 14; if (im) putB(ctx, im, sx(p.x), sy(y), 230 * p.s * k); else emojiAt(ctx, '🌲', sx(p.x), sy(y - 90 * p.s), 170 * p.s * k); }
      drawSnow(ctx, k, w, h, sx, sy);
      for (const bx of L.boosts) if (vis(bx)) { /* a glowing speed strip: chevrons that run forward */
        ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        for (let i = 0; i < 4; i++) { const x = bx + 15 + i * 30, y = g(x) - 8, a = 0.45 + 0.55 * Math.max(0, Math.sin(d.t * 9 - i * 1.2)), sl = Math.atan(gs(x));
          ctx.save(); ctx.translate(sx(x), sy(y)); ctx.rotate(sl); ctx.strokeStyle = `rgba(80,200,255,${a.toFixed(2)})`; ctx.shadowColor = '#7fdcff'; ctx.shadowBlur = 14 * k; ctx.lineWidth = 7 * k;
          ctx.beginPath(); ctx.moveTo(-10 * k, -12 * k); ctx.lineTo(8 * k, 0); ctx.lineTo(-10 * k, 12 * k); ctx.stroke(); ctx.restore(); }
        ctx.restore(); }
      // the family: the twins and their snowman at the top, Chili Pepper at the checkpoint, all of them at the finish
      drawSnowman(ctx, k, sx, sy, 170, false); drawKids(ctx, k, sx, sy, 250, gAny(250) + 4);
      drawBunny(ctx, k, sx, sy, L.check + 150, gAny(L.check + 150) + 4);
      if (d.phase === 'win') { drawSnowman(ctx, k, sx, sy, winX, celebrateT > 1.0); drawKids(ctx, k, sx, sy, winX + 130, gAny(winX + 130) + 4); drawBunny(ctx, k, sx, sy, winX + 330, gAny(winX + 330) + 4); }
      // the things to collect
      for (const s of stars) if (!s.got && vis(s.x)) { const im = art('ui-star'), sc = Math.abs(Math.cos(d.t * 2.4 + s.x * 0.01)) * 0.7 + 0.3, sz = 46 * k, y = sy(s.y + Math.sin(d.t * 3 + s.x) * 4); if (im) { ctx.save(); ctx.translate(sx(s.x), y); ctx.scale(sc, 1); ctx.drawImage(im, -sz / 2, -sz / 2, sz, sz * im.height / im.width); ctx.restore(); } else emojiAt(ctx, '⭐', sx(s.x), y, sz); }
      for (const a of acorns) if (!a.got && vis(a.x)) { const im = art('sky-acorn'), y = sy(a.y + Math.sin(d.t * 2 + a.x) * 5), ah = 62 * k; const gl = ctx.createRadialGradient(sx(a.x), y, 4, sx(a.x), y, 60 * k); gl.addColorStop(0, 'rgba(255,226,122,0.6)'); gl.addColorStop(1, 'rgba(255,226,122,0)'); ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(sx(a.x), y, 60 * k, 0, TAU); ctx.fill(); if (im) put(ctx, im, sx(a.x), y, ah); else emojiAt(ctx, '🌰', sx(a.x), y, ah); }
      if (!heart.got && vis(heart.x)) { const hx = sx(heart.x), hy = sy(heart.y + Math.sin(d.t * 2.5) * 6), hs = (1 + Math.sin(d.t * 6) * 0.08); ctx.save(); ctx.translate(hx, hy); ctx.scale(hs * k, hs * k); ctx.beginPath(); ctx.moveTo(0, 12); ctx.bezierCurveTo(-34, -10, -16, -34, 0, -18); ctx.bezierCurveTo(16, -34, 34, -10, 0, 12); ctx.fillStyle = '#ff5a7a'; ctx.fill(); ctx.setLineDash([3, 3]); ctx.lineWidth = 2; ctx.strokeStyle = '#fff0f4'; ctx.stroke(); ctx.restore(); }
      // the hazards
      for (const r of rocks) if (vis(r.x)) { const im = art('snow-rock'), y = gAny(r.x) + 10; if (im) putB(ctx, im, sx(r.x), sy(y), 105 * k); else { ctx.fillStyle = '#7d8a90'; ctx.beginPath(); ctx.ellipse(sx(r.x), sy(y - 38), 62 * k, 44 * k, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(sx(r.x), sy(y - 74), 48 * k, 14 * k, 0, 0, TAU); ctx.fill(); } }
      for (const c of ices) if (vis(c.x)) { const im = art('snow-ice'), y = gAny(c.x) + 8; if (im) putB(ctx, im, sx(c.x), sy(y), 92 * k); else { ctx.fillStyle = '#aee0ff'; ctx.strokeStyle = '#6fb6e6'; ctx.lineWidth = 2 * k; for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(sx(c.x + i * 26 - 16), sy(y - 4)); ctx.lineTo(sx(c.x + i * 26), sy(y - (i ? 62 : 88))); ctx.lineTo(sx(c.x + i * 26 + 16), sy(y - 4)); ctx.closePath(); ctx.fill(); ctx.stroke(); } } }
      for (const t of throwers) {
        if (!vis(t.x) || (t.dead && t.squash > 0.6)) continue;
        const im = art('carrot-plain' + (1 + (Math.floor(t.x / 100) % 3))) || art('carrot-plain1'), y = gAny(t.x) + 6;
        ctx.save(); ctx.translate(sx(t.x), sy(y));
        if (t.dead) { const q = t.squash / 0.6; ctx.globalAlpha = 1 - q; ctx.scale(1 + q * 0.5, 0.35); } else ctx.rotate(t.arm > 0 ? -0.25 : Math.sin(d.t * 3 + t.x) * 0.06);
        if (im) putB(ctx, im, 0, 0, 115 * k); else emojiAt(ctx, '🥕', 0, -50 * k, 90 * k);
        ctx.restore();
        if (!t.dead && t.arm <= 0 && t.t < 0.8) drawBall(ctx, sx(t.x - 34), sy(y - 95), 16 * k, 0);
      }
      for (const b of balls) if (vis(b.x)) drawBall(ctx, sx(b.x), sy(b.y), b.r * k, b.rot);
      drawBoss(ctx, k, sx, sy);
      drawPrize(ctx, k, sx, sy);
      drawFox(ctx, k, sx, sy);
      if (giant.on) drawBall(ctx, sx(giant.x), sy(giant.y - 145), 150 * k, giant.rot, true);
      for (const p of parts) {
        const a = 1 - p.t / p.life; ctx.globalAlpha = clamp(a, 0, 1); ctx.fillStyle = p.c;
        if (p.spark) star4(ctx, sx(p.x), sy(p.y), p.r * k * 2.2);
        else if (p.confetti) ctx.fillRect(sx(p.x), sy(p.y), p.r * k, p.r * k * 0.6);
        else { ctx.beginPath(); ctx.arc(sx(p.x), sy(p.y), p.r * k, 0, TAU); ctx.fill(); }
      }
      ctx.globalAlpha = 1;
      for (const tx of texts) { ctx.globalAlpha = clamp(1.4 - tx.t, 0, 1); ctx.font = `bold ${Math.round(30 * k)}px sans-serif`; ctx.textAlign = 'center'; ctx.lineWidth = 5 * k; ctx.strokeStyle = 'rgba(40,50,80,0.7)'; ctx.strokeText(tx.text, sx(tx.x), sy(tx.y)); ctx.fillStyle = tx.color; ctx.fillText(tx.text, sx(tx.x), sy(tx.y)); }
      ctx.globalAlpha = 1; ctx.textAlign = 'start';
      if (!reduceMotion && d.phase === 'play' && (fox.vx > 760 || fox.boost > 0)) { /* speed streaks when he really flies */
        const sp = clamp((fox.vx - 700) / 300, 0.2, 1); ctx.strokeStyle = `rgba(255,255,255,${(0.55 * sp).toFixed(2)})`; ctx.lineWidth = 3 * k;
        for (let i = 0; i < 14; i++) { const yy = ((i * 0.137 + 0.05) % 1) * h, xx = (((i * 0.61 - d.t * (1.6 + i % 3 * 0.4)) % 1) + 1) % 1 * w, ln = (90 + (i % 4) * 40) * k * sp; ctx.beginPath(); ctx.moveTo(xx, yy); ctx.lineTo(xx + ln, yy); ctx.stroke(); } }
      // falling snow over everything
      if (!reduceMotion) { ctx.fillStyle = 'rgba(255,255,255,0.85)'; for (const f of flakes) { ctx.beginPath(); ctx.arc(((f.x * w - cam * k * 0.15) % w + w) % w, f.y * h, f.r * k, 0, TAU); ctx.fill(); } }
      ctx.restore();
      if (flash > 0 && !reduceMotion) { const gr = ctx.createRadialGradient(w / 2, h / 2, h * 0.35, w / 2, h / 2, h * 0.9); gr.addColorStop(0, 'rgba(255,60,60,0)'); gr.addColorStop(1, `rgba(255,60,60,${(flash / 0.35 * 0.35).toFixed(3)})`); ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h); }
    };
    function put(ctx, im, cx, cy, hh, rot = 0, flip = 1) { const ww = hh * im.width / im.height; ctx.save(); ctx.translate(cx, cy); if (rot) ctx.rotate(rot); ctx.scale(flip, 1); ctx.drawImage(im, -ww / 2, -hh / 2, ww, hh); ctx.restore(); }
    function putB(ctx, im, cx, by, hh, rot = 0, flip = 1) { const ww = hh * im.width / im.height; ctx.save(); ctx.translate(cx, by); if (rot) ctx.rotate(rot); ctx.scale(flip, 1); ctx.drawImage(im, -ww / 2, -hh, ww, hh); ctx.restore(); } // stands on its bottom edge
    function emojiAt(ctx, t, x, y, size) { ctx.font = `${Math.round(size)}px "Apple Color Emoji", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t, x, y); ctx.textAlign = 'start'; ctx.textBaseline = 'alphabetic'; }
    function star4(ctx, x, y, r) { ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rr = i % 2 ? r * 0.3 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); }
    function drawBack(ctx, k, w, h) {
      const bg = art(L.bg);
      if (bg) { const bh = Math.max(h, w * 1.25 * bg.height / bg.width), bw = bh * bg.width / bg.height, f = clamp(cam / END, 0, 1); ctx.drawImage(bg, -(bw - w) * f, h - bh, bw, bh); return; }
      const gr = ctx.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8ec5f0'); gr.addColorStop(0.7, '#dff0fb'); gr.addColorStop(1, '#f4fbff'); ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
      for (let layer = 0; layer < 2; layer++) { // far mountains
        const par = layer ? 0.25 : 0.1, col = layer ? '#b9d4ea' : '#cfe0ef', base0 = h * (layer ? 0.62 : 0.55), span = 520 * k;
        ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, h);
        const off = (cam * k * par) % span;
        for (let x = -span - off; x < w + span; x += span) { ctx.lineTo(x, base0); ctx.lineTo(x + span * 0.5, base0 - (layer ? 170 : 230) * k); ctx.lineTo(x + span, base0); }
        ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
      }
    }
    function drawCrevasse(ctx, a, b, k, h, sx, sy) { // an icy chasm: jagged walls that close in as it goes down, lit ice faces, icicles under the lips
      const ya = base(a), yb = base(b), top = Math.min(ya, yb), wob = (i, s) => Math.sin(i * 2.7 + s) * 10 + Math.sin(i * 1.3 + s * 2) * 6;
      const L0 = [], R0 = [];
      for (let i = 0; i <= 8; i++) { const dy = i * 70, t = Math.min(1, i / 8); L0.push([a + 6 + t * (b - a) * 0.28 + wob(i, a), ya + dy]); R0.push([b - 6 - t * (b - a) * 0.28 + wob(i, b), yb + dy]); }
      const gr = ctx.createLinearGradient(0, sy(top), 0, sy(top + 560)); gr.addColorStop(0, '#a9d4f2'); gr.addColorStop(0.45, '#3f73a8'); gr.addColorStop(1, '#0f2747');
      ctx.fillStyle = '#0f2747'; ctx.fillRect(sx(a) - 2, sy(top + 540), (b - a) * k + 4, h); // the deep dark below the walls
      ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(sx(a), sy(ya)); for (const [x, y] of L0) ctx.lineTo(sx(x), sy(y)); for (let i = R0.length - 1; i >= 0; i--) ctx.lineTo(sx(R0[i][0]), sy(R0[i][1])); ctx.lineTo(sx(b), sy(yb)); ctx.closePath(); ctx.fill();
      // the ice walls: a lit face on the left (the sun is behind Timmy), a shadowed one on the right
      const face = (pts, edgeX, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(sx(edgeX), sy(pts[0][1] - 4)); for (const [x, y] of pts) ctx.lineTo(sx(x), sy(y)); ctx.lineTo(sx(edgeX), sy(pts[pts.length - 1][1])); ctx.closePath(); ctx.fill(); };
      face(L0, a - 2, 'rgba(214,238,255,0.85)'); face(R0, b + 2, 'rgba(120,170,215,0.75)');
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2 * k; ctx.beginPath(); for (let i = 1; i < 5; i++) { const [x, y] = L0[i]; ctx.moveTo(sx(x - 4), sy(y - 22)); ctx.lineTo(sx(x + 6), sy(y + 12)); } ctx.stroke();
      // icicles under both lips
      ctx.fillStyle = '#e6f6ff'; ctx.strokeStyle = '#9fcbeb'; ctx.lineWidth = 1.5 * k;
      for (const [ex, ey, dir] of [[a, ya, 1], [b, yb, -1]]) for (let i = 0; i < 4; i++) { const x = ex + dir * (8 + i * 16), len = 26 + ((i * 37 + Math.round(ex)) % 3) * 12; ctx.beginPath(); ctx.moveTo(sx(x - 7), sy(ey + 6)); ctx.lineTo(sx(x), sy(ey + 6 + len)); ctx.lineTo(sx(x + 7), sy(ey + 6)); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    }
    function drawSnow(ctx, k, w, h, sx, sy) { // the slope, with the crevasses cut out of it
      const x0 = cam - 40, x1 = cam + viewW() + 40, stepX = 10;
      // the crevasses: dark blue ice going down
      for (const [a, b] of L.gaps) if (b > x0 && a < x1) drawCrevasse(ctx, a, b, k, h, sx, sy);
      let open = false; ctx.fillStyle = '#f7fbff'; ctx.strokeStyle = '#bcdcf2'; ctx.lineWidth = 6 * k;
      const edge = new Path2D(), fill = new Path2D();
      let segStart = null, lastX = null;
      const close = () => { if (open) { fill.lineTo(sx(lastX), h + 10); fill.lineTo(sx(segStart), h + 10); fill.closePath(); open = false; } };
      for (let x = x0; x <= x1; x += stepX) {
        const y = g(x);
        if (y == null) { close(); continue; }
        if (!open) { fill.moveTo(sx(x), sy(y)); edge.moveTo(sx(x), sy(y)); segStart = x; open = true; } else { fill.lineTo(sx(x), sy(y)); edge.lineTo(sx(x), sy(y)); }
        lastX = x;
      }
      close();
      ctx.fill(fill); ctx.stroke(edge);
      // soft blue shading lower down, and sparkles in the snow
      const gr = ctx.createLinearGradient(0, h * 0.72, 0, h); gr.addColorStop(0, 'rgba(160,200,235,0)'); gr.addColorStop(1, 'rgba(160,200,235,0.35)'); ctx.save(); ctx.clip(fill); ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(255,255,255,0.9)'; for (let i = 0; i < 30; i++) { const xw = Math.floor(cam / 131) * 131 + i * 131, y = g(xw); if (y != null && Math.sin(d.t * 3 + i) > 0.6) star4(ctx, sx(xw + 30), sy(y + 30 + (i * 37) % 60), 4 * k); }
      ctx.restore();
      // the jump ramps: a wooden edge on the lip
      for (const kk of [...L.kickers, ...(L.bumps || [])]) if (kk.x > x0 && kk.x - 200 < x1) { /* planks along the curve of the snow ramp and a flag on its lip (blue on the little bumps) */
        const lipY = g(kk.x);
        ctx.strokeStyle = '#6e4626'; ctx.lineWidth = 6 * k; ctx.lineCap = 'round';
        ctx.strokeStyle = '#a8743f'; ctx.lineWidth = 8 * k; ctx.beginPath();
        const pl = kk.len ? 120 : 150; for (let x = kk.x - pl; x <= kk.x; x += 10) { const y = g(Math.min(x, kk.x - 0.5)) - 3; if (x === kk.x - pl) ctx.moveTo(sx(x), sy(y)); else ctx.lineTo(sx(x), sy(y)); } ctx.stroke();
        ctx.strokeStyle = 'rgba(255,240,210,0.6)'; ctx.lineWidth = 2 * k; ctx.beginPath(); for (let x = kk.x - pl + 10; x <= kk.x; x += 10) { const y = g(Math.min(x, kk.x - 0.5)) - 6; if (x === kk.x - pl + 10) ctx.moveTo(sx(x), sy(y)); else ctx.lineTo(sx(x), sy(y)); } ctx.stroke();
        ctx.lineCap = 'butt';
        const fx = kk.x - 4, fy = lipY - 4, wave = Math.sin(d.t * 6) * 4; ctx.strokeStyle = '#5a3a22'; ctx.lineWidth = 3 * k; ctx.beginPath(); ctx.moveTo(sx(fx), sy(fy)); ctx.lineTo(sx(fx), sy(fy - 70)); ctx.stroke();
        ctx.fillStyle = kk.len ? '#3c8ee8' : '#e8453c'; ctx.beginPath(); ctx.moveTo(sx(fx), sy(fy - 70)); ctx.lineTo(sx(fx + 34), sy(fy - 60 + wave)); ctx.lineTo(sx(fx), sy(fy - 48)); ctx.closePath(); ctx.fill(); }
    }
    function drawBall(ctx, x, y, r, rot, big) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
      const gr = ctx.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#cfe3f3');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(150,185,215,0.45)'; for (let i = 0; i < (big ? 9 : 4); i++) { const a = i * 2.4, rr = r * (0.3 + (i % 3) * 0.2); ctx.beginPath(); ctx.arc(Math.cos(a) * rr, Math.sin(a) * rr, r * 0.09, 0, TAU); ctx.fill(); }
      if (big) { emojiAt(ctx, '🥕', r * 0.4, -r * 0.2, r * 0.35); emojiAt(ctx, '🌿', -r * 0.45, r * 0.3, r * 0.3); }
      ctx.restore();
    }
    function drawSnowman(ctx, k, sx, sy, x, scarf) {
      if (x < cam - 300 || x > cam + viewW() + 300) return;
      const im = art('snow-man'), y = gAny(x) + 8;
      if (im) putB(ctx, im, sx(x), sy(y), 210 * k); else emojiAt(ctx, '⛄', sx(x), sy(y - 90), 170 * k);
      if (scarf) { const sc = art(L.prize.art); if (sc) put(ctx, sc, sx(x + 4), sy(y - 118), 70 * k, -0.2); else emojiAt(ctx, '🧣', sx(x), sy(y - 115), 60 * k); }
    }
    function drawKids(ctx, k, sx, sy, x, y, s = 1) {
      if (x < cam - 300 || x > cam + viewW() + 300) return;
      const ims = [art('kit-mimi-side'), art('kit-sussie-side')];
      ims.forEach((im, i) => { const hop = Math.abs(Math.sin(d.t * 4 + i)) * 8, xx = sx(x + i * 80 * s), yy = sy(y - hop); if (im) { const hh = 112 * s * k, ww = hh * im.width / im.height; ctx.drawImage(im, xx - ww / 2, yy - hh, ww, hh); } else emojiAt(ctx, '🦊', xx, yy - 40 * k, 60 * k); });
    }
    function drawBunny(ctx, k, sx, sy, x, y, s = 1) {
      if (x < cam - 300 || x > cam + viewW() + 300) return;
      const b = art('bunny-side'), on = checkpointHit || d.phase === 'win', yy = sy(y - (on ? Math.abs(Math.sin(d.t * 3)) * 6 : 0));
      if (b) { ctx.save(); ctx.translate(sx(x), yy); ctx.scale(-1, 1); const hh = 165 * s * k, ww = hh * b.width / b.height; ctx.drawImage(b, -ww / 2, -hh, ww, hh); ctx.restore(); } else emojiAt(ctx, '🐰', sx(x), yy - 60 * k, 90 * k);
      if (on) emojiAt(ctx, '❤️', sx(x), sy(y - 165 * s - 25 - Math.abs(Math.sin(d.t * 3)) * 8), 30 * k);
    }
    function drawSledShape(ctx, k) { // pixel look: a little wooden sled
      ctx.fillStyle = '#b5743a'; ctx.fillRect(-70 * k, -28 * k, 140 * k, 16 * k);
      ctx.strokeStyle = '#6b4424'; ctx.lineWidth = 5 * k; ctx.beginPath(); ctx.moveTo(-70 * k, -4 * k); ctx.lineTo(60 * k, -4 * k); ctx.quadraticCurveTo(86 * k, -6 * k, 78 * k, -30 * k); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-40 * k, -12 * k); ctx.lineTo(-40 * k, -4 * k); ctx.moveTo(30 * k, -12 * k); ctx.lineTo(30 * k, -4 * k); ctx.stroke();
    }
    function drawBoss(ctx, k, sx, sy) {
      const B = boss; if (B.state === 'wait' || (B.state === 'beaten' && B.beaten > 2.5)) return;
      if (B.x < cam - 400 || B.x > cam + viewW() + 400) return;
      ctx.save(); if (B.state === 'beaten') ctx.globalAlpha = clamp(1 - (B.beaten - 1.2) / 1.3, 0, 1);
      if (B.inv > 0 && Math.floor(B.inv * 14) % 2) ctx.globalAlpha *= 0.45;
      const im = art(L.boss.art), x = sx(B.x), y = sy(B.y + 6), rot = B.state === 'beaten' ? B.rot : Math.atan(gs(B.x));
      ctx.translate(x, y); ctx.rotate(rot);
      if (im) putB(ctx, im, 0, 0, 150 * k);
      else { drawSledShape(ctx, k); ctx.fillStyle = '#c8402a'; ctx.fillRect(-70 * k, -28 * k, 140 * k, 16 * k); const r = art(L.boss.rider); if (r) putB(ctx, r, 0, -24 * k, 110 * k); else emojiAt(ctx, '🥕', 0, -70 * k, 80 * k); if (prize.state === 'held') emojiAt(ctx, '🧣', -40 * k, -60 * k, 44 * k); }
      ctx.restore();
      if (B.state === 'fight') { emojiAt(ctx, '❤️'.repeat(B.hp), x, sy(B.y - 190), 26 * k); if (B.mode === 'tired') emojiAt(ctx, '💦', x + 50 * k, sy(B.y - 150), 34 * k); }
    }
    function drawPrize(ctx, k, sx, sy) {
      if (prize.state === 'held') return;
      const P = L.prize, im = art(P.art); let x = prize.x, y = prize.y;
      if (prize.state === 'hug') { if (celebrateT > 1.0) return; x = fox.x + 20; y = fox.y - 120; }
      else { ctx.fillStyle = 'rgba(255,226,122,0.35)'; ctx.beginPath(); ctx.arc(sx(x), sy(y), 70 * k, 0, TAU); ctx.fill(); }
      if (im) put(ctx, im, sx(x), sy(y), P.h * k, Math.sin(d.t * 3) * 0.2); else emojiAt(ctx, P.emoji, sx(x), sy(y), P.h * 0.8 * k);
    }
    let pxFox = null;
    function drawFox(ctx, k, sx, sy) {
      if (fox.inv > 0 && d.phase === 'play' && Math.floor(fox.inv * 12) % 2) return;
      ctx.save(); ctx.translate(sx(fox.x), sy(fox.y + 6));
      if (fox.crash > 0) { ctx.translate(0, -60 * k); ctx.rotate(fox.crash * 9); ctx.translate(0, 60 * k); } /* a tumble spins round his middle, above the snow */
      else ctx.rotate(fox.rot + (fox.wob > 0 ? Math.sin(fox.wob * 40) * fox.wob * 0.35 : 0)); /* a bump wobbles the sled */
      if (fox.squash) ctx.scale(1 + fox.squash * 0.6, 1 - fox.squash); /* squash on landing, stretch on take-off */
      const air = !fox.ground && (fox.airT > 0.12 || d.phase === 'win'), im = art(air ? 'sled-air' : 'sled-ride') || art('sled-ride');
      if (im) { const tilt = fox.ground ? Math.sin(d.t * 18) * 0.012 * Math.min(1, fox.vx / 600) : 0; putB(ctx, im, 0, 0, (air ? 175 : 150) * k, tilt); }
      else if (window.Sprites && window.Sprites.drawDad) { /* pixel look: the pixel Timmy sitting on his sled (legs tucked up in the air), not an emoji head */
        if (!pxFox) { pxFox = document.createElement('canvas'); pxFox.width = 48; pxFox.height = 38; }
        const g2 = pxFox.getContext('2d'); g2.setTransform(1, 0, 0, 1, 0, 0); g2.clearRect(0, 0, 48, 38); g2.setTransform(1, 0, 0, 1, 1, 1);
        window.Sprites.drawDad(g2, { kind: air ? 'fly' : 'sit', frame: 0, breath: Math.floor(d.t * 3) % 2, wag: Math.floor(d.t * 6) % 2, dir: 1 });
        g2.setTransform(1, 0, 0, 1, 0, 0); if (window.Sprites.outline) window.Sprites.outline(g2, 48, 38);
        const sc = 3.1 * k; ctx.imageSmoothingEnabled = false; ctx.drawImage(pxFox, -26 * sc, -22 * k - (air ? 30 : 34) * sc, 48 * sc, 38 * sc); ctx.imageSmoothingEnabled = true;
        drawSledShape(ctx, k);
      } else { drawSledShape(ctx, k); emojiAt(ctx, '🦊', 0, -70 * k, 78 * k); }
      ctx.restore();
      if (fox.ground && fox.vx > 300 && d.phase === 'play' && Math.random() < 0.6) parts.push({ x: fox.x - 70, y: fox.y - 4, vx: rand(-160, -60), vy: rand(-160, -60), life: rand(0.3, 0.5), t: 0, c: '#ffffff', r: rand(2, 4), grav: 700 });
    }

    // ---------------------------------------------------------------- what the app shows
    d.fox = fox;
    d.state = () => ({ hearts, stars: stars.filter((s) => s.got).length, starsTotal: stars.length, acorns: acorns.map((a) => a.got), boss: boss.state, bossHp: boss.hp, check: checkpointHit, time: d.t, phase: d.phase, air: null, tricks });
    d.foxScreen = () => [(fox.x - cam) * u(), (fox.y - 180 - camY) * u()];
    d.footScreen = () => (fox.y + 10 - camY) * u();
    d.level = L; d.world = { stars, acorns, boss, teddy: prize, prize, rocks, ices, throwers, balls, giant, ground: g, slope: gs, groundAny: gAny, get cam() { return cam; } };
    camY = camYFor(START); d.ready = 3; float(fox.x + 120, fox.y - 230, '3', '#ffffff');
    say(pick(L.lines.start), 3.5);
    return d;
  }

  M.LEVELS[5] = LEVEL5;
  const prev = M.create;
  M.create = (env, n = 1) => (n === 5 ? create(env, n) : prev(env, n));
})();
