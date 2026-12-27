import { AFVALSOORTEN, maakAfval, type Afval } from '../../wereld/afval/afval';
import type { Bedienbaar, Handeling, Plaats } from '../../wereld/typen';
import { vloerhoogte, type Vloervlak } from '../plan/typen';
import type { Punt3 } from '../vorm/bouwer';
import { NOOD, staBij, type Omrekenen } from './bijToilet';
import type { Coupeplekken, Deurknop } from './coupe';
import type { Standen } from './standen';
import type { Gebeurtenis } from './toiletstand';

/** Wat de deuren van de trein laten weten aan wie op een knop drukt. */
export interface Deurvrijgave {
  /** Aan welke kant een perron ligt. */
  kant: () => 1 | -1 | null;
  rijdt: () => boolean;
  /** Mogen de deuren nu open? */
  vrij: () => boolean;
  /** Opent alleen deze deur. */
  open: (deur: number) => void;
  isOpen: (deur: number) => boolean;
}

interface Opzet {
  naam: string;
  plekken: Coupeplekken;
  vloeren: readonly Vloervlak[];
  om: Omrekenen;
  standen: Standen;
  deuren: Deurvrijgave;
  meld: (wat: Gebeurtenis, plek: Plaats) => void;
}

const UITLEG_SEC = 6;

/** Dichtstbijzijnde stuk gangpad of balkon op deze hoogte. */
function vloerBij(vloeren: readonly Vloervlak[], [langs, , opzij]: Punt3, vloer: number): Vloervlak | null {
  let [beste, dichtst]: [Vloervlak | null, number] = [null, Infinity];
  for (const vlak of vloeren) {
    if (vlak.soort === 'toilet' || vlak.soort === 'toiletdeur' || vlak.soort === 'trap') continue;
    if (Math.abs(vloerhoogte(vlak, langs) - vloer) > 0.05) continue;
    const buiten = (getal: number, laag: number, hoog: number) => Math.max(0, laag - getal, getal - hoog);
    const ver = Math.hypot(buiten(langs, vlak.van, vlak.tot), buiten(opzij, vlak.links, vlak.rechts));
    if (ver < dichtst) [beste, dichtst] = [vlak, ver];
  }
  return beste;
}

function maakDing({ naam, om, vloeren }: Opzet) {
  return (
    id: string, wat: string, punt: Punt3, vloer: number, handelingen: () => Handeling[], reden?: () => string | null,
  ): Bedienbaar => {
    const vlak = vloerBij(vloeren, punt, vloer);
    return {
      id: `${naam}-${id}`, naam: wat, bereik: 1.35, handelingen, reden,
      plek: () => om.plek({ langs: punt[0], hoogte: punt[1], opzij: punt[2] }),
      sta: vlak ? () => staBij(punt, vlak, vloer, om) : undefined,
    };
  };
}

/** Tafeltje, lampje en stopcontact horen bij je stoel: pas als je daar zit, kun je ze gebruiken. */
function bijStoelen({ naam, plekken, standen, om, meld }: Opzet) {
  const perStoel = new Map<number, (() => Handeling)[]>();
  const schakel = (soort: 'klaptafel' | 'leeslampje' | 'stopcontact', sec: number, [aan, uit]: readonly [string, string]) =>
    ({ stoel, punt }: { stoel: number; punt: Punt3 }, i: number) => {
      const sleutel = `${naam}-${soort}-${i}`;
      const handeling = (): Handeling => {
        const nu = standen.doelVan(sleutel) === 1;
        return {
          id: `${soort}-${nu ? 'uit' : 'aan'}`, naam: nu ? uit : aan,
          doe() {
            standen.naar(sleutel, nu ? 0 : 1, sec);
            meld(soort, om.plek({ langs: punt[0], hoogte: punt[1], opzij: punt[2] }));
          },
        };
      };
      perStoel.set(stoel, [...(perStoel.get(stoel) ?? []), handeling]);
    };
  plekken.klaptafels.map(({ scharnier, stoel }) => ({ punt: scharnier, stoel }))
    .forEach(schakel('klaptafel', 0.5, ['Tafeltje uitklappen', 'Tafeltje inklappen']));
  plekken.leeslampjes.forEach(schakel('leeslampje', 0.1, ['Leeslampje aan', 'Leeslampje uit']));
  plekken.stopcontacten.forEach(schakel('stopcontact', 0.4, ['Telefoon opladen', 'Telefoon van de lader']));
  return (stoel: number): Handeling[] => (perStoel.get(stoel) ?? []).map((handeling) => handeling());
}

/** Noodrem en hamer: herkenbaar, maar je krijgt alleen uitleg. */
function nooddingen(opzet: Opzet): Bedienbaar[] {
  const { naam, plekken, standen, om, meld } = opzet;
  const ding = maakDing(opzet);
  const uitleg = (id: string, wat: 'noodrem' | 'hamer', titel: string, tekst: string, punt: Punt3, vloer: number) => {
    const sleutel = `${naam}-${id}`;
    return ding(id, titel, punt, vloer, () => (standen.loopt(sleutel) ? [] : [{
      id: 'uitleg', naam: `Uitleg ${titel.toLowerCase()}`, gebaar: 'kijken',
      doe() {
        standen.puls(sleutel, UITLEG_SEC);
        meld(wat, om.plek({ langs: punt[0], hoogte: punt[1], opzij: punt[2] }));
      },
    }]), () => (standen.loopt(sleutel) ? tekst : null));
  };
  return [
    ...plekken.noodremmen.map(({ punt, vloer }, i) => uitleg(`noodrem-${i}`, 'noodrem', 'Noodrem', NOOD, punt, vloer)),
    ...plekken.hamers.map(({ punt, vloer }, i) => uitleg(`hamer-${i}`, 'hamer', 'Noodhamer',
      'Hiermee breek je in nood het raam. Laat hem nu hangen.', punt, vloer)),
  ];
}

