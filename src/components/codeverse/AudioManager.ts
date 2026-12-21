"use client";
import type { ZoneId } from "./types";

/**
 * Lightweight Web Audio synthesizer for Codeverse contextual sound effects
 * and zone harmonic chimes. Strictly user-initiated (never autoplays) and
 * synchronized with user mute/volume state.
 */
class CodeverseAudioManager {
  private ctx: AudioContext | null = null;
  private enabled = false;
  private volume = 0.3;

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setEnabled(enabled: boolean) {
    this.enabled = enabled;
    if (enabled) {
      this.ensureContext();
    }
  }

  public setVolume(volume: number) {
    this.volume = Math.max(0, Math.min(1, volume));
  }

  public playTone(
    freq: number,
    durationSec = 0.24,
    type: OscillatorType = "sine",
    gainScale = 0.14
  ) {
    if (!this.enabled || this.volume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    const peak = Math.max(0.001, this.volume * gainScale);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  public playPortalEnter() {
    if (!this.enabled) return;
    this.playTone(220, 0.55, "triangle", 0.15);
    setTimeout(() => this.playTone(330, 0.5, "sine", 0.14), 80);
    setTimeout(() => this.playTone(440, 0.6, "sine", 0.12), 160);
    setTimeout(() => this.playTone(659.25, 0.75, "sine", 0.1), 240);
  }

  public playZoneTransition(zoneId: ZoneId) {
    if (!this.enabled) return;
    const rootByZone: Record<ZoneId, number> = {
      hub: 293.66,
      "origin-core": 329.63,
      "skill-network": 392.0,
      "project-vault": 440.0,
      "process-dimension": 349.23,
      "connection-gate": 523.25,
    };
    const root = rootByZone[zoneId] || 329.63;
    this.playTone(root, 0.35, "sine", 0.12);
    setTimeout(() => this.playTone(root * 1.5, 0.45, "triangle", 0.09), 90);
  }

  public playCompanionChime() {
    if (!this.enabled) return;
    this.playTone(587.33, 0.18, "sine", 0.11);
    setTimeout(() => this.playTone(880, 0.28, "sine", 0.09), 75);
  }

  public playSelectClick() {
    if (!this.enabled) return;
    this.playTone(520, 0.12, "triangle", 0.08);
  }
}

export const codeverseAudio = new CodeverseAudioManager();
