import { describe, expect, test, vi } from 'vitest';
import { maakSpeler } from '../speler';
import { startstand, zoekStartplek } from '../waar/startplekken';
import { BIJ_STATION, maakPlekgeheugen, OP_VLOER, STRAAT_KOMT, TERUG, TERUG_OP_VLOER, UITGECHECKT, zetOpBegin } from './herstel';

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

describe('beginnen op een plek van de kaart', () => {
  const MIDDEN = { lat: 52.00667, lng: 4.35639 };
  function begin(keuze: Parameters<typeof zetOpBegin>[1], { grond, metStraten }: { grond: boolean; metStraten: boolean }) {
    const [{ bouw, speler }, bijBericht] = [opzet(), vi.fn()];
    const station = { midden: MIDDEN, metStraten, grond: () => 0, navigatie: { vloerBij: () => (grond ? {} : null) } };
    zetOpBegin({ ...bouw, station } as unknown as Parameters<typeof zetOpBegin>[0], keuze, bijBericht);
    return { stand: speler.stand(), kijk: bouw.kijker.kijk.hoek, berichten: bijBericht.mock.calls.flat() };
  }
  const markt = startstand(zoekStartplek('DT:Markt')!, MIDDEN)!;

  test('je staat er meteen, en jij en de camera kijken naar het gebouw', () => {
    const { stand, kijk, berichten } = begin({ id: 'DT:Markt' }, { grond: true, metStraten: true });
    expect(stand).toMatchObject(markt);
    expect(kijk).toBe(markt.hoek);
    expect(berichten).toEqual([]);
  });

  test('moet de straat nog komen, dan lees je waarom je nog niet loopt', () => {
    const { stand, berichten } = begin({ id: 'DT:Markt' }, { grond: false, metStraten: true });
    expect(stand).toMatchObject(markt);
    expect(berichten).toEqual([STRAAT_KOMT]);
  });

  test('is er geen grond en komt die ook niet, dan begin je bij het station', () => {
    const { stand, berichten } = begin({ id: 'DT:Markt' }, { grond: false, metStraten: false });
    expect(stand).toMatchObject({ x: 0, z: 0 });
    expect(berichten).toEqual([BIJ_STATION]);
  });

  test('was je ingecheckt, dan hoor je dat je bent uitgecheckt, ook bij een station', () => {
    expect(begin({ id: 'DT', uitgecheckt: true }, { grond: true, metStraten: true }).berichten).toEqual([UITGECHECKT]);
  });
});
