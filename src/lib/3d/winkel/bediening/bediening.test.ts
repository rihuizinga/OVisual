import { describe, expect, it } from 'vitest';
import { vastToeval } from '@/lib/winkel/test/hulp';
import { Winkelstaat } from '@/lib/winkel/winkelstaat';
import { maakIndeling } from '../indeling';
import type { Winkelsoort } from '../indeling/typen';
import { maakPlaatser } from '../plaatsWinkel';
import { maakBedienbaar } from './bedienbaar';

function open(soort: Winkelsoort, breed: number, diep: number, past = Infinity) {
  const indeling = maakIndeling({ soort, breed, diep, hoog: 3 }, vastToeval());
  const gekregen: string[] = [];
  const gezegd: string[] = [];
  const staat = new Winkelstaat({
    vakken: indeling.vakken, deuren: indeling.deuren.map(({ id }) => id), kassas: indeling.plekken.kassa.map((_, i) => `kassa-${i}`),
    poort: indeling.sluis !== null, rijplekken: 4,
    bijGekocht: (_, __, mee) => gekregen.push(...mee), bijOpgehaald: (_, product) => gekregen.push(product),
    tasruimte: () => past, bediend: true, bijDienst: (actie) => gezegd.push(actie),
  });
  const dingen = maakBedienbaar(indeling, staat, 'ik', undefined, (tekst) => gezegd.push(tekst));
  const zoek = (id: string) => dingen.find((ding) => ding.id === id)!;
  const kan = (id: string) => zoek(id).handelingen().map((handeling) => handeling.id);
  const doe = (id: string, handeling: string, sec = 1) => {
    zoek(id).handelingen().find((een) => een.id === handeling)!.doe();
    for (let i = 0; i < sec * 10; i++) staat.tik(0.1);
  };
  const belangrijk = () => dingen.filter((ding) => ding.eerst?.() && ding.handelingen().length > 0).map(({ naam }) => naam);
  return { indeling, staat, dingen, zoek, kan, doe, gekregen, gezegd, belangrijk };
}

