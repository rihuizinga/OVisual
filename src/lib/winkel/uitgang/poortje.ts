const OPEN_SEC = 4.5;

/** Het poortje bij de uitgang: even open, en dan weer dicht. Zonder poortje is het altijd open. */
export class Poortje {
  readonly aanwezig: boolean;
  private nog = 0;

  constructor(aanwezig: boolean) {
    this.aanwezig = aanwezig;
  }

  isOpen(): boolean {
    return !this.aanwezig || this.nog > 0;
  }

  open() {
    this.nog = OPEN_SEC;
  }

  /** Er loopt iemand door: niet dichtslaan. */
  houdOpen() {
    if (this.nog > 0) this.nog = Math.max(1, this.nog);
  }

  /** Geeft terug of het nog bezig was. */
  tik(sec: number): boolean {
    const was = this.nog > 0;
    this.nog = Math.max(0, this.nog - sec);
    return was;
  }
}
