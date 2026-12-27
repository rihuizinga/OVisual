import { maakKaartcontrole } from '../../../personage/beweging/controle/kaartcontrole';
import type { Personagehouding } from '../../../personage/beweging/beweger';
import type { Plaats, Stand } from '../../../wereld/typen';
import type { Passagier } from '../passagier';

/** Wie zijn kaartje laat zien; zonder `passagier` is dat de speler. */
export interface Klant {
  passagier: Passagier | null;
  /** In de meters van de trein. */
  stand: () => Stand | null;
  zit: boolean;
}

/** Wat de conducteur van buiten moet weten en laat weten. */
export interface Controleopzet {
  /** De speler in de wereld; null als die nu niet te controleren is, zoals tijdens een gesprek met een ander. */
  speler: () => (Stand & { zit: boolean }) | null;
  /** Laat de speler zijn pas zien? */
  toont: () => boolean;
  isGoed: (passagier: Passagier | null) => boolean;
  /** Klinkt er nu iets anders, zoals een omroep? Dan begint hij nog niet tegen de speler. */
  wacht?: () => boolean;
  /** De conducteur staat er, en vraagt om het kaartje. */
  bijVraag: (passagier: Passagier | null) => void;
  /** Het apparaat piept, op deze plek in de wereld. */
  bijPiep: (passagier: Passagier | null, goed: boolean, plek: Plaats) => void;
  /** De speler liet zijn pas niet zien; de conducteur gaat verder. */
  bijLater: () => void;
  /** Deze persoon is klaar. */
  bijKlaar: () => void;
  /** Staat de speler in het gangpad, dan vraagt de conducteur of hij erlangs mag. */
  bijHinder: () => void;
  /** Blijft de conducteur hier nog even staan, zoals voor een gesprek? */
  blijft: () => boolean;
}

/** Zo lang wacht de conducteur op de pas van de speler. */
const GEDULD_S = 25;
/** Loop je zo ver weg, dan gaat de conducteur verder. */
const WEG_M = 2.2;
const LUISTERT = {} as const;

/** Eén keer controleren, vanaf het moment dat de conducteur stilstaat. */
export function maakBeurt(klant: Klant, hier: () => Stand, wereld: (stand: Stand) => Stand, opzet: Controleopzet) {
  const { passagier, zit } = klant;
  let laatst = klant.stand()!;
  const waar = () => wereld((laatst = klant.stand() ?? laatst));
  const wat = passagier && passagier.nummer % 3 > 0 ? 'telefoon' : 'pas';
  const controle = maakKaartcontrole(waar, () => wereld(hier()), { zit, wat, eigenOgen: !passagier && zit });
  let [wachtte, gepiept, klaar]: [number, 'goed' | 'fout' | null, boolean] = [0, null, false];
  opzet.bijVraag(passagier);

  /** Loopt de speler weg of doet die niets, dan is het ook goed. */
  function geeftOp(sec: number): boolean {
    if (passagier || gepiept) return false;
    const plek = klant.stand();
    if (!opzet.toont()) wachtte += sec;
    if (wachtte > GEDULD_S) opzet.bijLater();
    return wachtte > GEDULD_S || !plek || Math.hypot(plek.x - hier().x, plek.z - hier().z) > WEG_M;
  }

  return {
    klant,
    /** Wat de conducteur en de klant nu doen; null als de conducteur verder kan. */
    volg(sec: number): { conducteur: Partial<Personagehouding>; klant: Partial<Personagehouding>; piept: boolean | null } | null {
      if (geeftOp(sec) || (klaar && !opzet.blijft())) return null;
      const beeld = controle.volg(sec, passagier !== null || opzet.toont());
      let piept: boolean | null = null;
      if (beeld.piept) {
        piept = opzet.isGoed(passagier);
        gepiept = piept ? 'goed' : 'fout';
        opzet.bijPiep(passagier, piept, beeld.reiziger.kaart?.bij ?? waar());
      }
      klaar ||= beeld.klaar;
      const sip = gepiept === 'fout' ? { gezicht: 'neutraal' as const } : LUISTERT;
      return { conducteur: { ...beeld.conducteur, ...sip }, klant: { ...beeld.reiziger, ...sip }, piept };
    },
  };
}

export type Beurt = ReturnType<typeof maakBeurt>;
