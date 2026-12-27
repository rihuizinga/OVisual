import { afterAll, beforeAll, expect, test, vi } from 'vitest';
import type { Plattegrond } from '@/services/ov/types';
import { bouwStationswereld } from '../../station/bouwStationswereld';
import kaart from '../../station/delft/testkaart.json';
import type { Loopwensen, Plaats } from '../../wereld/typen';
import { beginRoute, maakDrukte, maakNavigatie, maakPoorten, volgRoute, type Loper } from '../index';
import { delftseStoep } from './delftseStoep';
import { opzij, poortmaat, voorbij } from '../vloeren/poort';

beforeAll(() => void vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null));
afterAll(() => vi.restoreAllMocks());

const HZ = 20;
const WEG: Plaats = { x: 0, y: 500, z: 0 };

test('zestig mensen tegelijk in en uit in Delft, ook met de lift, elk op eigen beurt door een echt poortje', () => {
  const station = bouwStationswereld(kaart as unknown as Plattegrond, 'DT', { algemeen: true, poortjesDicht: true })!;
  const navigatie = maakNavigatie(station);
  navigatie.voegToe(delftseStoep(station));
  const poorten = maakPoorten(station.vloeren, station.poorten.gaDoor, station.poorten.isDoor);
  const ingangen = station.plekken.filter(({ soort }) => soort === 'ingang');
  const wachtplekken = station.plekken.filter(({ soort }) => soort === 'wachtplek');
  const ritten = Array.from({ length: 60 }, (_, i) => {
    const [straat, perron] = [ingangen[(i >> 1) % ingangen.length]!, wachtplekken[(i * 7) % wachtplekken.length]!];
    // Een op de vijf neemt de lift: om en om naar binnen en naar buiten.
    const wensen: Loopwensen = { metKaart: true, zonderTrappen: i % 5 === 0 };
    const [van, naar] = i % 2 ? [straat, perron] : [perron, straat];
    const route = navigatie.route(van, naar, wensen);
    expect(route, `${van.id} naar ${naar.id}`).not.toBeNull();
    return { naar, met: wensen.zonderTrappen!, loper: beginRoute(van, route!, 1.2 + (i % 5) * 0.1, van.hoek, wensen), uit: '' };
  });
  const deurtjes = station.vloeren.filter(({ poort }) => poort)
    .map((vloer) => ({ vloer, maat: poortmaat(vloer), y: vloer.hoogte(...vloer.vlak[0]!) }));
  const drukte = maakDrukte();
  let [zonderBeurt, zonderVloer, gangen] = [0, 0, 0];
  const door = (van: Plaats, loper: Loper) => deurtjes.find(({ maat, y }) =>
    voorbij(maat, van) * voorbij(maat, loper.plek) < 0 && Math.abs(opzij(maat, van)) < 0.5 && Math.abs(van.y - y) < 1);
  for (let t = 0; t < 900 * HZ && ritten.some(({ uit }) => !uit); t++) {
    station.ververs(1 / HZ, WEG);
    drukte.zet(ritten.filter(({ uit }) => !uit).map(({ loper }) => loper));
    for (const rit of ritten) {
      if (rit.uit) continue;
      const { loper } = rit;
      const [van, gang] = [loper.plek, loper.poort];
      const stand = volgRoute(navigatie, loper, 1 / HZ, drukte, station.liften, poorten);
      if (stand !== 'onderweg') rit.uit = stand;
      if (!loper.lift && !navigatie.vloerBij(loper.plek)) zonderVloer++;
      const deurtje = door(van, loper);
      if (!deurtje) continue;
      gangen++;
      if (gang?.poort.vloer !== deurtje.vloer || gang.fase !== 'door') zonderBeurt++;
    }
  }
  const mis = ritten.filter(({ uit, loper: { plek }, naar }) => uit !== 'klaar' || Math.hypot(plek.x - naar.x, plek.z - naar.z) > 1);
  expect(mis.map(({ uit, naar, met, loper: { plek } }) => ({ uit, naar: naar.id, met, plek }))).toEqual([]);
  expect({ gangen, zonderBeurt, zonderVloer }).toEqual({ gangen: 60, zonderBeurt: 0, zonderVloer: 0 });
  station.opruimen();
}, 240_000);
