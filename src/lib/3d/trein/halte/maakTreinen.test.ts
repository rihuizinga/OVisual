import * as THREE from 'three';
import { beforeEach, expect, test, vi } from 'vitest';
import type { Etappe, Plattegrond, TreinOpPerron, Vertrek } from '@/services/ov/types';
import type { Plaats } from '../../wereld/typen';
import { DOORLOOP, maakDeurdienst } from '../deurdienst';
import type { Treinwereld } from '../treinwereld';
import { laadTreinwereld } from '../voorwerk';
import type { Haltegebeurtenis } from './haltegeluid';
import { maakTreinen } from './maakTreinen';
import type { TreinPlek } from '../vorm/spoorbocht';
import type { Overdracht, Treinopzet } from './sporen';

// De tunnel tekent op een canvas, en dat is er hier niet.
vi.mock('../meerijden/uitrit', () => ({ maakVertrekbeeld: () => ({ weg: () => null, stap: () => {} }) }));

vi.mock('../voorwerk', () => ({ laadTreinwereld: vi.fn() }));

const LENGTE = 100;
const START = Date.parse('2026-12-26T12:00:00Z');
/** Spoor 1 ligt op z = 0 en loopt van west naar oost, met het perron aan de zuidkant. */
const station = {
  basis: -10,
  sporen: [[[-400, 0], [400, 0]] as [number, number][]],
  perrons: [{ id: 'p', sporen: ['1'], y: -9, vlak: [[-150, 1.6], [150, 1.6], [150, 9], [-150, 9]] as [number, number][] }],
};
const plattegrond = {
  station: { lat: 52, lng: 4 }, nummers: [{ soort: 'trein', nummer: '1', plek: { lat: 52, lng: 4 } }],
} as unknown as Plattegrond;
const PERRON = { x: 0, y: -9, z: 4 };

/** Genoeg trein voor de halte: twee gewone deuren en een van de conducteur, langs de x-as. */
function nepTrein(naam: string) {
  let [neus, richting, kant] = [0, 1, null as 1 | -1 | null];
  const dienst = maakDeurdienst({
    aantal: 3, eigen: 1, deuren: Array.from({ length: 3 }, () => new THREE.Vector2()), perron: new THREE.Vector2(),
    lampen: { zet: () => {} },
  } as unknown as Parameters<typeof maakDeurdienst>[0], () => false, () => kant);
  const wereld = ({ langs, opzij, hoogte }: { langs: number; opzij: number; hoogte: number }) =>
    ({ x: neus - langs * richting, y: hoogte - 10, z: -opzij * richting });
  const plek = { ...PERRON, hoek: 0 };
  return {
    groep: new THREE.Group(), lengte: LENGTE, deuren: dienst, vloeren: [{ id: naam }], hindernissen: [], bedienbaar: [], zitplekken: [],
    get kant() { return kant; },
    get conducteursdeur() { return { deur: 1, binnen: plek, deuropening: plek, perron: plek }; },
    zetKant: (nieuw: 1 | -1 | null) => void (kant = nieuw),
    zetOp(plekOp: (langs: number) => { x: number; dx: number }, langs: number) {
      const { x, dx } = plekOp(langs);
      [neus, richting] = [x, Math.sign(dx)];
    },
    zetRichting: () => {}, zetBasis: () => {}, hoekInWereld: () => 0, naarWereld: wereld,
    naarTrein: ({ x, y, z }: Plaats) => ({ langs: (neus - x) * richting, opzij: -z * richting, hoogte: y + 10 }),
    vrijBinnen: ({ opzij, hoogte }: TreinPlek) => Math.abs(opzij) < 1.3 && hoogte < 3,
    deurstaten: () => [20, 50, 80].map((langs, i) => ({
      id: `${naam}-deur-${i}`, groep: i === 1 ? 'eigen' : 'gewoon',
      plaats: wereld({ langs, opzij: kant! * 1.42, hoogte: 0.8 }), ...dienst.bij(i),
    })),
    volgVertrek: (nog: number) => dienst.volg(nog), ververs: (sec: number) => dienst.stap(sec), beweegt: () => false, opruimen: vi.fn(),
    zetScherm: vi.fn(),
  } as unknown as Treinwereld;
}

