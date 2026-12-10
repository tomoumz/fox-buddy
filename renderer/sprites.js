// Pixel-art sprites in the style of the fox&carrots fox: fire-red fur, white
// muzzle, cocky brows, red bandana with a white knot and a thick dark comic
// outline. Drawn tiny, scaled up crunchy.

const PAL = {
  O: '#f22414',   // fox red (sampled from the logo)
  L: '#ff5a3c',   // highlight
  D: '#cb1e10',   // shade
  C: '#ededed',   // white muzzle / inner ear / tail tip
  K: '#210200',   // outline brown-black
  W: '#ffffff',
  P: '#ff8fa3',   // blush
  M: '#5a0a05',   // open mouth
  T: '#ff7b8a',   // tongue
  B: '#8f0d05',   // bandana (deep red so it pops against his fur)
  Y: '#ffc408',   // starburst yellow
  R: '#ff6a2a',   // carrot
  R2: '#c43d0c',  // carrot ridges
  G: '#3a9d23',   // carrot leaves
  Cf: '#5b3416',  // coffee
  Wg: '#c9dcf5',  // wing feather shading
  jk: '#a8231f', jk2: '#7d1714',   // aviator: red bomber jacket
  hel: '#6b3e1f', hel2: '#8a5530', // leather helmet
  brass: '#d4a017', glass: '#bfe3f5',
  scarf: '#f3ead6', scarf2: '#d9ccb0',
  pants: '#c9a27a', boot: '#5a3418',
  Mg: '#2ec4b6',  // mug stripe
  Y2: '#ffe27a'
};

function px(g) {
  return (x, y, w, h, c) => { g.fillStyle = PAL[c] || c; g.fillRect(x, y, w, h); };
}

// Comic outline: every empty pixel touching the sprite becomes outline colour.
function outline(g, w, h) {
  const img = g.getImageData(0, 0, w, h), d = img.data;
  const a = (x, y) => (x < 0 || y < 0 || x >= w || y >= h) ? 0 : d[(y * w + x) * 4 + 3];
  const mark = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (a(x, y) > 0) continue;
    if (a(x - 1, y) > 128 || a(x + 1, y) > 128 || a(x, y - 1) > 128 || a(x, y + 1) > 128) mark.push((y * w + x) * 4);
  }
  for (const i of mark) { d[i] = 0x21; d[i + 1] = 0x02; d[i + 2] = 0x00; d[i + 3] = 255; }
  g.putImageData(img, 0, 0);
}

