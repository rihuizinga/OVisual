import { vloeiend } from '../../src/lib/rekenen/getal.ts';
import { dichtstOpLijn, padLengte, type Punt } from '../../src/lib/3d/spoor/spoorpad.ts';

/** Verder van de rijlijn ligt het perronspoor bij een andere richting. */
const MAX_NAAST_M = 45;
const OVERGANG_M = 220;

/** Punten van het perronspoor die met de rit meelopen; voorbij het begin of eind van de lijn mag alles. */
function bruikbaarDeel(lijn: Punt[], pad: Punt[], stop: Punt): Punt[] {
  const totaal = padLengte(lijn);
  const goed = pad.map((punt) => {
    const { afstand, langs } = dichtstOpLijn(lijn, punt);
    return afstand < MAX_NAAST_M || langs === 0 || langs === totaal;
  });
  const midden = pad.reduce((beste, [x, z], i) => {
    const [bx, bz] = pad[beste]!;
    return Math.hypot(x - stop[0], z - stop[1]) < Math.hypot(bx - stop[0], bz - stop[1]) ? i : beste;
  }, 0);
  let [van, tot] = [midden, midden];
  while (van > 0 && goed[van - 1]) van--;
  while (tot < pad.length - 1 && goed[tot + 1]) tot++;
  return pad.slice(van, tot + 1);
}

/** Schuift de lijn in de laatste meters geleidelijk naar het aansluitpunt. */
function schuifAan(lijn: Punt[], aansluiting: Punt): Punt[] {
  const eind = lijn.at(-1)!;
  const [dx, dz] = [aansluiting[0] - eind[0], aansluiting[1] - eind[1]];
  let rest = padLengte(lijn);
  return lijn.map(([x, z], i) => {
    if (i > 0) rest -= Math.hypot(x - lijn[i - 1]![0], z - lijn[i - 1]![1]);
    const deel = vloeiend(Math.max(0, 1 - rest / OVERGANG_M));
    return [x + dx * deel, z + dz * deel];
  });
}

/** Knipt de lijn af op een afstand, met een eigen punt op de knip. */
function tot(lijn: Punt[], langs: number): Punt[] {
  const uit: Punt[] = [lijn[0]!];
  let gehad = 0;
  for (let i = 1; i < lijn.length; i++) {
    const [a, b] = [lijn[i - 1]!, lijn[i]!];
    const stuk = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (gehad + stuk >= langs) {
      const t = stuk === 0 ? 0 : (langs - gehad) / stuk;
      return [...uit, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]];
    }
    gehad += stuk;
    uit.push(b);
  }
  return uit;
}

function looptAndersom(lijn: Punt[], deel: Punt[]): boolean {
  const [begin, eind] = [dichtstOpLijn(lijn, deel[0]!), dichtstOpLijn(lijn, deel.at(-1)!)];
  if (begin.langs !== eind.langs) return begin.langs > eind.langs;
  // Het hele perronspoor ligt voorbij een uiteinde: vóór het begin is de verste kant achteraan.
  return begin.langs === 0 ? begin.afstand < eind.afstand : begin.afstand > eind.afstand;
}

/** Laat de rijlijn bij een stop over het spoor langs het juiste perron lopen. */
export function legPerronspoor(lijn: Punt[], pad: Punt[], stop: Punt): Punt[] {
  let deel = bruikbaarDeel(lijn, pad, stop);
  if (deel.length < 2) return lijn;
  if (looptAndersom(lijn, deel)) deel = deel.reverse();
  const totaal = padLengte(lijn);
  const [van, naar] = [dichtstOpLijn(lijn, deel[0]!).langs, dichtstOpLijn(lijn, deel.at(-1)!).langs];
  const ervoor = van > 0 ? schuifAan(tot(lijn, van), deel[0]!).slice(0, -1) : [];
  const andersom = [...lijn].reverse();
  const erna = naar < totaal ? schuifAan(tot(andersom, totaal - naar), deel.at(-1)!).slice(0, -1).reverse() : [];
  return [...ervoor, ...deel, ...erna];
}
