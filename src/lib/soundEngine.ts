/**
 * Minimal Web Audio API engine for optional HUD clicks, chapter hits,
 * lights-out beeps, and lock stamp impact. OFF by default per spec.
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  public enabled = false;

  public setEnabled(on: boolean) {
    this.enabled = on;
    if (on && !this.ctx && typeof window !== 'undefined') {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (on && this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => undefined);
    }
    if (on) this.playTick(680, 0.04);
  }

  public playTick(freq = 520, duration = 0.035) {
    if (!this.enabled || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.035, now);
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
      gain.gain.setValueAtTime(0.14, now);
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
