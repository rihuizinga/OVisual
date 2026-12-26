import type { Punt } from '../../../spoor/spoorpad';
import type { Bouwplaats } from '../../basis/bouwplaats';
import type { Vlakvraag } from '../vlakvraag';

/** De paden van de kaart lopen onder de hal door. Onder een poortje halen we ze weg, anders loop je er zo langs. */
export function snijPaden({ stelsel }: Bouwplaats, vraag: Vlakvraag, [a, b, c, d]: readonly Punt[], y: number) {
  const gat = [a!, b!, c!, d!].map(([v, u]) => stelsel.naarWereld(v, u));
  const tussen = (p: Punt, q: Punt, deel: number): Punt => [p[0] + (q[0] - p[0]) * deel, p[1] + (q[1] - p[1]) * deel];
  const delen = [0, 0.25, 0.5, 0.75, 1];
  const punten = delen.flatMap((i) => delen.map((k) => tussen(tussen(gat[0]!, gat[1]!, i), tussen(gat[3]!, gat[2]!, i), k)));
  for (const pad of vraag.opHoogte(punten, y)) if (pad.soort === 'gang' || pad.soort === 'straat') pad.gaten = [...(pad.gaten ?? []), gat];
}
