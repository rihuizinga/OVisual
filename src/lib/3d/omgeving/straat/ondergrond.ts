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

/** Een vierkant in vakken: per vak wat ervan overblijft, en of er gewoon water ligt. */
function verdeel({ openingen, water }: Vlakken, straal: number) {
  const [open, nat] = [kadersVan(openingen), kadersVan(water)];
  const aantal = Math.ceil((straal * 2) / VAK_M);
  const op = (i: number) => Math.min(straal, i * VAK_M - straal);
  return Array.from({ length: aantal * aantal }, (_, nummer) => {
    const [i, j] = [nummer % aantal, Math.floor(nummer / aantal)];
    const [west, oost, noord, zuid] = [op(i), op(i + 1), op(j), op(j + 1)];
    const hier = (deel: Kader) => deel.west < oost && deel.oost > west && deel.noord < zuid && deel.zuid > noord;
    const vlak = driehoeken([[[west, noord], [oost, noord], [oost, zuid], [west, zuid]]]);
    return { nat: nat.some(hier), vlakken: snijUit(vlak, open.filter(hier).map((deel) => deel.vlak)) };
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
