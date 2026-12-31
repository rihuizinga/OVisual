import { VASTE_PUNTEN, type Kaartpunt } from '@/features/vliegen/kaart/punten';
import { pictogram } from '@/features/vliegen/kaart/Puntteken';
import type { Kaartplek } from '@/lib/3d/wereld/waar/kaartplek';
import type { Grond } from '@/lib/wegen/grond';
import type { Coordinaat } from '@/services/ov/types';
import { inBuurt, maakKaartstukken, type Kaartsoort, type Kaartstuk } from './kaartstukken';

/** Van het midden tot de rand van het kaartje, in meters: lopend en vliegend. */
const [LOOP_M, VLIEG_M] = [100, 300];
/** De voorraad is zoveel keer zo groot als het kaartje. Pas als je daar uitloopt, tekenen we alle straten opnieuw. */
const VOORRAAD = 1.5;
const ONBEKEND = '#eceef0';
/** Een dun randje om elk huis, zodat je de rijen huizen ziet. */
const [GEVEL, GEVEL_PX] = ['#b4b9c4', 1.25];
const KLEUR: Record<Kaartsoort, string> = {
  groen: '#cbe5c0', water: '#9ccbee', erf: '#eceef0', straat: '#ffffff', drukkeWeg: '#ffe7a6',
  stoep: '#f7f4ec', fietspad: '#f3cfc4', spoor: '#9aa1b0', gebouw: '#d3d7df',
};
/** De weg van de rondleiding: blauw met een witte rand, zodat hij op elke ondergrond te zien is. In delen van de straal. */
const [ROUTE_RAND, ROUTE_KERN, ROUTE_DOEL] = [['#ffffff', 0.16], ['#1f6bff', 0.1], 0.1] as const;

type Pen = CanvasRenderingContext2D;

function vul(pen: Pen, { soort, ringen }: Kaartstuk) {
  pen.beginPath();
  for (const ring of ringen) {
    for (let i = 0; i < ring.length; i += 2) pen.lineTo(ring[i]!, ring[i + 1]!);
    pen.closePath();
    pen.moveTo(ring[0]!, ring[1]!);
  }
  pen.fillStyle = KLEUR[soort];
  pen.fill('evenodd');
  if (soort === 'gebouw') pen.stroke();
}

/** Een vierkant stuk kaart met het noorden boven, klaar om te draaien. */
function maakVoorraad() {
  const doek = document.createElement('canvas');
  let [van, x, z, straal]: [readonly Kaartstuk[] | null, number, number, number] = [null, 0, 0, 0];
  return (stukken: readonly Kaartstuk[], ik: Kaartplek, meters: number, px: number) => {
    const speling = meters * (VOORRAAD - 1);
    const maat = Math.ceil(px * VOORRAAD);
    const past = van === stukken && straal === meters && doek.width === maat && Math.max(Math.abs(ik.x - x), Math.abs(ik.z - z)) < speling;
    if (!past) {
      [van, x, z, straal] = [stukken, ik.x, ik.z, meters];
      doek.width = doek.height = maat;
      const pen = doek.getContext('2d');
      const schaal = px / 2 / meters;
      pen?.setTransform(schaal, 0, 0, schaal, maat / 2 - x * schaal, maat / 2 - z * schaal);
      if (pen) [pen.strokeStyle, pen.lineWidth] = [GEVEL, GEVEL_PX / schaal];
      if (pen) inBuurt(stukken, x, z, meters * VOORRAAD).forEach((stuk) => vul(pen, stuk));
    }
    return { doek, x, z };
  };
}

/** Zet een kaart één keer om, en opnieuw als er een andere komt. */
function maakLezer() {
  let gelezen: { grond: Grond | null; midden: Coordinaat; stukken: readonly Kaartstuk[] } | null = null;
  return (grond: Grond | null, midden: Coordinaat) => {
    if (gelezen?.grond !== grond || gelezen.midden !== midden) {
      gelezen = { grond, midden, stukken: grond ? maakKaartstukken(grond, midden) : [] };
    }
    return gelezen.stukken;
  };
}

/** Geeft steeds dezelfde lijst zolang er niets verandert; dan hoeft de voorraad niet opnieuw. */
function maakVoeger() {
  let [van, bij, samen]: (readonly Kaartstuk[])[] = [[], [], []];
  return (a: readonly Kaartstuk[], b: readonly Kaartstuk[]): readonly Kaartstuk[] => {
    if (a !== van || b !== bij) [van, bij, samen] = [a, b, [...a, ...b]];
    return samen!;
  };
}

