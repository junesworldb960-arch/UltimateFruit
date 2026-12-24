import {
  ACHIEVEMENTS,
  DEFAULT_CONFIG,
  DEFAULT_SAVE,
  DIFFICULTIES,
  ENEMIES,
  SECTORS,
  WEAPONS, OWNER_WEAPONS, ALL_WEAPONS, RUN_LENGTHS, MILESTONES, fieldPay, settleCredits,
  MAX_WAVES,
  UPGRADES,
  formatTime,
  getSaveKey,
  loadSave,
  readStore,
  writeStore,
} from "./data.js";
import { GameEngine } from "./engine.js";

const root = document.getElementById("app");
const esc = (v) =>
  String(v ?? "").replace(/[&<>"']/g, (s) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[s],
  );

function loadoutKey() {
  return window.NexusAccount?.scope
    ? window.NexusAccount.scope("orbit.deadsignal.loadout.v1")
    : "dead-signal-loadout";
}

function readConfig(save) {
  try {
    const raw =
      readStore(loadoutKey()) ||
      (window.NexusAccount?.identity?.id === "guest"
        ? readStore("dead-signal-loadout")
        : null);
    const c = JSON.parse(raw || "null");
    if (
      c &&
      save.unlockedWeapons.includes(c.weapon) &&
      SECTORS.some((s) => s.id === c.sector) &&
      DIFFICULTIES.some((d) => d.id === c.difficulty)
    ) {
      return {...DEFAULT_CONFIG,...c,runLength:RUN_LENGTHS.includes(c.runLength)?c.runLength:20,sandbox:false};
    }
  } catch {
    /* Optional persistence */
  }
  return { ...DEFAULT_CONFIG };
}

let save = loadSave();
let config = readConfig(save);
const ownerRequest=new URLSearchParams(location.search).get('ownerWeapon');
let ownerVerified=false, deploying=false;
const ownerWeapon=OWNER_WEAPONS.find(w=>w.id===ownerRequest);
function visibleWeapons(){return ownerVerified?OWNER_WEAPONS:WEAPONS}
async function verifyOwner(){try{const account=window.NexusAccount;if(account?.identity?.kind!=='cloud')return false;const id=account.identity.id;const result=await account.api('owner/access','GET',undefined,true);return !!result.owner&&account.identity.id===id&&account.identity.kind==='cloud'}catch{return false}}
let page = getPage();
let modal = null;
let engine = null;
let gameResult = null;
let toastMsg = "";
let toastTimer = 0;
let unlockedSet = new Set(ACHIEVEMENTS.filter((a) => a.check(save)).map((a) => a.id));

function getPage() {
  const h = window.location.hash.slice(1);
  return ["play", "armory", "field-guide", "records"].includes(h) ? h : "play";
}

function persistSave() {
  writeStore(getSaveKey(), JSON.stringify(save));
  const newly = ACHIEVEMENTS.filter(
    (a) => a.check(save) && !unlockedSet.has(a.id),
  );
  if (newly.length) {
    showToast(
      `ACHIEVEMENT UNLOCKED: ${newly[0].name}${newly.length > 1 ? ` +${newly.length - 1}` : ""}`,
    );
  }
  unlockedSet = new Set(ACHIEVEMENTS.filter((a) => a.check(save)).map((a) => a.id));
}

function persistConfig() {
  if(!config.sandbox)writeStore(loadoutKey(), JSON.stringify(config));
}

function showToast(msg) {
  toastMsg = msg;
  clearTimeout(toastTimer);
  renderToast();
  toastTimer = window.setTimeout(() => {
    toastMsg = "";
    renderToast();
  }, 3600);
}

function renderToast() {
  const old = document.querySelector(".toast");
  if (old) old.remove();
  if (!toastMsg) return;
  const el = document.createElement("div");
  el.className = "toast";
  el.setAttribute("role", "status");
  el.textContent = toastMsg;
  document.body.appendChild(el);
}

function navigate(next) {
  page = next;
  window.location.hash = next;
  render();
  window.scrollTo({ top: 0, behavior: "instant" });
}

function weaponById(id) {
  return ALL_WEAPONS.find((w) => w.id === id) || WEAPONS[0];
}
function sectorById(id) {
  return SECTORS.find((s) => s.id === id) || SECTORS[0];
}
function diffById(id) {
  return DIFFICULTIES.find((d) => d.id === id) || DIFFICULTIES[0];
}

function onRunEnd(record) {
  record.credits=0;
  const ownerRun=record.sandbox||weaponById(record.weapon).ownerOnly;
  if(ownerRun){
    save=loadSave();
    const pay=fieldPay(record,save.fieldLedger,ownerVerified);
    record.credits=pay.credits;
    record.rewardNote=pay.reason+" Owner run · unranked, no XP.";
    if(pay.credits){save={...save,credits:save.credits+pay.credits,fieldLedger:pay.book};persistSave()}
    gameResult=record;return;
  }
  // Refresh the persisted profile before crediting; the milestone ledger is independent of the 100-record display limit.
  save=loadSave();
  if (!save.records.some(r=>r.id===record.id)) {
    const reward=settleCredits(record,save.claimedMilestones);
    const pay=fieldPay(record,save.fieldLedger);
    record.credits=reward.credits+pay.credits;
    save.fieldLedger=pay.book;
    record.rewardNote=pay.reason+(reward.credits?" First clear +"+reward.credits+" CR.":"");
    save={...save,claimedMilestones:reward.claimed,credits:save.credits+record.credits,totalKills:save.totalKills+record.kills,totalTime:save.totalTime+record.time,totalRuns:save.totalRuns+1,victories:save.victories+(record.victory?1:0),bestWave:Math.max(save.bestWave,record.clearedWaves||0),bestScore:record.abandoned?save.bestScore:Math.max(save.bestScore,record.score),records:[record,...save.records].slice(0,100)};
    persistSave();
    try {
      if(!record.abandoned&&record.clearedWaves>=3&&record.kills>=12)window.NexusAccount?.best?.("deadsignal_run",Math.max(1,Math.min(100000000,Math.round(record.score))));
      if(reward.credits>0)window.NexusAccount?.awardXP?.(Math.min(300,Math.ceil(reward.credits/20)),"Dead Signal first-clear milestones");
    }catch{}
  }
  gameResult=record;
}
function unlockOrEquip(id) {
  const w=ALL_WEAPONS.find(w=>w.id===id);
  if(!w)return;
  if(w.ownerOnly){if(!ownerVerified)return;config={...config,weapon:id,sandbox:true};render();return}
  if(ownerVerified)return;
  save=loadSave();
  if(save.unlockedWeapons.includes(id)){config={...config,weapon:id};persistConfig();render();return}
  if((w.minWave||0)>save.bestWave){showToast("CLEAR WAVE "+w.minWave+" FIRST.");return}
  if(save.credits<w.cost){showToast("NEED "+(w.cost-save.credits)+" MORE FIELD CREDITS.");return}
  save={...save,credits:save.credits-w.cost,unlockedWeapons:[...save.unlockedWeapons,id]};
  config={...config,weapon:id};persistSave();persistConfig();showToast(w.name+" UNLOCKED & EQUIPPED.");render();
}

function exportSave() {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(save, null, 2)], { type: "application/json" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = "dead-signal-field-records.json";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  showToast("FIELD RECORDS EXPORTED.");
}

async function startRun() {
  if(deploying)return;
  if(config.sandbox||weaponById(config.weapon).ownerOnly){deploying=true;const ok=await verifyOwner();deploying=false;if(!ok){ownerVerified=false;config=readConfig(loadSave());showToast('Owner verification required.');exitRun();return;}config.sandbox=true;}
  else {save=loadSave();if(!save.unlockedWeapons.includes(config.weapon))return;}
  modal = null;
  gameResult = null;
  if (engine) {
    engine.destroy();
    engine = null;
  }
  renderGame();
}

function exitRun() {
  if (engine) {
    engine.destroy();
    engine = null;
  }
  gameResult = null;
  render();
}

function renderOrbitStrip() {
  const playerName = window.NexusAccount?.identity?.name || "Guest";
  return `
    <div class="orbit-strip">
      <div class="orbit-strip-links">
        <a href="../../index.html">← Orbit library</a>
        <a href="../../missions.html">Missions</a>
        <button type="button" data-action="orbit-profile">Player profile</button>
      </div>
      <span>Playing as ${esc(playerName)} · Scoped save</span>
    </div>
  `;
}

function renderHeader() {
  const tabs = [
    ["play", "01 PLAY"],
    ["armory", "02 ARMORY"],
    ["field-guide", "03 FIELD GUIDE"],
    ["records", "04 RECORDS"],
  ];
  return `
    <header class="site-header">
      <a href="#play" class="brand" data-nav="play">
        <img src="./favicon.svg" alt="" />
        <span>DEAD SIGNAL<span class="brand-dot">.</span></span>
      </a>
      <nav class="nav" aria-label="Main navigation">
        ${tabs
          .map(
            ([id, label]) =>
              `<button type="button" class="${page === id ? "active" : ""}" data-nav="${id}">${label}</button>`,
          )
          .join("")}
      </nav>
      <div class="header-actions">
        <span class="credits-pill">${save.credits.toLocaleString()} CR</span>
        <button type="button" class="icon-btn" data-action="toggle-sound" aria-label="Toggle sound">${save.settings.sound ? "SFX ON" : "MUTED"}</button>
        <button type="button" class="icon-btn" data-modal="settings">SETTINGS</button>
      </div>
    </header>
  `;
}

function renderHome() {
  const w = weaponById(config.weapon);
  const s = sectorById(config.sector);
  const d = diffById(config.difficulty);
  return `
    <section class="hero">
      <div>
        <div class="eyebrow">SCI-FI SURVIVAL ROGUELITE // LIVE BUILD</div>
        <h1>DEAD SIGNAL<span class="brand-dot">.</span></h1>
        <p>Survive up to ${MAX_WAVES} escalating waves across ${SECTORS.length} hostile sectors. Choose a 10-wave strike, 20-wave operation or 40-wave siege. Earn field pay after 30 seconds and 10 kills, plus first-clear bonuses.</p>
        <div class="btn-row">
          <button type="button" class="btn-primary" data-modal="loadout">DEPLOY →</button>
          <button type="button" class="btn-secondary" data-nav="armory">ARMORY</button>
          <button type="button" class="btn-secondary" data-modal="howto">CONTROLS</button>
        </div>
      </div>
      <div class="hero-card">${ownerVerified?`<p class="ds-sandbox">OWNER MODE · field credits enabled · unranked</p>`:""}
        <h3>CURRENT LOADOUT</h3>
        <div class="kv-grid">
          <div class="kv-row"><span>WEAPON</span><strong>${esc(w.name)} (${esc(w.designation)})</strong></div>
          <div class="kv-row"><span>SECTOR</span><strong>${esc(s.number)} · ${esc(s.name)}</strong></div>
          <div class="kv-row"><span>DIFFICULTY</span><strong>${esc(d.name)} (${d.reward}×)</strong></div>
          <div class="kv-row"><span>MISSION LENGTH</span><strong>${config.runLength} waves</strong></div><div class="kv-row"><span>BEST WAVE</span><strong>${save.bestWave} / ${MAX_WAVES}</strong></div>
          <div class="kv-row"><span>BEST SCORE</span><strong>${save.bestScore.toLocaleString()}</strong></div>
        </div>
      </div>
    </section>

    <div class="section-head">
      <h2>Sectors</h2>
      <p>Select your drop zone. First-clear milestone rewards are shared across mission lengths; repeat clears still earn capped field pay.</p>
    </div>
    <div class="card-grid sector-grid">
      ${SECTORS.map(
        (sec) => `
        <article class="panel ${config.sector === sec.id ? "selected" : ""}">
          <div class="panel-top">
            <span class="tag">SECTOR ${esc(sec.number)}</span>
            <span class="tag" style="color:${esc(sec.color)}">${config.sector === sec.id ? "ACTIVE" : "AVAILABLE"}</span>
          </div>
          <h3>${esc(sec.name)}</h3>
          <p>${esc(sec.description)}</p><p class="ds-policy">${MILESTONES.filter(n=>save.claimedMilestones?.[sec.id+":"+config.difficulty+":"+n]).length}/${MILESTONES.length} milestones · ${esc(d.name)}</p>
          <div class="btn-row">
            <button type="button" class="btn-secondary" data-sector="${esc(sec.id)}">${config.sector === sec.id ? "SELECTED" : "SELECT"}</button>
          </div>
        </article>
      `,
      ).join("")}
    </div>
  `;
}

function renderArmory() {
  return `
    <div class="section-head">
      <h2>Armory</h2>
      <p>${ownerVerified?"6 owner-only weapons · unranked test range":`${save.unlockedWeapons.length} / ${WEAPONS.length} weapons unlocked · ${save.credits.toLocaleString()} CR available`}</p><p>Exotic, Mythic and Transcendent weapons require both a cleared wave milestone and credits.</p><label for="armorySearch">Search weapon catalog</label><input id="armorySearch" type="search" placeholder="Weapon name, type, unlocked…" style="width:min(100%,350px)"><p id="armoryCount" role="status" style="margin:0"></p>
    </div>
    <div class="card-grid">
      ${visibleWeapons().map((w) => {
        const unlocked = w.ownerOnly ? ownerVerified : save.unlockedWeapons.includes(w.id);
        const equipped = config.weapon === w.id;
        return `
          <article data-armory="${esc([w.name,w.type,w.designation,w.description,unlocked?"unlocked":"locked",equipped?"equipped":""].join(" ").toLowerCase())}" class="panel ${equipped ? "selected" : ""}">
            <div class="panel-top">
              <span class="tag">${esc(w.designation)} · ${esc(w.type)}</span>
              <span class="tag" style="color:${esc(w.color)}">${equipped ? "EQUIPPED" : unlocked ? "UNLOCKED" : `${w.cost} CR${w.minWave?" · W"+w.minWave:""}`}</span>
            </div>
            <h3>${esc(w.name)}</h3>
            <p>${esc(w.description)}</p><p class="ds-policy">${w.damage.toLocaleString()} DMG × ${w.pellets} · ${Math.round(w.damage*w.pellets/w.interval).toLocaleString()} base DPS${w.minWave?" · requires wave "+w.minWave:""}</p>
            <div class="stat-bars">
              <div class="stat-bar"><span>POWER</span><div class="bar-track"><div class="bar-fill" style="width:${w.stats[0]}%;background:${esc(w.color)}"></div></div></div>
              <div class="stat-bar"><span>ROF</span><div class="bar-track"><div class="bar-fill" style="width:${w.stats[1]}%;background:${esc(w.color)}"></div></div></div>
              <div class="stat-bar"><span>RANGE</span><div class="bar-track"><div class="bar-fill" style="width:${w.stats[2]}%;background:${esc(w.color)}"></div></div></div>
            </div>
            <div class="btn-row">
              <button type="button" class="${equipped ? "btn-secondary" : "btn-primary"}" data-weapon-action="${esc(w.id)}">
                ${equipped ? "EQUIPPED" : unlocked ? "EQUIP" : `UNLOCK (${w.cost} CR)`}
              </button>
            </div>
          </article>
        `;
      }).join("")}
    </div>
  `;
}

function renderGuide() {
  return `
    <div class="section-head">
      <h2>Field Guide</h2>
      <p>${ENEMIES.length} hostile archetypes across waves 1–${MAX_WAVES}. Boss contact every fifth wave.</p>
    </div>
    <div class="card-grid">
      ${ENEMIES.map(
        (e) => `
        <article class="panel">
          <div class="panel-top">
            <span class="tag">${esc(e.label)}</span>
            <span class="tag" style="color:${esc(e.color)}">THREAT ${"★".repeat(e.threat)}</span>
          </div>
          <h3>${esc(e.name)}</h3>
          <p>${esc(e.description)}</p>
          <p style="color:${esc(e.color)};font-family:var(--mono);font-size:11px">TIP: ${esc(e.tip)}</p>
        </article>
      `,
      ).join("")}
    </div>
    <div class="section-head"><h2>Special ability & upgrade catalog</h2><p>Collect energy to earn upgrade choices. Dash, pulse and regeneration start at level 1 and gain power through their upgrade paths.</p></div>
    <div class="card-grid">${UPGRADES.map(u=>`<article class="panel"><div class="panel-top"><span class="tag">${esc(u.category)}</span><span class="tag">${esc(u.rarity.toUpperCase())}</span></div><h3>${esc(u.name)}</h3><p>${esc(u.description)}</p><div class="kv-row"><span>MAX UPGRADE LEVEL</span><strong>${u.max}</strong></div></article>`).join("")}</div>
  `;
}

function renderRecords() {
  return `
    <div class="section-head">
      <h2>Records &amp; Achievements</h2>
      <div class="btn-row">
        <button type="button" class="btn-secondary" data-action="export">EXPORT JSON</button>
      </div>
    </div>
    <div class="stats-row">
      <div class="stat-box"><span>TOTAL RUNS</span><b>${save.totalRuns}</b></div>
      <div class="stat-box"><span>VICTORIES</span><b>${save.victories}</b></div>
      <div class="stat-box"><span>TOTAL KILLS</span><b>${save.totalKills.toLocaleString()}</b></div>
      <div class="stat-box"><span>BEST WAVE</span><b>${save.bestWave}</b></div>
      <div class="stat-box"><span>BEST SCORE</span><b>${save.bestScore.toLocaleString()}</b></div>
      <div class="stat-box"><span>TIME IN FIELD</span><b>${formatTime(save.totalTime)}</b></div>
    </div>

    <div class="section-head">
      <h2>Achievements</h2>
      <p>${unlockedSet.size} / ${ACHIEVEMENTS.length} unlocked</p>
    </div>
    <div class="card-grid">
      ${ACHIEVEMENTS.map((a) => {
        const done = unlockedSet.has(a.id);
        return `
          <article class="panel ${done ? "selected" : ""}">
            <div class="panel-top">
              <span class="tag">${done ? "UNLOCKED" : "LOCKED"}</span>
            </div>
            <h3>${esc(a.name)}</h3>
            <p>${esc(a.description)}</p>
          </article>
        `;
      }).join("")}
    </div>

    <div class="section-head"><h2>Campaign ledger</h2><p>${Object.keys(save.claimedMilestones||{}).length} / ${SECTORS.length*DIFFICULTIES.length*MILESTONES.length} first-clear milestones secured. Progress is retained even after old runs roll out of history.</p></div><div class="table-wrap"><table><thead><tr><th>Sector</th>${DIFFICULTIES.map(d=>`<th>${esc(d.name)}</th>`).join("")}</tr></thead><tbody>${SECTORS.map(s=>`<tr><th>${esc(s.name)}</th>${DIFFICULTIES.map(d=>`<td>${MILESTONES.filter(n=>save.claimedMilestones?.[s.id+":"+d.id+":"+n]).length}/${MILESTONES.length}</td>`).join("")}</tr>`).join("")}</tbody></table></div><div class="section-head">
      <h2>Recent Runs</h2>
      <p>Showing last ${save.records.length} stored runs.</p>
    </div>
    <div class="table-wrap">
      <table>
        <thead>
          <tr><th>Result</th><th>Sector</th><th>Weapon</th><th>Difficulty</th><th>Wave</th><th>Kills</th><th>Score</th><th>Credits</th><th>Time</th></tr>
        </thead>
        <tbody>
          ${
            save.records.length
              ? save.records
                  .map(
                    (r) => `
                <tr>
                  <td style="color:${r.victory ? "var(--accent)" : "var(--danger)"}">${r.abandoned?"ABANDONED":r.victory ? "VICTORY" : "KIA"}</td>
                  <td>${esc(sectorById(r.sector).name)}</td>
                  <td>${esc(weaponById(r.weapon).name)}</td>
                  <td>${esc(diffById(r.difficulty).name)}</td>
                  <td>${r.clearedWaves??r.wave}${r.maxWaves?"/"+r.maxWaves:""}</td>
                  <td>${r.kills}</td>
                  <td>${r.score.toLocaleString()}</td>
                  <td>+${r.credits}</td>
                  <td>${formatTime(r.time)}</td>
                </tr>`,
                  )
                  .join("")
              : `<tr><td colspan="9" style="color:var(--muted)">No runs logged yet. Deploy to start tracking.</td></tr>`
          }
        </tbody>
      </table>
    </div>
  `;
}

function renderModal() {
  if (!modal) return "";
  if (modal === "loadout") {
    return `
      <div class="modal-backdrop" data-close-backdrop>
        <div class="modal" role="dialog" aria-modal="true" aria-label="Deploy Loadout">
          <div class="modal-head">
            <h2>Deploy Loadout</h2>
            <button type="button" class="icon-btn" data-action="close-modal">ESC</button>
          </div>
          ${ownerVerified?`<div class="eyebrow">OWNER POWERS · STACK ANY COMBINATION</div><div class="option-row">${Object.entries({shield:"Invincible",turbo:"Fast abilities",magnet:"Arena magnet",nova:"Map-wide pulse",revive:"Second life",rapid:"Double fire rate"}).map(([id,name])=>`<button class="option-btn ${config[id]?"active":""}" aria-pressed="${!!config[id]}" data-power="${id}">${name} · ${config[id]?"ON":"OFF"}</button>`).join("")}</div><p>30 seconds + 10 kills unlock field pay. Up to 6,000 CR per UTC day. Abandoning forfeits rewards.</p>`:""}
          <div class="eyebrow">WEAPON</div>
          <div class="option-row">
            ${visibleWeapons().map((w) => {
              const unlocked = w.ownerOnly ? ownerVerified : save.unlockedWeapons.includes(w.id);
              return `<button type="button" class="option-btn ${config.weapon === w.id ? "active" : ""}" data-pick-weapon="${esc(w.id)}" ${unlocked ? "" : "disabled"}>
                <strong>${esc(w.name)}</strong>
                <small>${unlocked ? esc(w.type) : `Locked · ${w.cost} CR`}</small>
              </button>`;
            }).join("")}
          </div>
          <div class="eyebrow">MISSION LENGTH</div><div class="option-row">${RUN_LENGTHS.map(n=>`<button type="button" class="option-btn ${config.runLength===n?"active":""}" data-pick-length="${n}"><strong>${n} WAVES</strong><small>${n===10?"Strike":n===20?"Operation":"Siege"}</small></button>`).join("")}</div><p class="ds-policy">First-clear credits: waves ${MILESTONES.join(", ")}. No abandon payout. Minimum combat and time required. ${config.sandbox?"Owner field pay only · no XP or rankings.":""}</p><div class="eyebrow">SECTOR</div>
          <div class="option-row">
            ${SECTORS.map(
              (s) => `<button type="button" class="option-btn ${config.sector === s.id ? "active" : ""}" data-pick-sector="${esc(s.id)}">
                <strong>${esc(s.number)} · ${esc(s.name)}</strong>
                <small>${esc(s.subtitle)}</small>
              </button>`,
            ).join("")}
          </div>
          <div class="eyebrow">DIFFICULTY</div>
          <div class="option-row">
            ${DIFFICULTIES.map(
              (d) => `<button type="button" class="option-btn ${config.difficulty === d.id ? "active" : ""}" data-pick-diff="${esc(d.id)}">
                <strong>${esc(d.name)}</strong>
                <small>${d.reward}× rewards</small>
              </button>`,
            ).join("")}
          </div>
          <div class="btn-row" style="justify-content:flex-end;margin-top:18px">
            <button type="button" class="btn-secondary" data-action="close-modal">CANCEL</button>
            <button type="button" class="btn-primary" data-action="start-run">DROP IN →</button>
          </div>
        </div>
      </div>
    `;
  }
  if (modal === "howto") {
    return `
      <div class="modal-backdrop" data-close-backdrop>
        <div class="modal" role="dialog" aria-modal="true" aria-label="Controls">
          <div class="modal-head">
            <h2>Controls</h2>
            <button type="button" class="icon-btn" data-action="close-modal">ESC</button>
          </div>
          <div class="table-wrap">
            <table>
              <tbody>
                <tr><td>Move</td><td><strong>WASD</strong> or <strong>Arrow keys</strong> (touch joystick on mobile)</td></tr>
                <tr><td>Fire</td><td>Click to fire; hold left mouse for continuous fire. Touch devices aim and fire automatically.</td></tr>
                <tr><td>Manual aim</td><td>Point the cursor at your target.</td></tr>
                <tr><td>Blink dash</td><td><strong>Space</strong> or right mouse button</td></tr>
                <tr><td>Shock pulse</td><td><strong>E</strong> or <strong>Q</strong></td></tr>
                <tr><td>Regeneration</td><td><strong>R</strong> — restore health over four seconds, then recharge.</td></tr><tr><td>Pause</td><td><strong>Escape</strong> or <strong>P</strong></td></tr>
                <tr><td>Select upgrade</td><td><strong>1</strong>, <strong>2</strong>, or <strong>3</strong></td></tr>
              </tbody>
            </table>
          </div>
          <div class="btn-row" style="justify-content:flex-end;margin-top:16px">
            <button type="button" class="btn-primary" data-modal="loadout">READY TO DEPLOY →</button>
          </div>
        </div>
      </div>
    `;
  }
  if (modal === "settings") {
    const st = save.settings;
    return `
      <div class="modal-backdrop" data-close-backdrop>
        <div class="modal" role="dialog" aria-modal="true" aria-label="Settings">
          <div class="modal-head">
            <h2>Settings</h2>
            <button type="button" class="icon-btn" data-action="close-modal">ESC</button>
          </div>
          <div class="setting-row"><span>Sound effects</span><input type="checkbox" data-setting="sound" ${st.sound ? "checked" : ""} /></div>
          <div class="setting-row"><span>Master volume (${Math.round(st.volume * 100)}%)</span><input type="range" min="0" max="1" step="0.05" data-setting="volume" value="${st.volume}" /></div>
          <div class="setting-row"><label for="visibilitySetting">Arena visibility <strong data-visibility-label>${Math.round(st.visibility * 100)}%</strong></label><input id="visibilitySetting" type="range" min="0" max="1" step="0.05" data-setting="visibility" value="${st.visibility}" /></div>
          <p style="color:var(--muted);font-size:13px">Raise visibility to brighten floors, walls and edges and reduce darkness. You can also adjust it while paused.</p>
          <div class="setting-row"><span>Screen shake</span><input type="checkbox" data-setting="screenShake" ${st.screenShake ? "checked" : ""} /></div>
          <div class="setting-row"><span>Full particles</span><input type="checkbox" data-setting="particles" ${st.particles ? "checked" : ""} /></div>
          <div class="setting-row"><span>Damage numbers</span><input type="checkbox" data-setting="damageNumbers" ${st.damageNumbers ? "checked" : ""} /></div>
          <div class="btn-row" style="justify-content:space-between;margin-top:18px">
            <button type="button" class="btn-danger" data-action="reset-save">RESET PROGRESS</button>
            <button type="button" class="btn-primary" data-action="close-modal">DONE</button>
          </div>
        </div>
      </div>
    `;
  }
  return "";
}

function render() {
  let content = "";
  if (page === "play") content = renderHome();
  else if (page === "armory") content = renderArmory();
  else if (page === "field-guide") content = renderGuide();
  else content = renderRecords();

  root.innerHTML = `
    ${renderOrbitStrip()}
    ${renderHeader()}
    <main>${content}</main>
    ${renderModal()}
  `;
  renderToast();
}

function renderGame() {
  root.innerHTML = `
    <div class="game-shell" id="gameShell">
      <canvas class="game-canvas" id="gameCanvas"></canvas>
      <div class="hud-top">
        <div class="hud-card">
          <div class="hud-mono" id="hudHpLabel">HP 100 / 100</div>
          <div class="hud-meter"><i id="hudHpBar" style="width:100%;background:#bae2a3"></i></div>
          <div class="hud-mono" style="margin-top:5px" id="hudXpLabel">LVL 1 · XP 0 / 14</div>
          <div class="hud-meter"><i id="hudXpBar" style="width:0%;background:#d5f478"></i></div>
        </div>
        <div class="hud-center">
          <div class="hud-wave" id="hudWave">WAVE 01</div>
          <div class="hud-mono" id="hudMeta">00:00 · 0 KILLS · 0 PTS</div>
          <div class="boss-bar" id="bossBar" hidden>
            <strong id="bossName">THE WARDEN</strong>
            <div class="hud-meter" style="width:100%"><i id="bossFill" style="width:100%;background:#f07865"></i></div>
          </div>
        </div>
        <div class="hud-card" style="display:flex;gap:8px">
          <button type="button" class="icon-btn" id="btnPause">PAUSE</button>
          <button type="button" class="icon-btn" id="btnArenaLight" aria-label="Adjust arena visibility">LIGHT ${Math.round(save.settings.visibility*100)}%</button>
        </div>
      </div>
      <div class="announcement" id="hudAnnounce" hidden></div>
      <div class="hud-bottom">
        <div class="joystick" id="joystick"><div class="joystick-knob" id="joystickKnob"></div></div>
        <div class="ability-row">
          <button type="button" class="ability-btn ready" id="btnDash"><b>DASH</b><span id="dashMeta">SPACE · READY</span></button>
          <button type="button" class="ability-btn ready" id="btnPulse"><b>PULSE</b><span id="pulseMeta">E · READY</span></button><button type="button" class="ability-btn ready" id="btnRegen"><b>REGEN</b><span id="regenMeta">R · READY</span></button>
        </div>
      </div>
      <div class="overlay-panel" id="gameOverlay" hidden></div>
    </div>
  `;

  const canvas = document.getElementById("gameCanvas");
  const hpLabel = document.getElementById("hudHpLabel");
  const hpBar = document.getElementById("hudHpBar");
  const xpLabel = document.getElementById("hudXpLabel");
  const xpBar = document.getElementById("hudXpBar");
  const waveEl = document.getElementById("hudWave");
  const metaEl = document.getElementById("hudMeta");
  const bossBar = document.getElementById("bossBar");
  const bossName = document.getElementById("bossName");
  const bossFill = document.getElementById("bossFill");
  const annEl = document.getElementById("hudAnnounce");
  const btnDash = document.getElementById("btnDash");
  const dashMeta = document.getElementById("dashMeta");
  const btnPulse = document.getElementById("btnPulse");
  const pulseMeta = document.getElementById("pulseMeta");
  const btnRegen=document.getElementById("btnRegen"),regenMeta=document.getElementById("regenMeta");
  const overlay = document.getElementById("gameOverlay");

  let lastStatus = "";
  let lastChoiceKey = "";

  const updateHud = (snap) => {
    hpLabel.textContent = `${config.sandbox&&config.shield?"INVINCIBLE · ":""}HP ${Math.ceil(snap.hp)} / ${Math.ceil(snap.maxHp)}`;
    hpBar.style.width = `${Math.max(0, Math.min(100, (snap.hp / snap.maxHp) * 100))}%`;
    xpLabel.textContent = `LVL ${snap.level} · XP ${Math.floor(snap.xp)} / ${snap.xpNeed}`;
    xpBar.style.width = `${Math.max(0, Math.min(100, (snap.xp / snap.xpNeed) * 100))}%`;
    waveEl.textContent = `WAVE ${String(snap.wave).padStart(2, "0")} / ${snap.maxWaves}`;
    metaEl.textContent = `${formatTime(snap.time)} · ${snap.kills} KILLS · ${snap.score.toLocaleString()} PTS`;
    if (snap.boss) {
      bossBar.hidden = false;
      bossName.textContent = snap.boss.name;
      bossFill.style.width = `${Math.max(0, Math.min(100, (snap.boss.hp / snap.boss.maxHp) * 100))}%`;
    } else {
      bossBar.hidden = true;
    }
    if (snap.announcement) {
      annEl.hidden = false;
      annEl.textContent = snap.announcement;
    } else {
      annEl.hidden = true;
    }
    btnDash.classList.toggle("ready", snap.dash <= 0);
    dashMeta.textContent = `Lv ${1+(snap.upgrades.dash||0)} · ${snap.dash<=0?"SPACE":snap.dash.toFixed(1)+"s"}`;
    btnPulse.classList.toggle("ready", snap.nova <= 0);
    pulseMeta.textContent = `Lv ${1+(snap.upgrades.shockwave||0)} · ${snap.nova<=0?"E":snap.nova.toFixed(1)+"s"}`;
    btnRegen.classList.toggle("ready",snap.regen<=0);regenMeta.textContent=`Lv ${1+(snap.upgrades.regen||0)} · ${snap.regenTime>0?"HEALING":snap.regen<=0?"R":snap.regen.toFixed(1)+"s"}`;

    const choiceKey = snap.choices.map((c) => c.id).join(",");
    if (snap.status !== lastStatus || choiceKey !== lastChoiceKey) {
      lastStatus = snap.status;
      lastChoiceKey = choiceKey;
      if (snap.status === "running") {
        overlay.hidden = true;
        overlay.innerHTML = "";
      } else if (snap.status === "paused") {
        overlay.hidden = false;
        overlay.innerHTML = `
          <div class="overlay-box">
            <h2>Paused</h2>
            <p style="color:var(--muted)">Wave ${snap.wave} · ${snap.kills} kills · ${snap.score.toLocaleString()} pts</p>
            <div class="setting-row"><label for="pausedVisibility">Arena visibility <strong data-visibility-label>${Math.round(save.settings.visibility*100)}%</strong></label><input type="range" id="pausedVisibility" min="0" max="1" step="0.05" data-setting="visibility" value="${save.settings.visibility}"></div>
            <div class="btn-row" style="margin-top:16px">
              <button type="button" class="btn-primary" id="ovResume">RESUME</button>
              <button type="button" class="btn-danger" id="ovQuit">ABANDON · NO REWARD</button>
            </div>
          </div>`;
        document.getElementById("ovResume").onclick = () => engine?.resume();
        document.getElementById("ovQuit").onclick = () => engine?.abandon();
      } else if (snap.status === "upgrade") {
        overlay.hidden = false;
        overlay.innerHTML = `
          <div class="overlay-box">
            <div class="eyebrow">LEVEL ${snap.level} // SELECT UPGRADE (1–3)</div>
            <h2>Evolve Your Build</h2>
            <div class="upgrade-grid">
              ${snap.choices
                .map(
                  (u, idx) => `
                <button type="button" class="upgrade-card ${esc(u.rarity)}" data-upg="${esc(u.id)}">
                  <span class="tag">${idx + 1} · ${esc(u.rarity)}</span>
                  <h3>${esc(u.name)}</h3>
                  <p>${esc(u.description)}</p>
                </button>`,
                )
                .join("")}
            </div>
          </div>`;
        overlay.querySelectorAll("[data-upg]").forEach((btn) => {
          btn.onclick = () => engine?.selectUpgrade(btn.dataset.upg);
        });
      } else if (snap.status === "gameover" || snap.status === "victory") {
        const rec = gameResult || {
          score: snap.score,
          credits: 0,
          wave: snap.wave,
          kills: snap.kills,
          time: snap.time,
          victory: snap.status === "victory",
        };
        overlay.hidden = false;
        overlay.innerHTML = `
          <div class="overlay-box">
            <div class="eyebrow" style="color:${rec.victory ? "var(--accent)" : "var(--danger)"}">${rec.victory ? "EXTRACTION COMPLETE" : "SIGNAL LOST"}</div>
            <h2>${rec.victory ? "Victory" : "Run Over"}</h2><p>${esc(rec.rewardNote||"")}</p>
            <div class="stats-row" style="margin-top:16px">
              <div class="stat-box"><span>SCORE</span><b>${rec.score.toLocaleString()}</b></div>
              <div class="stat-box"><span>CREDITS</span><b>+${rec.credits}</b></div>
              <div class="stat-box"><span>WAVE</span><b>${rec.wave} / ${rec.maxWaves||config.runLength}</b></div>
              <div class="stat-box"><span>KILLS</span><b>${rec.kills}</b></div>
              <div class="stat-box"><span>TIME</span><b>${formatTime(rec.time)}</b></div>
            </div>
            <p>Balance · ${save.credits.toLocaleString()} CR</p>${ownerVerified?'<a href="./#armory">Spend credits in the regular armory →</a>':""}<div class="btn-row">
              <button type="button" class="btn-primary" id="ovReplay">DEPLOY AGAIN</button>
              <button type="button" class="btn-secondary" id="ovMenu">COMMAND CENTER</button>
            </div>
          </div>`;
        document.getElementById("ovReplay").onclick = () => startRun();
        document.getElementById("ovMenu").onclick = () => exitRun();
      }
    }
  };

  engine = new GameEngine(canvas, { ...config }, { ...save.settings }, updateHud, onRunEnd);

  document.getElementById("btnPause").onclick = () => engine?.togglePause();
  document.getElementById("btnArenaLight").onclick = () => {
    if (!engine) return;
    const levels=[0.55,0.75,0.85,1];
    save.settings.visibility=levels.find(v=>v>save.settings.visibility+0.01)??levels[0];
    persistSave();engine.updateSettings(save.settings);
    document.getElementById("btnArenaLight").textContent="LIGHT "+Math.round(save.settings.visibility*100)+"%";
    const slider=document.getElementById("pausedVisibility");if(slider)slider.value=save.settings.visibility;
    root.querySelectorAll("[data-visibility-label]").forEach(n=>n.textContent=Math.round(save.settings.visibility*100)+"%");
  };
  btnDash.onclick = () => engine?.dash();
  btnPulse.onclick = () => engine?.pulse();
  btnRegen.onclick=()=>engine?.regenerate();

  // Touch joystick
  const joy = document.getElementById("joystick");
  const knob = document.getElementById("joystickKnob");
  let origin = { x: 0, y: 0 };
  const moveJoy = (e) => {
    const dx = e.clientX - origin.x;
    const dy = e.clientY - origin.y;
    const len = Math.hypot(dx, dy);
    const max = 38;
    const clamped = Math.min(len, max);
    const nx = len > 0 ? (dx / len) * clamped : 0;
    const ny = len > 0 ? (dy / len) * clamped : 0;
    knob.style.transform = `translate(${nx}px, ${ny}px)`;
    if (engine) engine.joystick = { x: nx / max, y: ny / max };
  };
  const endJoy = () => {
    knob.style.transform = "translate(0, 0)";
    if (engine) engine.joystick = { x: 0, y: 0 };
  };
  joy.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    joy.setPointerCapture(e.pointerId);
    const rect = joy.getBoundingClientRect();
    origin = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    moveJoy(e);
  });
  joy.addEventListener("pointermove", (e) => {
    if (joy.hasPointerCapture(e.pointerId)) moveJoy(e);
  });
  joy.addEventListener("pointerup", endJoy);
  joy.addEventListener("pointercancel", endJoy);
}

