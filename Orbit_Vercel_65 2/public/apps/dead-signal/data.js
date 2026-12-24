export function getSaveKey() {
  return window.OrbitStorage ? "orbit.deadsignal.v1" : "dead-signal-save";
}
export function readStore(key) {
  try {
    return window.OrbitStorage ? window.OrbitStorage.getItem(key) : localStorage.getItem(key);
  } catch {
    return null;
  }
}
export function writeStore(key, val) {
  try {
    if (window.OrbitStorage) window.OrbitStorage.setItem(key, val);
    else localStorage.setItem(key, val);
  } catch {
    /* Storage optional */
  }
}
export const WEAPONS = [
  {
    id: "vanguard",
    name: "VANGUARD",
    designation: "AR-01",
    type: "ASSAULT RIFLE",
    description: "Reliable. Relentless. Your first and last line of defense.",
    damage: 18,
    interval: 0.18,
    speed: 790,
    pellets: 1,
    spread: 0.04,
    pierce: 0,
    color: "#d5f478",
    cost: 0,
    stats: [62, 78, 60],
  },
  {
    id: "scatter",
    name: "CROWD CONTROL",
    designation: "SG-08",
    type: "COMBAT SHOTGUN",
    description:
      "Personal space, violently enforced. Five shells. Zero apologies.",
    damage: 17,
    interval: 0.7,
    speed: 620,
    pellets: 5,
    spread: 0.48,
    pierce: 0,
    color: "#efa56e",
    cost: 0,
    stats: [94, 34, 31],
  },
  {
    id: "longshot",
    name: "DEAD RECKONING",
    designation: "SR-12",
    type: "RAIL RIFLE",
    description:
      "One shot. Several problems solved. Punches straight through hostiles.",
    damage: 70,
    interval: 0.73,
    speed: 1500,
    pellets: 1,
    spread: 0,
    pierce: 4,
    color: "#91d6e4",
    cost: 0,
    stats: [98, 28, 98],
  },
  {
    id: "arc",
    name: "CHAIN REACTION",
    designation: "AC-03",
    type: "ARC CASTER",
    description:
      "Weaponized lightning. Jumps between nearby enemies on impact.",
    damage: 25,
    interval: 0.42,
    speed: 900,
    pellets: 1,
    spread: 0,
    pierce: 0,
    color: "#b3a0ee",
    cost: 250,
    stats: [70, 57, 72],
  },
  {
    id: "reaper",
    name: "THE REAPER",
    designation: "SM-09",
    type: "MICRO SMG",
    description:
      "An unreasonable amount of bullets. A perfectly reasonable solution.",
    damage: 10,
    interval: 0.075,
    speed: 850,
    pellets: 1,
    spread: 0.2,
    pierce: 0,
    color: "#f3d47c",
    cost: 450,
    stats: [40, 100, 50],
  },
  {
    id: "nova",
    name: "EXTINCTION",
    designation: "GL-66",
    type: "PLASMA LAUNCHER",
    description: "Explosive plasma. For when the whole room is the problem.",
    damage: 60,
    interval: 1,
    speed: 500,
    pellets: 1,
    spread: 0,
    pierce: 0,
    color: "#f39186",
    cost: 700,
    stats: [100, 24, 65],
  },
];