// ---------------- DAD (content grid 44 x 34) ----------------
// pose: { kind: 'stand'|'walk'|'sleep'|'stretch'|'sit', frame, eyes, mouth, wag, blink, breath }
function drawDad(g, pose) {
  const r = px(g);
  const f = pose.frame || 0;
  if (pose.kind === 'sleep') return drawDadSleep(r, pose);

  const walking = pose.kind === 'walk';
  const flying = pose.kind === 'fly'; // legs tucked up in the air
  const stretch = pose.kind === 'stretch';
  const sit = pose.kind === 'sit';
  const b = walking ? (f % 2) : (pose.breath ? 1 : 0);
  const w = pose.wag || 0;

  if (sit) {
    // SITTING: tail curled on the ground, haunches tucked at the back,
    // upright chest right under his head, front legs straight down.
    r(3, 28, 12, 4, 'O'); r(5, 28, 8, 1, 'L'); r(0, 27, 4, 5, 'C'); r(1, 26, 2, 1, 'C');   // tail
    r(11, 20, 13, 12, 'O'); r(12, 19, 10, 1, 'O'); r(10, 23, 1, 8, 'O'); r(13, 20, 8, 1, 'L'); // haunch
    r(11, 31, 13, 1, 'D'); r(15, 23, 4, 1, 'D'); r(14, 24, 1, 1, 'D'); r(13, 25, 1, 5, 'D');      // rounded thigh line
    r(14, 30, 7, 2, 'K');                                                                        // back paw
    r(21, 16 + b, 9, 16 - b, 'O');                                                               // upright chest
    r(23, 19 + b, 7, 8 - b, 'C'); r(24, 18 + b, 5, 1, 'C');                                      // big white chest
    r(24, 26, 1, 6, 'D'); r(25, 26, 3, 6, 'O'); r(28, 26, 1, 6, 'D'); r(29, 26, 3, 6, 'O');      // front legs
    r(25, 30, 3, 2, 'K'); r(29, 30, 3, 2, 'K');                                                  // socks
  } else {
  // big bushy tail with white tip
  r(8, 17, 3, 4, 'O');
  r(3, 13 + w, 7, 7, 'O');
  r(4, 14 + w, 5, 1, 'L');
  r(2, 19 + w, 2, 1, 'O');
  r(1, 11 + w, 4, 5, 'O');
  r(0, 10 + w, 3, 3, 'C');

  // legs
  const lift = (i) => (walking ? ((f + i) % 2) : 0);
  const legs = [[10, 0], [14, 1], [20, 1], [24, 0]];
  legs.forEach(([x, phase], i) => {
    if (pose.arm && i === 3) return; // disco: his near front leg is up in the air (drawn by drawDiscoArm)
    const l = lift(phase);
    const fx = stretch && i >= 2 ? x + 2 : x;
    const h = 6 - l - (flying ? 2 : 0);
    r(fx, 26, 3, h, pose.aviator ? 'pants' : i < 2 ? 'D' : 'O');
    r(fx, 26 + h - 2, 3, 2, pose.aviator ? 'boot' : 'K');
    if (pose.aviator) r(fx - (i >= 2 ? 0 : 0), 26 + h - 1, 4, 1, 'boot');
  });

  // body
  r(9, 17 + b, 17, 9, 'O');
  r(11, 17 + b, 13, 1, 'L');
  r(10, 25 + b, 15, 1, 'D');
  r(14, 22 + b, 10, 3, 'C');
  if (pose.aviator) { // red bomber jacket with a gold zip, pockets and knitted cuffs
    r(10, 17 + b, 16, 8, 'jk'); r(10, 24 + b, 16, 2, 'jk2'); r(23, 18 + b, 1, 6, 'brass');
    r(13, 20 + b, 4, 3, 'jk2'); r(14, 20 + b, 2, 1, 'brass'); r(18, 20 + b, 4, 3, 'jk2');
  }
  }

  const hy = (stretch ? 4 : 0) + (sit ? 3 : 0) + b;
  // ears with white insides (front ear taller, like the logo)
  r(22, 3 + hy, 4, 6, 'O'); r(23, 1 + hy, 2, 2, 'O'); r(23, 4 + hy, 2, 4, 'C');
  r(29, 2 + hy, 4, 7, 'O'); r(30, 0 + hy, 2, 2, 'O'); r(30, 3 + hy, 2, 5, 'C');
  // skull + spiky tufts
  r(21, 8 + hy, 13, 10, 'O');
  r(26, 5 + hy, 1, 3, 'O'); r(27, 4 + hy, 1, 4, 'O'); r(28, 6 + hy, 1, 2, 'O');
  r(19, 13 + hy, 2, 1, 'O'); r(20, 11 + hy, 1, 2, 'O'); r(20, 15 + hy, 1, 2, 'O');
  r(23, 8 + hy, 7, 1, 'L');
  // white muzzle (cheeks through snout)
  r(24, 14 + hy, 11, 4, 'C');
  r(33, 10 + hy, 4, 1, 'O');
  r(33, 11 + hy, 6, 5, 'C');
  r(30, 13 + hy, 3, 1, 'C');
  // nose: big, dark, shiny
  r(38, 10 + hy, 3, 3, 'K'); r(39, 10 + hy, 1, 1, 'L');
  r(36, 13 + hy, 1, 1, 'K'); // whisker dot
  // eye: white with pupil, cocky brow slanting toward the snout
  const eyes = pose.blink ? 'closed' : (pose.eyes || 'open');
  if (eyes === 'open') { r(28, 9 + hy, 4, 3, 'W'); r(30, 10 + hy, 2, 2, 'K'); }
  else if (eyes === 'closed') { r(28, 10 + hy, 4, 1, 'K'); }
  else if (eyes === 'happy') { r(28, 10 + hy, 1, 1, 'K'); r(29, 9 + hy, 2, 1, 'K'); r(31, 10 + hy, 1, 1, 'K'); }
  else if (eyes === 'wink') { r(28, 10 + hy, 4, 1, 'K'); r(29, 9 + hy, 2, 1, 'K'); }
  r(27, 7 + hy, 2, 1, 'K'); r(29, 8 + hy, 3, 1, 'K');
  // mouth: cheeky smirk, or open when talking
  if (pose.mouth) {
    r(29, 15 + hy, 7, 3, 'M'); r(30, 17 + hy, 4, 1, 'T'); r(30, 15 + hy, 5, 1, 'W');
  } else {
    r(29, 15 + hy, 1, 1, 'K'); r(30, 16 + hy, 6, 1, 'K'); // grin
    r(31, 15 + hy, 4, 1, 'W'); // teeth peeking
  }
  // snack time: a carrot that gets shorter with every bite (carrotBites 0..3)
  if (pose.carrotBites != null && pose.carrotBites < 4) {
    // bitten end in his mouth, leafy top sticking out in front
    const len = 8 - pose.carrotBites * 2, x0 = 41 - len;
    r(x0, 15 + hy, len, 3, 'R'); r(x0, 16 + hy, 1, 1, 'R2');
    if (len > 2) r(x0 + 2, 15 + hy, 1, 3, 'R2'); if (len > 5) r(x0 + 5, 15 + hy, 1, 3, 'R2');
    r(41, 14 + hy, 1, 1, 'G'); r(42, 13 + hy, 1, 2, 'G'); r(42, 16 + hy, 2, 1, 'G'); r(43, 14 + hy, 1, 2, 'G');
  }
  // morning coffee mug: held low (coffee 1) or at his mouth for a sip (coffee 2)
  if (pose.coffee) {
    const my = pose.coffee === 2 ? 13 + hy : 18 + hy, mx = pose.coffee === 2 ? 34 : 32;
    r(mx, my, 5, 6, 'W'); r(mx, my, 5, 1, 'Cf'); r(mx + 1, my + 3, 3, 1, 'Mg');
    r(mx - 1, my + 1, 1, 3, 'W'); // handle
  }
  // 🪽 wings on his back, flapping between up (flap 0) and down (flap 1)
  if (pose.wings) {
    if (!pose.flap) {
      r(13, 12, 9, 6, 'W'); r(11, 8, 9, 4, 'W'); r(9, 4, 8, 4, 'W'); r(7, 1, 7, 3, 'W');
      r(10, 7, 7, 1, 'Wg'); r(12, 11, 8, 1, 'Wg'); r(8, 3, 5, 1, 'Wg');
    } else {
      // wing stretched straight back, above his back, so its shape stays clear
      r(14, 12, 8, 5, 'W'); r(8, 11, 8, 4, 'W'); r(3, 10, 6, 3, 'W'); r(0, 9, 4, 2, 'W');
      r(4, 12, 10, 1, 'Wg'); r(9, 14, 8, 1, 'Wg'); r(2, 11, 3, 1, 'Wg');
    }
  }
  const sy = 17 + hy - (stretch ? 2 : 0);
  if (pose.aviator) {
    // leather flying helmet with brass goggles on the forehead, ears poking out
    r(21, 6 + hy, 12, 3, 'hel'); r(22, 6 + hy, 10, 1, 'hel2'); r(21, 9 + hy, 3, 6, 'hel'); r(22, 14 + hy, 2, 2, 'brass');
    r(23, 4 + hy, 4, 3, 'brass'); r(28, 4 + hy, 4, 3, 'brass'); r(24, 5 + hy, 2, 1, 'glass'); r(29, 5 + hy, 2, 1, 'glass'); r(27, 5 + hy, 1, 1, 'brass');
    // cream scarf, its ends flapping behind him
    const fl = (f + (pose.breath ? 1 : 0)) % 2;
    r(20, sy, 9, 3, 'scarf'); r(20, sy + 2, 9, 1, 'scarf2');
    r(13, sy - 1 + fl, 8, 2, 'scarf'); r(9, sy + 1 - fl, 5, 2, 'scarf'); r(9, sy + 2 - fl, 4, 1, 'scarf2');
    return;
  }
  // red bandana with white knot
  r(20, sy, 9, 3, 'B');
  r(20, sy + 1, 9, 1, 'K');
  r(21, sy, 2, 1, 'L');
  r(walking && f % 2 ? 25 : 26, sy + 3, 2, 2, 'W'); r(27, sy + 2, 1, 1, 'W');
}