root.addEventListener("input",e=>{
 if(e.target.id!=="armorySearch")return;const query=e.target.value.trim().toLowerCase();let found=0;
 for(const n of root.querySelectorAll("[data-armory]")){n.hidden=!n.dataset.armory.includes(query);if(!n.hidden)found++}
 document.getElementById("armoryCount").textContent=found+" of "+visibleWeapons().length+" weapons";
});
// Event delegation for command center UI
root.addEventListener("click", (e) => {
  const target = e.target;
  if (!(target instanceof Element)) return;

  if (target.hasAttribute("data-close-backdrop")) {
    modal = null;
    render();
    return;
  }
  const navBtn = target.closest("[data-nav]");
  if (navBtn) {
    e.preventDefault();
    navigate(navBtn.dataset.nav);
    return;
  }
  const modalBtn = target.closest("[data-modal]");
  if (modalBtn) {
    modal = modalBtn.dataset.modal;
    render();
    return;
  }
  const sectorBtn = target.closest("[data-sector]");
  if (sectorBtn) {
    config = { ...config, sector: sectorBtn.dataset.sector };
    persistConfig();
    render();
    return;
  }
  const weaponBtn = target.closest("[data-weapon-action]");
  if (weaponBtn) {
    unlockOrEquip(weaponBtn.dataset.weaponAction);
    return;
  }
  const pickW = target.closest("[data-pick-weapon]");
  if (pickW && !pickW.hasAttribute("disabled")) {
    config = { ...config, weapon: pickW.dataset.pickWeapon };
    persistConfig();
    render();
    return;
  }
  const power=target.closest("[data-power]");if(power&&ownerVerified){const id=power.dataset.power;config[id]=!config[id];render();return}
  const pickLength=target.closest("[data-pick-length]");if(pickLength){const n=Number(pickLength.dataset.pickLength);if(RUN_LENGTHS.includes(n)){config={...config,runLength:n};persistConfig();render()}return;}
  const pickS = target.closest("[data-pick-sector]");
  if (pickS) {
    config = { ...config, sector: pickS.dataset.pickSector };
    persistConfig();
    render();
    return;
  }
  const pickD = target.closest("[data-pick-diff]");
  if (pickD) {
    config = { ...config, difficulty: pickD.dataset.pickDiff };
    persistConfig();
    render();
    return;
  }
  const actBtn = target.closest("[data-action]");
  if (!actBtn) return;
  const act = actBtn.dataset.action;
  if (act === "close-modal") {
    modal = null;
    render();
  } else if (act === "start-run") {
    startRun();
  } else if (act === "toggle-sound") {
    save = { ...save, settings: { ...save.settings, sound: !save.settings.sound } };
    persistSave();
    render();
  } else if (act === "export") {
    exportSave();
  } else if (act === "reset-save") {
    if (window.confirm("Reset all DEAD SIGNAL credits, unlocks, and run records?")) {
      save = {
        ...DEFAULT_SAVE,
        settings: { ...save.settings },
        records: [],
        claimedMilestones: {},
        unlockedWeapons: [...DEFAULT_SAVE.unlockedWeapons],
      };
      ownerVerified=false;
      config = { ...DEFAULT_CONFIG };
      persistSave();
      persistConfig();
      unlockedSet = new Set();
      modal = null;
      showToast("PROGRESS RESET.");
      render();
    }
  } else if (act === "orbit-profile") {
    window.NexusAccount?.show?.();
  }
});