const vertrek = (rit: string, straks: number) => ({
  rit, naam: 'Sprinter', bestemming: 'Dordrecht', spoor: '1', vervalt: false, richting: { lat: 52, lng: 4.2 },
  verwacht: new Date(START + straks * 1000).toISOString(),
}) as Vertrek;

/** Een rechte lijn naar het oosten: van station een naar twee, 5 kilometer verder op spoor 7. */
const PER_GRAAD = 111_320 * Math.cos((52 * Math.PI) / 180);
const stop = (halteId: string, spoor: string | null, straks: number) =>
  ({ halteId, halte: halteId, spoor, gepland: '', verwacht: new Date(START + straks * 1000).toISOString() });
const rit = (spoor: string | null) => ({
  etappe: vi.fn(async () => ({
    ritnummer: 'een', vervoerder: 'NS', vertrek: stop('A', '1', 130), tussenstops: [], aankomst: stop('B', spoor, 400),
  }) as unknown as Etappe),
  lijn: vi.fn(async () => ({ punten: [0, 5000, 5600].map((x): [number, number] => [52, 4 + x / PER_GRAAD]), stops: [0, 1] })),
});

function maakWereld(meer: Pick<Treinopzet, 'rit' | 'magMee' | 'bijMeerijden' | 'dicht'> = {}) {
  const vloeren: string[] = [];
  const voegToe = vi.fn(({ vloeren: [vloer] }: { vloeren: readonly { id: string }[] }) => {
    vloeren.push(vloer!.id);
    return () => void vloeren.splice(vloeren.indexOf(vloer!.id), 1);
  });
  const [haalTrein, loop] = [vi.fn(async () => ({ delen: [{ type: 'SNG' }] }) as TreinOpPerron), vi.fn()];
  const treinen = maakTreinen({ station, plattegrond, navigatie: { voegToe } as never, haalTrein, loop, ...meer });
  const gehoord: [Haltegebeurtenis, number][] = [];
  let sec = 0;
  treinen.bijGebeurtenis((wat) => gehoord.push([wat, sec]));
  return {
    treinen, vloeren, voegToe, haalTrein, loop, gehoord,
    async tot(eind: number, ik = PERRON, kijk = () => {}) {
      for (; sec < eind; sec = Math.round((sec + 0.1) * 10) / 10) {
        treinen.ververs(0.1, START + sec * 1000, ik, { oog: ik, mensen: [] });
        kijk();
        if (Math.round(sec * 10) % 10 === 0) await Promise.resolve().then(() => {}).then(() => {}).then(() => {});
      }
    },
  };
}

beforeEach(() => void vi.mocked(laadTreinwereld).mockImplementation(async (_, opzet) => nepTrein(opzet!.naam!)));

test('een trein rolt binnen, opent aan de perronkant, fluit en vertrekt op tijd; de volgende wacht op het spoor', async () => {
  const { treinen, vloeren, voegToe, haalTrein, gehoord, tot } = maakWereld();
  treinen.zetVertrekken([vertrek('een', 130), vertrek('twee', 150)]);
  await tot(40);
  expect(treinen.treinen()).toMatchObject([{ rit: 'een', fase: 'komt', naam: 'Sprinter naar Dordrecht', familie: 'sng' }]);
  expect(vloeren).toEqual([]);
  await tot(70);
  const [trein] = treinen.treinen();
  expect(trein!.fase).toBe('staat');
  expect(trein!.kop().x).toBeGreaterThan(trein!.staart().x);
  // Rijrichting oost, perron in het zuiden: rechts van de trein.
  expect(trein!.trein.naarWereld({ langs: 50, opzij: trein!.trein.kant!, hoogte: 0 }).z).toBeGreaterThan(0);
  expect(vloeren).toEqual(['trein-een']);
  await tot(140, PERRON, () => expect(treinen.treinen().filter(({ spoor }) => spoor === '1').length).toBeLessThanOrEqual(1));
  expect(vloeren).toEqual([]);
  expect(voegToe).toHaveBeenCalledTimes(1);
  expect(haalTrein).toHaveBeenCalledTimes(1);
  expect(treinen.treinen()[0]!.fase).toBe('weg');
  expect(gehoord.filter(([wat]) => wat === 'fluitje')).toHaveLength(1);
  expect(gehoord.find(([wat]) => wat === 'fluitje')![1]).toBeCloseTo(115, 0);
  expect(gehoord.filter(([wat]) => wat === 'deurOpen')).toHaveLength(3);
  expect(gehoord.filter(([wat]) => wat === 'deurDicht')).toHaveLength(3);
});

