import { beforeEach, expect, test } from 'vitest';
import type { Plattegrond } from '@/services/ov/types';
import { beginRoute, maakDrukte, volgRoute, type Omstander } from '../../navigatie';
import { poortmaat, voorbij } from '../../navigatie/vloeren/poort';
import kaart from '../../station/delft/testkaart.json';
import { STIL } from '../bediening';
import { bouwStationsplaats } from '../plaats/stationsplaats';
import { maakSpeler } from '../speler';
import type { Stand, Vloer } from '../typen';
import { kiesDing } from './kiesDing';
import { ANDERE_KANT, CHECK_EERST_IN, CHECK_EERST_UIT, maakPoortgang, WAS_NIET_IN } from './poortgang';
import { IN_DE_WEG, type Springhouding } from './springen';
import { SPRING, ZONDER_KAART } from './zonderKaart';

const plattegrond = kaart as unknown as Plattegrond;
const VOORUIT = { opzij: 0, vooruit: 1, rennen: false };

/** Een vers station met een speler, bediend zoals in de app. */
function begin() {
  const { wereld, navigatie } = bouwStationsplaats({ code: 'DT', naam: 'Delft', plattegrond, voorzieningen: [] });
  const poortjes = wereld.vloeren.filter(({ poort, id }) => poort && wereld.bedienbaar!.some((ding) => ding.id === `${id}-in`));
  const ding = (id: string) => wereld.bedienbaar!.find((een) => een.id === id)!;
  const enkel = poortjes.filter(({ poort }) => !poort!.beide);
  // De ingang van een poortje dat alleen naar binnen werkt, is de kant waar 'in' iets kan.
  const naarBinnen = enkel.find(({ id }) => ding(`${id}-in`).handelingen().length > 0)!;
  const naarBuiten = enkel.find(({ id }) => ding(`${id}-in`).handelingen().length === 0)!;
  const berichten: string[] = [];
  const alarmen: number[] = [];
  const anderen: Omstander[] = [];
  const drukte = maakDrukte();
  const voor = ({ id }: Vloer, kant: 'in' | 'uit'): Stand => ding(`${id}-${kant}`).sta!();
  function zet(plek: Stand) {
    const speler = maakSpeler(plek);
    const gang = maakPoortgang({
      station: wereld, speler, drukte: () => drukte,
      bijAlarm: ({ x }) => void alarmen.push(x), bijBericht: (tekst) => void berichten.push(tekst),
    });
    const beelden: Springhouding[] = [];
    const met = { navigatie, liften: wereld.liften, landing: () => null, zweefhoogte: 45, poorten: gang.poorten, magStap: gang.magStap };
    const speel = (sec: number, stuur = STIL) => {
      for (let t = 0; t < sec; t += 0.05) {
        drukte.zet(anderen);
        const houding = gang.spring(0.05, speler.ververs(0.05, stuur, plek.hoek, 5, met), stuur.vooruit !== 0);
        beelden.push(houding);
        gang.ververs(0.05, houding.snelheid, stuur.vooruit > 0);
        wereld.ververs(0.05, speler.stand());
      }
    };
    speel(0.1);
    const spring = (id: string) => gang.bedienbaar.find((een) => een.id === id)!.handelingen().find(({ naam }) => naam === SPRING);
    return { speler, gang, speel, beelden, spring };
  }
  const doe = (id: string, naam: string) => ding(id).handelingen().find((een) => een.naam === naam)!.doe();
  return { wereld, navigatie, naarBinnen, naarBuiten, poortjes, berichten, alarmen, anderen, voor, zet, doe, ding };
}

let proef: ReturnType<typeof begin>;
beforeEach(() => void (proef = begin()));

const erin = (vloer: Vloer, { x, z }: Stand) => {
  const maat = poortmaat(vloer);
  return ((x - maat.x) * maat.rx + (z - maat.z) * maat.rz) > 0;
};

test('een dicht poortje houdt je tegen en zegt één keer dat je moet inchecken', () => {
  const { naarBinnen, voor, zet, berichten, wereld } = proef;
  const { speler, speel } = zet(voor(naarBinnen, 'in'));
  speel(3, VOORUIT);
  expect(erin(naarBinnen, speler.stand())).toBe(false);
  expect(berichten).toEqual([CHECK_EERST_IN]);
  expect(wereld.poorten!.ingecheckt()).toBe(false);
});

