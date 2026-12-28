import * as THREE from 'three';
import type { Stuur } from '../../wereld/bediening';
import type { Bedienbaar, Plaats } from '../../wereld/typen';
import type { Fietstype } from '../typen';
import { FIETSSOORTEN } from '../vorm/soorten';
import type { Fietswereld } from './kern';
import { maakMijnFiets, type Fietshouding } from './mijnFiets';
import { bewaarFiets, leesFiets, vergeetFiets, type Fietsgeheugen, type Opslag } from './opslag';
import { maakVanAnder, type Diefstalopzet } from './vanAnder';
import { maakVerhuur } from './verhuur';

interface Opzet extends Fietswereld, Diefstalopzet {
  type?: Fietstype;
  kleur?: string;
  /** Laat weg voor het geheugen van de browser; `null` onthoudt niets. */
  opslag?: Opslag | null;
  /** Waar je fiets staat als er geen stalling is en nog niets is onthouden. */
  begin?: Plaats & { hoek: number };
  /** Hoe hoog de straat ergens ligt. We onthouden een fiets ten opzichte van de straat: verandert die, dan staat hij er nog steeds op. */
  grond?: (x: number, z: number) => number;
}

/** Van hoogte boven de straat naar hoogte in de wereld (`kant` 1), of terug (-1). */
function metGrond(geheugen: Fietsgeheugen | null, { station, grond }: Opzet, kant: 1 | -1): Fietsgeheugen | null {
  if (!grond || !geheugen || geheugen.plaats.station !== station || !('stand' in geheugen.plaats)) return geheugen;
  const { stand } = geheugen.plaats;
  return { ...geheugen, plaats: { station, stand: { ...stand, y: stand.y + kant * grond(stand.x, stand.z) } } };
}

/** Een nieuwe fiets staat onderin, in een gang halverwege: dichtbij genoeg om te vinden, ver genoeg om te zoeken. */
function nieuweFiets({ station, stalling, type = 'stadsfiets', kleur, begin }: Opzet): Fietsgeheugen | null {
  const laag = stalling?.stalling.plekken.filter(({ boven }) => !boven) ?? [];
  const plek = laag.find(({ id }) => id === stalling?.stalling.begin) ?? laag[Math.floor(laag.length * 0.4)];
  const plaats = plek ? { station, rek: plek.id } : begin && { station, stand: begin };
  return plaats ? { type, kleur: kleur ?? FIETSSOORTEN[type].kleuren[1]!, opSlot: true, plaats } : null;
}

/** Klopt wat we onthielden nog? Is het rek verdwenen omdat de stalling anders gebouwd is, dan staat dezelfde fiets op een andere plek. */
function geldig(geheugen: Fietsgeheugen | null, opzet: Opzet): Fietsgeheugen | null {
  const { station, stalling } = opzet;
  if (!geheugen || geheugen.plaats.station !== station || !('rek' in geheugen.plaats)) return geheugen;
  const { rek } = geheugen.plaats;
  if (stalling?.stalling.plekken.some(({ id }) => id === rek)) return geheugen;
  const nieuw = nieuweFiets(opzet);
  return nieuw && { ...geheugen, plaats: nieuw.plaats };
}

/** Alles rond jouw fietsen bij één station: je eigen fiets, een huurfiets en onthouden waar hij staat. */
export function maakFietsen(opzet: Opzet) {
  const groep = new THREE.Group();
  const { opslag } = opzet;
  const lees = (welke: 'eigen' | 'huur') => metGrond(geldig(leesFiets(opslag, welke), opzet), opzet, 1);
  const bewaar = (geheugen: Fietsgeheugen, welke: 'eigen' | 'huur') => bewaarFiets(metGrond(geheugen, opzet, -1)!, opslag, welke);
  const begin = lees('eigen') ?? nieuweFiets(opzet);
  const eigen = begin && maakMijnFiets({
    ...opzet, id: 'mijn-fiets', naam: 'Mijn fiets', begin, bewaar: (geheugen) => bewaar(geheugen, 'eigen'),
  });
  if (eigen) groep.add(eigen.groep);
  const verhuur = maakVerhuur(opzet, groep, {
    magHuren: () => !eigen?.bestuurt(),
    begin: lees('huur'),
    elders() {
      const huur = leesFiets(opslag, 'huur');
      return huur && huur.plaats.station !== opzet.station ? huur : null;
    },
    bewaar: (geheugen) => (geheugen ? bewaar(geheugen, 'huur') : vergeetFiets(opslag, 'huur')),
  });
  const mijne = () => [eigen, verhuur.fiets()].filter((fiets) => fiets !== null);
  const vanAnder = maakVanAnder(opzet, groep, mijne);
  const alle = () => [...mijne(), ...vanAnder.fietsen()];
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
    diefstal: vanAnder.diefstal,
    /** Heb je een fiets bij je, dan kun je alleen die gebruiken; bij de verhuur hoort inleveren daarbij. */
    bedienbaar(): Bedienbaar[] {
      const nu = actief();
      if (nu) return (nu === verhuur.fiets() && verhuur.inleverbalie()) || nu.dingen();
      return [...mijne().flatMap((fiets) => fiets.dingen()), ...verhuur.dingen(), ...vanAnder.dingen()];
    },
    zetLicht: (sterkte: number) => void (licht = sterkte),
    /** Geeft jouw houding zolang je een fiets bij je hebt; anders `null` en loopt de gewone speler. */
    ververs(sec: number, stuur: Stuur, ik: Plaats): Fietshouding | null {
      let houding: Fietshouding | null = null;
      vanAnder.ververs(sec, ik);
      for (const fiets of alle()) {
        fiets.zetLicht(fiets.bestuurt() ? licht : 0);
        houding = fiets.ververs(sec, stuur, ik) ?? houding;
      }
      return houding;
    },
    opruimen() {
      verhuur.opruimen();
      vanAnder.opruimen();
      eigen?.opruimen();
    },
  };
}

export type Fietsen = ReturnType<typeof maakFietsen>;