test('je stapt in bij de dichtstbijzijnde deur, de trein wacht op je, en uitstappen kan altijd', async () => {
  const { treinen, vloeren, loop, tot } = maakWereld();
  treinen.zetVertrekken([vertrek('een', 130)]);
  await tot(75);
  const { trein } = treinen.treinen()[0]!;
  const buiten = trein.naarWereld({ langs: 20, opzij: trein.kant! * 2.5, hoogte: 1 });
  const binnen = trein.naarWereld({ langs: 20, opzij: trein.kant! * 0.4, hoogte: 1 });
  await tot(76, buiten);
  const [erin] = treinen.bedienbaar();
  expect([erin!.naam, erin!.handelingen()[0]!.naam]).toEqual(['Sprinter naar Dordrecht', 'Instappen']);
  erin!.handelingen()[0]!.doe();
  expect(trein.naarTrein(loop.mock.calls[0]![0])).toMatchObject({ langs: 20 });
  expect(treinen.mijn()).toBeNull();
  await tot(400, binnen);
  expect(treinen.mijn()).toMatchObject({ rit: 'een', fase: 'staat' });
  expect(trein.deuren.bij(0).stand).toBeGreaterThanOrEqual(DOORLOOP);
  expect(vloeren).toEqual(['trein-een']);
  expect(treinen.ruimte.dicht(binnen.x, binnen.y + 1.5, binnen.z)).toBe(false);
  expect(treinen.ruimte.dicht(binnen.x, binnen.y + 2.5, binnen.z)).toBe(true);
  expect(treinen.ruimte.dicht(buiten.x, buiten.y + 1.5, buiten.z)).toBe(true);
  expect(treinen.bedienbaar()[0]!.handelingen()[0]!.naam).toBe('Uitstappen');
  await tot(440, buiten);
  expect(treinen.treinen()[0]!.fase).toBe('weg');
});

/** Zet de speler in de trein en laat hem meebewegen; geeft terug waar hij uitkomt. */
function reisMee({ treinen }: ReturnType<typeof maakWereld>, van: number, tot: number, ik: Plaats): Plaats {
  for (let sec = van; sec < tot; sec += 0.1) {
    for (const { plaats } of treinen.ververs(0.1, START + sec * 1000, ik, { oog: ik, mensen: [] })) ik = plaats;
  }
  return ik;
}

