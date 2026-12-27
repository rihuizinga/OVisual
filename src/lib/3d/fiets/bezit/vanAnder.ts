import type * as THREE from 'three';
import type { Bedienbaar, Handeling, Plaats, Stand } from '../../wereld/typen';
import type { Fietsbron } from '../parkeren/straatrij';
import { vanaf } from '../rijden/plaats';
import type { Fietstype } from '../typen';
import type { Fietswereld } from './kern';
import { maakMijnFiets, type MijnFiets } from './mijnFiets';
import type { Fietsplaats } from './opslag';

/** Een geparkeerde fiets waar je bij kunt, van iemand anders. */
interface Kandidaat {
  id: string;
  type: Fietstype;
  kleur: string;
  /** Waar hij hoort. */
  stand: Stand;
  plaats: Fietsplaats;
  /** Bovenin een rek: dat trek je eerst naar beneden. */
  boven: boolean;
  /** Komt uit de stalling, en niet van de straat. */
  binnen: boolean;
}

/** Wat anderen, zoals de politie, over een gestolen fiets te horen krijgen. */
export interface Diefstal {
  fiets: { id: string; type: Fietstype; kleur: string };
  plek: Plaats;
}

export interface Diefstalopzet {
  /** Fietsen langs de straat. */
  straatfietsen?: Fietsbron | undefined;
  /** Je hebt net de fiets van een ander gepakt. */
  bijDiefstal?: ((diefstal: Diefstal) => void) | undefined;
  /** De fiets staat weer waar hij hoort. */
  bijTerug?: ((diefstal: Diefstal) => void) | undefined;
}

interface Meegenomen {
  van: Kandidaat;
  fiets: MijnFiets;
  /** Is hij al eens van zijn plek geweest? */
  weg: boolean;
}

const NAAM = 'Fiets van een ander';
const [BEREIK_M, VERDIEPING_M, ELKE_S] = [1.7, 2.4, 0.2];
/** Zo ver achter en naast het midden van de fiets sta je als het bovenrek naar beneden komt. */
const UIT_DE_WEG = [-1.75, 0.6] as const;
/** Staat je eigen fiets hier, dan gaat die voor. */
const EIGEN_M = 1.6;
/** Zet je hem zo dicht bij zijn oude plek neer, dan zet je hem terug. */
const TERUG_M = 2.5;
/** Loop je zo ver weg zonder hem te pakken, dan schuift het bovenrek weer dicht. */
const LAAT_M = 5;
/** Zoveel fietsen blijven staan waar jij ze liet; daarna gaat de oudste terug. */
const HOOGUIT = 6;

const naamVan = ({ id }: Kandidaat) => `ander ${id}`;
const ver = (a: Plaats, b: Plaats) => Math.hypot(a.x - b.x, a.z - b.z);
/** Waar je hand hem pakt: in een rek achterop, want daar sta jij. */
const greep = ({ stand, plaats }: Kandidaat) => {
  const { x, y, z } = vanaf(stand, 'rek' in plaats ? -0.6 : 0);
  return { x, y: y + 0.95, z };
};

/** Alle fietsen van anderen waar je nu bij kunt, dichtstbij eerst. */
function zoekKandidaten({ station, stalling, straatfietsen }: Fietswereld & Diefstalopzet, ik: Plaats): Kandidaat[] {
  const buiten = (straatfietsen?.bij(ik) ?? []).map(({ id, type, kleur, x, y, z, hoek }): Kandidaat => {
    const stand = { x, y, z, hoek };
    return { id, type, kleur, stand, plaats: { station, stand }, boven: false, binnen: false };
  });
  const binnen = (stalling?.vanAnderen(ik) ?? []).map(({ id, type, kleur, stand, rek }): Kandidaat => ({
    id, type, kleur, stand, plaats: rek ? { station, rek: id } : { station, stand }, boven: rek === 'boven', binnen: true,
  }));
  return [...buiten, ...binnen]
    .filter((een) => ver(greep(een), ik) < BEREIK_M && Math.abs(een.stand.y - ik.y) < VERDIEPING_M)
    .sort((a, b) => ver(greep(a), ik) - ver(greep(b), ik));
}

const melding = ({ van: { id, type, kleur }, fiets }: Meegenomen): Diefstal => {
  const { x, y, z } = fiets.groep.position;
  return { fiets: { id, type, kleur }, plek: { x, y, z } };
};

