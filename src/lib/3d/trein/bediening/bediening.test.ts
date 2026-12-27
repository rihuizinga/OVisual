import { describe, expect, test } from 'vitest';
import type { Handeling } from '../../wereld/typen';
import { omtrekVan } from '../plan/maakPlan';
import { proefdeel, PROEFTREINEN } from '../plan/proeftrein';
import { maakAfval } from '../../wereld/afval/afval';
import { maakBediening, type Aanwezige } from './bediening';
import { maakCabine } from './cabine';
import { LEEG, vindCoupeplekken, voegSamen } from './coupe';
import { coupedelen } from './coupedelen';
import { maakOnderdelen } from './onderdelen';
import { toiletdelen } from './toiletdelen';

/** Trein die recht ligt: x is langs, z is opzij. */
function bouw(beeld: string) {
  const { plan, romp } = proefdeel(beeld);
  const omtrek = omtrekVan(romp);
  const cabines = plan.toiletten.map((wc) => maakCabine(wc, omtrek));
  const coupe = vindCoupeplekken(beeld, plan, omtrek, (langs, hoogte) => romp.breedteOp(langs, hoogte));
  const deur = { kant: 1 as 1 | -1, rijdt: false, vrij: true, open: [] as number[] };
  const bediening = maakBediening({
    naam: 't', cabines, coupe,
    deuren: {
      kant: () => deur.kant, rijdt: () => deur.rijdt, vrij: () => deur.vrij, isOpen: (nummer) => deur.open.includes(nummer),
      open: (nummer) => void deur.open.push(nummer),
    }, vloeren: plan.vloeren,
    om: { plek: ({ langs, hoogte, opzij }) => ({ x: langs, y: hoogte, z: opzij }), hoek: (_, [voor, zij]) => Math.atan2(voor, -zij) },
    naarTrein: ({ x, y, z }) => ({ langs: x, hoogte: y, opzij: z }),
  });
  const ding = (id: string, nummer = 0) => bediening.bedienbaar.find((een) => een.id === `t-toilet-${nummer}-${id}`)!;
  const doe = (id: string, handeling?: string) => {
    const kan: readonly Handeling[] = ding(id).handelingen();
    const gekozen = handeling ? kan.find((een) => een.id === handeling) : kan[0];
    if (!gekozen) throw new Error(`${id} kan nu niet: ${ding(id).reden?.()}`);
    gekozen.doe();
  };
  let ik = { x: -50, y: 0, z: 0 };
  let mensen: Aanwezige[] = [];
  const wacht = (sec: number) => {
    for (let t = 0; t < sec; t += 0.05) bediening.stap(0.05, ik, mensen);
  };
  const ga = (plek: { x: number; y: number; z: number }) => {
    ik = plek;
    wacht(0.05);
  };
  return {
    plan, cabines, coupe, deur, bediening, kamer: bediening.toiletten[0]!, ding, doe, ga, wacht,
    zet: (nieuw: Aanwezige[]) => void (mensen = nieuw),
  };
}

const WEG = { x: -50, y: 0, z: 0 };

describe.each(PROEFTREINEN)('toilet in %s', (beeld) => {
  test('alles is te bereiken vanaf de vloer waar je loopt', () => {
    const { plan, bediening } = bouw(beeld);
    expect(bediening.toiletten.length).toBeGreaterThan(0);
    for (const { id, plek, sta, bereik } of bediening.bedienbaar) {
      if (!sta) continue;
      const [hier, daar] = [sta(), plek()];
      const opVloer = plan.vloeren.some(({ van, tot, links, rechts, begin }) =>
        hier.x >= van && hier.x <= tot && hier.z >= links && hier.z <= rechts && Math.abs(begin - hier.y) < 0.01);
      expect(opVloer, id).toBe(true);
      expect(Math.hypot(hier.x - daar.x, hier.z - daar.z), id).toBeLessThanOrEqual(bereik);
    }
  });

  test('binnenlopen, op slot, gebruiken en weer naar buiten', () => {
    const { kamer, ding, doe, ga, wacht } = bouw(beeld);
    ga(kamer.voorDeur());
    expect(ding('kraan').handelingen()).toEqual([]);
    doe('deur-buiten', 'open');
    wacht(2);
    expect(kamer.deurOpen()).toBe(true);
    ga(kamer.binnen());
    expect(kamer.zitplek()).toBeNull();
    doe('deur-binnen', 'dicht');
    wacht(2);
    doe('slot', 'vast');
    expect(kamer.bezet()).toBe(true);
    expect(kamer.zitplek()).not.toBeNull();
    for (const id of ['deksel', 'spoelen', 'papier', 'zeep', 'kraan', 'droger', 'bak', 'alarm']) doe(id);
    wacht(0.5);
    expect(ding('kraan').handelingen()).toEqual([]);
    expect(ding('alarm').reden!()).toContain('nood');
    wacht(7);
    expect(kamer.vellen()).toBe(39);
    expect(kamer.vulling()).toBeGreaterThan(0);
    doe('deur-binnen', 'open');
    wacht(2);
    expect(kamer.deurOpen()).toBe(true);
    expect(kamer.bezet()).toBe(false);
  });
});

