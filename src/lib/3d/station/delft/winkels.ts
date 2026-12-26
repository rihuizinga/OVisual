import type { Bouwplaats } from '../basis/bouwplaats';
import { rechthoek } from '../basis/stelsel';
import { doos } from '../basis/vormen';
import { BORDLETTER } from '../../borden/tekenSpoorbord';
import { DONKERSTAAL, HOUT, licht } from '../onderdelen/verven';

interface Winkel {
  id: string;
  naam: string;
  /** Tekst en vlak van de gevelnaam. */
  kleuren: [string, string];
  /** Midden van de voorkant, in de richting langs de gevelrij, en breedte. */
  op: number;
  breed: number;
  spul: 'koffie' | 'voorraad' | 'boeken' | 'bloemen' | 'balie';
}

/** Verzonnen zaken: plek en aantal zijn een schatting, namen bestaan niet. */
const WEST: Winkel[] = [
  { id: 'koffie', naam: 'Koffie op Tijd', kleuren: ['#fff4e2', '#5a3a28'], op: 7.8, breed: 8.4, spul: 'koffie' },
  { id: 'voorraad', naam: 'De Provisiekast', kleuren: ['#ffffff', '#2c6e54'], op: -0.8, breed: 8.4, spul: 'voorraad' },
  { id: 'brood', naam: 'Brood & Beleg', kleuren: ['#3a2a1c', '#e9c46a'], op: -9.4, breed: 8.4, spul: 'koffie' },
  { id: 'balie', naam: 'Service', kleuren: ['#ffffff', '#0b3b91'], op: -18, breed: 8.4, spul: 'balie' },
  { id: 'boeken', naam: 'De Leeswagen', kleuren: ['#ffffff', '#a23b3b'], op: -26.6, breed: 8.4, spul: 'boeken' },
  { id: 'bloemen', naam: 'Stengel & Steel', kleuren: ['#1f3b2c', '#cfe3c0'], op: -35.2, breed: 8.4, spul: 'bloemen' },
];
const VOOR_V = -20.2;
const ACHTER_V = -26.8;
const HOOG = 3.1;

/** Richt een winkel in. De voorkant is open; je loopt zo naar binnen. */
function inrichting(plaats: Bouwplaats, { op, spul }: Winkel) {
  const zet = (naam: string, diep: number, opzij: number, graden: number) => plaats.plaats(naam, VOOR_V - diep, 0, op + opzij, graden);
  if (spul === 'koffie') {
    zet('toonbank', 3.4, 1.6, 90);
    zet('koeling', 5.9, -1, 90);
    zet('koeling', 5.9, -2.3, 90);
    zet('schap', 2.4, -3.75, 180);
    return;
  }
  if (spul === 'balie') {
    zet('servicebalie', 3.2, -1.7, 90);
    zet('servicebalie', 3.2, 1.7, 90);
    zet('kaartautomaat', 1.6, -3.7, 180);
    return;
  }
  if (spul === 'bloemen') for (const opzij of [-2.6, 0, 2.6]) zet('bloemen', 1.2, opzij, 90);
  else {
    for (const opzij of [-1.05, 1.05]) zet('schap', 2.6, opzij, 90);
    for (const opzij of [-1.05, 1.05]) zet('schap', 3.1, opzij, 270);
  }
  for (const opzij of [-2.8, -0.9]) zet(spul === 'voorraad' ? 'koeling' : 'schap', 6, opzij, 90);
  zet('toonbank', 5, 2.3, 90);
}

