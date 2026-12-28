import { describe, expect, it } from 'vitest';
import { BALIES, KRAMEN, past, type Balie, type Gesprek, type Omgeving, type Rol } from '@/lib/gesprek';
import { laadGesprekken, laadMarktkreten } from './index';
import { zinnenVan } from './keuring';
import { voorbeeld } from './voorbeeld';

const lijst = await laadGesprekken();
const van = (rol: Rol) => lijst.filter((deel) => deel.rol === rol);
const [reisinfo, gemeente, markt, fietsen] = [van('reisinfo'), van('gemeente'), van('markt'), van('fietsenmaker')];
const WINKEL: Omgeving = { ...voorbeeld({ plek: ['stalling'] }), bij: ['fietswinkel'] };
const HAL: Omgeving = { ...voorbeeld({ plek: ['hal'], trein: true }) };
const PLEIN: Omgeving = { ...voorbeeld({ plek: ['buiten'], dag: [4] }) };
const aanKraam = (balie: Balie) => markt.filter(({ als }) => past(als, { ...PLEIN, bij: [balie] }));
const aan = (deel: Gesprek, balie: Balie) => past({ ...deel.als, vertraging: undefined, trein: undefined }, { ...HAL, bij: [balie] });
const allesVan = (deel: Gesprek) => [
  ...zinnenVan(deel),
  ...Object.values(deel.knopen).flatMap(({ keuzes, weerzien }) => [...keuzes.map(({ tekst }) => tekst), weerzien ?? '']),
];
const mis = (delen: readonly Gesprek[], zoek: RegExp) =>
  delen.flatMap((deel) => allesVan(deel).filter((zin) => zoek.test(zin)).map((zin) => `${deel.id}: ${zin}`));

describe('gesprekken aan de balie', () => {
  it('zijn er genoeg', () => {
    expect(reisinfo.length).toBeGreaterThanOrEqual(12);
    expect(gemeente.length).toBeGreaterThanOrEqual(14);
  });

  it('horen bij precies één soort balie', () => {
    const bij = (delen: readonly Gesprek[]) => new Set(delen.flatMap((deel) => BALIES.filter((balie) => aan(deel, balie))));
    expect(bij(reisinfo)).toEqual(new Set(['reisinfobalie']));
    expect(bij(gemeente)).toEqual(new Set(['ontvangstbalie', 'gemeentebalie']));
    expect([...reisinfo, ...gemeente].filter((deel) => past(deel.als, HAL)).map(({ id }) => id)).toEqual([]);
    const anderen = lijst.filter((deel) => ![reisinfo, gemeente, markt, fietsen].some((delen) => delen.includes(deel)));
    expect(anderen.filter(({ als }) => BALIES.some((balie) => als?.bij === balie))).toEqual([]);
  });

  it('noemen geen verzonnen spoor, tijd of vertraging', () => {
    expect(mis(reisinfo, /\d|\bspoor (een|één|twee|drie|vier)\b/i)).toEqual([]);
    expect(mis(reisinfo, /\bom (een|één|twee|drie|vier|vijf|zes|zeven|acht|negen|tien) uur\b/i)).toEqual([]);
  });

  it('zeggen eerlijk dat het scherm leeg is als er geen trein bekend is', () => {
    const leeg: Omgeving = { ...HAL, bestemming: undefined, spoor: undefined, vertrek: undefined, bij: ['reisinfobalie'] };
    const kan = reisinfo.filter(({ als }) => past(als, leeg)).map(({ id }) => id);
    expect(kan).toContain('info-weet-het-niet');
    expect(kan).not.toContain('info-welk-spoor');
    expect(kan).not.toContain('info-vertraging');
  });

  it('vragen bij de gemeente nooit naar echte gegevens en noemen geen bedrag, termijn of leeftijdsgrens', () => {
    expect(mis(gemeente, /\b(BSN|burgerservicenummer|geboortedatum|postcode|telefoonnummer|e-mail)\b/i)).toEqual([]);
    expect(mis(gemeente, /\b(je|jouw) (volledige )?(naam|voornaam|achternaam|adres)\b[^.!]*\?|hoe heet je|waar woon je/i)).toEqual([]);
    expect(mis(gemeente, /€|\beuro\b|\b(binnen|uiterlijk|minstens) (\S+ )?(dagen|weken|maanden|jaar)\b/i)).toEqual([]);
    expect(mis(gemeente, /\d/)).toEqual([]);
  });

  it('laten één keer weten dat het een spel is', () => {
    expect(mis(gemeente, /figuurtje in een spel/)).toHaveLength(1);
  });
});

describe('gesprekken met de fietsenmaker', () => {
  it('zijn er minstens vijf, en ze horen alleen bij de toonbank in de stalling', () => {
    expect(fietsen.filter(({ als }) => past(als, WINKEL)).length).toBeGreaterThanOrEqual(5);
    expect(fietsen.filter(({ als }) => past(als, HAL) || past(als, PLEIN) || past(als, { ...WINKEL, bij: [] }))).toEqual([]);
  });

  it('noemen geen bedrag en geen tijd: de prijzen staan op de kaart in de winkel', () => {
    expect(mis(fietsen, /\d|€|\b(euro|cent)s?\b|\b(uur|morgen|vanmiddag) klaar\b/i)).toEqual([]);
  });
});

describe('gesprekken aan een marktkraam', () => {
  it('zijn er minstens vijf per soort kraam, en elk gesprek hoort bij precies één kraam', () => {
    for (const kraam of KRAMEN) expect(aanKraam(kraam).length, kraam).toBeGreaterThanOrEqual(5);
    expect(markt.filter((deel) => BALIES.filter((balie) => aanKraam(balie).includes(deel)).length !== 1)).toEqual([]);
  });

  it('komen nergens anders voor, ook niet los op het plein', () => {
    expect(markt.filter(({ als }) => past(als, PLEIN) || past(als, HAL))).toEqual([]);
    expect(markt.filter((deel) => KRAMEN.some((kraam) => aan(deel, kraam)))).toEqual([]);
  });

  it('noemen geen prijs en doen niet alsof je iets hebt gekocht', () => {
    expect(mis(markt, /\d|€|\b(euro|cent|kwartje|tientje)s?\b/i)).toEqual([]);
    expect(mis(markt, /\b(je|jouw) (wissel|bonnetje|aankoop)|\b(afrekenen|betaald|alsjeblieft|heb(t)? (net )?gekocht)\b/i)).toEqual([]);
  });

  it('hebben kreten voor wie langsloopt: kort, zonder getal of invulplek, en nooit twee keer dezelfde', async () => {
    const kreten = await laadMarktkreten();
    for (const kraam of KRAMEN) {
      expect(kreten[kraam].length, kraam).toBeGreaterThanOrEqual(6);
      expect(kreten[kraam].length, kraam).toBeLessThanOrEqual(10);
    }
    const alle = Object.values(kreten).flat();
    expect(new Set(alle).size).toBe(alle.length);
    expect(alle.filter((zin) => zin.length > 70 || /[\d€{}]/.test(zin))).toEqual([]);
  });
});