// 🕺 Disco arm, drawn in Timmy's grid on top of drawDad (it may reach outside his
// usual 44x34 box, so it's drawn on a bigger canvas).
//   'up'   = arm raised, paw pointing at the sky
//   'down' = arm swept low across the body, paw pointing at the floor
function drawDiscoArm(g, arm) {
  const r = px(g);
  if (arm === 'up') {
    // his near front leg lifts from the shoulder and points up, ending just above his ears
    for (let i = 0; i <= 7; i++) r(23 - Math.round(i * 6 / 7), 21 - i, 3, 3, i % 3 === 2 ? 'D' : 'O');
    r(17, 2, 3, 13, 'O'); r(17, 2, 1, 13, 'L');                            // behind his head, so it doesn't hide in his ears
    r(17, -1, 3, 3, 'K'); r(18, -4, 1, 3, 'K');                            // paw + pointing finger, just above the ears
  } else if (arm === 'down') {
    // the same leg swept low and forward, paw pointing at the floor
    for (let i = 0; i <= 8; i++) r(25 + i, 21 + Math.round(i * 0.6), 3, 3, i % 4 === 3 ? 'D' : 'O');
    r(34, 27, 3, 2, 'K'); r(37, 28, 2, 1, 'K');
  }
}

function drawDadSleep(r, pose) {
  const b = pose.breath ? 1 : 0;
  r(9, 21 - b, 22, 11 + b, 'O');
  r(11, 20 - b, 18, 1, 'O');
  r(12, 21 - b, 14, 1, 'L');
  r(9, 31, 22, 1, 'D');
  // tail wrapped around front
  r(5, 27, 24, 5, 'O');
  r(6, 28, 20, 1, 'L');
  r(2, 26, 5, 6, 'C');
  r(1, 28, 1, 3, 'C');
  // head tucked in
  r(24, 20 - b, 11, 10 + b, 'O');
  r(25, 17 - b, 3, 3, 'O'); r(26, 18 - b, 1, 2, 'C');
  r(30, 17 - b, 3, 3, 'O'); r(31, 18 - b, 1, 2, 'C');
  r(26, 25, 9, 4, 'C');
  r(34, 23, 4, 4, 'C');
  r(37, 23, 2, 2, 'K');
  r(28, 23, 3, 1, 'K'); // closed eye
  r(27, 22, 4, 1, 'D');
  r(21, 24, 3, 5, 'B'); r(22, 29, 2, 1, 'W');
}

// ---------------- TWINS (content grid 22 x 23) ----------------
// Sussie & Mimi: identical 3-year-old twins with big dark-brown eyes and a high
// puff of brown curls, in matching teddy-fleece jackets and white trousers.
// The only difference: Sussie's red headband, Mimi's white bow.
const KIDPAL = { hair: '#4a220e', hair2: '#9a5526', hair3: '#c98a4b', eye: '#3a1a0a', red: '#c8102e', shine: '#ff6b81',
  fl: '#a88663', fl2: '#86684a', fl3: '#c9ab88', zip: '#5b6f8a', pt: '#f3eee6', pt2: '#d8d0c4', shoe: '#2b2b33', bow: '#ffffff', bow2: '#d9d4cc' };
function kidPx(g) { const r0 = px(g); return (x, y, w, h, c) => r0(x, y + 3, w, h, KIDPAL[c] || c); }
function ring(r, x, y, c, mid) { r(x, y, 3, 1, c); r(x, y + 2, 3, 1, c); r(x, y + 1, 1, 1, c); r(x + 2, y + 1, 1, 1, c); r(x + 1, y + 1, 1, 1, mid); }

