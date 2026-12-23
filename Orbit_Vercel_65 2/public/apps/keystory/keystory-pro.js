/* KeyStory Pro Typing Lab & Mechanical Sound Engine */
(function(){
  if(window.__KEYSTORY_PRO_LOADED) return;
  window.__KEYSTORY_PRO_LOADED = true;

  const LS = {
    get(k, d){ try{ const v = window.OrbitStorage.getItem('kp_'+k); return v ? JSON.parse(v) : d; }catch{ return d; } },
    set(k, v){ try{ window.OrbitStorage.setItem('kp_'+k, JSON.stringify(v)); }catch{} }
  };

  const SENTENCES = [
    "The quick brown fox jumps over the lazy dog while neon stars drift across the midnight sky.",
    "Consistent deliberate practice transforms awkward keystrokes into effortless muscle memory.",
    "Bright emerald auroras rippled quietly above the frozen harbor as travelers mapped the horizon.",
    "Good code reads like clean prose and solves real problems without unnecessary complexity.",
    "Every great expedition begins with curiosity, a sturdy compass, and a willingness to explore."
  ];

  const style = document.createElement('style');
  style.textContent = `
    #kpBtn{position:static;flex:0 0 auto;margin:4px 6px;background:#142420;color:#81ffda;border:1px solid #4fb39b;border-radius:10px;padding:7px 12px;font:700 12px system-ui;cursor:pointer;box-shadow:0 4px 14px #0006;display:flex;align-items:center;gap:6px}
    #kpBtn:hover{background:#1f3b34}
    #kpPanel{position:fixed;left:12px;bottom:52px;z-index:2147482500;width:min(430px,calc(100vw - 24px));max-height:min(78vh,560px);overflow-y:auto;background:rgba(10,18,22,.97);color:#edf8f6;border:1px solid #4fb39b;border-radius:14px;padding:14px;font:13px/1.45 system-ui;box-shadow:0 18px 48px #000c;display:none}
    #kpPanel.open{display:block}
    #kpPanel h3{margin:0 0 10px;font-size:15px;color:#81ffda;display:flex;justify-content:space-between;align-items:center}
    #kpPanel .kpRow{display:flex;flex-wrap:wrap;gap:6px;margin:7px 0;align-items:center}
    #kpPanel button.kpB{background:#172f2c;color:#e8faf6;border:1px solid #3c7569;border-radius:7px;padding:5px 10px;font:600 11px system-ui;cursor:pointer}
    #kpPanel button.kpB:hover{background:#234a45}
    #kpPanel button.kpB.on{background:#81ffda;color:#081817;border-color:#b2ffea}
    #kpPanel textarea,#kpPanel input{width:100%;box-sizing:border-box;background:#071014;color:#fff;border:1px solid #346057;border-radius:8px;padding:8px;font:13px ui-monospace,monospace}
    #kpPrompt{background:#081216;border:1px solid #2b5249;border-radius:9px;padding:10px;font:15px/1.6 ui-monospace,monospace;margin:8px 0}
    #kpPrompt .ok{color:#81ffda}
    #kpPrompt .err{color:#ff7e8a;background:#4a1a22;border-radius:2px}
    #kpTint{position:fixed;inset:0;pointer-events:none;z-index:2147480500;transition:background .3s}
  `;
  document.head.appendChild(style);

  const tint = document.createElement('div'); tint.id = 'kpTint'; document.body.appendChild(tint);
  const btn = document.createElement('button'); btn.id = 'kpBtn'; btn.innerHTML = '⌨ <span>Typing Pro</span>';
  btn.title = 'KeyStory Pro Lab (Ctrl+K)';
  function placeButton(){const host=document.querySelector('.top-actions,.header-actions,header');if(host&&!btn.isConnected)host.append(btn)}
  placeButton();if(!btn.isConnected)requestAnimationFrame(placeButton);
  if(!btn.isConnected){const observer=new MutationObserver(()=>{placeButton();if(btn.isConnected)observer.disconnect()});observer.observe(document.body,{childList:true,subtree:true});setTimeout(()=>observer.disconnect(),5000)}

  let ac = null;
  function keySound(){
    const mode = LS.get('snd', 'off');
    if(mode === 'off') return;
    try{
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if(ac.state === 'suspended') ac.resume();
      const now = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
      if(mode === 'blue'){
        o.type = 'square'; o.frequency.setValueAtTime(1600 + Math.random()*300, now);
        g.gain.setValueAtTime(0.03, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.025);
        o.connect(g); g.connect(ac.destination); o.start(now); o.stop(now + 0.028);
      } else {
        o.type = 'triangle'; o.frequency.setValueAtTime(220 + Math.random()*40, now);
        o.frequency.exponentialRampToValueAtTime(95, now + 0.04);
        g.gain.setValueAtTime(0.055, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
        o.connect(g); g.connect(ac.destination); o.start(now); o.stop(now + 0.05);
      }
    }catch{}
  }
  document.addEventListener('keydown', e => {
    if(e.ctrlKey || e.metaKey || e.altKey) return;
    if(e.key.length === 1 || e.key === 'Backspace' || e.key === 'Enter') keySound();
  });

  const panel = document.createElement('div');
  panel.id = 'kpPanel';
  panel.innerHTML = `
    <h3><span>⌨ KeyStory Pro Lab</span><button class="kpB" id="kpClose" style="padding:2px 7px">✕</button></h3>
    <div style="display:flex;justify-content:space-between;font-size:12px;color:#9ed4c9">
      <span>Live: <strong id="kpWpm">0 WPM</strong> · <strong id="kpAcc">100%</strong></span>
      <span>Best: <strong id="kpBest">0 WPM</strong></span>
    </div>
    <div id="kpPrompt"></div>
    <input id="kpIn" type="text" placeholder="Start typing the text above..." autocomplete="off" spellcheck="false">
    <div class="kpRow">
      <button class="kpB on" id="kpNew">↻ New Passage</button>
      <button class="kpB" id="kpSound">Key Sound: Off</button>
    </div>
    <div class="kpRow">
      <span style="font-size:11px;color:#9ed4c9">Tint:</span>
      <button class="kpB" data-t="none">Clean</button>
      <button class="kpB" data-t="paper">Warm Paper</button>
      <button class="kpB" data-t="night">Midnight</button>
      <button class="kpB" data-t="mint">Mint</button>
    </div>
  `;
  document.body.appendChild(panel);

  let target = SENTENCES[0], startT = 0, bestWpm = LS.get('best', 0);
  panel.querySelector('#kpBest').textContent = bestWpm + ' WPM';

  function renderPrompt(val=''){
    let html = '';
    let right = 0;
    for(let i = 0; i < target.length; i++){
      const ch = target[i] === ' ' ? '&nbsp;' : target[i].replace(/</g,'&lt;');
      if(i < val.length){
        if(val[i] === target[i]){ html += `<span class="ok">${ch}</span>`; right++; }
        else html += `<span class="err">${ch}</span>`;
      } else html += ch;
    }
    panel.querySelector('#kpPrompt').innerHTML = html;
    const acc = val.length ? Math.round(right / val.length * 100) : 100;
    const mins = startT ? Math.max(0.02, (Date.now() - startT) / 60000) : 1;
    const wpm = startT ? Math.round((right / 5) / mins) : 0;
    panel.querySelector('#kpWpm').textContent = wpm + ' WPM';
    panel.querySelector('#kpAcc').textContent = acc + '%';
    if(val.length >= target.length){
      if(wpm > bestWpm){ bestWpm = wpm; LS.set('best', bestWpm); panel.querySelector('#kpBest').textContent = bestWpm + ' WPM'; }
      setTimeout(loadNew, 500);
    }
  }
  function loadNew(){
    target = SENTENCES[Math.floor(Math.random() * SENTENCES.length)];
    startT = 0;
    panel.querySelector('#kpIn').value = '';
    renderPrompt('');
  }
  panel.querySelector('#kpIn').oninput = e => {
    if(!startT && e.target.value.length) startT = Date.now();
    renderPrompt(e.target.value);
  };
  panel.querySelector('#kpNew').onclick = loadNew;
  loadNew();

  const sBtn = panel.querySelector('#kpSound');
  function syncSnd(){
    const m = LS.get('snd', 'off');
    sBtn.textContent = m === 'off' ? 'Key Sound: Off' : m === 'blue' ? 'Key Sound: Clicky' : 'Key Sound: Thock';
    sBtn.classList.toggle('on', m !== 'off');
  }
  syncSnd();
  sBtn.onclick = () => {
    const order = ['off', 'thock', 'blue'];
    const next = order[(order.indexOf(LS.get('snd', 'off')) + 1) % order.length];
    LS.set('snd', next);
    syncSnd();
  };

  const TINTS = { none:'transparent', paper:'rgba(220,188,132,.12)', night:'rgba(6,12,28,.25)', mint:'rgba(90,220,185,.09)' };
  panel.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { tint.style.background = TINTS[b.dataset.t] || 'transparent'; LS.set('tint', b.dataset.t); });
  tint.style.background = TINTS[LS.get('tint', 'none')] || 'transparent';

  btn.onclick = () => panel.classList.toggle('open');
  panel.querySelector('#kpClose').onclick = () => panel.classList.remove('open');
})();
