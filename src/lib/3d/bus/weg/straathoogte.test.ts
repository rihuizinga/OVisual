import { expect, test } from 'vitest';
import type { Punt } from '../../spoor/spoorpad';
import { maakStraathoogte } from '../../omgeving/straat/hoogte/straathoogte';
import { BUSSTATION_DELFT } from '../halte/delft';
import { bushaltes, busvloeren } from '../halte/indeling';
import { maakBusstelsel } from '../stelsel';
import { tramhaltes } from '../tram/halte';
import { maakTramweg, SPOREN } from '../tram/weg';
import type { Busweg } from './busweg';
import { maakRitweg } from './delft';

const DELFT = { lat: 52.0066680908203, lng: 4.35638904571533 };
const { midden, vooruit } = BUSSTATION_DELFT;
const stelsel = maakBusstelsel(midden, vooruit, DELFT);
const delen = [{ kaart: BUSSTATION_DELFT, stelsel }, ...tramhaltes(BUSSTATION_DELFT, DELFT)];

/** De weg met een meter aan weerskanten, zodat ook de wielen en de rails meetellen. */
const langs = ({ lengte, plekOp }: Busweg): Punt[] => Array.from({ length: Math.floor(lengte) }, (_, m) => plekOp(m))
  .flatMap(({ x, z, dx, dz }): Punt[] => [-1.3, 0, 1.3].map((opzij) => [x - dz * opzij, z + dx * opzij]));

/**
 * De rails, haltes en ritten liggen in onze code op één hoogte. Dat mag, zolang de gemeten straathoogte daar ook echt nul is. Zakt de
 * test, dan is het gemeten gebied gegroeid en moet `straathoogte` bij de rails, haltes, bussen en trams opgeteld worden.
 */
test('ook met de echte hoogte aan ligt alles van de bus en de tram op nul', () => {
  const hoogte = maakStraathoogte(DELFT, 1);
  // De meting staat echt aan: aan de andere kant van het station is het laag.
  expect(hoogte(-60, -30)).toBeLessThan(-1.5);

  const haltes = delen.flatMap((deel) => bushaltes(deel.kaart, deel.stelsel));
  const ritten = haltes.flatMap(({ letter, soort }) => {
    if (soort === 'tram') return [maakTramweg(letter)];
    const kanten = ['noord', 'zuid'] as const;
    return kanten.flatMap((van) => kanten.flatMap((naar) => [true, false].filter((bolwerk) => !bolwerk || naar === 'noord').map((bolwerk) =>
      maakRitweg(BUSSTATION_DELFT, stelsel, letter, { van, naar, bolwerk }))));
  });
  const plekken: Punt[] = [
    ...SPOREN.flat(), ...delen.flatMap((deel) => busvloeren(deel.kaart, deel.stelsel).flatMap(({ vlak }) => vlak)),
    ...haltes.map(({ wacht }): Punt => [wacht.x, wacht.z]), ...ritten.flatMap((rit) => langs(rit!.weg)),
  ];
  expect(plekken.length).toBeGreaterThan(10_000);
  const laag = plekken.map(([x, z]) => ({ x, z, y: hoogte(x, z) })).filter(({ y }) => Math.abs(y) > 0.005);
  expect(laag).toEqual([]);
});
