import { expect, test } from 'vitest';
import { kiesGesprek, leegGeheugen, past, type Gesprek, type Omgeving, type Persoon, type Voorwaarden } from '@/lib/gesprek';
import { laadGesprekken, laadLosseZinnen, laadUitwisselingen } from './index';
import { voorbeeld } from './voorbeeld';

interface Woord {
  zoek: RegExp;
  /** Wat er over iemands situatie bekend moet zijn om dit te mogen zeggen. */
  mits: (als: Voorwaarden) => unknown;
  /** Bewust zonder voorwaarde: de reden, met de gesprekken waar die voor geldt. */
  behalve?: Record<string, string>;
}

/** Gaat het over wat hier en nu te zien is, dan hoort er een voorwaarde bij. Een verhaal van thuis klopt overal. */
const WOORDEN: Record<string, Woord> = {
  roltrap: {
    zoek: /roltrap|leuning|\btreden?\b|\btree\b/i,
    mits: ({ bij, plek }) => bij === 'roltrap' || plek?.includes('toren'),
    behalve: {
      'een trap of ladder in een verhaal': 'bewaren-of-weggooien pas-gestopt zes-jaar-niet-gebeld toren-beklimmen glazenwasser',
      'een vergelijking of een opname': 'geluidenvanger fiets-met-pensioen',
      'de treden van een kerktoren': 'toerist-nieuwe-kerk',
    },
  },
  trap: {
    zoek: /\btrap(pen)?\b/i,
    mits: ({ bij, gebeurt }) => bij === 'trap' || bij === 'roltrap' || gebeurt === 'kinderwagenTrap',
    behalve: {
      'een trap in een verhaal of bij iemand thuis':
        'geluidenvanger hond-aan-het-werk pas-gestopt drumbuur kind-verhuist taart-reunie storingsmonteur '
        + 'pudding-wordt-oud toren-beklimmen',
      'trappen op de fiets, of een vergelijking': 'vouwfiets tandem fiets-met-pensioen mooiste-woord',
      'erin trappen': 'stad-regenplas',
    },
  },
  bank: {
    zoek: /\bbank(je)?\b/i,
    mits: ({ bij, houding }) => bij === 'bank' || houding?.includes('zit'),
    behalve: {
      'een bank thuis of ergens anders':
        'hond-aan-het-werk kind-verhuist honderd-waaroms trampoline-storm halte-gemist alle-stations hond-uit-asiel eindpunten '
        + 'vakantie-met-dobbelsteen annelies-in-de-trein katten-weggeven schoonmaakster delft-kerstboom-lampjes '
        + 'weg-scheve-kerk weg-weer-bij-verkeerde-kerk',
      'verzonnen, of juist niet op een bank': 'geheim-agent duif-op-het-perron raad-de-reiziger agent-op-pad',
    },
  },
  bord: {
    zoek: /\b(dat|dit|het) bord\b/i,
    mits: ({ bij }) => bij === 'bord',
    behalve: {
      'een bord in een verhaal': 'blauwschilder toetje-eerst losse-tand tandem ineke-neemt-afscheid terug-uit-finland',
      'het bord waar de soep in zat': 'terras-wiebeltafel',
    },
  },
  koffer: {
    zoek: /koffers?\b/i,
    mits: ({ heeft }) => heeft === 'koffer',
    behalve: { 'de koffer van een ander, of thuis': 'rolstoel-uitzicht op-het-gehoor drummen-voor-de-wit naar-finland' },
  },
  tas: {
    zoek: /\b(deze|mijn|je) tas\b/i,
    mits: ({ heeft }) => heeft === 'tas',
    behalve: {
      'de tas is hier niet, of het was toen': 'halte-gemist katten-weggeven keeper',
      'de tas van de speler; die krijgt er standaard een': 'pas-gestopt',
    },
  },
  zitten: {
    zoek: /\bik zit (nu |zo )?hier\b|\bhier (blijven )?zitten\b|\bnaast (je|jou|me|mij) (komen )?zitten\b|op schoot/i,
    mits: ({ houding }) => houding?.includes('zit'),
    behalve: { 'roept een kind dat zich verstopt': 'geheim-agent', 'iemand anders, thuis': 'brieven-in-bad' },
  },
  staan: {
    zoek: /\bik sta\b|\bnaast (je|jou|me|mij) (komen )?staan\b|\bhier staan\b|\bwe staan hier\b/i,
    mits: ({ houding, gebeurt }) => (houding && !houding.includes('zit')) || gebeurt,
    behalve: {
      'staat ergens anders, in een verhaal':
        'vogelaar bas-in-het-koor boer-en-regen engeltje-bellen zes-reizen-verder eerste-stapje laatste-dienst gele-lichtvlek '
        + 'delft-stadhuis-trouwen',
      'beeldspraak': 'hittegolf',
    },
  },
};

