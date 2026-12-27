import { afterEach, expect, test, vi } from 'vitest';
import { product } from '@/lib/winkel/producten';
import { MIDDAG, maakDelft, zetKlok, type Delft } from './delfthulp';

let delft: Delft;
afterEach(() => {
  delft.opruimen();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const KIOSK = 'winkel-Kiosk';
const inTas = () => delft.tas.inhoud().dingen.map(({ product }) => product);

test.each([1, 4])('in de Kiosk pak je iets uit de koelwand, bestel je koffie en betaal je bij de medewerker (toeval %i)', (zaad) => {
  zetKlok(MIDDAG);
  delft = maakDelft(zaad, 1);
  const { winkels, loop, doe, wacht, buiten } = delft;
  const kiosk = winkels.winkels.find(({ naam }) => naam === 'Kiosk')!;
  expect(loop(kiosk.plekken.binnen)).toBeLessThan(1.3);

  const wand = winkels.bedienbaar().filter(({ id }) => id.includes('-koelwand-'));
  const schappen = new Set(wand.flatMap(({ naam }) => ['Broodje', 'Appel', 'Cola'].filter((begin) => naam.startsWith(begin))));
  expect([...schappen].sort()).toEqual(['Appel', 'Broodje', 'Cola']);
  const broodje = wand.find(({ naam }) => naam.startsWith('Broodje'))!;
  const balie = winkels.bedienbaar().find(({ naam }) => naam === 'Toonbank')!;
  expect(doe(broodje.id, 'pak')).toBeNull();
  wacht(1);
  expect(winkels.inHand()).not.toBeNull();
  expect(doe(balie.id, 'bestel-koffie', 'afrekenen')).toBeNull();
  const betaald = () => balie.handelingen().find(({ id }) => id === 'pas' || id === 'nee' || id.startsWith('tas-nee'));
  for (let keer = 0; keer < 4 && wacht(5, () => betaald() !== undefined); keer++) {
    betaald()!.doe();
    wacht(1);
  }
  // Bij het dienblad wijst de knop naar je koffie, zodat je daar ook naar kijkt.
  const dienblad = winkels.bedienbaar().find(({ id }) => id === `${KIOSK}-ophalen`)!;
  loop(dienblad.sta!());
  expect(balie.plek()).toEqual(dienblad.plek());
  expect(doe(dienblad.id, 'pak')).toBeNull();
  wacht(1);
  expect(inTas().map((id) => product(id).schap).sort()).toEqual(['heet', 'vers']);
  expect(loop(buiten)).toBeLessThan(1.3);
}, 120_000);
