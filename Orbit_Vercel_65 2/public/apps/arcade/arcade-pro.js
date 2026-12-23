/* Nexus Arcade Pro Gamer Deck & Juice Engine */
(function(){
  if(window.__ARCADE_PRO_LOADED) return;
  window.__ARCADE_PRO_LOADED = true;

  const LS = {
    get(k, d){ try{ const v = window.OrbitStorage.getItem('ap_'+k); return v ? JSON.parse(v) : d; }catch{ return d; } },
    set(k, v){ try{ window.OrbitStorage.setItem('ap_'+k, JSON.stringify(v)); }catch{} }
  };

  const style = document.createElement('style');
  style.textContent = `
    #apBtn{position:fixed;left:12px;bottom:12px;z-index:2147482000;background:#12241c;color:#d7ff97;border:1px solid #829e65;border-radius:10px;padding:7px 12px;font:700 12px system-ui;cursor:pointer;box-shadow:0 4px 14px #0006;display:flex;align-items:center;gap:6px}
    #apBtn:hover{background:#213d30}
    #apCrt{position:fixed;inset:0;pointer-events:none;z-index:2147481000;opacity:0;transition:opacity .25s ease}
    #apCrt.crt{opacity:1;background:repeating-linear-gradient(0deg,rgba(0,0,0,.18) 0px,rgba(0,0,0,.18) 1px,transparent 1px,transparent 3px)}
    #apCrt.amber{opacity:1;background:linear-gradient(rgba(255,176,46,.10),rgba(255,130,20,.08)),repeating-linear-gradient(0deg,rgba(0,0,0,.16) 0px,rgba(0,0,0,.16) 1px,transparent 1px,transparent 3px)}
    #apCrt.cyber{opacity:1;background:radial-gradient(circle at 20% 20%,rgba(0,255,220,.10),transparent 45%),radial-gradient(circle at 80% 80%,rgba(255,0,200,.10),transparent 45%)}
    #apCrt.warm{opacity:1;background:rgba(255,190,120,.09)}
    #apPanel{position:fixed;left:12px;bottom:52px;z-index:2147482500;width:min(360px,calc(100vw - 24px));max-height:min(76vh,540px);overflow-y:auto;background:rgba(10,20,18,.97);color:#eaf6ee;border:1px solid #759c72;border-radius:14px;padding:14px;font:13px/1.45 system-ui;box-shadow:0 18px 48px #000c;display:none}
    #apPanel.open{display:block}
    #apPanel h3{margin:0 0 10px;font-size:14px;color:#d7ff97;display:flex;justify-content:space-between;align-items:center}
    #apPanel .apSec{border-top:1px solid #ffffff1a;padding-top:10px;margin-top:10px}
    #apPanel .apLabel{font-size:11px;text-transform:uppercase;letter-spacing:.12em;color:#9fc4a4;margin-bottom:6px;font-weight:700}
    #apPanel .apRow{display:flex;flex-wrap:wrap;gap:6px}
    #apPanel button.apB{background:#1a3127;color:#eaf6ee;border:1px solid #4e7355;border-radius:7px;padding:5px 9px;font:600 11px system-ui;cursor:pointer}
    #apPanel button.apB:hover{background:#284d3d}
    #apPanel button.apB.on{background:#a5e67a;color:#0e1d14;border-color:#d2ffaa}
    #apPanel input{background:#08100d;color:#fff;border:1px solid #43664c;border-radius:7px;padding:5px 8px;font:12px system-ui}
    #apPanel .apScore{display:flex;justify-content:space-between;align-items:center;background:#11201a;border:1px solid #2b4534;border-radius:7px;padding:5px 8px;margin-top:4px;font-size:12px}
    .apHighlight{outline:3px solid #d7ff97!important;box-shadow:0 0 24px rgba(165,230,122,.7)!important;transition:all .2s ease}
  `;
  document.head.appendChild(style);

  const crt = document.createElement('div'); crt.id = 'apCrt'; document.body.appendChild(crt);

  const btn = document.createElement('button');
  btn.id = 'apBtn';
  btn.innerHTML = '🕹 <span>Arcade Pro</span>';
  btn.title = 'Nexus Arcade Pro Deck (Ctrl+J)';
  document.body.appendChild(btn);

  function sfx(type){
    if(!LS.get('sfx', true)) return;
    try{
      const ac = new (window.AudioContext || window.webkitAudioContext)();
      const o = ac.createOscillator(), g = ac.createGain();
      o.connect(g); g.connect(ac.destination);
      const t = ac.currentTime;
      if(type === 'coin'){
        o.type = 'square'; o.frequency.setValueAtTime(988, t); o.frequency.setValueAtTime(1319, t + 0.06);
        g.gain.setValueAtTime(0.04, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
        o.start(t); o.stop(t + 0.22);
      } else if(type === 'win'){
        o.type = 'triangle';
        o.frequency.setValueAtTime(523, t); o.frequency.setValueAtTime(659, t + 0.07); o.frequency.setValueAtTime(784, t + 0.14);
        g.gain.setValueAtTime(0.06, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
        o.start(t); o.stop(t + 0.3);
      } else {
        o.type = 'sine'; o.frequency.setValueAtTime(440, t);
        g.gain.setValueAtTime(0.03, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
        o.start(t); o.stop(t + 0.06);
      }
    }catch{}
  }

  const panel = document.createElement('div');
  panel.id = 'apPanel';
  panel.innerHTML = `
    <h3><span>🕹 Arcade Pro Deck</span><button class="apB" id="apClose" style="padding:2px 7px">✕</button></h3>
    <div style="display:flex;justify-content:space-between;font-size:12px;color:#cfe4d3;margin-bottom:8px">
      <span>Arcade Timer</span><strong id="apTimer" style="font-variant-numeric:tabular-nums">00:00</strong>
    </div>
    <div class="apRow">
      <button class="apB on" id="apSpin">🎲 Spin Random Game</button>
      <button class="apB" id="apCoin">🪙 Insert Coin SFX</button>
      <button class="apB" id="apSfxBtn">SFX: On</button>
    </div>

    <div class="apSec">
      <div class="apLabel">Cabinet Display Filter</div>
      <div class="apRow" id="apFilters">
        <button class="apB on" data-f="">Clean</button>
        <button class="apB" data-f="crt">Retro CRT</button>
        <button class="apB" data-f="amber">Amber</button>
        <button class="apB" data-f="cyber">Cyber Neon</button>
        <button class="apB" data-f="warm">Cozy Warm</button>
      </div>
    </div>

    <div class="apSec">
      <div class="apLabel">Personal Best Vault</div>
      <div class="apRow">
        <input id="apGameIn" placeholder="Game name" style="flex:1;min-width:110px">
        <input id="apScoreIn" type="number" placeholder="Score" style="width:76px">
        <button class="apB on" id="apAddScore">Save</button>
      </div>
      <div class="apRow"><input id="apScoreSearch" aria-label="Filter scores" placeholder="Filter scores"><select id="apScoreSort" aria-label="Sort scores"><option value="high">High first</option><option value="low">Low first</option><option value="name">Name</option></select><button class="apB" id="apScoreExport">Export</button></div><p id="apScoreSummary" role="status"></p><div id="apScores" style="margin-top:6px"></div>
    </div>
    <div style="font-size:11px;color:#8aa88f;margin-top:8px">Shortcut: press <b>/</b> to focus game search, <b>Ctrl+J</b> to toggle Pro Deck.</div>
  `;
  document.body.appendChild(panel);

  function toggle(force){
    const open = force !== undefined ? force : !panel.classList.contains('open');
    panel.classList.toggle('open', open);
    sfx('click');
  }
  btn.onclick = () => toggle();
  panel.querySelector('#apClose').onclick = () => toggle(false);
  document.addEventListener('keydown', e => {
    if((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'j'){ e.preventDefault(); toggle(); }
    if(e.key === '/' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA'){
      const s = document.querySelector('#hubSearch');
      if(s){ e.preventDefault(); s.focus(); }
    }
  });

  // Display filter
  function applyFilter(f){
    crt.className = f;
    LS.set('filter', f);
    panel.querySelectorAll('#apFilters button').forEach(b => b.classList.toggle('on', b.dataset.f === f));
  }
  applyFilter(LS.get('filter', ''));
  panel.querySelectorAll('#apFilters button').forEach(b => b.onclick = () => { applyFilter(b.dataset.f); sfx('click'); });

  // SFX toggle
  const sfxBtn = panel.querySelector('#apSfxBtn');
  function renderSfxBtn(){
    const on = LS.get('sfx', true);
    sfxBtn.textContent = on ? 'SFX: On' : 'SFX: Off';
    sfxBtn.classList.toggle('on', on);
  }
  renderSfxBtn();
  sfxBtn.onclick = () => { LS.set('sfx', !LS.get('sfx', true)); renderSfxBtn(); sfx('click'); };
  panel.querySelector('#apCoin').onclick = () => sfx('coin');

  // Spin random game
  panel.querySelector('#apSpin').onclick = () => {
    sfx('win');
    const cards = Array.from(document.querySelectorAll('#hubCards .tile, #hubCards > *, .macards .matile'));
    if(!cards.length){ location.href = '?all=1'; return; }
    document.querySelectorAll('.apHighlight').forEach(el => el.classList.remove('apHighlight'));
    const pick = cards[Math.floor(Math.random() * cards.length)];
    pick.scrollIntoView({ behavior:'smooth', block:'center' });
    pick.classList.add('apHighlight');
    setTimeout(() => pick.classList.remove('apHighlight'), 3500);
    toggle(false);
  };

  // High Scores
  let scores=Object.create(null);
  const old=LS.get('scores',{});if(old&&typeof old==='object')for(const [k,v] of Object.entries(old))if(typeof v==='number'&&Number.isFinite(v))scores[k]=v;
  const q=id=>panel.querySelector('#'+id);
  function renderScores(){
    const wrap=q('apScores'),query=q('apScoreSearch').value.trim().toLowerCase(),sort=q('apScoreSort').value;
    const all=Object.entries(scores),entries=all.filter(([g])=>g.toLowerCase().includes(query)).sort((a,b)=>sort==='name'?a[0].localeCompare(b[0]):sort==='low'?a[1]-b[1]:b[1]-a[1]);
    q('apScoreSummary').textContent=entries.length+' of '+all.length+' manual bests';wrap.replaceChildren();
    for(const [game,score] of entries){const row=document.createElement('div'),name=document.createElement('span'),value=document.createElement('span'),b=document.createElement('button');row.className='apScore';name.textContent=game;value.textContent=String(score)+' ';b.className='apB';b.textContent='Delete';b.onclick=()=>{if(confirm('Delete this manual score?')){delete scores[game];LS.set('scores',scores);renderScores()}};value.append(b);row.append(name,value);wrap.append(row)}
    if(!entries.length)wrap.textContent='No matching scores.';
  }
  q('apScoreSearch').oninput=renderScores;q('apScoreSort').onchange=renderScores;
  q('apScoreExport').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify({manualScores:scores},null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='orbit-arcade-manual-bests.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
  q('apAddScore').onclick=()=>{const g=q('apGameIn').value.trim().slice(0,100),raw=q('apScoreIn').value,s=Number(raw);if(!g||!raw.trim()||!Number.isFinite(s))return;if(!Object.hasOwn(scores,g)||s>scores[g]){scores[g]=s;LS.set('scores',scores);sfx('win')}q('apGameIn').value='';q('apScoreIn').value='';renderScores()};
  renderScores();

  // Timer
  const start = Date.now();
  setInterval(() => {
    const sec = Math.floor((Date.now() - start) / 1000);
    const el = panel.querySelector('#apTimer');
    if(el) el.textContent = `${String(Math.floor(sec/60)).padStart(2,'0')}:${String(sec%60).padStart(2,'0')}`;
  }, 1000);
})();
