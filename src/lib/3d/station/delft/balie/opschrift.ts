import * as THREE from 'three';
import { BORDLETTER } from '../../../borden/tekenSpoorbord';
import { schermmateriaal } from '../../basis/bordenvel';
import { Oppervlak } from '../../basis/oppervlak';
import { patroon, type Stift } from '../../basis/tekenvel';
import { BALIE, BAND_Y, omtrek, opBalie } from './plan';

const [BREED, HOOG] = [2048, 256];
const BLAUW = '#2338c0';

/** Een doorlopend blauw doek: links op de hoek een wit tegeltje met een i, daarnaast de naam in het wit. */
function teken(stift: Stift) {
  stift.fillStyle = BLAUW;
  stift.fillRect(0, 0, BREED, HOOG);
  stift.fillStyle = '#ffffff';
  stift.fillRect(520, 42, 172, 172);
  stift.textBaseline = 'middle';
  stift.font = `600 128px ${BORDLETTER}`;
  stift.fillText('Reisinformatie', 740, HOOG / 2 + 10, 800);
  stift.fillStyle = BLAUW;
  stift.textAlign = 'center';
  stift.font = `800 160px ${BORDLETTER}`;
  stift.fillText('i', 606, HOOG / 2 + 10);
  stift.textAlign = 'left';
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
  return new THREE.Mesh(vlak.bouw(), schermmateriaal(patroon([BREED, HOOG], [helft, 1], teken), 0.3, 0.5));
}
