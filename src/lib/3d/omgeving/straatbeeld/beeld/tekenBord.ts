import { BORDLETTER } from '../../../borden/tekenSpoorbord';
import { MATEN, plaatvorm, type Bordkleur, type Bordvorm, type Deel, type Tekening } from './borden';
import { TEKENS } from './tekens';

type Stift = CanvasRenderingContext2D;
type Hoek = readonly [x: number, y: number];

const KLEUR: Record<Bordkleur, string> = {
  blauw: '#0f518f', rood: '#c1131c', wit: '#f6faf5', zwart: '#22282c', geel: '#f7b61a', grijs: '#8b9092',
};

const veelhoek = (aantal: number, begin: number, straal = 50): Hoek[] => Array.from({ length: aantal }, (_, i) => {
  const hoek = begin + (i * 2 * Math.PI) / aantal;
  return [50 + Math.sin(hoek) * straal, 50 - Math.cos(hoek) * straal];
});

/**
 * De omtrek van de plaat in een vak van 100 bij 100, met de klok mee. De langste zijde vult het vak; `tekenBord` en de vorm in 3D
 * gebruiken allebei deze punten.
 */
export function omtrek(vorm: Bordvorm): Hoek[] {
  if (vorm === 'rond') return veelhoek(20, 0);
  if (vorm === 'achthoek') return veelhoek(8, Math.PI / 8, 50 / Math.cos(Math.PI / 8));
  if (vorm === 'ruit') return veelhoek(4, 0);
  const [breed, hoog] = MATEN[vorm];
  const [x, y] = [(50 * breed) / Math.max(breed, hoog), (50 * hoog) / Math.max(breed, hoog)];
  if (vorm === 'driehoek') return [[50, 50 - y], [50 + x, 50 + y], [50 - x, 50 + y]];
  if (vorm === 'omgekeerd') return [[50 - x, 50 - y], [50 + x, 50 - y], [50, 50 + y]];
  return [[50 - x, 50 - y], [50 + x, 50 - y], [50 + x, 50 + y], [50 - x, 50 + y]];
}

/** Vult de omtrek, kleiner gemaakt naar het zwaartepunt toe: 1 is de hele plaat. */
function vul(stift: Stift, vorm: Bordvorm, kleur: string, deel = 1) {
  const hoeken = omtrek(vorm);
  const [mx, my] = [0, 1].map((as) => hoeken.reduce((som, hoek) => som + hoek[as]!, 0) / hoeken.length) as [number, number];
  stift.fillStyle = kleur;
  stift.beginPath();
  if (vorm === 'rond') stift.arc(50, 50, 50 * deel, 0, Math.PI * 2);
  else for (const [x, y] of hoeken) stift.lineTo(mx + (x - mx) * deel, my + (y - my) * deel);
  stift.fill();
}

const ACHTERGROND: Record<Tekening['stijl'], (stift: Stift, vorm: Bordvorm) => void> = {
  verbod(stift, vorm) {
    vul(stift, vorm, KLEUR.rood);
    vul(stift, vorm, KLEUR.wit, 0.75);
  },
  waarschuwing(stift, vorm) {
    vul(stift, vorm, KLEUR.rood);
    vul(stift, vorm, KLEUR.wit, 0.62);
  },
  blauw(stift, vorm) {
    vul(stift, vorm, KLEUR.blauw);
    vul(stift, vorm, KLEUR.wit, 0.95);
    vul(stift, vorm, KLEUR.blauw, 0.91);
  },
  rood(stift, vorm) {
    vul(stift, vorm, KLEUR.wit);
    vul(stift, vorm, KLEUR.rood, 0.95);
  },
  einde(stift, vorm) {
    vul(stift, vorm, KLEUR.zwart);
    vul(stift, vorm, KLEUR.wit, 0.98);
  },
  parkeerverbod(stift, vorm) {
    vul(stift, vorm, KLEUR.rood);
    vul(stift, vorm, KLEUR.wit, 0.79);
    vul(stift, vorm, KLEUR.blauw, 0.75);
  },
  voorrang(stift, vorm) {
    vul(stift, vorm, KLEUR.zwart);
    vul(stift, vorm, KLEUR.wit, 0.96);
    vul(stift, vorm, KLEUR.geel, 0.68);
  },
  kaal: (stift, vorm) => vul(stift, vorm, KLEUR.wit),
};

