import * as THREE from 'three';
import type { Haltevertrek } from '@/services/ov/types';
import { plak, schermmateriaal, type Uitsnede } from '../../station/basis/bordenvel';
import { Vel } from '../vel';
import { Oppervlak } from '../../station/basis/oppervlak';
import { tekenvel, type Stift } from '../../station/basis/tekenvel';
import type { Busstelsel } from '../stelsel';
import type { Halteplaats } from '../tram/halte';
import { matenVan } from './indeling';
import { bijPerron, HALTEBORD, leegScherm, SCHERM, tekenHaltebord, tekenScherm, wachttijd, type Nogvraag } from './tekenBorden';

const VEL_BREED = 768;
/** Zo hoog wordt het vel met alle borden en schermen: rijen van schermen, daaronder rijen van haltebordjes. */
const velhoogte = (palen: number) => [SCHERM, HALTEBORD]
  .reduce((hoog, { b, h }) => hoog + Math.ceil(palen / Math.floor((VEL_BREED + 4) / (b + 4))) * (h + 4), 0);
const [SCHERM_M, BORD_M] = [[1.15, 0.52], [0.46, 0.742]] as const;
const [SCHERM_Y, BORD_Y] = [2.62, 2.6];
/** De voor- en achterkant hangen zo ver van de paal af. */
const DIK_M = 0.05;

/** De borden op de palen. De schermen tekenen we alleen opnieuw als er iets anders op moet staan. */
export function maakBorden(plaatsen: readonly Halteplaats[]) {
  const palen = plaatsen.flatMap(({ kaart: { naam, perrons, tram }, stelsel }) =>
    perrons.map((perron) => (
      { ...perron, naam, stelsel, maten: matenVan({ tram }, perron), soort: tram ? 'tram' as const : 'bus' as const })));
  const vel = new Vel(VEL_BREED, velhoogte(palen.length));
  const vlak = new Oppervlak();
  let stift: Stift | null = null;
  const canvas = tekenvel(vel.breed, vel.hoog, (pen) => (stift = pen));

  const hang = ({ naar, hoek }: Busstelsel, uit: Uitsnede, maat: readonly [number, number], y: number, langs: number, opzij: number) => {
    for (const kant of [-1, 1]) {
      const [x, z] = naar(langs + kant * DIK_M, opzij);
      plak(vlak, vel, uit, [...maat], { x, y, z, graden: THREE.MathUtils.radToDeg(hoek) + (kant < 0 ? 180 : 0) });
    }
  };
  const teken = ({ x, y, b, h }: Uitsnede, doe: (pen: Stift) => void) => {
    if (!stift) return;
    stift.save();
    stift.beginPath();
    stift.rect(x, y, b, h);
    stift.clip();
    stift.translate(x, y);
    doe(stift);
    stift.restore();
  };
  const schermen = palen.map(({ letter, langs, rand, stelsel, maten: { scherm } }) => {
    const plek = vel.leg(SCHERM.b, SCHERM.h);
    hang(stelsel, plek, SCHERM_M, SCHERM_Y, langs + scherm.langs, rand + scherm.opzij);
    return { letter, plek, stond: '' };
  });
  for (const { letter, langs, rand, lijnen, naam, stelsel, soort, maten: { paal } } of palen) {
    const plek = vel.leg(HALTEBORD.b, HALTEBORD.h);
    hang(stelsel, plek, BORD_M, BORD_Y, langs + paal.langs, rand + paal.opzij);
    teken(plek, (pen) => tekenHaltebord(pen, naam.replace(/^.*, /, ''), letter, lijnen, soort));
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const materiaal = schermmateriaal(map, 0.75, 0.8);
  const beeld = new THREE.Mesh(vlak.bouw(), materiaal);

  return {
    beeld,
    /** Zet de tijden op de schermen; kost niets zolang er hetzelfde blijft staan. */
    toon(alle: readonly Haltevertrek[] | null, nu: number, nogNietWeg: Nogvraag) {
      const minuut = Math.floor(nu / 60_000);
      for (const scherm of schermen) {
        const ritten = bijPerron(alle, scherm.letter, nu, nogNietWeg);
        const regels = ritten.map((rit) => `${rit.lijn} ${rit.bestemming} ${wachttijd(rit, nu)}`);
        const staat = [minuut, leegScherm(alle), ...regels].join('|');
        if (staat === scherm.stond) continue;
        scherm.stond = staat;
        teken(scherm.plek, (pen) => tekenScherm(pen, scherm.letter, ritten, leegScherm(alle), nu));
        map.needsUpdate = true;
      }
    },
    opruimen() {
      beeld.geometry.dispose();
      materiaal.dispose();
      map.dispose();
    },
  };
}
