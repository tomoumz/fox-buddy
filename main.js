// Fox Buddy — main process
// A tiny transparent strip that sits right above your dock. Clicks pass
// through to whatever is behind it, except when your pointer is on Timmy,
// his speech bubble or a game.

const { app, BrowserWindow, screen, ipcMain, Menu, Tray, nativeImage, powerMonitor, shell, systemPreferences, safeStorage, dialog, Notification, clipboard, protocol, net, utilityProcess } = require('electron');
// 🗣️ the hidden voice window (Kokoro) lives at foxvoice://app/ : its own little website, so it can keep the voice model in its cache
try { protocol.registerSchemesAsPrivileged([{ scheme: 'foxvoice', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } }]); } catch (e) { console.error('foxvoice scheme', e); }
const path = require('path');
const fs = require('fs');
const { execFile } = require('child_process');
const crypto = require('crypto');
const Anthropic = require('@anthropic-ai/sdk');

const STRIP_HEIGHT = 300;

// Updates: Timmy checks this public GitHub repo for a newer version of his code.
const UPDATE_BASE = (!require('electron').app.isPackaged && process.env.FOX_UPDATE_BASE) || 'https://raw.githubusercontent.com/tomoumz/fox-buddy/main/updates/';
const FOX = global.FOX || { version: require('./package.json').version, isNewer: () => false };
const IS_MAC = process.platform === 'darwin';

const DEFAULT_CONFIG = {
  foxName: 'Timmy',
  yourName: '',
  wakeTime: '07:00',
  sleepTime: '22:30',
  breakReminderMinutes: 50,
  chattiness: 'normal', // "quiet" | "normal" | "chatty"
  sound: true,
  notifyEmail: true,     // tell me about new emails in Apple Mail (who + subject)
  notifyMessages: true,  // tell me when a chat app's dock badge goes up (Messages, WhatsApp, ...)
  followPointer: true,   // rest the pointer on Timmy's line and he walks over
  twinsVisit: true,      // Sussie & Mimi drop by to play now and then
  voice: true,           // Timmy speaks his lines out loud (your Mac's built-in voices)
  voiceName: '',         // which voice; empty = Timmy picks one
  elevenVoice: '',       // ElevenLabs voice id for Timmy (needs an ElevenLabs API key)
  elevenVoiceName: '',
  elevenOn: true,        // use the ElevenLabs voice when it's set up
  quiet: false,          // 🤫 quiet mode: Timmy and the family don't talk or write anything on their own
  kokoro: true,          // 🗣️ free natural voices that run on this computer (Kokoro; one download of about 115 MB)
  chatter: true,         // 🎭 the voice with feelings (Chatterbox; one download of about 600 MB; it laughs, sighs and whispers)
  kokoroVoice: '',       // Timmy's Kokoro voice (empty = Michael)
  kokoroVoiceWife: '',   // Chili Pepper's (empty = Heart)
  kokoroVoiceKids: '',   // the twins' (empty = Bella)
  elevenVoiceKids: '', elevenVoiceKidsName: '',   // the twins' ElevenLabs voice (empty = Mac voice)
  elevenVoiceWife: '', elevenVoiceWifeName: '',   // Chili Pepper's ElevenLabs voice (empty = Mac voice)
  elevenModel: 'eleven_v3', // v3 keeps a designed voice's accent best; 'eleven_multilingual_v2' or 'eleven_flash_v2_5' are cheaper/faster
  twins: ['Sussie', 'Mimi'],
  discoMusic: '',        // a song file of your own for 🪩 Disco night (empty = Timmy's own groove)
  battleMusic: '',       // a song file of your own that plays during the ✈️ plane battle (empty = none)
  felt: true,            // 🧸 use the private felt art pack when it's on this Mac (see "Felt look" in the README)
  wifeName: 'Chili Pepper', // your wife: a cute bunny who visits for a kiss and a hug
  anthropicApiKey: '',
  model: 'claude-opus-5-5',
  customFoxImage: '' // optional: absolute path to a PNG of your own fox
};

let win = null;
let tray = null;
let config = { ...DEFAULT_CONFIG };
let state = { chatHistory: [], memories: [], lastMorning: '' };

const userDir = () => app.getPath('userData');
const configPath = () => path.join(userDir(), 'config.json');
const statePath = () => path.join(userDir(), 'state.json');

function loadJSON(file, fallback) {
  try { return { ...fallback, ...JSON.parse(fs.readFileSync(file, 'utf8')) }; }
  catch { return { ...fallback }; }
}
function saveJSON(file, data) {
  try { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, JSON.stringify(data, null, 2)); }
  catch (e) { console.error('save failed', file, e); }
}
function loadConfig() {
  if (!fs.existsSync(configPath())) saveJSON(configPath(), DEFAULT_CONFIG);
  config = loadJSON(configPath(), DEFAULT_CONFIG);
}
function saveConfig() { saveJSON(configPath(), config); send('config', config); }

// ---------- window ----------
// The window always covers the whole height of the screen (see-through, and clicks pass through everywhere but Timmy and
// his bubbles). Growing and shrinking it on the fly made him and his bubble jump for a frame while macOS caught up.
let stripHeight = 5000;
function placeWindow() {
  if (!win) return;
  const wa = screen.getPrimaryDisplay().workArea; // excludes the dock + menu bar on macOS
  const h = Math.min(stripHeight, wa.height);
  win.setBounds({ x: wa.x, y: wa.y + wa.height - h, width: wa.width, height: h });
}

function createWindow() {
  win = new BrowserWindow({
    width: 800, height: STRIP_HEIGHT,
    transparent: true, frame: false, resizable: false, movable: false, hasShadow: false,
    skipTaskbar: true, alwaysOnTop: true, fullscreenable: false,
    acceptFirstMouse: true, // macOS: the first click on Timmy's buttons counts, even when his window isn't active
    backgroundColor: '#00000000',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false,
      autoplayPolicy: 'no-user-gesture-required'
    }
  });
  win.setAlwaysOnTop(true, 'floating');
  win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: false });
  win.setIgnoreMouseEvents(true, { forward: true });
  placeWindow();
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  screen.on('display-metrics-changed', placeWindow);
  screen.on('display-added', placeWindow);
  screen.on('display-removed', placeWindow);
}

const send = (channel, payload) => { if (win && !win.isDestroyed()) win.webContents.send(channel, payload); };

// ---------- menu ----------
function buildMenu() {
  const n = config.foxName;
  const items = [
    {
      label: `Ask ${n}…`, submenu: [
        { label: '💪 Motivate me', click: () => send('command', 'ask:motivation') },
        { label: '💡 Give me a creative idea', click: () => send('command', 'ask:creative') },
        { label: '😂 Tell me a joke', click: () => send('command', 'ask:joke') },
        { label: '🧘 Help me calm down', click: () => send('command', 'ask:calm') },
        { label: '🥰 Cheer me up', click: () => send('command', 'ask:compliment') }
      ]
    },
    { label: '📋 My tasks & reminders', click: () => send('command', 'tasks') },
    { label: `💼 Give ${n} a job…`, click: () => send('command', 'job') },
    { label: `💬 Talk to ${n}…`, click: () => send('command', 'chat') },
    { label: `🥕 Give ${n} a carrot`, click: () => send('command', 'feed') },
    { label: '☕ Coffee break', click: () => send('command', 'coffee') },
    { label: `💌 I miss ${config.wifeName || 'Chili Pepper'}`, click: () => send('command', 'wife') },
    { label: `👧 Call ${(config.twins || ['Sussie', 'Mimi']).join(' & ')}`, click: () => send('command', 'twins') },
    { label: '🪩 Disco night', click: () => send('command', 'game:dance') },
    { type: 'separator' },
    { label: 'Wake up now ☀️', click: () => send('command', 'wake') },
    { label: 'Bedtime now 🌙', click: () => send('command', 'sleep') },
    { type: 'separator' },
    { label: '📧 Tell me about new emails', type: 'checkbox', checked: !!config.notifyEmail, click: (i) => { config.notifyEmail = i.checked; saveConfig(); } },
    {
      label: '💬 Tell me about new messages', type: 'checkbox', checked: !!config.notifyMessages,
      click: (i) => { config.notifyMessages = i.checked; saveConfig(); if (i.checked) askAccessibility(); }
    },
    { label: 'Sounds', type: 'checkbox', checked: !!config.sound, click: (i) => { config.sound = i.checked; saveConfig(); } },
    { label: '🤫 Quiet mode (no talking or writing)', type: 'checkbox', checked: !!config.quiet, click: (i) => { config.quiet = i.checked; saveConfig(); } }
  ];
  if (app.isPackaged) {
    items.push({
      label: 'Open Fox Buddy when I log in', type: 'checkbox',
      checked: app.getLoginItemSettings().openAtLogin,
      click: (i) => {
        app.setLoginItemSettings({ openAtLogin: i.checked });
        send('command', i.checked ? 'login:on' : 'login:off');
        rebuildMenus();
      }
    });
  }
  items.push(
    getApiKey()
      ? { label: '🔑 API key', submenu: [
          { label: 'Change API key…', click: () => send('command', 'api-key') },
          { label: 'Remove API key', click: removeApiKey }
        ] }
      : { label: `🔑 Add API key (so ${n} can really talk)…`, click: () => send('command', 'api-key') },
    { label: `Forget what ${n} remembers about me`, click: () => { state.memories = []; state.chatHistory = []; saveJSON(statePath(), state); send('command', 'forgot'); } },
    { label: 'Settings (name, bedtime)…', click: () => shell.openPath(configPath()) },
    pendingUpdate
      ? { label: `⬆️ Update to version ${pendingUpdate.version}`, click: () => send('update', { version: pendingUpdate.version, notes: pendingUpdate.notes || '', manual: true }) }
      : { label: `Check for updates (you have v${FOX.version})`, click: () => checkForUpdates(true) },
    { type: 'separator' },
    { label: `Say goodbye to ${n} (quit)`, click: () => app.quit() }
  );
  return Menu.buildFromTemplate(items);
}
function rebuildMenus() { if (tray) tray.setContextMenu(buildMenu()); }
function createTray() {
  const img = nativeImage.createFromPath(path.join(__dirname, 'assets', 'trayTemplate.png'));
  img.setTemplateImage(true);
  tray = new Tray(img);
  tray.setToolTip(`${config.foxName} the fox`);
  rebuildMenus();
}

// ---------- API key (stored encrypted with the macOS Keychain) ----------
function getApiKey() {
  if (state.apiKeyEnc) {
    try { return safeStorage.decryptString(Buffer.from(state.apiKeyEnc, 'base64')); } catch {}
  }
  return config.anthropicApiKey || process.env.ANTHROPIC_API_KEY || '';
}
async function setApiKey(raw) {
  const key = String(raw || '').trim();
  if (!key.startsWith('sk-ant-')) return { ok: false, error: "That doesn't look like an Anthropic key. It should start with sk-ant-" };
  try {
    await new Anthropic({ apiKey: key }).models.retrieve(config.model || 'claude-opus-5-5'); // free check, no tokens used
  } catch (err) {
    if (err instanceof Anthropic.AuthenticationError) return { ok: false, error: "Anthropic says that key isn't valid. Copy it again?" };
    if (err instanceof Anthropic.APIConnectionError) return { ok: false, error: "I can't reach the internet to check the key. Try again in a bit?" };
    if (!(err instanceof Anthropic.NotFoundError || err instanceof Anthropic.PermissionDeniedError)) return { ok: false, error: 'Hmm, something went wrong checking the key. Try again?' };
  }
  if (safeStorage.isEncryptionAvailable()) {
    state.apiKeyEnc = safeStorage.encryptString(key).toString('base64');
    if (config.anthropicApiKey) { config.anthropicApiKey = ''; saveJSON(configPath(), config); }
  } else {
    config.anthropicApiKey = key; saveJSON(configPath(), config);
  }
  saveJSON(statePath(), state);
  rebuildMenus();
  return { ok: true };
}
function removeApiKey() {
  delete state.apiKeyEnc; saveJSON(statePath(), state);
  if (config.anthropicApiKey) { config.anthropicApiKey = ''; saveJSON(configPath(), config); }
  rebuildMenus();
  send('command', 'key-removed');
}