test('een bezet toilet gaat van buiten niet open, en komt vanzelf vrij als er niemand is', () => {
  const { kamer, ding, ga, wacht } = bouw('sng_3');
  ga(kamer.binnen());
  kamer.zetSlot(true);
  ga(kamer.voorDeur());
  expect(ding('deur-buiten').handelingen()).toEqual([]);
  expect(ding('deur-buiten').reden!()).toBe('Bezet');
  kamer.openVanBuiten();
  wacht(1.5);
  expect(kamer.deurOpen()).toBe(false);
  wacht(2);
  expect(kamer.bezet()).toBe(false);
});

test('de deur gaat weer open als er iemand in staat', () => {
  const { kamer, cabines, ga, wacht } = bouw('virm_4');
  kamer.openVanBuiten();
  ga(WEG);
  wacht(2);
  kamer.sluit();
  wacht(0.5);
  const { deur, wand, vloer } = cabines[0]!;
  ga({ x: (deur.van + deur.tot) / 2, y: vloer, z: wand });
  wacht(2);
  expect(kamer.deurOpen()).toBe(true);
});

test('een reiziger houdt het toilet bezet; een schoonmaker vult het papier aan', () => {
  const { kamer, zet, wacht } = bouw('icm_3');
  expect(kamer.neemIn('reiziger')).toBe(true);
  expect(kamer.neemIn('schoonmaker')).toBe(false);
  wacht(2);
  zet([{ ...kamer.binnen(), wie: 'reiziger' }]);
  kamer.sluit();
  wacht(2);
  kamer.zetSlot(true);
  for (let i = 0; i < 45; i++) {
    kamer.pakPapier();
    kamer.gooiWeg();
    wacht(1.4);
  }
  expect(kamer.vellen()).toBe(0);
  expect(kamer.vulling()).toBe(1);
  expect(kamer.bezet()).toBe(true);
  kamer.verlaat('reiziger');
  zet([]);
  wacht(0.1);
  expect(kamer.neemIn('schoonmaker')).toBe(true);
  kamer.maakSchoon();
  expect([kamer.vellen(), kamer.vulling()]).toEqual([40, 0]);
});

test('de getekende deur schuift echt opzij, en water is er alleen als de kraan loopt', () => {
  const { cabines, bediening, kamer, wacht } = bouw('icng_5');
  const naam = (deel: string) => `t-toilet-0-${deel}`;
  const alleen = (deel: string) =>
    maakOnderdelen(toiletdelen(cabines[0]!, naam).filter(({ sleutel }) => sleutel === naam(deel)), bediening.standen);
  const maat = ({ vorm }: ReturnType<typeof alleen>, as: 'x' | 'y') => {
    vorm.computeBoundingBox();
    return [vorm.boundingBox!.min[as], vorm.boundingBox!.max[as]] as const;
  };
  const [deur, papier] = [alleen('deur'), alleen('vulling')];
  const [dicht, leeg] = [maat(deur, 'x'), maat(papier, 'y')];
  expect(leeg[1] - leeg[0]).toBeLessThan(0.001);
  kamer.openVanBuiten();
  kamer.gooiWeg();
  wacht(2);
  const wijzigingen = bediening.standen.neemWijzigingen();
  deur.werkBij(wijzigingen);
  papier.werkBij(wijzigingen);
  expect(maat(deur, 'x')[0] - dicht[0]).toBeCloseTo(cabines[0]!.deur.breed, 2);
  expect(maat(papier, 'y')[1] - maat(papier, 'y')[0]).toBeGreaterThan(0.03);
});