// pose.kind: 'stand' | 'walk' | 'ride' (sitting on her trike, pedalling: frame 0-3)
function drawKit(g, pose) {
  const r = kidPx(g);
  const f = pose.frame || 0;
  const walking = pose.kind === 'walk', riding = pose.kind === 'ride';
  const b = walking ? (f % 2) : (pose.breath && !riding ? 1 : 0);
  const w = pose.wag || 0;
  // tail peeking out under the jacket
  r(3, 12, 2, 2, 'O'); r(1, 10 + w, 3, 3, 'O'); r(0, 9 + w, 2, 2, 'C');
  if (!riding) {
    // white trousers, little dark shoes
    const l1 = walking ? f % 2 : 0, l2 = walking ? (f + 1) % 2 : 0;
    r(5, 16, 2, 3 - l1, 'pt2'); r(5, 18 - l1, 3, 1, 'shoe');
    r(10, 16, 2, 3 - l2, 'pt'); r(10, 18 - l2, 3, 1, 'shoe');
  }
  // teddy-fleece jacket with a zip and a fluffy collar
  r(4, 11 + b, 9, 5, 'fl'); r(4, 15 + b, 9, 1, 'fl2'); r(12, 12 + b, 1, 4, 'zip');
  r(5, 12 + b, 1, 1, 'fl3'); r(8, 13 + b, 1, 1, 'fl3'); r(6, 14 + b, 1, 1, 'fl2'); r(10, 12 + b, 1, 1, 'fl2'); r(9, 15 + b, 1, 1, 'fl3');
  r(9, 10 + b, 5, 2, 'fl3'); r(10, 10 + b, 1, 1, 'fl');
  // sleeve (reaching for the handlebar when riding)
  if (riding) { r(10, 12, 7, 2, 'fl'); r(11, 13, 5, 1, 'fl2'); r(17, 12, 2, 2, 'C'); }
  else { r(8, 12 + b, 3, 3, 'fl2'); r(8, 15 + b, 2, 1, 'C'); }
  if (riding) {
    // knees up, feet reaching the pedals on the front wheel (far leg darker)
    const ped = [[0, 0], [1, 1], [0, 2], [-1, 1]];
    const legs = [[ped[(f + 2) % 4], 'pt2'], [ped[f % 4], 'pt']];
    for (const [[px2, py2], c] of legs) {
      r(9, 15, 8, 2, c);
      for (let t = 0; t < 4; t++) r(16 + t + Math.round(px2 * t / 3), 16 + t + Math.round(py2 * t / 3), 2, 2, c);
      r(19 + px2, 20 + py2, 3, 1, 'shoe'); r(20 + px2, 19 + py2, 2, 1, 'shoe');
    }
  }
  // big toddler head with white muzzle like dad
  const hy = b;
  r(10, 4 + hy, 9, 8, 'O'); r(11, 9 + hy, 7, 3, 'C'); r(18, 7 + hy, 3, 3, 'C'); r(20, 7 + hy, 1, 1, 'K');
  // high curly puff bun
  ring(r, 11, -3 + hy, 'hair2', 'hair'); ring(r, 14, -4 + hy, 'hair', 'hair3'); ring(r, 16, -2 + hy, 'hair2', 'hair');
  ring(r, 12, -1 + hy, 'hair', 'hair3'); ring(r, 10, 0 + hy, 'hair', 'hair2'); ring(r, 15, 0 + hy, 'hair2', 'hair');
  r(13, 2 + hy, 3, 2, 'hair'); r(14, 3 + hy, 1, 1, 'hair3');
  // ears poking out beside the bun
  r(9, 2 + hy, 2, 3, 'O'); r(9, 3 + hy, 1, 1, 'C'); r(9, 2 + hy, 1, 1, 'K');
  r(18, 2 + hy, 2, 3, 'O'); r(19, 3 + hy, 1, 1, 'C'); r(19, 2 + hy, 1, 1, 'K');
  // ringlets by the cheek + a wisp on the forehead
  r(10, 5 + hy, 1, 1, 'hair'); r(9, 6 + hy, 1, 2, 'hair2'); r(10, 8 + hy, 1, 1, 'hair'); r(16, 4 + hy, 1, 1, 'hair2');
  // the only difference between them
  if (pose.acc === 'headband') { r(11, 3 + hy, 7, 2, 'red'); r(12, 3 + hy, 2, 1, 'shine'); r(16, 3 + hy, 1, 1, 'shine'); r(10, 2 + hy, 2, 2, 'red'); }
  else { // a big white bow on the back of her bun
    r(8, -2 + hy, 3, 3, 'bow'); r(12, -2 + hy, 3, 3, 'bow'); r(11, -1 + hy, 1, 1, 'bow2');
    r(8, 0 + hy, 3, 1, 'bow2'); r(12, 0 + hy, 3, 1, 'bow2'); r(10, 1 + hy, 1, 2, 'bow'); r(12, 1 + hy, 1, 2, 'bow');
  }
  // big, soft dark-brown eyes
  const eyes = pose.blink ? 'closed' : (pose.eyes || 'open');
  if (eyes === 'open') { r(14, 5 + hy, 3, 3, 'W'); r(15, 5 + hy, 2, 3, 'eye'); r(15, 5 + hy, 1, 1, 'W'); r(14, 4 + hy, 3, 1, 'K'); r(17, 4 + hy, 1, 1, 'K'); }
  else if (eyes === 'happy') { r(14, 6 + hy, 1, 1, 'K'); r(15, 5 + hy, 2, 1, 'K'); r(17, 6 + hy, 1, 1, 'K'); }
  else { r(14, 6 + hy, 3, 1, 'K'); r(17, 5 + hy, 1, 1, 'K'); }
  r(13, 10 + hy, 1, 1, 'P');
  if (pose.mouth) r(17, 11 + hy, 3, 1, 'M'); else { r(17, 11 + hy, 2, 1, 'K'); r(16, 10 + hy, 1, 1, 'K'); }
}