test('kent hij het volgende station, dan neemt de trein je mee, geeft hij zich door en rolt hij daar binnen', async () => {
  const doorgegeven: Overdracht[] = [];
  const magMee = vi.fn(() => true);
  const wereld = maakWereld({ rit: rit('1'), magMee, bijMeerijden: (overdracht) => doorgegeven.push(overdracht) });
  const { treinen, tot, vloeren } = wereld;
  treinen.zetVertrekken([vertrek('een', 130)]);
  await tot(75);
  const { trein } = treinen.treinen()[0]!;
  const begin = trein.naarWereld({ langs: 30, opzij: 0, hoogte: 1 });
  await tot(80, begin);
  expect(magMee).toHaveBeenCalledWith({ code: 'B', naam: 'B', spoor: '1' });
  const onderweg = reisMee(wereld, 80, 150, begin);
  expect(onderweg.x - begin.x).toBeGreaterThan(80);
  expect(trein.naarTrein(onderweg)).toMatchObject({ opzij: expect.closeTo(0, 5) as number, langs: expect.closeTo(30, 5) as number });
  expect(treinen.ruimte.dicht(onderweg.x, onderweg.y + 1.5, onderweg.z)).toBe(false);
  const ik = reisMee(wereld, 150, 200, onderweg);
  expect(doorgegeven).toMatchObject([{ naam: 'Sprinter naar Dordrecht', type: 'SNG', plan: { volgende: { code: 'B' } } }]);
  expect(doorgegeven[0]!.langs).toBeGreaterThan(620);
  expect(treinen.treinen()).toEqual([]);
  expect(trein.opruimen).not.toHaveBeenCalled();
  expect(vloeren).toEqual([]);

  const daar = maakWereld();
  expect([daar.treinen.kent('1'), daar.treinen.kent('99')]).toEqual([true, false]);
  const lokaal = trein.naarTrein(ik);
  const { plaats } = daar.treinen.ontvang({ ...doorgegeven[0]!, lokaal, hoek: 0 }, START)!;
  expect(trein.naarTrein(plaats).langs).toBeCloseTo(30, 5);
  expect(plaats.x).toBeLessThan(-540);
  expect(daar.treinen.treinen()).toMatchObject([{ rit: 'een', fase: 'komt' }]);
  reisMee(daar, 0, 0.1, plaats);
  expect(trein.groep.visible, 'je ziet je eigen trein ook als hij nog ver van het station is').toBe(true);
  const binnen = reisMee(daar, 0.1, 60, plaats);
  expect(daar.treinen.mijn()).toMatchObject({ rit: 'een', fase: 'staat' });
  expect(trein.naarTrein(binnen).langs).toBeCloseTo(30, 1);
  expect(daar.vloeren).toEqual(['trein-een']);
});

test('zonder bekend volgend station of zonder toestemming van de wereld blijft de trein op je wachten', async () => {
  const [ja, nee] = [() => true, () => false];
  for (const meer of [{ rit: rit(null), magMee: ja }, { rit: rit('7'), magMee: nee }, { rit: rit('7') }, { magMee: ja }]) {
    const { treinen, tot } = maakWereld(meer);
    treinen.zetVertrekken([vertrek('een', 130)]);
    await tot(75);
    const binnen = treinen.treinen()[0]!.trein.naarWereld({ langs: 30, opzij: 0, hoogte: 1 });
    await tot(200, binnen);
    expect(treinen.mijn()).toMatchObject({ fase: 'staat' });
  }
});

test('kent het volgende station het spoor niet, dan vraagt de trein er niet eindeloos om', async () => {
  const magMee = vi.fn(() => 'nooit' as const);
  const { treinen, tot } = maakWereld({ rit: rit('7'), magMee });
  treinen.zetVertrekken([vertrek('een', 130)]);
  await tot(75);
  await tot(200, treinen.treinen()[0]!.trein.naarWereld({ langs: 30, opzij: 0, hoogte: 1 }));
  expect(treinen.mijn()).toMatchObject({ fase: 'staat', mee: { kan: 'nee', volgende: { spoor: '7' } } });
  expect(magMee).toHaveBeenCalledOnce();
});

test('zonder tekening, spoor of richting komt er geen trein, en vanaf de straat zie je er geen', async () => {
  const { treinen, haalTrein, tot } = maakWereld();
  vi.mocked(laadTreinwereld).mockResolvedValue(null);
  treinen.zetVertrekken([vertrek('een', 130), { ...vertrek('twee', 130), spoor: null }]);
  await tot(65);
  expect(treinen.treinen()).toEqual([]);
  // Hooguit eens per minuut opnieuw proberen.
  expect(haalTrein.mock.calls.length).toBeLessThanOrEqual(2);
  treinen.ververs(0.1, START, PERRON, { oog: { x: 0, y: 2, z: 0 }, mensen: [] });
  expect(treinen.groep.visible).toBe(false);
});

test('kun je nog niet mee, dan staat dat bij de deur en is er geen knop', async () => {
  const { treinen, tot } = maakWereld({ dicht: 'Binnenkort' });
  treinen.zetVertrekken([vertrek('een', 130)]);
  await tot(75);
  const { trein } = treinen.treinen()[0]!;
  await tot(76, trein.naarWereld({ langs: 20, opzij: trein.kant! * 2.5, hoogte: 1 }));
  const [deur] = treinen.bedienbaar();
  expect([deur!.handelingen(), deur!.reden!()]).toEqual([[], 'Binnenkort']);
});
