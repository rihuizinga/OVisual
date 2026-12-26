import type { Bedienbaar } from '../../wereld/typen';
import type { Maat } from './opstelling';
import { BALIE_Z, paalplekken, pompplek } from './schil';

const UITLEG_S = 4;

/** Laat een zinnetje even staan, zoals het antwoord van de beheerder. */
function maakMelding() {
  let [tekst, tot] = ['', 0];
  return {
    zeg: (woorden: string) => void ([tekst, tot] = [woorden, Date.now() + UITLEG_S * 1000]),
    nu: () => (Date.now() < tot ? tekst : null),
  };
}

/** De paal onthoudt of je bent ingecheckt; het is alsof, er hoort geen pas of betaling bij. */
function incheckpalen(): Bedienbaar[] {
  let ingecheckt = false;
  return paalplekken().map(({ x, z }, i) => {
    const melding = maakMelding();
    return {
      id: `stalling-paal-${i}`, naam: 'Incheckpaal', bereik: 1.4,
      plek: () => ({ x, y: 1.15, z }),
      sta: () => ({ x: x - Math.sign(x) * 0.6, y: 0, z: z + 0.1, hoek: x > 0 ? Math.PI / 2 : -Math.PI / 2 }),
      handelingen: () => [{
        id: 'check', naam: ingecheckt ? 'Fiets uitchecken' : 'Fiets inchecken', gebaar: 'drukken',
        doe() {
          ingecheckt = !ingecheckt;
          melding.zeg(ingecheckt ? 'Ingecheckt' : 'Uitgecheckt, goede reis');
        },
      }],
      reden: melding.nu,
    };
  });
}

function pomp(maat: Maat): Bedienbaar {
  const { x, z } = pompplek(maat);
  const melding = maakMelding();
  return {
    id: 'stalling-pomp', naam: 'Fietspomp', bereik: 1.5, plek: () => ({ x: x - 0.1, y: 1, z }),
    sta: () => ({ x: x - 0.75, y: 0, z, hoek: Math.PI / 2 }),
    handelingen: () => [{ id: 'pomp', naam: 'Banden oppompen', gebaar: 'drukken', doe: () => melding.zeg('Je banden zijn weer hard') }],
    reden: melding.nu,
  };
}

function balie({ breed }: Maat): Bedienbaar {
  const x = -breed / 2 + 1.4;
  const melding = maakMelding();
  return {
    id: 'stalling-balie', naam: 'Balie', bereik: 1.8, plek: () => ({ x, y: 1.1, z: BALIE_Z + 1 }),
    sta: () => ({ x, y: 0, z: BALIE_Z + 1.7, hoek: 0 }),
    handelingen: () => [{
      id: 'vraag', naam: 'Vraag waar het kan', gebaar: 'praten',
      doe: () => melding.zeg('Op de borden zie je per gang hoeveel plekken er vrij zijn'),
    }],
    reden: melding.nu,
  };
}

/** Vaste dingen in de stalling die je kunt gebruiken. Je eigen fiets en het rek horen bij `maakMijnFiets`. */
export function stallingdingen(maat: Maat): Bedienbaar[] {
  return [...incheckpalen(), pomp(maat), ...(maat.breed >= 9 ? [balie(maat)] : [])];
}
