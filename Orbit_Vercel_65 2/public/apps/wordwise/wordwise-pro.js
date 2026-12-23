/* Wordwise Vocab Lab & Spaced-Repetition Arena */
(function(){
  if(window.__WORDWISE_PRO_LOADED) return;
  window.__WORDWISE_PRO_LOADED = true;

  const LS = {
    get(k, d){ try{ const v = window.OrbitStorage.getItem('wp_'+k); return v ? JSON.parse(v) : d; }catch{ return d; } },
    set(k, v){ try{ window.OrbitStorage.setItem('wp_'+k, JSON.stringify(v)); }catch{} }
  };

  const DEFAULT_CARDS = [
    { w:'Ubiquitous', d:'Present, appearing, or found everywhere.' },
    { w:'Ephemeral', d:'Lasting for a very short time.' },
    { w:'Pragmatic', d:'Dealing with things sensibly and realistically.' },
    { w:'Laconic', d:'Using very few words; concise to the point of seeming rude.' },
    { w:'Esoteric', d:'Intended for or likely to be understood by only a small group.' },
    { w:'Sycophant', d:'A person who acts obsequiously toward someone important to gain advantage.' },
    { w:'Cacophony', d:'A harsh, discordant mixture of sounds.' },
    { w:'Alacrity', d:'Brisk and cheerful readiness.' },
    { w:'Equivocal', d:'Open to more than one interpretation; ambiguous.' },
    { w:'Magnanimous', d:'Generous or forgiving, especially toward a rival.' },
    { w:'Perfidious', d:'Deceitful and untrustworthy.' },
    { w:'Sagacious', d:'Having or showing keen mental discernment and good judgment.' },
    { w:'Fastidious', d:'Very attentive to accuracy and detail.' },
    { w:'Mitigate', d:'Make less severe, serious, or painful.' },
    { w:'Ostentatious', d:'Characterized by vulgar or pretentious display.' },
    { w:'Venerate', d:'Regard with great respect; revere.' },
    { w:'Ameliorate', d:'Make something bad or unsatisfactory better.' },
    { w:'Iconoclast', d:'A person who attacks cherished beliefs or institutions.' },
    { w:'Soporific', d:'Tending to induce drowsiness or sleep.' },
    { w:'Lucid', d:'Expressed clearly; easy to understand.' }
  ];

  const ROOTS = [
    { r:'bene-', m:'good / well', ex:'benefit, benevolent, benign' },
    { r:'mal-', m:'bad / evil', ex:'malicious, malfunction, malign' },
    { r:'chron-', m:'time', ex:'chronology, synchronize, chronic' },
    { r:'morph-', m:'form / shape', ex:'metamorphosis, amorphous, morphology' },
    { r:'phil-', m:'love', ex:'philosophy, philanthropist, bibliophile' },
    { r:'phob-', m:'fear', ex:'claustrophobia, xenophobia, acrophobia' },
    { r:'scrib / script', m:'write', ex:'manuscript, transcribe, inscription' },
    { r:'spec / spect', m:'see / look', ex:'spectacle, inspect, perspective' },
    { r:'ver-', m:'truth', ex:'verify, verdict, veracity' },
    { r:'luc / lum', m:'light', ex:'lucid, illuminate, translucent' }
  ];

  const style = document.createElement('style');
  style.textContent = `
    #wpBtn{position:static;flex:0 0 auto;margin:4px 6px;background:#16251f;color:#d7ff97;border:1px solid #829e65;border-radius:10px;padding:7px 12px;font:700 12px system-ui;cursor:pointer;box-shadow:0 4px 14px #0006;display:flex;align-items:center;gap:6px}
    #wpBtn:hover{background:#233d32}
    #wpPanel{position:fixed;left:12px;bottom:52px;z-index:2147482500;width:min(410px,calc(100vw - 24px));max-height:min(78vh,590px);overflow-y:auto;background:rgba(12,20,18,.97);color:#edf6ee;border:1px solid #759c72;border-radius:14px;padding:14px;font:13px/1.45 system-ui;box-shadow:0 18px 48px #000c;display:none}
    #wpPanel.open{display:block}
    #wpPanel h3{margin:0 0 10px;font-size:15px;color:#d7ff97;display:flex;justify-content:space-between;align-items:center}
    #wpPanel .wpTabs{display:flex;gap:5px;flex-wrap:wrap;margin-bottom:10px}
    #wpPanel .wpTab{background:#182a23;color:#c9e0cc;border:1px solid #3c5c45;border-radius:7px;padding:5px 9px;font:600 11px system-ui;cursor:pointer}
    #wpPanel .wpTab.on{background:#a5e67a;color:#0e1d14;border-color:#d2ffaa}
    #wpPanel .wpView{display:none}
    #wpPanel .wpView.on{display:block}
    #wpPanel .wpCard{background:#101f19;border:1px solid #35523d;border-radius:12px;padding:18px;text-align:center;cursor:pointer;min-height:110px;display:flex;flex-direction:column;justify-content:center;gap:8px;margin-bottom:8px}
    #wpPanel .wpCard strong{font-size:22px;color:#d7ff97}
    #wpPanel .wpRow{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}
    #wpPanel button.wpB{background:#1b3329;color:#eaf6ee;border:1px solid #4e7355;border-radius:7px;padding:6px 10px;font:600 11px system-ui;cursor:pointer}
    #wpPanel button.wpB:hover{background:#294f3f}
    #wpPanel button.wpB.on{background:#a5e67a;color:#0e1d14}
    #wpPanel input{width:100%;box-sizing:border-box;background:#08100d;color:#fff;border:1px solid #43664c;border-radius:7px;padding:6px 8px;font:12px system-ui}
    #wpMood{position:fixed;inset:0;pointer-events:none;z-index:2147480500;transition:background .3s ease}
    body.wpWide *{letter-spacing:.04em!important;word-spacing:.12em!important}
  `;
  document.head.appendChild(style);

  const mood = document.createElement('div'); mood.id = 'wpMood'; document.body.appendChild(mood);

  const btn = document.createElement('button');
  btn.id = 'wpBtn';
  btn.innerHTML = '📚 <span>Vocab Lab</span>';
  btn.title = 'Wordwise Vocab Lab (Ctrl+L)';
  function placeButton(){const host=document.querySelector('.top-actions,.header-actions,header');if(host&&!btn.isConnected)host.append(btn)}
  placeButton();if(!btn.isConnected)requestAnimationFrame(placeButton);
  if(!btn.isConnected){const observer=new MutationObserver(()=>{placeButton();if(btn.isConnected)observer.disconnect()});observer.observe(document.body,{childList:true,subtree:true});setTimeout(()=>observer.disconnect(),5000)}

  const panel = document.createElement('div');
  panel.id = 'wpPanel';
  panel.innerHTML = `
    <h3><span>📚 Wordwise Vocab Lab</span><button class="wpB" id="wpClose" style="padding:2px 7px">✕</button></h3>
    <div class="wpTabs">
      <button class="wpTab on" data-t="flash">Flashcards</button>
      <button class="wpTab" data-t="quiz">Speed Quiz</button>
      <button class="wpTab" data-t="roots">Roots</button>
      <button class="wpTab" data-t="focus">Focus</button>
    </div>

    <div class="wpView on" data-v="flash">
      <div style="font-size:11px;color:#9fc4a4;margin-bottom:6px">Mastered: <strong id="wpMastered">0</strong> / <span id="wpTotal">0</span> · Tap card to flip</div>
      <div class="wpCard" id="wpFlashCard"></div>
      <div class="wpRow">
        <button class="wpB" id="wpAgain">↺ Review Again</button>
        <button class="wpB on" id="wpKnow">✓ Know It</button>
        <button class="wpB" id="wpNext">Next →</button>
      </div>
      <div style="border-top:1px solid #ffffff1a;margin-top:10px;padding-top:8px">
        <div class="wpRow" style="flex-direction:column">
          <input id="wpNewW" placeholder="Add custom word...">
          <input id="wpNewD" placeholder="Definition...">
          <button class="wpB" id="wpAddWord">+ Add to Deck</button>
        </div>
      </div>
    </div>

    <div class="wpView" data-v="quiz">
      <div style="font-size:12px;color:#b8f590;margin-bottom:6px">Streak: <strong id="wpQStreak">0</strong> · Best: <strong id="wpQBest">0</strong></div>
      <div id="wpQuizBox"></div>
    </div>

    <div class="wpView" data-v="roots">
      <input id="wpRootIn" placeholder="Filter roots (e.g. chron, light)...">
      <div id="wpRootList" style="margin-top:8px;display:flex;flex-direction:column;gap:6px"></div>
    </div>

    <div class="wpView" data-v="focus">
      <div style="text-align:center;font:800 32px ui-monospace,monospace;color:#d7ff97;margin:10px 0" id="wpPomo">25:00</div>
      <div class="wpRow" style="justify-content:center">
        <button class="wpB on" id="wpPomoStart">▶ Start</button>
        <button class="wpB" id="wpPomoPause">⏸ Pause</button>
        <button class="wpB" id="wpPomoReset">↺ Reset</button>
      </div>
      <div class="wpRow" style="margin-top:12px">
        <span style="font-size:11px;color:#9fc4a4;align-self:center">Tint:</span>
        <button class="wpB" data-m="none">Clean</button>
        <button class="wpB" data-m="sepia">Sepia</button>
        <button class="wpB" data-m="night">Night</button>
        <button class="wpB" data-m="mint">Mint</button>
      </div>
      <div class="wpRow" style="margin-top:6px">
        <button class="wpB" id="wpSpaceToggle">Toggle Wide Reading Spacing</button>
      </div>
    </div>
  `;
  document.body.appendChild(panel);

  function toggle(force){ panel.classList.toggle('open', force !== undefined ? force : !panel.classList.contains('open')); }
  btn.onclick = () => toggle();
  panel.querySelector('#wpClose').onclick = () => toggle(false);
  document.addEventListener('keydown', e => {
    if((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'l'){ e.preventDefault(); toggle(); }
  });
  panel.querySelectorAll('.wpTab').forEach(t => t.onclick = () => {
    panel.querySelectorAll('.wpTab').forEach(x => x.classList.toggle('on', x === t));
    panel.querySelectorAll('.wpView').forEach(v => v.classList.toggle('on', v.dataset.v === t.dataset.t));
  });

  // --- Flashcards ---
  let custom = LS.get('custom', []);
  let mastered = new Set(LS.get('mastered', []));
  function getDeck(){ return [...DEFAULT_CARDS, ...custom]; }
  let fIdx = 0, flipped = false;
  function renderCard(){
    const deck = getDeck();
    if(fIdx >= deck.length) fIdx = 0;
    const c = deck[fIdx];
    panel.querySelector('#wpMastered').textContent = mastered.size;
    panel.querySelector('#wpTotal').textContent = deck.length;
    const box = panel.querySelector('#wpFlashCard');
    box.innerHTML = flipped
      ? `<div style="font-size:11px;color:#9fc4a4">${c.w}</div><div style="font-size:15px">${c.d}</div>`
      : `<strong>${c.w}</strong><div style="font-size:11px;color:#8aa88f">Tap to reveal definition</div>`;
  }
  panel.querySelector('#wpFlashCard').onclick = () => { flipped = !flipped; renderCard(); };
  panel.querySelector('#wpNext').onclick = () => { fIdx = (fIdx + 1) % getDeck().length; flipped = false; renderCard(); };
  panel.querySelector('#wpAgain').onclick = () => { const c = getDeck()[fIdx]; mastered.delete(c.w); LS.set('mastered', [...mastered]); fIdx = (fIdx + 1) % getDeck().length; flipped = false; renderCard(); };
  panel.querySelector('#wpKnow').onclick = () => { const c = getDeck()[fIdx]; mastered.add(c.w); LS.set('mastered', [...mastered]); fIdx = (fIdx + 1) % getDeck().length; flipped = false; renderCard(); };
  panel.querySelector('#wpAddWord').onclick = () => {
    const w = panel.querySelector('#wpNewW').value.trim();
    const d = panel.querySelector('#wpNewD').value.trim();
    if(!w || !d) return;
    custom.push({ w, d });
    LS.set('custom', custom);
    panel.querySelector('#wpNewW').value = '';
    panel.querySelector('#wpNewD').value = '';
    fIdx = getDeck().length - 1; flipped = false;
    renderCard();
  };
  renderCard();

  // --- Speed Quiz ---
  let qStreak = LS.get('qStreak', 0), qBest = LS.get('qBest', 0);
  function renderQuiz(){
    panel.querySelector('#wpQStreak').textContent = qStreak;
    panel.querySelector('#wpQBest').textContent = qBest;
    const deck = getDeck();
    const target = deck[Math.floor(Math.random() * deck.length)];
    const opts = [target];
    while(opts.length < 4){
      const r = deck[Math.floor(Math.random() * deck.length)];
      if(!opts.some(x => x.w === r.w)) opts.push(r);
    }
    opts.sort(() => Math.random() - 0.5);
    const box = panel.querySelector('#wpQuizBox');
    box.innerHTML = `
      <div style="background:#101f19;border:1px solid #35523d;border-radius:10px;padding:12px;margin-bottom:8px;font-weight:700">${target.d}</div>
      <div style="display:flex;flex-direction:column;gap:5px">
        ${opts.map(o => `<button class="wpB" data-w="${o.w}">${o.w}</button>`).join('')}
      </div>
      <div id="wpQMsg" style="font-size:12px;margin-top:6px;min-height:18px"></div>
    `;
    box.querySelectorAll('[data-w]').forEach(b => b.onclick = () => {
      if(b.dataset.w === target.w){
        qStreak++; if(qStreak > qBest){ qBest = qStreak; LS.set('qBest', qBest); }
        LS.set('qStreak', qStreak);
        box.querySelector('#wpQMsg').innerHTML = `<span style="color:#a5e67a;font-weight:700">✓ Correct!</span>`;
        setTimeout(renderQuiz, 650);
      } else {
        qStreak = 0; LS.set('qStreak', 0);
        box.querySelector('#wpQMsg').innerHTML = `<span style="color:#ff9494">✗ It was ${target.w}</span>`;
        setTimeout(renderQuiz, 1100);
      }
      panel.querySelector('#wpQStreak').textContent = qStreak;
      panel.querySelector('#wpQBest').textContent = qBest;
    });
  }
  renderQuiz();

  // --- Roots ---
  function renderRoots(q=''){
    const ql = q.trim().toLowerCase();
    panel.querySelector('#wpRootList').innerHTML = ROOTS.filter(x => !ql || x.r.includes(ql) || x.m.includes(ql) || x.ex.includes(ql)).map(x => `
      <div style="background:#101f19;border:1px solid #2d4835;border-radius:8px;padding:7px 9px;font-size:12px">
        <b style="color:#d7ff97">${x.r}</b> — ${x.m}<div style="color:#9fc4a4;font-size:11px">${x.ex}</div>
      </div>
    `).join('');
  }
  renderRoots();
  panel.querySelector('#wpRootIn').oninput = e => renderRoots(e.target.value);

  // --- Focus Timer & Mood ---
  let pSec = 1500, pTimer = null;
  function renderPomo(){
    panel.querySelector('#wpPomo').textContent = `${String(Math.floor(pSec/60)).padStart(2,'0')}:${String(pSec%60).padStart(2,'0')}`;
  }
  panel.querySelector('#wpPomoStart').onclick = () => {
    clearInterval(pTimer);
    pTimer = setInterval(() => { if(pSec > 0){ pSec--; renderPomo(); } else clearInterval(pTimer); }, 1000);
  };
  panel.querySelector('#wpPomoPause').onclick = () => clearInterval(pTimer);
  panel.querySelector('#wpPomoReset').onclick = () => { clearInterval(pTimer); pSec = 1500; renderPomo(); };

  const MOODS = { none:'transparent', sepia:'rgba(218,176,112,.14)', night:'rgba(8,14,32,.26)', mint:'rgba(120,220,175,.10)' };
  panel.querySelectorAll('[data-m]').forEach(b => b.onclick = () => {
    mood.style.background = MOODS[b.dataset.m] || 'transparent';
    LS.set('mood', b.dataset.m);
  });
  mood.style.background = MOODS[LS.get('mood', 'none')] || 'transparent';

  if(LS.get('wide', false)) document.body.classList.add('wpWide');
  panel.querySelector('#wpSpaceToggle').onclick = () => {
    const on = document.body.classList.toggle('wpWide');
    LS.set('wide', on);
  };
})();
