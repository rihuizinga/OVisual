import { maakBereiding } from './bereiding';
import { maakDeuren, type Deuren } from './deuren';
import { rekenUit } from './geld';
import { Kassa, type Betaling, type Bon } from './kassa';
import { maakPlaatsen } from './plaatsen';
import { product } from './producten';
import { maakRij, type Rij } from './rij';
import { maakVoorraad, type Voorraad, type Voorraadvak } from './voorraad';

export const IN_DE_HAND = 2;
export const IN_MANDJE = 6;
const POORT_OPEN_SEC = 4.5;
/** Herkomst van iets dat personeel nog moet maken of pakken. */
export const BALIE = 'balie';
/** Herkomst van iets dat je zelf uit het koffieapparaat tapte: dat reken je daarna pas af. */
export const AUTOMAAT = 'automaat';

export type Klank = 'piep' | 'deur' | 'poort' | 'fout' | 'betaald' | 'pak' | 'koffie';

/** Waar personeel iets over kan zeggen; dezelfde namen als de dienstzinnen in `@/gesprekken`. */
export type Dienst = 'bestellen' | 'betalen' | 'ophalen' | 'nietBetaald' | 'tasVol' | 'afvalWeg' | 'voordringen';

/** Iets wat iemand vasthoudt en nog niet betaald heeft. */
export interface Ding {
  id: number;
  product: string;
  /** Waar het vandaan komt; daar gaat het ook weer terug. */
  vak: string;
}

export interface Vak extends Voorraadvak {
  /** De deur die er eerst voor open moet. */
  deur: string | null;
  /** Uit de muur: eerst betalen, dan gaat het luikje open. */
  luik?: true;
}

interface Bezoek {
  mandje: boolean;
  dingen: readonly Ding[];
  bon: Bon | null;
}

export interface Winkelopzet {
  vakken: readonly Vak[];
  deuren: readonly string[];
  kassas: readonly string[];
  /** Heeft de winkel een poortje dat pas opengaat met je bonnetje? */
  poort: boolean;
  /** Zoveel mensen passen er in de rij. */
  rijplekken: number;
  /** Hoeveel er nog in iemands tas past. Zonder dit past alles. */
  tasruimte?: (wie: string) => number;
  /** Er is betaald. `mee` heb je al in handen; de rest komt later van de balie. */
  bijGekocht?: (wie: string, bon: Bon, mee: readonly string[]) => void;
  /** Wat aan de balie betaald is, is nu opgehaald. */
  bijOpgehaald?: (wie: string, product: string) => void;
  /** Er klonk iets, bij dit vak, deze deur of deze kassa. */
  bijKlank?: (klank: Klank, bron: string) => void;
  /** Rekent personeel af? Aan een zelfscankassa zegt niemand iets. */
  bediend?: boolean;
  /** Een moment waarop personeel iets tegen deze persoon zegt. */
  bijDienst?: (actie: Dienst, wie: string) => void;
}

export type Pakken = 'gepakt' | 'vol' | 'leeg' | 'deur dicht';

/** Alles wat er in één winkel gebeurt; jij, reizigers en personeel gebruiken dezelfde boekhouding. */
export class Winkelstaat {
  readonly voorraad: Voorraad;
  readonly deuren: Deuren;
  readonly kassas: readonly Kassa[];
  readonly bereiding = maakBereiding();
  readonly rij: Rij;
  readonly plaatsen = maakPlaatsen();
  readonly heeftPoort: boolean;
  private readonly vakken: ReadonlyMap<string, Vak>;
  private readonly bezoeken = new Map<string, Bezoek>();
  private readonly hulp = new Set<string>();
  private readonly opzet: Winkelopzet;
  private poortNog = 0;
  private volgend = 1;

  constructor(opzet: Winkelopzet) {
    this.opzet = opzet;
    this.voorraad = maakVoorraad(opzet.vakken);
    this.deuren = maakDeuren(opzet.deuren);
    this.kassas = opzet.kassas.map((id) => new Kassa(id));
    this.rij = maakRij(opzet.rijplekken);
    this.heeftPoort = opzet.poort;
    this.vakken = new Map(opzet.vakken.map((vak) => [vak.id, vak]));
  }

  dingen(wie: string): readonly Ding[] {
    return this.bezoeken.get(wie)?.dingen ?? [];
  }

