import { beforeAll, expect, test, vi } from 'vitest';
import { maakTerugprojectie } from '../../spoor/wereld';
import { maakGolf } from '../straat/hoogte/golf';
import { maakStraathoogte } from '../straat/hoogte/straathoogte';
import { maakZoeker } from '../straat/kaart/zoekGrond';
import { maakSpullen } from '.';

const midden = { lat: 52.0066680908203, lng: 4.35638904571533 };
/** Ten westen van station Delft, waar de straat lager ligt. */
const PLEK = [-60, -30] as const;

/** Een tekenvlak dat niets tekent, want de testomgeving heeft er geen. */
const pen = new Proxy({}, {
  get: (_, naam) => (...maat: number[]) => (String(naam).endsWith('ImageData')
    ? { data: new Uint8ClampedArray((maat.at(-2) ?? 1) * (maat.at(-1) ?? 1) * 4) }
    : { addColorStop: () => {} }),
  set: () => true,
});
beforeAll(() => void vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(pen as never));

test('op een lagere straat zakt een bank mee, maar zijn obstakel telt vanaf de straat: de wereld telt de hoogte er zelf bij', () => {
  expect(maakStraathoogte(midden, 1)(...PLEK)).toBeLessThan(-0.5);
  const zoek = maakZoeker([{ soort: 'klinkerHalfsteens', peil: 'hoog', ringen: [[[-90, -60], [-30, -60], [-30, 0], [-90, 0]]] }]);
  const spullen = maakSpullen({ midden, zoek, openingen: [], bijInleg: () => {}, golf: maakGolf({ midden, deel: 1 }) });
  const { lat, lng } = maakTerugprojectie(midden)([...PLEK]);
  const [obstakel] = spullen.zet({ bank: [[lat, lng]] });
  expect(obstakel).toMatchObject({ van: 0 });
  const [zitplek] = spullen.zitplekken({ x: PLEK[0], y: 0, z: PLEK[1] });
  expect(zitplek!.y).toBeLessThan(-0.5);
  spullen.opruimen();
});