WEAPONS.push(...[{"id": "needle", "name": "NEEDLE", "designation": "NX-11", "type": "PRECISION BURST", "description": "Fast single-shot energy bolts.", "damage": 24, "interval": 0.23, "speed": 1100, "pellets": 1, "spread": 0.025, "pierce": 1, "color": "#7cdbc7", "cost": 180, "stats": [65, 74, 85]}, {"id": "ion", "name": "ION SPIRAL", "designation": "IX-22", "type": "ION REPEATER", "description": "Rapid wide-angle plasma fan.", "damage": 12, "interval": 0.13, "speed": 700, "pellets": 3, "spread": 0.4, "pierce": 0, "color": "#b3f991", "cost": 340, "stats": [61, 91, 50]}, {"id": "comet", "name": "COMET", "designation": "CM-44", "type": "COMET CASTER", "description": "Slow explosive orb with area damage.", "damage": 85, "interval": 0.88, "speed": 470, "pellets": 1, "spread": 0.02, "pierce": 0, "color": "#fcbd78", "cost": 800, "stats": [100, 28, 62], "explosive": true}, {"id": "lattice", "name": "LATTICE", "designation": "LT-09", "type": "CHAIN EMITTER", "description": "Arcs between nearby hostiles.", "damage": 32, "interval": 0.36, "speed": 950, "pellets": 1, "spread": 0.02, "pierce": 1, "color": "#aa9bfa", "cost": 650, "stats": [76, 64, 78], "chain": true}, {"id": "glacier", "name": "GLACIER", "designation": "GL-19", "type": "CRYO FAN", "description": "Four long-range piercing shards.", "damage": 19, "interval": 0.51, "speed": 940, "pellets": 4, "spread": 0.28, "pierce": 2, "color": "#9deaff", "cost": 600, "stats": [82, 51, 83]}, {"id": "prism", "name": "PRISM", "designation": "PR-33", "type": "LIGHT REPEATER", "description": "Two precise, high-speed beams.", "damage": 28, "interval": 0.29, "speed": 1280, "pellets": 2, "spread": 0.06, "pierce": 1, "color": "#f4efaa", "cost": 900, "stats": [91, 68, 95]}, {"id": "vortex", "name": "VORTEX", "designation": "VX-04", "type": "WIDE PLASMA", "description": "Seven projectiles make space.", "damage": 14, "interval": 0.55, "speed": 580, "pellets": 7, "spread": 0.75, "pierce": 0, "color": "#edb5ff", "cost": 750, "stats": [85, 47, 44]}, {"id": "ember", "name": "EMBER", "designation": "EM-15", "type": "PULSE CARBINE", "description": "Reliable rapid orange bolts.", "damage": 17, "interval": 0.12, "speed": 880, "pellets": 1, "spread": 0.09, "pierce": 0, "color": "#ff976c", "cost": 480, "stats": [62, 89, 67]}, {"id": "quasar", "name": "QUASAR", "designation": "QS-70", "type": "HEAVY BEAM", "description": "Powerful piercing pulse.", "damage": 105, "interval": 1.02, "speed": 1550, "pellets": 1, "spread": 0, "pierce": 6, "color": "#aef0ff", "cost": 1200, "stats": [100, 24, 100]}, {"id": "echo", "name": "ECHO", "designation": "EC-07", "type": "TWIN ARC", "description": "Two chaining pulses.", "damage": 21, "interval": 0.32, "speed": 840, "pellets": 2, "spread": 0.18, "pierce": 0, "color": "#93b7f6", "cost": 1050, "stats": [83, 66, 73], "chain": true}, {"id": "nebula", "name": "NEBULA", "designation": "NB-88", "type": "PLASMA BURST", "description": "Three explosive projectiles.", "damage": 38, "interval": 0.95, "speed": 520, "pellets": 3, "spread": 0.22, "pierce": 0, "color": "#f6aac8", "cost": 1500, "stats": [100, 32, 60], "explosive": true}, {"id": "zenith", "name": "ZENITH", "designation": "ZN-99", "type": "ULTIMATE EMITTER", "description": "Precision spread with strong piercing.", "damage": 44, "interval": 0.42, "speed": 1220, "pellets": 3, "spread": 0.12, "pierce": 3, "color": "#f1dd89", "cost": 2000, "stats": [100, 63, 95]}]);

