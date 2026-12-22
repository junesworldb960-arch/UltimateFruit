/* Voxelcraft Pro Builder & Atmosphere Deck */
(function(){
  if(window.__VOXEL_PRO_LOADED) return;
  window.__VOXEL_PRO_LOADED = true;

  const LS = {
    get(k, d){ try{ const v = window.OrbitStorage.getItem('vp_'+k); return v ? JSON.parse(v) : d; }catch{ return d; } },
    set(k, v){ try{ window.OrbitStorage.setItem('vp_'+k, JSON.stringify(v)); }catch{} }
  };

  // --- Styles ---
  const style = document.createElement('style');
  style.textContent = `
    #vpBtn{position:fixed;left:12px;bottom:12px;z-index:2147482000;background:rgba(16,32,26,.92);color:#d7ff97;border:1px solid #829e65;border-radius:10px;padding:7px 12px;font:700 12px system-ui;cursor:pointer;box-shadow:0 4px 14px #0006;backdrop-filter:blur(6px);display:flex;align-items:center;gap:6px}
    #vpBtn:hover{background:#234436}
    #vpFxCanvas{position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:9}
    #vpGrade{position:fixed;inset:0;pointer-events:none;z-index:8;transition:background .35s ease,backdrop-filter .35s ease}
    #vpPanel{position:fixed;left:12px;bottom:52px;z-index:2147482500;width:min(360px,calc(100vw - 24px));max-height:min(76vh,560px);overflow-y:auto;background:rgba(11,22,20,.96);color:#eaf6ee;border:1px solid #6b9170;border-radius:14px;padding:14px;font:13px/1.45 system-ui;box-shadow:0 18px 48px #000b;backdrop-filter:blur(10px);display:none}
    #vpPanel.open{display:block}
    #vpPanel h3{margin:0 0 8px;font-size:14px;color:#d7ff97;display:flex;justify-content:space-between;align-items:center}
    #vpPanel .vpSec{border-top:1px solid #ffffff1c;padding-top:10px;margin-top:10px}
    #vpPanel .vpLabel{font-size:11px;text-transform:uppercase;letter-spacing:.12em;color:#9fc4a4;margin-bottom:6px;font-weight:700}
    #vpPanel .vpRow{display:flex;flex-wrap:wrap;gap:6px}
    #vpPanel button{background:#1b3329;color:#eaf6ee;border:1px solid #4e7355;border-radius:7px;padding:5px 9px;font:600 11px system-ui;cursor:pointer}
    #vpPanel button:hover{background:#294f3f}
    #vpPanel button.on{background:#a5e67a;color:#0e1e15;border-color:#d2ffaa}
    #vpPanel input[type=range]{width:100%;accent-color:#a5e67a}
    #vpPanel input[type=text]{flex:1;min-width:120px;background:#091310;color:#fff;border:1px solid #4e7355;border-radius:7px;padding:5px 8px;font:12px system-ui}
    #vpPanel .vpStat{display:flex;justify-content:space-between;font-size:12px;color:#cfe4d3;padding:2px 0;font-variant-numeric:tabular-nums}
    #vpPanel .vpCmd{display:flex;align-items:center;justify-content:space-between;gap:6px;background:#0d1a16;border:1px solid #2b4735;border-radius:7px;padding:5px 8px;margin-bottom:4px;font:11px monospace;cursor:pointer}
    #vpPanel .vpCmd:hover{border-color:#a5e67a;background:#162b22}
    #vpPanel .vpClose{background:none;border:0;color:#9fc4a4;font-size:16px;padding:0 4px;cursor:pointer}
    #vpToast{position:fixed;top:14px;left:50%;transform:translateX(-50%);z-index:2147483500;background:#14281f;color:#d7ff97;border:1px solid #7fb36e;border-radius:8px;padding:6px 14px;font:600 12px system-ui;opacity:0;pointer-events:none;transition:opacity .2s}
    #vpToast.show{opacity:1}
  `;
  document.head.appendChild(style);

  // Overlays
  const grade = document.createElement('div'); grade.id = 'vpGrade'; document.body.appendChild(grade);
  const fxCanvas = document.createElement('canvas'); fxCanvas.id = 'vpFxCanvas'; document.body.appendChild(fxCanvas);
  const toast = document.createElement('div'); toast.id = 'vpToast'; document.body.appendChild(toast);

  let toastTimer;
  function showToast(msg){
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(()=>toast.classList.remove('show'), 2200);
  }

  // Toggle button & Panel
  const btn = document.createElement('button');
  btn.id = 'vpBtn';
  btn.innerHTML = '⚡ <span>Pro Deck</span>';
  btn.title = 'Voxelcraft Pro Builder & Atmosphere Deck (Ctrl+B)';
  document.body.appendChild(btn);

  const panel = document.createElement('div');
  panel.id = 'vpPanel';
  panel.innerHTML = `
    <h3><span>⚡ Voxelcraft Pro Deck</span><button class="vpClose" id="vpClose">✕</button></h3>
    <div class="vpStat"><span>Session Time</span><strong id="vpTime">00:00</strong></div>
    <div class="vpStat"><span>Live FPS</span><strong id="vpFps">--</strong></div>
    <div class="vpStat"><span>Speedrun Timer</span><strong id="vpRun">00:00.0</strong></div>
    <div class="vpRow" style="margin-top:6px">
      <button id="vpRunToggle">▶ Start Run</button>
      <button id="vpRunReset">↺ Reset</button>
    </div>

    <div class="vpSec">
      <div class="vpLabel">Atmosphere &amp; Camera Grade</div>
      <div class="vpRow" id="vpGrades">
        <button data-g="none" class="on">Realistic</button>
        <button data-g="golden">Golden Hour</button>
        <button data-g="midnight">Midnight</button>
        <button data-g="arctic">Arctic</button>
        <button data-g="nv">Night Vision</button>
        <button data-g="retro">Warm Film</button>
      </div>
    </div>

    <div class="vpSec">
      <div class="vpLabel">Weather FX Overlay</div>
      <div class="vpRow" id="vpWeather">
        <button data-w="clear" class="on">Clear</button>
        <button data-w="rain">Rain</button>
        <button data-w="snow">Snow</button>
        <button data-w="ash">Embers</button>
      </div>
      <div class="vpRow" style="margin-top:7px;align-items:center">
        <button id="vpAmbBtn">🔊 Ambient Audio: Off</button>
      </div>
    </div>

    <div class="vpSec">
      <div class="vpLabel">Quick Build / World Commands (click to copy/fill)</div>
      <div id="vpCmds">
        <div class="vpCmd" data-c="/time set day"><span>/time set day</span><span>☀️</span></div>
        <div class="vpCmd" data-c="/time set sunset"><span>/time set sunset</span><span>🌇</span></div>
        <div class="vpCmd" data-c="/time set night"><span>/time set night</span><span>🌙</span></div>
        <div class="vpCmd" data-c="/gamemode creative"><span>/gamemode creative</span><span>🧱</span></div>
        <div class="vpCmd" data-c="/gamemode survival"><span>/gamemode survival</span><span>⚔️</span></div>
        <div class="vpCmd" data-c="/weather clear"><span>/weather clear</span><span>🌤️</span></div>
        <div class="vpCmd" data-c="/tp 0 90 0"><span>/tp 0 90 0</span><span>🧭</span></div>
      </div>
    </div>

    <div class="vpSec">
      <div class="vpLabel">Build Checkpoints &amp; Coords Log</div>
      <div class="vpRow">
        <input type="text" id="vpNoteIn" placeholder="e.g. Base Camp 120, 68, -44">
        <button id="vpAddNote">+ Save</button>
      </div>
      <div id="vpNotes" style="margin-top:6px;display:flex;flex-direction:column;gap:4px"></div>
    </div>
  `;
  document.body.appendChild(panel);

  function togglePanel(force){
    const open = force !== undefined ? force : !panel.classList.contains('open');
    panel.classList.toggle('open', open);
    if(open && document.pointerLockElement){
      try{ document.exitPointerLock(); }catch{}
    }
  }
  btn.onclick = () => togglePanel();
  panel.querySelector('#vpClose').onclick = () => togglePanel(false);
  document.addEventListener('keydown', e => {
    if((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b'){
      e.preventDefault();
      togglePanel();
    }
  });

  // --- Grades ---
  const GRADES = {
    none:     { bg:'transparent', bf:'none' },
    golden:   { bg:'linear-gradient(180deg, rgba(255,148,54,.14), rgba(255,96,24,.10))', bf:'saturate(1.18) contrast(1.06)' },
    midnight: { bg:'rgba(10,18,52,.36)', bf:'brightness(.86) saturate(.92) contrast(1.12)' },
    arctic:   { bg:'rgba(140,210,255,.16)', bf:'saturate(.85) hue-rotate(-8deg) brightness(1.05)' },
    nv:       { bg:'rgba(20,255,90,.16)', bf:'grayscale(.65) brightness(1.18) contrast(1.25)' },
    retro:    { bg:'rgba(230,190,120,.14)', bf:'sepia(.22) contrast(1.08)' }
  };
  let curGrade = LS.get('grade', 'none');
  function applyGrade(g){
    curGrade = g;
    LS.set('grade', g);
    const cfg = GRADES[g] || GRADES.none;
    grade.style.background = cfg.bg;
    grade.style.backdropFilter = cfg.bf;
    panel.querySelectorAll('#vpGrades button').forEach(b => b.classList.toggle('on', b.dataset.g === g));
  }
  applyGrade(curGrade);
  panel.querySelectorAll('#vpGrades button').forEach(b => b.onclick = () => {
    applyGrade(b.dataset.g);
    showToast('Camera grade: ' + b.textContent);
  });

  // --- Weather FX Canvas ---
  const ctx = fxCanvas.getContext('2d');
  let weather = LS.get('weather', 'clear');
  let particles = [];
  function resizeFx(){
    fxCanvas.width = innerWidth;
    fxCanvas.height = innerHeight;
  }
  addEventListener('resize', resizeFx);
  resizeFx();

  function initWeather(w){
    weather = w;
    LS.set('weather', w);
    particles = [];
    const count = w === 'rain' ? 140 : w === 'snow' ? 95 : w === 'ash' ? 55 : 0;
    for(let i = 0; i < count; i++){
      particles.push({
        x: Math.random() * innerWidth,
        y: Math.random() * innerHeight,
        s: w === 'rain' ? 12 + Math.random()*14 : 1.5 + Math.random()*3.2,
        vx: w === 'rain' ? -2.2 : (Math.random() - .5) * 1.1,
        vy: w === 'rain' ? 11 + Math.random()*8 : w === 'ash' ? -(0.6 + Math.random()*1.4) : 1 + Math.random()*1.9,
        a: 0.35 + Math.random() * 0.55
      });
    }
    panel.querySelectorAll('#vpWeather button').forEach(b => b.classList.toggle('on', b.dataset.w === w));
  }
  initWeather(weather);
  panel.querySelectorAll('#vpWeather button').forEach(b => b.onclick = () => {
    initWeather(b.dataset.w);
    showToast('Weather FX: ' + b.textContent);
  });

  function drawFx(){
    ctx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
    if(weather !== 'clear'){
      for(const p of particles){
        p.x += p.vx;
        p.y += p.vy;
        if(p.y > fxCanvas.height + 20) { p.y = -20; p.x = Math.random() * fxCanvas.width; }
        if(p.y < -20) { p.y = fxCanvas.height + 20; p.x = Math.random() * fxCanvas.width; }
        if(p.x < -20) p.x = fxCanvas.width + 20;
        if(p.x > fxCanvas.width + 20) p.x = -20;

        if(weather === 'rain'){
          ctx.strokeStyle = `rgba(175,215,255,${p.a * 0.7})`;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - 4, p.y + p.s);
          ctx.stroke();
        } else if(weather === 'snow'){
          ctx.fillStyle = `rgba(245,250,255,${p.a})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.s, 0, Math.PI * 2);
          ctx.fill();
        } else if(weather === 'ash'){
          ctx.fillStyle = `rgba(255,${120 + Math.floor(Math.random()*90)},40,${p.a})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.s * 0.9, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    requestAnimationFrame(drawFx);
  }
  requestAnimationFrame(drawFx);

  // --- Ambient Wind/Rain Audio ---
  let audioCtx = null, noiseSrc = null, ambGain = null, ambOn = false;
  panel.querySelector('#vpAmbBtn').onclick = function(){
    if(!ambOn){
      try{
        audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
        if(audioCtx.state === 'suspended') audioCtx.resume();
        const buf = audioCtx.createBuffer(1, audioCtx.sampleRate * 2, audioCtx.sampleRate);
        const d = buf.getChannelData(0);
        let last = 0;
        for(let i = 0; i < d.length; i++){
          const w = Math.random() * 2 - 1;
          last = (last + 0.03 * w) / 1.03;
          d[i] = last * 3.2;
        }
        noiseSrc = audioCtx.createBufferSource();
        noiseSrc.buffer = buf;
        noiseSrc.loop = true;
        const filt = audioCtx.createBiquadFilter();
        filt.type = 'lowpass';
        filt.frequency.value = weather === 'rain' ? 1400 : 480;
        ambGain = audioCtx.createGain();
        ambGain.gain.value = 0.08;
        noiseSrc.connect(filt);
        filt.connect(ambGain);
        ambGain.connect(audioCtx.destination);
        noiseSrc.start();
        ambOn = true;
        this.textContent = '🔊 Ambient Audio: On';
        this.classList.add('on');
      }catch(err){ showToast('Audio blocked by browser'); }
    } else {
      try{ noiseSrc && noiseSrc.stop(); }catch{}
      ambOn = false;
      this.textContent = '🔊 Ambient Audio: Off';
      this.classList.remove('on');
    }
  };

  // --- Commands ---
  panel.querySelectorAll('#vpCmds .vpCmd').forEach(el => {
    el.onclick = () => {
      const cmd = el.dataset.c;
      const inEl = document.querySelector('#cmdIn, #chatIn, input[placeholder*="command" i]');
      if(inEl){
        inEl.value = cmd;
        inEl.dispatchEvent(new Event('input', { bubbles:true }));
      }
      navigator.clipboard?.writeText(cmd).catch(()=>{});
      showToast('Copied: ' + cmd);
    };
  });

  // --- Checkpoints ---
  let notes = LS.get('notes', []);
  function renderNotes(){
    const wrap = panel.querySelector('#vpNotes');
    wrap.innerHTML = notes.length ? '' : '<div style="font-size:11px;color:#8aa88f">No saved checkpoints yet.</div>';
    notes.forEach((n, idx) => {
      const row = document.createElement('div');
      row.className = 'vpCmd';
      row.style.cursor = 'default';
      row.innerHTML = `<span style="font-family:system-ui">${n.replace(/</g,'&lt;')}</span><button data-i="${idx}" style="padding:2px 6px;font-size:10px">✕</button>`;
      row.querySelector('button').onclick = () => {
        notes.splice(idx, 1);
        LS.set('notes', notes);
        renderNotes();
      };
      wrap.appendChild(row);
    });
  }
  renderNotes();
  panel.querySelector('#vpAddNote').onclick = () => {
    const inp = panel.querySelector('#vpNoteIn');
    const v = inp.value.trim();
    if(!v) return;
    notes.unshift(v);
    if(notes.length > 25) notes.pop();
    LS.set('notes', notes);
    inp.value = '';
    renderNotes();
    showToast('Checkpoint saved');
  };

  // --- Telemetry & Speedrun Timer ---
  const startMs = Date.now();
  let runOn = false, runElapsed = 0, runStart = 0;
  let frames = 0, lastFpsT = performance.now();

  function tickFps(){
    frames++;
    const now = performance.now();
    if(now - lastFpsT >= 500){
      const fps = Math.round(frames * 1000 / (now - lastFpsT));
      const el = panel.querySelector('#vpFps');
      if(el) el.textContent = fps + ' FPS';
      frames = 0;
      lastFpsT = now;
    }
    requestAnimationFrame(tickFps);
  }
  requestAnimationFrame(tickFps);

  panel.querySelector('#vpRunToggle').onclick = function(){
    if(!runOn){
      runStart = Date.now() - runElapsed;
      runOn = true;
      this.textContent = '⏸ Pause Run';
      this.classList.add('on');
    } else {
      runElapsed = Date.now() - runStart;
      runOn = false;
      this.textContent = '▶ Resume Run';
      this.classList.remove('on');
    }
  };
  panel.querySelector('#vpRunReset').onclick = () => {
    runOn = false;
    runElapsed = 0;
    const b = panel.querySelector('#vpRunToggle');
    b.textContent = '▶ Start Run';
    b.classList.remove('on');
    panel.querySelector('#vpRun').textContent = '00:00.0';
  };

  setInterval(() => {
    const sec = Math.floor((Date.now() - startMs) / 1000);
    const tEl = panel.querySelector('#vpTime');
    if(tEl) tEl.textContent = `${String(Math.floor(sec/60)).padStart(2,'0')}:${String(sec%60).padStart(2,'0')}`;
    if(runOn){
      const ms = Date.now() - runStart;
      const s = Math.floor(ms / 1000);
      const d = Math.floor((ms % 1000) / 100);
      panel.querySelector('#vpRun').textContent = `${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}.${d}`;
    }
  }, 100);
})();
