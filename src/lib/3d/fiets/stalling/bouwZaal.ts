import * as THREE from 'three';
import type { Punt } from '../../spoor/spoorpad';
import { ligtIn } from '../../spoor/wereld';
import type { Bedienbaar, Hindernis, Plaats, Stand } from '../../wereld/typen';
import type { Rijdbaar } from '../typen';
import { maakBouwsel, type Bouwsel, type Stof } from '../vorm/bouwsel';
import { stallingdingen } from './bediening';
import type { Bord } from './borden';
import { maakStalling, maakStallingstof, type Stalling, type Stallingopzet } from './bouwStalling';
import { snij, wandvlak, type Zijde } from './omtrek';
import { GANG_BREED_M, maakRijen, REK_DIEP_M, type Blok, type Opstelling, type Rekplek } from './opstelling';
import { maakVerplaatser } from './plaatsStalling';
import { maakBovengoten, type Greep } from './goten';
import { bouwOndergoten, bouwRek, omRek } from './rekken';
import { bouwRijroute, vlakte, type Rijroute } from './rijroute';
import { bouwBalie, bouwPalen, bouwPomp, WAND } from './schil';
import type { Geparkeerd, Zone } from './vulling';
import { maakZaalborden, type Rijbord } from './zaalborden';
import { bouwGolfplaat, deelborden, legVoetgangers, zetRekborden, zetStapborden, type Stapbord } from './zaaldelen';

/** Zoveel gangen horen bij één zone. */
const GANGEN_PER_ZONE = 6;
/** Verderop verdwijnen de goten achter de fietsen. */
const GOTEN_M = 16;
const ZUIL_M = 0.2;
const VOEL_M = 0.05;
/** De losse onderdelen zijn gemaakt voor een stalling van deze maat. */
const LOS_MAAT = { breed: 12, diep: 12 };

/** Een zaal met een eigen vorm. Alles in de maten van de stalling: `omtrek` ligt linksom, gangen lopen langs x. */
export interface Zaal {
  omtrek: Punt[];
  wanden: readonly Zijde[];
  hoog: number;
  blokken: readonly Blok[];
  zuilen: readonly Punt[];
  /** Hier mag je fietsen; ernaast loop je met je fiets aan de hand. */
  route: Rijroute;
  /** Wanden van geribbelde staalplaat. */
  golfplaat: readonly Zijde[];
  /** Ruiten waar de omgeving zelf iets achter zet; hier houden ze je alleen tegen. */
  ruiten: readonly Zijde[];
  rijen: readonly Rijbord[];
  /** Losse borden op een voet langs de route. */
  stapborden: readonly Stapbord[];
  /** Lampen boven de brede paden, als lijnen. */
  lampen: readonly Zijde[];
  /** Ronde lampen bij de uitgangen. */
  rondlampen: readonly Punt[];
  borden: readonly Bord[];
  los: readonly Geparkeerd[];
  /** Waar de voorkant van een gewone stalling zou liggen voor elk onderdeel. */
  /** Wat het station zelf tekent, maar waar je hier niet doorheen loopt, zoals de winkel. */
  inbouw?: readonly Hindernis[];
  /** Hier ligt de vloer van een draaideur: daar loop je doorheen, maar niet met een fiets. */
  draaideuren?: readonly Punt[][];
  onderdelen: Record<'balie' | 'pomp' | 'palen', Stand>;
  begin: string;
}

/** Een balk tussen twee punten op de grond. */
export function balk(b: Bouwsel, { van, tot }: Zijde, [breed, hoog]: readonly [number, number], y: number, stof: Stof) {
  const [dx, dz] = [tot[0] - van[0], tot[1] - van[1]];
  const vorm = new THREE.BoxGeometry(Math.hypot(dx, dz), hoog, breed).rotateY(-Math.atan2(dz, dx));
  b.vorm(vorm.translate((van[0] + tot[0]) / 2, y, (van[1] + tot[1]) / 2), stof);
}

function bouwWanden(b: Bouwsel, { wanden, hoog }: Zaal): Hindernis[] {
  return wanden.map((zijde) => {
    const vak = wandvlak(zijde, WAND, hoog);
    const [van, tot, tot2, van2] = vak.vlak as [Punt, Punt, Punt, Punt];
    const midden: Zijde = { van: [(van[0] + van2[0]) / 2, (van[1] + van2[1]) / 2], tot: [(tot[0] + tot2[0]) / 2, (tot[1] + tot2[1]) / 2] };
    balk(b, midden, [WAND, hoog], hoog / 2, 'wand');
    balk(b, midden, [WAND + 0.03, 0.16], 0.08, 'staal');
    return vak;
  });
}