WEAPONS.push(...[{"id":"solar","name":"SOLAR TYRANT","designation":"EX-1","type":"EXOTIC","description":"3 projectiles · 135 damage each · 4 pierce · explosive. Clear wave 10 to unlock.","damage":135,"interval":0.27,"speed":1350,"pellets":3,"spread":0.13,"pierce":4,"color":"#ffc66e","cost":2600,"explosive":true,"chain":false,"minWave":10,"stats":[100,67,100]},{"id":"horizon","name":"EVENT HORIZON","designation":"EX-2","type":"EXOTIC","description":"4 projectiles · 180 damage each · 5 pierce · explosive · chain. Clear wave 10 to unlock.","damage":180,"interval":0.47,"speed":1100,"pellets":4,"spread":0.28,"pierce":5,"color":"#c2a4ff","cost":3200,"explosive":true,"chain":true,"minWave":10,"stats":[100,38,100]},{"id":"hydra","name":"HYDRA ARRAY","designation":"EX-3","type":"EXOTIC","description":"7 projectiles · 68 damage each · 2 pierce. Clear wave 15 to unlock.","damage":68,"interval":0.19,"speed":1000,"pellets":7,"spread":0.55,"pierce":2,"color":"#9fffc3","cost":3800,"explosive":false,"chain":false,"minWave":15,"stats":[100,95,100]},{"id":"pulsar","name":"PULSAR PRIME","designation":"EX-4","type":"EXOTIC","description":"2 projectiles · 90 damage each · 6 pierce · chain. Clear wave 15 to unlock.","damage":90,"interval":0.12,"speed":1450,"pellets":2,"spread":0.07,"pierce":6,"color":"#a6e6ff","cost":4200,"explosive":false,"chain":true,"minWave":15,"stats":[100,100,100]},{"id":"tempest","name":"TEMPEST CROWN","designation":"EX-5","type":"MYTHIC","description":"5 projectiles · 120 damage each · 3 pierce · chain. Clear wave 20 to unlock.","damage":120,"interval":0.26,"speed":1150,"pellets":5,"spread":0.6,"pierce":3,"color":"#99dfff","cost":4600,"explosive":false,"chain":true,"minWave":20,"stats":[100,69,100]},{"id":"crucible","name":"STAR CRUCIBLE","designation":"EX-6","type":"MYTHIC","description":"3 projectiles · 260 damage each · 3 pierce · explosive. Clear wave 20 to unlock.","damage":260,"interval":0.6,"speed":750,"pellets":3,"spread":0.1,"pierce":3,"color":"#ffa36c","cost":5200,"explosive":true,"chain":false,"minWave":20,"stats":[100,30,100]},{"id":"phantom","name":"PHANTOM LANCE","designation":"EX-7","type":"MYTHIC","description":"1 projectile · 440 damage each · 12 pierce. Clear wave 25 to unlock.","damage":440,"interval":0.4,"speed":2100,"pellets":1,"spread":0,"pierce":12,"color":"#eeeaff","cost":5800,"explosive":false,"chain":false,"minWave":25,"stats":[100,45,100]},{"id":"cataclysm","name":"CATACLYSM ARRAY","designation":"EX-8","type":"MYTHIC","description":"6 projectiles · 210 damage each · 4 pierce · explosive. Clear wave 25 to unlock.","damage":210,"interval":0.36,"speed":1000,"pellets":6,"spread":0.5,"pierce":4,"color":"#ff8bab","cost":6400,"explosive":true,"chain":false,"minWave":25,"stats":[100,50,100]},{"id":"omega","name":"OMEGA SWARM","designation":"EX-9","type":"TRANSCENDENT","description":"8 projectiles · 100 damage each · 5 pierce · chain. Clear wave 30 to unlock.","damage":100,"interval":0.15,"speed":1350,"pellets":8,"spread":0.7,"pierce":5,"color":"#caff9b","cost":7500,"explosive":false,"chain":true,"minWave":30,"stats":[100,100,100]},{"id":"eclipseprime","name":"ECLIPSE PRIME","designation":"EX-10","type":"TRANSCENDENT","description":"3 projectiles · 390 damage each · 9 pierce · explosive · chain. Clear wave 30 to unlock.","damage":390,"interval":0.38,"speed":1500,"pellets":3,"spread":0.15,"pierce":9,"color":"#f4d5ff","cost":8500,"explosive":true,"chain":true,"minWave":30,"stats":[100,47,100]},{"id":"apex","name":"APEX ANNIHILATOR","designation":"EX-11","type":"TRANSCENDENT","description":"3 projectiles · 500 damage each · 10 pierce · explosive. Clear wave 35 to unlock.","damage":500,"interval":0.24,"speed":1700,"pellets":3,"spread":0.16,"pierce":10,"color":"#fff1a3","cost":9600,"explosive":true,"chain":false,"minWave":35,"stats":[100,75,100]},{"id":"infinity","name":"INFINITY NOVA","designation":"EX-12","type":"TRANSCENDENT","description":"6 projectiles · 240 damage each · 7 pierce · explosive · chain. Clear wave 40 to unlock.","damage":240,"interval":0.18,"speed":1450,"pellets":6,"spread":0.38,"pierce":7,"color":"#9fffea","cost":12000,"explosive":true,"chain":true,"minWave":40,"stats":[100,100,100]}]);
export const OWNER_WEAPONS = [{"id":"owner-null","name":"NULL SOVEREIGN","designation":"ADMIN-1","type":"OWNER SANDBOX","description":"Verified owner only. Earn field credits in unranked runs. No XP or leaderboard scores.","damage":99999,"interval":0.18,"speed":2200,"pellets":1,"spread":0,"pierce":20,"color":"#e7f8ff","cost":0,"explosive":true,"chain":true,"ownerOnly":true,"global":false,"stats":[100,100,100]},{"id":"owner-galaxy","name":"GALAXY BREAKER","designation":"ADMIN-2","type":"OWNER SANDBOX","description":"Verified owner only. Earn field credits in unranked runs. No XP or leaderboard scores.","damage":9000,"interval":0.16,"speed":1400,"pellets":9,"spread":0.85,"pierce":20,"color":"#bf9cff","cost":0,"explosive":true,"chain":true,"ownerOnly":true,"global":false,"stats":[100,100,100]},{"id":"owner-chronos","name":"CHRONOS ARRAY","designation":"ADMIN-3","type":"OWNER SANDBOX","description":"Verified owner only. Earn field credits in unranked runs. No XP or leaderboard scores.","damage":7500,"interval":0.065,"speed":1900,"pellets":5,"spread":0.26,"pierce":16,"color":"#a6ffe4","cost":0,"explosive":false,"chain":true,"ownerOnly":true,"global":false,"stats":[100,100,100]},{"id":"owner-orbit","name":"ORBITAL EXTINCTION","designation":"ADMIN-4","type":"OWNER SANDBOX","description":"Verified owner only. Earn field credits in unranked runs. No XP or leaderboard scores.","damage":45000,"interval":0.55,"speed":1000,"pellets":7,"spread":0.7,"pierce":20,"color":"#ffbd9c","cost":0,"explosive":true,"chain":false,"ownerOnly":true,"global":false,"stats":[100,100,100]},{"id":"owner-zenith","name":"ZENITH GODMODE","designation":"ADMIN-5","type":"OWNER SANDBOX","description":"Verified owner only. Earn field credits in unranked runs. No XP or leaderboard scores.","damage":15000,"interval":0.13,"speed":1700,"pellets":7,"spread":0.5,"pierce":20,"color":"#ffe58d","cost":0,"explosive":true,"chain":true,"ownerOnly":true,"global":false,"stats":[100,100,100]},{"id":"owner-singularity","name":"ABSOLUTE SINGULARITY","designation":"ADMIN-6","type":"OWNER SANDBOX","description":"Verified owner only. Earn field credits in unranked runs. No XP or leaderboard scores.","damage":1000000,"interval":0.6,"speed":1100,"pellets":1,"spread":0,"pierce":99,"color":"#f5f0ff","cost":0,"explosive":true,"chain":true,"ownerOnly":true,"global":true,"stats":[100,100,100]}];
export const ALL_WEAPONS=[...WEAPONS,...OWNER_WEAPONS];
export const SECTORS = [
  {
    id: "outpost",
    name: "NIGHTFALL OUTPOST",
    number: "07",
    subtitle: "WHERE THE SIGNAL WENT DARK",
    description:
      "An abandoned relay station. The lights are out. You are not alone.",
    color: "#d5f478",
    floor: "#344741",
    tile: "#40534a",
    wall: "#52665b",
  },
  {
    id: "foundry",
    name: "THE RED FOUNDRY",
    number: "12",
    subtitle: "SOMETHING IS STILL BURNING",
    description:
      "Deep inside a dying industrial complex. Every shadow has teeth.",
    color: "#f2a16f",
    floor: "#4a3730",
    tile: "#584338",
    wall: "#725d4d",
  },
  {
    id: "void",
    name: "NULL POINT",
    number: "00",
    subtitle: "BEYOND THE EDGE OF EVERYTHING",
    description:
      "A research station at the edge of known space. There is no rescue.",
    color: "#b5a0ee",
    floor: "#3e4059",
    tile: "#494b65",
    wall: "#636582",
  },
];

