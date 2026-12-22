export class GameAudio {
  context = null;
  master = null;
  settings;
  lastShot = 0;

  constructor(settings) {
    this.settings = settings;
  }

  update(settings) {
    this.settings = settings;
    if (this.master && this.context) {
      this.master.gain.setTargetAtTime(
        settings.sound ? settings.volume * 0.4 : 0,
        this.context.currentTime,
        0.05,
      );
    }
  }

  init() {
    if (this.context) {
      void this.context.resume().catch(() => {});
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.context = new AC();
      this.master = this.context.createGain();
      this.master.gain.value = this.settings.sound
        ? this.settings.volume * 0.4
        : 0;
      this.master.connect(this.context.destination);
    } catch {
      /* Audio is optional on browsers that block Web Audio. */
    }
  }

  tone(frequency, duration, type = "sine", volume = 0.2, endFrequency, delay = 0) {
    if (!this.context || !this.master || !this.settings.sound) return;
    const now = this.context.currentTime + delay;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, now);
    if (endFrequency) {
      oscillator.frequency.exponentialRampToValueAtTime(
        Math.max(1, endFrequency),
        now + duration,
      );
    }
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    oscillator.connect(gain);
    gain.connect(this.master);
    oscillator.start(now);
    oscillator.stop(now + duration + 0.02);
  }

  shoot(heavy = false) {
    const now = performance.now();
    if (now - this.lastShot < 65) return;
    this.lastShot = now;
    this.tone(
      heavy ? 100 : 280,
      heavy ? 0.17 : 0.075,
      "sawtooth",
      heavy ? 0.12 : 0.07,
      45,
    );
    this.tone(1000, 0.035, "square", 0.025, 300);
  }
  hit() {
    this.tone(180, 0.055, "triangle", 0.09, 80);
  }
  hurt() {
    this.tone(110, 0.22, "sawtooth", 0.2, 40);
  }
  pickup() {
    this.tone(800 + Math.random() * 300, 0.07, "sine", 0.035, 1300);
  }
  dash() {
    this.tone(150, 0.18, "sawtooth", 0.07, 850);
  }
  pulse() {
    this.tone(240, 0.65, "sawtooth", 0.16, 25);
    this.tone(800, 0.4, "sine", 0.12, 70);
  }
  level() {
    [440, 554, 659, 880].forEach((f, i) =>
      this.tone(f, 0.22, "sine", 0.16, undefined, i * 0.07),
    );
  }
  wave() {
    this.tone(180, 0.3, "sine", 0.18, 220);
    this.tone(270, 0.4, "sine", 0.12, 330, 0.2);
  }
  death() {
    [300, 240, 180, 80].forEach((f, i) =>
      this.tone(f, 0.6, "triangle", 0.2, f / 2, i * 0.15),
    );
  }
  victory() {
    [330, 440, 554, 659, 880].forEach((f, i) =>
      this.tone(f, 0.6, "triangle", 0.2, undefined, i * 0.14),
    );
  }
  dispose() {
    if (this.context) void this.context.close().catch(() => {});
    this.context = null;
  }
}
