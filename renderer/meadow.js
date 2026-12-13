// 🏃 Carrot Meadow: Timmy's own side-scrolling platform level. The whole screen becomes a felt meadow.
// Level 1, "The Teddy Rescue": the carrot gang's sergeant snatched the twins' teddy. Timmy runs and jumps
// across the meadow (one-way platforms, pits, a bouncy mushroom, drifting wool clouds), stomps the carrots,
// collects felt stars, finds three secret golden acorns (one behind a bush, one high up off a mushroom bounce,
// one above the wool clouds: each gives off a little sparkle now and then as a hint), passes Chili Pepper at the
// halfway checkpoint, and takes the teddy back from the sergeant at the end.
// The felt look uses the run-*.png pictures plus the walk, carrot, family and prop pictures of the art pack;
// without them everything is drawn with simple shapes and emoji, so the level works with either look.
(() => {
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, rand = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];

  // world units: the level is laid out for a 900 px high screen and scaled to the real one
  const GY = 790;                     // the top of the ground
  const FH = 175;                     // Timmy's height
  // heights: a full jump is about 1.5 Timmys; mushroom and stomp bounces keep the heights the level was built for
  const HOP_RUN = 230, RUN = 580, ACC = 6000, AIR_ACC = 3900, FRICTION = 5200, GRAV = 5100, JUMP = 1560, CUT = 600, MUSH = 2370, STOMP = 1130;
  const BGRAV = 2700;                 // the boss, the teddy and the victory hops keep their own floatier gravity
  const INV = 1.5;
  const HANG = { 'timmy-hang-0': [0.379, 0.122], 'timmy-hang-1': [0.392, 0.123] }; // where his paw is in the hanging poses
  // jump feel (the platformer skill's targets): physics runs on a fixed 120 Hz tick so the jump is the same on every
  // screen; grace windows are counted in whole ticks; falling is heavier than rising; a little hang at the top of the
  // jump while the button is held; fall speed capped so he can never pass through a platform in one tick
  const TICK = 1 / 120, COYOTE_T = Math.round(0.1 / TICK), BUFFER_T = Math.round(0.12 / TICK), NEVER = -1e9;
  const FALL_MULT = 1.7, APEX_V = 470, APEX_HANG = 0.55, MAX_FALL = 1500;
  const GLIDE_G = 0.35, GLIDE_FALL = 140, LIFT_V = -480, PUFF_T = 2.5; // a puff floats him for 2.5 s (the updraft is free) // floating on a dandelion puff, and the updraft

  // ---------------------------------------------------------------- level 1
  const LEVEL1 = {
    n: 1, name: 'The Teddy Rescue', place: 'Carrot Meadow', end: 9700, bossX: 8950, bg: 'run-meadow',
    prize: { art: 'prop-teddy', emoji: '🧸', h: 70, name: 'teddy' },
    boss: { calm: 'carrot-sgt1', angry: 'carrot-sgt-angry' },
    lines: {
      start: ['Sergeant Carrot took the twins\' teddy! Let\'s get it back!', 'Hold on, girls! I\'ll bring your teddy home!'],
      check: ['Chili Pepper! A hug for luck! ❤️', 'My love! I\'ll be back with the teddy! ❤️'],
      boss: 'There he is! Give back the teddy, Sergeant Carrot!', drop: 'He dropped the teddy! Grab it!',
      win: ['Got it! Teddy\'s safe! 🧸', 'Teddy, you\'re coming home! 🧸']
    },
    ground: [[-300, 1500], [1700, 2700], [2950, 3700], [4300, 5300], [5500, 6500], [7400, 10000]],
    islands: [{ x: 2000, y: 600, w: 190 }, { x: 2380, y: 480, w: 190 }, { x: 3600, y: 360, w: 170 }, { x: 3870, y: 660, w: 170 }, { x: 4110, y: 580, w: 170 },
      { x: 4860, y: 380, w: 170 }, { x: 5090, y: 250, w: 150 }],
    stumps: [{ x: 820 }, { x: 6250 }],
    clouds: [{ x0: 6600, x1: 6880, y: 690, w: 200, sp: 0.55 }, { x: 7070, y0: 460, y1: 700, w: 190, sp: 0.45, vert: true }, { x0: 7180, x1: 7300, y: 610, w: 170, sp: 0.8, ph: 1.5 }],
    mushrooms: [{ x: 3400 }, { x: 4700 }],
    carrots: [[950, 1300], [1850, 2150], [2300, 2520], [3000, 3300], [4400, 4640], [4940, 5110], [5900, 6320], [7500, 7900]], /* each patrol stops well short of the next pit: a stomp with → held lands safe */
    acorns: [{ x: 1300, y: GY - 55, bush: true }, { x: 5090, y: 150 }, { x: 7070, y: 250 }],
    check: 5680,                       // Chili Pepper waits here
    heart: { x: 8000, y: GY - 120 },   // a quiet breather before the boss: a spare heart
    arena: [8150, 9300],               // the sergeant guards the teddy here
    flag: 9450,
    stars: () => starArcs((line, arc) => { // the felt stars: little arcs and lines that show the way
    line(560, 760, GY - 60, 4); arc(1470, 1730, GY - 120, 5, 150); line(1870, 2130, GY - 60, 4);
    line(1940, 2060, 600 - 60, 2); line(2320, 2440, 480 - 60, 2); arc(2690, 2960, GY - 120, 5, 160);
    line(3040, 3260, GY - 60, 4); arc(3340, 3460, GY - 200, 3, 260); line(3560, 3640, 360 - 60, 2);
    arc(3800, 4180, 520, 6, 120); line(4400, 4620, GY - 60, 4); line(4820, 4900, 380 - 60, 2);
    arc(5280, 5520, GY - 120, 4, 150); line(5800, 6150, GY - 60, 5); arc(6560, 6900, 600, 5, 80);
    line(7180, 7300, 540, 2); line(7550, 7850, GY - 60, 5); line(8000, 8100, GY - 60, 2);
    })
  };
  function starArcs(lay) {
    const s = [], line = (x0, x1, y, n) => { for (let i = 0; i < n; i++) s.push({ x: lerp(x0, x1, n > 1 ? i / (n - 1) : 0.5), y }); };
    const arc = (x0, x1, y, n, hh) => { for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) : 0.5; s.push({ x: lerp(x0, x1, t), y: y - Math.sin(t * Math.PI) * hh }); } };
    lay(line, arc); return s;
  }
  // ---------------------------------------------------------------- level 2
  // Dandelion Hill, "The Runaway Kite": the wind carried the twins' kite up the hill and Sergeant Carrot grabbed it.
  // New here: dandelion plants (touch one to pick its puff, hold jump while falling to float down slowly; the puff
  // blows away when he lands from a float) and wind: headwind gusts that come and go (streaks and seeds warn a moment
  // before each one), steady tailwinds over the wide gaps and an updraft that lifts him while he floats. The
  // sergeant now has a leaf fan and blows gusts at Timmy in the final fight.
  const LEVEL2 = {
    n: 2, name: 'The Runaway Kite', place: 'Dandelion Hill', end: 10350, bossX: 9500, bg: 'run-hill', fan: true,
    prize: { art: 'run-kite', emoji: '🪁', h: 120, name: 'kite', floaty: true, heldDy: -150 },
    boss: { calm: 'carrot-sgt2', angry: 'carrot-sgt-angry' },
    lines: {
      start: ['Whoosh! The wind blew the twins\' kite up Dandelion Hill. Let\'s fetch it!', 'Hold on, girls! I\'ll bring your kite back!'],
      check: ['Chili Pepper! It\'s so windy up here! ❤️', 'A windy hug for luck! ❤️'],
      boss: 'Sergeant Carrot! That kite belongs to the twins!', drop: 'The kite is free! Catch it before it blows away!',
      win: ['Got the kite! 🪁 Let\'s fly it together, girls!', 'Kite rescued! 🪁 What a windy adventure!']
    },
    ground: [[-300, 1900], [2300, 3100], [3350, 4300], [5050, 6200], [7800, 10650]],
    islands: [{ x: 3700, y: 600, w: 180 }, { x: 3950, y: 470, w: 170 }, { x: 4650, y: 640, w: 170 }, { x: 4700, y: 230, w: 150 }, { x: 7000, y: 640, w: 190 }],
    stumps: [{ x: 700 }, { x: 5900 }],
    clouds: [{ x0: 6450, x1: 6750, y: 650, w: 200, sp: 0.5 }, { x: 7350, y0: 450, y1: 690, w: 190, sp: 0.5, vert: true }],
    mushrooms: [{ x: 5650 }],
    carrots: [[1250, 1560], [2450, 2900], [3500, 4100], [5700, 5860], [7950, 8450]],
    acorns: [{ x: 4150, y: GY - 55, bush: true }, { x: 4700, y: 130 }, { x: 7350, y: 240 }],
    plants: [{ x: 1820, y: GY }, { x: 4200, y: GY }, { x: 4610, y: 640 }, { x: 6120, y: GY }, { x: 7000, y: 640 }],
    // wind zones: vx pushes sideways (px/s), lift raises a floating Timmy; on/off seconds (on 0 = always blowing)
    winds: [
      { x0: 900, x1: 1500, y0: 300, y1: 820, vx: -300, on: 2.0, off: 2.4, ph: 0 },   // first gust, on safe flat ground
      { x0: 1850, x1: 2350, y0: 0, y1: 1100, vx: 280, on: 0 },                       // a tailwind over the first wide gap
      { x0: 2950, x1: 3400, y0: 300, y1: 1100, vx: -340, on: 1.8, off: 2.6, ph: 1 }, // jump between the gusts
      { x0: 4420, x1: 4980, y0: 80, y1: 1100, lift: 1 },                               // the updraft
      { x0: 6200, x1: 7800, y0: 0, y1: 1100, vx: 200, on: 0 },                        // the long glide
      { x0: 6850, x1: 7150, y0: 0, y1: 1100, vx: -320, on: 1.6, off: 2.6, ph: 0.5 }
    ],
    check: 5250, heart: { x: 8600, y: GY - 120 }, arena: [8750, 9900], flag: 10050,
    stars: () => starArcs((line, arc) => {
      line(500, 650, GY - 60, 3); line(950, 1400, GY - 60, 5); arc(1880, 2320, GY - 140, 6, 180); line(2450, 2850, GY - 60, 4);
      arc(3080, 3420, GY - 120, 4, 150); line(3650, 3750, 540, 2); line(3900, 4000, 410, 2); line(4560, 4700, 580, 3);
      arc(4780, 5060, GY - 160, 4, 120); line(5450, 5550, GY - 60, 2); arc(5600, 5700, GY - 260, 3, 250); line(5800, 6100, GY - 60, 4);
      arc(6250, 6450, 600, 3, 80); line(6950, 7050, 580, 2); arc(7450, 7780, 560, 5, 120); line(8000, 8450, GY - 60, 5); line(8550, 8650, GY - 60, 2);
    })
  };
  const LEVELS = { 1: LEVEL1, 2: LEVEL2 };

  function create(env, n = 1) {
    const L = LEVELS[n] || LEVEL1, LEVEL = L, END = L.end;
    const d = { done: false, t: 0, phase: 'play', won: false, result: null, n: L.n };
    const W = () => env.W(), H = () => env.H(), u = () => H() / 900, viewW = () => W() / u();
    const art = (n) => (env.art && env.art(n)) || null, felt = () => !!art('run-ground');
    const sfx = (k) => { try { env.sfx && env.sfx[k] && env.sfx[k](); } catch {} };
    const say = (t, life = 3) => env.say && env.say(t, life);

    const fox = { x: 330, y: GY, vx: 0, vy: 0, face: 1, ground: true, inv: 0, step: 0, sq: 0, sqv: 0, plat: null, prevY: GY, puff: false, puffT: 0, glided: false, gliding: false };
    const plants = (L.plants || []).map((p) => ({ ...p, t: 0 }));
    const winds = (L.winds || []).map((w) => ({ ...w, active: !w.on, warn: false }));
    const keys = new Set(); let padX = 0, padJump = false, jumpHeld = false, pressLatch = false;
    let tick = 0, lastGround = NEVER, lastPress = NEVER, acc = 0;
    // juice (the game-feel skill): trauma-based shake, hit-stop and a hurt flash; all of it runs on real time
    let trauma = 0, shakeT = 0, hitStop = 0, flash = 0, lookX = 0, focusX = 330, camY = 0;
    const reduceMotion = (() => { try { return !!(env.reduceMotion || matchMedia('(prefers-reduced-motion: reduce)').matches); } catch { return false; } })();
    const heart = { ...LEVEL.heart, got: false };
    const stars = L.stars().map((p) => ({ ...p, got: false }));
    const acorns = LEVEL.acorns.map((a) => ({ ...a, got: false, hint: rand(0, 2) }));
    const carrots = LEVEL.carrots.map(([a, b], i) => ({ x: lerp(a, b, 0.5), a, b, dir: i % 2 ? 1 : -1, alive: true, squash: 0, ph: rand(0, TAU), kind: 'carrot-plain' + (1 + i % 3) }));
    const boss = { x: L.bossX, y: GY, vy: 0, hp: 3, dir: -1, hopT: 2, inv: 0, state: 'wait', ph: 0, beaten: 0, fan: 'none', fanT: 2.5 };
    const teddy = { x: 0, y: 0, vy: 0, vx: 0, state: 'held', ground: false };
    const parts = [], texts = [];
    let hearts = 3, checkpoint = 330, checkpointHit = false, falls = 0, hits = 0, cam = 0, arenaLock = false, celebrateT = 0;
    const mush = LEVEL.mushrooms.map((m) => ({ ...m, squish: 0 }));
    const clouds = LEVEL.clouds.map((c) => ({ ...c, cx: c.vert ? c.x : c.x0, cy: c.vert ? c.y0 : c.y, dx: 0, dy: 0 }));

    // ---------------------------------------------------------------- input
    const JUMP_KEYS = ['Space', 'ArrowUp', 'KeyW', 'KeyZ'];
    // a press is latched until the next physics tick, so a quick tap between two ticks is never lost
    d.key = (code, down) => { if (down) { if (JUMP_KEYS.includes(code) && !keys.has(code)) pressLatch = true; keys.add(code); } else keys.delete(code); };
    d.pad = (x, jump) => { if (jump && !padJump) pressLatch = true; padX = x; padJump = jump; };
    const left = () => keys.has('ArrowLeft') || keys.has('KeyA') || padX < -0.3;
    const right = () => keys.has('ArrowRight') || keys.has('KeyD') || padX > 0.3;
    const jumpKey = () => keys.has('Space') || keys.has('ArrowUp') || keys.has('KeyW') || keys.has('KeyZ') || padJump;

    // ---------------------------------------------------------------- the world
    function surfaces() { // every one-way top Timmy can land on: [x0, x1, top, owner]
      const s = LEVEL.ground.map(([a, b]) => [a, b, GY, null]);
      for (const i of LEVEL.islands) s.push([i.x - i.w / 2, i.x + i.w / 2, i.y, null]);
      for (const st of LEVEL.stumps) s.push([st.x - 48, st.x + 48, GY - 68, null]);
      for (const c of clouds) s.push([c.cx - c.w / 2 + 10, c.cx + c.w / 2 - 10, c.cy, c]);
      return s;
    }
    function burst(x, y, n, colors, sp = 260) { for (let i = 0; i < n; i++) parts.push({ x, y, vx: rand(-sp, sp), vy: rand(-sp * 1.2, -sp * 0.2), life: rand(0.5, 0.9), t: 0, c: pick(colors), r: rand(3, 7) }); }
    function float(x, y, text, color = '#fff6d6') { texts.push({ x, y, text, color, t: 0 }); }
    function feedback(tier) { // one call per event keeps every hit in proportion
      const T = { small: [0.12, 0], medium: [0.32, 0.05], large: [0.75, 0.12] }[tier];
      trauma = Math.min(1, trauma + T[0]); hitStop = Math.max(hitStop, T[1]);
    }
    function hurt(fromX) {
      if (fox.inv > 0 || d.phase !== 'play') return;
      hearts--; hits++; fox.inv = INV; fox.vx = (fox.x < fromX ? -1 : 1) * 420; fox.vy = -850; fox.ground = false; sfx('hurt'); feedback('medium'); flash = 0.35; dropPuff();
      if (hearts <= 0) { say(pick(['Oof! Back to the last checkpoint, then!', 'Whoops! Let me try that again.'])); respawn(); }
      else say(pick(['Ouch! Those carrots are prickly!', 'Hey! No poking!', 'Careful, Timmy…']), 2);
    }
    function respawn() { lastGround = lastPress = NEVER; hearts = 3; fox.x = checkpoint; fox.y = GY - 300; arenaLock = false; backCam(); fox.vx = 0; fox.vy = 0; fox.inv = INV; fox.ground = false; arenaLock = false; if (boss.state === 'fight') { boss.state = 'wait'; boss.x = L.bossX; } }
    function fell() { falls++; hearts--; sfx('hurt'); if (hearts <= 0) { say('Back to the checkpoint! You can do it!'); respawn(); return; } say(pick(['Whoa, that was a long way down!', 'Splat! I\'ll jump sooner next time.']), 2.5); lastGround = lastPress = NEVER; fox.x = lastSafe.x; fox.y = lastSafe.y - 260; fox.vx = 0; fox.vy = 0; fox.inv = INV; backCam(); }
    function backCam() { /* the camera swings back to him at once: otherwise the screen edge would shove him onto the lip of the pit */ focusX = fox.x; lookX = 0; if (!arenaLock) cam = Math.max(0, Math.min(cam, fox.x - viewW() * 0.4)); }
    let lastSafe = { x: 330, y: GY };
    function dropPuff() { if (!fox.puff) return; fox.puff = false; fox.glided = false; for (let k = 0; k < 14; k++) parts.push({ x: fox.x + rand(-30, 30), y: fox.y - FH * 1.2 + rand(-25, 25), vx: rand(60, 220), vy: rand(-120, 20), life: rand(1.2, 2), t: 0, c: '#ffffff', r: 3, seed: true, grav: -20 }); }
    // the wind where (x, y) is: sideways push and whether an updraft lifts him
    function windAt(x, y) {
      let wx = 0, lift = false;
      for (const w of winds) if (w.active && x >= w.x0 && x <= w.x1 && y >= w.y0 && y <= w.y1) { if (w.lift) lift = true; else wx += w.vx; }
      if (L.fan && boss.fan === 'blow' && boss.state === 'fight' && Math.abs(x - boss.x) < 950) wx += Math.sign(x - boss.x) * 600;
      return { wx, lift };
    }

    // ---------------------------------------------------------------- every frame
    d.update = (rdt) => { // real time in, fixed physics ticks out
      rdt = Math.min(rdt, 0.1);
      trauma = Math.max(0, trauma - 1.4 * rdt); shakeT += rdt; flash = Math.max(0, flash - rdt);
      if (hitStop > 0) { hitStop -= rdt; return; } // the frozen pose sells the impact
      acc += rdt; let n = 0;
      while (acc >= TICK && n < 12) { step(TICK); acc -= TICK; n++; }
      if (n === 12) acc = 0;
    };
    function step(dt) {
      tick++; d.t += dt;
      for (const c of clouds) { // the wool clouds drift: whoever stands on one rides along
        const k = (Math.sin(d.t * c.sp + (c.ph || 0)) + 1) / 2, ox = c.cx, oy = c.cy;
        if (c.vert) c.cy = lerp(c.y0, c.y1, k); else c.cx = lerp(c.x0, c.x1, k);
        c.dx = c.cx - ox; c.dy = c.cy - oy;
      }
      if (d.phase === 'play') updateFox(dt); else if (d.phase === 'win') updateWin(dt);
      updateCarrots(dt); updateBoss(dt); updateTeddy(dt);
      for (const m of mush) m.squish = Math.max(0, m.squish - dt * 4);
      for (const p of parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.grav ?? 900) * dt; }
      // the winds come and go; streaks and seeds show where they blow, a few of them a moment before a gust
      const vw0 = viewW();
      for (const w of winds) {
        if (w.on) { const cyc = w.on + w.off, tt = (d.t + (w.ph || 0)) % cyc; w.active = tt < w.on; w.warn = !w.active && tt > cyc - 0.9; }
        if (!(w.active || w.warn) || w.x1 < cam - 100 || w.x0 > cam + vw0 + 100) continue;
        const rate = w.active ? 34 : 7;
        if (Math.random() < rate * dt) {
          const x = rand(Math.max(w.x0, cam - 50), Math.min(w.x1, cam + vw0 + 50)), y = rand(Math.max(w.y0, camY + 40), Math.min(w.y1, camY + 860));
          if (w.lift) parts.push({ x, y, vx: rand(-15, 15), vy: rand(-520, -380), life: rand(0.6, 1), t: 0, c: 'rgba(255,255,255,0.75)', r: 3, streak: true, grav: 0 });
          else parts.push({ x, y, vx: w.vx * rand(2, 2.6), vy: rand(-25, 25), life: rand(0.5, 0.8), t: 0, c: 'rgba(255,255,255,0.8)', r: 3, streak: Math.random() < 0.7, seed: true, grav: 0 });
        }
      }
      for (const p of plants) p.t = Math.max(0, p.t - dt);
      for (let i = parts.length - 1; i >= 0; i--) if (parts[i].t > parts[i].life) parts.splice(i, 1);
      for (const tx of texts) { tx.t += dt; tx.y -= 60 * dt; }
      for (let i = texts.length - 1; i >= 0; i--) if (texts[i].t > 1.2) texts.splice(i, 1);
      for (const a of acorns) { a.hint -= dt; if (a.hint <= 0 && !a.got) { a.hint = rand(2.2, 3.6); for (let k = 0; k < 5; k++) parts.push({ x: a.x + rand(-30, 30), y: a.y + rand(-30, 20), vx: rand(-20, 20), vy: rand(-60, -20), life: 0.9, t: 0, c: '#ffe27a', r: 3, spark: true, grav: 0 }); } }
      // the camera (camera-systems skill): a deadzone so small steps don't move it, an eased look-ahead in the
      // running direction (no whip when he turns), smoothing that is the same at any frame rate, and the view
      // clamped to the level; at the arena it stops so the fight stays on screen
      const vw = viewW(), dz = 50, to = fox.x - focusX;
      if (Math.abs(to) > dz) focusX += to - Math.sign(to) * dz;
      lookX += (fox.face * (40 + 110 * Math.min(1, Math.abs(fox.vx) / RUN)) - lookX) * (1 - Math.exp(-dt * 2.5));
      const want = focusX + lookX - vw * 0.4;
      if (fox.x > LEVEL.arena[0] && boss.state !== 'beaten') arenaLock = true;
      const lo = arenaLock ? Math.min(LEVEL.arena[0] - 150, END - vw) : 0, hi = Math.max(lo, END - vw);
      cam = clamp(lerp(cam, want, 1 - Math.exp(-dt * 7)), lo, hi);
      // up and down: only when a big bounce would take his head off the top of the screen
      camY = lerp(camY, Math.min(0, fox.y - FH - 290), 1 - Math.exp(-dt * 9));
    }

    function updateFox(dt) {
      const dir = (right() ? 1 : 0) - (left() ? 1 : 0);
      const acc = fox.ground ? ACC : AIR_ACC;
      if (dir) { fox.vx += dir * acc * dt; fox.face = dir; } else if (fox.ground) { const f = FRICTION * dt; fox.vx = Math.abs(fox.vx) <= f ? 0 : fox.vx - Math.sign(fox.vx) * f; }
      const run = fox.hop && !fox.ground ? HOP_RUN : RUN; /* a carrot bounce goes mostly up: holding → never flings him into the pit after it */
      fox.vx = clamp(fox.vx, -run, run);
      // the jump core: buffer, coyote time, variable height, all counted in whole ticks
      const jk = jumpKey(), pressed = pressLatch || (jk && !jumpHeld); pressLatch = false;
      if (pressed) lastPress = tick;
      if (!jk && jumpHeld && fox.vy < -CUT) fox.vy = -CUT; // let go early: a little hop
      jumpHeld = jk;
      if (fox.ground) lastGround = tick; // only set by a real landing (falling or standing), never while rising
      if (tick - lastPress <= BUFFER_T && tick - lastGround <= COYOTE_T) {
        fox.vy = jk ? -JUMP : -CUT; // a buffered press already let go comes out as the little hop
        lastPress = lastGround = NEVER; fox.ground = false; fox.plat = null;
        fox.sq = -0.14; fox.sqv = 0; // stretch up as he leaves the ground
        sfx('jump'); burst(fox.x, fox.y, 6, ['#e9f5c8', '#b8d98a'], 120);
      }
      // riding a wool cloud
      if (fox.ground && fox.plat) { fox.x += fox.plat.dx; fox.y += fox.plat.dy; }
      fox.prevY = fox.y;
      const W0 = windAt(fox.x, fox.y - FH * 0.5);
      // floating on a dandelion puff: hold jump on the way down (or in an updraft) and he drifts
      fox.gliding = fox.puff && !fox.ground && jk && (fox.vy > 0 || fox.gliding || W0.lift);
      if (fox.gliding) {
        fox.glided = true;
        if (W0.lift) { fox.vy += (LIFT_V - fox.vy) * (1 - Math.exp(-dt * 3)); if (!d.saidLift) { d.saidLift = true; say('Wheee! The wind lifts me up!', 2.5); } }
        else {
          const overGround = LEVEL.ground.some(([a, b]) => fox.x > a + 60 && fox.x < b - 60); /* over safe ground the puff settles him down: no drifting past it into the next gap */
          fox.vy = Math.min(fox.vy + GRAV * GLIDE_G * dt * (overGround ? 2.5 : 1), overGround ? 430 : GLIDE_FALL);
          fox.puffT -= dt; // the seeds blow off as he floats
          if (Math.random() < dt * 9) parts.push({ x: fox.x + rand(-20, 20), y: fox.y - FH * 1.45, vx: rand(-160, -40) * fox.face, vy: rand(-80, 0), life: rand(0.9, 1.4), t: 0, c: '#ffffff', r: 2.5, seed: true, grav: -10 });
          if (fox.puffT <= 0) { dropPuff(); fox.gliding = false; say(pick(['Oops, all the seeds blew away!', 'No more seeds! Down I go!']), 2); }
        }
      } else {
        let g = fox.vy > 0 ? GRAV * FALL_MULT : GRAV; // heavier on the way down: snappy, not floaty
        if (jk && Math.abs(fox.vy) < APEX_V) g *= APEX_HANG; // a moment of hang at the top
        fox.vy = Math.min(fox.vy + g * dt, MAX_FALL);
      }
      if (W0.wx && !fox.inWind && !d.saidWind && Math.sign(W0.wx) !== fox.face && d.phase === 'play' && boss.state !== 'fight') { d.saidWind = true; say('Whoa, what a gust! Wait for it to calm down.', 2.8); }
      fox.inWind = !!W0.wx;
      fox.x += (fox.vx + W0.wx * (fox.ground ? (dir ? 0.55 : 0) : 1)) * dt; fox.y += fox.vy * dt; // standing still he plants his feet
      fox.x = clamp(fox.x, Math.max(30, cam + 30), boss.state === 'beaten' ? END - 60 : LEVEL.arena[1]);
      // landing on a top
      const was = fox.ground, impact = fox.vy; fox.ground = false;
      if (fox.vy >= 0) {
        for (const [a, b, top, owner] of surfaces()) {
          if (fox.x < a - 22 || fox.x > b + 22) continue;
          if (fox.prevY <= top + 2 + (owner ? Math.abs(owner.dy) + 2 : 0) && fox.y >= top) { fox.y = top; fox.vy = 0; fox.ground = true; fox.plat = owner; fox.hop = false; break; }
        }
        for (const m of mush) { // the mushroom cap throws him high
          const top = GY - 122;
          if (Math.abs(fox.x - m.x) < 62 && fox.prevY <= top + 4 && fox.y >= top) { fox.y = top; fox.vy = -(jumpKey() ? MUSH * 1.06 : MUSH); fox.ground = false; m.squish = 1; sfx('boing'); feedback('small'); fox.sq = -0.18; fox.sqv = 0; burst(m.x, top, 10, ['#ff5a4a', '#ffffff'], 200); if (!d.saidMush) { d.saidMush = true; say('Boing! What a bouncy mushroom!', 2.5); } break; }
        }
      }
      if (fox.ground && fox.glided) { dropPuff(); sfx('pop'); } // a float ends when he lands: the seeds blow away
      if (fox.ground && !was && impact > 200) { // squash on landing, as hard as he came down
        fox.sq = clamp(impact / 6000, 0.05, 0.24); fox.sqv = 0;
        burst(fox.x, fox.y, Math.round(3 + impact / 300), ['#e9f5c8', '#c9a67a'], 60 + impact / 12);
        if (impact > 1350) feedback('small');
      }
      // squash and stretch spring back with a little overshoot
      fox.sqv += (-340 * fox.sq - 17 * fox.sqv) * dt; fox.sq += fox.sqv * dt;
      if (fox.ground && !fox.plat) { /* come back well inside the ledge he stood on, never on its lip: a child still holding → would walk straight off again */
        const sf = surfaces().find(([a, b, top, o]) => !o && Math.abs(top - fox.y) < 3 && fox.x >= a - 24 && fox.x <= b + 24); /* he may stand a little past the lip */
        if (sf) lastSafe = { x: sf[1] - sf[0] < 460 ? (sf[0] + sf[1]) / 2 : clamp(fox.x, sf[0] + 230, sf[1] - 230), y: fox.y }; }
      if (fox.ground && fox.plat) lastSafe = { x: fox.plat.cx, y: fox.plat.cy };
      fox.inv = Math.max(0, fox.inv - dt);
      fox.step += Math.abs(fox.vx) * dt;
      if (fox.y > 1050) fell();
      // things to pick up
      for (const s of stars) if (!s.got && Math.abs(s.x - fox.x) < 48 && Math.abs(s.y - (fox.y - FH * 0.45)) < 85) { s.got = true; sfx('coin'); burst(s.x, s.y, 5, ['#ffe27a', '#fff6d0'], 120); }
      for (const [i, a] of acorns.entries()) if (!a.got && Math.abs(a.x - fox.x) < 55 && Math.abs(a.y - (fox.y - FH * 0.45)) < 95) {
        a.got = true; sfx('powerup'); feedback('small'); burst(a.x, a.y, 18, ['#ffd24a', '#fff2a8', '#ffffff'], 240); float(a.x, a.y - 40, `🌰 ${acorns.filter((q) => q.got).length}/3`, '#ffe27a');
        say(pick(['A secret golden acorn! 🌰', 'Ooh, shiny! A golden acorn!', 'Found one! The twins will love this. 🌰']), 2.8);
        env.onAcorn && env.onAcorn(i);
      }
      // dandelions: touch one to pick its puff; it grows back
      if (!fox.puff) for (const p of plants) if (p.t <= 0 && Math.abs(p.x - fox.x) < 55 && fox.y > p.y - 230 && fox.y - FH < p.y) {
        fox.puff = true; fox.glided = false; fox.puffT = PUFF_T; p.t = 4; sfx('powerup'); burst(p.x, p.y - 140, 8, ['#ffffff', '#f4f4e8'], 90);
        if (!d.saidPuff) { d.saidPuff = true; say('A dandelion puff! Hold jump while I fall to float.', 3.2); }
        break;
      }
      // the breather before the boss: a spare heart
      if (!heart.got && Math.abs(heart.x - fox.x) < 60 && Math.abs(heart.y - (fox.y - FH * 0.45)) < 100) {
        heart.got = true; hearts = Math.min(3, hearts + 1); sfx('bell'); burst(heart.x, heart.y, 14, ['#ff5a7a', '#ffd6e6', '#ffffff'], 200);
        float(heart.x, heart.y - 40, '+❤️', '#ffd6e6'); say(pick(['A heart from Chili Pepper! Deep breath… here we go.', 'Full of love and ready! Sergeant Carrot, here I come!']), 3);
      }
      // Chili Pepper's checkpoint
      if (!checkpointHit && fox.x > LEVEL.check + 40) { checkpointHit = true; checkpoint = LEVEL.check; hearts = 3; sfx('bell'); burst(LEVEL.check + 150, GY - 140, 16, ['#ff9ec0', '#ffffff', '#ffd6e6'], 200); say(pick(L.lines.check), 3.2); env.onCheck && env.onCheck(); }
      if (arenaLock && boss.state === 'wait') { boss.state = 'fight'; checkpoint = Math.max(checkpoint, LEVEL.arena[0] - 250); /* out of hearts in the fight: try the boss again, not the whole second half */ boss.hopT = 1.2; say(L.lines.boss, 3); }
      // the teddy: home free
      if (teddy.state === 'free' && Math.abs(teddy.x - fox.x) < 70 && Math.abs(teddy.y - (L.prize.floaty ? fox.y - FH * 0.5 : fox.y)) < (L.prize.floaty ? 140 : 120)) win();
    }

    function updateCarrots(dt) {
      for (const c of carrots) {
        c.ph += dt; if (!c.alive) { c.squash += dt; continue; }
        c.x += c.dir * 95 * dt; if (c.x < c.a) { c.x = c.a; c.dir = 1; } if (c.x > c.b) { c.x = c.b; c.dir = -1; }
        if (d.phase !== 'play') continue;
        const top = GY - 118;
        if (Math.abs(c.x - fox.x) < 52 && fox.y > top - 6 && fox.y - FH * 0.8 < GY) {
          if (fox.vy > 60 && fox.prevY <= top + 40) { c.alive = false; fox.hop = true; c.squash = 0; fox.vy = -(jumpKey() ? STOMP * 1.25 : STOMP); fox.y = top; sfx('pop'); burst(c.x, top + 30, 12, ['#ff8a2a', '#5f9a3a', '#ffd08a'], 220); float(c.x, top - 20, '+1 🥕'); feedback('medium'); fox.sq = -0.12; fox.sqv = 0; if (!d.saidStomp) { d.saidStomp = true; say('Stomp! Jump on the carrots from above!', 2.5); } }
          else hurt(c.x);
        }
      }
    }
    function updateBoss(dt) {
      const B = boss; B.ph += dt; B.inv = Math.max(0, B.inv - dt);
      if (B.state === 'beaten') { B.beaten += dt; return; }
      if (B.state !== 'fight') return;
      const angry = B.hp < 3, sp = angry ? (B.hp === 1 ? 300 : 230) : 160;
      if (L.fan) { // the leaf fan: he stops, breathes in (the warning), then blows Timmy back
        B.fanT -= dt;
        if (B.fan === 'none' && B.fanT <= 0 && B.y >= GY) { B.fan = 'inhale'; B.fanT = 0.9; B.dir = fox.x < B.x ? -1 : 1; }
        else if (B.fan === 'inhale' && B.fanT <= 0) { B.fan = 'blow'; B.fanT = angry ? 1.7 : 1.4; sfx('hop'); if (!d.saidFan) { d.saidFan = true; say('He\'s blowing me away! Jump on him when he stops!', 3); } }
        else if (B.fan === 'blow' && B.fanT <= 0) { B.fan = 'none'; B.fanT = angry ? rand(1.8, 2.6) : rand(2.4, 3.2); }
        if (B.fan !== 'none' && Math.random() < dt * (B.fan === 'blow' ? 40 : 14)) {
          const dx = B.fan === 'blow' ? B.dir : -B.dir, x0 = B.x + B.dir * (B.fan === 'blow' ? 70 : 380);
          parts.push({ x: x0, y: B.y - rand(20, 200), vx: dx * rand(700, 900), vy: rand(-30, 30), life: 0.45, t: 0, c: 'rgba(255,255,255,0.85)', r: 3, streak: true, grav: 0 });
        }
      }
      if (B.fan === 'none') B.x += B.dir * sp * dt;
      const [a0, a1] = [LEVEL.arena[0] + 100, LEVEL.arena[1] - 80];
      if (B.x < a0) { B.x = a0; B.dir = 1; } if (B.x > a1) { B.x = a1; B.dir = -1; }
      if (Math.random() < dt * 0.4) B.dir = fox.x < B.x ? -1 : 1; // now and then he turns to face Timmy
      B.hopT -= dt; if (B.hopT <= 0 && B.y >= GY && B.fan === 'none') { B.vy = angry ? -820 : -680; B.hopT = angry ? rand(1.1, 1.8) : rand(1.8, 2.6); }
      B.vy += BGRAV * 0.8 * dt; B.y = Math.min(GY, B.y + B.vy * dt); if (B.y >= GY) { if (B.vy > 300) { sfx('thud'); burst(B.x, GY, 6, ['#c9a67a', '#e9f5c8'], 140); } B.vy = 0; }
      if (d.phase !== 'play') return;
      const top = B.y - 160;
      if (Math.abs(B.x - fox.x) < 62 && fox.y > top - 6 && fox.y - FH * 0.8 < B.y) {
        if (fox.vy > 60 && fox.prevY <= top + 45 && B.inv <= 0) {
          B.hp--; B.inv = 0.9; fox.vy = -(STOMP * 1.2); fox.y = top; sfx('pop'); feedback('large'); float(B.x, top - 30, B.hp > 0 ? 'BONK!' : 'KO! ' + L.prize.emoji, '#ffd24a'); burst(B.x, top + 20, 16, ['#ff8a2a', '#5f9a3a', '#ffd08a'], 260); B.dir = fox.x < B.x ? 1 : -1;
          if (B.hp <= 0) { B.state = 'beaten'; B.beaten = 0; B.fan = 'none'; teddy.state = 'free'; teddy.x = B.x; teddy.y = B.y - 120; teddy.vy = L.prize.floaty ? -320 : -700; teddy.vx = (fox.x < B.x ? 1 : -1) * -160; sfx('fanfare'); say(L.lines.drop, 3); }
          else say(B.hp === 2 ? 'Ha! Two more!' : 'One more stomp!', 1.8);
        } else if (B.inv <= 0) hurt(B.x);
      }
    }
    function updateTeddy(dt) {
      if (teddy.state === 'held') { teddy.x = boss.x + boss.dir * (L.fan ? -52 : 46); teddy.y = boss.y + (L.prize.heldDy ?? -70); /* with the fan in front, the kite is held behind */ return; }
      if (teddy.state === 'free' && !teddy.ground && L.prize.floaty) { // the kite rises on the breeze, then drifts down
        teddy.vy = Math.min(teddy.vy + 420 * dt, 85); teddy.vx *= Math.exp(-dt * 1.5);
        teddy.x = clamp(teddy.x + (teddy.vx + Math.sin(d.t * 1.7) * 60) * dt, LEVEL.arena[0] + 80, LEVEL.arena[1] - 40); teddy.y += teddy.vy * dt;
        if (teddy.y >= GY - 50) { teddy.y = GY - 50; teddy.ground = true; }
        return;
      }
      if (teddy.state === 'free' && !teddy.ground) { teddy.vy += BGRAV * dt; teddy.x += teddy.vx * dt; teddy.y += teddy.vy * dt; if (teddy.y >= GY) { teddy.y = GY; teddy.ground = true; sfx('thud'); } }
    }
    function win() {
      if (d.phase !== 'play') return;
      d.phase = 'win'; teddy.state = 'hug'; celebrateT = 0; fox.vx = 0; fox.puff = fox.gliding = false; sfx('win');
      const got = stars.filter((s) => s.got).length, nA = acorns.filter((a) => a.got).length;
      const st = 1 + (got >= Math.ceil(stars.length * 0.75) ? 1 : 0) + (nA === 3 ? 1 : 0);
      d.result = { stars: st, starsGot: got, starsTotal: stars.length, acorns: acorns.reduce((m, a, i) => m | (a.got ? 1 << i : 0), 0), nAcorns: nA, time: Math.round(d.t * 10) / 10, hits, falls };
      say(pick(L.lines.win), 3);
      for (let k = 0; k < 40; k++) parts.push({ x: fox.x + rand(-200, 200), y: rand(100, 400), vx: rand(-80, 80), vy: rand(-50, 100), life: rand(1.5, 2.5), t: 0, c: pick(['#ff5a4a', '#ffd24a', '#5fb8ff', '#8fe07a', '#ff9ec0']), r: rand(4, 8), confetti: true });
      env.onWin && env.onWin(d.result);
    }
    function updateWin(dt) {
      celebrateT += dt; fox.vy += BGRAV * dt; fox.y += fox.vy * dt; if (fox.y >= GY) { fox.y = GY; fox.vy = celebrateT < 2.6 ? -650 : 0; }
      if (celebrateT > 5.5) d.done = true;
    }

    // ---------------------------------------------------------------- drawing
    d.draw = (ctx) => {
      const k = u(), w = W(), h = H(), sx = (x) => (x - cam) * k, sy = (y) => (y - camY) * k;
      ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      // screen shake: trauma squared, summed sines (smooth, never a buzz); visual only, the world doesn't move
      const sh = reduceMotion ? 0 : trauma * trauma;
      if (sh > 0) { ctx.translate(w / 2, h / 2); ctx.rotate(0.012 * sh * Math.sin(shakeT * 33)); ctx.translate(-w / 2 + 16 * k * sh * Math.sin(shakeT * 51), -h / 2 + 11 * k * sh * Math.sin(shakeT * 69)); }
      // the sky and the far meadow, slowly behind
      const bg = art(L.bg) || art('run-meadow');
      if (bg) { const bh = h, bw = bh * bg.width / bg.height, off = -((cam * k * 0.3) % (bw * 2)); for (let x = off, i = 0; x < w; x += bw, i++) { if (i % 2) { ctx.save(); ctx.translate(x + bw, 0); ctx.scale(-1, 1); ctx.drawImage(bg, 0, 0, bw, bh); ctx.restore(); } else ctx.drawImage(bg, x, 0, bw, bh); } }
      else { const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#9fd3ff'); g.addColorStop(1, '#e8f7d8'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#9cc97a'; for (let i = -1; i < 8; i++) { const x = i * 420 - (cam * k * 0.3) % 420; ctx.beginPath(); ctx.ellipse(x, h * 0.82, 320, 160, 0, 0, TAU); ctx.fill(); } }
      // platforms
      for (const [a, b] of LEVEL.ground) drawGround(ctx, sx(a), sx(b), sy(GY), h, k);
      for (const i of LEVEL.islands) { const im = art('run-island'), iw = i.w * 1.18; if (im) { const hh = iw * k * im.height / im.width; put(ctx, im, sx(i.x), sy(i.y) - hh * 0.14 + hh / 2, hh); /* its grass, 14% down the picture, on the line */ } else { ctx.fillStyle = '#7ab85a'; ctx.fillRect(sx(i.x - i.w / 2), sy(i.y), i.w * k, 18 * k); ctx.fillStyle = '#8a6040'; ctx.beginPath(); ctx.moveTo(sx(i.x - i.w / 2), sy(i.y + 18)); ctx.lineTo(sx(i.x + i.w / 2), sy(i.y + 18)); ctx.lineTo(sx(i.x), sy(i.y + 110)); ctx.fill(); } }
      for (const s of LEVEL.stumps) { const im = art('run-stump'); if (im) bottomPut(ctx, im, sx(s.x), sy(GY + 8), 82 * k); else { ctx.fillStyle = '#8a5a35'; ctx.fillRect(sx(s.x - 48), sy(GY - 68), 96 * k, 68 * k); } }
      for (const c of clouds) { const im = art('cloud-2'); if (im) { const cw = c.w * 1.25, ch = cw * im.height / im.width; ctx.drawImage(im, sx(c.cx) - cw * k / 2, sy(c.cy - ch * 0.28), cw * k, ch * k); } else { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(sx(c.cx), sy(c.cy + 20), c.w * k / 2, 30 * k, 0, 0, TAU); ctx.fill(); } }
      // scenery and the family
      const flagIm = art('run-flag'); if (flagIm) bottomPut(ctx, flagIm, sx(LEVEL.flag), sy(GY + 4), 230 * k, boss.state === 'beaten' ? 1 : 0.55); else emojiAt(ctx, '🏁', sx(LEVEL.flag), sy(GY - 60), 80 * k);
      for (const m of mush) { const im = art('run-mushroom'), sq = Math.sin(m.squish * Math.PI) * 0.18; ctx.save(); ctx.translate(sx(m.x), sy(GY + 6)); ctx.scale(1 + sq, 1 - sq); if (im) ctx.drawImage(im, -64 * k, -130 * k, 128 * k, 130 * k); else emojiAt(ctx, '🍄', 0, -50 * k, 110 * k); ctx.restore(); }
      drawFamily(ctx, sx, sy, k);
      for (const p of plants) drawPlant(ctx, p, sx, sy, k);
      for (const s of stars) if (!s.got) { const im = art('ui-star'), sc = Math.abs(Math.cos(d.t * 2.4 + s.x * 0.01)) * 0.7 + 0.3, sz = 46 * k, y = sy(s.y + Math.sin(d.t * 3 + s.x) * 4); if (im) { ctx.save(); ctx.translate(sx(s.x), y); ctx.scale(sc, 1); ctx.drawImage(im, -sz / 2, -sz / 2, sz, sz * im.height / im.width); ctx.restore(); } else emojiAt(ctx, '⭐', sx(s.x), y, sz); }
      for (const a of acorns) if (!a.got) { const im = art('sky-acorn'), y = sy(a.y + Math.sin(d.t * 2 + a.x) * 5), ah = 62 * k; ctx.save(); const gl = ctx.createRadialGradient(sx(a.x), y, 4, sx(a.x), y, 60 * k); gl.addColorStop(0, 'rgba(255,226,122,0.55)'); gl.addColorStop(1, 'rgba(255,226,122,0)'); ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(sx(a.x), y, 60 * k, 0, TAU); ctx.fill(); ctx.restore(); if (im) put(ctx, im, sx(a.x), y, ah); else emojiAt(ctx, '🌰', sx(a.x), y, ah); }
      if (!heart.got) { const hx = sx(heart.x), hy = sy(heart.y + Math.sin(d.t * 2.5) * 6), hs = (1 + Math.sin(d.t * 6) * 0.08) * 34 * k; ctx.save(); ctx.translate(hx, hy); ctx.scale(hs / 34, hs / 34); ctx.beginPath(); ctx.moveTo(0, 12); ctx.bezierCurveTo(-34, -10, -16, -34, 0, -18); ctx.bezierCurveTo(16, -34, 34, -10, 0, 12); ctx.fillStyle = '#ff5a7a'; ctx.fill(); ctx.setLineDash([3, 3]); ctx.lineWidth = 2; ctx.strokeStyle = '#fff0f4'; ctx.stroke(); ctx.restore(); }
      for (const c of carrots) drawCarrot(ctx, c, sx, sy, k);
      drawBoss(ctx, sx, sy, k);
      drawTeddy(ctx, sx, sy, k);
      drawFox(ctx, sx, sy, k);
      for (const a of acorns) if (a.bush) { const im = art('run-bush'); if (im) bottomPut(ctx, im, sx(a.x), sy(GY + 8), 150 * k); else emojiAt(ctx, '🌳', sx(a.x), sy(GY - 60), 150 * k); } // the bush that hides the first acorn, in front
      for (const p of parts) { const a = 1 - p.t / p.life; ctx.globalAlpha = clamp(a, 0, 1); ctx.fillStyle = p.c; if (p.streak) { ctx.strokeStyle = p.c; ctx.lineWidth = 2.5 * k; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(sx(p.x), sy(p.y)); ctx.lineTo(sx(p.x - p.vx * 0.07), sy(p.y - p.vy * 0.07)); ctx.stroke(); } else if (p.spark) { star4(ctx, sx(p.x), sy(p.y), p.r * k * 2.2); } else if (p.confetti) { ctx.fillRect(sx(p.x), sy(p.y), p.r * k, p.r * k * 0.6); } else { ctx.beginPath(); ctx.arc(sx(p.x), sy(p.y), p.r * k, 0, TAU); ctx.fill(); } }
      ctx.globalAlpha = 1;
      for (const tx of texts) { ctx.globalAlpha = clamp(1.4 - tx.t, 0, 1); ctx.font = `bold ${Math.round(30 * k)}px sans-serif`; ctx.textAlign = 'center'; ctx.lineWidth = 5 * k; ctx.strokeStyle = 'rgba(60,35,20,0.7)'; ctx.strokeText(tx.text, sx(tx.x), sy(tx.y)); ctx.fillStyle = tx.color; ctx.fillText(tx.text, sx(tx.x), sy(tx.y)); }
      ctx.globalAlpha = 1; ctx.textAlign = 'start';
      ctx.restore();
      if (flash > 0 && !reduceMotion) { const g = ctx.createRadialGradient(w / 2, h / 2, h * 0.35, w / 2, h / 2, h * 0.9); g.addColorStop(0, 'rgba(255,60,60,0)'); g.addColorStop(1, `rgba(255,60,60,${(flash / 0.35 * 0.35).toFixed(3)})`); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); }
    };
    function put(ctx, im, cx, cy, hh, rot = 0, sxs = 1) { const ww = hh * im.width / im.height; ctx.save(); ctx.translate(cx, cy); if (rot) ctx.rotate(rot); ctx.scale(sxs, 1); ctx.drawImage(im, -ww / 2, -hh / 2, ww, hh); ctx.restore(); }
    function bottomPut(ctx, im, cx, by, hh, alpha = 1) { const ww = hh * im.width / im.height; ctx.globalAlpha = alpha; ctx.drawImage(im, cx - ww / 2, by - hh, ww, hh); ctx.globalAlpha = 1; }
    function emojiAt(ctx, t, x, y, size) { ctx.font = `${Math.round(size)}px "Apple Color Emoji", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t, x, y); ctx.textAlign = 'start'; ctx.textBaseline = 'alphabetic'; }
    function star4(ctx, x, y, r) { ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rr = i % 2 ? r * 0.3 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); }
    function drawGround(ctx, x0, x1, top, h, k) {
      if (x1 < -50 || x0 > W() + 50) return;
      const im = art('run-ground'), depth = h - GY * k + 40 * k; // a fixed size, so the camera moving up doesn't resize it
      if (!im) { ctx.fillStyle = '#8a6040'; ctx.fillRect(x0, top, x1 - x0, depth); ctx.fillStyle = '#6fb04a'; ctx.fillRect(x0, top - 6 * k, x1 - x0, 26 * k); return; }
      // the felt block: its grass top sits on the line; caps at both ends, the middle repeated
      const s = (depth / 0.72) / im.height, ih = im.height * s, y = top - ih * 0.2, cap = im.width * 0.1;
      const midSrc = [im.width * 0.25, im.width * 0.5], tile = midSrc[1] * s;
      ctx.save(); ctx.beginPath(); ctx.rect(x0, y - 5, x1 - x0, ih + 10); ctx.clip();
      for (let x = x0 + cap * s * 0.6, i = 0; x < x1 - cap * s * 0.6; x += tile - 2, i++) { // every other tile mirrored: the joins then match
        if (i % 2) { ctx.save(); ctx.translate(x + tile, 0); ctx.scale(-1, 1); ctx.drawImage(im, midSrc[0], 0, midSrc[1], im.height, 0, y, tile, ih); ctx.restore(); }
        else ctx.drawImage(im, midSrc[0], 0, midSrc[1], im.height, x, y, tile, ih);
      }
      ctx.restore();
      ctx.drawImage(im, 0, 0, cap, im.height, x0, y, cap * s, ih);
      ctx.drawImage(im, im.width - cap, 0, cap, im.height, x1 - cap * s, y, cap * s, ih);
    }
    function drawCarrot(ctx, c, sx, sy, k) {
      if (!c.alive && c.squash > 0.6) return;
      const im = art(c.kind) || art('carrot-plain1'), hh = 118 * k, x = sx(c.x);
      if (x < -100 || x > W() + 100) return;
      ctx.save(); ctx.translate(x, sy(GY));
      if (!c.alive) { const q = c.squash / 0.6; ctx.globalAlpha = 1 - q; ctx.scale(1 + q * 0.6, 0.35); }
      else ctx.rotate(Math.sin(c.ph * 9) * 0.08);
      if (im) { const ww = hh * im.width / im.height; ctx.scale(c.dir, 1); ctx.drawImage(im, -ww / 2, -hh, ww, hh); } else emojiAt(ctx, '🥕', 0, -hh / 2, hh * 0.8);
      ctx.restore();
    }
    function drawBoss(ctx, sx, sy, k) {
      const B = boss; if (B.state === 'beaten' && B.beaten > 1.2) return;
      const im = art(B.hp < 3 ? L.boss.angry : L.boss.calm) || art('carrot-sgt1'), hh = 170 * k, x = sx(B.x);
      ctx.save(); ctx.translate(x, sy(B.y));
      if (B.state === 'beaten') { ctx.globalAlpha = 1 - B.beaten / 1.2; ctx.rotate(B.beaten * 6); ctx.translate(0, -B.beaten * 200 * k); }
      else ctx.rotate(Math.sin(B.ph * 8) * 0.07);
      if (B.inv > 0 && Math.floor(B.inv * 14) % 2) ctx.globalAlpha = 0.4;
      if (im) { const ww = hh * im.width / im.height; ctx.scale(B.dir, 1); ctx.drawImage(im, -ww / 2, -hh, ww, hh); } else emojiAt(ctx, '🥕', 0, -hh / 2, hh);
      ctx.restore();
      if (L.fan && B.state === 'fight') { // the leaf fan in his hand, shaking as he blows
        const fim = art('run-fan'), fh = 95 * k, rot = B.fan === 'blow' ? Math.sin(d.t * 40) * 0.25 : B.fan === 'inhale' ? -0.5 : 0.2;
        ctx.save(); ctx.translate(sx(B.x + B.dir * 62), sy(B.y - 105)); ctx.scale(B.dir, 1);
        ctx.rotate(rot); if (fim) put(ctx, fim, 0, -fh * 0.42, fh); else emojiAt(ctx, '🍃', 0, -fh * 0.4, fh * 0.8); // held by the handle
        ctx.restore();
        if (B.fan === 'inhale') { ctx.font = `bold ${Math.round(34 * k)}px sans-serif`; ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff'; ctx.fillText('💨', x - B.dir * 10 * k, sy(B.y - 230 - Math.sin(B.fanT * 20) * 6)); ctx.textAlign = 'start'; }
      }
      if (B.state === 'fight') { ctx.font = `bold ${Math.round(26 * k)}px sans-serif`; ctx.textAlign = 'center'; ctx.fillStyle = '#ff5a4a'; ctx.fillText('❤️'.repeat(B.hp), x, sy(B.y - 200)); ctx.textAlign = 'start'; }
    }
    function drawTeddy(ctx, sx, sy, k) {
      if (teddy.state === 'hug') return;
      const P = L.prize, im = art(P.art), hh = P.h * k;
      if (P.floaty) { // the kite sways on the breeze, its tail trailing
        const rot = Math.sin(d.t * 2.2) * 0.18 + (teddy.state === 'held' ? -0.25 * boss.dir : 0);
        if (im) put(ctx, im, sx(teddy.x), sy(teddy.y), hh, rot); else { ctx.save(); ctx.translate(sx(teddy.x), sy(teddy.y)); ctx.rotate(rot); emojiAt(ctx, P.emoji, 0, 0, hh * 0.8); ctx.restore(); }
        return;
      }
      if (im) bottomPut(ctx, im, sx(teddy.x), sy(teddy.y + P.h / 2), hh); else emojiAt(ctx, P.emoji, sx(teddy.x), sy(teddy.y), hh);
    }
    function puffAt(ctx, cx, cy, r) { // a dandelion clock: the felt picture, or a soft white ball of seeds
      const im = art('run-puff'); if (im) { const hh = r * 2.8, ww = hh * im.width / im.height; ctx.drawImage(im, cx - ww / 2, cy - hh * 0.33, ww, hh); return; } // the ball on (cx, cy), its felt stem below
      ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = Math.max(1, r * 0.06);
      for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); ctx.stroke(); }
      ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.arc(cx, cy, r * 0.8, 0, TAU); ctx.fill(); ctx.restore();
    }
    function drawPlant(ctx, p, sx, sy, k) {
      const x = sx(p.x); if (x < -150 || x > W() + 150) return;
      const im = art('run-dandelion'), hh = 165 * k, sway = Math.sin(d.t * 2 + p.x) * 0.05, grown = p.t <= 0;
      ctx.save(); ctx.translate(x, sy(p.y + 6)); ctx.rotate(sway);
      if (im) { ctx.globalAlpha = grown ? 1 : 0.35; const ww = hh * im.width / im.height; ctx.drawImage(im, -ww / 2, -hh, ww, hh); ctx.globalAlpha = 1; }
      else {
        ctx.strokeStyle = '#5f9a3a'; ctx.lineWidth = 5 * k; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(8 * k, -hh * 0.5, 0, -hh * 0.8); ctx.stroke();
        ctx.fillStyle = '#6fb04a'; ctx.beginPath(); ctx.ellipse(-16 * k, -12 * k, 22 * k, 7 * k, -0.4, 0, TAU); ctx.ellipse(16 * k, -14 * k, 22 * k, 7 * k, 0.4, 0, TAU); ctx.fill();
        if (grown) puffAt(ctx, 0, -hh * 0.8, 30 * k);
      }
      if (!grown && im) { ctx.globalAlpha = 0.3; const r = 26 * k * (1 - p.t / 4); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, -hh * 0.9, r, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; } // growing back
      if (grown) { ctx.globalAlpha = 0.35 + Math.sin(d.t * 4 + p.x) * 0.2; ctx.fillStyle = '#fff6c0'; star4(ctx, 22 * k, -hh * 0.95, 7 * k); ctx.globalAlpha = 1; }
      ctx.restore();
    }
    function drawFamily(ctx, sx, sy, k) {
      const m = art('kit-mimi-side'), s = art('kit-sussie-side'), b = art('bunny-side'), hop = (i) => Math.abs(Math.sin(d.t * 4 + i)) * 10;
      const kidH = 112, bunH = 165;
      // the twins see him off at the start (and cheer at the end)
      const atEnd = d.phase === 'win', bx = atEnd ? LEVEL.flag - 160 + Math.min(1, celebrateT / 1.5) * 0 : 0;
      const kids = atEnd ? [[LEVEL.flag - 120, m, -1], [LEVEL.flag - 40, s, -1]] : [[40, m, 1], [-40 + 0, s, 1]];
      if (!atEnd) { kids[0][0] = 140; kids[1][0] = 225; }
      for (const [i, [x, im, f]] of kids.entries()) { const y = sy(GY + 4 - hop(i)); if (im) { ctx.save(); ctx.translate(sx(x), y); ctx.scale(f, 1); const hh = kidH * k, ww = hh * im.width / im.height; ctx.drawImage(im, -ww / 2, -hh, ww, hh); ctx.restore(); } else emojiAt(ctx, '🦊', sx(x), y - 40 * k, 60 * k); }
      // Chili Pepper at the checkpoint, facing him as he comes
      const cx = LEVEL.check + 150, y = sy(GY + 4 - (checkpointHit ? hop(3) * 0.6 : 0));
      if (b) { ctx.save(); ctx.translate(sx(cx), y); ctx.scale(-1, 1); const hh = bunH * k, ww = hh * b.width / b.height; ctx.drawImage(b, -ww / 2, -hh, ww, hh); ctx.restore(); } else emojiAt(ctx, '🐰', sx(cx), y - 60 * k, 90 * k);
      if (checkpointHit) { ctx.font = `${Math.round(30 * k)}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText('❤️', sx(cx), sy(GY - bunH - 20 - Math.abs(Math.sin(d.t * 3)) * 8)); ctx.textAlign = 'start'; }
      void bx;
    }
    function drawFox(ctx, sx, sy, k) {
      if (fox.inv > 0 && d.phase === 'play' && Math.floor(fox.inv * 12) % 2) return;
      const moving = Math.abs(fox.vx) > 30, air = !fox.ground;
      let name, hh = FH;
      if (d.phase === 'win') { name = 'run-jump'; hh = FH * 1.08; }
      else if (air) { name = fox.vy < 120 ? 'run-jump' : 'run-dash'; hh = name === 'run-jump' ? FH * 1.08 : FH * 0.98; }
      else if (moving) { name = 'walk-' + String(Math.floor(fox.step / 34) % 12).padStart(2, '0'); }
      else name = art('timmy-stand') ? 'timmy-stand' : 'walk-00';
      const x = sx(fox.x), y = sy(fox.y), sq = clamp(fox.sq, -0.25, 0.28);
      if (fox.puff && fox.gliding && d.phase === 'play') { // hanging from the puff by one paw, swaying as he drifts
        const hn = 'timmy-hang-' + (Math.floor(d.t * 3) % 2), him = art(hn), sw = Math.sin(d.t * 3.2) * 0.1;
        ctx.save(); ctx.translate(x, y - FH * 1.05 * k); ctx.rotate(sw); ctx.scale(fox.face, 1);
        if (him) {
          const [fx, fy] = HANG[hn], H2 = FH * 1.12 * k, W2 = H2 * him.width / him.height;
          ctx.drawImage(him, -fx * W2, -fy * H2, W2, H2); // the paw sits right under the puff's stem
        } else { const jm = art('run-jump'); if (jm) { const H2 = FH * k, W2 = H2 * jm.width / jm.height; ctx.drawImage(jm, -W2 / 2, 0, W2, H2); } else emojiAt(ctx, '🦊', 0, 60 * k, 110 * k); }
        if (!art('run-puff')) { ctx.strokeStyle = '#7aa85a'; ctx.lineWidth = 3 * k; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -40 * k); ctx.stroke(); }
        puffAt(ctx, 0, -70 * k, 38 * k * (0.55 + 0.45 * clamp(fox.puffT / PUFF_T, 0, 1)));
        ctx.restore(); return;
      }
      let im = art(name); if (!im) { im = art('walk-00'); hh = FH; }
      ctx.save(); ctx.translate(x, y); ctx.scale(fox.face * (1 + sq), 1 - sq); // wide on landing, tall on take-off
      if (air && name === 'run-dash') ctx.rotate(-0.08);
      if (im) { const H2 = hh * k, W2 = H2 * im.width / im.height; ctx.drawImage(im, -W2 / 2, -H2, W2, H2); } else emojiAt(ctx, '🦊', 0, -60 * k, 110 * k);
      ctx.restore();
      if (fox.puff && d.phase === 'play') { // carried over his shoulder until he floats
        const px = x - fox.face * 30 * k, py = y - FH * 1.08 * k;
        if (!art('run-puff')) { ctx.strokeStyle = '#7aa85a'; ctx.lineWidth = 3 * k; ctx.beginPath(); ctx.moveTo(px - fox.face * 4 * k, py + 50 * k); ctx.lineTo(px, py); ctx.stroke(); }
        puffAt(ctx, px, py - 24 * k, 36 * k);
      }
    }

    // ---------------------------------------------------------------- what the app shows
    d.fox = fox;
    d.state = () => ({ hearts, stars: stars.filter((s) => s.got).length, starsTotal: stars.length, acorns: acorns.map((a) => a.got), boss: boss.state, bossHp: boss.hp, check: checkpointHit, time: d.t, phase: d.phase });
    d.foxScreen = () => [(fox.x - cam) * u(), (fox.y - FH - camY) * u()];
    d.footScreen = () => (fox.y - camY) * u(); /* his feet: a speech bubble goes under him when the HUD is above */
    d.level = LEVEL; d.world = { stars, acorns, carrots, boss, teddy, clouds, mush, plants, winds, get cam() { return cam; } };
    say(pick(L.lines.start), 3.5);
    return d;
  }

  window.Meadow = { create, LEVEL: LEVEL1, LEVELS, GY, FH };
})();