SECTORS.push(...[{"id": "cryovault", "name": "CRYO VAULT", "number": "19", "subtitle": "COLD STORAGE GONE SILENT.", "description": "Cold storage gone silent.", "color": "#89d9f2", "floor": "#304b57", "tile": "#3b5e6a", "wall": "#527680"}, {"id": "orchard", "name": "SPORE ORCHARD", "number": "23", "subtitle": "AN OVERGROWN RESEARCH GREENHOUSE.", "description": "An overgrown research greenhouse.", "color": "#90d5a4", "floor": "#2e493b", "tile": "#3b5846", "wall": "#496957"}, {"id": "relay", "name": "LAST RELAY", "number": "31", "subtitle": "THE OUTER COMMUNICATIONS DECK.", "description": "The outer communications deck.", "color": "#e3c471", "floor": "#4c4635", "tile": "#5e5540", "wall": "#71694f"}, {"id": "abyss", "name": "ABYSS TERMINAL", "number": "42", "subtitle": "A REMOTE TERMINAL WITH DENSE CORRIDORS.", "description": "A remote terminal with dense corridors.", "color": "#d0a8ff", "floor": "#40364f", "tile": "#504262", "wall": "#665479"}]);

SECTORS.push(...[{"id":"rift","name":"RIFT TERMINAL","number":"31","subtitle":"UNSTABLE DIMENSIONAL CORRIDOR.","description":"Unstable dimensional corridor. Enemy health ×1.08; spawn pressure ×1.05.","color":"#bba5f8","floor":"#3e3556","tile":"#4b4163","wall":"#706393","health":1.08,"count":1.05},{"id":"citadel","name":"OBSIDIAN CITADEL","number":"36","subtitle":"FORTIFIED ENEMY STRONGHOLD.","description":"Fortified enemy stronghold. Enemy health ×1.15; spawn pressure ×1.1.","color":"#fda8a4","floor":"#543942","tile":"#61434c","wall":"#825965","health":1.15,"count":1.1},{"id":"storm","name":"STORM ARRAY","number":"42","subtitle":"LIGHTNING-WASHED REACTOR FIELD.","description":"Lightning-washed reactor field. Enemy health ×1.05; spawn pressure ×1.22.","color":"#92c9ff","floor":"#344b62","tile":"#415a72","wall":"#5d7a94","health":1.05,"count":1.22},{"id":"hollow","name":"HOLLOW MOON","number":"48","subtitle":"LOW-LIGHT LUNAR RUIN.","description":"Low-light lunar ruin. Enemy health ×1.22; spawn pressure ×1.","color":"#d1ccbd","floor":"#484947","tile":"#565852","wall":"#74756b","health":1.22,"count":1},{"id":"forge","name":"STAR FORGE","number":"53","subtitle":"ANCIENT STELLAR MACHINERY.","description":"Ancient stellar machinery. Enemy health ×1.25; spawn pressure ×1.13.","color":"#ffb179","floor":"#523e32","tile":"#654c3a","wall":"#92664b","health":1.25,"count":1.13},{"id":"sanctum","name":"VOID SANCTUM","number":"61","subtitle":"DENSE WAVES IN A FRACTURED VAULT.","description":"Dense waves in a fractured vault. Enemy health ×1.12; spawn pressure ×1.28.","color":"#baa0ff","floor":"#433a55","tile":"#534662","wall":"#796893","health":1.12,"count":1.28},{"id":"crown","name":"ECLIPSE CROWN","number":"77","subtitle":"ELITE ENDGAME PROVING GROUND.","description":"Elite endgame proving ground. Enemy health ×1.35; spawn pressure ×1.24.","color":"#eaf5a4","floor":"#46513b","tile":"#556445","wall":"#80906a","health":1.35,"count":1.24},{"id":"omega-sector","name":"OMEGA GATE","number":"99","subtitle":"FINAL-SECTOR BREACH. EXTREME PRESSURE.","description":"Final-sector breach. Extreme pressure. Enemy health ×1.4; spawn pressure ×1.35.","color":"#a7f4e5","floor":"#284f4c","tile":"#35615c","wall":"#52817a","health":1.4,"count":1.35}]);
export const DIFFICULTIES = [
  {
    id: "recruit",
    name: "RECRUIT",
    description: "A little breathing room. Learn the ropes, find your rhythm.",
    health: 0.8,
    damage: 0.65,
    count: 0.85,
    reward: 1,
  },
  {
    id: "veteran",
    name: "VETERAN",
    description: "The intended experience. Stay sharp. Keep moving.",
    health: 1,
    damage: 1,
    count: 1,
    reward: 1.5,
  },
  {
    id: "nightmare",
    name: "NIGHTMARE",
    description: "No room for mistakes. More hostiles. Better rewards.",
    health: 1.4,
    damage: 1.4,
    count: 1.3,
    reward: 2.2,
  },
];