describe.each(PROEFTREINEN)('coupé van %s', (beeld) => {
  test('elk ding dat je kunt gebruiken doet iets of legt uit waarom niet', () => {
    const { bediening, coupe, wacht } = bouw(beeld);
    const dingen = bediening.bedienbaar.filter(({ id }) => !id.includes('toilet'));
    expect(coupe.bakken.length).toBeGreaterThan(5);
    expect(coupe.noodremmen.length).toBeGreaterThan(1);
    expect(coupe.deurknoppen.length).toBeGreaterThan(5);
    wacht(0.05);
    for (const { id, handelingen, reden, sta } of dingen) {
      if (!id.includes('deurknop')) expect(sta, id).toBeDefined();
      const [eerste] = handelingen();
      if (!eerste) {
        expect(reden?.(), id).toBeTruthy();
        continue;
      }
      bediening.standen.neemWijzigingen();
      eerste.doe();
      expect(bediening.standen.neemWijzigingen().length > 0 || id.includes('deurknop'), id).toBe(true);
    }
  });

  test('bakjes, stopcontacten, hamers en noodremmen hangen vrij van elkaar', () => {
    const { bakken, stopcontacten, hamers, noodremmen, deurknoppen } = bouw(beeld).coupe;
    const vakken = [
      ...bakken.map(({ punt, maat }) => ({ punt, lang: maat[0], hoog: maat[2] })),
      ...stopcontacten.map(({ punt }) => ({ punt, lang: 0.08, hoog: 0.08 })),
      ...hamers.map(({ punt }) => ({ punt, lang: 0.09, hoog: 0.18 })),
      ...noodremmen.map(({ punt }) => ({ punt, lang: 0.13, hoog: 0.17 })),
      ...deurknoppen.filter(({ buiten }) => !buiten).map(({ punt }) => ({ punt, lang: 0.09, hoog: 0.09 })),
    ];
    const botst = vakken.flatMap((a, i) => vakken.slice(i + 1).filter((b) => a.punt[2] * b.punt[2] > 0
      && Math.abs(a.punt[0] - b.punt[0]) < (a.lang + b.lang) / 2 - 0.001
      && Math.abs(a.punt[1] - b.punt[1]) < (a.hoog + b.hoog) / 2 - 0.001));
    expect(botst).toEqual([]);
  });

  test('alles is echt getekend', () => {
    const { bediening, coupe } = bouw(beeld);
    const sleutels = new Set(coupedelen(coupe, 't').map(({ sleutel }) => sleutel));
    for (const soort of ['klaptafel', 'leeslampje', 'stopcontact'] as const) {
      const aantal = coupe[({ klaptafel: 'klaptafels', leeslampje: 'leeslampjes', stopcontact: 'stopcontacten' } as const)[soort]].length;
      for (let i = 0; i < aantal; i++) expect([...sleutels].some((een) => een.startsWith(`t-${soort}-${i}`))).toBe(true);
    }
    // Vanuit het gangpad draait het om de stoel zelf.
    expect(bediening.bedienbaar.filter(({ id }) => /klaptafel|leeslampje|stopcontact/.test(id))).toEqual([]);
    const punten = maakOnderdelen(coupedelen(coupe, 't'), bediening.standen).vorm.getAttribute('position').array;
    expect(punten.every(Number.isFinite)).toBe(true);
  });
});

test('wat je weggooit zit in de bak van de trein, en een schoonmaker leegt hem', () => {
  const { bediening, wacht } = bouw('virm_4');
  const afval = maakAfval();
  bediening.koppelAfval(afval, 'ik');
  const bak = bediening.bedienbaar.find(({ id }) => id === 't-bak-0')!;
  expect(bak.handelingen()[0]!.naam).toBe('Klep openen');
  for (let i = 0; i < 6; i++) {
    afval.pak(afval.laatVallen('beker', bak.sta!()), 'ik');
    expect(bak.handelingen()[0]!.naam).toBe('koffiebeker weggooien');
    bak.handelingen()[0]!.doe();
  }
  wacht(1);
  expect(bediening.standen.van('t-bak-0-vulling')).toBe(1);
  expect(bak.handelingen()).toEqual([]);
  expect(bak.reden!()).toBe('De prullenbak is vol');
  afval.leeg('t-bak-0');
  wacht(1);
  expect(bediening.standen.van('t-bak-0-vulling')).toBe(0);
});