root.addEventListener("input", (e) => {
  const el = e.target;
  if (!(el instanceof HTMLInputElement)) return;
  const key = el.dataset.setting;
  if (!key) return;
  const val = el.type === "checkbox" ? el.checked : Number(el.value);
  save = { ...save, settings: { ...save.settings, [key]: val } };
  persistSave();
  if (engine) engine.updateSettings(save.settings);
  if (key === "visibility"){
    root.querySelectorAll("[data-visibility-label]").forEach(n=>n.textContent=Math.round(val*100)+"%");
    const light=document.getElementById("btnArenaLight");if(light)light.textContent="LIGHT "+Math.round(val*100)+"%";
  }
  if (key === "volume" && !engine) render();
});

window.addEventListener("hashchange", () => {
  if (!engine) {
    page = getPage();
    render();
  }
});
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && modal && !engine) {
    modal = null;
    render();
  }
});

window.nexusOnProfileOpen=()=>engine?.pause();
window.nexusBeforeAccountSwitch=()=>{if(engine&&["running","paused","upgrade"].includes(engine.status))throw Error("Finish or abandon and save this run before switching profiles.");};
if(ownerWeapon){
  root.textContent="Verifying owner sandbox access…";
  verifyOwner().then(ok=>{ownerVerified=ok;if(ok){config={...config,weapon:ownerWeapon.id,sandbox:true,runLength:40,revive:true,turbo:true};page="play";modal="loadout";}else showToast("Owner-only weapons require the verified Google owner account.");render()});
}else render();