  heeftMandje(wie: string): boolean {
    return this.bezoeken.get(wie)?.mandje ?? false;
  }

  bon(wie: string): Bon | null {
    return this.bezoeken.get(wie)?.bon ?? null;
  }

  ruimte(wie: string): number {
    return this.heeftMandje(wie) ? IN_MANDJE : IN_DE_HAND;
  }

  /** Past dit nog in de tas, samen met wat al betaald is en nog klaarstaat? Vraag het voor het betalen. */
  past(wie: string, aantal: number): boolean {
    return aantal + this.bereiding.aantal(wie, BALIE) <= (this.opzet.tasruimte?.(wie) ?? Infinity);
  }

  /** Er loopt een betaling; bij deze kassa of een andere. */
  betaalt(wie: string): Kassa | null {
    return this.kassas.find((kassa) => kassa.stand().wie === wie && kassa.stand().fase === 'betalen') ?? null;
  }

  /** Begin met scannen. Je staat aan één kassa tegelijk: wat je ergens anders had openstaan vervalt. */
  beginAan(kassa: Kassa, wie: string): boolean {
    if (this.betaalt(wie) || !kassa.vrij(wie)) return false;
    this.kassas.filter((een) => een !== kassa && een.stand().fase !== 'bon').forEach((een) => een.stop(wie));
    return kassa.reserveer(wie) && kassa.begin(wie);
  }

  klink(klank: Klank, bron: string) {
    this.opzet.bijKlank?.(klank, bron);
  }

  dienst(actie: Dienst, wie: string) {
    this.opzet.bijDienst?.(actie, wie);
  }

  pakMandje(wie: string) {
    this.bezoek(wie).mandje = true;
  }

  zetMandjeWeg(wie: string): boolean {
    const mijn = this.bezoeken.get(wie);
    if (!mijn || mijn.dingen.length > IN_DE_HAND) return false;
    mijn.mandje = false;
    return true;
  }

  openDeur(id: string, sec?: number) {
    this.deuren.open(id, sec);
    this.klink('deur', id);
  }

  /** Geeft iemand iets in handen; `vak` is waar het vandaan komt. */
  neemAan(wie: string, id: string, vak: string): boolean {
    const mijn = this.bezoek(wie);
    if (mijn.dingen.length >= this.ruimte(wie)) return false;
    mijn.dingen = [...mijn.dingen, { id: this.volgend++, product: product(id).id, vak }];
    this.klink('pak', vak);
    if (vak === BALIE) this.dienst('bestellen', wie);
    return true;
  }

  pak(wie: string, vakId: string): Pakken {
    const vak = this.vakken.get(vakId);
    if (!vak || this.voorraad.aantal(vakId) === 0) return 'leeg';
    if (vak.deur && !this.deuren.isOpen(vak.deur)) return 'deur dicht';
    if (vak.luik) {
      if (!this.past(wie, 1)) return 'vol';
      const bon: Bon = { nummer: this.volgend++, producten: [vak.product], bedrag: rekenUit([vak.product]), betaald: 'pas' };
      this.opzet.bijGekocht?.(wie, bon, bon.producten);
    } else if (!this.neemAan(wie, vak.product, vakId)) return 'vol';
    this.voorraad.pak(vakId);
    if (vak.deur) this.deuren.open(vak.deur);
    return 'gepakt';
  }

  /** Zelf tappen: eerst maken, dan meenemen naar de kassa. */
  tap(wie: string, id: string) {
    this.bereiding.bestel(wie, id, AUTOMAAT);
    this.klink('koffie', AUTOMAAT);
  }

  /** Neemt mee wat klaarstaat. Van de balie is het al betaald; uit de automaat nog niet. */
  haalOp(wie: string, bestelling: number): boolean {
    const klaar = this.bereiding.voor(wie).find(({ id }) => id === bestelling);
    if (!klaar || (klaar.van === AUTOMAAT && !this.neemAan(wie, klaar.product, AUTOMAAT))) return false;
    this.bereiding.haalOp(bestelling, wie);
    if (klaar.van === BALIE) {
      this.opzet.bijOpgehaald?.(wie, klaar.product);
      this.dienst('ophalen', wie);
    }
    return true;
  }