DIFFICULTIES.unshift({id:"training",name:"TRAINING",description:"Lower threat and slower enemy waves.",health:.62,damage:.42,count:.7,reward:.7});
DIFFICULTIES.push({id:"inferno",name:"INFERNO",description:"Aggressive waves and tougher mobs.",health:1.65,damage:1.6,count:1.45,reward:2.8},{id:"eclipse",name:"ECLIPSE",description:"Maximum threat. Master every ability.",health:1.95,damage:1.85,count:1.6,reward:3.5});
DIFFICULTIES.push({id:"cataclysm",name:"CATACLYSM",description:"Extreme endgame pressure.",health:2.35,damage:2.1,count:1.8,reward:4.2},{id:"singularity",name:"SINGULARITY",description:"The ultimate challenge.",health:2.8,damage:2.4,count:2,reward:5});
export const MAX_WAVES=40;
export const RUN_LENGTHS=[10,20,40];
export const MILESTONES=[3,5,10,15,20,25,30,35,40];
// Each milestone is permanent for the sector/difficulty pair, across all run lengths.
export function fieldPay(r,ledger={},verified=false,day=new Date().toISOString().slice(0,10)){
 const owner=!!r.sandbox||OWNER_WEAPONS.some(w=>w.id===r.weapon);
 const cap=owner?6000:3000, key=owner?'owner':'regular';
 const book=ledger?.day===day?{...ledger}:{day};
 const used=Math.max(0,Math.min(cap,Math.floor(Number(book[key])||0)));
 const ids=Array.isArray(book.ids)?book.ids:[];
 let reason='';
 if(r.abandoned)reason='Abandoned runs earn no credits.';
 else if(owner&&!verified)reason='Owner verification required.';
 else if(!r.id||ids.includes(r.id))reason='Run already paid.';
 else if(!Number.isFinite(r.time)||!Number.isFinite(r.kills)||r.time<30||r.kills<10)reason='Field pay requires 30 seconds and 10 kills.';
 else if(used>=cap)reason='Daily field pay limit reached. Resets at 00:00 UTC.';
 if(reason)return {credits:0,book,reason};
 const credits=Math.min(cap-used,Math.floor(Math.min(r.kills,2000)/2)+25*Math.min(40,Math.max(0,Math.floor(r.clearedWaves||0)))+(r.victory?200:0));
 book[key]=used+credits;book.ids=[...ids,r.id].slice(-1800);
 return {credits,book,reason:'Field pay '+credits+' CR · '+(cap-book[key])+' CR left today (UTC).'};
}
export function settleCredits(record, previous={}){
 const claimed={...previous};let credits=0;
 const difficulty=DIFFICULTIES.find(d=>d.id===record.difficulty),sector=SECTORS.find(s=>s.id===record.sector);
 if(!difficulty||!sector||record.abandoned||record.sandbox||ALL_WEAPONS.find(w=>w.id===record.weapon)?.ownerOnly||!WEAPONS.some(w=>w.id===record.weapon))return {credits,claimed};
 const cleared=Math.max(0,Math.min(MAX_WAVES,Math.floor(Number(record.clearedWaves)||0)));
 const eligible=Number.isFinite(record.kills)&&Number.isFinite(record.time)&&Number.isFinite(record.bosses);
 if(!eligible)return {credits,claimed};
 for(const wave of MILESTONES){const key=record.sector+":"+record.difficulty+":"+wave;
 if(cleared>=wave&&record.time>=wave*20&&record.kills>=wave*4&&record.bosses>=Math.floor(wave/5)&&!claimed[key]){claimed[key]=true;credits+=Math.round((wave===3?180:120+wave*22)*difficulty.reward)}}
 return {credits,claimed};
}
export function sanitizeClaims(raw){const out={};for(const s of SECTORS)for(const d of DIFFICULTIES)for(const wave of MILESTONES){const key=s.id+":"+d.id+":"+wave;if(raw?.[key]===true)out[key]=true}return out}

