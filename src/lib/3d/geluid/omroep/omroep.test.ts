import { expect, test } from 'vitest';
import { maakEtappe, maakStop } from '@/lib/testdata';
import type { Vertrek } from '@/services/ov/types';
import {
  anderSpoor, omroepVoor, rijdtBinnen, staatKlaar, stationsomroepen, treinnaam, valtUit, vertraagd, vertrekt,
} from './stationsomroep';
import { onderwegVertraagd, overstappen, welkom, zoAankomst } from './treinomroep';

// Winter: 14:40 UTC is 15:40 in Nederland.
const GEPLAND = '2026-12-26T14:40:00.000Z';
const na = (min: number, vanaf = GEPLAND) => new Date(Date.parse(vanaf) + min * 60_000).toISOString();

function maakVertrek(extra: Partial<Vertrek> = {}): Vertrek {
  return {
    rit: '2240', naam: 'Intercity', vervoerder: 'NS', bestemming: 'Amsterdam C.',
    via: ['Den Haag HS', 'Leiden C.', 'Haarlem'], richting: null,
    gepland: GEPLAND, verwacht: GEPLAND, spoor: '5b', spoorGewijzigd: false, vervalt: false, meldingen: [], reden: null, opStation: false,
    ...extra,
  };
}

test('binnenkomst: cijfers in beeld, woorden voor de stem', () => {
  const { tekst, spraak } = rijdtBinnen(maakVertrek());
  expect(tekst).toBe('Op spoor 5b komt de Intercity naar Amsterdam Centraal binnen, '
    + 'via Den Haag Hollands Spoor, Leiden Centraal en Haarlem. Blijft u achter de witte lijn tot de trein stilstaat.');
  expect(spraak).toContain('Op spoor vijf b komt');
});

test('zonder spoor, via of bestemming verzint hij niets', () => {
  const kaal = maakVertrek({ spoor: null, via: [], bestemming: 'Onbekend', naam: 'Trein' });
  expect(rijdtBinnen(kaal).tekst).toMatch(/^Zo dadelijk komt de trein binnen\./);
  expect(staatKlaar(kaal).spraak).toBe('De trein is de trein van tien over half vier.');
  expect(vertrekt(kaal).tekst).toMatch(/^De trein vertrekt zo\./);
});

test('noemt via zonder dubbele, zonder de bestemming en hoogstens vier', () => {
  const via = ['Delft', 'Delft', 'A', 'B', 'Amsterdam Centraal', 'C', 'D'];
  expect(staatKlaar(maakVertrek({ via })).tekst).toContain('via Delft, A, B en C.');
  expect(staatKlaar(maakVertrek({ via: ['Delft'] })).tekst).toContain(', via Delft.');
});

test('vertraging met en zonder reden, enkelvoud en meervoud', () => {
  expect(vertraagd(maakVertrek({ verwacht: na(5) })).spraak)
    .toBe('Dames en heren, de Intercity naar Amsterdam Centraal van tien over half vier '
      + 'vertrekt ongeveer vijf minuten later van spoor vijf b.');
  expect(vertraagd(maakVertrek({ verwacht: na(1) })).tekst).toContain('ongeveer één minuut later');
  expect(vertraagd(maakVertrek({ verwacht: na(8), reden: 'storing' })).tekst).toContain('vertrekt door een storing ongeveer acht minuten');
});

test('uitval en spoorwijziging', () => {
  expect(valtUit(maakVertrek({ vervalt: true, reden: 'werk' })).tekst).toBe(
    'Dames en heren, de Intercity naar Amsterdam Centraal van 15:40 rijdt vanwege werkzaamheden niet. '
    + 'Kijk op de borden of in de app voor een andere reis.');
  expect(anderSpoor(maakVertrek({ spoor: '8' })).spraak)
    .toBe('Let op, een ander spoor. De Intercity naar Amsterdam Centraal van tien over half vier vertrekt vandaag van spoor acht.');
  expect(anderSpoor(maakVertrek({ verwacht: na(6) })).tekst).toContain(', ongeveer zes minuten later dan gepland.');
});

test('rond middernacht klopt de tijd', () => {
  const nacht = maakVertrek({ gepland: '2026-12-26T23:00:00.000Z', verwacht: '2026-12-26T23:12:00.000Z' });
  expect(vertraagd(nacht).spraak).toContain('van twaalf uur vertrekt ongeveer twaalf minuten later');
  expect(staatKlaar(maakVertrek({ gepland: '2026-12-26T23:35:00.000Z' })).spraak).toContain('vijf over half één');
});

test('noemt een andere vervoerder wel en NS niet', () => {
  expect(treinnaam({ naam: 'Stoptrein', vervoerder: 'Arriva' })).toBe('stoptrein van Arriva');
  expect(treinnaam({ naam: 'Sprinter', vervoerder: 'NS' })).toBe('Sprinter');
  expect(treinnaam({ naam: 'Snelbus i.p.v. trein', vervoerder: 'NS' })).toBe('snelbus in plaats van de trein');
});

