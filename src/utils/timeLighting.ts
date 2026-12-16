import type { CSSProperties } from 'react';

export const DEFAULT_TIME_VALUE = 50; // 18:00 Sunset (original untouched reference lighting)

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(x: number): number {
  const c = clamp01(x);
  return c * c * (3 - 2 * c);
}

/**
 * Maps slider value 0..100 continuously across 12:00 (Noon) -> 18:00 (Sunset) -> 23:30 (Night).
 */
export function formatTimeFromSlider(value: number): string {
  const t = clamp01(value / 100);
  // 12:00 (720 min) -> 18:00 (1080 min) -> 23:30 (1410 min)
  const totalMinutes =
    t <= 0.5
      ? Math.round(720 + (t / 0.5) * 360)
      : Math.round(1080 + ((t - 0.5) / 0.5) * 330);
  const hours = Math.floor(totalMinutes / 60) % 24;
  const minutes = totalMinutes % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

export function getTimePhaseLabel(value: number): 'noon' | 'sunset' | 'night' {
  if (value < 30) return 'noon';
  if (value > 68) return 'night';
  return 'sunset';
}

export interface TimeLightingVars {
  noonAmt: number;
  nightAmt: number;
  style: CSSProperties;
}

/**
 * Computes continuous non-destructive CSS lighting variables for Exterior, Top Floor, and Panorama.
 * At value === 50 (18:00 Sunset), noonAmt === 0 and nightAmt === 0, preserving all original images 100% untouched.
 * At value === 100 (23:30 Night), base surroundings drop to pitch black while illuminated architectural lights shine brightly.
 */
export function computeTimeLighting(value: number): TimeLightingVars {
  const t = clamp01(value / 100);
  const noonAmt = smoothstep((0.5 - t) / 0.5);
  const nightAmt = smoothstep((t - 0.5) / 0.5);

  // Exterior base grading: Noon bright daylight -> Sunset untouched -> Night pitch-black exterior surroundings
  const extBright = 1 + 0.16 * noonAmt - 0.915 * nightAmt;
  const extContrast = 1 + 0.05 * noonAmt + 0.38 * nightAmt;
  const extSat = 1 + 0.14 * noonAmt - 0.38 * nightAmt;
  const extHue = -3 * noonAmt + 12 * nightAmt;

  // Ambient edge bleed drops to pitch black at night
  const bleedBright = 0.38 + 0.18 * noonAmt - 0.355 * nightAmt;
  const bleedSat = 1.08 + 0.12 * noonAmt - 0.58 * nightAmt;
  const bleedHue = 14 * nightAmt;

  // Top-floor cutaway base grading: surroundings drop to pitch black at night while rooms & pool glow
  const cutBright = 1 + 0.14 * noonAmt - 0.905 * nightAmt;
  const cutContrast = 1 + 0.04 * noonAmt + 0.36 * nightAmt;
  const cutSat = 1 + 0.12 * noonAmt - 0.35 * nightAmt;
  const cutHue = -2 * noonAmt + 10 * nightAmt;

  const style = {
    '--noon-amt': noonAmt.toFixed(4),
    '--night-amt': nightAmt.toFixed(4),
    '--ext-filter': `brightness(${extBright.toFixed(3)}) contrast(${extContrast.toFixed(3)}) saturate(${extSat.toFixed(3)}) hue-rotate(${extHue.toFixed(1)}deg)`,
    '--bleed-filter': `blur(36px) brightness(${bleedBright.toFixed(3)}) saturate(${bleedSat.toFixed(3)}) hue-rotate(${bleedHue.toFixed(1)}deg)`,
    '--cut-filter': `brightness(${cutBright.toFixed(3)}) contrast(${cutContrast.toFixed(3)}) saturate(${cutSat.toFixed(3)}) hue-rotate(${cutHue.toFixed(1)}deg)`,
  } as CSSProperties;

  return { noonAmt, nightAmt, style };
}
