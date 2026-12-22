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
    description: "Regenerate 1.5 health per second. Just keep breathing.",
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
    description: "Every kill has a 20% chance to restore 4 health.",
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
      "The station was built to contain it. The station failed. Appears on waves five and ten.",
    tip: "Watch the rings. Keep your dash for its charge.",
  },
];

export const DEFAULT_CONFIG = {
  weapon: "vanguard",
  sector: "outpost",
  difficulty: "recruit",
};

export const DEFAULT_SAVE = {
  version: 1,
  credits: 250,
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
    description: "Survive all 10 waves and extract.",
    check: (s) => s.victories >= 1,
    icon: "radio",
  },
  {
    id: "arsenal",
    name: "VERY WELL ARMED",
    description: "Unlock every weapon in the armory.",
    check: (s) => s.unlockedWeapons.length >= 6,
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