/** Liggende balken en driehoeken tekenen we zelf: een letter ziet er op elke telefoon anders uit. */
const FIGUUR: Record<string, string> = {
  '—': 'M4 40H96V60H4z', '▬': 'M8 34H92V66H8z', '▲': 'M50 14L93 86H7z',
  '▼': 'M7 14H93L50 86z', '▶': 'M14 7L86 50L14 93z', '◀': 'M86 7L14 50L86 93z',
};

function tekenDeel(stift: Stift, { teken, tekst = '', kleur, x = 50, y = 50, maat, draai = 0, spiegel }: Deel) {
  stift.save();
  stift.translate(x, y);
  stift.rotate((draai * Math.PI) / 180);
  stift.fillStyle = stift.strokeStyle = KLEUR[kleur];
  const streken = teken ? TEKENS[teken] : FIGUUR[tekst] ? [{ d: FIGUUR[tekst]! }] : null;
  if (streken) {
    stift.scale((spiegel ? -1 : 1) * (maat / 100), maat / 100);
    stift.translate(-50, -50);
    for (const { d, lijn } of streken as readonly { d: string; lijn?: number }[]) {
      const pad = new Path2D(d);
      if (lijn) {
        stift.lineWidth = lijn;
        stift.stroke(pad);
      } else stift.fill(pad, 'evenodd');
    }
  } else {
    stift.font = `700 ${maat}px ${BORDLETTER}`;
    stift.fillText(tekst, 0, maat * 0.04, 62);
  }
  stift.restore();
}

/** Een baan door het midden; `hoek` in graden, 45 loopt van linksonder naar rechtsboven. */
function baan(stift: Stift, kleur: string, hoek: number, dikte: number, lang: number, opzij = 0) {
  stift.save();
  stift.translate(50, 50);
  stift.rotate((-hoek * Math.PI) / 180);
  stift.fillStyle = kleur;
  stift.fillRect(-lang / 2, opzij - dikte / 2, lang, dikte);
  stift.restore();
}

function tekenStreep(stift: Stift, { streep, stijl }: Tekening) {
  if (streep === 'verbod' || streep === 'kruis') {
    for (const hoek of streep === 'kruis' ? [-45, 45] : [-45]) baan(stift, KLEUR.wit, hoek, 14, 76);
    for (const hoek of streep === 'kruis' ? [-45, 45] : [-45]) baan(stift, KLEUR.rood, hoek, 10, 78);
  } else if (streep && stijl === 'einde') for (const opzij of [-8, 0, 8]) baan(stift, KLEUR.zwart, 55, 4, 92, opzij);
  else if (streep) baan(stift, stijl === 'voorrang' ? KLEUR.zwart : KLEUR.rood, 45, stijl === 'voorrang' ? 6 : 11, 94);
}

function tekenKern(stift: Stift, tekening: Tekening) {
  ACHTERGROND[tekening.stijl](stift, tekening.vorm);
  if (tekening.streep === 'einde') for (const deel of tekening.delen) tekenDeel(stift, deel);
  tekenStreep(stift, tekening);
  if (tekening.streep !== 'einde') for (const deel of tekening.delen) tekenDeel(stift, deel);
}

/** Tekent een bord in het vak van `maat` pixels dat op `x`, `y` begint. Buiten de omtrek van de plaat blijft het vak leeg. */
export function tekenBord(stift: Stift, tekening: Tekening, x: number, y: number, maat: number) {
  stift.save();
  stift.translate(x, y);
  stift.scale(maat / 100, maat / 100);
  stift.textAlign = 'center';
  stift.textBaseline = 'middle';
  stift.lineCap = stift.lineJoin = 'round';
  if (tekening.zone) {
    const plaat = plaatvorm(tekening);
    vul(stift, plaat, KLEUR.zwart);
    vul(stift, plaat, KLEUR.wit, 0.96);
    if (!tekening.vervolg) tekenDeel(stift, { tekst: 'ZONE', kleur: 'zwart', maat: 14, y: 14 });
    stift.save();
    // Het bord zelf is op beide stukken even groot: 48 centimeter.
    const [x0, y0, deel] = tekening.vervolg ? [10, 10, 0.8] : [22, 30, 0.56];
    stift.translate(x0, y0);
    stift.scale(deel, deel);
    tekenKern(stift, tekening);
    stift.restore();
    if (tekening.zone === 'einde') for (const opzij of [-6, 0, 6]) baan(stift, KLEUR.zwart, 55, 3, 92, opzij);
  } else tekenKern(stift, tekening);
  stift.restore();
}
