import { describe, expect, it, test } from 'vitest';
import type { Hindernis, Plaats, Vloer } from '../../wereld/typen';
import { beginRoute, maakNavigatie, maakPoorten, rolstoelobstakel, rolstoelzekerheid, volgRoute } from '../index';
import { vierkant, vloer } from './hulp';

const VAN: Plaats = { x: 0, y: 0, z: -6 };
const NAAR: Plaats = { x: 0, y: 0, z: 6 };
const STOEL = { rolstoel: true } as const;
const plein = (hoogte: Vloer['hoogte'] = () => 0) => vloer('plein', 'hal', vierkant(-10, -10, 10, 10), 0, { hoogte });
/** Een muur dwars over het plein, met een opening van `breed` meter rond x = `midden`. */
const muur = (midden: number, breed: number): Hindernis[] => [[-10, midden - breed / 2], [midden + breed / 2, 10]]
  .map(([x1, x2]) => ({ vlak: vierkant(x1!, -0.1, x2!, 0.1), van: 0, tot: 3 }));

describe('een rolstoel', () => {
  it('rijdt door een opening van 95 centimeter, niet door een van 80', () => {
    const door = (midden: number, breed: number, wensen: object) =>
      maakNavigatie({ vloeren: [plein()], hindernissen: muur(midden, breed) }).route(VAN, NAAR, wensen) !== null;
    expect(door(0, 0.8, {})).toBe(true);
    // Niet alleen als het midden toevallig goed op het raster valt.
    for (let midden = 0; midden < 1; midden += 0.07) {
      expect([midden, door(midden, 0.95, STOEL), door(midden, 0.8, STOEL)]).toEqual([midden, true, false]);
    }
  });

  it('past met de stoel zelf door een gang waarvan we de breedte schatten', () => {
    const door = (breed: number) =>
      maakNavigatie({ vloeren: [{ ...plein(), geschat: true }], hindernissen: muur(0, breed) }).route(VAN, NAAR, STOEL) !== null;
    expect([door(0.8), door(0.55)]).toEqual([true, false]);
  });

  it('kiest de brede omweg boven een smalle doorgang', () => {
    const [links, rechts] = [muur(0, 0.8), muur(7, 1.2)];
    const samen = [links[0]!, { ...links[1]!, vlak: vierkant(0.4, -0.1, 6.4, 0.1) }, rechts[1]!];
    const navigatie = maakNavigatie({ vloeren: [plein()], hindernissen: samen });
    const verst = (wensen: object) => Math.max(...navigatie.route(VAN, NAAR, wensen)!.map(({ x }) => x));
    expect(verst({})).toBeLessThan(1);
    expect(verst(STOEL)).toBeGreaterThan(6);
  });

  it('gaat over een drempel van 2 centimeter, niet over een stoeprand', () => {
    const met = (y: number, geschat?: true) => maakNavigatie({
      vloeren: [
        vloer('laag', 'hal', vierkant(-10, -10, 10, 0)),
        vloer('hoog', 'hal', vierkant(-10, 0, 10, 10), y, { geschat }),
      ],
    }).route(VAN, { ...NAAR, y }, STOEL);
    expect(met(0.02)).not.toBeNull();
    expect(met(0.08)).toBeNull();
    // Een stuk waarvan we de hoogte zelf schatten, sluit soms niet precies aan; in het echt is daar geen trede.
    expect(met(0.16, true)).not.toBeNull();
  });

  it('neemt de verlaging verderop, ook als de dichtstbijzijnde verlaging achter een smalle doorgang ligt', () => {
    const stoep = (x: number, breed: number) => vloer(`stoep-${x}`, 'straat', vierkant(x, -1, x + breed, 1), 0.02);
    const navigatie = maakNavigatie({
      vloeren: [
        vloer('laag', 'hal', vierkant(-30, -10, 30, -1)), vloer('hoog', 'hal', vierkant(-30, 1, 30, 10), 0.04), stoep(1, 2), stoep(24, 2),
        vloer('rand', 'straat', vierkant(3, -1, 24, 1), 0.12),
      ],
      // Vlak voor de eerste verlaging laat een hek maar 80 centimeter over.
      hindernissen: [[-1, 1.6], [2.4, 5]].map(([x1, x2]) => ({ vlak: vierkant(x1!, -2.1, x2!, -1.9), van: 0, tot: 3 }))
        .concat([-1, 5].map((x) => ({ vlak: vierkant(x - 0.1, -2.1, x + 0.1, -0.9), van: 0, tot: 3 }))),
    });
    const verst = (wensen: object) => Math.max(...navigatie.route(VAN, { ...NAAR, y: 0.04 }, wensen)!.map(({ x }) => x));
    expect(verst({})).toBeLessThan(4);
    expect(verst(STOEL)).toBeGreaterThan(23);
  });

  it('gaat een flauwe helling op, geen steile', () => {
    const met = (steil: number, geschat?: true, lang = 4) => {
      const hoogte = (_: number, z: number) => Math.max(0, Math.min(lang, z + 4)) * steil;
      return maakNavigatie({ vloeren: [{ ...plein(hoogte), geschat }] }).route(VAN, { ...NAAR, y: lang * steil }, STOEL);
    };
    // Tot 25 centimeter omhoog mag 1 op 12, tot een halve meter 1 op 16, en hoger 1 op 20.
    expect([met(1 / 12, undefined, 3), met(1 / 16, undefined, 8), met(1 / 20, undefined, 9)]).not.toContain(null);
    expect([met(1 / 9, undefined, 2), met(1 / 12, undefined, 4), met(1 / 16, undefined, 9)]).toEqual([null, null, null]);
    // Weet de kaart alleen dat er geen treden zijn, dan mag het wel, tot het vast een trap is.
    expect(met(0.2, true)).not.toBeNull();
    expect(met(0.4, true)).toBeNull();
  });

  it('zegt erbij waar we de helling schatten', () => {
    const helling = (geschat?: true) => maakNavigatie({ vloeren: [
      vloer('laag', 'hal', vierkant(-4, -10, 4, -4)),
      vloer('helling', 'gang', vierkant(-4, -4, 4, 4), 0, { hoogte: (_, z) => (z + 4) / 20, geschat }),
      vloer('hoog', 'hal', vierkant(-4, 4, 4, 10), 0.4),
    ] });
    const zekerheid = (geschat?: true) => {
      const navigatie = helling(geschat);
      return rolstoelzekerheid(navigatie, navigatie.route(VAN, { ...NAAR, y: 0.4 }, STOEL)!);
    };
    expect(zekerheid()).toEqual({ zeker: true, geschat: [] });
    const { zeker, geschat } = zekerheid(true);
    expect([zeker, geschat.length]).toEqual([false, 1]);
    expect(geschat[0]!.map(({ z }) => Math.round(z / 4))).toEqual([-1, 1]);
  });

  it('weet snel dat je op een stoep zonder verlaging niet kunt komen', () => {
    const stoep = vloer('stoep', 'straat', vierkant(20, 20, 24, 24), 0.08);
    let bekeken = 0;
    const straat = vloer('straat', 'straat', vierkant(-60, -60, 60, 60), 0, { gaten: [stoep.vlak], hoogte: () => (bekeken++, 0) });
    const navigatie = maakNavigatie({ vloeren: [straat, stoep] });
    const kost = (naar: Plaats) => {
      bekeken = 0;
      return [navigatie.route(VAN, naar, STOEL) !== null, bekeken] as const;
    };
    const [opStoep, eiland] = kost({ x: 22, y: 0.08, z: 22 });
    const [verder, weg] = kost({ x: 50, y: 0, z: 50 });
    expect([opStoep, verder]).toEqual([false, true]);
    // Zonder eerst de hele straat af te zoeken: het kost veel minder dan een weg over straat.
    expect(eiland).toBeLessThan(weg / 5);
  });

  it('kan ook weg van een krappe plek', () => {
    const hoekje: Hindernis[] = [-0.4, 0.4].map((x) => ({ vlak: vierkant(x - 0.02, -7, x + 0.02, -5.4), van: 0, tot: 1 }));
    expect(maakNavigatie({ vloeren: [plein()], hindernissen: hoekje }).route(VAN, NAAR, STOEL)).not.toBeNull();
  });

  it('neemt het brede poortje, ook als het smalle ernaast rustiger is', () => {
    const poort = (id: string, x: number, breed: number) =>
      vloer(id, 'deur', vierkant(x - breed / 2, -1.1, x + breed / 2, 1.1), 0,
        { open: () => id === gebruikt, poort: { richting: [0, 1], beide: true } });
    let gebruikt = '';
    const vloeren = [
      vloer('voor', 'hal', vierkant(-10, -10, 10, -1)), vloer('achter', 'hal', vierkant(-10, 1, 10, 10)),
      poort('smal', 0, 0.8), poort('breed', 1.2, 1.1),
    ];
    const navigatie = maakNavigatie({ vloeren });
    const poorten = maakPoorten(vloeren, ({ id }) => void (gebruikt = id));
    const wensen = { ...STOEL, metKaart: true };
    const loper = beginRoute(VAN, navigatie.route(VAN, NAAR, wensen)!, 1, 0, wensen);
    let stand = 'onderweg';
    for (let t = 0; t < 60 && stand === 'onderweg'; t += 0.05) stand = volgRoute(navigatie, loper, 0.05, undefined, undefined, poorten);
    expect([stand, gebruikt]).toEqual(['klaar', 'breed']);
  });
});

test('zegt wat een rolstoel op de kortste weg tegenhoudt', () => {
  const wat = (vloeren: Vloer[], y: number, hindernissen: Hindernis[] = []) => {
    const navigatie = maakNavigatie({ vloeren, hindernissen });
    const naar = { ...NAAR, y };
    expect(navigatie.route(VAN, naar, STOEL)).toBeNull();
    return rolstoelobstakel(navigatie, VAN, navigatie.route(VAN, naar)!);
  };
  const stoep = [vloer('laag', 'hal', vierkant(-10, -10, 10, 0)), vloer('hoog', 'hal', vierkant(-10, 0, 10, 10), 0.08)];
  expect(wat(stoep, 0.08)).toBe('rand');
  expect(wat([plein((_, z) => Math.max(0, Math.min(8, z + 4)) / 8)], 1)).toBe('steil');
  expect(wat([plein()], 0, muur(0, 0.8))).toBeNull();
});