export const UPGRADES = [
  {
    id: "damage",
    name: "HARDER HITTING",
    category: "BALLISTICS",
    description: "+20% weapon damage. Make every shot count.",
    icon: "crosshair",
    rarity: "standard",
    max: 8,
  },
  {
    id: "firerate",
    name: "HAIR TRIGGER",
    category: "BALLISTICS",
    description: "Fire 15% faster. Less waiting. More shooting.",
    icon: "zap",
    rarity: "standard",
    max: 6,
  },
  {
    id: "speed",
    name: "LIGHT FOOTED",
    category: "MOBILITY",
    description: "+12% movement speed. Stay one step ahead.",
    icon: "wind",
    rarity: "standard",
    max: 5,
  },
  {
    id: "vitality",
    name: "BUILT DIFFERENT",
    category: "SURVIVAL",
    description: "+25 maximum health. Restores 35 health instantly.",
    icon: "heart",
    rarity: "standard",
    max: 6,
  },
  {
    id: "regen",
    name: "SECOND WIND",
    category: "SURVIVAL",
    description: "Active regeneration restores more health and recharges faster. Press R to activate.",
    icon: "activity",
    rarity: "rare",
    max: 4,
  },
  {
    id: "magnet",
    name: "GRAVITY WELL",
    category: "UTILITY",
    description: "+70% pickup range. Let the good stuff come to you.",
    icon: "magnet",
    rarity: "standard",
    max: 4,
  },
  {
    id: "multishot",
    name: "PLUS ONE",
    category: "BALLISTICS",
    description: "Fire an additional projectile with every shot.",
    icon: "layers",
    rarity: "legendary",
    max: 3,
  },
  {
    id: "pierce",
    name: "THROUGH & THROUGH",
    category: "BALLISTICS",
    description: "Bullets pierce 1 additional hostile.",
    icon: "arrow",
    rarity: "rare",
    max: 4,
  },
  {
    id: "crit",
    name: "WEAK SPOT",
    category: "BALLISTICS",
    description: "+12% chance to deal double damage.",
    icon: "target",
    rarity: "rare",
    max: 5,
  },
  {
    id: "armor",
    name: "IRON SKIN",
    category: "SURVIVAL",
    description: "Take 12% less damage. Stack up, stand tall.",
    icon: "shield",
    rarity: "standard",
    max: 5,
  },
  {
    id: "shockwave",
    name: "BAD FREQUENCY",
    category: "ABILITY",
    description: "Pulse deals 40% more damage and recharges faster.",
    icon: "radio",
    rarity: "rare",
    max: 4,
  },
  {
    id: "dash",
    name: "BLINK DRIVE",
    category: "MOBILITY",
    description: "Dash recharges 20% faster. Invincibility included.",
    icon: "move",
    rarity: "standard",
    max: 4,
  },
  {
    id: "orbitals",
    name: "PERSONAL SPACE",
    category: "ABILITY",
    description: "Gain an orbiting defense drone that damages hostiles.",
    icon: "orbit",
    rarity: "legendary",
    max: 4,
  },
  {
    id: "size",
    name: "BIGGER PROBLEMS",
    category: "BALLISTICS",
    description: "+35% projectile size and +10% damage.",
    icon: "expand",
    rarity: "standard",
    max: 4,
  },
  {
    id: "lifesteal",
    name: "BLOOD CIRCUIT",
    category: "SURVIVAL",
    description: "Kills have a greater chance to drop a small health pickup.",
    icon: "droplet",
    rarity: "rare",
    max: 4,
  },
  {
    id: "xp",
    name: "FAST LEARNER",
    category: "UTILITY",
    description: "+20% experience gained. Evolve ahead of the curve.",
    icon: "sparkles",
    rarity: "standard",
    max: 5,
  },
];