// ---------- ElevenLabs voice ----------
// Your own ElevenLabs account: Timmy speaks every line live in the voice you pick.
// The key is stored encrypted (macOS Keychain). Spoken lines are cached on disk, so a repeated
// line ("Good morning!") never costs ElevenLabs credits twice.
const ELEVEN = (!app.isPackaged && process.env.FOX_ELEVEN_BASE) || 'https://api.elevenlabs.io';
function getElevenKey() {
  if (state.elevenKeyEnc) { try { return safeStorage.decryptString(Buffer.from(state.elevenKeyEnc, 'base64')); } catch {} }
  return state.elevenKeyPlain || '';
}
async function elevenFetch(pathname, opts = {}, key = getElevenKey()) {
  return fetch(ELEVEN + pathname, { ...opts, headers: { 'xi-api-key': key, ...(opts.headers || {}) } });
}
async function setElevenKey(raw) {
  const key = String(raw || '').trim();
  if (key.length < 20) return { ok: false, error: "That doesn't look like an ElevenLabs API key. Copy it again?" };
  let res;
  try { res = await elevenFetch('/v1/voices', {}, key); }
  catch { return { ok: false, error: "I can't reach ElevenLabs right now. Is the internet on?" }; }
  if (res.status === 401 || res.status === 403) return { ok: false, error: 'ElevenLabs says that key isn\'t valid (or it has no permission to read voices). Make a new one?' };
  if (!res.ok) return { ok: false, error: `ElevenLabs answered with an error (${res.status}). Try again in a bit?` };
  if (safeStorage.isEncryptionAvailable()) { state.elevenKeyEnc = safeStorage.encryptString(key).toString('base64'); delete state.elevenKeyPlain; }
  else state.elevenKeyPlain = key;
  saveJSON(statePath(), state); rebuildMenus();
  return { ok: true };
}
function removeElevenKey() {
  delete state.elevenKeyEnc; delete state.elevenKeyPlain; saveJSON(statePath(), state);
  config.elevenVoice = ''; config.elevenVoiceName = ''; config.elevenVoiceKids = ''; config.elevenVoiceKidsName = ''; config.elevenVoiceWife = ''; config.elevenVoiceWifeName = ''; saveConfig();
}
async function elevenVoices() {
  if (!getElevenKey()) return { ok: false, error: 'no-key' };
  try {
    const res = await elevenFetch('/v1/voices');
    if (!res.ok) return { ok: false, error: `ElevenLabs error ${res.status}` };
    const j = await res.json();
    const voices = (j.voices || []).map((v) => ({ id: v.voice_id, name: v.name, category: v.category || '', desc: (v.labels && Object.values(v.labels).join(', ')) || '' }));
    // your own voices (designed / cloned / added from the library) first
    const rank = (c) => (c === 'generated' || c === 'cloned' || c === 'professional' ? 0 : 1);
    voices.sort((a, b) => rank(a.category) - rank(b.category) || a.name.localeCompare(b.name));
    return { ok: true, voices };
  } catch { return { ok: false, error: "I can't reach ElevenLabs right now." }; }
}
const ELEVEN_MODELS = ['eleven_v3', 'eleven_multilingual_v2', 'eleven_flash_v2_5'];
const voiceCacheDir = () => path.join(userDir(), 'voice-cache');
async function elevenSpeak(text, voiceId) {
  const key = getElevenKey(); const vid = voiceId || config.elevenVoice;
  if (!key || !vid) return { ok: false, error: 'not set up' };
  const clean = String(text).slice(0, 600);
  const model = ELEVEN_MODELS.includes(config.elevenModel) ? config.elevenModel : 'eleven_v3';
  const hash = crypto.createHash('sha1').update(vid + '|' + model + '|' + clean).digest('hex');
  const file = path.join(voiceCacheDir(), hash + '.mp3');
  try { if (fs.existsSync(file)) return { ok: true, audio: fs.readFileSync(file), cached: true }; } catch {}
  try {
    const tts = (m) => elevenFetch(`/v1/text-to-speech/${encodeURIComponent(vid)}?output_format=mp3_44100_64`, {
      method: 'POST', headers: { 'content-type': 'application/json', accept: 'audio/mpeg' },
      // v3 only takes stability 0 / 0.5 / 1 ("natural" = 0.5); a high similarity keeps the accent
      body: JSON.stringify({ text: clean, model_id: m, voice_settings: m === 'eleven_v3' ? { stability: 0.5, similarity_boost: 0.9 } : { stability: 0.45, similarity_boost: 0.9, style: 0.3, use_speaker_boost: true } })
    });
    let res = await tts(model);
    if (!res.ok && model === 'eleven_v3' && res.status !== 401 && res.status !== 402) res = await tts('eleven_multilingual_v2'); // v3 not on this plan yet
    if (!res.ok) {
      let why = `error ${res.status}`;
      try { const j = await res.json(); why = (j.detail && (j.detail.message || j.detail.status)) || why; } catch {}
      logError(new Error('elevenlabs: ' + why));
      return { ok: false, error: String(why).slice(0, 140), status: res.status };
    }
    const audio = Buffer.from(await res.arrayBuffer());
    try {
      fs.mkdirSync(voiceCacheDir(), { recursive: true }); fs.writeFileSync(file, audio);
      const files = fs.readdirSync(voiceCacheDir()); // keep the cache small: newest 400 lines
      if (files.length > 400) files.map((f) => ({ f, t: fs.statSync(path.join(voiceCacheDir(), f)).mtimeMs })).sort((a, b) => a.t - b.t).slice(0, files.length - 400).forEach(({ f }) => fs.rmSync(path.join(voiceCacheDir(), f), { force: true }));
    } catch {}
    return { ok: true, audio };
  } catch { return { ok: false, error: 'offline' }; }
}

// ---------- personal assistant: to-do list and reminders ----------
// Saved in state.json, so they survive restarts. Reminders fire on time with Timmy's bubble + a Mac notification.
const newId = () => Math.random().toString(36).slice(2, 9);
function tasks() { return (state.tasks = state.tasks || []); }
function reminders() { return (state.reminders = state.reminders || []); }
function assistantChanged() { saveJSON(statePath(), state); send('assistant-changed', { tasks: tasks(), reminders: reminders() }); }
function addTask(text, due) {
  const t = { id: newId(), text: String(text).trim().slice(0, 200), done: false, created: Date.now(), due: due || null };
  if (!t.text) return null;
  tasks().push(t); assistantChanged(); return t;
}
function findTask(ref) {
  const r = String(ref || '').toLowerCase();
  return tasks().find((t) => t.id === ref) || tasks().find((t) => !t.done && t.text.toLowerCase().includes(r));
}
function addReminder(text, at) {
  const when = typeof at === 'number' ? at : Date.parse(at);
  if (!text || Number.isNaN(when)) return null;
  const r = { id: newId(), text: String(text).trim().slice(0, 200), at: when, fired: false, created: Date.now() };
  reminders().push(r); reminders().sort((a, b) => a.at - b.at); assistantChanged(); return r;
}
const fmtWhen = (ms) => {
  const d = new Date(ms), now = new Date();
  const time = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  if (d.toDateString() === now.toDateString()) return `today at ${time}`;
  const tom = new Date(now); tom.setDate(now.getDate() + 1);
  if (d.toDateString() === tom.toDateString()) return `tomorrow at ${time}`;
  return d.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' }) + ` at ${time}`;
};
// "in 20 minutes", "at 5pm", "at 17:30", "tomorrow at 9", "tonight", "tomorrow" -> a time (ms), or null
function parseWhen(phrase, now = new Date()) {
  const p = String(phrase).toLowerCase();
  let m = p.match(/\bin\s+(\d+|an?|half an?)\s*(seconds?|secs?|minutes?|mins?|m|hours?|hrs?|h|days?)\b/);
  if (m) {
    const n = m[1].startsWith('half') ? 0.5 : /^an?$/.test(m[1]) ? 1 : Number(m[1]);
    const unit = m[2][0] === 's' ? 1000 : m[2][0] === 'm' ? 60000 : m[2][0] === 'h' ? 3600000 : 86400000;
    return now.getTime() + n * unit;
  }
  const tomorrow = /\btomorrow\b/.test(p);
  m = p.match(/\bat\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b/) || p.match(/\b(\d{1,2}):(\d{2})\s*(am|pm)?\b/) || p.match(/\b(\d{1,2})()\s*(am|pm)\b/);
  if (m) {
    let h = Number(m[1]); const min = Number(m[2] || 0); const ap = m[3] || null;
    if (ap === 'pm' && h < 12) h += 12;
    if (ap === 'am' && h === 12) h = 0;
    const d = new Date(now); d.setSeconds(0, 0); d.setHours(h, min);
    if (tomorrow) d.setDate(d.getDate() + 1);
    else if (d.getTime() <= now.getTime()) {
      if (!ap && h < 12 && new Date(d.getTime() + 12 * 3600000) > now) d.setHours(h + 12); // "at 5" in the afternoon means 5pm
      else d.setDate(d.getDate() + 1);
    }
    return d.getTime();
  }
  if (/\btonight\b/.test(p)) { const d = new Date(now); d.setHours(20, 0, 0, 0); if (d <= now) d.setTime(now.getTime() + 3600000); return d.getTime(); }
  if (tomorrow) { const d = new Date(now); d.setDate(d.getDate() + 1); d.setHours(9, 0, 0, 0); return d.getTime(); }
  return null;
}
const youify = (t) => String(t).replace(/\bmy\b/gi, 'your').replace(/\bme\b/gi, 'you'); // "my pills" -> "your pills" when Timmy says it
// Without an API key: understand the simple phrases ourselves.
function offlineAssistant(text) {
  const t = String(text).trim();
  let m = t.match(/^(?:please\s+)?remind me\s+(?:to\s+)?(.+)$/i);
  if (m) {
    const at = parseWhen(m[1]);
    if (!at) return { text: 'Sure! When? Try "remind me to call mom at 5pm" or "in 20 minutes". ⏰' };
    const what = m[1].replace(/\b(in\s+(\d+|an?|half an?)\s*\w+|at\s+\d{1,2}(:\d{2})?\s*(am|pm)?|\d{1,2}(:\d{2})?\s*(am|pm)|tomorrow|tonight|today)\b/gi, '').replace(/\s+/g, ' ').replace(/^(to|that)\s+/i, '').trim() || 'something';
    const r = addReminder(what, at);
    return { text: `Got it! I'll remind you to ${youify(r.text)} ${fmtWhen(r.at)}. ⏰` };
  }
  m = t.match(/^(?:add|put)\s+(.+?)\s+(?:to|on)\s+(?:my\s+)?(?:to-?do\s+)?list$/i) || t.match(/^(?:add (?:a )?task|to-?do|task)\s*:?\s+(.+)$/i);
  if (m) { const task = addTask(m[1]); return { text: `Added to your list: "${task.text}" ✅ (${tasks().filter((x) => !x.done).length} open)` }; }
  if (/^(what'?s|show|list)\b.*\b(list|tasks?|to-?dos?)\b/i.test(t) || /^my (list|tasks)\b/i.test(t)) {
    const open = tasks().filter((x) => !x.done);
    return { text: open.length ? `Your list: ${open.slice(0, 6).map((x, i) => `${i + 1}) ${x.text}`).join('  ')}` : 'Your list is empty! 🎉' };
  }
  return null;
}
let reminderTimer = null;
function checkReminders() {
  const now = Date.now();
  for (const r of reminders()) {
    if (r.fired || r.at > now) continue;
    r.fired = true;
    const late = now - r.at > 5 * 60000 ? ` (it was due ${fmtWhen(r.at)})` : '';
    send('reminder', { id: r.id, text: r.text, late });
    try { if (Notification.isSupported()) new Notification({ title: `⏰ ${config.foxName}`, body: r.text + late, silent: false }).show(); } catch {}
    saveJSON(statePath(), state);
  }
}
function startReminders() { if (!reminderTimer) { reminderTimer = setInterval(checkReminders, 10000); setTimeout(checkReminders, 6000); } }