/** Vloer, plafond, balken boven de rekken en licht. */
function bouwRuimte(b: Bouwsel, { omtrek, hoog, blokken, lampen, rondlampen }: Zaal, { rekken }: Opstelling) {
  vlakte(b, omtrek, 0, 'gietvloer');
  vlakte(b, omtrek, hoog, 'ruwbeton', true);
  for (const { van, tot, voor, achter } of rekken) {
    b.doos([(van + tot) / 2, 0.002, -(voor + achter) / 2], [tot - van, 0.003, REK_DIEP_M], 'schaduw');
  }
  const rug = GANG_BREED_M / 2 + REK_DIEP_M;
  const ruggen = new Set(blokken.flatMap(({ z }) => [z - rug, z + rug].map((op) => Math.round(op * 100) / 100)));
  for (const z of ruggen) for (const [van, tot] of snij(omtrek, z)) {
    b.doos([(van + tot) / 2, hoog - 0.1, -z], [tot - van, 0.24, 0.4], 'ruwbeton');
  }
  for (const { z, van, tot } of blokken) for (const zij of [-0.55, 0.55]) {
    b.doos([(van + tot) / 2, hoog - 0.05, -z + zij], [tot - van, 0.05, 0.09], 'lamp');
  }
  for (const [x, z] of rondlampen) b.buis([x, hoog - 0.09, -z], [x, hoog, -z], 0.32, 'lamp', 20);
  for (const lijn of lampen) balk(b, lijn, [0.12, 0.05], hoog - 0.05, 'lamp');
}

const bouwZuilen = (b: Bouwsel, { zuilen, hoog }: Zaal) => zuilen.map(([x, z]): Hindernis => {
  b.buis([x, 0, -z], [x, hoog, -z], ZUIL_M, 'wand', 16);
  const vlak: Punt[] = [[x - ZUIL_M, z - ZUIL_M], [x + ZUIL_M, z - ZUIL_M], [x + ZUIL_M, z + ZUIL_M], [x - ZUIL_M, z + ZUIL_M]];
  return { vlak, van: 0, tot: hoog };
});

/** Balie, pomp en incheckpalen, elk op zijn eigen plek in de zaal. */
function bouwOnderdelen(b: Bouwsel, { hoog, onderdelen }: Zaal): { hindernissen: Hindernis[]; dingen: Bedienbaar[] } {
  const maat = { ...LOS_MAAT, hoog };
  const maak = { balie: () => bouwBalie, pomp: () => (deel: Bouwsel) => [bouwPomp(deel, maat)], palen: () => bouwPalen };
  const hoort = { balie: 'stalling-balie', pomp: 'stalling-pomp', palen: 'stalling-paal' };
  const alle = stallingdingen(maat);
  const uit = (['balie', 'pomp', 'palen'] as const).map((soort) => {
    const plek = onderdelen[soort];
    const { naarWereld, stand } = maakVerplaatser(plek);
    const eigen = maakBouwsel();
    const vakken = maak[soort]()(eigen, maat);
    b.gekleurd(eigen.klaar().rotateY(-plek.hoek).translate(plek.x, plek.y, plek.z));
    return {
      hindernissen: vakken.map((vak): Hindernis => ({ ...vak, vlak: vak.vlak.map(([x, z]): Punt => {
        const na = naarWereld({ x, y: 0, z });
        return [na.x, na.z];
      }) })),
      dingen: alle.filter(({ id }) => id.startsWith(hoort[soort])).map((ding): Bedienbaar => ({
        ...ding, plek: () => naarWereld(ding.plek()), ...(ding.sta && { sta: () => stand(ding.sta!()) }),
      })),
    };
  });
  return { hindernissen: uit.flatMap(({ hindernissen }) => hindernissen), dingen: uit.flatMap(({ dingen }) => dingen) };
}

interface Rekzone extends Zone {
  letters: ReadonlySet<string>;
}

export function maakZones({ gangen, rekken }: Opstelling, per = GANGEN_PER_ZONE): Rekzone[] {
  return Array.from({ length: Math.ceil(gangen.length / per) }, (_, i) => {
    const letters = new Set(gangen.slice(i * per, (i + 1) * per).map(({ letter }) => letter));
    const eigen = rekken.filter(({ gang }) => letters.has(gang));
    const z = eigen.flatMap(({ voor, achter }) => [voor, achter]);
    return {
      letters,
      van: [Math.min(...eigen.map(({ van }) => van)), Math.min(...z)], tot: [Math.max(...eigen.map(({ tot }) => tot)), Math.max(...z)],
    };
  });
}