export const ENEMIES = [
  {
    id: "crawler",
    name: "THE HOLLOW",
    label: "SWARM / CLOSE RANGE",
    threat: 1,
    color: "#e78b77",
    description:
      "What remains of the outpost crew. Slow alone, lethal in numbers. Never let them surround you.",
    tip: "Keep moving. Pick them off from a distance.",
  },
  {
    id: "runner",
    name: "THE STALKER",
    label: "FAST / FLANKING",
    threat: 2,
    color: "#eac57c",
    description:
      "Lean, relentless hunters. They move faster than the others and close the gap before you notice.",
    tip: "Dash through the gap, not away from it.",
  },
  {
    id: "spitter",
    name: "THE SPITTER",
    label: "RANGED / AREA DENIAL",
    threat: 3,
    color: "#bba0db",
    description:
      "Mutated bio-weapons that keep their distance and fire corrupted plasma directly at your position.",
    tip: "Strafe sideways. Their projectiles travel straight.",
  },
  {
    id: "brute",
    name: "THE BULWARK",
    label: "ARMORED / HEAVY",
    threat: 4,
    color: "#dd8b62",
    description:
      "Walking barricades of corrupted steel. Absurdly resilient, brutally strong, mercifully slow.",
    tip: "Use piercing weapons and your pulse ability.",
  },
  {
    id: "splitter",
    name: "THE FRACTURE",
    label: "UNSTABLE / MULTIPLYING",
    threat: 4,
    color: "#9ac9b5",
    description:
      "A colony inside a shell. Destroy the host and two smaller, faster fragments take its place.",
    tip: "Save an area attack for the aftermath.",
  },
  {
    id: "boss",
    name: "THE WARDEN",
    label: "BOSS / EXTINCTION EVENT",
    threat: 5,
    color: "#f07865",
    description:
      "The station was built to contain it. The station failed. Appears at every fifth wave.",
    tip: "Watch the rings. Keep your dash for its charge.",
  },
];

ENEMIES.push(...[{"id": "charger", "name": "THE CHARGER", "label": "CHARGE / BURST", "threat": 3, "color": "#efb875", "description": "Telegraphs a burst then rushes toward you.", "tip": "Move sideways during its charge."}, {"id": "sentinel", "name": "THE SENTINEL", "label": "RANGED / SPREAD", "threat": 4, "color": "#87d9f1", "description": "Stays at range and fires a fan of energy.", "tip": "Use cover and strafe between bolts."}, {"id": "wisp", "name": "THE WISP", "label": "SWARM / EVASIVE", "threat": 2, "color": "#b3f2be", "description": "Small and quick; changes direction abruptly.", "tip": "Use a wide-spread weapon."}, {"id": "bomber", "name": "THE SHATTERER", "label": "VOLATILE / RING", "threat": 4, "color": "#fb9e87", "description": "Releases a radial energy ring when defeated.", "tip": "Keep distance before finishing it."}, {"id": "guardian", "name": "THE GUARDIAN", "label": "SHIELD / HEAVY", "threat": 5, "color": "#d8c4fa", "description": "Resists incoming weapon damage.", "tip": "Use sustained fire and the pulse."}, {"id": "herald", "name": "THE HERALD", "label": "RANGED / SUMMONER", "threat": 5, "color": "#e3d487", "description": "Calls wisps and sends long-range energy bolts.", "tip": "Prioritize it before the swarm grows."}]);

ENEMIES.push(...[{"id":"stalker","name":"RIFT STALKER","label":"PHASE / PURSUIT","threat":4,"color":"#b5a2ff","description":"Surges forward in sudden bursts.","tip":"Dash sideways when it closes."},{"id":"artillery","name":"ORBIT ARTILLERY","label":"RANGED / FAN","threat":4,"color":"#ffad87","description":"Maintains range and launches a wide plasma fan.","tip":"Strafe and close its firing lanes."},{"id":"mender","name":"VOID MENDER","label":"SUPPORT / HEAL","threat":5,"color":"#a5edbd","description":"Restores nearby wounded enemies.","tip":"Prioritize it before the frontline."},{"id":"titan","name":"ECLIPSE TITAN","label":"TANK / SHOCK","threat":5,"color":"#ffd98a","description":"Heavy late-wave threat with a radial burst.","tip":"Attack from outside its ring."}]);
export const DEFAULT_CONFIG = {
  weapon: "vanguard",
  sector: "outpost",
  difficulty: "recruit",
  runLength: 20,
};

export const DEFAULT_SAVE = {
  version: 1,
  credits: 250,
  claimedMilestones: {},
  totalKills: 0,
  totalTime: 0,
  totalRuns: 0,
  victories: 0,
  bestWave: 0,
  bestScore: 0,
  unlockedWeapons: ["vanguard", "scatter", "longshot"],
  records: [],
  settings: {
    sound: true,
    volume: 0.35,
    visibility: 0.85,
    screenShake: true,
    particles: true,
    damageNumbers: true,
  },
};

