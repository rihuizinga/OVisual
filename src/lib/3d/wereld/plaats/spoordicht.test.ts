import { expect, test } from 'vitest';
import { maakToeval } from '@/lib/rekenen/toeval';
import { pakUit } from '@/lib/wegen/inpakken';
import { hoogteVanSpoor } from '../../navigatie';
import { maakSpoorruimte } from '../../navigatie/vloeren/spoorruimte';
import { isTrein, perronniveauVan } from '../../navigatie/vloeren/vloerenVanPlattegrond';
import { maakProjectie } from '../../spoor/wereld';
import { maakSpeler } from '../speler';
import type { Plaats } from '../typen';
import { bouwStationsplaats } from './stationsplaats';

type Kaart = Parameters<typeof pakUit>[0];
const KAARTEN = import.meta.glob<{ default: { grond: Kaart; plattegrond: Parameters<typeof bouwStationsplaats>[0]['plattegrond'] } }>(
  '/src/services/omgeving/kaarten/{DT,GV,SDM,DTCP,GVC}.json');
/** Zo dicht bij het midden van een spoor is het geen perronrand meer. */
const OP_SPOOR_M = 1.3;
const [PLEKKEN, STAPPEN, STAP_M] = [1000, 60, 0.6];

/** Een station met zijn straten, en de vraag of je op deze plek op een spoor staat. */
async function maakStation(code: string) {
  const { default: { grond, plattegrond } } = await KAARTEN[`/src/services/omgeving/kaarten/${code}.json`]!();
  const plaats = bouwStationsplaats({ code, naam: code, plattegrond, voorzieningen: [] });
  const speler = maakSpeler(plaats.begin);
  plaats.straat.leg({ ...pakUit(grond), paden: [] });
  for (let i = 0; i < 20_000 && !plaats.straat.ligt(); i++) {
    plaats.straat.ververs(speler);
    await Promise.resolve();
  }
  const [naar, hoog] = [maakProjectie(plattegrond.station), hoogteVanSpoor(perronniveauVan(plattegrond))];
  const { tot } = maakSpoorruimte(plattegrond.sporen.filter(isTrein).map(({ lijn }) => lijn.map(naar)));
  return { plaats, opSpoor: ({ x, y, z }: Plaats) => Math.abs(y - hoog) < 1.5 && tot(x, z) < OP_SPOOR_M };
}

test.each(['DT', 'GV', 'SDM', 'DTCP', 'GVC'])('van duizend plekken in %s loop je nooit het spoor op', async (code) => {
  const { plaats: { navigatie, straat, wereld, grond }, opSpoor } = await maakStation(code);
  expect(straat.ligt()).toBe(true);
  const toeval = maakToeval(code.length * 31 + code.charCodeAt(0));
  const perrons = wereld.vloeren.filter(({ soort }) => soort === 'perron');
  const kies = (): Plaats => {
    const perron = toeval() < 0.5 ? perrons[Math.floor(toeval() * perrons.length)] : undefined;
    const [[a, b], [c, d]] = perron ? [perron.vlak[0]!, perron.vlak[Math.floor(perron.vlak.length / 2)]!] : [[-170, -170], [170, 170]];
    const [x, z] = [a + (c - a) * toeval(), b + (d - b) * toeval()];
    return { x, y: perron ? perron.hoogte(x, z) : grond(x, z), z };
  };
  let [gedaan, meters, op] = [0, 0, 0];
  while (gedaan < PLEKKEN) {
    let ik = kies();
    if (!navigatie.vloerBij(ik)) continue;
    gedaan++;
    let koers = toeval() * Math.PI * 2;
    for (let i = 0; i < STAPPEN; i++) {
      koers += (toeval() - 0.5) * 0.4;
      const na = navigatie.stap(ik, Math.sin(koers) * STAP_M, -Math.cos(koers) * STAP_M);
      meters += Math.hypot(na.x - ik.x, na.z - ik.z);
      ik = na;
      if (opSpoor(ik)) op++;
    }
  }
  expect(op).toBe(0);
  expect(meters).toBeGreaterThan(PLEKKEN);
}, 60_000);
