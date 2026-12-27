import * as THREE from 'three';
import { BORDLETTER } from '../../../borden/tekenSpoorbord';
import { schermmateriaal } from '../../basis/bordenvel';
import { Oppervlak } from '../../basis/oppervlak';
import { patroon, type Stift } from '../../basis/tekenvel';
import { BALIE, BAND_Y, omtrek, opBalie } from './plan';

const [BREED, HOOG] = [1280, 256];
const BLAUW = '#3230bd';

/** Zo vaak staat de naam rondom: op beide lange kanten en op beide ronde koppen. */
const KEER = 4;

/** Een doorlopend blauw doek met een wit tegeltje met een i, en daarnaast de naam in het wit. */
function teken(stift: Stift) {
  stift.fillStyle = BLAUW;
  stift.fillRect(0, 0, BREED, HOOG);
  stift.fillStyle = '#ffffff';
  stift.fillRect(150, 62, 132, 132);
  stift.textBaseline = 'middle';
  stift.font = `600 126px ${BORDLETTER}`;
  stift.fillText('Reisinformatie', 316, HOOG / 2 + 8, 820);
  stift.fillStyle = BLAUW;
  stift.textAlign = 'center';
  stift.font = `800 120px ${BORDLETTER}`;
  stift.fillText('i', 216, HOOG / 2 + 8);
  stift.textAlign = 'left';
}

/** De verlichte bovenrand: de tekst loopt om de ronde koppen heen. */
export function maakBand(): THREE.Mesh {
  const lijn = [...omtrek(0.03), omtrek(0.03)[0]!];
  const delen = lijn.slice(1).map(([x, z], i) => Math.hypot(x - lijn[i]![0], z - lijn[i]![1]));
  const stuk = delen.reduce((som, deel) => som + deel, 0) / KEER;
  const [vlak, plek] = [new Oppervlak(), lijn.map(opBalie)];
  let weg = stuk / 2;
  delen.forEach((deel, i) => {
    const [[av, au], [bv, bu]] = [plek[i]!, plek[i + 1]!];
    vlak.vierhoek(
      [[av, BAND_Y, au], [bv, BAND_Y, bu], [bv, BALIE.hoog, bu], [av, BALIE.hoog, au]],
      [[weg, 0], [weg + deel, 0], [weg + deel, 1], [weg, 1]],
    );
    weg += deel;
  });
  return new THREE.Mesh(vlak.bouw(), schermmateriaal(patroon([BREED, HOOG], [stuk, 1], teken), 0.55, 0.5));
}
