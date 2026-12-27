import { describe, expect, it } from 'vitest';
import centrum from '@/services/omgeving/kaarten/DT-centrum.json';
import dichtbij from '@/services/omgeving/kaarten/DT.json';
import { pakUit, type IngepakteGrond } from '../../../wegen/inpakken';
import type { Wegdeel } from '../../../wegen/grond';
import { busbanenBij, voertuigroutesBij } from '../../bus/busbanen';
import { voltooi } from '../../navigatie/werk';
import { ligtOp } from '../../omgeving/straat/kaart/zoekGrond';
import type { Punt } from '../../spoor/spoorpad';
import { maakProjectie } from '../../spoor/wereld';
import { voetVan, werkGeparkeerd, zonderBotsing } from './parkeer';
import { afstandTot, hoeken, raken } from './rechthoek';

const midden = dichtbij.plattegrond.station;
const naar = maakProjectie(midden);
const wegdelen = [dichtbij, centrum].flatMap((een) => pakUit(een.grond as unknown as IngepakteGrond).wegdelen);
const grond = (x: number) => x * 0.01;
const routes = voertuigroutesBij('DT', midden);
const maak = () => voltooi(werkGeparkeerd({ kaart: { wegdelen }, naar, bezet: busbanenBij('DT', midden), routes, grond }));
const autos = maak();
const ringen = ({ randen }: Wegdeel) => randen.map((rand) => rand.map((punt) => naar(punt)));

/** Alle stukken weg van een soort die onder een hoek van een auto liggen. */
function onderAutos(soort: RegExp, inzet: number) {
  const vlakken = wegdelen.filter(({ functie, hoogte }) => soort.test(functie ?? '') && hoogte === 0).map(ringen);
  return autos.filter((auto) => hoeken(voetVan(auto), -inzet).some((punt) => vlakken.some((vlak) => ligtOp(punt, vlak))));
}

describe('geparkeerde auto\'s in Delft', () => {
  it('staan er genoeg, en elke keer hetzelfde', () => {
    expect(autos.length).toBeGreaterThan(600);
    expect(maak()).toEqual(autos);
    expect(new Set(autos.map(({ id }) => id)).size).toBe(autos.length);
  });

  it('staan nergens door elkaar', () => {
    const voeten = autos.map(voetVan);
    const paren = voeten.flatMap((a, i) => voeten.slice(i + 1).filter((b) => raken(a, b)));
    expect(paren).toHaveLength(0);
  });

  it('staan met hun midden in een parkeervak en nooit op fietspad, trambaan of spoor', () => {
    const vakken = wegdelen.filter(({ functie }) => functie === 'parkeervlak').map(ringen);
    // Iemand zet zijn auto niet precies neer: het midden mag een handbreed over de rand van het vak liggen.
    const erin = ([x, z]: Punt) => vakken.some((vak) => [-0.2, 0, 0.2].some((d) => ligtOp([x + d, z], vak) || ligtOp([x, z + d], vak)));
    expect(autos.filter(({ x, z }) => !erin([x, z]))).toHaveLength(0);
    // Een smal vak is krapper dan een auto; dan mag hij iets uitsteken.
    expect(onderAutos(/^(fietspad|OV-baan|spoorbaan)$/, 0.3)).toHaveLength(0);
  });

  it('laten bus en tram erlangs', () => {
    expect(routes.length).toBeGreaterThan(10);
    const teDicht = routes.flatMap((route) => route.flatMap(([x, z]) =>
      autos.filter((auto) => Math.hypot(auto.x - x, auto.z - z) < 8 && afstandTot(voetVan(auto), [x, z]) < 1.5)));
    expect(new Set(teDicht).size).toBe(0);
  });

  it('volgen de helling van de straat', () => {
    const { x, y, hoek, helling } = autos[0]!;
    expect(y).toBeCloseTo(x * 0.01 - 0.08, 3);
    expect(helling).toBeCloseTo(Math.atan(Math.sin(hoek) * 0.01), 2);
  });

  it('staan niet tegen een boom', () => {
    const { x, z } = autos[0]!;
    const boom: Punt = [x, z];
    expect(zonderBotsing(autos, [boom])).toHaveLength(autos.length - 1);
  });
});