// ---------------- TRIKE (content grid 32 x 34) ----------------
// Their little trikes: big blue front wheel, two small blue back wheels,
// yellow frame, red seat and a blue footboard. The twin sits on top, pedalling.
const TRIKEPAL = { tire: '#1d4fd8', tire2: '#163a9e', hub: '#ffd23f', frame: '#ffd23f', frame2: '#d9a90f', seat: '#e0252f', seat2: '#a8141c', board: '#2f6ff0', grip: '#1d4fd8', bell: '#c0c6cc' };
function trikePx(g) { const r0 = px(g); return (x, y, w, h, c) => r0(x, y, w, h, TRIKEPAL[c] || c); }
function wheel(r, cx, cy, R, f) {
  r(cx - R + 1, cy - R, 2 * R - 1, 1, 'tire'); r(cx - R + 1, cy + R, 2 * R - 1, 1, 'tire');
  r(cx - R, cy - R + 1, 1, 2 * R - 1, 'tire'); r(cx + R, cy - R + 1, 1, 2 * R - 1, 'tire');
  r(cx - R + 1, cy - R + 1, 2 * R - 1, 2 * R - 1, 'tire2');
  r(cx - R + 2, cy - R + 2, 2 * R - 3, 2 * R - 3, 'W');
  const sp = [[1, 0], [1, 1], [0, 1], [-1, 1]][f % 4]; // spokes turn as she pedals
  for (let k = -R + 2; k <= R - 2; k++) r(cx + sp[0] * k, cy + sp[1] * k, 1, 1, 'tire2');
  r(cx - 1, cy - 1, 3, 3, 'hub');
}
function drawRide(g, pose) {
  const r = trikePx(g);
  const f = pose.frame || 0;
  // back wheels (far one a touch darker, peeking out)
  wheel(r, 5, 29, 3, f); r(9, 25, 3, 2, 'tire2');
  // footboard and frame
  r(2, 24, 11, 2, 'board'); r(3, 26, 9, 1, 'tire2');
  r(11, 23, 12, 2, 'frame'); r(12, 25, 9, 1, 'frame2');
  r(21, 18, 2, 7, 'frame'); r(23, 20, 2, 5, 'frame2');
  // big front wheel
  wheel(r, 24, 28, 5, f);
  // handlebar + bell
  r(19, 17, 6, 2, 'frame'); r(18, 17, 2, 2, 'grip'); r(24, 16, 2, 2, 'bell');
  // red seat
  r(8, 21, 8, 2, 'seat'); r(9, 23, 6, 1, 'seat2');
  // the twin, sitting on the seat
  g.save(); g.translate(1, 2);
  drawKit(g, Object.assign({}, pose, { kind: 'ride' }));
  g.restore();
}

// ---------------- CHILI PEPPER (content grid 26 x 32) ----------------
// A cute white bunny: long ears with pink insides, big lashy eyes, rosy cheeks,
// red lips and a little red chili-pepper clip on her ears.
const BUNPAL = { F: '#ffffff', F2: '#ece3ea', E: '#ff9fb8', eye: '#2a1420', lip: '#e0254a', chili: '#e01e1e', chili2: '#ff5a4a', stem: '#3a9d23', blush: '#ffb3c6' };
function bunPx(g) { const r0 = px(g); return (x, y, w, h, c) => r0(x, y, w, h, BUNPAL[c] || c); }
// pose.kind: 'stand' | 'walk' (graceful little steps, no hopping) | 'kiss' | 'hug'
function drawBunny(g, pose) {
  const r = bunPx(g);
  const walking = pose.kind === 'walk';
  const step = walking ? (pose.frame || 0) % 2 : 0;
  const b = walking ? step : (pose.breath ? 1 : 0); // gentle 1-pixel sway while walking
  // fluffy tail
  r(3, 20, 4, 4, 'F2'); r(2, 21, 1, 2, 'F2');
  // feet: take turns stepping forward while she walks
  if (step) { r(6, 28, 7, 3, 'F'); r(6, 30, 7, 1, 'F2'); r(16, 29, 4, 2, 'F'); }
  else { r(4, 28, 8, 3, 'F'); r(4, 30, 8, 1, 'F2'); r(13, 29, 5, 2, 'F'); }
  // round body + belly
  r(6, 17 + b, 13, 11 - b, 'F'); r(7, 16 + b, 10, 1, 'F'); r(6, 27, 13, 1, 'F2'); r(11, 20 + b, 7, 6, 'F2');
  // head
  const hy = b;
  r(11, 8 + hy, 11, 10, 'F'); r(12, 7 + hy, 8, 1, 'F'); r(21, 12 + hy, 3, 5, 'F');
  // long ears
  r(12, 0 + hy, 3, 8, 'F'); r(13, 1 + hy, 1, 6, 'E');
  r(16, 1 + hy, 3, 7, 'F'); r(17, 2 + hy, 1, 5, 'E'); r(19, 0 + hy, 1, 2, 'F');
  // chili-pepper hair clip
  r(14, 7 + hy, 4, 2, 'chili'); r(18, 8 + hy, 1, 1, 'chili'); r(15, 7 + hy, 2, 1, 'chili2'); r(13, 7 + hy, 1, 1, 'stem'); r(12, 6 + hy, 1, 1, 'stem');
  // nose, cheek, lips
  r(23, 12 + hy, 1, 1, 'E');
  r(18, 14 + hy, 2, 1, 'blush'); if (pose.blush > 0) { r(17, 14 + hy, 4, 2, 'blush'); }
  if (pose.kind === 'kiss') { r(22, 15 + hy, 2, 2, 'lip'); r(23, 15 + hy, 1, 1, 'chili2'); }
  else if (pose.mouth) { r(21, 15 + hy, 2, 2, 'lip'); }
  else { r(21, 15 + hy, 2, 1, 'lip'); }
  // big eyes with lashes (closed for kisses and hugs)
  const closed = pose.blink || pose.kind === 'kiss' || pose.kind === 'hug';
  if (closed) { r(17, 12 + hy, 3, 1, 'eye'); r(20, 11 + hy, 1, 1, 'eye'); }
  else { r(17, 10 + hy, 3, 3, 'eye'); r(17, 10 + hy, 1, 1, 'W'); r(18, 12 + hy, 1, 1, 'W'); r(20, 9 + hy, 1, 1, 'eye'); r(17, 9 + hy, 3, 1, 'eye'); }
  // arms
  if (pose.kind === 'hug') { r(17, 17 + hy, 6, 2, 'F'); r(22, 14 + hy, 2, 4, 'F'); r(15, 18 + hy, 3, 2, 'F2'); r(14, 15 + hy, 2, 4, 'F2'); } // arms open for a hug
  else if (pose.kind === 'kiss') { r(18, 17 + hy, 3, 2, 'F'); r(21, 15 + hy, 2, 2, 'F'); }                                                     // hand to lips
  else { r(15, 19 + hy, 2, 5, 'F2'); }
}
// a big pixel kiss mark 💋
function drawLips(g, x, y, s, color = '#e0254a') {
  const rr = (a, b, w, h, c) => { g.fillStyle = c; g.fillRect(x + a * s, y + b * s, w * s, h * s); };
  rr(1, 0, 3, 1, color); rr(6, 0, 3, 1, color); rr(0, 1, 10, 2, color); rr(4, 1, 2, 1, '#ff7a90');
  rr(0, 3, 10, 1, '#9e1030'); rr(1, 4, 8, 2, color); rr(3, 6, 4, 1, color); rr(2, 4, 2, 1, '#ff7a90');
}

