// @vitest-environment node
import { expect, test } from 'vitest';
import type { Etappe, Halte, Reis } from '../src/services/ov/types.ts';
import { plekVanHalte, zoekHaltes } from './haltes/zoekHaltes.ts';
import { mengHaltes, voegSamen, zonderVertrokken } from './planReis.ts';

const reis = (id: string, soort: Etappe['soort'], vertrek: string, aankomst: string, haalbaar = true) =>
  ({ id, haalbaar, etappes: [{ soort, vertrek: { verwacht: vertrek }, aankomst: { verwacht: aankomst } }] }) as unknown as Reis;
const ids = (reizen: Reis[]) => reizen.map(({ id }) => id);

test('voegt snellere reizen met metro toe en laat dubbele treinreizen weg', () => {
  const ns = [reis('ns1', 'trein', '10:05', '10:25'), reis('ns2', 'trein', '10:20', '10:40')];
  const alles = [
    reis('trein', 'trein', '10:05', '10:25'), reis('traag', 'bus', '10:00', '10:30'), reis('metro', 'metro', '10:10', '10:26'),
  ];
  expect(ids(voegSamen(ns, alles))).toEqual(['ns1', 'metro', 'ns2']);
});

test('een vervallen trein verdringt de bus niet', () => {
  const ns = [reis('ns', 'trein', '10:05', '10:25', false)];
  expect(ids(voegSamen(ns, [reis('bus', 'bus', '10:00', '10:40')]))).toEqual(['bus', 'ns']);
});

test('laat treinen weg die al vertrokken zijn, behalve als je op aankomst zoekt', () => {
  const reizen = [reis('weg', 'trein', '2026-12-26T09:13:00.000Z', ''), reis('nog niet', 'trein', '2026-12-26T09:26:00.000Z', '')];
  const moment = '2026-12-26T10:23:00+01:00';
  expect(ids(zonderVertrokken(reizen, { moment, aankomst: false }))).toEqual(['nog niet']);
  expect(zonderVertrokken(reizen, { moment, aankomst: true })).toHaveLength(2);
});

test('vindt de bekendste halte eerst, met een plek die de planner begrijpt', () => {
  const [dam] = zoekHaltes('dam', 3);
  expect(dam).toMatchObject({ naam: 'Amsterdam, Dam', soorten: ['tram', 'bus'] });
  expect(plekVanHalte(dam!.id)).toMatchObject({ lat: expect.closeTo(52.373, 2) as number });
  expect(plekVanHalte('UT')).toBeNull();
  expect(zoekHaltes('amsterdam c', 1)[0]!.naam).toBe('Amsterdam, Centraal Station');
});

test('zet een station voorop, behalve als alleen een halte precies zo heet', () => {
  const halte = (naam: string): Halte => ({ id: naam, naam, toelichting: null, soorten: [] });
  const namen = (tekst: string, stations: string[], haltes: string[]) =>
    mengHaltes(tekst, stations.map(halte), haltes.map(halte)).map(({ naam }) => naam);
  const dam = namen('dam', ['Hamburg Dammtor'], ['Amsterdam, Dam', 'Damwoude, Dorp']);
  expect(dam).toEqual(['Amsterdam, Dam', 'Hamburg Dammtor', 'Damwoude, Dorp']);
  expect(namen('utr', ['Utrecht Centraal'], ['Utrecht, Neude'])[0]).toBe('Utrecht Centraal');
});
