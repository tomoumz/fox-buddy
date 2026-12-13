// 🎭 Chatterbox Turbo: a free voice model with feelings that runs on this computer. It laughs, sighs, gasps and
// whispers when a line carries a mood tag such as [laugh] or [whispering]. This file runs in its own background
// process. The main process downloads and checks the runtime and the model, then sends their folders in an "init"
// message; each character's voice is a small file in assets/voices.
'use strict';
const fs = require('fs'), path = require('path');
const START = 6561, STOP = 6562, SILENCE = 4299, EOT = 50256, MAX_TOKENS = 700, PENALTY = 1.2;
let ort = null, dirs = null, ready = null, emb = null, lm = null, dec = null, tok = null, pastNames = [];
const voices = {};
const cancelled = new Set();
const port = process.parentPort || null; // Electron's background process; plain Node (tests) uses process.send
const post = (m) => { try { if (port) port.postMessage(m); else if (process.send) process.send(m); } catch {} };
const say = (s) => post({ status: s });

// ---------- the text tokenizer (GPT-2 byte pairs, plus the mood tags as single tokens) ----------
function makeTokenizer(json) {
  const vocab = json.model.vocab, rank = new Map(json.model.merges.map((m, i) => [Array.isArray(m) ? m.join(' ') : m, i]));
  const tags = json.added_tokens.map((t) => [t.content, t.id]).sort((a, b) => b[0].length - a[0].length);
  const bytes = []; { const ok = (b) => (b >= 33 && b <= 126) || (b >= 161 && b <= 172) || (b >= 174 && b <= 255); let n = 0; for (let b = 0; b < 256; b++) bytes.push(String.fromCharCode(ok(b) ? b : 256 + n++)); }
  const enc = new TextEncoder(), cache = new Map();
  const word = (w) => {
    if (cache.has(w)) return cache.get(w);
    let parts = [...enc.encode(w)].map((b) => bytes[b]);
    while (parts.length > 1) {
      let best = Infinity, at = -1;
      for (let i = 0; i < parts.length - 1; i++) { const r = rank.get(parts[i] + ' ' + parts[i + 1]); if (r !== undefined && r < best) { best = r; at = i; } }
      if (at < 0) break;
      const a = parts[at], b = parts[at + 1], next = [];
      for (let i = 0; i < parts.length; i++) { if (i < parts.length - 1 && parts[i] === a && parts[i + 1] === b) { next.push(a + b); i++; } else next.push(parts[i]); }
      parts = next;
    }
    const ids = parts.map((p) => vocab[p]).filter((x) => x !== undefined);
    cache.set(w, ids); return ids;
  };
  const split = /'s|'t|'re|'ve|'m|'ll|'d| ?\p{L}+| ?\p{N}+| ?[^\s\p{L}\p{N}]+|\s+(?!\S)|\s+/gu;
  const plain = (s) => { const out = []; for (const w of s.match(split) || []) out.push(...word(w)); return out; };
  return (text) => {
    const out = []; let rest = String(text);
    while (rest) {
      let at = -1, hit = null;
      for (const t of tags) { const i = rest.indexOf(t[0]); if (i >= 0 && (at < 0 || i < at)) { at = i; hit = t; } }
      if (at < 0) { out.push(...plain(rest)); break; }
      out.push(...plain(rest.slice(0, at)), hit[1]); rest = rest.slice(at + hit[0].length);
    }
    out.push(EOT, EOT); return out;
  };
}

// ---------- loading ----------
function session(name) {
  return ort.InferenceSession.create(path.join(dirs.model, name + '_q4.onnx'), { executionProviders: ['cpu'], graphOptimizationLevel: 'all', intraOpNumThreads: dirs.threads || 4 });
}
function voiceOf(name) { // int32 [L, nTok, T], then the voice's conditioning, tokens, speaker embedding and features
  if (voices[name]) return voices[name];
  const raw = fs.readFileSync(path.join(dirs.voices, name + '.bin')), b = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength), [L, N, T] = new Int32Array(b, 0, 3);
  let o = 12; const f32 = (n) => { const a = new Float32Array(b.slice(o, o + n * 4)); o += n * 4; return a; };
  const cond = f32(L * 1024), toks = new Int32Array(b.slice(o, o + N * 4)); o += N * 4; const spk = f32(192), feat = f32(T * 80);
  return (voices[name] = { L, cond, toks, spk: new ort.Tensor('float32', spk, [1, 192]), feat: new ort.Tensor('float32', feat, [1, T, 80]) });
}
function load() {
  if (ready) return ready;
  say({ state: 'loading', pct: 0 });
  ready = (async () => {
    ort = require(dirs.ort);
    tok = makeTokenizer(JSON.parse(fs.readFileSync(path.join(dirs.model, 'tokenizer.json'), 'utf8')));
    emb = await session('embed_tokens'); say({ state: 'loading', pct: 15 });
    lm = await session('language_model'); say({ state: 'loading', pct: 60 });
    dec = await session('conditional_decoder'); say({ state: 'loading', pct: 90 });
    pastNames = lm.inputNames.filter((n) => n.startsWith('past_key_values'));
    voiceOf('timmy');
    await speakOne('[happy] Hi!', 'timmy'); // one short line, so the first real one is quick
    say({ state: 'ready' });
  })().catch((e) => { ready = null; say({ state: 'error', error: String((e && e.message) || e).slice(0, 300) }); throw e; });
  return ready;
}

