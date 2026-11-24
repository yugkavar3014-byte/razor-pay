import { RingtonePresetId } from './storeManager.ts';

declare global {
  interface Window {
    __ringtonePlayCount?: number;
    __lastRingtonePreset?: RingtonePresetId;
    __lastRingtonePlayedAt?: number;
    webkitAudioContext?: typeof AudioContext;
  }
}

let sharedAudioCtx: AudioContext | null = null;

function getOrCreateAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;

  if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {
      // Ignore autoplay restriction until user gesture
    });
  }
  return sharedAudioCtx;
}

function scheduleNote(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  peakGain = 0.28,
  waveType: OscillatorType = 'triangle'
) {
  const now = ctx.currentTime + startOffset;

  // Primary oscillator
  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const gainNode = ctx.createGain();

  osc1.type = waveType;
  osc1.frequency.setValueAtTime(freq, now);

  // Harmonic overtone for bright kitchen bell clarity
  osc2.type = 'sine';
  osc2.frequency.setValueAtTime(freq * 2, now);

  const overtoneGain = ctx.createGain();
  overtoneGain.gain.setValueAtTime(peakGain * 0.35, now);
  overtoneGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

  gainNode.gain.setValueAtTime(0.001, now);
  gainNode.gain.linearRampToValueAtTime(peakGain, now + 0.015);
  gainNode.gain.exponentialRampToValueAtTime(0.001, now + duration);

  osc1.connect(gainNode);
  osc2.connect(overtoneGain);
  overtoneGain.connect(gainNode);
  gainNode.connect(ctx.destination);

  osc1.start(now);
  osc2.start(now);
  osc1.stop(now + duration + 0.02);
  osc2.stop(now + duration + 0.02);
}

/**
 * Plays a loud, clear, multi-note kitchen order notification ringtone
 * for the Store Manager when a new order arrives or is awaiting acceptance.
 */
export function playStoreManagerRingtone(preset: RingtonePresetId = 'urgent_kitchen'): boolean {
  if (typeof window === 'undefined') return false;

  window.__ringtonePlayCount = (window.__ringtonePlayCount || 0) + 1;
  window.__lastRingtonePreset = preset;
  window.__lastRingtonePlayedAt = Date.now();

  try {
    const ctx = getOrCreateAudioContext();
    if (!ctx) return false;

    if (preset === 'classic_chime') {
      // Classic loud Ding-Dong-Ding-Dong service counter chime
      scheduleNote(ctx, 1318.51, 0.0, 0.35, 0.32, 'sine'); // E6
      scheduleNote(ctx, 1046.5, 0.28, 0.45, 0.32, 'sine'); // C6
      scheduleNote(ctx, 1318.51, 0.65, 0.35, 0.32, 'sine'); // E6
      scheduleNote(ctx, 1046.5, 0.93, 0.55, 0.32, 'sine'); // C6
    } else if (preset === 'siren_alert') {
      // High-penetration rapid kitchen rush-hour alert
      const notes = [1046.5, 1567.98, 1046.5, 1567.98, 1318.51, 1760.0];
      notes.forEach((freq, idx) => {
        scheduleNote(ctx, freq, idx * 0.16, 0.15, 0.34, 'sawtooth');
      });
    } else {
      // Default 'urgent_kitchen': Clear 2x 4-note harmonic restaurant order dispatch bell
      // Phrase 1
      scheduleNote(ctx, 880, 0.0, 0.16, 0.32, 'triangle'); // A5
      scheduleNote(ctx, 1174.66, 0.14, 0.16, 0.32, 'triangle'); // D6
      scheduleNote(ctx, 1318.51, 0.28, 0.18, 0.34, 'triangle'); // E6
      scheduleNote(ctx, 1760, 0.44, 0.38, 0.36, 'triangle'); // A6
      // Phrase 2 (Echo chime)
      scheduleNote(ctx, 1174.66, 0.78, 0.15, 0.32, 'triangle'); // D6
      scheduleNote(ctx, 1318.51, 0.92, 0.15, 0.34, 'triangle'); // E6
      scheduleNote(ctx, 1760, 1.06, 0.45, 0.38, 'triangle'); // A6
    }

    return true;
  } catch {
    return false;
  }
}

/**
 * Triggers a native Browser Notification if granted, so the Store Manager is alerted
 * even when viewing another browser tab.
 */
export function triggerBrowserOrderNotification(order: {
  id: string;
  customerName: string;
  finalTotal: number;
  orderType: string;
}) {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission === 'granted') {
    try {
      new Notification(`🔔 New Fresh Bites Order #${order.id}!`, {
        body: `${order.customerName} • ₹${order.finalTotal} (${
          order.orderType === 'pickup' ? 'Self Pickup' : 'Home Delivery'
        })`,
        tag: `fresh-bites-order-${order.id}`,
      });
    } catch {
      // Ignore notification construction errors in restricted environments
    }
  }
}
