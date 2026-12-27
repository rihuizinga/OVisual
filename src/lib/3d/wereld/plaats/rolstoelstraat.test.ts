import { expect, test } from 'vitest';
import type { Grond } from '@/lib/wegen/grond';
import { pakUit } from '@/lib/wegen/inpakken';
import kaart from '@/services/omgeving/kaarten/SDM.json';
import type { Plattegrond } from '@/services/ov/types';
import { bouwStationsplaats } from './stationsplaats';

/** Hoog in de lucht, zodat de straat meteen mag wisselen. */
const WIE = { stand: () => ({ x: 0, y: 400, z: 0, hoek: 0 }), bezig: () => 'vliegen' as const, onderweg: () => false, verplaats: () => {} };

test('in Schiedam komt een rolstoel van het perron op straat en terug, overal waar dat zonder trappen kan', () => {
  const plattegrond = kaart.plattegrond as unknown as Plattegrond;
  const voorzieningen = kaart.voorzieningen as never;
  const { navigatie, wereld, begin, straat } = bouwStationsplaats({ code: 'SDM', naam: 'Schiedam Centrum', plattegrond, voorzieningen });
  straat.leg(pakUit(kaart.grond as never) as Grond);
  for (let i = 0; i < 100_000 && !straat.ligt(); i++) straat.ververs(WIE);
  expect(straat.ligt()).toBe(true);
  const wachtplekken = wereld.plekken.filter(({ soort }) => soort === 'wachtplek');
  const perrons = wereld.perrons.flatMap(({ id }) => wachtplekken.find(({ vloer }) => vloer === id) ?? []);
  const paren = perrons.flatMap((plek) => [[plek, begin], [begin, plek]] as const);
  const kan = (wensen: object) => paren.map(([van, naar]) => navigatie.route(van, naar, { ...wensen, metKaart: true }) !== null);
  const zonderTrappen = kan({ zonderTrappen: true });
  expect(zonderTrappen.filter(Boolean).length).toBeGreaterThanOrEqual(4);
  expect(kan({ rolstoel: true })).toEqual(zonderTrappen);
});