// ---------------- THE PLANE ✈️ (content grid 70 x 37) ----------------
// A vintage blue-and-cream propeller plane, facing right, with Captain Timmy
// (leather helmet, brass goggles, flapping cream scarf, red jacket) in the cockpit.
const PLANEPAL = { body: '#2f6f8f', body2: '#235670', body3: '#4f8fae', cream: '#efe6d2', cream2: '#d6c9ad', dark: '#3a3a46',
  prop: '#5a5a66', blur: '#d8d8e0', cu: '#b87333', lea: '#6b3e1f', lea2: '#8a5530' };
function drawPlane(g, pose) {
  const r = (x, y, w, h, c) => { g.fillStyle = PLANEPAL[c] || PAL[c] || c; g.fillRect(x, y, w, h); };
  const f = pose.frame || 0;
  // scarf streaming behind the cockpit
  const sw = f % 2;
  r(27, 12, 5, 2, 'scarf'); r(23, 11 + sw, 5, 2, 'scarf'); r(19, 12 - sw, 5, 2, 'scarf'); r(16, 11 + sw, 4, 1, 'scarf2'); // short wavy streamer
  // tail fin + stabiliser
  r(5, 7, 8, 12, 'body'); r(5, 7, 8, 3, 'cream'); r(4, 9, 1, 8, 'body2');
  r(1, 20, 14, 3, 'body2'); r(1, 20, 4, 3, 'cream');
  // fuselage with rivets
  r(8, 17, 46, 10, 'body'); r(10, 16, 40, 1, 'body3'); r(8, 25, 46, 2, 'body2'); r(12, 18, 36, 1, 'body3');
  for (let x = 14; x < 50; x += 6) { r(x, 21, 1, 1, 'body3'); r(x + 3, 24, 1, 1, 'body3'); }
  // Captain Timmy
  if (pose.pilot) {
    r(31, 12, 11, 3, 'jk');                                                    // jacket shoulders
    r(32, 4, 11, 10, 'O');                                                     // head
    r(32, 1, 3, 4, 'O'); r(33, 2, 1, 2, 'C'); r(38, 0, 3, 5, 'O'); r(39, 1, 1, 3, 'C'); // ears
    r(31, 3, 11, 4, 'hel'); r(32, 3, 9, 1, 'hel2'); r(31, 7, 3, 6, 'hel'); r(32, 12, 2, 2, 'brass'); // helmet + strap
    r(33, 2, 3, 3, 'brass'); r(37, 2, 3, 3, 'brass'); r(34, 3, 1, 1, 'glass'); r(38, 3, 1, 1, 'glass'); // goggles
    r(39, 8, 7, 5, 'C'); r(41, 7, 4, 1, 'O'); r(45, 8, 2, 2, 'K');              // muzzle + nose
    if (pose.happy) { r(37, 8, 1, 1, 'K'); r(38, 7, 1, 1, 'K'); r(39, 8, 1, 1, 'K'); } else { r(37, 7, 2, 2, 'W'); r(38, 8, 1, 1, 'K'); }
    r(36, 6, 3, 1, 'K');                                                       // cocky brow
    r(40, 11, 1, 1, 'K'); r(41, 12, 3, 1, 'K');                                // grin
    r(33, 13, 9, 2, 'scarf');                                                  // scarf around his neck
  }
  // cockpit rim + windscreen
  r(28, 14, 18, 3, 'lea'); r(28, 14, 18, 1, 'lea2');
  r(46, 9, 2, 8, 'glass'); r(45, 12, 1, 5, 'glass');
  // cream nose cowl, copper exhausts, spinner
  r(50, 15, 10, 13, 'cream'); r(50, 15, 10, 1, 'cream2'); r(51, 26, 9, 2, 'cream2');
  r(52, 21, 3, 2, 'cu'); r(56, 21, 3, 2, 'cu');
  r(60, 18, 4, 7, 'dark');
  // propeller: still blade, or a spinning blur
  if (!pose.spin) { r(63, 5, 3, 31, 'prop'); r(63, 5, 3, 3, 'cream'); r(63, 33, 3, 3, 'cream'); }
  else if (f % 2) { r(64, 6, 1, 29, 'blur'); r(63, 15, 3, 12, 'prop'); }
  else { r(64, 9, 1, 23, 'blur'); r(63, 6, 3, 4, 'prop'); r(63, 31, 3, 4, 'prop'); }
  // wing
  r(24, 25, 26, 4, 'body2'); r(26, 29, 22, 2, 'body2'); r(44, 25, 6, 6, 'cream');
  // landing gear when on the ground
  if (pose.gear) { r(31, 31, 2, 3, 'dark'); r(29, 33, 6, 4, 'dark'); r(30, 34, 4, 2, 'prop'); r(9, 27, 2, 4, 'dark'); r(8, 30, 4, 3, 'dark'); }
}
// enemy carrot 🥕 (grid 22 x 11), flying left, grumpy, leafy "propeller" at the back
function drawEnemyCarrot(g, pose) {
  const r = (x, y, w, h, c) => { g.fillStyle = PAL[c] || c; g.fillRect(x, y, w, h); };
  const f = pose.frame || 0;
  const gold = !!pose.golden; // the special power-up carrot: shiny gold, happy face, white leaves
  const B = gold ? '#ffd23f' : 'R', B2 = gold ? '#e0a800' : 'R2';
  r(0, 5, 2, 2, B); r(2, 4, 3, 4, B); r(5, 3, 11, 6, B); r(6, 2, 9, 1, B); r(6, 9, 9, 1, B);
  r(8, 3, 1, 6, B2); r(12, 3, 1, 6, B2); r(4, 6, 2, 1, B2);
  if (gold) { r(6, 3, 2, 2, '#fffbe0'); r(9, 4, 2, 2, 'K'); r(9, 4, 1, 1, 'W'); r(10, 7, 3, 1, 'K'); r(3, 1, 1, 3, '#ffffff'); r(2, 2, 3, 1, '#ffffff'); } // shine, happy eye, smile, sparkle
  else { r(9, 4, 3, 3, 'W'); r(9, 5, 2, 2, 'K'); r(8, 3, 4, 1, 'K'); }        // grumpy eye + brow
  if (pose.armored) { r(5, 1, 11, 2, '#8a8f99'); r(6, 0, 9, 1, '#b5bac4'); r(14, 3, 2, 1, '#8a8f99'); } // tin helmet: takes two hits
  if (pose.shooter) { r(1, 6, 2, 1, '#5a3418'); }                                                  // seed-spitter
  const Lf = gold ? '#fff3b0' : 'G';
  if (f % 2) { r(16, 1, 5, 2, Lf); r(16, 5, 6, 2, Lf); r(16, 9, 5, 2, Lf); }  // whirring leaves
  else { r(16, 2, 4, 2, Lf); r(16, 5, 5, 2, Lf); r(16, 8, 4, 2, Lf); r(20, 4, 2, 4, Lf); }
}

