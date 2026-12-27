import type { Plaats } from '../../wereld/typen';
import { babbelVan, klapVan, kortVan, maakPassen, opSneeuw, STAPKLANKEN, vanEenAnder, voetstapVan } from '../bron/kort';
import { speelKort, type Kist } from '../bron/speler';
import { klankenVan, maakVoorraad, type Aanvoer, type Klanknaam } from '../klank/voorraad';
import { maakMengtafel } from '../mix/mengtafel';
import { begrens, type Oor } from '../mix/plaatsing';
import type { Kanaal, Kortsoort, Loopklank, Lusbron, Orgelbron, Ruimte, Stemkleur, Treinbron, Voetstap, Weerklank, Zone } from '../typen';
import { maakDoorlopend, meetLus, meetTrein } from './doorlopend';
import { maakLuidspreker } from '../omroep/luidspreker';
import { maakOrgelstemmen } from '../orgel/orgelstem';
import { maakPianostem } from '../piano/pianostem';
import { maakRails } from './rails';
import { maakSprekers, type Gesproken } from '../stem/sprekers';
import { maakKorteKlanken } from './korteklanken';

/** Alles wat klinkt, los van de geluidskaart. Zo kun je de wereld vullen voordat het geluid aan mag. */
export interface Klankwereld {
  lussen: Set<Lusbron>;
  treinen: Set<Treinbron>;
  orgels: Set<Orgelbron>;
  weer: Weerklank;
  loop: Loopklank;
  ruimte: Ruimte;
  /** In de trein: staan de deuren open, dan hoor je het perron. */
  deurenOpen: boolean;
  /** Wat elke stap wil weten waar jij bent, zoals mensen die in de buurt komen. */
  tikken: Set<(sec: number, ik: Plaats) => void>;
}

export function maakKlankwereld(): Klankwereld {
  return {
    lussen: new Set(), treinen: new Set(), orgels: new Set(), weer: { regen: 0, wind: 0, daglicht: 0 },
    loop: { snelheid: 0, vloer: null }, ruimte: 'buiten', deurenOpen: false, tikken: new Set(),
  };
}

const STAP_S = 0.04;
/** Deze mogen nooit te laat zijn, dus die rekenen we als eerste uit. De rest volgt pas als hij nodig is. */
const METEEN: readonly Klanknaam[] = [
  ...STAPKLANKEN, 'stationsgong', 'treingong',
  ...(['fluitje', 'deurpiep', 'deurOpen', 'deurDicht', 'incheck', 'uitcheck', 'geweigerd'] as const).flatMap(klankenVan),
];

const laagbij = (hoogte: number) => begrens(1 - hoogte / 60, 0, 1);

/** Weer hoort bij de hele wereld. Hoog in de lucht waait het altijd en zijn er geen vogels. */
function weerbronnen(wereld: Klankwereld, hoogte: () => number): Lusbron[] {
  return [
    { soort: 'wind', sterkte: () => begrens(wereld.weer.wind / 16 + begrens(hoogte() / 250, 0, 0.45), 0, 1) },
    { soort: 'regen', sterkte: () => begrens(wereld.weer.regen, 0, 1) },
    { soort: 'dakregen', sterkte: () => (wereld.ruimte === 'hal' ? begrens(wereld.weer.regen, 0, 1) : 0) },
    { soort: 'straatregen', sterkte: () => (wereld.ruimte === 'buiten' ? begrens(wereld.weer.regen, 0, 1) * laagbij(hoogte() * 6) : 0) },
    { soort: 'hagel', sterkte: () => begrens(wereld.weer.hagel ?? 0, 0, 1) },
    {
      soort: 'vogels',
      sterkte: () => begrens(wereld.weer.daglicht, 0, 1)
        * begrens(1 - (wereld.weer.regen + (wereld.weer.hagel ?? 0)) * 1.5, 0, 1) * laagbij(hoogte()),
    },
  ];
}

const eigenKoffer = ({ loop }: Klankwereld, plek: () => Plaats): Lusbron =>
  ({ soort: 'koffer', plek, sterkte: () => (loop.koffer && loop.vloer ? loop.snelheid : 0) });

