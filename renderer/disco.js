// 🪩 Disco night: a 70s mirror ball drops from the top middle of the screen,
// light beams and mirror reflections play across everything, the floor under
// Timmy lights up, and an original disco groove plays.
// No harsh strobes: colours change softly on the beat.

(() => {
  const BPM = 120, BEAT = 60 / BPM;
  const COLORS = ['#ff3fa4', '#ffb000', '#3fe0ff', '#b44cff', '#ff5a3c', '#5cff8a'];
  const WOOL = ['#f0609a', '#f3ad45', '#58c6dc', '#a274dc', '#ef7350', '#74d391'];   // the same six, in wool: a little warmer and softer
  const pal = (soft) => (soft ? WOOL : COLORS);
  const rgba = (hex, a) => {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
  };
  // fixed pseudo-random numbers, so the mirror tiles and reflections don't jump around
  const hash = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };

  // ---------- the mirror ball ----------
  // cx, cy = centre; R = radius; rot = how far it has turned (radians); t = seconds
  // With a picture (the felt look's needle-felted mirror ball) it hangs on a strand of yarn and sways a little;
  // a band of light sweeps over it as it turns, and soft glints twinkle on its mirrors.
  function drawFeltBall(ctx, cx, cy, R, rot, t, top, img) {
    const len = cy - R - top, smooth = ctx.imageSmoothingEnabled;
    ctx.save(); ctx.imageSmoothingEnabled = true;
    ctx.translate(cx, top); ctx.rotate(Math.sin(t * 0.9) * 0.035);
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(74,46,32,0.35)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(0, len + 2); ctx.stroke();
    ctx.strokeStyle = '#f1e4cc'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(0, len + 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(160,118,78,0.6)'; ctx.lineWidth = 1.1; ctx.beginPath();                    // the twist of the yarn
    for (let y = 2; y < len; y += 6) { ctx.moveTo(-1.8, y); ctx.lineTo(1.8, y + 3); }
    ctx.stroke();
    const w = R * 2.08, h = w * img.height / img.width, by = len - R * 0.04;
    ctx.fillStyle = '#7a4526'; ctx.beginPath(); ctx.roundRect(-R * 0.2, by - R * 0.1, R * 0.4, R * 0.22, R * 0.08); ctx.fill();   // a little leather cap
    ctx.drawImage(img, -w / 2, by, w, h);
    const bcx = 0, bcy = by + R * 1.02;
    ctx.save(); ctx.beginPath(); ctx.arc(bcx, bcy, R * 0.98, 0, Math.PI * 2); ctx.clip();
    ctx.globalCompositeOperation = 'soft-light';
    const u = ((rot / (Math.PI * 2)) % 1 + 1) % 1, sx = -R * 1.6 + u * R * 3.2;                        // the light sweeps across as the ball turns
    const g = ctx.createLinearGradient(sx - R * 0.6, 0, sx + R * 0.6, 0);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(-R, bcy - R, R * 2, R * 2);
    ctx.restore();
    ctx.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 5; k++) {                                                                      // glints
      const a = Math.max(0, Math.sin(t * 2.6 + k * 1.9)) ** 3;
      if (a < 0.05) continue;
      const gx = bcx + [-0.46, 0.3, -0.08, 0.52, -0.3][k] * R, gy = bcy + [-0.42, -0.2, 0.34, 0.22, 0.1][k] * R, sz = R * (0.16 + 0.22 * a);
      const gl = ctx.createRadialGradient(gx, gy, 0, gx, gy, sz); gl.addColorStop(0, `rgba(255,255,255,${0.95 * a})`); gl.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gl;
      ctx.beginPath(); ctx.ellipse(gx, gy, sz, sz * 0.16, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(gx, gy, sz * 0.16, sz, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(gx, gy, sz * 0.3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore(); ctx.imageSmoothingEnabled = smooth;
  }
  function drawBall(ctx, cx, cy, R, rot, t, top, img) {
    if (img) return drawFeltBall(ctx, cx, cy, R, rot, t, top, img);
    ctx.save();
    // chain from the top of the screen down to the cap
    ctx.fillStyle = '#9aa0a8';
    for (let y = top; y < cy - R - 8; y += 8) { ctx.fillRect(Math.round(cx - 2), Math.round(y), 4, 5); }
    ctx.fillStyle = '#2b1b17'; ctx.fillRect(Math.round(cx - 9), Math.round(cy - R - 10), 18, 9);
    ctx.fillStyle = '#c9ced6'; ctx.fillRect(Math.round(cx - 7), Math.round(cy - R - 8), 14, 5);
    // dark outline disc
    ctx.fillStyle = '#2b1b17';
    ctx.beginPath(); ctx.arc(cx, cy, R + 3, 0, Math.PI * 2); ctx.fill();
    // mirror tiles
    const T = Math.max(5, Math.round(R / 7)); // tile size in px
    const n = Math.ceil(R / T);
    for (let j = -n; j < n; j++) {
      for (let i = -n; i < n; i++) {
        const x = i * T + T / 2, y = j * T + T / 2;
        if (x * x + y * y > (R - 1) * (R - 1)) continue;
        const nx = x / R, ny = y / R, nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
        const lat = Math.round(Math.asin(ny) * 8);
        const lon = Math.floor((Math.atan2(nx, nz) + rot) * 6 / Math.PI * 1.5);
        const light = Math.max(0, -0.5 * nx - 0.6 * ny + 0.62 * nz); // lit from the upper left
        const h = hash(lon, lat);
        let v = 70 + light * 150 + h * 40;
        let tint = null;
        const glint = (h * 13 + t * 1.7) % 1;
        if (glint > 0.94) v = 255;                                        // a tile catches the light
        else if (h > 0.82) tint = COLORS[Math.floor(h * 97) % COLORS.length]; // a few coloured reflections
        ctx.fillStyle = tint ? rgba(tint, 0.85) : `rgb(${v | 0},${(v + 4) | 0},${Math.min(255, v + 12) | 0})`;
        ctx.fillRect(Math.round(cx + x - T / 2), Math.round(cy + y - T / 2), T - 1, T - 1);
      }
    }
    // twinkling star glints
    for (let k = 0; k < 3; k++) {
      const a = Math.max(0, Math.sin(t * 3 + k * 2.1));
      if (a < 0.2) continue;
      const gx = cx + [-0.45, 0.3, -0.1][k] * R, gy = cy + [-0.4, -0.15, 0.35][k] * R, s = 3 + a * 9;
      ctx.fillStyle = `rgba(255,255,255,${a})`;
      ctx.fillRect(Math.round(gx - s), Math.round(gy - 1), Math.round(s * 2), 3);
      ctx.fillRect(Math.round(gx - 1), Math.round(gy - s), 3, Math.round(s * 2));
    }
    ctx.restore();
  }

  // ---------- light beams sweeping across the screen ----------
  function drawBeams(ctx, cx, cy, W, H, rot, beat, amt, soft) {
    if (amt <= 0) return;
    const len = Math.hypot(W, H) * 1.1, N = 8;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < N; i++) {
      const color = pal(soft)[(i + beat) % COLORS.length];
      // half the beams turn one way, half the other, so they cross
      const a = (i % 2 ? rot * 0.7 : -rot * 0.55) + (i * Math.PI * 2) / N;
      const spread = 0.05 + 0.02 * Math.sin(rot * 3 + i);
      const g = ctx.createLinearGradient(cx, cy, cx + Math.cos(a) * len, cy + Math.sin(a) * len);
      g.addColorStop(0, rgba(color, (soft ? 0.26 : 0.32) * amt));
      g.addColorStop(0.5, rgba(color, (soft ? 0.1 : 0.12) * amt));
      g.addColorStop(1, rgba(color, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a - spread) * len, cy + Math.sin(a - spread) * len);
      ctx.lineTo(cx + Math.cos(a + spread) * len, cy + Math.sin(a + spread) * len);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  // ---------- mirror-ball reflections drifting over everything ----------
  const SPOTS = Array.from({ length: 90 }, (_, k) => ({ u: hash(k, 1), v: hash(k, 2), s: hash(k, 3), c: hash(k, 4) }));
  function drawSpots(ctx, W, H, rot, t, amt, soft) {
    if (amt <= 0) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const span = W * 1.4;
    for (const p of SPOTS) {
      const x = ((p.u * span + rot * W * 0.18) % span) - W * 0.2;
      const y = (0.04 + p.v * 0.9) * H + Math.sin(t * 0.8 + p.u * 9) * 10;
      const size = 3 + Math.round(p.s * 6);
      const a = amt * (0.45 + 0.4 * Math.sin(t * 2.4 + p.s * 12));
      if (soft) { // the felt look: round patches of light, like the real reflections of a mirror ball
        const r = 4 + p.s * 7, col = p.c > 0.55 ? WOOL[Math.floor(p.c * 60) % WOOL.length] : '#fff6e6';
        const g = ctx.createRadialGradient(x, y, 0, x, y, r * 1.5);
        g.addColorStop(0, rgba(col, Math.max(0, a))); g.addColorStop(0.45, rgba(col, Math.max(0, a) * 0.75)); g.addColorStop(1, rgba(col, 0));
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 1.5, 0, Math.PI * 2); ctx.fill();
        continue;
      }
      ctx.fillStyle = p.c > 0.7 ? rgba(COLORS[Math.floor(p.c * 60) % COLORS.length], a) : `rgba(255,255,255,${a})`;
      // a little 4-point sparkle
      ctx.fillRect(Math.round(x - size), Math.round(y - 1), size * 2, 3);
      ctx.fillRect(Math.round(x - 1), Math.round(y - size), 3, size * 2);
      ctx.fillRect(Math.round(x - 2), Math.round(y - 2), 5, 5);
    }
    ctx.restore();
  }

  // ---------- light-up dance floor under Timmy ----------
  // The floor runs along the whole bottom of the screen (just above the dock).
  // The felt look: a row of wool squares with a stitched seam, glowing softly on the beat.
  function drawFeltFloor(ctx, W, ground, beat, phase, amt) {
    const n = Math.max(9, Math.round(W / 60)), tw = W / n, th = 15;
    ctx.save();
    for (let i = 0; i < n; i++) {
      const on = (i + beat) % 2 === 0, color = WOOL[(i * 2 + beat) % WOOL.length];
      const a = amt * (on ? 0.95 * (1 - phase * 0.45) : 0.4), x = i * tw;
      const g = ctx.createLinearGradient(0, ground - th - 80, 0, ground - th);
      g.addColorStop(0, rgba(color, 0)); g.addColorStop(1, rgba(color, a * 0.3));
      ctx.fillStyle = g; ctx.fillRect(x, ground - th - 80, tw, 80);
      ctx.fillStyle = `rgba(74,46,32,${0.9 * amt})`; ctx.beginPath(); ctx.roundRect(x + 1.5, ground - th, tw - 3, th + 8, 6); ctx.fill();
      ctx.fillStyle = rgba(color, a); ctx.beginPath(); ctx.roundRect(x + 3, ground - th + 1.5, tw - 6, th + 6, 5); ctx.fill();
      ctx.fillStyle = `rgba(255,255,255,${a * 0.28})`; ctx.beginPath(); ctx.roundRect(x + 5, ground - th + 3, tw - 10, 4, 2); ctx.fill();
      ctx.strokeStyle = `rgba(255,246,230,${0.65 * amt})`; ctx.lineWidth = 1.2; ctx.setLineDash([4, 3]);                // the seam
      ctx.beginPath(); ctx.moveTo(x + 7, ground - th + 9.5); ctx.lineTo(x + tw - 7, ground - th + 9.5); ctx.stroke(); ctx.setLineDash([]);
    }
    ctx.restore();
  }
  function drawFloor(ctx, W, ground, beat, phase, amt, soft) {
    if (amt <= 0) return;
    if (soft) return drawFeltFloor(ctx, W, ground, beat, phase, amt);
    const n = Math.max(9, Math.round(W / 54)), tw = W / n, th = 12, x0 = 0;
    ctx.save();
    for (let i = 0; i < n; i++) {
      const on = (i + beat) % 2 === 0;
      const color = COLORS[(i * 2 + beat) % COLORS.length];
      const pulse = 1 - phase * 0.5; // bright on the beat, softer after
      const edge = 1;
      const a = amt * edge * (on ? 0.95 * pulse : 0.35);
      // the glow rising from the tile
      const g = ctx.createLinearGradient(0, ground - th - 70, 0, ground - th);
      g.addColorStop(0, rgba(color, 0)); g.addColorStop(1, rgba(color, a * 0.35));
      ctx.fillStyle = g; ctx.fillRect(Math.round(x0 + i * tw), ground - th - 70, Math.ceil(tw), 70);
      // the tile itself
      ctx.fillStyle = `rgba(43,27,23,${0.85 * amt * edge})`; ctx.fillRect(Math.round(x0 + i * tw), ground - th, Math.ceil(tw), th + 4);
      ctx.fillStyle = rgba(color, a); ctx.fillRect(Math.round(x0 + i * tw) + 2, ground - th + 2, Math.round(tw) - 4, th - 2);
      ctx.fillStyle = `rgba(255,255,255,${a * 0.6})`; ctx.fillRect(Math.round(x0 + i * tw) + 4, ground - th + 3, Math.round(tw) - 20, 2);
    }
    ctx.restore();
  }

  // a soft coloured glow along the top and bottom of the screen, swelling on the beat
  function drawWash(ctx, W, H, beat, phase, amt, soft) {
    if (amt <= 0) return;
    const c = pal(soft)[beat % COLORS.length], a = amt * 0.1 * (1 - phase);
    ctx.save();
    let g = ctx.createLinearGradient(0, 0, 0, H * 0.25);
    g.addColorStop(0, rgba(c, a)); g.addColorStop(1, rgba(c, 0));
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H * 0.25);
    g = ctx.createLinearGradient(0, H, 0, H * 0.7);
    g.addColorStop(0, rgba(c, a)); g.addColorStop(1, rgba(c, 0));
    ctx.fillStyle = g; ctx.fillRect(0, H * 0.7, W, H * 0.3);
    ctx.restore();
  }

  // ---------- the music: an original four-on-the-floor disco groove ----------
  // Returns a stop() function. `when` = seconds from now that beat 0 lands on.
  // `soft` (the felt look): the same groove on rounder instruments, with no buzzy waves.
  let noiseBuf = null;
  function play(actx, when, beats, soft) {
    const bus = actx.createGain(); bus.gain.value = 1.25;
    if (soft) { const top = actx.createBiquadFilter(); top.type = 'lowpass'; top.frequency.value = 7500; top.Q.value = 0.3; bus.connect(top); top.connect(actx.destination); }
    else bus.connect(actx.destination);
    const lp = actx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1100; lp.connect(bus);
    const hp = actx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = soft ? 3200 : 6500; hp.connect(bus); // (the soft set: more of a shaker than a hi-hat)
    if (!noiseBuf) {
      noiseBuf = actx.createBuffer(1, actx.sampleRate * 0.3, actx.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const nodes = [];
    const osc = (freq, t, dur, { type = 'square', vol = 0.03, slide = null, out = bus } = {}) => {
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.03); nodes.push(o);
    };
    const hat = (t, vol, dur) => {
      const s = actx.createBufferSource(), g = actx.createGain();
      s.buffer = noiseBuf; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(g).connect(hp); s.start(t); s.stop(t + dur + 0.02); nodes.push(s);
    };
    // A minor → D → G → E minor, one chord per bar
    const bass = [110, 146.83, 98, 82.41];
    const chords = [[440, 523.25, 659.25], [440, 587.33, 739.99], [493.88, 587.33, 783.99], [493.88, 659.25, 783.99]];
    const riff = [[0, 659.25], [1.5, 783.99], [2, 880], [3, 783.99], [3.5, 659.25]]; // little hook, every other bar
    const t0 = actx.currentTime + when;
    for (let b = 0; b < beats; b++) {
      const t = t0 + b * BEAT, bar = Math.floor(b / 4) % 4, inBar = b % 4;
      osc(150, t, 0.22, { type: 'sine', vol: 0.32, slide: 42 });                // kick on every beat
      hat(t + BEAT / 2, soft ? 0.06 : 0.09, 0.12);                              // open hi-hat on the off-beat
      hat(t + BEAT / 4, soft ? 0.015 : 0.025, 0.03); hat(t + (3 * BEAT) / 4, soft ? 0.015 : 0.025, 0.03); // quiet 16th ticks
      for (let e = 0; e < 2; e++) {                                             // octave-jumping bass
        const f = bass[bar] * (e ? 2 : 1);
        osc(f, t + (e * BEAT) / 2, BEAT / 2 - 0.02, soft ? { type: 'triangle', vol: 0.13, out: lp } : { type: 'sawtooth', vol: 0.07, out: lp });
      }
      if (inBar === 1 || inBar === 3) chords[bar].forEach((f) => osc(f, t + BEAT / 2, soft ? 0.22 : 0.16, { type: soft ? 'sine' : 'triangle', vol: soft ? 0.045 : 0.035 })); // string stabs
      if (inBar === 0 && Math.floor(b / 4) % 2 === 1) riff.forEach(([o, f]) => { if (soft) { osc(f, t + o * BEAT, 0.3, { type: 'sine', vol: 0.05 }); osc(f * 2, t + o * BEAT, 0.12, { type: 'sine', vol: 0.014 }); } else osc(f, t + o * BEAT, 0.14, { type: 'square', vol: 0.018 }); });
      if (b % 16 === 0) osc(330, t, BEAT * 2, { type: soft ? 'triangle' : 'sawtooth', vol: soft ? 0.02 : 0.012, slide: 990, out: lp }); // whoosh up into each phrase
    }
    return function stop() {
      const now = actx.currentTime;
      bus.gain.cancelScheduledValues(now); bus.gain.setValueAtTime(bus.gain.value, now); bus.gain.linearRampToValueAtTime(0.0001, now + 0.4);
      setTimeout(() => { for (const n of nodes) { try { n.stop(); } catch {} } try { bus.disconnect(); } catch {} }, 500);
    };
  }

  window.Disco = { BEAT, COLORS, drawBall, drawBeams, drawSpots, drawFloor, drawWash, play };
})();
