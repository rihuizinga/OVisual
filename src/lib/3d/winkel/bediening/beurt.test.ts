import { describe, expect, it, vi } from 'vitest';
import { maakStaat, sta, vastToeval } from '@/lib/winkel/test/hulp';
import { rekenUit } from '@/lib/winkel/geld';
import { schermbeeld } from '@/lib/winkel/scherm';
import { BALIE } from '@/lib/winkel/winkelstaat';
import { maakIndeling } from '../indeling';
import { maakBedienbaar } from './bedienbaar';
import { maakBeurt } from './beurt';

const IK = 'ik';
const PLEKKEN = { kassa: [sta(0, -4)], rij: [0, 1, 2, 3].map((i) => sta(0, -3.2 + i * 0.8)) };
const AAN_KASSA = sta(0, -4);

describe('je beurt aan de toonbank', () => {
  function begin() {
    const staat = maakStaat({ kassas: ['k1'], poort: false });
    return { staat, beurt: maakBeurt(PLEKKEN, staat, IK) };
  }

  it('is meteen als er niemand staat, en wie later komt sluit achter je aan', () => {
    const { staat, beurt } = begin();
    beurt.volg(AAN_KASSA, 0.1);
    expect(staat.rij.sluitAan('ander')).toBe(1);
    expect(beurt.aanDeBeurt()).toBe(true);
  });

  it('komt pas na wie er al stond', () => {
    const { staat, beurt } = begin();
    staat.rij.sluitAan('ander');
    beurt.volg(AAN_KASSA, 0.1);
    expect(beurt.aanDeBeurt()).toBe(false);
    staat.rij.verlaat('ander');
    expect(beurt.aanDeBeurt()).toBe(true);
  });

  it('zegt hoeveel mensen er voor je zijn en waar je dan staat', () => {
    const { staat, beurt } = begin();
    staat.rij.sluitAan('ander');
    staat.kassas[0]!.reserveer('eerste');
    expect(beurt.voorJe()).toBe(2);
    expect(beurt.wachtplek()).toBe(PLEKKEN.rij[1]);
    expect(beurt.inRij()).toBe('aansluiten');
    beurt.volg(PLEKKEN.rij[1]!, 0.1);
    expect(beurt.inRij()).toBeNull();
    staat.rij.verlaat('ander');
    expect(beurt.inRij()).toBe('doorschuiven');
    staat.kassas[0]!.stop('eerste');
    expect(beurt.voorJe()).toBe(0);
    expect(beurt.wachtplek()).toBeNull();
  });

  it('houdt de volgende even tegen zolang jij aan de toonbank staat', () => {
    const { staat, beurt } = begin();
    beurt.volg(AAN_KASSA, 0.1);
    expect(staat.versperd).toBe(0);
    beurt.volg(PLEKKEN.rij[1]!, 0.1);
    expect(staat.versperd).toBe(-1);
  });

  it('laat de volgende klant een andere zelfscankassa kiezen zolang jij nog voor de jouwe staat', () => {
    const staat = maakStaat({ kassas: ['k1', 'k2'], poort: true });
    const beurt = maakBeurt({ ...PLEKKEN, kassa: [AAN_KASSA, sta(2, -4)] }, staat, IK, false);
    beurt.volg(AAN_KASSA, 0.1);
    expect(staat.versperd).toBe(0);
    beurt.volg(sta(2, -4), 0.1);
    expect(staat.versperd).toBe(1);
  });

  it('met je bonnetje brengt de kassa je naar het poortje, en laat je daar los', () => {
    const indeling = maakIndeling({ soort: 'supermarkt', breed: 14.1, diep: 6.6, hoog: 3 }, vastToeval());
    const staat = maakStaat({ kassas: indeling.plekken.kassa.map((_, i) => `k${i}`) });
    const beurt = maakBeurt(indeling.plekken, staat, IK, false);
    const kassa = maakBedienbaar(indeling, staat, IK, beurt).find(({ naam }) => naam === 'Zelfscankassa')!;
    staat.bonnen.geef(IK, { nummer: 1, producten: [], bedrag: rekenUit([]), betaald: 'pas' }, true);
    beurt.volg(indeling.plekken.kassa[0]!, 0.1);
    expect(kassa.handelingen().map(({ naam }) => naam)).toEqual(['Naar het poortje']);
    expect(kassa.voorbij!()).toBe(false);
    beurt.volg(indeling.plekken.poort!, 0.1);
    expect(kassa.handelingen()).toEqual([]);
    expect(kassa.voorbij!()).toBe(true);
  });

  it('houd je zolang je bij de toonbank de kaart leest', () => {
    const { staat, beurt } = begin();
    for (let i = 0; i < 300; i++) beurt.volg(AAN_KASSA, 1);
    expect(staat.rij.plek(IK)).toBe(0);
  });

  it('vervalt als je wegloopt, of als je lang verderop blijft staan', () => {
    const { staat, beurt } = begin();
    beurt.volg(AAN_KASSA, 0.1);
    beurt.volg(sta(5, -1), 0.1);
    expect(staat.rij.lengte()).toBe(0);
    beurt.volg(AAN_KASSA, 0.1);
    const verderop = { ...AAN_KASSA, z: AAN_KASSA.z + 1.8 };
    for (let i = 0; i < 40; i++) beurt.volg(verderop, 1);
    expect(staat.rij.lengte()).toBe(1);
    for (let i = 0; i < 10; i++) beurt.volg(verderop, 1);
    expect(staat.rij.lengte()).toBe(0);
    expect(beurt.aanDeBeurt()).toBe(true);
  });

  it('is voorbij zodra je afrekent, ook als je daarna blijft staan', () => {
    const { staat, beurt } = begin();
    beurt.volg(AAN_KASSA, 0.1);
    staat.kassas[0]!.reserveer(IK);
    beurt.volg(AAN_KASSA, 0.1);
    staat.kassas[0]!.stop(IK);
    beurt.volg(AAN_KASSA, 0.1);
    expect(staat.rij.lengte()).toBe(0);
  });
});

