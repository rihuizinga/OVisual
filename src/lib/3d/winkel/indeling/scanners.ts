import type { Winkelplekken } from '@/lib/winkel/mensen/stap';
import { inWinkel } from './stelsel';
import type { Meubel, Sluis } from './typen';

/** Het glas in het blad van een zelfscankassa: `x` naar rechts, `voor` vanaf de voorkant naar achteren. */
export const SCANNER = { x: -0.04, y: 0.9, voor: 0.16 };

/** Het glas van de bonscanner, op de paal rechts van wie naar buiten gaat. */
export const poortglas = ({ z, uitgang: [x, breed] }: Sluis) => ({ x: x - breed / 2, y: 1.1, z: z - 0.08 });

/** Waar je iets voor houdt om het te scannen. */
export function zoekScanners(meubels: readonly Meubel[], sluis: Sluis | null): Winkelplekken['scanners'] {
  const kassa = meubels.filter(({ soort }) => soort === 'zelfscan').map((meubel) => {
    const [x, z] = inWinkel(meubel, SCANNER.x, meubel.diep - SCANNER.voor);
    return { x, y: SCANNER.y, z };
  });
  return { kassa, poort: sluis && { ...poortglas(sluis), staand: true } };
}
