import * as THREE from 'three';
import type { Punt } from '../../spoor/spoorpad';
import { oppervlak } from '@/lib/wegen/grenzen';
import { verzamel, voltooi, type Werk } from '../../navigatie/werk';
import { metSneeuw } from '../sneeuw';
import { maakGolf, type Golf } from './hoogte/golf';
import { snijUit, type Driehoek } from './snijUit';
import { PEILHOOGTE } from './typen';
import { driehoeken } from './vormen';

/** Zo ver ligt de foto onder de rijbaan of het water, zodat hij er niet doorheen steekt. */
const ONDER_M = 0.05;
/** Per vak werken houdt het snel: een lange gracht versnippert dan niet het hele vlak. */
const VAK_M = 20;

interface Vlakken {
  /** Waar je naar beneden kunt, en diep water. */
  openingen: readonly (readonly Punt[])[];
  /** Gewoon water. In een vak waar dit ligt, gaat de foto eronder. */
  water: readonly (readonly Punt[])[];
}

const kaderVan = (vlak: Driehoek) => {
  const [xs, zs] = [vlak.map(([x]) => x), vlak.map(([, z]) => z)];
  return { vlak, west: Math.min(...xs), oost: Math.max(...xs), noord: Math.min(...zs), zuid: Math.max(...zs) };
};
type Driehoekkader = ReturnType<typeof kaderVan>;
/** West, noord, oost en zuid in meters. */
export type Kader = readonly [x1: number, z1: number, x2: number, z2: number];

const kadersVan = (ringen: Vlakken['water']) => verzamel(ringen, 10, (ring) => driehoeken([[...ring]]).map(kaderVan));

interface Blok {
  i: number;
  j: number;
  tot: number;
  onder: number;
  soort: number;
}

/** Voegt gelijke buurvakken samen tot zo groot mogelijke rechthoeken, zodat een leeg veld maar twee driehoeken kost. */
export function voegVakkenSamen(soort: readonly number[], breed: number): Blok[] {
  const klaar = new Uint8Array(soort.length);
  const uit: Blok[] = [];
  for (let begin = 0; begin < soort.length; begin++) {
    if (klaar[begin]) continue;
    const [i, j, eigen] = [begin % breed, Math.floor(begin / breed), soort[begin]!];
    const past = (k: number, rij: number) => !klaar[rij * breed + k] && soort[rij * breed + k] === eigen;
    let [tot, onder] = [i + 1, j + 1];
    while (tot < breed && past(tot, j)) tot++;
    while (onder * breed < soort.length && Array.from({ length: tot - i }, (_, k) => past(i + k, onder)).every(Boolean)) onder++;
    for (let rij = j; rij < onder; rij++) klaar.fill(1, rij * breed + i, rij * breed + tot);
    uit.push({ i, j, tot, onder, soort: eigen });
  }
  return uit;
}