/** De weg naar de volgende halte, met een punt waar die is. Ligt de halte buiten beeld, dan staat de punt aan de rand. */
function tekenRoute(pen: Pen, { punten, doel }: NonNullable<Kaartplek['route']>, ik: Kaartplek, straal: number, schaal: number, draai: number) {
  const plek = ({ x, z }: { x: number; z: number }) => [(x - ik.x) * schaal, (z - ik.z) * schaal] as const;
  [pen.lineJoin, pen.lineCap] = ['round', 'round'];
  for (const [kleur, dik] of [ROUTE_RAND, ROUTE_KERN]) {
    pen.beginPath();
    for (const punt of punten) pen.lineTo(...plek(punt));
    [pen.strokeStyle, pen.lineWidth] = [kleur, dik * straal];
    pen.stroke();
  }
  const [x, z] = plek(doel);
  if (ik.bestemming && typeof Path2D !== 'undefined') {
    const id = ik.bestemming;
    const soort = VASTE_PUNTEN.find(p => p.id === id)?.soort ?? id.split(':')[0] as Kaartpunt['soort'];
    const r = .18 * straal;
    const factor = Math.min(1, .76 * straal / (Math.hypot(x, z) || 1));
    pen.save();
    pen.translate(x * factor, z * factor);
    pen.rotate(-draai);
    pen.fillStyle = '#ffcc33';
    pen.strokeStyle = '#0d1b4c';
    pen.lineWidth = r * .12;
    pen.beginPath();
    pen.arc(0, 0, r, 0, Math.PI * 2);
    pen.fill();
    pen.stroke();
    if (factor < 1) {
      pen.save();
      pen.rotate(Math.atan2(z, x) + draai);
      pen.beginPath();
      pen.moveTo(.9 * r, -.33 * r);
      pen.lineTo(1.3 * r, 0);
      pen.lineTo(.9 * r, .33 * r);
      pen.fillStyle = '#0d1b4c';
      pen.fill();
      pen.restore();
    }
    pen.scale(r / 14, r / 14);
    pen.translate(-12, -12);
    pen.lineWidth = 2.4;
    pen.stroke(new Path2D(pictogram(id, soort) || pictogram('', 'adres')));
    pen.restore();
    return;
  }
  const binnen = Math.min(1, (straal * (0.94 - ROUTE_DOEL)) / (Math.hypot(x, z) || 1));
  pen.beginPath();
  pen.arc(x * binnen, z * binnen, ROUTE_DOEL * straal, 0, Math.PI * 2);
  [pen.fillStyle, pen.strokeStyle, pen.lineWidth] = [ROUTE_KERN[0], ROUTE_RAND[0], 0.05 * straal];
  pen.fill();
  pen.stroke();
}

/** Tekent de straten om je heen in het ronde vak, gedraaid met jou in het midden. Zonder kaart blijft het vak leeg. */
export function maakTekenaar(canvas: HTMLCanvasElement) {
  const pen = canvas.getContext('2d');
  const voorraad = maakVoorraad();
  const [leesStad, leesErbij] = [maakLezer(), maakLezer()];
  const voegSamen = maakVoeger();

  /** `draai` is hoeveel het kaartje draait, in radialen. */
  return (grond: Grond | null, ik: Kaartplek, draai: number) => {
    const px = Math.round(canvas.clientWidth * Math.min(3, window.devicePixelRatio || 1));
    if (!pen || px === 0) return;
    if (canvas.width !== px) canvas.width = canvas.height = px;
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.fillStyle = ONBEKEND;
    pen.fillRect(0, 0, px, px);
    if (!grond) return;
    const meters = ik.vliegt ? VLIEG_M : LOOP_M;
    const { doek, x, z } = voorraad(voegSamen(leesStad(grond, ik.midden), leesErbij(ik.erbij, ik.midden)), ik, meters, px);
    const schaal = px / 2 / meters;
    pen.translate(px / 2, px / 2);
    pen.rotate(draai);
    pen.drawImage(doek, (x - ik.x) * schaal - doek.width / 2, (z - ik.z) * schaal - doek.height / 2);
    if (ik.route) tekenRoute(pen, ik.route, ik, px / 2, schaal, draai);
  };
}
