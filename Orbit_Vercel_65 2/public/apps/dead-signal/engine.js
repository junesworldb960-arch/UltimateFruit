import { DIFFICULTIES, SECTORS, UPGRADES, ALL_WEAPONS, ENEMIES, MAX_WAVES, RUN_LENGTHS } from "./data.js";
import { GameAudio } from "./audio.js";
const WORLD_W = 2400;
const WORLD_H = 1800;
const TAU = Math.PI * 2;
const clamp = (n, min, max) =>
  Math.max(min, Math.min(max, n));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const random = (min, max) => min + Math.random() * (max - min);

export class GameEngine {
  floorTexture = new Image();
  raf = 0;
  lastFrame = 0;
  emitTime = 0;
  destroyed = false;
  ended = false;
  width = 1200;
  height = 800;
  scale = 1;
  camera = { x: WORLD_W / 2, y: WORLD_H / 2 };
  keys = new Set();
  mouse = { x: 0, y: 0, down: false };
  pointer = { x: 0, y: 0 };
  shake = 0;
  flash = 0;
  shotTimer = 0.3;
  spawnTimer = 0.8;
  enemyId = 0;
  announcementTimer = 4;
  announcement = "SECTOR 07 // SIGNAL LOST";
  tutorialStep = 0;
  waveDuration = 27;
  mobileAuto = matchMedia("(pointer: coarse)").matches;
  waveTime = 0;
  wave = 1;
  time = 0;
  kills = 0;
  bosses = 0;
  score = 0;
  level = 1;
  xp = 0;
  xpNeed = 14;
  status = "running";
  choices = [];
  upgrades = {};
  enemies = [];
  bullets = [];
  particles = [];
  pickups = [];
  texts = [];
  rings = [];
  bolts = [];
  obstacles = [];
  bossSpawned = false;
  orbitAngle = 0;
  droneHitTimer = 0;
  player = {
    x: WORLD_W / 2,
    y: WORLD_H / 2,
    hp: 100,
    maxHp: 100,
    radius: 15,
    speed: 224,
    angle: -Math.PI / 2,
    invincible: 1.8,
    dashTime: 0,
    dashCooldown: 0,
    dashX: 0,
    dashY: -1,
    novaCooldown: 0,
    regenCooldown: 0, regenTime: 0,
    moving: false,
    stride: 0,
  };

  joystick = { x: 0, y: 0 };