// ---------------- FURNITURE & TOYS ----------------
const PROPPAL = {
  ch: '#3f6fb5', ch2: '#2d528a', ch3: '#5a8be0', wd: '#8a5a2b', wd2: '#6b4220',
  mat: '#f4f1ea', q: '#d9364f', q2: '#ff8fa3', pil: '#fff6e0',
  bk1: '#ffd23f', bk2: '#2ec4b6', bk3: '#9b5de5', bear: '#a8703c', bear2: '#7a4f25', duck: '#ffd23f', beak: '#ff8c1a'
};
function propPx(g) { const r0 = px(g); return (x, y, w, h, c) => r0(x, y, w, h, PROPPAL[c] || c); }

// cozy armchair (grid 34 x 26)
function drawChair(g) {
  const r = propPx(g);
  r(5, 0, 24, 16, 'ch'); r(6, 1, 22, 2, 'ch3'); r(9, 4, 1, 9, 'ch2'); r(16, 4, 1, 9, 'ch2'); r(23, 4, 1, 9, 'ch2'); // back with buttons
  r(0, 9, 7, 12, 'ch'); r(27, 9, 7, 12, 'ch'); r(0, 9, 7, 2, 'ch3'); r(27, 9, 7, 2, 'ch3');                     // arms
  r(6, 15, 22, 6, 'ch3'); r(6, 20, 22, 1, 'ch2');                                                                  // seat cushion
  r(1, 21, 32, 3, 'ch2');                                                                                          // base
  r(3, 24, 3, 2, 'wd'); r(28, 24, 3, 2, 'wd');                                                                     // little wooden feet
}
// bed (grid 60 x 24), drawn in two layers so the quilt can tuck him in.
// Headboard on the left; flipped when needed so it's always at his head.
function drawBedBack(g) {
  const r = propPx(g);
  r(0, 0, 5, 22, 'wd'); r(1, 1, 3, 2, 'wd2'); r(1, 5, 3, 1, 'wd2');           // headboard
  r(4, 10, 52, 6, 'mat');                                                     // mattress
  r(6, 6, 13, 5, 'pil'); r(7, 7, 11, 1, '#ffffff');                           // pillow
  r(4, 16, 52, 4, 'wd'); r(4, 16, 52, 1, 'wd2');                              // frame
  r(5, 20, 3, 4, 'wd2'); r(52, 20, 3, 4, 'wd2');                              // legs
  r(55, 8, 5, 14, 'wd'); r(56, 9, 3, 2, 'wd2');                               // footboard
}
function drawBedFront(g) {
  const r = propPx(g);
  r(17, 10, 38, 7, 'q'); r(17, 10, 38, 1, 'q2');                              // red quilt over him
  for (let x = 20; x < 55; x += 6) r(x, 12, 3, 3, 'q2');                      // little hearts-ish pattern
  r(55, 8, 5, 14, 'wd'); r(56, 9, 3, 2, 'wd2');                               // footboard stays in front
}
// balloon (grid 9 x 12)
function drawBalloon(g, color) {
  const r = px(g);
  r(2, 0, 5, 1, color); r(1, 1, 7, 1, color); r(0, 2, 9, 5, color); r(1, 7, 7, 1, color); r(2, 8, 5, 1, color); r(3, 9, 3, 1, color);
  r(4, 10, 1, 1, color); r(3, 11, 3, 1, color);                               // knot
  r(2, 2, 2, 2, '#ffffff'); r(2, 4, 1, 1, '#ffffff');                         // shine
}
// toys (grid 16 x 14), kind: 'blocks' | 'bear' | 'beachball' | 'duck'
function drawToy(g, kind) {
  const r = propPx(g);
  if (kind === 'blocks') {
    r(0, 7, 7, 7, 'bk1'); r(8, 7, 7, 7, 'bk2'); r(4, 0, 7, 7, 'bk3');
    r(2, 9, 3, 3, '#ffffff'); r(10, 9, 3, 3, '#ffffff'); r(6, 2, 3, 3, '#ffffff'); // letter tiles
  } else if (kind === 'bear') {
    r(3, 0, 3, 3, 'bear'); r(10, 0, 3, 3, 'bear'); r(4, 1, 8, 6, 'bear'); r(6, 4, 4, 2, '#e8c49a');
    r(6, 3, 1, 1, 'K'); r(9, 3, 1, 1, 'K'); r(7, 4, 2, 1, 'K');               // face
    r(3, 7, 10, 6, 'bear'); r(5, 8, 6, 4, '#e8c49a'); r(2, 12, 4, 2, 'bear2'); r(10, 12, 4, 2, 'bear2');
    r(6, 6, 4, 1, '#d9364f');                                                 // red ribbon
  } else if (kind === 'beachball') {
    r(4, 3, 8, 1, '#ffffff'); r(3, 4, 10, 8, '#ffffff'); r(4, 12, 8, 1, '#ffffff');
    r(3, 4, 3, 8, '#d9364f'); r(7, 4, 2, 8, '#2ec4b6'); r(10, 4, 3, 8, '#ffd23f');
  } else if (kind === 'duck') {
    r(8, 1, 5, 5, 'duck'); r(13, 3, 3, 2, 'beak'); r(10, 2, 1, 1, 'K');
    r(1, 6, 12, 6, 'duck'); r(0, 5, 3, 3, 'duck'); r(4, 7, 5, 2, '#ffe680');
  }
}

