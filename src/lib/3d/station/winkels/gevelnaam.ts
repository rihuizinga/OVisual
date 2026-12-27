import { BORDLETTER } from '../../borden/tekenSpoorbord';
import { winkelmerk } from '../../merken/winkels';
import type { Bouwplaats } from '../basis/bouwplaats';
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

/** Hoogte van het vlak met de naam, en van de luifel waar het op hangt. */
const NAAM_M = 0.62;
export const LUIFEL_HOOG = 0.75;

/** Het beeld met de naam van een zaak voor een luifel van deze breedte, met de maat erbij. */
export function maakGevelnaam({ borden }: Bouwplaats, zaak: Zaak, breed: number) {
  const lang = Math.min(breed - 0.5, 4);
  const px = Math.round((lang / NAAM_M) * 96);
  const beeld = borden.beeld(`gevel ${zaak.naam} ${px}`, px, 96, (stift) => tekenGevelnaam(stift, zaak, px, 96));
  return { beeld, maat: [lang, NAAM_M] as [number, number] };
}