test('kiest per trein het nieuws dat nu telt', () => {
  const nu = (min: number) => Date.parse(GEPLAND) - min * 60_000;
  expect(omroepVoor(maakVertrek(), nu(5))).toBeNull();
  expect(omroepVoor(maakVertrek({ vervalt: true }), nu(45))).toBeNull();
  expect(omroepVoor(maakVertrek({ vervalt: true }), nu(20))?.tekst).toContain('niet');
  expect(omroepVoor(maakVertrek({ opStation: true }), nu(4))?.tekst).toContain('De trein op spoor 5b is de Intercity');
  expect(omroepVoor(maakVertrek({ opStation: true }), nu(1))?.tekst).toContain('vertrekt zo');
  expect(omroepVoor(maakVertrek(), nu(-3))).toBeNull();
  expect(omroepVoor(maakVertrek({ verwacht: '' }), nu(1))).toBeNull();
  expect(omroepVoor(maakVertrek({ verwacht: na(2) }), nu(5))).toBeNull();
});

test('zet uitval voor vertraging', () => {
  const bord = [maakVertrek({ verwacht: na(5) }), maakVertrek({ rit: '9', vervalt: true })];
  const [eerst, dan] = stationsomroepen(bord, Date.parse(GEPLAND) - 600_000);
  expect(eerst?.onderwerp).toBe('rit:9');
  expect(dan?.onderwerp).toBe('rit:2240');
});

const etappe = maakEtappe(maakStop('Delft', '14:40'), maakStop('Leiden C.', '15:05'), {
  richting: 'Amsterdam Centraal', tussenstops: [maakStop('Den Haag HS', '14:48')], uitstapzijde: 'rechts', ritnummer: '2240',
});

test('welkom met groet, stops en eindpunt', () => {
  expect(welkom(etappe).tekst).toBe('Goedemiddag en welkom in de Intercity naar Amsterdam Centraal. '
    + 'We stoppen onder meer in Den Haag Hollands Spoor en Leiden Centraal. Een prettige reis.');
  const nacht = maakEtappe(maakStop('Delft', '23:30'), maakStop('Rotterdam C.', '23:45'));
  expect(welkom(nacht).tekst).toBe('Goedenacht en welkom in de Intercity naar Rotterdam Centraal. Een prettige reis.');
});

test('noemt de uitstapzijde alleen waar die bekend is', () => {
  expect(zoAankomst(etappe, etappe.aankomst).tekst).toBe('We komen zo aan in Leiden Centraal. Uitstappen kan aan de rechterkant.');
  expect(zoAankomst(etappe, etappe.tussenstops[0]!).tekst).toBe('We komen zo aan in Den Haag Hollands Spoor.');
});

test('overstappen: alleen echte, haalbare treinen en niet je eigen', () => {
  const aan = etappe.aankomst.verwacht;
  const op = (min: number, extra: Partial<Vertrek>) => maakVertrek({ verwacht: na(min, aan), gepland: na(min, aan), ...extra });
  const bord = [
    op(12, { rit: 'c', naam: 'Sprinter', bestemming: 'Hoorn', spoor: '4a' }), op(6, { rit: 'b', bestemming: 'Utrecht C.', spoor: '8' }),
    op(1, { rit: 'd', bestemming: 'Te krap' }), op(5, { rit: '2240', bestemming: 'Eigen' }),
    op(8, { rit: 'e', bestemming: 'Uitval', vervalt: true }),
    op(36, { rit: 'f', bestemming: 'Te laat' }), op(20, { rit: 'g', bestemming: 'Utrecht C.' }),
  ];
  expect(overstappen(etappe.aankomst, bord, '2240').map(({ rit }) => rit)).toEqual(['b', 'c']);
  expect(zoAankomst(etappe, etappe.aankomst, { vertrekken: bord }).spraak).toContain(
    'U kunt overstappen op de Intercity naar Utrecht Centraal van elf over vier op spoor acht en de Sprinter naar Hoorn van '
    + 'dertien voor half vijf op spoor vier a.');
});

test('eindpunt en vertraging onderweg', () => {
  const heel = { ...etappe, richting: 'Leiden Centraal' };
  expect(zoAankomst(heel, heel.aankomst).tekst).toContain('Dit is het eindpunt van deze trein.');
  expect(onderwegVertraagd(etappe, etappe.aankomst)).toBeNull();
  const laat = { ...etappe.aankomst, verwacht: na(7, etappe.aankomst.gepland) };
  expect(onderwegVertraagd(etappe, laat)?.spraak)
    .toBe('Dames en heren, we rijden ongeveer zeven minuten later dan gepland. '
      + 'We verwachten om twaalf over vier in Leiden Centraal te zijn.');
});

test('teksten hebben geen dubbele spaties, gaten of haperende leestekens', () => {
  for (const spoor of [null, '1', '12b']) for (const via of [[], ['Delft']]) for (const bestemming of ['Onbekend', 'Breda']) {
    const vertrek = maakVertrek({ spoor, via, bestemming, verwacht: na(4) });
    for (const maak of [rijdtBinnen, staatKlaar, vertrekt, vertraagd, valtUit, anderSpoor]) {
      const { tekst, spraak } = maak(vertrek);
      expect(tekst + spraak).not.toMatch(/ {2}| [.,]|undefined|null|NaN|\.\./);
      expect(tekst).toMatch(/^[A-Z].*[.?]$/);
      expect(spraak).not.toMatch(/\d/);
    }
  }
});
