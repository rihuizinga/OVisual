import * as THREE from 'three';
import { BORDLETTER } from '../../../borden/tekenSpoorbord';
import { schermmateriaal } from '../../basis/bordenvel';
import { Oppervlak } from '../../basis/oppervlak';
import { patroon, type Stift } from '../../basis/tekenvel';
import { BALIE, BAND_Y, omtrek, opBalie } from './plan';

const [BREED, HOOG] = [1024, 128];
const BLAUWPAARS = '#1c18c4';

function teken(stift: Stift) {
  stift.fillStyle = BLAUWPAARS;
  stift.fillRect(0, 0, BREED, HOOG);
  stift.fillStyle = '#f4f5ff';
  stift.fillRect(150, 0, 300, HOOG);
  stift.textBaseline = 'middle';
  stift.fillStyle = BLAUWPAARS;
  stift.font = `600 46px ${BORDLETTER}`;
  stift.fillText('informatie', 164, HOOG / 2 + 4, 210);
  stift.beginPath();
  stift.arc(412, HOOG / 2, 28, 0, Math.PI * 2);
  stift.fill();
  stift.fillStyle = '#ffffff';
  stift.textAlign = 'center';
  stift.font = `700 46px ${BORDLETTER}`;
  stift.fillText('i', 412, HOOG / 2 + 4);
  stift.textAlign = 'left';
  stift.font = `600 56px ${BORDLETTER}`;
  stift.fillText('Reisinformatie', 470, HOOG / 2 + 5, 390);
}

/** De verlichte bovenrand: de tekst loopt om de ronde koppen heen en staat aan de voorkant en aan de achterkant. */
export function maakBand(): THREE.Mesh {
  const lijn = [...omtrek(0.03), omtrek(0.03)[0]!];
  const delen = lijn.slice(1).map(([x, z], i) => Math.hypot(x - lijn[i]![0], z - lijn[i]![1]));
  const helft = delen.reduce((som, deel) => som + deel, 0) / 2;
  const [vlak, plek] = [new Oppervlak(), lijn.map(opBalie)];
  let weg = helft / 2;
  delen.forEach((deel, i) => {
    const [[av, au], [bv, bu]] = [plek[i]!, plek[i + 1]!];
    vlak.vierhoek(
      [[av, BAND_Y, au], [bv, BAND_Y, bu], [bv, BALIE.hoog, bu], [av, BALIE.hoog, au]],
      [[weg, 0], [weg + deel, 0], [weg + deel, 1], [weg, 1]],
    );
    weg += deel;
  });
  return new THREE.Mesh(vlak.bouw(), schermmateriaal(patroon([BREED, HOOG], [helft, 1], teken), 0.7, 0.5));
}