/** Een gebied in vakken: per vak wat ervan overblijft, en of er gewoon water ligt. Hele, gelijke vakken worden één stuk. */
function* verdeel({ openingen, water }: Vlakken, [x1, z1, x2, z2]: Kader) {
  const [open, nat] = [yield* kadersVan(openingen), yield* kadersVan(water)];
  const [breed, hoog] = [Math.ceil((x2 - x1) / VAK_M), Math.ceil((z2 - z1) / VAK_M)];
  const opX = (i: number) => Math.min(x2, x1 + i * VAK_M);
  const opZ = (j: number) => Math.min(z2, z1 + j * VAK_M);
  const raakt = ({ west, oost, noord, zuid }: Driehoekkader, i: number, j: number) =>
    west < opX(i + 1) && oost > opX(i) && noord < opZ(j + 1) && zuid > opZ(j);
  /** Per driehoek alleen de vakken eronder: alle vakken met alle driehoeken vergelijken liet het beeld een halve seconde stilstaan. */
  const perVak = (delen: readonly Driehoekkader[], doe: (nummer: number, deel: Driehoekkader) => void) => {
    const tot = (waarde: number, hoogstens: number) => Math.min(hoogstens - 1, Math.floor(waarde / VAK_M));
    for (const deel of delen) {
      for (let j = Math.max(0, tot(deel.noord - z1, hoog)); j <= tot(deel.zuid - z1, hoog); j++) {
        for (let i = Math.max(0, tot(deel.west - x1, breed)); i <= tot(deel.oost - x1, breed); i++) {
          if (raakt(deel, i, j)) doe(j * breed + i, deel);
        }
      }
    }
  };
  // 0 is droog en 1 is nat; een vak met een opening krijgt een eigen getal en blijft dus los.
  const soort = new Array<number>(breed * hoog).fill(0);
  perVak(nat, (nummer) => (soort[nummer] = 1));
  yield;
  const gatenIn = new Map<number, Driehoek[]>();
  perVak(open, (nummer, { vlak }) => {
    const hier = gatenIn.get(nummer);
    if (hier) hier.push(vlak);
    else gatenIn.set(nummer, [vlak]);
  });
  for (const nummer of gatenIn.keys()) soort[nummer]! += (nummer + 1) * 2;
  const blokken = voegVakkenSamen(soort, breed);
  yield;
  return yield* verzamel(blokken, 60, ({ i, j, tot, onder, soort: hier }) => {
    const vlak = driehoeken([[[opX(i), opZ(j)], [opX(tot), opZ(j)], [opX(tot), opZ(onder)], [opX(i), opZ(onder)]]]);
    return [{ nat: hier % 2 === 1, vlakken: snijUit(vlak, gatenIn.get(j * breed + i) ?? []) }];
  });
}

/**
 * De foto ligt ook onder de straten: mist de kaart een stuk, dan zie je die en geen gat. Hij ligt vlak onder de straat, want dieper hangt
 * hij in een kelder, een perron of een stalling. Alleen waar gewoon water is, gaat hij daar nog onder. Diep water en plekken waar je naar
 * beneden kunt blijven open.
 */
export const maakOndergrond = (...opzet: Parameters<typeof werkOndergrond>) => voltooi(werkOndergrond(...opzet));

/** Hetzelfde in kleine hapjes, voor onderweg. */
export function* werkOndergrond(
  foto: THREE.Texture, vlakken: Vlakken, straal: number, golf: Golf = maakGolf(undefined),
  gebied: Kader = [-straal, -straal, straal, straal],
): Werk<THREE.Mesh<THREE.BufferGeometry, THREE.Material>> {
  const delen = yield* verzamel(yield* verdeel(vlakken, gebied), 60, ({ nat, vlakken: hier }) => {
    // Linksom gezien van boven, zodat het vlak naar boven kijkt.
    const punten = golf.vouw(hier).flatMap((vlak) => (oppervlak(vlak) > 0 ? [...vlak].reverse() : vlak));
    return punten.map((punt) => ({ punt, y: golf.hoogte(punt, nat ? PEILHOOGTE.water : PEILHOOGTE.laag, nat) - ONDER_M }));
  });
  yield;
  const vorm = new THREE.BufferGeometry();
  vorm.setAttribute('position', new THREE.Float32BufferAttribute(delen.flatMap(({ punt: [x, z], y }) => [x, y, z]), 3));
  vorm.setAttribute('normal', new THREE.Float32BufferAttribute(delen.flatMap(() => [0, 1, 0]), 3));
  vorm.setAttribute('uv', new THREE.Float32BufferAttribute(
    delen.flatMap(({ punt: [x, z] }) => [x / (straal * 2) + 0.5, 0.5 - z / (straal * 2)]), 2,
  ));
  const vlak = new THREE.Mesh(vorm, metSneeuw(new THREE.MeshStandardMaterial({ map: foto, roughness: 0.9 })));
  vlak.receiveShadow = true;
  return vlak;
}