  /** Terug op het schap. Wat al betaald wordt, kan niet meer terug. */
  legTerug(wie: string, dingId: number): boolean {
    const mijn = this.bezoeken.get(wie);
    const ding = mijn?.dingen.find(({ id }) => id === dingId);
    if (!mijn || !ding || !this.kassas.every((kassa) => kassa.haalWeg(dingId))) return false;
    mijn.dingen = mijn.dingen.filter((een) => een !== ding);
    this.voorraad.legTerug(ding.vak);
    this.klink('pak', ding.vak);
    return true;
  }

  /** Bonnetje voor de scanner, of met lege handen: dan gaat het poortje open. Met iets onbetaalds blijft het dicht. */
  scanBon(wie: string): 'open' | 'niet betaald' {
    if (this.dingen(wie).length > 0) {
      this.klink('fout', 'poort');
      return 'niet betaald';
    }
    this.poortNog = POORT_OPEN_SEC;
    this.klink('poort', 'poort');
    return 'open';
  }

  /** Jij staat nog aan de toonbank: de volgende blijft dan even in de rij, anders staat die door je heen. */
  versperd = false;

  poortOpen(): boolean {
    return !this.heeftPoort || this.poortNog > 0;
  }

  /** Er loopt iemand door: niet dichtslaan. */
  houdPoortOpen() {
    if (this.poortNog > 0) this.poortNog = Math.max(1, this.poortNog);
  }

  vraagHulp(wie: string) {
    this.hulp.add(wie);
  }

  hulpNodig(): string | null {
    return [...this.hulp][0] ?? null;
  }

  /** Personeel helpt: wat niet betaald is gaat vriendelijk terug op het schap. */
  help(wie: string): number {
    this.hulp.delete(wie);
    const terug = this.dingen(wie).filter(({ id }) => this.legTerug(wie, id));
    this.kassas.forEach((kassa) => kassa.stop(wie));
    return terug.length;
  }

  /** Iemand is de winkel uit; een lopende betaling vervalt. Geeft terug hoeveel er nog niet betaald was; dat ligt weer op zijn plek. */
  vertrek(wie: string): number {
    this.kassas.forEach((kassa) => kassa.breekAf(wie));
    const terug = this.help(wie);
    this.rij.verlaat(wie);
    this.bereiding.vergeet(wie);
    this.plaatsen.los(wie);
    this.bezoeken.delete(wie);
    return terug;
  }

  /** Wat aan de balie al betaald is maar nog niet is opgehaald, voor wie nu weggaat. */
  neemBetaaldMee(wie: string): readonly string[] {
    return this.bereiding.neemMee(wie, BALIE);
  }

  /** Laat alles een stukje verder lopen; geeft terug of er iets bewoog. */
  tik(sec: number): boolean {
    const poort = this.poortNog > 0;
    this.poortNog = Math.max(0, this.poortNog - sec);
    for (const kassa of this.kassas) {
      const betaling = kassa.tik(sec);
      if (betaling) this.rondAf(betaling, kassa.id);
    }
    const [deuren, bereiding] = [this.deuren.tik(sec), this.bereiding.tik(sec)];
    return deuren || bereiding || poort;
  }

  private bezoek(wie: string): Bezoek {
    const oud = this.bezoeken.get(wie);
    if (oud) return oud;
    const nieuw: Bezoek = { mandje: false, dingen: [], bon: null };
    this.bezoeken.set(wie, nieuw);
    return nieuw;
  }

  /** Betaald is van jou; wat van de balie komt wordt nu gemaakt. */
  private rondAf({ wie, bon, dingen }: Betaling, bron: string) {
    const mijn = this.bezoek(wie);
    const gekocht = mijn.dingen.filter(({ id }) => dingen.includes(id));
    mijn.dingen = mijn.dingen.filter((ding) => !gekocht.includes(ding));
    mijn.bon = bon;
    // Het lege mandje blijft bij de kassa.
    mijn.mandje &&= mijn.dingen.length > 0;
    gekocht.filter(({ vak }) => vak === BALIE).forEach((ding) => this.bereiding.bestel(wie, ding.product, BALIE));
    this.klink('betaald', bron);
    this.opzet.bijGekocht?.(wie, bon, gekocht.filter(({ vak }) => vak !== BALIE).map((ding) => ding.product));
    if (this.opzet.bediend) this.dienst('betalen', wie);
  }
}
