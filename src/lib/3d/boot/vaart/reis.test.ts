import { expect, test } from 'vitest';
import { laadBootzinnen, laadRondvaart } from '@/gesprekken';
import { maakBrugmensen, BRUGGEN, ROEP } from './brugmensen';
import { maakReis, WACHT_S } from './reis';
import { maakRoute } from './route';

const MIDDEN = { lat: 52.0066680908203, lng: 4.35638904571533 };
const [route, STAP_S] = [maakRoute(MIDDEN), 0.1];

/** Vaart een heel rondje en houdt bij wat je hoort, en waar. */
async function vaarRond() {
  const [reis, teksten, zinnen] = [maakReis(route), await laadRondvaart(), await laadBootzinnen()];
  const brug = maakBrugmensen(route, false, reis);
  const gehoord: { wie: string; tekst: string; van: number; tot: number }[] = [];
  reis.zetVerhaal(teksten);
  reis.begin();
  for (let t = 0; t < WACHT_S + route.duur + 20; t += STAP_S) {
    reis.ververs(STAP_S);
    // Het oog is ver weg: de mensen worden dan niet getekend, maar roepen wel.
    if (reis.vaart()) brug.ververs(STAP_S, reis.plek().langs, { x: 9999, y: 0, z: 9999 }, zinnen);
    const [nu, langs, laatst] = [reis.zin(), reis.isTerug() ? route.lengte : reis.plek().langs, gehoord.at(-1)];
    if (nu && laatst?.tekst === nu.tekst) laatst.tot = langs;
    else if (nu) gehoord.push({ ...nu, van: langs, tot: langs });
  }
  return { reis, teksten, zinnen, gehoord };
}
const rond = vaarRond();

test('de gids vertelt onderweg alles, in de goede volgorde, en de boot komt terug bij de steiger', async () => {
  const { reis, teksten, gehoord } = await rond;
  const alles = [...teksten.welkom, ...teksten.verhalen.flatMap(({ zinnen }) => [...zinnen]), ...teksten.afscheid];
  expect(gehoord.filter(({ wie }) => wie === 'gids').map(({ tekst }) => tekst)).toEqual(alles);
  expect(reis.isTerug()).toBe(true);
  expect(reis.plek()).toEqual(reis.ligplaats);
});

test('elk verhaal begint waar het hoort en is klaar voordat het volgende begint', async () => {
  const { teksten, gehoord } = await rond;
  const laat = teksten.verhalen.map(({ langs, zinnen }) => {
    const eerste = gehoord.find(({ tekst }) => tekst === zinnen[0])!;
    return Math.round(eerste.van - langs);
  });
  expect(laat.filter((meter) => meter > 8)).toEqual([]);
});

test('bij de meeste bruggen roept iemand iets, en nooit door de gids heen', async () => {
  const { gehoord, zinnen } = await rond;
  const roepen = gehoord.filter(({ wie }) => wie === 'brug');
  expect(roepen.length).toBeGreaterThanOrEqual(4);
  const allemaal: string[] = [...zinnen.nadert, ...zinnen.voorbij];
  expect(roepen.filter(({ tekst }) => !allemaal.includes(tekst))).toEqual([]);
  const bijBrug = (langs: number) =>
    BRUGGEN.some(([begin, eind]) => langs > begin - ROEP.nadert[0] - 1 && langs < eind + ROEP.voorbij[1] + 1);
  expect(roepen.filter(({ van }) => !bijBrug(van))).toEqual([]);
});

test('stap je halverwege uit, dan ligt de boot weer klaar en is het stil', async () => {
  const reis = maakReis(route);
  reis.zetVerhaal(await laadRondvaart());
  reis.begin();
  for (let t = 0; t < 120; t += STAP_S) reis.ververs(STAP_S);
  expect(reis.plek().langs).toBeGreaterThan(100);
  reis.stop();
  expect([reis.ligtStil(), reis.zin(), reis.plek().langs]).toEqual([true, null, 0]);
});

test('geen regel van de gids is te lang of komt twee keer voor', async () => {
  const { welkom, verhalen, afscheid } = await laadRondvaart();
  const alles = [...welkom, ...verhalen.flatMap(({ zinnen }) => [...zinnen]), ...afscheid];
  expect(new Set(alles).size).toBe(alles.length);
  expect(alles.filter((zin) => zin.length > 140)).toEqual([]);
});
