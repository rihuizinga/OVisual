import { describe, expect, it } from 'vitest';
import { beginRoute, maakDrukte, maakNavigatie, volgRoute, type Lift, type Loper } from '../index';
import { delftseLift, KANTEN, NIVEAUS, plek } from './delftseLift';
import { maakToeval, vloer } from './hulp';

const SEC = 0.05;

/** Lift die oproepen op volgorde afwerkt. De deur is vier seconden open, en tot acht zolang er iemand instapt. */
function maakProeflift(kapot = false) {
  const rij: number[] = [];
  let [hier, y, stil, gedrukt, open] = [0, NIVEAUS[0]!, 0, 0, true];
  const lift: Lift = {
    id: 'a', niveaus: NIVEAUS, hoogte: () => y, open: (niveau) => open && niveau === hier,
    roep: (niveau) => {
      if (open && niveau === hier) gedrukt = stil;
      else if (!rij.includes(niveau)) rij.push(niveau);
    },
  };
  const ververs = () => {
    if (kapot) {
      open = false;
      return;
    }
    if (open) {
      stil += SEC;
      open = rij.length === 0 || stil < Math.min(8, Math.max(4, gedrukt + 1.5));
      return;
    }
    const doel = NIVEAUS[rij[0]!]!;
    y += Math.sign(doel - y) * Math.min(Math.abs(doel - y), SEC);
    if (Math.abs(doel - y) < 1e-6) [hier, y, open, stil, gedrukt] = [rij.shift()!, doel, true, 0, 0];
  };
  return { lift, ververs };
}

const kant = (niveau: number) => KANTEN[niveau]!;

function maakReizigers(navigatie: ReturnType<typeof maakNavigatie>, aantal: number, zaad: number) {
  const toeval = maakToeval(zaad);
  return Array.from({ length: aantal }, (_, i): Loper & { van: number; naar: number } => {
    const van = i % 3;
    const naar = (van + 1 + (i % 2)) % 3;
    const begin = plek(kant(van) * (3 + toeval() * 2.5), toeval() * 9 - 4.5, NIVEAUS[van]!);
    const wensen = { zonderTrappen: true };
    const route = navigatie.route(begin, plek(kant(naar) * 4.5, (i % 7) - 3, NIVEAUS[naar]!), wensen)!;
    return { ...beginRoute(begin, route, 1.35, 0, wensen), van, naar };
  });
}

const inSchacht = (navigatie: ReturnType<typeof maakNavigatie>, { x, z }: Loper['plek']) =>
  NIVEAUS.some((y) => navigatie.vloerBij({ x, y, z })?.soort === 'lift');

describe('met de lift mee', () => {
  const DRUKTES = [[12, 7], [20, 4], [30, 8], [30, 9]] as const;
  it.each(DRUKTES)('%i mensen komen aan, nooit in een lege schacht en hoogstens vier tegelijk (%i)', (aantal, zaad) => {
    const { lift, ververs } = maakProeflift();
    const navigatie = maakNavigatie(delftseLift(lift.open));
    const [mensen, drukte] = [maakReizigers(navigatie, aantal, zaad), maakDrukte()];
    let bezig = [...mensen];
    let voordringers = 0;
    for (let t = 0; t < 1200 && bezig.length > 0; t += SEC) {
      ververs();
      drukte.zet(mensen);
      const eruit = mensen.some((mens) => mens.lift?.fase === 'uitstappen' && inSchacht(navigatie, mens.plek));
      bezig = bezig.filter((mens) => {
        const eerst = mens.lift?.fase;
        const stand = volgRoute(navigatie, mens, SEC, drukte, [lift]);
        if (eerst === 'wachten' && mens.lift?.fase === 'instappen' && eruit) voordringers++;
        expect(stand).not.toBe('vast');
        return stand === 'onderweg';
      });
      const binnen = mensen.filter(({ plek: waar }) => inSchacht(navigatie, waar));
      expect(binnen.length).toBeLessThanOrEqual(4);
      for (const { plek: waar } of binnen) expect(Math.abs(waar.y - lift.hoogte())).toBeLessThan(0.06);
    }
    expect(bezig).toEqual([]);
    expect(voordringers).toBe(0);
    for (const { plek: waar, naar } of mensen) expect(waar.y).toBeCloseTo(NIVEAUS[naar]!);
  });

  it('wacht naast de deur, niet ervoor, en roept de lift', () => {
    const { lift } = maakProeflift(true);
    const roepen: number[] = [];
    const navigatie = maakNavigatie(delftseLift(() => false));
    const mens = beginRoute(plek(5, 0, 0), navigatie.route(plek(5, 0, 0), plek(-4, 0, -9))!);
    const dicht = { ...lift, open: () => false, roep: (niveau: number) => roepen.push(niveau) };
    for (let t = 0; t < 20; t += SEC) volgRoute(navigatie, mens, SEC, undefined, [dicht]);
    const [voorDeur, hart] = [plek(2, 0, 0), plek(0, 0, 0)];
    expect(Math.hypot(mens.plek.x - voorDeur.x, mens.plek.z - voorDeur.z)).toBeGreaterThan(0.5);
    expect(Math.hypot(mens.plek.x - hart.x, mens.plek.z - hart.z)).toBeLessThan(3.5);
    expect(new Set(roepen)).toEqual(new Set([0]));
    expect(roepen.length).toBeLessThan(25);
  });

  it('komt de lift niet, dan neemt wie dat kan de trap; anders geeft hij het eerlijk op', () => {
    const { lift, ververs } = maakProeflift(true);
    const deel = delftseLift(lift.open);
    // Een trap van boven naar het perron, buiten om de lift heen.
    const helling = (_: number, z: number) => Math.max(-9, Math.min(0, -(z - 20) * 0.6));
    const omweg = [
      vloer('gang', 'hal', [[-6, 5], [6, 5], [6, 20.2], [-6, 20.2]], 0),
      vloer('trap', 'trap', [[-2, 20], [2, 20], [2, 35], [-2, 35]], 0, { hoogte: helling }),
      vloer('onder', 'gang', [[-2, 34.8], [12, 34.8], [12, 38], [-2, 38]], -9),
      vloer('terug', 'gang', [[7, 0], [12, 0], [12, 35], [7, 35]], -9),
      vloer('opzij', 'gang', [[2, 0], [8, 0], [8, 6], [2, 6]], -9),
    ];
    const navigatie = maakNavigatie({ ...deel, vloeren: [...deel.vloeren, ...omweg] });
    const stand = (zonderTrappen: boolean) => {
      const wensen = { zonderTrappen };
      const van = plek(4, 0, 0);
      const metLift = navigatie.route(van, plek(-4, 0, -9), { zonderTrappen: true })!;
      const mens = beginRoute(van, metLift, 1.35, 0, wensen);
      let nu = 'onderweg';
      for (let t = 0; t < 300 && nu === 'onderweg'; t += SEC) {
        ververs();
        nu = volgRoute(navigatie, mens, SEC, undefined, [lift]);
      }
      return nu;
    };
    expect(stand(false)).toBe('klaar');
    expect(stand(true)).toBe('vast');
  });
});