/** Het hele geluid op één geluidskaart, of op een nagemaakte om te meten. Kent geen knoppen, pagina of opslag. */
export function maakMotor(ctx: BaseAudioContext, wereld: Klankwereld, aanvoer: Aanvoer | null = null) {
  const kist: Kist = { ctx, voorraad: maakVoorraad(ctx, aanvoer) };
  kist.voorraad.heeft(METEEN);
  const tafel = maakMengtafel(ctx);
  const kort = maakKorteKlanken(kist, tafel);
  const lussen = maakDoorlopend(kist, (zone) => tafel.ingang('omgeving', zone));
  const sprekers = maakSprekers(ctx, tafel);
  const omroep = maakLuidspreker(ctx, tafel);
  const [piano, orgels] = [maakPianostem(kist, tafel), maakOrgelstemmen(kist, tafel, wereld.orgels)];
  const [pas, rails] = [maakPassen(), maakRails(wereld)];
  let oor: Oor = { plek: { x: 0, y: 0, z: 0 }, hoek: 0 };
  let over = STAP_S;
  const weer = weerbronnen(wereld, () => Math.max(0, oor.plek.y));

  function eigenStap(sec: number) {
    const { vloer, snelheid, laag, schoen, landt } = wereld.loop;
    if (vloer && (landt ?? pas(sec, snelheid))) {
      kort.speel(voetstapVan(vloer, snelheid, opSneeuw(vloer, laag, wereld.weer), schoen), oor, oor.plek);
    }
  }
  const koffer = eigenKoffer(wereld, () => oor.plek);

  return {
    ververs(sec: number, ik: Plaats, kijkhoek: number) {
      oor = { plek: ik, hoek: kijkhoek };
      kist.voorraad.werk();
      kort.ververs(oor);
      sprekers.ververs(oor);
      piano.ververs(oor);
      orgels(oor);
      tafel.zetPraten(sprekers.dichtbij(oor));
      eigenStap(sec);
      over += sec;
      if (over < STAP_S) return;
      const nu = ctx.currentTime;
      tafel.zetRuimte(wereld.ruimte, wereld.deurenOpen, nu);
      tafel.ruimOp(nu);
      wereld.tikken.forEach((tik) => tik(over, ik));
      const bronnen = [...wereld.lussen, ...weer, ...rails(oor, over), koffer].map((bron) => meetLus(bron, oor));
      lussen.ververs(over, [...bronnen, ...[...wereld.treinen].map((trein) => meetTrein(trein, oor))], nu);
      over = 0;
    },
    /** Een stap van iemand anders: zachter dan die van jezelf, en alleen vlakbij te horen. */
    voetstap: ({ vloer, snelheid, laag, schoen, plek }: Voetstap) =>
      kort.speel(vanEenAnder(voetstapVan(vloer, snelheid, opSneeuw(vloer, laag, wereld.weer), schoen)), oor, plek),
    speel: (soort: Kortsoort, plek?: Plaats, zone?: Zone) => kort.speel({ ...kortVan(soort), ...(zone && { zone }) }, oor, plek),
    babbel: (tekst: string, stem: Stemkleur, plek: Plaats, zone: Zone) => kort.speel(babbelVan(tekst, stem, zone), oor, plek),
    klap: (wie: number, hard: number, plek: Plaats) => kort.speel(klapVan(wie, hard), oor, plek),
    gong(waar: 'station' | 'trein', volume: number) {
      const naam: Klanknaam = waar === 'trein' ? 'treingong' : 'stationsgong';
      speelKort(kist, naam, tafel.ingang('omroepen', waar), { begin: ctx.currentTime + 0.02, volume: 0.5 * volume });
    },
    zetVolumes(volumes: Record<Kanaal, number>, stil: boolean, omroep: boolean) {
      tafel.zetVolumes(volumes, stil, omroep, ctx.currentTime);
    },
    ctx,
    piano: { ...piano, aan: (toets: number, kracht: number, plek: Plaats, over?: number) => piano.aan(toets, kracht, plek, oor, over) },
    /** Ingesproken stukjes achter elkaar door de luidsprekers; geeft terug hoe je ze afbreekt. */
    omroep,
    /** Een ingesproken zin; geeft terug hoe je hem afbreekt. */
    spreek: (zin: Gesproken) => sprekers.spreek(zin, oor),
    /** Voor de proefbank en tests. */
    bezig: () => ({ lussen: lussen.bezig(), kort: kort.bezig(ctx.currentTime), stemmen: sprekers.bezig(), bytes: kist.voorraad.bytes() }),
  };
}

export type Motor = ReturnType<typeof maakMotor>;
