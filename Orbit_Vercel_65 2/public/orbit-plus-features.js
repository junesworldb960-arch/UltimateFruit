(() => {
  'use strict';
  if (window.OrbitPlusSuite) return;

  const STATE_KEY = 'orbit.plus.suite.v1';
  const NOTES_KEY = 'orbit.plus.notes.v1';
  const PREFS_KEY = 'orbit.plus.prefs.v1';
  const LINKS_KEY = 'orbit.plus.links.v1';

  const THEMES = [
    { id: 'mint', label: 'Mint', accent: '#76efc4', accent2: '#c2f987' },
    { id: 'cyber', label: 'Cyber Blue', accent: '#62d4ff', accent2: '#a8b8ff' },
    { id: 'amber', label: 'Sunset Amber', accent: '#ffba6b', accent2: '#ffe28a' },
    { id: 'sakura', label: 'Sakura Pink', accent: '#ff96c5', accent2: '#ffd0e6' },
    { id: 'lime', label: 'Neon Lime', accent: '#b7f95c', accent2: '#e9ff99' }
  ];

  const APPS = [
    { name: 'Frontier Command', desc: 'Build and manage a remote colony, research technology, and complete seeded missions', href: './apps/frontier/', tag: 'Strategy', id: 'frontier' },
    { name: 'Orbit Expedition Lab', desc: 'Eight seeded puzzle engines, daily runs, sprint, survival and shareable codes', href: './apps/expedition/', tag: 'Puzzle', id: 'expedition' },
    { name: 'FourNums / Twenty Four Lab', desc: 'Mental math puzzles, daily vaults & practice', href: './apps/four/', tag: 'Math', id: 'four' },
    { name: 'FourNums Offline Edition', desc: 'Single-file standalone puzzle lab with Google Sign-In', href: './apps/four/FourNums_Offline.html', tag: 'Offline', id: 'four-offline' },
    { name: 'Voxel World', desc: '3D block sandbox & crafting engine', href: './apps/voxel/', tag: '3D', id: 'voxel' },
    { name: 'Orbit Arcade', desc: 'Fast-paced mini-games & score chasing', href: './apps/arcade/', tag: 'Arcade', id: 'arcade' },
    { name: 'Chess Studio', desc: 'Play against Stockfish 19 Lite', href: './apps/chess/', tag: 'Strategy', id: 'chess' },
    { name: 'Nile Library', desc: 'Curated reading, research & discovery', href: './apps/nile/', tag: 'Read', id: 'nile' },
    { name: 'WordWise', desc: 'Vocabulary & word-building challenges', href: './apps/wordwise/', tag: 'Words', id: 'wordwise' },
    { name: 'Keystory', desc: 'Typing & interactive story practice', href: './apps/keystory/', tag: 'Type', id: 'keystory' },
    { name: 'Builds & Painter', desc: 'Pixel art, palettes & construction guides', href: './apps/builds/', tag: 'Create', id: 'builds' },
    { name: 'Calculator Lab', desc: 'Scientific & utility calculator', href: './apps/calculator/', tag: 'Tool', id: 'calculator' },
    { name: 'Orbit Studio', desc: '16-Step Beat Sequencer & 16×16 Pixel Art Studio', href: './apps/studio/', tag: 'Studio', id: 'studio' },
    { name: 'Orbit Focus Lab', desc: 'Kanban Board, Breathing Pacer & 5-Channel Sound Mixer', href: './apps/zen/', tag: 'Focus', id: 'zen' },
    { name: 'Orbit Code Lab', desc: 'Live HTML/JS Sandbox, Markdown Studio & Gradient Generator', href: './apps/lab/', tag: 'Code', id: 'lab' },
    { name: 'Orbit Winter Wonderland', desc: 'Christmas Countdown, Advent Calendar, Music Box & Snow Globe', href: './apps/christmas/', tag: 'Holiday', id: 'christmas' },
    { name: 'Orbit 15-in-1 Holiday Arcade', desc: '15 Games & Festive Tools with Unified Scoreboard', href: './apps/arcade2/', tag: '15-in-1', id: 'arcade2' },
    { name: 'Orbit 15-in-1 Classic & Brain Pack', desc: 'Tic-Tac-Toe, Snake, Simon, Typing, Math Sprint & Tools', href: './apps/games2/', tag: 'Classics', id: 'games2' },
    { name: 'Orbit 15-in-1 Science & Space Lab', desc: 'Gravity, Planets, Ohm’s Law, Quadratic, Elements & Solar System', href: './apps/lab2/', tag: 'Science', id: 'lab2' },
    { name: 'Arena', desc: 'Head-to-head challenges & leaderboards', href: './arena.html', tag: 'Arena', id: 'arena' }
  ];

  const BADGES = [
    { id: 'first_visit', title: 'First Orbit', desc: 'Launch the Orbit Plus hub', xp: 25, test: s => s.visits >= 1 },
    { id: 'streak_3', title: '3-Day Streak', desc: 'Check in 3 days in a row', xp: 75, test: s => s.bestStreak >= 3 },
    { id: 'streak_7', title: 'Weekly Regular', desc: 'Reach a 7-day check-in streak', xp: 150, test: s => s.bestStreak >= 7 },
    { id: 'explorer_3', title: 'Curious Explorer', desc: 'Open 3 different apps from the palette', xp: 60, test: s => s.appsOpened.length >= 3 },
    { id: 'explorer_6', title: 'Suite Navigator', desc: 'Open 6 different apps from the palette', xp: 120, test: s => s.appsOpened.length >= 6 },
    { id: 'note_taker', title: 'Scratchpad Pro', desc: 'Save at least 30 characters in Notes', xp: 40, test: () => (readRaw(NOTES_KEY) || '').trim().length >= 30 },
    { id: 'focus_done', title: 'Deep Focus', desc: 'Complete a Focus Timer session', xp: 80, test: s => s.focusSessions >= 1 },
    { id: 'backup_done', title: 'Safe Keeper', desc: 'Export a universal JSON backup', xp: 50, test: s => s.backups >= 1 },
    { id: 'signed_in', title: 'Identity Verified', desc: 'Sign in with Quick Sign-In, Google, or Cloud', xp: 100, test: () => isSignedIn() },
    { id: 'mini_lab', title: 'Math Warmup', desc: 'Generate a 24-game warmup hand in Mini-Lab', xp: 35, test: s => s.warmups >= 1 },
    { id: 'link_saved', title: 'Shortcut Builder', desc: 'Save a custom bookmark in Quick Launch', xp: 35, test: () => readJson(LINKS_KEY, []).length >= 1 }
  ];

  function readJson(k, fallback) {
    try { const v = window.OrbitStorage.getItem(k); return v ? JSON.parse(v) : fallback; }
    catch { return fallback; }
  }
  function writeJson(k, v) {
    try { window.OrbitStorage.setItem(k, JSON.stringify(v)); return true; }
    catch { return false; }
  }
  function readRaw(k) {
    try { return window.OrbitStorage.getItem(k) || ''; } catch { return ''; }
  }
  function todayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
  function isSignedIn() {
    const id = window.NexusAccount?.identity;
    return !!(id && id.kind !== 'guest');
  }
  function storageUsage() {
    let bytes = 0, keys = 0;
    try {
      keys = window.OrbitStorage.length;
      for (let i = 0; i < keys; i++) {
        const k = window.OrbitStorage.key(i) || '';
        const v = window.OrbitStorage.getItem(k) || '';
        bytes += (k.length + v.length) * 2;
      }
    } catch {}
    return { bytes, keys, kb: bytes / 1024 };
  }

  let state = Object.assign({
    visits: 0,
    lastDay: '',
    streak: 0,
    bestStreak: 0,
    appsOpened: [],
    focusSessions: 0,
    backups: 0,
    warmups: 0,
    calcs: 0,
    unlocked: [],
    dailyDay: '',
    dailyDone: []
  }, readJson(STATE_KEY, {}));

  let prefs = Object.assign({
    highContrast: false,
    reducedMotion: false,
    compact: false,
    sound: true,
    accent: 'mint'
  }, readJson(PREFS_KEY, {}));

  function updateStreak() {
    const today = todayKey();
    if (state.dailyDay !== today) {
      state.dailyDay = today;
      state.dailyDone = [];
    }
    if (state.lastDay === today) {
      writeJson(STATE_KEY, state);
      return;
    }
    if (state.lastDay) {
      const prev = new Date(state.lastDay + 'T00:00:00');
      const curr = new Date(today + 'T00:00:00');
      const diffDays = Math.round((curr - prev) / 86400000);
      state.streak = diffDays === 1 ? (state.streak || 0) + 1 : 1;
    } else {
      state.streak = 1;
    }
    state.lastDay = today;
    state.visits = (state.visits || 0) + 1;
    state.bestStreak = Math.max(state.bestStreak || 0, state.streak);
    writeJson(STATE_KEY, state);
  }

  const DAILY_QUESTS = [
    { id: 'q_warmup', title: 'Roll a 24-game warmup hand in Mini-Lab', xp: 20, done: () => (state.dailyDone || []).includes('q_warmup') },
    { id: 'q_calc', title: 'Evaluate an expression in Quick Calc', xp: 15, done: () => (state.dailyDone || []).includes('q_calc') },
    { id: 'q_note', title: 'Write something in the Scratchpad today', xp: 20, done: () => (state.dailyDone || []).includes('q_note') }
  ];

  function completeQuest(qid) {
    const done = new Set(state.dailyDone || []);
    if (done.has(qid)) return;
    done.add(qid);
    state.dailyDone = [...done];
    writeJson(STATE_KEY, state);
    const q = DAILY_QUESTS.find(x => x.id === qid);
    if (q) toast(`Daily quest done: +${q.xp} XP`);
    chime(760, 0.16);
  }

  let audioCtx = null;
  function chime(freq = 660, duration = 0.14) {
    if (!prefs.sound) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + duration);
    } catch {}
  }

  let toastTimer = null, toastEl = null;
  function toast(msg) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'op-toast';
      toastEl.setAttribute('role', 'status');
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-visible'), 2600);
  }

  function applyPrefs() {
    document.documentElement.classList.toggle('op-high-contrast', !!prefs.highContrast);
    document.documentElement.classList.toggle('op-reduced-motion', !!prefs.reducedMotion);
    document.documentElement.classList.toggle('op-compact', !!prefs.compact);
    const t = THEMES.find(x => x.id === prefs.accent) || THEMES[0];
    document.documentElement.style.setProperty('--op-accent', t.accent);
    document.documentElement.style.setProperty('--op-accent-2', t.accent2);
    writeJson(PREFS_KEY, prefs);
  }

  function checkBadges(silent = false) {
    let newly = 0;
    const set = new Set(Array.isArray(state.unlocked) ? state.unlocked : []);
    for (const b of BADGES) {
      if (!set.has(b.id) && b.test(state)) {
        set.add(b.id);
        newly++;
        if (!silent) { toast(`Badge unlocked: ${b.title} (+${b.xp} XP)`); chime(820, 0.22); }
      }
    }
    if (newly) { state.unlocked = [...set]; writeJson(STATE_KEY, state); }
  }

  function computeXp() {
    const unlockedSet = new Set(state.unlocked || []);
    const badgeXp = BADGES.reduce((sum, b) => sum + (unlockedSet.has(b.id) ? b.xp : 0), 0);
    const questXp = DAILY_QUESTS.reduce((sum, q) => sum + (q.done() ? q.xp : 0), 0);
    return badgeXp + questXp;
  }

  function safeEvalMath(expr) {
    const cleaned = expr.replace(/×/g, '*').replace(/÷/g, '/').replace(/\^/g, '**').trim();
    if (!cleaned) throw new Error('Enter an expression.');
    if (!/^[0-9+\-*/().\s%]+$/.test(cleaned)) throw new Error('Only numbers and + - * / ( ) % ** allowed.');
    const fn = new Function('return (' + cleaned + ')');
    const result = fn();
    if (typeof result !== 'number' || !Number.isFinite(result)) throw new Error('Result is not a finite number.');
    return result;
  }

  function exportAllSaves() {
    let data;try{data=window.NexusAccount.exportProfileData()}catch{toast('Browser storage is blocked.');return}
    const payload={format:'orbit-progress-2',name:window.NexusAccount.identity.name,exportedAt:new Date().toISOString(),keys:Object.keys(data).length,data}
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `orbit-plus-backup-${todayKey()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    state.backups = (state.backups || 0) + 1;
    writeJson(STATE_KEY, state);
    checkBadges();
    toast(`Backup exported (${payload.keys} keys)`);
  }

  function importAllSaves(file, statusEl) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        const restored=window.NexusAccount.importProfileData(parsed);
        statusEl.textContent = `Restored ${restored} saved items. Reload to apply everywhere.`;
        toast(`Restored ${restored} items from backup`);
        chime(740, 0.16);
      } catch (err) { statusEl.textContent = `Import failed: ${err.message}`; }
    };
    reader.readAsText(file);
  }

  // Timer + Stopwatch state
  let timerMode = 'countdown';
  let timer = { total: 25 * 60, remaining: 25 * 60, elapsed: 0, running: false, phase: 'Focus', intervalId: null, laps: [] };

  function formatSec(sec) {
    const s = Math.max(0, Math.floor(sec));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const r = s % 60;
    return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}` : `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  function buildUI() {
    applyPrefs();
    updateStreak();
    checkBadges(true);

    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'op-dock-trigger';
    trigger.setAttribute('aria-label', 'Open Orbit Plus Command Center');
    trigger.innerHTML = `<span>⚡ Orbit Plus</span><span class="op-streak-pill" id="opDockStreak">🔥 ${state.streak}</span><span class="op-kbd">Ctrl+K</span>`;
    document.body.appendChild(trigger);

    const modal = document.createElement('dialog');
    modal.id = 'orbitPlusModal';
    modal.className = 'op-modal';
    modal.setAttribute('aria-label', 'Orbit Plus Command Center');
    modal.innerHTML = `
      <div class="op-modal-head">
        <div><small>ORBIT PLUS</small><h2>Command Center</h2></div>
        <button type="button" class="op-close" id="opClose">Close</button>
      </div>
      <div class="op-tabs" role="tablist">
        <button type="button" class="op-tab" role="tab" data-tab="launch" aria-selected="true">Quick Launch</button>
        <button type="button" class="op-tab" role="tab" data-tab="lab" aria-selected="false">Mini-Lab</button>
        <button type="button" class="op-tab" role="tab" data-tab="hyper" aria-selected="false">⚡ Hyper-Lab</button>
        <button type="button" class="op-tab" role="tab" data-tab="arcade" aria-selected="false">🎮 Mini-Arcade</button>
        <button type="button" class="op-tab" role="tab" data-tab="badges" aria-selected="false">Badges &amp; Quests</button>
        <button type="button" class="op-tab" role="tab" data-tab="timer" aria-selected="false">Timer &amp; Laps</button>
        <button type="button" class="op-tab" role="tab" data-tab="notes" aria-selected="false">Scratchpad</button>
        <button type="button" class="op-tab" role="tab" data-tab="backup" aria-selected="false">Backup &amp; Themes</button>
      </div>
      <div class="op-body">
        <section class="op-section" data-panel="launch">
          <input id="opSearch" class="op-search" type="search" placeholder="Jump to an app, sign-in, Mini-Lab, timer, notes, or backup…" autocomplete="off">
          <div id="opCmdList" class="op-list"></div>
          <div class="op-lab-card">
            <strong style="font-size:13px;color:var(--op-accent)">Custom Shortcuts</strong>
            <div class="op-bookmark-row">
              <input id="opLinkName" type="text" placeholder="Label (e.g. Docs)" maxlength="32">
              <input id="opLinkUrl" type="url" placeholder="https://example.com">
              <button type="button" class="op-btn op-btn-primary" id="opLinkAdd">Add</button>
            </div>
            <div id="opLinkList" class="op-list"></div>
          </div>
        </section>

        <section class="op-section" data-panel="lab" hidden>
          <div class="op-lab-card">
            <strong style="font-size:13.5px;color:#fff">Quick Math Calculator</strong>
            <div class="op-bookmark-row">
              <input id="opCalcInput" type="text" placeholder="e.g. (8 - 3) * (6 - 1)" autocomplete="off">
              <button type="button" class="op-btn op-btn-primary" id="opCalcBtn">Solve</button>
            </div>
            <div id="opCalcOut" class="op-calc-out"></div>
          </div>
          <div class="op-lab-card">
            <strong style="font-size:13.5px;color:#fff">24-Game Warmup Hand</strong>
            <div class="op-tiles" id="opWarmupTiles"><div class="op-tile">?</div><div class="op-tile">?</div><div class="op-tile">?</div><div class="op-tile">?</div></div>
            <div class="op-btn-row" style="justify-content:center">
              <button type="button" class="op-btn op-btn-primary" id="opWarmupRoll">Roll 4 Numbers</button>
              <a class="op-btn" href="./apps/four/" style="text-decoration:none">Open FourNums</a>
            </div>
          </div>
        </section>

        <section class="op-section" data-panel="hyper" hidden>
          <div class="op-lab-card">
            <strong style="font-size:13.5px;color:#fff">Reflex &amp; Reaction Speed Tester</strong>
            <button type="button" id="opReflexPad" class="op-reflex-pad">Click to Start</button>
            <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--op-muted)">
              <span id="opReflexLast">Last: —</span>
              <span id="opReflexBest">Best: —</span>
            </div>
          </div>
          <div class="op-lab-card">
            <strong style="font-size:13.5px;color:#fff">Secret Cipher Studio (Base64 · ROT13 · Morse · Binary)</strong>
            <div class="op-bookmark-row">
              <input id="opCipherIn" type="text" placeholder="Type a secret message…">
              <select id="opCipherMode" aria-label="Cipher mode" class="op-btn">
                <option value="b64">Base64 Encode</option>
                <option value="b64d">Base64 Decode</option>
                <option value="rot13">ROT13</option>
                <option value="morse">Morse Code</option>
                <option value="bin">Binary</option>
              </select>
              <button type="button" class="op-btn op-btn-primary" id="opCipherRun">Transform</button>
            </div>
            <div id="opCipherOut" class="op-calc-out" style="word-break:break-all;font-size:.9rem"></div>
          </div>
          <div class="op-lab-card">
            <strong style="font-size:13.5px;color:#fff">Sci-Fi Gamer-Tag &amp; Secure Password Generator</strong>
            <div class="op-btn-row">
              <button type="button" class="op-btn op-btn-primary" id="opGenTag">Generate Gamer-Tag</button>
              <button type="button" class="op-btn" id="opGenPass">Generate 18-Char Password</button>
              <button type="button" class="op-btn" id="opGenCopy">Copy</button>
            </div>
            <div id="opGenOut" class="op-calc-out"></div>
          </div>
          <div class="op-lab-card">
            <strong style="font-size:13.5px;color:#fff">Procedural Ambient Synth (Zero Audio Files)</strong>
            <div class="op-btn-row">
              <button type="button" class="op-btn" data-synth="off">Off</button>
              <button type="button" class="op-btn" data-synth="space">Deep Space</button>
              <button type="button" class="op-btn" data-synth="warm">Warm Drone</button>
              <button type="button" class="op-btn" data-synth="rain">Soft Rain</button>
            </div>
            <label style="display:flex;align-items:center;gap:8px;font-size:12px;color:var(--op-muted)">Volume <input id="opSynthVol" type="range" min="0" max="100" value="45" style="flex:1;accent-color:var(--op-accent)"></label>
          </div>
        </section>

        <section class="op-section" data-panel="arcade" hidden>
          <div class="op-lab-card">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <strong style="font-size:13.5px;color:#fff">Memory Matrix</strong>
              <span id="opMemMeta" style="font-size:12px;color:var(--op-accent)">Level 1 · Best 0</span>
            </div>
            <div id="opMemGrid" style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;max-width:220px;margin:4px auto"></div>
            <div class="op-btn-row" style="justify-content:center">
              <button type="button" class="op-btn op-btn-primary" id="opMemStart">Start Round</button>
            </div>
            <div id="opMemStatus" style="font-size:12px;color:var(--op-muted);text-align:center">Watch the glowing tiles, then repeat the pattern.</div>
          </div>
          <div class="op-lab-card">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <strong style="font-size:13.5px;color:#fff">Word Scramble Blitz</strong>
              <span id="opScrStreak" style="font-size:12px;color:var(--op-accent)">Streak: 0</span>
            </div>
            <div id="opScrWord" style="text-align:center;font:800 1.45rem ui-monospace,monospace;letter-spacing:.18em;color:var(--op-accent-2);padding:6px 0">—</div>
            <div class="op-bookmark-row">
              <input id="opScrInput" type="text" placeholder="Unscramble the word…" autocomplete="off">
              <button type="button" class="op-btn op-btn-primary" id="opScrCheck">Check</button>
              <button type="button" class="op-btn" id="opScrSkip">New Word</button>
            </div>
            <div id="opScrMsg" style="font-size:12px;color:var(--op-muted)"></div>
          </div>
          <div class="op-lab-card">
            <strong style="font-size:13.5px;color:#fff">Dice Roller &amp; Coin Flip</strong>
            <div class="op-btn-row">
              <button type="button" class="op-btn op-btn-primary" data-die="coin">Flip Coin</button>
              <button type="button" class="op-btn" data-die="4">d4</button>
              <button type="button" class="op-btn" data-die="6">d6</button>
              <button type="button" class="op-btn" data-die="8">d8</button>
              <button type="button" class="op-btn" data-die="12">d12</button>
              <button type="button" class="op-btn" data-die="20">d20</button>
              <button type="button" class="op-btn" data-die="100">d100</button>
            </div>
            <div id="opDieOut" class="op-calc-out"></div>
          </div>
        </section>

        <section class="op-section" data-panel="badges" hidden>
          <div class="op-card-grid">
            <div class="op-stat"><strong id="opStatXp">0</strong><span>Total XP</span></div>
            <div class="op-stat"><strong id="opStatStreak">0</strong><span>Current Streak</span></div>
            <div class="op-stat"><strong id="opStatBest">0</strong><span>Best Streak</span></div>
            <div class="op-stat"><strong id="opStatUnlocked">0 / ${BADGES.length}</strong><span>Badges Unlocked</span></div>
          </div>
          <div class="op-progress-wrap">
            <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--op-muted)">
              <span id="opLevelLabel">Level 1</span><span id="opNextXp">0 / 100 XP</span>
            </div>
            <div class="op-progress-bar"><div class="op-progress-fill" id="opXpFill"></div></div>
          </div>
          <div>
            <strong style="display:block;margin-bottom:6px;font-size:13px;color:var(--op-accent)">Today's Daily Quests</strong>
            <div id="opQuestList" class="op-quest-list"></div>
          </div>
          <div id="opBadgeGrid" class="op-badges"></div>
        </section>

        <section class="op-section" data-panel="timer" hidden>
          <div class="op-btn-row" style="justify-content:center">
            <button type="button" class="op-btn op-btn-primary" id="opModeCount">Countdown</button>
            <button type="button" class="op-btn" id="opModeStop">Stopwatch</button>
          </div>
          <div class="op-timer-face">
            <div class="op-timer-time" id="opTimerTime">25:00</div>
            <div class="op-timer-phase" id="opTimerPhase">Focus</div>
          </div>
          <div class="op-btn-row" style="justify-content:center">
            <button type="button" class="op-btn op-btn-primary" id="opTimerToggle">Start</button>
            <button type="button" class="op-btn" id="opTimerLap" hidden>Lap</button>
            <button type="button" class="op-btn" id="opTimerReset">Reset</button>
          </div>
          <div id="opPresetRow" class="op-btn-row" style="justify-content:center">
            <button type="button" class="op-btn" data-preset="1500,Focus">25m Focus</button>
            <button type="button" class="op-btn" data-preset="900,Sprint">15m Sprint</button>
            <button type="button" class="op-btn" data-preset="300,Break">5m Break</button>
          </div>
          <div id="opLapList" class="op-laps" hidden></div>
          <p style="font-size:12px;color:var(--op-muted);margin:0;text-align:center" id="opTimerStats">Completed focus sessions: ${state.focusSessions || 0}</p>
        </section>

        <section class="op-section" data-panel="notes" hidden>
          <textarea id="opNotesArea" class="op-textarea" placeholder="Jot down puzzle strategies, chess openings, ideas, or reminders… (Saved automatically in this browser)"></textarea>
          <div class="op-btn-row" style="justify-content:space-between">
            <span id="opNotesCount" style="font-size:12px;color:var(--op-muted)">0 words · 0 chars</span>
            <div class="op-btn-row">
              <button type="button" class="op-btn" id="opNotesCopy">Copy</button>
              <button type="button" class="op-btn op-btn-danger" id="opNotesClear">Clear</button>
            </div>
          </div>
        </section>

        <section class="op-section" data-panel="backup" hidden>
          <div class="op-lab-card">
            <strong style="font-size:13px;color:var(--op-accent)">Accent Theme</strong>
            <div id="opThemeSwatches" class="op-swatches"></div>
          </div>
          <div class="op-storage-meter">
            <div style="display:flex;justify-content:space-between"><span>Browser Storage Used</span><strong id="opStorageText">0 KB</strong></div>
            <div class="op-progress-bar"><div class="op-progress-fill" id="opStorageFill"></div></div>
          </div>
          <div class="op-btn-row">
            <button type="button" class="op-btn op-btn-primary" id="opExportBtn">Export All Saves (.json)</button>
            <label class="op-btn" style="display:inline-flex;align-items:center;gap:6px">
              Import Backup (.json)
              <input type="file" id="opImportInput" accept="application/json,.json" hidden>
            </label>
            <button type="button" class="op-btn" id="opRefreshCache">Refresh Cache &amp; Reload</button>
          </div>
          <p id="opBackupStatus" style="font-size:12.5px;color:var(--op-muted);margin:0"></p>
          <div class="op-list">
            <label class="op-toggle-row"><div><strong>High Contrast Mode</strong><span>Boost visual contrast across the hub</span></div><input type="checkbox" id="opPrefContrast"></label>
            <label class="op-toggle-row"><div><strong>Reduced Motion</strong><span>Minimize animations and transitions</span></div><input type="checkbox" id="opPrefMotion"></label>
            <label class="op-toggle-row"><div><strong>Compact Interface</strong><span>Slightly smaller text scale for dense views</span></div><input type="checkbox" id="opPrefCompact"></label>
            <label class="op-toggle-row"><div><strong>UI Sound Effects</strong><span>Subtle chime on timer completion &amp; badges</span></div><input type="checkbox" id="opPrefSound"></label>
          </div>
        </section>
      </div>
    `;
    document.body.appendChild(modal);
    const $m = sel => modal.querySelector(sel);

    function setTab(name) {
      modal.querySelectorAll('.op-tab').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === name)));
      modal.querySelectorAll('.op-section').forEach(s => { s.hidden = s.dataset.panel !== name; });
      if (name === 'badges') renderBadges();
      if (name === 'backup') renderStorage();
      if (name === 'launch') { renderLinks(); $m('#opSearch').focus(); }
    }

    function renderLinks() {
      const links = readJson(LINKS_KEY, []);
      const host = $m('#opLinkList');
      host.replaceChildren();
      links.forEach((lk, idx) => {
        const row = document.createElement('div');
        row.className = 'op-cmd-item';
        const a = document.createElement('a');
        a.href = lk.url; a.target = '_blank'; a.rel = 'noopener noreferrer';
        a.textContent = lk.name;
        a.style.cssText = 'color:var(--op-text);text-decoration:none;flex:1;font-weight:600';
        const del = document.createElement('button');
        del.type = 'button'; del.className = 'op-btn op-btn-danger'; del.textContent = '×';
        del.style.padding = '3px 8px';
        del.addEventListener('click', () => {
          const next = readJson(LINKS_KEY, []);
          next.splice(idx, 1);
          writeJson(LINKS_KEY, next);
          renderLinks();
        });
        row.append(a, del);
        host.appendChild(row);
      });
    }

    $m('#opLinkAdd').addEventListener('click', () => {
      const name = ($m('#opLinkName').value || '').trim();
      const url = ($m('#opLinkUrl').value || '').trim();
      if (!name || !/^https?:\/\//i.test(url)) { toast('Enter a label and valid http(s) URL.'); return; }
      const links = readJson(LINKS_KEY, []);
      links.push({ name: name.slice(0, 32), url });
      writeJson(LINKS_KEY, links);
      $m('#opLinkName').value = ''; $m('#opLinkUrl').value = '';
      checkBadges();
      renderLinks();
      toast('Shortcut saved!');
    });

    function renderCommands(filter = '') {
      const q = filter.trim().toLowerCase();
      const list = $m('#opCmdList');
      list.replaceChildren();
      const actions = [
        { name: 'Sign in / Account Center', desc: 'Quick Sign-In, Sync Code & optional Google Sign-In', tag: 'Account', run: () => { modal.close(); window.NexusAccount?.show?.(); } },
        { name: 'Open Mini-Lab', desc: 'Quick calculator & 24-game warmup hand', tag: 'Math', run: () => setTab('lab') },
        { name: 'Open Timer & Stopwatch', desc: 'Countdown focus sessions or stopwatch with laps', tag: 'Tool', run: () => setTab('timer') },
        { name: 'Open Scratchpad Notes', desc: 'Persistent cross-app notepad', tag: 'Tool', run: () => setTab('notes') },
        { name: 'Export All Saves (.json)', desc: 'Download a local backup of all progress', tag: 'Backup', run: () => { exportAllSaves(); setTab('backup'); } }
      ];
      const items = [...actions, ...APPS.map(a => ({
        name: a.name, desc: a.desc, tag: a.tag,
        run: () => {
          const opened = new Set(state.appsOpened || []);
          opened.add(a.id);
          state.appsOpened = [...opened];
          writeJson(STATE_KEY, state);
          checkBadges(true);
          location.href = a.href;
        }
      }))].filter(item => !q || item.name.toLowerCase().includes(q) || item.desc.toLowerCase().includes(q) || item.tag.toLowerCase().includes(q));

      if (!items.length) {
        const empty = document.createElement('p');
        empty.textContent = 'No matching apps or actions.';
        empty.style.cssText = 'color:var(--op-muted);margin:6px 2px';
        list.appendChild(empty);
        return;
      }
      for (const item of items) {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'op-cmd-item';
        const meta = document.createElement('div'); meta.className = 'op-cmd-meta';
        const title = document.createElement('strong'); title.textContent = item.name;
        const sub = document.createElement('span'); sub.textContent = item.desc;
        meta.append(title, sub);
        const tag = document.createElement('span'); tag.className = 'op-cmd-tag'; tag.textContent = item.tag;
        b.append(meta, tag);
        b.addEventListener('click', item.run);
        list.appendChild(b);
      }
    }

    // Mini-Lab
    function runCalc() {
      const out = $m('#opCalcOut');
      try {
        const val = safeEvalMath($m('#opCalcInput').value);
        out.textContent = '= ' + Number(val.toFixed(8));
        out.style.color = 'var(--op-accent)';
        state.calcs = (state.calcs || 0) + 1;
        writeJson(STATE_KEY, state);
        completeQuest('q_calc');
      } catch (e) {
        out.textContent = e.message;
        out.style.color = 'var(--op-danger)';
      }
    }
    $m('#opCalcBtn').addEventListener('click', runCalc);
    $m('#opCalcInput').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); runCalc(); } });

    $m('#opWarmupRoll').addEventListener('click', () => {
      const nums = Array.from({ length: 4 }, () => Math.floor(Math.random() * 9) + 1);
      const host = $m('#opWarmupTiles');
      host.replaceChildren(...nums.map(n => { const d = document.createElement('div'); d.className = 'op-tile'; d.textContent = String(n); return d; }));
      state.warmups = (state.warmups || 0) + 1;
      writeJson(STATE_KEY, state);
      completeQuest('q_warmup');
      checkBadges();
      chime(620, 0.1);
    });

    function renderBadges() {
      checkBadges(true);
      const xp = computeXp();
      const level = Math.floor(xp / 100) + 1;
      const inLevel = xp % 100;
      const unlocked = new Set(state.unlocked || []);
      $m('#opStatXp').textContent = String(xp);
      $m('#opStatStreak').textContent = String(state.streak || 1);
      $m('#opStatBest').textContent = String(state.bestStreak || 1);
      $m('#opStatUnlocked').textContent = `${unlocked.size} / ${BADGES.length}`;
      $m('#opLevelLabel').textContent = `Level ${level}`;
      $m('#opNextXp').textContent = `${inLevel} / 100 XP to Level ${level + 1}`;
      $m('#opXpFill').style.width = `${inLevel}%`;

      const qHost = $m('#opQuestList');
      qHost.replaceChildren();
      for (const q of DAILY_QUESTS) {
        const done = q.done();
        const row = document.createElement('div');
        row.className = 'op-quest' + (done ? ' done' : '');
        const label = document.createElement('span'); label.textContent = (done ? '✓ ' : '○ ') + q.title;
        const xpEl = document.createElement('small'); xpEl.textContent = done ? 'Done' : `+${q.xp} XP`;
        row.append(label, xpEl);
        qHost.appendChild(row);
      }

      const grid = $m('#opBadgeGrid');
      grid.replaceChildren();
      for (const b of BADGES) {
        const card = document.createElement('div');
        card.className = 'op-badge' + (unlocked.has(b.id) ? ' unlocked' : '');
        const t = document.createElement('strong'); t.textContent = (unlocked.has(b.id) ? '✓ ' : '○ ') + b.title;
        const d = document.createElement('span'); d.textContent = b.desc;
        const xpEl = document.createElement('small'); xpEl.textContent = unlocked.has(b.id) ? `Unlocked · +${b.xp} XP` : `+${b.xp} XP`;
        card.append(t, d, xpEl);
        grid.appendChild(card);
      }
    }

    function renderStorage() {
      const u = storageUsage();
      $m('#opStorageText').textContent = `${u.kb.toFixed(1)} KB (${u.keys} keys)`;
      $m('#opStorageFill').style.width = `${Math.min(100, (u.kb / 5120) * 100).toFixed(1)}%`;
    }

    // Timer & Stopwatch
    function updateTimerUI() {
      const isStop = timerMode === 'stopwatch';
      $m('#opTimerTime').textContent = formatSec(isStop ? timer.elapsed : timer.remaining);
      $m('#opTimerPhase').textContent = isStop ? 'Stopwatch' : timer.phase;
      $m('#opTimerToggle').textContent = timer.running ? 'Pause' : 'Start';
      $m('#opTimerLap').hidden = !isStop;
      $m('#opPresetRow').hidden = isStop;
      $m('#opLapList').hidden = !isStop || !timer.laps.length;
      $m('#opTimerStats').textContent = `Completed focus sessions: ${state.focusSessions || 0}`;
    }
    function stopTimer() {
      if (timer.intervalId) clearInterval(timer.intervalId);
      timer.intervalId = null; timer.running = false; updateTimerUI();
    }
    function renderLaps() {
      const host = $m('#opLapList');
      host.replaceChildren();
      timer.laps.forEach((sec, idx) => {
        const row = document.createElement('div');
        row.className = 'op-lap-row';
        row.innerHTML = `<span>Lap ${idx + 1}</span><span>${formatSec(sec)}</span>`;
        host.appendChild(row);
      });
      host.hidden = !timer.laps.length;
    }
    $m('#opModeCount').addEventListener('click', () => {
      stopTimer(); timerMode = 'countdown';
      $m('#opModeCount').className = 'op-btn op-btn-primary'; $m('#opModeStop').className = 'op-btn';
      updateTimerUI();
    });
    $m('#opModeStop').addEventListener('click', () => {
      stopTimer(); timerMode = 'stopwatch';
      $m('#opModeStop').className = 'op-btn op-btn-primary'; $m('#opModeCount').className = 'op-btn';
      updateTimerUI();
    });
    $m('#opTimerToggle').addEventListener('click', () => {
      if (timer.running) { stopTimer(); return; }
      timer.running = true; updateTimerUI();
      timer.intervalId = setInterval(() => {
        if (timerMode === 'stopwatch') {
          timer.elapsed += 1; updateTimerUI(); return;
        }
        timer.remaining -= 1;
        if (timer.remaining <= 0) {
          timer.remaining = 0; stopTimer();
          state.focusSessions = (state.focusSessions || 0) + 1;
          writeJson(STATE_KEY, state);
          chime(880, 0.35); toast(`${timer.phase} complete!`); checkBadges(); updateTimerUI();
        } else { updateTimerUI(); }
      }, 1000);
    });
    $m('#opTimerLap').addEventListener('click', () => {
      timer.laps.push(timer.elapsed); renderLaps();
    });
    $m('#opTimerReset').addEventListener('click', () => {
      stopTimer(); timer.remaining = timer.total; timer.elapsed = 0; timer.laps = []; renderLaps(); updateTimerUI();
    });
    modal.querySelectorAll('[data-preset]').forEach(btn => {
      btn.addEventListener('click', () => {
        const [sec, phase] = btn.dataset.preset.split(',');
        stopTimer(); timer.total = Number(sec) || 1500; timer.remaining = timer.total; timer.phase = phase || 'Focus'; updateTimerUI();
      });
    });

    // Notes
    const notesArea = $m('#opNotesArea'), notesCount = $m('#opNotesCount');
    function updateNotesCount() {
      const val = notesArea.value;
      const words = val.trim() ? val.trim().split(/\s+/).length : 0;
      notesCount.textContent = `${words} word${words === 1 ? '' : 's'} · ${val.length} chars`;
    }
    notesArea.value = readRaw(NOTES_KEY);
    updateNotesCount();
    notesArea.addEventListener('input', () => {
      try { window.OrbitStorage.setItem(NOTES_KEY, notesArea.value); } catch {}
      updateNotesCount();
      if (notesArea.value.trim().length > 0) completeQuest('q_note');
      checkBadges(true);
    });
    $m('#opNotesCopy').addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(notesArea.value); toast('Notes copied to clipboard'); }
      catch { notesArea.select(); document.execCommand('copy'); toast('Notes copied'); }
    });
    $m('#opNotesClear').addEventListener('click', () => {
      notesArea.value = ''; try { window.OrbitStorage.removeItem(NOTES_KEY); } catch {} updateNotesCount(); toast('Notes cleared');
    });

    // Accent theme swatches
    const swHost = $m('#opThemeSwatches');
    function renderSwatches() {
      swHost.replaceChildren();
      for (const t of THEMES) {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'op-swatch';
        b.setAttribute('aria-pressed', String(prefs.accent === t.id));
        const dot = document.createElement('i'); dot.style.background = t.accent;
        b.append(dot, document.createTextNode(t.label));
        b.addEventListener('click', () => { prefs.accent = t.id; applyPrefs(); renderSwatches(); toast(`Theme: ${t.label}`); });
        swHost.appendChild(b);
      }
    }
    renderSwatches();

    // Backup & Prefs
    $m('#opExportBtn').addEventListener('click', () => { exportAllSaves(); renderStorage(); });
    $m('#opImportInput').addEventListener('change', e => { importAllSaves(e.target.files?.[0], $m('#opBackupStatus')); renderStorage(); e.target.value = ''; });
    $m('#opRefreshCache').addEventListener('click', () => { location.href='./refresh.html'; });
    const bindPref = (id, key) => {
      const el = $m(id); el.checked = !!prefs[key];
      el.addEventListener('change', () => { prefs[key] = el.checked; applyPrefs(); if (key === 'sound' && el.checked) chime(700, 0.12); });
    };
    bindPref('#opPrefContrast', 'highContrast');
    bindPref('#opPrefMotion', 'reducedMotion');
    bindPref('#opPrefCompact', 'compact');
    bindPref('#opPrefSound', 'sound');

    modal.querySelectorAll('.op-tab').forEach(b => b.addEventListener('click', () => setTab(b.dataset.tab)));
    $m('#opSearch').addEventListener('input', e => renderCommands(e.target.value));
    $m('#opClose').addEventListener('click', () => modal.close());
    modal.addEventListener('click', e => { if (e.target === modal) modal.close(); });

    function open(tab = 'launch') { renderCommands($m('#opSearch').value); setTab(tab); if (!modal.open) modal.showModal(); }
    trigger.addEventListener('click', () => open('launch'));
    document.addEventListener('keydown', e => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); if (modal.open) modal.close(); else open('launch'); }
    });

    // --- Hyperdrive Live Top Banner (impossible to miss!) ---
    const hb = document.createElement('div');
    hb.className = 'op-hyperbar';
    hb.id = 'opHyperbar';
    hb.innerHTML = `
      <div class="op-hb-group">
        <span class="op-hb-brand">⚡ ORBIT PLUS</span>
        <span class="op-hb-pill" id="opHbClock">--:--:--</span>
        <span class="op-hb-pill" id="opHbFps">-- FPS</span>
        <span class="op-hb-pill" id="opHbPlayer">Guest</span>
        <span class="op-hb-pill" id="opHbLevel">Lv.1 · 0 XP</span>
        <span class="op-hb-pill" id="opHbXmas" style="color:#fef08a;border-color:rgba(250,204,21,.45)">🎄 --d</span>
      </div>
      <div class="op-hb-group">
        <button type="button" class="op-hb-btn" id="opHbCmd">Command (Ctrl+K)</button>
        <button type="button" class="op-hb-btn" id="opHbHyper">⚡ Hyper-Lab</button>
        <button type="button" class="op-hb-btn" id="opHbArcade">🎮 Mini-Arcade</button>
        <a class="op-hb-btn" href="./apps/studio/" style="text-decoration:none">🎹 Studio</a>
        <a class="op-hb-btn" href="./apps/zen/" style="text-decoration:none">🧘 Focus Lab</a>
        <a class="op-hb-btn" href="./apps/lab/" style="text-decoration:none">💻 Code Lab</a>
        <a class="op-hb-btn" href="./apps/christmas/" style="text-decoration:none;border-color:rgba(250,204,21,.55);color:#fef08a">🎄 Winter</a>
        <a class="op-hb-btn" href="./apps/arcade2/" style="text-decoration:none;border-color:rgba(239,68,68,.55);color:#fecaca">🎪 15-in-1</a>
        <a class="op-hb-btn" href="./apps/games2/" style="text-decoration:none">🕹️ Classics</a>
        <a class="op-hb-btn" href="./apps/lab2/" style="text-decoration:none;color:#bae6fd">🚀 Science</a>
        <button type="button" class="op-hb-btn" id="opHbSnow" aria-pressed="true">❄ Snow</button>
        <button type="button" class="op-hb-btn" id="opHbStars" aria-pressed="false">✦ Starfield</button>
        <button type="button" class="op-hb-btn" id="opHbSynth" aria-pressed="false">♫ Synth</button>
      </div>
    `;
    document.body.prepend(hb);

    const updateHbMeta = () => {
      const id = window.NexusAccount?.identity;
      const pEl = hb.querySelector('#opHbPlayer');
      if (pEl) pEl.textContent = id && id.kind !== 'guest' ? `👤 ${id.name}` : 'Guest';
      const xp = computeXp();
      const lEl = hb.querySelector('#opHbLevel');
      if (lEl) lEl.textContent = `Lv.${Math.floor(xp / 100) + 1} · ${xp} XP`;
    };
    updateHbMeta();
    setInterval(() => {
      const cEl = hb.querySelector('#opHbClock');
      if (cEl) cEl.textContent = new Date().toLocaleTimeString([], { hour12: false });
      const xEl = hb.querySelector('#opHbXmas');
      if (xEl) {
        const now = new Date();
        let target = new Date(now.getFullYear(), 11, 25, 0, 0, 0);
        if (now.getMonth() === 11 && now.getDate() === 25) xEl.textContent = '🎄 Merry Christmas!';
        else {
          if (now > target) target = new Date(now.getFullYear() + 1, 11, 25, 0, 0, 0);
          const diff = target - now;
          const d = Math.floor(diff / 86400000);
          const h = Math.floor((diff / 3600000) % 24);
          xEl.textContent = `🎄 ${d}d ${h}h`;
        }
      }
      updateHbMeta();
    }, 1000);

    // Live FPS Counter
    let frames = 0, lastFps = performance.now();
    function fpsLoop(now) {
      frames++;
      if (now - lastFps >= 1000) {
        const fEl = hb.querySelector('#opHbFps');
        if (fEl) fEl.textContent = `${Math.round((frames * 1000) / (now - lastFps))} FPS`;
        frames = 0; lastFps = now;
      }
      requestAnimationFrame(fpsLoop);
    }
    requestAnimationFrame(fpsLoop);

    // --- Interactive Starfield Backdrop ---
    const canvas = document.createElement('canvas');
    canvas.className = 'op-starfield';
    document.body.prepend(canvas);
    const ctx = canvas.getContext('2d');
    let sw = 0, sh = 0, mx = -999, my = -999, starsOn = false;
    const stars = Array.from({ length: 70 }, () => ({
      x: Math.random(), y: Math.random(),
      vx: (Math.random() - 0.5) * 0.00045, vy: (Math.random() - 0.5) * 0.00045,
      r: 0.8 + Math.random() * 1.9
    }));
    const resizeStars = () => { sw = canvas.width = window.innerWidth; sh = canvas.height = window.innerHeight; };
    resizeStars();
    window.addEventListener('resize', resizeStars);
    window.addEventListener('mousemove', e => { mx = e.clientX; my = e.clientY; }, { passive: true });
    function drawStars() {
      if (starsOn && ctx && !document.documentElement.classList.contains('op-reduced-motion')) {
        ctx.clearRect(0, 0, sw, sh);
        const accent = getComputedStyle(document.documentElement).getPropertyValue('--op-accent').trim() || '#76efc4';
        for (let i = 0; i < stars.length; i++) {
          const s = stars[i];
          s.x += s.vx; s.y += s.vy;
          if (s.x < 0) s.x = 1; if (s.x > 1) s.x = 0;
          if (s.y < 0) s.y = 1; if (s.y > 1) s.y = 0;
          const px = s.x * sw, py = s.y * sh;
          const dx = mx - px, dy = my - py, dist = Math.hypot(dx, dy);
          if (dist < 150 && dist > 1) { s.x += (dx / dist) * 0.00035; s.y += (dy / dist) * 0.00035; }
          ctx.fillStyle = accent;
          ctx.beginPath(); ctx.arc(px, py, s.r, 0, Math.PI * 2); ctx.fill();
          for (let j = i + 1; j < stars.length; j++) {
            const o = stars[j], d = Math.hypot(px - o.x * sw, py - o.y * sh);
            if (d < 105) {
              ctx.strokeStyle = accent;
              ctx.globalAlpha = (1 - d / 105) * 0.22;
              ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(o.x * sw, o.y * sh); ctx.stroke();
              ctx.globalAlpha = 1;
            }
          }
        }
      }
      requestAnimationFrame(drawStars);
    }
    requestAnimationFrame(drawStars);

    // Subtle click sparks
    document.addEventListener('click', e => {
      if (document.documentElement.classList.contains('op-reduced-motion')) return;
      const accent = getComputedStyle(document.documentElement).getPropertyValue('--op-accent').trim() || '#76efc4';
      for (let i = 0; i < 6; i++) {
        const sp = document.createElement('i');
        sp.className = 'op-spark';
        const ang = (Math.PI * 2 * i) / 6 + Math.random() * 0.5;
        const mag = 18 + Math.random() * 24;
        sp.style.cssText = `left:${e.clientX}px;top:${e.clientY}px;background:${accent};--dx:${Math.cos(ang)*mag}px;--dy:${Math.sin(ang)*mag}px`;
        document.body.appendChild(sp);
        setTimeout(() => sp.remove(), 560);
      }
    }, { passive: true });

    // --- Procedural Ambient Synth ---
    let synthCtx = null, synthNodes = [], synthMode = 'off', synthGainNode = null;
    function stopSynth() {
      synthNodes.forEach(n => { try { n.stop?.(); n.disconnect?.(); } catch {} });
      synthNodes = [];
      synthMode = 'off';
      const b = hb.querySelector('#opHbSynth');
      if (b) { b.setAttribute('aria-pressed', 'false'); b.textContent = '♫ Synth'; }
    }
    function startSynth(mode) {
      stopSynth();
      if (mode === 'off') return;
      try {
        synthCtx = synthCtx || new (window.AudioContext || window.webkitAudioContext)();
        const master = synthCtx.createGain();
        const volPct = Number($m('#opSynthVol')?.value ?? 45) / 100;
        master.gain.value = 0.09 * volPct;
        synthGainNode = master;
        master.connect(synthCtx.destination);
        synthNodes.push(master);
        if (mode === 'rain') {
          const buf = synthCtx.createBuffer(1, synthCtx.sampleRate * 2, synthCtx.sampleRate);
          const data = buf.getChannelData(0);
          for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
          const src = synthCtx.createBufferSource(); src.buffer = buf; src.loop = true;
          const flt = synthCtx.createBiquadFilter(); flt.type = 'lowpass'; flt.frequency.value = 650;
          src.connect(flt); flt.connect(master); src.start();
          synthNodes.push(src, flt);
        } else {
          const freqs = mode === 'space' ? [110, 164.81, 220] : [130.81, 196, 261.63];
          freqs.forEach(f => {
            const osc = synthCtx.createOscillator();
            osc.type = mode === 'space' ? 'sine' : 'triangle';
            osc.frequency.value = f;
            osc.connect(master); osc.start();
            synthNodes.push(osc);
          });
        }
        synthMode = mode;
        const b = hb.querySelector('#opHbSynth');
        if (b) { b.setAttribute('aria-pressed', 'true'); b.textContent = `♫ ${mode}`; }
        toast(`Ambient synth: ${mode}`);
      } catch { toast('Audio blocked by browser.'); }
    }

    hb.querySelector('#opHbCmd').addEventListener('click', () => open('launch'));
    hb.querySelector('#opHbHyper').addEventListener('click', () => open('hyper'));
    hb.querySelector('#opHbStars').addEventListener('click', e => {
      starsOn = !starsOn;
      document.documentElement.classList.toggle('op-no-stars', !starsOn);
      e.currentTarget.setAttribute('aria-pressed', String(starsOn));
    });
    hb.querySelector('#opHbSynth').addEventListener('click', () => {
      startSynth(synthMode === 'off' ? 'space' : 'off');
    });
    modal.querySelectorAll('[data-synth]').forEach(btn => btn.addEventListener('click', () => startSynth(btn.dataset.synth)));

    // --- Reflex & Reaction Speed Tester ---
    let rxState = 'idle', rxTimer = null, rxStart = 0, rxBest = Number(readRaw('orbit.plus.rxBest.v1')) || 0;
    const rxPad = $m('#opReflexPad'), rxLast = $m('#opReflexLast'), rxBestEl = $m('#opReflexBest');
    if (rxBest > 0) rxBestEl.textContent = `Best: ${rxBest} ms`;
    rxPad.addEventListener('click', () => {
      if (rxState === 'idle') {
        rxState = 'wait'; rxPad.className = 'op-reflex-pad is-wait'; rxPad.textContent = 'Wait for green…';
        rxTimer = setTimeout(() => {
          rxState = 'go'; rxStart = performance.now();
          rxPad.className = 'op-reflex-pad is-go'; rxPad.textContent = 'CLICK NOW!';
        }, 1200 + Math.random() * 2400);
      } else if (rxState === 'wait') {
        clearTimeout(rxTimer); rxState = 'idle';
        rxPad.className = 'op-reflex-pad'; rxPad.textContent = 'Too soon! Click to retry';
      } else if (rxState === 'go') {
        const ms = Math.round(performance.now() - rxStart);
        rxState = 'idle'; rxPad.className = 'op-reflex-pad';
        rxPad.textContent = `${ms} ms! Click to play again`;
        rxLast.textContent = `Last: ${ms} ms`;
        if (!rxBest || ms < rxBest) {
          rxBest = ms; try { window.OrbitStorage.setItem('orbit.plus.rxBest.v1', String(ms)); } catch {}
          rxBestEl.textContent = `Best: ${rxBest} ms`; toast(`New reflex record: ${ms} ms!`);
        }
        chime(760, 0.12);
      }
    });

    // --- Secret Cipher Studio ---
    const MORSE = {A:'.-',B:'-...',C:'-.-.',D:'-..',E:'.',F:'..-.',G:'--.',H:'....',I:'..',J:'.---',K:'-.-',L:'.-..',M:'--',N:'-.',O:'---',P:'.--.',Q:'--.-',R:'.-.',S:'...',T:'-',U:'..-',V:'...-',W:'.--',X:'-..-',Y:'-.--',Z:'--..','0':'-----','1':'.----','2':'..---','3':'...--','4':'....-','5':'.....','6':'-....','7':'--...','8':'---..','9':'----.',' ':'/'};
    $m('#opCipherRun').addEventListener('click', () => {
      const txt = $m('#opCipherIn').value || '';
      const mode = $m('#opCipherMode').value;
      const out = $m('#opCipherOut');
      try {
        if (mode === 'b64') out.textContent = btoa(unescape(encodeURIComponent(txt)));
        else if (mode === 'b64d') out.textContent = decodeURIComponent(escape(atob(txt.trim())));
        else if (mode === 'rot13') out.textContent = txt.replace(/[a-zA-Z]/g, c => String.fromCharCode(c.charCodeAt(0) + (c.toLowerCase() < 'n' ? 13 : -13)));
        else if (mode === 'morse') out.textContent = txt.toUpperCase().split('').map(c => MORSE[c] || c).join(' ');
        else if (mode === 'bin') out.textContent = txt.split('').map(c => c.charCodeAt(0).toString(2).padStart(8, '0')).join(' ');
      } catch { out.textContent = 'Invalid input for selected cipher.'; }
    });

    // --- Sci-Fi Gamer-Tag & Password Generator ---
    const ADJ = ['Nova', 'Quantum', 'Solar', 'Cipher', 'Apex', 'Nebula', 'Phantom', 'Hyper', 'Pulse', 'Void'];
    const NOUN = ['Strider', 'Pilot', 'Orbit', 'Falcon', 'Knight', 'Forge', 'Spark', 'Vortex', 'Comet', 'Titan'];
    const genOut = $m('#opGenOut');
    $m('#opGenTag').addEventListener('click', () => {
      const a = ADJ[Math.floor(Math.random() * ADJ.length)];
      const n = NOUN[Math.floor(Math.random() * NOUN.length)];
      genOut.textContent = `${a}${n}_${Math.floor(10 + Math.random() * 89)}`;
    });
    $m('#opGenPass').addEventListener('click', () => {
      const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*';
      const arr = new Uint32Array(18); crypto.getRandomValues(arr);
      genOut.textContent = Array.from(arr, x => chars[x % chars.length]).join('');
    });
    $m('#opGenCopy').addEventListener('click', async () => {
      if (!genOut.textContent) return;
      try { await navigator.clipboard.writeText(genOut.textContent); toast('Copied!'); } catch {}
    });

    hb.querySelector('#opHbArcade').addEventListener('click', () => open('arcade'));
    $m('#opSynthVol').addEventListener('input', e => {
      if (synthGainNode) synthGainNode.gain.value = 0.09 * (Number(e.target.value) / 100);
    });

    // --- Memory Matrix ---
    const memGrid = $m('#opMemGrid'), memMeta = $m('#opMemMeta'), memStatus = $m('#opMemStatus');
    let memSeq = [], memUser = [], memLevel = 1, memBest = Number(readRaw('orbit.plus.memBest.v1')) || 0, memAccept = false;
    const memCells = [];
    for (let i = 0; i < 9; i++) {
      const b = document.createElement('button');
      b.type = 'button';
      b.style.cssText = 'width:62px;height:62px;border-radius:12px;border:1px solid var(--op-border);background:#0c1322;cursor:pointer;transition:background .15s,transform .1s';
      b.addEventListener('click', () => handleMemTap(i));
      memCells.push(b); memGrid.appendChild(b);
    }
    const flashCell = (idx, ms = 320) => {
      const c = memCells[idx]; if (!c) return;
      c.style.background = getComputedStyle(document.documentElement).getPropertyValue('--op-accent').trim() || '#76efc4';
      c.style.transform = 'scale(0.95)';
      chime(360 + idx * 55, 0.12);
      setTimeout(() => { c.style.background = '#0c1322'; c.style.transform = 'scale(1)'; }, ms);
    };
    const updateMemMeta = () => { memMeta.textContent = `Level ${memLevel} · Best ${memBest}`; };
    updateMemMeta();
    function playMemSeq() {
      memAccept = false; memUser = []; memStatus.textContent = 'Watch carefully…';
      memSeq.forEach((cell, idx) => setTimeout(() => flashCell(cell, 340), idx * 520 + 250));
      setTimeout(() => { memAccept = true; memStatus.textContent = `Your turn (${memSeq.length} tiles)`; }, memSeq.length * 520 + 380);
    }
    $m('#opMemStart').addEventListener('click', () => {
      memLevel = 1; memSeq = [Math.floor(Math.random() * 9)]; updateMemMeta(); playMemSeq();
    });
    function handleMemTap(i) {
      if (!memAccept) return;
      flashCell(i, 180);
      memUser.push(i);
      const step = memUser.length - 1;
      if (memUser[step] !== memSeq[step]) {
        memAccept = false; memStatus.textContent = `Missed at Level ${memLevel}! Press Start Round to try again.`;
        chime(180, 0.28); return;
      }
      if (memUser.length === memSeq.length) {
        memAccept = false;
        if (memLevel > memBest) { memBest = memLevel; try { window.OrbitStorage.setItem('orbit.plus.memBest.v1', String(memBest)); } catch {} }
        memLevel++; updateMemMeta();
        memSeq.push(Math.floor(Math.random() * 9));
        memStatus.textContent = 'Nice! Next level…';
        setTimeout(playMemSeq, 750);
      }
    }

    // --- Word Scramble Blitz ---
    const WORDS = ['ORBIT','GALAXY','NEBULA','QUASAR','PLANET','COMET','ROCKET','CIPHER','PUZZLE','MATRIX','VECTOR','SHADOW','CARBON','PRISM','SIGNAL','VORTEX','CHRONO','ENERGY','BRIDGE','SYNTAX','KERNEL','MODULE','RADAR','BEACON','SUMMIT'];
    let curWord = '', scrStreak = 0;
    const shuffleStr = s => s.split('').sort(() => Math.random() - 0.5).join('');
    function nextScramble() {
      curWord = WORDS[Math.floor(Math.random() * WORDS.length)];
      let sc = shuffleStr(curWord);
      if (sc === curWord) sc = curWord.slice(1) + curWord[0];
      $m('#opScrWord').textContent = sc;
      $m('#opScrInput').value = '';
      $m('#opScrMsg').textContent = '';
    }
    const checkScramble = () => {
      const guess = ($m('#opScrInput').value || '').trim().toUpperCase();
      if (!guess) return;
      if (guess === curWord) {
        scrStreak++; $m('#opScrStreak').textContent = `Streak: ${scrStreak}`;
        $m('#opScrMsg').textContent = `Correct! It was ${curWord}.`;
        $m('#opScrMsg').style.color = 'var(--op-accent)';
        chime(780, 0.14);
        setTimeout(nextScramble, 650);
      } else {
        scrStreak = 0; $m('#opScrStreak').textContent = 'Streak: 0';
        $m('#opScrMsg').textContent = `Nope — try again! (Starts with "${curWord[0]}")`;
        $m('#opScrMsg').style.color = 'var(--op-danger)';
      }
    };
    $m('#opScrCheck').addEventListener('click', checkScramble);
    $m('#opScrInput').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); checkScramble(); } });
    $m('#opScrSkip').addEventListener('click', nextScramble);
    nextScramble();

    // --- Dice Roller & Coin Flip ---
    modal.querySelectorAll('[data-die]').forEach(btn => {
      btn.addEventListener('click', () => {
        const d = btn.dataset.die;
        const out = $m('#opDieOut');
        if (d === 'coin') {
          const r = Math.random() < 0.5 ? 'Heads' : 'Tails';
          out.textContent = `Coin flip: ${r}`;
        } else {
          const sides = Number(d);
          out.textContent = `d${sides} roll: ${Math.floor(Math.random() * sides) + 1}`;
        }
        chime(560, 0.09);
      });
    });

    // --- Holiday Falling Snow Overlay (auto-ON in December!) ---
    let snowOn = false;
    const snowCvs = document.createElement('canvas');
    snowCvs.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:8750';
    document.body.prepend(snowCvs);
    const sCtx = snowCvs.getContext('2d');
    const snowFlakes = Array.from({ length: 48 }, () => ({ x: Math.random(), y: Math.random(), r: 1.2 + Math.random() * 2.8, vy: 0.0008 + Math.random() * 0.0018, vx: (Math.random() - 0.5) * 0.0005 }));
    const resizeSnow = () => { snowCvs.width = window.innerWidth; snowCvs.height = window.innerHeight; };
    resizeSnow(); window.addEventListener('resize', resizeSnow);
    const snowBtn = hb.querySelector('#opHbSnow');
    if (snowBtn) {
      snowBtn.setAttribute('aria-pressed', String(snowOn));
      snowBtn.addEventListener('click', () => { snowOn = !snowOn; snowBtn.setAttribute('aria-pressed', String(snowOn)); if (!snowOn && sCtx) sCtx.clearRect(0, 0, snowCvs.width, snowCvs.height); });
    }
    function drawSnow() {
      if (snowOn && sCtx && !document.documentElement.classList.contains('op-reduced-motion')) {
        sCtx.clearRect(0, 0, snowCvs.width, snowCvs.height);
        sCtx.fillStyle = 'rgba(255,255,255,0.82)';
        for (const f of snowFlakes) {
          f.y += f.vy; f.x += f.vx;
          if (f.y > 1.02) { f.y = -0.02; f.x = Math.random(); }
          if (f.x < -0.02) f.x = 1.02; if (f.x > 1.02) f.x = -0.02;
          sCtx.beginPath(); sCtx.arc(f.x * snowCvs.width, f.y * snowCvs.height, f.r, 0, Math.PI * 2); sCtx.fill();
        }
      }
      requestAnimationFrame(drawSnow);
    }
    requestAnimationFrame(drawSnow);

    window.OrbitPlusSuite = { open, toast, exportAllSaves, checkBadges };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', buildUI);
  else buildUI();
})();
