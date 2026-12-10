/** Graphics presets (DECISIONS 9): the one table scene, actors, portraits and view read. 0 Thấp · 1 Trung bình · 2 Cao. */
export interface Preset {
  /** Pixel-ratio cap on phones / on desktop. */
  dprMobile: number; dprDesktop: number;
  /** Real sun shadows (PCF). Off = blob shadows only. */
  shadows: boolean; shadowSize: number;
  /** Image-based lighting (PMREM). */
  pmrem: boolean;
}

export const PRESETS: readonly Preset[] = [
  { dprMobile: 1, dprDesktop: 1, shadows: false, shadowSize: 0, pmrem: false },
  { dprMobile: 1.25, dprDesktop: 1.75, shadows: false, shadowSize: 0, pmrem: false },
  { dprMobile: 1.25, dprDesktop: 1.75, shadows: true, shadowSize: 1024, pmrem: true },
];

/** Body sphere segments: 16×12 on phones, 20×16 on desktop. */
export const SEGMENTS = { mobile: [16, 12], desktop: [20, 16] } as const;

const isMobile = (): boolean => typeof window !== 'undefined' && !!window.Boot?.env.mobile;

export const presetOf = (level: number): Preset => PRESETS[Math.max(0, Math.min(2, Math.round(level)))]!;
export const dprCap = (level: number, mobile = isMobile()): number => (mobile ? presetOf(level).dprMobile : presetOf(level).dprDesktop);
export const bodySegments = (mobile = isMobile()): readonly [number, number] => (mobile ? SEGMENTS.mobile : SEGMENTS.desktop);