test('na inchecken gaat het open en loop je door; daarbinnen kom je er zo weer uit', () => {
  const { naarBinnen, naarBuiten, voor, zet, doe, ding, berichten, wereld } = proef;
  const heen = zet(voor(naarBinnen, 'in'));
  expect(heen.gang.lezer()).toBeUndefined();
  doe(`${naarBinnen.id}-in`, 'Inchecken');
  // Je houdt je telefoon voor de lezer tot je er langs bent.
  expect(heen.gang.lezer()).toEqual(ding(`${naarBinnen.id}-in`).plek());
  heen.speel(2.5, VOORUIT);
  expect(erin(naarBinnen, heen.speler.stand())).toBe(true);
  expect(heen.gang.ingecheckt()).toBe(true);
  heen.gang.opruimen();
  const terug = zet(voor(naarBuiten, 'uit'));
  terug.speel(2, VOORUIT);
  expect(berichten).toEqual([CHECK_EERST_UIT]);
  doe(`${naarBuiten.id}-uit`, 'Uitchecken');
  terug.speel(2.5, VOORUIT);
  expect(erin(naarBuiten, terug.speler.stand())).toBe(true);
  expect(wereld.poorten!.ingecheckt()).toBe(false);
});

test('je glipt niet achter een ander aan door een open poortje', () => {
  const { naarBinnen, voor, zet, wereld } = proef;
  const plek = voor(naarBinnen, 'in');
  const { speler, speel } = zet(plek);
  wereld.poorten!.gaDoor(naarBinnen, { plek });
  speel(0.5);
  expect(naarBinnen.open!()).toBe(true);
  speel(2, VOORUIT);
  expect(erin(naarBinnen, speler.stand())).toBe(false);
});

test('bij een rood kruis staat er waarom, en een tik kiest een poortje waar je wel door mag', () => {
  const { naarBuiten, voor, zet, berichten, ding } = proef;
  const { gang, speel } = zet(voor(naarBuiten, 'in'));
  speel(2, VOORUIT);
  expect(berichten).toEqual([ANDERE_KANT]);
  const keuze = gang.bedoelt(ding(`${naarBuiten.id}-in`));
  expect(keuze.id).toMatch(/-in$/);
  expect(keuze.handelingen().map(({ naam }) => naam)).toContain('Inchecken');
});

test('wie op het perron landde zonder inchecken, mag er toch uit en hoort waarom', () => {
  const { naarBuiten, voor, zet, doe, berichten } = proef;
  const { speler, speel } = zet(voor(naarBuiten, 'uit'));
  doe(`${naarBuiten.id}-uit`, 'Poortje openen');
  speel(2.5, VOORUIT);
  expect(berichten).toEqual([WAS_NIET_IN]);
  expect(erin(naarBuiten, speler.stand())).toBe(true);
});

test('wie ingecheckt met de trein aankomt, checkt hier gewoon uit', () => {
  const { naarBuiten, voor, zet, doe, berichten } = proef;
  const { speler, speel, gang } = zet(voor(naarBuiten, 'uit'));
  gang.neemOver(true);
  speel(0.1, STIL);
  expect(gang.ingecheckt()).toBe(true);
  doe(`${naarBuiten.id}-uit`, 'Uitchecken');
  speel(2.5, VOORUIT);
  expect(berichten).toEqual([]);
  expect(gang.ingecheckt()).toBe(false);
  expect(erin(naarBuiten, speler.stand())).toBe(true);
});

test('de knop hoort bij het poortje waar je voor staat, ook als je iets naast het midden staat', () => {
  const { poortjes, ding, voor, navigatie, wereld } = proef;
  const mis = poortjes.flatMap((vloer) => {
    const sta = voor(vloer, 'in');
    if (ding(`${vloer.id}-in`).handelingen().length === 0) return [];
    return [-0.15, 0, 0.15].flatMap((opzij) => {
      const ik = { ...sta, x: sta.x + Math.cos(sta.hoek) * opzij, z: sta.z + Math.sin(sta.hoek) * opzij };
      const keuze = kiesDing(wereld.bedienbaar!, ik, navigatie, null)?.id;
      return keuze === `${vloer.id}-in` ? [] : [`${vloer.id} ${opzij}: ${keuze}`];
    });
  });
  expect(mis).toEqual([]);
});