function deurknoppen(opzet: Opzet): Bedienbaar[] {
  const { plekken, deuren, om, meld } = opzet;
  const ding = maakDing(opzet);
  function reden({ kant, deur }: Deurknop): string | null {
    if (deuren.rijdt()) return 'De trein rijdt';
    if (deuren.kant() !== kant) return 'Aan deze kant is geen perron';
    if (deuren.isOpen(deur)) return 'De deur is open';
    return deuren.vrij() ? null : 'De trein gaat vertrekken';
  }
  const doen = (knop: Deurknop) => (): Handeling[] => (reden(knop) ? [] : [{
    id: 'open', naam: 'Deur openen', gebaar: 'drukken',
    doe() {
      deuren.open(knop.deur);
      meld('treindeurknop', om.plek({ langs: knop.punt[0], hoogte: knop.punt[1], opzij: knop.punt[2] }));
    },
  }]);
  return plekken.deurknoppen.map((knop, i) => {
    const { punt, vloer, buiten } = knop;
    const een = ding(`deurknop-${i}`, 'Deurknop', punt, vloer, doen(knop), () => reden(knop));
    // Van buiten sta je op het perron; dat hoort bij het station, dus de wereld zoekt zelf de plek.
    return buiten ? { ...een, sta: undefined } : een;
  });
}

/** Prullenbakken delen hun boekhouding met de rest van de wereld: wat een ander weggooit, zie je hier ook. */
function maakBakken(opzet: Opzet) {
  const { naam, plekken, standen, om, meld } = opzet;
  const ding = maakDing(opzet);
  let [afval, wie]: [Afval, string] = [maakAfval(), 'ik'];
  let vorige: (() => void)[] = [];
  const bakken = plekken.bakken.map((bak, i) => {
    const id = `${naam}-bak-${i}`;
    const plek = () => om.plek({ langs: bak.punt[0], hoogte: bak.punt[1], opzij: bak.punt[2] });
    // De trein rijdt, dus de plek moet elke keer opnieuw.
    const levend: Plaats = { get x() { return plek().x; }, get y() { return plek().y; }, get z() { return plek().z; } };
    return { ...bak, id, plek, levend, nummer: i };
  });
  const meldAan = () => (vorige = bakken.map(({ id, levend, ruimte }) => afval.zetBak({ id, plek: levend, ruimte })));
  meldAan();
  const klep = (id: string, plek: () => Plaats) => {
    if (standen.loopt(`${id}-klep`)) return;
    standen.puls(`${id}-klep`, 1);
    meld('klep', plek());
  };
  return {
    bedienbaar: bakken.map(({ id, nummer, punt, vloer, plek }) => ding(`bak-${nummer}`, 'Prullenbak', punt, vloer, () => {
      const stukje = afval.inHand(wie);
      if (afval.vulling(id) >= 1) return [];
      return [stukje
        ? { id: 'gooi', naam: `${AFVALSOORTEN[stukje.soort].naam} weggooien`, gebaar: 'weggooien', doe: () => void afval.gooiWeg(wie, id) }
        : { id: 'klep', naam: 'Klep openen', gebaar: 'drukken', doe: () => klep(id, plek) }];
    }, () => (afval.vulling(id) >= 1 ? 'De prullenbak is vol' : null))),
    koppel(nieuw: Afval, speler: string) {
      vorige.forEach((weg) => weg());
      [afval, wie] = [nieuw, speler];
      meldAan();
    },
    volg() {
      for (const { id, plek } of bakken) {
        const [nu, was] = [afval.vulling(id), standen.doelVan(`${id}-vulling`)];
        if (nu === was) continue;
        standen.naar(`${id}-vulling`, nu, 0.4);
        klep(id, plek);
      }
    },
    opruimen: () => vorige.forEach((weg) => weg()),
  };
}

/** Alles in de coupés en op de balkons wat je kunt gebruiken. */
export function bijCoupe(opzet: Opzet) {
  const bakken = maakBakken(opzet);
  const { deuren, standen, naam } = opzet;
  return {
    bedienbaar: [...bakken.bedienbaar, ...nooddingen(opzet), ...deurknoppen(opzet)],
    /** Wat je vanaf een stoel kunt doen, met het nummer uit de indeling. */
    bijStoel: bijStoelen(opzet),
    koppelAfval: bakken.koppel,
    opruimen: bakken.opruimen,
    volg() {
      bakken.volg();
      const licht = Number(deuren.vrij());
      if (standen.doelVan(`${naam}-deurknop`) !== licht) standen.naar(`${naam}-deurknop`, licht);
    },
  };
}