/** De fietsen die uit hun rij zijn, en hoe ze daar weer in komen. */
function maakMeegenomen(opzet: Fietswereld & Diefstalopzet, groep: THREE.Object3D) {
  const { stalling, straatfietsen, bijDiefstal, bijTerug } = opzet;
  let mee: Meegenomen[] = [];
  let verborgen: ReadonlySet<string> = new Set();

  function werkBij(nieuw: Meegenomen[]) {
    mee = nieuw;
    verborgen = new Set(mee.filter(({ van }) => !van.binnen).map(({ van }) => van.id));
    straatfietsen?.verberg(verborgen);
  }
  /** Weer in de rij waar hij vandaan kwam. */
  function brengTerug(deel: Meegenomen) {
    const gemeld = melding(deel);
    deel.fiets.opruimen();
    if (deel.van.binnen) stalling?.stalling.brengTerug(deel.van.id);
    werkBij(mee.filter((ander) => ander !== deel));
    if (deel.weg) bijTerug?.(gemeld);
  }
  function neem(van: Kandidaat, ik: Plaats) {
    if (mee.length >= HOOGUIT) brengTerug(mee[0]!);
    const { type, kleur, plaats } = van;
    if (van.binnen) stalling?.stalling.leen(van.id);
    const fiets = maakMijnFiets({
      ...opzet, id: naamVan(van), naam: NAAM, vanAnder: true, begin: { type, kleur, opSlot: false, plaats },
      bijPak() {
        deel.weg = true;
        bijDiefstal?.(melding(deel));
      },
      bewaar() {
        if (!fiets.bestuurt() && ver(fiets.groep.position, van.stand) < TERUG_M) brengTerug(deel);
      },
    });
    const deel: Meegenomen = { van, fiets, weg: false };
    groep.add(fiets.groep);
    werkBij([...mee, deel]);
    if (van.boven) stalling?.stalling.trekGoot(van.id, true);
    else fiets.pak(ik);
  }
  const laatste = () => mee.find(({ fiets }) => fiets.bestuurt()) ?? mee.findLast(({ weg }) => weg);
  return {
    fietsen: () => mee.map(({ fiets }) => fiets),
    neem,
    /** Voor wie op diefstal let, zoals de politie. */
    diefstal: {
      /** De gestolen fiets die nog niet terug is, ook als hij nu ergens geparkeerd staat. */
      bezig: () => laatste()?.van.id ?? null,
      /** Zet hem terug op zijn plek; zat je erop, dan sta je er weer naast. */
      teruggeven() {
        const deel = laatste();
        if (deel) brengTerug(deel);
      },
    },
    kijkRond(ik: Plaats) {
      for (const deel of mee) if (!deel.weg && ver(deel.van.stand, ik) > LAAT_M) brengTerug(deel);
      // Ligt er een nieuw stuk straat, dan weet dat nog niet wat er weg is.
      straatfietsen?.verberg(verborgen);
    },
  };
}

/** Elke geparkeerde fiets kun je meenemen. Hij is van een ander, dus dat heet stelen; terugzetten kan altijd. */
export function maakVanAnder(opzet: Fietswereld & Diefstalopzet, groep: THREE.Object3D, mijne: () => readonly MijnFiets[]) {
  const { fietsen, neem, diefstal, kijkRond } = maakMeegenomen(opzet, groep);
  /** De dichtstbijzijnde fiets, en als die er is ook de dichtstbijzijnde bovenin een rek. */
  let keuzes: Kandidaat[] = [];
  let sinds = ELKE_S;
  let ik: Plaats = { x: Infinity, y: 0, z: Infinity };

  function kies(): Kandidaat[] {
    const bezig = [...mijne(), ...fietsen()].some(({ groep: { position } }) =>
      ver(position, ik) < EIGEN_M && Math.abs(position.y - ik.y) < VERDIEPING_M);
    const er = bezig ? [] : zoekKandidaten(opzet, ik);
    return [false, true].flatMap((boven) => er.find((een) => een.boven === boven) ?? []);
  }
  function pak(van: Kandidaat) {
    keuzes = [];
    neem(van, ik);
  }
  function handelingen(van: Kandidaat): readonly Handeling[] {
    // De knop blijft soms even staan. Heb je hem al, dan hoort daar wat je er nu mee kunt.
    const al = fietsen().find(({ id }) => id === naamVan(van));
    if (al) return al.dingen()[0]?.handelingen() ?? [];
    const naam = van.boven ? 'Rek naar beneden trekken' : 'Fiets stelen';
    return [{ id: van.boven ? 'goot' : 'pak', naam, gebaar: 'pakken', doe: () => pak(van) }];
  }
  const naarDing = (van: Kandidaat): Bedienbaar => ({
    id: naamVan(van), naam: van.boven ? `${NAAM}, bovenste rek` : NAAM, bereik: BEREIK_M, plek: () => greep(van),
    handelingen: () => handelingen(van),
    // Een bovenrek komt naar je toe: daar ga je eerst een stap voor opzij.
    ...(van.boven && { sta: () => ({ ...vanaf(van.stand, ...UIT_DE_WEG), y: ik.y, hoek: van.stand.hoek }) }),
  });

  return {
    fietsen, diefstal,
    /** Bij een fiets in een rek sta je al in het gangpad: daar hoef je nergens heen te lopen. */
    dingen: (): Bedienbaar[] => [
      ...fietsen().flatMap((fiets) => fiets.dingen()).map((ding) => (ding.vanElkeKant?.() ? ding : { ...ding, sta: undefined })),
      ...keuzes.map(naarDing),
    ],
    ververs(sec: number, waar: Plaats) {
      ik = waar;
      sinds += sec;
      if (sinds < ELKE_S) return;
      sinds = 0;
      kijkRond(ik);
      keuzes = kies();
    },
    opruimen: () => fietsen().forEach((fiets) => fiets.opruimen()),
  };
}
