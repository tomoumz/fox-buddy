// 🗣️ Kokoro: a free voice model that runs on this computer. The library (./lib/) was downloaded and checked by the
// main process; the model itself comes from Hugging Face the first time and is kept in this window's cache.
import { KokoroTTS, env } from './lib/kokoro.web.js';
env.wasmPaths = new URL('./lib/', location.href).href;
const MODEL = 'onnx-community/Kokoro-82M-v1.0-ONNX';
let tts = null, loading = null;
const cancelled = new Set();
const files = {};
function load() {
  if (loading) return loading;
  voicebox.status({ state: 'loading', pct: 0 });
  loading = KokoroTTS.from_pretrained(MODEL, {
    dtype: 'q8', device: 'wasm',
    progress_callback: (p) => { // the model is by far the biggest file: its progress is the progress
      if (p && p.status === 'progress' && p.total) { files[p.file] = [p.loaded, p.total]; let a = 0, b = 0; for (const k in files) { a += files[k][0]; b += files[k][1]; } voicebox.status({ state: 'loading', pct: Math.round(100 * a / Math.max(b, 80e6)) }); }
    }
  }).then((t) => { tts = t; voicebox.status({ state: 'ready', threads: navigator.hardwareConcurrency, isolated: self.crossOriginIsolated }); return t; })
    .catch((e) => { loading = null; voicebox.status({ state: 'error', error: String((e && e.message) || e).slice(0, 300) }); throw e; });
  return loading;
}
// long answers are spoken a sentence or two at a time, so the first words come quickly
function pieces(text) {
  const out = []; let cur = '';
  for (const s of String(text).match(/[^.!?…]+[.!?…]*\s*/g) || [String(text)]) {
    // the first sentence goes alone, so he starts talking as soon as possible
    if (cur && ((!out.length && cur.trim().length >= 12) || (cur + s).length > 150)) { out.push(cur.trim()); cur = ''; }
    cur += s;
    while (cur.length > 260) { const cut = cur.lastIndexOf(' ', 240); const at = cut > 60 ? cut : 240; out.push(cur.slice(0, at).trim()); cur = cur.slice(at); }
  }
  if (cur.trim()) out.push(cur.trim());
  return out.length ? out : [String(text)];
}
let chain = Promise.resolve();
voicebox.onCancel((id) => cancelled.add(id));
voicebox.onSpeak((job) => {
  chain = chain.then(async () => {
    try {
      await load();
      const list = pieces(job.text);
      for (let i = 0; i < list.length; i++) {
        if (cancelled.has(job.id)) { cancelled.delete(job.id); return; }
        const a = await tts.generate(list[i], { voice: job.voice, speed: job.speed || 1 });
        const pcm = a.audio instanceof Float32Array ? a.audio : new Float32Array(a.audio);
        voicebox.part({ id: job.id, i, last: i === list.length - 1, rate: a.sampling_rate, audio: pcm.buffer.slice(pcm.byteOffset, pcm.byteOffset + pcm.byteLength) });
      }
    } catch (e) { voicebox.part({ id: job.id, i: -1, last: true, error: String((e && e.message) || e).slice(0, 300) }); }
  });
});
voicebox.status({ state: 'idle' });
if (new URLSearchParams(location.search).has('warm')) load().catch(() => {});
