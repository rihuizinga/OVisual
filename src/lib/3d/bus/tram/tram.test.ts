import { expect, test, vi } from 'vitest';
import { voltooi } from '../../navigatie/werk';
import type { Punt } from '../../spoor/spoorpad';
import { ligtIn } from '../../spoor/wereld';
import { naarBus, naarWereld, puntNaarWereld } from '../binnen/ligging';
import { isInBus } from '../binnen/loopdeel';
import { inBak, speel, straat, vertrek, zetNoordeinde } from '../vloot/speelproef';
import { tramhaltes } from './halte';
import { tramplaats } from './model/bouwTram';
import { railvorm } from './rails';
import { TRAM } from './soort';
import { maakTramweg, SPOORSTUKKEN, SPOREN } from './weg';
import { BUSSTATION_DELFT } from '../halte/delft';
import { bushaltes, busvloeren } from '../halte/indeling';
import { maakBorden } from '../halte/maakBorden';
import { maakBusstelsel } from '../stelsel';
import { kiesDing } from '../../wereld/gebruik/kiesDing';
import type { Bedienbaar } from '../../wereld/typen';

const tram = (over: number, perron = 'B') =>
  vertrek(over, { lijn: '19', soort: 'tram', bestemming: 'Leidschendam', vervoerder: 'HTM', perron });
const vloeren = tramhaltes(BUSSTATION_DELFT, BUSSTATION_DELFT.midden).flatMap(({ kaart, stelsel }) => busvloeren(kaart, stelsel));

test('de tram heeft 64 stoelen en aan elke kant vijf deuren, en is van voren en van achteren gelijk', () => {
  expect(TRAM.stoelen).toHaveLength(64);
  expect(TRAM.deuren.filter(({ kant }) => kant === 1)).toHaveLength(5);
  for (const { van, tot, kant } of TRAM.deuren) {
    expect(TRAM.deuren.some((een) => een.kant === -kant! && Math.abs(een.van - (TRAM.lang - tot)) < 1e-6
      && Math.abs(een.tot - (TRAM.lang - van)) < 1e-6)).toBe(true);
  }
  // Niets staat in een deuropening of door een stoel heen.
  for (const { x0, x1, z0, z1 } of TRAM.blokken) {
    const raakt = TRAM.deuren.some(({ van, tot, kant }) =>
      z1 > van + 0.08 && z0 < tot - 0.08 && Math.max(kant! * x0, kant! * x1) > 0.6);
    expect(raakt).toBe(false);
  }
});

test.each(['A', 'B', 'C'])('langs perron %s raakt de tram het perron niet, en stopt hij er vlak voor', (letter) => {
  const { weg, kanten } = maakTramweg(letter)!;
  const mis: number[] = [];
  let vorig = TRAM.standOp(weg, TRAM.begin);
  for (let langs = TRAM.begin + 0.4; langs < weg.lengte - 1; langs += 0.4) {
    const stand = TRAM.standOp(weg, langs);
    for (let z = 0.3; z < TRAM.lang; z += 1.1) {
      for (const x of [-TRAM.half, TRAM.half]) {
        const punt = puntNaarWereld(stand, [x, z]);
        if (vloeren.some(({ vlak }) => ligtIn(punt, vlak))) mis.push(langs);
      }
      const [a, b] = [naarWereld(vorig, { x: 0, y: 0, z }), naarWereld(stand, { x: 0, y: 0, z })];
      expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(0.6);
      // Heen en terug rekenen geeft dezelfde plek, ook in een gebogen tram.
      const terug = naarBus(stand, naarWereld(stand, { x: 0.5, y: 0.35, z }));
      expect(Math.abs(terug.z - z) + Math.abs(terug.x - 0.5)).toBeLessThan(0.15);
    }
    vorig = stand;
  }
  expect(mis).toEqual([]);
  const stil = TRAM.standOp(weg, weg.stops[0]!);
  for (const { van, tot, kant } of TRAM.deuren.filter((deur) => deur.kant === kanten[0])) {
    const punt = puntNaarWereld(stil, [kant! * (TRAM.half + 0.35), (van + tot) / 2]);
    expect(vloeren.some(({ vlak }) => ligtIn(punt, vlak)), `deur ${van}`).toBe(true);
  }
});

