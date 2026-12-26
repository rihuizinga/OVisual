import type { Punt } from '../../../spoor/spoorpad';
import { maakToeval, type Stift } from '../../basis/tekenvel';
import gegevens from './kaartdata.json';

/**
 * Oude stadskaart voor het plafond. Het echte plafond draagt een kaart van Delft uit 1877; die hebben we niet, dus dit is een eigen
 * tekening in dezelfde stijl. Grachten (BGT) en huizen (BAG) liggen waar ze nu echt liggen; de polderlijnen zijn verzonnen.
 */
export const KAART_PX = [1608, 2048] as const;
/** De gegevens zijn in meters, 1600 bij 2040, met het noorden boven. */
const PER_METER = KAART_PX[0] / 1600;
/**
 * Een echte oude kaart in plaats van onze eigen tekening: zet het bestand (grijs, hoogstens 2048 bij 2048) naast dit bestand, importeer
 * het hier en vul de ligging in. Het midden en de breedte zijn in dezelfde meters als de gegevens, de draai is in graden.
 */
interface Ligging {
  adres: string;
  midden: Punt;
  breed: number;
  draai: number;
}
export const KAARTBEELD = null as Ligging | null;

const INKT = '#000000';
const PAPIER = '#ffffff';

/** Binnen de singels: daar geen polder. */
const STAD: Punt[] = [
  [370, 330], [530, 30], [760, 60], [880, 170], [950, 330], [1130, 680], [1230, 870], [1400, 1180], [1440, 1280], [1370, 1400],
  [1230, 1500], [960, 1590], [760, 1660], [640, 1690], [590, 1600], [470, 1200], [330, 700],
];

/** Een ring is opgeslagen als beginpunt met daarna steeds de stap naar het volgende punt. */
function trek(stift: Stift, ring: readonly number[]) {
  let [x, y] = [ring[0]!, ring[1]!];
  stift.moveTo(x, y);
  for (let i = 2; i < ring.length; i += 2) stift.lineTo((x += ring[i]!), (y += ring[i + 1]!));
  stift.closePath();
}

/** Evenwijdige lijntjes, zoals een graveur een vlak donkerder maakt. */
function arcering(stift: Stift, stap: number, dik: number, hoek: number) {
  stift.save();
  stift.clip('evenodd');
  stift.translate(800, 1020);
  stift.rotate(hoek);
  stift.lineWidth = dik;
  stift.beginPath();
  for (let y = -1320; y < 1320; y += stap) {
    stift.moveTo(-1320, y);
    stift.lineTo(1320, y);
  }
  stift.stroke();
  stift.restore();
}

/** Lange smalle weilanden met sloten ertussen, per polder in een andere richting. */
function polders(stift: Stift) {
  const toeval = maakToeval(61);
  for (const [x, y, b, h, hoek] of [
    [150, 330, 520, 900, -0.32], [110, 1240, 420, 700, 0.22], [230, 1880, 620, 460, -0.12], [1400, 330, 720, 760, -0.28],
    [1500, 1000, 460, 640, 0.1], [1240, 1830, 860, 520, 0.24], [760, 1900, 420, 420, -0.4], [820, 40, 640, 240, 0.3],
  ] as const) {
    stift.save();
    stift.translate(x, y);
    stift.rotate(hoek);
    stift.beginPath();
    stift.rect(-b / 2, -h / 2, b, h);
    stift.fillStyle = PAPIER;
    stift.fill();
    stift.clip();
    stift.lineWidth = 1.6;
    stift.beginPath();
    for (let rij = -h / 2; rij < h / 2;) {
      const verder = rij + 110 + toeval() * 130;
      stift.moveTo(-b / 2, rij);
      stift.lineTo(b / 2, rij + 14);
      for (let k = -b / 2; k < b / 2; k += 16 + toeval() * 20) {
        stift.moveTo(k, rij);
        stift.lineTo(k + 8, verder);
      }
      rij = verder;
    }
    stift.stroke();
    stift.restore();
  }
}

function stad(stift: Stift) {
  stift.beginPath();
  for (const [x, y] of STAD) stift.lineTo(x, y);
  stift.closePath();
  stift.fillStyle = PAPIER;
  stift.fill();
  // Huizen: dunne randen met arcering, de grootste oude gebouwen vallen vanzelf op.
  stift.beginPath();
  for (const ring of gegevens.panden) trek(stift, ring);
  stift.lineWidth = 1.5;
  stift.stroke();
  arcering(stift, 5, 1.1, 0.7);
  stift.beginPath();
  for (const ringen of gegevens.water) for (const ring of ringen) trek(stift, ring);
  stift.fillStyle = PAPIER;
  stift.fill('evenodd');
  stift.lineWidth = 4;
  stift.stroke();
  arcering(stift, 6, 1, 0);
}

function legBeeld(stift: Stift, beeld: CanvasImageSource & { width: number; height: number }, { midden, breed, draai }: Ligging) {
  const hoog = (breed * beeld.height) / beeld.width;
  stift.save();
  stift.translate(...midden);
  stift.rotate((draai * Math.PI) / 180);
  stift.drawImage(beeld, -breed / 2, -hoog / 2, breed, hoog);
  stift.restore();
}

const LETTER = '"Playfair Display", "Bodoni 72", Didot, Georgia, "Times New Roman", serif';

function namen(stift: Stift) {
  stift.textAlign = 'center';
  stift.textBaseline = 'middle';
  stift.lineJoin = 'round';
  stift.strokeStyle = PAPIER;
  stift.fillStyle = INKT;
  const zet = (tekst: string, x: number, y: number, maat: number, hoek = 0, schuin = true) => {
    stift.save();
    stift.translate(x, y);
    stift.rotate(hoek);
    stift.font = `${schuin ? 'italic 500' : '700'} ${maat}px ${LETTER}`;
    // Een rand papier om de letters, zodat ze loskomen van de lijnen.
    stift.lineWidth = maat / 7;
    stift.strokeText(tekst, 0, 0);
    stift.fillText(tekst, 0, 0);
    stift.restore();
  };
  zet('DELFT', 1190, 1830, 230, -0.12, false);
  zet('Hof van Delft', 190, 560, 118, -1.25);
  zet('Vrijenban', 1370, 420, 128, 0.32);
  zet('Schie', 880, 1870, 76, 1.45);
  zet('Buitenwatersloot', 220, 1262, 52, -0.36);
  zet('Oude Delft', 512, 760, 46, 1.42);
  zet('Koornmarkt', 742, 1290, 44, 1.42);
  zet('Verwersdijk', 700, 560, 44, 1.2);
  zet('Markt', 800, 985, 54, -0.27);
  zet('Oosteinde', 1130, 1050, 44, 0.75);
  zet('Rotterdamsche weg', 1420, 1560, 58, 1.1);
}

/** De kaart met de grote namen erover. Met `beeld` komt dat in plaats van onze eigen gravure. */
export function tekenKaart(stift: Stift, beeld?: CanvasImageSource & { width: number; height: number }) {
  stift.fillStyle = PAPIER;
  stift.fillRect(0, 0, ...KAART_PX);
  stift.save();
  stift.scale(PER_METER, PER_METER);
  stift.strokeStyle = INKT;
  if (beeld && KAARTBEELD) legBeeld(stift, beeld, KAARTBEELD);
  else {
    polders(stift);
    stad(stift);
  }
  namen(stift);
  stift.restore();
}
