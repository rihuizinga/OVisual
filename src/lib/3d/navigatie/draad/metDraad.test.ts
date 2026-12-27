import { afterEach, expect, test, vi } from 'vitest';
import type { Vloer } from '../../wereld/typen';
import { maakNavigatie } from '../maakNavigatie';
import { laadStation, vierkant, vloer } from '../test/hulp';
import { metDraad, type Routewerker } from './metDraad';
import { BEZIG, maakRoutewerk, type Opdracht } from './routewerk';
import { leesVloer, pakVloer } from './vloerpost';

/** Doet wat een echte rekendraad doet: alles gaat als kopie heen en terug, en het antwoord komt later. */
function maakNepwerker() {
  const post: Opdracht[] = [];
  const werker: Routewerker = { postMessage: (op: Opdracht) => void post.push(structuredClone(op)), terminate: vi.fn(),
    onmessage: null, onerror: null, onmessageerror: null };
  const werk = maakRoutewerk((uit) => werker.onmessage!.call(werker as Worker, { data: structuredClone(uit) } as MessageEvent));
  return { werker, werkAf: () => { while (post.length > 0) werk.doe(post.shift()!); } };
}

const HAL = vloer('hal', 'hal', vierkant(-10, -10, 10, 10));
const [VAN, NAAR] = [{ x: 0, y: 0, z: -6 }, { x: 0, y: 0, z: 6 }];
const OM = { vloeren: [], hindernissen: [{ vlak: vierkant(-8, -0.2, 8, 0.2), van: 0, tot: 3 }] };

function opzet(vloeren: Vloer[] = [HAL]) {
  const nep = maakNepwerker();
  const gewoon = maakNavigatie({ vloeren });
  return { ...nep, gewoon, navigatie: metDraad(gewoon, { vloeren }, () => nep.werker) };
}

afterEach(() => vi.restoreAllMocks());

test.each(['delft', 'utrecht'] as const)('in %s vindt de draad dezelfde wegen', async (naam) => {
  const { station, perrons, navigatie: gewoon } = laadStation(naam);
  const { werker, werkAf } = maakNepwerker();
  const navigatie = metDraad(gewoon, station, () => werker);
  const lang = (route: { x: number; z: number }[] | null) =>
    route && route.slice(1).reduce((som, { x, z }, i) => som + Math.hypot(x - route[i]!.x, z - route[i]!.z), 0);
  for (const { plek } of perrons.slice(1)) {
    const vraag = navigatie.vraagRoute(perrons[0]!.plek, plek);
    werkAf();
    const [draad, hier] = [lang(await vraag), lang(gewoon.route(perrons[0]!.plek, plek))];
    expect(hier).not.toBeNull();
    expect(Math.abs(draad! - hier!)).toBeLessThan(1);
  }
});

test('een trap of kromme helling komt goed over', () => {
  // Een schuin geplaatste trap met een bordes boven en onder, en iets dat twee kanten op krom is.
  const trap = (x: number, z: number) => Math.min(3, Math.max(0, x * 0.6 + z * 0.8) * 0.5);
  const kuil = (x: number, z: number) => (x * x + z * z) * 0.02;
  for (const [hoogte, hoogstens] of [[trap, 0.006], [kuil, 0.01]] as const) {
    const over = leesVloer(structuredClone(pakVloer(vloer('trap', 'trap', vierkant(-2, -3, 2, 9), 0, { hoogte }))), () => true);
    let fout = 0;
    for (let x = -2; x <= 2; x += 0.31) {
      for (let z = -3; z <= 9; z += 0.17) fout = Math.max(fout, Math.abs(over.hoogte(x, z) - hoogte(x, z)));
    }
    expect(fout).toBeLessThan(hoogstens);
  }
});