test.each(['B', 'C'])('van perron %s met de tram naar Prinsenhof en daar uitstappen', { timeout: 120_000 }, (letter) => {
  const spel = speel([tram(80, letter)], letter);
  const { vloot, speler, berichten } = spel;
  expect(spel.tot(() => vloot.bussen()[0]?.open() ?? false, 100)).toBe(true);
  const rit = vloot.bussen()[0]!;
  expect(spel.doe('instappen')).toBe(true);
  expect(spel.tot(() => vloot.binnen() && !speler.onderweg() && berichten.length > 0, 20)).toBe(true);
  expect(berichten).toContain('Je bent ingecheckt. Goede reis!');
  expect(spel.tot(() => rit.rit.fase === 'rijdt', 100)).toBe(true);
  expect(vloot.waar(false)).toBe('Je staat in tram 19 naar Leidschendam. De volgende halte is Prinsenhof.');
  const buiten: number[] = [];
  const kijkMee = () => void (inBak(rit, speler.stand()) || buiten.push(spel.tijd()));
  for (let i = 0; i < 500; i++) {
    spel.beeld({ opzij: Math.sin(i / 40), vooruit: 1, rennen: false }, i / 50);
    kijkMee();
  }
  expect(spel.tot(() => rit.open(), 200, kijkMee)).toBe(true);
  expect(buiten).toEqual([]);
  expect(berichten).toContain('Halte Prinsenhof. De straat bij Noordeinde laadt nog. Je kunt hier ook uitstappen.');
  const naarDeur = vloot.plekkenBinnen(speler.stand(), () => {})[0]!.bestemmingen.filter(({ id }) => id.startsWith('tram-deur'));
  expect(naarDeur).toHaveLength(5);
  for (const { plekken } of naarDeur) expect(vloot.navigatie.route(speler.stand(), plekken[0]!)).not.toBeNull();
  speler.volg(vloot.navigatie.route(speler.stand(), naarDeur[1]!.plekken[0]!)!);
  spel.tot(() => !speler.onderweg(), 30);
  expect(spel.doe('uitstappen')).toBe(true);
  expect(spel.tot(() => !vloot.binnen() && !speler.onderweg(), 15)).toBe(true);
  expect(vloot.navigatie.vloerBij(speler.stand())).not.toBeNull();
  // Je loopt een paar stappen door, van de tram af.
  expect(Math.abs(naarBus(rit.stand(), speler.stand()).x)).toBeGreaterThan(TRAM.half + 1);
  // Zonder jou rijdt hij door, stopt nog bij Noordeinde en gaat dan uit beeld.
  expect(spel.tot(() => vloot.bussen().length === 0, 250)).toBe(true);
  expect(berichten.filter((tekst) => tekst.startsWith('geen weg'))).toEqual([]);
  spel.stop();
});

test('blijf je zitten, dan rijdt de tram door naar Noordeinde, maar pas als daar straat ligt', { timeout: 240_000 }, async () => {
  const spel = speel([tram(20, 'C')], 'C');
  const { vloot, speler, berichten } = spel;
  spel.tot(() => vloot.bussen()[0]?.open() ?? false, 30);
  const { rit } = vloot.bussen()[0]!;
  expect(vloot.verder()).toBe(false);
  expect(spel.doe('instappen')).toBe(true);
  spel.tot(() => vloot.binnen() && !speler.onderweg(), 20);
  expect(vloot.verder()).toBe(true);
  expect(spel.tot(() => rit.stop === 1 && rit.deuren === 1, 200)).toBe(true);
  spel.tot(() => false, 60);
  expect(rit.fase).toBe('staat');
  expect(berichten).toContain('Halte Prinsenhof. De straat bij Noordeinde laadt nog. Je kunt hier ook uitstappen.');

  expect(await zetNoordeinde(true)).toBe(true);
  const opScherm = vi.spyOn(vloot.bussen()[0]!.beeld, 'toon');
  expect(spel.tot(() => rit.stop === 2 && rit.deuren === 1, 250)).toBe(true);
  expect(berichten).toContain('De tram vertrekt. De volgende halte is Noordeinde.');
  expect(berichten).toContain('Halte Noordeinde. Verder rijden kan nog niet: stap hier uit.');
  expect(new Set(opScherm.mock.calls.map(([tekst]) => tekst.volgende))).toEqual(new Set(['Noordeinde']));
  spel.tot(() => false, 40);
  expect(rit.fase).toBe('staat');
  // Vanaf je stoel: je hoeft niet zelf eerst een deur te zoeken.
  expect(spel.doe('uitstappen')).toBe(true);
  expect(spel.tot(() => !vloot.binnen() && !speler.onderweg(), 15)).toBe(true);
  expect(vloot.navigatie.vloerBij(speler.stand())?.soort).toBe('straat');
  // Van de halte kun je over de stoep terug naar Prinsenhof, dwars over de naad tussen de twee kaarten.
  let klaar: boolean | null = null;
  void straat.zoekTocht(speler.stand(), { x: -212, y: 0, z: -580 }).then((tocht) => void (klaar = tocht !== null));
  for (let i = 0; i < 4000 && klaar === null; i++) {
    straat.ververs(speler);
    await new Promise((verder) => setTimeout(verder, 0));
  }
  expect(klaar).toBe(true);
  spel.stop();
  expect(await zetNoordeinde(false)).toBe(false);
});