/** Rekken per zone; de goten zie je alleen van dichtbij. */
export function bouwZones(
  { rekken, plekken }: Opstelling, zones: readonly Rekzone[], materiaal: THREE.Material, greep: Greep = 'rood',
) {
  const delen = zones.map((zone) => {
    const [frame, onder] = [maakBouwsel(), maakBouwsel()];
    for (const rek of rekken.filter(({ gang }) => zone.letters.has(gang))) {
      bouwRek(frame, rek, true);
      bouwOndergoten(onder, rek);
    }
    const boven = maakBovengoten(plekken.filter(({ gang }) => zone.letters.has(gang)), materiaal, greep);
    return { zone, frame: new THREE.Mesh(frame.klaar(), materiaal), onder: new THREE.Mesh(onder.klaar(), materiaal), boven };
  });
  return {
    frames: delen.map(({ frame }) => frame),
    goten: delen.flatMap(({ onder, boven }) => [onder, boven.goten]),
    opruimen: () => delen.forEach(({ boven }) => boven.opruimen()),
    zet: (plek: Rekplek, uit: number) => delen.find(({ zone }) => zone.letters.has(plek.gang))?.boven.zet(plek, uit),
    ververs({ x, z }: Plaats) {
      for (const { zone: { van, tot }, onder, boven } of delen) {
        const ver = Math.hypot(Math.max(van[0] - x, 0, x - tot[0]), Math.max(van[1] - z, 0, z - tot[1]));
        onder.visible = boven.goten.visible = ver < GOTEN_M;
        if (onder.visible) boven.ververs({ x, y: 0, z });
      }
    },
  };
}

const maakRijdbaar = ({ omtrek, route, draaideuren = [] }: Zaal) => (hindernissen: readonly Hindernis[]): Rijdbaar => ({ x, y, z }) => {
  if (Math.abs(y) > 1 || !ligtIn([x, z], omtrek) || draaideuren.some((gat) => ligtIn([x, z], gat))) return null;
  if (hindernissen.some(({ vlak }) => ligtIn([x, z], vlak) || ligtIn([x + VOEL_M, z + VOEL_M], vlak))) return null;
  return { soort: [route.rand, ...route.door].some((vlak) => ligtIn([x, z], vlak)) ? 'fietspad' : 'voetgebied', hoogte: 0 };
};

/** Grote stalling met een eigen omtrek. Werkt verder precies als `bouwStalling`. */
export function bouwZaal(zaal: Zaal, vul: Pick<Stallingopzet, 'toeval' | 'bezetting' | 'huur'>): Stalling {
  const opstelling = maakRijen(zaal.blokken);
  const stof = maakStallingstof();
  const b = maakBouwsel();
  bouwRuimte(b, zaal, opstelling);
  const wanden = bouwWanden(b, zaal);
  const zuilen = [...bouwZuilen(b, zaal), ...bouwRijroute(b, zaal.route, zaal.hoog)];
  const stap = zetStapborden(b, zaal.stapborden);
  const glas = [
    ...zaal.golfplaat.map((zijde) => bouwGolfplaat(b, zijde, zaal.hoog)),
    ...zaal.ruiten.map((zijde) => wandvlak(zijde, WAND, zaal.hoog)),
  ];
  const eind = zetRekborden(b, opstelling);
  legVoetgangers(b, zaal.blokken);
  const { hindernissen, dingen } = bouwOnderdelen(b, zaal);
  const zones = maakZones(opstelling);
  const rekken = bouwZones(opstelling, zones, stof.materiaal);
  return maakStalling({
    opstelling, zones, dingen, omtrek: zaal.omtrek,
    vloeren: [{ id: 'fietsenstalling', soort: 'hal', vlak: zaal.omtrek, gaten: [...(zaal.draaideuren ?? [])], hoogte: () => 0 }],
    begin: zaal.begin,
    vast: [new THREE.Mesh(b.klaar(), stof.materiaal), ...rekken.frames],
    goten: { delen: rekken.goten, zet: rekken.zet },
    borden: maakZaalborden([...zaal.borden, ...stap.borden, ...eind, ...deelborden(zaal.blokken, zaal.hoog)], zaal.rijen),
    hindernissen: [
      ...wanden, ...zuilen, ...stap.hindernissen, ...glas, ...(zaal.inbouw ?? []),
      ...hindernissen, ...opstelling.rekken.map((rek) => omRek(rek, true)),
    ],
    los: zaal.los.filter(({ id }) => vul.huur || !id.startsWith('huur')),
    rijdbaar: maakRijdbaar(zaal),
    ververs: rekken.ververs,
  }, stof, vul);
}