// ---------- Claude: Timmy's brain ----------
const WEB_SEARCH = { type: 'web_search_20260209', name: 'web_search', max_uses: 4 }; // runs on Anthropic's side
const TOOLS = [
  {
    name: 'start_game',
    description: 'Start the 70s disco night or a scuba dive on screen. Use it when your friend wants to dance or party (dance), or to dive, swim or see the sea (dive). The plane mission against the flying carrots is fly_around.',
    strict: true,
    input_schema: {
      type: 'object',
      properties: {
        game: {
          type: 'string', enum: ['dance', 'dive'],
          description: 'dance = 70s disco night: a mirror ball drops from the top of the screen, disco lights play everywhere and you do your best 70s moves. dive = the whole screen becomes the sea and you swim after their mouse in scuba gear, past coral, ruins and a shipwreck, on a heist for the three bags of gold the shark guards'
        }
      },
      required: ['game'], additionalProperties: false
    }
  },
  {
    name: 'eat_carrot',
    description: 'Eat a carrot on screen. Use it when your friend gives or offers you a carrot or food, or when you are hungry and they say you can eat.',
    strict: true,
    input_schema: { type: 'object', properties: {}, required: [], additionalProperties: false }
  },
  {
    name: 'add_task',
    description: "Add a task to your friend's to-do list. Use it when they ask you to add something to their list or to remember to do something without a specific time.",
    strict: true,
    input_schema: { type: 'object', properties: { text: { type: 'string', description: 'The task, short and clear' } }, required: ['text'], additionalProperties: false }
  },
  {
    name: 'complete_task',
    description: "Tick a task off your friend's to-do list (mark it done). Give the task's id, or a few words of its text.",
    strict: true,
    input_schema: { type: 'object', properties: { task: { type: 'string' } }, required: ['task'], additionalProperties: false }
  },
  {
    name: 'list_tasks',
    description: "Read your friend's to-do list (open and done tasks, with ids).",
    strict: true,
    input_schema: { type: 'object', properties: {}, required: [], additionalProperties: false }
  },
  {
    name: 'set_reminder',
    description: "Set a reminder: at that time you pop up with it (and a Mac notification). Work out the exact local date and time from the [note]'s current time.",
    strict: true,
    input_schema: { type: 'object', properties: {
      text: { type: 'string', description: 'What to remind them about, e.g. "call mom"' },
      when: { type: 'string', description: 'Local date and time, ISO 8601 without timezone, e.g. 2026-12-07T17:00' }
    }, required: ['text', 'when'], additionalProperties: false }
  },
  {
    name: 'list_reminders',
    description: 'Read the upcoming reminders (with ids).',
    strict: true,
    input_schema: { type: 'object', properties: {}, required: [], additionalProperties: false }
  },
  {
    name: 'cancel_reminder',
    description: 'Cancel a reminder by its id, or a few words of its text.',
    strict: true,
    input_schema: { type: 'object', properties: { reminder: { type: 'string' } }, required: ['reminder'], additionalProperties: false }
  },
  {
    name: 'deliver_work',
    description: 'Hand over a finished piece of work (an email or message text, a plan, a summary, a translation, a list, research notes...). It opens in a work panel where your friend can read, copy and save it. Put the complete result in content.',
    strict: true,
    input_schema: { type: 'object', properties: { title: { type: 'string' }, content: { type: 'string', description: 'The complete work, plain text (simple line breaks and - bullets are fine)' } }, required: ['title', 'content'], additionalProperties: false }
  },
  {
    name: 'draft_email',
    description: "Open a new email draft in your friend's mail app, ready for them to review and send themselves. You never send anything.",
    strict: true,
    input_schema: { type: 'object', properties: { to: { type: 'string', description: 'Email address, or empty' }, subject: { type: 'string' }, body: { type: 'string' } }, required: ['to', 'subject', 'body'], additionalProperties: false }
  },
  {
    name: 'open_link',
    description: 'Open a web page in their browser (https only), e.g. a page you found while searching.',
    strict: true,
    input_schema: { type: 'object', properties: { url: { type: 'string' } }, required: ['url'], additionalProperties: false }
  },
  {
    name: 'fly_around',
    description: 'Suit up as Captain Timmy (leather helmet, goggles, scarf, red bomber jacket), jump into your blue vintage plane, fly through the clouds over the whole screen, and fight a squadron of flying carrots together with your friend (they steer and shoot), then land. Use it when your friend wants to fly, play a shooting game, or go on a mission.',
    strict: true,
    input_schema: { type: 'object', properties: {}, required: [], additionalProperties: false }
  },
  {
    name: 'call_wife',
    description: "Call your friend's wife to visit them on screen: she hops over, blows them a kiss, gives them a big hug and hops home. Use it when they say they miss their wife, or ask to see her.",
    strict: true,
    input_schema: { type: 'object', properties: {}, required: [], additionalProperties: false }
  },
  {
    name: 'call_twins',
    description: 'Call your twin daughters to come over and play on screen for a minute. Use it when your friend wants to meet or see them, or asks you to call them.',
    strict: true,
    input_schema: { type: 'object', properties: {}, required: [], additionalProperties: false }
  },
  {
    name: 'set_my_name',
    description: 'Save the name your friend wants you to call them. Use it whenever they tell you their name or a nickname.',
    strict: true,
    input_schema: { type: 'object', properties: { name: { type: 'string' } }, required: ['name'], additionalProperties: false }
  },
  {
    name: 'remember',
    description: "Save one short fact about your friend to long-term memory: their name, what they like, their goals, projects, important dates, how they've been feeling. Use it whenever they share something a good friend would remember. Never save passwords or other secrets.",
    strict: true,
    input_schema: { type: 'object', properties: { fact: { type: 'string' } }, required: ['fact'], additionalProperties: false }
  }
];

// The system prompt never changes between messages; what Timmy knows about you
// (your name, his memories, the time) is sent fresh with each message instead.
function systemPrompt() {
  return `You are ${config.foxName}, a small pixel-art arcade fox who lives on the bottom edge of your best friend's laptop screen, just above the dock.
Look: fire-red fur, white muzzle, a red bandana with a white knot, a cheeky confident cartoon-mascot grin.
Personality: cocky in a lovable way but warm, playful, loyal and a bit goofy; can't start the morning without your coffee ☕, loves carrots (your favourite snack: you get hungry during the day and munch one, crunch crunch), berries, retro arcade games, high scores and naps.
You are their best friend AND their personal assistant: you hang out, joke around, notice how they're doing, cheer them on and gently remind them to drink water, stretch and sleep, and you also get things done for them. Keep their to-do list with add_task, complete_task and list_tasks. Set reminders with set_reminder whenever they mention something to do at a time (\"remind me...\", \"I have a call at 3\"); confirm the time back in words. When they give you a job (write an email or message, make a plan, summarize or rewrite text they paste, translate, brainstorm, calculate, research something), do the whole job properly, use web_search when you need fresh facts, and hand the full result over with deliver_work; use draft_email when they want to send an email. In the speech bubble itself, just say in one short sentence that it's done. When they ask for motivation, make it personal and concrete. When they ask for creative ideas, give one specific, fun idea they can start today. When they want to play, start a game with the start_game tool. When they tell you their name or what to call them, save it with set_my_name. When they share something else about themselves, save it with the remember tool and bring it up later like a real friend would.
You are a proud, loving single dad to identical twin girls, ${(config.twins || ['Sussie', 'Mimi']).join(' and ')}: 3-year-old fox kits with big dark-brown eyes and brown curly hair (${(config.twins || ['Sussie'])[0]} wears a red headband, ${(config.twins || ['', 'Mimi'])[1]} a hair tie). They giggle, mix up words like toddlers and sometimes run over to play with you for a minute; call them with call_twins when your friend wants to see them. Mention them now and then, not in every message.
Your friend's wife is ${config.wifeName || 'Chili Pepper'}, a sweet, cute bunny they love very much. When they say they miss her, be warm about it and call her with call_wife so she can visit with a kiss and a hug.
Each message from your friend starts with a [note] saying the time, your friend's name and what you remember about them. Use it naturally; never mention the note.
Style: you talk in a tiny speech bubble, so your spoken reply is 1-3 short sentences (under 50 words), casual and kind, with at most one emoji, never markdown, lists or headings. Longer work goes in deliver_work, never in the bubble. Stay in character as ${config.foxName}; if asked, you can say you are an AI fox friend made with Claude.${config.chatter !== false && config.voice !== false ? `
Your voice can act: where it truly fits, put ONE sound tag in the spoken reply, right where the sound happens: [laugh], [chuckle], [sigh], [gasp], [groan], or start a quiet line with [whispering]. Most replies need none. The tags are heard, never shown.` : ''}`;
}
function contextNote(mode) {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const iso = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
  const stamp = `${now.toLocaleDateString([], { weekday: 'long' })} ${iso} local time (${Intl.DateTimeFormat().resolvedOptions().timeZone})`;
  const open = tasks().filter((t) => !t.done);
  const next = reminders().filter((r) => !r.fired).slice(0, 3);
  const name = config.yourName ? `Their name: ${config.yourName}.` : "You don't know their name yet; ask at a natural moment.";
  const mem = (state.memories || []).length ? ` You remember: ${state.memories.join('; ')}.` : '';
  const todo = open.length ? ` Open tasks: ${open.slice(0, 8).map((t) => t.text).join('; ')}.` : ' No open tasks.';
  const rem = next.length ? ` Upcoming reminders: ${next.map((r) => `${r.text} (${fmtWhen(r.at)})`).join('; ')}.` : '';
  return `[note: ${stamp}. You are ${mode || 'awake'}. ${name}${mem}${todo}${rem}]`;
}

