import { Howl, Howler } from 'howler';

export type SfxKey =
  | 'arrow'
  | 'frost'
  | 'thunder'
  | 'blade'
  | 'bell'
  | 'sprint'
  | 'hit'
  | 'defeat'
  | 'build'
  | 'sell'
  | 'wave'
  | 'coreHit'
  | 'ui'
  | 'victory'
  | 'defeatGame';

const SFX_FILES: Record<SfxKey, { src: string; vol: number; minGapMs: number }> = {
  arrow: { src: 'assets/audio/sfx_arrow.wav', vol: 0.34, minGapMs: 70 },
  frost: { src: 'assets/audio/sfx_frost.wav', vol: 0.36, minGapMs: 140 },
  thunder: { src: 'assets/audio/sfx_thunder.wav', vol: 0.4, minGapMs: 120 },
  blade: { src: 'assets/audio/sfx_blade.wav', vol: 0.34, minGapMs: 110 },
  bell: { src: 'assets/audio/sfx_bell.wav', vol: 0.42, minGapMs: 320 },
  sprint: { src: 'assets/audio/sfx_sprint.wav', vol: 0.32, minGapMs: 220 },
  hit: { src: 'assets/audio/sfx_hit.wav', vol: 0.24, minGapMs: 65 },
  defeat: { src: 'assets/audio/sfx_defeat.wav', vol: 0.35, minGapMs: 65 },
  build: { src: 'assets/audio/sfx_build.wav', vol: 0.55, minGapMs: 80 },
  sell: { src: 'assets/audio/sfx_sell.wav', vol: 0.5, minGapMs: 80 },
  wave: { src: 'assets/audio/sfx_wave.wav', vol: 0.58, minGapMs: 250 },
  coreHit: { src: 'assets/audio/sfx_core_hit.wav', vol: 0.62, minGapMs: 180 },
  ui: { src: 'assets/audio/sfx_ui.wav', vol: 0.32, minGapMs: 45 },
  victory: { src: 'assets/audio/sfx_victory.wav', vol: 0.65, minGapMs: 500 },
  defeatGame: { src: 'assets/audio/sfx_defeat_game.wav', vol: 0.65, minGapMs: 500 },
};

export class AudioSystem {
  private unlocked = false;
  private muted = false;
  private bgm: Howl | null = null;
  private sfx = new Map<SfxKey, Howl>();
  private lastPlayed = new Map<SfxKey, number>();

  constructor() {
    for (const [key, cfg] of Object.entries(SFX_FILES) as [SfxKey, { src: string; vol: number; minGapMs: number }][]) {
      this.sfx.set(
        key,
        new Howl({
          src: [cfg.src],
          volume: cfg.vol,
          preload: false,
        })
      );
    }
    this.bgm = new Howl({
      src: ['assets/audio/bgm_winter_bastion.mp3'],
      loop: true,
      volume: 0.28,
      preload: false,
    });
  }

  public unlock(): void {
    if (this.unlocked) return;
    this.unlocked = true;
    try {
      for (const howl of this.sfx.values()) {
        if (howl.state() === 'unloaded') howl.load();
      }
      if (this.bgm && this.bgm.state() === 'unloaded') {
        this.bgm.load();
      }
      if (Howler.ctx && Howler.ctx.state === 'suspended') {
        void Howler.ctx.resume();
      }
      if (this.bgm && !this.bgm.playing() && !this.muted) {
        this.bgm.play();
      }
    } catch {
      // Ignore autoplay restrictions before gesture
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    Howler.mute(this.muted);
    if (!this.muted && this.unlocked && this.bgm && !this.bgm.playing()) {
      this.bgm.play();
    }
    return this.muted;
  }

  public play(key: SfxKey): void {
    if (!this.unlocked || this.muted) return;
    const now = performance.now();
    const minGap = SFX_FILES[key].minGapMs;
    const prev = this.lastPlayed.get(key) ?? 0;
    if (now - prev < minGap) return;
    this.lastPlayed.set(key, now);
    const howl = this.sfx.get(key);
    if (howl) {
      howl.play();
    }
  }
}
