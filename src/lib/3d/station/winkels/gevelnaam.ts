import { BORDLETTER } from '../../borden/tekenSpoorbord';
import { winkelmerk } from '../../merken/winkels';
import type { Zaak } from './zaak';

/** Naam van de zaak op de luifel, passend gemaakt. */
export function tekenGevelnaam(stift: CanvasRenderingContext2D, { naam, vlak, letters }: Zaak, breed: number, hoog: number) {
  stift.fillStyle = vlak;
  stift.fillRect(0, 0, breed, hoog);
  const merk = winkelmerk(naam);
  if (merk) {
    merk.teken(stift, breed, hoog);
    return;
  }
  stift.fillStyle = letters;
  stift.textAlign = 'center';
  stift.textBaseline = 'middle';
  stift.font = `700 ${hoog * 0.66}px ${BORDLETTER}`;
  stift.fillText(naam, breed / 2, hoog * 0.53, breed - 24);
}