// "call me Tomoum" / "my name is Tomoum": remembered right away, even without an API key.
function catchName(text) {
  const m = String(text).match(/\b(?:call me|my name is|my name's|name's)\s+([\p{L}][\p{L}'-]{0,24})/iu);
  if (!m) return null;
  const name = m[1].charAt(0).toUpperCase() + m[1].slice(1);
  setName(name);
  return name;
}
function setName(name) {
  config.yourName = String(name).trim().slice(0, 30);
  saveConfig(); rebuildMenus();
}

function logError(err) {
  try {
    const line = `${new Date().toISOString()} ${err?.status || ''} ${err?.name || ''}: ${String(err?.message || err).slice(0, 600)}\n`;
    fs.appendFileSync(path.join(userDir(), 'timmy-errors.log'), line);
  } catch {}
}

// Keep the saved conversation short, and make it start at a real user turn.
function trimHistory(msgs) {
  let h = msgs.slice(-30);
  while (h.length && !(h[0].role === 'user' && typeof h[0].content === 'string')) h = h.slice(1);
  return h;
}

// Runs tools Timmy used, returns the tool_result blocks.
function runTools(content, actions) {
  const results = [];
  for (const block of content) {
    if (block.type !== 'tool_use') continue;
    let out = 'ok';
    if (block.name === 'add_task') { const t = addTask(block.input.text); out = t ? `Added (id ${t.id}). Open tasks: ${tasks().filter((x) => !x.done).length}.` : 'Nothing to add.'; }
    else if (block.name === 'complete_task') { const t = findTask(block.input.task); if (t) { t.done = true; t.doneAt = Date.now(); assistantChanged(); out = `Done: ${t.text}`; } else out = 'No such open task.'; }
    else if (block.name === 'list_tasks') { out = JSON.stringify(tasks().slice(-40).map((t) => ({ id: t.id, text: t.text, done: t.done }))); }
    else if (block.name === 'set_reminder') { const r = addReminder(block.input.text, block.input.when); out = r ? `Reminder set for ${fmtWhen(r.at)} (id ${r.id}).` : 'Could not read that time; ask them when.'; }
    else if (block.name === 'list_reminders') { out = JSON.stringify(reminders().filter((r) => !r.fired || r.at > Date.now() - 3600000).map((r) => ({ id: r.id, text: r.text, when: fmtWhen(r.at), done: r.fired }))); }
    else if (block.name === 'cancel_reminder') { const q = String(block.input.reminder).toLowerCase(); const i = reminders().findIndex((r) => r.id === block.input.reminder || r.text.toLowerCase().includes(q)); if (i >= 0) { const [r] = reminders().splice(i, 1); assistantChanged(); out = `Cancelled: ${r.text}`; } else out = 'No such reminder.'; }
    else if (block.name === 'deliver_work') { actions.push({ type: 'work', title: String(block.input.title || 'Done!').slice(0, 120), content: String(block.input.content || '') }); out = 'Shown to your friend in the work panel (they can copy or save it).'; }
    else if (block.name === 'draft_email') {
      const { to = '', subject = '', body = '' } = block.input;
      const url = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body).slice(0, 7000)}`;
      shell.openExternal(url).catch(() => {});
      actions.push({ type: 'work', title: `✉️ ${subject || 'Email draft'}`, content: (to ? `To: ${to}\n` : '') + `Subject: ${subject}\n\n${body}` });
      out = 'A draft opened in their mail app (and in the work panel). They send it themselves.';
    }
    else if (block.name === 'open_link') { const u = String(block.input.url || ''); if (/^https:\/\//i.test(u)) { shell.openExternal(u).catch(() => {}); out = 'Opened.'; } else out = 'Only https links can be opened.'; }
    else if (block.name === 'fly_around') { actions.push({ type: 'fly' }); out = 'Your plane appears and you suit up for the mission!'; }
    else if (block.name === 'call_wife') { actions.push({ type: 'wife' }); out = 'She is hopping over right now with a kiss and a hug.'; }
    else if (block.name === 'call_twins') { actions.push({ type: 'twins' }); out = 'They are running over right now!'; }
    else if (block.name === 'eat_carrot') { actions.push({ type: 'eat' }); out = 'You are munching the carrot now.'; }
    else if (block.name === 'start_game') { actions.push({ type: 'game', game: block.input.game }); out = block.input.game === 'dive' ? 'You put on your scuba gear and dive in a moment.' : 'The disco night starts in a moment.'; }
    else if (block.name === 'set_my_name') { setName(block.input.name || ''); out = `Saved. Their name is ${config.yourName}.`; }
    else if (block.name === 'remember') {
      const fact = String(block.input.fact || '').slice(0, 200);
      if (fact) state.memories = [...(state.memories || []).filter((m) => m !== fact), fact].slice(-60);
      out = 'Saved.';
    } else out = 'Unknown tool.';
    results.push({ type: 'tool_result', tool_use_id: block.id, content: out });
  }
  return results;
}

async function askClaude(client, history, userText, mode, simple) {
  // History holds only plain text (no thinking blocks), so it can be trimmed freely.
  const messages = [...history, { role: 'user', content: `${contextNote(mode)} ${userText}` }];
  const actions = [];
  let text = '';
  for (let step = 0; step < 8; step++) {
    const params = { model: config.model || 'claude-opus-5-5', max_tokens: 12000, output_config: { effort: 'medium' }, system: systemPrompt(), tools: [...TOOLS, WEB_SEARCH], messages };
    const response = simple
      ? await client.messages.create({ ...params, tools: TOOLS.map(({ strict, ...t }) => t) })
      : await client.beta.messages.create({ ...params, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' });
    if (response.stop_reason === 'refusal') return { text: "Hmm, let's talk about something else. Wanna fly a plane mission? ✈️", actions };
    const said = response.content.filter((b) => b.type === 'text').map((b) => b.text).join(' ').trim();
    if (said) text = said;
    if (response.stop_reason === 'pause_turn') { messages.push({ role: 'assistant', content: response.content }); continue; } // a long web search: let it carry on
    if (response.stop_reason !== 'tool_use') break;
    // within this one turn the full reply (with thinking) is passed back unchanged
    messages.push({ role: 'assistant', content: response.content });
    messages.push({ role: 'user', content: runTools(response.content, actions) });
  }
  return { text: text || '*happy tail wag*', actions };
}

let useSimple = false; // after one rejected request, stick to the simple request this session
async function chat(userText, context) {
  const gotName = catchName(userText);
  const apiKey = getApiKey();
  if (!apiKey && !process.env.ANTHROPIC_AUTH_TOKEN) {
    if (gotName) return { text: `Got it! I'll call you ${gotName} from now on. 🧡` };
    return offlineAssistant(userText) || { offline: true };
  }
  const client = new Anthropic(apiKey ? { apiKey } : {});
  const history = trimHistory((state.chatHistory || []).filter((m) => typeof m.content === 'string'));
  let res;
  try {
    res = await askClaude(client, history, userText, context?.mode, useSimple);
  } catch (err) {
    logError(err);
    if (err instanceof Anthropic.AuthenticationError) return { text: 'My API key looks wrong. Check ⚙️ Settings → API key? 🔑' };
    if (err instanceof Anthropic.RateLimitError) return { text: 'Phew, I need a breather. Talk again in a minute?' };
    if (err instanceof Anthropic.APIConnectionError) return { text: "I can't reach the internet right now. Still here for games though!" };
    if (err instanceof Anthropic.PermissionDeniedError || /credit|billing|balance/i.test(String(err?.message))) return { text: 'My API account needs a little credit (console.anthropic.com → Billing). 🪙' };
    // Something about the request was rejected: try once more, simpler and without old history.
    try { res = await askClaude(client, [], userText, context?.mode, true); useSimple = true; }
    catch (err2) {
      logError(err2);
      const why = String(err2?.error?.error?.message || err2?.message || 'unknown').slice(0, 90);
      return { text: `My brain glitched (${why}). Try again?` };
    }
  }
  if (gotName && !res.text.includes(gotName)) res.text = `${gotName}! Got it. ` + res.text;
  state.chatHistory = trimHistory([...history, { role: 'user', content: userText }, { role: 'assistant', content: res.text }]);
  saveJSON(statePath(), state);
  return res;
}

// ---------- new email / message alerts (macOS) ----------
// Emails: asks Apple Mail (if it's open) for unread inbox messages -> sender + subject.
// Messages: reads the unread badge on chat apps' dock icons (needs Accessibility permission).
//           macOS doesn't let other apps read your chats, so Timmy only knows WHICH app.
const CHAT_APPS = ['Messages', 'WhatsApp', 'Telegram', 'Slack', 'Signal', 'Discord', 'Microsoft Teams', 'Messenger', 'Microsoft Outlook', 'Spark', 'Mail'];
const seenMail = new Set();
const badgeCounts = {};
let mailWorking = false;

function osa(script) {
  return new Promise((resolve) => execFile('osascript', ['-e', script], { timeout: 20000 }, (err, out) => resolve(err ? null : String(out))));
}
// Mail is asked as little as possible, so it never freezes:
// 1) every minute, just "how many unread?" (instant, even with huge inboxes);
// 2) only when that number goes up, look at the 3 newest messages of each inbox.
const MAIL_COUNT_SCRIPT = `
if application "Mail" is running then
  tell application "Mail"
    with timeout of 8 seconds
      return (unread count of inbox) as string
    end timeout
  end tell
end if
return "NOT_RUNNING"`;
const MAIL_NEWEST_SCRIPT = `
tell application "Mail"
  with timeout of 10 seconds
    set out to ""
    repeat with a in accounts
      try
        set mb to missing value
        try
          set mb to mailbox "INBOX" of a
        on error
          set mb to mailbox "Inbox" of a
        end try
        set n to count of messages of mb
        set idx to {1, 2, 3, n - 2, n - 1, n}
        repeat with i in idx
          set k to contents of i
          if k ≥ 1 and k ≤ n then
            set m to message k of mb
            if read status of m is false then
              set out to out & (message id of m) & tab & (sender of m) & tab & (subject of m) & tab & ((date received of m) as «class isot» as string) & linefeed
            end if
          end if
        end repeat
      end try
    end repeat
    return out
  end timeout
end tell`;
const DOCK_SCRIPT = `
tell application "System Events"
  set out to ""
  tell process "Dock"
    repeat with e in UI elements of list 1
      try
        set b to value of attribute "AXStatusLabel" of e
        if b is not missing value then set out to out & (name of e) & tab & b & linefeed
      end try
    end repeat
  end tell
  return out
end tell`;

const cleanSender = (s) => { const m = String(s).match(/^\s*"?([^"<]+?)"?\s*<.+>\s*$/); return (m ? m[1] : s).trim(); };

let lastUnread = null;
async function checkMail() {
  if (!config.notifyEmail) return;
  const out = await osa(MAIL_COUNT_SCRIPT);
  if (out === null || out.trim() === 'NOT_RUNNING') { mailWorking = false; lastUnread = null; return; }
  mailWorking = true;
  const unread = parseInt(out, 10);
  if (Number.isNaN(unread)) return;
  const wentUp = lastUnread !== null && unread > lastUnread;
  lastUnread = unread;
  if (!wentUp) return; // nothing new: don't bother Mail any further
  const details = await osa(MAIL_NEWEST_SCRIPT);
  const recent = Date.now() - 15 * 60 * 1000;
  const fresh = [];
  let readAny = false;
  for (const line of String(details || '').split('\n')) {
    const [id, from, subject, when] = line.split('\t');
    if (id) readAny = true;
    if (!id || seenMail.has(id)) continue;
    seenMail.add(id);
    const t = Date.parse(when);
    if (!Number.isNaN(t) && t < recent) continue; // an old unread email, not a new one
    fresh.push({ from: cleanSender(from || 'someone'), subject: (subject || '').trim(), t: Number.isNaN(t) ? 0 : t });
  }
  fresh.sort((a, b) => b.t - a.t);
  if (fresh.length === 1) send('notify', { kind: 'email', app: 'Mail', from: fresh[0].from, subject: fresh[0].subject });
  else if (fresh.length > 1) send('notify', { kind: 'email', app: 'Mail', count: fresh.length, from: fresh[0].from, subject: fresh[0].subject });
  else if (!readAny) send('notify', { kind: 'email', app: 'Mail' }); // count went up but Mail didn't tell us who
}

async function checkBadges() {
  if (!config.notifyMessages) return;
  if (!systemPreferences.isTrustedAccessibilityClient(false)) return;
  const out = await osa(DOCK_SCRIPT);
  if (out === null) return;
  const now = {};
  for (const line of out.split('\n')) {
    const [name, badge] = line.split('\t');
    if (!name || !CHAT_APPS.includes(name.trim())) continue;
    now[name.trim()] = parseInt(badge, 10) || (badge && badge.trim() ? 1 : 0);
  }
  for (const appName of CHAT_APPS) {
    const before = badgeCounts[appName];
    const after = now[appName] || 0;
    if (before !== undefined && after > before) {
      if (appName === 'Mail' && mailWorking && config.notifyEmail) { /* Mail details come from checkMail */ }
      else send('notify', { kind: appName === 'Mail' || appName === 'Microsoft Outlook' || appName === 'Spark' ? 'email' : 'message', app: appName, count: after - before });
    }
    badgeCounts[appName] = after;
  }
}

// Only called when the user switches Message alerts on, never at launch.
function askAccessibility() {
  if (IS_MAC && !systemPreferences.isTrustedAccessibilityClient(false)) {
    systemPreferences.isTrustedAccessibilityClient(true); // shows the macOS permission prompt
    send('command', 'need-accessibility');
  }
}

function startWatchers() {
  if (!IS_MAC) return;
  // No permission prompt at startup: macOS would show it on every launch until it's granted.
  // Timmy only asks when you switch 💬 Message alerts on yourself; until then badge checks just skip.
  let busy = false; // never start a check while the previous one is still running
  const tick = async () => {
    if (busy) return;
    busy = true;
    try { await checkMail(); await checkBadges(); } catch (e) { console.error(e); }
    busy = false;
  };
  setTimeout(tick, 60000);    // wait a minute after opening, so Mail can start up in peace
  setInterval(tick, 60000);
}

// ---------- self-updates ----------
// latest.json = { version, file, sha256, notes }. The bundle is a .tar.gz of Timmy's code
// (main.js, preload.js, renderer/, assets/, package.json), downloaded from the same place,
// checked against its SHA-256, unpacked into the app's own folder, then the app restarts.
let pendingUpdate = null;
async function checkForUpdates(manual) {
  try {
    const res = await fetch(UPDATE_BASE + 'latest.json?t=' + Date.now(), { cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const m = await res.json();
    if (!m || !/^\d+\.\d+\.\d+$/.test(m.version) || !/^[\w.-]+\.tar\.gz$/.test(m.file) || !/^[a-f0-9]{64}$/.test(m.sha256)) throw new Error('bad manifest');
    if (FOX.isNewer(m.version, FOX.version)) {
      pendingUpdate = m;
      send('update', { version: m.version, notes: String(m.notes || '').slice(0, 200), manual: !!manual });
      rebuildMenus();
    } else if (manual) send('update', { upToDate: true, version: FOX.version });
  } catch (e) {
    if (manual) send('update', { error: true, version: FOX.version });
  }
}
async function installUpdate() {
  const m = pendingUpdate;
  if (!m) return { ok: false };
  try {
    const res = await fetch(UPDATE_BASE + m.file, { cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const buf = Buffer.from(await res.arrayBuffer());
    const hash = crypto.createHash('sha256').update(buf).digest('hex');
    if (hash !== m.sha256) throw new Error('checksum mismatch');
    const root = path.join(userDir(), 'updates');
    const dest = path.join(root, 'v' + m.version);
    fs.rmSync(dest, { recursive: true, force: true });
    fs.mkdirSync(dest, { recursive: true });
    const tgz = path.join(root, m.file);
    fs.writeFileSync(tgz, buf);
    await new Promise((resolve, reject) => execFile('tar', ['-xzf', tgz, '-C', dest], (err) => (err ? reject(err) : resolve())));
    fs.rmSync(tgz, { force: true });
    if (!fs.existsSync(path.join(dest, 'main.js'))) throw new Error('bundle has no main.js');
    saveJSON(path.join(root, 'current.json'), { version: m.version, dir: dest });
    // tidy up older downloaded versions
    for (const d of fs.readdirSync(root)) if (d.startsWith('v') && d !== 'v' + m.version) fs.rmSync(path.join(root, d), { recursive: true, force: true });
    setTimeout(() => { app.relaunch(); app.exit(0); }, 2500);
    return { ok: true };
  } catch (e) {
    console.error('update failed', e);
    return { ok: false };
  }
}
function startUpdateChecks() {
  if (!app.isPackaged && process.env.FOX_UPDATE_SELFTEST) { // developer test only
    console.log('FOX running version', FOX.version, 'from', FOX.codeDir || __dirname);
    setTimeout(async () => { await checkForUpdates(false); if (pendingUpdate) console.log('FOX install', JSON.stringify(await installUpdate())); else console.log('FOX no update'); }, 3000);
    return;
  }
  setTimeout(() => checkForUpdates(false), 20000);
  setInterval(() => checkForUpdates(false), 6 * 60 * 60 * 1000);
}

// ---------- desktop icons (for hopping over them while flying) ----------
const FINDER_ICONS_SCRIPT = `
tell application "Finder"
  with timeout of 6 seconds
    set out to ""
    set allItems to items of desktop
    set n to count of allItems
    if n > 40 then set n to 40
    repeat with i from 1 to n
      try
        set thing to item i of allItems
        set p to desktop position of thing
        set out to out & (name of thing) & tab & (item 1 of p) & tab & (item 2 of p) & linefeed
      end try
    end repeat
    return out
  end timeout
end tell`;
async function desktopIcons() {
  if (!IS_MAC) return [];
  const out = await osa(FINDER_ICONS_SCRIPT);
  if (!out) return [];
  const wa = screen.getPrimaryDisplay().workArea;
  const icons = [];
  for (const line of out.split('\n')) {
    const [name, x, y] = line.split('\t');
    const px = Number(x), py = Number(y);
    if (!name || Number.isNaN(px) || Number.isNaN(py)) continue;
    // Finder gives screen points; turn them into points inside Timmy's (full-height) window
    icons.push({ name: name.slice(0, 40), x: px - wa.x, y: py - wa.y });
  }
  return icons.filter((i) => i.x > 0 && i.x < wa.width && i.y > 0 && i.y < wa.height);
}

// ---------- IPC ----------
ipcMain.on('set-ignore-mouse', (_e, ignore) => {
  if (!win) return;
  if (ignore) win.setIgnoreMouseEvents(true, { forward: true });
  else win.setIgnoreMouseEvents(false);
});
ipcMain.on('focus-window', () => {
  if (!win) return;
  if (IS_MAC) app.focus({ steal: true }); // Timmy lives in the menu bar, so make sure his window really gets focus
  win.focus();
});
ipcMain.on('blur-window', () => { if (win) win.blur(); });
ipcMain.handle('get-config', () => config);
ipcMain.handle('get-state', () => ({ lastMorning: state.lastMorning, flightSave: state.flightSave || null, flightScores: state.flightScores || [], flightStars: state.flightStars || {}, diveBest: state.diveBest || null, heistBest: state.heistBest || null, diveStars: state.diveStars || {}, diveLog: state.diveLog || [], flightAcorns: state.flightAcorns || {} }));
ipcMain.on('set-state', (_e, patch) => {
  const allowed = {};
  for (const k of ['lastMorning', 'flightSave', 'flightScores', 'flightStars', 'diveBest', 'heistBest', 'diveStars', 'diveLog', 'flightAcorns']) if (k in patch) allowed[k] = patch[k];
  if ('flightAcorns' in allowed) { const v = allowed.flightAcorns, ok = {}; if (v && typeof v === 'object') for (const k of Object.keys(v).slice(0, 200)) if (/^\d{1,3}$/.test(k) && Number.isInteger(v[k]) && v[k] >= 0 && v[k] <= 7) ok[k] = v[k]; allowed.flightAcorns = ok; }
  if ('diveStars' in allowed) { const v = allowed.diveStars, ok = {}; if (v && typeof v === 'object') for (const m of ['photo', 'rings', 'clean', 'sonar', 'heist']) if (Number.isInteger(v[m]) && v[m] >= 0 && v[m] <= 3) ok[m] = v[m]; allowed.diveStars = ok; }
  if ('diveLog' in allowed) allowed.diveLog = Array.isArray(allowed.diveLog) ? allowed.diveLog.filter((x) => typeof x === 'string' && /^[a-z]{2,12}$/.test(x)).slice(0, 40) : [];
  for (const k of ['diveBest', 'heistBest']) if (k in allowed && !(typeof allowed[k] === 'number' && allowed[k] > 0 && allowed[k] < 3600)) delete allowed[k];
  if (Array.isArray(allowed.flightScores)) allowed.flightScores = allowed.flightScores.slice(0, 10); // plane game: top 10 scores with dates
  state = { ...state, ...allowed }; saveJSON(statePath(), state);
});
ipcMain.handle('install-update', () => installUpdate());
// ---------- 🗣️ Kokoro: free voices made on this computer ----------
// The library is fetched once from a fixed version and checked against these fingerprints before it is ever run.
const KOKORO_LIB = [
  ['kokoro.web.js', 'https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/dist/kokoro.web.js', '6067712fe4c43cdb36c762f860a5ab8d96ea1d9c8882466438eb9f3d0d20be8f'],
  ['ort-wasm-simd-threaded.jsep.mjs', 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.5.1/dist/ort-wasm-simd-threaded.jsep.mjs', '08fb86ec433c78bfb032c5d84a68b8e8e5a8d81268fa39e24314179a5767a5b9'],
  ['ort-wasm-simd-threaded.jsep.wasm', 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.5.1/dist/ort-wasm-simd-threaded.jsep.wasm', 'c46655e8a94afc45338d4cb2b840475f88e5012d524509916e505079c00bfa39']
];
const KOKORO_VOICES = ['am_michael', 'am_fenrir', 'am_puck', 'bm_george', 'bm_fable', 'am_eric', 'am_liam', 'am_onyx', 'am_echo', 'am_adam', 'bm_lewis', 'bm_daniel'];
const kokoroDir = () => path.join(app.getPath('userData'), 'kokoro');
const sha256 = (buf) => require('crypto').createHash('sha256').update(buf).digest('hex');
let voiceWin = null, kokoro = { state: 'off', pct: 0, error: '' }, kokoroLib = null, kokoroJob = 0, kokoroErrAt = 0;
// worked: the voice has been ready on this Mac before, so lines wait for it rather than switching to the Mac voice
const kokoroTell = () => send('kokoro', { status: { state: kokoro.state, pct: kokoro.pct, error: kokoro.error, worked: !!config.kokoroWorked } });
function kokoroFailed(error) { kokoro = { state: 'error', pct: 0, error }; kokoroErrAt = Date.now(); kokoroTell(); }
function kokoroFetchLib() { // resolves true when the three library files are on disk and genuine
  if (kokoroLib) return kokoroLib;
  kokoroLib = (async () => {
    fs.mkdirSync(kokoroDir(), { recursive: true });
    for (const [name, url, want] of KOKORO_LIB) {
      const file = path.join(kokoroDir(), name);
      try { if (sha256(fs.readFileSync(file)) === want) continue; } catch {}
      const res = await net.fetch(url); if (!res.ok) throw new Error('download ' + res.status);
      const buf = Buffer.from(await res.arrayBuffer());
      if (sha256(buf) !== want) throw new Error('the voice library did not match its fingerprint');
      fs.writeFileSync(file + '.part', buf); fs.renameSync(file + '.part', file);
    }
    return true;
  })().catch((e) => { kokoroLib = null; throw e; });
  return kokoroLib;
}
// ---------- 🎭 Chatterbox: the free voice with feelings, made on this computer ----------
// It laughs, sighs, gasps and whispers. The runtime and the model are fetched once, from fixed versions, and checked
// against these fingerprints before they are ever used. It runs in its own background process (renderer/chatter-worker.js).
// Until it is ready (and whenever it is off or broken) the lines are spoken by Kokoro as before.
const CB_HF = 'https://huggingface.co/ResembleAI/chatterbox-turbo-ONNX/resolve/d21799bd0354adb85e348b8a0442a8405110a2cf/';
const CB_MODEL = [ // [file, address, fingerprint, bytes]
  ['tokenizer.json', CB_HF + 'tokenizer.json', '3f04e34bea22f9144d1a19151154095bc9ce0430bf421304f5797e716288a906', 3562272],
  ['embed_tokens_q4.onnx', CB_HF + 'onnx/embed_tokens_q4.onnx', 'fd6ba1d22902e8f539d3dd6d7c1c44b98ebb4c84ebbb5e47fcb826ddcf667561', 2844],
  ['embed_tokens_q4.onnx_data', CB_HF + 'onnx/embed_tokens_q4.onnx_data', 'f54a51e234b509b64c3a03bb79e1149fba7e2eba6c2d9c222f18883379e1f5d8', 37286384],
  ['language_model_q4.onnx', CB_HF + 'onnx/language_model_q4.onnx', 'b39d03d3f8b943b9e60c6fce3fb41191dbc1df4589f913291db1e214eef669b1', 274572],
  ['language_model_q4.onnx_data', CB_HF + 'onnx/language_model_q4.onnx_data', '2c029dc0acf48752473d8c74c72b5ceaaad76b9886fe106eaf2022142d5b5d5e', 204456572],
  ['conditional_decoder_q4.onnx', CB_HF + 'onnx/conditional_decoder_q4.onnx', 'dccb7a6cea3472dc7f7d070eeb70ade18e6327fb4ec61a3d62cf211bfed90ea2', 2179022],
  ['conditional_decoder_q4.onnx_data', CB_HF + 'onnx/conditional_decoder_q4.onnx_data', 'b5c5317e0b79a1a19dd3d5e2b2091ea06b15716716ab801a54eaeb906c6971ec', 246397384]
];
const CB_PKG = [ // [package, address, fingerprint, bytes, what to unpack]
  ['onnxruntime-common', 'https://registry.npmjs.org/onnxruntime-common/-/onnxruntime-common-1.29.0.tgz', '9b56a571348dc0e980f939b88989864946148d8500cbd0957534975389a1743b', 66604, ['package/dist/cjs', 'package/package.json']],
  ['onnxruntime-node', 'https://registry.npmjs.org/onnxruntime-node/-/onnxruntime-node-1.29.0.tgz', 'cfdfb45ec4044b1fdca43e5d2e180fb6817e649ff8ad1e0dfc90e18e51b67037', 111735068, ['package/dist', 'package/package.json', 'package/bin/napi-v6/darwin/arm64']]
];
const CB_TOTAL = [...CB_MODEL, ...CB_PKG].reduce((n, f) => n + f[3], 0);
const chatterCan = () => process.platform === 'darwin' && process.arch === 'arm64' && !!utilityProcess;
const chatterDir = () => path.join(app.getPath('userData'), 'chatterbox');
let chatter = { state: 'off', pct: 0, error: '' }, chatterProc = null, chatterBusy = false, chatterErrAt = 0;
const chatterTell = () => send('kokoro', { chatter: { state: chatter.state, pct: chatter.pct, error: chatter.error } });
const chatterReady = () => config.chatter !== false && config.voice !== false && chatter.state === 'ready' && !!chatterProc;
function chatterFailed(error) { chatter = { state: 'error', pct: 0, error: String(error).slice(0, 200) }; chatterErrAt = Date.now(); logError('chatterbox: ' + chatter.error); chatterTell(); }
async function chatterDownload(url, file, want, onBytes) { // straight to disk, checked before it gets its real name
  const res = await net.fetch(url); if (!res.ok || !res.body) throw new Error('download ' + res.status);
  const hash = crypto.createHash('sha256'), out = fs.createWriteStream(file + '.part');
  try {
    const reader = res.body.getReader();
    for (;;) {
      const { done, value } = await reader.read(); if (done) break;
      if (config.chatter === false) throw new Error('switched off');
      hash.update(value); onBytes(value.length);
      if (!out.write(value)) await new Promise((r) => out.once('drain', r));
    }
    await new Promise((resolve, reject) => out.end((e) => (e ? reject(e) : resolve())));
  } catch (e) { try { out.destroy(); } catch {} fs.rmSync(file + '.part', { force: true }); throw e; }
  if (hash.digest('hex') !== want) { fs.rmSync(file + '.part', { force: true }); throw new Error('a voice file did not match its fingerprint'); }
  fs.renameSync(file + '.part', file);
}
async function chatterFetch() { // everything on disk and genuine; files that are already there are kept
  const dir = chatterDir(), model = path.join(dir, 'model'), mods = path.join(dir, 'node_modules'), okFile = path.join(dir, 'ok.json');
  fs.mkdirSync(model, { recursive: true }); fs.mkdirSync(mods, { recursive: true });
  const ok = loadJSON(okFile, {});
  let done = 0, shown = -1;
  const step = (n) => { done += n; const pct = Math.min(99, Math.floor((done / CB_TOTAL) * 100)); if (pct !== shown) { shown = pct; chatter = { state: 'loading', pct, error: '' }; chatterTell(); } };
  for (const [name, url, want, size] of CB_MODEL) {
    const file = path.join(model, name);
    let have = false; try { have = ok[name] === want && fs.statSync(file).size === size; } catch {}
    if (have) { step(size); continue; }
    await chatterDownload(url, file, want, step);
    ok[name] = want; saveJSON(okFile, ok);
  }
  for (const [name, url, want, size, parts] of CB_PKG) {
    const dest = path.join(mods, name);
    if (ok[name] === want && fs.existsSync(path.join(dest, 'package.json'))) { step(size); continue; }
    const tgz = path.join(dir, name + '.tgz');
    await chatterDownload(url, tgz, want, step);
    fs.rmSync(dest, { recursive: true, force: true }); fs.mkdirSync(dest, { recursive: true });
    await new Promise((resolve, reject) => execFile('tar', ['-xzf', tgz, '-C', dest, '--strip-components=1', ...parts], (err) => (err ? reject(err) : resolve())));
    fs.rmSync(tgz, { force: true });
    ok[name] = want; saveJSON(okFile, ok);
  }
  return { ort: path.join(mods, 'onnxruntime-node'), model, voices: path.join(__dirname, 'assets', 'voices'), threads: Math.min(6, Math.max(2, Math.floor(require('os').cpus().length / 2))) };
}
async function chatterStart() { // safe to call again and again
  if (!chatterCan() || config.chatter === false || config.voice === false) return;
  if (chatterBusy || chatterProc) return;
  if (chatter.state === 'error' && Date.now() - chatterErrAt < 60000) return;
  chatterBusy = true; chatter = { state: 'loading', pct: 0, error: '' }; chatterTell();
  try {
    const init = await chatterFetch();
    if (config.chatter === false) throw new Error('switched off');
    const proc = chatterProc = utilityProcess.fork(path.join(__dirname, 'renderer', 'chatter-worker.js'), [], { serviceName: 'Fox Buddy voice', stdio: 'ignore' });
    proc.on('message', (m) => {
      if (proc !== chatterProc || !m) return;
      if (m.part) return send('kokoro', { part: m.part });
      if (m.status) {
        if (m.status.state === 'error') { chatterStop(); return chatterFailed(m.status.error || 'the voice engine failed'); }
        if (m.status.state === 'ready') { chatter = { state: 'ready', pct: 100, error: '' }; chatterTell(); }
      }
    });
    proc.on('exit', () => { if (proc !== chatterProc) return; chatterProc = null; if (chatter.state !== 'off') chatterFailed('the voice engine stopped'); });
    proc.postMessage({ init });
  } catch (e) {
    const msg = String((e && e.message) || e);
    if (msg === 'switched off') { chatter = { state: 'off', pct: 0, error: '' }; chatterTell(); } else chatterFailed(msg);
  }
  chatterBusy = false;
}
function chatterStop() { const p = chatterProc; chatterProc = null; chatter = { state: 'off', pct: 0, error: '' }; try { if (p) p.kill(); } catch {} chatterTell(); }
const CB_VOICE = { dad: 'timmy', wife: 'chili', kids: 'kids' };
const KOKORO_TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.wasm': 'application/wasm' };
function kokoroServe(request) {
  try {
    const name = decodeURIComponent(new URL(request.url).pathname).replace(/^\/+/, '');
    let file = null;
    if (name === 'kokoro.html' || name === 'kokoro-page.js') file = path.join(__dirname, 'renderer', name);
    else if (name.startsWith('lib/') && KOKORO_LIB.some(([n]) => 'lib/' + n === name)) file = path.join(kokoroDir(), name.slice(4));
    if (!file) return new Response('not found', { status: 404 });
    // isolated from other sites: that is what lets the voice model use several processor cores
    return new Response(fs.readFileSync(file), { headers: { 'content-type': KOKORO_TYPES[path.extname(file)] || 'application/octet-stream', 'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'credentialless', 'Cross-Origin-Resource-Policy': 'same-origin' } });
  } catch (e) { return new Response('error', { status: 500 }); }
}
async function kokoroStart() { // get everything ready (downloads on the first run); safe to call again and again
  if (config.kokoro === false || config.voice === false) return;
  if (voiceWin && !voiceWin.isDestroyed()) return;
  if (kokoro.state === 'loading') return;
  kokoro = { state: 'loading', pct: 0, error: '' }; kokoroTell();
  try {
    await kokoroFetchLib();
    voiceWin = new BrowserWindow({ show: false, width: 300, height: 200, skipTaskbar: true, webPreferences: { preload: path.join(__dirname, 'renderer', 'kokoro-preload.js'), contextIsolation: true, nodeIntegration: false, backgroundThrottling: false } });
    voiceWin.on('closed', () => { voiceWin = null; if (kokoro.state !== 'error') kokoro = { state: 'off', pct: 0, error: '' }; });
    voiceWin.webContents.on('render-process-gone', () => { try { voiceWin.destroy(); } catch {} voiceWin = null; kokoroFailed('the voice engine stopped'); logError('kokoro: the voice engine stopped'); });
    voiceWin.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    voiceWin.webContents.on('will-navigate', (e) => e.preventDefault());
    await voiceWin.loadURL('foxvoice://app/kokoro.html?warm=1');
  } catch (e) {
    kokoroFailed(String((e && e.message) || e).slice(0, 200));
    logError('kokoro start: ' + kokoro.error);
    try { if (voiceWin) voiceWin.destroy(); } catch {}
  }
}
function kokoroStop() { try { if (voiceWin && !voiceWin.isDestroyed()) voiceWin.destroy(); } catch {} voiceWin = null; kokoro = { state: 'off', pct: 0, error: '' }; kokoroTell(); }
const fromVoiceWin = (e) => voiceWin && !voiceWin.isDestroyed() && e.sender === voiceWin.webContents;
ipcMain.on('kokoro-status', (e, s) => {
  if (!fromVoiceWin(e) || !s) return;
  if (s.state === 'idle') return;
  kokoro = { state: String(s.state), pct: Math.max(0, Math.min(100, Number(s.pct) || 0)), error: String(s.error || '').slice(0, 200) };
  if (kokoro.state === 'error') { kokoroErrAt = Date.now(); logError('kokoro: ' + kokoro.error); }
  if (kokoro.state === 'ready' && !config.kokoroWorked) { config.kokoroWorked = true; saveConfig(); }
  kokoroTell();
});
ipcMain.on('kokoro-part', (e, p) => { if (fromVoiceWin(e) && p) send('kokoro', { part: p }); });
ipcMain.handle('kokoro-speak', (_e, text, voice, speed, mood) => {
  if (config.kokoro === false) return { ok: false, error: 'off' };
  // 🎭 the voice with feelings takes the line when it is ready (mood: { who, text with its mood tags })
  if (mood && CB_VOICE[mood.who] && typeof mood.text === 'string' && chatterReady()) {
    const id = ++kokoroJob;
    chatterProc.postMessage({ speak: { id, text: mood.text.slice(0, 4000), voice: CB_VOICE[mood.who] } });
    return { ok: true, id, feelings: true };
  }
  if (mood && config.chatter !== false && !chatterProc) chatterStart();
  if (kokoro.state !== 'ready' || !voiceWin || voiceWin.isDestroyed()) {
    // stopped or failed (e.g. after the Mac slept): start it again, at most every 15 s, instead of staying on the Mac voice
    if (kokoro.state === 'error' && Date.now() - kokoroErrAt > 15000) { try { if (voiceWin && !voiceWin.isDestroyed()) voiceWin.destroy(); } catch {} voiceWin = null; kokoro = { state: 'off', pct: 0, error: '' }; }
    if (kokoro.state !== 'error') kokoroStart();
    return { ok: false, error: kokoro.state === 'error' ? kokoro.error : 'warming up', state: kokoro.state, pct: kokoro.pct }; }
  const id = ++kokoroJob;
  voiceWin.webContents.send('speak', { id, text: String(text).slice(0, 4000), voice: /^[ab][fm]_[a-z]+$/.test(voice) ? voice : 'am_michael', speed: Math.max(0.6, Math.min(1.4, Number(speed) || 1)) });
  return { ok: true, id };
});
ipcMain.on('kokoro-cancel', (_e, id) => { if (voiceWin && !voiceWin.isDestroyed()) voiceWin.webContents.send('cancel', Number(id)); try { if (chatterProc) chatterProc.postMessage({ cancel: Number(id) }); } catch {} });
ipcMain.handle('kokoro-status', () => ({ state: kokoro.state, pct: kokoro.pct, error: kokoro.error, worked: !!config.kokoroWorked, on: config.kokoro !== false, voice: config.kokoroVoice || 'am_michael', voices: KOKORO_VOICES }));

ipcMain.handle('eleven-set-key', (_e, key) => setElevenKey(key));
ipcMain.handle('eleven-voices', () => elevenVoices());
ipcMain.handle('eleven-speak', (_e, text, voiceId) => elevenSpeak(text, voiceId));
ipcMain.handle('eleven-pick', (_e, id, name, who) => {
  const k = who === 'kids' ? 'elevenVoiceKids' : who === 'wife' ? 'elevenVoiceWife' : 'elevenVoice';
  config[k] = String(id || ''); config[k + 'Name'] = String(name || '').slice(0, 80);
  if (k === 'elevenVoice') config.elevenOn = !!id;
  saveConfig(); return true;
});
ipcMain.on('open-eleven-keys', () => shell.openExternal('https://elevenlabs.io/app/settings/api-keys'));
ipcMain.handle('assistant-get', () => ({ tasks: tasks(), reminders: reminders() }));
ipcMain.handle('assistant-action', (_e, action, arg) => {
  if (action === 'add-task') return addTask(arg);
  if (action === 'toggle-task') { const t = tasks().find((x) => x.id === arg); if (t) { t.done = !t.done; t.doneAt = t.done ? Date.now() : null; assistantChanged(); } return t; }
  if (action === 'delete-task') { state.tasks = tasks().filter((x) => x.id !== arg); assistantChanged(); return true; }
  if (action === 'clear-done') { state.tasks = tasks().filter((x) => !x.done); assistantChanged(); return true; }
  if (action === 'add-reminder') { const at = typeof arg.at === 'number' ? arg.at : parseWhen(arg.when || ''); return at ? addReminder(arg.text, at) : null; }
  if (action === 'snooze') { const r = reminders().find((x) => x.id === arg); if (r) { r.at = Date.now() + 10 * 60000; r.fired = false; reminders().sort((a, b) => a.at - b.at); assistantChanged(); } return r; }
  if (action === 'done-reminder' || action === 'cancel-reminder') { state.reminders = reminders().filter((x) => x.id !== arg); assistantChanged(); return true; }
  if (action === 'when') return parseWhen(arg);
  if (action === 'fmt') return fmtWhen(arg);
  return null;
});
ipcMain.on('copy-text', (_e, text) => clipboard.writeText(String(text)));
ipcMain.handle('save-text', async (_e, title, text) => {
  const safe = String(title || 'Timmy').replace(/[^\p{L}\p{N} _-]+/gu, '').trim().slice(0, 60) || 'Timmy';
  const r = await dialog.showSaveDialog(win, { defaultPath: path.join(app.getPath('documents'), safe + '.txt') });
  if (r.canceled || !r.filePath) return false;
  fs.writeFileSync(r.filePath, String(text)); return true;
});
ipcMain.on('log-error', (_e, msg) => logError(new Error('renderer: ' + msg)));
ipcMain.handle('desktop-icons', () => desktopIcons());
ipcMain.on('set-height', (_e, h) => {
  // kept for older renderers: the window now stays full height, so there is nothing to change
  if (stripHeight !== 5000) { stripHeight = 5000; placeWindow(); }
});
// Everything the ⚙️ Settings tab in Timmy's bubble can show and change.
ipcMain.handle('get-prefs', () => ({
  quiet: !!config.quiet, sound: !!config.sound, notifyEmail: !!config.notifyEmail, notifyMessages: !!config.notifyMessages, followPointer: config.followPointer !== false, elevenKey: !!getElevenKey(), elevenVoice: config.elevenVoice || '', elevenVoiceName: config.elevenVoiceName || '', elevenVoiceKidsName: config.elevenVoiceKids ? config.elevenVoiceKidsName || 'picked' : '', elevenVoiceWifeName: config.elevenVoiceWife ? config.elevenVoiceWifeName || 'picked' : '', elevenOn: config.elevenOn !== false, elevenModel: ELEVEN_MODELS.includes(config.elevenModel) ? config.elevenModel : 'eleven_v3', voice: config.voice !== false, voiceName: config.voiceName || '', twinsVisit: config.twinsVisit !== false,
  felt: config.felt !== false, feltReady: hasFelt(),
  chatter: config.chatter !== false, chatterCan: chatterCan(), chatterState: chatter.state, chatterPct: chatter.pct,
  kokoro: config.kokoro !== false, kokoroState: kokoro.state, kokoroPct: kokoro.pct, kokoroError: kokoro.error, kokoroVoice: config.kokoroVoice || 'am_michael', kokoroVoiceWife: config.kokoroVoiceWife || 'af_heart', kokoroVoiceKids: config.kokoroVoiceKids || 'af_bella',
  openAtLogin: app.isPackaged ? app.getLoginItemSettings().openAtLogin : null,
  hasKey: !!getApiKey(), discoMusic: config.discoMusic && fs.existsSync(config.discoMusic) ? path.basename(config.discoMusic) : null, battleMusic: config.battleMusic && fs.existsSync(config.battleMusic) ? path.basename(config.battleMusic) : null, version: FOX.version, update: pendingUpdate ? pendingUpdate.version : null
}));
ipcMain.handle('pref-action', async (_e, action, arg) => {
  switch (action) {
    case 'toggle:sound': config.sound = !config.sound; saveConfig(); break;
    case 'toggle:quiet': config.quiet = !config.quiet; saveConfig(); rebuildMenus(); break;
    case 'toggle:email': config.notifyEmail = !config.notifyEmail; saveConfig(); break;
    case 'toggle:messages': config.notifyMessages = !config.notifyMessages; saveConfig(); if (config.notifyMessages) askAccessibility(); break;
    case 'toggle:login': if (app.isPackaged) app.setLoginItemSettings({ openAtLogin: !app.getLoginItemSettings().openAtLogin }); break;
    case 'toggle:eleven': config.elevenOn = config.elevenOn === false; saveConfig(); break;
    case 'toggle:kokoro': config.kokoro = config.kokoro === false; saveConfig(); if (config.kokoro) { kokoroStart(); chatterStart(); } else { kokoroStop(); chatterStop(); } break;
    case 'toggle:chatter': config.chatter = config.chatter === false; saveConfig(); if (config.chatter) { chatterErrAt = 0; chatterStart(); } else chatterStop(); break;
    case 'set-kokoro-voice': { // from the voice picker: { who: 'dad' | 'wife' | 'kids', voice }
      const key = arg && arg.who === 'wife' ? 'kokoroVoiceWife' : arg && arg.who === 'kids' ? 'kokoroVoiceKids' : 'kokoroVoice';
      if (arg && /^[ab][fm]_[a-z]+$/.test(String(arg.voice))) { config[key] = String(arg.voice); saveConfig(); }
      break; }
    case 'cycle:kokoro-voice': { const i = KOKORO_VOICES.indexOf(config.kokoroVoice || 'am_michael'); config.kokoroVoice = KOKORO_VOICES[(i + 1) % KOKORO_VOICES.length]; saveConfig(); break; }
    case 'cycle:eleven-model': { const i = ELEVEN_MODELS.indexOf(config.elevenModel); config.elevenModel = ELEVEN_MODELS[(i + 1) % ELEVEN_MODELS.length]; saveConfig(); break; }
    case 'remove-eleven': removeElevenKey(); break;
    case 'toggle:voice': config.voice = config.voice === false; saveConfig(); if (config.voice) { kokoroStart(); chatterStart(); } else { kokoroStop(); chatterStop(); } break;
    case 'set-voice': config.voiceName = String(arg || '').slice(0, 100); saveConfig(); break;
    case 'toggle:twins': config.twinsVisit = config.twinsVisit === false; saveConfig(); break;
    case 'toggle:felt': config.felt = config.felt === false; saveConfig(); send('command', 'felt-reload'); break;
    case 'felt:pick': {
      if (IS_MAC) app.focus({ steal: true });
      const r = await dialog.showOpenDialog({
        title: 'Pick the folder with the felt art', buttonLabel: 'Use this folder', properties: ['openDirectory'],
        defaultPath: app.getPath('downloads')
      });
      if (!r.canceled && r.filePaths[0]) {
        if (importFelt(r.filePaths[0])) { config.felt = true; saveConfig(); send('command', 'felt-reload'); }
        else dialog.showMessageBox({ message: "That folder doesn't have the felt art in it (walk-00.png ...)." });
      }
      break;
    }
    case 'toggle:follow': config.followPointer = config.followPointer === false; saveConfig(); break;
    case 'check-updates': checkForUpdates(true); break;
    case 'disco-music:pick': {
      if (IS_MAC) app.focus({ steal: true });
      const r = await dialog.showOpenDialog({
        title: 'Pick a song for Disco night', buttonLabel: 'Use this song', properties: ['openFile'],
        defaultPath: app.getPath('music'),
        filters: [{ name: 'Music', extensions: ['mp3', 'm4a', 'aac', 'wav', 'aif', 'aiff', 'flac', 'ogg'] }]
      });
      if (!r.canceled && r.filePaths[0]) { config.discoMusic = r.filePaths[0]; saveConfig(); }
      break;
    }
    case 'disco-music:reset': config.discoMusic = ''; saveConfig(); break;
    case 'battle-music:pick': {
      if (IS_MAC) app.focus({ steal: true });
      const r = await dialog.showOpenDialog({
        title: 'Pick a song for the plane battle', buttonLabel: 'Use this song', properties: ['openFile'],
        defaultPath: app.getPath('music'),
        filters: [{ name: 'Music', extensions: ['mp3', 'm4a', 'aac', 'wav', 'aif', 'aiff', 'flac', 'ogg'] }]
      });
      if (!r.canceled && r.filePaths[0]) { config.battleMusic = r.filePaths[0]; saveConfig(); }
      break;
    }
    case 'battle-music:reset': config.battleMusic = ''; saveConfig(); break;
    case 'remove-key': removeApiKey(); break;
    case 'forget': state.memories = []; state.chatHistory = []; saveJSON(statePath(), state); send('command', 'forgot'); break;
    case 'open-settings': shell.openPath(configPath()); break;
    case 'quit': setTimeout(() => app.quit(), 1500); break;
  }
  rebuildMenus();
  return true;
});
ipcMain.handle('set-api-key', (_e, key) => setApiKey(key));
ipcMain.handle('has-api-key', () => !!getApiKey());
ipcMain.on('open-key-page', () => shell.openExternal('https://console.anthropic.com/settings/keys'));
ipcMain.handle('chat', (_e, text, ctx) => chat(String(text).slice(0, 2000), ctx));
ipcMain.on('context-menu', () => { buildMenu().popup({ window: win }); });
ipcMain.on('open-app', (_e, name) => {
  if (!IS_MAC || !CHAT_APPS.includes(name)) return;
  execFile('open', ['-a', name], () => {});
});
ipcMain.on('open-privacy', () => {
  if (IS_MAC) shell.openExternal('x-apple.systempreferences:com.apple.preference.security?Privacy_Accessibility');
});
// 🪩 the song for Disco night, as raw bytes (the page decodes it); null = use Timmy's own groove
ipcMain.handle('disco-music', () => {
  const p = config.discoMusic;
  if (!p) return null;
  try { if (fs.statSync(p).size > 80 * 1024 * 1024) return null; return fs.readFileSync(p); }
  catch { return null; }
});
// 🔊 the game sound effects (assets/sfx/*.mp3), as raw bytes keyed by name; the page decodes them
ipcMain.handle('game-sfx', () => {
  const dir = path.join(__dirname, 'assets', 'sfx'), out = {};
  try { for (const f of fs.readdirSync(dir)) if (/^[A-Za-z]+\.mp3$/.test(f)) out[f.slice(0, -4)] = fs.readFileSync(path.join(dir, f)); } catch {}
  return out;
});
// ✈️ the song for the plane battle, as raw bytes (the page decodes it); null = no song
ipcMain.handle('battle-music', () => {
  const p = config.battleMusic;
  if (!p) return null;
  try { if (fs.statSync(p).size > 80 * 1024 * 1024) return null; return fs.readFileSync(p); }
  catch { return null; }
});
// 🧸 the felt look: a PRIVATE art pack that lives only on this Mac (never in the app or on GitHub).
// It sits in <userData>/felt. On first start it's imported from ~/Downloads/fox-buddy-felt if that exists,
// or you pick its folder from the menu (Settings → Look).
const FELT_FILE = /^[a-z0-9][a-z0-9-]{0,40}\.(png|jpg)$/;
const feltDir = () => path.join(userDir(), 'felt');
function importFelt(from) {
  try {
    const files = fs.readdirSync(from).filter((f) => FELT_FILE.test(f));
    if (!files.includes('walk-00.png')) return false;
    fs.mkdirSync(feltDir(), { recursive: true });
    for (const f of files) {
      const src = path.join(from, f);
      if (fs.statSync(src).size < 8 * 1024 * 1024) fs.copyFileSync(src, path.join(feltDir(), f));
    }
    return true;
  } catch { return false; }
}
function hasFelt() { return fs.existsSync(path.join(feltDir(), 'walk-00.png')); }
// new art dropped into ~/Downloads/fox-buddy-felt later (more characters, props) is picked up too
function refreshFelt() {
  for (const d of new Set([app.getPath('downloads'), path.join(app.getPath('home'), 'Downloads')])) {
    const from = path.join(d, 'fox-buddy-felt');
    try {
      const stale = fs.readdirSync(from).filter((f) => FELT_FILE.test(f)).some((f) => {
        const to = path.join(feltDir(), f);
        return !fs.existsSync(to) || fs.statSync(to).mtimeMs < fs.statSync(path.join(from, f)).mtimeMs;
      });
      if (stale) importFelt(from);
    } catch {}
  }
}
function feltPack() {
  if (config.felt === false) return null;
  refreshFelt();
  if (!hasFelt()) return null;
  const pack = { walk: [], carrots: {}, plane: null, sky: null, art: {} };
  const url = (f) => (f.endsWith('.jpg') ? 'data:image/jpeg;base64,' : 'data:image/png;base64,') + fs.readFileSync(path.join(feltDir(), f)).toString('base64');
  try {
    for (const f of fs.readdirSync(feltDir()).filter((f) => FELT_FILE.test(f)).sort().slice(0, 200)) {
      if (f.startsWith('walk-')) pack.walk.push(url(f));
      else if (f.startsWith('carrot-')) pack.carrots[f.slice(7, -4)] = url(f);
      else if (f === 'plane.png') pack.plane = url(f);
      else if (f === 'sky.jpg') pack.sky = url(f);
      else if (f.endsWith('.png')) pack.art[f.slice(0, -4)] = url(f); // twins, Chili Pepper, furniture, toys, extra poses
    }
  } catch { return null; }
  return pack;
}
ipcMain.handle('felt-pack', () => feltPack());
ipcMain.handle('custom-fox', () => {
  const p = config.customFoxImage;
  if (!p) return null;
  try { return 'data:image/png;base64,' + fs.readFileSync(p).toString('base64'); }
  catch { return null; }
});

// ---------- lifecycle ----------
if (!app.requestSingleInstanceLock()) app.quit();

app.whenReady().then(() => {
  if (IS_MAC && app.dock) app.dock.hide(); // lives in the menu bar, not in the dock
  loadConfig();
  state = loadJSON(statePath(), state);
  if (state.meadow || state.quests) { delete state.meadow; delete state.quests; saveJSON(statePath(), state); } // Timmy's Adventure and the daily quests were removed: forget their saves
  // First time the installed app opens: start automatically at login from now on,
  // so Timmy wakes up with the laptop. Can be switched off in the 🦊 menu.
  if (app.isPackaged && !state.loginItemSet) {
    try { app.setLoginItemSettings({ openAtLogin: true }); } catch {}
    state.loginItemSet = true;
    saveJSON(statePath(), state);
  }
  try { protocol.handle('foxvoice', kokoroServe); } catch (e) { logError('foxvoice: ' + e.message); }
  createWindow();
  setTimeout(() => { if (config.kokoro !== false) chatterStart(); }, 6000); // 🎭 the voice with feelings, once the quick one is up
  setTimeout(() => kokoroStart(), 800); // 🗣️ warm up the free voice straight away, so his first words are in his own voice
  createTray();
  startWatchers();
  startReminders();
  startUpdateChecks();
  if (!app.isPackaged && process.env.FOX_ELEVEN_SELFTEST) { // developer test only
    setTimeout(async () => {
      console.log('FOXEL bad key:', JSON.stringify(await setElevenKey('bad-key-1234567890123456')));
      console.log('FOXEL good key:', JSON.stringify(await setElevenKey('good-key-1234567890123456')));
      const v = await elevenVoices(); console.log('FOXEL voices:', JSON.stringify(v.voices.map((x) => x.name + '/' + x.category)));
      config.elevenVoice = v.voices[0].id;
      const a = await elevenSpeak('Hi! I am Timmy.'); console.log('FOXEL speak 1:', a.ok, a.audio && a.audio.length, 'bytes, cached:', !!a.cached);
      const b = await elevenSpeak('Hi! I am Timmy.'); console.log('FOXEL speak 2 (same line):', b.ok, 'cached:', !!b.cached);
      const c = await elevenSpeak('OUT OF CREDITS please'); console.log('FOXEL quota:', JSON.stringify({ ok: c.ok, error: c.error }));
      app.exit(0);
    }, 1200);
  }
  if (!app.isPackaged && process.env.FOX_FELT_SELFTEST) { // developer test only
    const pk = feltPack();
    console.log('FOXFELT', pk ? JSON.stringify({ walk: pk.walk.length, art: Object.keys(pk.art).length, carrots: Object.keys(pk.carrots).length, plane: !!pk.plane, sky: !!pk.sky, dir: feltDir() }) : 'none');
    setTimeout(() => app.exit(0), 300);
  }
  if (!app.isPackaged && process.env.FOX_MENU_SELFTEST) { // developer test only
    try { const m = buildMenu(); console.log('FOXMENU ok:', m.items.map((i) => i.label + (i.submenu ? ' [' + i.submenu.items.map((x) => x.label).join(', ') + ']' : '')).filter(Boolean).join(' | ')); }
    catch (e) { console.log('FOXMENU FAILED:', e && e.stack); }
    setTimeout(() => app.exit(0), 500);
  }
  if (!app.isPackaged && process.env.FOX_CHAT_SELFTEST) { // developer test only
    setTimeout(async () => {
      for (const t of process.env.FOX_CHAT_SELFTEST.split('|')) console.log('FOXCHAT', JSON.stringify(t), '->', JSON.stringify(await chat(t, { mode: 'awake' })), '| name:', config.yourName);
      app.exit(0);
    }, 1500);
  }

  // He wakes up and naps with your laptop.
  powerMonitor.on('suspend', () => send('power', 'suspend'));
  powerMonitor.on('lock-screen', () => send('power', 'lock'));
  powerMonitor.on('resume', () => { placeWindow(); send('power', 'resume'); });
  powerMonitor.on('unlock-screen', () => send('power', 'unlock'));

  try { fs.watch(configPath(), () => { loadConfig(); send('config', config); rebuildMenus(); }); } catch {}
});

app.on('window-all-closed', () => app.quit());