it('personeel zegt iets bij bestellen, betalen en ophalen', () => {
  const bijDienst = vi.fn();
  const staat = maakStaat({ bijDienst, bediend: true });
  const kassa = staat.kassas[0]!;
  staat.neemAan(IK, 'cappuccino', BALIE);
  staat.beginAan(kassa, IK);
  kassa.scan(IK, staat.dingen(IK)[0]!.id, 'cappuccino');
  kassa.naarTasje(IK);
  kassa.kiesTas(IK, false);
  kassa.betaal(IK, 'pas');
  for (let i = 0; i < 600; i++) staat.tik(0.1);
  expect(staat.haalOp(IK, staat.bereiding.voor(IK)[0]!.id)).toBe(true);
  expect(bijDienst.mock.calls).toEqual([['bestellen', IK], ['betalen', IK], ['ophalen', IK]]);
});

it('in een lange rij blijft de toonbank binnen bereik, op elke plek', () => {
  const indeling = maakIndeling({ soort: 'koffie', breed: 12, diep: 6, hoog: 3 }, vastToeval());
  const { rij } = indeling.plekken;
  const staat = maakStaat({ kassas: ['kassa-0'], poort: false, rijplekken: rij.length });
  const beurt = maakBeurt(indeling.plekken, staat, IK);
  const toonbank = maakBedienbaar(indeling, staat, IK, beurt).find(({ naam }) => naam === 'Toonbank')!;
  rij.forEach((plek, i) => {
    staat.rij.verlaat(IK);
    beurt.volg(plek, 0.1);
    staat.rij.sluitAan(IK);
    const { x, z } = toonbank.plek();
    if (i > 0) expect(Math.hypot(x - plek.x, z - plek.z)).toBeLessThan(toonbank.bereik);
    if (i > 0) expect(toonbank.reden!()).toMatch(/voor je$/);
    staat.rij.verlaat(IK);
    staat.rij.sluitAan(`ander-${i}`);
  });
  expect(rij.length).toBeGreaterThan(2);
});

describe('de rij bij de zelfscankassa', () => {
  function begin() {
    const indeling = maakIndeling({ soort: 'supermarkt', breed: 8, diep: 6, hoog: 3 }, vastToeval());
    const kassas = indeling.plekken.kassa.map((_, i) => `kassa-${i}`);
    const staat = maakStaat({ kassas, rijplekken: indeling.plekken.rij.length });
    const beurt = maakBeurt(indeling.plekken, staat, IK, false);
    const kassa = maakBedienbaar(indeling, staat, IK, beurt).find(({ naam }) => naam === 'Zelfscankassa')!;
    const bezet = () => staat.kassas.forEach((een, i) => een.reserveer(`klant-${i}`));
    return { indeling, staat, beurt, kassa, bezet };
  }

  it('wijst je met iets onbetaalds de weg naar de rij als alle kassas bezet zijn', () => {
    const { indeling, staat, kassa, bezet } = begin();
    bezet();
    expect([kassa.eerst!(), kassa.handelingen()]).toEqual([false, []]);
    staat.neemAan(IK, 'melk', 'schap');
    expect(kassa.eerst!()).toBe(true);
    expect(kassa.sta!()).toBe(indeling.plekken.rij[0]);
    expect(kassa.reden!()).toBe('Nog 1 klant voor je');
    kassa.handelingen().find(({ naam }) => naam === 'In de rij staan')!.doe();
    expect(staat.rij.voorste()).toBe(IK);
    expect(staat.rij.sluitAan('later')).toBe(1);
    // Ook als juist de andere kassa vrijkomt, is dat de kassa van jouw knop.
    // Loopt er al iemand naar de ene kassa, dan kun je daar niet beginnen.
    expect(schermbeeld(staat, staat.kassas[0]!, IK).knoppen).toEqual([]);
    staat.kassas[1]!.stop('klant-1');
    kassa.handelingen().find(({ id }) => id === 'begin')!.doe();
    expect(staat.kassas[1]!.stand()).toMatchObject({ wie: IK, fase: 'scannen' });
    expect(kassa.handelingen().map(({ id }) => id)).toContain('scan');
  });

  it('zet je niet ongemerkt in de rij als je erlangs loopt, zodat de kassa in je lijst blijft staan', () => {
    const { indeling, staat, beurt, kassa, bezet } = begin();
    bezet();
    beurt.volg(indeling.plekken.rij[0]!, 0.1);
    expect(staat.rij.lengte()).toBe(0);
    staat.neemAan(IK, 'melk', 'schap');
    beurt.volg(indeling.plekken.rij[0]!, 0.1);
    expect(staat.rij.lengte()).toBe(0);
    expect(kassa.handelingen().map(({ id }) => id)).toEqual(['aansluiten']);
  });
});
