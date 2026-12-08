// Zero-dependency Web Audio API synthesizer + safe haptic vibration helper

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export function unlockAudio(): void {
  const ctx = getAudioContext();
  if (ctx && ctx.state === 'suspended') {
    void ctx.resume().catch(() => {});
  }
}

function playTone(
  freq: number,
  durationSec: number,
  delaySec = 0,
  type: OscillatorType = 'sine',
  peakGain = 0.22
): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const startTime = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(peakGain, startTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(startTime);
    osc.stop(startTime + durationSec + 0.02);
  } catch {
    // Ignore audio context errors when browser blocks autoplay
  }
}

export function playCountdownTick(muted = false): void {
  if (muted) return;
  playTone(880, 0.08, 0, 'triangle', 0.14);
}

export function playWorkChime(muted = false): void {
  if (!muted) {
    playTone(659.25, 0.12, 0, 'sine', 0.22);
    playTone(880, 0.2, 0.11, 'sine', 0.25);
  }
  triggerVibration([70, 40, 100]);
}

export function playRestChime(muted = false): void {
  if (!muted) {
    playTone(523.25, 0.13, 0, 'sine', 0.2);
    playTone(392.0, 0.22, 0.12, 'sine', 0.2);
  }
  triggerVibration(90);
}

export function playHalfwayChime(muted = false): void {
  if (!muted) {
    playTone(587.33, 0.12, 0, 'triangle', 0.2);
    playTone(587.33, 0.18, 0.16, 'triangle', 0.22);
  }
  triggerVibration([60, 60, 60]);
}

export function playCompleteFanfare(muted = false): void {
  if (!muted) {
    playTone(523.25, 0.14, 0, 'sine', 0.22);
    playTone(659.25, 0.14, 0.13, 'sine', 0.22);
    playTone(783.99, 0.28, 0.26, 'sine', 0.26);
    playTone(1046.5, 0.35, 0.4, 'sine', 0.24);
  }
  triggerVibration([120, 60, 120, 60, 200]);
}

export function triggerVibration(pattern: number | number[]): void {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Safe no-op on unsupported devices
    }
  }
}