const lijst = await laadGesprekken();
/** Alles wat iemand hier zegt. Een weerzien is later en ergens anders, dus dat telt niet mee. */
const tekst = ({ knopen }: Gesprek) => Object.values(knopen)
  .flatMap(({ zegt, keuzes }) => [...zegt, ...keuzes.flatMap(({ tekst, reactie }) => [tekst, reactie ?? ''])]).join('\n');
const uitzonderingen = ({ behalve = {} }: Woord) => Object.values(behalve).flatMap((ids) => ids.split(' '));

test.each(Object.entries(WOORDEN))('wie het hier over %s heeft, kan dat ook echt', (_, woord) => {
  // Personeel staat op een vaste plek die bij het gesprek past.
  const zonder = lijst.filter((deel) => !deel.rol && woord.zoek.test(tekst(deel)) && !woord.mits(deel.als ?? {})).map(({ id }) => id);
  expect(zonder.sort()).toEqual(uitzonderingen(woord).sort());
});

test('ook losse zinnen en gesprekjes van anderen kloppen met wat je ziet', async () => {
  const kort = [
    ...(await laadLosseZinnen()), ...(await laadUitwisselingen()).map(({ als, regels }) => ({ als, tekst: regels.join('\n') })),
  ];
  const mis = Object.values(WOORDEN).flatMap(({ zoek, mits }) => kort.filter(({ als = {}, tekst }) => zoek.test(tekst) && !mits(als)));
  // Deze gaan over een trap of bank thuis, in de trein, of van vroeger.
  expect(mis.map(({ tekst }) => tekst.split('\n')[0])).toEqual([
    'Hij zei dus: ik neem de trap wel.', 'Schoenen uit, bank op, deur dicht. Bijna.',
    'Er ligt een handschoen op de bank. Hij zwaait een beetje.', 'Heb jij het gas uitgedaan?', 'Waar komt de bank?',
    'Waar is het bankje van vroeger?',
  ]);
});

const ROLTRAP = lijst.filter(({ id }) => id === 'bang-voor-roltrap');
const IEMAND: Persoon = { id: 'a', leeftijd: 'volwassen', aard: 'verlegen' };
const HIER: Omgeving = { ...voorbeeld(), plek: 'perron' };

test('over de roltrap praat alleen wie er staat of loopt', () => {
  const krijgt = (nu: Partial<Omgeving>) => kiesGesprek(ROLTRAP, { ...HIER, ...nu }, IEMAND, leegGeheugen()) !== null;
  expect(krijgt({ bij: ['roltrap'], houding: 'staat' })).toBe(true);
  expect(krijgt({ bij: ['roltrap'], houding: 'loopt' })).toBe(true);
  expect(krijgt({ bij: ['roltrap', 'bank'], houding: 'zit' })).toBe(false);
  expect(krijgt({ bij: ['bank'], houding: 'staat' })).toBe(false);
  expect(krijgt({})).toBe(false);
});

test('wie zit, vraagt nooit om te komen staan, en er blijft genoeg te vertellen', () => {
  const zit = lijst.filter(({ als, rol }) => !rol && past(als, { ...HIER, bij: ['bank'], houding: 'zit', heeft: [] }));
  expect(zit.length).toBeGreaterThan(60);
  expect(zit.some(({ als }) => als?.houding && !als.houding.includes('zit'))).toBe(false);
});