// ---------- one sentence into sound ----------
const i64 = (arr, dims) => new ort.Tensor('int64', BigInt64Array.from(arr, (x) => BigInt(x)), dims);
const tick = () => new Promise((r) => setImmediate(r)); // lets a "cancel" message in between steps
async function speakOne(text, voiceName, jobId) {
  const v = voiceOf(voiceName), ids = tok(text);
  const first = (await emb.run({ input_ids: i64(ids, [1, ids.length]) })).inputs_embeds;
  const start = new Float32Array(v.cond.length + first.data.length); start.set(v.cond); start.set(first.data, v.cond.length);
  let len = v.L + ids.length, embeds = new ort.Tensor('float32', start, [1, len, 1024]), pos = Array.from({ length: len }, (_, i) => i);
  const past = {}; for (const n of pastNames) past[n] = new ort.Tensor('float32', new Float32Array(0), [1, 16, 0, 64]);
  const made = [START], seen = new Set([START]);
  for (let i = 0; i < MAX_TOKENS; i++) {
    if (i % 8 === 0) await tick();
    if (jobId !== undefined && cancelled.has(jobId)) return null;
    const out = await lm.run({ inputs_embeds: embeds, attention_mask: i64(new Array(len).fill(1), [1, len]), position_ids: i64(pos, [1, pos.length]), ...past });
    const lg = out.logits, V = lg.dims[2], row = lg.data.subarray((lg.dims[1] - 1) * V, lg.dims[1] * V);
    let best = -Infinity, pick = 0;
    for (let k = 0; k < V; k++) { let s = row[k]; if (seen.has(k)) s = s < 0 ? s * PENALTY : s / PENALTY; if (s > best) { best = s; pick = k; } }
    for (const n of pastNames) past[n] = out[n.replace('past_key_values', 'present')];
    if (pick === STOP) break;
    made.push(pick); seen.add(pick);
    embeds = (await emb.run({ input_ids: i64([pick], [1, 1]) })).inputs_embeds; pos = [len]; len++;
  }
  const speech = [...v.toks, ...made.slice(1), SILENCE, SILENCE, SILENCE];
  const wav = (await dec.run({ speech_tokens: i64(speech, [1, speech.length]), speaker_embeddings: v.spk, speaker_features: v.feat })).waveform;
  return wav.data instanceof Float32Array ? wav.data : new Float32Array(wav.data);
}
// long answers are spoken a sentence or two at a time, so the first words come quickly
function pieces(text) {
  const out = []; let cur = '';
  for (const s of String(text).match(/[^.!?…]+[.!?…]*\s*/g) || [String(text)]) {
    if (cur && ((!out.length && cur.trim().length >= 12) || (cur + s).length > 140)) { out.push(cur.trim()); cur = ''; }
    cur += s;
    while (cur.length > 240) { const cut = cur.lastIndexOf(' ', 220); const at = cut > 60 ? cut : 220; out.push(cur.slice(0, at).trim()); cur = cur.slice(at); }
  }
  if (cur.trim()) out.push(cur.trim());
  // a mood tag left alone at the end joins the sentence before it
  for (let i = out.length - 1; i > 0; i--) if (/^(\[[a-z ]+\]\s*)+$/.test(out[i])) { out[i - 1] += ' ' + out[i]; out.splice(i, 1); }
  return out.length ? out : [String(text)];
}
let chain = Promise.resolve();
function speak(job) {
  chain = chain.then(async () => {
    try {
      await load();
      const list = pieces(job.text), voice = ['timmy', 'chili', 'kids'].includes(job.voice) ? job.voice : 'timmy';
      for (let i = 0; i < list.length; i++) {
        if (cancelled.has(job.id)) break;
        const pcm = await speakOne(list[i], voice, job.id);
        if (!pcm) break;
        post({ part: { id: job.id, i, last: i === list.length - 1, rate: 24000, audio: pcm.buffer.slice(pcm.byteOffset, pcm.byteOffset + pcm.byteLength) } });
      }
      cancelled.delete(job.id);
    } catch (e) { post({ part: { id: job.id, i: -1, last: true, error: String((e && e.message) || e).slice(0, 300) } }); }
  });
}
function onMessage(m) {
  if (!m) return;
  if (m.init) { dirs = m.init; load().catch(() => {}); }
  else if (m.speak) speak(m.speak);
  else if (m.cancel !== undefined) cancelled.add(m.cancel);
  else if (m.tokenize) post({ tokens: m.tokenize.map((t) => tok(t)) }); // tests
}
if (port) port.on('message', (e) => onMessage(e.data)); else process.on('message', onMessage);
say({ state: 'idle' });