export function loadSave() {
  try {
    const stored = JSON.parse(
      readStore(getSaveKey()) || (window.NexusAccount?.identity?.id === "guest" ? readStore("dead-signal-save") : null) || "null",
    );
    if (stored?.version === 1) {
      const data = {
        ...DEFAULT_SAVE,
        ...stored,
        settings: { ...DEFAULT_SAVE.settings, ...stored.settings },
      };
      for (const key of [
        "credits",
        "totalKills",
        "totalTime",
        "totalRuns",
        "victories",
        "bestWave",
        "bestScore",
      ] ) {
        data[key] =
          typeof stored[key] === "number" &&
          Number.isFinite(stored[key]) &&
          stored[key] >= 0
            ? stored[key]
            : DEFAULT_SAVE[key];
      }
      data.claimedMilestones=sanitizeClaims(stored.claimedMilestones);
      data.unlockedWeapons = [
        ...new Set([
          ...DEFAULT_SAVE.unlockedWeapons,
          ...(Array.isArray(stored.unlockedWeapons)
            ? stored.unlockedWeapons.filter((id) =>
                WEAPONS.some((w) => w.id === id),
              )
            : []),
        ]),
      ] ;
      data.records = Array.isArray(stored.records)
        ? stored.records
            .filter((r) => {
              if (
                !r ||
                typeof r !== "object" ||
                typeof r.id !== "string" ||
                !Number.isFinite(Date.parse(r.date)) ||
                typeof r.victory !== "boolean"
              )
                return false;
              if (
                !WEAPONS.some((w) => w.id === r.weapon) ||
                !SECTORS.some((s) => s.id === r.sector) ||
                !DIFFICULTIES.some((d) => d.id === r.difficulty)
              )
                return false;
              return [
                "kills",
                "wave",
                "level",
                "time",
                "score",
                "credits",
                "bosses",
              ].every((key) => {
                const value = r[key];
                return (
                  typeof value === "number" &&
                  Number.isFinite(value) &&
                  value >= 0
                );
              });
            })
            .slice(0, 100)
        : [];
      for (const key of [
        "sound",
        "screenShake",
        "particles",
        "damageNumbers",
      ] )
        data.settings[key] =
          typeof data.settings[key] === "boolean"
            ? data.settings[key]
            : DEFAULT_SAVE.settings[key];
      data.settings.volume =
        typeof data.settings.volume === "number" &&
        Number.isFinite(data.settings.volume)
          ? Math.max(0, Math.min(1, data.settings.volume))
          : DEFAULT_SAVE.settings.volume;
      data.settings.visibility = Number.isFinite(data.settings.visibility) ? Math.max(0, Math.min(1, data.settings.visibility)) : DEFAULT_SAVE.settings.visibility;
      return data;
    }
  } catch {
    /* A blocked or corrupted local store should never prevent playing. */
  }
  return {
    ...DEFAULT_SAVE,
    settings: { ...DEFAULT_SAVE.settings },
    records: [],
    claimedMilestones: {},
    unlockedWeapons: [...DEFAULT_SAVE.unlockedWeapons],
  };
}

export function formatTime(seconds) {
  return `${Math.floor(seconds / 60)
    .toString()
    .padStart(2, "0")}:${Math.floor(seconds % 60)
    .toString()
    .padStart(2, "0")}`;
}

export const ACHIEVEMENTS = [
  {
    id: "first",
    name: "FIRST CONTACT",
    description: "Eliminate your first hostile.",
    check: (s) => s.totalKills >= 1,
    icon: "target",
  },
  {
    id: "five",
    name: "STILL BREATHING",
    description: "Reach wave 5 in a single run.",
    check: (s) => s.bestWave >= 5,
    icon: "heart",
  },
  {
    id: "hundred",
    name: "CLEANUP CREW",
    description: "Eliminate 500 hostiles.",
    check: (s) => s.totalKills >= 500,
    icon: "crosshair",
  },
  {
    id: "win",
    name: "SIGNAL RESTORED",
    description: "Extract successfully from a full run.",
    check: (s) => s.victories >= 1,
    icon: "radio",
  },
  {
    id: "arsenal",
    name: "VERY WELL ARMED",
    description: "Unlock every weapon in the armory.",
    check: (s) => WEAPONS.every(w=>s.unlockedWeapons.includes(w.id)),
    icon: "layers",
  },
  {
    id: "ten",
    name: "ONE MORE RUN",
    description: "Deploy 10 times. You know the feeling.",
    check: (s) => s.totalRuns >= 10,
    icon: "repeat",
  },
  {
    id: "nightmare",
    name: "THEY FEAR YOU",
    description: "Extract on Nightmare difficulty.",
    check: (s) =>
      s.records.some((r) => r.victory && r.difficulty === "nightmare"),
    icon: "skull",
  },
  {
    id: "level",
    name: "BUILT DIFFERENT",
    description: "Reach level 15 in a single run.",
    check: (s) => s.records.some((r) => r.level >= 15),
    icon: "zap",
  },
];

ACHIEVEMENTS.push(...[{id:"deep",name:"DEEP SPACE",description:"Clear 25 waves.",check:s=>s.bestWave>=25,icon:"radio"},{id:"omega",name:"OMEGA SURVIVOR",description:"Clear 40 waves.",check:s=>s.bestWave>=40,icon:"skull"},{id:"exotic",name:"EXOTIC COLLECTOR",description:"Unlock five endgame weapons.",check:s=>WEAPONS.filter(w=>w.minWave&&s.unlockedWeapons.includes(w.id)).length>=5,icon:"layers"},{id:"pioneer",name:"SECTOR PIONEER",description:"Claim milestones in eight sectors.",check:s=>new Set(Object.keys(s.claimedMilestones||{}).map(k=>k.split(":")[0])).size>=8,icon:"target"}]);
