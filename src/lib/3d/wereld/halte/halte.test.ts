import * as THREE from 'three';
import { expect, test, vi } from 'vitest';
import type { Haltetrein } from '@/lib/3d/trein/halte/haltetrein';
import { maakTreinen } from '@/lib/3d/trein/halte/maakTreinen';
import { PERRON_HOOGTE as PERRON_Y } from '@/lib/3d/trein/loopvlakken';
import type { Vertrek } from '@/services/ov/types';
import type { Plaats } from '../typen';
import { deurenDicht, geenSpoor, inTrein, kanNietMee, meeNaar, teLaat, uitgestapt, uitstappenIn, wachtOp } from './berichten';
import { maakHalte } from './halte';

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
  const stand = { rit: '1', fase: 'staat', nog: 60, mee: null, overtijd: false,
    spoor: '2', naam: 'Sprinter naar Dordrecht', instappen: true, ikBinnen: false, conducteur: null, trein };
  return stand as unknown as Haltetrein;
}

function opzet(meer: { dicht?: string } = {}) {
  const [stand, bijBericht] = [maakTrein(), vi.fn()];
  vi.mocked(maakTreinen).mockReturnValue({
    groep: new THREE.Group(), treinen: () => [stand], mijn: () => (stand.ikBinnen ? stand : null), ververs: () => [],
    ruimte: { dicht: () => false }, opruimen: () => {}, zetVertrekken: () => {},
  } as unknown as ReturnType<typeof maakTreinen>);
  const navigatie = { vloerBij: () => null, route: (_: Plaats, naar: Plaats) => [naar] };
  const loop = vi.fn();
  const plekken = [{ soort: 'wachtplek', sporen: ['4'], x: 9, y: 0.8, z: 30, hoek: 0 }];
  const alles = { station: { plekken }, bijBericht, bijMeerijden: vi.fn(), navigatie, loop, ...meer };
  const halte = maakHalte(alles as unknown as Parameters<typeof maakHalte>[0]);
  const ververs = (ik: Plaats) => halte.ververs(0.1, 0, ik, ik);
  return { halte, stand, bijBericht, ververs, loop };
}