  constructor(canvas, config, settings, onUpdate, onEnd) {
    this.canvas = canvas;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) throw new Error("Your browser does not support Canvas 2D.");
    this.ctx = ctx;
    this.config = config;
    this.settings = settings;
    this.onUpdate = onUpdate;
    this.onEnd = onEnd;
    this.weapon = ALL_WEAPONS.find((w) => w.id === config.weapon);
    if(!this.weapon || (this.weapon.ownerOnly&&!config.sandbox))throw Error('Invalid weapon selection');
    this.maxWaves=RUN_LENGTHS.includes(config.runLength)?config.runLength:MAX_WAVES;
    this.clearedWaves=0;
    this.abandoned=false;
    this.sector = SECTORS.find((s) => s.id === config.sector);
    const base=DIFFICULTIES.find((d) => d.id === config.difficulty);
    this.difficulty={...base,health:base.health*(this.sector.health||1),count:base.count*(this.sector.count||1)};
    this.audio = new GameAudio(settings);
    this.audio.init();
    this.announcement = `${this.sector.name} // STAY ALIVE`;
    this.map = document.createElement("canvas");
    this.buildMap();
    this.floorTexture.onload = () => {
      if (!this.destroyed) this.buildMap();
    };
    this.floorTexture.src = "./images/arena-floor.jpg";
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(canvas);
    this.resize();
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
    window.addEventListener("blur", this.onBlur);
    document.addEventListener("visibilitychange", this.onVisibility);
    canvas.addEventListener("pointermove", this.onPointerMove);
    canvas.addEventListener("pointerdown", this.onPointerDown);
    window.addEventListener("pointerup", this.onPointerUp);
    window.addEventListener("pointercancel", this.onPointerUp);
    canvas.addEventListener("contextmenu", this.onContextMenu);
    for (let i = 0; i < 5; i++) {
      const angle = (i / 5) * TAU + 0.3;
      this.spawnEnemy("crawler", {
        x: this.player.x + Math.cos(angle) * 320,
        y: this.player.y + Math.sin(angle) * 320,
      });
    }
    this.emit();
    this.raf = requestAnimationFrame(this.frame);
  }

  upgrade(id) {
    return this.upgrades[id] || 0;
  }
  power(id){return this.config.sandbox===true&&this.weapon.ownerOnly===true&&this.config[id]===true}
  dashMax() {if(this.power("turbo"))return .4;
    return 3.5 * Math.pow(0.8, this.upgrade("dash"));
  }
  novaMax() {if(this.power("turbo"))return 1.5;
    return 14 * Math.pow(0.85, this.upgrade("shockwave"));
  }

  regenMax(){if(this.power("turbo"))return 4;return 25*Math.pow(.84,this.upgrade("regen"))}
  regenerate(){
    const p=this.player;if(this.status!=="running"||p.regenCooldown>0||p.hp>=p.maxHp)return;
    p.regenTime=4;p.regenCooldown=this.regenMax();
    this.rings.push({x:p.x,y:p.y,radius:8,max:95,life:.8,color:"#aef0b9",width:3});this.audio.tone(440,.2,"sine",.1,820);this.emit()
  }
  updateSettings(settings) {
    this.settings = settings;
    this.audio.update(settings);
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.width = rect.width;
    this.height = rect.height;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.width * dpr);
    this.canvas.height = Math.round(this.height * dpr);
    this.scale = clamp(this.width / 1300, 0.65, 1.1);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  onKeyDown = (event) => {
    if (document.getElementById("nxAccountDialog")?.open || event.target?.matches?.("input,select,textarea")) return;
    const key = event.key.toLowerCase();
    const target = event.target instanceof HTMLElement ? event.target : null;
    if (target?.closest('input, select, textarea, [role="dialog"]')) return;
    if ((key === " " || key === "enter") && target?.closest("button")) return;
    if (
      [
        " ",
        "arrowup",
        "arrowdown",
        "arrowleft",
        "arrowright",
        "escape",
      ].includes(key)
    )
      event.preventDefault();
    this.keys.add(key);
    this.audio.init();
    if (event.repeat) return;
    if (key === "escape" || key === "p") this.togglePause();
    if (key === " ") this.dash();
    if (key === "e" || key === "q") this.pulse();
    if(key==="r")this.regenerate();
    if (this.status === "upgrade" && ["1", "2", "3"].includes(key)) {
      const choice = this.choices[Number(key) - 1];
      if (choice) this.selectUpgrade(choice.id);
    }
  };
  onKeyUp = (event) => {
    this.keys.delete(event.key.toLowerCase());
  };
  onBlur = () => {
    this.keys.clear();
    this.mouse.down = false;
    this.joystick = { x: 0, y: 0 };
    if (this.status === "running") this.pause();
  };
  onVisibility = () => {
    if (document.hidden) this.onBlur();
  };
  onContextMenu = (event) => {
    event.preventDefault();
  };
  onPointerMove = (event) => {
    const rect = this.canvas.getBoundingClientRect();
    this.mouse.x = event.clientX - rect.left;
    this.mouse.y = event.clientY - rect.top;
  };
  onPointerDown = (event) => {
    this.audio.init();
    if (event.pointerType === "touch") this.mobileAuto=true;
    if (event.pointerType !== "touch") {
      this.onPointerMove(event);
      if (event.button === 2) this.dash();
      else if(event.button===0){
        this.mobileAuto=false;this.mouse.down=true;
        if(this.status==="running"&&this.shotTimer<=0){const p=this.player;this.pointer={x:(this.mouse.x-this.width/2)/this.scale+this.camera.x,y:(this.mouse.y-this.height/2)/this.scale+this.camera.y};p.angle=Math.atan2(this.pointer.y-p.y,this.pointer.x-p.x);this.shoot()}
      }
    }
  };
  onPointerUp = () => {
    this.mouse.down = false;
  };

  pause() {
    if (this.status === "running") {
      this.status = "paused";
      this.keys.clear();
      this.mouse.down = false;
      this.emit();
    }
  }
  resume() {
    if (this.status === "paused") {
      this.status = "running";
      this.lastFrame = performance.now();
      this.audio.init();
      this.emit();
    }
  }
  togglePause() {
    if (this.status === "running") this.pause();
    else if (this.status === "paused") this.resume();
  }

  abandon() {
    if (!this.ended) {this.abandoned=true;this.finish(false);}
  }

  dash() {
    const p = this.player;
    if (this.status !== "running" || p.dashCooldown > 0) return;
    const input = this.movementInput();
    const len = Math.hypot(input.x, input.y);
    p.dashX = len > 0.1 ? input.x / len : Math.cos(p.angle);
    p.dashY = len > 0.1 ? input.y / len : Math.sin(p.angle);
    p.dashTime = 0.19;
    p.dashCooldown = this.dashMax();
    p.invincible = Math.max(p.invincible, 0.4);
    this.audio.dash();
    this.shake = 3;
    this.emit();
  }

  pulse() {
    if (this.status !== "running" || this.player.novaCooldown > 0) return;
    const p = this.player;
    const radius = this.power("nova")?3200:250 + this.upgrade("shockwave") * 25;
    const damage = this.power("nova")?999999:75 * (1 + this.upgrade("shockwave") * 0.4);
    this.rings.push({
      x: p.x,
      y: p.y,
      radius: 5,
      max: radius,
      life: 0.65,
      color: this.sector.color,
      width: 5,
    });
    this.rings.push({
      x: p.x,
      y: p.y,
      radius: 5,
      max: radius * 0.85,
      life: 0.8,
      color: "#ffffff",
      width: 1,
    });
    for (const e of this.enemies) {
      const distance = dist(p, e);
      if (distance < radius + e.radius) {
        this.damageEnemy(e, damage, false);
        const angle = Math.atan2(e.y - p.y, e.x - p.x);
        e.vx += Math.cos(angle) * (e.type === "boss" ? 80 : 500);
        e.vy += Math.sin(angle) * (e.type === "boss" ? 80 : 500);
      }
    }
    this.bullets = this.bullets.filter((b) => !b.enemy || dist(p, b) > radius);
    p.novaCooldown = this.novaMax();
    this.shake = 10;
    this.flash = 0.1;
    this.audio.pulse();
    this.particleBurst(p.x, p.y, this.sector.color, 35, 450);
    this.emit();
  }

  selectUpgrade(id) {
    if (this.status !== "upgrade" || !this.choices.some((u) => u.id === id))
      return;
    this.upgrades[id] = this.upgrade(id) + 1;
    if (id === "vitality") {
      this.player.maxHp += 25;
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 35);
    }
    this.choices = [];
    this.status = "running";
    this.player.invincible = Math.max(this.player.invincible, 1.5);
    this.audio.level();
    this.announcement = "A LITTLE MORE DANGEROUS";
    this.announcementTimer = 2;
    this.emit();
  }

  movementInput() {
    return {
      x:
        (this.keys.has("d") || this.keys.has("arrowright") ? 1 : 0) -
        (this.keys.has("a") || this.keys.has("arrowleft") ? 1 : 0) +
        this.joystick.x,
      y:
        (this.keys.has("s") || this.keys.has("arrowdown") ? 1 : 0) -
        (this.keys.has("w") || this.keys.has("arrowup") ? 1 : 0) +
        this.joystick.y,
    };
  }

  frame = (now) => {
    if (this.destroyed) return;
    const dt = this.lastFrame
      ? Math.min((now - this.lastFrame) / 1000, 0.04)
      : 0.016;
    this.lastFrame = now;
    if (this.status === "running") this.update(dt);
    this.render(now / 1000);
    this.emitTime += dt;
    if (this.emitTime > 0.09) {
      this.emitTime = 0;
      this.emit();
    }
    this.raf = requestAnimationFrame(this.frame);
  };

  update(dt) {
    const p = this.player;
    this.time += dt;
    this.waveTime += dt;
    this.announcementTimer = Math.max(0, this.announcementTimer - dt);
    if (this.tutorialStep === 0 && this.time > 6) {
      this.tutorialStep = 1;
      if (this.level === 1) {
        this.announcement = "COLLECT GLOWING ENERGY // EVOLVE YOUR BUILD";
        this.announcementTimer = 4;
      }
    }
    if (this.tutorialStep === 1 && this.time > 13) {
      this.tutorialStep = 2;
      this.announcement = "DASH THROUGH DANGER // PULSE TO MAKE ROOM";
      this.announcementTimer = 4;
    }
    this.flash = Math.max(0, this.flash - dt);
    this.shake *= Math.pow(0.025, dt);
    p.invincible = Math.max(0, p.invincible - dt);
    p.dashCooldown = Math.max(0, p.dashCooldown - dt);
    p.novaCooldown = Math.max(0, p.novaCooldown - dt);
    p.regenCooldown=Math.max(0,p.regenCooldown-dt);
    if(p.regenTime>0){const step=Math.min(dt,p.regenTime);p.regenTime-=step;p.hp=Math.min(p.maxHp,p.hp+(6+3*this.upgrade("regen"))*step)}
    const input = this.movementInput();
    const inputLength = Math.hypot(input.x, input.y);
    p.moving = inputLength > 0.08;
    if (p.dashTime > 0) {
      p.dashTime -= dt;
      this.moveEntity(p, p.dashX * 1050 * dt, p.dashY * 1050 * dt, p.radius);
      this.particles.push({
        x: p.x,
        y: p.y,
        vx: 0,
        vy: 0,
        life: 0.22,
        max: 0.22,
        size: 16,
        color: this.sector.color,
        kind: 2,
      });
    } else if (p.moving) {
      const speed = p.speed * (1 + this.upgrade("speed") * 0.12);
      this.moveEntity(
        p,
        (input.x / Math.max(1, inputLength)) * speed * dt,
        (input.y / Math.max(1, inputLength)) * speed * dt,
        p.radius,
      );
      p.stride += dt * 14;
      if (Math.random() < dt * 10)
        this.particles.push({
          x: p.x,
          y: p.y + 8,
          vx: random(-10, 10),
          vy: random(-10, 10),
          life: 0.45,
          max: 0.45,
          size: 3,
          color: "#839282",
          kind: 0,
        });
    }

    this.pointer = {
      x: (this.mouse.x - this.width / 2) / this.scale + this.camera.x,
      y: (this.mouse.y - this.height / 2) / this.scale + this.camera.y,
    };
    let target = null;
    let nearest = Math.min(
      720,
      Math.max(280, (this.width / this.scale) * 0.48),
    );
    for (const e of this.enemies) {
      if (e.dead) continue;
      const distance = dist(p, e);
      if (distance < nearest) {
        nearest = distance;
        target = e;
      }
    }
    if (this.mouse.down)
      p.angle = Math.atan2(this.pointer.y - p.y, this.pointer.x - p.x);
    else if (target && this.mobileAuto) p.angle = Math.atan2(target.y - p.y, target.x - p.x);
    else if (p.moving)
      p.angle +=
        Math.atan2(
          Math.sin(Math.atan2(input.y, input.x) - p.angle),
          Math.cos(Math.atan2(input.y, input.x) - p.angle),
        ) * Math.min(1, dt * 10);

    this.shotTimer -= dt;
    if (((target && this.mobileAuto) || this.mouse.down) && this.shotTimer <= 0) this.shoot();

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && this.enemies.length < 110) {
      const count = Math.max(
        2,
        Math.min(9, Math.floor((1.6 + this.wave * 0.35) * this.difficulty.count)),
      );
      for (let i = 0; i < count; i++) this.spawnEnemy();
      this.spawnTimer =
        Math.max(0.48, 1.6 - this.wave * 0.065) / this.difficulty.count;
    }
    if (
      (this.wave % 5 === 0) &&
      !this.bossSpawned &&
      this.waveTime > 1.5
    ) {
      this.spawnEnemy("boss");
      this.bossSpawned = true;
      this.announcement =
        this.wave === this.maxWaves
          ? "THE OVERSEER // FINAL CONTACT"
          : "WARNING // THE WARDEN APPROACHES";
      this.announcementTimer = 5;
      this.shake = 8;
      this.audio.wave();
    }
    const liveBoss = this.enemies.some((e) => e.type === "boss" && !e.dead);
    if (this.waveTime >= this.waveDuration && !liveBoss && (this.wave%5!==0||this.bossSpawned)) {
      this.clearedWaves=this.wave;
      if (this.wave >= this.maxWaves) {
        this.finish(true);
        return;
      }
      this.wave++;
      this.waveTime = 0;
      this.bossSpawned = false;

      for (const pickup of this.pickups)
        if (pickup.type === "xp") pickup.magnetized = true;
      this.announcement =
        this.wave % 5 === 0
          ? `WAVE ${this.wave.toString().padStart(2, "0")} // SOMETHING IS COMING`
          : `WAVE ${this.wave.toString().padStart(2, "0")} // STAY IN THE FIGHT`;
      this.announcementTimer = 3;
      this.score += 150 * this.wave;
      this.audio.wave();
    }

    this.updateEnemies(dt);
    this.updateBullets(dt);
    this.updatePickups(dt);
    this.updateEffects(dt);
    this.updateDrones(dt);
    this.enemies = this.enemies.filter((e) => !e.dead);
    this.camera.x += (p.x - this.camera.x) * Math.min(1, dt * 6);
    this.camera.y += (p.y - this.camera.y) * Math.min(1, dt * 6);
    this.camera.x = clamp(
      this.camera.x,
      this.width / this.scale / 2 - 60,
      WORLD_W - this.width / this.scale / 2 + 60,
    );
    this.camera.y = clamp(
      this.camera.y,
      this.height / this.scale / 2 - 60,
      WORLD_H - this.height / this.scale / 2 + 60,
    );

    if (this.xp >= this.xpNeed && this.status === "running") this.levelUp();
  }

  shoot() {
    const p = this.player;
    const w = this.weapon;
    if(w.global){for(const enemy of [...this.enemies])if(!enemy.dead)this.damageEnemy(enemy,w.damage,false);this.shotTimer=w.interval/(this.power("rapid")?2:1);this.audio.shoot(true);return;}
    const count = Math.min(12,w.pellets + this.upgrade("multishot"));
    const spread = w.spread + this.upgrade("multishot") * 0.1;
    for (let i = 0; i < count; i++) {
      const angle =
        p.angle +
        (count > 1
          ? (i / (count - 1) - 0.5) * spread
          : random(-spread / 2, spread / 2));
      const critical = Math.random() < 0.05 + this.upgrade("crit") * 0.12;
      const damage =
        w.damage *
        (1 + this.upgrade("damage") * 0.2 + this.upgrade("size") * 0.1) *
        (critical ? 2 : 1);
      this.bullets.push({
        x: p.x + Math.cos(p.angle) * 23,
        y: p.y + Math.sin(p.angle) * 23,
        vx: Math.cos(angle) * w.speed,
        vy: Math.sin(angle) * w.speed,
        life: w.id === "scatter" ? 0.62 : 1.3,
        damage,
        radius:
          (w.id === "nova" ? 7 : w.id === "longshot" ? 3 : 3) *
          (1 + this.upgrade("size") * 0.35),
        pierce: w.pierce + this.upgrade("pierce"),
        enemy: false,
        color: critical ? "#ffffff" : w.color,
        hit: [],
        critical,
        explosive: w.id === "nova" || !!w.explosive,
      });
    }
    this.shotTimer = Math.max(.035,w.interval/(this.power("rapid")?2:1) * Math.pow(0.85, this.upgrade("firerate")));
    this.audio.shoot(
      w.id === "nova" || w.id === "scatter" || w.id === "longshot",
    );
    this.particleBurst(
      p.x + Math.cos(p.angle) * 26,
      p.y + Math.sin(p.angle) * 26,
      w.color,
      3,
      90,
    );
    if (w.id === "scatter" || w.id === "nova")
      this.shake = Math.max(this.shake, 2.5);
  }

  spawnEnemy(forceType, position) {
    let type = forceType || "crawler";
    if (!forceType) {
      const roll = Math.random();
      if(this.wave>=32&&roll<.09)type="titan";
      else if(this.wave>=26&&roll<.12)type="mender";
      else if(this.wave>=22&&roll<.15)type="artillery";
      else if(this.wave>=18&&roll<.19)type="stalker";
      else if(this.wave>=15&&roll<.24)type="herald";
      else if(this.wave>=12&&roll<.17)type="guardian";
      else if(this.wave>=9&&roll<.25)type="bomber";
      else if(this.wave>=7&&roll<.32)type="sentinel";
      else if(this.wave>=5&&roll<.39)type="charger";
      else if(this.wave>=3&&roll<.46)type="wisp";
      else if (this.wave >= 7 && roll < 0.55) type = "splitter";
      else if (this.wave >= 4 && roll < 0.63) type = "brute";
      else if (this.wave >= 3 && roll < 0.73) type = "spitter";
      else if (this.wave >= 2 && roll < 0.86) type = "runner";
    }
    const angle = random(0, TAU);
    const radius = random(560, 790);
    const pos = position || {
      x: clamp(this.player.x + Math.cos(angle) * radius, 90, WORLD_W - 90),
      y: clamp(this.player.y + Math.sin(angle) * radius, 90, WORLD_H - 90),
    };
    const stats = {
      crawler: [32, 72, 14, 13],
      runner: [25, 142, 12, 11],
      spitter: [44, 64, 15, 14],
      brute: [175, 48, 26, 24],
      splitter: [95, 80, 18, 19],
      fragment: [18, 160, 8, 8],
      charger:[65,94,19,15],sentinel:[86,52,16,20],wisp:[19,172,9,9],bomber:[115,60,20,22],guardian:[260,46,28,28],herald:[155,53,21,24],
      stalker:[140,122,25,18],artillery:[220,42,28,23],mender:[260,60,12,21],titan:[850,49,43,37],
      boss: [1800+this.wave*145, 54, 32, 49],
    };
    const [hp, speed, damage, bodyRadius] = stats[type];
    const scale = type === "boss" ? 1 : 1 + (this.wave - 1) * 0.11;
    const elite =
      type !== "boss" &&
      type !== "fragment" &&
      this.wave >= 6 &&
      Math.random() < 0.1;
    const health = hp * scale * this.difficulty.health * (elite ? 2.2 : 1);
    const collisionRadius = bodyRadius * (elite ? 1.2 : 1);
    const spawn = this.safeSpawn(pos, collisionRadius);
    this.enemies.push({
      ...spawn,
      id: ++this.enemyId,
      type,
      hp: health,
      maxHp: health,
      radius: collisionRadius,
      speed: speed * (1 + this.wave * 0.018) * (elite ? 1.15 : 1),
      damage: damage * this.difficulty.damage,
      angle: 0,
      attack: random(1, 3),
      hit: 0,
      phase: random(0, TAU),
      dead: false,
      vx: 0,
      vy: 0,
      elite,
    });
    if (!position)
      this.rings.push({
        ...spawn,
        radius: 30,
        max: 48,
        life: 0.6,
        color: "#dd806c",
        width: 1,
      });
  }

  safeSpawn(desired, radius) {
    const bounded = (x, y) => ({
      x: clamp(x, 56 + radius, WORLD_W - 56 - radius),
      y: clamp(y, 56 + radius, WORLD_H - 56 - radius),
    });
    const point = bounded(desired.x, desired.y);
    if (!this.collides(point.x, point.y, radius)) return point;
    // A local spiral preserves spawn locations while keeping even large bosses out of cover.
    for (let i = 0; i < 120; i++) {
      const angle = i * 2.39996;
      const distance = 18 + Math.floor(i / 7) * 19;
      const candidate = bounded(
        desired.x + Math.cos(angle) * distance,
        desired.y + Math.sin(angle) * distance,
      );
      if (!this.collides(candidate.x, candidate.y, radius + 2))
        return candidate;
    }
    return { x: WORLD_W / 2, y: WORLD_H / 2 };
  }

  updateEnemies(dt) {
    const p = this.player;
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      if (e.dead) continue;
      e.hit = Math.max(0, e.hit - dt);
      e.phase += dt * 5;
      e.attack -= dt;
      e.angle = Math.atan2(p.y - e.y, p.x - e.x);
      const distance = dist(e, p);
      let speed = e.speed;
      if (["spitter","sentinel","herald","artillery","mender"].includes(e.type) && distance < 350)
        speed = distance < 230 ? -e.speed * 0.7 : 0;
      if(e.type==="wisp"){e.angle+=Math.sin(e.phase*2)*.6}
      if(e.type==="charger"&&e.attack<=0&&distance<430){e.vx+=Math.cos(e.angle)*410;e.vy+=Math.sin(e.angle)*410;e.attack=3.8;this.rings.push({x:e.x,y:e.y,radius:10,max:48,life:.45,color:"#efb875",width:2})}
      if (e.type === "boss") {
        if (e.attack <= 0) {
          const secondPhase = e.hp < e.maxHp * 0.5;
          const count = secondPhase ? 18 : 12;
          for (let j = 0; j < count; j++)
            this.enemyBullet(
              e,
              (j / count) * TAU + e.phase * 0.1,
              155 + (secondPhase ? 40 : 0),
              13,
              6,
            );
          for (let j = -1; j <= 1; j++)
            this.enemyBullet(e, e.angle + j * 0.16, 270, 18, 5);
          this.rings.push({
            x: e.x,
            y: e.y,
            radius: e.radius,
            max: 130,
            life: 0.75,
            color: "#ed826c",
            width: 2,
          });
          e.attack = secondPhase ? 2.4 : 3.4;
          if (secondPhase) {
            e.vx += Math.cos(e.angle) * 450;
            e.vy += Math.sin(e.angle) * 450;
          }
        }
      } else if(e.type==="stalker"&&e.attack<=0&&distance<500){e.vx+=Math.cos(e.angle)*580;e.vy+=Math.sin(e.angle)*580;e.attack=3.2}
      else if(e.type==="artillery"&&e.attack<=0&&distance<850){for(let j=-3;j<=3;j++)this.enemyBullet(e,e.angle+j*.16,260,15,5);e.attack=3.6}
      else if(e.type==="mender"&&e.attack<=0){for(const other of this.enemies)if(other!==e&&!other.dead&&dist(e,other)<190)other.hp=Math.min(other.maxHp,other.hp+other.maxHp*.08);e.attack=4}
      else if(e.type==="titan"&&e.attack<=0&&distance<600){for(let k=0;k<10;k++)this.enemyBullet(e,k*TAU/10,190,18,6);e.attack=3.6}
      else if(e.type==="sentinel"&&e.attack<=0&&distance<700){for(let j=-1;j<=1;j++)this.enemyBullet(e,e.angle+j*.18,245,12,4);e.attack=3.2}
      else if(e.type==="herald"&&e.attack<=0&&distance<750){this.enemyBullet(e,e.angle,290,16,5);if(this.enemies.length<105)this.spawnEnemy("wisp",{x:e.x+20,y:e.y+20});e.attack=5.2}
      else if (e.type === "spitter" && e.attack <= 0 && distance < 700) {
        this.enemyBullet(e, e.angle, 220, 12, 5);
        e.attack = 2.2 + random(0, 0.7);
      }
      let moveX = Math.cos(e.angle) * speed * dt + e.vx * dt;
      let moveY = Math.sin(e.angle) * speed * dt + e.vy * dt;
      e.vx *= Math.pow(0.015, dt);
      e.vy *= Math.pow(0.015, dt);
      for (let j = i + 1; j < this.enemies.length; j++) {
        const other = this.enemies[j];
        if (other.dead) continue;
        const dx = e.x - other.x;
        const dy = e.y - other.y;
        const min = (e.radius + other.radius) * 0.85;
        if (Math.abs(dx) > min || Math.abs(dy) > min) continue;
        const d = Math.hypot(dx, dy);
        if (d < min && d > 0.1) {
          const push = (min - d) * dt * 2.5;
          moveX += (dx / d) * push;
          moveY += (dy / d) * push;
          this.moveEntity(
            other,
            -(dx / d) * push,
            -(dy / d) * push,
            other.radius,
          );
        }
      }
      const oldX = e.x;
      const oldY = e.y;
      this.moveEntity(e, moveX, moveY, e.radius);
      // Slide around cover instead of letting a whole swarm get stuck behind it.
      if (
        Math.abs(e.x - oldX) + Math.abs(e.y - oldY) <
          Math.abs(speed * dt) * 0.2 &&
        Math.abs(speed) > 1
      ) {
        this.moveEntity(
          e,
          Math.cos(e.angle + Math.PI / 2) * e.speed * dt,
          Math.sin(e.angle + Math.PI / 2) * e.speed * dt,
          e.radius,
        );
      }
      if (distance < e.radius + p.radius && p.invincible <= 0) {
        this.hurtPlayer(e.damage);
        const knock = Math.atan2(p.y - e.y, p.x - e.x);
        this.moveEntity(
          p,
          Math.cos(knock) * 25,
          Math.sin(knock) * 25,
          p.radius,
        );
        e.vx -= Math.cos(knock) * 160;
        e.vy -= Math.sin(knock) * 160;
      }
    }
  }

  enemyBullet(
    e,
    angle,
    speed,
    damage,
    radius,
  ) {
    this.bullets.push({
      x: e.x + Math.cos(angle) * (e.radius + 5),
      y: e.y + Math.sin(angle) * (e.radius + 5),
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 5,
      damage: damage * this.difficulty.damage,
      radius,
      pierce: 0,
      enemy: true,
      color: e.type === "boss" ? "#ed826c" : "#c29ce8",
      hit: [],
      critical: false,
      explosive: false,
    });
  }

  updateBullets(dt) {
    for (const b of this.bullets) {
      if (b.life <= 0) continue;
      const steps = Math.max(1, Math.ceil((Math.hypot(b.vx, b.vy) * dt) / 15));
      for (let step = 0; step < steps && b.life > 0; step++) {
        b.x += (b.vx * dt) / steps;
        b.y += (b.vy * dt) / steps;
        if (
          b.x < 42 ||
          b.x > WORLD_W - 42 ||
          b.y < 42 ||
          b.y > WORLD_H - 42 ||
          this.collides(b.x, b.y, b.radius)
        ) {
          b.life = 0;
          if (b.explosive) this.explode(b);
          else this.particleBurst(b.x, b.y, b.color, 2, 55);
          break;
        }
        if (b.enemy) {
          if (
            this.player.invincible <= 0 &&
            dist(b, this.player) < b.radius + this.player.radius
          ) {
            this.hurtPlayer(b.damage);
            b.life = 0;
          }
        } else {
          for (const e of this.enemies) {
            if (e.dead || b.hit.includes(e.id)) continue;
            if (
              Math.abs(b.x - e.x) > b.radius + e.radius ||
              Math.abs(b.y - e.y) > b.radius + e.radius
            )
              continue;
            if (dist(b, e) < b.radius + e.radius) {
              this.damageEnemy(e, b.damage, b.critical);
              b.hit.push(e.id);
              if (this.weapon.id === "arc" || this.weapon.chain)
                this.chainLightning(e, b.damage * 0.7);
              if (b.explosive) {
                this.explode(b);
                b.life = 0;
                break;
              }
              if (b.pierce <= 0) {
                b.life = 0;
                break;
              }
              b.pierce--;
            }
          }
        }
      }
      b.life -= dt;
      if (b.explosive && b.life <= 0 && b.life > -0.1 && !b.hit.includes(-1)) {
        this.explode(b);
      }
    }
    this.bullets = this.bullets.filter((b) => b.life > 0);
  }

  explode(b) {
    if (b.hit.includes(-1)) return;
    b.hit.push(-1);
    const radius = 100 * (1 + this.upgrade("size") * 0.15);
    this.rings.push({
      x: b.x,
      y: b.y,
      radius: 8,
      max: radius,
      life: 0.4,
      color: b.color,
      width: 4,
    });
    this.particleBurst(b.x, b.y, b.color, 22, 250);
    for (const e of this.enemies)
      if (!e.dead && dist(b, e) < radius + e.radius && !b.hit.includes(e.id))
        this.damageEnemy(e, b.damage * 0.85, b.critical);
    this.shake = Math.max(this.shake, 4);
  }

  chainLightning(start, damage) {
    const hit = new Set([start.id]);
    let from = start;
    for (let jump = 0; jump < 3; jump++) {
      let next = null;
      let nearest = 165;
      for (const e of this.enemies) {
        if (e.dead || hit.has(e.id)) continue;
        const distance = dist(from, e);
        if (distance < nearest) {
          nearest = distance;
          next = e;
        }
      }
      if (!next) break;
      const points = [{ x: from.x, y: from.y }];
      for (let i = 1; i < 5; i++)
        points.push({
          x: from.x + ((next.x - from.x) * i) / 5 + random(-12, 12),
          y: from.y + ((next.y - from.y) * i) / 5 + random(-12, 12),
        });
      points.push({ x: next.x, y: next.y });
      this.bolts.push({ points, life: 0.18, color: this.weapon.color });
      this.damageEnemy(next, damage, false);
      hit.add(next.id);
      from = next;
      damage *= 0.8;
    }
  }

  damageEnemy(e, damage, critical) {
    if(e.type==="guardian")damage*=.72;
    if (e.dead) return;
    e.hp -= damage;
    e.hit = 0.1;
    if (this.settings.damageNumbers && this.texts.length < 65)
      this.texts.push({
        x: e.x + random(-8, 8),
        y: e.y - e.radius - 5,
        text: Math.round(damage).toString(),
        life: 0.65,
        color: critical ? "#e2f9a4" : "#dde3d7",
        big: critical,
      });
    this.particleBurst(e.x, e.y, this.enemyColor(e), 3, 100);
    if (Math.random() < 0.2) this.audio.hit();
    if (e.hp > 0) return;
    e.dead = true;
    this.kills++;
    this.score +=
      (e.type === "boss" ? 2500 : e.type === "brute" ? 45 : 15) *
      (e.elite ? 3 : 1);
    this.particleBurst(
      e.x,
      e.y,
      this.enemyColor(e),
      e.type === "boss" ? 70 : e.type === "brute" ? 20 : 10,
      e.type === "boss" ? 360 : 150,
    );
    let xpValue =
      e.type === "boss"
        ? 95
        : e.type === "brute"
          ? 8
          : e.type === "splitter"
            ? 6
            : e.type === "runner"
              ? 3
              : 2;
    if (e.elite) xpValue *= 3;
    this.pickups.push({
      x: e.x,
      y: e.y,
      type: "xp",
      value: xpValue,
      radius: xpValue > 10 ? 7 : 4,
      phase: random(0, TAU),
    });
    if (Math.random() < 0.045 || e.type === "boss")
      this.pickups.push({
        x: e.x + 15,
        y: e.y,
        type: "health",
        value: e.type === "boss" ? 40 : 18,
        radius: 8,
        phase: 0,
      });
    if (
      this.upgrade("lifesteal") > 0 &&
      Math.random() < this.upgrade("lifesteal") * 0.2
    )
      this.pickups.push({x:e.x,y:e.y,type:"health",value:4,radius:6,phase:0});
    if(e.type==="bomber")for(let i=0;i<8;i++)this.enemyBullet(e,i*TAU/8,185,9,4);
    if (e.type === "splitter") {
      this.spawnEnemy("fragment", { x: e.x - 13, y: e.y });
      this.spawnEnemy("fragment", { x: e.x + 13, y: e.y });
    }
    if (e.type === "boss") {
      this.bosses++;
      this.shake = 16;
      this.flash = 0.2;
      this.announcement =
        this.wave === this.maxWaves
          ? "THREAT ELIMINATED // HOLD FOR EXTRACTION"
          : "WARDEN DOWN // KEEP GOING";
      this.announcementTimer = 4;
      this.rings.push({
        x: e.x,
        y: e.y,
        radius: 30,
        max: 400,
        life: 1.2,
        color: "#ed9d76",
        width: 5,
      });
      this.bullets = this.bullets.filter((b) => !b.enemy);
      this.audio.pulse();
    }
    if (this.pickups.length > 280) {
      const first = this.pickups.find((p) => p.type === "xp");
      if (first) {
        this.xp += first.value * (1 + this.upgrade("xp") * 0.2);
        this.pickups.splice(this.pickups.indexOf(first), 1);
      }
    }
  }

  hurtPlayer(damage) {
    if(this.power("shield"))return;
    if (this.status !== "running" || this.player.invincible > 0) return;
    const actual = damage * Math.pow(0.88, this.upgrade("armor"));
    this.player.hp = Math.max(0, this.player.hp - actual);
    this.player.invincible = 0.85;
    this.shake = 8;
    this.flash = 0.12;
    this.audio.hurt();
    this.particleBurst(this.player.x, this.player.y, "#e88a75", 13, 160);
    if(this.player.hp<=0&&this.power("revive")&&!this.revived){this.revived=true;this.player.hp=this.player.maxHp;this.player.invincible=4;this.announcement="SECOND LIFE · RESTORED";this.announcementTimer=3}
    else if (this.player.hp <= 0) this.finish(false);
    this.emit();
  }

  updatePickups(dt) {
    const p = this.player;
    const range = this.power("magnet")?3200:100 * (1 + this.upgrade("magnet") * 0.7);
    this.pickups = this.pickups.filter((pickup) => {
      pickup.phase += dt * 3;
      const distance = dist(pickup, p);
      if (distance < range || (pickup.type === "health" && distance < 52)) {
        pickup.magnetized = true;
      }
      if (pickup.magnetized) {
        const speed = Math.max(190, 650 * (1 - distance / (range + 100)));
        const step = Math.min(distance, speed * dt);
        pickup.x += ((p.x - pickup.x) / Math.max(1, distance)) * step;
        pickup.y += ((p.y - pickup.y) / Math.max(1, distance)) * step;
      }
      if (distance < 21) {
        if (pickup.type === "xp") {
          this.xp += pickup.value * (1 + this.upgrade("xp") * 0.2);
          this.audio.pickup();
        } else {
          p.hp = Math.min(p.maxHp, p.hp + pickup.value);
          this.texts.push({
            x: p.x,
            y: p.y - 30,
            text: `+${pickup.value} HP`,
            life: 1,
            color: "#bae2a3",
            big: true,
          });
          this.audio.tone(500, 0.2, "sine", 0.1, 850);
        }
        return false;
      }
      return true;
    });
  }

  levelUp() {
    this.xp -= this.xpNeed;
    this.level++;
    this.xpNeed = Math.floor(
      14 + (this.level - 1) * 8 + Math.pow(this.level, 1.35),
    );

    const pool = UPGRADES.filter((u) => this.upgrade(u.id) < u.max);
    if (pool.length === 0) {
      this.player.hp = this.player.maxHp;
      return;
    }
    const choices = [];
    while (choices.length < Math.min(3, pool.length)) {
      const weighted = pool.filter((u) => !choices.includes(u));
      const weights = weighted.map((u) =>
        u.rarity === "legendary" ? 0.55 : u.rarity === "rare" ? 1 : 2,
      );
      let roll = Math.random() * weights.reduce((a, b) => a + b, 0);
      let pick = weighted[weighted.length - 1];
      for (let i = 0; i < weighted.length; i++) {
        roll -= weights[i];
        if (roll <= 0) {
          pick = weighted[i];
          break;
        }
      }
      choices.push(pick);
    }
    this.choices = choices;
    this.status = "upgrade";
    this.keys.clear();
    this.mouse.down = false;
    this.audio.level();
    this.emit();
  }

  updateDrones(dt) {
    const count = this.upgrade("orbitals");
    if (!count) return;
    this.orbitAngle += dt * 2.6;
    this.droneHitTimer -= dt;
    if (this.droneHitTimer > 0) return;
    this.droneHitTimer = 0.18;
    for (let i = 0; i < count; i++) {
      const angle = this.orbitAngle + (i / count) * TAU;
      const drone = {
        x: this.player.x + Math.cos(angle) * 74,
        y: this.player.y + Math.sin(angle) * 74,
      };
      for (const e of this.enemies)
        if (!e.dead && dist(drone, e) < 13 + e.radius)
          this.damageEnemy(e, 18 * (1 + this.upgrade("damage") * 0.2), false);
    }
  }

  updateEffects(dt) {
    for (const particle of this.particles) {
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vx *= Math.pow(0.08, dt);
      particle.vy *= Math.pow(0.08, dt);
      particle.life -= dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0).slice(-650);
    for (const text of this.texts) {
      text.y -= dt * 38;
      text.life -= dt;
    }
    this.texts = this.texts.filter((t) => t.life > 0);
    for (const ring of this.rings) {
      ring.radius += (ring.max - ring.radius) * dt * 7;
      ring.life -= dt;
    }
    this.rings = this.rings.filter((r) => r.life > 0);
    for (const bolt of this.bolts) bolt.life -= dt;
    this.bolts = this.bolts.filter((b) => b.life > 0);
  }

  particleBurst(
    x,
    y,
    color,
    count,
    speed,
  ) {
    if (!this.settings.particles) count = Math.ceil(count * 0.2);
    for (let i = 0; i < count; i++) {
      const angle = random(0, TAU);
      const velocity = random(speed * 0.15, speed);
      const life = random(0.16, 0.55);
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity,
        life,
        max: life,
        size: random(1, 3.5),
        color,
        kind: 0,
      });
    }
  }

  collides(x, y, radius) {
    for (const o of this.obstacles) {
      if (
        x + radius < o.x ||
        x - radius > o.x + o.w ||
        y + radius < o.y ||
        y - radius > o.y + o.h
      )
        continue;
      const dx = x - clamp(x, o.x, o.x + o.w);
      const dy = y - clamp(y, o.y, o.y + o.h);
      if (dx * dx + dy * dy < radius * radius) return true;
    }
    return false;
  }

  moveEntity(entity, dx, dy, radius) {
    const nx = clamp(entity.x + dx, 55 + radius, WORLD_W - 55 - radius);
    if (!this.collides(nx, entity.y, radius)) entity.x = nx;
    const ny = clamp(entity.y + dy, 55 + radius, WORLD_H - 55 - radius);
    if (!this.collides(entity.x, ny, radius)) entity.y = ny;
  }

  finish(victory) {
    if (this.ended) return;
    this.ended = true;
    this.status = victory ? "victory" : "gameover";
    if (victory) {
      this.audio.victory();
      this.score += 10000;
    } else this.audio.death();
    const record = {
      ...this.config,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      date: new Date().toISOString(),
      kills: this.kills,
      wave: this.wave,
      level: this.level,
      time: this.time,
      score: Math.floor(this.score * this.difficulty.reward),
      credits: 0,
      clearedWaves:this.clearedWaves, maxWaves:this.maxWaves, abandoned:this.abandoned, sandbox:!!this.config.sandbox,
      victory,
      bosses: this.bosses,
    };
    this.onEnd(record);
    this.emit();
  }

  emit() {
    const boss = this.enemies.find((e) => e.type === "boss" && !e.dead);
    this.onUpdate({
      status: this.status,
      hp: this.player.hp,
      maxHp: this.player.maxHp,
      xp: this.xp,
      xpNeed: this.xpNeed,
      level: this.level,
      wave: this.wave,
      waveTime: this.waveTime,
      waveDuration: this.waveDuration,
      kills: this.kills,
      time: this.time,
      score: Math.floor(this.score * this.difficulty.reward),
      dash: this.player.dashCooldown,
      dashMax: this.dashMax(),
      nova: this.player.novaCooldown,
      novaMax: this.novaMax(),
      regen:this.player.regenCooldown,regenTime:this.player.regenTime,regenMax:this.regenMax(),maxWaves:this.maxWaves,
      boss: boss
        ? {
            name: this.wave === this.maxWaves ? "THE OVERSEER" : "THE WARDEN",
            hp: boss.hp,
            maxHp: boss.maxHp,
          }
        : null,
      choices: this.choices,
      upgrades: { ...this.upgrades },
      announcement: this.announcementTimer > 0 ? this.announcement : "",
      bosses: this.bosses,
    });
  }

  buildMap() {
    this.map.width = WORLD_W;
    this.map.height = WORLD_H;
    const c = this.map.getContext("2d");
    const s = this.sector;
    c.fillStyle = s.floor;
    c.fillRect(0, 0, WORLD_W, WORLD_H);
    let seed = s.id === "outpost" ? 42 : s.id === "foundry" ? 123 : s.id==="void"?777:[...s.id].reduce((n,c)=>(n*31+c.charCodeAt(0))%2147483646,113)||1;
    const rng = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let x = 0; x < WORLD_W; x += 80)
      for (let y = 0; y < WORLD_H; y += 80) {
        c.fillStyle = rng() > 0.55 ? s.tile : s.floor;
        c.fillRect(x + 1, y + 1, 78, 78);
        c.strokeStyle = "#b4c9b024";
        c.lineWidth = 1;
        c.strokeRect(x + 1, y + 1, 78, 78);
        if (rng() > 0.85) {
          c.fillStyle = "#00000013";
          c.fillRect(x + 6, y + 6, 68, 68);
        }
        if (rng() > 0.84) {
          c.fillStyle = "#91a48920";
          c.fillRect(x + 5, y + 5, 3, 3);
          c.fillRect(x + 72, y + 72, 3, 3);
        }
      }
    if (this.floorTexture.complete && this.floorTexture.naturalWidth > 0) {
      const texture = document.createElement("canvas");
      texture.width = 640;
      texture.height = 640;
      texture.getContext("2d").drawImage(this.floorTexture, 0, 0, 640, 640);
      const pattern = c.createPattern(texture, "repeat");
      if (pattern) {
        c.globalAlpha = 0.19;
        c.fillStyle = pattern;
        c.fillRect(0, 0, WORLD_W, WORLD_H);
        c.globalAlpha = 1;
      }
    }
    c.fillStyle = "#0b100e22";
    c.fillRect(75, WORLD_H / 2 - 115, WORLD_W - 150, 230);
    c.fillRect(WORLD_W / 2 - 110, 75, 220, WORLD_H - 150);
    c.strokeStyle = `${s.color}19`;
    c.lineWidth = 2;
    c.setLineDash([18, 24]);
    for (const y of [WORLD_H / 2 - 113, WORLD_H / 2 + 113]) {
      c.beginPath();
      c.moveTo(85, y);
      c.lineTo(WORLD_W - 85, y);
      c.stroke();
    }
    for (const x of [WORLD_W / 2 - 108, WORLD_W / 2 + 108]) {
      c.beginPath();
      c.moveTo(x, 85);
      c.lineTo(x, WORLD_H - 85);
      c.stroke();
    }
    c.setLineDash([]);
    c.save();
    c.translate(WORLD_W / 2, WORLD_H / 2);
    c.strokeStyle = `${s.color}28`;
    c.lineWidth = 3;
    c.beginPath();
    c.arc(0, 0, 145, 0, TAU);
    c.stroke();
    c.lineWidth = 1;
    c.beginPath();
    c.arc(0, 0, 155, 0, TAU);
    c.stroke();
    for (let i = 0; i < 4; i++) {
      c.rotate(Math.PI / 2);
      c.fillStyle = `${s.color}35`;
      c.fillRect(130, -3, 40, 6);
    }
    c.font = '700 46px "Barlow Condensed", sans-serif';
    c.fillStyle = `${s.color}13`;
    c.textAlign = "center";
    c.fillText(`SECTOR ${s.number}`, 0, 15);
    c.font = "10px monospace";
    c.fillStyle = `${s.color}45`;
    c.fillText("EMERGENCY LANDING ZONE // KEEP CLEAR", 0, 54);
    c.restore();
    this.obstacles = [
      { x: 320, y: 270, w: 215, h: 110, kind: 0 },
      { x: 760, y: 380, w: 115, h: 185, kind: 1 },
      { x: 1460, y: 310, w: 240, h: 100, kind: 0 },
      { x: 1910, y: 460, w: 120, h: 175, kind: 1 },
      { x: 350, y: 1150, w: 110, h: 185, kind: 1 },
      { x: 740, y: 1320, w: 220, h: 95, kind: 0 },
      { x: 1490, y: 1250, w: 115, h: 175, kind: 1 },
      { x: 1870, y: 1160, w: 225, h: 110, kind: 0 },
      { x: 650, y: 700, w: 65, h: 65, kind: 2 },
      { x: 1670, y: 1000, w: 65, h: 65, kind: 2 },
      { x: 950, y: 650, w: 65, h: 65, kind: 2 },
      { x: 1380, y: 1080, w: 65, h: 65, kind: 2 },
      { x: 250, y: 720, w: 60, h: 135, kind: 2 },
      { x: 2100, y: 910, w: 60, h: 135, kind: 2 },
    ];
    if (s.id === "foundry")
      this.obstacles.push(
        { x: 1000, y: 1450, w: 370, h: 75, kind: 0 },
        { x: 1040, y: 230, w: 300, h: 65, kind: 0 },
      );
    if (s.id === "void")
      this.obstacles.push(
        { x: 540, y: 510, w: 90, h: 90, kind: 2 },
        { x: 1780, y: 1320, w: 90, h: 90, kind: 2 },
      );
    for (const o of this.obstacles) this.drawObstacle(c, o);
    c.strokeStyle = "#9eae7d15";
    c.lineWidth = 2;
    for (const o of this.obstacles.filter((item) => item.kind !== 2)) {
      const padding = 22;
      c.setLineDash([7, 6]);
      c.strokeRect(
        o.x - padding,
        o.y - padding,
        o.w + padding * 2,
        o.h + padding * 2,
      );
      c.setLineDash([]);
      c.font = "8px monospace";
      c.fillStyle = "#a5b68c36";
      c.textAlign = "left";
      c.fillText(
        o.kind === 0
          ? "POWER MODULE // KEEP CLEAR"
          : "RELAY TERMINAL // OFFLINE",
        o.x - padding,
        o.y - padding - 8,
      );
    }
    for (const point of [
      { x: 900, y: 900, angle: 0 },
      { x: 1500, y: 900, angle: Math.PI },
      { x: 1200, y: 600, angle: Math.PI / 2 },
      { x: 1200, y: 1200, angle: -Math.PI / 2 },
    ]) {
      c.save();
      c.translate(point.x, point.y);
      c.rotate(point.angle);
      c.strokeStyle = `${s.color}18`;
      c.lineWidth = 5;
      for (let i = 0; i < 3; i++) {
        c.beginPath();
        c.moveTo(-18 + i * 20, -22);
        c.lineTo(i * 20, 0);
        c.lineTo(-18 + i * 20, 22);
        c.stroke();
      }
      c.restore();
    }
    for (let i = 0; i < 135; i++) {
      const x = 80 + rng() * (WORLD_W - 160);
      const y = 80 + rng() * (WORLD_H - 160);
      c.save();
      c.translate(x, y);
      c.rotate(rng() * TAU);
      c.fillStyle = rng() > 0.5 ? "#78876f18" : "#050b0750";
      c.fillRect(-5, -2, 3 + rng() * 15, 2 + rng() * 5);
      c.restore();
    }
    c.strokeStyle = s.wall;
    c.lineWidth = 46;
    c.strokeRect(22, 22, WORLD_W - 44, WORLD_H - 44);
    c.strokeStyle = "#75806b45";
    c.lineWidth = 2;
    c.strokeRect(46, 46, WORLD_W - 92, WORLD_H - 92);
    for (let x = 100; x < WORLD_W; x += 160) {
      for (const y of [48, WORLD_H - 51]) {
        c.fillStyle = s.color;
        c.globalAlpha = 0.5;
        c.fillRect(x, y, 36, 3);
        c.globalAlpha = 1;
        const glow = c.createRadialGradient(x + 18, y, 0, x + 18, y, 55);
        glow.addColorStop(0, `${s.color}12`);
        glow.addColorStop(1, `${s.color}00`);
        c.fillStyle = glow;
        c.fillRect(x - 40, y - 55, 116, 110);
      }
    }
    c.font = 'bold 70px "Barlow Condensed", sans-serif';
    c.fillStyle = "#b7c4ad0c";
    c.fillText("DEAD SIGNAL", 140, WORLD_H - 145);
    c.font = "12px monospace";
    c.fillStyle = "#a5b29c30";
    c.fillText(
      "RELAY STATION // AUTHORIZED PERSONNEL ONLY",
      150,
      WORLD_H - 115,
    );
  }

  drawObstacle(c, o) {
    const s = this.sector;
    c.fillStyle = "#00000045";
    c.fillRect(o.x + 12, o.y + 16, o.w + 5, o.h + 5);
    c.fillStyle = "#0e1512";
    c.fillRect(o.x - 3, o.y - 3, o.w + 6, o.h + 10);
    c.fillStyle = s.wall;
    c.fillRect(o.x, o.y, o.w, o.h);
    c.fillStyle = "#b5c2a512";
    c.fillRect(o.x, o.y, o.w, 4);
    c.fillStyle = "#00000030";
    c.fillRect(o.x, o.y + o.h - 8, o.w, 8);
    c.strokeStyle = "#c6e2c5a0";
    c.lineWidth = 2;
    c.strokeRect(o.x + 6, o.y + 6, o.w - 12, o.h - 12);
    if (o.kind === 0) {
      c.fillStyle = "#101713";
      c.fillRect(o.x + 13, o.y + 18, o.w - 26, o.h - 36);
      c.strokeStyle = "#465342";
      c.lineWidth = 2;
      for (let x = o.x + 18; x < o.x + o.w - 15; x += 9) {
        c.beginPath();
        c.moveTo(x, o.y + 20);
        c.lineTo(x, o.y + o.h - 20);
        c.stroke();
      }
      c.fillStyle = s.color;
      c.globalAlpha = 0.6;
      c.fillRect(o.x + 15, o.y + o.h - 11, 25, 3);
      c.globalAlpha = 1;
    } else if (o.kind === 1) {
      c.fillStyle = "#131b16";
      c.fillRect(o.x + 14, o.y + 14, o.w - 28, 44);
      c.fillStyle = `${s.color}24`;
      c.fillRect(o.x + 19, o.y + 19, o.w - 38, 34);
      c.fillStyle = s.color;
      c.fillRect(o.x + 22, o.y + 24, 18, 2);
      c.fillRect(o.x + 22, o.y + 30, 30, 2);
      c.strokeStyle = "#74846a40";
      c.lineWidth = 2;
      c.beginPath();
      c.arc(o.x + o.w / 2, o.y + o.h - 57, 27, 0, TAU);
      c.stroke();
      c.beginPath();
      c.arc(o.x + o.w / 2, o.y + o.h - 57, 20, 0, TAU);
      c.stroke();
      c.fillStyle = "#142018";
      c.fillRect(o.x + o.w / 2 - 3, o.y + o.h - 77, 6, 40);
    } else {
      c.strokeStyle = "#6f7a6240";
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(o.x + 9, o.y + 9);
      c.lineTo(o.x + o.w - 9, o.y + o.h - 9);
      c.moveTo(o.x + o.w - 9, o.y + 9);
      c.lineTo(o.x + 9, o.y + o.h - 9);
      c.stroke();
      c.fillStyle = "#89927325";
      c.fillRect(o.x + o.w / 2 - 10, o.y + o.h / 2 - 6, 20, 12);
    }
  }

  enemyColor(e) {
    const entry=ENEMIES.find(x=>x.id===e.type);if(entry)return entry.color;
    return e.type === "runner"
      ? "#eac57c"
      : e.type === "spitter"
        ? "#bba0db"
        : e.type === "brute"
          ? "#dd8b62"
          : e.type === "splitter" || e.type === "fragment"
            ? "#9ac9b5"
            : e.type === "boss"
              ? "#f07865"
              : "#df8a75";
  }

  render(visualTime) {
    const c = this.ctx;
    const w = this.width;
    const h = this.height;
    if (w <= 0 || h <= 0) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.fillStyle = "#192720";
    c.fillRect(0, 0, w, h);
    c.save();
    const shake = this.settings.screenShake ? this.shake : 0;
    c.translate(w / 2 + random(-shake, shake), h / 2 + random(-shake, shake));
    c.scale(this.scale, this.scale);
    c.translate(-this.camera.x, -this.camera.y);
    const visibility = Number.isFinite(this.settings.visibility) ? clamp(this.settings.visibility,0,1) : 0.85;
    c.filter = `brightness(${0.9 + visibility * 0.85})`;
    c.drawImage(this.map, 0, 0);
    c.filter = "none";
    const view = {
      left: this.camera.x - w / this.scale / 2 - 100,
      top: this.camera.y - h / this.scale / 2 - 100,
      right: this.camera.x + w / this.scale / 2 + 100,
      bottom: this.camera.y + h / this.scale / 2 + 100,
    };
    const visible = (point) =>
      point.x > view.left &&
      point.x < view.right &&
      point.y > view.top &&
      point.y < view.bottom;

    // A soft pool of light keeps the moving player readable without flattening the arena.
    const light = c.createRadialGradient(
      this.player.x,
      this.player.y,
      30,
      this.player.x,
      this.player.y,
      390,
    );
    light.addColorStop(0, `${this.sector.color}18`);
    light.addColorStop(1, `${this.sector.color}00`);
    c.fillStyle = light;
    c.fillRect(this.player.x - 390, this.player.y - 390, 780, 780);

    for (const pickup of this.pickups) {
      if (!visible(pickup)) continue;
      const bob = Math.sin(pickup.phase) * 2;
      c.save();
      c.translate(pickup.x, pickup.y + bob);
      c.shadowBlur = pickup.type === "health" ? 12 : 8;
      c.shadowColor = pickup.type === "health" ? "#a4df93" : this.sector.color;
      if (pickup.type === "health") {
        c.fillStyle = "#24372a";
        c.strokeStyle = "#a4df93";
        c.lineWidth = 1;
        c.fillRect(-8, -8, 16, 16);
        c.strokeRect(-8, -8, 16, 16);
        c.fillStyle = "#a4df93";
        c.fillRect(-2, -5, 4, 10);
        c.fillRect(-5, -2, 10, 4);
      } else {
        c.fillStyle = pickup.value > 10 ? "#f0d47a" : this.sector.color;
        c.rotate(Math.PI / 4);
        c.fillRect(
          -pickup.radius / 2,
          -pickup.radius / 2,
          pickup.radius,
          pickup.radius,
        );
      }
      c.restore();
    }
    for (const ring of this.rings) {
      c.globalAlpha = Math.min(1, ring.life * 2);
      c.strokeStyle = ring.color;
      c.lineWidth = ring.width;
      c.beginPath();
      c.arc(ring.x, ring.y, Math.max(0, ring.radius), 0, TAU);
      c.stroke();
    }
    c.globalAlpha = 1;
    const sorted = this.enemies
      .filter((e) => visible(e))
      .sort((a, b) => a.y - b.y);
    let playerDrawn = false;
    for (const e of sorted) {
      if (!playerDrawn && e.y > this.player.y) {
        this.drawPlayer(c);
        playerDrawn = true;
      }
      this.drawEnemy(c, e);
    }
    if (!playerDrawn) this.drawPlayer(c);

    const drones = this.upgrade("orbitals");
    if (drones) {
      c.strokeStyle = `${this.sector.color}14`;
      c.lineWidth = 1;
      c.beginPath();
      c.arc(this.player.x, this.player.y, 74, 0, TAU);
      c.stroke();
      for (let i = 0; i < drones; i++) {
        const angle = this.orbitAngle + (i / drones) * TAU;
        const x = this.player.x + Math.cos(angle) * 74;
        const y = this.player.y + Math.sin(angle) * 74;
        c.save();
        c.translate(x, y);
        c.rotate(angle + Math.PI / 2);
        c.fillStyle = "#929f86";
        c.fillRect(-8, -5, 16, 10);
        c.fillStyle = this.sector.color;
        c.fillRect(-3, -2, 6, 4);
        c.shadowColor = this.sector.color;
        c.shadowBlur = 14;
        c.fillRect(-2, 5, 4, 4);
        c.restore();
      }
    }

    for (const b of this.bullets) {
      if (!visible(b)) continue;
      c.strokeStyle = b.color;
      c.fillStyle = b.color;
      c.lineWidth = b.radius * (b.enemy ? 1 : 1.2);
      c.lineCap = "round";
      c.shadowColor = b.color;
      c.shadowBlur = b.enemy ? 9 : 6;
      if (b.enemy || b.explosive) {
        c.beginPath();
        c.arc(b.x, b.y, b.radius, 0, TAU);
        c.fill();
      } else {
        const len = this.weapon.id === "longshot" ? 0.034 : 0.014;
        c.beginPath();
        c.moveTo(b.x - b.vx * len, b.y - b.vy * len);
        c.lineTo(b.x, b.y);
        c.stroke();
      }
      c.shadowBlur = 0;
    }
    c.lineCap = "butt";
    for (const bolt of this.bolts) {
      c.globalAlpha = Math.min(1, bolt.life * 8);
      c.strokeStyle = bolt.color;
      c.lineWidth = 2;
      c.shadowColor = bolt.color;
      c.shadowBlur = 8;
      c.beginPath();
      bolt.points.forEach((point, index) =>
        index === 0 ? c.moveTo(point.x, point.y) : c.lineTo(point.x, point.y),
      );
      c.stroke();
    }
    c.shadowBlur = 0;
    c.globalAlpha = 1;
    for (const particle of this.particles) {
      if (!visible(particle)) continue;
      c.globalAlpha =
        Math.max(0, particle.life / particle.max) *
        (particle.kind === 2 ? 0.3 : 1);
      c.fillStyle = particle.color;
      if (particle.kind === 2) {
        c.beginPath();
        c.arc(particle.x, particle.y, particle.size, 0, TAU);
        c.fill();
      } else
        c.fillRect(
          particle.x - particle.size / 2,
          particle.y - particle.size / 2,
          particle.size,
          particle.size,
        );
    }
    c.globalAlpha = 1;
    c.textAlign = "center";
    for (const text of this.texts) {
      c.globalAlpha = Math.min(1, text.life * 3);
      c.fillStyle = text.color;
      c.font = `${text.big ? "700 18" : "500 12"}px "IBM Plex Mono", monospace`;
      c.shadowColor = "#071009";
      c.shadowBlur = 3;
      c.fillText(text.text, text.x, text.y);
    }
    c.globalAlpha = 1;
    c.shadowBlur = 0;

    if (this.mouse.down && this.status === "running") {
      c.strokeStyle = `${this.sector.color}a0`;
      c.lineWidth = 1;
      c.beginPath();
      c.arc(this.pointer.x, this.pointer.y, 10, 0, TAU);
      c.stroke();
      c.beginPath();
      c.moveTo(this.pointer.x - 16, this.pointer.y);
      c.lineTo(this.pointer.x - 6, this.pointer.y);
      c.moveTo(this.pointer.x + 6, this.pointer.y);
      c.lineTo(this.pointer.x + 16, this.pointer.y);
      c.moveTo(this.pointer.x, this.pointer.y - 16);
      c.lineTo(this.pointer.x, this.pointer.y - 6);
      c.moveTo(this.pointer.x, this.pointer.y + 6);
      c.lineTo(this.pointer.x, this.pointer.y + 16);
      c.stroke();
    }
    c.restore();

    const vignette = c.createRadialGradient(
      w / 2,
      h / 2,
      Math.min(w, h) * 0.2,
      w / 2,
      h / 2,
      Math.max(w, h) * 0.63,
    );
    vignette.addColorStop(0, "#04090700");
    vignette.addColorStop(0.75, `rgba(4,9,7,${0.12*(1-visibility)})`);
    vignette.addColorStop(1, `rgba(4,9,7,${0.44*(1-visibility)})`);
    c.fillStyle = vignette;
    c.fillRect(0, 0, w, h);
    const fog = c.createLinearGradient(0, 0, 0, 180);
    fog.addColorStop(0, `rgba(7,12,9,${0.35*(1-visibility)})`);
    fog.addColorStop(1, "#070c0900");
    c.fillStyle = fog;
    c.fillRect(0, 0, w, 180);
    if (this.flash > 0) {
      c.fillStyle =
        this.player.hp < 30
          ? `rgba(180,55,35,${this.flash})`
          : `rgba(215,240,178,${this.flash * 0.4})`;
      c.fillRect(0, 0, w, h);
    }
    if (
      this.player.hp < this.player.maxHp * 0.25 &&
      this.status === "running"
    ) {
      c.strokeStyle = `rgba(220,80,60,${0.12 + Math.sin(visualTime * 4) * 0.08})`;
      c.lineWidth = 12;
      c.strokeRect(0, 0, w, h);
    }
    this.drawMinimap(c);
  }

  drawPlayer(c) {
    const p = this.player;
    c.save();
    c.translate(p.x, p.y);
    c.fillStyle = "#00000050";
    c.beginPath();
    c.ellipse(3, 12, 19, 10, 0, 0, TAU);
    c.fill();
    if (
      p.invincible > 0 &&
      p.dashTime <= 0 &&
      Math.floor(p.invincible * 13) % 2 === 0
    )
      c.globalAlpha = 0.55;
    c.rotate(p.angle);
    const stride = p.moving ? Math.sin(p.stride) * 4 : 0;
    c.fillStyle = "#424d42";
    c.strokeStyle = "#89947d";
    c.lineWidth = 1;
    c.fillRect(-11 + stride, -12, 15, 8);
    c.strokeRect(-11 + stride, -12, 15, 8);
    c.fillRect(-11 - stride, 4, 15, 8);
    c.strokeRect(-11 - stride, 4, 15, 8);
    c.fillStyle = "#535d4d";
    c.fillRect(-15, -9, 7, 18);
    c.strokeRect(-15, -9, 7, 18);
    c.fillStyle = "#a8b19a";
    c.strokeStyle = "#d0d5be";
    c.lineWidth = 1;
    c.beginPath();
    c.ellipse(0, 0, 12, 15, 0, 0, TAU);
    c.fill();
    c.stroke();
    c.fillStyle = "#6b765e";
    c.fillRect(-2, -17, 10, 7);
    c.fillRect(-2, 10, 10, 7);
    c.fillStyle = "#202b21";
    c.strokeStyle = "#929d80";
    c.fillRect(5, 6, 23, 6);
    c.strokeRect(5, 6, 23, 6);
    c.fillStyle = this.weapon.color;
    c.fillRect(20, 7, 5, 2);
    c.fillStyle = "#d7ddc3";
    c.strokeStyle = "#e2e5d4";
    c.lineWidth = 1;
    c.beginPath();
    c.arc(1, -1, 9, 0, TAU);
    c.fill();
    c.stroke();
    c.fillStyle = "#e99b67";
    c.shadowColor = "#f49b62";
    c.shadowBlur = 8;
    c.beginPath();
    c.ellipse(6, -1, 4, 6, 0, 0, TAU);
    c.fill();
    c.shadowBlur = 0;
    c.fillStyle = this.sector.color;
    c.fillRect(-12, -5, 2, 4);
    c.restore();
    c.strokeStyle = `${this.sector.color}55`;
    c.lineWidth = 1;
    c.beginPath();
    c.ellipse(p.x, p.y + 6, 24, 16, 0, 0.1, Math.PI - 0.1);
    c.stroke();
  }

  drawEnemy(c, e) {
    const color = this.enemyColor(e);
    const r = e.radius;
    c.save();
    c.translate(e.x, e.y);
    c.fillStyle = "#00000045";
    c.beginPath();
    c.ellipse(2, r * 0.65, r * 1.2, r * 0.6, 0, 0, TAU);
    c.fill();
    c.rotate(e.angle);
    const step = Math.sin(e.phase) * (e.type === "boss" ? 5 : 3);
    c.strokeStyle = e.hit > 0 ? "#eeeacb" : color;
    c.fillStyle =
      e.hit > 0
        ? "#dbd9c1"
        : e.type === "spitter"
          ? "#3b3145"
          : e.type === "splitter"
            ? "#2e4638"
            : "#45332c";
    c.lineWidth = e.type === "boss" ? 3 : 1.5;
    if (e.type === "boss") {
      c.fillStyle = e.hit > 0 ? "#ddd5bf" : "#44362e";
      c.beginPath();
      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * TAU;
        const x = Math.cos(angle) * r;
        const y = Math.sin(angle) * r;
        if (i === 0) c.moveTo(x, y);
        else c.lineTo(x, y);
      }
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = "#302b25";
      c.fillRect(-20, -r - 10, 40, 22);
      c.strokeRect(-20, -r - 10, 40, 22);
      c.fillRect(-20, r - 12, 40, 22);
      c.strokeRect(-20, r - 12, 40, 22);
      c.fillStyle = color;
      c.shadowColor = color;
      c.shadowBlur = 20;
      c.beginPath();
      c.arc(8, 0, 15 + Math.sin(e.phase) * 2, 0, TAU);
      c.fill();
      c.shadowBlur = 0;
      c.strokeStyle = "#f2ad86";
      c.lineWidth = 2;
      c.beginPath();
      c.arc(8, 0, 26, 0, TAU);
      c.stroke();
      c.fillStyle = "#1d241c";
      c.fillRect(-r, -20, 14, 40);
    } else if (e.type === "brute" || e.type==="titan") {
      c.fillRect(-r * 0.8, -r, r * 1.5, r * 2);
      c.strokeRect(-r * 0.8, -r, r * 1.5, r * 2);
      c.fillStyle = "#332d25";
      c.fillRect(-12 + step, -r - 7, 19, 11);
      c.fillRect(-12 - step, r - 4, 19, 11);
      c.fillStyle = color;
      c.fillRect(9, -10, 6, 20);
      c.fillRect(-9, -r + 5, 17, 3);
      c.fillRect(-9, r - 8, 17, 3);
    } else {
      c.lineWidth = e.type === "runner" ? 2 : 2.5;
      c.beginPath();
      c.moveTo(-r * 0.25, -r * 0.6);
      c.lineTo(-r * 0.5 + step, -r * 1.3);
      c.lineTo(-r * 1.2 + step, -r * 1.5);
      c.moveTo(-r * 0.25, r * 0.6);
      c.lineTo(-r * 0.5 - step, r * 1.3);
      c.lineTo(-r * 1.2 - step, r * 1.5);
      c.stroke();
      c.beginPath();
      c.ellipse(0, 0, r, r * (e.type === "runner" ? 0.6 : 0.83), 0, 0, TAU);
      c.fill();
      c.stroke();
      c.fillStyle = color;
      c.shadowColor = color;
      c.shadowBlur = 8;
      if (e.type === "spitter" || e.type === "splitter") {
        c.beginPath();
        c.arc(3, 0, r * 0.4, 0, TAU);
        c.fill();
      } else c.fillRect(r * 0.4, -r * 0.4, 4, r * 0.8);
      c.shadowBlur = 0;
      if (e.type === "splitter") {
        c.strokeStyle = "#b6dbbd";
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(-r * 0.5, -r * 0.7);
        c.lineTo(r * 0.2, 0);
        c.lineTo(-r * 0.4, r * 0.7);
        c.stroke();
      }
    }
    c.restore();
    if (e.elite) {
      c.strokeStyle = "#f0d28280";
      c.lineWidth = 1;
      c.beginPath();
      c.arc(e.x, e.y, r + 6, 0, TAU);
      c.stroke();
    }
    if (e.hp < e.maxHp && e.type !== "boss") {
      c.fillStyle = "#090e0b";
      c.fillRect(e.x - r, e.y - r - 13, r * 2, 3);
      c.fillStyle = color;
      c.fillRect(e.x - r, e.y - r - 13, r * 2 * Math.max(0, e.hp / e.maxHp), 3);
    }
  }

  drawMinimap(c) {
    if (this.width < 700) return;
    const mw = 150;
    const mh = 112;
    const x = this.width - mw - 28;
    const y = this.height - mh - 28;
    c.fillStyle = "#090f0cdc";
    c.fillRect(x, y, mw, mh);
    c.strokeStyle = "#85967930";
    c.lineWidth = 1;
    c.strokeRect(x, y, mw, mh);
    c.fillStyle = "#61705a50";
    for (const o of this.obstacles)
      c.fillRect(
        x + (o.x / WORLD_W) * mw,
        y + (o.y / WORLD_H) * mh,
        (o.w / WORLD_W) * mw,
        (o.h / WORLD_H) * mh,
      );
    c.fillStyle = "#d1836e";
    for (const e of this.enemies)
      c.fillRect(
        x + (e.x / WORLD_W) * mw - 1,
        y + (e.y / WORLD_H) * mh - 1,
        e.type === "boss" ? 4 : 2,
        e.type === "boss" ? 4 : 2,
      );
    c.fillStyle = this.sector.color;
    c.beginPath();
    c.arc(
      x + (this.player.x / WORLD_W) * mw,
      y + (this.player.y / WORLD_H) * mh,
      3,
      0,
      TAU,
    );
    c.fill();
    c.font = '8px "IBM Plex Mono", monospace';
    c.fillStyle = "#9dab8c";
    c.textAlign = "left";
    c.fillText("LOCAL TELEMETRY", x, y - 8);
  }

  destroy() {
    this.destroyed = true;
    cancelAnimationFrame(this.raf);
    this.resizeObserver.disconnect();
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);
    window.removeEventListener("blur", this.onBlur);
    document.removeEventListener("visibilitychange", this.onVisibility);
    this.canvas.removeEventListener("pointermove", this.onPointerMove);
    this.canvas.removeEventListener("pointerdown", this.onPointerDown);
    this.canvas.removeEventListener("contextmenu", this.onContextMenu);
    window.removeEventListener("pointerup", this.onPointerUp);
    window.removeEventListener("pointercancel", this.onPointerUp);
    this.audio.dispose();
  }
}