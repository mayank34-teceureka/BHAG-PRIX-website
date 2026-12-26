/**
 * BHAG PRIX Audio Engine:
 * - Looping background anthem (/assets/audio/bhag-prix-anthem.mp3) with smooth fade-in
 * - Optional Web Audio UI clicks, chapter ticks, lights-out beeps & lock impact
 * - Handles browser autoplay policies cleanly: attempts autoplay on load,
 *   falls back to starting on the first user gesture unless manually muted.
 */
const ANTHEM_URL = '/assets/audio/bhag-prix-anthem.mp3';
const TARGET_VOLUME = 0.48;

type Listener = (enabled: boolean) => void;

class SoundEngine {
  private ctx: AudioContext | null = null;
  private audio: HTMLAudioElement | null = null;
  private fadeTimer: number | null = null;
  private listeners = new Set<Listener>();
  private userMuted = false;
  private starting = false;
  public enabled = false;

  public isUserMuted(): boolean {
    return this.userMuted;
  }

  public subscribe(fn: Listener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private notify() {
    this.listeners.forEach((fn) => fn(this.enabled));
  }

  private ensureAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined') return null;
    if (!this.audio) {
      const el = new Audio(ANTHEM_URL);
      el.loop = true;
      el.preload = 'auto';
      el.volume = 0;
      el.setAttribute('playsinline', '');
      this.audio = el;
    }
    return this.audio;
  }

  private fadeTo(target: number, durationMs = 700, pauseAfter = false) {
    const el = this.audio;
    if (!el) return;
    if (this.fadeTimer !== null) {
      window.clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
    const start = el.volume;
    const steps = 14;
    const stepMs = Math.max(16, Math.round(durationMs / steps));
    let i = 0;
    this.fadeTimer = window.setInterval(() => {
      i += 1;
      const t = Math.min(1, i / steps);
      el.volume = Math.max(0, Math.min(1, start + (target - start) * t));
      if (t >= 1) {
        if (this.fadeTimer !== null) window.clearInterval(this.fadeTimer);
        this.fadeTimer = null;
        if (pauseAfter) el.pause();
      }
    }, stepMs);
  }

  private ensureCtx() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => undefined);
    }
  }

  /** Attempt to start the anthem immediately; silently defers if browser blocks autoplay. */
  public tryAutoStart() {
    if (this.userMuted || this.enabled || this.starting) return;
    const el = this.ensureAudio();
    if (!el) return;
    this.starting = true;
    el.muted = false;
    el.volume = 0;
    el.play()
      .then(() => {
        this.starting = false;
        if (this.userMuted) {
          el.pause();
          return;
        }
        this.enabled = true;
        this.ensureCtx();
        this.fadeTo(TARGET_VOLUME, 900);
        this.notify();
      })
      .catch(() => {
        this.starting = false;
        // Blocked by browser autoplay policy until the first real user gesture
      });
  }

  public setEnabled(on: boolean, isManual = true) {
    if (isManual) this.userMuted = !on;
    this.enabled = on;
    const el = this.ensureAudio();

    if (on) {
      this.ensureCtx();
      if (el) {
        el.play()
          .then(() => this.fadeTo(TARGET_VOLUME, 550))
          .catch(() => {
            this.enabled = false;
            this.notify();
          });
      }
      this.playTick(680, 0.04);
    } else if (el) {
      this.fadeTo(0, 260, true);
    }
    this.notify();
  }

  public playTick(freq = 520, duration = 0.035) {
    if (!this.enabled || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.025, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration);
    } catch {
      // ignore audio failures
    }
  }

  public playLockImpact() {
    if (!this.enabled || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(38, now + 0.22);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.25);
      this.playTick(920, 0.06);
    } catch {
      // ignore
    }
  }

  public playLightBeep(index: number) {
    this.playTick(320 + index * 35, 0.08);
  }
}

export const soundEngine = new SoundEngine();
