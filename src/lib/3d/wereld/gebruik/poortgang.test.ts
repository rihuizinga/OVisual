import { beforeEach, expect, test } from 'vitest';
import type { Plattegrond } from '@/services/ov/types';
import { poortmaat } from '../../navigatie/vloeren/poort';
import kaart from '../../station/delft/testkaart.json';
import { STIL } from '../bediening';
import { bouwStationsplaats } from '../plaats/stationsplaats';
import { maakSpeler } from '../speler';
import type { Stand, Vloer } from '../typen';
import { kiesDing } from './kiesDing';
import { ANDERE_KANT, CHECK_EERST_IN, CHECK_EERST_UIT, maakPoortgang, WAS_NIET_IN } from './poortgang';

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
  const voor = ({ id }: Vloer, kant: 'in' | 'uit'): Stand => ding(`${id}-${kant}`).sta!();
  function zet(plek: Stand) {
    const speler = maakSpeler(plek);
    const gang = maakPoortgang({ station: wereld, speler, bijBericht: (tekst) => void berichten.push(tekst) });
    const met = { navigatie, liften: wereld.liften, landing: () => null, zweefhoogte: 45, poorten: gang.poorten, magStap: gang.magStap };
    const speel = (sec: number, stuur = STIL) => {
      for (let t = 0; t < sec; t += 0.05) {
        const { snelheid } = speler.ververs(0.05, stuur, plek.hoek, 5, met);
        gang.ververs(0.05, snelheid, stuur.vooruit > 0);
        wereld.ververs(0.05, speler.stand());
      }
    };
    speel(0.1);
    return { speler, gang, speel };
  }
  const doe = (id: string, naam: string) => ding(id).handelingen().find((een) => een.naam === naam)!.doe();
  return { wereld, navigatie, naarBinnen, naarBuiten, poortjes, berichten, voor, zet, doe, ding };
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