test('wie ingecheckt wegvliegt, is stil uitgecheckt en kan later gewoon weer inchecken', () => {
  const { naarBinnen, voor, zet, doe, berichten, ding, wereld } = proef;
  const { speler, gang, speel } = zet(voor(naarBinnen, 'in'));
  doe(`${naarBinnen.id}-in`, 'Inchecken');
  speel(0.2);
  expect(gang.ingecheckt()).toBe(true);
  speler.ververs(0.05, STIL, 0, 60, { navigatie: proef.navigatie, landing: () => null, zweefhoogte: 45 });
  expect(speler.bezig()).toBe('vliegen');
  gang.ververs(0.05, 0, false);
  wereld.ververs(0.05, speler.stand());
  expect(gang.ingecheckt()).toBe(false);
  expect(berichten).toEqual([]);
  expect(ding(`${naarBinnen.id}-in`).handelingen().map(({ naam }) => naam)).toContain('Inchecken');
});

test('zonder poortjes ben je uitgecheckt zodra je het station uit loopt, en niet eerder', () => {
  const { wereld } = proef;
  const open = { ...wereld, vloeren: wereld.vloeren.filter(({ poort }) => !poort) };
  const deur = wereld.plekken.find(({ soort }) => soort === 'ingang')!;
  const speler = maakSpeler({ ...deur, x: deur.x + 12, hoek: 0 });
  const gang = maakPoortgang({ station: open, speler, bijBericht: () => {} });
  gang.neemOver(true);
  gang.ververs(0.1, 1, true);
  expect(gang.ingecheckt()).toBe(true);
  speler.verplaats({ ...deur, hoek: 0 });
  gang.ververs(0.1, 1, true);
  expect(gang.ingecheckt()).toBe(false);
});

test('met poortjes check je zelf uit, ook vlak bij de deur', () => {
  const deur = proef.wereld.plekken.find(({ soort }) => soort === 'ingang')!;
  const { gang } = proef.zet({ ...deur, hoek: 0 });
  gang.neemOver(true);
  gang.ververs(0.1, 0, false);
  expect(gang.ingecheckt()).toBe(true);
});

/** Hoe ver je voorbij het midden bent, gezien vanaf de kant waar je begon. */
const verder = (vloer: Vloer, van: Stand, nu: Stand) => voorbij(poortmaat(vloer), nu) * -Math.sign(voorbij(poortmaat(vloer), van));

test('over elk dicht poortje kun je springen: het blijft dicht, het alarm gaat één keer en je bent niet ingecheckt', () => {
  const { voor, zet, berichten, alarmen, poortjes, navigatie } = proef;
  let gesprongen = 0;
  for (const vloer of poortjes) {
    for (const kant of ['in', 'uit'] as const) {
      berichten.length = alarmen.length = 0;
      const van = voor(vloer, kant);
      const { speler, gang, speel, beelden, spring } = zet(van);
      const keuze = spring(`${vloer.id}-${kant}`);
      if (!keuze) {
        gang.opruimen();
        continue;
      }
      gesprongen++;
      keuze.doe();
      for (let t = 0; t < 2.6; t += 0.05) {
        speel(0.05);
        expect(vloer.open!()).toBe(false);
      }
      expect(verder(vloer, van, speler.stand())).toBeGreaterThan(poortmaat(vloer).diep);
      expect(navigatie.vloerBij(speler.stand())).not.toBeNull();
      expect(gang.ingecheckt()).toBe(false);
      expect(gang.bedienbaar.find((een) => een.id === `${vloer.id}-${kant}`)!.voorbij!()).toBe(true);
      expect([alarmen.length, berichten]).toEqual([1, [ZONDER_KAART]]);
      // Nooit een ruk: van beeld tot beeld hooguit een halve meter.
      const rukken = beelden.slice(1).map((nu, i) => Math.hypot(nu.x - beelden[i]!.x, nu.z - beelden[i]!.z));
      expect(Math.max(...rukken)).toBeLessThan(0.35);
      expect(beelden.filter(({ sprong }) => sprong).length).toBeGreaterThan(15);
      expect(beelden.at(-1)!.sprong).toBeUndefined();
      // Daarna loop je gewoon weer zelf.
      const na = speler.stand();
      speel(0.3, VOORUIT);
      expect(Math.hypot(speler.stand().x - na.x, speler.stand().z - na.z)).toBeGreaterThan(0.3);
      gang.opruimen();
    }
  }
  expect(gesprongen).toBeGreaterThan(8);
});

