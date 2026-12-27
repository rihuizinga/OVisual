import * as THREE from 'three';
import type { Punt } from '../../spoor/spoorpad';
import { oppervlak } from '@/lib/wegen/grenzen';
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
type Kader = ReturnType<typeof kaderVan>;

const kadersVan = (ringen: Vlakken['water']) => ringen.flatMap((ring) => driehoeken([[...ring]])).map(kaderVan);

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

/** Een vierkant in vakken: per vak wat ervan overblijft, en of er gewoon water ligt. Hele, gelijke vakken worden één stuk. */
function verdeel({ openingen, water }: Vlakken, straal: number) {
  const [open, nat] = [kadersVan(openingen), kadersVan(water)];
  const aantal = Math.ceil((straal * 2) / VAK_M);
  const op = (i: number) => Math.min(straal, i * VAK_M - straal);
  const raakt = ({ west, oost, noord, zuid }: Kader, i: number, j: number) =>
    west < op(i + 1) && oost > op(i) && noord < op(j + 1) && zuid > op(j);
  // 0 is droog en 1 is nat; een vak met een opening krijgt een eigen getal en blijft dus los.
  const soort = Array.from({ length: aantal * aantal }, (_, nummer) => {
    const [i, j] = [nummer % aantal, Math.floor(nummer / aantal)];
    const isNat = Number(nat.some((deel) => raakt(deel, i, j)));
    return open.some((deel) => raakt(deel, i, j)) ? (nummer + 1) * 2 + isNat : isNat;
  });
  return voegVakkenSamen(soort, aantal).map(({ i, j, tot, onder, soort: hier }) => {
    const vlak = driehoeken([[[op(i), op(j)], [op(tot), op(j)], [op(tot), op(onder)], [op(i), op(onder)]]]);
    const gaten = hier > 1 ? open.filter((deel) => raakt(deel, i, j)).map((deel) => deel.vlak) : [];
    return { nat: hier % 2 === 1, vlakken: snijUit(vlak, gaten) };
  });
}

/**
 * De foto ligt ook onder de straten: mist de kaart een stuk, dan zie je die en geen gat. Hij ligt vlak onder de straat, want dieper hangt
 * hij in een kelder, een perron of een stalling. Alleen waar gewoon water is, gaat hij daar nog onder. Diep water en plekken waar je naar
 * beneden kunt blijven open.
 */
export function maakOndergrond(foto: THREE.Texture, vlakken: Vlakken, straal: number, golf: Golf = maakGolf(undefined)) {
  const delen = verdeel(vlakken, straal).flatMap(({ nat, vlakken: hier }) => {
    // Linksom gezien van boven, zodat het vlak naar boven kijkt.
    const punten = golf.vouw(hier).flatMap((vlak) => (oppervlak(vlak) > 0 ? [...vlak].reverse() : vlak));
    return punten.map((punt) => ({ punt, y: golf.hoogte(punt, nat ? PEILHOOGTE.water : PEILHOOGTE.laag, nat) - ONDER_M }));
  });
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
