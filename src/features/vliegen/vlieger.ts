import type { Loopinvoer } from '@/lib/3d/lopen/loper';

export interface Vliegstand {
  x: number;
  z: number;
  /** Kijkrichting in radialen; 0 is naar het noorden. */
  hoek: number;
  hoogte: number;
}

export const [LAAGST_M, HOOGST_M] = [40, 900];
const DRAAISNELHEID = 0.9;
/** Hoger vliegen voelt trager, dus daar ga je harder. */
const TEMPO_PER_M = 0.45;
const [TRAAGST, SNELST] = [35, 170];

/** Eén stap van `sec` seconden; `doelhoogte` wordt vloeiend bereikt. */
export function vlieg({ x, z, hoek, hoogte }: Vliegstand, { vooruit, draai }: Loopinvoer, doelhoogte: number, sec: number): Vliegstand {
  const nieuweHoek = hoek + draai * DRAAISNELHEID * sec;
  const meters = vooruit * Math.min(SNELST, Math.max(TRAAGST, hoogte * TEMPO_PER_M)) * sec;
  const doel = Math.min(HOOGST_M, Math.max(LAAGST_M, doelhoogte));
  return {
    x: x + Math.sin(nieuweHoek) * meters,
    z: z - Math.cos(nieuweHoek) * meters,
    hoek: nieuweHoek,
    hoogte: hoogte + (doel - hoogte) * Math.min(1, sec * 2),
  };
}
