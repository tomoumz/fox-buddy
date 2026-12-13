// ✈️🤿 Levels 3 and 4 of the meadow adventure: the same story (Sergeant Carrot takes one of the twins' toys, Timmy
// brings it back) in the air and under the sea. They plug into meadow.js (same menu, top bar, saves and test hooks)
// but move differently, so they have their own engine here:
//  Level 3, "The Picnic Chase": Timmy flies his plane above the clouds. ↑ ↓ climb and dive, → faster, ← slower,
//    Space drops an acorn. Pop the balloons the carrots hang from, drop acorns on the carrot bombers, keep clear of
//    the storm clouds (they flicker before the lightning comes), ride the up- and downdrafts; then drop three acorns
//    on the sergeant's hot-air balloon and catch the picnic basket as it floats down.
//  Level 4, "The Sunken Toy Boat": Timmy dives in Coral Cove. Arrows swim, Space kicks. His air runs down: bubbles
//    from the vents on the seabed and the surface fill it again. Jellyfish, pufferfish (they puff up when he comes
//    close), crabs (bonk them from above), sharks and currents; a clam that opens and shuts hides an acorn; Pirate
//    Carrot guards the chest with the twins' toy boat: bonk him from above three times.
// The felt look uses the art pack's plane, sky, cloud and dive pictures; without them it is drawn with shapes and emoji.
(() => {
  const M = window.Meadow; if (!M) return;
  const TAU = Math.PI * 2, GY = M.GY;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, rand = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const TICK = 1 / 120, INV = 1.5, AIR_MAX = 25;
  const ease = (dt, rate) => 1 - Math.exp(-dt * rate);
  function starLayout(lay) { // the same helpers as the meadow: a line or an arc of stars
    const out = [];
    const line = (x0, x1, y, n) => { for (let i = 0; i < n; i++) out.push({ x: n === 1 ? x0 : lerp(x0, x1, i / (n - 1)), y }); };
    const arc = (x0, x1, y, n, hgt) => { for (let i = 0; i < n; i++) { const t = n === 1 ? 0.5 : i / (n - 1); out.push({ x: lerp(x0, x1, t), y: y - Math.sin(t * Math.PI) * hgt }); } };
    const wave = (x0, x1, y, n, amp, per = 2) => { for (let i = 0; i < n; i++) { const t = i / (n - 1); out.push({ x: lerp(x0, x1, t), y: y + Math.sin(t * TAU * per / 2) * amp }); } };
    lay(line, arc, wave); return out;
  }

  // ---------------------------------------------------------------- level 3: above the clouds
  const LEVEL3 = {
    n: 3, mode: 'fly', name: 'The Picnic Chase', place: 'Above the Clouds', end: 11200, bossX: 10300, arena: [9600, 11000],
    prize: { art: 'sky-basket', emoji: '🧺', h: 70, name: 'picnic basket' },
    boss: { art: 'sky-hotair', rider: 'carrot-sgt1', angry: 'carrot-sgt-angry' },
    lines: {
      start: ['Sergeant Carrot flew off with the twins\' picnic basket! Up, up and away!', 'Hold on, girls! I\'ll bring the picnic back!'],
      check: ['Chili Pepper! Waving from the clouds! ❤️', 'A wave from Chili Pepper! ❤️'],
      boss: 'There\'s his balloon! Drop acorns on top of it!', drop: 'The basket is free! Catch it!',
      win: ['Got the picnic basket! 🧺 Sandwiches for everyone!', 'Picnic saved! 🧺 Let\'s land and eat!']
    },
    check: 5300, heart: { x: 9250, y: 420 },
    carriers: [{ x: 2300, y: 470 }, { x: 2750, y: 300 }, { x: 3150, y: 540 }, { x: 6900, y: 330 }, { x: 8800, y: 520 }],
    storms: [{ x: 3750, y: 200, on: 1.2, off: 2.2, ph: 0 }, { x: 4150, y: 430, on: 1.2, off: 2.2, ph: 1.1 }, { x: 4550, y: 240, on: 1.2, off: 2.2, ph: 0.5 },
      { x: 7650, y: 190, on: 1.1, off: 2.3, ph: 0.3 }, { x: 7950, y: 540, on: 1.1, off: 2.3, ph: 1.4 }, { x: 8250, y: 190, on: 1.1, off: 2.3, ph: 0.8 }, { x: 8550, y: 470, on: 1.1, off: 2.3, ph: 2.0 }],
    bombers: [{ x: 6150, y: 300 }, { x: 6450, y: 560 }, { x: 6750, y: 200 }, { x: 7150, y: 470 }, { x: 7350, y: 650 }],
    winds: [{ x0: 5800, x1: 6200, y0: 0, y1: 900, vy: -260, on: 2.0, off: 2.0, ph: 0 }, { x0: 6650, x1: 7050, y0: 0, y1: 900, vy: 260, on: 2.0, off: 2.0, ph: 1.0 }],
    acorns: [{ x: 4150, y: 720 }, { x: 6500, y: 100 }, { x: 8400, y: 330 }],
    stars: () => starLayout((line, arc, wave) => {
      wave(650, 1750, 430, 10, 190); line(2000, 2150, 470, 2); arc(2400, 2650, 380, 3, 80); arc(2850, 3050, 420, 3, 60); line(3300, 3450, 400, 2);
      line(3900, 4000, 330, 2); line(4300, 4400, 330, 2); line(4700, 4900, 420, 3); line(5300, 5600, 500, 4);
      wave(5850, 6150, 450, 4, 120, 1); line(6300, 6400, 420, 2); line(6950, 7050, 600, 2); line(7450, 7550, 400, 2); line(7800, 7850, 360, 2); line(8100, 8150, 360, 2); line(8650, 8750, 330, 2); arc(8900, 9150, 450, 4, 120)
    })
  };
  // ---------------------------------------------------------------- level 4: under the sea
  const SURF = 150;
  const LEVEL4 = {
    n: 4, mode: 'swim', name: 'The Sunken Toy Boat', place: 'Coral Cove', end: 10800, bossX: 9700, arena: [9000, 10500], bg: 'run-sea', surface: SURF,
    prize: { art: 'dive-toyboat', emoji: '⛵', h: 110, name: 'toy boat' }, chestX: 10150,
    boss: { art: 'carrot-boss-pirate' },
    lines: {
      start: ['The twins\' toy boat sank in Coral Cove! Pirate Carrot took it. Down we go! 🤿', 'Hold on, girls! I\'ll find your boat!'],
      check: ['Chili Pepper in the boat! Fresh air! ❤️', 'A kiss from the boat! ❤️'],
      boss: 'Pirate Carrot! Give back that boat! (bonk him from above!)', drop: 'The chest is open! Grab the toy boat!',
      win: ['Got the toy boat! ⛵ Bath time sailing tonight!', 'The toy boat is back! ⛵ Hooray!']
    },
    check: 5200, heart: { x: 8700, y: 450 },
    vents: [1400, 2750, 4500, 5450, 6150, 6950, 8850],
    crabs: [[900, 1300], [3800, 4250], [8350, 8650]],
    jellies: [{ x: 1900, y0: 260, y1: 600, sp: 1.1 }, { x: 2200, y0: 360, y1: 700, sp: 0.9 }, { x: 2500, y0: 230, y1: 560, sp: 1.3 },
      { x: 7600, y0: 250, y1: 650, sp: 1.0 }, { x: 7850, y0: 320, y1: 710, sp: 1.2 }, { x: 8100, y0: 220, y1: 560, sp: 0.9 }, { x: 8350, y0: 300, y1: 690, sp: 1.1 }],
    puffers: [{ x: 3300, y: 420 }, { x: 3950, y: 330 }, { x: 4350, y: 560 }],
    sharks: [{ x0: 5700, x1: 7000, y: 400, sp: 300 }, { x0: 6200, x1: 7400, y: 650, sp: 240 }],
    rocks: [{ x: 4050, w: 240, h: 150 }, { x: 4700, w: 260, h: 170 }],
    clams: [{ x: 6600 }],
    corals: [700, 1650, 3100, 5000, 5800, 7300, 8550, 9200, 10450],
    wreck: 3600,
    winds: [{ x0: 2800, x1: 3600, y0: 460, y1: 800, vx: 190, on: 0 }, { x0: 6000, x1: 6400, y0: 200, y1: 800, vy: 160, on: 2.2, off: 2.4, ph: 0 }],
    acorns: [{ x: 3600, y: 700 }, { x: 6600, y: GY - 45, clam: 0 }, { x: 7975, y: 750 }],
    stars: () => starLayout((line, arc, wave) => {
      line(550, 800, 500, 4); arc(950, 1250, 650, 4, 120); line(1450, 1550, 400, 2); line(2050, 2050, 300, 1); line(2350, 2350, 720, 1); line(2650, 2700, 450, 2);
      wave(2850, 3500, 620, 6, 80, 2); line(3450, 3550, 300, 2); line(4150, 4300, 400, 3); line(4850, 5000, 450, 3); line(5300, 5500, 350, 3);
      line(5800, 6100, 530, 4); line(6300, 6500, 300, 3); arc(6700, 7000, 560, 4, 60); line(7200, 7400, 300, 3); line(7720, 7720, 720, 1); line(7975, 7975, 300, 1); line(8220, 8220, 700, 1); line(8500, 8600, 420, 2)
    })
  };

  function create(env, n) {
    const L = n === 3 ? LEVEL3 : LEVEL4, FLY = L.mode === 'fly', END = L.end;
    const d = { done: false, t: 0, phase: 'play', won: false, result: null, n: L.n };
    const W = () => env.W(), H = () => env.H(), u = () => H() / 900, viewW = () => W() / u();
    const art = (k) => (env.art && env.art(k)) || null;
    const sfx = (k) => { try { env.sfx && env.sfx[k] && env.sfx[k](); } catch {} };
    const say = (t, life = 3) => env.say && env.say(t, life);
    const START = { x: 330, y: FLY ? 430 : 330 };
    const fox = { x: START.x, y: START.y, vx: FLY ? 300 : 0, vy: 0, face: 1, inv: 0, pitch: 0, cool: 0, kickT: 0, air: AIR_MAX, swimT: 0 };
    const keys = new Set(); let padX = 0, padY = 0, padAct = false, actLatch = false;
    const has = (...c) => c.some((k) => keys.has(k));
    const left = () => has('ArrowLeft', 'KeyA') || padX < -0.3, right = () => has('ArrowRight', 'KeyD') || padX > 0.3;
    const up = () => has('ArrowUp', 'KeyW') || padY < -0.3, down = () => has('ArrowDown', 'KeyS') || padY > 0.3;
    d.key = (code, isDown) => { if (isDown) { if ((code === 'Space' || code === 'KeyZ') && !keys.has(code)) actLatch = true; keys.add(code); } else keys.delete(code); };
    d.pad = (x, jump, y = 0, act = jump) => { if (act && !padAct) actLatch = true; padX = x; padY = y; padAct = act; };

    let acc = 0, trauma = 0, shakeT = 0, hitStop = 0, flash = 0, lookX = 0, focusX = START.x;
    const reduceMotion = (() => { try { return !!(env.reduceMotion || matchMedia('(prefers-reduced-motion: reduce)').matches); } catch { return false; } })();
    let hearts = 3, checkpoint = START.x, checkpointHit = false, falls = 0, hits = 0, cam = 0, arenaLock = false, celebrateT = 0, saidAir = false;
    const heart = { ...L.heart, got: false };
    const stars = L.stars().map((p) => ({ ...p, got: false }));
    const acorns = L.acorns.map((a) => ({ ...a, got: false, hint: rand(0, 2) }));
    const winds = (L.winds || []).map((w) => ({ ...w, active: !w.on, warn: false }));
    const parts = [], texts = [], bombs = [], drops = [], bubbles = [];
    const boss = { x: L.bossX, y: FLY ? 340 : 480, vx: 0, vy: 0, hp: 3, inv: 0, state: 'wait', t: 0, beaten: 0, dropT: 2, mode: 'none', modeT: 2.5, dir: -1 };
    const prize = { x: 0, y: 0, vx: 0, vy: 0, state: 'held' };
    // the air level's things
    const storms = (L.storms || []).map((s) => ({ ...s, bolt: false, warn: false }));
    const carriers = (L.carriers || []).map((c) => ({ ...c, ph: rand(0, TAU), by: c.y, popped: false, fall: 0, cy: c.y, dead: false }));
    const bombers = (L.bombers || []).map((b) => ({ ...b, x0: b.x, ph: rand(0, TAU), on: false, dead: false, fall: 0, vy: 0, cy: b.y }));
    // the sea level's things
    const crabs = (L.crabs || []).map(([a, b], i) => ({ a, b, x: lerp(a, b, 0.5), dir: i % 2 ? 1 : -1, dead: false, squash: 0, ph: rand(0, TAU) }));
    const jellies = (L.jellies || []).map((j) => ({ ...j, ph: rand(0, TAU), y: j.y0 }));
    const puffers = (L.puffers || []).map((p) => ({ ...p, big: 0, t: 0, ph: rand(0, TAU), y0: p.y }));
    const sharks = (L.sharks || []).map((s) => ({ ...s, x: lerp(s.x0, s.x1, Math.random()), dir: Math.random() < 0.5 ? -1 : 1 }));
    const clams = (L.clams || []).map((c) => ({ ...c, open: 0 }));
    const vents = (L.vents || []).map((x) => ({ x, t: rand(0, 1.6) }));
    const decoClouds = []; for (let x = -200; x < END + 800; x += rand(380, 620)) decoClouds.push({ x, y: rand(80, 600), s: rand(0.5, 1.0), img: 1 + Math.floor(Math.random() * 6) });
    const kelp = []; if (!FLY) for (let x = 120; x < END + 300; x += rand(170, 330)) kelp.push({ x, h: rand(140, 300), ph: rand(0, TAU) });

    const burst = (x, y, nn, colors, sp = 260) => { for (let i = 0; i < nn; i++) parts.push({ x, y, vx: rand(-sp, sp), vy: rand(-sp * 1.2, -sp * 0.2), life: rand(0.5, 0.9), t: 0, c: pick(colors), r: rand(3, 7), grav: FLY ? 600 : 120 }); };
    const float = (x, y, text, color = '#fff6d6') => texts.push({ x, y, text, color, t: 0 });
    const feedback = (tier) => { const T = { small: [0.12, 0], medium: [0.32, 0.05], large: [0.75, 0.12] }[tier]; trauma = Math.min(1, trauma + T[0]); hitStop = Math.max(hitStop, T[1]); };
    const near = (ax, ay, bx, by, rx, ry = rx) => ((ax - bx) / rx) ** 2 + ((ay - by) / ry) ** 2 < 1;
    function respawn() { hearts = 3; fox.x = checkpoint; fox.y = START.y; fox.vx = FLY ? 300 : 0; fox.vy = 0; fox.inv = INV; fox.air = AIR_MAX; arenaLock = false; if (boss.state === 'fight') { boss.state = 'wait'; boss.x = L.bossX; } drops.length = 0; cam = Math.max(0, fox.x - viewW() * 0.3); focusX = fox.x; lookX = 0; /* the camera comes back with him, or the screen edge would hold him in place */ }
    function hurt(fx, fy, why) {
      if (fox.inv > 0 || d.phase !== 'play') return;
      hearts--; hits++; fox.inv = INV; const a = Math.atan2(fox.y - fy, fox.x - fx); fox.vx = Math.cos(a) * 380 + (FLY ? 120 : 0); fox.vy = Math.sin(a) * 380;
      sfx('hurt'); feedback('medium'); flash = 0.35;
      if (hearts <= 0) { say(pick(['Oof! Back to the checkpoint!', 'Whoops! Let me try that again.'])); falls++; respawn(); }
      else if (why) say(why, 2.2);
    }

    // ---------------------------------------------------------------- the loop
    d.update = (rdt) => {
      rdt = Math.min(rdt, 0.1);
      trauma = Math.max(0, trauma - 1.4 * rdt); shakeT += rdt; flash = Math.max(0, flash - rdt);
      if (hitStop > 0) { hitStop -= rdt; return; }
      acc += rdt; let k = 0;
      while (acc >= TICK && k < 12) { step(TICK); acc -= TICK; k++; }
      if (k === 12) acc = 0;
    };
    function windAt(x, y) {
      let wx = 0, wy = 0;
      for (const w of winds) if (w.active && x >= w.x0 && x <= w.x1 && y >= w.y0 && y <= w.y1) { wx += w.vx || 0; wy += w.vy || 0; }
      return [wx, wy];
    }
    function step(dt) {
      d.t += dt;
      const vw = viewW();
      for (const w of winds) {
        if (w.on) { const cyc = w.on + w.off, tt = (d.t + (w.ph || 0)) % cyc; w.active = tt < w.on; w.warn = !w.active && tt > cyc - 0.9; }
        if (!(w.active || w.warn) || w.x1 < cam - 100 || w.x0 > cam + vw + 100) continue;
        if (Math.random() < (w.active ? 30 : 6) * dt) {
          const x = rand(Math.max(w.x0, cam - 50), Math.min(w.x1, cam + vw + 50)), y = rand(Math.max(w.y0, FLY ? 40 : SURF + 20), Math.min(w.y1, GY - 20));
          const vx = (w.vx || 0) * rand(1.8, 2.4), vy = (w.vy || 0) * rand(1.8, 2.4);
          parts.push({ x, y, vx, vy, life: rand(0.5, 0.8), t: 0, c: FLY ? 'rgba(255,255,255,0.8)' : 'rgba(220,245,255,0.7)', r: 3, streak: true, grav: 0 });
        }
      }
      if (d.phase === 'play') (FLY ? updatePlane : updateDiver)(dt); else if (d.phase === 'win') updateWin(dt);
      (FLY ? updateSky : updateSea)(dt);
      updateBoss(dt); updatePrize(dt);
      for (const p of parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.grav ?? 600) * dt; }
      for (let i = parts.length - 1; i >= 0; i--) if (parts[i].t > parts[i].life) parts.splice(i, 1);
      for (const tx of texts) { tx.t += dt; tx.y -= 60 * dt; }
      for (let i = texts.length - 1; i >= 0; i--) if (texts[i].t > 1.2) texts.splice(i, 1);
      for (const a of acorns) { a.hint -= dt; if (a.hint <= 0 && !a.got && acornOpen(a)) { a.hint = rand(2.2, 3.6); for (let q = 0; q < 5; q++) parts.push({ x: a.x + rand(-30, 30), y: a.y + rand(-30, 20), vx: rand(-20, 20), vy: rand(-60, -20), life: 0.9, t: 0, c: '#ffe27a', r: 3, spark: true, grav: 0 }); } }
      // the camera: deadzone, eased look-ahead, smoothing that is the same at any frame rate, held at the arena
      const to = fox.x - focusX; if (Math.abs(to) > 50) focusX += to - Math.sign(to) * 50;
      lookX += (fox.face * (60 + 110 * Math.min(1, Math.abs(fox.vx) / 560)) - lookX) * ease(dt, 2.5);
      if (fox.x > L.arena[0] && boss.state !== 'beaten') arenaLock = true;
      const lo = arenaLock ? Math.min(L.arena[0] - 150, END - vw) : 0, hi = Math.max(lo, END - vw);
      cam = clamp(lerp(cam, focusX + lookX - vw * 0.38, ease(dt, 7)), lo, hi);
    }
    const acornOpen = (a) => a.clam == null || clams[a.clam].open > 0.6;
    function pickups() {
      for (const s of stars) if (!s.got && near(s.x, s.y, fox.x, fox.y, 75, 70)) { s.got = true; sfx('coin'); parts.push({ x: s.x, y: s.y, vx: 0, vy: -40, life: 0.4, t: 0, c: '#ffe27a', r: 6, spark: true, grav: 0 }); }
      for (const [i, a] of acorns.entries()) if (!a.got && acornOpen(a) && near(a.x, a.y, fox.x, fox.y, 80, 75)) {
        a.got = true; sfx('powerup'); feedback('small'); burst(a.x, a.y, 18, ['#ffd24a', '#fff2a8', '#ffffff'], 240); float(a.x, a.y - 40, `🌰 ${acorns.filter((q) => q.got).length}/3`, '#ffe27a');
        say(pick(['A secret golden acorn! 🌰', 'Ooh, shiny! A golden acorn!', 'Found one! The twins will love this. 🌰']), 2.8);
        env.onAcorn && env.onAcorn(i);
      }
      if (!heart.got && near(heart.x, heart.y, fox.x, fox.y, 80)) { heart.got = true; hearts = Math.min(3, hearts + 1); fox.air = AIR_MAX; sfx('bell'); burst(heart.x, heart.y, 14, ['#ff5a7a', '#ffd6e6', '#ffffff'], 200); float(heart.x, heart.y - 40, '+❤️', '#ffd6e6'); say(pick(['A heart from Chili Pepper! Deep breath… here we go.', 'Full of love and ready!']), 3); }
      if (!checkpointHit && fox.x > L.check + 40) { checkpointHit = true; checkpoint = L.check; hearts = 3; fox.air = AIR_MAX; sfx('bell'); say(pick(L.lines.check), 3.2); env.onCheck && env.onCheck(); }
      if (arenaLock && boss.state === 'wait') { boss.state = 'fight'; checkpoint = Math.max(checkpoint, L.arena[0] - 300); /* out of hearts in the fight: try the boss again */ boss.t = 0; say(L.lines.boss, 3.2); }
      if (prize.state === 'free' && near(prize.x, prize.y, fox.x, fox.y, 110, 100)) win();
    }

    // ---------------------------------------------------------------- flying
    function updatePlane(dt) {
      const dx = (right() ? 1 : 0) - (left() ? 1 : 0), dy = (down() ? 1 : 0) - (up() ? 1 : 0);
      const fight = boss.state === 'fight' || prize.state === 'free'; /* at the sergeant, and while the prize floats down, he can fly back and forth */
      const tvx = fight ? dx * 420 : dx > 0 ? 560 : dx < 0 ? 110 : 300; // he cruises forward; at the sergeant he can hover about
      const [wx, wy] = windAt(fox.x, fox.y);
      fox.vx += (tvx - fox.vx) * ease(dt, tvx < fox.vx ? 5 : 3); fox.vy += (dy * 430 + wy - fox.vy) * ease(dt, 6);
      if (dx) fox.face = fight ? dx : 1;
      fox.x += (fox.vx + wx) * dt; fox.y += fox.vy * dt;
      fox.x = clamp(fox.x, cam + 130, (boss.state === 'beaten' ? END : L.arena[1]) - 120);
      if (fox.y < 70) { fox.y = 70; fox.vy = Math.max(0, fox.vy); }
      if (fox.y > GY - 50) { fox.y = GY - 50; fox.vy = -260; burst(fox.x, GY - 20, 8, ['#ffffff', '#f3ecff'], 120); sfx('boing'); if (!d.saidSea) { d.saidSea = true; say('Boing! The clouds are bouncy, but let\'s stay up high.', 2.6); } }
      fox.pitch += (clamp(fox.vy / 1000, -0.35, 0.35) - fox.pitch) * ease(dt, 8);
      if (wy && !d.saidDraft) { d.saidDraft = true; say(wy < 0 ? 'Whoa, an updraft! It lifts the plane!' : 'A downdraft! Pull up!', 2.4); }
      fox.inv = Math.max(0, fox.inv - dt); fox.cool -= dt;
      if (actLatch && fox.cool <= 0) { // bombs away: an acorn
        fox.cool = 0.3; bombs.push({ x: fox.x - 10, y: fox.y + 35, vx: fox.vx * 0.8, vy: 120, rot: 0 }); sfx('throwIt');
        if (!d.saidBomb) { d.saidBomb = true; say('Acorns away! Drop them on the carrots from above.', 2.6); }
      }
      actLatch = false;
      // touching things
      for (const c of carriers) {
        if (c.dead) continue;
        if (!c.popped && near(c.x, c.by - 75, fox.x, fox.y, 110, 85)) { c.popped = true; sfx('pop'); feedback('small'); burst(c.x, c.by - 80, 12, ['#ff5a4a', '#ffd0c8'], 220); float(c.x, c.by - 100, 'POP! 🎈'); if (!d.saidPop) { d.saidPop = true; say('Pop! Down goes the carrot!', 2.2); } }
        else if (near(c.x, c.cy + 35, fox.x, fox.y, 100, 70)) hurt(c.x, c.cy + 35, pick(['Ouch! Pop the balloon, not the carrot!', 'Careful! Fly through the balloon on top.']));
      }
      for (const b of bombers) if (b.on && !b.dead && near(b.x, b.cy, fox.x, fox.y, 120, 75)) hurt(b.x, b.cy, 'Ouch! A carrot bomber! Drop an acorn on it!');
      for (const s of storms) {
        if (near(s.x, s.y - 10, fox.x, fox.y, 125, 72)) hurt(s.x, s.y, 'Zap! That storm cloud bites!');
        else if (s.bolt && Math.abs(fox.x - s.x) < 70 && fox.y > s.y + 40) hurt(s.x, fox.y, 'Zap! Wait for the lightning to stop!');
      }
      for (const dr of drops) if (near(dr.x, dr.y, fox.x, fox.y, 90, 60)) { hurt(dr.x, dr.y, 'Bonk! A falling carrot!'); dr.y = 2000; }
      pickups();
    }
    function updateSky(dt) {
      for (const s of storms) { const cyc = s.on + s.off, tt = (d.t + s.ph) % cyc; s.bolt = tt < s.on; s.warn = !s.bolt && tt > cyc - 0.8; if (s.bolt && Math.random() < dt * 6) sfx('boom'); }
      for (const c of carriers) {
        if (c.dead) continue;
        if (!c.popped) { c.by = c.y + Math.sin(d.t * 1.3 + c.ph) * 40; c.cy = c.by; }
        else { c.fall += dt; c.cy += (200 + c.fall * 700) * dt; if (c.cy > GY + 60) c.dead = true; }
      }
      for (const b of bombers) {
        if (b.dead) continue;
        if (!b.on && b.x0 - cam < viewW() + 150) b.on = true;
        if (!b.on) continue;
        if (b.fall) { b.fall += dt; b.vy += 900 * dt; b.cy += b.vy * dt; if (b.cy > GY + 80) b.dead = true; continue; }
        b.x -= 150 * dt; b.cy = b.y + Math.sin(d.t * 2 + b.ph) * 30; if (b.x < cam - 300) b.dead = true;
      }
      for (const bm of bombs) {
        bm.vy += 1500 * dt; bm.vx *= Math.exp(-dt * 0.8); bm.x += bm.vx * dt; bm.y += bm.vy * dt; bm.rot += dt * 8;
        for (const c of carriers) if (!c.dead && !c.fall && near(c.x, c.cy + 35, bm.x, bm.y, 60, 60)) { c.popped = true; c.fall = 0.01; bm.y = 2000; scored(c.x, c.cy); }
        for (const b of bombers) if (b.on && !b.dead && !b.fall && near(b.x, b.cy, bm.x, bm.y, 90, 60)) { b.fall = 0.01; b.vy = -200; bm.y = 2000; scored(b.x, b.cy); }
        if (boss.state === 'fight' && boss.inv <= 0 && bm.vy > 0 && near(boss.x, boss.y - 40, bm.x, bm.y, 125, 140) && bm.y < boss.y - 20) { bm.y = 2000; hitBoss(); }
        if (bm.y > GY && bm.y < 1500) { burst(bm.x, GY - 10, 5, ['#ffffff'], 80); bm.y = 2000; }
      }
      for (let i = bombs.length - 1; i >= 0; i--) if (bombs[i].y > 1500) bombs.splice(i, 1);
      for (const dr of drops) { dr.vy += 900 * dt; dr.x += dr.vx * dt; dr.y += dr.vy * dt; dr.rot += dt * 5; }
      for (let i = drops.length - 1; i >= 0; i--) if (drops[i].y > GY + 40) drops.splice(i, 1);
    }
    function scored(x, y) { sfx('pop'); feedback('medium'); burst(x, y, 12, ['#ff8a2a', '#5f9a3a', '#ffd08a'], 220); float(x, y - 30, '+1 🥕'); }

    // ---------------------------------------------------------------- swimming
    function updateDiver(dt) {
      const dx = (right() ? 1 : 0) - (left() ? 1 : 0), dy = (down() ? 1 : 0) - (up() ? 1 : 0);
      const len = Math.hypot(dx, dy) || 1, kick = fox.kickT > 0.35;
      if (dx || dy) { fox.vx += dx / len * 1500 * dt; fox.vy += dy / len * 1500 * dt; }
      const drag = kick ? 1.0 : dx || dy ? 2.2 : 2.8; fox.vx *= Math.exp(-dt * drag); fox.vy *= Math.exp(-dt * drag);
      const sp = Math.hypot(fox.vx, fox.vy), cap = kick ? 720 : 340; if (sp > cap) { fox.vx *= cap / sp; fox.vy *= cap / sp; }
      if (!dy) fox.vy = Math.min(fox.vy + 90 * dt, Math.max(fox.vy, 60)); // he sinks slowly when he lets go
      fox.kickT -= dt;
      if (actLatch && fox.kickT <= 0) { // a strong kick of the fins
        const kx = dx || dy ? dx / len : fox.face, ky = dx || dy ? dy / len : 0;
        fox.vx = kx * 700; fox.vy = ky * 700; fox.kickT = 0.6; sfx('hop');
        for (let q = 0; q < 8; q++) bubbles.push({ x: fox.x - kx * 60 + rand(-15, 15), y: fox.y + rand(-15, 15), r: rand(4, 9), vy: rand(-120, -60), small: true, t: 0 });
      }
      actLatch = false;
      if (Math.abs(fox.vx) > 40 || dx) fox.face = dx || Math.sign(fox.vx);
      const [wx, wy] = windAt(fox.x, fox.y);
      if ((wx || wy) && !d.saidCurrent) { d.saidCurrent = true; say(wx > 0 ? 'A current! It carries me along. Wheee!' : 'A current pulling me down! Swim hard!', 2.6); }
      fox.x += (fox.vx + wx) * dt; fox.y += (fox.vy + wy) * dt;
      // the rocks are solid; slide around them
      for (const r of L.rocks || []) {
        const cx = r.x, cy = GY - r.h * 0.42, rx = r.w * 0.5 + 45, ry = r.h * 0.5 + 40, ex = (fox.x - cx) / rx, ey = (fox.y - cy) / ry, dd = Math.hypot(ex, ey);
        if (dd < 1) { fox.x = cx + ex / dd * rx; fox.y = cy + ey / dd * ry; const nx = ex / dd, ny = ey / dd, vn = fox.vx * nx + fox.vy * ny; if (vn < 0) { fox.vx -= vn * nx; fox.vy -= vn * ny; } }
      }
      fox.x = clamp(fox.x, cam + 90, (boss.state === 'beaten' ? END : L.arena[1]) - 80);
      if (fox.y > GY - 45) { fox.y = GY - 45; fox.vy = Math.min(fox.vy, 0); }
      const atTop = fox.y < SURF + 40;
      if (atTop) { fox.y = Math.max(fox.y, SURF + 20); if (fox.vy < 0) fox.vy *= 0.5; }
      // air: it runs down under water and fills at the surface
      if (atTop) { if (fox.air < AIR_MAX - 1 && !d.saidBreath) { d.saidBreath = true; say('Ahh, fresh air! 🫧', 2); } fox.air = Math.min(AIR_MAX, fox.air + 12 * dt); }
      else fox.air -= dt;
      if (fox.air < 7 && !saidAir) { saidAir = true; say('Running low on air! Find some bubbles or swim up! 🫧', 3); }
      if (fox.air > 12) saidAir = false;
      if (fox.air <= 0) { fox.air = 15; fox.inv = 0; hurt(fox.x, fox.y - 10, 'Gasp! I need to watch my air!'); }
      if (Math.random() < dt * 6) bubbles.push({ x: fox.x + fox.face * 60, y: fox.y - 30, r: rand(4, 8), vy: rand(-110, -70), small: true, t: 0 }); // his breathing
      fox.inv = Math.max(0, fox.inv - dt); fox.swimT += dt * (0.6 + Math.hypot(fox.vx, fox.vy) / 160);
      // the creatures
      for (const j of jellies) if (near(j.x, j.y, fox.x, fox.y, 85, 105)) hurt(j.x, j.y, pick(['Ouch! Jellyfish sting!', 'Zap! Wait for the jellyfish to float away.']));
      for (const p of puffers) { if (p.big > 0.5 && near(p.x, p.y, fox.x, fox.y, 105)) hurt(p.x, p.y, 'Ouch! Pufferfish spikes!'); else if (near(p.x, p.y, fox.x, fox.y, 65)) { const a = Math.atan2(fox.y - p.y, fox.x - p.x); fox.vx += Math.cos(a) * 200; fox.vy += Math.sin(a) * 200; } }
      for (const s of sharks) if (near(s.x, s.y, fox.x, fox.y, 170, 70)) hurt(s.x, s.y, 'Yikes! A shark! Swim around it!');
      for (const c of crabs) {
        if (c.dead) continue;
        const top = GY - 60;
        if (Math.abs(c.x - fox.x) < 75 && fox.y > top - 75 && fox.y < GY) {
          if (fox.vy > 30 && fox.y < top - 10) { c.dead = true; c.squash = 0; fox.vy = -420; sfx('pop'); feedback('medium'); burst(c.x, top, 12, ['#ff5a4a', '#ffd0c8', '#ffffff'], 200); float(c.x, top - 30, '+1 🦀'); if (!d.saidCrab) { d.saidCrab = true; say('Bonk! Crabs only pinch from the side.', 2.4); } }
          else hurt(c.x, top + 20, 'Pinch! Bonk the crabs from above.');
        }
      }
      // bubbles from the vents: air
      for (const b of bubbles) if (!b.small && !b.popped && near(b.x, b.y, fox.x, fox.y, 70)) { b.popped = true; fox.air = Math.min(AIR_MAX, fox.air + 7); sfx('blip'); float(b.x, b.y - 20, '+🫧', '#dff6ff'); if (!d.saidBubble) { d.saidBubble = true; say('Bubbles = air! 🫧', 2); } }
      pickups();
    }
    function updateSea(dt) {
      for (const j of jellies) j.y = lerp(j.y0, j.y1, (Math.sin(d.t * j.sp + j.ph) + 1) / 2);
      for (const p of puffers) {
        p.y = p.y0 + Math.sin(d.t * 1.5 + p.ph) * 20; p.t -= dt;
        const close = Math.hypot(fox.x - p.x, fox.y - p.y) < 240 && d.phase === 'play';
        if (close && p.t <= 0 && p.big < 0.1) p.t = 2.2;
        p.big = clamp(p.big + (p.t > 0 ? 6 : -2) * dt, 0, 1);
      }
      for (const s of sharks) { s.x += s.dir * s.sp * dt; if (s.x > s.x1) { s.x = s.x1; s.dir = -1; } if (s.x < s.x0) { s.x = s.x0; s.dir = 1; } }
      for (const c of crabs) { c.ph += dt; if (c.dead) { c.squash += dt; continue; } c.x += c.dir * 80 * dt; if (c.x < c.a) { c.x = c.a; c.dir = 1; } if (c.x > c.b) { c.x = c.b; c.dir = -1; } }
      for (const c of clams) { const cyc = d.t % 5; c.open = cyc < 2.6 ? Math.min(1, cyc * 3) : Math.max(0, 1 - (cyc - 2.6) * 3); } // open 2.6 s, shut 2.4 s
      for (const v of vents) { v.t -= dt; if (v.t <= 0) { v.t = 1.6; bubbles.push({ x: v.x + rand(-10, 10), y: GY - 30, r: 24, vy: -100, wob: rand(0, TAU), t: 0 }); } }
      for (const b of bubbles) { b.t += dt; b.y += b.vy * dt; b.x += Math.sin(b.t * 3 + (b.wob || 0)) * 20 * dt; if (b.y < SURF + 10) b.popped = true; }
      for (let i = bubbles.length - 1; i >= 0; i--) if (bubbles[i].popped || (bubbles[i].small && bubbles[i].t > 1.4)) bubbles.splice(i, 1);
    }

    // ---------------------------------------------------------------- the sergeant
    function hitBoss() {
      const B = boss; B.hp--; B.inv = 1.0; sfx('pop'); feedback('large');
      float(B.x, B.y - (FLY ? 190 : 90), B.hp > 0 ? 'BONK!' : 'KO! ' + L.prize.emoji, '#ffd24a'); burst(B.x, B.y - (FLY ? 150 : 40), 16, ['#ff8a2a', '#5f9a3a', '#ffd08a'], 260);
      if (B.hp > 0) { say(B.hp === 2 ? 'Ha! Two more!' : 'One more!', 1.8); return; }
      B.state = 'beaten'; B.beaten = 0; prize.state = 'free'; drops.length = 0; sfx('fanfare'); say(L.lines.drop, 3);
      if (FLY) { prize.x = B.x + 20; prize.y = B.y + 230; prize.vx = 0; prize.vy = 40; }
      else { prize.x = L.chestX; prize.y = GY - 70; prize.vy = -60; }
    }
    function updateBoss(dt) {
      const B = boss; B.inv = Math.max(0, B.inv - dt);
      if (B.state === 'beaten') { B.beaten += dt; if (FLY) B.y += (60 + B.beaten * 120) * dt; else { B.y -= 160 * dt; B.x += 60 * dt; } return; }
      if (B.state !== 'fight') { if (FLY) B.y = 340 + Math.sin(d.t * 0.6) * 40; return; }
      B.t += dt; const angry = B.hp < 3, cx = (L.arena[0] + L.arena[1]) / 2 + 80;
      if (FLY) {
        B.x = cx + Math.sin(B.t * (angry ? 0.5 : 0.35)) * 360; B.y = 360 + Math.sin(B.t * 0.6) * 100;
        B.dropT -= dt;
        if (B.dropT <= 0 && d.phase === 'play') { B.dropT = B.hp === 1 ? 1.1 : angry ? 1.5 : 2.1; drops.push({ x: B.x, y: B.y + 150, vx: clamp(fox.x - B.x, -1, 1) * 140, vy: -150, rot: 0 }); sfx('throwIt'); }
        if (d.phase !== 'play') return;
        if (near(B.x, B.y + 150, fox.x, fox.y, 110, 70)) hurt(B.x, B.y + 150, 'Ouch! Stay away from his basket. Drop acorns on the balloon!');
        else if (near(B.x, B.y - 40, fox.x, fox.y, 200, 190)) { const a = Math.atan2(fox.y - (B.y - 40), fox.x - B.x); fox.vx = Math.cos(a) * 420; fox.vy = Math.sin(a) * 420; if (!d.saidBounce) { d.saidBounce = true; say('Boing! Get above it and drop acorns!', 2.2); } }
        return;
      }
      // Pirate Carrot: swims around the chest, now and then shakes (the warning) and charges at Timmy
      B.modeT -= dt;
      if (B.mode === 'none') {
        const tx = cx + Math.sin(B.t * 0.5) * 380, ty = 470 + Math.sin(B.t * 0.9) * 170;
        B.vx += (tx - B.x) * 2 * dt - B.vx * 1.5 * dt; B.vy += (ty - B.y) * 2 * dt - B.vy * 1.5 * dt;
        if (B.modeT <= 0) { B.mode = 'warn'; B.modeT = 0.7; }
      } else if (B.mode === 'warn') { B.vx *= Math.exp(-dt * 6); B.vy *= Math.exp(-dt * 6); if (B.modeT <= 0) { B.mode = 'go'; B.modeT = 0.9; const a = Math.atan2(fox.y - B.y, fox.x - B.x); B.vx = Math.cos(a) * 620; B.vy = Math.sin(a) * 620; sfx('hop'); } }
      else if (B.modeT <= 0) { B.mode = 'none'; B.modeT = B.hp === 1 ? rand(1.6, 2.2) : angry ? rand(2, 2.8) : rand(2.6, 3.4); }
      B.x = clamp(B.x + B.vx * dt, L.arena[0] + 120, L.arena[1] - 80); B.y = clamp(B.y + B.vy * dt, SURF + 90, GY - 70);
      if (Math.abs(B.vx) > 20) B.dir = Math.sign(B.vx);
      if (d.phase !== 'play') return;
      if (Math.abs(B.x - fox.x) < 95 && fox.y < B.y - 30 && fox.y > B.y - 150 && fox.vy > 20 && B.inv <= 0) { fox.vy = -520; hitBoss(); }
      else if (near(B.x, B.y, fox.x, fox.y, 95, 85) && B.inv <= 0) hurt(B.x, B.y, B.mode === 'go' ? 'Whoa, he charged! Watch for the shake.' : 'Ouch! Bonk him from above!');
    }
    function updatePrize(dt) {
      if (prize.state === 'held') { if (FLY) { prize.x = boss.x + 20; prize.y = boss.y + 230 + Math.sin(d.t * 2) * 8; } else { prize.x = L.chestX; prize.y = GY - 70; } return; }
      if (prize.state !== 'free') return;
      if (FLY) { prize.vy = Math.min(prize.vy + 40 * dt, 70); prize.x += Math.sin(d.t * 1.6) * 50 * dt; prize.y = Math.min(prize.y + prize.vy * dt, 560); }
      else { prize.y = Math.max(prize.y + prize.vy * dt, SURF + 70); prize.x += Math.sin(d.t * 1.4) * 30 * dt; }
      prize.x = clamp(prize.x, L.arena[0] + 100, L.arena[1] - 60);
      prize.freeT = (prize.freeT || 0) + dt;
      if (prize.freeT > 2.5) { /* still not caught: it drifts over to Timmy, so nobody gets stuck */
        const dx = fox.x - prize.x, dy = fox.y - prize.y, l = Math.hypot(dx, dy) || 1, sp = Math.min(260, 60 + (prize.freeT - 2.5) * 60);
        prize.x += dx / l * sp * dt; prize.y += dy / l * sp * dt;
      }
      prize.x = clamp(prize.x, cam + 80, cam + viewW() - 80); /* and it never floats off the screen */
    }
    function win() {
      if (d.phase !== 'play') return;
      d.phase = 'win'; prize.state = 'hug'; celebrateT = 0; sfx('win');
      const got = stars.filter((s) => s.got).length, nA = acorns.filter((a) => a.got).length;
      const st = 1 + (got >= Math.ceil(stars.length * 0.75) ? 1 : 0) + (nA === 3 ? 1 : 0);
      d.result = { stars: st, starsGot: got, starsTotal: stars.length, acorns: acorns.reduce((m, a, i) => m | (a.got ? 1 << i : 0), 0), nAcorns: nA, time: Math.round(d.t * 10) / 10, hits, falls };
      say(pick(L.lines.win), 3);
      for (let q = 0; q < 40; q++) parts.push({ x: fox.x + rand(-250, 250), y: rand(100, 400), vx: rand(-80, 80), vy: rand(-50, 100), life: rand(1.5, 2.5), t: 0, c: pick(['#ff5a4a', '#ffd24a', '#5fb8ff', '#8fe07a', '#ff9ec0']), r: rand(4, 8), confetti: true, grav: FLY ? 150 : 20 });
      env.onWin && env.onWin(d.result);
    }
    function updateWin(dt) { // a loop-the-loop in the plane; under the sea he swims up with the boat
      celebrateT += dt;
      if (FLY) { const a = Math.min(1, celebrateT / 1.6) * TAU; fox.pitch = -a; fox.x += Math.cos(a) * 320 * dt; fox.y -= Math.sin(a) * 320 * dt; fox.x = Math.min(fox.x, END - 150); }
      else { fox.y = Math.max(SURF + 30, fox.y - 160 * dt); fox.vx = 0; }
      if (celebrateT > 5.5) d.done = true;
    }

    // ---------------------------------------------------------------- drawing
    d.draw = (ctx) => {
      const k = u(), w = W(), h = H(), sx = (x) => (x - cam) * k, sy = (y) => y * k, vis = (x, m = 300) => x > cam - m && x < cam + viewW() + m;
      ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      const sh = reduceMotion ? 0 : trauma * trauma;
      if (sh > 0) { ctx.translate(w / 2, h / 2); ctx.rotate(0.012 * sh * Math.sin(shakeT * 33)); ctx.translate(-w / 2 + 16 * k * sh * Math.sin(shakeT * 51), -h / 2 + 11 * k * sh * Math.sin(shakeT * 69)); }
      FLY ? drawSkyBack(ctx, k, w, h, sx, sy, vis) : drawSeaBack(ctx, k, w, h, sx, sy, vis);
      // the things to collect
      for (const s of stars) if (!s.got && vis(s.x)) { const im = art('ui-star'), sc = Math.abs(Math.cos(d.t * 2.4 + s.x * 0.01)) * 0.7 + 0.3, sz = 46 * k, y = sy(s.y + Math.sin(d.t * 3 + s.x) * 4); if (im) { ctx.save(); ctx.translate(sx(s.x), y); ctx.scale(sc, 1); ctx.drawImage(im, -sz / 2, -sz / 2, sz, sz * im.height / im.width); ctx.restore(); } else emojiAt(ctx, '⭐', sx(s.x), y, sz); }
      for (const a of acorns) if (!a.got && vis(a.x) && (a.clam == null || clams[a.clam].open > 0.2)) { const im = art('sky-acorn'), y = sy(a.y + (a.clam == null ? Math.sin(d.t * 2 + a.x) * 5 : 0)), ah = (a.clam == null ? 62 : 48) * k; const gl = ctx.createRadialGradient(sx(a.x), y, 4, sx(a.x), y, 60 * k); gl.addColorStop(0, 'rgba(255,226,122,0.55)'); gl.addColorStop(1, 'rgba(255,226,122,0)'); ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(sx(a.x), y, 60 * k, 0, TAU); ctx.fill(); if (im) put(ctx, im, sx(a.x), y, ah); else emojiAt(ctx, '🌰', sx(a.x), y, ah); }
      if (FLY) for (const c of clams) void c; else for (const c of clams) drawClamTop(ctx, c, sx, sy, k);
      if (!heart.got && vis(heart.x)) { const hx = sx(heart.x), hy = sy(heart.y + Math.sin(d.t * 2.5) * 6), hs = (1 + Math.sin(d.t * 6) * 0.08) * 34 * k; ctx.save(); ctx.translate(hx, hy); ctx.scale(hs / 34, hs / 34); ctx.beginPath(); ctx.moveTo(0, 12); ctx.bezierCurveTo(-34, -10, -16, -34, 0, -18); ctx.bezierCurveTo(16, -34, 34, -10, 0, 12); ctx.fillStyle = '#ff5a7a'; ctx.fill(); ctx.setLineDash([3, 3]); ctx.lineWidth = 2; ctx.strokeStyle = '#fff0f4'; ctx.stroke(); ctx.restore(); }
      FLY ? drawSkyThings(ctx, k, sx, sy, vis) : drawSeaThings(ctx, k, sx, sy, vis);
      drawBoss(ctx, k, sx, sy);
      drawPrize(ctx, k, sx, sy);
      drawFox(ctx, k, sx, sy);
      if (FLY) drawCloudSea(ctx, k, w, h, sx, sy);
      else for (const b of bubbles) drawBubble(ctx, sx(b.x), sy(b.y), b.r * k);
      for (const p of parts) {
        const a = 1 - p.t / p.life; ctx.globalAlpha = clamp(a, 0, 1); ctx.fillStyle = p.c;
        if (p.streak) { ctx.strokeStyle = p.c; ctx.lineWidth = 2.5 * k; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(sx(p.x), sy(p.y)); ctx.lineTo(sx(p.x - p.vx * 0.07), sy(p.y - p.vy * 0.07)); ctx.stroke(); }
        else if (p.spark) star4(ctx, sx(p.x), sy(p.y), p.r * k * 2.2);
        else if (p.confetti) ctx.fillRect(sx(p.x), sy(p.y), p.r * k, p.r * k * 0.6);
        else { ctx.beginPath(); ctx.arc(sx(p.x), sy(p.y), p.r * k, 0, TAU); ctx.fill(); }
      }
      ctx.globalAlpha = 1;
      for (const tx of texts) { ctx.globalAlpha = clamp(1.4 - tx.t, 0, 1); ctx.font = `bold ${Math.round(30 * k)}px sans-serif`; ctx.textAlign = 'center'; ctx.lineWidth = 5 * k; ctx.strokeStyle = 'rgba(60,35,20,0.7)'; ctx.strokeText(tx.text, sx(tx.x), sy(tx.y)); ctx.fillStyle = tx.color; ctx.fillText(tx.text, sx(tx.x), sy(tx.y)); }
      ctx.globalAlpha = 1; ctx.textAlign = 'start';
      if (!FLY && d.phase === 'play') drawAir(ctx, k, sx, sy);
      ctx.restore();
      if (flash > 0 && !reduceMotion) { const g = ctx.createRadialGradient(w / 2, h / 2, h * 0.35, w / 2, h / 2, h * 0.9); g.addColorStop(0, 'rgba(255,60,60,0)'); g.addColorStop(1, `rgba(255,60,60,${(flash / 0.35 * 0.35).toFixed(3)})`); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); }
    };
    function put(ctx, im, cx, cy, hh, rot = 0, flip = 1) { const ww = hh * im.width / im.height; ctx.save(); ctx.translate(cx, cy); if (rot) ctx.rotate(rot); ctx.scale(flip, 1); ctx.drawImage(im, -ww / 2, -hh / 2, ww, hh); ctx.restore(); }
    function emojiAt(ctx, t, x, y, size) { ctx.font = `${Math.round(size)}px "Apple Color Emoji", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t, x, y); ctx.textAlign = 'start'; ctx.textBaseline = 'alphabetic'; }
    function star4(ctx, x, y, r) { ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rr = i % 2 ? r * 0.3 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); }
    /* one wide picture that pans slowly across the whole level (no mirrored tiles, so no doubled sun or ink-blot seams) */
    function pan(ctx, im, w, h) { const bh = Math.max(h, w * 1.25 * im.height / im.width), bw = bh * im.width / im.height, f = clamp(cam / Math.max(1, END), 0, 1); ctx.drawImage(im, -(bw - w) * f, h - bh, bw, bh); }
    function cloudImg(i) { return art('cloud-' + i) || art('cloud-2'); }

    // the sky
    function drawSkyBack(ctx, k, w, h, sx, sy, vis) {
      const bg = art('sky');
      if (bg) pan(ctx, bg, w, h);
      else { const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#5f86d8'); g.addColorStop(0.6, '#f6b08a'); g.addColorStop(1, '#ffd9a0'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); }
      for (const c of decoClouds) { // far clouds, slower than the world
        const px = (c.x - cam * 0.5) * k; if (px < -400 * k || px > w + 100) continue;
        const im = cloudImg(c.img); ctx.globalAlpha = 0.75;
        if (im) { const cw = 260 * c.s * k; ctx.drawImage(im, px, sy(c.y), cw, cw * im.height / im.width); } else { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(px, sy(c.y), 110 * c.s * k, 36 * c.s * k, 0, 0, TAU); ctx.fill(); }
        ctx.globalAlpha = 1;
      }
      // the twins wave him off from a cloud, Chili Pepper waits on one halfway
      drawKids(ctx, k, sx, sy, 140, GY - 8); drawBunny(ctx, k, sx, sy, L.check + 150, GY - 8);
    }
    function drawCloudSea(ctx, k, w, h, sx, sy) { // the soft sea of clouds he flies over (in front, so the plane dips into it)
      /* no flat band under it: a soft shaded underlay, then rows of wool clouds stacked down to the bottom of the screen */
      const top = sy(GY + 50), g = ctx.createLinearGradient(0, top, 0, top + 120 * k);
      g.addColorStop(0, 'rgba(236,214,212,0)'); g.addColorStop(1, 'rgba(232,212,212,1)'); ctx.fillStyle = g; ctx.fillRect(0, top, w, Math.max(0, h - top));
      const step = 230;
      for (let row = 0; sy(GY - 30 + row * 75) < h + 20 && row < 12; row++) {
        const off = (row % 2) * step / 2, x0 = Math.floor((cam - off) / step) * step - step + off;
        for (let x = x0, i = Math.floor((x0 - off) / step); x < cam + viewW() + step; x += step, i++) {
          const j = i + row * 3, im = cloudImg(1 + ((j % 6) + 6) % 6), bob = Math.sin(d.t * 0.8 + i + row) * (row ? 3 : 5);
          if (im) { const cw = (380 + row * 30) * k, ch = cw * im.height / im.width; ctx.drawImage(im, sx(x) - cw / 2, sy(GY - 30 + row * 75 + bob + (i % 2) * 18), cw, ch); }
          else { ctx.fillStyle = row ? '#f6eeee' : '#ffffff'; ctx.beginPath(); ctx.ellipse(sx(x), sy(GY + 30 + row * 75 + bob), (170 + row * 15) * k, 70 * k, 0, 0, TAU); ctx.fill(); }
        }
      }
    }
    function drawSkyThings(ctx, k, sx, sy, vis) {
      for (const s of storms) {
        if (!vis(s.x)) continue;
        if (s.bolt) { // the lightning: a zigzag down to the clouds
          ctx.save(); ctx.strokeStyle = '#fff6a0'; ctx.lineWidth = 9 * k; ctx.shadowColor = '#ffe24a'; ctx.shadowBlur = 22 * k; ctx.beginPath();
          let y = s.y + 60, x = s.x; ctx.moveTo(sx(x), sy(y)); while (y < GY) { y += 55; x = s.x + (Math.random() - 0.5) * 50; ctx.lineTo(sx(x), sy(y)); } ctx.stroke(); ctx.restore();
        }
        const im = art('sky-storm'), jit = s.warn ? Math.sin(d.t * 60) * 4 : 0;
        if (s.warn) { ctx.save(); ctx.globalAlpha = 0.35 + 0.35 * Math.abs(Math.sin(d.t * 18)); ctx.fillStyle = '#fff6a0'; ctx.beginPath(); ctx.ellipse(sx(s.x), sy(s.y), 170 * k, 110 * k, 0, 0, TAU); ctx.fill(); ctx.restore(); }
        if (im) put(ctx, im, sx(s.x + jit), sy(s.y + 20), 260 * k); else emojiAt(ctx, '⛈️', sx(s.x + jit), sy(s.y), 200 * k);
      }
      for (const c of carriers) {
        if (c.dead || !vis(c.x)) continue;
        if (!c.popped) { const bim = art('prop-balloon-red'); ctx.strokeStyle = '#6a5a4a'; ctx.lineWidth = 2 * k; ctx.beginPath(); ctx.moveTo(sx(c.x), sy(c.by - 30)); ctx.lineTo(sx(c.x), sy(c.cy)); ctx.stroke(); if (bim) put(ctx, bim, sx(c.x), sy(c.by - 85), 120 * k); else emojiAt(ctx, '🎈', sx(c.x), sy(c.by - 85), 100 * k); }
        const im = art('carrot-plain' + (1 + Math.floor(c.x / 100) % 3)) || art('carrot-plain1');
        if (im) put(ctx, im, sx(c.x), sy(c.cy + 40), 100 * k, c.popped ? c.fall * 8 : Math.sin(d.t * 3 + c.ph) * 0.1); else emojiAt(ctx, '🥕', sx(c.x), sy(c.cy + 40), 80 * k);
      }
      for (const b of bombers) {
        if (!b.on || b.dead || !vis(b.x)) continue;
        const im = art('carrot-bomber');
        if (im) put(ctx, im, sx(b.x), sy(b.cy), 130 * k, b.fall ? b.fall * 7 : Math.sin(d.t * 4 + b.ph) * 0.08, 1); else emojiAt(ctx, '🥕', sx(b.x), sy(b.cy), 90 * k);
      }
      for (const bm of bombs) { const im = art('sky-acorn'); if (im) put(ctx, im, sx(bm.x), sy(bm.y), 38 * k, bm.rot); else emojiAt(ctx, '🌰', sx(bm.x), sy(bm.y), 34 * k); }
      for (const dr of drops) { const im = art('carrot-plain1'); if (im) put(ctx, im, sx(dr.x), sy(dr.y), 80 * k, dr.rot); else emojiAt(ctx, '🥕', sx(dr.x), sy(dr.y), 60 * k); }
    }
    // the sea
    function drawSeaBack(ctx, k, w, h, sx, sy, vis) {
      const bg = art(L.bg);
      if (bg) pan(ctx, bg, w, h);
      else {
        const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#5ec8e0'); g.addColorStop(0.5, '#1f7fa8'); g.addColorStop(1, '#0d4a72'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
        ctx.save(); ctx.globalAlpha = 0.12; ctx.fillStyle = '#ffffff'; for (let i = 0; i < 6; i++) { const x = ((i * 300 - cam * 0.2) % (w / k + 300)) * k; ctx.beginPath(); ctx.moveTo(x, sy(SURF)); ctx.lineTo(x + 90 * k, sy(SURF)); ctx.lineTo(x + 260 * k, h); ctx.lineTo(x + 120 * k, h); ctx.fill(); } ctx.restore();
      }
      // the sky over the water and the wavy surface
      const sg = ctx.createLinearGradient(0, 0, 0, sy(SURF)); sg.addColorStop(0, '#4a95d4'); sg.addColorStop(1, '#a9dcf7'); ctx.fillStyle = sg;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(w, 0); for (let x = w; x >= -20; x -= 20) ctx.lineTo(x, sy(SURF + Math.sin((x / k + cam) * 0.02 + d.t * 2) * 6)); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 4 * k; ctx.beginPath(); for (let x = -20; x <= w + 20; x += 20) ctx.lineTo(x, sy(SURF + Math.sin((x / k + cam) * 0.02 + d.t * 2) * 6)); ctx.stroke();
      // boats on the surface: the twins at the start, Chili Pepper at the checkpoint
      drawBoat(ctx, k, sx, sy, 230, true); drawBoat(ctx, k, sx, sy, L.check + 150, false);
      // kelp behind everything
      for (const kp of kelp) {
        if (!vis(kp.x)) continue;
        ctx.strokeStyle = '#2f8a4a'; ctx.lineWidth = 12 * k; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(sx(kp.x), sy(GY + 10));
        for (let s = 1; s <= 8; s++) { const yy = GY + 10 - kp.h * s / 8, xx = kp.x + Math.sin(d.t * 1.2 + kp.ph + s * 0.6) * 10 * s / 3; ctx.lineTo(sx(xx), sy(yy)); }
        ctx.stroke(); ctx.lineWidth = 5 * k; ctx.strokeStyle = '#5fb86a'; ctx.stroke();
      }
      // the seabed
      ctx.fillStyle = '#e6cf9c'; ctx.beginPath(); ctx.moveTo(0, h); for (let x = -20; x <= w + 20; x += 30) ctx.lineTo(x, sy(GY - 8 + Math.sin((x / k + cam) * 0.013) * 7)); ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(160,120,70,0.25)'; for (let i = 0; i < 40; i++) { const xw = Math.floor(cam / 97) * 97 + i * 97; ctx.beginPath(); ctx.arc(sx(xw + (i * 37) % 60), sy(GY + 20 + (i * 53) % 70), 3 * k, 0, TAU); ctx.fill(); }
      const wreck = art('dive-wreck');
      if (vis(L.wreck)) { if (wreck) put(ctx, wreck, sx(L.wreck), sy(GY - 120), 280 * k); else emojiAt(ctx, '🚢', sx(L.wreck), sy(GY - 100), 200 * k); }
      for (const x of L.corals) if (vis(x)) { const im = art('dive-coral'); if (im) put(ctx, im, sx(x), sy(GY - 70), 160 * k); else emojiAt(ctx, '🪸', sx(x), sy(GY - 60), 120 * k); }
      for (const r of L.rocks) if (vis(r.x)) { const im = art('dive-rock'); if (im) { ctx.drawImage(im, sx(r.x - r.w * 0.6), sy(GY - r.h * 0.95), r.w * 1.2 * k, r.h * 1.05 * k); } else { ctx.fillStyle = '#7d8a90'; ctx.beginPath(); ctx.ellipse(sx(r.x), sy(GY - r.h * 0.42), r.w * 0.55 * k, r.h * 0.55 * k, 0, 0, TAU); ctx.fill(); } }
      for (const v of vents) if (vis(v.x)) { ctx.fillStyle = '#6b6f78'; ctx.beginPath(); ctx.ellipse(sx(v.x), sy(GY - 6), 46 * k, 22 * k, 0, Math.PI, 0); ctx.fill(); ctx.fillStyle = '#3a3e46'; ctx.beginPath(); ctx.ellipse(sx(v.x), sy(GY - 14), 16 * k, 6 * k, 0, 0, TAU); ctx.fill(); }
      for (const c of clams) if (vis(c.x)) drawClamBase(ctx, c, sx, sy, k);
      // the chest the pirate guards
      const ch = art('dive-chest');
      if (vis(L.chestX)) { if (ch) { ctx.save(); if (boss.state === 'beaten') { ctx.translate(sx(L.chestX), sy(GY - 55)); ctx.rotate(-0.05); ctx.translate(-sx(L.chestX), -sy(GY - 55)); } put(ctx, ch, sx(L.chestX), sy(GY - 55), 120 * k); ctx.restore(); if (boss.state === 'beaten') { ctx.fillStyle = 'rgba(255,226,122,0.5)'; ctx.beginPath(); ctx.ellipse(sx(L.chestX), sy(GY - 110), 70 * k, 22 * k, 0, 0, TAU); ctx.fill(); } } else emojiAt(ctx, '🧰', sx(L.chestX), sy(GY - 55), 100 * k); }
    }
    function drawClamBase(ctx, c, sx, sy, k) { const im = art('dive-clam'); if (im) put(ctx, im, sx(c.x), sy(GY - 30), 80 * k); else { ctx.fillStyle = '#d8a6c8'; ctx.beginPath(); ctx.ellipse(sx(c.x), sy(GY - 20), 60 * k, 22 * k, 0, 0, Math.PI); ctx.fill(); } }
    function drawClamTop(ctx, c, sx, sy, k) { // the lid swings up to show the acorn inside
      ctx.save(); ctx.translate(sx(c.x - 55), sy(GY - 30)); ctx.rotate(-c.open * 1.1);
      ctx.fillStyle = '#e8b8d8'; ctx.strokeStyle = '#b07aa0'; ctx.lineWidth = 3 * k; ctx.beginPath(); ctx.ellipse(55 * k, 0, 60 * k, 26 * k, 0, Math.PI, 0); ctx.fill(); ctx.stroke();
      for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.moveTo(55 * k, 0); ctx.lineTo((55 + Math.cos(Math.PI + i * Math.PI / 5) * 58) * k, Math.sin(Math.PI + i * Math.PI / 5) * 24 * k); ctx.stroke(); }
      ctx.restore();
    }
    function drawBoat(ctx, k, sx, sy, x, kids) {
      if (x < cam - 400 || x > cam + viewW() + 400) return;
      const im = art('dive-boat'), bob = Math.sin(d.t * 1.5 + x) * 5, by = SURF + 8 + bob;
      if (kids) drawKids(ctx, k, sx, sy, x - 40, by - 30, 0.8); else drawBunny(ctx, k, sx, sy, x, by - 30, 0.75);
      if (im) { const bw = 330 * k, bh = bw * im.height / im.width; ctx.drawImage(im, sx(x) - bw / 2, sy(by) - bh * 0.62, bw, bh); }
      else emojiAt(ctx, '🚤', sx(x), sy(by - 20), 120 * k);
    }
    function drawSeaThings(ctx, k, sx, sy, vis) {
      for (const c of crabs) {
        if (!vis(c.x) || (c.dead && c.squash > 0.6)) continue;
        const im = art('dive-crab'); ctx.save(); ctx.translate(sx(c.x), sy(GY - 5));
        if (c.dead) { const q = c.squash / 0.6; ctx.globalAlpha = 1 - q; ctx.scale(1 + q * 0.5, 0.4); } else ctx.rotate(Math.sin(c.ph * 10) * 0.06);
        if (im) { const hh = 80 * k, ww = hh * im.width / im.height; ctx.drawImage(im, -ww / 2, -hh, ww, hh); } else emojiAt(ctx, '🦀', 0, -35 * k, 70 * k);
        ctx.restore();
      }
      for (const j of jellies) if (vis(j.x)) { const im = art('dive-jelly'), sq = 1 + Math.sin(d.t * 4 + j.ph) * 0.06; ctx.save(); ctx.translate(sx(j.x), sy(j.y)); ctx.scale(1 / sq, sq); if (im) put(ctx, im, 0, 0, 190 * k); else emojiAt(ctx, '🪼', 0, 0, 110 * k); ctx.restore(); }
      for (const p of puffers) if (vis(p.x)) { const im = art('dive-puffer'), s = 1 + p.big * 0.7, face = fox.x < p.x ? -1 : 1; if (im) put(ctx, im, sx(p.x), sy(p.y), 80 * s * k, 0, face); else emojiAt(ctx, '🐡', sx(p.x), sy(p.y), 70 * s * k); }
      for (const s of sharks) if (vis(s.x, 400)) { const im = art('dive-shark'); if (im) put(ctx, im, sx(s.x), sy(s.y), 150 * k, 0, s.dir > 0 ? 1 : -1); else emojiAt(ctx, '🦈', sx(s.x), sy(s.y), 130 * k); }
    }
    function drawBubble(ctx, x, y, r) { ctx.save(); ctx.strokeStyle = 'rgba(235,250,255,0.9)'; ctx.lineWidth = Math.max(1.5, r * 0.12); ctx.fillStyle = 'rgba(200,240,255,0.25)'; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.arc(x - r * 0.35, y - r * 0.35, r * 0.22, 0, TAU); ctx.fill(); ctx.restore(); }
    function drawAir(ctx, k, sx, sy) { // a ring of bubbles over his head: how much air is left
      const f = clamp(fox.air / AIR_MAX, 0, 1); if (f > 0.98) return;
      const x = sx(fox.x), y = sy(fox.y - 95), r = 22 * k;
      ctx.save(); ctx.lineWidth = 7 * k; ctx.strokeStyle = 'rgba(0,40,70,0.35)'; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
      ctx.strokeStyle = f < 0.3 ? (Math.sin(d.t * 12) > 0 ? '#ff6a5a' : '#ffd0c8') : '#bff0ff'; ctx.beginPath(); ctx.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + f * TAU); ctx.stroke();
      emojiAt(ctx, '🫧', x, y, 22 * k); ctx.restore();
    }
    // the family
    function drawKids(ctx, k, sx, sy, x, y, s = 1) {
      if (x < cam - 300 || x > cam + viewW() + 300) return;
      const ims = [art('kit-mimi-side'), art('kit-sussie-side')];
      ims.forEach((im, i) => { const hop = Math.abs(Math.sin(d.t * 4 + i)) * 8, xx = sx(x + i * 80 * s), yy = sy(y - hop); if (im) { const hh = 112 * s * k, ww = hh * im.width / im.height; ctx.drawImage(im, xx - ww / 2, yy - hh, ww, hh); } else emojiAt(ctx, '🦊', xx, yy - 40 * k, 60 * k); });
    }
    function drawBunny(ctx, k, sx, sy, x, y, s = 1) {
      if (x < cam - 300 || x > cam + viewW() + 300) return;
      const b = art('bunny-side'), yy = sy(y - (checkpointHit ? Math.abs(Math.sin(d.t * 3)) * 6 : 0));
      if (b) { ctx.save(); ctx.translate(sx(x), yy); ctx.scale(-1, 1); const hh = 165 * s * k, ww = hh * b.width / b.height; ctx.drawImage(b, -ww / 2, -hh, ww, hh); ctx.restore(); } else emojiAt(ctx, '🐰', sx(x), yy - 60 * k, 90 * k);
      if (checkpointHit) emojiAt(ctx, '❤️', sx(x), sy(y - 165 * s - 25 - Math.abs(Math.sin(d.t * 3)) * 8), 30 * k);
    }
    function drawBoss(ctx, k, sx, sy) {
      const B = boss; if (B.state === 'beaten' && B.beaten > (FLY ? 3 : 2)) return;
      if (B.x < cam - 500 || B.x > cam + viewW() + 500) return;
      ctx.save(); if (B.state === 'beaten') ctx.globalAlpha = clamp(1 - B.beaten / (FLY ? 3 : 2), 0, 1);
      if (B.inv > 0 && Math.floor(B.inv * 14) % 2) ctx.globalAlpha *= 0.45;
      if (FLY) {
        const im = art(L.boss.art), rider = art(B.hp < 3 ? L.boss.angry : L.boss.rider) || art('carrot-sgt1'), sq = B.state === 'beaten' ? Math.min(0.5, B.beaten * 0.25) : 0;
        ctx.strokeStyle = '#6a5a4a'; ctx.lineWidth = 2.5 * k; ctx.beginPath(); ctx.moveTo(sx(B.x), sy(B.y + 150)); ctx.lineTo(sx(prize.state === 'held' ? prize.x : B.x), sy(prize.state === 'held' ? prize.y - 30 : B.y + 170)); ctx.stroke();
        ctx.save(); ctx.translate(sx(B.x), sy(B.y - 40)); ctx.scale(1 + sq * 0.3, 1 - sq); ctx.rotate(B.state === 'beaten' ? Math.sin(B.beaten * 6) * 0.2 : Math.sin(d.t * 0.8) * 0.04);
        if (im) put(ctx, im, 0, 50 * k, 380 * k); else emojiAt(ctx, '🎈', 0, 0, 280 * k);
        if (!im) { /* the pixel look: no felt balloon, so hang a basket under the emoji and put the sergeant in it */
          ctx.strokeStyle = '#6a5a4a'; ctx.lineWidth = 2 * k; ctx.beginPath(); ctx.moveTo(-60 * k, 95 * k); ctx.lineTo(-42 * k, 165 * k); ctx.moveTo(60 * k, 95 * k); ctx.lineTo(42 * k, 165 * k); ctx.stroke();
          ctx.save(); ctx.rotate(B.state === 'beaten' ? Math.sin(B.beaten * 9) * 0.3 : Math.sin(d.t * 3) * 0.08); emojiAt(ctx, '🥕', 0, 140 * k, 80 * k); ctx.restore();
          if (B.state === 'beaten') emojiAt(ctx, '💫', 0, 90 * k, 40 * k);
          ctx.fillStyle = '#a0682f'; ctx.fillRect(-46 * k, 162 * k, 92 * k, 46 * k); ctx.fillStyle = '#7a4a1e'; for (let i = 0; i < 3; i++) ctx.fillRect(-46 * k, (170 + i * 13) * k, 92 * k, 4 * k); ctx.fillStyle = '#c98a4a'; ctx.fillRect(-50 * k, 158 * k, 100 * k, 8 * k);
        } else if (rider) { /* the sergeant stands in the basket (beaten, he sinks away in it, dizzy): draw him, then the basket's front again over his legs */
          put(ctx, rider, 0, 188 * k, 124 * k, B.state === 'beaten' ? Math.sin(B.beaten * 9) * 0.3 : Math.sin(d.t * 3) * 0.08);
          if (B.state === 'beaten') emojiAt(ctx, '💫', 0, 110 * k, 40 * k);
          if (im) { const hh = 380 * k, ww = hh * im.width / im.height, top = 50 * k - hh / 2, cut = 0.905; ctx.drawImage(im, 0, im.height * cut, im.width, im.height * (1 - cut), -ww / 2, top + hh * cut, ww, hh * (1 - cut)); }
        }
        ctx.restore();
        for (let i = 0; i < 3 - B.hp; i++) { ctx.fillStyle = '#c98a4a'; ctx.save(); ctx.translate(sx(B.x - 50 + i * 50), sy(B.y - 170 + (i % 2) * 20)); ctx.rotate(0.3 * (i - 1)); ctx.fillRect(-16 * k, -10 * k, 32 * k, 20 * k); ctx.restore(); } // patches where the acorns hit
        if (B.state === 'fight') emojiAt(ctx, '❤️'.repeat(B.hp), sx(B.x), sy(B.y - 270), 26 * k);
      } else {
        const im = art(L.boss.art), shake = B.mode === 'warn' ? Math.sin(d.t * 60) * 5 : 0, rot = B.state === 'beaten' ? B.beaten * 6 : Math.sin(d.t * 3) * 0.12;
        if (im) put(ctx, im, sx(B.x + shake), sy(B.y), 170 * k, rot, B.dir > 0 ? 1 : -1); else emojiAt(ctx, '🏴‍☠️', sx(B.x + shake), sy(B.y), 120 * k);
        if (B.mode === 'warn') emojiAt(ctx, '❗', sx(B.x), sy(B.y - 120), 40 * k);
        if (B.state === 'fight') emojiAt(ctx, '❤️'.repeat(B.hp), sx(B.x), sy(B.y - 110 - (B.mode === 'warn' ? 40 : 0)), 26 * k);
      }
      ctx.restore();
    }
    function drawPrize(ctx, k, sx, sy) {
      const P = L.prize, im = art(P.art); let x = prize.x, y = prize.y;
      if (prize.state === 'held' && !FLY) return; // inside the chest
      if (prize.state === 'hug') { x = fox.x + (FLY ? -10 : 40 * fox.face); y = fox.y + (FLY ? 55 : -60); }
      if (FLY && prize.state === 'free') { // tied to three balloons as it floats down
        ['prop-balloon-red', 'prop-balloon-blue', 'prop-balloon-purple'].forEach((n, i) => { const bx = x + (i - 1) * 45, by = y - 140 + Math.abs(i - 1) * 15, bi = art(n); ctx.strokeStyle = '#6a5a4a'; ctx.lineWidth = 2 * k; ctx.beginPath(); ctx.moveTo(sx(x), sy(y - 25)); ctx.lineTo(sx(bx), sy(by + 40)); ctx.stroke(); if (bi) put(ctx, bi, sx(bx), sy(by), 85 * k); else emojiAt(ctx, '🎈', sx(bx), sy(by), 70 * k); });
      }
      if (im) put(ctx, im, sx(x), sy(y), P.h * k, Math.sin(d.t * 2) * 0.08); else emojiAt(ctx, P.emoji, sx(x), sy(y), P.h * 0.9 * k);
    }
    let pxPlane = null;
    function drawFox(ctx, k, sx, sy) {
      if (fox.inv > 0 && d.phase === 'play' && Math.floor(fox.inv * 12) % 2) return;
      const x = sx(fox.x), y = sy(fox.y);
      ctx.save(); ctx.translate(x, y);
      if (FLY) {
        ctx.rotate(fox.pitch); if (fox.face < 0 && d.phase === 'play') ctx.scale(-1, 1);
        const im = art('plane');
        if (im) { const ww = 240 * k, hh = ww * im.height / im.width; ctx.drawImage(im, -ww / 2, -hh * 0.55, ww, hh); }
        else if (window.Sprites && window.Sprites.drawPlane) { /* the pixel look: the same pixel plane with Captain Timmy as the plane mission (the ✈️ emoji always looked like it was climbing) */
          if (!pxPlane) { pxPlane = document.createElement('canvas'); pxPlane.width = 72; pxPlane.height = 39; }
          const g = pxPlane.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 72, 39); g.setTransform(1, 0, 0, 1, 1, 1);
          window.Sprites.drawPlane(g, { frame: Math.floor(d.t * 10) % 4, spin: d.t * 30, gear: false, pilot: true, happy: d.phase === 'win' });
          g.setTransform(1, 0, 0, 1, 0, 0); if (window.Sprites.outline) window.Sprites.outline(g, 72, 39);
          const ww = 230 * k, hh = ww * 39 / 72; ctx.imageSmoothingEnabled = false; ctx.drawImage(pxPlane, -ww / 2, -hh * 0.6, ww, hh); ctx.imageSmoothingEnabled = true;
        } else { ctx.rotate(Math.PI / 4); emojiAt(ctx, '✈️', 0, 0, 120 * k); }
      } else {
        const moving = Math.hypot(fox.vx, fox.vy) > 50 || d.phase === 'win';
        const name = moving ? 'dive-swim' + (1 + Math.floor(fox.swimT * 4) % 4) : 'dive-glide', im = art(name) || art('dive-swim1');
        ctx.scale(fox.face, 1); ctx.rotate(clamp(fox.vy / 900, -0.5, 0.5) * (moving ? 1 : 0.4));
        if (im) { const hh = (name === 'dive-glide' ? 150 : 128) * k, ww = hh * im.width / im.height; ctx.drawImage(im, -ww / 2, -hh / 2, ww, hh); }
        else { emojiAt(ctx, '🦊', 10 * k, 0, 80 * k); emojiAt(ctx, '🤿', 30 * k, -10 * k, 40 * k); }
      }
      ctx.restore();
    }

    // ---------------------------------------------------------------- what the app shows
    d.fox = fox;
    d.state = () => ({ hearts, stars: stars.filter((s) => s.got).length, starsTotal: stars.length, acorns: acorns.map((a) => a.got), boss: boss.state, bossHp: boss.hp, check: checkpointHit, time: d.t, phase: d.phase, air: FLY ? null : fox.air, airMax: AIR_MAX });
    d.foxScreen = () => [(fox.x - cam) * u(), (fox.y - (FLY ? 70 : 90)) * u()];
    d.footScreen = () => (fox.y + (FLY ? 55 : 70)) * u();
    d.level = L; d.world = { stars, acorns, boss, teddy: prize, prize, storms, carriers, bombers, bombs, crabs, jellies, puffers, sharks, clams, bubbles, vents, winds, get cam() { return cam; } };
    say(pick(L.lines.start), 3.5);
    return d;
  }

  M.LEVELS[3] = LEVEL3; M.LEVELS[4] = LEVEL4;
  const base = M.create;
  M.create = (env, n = 1) => (M.LEVELS[n] && M.LEVELS[n].mode ? create(env, n) : base(env, n));
})();