test('wie ingecheckt is, krijgt de sprong niet aangeboden', () => {
  const { naarBuiten, voor, zet, wereld } = proef;
  const { spring } = zet(voor(naarBuiten, 'uit'));
  expect(spring(`${naarBuiten.id}-uit`)).toBeDefined();
  wereld.poorten!.neemReisOver(true);
  expect(spring(`${naarBuiten.id}-uit`)).toBeUndefined();
});

test('staat er iemand waar je neerkomt, dan spring je niet; ga je zelf lopen, dan zie je ervan af', () => {
  const { naarBinnen, voor, zet, berichten, alarmen, anderen } = proef;
  const van = voor(naarBinnen, 'in');
  const { speler, speel, beelden, spring } = zet(van);
  const { x, z, rx, rz } = poortmaat(naarBinnen);
  anderen.push({ plek: { x: x + rx * 1.4, y: van.y, z: z + rz * 1.4 }, vx: 0, vz: 0 });
  spring(`${naarBinnen.id}-in`)!.doe();
  speel(5);
  expect(berichten).toEqual([IN_DE_WEG]);
  expect(beelden.some(({ sprong }) => sprong)).toBe(false);
  anderen.length = 0;
  spring(`${naarBinnen.id}-in`)!.doe();
  speel(0.2);
  speel(0.1, { opzij: 0, vooruit: -1, rennen: false });
  speel(2);
  expect(alarmen).toEqual([]);
  expect(verder(naarBinnen, van, speler.stand())).toBeLessThan(0);
});

test('vlak achter een ander glip je mee; met te veel afstand gaat het poortje voor je neus dicht', () => {
  for (const afstand of [0.8, 3.5]) {
    proef = begin();
    const { naarBinnen, voor, zet, berichten, alarmen, anderen, navigatie, wereld } = proef;
    const van = voor(naarBinnen, 'in');
    const { rx, rz } = poortmaat(naarBinnen);
    const achter = { ...van, x: van.x - rx * afstand, z: van.z - rz * afstand };
    const { speler, gang, speel } = zet(achter);
    const ander = beginRoute(van, [van, { ...van, x: van.x + rx * 6, z: van.z + rz * 6 }], 1.3, van.hoek);
    anderen.push(ander);
    for (let t = 0; t < 7; t += 0.05) {
      volgRoute(navigatie, ander, 0.05, undefined, wereld.liften, gang.poorten);
      const vlakbij = Math.hypot(ander.plek.x - speler.stand().x, ander.plek.z - speler.stand().z) < afstand;
      speel(0.05, vlakbij ? STIL : VOORUIT);
    }
    const mee = afstand < 1;
    expect([afstand, erin(naarBinnen, speler.stand())]).toEqual([afstand, mee]);
    expect(alarmen).toHaveLength(mee ? 1 : 0);
    expect(gang.ingecheckt()).toBe(false);
    if (mee) expect(berichten).toEqual([ZONDER_KAART]);
  }
});

test('een route die vanzelf loopt, checkt gewoon in en springt of glipt nooit', () => {
  const { naarBinnen, voor, zet, alarmen } = proef;
  const van = voor(naarBinnen, 'in');
  const { rx, rz } = poortmaat(naarBinnen);
  const { speler, gang, speel, beelden } = zet(van);
  speler.volg([{ ...van, x: van.x + rx * 5, z: van.z + rz * 5 }], { metKaart: true });
  speel(4);
  expect(erin(naarBinnen, speler.stand())).toBe(true);
  expect([gang.ingecheckt(), alarmen, beelden.some(({ sprong }) => sprong)]).toEqual([true, [], false]);
});
