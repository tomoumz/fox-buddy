// 🤿 Timmy's dive: the whole screen becomes the sea. He swims after your mouse in scuba gear, breathing bubbles,
// past coral, kelp, sunken ruins and a shipwreck, among fish, a turtle, jellyfish, a manta ray and a shark.
// He starts in a little speedboat: the water rises under it, he drives it along the surface (the sea is seen below),
// and jumps in wherever you click. The boat is his base: back on board the tank is refilled.
// One challenge, the shark's gold: three bags in his chest by the wreck, carried to the boat one at a time while he hunts.
// The felt look uses the dive-*.png pictures of the art pack; without them
// everything here is drawn as chunky pixel art, so the dive works with either look.
(() => {
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, rand = (a, b) => a + Math.random() * (b - a);
  const ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  function rng(seed) { return () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  const AIR_SECONDS = 300;                       // one tank
  const FOG = [20, 104, 158], DEEP = [7, 32, 68]; // what distance and depth do to colours
  // how tall things are on a 900 px high screen, and which way the picture of each swimmer faces (1 = right)
  const SIZE = { fox: 172, arch: 500, pillar: 340, statue: 215, rock: 190, wreck: 560, coral: 280, shark: 230, chest: 150, clownfish: 56,
    turtle: 160, jelly: 180, octopus: 135, seahorse: 115, manta: 250, puffer: 84, tang: 70, angel: 88, starfish: 62, crab: 58, clam: 98, coins: 52 };
  const FACE = { clownfish: 1, shark: 1, turtle: -1, manta: -1, puffer: -1, tang: -1, angel: -1, seahorse: -1 };
  const FINDS = ['pearl', 'statue', 'wreck', 'coins', 'turtle', 'octopus', 'seahorse'];
  // the challenge: how fast the shark gets, how close is caught, and how long the kelp hides him
  const BOAT_W = 480, BOAT_WL = 0.8, BOAT_RIM = 50; // the felt boat: width, its waterline (share of its height), the near rim's height above the water
  const SHARK_V0 = 290, SHARK_V1 = 430, SHARK_RAMP = 10, SHARK_LEASH = 560, SHARK_ANGRY = 0.12, LUNGE_V = 3.1, BAGS = 3, HEARTS = 3, NO_BOAT = 1300, SPOT_R = 320, CARRY_SLOW = 0.8, CATCH_R = 92, HIDE_T = 2.2;
  // the missions, one after another (the research: Dave the Diver's photo jobs, Abzu's currents, Endless Ocean's caring for the sea, Subnautica's sonar, and the shark heist)
  const MISSIONS = ['photo', 'rings', 'clean', 'sonar', 'heist'];
  const MPAR = { photo: 100, rings: 32, clean: 120, sonar: 150, heist: 90 }; // seconds for the second star
  const SAFARI = ['manta', 'puffer', 'octopus', 'seahorse', 'crab', 'turtle', 'jelly', 'tang', 'angel', 'clownfish', 'shark'];
  const LITTER = ['bottle', 'bag', 'boot'], TREASURES = ['locket', 'toyboat', 'bow'];
  const MEMOJI = { bottle: '🧴', can: '🥫', bag: '🛍️', boot: '🥾', locket: '💛', toyboat: '⛵', bow: '🎀', net: '🕸️' };
  const RINGS = 8, RING_CHAIN = 4.5, SONAR_FAST = 40, NET_KICKS = 4;
  const ANIMALS = ['turtle', 'shark', 'manta', 'octopus', 'seahorse', 'puffer', 'jelly', 'crab', 'clownfish', 'tang', 'angel'];
  // where the regulator sits in each pose's picture (share of its width and height): the bubbles start there
  const MOUTH = { swim: [0.93, 0.57], glide: [0.93, 0.66], wave: [0.67, 0.25], wow: [0.63, 0.3] };
  const MOUTH_FELT = { swim: [0.92, 0.52], glide: [0.94, 0.56], wave: [0.66, 0.38], wow: [0.7, 0.4] }; // the same, on the felt pictures
  const KICK = [0, 3, 1, 2, 1, 3];               // the order of the four swim pictures in one kick cycle
  const BOAT_POSE = { wave: 0.4, drive: 0.514, speed: 0.585, point: 0.509, stand: 0.602 }; // where his head is across each boat picture
  const BOAT_HANDS = { drive: [0.997, 0.415], speed: [0.994, 0.39] }; // where his paws are (the wheel goes there): across, down

  // ---------------------------------------------------------------- pictures
  // Without the felt pictures: small pixel drawings, made once and blown up with hard edges.
  function pixelArt(name) {
    const mk = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); fn(g, w, h); c.pixel = true; return c; };
    const R = (g, col, x, y, w, h) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
    const E = (g, col, x, y, rx, ry) => { g.fillStyle = col; for (let j = -ry; j <= ry; j++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (j * j) / (ry * ry + 0.01)))); g.fillRect(Math.round(x - w), Math.round(y + j), w * 2 + 1, 1); } };
    const fish = (body, stripe, fin) => mk(26, 16, (g) => { E(g, body, 14, 8, 9, 5); R(g, fin || body, 0, 4, 5, 9); R(g, fin || body, 12, 1, 6, 3); if (stripe) { R(g, stripe, 10, 4, 2, 9); R(g, stripe, 16, 4, 2, 9); } R(g, '#fff', 20, 6, 3, 3); R(g, '#111', 21, 7, 1, 1); });
    const fox = (up, k) => up ? mk(22, 40, (g) => { // upright, waving
      E(g, '#f07a26', 5, 30, 4, 6); R(g, '#fff3dc', 3, 34, 4, 3); R(g, '#f07a26', 7, 15, 9, 15); R(g, '#c22a2a', 7, 16, 9, 9); R(g, '#f6c800', 16, 14, 4, 11);
      E(g, '#f07a26', 11, 9, 6, 6); R(g, '#f07a26', 5, 1, 3, 4); R(g, '#f07a26', 14, 1, 3, 4); R(g, '#fff3dc', 8, 10, 7, 5); R(g, '#1b1b1b', 6, 6, 11, 5); R(g, '#9fe3f5', 7, 7, 9, 3); R(g, '#1b1b1b', 10, 13, 3, 2);
      R(g, '#f07a26', k ? 2 : 17, k ? 10 : 10, 3, 8); if (k) R(g, '#f07a26', 17, 10, 3, 8); R(g, '#1b1b1b', 6, 30, 4, 9); R(g, '#1b1b1b', 12, 30, 4, 9);
    }) : mk(44, 26, (g) => { // swimming to the right; k = how far apart the fins are
      E(g, '#f07a26', 9, 8, 8, 4); R(g, '#fff3dc', 0, 6, 4, 4); E(g, '#f07a26', 23, 15, 10, 5); R(g, '#c22a2a', 20, 12, 9, 7); R(g, '#f6c800', 17, 7, 11, 4); R(g, '#1b1b1b', 21, 7, 1, 4);
      E(g, '#f07a26', 35, 11, 6, 6); R(g, '#f07a26', 31, 2, 3, 4); R(g, '#5a2d14', 31, 2, 3, 1); R(g, '#f07a26', 37, 3, 3, 3); R(g, '#fff3dc', 35, 12, 7, 5); R(g, '#1b1b1b', 33, 7, 10, 5); R(g, '#9fe3f5', 34, 8, 8, 3); R(g, '#1b1b1b', 40, 15, 3, 3);
      R(g, '#f07a26', 8, 16, 7, 3); R(g, '#1b1b1b', 0, 14 - k, 9, 2); R(g, '#1b1b1b', 0, 18 + k, 9, 2); if (name === 'glide') R(g, '#f07a26', 36, 17, 8, 2);
    });
    switch (name) {
      case 'swim1': return fox(0, 3); case 'swim2': return fox(0, 0); case 'swim3': return fox(0, 4); case 'swim4': return fox(0, 2); case 'glide': return fox(0, 1);
      case 'wave': return fox(1, 0); case 'wow': return fox(1, 1);
      case 'clownfish': { const c = fish('#f47a20', '#fff', '#f47a20'); c.face = 1; return c; }
      case 'tang': return mirror(fish('#2a55c8', '#111', '#f6d21c')); case 'angel': return mirror(fish('#f6d21c', '#fff', '#f6d21c')); case 'puffer': return mirror(fish('#e9c64a', null, '#d9a92a'));
      case 'shark': return mk(48, 22, (g) => { E(g, '#7d8894', 24, 12, 20, 6); R(g, '#f1f1f1', 14, 14, 26, 3); R(g, '#7d8894', 20, 2, 7, 6); R(g, '#7d8894', 0, 4, 6, 14); R(g, '#111', 38, 10, 2, 2); R(g, '#fff', 36, 15, 6, 1); });
      case 'turtle': return mk(34, 20, (g) => { E(g, '#b98a4e', 18, 9, 11, 6); R(g, '#e9d6a8', 2, 8, 7, 5); R(g, '#111', 3, 9, 1, 1); R(g, '#e9d6a8', 10, 14, 6, 5); R(g, '#e9d6a8', 26, 13, 6, 3); });
      case 'manta': return mk(46, 22, (g) => { E(g, '#6f8198', 22, 11, 20, 5); R(g, '#6f8198', 14, 2, 12, 18); R(g, '#6f8198', 40, 10, 6, 1); R(g, '#111', 6, 10, 1, 1); });
      case 'jelly': return mk(18, 34, (g) => { E(g, '#f3a6c8', 9, 7, 8, 6); for (let i = 0; i < 4; i++) for (let j = 0; j < 9; j++) R(g, i % 2 ? '#c9a2e8' : '#f3a6c8', 3 + i * 4 + (j % 2), 13 + j * 2, 1, 2); R(g, '#111', 6, 7, 1, 1); R(g, '#111', 12, 7, 1, 1); });
      case 'octopus': return mk(30, 24, (g) => { E(g, '#9a64b4', 15, 8, 8, 7); for (let i = 0; i < 6; i++) R(g, '#9a64b4', 2 + i * 5, 14 + (i % 2) * 2, 3, 8); R(g, '#fff', 11, 7, 3, 3); R(g, '#fff', 17, 7, 3, 3); R(g, '#111', 12, 8, 1, 1); R(g, '#111', 18, 8, 1, 1); });
      case 'seahorse': return mk(14, 28, (g) => { E(g, '#e9c64a', 7, 6, 4, 4); R(g, '#e9c64a', 0, 6, 5, 2); R(g, '#e9c64a', 6, 9, 5, 12); R(g, '#e9c64a', 4, 20, 4, 6); R(g, '#e9c64a', 6, 25, 4, 2); R(g, '#111', 6, 5, 1, 1); });
      case 'starfish': return mk(18, 18, (g) => { R(g, '#e4633f', 8, 0, 3, 18); R(g, '#e4633f', 0, 6, 18, 3); E(g, '#e4633f', 9, 9, 5, 5); });
      case 'crab': return mk(22, 16, (g) => { E(g, '#c8242b', 11, 10, 7, 4); R(g, '#c8242b', 1, 2, 4, 4); R(g, '#c8242b', 17, 2, 4, 4); R(g, '#c8242b', 3, 5, 2, 4); R(g, '#c8242b', 17, 5, 2, 4); R(g, '#111', 8, 8, 1, 1); R(g, '#111', 13, 8, 1, 1); });
      case 'clam': return mk(24, 22, (g) => { E(g, '#f1e3c4', 12, 7, 11, 6); E(g, '#e2cfa6', 12, 17, 11, 4); E(g, '#fff', 12, 13, 3, 3); });
      case 'coins': return mk(26, 12, (g) => { for (const [x, y] of [[5, 8], [12, 9], [19, 8], [9, 5], [16, 5]]) { E(g, '#e7b428', x, y, 4, 2); R(g, '#fbe38a', x - 2, y - 1, 3, 1); } });
      case 'chest': return mk(30, 24, (g) => { R(g, '#7a4a25', 1, 8, 28, 15); E(g, '#8a5630', 15, 8, 14, 7); R(g, '#c9a24a', 1, 12, 28, 2); R(g, '#c9a24a', 6, 2, 2, 21); R(g, '#c9a24a', 22, 2, 2, 21); R(g, '#e7c869', 13, 11, 4, 5); });
      case 'rock': return mk(32, 22, (g) => { E(g, '#7b7f86', 16, 13, 15, 9); E(g, '#5f8a4a', 14, 6, 10, 3); });
      case 'coral': return mk(30, 30, (g) => { E(g, '#7b7f86', 15, 27, 13, 3); for (const [x, c, h] of [[6, '#ef7f8e', 18], [13, '#f08a4a', 23], [20, '#3aa6b0', 14], [25, '#ef7f8e', 10]]) { R(g, c, x, 27 - h, 3, h); R(g, c, x - 3, 27 - h + 4, 3, 2); R(g, c, x + 3, 27 - h + 8, 3, 2); } E(g, '#a24fb4', 10, 23, 4, 4); });
      case 'pillar': return mk(14, 40, (g) => { R(g, '#8b8f84', 2, 2, 10, 36); R(g, '#6f7369', 0, 36, 14, 4); R(g, '#6f7369', 2, 12, 10, 2); R(g, '#6f7369', 2, 24, 10, 2); R(g, '#5f8a4a', 2, 2, 5, 2); });
      case 'arch': return mk(44, 44, (g) => { R(g, '#8b8f84', 2, 2, 40, 9); R(g, '#8b8f84', 5, 11, 9, 31); R(g, '#8b8f84', 30, 11, 9, 31); R(g, '#6f7369', 3, 40, 13, 4); R(g, '#6f7369', 28, 40, 13, 4); R(g, '#6f7369', 19, 3, 6, 6); R(g, '#5f8a4a', 4, 2, 12, 2); });
      case 'statue': return mk(20, 30, (g) => { R(g, '#a9a08a', 1, 25, 18, 5); E(g, '#e3b93c', 10, 18, 5, 7); E(g, '#e3b93c', 10, 8, 5, 5); R(g, '#e3b93c', 5, 1, 3, 5); R(g, '#e3b93c', 12, 1, 3, 5); R(g, '#2fa35a', 7, 7, 2, 2); R(g, '#2fa35a', 12, 7, 2, 2); });
      case 'wreck': return mk(64, 40, (g) => { g.fillStyle = '#6b4a2b'; g.beginPath(); g.moveTo(2, 20); g.lineTo(60, 24); g.lineTo(50, 38); g.lineTo(10, 36); g.closePath(); g.fill(); R(g, '#3b2815', 20, 26, 8, 6); R(g, '#3b2815', 34, 27, 7, 6); R(g, '#6b4a2b', 24, 2, 2, 20); R(g, '#6b4a2b', 40, 6, 2, 18); R(g, '#6b4a2b', 16, 8, 18, 1); R(g, '#5f8a4a', 12, 20, 6, 2); R(g, '#5f8a4a', 44, 23, 7, 2); });
    }
    return mk(8, 8, (g) => R(g, '#f0f', 0, 0, 8, 8));
    function mirror(c) { const m = document.createElement('canvas'); m.width = c.width; m.height = c.height; const g = m.getContext('2d'); g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(c, 0, 0); m.pixel = true; return m; }
  }

  // ---------------------------------------------------------------- sound
  function makeSound(actx) {
    const out = actx.createGain(); out.gain.value = 0; out.connect(actx.destination);
    out.gain.linearRampToValueAtTime(1, actx.currentTime + 2);
    const nodes = [];
    const noise = (() => { const b = actx.createBuffer(1, actx.sampleRate * 2, actx.sampleRate), d = b.getChannelData(0); let v = 0; for (let i = 0; i < d.length; i++) { v = (v + (Math.random() * 2 - 1) * 0.04) * 0.985; d[i] = v * 6; } return b; })();
    // the deep: a soft rumble and two slow low tones
    const rum = actx.createBufferSource(); rum.buffer = noise; rum.loop = true;
    const rf = actx.createBiquadFilter(); rf.type = 'lowpass'; rf.frequency.value = 260; const rg = actx.createGain(); rg.gain.value = 0.11;
    rum.connect(rf).connect(rg).connect(out); rum.start(); nodes.push(rum);
    for (const [f, v] of [[55, 0.03], [82.4, 0.018]]) { const o = actx.createOscillator(), g = actx.createGain(), l = actx.createOscillator(), lg = actx.createGain(); o.frequency.value = f; g.gain.value = v; l.frequency.value = 0.07 + f / 2000; lg.gain.value = v * 0.6; l.connect(lg).connect(g.gain); o.connect(g).connect(out); o.start(); l.start(); nodes.push(o, l); }
    // slow glassy notes with a long echo
    const echo = actx.createDelay(1); echo.delayTime.value = 0.46; const fb = actx.createGain(); fb.gain.value = 0.48; const wet = actx.createGain(); wet.gain.value = 0.6;
    const bus = actx.createGain(); bus.gain.value = 1; bus.connect(out); bus.connect(echo); echo.connect(fb).connect(echo); echo.connect(wet).connect(out);
    const SCALE = [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3, 784];
    const note = (f, when, vol = 0.035, len = 2.6) => { const o = actx.createOscillator(), g = actx.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(vol, when + 0.06); g.gain.exponentialRampToValueAtTime(0.0001, when + len); o.connect(g).connect(bus); o.start(when); o.stop(when + len + 0.05); };
    let nextNote = actx.currentTime + 2.5, last = 4, alive = true;
    const tick = () => { // called every frame: keeps a few notes scheduled ahead
      if (!alive) return;
      while (nextNote < actx.currentTime + 1.5) { last = clamp(last + pick([-2, -1, -1, 1, 1, 2]), 0, SCALE.length - 1); note(SCALE[last], nextNote, 0.03); if (Math.random() < 0.3) note(SCALE[last] / 2, nextNote + 0.02, 0.02, 3.2); nextNote += pick([1.4, 1.4, 2.1, 2.8, 0.7]); }
    };
    const blub = (n = 7, vol = 0.03) => { // air leaving the regulator
      if (!alive) return; const t0 = actx.currentTime;
      for (let i = 0; i < n; i++) { const o = actx.createOscillator(), g = actx.createGain(), w = t0 + i * rand(0.05, 0.09), f = rand(260, 520); o.frequency.setValueAtTime(f, w); o.frequency.exponentialRampToValueAtTime(f * rand(1.5, 2.3), w + 0.07); g.gain.setValueAtTime(0, w); g.gain.linearRampToValueAtTime(vol * rand(0.5, 1), w + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, w + 0.09); o.connect(g).connect(out); o.start(w); o.stop(w + 0.12); }
    };
    const hiss = (len = 1.1) => { // breathing in
      if (!alive) return; const s = actx.createBufferSource(), f = actx.createBiquadFilter(), g = actx.createGain(), t0 = actx.currentTime; s.buffer = noise; s.playbackRate.value = 3; f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = 0.9;
      g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(0.03, t0 + len * 0.4); g.gain.linearRampToValueAtTime(0, t0 + len); s.connect(f).connect(g).connect(out); s.start(t0, rand(0, 0.5)); s.stop(t0 + len + 0.05);
    };
    const chime = () => { if (!alive) return; const t0 = actx.currentTime; [523.3, 659.3, 784, 1046.5].forEach((f, i) => note(f, t0 + i * 0.09, 0.05, 1.6)); };
    const zap = () => { if (!alive) return; const t0 = actx.currentTime, o = actx.createOscillator(), g = actx.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(900, t0); o.frequency.exponentialRampToValueAtTime(180, t0 + 0.22); g.gain.setValueAtTime(0.05, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.25); o.connect(g).connect(out); o.start(t0); o.stop(t0 + 0.27); };
    const whoosh = () => { if (!alive) return; const s = actx.createBufferSource(), f = actx.createBiquadFilter(), g = actx.createGain(), t0 = actx.currentTime; s.buffer = noise; s.playbackRate.value = 2; f.type = 'lowpass'; f.frequency.setValueAtTime(300, t0); f.frequency.linearRampToValueAtTime(1400, t0 + 0.25); f.frequency.linearRampToValueAtTime(300, t0 + 0.6); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(0.09, t0 + 0.15); g.gain.linearRampToValueAtTime(0, t0 + 0.6); s.connect(f).connect(g).connect(out); s.start(t0); s.stop(t0 + 0.65); };
    const stop = (fade = 1.5) => { if (!alive) return; alive = false; const n = actx.currentTime; out.gain.cancelScheduledValues(n); out.gain.setValueAtTime(out.gain.value, n); out.gain.linearRampToValueAtTime(0.0001, n + fade); setTimeout(() => { for (const x of nodes) { try { x.stop(); } catch {} } try { out.disconnect(); } catch {} }, fade * 1000 + 200); };
    // the boat's outboard motor: a low purr that rises with the speed
    const eng = actx.createOscillator(), ef = actx.createBiquadFilter(), eg = actx.createGain(); eng.type = 'sawtooth'; eng.frequency.value = 48; ef.type = 'lowpass'; ef.frequency.value = 300; eg.gain.value = 0;
    eng.connect(ef).connect(eg).connect(out); eng.start(); nodes.push(eng);
    const motor = (k) => { if (!alive) return; const n = actx.currentTime; eg.gain.setTargetAtTime(k < 0 ? 0 : 0.012 + 0.03 * k, n, 0.15); eng.frequency.setTargetAtTime(46 + 60 * Math.max(0, k), n, 0.2); ef.frequency.setTargetAtTime(260 + 500 * Math.max(0, k), n, 0.2); };
    const ping = (f = 1318.5) => { if (!alive) return; note(f, actx.currentTime, 0.05, 0.9); };
    const snap = () => { if (!alive) return; const t0 = actx.currentTime; for (const [w, f] of [[0, 2400], [0.07, 1700]]) { const o = actx.createOscillator(), g = actx.createGain(); o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(0.03, t0 + w); g.gain.exponentialRampToValueAtTime(0.0001, t0 + w + 0.04); o.connect(g).connect(out); o.start(t0 + w); o.stop(t0 + w + 0.06); } };
    const thump = (vol = 0.09) => { if (!alive) return; const t0 = actx.currentTime; for (const w of [0, 0.16]) { const o = actx.createOscillator(), g = actx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(70, t0 + w); o.frequency.exponentialRampToValueAtTime(42, t0 + w + 0.14); g.gain.setValueAtTime(0, t0 + w); g.gain.linearRampToValueAtTime(vol * (w ? 0.7 : 1), t0 + w + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t0 + w + 0.2); o.connect(g).connect(out); o.start(t0 + w); o.stop(t0 + w + 0.25); } };
    const fanfare = () => { if (!alive) return; const t0 = actx.currentTime; [392, 523.3, 659.3, 784, 1046.5, 1318.5].forEach((f, i) => note(f, t0 + i * 0.11, 0.06, 2)); };
    return { tick, blub, hiss, chime, zap, whoosh, stop, motor, ping, snap, thump, fanfare };
  }

  // ---------------------------------------------------------------- textures made once
  let causticTile = null, grainTile = null;
  function caustics() { // a net of light, the same on every edge so it can be laid side by side
    if (causticTile) return causticTile;
    const N = 160, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), im = g.createImageData(N, N), r = rng(7), pts = [];
    for (let i = 0; i < 22; i++) pts.push([r() * N, r() * N]);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      let a = 1e9, b = 1e9;
      for (const [px, py] of pts) { let dx = Math.abs(x - px), dy = Math.abs(y - py); if (dx > N / 2) dx = N - dx; if (dy > N / 2) dy = N - dy; const d = Math.sqrt(dx * dx + dy * dy); if (d < a) { b = a; a = d; } else if (d < b) b = d; }
      const v = Math.pow(clamp(1 - (b - a) / 9, 0, 1), 2.2), i = (y * N + x) * 4;
      im.data[i] = 235; im.data[i + 1] = 250; im.data[i + 2] = 255; im.data[i + 3] = v * 255;
    }
    g.putImageData(im, 0, 0); return (causticTile = c);
  }
  function grain() { // wool fibres for the sand
    if (grainTile) return grainTile;
    const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), r = rng(11);
    for (let i = 0; i < 2600; i++) { const x = r() * N, y = r() * N, a = r() * TAU, l = 3 + r() * 9; g.strokeStyle = r() < 0.5 ? `rgba(255,250,235,${0.05 + r() * 0.1})` : `rgba(90,70,40,${0.04 + r() * 0.08})`; g.lineWidth = 0.6 + r() * 0.8; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + (r() - 0.5) * 3, y + Math.sin(a) * l * 0.5 + (r() - 0.5) * 3, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    return (grainTile = c);
  }

  // ---------------------------------------------------------------- the dive
  function create(env) {
    const H0 = env.H(), sc = () => Math.max(0.2, env.H() / H0); // the sea is built once for this height; if the window grows or shrinks it is scaled to fit
    let W = env.W(), H = H0;
    const grow = env.fullH ? Math.max(1, env.fullH() / H0) : 1;  // if the window is still growing, the sea gets scaled up by this much later
    const u = env.foxH ? clamp(env.foxH() / (SIZE.fox * 1.535) / grow, 0.2, 1.5) // everything is sized so that Timmy's head and body are as big as on the desktop (his fins make the diving pictures taller, so it is not 1.72)
      : clamp(H / 900, 0.55, 1.5);
    const WW = Math.max(W * 4.4, 5600 * u);                  // how wide the sea is
    const R = rng(20261211);
    const sound = env.audio ? (() => { try { const a = env.audio(); return a ? makeSound(a) : null; } catch { return null; } })() : null;
    const SURF = Math.round(Math.max(330 * u, H * 0.36));    // where the water's surface is once the sea has risen: sky above, sea below
    const yOf = (f) => SURF + f * (H - SURF);                // a share of the water's depth
    const d = { phase: 'board', t: 0, time: 0, cam: 0, air: 1, finds: {}, found: 0, total: FINDS.length, done: false, banner: null, lowAir: false, W, H, WW, u, SURF,
      photos: {}, riding: null, wantBoat: false, flash: 0,
      chal: { state: 'find', t: 0, tries: 0, time: null, gap: 0, hide: 0, bags: 0, total: BAGS, carry: false, hearts: HEARTS, started: false, clock: 0, mode: 'hunt', mT: 0, next: 2, lx: 0, ly: 0 } };
    // find (he sleeps, later he guards) -> chase (he hunts, winds up, lunges) -> bag delivered -> ... -> won; out of hearts: start again
    const setPhase = (ph) => { d.phase = ph; d.t = 0; };

    // --- pictures, tinted towards the water for things further away
    const base = {}, tintCache = new Map();
    const pic = (name) => base[name] || (base[name] = (env.art && env.art('dive-' + name)) || pixelArt(name));
    function tinted(name, k, col = FOG) {
      if (k <= 0.01) return pic(name);
      const key = name + '|' + k.toFixed(2) + '|' + col[0];
      let c = tintCache.get(key);
      if (!c) { const im = pic(name); c = document.createElement('canvas'); c.width = im.width; c.height = im.height; c.pixel = im.pixel; const g = c.getContext('2d'); g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},${k})`; g.fillRect(0, 0, c.width, c.height); tintCache.set(key, c); }
      return c;
    }
    function blurred(name) { // the dark shapes close to the glass are out of focus
      const key = name + '|front'; let c = tintCache.get(key);
      if (!c) { const im = tinted(name, 0.86, DEEP), pad = im.pixel ? 0 : Math.round(im.height * 0.05); c = document.createElement('canvas'); c.width = im.width + pad * 2; c.height = im.height + pad * 2; c.pixel = im.pixel; c.grow = c.height / im.height; const g = c.getContext('2d'); if (pad) g.filter = `blur(${Math.max(2, Math.round(im.height * 0.012))}px)`; g.drawImage(im, pad, pad); tintCache.set(key, c); }
      return c;
    }
    function put(ctx, im, x, y, h, o = {}) {
      const w = h * im.width / im.height;
      ctx.save(); ctx.translate(x, y); if (o.rot) ctx.rotate(o.rot); ctx.scale((o.flip ? -1 : 1) * (o.sx || 1), o.sy || 1);
      if (o.a != null) ctx.globalAlpha *= o.a;
      ctx.imageSmoothingEnabled = !im.pixel;
      ctx.drawImage(im, -w * (o.ax == null ? 0.5 : o.ax), -h * (o.ay == null ? 0.5 : o.ay), w, h);
      ctx.restore();
    }
    // the felt swimmer, kicking: the picture in thin upright strips, each lifted or lowered by a wave that runs from his
    // hips out to the fins (the picture faces right: the left is his tail end). The head, mask and tank never move.
    function putSwim(ctx, im, x, y, h, sx, rot, ph) {
      const w = h * im.width / im.height, N = 36, sw = im.width / N, dw = w / N, amp = 0.085 * h;
      ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); ctx.scale(sx || 1, 1); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      for (let i = 0; i < N; i++) {
        const s = (i + 0.5) / N, wgt = Math.pow(clamp((0.6 - s) / 0.6, 0, 1), 1.4);
        const dy = amp * wgt * Math.sin(ph - s * 5.5) + 0.012 * h * Math.sin(ph * 0.5);
        ctx.drawImage(im, i * sw, 0, sw + 1, im.height, -w / 2 + i * dw, -h / 2 + dy, dw + 0.8, h);
      }
      ctx.restore();
    }
    const size = (name) => SIZE[name] * u;
    const facing = (name) => { const im = pic(name); return im.face || FACE[name] || -1; };

    // --- the sea floor
    const dune = (wx, k = 1) => (26 * Math.sin(wx / 310) + 14 * Math.sin(wx / 131 + 1.3) + 7 * Math.sin(wx / 57 + 0.4)) * u * k;
    const floorY = (wx) => H - 78 * u - dune(wx);
    d.floorY = floorY;

    // --- what stands where: x is a share of the sea's width; layer 0 = far, 1 = middle, 2 = where Timmy swims, 3 = in front
    const P = (name, fx, layer, o = {}) => ({ name, x: fx * WW, layer, h: size(name) * (o.s || 1), sink: (o.sink || 0) * u, flip: !!o.flip, rot: o.rot || 0, lift: (o.lift || 0) * u });
    const props = [
      P('wreck', 0.30, 0, { s: 0.55, flip: true, sink: 20 }), P('arch', 0.68, 0, { s: 0.5 }), P('rock', 0.12, 0, { s: 1.1 }), P('rock', 0.52, 0, { s: 1.4, flip: true }), P('pillar', 0.86, 0, { s: 0.7 }),
      P('rock', 0.045, 1, { s: 1.5 }), P('coral', 0.285, 1, { s: 0.9, flip: true }), P('rock', 0.30, 1, { s: 1.3, flip: true }), P('pillar', 0.345, 1, { rot: -0.1, sink: 14 }), P('pillar', 0.455, 1, { s: 0.8, sink: 10 }),
      P('rock', 0.60, 1, { s: 1.2 }), P('coral', 0.655, 1, { s: 0.8 }), P('rock', 0.875, 1, { s: 1.6, flip: true }), P('coral', 0.93, 1, { s: 1.0 }),
      P('coral', 0.08, 2, { s: 1.1 }), P('rock', 0.135, 2, { s: 0.75, sink: 16 }), P('clam', 0.238, 2, { sink: 8 }), P('rock', 0.262, 2, { s: 0.6, sink: 18, flip: true }),
      P('arch', 0.385, 2, { sink: 16 }), P('pillar', 0.43, 2, { sink: 12 }), P('pillar', 0.475, 2, { rot: 1.42, sink: -52, s: 0.85 }), P('statue', 0.398, 2, { sink: 6 }),
      P('coral', 0.515, 2, { s: 0.9, flip: true }), P('rock', 0.585, 2, { s: 0.55, sink: 14 }), P('coins', 0.70, 2, { sink: 6 }), P('wreck', 0.752, 2, { sink: 46 }), P('chest', 0.812, 2, { sink: 22, rot: -0.06 }),
      P('coins', 0.835, 2, { sink: 5, flip: true }), P('coral', 0.905, 2, { s: 1.15 }), P('rock', 0.945, 2, { s: 0.9, sink: 12 }),
      P('rock', 0.015, 3, { s: 1.7, sink: 60 }), P('coral', 0.33, 3, { s: 1.3, sink: 90 }), P('rock', 0.64, 3, { s: 1.5, sink: 80, flip: true }), P('coral', 0.985, 3, { s: 1.5, sink: 70, flip: true })
    ];
    const propAt = (name, n = 0) => props.filter((p) => p.name === name && p.layer === 2)[n];
    const still = [ // little animals that sit on something
      { name: 'starfish', x: 0.135 * WW, lift: 92, rot: 0.3 }, { name: 'starfish', x: 0.262 * WW + 30 * u, lift: 58, rot: -0.5 }, { name: 'starfish', x: 0.945 * WW - 20 * u, lift: 118, rot: 0.9 }
    ];

    // --- kelp: ribbons that sway
    const kelp = [];
    const grove = (fx, n, layer, spread, hMin, hMax) => { for (let i = 0; i < n; i++) kelp.push({ x: fx * WW + (R() - 0.5) * spread * u, layer, h: lerp(hMin, hMax, R()) * u, ph: R() * TAU, w: lerp(9, 16, R()) * u, hue: Math.floor(R() * 3) }); };
    grove(0.03, 4, 1, 220, 200, 380); grove(0.185, 6, 1, 420, 260, 460); grove(0.19, 6, 2, 480, 220, 420); grove(0.34, 3, 2, 200, 160, 300); grove(0.56, 4, 1, 400, 200, 340);
    grove(0.62, 3, 2, 300, 150, 260); grove(0.86, 5, 1, 380, 240, 420); grove(0.955, 6, 2, 300, 260, 480); grove(0.20, 3, 3, 520, 230, 360); grove(0.78, 3, 3, 600, 220, 340); grove(0.47, 2, 3, 320, 200, 300);
    kelp.sort((a, b) => a.layer - b.layer);

    // --- who lives here
    const fish = [];
    const cruiser = (name, fx, fy, speed, layer = 2, o = {}) => fish.push(Object.assign({ kind: 'cruise', name, x: fx * WW, y0: yOf(fy), y: yOf(fy), dir: R() < 0.5 ? 1 : -1, sp: speed * u, layer, ph: R() * TAU, lo: (o.lo == null ? 0.02 : o.lo) * WW, hi: (o.hi == null ? 0.98 : o.hi) * WW, s: o.s || 1, amp: (o.amp == null ? 26 : o.amp) * u, puff: 0 }, o));
    const coralA = props.find((p) => p.name === 'coral' && p.layer === 2);
    for (let i = 0; i < 7; i++) fish.push({ kind: 'school', name: 'clownfish', ax: coralA.x + 10 * u, ay: floorY(coralA.x) - 310 * u, a: R() * TAU, w: lerp(0.5, 0.9, R()) * (R() < 0.5 ? 1 : -1), rx: lerp(70, 170, R()) * u, ry: lerp(30, 90, R()) * u, s: lerp(0.75, 1.15, R()), dx: 0, dy: 0, x: 0, y: 0, dir: 1, layer: 2 });
    for (let i = 0; i < 5; i++) fish.push({ kind: 'school', name: 'tang', ax: 0.52 * WW, ay: yOf(0.34), a: R() * TAU, w: lerp(0.3, 0.6, R()) * (i % 2 ? 1 : -1), rx: lerp(140, 300, R()) * u, ry: lerp(40, 110, R()) * u, s: lerp(0.8, 1.1, R()), dx: 0, dy: 0, x: 0, y: 0, dir: 1, layer: 2 });
    for (let i = 0; i < 4; i++) fish.push({ kind: 'school', name: 'angel', ax: 0.90 * WW, ay: yOf(0.5), a: R() * TAU, w: lerp(0.3, 0.55, R()) * (i % 2 ? 1 : -1), rx: lerp(120, 240, R()) * u, ry: lerp(50, 120, R()) * u, s: lerp(0.8, 1.1, R()), dx: 0, dy: 0, x: 0, y: 0, dir: 1, layer: 2 });
    cruiser('turtle', 0.58, 0.42, 34, 2, { lo: 0.44, hi: 0.72, amp: 40 });
    cruiser('puffer', 0.515, 0.62, 22, 2, { lo: 0.47, hi: 0.57, amp: 18 });
    cruiser('shark', 0.80, 0.26, 62, 2, { lo: 0.62, hi: 0.96, amp: 30 });
    cruiser('manta', 0.2, 0.2, 40, 0, { s: 0.8, amp: 20 });
    cruiser('manta', 0.66, 0.3, 48, 1, { s: 1.0, amp: 34, lo: 0.3, hi: 0.95 });
    cruiser('tang', 0.3, 0.55, 46, 1, { s: 0.8 }); cruiser('angel', 0.7, 0.6, 38, 1, { s: 0.8 }); cruiser('clownfish', 0.42, 0.5, 44, 1, { s: 0.9 }); cruiser('puffer', 0.15, 0.45, 20, 1, { s: 0.8 });
    for (const [fx, fy] of [[0.575, 0.38], [0.625, 0.55], [0.66, 0.3], [0.29, 0.28]]) fish.push({ kind: 'jelly', name: 'jelly', x: fx * WW, y0: yOf(fy), y: yOf(fy), ph: R() * TAU, s: lerp(0.8, 1.15, R()), layer: 2, bump: 0, vx: 0 });
    const wreck = propAt('wreck');
    const octo = { kind: 'octo', name: 'octopus', hx: wreck.x - 150 * u, hy: floorY(wreck.x) - 250 * u, x: 0, y: 0, away: 0, wait: 0, layer: 2, ph: 0 }; octo.x = octo.hx; octo.y = octo.hy; fish.push(octo);
    for (const fx of [0.172, 0.205]) fish.push({ kind: 'seahorse', name: 'seahorse', x: fx * WW, y0: floorY(fx * WW) - lerp(170, 260, R()) * u, y: 0, ph: R() * TAU, layer: 2, dir: R() < 0.5 ? 1 : -1 });
    fish.push({ kind: 'crab', name: 'crab', x: 0.53 * WW, lo: 0.495 * WW, hi: 0.57 * WW, dir: 1, ph: 0, layer: 2, y: 0 });
    fish.push({ kind: 'crab', name: 'crab', x: 0.10 * WW, lo: 0.095 * WW, hi: 0.125 * WW, dir: -1, ph: 2, layer: 2, y: 0 });

    // --- where the eight finds are
    const clam = propAt('clam'), statue = propAt('statue'), chest = propAt('chest'), coinsA = propAt('coins', 0), coinsB = propAt('coins', 1);
    const spots = { pearl: [clam.x, () => floorY(clam.x) - 60 * u, 120], statue: [statue.x, () => floorY(statue.x) - 110 * u, 150], chest: [chest.x, () => floorY(chest.x) - 70 * u, 130], wreck: [wreck.x, () => floorY(wreck.x) - 250 * u, 240] };
    d.spots = spots; d.fish = fish;
    const guard = (on) => { const sh = fish.find((f) => f.name === 'shark' && f.layer === 2); if (!sh) return; if (sh.lo0 == null) { sh.lo0 = sh.lo; sh.hi0 = sh.hi; } sh.lo = on ? Math.max(0.02 * WW, chest.x - 750 * u) : sh.lo0; sh.hi = on ? Math.min(0.98 * WW, chest.x + 750 * u) : sh.hi0; sh.sp = on ? 120 * u : 62 * u; };

    // --- Timmy
    const startX = clamp(env.startX == null ? W * 0.35 : env.startX, 120 * u, W - 120 * u), GY = H - 6;   // he starts where he stands on the dock
    const boatSide = startX < W - 420 * u ? 1 : -1;
    const boat = { x: clamp(startX + boatSide * 210 * u, 170 * u, WW - 170 * u), v: 0, dir: boatSide, tilt: 0, sprayT: 0, foamT: 0 };
    d.boat = boat;
    const HUP = size('fox') * 1.72;                             // how tall he is standing up
    const feltBoat = () => !!(env.art && env.art('dive-boat'));
    const seatY = (level) => feltBoat() ? level - boatRim() * u - HUP * 0.1 : level - HUP * 0.36; // where his middle is in the boat (felt boat: the near rim at his hips)
    const seatDX = () => (feltBoat() ? 40 : 8) * u; // the felt boat's cockpit is behind its windscreen, towards the motor               // where his middle is when he stands in the boat
    const spray = [], foam = [];
    const turtle = () => fish.find((f) => f.name === 'turtle' && f.layer === 2), shark = () => fish.find((f) => f.name === 'shark' && f.layer === 2);
    const fox = { x: startX, y: GY - HUP / 2, vx: 0, vy: 0, face: boatSide, turn: boatSide, tilt: 0, kick: 0, pose: 'swim', poseT: 0, hover: 0, breath: 1.2, out: 0, dash: 0, zap: 0, idle: 0, bob: 0, tx: W * 0.42, ty: H * 0.46, moved: false };
    d.fox = fox;
    const bubbles = [], sparks = [], ink = [], snow = [], vents = [0.115, 0.365, 0.61, 0.80].map((f) => ({ x: f * WW, t: R() * 2 }));
    for (let i = 0; i < 80; i++) snow.push({ x: Math.random() * W * 1.6, y: Math.random() * H, r: rand(0.6, 2.2), a: rand(0.15, 0.5), vy: rand(4, 14), ph: rand(0, TAU) });
    const rays = []; for (let i = 0; i < 9; i++) rays.push({ x: R() * 1.5, w: lerp(50, 150, R()), a: lerp(0.05, 0.12, R()), ph: R() * TAU, sp: lerp(0.15, 0.4, R()) });
    let chestOpen = 0, pearlGone = 0;

    const bubble = (x, y, r, vx = 0, vy = 0) => { if (bubbles.length < 260) bubbles.push({ x, y, r, vx, vy, ph: rand(0, TAU), t: 0 }); };
    function foxPose() { // which picture, how big, how turned: swimming flat, or pulled up to float upright
      const hov = fox.hover, side = fox.turn >= 0 ? 1 : -1;
      if (hov > 0.5) { const k = (hov - 0.5) * 2, key = fox.pose === 'wow' ? 'wow' : 'wave'; return { key, name: key, h: size('fox') * (pic(key).pixel ? 1.45 : 1.72) * (0.9 + 0.1 * ease(k)), sx: side, rot: side * 0.18 * (1 - ease(k)) + Math.sin(d.time * 1.3) * 0.05 * k }; }
      const glide = fox.dash > 0.15, felt1 = !pic('swim1').pixel;
      // felt: always the one swimming picture, bent by a smooth kick (see putSwim); four separately drawn kick pictures
      // swapped in turn made his face and body change shape every frame
      const k = hov * 2, name = glide ? 'glide' : felt1 ? 'swim1' : 'swim' + (KICK[Math.floor(fox.kick) % KICK.length] + 1), im = pic(name);
      const h = im.pixel ? size('fox') * (glide ? 0.95 : 1) : (glide ? 292 : 330) * u * im.height / im.width; // felt pictures: sized so his head and body match in both (the glide picture is drawn bigger, arms out)
      const tuck = 1 - 0.1 * Math.sin(Math.PI * clamp((fox.turnT || 0) / 0.22, 0, 1)); // a small tuck as he turns round
      return { key: glide ? 'glide' : 'swim', name, h: h * tuck, sx: fox.face, rot: fox.tilt * fox.face * (1 - k) - fox.face * 0.3 * ease(k) + Math.sin(fox.kick * 1.05) * 0.035 };
    }
    function foxTop() { // the highest point of his picture as drawn (turned and all), in sea coordinates
      const p = foxPose(), im = pic(p.name), w = p.h * im.width / im.height, r = p.rot || 0;
      return fox.y + fox.bob - (Math.abs(Math.sin(r)) * w + Math.abs(Math.cos(r)) * p.h) / 2;
    }
    function mouthPos() { // where the regulator is, in sea coordinates, for the pose he is in
      const p = foxPose(), im = pic(p.name), w = p.h * im.width / im.height, m = (im.pixel ? MOUTH : MOUTH_FELT)[p.key];
      const lx = (m[0] - 0.5) * w * p.sx, ly = (m[1] - 0.5) * p.h, r = p.rot;
      return [fox.x + lx * Math.cos(r) - ly * Math.sin(r), fox.y + fox.bob + lx * Math.sin(r) + ly * Math.cos(r)];
    }
    function find(name, x, y) {
      if (d.finds[name] || d.phase !== 'swim') return false;
      d.finds[name] = true; d.found++;
      for (let i = 0; i < 26; i++) { const a = rand(0, TAU), s = rand(40, 220) * u; sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40 * u, t: 0, life: rand(0.7, 1.5), r: rand(1.5, 4) * u, gold: Math.random() < 0.7 }); }
      fox.pose = 'wow'; fox.poseT = 1.6; if (sound) sound.chime();
      if (env.onFind) env.onFind(name, d.found, d.total);
      return true;
    }
    d.find = find;
    d.where = (name) => { // where a find is right now (the ones that move too)
      if (spots[name]) return [spots[name][0], spots[name][1]()];
      if (name === 'coins') return [coinsA.x, floorY(coinsA.x) - 30 * u];
      const f = fish.find((q) => q.name === name && q.layer === 2) || fish.find((q) => q.name === name); return f ? [f.x, f.y] : null;
    };
    const sparkle = (x, y, n = 10, gold = true) => { for (let i = 0; i < n; i++) { const a = rand(0, TAU), v = rand(30, 150) * u; sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30 * u, t: 0, life: rand(0.5, 1.1), r: rand(1.5, 3.2) * u, gold }); } };
    const splash = (x, n = 22, power = 1) => { for (let i = 0; i < n; i++) spray.push({ x: x + rand(-26, 26) * u, y: SURF, vx: rand(-150, 150) * u * power, vy: rand(-380, -120) * u * power, t: 0, r: rand(1.6, 4.5) * u }); for (let i = 0; i < n / 2; i++) bubble(x + rand(-30, 30) * u, SURF + rand(20, 90) * u, rand(2, 7) * u, rand(-30, 30) * u, rand(10, 60) * u); if (sound) sound.whoosh(); };
    function jumpIn() { // off the boat and into the sea
      if (d.phase !== 'boat') return;
      setPhase('jump'); d.jumpFrom = [fox.x, fox.y]; d.wantBoat = false; if (sound) sound.motor(-1);
      if (env.onJump) env.onJump();
    }
    function photo() { // a flash: every kind of animal in front of him that he has not photographed yet counts
      if (d.phase !== 'swim' || d.flash > 0.25) return;
      d.flash = 1; if (sound) sound.snap();
      const cx = fox.x + fox.face * 190 * u, fresh = [];
      for (const f of fish) { if (f.layer < 1 || !ANIMALS.includes(f.name) || d.photos[f.name]) continue; const sx = f.layer === 2 ? f.x : (f.x - d.cam) * 0.58 + W * 0.5 * 0.42 + d.cam; if (Math.abs(sx - cx) < 330 * u && Math.abs(f.y - fox.y) < 240 * u) { d.photos[f.name] = true; fresh.push(f.name); } }
      if (env.onPhoto) env.onPhoto(fresh);
      misPhoto(cx);
    }
    d.photo = photo;

    // ------------------------------------------------------------ missions: one at a time, each with three stars to earn
    const M = { key: null, state: 'idle', t: 0 }; d.mis = M;
    const martCache = {};
    function mart(name) { // a mission picture: the felt one if there is one, or a drawn emoji
      if (martCache[name]) return martCache[name];
      let im = env.art && env.art('dive-' + name);
      if (!im) { im = document.createElement('canvas'); im.width = im.height = 128; const g = im.getContext('2d'); g.font = '100px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(MEMOJI[name] || '?', 64, 70); im.emoji = true; }
      return (martCache[name] = im);
    }
    const fishOf = (name) => fish.find((q) => q.name === name && q.layer === 2) || fish.find((q) => q.name === name);
    const spotFar = (minFromFox, avoid = []) => { // somewhere on the sea floor, well away from him and from the others
      for (let k = 0; k < 60; k++) { const x = lerp(0.06, 0.94, Math.random()) * WW; if (Math.abs(x - fox.x) < minFromFox * u || Math.abs(x - boat.x) < 260 * u || avoid.some((a) => Math.abs(a - x) < 420 * u)) continue; return x; }
      return clamp(fox.x + (fox.x < WW / 2 ? 1 : -1) * minFromFox * u, 0.06 * WW, 0.94 * WW);
    };
    function misSet(key) { // choose the mission; it starts the moment he is in the water
      Object.assign(M, { key, state: 'ready', t: 0, go: false, hurt: 0, n: 0, total: 0, list: [], items: [], rings: [], idx: 0, chain: 0, chainT: 99, broke: false, slow: false, search: 0, ping: 0.6, pings: [], last: null, trend: 0, warm: 0, friend: null, after: 0, stars: 0 });
      if (d.phase === 'swim') misStart();
    }
    d.setMission = misSet;
    function misStart() {
      const key = M.key; M.state = 'on'; M.t = 0;
      if (key === 'photo') {
        const pool = SAFARI.slice().sort(() => Math.random() - 0.5), want = pool.filter((n) => n !== 'shark' || Math.random() < 0.5).slice(0, 3);
        M.list = want.map((name) => ({ name, got: false, perfect: false })); M.total = 3; M.go = true;
      } else if (key === 'rings') {
        let dir = fox.x < WW / 2 ? 1 : -1, x = fox.x;
        for (let i = 0; i < RINGS; i++) {
          x += dir * lerp(400, 480, Math.random()) * u;
          if (x > WW - 260 * u || x < 260 * u) { dir = -dir; x += dir * 2 * 440 * u; }
          const y = Math.min(yOf(lerp(0.14, 0.62, 0.5 + 0.5 * Math.sin(i * 1.7 + Math.random()))), floorY(x) - 190 * u);
          M.rings.push({ x, y, got: 0 });
        }
        M.total = RINGS;
      } else if (key === 'clean') {
        const xs = [];
        for (let i = 0; i < 6; i++) { const x = spotFar(300, xs); xs.push(x); const low = i % 2 === 0; M.items.push({ name: LITTER[i % LITTER.length], x, y0: low ? floorY(x) - 34 * u : Math.min(yOf(lerp(0.25, 0.55, Math.random())), floorY(x) - 160 * u), low, ph: Math.random() * TAU, got: 0, rot: rand(-0.6, 0.6) }); }
        const fx = spotFar(700, xs); M.friend = { x: fx, y: floorY(fx) - 110 * u, kicks: 0, free: 0, vx: 0, ph: 0 };
        M.total = M.items.length + 1;
      } else if (key === 'sonar') {
        M.total = TREASURES.length; misHide(0);
      } else if (key === 'heist') {
        const ch = d.chal; Object.assign(ch, { state: 'find', bags: 0, hearts: HEARTS, started: false, clock: 0, carry: false, time: null, tries: 0 }); M.total = BAGS; M.go = true;
      }
      if (env.onMission) env.onMission('start', key, M);
    }
    function misHide(i) { // the next lost treasure, buried in the sand somewhere
      const avoid = M.items.map((q) => q.x), x = spotFar(1100, avoid);
      M.items.push({ name: TREASURES[i], x, y0: floorY(x) - 26 * u, seen: 0, got: 0 }); M.idx = i; M.search = 0; M.last = null; M.ping = 0.4;
    }
    function misScore() { // ...and how it went
      const key = M.key, done = 1, fast = M.t <= MPAR[key] ? 1 : 0;
      const special = key === 'photo' ? M.list.every((q) => q.perfect) : key === 'rings' ? !M.broke : key === 'clean' ? M.hurt === 0 : key === 'sonar' ? !M.slow : M.hurt === 0;
      return done + fast + (special ? 1 : 0);
    }
    function misDone() {
      M.state = 'done'; M.stars = misScore(); M.after = 0;
      for (let i = 0; i < 40; i++) { const a = rand(0, TAU), v = rand(60, 260) * u; sparks.push({ x: fox.x, y: fox.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60 * u, t: 0, life: rand(0.9, 1.8), r: rand(2, 4.5) * u, gold: true }); }
      fox.pose = 'wow'; fox.poseT = 1.8; if (sound) sound.fanfare();
      if (env.onMission) env.onMission('done', M.key, M);
    }
    d.misHurt = () => { if (M.state === 'on') M.hurt++; };
    function misPhoto(cx) { // a photo: does it catch one of the animals on the list?
      if (M.key !== 'photo' || M.state !== 'on') return;
      let hit = 0;
      for (const q of M.list) {
        if (q.got) continue;
        for (const f of fish) {
          if (f.name !== q.name || f.layer < 1) continue;
          const sx = f.layer === 2 ? f.x : (f.x - d.cam) * 0.58 + W * 0.5 * 0.42 + d.cam;
          if (Math.abs(sx - cx) < 330 * u && Math.abs(f.y - fox.y) < 240 * u) { q.got = true; hit++; q.perfect = Math.abs(sx - cx) < 175 * u && Math.abs(f.y - fox.y) < 140 * u; M.n++; sparkle(sx, f.y, 18, true); if (env.onMission) env.onMission('snap', q.name, q); break; }
        }
      }
      if (M.list.every((q) => q.got)) misDone();
      else if (!hit && env.onMission) env.onMission('miss', 'photo', M);
    }
    function misKick() { // a fin kick near the tangled friend tears the net
      const fr = M.friend; if (M.key !== 'clean' || M.state !== 'on' || !fr || fr.free) return;
      if (Math.hypot(fr.x - fox.x, fr.y - fox.y) > 280 * u) return;
      fr.kicks++; if (sound) sound.snap();
      for (let i = 0; i < 10; i++) sparks.push({ x: fr.x + rand(-40, 40) * u, y: fr.y + rand(-30, 30) * u, vx: rand(-140, 140) * u, vy: rand(-140, 60) * u, t: 0, life: rand(0.5, 1), r: rand(1.5, 3) * u, gold: false });
      if (fr.kicks >= NET_KICKS) { fr.free = 0.001; M.n++; if (sound) sound.chime(); fox.pose = 'wow'; fox.poseT = 1.2; if (env.onMission) env.onMission('freed', 'clean', M); if (M.items.every((q) => q.got)) misDone(); }
      else if (env.onMission) env.onMission('tear', 'clean', fr);
    }
    function misUpdate(dt, swimming) {
      if (M.state === 'ready' && swimming) misStart();
      if (M.state === 'done') { M.after += dt; return; }
      if (M.state !== 'on') return;
      if (swimming && M.go) M.t += dt;
      M.chainT += dt;
      const near = (x, y, r) => Math.hypot(x - fox.x, y - fox.y) < r * u;
      if (M.key === 'rings') {
        const r = M.rings[M.idx];
        if (swimming && r && near(r.x, r.y, 125)) {
          r.got = 0.001; M.idx++; M.n++; if (!M.go) { M.go = true; M.chainT = 0; } else { if (M.chainT > RING_CHAIN) M.broke = true; M.chainT = 0; }
          const nx = M.rings[M.idx], dx = nx ? nx.x - fox.x : fox.face, dy = nx ? nx.y - fox.y : 0, l = Math.hypot(dx, dy) || 1;
          fox.vx += dx / l * 520 * u; fox.vy += dy / l * 520 * u; fox.dash = 0.6;
          sparkle(r.x, r.y, 16, true); for (let i = 0; i < 14; i++) bubble(r.x + rand(-30, 30) * u, r.y + rand(-80, 80) * u, rand(2, 6) * u, dx / l * rand(60, 200) * u, rand(-40, 20) * u);
          if (sound) { sound.ping(523.3 * Math.pow(2, M.idx / 8)); sound.whoosh(); }
          if (M.idx >= M.rings.length) return misDone();
          if (env.onMission) env.onMission('ring', 'rings', M);
        }
        const a = M.rings[M.idx - 1], b = M.rings[M.idx]; // the current between the last hoop and the next one carries him along
        if (swimming && a && b) {
          const sx = b.x - a.x, sy = b.y - a.y, L2 = sx * sx + sy * sy || 1, k = clamp(((fox.x - a.x) * sx + (fox.y - a.y) * sy) / L2, 0, 1), px = a.x + sx * k, py = a.y + sy * k;
          if (Math.hypot(fox.x - px, fox.y - py) < 110 * u) { const l = Math.sqrt(L2); fox.vx += sx / l * 520 * u * dt; fox.vy += sy / l * 520 * u * dt; if (Math.random() < dt * 14) bubble(fox.x - sx / l * 70 * u, fox.y + rand(-20, 20) * u, rand(1.5, 3.5) * u, -sx / l * 60 * u, -sy / l * 60 * u); }
        }
      } else if (M.key === 'clean') {
        for (const q of M.items) {
          q.ph += dt; q.y = q.low ? q.y0 : q.y0 + Math.sin(q.ph * 0.7) * 22 * u;
          if (q.got) { q.got = Math.min(1, q.got + dt * 2.5); continue; }
          if (swimming && near(q.x, q.y, 115)) {
            q.got = 0.001; M.n++; M.chain = M.chainT < 4 ? M.chain + 1 : 1; M.chainT = 0; if (!M.go) M.go = true;
            sparkle(q.x, q.y, 12, false); if (sound) sound.ping(659.3 + 90 * Math.min(M.chain, 5));
            if (env.onMission) env.onMission('litter', q.name, M);
            if (M.items.every((i) => i.got) && M.friend.free) return misDone();
          }
        }
        const fr = M.friend; fr.ph += dt; if (!M.go && swimming) M.go = true;
        if (fr.free) { fr.free += dt; fr.x += 150 * u * dt; fr.y -= 60 * u * dt * Math.max(0, 1 - fr.free / 3); }
        else if (swimming && near(fr.x, fr.y, 320) && !fr.seen) { fr.seen = true; if (env.onMission) env.onMission('tangled', 'clean', fr); }
      } else if (M.key === 'sonar') {
        const q = M.items[M.idx]; if (!q) return;
        if (swimming) { M.go = true; M.search += dt; if (M.search > SONAR_FAST && !q.got) M.slow = true; }
        const dist = Math.hypot(q.x - fox.x, q.y0 - fox.y), k = clamp(dist / (2600 * u), 0, 1);
        M.warm = 1 - k;
        M.ping -= dt;
        if (swimming && !q.got && M.ping <= 0) {
          M.ping = lerp(0.32, 2.1, k); if (sound) sound.ping(lerp(1760, 520, k));
          M.pings.push({ t: 0, warm: 1 - k });
          if (M.last != null) M.trend = dist < M.last - 30 * u ? 1 : dist > M.last + 30 * u ? -1 : M.trend; M.last = dist;
        }
        for (let i = M.pings.length - 1; i >= 0; i--) { M.pings[i].t += dt; if (M.pings[i].t > 1.2) M.pings.splice(i, 1); }
        if (!q.seen && swimming && dist < 170 * u) { q.seen = 0.001; for (let i = 0; i < 22; i++) sparks.push({ x: q.x + rand(-40, 40) * u, y: q.y0 + rand(-10, 10) * u, vx: rand(-90, 90) * u, vy: rand(-160, -40) * u, t: 0, life: rand(0.6, 1.3), r: rand(2, 4) * u, gold: false }); if (sound) sound.whoosh(); }
        if (q.seen) q.seen = Math.min(1, q.seen + dt * 2);
        if (!q.got && q.seen && swimming && dist < 95 * u) {
          q.got = 0.001; M.n++; sparkle(q.x, q.y0, 26, true); if (sound) sound.chime(); fox.pose = 'wow'; fox.poseT = 1.2;
          if (env.onMission) env.onMission('treasure', q.name, M);
          if (M.n >= M.total) return misDone();
          misHide(M.idx + 1);
        }
        for (const it of M.items) if (it.got) it.got = Math.min(1, it.got + dt * 1.5);
      } else if (M.key === 'heist') {
        if (d.chal.state === 'won') misDone();
      }
    }

    d.click = (mx, my) => { // a kick of the fins: a dash towards the pointer
      if (d.phase === 'boat') return jumpIn();
      if (d.phase !== 'swim') return;
      if (d.riding) { d.riding.rideCool = 2.5; d.riding = null; }
      if ((fox.kickCool || 0) > 0) return;
      misKick(); fox.kickCool = 0.85; // the fins need a moment between kicks: no spamming past the shark
      const dx = mx + d.cam - fox.x, dy = my - fox.y, l = Math.hypot(dx, dy) || 1;
      const kp = 420 * u * (d.chal.carry ? 0.85 : 1); fox.vx += dx / l * kp; fox.vy += dy / l * kp; fox.dash = 0.75; fox.hover = Math.min(fox.hover, 0.4); fox.idle = 0;
      for (let i = 0; i < 12; i++) bubble(fox.x - fox.face * rand(60, 120) * u, fox.y + rand(-20, 30) * u, rand(2, 6) * u, -fox.face * rand(20, 90) * u, rand(-30, 10) * u);
      if (sound) sound.whoosh();
    };
    // Esc or the button: under water it sends him back to the boat; in the boat it takes him home
    d.surface = () => {
      if (d.phase === 'swim') { d.wantBoat = true; d.riding = null; return 'boat'; }
      if (d.phase === 'boat') { setPhase('drain'); boat.v = 0; if (sound) { sound.motor(-1); sound.stop(2.8); } return 'home'; }
      return null;
    };
    d.stop = () => { if (sound) sound.stop(0.3); d.done = true; };
    d.foxScreen = () => [fox.x - d.cam, fox.y + fox.bob];
    d.depth = () => d.phase === 'swim' ? Math.max(1, Math.round((fox.y - SURF) / (H - SURF) * 18 + 1)) : 0;
    d.under = () => d.phase === 'swim' || d.phase === 'jump' || d.phase === 'climb';
    const waterLevel = () => d.phase === 'board' || d.phase === 'land' ? H + 30 : d.phase === 'rise' ? lerp(H + 30, SURF, ease(d.t / RISE)) : d.phase === 'drain' ? lerp(SURF, H + 30, ease(d.t / RISE)) : SURF;
    const RISE = 2.6;
    d.level = waterLevel;

    // ------------------------------------------------------------ every frame
    d.update = (dt, mouse) => {
      W = env.W() / sc(); H = H0; d.W = W; d.H = H;
      d.t += dt; d.time += dt;
      if (sound) sound.tick();
      const level = waterLevel(), swimming = d.phase === 'swim';
      d.flash = Math.max(0, d.flash - dt * 2.2);
      // --- getting there: into the boat, the sea rises, and at the end it drains and he hops out again
      if (d.phase === 'board') {
        const k = clamp((d.t - 0.45) / 0.75, 0, 1);
        fox.x = lerp(startX, boat.x - boat.dir * seatDX(), ease(k)); fox.y = lerp(GY - HUP / 2, seatY(GY), k) - Math.sin(k * Math.PI) * 120 * u; fox.face = boat.dir;
        if (d.t > 1.45) setPhase('rise');
      } else if (d.phase === 'rise') {
        fox.x = boat.x - boat.dir * seatDX(); fox.y = seatY(Math.min(level, GY));
        if (d.t > RISE + 0.2) { setPhase('boat'); if (env.onBoat) env.onBoat(); }
      } else if (d.phase === 'drain') {
        fox.x = boat.x - boat.dir * seatDX(); fox.y = seatY(Math.min(level, GY));
        if (d.t > RISE + 0.1) { setPhase('land'); d.landFrom = fox.x; }
      } else if (d.phase === 'land') {
        const k = clamp((d.t - 0.2) / 0.7, 0, 1), to = clamp(boat.x - boat.dir * 190 * u, d.cam + 60 * u, d.cam + W - 60 * u);
        fox.x = lerp(d.landFrom, to, ease(k)); fox.y = lerp(seatY(GY), GY - HUP / 2, k) - Math.sin(k * Math.PI) * 110 * u; fox.face = -boat.dir;
        if (d.t > 1.1) { d.homeX = fox.x - d.cam; d.done = true; }
      } else if (d.phase === 'boat') {
        // --- driving: the boat chases the pointer along the surface
        const tx = mouse && mouse.inside ? mouse.x + d.cam : boat.x, dx = tx - boat.x;
        const want = Math.abs(dx) < 34 * u ? 0 : clamp(dx * 1.7, -600 * u, 600 * u);
        boat.v += (want - boat.v) * Math.min(1, (Math.abs(want) > Math.abs(boat.v) ? 1.5 : 2.6) * dt);
        boat.x = clamp(boat.x + boat.v * dt, 170 * u, WW - 170 * u);
        if (boat.x <= 171 * u || boat.x >= WW - 171 * u) boat.v = 0;
        { const zx = chest.x, zr = NO_BOAT * u; if (Math.abs(boat.x - zx) < zr) { let side = boat.x < zx ? -1 : 1; if (zx + side * zr < 170 * u || zx + side * zr > WW - 170 * u) side = -side; boat.x = zx + side * zr; boat.v = 0; } } // the reef round the wreck: no boats past the buoys
        if (Math.abs(boat.v) > 50 * u) boat.dir = boat.v > 0 ? 1 : -1;
        const k = Math.abs(boat.v) / (600 * u);
        if (sound) sound.motor(k);
        boat.sprayT -= dt; if (k > 0.2 && boat.sprayT <= 0) { boat.sprayT = 0.03; spray.push({ x: boat.x - boat.dir * 118 * u, y: SURF, vx: -boat.dir * rand(60, 260) * u * k, vy: rand(-260, -80) * u * k, t: 0, r: rand(1.4, 4) * u }); if (k > 0.5) spray.push({ x: boat.x + boat.dir * 96 * u, y: SURF - 4 * u, vx: boat.dir * rand(20, 120) * u, vy: rand(-200, -60) * u * k, t: 0, r: rand(1.2, 3) * u }); bubble(boat.x - boat.dir * 120 * u, SURF + rand(18, 34) * u, rand(2, 5) * u, -boat.dir * rand(30, 120) * u, rand(0, 40) * u); }
        boat.foamT -= dt; if (k > 0.08 && boat.foamT <= 0) { boat.foamT = 0.06; foam.push({ x: boat.x - boat.dir * 110 * u, t: 0, w: lerp(14, 40, k) * u }); }
        fox.x = boat.x - boat.dir * seatDX(); fox.y = seatY(SURF) + Math.sin(d.time * 2.1) * 3 * u; fox.face = boat.dir;
      } else if (d.phase === 'jump') {
        const k = clamp(d.t / 0.8, 0, 1), y0 = d.jumpFrom[1], y1 = SURF + 130 * u, py = fox.y;
        fox.x = d.jumpFrom[0] + boat.dir * 190 * u * k; fox.y = lerp(y0, y1, k * k) - Math.sin(k * Math.PI) * 130 * u; fox.face = boat.dir;
        if (py < SURF && fox.y >= SURF) splash(fox.x, 26, 1);
        if (k >= 1) { setPhase('swim'); fox.vx = boat.dir * 90 * u; fox.vy = 200 * u; fox.tx = fox.x + boat.dir * 80 * u; fox.ty = fox.y + 120 * u; fox.tilt = 0.5; fox.hover = 0; fox.idle = 0; fox.breath = 0.6; }
      } else if (d.phase === 'climb') {
        const k = clamp(d.t / 0.7, 0, 1), py = fox.y;
        fox.x = lerp(d.climbFrom[0], boat.x - boat.dir * seatDX(), ease(k)); fox.y = lerp(d.climbFrom[1], seatY(SURF), k) - Math.sin(k * Math.PI) * 60 * u; fox.face = boat.dir;
        if (py > SURF && fox.y <= SURF) splash(fox.x, 16, 0.7);
        if (k >= 1) { setPhase('boat'); const was = d.air; d.air = 1; d.lowAir = false; d.emptied = false; d.wantBoat = false; if (env.onAboard) env.onAboard(was); }
      }
      if (swimming) { d.air = Math.max(0, d.air - dt / AIR_SECONDS); if (d.air < 0.15 && !d.lowAir) { d.lowAir = true; if (env.onLowAir) env.onLowAir(); } if (d.air <= 0 && !d.emptied) { d.emptied = true; d.wantBoat = true; d.riding = null; if (env.onEmpty) env.onEmpty(); } }
      misUpdate(dt, swimming);

      // --- Timmy swims after the pointer (or back to the boat, or holds on to the turtle)
      if (swimming && d.riding) {
        const r = d.riding; fox.x = r.x - r.dir * 6 * u; fox.y = r.y - 50 * u; fox.vx = r.dir * 150 * u; fox.vy = 0; fox.face = r.dir; fox.dash = 0.3; fox.tx = fox.x; fox.ty = fox.y;
        if (mouse && mouse.inside && Math.hypot(mouse.x + d.cam - fox.x, mouse.y - fox.y) > 420 * u) { r.letGo = (r.letGo || 0) + dt; if (r.letGo > 0.7) { r.rideCool = 2.5; r.letGo = 0; d.riding = null; } } else r.letGo = 0;
      } else if (swimming) {
        if (d.wantBoat) { fox.tx = boat.x; fox.ty = SURF + 115 * u; }
        else if (mouse && mouse.inside) { const tx = mouse.x + d.cam, ty = mouse.y; if (Math.hypot(tx - fox.tx, ty - fox.ty) > 4) fox.moved = true; fox.tx = tx; fox.ty = ty; }
        const maxV = (d.wantBoat ? 330 : 270) * u;
        let dx = fox.tx - fox.x, dy = fox.ty - fox.y; const dist = Math.hypot(dx, dy);
        const want = Math.min(maxV, dist * 2.2), near = dist < 46 * u;
        const wx = near ? 0 : dx / dist * want, wy = near ? 0 : dy / dist * want;
        const k = Math.min(1, (fox.dash > 0 ? 1.0 : 2.4) * dt);
        fox.vx += (wx - fox.vx) * k; fox.vy += (wy - fox.vy) * k;
        fox.x += fox.vx * dt; fox.y += fox.vy * dt;
        fox.x = clamp(fox.x, 90 * u, WW - 90 * u);
        // all of him, ears and all, stays under the water's shimmer (it hid the top of him), whatever pose he is in
        const over = SURF + 56 * u - foxTop(); if (over > 0) { fox.y += over; fox.vy = Math.max(0, fox.vy); }
        const top = SURF + 70 * u, bot = floorY(fox.x) - 62 * u; if (fox.y < top) { fox.y = top; fox.vy = Math.max(0, fox.vy); } if (fox.y > bot) { fox.y = bot; fox.vy = Math.min(0, fox.vy); }
        // up to the boat and on board: when he is sent there, or when the pointer is held above the water beside it
        if (Math.abs(fox.x - boat.x) < 150 * u && foxTop() < SURF + 120 * u && !d.chal.carry && (d.wantBoat || (mouse && mouse.inside && mouse.y < SURF + 12 * u))) { setPhase('climb'); d.climbFrom = [fox.x, fox.y]; }
      } else { fox.vx = 0; fox.vy = 0; }
      const maxV = 270 * u * (d.chal.carry ? CARRY_SLOW : 1);
      const sp = Math.hypot(fox.vx, fox.vy);
      // he turns round only when he really heads the other way, and not twice in a blink (no flapping when he swims straight up or down)
      fox.turnT = Math.max(0, (fox.turnT || 0) - dt); fox.sinceTurn = (fox.sinceTurn || 0) + dt;
      const heading = fox.vx > 0 ? 1 : -1;
      if (heading !== fox.face && Math.abs(fox.vx) > 70 * u && Math.abs(fox.vx) > Math.abs(fox.vy) * 0.45 && fox.sinceTurn > 0.45) { fox.face = heading; fox.turnT = 0.22; fox.sinceTurn = 0; }
      fox.turn = fox.face; // the picture mirrors at once: a flat picture squeezed through zero width looks like paper
      const tiltGoal = fox.turnT > 0 ? 0 : clamp(Math.atan2(fox.vy, Math.max(120 * u, Math.abs(fox.vx))), -0.5, 0.5);
      fox.tilt += (tiltGoal - fox.tilt) * Math.min(1, 5 * dt);
      fox.kick += dt * (3.5 + 8 * clamp(sp / maxV, 0, 1));
      fox.kickCool = Math.max(0, (fox.kickCool || 0) - dt); fox.dash = Math.max(0, fox.dash - dt); fox.zap = Math.max(0, fox.zap - dt); fox.poseT = Math.max(0, fox.poseT - dt);
      fox.idle = sp < 26 * u && swimming && !d.riding ? fox.idle + dt : 0;
      const upright = swimming && !d.riding && (fox.poseT > 0 || fox.idle > 0.9);
      fox.hover += ((upright ? 1 : 0) - fox.hover) * Math.min(1, 6 * dt);
      if (fox.poseT <= 0 && fox.pose === 'wow') fox.pose = 'swim';
      fox.bob = Math.sin(d.time * 1.7) * 5 * u * (0.4 + 0.6 * fox.hover);

      // --- breathing: in (a hiss), out (a stream of bubbles)
      if (swimming) fox.breath -= dt;
      if (swimming && fox.breath <= 0 && fox.out <= 0) { fox.out = 1.15; fox.breath = rand(3.0, 3.8); if (sound) { sound.blub(8); setTimeout(() => sound.hiss(), 1500); } }
      if (fox.out > 0) {
        fox.out -= dt;
        if (swimming && Math.random() < dt * 26) { const [mx, my] = mouthPos(); bubble(mx + rand(-3, 3) * u, my + rand(-3, 3) * u, rand(2.2, 8.5) * u, fox.vx * 0.25 + rand(-12, 12) * u, rand(-40, -10) * u); }
      }
      if (swimming && sp > 150 * u && Math.random() < dt * 9) bubble(fox.x - fox.face * 100 * u, fox.y + rand(-10, 30) * u, rand(1.5, 3.5) * u, -fox.vx * 0.2, rand(-20, 0) * u);
      for (const v of vents) { v.t -= dt; if (v.t <= 0) { v.t = rand(0.12, 0.5); bubble(v.x + rand(-8, 8) * u, floorY(v.x) - 6 * u, rand(1.5, 4.5) * u, rand(-6, 6) * u, rand(-30, -10) * u); } }
      for (let i = bubbles.length - 1; i >= 0; i--) { const b = bubbles[i]; b.t += dt; b.vy += (-(48 + b.r * 9) * u - b.vy) * Math.min(1, 2.5 * dt); b.vx *= 1 - Math.min(1, 1.8 * dt); b.x += (b.vx + Math.sin(b.t * 5 + b.ph) * 14 * u) * dt; b.y += b.vy * dt; b.r += dt * 0.35 * u; if (b.y < SURF + 8 * u || b.t > 14) bubbles.splice(i, 1); }
      for (let i = spray.length - 1; i >= 0; i--) { const q = spray[i]; q.t += dt; q.vy += 900 * u * dt; q.x += q.vx * dt; q.y += q.vy * dt; if (q.y > SURF + 4 * u && q.vy > 0 || q.t > 2) spray.splice(i, 1); }
      for (let i = foam.length - 1; i >= 0; i--) { foam[i].t += dt; if (foam[i].t > 1.8) foam.splice(i, 1); }
      for (let i = sparks.length - 1; i >= 0; i--) { const s = sparks[i]; s.t += dt; s.vx *= 1 - Math.min(1, 2.2 * dt); s.vy = s.vy * (1 - Math.min(1, 2.2 * dt)) - 14 * u * dt; s.x += s.vx * dt; s.y += s.vy * dt; if (s.t > s.life) sparks.splice(i, 1); }
      for (let i = ink.length - 1; i >= 0; i--) { const s = ink[i]; s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= 1 - Math.min(1, 1.6 * dt); s.vy *= 1 - Math.min(1, 1.6 * dt); s.r += 26 * u * dt; if (s.t > s.life) ink.splice(i, 1); }
      for (const s of snow) { s.y += s.vy * dt; s.x += Math.sin(d.time * 0.6 + s.ph) * 5 * dt; if (s.y > H + 4) { s.y = -4; s.x = Math.random() * W * 1.6; } }

      // --- the camera looks a little ahead of him
      if (d.phase === 'boat' || d.phase === 'jump' || d.phase === 'swim' || d.phase === 'climb') {
        const lead = d.phase === 'boat' ? boat.dir * 150 * u * clamp(Math.abs(boat.v) / (300 * u), 0, 1) : fox.face * 90 * u;
        const camGoal = clamp(fox.x - W / 2 + lead, 0, WW - W);
        d.cam += (camGoal - d.cam) * Math.min(1, 2.6 * dt);
      }

      // --- everyone else
      const swim = swimming;
      for (const f of fish) {
        const fdx = f.x - fox.x, fdy = f.y - fox.y, fd = Math.hypot(fdx, fdy) || 1;
        if (f.kind === 'school') {
          f.a += f.w * dt; const px = f.x;
          if (swim && fd < 150 * u) { f.dx += fdx / fd * 520 * u * dt; f.dy += fdy / fd * 380 * u * dt; }
          f.dx *= 1 - Math.min(1, 0.9 * dt); f.dy *= 1 - Math.min(1, 0.9 * dt);
          f.x = f.ax + Math.cos(f.a) * f.rx + f.dx; f.y = Math.min(f.ay + Math.sin(f.a * 1.3) * f.ry + f.dy, floorY(f.x) - 40 * u);
          if (Math.abs(f.x - px) > 0.02) f.dir = f.x > px ? 1 : -1;
        } else if (f.kind === 'cruise') {
          f.ph += dt; let v = f.sp;
          if (f.name === 'puffer') { f.puff += ((swim && f.layer === 2 && fd < 170 * u ? 1 : 0) - f.puff) * Math.min(1, 4 * dt); v *= 1 - 0.8 * f.puff; }
          if (f.name === 'shark' && swim && fd < 300 * u && !d.sharkSeen) { d.sharkSeen = true; if (env.onShark) env.onShark(); for (let i = 0; i < 14; i++) { const [mx, my] = mouthPos(); bubble(mx, my, rand(2, 7) * u, rand(-40, 40) * u, rand(-60, -10) * u); } if (sound) sound.blub(12, 0.04); }
          if (f.name === 'turtle' && swim && fd < 150 * u) find('turtle', f.x, f.y);
          f.cy = f.cy || 0;
          if (f.name === 'shark' && f.layer === 2 && f.chase > 0 && d.chal.state === 'chase') { // he hunts, winds up, lunges, and needs a moment after
            const ch = d.chal, hidden = swim && kelp.some((kp) => kp.layer === 2 && Math.abs(kp.x - fox.x) < 70 * u) && fox.y > floorY(fox.x) - 240 * u;
            ch.t += dt; ch.mT += dt; ch.hide = hidden ? Math.min(HIDE_T, ch.hide + dt) : 0;
            f.cool = Math.max(0, (f.cool || 0) - dt);
            const lost = ch.hide > 0.5, far = Math.max(0, fd / u - SHARK_LEASH) * 0.8;
            let v = (lerp(SHARK_V0, SHARK_V1, clamp(ch.t / SHARK_RAMP, 0, 1)) * (1 + SHARK_ANGRY * ch.bags) + (lost ? 0 : far)) * u;
            const toward = (k) => { if (Math.abs(fox.x - f.x) > 30 * u) f.dir = fox.x > f.x ? 1 : -1; f.x += f.dir * v * k * dt; f.cy += clamp(fox.y - f.y, -1, 1) * Math.min(Math.abs(fox.y - f.y), v * 0.8 * k * dt); };
            if (lost) { ch.mode = 'hunt'; ch.mT = 0; f.x += f.dir * v * 0.35 * dt; f.cy += clamp(yOf(0.3) - f.y, -1, 1) * Math.min(Math.abs(yOf(0.3) - f.y), v * 0.3 * dt); }
            else if (ch.mode === 'hunt') {
              toward(1);
              if (ch.mT > ch.next && fd < 470 * u && f.cool <= 0) { ch.mode = 'wind'; ch.mT = 0; if (sound) { sound.thump(0.16); sound.blub(6, 0.05); } }
            } else if (ch.mode === 'wind') { // he stops, shivers and stares: get out of his line!
              toward(0.2); f.cy += Math.sin(d.time * 60) * 1.2 * u;
              if (ch.mT > Math.max(0.42, 0.62 - 0.06 * ch.bags)) { ch.mode = 'lunge'; ch.mT = 0; const lx = fox.x - f.x, ly = fox.y - f.y, l = Math.hypot(lx, ly) || 1; ch.lx = lx / l; ch.ly = ly / l; f.dir = ch.lx > 0 ? 1 : -1; if (sound) sound.whoosh(); for (let i = 0; i < 10; i++) bubble(f.x - f.dir * 60 * u, f.y + rand(-20, 20) * u, rand(2, 6) * u, -f.dir * rand(40, 140) * u, rand(-30, 10) * u); }
            } else if (ch.mode === 'lunge') { // straight as an arrow: he cannot turn
              f.x += ch.lx * v * LUNGE_V * dt; f.cy += ch.ly * v * LUNGE_V * dt;
              if (ch.mT > 0.55) { ch.mode = 'tired'; ch.mT = 0; }
            } else { // tired after a lunge or a bite
              toward(0.35);
              if (ch.mT > 0.9 && f.cool <= 0) { ch.mode = 'hunt'; ch.mT = 0; ch.next = rand(1.3, 2.5) - 0.25 * ch.bags; }
            }
            f.x = clamp(f.x, 0.02 * WW, 0.98 * WW); f.cy = clamp(f.cy, SURF + 70 * u - f.y0, floorY(f.x) - 90 * u - f.y0);
            ch.gap = Math.max(0, fd - CATCH_R * u) / u;
            if (sound && Math.floor((ch.t - dt) * (fd < 400 * u ? 2.6 : 1.5)) !== Math.floor(ch.t * (fd < 400 * u ? 2.6 : 1.5))) sound.thump(fd < 400 * u ? 0.12 : 0.07);
            if (swim && !lost && ch.mode !== 'tired' && fd < CATCH_R * u) { // bitten: he drops the gold (it sinks back into the chest) and loses a heart
              const had = ch.carry; ch.carry = false; ch.hearts--; d.misHurt(); f.cool = 3.2; ch.mode = 'tired'; ch.mT = 0; fox.zap = 0.8; fox.vx -= fdx / fd * 420 * u; fox.vy -= fdy / fd * 420 * u; d.air = Math.max(0.02, d.air - 0.08);
              if (sound) sound.zap();
              if (had) for (let i = 0; i < 18; i++) sparks.push({ x: fox.x, y: fox.y + 30 * u, vx: rand(-120, 120) * u, vy: rand(-60, 160) * u, t: 0, life: rand(0.8, 1.6), r: rand(2.5, 4.5) * u, gold: true, coin: true });
              if (ch.hearts <= 0) { const got = ch.bags; ch.state = 'find'; ch.bags = 0; ch.hearts = HEARTS; ch.started = false; ch.clock = 0; f.chase = 0; f.cool = 4; chestOpen = 0; guard(false); if (env.onOut) env.onOut(got); }
              else { ch.state = 'find'; f.chase = 0; if (env.onCaught) env.onCaught(ch.hearts, had); }
            } else if (lost && !ch.hidSaid) { ch.hidSaid = true; if (env.onHide) env.onHide(); }
            if (!hidden) ch.hidSaid = false;
            if (!ch.carry && ch.state === 'chase' && ((lost && ch.hide >= HIDE_T - 0.01) || fd > 1300 * u)) { ch.state = 'find'; f.chase = 0; f.cool = 1.5; if (env.onShook) env.onShook(); } // shaken off: back to guarding
          } else {
            f.cool = Math.max(0, (f.cool || 0) - dt); f.cy *= 1 - Math.min(1, 0.8 * dt);
            if (f === d.riding) v = 170 * u;
            if (f.name === 'shark' && f.layer === 2) f.chase = 0;
            f.x += f.dir * v * dt; if (f.x > (f === d.riding ? 0.95 * WW : f.hi)) f.dir = -1; if (f.x < (f === d.riding ? 0.05 * WW : f.lo)) f.dir = 1;
          }
          if (f.name === 'turtle' && f.layer === 2) { // hold on to her shell and she gives him a ride
            f.rideCool = Math.max(0, (f.rideCool || 0) - dt);
            if (swim && !d.riding && !d.wantBoat && fd < 100 * u && fox.dash <= 0 && f.rideCool <= 0) { f.near = (f.near || 0) + dt; if (f.near > 0.8) { d.riding = f; f.near = 0; if (env.onRide && !d.rode) { d.rode = true; env.onRide(); } } } else if (f !== d.riding) f.near = 0;
          }
          f.y = f.y0 + Math.sin(f.ph * 0.5) * f.amp + f.cy;
        } else if (f.kind === 'jelly') {
          f.ph += dt; f.bump = Math.max(0, f.bump - dt);
          if (swim && fd < 84 * u && f.bump <= 0) { f.bump = 2.5; f.vx = (fdx > 0 ? 1 : -1) * 120 * u; fox.zap = 0.7; d.misHurt(); fox.vx -= fdx / fd * 260 * u; fox.vy -= fdy / fd * 260 * u; if (sound) sound.zap(); if (env.onZap) env.onZap(); for (let i = 0; i < 10; i++) { const a = rand(0, TAU); sparks.push({ x: fox.x, y: fox.y, vx: Math.cos(a) * 160 * u, vy: Math.sin(a) * 160 * u, t: 0, life: 0.5, r: 2.5 * u, gold: false }); } }
          f.x += f.vx * dt; f.vx *= 1 - Math.min(1, 1.5 * dt);
          f.y = f.y0 + Math.sin(f.ph * 0.45) * 70 * u;
        } else if (f.kind === 'octo') {
          f.ph += dt;
          if (swim && fd < 180 * u && f.away < 0.05 && f.wait <= 0) { f.go = true; f.wait = 7; find('octopus', f.x, f.y); for (let i = 0; i < 16; i++) ink.push({ x: f.x + rand(-20, 20) * u, y: f.y + rand(-10, 30) * u, vx: rand(-50, 50) * u, vy: rand(-20, 40) * u, r: rand(14, 30) * u, t: 0, life: rand(2.2, 3.6) }); if (sound) sound.whoosh(); }
          f.wait = Math.max(0, f.wait - dt); if (f.wait < 2.5) f.go = false;
          f.away += ((f.go ? 1 : 0) - f.away) * Math.min(1, (f.go ? 3 : 1) * dt);
          f.x = f.hx - 260 * u * ease(f.away); f.y = f.hy - 210 * u * ease(f.away) + Math.sin(f.ph * 1.2) * 4 * u;
        } else if (f.kind === 'seahorse') {
          f.ph += dt; f.y = f.y0 + Math.sin(f.ph * 1.1) * 16 * u; f.x += Math.sin(f.ph * 0.4) * 6 * u * dt;
          if (swim && fd < 120 * u) find('seahorse', f.x, f.y);
        } else if (f.kind === 'crab') {
          f.ph += dt * 7; f.x += f.dir * 34 * u * dt; if (f.x > f.hi) f.dir = -1; if (f.x < f.lo) f.dir = 1; f.y = floorY(f.x) - 20 * u - Math.abs(Math.sin(f.ph)) * 4 * u;
        }
      }
      if (swim) {
        for (const n of ['pearl', 'statue', 'wreck']) { const [sx, sy, r] = spots[n]; if (!d.finds[n] && Math.hypot(sx - fox.x, sy() - fox.y) < r * u) { find(n, sx, sy()); if (n === 'chest') { chestOpen = 0.001; for (let i = 0; i < 30; i++) sparks.push({ x: sx + rand(-40, 40) * u, y: sy() - 20 * u, vx: rand(-90, 90) * u, vy: rand(-320, -120) * u, t: 0, life: rand(1, 2), r: rand(3, 5.5) * u, gold: true, coin: true }); } if (n === 'pearl') pearlGone = 0.001; } }
        const sh = shark(), ch = d.chal, [cx, cy, cr] = spots.chest;
        const wake = () => { ch.state = 'chase'; ch.t = 0; ch.hide = 0; ch.mode = (sh.cool || 0) > 0 ? 'tired' : 'hunt'; ch.mT = 0; ch.next = rand(1.2, 2.2); d.riding = null; sh.chase = 1; sh.dir = sh.x < fox.x ? 1 : -1; if (Math.abs(sh.x - fox.x) > 650 * u) { sh.x = fox.x + (sh.x > fox.x ? 1 : -1) * 560 * u; sh.cy = 0; } };
        if (sh && M.key === 'heist' && M.state === 'on' && !ch.carry && ch.state !== 'won' && Math.hypot(cx - fox.x, cy() - fox.y) < cr * u) { // a bag of gold out of the chest, and the shark is coming
          ch.carry = true; ch.tries++; chestOpen = Math.max(chestOpen, 0.001);
          if (!ch.started) { ch.started = true; ch.clock = 0; guard(true); }
          if (ch.state !== 'chase') wake();
          for (let i = 0; i < 24; i++) sparks.push({ x: cx + rand(-40, 40) * u, y: cy() - 20 * u, vx: rand(-90, 90) * u, vy: rand(-320, -120) * u, t: 0, life: rand(1, 2), r: rand(3, 5.5) * u, gold: true, coin: true });
          fox.pose = 'wow'; fox.poseT = 0.6; if (sound) { sound.chime(); sound.zap(); }
          if (env.onChase) env.onChase(ch.bags, ch.total);
        } else if (sh && ch.started && ch.state === 'find' && !(sh.cool > 0) && Math.hypot(sh.x - fox.x, sh.y - fox.y) < SPOT_R * u && !(kelp.some((kp) => kp.layer === 2 && Math.abs(kp.x - fox.x) < 70 * u) && fox.y > floorY(fox.x) - 240 * u)) {
          wake(); if (env.onSpotted) env.onSpotted(); // he guards the wreck now: too close and he comes for him, gold or not
        }
        if (ch.carry && Math.abs(fox.x - boat.x) < 170 * u && foxTop() < SURF + 120 * u) { // the gold goes over the side into the boat
          ch.carry = false; ch.bags++;
          for (let i = 0; i < 30; i++) { const a = rand(-Math.PI, 0), v = rand(80, 260) * u; sparks.push({ x: boat.x, y: SURF - 30 * u, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: rand(0.8, 1.6), r: rand(2.5, 4.5) * u, gold: true, coin: i % 2 === 0 }); }
          if (sh) { sh.chase = 0; sh.cool = 2.5; }
          if (ch.bags >= ch.total) { ch.state = 'won'; ch.time = ch.clock; guard(false); if (sound) sound.fanfare(); if (env.onWin) env.onWin(ch.time, ch.tries); }
          else { ch.state = 'find'; if (sound) sound.chime(); if (env.onBag) env.onBag(ch.bags, ch.total); }
        }
        for (const c of [coinsA, coinsB]) if (!d.finds.coins && Math.hypot(c.x - fox.x, floorY(c.x) - 30 * u - fox.y) < 110 * u) find('coins', c.x, floorY(c.x) - 30 * u);
      }
      { const ch = d.chal, sh = shark(); if (ch.started && ch.state !== 'won') ch.clock += dt; if (!swimming && ch.state === 'chase' && d.phase !== 'jump') { ch.state = 'find'; ch.carry = false; if (sh) { sh.chase = 0; sh.cool = 2; } } }
      if (chestOpen > 0) chestOpen = Math.min(1, chestOpen + dt * 0.8);
      if (pearlGone > 0) pearlGone = Math.min(1, pearlGone + dt * 1.2);
    };

    // ------------------------------------------------------------ drawing
    function drawKelp(ctx, kp, sx, dark) {
      const base = (kp.layer === 2 ? floorY(kp.x) : backY(kp.layer, kp.x)) + 8 * u, segs = 9, t = d.time, cols = dark ? ['#082a3f', '#0a3248', '#07283a'] : [['#2f6b45', '#4c9457'], ['#3b7d4e', '#62a862'], ['#2a6048', '#458a5c']][kp.hue];
      for (let blade = 0; blade < 2; blade++) {
        const hh = kp.h * (blade ? 0.72 : 1), off = blade ? kp.w * 1.1 : 0, pts = [];
        for (let i = 0; i <= segs; i++) { const f = i / segs; pts.push([sx + off + Math.sin(t * 0.9 + kp.ph + blade + f * 3.2) * 26 * u * f * f + Math.sin(t * 0.37 + kp.ph * 2) * 18 * u * f, base - hh * f]); }
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        const stroke = (w, col) => { ctx.strokeStyle = col; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) { const m = [(pts[i - 1][0] + pts[i][0]) / 2, (pts[i - 1][1] + pts[i][1]) / 2]; ctx.quadraticCurveTo(pts[i - 1][0], pts[i - 1][1], m[0], m[1]); } ctx.lineTo(pts[segs][0], pts[segs][1]); ctx.lineWidth = w; ctx.stroke(); };
        if (dark) stroke(kp.w * 1.35, cols[blade]);
        else { stroke(kp.w, cols[0]); stroke(kp.w * 0.34, cols[1]); for (let i = 2; i < segs; i += 2) { ctx.fillStyle = cols[blade ? 0 : 1]; ctx.beginPath(); ctx.ellipse(pts[i][0] + (i % 4 ? 1 : -1) * kp.w * 0.8, pts[i][1], kp.w * 0.9, kp.w * 0.42, (i % 4 ? 0.5 : -0.5), 0, TAU); ctx.fill(); } }
      }
    }
    const LIFT = [150, 70, 0, -40], DUNE = [0.4, 0.7, 1, 1];           // further away = higher up the screen, and flatter
    const backY = (L, wx) => H - 78 * u - LIFT[L] * u - dune(wx, DUNE[L]);
    const toScreen = (L, wx) => L === 2 ? wx - d.cam : (wx - d.cam) * PAR[L] + W * 0.5 * (1 - PAR[L]);
    function drawFloor(ctx, L, top, bot) { // a strip of dunes of a far layer
      const g = ctx.createLinearGradient(0, H - 200 * u - LIFT[L] * u, 0, H); g.addColorStop(0, top); g.addColorStop(1, bot);
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, H + 2);
      for (let x = 0; x <= W + 16; x += 16) ctx.lineTo(x, backY(L, (x - W * 0.5 * (1 - PAR[L])) / PAR[L] + d.cam));
      ctx.lineTo(W + 16, H + 2); ctx.closePath(); ctx.fill();
    }
    function drawBubble(ctx, x, y, r, a) {
      ctx.globalAlpha = a * 0.16; ctx.fillStyle = '#dff6ff'; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
      ctx.globalAlpha = a * 0.75; ctx.strokeStyle = '#eafaff'; ctx.lineWidth = Math.max(0.8, r * 0.16); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
      ctx.globalAlpha = a * 0.9; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x - r * 0.38, y - r * 0.38, Math.max(0.6, r * 0.22), 0, TAU); ctx.fill();
      ctx.globalAlpha = 1;
    }
    const mix = (c, k) => `rgb(${Math.round(lerp(c[0], FOG[0], k))},${Math.round(lerp(c[1], FOG[1], k))},${Math.round(lerp(c[2], FOG[2], k))})`;
    const PAR = [0.28, 0.58, 1, 1.55], TINT = [0.74, 0.44, 0.1, 0];

    // a bag of the shark's gold, held under his arm: a felt sack, tied at the neck, coins peeping out
    function drawSack(ctx, x, y, u) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(d.time * 3) * 0.12);
      ctx.fillStyle = '#8a5a30'; ctx.beginPath(); ctx.ellipse(0, 8 * u, 30 * u, 26 * u, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#a3703f'; ctx.beginPath(); ctx.ellipse(-8 * u, 2 * u, 14 * u, 12 * u, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#6e4524'; ctx.beginPath(); ctx.moveTo(-12 * u, -14 * u); ctx.lineTo(12 * u, -14 * u); ctx.lineTo(8 * u, -22 * u); ctx.lineTo(-8 * u, -22 * u); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#e8c46a'; ctx.lineWidth = 3 * u; ctx.beginPath(); ctx.moveTo(-13 * u, -13 * u); ctx.lineTo(13 * u, -13 * u); ctx.stroke();
      for (const [cx, cy] of [[-6, -26], [5, -28], [0, -32]]) { ctx.fillStyle = '#f5c84a'; ctx.beginPath(); ctx.ellipse(cx * u, cy * u, 7 * u, 4 * u, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#b8862a'; ctx.lineWidth = 1.2 * u; ctx.stroke(); }
      const tw = 0.5 + 0.5 * Math.sin(d.time * 5); ctx.globalAlpha = tw; ctx.fillStyle = '#fff'; star(ctx, 9 * u, -30 * u, 6 * u); ctx.restore();
    }
    // a red and white buoy bobbing on the surface: the edge of the reef round the wreck
    function drawBuoy(ctx, x, y, t) {
      ctx.save(); ctx.translate(x, y + Math.sin(t * 2.2) * 4 * u); ctx.rotate(Math.sin(t * 1.7) * 0.12);
      ctx.fillStyle = '#c94a3a'; ctx.beginPath(); ctx.ellipse(0, 0, 22 * u, 26 * u, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#f3ecdf'; ctx.fillRect(-22 * u, -6 * u, 44 * u, 10 * u);
      ctx.fillStyle = '#5b4a3a'; ctx.fillRect(-2 * u, -64 * u, 4 * u, 42 * u);
      ctx.fillStyle = '#e0573f'; ctx.beginPath(); ctx.moveTo(2 * u, -64 * u); ctx.lineTo(30 * u, -56 * u); ctx.lineTo(2 * u, -48 * u); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    // the felt boat picture, colour-matched to the felt sea and split along its near rim (the red stripe below the rim marks it)
    let boatL = null;
    // Timmy in the boat: at the wheel when it moves, leaning back into the wind when it goes fast, pointing at the buoys
    // when the boat is by the wreck, and stood easy (or waving) when it is still. Felt pictures only (dive-drive and the rest).
    let bpKey = 'stand', bpT = 0;
    function boatPose() {
      const art = (n) => env.art && env.art('dive-' + n);
      if (!art('drive') || !art('stand')) return null;
      const v = Math.abs(boat.v), near = Math.abs(boat.x - chest.x) < (NO_BOAT + 160) * u;
      let key = d.phase !== 'boat' ? 'stand' : v > 420 * u && art('speed') ? 'speed' : v > 40 * u ? 'drive' : near && art('point') && Math.floor(d.time / 3) % 2 ? 'point' : Math.floor(d.time / 4) % 2 ? 'wave' : 'stand';
      if (key !== bpKey && d.time - bpT > 0.45) { bpKey = key; bpT = d.time; } // no flicker as the speed hovers round a line
      if (bpKey === 'wave') return null;
      const sx = bpKey === 'point' ? (chest.x > boat.x ? 1 : -1) : fox.face, lean = bpKey === 'speed' ? -0.05 * sx : bpKey === 'drive' ? 0.02 * sx * Math.sin(d.time * 3) : 0;
      return { key: bpKey, im: art(bpKey), sx, rot: lean };
    }
    const boatL0 = () => (env.art && env.art('dive-boat') ? boatLayers(env.art('dive-boat')) : null);
    const boatWL = () => { const L = boatL0(); return L ? L.wl : BOAT_WL; };
    const boatRim = () => { const L = boatL0(); return L ? L.rim : BOAT_RIM; };
    function boatLayers(art) {
      if (boatL && boatL.art === art) return boatL;
      const w = art.width, h = art.height, mk = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
      const back = mk(), bg = back.getContext('2d'); bg.filter = 'saturate(0.82) brightness(0.9) sepia(0.12) contrast(0.96)'; bg.drawImage(art, 0, 0); bg.filter = 'none';
      const raw = mk().getContext('2d'); raw.drawImage(art, 0, 0); const px = raw.getImageData(0, 0, w, h).data;
      const cut = new Float32Array(w).fill(-1), y0 = Math.floor(h * 0.36), y1 = Math.floor(h * 0.66), rim = Math.round(h * 0.075);
      // the near rim is a caramel-brown cord along the top of the hull; the first brown from the top in each column is it (an older picture marks it with a red stripe just below)
      const brown = (i) => px[i + 3] > 200 && px[i] > 110 && px[i] < 225 && px[i + 1] > 55 && px[i + 1] < 150 && px[i + 2] < 100 && px[i] - px[i + 1] > 30 && px[i] - px[i + 1] < 110 && px[i + 1] - px[i + 2] > 15;
      let hits = 0; for (let x = 0; x < w; x++) for (let y = Math.floor(h * 0.18); y < Math.floor(h * 0.7); y++) { if (brown((y * w + x) * 4)) { cut[x] = y - 2; hits++; break; } }
      if (hits < w * 0.4) { cut.fill(-1); for (let x = 0; x < w; x++) for (let y = y0; y < y1; y++) { const i = (y * w + x) * 4; if (px[i + 3] > 200 && px[i] > 150 && px[i + 1] < 120 && px[i + 2] < 110 && px[i] - px[i + 1] > 70) { cut[x] = y - rim; break; } } }
      let last = -1; for (let x = 0; x < w; x++) { if (cut[x] >= 0) last = cut[x]; else if (last >= 0) cut[x] = last; }
      last = -1; for (let x = w - 1; x >= 0; x--) { if (cut[x] >= 0 && last < 0) last = cut[x]; if (cut[x] < 0) cut[x] = last < 0 ? h * 0.5 : last; }
      const sm = new Float32Array(w); for (let x = 0; x < w; x++) { let a = 0, n = 0; for (let k = -12; k <= 12; k++) { const j = x + k; if (j >= 0 && j < w) { a += cut[j]; n++; } } sm[x] = a / n; }
      const front = mk(), fg = front.getContext('2d'); fg.drawImage(back, 0, 0); fg.globalCompositeOperation = 'destination-out'; fg.beginPath(); fg.moveTo(0, 0); for (let x = 0; x < w; x++) fg.lineTo(x, sm[x]); fg.lineTo(w, 0); fg.closePath(); fg.fill();
      // where the hull meets the water, end to end (for the foam line)
      // the waterline: the top of the navy bottom paint, in the middle part of the hull (the motor and bow left out)
      const navy = (i) => px[i + 3] > 200 && px[i + 2] > px[i] + 12 && px[i] < 110 && px[i + 1] < 110;
      const tops = []; for (let x = Math.floor(w * 0.3); x < w * 0.7; x += 3) { for (let y = Math.max(0, Math.round(sm[x])); y < h; y++) if (navy((y * w + x) * 4)) { tops.push(y); break; } }
      tops.sort((a, b) => a - b); const wlPx = tops.length > 20 ? tops[Math.floor(tops.length / 2)] + 0.012 * h : h * BOAT_WL;
      const rimPx = [...sm].slice(Math.floor(w * 0.3), Math.floor(w * 0.7)).sort((a, b) => a - b)[Math.floor(w * 0.2)];
      // a steering wheel built into the boat (black wool above the near rim, ahead of the middle): it gets a layer of its own,
      // drawn over Timmy, so his paws are on it
      let wheel = null; {
        const m = new Uint8Array(w * h); let n = 0, sx = 0, sy = 0, top = h;
        for (let y = 0; y < h; y++) for (let x = Math.floor(w * 0.3); x < w * 0.92; x++) { const i = (y * w + x) * 4; if (y < sm[x] - 2 && px[i + 3] > 128 && px[i] + px[i + 1] + px[i + 2] < 150) { m[y * w + x] = 1; n++; sx += x; sy += y; if (y < top) top = y; } }
        if (n > w * h * 0.002) {
          const c = mk(), cg = c.getContext('2d'), id = cg.createImageData(w, h), bd = back.getContext('2d').getImageData(0, 0, w, h).data, r = 3;
          for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let hit = 0; for (let k = -r; k <= r && !hit; k++) for (let j = -r; j <= r; j++) { const yy = y + k, xx = x + j; if (yy >= 0 && yy < h && xx >= 0 && xx < w && m[yy * w + xx] && y < sm[x]) { hit = 1; break; } } if (hit) { const i = (y * w + x) * 4; id.data[i] = bd[i]; id.data[i + 1] = bd[i + 1]; id.data[i + 2] = bd[i + 2]; id.data[i + 3] = bd[i + 3]; } }
          cg.putImageData(id, 0, 0); wheel = { canvas: c, x: sx / n / w, top: top / h, y: sy / n / h };
        }
      }
      const wr = Math.min(h - 1, Math.round(wlPx)); let x0 = -1, x1 = -1; for (let x = 0; x < w; x++) if (px[(wr * w + x) * 4 + 3] > 128) { if (x0 < 0) x0 = x; x1 = x; }
      return (boatL = { art, back, front, wheel, wl: wlPx / h, rim: (wlPx - rimPx) * BOAT_W / w, wl0: x0 < 0 ? 0.1 : x0 / w, wl1: x1 < 0 ? 0.9 : x1 / w, tmpB: document.createElement('canvas'), tmpF: document.createElement('canvas') });
    }
    // the little speedboat, drawn from its side: x at its middle, y on the waterline. With a felt picture (dive-boat) that is used.
    function drawBoat(ctx, x, y, dir, tilt, part = 'all') {
      const art = env.art && env.art('dive-boat');
      ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1); ctx.rotate(tilt);
      if (art) { // a back layer (the whole boat) and a front layer (the near side of the hull) with Timmy drawn in between: he stands inside it
        const L = boatLayers(art), w = BOAT_W * u, h = w * art.height / art.width, im = part === 'front' ? L.front : L.back;
        if (part === 'front' || part === 'back') {
          const q = Math.min(2, art.width / w), ow = Math.ceil(w * q), oh = Math.ceil(h * q);
          const oc = part === 'front' ? L.tmpF : L.tmpB; if (oc.width !== ow || oc.height !== oh) { oc.width = ow; oc.height = oh; }
          const g = oc.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, ow, oh); g.imageSmoothingEnabled = true; g.drawImage(im, 0, 0, ow, oh);
          // below the water the hull is seen through the sea: the waterline stays level with the sea as the boat tips, ripples
          // a little, and under it the hull goes dark blue and fades into the water towards the keel
          const wy = oh * L.wl, tt = Math.tan(tilt), sub = () => { g.beginPath(); g.moveTo(0, oh + 4); for (let i = 0; i <= 48; i++) { const X = ow * i / 48, xl = X / q - w / 2; g.lineTo(X, wy - xl * tt * q + Math.sin(i / 48 * TAU * 2.5 + d.time * 2.6) * 2.2 * u * q); } g.lineTo(ow, oh + 4); g.closePath(); };
          g.globalCompositeOperation = 'source-atop'; let gr = g.createLinearGradient(0, wy - 10 * q, 0, oh); gr.addColorStop(0, 'rgba(16,92,140,0.5)'); gr.addColorStop(1, 'rgba(8,52,96,0.72)'); g.fillStyle = gr; sub(); g.fill();
          g.globalCompositeOperation = 'destination-out'; gr = g.createLinearGradient(0, wy - 10 * q, 0, oh); gr.addColorStop(0, 'rgba(0,0,0,0.3)'); gr.addColorStop(1, 'rgba(0,0,0,0.78)'); g.fillStyle = gr; sub(); g.fill();
          g.globalCompositeOperation = 'source-over';
          ctx.imageSmoothingEnabled = true; ctx.drawImage(oc, -w / 2, -h * L.wl, w, h);
          if (part === 'front' && L.wheel) ctx.drawImage(L.wheel.canvas, -w / 2, -h * L.wl, w, h);
          if (part === 'front') { // a line of foam where the hull cuts the water, level with the sea
            const xa = (L.wl0 - 0.5) * w + 6 * u, xb = (L.wl1 - 0.5) * w - 6 * u, n = Math.max(8, Math.round((xb - xa) / (9 * u)));
            ctx.fillStyle = 'rgba(255,255,255,0.5)';
            for (let i = 0; i <= n; i++) { const xl = lerp(xa, xb, i / n), yl = -xl * tt + Math.sin(i * 1.7 + d.time * 4) * 1.2 * u; ctx.beginPath(); ctx.ellipse(xl, yl, (8 + 2.5 * Math.sin(i * 2.3 + d.time * 3)) * u, 2.6 * u, 0, 0, TAU); ctx.fill(); }
          }
        }
        ctx.restore(); return;
      }
      if (part === 'back') { ctx.restore(); return; } // the drawn boat has no inside: Timmy stands behind it, so it all goes in front
      const k = u * 1.45, t = d.time;
      const hull = () => { ctx.beginPath(); ctx.moveTo(-122 * k, -44 * k); ctx.bezierCurveTo(-20 * k, -46 * k, 90 * k, -50 * k, 162 * k, -64 * k); ctx.bezierCurveTo(150 * k, -30 * k, 118 * k, 2 * k, 66 * k, 16 * k); ctx.bezierCurveTo(10 * k, 22 * k, -70 * k, 22 * k, -112 * k, 18 * k); ctx.lineTo(-124 * k, -40 * k); ctx.closePath(); };
      // the outboard motor at the back: a white cowling, a red band, the leg down into the water
      ctx.fillStyle = '#20242c'; ctx.fillRect(-148 * k, -8 * k, 10 * k, 40 * k);
      let g = ctx.createLinearGradient(-162 * k, 0, -126 * k, 0); g.addColorStop(0, '#d9dde2'); g.addColorStop(0.5, '#ffffff'); g.addColorStop(1, '#b8bec6');
      ctx.fillStyle = g; rr(ctx, -164 * k, -66 * k, 40 * k, 52 * k, 12 * k); ctx.fill(); ctx.fillStyle = '#d8392b'; ctx.fillRect(-164 * k, -42 * k, 40 * k, 7 * k);
      ctx.strokeStyle = 'rgba(40,40,50,0.35)'; ctx.lineWidth = 1.5 * k; rr(ctx, -164 * k, -66 * k, 40 * k, 52 * k, 12 * k); ctx.stroke();
      // the hull: glossy white topsides, a navy bottom, a red boot stripe, shading for roundness
      hull(); g = ctx.createLinearGradient(0, -64 * k, 0, 22 * k); g.addColorStop(0, '#ffffff'); g.addColorStop(0.45, '#f1f3f5'); g.addColorStop(1, '#c9d0d8'); ctx.fillStyle = g; ctx.fill();
      ctx.save(); hull(); ctx.clip();
      ctx.fillStyle = '#1d3557'; ctx.beginPath(); ctx.moveTo(-140 * k, -6 * k); ctx.bezierCurveTo(-20 * k, -8 * k, 90 * k, -14 * k, 170 * k, -34 * k); ctx.lineTo(170 * k, 40 * k); ctx.lineTo(-140 * k, 40 * k); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#e63946'; ctx.lineWidth = 5 * k; ctx.beginPath(); ctx.moveTo(-140 * k, -12 * k); ctx.bezierCurveTo(-20 * k, -14 * k, 90 * k, -20 * k, 170 * k, -40 * k); ctx.stroke();
      ctx.strokeStyle = '#e63946'; ctx.lineWidth = 2.2 * k; ctx.beginPath(); ctx.moveTo(-122 * k, -32 * k); ctx.bezierCurveTo(-20 * k, -34 * k, 80 * k, -38 * k, 150 * k, -52 * k); ctx.stroke();
      g = ctx.createLinearGradient(0, -64 * k, 0, 20 * k); g.addColorStop(0, 'rgba(255,255,255,0.55)'); g.addColorStop(0.35, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,10,30,0.25)'); ctx.fillStyle = g; ctx.fillRect(-140 * k, -70 * k, 320 * k, 100 * k);
      ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.ellipse(40 * k, -36 * k, 70 * k, 3 * k, -0.06, 0, TAU); ctx.fill(); // a shine along the side
      ctx.fillStyle = '#1d3557'; ctx.font = `bold ${Math.round(13 * k)}px sans-serif`; ctx.textAlign = 'center'; ctx.save(); ctx.scale(dir, 1); ctx.fillText('FOX 1', dir * 70 * k, -21 * k); ctx.restore();
      ctx.restore();
      ctx.strokeStyle = 'rgba(30,40,60,0.45)'; ctx.lineWidth = 1.6 * k; hull(); ctx.stroke();
      // a teak deck rim along the top
      ctx.strokeStyle = '#a0612f'; ctx.lineWidth = 6 * k; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-121 * k, -46 * k); ctx.bezierCurveTo(-20 * k, -48 * k, 90 * k, -52 * k, 160 * k, -66 * k); ctx.stroke();
      ctx.strokeStyle = '#d49a5c'; ctx.lineWidth = 1.6 * k; ctx.beginPath(); ctx.moveTo(-121 * k, -48 * k); ctx.bezierCurveTo(-20 * k, -50 * k, 90 * k, -54 * k, 160 * k, -68 * k); ctx.stroke();
      // a chrome bow rail
      ctx.strokeStyle = '#cfd6dd'; ctx.lineWidth = 2.6 * k; ctx.beginPath(); ctx.moveTo(98 * k, -56 * k); ctx.lineTo(98 * k, -72 * k); ctx.quadraticCurveTo(130 * k, -76 * k, 152 * k, -82 * k); ctx.lineTo(156 * k, -68 * k); ctx.stroke();
      // the wraparound windscreen, tinted, in a chrome frame
      ctx.beginPath(); ctx.moveTo(34 * k, -52 * k); ctx.lineTo(52 * k, -100 * k); ctx.quadraticCurveTo(70 * k, -104 * k, 84 * k, -96 * k); ctx.lineTo(92 * k, -55 * k); ctx.closePath();
      g = ctx.createLinearGradient(40 * k, -100 * k, 90 * k, -54 * k); g.addColorStop(0, 'rgba(120,190,230,0.55)'); g.addColorStop(0.5, 'rgba(200,235,250,0.35)'); g.addColorStop(1, 'rgba(60,120,170,0.55)'); ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = '#dfe5ea'; ctx.lineWidth = 3 * k; ctx.lineJoin = 'round'; ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2 * k; ctx.beginPath(); ctx.moveTo(52 * k, -90 * k); ctx.lineTo(60 * k, -66 * k); ctx.stroke();
      // the steering wheel
      ctx.strokeStyle = '#2b2b2b'; ctx.lineWidth = 3.5 * k; ctx.beginPath(); ctx.ellipse(24 * k, -70 * k, 5 * k, 13 * k, -0.35, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.moveTo(24 * k, -70 * k); ctx.lineTo(36 * k, -54 * k); ctx.stroke();
      // the part under water looks under water
      ctx.save(); hull(); ctx.clip(); ctx.fillStyle = 'rgba(30,130,180,0.45)'; ctx.fillRect(-170 * k, 2 * k + Math.sin(t * 2.4) * 2 * k, 360 * k, 60 * k); ctx.restore();
      ctx.restore();
    }
    function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
    const wave = (x, t) => Math.sin(x / 70 + t * 3) * 7 * u + Math.sin(x / 23 + t * 5) * 2.5 * u;
    // above the water: the sky, the boat with Timmy in it, spray, and the bottles bobbing on the waves
    function drawSky(ctx, level) {
      const a = d.phase === 'board' || d.phase === 'land' ? 0 : d.phase === 'rise' ? ease(d.t / (RISE * 0.8)) : d.phase === 'drain' ? 1 - ease((d.t - RISE * 0.3) / (RISE * 0.7)) : 1;
      if (a <= 0) return;
      const t = d.time, top = Math.min(level, H) + 12 * u;
      ctx.save(); ctx.globalAlpha = a;
      const g = ctx.createLinearGradient(0, 0, 0, Math.max(SURF, top)); g.addColorStop(0, '#7cc4ee'); g.addColorStop(0.7, '#c4e8f8'); g.addColorStop(1, '#f2fbff');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, top);
      const sx = W * 0.82 - d.cam * 0.02, sy = SURF * 0.36; let sg = ctx.createRadialGradient(sx, sy, 4, sx, sy, 150 * u); sg.addColorStop(0, 'rgba(255,250,215,0.95)'); sg.addColorStop(0.22, 'rgba(255,244,190,0.7)'); sg.addColorStop(1, 'rgba(255,244,190,0)'); ctx.fillStyle = sg; ctx.fillRect(sx - 160 * u, sy - 160 * u, 320 * u, 320 * u);
      ctx.imageSmoothingEnabled = true;
      for (let i = 0; i < 6; i++) { // clouds drifting, far away
        const span = W + 500 * u, cx = (((i * 0.19 + 0.05) * span - d.cam * 0.06 - t * (4 + i % 3 * 2) * u) % span + span) % span - 250 * u, cy = SURF * (0.2 + 0.11 * (i % 4)), h = (46 + 16 * (i % 3)) * u;
        const art = env.art && env.art('cloud-' + (i % 6 + 1));
        if (art) { const w = h * art.width / art.height; ctx.globalAlpha = a * 0.92; ctx.drawImage(art, cx - w / 2, cy - h / 2, w, h); }
        else { ctx.globalAlpha = a * 0.9; ctx.fillStyle = '#ffffff'; for (const [ox, oy, r] of [[-1, 0.15, 0.55], [0, -0.1, 0.75], [1, 0.15, 0.5], [0.45, 0.25, 0.6], [-0.5, 0.25, 0.6]]) { ctx.beginPath(); ctx.arc(cx + ox * h * 0.8, cy + oy * h, r * h * 0.7, 0, TAU); ctx.fill(); } }
      }
      ctx.restore();
    }
    function drawTop(ctx, level) {
      const t = d.time, cam = d.cam, onDock = level > GY, wl = Math.min(level, GY), smooth = ctx.imageSmoothingEnabled;
      ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      const afloat = !onDock, bx = boat.x - cam, bob = afloat ? wave(bx, t) * 0.5 : 0;
      const tilt = afloat ? -0.15 * clamp(Math.abs(boat.v) / (600 * u), 0, 1) + Math.sin(t * 1.7) * 0.025 : 0;
      const pop = d.phase === 'board' ? ease(d.t / 0.3) : d.phase === 'land' ? 1 - ease((d.t - 0.95) / 0.15) : 1;   // the boat pops up at the start, and away at the end
      // foam it leaves behind
      for (const f of foam) { ctx.globalAlpha = 0.5 * (1 - f.t / 1.8); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(f.x - cam, wl + wave(f.x - cam, t) + 3 * u, f.w * (1 + f.t), 4 * u, 0, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1;
      // Timmy: in the boat he stands behind its side; jumping and climbing he is drawn whole
      const inBoat = d.phase === 'rise' || d.phase === 'boat' || d.phase === 'drain';
      const drawFox = () => {
        if (d.phase === 'swim') return;
        if (d.phase === 'jump') { const k = clamp(d.t / 0.8, 0, 1), im = pic('swim1'), h = im.pixel ? size('fox') : 330 * u * im.height / im.width; put(ctx, im, fox.x - cam, fox.y, h, { sx: fox.face, rot: fox.face * lerp(-0.7, 1.15, k) }); return; }
        const key = d.phase === 'boat' && Math.abs(boat.v) < 40 * u && Math.floor(t / 4) % 2 ? 'wave' : d.phase === 'board' || d.phase === 'land' || d.phase === 'climb' ? 'wow' : 'wave', im = pic(key);
        ctx.save(); if (inBoat) { ctx.beginPath(); ctx.rect(0, 0, W, wl + bob - 12 * u); ctx.clip(); }
        const bp = inBoat && !im.pixel && boatPose();
        if (bp) { // felt boat poses, side on: drawn by the head, which stays where the waving picture's head is
          const hw = HUP * im.width / im.height, bh = HUP * bp.im.height / 450, bw = bh * bp.im.width / bp.im.height, L = boatL0();
          let x = fox.x - cam + (BOAT_POSE.wave - 0.5) * hw * fox.face, y = fox.y + bob - HUP / 2;
          const hands = BOAT_HANDS[bp.key], art = env.art('dive-boat');
          if (hands && L && L.wheel && art) { // at the wheel: his paws on its rim, wherever the boat's wheel is
            const W0 = BOAT_W * u, H0 = W0 * art.height / art.width, wx = bx + boat.dir * (L.wheel.x - 0.5) * W0, wy = wl + bob - (L.wl - L.wheel.y) * H0;
            x = wx - bp.sx * (hands[0] - BOAT_POSE[bp.key]) * bw;
            y = clamp(wy - hands[1] * bh, y - 0.1 * HUP, y + 0.1 * HUP);
          }
          put(ctx, bp.im, x, y, bh, { sx: bp.sx, ax: BOAT_POSE[bp.key], ay: 0, rot: bp.rot });
        } else put(ctx, im, fox.x - cam, fox.y + (inBoat ? bob : 0), HUP * (im.pixel ? 0.95 : 1), { sx: fox.face });
        ctx.restore();
      };
      if (pop > 0.02) {
        for (const side of [-1, 1]) { const bxx = chest.x + side * NO_BOAT * u - cam; if (bxx > -60 && bxx < W + 60) drawBuoy(ctx, bxx, wl + wave(bxx, t), t + side); }
        const aboard = inBoat || (d.phase === 'board' && d.t > 0.85) || (d.phase === 'land' && d.t < 0.45);
        const boatPart = (part) => { ctx.save(); ctx.globalAlpha = pop; ctx.translate(bx, wl + bob); ctx.scale(pop, pop); ctx.translate(-bx, -(wl + bob)); drawBoat(ctx, bx, wl + bob - (onDock ? 22 * u : 0), boat.dir, tilt, part); ctx.restore(); };
        if (aboard) { boatPart('back'); drawFox(); boatPart('front'); }
        else { boatPart('back'); boatPart('front'); drawFox(); }
      } else drawFox();
      ctx.fillStyle = '#ffffff'; for (const q of spray) { ctx.globalAlpha = clamp(1 - q.t / 1.2, 0, 1) * 0.9; ctx.beginPath(); ctx.arc(q.x - cam, q.y, q.r, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1;
      // under water and the boat is out of sight: a little flag shows which way it is
      if (d.phase === 'swim' && (bx < 40 || bx > W - 40)) { const left = bx < 40, ax = left ? 34 * u : W - 34 * u, ay = SURF + 34 * u; ctx.globalAlpha = 0.85; ctx.fillStyle = '#fff6dc'; ctx.beginPath(); ctx.moveTo(ax + (left ? -16 : 16) * u, ay); ctx.lineTo(ax + (left ? 6 : -6) * u, ay - 12 * u); ctx.lineTo(ax + (left ? 6 : -6) * u, ay + 12 * u); ctx.closePath(); ctx.fill(); ctx.font = `${Math.round(20 * u)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('🚤', ax + (left ? 30 : -30) * u, ay); ctx.globalAlpha = 1; }
      ctx.imageSmoothingEnabled = smooth; ctx.restore();
    }
    // the missions' things on the sea bed and in the water

    d.draw = (ctx) => {
      const level = waterLevel();
      drawSky(ctx, level);
      if (level < H) drawSea(ctx, level);
      drawTop(ctx, level);
      if (d.flash > 0) { ctx.save(); ctx.globalAlpha = d.flash * 0.75; ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H); ctx.restore(); }
    };
    function drawSea(ctx, level) {
      const t = d.time, cam = d.cam;
      ctx.save();
      const smooth = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      { ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(0, level); for (let x = 0; x <= W + 20; x += 20) ctx.lineTo(x, level + wave(x, t)); ctx.lineTo(W + 20, H); ctx.closePath(); ctx.clip(); }

      // --- the water itself
      let g = ctx.createLinearGradient(0, level, 0, H); g.addColorStop(0, '#48c2d8'); g.addColorStop(0.22, '#1f93bd'); g.addColorStop(0.6, '#12679c'); g.addColorStop(1, '#0a2f5e');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      // --- sunbeams
      ctx.globalCompositeOperation = 'lighter';
      for (const r of rays) {
        const x0 = ((r.x * W - cam * 0.12) % (W * 1.5) + W * 1.5) % (W * 1.5) - W * 0.25 + Math.sin(t * r.sp + r.ph) * 30 * u, sl = H * 0.38, w0 = r.w * u, w1 = w0 * 2.6;
        g = ctx.createLinearGradient(0, level, 0, H * 0.95); g.addColorStop(0, `rgba(190,240,255,${r.a * (0.7 + 0.3 * Math.sin(t * r.sp * 2 + r.ph))})`); g.addColorStop(1, 'rgba(190,240,255,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x0, level); ctx.lineTo(x0 + w0, level); ctx.lineTo(x0 + sl + w1, H * 0.95); ctx.lineTo(x0 + sl, H * 0.95); ctx.closePath(); ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';

      const layerProps = (L) => {
        const par = PAR[L];
        for (const p of props) {
          if (p.layer !== L) continue;
          const sx = toScreen(L, p.x), im = L === 3 ? blurred(p.name) : tinted(p.name, TINT[L]);
          const w = p.h * im.width / im.height; if (sx < -w || sx > W + w) continue;
          const fy = L === 2 ? floorY(p.x) : backY(L, p.x);
          if (p.name === 'chest' && L === 2 && chestOpen > 0) { const gl = ctx.createRadialGradient(sx, fy - p.h * 0.7, 4, sx, fy - p.h * 0.7, p.h * 1.6); gl.addColorStop(0, `rgba(255,220,110,${0.55 * chestOpen})`); gl.addColorStop(1, 'rgba(255,220,110,0)'); ctx.fillStyle = gl; ctx.fillRect(sx - p.h * 1.7, fy - p.h * 2.4, p.h * 3.4, p.h * 2.6); }
          if (p.name === 'statue' && L === 2) { const gl = ctx.createRadialGradient(sx, fy - p.h * 0.55, 4, sx, fy - p.h * 0.55, p.h * 1.1); const a = 0.2 + 0.12 * Math.sin(t * 2); gl.addColorStop(0, `rgba(255,225,130,${a})`); gl.addColorStop(1, 'rgba(255,225,130,0)'); ctx.fillStyle = gl; ctx.fillRect(sx - p.h * 1.2, fy - p.h * 1.7, p.h * 2.4, p.h * 2.2); }
          const shake = p.name === 'chest' && L === 2 && chestOpen > 0 && chestOpen < 0.5 ? Math.sin(t * 40) * 0.04 : 0;
          put(ctx, im, sx, fy + p.sink, p.h * (im.grow || 1), { ay: 1, flip: p.flip, rot: p.rot + shake });
          if (p.name === 'clam' && L === 2 && pearlGone < 1) { const tw = 0.5 + 0.5 * Math.sin(t * 3); ctx.globalAlpha = (1 - pearlGone) * (0.35 + 0.4 * tw); ctx.fillStyle = '#fff'; star(ctx, sx + 2 * u, fy + p.sink - p.h * 0.42, 14 * u * (0.7 + 0.5 * tw)); ctx.globalAlpha = 1; }
        }
        if (L === 2) for (const s of still) { const sx = s.x - cam; if (sx > -80 && sx < W + 80) put(ctx, pic(s.name), sx, floorY(s.x) - s.lift * u, size(s.name), { rot: s.rot }); }
      };
      const layerKelp = (L) => { for (const kp of kelp) { if (kp.layer !== L) continue; const sx = toScreen(L, kp.x); if (sx < -120 || sx > W + 120) continue; ctx.globalAlpha = L === 1 ? 0.6 : L === 3 ? 0.9 : 1; drawKelp(ctx, kp, sx, L === 3); ctx.globalAlpha = 1; } };
      const layerFish = (L) => {
        const par = PAR[L];
        for (const f of fish) {
          if (f.layer !== L) continue;
          const sx = toScreen(L, f.x); if (sx < -300 * u || sx > W + 300 * u) continue;
          const im = tinted(f.name, TINT[L]), h = size(f.name) * (f.s || 1) * (L === 0 ? 0.6 : L === 1 ? 0.8 : 1);
          if (f.kind === 'jelly') {
            const pulse = Math.sin(f.ph * 2.3); const gl = ctx.createRadialGradient(sx, f.y - h * 0.2, 2, sx, f.y - h * 0.2, h * 0.8); gl.addColorStop(0, `rgba(255,170,220,${0.22 + (f.bump > 2 ? 0.4 : 0)})`); gl.addColorStop(1, 'rgba(255,170,220,0)');
            ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = gl; ctx.fillRect(sx - h, f.y - h, h * 2, h * 2); ctx.globalCompositeOperation = 'source-over';
            put(ctx, im, sx, f.y, h * f.s, { sx: 1 - 0.07 * pulse, sy: 1 + 0.08 * pulse, rot: Math.sin(f.ph * 0.7) * 0.06 });
          } else if (f.kind === 'octo') put(ctx, im, sx, f.y, h, { rot: Math.sin(f.ph * 1.5) * 0.05 - 0.3 * f.away, sy: 1 + 0.04 * Math.sin(f.ph * 2.2) });
          else if (f.kind === 'seahorse') put(ctx, im, sx, f.y, h, { flip: f.dir !== facing('seahorse'), rot: Math.sin(f.ph * 1.1) * 0.08 });
          else if (f.kind === 'crab') put(ctx, im, sx, f.y, h, { rot: Math.sin(f.ph) * 0.07 });
          else {
            const flip = f.dir !== facing(f.name), big = f.name === 'manta' || f.name === 'turtle' || f.name === 'shark';
            const wig = Math.sin((f.ph || f.a * 6) * (big ? 1.6 : 7)) * (big ? 0.035 : 0.06), puff = 1 + 0.55 * (f.puff || 0);
            put(ctx, im, sx, f.y, h * puff, { flip, rot: wig * (flip ? -1 : 1), sy: f.name === 'manta' ? 1 + 0.08 * Math.sin(f.ph * 1.6) : 1 });
          }
        }
      };

      // --- far away, then the middle distance
      drawFloor(ctx, 0, mix([150, 170, 160], 0.78), mix([60, 90, 110], 0.8)); layerProps(0); layerFish(0);
      ctx.fillStyle = 'rgba(20,104,158,0.18)'; ctx.fillRect(0, 0, W, H);
      drawFloor(ctx, 1, mix([190, 180, 140], 0.5), mix([80, 100, 110], 0.6)); layerKelp(1); layerProps(1); layerFish(1);
      ctx.fillStyle = 'rgba(20,104,158,0.12)'; ctx.fillRect(0, 0, W, H);

      // --- the sand he swims over, with the light net playing on it
      ctx.save();
      ctx.beginPath(); ctx.moveTo(0, H + 2); for (let x = 0; x <= W + 12; x += 12) ctx.lineTo(x, floorY(x + cam)); ctx.lineTo(W + 12, H + 2); ctx.closePath();
      g = ctx.createLinearGradient(0, H - 150 * u, 0, H); g.addColorStop(0, '#d8c996'); g.addColorStop(0.5, '#bfae84'); g.addColorStop(1, '#8f8a78'); ctx.fillStyle = g; ctx.fill(); ctx.clip();
      const gp = ctx.createPattern(grain(), 'repeat'); ctx.save(); ctx.translate(-cam % 256, 0); ctx.fillStyle = gp; ctx.globalAlpha = 0.9; ctx.fillRect(-256, H - 200 * u, W + 768, 200 * u + 4); ctx.restore();
      ctx.strokeStyle = 'rgba(255,248,225,0.22)'; ctx.lineWidth = 2 * u; ctx.lineCap = 'round';
      for (let i = Math.floor(cam / 90) - 1; i < (cam + W) / 90 + 1; i++) { const wx = i * 90 + (i * 37 % 50), y = floorY(wx) + (18 + (i * 53 % 44)) * u; ctx.beginPath(); ctx.moveTo(wx - cam, y); ctx.quadraticCurveTo(wx - cam + 26 * u, y - 5 * u, wx - cam + 56 * u, y); ctx.stroke(); }
      ctx.globalCompositeOperation = 'lighter'; ctx.imageSmoothingEnabled = true;
      const ct = caustics(), cs = 2.6 * u * 160;
      for (const [vx, vy, a] of [[14, 6, 0.2], [-9, 9, 0.14]]) { ctx.globalAlpha = a; const ox = ((-cam + t * vx) % cs + cs) % cs - cs, oy = ((t * vy) % cs + cs) % cs - cs; for (let x = ox; x < W; x += cs) for (let y = H - 190 * u + oy; y < H; y += cs) ctx.drawImage(ct, x, y, cs, cs); }
      ctx.restore();
      ctx.fillStyle = 'rgba(16,88,140,0.16)'; ctx.fillRect(0, H - 170 * u, W, 170 * u); // the sand is under water too

      layerKelp(2); layerProps(2);
      { const bx = boat.x - cam; if (d.under() && bx > -40 && bx < W + 40) { ctx.strokeStyle = 'rgba(240,230,200,0.55)'; ctx.lineWidth = 2 * u; ctx.beginPath(); ctx.moveTo(bx - 60 * u, level + 14 * u); ctx.quadraticCurveTo(bx - 90 * u + Math.sin(t) * 14 * u, (level + floorY(boat.x)) / 2, bx - 70 * u, floorY(boat.x - 70 * u) - 4 * u); ctx.stroke(); } } // the anchor rope
      for (const s of ink) { ctx.globalAlpha = 0.5 * (1 - s.t / s.life); ctx.fillStyle = '#1b1430'; ctx.beginPath(); ctx.arc(s.x - cam, s.y, s.r, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1;
      layerFish(2);
      drawMission(ctx, cam, t);

      // --- Timmy
      if (d.phase === 'swim') {
        const p = foxPose();
        if (fox.zap > 0 && Math.floor(fox.zap * 20) % 2) ctx.filter = 'brightness(1.8)';
        const im = pic(p.name);
        if (p.key === 'swim' && !im.pixel) putSwim(ctx, im, fox.x - cam, fox.y + fox.bob, p.h, p.sx, p.rot, fox.kick * TAU / 4);
        else put(ctx, im, fox.x - cam, fox.y + fox.bob, p.h, { sx: p.sx, rot: p.rot });
        ctx.filter = 'none';
      }
      if (d.chal.carry && d.phase === 'swim') drawSack(ctx, fox.x - cam + fox.face * 70 * u, fox.y + fox.bob + 46 * u, u);
      for (const b of bubbles) { const sx = b.x - cam; if (sx > -20 && sx < W + 20) drawBubble(ctx, sx, b.y, b.r, clamp(b.t * 6, 0, 1) * clamp((b.y - level - 8 * u) / (50 * u), 0, 1)); }
      for (const s of sparks) { const a = 1 - s.t / s.life; ctx.globalAlpha = a; ctx.fillStyle = s.gold ? '#ffd966' : '#ffffff'; if (s.coin) { ctx.beginPath(); ctx.ellipse(s.x - cam, s.y, s.r, s.r * Math.abs(Math.cos(s.t * 9)), 0, 0, TAU); ctx.fill(); } else star(ctx, s.x - cam, s.y, s.r * 2.2); } ctx.globalAlpha = 1;

      if (d.chal.state === 'chase') {
        const sh = shark(), md = d.chal.mode; if (sh) { const sx = sh.x - cam, big = md === 'wind'; ctx.globalAlpha = big ? 1 : 0.55 + 0.3 * Math.sin(t * 12); ctx.fillStyle = big ? '#ff2a14' : '#ff7a5c'; ctx.font = `bold ${Math.round((big ? 58 : 30) * u)}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText(big ? '!!' : '!', sx + (big ? Math.sin(t * 70) * 3 * u : 0), sh.y - size('shark') * 0.55); ctx.globalAlpha = 1;
          if (md === 'wind') { ctx.save(); ctx.globalAlpha = 0.35 + 0.25 * Math.sin(t * 30); ctx.strokeStyle = '#ff3b22'; ctx.lineWidth = 6 * u; ctx.setLineDash([18 * u, 14 * u]); ctx.beginPath(); ctx.moveTo(sx, sh.y); const lx = fox.x - sh.x, ly = fox.y - sh.y, l = Math.hypot(lx, ly) || 1; ctx.lineTo(sx + lx / l * 520 * u, sh.y + ly / l * 520 * u); ctx.stroke(); ctx.restore(); } // the line he will lunge along
          if (md === 'lunge') { ctx.save(); ctx.globalAlpha = 0.5; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3 * u; for (let i = 0; i < 4; i++) { const oy = (i - 1.5) * 14 * u; ctx.beginPath(); ctx.moveTo(sx - d.chal.lx * 60 * u, sh.y + oy); ctx.lineTo(sx - d.chal.lx * 200 * u, sh.y + oy - d.chal.ly * 140 * u); ctx.stroke(); } ctx.restore(); } }
        const bx = boat.x - cam; if (bx > -40 && bx < W + 40) { const a = 0.35 + 0.25 * Math.sin(t * 6); const bg = ctx.createRadialGradient(bx, level, 4, bx, level, 150 * u); bg.addColorStop(0, `rgba(255,240,170,${a})`); bg.addColorStop(1, 'rgba(255,240,170,0)'); ctx.fillStyle = bg; ctx.fillRect(bx - 150 * u, level - 20 * u, 300 * u, 170 * u); }
      }
      // --- close to the glass: dark shapes drifting past, and the specks in the water
      layerProps(3); layerKelp(3);
      ctx.fillStyle = '#e8fbff'; for (const s of snow) { const sx = ((s.x - cam * 1.25) % (W * 1.6) + W * 1.6) % (W * 1.6) - W * 0.3; ctx.globalAlpha = s.a; ctx.beginPath(); ctx.arc(sx, s.y, s.r * u, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1;
      // --- deeper is darker; the edges fall away
      g = ctx.createLinearGradient(0, H * 0.45, 0, H); g.addColorStop(0, 'rgba(6,26,58,0)'); g.addColorStop(1, 'rgba(6,26,58,0.42)'); ctx.fillStyle = g; ctx.fillRect(0, H * 0.45, W, H * 0.55);
      g = ctx.createRadialGradient(W / 2, H * 0.48, Math.min(W, H) * 0.42, W / 2, H * 0.48, Math.max(W, H) * 0.75); g.addColorStop(0, 'rgba(4,18,44,0)'); g.addColorStop(1, 'rgba(4,18,44,0.5)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      const edge = (x0, dir) => { const eg = ctx.createLinearGradient(x0, 0, x0 + dir * 260 * u, 0); eg.addColorStop(0, 'rgba(4,18,44,0.85)'); eg.addColorStop(1, 'rgba(4,18,44,0)'); ctx.fillStyle = eg; ctx.fillRect(Math.min(x0, x0 + dir * 260 * u), 0, 260 * u, H); };
      if (cam < 200 * u) edge(-cam, 1); if (cam > WW - W - 200 * u) edge(WW - cam, -1); // the ends of the sea
      if (d.chal.state === 'chase') { const near = clamp(1 - d.chal.gap / 500, 0, 1), a = (0.18 + 0.32 * near) * (0.6 + 0.4 * Math.sin(t * (6 + 6 * near))); const rg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.72); rg.addColorStop(0, 'rgba(200,20,20,0)'); rg.addColorStop(1, `rgba(200,20,20,${a})`); ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H); }
      drawMisOverlay(ctx, cam, t);
      // --- the surface, seen from below
      g = ctx.createLinearGradient(0, level, 0, level + 46 * u); g.addColorStop(0, 'rgba(225,250,255,0.75)'); g.addColorStop(1, 'rgba(225,250,255,0)'); ctx.fillStyle = g; ctx.fillRect(0, level, W, 46 * u);
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2.5 * u; ctx.beginPath(); for (let x = 0; x <= W + 20; x += 20) { const y = level + 3 * u + wave(x, t); x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke();
      ctx.imageSmoothingEnabled = smooth;
      ctx.restore();
    };
    // --- the missions, drawn in the sea
    function drawMission(ctx, cam, t) {
      if (!M.key || M.state === 'idle' || M.state === 'ready' || !d.under()) return;
      const vis = (x, m = 200) => x - cam > -m * u && x - cam < W + m * u;
      if (M.key === 'rings') {
        const a = M.rings[M.idx - 1], b = M.rings[M.idx];
        if (a && b && M.state === 'on') { // the current: specks of light streaming from hoop to hoop
          const sx = b.x - a.x, sy = b.y - a.y;
          ctx.fillStyle = '#e9fbff';
          for (let i = 0; i < 26; i++) { const k = ((i / 26) + t * 0.35) % 1, w = Math.sin(k * Math.PI); ctx.globalAlpha = 0.55 * w; ctx.beginPath(); ctx.arc(a.x + sx * k - cam + Math.sin(i * 2.1 + t * 3) * 16 * u, a.y + sy * k + Math.cos(i * 1.7 + t * 2.4) * 16 * u, (2 + (i % 3)) * u, 0, TAU); ctx.fill(); }
          ctx.globalAlpha = 1;
        }
        M.rings.forEach((r, i) => {
          if (!vis(r.x)) return;
          const next = i === M.idx && M.state === 'on', later = i > M.idx, x = r.x - cam;
          if (r.got && env.art && env.art('dive-ring')) { r.got = Math.min(1, r.got + 0.02); if (r.got >= 1) return; ctx.globalAlpha = 1 - r.got; put(ctx, env.art('dive-ring'), x, r.y, 310 * u * (1 + r.got * 0.8), { sx: 0.62 * (1 + r.got * 0.4) }); ctx.globalAlpha = 1; return; }
          if (r.got) { r.got = Math.min(1, r.got + 0.02); if (r.got >= 1) return; ctx.globalAlpha = 1 - r.got; ctx.strokeStyle = '#ffe680'; ctx.lineWidth = 8 * u; ctx.beginPath(); ctx.ellipse(x, r.y, 56 * u * (1 + r.got), 145 * u * (1 + r.got), 0, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; return; }
          const pulse = next ? 1 + 0.06 * Math.sin(t * 6) : 1, ringArt = env.art && env.art(next ? 'dive-ring-gold' : 'dive-ring');
          if (ringArt) { // the felt-look bubble hoop, a little squashed so it reads as a hoop seen from the side
            if (next) { const g = ctx.createRadialGradient(x, r.y, 10 * u, x, r.y, 200 * u); g.addColorStop(0, 'rgba(255,236,150,0.28)'); g.addColorStop(1, 'rgba(255,236,150,0)'); ctx.fillStyle = g; ctx.fillRect(x - 200 * u, r.y - 200 * u, 400 * u, 400 * u); }
            ctx.globalAlpha = later ? 0.5 : 1; put(ctx, ringArt, x, r.y, 310 * u * pulse, { sx: 0.62, rot: Math.sin(t * 0.8 + i) * 0.05 });
            ctx.fillStyle = next ? '#fff6d0' : '#e6f6ff'; ctx.font = `bold ${Math.round(36 * u)}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText(String(i + 1), x, r.y - 172 * u);
            ctx.globalAlpha = 1; return;
          }
          if (next) { const g = ctx.createRadialGradient(x, r.y, 10 * u, x, r.y, 200 * u); g.addColorStop(0, 'rgba(255,236,150,0.35)'); g.addColorStop(1, 'rgba(255,236,150,0)'); ctx.fillStyle = g; ctx.fillRect(x - 200 * u, r.y - 200 * u, 400 * u, 400 * u); }
          ctx.globalAlpha = later ? 0.45 : 1;
          ctx.strokeStyle = next ? '#c98a1c' : '#5a8fae'; ctx.lineWidth = 20 * u; ctx.beginPath(); ctx.ellipse(x, r.y, 56 * u * pulse, 145 * u * pulse, 0, 0, TAU); ctx.stroke();
          ctx.strokeStyle = next ? '#ffe680' : '#bfe6f5'; ctx.lineWidth = 10 * u; ctx.setLineDash([14 * u, 11 * u]); ctx.lineDashOffset = -t * 30 * u; ctx.stroke(); ctx.setLineDash([]);
          ctx.fillStyle = next ? '#fff6d0' : '#e6f6ff'; ctx.font = `bold ${Math.round(36 * u)}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText(String(i + 1), x, r.y - 168 * u);
          ctx.globalAlpha = 1;
        });
      } else if (M.key === 'clean') {
        for (const q of M.items) {
          if (q.got >= 1 || !vis(q.x)) continue;
          const k = q.got ? 1 - q.got : 1, x = q.got ? lerp(q.x, fox.x, q.got) : q.x, y = q.got ? lerp(q.y, fox.y, q.got) : q.y;
          ctx.globalAlpha = k; put(ctx, mart(q.name), x - cam, y, 105 * u * (q.got ? 0.6 + 0.4 * k : 1), { rot: q.rot + Math.sin(q.ph) * 0.12 }); ctx.globalAlpha = 1;
          if (!q.got && M.state === 'on') { ctx.globalAlpha = 0.35 + 0.25 * Math.sin(t * 4 + q.ph); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5 * u; ctx.beginPath(); ctx.arc(x - cam, y, 76 * u, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
        }
        const fr = M.friend;
        if (fr && vis(fr.x)) {
          const x = fr.x - cam, y = fr.y + Math.sin(fr.ph * (fr.free ? 2 : 9)) * (fr.free ? 6 : 2) * u, h = size('turtle') * 0.9;
          put(ctx, pic('turtle'), x, y, h, { flip: facing('turtle') > 0 ? false : true, rot: fr.free ? -0.15 : Math.sin(fr.ph * 9) * 0.06 });
          if (!fr.free) {
            const left = 1 - fr.kicks / NET_KICKS, net = env.art && env.art('dive-net');
            if (net) { ctx.globalAlpha = 0.4 + 0.6 * left; put(ctx, net, x, y, h * 1.25); ctx.globalAlpha = 1; }
            else { ctx.save(); ctx.globalAlpha = 0.35 + 0.55 * left; ctx.strokeStyle = '#efe3c2'; ctx.lineWidth = 2.2 * u; const R0 = h * 0.62; ctx.beginPath(); ctx.arc(x, y, R0, 0, TAU); ctx.clip(); for (let i = -6; i <= 6; i++) { if ((i + 7) % NET_KICKS < fr.kicks) continue; ctx.beginPath(); ctx.moveTo(x + i * R0 / 4 - R0, y - R0); ctx.lineTo(x + i * R0 / 4 + R0, y + R0); ctx.moveTo(x + i * R0 / 4 + R0, y - R0); ctx.lineTo(x + i * R0 / 4 - R0, y + R0); ctx.stroke(); } ctx.restore(); }
            if (M.state === 'on' && Math.hypot(fr.x - fox.x, fr.y - fox.y) < 260 * u) { ctx.fillStyle = '#fff6d0'; ctx.font = `bold ${Math.round(32 * u)}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText('kick! ' + '●'.repeat(fr.kicks) + '○'.repeat(NET_KICKS - fr.kicks), x, y - h * 0.75); }
          } else if (fr.free < 2.5) { ctx.font = `${Math.round(30 * u)}px sans-serif`; ctx.textAlign = 'center'; ctx.globalAlpha = 1 - fr.free / 2.5; ctx.fillText('💚', x, y - h * 0.6 - fr.free * 30 * u); ctx.globalAlpha = 1; }
        }
      } else if (M.key === 'sonar') {
        for (const q of M.items) {
          if (!vis(q.x)) continue;
          const x = q.x - cam;
          if (q.got) { if (q.got >= 1) continue; ctx.globalAlpha = 1 - q.got; put(ctx, mart(q.name), lerp(x, fox.x - cam, q.got), lerp(q.y0, fox.y, q.got) - q.got * 40 * u, 100 * u); ctx.globalAlpha = 1; continue; }
          if (!q.seen) { if (Math.sin(t * 2.3 + q.x) > 0.96) bubble(q.x + rand(-6, 6) * u, q.y0 - 4 * u, rand(1.5, 3) * u, 0, -20 * u); continue; } // only a few bubbles give it away
          const g = ctx.createRadialGradient(x, q.y0, 4 * u, x, q.y0, 90 * u); g.addColorStop(0, `rgba(255,240,170,${0.5 * q.seen})`); g.addColorStop(1, 'rgba(255,240,170,0)'); ctx.fillStyle = g; ctx.fillRect(x - 90 * u, q.y0 - 90 * u, 180 * u, 180 * u);
          ctx.globalAlpha = q.seen; put(ctx, mart(q.name), x, q.y0 + (1 - q.seen) * 30 * u, 100 * u, { rot: -0.25 }); ctx.globalAlpha = 1;
          ctx.fillStyle = '#ffffff'; star(ctx, x + 24 * u, q.y0 - 22 * u, (6 + 4 * Math.sin(t * 8)) * u);
        }
      } else if (M.key === 'photo' && M.state === 'on') { // a viewfinder round the animals still on the list
        for (const q of M.list) {
          if (q.got) continue; const f = fishOf(q.name); if (!f || f.layer < 2 || !vis(f.x, 0)) continue;
          const x = f.x - cam, y = f.y, r = Math.max(60 * u, size(f.name) * 0.42 * (f.s || 1)), c = 18 * u;
          ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 3 * u; ctx.beginPath();
          for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { ctx.moveTo(x + sx * r, y + sy * r - sy * c); ctx.lineTo(x + sx * r, y + sy * r); ctx.lineTo(x + sx * r - sx * c, y + sy * r); }
          ctx.stroke();
        }
      }
    }
    function misTarget() { // where the next thing to do is (for the pointer at the edge of the screen)
      if (M.state !== 'on') return null;
      if (M.key === 'rings') { const r = M.rings[M.idx]; return r ? { x: r.x, y: r.y, icon: '⭕' } : null; }
      if (M.key === 'photo') { let best = null; for (const q of M.list) { if (q.got) continue; const f = fishOf(q.name); if (!f || f.layer < 2) continue; const dd = Math.abs(f.x - fox.x); if (!best || dd < best.dd) best = { x: f.x, y: f.y, dd, name: q.name }; } return best && { x: best.x, y: best.y, pic: best.name }; }
      if (M.key === 'clean') { let best = null; for (const q of M.items) { if (q.got) continue; const dd = Math.abs(q.x - fox.x); if (!best || dd < best.dd) best = { x: q.x, y: q.y, dd, mart: q.name }; } const fr = M.friend; if (fr && !fr.free && (!best || Math.abs(fr.x - fox.x) < best.dd)) best = { x: fr.x, y: fr.y, pic: 'turtle' }; return best; }
      if (M.key === 'heist') { const ch = d.chal; if (ch.state === 'won') return null; return ch.carry ? { x: boat.x, y: SURF + 80 * u, icon: '🚤' } : { x: spots.chest[0], y: spots.chest[1](), icon: '💰' }; }
      return null;
    }
    function drawMisOverlay(ctx, cam, t) {
      if (!M.key || d.phase !== 'swim') return;
      if (M.key === 'sonar') for (const p of M.pings) { const k = p.t / 1.2, col = p.warm > 0.66 ? '255,140,60' : p.warm > 0.33 ? '255,220,120' : '140,210,255'; ctx.globalAlpha = (1 - k) * 0.8; ctx.strokeStyle = `rgb(${col})`; ctx.lineWidth = (5 - 3 * k) * u; ctx.beginPath(); ctx.arc(fox.x - cam, fox.y + fox.bob, (40 + 260 * k) * u, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
      const tg = misTarget(); if (!tg) return;
      const sx = tg.x - cam, sy = tg.y, m = 70 * u;
      if (sx > m && sx < W - m && sy > SURF && sy < H - m * 0.5) return;
      const cx = W / 2, cy = (SURF + H) / 2, dx = sx - cx, dy = sy - cy, k = Math.min((W / 2 - m) / Math.max(1, Math.abs(dx)), ((H - SURF) / 2 - m * 0.8) / Math.max(1, Math.abs(dy))), px = cx + dx * k, py = cy + dy * k, ang = Math.atan2(dy, dx);
      const bob = Math.sin(t * 5) * 6 * u, R0 = 50 * u;
      ctx.save(); ctx.translate(px + Math.cos(ang) * bob, py + Math.sin(ang) * bob);
      ctx.fillStyle = 'rgba(255,246,214,0.92)'; ctx.strokeStyle = '#c98a1c'; ctx.lineWidth = 3 * u;
      ctx.beginPath(); ctx.moveTo(Math.cos(ang) * (R0 + 20 * u), Math.sin(ang) * (R0 + 20 * u)); ctx.lineTo(Math.cos(ang + 0.5) * R0, Math.sin(ang + 0.5) * R0); ctx.lineTo(Math.cos(ang - 0.5) * R0, Math.sin(ang - 0.5) * R0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, R0, 0, TAU); ctx.fill(); ctx.stroke();
      if (tg.pic || tg.mart) put(ctx, tg.pic ? pic(tg.pic) : mart(tg.mart), 0, 0, R0 * 1.25, { flip: tg.pic && facing(tg.pic) < 0 });
      else { ctx.font = `${Math.round(R0 * 1.1)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(tg.icon, 0, 2 * u); }
      ctx.restore();
    }
    function star(ctx, x, y, r) { ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = i * TAU / 8, rr = i % 2 ? r * 0.36 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); }
    // the outside world works in window pixels; inside, everything is in the sea's own pixels (see sc above)
    d.boatScreen = () => [(boat.x - d.cam) * sc(), SURF * sc()]; // for the game controller: where the boat and the water's surface are, in window pixels
    { const up = d.update, dr = d.draw, cl = d.click, fs = d.foxScreen;
      d.update = (dt, m) => up(dt, m ? Object.assign({}, m, { x: m.x / sc(), y: m.y / sc() }) : m);
      d.draw = (ctx) => { const k = sc(); ctx.save(); ctx.scale(k, k); try { dr(ctx); } finally { ctx.restore(); } };
      d.click = (mx, my) => cl(mx / sc(), my / sc());
      d.foxScreen = () => fs().map((v) => v * sc());
      Object.defineProperty(d, 'u', { get: () => u * sc(), enumerable: true, configurable: true }); }
    return d;
  }

  window.Dive = { create, FINDS, AIR_SECONDS, MISSIONS, MPAR };
})();
