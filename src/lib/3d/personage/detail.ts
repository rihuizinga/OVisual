import type { Plaats } from '../wereld/typen';

/** 0 is alles, 1 is hetzelfde met minder driehoeken, 2 is genoeg, 3 is een eenvoudige vorm; 4 is nog nergens neergezet. */
export type Detail = 0 | 1 | 2 | 3 | 4;

/** Tot hoeveel meter een niveau geldt, en voor hoeveel mensen hooguit: in een volle hal telt vooral wie vooraan staat. */
const NIVEAUS = [
  { tot: 5, mensen: 2 },
  { tot: 18, mensen: 12 },
  { tot: 60, mensen: 22 },
] as const;
/** Alleen de dichtstbijzijnde mensen werpen een schaduw. */
const SCHADUWEN = { tot: 45, mensen: 14 } as const;
/** Pas wisselen als iemand echt over de grens is, anders flikkert het. */
const SPELING = 1.06;

const binnen = (ver: number, tot: number, was: boolean) => ver < (was ? tot * SPELING : tot);

export interface Zichtbaar extends Plaats {
  detail: Detail;
  schaduw: boolean;
}

/**
 * Kiest per persoon hoeveel detail nodig is. Geeft terug of er iets veranderde.
 * Met `mate` onder 1 worden mensen eerder eenvoudig, zoals klanten in een winkel die je vanuit de hal ziet.
 */
export function maakDetailkeuze(aantal: number, mate = 1) {
  const afstand = new Float32Array(aantal);
  const opRij = new Float32Array(aantal);
  const grens = ({ tot, mensen }: { tot: number; mensen: number }) => (mensen < aantal ? Math.min(tot, opRij[mensen]!) : tot);
  const tot = ({ tot: ver, mensen }: (typeof NIVEAUS)[number]) => grens({ tot: ver * mate, mensen });
  return (mensen: readonly Zichtbaar[], ik: Plaats): boolean => {
    for (let i = 0; i < aantal; i++) {
      const p = mensen[i]!;
      afstand[i] = Math.hypot(p.x - ik.x, p.y - ik.y, p.z - ik.z);
    }
    opRij.set(afstand);
    opRij.sort();
    const vol = tot(NIVEAUS[0]);
    const licht = tot(NIVEAUS[1]);
    const genoeg = tot(NIVEAUS[2]);
    const schaduwen = grens(SCHADUWEN);
    let anders = false;
    for (let i = 0; i < aantal; i++) {
      const p = mensen[i]!;
      const ver = afstand[i]!;
      const detail = binnen(ver, vol, p.detail === 0)
        ? 0
        : binnen(ver, licht, p.detail <= 1)
          ? 1
          : binnen(ver, genoeg, p.detail <= 2)
            ? 2
            : 3;
      const schaduw = binnen(ver, schaduwen, p.schaduw);
      if (detail !== p.detail || schaduw !== p.schaduw) anders = true;
      p.detail = detail;
      p.schaduw = schaduw;
    }
    return anders;
  };
}
