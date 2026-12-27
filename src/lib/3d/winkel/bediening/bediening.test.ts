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
    tasruimte: () => past, bediend: !indeling.zelfscan,
    bijBonnetje: () => gekregen.push('bonnetje'), bijDienst: (actie) => gezegd.push(actie),
  });
  const dingen = maakBedienbaar(indeling, staat, 'ik', undefined, (tekst) => gezegd.push(tekst));
  const zoek = (id: string) => dingen.find((ding) => ding.id === id)!;
  const kan = (id: string) => zoek(id).handelingen().map((handeling) => handeling.id);
  const doe = (id: string, handeling: string, sec = 1) => {
    const knop = (naam: string) => zoek(id).handelingen().find((een) => een.id === naam);
    for (let keer = 0; keer < 5 && !knop(handeling); keer++) knop('meer')?.doe();
    knop(handeling)!.doe();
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
    // Wat je aanwees staat bovenaan, en terugleggen kan meteen. De rest van de koeling zit achter "Meer".
    expect(kan(vak.id)).toEqual(['pak', 'terug', 'meer']);
    expect(kan('poort')).toEqual(['terug']);
    for (const knop of ['begin', 'scan', 'verder', 'tas-nee']) doe('kassa-0', knop);
    expect(gekregen).toEqual([]);
    doe('kassa-0', 'pas', 3);
    expect(gekregen).toEqual([vak.product]);
    // Eerst je bonnetje uit de gleuf; zonder wijst het poortje je de weg terug, maar je zit nooit vast.
    expect(belangrijk()).toEqual(['Bonnetje']);
    expect(kan('poort')).toEqual([]);
    expect(zoek('poort').reden!()).toContain('Je bonnetje hangt nog uit de kassa');
    expect(kan('bon-1')).toEqual([]);
    expect(kan('kassa-0')).toEqual(['bon']);
    doe('bon-0', 'bon');
    expect(belangrijk()).toEqual(['Uitgang']);
    // Aan de kassa ben je klaar: die brengt je naar de scanner bij het poortje.
    expect(kan('kassa-0')).toEqual(['poort']);
    expect(zoek('kassa-0').sta!()).toEqual(indeling.plekken.poort);
    expect(gekregen).toEqual([vak.product]);
    doe('poort', 'scan');
    expect(gekregen).toEqual([vak.product, 'bonnetje']);
    expect(indeling.vloeren.length).toBeGreaterThan(1);
    expect(kan('poort')).toEqual([]);
    expect(zoek('poort').reden!()).toBe('Het poortje is open');
  });

  it('elke handeling zit precies op het ding zelf', () => {
    const { indeling, zoek, doe } = open('supermarkt', 14.1, 6.6);
    const vak = indeling.vakken.find(({ product }) => product.startsWith('broodje'))!;
    const deur = indeling.deuren.find(({ id }) => id === vak.deur)!;
    const greep = zoek(deur.id).plek();
    expect(Math.hypot(greep.x - deur.x, greep.z - deur.z)).toBeGreaterThan(deur.breed * 0.8);
    doe(deur.id, 'open');
    doe(vak.id, 'pak');
    const hoogte = () => zoek('kassa-0').plek().y;
    const [scherm, gezien] = [hoogte(), [] as number[]];
    for (const knop of ['begin', 'scan', 'verder', 'tas-nee', 'pas']) {
      doe('kassa-0', knop, 0);
      gezien.push(hoogte());
    }
    // De scanner en het pinapparaat liggen op het blad, onder het scherm.
    expect(gezien.map((y) => y < scherm - 0.2)).toEqual([true, false, false, true, true]);
    expect(zoek('bon-0').plek().y).toBeLessThan(scherm - 0.2);
  });

  it('na het openen kies je meteen wat er in de koeling ligt, en je hebt de tijd', () => {
    const { indeling, staat, zoek, kan, doe, gezegd } = open('supermarkt', 14.1, 6.6);
    const deur = indeling.vakken.find(({ product }) => product === 'cola')!.deur!;
    expect(kan(deur)).toEqual(['open']);
    doe(deur, 'open', 15);
    const namen: string[] = [];
    while (!namen.includes('Koeling dicht')) {
      const nu = zoek(deur).handelingen();
      expect(nu.length).toBeLessThanOrEqual(3);
      namen.push(...nu.filter(({ id }) => id !== 'meer').map(({ naam }) => naam));
      nu.find(({ id }) => id === 'meer')?.doe();
    }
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
    doe('kassa-0', 'pas', 0);
    // Tijdens het betalen staat er niet dat je nog iets moet kiezen.
    expect(zoek('kassa-0').reden!()).toBe('Speelgeld, je betaalt niets echt.');
    for (let i = 0; i < 30; i++) staat.tik(0.1);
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

  it('bij de grill bestel je een kapsalon, die eerst wordt gemaakt', () => {
    const { indeling, staat, zoek, doe, gekregen } = open('grill', 6.84, 4.2);
    doe('kassa-0', 'bestel-kapsalon');
    doe('kassa-0', 'afrekenen');
    doe('kassa-0', 'pas', 2);
    expect(zoek('ophalen').reden!()).toBe('Frituren');
    for (let i = 0; i < 50; i++) staat.tik(0.1);
    expect(zoek('ophalen').reden!()).toBe('Vlees snijden');
    for (let i = 0; i < 100; i++) staat.tik(0.1);
    doe('ophalen', 'pak');
    expect(gekregen).toEqual(['kapsalon']);
    expect(indeling.kaart).not.toContain('koffie');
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
