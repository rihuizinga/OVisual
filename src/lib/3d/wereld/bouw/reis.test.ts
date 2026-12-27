import * as THREE from 'three';
import { beforeEach, expect, test, vi } from 'vitest';
import type { Overdracht } from '@/lib/3d/trein/halte/sporen';
import { maakSpeler } from '../speler';
import { werkVolgende } from '../spel/bouwWereld';
import type { Doek } from './doek';
import type { Luisteraars } from './luisteraars';
import type { Spel } from './maakSpel';
import { geenUitgang, maakReis, type Ritmaker } from './reis';
import type { Deelopties } from './stationsdeel';
import { maakVervoer, type Rijdend } from './vervoer';

vi.mock('../spel/bouwWereld', () => ({
  werkVolgende: vi.fn(), zetInBeeld: ({ anker, toneel }: { anker: THREE.Group; toneel: Doek['toneel'] }) => toneel.scene.add(anker),
}));

const VOLGENDE = { code: 'DTCP', naam: 'Delft Campus', spoor: '1' };
const IK = { x: 620, y: -9, z: 3 };

function maakBouw(toneel: Doek['toneel'], naam: string, ingecheckt = false) {
  const treinen = vi.fn();
  const ontvang = vi.fn(() => ({ plaats: { x: -600, y: 1, z: 8 }, draai: 1 }));
  const halte = { ververs: treinen, ontvang, kent: () => true, opruimen: vi.fn() };
  return {
    treinen, toneel, anker: new THREE.Group(), ondergronds: naam === 'Delft', station: { naam, navigatie: {}, wereld: { basis: -10 } },
    halte: maakVervoer(halte as unknown as Parameters<typeof maakVervoer>[0]), klank: { trein: vi.fn(() => vi.fn()) },
    poortgang: { ingecheckt: () => ingecheckt, neemOver: vi.fn() },
    reizigers: { praat: { neemOver: vi.fn(), geefDoor: () => naam } }, ontruim: vi.fn(), opruimen: vi.fn(),
  };
}

function opzet({ uitgang = true, metRit = true } = {}) {
  const toneel = { scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera() } as unknown as Doek['toneel'];
  const speler = maakSpeler({ ...IK, hoek: 0.5 });
  const aarde = { toonGebouwen: vi.fn(), laatLos: vi.fn() };
  const doek = { toneel, speler, aarde, kijker: { gaMee: vi.fn() } };
  const [oud, nieuw] = [maakBouw(toneel, 'Delft', true), maakBouw(toneel, 'Delft Campus')];
  toneel.scene.add(oud.anker);
  const grond = { neem: vi.fn() };
  // eslint-disable-next-line require-yield
  vi.mocked(werkVolgende).mockImplementation(function* klaar() {
    return { bouw: nieuw, grond, uitgang: () => uitgang, kent: () => true, ververs: () => {}, opruimen: () => {} } as never;
  });
  const isEr = vi.fn((...[, , , , klaar]: Parameters<Rijdend['ververs']>) => klaar);
  const rit = { groep: new THREE.Group(), volgende: VOLGENDE, bron: {}, ververs: isEr, stop: vi.fn(), opruimen: vi.fn() };
  const maakRit = vi.fn<Ritmaker>(() => rit as unknown as Rijdend);
  const bijBericht = vi.fn();
  const luister = { bron: { haalStation: async () => ({ code: 'DTCP' }) }, bijBericht } as unknown as Luisteraars;
  const spel = { bouw: oud, acties: { vergeet: vi.fn() }, stapInOfUit: vi.fn() };
  const reis = maakReis(luister, () => spel as unknown as Spel, metRit ? maakRit : undefined);
  reis.begin(doek as unknown as Doek, {} as Deelopties);
  return { reis, doek, oud, nieuw, grond, rit, maakRit, bijBericht, spel };
}

