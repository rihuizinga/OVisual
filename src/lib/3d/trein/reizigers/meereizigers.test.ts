import { beforeEach, expect, test, vi } from 'vitest';
import { bouwProeftrein } from '../../wereld/halte/test/proefreis';
import { PROEFTREINEN } from '../plan/proeftrein';
import { WAND } from '../loopvlakken';
import type { Treinwereld } from '../treinwereld';
import type { TreinPlek } from '../vorm/spoorbocht';
import { garderobe } from './garderobe';
import type { Instapper } from './meereizigers';

const nepstift: object = new Proxy(() => nepstift, {
  get: (_, naam) => (naam === Symbol.toPrimitive ? () => 10 : nepstift),
  set: () => true,
});
beforeEach(() => void vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(nepstift as never));

const { kleren } = garderobe(false);
const SEC = 0.1;

/** Een rijdende trein in een flauwe bocht; de speler zit achterin, uit de weg. */
async function maak(type: string, drukte: number) {
  const trein = bouwProeftrein({ kant: 1, zitters: { drukte, zaad: 5 } }, type);
  trein.zetOnderweg((langs) => {
    const [sin, cos] = [Math.sin(langs / 500), Math.cos(langs / 500)];
    return { x: 500 * sin, z: 500 * cos, dx: cos, dz: -sin };
  });
  let speler = trein.naarWereld({ langs: 10, opzij: 0, hoogte: 1 });
  const rijd = (sec: number, elk = () => {}) => {
    for (let t = 0; t < sec; t += SEC) {
      trein.ververs(SEC, speler);
      elk();
    }
  };
  for (let i = 0; i < 400 && trein.passagiers().length === 0; i++) {
    rijd(SEC);
    await Promise.resolve();
  }
  const zet = (plek: TreinPlek) => (speler = trein.naarWereld(plek));
  return { trein, rijd, zet, ik: () => speler };
}

const bijDeur = (trein: Treinwereld, wie: number, deur = 0): Instapper => {
  const { plaats } = trein.deurstaten().filter(({ groep }) => groep === 'gewoon')[deur]!;
  const { langs, hoogte } = trein.naarTrein(plaats);
  return { wie, uiterlijk: kleren[wie % kleren.length]!, plek: { langs, opzij: 0.4, hoogte }, hoek: 0, stoel: null, zit: 0 };
};

test('in elke trein vindt wie instapt een stoel, loopt er rustig heen over de vloer, en gaat zitten', { timeout: 120_000 }, async () => {
  for (const type of PROEFTREINEN) {
    const { trein, rijd, zet, ik } = await maak(type, 0.4);
    const instapper = bijDeur(trein, 77);
    zet({ ...instapper.plek, langs: Math.min(trein.lengte - 1, instapper.plek.langs + 14) });
    rijd(1);
    const passagier = trein.neemMee(instapper, ik(), [])!;
    expect(passagier, type).not.toBeNull();
    let was = trein.naarTrein(passagier.houding);
    rijd(60, () => {
      const nu = trein.naarTrein(passagier.houding);
      expect(Math.hypot(nu.langs - was.langs, nu.opzij - was.opzij), type).toBeLessThan(0.25);
      expect(Math.abs(nu.hoogte - was.hoogte), type).toBeLessThan(0.25);
      expect(Math.abs(nu.opzij), type).toBeLessThan(WAND);
      was = nu;
    });
    expect(passagier.houding.zit, type).toBe(true);
    // Niemand anders op dezelfde stoel, en de speler kan hem niet meer kiezen.
    const { x, y, z } = passagier.houding;
    expect(trein.zitplekken.every((stoel) => Math.hypot(stoel.x - x, stoel.y - y, stoel.z - z) > 0.3), type).toBe(true);
    trein.opruimen();
  }
});

test('is er geen vrije stoel, dan blijven mensen bij een paal staan, niet op elkaar', async () => {
  const { trein, rijd, zet, ik } = await maak('sng_4', 0.4);
  zet({ ...bijDeur(trein, 1).plek, opzij: 0, langs: bijDeur(trein, 1).plek.langs + 8 });
  rijd(1);
  const vol = trein.lokaal.zitplekken.map(({ x, y, z }) => ({ langs: x, hoogte: y, opzij: z }));
  const mensen = [0, 1, 2].map((i) => {
    const wie = trein.neemMee(bijDeur(trein, 80 + i), ik(), vol)!;
    rijd(3);
    return wie;
  });
  rijd(30);
  for (const { houding } of mensen) expect([houding.zit, houding.snelheid]).toEqual([false, 0]);
  mensen.forEach((a, i) => mensen.slice(i + 1).forEach((b) =>
    expect(Math.hypot(a.houding.x - b.houding.x, a.houding.z - b.houding.z)).toBeGreaterThan(0.5)));
  trein.opruimen();
});