test('de deurknop werkt alleen als de deuren zijn vrijgegeven', () => {
  const { bediening, coupe, deur } = bouw('slt_4');
  const nummer = coupe.deurknoppen.findIndex(({ kant }) => kant === 1);
  const knop = bediening.bedienbaar.find(({ id }) => id === `t-deurknop-${nummer}`)!;
  deur.rijdt = true;
  expect([knop.handelingen().length, knop.reden!()]).toEqual([0, 'De trein rijdt']);
  deur.rijdt = false;
  deur.vrij = false;
  expect([knop.handelingen().length, knop.reden!()]).toEqual([0, 'De trein gaat vertrekken']);
  deur.vrij = true;
  knop.handelingen()[0]!.doe();
  expect(deur.open).toEqual([coupe.deurknoppen[nummer]!.deur]);
  expect(knop.reden!()).toBe('De deur is open');
  const verderop = coupe.deurknoppen.findIndex((een) => een.kant === 1 && een.deur !== coupe.deurknoppen[nummer]!.deur);
  expect(bediening.bedienbaar.find(({ id }) => id === `t-deurknop-${verderop}`)!.handelingen()).toHaveLength(1);
});

test('ook in het tweede rijtuig hoort alles bij de stoel waar je zit', () => {
  const { plan, romp } = proefdeel('virm_4');
  const deel = vindCoupeplekken('virm_4', plan, omtrekVan(romp), (langs, hoogte) => romp.breedteOp(langs, hoogte));
  const [begin, aantal] = [110, plan.stoelen.length];
  const eerste = voegSamen(LEEG, deel, { begin: 0, eersteDeur: 0, eersteStoel: 0 });
  const samen = voegSamen(eerste, deel, { begin, eersteDeur: 6, eersteStoel: aantal });
  const stoelen = [...plan.stoelen, ...plan.stoelen.map((stoel) => ({ ...stoel, langs: stoel.langs + begin }))];
  for (const { stoel, scharnier } of samen.klaptafels) expect(Math.abs(scharnier[0] - stoelen[stoel]!.langs)).toBeLessThan(1);
  for (const { stoel, punt } of [...samen.leeslampjes, ...samen.stopcontacten]) {
    expect(Math.abs(punt[0] - stoelen[stoel]!.langs)).toBeLessThan(0.5);
  }
});

test('tafeltje, lampje en opladen horen bij de stoel waar je zit', () => {
  const { bediening, coupe } = bouw('virm_4');
  const [{ stoel, scharnier }] = coupe.klaptafels as [(typeof coupe.klaptafels)[number]];
  const zitplek = proefdeel('virm_4').plan.stoelen[stoel]!;
  // Het tafeltje zit voor je, op de rug van de stoel ervoor.
  expect((scharnier[0] - zitplek.langs) * zitplek.kijk[0]).toBeGreaterThan(0.2);
  const namen = () => bediening.bijStoel(stoel).map(({ naam }) => naam);
  expect(namen()).toContain('Tafeltje uitklappen');
  bediening.bijStoel(stoel).find(({ naam }) => naam === 'Tafeltje uitklappen')!.doe();
  expect(namen()).toContain('Tafeltje inklappen');
  const raam = coupe.stopcontacten.find((een) => coupe.leeslampjes.some((lamp) => lamp.stoel === een.stoel))!;
  const alle = bediening.bijStoel(raam.stoel);
  expect(alle.map(({ naam }) => naam)).toEqual(expect.arrayContaining(['Leeslampje aan', 'Telefoon opladen']));
  expect(new Set(alle.map(({ id }) => id)).size).toBe(alle.length);
  expect(bediening.bijStoel(9999)).toEqual([]);
});
