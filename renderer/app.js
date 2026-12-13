// Fox Buddy — the little world above your dock.
(async () => {
  // When opened in a plain browser (for previews) there is no Electron bridge.
  const api = window.fox || {
    setIgnoreMouse() {}, focus() {}, blur() {}, contextMenu() {}, setState() {}, openApp() {}, openPrivacy() {}, openKeyPage() {}, installUpdate: async () => ({ ok: false }),
    elevenSetKey: async (k) => (window.__fakeEleven ? window.__fakeEleven.setKey(k) : { ok: false, error: 'preview' }),
    elevenVoices: async () => (window.__fakeEleven ? window.__fakeEleven.voices() : { ok: false, error: 'no-key' }),
    elevenSpeak: async (t, v) => (window.__fakeEleven ? window.__fakeEleven.speak(t, v) : { ok: false, error: 'not set up' }),
    elevenPick: async (id, name, who) => { const k = who === 'kids' ? 'elevenVoiceKids' : who === 'wife' ? 'elevenVoiceWife' : 'elevenVoice'; cfg[k] = id; cfg[k + 'Name'] = name; return true; },
    openElevenKeys() {},
    assistantGet: async () => (window.__fakeAssistant = window.__fakeAssistant || { tasks: [], reminders: [] }),
    assistantAction: async (a, arg) => { const d = window.__fakeAssistant = window.__fakeAssistant || { tasks: [], reminders: [] };
      if (a === 'add-task') { const t = { id: Math.random().toString(36).slice(2, 8), text: arg, done: false }; d.tasks.push(t); return t; }
      if (a === 'toggle-task') { const t = d.tasks.find((x) => x.id === arg); if (t) t.done = !t.done; return t; }
      if (a === 'delete-task') { d.tasks = d.tasks.filter((x) => x.id !== arg); return true; }
      if (a === 'clear-done') { d.tasks = d.tasks.filter((x) => !x.done); return true; }
      if (a === 'add-reminder') { const r = { id: Math.random().toString(36).slice(2, 8), text: arg.text, at: arg.at || Date.now() + 3600000 }; d.reminders.push(r); return r; }
      if (a === 'done-reminder' || a === 'cancel-reminder') { d.reminders = d.reminders.filter((x) => x.id !== arg); return true; }
      if (a === 'snooze') return true;
      if (a === 'fmt') return new Date(arg).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
      return null; },
    copyText(t) { window.__copied = t; }, saveText: async () => true, logError(m) { (window.__foxErrors = window.__foxErrors || []).push(m); }, desktopIcons: async () => (window.__fakeIcons || []), setHeight(h) { if (window.__setH) window.__setH(h); }, getPrefs: async () => (window.__fakePrefs || { sound: false, notifyEmail: true, notifyMessages: true, followPointer: true, twinsVisit: true, openAtLogin: true, hasKey: false, version: '1.3.0', update: null }), prefAction: async () => true, getPrefsVoice: true, setApiKey: async () => ({ ok: false, error: 'preview' }), hasApiKey: async () => false,
    on(ch, fn) { (window.__foxHandlers = window.__foxHandlers || {})[ch] = fn; },
    ...(window.__fakeKokoro ? { kokoroSpeak: (t, v, sp) => window.__fakeKokoro.speak(t, v, sp), kokoroCancel() {}, kokoroStatus: async () => window.__fakeKokoro.status() } : {}), // preview tests only
    getConfig: async () => (window.__fakeConfig || { foxName: 'Timmy', yourName: '', wakeTime: '07:00', sleepTime: '22:30', breakReminderMinutes: 50, chattiness: 'normal', sound: false }),
    getState: async () => ({ lastMorning: '', flightSave: window.__fakeSave || null, flightScores: window.__fakeScores || [] }),
    chat: async () => ({ offline: true }),
    customFox: async () => null, feltPack: async () => (window.__fakeFelt || null),
    discoMusic: async () => (window.__discoSong || null),
    battleMusic: async () => (window.__battleSong || null),
    gameSfx: async () => (window.__gameSfx || null)
  };
  const { drawPlane, drawEnemyCarrot, drawChair, drawBedBack, drawBedFront, drawBalloon, drawToy, drawBunny, drawLips, drawKit, drawRide, drawCarrotIcon, drawDad, drawDiscoArm, drawHeart, drawStarburst, outline } = window.Sprites;
  const L = window.Lines;
  const Disco = window.Disco;

  let cfg = await api.getConfig();
  let st = await api.getState();

  window.addEventListener('error', (e) => { try { api.logError(String(e.error && e.error.stack || e.message)); } catch {} });
  window.addEventListener('unhandledrejection', (e) => { try { api.logError('promise: ' + String(e.reason && e.reason.stack || e.reason)); } catch {} });

  // ---------- canvas ----------
  const canvas = document.getElementById('c');
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, GROUND = 0;
  // The window always covers the screen's height; the canvas only covers the strip that has something drawn in it (the
  // bottom of the screen, or all of it during a flight, disco, dive or carry), pinned to the bottom. Drawing still uses
  // window coordinates: the transform moves them into the strip. Resizing the canvas is instant (resizing the window was
  // not, and made Timmy and his bubbles jump for a frame).
  let bandH = 420;
  function sizeCanvas() {
    const dpr = window.devicePixelRatio || 1, ch = Math.max(1, Math.min(H, Math.round(bandH)));
    canvas.width = W * dpr; canvas.height = ch * dpr;
    canvas.style.width = W + 'px'; canvas.style.height = ch + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, -(H - ch) * dpr);
    ctx.imageSmoothingEnabled = false;
  }
  function resize() {
    W = window.innerWidth; H = window.innerHeight; GROUND = H - 4;
    sizeCanvas();
  }
  resize();
  window.addEventListener('resize', resize);

  const S = 3; // pixel scale — "small fun size"
  // sprite grids + 1px border on each side for the comic outline
  const DAD = { w: 46 * S, h: 36 * S };
  const dadOff = Object.assign(document.createElement('canvas'), { width: 46, height: 36 });
  const KIT = { w: 24 * S, h: 25 * S };
  const kitOff = Object.assign(document.createElement('canvas'), { width: 24, height: 25 });
  const kitG = kitOff.getContext('2d', { willReadFrequently: true });
  const RIDE = { w: 34 * S, h: 36 * S }; // a twin on her trike
  const mk = (w, h) => { const c = Object.assign(document.createElement('canvas'), { width: w, height: h }); return [c, c.getContext('2d', { willReadFrequently: true })]; };
  const PLANE = { w: 72 * S, h: 39 * S }, CAR = { w: 24 * S, h: 13 * S };
  const [planeOff, planeG] = mk(72, 39), [carOff, carG] = mk(24, 13), [rideOff, rideG] = mk(34, 36);
  const CHAIR = { w: 36 * S, h: 28 * S }, BED = { w: 62 * S, h: 26 * S }, BAL = { w: 11 * S, h: 14 * S }, TOY = { w: 18 * S, h: 16 * S };
  const [chairOff, chairG] = mk(36, 28), [bedOff, bedG] = mk(62, 26), [balOff, balG] = mk(11, 14), [toyOff, toyG] = mk(18, 16);
  const BUN = { w: 28 * S, h: 34 * S };
  const bunOff = Object.assign(document.createElement('canvas'), { width: 28, height: 34 });
  const bunG = bunOff.getContext('2d', { willReadFrequently: true });
  const starOff = Object.assign(document.createElement('canvas'), { width: 48, height: 48 });
  const dadG = dadOff.getContext('2d', { willReadFrequently: true });
  const starG = starOff.getContext('2d');
  // disco poses need room above his head (paw in the air) and in front (arm)
  const discoOff = Object.assign(document.createElement('canvas'), { width: 66, height: 60 });
  const discoG = discoOff.getContext('2d', { willReadFrequently: true });

  let customImg = null;
  async function loadCustom() {
    const url = await api.customFox();
    customImg = null;
    if (url) { const img = new Image(); img.onload = () => { customImg = img; }; img.src = url; }
  }
  loadCustom();

  // ---------- 🧸 the felt look ----------
  // A PRIVATE art pack (felt Timmy walking, the felt plane, felt carrots, the sunset sky) that lives
  // only on this Mac. Without it everything stays pixel art.
  const felt = { walk: [], plane: null, carrots: {}, sky: null, art: {}, geo: null, clouds: [], phase: 0, lastX: null };
  const FELT_H = 150;                          // felt Timmy's height on screen
  const FELT_STRIDE = 180 * FELT_H / 300;      // ground one walk cycle covers, so his boots don't slide (measured on the walk pictures)
  const loadImg = (u) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = u; });
  // The pack is only pictures, so the plane's measurements are read from them: its propeller and its wheel each
  // come as their own layer on the plane's canvas. The middle of the wheel's paint is the axle; the hub is the bare
  // band between the two blades.
  function paintBox(img) {
    try {
      const w = img.width, h = img.height, c = Object.assign(document.createElement('canvas'), { width: w, height: h });
      const g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(img, 0, 0);
      const d = g.getImageData(0, 0, w, h).data;
      let x0 = w, y0 = h, x1 = -1, y1 = -1;
      const rows = new Uint8Array(h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 40) { rows[y] = 1; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      if (x1 < 0) return null;
      let gap = null, best = 3, run = 0; // the tallest band of empty rows inside the paint, if there is one
      for (let y = y0; y <= y1; y++) { if (!rows[y]) run++; else { if (run > best) { best = run; gap = (y - run / 2) / h; } run = 0; } }
      return { x: (x0 + x1 + 1) / 2 / w, y: (y0 + y1 + 1) / 2 / h, rx: (x1 + 1 - x0) / 2 / w, ry: (y1 + 1 - y0) / 2 / h, gap };
    } catch { return null; }
  }
  function planeGeo(art) {
    const hub = (art['plane-prop'] && paintBox(art['plane-prop'])) || { x: 0.954, y: 0.529, rx: 0.028, ry: 0.38 };
    if (hub.gap != null) hub.y = hub.gap; // the two blades leave the hub bare between them: its middle is where they turn
    return { hub, wheel: (art['plane-wheel'] && paintBox(art['plane-wheel'])) || { x: 0.707, y: 0.9, rx: 0.056, ry: 0.096 } };
  }
  // every wool cloud also gets a copy lit by the sunset, for the sky over the battle
  function sunsetCopy(img) {
    try {
      const c = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height }), g = c.getContext('2d');
      g.drawImage(img, 0, 0);
      g.globalCompositeOperation = 'multiply';
      const gr = g.createLinearGradient(0, 0, 0, img.height); gr.addColorStop(0, '#ffe9d2'); gr.addColorStop(0.5, '#ffc9a6'); gr.addColorStop(1, '#c98fa8');
      g.fillStyle = gr; g.fillRect(0, 0, img.width, img.height);
      g.globalCompositeOperation = 'destination-in'; g.drawImage(img, 0, 0);
      return c;
    } catch { return img; }
  }
  async function loadFelt() {
    let p = null;
    try { p = api.feltPack ? await api.feltPack() : null; } catch {}
    const next = { walk: [], plane: null, carrots: {}, sky: null, art: {}, geo: null, clouds: [] };
    if (p) {
      next.walk = (await Promise.all((p.walk || []).map(loadImg))).filter(Boolean);
      next.plane = p.plane ? await loadImg(p.plane) : null;
      next.sky = p.sky ? await loadImg(p.sky) : null;
      for (const [k, u] of Object.entries(p.carrots || {})) { const i = await loadImg(u); if (i) next.carrots[k] = i; }
      for (const [k, u] of Object.entries(p.art || {})) { const i = await loadImg(u); if (i) next.art[k] = i; }
      next.geo = planeGeo(next.art);
      next.clouds = Object.keys(next.art).filter((k) => /^cloud-\d+$/.test(k)).sort().map((k) => ({ img: next.art[k], warm: sunsetCopy(next.art[k]) }));
    }
    Object.assign(felt, next);
  }
  loadFelt();
  const feltReady = () => felt.walk.length >= 12 && !customImg;
  // the bubbles, menus, game panels and sounds follow the look: soft wool patches with the felt art, pixel boxes without
  let feltUi = false;
  function syncLook() {
    const on = feltReady();
    if (on === feltUi) return;
    feltUi = on; document.body.classList.toggle('felt', on);
    if (on) { try { document.fonts.load(FELT_ROUND); document.fonts.load(FELT_SOFT); } catch {} } // so words drawn on the canvas get the round letters too
  }
  const FELT_ROUND = '600 20px Fredoka', FELT_SOFT = '800 20px Nunito';
  const roundFont = (px, w = 600) => `${w} ${px}px Fredoka, Nunito, ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif`;
  // felt Timmy for standing, walking, talking and flying gear; pixel Timmy keeps the poses felt has no art for yet
  // which special felt pose Timmy is in (null = standing/walking); pixel Timmy covers any pose the pack has no art for
  const feltPose = () => dad.kind === 'sleep' ? 'timmy-sleep' : (dad.arm || Math.abs(dad.rear || 0) > 0.01) ? 'timmy-dance' : dad.carrotBites ? 'timmy-eat' : dad.coffee ? 'timmy-sit' : null;
  const feltDad = () => feltReady() && (!feltPose() || !!felt.art[feltPose()]);

  // ---------- helpers ----------
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const youName = () => cfg.yourName || 'buddy';
  const twinNames = () => (Array.isArray(cfg.twins) && cfg.twins.length === 2 ? cfg.twins : ['Sussie', 'Mimi']);
  const wifeName = () => cfg.wifeName || 'Chili Pepper';
  const fill = (s, other) => s.replace(/\{you\}/g, youName()).replace(/\{fox\}/g, cfg.foxName).replace(/\{wife\}/g, wifeName()).replace(/\{wife\}/g, wifeName()).replace(/\{a\}/g, twinNames()[0]).replace(/\{b\}/g, twinNames()[1]).replace(/\{other\}/g, other || twinNames()[1])