test('wie wacht en naar het bord kijkt, krijgt Instappen in beeld; bij een halte gaat Uitstappen voor', { timeout: 60_000 }, () => {
  const spel = speel([tram(20, 'C')], 'C');
  const { vloot, speler } = spel;
  const keuze = (ander: Bedienbaar[] = []) =>
    kiesDing([...ander, ...vloot.bedienbaar(speler.stand())], speler.stand(), vloot.navigatie, null);
  const stoel = (): Bedienbaar => ({
    id: 'stoel', naam: 'Zitplaats', bereik: 1, plek: () => speler.stand(),
    handelingen: () => [{ id: 'zit', naam: 'Zit', doe: () => {} }],
  });
  spel.tot(() => vloot.bussen()[0]?.open() ?? false, 30);
  expect(keuze()).toMatchObject({ altijd: true });
  expect(keuze()!.handelingen()[0]!.naam).toBe('Instappen');
  spel.doe('instappen');
  spel.tot(() => vloot.binnen() && !speler.onderweg(), 20);
  expect(keuze([stoel()])!.id).toBe('stoel');
  expect(spel.tot(() => vloot.bussen()[0]!.rit.stop === 1 && vloot.bussen()[0]!.open(), 200)).toBe(true);
  expect(keuze([stoel()])!.handelingen()[0]!.naam).toBe('Uitstappen');
  spel.stop();
});

test('naar het zuiden rijdt hij niet met je weg, en lijn 1 tekenen we niet na', { timeout: 60_000 }, () => {
  const spel = speel([tram(5, 'A'), { ...tram(8, 'B'), lijn: '1' }], 'A');
  spel.tot(() => spel.vloot.bussen()[0]?.open() ?? false, 15);
  expect(spel.doe('instappen')).toBe(true);
  spel.tot(() => false, 40);
  expect(spel.vloot.bussen()).toHaveLength(1);
  expect(spel.vloot.bussen()[0]!.rit.fase).toBe('staat');
  expect(spel.berichten).toContain('Met deze tram kun je nog niet meerijden. Stap weer uit, of neem lijn 19 naar Leidschendam.');
  expect(spel.vloot.binnen()).toBe(true);
  spel.stop();
});

test('komt er een tram, dan is het spoor voor hem dicht; staat hij stil, dan kun je instappen', { timeout: 60_000 }, () => {
  const spel = speel([tram(75)], 'B');
  const dicht = () => SPOORSTUKKEN.filter(({ id }) => !spel.vloot.vrij(id)).length;
  expect(spel.tot(() => dicht() > 0, 60)).toBe(true);
  expect(spel.vloot.bussen()[0]!.rit.fase).toBe('rijdt');
  spel.tot(() => spel.vloot.bussen()[0]!.open(), 60);
  expect(dicht()).toBe(0);
  spel.stop();
});