test('wie al zat, zit in hetzelfde beeld op dezelfde plek', async () => {
  const { trein, rijd, zet, ik } = await maak('sng_4', 0.2);
  const stoel = trein.lokaal.zitplekken[20]!;
  zet({ langs: stoel.x + 5, opzij: 0, hoogte: stoel.y });
  rijd(1);
  const plek = { langs: stoel.gang.x, opzij: 0, hoogte: stoel.y };
  const wie = { wie: 5, uiterlijk: kleren[0]!, plek, hoek: stoel.hoek, stoel: { langs: stoel.x, opzij: stoel.z, hoogte: stoel.y }, zit: 1 };
  const { houding } = trein.neemMee(wie, ik(), [])!;
  const nu = trein.naarTrein(houding);
  expect(Math.hypot(nu.langs - stoel.x, nu.opzij - stoel.z)).toBeLessThan(0.01);
  expect(trein.passagiers().some(({ nummer }) => nummer === 5)).toBe(true);
  trein.opruimen();
});

test('alleen in de spits staan er mensen, en er blijven hooguit veertien figuren', async () => {
  const tel = async (drukte: number) => {
    const { trein, rijd, zet } = await maak('sng_4', drukte);
    const staand = new Set<number>();
    let meeste = 0;
    for (let langs = 2; langs < trein.lengte; langs += 5) {
      zet({ langs, opzij: 0, hoogte: 1 });
      rijd(2);
      for (const { nummer, houding } of trein.passagiers()) if (!houding.zit) staand.add(nummer);
      meeste = Math.max(meeste, trein.passagiers().length);
    }
    trein.opruimen();
    return [staand.size, meeste] as const;
  };
  expect((await tel(0.2))[0]).toBe(0);
  const [staand, meeste] = await tel(1);
  expect(staand).toBeGreaterThan(1);
  expect(staand).toBeLessThan(12);
  expect(meeste).toBeLessThanOrEqual(14);
});

test('ook in een volle trein blijft wie instapt steeds in beeld, tot en met het zitten', async () => {
  const { trein, rijd, zet, ik } = await maak('virm_4', 1);
  const deur = bijDeur(trein, 9, 2);
  zet({ ...deur.plek, opzij: 0, langs: deur.plek.langs + 9 });
  rijd(3);
  const { nummer, houding } = trein.neemMee(deur, ik(), [])!;
  rijd(40, () => expect(trein.passagiers().map((een) => een.nummer)).toContain(nummer));
  expect(houding.snelheid).toBe(0);
  trein.opruimen();
});

test('wie eruit wil, komt altijd bij de deur, ook als twee mensen elkaar in het gangpad tegenkomen', async () => {
  const vast: string[] = [];
  for (const begin of [0, 18, 24, 42]) {
    const { trein, rijd, zet, ik } = await maak('sng_4', 0.2);
    // Negen mensen dicht bij elkaar: dan staan er drie op, vaak naar dezelfde deur.
    const stoelen = trein.lokaal.zitplekken.slice(begin, begin + 9);
    zet({ langs: stoelen[0]!.x < trein.lengte / 2 ? trein.lengte - 2 : 2, opzij: 0, hoogte: 1 });
    rijd(1);
    stoelen.forEach(({ x, y, z, gang, hoek }, i) => {
      const plek = { langs: gang.x, opzij: gang.z, hoogte: gang.y };
      const wie = { wie: 100 + i, uiterlijk: kleren[i % kleren.length]!, plek, hoek, stoel: { langs: x, opzij: z, hoogte: y }, zit: 1 };
      expect(trein.neemMee(wie, ik(), [], true)).not.toBeNull();
    });
    trein.uitstap!.vraag();
    let eruit = 0;
    rijd(60, () => void (eruit += trein.uitstap!.neem() ? 1 : 0));
    if (eruit !== 3) vast.push(`vanaf stoel ${begin}: ${eruit} van 3`);
    trein.opruimen();
  }
  expect(vast).toEqual([]);
});