;
  const todayKey = () => new Date().toDateString();
  const hm = (s) => { const [h, m] = String(s).split(':').map(Number); return (h || 0) * 60 + (m || 0); };
  const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
  function isSleepTime() {
    const n = nowMin(), w = hm(cfg.wakeTime), s = hm(cfg.sleepTime);
    return s > w ? (n >= s || n < w) : (n >= s && n < w);
  }
  const dayPart = () => { const h = new Date().getHours(); return h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening'; };

  // ---------- sound ----------
  // Two sets of effects: a tiny chiptune synth for the pixel look, and soft sounds for the felt look
  // (wooden mallets, a music box, puffs of wool), so nothing beeps around the felt family.
  let actx = null, softOut = null, softNoise = null;
  function softBus() { // everything soft goes through one gentle filter that rounds off the top
    if (!softOut) { softOut = actx.createBiquadFilter(); softOut.type = 'lowpass'; softOut.frequency.value = 4200; softOut.Q.value = 0.3; softOut.connect(actx.destination); }
    return softOut;
  }
  // one soft voice: a pure tone that starts gently; `slide` glides its pitch
  function hum(freq, dur, { vol = 0.08, when = 0, slide = null, type = 'sine', attack = 0.012 } = {}) {
    if (!cfg.sound) return;
    try {
      actx = actx || new AudioContext();
      const t = actx.currentTime + when, o = actx.createOscillator(), g = actx.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(attack, dur / 3)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(softBus()); o.start(t); o.stop(t + dur + 0.03);
    } catch {}
  }
  // a wooden mallet note (like a marimba): the note, with a quick knock two octaves up
  function mallet(freq, dur, { vol = 0.09, when = 0 } = {}) { hum(freq, dur, { vol, when, attack: 0.004 }); hum(freq * 4, Math.min(dur, 0.07), { vol: vol * 0.28, when, attack: 0.002 }); }
  // a music-box note: it rings on, with a little shimmer on top
  function chime(freq, dur, { vol = 0.07, when = 0 } = {}) { hum(freq, dur, { vol, when, attack: 0.003 }); hum(freq * 2, dur * 0.6, { vol: vol * 0.3, when, attack: 0.003 }); hum(freq * 3.01, dur * 0.35, { vol: vol * 0.12, when, attack: 0.003 }); }
  // a puff of wool: a short breath of filtered noise
  function puff(dur, { freq = 900, q = 0.8, vol = 0.1, when = 0, type = 'bandpass', slide = null } = {}) {
    if (!cfg.sound) return;
    try {
      actx = actx || new AudioContext();
      if (!softNoise) { softNoise = actx.createBuffer(1, Math.round(actx.sampleRate * 0.5), actx.sampleRate); const d = softNoise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
      const t = actx.currentTime + when, src = actx.createBufferSource(), f = actx.createBiquadFilter(), g = actx.createGain();
      src.buffer = softNoise; src.loop = true; f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
      if (slide) f.frequency.exponentialRampToValueAtTime(slide, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.012, dur / 3)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(f).connect(g).connect(softBus()); src.start(t, Math.random() * 0.3); src.stop(t + dur + 0.03);
    } catch {}
  }
  function tone(freq, dur, { type = 'square', vol = 0.035, when = 0, slide = null } = {}) {
    if (!cfg.sound) return;
    // with the felt look, the buzzy waves become soft ones (a little louder, because soft waves sound quieter)
    if (feltUi) return hum(freq, dur, { when, slide, type: type === 'sine' ? 'sine' : 'triangle', vol: vol * (type === 'sine' ? 1.2 : type === 'triangle' ? 1.5 : 2.2) });
    try {
      actx = actx || new AudioContext();
      const t = actx.currentTime + when;
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(actx.destination); o.start(t); o.stop(t + dur + 0.02);
    } catch {}
  }
  const chipSfx = {
    blip: (kid) => tone(kid ? rand(900, 1200) : rand(420, 620), 0.03, { vol: 0.02 }),
    coin: () => { tone(988, 0.07); tone(1319, 0.25, { when: 0.07 }); },
    jump: () => tone(280, 0.16, { slide: 760 }),
    hop: () => tone(330, 0.07, { slide: 560, vol: 0.03 }),
    thud: () => tone(140, 0.12, { type: 'triangle', slide: 70, vol: 0.05 }),
    hurt: () => tone(220, 0.25, { type: 'sawtooth', slide: 70, vol: 0.03 }),
    fanfare: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.14, { when: i * 0.11 })),
    lullaby: () => [784, 659, 784, 659, 698, 587, 523].forEach((f, i) => tone(f, 0.35, { when: i * 0.38, type: 'triangle', vol: 0.05 })),
    slurp: () => { tone(300, 0.25, { type: 'triangle', vol: 0.04, slide: 520 }); tone(520, 0.12, { type: 'triangle', vol: 0.03, when: 0.25, slide: 260 }); },
    kiss: () => { tone(900, 0.06, { type: 'sine', vol: 0.05, slide: 1400 }); tone(1500, 0.12, { type: 'sine', vol: 0.04, when: 0.07, slide: 700 }); },
    powerup: () => [523, 659, 784, 1047, 1319, 1568, 2093].forEach((fq, i) => tone(fq, 0.09, { type: 'square', vol: 0.035, when: i * 0.05 })),
    mgShoot: () => tone(900, 0.03, { type: 'sawtooth', vol: 0.014, slide: 300 }),
    throwIt: () => tone(260, 0.12, { type: 'triangle', vol: 0.03, slide: 520 }),
    shoot: () => tone(1300, 0.04, { type: 'square', vol: 0.018, slide: 500 }),
    boom: () => { tone(220, 0.22, { type: 'sawtooth', vol: 0.04, slide: 50 }); tone(120, 0.18, { type: 'square', vol: 0.03, when: 0.04, slide: 40 }); },
    pop: () => { tone(900, 0.05, { type: 'square', vol: 0.05, slide: 120 }); tone(200, 0.08, { type: 'sawtooth', vol: 0.03, when: 0.03, slide: 60 }); },
    boing: () => tone(420, 0.12, { type: 'sine', vol: 0.03, slide: 820 }),
    crunch: () => { tone(140, 0.05, { type: 'sawtooth', vol: 0.03 }); tone(95, 0.06, { type: 'sawtooth', vol: 0.03, when: 0.06 }); tone(180, 0.04, { type: 'square', vol: 0.02, when: 0.13 }); },
    bell: () => { for (const w of [0, 0.22]) { tone(2093, 0.1, { type: 'sine', vol: 0.045, when: w }); tone(2637, 0.18, { type: 'sine', vol: 0.03, when: w + 0.05 }); } },
    win: () => [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, 0.1, { when: i * 0.07 })),
    whoosh: () => { tone(200, 0.35, { type: 'sawtooth', vol: 0.02, slide: 900 }); tone(500, 0.25, { type: 'triangle', vol: 0.025, when: 0.05, slide: 1500 }); },
    fall: () => tone(900, 0.6, { type: 'triangle', vol: 0.04, slide: 150 }),
    dance: () => { const n = [523, 523, 784, 659, 698, 587, 659, 523]; for (let k = 0; k < 3; k++) n.forEach((f, i) => tone(f, 0.12, { when: k * 1.6 + i * 0.2 })); }
  };
  const PENTA = [262, 294, 330, 392, 440, 523]; // talking sounds like a few soft notes, not beeps
  const softSfx = {
    blip: (kid) => mallet(pick(PENTA) * (kid ? 2 : 1), 0.07, { vol: kid ? 0.024 : 0.03 }),
    coin: () => { chime(1319, 0.3); chime(1760, 0.6, { when: 0.09 }); },
    jump: () => hum(300, 0.18, { slide: 640, vol: 0.08 }),
    hop: () => { hum(250, 0.1, { slide: 400, vol: 0.07 }); puff(0.05, { freq: 900, vol: 0.03, type: 'lowpass' }); },
    thud: () => { hum(150, 0.16, { slide: 80, vol: 0.1, type: 'triangle' }); puff(0.1, { freq: 300, vol: 0.07, type: 'lowpass' }); },
    hurt: () => { hum(260, 0.3, { slide: 110, vol: 0.1, type: 'triangle' }); puff(0.18, { freq: 400, vol: 0.08, type: 'lowpass' }); },
    fanfare: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => chime(f, 0.5, { when: i * 0.12 })),
    lullaby: () => [784, 659, 784, 659, 698, 587, 523].forEach((f, i) => chime(f, 1.1, { when: i * 0.4, vol: 0.08 })),
    slurp: () => { hum(300, 0.25, { vol: 0.07, slide: 520 }); hum(520, 0.14, { vol: 0.05, when: 0.25, slide: 260 }); },
    kiss: () => { hum(900, 0.07, { vol: 0.07, slide: 1400 }); hum(1500, 0.14, { vol: 0.05, when: 0.07, slide: 700 }); },
    powerup: () => [523, 659, 784, 1047, 1319, 1568, 2093].forEach((f, i) => chime(f, 0.35, { when: i * 0.06, vol: 0.06 })),
    mgShoot: () => { puff(0.04, { freq: 1500, vol: 0.035 }); hum(420, 0.04, { vol: 0.022, slide: 260 }); },
    throwIt: () => hum(260, 0.14, { vol: 0.07, slide: 520 }),
    shoot: () => { hum(620, 0.07, { vol: 0.035, slide: 330 }); puff(0.05, { freq: 1100, vol: 0.03 }); },
    boom: () => { hum(150, 0.3, { vol: 0.16, slide: 45 }); puff(0.28, { freq: 520, vol: 0.11, type: 'lowpass', slide: 160 }); },
    pop: () => { hum(520, 0.09, { vol: 0.12, slide: 170 }); puff(0.07, { freq: 950, vol: 0.09 }); },
    boing: () => hum(320, 0.16, { vol: 0.07, slide: 680 }),
    crunch: () => [[0, 1300], [0.07, 1000], [0.14, 1600]].forEach(([w, f]) => puff(0.05, { freq: f, q: 1.4, vol: 0.11, when: w })),
    bell: () => { for (const w of [0, 0.24]) { chime(1047, 0.5, { when: w, vol: 0.08 }); chime(1319, 0.7, { when: w + 0.06, vol: 0.06 }); } },
    win: () => [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => chime(f, 0.45, { when: i * 0.08 })),
    whoosh: () => { puff(0.45, { freq: 400, slide: 2600, q: 1.2, vol: 0.14 }); hum(220, 0.3, { slide: 520, vol: 0.05 }); }, /* a rush of wind: the speed strips */
    fall: () => { hum(880, 0.65, { slide: 160, vol: 0.08 }); puff(0.5, { freq: 1200, slide: 300, vol: 0.05 }); }, /* a slide-whistle drop: down a crevasse */
    dance: () => { const n = [523, 523, 784, 659, 698, 587, 659, 523]; for (let k = 0; k < 3; k++) n.forEach((f, i) => mallet(f, 0.22, { when: k * 1.6 + i * 0.2 })); }
  };
  // Recorded game sounds (assets/sfx, made with Higgsfield's Mirelo SFX). When one has loaded it plays instead of
  // the synth; until then, or if it can't load, the synth sound above plays as before. Talking (blip) stays synth.
  const SAMPLED = { jump: 0.55, hop: 0.5, coin: 0.5, powerup: 0.45, hurt: 0.5, pop: 0.55, boing: 0.5, thud: 0.6, boom: 0.5, throwIt: 0.5, bell: 0.4, fanfare: 0.45, win: 0.45, whoosh: 0.5, fall: 0.5 };
  const samples = {}; let samplesAsked = false;
  function loadSamples() {
    if (samplesAsked || !actx || !api.gameSfx) return;
    samplesAsked = true;
    api.gameSfx().then(all => { for (const [n, bytes] of Object.entries(all || {})) if (SAMPLED[n]) {
      const ab = bytes.buffer ? bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) : bytes;
      actx.decodeAudioData(ab).then(b => { samples[n] = b; }, () => {});
    } }, () => {});
  }
  function playSample(n) {
    const b = samples[n];
    if (!b) return false;
    try {
      const src = actx.createBufferSource(), g = actx.createGain();
      src.buffer = b; src.playbackRate.value = 0.96 + Math.random() * 0.08; // a touch of variety so repeats don't sound stamped
      g.gain.value = SAMPLED[n];
      src.connect(g).connect(actx.destination); src.start();
      return true;
    } catch { return false; }
  }
  const synthSfx = new Proxy(chipSfx, { get: (t, k) => (feltUi && softSfx[k]) || t[k] }); // the set that goes with the look on screen
  const sfx = new Proxy(synthSfx, { get: (t, k) => {
    const synth = t[k];
    if (typeof k !== 'string' || !SAMPLED[k]) return synth;
    return (...a) => {
      if (!cfg.sound) return;
      try { actx = actx || new AudioContext(); loadSamples(); } catch {}
      if (!playSample(k) && synth) synth(...a);
    };
  } });
  if (cfg.sound) { try { actx = actx || new AudioContext(); loadSamples(); } catch {} } // decode them early so the first jump already sounds right

  // ---------- Timmy ----------
  const dad = { lift: 0, star: 0, hunger: 30, carrotBites: null, coffee: 0, x: W * 0.62, jump: 0, vy: 0, dir: -1, kind: 'stand', target: null, speed: 60, frame: 0, ft: 0, eyes: 'open',
    blink: false, mouth: false, wag: 0, breath: false, emote: 0 };
  let mode = 'awake'; // awake | sleep | nap | coffee | eating | flying | dance | dive
  let hungryAsked = 0;
  let updateWaiting = null; // an update found while Timmy slept: shown when he wakes up
  let manualSleepUntil = 0, stayUpUntil = 0, lateWarned = 0;
  let thinkT = 3, chatterT = 40, breakT = (cfg.breakReminderMinutes || 50) * 60;
  const particles = [];

  function burst(kind, x, y, n = 1, text) {
    for (let k = 0; k < n; k++) particles.push({ kind, x: x + rand(-10, 10), y, vx: rand(-20, 20), vy: kind === 'crumb' ? rand(20, 70) : rand(-60, -30), life: kind === 'z' ? 3 : 1.6, t: 0, text });
  }

  // ---------- 🗣️ his voice ----------
  // Uses the Mac's built-in voices (free, offline). Timmy: a bit higher and playful;
  // the twins: squeaky toddler voices; Chili Pepper: soft and warm.
  let voices = [];
  const loadVoices = () => { try { voices = window.speechSynthesis ? speechSynthesis.getVoices() : []; } catch { voices = []; } };
  if (window.speechSynthesis) { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }
  const elevenReady = () => cfg.voice !== false && cfg.elevenOn !== false && !!cfg.elevenVoice;
  const kokoroOn = () => cfg.voice !== false && cfg.kokoro !== false && !!api.kokoroSpeak;
  const voiceOn = () => elevenReady() || kokoroOn() || (cfg.voice !== false && !!window.speechSynthesis && voices.length > 0);
  const english = () => voices.filter((v) => /^en([-_]|$)/i.test(v.lang));
  const firstOf = (names) => { const list = english(); for (const n of names) { const v = list.find((x) => x.name.startsWith(n)); if (v) return v; } return list[0] || voices[0] || null; };
  const dadVoice = () => (cfg.voiceName && voices.find((v) => v.name === cfg.voiceName)) || firstOf(['Daniel', 'Alex', 'Aaron', 'Tom', 'Fred', 'Samantha']);
  const softVoice = () => firstOf(['Samantha', 'Karen', 'Moira', 'Tessa', 'Victoria', 'Fiona']);
  let elevenAudio = null, elevenTurn = 0, elevenWarned = false;
  // who: 'dad' (Timmy), 'kids' (Sussie & Mimi share one voice) or 'wife' (Chili Pepper)
  const familyVoice = (who) => (who === 'kids' ? cfg.elevenVoiceKids : who === 'wife' ? cfg.elevenVoiceWife : cfg.elevenVoice) || '';
  const chan = {};
  async function elevenPlay(text, who = 'dad', b = null, ch = who) { // ch: the channel (each twin her own)
    holdBubble(b);
    const c = chan[ch] = chan[ch] || { turn: 0, audio: null };
    const turn = ++c.turn;
    if (c.audio) { try { c.audio.pause(); } catch {} c.audio = null; }
    if (who === 'dad') try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch {}
    const res = await api.elevenSpeak(text, familyVoice(who));
    if (turn !== c.turn) { finishBubble(b); return; }      // they already started saying something newer
    const mac = who === 'dad' ? 'dad' : who === 'wife' ? 'wife' : 'sussie';
    if (!res || !res.ok) {
      if (!elevenWarned && res && res.error && res.error !== 'offline' && res.error !== 'not set up') {
        elevenWarned = true;
        setTimeout(() => say('dad', `My ElevenLabs voice isn't working (${res.error}). I'll use my Mac voice for now.`, { life: 6 }), 300);
      }
      return macSpeak(mac, text, b);                        // never go silent
    }
    try {
      const url = URL.createObjectURL(new Blob([res.audio], { type: 'audio/mpeg' }));
      const a = new Audio(url); a.volume = 0.95; c.audio = a; elevenAudio = who === 'dad' ? a : elevenAudio;
      if (who === 'kids') { a.preservesPitch = false; a.playbackRate = 1.12; } // a little higher: they're 3
      a.onplaying = () => { const d = isFinite(a.duration) && a.duration > 0 ? a.duration / a.playbackRate : text.length / 15; paceBubble(b, d); };
      a.onended = () => { URL.revokeObjectURL(url); finishBubble(b); };
      await a.play();
    } catch (e) {
      try { api.logError && api.logError('eleven play: ' + (e && e.message)); } catch {}
      if (!elevenWarned) { elevenWarned = true; setTimeout(() => say('dad', `I couldn't play my ElevenLabs voice (${(e && e.name) || 'audio error'}). Using my Mac voice for now.`, { life: 6 }), 300); }
      macSpeak(mac, text, b);
    }
  }
  function speak(who, text, b) {
    if (!voiceOn() || cfg.quiet) return;
    const clean = String(text)
      .replace(/\p{Extended_Pictographic}|️|‍|[⏰✅✈️🗣️🎙️]/gu, '')
      .replace(/\*[^*]+\*/g, '')            // *happy tail wag* is acted, not read out
      .replace(/https?:\/\/\S+/g, 'a link')
      .replace(/[“”"«»]/g, '').replace(/\s+/g, ' ').trim();
    if (!clean || /^[.\s!?]+$/.test(clean)) return;
    if (kokoroOn()) return kokoroPlay(who, clean, b);
    speakOther(who, clean, b);
  }
  function speakOther(who, clean, b) { // ElevenLabs when it is set up, otherwise the Mac's own voice
    if (who === 'dad' && elevenReady()) return elevenPlay(clean, 'dad', b);
    if (who !== 'dad' && cfg.voice !== false && cfg.elevenOn !== false) {
      const fam = who === 'wife' ? 'wife' : 'kids';
      if (familyVoice(fam)) return elevenPlay(clean, fam, b, fam === 'kids' ? 'kids' + who : fam);
    }
    macSpeak(who, clean, b);
  }
  // ---------- 🗣️ Kokoro: free natural voices made on this computer ----------
  // Timmy has his own man's voice; Chili Pepper a warm woman's voice; the twins share a bright voice, played a little
  // higher (Mimi a touch higher than Sussie). While the voice engine is still warming up, the line uses the old voices.
  const KOKORO_MEN = ['am_michael', 'am_fenrir', 'am_puck', 'bm_george', 'bm_fable', 'am_eric', 'am_liam', 'am_onyx', 'am_echo', 'am_adam', 'bm_lewis', 'bm_daniel'];
  const KOKORO_WOMEN = ['af_heart', 'af_bella', 'af_nicole', 'af_sarah', 'af_nova', 'af_sky', 'af_aoede', 'af_kore', 'af_jessica', 'af_river', 'af_alloy', 'bf_emma', 'bf_isabella', 'bf_alice', 'bf_lily'];
  const kokoroName = (v) => { const n = String(v || '').slice(3); return n ? n[0].toUpperCase() + n.slice(1) : '?'; };
  const kokoroDefault = { dad: 'am_michael', wife: 'af_heart', kids: 'af_bella' };
  const kokoroKey = { dad: 'kokoroVoice', wife: 'kokoroVoiceWife', kids: 'kokoroVoiceKids' };
  const kokoroCast = (who, voice) => who === 'dad' ? { voice: voice || cfg.kokoroVoice || kokoroDefault.dad, speed: 1.05, pitch: 1.04 }
    : who === 'wife' ? { voice: voice || cfg.kokoroVoiceWife || kokoroDefault.wife, speed: 1, pitch: 1.03 }
    : { voice: voice || cfg.kokoroVoiceKids || kokoroDefault.kids, speed: 0.95, pitch: who === 1 || who === 'mimi' ? 1.24 : 1.17 };
  let kctx = null; const kjobs = {};
  function kokoroStop(job) {
    if (!job) return;
    delete kjobs[job.id];
    if (!job.local) try { api.kokoroCancel(job.id); } catch {}
    for (const s of job.sources) { try { s.onended = null; s.stop(); } catch {} }
    job.sources.length = 0;
    if (job.b) finishBubble(job.b);                        // stopped early: its bubble mustn't wait for an end that never comes
    if (job.resolve) job.resolve(null);
  }
  // make a line without playing it (the voice picker keeps one sample of every voice ready, so a tap plays at once)
  async function kokoroFetch(text, voice, speed) {
    let res = null;
    try { res = await api.kokoroSpeak(text, voice, speed); } catch {}
    if (!res || !res.ok) return null;
    return new Promise((resolve) => {
      kjobs[res.id] = { id: res.id, store: [], sources: [], resolve };
      setTimeout(() => { if (kjobs[res.id] && kjobs[res.id].resolve === resolve) { delete kjobs[res.id]; resolve(null); } }, 25000); // the voice engine stopped: give up
    });
  }
  let ksampleN = 0;
  function kokoroPlaySample(who, sample) { // sample: { parts: [Float32Array], rate }
    const key = who === 'dad' ? 'dad' : who === 'wife' ? 'wife' : 'kids';
    const c = chan[key] = chan[key] || { turn: 0, audio: null };
    c.turn++;
    if (c.audio) { try { c.audio.pause(); } catch {} c.audio = null; }
    kokoroStop(c.k);
    try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch {}
    const job = c.k = { id: 'sample' + (++ksampleN), who, text: '', b: null, pitch: kokoroCast(who).pitch, next: 0, sources: [], played: 0, local: true };
    kjobs[job.id] = job;
    sample.parts.forEach((pcm, i) => kokoroPart({ id: job.id, audio: pcm, rate: sample.rate, last: i === sample.parts.length - 1 }));
  }
  async function kokoroPlay(who, text, b) {
    holdBubble(b);
    const key = who === 'dad' ? 'dad' : who === 'wife' ? 'wife' : 'kids' + who; // each twin has her own channel: one no longer cuts the other off
    const c = chan[key] = chan[key] || { turn: 0, audio: null };
    const turn = ++c.turn;
    if (c.audio) { try { c.audio.pause(); } catch {} c.audio = null; }
    kokoroStop(c.k); c.k = null;
    if (who === 'dad') try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch {}
    const cast = kokoroCast(who);
    let res = null;
    try { res = await api.kokoroSpeak(text, cast.voice, cast.speed); } catch {}
    if (turn !== c.turn) { if (res && res.ok) try { api.kokoroCancel(res.id); } catch {} finishBubble(b); return; }
    if (!res || !res.ok) {
      c.turn--;
      // it has worked on this Mac before and is only starting up: show the words now and say them in his own voice
      // the moment it is ready, rather than switching to the Mac voice
      if (kokoroWorked && res && res.error === 'warming up') { kwait.set(key, { who, text, b }); if (b) { b.wait = false; b.speaking = false; } return; }
      return speakOther(who, text, b);                  // switched off or broken: never go silent
    }
    c.k = kjobs[res.id] = { id: res.id, who, text, b, pitch: cast.pitch, next: 0, sources: [], played: 0, chan: c };
  }
  function kokoroPart(p) {
    const job = kjobs[p.id];
    if (!job) return;                                      // an older line that was cut off
    if (job.store) {
      if (p.error || !p.audio) { delete kjobs[job.id]; return job.resolve(null); }
      job.store.push(new Float32Array(p.audio)); job.rate = p.rate || 24000;
      if (p.last) { delete kjobs[job.id]; job.resolve({ parts: job.store, rate: job.rate }); }
      return;
    }
    if (p.error || !p.audio) {
      delete kjobs[job.id];
      try { api.logError && api.logError('kokoro speak: ' + p.error); } catch {}
      if (!job.played) speakOther(job.who, job.text, job.b); else finishBubble(job.b);
      return;
    }
    try {
      kctx = kctx || new (window.AudioContext || window.webkitAudioContext)();
      if (kctx.state === 'suspended') kctx.resume();
      const pcm = new Float32Array(p.audio);
      const buf = kctx.createBuffer(1, pcm.length, p.rate || 24000);
      buf.copyToChannel(pcm, 0);
      const src = kctx.createBufferSource(), gain = kctx.createGain();
      src.buffer = buf; src.playbackRate.value = job.pitch; gain.gain.value = 0.95;
      src.connect(gain); gain.connect(kctx.destination);
      const at = Math.max(kctx.currentTime + 0.03, job.next), secs = buf.duration / job.pitch;
      job.next = at + secs;
      if (!job.played) paceBubble(job.b, p.last ? secs : Math.max(secs, job.text.length / 15)); // the words appear in time with the voice
      if (job.b && !job.b.interactive) job.b.life = Math.max(job.b.life, job.b.t + (job.next - kctx.currentTime) + 2.2); // every piece keeps the bubble up until it has been said
      job.played++; job.sources.push(src);
      if (p.last) src.onended = () => { if (kjobs[job.id]) { delete kjobs[job.id]; finishBubble(job.b); } };
      src.start(at);
    } catch (e) {
      delete kjobs[job.id];
      try { api.logError && api.logError('kokoro play: ' + (e && e.message)); } catch {}
      if (!job.played) speakOther(job.who, job.text, job.b); else finishBubble(job.b);
    }
  }
  let kokoroState = 'off', kokoroSince = 0, kokoroTold = false, kokoroWorked = false;
  const kwait = new Map(); // channel -> the line waiting for the voice to finish starting up
  if (api.kokoroStatus) api.kokoroStatus().then((k) => { if (k && k.worked) kokoroWorked = true; }).catch(() => {});
  if (api.on) api.on('kokoro', (m) => {
    if (m && m.part) return kokoroPart(m.part);
    if (!m || !m.status) return;
    const was = kokoroState; kokoroState = m.status.state; if (m.status.worked) kokoroWorked = true;
    if (kokoroState === 'ready') { // lines that were waiting for the voice: said now, if they are still showing
      for (const [, w] of kwait) if (w.b && [...bubbles.values()].includes(w.b)) kokoroPlay(w.who, w.text, w.b);
      kwait.clear();
    }
    if (kokoroState === 'error') { for (const [, w] of kwait) if (w.b && [...bubbles.values()].includes(w.b)) speakOther(w.who, w.text, w.b); kwait.clear(); }
    if (kokoroState === 'loading' && was !== 'loading') kokoroSince = performance.now();
    // the very first time, the voice is a big download: tell them when it has arrived
    if (kokoroState === 'ready' && was === 'loading' && !kokoroTold && performance.now() - kokoroSince > 25000 && mode === 'awake') { kokoroTold = true; say('dad', 'My new voice just arrived! How do I sound? 🗣️', { life: 6 }); }
  });
  // 🎧 The voice picker: every voice on one page, for Timmy, Chili Pepper and the twins. A sample of each voice is made
  // in the background as soon as the page opens, so tapping a name plays it straight away, and the tap also chooses it.
  const ksamples = {};
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  let kpick = 0;
  async function pickKokoroVoice(who = 'dad') {
    if (mode === 'sleep' || mode === 'nap') wakeUp('quiet');
    scene++;
    const turn = ++kpick;
    if (cfg.kokoro === false) { await api.prefAction('toggle:kokoro'); cfg.kokoro = true; }
    const twins = twinNames();
    const voices = who === 'dad' ? KOKORO_MEN : KOKORO_WOMEN;
    const text = who === 'kids' ? `Hi Daddy! Let's play!` : who === 'wife' ? `Hi my love! It's me, ${wifeName()}.` : `Hi! I'm ${cfg.foxName}. Do you like my voice?`;
    const cast = (v) => kokoroCast(who === 'kids' ? 'sussie' : who, v);
    const id = (v) => `${who}|${v}|${text}`;
    const current = () => cfg[kokoroKey[who]] || kokoroDefault[who];
    let want = '', list = null, note = null;
    const paint = () => {
      if (!list) return;
      list.querySelectorAll('button[data-v]').forEach((x) => {
        const v = x.dataset.v;
        x.classList.toggle('picked', v === current());
        x.textContent = `${ksamples[id(v)] ? (v === current() ? '✅' : '▶') : '⏳'} ${kokoroName(v)}`;
        x.title = v[0] === 'b' ? 'British' : 'American';
      });
    };
    const choose = async (v) => {
      cfg[kokoroKey[who]] = v; cfg.voice = true; want = v; paint();
      api.prefAction('set-kokoro-voice', { who, voice: v });
      if (ksamples[id(v)]) { want = ''; kokoroPlaySample(who === 'kids' ? 'sussie' : who, ksamples[id(v)]); }
    };
    say('dad', 'Tap a name to hear it. The one you tap is chosen 🎧', { menu: true, keep: true, life: 600, custom: (el) => {
      const tabs = document.createElement('div'); tabs.className = 'btns';
      for (const [w, label] of [['dad', `🦊 ${cfg.foxName}`], ['wife', `🐰 ${wifeName()}`], ['kids', `👧 ${twins[0]} & ${twins[1]}`]]) {
        const t = btn(label, () => pickKokoroVoice(w)); if (w === who) t.classList.add('picked'); tabs.appendChild(t);
      }
      el.appendChild(tabs);
      note = document.createElement('div'); note.className = 'you'; note.style.display = 'none'; el.appendChild(note);
      list = document.createElement('div'); list.className = 'btns voicegrid';
      for (const v of voices) { const x = btn('', () => choose(v)); x.dataset.v = v; list.appendChild(x); }
      el.appendChild(list);
      const row = document.createElement('div'); row.className = 'btns';
      row.appendChild(btn('← Back', () => { kpick++; openMainMenu('settings'); }));
      row.appendChild(btn('✅ Done', () => { kpick++; shut('dad'); say('dad', 'Lovely! These are our voices now 🗣️', { life: 4 }); }));
      el.appendChild(row);
      paint();
    } });
    // make the samples: the one just tapped first, then the chosen one, then the rest
    while (turn === kpick && list && list.isConnected) {
      const order = [want, current(), ...voices].filter((v) => v && !ksamples[id(v)]);
      if (!order.length) { if (note) note.style.display = 'none'; await sleep(300); continue; }
      const v = order[0], c = cast(v);
      const got = await kokoroFetch(text, c.voice, c.speed);
      if (turn !== kpick) break;
      if (!got) { // the voice engine is still getting ready (the first time it is a big download)
        const st = await api.kokoroStatus();
        if (note) { note.style.display = ''; note.textContent = st.state === 'error' ? `The free voices aren't working: ${st.error || 'unknown problem'}` : `Getting the voices ready… ${st.pct ? st.pct + '%' : ''}`; }
        if (st.state === 'error') break;
        await sleep(1500); continue;
      }
      if (note) note.style.display = 'none';
      ksamples[id(v)] = got; paint();
      if (want === v) { want = ''; kokoroPlaySample(who === 'kids' ? 'sussie' : who, got); }
    }
  }
  function macSpeak(who, clean, b) {
    if (cfg.voice === false || !window.speechSynthesis || !voices.length) { finishBubble(b); return; }
    try {
      const u = new SpeechSynthesisUtterance(clean);
      if (who === 'dad') { speechSynthesis.cancel(); u.voice = dadVoice(); u.pitch = 1.25; u.rate = 1.05; }
      else if (who === 'wife') { u.voice = softVoice(); u.pitch = 1.35; u.rate = 1.0; }
      else { u.voice = softVoice(); u.pitch = 1.9; u.rate = 1.15; }      // Sussie & Mimi
      u.volume = 0.9;
      holdBubble(b);
      u.onstart = () => paceBubble(b, clean.length / (14 * u.rate)); // about 14 letters a second
      u.onend = () => finishBubble(b);
      speechSynthesis.speak(u);
    } catch { finishBubble(b); }
  }
  async function nextVoice() {
    loadVoices();
    const list = english();
    if (!list.length) return say('dad', "I can't find any voices on this Mac 🤔 (System Settings → Accessibility → Spoken Content)", { life: 6 });
    const cur = dadVoice();
    const i = Math.max(0, list.findIndex((v) => cur && v.name === cur.name));
    const v = list[(i + 1) % list.length];
    cfg.voiceName = v.name; cfg.voice = true;
    await api.prefAction('set-voice', v.name);
    if (!(await api.getPrefs()).voice) await api.prefAction('toggle:voice');
    say('dad', `Hi! This is my ${v.name.split(' ')[0]} voice. Do you like it? Tap Change voice again for another one.`, { life: 6 });
  }

  // choose Timmy's voice from your ElevenLabs account (he says a sample line in each)
  async function pickElevenVoice(first, who = 'dad') {
    if (mode === 'sleep' || mode === 'nap') wakeUp('quiet');
    scene++;
    const r = await api.elevenVoices();
    if (!r.ok) return say('dad', r.error === 'no-key' ? 'First I need your ElevenLabs API key 🎙️' : `Hmm, I couldn't get your voices (${r.error}).`, { life: 6, buttons: r.error === 'no-key' ? [['🔑 Add key', () => openKeyPrompt('eleven')]] : null });
    if (!r.voices.length) return say('dad', 'Your ElevenLabs account has no voices yet. Add or design one there (Voices → My Voices), then try again! 🎙️', { life: 8 });
    const key = who === 'kids' ? 'elevenVoiceKids' : who === 'wife' ? 'elevenVoiceWife' : 'elevenVoice';
    const twins = twinNames();
    const sample = who === 'kids' ? `Hi! I'm ${twins[0]}! And I'm ${twins[1]}! Hehehe, let's play, Daddy!` : who === 'wife' ? `Hi my love! It's me, ${wifeName()}. Do you like my new voice? Mwah!` : `Hi ${youName()}! I'm ${cfg.foxName}. Do you like my new voice?`;
    const title = who === 'kids' ? `Pick a voice for ${twins[0]} & ${twins[1]} 👧👧 (I'll make it a little higher, they're 3!)` : who === 'wife' ? `Pick a voice for ${wifeName()} 🐰💕` : first ? 'IT WORKS! 🎉 Now pick my voice. Tap one to hear it:' : 'Tap a voice to hear it 🎙️';
    say('dad', title, { menu: true, keep: true, life: 300, custom: (el) => {
      const list = document.createElement('div'); list.className = 'tasklist voices';
      const mark = () => list.querySelectorAll('.trow').forEach((x) => x.classList.toggle('picked', x.dataset.id === (cfg[key] || '')));
      if (who !== 'dad') {
        const row = document.createElement('div'); row.className = 'trow'; row.dataset.id = '';
        row.appendChild(btn('🖥️ Mac voice (free)', async () => { await api.elevenPick('', '', who); cfg[key] = ''; cfg[key + 'Name'] = ''; mark(); macSpeak(who === 'wife' ? 'wife' : 'sussie', sample); }, 'tt'));
        list.appendChild(row);
      }
      for (const v of r.voices.slice(0, 40)) {
        const row = document.createElement('div'); row.className = 'trow'; row.dataset.id = v.id;
        row.appendChild(btn(`▶ ${v.name}${v.category === 'generated' || v.category === 'cloned' ? ' ⭐' : ''}${v.desc ? ' · ' + v.desc.slice(0, 40) : ''}`, async () => {
          await api.elevenPick(v.id, v.name, who); cfg[key] = v.id; cfg[key + 'Name'] = v.name; cfg.elevenOn = true; cfg.voice = true;
          mark(); elevenPlay(sample, who);
        }, 'tt'));
        list.appendChild(row);
      }
      mark();
      el.appendChild(list);
      const row = document.createElement('div'); row.className = 'btns';
      row.appendChild(btn('✅ Keep this voice', () => { shut('dad'); say('dad', who === 'dad' ? (cfg.elevenVoice ? 'Great choice! This is my voice now 🦊🎙️' : 'Pick one first! 🎙️') : 'Perfect! They\'ll love it 💕', { life: 4 }); }));
      el.appendChild(row);
    } });
  }

  // ---------- speech bubbles ----------
  const bubbleRoot = document.getElementById('bubbles');
  const bubbles = new Map(); // speaker -> {el, text, shown, t, life}
  let lastUserAct = -1e9;     // when you last clicked or typed in Timmy's window (quiet mode still answers you)
  window.addEventListener('mousedown', () => { lastUserAct = performance.now(); }, true);
  window.addEventListener('keydown', () => { lastUserAct = performance.now(); }, true);
  const sayQueue = new Map(); // speaker -> the next plain line, said once the current one is finished
  function say(who, text, { buttons = null, life = null, kid = false, custom = null, menu = false, you = null, chat = false, force = false, keep = false, cls = '', important = false, fresh = false } = {}) {
    const speaker = who === 'dad' ? dad : who === 'wife' ? wife : kits[who];
    if (!speaker) return null;
    // 🤫 quiet mode: nobody says or writes anything on their own. Menus you open, answers you asked for, reminders and
    // the alerts you switched on still show (as text, without a voice).
    if (cfg.quiet && !(menu || custom || chat || you || keep || important || (buttons && performance.now() - lastUserAct < 30000))) return null;
    // a twin right next to a talking Timmy would cover his bubble: send a heart instead (or, if you clicked her, let her talk)
    if (who !== 'dad' && who !== 'wife' && bubbles.get('dad') && Math.abs(speaker.x - dad.x) < 230) {
      if (!force || bubbles.get('dad').interactive || chatOpen) { burst('heart', speaker.x, GROUND - KIT.h, 1); return null; }
      shut('dad');
    }
    // a plain line waits for the one he is still saying to finish (it used to cut him off mid-sentence)
    const plain = !buttons && !custom && !menu && !chat && !you;
    const cur = bubbles.get(who);
    if (plain && cur && !cur.interactive && !cur.chat && !/^\.{1,4}$/.test(cur.full) && (cur.speaking || cur.wait || cur.shown < Array.from(cur.full).length || cur.t < (cur.readUntil || 0))) {
      const q = (sayQueue.get(who) || []).filter((x) => !(fresh && x.opts.fresh)); q.push({ text, opts: { life, kid, force, keep, cls, fresh }, at: performance.now(), scene }); /* a game line only waits for the newest one: no 'One more!' after the boss is beaten */
      sayQueue.set(who, q.slice(-3));
      return cur;
    }
    if (!plain) sayQueue.delete(who);
    shut(who);
    const el = document.createElement('div');
    el.className = 'bubble' + (menu || (buttons && buttons.length > 3) ? ' menu' : '') + (who === 'dad' ? '' : who === 'wife' ? ' wife' : ' kid') + (cls ? ' ' + cls : '');
    const name = who === 'dad' ? cfg.foxName : who === 'wife' ? wifeName() : twinNames()[who];
    el.innerHTML = `<span class="who"></span><span class="txt"><span class="shown"></span><span class="rest"></span></span>`;
    el.querySelector('.who').textContent = name;
    if (you) { const y = document.createElement('span'); y.className = 'you'; y.textContent = 'You: ' + you; el.insertBefore(y, el.firstChild); }
    if (buttons) {
      const row = document.createElement('div'); row.className = 'btns';
      buttons.forEach(([label, fn]) => { const b = document.createElement('button'); b.textContent = label; b.onclick = (e) => { e.stopPropagation(); fn(); }; row.appendChild(b); });
      el.appendChild(row);
    }
    if (custom) custom(el);
    bubbleRoot.appendChild(el);
    const full = fill(text, typeof who === 'number' ? twinNames()[1 - who] : undefined);
    el.querySelector('.rest').textContent = full; // lay out the whole message now, so the bubble never resizes while typing
    const b = { keep, chat, menu: !!custom, interactive: !!(buttons || custom), el, speaker, full, shown: 0, t: 0, life: life || (buttons || custom ? 60 : Math.max(4, full.length * 0.07 + 2.5)), kid: who !== 'dad' };
    bubbles.set(who, b);
    if (!menu && !/^\.{1,4}$/.test(full)) speak(who, full, b);
    return b;
  }
  // the words appear as they are spoken: start typing when the voice starts, finish when it ends
  function holdBubble(b) { if (!b) return; b.speaking = true; if (!b.wait && b.shown === 0) { b.wait = true; b.waitT = 0; } }
  function paceBubble(b, secs) {
    if (!b) return;
    b.wait = false;
    const n = (b.chars || Array.from(b.full)).length - Math.floor(b.shown);
    b.cps = clamp(n / Math.max(0.5, secs * 0.95), 6, 40);
    if (!b.interactive) b.life = Math.max(b.life, b.t + secs + 2.5);
  }
  function finishBubble(b) { if (b) { b.wait = false; b.cps = 80; if (b.speaking) { b.speaking = false; if (!b.interactive) { b.readUntil = b.t + 1.5; b.life = Math.max(b.life, b.t + 2.2); } } } } // left up a moment to finish reading
  function shut(who) { const b = bubbles.get(who); if (b) { b.el.remove(); bubbles.delete(who); } }
  function speakerTop(s = dad, steady = false) {
    const j = steady ? 0 : s.jump; // bubbles stay put while their speaker hops
    if (s === dad && dad.inPlane && flight) return GROUND - flight.plane.alt - planeH() + 8; // over his head in the cockpit
    if (s === dad && dive) return Math.max(70, dive.foxScreen()[1] - (dive.phase === 'swim' ? 96 : 150) * dive.u); // over the diver, or over his head in the boat
    if (s === dad && meadow) return Math.max(110, meadow.foxScreen()[1] - 10); // over his head in the meadow
    if (s === wife) return GROUND - ((feltReady() && felt.art['bunny-side'] ? FELT_BUN_H : BUN.h) - 6) - j;
    if (s !== dad) return GROUND - ((s.ride ? RIDE.h : feltReady() && felt.art['kit-sussie-side'] ? FELT_KID_H + 6 : KIT.h) - 6) - j;
    return GROUND - (dad.kind === 'sleep' ? 50 : feltDad() ? FELT_H - 10 : DAD.h - 8) - j - (dad.lift || 0);
  }
  // Make Timmy's strip of screen taller while a big bubble is showing, so nothing gets cut off.
  let heightT = 0;
  function fitWindow(dt) { // the window stays full height (main.js); only the canvas strip grows and shrinks
    heightT -= dt;
    let need = 420;
    // the whole screen is his sky (or his dance hall, or the sea, or wherever you carry him); balloons let go float up
    if (flight || disco || dive || diveWait || meadow || meadowWait || carry || hugGlow > 0 || props.some((p) => p.type === 'balloon' && p.free) || particles.some((p) => p.y < H - 400)) need = H;
    need = Math.min(H, need);
    if (need >= bandH) heightT = 1.5;                       // wait a moment before shrinking again
    if (need > bandH || (need < bandH && heightT <= 0)) { bandH = need; sizeCanvas(); }
  }
  function updateBubbles(dt) {
    for (const [who, b] of bubbles) {
      b.t += dt;
      const chars = b.chars || (b.chars = Array.from(b.full)); // whole characters, so emojis never split in half
      if (b.wait) { b.waitT += dt; if (b.waitT > 3.5) b.wait = false; } // voice is on its way (never wait forever)
      else if (b.shown < chars.length) {
        const before = Math.floor(b.shown);
        b.shown = Math.min(chars.length, b.shown + dt * (b.cps || 40));
        const now = Math.floor(b.shown);
        if (now !== before) {
          if (before % 2 === 0 && chars[before] !== ' ' && !voiceOn()) sfx.blip(b.kid);
          b.el.querySelector('.shown').textContent = chars.slice(0, now).join('');
          b.el.querySelector('.rest').textContent = chars.slice(now).join('');
          if (now >= chars.length && !b.interactive) { b.readUntil = b.t + clamp(chars.length * 0.025, 1.2, 3); b.life = Math.max(b.life, b.readUntil); } // a moment to read the end
        }
      }
      b.speaker.mouth = b.shown < chars.length && Math.floor(b.t * 8) % 2 === 0;
      // steady position: only move when the speaker really walks, not when he hops; whole pixels only
      const half = Math.ceil((b.el.offsetWidth || 200) / 2) + 6;
      const left = Math.round(clamp(b.speaker.x, half, W - half));
      let bottom = Math.round(H - speakerTop(b.speaker, !b.speaker.flying) + 14);
      const hgt = b.el.offsetHeight || 60;
      // only while flying high up: no room above, so show it under his feet (on the ground the strip grows instead)
      if (b.speaker.flying && H - bottom - hgt < 4) bottom = Math.round(H - (GROUND - b.speaker.jump) - hgt - 12);
      if (meadow && b.speaker === dad && meadow.footScreen) { /* in a level, never over the HUD: high up, the bubble goes under him */
        const hudEl = document.getElementById('hud'), hudB = hudEl && hudEl.offsetParent ? hudEl.getBoundingClientRect().bottom : 0;
        if (H - bottom - hgt < hudB + 6) bottom = Math.round(H - meadow.footScreen() - hgt - 12); }
      if (left !== b.left) { b.left = left; b.el.style.left = left + 'px'; }
      if (bottom !== b.bottom) { b.bottom = bottom; b.el.style.bottom = bottom + 'px'; }
      const busy = (b.speaking || b.wait || b.shown < chars.length) && b.t < b.life + 12; // never close while he is still talking (but don't hang on a voice that never came)
      const waiting = sayQueue.has(who) && b.t >= (b.readUntil || 0) && !b.interactive; // the next line is waiting: move on once this one is read
      if ((b.t > b.life || waiting) && !(b.chat && chatOpen) && !busy) {
        b.speaker.mouth = false; shut(who);
        const q = (sayQueue.get(who) || []).filter((x) => x.scene === scene && performance.now() - x.at < (x.opts.fresh ? 3000 : 12000)), next = q.shift();
        if (q.length) sayQueue.set(who, q); else sayQueue.delete(who);
        if (next) say(who, next.text, next.opts);
      }
    }
  }

  // ---------- day & night ----------
  // Lines queued for a scene are dropped if the scene changes (e.g. a game starts).
  let scene = 0;
  // a scene's next step waits while someone is still talking (lines now last as long as they're spoken)
  const talking = () => { for (const [, b] of bubbles) if (!b.interactive && (b.wait || (b.cps && b.shown < (b.chars || []).length))) return true; return false; };
  // like later(), but it still runs if the scene changes: for steps that put him back to normal, so he can never get stuck
  const whenQuiet = (fn, ms) => { const go = (n) => { if (n < 60 && talking()) return setTimeout(() => go(n + 1), 250); fn(); }; setTimeout(() => go(0), ms); };
  const later = (fn, ms) => { const sc = scene; const go = (n) => { if (sc !== scene) return; if (n < 60 && talking()) return setTimeout(() => go(n + 1), 250); fn(); }; setTimeout(() => go(0), ms); };
  function wakeUp(kind = 'morning') {
    scene++;
    mode = 'awake';
    dad.kind = 'stretch'; dad.eyes = 'closed';
    whenQuiet(() => { if (mode === 'awake' && dad.kind === 'stretch') { dad.kind = 'stand'; dad.eyes = 'open'; } }, 1600);
    dad.star = 1.4;
    if (kind === 'morning') {
      dad.hunger = Math.max(dad.hunger, 68); // wakes up ready for breakfast
      st.lastMorning = todayKey(); api.setState({ lastMorning: st.lastMorning });
      sfx.fanfare();
      later(() => drinkCoffee(), 1700);
    } else if (kind === 'back') {
      later(() => say('dad', pick(L.welcomeBack)), 700);
    } else if (kind === 'first') {
      st.lastMorning = todayKey(); api.setState({ lastMorning: st.lastMorning });
      sfx.fanfare();
      later(() => say('dad', L.firstLaunch[0]), 800);
      later(() => say('dad', L.firstLaunch[1]), 7500);
      later(async () => { if (!(await api.hasApiKey())) say('dad', 'One more thing: want me to REALLY talk with you? Add an API key. It takes one minute!', { buttons: [['🔑 Add API key', openKeyPrompt], ['Maybe later', () => shut('dad')]] }); }, 15000);
    }
    breakT = (cfg.breakReminderMinutes || 50) * 60;
    chatterT = rand(60, 120);
    if (updateWaiting) { const u = updateWaiting; setTimeout(() => { if (mode === 'awake' && !game) showUpdate(u); }, kind === 'morning' ? 14000 : 2500); }
  }
  function goToSleep(kind = 'night') {
    endGame(true);
    endVisit(true);
    endFlight(); endDive(); endMeadow();
    scene++;
    mode = kind === 'nap' ? 'nap' : 'sleep';
    dad.coffee = 0; dad.carrotBites = null;
    if (kind !== 'nap') {
      say('dad', pick(L.goodnight), { life: 6 });
      sfx.lullaby();
    }
    later(() => {
      if (mode !== 'sleep' && mode !== 'nap') return;
      dad.kind = 'sleep'; dad.target = null;
    }, kind === 'nap' ? 300 : 3500);
  }

  // ---------- interaction / click-through ----------
  let mouse = { x: -1, y: -1, inside: false, stillSince: 0 };
  let pointerGoal = null;
  let ignoring = true;
  let drag = null;
  // Picked up by the scruff of his jacket: he goes wherever the pointer goes, anywhere on the screen, hanging from the
  // grip and swinging as he is moved. Let go and he drops back to the dock.
  let carry = null; // { held, mx, fromBottom, ang, av, vx, vy, top }
  // The felt look uses his own standing picture, so he is always the same fox: it is held at the back of the collar,
  // the body tips forward and down, and everything below the jacket hangs from the hip and swings on its own.
  const CARRY = { gx: 0.42, gy: 0.38, hipX: 0.52, hipY: 0.7, cut: 0.66, top: 0.73, lean: 0.4 };   // where the hand holds the picture, and where the legs hinge (shares of its size)
  // always drawn from his own standing picture (separately made hanging pictures looked like a different fox)
  // the new fox has his own hanging pictures (held by the jacket collar, legs and tail dangling whole): the grip in each, as shares of its size
  const HANG = { 'timmy-hang-0': [0.379, 0.122], 'timmy-hang-1': [0.392, 0.123] };
  const feltHang = () => feltDad() && !!felt.art['timmy-hang-0'];
  const carryGrip = () => (feltHang() ? FELT_H / 300 * felt.art['timmy-hang-0'].height * (1 - HANG['timmy-hang-0'][1]) : feltDad() ? FELT_H * (1 - CARRY.gy) : DAD.h * 0.62); // how far above his feet the hand holds him
  const canCarry = () => !flight && !dive && !meadow && !disco && !game && (mode === 'awake') && dad.kind !== 'sleep' && !customImg;
  function startCarry(e) {
    carry = { held: true, mx: e.clientX, fromBottom: H - e.clientY, ang: 0, av: 0, vx: 0, vy: 0, top: 0, lastX: dad.x };
    dad.target = null; dad.kind = 'stand'; dad.eyes = 'open'; dad.jump = 0; dad.vy = 0; scene++;
    sfx.hop();
    say('dad', pick(['Whoa! Hey! Mind the jacket! 🧥', 'Wheee, I can fly! Higher!', 'Up we go! Hold tight!', "Careful! That's my good jacket! 🧥"]), { life: 3 });
  }
  function updateCarry(dt) {
    const c = carry; if (!c) return;
    if (!canCarry() && c.held) c.held = false;
    const px = dad.x;
    if (c.held) {
      const tx = clamp(c.mx, 30, W - 30), tl = Math.max(0, c.fromBottom - 4 - carryGrip());
      const k = Math.min(1, dt * 22);
      dad.x += (tx - dad.x) * k; c.vy = ((tl - dad.lift) * k) / Math.max(dt, 0.001); dad.lift += (tl - dad.lift) * k;
      c.vx = (dad.x - px) / Math.max(dt, 0.001);
      c.top = Math.max(c.top, dad.lift);
      // a weight on a string: he trails behind the hand, and swings on when it stops
      const goal = clamp(-c.vx * 0.0011, -0.85, 0.85);
      c.av += ((goal - c.ang) * 75 - c.av * 5.5) * dt; c.ang += c.av * dt;
      c.lv = (c.lv || 0) + ((clamp(-c.vx * 0.0014, -0.8, 0.8) - (c.leg || 0)) * 38 - (c.lv || 0) * 3.6) * dt; c.leg = (c.leg || 0) + c.lv * dt;
      if (Math.abs(c.vx) > 60) dad.dir = c.vx > 0 ? 1 : -1;
    } else {
      c.vy -= 1700 * dt; dad.lift += c.vy * dt;
      c.vx *= Math.pow(0.35, dt); dad.x = clamp(dad.x + c.vx * dt, 30, W - 30);
      c.av += (-c.ang * 40 - c.av * 6) * dt; c.ang += c.av * dt;
      c.lv = (c.lv || 0) + (-(c.leg || 0) * 38 - (c.lv || 0) * 3.6) * dt; c.leg = (c.leg || 0) + c.lv * dt;
      if (dad.lift <= 0) {
        const high = c.top > 140;
        dad.lift = 0; carry = null; dad.eyes = 'open';
        if (high) { sfx.thud(); poof(dad.x, GROUND - 12); dad.vy = 150; dad.jump = 0.01; } else sfx.jump();
        say('dad', pick(high ? ['Oof! Nailed the landing. 🦊', 'Phew! What a view from up there!', 'Again! Again! Higher this time!'] : ['Wheee!', 'Again! That was fun!', 'Nice new spot. I like it here.']), { life: 3 });
        refreshIgnore();
      }
    }
  }
  // drawn hanging from the grip: the picture turns about the hand, stretched a little by his own weight
  function drawCarried() {
    const c = carry, gy = GROUND - dad.lift - carryGrip(), gx = dad.x;
    const sway = c.ang + (c.held ? Math.sin(performance.now() / 260) * 0.03 : 0);
    if (dad.lift > 6) { const k = clamp(1 - dad.lift / 700, 0.25, 1); ctx.globalAlpha = 0.5 * k; shadow(dad.x, DAD.w * 0.7 * k, 0); ctx.globalAlpha = 1; }
    ctx.save(); ctx.translate(gx, gy);
    if (feltHang()) {
      const t = performance.now() / 1000;
      if (Math.abs(c.leg || 0) > 0.18 || Math.abs(c.vy || 0) > 500) c.kick = 0.4;      // legs kick while he is swung about
      else if (c.held && Math.random() < 0.004) c.kick = 0.5;                            // and now and then on their own
      c.kick = Math.max(0, (c.kick || 0) - 1 / 60);
      const name = c.kick > 0 && felt.art['timmy-hang-1'] ? 'timmy-hang-1' : 'timmy-hang-0';
      const img = felt.art[name], s = FELT_H / 300, w = img.width * s, h = img.height * s, [ux, uy] = HANG[name];
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      ctx.scale(dad.dir < 0 ? -1 : 1, 1);
      const d = dad.dir < 0 ? -1 : 1, k = clamp(dad.lift / 30, 0, 1);
      ctx.rotate(sway * d * k + Math.sin(t * 1.7) * 0.02 * k);
      if (k < 0.35 && felt.art['timmy-stand']) {                                         // still on the ground: just standing
        const st = felt.art['timmy-stand'], sh = FELT_H, sw = sh * st.width / st.height;
        ctx.drawImage(st, -sw / 2, carryGrip() - sh, sw, sh);
      } else ctx.drawImage(img, -ux * w, -uy * h, w, h);
      ctx.restore(); ctx.imageSmoothingEnabled = false; return;
    }
    if (feltDad()) {
      const img = felt.walk[0], h = FELT_H, w = h * img.width / img.height, iw = img.width, ih = img.height;
      const k = clamp(dad.lift / 40, 0, 1);                              // on the ground he stands straight; lifted, he hangs
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      ctx.scale(dad.dir < 0 ? -1 : 1, 1);
      const d = dad.dir < 0 ? -1 : 1, lean = CARRY.lean * k + sway * d;
      ctx.rotate(lean); ctx.translate(-CARRY.gx * w, -CARRY.gy * h);
      // legs, boots and tail: hinged at the hip, hanging nearly straight down whatever the body does
      const cut = CARRY.cut, hx = CARRY.hipX * w, hy = CARRY.hipY * h;
      ctx.save(); ctx.translate(hx, hy); ctx.rotate(-lean * 0.8 * k + (c.leg || 0) * d); ctx.scale(1, 1 + 0.04 * k); ctx.translate(-hx, -hy);
      ctx.drawImage(img, 0, cut * ih, iw, ih * (1 - cut), 0, cut * h, w, h * (1 - cut)); ctx.restore();
      // head, jacket and arms on top
      ctx.drawImage(img, 0, 0, iw, ih * CARRY.top, 0, 0, w, h * CARRY.top);
      ctx.restore(); ctx.imageSmoothingEnabled = false; return;
    }
    ctx.rotate(sway);
    // pixel look: his standing picture, tipped forward and down from the collar, pulled long by his weight
    ctx.rotate(dad.dir * 0.42); ctx.scale(0.95, 1.07); ctx.translate(-gx - dad.dir * 6, -gy);
    blit(dadOff, dadG, drawDad, dad, dad.x, DAD.w, DAD.h, dad.lift, dad.dir);
    ctx.restore();
  }
  const chatBox = document.getElementById('chat');
  const chatInput = document.getElementById('chatInput');

  function dadRect() {
    if (customImg) { const w = DAD.h * customImg.width / customImg.height; return { x: dad.x - w / 2, y: GROUND - DAD.h - dad.jump, w, h: DAD.h }; }
    if (feltDad()) return { x: dad.x - 34, y: GROUND - FELT_H - dad.jump - dad.lift, w: 68, h: FELT_H };
    const h = dad.kind === 'sleep' ? 45 : DAD.h - 6;
    return { x: dad.x - DAD.w / 2 + 6, y: GROUND - h - dad.jump - dad.lift, w: DAD.w - 12, h };
  }
  const inR = (r, x, y) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  function hitAt(x, y) {
    if (balloonAt(x, y) >= 0) return 'balloon';
    if (inR(dadRect(), x, y)) return 'dad';
    if (wife && inR({ x: wife.x - BUN.w / 2 + 12, y: GROUND - BUN.h + 6 - wife.jump, w: BUN.w - 24, h: BUN.h - 6 }, x, y)) return 'wife';
    for (const k of kits) { const kw = k.ride ? RIDE.w : KIT.w, kh = k.ride ? RIDE.h : KIT.h; if (inR({ x: k.x - kw / 2 + 6, y: GROUND - kh + 4 - k.jump, w: kw - 12, h: kh - 4 }, x, y)) return k; }
    return null;
  }
  function overUI(x, y) {
    const el = document.elementFromPoint(x, y);
    return !!(el && el.closest && el.closest('.bubble, #chat'));
  }
  function refreshIgnore() {
    const want = !(keyOpen || drag || carry || dive || meadow || (flight && flight.phase === 'battle') || (mouse.inside && (hitAt(mouse.x, mouse.y) || overUI(mouse.x, mouse.y))));
    if (want !== ignoring) { ignoring = want; api.setIgnoreMouse(want); document.body.style.cursor = want ? '' : 'pointer'; }
  }

  window.addEventListener('mousemove', (e) => {
    if (pad.on && Math.hypot(e.clientX - mouse.x, e.clientY - mouse.y) > 30) { pad.on = false; padMark([]); } // the real mouse takes over again
    if (Math.abs(e.clientX - mouse.x) > 3 || Math.abs(e.clientY - mouse.y) > 3) mouse.stillSince = performance.now();
    mouse = { x: e.clientX, y: e.clientY, inside: true, stillSince: mouse.stillSince };
    if (drag) {
      if (Math.abs(e.clientX - drag.sx) > 4 || Math.abs(e.clientY - drag.sy) > 4) drag.moved = true;
      if (drag.moved && canCarry()) { if (!carry) startCarry(e); carry.held = true; carry.mx = e.clientX; carry.fromBottom = H - e.clientY; }
      else if (drag.moved) { dad.x = clamp(e.clientX, 40, W - 40); dad.jump = 18; dad.eyes = 'happy'; dad.target = null; }
    }
    refreshIgnore();
  });
  document.addEventListener('mouseleave', () => { mouse.inside = false; refreshIgnore(); });

  let lastDadClick = 0;
  canvas.addEventListener('mousedown', (e) => {
    if (e.button !== 0) return;
    if (dive) { dive.click(e.clientX, e.clientY); return; }
    if (meadow) return;
    if (flight && flight.phase === 'battle') { if (!flight.paused && !flight.panel) { flight.firing = true; flight.fireT = 0; } return; }
    const hit = hitAt(e.clientX, e.clientY);
    if (hit === 'dad' && !flight) drag = { sx: e.clientX, sy: e.clientY, moved: false };
    else if (hit === 'balloon') { const i = balloonAt(e.clientX, e.clientY); if (i >= 0) popBalloon(i); }
    else if (hit && hit.twin !== undefined) pokeKit(hit);
    else if (hit === 'wife') { wife.blush = 1.5; sfx.kiss(); burst('heart', wife.x, GROUND - BUN.h, 3); say('wife', pick(L.wife.poke)); }
  });
  window.addEventListener('mouseup', (e) => {
    if (flight) flight.firing = false;
    if (!drag) return;
    const d = drag; drag = null;
    if (carry) { carry.held = false; carry.vy = clamp(carry.vy, -900, 900); carry.vx = clamp(carry.vx, -900, 900); }
    else if (d.moved) { dad.eyes = 'open'; say('dad', pick(['Wheee!', 'Again! That was fun!', 'Nice new spot. I like it here.'])); sfx.jump(); }
    else {
      const t = performance.now();
      if (t - lastDadClick < 350) { openChat(); lastDadClick = 0; }
      else { lastDadClick = t; setTimeout(() => { if (lastDadClick === t) clickDad(); }, 360); }
    }
    refreshIgnore();
  });
  window.addEventListener('contextmenu', (e) => { e.preventDefault(); if (dive) return dive.photo(); if (flight && flight.phase === 'battle') return barrelRoll(); api.contextMenu(); });

  function pokeDad() {
    if (mode === 'sleep') {
      say('dad', pick(L.sleepTalk), { life: 4 });
      burst('z', dad.x + 30, GROUND - 60, 2);
      if (!isSleepTime()) { stayUpUntil = 0; wakeUp('back'); }
      return;
    }
    if (mode === 'nap') { wakeUp('back'); return; }
    dad.vy = 260; sfx.jump();
    if (Math.random() < 0.35) dad.star = 1.4;
    burst('heart', dad.x, GROUND - DAD.h, 2);
    if (Math.random() < 0.15) burst('text', dad.x, GROUND - DAD.h - 10, 1, '1UP');
    say('dad', pick(L.poke));
  }
  // One click on Timmy: he hops and asks what you'd like.
  function clickDad() {
    if (flight) { burst('heart', dad.x, GROUND - DAD.h - dad.jump, 2); return say('dad', pick(L.plane.click), { life: 2.5 }); }
    if (mode === 'sleep' || mode === 'nap') return pokeDad();
    if (closeMenus()) return; // menu already open: clicking Timmy again closes it
    dad.vy = 200; sfx.jump(); burst('heart', dad.x, GROUND - DAD.h, 1);
    openAskMenu();
  }
  // Timmy's menu: everything he can do, in four tabs.
  const TABS = [['tasks', '📋 Tasks'], ['play', '🎮 Play'], ['ask', '💬 Ask'], ['timmy', '🦊 Timmy'], ['settings', '⚙️ Settings']];
  async function menuItems(tab) {
    if (tab === 'play') return [
      ['📜 Daily quests', () => showQuests()], ['🪩 Disco night', () => startGame('dance')], ['🗺️ Timmy\'s Adventure', () => startAdventure()]
    ];
    if (tab === 'ask') return [
      ['💪 Motivate me', () => askFor('motivation')], ['💡 Creative idea', () => askFor('creative')], ['😂 Tell a joke', () => askFor('joke')],
      ['🧘 Calm me down', () => askFor('calm')], ['🥰 Cheer me up', () => askFor('compliment')], ['💬 Let\'s talk', openChat]
    ];
    if (tab === 'timmy') return [
      ['🥕 Feed a carrot', () => eatCarrot(true)], ['☕ Coffee break', () => { shut('dad'); drinkCoffee(); }],
      ['👧 Call the twins', () => callTwins()],
      [`💌 ${wifeName()}`, () => startWifeVisit()],
      ['🌙 Bedtime', () => { manualSleepUntil = Date.now() + 2 * 60 * 60 * 1000; goToSleep('night'); }]
    ];
    const p = await api.getPrefs();
    const onoff = (v) => (v ? 'ON ✅' : 'OFF');
    const toggle = (action) => async () => { await api.prefAction(action); openMainMenu('settings'); };
    const voiceName = !p.voice ? 'off' : p.elevenKey && p.elevenOn && p.elevenVoiceName ? p.elevenVoiceName : 'Mac voice';
    const groups = {
      alerts: { label: '🔔 Alerts & sounds', items: [
        [`🔊 Sounds: ${onoff(p.sound)}`, toggle('toggle:sound')],
        [`📧 Email alerts: ${onoff(p.notifyEmail)}`, toggle('toggle:email')],
        [`💬 Message alerts: ${onoff(p.notifyMessages)}`, toggle('toggle:messages')],
        [`🐾 Come to my pointer: ${onoff(p.followPointer)}`, toggle('toggle:follow')],
        ...(p.openAtLogin !== null ? [[`🚀 Open at login: ${onoff(p.openAtLogin)}`, toggle('toggle:login')]] : [])
      ] },
      voice: { label: `🗣️ Voice: ${voiceName}`, items: [
        [`🤫 Quiet mode (no talking or writing): ${onoff(p.quiet)}`, async () => { await api.prefAction('toggle:quiet'); cfg.quiet = !p.quiet; if (cfg.quiet) { for (const [w, b] of [...bubbles]) if (!b.interactive) shut(w); sayQueue.clear(); try { speechSynthesis.cancel(); } catch {} } openMainMenu('settings'); }],
        [`🗣️ Talking out loud: ${onoff(p.voice !== false)}`, async () => { await api.prefAction('toggle:voice'); cfg.voice = !(p.voice !== false); if (cfg.voice) speak('dad', 'Yay, I can talk again!'); openMainMenu('settings'); }],
        ...(p.elevenKey
          ? [[`🎙️ ElevenLabs voice: ${p.elevenVoiceName || 'pick one'}`, () => pickElevenVoice(false)],
             [`👧 Twins' voice: ${p.elevenVoiceKidsName || 'Mac voice'}`, () => pickElevenVoice(false, 'kids')],
             [`🐰 ${wifeName()}'s voice: ${p.elevenVoiceWifeName || 'Mac voice'}`, () => pickElevenVoice(false, 'wife')],
             [`🔈 Use ElevenLabs: ${onoff(p.elevenOn)}`, toggle('toggle:eleven')],
             [`🎚️ Quality: ${({ eleven_v3: 'best accent', eleven_multilingual_v2: 'good', eleven_flash_v2_5: 'fast' })[p.elevenModel] || 'best accent'}`, toggle('cycle:eleven-model')],
             ['🗝️ Remove ElevenLabs key', async () => { await api.prefAction('remove-eleven'); cfg.elevenVoice = ''; openMainMenu('settings'); }]]
          : [['🎙️ Set up ElevenLabs voice', () => openKeyPrompt('eleven')]]),
        [`🆓 Free natural voices: ${p.kokoro === false ? 'off' : p.kokoroState === 'ready' ? 'on' : p.kokoroState === 'loading' ? `getting ready… ${p.kokoroPct || 0}%` : p.kokoroState === 'error' ? 'not working' : 'on'}`, async () => { await api.prefAction('toggle:kokoro'); cfg.kokoro = p.kokoro === false; openMainMenu('settings'); }],
        ...(p.kokoro !== false ? [[`🎧 Pick the voices: ${kokoroName(p.kokoroVoice)}, ${kokoroName(p.kokoroVoiceWife)}, ${kokoroName(p.kokoroVoiceKids)}`, () => pickKokoroVoice('dad')]] : []),
        ['🖥️ Try another Mac voice', () => nextVoice()]
      ] },
      family: { label: '🎵 Music, family & look', items: [
        [`✈️ Battle song: ${p.battleMusic ? p.battleMusic.replace(/\.[^.]+$/, '').slice(0, 22) : 'none'}`, toggle('battle-music:pick')],
        ...(p.battleMusic ? [['🔇 No battle song', toggle('battle-music:reset')]] : []),
        [`👧 Twins visit: ${onoff(p.twinsVisit)}`, toggle('toggle:twins')],
        ...(p.feltReady ? [[`🧸 Felt look: ${onoff(p.felt)}`, toggle('toggle:felt')]] : []),
        [p.feltReady ? '📁 Update felt art…' : '🧸 Load felt art…', toggle('felt:pick')],
        [`🪩 Disco song: ${p.discoMusic ? p.discoMusic.replace(/\.[^.]+$/, '').slice(0, 22) : "Timmy's groove"}`, toggle('disco-music:pick')],
        ...(p.discoMusic ? [["🎶 Back to Timmy's groove", toggle('disco-music:reset')]] : [])
      ] },
      account: { label: '🔑 API key & memory', items: [
        p.hasKey ? ['🔑 Change API key', openKeyPrompt] : ['🔑 Add API key', openKeyPrompt],
        ...(p.hasKey ? [['🗝️ Remove API key', async () => { await api.prefAction('remove-key'); }]] : []),
        ['🧽 Forget my memories', async () => { await api.prefAction('forget'); }],
        ['📝 More settings', async () => { await api.prefAction('open-settings'); shut('dad'); }]
      ] }
    };
    if (settingsGroup && groups[settingsGroup]) return [...groups[settingsGroup].items, ['← Back', () => { settingsGroup = null; openMainMenu('settings'); }]];
    settingsGroup = null;
    const items = Object.entries(groups).map(([id, g]) => [g.label, () => { settingsGroup = id; openMainMenu('settings'); }]);
    items.push(
      [p.update ? `⬆️ Update to v${p.update}` : `⬆️ Updates (v${p.version})`, async () => { shut('dad'); await api.prefAction('check-updates'); }],
      ['👋 Quit Timmy', async () => { say('dad', 'Bye bye! See you soon! 👋', { life: 3 }); await api.prefAction('quit'); }]
    );
    return items;
  }
  let menuTab = 'ask', settingsGroup = null;
  async function openMainMenu(tab) {
    if (mode === 'sleep' || mode === 'nap') wakeUp('quiet');
    scene++; // drop any queued small talk so it can't cover the menu
    if (!tab) settingsGroup = null; // a fresh click on Timmy starts at the top
    menuTab = tab || menuTab;
    const items = menuTab === 'tasks' ? [] : await menuItems(menuTab);
    const todo = menuTab === 'tasks' ? await api.assistantGet() : null;
    api.focus(); // so a click anywhere else closes the menu (see 'blur' below)
    const open = todo ? todo.tasks.filter((t) => !t.done).length : 0;
    const title = menuTab === 'tasks' ? (open ? `Here's your list, {you}! ${open} to go 💪` : 'Your list is clear! Anything for me? 📋') : menuTab === 'play' ? L.games.playMenu : menuTab === 'settings' ? ({ alerts: 'Alerts & sounds 🔔', voice: 'My voice 🗣️', family: 'Music & family 🎵', account: 'API key & memory 🔑' })[settingsGroup] || 'Settings ⚙️ What should I change?' : pick(L.askMenu);
    say('dad', title, { menu: true, life: 90, custom: (el) => {
      const tabs = document.createElement('div'); tabs.className = 'tabs';
      for (const [id, label] of TABS) {
        const t = document.createElement('button'); t.textContent = label; if (id === menuTab) t.className = 'on';
        t.onclick = (e) => { e.stopPropagation(); settingsGroup = null; openMainMenu(id); };
        tabs.appendChild(t);
      }
      el.appendChild(tabs);
      if (menuTab === 'tasks') return buildTasksTab(el, todo);
      const grid = document.createElement('div'); grid.className = 'btns grid' + (menuTab === 'settings' ? ' two' : '');
      for (const [label, fn] of items) {
        const b = document.createElement('button'); b.textContent = label;
        b.onclick = (e) => { e.stopPropagation(); fn(); };
        grid.appendChild(b);
      }
      el.appendChild(grid);
    } });
  }
  // ---------- 📋 personal assistant: to-do list, reminders, finished work ----------
  const btn = (label, fn, cls) => { const b = document.createElement('button'); b.textContent = label; if (cls) b.className = cls; b.onclick = (e) => { e.stopPropagation(); fn(); }; return b; };
  async function buildTasksTab(el, todo) {
    const list = document.createElement('div'); list.className = 'tasklist';
    const open = todo.tasks.filter((t) => !t.done), done = todo.tasks.filter((t) => t.done).slice(-3);
    if (!open.length && !done.length) { const p = document.createElement('p'); p.className = 'empty'; p.textContent = 'No tasks yet. Add one, or just tell me: "add buy milk to my list"'; list.appendChild(p); }
    for (const t of [...open, ...done]) {
      const row = document.createElement('div'); row.className = 'trow' + (t.done ? ' done' : '');
      row.appendChild(btn((t.done ? '☑ ' : '☐ ') + t.text, async () => { await api.assistantAction('toggle-task', t.id); if (!t.done) { sfx.coin(); burst('text', dad.x, GROUND - DAD.h - 10, 1, 'DONE!'); } openMainMenu('tasks'); }, 'tt'));
      row.appendChild(btn('✕', async () => { await api.assistantAction('delete-task', t.id); openMainMenu('tasks'); }, 'tx'));
      list.appendChild(row);
    }
    const upcoming = todo.reminders.filter((r) => !r.fired).slice(0, 4);
    if (upcoming.length) {
      const h = document.createElement('div'); h.className = 'thead'; h.textContent = '⏰ Reminders'; list.appendChild(h);
      for (const r of upcoming) {
        const row = document.createElement('div'); row.className = 'trow rem';
        const when = await api.assistantAction('fmt', r.at);
        row.appendChild(btn(`${r.text} · ${when}`, () => {}, 'tt'));
        row.appendChild(btn('✕', async () => { await api.assistantAction('cancel-reminder', r.id); openMainMenu('tasks'); }, 'tx'));
        list.appendChild(row);
      }
    }
    el.appendChild(list);
    const row = document.createElement('div'); row.className = 'btns';
    row.appendChild(btn('➕ Add task', askForTask));
    row.appendChild(btn('⏰ Add reminder', askForReminder));
    row.appendChild(btn('💼 Give me a job', () => { shut('dad'); openChat('job'); }));
    if (done.length) row.appendChild(btn('🧹 Clear done', async () => { await api.assistantAction('clear-done'); openMainMenu('tasks'); }));
    el.appendChild(row);
  }
  // a small typing box inside Timmy's bubble
  function askInput(title, placeholder, onSubmit, extra) {
    if (mode === 'sleep' || mode === 'nap') wakeUp('quiet');
    scene++;
    say('dad', title, { menu: true, life: 180, keep: true, custom: (el) => {
      const input = document.createElement('input'); input.className = 'ask'; input.placeholder = placeholder; input.maxLength = 200;
      input.onkeydown = (e) => { if (e.key === 'Enter' && input.value.trim()) { e.preventDefault(); onSubmit(input.value.trim(), null); } if (e.key === 'Escape') shut('dad'); };
      el.appendChild(input);
      if (extra) extra(el, input);
      const row = document.createElement('div'); row.className = 'btns';
      row.appendChild(btn('✅ OK', () => { if (input.value.trim()) onSubmit(input.value.trim(), null); }));
      row.appendChild(btn('Cancel', () => shut('dad')));
      el.appendChild(row);
      api.focus(); setTimeout(() => input.focus(), 40);
    } });
  }
  function askForTask() {
    askInput('What should I add to your list? 📋', 'e.g. buy milk, finish the invoice…', async (text) => {
      await api.assistantAction('add-task', text); sfx.coin(); openMainMenu('tasks');
    });
  }
  function askForReminder() {
    const presets = [['In 10 min', 10 * 60000], ['In 30 min', 30 * 60000], ['In 1 hour', 3600000], ['Tonight 8pm', 'tonight'], ['Tomorrow 9am', 'tomorrow at 9am']];
    let input;
    const save = async (text, when) => {
      let at = typeof when === 'number' ? Date.now() + when : when ? await api.assistantAction('when', when) : await api.assistantAction('when', text);
      if (!at) return say('dad', 'When should I remind you? Pick a time button, or write it like "call mom at 5pm" ⏰', { life: 5 });
      const clean = text.replace(/\b(in\s+\d+\s*\w+|at\s+\d{1,2}(:\d{2})?\s*(am|pm)?|\d{1,2}(:\d{2})?\s*(am|pm)|tomorrow|tonight|today)\b/gi, '').replace(/^(remind me\s+)?(to\s+)?/i, '').replace(/\s+/g, ' ').trim() || text;
      const r = await api.assistantAction('add-reminder', { text: clean, at });
      sfx.coin(); say('dad', `Got it! I'll remind you: "${r.text}" ${await api.assistantAction('fmt', r.at)} ⏰`, { life: 5 });
    };
    askInput('What should I remind you about? ⏰', 'e.g. call mom at 5pm', (text) => save(text, null), (el, inp) => {
      input = inp;
      const chips = document.createElement('div'); chips.className = 'btns chips';
      for (const [label, when] of presets) chips.appendChild(btn(label, () => { if (input.value.trim()) save(input.value.trim(), when); else input.focus(); }));
      el.appendChild(chips);
    });
  }
  // a reminder is due: Timmy hops up, rings and tells you (stays until you answer)
  api.on('reminder', (r) => {
    if (mode === 'sleep' || mode === 'nap') wakeUp('quiet');
    scene++;
    dad.vy = 300; dad.star = 1.4;
    [1319, 1568, 1319, 1568].forEach((fq, i) => tone(fq, 0.18, { type: 'sine', vol: 0.06, when: i * 0.22 }));
    burst('text', dad.x, GROUND - DAD.h - dad.jump - 10, 1, '⏰ REMINDER');
    say('dad', `⏰ Hey {you}! Reminder: ${r.text}${r.late || ''}`, { life: 3600, keep: true, buttons: [
      ['✅ Done', async () => { await api.assistantAction('done-reminder', r.id); shut('dad'); sfx.coin(); say('dad', pick(['Nice! ✅', 'Done and done! 💪', 'Great job! 🦊']), { life: 2 }); }],
      ['⏰ Snooze 10 min', async () => { await api.assistantAction('snooze', r.id); shut('dad'); say('dad', "Okay, I'll ask again in 10 minutes ⏰", { life: 3 }); }]
    ] });
  });
  api.on('assistant-changed', () => { const b = bubbles.get('dad'); if (b && b.menu && menuTab === 'tasks' && b.el.querySelector('.tasklist')) openMainMenu('tasks'); });
  // finished work: a panel you can read, copy and save
  function showWork(title, content) {
    if (mode === 'sleep' || mode === 'nap') wakeUp('quiet');
    scene++; dad.star = 1.2; sfx.win();
    say('dad', `💼 ${title}`, { menu: true, keep: true, life: 3600, cls: 'work', custom: (el) => {
      const pre = document.createElement('div'); pre.className = 'workText'; pre.textContent = content; el.appendChild(pre);
      const row = document.createElement('div'); row.className = 'btns';
      row.appendChild(btn('📋 Copy', () => { api.copyText(content); burst('text', dad.x, GROUND - DAD.h - 10, 1, 'COPIED!'); sfx.coin(); }));
      row.appendChild(btn('💾 Save', async () => { if (await api.saveText(title, content)) say('dad', 'Saved! 💾', { life: 2 }); }));
      row.appendChild(btn('Close', () => shut('dad')));
      el.appendChild(row);
    } });
  }

  // Close Timmy's menu and any question bubbles. Returns true if something was open.
  function closeMenus() {
    let closed = false;
    for (const [who, b] of bubbles) if (b.interactive && !b.keep) { shut(who); closed = true; }
    if (closed) refreshIgnore();
    return closed;
  }
  // Clicking anywhere outside Timmy (another app, the desktop, an empty spot) takes focus
  // away from his window: close the menu then. The API-key box stays open, because
  // "Get a key" opens the browser and you come back to paste.
  window.addEventListener('blur', () => {
    if (keyOpen) return;
    closeMenus(); // the chat box stays open: only Esc closes it
  });
  window.addEventListener('focus', () => { if (chatOpen && !chatInput.disabled) chatInput.focus(); });
  const openAskMenu = () => openMainMenu('ask');
  const openPlayMenu = () => openMainMenu('play');
  // What to ask Claude for each button (when an API key is set); otherwise use the built-in lines.
  const ASK = {
    motivation: { pool: 'motivation', prompt: 'Give me a quick, personal motivational boost for right now. Use what you know about me.' },
    creative: { pool: 'creative', prompt: 'Give me one fun, specific creative idea or mini-project I could do today. Surprise me.' },
    joke: { pool: 'jokes', prompt: 'Tell me a short, clean, genuinely funny joke.' },
    calm: { pool: 'calm', prompt: "I'm a bit stressed. Help me calm down with something short and kind I can do right now." },
    compliment: { pool: 'compliments', prompt: 'Cheer me up with something warm and genuine, like a best friend would.' }
  };
  async function askFor(kind) {
    const a = ASK[kind];
    const res = await talk(a.prompt);
    if (!res) say('dad', pick(L[a.pool]), { buttons: [['Another!', () => askFor(kind)], ['Thanks 🧡', () => shut('dad')]] });
    else if (res.text) say('dad', res.text, { buttons: [['Another!', () => askFor(kind)], ['Thanks 🧡', () => shut('dad')]] });
    if (kind === 'joke') dad.eyes = 'happy', setTimeout(() => (dad.eyes = 'open'), 1500);
  }
  // Sends a message to Claude. Returns null when there is no API key (offline).
  async function talk(text, opts = {}) {
    scene++; shut('dad');
    const thinking = say('dad', '...', { life: 40, you: opts.you || null, chat: !!opts.you });
    let dots = 0; const iv = setInterval(() => { dots = (dots + 1) % 4; if (bubbles.get('dad') === thinking) { thinking.full = '.'.repeat(dots + 1); thinking.chars = Array.from(thinking.full); thinking.shown = thinking.chars.length; thinking.el.querySelector('.shown').textContent = thinking.full; thinking.el.querySelector('.rest').textContent = ''; } }, 350);
    dad.eyes = 'happy';
    let res;
    try { res = await api.chat(text, { mode }); } catch { res = { text: 'My brain did a little glitch. Try again?' }; }
    clearInterval(iv); dad.eyes = 'open';
    if (bubbles.get('dad') === thinking) shut('dad');
    if (!res || res.offline) return null;
    for (const act of res.actions || []) {
      if (act.type === 'game') setTimeout(() => startGame(act.game), 2500);
      if (act.type === 'eat') setTimeout(() => eatCarrot(true), 2500);
      if (act.type === 'twins') setTimeout(() => startVisit(true), 2500);
      if (act.type === 'fly') setTimeout(() => startFlying(), 2500);
      if (act.type === 'wife') setTimeout(() => startWifeVisit(), 2500);
      if (act.type === 'work') setTimeout(() => showWork(act.title, act.content), 2200);
    }
    if (res.text) dad.wag = 1;
    return res;
  }

  // ---------- API key ----------
  let keyOpen = false;
  const keyBox = document.getElementById('keybox');
  const keyInput = document.getElementById('keyInput');
  let keyKind = 'anthropic';
  function openKeyPrompt(kind) {
    if (mode === 'sleep' || mode === 'nap') wakeUp('quiet');
    scene++; closeChat();
    keyKind = kind === 'eleven' ? 'eleven' : 'anthropic';
    keyInput.placeholder = keyKind === 'eleven' ? 'paste your ElevenLabs API key' : 'paste your key: sk-ant-…';
    if (keyKind === 'eleven') say('dad', "Paste your ElevenLabs API key and I'll talk in any voice from your ElevenLabs account! 🎙️ (ElevenLabs → your profile → API Keys → Create)", { life: 120, keep: true, buttons: [['Open ElevenLabs API keys', () => api.openElevenKeys()]] });
    else say('dad', "Give me an Anthropic API key and I can really talk with you, remember things about you and come up with ideas just for you! 🔑", { life: 120, buttons: [['Get a key (opens website)', () => api.openKeyPage()]] });
    keyOpen = true; keyBox.style.display = 'block';
    keyBox.style.bottom = '6px';
    keyBox.style.left = clamp(dad.x + (dad.x > W / 2 ? -330 : 330), 170, W - 170) + 'px';
    api.focus(); setTimeout(() => keyInput.focus(), 30);
    refreshIgnore();
  }
  function closeKeyPrompt() { keyOpen = false; keyBox.style.display = 'none'; keyInput.value = ''; api.blur(); refreshIgnore(); }
  keyInput.addEventListener('keydown', async (e) => {
    if (e.key === 'Escape') { closeKeyPrompt(); shut('dad'); return; }
    if (e.key !== 'Enter') return;
    const key = keyInput.value;
    closeKeyPrompt();
    if (!key.trim()) return;
    say('dad', 'Checking your key... 🔍', { life: 30 });
    if (keyKind === 'eleven') {
      const r = await api.elevenSetKey(key);
      if (r.ok) { sfx.win(); dad.star = 1.4; return pickElevenVoice(true); }
      sfx.hurt(); return say('dad', r.error, { buttons: [['Try again', () => openKeyPrompt('eleven')], ['Later', () => shut('dad')]] });
    }
    const res = await api.setApiKey(key);
    if (res.ok) {
      sfx.win(); dad.vy = 300; dad.star = 1.4; burst('heart', dad.x, GROUND - DAD.h, 3);
      say('dad', "IT WORKS! 🎉 Now I can really talk with you. Click me and ask me anything, best friend!");
    } else {
      sfx.hurt();
      say('dad', res.error, { buttons: [['Try again', openKeyPrompt], ['Later', () => shut('dad')]] });
    }
  });

  // ---------- Sussie & Mimi come to play 👧👧 ----------
  // Every now and then (or when you ask) Timmy's identical twin daughters run in
  // from the edge of the screen, play with their dad for about a minute, then run home.
  const kits = [];
  let visit = null, visitT = rand(15, 35) * 60; // first visit 15-35 min after start
  function makeKit(i, fromX, trike) {
    return { twin: i, acc: i === 0 ? 'headband' : 'bow', ride: !!trike, x: fromX + i * (fromX < 0 ? -(trike ? 90 : 50) : (trike ? 90 : 50)), jump: 0, vy: 0, dir: fromX < 0 ? 1 : -1,
      kind: 'walk', target: null, speed: trike ? 210 : 150, frame: 0, ft: Math.random(), eyes: 'happy', blink: false, mouth: false, wag: 0, breath: false, next: rand(2, 4) };
  }
  // "Call the twins": come and play, or ride their trikes along the dock
  function callTwins() {
    if (visit) return startVisit(true);
    say('dad', `Shall I call ${twinNames()[0]} & ${twinNames()[1]}? 👧👧`, { life: 20, buttons: [
      ['🏃 Come play', () => { shut('dad'); startVisit(true, 'play'); }],
      ['🚲 Trike ride', () => { shut('dad'); startVisit(true, 'trike'); }],
      ['Not now', () => shut('dad')]
    ] });
  }
  function startVisit(asked, kind) {
    if (cfg.twinsVisit === false && !asked) return;
    const trike = kind ? kind === 'trike' : Math.random() < 0.35;
    if (visit) return;
    if (mode === 'sleep' || mode === 'nap') { if (!asked) return; wakeUp('quiet'); }
    if (mode !== 'awake' || game) { if (asked) say('dad', "The girls can come right after this! 😄"); return; }
    closeMenus(); scene++;
    const fromLeft = dad.x > W / 2;
    const edge = fromLeft ? -40 : W + 40;
    kits.length = 0; kits.push(makeKit(0, edge, trike), makeKit(1, edge, trike));
    setUpParty();
    kits.forEach((k, i) => { k.target = clamp(dad.x + (fromLeft ? -1 : 1) * (trike ? 110 + i * 100 : 70 + i * 60), 30, W - 30); });
    visit = { phase: 'arrive', t: 0, length: rand(55, 70), fromLeft, trike };
    if (trike) { sfx.bell(); later(() => say(0, pick(L.twins.trikeArrive)), 600); }
    else { sfx.fanfare(); later(() => say(0, pick(L.twins.arrive)), 600); }
    later(() => say(1, pick(L.twins.arrive)), 1300);
    later(() => { dad.vy = 260; dad.eyes = 'happy'; burst('heart', dad.x, GROUND - DAD.h, 3); say('dad', pick(L.twins.dadHello)); }, 2200);
  }
  function endVisit(now) {
    if (!visit) return;
    if (now) { kits.length = 0; visit = null; shut(0); shut(1); endParty(true); return; }
    visit.phase = 'leave'; visit.t = 0;
    kits.forEach((k, i) => { k.speed = k.ride ? 210 : 150; k.target = visit.fromLeft ? -80 - i * 50 : W + 80 + i * 50; });
    say(0, pick(L.twins.bye)); later(() => say(1, pick(L.twins.bye)), 700);
    later(() => { dad.vy = 200; say('dad', pick(L.twins.dadBye)); }, 1600);
  }
  function pokeKit(k) {
    if (k.ride) { sfx.bell(); k.vy = 90; k.eyes = 'happy'; burst('heart', k.x, GROUND - RIDE.h, 1); say(k.twin, pick(L.twins.trike), { force: true }); return; }
    k.vy = 240; sfx.jump(); k.eyes = 'happy';
    burst('heart', k.x, GROUND - KIT.h, 1);
    say(k.twin, pick(L.twins.poke), { force: true });
  }
  function updateVisit(dt) {
    if (!visit) { visitT -= dt; if (visitT <= 0 && mode === 'awake' && !game && !bubbles.size && !chatOpen) { visitT = rand(45, 90) * 60; startVisit(false); } return; }
    visit.t += dt;
    if (visit.phase === 'arrive' && kits.every((k) => k.target === null)) { visit.phase = 'play'; visit.t = 0; }
    if (visit.phase === 'play') {
      for (const k of kits) {
        k.next -= dt;
        if (k.next > 0) continue;
        k.next = rand(1.5, 4);
        const sis = kits[1 - k.twin];
        const r = Math.random();
        if (k.ride) { // race up and down the dock, ring the bell, little bumps
          if (r < 0.5) { k.target = k.x < W / 2 ? rand(W * 0.6, W - 60) : rand(60, W * 0.4); k.speed = rand(170, 250); }
          else if (r < 0.7) { k.target = clamp(sis.x + rand(-80, 80), 40, W - 40); k.speed = 200; }
          else if (r < 0.85) { sfx.bell(); if (!bubbles.get(k.twin)) say(k.twin, pick(L.twins.trike)); }
          else { k.vy = 110; k.eyes = 'happy'; }
          continue;
        }
        if (r < 0.35) { k.target = clamp(sis.x + rand(-30, 30), 30, W - 30); k.speed = 160; }              // chase your sister
        else if (r < 0.65) { k.target = clamp(dad.x + rand(-160, 160), 30, W - 30); k.speed = 130; }      // run around Daddy
        else if (r < 0.85) { k.vy = rand(200, 280); k.eyes = 'happy'; }                                  // jump!
        else if (!bubbles.get(k.twin)) say(k.twin, pick(L.twins.play));
      }
      if (Math.random() < dt * 0.12 && !bubbles.get('dad')) { dad.vy = 200; say('dad', pick(visit.trike ? L.twins.dadTrike : L.twins.dadPlay)); }
      if (visit.t > visit.length) endVisit(false);
    }
    if (visit.phase === 'leave' && (visit.t > 8 || kits.every((k) => k.x < -60 || k.x > W + 60))) { kits.length = 0; visit = null; shut(0); shut(1); endParty(false); }
  }


  // ---------- 📜 Daily quests (Patty Pursuit's daily and weekly quests): three small goals a day across
  // Timmy's games, a streak for doing all three, and a medal for every full day ----------
  const QUESTS = {
    splat30: { ev: 'splat', n: 30, game: 'plane', text: 'Splat 30 carrots' },
    splat60: { ev: 'splat', n: 60, game: 'plane', text: 'Splat 60 carrots' },
    golden2: { ev: 'golden', n: 2, game: 'plane', text: 'Catch 2 golden carrots' },
    acorn1: { ev: 'acorn', n: 1, game: 'plane', text: 'Find a secret golden acorn 🌰' },
    combo: { ev: 'combo', n: 1, game: 'plane', text: 'Reach a x3 combo' },
    mission2: { ev: 'mission', n: 2, game: 'plane', text: 'Finish 2 plane missions' },
    nohit: { ev: 'nohit', n: 1, game: 'plane', text: 'Finish a mission without a hit' },
    stars3: { ev: 'stars3', n: 1, game: 'plane', text: 'Get 3 stars on a mission' },
    photo3: { ev: 'photo', n: 3, game: 'dive', text: 'Photograph 3 sea animals' },
    litter5: { ev: 'litter', n: 5, game: 'dive', text: 'Pick up 5 bits of litter' },
    ring6: { ev: 'ring', n: 6, game: 'dive', text: 'Swim through 6 bubble rings' },
    dive1: { ev: 'dive', n: 1, game: 'dive', text: 'Finish a dive mission' },
    disco: { ev: 'disco', n: 1, game: 'fun', text: 'Throw a disco night 🪩' },
    feed: { ev: 'feed', n: 1, game: 'fun', text: 'Feed Timmy a carrot 🥕' },
    meadow1: { ev: 'meadow', n: 1, game: 'fun', text: 'Rescue the teddy in Carrot Meadow 🧸' },
    meadow2: { ev: 'meadow2', n: 1, game: 'fun', text: 'Fetch the twins\' kite on Dandelion Hill 🪁' },
    meadow3: { ev: 'meadow3', n: 1, game: 'fun', text: 'Save the picnic basket above the clouds 🧺' },
    meadow4: { ev: 'meadow4', n: 1, game: 'fun', text: 'Rescue the toy boat in Coral Cove ⛵' },
    meadow5: { ev: 'meadow5', n: 1, game: 'fun', text: 'Win the sled race on Frosty Peak 🛷' }
  };
  const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  function questDay() { // today's three: one from each game, picked from the date so they hold all day
    const q = st.quests && typeof st.quests === 'object' ? st.quests : {};
    const today = dayKey();
    if (q.day === today && Array.isArray(q.list) && q.list.length === 3 && q.list.every((it) => QUESTS[it.id] && QUESTS[it.id].game === 'fun')) return q; /* a day picked when the plane and dive games were in the menu is picked again */
    let seed = [...today].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
    const rnd = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296);
    const yesterday = dayKey(new Date(Date.now() - 864e5));
    const pool = Object.keys(QUESTS).filter((k) => QUESTS[k].game === 'fun'), list = []; /* three different goals from the games in the menu: the Adventure, disco night and feeding Timmy */
    while (list.length < 3) { const id = pool[Math.floor(rnd() * pool.length)]; if (!list.some((it) => it.id === id)) list.push({ id, n: 0 }); }
    const nq = { day: today, list, done: false,
      streak: q.lastDone === yesterday || q.lastDone === today ? (q.streak || 0) : 0, lastDone: q.lastDone || '', medals: q.medals || 0 };
    st.quests = nq; saveQuests(); return nq;
  }
  function saveQuests() { try { api.setState({ quests: st.quests }); } catch {} }
  function questEvent(ev, k = 1) {
    const q = questDay(); let changed = false;
    for (const it of q.list) {
      const Q = QUESTS[it.id]; if (!Q || Q.ev !== ev || it.n >= Q.n) continue;
      it.n = Math.min(Q.n, it.n + k); changed = true;
      if (it.n >= Q.n) { // one quest done
        setTimeout(() => { burst('text', dad.x, GROUND - DAD.h - 60, 1, `📜 QUEST DONE! ${Q.text}`); sfx.coin(); if (!flight) say('dad', pick(L.quests.one).replace('{q}', Q.text), { life: 3 }); }, 400);
      }
    }
    if (changed && !q.done && q.list.every((it) => it.n >= QUESTS[it.id].n)) { // all three: a medal and the streak goes up
      q.done = true; q.medals = (q.medals || 0) + 1;
      if (q.lastDone !== q.day) { q.streak = (q.streak || 0) + 1; q.lastDone = q.day; }
      setTimeout(() => {
        sfx.fanfare(); dad.star = 2;
        for (let i = 0; i < 30; i++) particles.push({ kind: 'confetti', color: pick(['#ffd23f', '#e8453c', '#3c8de8', '#7bc86c', '#fff3b0']), x: dad.x + rand(-60, 60), y: GROUND - DAD.h - 40, vx: rand(-200, 200), vy: rand(-320, -80), life: 1.6, t: 0 });
        burst('text', dad.x, GROUND - DAD.h - 100, 1, `🏅 ALL QUESTS DONE!  🔥 ${q.streak}-day streak`);
        say('dad', pick(L.quests.all).replace('{n}', q.streak).replace('{m}', q.medals), { life: 5 });
      }, 1600);
    }
    if (changed) saveQuests();
  }
  function showQuests() {
    const q = questDay();
    const rows = q.list.map((it) => { const Q = QUESTS[it.id], ok = it.n >= Q.n; return `${ok ? '✅' : '⬜'} ${Q.text}${Q.n > 1 && !ok ? ` (${it.n}/${Q.n})` : ''}`; });
    const head = q.done ? pick(L.quests.headDone) : pick(L.quests.head);
    say('dad', head, { menu: true, life: 30, custom: (el) => {
      const box = document.createElement('div'); box.style.cssText = 'display:flex;gap:12px;align-items:center;margin:8px 0 4px';
      if (felt.art['ui-scroll']) { const im = document.createElement('img'); im.src = felt.art['ui-scroll'].src; im.style.cssText = 'height:74px;flex:none'; box.appendChild(im); }
      const list = document.createElement('div'); list.style.cssText = 'flex:1;line-height:1.55;font-weight:600';
      for (const r of rows) { const d = document.createElement('div'); d.textContent = r; list.appendChild(d); }
      const foot = document.createElement('div'); foot.style.cssText = 'margin-top:4px;opacity:0.8;font-size:0.92em';
      foot.textContent = `🔥 Streak: ${q.streak || 0} day${q.streak === 1 ? '' : 's'}  ·  🏅 Medals: ${q.medals || 0}`; list.appendChild(foot);
      box.appendChild(list);
      if (felt.art['ui-medal']) { const im = document.createElement('img'); im.src = felt.art['ui-medal'].src; im.style.cssText = `height:74px;flex:none;opacity:${q.done ? 1 : 0.3}`; box.appendChild(im); }
      el.appendChild(box);
      const row = document.createElement('div'); row.className = 'btns';
      for (const [label, fn] of [['🗺️ Adventure', () => { shut('dad'); startAdventure(); }], ['Close', () => shut('dad')]]) {
        const btn = document.createElement('button'); btn.textContent = label; btn.onclick = (e) => { e.stopPropagation(); fn(); }; row.appendChild(btn);
      }
      el.appendChild(row);
    } });
  }

  // ---------- ✈️ Captain Timmy: plane, clouds and the carrot squadron ----------
  // A plane appears, Timmy suits up (aviator outfit), jumps in, takes off and cruises through clouds.
  // Then the game: a thick sky covers the desktop, and level after level of flying carrots attack.
  // You steer with the mouse and click to shoot; 3 hearts; pause, save & continue later; top scores by date.
  let flight = null;
  const L_MISSION = L.mission;
  const hud2 = () => document.getElementById('hud');
  function startFlying(choice) {
    if (flight) return;
    // a saved game? ask first (unless the choice was already made)
    if (!choice && st.flightSave) {
      const sv = st.flightSave;
      if (mode === 'sleep' || mode === 'nap') wakeUp('quiet');
      closeMenus(); scene++;
      return say('dad', `We have a saved mission: Level ${sv.level}, ${sv.score} points, ${'❤️'.repeat(sv.lives)}. Continue?`, { life: 60, buttons: [
        [`▶️ Continue Level ${sv.level}`, () => { shut('dad'); startFlying('continue'); }],
        ['🆕 New game', () => { shut('dad'); startFlying('new'); }],
        ['Not now', () => shut('dad')]
      ] });
    }
    if (mode === 'sleep' || mode === 'nap') wakeUp('quiet');
    endGame(true); endVisit(true); closeMenus(); closeChat(); endDive(); endMeadow();
    if (mode === 'eating' || mode === 'coffee') { dad.coffee = 0; dad.carrotBites = null; }
    scene++;
    mode = 'flying'; dad.target = null; dad.kind = 'stand';
    const right = dad.x < W - 380;
    const half = Math.max(140, (felt.plane && felt.art['plane-empty'] ? FELT_PLANE_W : PLANE.w) / 2 + 14); // the whole plane stays on screen
    const px = clamp(dad.x + (right ? 260 : -260), half, W - half), pdir = px < W / 2 ? 1 : -1;
    flight = { phase: 'suit', t: 0, homeX: dad.x, resume: choice === 'continue' ? st.flightSave : null,
      plane: { x: px, alt: 0, dir: pdir, face: pdir, vx: 0, vy: 0, tilt: 0, bobT: 0, rpm: 0, propA: 0, wheelA: 0, wheelV: 0, frame: 0, ft: 0, spin: false, gear: true, pilot: false, shake: 0 },
      clouds: [], cover: [], sky: 0, bullets: [], seeds: [], carrots: [], waves: [], wave: 0, waveT: 0, level: 1, lives: 3, inv: 0,
      score: 0, splat: 0, lineT: 4, firing: false, fireT: 0, wp: null, engineT: 0, paused: false, panel: null, banner: null };
    if (choice === 'new' && st.flightSave) saveGame(null); // starting over: forget the old save
    poof(px, GROUND - 40); sfx.boing();
    say('dad', pick(L.plane.appear), { life: 2 });
  }
  function setPhase(ph) { flight.phase = ph; flight.t = 0; }
  function spawnClouds() {
    flight.clouds = [];
    if (felt.clouds.length) { // wool clouds in two layers: small slow ones far away, and a couple of big ones drifting past close by
      for (let i = 0; i < 7; i++) flight.clouds.push({ k: i, x: rand(-80, W), y: rand(10, H * 0.6), lo: 10, hi: H * 0.6, w: rand(170, 300), sp: rand(9, 20), front: false, a: 0, flip: Math.random() < 0.5 });
      for (let i = 0; i < 2; i++) flight.clouds.push({ k: 7 + i * 2, x: rand(0, W * 0.4) + i * W * 0.55, y: rand(H - 250, H - 150), lo: H - 250, hi: H - 150, w: rand(420, 560), sp: rand(34, 48), front: true, a: 0, flip: Math.random() < 0.5 });
      return;
    }
    for (let i = 0; i < 9; i++) flight.clouds.push({ x: rand(0, W), y: rand(20, H - 220), w: rand(120, 260), sp: rand(18, 45), front: i % 3 === 0, a: 0 });
  }
  // thick cloud banks that cover the whole desktop while you play
  function spawnCover() {
    flight.cover = [];
    for (let row = 0; row < 6; row++) for (let i = 0; i < 6; i++)
      flight.cover.push({ x: (i / 6) * W + rand(-60, 60), y: (row / 6) * H + rand(-20, 40), w: rand(260, 420), sp: rand(6, 14) });
  }

  // ----- levels: each one harder than the last -----
  const WAVE_KINDS = ['line', 'vee', 'zigzag', 'swarm', 'dive'];
  // Every level is a different job, the way the big flying games keep it fresh (Ace Combat's escort, intercept and
  // defend missions; Sky Force's rescues and its three medals; Luftrausers' side goals): a goal of its own,
  // a boss at the end, and three stars to earn: finish it, take no hits, and the mission's own special.
  const MISSIONS = {
    assault: { icon: '🥕', name: 'Carrot Assault', goal: 'Splat the squadron, then beat the boss!', star: 'Splat 90% of the carrots' },
    escort: { icon: '🎈', name: 'Family Balloon Ride', goal: 'Keep Chili Pepper and the twins safe!', star: 'Lose no balloons' },
    intercept: { icon: '🛑', name: 'Intercept!', goal: 'Stop the carrot bombers before they reach the garden!', star: 'Let no bomber through' },
    rescue: { icon: '🧸', name: 'Toy Rescue', goal: 'Fly into the floating toys to catch them!', star: 'Catch every toy' },
    storm: { icon: '🌪️', name: 'Seed Storm', goal: 'Survive the storm! Right-click or Space to barrel roll', star: 'Beat the boss in 30 seconds' }
  };
  const MISSION_ORDER = ['assault', 'escort', 'intercept', 'rescue', 'storm'];
  const missionOf = (L) => MISSION_ORDER[(L - 1) % MISSION_ORDER.length];
  const BOMBERS_ALLOWED = 3;
  function buildLevel(L) {
    const kinds = WAVE_KINDS.slice(0, Math.min(WAVE_KINDS.length, 2 + L)), m = missionOf(L);
    const waves = [];
    if (m === 'intercept') {
      const n = Math.min(5, 3 + Math.floor(L / 4));
      for (let i = 0; i < n; i++) waves.push(i % 2 === 0 ? { kind: 'bomber', n: Math.min(7, 3 + Math.floor(L / 3) + (i >> 1)) } : { kind: pick(kinds), n: Math.min(10, 3 + L) });
    } else if (m === 'storm') {
      waves.push({ kind: pick(['line', 'vee']), n: Math.min(12, 5 + L) }, { kind: 'storm', dur: 20 + 2 * Math.min(5, Math.floor(L / 2)) });
    } else {
      const n = Math.min(6, 2 + Math.min(L, 4)); // number of waves before the boss
      const few = m === 'rescue' ? 0.6 : 1;      // in a rescue you're busy catching toys
      for (let i = 0; i < n; i++) waves.push({ kind: i < 3 ? WAVE_KINDS[i % 3] : pick(kinds), n: Math.max(3, Math.round(Math.min(16, 5 + L + i) * few)) });
    }
    waves.push({ kind: 'boss', n: 1 });
    return waves;
  }
  function levelStats(L) {
    return {
      speed: Math.min(470, 150 + 28 * L),
      amp: Math.min(110, 25 + 12 * L),
      armored: Math.min(0.5, (L - 1) * 0.12),                 // tin-helmet carrots from level 2
      shooter: L >= 3 ? Math.min(0.45, (L - 2) * 0.1) : 0,     // seed-spitters from level 3
      seedSpeed: Math.min(420, 220 + 25 * L),
      bossHp: 14 + 8 * (L - 1),
      bossShoots: L >= 2, bossRate: Math.max(0.8, 2.4 - 0.18 * L)
    };
  }
  // 🌟 does this wave bring a golden carrot? A coin weighted to yes, and never three waves in a row without one.
  function rollGold(f) {
    if (f.goldMiss >= 2 || Math.random() < 0.65) { f.goldMiss = 0; if (!f.goldDue) { f.goldDue = 1; f.goldT = rand(1.5, 5.5); } }
    else f.goldMiss++;
  }
  function startLevel(L) {
    const f = flight, m = missionOf(L), M = MISSIONS[m];
    f.level = L; f.mission = m; f.waves = buildLevel(L); f.wave = 0; f.waveT = 3.2; f.carrots = []; f.seeds = [];
    f.passed = 0; f.waveLive = false;
    // what this mission keeps count of (and its three stars)
    f.lvHit = 0; f.lvSpawned = 0; f.lvSplat = 0; f.escaped = 0; f.bossT = 0; f.retryT = 0; f.chain = 0; f.comboT = 0;
    f.toys = []; f.toySpawned = 0; f.toyTotal = m === 'rescue' ? 6 + Math.min(4, Math.floor(L / 3)) : 0; f.saved = 0; f.toyT = 2.5;
    f.stormT = 0; f.rainT = 0; f.swarmT = 0;
    f.escLost = 0; f.toyChecked = false;
    // 🌰 three secret golden acorns hide in every level (Patty Pursuit's hidden spatulas): each one shows up once,
    // somewhere awkward (up by the top edge, down in the clouds, or weaving fast), with a sparkle and a chime
    f.lvT = 0; f.acorns = [];
    const spots = ['high', 'low', 'weave'].sort(() => Math.random() - 0.5);
    f.acornPlan = [rand(5, 8), rand(14, 19), rand(24, 30)].map((t, i) => ({ t, i, kind: spots[i], done: false }));
    f.esc = m === 'escort' ? { x: W * 0.3, y: H * 0.55, n: 5, max: 5, ph: 0, leaving: false, hitT: 0 } : null;
    f.banner = { text: `${M.icon} LEVEL ${L}: ${M.name}`, sub: M.goal, t: 3.4 };
    say('dad', pick(L_MISSION.brief[m]), { life: 4 });
    sfx.fanfare();
  }
  // the mission went wrong: a heart, and the same mission again from the start
  function failMission(why) {
    const f = flight;
    if (f.retryT > 0 || f.nextLevelT > 0) return;
    f.carrots = []; f.seeds = []; f.toys = []; f.stormT = 0; if (f.esc) f.esc.leaving = true;
    f.lives--; sfx.hurt(); f.lvFails = (f.lvFails || 0) + 1;
    if (f.lives <= 0) return finishGame('over');
    f.banner = { text: 'MISSION FAILED', sub: why + '  ·  ❤️ -1  ·  Let\'s try again!', t: 3 };
    say('dad', pick(L_MISSION.fail), { life: 3 });
    f.retryT = 3.2;
  }
  // the boss is down: count the stars and keep the best for this level
  function missionStars(f) {
    const m = f.mission;
    const special = m === 'assault' ? f.lvSplat >= Math.ceil(f.lvSpawned * 0.9)
      : m === 'escort' ? f.escLost === 0
      : m === 'intercept' ? f.escaped === 0
      : m === 'rescue' ? f.saved >= f.toyTotal
      : f.bossT <= 30;
    const got = [true, f.lvHit === 0, special];
    const n = got.filter(Boolean).length;
    const all = Object.assign({}, st.flightStars || {});
    if (!(all[f.level] >= n)) { all[f.level] = n; st.flightStars = all; api.setState({ flightStars: all }); }
    return { n, got };
  }
  const totalStars = () => Object.values(st.flightStars || {}).reduce((a, b) => a + (+b || 0), 0);
  // ----- what each mission does while you fight -----
  const TOYS = ['teddy', 'duck', 'ball', 'blocks'], TOY_EMOJI = { teddy: '🧸', duck: '🦆', ball: '⚽', blocks: '🧱' };
  // 🌰 which secret acorns each level has given up so far: a bit per acorn
  const acornMask = (L) => ((st.flightAcorns || {})[L] || 0) & 7;
  const acornCount = (L) => [1, 2, 4].filter((b) => acornMask(L) & b).length;
  const totalAcorns = () => Object.keys(st.flightAcorns || {}).reduce((a, k) => a + acornCount(+k), 0);
  function updateAcorns(dt) {
    const f = flight, pl = f.plane;
    if (f.retryT > 0 || f.nextLevelT > 0 || !f.acornPlan) return;
    f.lvT += dt;
    const minPy = GROUND - (H - planeH() - 20) - planeMid(), maxPy = GROUND - 20 - planeMid();
    for (const a of f.acornPlan) {
      if (a.done || f.lvT < a.t) continue;
      a.done = true;
      const y = a.kind === 'high' ? Math.max(46, minPy - 12) : a.kind === 'low' ? maxPy + 14 : rand(H * 0.35, H * 0.55);
      f.acorns.push({ i: a.i, kind: a.kind, x: W + 50, y0: y, y, vx: -rand(175, 215), ph: 0, seen: !!(acornMask(f.level) & (1 << a.i)), hint: 1.2 });
      if (!(acornMask(f.level) & (1 << a.i))) { // a little sparkle tune, so you know to look
        [1568, 2093, 2637].forEach((fq, k) => chime(fq, 0.35, { vol: 0.05, when: k * 0.08 }));
        if (!bubbles.get('dad')) say('dad', pick(L_MISSION.acornHint), { life: 1.8 });
      }
    }
    const py = planeCenterY();
    for (const a of f.acorns) {
      a.ph += dt; a.x += a.vx * dt; if (a.hint > 0) a.hint -= dt;
      a.y = a.kind === 'weave' ? a.y0 + Math.sin(a.ph * 3.2) * 120 : a.y0 + Math.sin(a.ph * 2) * 8;
      if (Math.hypot(a.x - pl.x, a.y - py) < 80) {
        a.dead = true;
        if (a.seen) { f.score += 10 * f.level; sfx.coin(); burst('text', a.x, a.y - 40, 1, '🌰 found this one already'); continue; }
        const all = Object.assign({}, st.flightAcorns || {}); all[f.level] = acornMask(f.level) | (1 << a.i);
        st.flightAcorns = all; try { api.setState({ flightAcorns: all }); } catch {}
        f.score += 75 * f.level; sfx.powerup(); dad.star = 1.2;
        burst('text', a.x, a.y - 44, 1, `🌰 SECRET ACORN! ${acornCount(f.level)}/3`);
        for (let k = 0; k < 14; k++) particles.push({ kind: 'confetti', color: pick(['#ffd23f', '#fff3b0', '#e8a33c']), x: a.x, y: a.y, vx: rand(-120, 120), vy: rand(-160, 40), life: 0.9, t: 0 });
        say('dad', acornCount(f.level) === 3 ? pick(L_MISSION.acornAll) : pick(L_MISSION.acorn), { life: 2.2 });
        questEvent('acorn');
      } else if (a.x < -70) a.dead = true;
    }
    f.acorns = f.acorns.filter((a) => !a.dead);
  }
  function drawAcorns(f) {
    const im = felt.art['sky-acorn'], now = performance.now() / 1000;
    for (const a of f.acorns || []) {
      ctx.save(); ctx.globalAlpha = a.seen ? 0.45 : 1;
      if (!a.seen) { // a soft golden glow, and rays for the first moment (Patty Pursuit's bright rays on secret walls)
        const r = 46 + Math.sin(now * 6) * 5, g = ctx.createRadialGradient(a.x, a.y, 4, a.x, a.y, r);
        g.addColorStop(0, 'rgba(255,230,140,0.75)'); g.addColorStop(1, 'rgba(255,210,90,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(a.x, a.y, r, 0, Math.PI * 2); ctx.fill();
        if (a.hint > 0) { ctx.strokeStyle = `rgba(255,240,170,${Math.min(1, a.hint) * 0.8})`; ctx.lineWidth = 3;
          for (let k = 0; k < 8; k++) { const an = k * Math.PI / 4 + now; ctx.beginPath(); ctx.moveTo(a.x + Math.cos(an) * 40, a.y + Math.sin(an) * 40); ctx.lineTo(a.x + Math.cos(an) * 70, a.y + Math.sin(an) * 70); ctx.stroke(); } }
      }
      ctx.translate(a.x, a.y); ctx.rotate(Math.sin(a.ph * 4) * 0.18);
      if (im) { const h = 58, w = h * im.width / im.height; ctx.drawImage(im, -w / 2, -h / 2, w, h); }
      else { ctx.font = '40px "Apple Color Emoji", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('🌰', 0, 0); }
      ctx.restore();
    }
  }
  function updateMission(dt, LS) {
    const f = flight, pl = f.plane;
    updateAcorns(dt);
    if (f.carrots.some((c) => c.big)) f.bossT += dt;
    const e = f.esc;
    if (e && !e.gone) { // 🎈 the family drifts along on its balloons; once the boss comes they float up and away to safety
      e.ph += dt; if (e.hitT > 0) e.hitT -= dt;
      if (e.leaving) { e.y -= 80 * dt; e.x -= 20 * dt; if (e.y < -60) e.gone = true; }
      else { e.x = W * 0.3 + Math.sin(e.ph * 0.25) * W * 0.07; e.y = H * 0.56 + Math.sin(e.ph * 0.7) * 22; }
    }
    if (f.mission === 'rescue') { // 🧸 toys float up from below on a balloon each: fly into them
      if (f.wave > 0 && f.toySpawned < f.toyTotal && !(f.retryT > 0) && !f.carrots.some((c) => c.big)) {
        f.toyT -= dt;
        if (f.toyT <= 0) { f.toyT = rand(2.2, 3.4); f.toySpawned++; f.toys.push({ x: rand(Math.max(160, W * 0.2), W * 0.72), y: H + 60, vy: -rand(55, 85), ph: rand(0, 6), kind: pick(TOYS), col: pick(['red', 'blue', 'purple']) }); }
      }
      const py = planeCenterY();
      for (const t of f.toys) {
        t.ph += dt; t.y += t.vy * dt; t.x += Math.sin(t.ph * 1.3) * 18 * dt;
        if (Math.hypot(t.x - pl.x, t.y - 20 - py) < 95) {
          t.dead = true; f.saved++; f.score += 25 * f.level; sfx.coin(); dad.star = 0.8;
          burst('text', t.x, t.y - 40, 1, `${TOY_EMOJI[t.kind]} SAVED! ${f.saved}/${f.toyTotal}`);
          if (Math.random() < 0.5 && !bubbles.get('dad')) say('dad', pick(L_MISSION.toy), { life: 1.6 });
        } else if (t.y < -110) { t.dead = true; burst('text', clamp(t.x, 80, W - 80), 50, 1, 'Missed one!'); }
      }
      f.toys = f.toys.filter((t) => !t.dead);
      if (!f.toyChecked && f.toyTotal && f.toySpawned >= f.toyTotal && !f.toys.length) {
        f.toyChecked = true;
        if (f.saved < Math.ceil(f.toyTotal / 2)) return failMission(`Only ${f.saved} of ${f.toyTotal} toys caught (you need ${Math.ceil(f.toyTotal / 2)})`);
      }
    }
    if (f.stormT > 0) { // 🌪️ seeds pour in from the right, with little gangs of carrots
      f.stormT -= dt; f.rainT -= dt; f.swarmT -= dt;
      if (f.rainT <= 0) { f.rainT = 1 / (2 + 0.25 * Math.min(f.level, 10)); const cl = pick(stormClouds(f)); f.seeds.push({ x: cl.x - 60, y: cl.y + rand(-20, 60), vx: -LS.seedSpeed * rand(0.75, 1.05), vy: rand(-60, 60) }); }
      if (f.swarmT <= 0) {
        f.swarmT = rand(3.5, 5); f.lvSpawned += 4;
        const y0 = rand(120, H - 260);
        for (let k = 0; k < 4; k++) f.carrots.push({ x: W + 60 + k * 70, y: y0 + k * 30, y0: y0 + k * 30, vx: -(LS.speed + 40), ph: rand(0, 6), amp: LS.amp * 0.4, hp: 1, max: 1, big: false, frame: 0, ft: 0, shootT: 99 });
      }
      if (f.stormT <= 0) { f.stormT = 0; say('dad', pick(L_MISSION.stormDone), { life: 2.5 }); burst('text', W / 2, H * 0.3, 1, 'STORM SURVIVED! 🌤️'); }
    }
  }
  const toysPending = (f) => f.mission === 'rescue' && f.wave >= f.waves.length - 1 && (f.toySpawned < f.toyTotal || f.toys.length > 0);
  function escortTouch(x, y) { // a carrot or a seed in among the balloons (or the basket)
    const e = flight.esc;
    const k = escortScale();
    const half = felt.art['sky-hotair'] ? 125 : 100;
    return !!e && !e.leaving && !e.gone && e.n > 0 && Math.abs(x - e.x) < half * k && y > e.y + (felt.art['sky-hotair'] ? -escortTop() : -330) * k && y < e.y + 20 * k;
  }
  // The basket is sized from Timmy: standing, he is about 0.83 of the plane's height. One frame unit below is
  // 1/231 of the old family picture's height, so the basket (360 px of that 571 px picture) is a bit wider than he is tall.
  // The hot air balloon in frame units: 250 wide, its burner ring 80 above the basket's rim
  const hotAirGeo = () => { const im = felt.art['sky-hotair'], w = 250, rim = 20 - 231 + 348 * 231 / 571;
    return { w, h: im ? w * im.height / im.width : 0, rim, ring: rim - 80 }; };
  const escortTop = () => { const g = hotAirGeo(); return felt.art['sky-hotair'] ? -(g.ring - g.h) : 330; }; // how far above e.y it reaches
  const escortScale = () => clamp(planeH() * 0.83 * 0.85 * 571 / (360 * 231), 0.3, 1.2);
  const stormClouds = (f) => [0.2, 0.47, 0.74].map((fy, i) => ({ x: W - 110 - (i % 2) * 60, y: H * fy - 60 }));
  function escortHit() {
    const f = flight, e = f.esc;
    e.n--; f.escLost++; e.hitT = 0.5;
    tone(1100, 0.08, { type: 'square', vol: 0.04, slide: 300 }); const hotOn = !!felt.art['sky-hotair'];
    burst('text', e.x, e.y - (hotOn ? escortTop() * 0.7 : 340) * escortScale(), 1, hotOn ? 'RIP! 🧶' : 'POP! 🎈');
    if (e.n <= 0) return failMission(hotOn ? 'The balloon ran out of air (the family landed safely)' : 'All the balloons popped (the family floated down safely)');
    if (!bubbles.get('dad') || Math.random() < 0.4) say('dad', pick(L_MISSION.escortHit), { life: 1.8 });
  }
  function missionLine(f) {
    const m = f.mission, e = f.esc;
    let t = m === 'assault' ? `🥕 Splatted ${f.lvSplat}/${f.lvSpawned}`
      : m === 'escort' ? (e && e.n <= 0 ? (felt.art['sky-hotair'] ? '🎈 The balloon came down!' : '🎈 All the balloons popped!') : e && !e.leaving ? (felt.art['sky-hotair'] ? `🎈 Balloon ${'●'.repeat(Math.max(0, e.n))}${'○'.repeat(Math.max(0, e.max - e.n))}` : `🎈 Balloons ${'🎈'.repeat(Math.max(0, e.n))}${'·'.repeat(Math.max(0, e.max - e.n))}`) : '🎈 Family safe!')
      : m === 'intercept' ? `🛑 Bombers through ${f.escaped}/${BOMBERS_ALLOWED}`
      : m === 'rescue' ? `🧸 Toys caught ${f.saved}/${f.toyTotal}`
      : f.stormT > 0 ? `🌪️ Storm ${Math.ceil(f.stormT)}s` : f.carrots.some((c) => c.big) ? `⏱️ Boss ${Math.floor(f.bossT)}s / 30s` : '🌪️ Storm';
    const mult = f.comboT > 0 ? Math.min(5, 1 + Math.floor((f.chain - 1) / 4)) : 1;
    if (mult > 1) t += `   🔥 Combo x${mult}`;
    if (f.shield) t += '   🛡️ Shield';
    return t;
  }
  function drawMission(f) {
    const fa = felt.art, img = (im, cx, by, h) => { const w = h * im.width / im.height; ctx.drawImage(im, cx - w / 2, by - h, w, h); };
    const emoji = (t, x, y, size) => { ctx.font = `${size}px "Apple Color Emoji", sans-serif`; ctx.textAlign = 'center'; ctx.fillText(t, x, y); ctx.textAlign = 'start'; };
    const balloon = (col, x, y, h) => { // one balloon, its bottom at (x, y)
      const fb = fa['prop-balloon-' + col];
      if (fb) img(fb, x, y + h * 0.12, h * 1.15);
      else { ctx.fillStyle = { red: '#e8453c', blue: '#3c8de8', purple: '#9a5ad8' }[col]; ctx.beginPath(); ctx.ellipse(x, y - h / 2, h * 0.38, h / 2, 0, 0, Math.PI * 2); ctx.fill(); }
    };
    ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    const e = f.esc;
    if (e && !e.gone) {
      const sx = e.hitT > 0 ? Math.sin(e.hitT * 60) * 5 : 0, bx = e.x + sx, by = e.y;
      const fam = fa['sky-family'], ek = escortScale();
      ctx.save(); ctx.translate(bx, by); ctx.scale(ek, ek); ctx.translate(-bx, -by);
      // the balloons, each on a string down to one of the basket's ropes
      const SPOTS = [[-72, -268, 'red'], [-22, -292, 'blue'], [30, -298, 'purple'], [78, -268, 'red'], [26, -256, 'blue']];
      const ROPES = fam ? [-57, -35, 44, 63] : [-50, -20, 20, 50], ropeY = fam ? by + 20 - 231 + 4 : by - 30;
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1.6;
      const hot = fa['sky-hotair'], HOT = hotAirGeo();
      if (hot) { // the knitted hot air balloon: it sags a little more with every hit
        const sag = 0.84 + 0.16 * Math.max(0, e.n) / e.max, hh = HOT.h * sag, hw = HOT.w * (0.94 + 0.06 * sag);
        const ringY = by + HOT.ring, sway = Math.sin(e.ph * 1.2) * 0.03;
        ctx.save(); ctx.translate(bx, ringY); ctx.rotate(sway); ctx.drawImage(hot, -hw / 2, -hh, hw, hh); ctx.restore();
        ctx.strokeStyle = '#b89a72'; ctx.lineWidth = 2.2; // ropes from the burner ring down to the basket's corners
        for (const [rx, cx] of [[-24, -70], [-11, -38], [11, 38], [24, 70]]) { ctx.beginPath(); ctx.moveTo(bx + rx + Math.sin(sway) * 0, ringY - 2); ctx.lineTo(bx + cx, by + HOT.rim + 4); ctx.stroke(); }
      }
      if (!hot) for (let i = 0; i < e.n; i++) { const [ox, oy] = SPOTS[i], rx = bx + ROPES[[0, 1, 2, 3, 2][i]]; ctx.beginPath(); ctx.moveTo(bx + ox, by + oy); ctx.quadraticCurveTo((bx + ox + rx) / 2 + Math.sin(e.ph * 2 + i) * 4, (by + oy + ropeY) / 2, rx, ropeY); ctx.stroke(); }
      if (!hot) for (let i = e.n - 1; i >= 0; i--) { const [ox, oy, col] = SPOTS[i]; balloon(col, bx + ox + Math.sin(e.ph * 1.6 + i) * 3, by + oy, 66); }
      const bun = fa['bunny-34'], mimi = fa['kit-mimi-34'], sus = fa['kit-sussie-34'];
      if (fam && bun && mimi && sus) { // each one at their own size: Chili Pepper a grown-up like Timmy, the twins little 3-year-olds
        const u = 231 / 571, T = 360 * u / 0.85, rim = by + 20 - 231 + 348 * u, bob = (i) => Math.sin(e.ph * 3 + i * 2) * 2.5;
        ctx.strokeStyle = '#8a6a45'; ctx.lineWidth = 4;
        if (!hot) for (const [rx, cx] of [[-57, -70], [-35, -40], [44, 40], [63, 70]]) { ctx.beginPath(); ctx.moveTo(bx + rx, ropeY); ctx.lineTo(bx + cx, rim + 4); ctx.stroke(); }
        const bk = fa['sky-basket'], w = 231 * fam.width / fam.height; // the felt basket on its own (cut from sky-family)
        if (bk) { // the far side of the basket, seen a little from above: they stand INSIDE it, not on top of it
          const rx = w * 0.33, cy = rim + 3, ry = 17; // the basket's mouth: an oval, its far half showing above the near rim
          ctx.fillStyle = '#3a2112'; ctx.beginPath(); ctx.ellipse(bx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); // the shadowy inside
          ctx.strokeStyle = '#6e3f22'; ctx.lineWidth = 7; ctx.beginPath(); ctx.ellipse(bx, cy, rx, ry, 0, Math.PI, Math.PI * 2); ctx.stroke(); // the far rim
          ctx.strokeStyle = 'rgba(255,210,170,0.25)'; ctx.lineWidth = 1.5; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.ellipse(bx, cy, rx, ry - 1, 0, Math.PI, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]); // its wool twist
        }
        img(bun, bx, rim + 1.1 * T * 0.45 + bob(0), 1.1 * T); // Chili Pepper, waist-deep in the basket
        img(mimi, bx - 40, rim + 0.6 * T * 0.4 + bob(1), 0.6 * T); // the twins stand on tiptoe to see out
        img(sus, bx + 40, rim + 0.6 * T * 0.4 + bob(2), 0.6 * T);
        if (bk) ctx.drawImage(bk, bx - w / 2, by + 20 - bk.height * u, w, bk.height * u); // the near side, in front of them
        else { const sy = 340, sh = fam.height - sy; ctx.drawImage(fam, 0, sy, fam.width, sh, bx - w / 2, by + 20 - sh * u, w, sh * u); }
      } else if (fam) img(fam, bx, by + 20, 231); // Chili Pepper and the twins waving from their felt basket
      else { // (no felt picture: the family peeks out of a drawn basket)
      const b2 = bun || fa['bunny-side'], m2 = mimi || fa['kit-mimi-side'], s2 = sus || fa['kit-sussie-side'];
      if (b2) img(b2, bx, by + 4, 128); else emoji('🐰', bx, by - 26, 52);
      if (m2) img(m2, bx - 40, by + 6, 92); else emoji('🦊', bx - 38, by - 22, 38);
      if (s2) img(s2, bx + 40, by + 6, 92); else emoji('🦊', bx + 38, by - 22, 38);
      ctx.fillStyle = '#8a5a2b'; ctx.strokeStyle = '#5e3a17'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect ? ctx.roundRect(bx - 70, by - 30, 140, 46, 12) : ctx.rect(bx - 70, by - 30, 140, 46); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,220,170,0.35)'; ctx.lineWidth = 2;
      for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.moveTo(bx - 64, by - 30 + k * 11.5); ctx.lineTo(bx + 64, by - 30 + k * 11.5); ctx.stroke(); }
      }
      ctx.restore();
    }
    if (f.stormT > 0) { // 🌪️ cross storm clouds slide in at the right and throw the seeds
      const st = fa['sky-storm'], k = Math.min(1, (f.stormDur - f.stormT) / 1.2, f.stormT / 1.2), now = performance.now() / 1000;
      for (const [i, cl] of stormClouds(f).entries()) {
        const x = cl.x + (1 - k) * 320, y = cl.y + Math.sin(now * 1.3 + i * 2) * 10;
        if (st) img(st, x, y + 95, 190);
        else { ctx.fillStyle = '#4a5466'; for (const [dx, dy, r] of [[-40, 0, 38], [0, -18, 46], [42, 0, 36]]) { ctx.beginPath(); ctx.arc(x + dx, y + dy, r, 0, Math.PI * 2); ctx.fill(); } }
      }
    }
    for (const t of f.toys || []) {
      const tx = t.x, ty = t.y;
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(tx, ty - 34); ctx.lineTo(tx + Math.sin(t.ph * 2) * 3, ty - 62); ctx.stroke();
      balloon(t.col, tx + Math.sin(t.ph * 2) * 3, ty - 60, 56);
      const ti = fa['prop-' + t.kind];
      if (ti) img(ti, tx, ty + 14, 50); else emoji(TOY_EMOJI[t.kind], tx, ty + 10, 38);
    }
    ctx.restore(); ctx.imageSmoothingEnabled = false;
  }
  function barrelRoll() { // a quick spin: nothing can touch you while you roll
    const f = flight;
    if (!f || f.phase !== 'battle' || f.paused || f.panel || f.roll > 0 || f.rollCd > 0) return;
    f.roll = 0.55; f.rollCd = 1.25;
    tone(330, 0.22, { type: 'sine', vol: 0.04, slide: 880 });
  }
  function spawnWave(i) {
    const f = flight, w = f.waves[i], LS = levelStats(f.level);
    const midY = H * 0.45;
    if (w.kind === 'boss') {
      const look = nextBossLook(); // the felt boss wears something different every time
      f.carrots.push({ x: W + 160, y: midY, vx: -120, ph: 0, hp: LS.bossHp, max: LS.bossHp, big: true, look, frame: 0, ft: 0, hold: W - 230, shootT: 2, ringT: 2.5 });
      say('dad', BOSS_NAMES[look] ? `😱 It's ${BOSS_NAMES[look]}! Get him!` : L.plane.boss, { life: 3 }); sfx.hurt();
      f.bossT = 0;
      if (f.esc) { f.esc.leaving = true; later(() => say('dad', pick(L_MISSION.escortSafe), { life: 3 }), 3400); } // the family floats off to safety
      return;
    }
    if (w.kind === 'storm') { f.stormT = w.dur; f.stormDur = w.dur; f.rainT = 1; f.swarmT = 3; say('dad', pick(L_MISSION.storm), { life: 3 }); return; }
    if (w.kind === 'bomber') {
      for (let k = 0; k < w.n; k++) {
        const y = 90 + (k + 0.5) / w.n * (H - 340) + rand(-25, 25), hp = 3 + Math.floor(f.level / 3);
        f.carrots.push({ x: W + 80 + k * 150, y, y0: y, vx: -(LS.speed * 0.42 + rand(0, 25)), ph: rand(0, 6), amp: 14, hp, max: hp, armored: true, bomber: true,
          big: false, frame: 0, ft: 0, shootT: rand(1.2, 2.6) });
      }
      f.lvSpawned += w.n;
      say('dad', pick(L_MISSION.bombers), { life: 2.6 });
      return;
    }
    f.lvSpawned += w.n;
    for (let k = 0; k < w.n; k++) {
      let x = W + 60 + k * 70, y = rand(80, H - 200), amp = LS.amp * 0.5, vx = -(LS.speed + rand(0, 40));
      if (w.kind === 'line') { y = 100 + (k / Math.max(1, w.n - 1)) * (H - 330); x = W + 60 + (k % 2) * 60; }
      if (w.kind === 'vee') { y = midY + (k - (w.n - 1) / 2) * Math.min(55, (H - 300) / w.n); x = W + 60 + Math.abs(k - (w.n - 1) / 2) * 60; amp = LS.amp * 0.3; }
      if (w.kind === 'zigzag') { amp = LS.amp; }
      if (w.kind === 'swarm') { x = W + rand(40, 500); y = rand(70, H - 160); amp = LS.amp * 0.6; vx *= rand(0.8, 1.2); }
      const armored = Math.random() < LS.armored;
      f.carrots.push({ x, y, y0: y, vx, ph: rand(0, 6), amp, hp: armored ? 2 : 1, max: armored ? 2 : 1, armored, shooter: Math.random() < LS.shooter,
        dive: w.kind === 'dive', hunt: !!f.esc && !f.esc.leaving && Math.random() < 0.45, big: false, frame: 0, ft: 0, shootT: rand(1, 3) });
    }
    if (i === 0 && f.level === 1) say('dad', L.plane.alert, { life: 5 });
    else if (f.esc && i === 0) say('dad', pick(L_MISSION.escortHunt), { life: 3 });
    else say('dad', pick(L.plane.moreWaves), { life: 2.2 });
  }
  function splat(c) {
    const f = flight, big = c.big;
    if (!big && !c.golden) { f.splat++; questEvent('splat'); }
    if (c.golden) questEvent('golden');
    if (!big && !c.golden && !c.mini) f.lvSplat++;
    let pts = (big ? 100 : c.golden ? 50 : c.bomber ? 30 : c.armored ? 20 : c.mini ? 5 : 10) * f.level;
    if (!big && !c.golden) { // a combo: splats close together count double, triple... up to five times
      f.chain = f.comboT > 0 ? f.chain + 1 : 1; f.comboT = 1.6;
      const mult = Math.min(5, 1 + Math.floor((f.chain - 1) / 4));
      if (mult > 1) { pts *= mult; if ((f.chain - 1) % 4 === 0) { if (mult >= 3) questEvent('combo'); burst('text', c.x + 30, c.y - 40, 1, `COMBO x${mult}!`); tone(880 + mult * 110, 0.1, { type: 'sine', vol: 0.04 }); } }
    }
    if (c.golden && Math.random() < 0.4) { // 🌟 power-up: a shield bubble that takes the next hit
      f.shield = 1; sfx.powerup(); dad.star = 1.2;
      f.banner = { text: '🛡️ SHIELD!', sub: 'The next hit bounces off!', t: 1.6 };
      say('dad', pick(L_MISSION.shield), { life: 2 });
    } else if (c.golden) { // 🌟 power-up: machine gun for 10 seconds
      f.mg = 10; sfx.powerup(); dad.star = 1.2;
      f.banner = { text: '🔫 MACHINE GUN!', sub: '10 seconds of rapid fire!', t: 1.6 };
      say('dad', pick(['MACHINE GUN!! 🔥', 'Golden carrot! Rapid fire, go go go! 🔥', 'Ooh, POWER-UP! 🌟']), { life: 2 });
    }
    f.score += pts;
    sfx.boom();
    burst('text', c.x - 10, c.y - 10, 1, '+' + pts);
    for (let k = 0; k < (big ? 40 : 12); k++) particles.push({ kind: 'confetti', color: c.golden ? pick(['#ffd23f', '#fff3b0', '#ffb300']) : Math.random() < 0.75 ? '#ff6a2a' : '#3a9d23', x: c.x + rand(-10, 10), y: c.y + rand(-6, 6), vx: rand(-140, 140), vy: rand(-140, 40), life: 1.1, t: 0 });
  }
  function hurtPlane() {
    const f = flight, pl = f.plane;
    if (f.inv > 0 || f.roll > 0) return;
    if (f.shield) { f.shield = 0; f.inv = 1.2; pl.shake = 0.3; tone(520, 0.18, { type: 'sine', vol: 0.05, slide: 1200 }); burst('text', pl.x, planeCenterY() - 40, 1, 'SHIELD! 🛡️'); return; }
    f.lvHit++;
    f.lives--; f.inv = 1.8; pl.shake = 0.5; sfx.hurt();
    burst('text', pl.x, planeCenterY() - 40, 1, f.lives > 0 ? 'OUCH! ❤️-1' : 'OH NO!');
    if (f.lives <= 0) finishGame('over');
  }
  // ----- the plane's size on screen, and where things are on it -----
  // The felt plane is bigger than the pixel one. Its picture stands on its wheel: bottom middle at (x, GROUND - alt).
  const FELT_PLANE_W = PLANE.w * 1.5;
  const feltPlaneOn = () => !!felt.plane && (!flight || flight.plane.pilot || !!felt.art['plane-empty']);
  const planeW = () => (feltPlaneOn() ? FELT_PLANE_W : PLANE.w);
  const planeH = () => (feltPlaneOn() ? FELT_PLANE_W * felt.plane.height / felt.plane.width : PLANE.h);
  const planeMid = () => (feltPlaneOn() ? planeH() * 0.47 : PLANE.h / 2); // the middle of its body, above its wheels
  const planeBob = (pl) => Math.sin((pl.bobT || 0) * 2.2) * 3 * clamp(pl.alt / 50, 0, 1); // it floats a little on the air
  function planeCenterY() { return GROUND - flight.plane.alt - planeMid(); }
  // a spot of the plane's picture (fx, fy: fractions of the picture) where it is on screen now, pitched and bobbing
  function planeSpot(fx, fy) {
    const pl = flight.plane, mid = planeMid();
    const x = (fx - 0.5) * planeW(), y = (fy - 1) * planeH() + mid, c = Math.cos(pl.tilt), sn = Math.sin(pl.tilt);
    return { x: pl.x + (pl.face < 0 ? -1 : 1) * (x * c + y * sn), y: GROUND - pl.alt - planeBob(pl) - mid - x * sn + y * c };
  }
  // Fly toward a point and ease in to it: the wanted speed shrinks as the plane gets close and its real velocity
  // follows smoothly, so it settles on the spot without overshooting or circling round it.
  function steerTo(tx, talt, speed, dt, snap = 1.6) {
    const pl = flight.plane;
    const dx = tx - pl.x, dy = talt - pl.alt, d = Math.hypot(dx, dy);
    const want = d > 0.5 ? Math.min(speed, d * snap) / d : 0;
    const k = 1 - Math.exp(-4 * snap * dt), m = planeW() / 2 - 8;
    pl.vx += (dx * want - pl.vx) * k; pl.vy += (dy * want - pl.vy) * k;
    pl.x = clamp(pl.x + pl.vx * dt, m, W - m);
    pl.alt = clamp(pl.alt + pl.vy * dt, 0, Math.max(0, H - planeH() - 20));
    return d;
  }
  function turnProp(pl, dt) { // the propeller revs up and winds down (it keeps turning while the game is paused)
    pl.ft += dt * (pl.spin ? 18 : 2); pl.frame = Math.floor(pl.ft) % 2;
    pl.rpm += ((pl.spin ? 1 : 0) - pl.rpm) * Math.min(1, dt * (pl.spin ? 2.4 : 1.8));
    if (pl.spin || pl.rpm > 0.1) pl.propA += dt * (2.5 + 40 * pl.rpm);
    else { const rest = Math.ceil(pl.propA / Math.PI - 1e-6) * Math.PI; pl.propA += (rest - pl.propA) * Math.min(1, dt * 5); } // it comes to rest with its blades upright, as in the picture
  }
  function updateFlight(dt) {
    if (!flight) return;
    const f = flight, pl = f.plane;
    if (f.paused || f.panel) { turnProp(pl, dt); return; } // frozen
    f.t += dt; f.panT = (f.panT || 0) + dt;
    turnProp(pl, dt);
    if (pl.shake > 0) pl.shake -= dt;
    if (f.inv > 0) f.inv -= dt;
    if (f.banner) { f.banner.t -= dt; if (f.banner.t <= 0) f.banner = null; }
    // the sky cover fades in while you play, out when you stop
    f.sky = clamp(f.sky + (f.phase === 'battle' ? 1 : -1) * dt * 1.2, 0, 1);
    for (const c of f.cover) { c.x -= c.sp * dt; if (c.x + c.w < -40) c.x = W + rand(0, 120); }
    // engine hum
    if (pl.spin) { f.engineT -= dt; if (f.engineT <= 0) { f.engineT = 0.16; tone(62 + Math.random() * 6, 0.14, { type: 'sawtooth', vol: 0.006 }); } }
    // clouds drift past (faster in battle, so it feels like flying forward)
    for (const c of f.clouds) {
      const fade = (f.phase === 'land' || f.phase === 'exit') ? -1 : 1;
      c.a = clamp(c.a + fade * dt * 0.8, 0, 1);
      c.x -= c.sp * (f.phase === 'battle' ? 4 : 1.4) * dt;
      if (c.x + c.w < -20) { // gone off the left: a new one comes in from the right
        c.x = W + rand(20, 200); c.y = rand(c.lo ?? 20, c.hi ?? H - 220);
        if (c.k !== undefined) { c.k = Math.floor(rand(0, 60)); c.flip = Math.random() < 0.5; }
      }
    }
    // Timmy sits in the cockpit: keep him (and his speech bubbles) with the plane
    if (dad.inPlane) { dad.x = pl.x + pl.dir * 6; dad.jump = pl.alt + (PLANE.h - DAD.h); dad.dir = pl.dir; dad.flying = true; }

    if (f.phase === 'suit') {
      if (f.t > 0.7 && !dad.aviator) {
        dad.aviator = true; poof(dad.x, GROUND - 50); sfx.win(); dad.star = 1.3;
        burst('text', dad.x, GROUND - DAD.h - 10, 1, 'SUIT UP!');
        say('dad', pick(L.plane.suit), { life: 2.6 });
      }
      if (f.t > 2.8) { setPhase('board'); dad.target = pl.x - pl.dir * 10; dad.speed = 150; }
    } else if (f.phase === 'board') {
      if (dad.target === null && !f.jumped) { f.jumped = true; dad.vy = 330; sfx.jump(); }
      if (f.jumped && dad.vy < 0 && dad.jump < 60) {
        dad.inPlane = true; dad.vy = 0; pl.pilot = true; sfx.boing(); poof(pl.x, GROUND - planeMid() - 10);
        say('dad', pick(L.plane.board), { life: 2.2 });
        setPhase('taxi');
      }
    } else if (f.phase === 'taxi') {
      if (f.t > 0.4) pl.spin = true;
      if (f.t > 1.2) { pl.vx += pl.dir * 240 * dt; pl.x += pl.vx * dt; }
      if (f.t > 2.4) { setPhase('climb'); spawnClouds(); say('dad', pick(L.plane.takeoff), { life: 2.5 }); }
    } else if (f.phase === 'climb') {
      steerTo(clamp(pl.x + pl.dir * 360, 120, W - 120), H * 0.45, 270, dt);
      if (pl.alt > 60) pl.gear = false;
      if (Math.abs(pl.vx) > 20) pl.dir = Math.sign(pl.vx);
      if (pl.alt > H * 0.35 || f.t > 4) { setPhase('cruise'); f.wp = null; }
    } else if (f.phase === 'cruise') {
      // long passes from one side of the screen to the other; the next spot is picked early, so he never slows to a stop
      if (!f.wp || Math.hypot(f.wp.x - pl.x, f.wp.alt - pl.alt) < 150)
        f.wp = { x: pl.x < W / 2 ? rand(W * 0.62, W - 180) : rand(180, W * 0.38), alt: clamp(pl.alt + rand(-H * 0.18, H * 0.18), H * 0.25, H - planeH() - 60) };
      steerTo(f.wp.x, f.wp.alt, 250, dt);
      if (Math.abs(pl.vx) > 20) pl.dir = Math.sign(pl.vx);
      f.lineT -= dt;
      if (f.lineT <= 0 && !bubbles.get('dad')) { f.lineT = rand(4, 6); say('dad', pick(L.plane.cruise), { life: 3 }); }
      if (f.t > 6) startBattle();
    } else if (f.phase === 'battle') {
      updateBattle(dt);
    } else if (f.phase === 'return') {
      // the way home: fly out to one side, then glide down a smooth slope and touch down rolling toward home
      if (!f.app) {
        const s = f.homeX > W / 2 ? 1 : -1, m = planeW() / 2 + 100; // come in from the side with more room
        const home = clamp(f.homeX, m, W - m);
        f.app = { leg: 0, s, home, x: clamp(home - s * 470, m - 90, W - m + 90), alt: Math.min(H * 0.3, 250) };
      }
      const ap = f.app;
      if (ap.leg === 0) {
        const d = steerTo(ap.x, ap.alt, 300, dt, 2);
        if (Math.abs(pl.vx) > 20) pl.dir = Math.sign(pl.vx);
        if (d < 80 || f.t > 6) { ap.leg = 1; ap.a1 = pl.alt; ap.s = Math.sign(ap.home - pl.x) || ap.s; ap.span = Math.max(160, Math.abs(ap.home - pl.x)); }
      } else {
        const m0 = planeW() / 2 - 8;
        pl.dir = ap.s;
        pl.vx += (ap.s * 215 - pl.vx) * Math.min(1, dt * 3);
        pl.x = clamp(pl.x + pl.vx * dt, m0, W - m0);
        ap.u = Math.min(1, (ap.u || 0) + Math.abs(pl.vx) * dt / ap.span);
        const alt = ap.a1 * (1 - ap.u * ap.u * (3 - 2 * ap.u)); // level at first, steeper, then flaring out just above the ground
        pl.vy = (alt - pl.alt) / Math.max(dt, 0.001); pl.alt = alt;
        if (pl.alt < 90) pl.gear = true;
        if (ap.u >= 1) f.t = 99; // wheels down
      }
      if (f.t > 12) { pl.alt = 0; pl.vy = 0; f.app = null; setPhase('land'); sfx.coin(); burst('text', pl.x, GROUND - planeH(), 1, 'TOUCHDOWN!'); }
    } else if (f.phase === 'land') {
      const m = planeW() / 2 + 6;
      pl.vx *= Math.pow(0.08, dt); pl.x = clamp(pl.x + pl.vx * dt, m, W - m); pl.alt = 0; pl.vy = 0;
      if (f.t > 0.5) { pl.spin = false; }
      if (f.t > 2.3) {
        // hop out behind the plane (in front of it if there's no room), outfit poofs back to normal
        const off = planeW() / 2 + 34; let ox = pl.x - pl.dir * off; if (ox < 60 || ox > W - 60) ox = pl.x + pl.dir * off;
        poof(pl.x, GROUND - planeMid() - 10);
        dad.inPlane = false; pl.pilot = false; dad.flying = false; dad.jump = 30; dad.vy = 200; dad.x = clamp(ox, 60, W - 60);
        setPhase('exit');
      }
    } else if (f.phase === 'exit') {
      if (f.t > 0.9 && dad.aviator) { dad.aviator = false; poof(dad.x, GROUND - 50); sfx.win(); say('dad', pick(L.plane.back), { life: 4 }); }
      if (f.t > 1.8) { poof(pl.x, GROUND - 40); flight = null; mode = 'awake'; dad.kind = 'stand'; }
    }
    // how it looks: the nose follows the climb, a turn swings the plane round, the wheel turns while it rolls
    pl.tilt += (clamp(pl.vy / 900, -0.28, 0.28) * clamp(pl.alt / 40, 0, 1) - pl.tilt) * Math.min(1, dt * 7);
    pl.face += (pl.dir - pl.face) * Math.min(1, dt * 5); // slow enough to see it swing round
    pl.bobT += dt;
    if (pl.alt < 1) pl.wheelV = pl.vx * pl.dir; else pl.wheelV *= Math.pow(0.2, dt);
    pl.wheelA += pl.wheelV * dt / 18;
  }
  function updateBattle(dt) {
    const f = flight, pl = f.plane, LS = levelStats(f.level);
    // the plane follows your mouse; Timmy faces the carrots
    const tx = mouse.inside ? clamp(mouse.x, Math.max(120, planeW() / 2 + 10), W * 0.72) : pl.x;
    const talt = mouse.inside ? clamp(GROUND - mouse.y - planeMid(), 20, H - planeH() - 20) : pl.alt;
    steerTo(tx, talt, 720, dt, 6); // quick to follow your pointer, and it settles on it
    pl.dir = 1;
    if (f.roll > 0) f.roll -= dt;
    if (f.rollCd > 0) f.rollCd -= dt;
    if (f.comboT > 0) f.comboT -= dt;
    updateMission(dt, LS);
    if (!flight || flight.panel) return;
    // shooting
    f.fireT -= dt;
    if (f.mg > 0) f.mg -= dt;
    if (f.firing && f.fireT <= 0) {
      const nose = feltPlaneOn() ? planeSpot(felt.geo.hub.x + 0.03, felt.geo.hub.y) : { x: pl.x + PLANE.w / 2 - 6, y: planeCenterY() + 8 }; // shots leave from its nose
      const nx = nose.x, ny = nose.y;
      if (f.mg > 0) { f.fireT = 0.05; sfx.mgShoot(); for (const vy of [-140, 0, 140]) f.bullets.push({ x: nx, y: ny, vx: 1150, vy, hot: true }); }
      else { f.fireT = 0.13; sfx.shoot(); f.bullets.push({ x: nx, y: ny, vx: 950, vy: 0 }); }
    }
    for (const b of f.bullets) { b.x += b.vx * dt; b.y += (b.vy || 0) * dt; }
    f.bullets = f.bullets.filter((b) => b.x < W + 20 && b.y > -20 && b.y < H + 20 && !b.dead);
    // a shiny golden carrot zooms past at random: in about two waves out of three, of any level (see rollGold),
    // some seconds into the wave, and not while the machine gun from the last one is still firing
    if (!f.banner && !(f.nextLevelT > 0) && !(f.retryT > 0) && f.goldDue > 0 && !(f.mg > 0)) {
      f.goldT -= dt;
      if (f.goldT <= 0 && !f.carrots.some((c) => c.golden)) {
        f.goldDue = 0;
        const y = rand(90, H - 220);
        f.carrots.push({ x: W + 40, y, y0: y, vx: -(LS.speed * 1.7 + 120), ph: 0, amp: 45, hp: 1, max: 1, golden: true, big: false, frame: 0, ft: 0, shootT: 99 });
        tone(1568, 0.08, { type: 'sine', vol: 0.04 }); tone(2093, 0.12, { type: 'sine', vol: 0.04, when: 0.08 });
      }
    }
    // enemy seeds
    for (const sd of f.seeds) {
      sd.x += sd.vx * dt; sd.y += sd.vy * dt;
      if (escortTouch(sd.x, sd.y)) { sd.dead = true; escortHit(); if (!flight || flight.panel || f.retryT > 0) return; continue; }
      if (Math.abs(sd.x - pl.x) < (feltPlaneOn() ? 100 : 80) && Math.abs(sd.y - planeCenterY()) < 30) { sd.dead = true; hurtPlane(); if (!flight || flight.panel) return; }
    }
    f.seeds = f.seeds.filter((sd) => !sd.dead && sd.x > -20 && sd.x < W + 20 && sd.y > -20 && sd.y < H + 20);
    // carrots
    const py = planeCenterY();
    for (const c of f.carrots) {
      c.ft += dt * 14; c.frame = Math.floor(c.ft) % 2; c.ph += dt;
      if (c.big) { if (c.x > c.hold) c.x += c.vx * dt; c.sw = (c.sw || 0) + dt * (0.9 + f.level * 0.08) * (c.rage ? 1.6 : 1); c.y = H * 0.42 + Math.sin(c.sw) * (H * 0.24); }
      else if (c.bomber) { c.x += c.vx * dt; c.y = c.y0 + Math.sin(c.ph * 1.2) * c.amp; }
      else if (c.hunt && f.esc && !f.esc.leaving) { c.x += c.vx * 0.8 * dt; c.y += clamp(f.esc.y - (felt.art['sky-hotair'] ? 300 : 230) * escortScale() - c.y, -1, 1) * 80 * dt; } // going for the balloons
      else if (c.mini) { c.x += c.vx * dt; c.vy += 320 * dt; c.y += c.vy * dt; if (c.y > H + 40) c.dead = true; } // thrown by the boss, in an arc
      else if (c.dive) { c.x += c.vx * dt; c.y += clamp(py - c.y, -1, 1) * 90 * dt; }   // they home in on the plane
      else { c.x += c.vx * dt; c.y = c.y0 + Math.sin(c.ph * 3) * c.amp; }
      if (c.golden && Math.random() < dt * 25) particles.push({ kind: 'confetti', color: pick(['#ffd23f', '#fff3b0', '#ffffff']), x: c.x + 30, y: c.y + rand(-8, 8), vx: rand(20, 60), vy: rand(-30, 30), life: 0.6, t: 0 });
      // shooting back
      if (c.big && !c.rage && f.level >= 2 && c.hp <= c.max / 2) { // half way down he gets angry: faster, and a fan of seeds
        c.rage = true; c.ringT = 1.2; f.banner = { text: '😤 HE\'S FURIOUS!', sub: 'Watch out for his seed fan!', t: 1.6 };
        say('dad', pick(L_MISSION.rage), { life: 2 }); tone(160, 0.4, { type: 'sawtooth', vol: 0.04, slide: 90 });
      }
      if (c.rage && c.x < W - 40) {
        c.ringT -= dt;
        if (c.ringT <= 0) {
          c.ringT = Math.max(2.2, 3.6 - 0.12 * f.level);
          const sp = LS.seedSpeed * 0.62;
          for (let k = 0; k < 7; k++) { const a = Math.PI * (0.68 + k * 0.64 / 6); f.seeds.push({ x: c.x - 40, y: c.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp }); }
          tone(420, 0.12, { type: 'square', vol: 0.02, slide: 200 });
        }
      }
      if (c.bomber && c.x < W - 40) { // bombers drop seeds below them as they go
        c.shootT -= dt;
        if (c.shootT <= 0) { c.shootT = rand(1.8, 3); f.seeds.push({ x: c.x, y: c.y + 34, vx: c.vx * 0.5, vy: 170 }); }
      }
      if (c.big && c.x < W - 40) {
        c.throwT = (c.throwT ?? 1.5) - dt;
        if (c.throwT <= 0) {
          c.throwT = Math.max(0.9, 2.6 - 0.15 * f.level) * (c.rage ? 0.75 : 1);
          const n = Math.min(4, 1 + Math.floor(f.level / 2));
          for (let k = 0; k < n; k++) f.carrots.push({ x: c.x - 70, y: c.y - 10, vx: -(260 + 25 * f.level) * rand(0.85, 1.15), vy: rand(-260, 40) - k * 40, ph: 0, hp: 1, max: 1, mini: true, big: false, frame: 0, ft: 0, shootT: 99 });
          sfx.throwIt();
          c.throws = (c.throws || 0) + 1;
        }
      }
      if ((c.shooter || (c.big && f.level >= 3 && LS.bossShoots)) && c.x < W - 40) {
        c.shootT -= dt;
        if (c.shootT <= 0) {
          c.shootT = c.big ? LS.bossRate * 1.6 : rand(1.6, 3.2);
          const aim = Math.atan2(py - c.y, pl.x - c.x);
          const spread = c.big ? [-0.25, 0, 0.25] : [0];
          for (const a of spread) f.seeds.push({ x: c.x - 20, y: c.y, vx: Math.cos(aim + a) * LS.seedSpeed, vy: Math.sin(aim + a) * LS.seedSpeed });
          tone(500, 0.05, { type: 'square', vol: 0.015, slide: 250 });
        }
      }
      const cb = carrotBox(c);
      for (const b of f.bullets) if (!b.dead && b.x > c.x - cb.bx && b.x - b.vx * dt < c.x + cb.bx && Math.abs(b.y - c.y) < cb.by) { // (the shot's whole path this frame counts, so a fast one can't skip past)
        b.dead = true; c.hp--; c.hit = 0.08;
        if (c.hp <= 0) { c.dead = true; splat(c); }
        else tone(c.big ? 300 : 700, 0.05, { type: 'square', vol: 0.03 }); // clang on the helmet / boss
      }
      if (!c.dead && !c.golden && Math.abs(c.x - pl.x) < cb.px && Math.abs(c.y + cb.oy - py) < cb.py) {
        if (!c.big) { c.dead = true; splat(c); }
        hurtPlane(); if (!flight || flight.panel) return;
      }
      if (!c.dead && !c.big && !c.golden && escortTouch(c.x, c.y)) { c.dead = true; poof(c.x, c.y); escortHit(); if (!flight || flight.panel || f.retryT > 0) return; }
      if (c.hit > 0) c.hit -= dt;
      if (c.x < -120 || (c.mini && c.x > W + 80)) {
        c.dead = true;
        if (c.bomber) { // it got past you
          f.escaped++; sfx.hurt(); burst('text', 90, c.y, 1, `BOMBER THROUGH! ${f.escaped}/${BOMBERS_ALLOWED}`);
          if (f.escaped > BOMBERS_ALLOWED) { failMission('Too many bombers got through'); return; }
          say('dad', pick(L_MISSION.through), { life: 2 });
        }
      }
    }
    const bossDown = f.carrots.some((c) => c.big && c.dead && c.hp <= 0);
    f.carrots = f.carrots.filter((c) => !c.dead);
    if (bossDown) { // level cleared: the stars, a heart back, then the next level
      f.seeds = [];
      const bonusLife = f.lives < 5;
      if (bonusLife) f.lives++;
      const { n, got } = missionStars(f), M = MISSIONS[f.mission];
      questEvent('mission'); if (got[1]) questEvent('nohit'); if (n === 3) questEvent('stars3');
      f.score += n * 50 * f.level;
      const why = [got[1] ? '' : 'no hits', got[2] ? '' : M.star.toLowerCase()].filter(Boolean);
      f.banner = { text: `${'⭐'.repeat(n)}${'☆'.repeat(3 - n)}  MISSION COMPLETE!`, sub: (bonusLife ? '❤️ +1   ' : '') + `+${n * 50 * f.level} star bonus   ·   🌰 ${acornCount(f.level)}/3` + (why.length ? `   ·   next time: ${why.join(', ')}` : ''), t: 3.6 };
      dad.star = 1.4; sfx.win(); if (n === 3) sfx.fanfare();
      say('dad', n === 3 ? pick(L_MISSION.allStars) : pick(L_MISSION.stars).replace('{n}', n), { life: 3 });
      f.nextLevelT = 3.8;
    }
    if (f.nextLevelT > 0) { f.nextLevelT -= dt; if (f.nextLevelT <= 0) { f.nextLevelT = 0; startLevel(f.level + 1); } } // back to exactly 0: a leftover below zero kept the golden carrot away from level 2 on
    else if (f.retryT > 0) { f.retryT -= dt; if (f.retryT <= 0) { f.retryT = 0; startLevel(f.level); } }
    else if (!f.carrots.some((c) => !c.golden && !c.mini) && !f.banner && !(f.stormT > 0) && !toysPending(f)) {
      if (f.waveLive) { f.waveLive = false; f.passed++; } // that wave is passed
      f.waveT -= dt;
      if (f.waveT <= 0 && f.wave < f.waves.length) { spawnWave(f.wave++); f.waveLive = true; f.waveT = 1.6; rollGold(f); }
    }
    f.lineT -= dt;
    if (f.lineT <= 0 && !bubbles.get('dad') && f.wave > 0) { f.lineT = rand(6, 9); say('dad', pick(L.plane.battle), { life: 2 }); }
    updateHud();
  }
  function updateHud() {
    const f = flight, boss = f.carrots.find((c) => c.big);
    if (feltUi) { // the felt look: rounded letters and real bars
      hud2().innerHTML = `Level ${f.level} · ${(MISSIONS[f.mission] || MISSIONS.assault).name}   Score ${String(Math.max(0, f.score)).padStart(6, '0')}   ${'❤️'.repeat(Math.max(0, f.lives))}   Wave ${Math.min(f.wave, f.waves.length)}/${f.waves.length}` +
        `\n${missionLine(f)}` +
        (boss ? `\n${BOSS_NAMES[boss.look] || 'Boss'} <span class="bar"><i style="width:${Math.max(0, Math.round(boss.hp / boss.max * 100))}%"></i></span>` : '') +
        (f.mg > 0 ? `\n🔫 Machine gun <span class="bar mg"><i style="width:${Math.round(Math.min(10, f.mg) * 10)}%"></i></span> ${Math.ceil(f.mg)}s` : '') +
        `\n<span class="tip">Move the mouse to steer · click or hold to shoot · right-click or Space to barrel roll · Esc or P to pause</span>`;
      return;
    }
    hud2().innerHTML = `LEVEL ${f.level} · ${(MISSIONS[f.mission] || MISSIONS.assault).name.toUpperCase()}   SCORE ${String(Math.max(0, f.score)).padStart(6, '0')}   ${'❤️'.repeat(Math.max(0, f.lives))}   WAVE ${Math.min(f.wave, f.waves.length)}/${f.waves.length}` +
      `\n${missionLine(f)}` +
      (boss ? `\nBOSS ${'█'.repeat(Math.ceil(boss.hp / boss.max * 20))}${'░'.repeat(20 - Math.ceil(boss.hp / boss.max * 20))}` : '') +
      (f.mg > 0 ? `\n<span style="color:#ff5a3c">🔫 MACHINE GUN ${'▮'.repeat(Math.ceil(f.mg))}${'▯'.repeat(10 - Math.ceil(f.mg))} ${Math.ceil(f.mg)}s</span>` : '') +
      `\n<span style="font-size:9px;letter-spacing:1px">MOVE THE MOUSE TO STEER · CLICK OR HOLD TO SHOOT · RIGHT-CLICK OR SPACE TO ROLL · ESC OR P TO PAUSE</span>`;
  }

  // ----- game flow: start, pause, save, game over, scoreboard -----
  function startBattle(fresh) {
    const f = flight;
    setPhase('battle');
    if (!f.cover.length) spawnCover();
    f.bullets = []; f.seeds = []; f.carrots = []; f.firing = false; f.inv = 0; f.nextLevelT = 0; f.lineT = 8; f.mg = 0; f.goldT = rand(2, 4); f.goldDue = 0; f.goldMiss = 0; f.shield = 0; f.roll = 0; f.rollCd = 0;
    const sv = fresh ? null : f.resume;
    f.score = sv ? sv.score : 0; f.lives = sv ? sv.lives : 3; f.splat = 0;
    f.resume = null;
    if (sv) { saveGame(null); say('dad', `Welcome back, Captain! Continuing Level ${sv.level} ✈️`, { life: 3 }); }
    startLevel(sv ? sv.level : 1);
    stopBattleMusic(0); startBattleMusic(f);
    hud2().style.display = 'block'; pauseBtn().textContent = '⏸ Pause'; pauseBtn().style.display = 'block';
    api.focus(); refreshIgnore();
  }
  // ✈️ your own battle song (⚙️ Settings → 🎵 Music & family): loops while you fight, pauses with the game
  const battle = { key: null, buf: null, src: null, gain: null, startAt: 0, offset: 0 };
  async function startBattleMusic(f) {
    if (!cfg.sound || !cfg.battleMusic) return;
    try {
      actx = actx || new AudioContext();
      if (actx.state === 'suspended') actx.resume();
      if (battle.key !== cfg.battleMusic) {
        const bytes = await api.battleMusic();
        if (!bytes) return;
        const ab = bytes.buffer ? bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) : bytes;
        battle.buf = await actx.decodeAudioData(ab); battle.key = cfg.battleMusic;
      }
      if (flight !== f || !f || f.phase !== 'battle' || battle.src) return; // the battle ended while it loaded
      battle.offset = 0;
      if (!f.paused) playBattleFrom(0);
    } catch (e) { try { api.logError('battle song: ' + (e && e.message)); } catch {} }
  }
  function playBattleFrom(off) {
    if (!battle.buf || !actx) return;
    const src = actx.createBufferSource(), g = actx.createGain();
    src.buffer = battle.buf; src.loop = true; src.connect(g).connect(actx.destination);
    const n = actx.currentTime;
    g.gain.setValueAtTime(0.0001, n); g.gain.linearRampToValueAtTime(0.55, n + 0.6); // under Timmy's voice and the zaps
    src.start(n, off % battle.buf.duration);
    battle.src = src; battle.gain = g; battle.startAt = n - off;
  }
  function fadeOutBattle(sec) {
    const { src, gain } = battle; battle.src = null; battle.gain = null;
    if (!src) return;
    try {
      const n = actx.currentTime;
      gain.gain.cancelScheduledValues(n); gain.gain.setValueAtTime(gain.gain.value, n); gain.gain.linearRampToValueAtTime(0.0001, n + Math.max(0.05, sec));
      setTimeout(() => { try { src.stop(); } catch {} }, Math.max(0.05, sec) * 1000 + 100);
    } catch { try { src.stop(); } catch {} }
  }
  function pauseBattleMusic() { if (!battle.src) return; battle.offset = (actx.currentTime - battle.startAt) % battle.buf.duration; fadeOutBattle(0.15); }
  function resumeBattleMusic() { if (!battle.src && battle.buf && cfg.sound && cfg.battleMusic && battle.key === cfg.battleMusic && flight && flight.phase === 'battle') playBattleFrom(battle.offset); }
  function stopBattleMusic(sec) { battle.offset = 0; fadeOutBattle(sec || 0); }
  function pauseBtn() {
    let b = document.getElementById('pauseBtn');
    if (!b) {
      b = document.createElement('button'); b.id = 'pauseBtn'; b.textContent = '⏸ Pause';
      b.onclick = (e) => { e.stopPropagation(); if (meadow) leaveMeadow(); else if (dive) surfaceDive(); else togglePause(); };
      document.body.appendChild(b);
    }
    return b;
  }
  function showPanel(html, buttons, cls) {
    hidePanel();
    const el = document.createElement('div'); el.id = 'gamePanel'; if (cls) el.className = cls;
    el.innerHTML = html;
    const row = document.createElement('div'); row.className = 'panelBtns';
    for (const [label, fn] of buttons) { const b = document.createElement('button'); b.textContent = label; b.onclick = (e) => { e.stopPropagation(); fn(); }; row.appendChild(b); }
    el.appendChild(row); document.body.appendChild(el);
    flight.panel = el; flight.firing = false;
  }
  function hidePanel() { const el = document.getElementById('gamePanel'); if (el) el.remove(); if (flight) flight.panel = null; }
  function togglePause() {
    const f = flight; if (!f || f.phase !== 'battle') return;
    if (f.panel && !f.paused) return; // the scoreboard is up
    if (f.paused) { f.paused = false; hidePanel(); resumeBattleMusic(); return; }
    f.paused = true; f.firing = false; pauseBattleMusic();
    const M = MISSIONS[f.mission] || MISSIONS.assault;
    showPanel(`<h2>⏸ PAUSED</h2><p>Level ${f.level}: ${M.icon} ${M.name} · ${Math.max(0, f.score)} points · ${'❤️'.repeat(f.lives)}</p><p>${M.goal}<br>⭐ Finish it · ⭐ Take no hits · ⭐ ${M.star}</p>`, [
      ['▶️ Resume', () => { f.paused = false; hidePanel(); resumeBattleMusic(); }],
      ['💾 Save & play later', () => {
        saveGame({ level: f.level, score: Math.max(0, f.score), lives: f.lives, date: new Date().toISOString() });
        f.paused = false; hidePanel();
        leaveBattle(); say('dad', `Saved! We'll continue Level ${f.level} another time ✈️`, { life: 4 });
      }],
      ['🏁 End game', () => { f.paused = false; finishGame('end'); }]
    ]);
  }
  function saveGame(sv) { st.flightSave = sv; api.setState({ flightSave: sv }); }
  const today = () => new Date().toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' });
  function recordScore(score, level) {
    const list = Array.isArray(st.flightScores) ? st.flightScores.slice() : [];
    const best = list.length ? Math.max(...list.map((e) => e.score)) : 0;
    const entry = { score, level, date: today(), at: Date.now() };
    if (score > 0) list.push(entry);
    list.sort((a, b) => b.score - a.score || a.at - b.at);
    const top = list.slice(0, 10);
    st.flightScores = top; api.setState({ flightScores: top });
    return { top, entry, isRecord: score > 0 && score > best, hadScores: best > 0 };
  }
  function scoreTable(top, entry, isRecord) {
    if (!top.length) return '<p>No scores yet. Splat some carrots!</p>';
    return '<table class="scores">' + top.map((e, i) => {
      const mine = entry && e.at === entry.at;
      return `<tr class="${mine ? (isRecord ? 'record' : 'mine') : ''}"><td>${i + 1}.</td><td>${String(e.score).padStart(6, '0')}</td><td>LV ${e.level}</td><td>${e.date}</td><td>${mine ? (isRecord ? '🏆 NEW RECORD!' : '← you') : ''}</td></tr>`;
    }).join('') + '</table>';
  }
  function finishGame(why) {
    const f = flight; if (!f) return;
    f.firing = false; f.carrots = []; f.seeds = []; f.bullets = []; f.banner = null; f.toys = []; f.esc = null; f.stormT = 0; f.retryT = 0;
    stopBattleMusic(2.5);
    const score = Math.max(0, f.score);
    const { top, entry, isRecord } = recordScore(score, f.level);
    if (isRecord) { sfx.fanfare(); dad.star = 1.4; for (let k = 0; k < 30; k++) particles.push({ kind: 'confetti', color: pick(BALLOON_COLORS), x: W / 2 + rand(-200, 200), y: H * 0.3, vx: rand(-200, 200), vy: rand(-200, 0), life: 2, t: 0 }); }
    const title = why === 'over' ? '💥 GAME OVER' : '🏁 MISSION OVER';
    showPanel(`<h2>${title}</h2><p class="big">${String(score).padStart(6, '0')}</p><p>Level ${f.level} · ${f.splat} carrots splatted · ⭐ ${totalStars()} stars in all</p>${isRecord ? '<p class="newrec">🏆 NEW RECORD! 🏆</p>' : ''}<h3>BEST FLIGHTS</h3>${scoreTable(top, entry, isRecord)}`, [
      ['✈️ Play again', () => { hidePanel(); startBattle(true); }],
      ['🏠 Fly home', () => { hidePanel(); leaveBattle(); }]
    ], isRecord ? 'record' : '');
    say('dad', isRecord ? pick(L.plane.record) : why === 'over' ? pick(L.plane.over) : pick(L.plane.victory).replace('{n}', f.splat).replace('{score}', score), { life: 5 });
  }
  function leaveBattle() { // back to the cruise home: the sky cover fades, the desktop comes back
    const f = flight; if (!f) return;
    f.firing = false; f.carrots = []; f.seeds = []; f.bullets = []; f.banner = null; f.paused = false; f.toys = []; f.esc = null; f.stormT = 0; f.retryT = 0;
    stopBattleMusic(1.5); hidePanel(); hud2().style.display = 'none'; pauseBtn().style.display = 'none';
    setPhase('return');
    api.blur(); refreshIgnore();
  }
  function showScoresBubble() {
    const top = Array.isArray(st.flightScores) ? st.flightScores : [];
    const nA = totalAcorns(), acornLine = nA ? ` 🌰 ${nA} secret acorn${nA === 1 ? '' : 's'} found.` : ' 🌰 Every level hides 3 secret acorns!';
    say('dad', (top.length ? 'My best flights with you ✈️🏆' : 'No flight scores yet! Let\'s fly a mission ✈️') + acornLine, { menu: true, life: 30, custom: (el) => {
      if (top.length) {
        const d = document.createElement('div'); d.className = 'bubbleScores';
        d.innerHTML = scoreTable(top.slice(0, 5), top[0], false).replace('class=""', 'class="best"'); // your best score in gold
        el.appendChild(d);
      }
      const row = document.createElement('div'); row.className = 'btns';
      for (const [label, fn] of [['✈️ Fly a mission', () => { shut('dad'); startFlying(); }], ['Close', () => shut('dad')]]) {
        const btn = document.createElement('button'); btn.textContent = label; btn.onclick = (e) => { e.stopPropagation(); fn(); }; row.appendChild(btn);
      }
      el.appendChild(row);
    } });
  }
  function endFlight() { // interrupted (another game, bedtime...): everything back to normal at once
    if (!flight) return;
    stopBattleMusic(0.4);
    if (flight.phase === 'battle') { hud2().style.display = 'none'; pauseBtn().style.display = 'none'; hidePanel(); api.blur(); }
    flight = null;
    dad.inPlane = false; dad.aviator = false; dad.flying = false; dad.jump = 0; dad.vy = 0; dad.kind = 'stand';
    if (mode === 'flying') mode = 'awake';
    refreshIgnore();
  }
  function drawCloud(c) {
    const f = flight;
    if (felt.clouds.length && c.k !== undefined) { // wool clouds: white over your desktop, lit by the sunset once the sky is up
      const fc = felt.clouds[c.k % felt.clouds.length], h = c.w * fc.img.height / fc.img.width, a = c.a * (c.front ? 0.9 : 0.95);
      ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      ctx.translate(c.x + c.w / 2, c.y + h / 2); if (c.flip) ctx.scale(-1, 1);
      const warm = felt.sky ? f.sky : 0;
      if (warm < 1) { ctx.globalAlpha = a; ctx.drawImage(fc.img, -c.w / 2, -h / 2, c.w, h); }
      if (warm > 0) { ctx.globalAlpha = a * warm; ctx.drawImage(fc.warm, -c.w / 2, -h / 2, c.w, h); }
      ctx.restore(); ctx.imageSmoothingEnabled = false;
      return;
    }
    const over = felt.sky ? 1 - f.sky : 1; // pixel clouds don't belong on the felt sunset
    if (over <= 0) return;
    ctx.globalAlpha = c.a * (c.front ? 0.55 : 0.8) * over;
    ctx.fillStyle = '#ffffff';
    const x = Math.round(c.x / 4) * 4, y = Math.round(c.y / 4) * 4, w = Math.round(c.w / 4) * 4, h = Math.round(c.w * 0.32 / 4) * 4;
    ctx.fillRect(x, y + h * 0.45, w, h * 0.55);
    ctx.fillRect(x + w * 0.12, y + h * 0.2, w * 0.36, h * 0.5);
    ctx.fillRect(x + w * 0.38, y, w * 0.34, h * 0.6);
    ctx.fillRect(x + w * 0.65, y + h * 0.25, w * 0.25, h * 0.4);
    ctx.fillStyle = '#e3ecf7'; ctx.fillRect(x, y + h - 4, w, 4);
    ctx.globalAlpha = 1;
  }
  function drawSkyCover() { // a solid sky with thick cloud banks: hides every icon and folder on the desktop
    const f = flight; if (!f || f.sky <= 0) return;
    ctx.globalAlpha = f.sky;
    if (felt.sky) { // the felt sunset over the clouds, covering the screen; the view drifts very slowly from side to side
      const im = felt.sky, k = Math.max(W / im.width, H / im.height) * 1.06, iw = im.width * k, ih = im.height * k;
      const pan = Math.sin((f.panT || 0) / 11) * Math.min(60, (iw - W) / 2);
      ctx.imageSmoothingEnabled = true; ctx.drawImage(im, (W - iw) / 2 + pan, (H - ih) / 2, iw, ih); ctx.imageSmoothingEnabled = false;
      ctx.globalAlpha = 1; return;
    }
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#5b9ee8'); g.addColorStop(0.6, '#9fcbf5'); g.addColorStop(1, '#d8ecff');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    for (const c of f.cover) {
      const x = Math.round(c.x / 4) * 4, y = Math.round(c.y / 4) * 4, w = Math.round(c.w / 4) * 4, h = Math.round(c.w * 0.3 / 4) * 4;
      ctx.fillStyle = '#f4f9ff'; ctx.fillRect(x, y + h * 0.4, w, h * 0.6); ctx.fillRect(x + w * 0.15, y + h * 0.15, w * 0.4, h * 0.5); ctx.fillRect(x + w * 0.45, y, w * 0.35, h * 0.6);
      ctx.fillStyle = '#dbe9f8'; ctx.fillRect(x, y + h - 6, w, 6);
    }
    ctx.globalAlpha = 1;
  }
  // The felt plane. With Timmy in the cockpit it is the flying picture: its propeller is a layer of its own, so it can
  // spin (you follow the blades while it turns slowly, then they blur into a disc), and its wheel turns while it rolls.
  // Parked and empty (before he jumps in, after he hops out) it is the empty plane's picture.
  function drawFeltPlane(pl, shakeX, alpha) {
    const body = pl.pilot ? felt.plane : felt.art['plane-empty'];
    const w = FELT_PLANE_W, h = w * felt.plane.height / felt.plane.width, bh = w * body.height / body.width, mid = h * 0.47;
    const g = felt.geo || planeGeo({}), prop = felt.art['plane-prop'], wheel = felt.art['plane-wheel'];
    // A turn is not the flat picture squeezed thin (that looks like paper). The plane banks into it: it swings towards
    // you, a little bigger and nose up, and is never drawn thinner than a third. With turn pictures in the art pack
    // (plane-34 and plane-front: the same plane seen three-quarter on and head on) those are shown on the way round.
    const sgn = pl.face < 0 ? -1 : 1, af = Math.abs(pl.face), turn = pl.pilot ? clamp(1 - af, 0, 1) : 0;
    const p34 = pl.pilot && felt.art['plane-34'], pfront = pl.pilot && felt.art['plane-front'];
    ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.translate(pl.x + shakeX, GROUND - pl.alt - planeBob(pl) + Math.sin(turn * Math.PI) * -10);
    // the pictures dissolve into each other on the way round (side, three-quarter, head on), never a hard swap
    const sstep = (a0, a1, v) => { const k = clamp((v - a0) / (a1 - a0), 0, 1); return k * k * (3 - 2 * k); };
    const wSide = p34 && pfront ? sstep(0.74, 0.84, af) : 1;
    if (wSide < 0.999) {
      const wFront = (1 - sstep(0.26, 0.38, af)) * (1 - wSide), w34 = 1 - wSide - wFront, grow = 1 + 0.1 * turn;
      ctx.save(); ctx.scale(sgn * grow, grow); ctx.translate(0, -mid); ctx.rotate(-pl.tilt - 0.12 * turn); ctx.translate(0, mid);
      const draw = (im, a) => { if (a < 0.01) return; const ih = h * 1.02, iw = ih * im.width / im.height; ctx.globalAlpha = alpha * a; ctx.drawImage(im, -iw / 2, -ih, iw, ih); };
      const big = w34 >= wFront ? [p34, pfront, wFront] : [pfront, p34, w34];
      draw(big[0], 1 - wSide); draw(big[1], big[2] / Math.max(0.01, 1 - wSide) * (1 - wSide));
      if (pfront && wFront > 0.05 && (pl.rpm || 0) > 0.2) { // head on, a spinning propeller is a pale disc
        const ih = h * 1.02, iw = ih * pfront.width / pfront.height; ctx.globalAlpha = alpha * wFront * 0.2; ctx.fillStyle = '#f3e7cf';
        ctx.beginPath(); ctx.ellipse(0, -ih * 0.4, iw * 0.17, ih * 0.36, 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
      if (wSide < 0.01) { ctx.restore(); ctx.imageSmoothingEnabled = false; return; }
      alpha *= wSide;
    }
    const grow = 1 + 0.12 * Math.sin(turn * Math.PI / 2);
    ctx.scale(sgn * Math.max(0.34, af) * grow, grow);
    ctx.translate(0, -mid); ctx.rotate(-pl.tilt - 0.3 * Math.sin(turn * Math.PI / 2)); ctx.translate(0, mid); // it pitches around the middle of its body
    ctx.globalAlpha = alpha;
    ctx.drawImage(body, -w / 2, -bh, w, bh);
    if (pl.pilot) {
      if (wheel && Math.abs(pl.wheelV) > 4) { // rolling: the wheel's own layer turns on its axle
        const wx = (g.wheel.x - 0.5) * w, wy = (g.wheel.y - 1) * h;
        ctx.save(); ctx.translate(wx, wy); ctx.rotate(pl.wheelA); ctx.translate(-wx, -wy); ctx.drawImage(wheel, -w / 2, -h, w, h); ctx.restore();
      }
      const hx = (g.hub.x - 0.5) * w, hy = (g.hub.y - 1) * h, r = pl.rpm || 0;
      if (prop) {
        // seen from the side, a turning blade just gets shorter and longer
        const blade = (sy, a) => { ctx.save(); ctx.globalAlpha = alpha * a; ctx.translate(hx, hy); ctx.scale(1, Math.abs(sy) < 0.04 ? 0.04 : sy); ctx.translate(-hx, -hy); ctx.drawImage(prop, -w / 2, -h, w, h); ctx.restore(); };
        const slow = clamp(1 - (r - 0.15) / 0.45, 0, 1), fast = clamp((r - 0.2) / 0.5, 0, 1);
        if (slow > 0.02) blade(Math.cos(pl.propA), slow);
        if (fast > 0.02) {
          const ry = g.hub.ry * h;
          ctx.save(); ctx.translate(hx, hy); ctx.scale(0.17, 1); // the blur: a thin disc of blade colour
          const gr = ctx.createRadialGradient(0, 0, ry * 0.1, 0, 0, ry);
          gr.addColorStop(0, `rgba(222,160,84,${0.5 * fast * alpha})`); gr.addColorStop(0.8, `rgba(222,160,84,${0.3 * fast * alpha})`); gr.addColorStop(1, 'rgba(222,160,84,0)');
          ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, ry, 0, Math.PI * 2); ctx.fill(); ctx.restore();
          for (let i = 0; i < 3; i++) blade(Math.cos(pl.propA + i * 1.047), 0.2 * fast);
        }
      } else if (r > 0.05) { // an older pack: the blades are part of the picture, so only a soft blur goes over them
        ctx.globalAlpha = alpha * r * (0.35 + 0.15 * Math.sin(pl.propA));
        ctx.fillStyle = '#f4ead8';
        ctx.beginPath(); ctx.ellipse(hx, hy, 5, h * 0.36, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore(); ctx.imageSmoothingEnabled = false;
  }
  // Felt carrots fly upright, leaves up, leaning into their dash. Plain ones; sergeants with chevrons, who take two hits
  // and get cross after the first; the big angry boss; the little ones he throws, tumbling; and the golden one, glowing.
  const FELT_PLAIN = ['plain1', 'plain1', 'plain2', 'plain3', 'peek'], FELT_SGT = ['sgt1', 'sgt2', 'sgt-curl'];
  const feltCarrots = () => !!(felt.carrots.plain1 || felt.carrots.plain2);
  // The boss's wardrobe: every picture in the pack called carrot-boss.png or carrot-boss-<something>.png is one look.
  // Each boss takes the next look from a shuffled pile, so none comes twice until all have had their turn.
  const BOSS_NAMES = { 'boss': 'Sergeant Carrot', 'boss-soldier': 'General Moustache', 'boss-muscle': 'Muscle Carrot', 'boss-octopus': 'Captain Octo-Carrot',
    'boss-pirate': 'Blackbeard Carrot', 'boss-viking': 'Carrot the Viking', 'boss-king': 'King Carrot' };
  let bossPile = [], lastBoss = null;
  function nextBossLook() {
    const looks = Object.keys(felt.carrots).filter((k) => k === 'boss' || k.startsWith('boss-'));
    if (!feltCarrots() || !looks.length) return null;
    bossPile = bossPile.filter((k) => looks.includes(k));
    if (!bossPile.length) {
      bossPile = looks.map((k) => [Math.random(), k]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
      if (bossPile.length > 1 && bossPile[bossPile.length - 1] === lastBoss) bossPile.unshift(bossPile.pop()); // never the same one twice in a row
    }
    return (lastBoss = bossPile.pop());
  }
  const bossImg = (c) => { const fc = felt.carrots; return fc[c.look] || fc.boss || fc['sgt-angry']; };
  function feltCarrot(c) {
    if (!feltCarrots()) return false;
    const fc = felt.carrots;
    if (!c.felt) c.felt = c.armored ? pick(FELT_SGT) : pick(c.mini ? ['plain1', 'plain2', 'plain3'] : FELT_PLAIN);
    const img = c.golden ? fc.gold : c.big ? bossImg(c) : (c.bomber && fc.bomber) || (c.armored && c.hp < c.max && fc['sgt-angry']) || fc[c.felt] || fc.plain1 || fc.plain2;
    if (!img) return false; // (a pack without that picture: the pixel one is drawn)
    const now = performance.now() / 1000, ph = c.ph || 0;
    const len = c.golden ? 104 : c.big ? 300 : c.bomber && fc.bomber ? 128 : 92 * (c.mini ? 0.62 : c.bomber ? 1.5 : 1) * img.height / 360, wd = len * img.width / img.height;
    ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.translate(c.x, c.y);
    if (c.golden) { // a warm glow and three twinkling stars circling it
      const gr = ctx.createRadialGradient(0, 4, 6, 0, 4, 76);
      gr.addColorStop(0, `rgba(255,232,140,${0.6 + 0.15 * Math.sin(now * 7)})`); gr.addColorStop(0.45, 'rgba(255,205,80,0.25)'); gr.addColorStop(1, 'rgba(255,205,80,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 4, 76, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fffbe0';
      for (let i = 0; i < 3; i++) {
        const a = now * 2.4 + i * 2.094, x = Math.cos(a) * 42, y = Math.sin(a) * 54 + 4, r = 5.5 + 2.5 * Math.sin(now * 9 + i * 2);
        ctx.beginPath(); ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.quadraticCurveTo(x, y, x, y + r); ctx.quadraticCurveTo(x, y, x - r, y); ctx.quadraticCurveTo(x, y, x, y - r); ctx.fill();
      }
    }
    if (c.hit > 0) ctx.globalAlpha = 0.55;
    ctx.rotate(c.bomber && fc.bomber ? Math.sin(ph * 3) * 0.05 : c.mini ? -ph * 7 : c.big ? -0.05 + Math.sin(ph * 2) * 0.04 : (c.golden ? -0.3 : -0.16) + Math.sin(ph * 5) * 0.07);
    ctx.drawImage(img, -wd / 2, -len / 2, wd, len);
    ctx.restore(); ctx.imageSmoothingEnabled = false;
    return true;
  }
  // How big a carrot is to hit. Shots catch all of it (bx, by around its middle); the plane only bumps into its body
  // (px, py around a point oy below its middle; both already include the plane's own size).
  function carrotBox(c) {
    if (!feltCarrots() || (c.golden && !felt.carrots.gold))
      return { bx: c.big ? 70 : c.mini ? 18 : 26, by: c.big ? 55 : c.mini ? 14 : 20, px: c.big ? 120 : c.mini ? 60 : 70, py: c.big ? 60 : c.mini ? 28 : 35, oy: 0 };
    const pw = feltPlaneOn() ? 92 : 56, ph = feltPlaneOn() ? 24 : 20, sc = c.big ? 3.2 : c.bomber ? 1.5 : 1;
    if (c.mini) return { bx: 20, by: 22, px: pw + 10, py: ph + 14, oy: 0 };
    if (c.bomber && felt.carrots.bomber) return { bx: 64, by: 50, px: pw + 50, py: ph + 42, oy: 0 }; // the felt bomber: a wide carrot with a sack of seeds
    const bi = c.big && bossImg(c), wide = bi ? 300 * bi.width / bi.height * 0.42 : 0; // a boss in a wide costume (big arms, a hat, tentacles) is hit all over it
    return { bx: Math.max(16 * sc + 8, wide), by: 46 * sc, px: pw + 11 * sc, py: ph + 22 * sc, oy: 17 * sc };
  }
  function drawFlightBack() { if (!flight) return; drawSkyCover(); for (const c of flight.clouds) if (!c.front) drawCloud(c); }
  function drawFlightFront() {
    if (!flight) return;
    const f = flight, pl = f.plane;
    const shakeX = pl.shake > 0 ? Math.round(Math.sin(performance.now() / 20) * 4) : 0;
    const ghost = f.inv > 0 && Math.floor(f.inv * 10) % 2; // blinks while invincible after a hit
    if (pl.alt < 5) shadow(pl.x, planeW() * 0.62, 0);
    if (f.phase === 'battle') { drawMission(f); drawAcorns(f); }
    // a barrel roll: the plane spins round its own length
    const rollK = f.phase === 'battle' && f.roll > 0 ? Math.cos((1 - f.roll / 0.55) * Math.PI * 2) : 1, pcy = planeCenterY();
    if (rollK !== 1) { ctx.save(); ctx.translate(0, pcy); ctx.scale(1, Math.sign(rollK) * Math.max(0.08, Math.abs(rollK))); ctx.translate(0, -pcy); }
    if (feltPlaneOn()) drawFeltPlane(pl, shakeX, ghost ? 0.35 : 1);
    else if (!ghost)
      blit(planeOff, planeG, drawPlane, { frame: pl.frame, spin: pl.spin, gear: pl.gear, pilot: pl.pilot, happy: f.phase === 'cruise' }, pl.x + shakeX, PLANE.w, PLANE.h, pl.alt, pl.dir);
    if (rollK !== 1) ctx.restore();
    if (f.phase === 'battle' && f.shield) { // the shield: a soft bubble round the plane
      const r = planeW() * 0.56, now = performance.now() / 1000;
      ctx.save(); ctx.globalAlpha = 0.5 + 0.15 * Math.sin(now * 5);
      const g = ctx.createRadialGradient(pl.x, pcy, r * 0.6, pl.x, pcy, r);
      g.addColorStop(0, 'rgba(140,210,255,0)'); g.addColorStop(0.85, 'rgba(140,210,255,0.35)'); g.addColorStop(1, 'rgba(230,248,255,0.9)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(pl.x, pcy, r, r * 0.6, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    for (const c of f.carrots) {
      if (feltCarrot(c)) continue;
      const sc = c.big ? 3.2 : c.mini ? 0.62 : c.bomber ? 1.5 : 1, w = CAR.w * sc, h = CAR.h * sc;
      if (c.hit > 0) ctx.globalAlpha = 0.5;
      blit(carOff, carG, drawEnemyCarrot, c, c.x, w, h, GROUND - (c.y + h / 2), 1);
      ctx.globalAlpha = 1;
    }
    if (feltCarrots()) { // soft wool shots to go with the felt: green peas from the carrots, cream balls from the plane (orange with the machine gun)
      const ball = (x, y, r, edge, core) => { ctx.fillStyle = edge; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = core; ctx.beginPath(); ctx.arc(x - r * 0.2, y - r * 0.25, r * 0.6, 0, Math.PI * 2); ctx.fill(); };
      for (const sd of f.seeds) { ctx.fillStyle = 'rgba(255,250,235,0.85)'; ctx.beginPath(); ctx.arc(sd.x, sd.y, 9.5, 0, Math.PI * 2); ctx.fill(); ball(sd.x, sd.y, 8, '#2f6a22', '#9fdc62'); } // a pale rim, so you see them coming over any sky
      for (const b of f.bullets) {
        ctx.globalAlpha = 0.4; ctx.fillStyle = b.hot ? '#ff8a3d' : '#fff1cf';
        ctx.beginPath(); ctx.ellipse(b.x - 11, b.y, 11, 3.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
        ball(b.x, b.y, 5.5, b.hot ? '#dc3f17' : '#e6c285', b.hot ? '#ffb86e' : '#fffaf0');
      }
    } else {
      for (const sd of f.seeds) { ctx.fillStyle = '#5a3418'; ctx.fillRect(Math.round(sd.x) - 4, Math.round(sd.y) - 4, 8, 8); ctx.fillStyle = '#a8703c'; ctx.fillRect(Math.round(sd.x) - 2, Math.round(sd.y) - 3, 3, 3); }
      for (const b of f.bullets) { ctx.fillStyle = b.hot ? '#ff3b1f' : '#ffd23f'; ctx.fillRect(Math.round(b.x), Math.round(b.y) - 2, b.hot ? 18 : 14, 4); ctx.fillStyle = '#fff3b0'; ctx.fillRect(Math.round(b.x) + (b.hot ? 14 : 10), Math.round(b.y) - 1, 4, 2); }
    }
    for (const c of f.clouds) if (c.front) drawCloud(c);
    if (f.banner && !f.panel) { // big LEVEL banner in the middle of the screen (hidden under the pause box)
      const a = Math.min(1, f.banner.t * 2);
      ctx.globalAlpha = a; ctx.textAlign = 'center';
      if (feltUi) {
        softText(f.banner.text, W / 2, H * 0.38, roundFont(60), '#ffd66b', 11);
        if (f.banner.sub) softText(f.banner.sub, W / 2, H * 0.38 + 42, roundFont(22, 500), '#fff8ec', 6);
      } else {
      ctx.font = 'bold 54px ui-monospace, Menlo, monospace'; ctx.lineWidth = 8; ctx.strokeStyle = '#2b1b17'; ctx.fillStyle = '#ffd23f';
      ctx.strokeText(f.banner.text, W / 2, H * 0.38); ctx.fillText(f.banner.text, W / 2, H * 0.38);
      }
      if (f.banner.sub && !feltUi) { ctx.font = 'bold 20px ui-monospace, Menlo, monospace'; ctx.lineWidth = 5; ctx.fillStyle = '#ffffff'; ctx.strokeText(f.banner.sub, W / 2, H * 0.38 + 40); ctx.fillText(f.banner.sub, W / 2, H * 0.38 + 40); }
      ctx.textAlign = 'start'; ctx.globalAlpha = 1;
    }
  }

  // ---------- Chili Pepper visits 🐰💕 ----------
  // When you miss her: she hops in, blows you a kiss, gives you a big hug, and hops home.
  let wife = null, hugGlow = 0;
  // Felt Chili Pepper hops like a bunny: a quick crouch and push off the ground, then she sails through the air.
  // Where she is in a hop comes from the ground she has covered, counted back from her spot when she arrives,
  // so her last hop lands exactly on it.
  const HOP = { len: 62, push: 0.12, up: 26 };
  const feltBunny = () => feltReady() && !!felt.art['bunny-side'];
  function bunnyHop(w) {
    const d = w.phase === 'leave' ? Math.abs(w.x - (w.hopFrom ?? w.x)) : -Math.max(0, Math.abs((w.target ?? w.x) - w.x) - 3);
    const u = ((d / HOP.len) % 1 + 1) % 1;
    if (u < HOP.push) { const k = Math.sin(u / HOP.push * Math.PI); return { air: false, up: 0, lean: 0.05 * k, sx: 1 + 0.07 * k, sy: 1 - 0.1 * k }; }
    const v = (u - HOP.push) / (1 - HOP.push), k = Math.cos(v * Math.PI); // leaning forward as she leaves the ground, back a little as she comes down
    return { air: true, up: Math.sin(v * Math.PI) * HOP.up, lean: 0.03 + 0.1 * k, sx: 1 - 0.03 * Math.abs(k), sy: 1 + 0.06 * Math.abs(k) };
  }
  function startWifeVisit() {
    if (wife) { say('wife', pick(L.wife.poke)); return; }
    if (mode === 'sleep' || mode === 'nap') wakeUp('quiet');
    endGame(true); endVisit(true); endFlight(); endDive(); endMeadow(); closeMenus();
    if (mode === 'eating' || mode === 'coffee') { mode = 'awake'; dad.coffee = 0; dad.carrotBites = null; }
    scene++;
    const fromLeft = dad.x > W / 2;
    let spot = mouse.inside ? mouse.x : W / 2;
    if (Math.abs(spot - dad.x) < 170) spot = dad.x + (fromLeft ? -190 : 190);
    wife = { x: fromLeft ? -50 : W + 50, jump: 0, vy: 0, dir: fromLeft ? 1 : -1, kind: 'walk', target: clamp(spot, 60, W - 60), speed: 85, blush: 0,
      frame: 0, ft: 0, eyes: 'open', blink: false, mouth: false, wag: 0, breath: false, phase: 'arrive', t: 0, fromLeft };
    dad.target = null; dad.dir = fromLeft ? -1 : 1; dad.eyes = 'happy';
    say('dad', pick(L.wife.dadHello), { life: 3 });
  }
  function updateWife(dt) {
    if (hugGlow > 0) hugGlow -= dt;
    if (!wife) return;
    const w = wife; w.t += dt;
    if (w.blush > 0) w.blush -= dt;
    if (w.phase === 'arrive' && w.target === null) {
      w.phase = 'greet'; w.t = 0; w.dir = Math.sign(dad.x - w.x) || 1; // face Timmy w.kind = 'stand';
      say('wife', pick(L.wife.arrive)); burst('heart', w.x, GROUND - BUN.h, 2);
    } else if (w.phase === 'greet' && w.t > 2.6) {
      w.phase = 'kiss'; w.t = 0; w.kind = 'kiss'; sfx.kiss();
      say('wife', pick(L.wife.kiss));
      const side = w.x < W / 2 ? 1 : -1; // the kiss flies out sideways, clear of her bubble
      particles.push({ kind: 'lips', x: w.x + side * 60, y: GROUND - BUN.h + 30, vx: side * 150, vy: -35, life: 2.6, t: 0 });
      later(() => { dad.vy = 180; say('dad', pick(L.wife.dadAww), { life: 2.5 }); }, 1300);
    } else if (w.phase === 'kiss' && w.t > 2.8) {
      w.phase = 'hug'; w.t = 0; w.kind = 'hug'; hugGlow = 3.2;
      say('wife', pick(L.wife.hug)); sfx.win();
      for (let k = 0; k < 14; k++) burst('heart', rand(40, W - 40), GROUND - rand(20, 160), 1);
    } else if (w.phase === 'hug' && w.t > 3.4) {
      w.phase = 'bye'; w.t = 0; w.kind = 'stand';
      say('wife', pick(L.wife.bye));
    } else if (w.phase === 'bye' && w.t > 2.4) {
      w.phase = 'leave'; w.t = 0; w.speed = 95; w.target = w.fromLeft ? -90 : W + 90; w.hopFrom = w.x;
      later(() => say('dad', pick(L.wife.dadAfter), { life: 4 }), 1500);
    } else if (w.phase === 'leave' && (w.x < -70 || w.x > W + 70 || w.t > 16)) { shut('wife'); wife = null; }
    if (w.phase === 'leave' || w.phase === 'arrive') w.kind = 'walk';
    if (w.kind === 'walk') w.speed = !feltBunny() ? (w.phase === 'leave' ? 95 : 85) : bunnyHop(w).air ? 172 : 42;
    // every hop is heard: a soft spring as she leaves the ground
    const inAir = w.kind === 'walk' && bunnyHop(w).air && w.x > -40 && w.x < W + 40;
    if (inAir && !w.wasAir) sfx.hop();
    w.wasAir = inAir;
  }

  // ---------- furniture & party props 🪑🛏️🎈 ----------
  // The chair appears while he has coffee, the bed while he sleeps; toys and balloons while the twins visit.
  const furn = { chair: false, bed: false };
  const props = []; // { type: 'toy', toy, x } | { type: 'balloon', color, x, alt, ph, tie, free, vy }
  const BALLOON_COLORS = ['#ff4d6d', '#ffd23f', '#2ec4b6', '#9b5de5', '#ff8c1a', '#4cc9f0', '#80ed99'];
  const FELT_BALLOON = { '#ff4d6d': 'red', '#ff8c1a': 'red', '#ffd23f': 'red', '#9b5de5': 'purple', '#2ec4b6': 'blue', '#4cc9f0': 'blue', '#80ed99': 'purple' };
  const FELT_TOY = { blocks: 'blocks', bear: 'teddy', duck: 'duck', beachball: 'ball' };
  function poof(x, y) { for (let k = 0; k < 6; k++) particles.push({ kind: 'cloud', x: x + rand(-40, 40), y: y + rand(-20, 10), vx: rand(-20, 20), vy: rand(-25, -5), life: 0.9, t: 0 }); }
  function updateFurniture(dt) {
    const wantChair = mode === 'coffee', wantBed = dad.kind === 'sleep' && !flight;
    if (wantChair !== furn.chair) { furn.chair = wantChair; poof(dad.x, GROUND - 40); if (wantChair) sfx.boing(); }
    if (wantBed !== furn.bed) { furn.bed = wantBed; poof(dad.x, GROUND - 40); }
    const target = furn.chair ? 30 : furn.bed ? 32 : 0;
    if (!carry) { dad.lift += (target - dad.lift) * Math.min(1, dt * 10); if (Math.abs(target - dad.lift) < 0.5) dad.lift = target; }
    // balloons bob on their strings; released ones float away
    for (let i = props.length - 1; i >= 0; i--) {
      const p = props[i];
      if (p.type !== 'balloon') continue;
      p.ph += dt;
      if (p.free) { p.alt += p.vy * dt; p.x += Math.sin(p.ph * 1.5) * 20 * dt; if (p.alt > H + 40) props.splice(i, 1); }
    }
  }
  function setUpParty() {
    props.length = 0;
    const toys = ['blocks', 'bear', 'beachball', 'duck'];
    const spots = [-260, -150, 150, 260].map((o) => clamp(dad.x + o + rand(-25, 25), 50, W - 50));
    toys.forEach((toy, i) => props.push({ type: 'toy', toy, x: spots[i] }));
    poof(dad.x, GROUND - 30);
    // 2-3 balloons tied to the blocks and the bear
    [0, 1].forEach((t) => {
      const anchor = props[t];
      const n = 2 + (t === 0 ? 1 : 0);
      for (let k = 0; k < n; k++) props.push({ type: 'balloon', color: pick(BALLOON_COLORS), x: anchor.x + (k - (n - 1) / 2) * 30, alt: rand(120, 175), ph: rand(0, 6), tie: anchor, free: false, vy: 0 });
    });
  }
  function endParty(now) {
    for (let i = props.length - 1; i >= 0; i--) {
      const p = props[i];
      if (p.type === 'balloon' && !now) { p.free = true; p.vy = rand(60, 95); p.tie = null; }  // they float away into the sky
      else { if (p.type === 'toy') poof(p.x, GROUND - 20); props.splice(i, 1); }
    }
  }
  function balloonAt(x, y) {
    for (let i = props.length - 1; i >= 0; i--) {
      const p = props[i];
      if (p.type !== 'balloon') continue;
      const bx = p.x + Math.sin(p.ph * 1.3) * 4, by = GROUND - p.alt - BAL.h / 2 + Math.sin(p.ph * 2) * 4;
      if (Math.hypot(bx - x, by - y) < 20) return i;
    }
    return -1;
  }
  function popBalloon(i) {
    const p = props[i]; props.splice(i, 1);
    const y = GROUND - p.alt - BAL.h / 2;
    sfx.pop();
    burst('text', p.x, y, 1, 'POP!');
    for (let k = 0; k < 10; k++) particles.push({ kind: 'confetti', color: pick(BALLOON_COLORS), x: p.x, y, vx: rand(-90, 90), vy: rand(-80, 20), life: 1.2, t: 0 });
    if (kits.length) { const k = pick(kits); k.vy = 220; say(k.twin, pick(['Pop! Hehehe!', 'Again! Again!', 'Boom! 🎈', 'Daddy, it went POP!']), { force: true }); }
  }
  function drawFurnitureBack() {
    const fa = feltReady() ? felt.art : {};
    if (furn.bed && fa['prop-bed'] && fa['timmy-sleep']) drawFeltArt(fa['prop-bed'], dad.x, 92, 0, -dad.dir, 0, 3);
    else if (furn.bed) blit(bedOff, bedG, (g) => drawBedBack(g), {}, dad.x - 29 * dad.dir, BED.w, BED.h, 0, -dad.dir);
    if (furn.chair && fa['prop-chair'] && fa['timmy-sit']) drawFeltArt(fa['prop-chair'], dad.x - dad.dir * 14, 104, 0, -dad.dir, 0, 3);
    else if (furn.chair) blit(chairOff, chairG, (g) => drawChair(g), {}, dad.x - dad.dir * 4, CHAIR.w, CHAIR.h, 0, 1);
    for (const p of props) if (p.type === 'toy' && fa['prop-' + FELT_TOY[p.toy]]) { shadow(p.x, 46, 0); drawFeltArt(fa['prop-' + FELT_TOY[p.toy]], p.x, p.toy === 'beachball' ? 40 : p.toy === 'blocks' ? 50 : 54, 0, 1, 0, 2); }
      else if (p.type === 'toy') { shadow(p.x, TOY.w * 0.6, 0); blit(toyOff, toyG, (g, q) => drawToy(g, q.toy), p, p.x, TOY.w, TOY.h, 0, 1); }
  }
  function drawFurnitureFront() {
    if (furn.bed && !(feltReady() && felt.art['prop-bed'] && felt.art['timmy-sleep'])) blit(bedOff, bedG, (g) => drawBedFront(g), {}, dad.x - 29 * dad.dir, BED.w, BED.h, 0, -dad.dir);
    for (const p of props) {
      if (p.type !== 'balloon') continue;
      const bx = Math.round(p.x + Math.sin(p.ph * 1.3) * 4), top = GROUND - p.alt - BAL.h + Math.round(Math.sin(p.ph * 2) * 4);
      if (p.tie) { // string down to the toy it's tied to
        ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2; ctx.beginPath();
        ctx.moveTo(bx, top + BAL.h); ctx.quadraticCurveTo(bx + Math.sin(p.ph) * 10, (top + BAL.h + GROUND - 30) / 2, p.tie.x, GROUND - 30); ctx.stroke();
      }
      const fb = feltReady() && felt.art['prop-balloon-' + (FELT_BALLOON[p.color] || 'red')];
      if (fb) { ctx.imageSmoothingEnabled = true; const bw = BAL.h * 1.15 * fb.width / fb.height; ctx.drawImage(fb, bx - bw / 2, top - BAL.h * 0.15, bw, BAL.h * 1.15); ctx.imageSmoothingEnabled = false; }
      else blit(balOff, balG, (g, q) => drawBalloon(g, q.color), p, bx, BAL.w, BAL.h, GROUND - top - BAL.h, 1);
    }
  }

  // ---------- morning coffee ☕ ----------
  function drinkCoffee() {
    if (mode !== 'awake') return;
    mode = 'coffee'; dad.target = null; dad.kind = 'sit'; dad.coffee = 1; dad.eyes = 'closed';
    say('dad', pick(L.coffeeStart), { life: 3 });
    const steam = setInterval(() => { if (!dad.coffee) return clearInterval(steam); burst('steam', dad.x + dad.dir * (dad.coffee === 2 ? 38 : 32), GROUND - DAD.h + (dad.coffee === 2 ? 30 : 45), 1); }, 450);
    const sip = (n) => {
      dad.coffee = 2; dad.eyes = 'closed'; sfx.slurp();
      burst('text', dad.x + dad.dir * 30, GROUND - DAD.h - 4, 1, 'SLURP');
      later(() => { dad.coffee = 1; dad.eyes = n < 3 ? 'open' : 'happy'; }, 1100);
    };
    later(() => sip(1), 2200);
    later(() => sip(2), 4400);
    later(() => sip(3), 6600);
    whenQuiet(() => {
      if (mode !== 'coffee') return;                        // something else took over (and tidied up)
      dad.coffee = 0; mode = 'awake'; dad.kind = 'stand'; dad.eyes = 'open';
      dad.vy = 280; dad.star = 1.4; sfx.coin();
      burst('text', dad.x, GROUND - DAD.h - 10, 1, '+100 AWAKE');
      say('dad', pick(L.coffeeDone) + ' ' + pick(L.morning));
      later(async () => {
        const d = await api.assistantGet(); const open = d.tasks.filter((t) => !t.done);
        const today = d.reminders.filter((r) => !r.fired && new Date(r.at).toDateString() === new Date().toDateString());
        if (!open.length && !today.length) return;
        const bits = [];
        if (open.length) bits.push(`${open.length} thing${open.length > 1 ? 's' : ''} on your list: ${open.slice(0, 3).map((t) => t.text).join(', ')}${open.length > 3 ? '…' : ''}`);
        if (today.length) bits.push(`${today.length} reminder${today.length > 1 ? 's' : ''} today`);
        say('dad', `📋 Today: ${bits.join(', and ')}. Let's do this!`, { life: 30, buttons: [['📋 Open my list', () => openMainMenu('tasks')], ['👍 Got it', () => shut('dad')]] });
      }, 6500);
    }, 8600);
  }

  // ---------- snack time 🥕 ----------
  function eatCarrot(fromYou) {
    if (mode === 'sleep' || mode === 'nap') wakeUp('quiet');
    if (mode !== 'awake') { if (fromYou) say('dad', "Ooh, a carrot! I'll eat it right after this. 🥕"); return; }
    if (fromYou) questEvent('feed');
    scene++;
    mode = 'eating'; dad.target = null; dad.kind = 'sit'; dad.carrotBites = 0;
    say('dad', fromYou ? pick(L.carrotGift) : pick(L.carrotSelf), { life: 4 });
    let bites = 0;
    const iv = setInterval(() => {
      if (mode !== 'eating') { clearInterval(iv); dad.carrotBites = null; return; } // a menu or a message doesn't stop him eating
      bites++;
      dad.carrotBites = bites; dad.eyes = bites % 2 ? 'closed' : 'happy';
      sfx.crunch();
      burst('crumb', dad.x + dad.dir * 55, GROUND - DAD.h + 50, 4);
      burst('text', dad.x + dad.dir * 30, GROUND - DAD.h - 4, 1, 'CRUNCH');
      if (bites >= 4) {
        clearInterval(iv);
        dad.carrotBites = null; dad.hunger = 0; mode = 'awake'; dad.kind = 'stand'; dad.eyes = 'happy';
        dad.vy = 240; dad.star = 1.2; sfx.coin();
        burst('heart', dad.x, GROUND - DAD.h, 3);
        say('dad', pick(L.fullTummy));
        setTimeout(() => { if (dad.eyes === 'happy') dad.eyes = 'open'; }, 1500);
      }
    }, 1000);
  }
  function askForCarrot() {
    hungryAsked = Date.now();
    dad.kind = 'sit';
    say('dad', pick(L.hungry), { life: 90, buttons: [['🥕 Give a carrot', () => eatCarrot(true)], ['Later', () => { shut('dad'); say('dad', 'Okay... *tummy rumbles quietly*', { life: 3 }); }]] });
  }

  // ---------- chat ----------
  let chatOpen = false;
  // A real conversation: the box stays open, Timmy answers above it, you answer back.
  // Only Esc closes it.
  function placeChat() {
    const right = dad.x < W - 340; // put the box on whichever side of Timmy has room
    chatBox.style.left = clamp(dad.x + (right ? 235 : -235), 150, W - 150) + 'px';
    chatBox.style.bottom = '10px';
  }
  function openChat(job) {
    if (mode === 'sleep') { say('dad', 'zzz... (it\'s sleepy time — talk tomorrow? 🌙)'); return; }
    chatInput.placeholder = job === 'job' ? 'what should I do? e.g. write an email to…, plan my week…' : 'say something to your fox…';
    if (mode === 'nap') wakeUp('quiet');
    closeMenus();
    scene++;
    chatOpen = true; chatBox.style.display = 'block';
    dad.target = null; if (dad.kind === 'walk') dad.kind = 'stand';
    placeChat();
    if (job === 'job') say('dad', pick(["What's the job, boss? 💼", 'Give me a job, I\'ll get it done! 💼']), { chat: true });
    else if (!bubbles.get('dad')) say('dad', pick(["I'm all ears! 🦊", "What's up, {you}?", "Tell me everything!"]), { chat: true });
    else bubbles.get('dad').chat = true;
    api.focus(); setTimeout(() => chatInput.focus(), 30);
    refreshIgnore();
  }
  function closeChat() {
    chatOpen = false; chatBox.style.display = 'none'; chatInput.value = ''; chatInput.disabled = false;
    const b = bubbles.get('dad'); if (b && b.chat) shut('dad');
    api.blur(); refreshIgnore();
  }
  chatInput.addEventListener('keydown', async (e) => {
    if (e.key === 'Escape') { e.stopPropagation(); return closeChat(); }
    if (e.key !== 'Enter' || chatInput.disabled) return;
    const text = chatInput.value.trim();
    if (!text) return;
    chatInput.value = ''; chatInput.disabled = true; chatInput.placeholder = `${cfg.foxName} is thinking…`;
    const res = await talk(text, { you: text });
    chatInput.disabled = false; chatInput.placeholder = 'say something to your fox…';
    if (chatOpen) { placeChat(); chatInput.focus(); }
    if (res && res.text) say('dad', res.text, { you: text, chat: true });
    else if (!res) {
      if (/miss (my )?(wife|her)|chili/i.test(text)) return startWifeVisit();
      if (/\bfly|wings/i.test(text)) return startFlying();
      if (/danc|disco|boogie|groov/i.test(text)) return startGame('dance');
      if (/\bdiv(e|ing)\b|scuba|snorkel|underwater|\bswim/i.test(text)) return startDive();
      if (/dandelion|\bkite\b|level (2|two)\b/i.test(text)) return startMeadow(2);
      if (/sky chase|picnic|hot.?air balloon|level (3|three)\b/i.test(text)) return startMeadow(3);
      if (/coral cove|toy boat|level (4|four)\b/i.test(text)) return startMeadow(4);
      if (/snowy peak|frosty peak|sled race|sledding|level (5|five)\b/i.test(text)) return startMeadow(5);
      if (/meadow|teddy rescue|level (1|one)\b/i.test(text)) return startMeadow(1);
      if (/adventure|platform|\bjump(ing)? game|run(ning)? game|\blevels?\b/i.test(text)) return startAdventure();
      if (/carrot|hungry|food|eat|snack/i.test(text)) return eatCarrot(true);
      if (/play|game|bored/i.test(text)) return openPlayMenu();
      if (/motivat|lazy|procrastinat|give up|can't do/i.test(text)) return askFor('motivation');
      if (/idea|creative|inspir/i.test(text)) return askFor('creative');
      if (/joke|funny|laugh/i.test(text)) return askFor('joke');
      if (/stress|anxious|calm|overwhelm|panic/i.test(text)) return askFor('calm');
      const kw = L.keyword.find(([re]) => re.test(text));
      if (kw) say('dad', pick(kw[1]), { you: text, chat: true });
      else say('dad', "I'd love to really chat! Add an API key and I'll talk back properly.", { you: text, chat: true, buttons: [['🔑 Add API key', () => { closeChat(); openKeyPrompt(); }]] });
    }
  });

  // ---------- games ----------
  // Disco night lives here. (The plane mission has its own section above.)
  let game = null;
  function endGame(silent) {
    if (!game) return;
    const g = game; game = null;
    if (g.kind === 'dance') endDisco();
    if (mode !== 'sleep' && mode !== 'nap') mode = 'awake';
    dad.speed = 60;
    if (!silent && g.onEnd) g.onEnd();
    refreshIgnore();
  }
  function startGame(kind) {
    if (kind === 'dive') return startDive();
    if (kind !== 'dance') return openPlayMenu(); // the disco is the only game started here
    questEvent('disco');
    if (mode === 'sleep' || mode === 'nap') { wakeUp('quiet'); }
    endGame(true); closeChat(); endVisit(true); endFlight(); endDive(); endMeadow();
    scene++;
    if (mode === 'eating' || mode === 'coffee') mode = 'awake';
    dad.carrotBites = null; dad.coffee = 0;
    dad.kind = 'stand'; dad.eyes = 'open';
    mode = 'dance';
    startDisco();
    game = { kind, t: 120 }; // the dance itself ends the night after its last beat
    say('dad', pick(L.disco.start), { life: 3 });
    game.onEnd = () => say('dad', pick(L.disco.end));
    refreshIgnore();
  }
  const MEADOW_KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'KeyA', 'KeyD', 'KeyW', 'KeyS', 'KeyZ'];
  window.addEventListener('keyup', (e) => { if (meadow) meadow.key(e.code, false); });
  window.addEventListener('blur', () => { if (meadow) for (const k of MEADOW_KEYS) meadow.key(k, false); });
  window.addEventListener('keydown', (e) => {
    if (meadow && !chatOpen && !keyOpen) { if (e.key === 'Escape') return leaveMeadow(); if (MEADOW_KEYS.includes(e.code)) { e.preventDefault(); meadow.key(e.code, true); } return; }
    if (e.key === 'Escape' && dive) return surfaceDive();
    if (dive && !chatOpen && !keyOpen && (e.key === 'm' || e.key === 'M' || e.key === 'Tab')) { e.preventDefault(); return diveMissionSwitch(e.shiftKey ? -1 : 1); }
    if ((e.key === ' ' || e.code === 'Space') && dive && !chatOpen && !keyOpen) { e.preventDefault(); return dive.photo(); }
    if ((e.key === 'Escape' || e.key === 'p' || e.key === 'P') && flight && flight.phase === 'battle') return togglePause();
    if ((e.key === ' ' || e.code === 'Space') && flight && flight.phase === 'battle' && !chatOpen && !keyOpen) { e.preventDefault(); return barrelRoll(); }
    if (e.key === 'Escape' && !game && !chatOpen && !keyOpen) closeMenus();
    if (e.key === 'Escape' && game) endGame();
  });
  function updateGame(dt) {
    if (!game) return;
    game.t -= dt;
    if (discoDance(dt) || game.t <= 0) endGame();
  }


  // ---------- 🎮 a game controller (PS5 DualSense, or any controller with the standard layout) ----------
  // Left stick (or the D-pad) steers: Timmy swims that way, the boat drives that way, the plane flies that way. It moves a
  // pointer of its own a little ahead of him, so the games work exactly as they do with the mouse. Moving the real mouse
  // hands control back to it.
  //   Dive:  ✕ fin kick (in the boat: dive in) · □ or R1 photo · ○ back to the boat (never quits) · Options pause
  //   Plane: ✕ or R2 (hold) shoot · Options pause
  //   Menus and score panels: D-pad / stick to choose · ✕ press · ○ close
  //   Nothing going on: Options opens Timmy's Play menu
  const pad = { on: false, prev: [], sel: 0, navT: 0, firing: false };
  const PB = { X: 0, O: 1, SQ: 2, TRI: 3, L1: 4, R1: 5, L2: 6, R2: 7, CREATE: 8, OPTIONS: 9, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15 };
  function readPad() {
    const all = navigator.getGamepads ? [...navigator.getGamepads()].filter((g) => g && g.connected) : [];
    return all.find((g) => g.mapping === 'standard') || all[0] || null;
  }
  const padButtons = () => {
    const panel = document.getElementById('gamePanel');
    const list = panel ? [...panel.querySelectorAll('button')] : [...document.querySelectorAll('.bubble button')];
    return list.filter((b) => b.offsetParent !== null && !b.disabled);
  };
  function padMark(list) {
    document.querySelectorAll('.padFocus').forEach((b) => b.classList.remove('padFocus'));
    if (!list.length) return; pad.sel = clamp(pad.sel, 0, list.length - 1); list[pad.sel].classList.add('padFocus');
  }
  function updatePad(dt) {
    const g = readPad();
    if (!g) { if (pad.on) { pad.on = false; padMark([]); } return; }
    const held = g.buttons.map((b) => !!(b && (b.pressed || b.value > 0.5))), was = pad.prev;
    const down = (i) => held[i] && !was[i];
    const dz = (v) => (Math.abs(v) < 0.18 ? 0 : (v - Math.sign(v) * 0.18) / 0.82);
    let sx = dz(g.axes[0] || 0), sy = dz(g.axes[1] || 0);
    if (held[PB.LEFT]) sx = -1; if (held[PB.RIGHT]) sx = 1; if (held[PB.UP]) sy = -1; if (held[PB.DOWN]) sy = 1;
    const active = sx || sy || held.some(Boolean);
    pad.prev = held;
    if (active && !pad.on) { pad.on = true; lastUserAct = performance.now(); }
    if (!pad.on) return;
    if (active) lastUserAct = performance.now();
    // menus and panels first: choose with the stick or D-pad, press with ✕
    const list = padButtons(), inBattle = flight && flight.phase === 'battle';
    if (meadow) { meadow.pad(Math.abs(sx) > 0.3 ? sx : (held[PB.RIGHT] ? 1 : 0) - (held[PB.LEFT] ? 1 : 0), !!(held[PB.X] || held[PB.UP]), sy, !!held[PB.X]); /* the plane and the diver also steer up and down */ if (down(PB.OPTIONS)) leaveMeadow(); /* ◯ never quits a level: little hands press it by accident */ return; }
    if (list.length && (!inBattle || flight.panel) && !dive) {
      const key = list.map((b) => b.textContent).join('|');
      if (key !== pad.listKey) { pad.listKey = key; const first = list.findIndex((b) => !b.closest('.tabs')); pad.sel = Math.max(0, first); } // a new menu or panel: start on its first choice, not on the tabs
      pad.navT -= dt;
      const step = Math.abs(sx) > 0.5 || Math.abs(sy) > 0.5 ? (Math.abs(sx) > Math.abs(sy) ? Math.sign(sx) : Math.sign(sy)) : 0;
      if (step && pad.navT <= 0) { pad.sel = (pad.sel + step + list.length) % list.length; pad.navT = 0.22; sfx.tick && sfx.tick(); }
      if (!step) pad.navT = 0;
      padMark(list);
      if (down(PB.X)) { const b = list[pad.sel]; pad.listKey = null; b.click(); }
      else if (down(PB.O)) { if (flight && flight.panel) { if (flight.paused) togglePause(); } else closeMenus(); }
      else if (down(PB.OPTIONS) && inBattle) togglePause();
      return;
    }
    padMark([]); pad.listKey = null;
    if (dive) {
      const k = H / 900, ph = dive.phase;
      if (ph === 'boat') {
        const [bx, sy0] = dive.boatScreen();
        mouse = { x: clamp(bx + sx * 420 * k, 0, W), y: sy0 - 40 * k, inside: true, stillSince: mouse.stillSince };
        if (down(PB.X)) dive.click(mouse.x, mouse.y);
        if (down(PB.R1)) diveMissionSwitch(1); if (down(PB.L1)) diveMissionSwitch(-1);
      } else if (ph === 'swim') {
        const [fx, fy] = dive.foxScreen(), r = 300 * k;
        mouse = { x: clamp(fx + sx * r, 0, W), y: clamp(fy + sy * r, 0, H), inside: true, stillSince: mouse.stillSince };
        if (down(PB.X)) { const l = Math.hypot(sx, sy); dive.click(l > 0.2 ? fx + sx / l * r : fx + (dive.fox.face || 1) * r, l > 0.2 ? fy + sy / l * r : fy); }
        if (down(PB.SQ) || down(PB.R1)) dive.photo();
      }
      if (down(PB.O) && dive.phase === 'swim') surfaceDive(); /* ◯ swims back up to the boat, but never ends the dive */
      if (down(PB.OPTIONS)) pauseBtn().click();
      return;
    }
    if (inBattle) {
      const pl = flight.plane, r = 320 * (H / 900);
      const px = pl.x, py = GROUND - pl.alt - planeMid();
      mouse = { x: clamp(px + sx * r, 0, W), y: clamp(py + sy * r, 0, H), inside: true, stillSince: mouse.stillSince };
      const shoot = held[PB.X] || held[PB.R2];
      if (shoot && !pad.firing && !flight.paused && !flight.panel) { flight.firing = true; flight.fireT = 0; }
      if (!shoot && pad.firing) flight.firing = false;
      pad.firing = shoot;
      if (down(PB.O) || down(PB.L1)) barrelRoll();
      if (down(PB.OPTIONS)) togglePause();
      return;
    }
    if (down(PB.OPTIONS) && !flight && !game && !disco) { pad.sel = 0; openPlayMenu(); }
  }
  window.addEventListener('gamepadconnected', () => { lastUserAct = performance.now(); });

  // ---------- 🤿 the dive ----------
  // The whole screen fills with sea; Timmy swims after the pointer in scuba gear (see dive.js). Esc brings him back up.
  let dive = null, diveHome = 0, diveHudT = 0;
  const FIND_ICONS = { pearl: '🦪', statue: '🦊', chest: '🧰', wreck: '⚓', coins: '🪙', turtle: '🐢', octopus: '🐙', seahorse: '🌊' };
  const ANIMAL_NAMES = { turtle: 'the turtle', shark: 'the shark', manta: 'a manta ray', octopus: 'the octopus', seahorse: 'a seahorse', puffer: 'a puffer fish', jelly: 'a jellyfish', crab: 'a crab', clownfish: 'clownfish', tang: 'a blue tang', angel: 'an angelfish' };
  let diveWait = 0;
  const DIVE_M = { // the dive missions (dive.js runs them)
    photo: { icon: '📸', name: 'Photo safari', goal: 'Photograph the three animals on the list', star: 'every shot a close-up' },
    rings: { icon: '🌀', name: 'Ride the current', goal: 'Swim through the 8 hoops in order: the current carries you', star: 'keep the flow (each hoop within 4.5 s)' },
    clean: { icon: '🌊', name: 'Sea clean-up', goal: 'Pick up the litter and free the little turtle from the net', star: 'no jellyfish zaps' },
    sonar: { icon: '🔊', name: 'Sonar hunt', goal: "Find the family's three lost treasures: follow the pings", star: 'each one found within 40 s' },
    heist: { icon: '🦈', name: 'Shark heist', goal: "Sneak 3 bags of gold out of the shark's chest and back to the boat", star: 'not a scratch' }
  };
  const TREASURE_NAMES = { locket: "Chili Pepper's locket", toyboat: "Sussie's toy boat", bow: "Mimi's hair bow" };
  const diveStars = () => st.diveStars || (st.diveStars = {});
  const starStr = (n) => '⭐'.repeat(n) + '☆'.repeat(3 - n);
  function diveFirstMission() { const order = Dive.MISSIONS; return order.find((k) => (diveStars()[k] || 0) < 3) || order[0]; }
  function diveMissionSwitch(step) { // on the boat: try another mission
    if (!dive || dive.phase !== 'boat') return;
    const order = Dive.MISSIONS, i = order.indexOf(dive.mis.key), k = order[(i + step + order.length) % order.length];
    dive.setMission(k); diveHudT = 0; sfx.boing && sfx.boing();
    say('dad', `${DIVE_M[k].icon} ${DIVE_M[k].name}! ${pick(L.dive.mission.brief[k])}`, { life: 4, force: true });
  }
  function onDiveMission(ev, key, M) {
    const ln = (k) => pick(L.dive.mission[k]);
    if (ev === 'start') say('dad', `${DIVE_M[key].icon} ${DIVE_M[key].name}! ${pick(L.dive.mission.brief[key])}`, { life: 4.5, force: true });
    else if (ev === 'snap') say('dad', `📸 ${ANIMAL_NAMES[key] || key}! ${M.perfect ? ln('perfect') : ln('snap')}`, { life: 2.6, force: true });
    else if (ev === 'miss') say('dad', ln('miss'), { life: 2, force: true });
    if (ev === 'snap') questEvent('photo'); else if (ev === 'ring') questEvent('ring'); else if (ev === 'litter') questEvent('litter'); else if (ev === 'done') questEvent('dive');
    if (ev === 'ring') { if (M.idx === 1) say('dad', ln('ring'), { life: 2.2, force: true }); }
    else if (ev === 'litter') { if (M.chain >= 2) say('dad', ln('streak').replace('{n}', M.chain), { life: 1.8, force: true }); else if (M.n === 1) say('dad', ln('litter'), { life: 2.5, force: true }); }
    else if (ev === 'tangled' || ev === 'freed') say('dad', ln(ev), { life: 3.2, force: true });
    else if (ev === 'treasure') say('dad', pick(L.dive.mission.treasure[key]) + (M.n < M.total ? ' ' + ln('nextTreasure') : ''), { life: 4, force: true });
    else if (ev === 'done') {
      const n = M.stars, best = diveStars()[key] || 0; dad.star = 1.4;
      if (n > best) { diveStars()[key] = n; try { api.setState({ diveStars: diveStars() }); } catch {} }
      const all = Dive.MISSIONS.every((k) => (diveStars()[k] || 0) >= 3);
      const fast = M.t <= Dive.MPAR[key], miss = [fast ? '' : `under ${Dive.MPAR[key]} s`, n - 1 - (fast ? 1 : 0) > 0 ? '' : DIVE_M[key].star].filter(Boolean);
      const heist = key === 'heist' && st.heistBest ? ` 🏆 ${M.t.toFixed(1)} s (best ${st.heistBest.toFixed(1)} s)` : '';
      say('dad', `${starStr(n)} ${ln('done')}${heist}` + (miss.length ? ` Next time: ${miss.join(' and ')}.` : '') + (all ? ' ' + ln('allStars') : ''), { life: 6.5, force: true });
      const order = Dive.MISSIONS, next = order[(order.indexOf(key) + 1) % order.length];
      later(() => { if (dive && dive.mis.key === key && dive.mis.state === 'done') dive.setMission(next); }, 6500);
    }
  }
  function startDive() {
    if (dive || diveWait) return;
    if (mode === 'sleep' || mode === 'nap') wakeUp('quiet');
    endGame(true); endVisit(true); endFlight(); closeMenus(); closeChat();
    if (carry) { carry = null; dad.lift = 0; }
    if (mode === 'eating' || mode === 'coffee') { dad.coffee = 0; dad.carrotBites = null; }
    scene++;
    mode = 'dive'; dad.target = null; dad.kind = 'stand'; dad.eyes = 'open'; diveHome = dad.x;
    const line = (key, life = 3.5) => say('dad', pick(L.dive[key]), { life, force: true });
    poof(dad.x, GROUND - 40); sfx.boing();
    // grow the window to the whole screen first and build the sea once it has: built in the small window, it was scaled up and everything came out huge
    api.setHeight(10000);
    const t0 = performance.now(), want = Math.min((window.screen && window.screen.availHeight) || H, 2000) * 0.85;
    const go = () => {
      if (mode !== 'dive' || dive) { diveWait = 0; return; } // called off while the window was growing (fitWindow shrinks it again)
      if (H < want && performance.now() - t0 < 1200) { requestAnimationFrame(go); return; }
      diveWait = 0; buildDive(line);
    };
    diveWait = 1; go();
  }
  function buildDive(line) {
    dive = Dive.create({
      W: () => W, H: () => H, startX: dad.x,
      foxH: () => (feltDad() ? FELT_H : DAD.h),          // the dive Timmy is the same size as the desktop Timmy
      fullH: () => Math.max(H, (window.screen && window.screen.availHeight) || H), // the height the window grows to
      art: (name) => (feltReady() ? felt.art[name] : null) || null,
      audio: () => { if (!cfg.sound) return null; actx = actx || new AudioContext(); return actx; },
      onFind: (name, n, total) => say('dad', `${pick(L.dive.finds[name])} (${n}/${total})`, { life: 4, force: true }),
      onLowAir: () => line('lowAir'), onEmpty: () => line('empty'), onShark: () => line('shark'), onZap: () => line('zap', 2.2),
      onBoat: () => line('boat', 5), onJump: () => line('jump', 2.5),
      onAboard: (was) => { if (was < 0.97) line('aboard', 3.5); },
      onPhoto: (fresh) => { const log = st.diveLog || (st.diveLog = []), news = fresh.filter((k) => !log.includes(k)); if (news.length) { log.push(...news); try { api.setState({ diveLog: log }); } catch {} } if (dive && dive.mis.key === 'photo' && dive.mis.state === 'on') return; say('dad', fresh.length ? `📸 Got ${fresh.map((k) => ANIMAL_NAMES[k] || k).join(' and ')}!${news.length ? ` 📖 ${pick(L.dive.mission.journal).replace('{n}', log.length).replace('{total}', 11)}` : ''}` : pick(L.dive.photoNone), { life: fresh.length ? 3 : 2, force: true }); },
      onMission: (ev, key, M) => onDiveMission(ev, key, M),
      onRide: () => line('ride', 4),
      onChase: (bags, total) => say('dad', pick(bags ? L.dive.grabAgain : L.dive.grab).replace('{n}', bags + 1).replace('{total}', total), { life: 3.2, force: true }),
      onSpotted: () => line('spotted', 3),
      onShook: () => line('shook', 2.5),
      onCaught: (hearts, had) => say('dad', pick(had ? L.dive.caught : L.dive.bitten).replace('{h}', hearts), { life: 4, force: true }),
      onOut: (got) => line('out', 5),
      onBag: (n, total) => say('dad', pick(L.dive.bag).replace('{n}', n).replace('{total}', total).replace('{left}', total - n), { life: 4, force: true }),
      onHide: () => line('hide', 2.5),
      onWin: (secs, tries) => { dad.star = 1.4; const best = st.heistBest; const rec = !best || secs < best; if (rec) { st.heistBest = Math.round(secs * 10) / 10; try { api.setState({ heistBest: st.heistBest }); } catch {} }
}
    });
    dive.setMission(diveFirstMission());
    hud2().style.display = 'block'; pauseBtn().textContent = '🏠 Go home'; pauseBtn().style.display = 'block';
    api.focus(); refreshIgnore();
  }
  function surfaceDive() {
    if (!dive) return;
    const r = dive.surface();
    if (r) say('dad', pick(r === 'boat' ? L.dive.up : L.dive.home), { life: 2.5, force: true });
  }
  function endDive() { // interrupted, or back on the dock: everything as it was
    if (!dive) return;
    const dv = dive; dive = null; dv.stop();
    hud2().style.display = 'none'; pauseBtn().style.display = 'none'; pauseBtn().textContent = '⏸ Pause';
    dad.x = clamp(dv.homeX != null ? dv.homeX : diveHome, 40, W - 40); dad.flying = false;
    if (mode === 'dive') mode = 'awake';
    api.blur(); refreshIgnore();
    return dv;
  }
  function diveGoal() {
    const M = dive.mis, info = DIVE_M[M.key]; if (!info) return '';
    const order = Dive.MISSIONS, best = diveStars()[M.key] || 0, num = `Mission ${order.indexOf(M.key) + 1}/${order.length}`;
    if (M.state === 'ready') return `${info.icon} ${num}: ${info.name} ${starStr(best)} &nbsp; ${info.goal}. ⭐ finish ⭐ under ${Dive.MPAR[M.key]} s ⭐ ${info.star}`;
    if (M.state === 'done') return `${starStr(M.stars)} MISSION COMPLETE! &nbsp; ${info.name} in ${M.t.toFixed(1)} s`;
    const clock = `⏱ ${M.t.toFixed(0)} s`;
    if (M.key === 'photo') return `${info.icon} ${M.list.map((q) => `${q.got ? '✅' : '⬜'} ${ANIMAL_NAMES[q.name] || q.name}${q.perfect ? ' ✨' : ''}`).join(' &nbsp; ')} &nbsp; ${clock}`;
    if (M.key === 'rings') return `${info.icon} Hoop ${M.idx + 1 > M.total ? M.total : M.idx + 1} of ${M.total} &nbsp; ${M.go ? clock : 'Swim through hoop 1 to start the clock'}${M.broke ? ' &nbsp; (lost the flow)' : M.go ? ' &nbsp; 🌊 in the flow!' : ''}`;
    if (M.key === 'clean') return `${info.icon} Litter ${M.items.filter((q) => q.got).length}/${M.items.length} &nbsp; 🐢 ${M.friend && M.friend.free ? 'free! ✅' : 'tangled in a net!'} &nbsp; ${clock}${M.hurt ? ' &nbsp; ⚡' : ''}`;
    if (M.key === 'sonar') { const q = M.items[M.idx], w = M.warm, word = w > 0.85 ? '🔥 really close!' : w > 0.65 ? '🌡️ warm' : w > 0.4 ? '🌤️ cool' : '❄️ cold'; return `${info.icon} ${TREASURE_NAMES[q && q.name] || ''} (${M.n + 1 > M.total ? M.total : M.n + 1}/${M.total}) &nbsp; ${word} ${M.trend > 0 ? '⬆ warmer' : M.trend < 0 ? '⬇ colder' : ''} &nbsp; ${clock}`; }
    return '';
  }
  function updateDive(dt) {
    if (!dive) return;
    dive.update(dt, mouse);
    dad.x = clamp(dive.foxScreen()[0], 120, W - 120); // his speech bubble follows him
    dad.flying = true;                                 // (bubbles: he is up in the picture, not on the dock)
    diveHudT -= dt;
    if (diveHudT <= 0) {
      diveHudT = 0.25;
      const under = dive.phase === 'swim', label = under ? '⏫ To the boat' : '🏠 Go home';
      if (pauseBtn().textContent !== label) pauseBtn().textContent = label;
      const air = Math.round(dive.air * 100), ch = dive.chal;
      const best = st.heistBest, hearts = '❤️'.repeat(ch.hearts) + '🤍'.repeat(Math.max(0, 3 - ch.hearts)), bags = '💰'.repeat(ch.bags) + '▫️'.repeat(Math.max(0, ch.total - ch.bags));
      const goal = dive.mis.key !== 'heist' || dive.mis.state !== 'on' ? diveGoal() : ch.state === 'won' ? `🏆 All ${ch.total} bags of gold are ours! ${ch.time.toFixed(1)} s${best ? ` &nbsp; Best ${best.toFixed(1)} s` : ''}`
        : ch.state === 'chase' && ch.carry ? `💰 Bag ${ch.bags + 1} of ${ch.total}: get it to the boat! &nbsp; ${hearts} &nbsp; ${ch.clock.toFixed(0)} s &nbsp; shark ${Math.round(ch.gap / 50)} m`
        : ch.state === 'chase' ? `🦈 He spotted you! Hide in the kelp or swim away! &nbsp; ${hearts}`
        : ch.started ? `${bags} &nbsp; ${hearts} &nbsp; ${ch.clock.toFixed(0)} s &nbsp; Back to the chest for bag ${ch.bags + 1}. He's guarding it now!`
        : `🏆 The shark's gold: sneak ${ch.total} bags out of his chest by the wreck and swim each one back to the boat${best ? ` &nbsp; (best ${best.toFixed(1)} s)` : ''}`;
      const tip = dive.phase === 'boat' ? 'Move the mouse to drive · click to dive in and start · M: another mission · Esc: go home' : dive.mis.key === 'clean' && dive.mis.state === 'on' ? 'Swim into litter to pick it up · click (fin kick) by the net to tear it · Space takes a photo' : dive.mis.key === 'sonar' && dive.mis.state === 'on' ? 'Faster, higher pings = closer · bubbles rise from the sand where it is · Esc: back to the boat' : dive.mis.key === 'photo' && dive.mis.state === 'on' ? 'Space (or right-click) takes a photo · get close for a perfect shot · the pointer shows the nearest one' : ch.state === 'chase' ? 'When he flashes !! he lunges in a straight line: swerve! · click to kick · hide in the kelp by the sea floor'
        : under ? 'Move the mouse to swim · click for a fin kick · Space takes a photo · Esc: back to the boat'
        : dive.phase === 'boat' ? 'Move the mouse to drive · the buoys keep boats off the reef round the wreck · click to dive in · Esc: go home' : '';
      const plain = goal.replace(/&nbsp;/g, ' ');
      hud2().innerHTML = feltUi
        ? `${under ? `Dive &nbsp; ${dive.depth()} m` : 'Speedboat'} &nbsp; Air <span class="bar${air < 15 ? ' mg' : ''}"><i style="width:${air}%"></i></span>\n${goal}\n<span class="tip">${tip}</span>`
        : `${under ? `DIVE  ${dive.depth()} M` : 'SPEEDBOAT'}  AIR ${'▮'.repeat(Math.ceil(air / 10))}${'▯'.repeat(10 - Math.ceil(air / 10))}\n${plain.toUpperCase()}\n<span style="opacity:.8;font-size:10px">${tip.toUpperCase()}</span>`;
    }
    if (dive.done) {
      const n = dive.chal.bags, total = dive.chal.total, won = dive.chal.time != null, secs = dive.chal.time;
      endDive();
      dad.jump = 0; dad.vy = 200; sfx.jump(); poof(dad.x, GROUND - 30);
      for (let k = 0; k < 14; k++) particles.push({ kind: 'confetti', color: pick(['#bfeaff', '#e8f8ff', '#8fd3f0']), x: dad.x + rand(-20, 20), y: GROUND - DAD.h * 0.6, vx: rand(-150, 150), vy: rand(-220, -60), life: 0.9, t: 0 }); // shaking the water off
      say('dad', pick(won ? L.dive.endWin : n ? L.dive.end : L.dive.endNone).replace('{n}', n).replace('{total}', total).replace('{s}', won ? secs.toFixed(1) : ''), { life: 6 });
    }
  }
  function drawDive() { if (dive) dive.draw(ctx); }

  // ---------- 🏃 Carrot Meadow ----------
  // Timmy's own platform level (see meadow.js): the whole screen becomes a felt meadow; arrows or A/D run, Space jumps.
  let meadow = null, meadowWait = 0, meadowHome = 0, meadowHudT = 0, meadowN = 1, meadowNext = 0;
  // what each level is about, for the top bar and the message at the end
  const MEADOW_ICONS = { 1: '🏃', 2: '🌬️', 3: '✈️', 4: '🤿', 5: '🛷' };
  const MEADOW_TEXT = {
    1: { icon: '🧸', goal: 'Get the twins\' teddy back from Sergeant Carrot', won: 'Teddy rescued!', home: 'The teddy is home!', tip: '' },
    2: { icon: '🪁', goal: 'Fetch the twins\' kite from Sergeant Carrot', won: 'Kite rescued!', home: 'The twins have their kite back!', tip: ' · touch a dandelion, then hold jump while falling to float' },
    3: { icon: '🧺', goal: 'Catch up with Sergeant Carrot\'s balloon and get the picnic basket back', won: 'Picnic saved!', home: 'The picnic basket is home!', fight: 'drop acorns on top of his balloon!', leave: 'Back home! We\'ll catch that balloon another time.',
      tipFull: '↑ ↓ or W S: climb and dive · → faster · ← slower · Space: drop an acorn · fly through the balloons, keep clear of storm clouds · Esc: go home' },
    4: { icon: '⛵', goal: 'Find the twins\' toy boat in Coral Cove', won: 'Toy boat rescued!', home: 'The toy boat is home!', fight: 'bonk him from above!', name: 'Pirate Carrot', leave: 'Back home! The toy boat will wait for us.',
      tipFull: 'Arrows or W A S D: swim · Space: kick · bubbles and the surface give air 🫧 · bonk crabs from above · Esc: go home' },
    5: { icon: '🧣', goal: 'Race down Frosty Peak and get the snowman\'s scarf back', won: 'Scarf saved!', home: 'The snowman has his scarf back!', fight: 'jump and land on his toboggan!', leave: 'Back home! Brr, let\'s warm up with cocoa first.',
      tipFull: '→ faster · ← slower · Space / ↑: jump · in the air hold ↓: flip (land flat for a speed boost) · land on carrots to bonk them · Esc: go home' }
  };
  const meadowSave = () => st.meadow || (st.meadow = {});
  // One adventure, level after level: it picks up at the first level not won yet (all won: from the start),
  // and winning a level rolls straight on to the next one.
  function startAdventure() {
    const save = meadowSave(), max = Object.keys(Meadow.LEVELS || { 1: 1 }).length;
    let n = 1; while (n <= max && save[String(n)] && save[String(n)].stars > 0) n++;
    startMeadow(n > max ? 1 : n);
  }
  function startMeadow(n = 1) {
    if (meadow || meadowWait) return;
    meadowN = Meadow.LEVELS && Meadow.LEVELS[n] ? n : 1;
    if (mode === 'sleep' || mode === 'nap') wakeUp('quiet');
    endGame(true); endVisit(true); endFlight(); endDive(); closeMenus(); closeChat();
    if (carry) { carry = null; dad.lift = 0; }
    if (mode === 'eating' || mode === 'coffee') { dad.coffee = 0; dad.carrotBites = null; }
    scene++;
    mode = 'meadow'; dad.target = null; dad.kind = 'stand'; dad.eyes = 'open'; meadowHome = dad.x;
    poof(dad.x, GROUND - 40); sfx.boing();
    api.setHeight(10000); // the whole screen first, then the level (built in the small window it would come out huge)
    const t0 = performance.now(), want = Math.min((window.screen && window.screen.availHeight) || H, 2000) * 0.85;
    const go = () => {
      if (mode !== 'meadow' || meadow) { meadowWait = 0; return; }
      if (H < want && performance.now() - t0 < 1200) { requestAnimationFrame(go); return; }
      meadowWait = 0; buildMeadow();
    };
    meadowWait = 1; go();
  }
  function buildMeadow() {
    const n = meadowN, key = String(n);
    meadow = Meadow.create({
      W: () => W, H: () => H,
      art: (name) => { // the carrot gang lives in felt.carrots and the walk cycle in felt.walk
        if (!feltReady()) return null;
        const w = /^walk-(\d+)$/.exec(name); if (w) return felt.walk[+w[1] % felt.walk.length] || null;
        if (name === 'plane') return felt.plane || null; // the felt plane with Timmy in it, and the sunset sky
        if (name === 'sky') return felt.sky || null;
        return felt.art[name] || (name.startsWith('carrot-') && felt.carrots && felt.carrots[name.slice(7)]) || null;
      },
      sfx, say: (text, life) => say('dad', text, { life, force: true, fresh: true }),
      onWin: (r) => {
        dad.star = 1.4; questEvent(n === 1 ? 'meadow' : 'meadow' + n);
        const old = meadowSave()[key] || { stars: 0, acorns: 0, time: 0 };
        const rec = { stars: Math.max(old.stars, r.stars), acorns: old.acorns | r.acorns, time: old.time ? Math.min(old.time, r.time) : r.time };
        meadowSave()[key] = rec; try { api.setState({ meadow: meadowSave() }); } catch {}
        meadow.best = { ...rec, newTime: !old.time || r.time < old.time };
      }
    }, n);
    hud2().style.display = 'block'; pauseBtn().textContent = '🏠 Go home'; pauseBtn().style.display = 'block';
    api.focus(); refreshIgnore();
  }
  function leaveMeadow() { // Esc, Options or the button: straight home
    if (!meadow) return;
    endMeadow(); const T0 = MEADOW_TEXT[meadowN]; say('dad', pick([T0 && T0.leave ? T0.leave : meadowN === 2 ? 'Phew, too windy! We\'ll fetch that kite another time.' : 'Phew! Let\'s rescue that teddy another time.', 'Back home! The meadow will wait for us.']), { life: 3 });
  }
  function endMeadow() {
    if (!meadow && !meadowWait) return;
    const m = meadow; meadow = null; meadowWait = 0; meadowNext = 0;
    hud2().style.display = 'none'; pauseBtn().style.display = 'none'; pauseBtn().textContent = '⏸ Pause';
    dad.x = clamp(meadowHome, 40, W - 40); dad.flying = false;
    if (mode === 'meadow') mode = 'awake';
    api.blur(); refreshIgnore();
    return m;
  }
  function updateMeadow(dt) {
    if (!meadow) return;
    meadow.update(dt);
    const [fx] = meadow.foxScreen(); dad.x = clamp(fx, 120, W - 120); dad.flying = true; // his speech bubble follows him
    meadowHudT -= dt;
    if (meadowHudT <= 0) {
      meadowHudT = 0.2;
      const s = meadow.state(), best = meadowSave()[String(meadowN)], T = MEADOW_TEXT[meadowN] || MEADOW_TEXT[1], lv = meadow.level;
      const hearts = '❤️'.repeat(Math.max(0, s.hearts)) + '🤍'.repeat(Math.max(0, 3 - s.hearts)), ac = s.acorns.map((g) => (g ? '🌰' : '▫️')).join('');
      const goal = s.phase === 'win' ? `${T.icon} ${T.won} ${'⭐'.repeat(meadow.result.stars)}${'☆'.repeat(3 - meadow.result.stars)} &nbsp; ${meadow.result.time.toFixed(1)} s${meadow.best && meadow.best.newTime ? ' &nbsp; 🏆 new best!' : ''}`
        : s.boss === 'fight' ? `🥕 ${T.name || 'Sergeant Carrot'} ${'❤️'.repeat(s.bossHp)} &nbsp; ${T.fight || 'stomp him from above!'}`
        : `${T.icon} ${T.goal}${best ? ` &nbsp; (best ${'⭐'.repeat(best.stars)}${best.time ? ` · ${best.time.toFixed(1)} s` : ''})` : ''}`;
      const tip = T.tipFull || '← → or A D: run · Space / ↑ / W: jump (hold to jump higher) · land on carrots to stomp them' + T.tip + ' · Esc: go home';
      const air = s.air != null ? ` &nbsp; 🫧 ${'●'.repeat(Math.ceil(5 * Math.max(0, s.air) / s.airMax))}${'○'.repeat(5 - Math.ceil(5 * Math.max(0, s.air) / s.airMax))}` : '';
      hud2().innerHTML = feltUi
        ? `Level ${lv.n}/${Object.keys(Meadow.LEVELS).length} · ${lv.name} &nbsp; ${hearts}${air} &nbsp; ⭐ ${s.stars}/${s.starsTotal} &nbsp; ${ac} &nbsp; ${s.time.toFixed(0)} s\n${goal}\n<span class="tip">${tip}</span>`
        : `LEVEL ${lv.n}/${Object.keys(Meadow.LEVELS).length}  ${lv.name.toUpperCase()}  ${hearts}${air.replace(/&nbsp;/g, ' ')}  STARS ${s.stars}/${s.starsTotal}  ${ac}\n${goal.replace(/&nbsp;/g, ' ').toUpperCase()}\n<span style="opacity:.8;font-size:10px">${tip.toUpperCase()}</span>`;
    }
    if (meadow.done && Meadow.LEVELS[meadowN + 1]) { // on to the next level, no trip home in between
      if (!meadowNext) { const r = meadow.result, T = MEADOW_TEXT[meadowN] || MEADOW_TEXT[1], nx = Meadow.LEVELS[meadowN + 1]; meadowNext = 2.2; say('dad', `${T.icon} ${'⭐'.repeat(r.stars)}${'☆'.repeat(3 - r.stars)} Level ${meadowN} done! On to Level ${meadowN + 1}: ${nx.name}! ${MEADOW_ICONS[meadowN + 1] || ''}`, { life: 3, force: true }); }
      meadowNext -= dt;
      if (meadowNext <= 0) { meadowNext = 0; meadow = null; meadowN++; sfx.boing(); buildMeadow(); }
      return;
    }
    if (meadow.done) {
      const r = meadow.result, n = meadowN, T = MEADOW_TEXT[n] || MEADOW_TEXT[1]; endMeadow();
      dad.jump = 0; dad.vy = 200; sfx.jump(); poof(dad.x, GROUND - 30);
      say('dad', `${T.icon} ${T.home} ${'⭐'.repeat(r.stars)}${'☆'.repeat(3 - r.stars)} ⭐ ${r.starsGot}/${r.starsTotal} stars · 🌰 ${r.nAcorns}/3 secret acorns · ${r.time.toFixed(1)} s` + (r.nAcorns < 3 ? ' There are still secret acorns out there…' : '') + (Meadow.LEVELS[n + 1] ? '' : ' 🏆 That\'s the whole adventure! Every level done!'), { life: 7 });
    }
  }

  // ---------- 🪩 disco night ----------
  // The mirror ball drops from the top middle of the screen, lights play everywhere,
  // and Timmy does his best 70s moves on a light-up floor. Esc ends it early.
  const DISCO = { drop: 2.2, beats: 56 }; // ball drop, then 56 beats (28 s) of dancing
  let disco = null;
  function startDisco() {
    if (disco && disco.stopMusic) disco.stopMusic();
    // the beat clock: beat n lands at musicAt + first + n * beatLen seconds after the night starts
    disco = { start: performance.now(), el: 0, rot: 0, ball: 0, lights: 0, leaving: false, leaveT: 0, beat: -1, phase: 0,
      floorX: clamp(dad.x, 270, Math.max(270, W - 270)), stopMusic: null, spinT: 0, spin: false,
      musicAt: DISCO.drop, first: 0, beatLen: Disco.BEAT, ready: false };
    dad.target = null; dad.arm = null; dad.rear = 0; dad.rearGoal = 0;
    api.setHeight(10000);
    startDiscoMusic(disco);
  }
  // Your own song (picked in ⚙️ Settings) if there is one, otherwise Timmy's groove.
  const songCache = { bytes: null, buf: null, beat: null };
  async function startDiscoMusic(d) {
    const own = cfg.sound && cfg.discoMusic ? await loadSong() : null;
    if (disco !== d || d.leaving) return;
    if (own) {
      try {
        const now = (performance.now() - d.start) / 1000;
        const wait = Math.max(0.05, DISCO.drop - now);
        const src = actx.createBufferSource(), g = actx.createGain();
        src.buffer = own.buf; src.connect(g).connect(actx.destination);
        const t0 = actx.currentTime + wait;
        g.gain.setValueAtTime(0.9, t0); src.start(t0);
        d.musicAt = now + wait; d.first = own.beat.first; d.beatLen = own.beat.beatLen;
        d.stopMusic = () => { const n = actx.currentTime; g.gain.cancelScheduledValues(n); g.gain.setValueAtTime(g.gain.value, n); g.gain.linearRampToValueAtTime(0.0001, n + 1.5); setTimeout(() => { try { src.stop(); } catch {} }, 1700); };
        d.ready = true;
        return;
      } catch {}
    }
    if (cfg.sound) { try { actx = actx || new AudioContext(); d.stopMusic = Disco.play(actx, Math.max(0.05, DISCO.drop - (performance.now() - d.start) / 1000), DISCO.beats + 4, feltUi); } catch {} }
    d.ready = true;
  }
  async function loadSong() {
    try {
      actx = actx || new AudioContext();
      const bytes = await api.discoMusic();
      if (!bytes) return null;
      const key = cfg.discoMusic;
      if (songCache.key !== key) {
        const ab = bytes.buffer ? bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) : bytes;
        songCache.buf = await actx.decodeAudioData(ab);
        songCache.beat = findBeat(songCache.buf);
        songCache.key = key;
      }
      return songCache;
    } catch { return null; }
  }
  // Finds a song's tempo and where its first beat lands, by listening for the kick drum.
  function findBeat(buf) {
    const sr = buf.sampleRate, hop = Math.round(sr / 200), fps = sr / hop; // ~5 ms frames
    const chans = Array.from({ length: buf.numberOfChannels }, (_, c) => buf.getChannelData(c));
    const len = Math.min(buf.length, sr * 45);
    const a = Math.exp(-2 * Math.PI * 180 / sr); // keep the low end: kick + bass
    let lp = 0, e = 0, k = 0;
    const env = [];
    for (let i = 0; i < len; i++) {
      let v = 0; for (const ch of chans) v += ch[i]; v /= chans.length;
      lp = (1 - a) * v + a * lp; e += lp * lp;
      if (++k === hop) { env.push(Math.sqrt(e / hop)); e = 0; k = 0; }
    }
    const raw = env.map((v, i) => (i ? Math.max(0, v - env[i - 1]) : 0)); // how much louder each moment got
    const on = raw.map((v, i) => 0.25 * (raw[i - 1] || 0) + 0.5 * v + 0.25 * (raw[i + 1] || 0));
    const at = (x) => { const j = Math.floor(x), f = x - j; return on[j] * (1 - f) + (on[j + 1] || 0) * f; };
    const score = (L, ph) => { let s = 0, n = 0; for (let x = ph; x < on.length - 2; x += L) { s += at(x); n++; } return s / Math.max(1, n); };
    let best = { s: -1, L: 100, ph: 0 };
    for (let bpm = 84; bpm <= 152; bpm += 0.25) { // most dance music lives here
      const L = fps * 60 / bpm;
      for (let ph = 0; ph < L; ph += 2) { const sc = score(L, ph); if (sc > best.s) best = { s: sc, L, ph }; }
    }
    const bpm0 = fps * 60 / best.L, ph0 = best.ph; // finer pass around the winner, so the beat stays locked for the whole night
    for (let bpm = bpm0 - 0.4; bpm <= bpm0 + 0.4; bpm += 0.02) {
      const L = fps * 60 / bpm;
      for (let ph = Math.max(0, ph0 - 3); ph <= ph0 + 3; ph += 0.25) { const sc = score(L, ph); if (sc > best.s) best = { s: sc, L, ph }; }
    }
    return { beatLen: best.L / fps, first: best.ph / fps };
  }
  function endDisco() { // the lights fade, the ball goes back up
    if (!disco || disco.leaving) return;
    disco.leaving = true; disco.leaveT = 0;
    if (disco.stopMusic) { disco.stopMusic(); disco.stopMusic = null; }
    dad.arm = null; dad.rearGoal = 0; dad.target = null; dad.speed = 60; dad.mouth = false; dad.eyes = 'open';
  }
  function updateDisco(dt) { // the ball and lights, every frame
    if (!disco) return;
    const d = disco;
    d.el = (performance.now() - d.start) / 1000;
    d.rot = d.el * 0.9;
    if (!d.leaving) {
      d.ball = clamp(d.el / DISCO.drop, 0, 1);
      d.lights = clamp((d.el - DISCO.drop + 0.4) / 0.6, 0, 1);
    } else {
      d.leaveT += dt;
      d.lights = Math.max(0, d.lights - dt * 2);
      d.ball = clamp(1 - (d.leaveT - 0.3) / 1.4, 0, 1);
      if (d.leaveT > 1.8) disco = null;
    }
    dad.rear = (dad.rear || 0) + ((dad.rearGoal || 0) - (dad.rear || 0)) * Math.min(1, dt * 16);
    if (!disco && Math.abs(dad.rear) < 0.01) dad.rear = 0;
  }
  function discoDance(dt) { // Timmy's choreography, synced to the music's beat
    const d = disco;
    if (!d || d.leaving) return false;
    if (!d.ready || d.el < d.musicAt + d.first) { dad.kind = 'stand'; dad.eyes = 'open'; return false; } // watching the ball come down
    const bf = (d.el - d.musicAt - d.first) / d.beatLen, beat = Math.floor(bf);
    if (beat >= DISCO.beats) return true; // that's the night
    d.phase = bf - beat;
    if (d.spin) { d.spinT -= dt; if (d.spinT <= 0) { d.spinT = 0.09; dad.dir *= -1; } }
    if (beat === d.beat) return false;
    d.beat = beat;
    const sec = Math.floor(beat / 8) % 4, b8 = beat % 8;
    const last = beat >= DISCO.beats - 2;
    d.spin = false;
    if (last) { // big finish: paw in the air
      dad.target = null; dad.arm = 'up'; dad.rearGoal = 0.16; dad.mouth = true; dad.eyes = 'happy';
      if (beat === DISCO.beats - 2) { dad.star = 1.4; burst('text', dad.x, GROUND - DAD.h - 60, 1, 'FAR OUT!'); burst('heart', dad.x, GROUND - DAD.h, 3); }
      return;
    }
    if (sec === 0 || sec === 2) { // the classic: point to the sky, point to the floor
      dad.target = null;
      if (b8 === 0) dad.dir = dad.x < W / 2 ? 1 : -1;
      const up = beat % 2 === 0;
      dad.arm = up ? 'up' : 'down'; dad.rearGoal = up ? 0.14 : -0.03;
      dad.mouth = up; dad.eyes = up ? 'happy' : 'open'; dad.wag = up ? 1 : -1;
      if (up && b8 % 4 === 0) burst('text', dad.x, GROUND - DAD.h - 70, 1, pick(L.disco.shouts));
      else if (!up) burst('note', dad.x + dad.dir * 50, GROUND - 60, 1);
    } else if (sec === 1) { // the Hustle: step side to side, hop on the beat
      dad.arm = null; dad.rearGoal = 0; dad.mouth = false; dad.eyes = 'happy';
      dad.target = clamp(d.floorX + (Math.floor(beat / 2) % 2 ? 70 : -70), 50, W - 50); dad.speed = 230;
      dad.vy = 130;
      if (b8 === 0) say('dad', pick(L.disco.hustle), { life: 2.5 });
    } else { // spin, then clap-hops with a paw in the air
      dad.target = null;
      if (b8 < 4) {
        dad.arm = null; dad.rearGoal = 0; d.spin = true; dad.eyes = 'happy';
        if (b8 === 0) { dad.star = 1.2; dad.vy = 260; burst('text', dad.x, GROUND - DAD.h - 60, 1, 'SPIN!'); sfx.jump(); }
      } else {
        dad.arm = b8 % 2 ? 'up' : null; dad.rearGoal = b8 % 2 ? 0.12 : 0; dad.vy = 210; dad.mouth = true;
        burst('note', dad.x, GROUND - 80, 1);
      }
    }
  }
  function drawDiscoBack() {
    if (!disco) return;
    const ballImg = feltUi ? felt.art['prop-disco'] : null, soft = feltUi; // the felt look: the wool mirror ball, soft lights, a wool floor
    const d = disco, beat = Math.max(0, d.beat), R = Math.round(clamp(Math.min(W, H) * 0.045, 34, 56) * (ballImg ? 1.25 : 1));
    const rest = Math.min(H * 0.2, 200);
    const e = d.leaving ? d.ball * d.ball : 1 - Math.pow(1 - d.ball, 3) * Math.cos(d.ball * 4); // falls in with a little bounce
    const cy = -R - 30 + (rest + R + 30) * e, cx = W / 2;
    Disco.drawWash(ctx, W, H, beat, d.phase, d.lights, soft);
    Disco.drawBeams(ctx, cx, cy, W, H, d.rot, beat, d.lights, soft);
    Disco.drawSpots(ctx, W, H, d.rot, d.el, d.lights, soft);
    Disco.drawFloor(ctx, W, GROUND, beat, d.phase, d.lights, soft);
    if (d.ball > 0) Disco.drawBall(ctx, cx, cy, R, d.rot * 2.2, d.el, 0, ballImg);
  }
  function blitDisco() { // Timmy in a disco pose, on his bigger canvas, tilted back for the big moves
    discoG.setTransform(1, 0, 0, 1, 0, 0); discoG.clearRect(0, 0, 66, 60);
    discoG.setTransform(1, 0, 0, 1, 1, 25); drawDad(discoG, dad); drawDiscoArm(discoG, dad.arm);
    discoG.setTransform(1, 0, 0, 1, 0, 0); outline(discoG, 66, 60);
    const x = Math.round(dad.x - DAD.w / 2), y = Math.round(GROUND - 60 * S - dad.jump - dad.lift);
    ctx.save();
    if (dad.dir < 0) { ctx.translate(x + DAD.w, y); ctx.scale(-1, 1); } else ctx.translate(x, y);
    if (dad.rear) { const px = 14 * S, py = 59 * S; ctx.translate(px, py); ctx.rotate(-dad.rear); ctx.translate(-px, -py); }
    ctx.drawImage(discoOff, 0, 0, 66 * S, 60 * S);
    ctx.restore();
  }

  // ---------- commands from the tray / right-click menu ----------
  api.on('command', (cmd) => {
    lastUserAct = performance.now();                // you asked from the menu bar: in quiet mode he still answers
    if (cmd === 'chat') openChat();
    else if (cmd === 'hi') { if (mode === 'sleep' || mode === 'nap') wakeUp('back'); else { dad.vy = 240; say('dad', pick(L.keyword[0][1])); } }
    else if (cmd === 'wake') { manualSleepUntil = 0; stayUpUntil = isSleepTime() ? Date.now() + 60 * 60 * 1000 : 0; wakeUp(st.lastMorning === todayKey() ? 'back' : 'morning'); }
    else if (cmd === 'sleep') { manualSleepUntil = Date.now() + 2 * 60 * 60 * 1000; goToSleep('night'); }
    else if (cmd.startsWith('game:')) startGame(cmd.slice(5));
    else if (cmd.startsWith('ask:')) { if (mode === 'sleep' || mode === 'nap') wakeUp('quiet'); askFor(cmd.slice(4)); }
    else if (cmd === 'feed') eatCarrot(true);
    else if (cmd === 'twins') startVisit(true);
    else if (cmd === 'felt-reload') loadFelt();
    else if (cmd === 'tasks') openMainMenu('tasks');
    else if (cmd === 'job') openChat('job');
    else if (cmd === 'fly') startFlying();
    else if (cmd === 'dive') startDive();
    else if (cmd === 'meadow') startMeadow(1);
    else if (cmd === 'adventure') startAdventure();
    else if (/^meadow[2345]$/.test(cmd)) startMeadow(+cmd.slice(6));
    else if (cmd === 'wife') startWifeVisit();
    else if (cmd === 'coffee') { if (mode === 'sleep' || mode === 'nap') wakeUp('quiet'); drinkCoffee(); }
    else if (cmd === 'menu') openMainMenu();
    else if (cmd === 'api-key') openKeyPrompt();
    else if (cmd === 'key-removed') say('dad', 'Key removed. I\'ll use my built-in lines for now. 🦊');
    else if (cmd === 'forgot') say('dad', "Okay, fresh start! Hi, I'm Timmy. Nice to meet you... again. 🦊");
    else if (cmd === 'need-accessibility') say('dad', "To tell you about new messages, I need permission: System Settings → Privacy & Security → Accessibility → switch on Fox Buddy.", { buttons: [['Open Settings', () => { api.openPrivacy(); shut('dad'); }], ['Later', () => shut('dad')]] });
    else if (cmd === 'login:on') say('dad', "Yay! I'll be here every time you open your laptop. ☀️");
    else if (cmd === 'login:off') say('dad', "Okay! I won't pop up on my own. Open Fox Buddy from Applications whenever you miss us. 🦊");
  });
  api.on('config', (c) => { cfg = c; loadCustom(); });
  // Updates: Timmy offers to update himself.
  api.on('update', (u) => {
    // you asked (Check for updates / Update now): wake him up to answer
    if (u.manual || u.upToDate || u.error) { if (mode === 'sleep' || mode === 'nap') wakeUp('quiet'); }
    if (u.upToDate) return say('dad', `I'm all up to date! Version ${u.version}. 😎`);
    if (u.error) return say('dad', "I couldn't check for updates right now. Is the internet on?");
    if (mode === 'sleep' || mode === 'nap') { updateWaiting = u; return; }
    showUpdate(u);
  });
  function showUpdate(u) {
    updateWaiting = null;
    scene++;
    dad.vy = 260; dad.star = 1.4; sfx.fanfare();
    burst('text', dad.x, GROUND - DAD.h - 10, 1, 'NEW!');
    say('dad', `I've got an update! Version ${u.version}${u.notes ? ': ' + u.notes : ''} Update now? It takes a few seconds.`, { life: 120, important: true, buttons: [
      ['⬆️ Update now', async () => {
        say('dad', 'Updating... brb! 🛠️', { life: 30 });
        const r = await api.installUpdate();
        say('dad', r && r.ok ? 'Done! Restarting with my new tricks... 🦊✨' : "Hmm, the update didn't work. I'll try again later.", { life: 10 });
      }],
      ['Later', () => shut('dad')]
    ] });
  }

  // New email / message: Timmy hops up and tells you.
  api.on('notify', (n) => {
    if (mode === 'sleep' && isSleepTime()) return; // don't wake him (or you) at night
    if (mode === 'nap') return;                    // laptop locked: nobody's there to see it
    const who = n.from ? ` from ${n.from}` : '';
    let text;
    if (n.kind === 'email') {
      text = n.count > 1 ? `📬 ${n.count} new emails, ${'{you}'}! The latest is${who}: "${n.subject || 'no subject'}". Wanna check?`
        : n.subject !== undefined ? `📬 Psst, {you}! New email${who}: "${n.subject || 'no subject'}". Wanna check it?`
        : `📬 You've got new email in ${n.app}! Wanna check it?`;
    } else {
      text = `💬 Ding! ${n.count > 1 ? n.count + ' new messages' : 'A new message'} in ${n.app}. Someone wants to talk to you!`;
    }
    if (mode === 'sleep') wakeUp('quiet');
    scene++;
    dad.vy = 280; dad.star = 1.2; sfx.coin();
    burst('text', dad.x, GROUND - DAD.h - 10, 1, n.kind === 'email' ? 'MAIL!' : 'MSG!');
    say('dad', text, { life: 25, important: true, buttons: [['Open ' + n.app, () => { api.openApp(n.app); shut('dad'); }], ['Later', () => shut('dad')]] });
  });
  api.on('power', (ev) => {
    if (ev === 'suspend' || ev === 'lock') { if (mode !== 'sleep') goToSleep('nap'); }
    else if (ev === 'resume' || ev === 'unlock') {
      if (isSleepTime() && Date.now() > stayUpUntil) { if (mode !== 'sleep') { mode = 'sleep'; dad.kind = 'sleep'; } say('dad', '*opens one eye* ...it\'s really late, {you}. zzz', { life: 4 }); return; }
      if (mode === 'sleep' || mode === 'nap' || mode === 'awake') wakeUp(st.lastMorning === todayKey() ? 'back' : 'morning');
    }
  });

  // ---------- brain ----------
  function think(dt) {
    // schedule
    const night = isSleepTime() && Date.now() > stayUpUntil;
    if (mode === 'sleep' && !night && Date.now() > manualSleepUntil) wakeUp(st.lastMorning === todayKey() ? 'back' : 'morning');
    if ((mode === 'awake') && night) {
      if (!lateWarned) { lateWarned = Date.now(); say('dad', pick(L.lateNight)); }
      else if (Date.now() - lateWarned > 10 * 60 * 1000) { lateWarned = 0; goToSleep('night'); }
    }
    if (!night) lateWarned = 0;

    if (mode !== 'awake') return;

    // tummy: about 1 point every 2 minutes awake; hungry at 70
    dad.hunger = Math.min(100, dad.hunger + dt / 120);
    if (dad.hunger >= 95 && !game) { eatCarrot(false); return; }
    if (dad.hunger >= 70 && !bubbles.size && !game && Date.now() - hungryAsked > 15 * 60 * 1000) askForCarrot();

    // stay put while his menu (or any question) is open
    const busy = chatOpen || [...bubbles.values()].some((b) => b.interactive);
    // 🐾 rest your pointer on his line for a second and he trots over
    if (cfg.followPointer !== false && !busy && mouse.inside && !drag && mouse.y > GROUND - DAD.h - 10 &&
        performance.now() - mouse.stillSince > 900 && Math.abs(mouse.x - dad.x) > 45 && pointerGoal === null) {
      pointerGoal = mouse.x;
      dad.target = clamp(mouse.x - Math.sign(mouse.x - dad.x) * 42, 50, W - 50); dad.speed = 120;
      thinkT = rand(8, 14);
    }
    if (pointerGoal !== null && dad.target === null) {
      dad.dir = Math.sign(pointerGoal - dad.x) || dad.dir; dad.speed = 60;
      dad.vy = 160; dad.eyes = 'happy'; setTimeout(() => { if (dad.eyes === 'happy') dad.eyes = 'open'; }, 900);
      if (Math.random() < 0.3 && !bubbles.size) say('dad', pick(['Here I am! 🐾', 'You called? 🦊', '*sniff sniff* What did you find?', 'Reporting for duty!']), { life: 2.5 });
      pointerGoal = null;
    }
    if (busy) { if (dad.kind === 'walk' && pointerGoal === null) dad.target = null; return; }
    // wandering
    thinkT -= dt;
    if (bubbles.has('dad') && thinkT < 2) thinkT = 2; // finish talking before strolling off
    if (thinkT <= 0) {
      thinkT = rand(4, 12);
      const r = Math.random();
      if (r < 0.45) { dad.target = clamp(dad.x + rand(-350, 350), 70, W - 70); dad.speed = 60; }
      else if (r < 0.6) { dad.kind = 'sit'; dad.target = null; }
      else { dad.kind = 'stand'; dad.target = null; }
    }
    // chatter
    chatterT -= dt;
    if (chatterT <= 0) {
      const base = { quiet: 720, normal: 300, chatty: 120 }[cfg.chattiness] || 300;
      chatterT = rand(base * 0.7, base * 1.3);
      if (!bubbles.size) {
        { const pool = L.idle.concat(dayPart() === 'afternoon' ? L.afternoon : dayPart() === 'evening' ? L.evening : []); say('dad', pick(pool)); }
      }
    }
    // break reminders
    breakT -= dt;
    if (breakT <= 0) { breakT = (cfg.breakReminderMinutes || 50) * 60; say('dad', pick(L.breakReminder), { life: 10 }); dad.kind = 'stretch'; setTimeout(() => { if (dad.kind === 'stretch') dad.kind = 'stand'; }, 2500); }

  }

  function move(e, dt) {
    if (e.target != null && e.kind !== 'sleep') {
      const dx = e.target - e.x;
      if (Math.abs(dx) < 3) { e.target = null; if (e.kind === 'walk') e.kind = 'stand'; }
      else { e.dir = Math.sign(dx); e.x += e.dir * Math.min(Math.abs(dx), e.speed * dt); e.kind = 'walk'; }
    } else if (e.kind === 'walk') e.kind = 'stand';
    // jump physics
    if (!e.flying && (e.vy || e.jump > 0)) { e.jump += e.vy * dt; e.vy -= 900 * dt; if (e.jump <= 0) { e.jump = 0; e.vy = 0; } }
    if (e === dad) {
      if (dad.star > 0) dad.star -= dt;
    }
    if ((drag || carry) && e === dad) return;
    // animation clock
    e.ft += dt * (e.kind === 'walk' ? (e.speed > 100 ? 12 : 7) : 1.2);
    e.frame = Math.floor(e.ft) % 4;
    e.breath = Math.floor(e.ft * (e.kind === 'sleep' ? 0.6 : 1)) % 2 === 0;
    e.wag = e.kind === 'sleep' ? 0 : [0, -1, 0, 1][Math.floor(e.ft * 2) % 4];
    if (e.kind !== 'sleep' && Math.random() < dt * 0.35) { e.blink = true; setTimeout(() => (e.blink = false), 140); }
  }

  // ---------- render ----------
  function blit(off, g, drawFn, pose, cx, w, h, jump, dir) {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, off.width, off.height);
    g.setTransform(1, 0, 0, 1, 1, 1);
    drawFn(g, pose);
    g.setTransform(1, 0, 0, 1, 0, 0);
    outline(g, off.width, off.height);
    const x = Math.round(cx - w / 2), y = Math.round(GROUND - h - jump);
    ctx.save();
    if (dir < 0) { ctx.translate(x + w, y); ctx.scale(-1, 1); ctx.drawImage(off, 0, 0, w, h); }
    else ctx.drawImage(off, x, y, w, h);
    ctx.restore();
  }
  function shadow(cx, w, jump) {
    const sw = w * (1 - Math.min(jump, 60) / 160), a = 0.22 - Math.min(jump, 60) / 400;
    if (feltUi) { // the felt look: a soft round shadow, not a pixel bar
      ctx.save(); ctx.translate(cx, GROUND - 2); ctx.scale(1, 0.13);
      const r = sw * 0.62, g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
      g.addColorStop(0, `rgba(30,16,8,${a * 1.5})`); g.addColorStop(0.55, `rgba(30,16,8,${a * 0.8})`); g.addColorStop(1, 'rgba(30,16,8,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      return;
    }
    ctx.fillStyle = `rgba(0,0,0,${a})`;
    ctx.fillRect(Math.round(cx - sw / 2), GROUND - 2, Math.round(sw), 4);
  }
  // ---- the felt look's little drawings: soft shapes in wool colours, words in round letters ----
  function softHeart(x, y, w) { // a plump wool heart, w wide, its top-left corner at (x, y)
    const h = w * 0.92, cx = x + w / 2;
    ctx.save();
    ctx.beginPath(); ctx.moveTo(cx, y + h);
    ctx.bezierCurveTo(cx - w * 0.72, y + h * 0.56, cx - w * 0.6, y - h * 0.08, cx - w * 0.25, y);
    ctx.bezierCurveTo(cx - w * 0.1, y - h * 0.03, cx - w * 0.02, y + h * 0.1, cx, y + h * 0.24);
    ctx.bezierCurveTo(cx + w * 0.02, y + h * 0.1, cx + w * 0.1, y - h * 0.03, cx + w * 0.25, y);
    ctx.bezierCurveTo(cx + w * 0.6, y - h * 0.08, cx + w * 0.72, y + h * 0.56, cx, y + h);
    ctx.closePath();
    const g = ctx.createRadialGradient(cx - w * 0.18, y + h * 0.25, w * 0.05, cx, y + h * 0.45, w * 0.75);
    g.addColorStop(0, '#ff8ea3'); g.addColorStop(0.55, '#f0496b'); g.addColorStop(1, '#cf2f55');
    ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = Math.max(1, w * 0.07); ctx.strokeStyle = 'rgba(150,25,55,0.45)'; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.restore();
  }
  function softLips(cx, cy, w) { // a wool kiss, w wide, centred
    const h = w * 0.56;
    ctx.save(); ctx.translate(cx, cy);
    ctx.beginPath(); ctx.moveTo(-w / 2, 0);
    ctx.bezierCurveTo(-w * 0.3, -h * 0.75, -w * 0.12, -h * 0.75, 0, -h * 0.32);
    ctx.bezierCurveTo(w * 0.12, -h * 0.75, w * 0.3, -h * 0.75, w / 2, 0);
    ctx.bezierCurveTo(w * 0.28, h * 0.85, -w * 0.28, h * 0.85, -w / 2, 0);
    ctx.closePath();
    const g = ctx.createLinearGradient(0, -h * 0.6, 0, h * 0.7); g.addColorStop(0, '#f2607c'); g.addColorStop(1, '#cf2f55');
    ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = Math.max(1, w * 0.05); ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(150,25,55,0.5)'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-w * 0.38, 0); ctx.quadraticCurveTo(0, h * 0.2, w * 0.38, 0); ctx.strokeStyle = 'rgba(140,20,50,0.7)'; ctx.stroke();
    ctx.restore();
  }
  function softCarrot(cx, top, h) { // a little wool carrot with leaves, pointing down
    const w = h * 0.5;
    ctx.save(); ctx.translate(cx, top); ctx.lineJoin = 'round';
    ctx.fillStyle = '#6f9a52'; ctx.strokeStyle = 'rgba(55,85,40,0.6)'; ctx.lineWidth = 1;
    for (const a of [-0.55, 0, 0.55]) { ctx.save(); ctx.translate(0, h * 0.3); ctx.rotate(a); ctx.beginPath(); ctx.ellipse(0, -h * 0.2, w * 0.17, h * 0.24, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore(); }
    ctx.beginPath(); ctx.moveTo(-w / 2, h * 0.36);
    ctx.bezierCurveTo(-w / 2, h * 0.2, w / 2, h * 0.2, w / 2, h * 0.36);
    ctx.bezierCurveTo(w * 0.46, h * 0.7, w * 0.12, h * 0.96, 0, h);
    ctx.bezierCurveTo(-w * 0.12, h * 0.96, -w * 0.46, h * 0.7, -w / 2, h * 0.36);
    ctx.closePath();
    const g = ctx.createLinearGradient(-w / 2, 0, w / 2, 0); g.addColorStop(0, '#f59a4a'); g.addColorStop(0.5, '#ee7a2e'); g.addColorStop(1, '#d2622a');
    ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = 'rgba(150,70,20,0.55)'; ctx.stroke();
    ctx.restore();
  }
  function softText(text, x, y, font, fill, edge = 4) { // round letters with a soft brown edge
    ctx.save(); ctx.font = font; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.lineWidth = edge; ctx.strokeStyle = 'rgba(74,46,32,0.92)'; ctx.strokeText(text, x, y);
    ctx.fillStyle = fill; ctx.fillText(text, x, y); ctx.restore();
  }
  // the felt look's star burst: a warm glow with soft rays that turn slowly
  function softStar(cx, cy, r, a, spin) {
    ctx.save(); ctx.translate(cx, cy); ctx.globalAlpha = a;
    const g = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r);
    g.addColorStop(0, 'rgba(255,238,160,0.95)'); g.addColorStop(0.5, 'rgba(255,208,80,0.5)'); g.addColorStop(1, 'rgba(255,190,40,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
    ctx.rotate(spin); ctx.fillStyle = 'rgba(255,228,130,0.32)';
    for (let i = 0; i < 8; i++) { ctx.rotate(Math.PI / 4); ctx.beginPath(); ctx.moveTo(-r * 0.1, 0); ctx.lineTo(0, -r * (i % 2 ? 0.95 : 1.25)); ctx.lineTo(r * 0.1, 0); ctx.closePath(); ctx.fill(); }
    ctx.restore();
  }
  function drawDadEntity() {
    if (dive || meadow) return; // the dive and the meadow draw him themselves
    if (dad.star > 0) {
      const k = Math.min(1, (1.4 - dad.star) * 6) * Math.min(1, dad.star * 2);
      const inFelt = dad.inPlane && flight && feltPlaneOn(); // in the felt plane the burst sits behind the middle of the (bigger) plane
      const size = 48 * S * (0.6 + 0.4 * k) * (inFelt ? 2 : 1);
      const sx = inFelt ? flight.plane.x : dad.x, sy = inFelt ? planeCenterY() : GROUND - DAD.h / 2 - dad.jump - dad.lift;
      if (feltReady()) softStar(sx, sy, size * 0.56, Math.min(1, k), performance.now() / 900); // the felt look gets a warm glow, not pixels
      else {
        starG.clearRect(0, 0, 48, 48);
        drawStarburst(starG, 48, performance.now() / 900);
        ctx.globalAlpha = Math.min(1, k);
        ctx.drawImage(starOff, Math.round(sx - size / 2), Math.round(sy - size / 2), size, size);
        ctx.globalAlpha = 1;
      }
    }
    if (dad.inPlane) return; // he's drawn inside the plane
    if (carry) return drawCarried();
    if (dad.lift < 5) shadow(dad.x, DAD.w * 0.7, dad.jump);
    if (customImg) {
      const h = dad.kind === 'sleep' ? DAD.h * 0.8 : DAD.h;
      const w = h * customImg.width / customImg.height;
      const bob = dad.kind === 'walk' ? (dad.frame % 2) * 3 : dad.breath ? 2 : 0;
      const x = dad.x - w / 2, y = GROUND - h - dad.jump - dad.lift - bob;
      ctx.save(); ctx.imageSmoothingEnabled = true;
      if (dad.dir < 0) { ctx.translate(x + w, y); ctx.scale(-1, 1); ctx.drawImage(customImg, 0, 0, w, h); } else ctx.drawImage(customImg, x, y, w, h);
      ctx.restore(); ctx.imageSmoothingEnabled = false;
      return;
    }
    if (feltDad()) return drawFeltDad();
    if (dad.arm || Math.abs(dad.rear || 0) > 0.01) return blitDisco();
    blit(dadOff, dadG, drawDad, dad, dad.x, DAD.w, DAD.h, dad.jump + dad.lift, dad.dir);
  }
  // any felt cut-out: feet at the ground, centred on cx, h pixels tall; tilt rocks it around its feet, sx/sy squash and stretch it from its feet
  function drawFeltArt(img, cx, h, jump, dir, tilt = 0, sink = 0, sx = 1, sy = 1) {
    const w = h * img.width / img.height;
    ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.translate(Math.round(cx), Math.round(GROUND - jump + sink));
    if (dir < 0) ctx.scale(-1, 1);
    if (tilt) ctx.rotate(tilt);
    if (sx !== 1 || sy !== 1) ctx.scale(sx, sy);
    ctx.drawImage(img, -w / 2, -h, w, h);
    ctx.restore(); ctx.imageSmoothingEnabled = false;
  }
  const FELT_KID_H = 96, FELT_BUN_H = 132;
  const TRIKE = { h: 62, seatX: 17, seatY: 12, lean: 0.07 }; // the trike's height, and where a twin sits on it
  // a felt twin: toddler waddle while she walks (side view), three-quarter view when she stands
  function drawFeltKit(k) {
    if (!feltReady()) return false;
    const who = k.twin === 0 ? 'sussie' : 'mimi';
    const side = felt.art[`kit-${who}-side`], q = felt.art[`kit-${who}-34`] || side;
    if (!side) return false;
    const walking = k.kind === 'walk';
    const t = k.ft * Math.PI / 2;
    if (k.ride) {
      const trike = felt.art['prop-trike'];
      if (!trike) return false;
      // the trike faces the way she rides; she sits on its saddle (behind its middle), leaning to the handlebars, and it is drawn over her legs
      shadow(k.x, 90, k.jump);
      drawFeltArt(side, k.x - k.dir * TRIKE.seatX, FELT_KID_H, k.jump + TRIKE.seatY + Math.abs(Math.sin(t)) * 1.5, k.dir, TRIKE.lean);
      drawFeltArt(trike, k.x, TRIKE.h, k.jump, k.dir, 0, 3);
      return true;
    }
    shadow(k.x, 44, k.jump);
    if (walking) drawFeltArt(side, k.x, FELT_KID_H, k.jump + Math.abs(Math.sin(t)) * 4, k.dir, Math.sin(t) * 0.09, 3);
    else drawFeltArt(q, k.x, FELT_KID_H, k.jump + (k.breath ? 1 : 0), k.dir, 0, 3);
    return true;
  }
  function drawFeltWife() {
    const side = felt.art['bunny-side'], q = felt.art['bunny-34'] || side;
    if (!feltReady() || !side) return false;
    const w = wife;
    if (w.kind === 'walk') { // hopping along
      const hp = bunnyHop(w);
      shadow(w.x, 60, w.jump + hp.up);
      drawFeltArt(side, w.x, FELT_BUN_H, w.jump + hp.up, w.dir, hp.lean, 3, hp.sx, hp.sy);
      return true;
    }
    shadow(w.x, 60, w.jump);
    drawFeltArt(q, w.x, FELT_BUN_H, w.jump + (w.breath ? 1 : 0), w.dir, w.kind === 'kiss' || w.kind === 'hug' ? 0.08 : 0, 3);
    return true;
  }
  function drawFeltDad() {
    const pose = feltPose();
    if (pose) { // sleeping, coffee in his armchair, munching a carrot, disco
      const img = felt.art[pose], t = performance.now() / 1000;
      if (pose === 'timmy-sleep') return drawFeltArt(img, dad.x + dad.dir * 4, 70 + Math.sin(t * 1.6) * 1.5, 24, dad.dir, 0, 0);
      if (pose === 'timmy-sit') return drawFeltArt(img, dad.x + dad.dir * 6, FELT_H * 0.92, 4, dad.dir, 0, 0);
      if (pose === 'timmy-eat') return drawFeltArt(img, dad.x, FELT_H, dad.jump + Math.abs(Math.sin(t * 9)) * 2, dad.dir, 0, 3);
      return drawFeltArt(img, dad.x, FELT_H, dad.jump + dad.lift + Math.abs(Math.sin(t * 6.3)) * 7, dad.dir, Math.sin(t * 3.15) * 0.1 - (dad.rear || 0) * 0.5, 3);
    }
    // walk frames advance with the distance he covers (12 per stride); standing shows frame 0
    if (dad.kind === 'walk' && felt.lastX != null) felt.phase = (felt.phase + Math.abs(dad.x - felt.lastX) / FELT_STRIDE * 12) % 12;
    else if (dad.kind !== 'walk') felt.phase = 0;
    felt.lastX = dad.x;
    // standing still: his own standing picture (feet together), breathing and blinking, not a frozen stride
    const t = performance.now() / 1000, still = dad.kind !== 'walk' && felt.art['timmy-stand'];
    if (still) {
      if (!felt.blinkAt || t > felt.blinkAt + 0.6) felt.blinkAt = t + 2.2 + Math.random() * 3.5 - (Math.random() < 0.2 ? 2 : 0);
    }
    const blink = still && (dad.eyes === 'closed' || (t > felt.blinkAt && t < felt.blinkAt + 0.14)) && felt.art['timmy-blink'];
    const img = blink ? felt.art['timmy-blink'] : still ? felt.art['timmy-stand'] : felt.walk[Math.floor(felt.phase) % felt.walk.length];
    const h = FELT_H, w = h * img.width / img.height;
    const bob = !still && dad.kind !== 'walk' && dad.breath ? 1 : 0; // breathing
    const x = Math.round(dad.x - w / 2), y = Math.round(GROUND - h - dad.jump - dad.lift + 4 - bob);
    ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    if (still) { // a slow breath: the chest rises from the boots up, and a little sway of the whole body
      const br = Math.sin(t * 2.1), fy = y + h;
      ctx.translate(dad.x, fy); ctx.rotate(Math.sin(t * 0.55) * 0.012); ctx.scale(1 - br * 0.004, 1 + br * 0.012); ctx.translate(-dad.x, -fy);
    }
    if (dad.dir < 0) { ctx.translate(x + w, y); ctx.scale(-1, 1); ctx.drawImage(img, 0, 0, w, h); } else ctx.drawImage(img, x, y, w, h);
    ctx.restore(); ctx.imageSmoothingEnabled = false;
  }
  function render() {
    ctx.clearRect(0, 0, W, H);
    if (hugGlow > 0) { // the hug: a warm pink glow around the whole strip
      const a = Math.min(1, hugGlow / 1.2) * 0.55;
      const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(255,120,160,0)'); g.addColorStop(1, `rgba(255,120,160,${a})`);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
    drawDiscoBack();
    drawFlightBack();
    drawFurnitureBack();
    kits.forEach((k) => {
      if (drawFeltKit(k)) return;
      if (k.ride) { shadow(k.x, RIDE.w * 0.8, k.jump); blit(rideOff, rideG, drawRide, k, k.x, RIDE.w, RIDE.h, k.jump, k.dir); }
      else { shadow(k.x, KIT.w * 0.6, k.jump); blit(kitOff, kitG, drawKit, k, k.x, KIT.w, KIT.h, k.jump, k.dir); }
    });
    if (wife && !drawFeltWife()) { shadow(wife.x, BUN.w * 0.55, wife.jump); blit(bunOff, bunG, drawBunny, wife, wife.x, BUN.w, BUN.h, wife.jump, wife.dir); }
    drawDadEntity();
    drawFurnitureFront();
    drawFlightFront();
    if (dad.hunger >= 70 && mode === 'awake' && dad.kind !== 'sleep') { // little "I'm hungry" carrot bobbing over his head
      const bob = Math.sin(performance.now() / 300) * 3;
      ctx.globalAlpha = 0.9;
      if (feltUi) softCarrot(dad.x - dad.dir * 46, GROUND - FELT_H - 4 + bob, 30);
      else drawCarrotIcon(ctx, Math.round(dad.x - dad.dir * 40 - 7), Math.round(GROUND - DAD.h + 8 + bob), 3);
      ctx.globalAlpha = 1;
    }
    const soft = feltReady(); // with the felt look, confetti, puffs and crumbs are soft and round
    const dot = (x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); };
    for (const p of particles) {
      const a = 1 - p.t / p.life;
      ctx.globalAlpha = Math.max(0, a);
      if (soft && p.kind === 'heart') softHeart(p.x, p.y, 15);
      else if (soft && p.kind === 'z') softText('z', p.x, p.y, roundFont(13 + p.t * 6), '#fff8ec', 3.5);
      else if (soft && p.kind === 'lips') { ctx.globalAlpha = Math.min(1, 2.2 * (1 - p.t / p.life)); softLips(p.x, p.y, 30 + p.t * 30); }
      else if (soft && p.kind === 'note') softText('♪', p.x, p.y, roundFont(19), '#ffd66b', 3.5);
      else if (soft && p.kind === 'text') softText(p.text, p.x - 16, p.y, roundFont(15), '#ffd66b', 4.5);
      else if (p.kind === 'heart') drawHeart(ctx, Math.round(p.x), Math.round(p.y), 2);
      else if (p.kind === 'z') { ctx.fillStyle = '#ffffff'; ctx.font = `bold ${12 + p.t * 6}px ui-monospace, Menlo, monospace`; ctx.strokeStyle = '#2b1b17'; ctx.lineWidth = 3; ctx.strokeText('Z', p.x, p.y); ctx.fillText('Z', p.x, p.y); }
      else if (p.kind === 'lips') { ctx.globalAlpha = Math.min(1, 2.2 * (1 - p.t / p.life)); const sc = 3 + Math.floor(p.t * 3); drawLips(ctx, Math.round(p.x - 5 * sc), Math.round(p.y - 3 * sc), Math.round(sc)); }
      else if (p.kind === 'confetti') { ctx.fillStyle = p.color; if (soft) dot(p.x + 2.5, p.y + 2.5, 3.2); else ctx.fillRect(Math.round(p.x), Math.round(p.y), 5, 5); }
      else if (p.kind === 'cloud' && soft) { ctx.fillStyle = 'rgba(255,252,246,0.9)'; const r = 5 + p.t * 5; dot(p.x + 4, p.y + 3, r); dot(p.x + 11, p.y + 1, r * 0.75); dot(p.x - 2, p.y + 5, r * 0.6); }
      else if (p.kind === 'cloud') { ctx.fillStyle = 'rgba(255,255,255,0.85)'; const x = Math.round(p.x), y = Math.round(p.y); ctx.fillRect(x, y, 12, 6); ctx.fillRect(x + 3, y - 3, 7, 3); ctx.fillRect(x - 3, y + 2, 4, 3); }
      else if (p.kind === 'steam') { ctx.fillStyle = 'rgba(255,255,255,0.8)'; if (soft) dot(p.x + Math.sin(p.t * 6) * 3 + 2, p.y + 2, 2.6); else ctx.fillRect(Math.round(p.x + Math.sin(p.t * 6) * 3), Math.round(p.y), 4, 4); }
      else if (p.kind === 'crumb') { ctx.fillStyle = Math.random() < 0.5 ? '#ff6a2a' : '#c43d0c'; if (soft) dot(p.x + 2.5, p.y + 2.5, 2.8); else ctx.fillRect(Math.round(p.x), Math.round(p.y), 5, 5); }
      else if (p.kind === 'note') { ctx.fillStyle = '#ffd23f'; ctx.font = 'bold 18px ui-monospace, Menlo, monospace'; ctx.strokeStyle = '#2b1b17'; ctx.lineWidth = 3; ctx.strokeText('♪', p.x, p.y); ctx.fillText('♪', p.x, p.y); }
      else if (p.kind === 'text') { ctx.font = 'bold 13px ui-monospace, Menlo, monospace'; ctx.strokeStyle = '#2b1b17'; ctx.lineWidth = 4; ctx.strokeText(p.text, p.x - 16, p.y); ctx.fillStyle = '#ffd23f'; ctx.fillText(p.text, p.x - 16, p.y); }
      ctx.globalAlpha = 1;
    }
    drawDive(); // the sea covers everything while he dives
    if (meadow) meadow.draw(ctx); // and so does the meadow while he runs
  }

  // ---------- loop ----------
  let last = performance.now(), zT = 0;
  let lastErrAt = 0;
  function frame(t) {
    requestAnimationFrame(frame); // schedule first, so one error can never freeze Timmy (or leave the game's sky on screen)
    try { frameBody(t); }
    catch (err) {
      if (performance.now() - lastErrAt > 5000) { lastErrAt = performance.now(); try { api.logError(String(err && err.stack || err)); } catch {} }
      if (flight && !flight.panel && flight.phase === 'battle') { try { leaveBattle(); } catch {} } // get out of the game cleanly
      if (dive) { try { endDive(); } catch {} }
      if (meadow) { try { endMeadow(); } catch {} }
    }
  }
  function frameBody(t) {
    const dt = Math.min(0.05, (t - last) / 1000); last = t;
    syncLook();
    updatePad(dt);
    think(dt);
    updateGame(dt);
    move(dad, dt); updateVisit(dt); kits.forEach((k) => move(k, dt));
    if (wife) { const keep = wife.kind; move(wife, dt); if (keep === 'kiss' || keep === 'hug') wife.kind = keep; }
    updateWife(dt);
    updateFlight(dt);
    updateDisco(dt);
    updateDive(dt);
    updateMeadow(dt);
    updateCarry(dt);
    updateFurniture(dt);
    if (dad.kind === 'sleep') { zT -= dt; if (zT <= 0) { zT = 1.6; burst('z', dad.x + 30, GROUND - 55, 1); } }
    for (const p of particles) { p.t += dt; p.x += p.vx * dt * (p.kind === 'z' ? 0.5 : 1); p.y += p.vy * dt; if (p.kind === 'z') p.x += Math.sin(p.t * 3) * 0.4; if (p.kind === 'confetti') p.vy += 260 * dt; }
    for (let i = particles.length - 1; i >= 0; i--) if (particles[i].t > particles[i].life) particles.splice(i, 1);
    updateBubbles(dt);
    fitWindow(dt);
    render();
  }

  // ---------- start ----------
  if (isSleepTime()) {
    mode = 'sleep'; dad.kind = 'sleep';
  } else if (!st.lastMorning) wakeUp('first');
  else wakeUp(st.lastMorning === todayKey() ? 'back' : 'morning');
  requestAnimationFrame(frame);

  // preview hook (used only for screenshots in a browser)
  window.__foxFlight = () => flight;
  window.__foxLevel = (n) => { if (flight && flight.phase === 'battle') startLevel(n); };
  window.__foxCarry = () => carry;
  window.__foxBattle = () => ({ playing: !!battle.src, loaded: !!battle.buf, secs: battle.buf ? +battle.buf.duration.toFixed(1) : 0, at: battle.src ? +((actx.currentTime - battle.startAt) % battle.buf.duration).toFixed(1) : +battle.offset.toFixed(1) });
  window.__foxSt = () => st; // for automated tests
  window.__foxQuest = { questEvent, showQuests, questDay, QUESTS };
  window.__resetAudio = () => { actx = null; softOut = null; softNoise = null; }; // for automated tests: start each sound on a fresh audio context
  window.__foxAssist = { pickElevenVoice, elevenReady: () => elevenReady(), showWork, speak, askForTask, askForReminder, voiceOn: () => voiceOn() }; // for automated tests
  window.__fox = { felt, loadFelt, burst, sfx, startDive, surfaceDive, get dive() { return dive; }, startMeadow, leaveMeadow, get meadow() { return meadow; }, callTwins, findBeat, get disco() { return disco; }, props, furn, startFlying, dad, kits, startWifeVisit, get wife() { return wife; }, startVisit, endVisit, say, openMainMenu, eatCarrot, askForCarrot, drinkCoffee, openAskMenu, openPlayMenu, askFor, startGame, goToSleep, wakeUp, get mode() { return mode; }, get game() { return game; } };
})();
