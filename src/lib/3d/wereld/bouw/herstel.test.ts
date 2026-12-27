import { expect, test, vi } from 'vitest';
import { maakSpeler } from '../speler';
import { maakPlekgeheugen, OP_VLOER, TERUG, TERUG_OP_VLOER } from './herstel';

/** Een station waarvan het anker 5000 meter naar het westen ligt, zoals na een lange vlucht. */
function opzet() {
  const speler = maakSpeler({ x: 0, y: 0, z: 0, hoek: 0 });
  const staat = { trein: false, lift: false };
  let zoom = 4.6;
  const bouw = {
    gegevens: { code: 'DT' }, speler, bussen: null,
    halte: { binnen: () => staat.trein, rit: () => null },
    ligging: { inStation: ({ x, y, z }: { x: number; y: number; z: number }) => ({ x: x + 5000, y, z }) },
    hier: { inLift: () => (staat.lift ? [] : null) },
    poortgang: { ingecheckt: () => true, neemOver: vi.fn() },
    kijker: { kijk: { hoek: 0, helling: 0 }, zoom: () => zoom, zetZoom: (nieuw: number) => void (zoom = nieuw), richtLicht() {}, las() {} },
  };
  return { bouw: bouw as unknown as Parameters<typeof maakPlekgeheugen>[0], speler, staat, neemOver: bouw.poortgang.neemOver };
}

test('na uitval sta je op dezelfde plek, met dezelfde blik, afstand en incheck', () => {
  const eerst = opzet();
  const geheugen = maakPlekgeheugen(eerst.bouw, null, () => {});
  eerst.speler.verplaats({ x: 12, y: 3, z: -7, hoek: 1 });
  Object.assign(eerst.bouw.kijker.kijk, { hoek: 1.2, helling: 0.3 });
  eerst.bouw.kijker.zetZoom(200);
  const plek = geheugen.plek();
  expect(plek).toMatchObject({ gegevens: { code: 'DT' }, stand: { x: 5012, y: 3, z: -7, hoek: 1 }, verlaten: false });

  const [daarna, bijBericht] = [opzet(), vi.fn()];
  maakPlekgeheugen(daarna.bouw, plek, bijBericht);
  expect(daarna.speler.stand()).toMatchObject({ x: 5012, y: 3, z: -7 });
  expect(daarna.bouw.kijker.kijk).toEqual({ hoek: 1.2, helling: 0.3 });
  expect(daarna.bouw.kijker.zoom()).toBe(200);
  expect(daarna.neemOver).toHaveBeenCalledWith(true);
  expect(bijBericht).toHaveBeenCalledWith(TERUG);
});

test.each(['trein', 'lift'] as const)('zat je in een %s, dan sta je weer op de vloer waar je vandaan kwam', (waarin) => {
  const { bouw, speler, staat } = opzet();
  const geheugen = maakPlekgeheugen(bouw, null, () => {});
  speler.verplaats({ x: 3, y: 0, z: 0, hoek: 0 });
  geheugen.ververs(0.1);
  staat[waarin] = true;
  speler.verplaats({ x: 400, y: 1, z: 0, hoek: 0 });
  geheugen.ververs(1);
  const plek = geheugen.plek();
  expect(plek).toMatchObject({ stand: { x: 5003 }, verlaten: true });
  const bijBericht = vi.fn();
  maakPlekgeheugen(opzet().bouw, plek, bijBericht);
  expect(bijBericht).toHaveBeenCalledWith(TERUG_OP_VLOER);
  // Ging je er zelf uit, dan viel er niets weg; je leest alleen waarom je ergens anders staat.
  bijBericht.mockClear();
  maakPlekgeheugen(opzet().bouw, { ...plek, zelfWeg: true }, bijBericht);
  expect(bijBericht).toHaveBeenCalledWith(OP_VLOER);
  bijBericht.mockClear();
  maakPlekgeheugen(opzet().bouw, { ...plek, verlaten: false, zelfWeg: true }, bijBericht);
  expect(bijBericht).not.toHaveBeenCalled();
});
