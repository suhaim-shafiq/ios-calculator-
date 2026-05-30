/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

let isSoundEnabled = true;

export function toggleClickSound(enabled?: boolean): boolean {
  if (enabled !== undefined) {
    isSoundEnabled = enabled;
  } else {
    isSoundEnabled = !isSoundEnabled;
  }
  return isSoundEnabled;
}

export function getSoundEnabled(): boolean {
  return isSoundEnabled;
}

export function playClickSound(frequencyMultiplier: number = 1.0) {
  if (!isSoundEnabled) return;

  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;

    const ctx = new AudioContextClass();
    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();

    osc.connect(gainNode);
    gainNode.connect(ctx.destination);

    // Warm, organic click sound using sine wave
    osc.type = 'sine';
    
    // Slight shift as request parameter
    const startFreq = 1400 * frequencyMultiplier;
    const endFreq = 180 * frequencyMultiplier;
    
    osc.frequency.setValueAtTime(startFreq, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(endFreq, ctx.currentTime + 0.03);

    // Super quick decay for tactile "pop/tick" response
    gainNode.gain.setValueAtTime(0.08, ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.035);

    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.04);
  } catch (error) {
    // Fail silently without console spam
  }
}

/**
 * Triggers lightweight device vibration if supported.
 */
export function triggerHapticResponse() {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(8); // Ultra-short 8ms vibration for feedback
    } catch {
      // Ignore security/origin limitations
    }
  }
}