test('een deur telt zoals hij is op het moment van de vraag', async () => {
  let open = false;
  const { navigatie, werkAf } = opzet([
    vloer('voor', 'hal', vierkant(-10, -10, 10, -1)), vloer('achter', 'hal', vierkant(-10, 1, 10, 10)),
    vloer('deur', 'deur', vierkant(-1, -1.1, 1, 1.1), 0, { open: () => open }),
  ]);
  const vraag = async () => {
    const uit = navigatie.vraagRoute(VAN, NAAR);
    werkAf();
    return (await uit) !== null;
  };
  expect(await vraag()).toBe(false);
  open = true;
  expect(await vraag()).toBe(true);
});

test('komt er iets in de weg terwijl de draad zoekt, dan loopt de weg eromheen', async () => {
  const { navigatie, werker, werkAf } = opzet();
  const stuur = vi.spyOn(werker, 'postMessage');
  const vraag = navigatie.vraagRoute(VAN, NAAR);
  const haalWeg = navigatie.voegToe(OM);
  werkAf();
  expect(Math.max(...(await vraag)!.map(({ x }) => Math.abs(x)))).toBeGreaterThan(8);
  // Het eerste antwoord klopte niet meer, dus is het nog eens gevraagd.
  expect(stuur.mock.calls.filter(([op]) => (op as Opdracht).soort === 'vraag')).toHaveLength(2);
  haalWeg();
  const daarna = navigatie.vraagRoute(VAN, NAAR);
  werkAf();
  expect(Math.max(...(await daarna)!.map(({ x }) => Math.abs(x)))).toBeLessThan(1);
});

test.each(['valt uit', 'start niet'])('de draad %s: dan zoekt de app zelf verder', async (hoe) => {
  const { gewoon, werker, navigatie } = opzet();
  const deze = hoe === 'start niet' ? metDraad(gewoon, { vloeren: [HAL] }, () => null) : navigatie;
  const vraag = deze.vraagRoute(VAN, NAAR);
  if (hoe === 'valt uit') werker.onerror!.call(werker as Worker, {} as ErrorEvent);
  for (let i = 0; i < 50; i++) deze.werk(5);
  expect(await vraag).not.toBeNull();
  // Ook wat er daarna bij komt telt mee.
  deze.voegToe(OM);
  const nog = deze.vraagRoute(VAN, NAAR);
  for (let i = 0; i < 50; i++) deze.werk(5);
  expect(Math.max(...(await nog)!.map(({ x }) => Math.abs(x)))).toBeGreaterThan(8);
});

test('zolang de draad het doet, werkt de pagina haar eigen loopkaart niet uit', () => {
  const { gewoon, werker } = opzet();
  const werk = vi.spyOn(gewoon, 'werk');
  const navigatie = metDraad(gewoon, { vloeren: [HAL] }, () => werker);
  navigatie.werk(5);
  expect(werk).not.toHaveBeenCalled();
  navigatie.stopDraad();
  navigatie.werk(5);
  expect(werk).toHaveBeenCalledWith(5);
});

test('verdwijnt de draad zonder iets te zeggen, dan zoekt de app zelf verder', async () => {
  vi.useFakeTimers();
  try {
    const { navigatie, werker } = opzet();
    const vraag = navigatie.vraagRoute(VAN, NAAR);
    // Zolang hij laat merken dat hij bezig is, mag het lang duren.
    for (let i = 0; i < 30; i++) {
      vi.advanceTimersByTime(1000);
      werker.onmessage!.call(werker as Worker, { data: BEZIG } as MessageEvent);
    }
    expect(werker.terminate).not.toHaveBeenCalled();
    vi.advanceTimersByTime(11_000);
    expect(werker.terminate).toHaveBeenCalledTimes(1);
    for (let i = 0; i < 50; i++) navigatie.werk(5);
    expect(await vraag).not.toBeNull();
  } finally {
    vi.useRealTimers();
  }
});

test('is alles beantwoord, dan telt stilte niet', async () => {
  vi.useFakeTimers();
  try {
    const { navigatie, werker, werkAf } = opzet();
    const vraag = navigatie.vraagRoute(VAN, NAAR);
    werkAf();
    expect(await vraag).not.toBeNull();
    vi.advanceTimersByTime(60_000);
    expect(werker.terminate).not.toHaveBeenCalled();
  } finally {
    vi.useRealTimers();
  }
});