function pui(plaats: Bouwplaats, winkel: Winkel) {
  const { id, naam, kleuren, op, breed } = winkel;
  const [u0, u1] = [op - breed / 2, op + breed / 2];
  plaats.vlak('hout').wand(
    [
      [ACHTER_V, u0],
      [ACHTER_V, u1],
    ],
    0,
    HOOG,
    { onder: 0.8 },
  );
  for (const u of [u0, u1]) {
    plaats.vlak('hout').wand(
      [
        [ACHTER_V, u],
        [VOOR_V, u],
      ],
      0,
      HOOG,
      { onder: 0.8 },
    );
    plaats.hindernis(rechthoek(ACHTER_V, u - 0.08, VOOR_V, u + 0.08), 0, HOOG);
  }
  plaats.vlak('beton').vlak(rechthoek(ACHTER_V, u0, VOOR_V, u1), HOOG, [], 1.3);
  plaats.lak(
    ...[u0, u1].map((u) => doos([0.24, HOOG, 0.24], [VOOR_V, 0, u], DONKERSTAAL)),
    doos([0.2, 0.75, breed - 0.2], [VOOR_V, HOOG - 0.1, op], { kleur: kleuren[1], ruw: 0.45 }),
    doos([0.04, 0.03, breed - 0.4], [VOOR_V + 0.12, HOOG - 0.12, op], licht('#ffe4b5', 1)),
    ...[-2, 0, 2].map((opzij) => doos([5.2, 0.05, 0.12], [(VOOR_V + ACHTER_V) / 2, HOOG - 0.06, op + opzij], licht('#fff0d2', 1))),
    doos([0.1, 0.06, breed], [VOOR_V - 0.05, 0, op], { kleur: '#3a3d40', ruw: 0.6 }).translate(0, -0.03, 0),
  );
  const beeld = plaats.borden.beeld(`winkel ${id}`, 512, 80, (stift) => {
    stift.fillStyle = kleuren[1];
    stift.fillRect(0, 0, 512, 80);
    stift.fillStyle = kleuren[0];
    stift.textAlign = 'center';
    stift.textBaseline = 'middle';
    stift.font = `700 50px ${BORDLETTER}`;
    stift.fillText(naam, 256, 42);
  });
  plaats.borden.hang('boven', beeld, [3.84, 0.6], { x: VOOR_V + 0.105, y: HOOG + 0.275, z: op, graden: 90 });
  plaats.plek({
    id: `winkel-${id}`,
    soort: 'winkel',
    v: VOOR_V - 1.9,
    u: op + (winkel.spul === 'balie' ? 1.7 : 1.4),
    y: 0,
    graden: 270,
    vloer: 'hal',
  });
}

/** Rij zaken langs de westkant van de hal, met daarboven een houten wand tot aan het gewelf. */
export function bouwWinkels(plaats: Bouwplaats) {
  plaats.laag = 'boven';
  for (const winkel of WEST) {
    pui(plaats, winkel);
    inrichting(plaats, winkel);
  }
  const hout = plaats.vlak('hout');
  hout.wand(
    [
      [VOOR_V, 18],
      [VOOR_V, -46],
    ],
    HOOG + 0.6,
    9,
  );
  hout.wand(
    [
      [VOOR_V, 15.2],
      [VOOR_V, 12],
    ],
    0,
    HOOG + 0.6,
    { onder: 0.8 },
  );
  hout.wand(
    [
      [VOOR_V, -39.4],
      [VOOR_V, -46],
    ],
    0,
    HOOG + 0.6,
    { onder: 0.8 },
  );
  plaats.hindernis(rechthoek(-27, 12, VOOR_V + 0.1, 18), 0, 9);
  plaats.hindernis(rechthoek(-27, -46, VOOR_V + 0.1, -39.4), 0, 9);
  noordwand(plaats);
  plaats.lak(doos([0.1, 0.12, 64], [VOOR_V + 0.06, HOOG + 0.62, -14], HOUT));
  plaats.geluid('winkel', -22, 1, 7.8, 14);
}

/** Aan de noordkant ligt achter glas de publiekshal van het stadskantoor; die is niet open voor reizigers. */
function noordwand(plaats: Bouwplaats) {
  const u = -45.8;
  plaats.vlak('glas').wand(
    [
      [VOOR_V, u],
      [15.6, u],
    ],
    0,
    4.2,
    { onder: 1 },
  );
  plaats.vlak('hout').wand(
    [
      [VOOR_V, -46],
      [15.6, -46],
    ],
    0,
    9,
    { onder: 0.75 },
  );
  for (let v = -19; v < 15.6; v += 3.4) plaats.lak(doos([0.08, 4.2, 0.16], [v, 0, u], DONKERSTAAL));
  plaats.lak(doos([35.6, 0.2, 0.3], [-2.3, 4.2, u], DONKERSTAAL));
  const naam = plaats.borden.beeld('stadskantoor', 512, 80, (stift) => {
    stift.fillStyle = '#e9edee';
    stift.fillRect(0, 0, 512, 80);
    stift.fillStyle = '#1d3f8f';
    stift.textAlign = 'center';
    stift.textBaseline = 'middle';
    stift.font = `600 46px ${BORDLETTER}`;
    stift.fillText('Stadskantoor', 256, 42);
  });
  plaats.borden.hang('boven', naam, [4.5, 0.7], { x: -2.3, y: 5, z: u + 0.12, graden: 180 });
  plaats.hindernis(rechthoek(VOOR_V, -46, 15.6, u + 0.1), 0, 9);
}