// ---------- yellow starburst (the logo's background) ----------
function drawStarburst(g, size, spin) {
  const c = size / 2, pts = 9;
  g.fillStyle = PAL.Y;
  g.beginPath();
  for (let i = 0; i < pts * 2; i++) {
    const ang = spin + (i / (pts * 2)) * Math.PI * 2;
    const rad = i % 2 ? c * 0.55 : c * (0.92 + 0.08 * Math.sin(i * 1.7));
    g.lineTo(c + Math.cos(ang) * rad, c + Math.sin(ang) * rad);
  }
  g.closePath(); g.fill();
}

// ---------- tiny props ----------
function drawHeart(g, x, y, s, c = '#ff4d6d') {
  const r = (a, b, w, h) => { g.fillStyle = c; g.fillRect(x + a * s, y + b * s, w * s, h * s); };
  r(1, 0, 2, 1); r(4, 0, 2, 1); r(0, 1, 7, 2); r(1, 3, 5, 1); r(2, 4, 3, 1); r(3, 5, 1, 1);
}
function drawBerry(g, x, y, s, gold) {
  const r = (a, b, w, h, c) => { g.fillStyle = c; g.fillRect(x + a * s, y + b * s, w * s, h * s); };
  const c1 = gold ? '#ffd23f' : '#e63946', c2 = gold ? '#fff3b0' : '#ff8a8a';
  r(1, 1, 4, 5, c1); r(0, 2, 6, 3, c1); r(1, 2, 1, 1, c2); r(2, 0, 2, 1, '#3a9d23'); r(3, -1, 1, 1, '#3a9d23');
}
function drawCarrotIcon(g, x, y, s) {
  const r = (a, b, w, h, c) => { g.fillStyle = PAL[c]; g.fillRect(x + a * s, y + b * s, w * s, h * s); };
  r(1, -3, 1, 3, 'G'); r(3, -3, 1, 3, 'G'); r(2, -4, 1, 4, 'G');
  r(0, 0, 5, 2, 'R'); r(1, 2, 3, 2, 'R'); r(2, 4, 1, 2, 'R'); r(1, 1, 3, 1, 'R2');
}
function drawBall(g, x, y, s) { // a 7x7 tennis ball with a dark outline, so it shows on any wallpaper
  const r = (a, b, w, h, c) => { g.fillStyle = c; g.fillRect(x + a * s, y + b * s, w * s, h * s); };
  r(2, 0, 3, 7, '#2b1b17'); r(1, 1, 5, 5, '#2b1b17'); r(0, 2, 7, 3, '#2b1b17');   // outline
  r(2, 1, 3, 5, '#c6f432'); r(1, 2, 5, 3, '#c6f432');                            // felt
  r(4, 4, 1, 1, '#93b81c'); r(3, 5, 2, 1, '#93b81c'); r(5, 3, 1, 1, '#93b81c');  // shade
  r(2, 1, 1, 1, '#ffffff'); r(1, 2, 1, 1, '#ffffff'); r(3, 2, 1, 1, '#ffffff');  // seam
  r(3, 4, 1, 1, '#ffffff'); r(4, 5, 1, 1, '#ffffff'); r(5, 4, 1, 1, '#ffffff');
}

window.Sprites = { drawPlane, drawEnemyCarrot, drawChair, drawBedBack, drawBedFront, drawBalloon, drawToy, drawBunny, drawLips, drawKit, drawRide, drawCarrotIcon, drawDad, drawDiscoArm, drawHeart, drawBerry, drawBall, drawStarburst, outline, PAL };