test('na het in- en uitstappen hoor je één keer waar je bent, en dat meerijden niet kan', () => {
  const { stand, bijBericht, ververs } = opzet();
  ververs(PERRON);
  expect(bijBericht).not.toHaveBeenCalled();
  stand.ikBinnen = true;
  ververs(PERRON);
  ververs(PERRON);
  expect(bijBericht).toHaveBeenCalledExactlyOnceWith(kanNietMee('Sprinter naar Dordrecht'));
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

test('koos je een trein, dan stap je in zodra je deur open is, tenzij je wegloopt', () => {
  const { halte, stand, ververs, loop } = opzet();
  const deur = stand.trein.deurstaten()[0]!;
  const zet = (open: number) => Object.assign(stand.trein, { deurstaten: () => [{ ...deur, stand: open, beweging: 'stil' }] });
  zet(0);
  const [trein] = halte.bestemmingen(PERRON, () => {})[0]!.bestemmingen;
  const [bijDeur] = trein!.plekken;
  trein!.na!();
  ververs(bijDeur!);
  expect(loop).not.toHaveBeenCalled();
  zet(1);
  ververs(bijDeur!);
  ververs(bijDeur!);
  expect(loop).toHaveBeenCalledOnce();
  expect(loop.mock.lastCall![0]).toMatchObject({ x: 52, z: 0.5 });
  trein!.na!();
  ververs({ ...bijDeur!, x: 60 });
  ververs(bijDeur!);
  expect(loop).toHaveBeenCalledOnce();
});

test('is je trein weg als je bij de deur komt, dan hoor je dat één keer', () => {
  const { halte, stand, ververs, loop, bijBericht } = opzet();
  const [trein] = halte.bestemmingen(PERRON, () => {})[0]!.bestemmingen;
  Object.assign(stand, { fase: 'weg', instappen: false });
  trein!.na!();
  ververs(trein!.plekken[0]!);
  ververs(trein!.plekken[0]!);
  expect(loop).not.toHaveBeenCalled();
  expect(bijBericht).toHaveBeenCalledExactlyOnceWith(teLaat('Sprinter naar Dordrecht'));
});

test('haal je de trein niet meer, dan staat de volgende in de lijst', () => {
  const { halte, stand } = opzet();
  const straks = { rit: '2', naam: 'Intercity', bestemming: 'Breda', spoor: '4', vervalt: false, verwacht: '1970-01-01T00:12:30Z' };
  halte.zetVertrekken([{ ...straks, rit: '1', verwacht: '1970-01-01T00:01:10Z' }, straks] as unknown as Vertrek[]);
  const namen = () => halte.bestemmingen(PERRON, () => {}).flatMap(({ bestemmingen }) => bestemmingen.map(({ naam }) => naam));
  expect(namen()).toEqual(['Sprinter naar Dordrecht']);
  stand.nog = 18;
  expect(namen()).toEqual(['Intercity naar Breda, over 12 min']);
});

test('een trein die net stilstaat met de deuren nog dicht, staat al in de lijst', () => {
  const { halte, stand } = opzet();
  const open = stand.trein.deurstaten()[0]!;
  const zet = (nieuw: object) => Object.assign(stand.trein, { deurstaten: () => [{ ...open, ...nieuw }] });
  zet({ stand: 0, beweging: 'stil' });
  expect(halte.bestemmingen(PERRON, () => {})[0]!.bestemmingen).toHaveLength(1);
  zet({ stand: 0.6, beweging: 'sluit' });
  expect(halte.bestemmingen(PERRON, () => {})).toEqual([]);
});

test('op het perron kies je een trein, en erin een zitplaats of het perron', () => {
  const { halte, stand } = opzet();
  const gaZitten = vi.fn();
  const namen = (ik: Plaats) => halte.bestemmingen(ik, gaZitten).flatMap(({ bestemmingen }) => bestemmingen.map(({ naam }) => naam));
  expect(namen(PERRON)).toEqual(['Sprinter naar Dordrecht']);
  stand.instappen = false;
  expect(namen(PERRON)).toEqual([]);
  stand.ikBinnen = true;
  expect(namen({ x: 58, y: 1, z: 0 })).toEqual(['Vrije zitplaats', 'Perron']);
  expect(halte.bijStoel({ x: 58, y: 1, z: 0 })).toMatchObject({ x: 60, z: 0 });
});

test('je hoort waar de trein heen gaat, en waarom hij nog wacht', () => {
  const { stand, bijBericht, ververs } = opzet();
  const volgende = { code: 'GV', naam: 'Den Haag HS', spoor: '4' };
  const zeg = (nieuw: Partial<Haltetrein>) => {
    Object.assign(stand, nieuw);
    ververs(PERRON);
    return bijBericht.mock.lastCall?.[0];
  };
  expect(zeg({ ikBinnen: true, mee: { kan: 'zoekt', volgende: null } })).toBeUndefined();
  expect(zeg({ mee: { kan: 'zoekt', volgende }, overtijd: true })).toBe(wachtOp('Den Haag HS'));
  // Kun je mee, dan hangt er niets voor de schermen in de trein. Wie niet kijkt maar luistert, hoort het wel.
  zeg({ mee: { kan: 'ja', volgende } });
  expect(bijBericht).toHaveBeenCalledTimes(1);
  expect(meeNaar(stand)).toEqual(volgende);
  // Er staat wel een station, maar zonder zijn spoor: dan zeggen we niet dat hij zo vertrekt.
  expect(zeg({ mee: { kan: 'nee', volgende } })).toBe(geenSpoor('Sprinter naar Dordrecht', 'Den Haag HS'));
  expect(inTrein(false, 'Den Haag HS')).toBe('Je staat in de trein. De volgende halte is Den Haag HS.');
});

test('wie met de trein vertrekt, hoort niet dat die is uitgestapt', () => {
  const { stand, bijBericht, ververs } = opzet();
  stand.ikBinnen = true;
  ververs(PERRON);
  vi.mocked(maakTreinen).mock.lastCall![0].bijMeerijden!({} as never);
  stand.ikBinnen = false;
  ververs(PERRON);
  expect(bijBericht).toHaveBeenCalledTimes(1);
});

test('van je stoel loop je in één keer naar het perron, zolang je trein stilstaat met open deuren', () => {
  const { halte, stand, ververs, loop } = opzet();
  ververs(PERRON);
  expect(halte.uitstappen()).toBeNull();
  stand.ikBinnen = true;
  const stoel = { x: 60, y: 1, z: 0 };
  ververs(stoel);
  halte.uitstappen()!();
  expect(loop).toHaveBeenCalledOnce();
  expect(loop.mock.lastCall![0]).toMatchObject({ x: 52, y: PERRON_Y, z: 2.32 });
  stand.fase = 'komt';
  expect(halte.uitstappen()).toBeNull();
});

test('gaan de deuren dicht terwijl je meerijdt, dan hoor je waar je er weer uit kunt', () => {
  const { halte, stand, bijBericht, ververs } = opzet();
  Object.assign(stand, { ikBinnen: true, nog: 40, mee: { kan: 'ja', volgende: { naam: 'Schiedam Centrum' } } });
  const ik = { x: 60, y: 1, z: 0 };
  ververs(ik);
  expect(bijBericht).not.toHaveBeenCalled();
  const groep = () => halte.bestemmingen(ik, () => {})[0]!;
  expect(groep().bestemmingen.map(({ naam }) => naam)).toEqual(['Vrije zitplaats', 'Perron']);
  expect(groep().uitleg).toBeUndefined();
  expect(halte.uitstappen()).not.toBeNull();
  // De deur is nog open, maar die haal je niet meer: dan hebben we het ook niet over uitstappen op dit perron.
  stand.nog = 13;
  expect(halte.uitstappen()).toBeNull();
  stand.nog = 9;
  Object.assign(stand.trein, { deurstaten: () => [] });
  ververs(ik);
  ververs(ik);
  expect(bijBericht).toHaveBeenCalledExactlyOnceWith(deurenDicht('Schiedam Centrum'));
  expect(groep()).toMatchObject({ uitleg: uitstappenIn('Schiedam Centrum'), bestemmingen: [{ naam: 'Vrije zitplaats' }] });
});

test('kun je nog niet met de trein mee, dan zie je hem wel staan, met de reden erbij', () => {
  const { halte } = opzet({ dicht: 'Binnenkort' });
  expect(halte.bestemmingen(PERRON, () => {})).toMatchObject([{ uitleg: 'Binnenkort', bestemmingen: [{ wacht: true, plekken: [] }] }]);
});
