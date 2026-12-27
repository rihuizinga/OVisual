import { expect, test } from 'vitest';
import { past, type Omroepgrapje } from '@/lib/gesprek';
import { voorbeeld } from '../voorbeeld';
import { OMROEPGRAPJES } from './grapjes';

const PLAATSEN: Record<string, RegExp> = {
  DT: /\bDelft/, UT: /\bUtrecht/, GD: /\bGouda/, SDM: /\bSchiedam/,
  RTD: /\bRotterdam/, GVC: /\bDen Haag/, ASD: /\bAmsterdam/, LEDN: /\bLeiden/,
};
const tekst = ({ opzet, clou = '' }: Omroepgrapje) => `${opzet} ${clou}`.trim();
const voor = (waar: 'trein' | 'station') => OMROEPGRAPJES.filter(({ plek }) => plek.includes(waar));
const mis = (klopt: (grapje: Omroepgrapje) => boolean) => OMROEPGRAPJES.filter((grapje) => !klopt(grapje)).map(tekst);

test('er zijn er genoeg voor de trein en het station, en geen twee dezelfde', () => {
  expect(voor('trein').length).toBeGreaterThanOrEqual(40);
  expect(voor('station').length).toBeGreaterThanOrEqual(12);
  expect(new Set(OMROEPGRAPJES.map(tekst)).size).toBe(OMROEPGRAPJES.length);
});

test('ze duren kort en zijn zo voor te lezen', () => {
  expect(mis((grapje) => tekst(grapje).length <= 110)).toEqual([]);
  expect(mis((grapje) => !/[\d{}]|\b(NS|bijv|enz|i\.v\.m|ca)\b/.test(tekst(grapje)))).toEqual([]);
});

test('ze kunnen allemaal voorkomen', () => {
  expect(mis(({ als }) => past(als, voorbeeld(als)))).toEqual([]);
});

test('een plaatsnaam hoort altijd bij dat station', () => {
  expect(mis((grapje) => Object.entries(PLAATSEN).every(([code, naam]) =>
    !naam.test(tekst(grapje)) || (grapje.als?.station?.length === 1 && grapje.als.station[0] === code)))).toEqual([]);
});

test('het moment van omroepen hoort bij de trein, en er is voor elk moment iets dat altijd kan', () => {
  expect(mis(({ plek, bij }) => plek.includes('trein') === Boolean(bij))).toEqual([]);
  for (const moment of ['welkom', 'onderweg', 'aankomst']) {
    expect(OMROEPGRAPJES.filter(({ bij, als }) => bij === moment && !als).length, moment).toBeGreaterThanOrEqual(4);
  }
});

test('geen grap over ongelukken, storing, vertraging of mensen op het spoor', () => {
  const ernst = /ongeluk|ongeval|aanrijding|botsing|ontspoor|storing|vertraging|uitval|op het spoor|ambulance|\bdood|\bdik|\blelijk/i;
  expect(mis((grapje) => !ernst.test(tekst(grapje)))).toEqual([]);
});
