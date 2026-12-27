import * as THREE from 'three';
import { BORDLETTER } from '../../borden/tekenSpoorbord';
import { metDoorkijk } from '../../materiaal/doorkijk';
import { plak, schermmateriaal, type Uitsnede } from '../../station/basis/bordenvel';
import { Vel } from '../vel';
import { Oppervlak } from '../../station/basis/oppervlak';
import { tekenvel, type Stift } from '../../station/basis/tekenvel';
import { CHAUFFEURSVAK } from './cabine';
import { HALF, LANG } from './maten';
import { helling } from './omtrek';

/** Wat er op de bus te lezen staat. */
export interface Bustekst {
  lijn: string;
  bestemming: string;
  /** Volgende halte, voor het scherm binnen; null als de rit klaar is. */
  volgende: string | null;
  /** Heeft er iemand op de stopknop gedrukt? */
  stopt: boolean;
}

const LED = '#ffb22e';
const letter = (dikte: number, maat: number) => `${dikte} ${maat}px ${BORDLETTER}`;

function doek(stift: Stift, { b, h }: Uitsnede, kleur = '#0a0b0c') {
  stift.fillStyle = kleur;
  stift.fillRect(0, 0, b, h);
  stift.textBaseline = 'middle';
}

/** Lijnnummer in oranje lampjes, met de bestemming ernaast. */
function tekenBuiten(stift: Stift, plek: Uitsnede, { lijn, bestemming }: Bustekst) {
  doek(stift, plek);
  stift.fillStyle = LED;
  stift.textAlign = 'left';
  stift.font = letter(700, plek.h * 0.8);
  stift.fillText(lijn, 10, plek.h * 0.55);
  const vanaf = 26 + stift.measureText(lijn).width;
  stift.font = letter(600, plek.h * 0.6);
  stift.fillText(bestemming, vanaf, plek.h * 0.55, plek.b - vanaf - 10);
}

function tekenLijn(stift: Stift, plek: Uitsnede, { lijn }: Bustekst) {
  doek(stift, plek);
  stift.fillStyle = LED;
  stift.textAlign = 'center';
  stift.font = letter(700, plek.h * 0.8);
  stift.fillText(lijn, plek.b / 2, plek.h * 0.55, plek.b - 8);
}

function tekenBinnen(stift: Stift, plek: Uitsnede, { lijn, bestemming, volgende, stopt }: Bustekst) {
  doek(stift, plek, '#10203c');
  stift.fillStyle = '#ffffff';
  stift.textAlign = 'left';
  stift.font = letter(700, 24);
  stift.fillText(`${lijn}  ${bestemming}`, 12, 22, plek.b - 24);
  stift.fillStyle = '#3c5686';
  stift.fillRect(0, 42, plek.b, 2);
  stift.fillStyle = '#a9bddf';
  stift.font = letter(600, 18);
  stift.fillText(volgende ? 'Volgende halte' : 'Eindpunt', 12, 60);
  stift.fillStyle = '#ffffff';
  stift.font = letter(700, 32);
  stift.fillText(volgende ?? bestemming, 12, 90, plek.b - 24);
  if (!stopt) return;
  stift.fillStyle = '#c8191f';
  stift.fillRect(0, 108, plek.b, 28);
  stift.fillStyle = '#ffffff';
  stift.font = letter(700, 22);
  stift.fillText('STOP', 12, 123);
}

const VEL = { breed: 512, hoog: 216 } as const;

type Schermsoort = 'voor' | 'zij' | 'achter' | 'binnen';
export interface Schermplek {
  wat: Schermsoort;
  maat: [number, number];
  plek: Parameters<typeof plak>[4];
}
/** De bestemming voorop, opzij en achterop, en het scherm binnen achter de chauffeur. */
export const BUSSCHERMEN: readonly Schermplek[] = [
  { wat: 'voor', maat: [1.74, 0.22], plek: { x: 0, y: 2.47, z: helling(2.47) - 0.006, graden: 0 } },
  { wat: 'zij', maat: [0.92, 0.2], plek: { x: HALF + 0.004, y: 2.18, z: 2.62, graden: 90 } },
  { wat: 'achter', maat: [0.42, 0.28], plek: { x: 0, y: 2.22, z: LANG + 0.012, graden: 180 } },
  { wat: 'binnen', maat: [0.8, 0.35], plek: { x: -0.62, y: 2.12, z: CHAUFFEURSVAK.tot + 0.05, graden: 180 } },
];

/** Eén klein plaatje per voertuig. Elke bak krijgt een eigen beeld met zijn schermen. */
export function maakSchermen(bakken: readonly (readonly Schermplek[])[]) {
  const vel = new Vel(VEL.breed, VEL.hoog);
  let stift: Stift | null = null;
  const canvas = tekenvel(VEL.breed, VEL.hoog, (pen) => (stift = pen));
  const [voor, binnen] = [vel.leg(508, 64), vel.leg(320, 140)];
  const [zij, achter] = [{ x: 324, y: 68, b: 184, h: 40 }, { x: 324, y: 112, b: 96, h: 64 }];
  const uit: Record<Schermsoort, Uitsnede> = { voor, zij, achter, binnen };
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  // Het scherm binnen hangt laag: loop je eronder, dan mag het jou niet bedekken.
  const materiaal = metDoorkijk(schermmateriaal(map, 1.1, 0.5));
  const beelden = bakken.map((schermen) => {
    const vlak = new Oppervlak();
    for (const { wat, maat, plek } of schermen) plak(vlak, vel, uit[wat], maat, plek);
    return new THREE.Mesh(vlak.bouw(), materiaal);
  });
  let stond = '';
  return {
    beelden,
    toon(tekst: Bustekst) {
      const staat = JSON.stringify(tekst);
      if (!stift || staat === stond) return;
      stond = staat;
      for (const [plek, teken] of [[voor, tekenBuiten], [zij, tekenBuiten], [achter, tekenLijn], [binnen, tekenBinnen]] as const) {
        stift.save();
        stift.translate(plek.x, plek.y);
        teken(stift, plek, tekst);
        stift.restore();
      }
      map.needsUpdate = true;
    },
    opruimen() {
      beelden.forEach((beeld) => beeld.geometry.dispose());
      materiaal.dispose();
      map.dispose();
    },
  };
}