describe('dingen aanraken in de winkel', () => {
  it('van koeling tot poortje', () => {
    const { indeling, zoek, kan, doe, gekregen, belangrijk } = open('supermarkt', 14.1, 6.6);
    const vak = indeling.vakken.find(({ product }) => product.startsWith('broodje'))!;
    // Wijs je iets achter glas aan, dan gaat eerst de deur open.
    expect(kan(vak.id)).toEqual(['open']);
    expect(belangrijk()).toEqual([]);
    doe(vak.id, 'open');
    doe(vak.id, 'pak');
    expect(new Set(belangrijk())).toEqual(new Set(['Zelfscankassa']));
    // Wat je aanwees staat bovenaan, met de rest van de koeling eronder.
    expect(kan(vak.id)[0]).toBe('pak');
    expect(kan(vak.id)).toContain('terug');
    expect(kan(vak.id).at(-1)).toBe('dicht');
    expect(kan('poort')).toEqual(['terug']);
    for (const knop of ['begin', 'scan', 'verder', 'tas-nee']) doe('kassa-0', knop);
    expect(gekregen).toEqual([]);
    doe('kassa-0', 'pas', 3);
    expect(gekregen).toEqual([vak.product]);
    expect(belangrijk()).toEqual(['Uitgang']);
    doe('poort', 'scan');
    expect(indeling.vloeren.length).toBeGreaterThan(1);
    expect(kan('poort')).toEqual([]);
    expect(zoek('poort').reden!()).toBe('Het poortje is open');
  });

  it('na het openen kies je meteen wat er in de koeling ligt, en je hebt de tijd', () => {
    const { indeling, staat, zoek, kan, doe, gezegd } = open('supermarkt', 14.1, 6.6);
    const deur = indeling.vakken.find(({ product }) => product === 'cola')!.deur!;
    expect(kan(deur)).toEqual(['open']);
    doe(deur, 'open', 15);
    const namen = zoek(deur).handelingen().map(({ naam }) => naam);
    expect(namen).toContain('Cola, € 2,29');
    expect(namen.at(-1)).toBe('Koeling dicht');
    expect(new Set(namen).size).toBe(namen.length);
    for (let i = 0; i < 2; i++) doe(deur, kan(deur)[0]!);
    expect(staat.dingen('ik')).toHaveLength(2);
    expect(gezegd.at(-1)).toMatch(/ gepakt\. Betalen doe je bij de zelfscankassa\.$/);
    expect(zoek(deur).reden!()).toContain('handen zijn vol');
    for (let i = 0; i < 300; i++) staat.tik(0.1);
    expect(staat.deuren.isOpen(deur)).toBe(false);
  });

  it('zelf koffie tappen en daarna pas betalen', () => {
    const { staat, kan, doe, zoek } = open('supermarkt', 14.1, 6.6);
    doe('automaat', 'tap-koffie', 1);
    expect(zoek('automaat').reden!()).toBe('Bonen malen');
    for (let i = 0; i < 100; i++) staat.tik(0.1);
    doe('automaat', 'pak');
    expect(staat.dingen('ik').map(({ product }) => product)).toEqual(['koffie']);
    expect(kan('kassa-0')).toEqual(['begin']);
  });

  it('aan de balie eerst betalen en dan ophalen', () => {
    const { staat, zoek, doe, kan, gekregen } = open('koffie', 14, 6);
    doe('kassa-0', 'bestel-cappuccino');
    doe('kassa-0', 'afrekenen');
    doe('kassa-0', 'pas', 3);
    expect(kan('ophalen')).toEqual([]);
    // De toonbank wijst je nu naar het afhaalpunt en laat niet weer de hele kaart zien.
    expect(kan('kassa-0')).toEqual(['afhalen']);
    expect(zoek('kassa-0').reden!()).toBe('Je bestelling wordt gemaakt');
    expect(zoek('kassa-0').sta!()).toEqual(zoek('ophalen').sta!());
    for (let i = 0; i < 150; i++) staat.tik(0.1);
    expect(kan('kassa-0')).toEqual(['pak']);
    expect(gekregen).toEqual([]);
    doe('ophalen', 'pak');
    expect(gekregen).toEqual(['cappuccino']);
  });

  it('past het niet in je tas, dan zegt het personeel dat en betaal je niets', () => {
    const { staat, doe, gekregen, gezegd } = open('koffie', 14, 6, 0);
    doe('kassa-0', 'bestel-cappuccino');
    doe('kassa-0', 'afrekenen');
    expect(gezegd).toEqual(['bestellen', 'Cappuccino besteld. Je kunt nu afrekenen.', 'tasVol']);
    expect(staat.kassas[0]!.stand().fase).not.toBe('betalen');
    expect(gekregen).toEqual([]);
  });

  it('uit de muur: betalen en pakken in één keer', () => {
    const { indeling, dingen, doe, gekregen } = open('snacks', 4.4, 1.5);
    doe(indeling.vakken[0]!.id, 'pak');
    expect(gekregen).toEqual([indeling.vakken[0]!.product]);
    expect(dingen.every(({ sta }) => sta)).toBe(true);
  });
});

describe('een winkel in de wereld', () => {
  it('loopt naar binnen in de richting van zijn hoek', () => {
    const op = maakPlaatser({ x: 10, y: -6, z: 5, hoek: Math.PI / 2 });
    const binnen = op.plaats({ x: 0, y: 0, z: -2 });
    expect([binnen.x, binnen.y, binnen.z].map((getal) => Math.round(getal * 1000) / 1000)).toEqual([12, -6, 5]);
    const terug = op.naarBinnen(op.plaats({ x: 1, y: 2, z: -3 }));
    [terug.x - 1, terug.y - 2, terug.z + 3].forEach((verschil) => expect(verschil).toBeCloseTo(0));
  });
});
