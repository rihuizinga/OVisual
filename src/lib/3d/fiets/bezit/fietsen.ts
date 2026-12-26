import * as THREE from 'three';
import type { Stuur } from '../../wereld/bediening';
import type { Bedienbaar, Houding, Plaats } from '../../wereld/typen';
import type { Fietstype } from '../typen';
import { FIETSSOORTEN } from '../vorm/soorten';
import type { Fietswereld } from './kern';
import { maakMijnFiets, type MijnFiets } from './mijnFiets';
import { bewaarFiets, leesFiets, type Fietsgeheugen, type Opslag } from './opslag';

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

/** Huurfietsen: je leent er een om rond te fietsen. Doen alsof, zonder account of betaling, en alleen waar de stalling ze heeft. */
function maakVerhuur(wereld: Opzet, groep: THREE.Group, magLenen: () => boolean) {
  let geleend: { id: string; fiets: MijnFiets } | null = null;
  const { stalling } = wereld;
  const voorste = () => stalling?.stalling.huurfietsen()[0] ?? null;
  const plekVan = (x: number, z: number) => stalling!.naarWereld({ x, y: 0, z, hoek: 0 });

  function leen() {
    const keuze = voorste();
    if (!keuze || !stalling) return;
    const { x, z } = keuze.houding;
    stalling.stalling.leen(keuze.id);
    const stand = stalling.naarWereld({ x, y: 0, z: z + 1.9, hoek: Math.PI });
    const begin: Fietsgeheugen = { type: 'huurfiets', kleur: '#e8b51c', opSlot: false, plaats: { station: wereld.station, stand } };
    geleend = { id: keuze.id, fiets: maakMijnFiets({ ...wereld, id: 'huurfiets', naam: 'Huurfiets', begin }) };
    groep.add(geleend.fiets.groep);
  }
  function leverIn() {
    if (!geleend) return;
    geleend.fiets.opruimen();
    stalling?.stalling.brengTerug(geleend.id);
    geleend = null;
  }
  const rek: Bedienbaar = {
    id: 'huurfietsen', naam: 'Huurfietsen', bereik: 2.6,
    plek() {
      const { x, z } = (voorste() ?? { houding: { x: -3, z: -4.6 } }).houding;
      return { ...plekVan(x, z), y: (stalling?.naarWereld({ x, y: 0, z, hoek: 0 }).y ?? 0) + 0.9 };
    },
    handelingen: () => (geleend
      ? [{ id: 'inleveren', naam: 'Huurfiets inleveren', gebaar: 'pakken', doe: leverIn }]
      : magLenen() && voorste() ? [{ id: 'leen', naam: 'Huurfiets lenen (alsof)', gebaar: 'pakken', doe: leen }] : []),
    reden: () => (magLenen() ? null : 'Zet eerst je eigen fiets weg'),
  };
  return { fiets: () => geleend?.fiets ?? null, dingen: () => (stalling?.stalling.huur ? [rek] : []), opruimen: leverIn };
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
  const verhuur = maakVerhuur(opzet, groep, () => !eigen?.bestuurt());
  const alle = () => [eigen, verhuur.fiets()].filter((fiets) => fiets !== null);
  const actief = () => alle().find((fiets) => fiets.bestuurt()) ?? null;
  let licht = 0;

  return {
    groep,
    /** De fiets die je nu bij je hebt, of `null` als je gewoon loopt. */
    actief,
    eigen: () => eigen,
    /** Loop je met een fiets, dan kun je alleen die fiets gebruiken, en de huurfiets inleveren. */
    bedienbaar(): Bedienbaar[] {
      const nu = actief();
      const fietsen = nu ? [nu.bedienbaar] : alle().map((fiets) => fiets.bedienbaar);
      return [...fietsen, ...(nu === eigen && eigen ? [] : verhuur.dingen())];
    },
    zetLicht: (sterkte: number) => void (licht = sterkte),
    /** Geeft jouw houding zolang je een fiets bij je hebt; anders `null` en loopt de gewone speler. */
    ververs(sec: number, stuur: Stuur, ik: Plaats): Houding | null {
      let houding: Houding | null = null;
      for (const fiets of alle()) {
        fiets.zetLicht(licht);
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
