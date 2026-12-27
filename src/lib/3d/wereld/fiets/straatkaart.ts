import { zoekRijroute, type Rijdbaar } from '../../fiets';
import type { Punt } from '../../spoor/spoorpad';

const CEL_M = 0.5;
/** Ritten beginnen en eindigen ver van het station, zodat fietsers langs komen in plaats van ineens op te duiken. */
const VER_DEEL = 0.65;
/** Van zo weinig eindpunten kom je nergens. */
const [OM_DE, MINSTENS] = [37, 8];

/** Grootste aaneengesloten stuk weg; op een los eilandje kun je alleen rondjes rijden. */
function grootsteDeel(cellen: Uint8Array, breed: number): number[] {
  const gehad = new Uint8Array(cellen.length);
  let grootste: number[] = [];
  for (let begin = 0; begin < cellen.length; begin++) {
    if (!cellen[begin] || gehad[begin]) continue;
    const deel = [begin];
    gehad[begin] = 1;
    for (let i = 0; i < deel.length; i++) {
      for (const stap of [1, -1, breed, -breed]) {
        const buur = deel[i]! + stap;
        if (!cellen[buur] || gehad[buur]) continue;
        gehad[buur] = 1;
        deel.push(buur);
      }
    }
    if (deel.length > grootste.length) grootste = deel;
  }
  return grootste;
}

/** Waar fietsers rijden, afgelezen van dezelfde straatvloer als die van jou. Wordt in kleine hapjes gemaakt. */
export function maakStraatkaart(straat: Rijdbaar, straal: number) {
  const breed = Math.ceil((straal * 2) / CEL_M);
  const cellen = new Uint8Array(breed * breed);
  const plek = (cel: number): Punt => [((cel % breed) + 0.5) * CEL_M - straal, (Math.floor(cel / breed) + 0.5) * CEL_M - straal];
  let volgende = 0;
  let eindpunten: Punt[] | null = null;

  const soort = (x: number, z: number) => {
    const [kolom, rij] = [Math.floor((x + straal) / CEL_M), Math.floor((z + straal) / CEL_M)];
    const binnen = kolom >= 0 && rij >= 0 && kolom < breed && rij < breed;
    return binnen && cellen[rij * breed + kolom] ? ('straat' as const) : null;
  };
  function kiesEindpunten(): Punt[] {
    const punten = grootsteDeel(cellen, breed).filter((_, i) => i % OM_DE === 0).map(plek);
    const ver = punten.filter(([x, z]) => Math.hypot(x, z) > straal * VER_DEEL);
    return ver.length >= MINSTENS ? ver : [];
  }

  return {
    /** Werk hooguit `ms` door. Geeft waar als de kaart klaar is. */
    werk(ms: number): boolean {
      if (eindpunten) return true;
      const tot = performance.now() + ms;
      while (volgende < cellen.length) {
        const [x, z] = plek(volgende);
        if (Math.hypot(x, z) < straal - 1 && straat({ x, y: 0, z })) cellen[volgende] = 1;
        if (++volgende % 64 === 0 && performance.now() > tot) return false;
      }
      eindpunten = kiesEindpunten();
      return true;
    },
    /** Een rit dwars door de buurt, of `null` als die er niet is. */
    rit(toeval: () => number): Punt[] | null {
      if (!eindpunten?.length) return null;
      const kies = () => eindpunten![Math.floor(toeval() * eindpunten!.length)]!;
      const [van, naar] = [kies(), kies()];
      return Math.hypot(van[0] - naar[0], van[1] - naar[1]) < straal ? null : zoekRijroute({ soort, straal, rijdbaar: straat }, van, naar);
    },
  };
}

export type Straatkaart = ReturnType<typeof maakStraatkaart>;
