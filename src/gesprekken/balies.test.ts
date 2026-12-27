import { describe, expect, it } from 'vitest';
import { BALIES, past, type Balie, type Gesprek, type Omgeving, type Rol } from '@/lib/gesprek';
import { laadGesprekken } from './index';
import { zinnenVan } from './keuring';
import { voorbeeld } from './voorbeeld';

const lijst = await laadGesprekken();
const van = (rol: Rol) => lijst.filter((deel) => deel.rol === rol);
const [reisinfo, gemeente] = [van('reisinfo'), van('gemeente')];
const HAL: Omgeving = { ...voorbeeld({ plek: ['hal'], trein: true }) };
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
    const anderen = lijst.filter((deel) => !reisinfo.includes(deel) && !gemeente.includes(deel));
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