/** Zit in de trein tot het volgende station er staat. */
async function bouwVooruit({ reis }: ReturnType<typeof opzet>) {
  reis.opties.magMee(VOLGENDE);
  await new Promise((klaar) => setTimeout(klaar));
  reis.ververs(0.1, 0);
}

beforeEach(() => vi.restoreAllMocks());

test('je rijdt van Delft naar Delft Campus: zelfde houding, nieuw station, en je bent nog ingecheckt', async () => {
  const alles = opzet();
  const { reis, doek, oud, nieuw, grond, rit, maakRit, spel } = alles;
  expect(reis.opties.magMee(VOLGENDE)).toBe(false);
  await bouwVooruit(alles);
  expect(reis.opties.magMee(VOLGENDE)).toBe(true);
  reis.opties.bijMeerijden({} as Overdracht);
  expect(maakRit.mock.calls[0]![0].ondergronds).toEqual({ van: true, naar: false });
  expect(oud.anker.visible).toBe(false);
  // De gebouwen achter je geven hun geheugen terug, en komen niet stiekem opnieuw binnen.
  expect(doek.aarde.toonGebouwen).toHaveBeenLastCalledWith(false);
  expect(doek.aarde.laatLos).toHaveBeenCalledOnce();
  expect(oud.halte.rit()).toBe(rit);
  // Pas in het volgende beeld: de trein vertrekt terwijl de halte haar treinen langsgaat.
  expect(oud.ontruim).not.toHaveBeenCalled();
  // De treinen van het oude station rijden niet door: anders neemt je eigen trein je nog een keer mee.
  oud.halte.ververs(0.1, 0, IK, IK);
  expect(oud.treinen).not.toHaveBeenCalled();
  expect(reis.ververs(0.1, 0)).toBe(nieuw);
  expect(grond.neem).toHaveBeenCalledOnce();
  expect(doek.speler.stand()).toMatchObject({ x: -600, y: 1, z: 8, hoek: 1.5 });
  expect(doek.kijker.gaMee).toHaveBeenCalledWith(1, 10);
  expect(doek.toneel.scene.children).toEqual([nieuw.anker]);
  expect(nieuw.poortgang.neemOver).toHaveBeenCalledWith(true);
  expect(oud.ontruim).toHaveBeenCalled();
  expect(nieuw.ontruim).not.toHaveBeenCalled();
  expect(oud.opruimen).toHaveBeenCalledOnce();
  expect(oud.klank.trein.mock.results[0]!.value).toHaveBeenCalledOnce();
  // Wie de stopknop van de vorige rit bewaart, bewaart het hele oude station.
  reis.opruimen();
  expect(oud.klank.trein.mock.results[0]!.value).toHaveBeenCalledOnce();
  // Een weg die je in Delft vroeg, mag je hier niet meer laten lopen.
  expect(spel.acties.vergeet).toHaveBeenCalled();
});

test('kun je er niet van het perron af, dan zegt de app dat eerst en wacht de trein nog even', async () => {
  const alles = opzet({ uitgang: false });
  let nu = 1000;
  vi.spyOn(performance, 'now').mockImplementation(() => nu);
  await bouwVooruit(alles);
  expect(alles.reis.opties.magMee(VOLGENDE)).toBe(false);
  expect(alles.bijBericht).toHaveBeenCalledExactlyOnceWith(geenUitgang('Delft Campus'));
  nu += 9000;
  expect(alles.reis.opties.magMee(VOLGENDE)).toBe(true);
  expect(alles.bijBericht).toHaveBeenCalledOnce();
});

test('zolang we niet kunnen meerijden, blijft de trein staan en bouwen we niets voor niets', async () => {
  const alles = opzet({ metRit: false });
  vi.mocked(werkVolgende).mockClear();
  await bouwVooruit(alles);
  expect(alles.reis.opties.magMee(VOLGENDE)).toBe(false);
  expect(werkVolgende).not.toHaveBeenCalled();
});
