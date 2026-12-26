import * as THREE from 'three';
import { expect, test, vi } from 'vitest';
import type { Haltetrein } from '@/lib/3d/trein/halte/haltetrein';
import { maakTreinen } from '@/lib/3d/trein/halte/maakTreinen';
import type { Plaats } from '../typen';
import { ingestapt, maakHalte, uitgestapt } from './halte';

vi.mock('@/lib/3d/trein/halte/maakTreinen', () => ({ maakTreinen: vi.fn() }));

const PERRON = { x: 50, y: 0.8, z: 4 };

/** Een trein van 100 meter langs de x-as, met de deur aan de kant van het perron open. */
function maakTrein() {
  const naarWereld = ({ langs, opzij, hoogte }: { langs: number; opzij: number; hoogte: number }) => ({ x: langs, y: hoogte, z: opzij });
  const trein = {
    lengte: 100, kant: 1, naarWereld, hoekInWereld: () => 0,
    naarTrein: ({ x, y, z }: Plaats) => ({ langs: x, opzij: z, hoogte: y }),
    zitplekken: [40, 60].map((x) => ({ id: `stoel-${x}`, x, y: 1, z: 0.8, hoek: 0, gang: { x, y: 1, z: 0 } })),
    deurstaten: () => [{ id: 'deur', groep: 'gewoon', stand: 1, beweging: 'open', plaats: { x: 52, y: 0.8, z: 1.4 } }],
  };
  const stand = { rit: '1', spoor: '2', naam: 'Sprinter naar Dordrecht', instappen: true, ikBinnen: false, conducteur: null, trein };
  return stand as unknown as Haltetrein;
}

function opzet() {
  const [stand, bijBericht] = [maakTrein(), vi.fn()];
  vi.mocked(maakTreinen).mockReturnValue({
    groep: new THREE.Group(), treinen: () => [stand], mijn: () => (stand.ikBinnen ? stand : null), ververs: () => [],
    ruimte: { dicht: () => false }, opruimen: () => {},
  } as unknown as ReturnType<typeof maakTreinen>);
  const halte = maakHalte({ bijBericht } as unknown as Parameters<typeof maakHalte>[0]);
  const ververs = (ik: Plaats) => halte.ververs(0.1, 0, ik, ik);
  return { halte, stand, bijBericht, ververs };
}

test('na het in- en uitstappen hoor je één keer waar je bent, en dat meerijden nog niet kan', () => {
  const { stand, bijBericht, ververs } = opzet();
  ververs(PERRON);
  expect(bijBericht).not.toHaveBeenCalled();
  stand.ikBinnen = true;
  ververs(PERRON);
  ververs(PERRON);
  expect(bijBericht).toHaveBeenCalledExactlyOnceWith(ingestapt('Sprinter naar Dordrecht'));
  stand.ikBinnen = false;
  ververs(PERRON);
  ververs(PERRON);
  expect(bijBericht).toHaveBeenCalledTimes(2);
  expect(bijBericht).toHaveBeenLastCalledWith(uitgestapt('2'));
  stand.ikBinnen = true;
  ververs(PERRON);
  stand.ikBinnen = false;
  ververs({ ...PERRON, y: 34 });
  expect(bijBericht).toHaveBeenCalledTimes(3);
});

test('de camera kijkt niet door een trein heen waar je naast staat', () => {
  const { halte, ververs } = opzet();
  ververs({ ...PERRON, x: 300 });
  expect(halte.dicht(50, 2, 0)).toBe(false);
  ververs(PERRON);
  expect(halte.dicht(50, 2, 0)).toBe(true);
  expect(halte.dicht(50, 2, 3)).toBe(false);
});

test('op het perron kies je een trein, en erin een zitplaats of het perron', () => {
  const { halte, stand } = opzet();
  const gaZitten = vi.fn();
  const namen = (ik: Plaats) => halte.bestemmingen(ik, gaZitten).flatMap(({ bestemmingen }) => bestemmingen.map(({ naam }) => naam));
  expect(namen(PERRON)).toEqual(['Sprinter naar Dordrecht']);
  stand.instappen = false;
  expect(namen(PERRON)).toEqual([]);
  stand.ikBinnen = true;
  expect(namen({ x: 58, y: 1, z: 0 })).toEqual(['Zitplaats', 'Perron']);
  expect(halte.bijStoel({ x: 58, y: 1, z: 0 })).toMatchObject({ x: 60, z: 0 });
});
