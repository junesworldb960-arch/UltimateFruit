/* Chess Studio Grandmaster Training Deck */
(function(){
  if(window.__CHESS_PRO_LOADED) return;
  window.__CHESS_PRO_LOADED = true;

  const LS = {
    get(k, d){ try{ const v = window.OrbitStorage.getItem('cp_'+k); return v ? JSON.parse(v) : d; }catch{ return d; } },
    set(k, v){ try{ window.OrbitStorage.setItem('cp_'+k, JSON.stringify(v)); }catch{} }
  };

  const style = document.createElement('style');
  style.textContent = `
    #cpBtn{position:fixed;left:12px;bottom:12px;z-index:2147482000;background:#14221d;color:#d7ff97;border:1px solid #829e65;border-radius:10px;padding:8px 12px;font:700 12px system-ui;cursor:pointer;box-shadow:0 4px 14px #0006;display:flex;align-items:center;gap:6px}
    #cpBtn:hover{background:#213a31}
    #cpPanel{position:fixed;left:12px;bottom:54px;z-index:2147482500;width:min(420px,calc(100vw - 24px));max-height:min(78vh,620px);overflow-y:auto;background:rgba(12,20,18,.97);color:#edf6ee;border:1px solid #759c72;border-radius:14px;padding:14px;font:13px/1.45 system-ui;box-shadow:0 18px 48px #000c;display:none}
    #cpPanel.open{display:block}
    #cpPanel h3{margin:0 0 10px;font-size:15px;color:#d7ff97;display:flex;justify-content:space-between;align-items:center}
    #cpPanel .cpTabs{display:flex;gap:5px;flex-wrap:wrap;margin-bottom:10px}
    #cpPanel .cpTab{background:#182a23;color:#c9e0cc;border:1px solid #3c5c45;border-radius:7px;padding:5px 9px;font:600 11px system-ui;cursor:pointer}
    #cpPanel .cpTab.on{background:#a5e67a;color:#0e1d14;border-color:#d2ffaa}
    #cpPanel .cpView{display:none}
    #cpPanel .cpView.on{display:block}
    #cpPanel .cpClocks{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px}
    #cpPanel .cpClk{background:#091210;border:2px solid #2f4b3a;border-radius:10px;padding:10px;text-align:center;cursor:pointer}
    #cpPanel .cpClk.active{border-color:#a5e67a;background:#13261d}
    #cpPanel .cpClk.low{border-color:#ff6b6b;color:#ffb4b4}
    #cpPanel .cpClk strong{display:block;font:800 24px ui-monospace,monospace;font-variant-numeric:tabular-nums}
    #cpPanel .cpRow{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}
    #cpPanel button.cpB{background:#1b3329;color:#eaf6ee;border:1px solid #4e7355;border-radius:7px;padding:5px 9px;font:600 11px system-ui;cursor:pointer}
    #cpPanel button.cpB:hover{background:#294f3f}
    #cpPanel button.cpB.on{background:#a5e67a;color:#0e1d14}
    #cpPanel input,#cpPanel textarea{width:100%;box-sizing:border-box;background:#08100d;color:#fff;border:1px solid #43664c;border-radius:7px;padding:6px 8px;font:12px system-ui}
    #cpPanel .cpCard{background:#12201b;border:1px solid #2f4a37;border-radius:9px;padding:9px;margin-bottom:7px}
    #cpPanel .cpCard b{color:#d7ff97}
    #cpPanel .cpEco{font:700 10px monospace;background:#224030;color:#b8f590;padding:2px 5px;border-radius:4px;margin-right:5px}
    #cpPanel .cpClose{background:none;border:0;color:#9fc4a4;font-size:16px;cursor:pointer}
    #cpMoodOverlay{position:fixed;inset:0;pointer-events:none;z-index:2;transition:background .3s ease}
  `;
  document.head.appendChild(style);

  const moodOverlay = document.createElement('div');
  moodOverlay.id = 'cpMoodOverlay';
  document.body.appendChild(moodOverlay);

  const btn = document.createElement('button');
  btn.id = 'cpBtn';
  btn.innerHTML = '♟ <span>GM Deck</span>';
  btn.title = 'Chess Studio Grandmaster Deck (Ctrl+G)';
  document.body.appendChild(btn);

  const OPENINGS = [
    { eco:'C60', name:'Ruy Lopez', moves:'1.e4 e5 2.Nf3 Nc6 3.Bb5', idea:'Pressure the Nc6 defender of e5; long-term positional squeeze.' },
    { eco:'B20', name:'Sicilian Defense', moves:'1.e4 c5', idea:'Asymmetrical fight for the center; Black gets dynamic queenside play.' },
    { eco:'C50', name:'Italian Game', moves:'1.e4 e5 2.Nf3 Nc6 3.Bc4', idea:'Rapid development targeting the weak f7 square.' },
    { eco:'D06', name:"Queen's Gambit", moves:'1.d4 d5 2.c4', idea:'Offer a flank pawn to deflect d5 and dominate the center.' },
    { eco:'D00', name:'London System', moves:'1.d4 d5 2.Bf4', idea:'Solid, easy-to-learn setup with pyramid pawns (d4-e3-c3).' },
    { eco:'B10', name:'Caro-Kann Defense', moves:'1.e4 c6', idea:'Rock-solid structure preparing ...d5 with safe light-squared bishop.' },
    { eco:'C00', name:'French Defense', moves:'1.e4 e6', idea:'Counterattack d4 with ...d5 and ...c5; closed center battles.' },
    { eco:'E60', name:"King's Indian Defense", moves:'1.d4 Nf6 2.c4 g6 3.Nc3 Bg7', idea:'Hypermodern fianchetto leading to sharp kingside storms.' },
    { eco:'D30', name:'Slav Defense', moves:'1.d4 d5 2.c4 c6', idea:'Reinforce d5 without blocking the c8-bishop.' },
    { eco:'B01', name:'Scandinavian Defense', moves:'1.e4 d5', idea:'Immediate central clash; simplify early with active pieces.' },
    { eco:'A04', name:'Reti Opening', moves:'1.Nf3 d5 2.c4', idea:'Flexible flank control attacking the center with pieces first.' },
    { eco:'C42', name:'Petroff Defense', moves:'1.e4 e5 2.Nf3 Nf6', idea:'Ultra-solid mirror counterattack against e4.' },
    { eco:'B06', name:'Modern Defense', moves:'1.e4 g6', idea:'Let White build a center, then undermine it dynamically.' },
    { eco:'D80', name:'Grunfeld Defense', moves:'1.d4 Nf6 2.c4 g6 3.Nc3 d5', idea:'Challenge White’s center with tactical piece activity.' },
    { eco:'C30', name:"King's Gambit", moves:'1.e4 e5 2.f4', idea:'Swashbuckling sacrifice to blast open the f-file.' },
    { eco:'A45', name:'Trompowsky Attack', moves:'1.d4 Nf6 2.Bg5', idea:'Avoid main-line Indian theory with immediate pressure on Nf6.' }
  ];

  const PUZZLES = [
    { pos:'White K:g1 Q:d1 R:a1,f1 B:c4 N:f3 vs Black K:e8 Q:d8 R:a8,h8 B:f8 N:c6,f6 (pawns f7,e5)', q:'What classic tactical pattern hits f7 with both Bishop and Knight?', a:'Fried Liver Attack', opts:['Fried Liver Attack','Smothered Mate','En Passant Trap','Stalemate Sacrifice'], hint:'Begins after 1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6 4.Ng5 d5 5.exd5 Nxd5 6.Nxf7!' },
    { pos:'Your King is safe, Black King is trapped on h8 behind g7/h7 pawns.', q:'A Knight lands on f7 delivering check with no escape square. What is this mate called?', a:'Smothered Mate', opts:['Back-Rank Mate','Smothered Mate','Arabian Mate','Anastasia Mate'], hint:'The enemy’s own pieces block every flight square.' },
    { pos:'Opponent’s Rook sits on the 8th rank with 3 pawns sealing in their King on g8.', q:'You slide your Rook to e8#. What motif did you exploit?', a:'Back-Rank Weakness', opts:['Greek Gift','Back-Rank Weakness','Zugzwang','Desperado'], hint:'Give the King "luft" (h6 or g6) to prevent this!' },
    { pos:'Black has King on e8 and Queen on d8, both lined up on the d-file or e-file.', q:'When a Rook pins a Queen to the King so moving it is illegal, it is called an…', a:'Absolute Pin', opts:['Relative Pin','Absolute Pin','Skewer','Discovered Check'], hint:'Because the King is behind, the move is strictly illegal.' },
    { pos:'You attack a high-value piece (Queen) with a Bishop; behind it sits a Rook.', q:'What is the reverse-pin tactic called?', a:'Skewer', opts:['Skewer','Intermezzo','Windmill','Fork'], hint:'The more valuable piece is in front and must move out of the way.' },
    { pos:'Every legal move your opponent makes worsens their position.', q:'What endgame concept is this?', a:'Zugzwang', opts:['Opposition','Zugzwang','Triangulation','Perpetual Check'], hint:'German for "compulsion to move".' },
    { pos:'Tricky Move · White: Kg1 Qh5 Rh1 Bc4 · Black: Kg8 Qe7 pawns g7 h7', q:'Find the tricky move: White wins immediately by exploiting the pinned g-pawn.', a:'Qh7+!', opts:['Qh7+!','Bxf7+','Qxh7+','Rh8+'], hint:'The queen sacrifices on h7 with check; the king cannot capture because the rook on h1 protects h7.' }
  ];

  const panel = document.createElement('div');
  panel.id = 'cpPanel';
  panel.innerHTML = `
    <h3><span>♟ Grandmaster Training Deck</span><button class="cpClose" id="cpClose">✕</button></h3>
    <div class="cpTabs">
      <button class="cpTab on" data-t="clock">⏱ Clock</button>
      <button class="cpTab" data-t="open">📖 Openings</button>
      <button class="cpTab" data-t="puz">🧩 Tactics</button>
      <button class="cpTab" data-t="tricky">🎯 Tricky Move</button>
      <button class="cpTab" data-t="notes">📝 Journal</button>
    </div>

    <div class="cpView on" data-v="clock">
      <div class="cpClocks">
        <div class="cpClk" id="cpClkW"><div style="font-size:10px;color:#9fc4a4">WHITE</div><strong id="cpTW">03:00</strong></div>
        <div class="cpClk" id="cpClkB"><div style="font-size:10px;color:#9fc4a4">BLACK</div><strong id="cpTB">03:00</strong></div>
      </div>
      <div class="cpRow">
        <button class="cpB on" id="cpStart">▶ Start / Switch</button>
        <button class="cpB" id="cpPause">⏸ Pause</button>
        <button class="cpB" id="cpReset">↺ Reset</button>
      </div>
      <div class="cpRow" id="cpPresets">
        <button class="cpB" data-m="1" data-i="0">Bullet 1+0</button>
        <button class="cpB on" data-m="3" data-i="2">Blitz 3+2</button>
        <button class="cpB" data-m="10" data-i="0">Rapid 10+0</button>
        <button class="cpB" data-m="30" data-i="0">Classical 30+0</button>
      </div>
      <div style="font-size:11px;color:#9ab8a0;margin-top:4px">Tip: Tap either clock face to pass the turn. Low-time beep under 15s.</div>
      <div class="cpRow" style="margin-top:10px">
        <span style="font-size:11px;color:#9fc4a4;align-self:center">Mood:</span>
        <button class="cpB" data-mood="none">Natural</button>
        <button class="cpB" data-mood="walnut">Walnut</button>
        <button class="cpB" data-mood="emerald">Emerald</button>
        <button class="cpB" data-mood="arctic">Arctic</button>
        <button class="cpB" data-mood="night">Night</button>
      </div>
    </div>

    <div class="cpView" data-v="open">
      <input id="cpOpenSearch" placeholder="Search opening or ECO (e.g. Sicilian, C60)...">
      <div id="cpOpenList" style="margin-top:8px"></div>
    </div>

    <div class="cpView" data-v="puz">
      <div style="font-size:12px;color:#b8f590;margin-bottom:6px">Tactics Streak: <strong id="cpStreak">0</strong> · Best: <strong id="cpBest">0</strong></div>
      <div class="cpCard" id="cpPuzBox"></div>
    </div>

    <div class="cpView" data-v="tricky">
      <div style="font-size:12px;color:#b8f590;margin-bottom:6px">Tricky Move · find the surprising winning move</div>
      <div class="cpCard" id="cpTrickyBox">
        <div style="font-size:11px;color:#9fc4a4;margin-bottom:5px">White to move · look for the forcing check</div>
        <div style="font-weight:700;margin-bottom:8px">Which move is the chess.com-style tricky move?</div>
        <div class="cpRow" style="flex-direction:column">
          <button class="cpB" data-tricky="Qh7+!">Qh7+!</button>
          <button class="cpB" data-tricky="Bxf7+">Bxf7+</button>
          <button class="cpB" data-tricky="Qxh7+">Qxh7+</button>
          <button class="cpB" data-tricky="Rh8+">Rh8+</button>
        </div>
        <div id="cpTrickyMsg" style="font-size:12px;margin-top:6px;min-height:18px"></div>
        <button class="cpB" id="cpTrickyReset" style="margin-top:6px">↺ New Tricky Move</button>
      </div>
    </div>

    <div class="cpView" data-v="notes">
      <textarea id="cpNoteTxt" rows="3" placeholder="Save PGN line, blunder check, or opening reminder..."></textarea>
      <div class="cpRow"><button class="cpB on" id="cpSaveNote">+ Save Entry</button></div>
      <div id="cpNoteList" style="margin-top:6px"></div>
    </div>
  `;
  document.body.appendChild(panel);

  function toggle(force){
    const open = force !== undefined ? force : !panel.classList.contains('open');
    panel.classList.toggle('open', open);
  }
  btn.onclick = () => toggle();
  panel.querySelector('#cpClose').onclick = () => toggle(false);
  document.addEventListener('keydown', e => {
    if((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'g'){
      e.preventDefault();
      toggle();
    }
  });

  // Tabs
  panel.querySelectorAll('.cpTab').forEach(t => t.onclick = () => {
    panel.querySelectorAll('.cpTab').forEach(x => x.classList.toggle('on', x === t));
    panel.querySelectorAll('.cpView').forEach(v => v.classList.toggle('on', v.dataset.v === t.dataset.t));
  });

  // --- Mood ---
  const MOODS = {
    none:'transparent',
    walnut:'rgba(120,72,30,.12)',
    emerald:'rgba(24,110,72,.12)',
    arctic:'rgba(90,170,255,.11)',
    night:'rgba(8,14,34,.24)'
  };
  panel.querySelectorAll('[data-mood]').forEach(b => b.onclick = () => {
    moodOverlay.style.background = MOODS[b.dataset.mood] || 'transparent';
    LS.set('mood', b.dataset.mood);
  });
  const savedMood = LS.get('mood', 'none');
  moodOverlay.style.background = MOODS[savedMood] || 'transparent';

  // --- Chess Clock ---
  let baseSec = 180, incSec = 2, wSec = 180, bSec = 180, turn = 'w', running = false, timer = null;
  function fmt(s){
    s = Math.max(0, Math.ceil(s));
    return `${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;
  }
  function beep(){
    try{
      const ac = new (window.AudioContext || window.webkitAudioContext)();
      const o = ac.createOscillator(), g = ac.createGain();
      o.frequency.value = 880; g.gain.value = 0.05;
      o.connect(g); g.connect(ac.destination);
      o.start(); o.stop(ac.currentTime + 0.06);
    }catch{}
  }
  function renderClock(){
    panel.querySelector('#cpTW').textContent = fmt(wSec);
    panel.querySelector('#cpTB').textContent = fmt(bSec);
    panel.querySelector('#cpClkW').classList.toggle('active', running && turn === 'w');
    panel.querySelector('#cpClkB').classList.toggle('active', running && turn === 'b');
    panel.querySelector('#cpClkW').classList.toggle('low', wSec <= 15);
    panel.querySelector('#cpClkB').classList.toggle('low', bSec <= 15);
  }
  function startTick(){
    clearInterval(timer);
    running = true;
    timer = setInterval(() => {
      if(turn === 'w'){ wSec -= 0.1; if(wSec <= 15 && Math.abs(wSec - Math.round(wSec)) < 0.06 && wSec > 0) beep(); if(wSec <= 0){ wSec = 0; running = false; clearInterval(timer); } }
      else { bSec -= 0.1; if(bSec <= 15 && Math.abs(bSec - Math.round(bSec)) < 0.06 && bSec > 0) beep(); if(bSec <= 0){ bSec = 0; running = false; clearInterval(timer); } }
      renderClock();
    }, 100);
    renderClock();
  }
  function switchTurn(){
    if(!running){ startTick(); return; }
    if(turn === 'w'){ wSec += incSec; turn = 'b'; }
    else { bSec += incSec; turn = 'w'; }
    renderClock();
  }
  panel.querySelector('#cpStart').onclick = switchTurn;
  panel.querySelector('#cpClkW').onclick = () => { if(!running){ turn='w'; startTick(); } else if(turn==='w') switchTurn(); };
  panel.querySelector('#cpClkB').onclick = () => { if(!running){ turn='b'; startTick(); } else if(turn==='b') switchTurn(); };
  panel.querySelector('#cpPause').onclick = () => { running = false; clearInterval(timer); renderClock(); };
  panel.querySelector('#cpReset').onclick = () => { running = false; clearInterval(timer); wSec = baseSec; bSec = baseSec; turn = 'w'; renderClock(); };
  panel.querySelectorAll('#cpPresets button').forEach(b => b.onclick = () => {
    panel.querySelectorAll('#cpPresets button').forEach(x => x.classList.toggle('on', x === b));
    baseSec = Number(b.dataset.m) * 60;
    incSec = Number(b.dataset.i);
    running = false; clearInterval(timer);
    wSec = baseSec; bSec = baseSec; turn = 'w';
    renderClock();
  });
  renderClock();

  // --- Openings ---
  function renderOpenings(q=''){
    const list = panel.querySelector('#cpOpenList');
    const ql = q.trim().toLowerCase();
    const filtered = OPENINGS.filter(o => !ql || o.name.toLowerCase().includes(ql) || o.eco.toLowerCase().includes(ql) || o.idea.toLowerCase().includes(ql));
    list.innerHTML = filtered.map(o => `
      <div class="cpCard">
        <div><span class="cpEco">${o.eco}</span><b>${o.name}</b></div>
        <div style="font:11px ui-monospace,monospace;color:#c7f5b5;margin:3px 0">${o.moves}</div>
        <div style="font-size:12px;color:#bdd4c1">${o.idea}</div>
      </div>
    `).join('') || '<div style="font-size:12px;color:#8aa88f">No matching openings.</div>';
  }
  renderOpenings();
  panel.querySelector('#cpOpenSearch').oninput = e => renderOpenings(e.target.value);

  // --- Tactics Trainer ---
  let streak = LS.get('streak', 0), best = LS.get('best', 0), pIdx = Math.floor(Math.random()*PUZZLES.length);
  function renderPuzzle(){
    panel.querySelector('#cpStreak').textContent = streak;
    panel.querySelector('#cpBest').textContent = best;
    const p = PUZZLES[pIdx];
    const box = panel.querySelector('#cpPuzBox');
    box.innerHTML = `
      <div style="font-size:11px;color:#9fc4a4;margin-bottom:5px">${p.pos}</div>
      <div style="font-weight:700;margin-bottom:8px">${p.q}</div>
      <div class="cpRow" style="flex-direction:column">
        ${p.opts.map(o => `<button class="cpB" data-o="${o}">${o}</button>`).join('')}
      </div>
      <div id="cpPuzMsg" style="font-size:12px;margin-top:6px;min-height:18px"></div>
      <div class="cpRow" style="margin-top:6px">
        <button class="cpB" id="cpHint">💡 Hint</button>
        <button class="cpB" id="cpNextPuz">Next →</button>
      </div>
    `;
    box.querySelector('#cpHint').onclick = () => { box.querySelector('#cpPuzMsg').textContent = 'Hint: ' + p.hint; };
    box.querySelector('#cpNextPuz').onclick = () => { pIdx = (pIdx + 1) % PUZZLES.length; renderPuzzle(); };
    box.querySelectorAll('[data-o]').forEach(b => b.onclick = () => {
      const msg = box.querySelector('#cpPuzMsg');
      if(b.dataset.o === p.a){
        streak++; if(streak > best){ best = streak; LS.set('best', best); }
        LS.set('streak', streak);
        msg.innerHTML = `<span style="color:#a5e67a;font-weight:700">✓ Correct! ${p.a}</span>`;
        b.classList.add('on');
      } else {
        streak = 0; LS.set('streak', 0);
        msg.innerHTML = `<span style="color:#ff9494">✗ Not quite — try again or tap Hint.</span>`;
      }
      panel.querySelector('#cpStreak').textContent = streak;
      panel.querySelector('#cpBest').textContent = best;
    });
  }
  renderPuzzle();

  // --- Tricky Move ---
  const trickyBox = panel.querySelector('#cpTrickyBox');
  trickyBox.querySelectorAll('[data-tricky]').forEach(b => b.onclick = () => {
    const msg = trickyBox.querySelector('#cpTrickyMsg');
    const correct = b.dataset.tricky === 'Qh7+!';
    msg.innerHTML = correct ? '<span style="color:#a5e67a;font-weight:700">✓ Correct! Qh7+! is the tricky sacrifice.</span>' : '<span style="color:#ff9494">✗ Not this move — look for the forcing queen sacrifice.</span>';
    if(correct) b.classList.add('on');
  });
  trickyBox.querySelector('#cpTrickyReset').onclick = () => { trickyBox.querySelector('#cpTrickyMsg').textContent = ''; trickyBox.querySelectorAll('[data-tricky]').forEach(b => b.classList.remove('on')); };

  // --- Journal ---
  let notes = LS.get('notes', []);
  function renderNotes(){
    const el = panel.querySelector('#cpNoteList');
    el.innerHTML = notes.length ? notes.map((n,i) => `
      <div class="cpCard" style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start">
        <span style="white-space:pre-wrap;font-size:12px">${n.replace(/</g,'&lt;')}</span>
        <button class="cpB" data-del="${i}" style="padding:2px 6px">✕</button>
      </div>
    `).join('') : '<div style="font-size:11px;color:#8aa88f">No saved game notes yet.</div>';
    el.querySelectorAll('[data-del]').forEach(b => b.onclick = () => {
      notes.splice(Number(b.dataset.del), 1);
      LS.set('notes', notes);
      renderNotes();
    });
  }
  renderNotes();
  panel.querySelector('#cpSaveNote').onclick = () => {
    const ta = panel.querySelector('#cpNoteTxt');
    const v = ta.value.trim();
    if(!v) return;
    notes.unshift(v);
    if(notes.length > 30) notes.pop();
    LS.set('notes', notes);
    ta.value = '';
    renderNotes();
  };
})();
