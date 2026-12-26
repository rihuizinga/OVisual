import type { Stuur } from '../../wereld/bediening';
import type { Houding, Plaats } from '../../wereld/typen';
import type { Fietsbeeld } from '../rijden/fietser';
import { vanaf } from '../rijden/plaats';
import type { Rijdbaar } from '../typen';
import type { Grepen } from '../vorm/bouwFiets';
import { maakFietsding } from './handelingen';
import { maakKern, type Fietsopzet } from './kern';

const BEWAAR_S = 5;
/** Loop je zo ver weg van een uitgetrokken bovenrek, dan schuift het terug. */
const GOOT_TERUG_M = 5;

/** Hoe jouw personage erbij is: op het zadel, of links naast de fiets als daar ruimte is. */
function houdingBij(beeld: Fietsbeeld, rijdbaar: Rijdbaar): Houding {
  const { x, y, z, hoek } = beeld;
  if (beeld.modus === 'rijden') return { x, y, z, hoek, gebaar: 'zitten', snelheid: beeld.snelheid };
  const plek = ([[-0.12, -0.52], [-0.12, 0.52], [-1, 0]] as const).map(([v, r]) => vanaf(beeld, v, r)).find((kant) => rijdbaar(kant));
  const snelheid = Math.abs(beeld.snelheid);
  return { ...(plek ?? { x, y, z }), hoek, snelheid, gebaar: snelheid > 0.1 ? 'lopen' : 'staan' };
}

/** Eén fiets die van jou is: in het rek, op straat, aan je hand of onder je zadel. */
export function maakMijnFiets(opzet: Fietsopzet) {
  const kern = maakKern(opzet);
  const { nu, fiets, fietser, rek, hier, toonRust, volgGoot, geheugen } = kern;
  const { stalling, station, rijdbaar } = opzet;
  const bedienbaar = maakFietsding(kern);
  let bewaard = 0;
  const begin = rek();
  if (begin) stalling?.stalling.reserveer(begin.id, true);
  toonRust();

  function onthoud(sec: number, { x, y, z, hoek }: Fietsbeeld) {
    bewaard += sec;
    if (bewaard < BEWAAR_S) return;
    bewaard = 0;
    nu.plaats = { station, stand: { x, y, z, hoek } };
    opzet.bewaar?.(geheugen());
  }
  function rust() {
    const plek = rek();
    if (!plek?.boven) return;
    volgGoot();
    const { x, z } = fiets.groep.position;
    if (Math.hypot(x - nu.ik.x, z - nu.ik.z) > GOOT_TERUG_M) stalling?.stalling.trekGoot(plek.id, false);
  }

  return {
    groep: fiets.groep,
    bedienbaar,
    /** Stuurt de speler nu de fiets in plaats van zijn eigen benen? */
    bestuurt: () => nu.mee,
    modus: () => (nu.mee ? fietser.modus() : null),
    stand: fietser.stand,
    geheugen,
    zetLicht: fiets.zetLicht,
    /** Waar handen, voeten en zadel nu zijn; `null` als je de fiets niet bij je hebt. */
    grepen: (): Grepen | null => (nu.mee ? fiets.grepen() : null),
    /** Waar je heen moet om hem te vinden, met een zinnetje erbij. `null` als hij bij een ander station staat. */
    zoek(): { doel: Plaats; uitleg: string } | null {
      if (!hier()) return null;
      const plek = rek();
      const uitleg = plek ? `Gang ${plek.gang}, nummer ${plek.nummer}${plek.boven ? ', bovenste rek' : ''}` : 'Je fiets staat op straat';
      return { doel: bedienbaar.sta(), uitleg };
    },
    /** Elke stap, ook als de fiets stilstaat. Geeft jouw houding terug zolang je de fiets bij je hebt. */
    ververs(sec: number, stuur: Stuur, ik: Plaats): Houding | null {
      nu.ik = ik;
      if (!nu.mee) {
        rust();
        return null;
      }
      const beeld = fietser.ververs(sec, stuur, rijdbaar);
      nu.ik = beeld;
      fiets.zetStand(beeld);
      onthoud(sec, beeld);
      return houdingBij(beeld, rijdbaar);
    },
    opruimen: fiets.opruimen,
  };
}

export type MijnFiets = ReturnType<typeof maakMijnFiets>;