test('waar je ook op het spoor staat, een tram rijdt nooit door je heen', { timeout: 60_000 }, () => {
  const spel = speel([tram(50), tram(65, 'A'), tram(80, 'C')], 'B');
  const { vloot, speler } = spel;
  const raak: string[] = [];
  spel.tot(() => vloot.bussen().length > 0, 60);
  for (let i = 0; spel.tijd() < 220; i++) {
    const rit = vloot.bussen()[Math.floor(i / 160) % Math.max(1, vloot.bussen().length)];
    if (rit && i % 160 === 0) {
      const { x, z, dx, dz } = rit.rijweg.weg.plekOp(rit.rit.langs + 17);
      const opzij = ((i / 160) % 5) - 2;
      speler.verplaats({ x: x - dz * opzij, y: -0.07, z: z + dx * opzij, hoek: 0 });
    }
    spel.beeld({ opzij: 0, vooruit: i % 160 > 60 ? 1 : 0, rennen: false }, i / 90);
    for (const een of vloot.bussen()) {
      if (inBak(een, speler.stand()) && !vloot.binnen() && !een.open()) raak.push(`${spel.tijd().toFixed(1)} ${een.vertrek.perron}`);
    }
  }
  expect(raak).toEqual([]);
  spel.stop();
});

test('alle vormen van de tram samen blijven licht, en de bestuurder zit achter de voorruit', () => {
  const plaats = voltooi(tramplaats());
  const { groep, opruimen } = plaats.bouw();
  let [driehoeken, beelden] = [0, 0];
  groep.traverse((deel) => {
    const { geometry, count = 1 } = deel as { geometry?: { index: { count: number } | null }; count?: number };
    if (!geometry) return;
    beelden++;
    driehoeken += ((geometry.index?.count ?? 0) / 3) * count;
  });
  expect(beelden).toBeLessThan(24);
  expect(driehoeken).toBeLessThan(80_000);
  expect(isInBus({ ...TRAM.bestuurder, y: 1 }, TRAM)).toBe(true);
  opruimen();
  plaats.opruimen();
});

test('alle borden van bus en tram passen op één vel', () => {
  const stelsel = maakBusstelsel(BUSSTATION_DELFT.midden, BUSSTATION_DELFT.vooruit, BUSSTATION_DELFT.midden);
  const trams = tramhaltes(BUSSTATION_DELFT, BUSSTATION_DELFT.midden);
  for (let i = 0; i <= trams.length; i++) {
    const borden = maakBorden([{ kaart: BUSSTATION_DELFT, stelsel }, ...trams.slice(0, i)]);
    borden.toon([tram(80)], Date.now(), () => false);
    borden.opruimen();
  }
});

test('bij elk tramperron wacht je naast de voordeur en zie je de tram aankomen', () => {
  for (const { kaart, stelsel } of tramhaltes(BUSSTATION_DELFT, BUSSTATION_DELFT.midden)) {
    const { letter, wacht, neus } = bushaltes(kaart, stelsel)[0]!;
    const { weg, kanten } = maakTramweg(letter)!;
    const stil = TRAM.standOp(weg, weg.stops[0]!);
    expect(Math.hypot(neus.x - stil.x, neus.z - stil.z)).toBeLessThan(0.6);
    const ik = naarBus(stil, wacht);
    expect(ik.x * kanten[0]!).toBeGreaterThan(TRAM.half);
    expect(TRAM.deuren.some(({ van, tot }) => Math.abs((van + tot) / 2 - ik.z) < 1.2)).toBe(true);
    const ver = TRAM.standOp(weg, weg.stops[0]! - 30);
    const [dx, dz] = [ver.x - wacht.x, ver.z - wacht.z];
    expect((dx * Math.sin(wacht.hoek) - dz * Math.cos(wacht.hoek)) / Math.hypot(dx, dz), letter).toBeGreaterThan(0.9);
  }
});

test('de rails liggen anderhalve meter uit elkaar, kijken omhoog en lopen niet door een perron', () => {
  const vorm = railvorm(SPOREN);
  const [plek, index] = [vorm.getAttribute('position'), vorm.index!];
  for (let i = 0; i < index.count; i += 3) {
    const [a, b, c] = [0, 1, 2].map((n) => index.getX(i + n)).map((n) => [plek.getX(n), plek.getZ(n)] as const) as [Punt, Punt, Punt];
    expect((b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1])).toBeGreaterThan(0);
  }
  for (let i = 0; i < plek.count; i++) {
    expect(vloeren.some(({ vlak }) => ligtIn([plek.getX(i), plek.getZ(i)], vlak))).toBe(false);
  }
  expect(plek.count).toBeLessThan(1400);
  vorm.dispose();
});
