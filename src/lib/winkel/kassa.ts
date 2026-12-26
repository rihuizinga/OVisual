import { rekenUit, type Bedrag } from './geld';

/** Wat een zelfscankassa achter elkaar laat zien. */
export type Kassafase = 'welkom' | 'scannen' | 'tasje' | 'betaalkeuze' | 'betalen' | 'bon';
export type Betaalwijze = 'pas' | 'telefoon';

export interface Bon {
  nummer: number;
  producten: readonly string[];
  bedrag: Bedrag;
  betaald: Betaalwijze;
}

/** Eén ding dat over de scanner ging. */
export interface Scanregel {
  ding: number;
  product: string;
}

export interface Betaling {
  wie: string;
  bon: Bon;
  dingen: readonly number[];
}

export const BETAALTIJD_SEC = 1.8;
const BON_SEC = 9;
/** Met het bonnetje in de hand stapt iemand opzij; daarna mag de volgende. */
const OPZIJ_SEC = 2;
/** Loopt iemand zomaar weg, dan begint de kassa opnieuw. */
const VERLATEN_SEC = 60;

/** Eén kassa. Weet alleen wat er gescand is; van wie de spullen zijn regelt de winkel. */
export class Kassa {
  readonly id: string;
  /** Verandert als er iets anders op het scherm moet. */
  versie = 0;
  private fase: Kassafase = 'welkom';
  private wie: string | null = null;
  private regels: readonly Scanregel[] = [];
  private tas = false;
  private wijze: Betaalwijze = 'pas';
  private bon: Bon | null = null;
  private stil = 0;
  private gepakt = false;
  private nummer = 1;

  constructor(id: string) {
    this.id = id;
  }

  stand() {
    const { fase, wie, regels, tas, bon, wijze, gepakt } = this;
    return { fase, wie, regels, tas, bon, wijze, gepakt, bedrag: rekenUit(regels.map(({ product }) => product), tas) };
  }

  vrij(voor: string): boolean {
    return this.wie === null || this.wie === voor || this.bijnaWeg();
  }

  /** Houdt de kassa vast voor wie er al naartoe loopt. */
  reserveer(persoon: string): boolean {
    const nogMetBon = this.wie === persoon && this.fase === 'bon';
    if (this.wie !== null && !this.bijnaWeg() && !nogMetBon) return this.wie === persoon;
    this.wis();
    this.wie = persoon;
    return true;
  }

  begin(persoon: string): boolean {
    return this.gaNaar(persoon, 'welkom', 'scannen');
  }

  scan(persoon: string, ding: number, product: string): boolean {
    if (!this.mag(persoon, 'scannen') || this.regels.some((regel) => regel.ding === ding)) return false;
    this.regels = [...this.regels, { ding, product }];
    this.naar('scannen');
    return true;
  }

  /** Iets gaat terug op het schap; tijdens het betalen kan dat niet meer. */
  haalWeg(ding: number): boolean {
    if (!this.regels.some((regel) => regel.ding === ding)) return true;
    if (this.fase === 'betalen' || this.fase === 'bon') return false;
    this.regels = this.regels.filter((regel) => regel.ding !== ding);
    this.naar('scannen');
    return true;
  }

  naarTasje(persoon: string): boolean {
    return this.regels.length > 0 && this.gaNaar(persoon, 'scannen', 'tasje');
  }

  kiesTas(persoon: string, ja: boolean): boolean {
    if (!this.mag(persoon, 'tasje')) return false;
    this.tas = ja;
    this.naar('betaalkeuze');
    return true;
  }

  terug(persoon: string): boolean {
    this.tas &&= this.fase !== 'betaalkeuze' || this.wie !== persoon;
    return this.gaNaar(persoon, 'betaalkeuze', 'scannen') || this.gaNaar(persoon, 'tasje', 'scannen');
  }

  betaal(persoon: string, hoe: Betaalwijze): boolean {
    if (!this.gaNaar(persoon, 'betaalkeuze', 'betalen')) return false;
    this.wijze = hoe;
    return true;
  }

  /** Het bonnetje is uit de gleuf: zo kan de volgende. */
  bonGepakt(persoon: string) {
    if (!this.mag(persoon, 'bon')) return;
    this.gepakt = true;
    this.naar('bon');
  }

  /** Opnieuw beginnen; wie betaalt, kan niet meer terug. */
  stop(persoon: string): boolean {
    if (this.wie !== persoon || this.fase === 'betalen') return false;
    this.wis();
    return true;
  }

  /** Iemand is de winkel uit: ook een betaling die nog liep gaat niet door. */
  breekAf(persoon: string) {
    if (this.wie === persoon) this.wis();
  }

  /** Laat de tijd lopen. Geeft iets terug op het moment dat er betaald is. */
  tik(sec: number): Betaling | null {
    if (this.wie === null) return null;
    this.stil += sec;
    if (this.fase === 'betalen' && this.stil >= BETAALTIJD_SEC) return this.rondAf(this.wie);
    if (this.fase !== 'betalen' && this.stil > (this.fase === 'bon' ? BON_SEC : VERLATEN_SEC)) this.wis();
    return null;
  }

  private rondAf(wie: string): Betaling {
    const producten = this.regels.map(({ product }) => product);
    this.bon = { nummer: this.nummer++, producten, bedrag: rekenUit(producten, this.tas), betaald: this.wijze };
    this.gepakt = false;
    this.naar('bon');
    return { wie, bon: this.bon, dingen: this.regels.map(({ ding }) => ding) };
  }

  private bijnaWeg(): boolean {
    return this.fase === 'bon' && this.gepakt && this.stil > OPZIJ_SEC;
  }

  /** Alleen wie aan deze kassa staat, en alleen in deze stand. */
  private mag(persoon: string, fase: Kassafase): boolean {
    return this.wie === persoon && this.fase === fase;
  }

  private gaNaar(persoon: string, van: Kassafase, nieuw: Kassafase): boolean {
    if (!this.mag(persoon, van)) return false;
    this.naar(nieuw);
    return true;
  }

  private naar(nieuw: Kassafase) {
    this.fase = nieuw;
    this.stil = 0;
    this.versie++;
  }

  private wis() {
    [this.wie, this.regels, this.tas, this.bon] = [null, [], false, null];
    this.naar('welkom');
  }
}
