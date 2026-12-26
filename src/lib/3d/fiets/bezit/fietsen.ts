import * as THREE from 'three';
import type { Stuur } from '../../wereld/bediening';
import type { Bedienbaar, Plaats } from '../../wereld/typen';
import type { Fietstype } from '../typen';
import { FIETSSOORTEN } from '../vorm/soorten';
import type { Fietswereld } from './kern';
import { maakMijnFiets, type Fietshouding } from './mijnFiets';
import { bewaarFiets, leesFiets, vergeetFiets, type Fietsgeheugen, type Opslag } from './opslag';
import { maakVerhuur } from './verhuur';

interface Opzet extends Fietswereld {
  type?: Fietstype;
  kleur?: string;
  /** Laat weg voor het geheugen van de browser; `null` onthoudt niets. */
  opslag?: Opslag | null;
  /** Waar je fiets staat als er geen stalling is en nog niets is onthouden. */
  begin?: Plaats & { hoek: number };
}

/** Een nieuwe fiets staat onderin, in een gang halverwege: dichtbij genoeg om te vinden, ver genoeg om te zoeken. */
function nieuweFiets({ station, stalling, type = 'stadsfiets', kleur, begin }: Opzet): Fietsgeheugen | null {
  const laag = stalling?.stalling.plekken.filter(({ boven }) => !boven) ?? [];
  const plek = laag[Math.floor(laag.length * 0.4)];
  const plaats = plek ? { station, rek: plek.id } : begin && { station, stand: begin };
  return plaats ? { type, kleur: kleur ?? FIETSSOORTEN[type].kleuren[1]!, opSlot: true, plaats } : null;
}

/** Klopt wat we onthielden nog? Een rek kan verdwenen zijn als de stalling anders gebouwd is. */
function geldig(geheugen: Fietsgeheugen | null, { station, stalling }: Opzet): Fietsgeheugen | null {
  if (!geheugen || geheugen.plaats.station !== station || !('rek' in geheugen.plaats)) return geheugen;
  const { rek } = geheugen.plaats;
  return stalling?.stalling.plekken.some(({ id }) => id === rek) ? geheugen : null;
}

/** Alles rond jouw fietsen bij één station: je eigen fiets, een huurfiets en onthouden waar hij staat. */
export function maakFietsen(opzet: Opzet) {
  const groep = new THREE.Group();
  const { opslag } = opzet;
  const begin = geldig(leesFiets(opslag), opzet) ?? nieuweFiets(opzet);
  const eigen = begin && maakMijnFiets({
    ...opzet, id: 'mijn-fiets', naam: 'Mijn fiets', begin, bewaar: (geheugen) => bewaarFiets(geheugen, opslag),
  });
  if (eigen) groep.add(eigen.groep);
  const verhuur = maakVerhuur(opzet, groep, {
    magHuren: () => !eigen?.bestuurt(),
    begin: geldig(leesFiets(opslag, 'huur'), opzet),
    bewaar: (geheugen) => (geheugen ? bewaarFiets(geheugen, opslag, 'huur') : vergeetFiets(opslag, 'huur')),
  });
  const alle = () => [eigen, verhuur.fiets()].filter((fiets) => fiets !== null);
  const actief = () => alle().find((fiets) => fiets.bestuurt()) ?? null;
  let licht = 0;

  return {
    groep,
    /** De fiets die je nu bij je hebt, of `null` als je gewoon loopt. */
    actief,
    eigen: () => eigen,
    /** De huurfiets die je nu hebt, ook als hij ergens geparkeerd staat. */
    gehuurd: verhuur.fiets,
    huurplek: verhuur.plek,
    /** Heb je een fiets bij je, dan kun je alleen die gebruiken; bij de verhuur hoort inleveren daarbij. */
    bedienbaar(): Bedienbaar[] {
      const nu = actief();
      if (nu) return nu === eigen ? nu.dingen() : verhuur.inleverbalie() ?? nu.dingen();
      return [...alle().flatMap((fiets) => fiets.dingen()), ...verhuur.dingen()];
    },
    zetLicht: (sterkte: number) => void (licht = sterkte),
    /** Geeft jouw houding zolang je een fiets bij je hebt; anders `null` en loopt de gewone speler. */
    ververs(sec: number, stuur: Stuur, ik: Plaats): Fietshouding | null {
      let houding: Fietshouding | null = null;
      for (const fiets of alle()) {
        fiets.zetLicht(fiets.bestuurt() ? licht : 0);
        houding = fiets.ververs(sec, stuur, ik) ?? houding;
      }
      return houding;
    },
    opruimen() {
      verhuur.opruimen();
      eigen?.opruimen();
    },
  };
}

export type Fietsen = ReturnType<typeof maakFietsen>;
