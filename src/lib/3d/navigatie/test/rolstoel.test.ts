import { describe, expect, it } from 'vitest';
import type { Hindernis, Plaats, Vloer } from '../../wereld/typen';
import { beginRoute, maakNavigatie, maakPoorten, volgRoute } from '../index';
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

  it('gaat over een lage drempel, niet over een hoge', () => {
    const met = (y: number, geschat?: true) => maakNavigatie({
      vloeren: [
        vloer('laag', 'hal', vierkant(-10, -10, 10, 0)),
        vloer('hoog', 'hal', vierkant(-10, 0, 10, 10), y, { geschat }),
      ],
    }).route(VAN, { ...NAAR, y }, STOEL);
    expect(met(0.08)).not.toBeNull();
    expect(met(0.16)).toBeNull();
    // Een stuk waarvan we de hoogte zelf schatten, sluit soms niet precies aan; in het echt is daar geen trede.
    expect(met(0.16, true)).not.toBeNull();
  });

  it('gaat een flauwe helling op, geen steile', () => {
    const met = (steil: number, geschat?: true) => {
      const hoogte = (_: number, z: number) => Math.max(0, Math.min(4, z + 4)) * steil;
      return maakNavigatie({ vloeren: [{ ...plein(hoogte), geschat }] }).route(VAN, { ...NAAR, y: 4 * steil }, STOEL);
    };
    expect(met(1 / 12)).not.toBeNull();
    expect(met(0.2)).toBeNull();
    // Weet de kaart alleen dat er geen treden zijn, dan mag het wel, tot het vast een trap is.
    expect(met(0.2, true)).not.toBeNull();
    expect(met(0.4, true)).toBeNull();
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
