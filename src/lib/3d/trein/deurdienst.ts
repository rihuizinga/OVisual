import type * as THREE from 'three';
import { vertrekstand } from '../wereld/vertrek';

/** Zo lang duurt openen of sluiten, en zo lang knippert het licht vooraf. */
const [BEWEEG_S, WAARSCHUW_S] = [2.6, 1.8];
/** Vanaf hier kun je erdoor. */
export const DOORLOOP = 0.9;

export type Deurgroep = 'gewoon' | 'eigen';
export type Deurbeweging = 'opent' | 'sluit' | 'stil';

/** Eén deur die op tempo open- en dichtgaat. */
function maakDeur() {
  let [nu, doel, wacht, klok] = [0, 0, 0, 0];
  return {
    get stand() { return nu; },
    get dicht() { return nu === 0 && doel === 0; },
    get bezig() { return nu !== doel; },
    get beweging(): Deurbeweging { return nu === doel || wacht > 0 ? 'stil' : doel > nu ? 'opent' : 'sluit'; },
    get knippert() { return nu !== doel && klok % 0.6 < 0.35; },
    zet(open: number) {
      nu = doel = open;
      wacht = 0;
    },
    open() {
      if (doel !== 1) wacht = nu > 0 ? 0 : 0.4;
      doel = 1;
    },
    sluit() {
      if (doel !== 0) wacht = WAARSCHUW_S;
      doel = 0;
    },
    stap(sec: number) {
      if (nu === doel) return;
      klok += sec;
      wacht -= sec;
      if (wacht <= 0) nu = doel > nu ? Math.min(1, nu + sec / BEWEEG_S) : Math.max(0, nu - sec / BEWEEG_S);
    },
  };
}

type Eendeur = ReturnType<typeof maakDeur>;

/** Bij het rijden is alles dicht, behalve een deur waar iemand in staat: die wacht en sluit daarna op tempo. */
function houdDicht(alle: Eendeur[], gehouden: Set<Eendeur>, bezet: (deur: number) => boolean) {
  alle.forEach((deur, i) => {
    if (!deur.dicht && bezet(i)) {
      gehouden.add(deur);
      deur.open();
    } else if (gehouden.has(deur) && !deur.dicht) deur.sluit();
    else {
      gehouden.delete(deur);
      deur.zet(0);
    }
  });
}

export interface Deurbeeld {
  /** Per deur: hoe ver open, en of het lampje brandt. Mag langer zijn dan het aantal deuren. */
  deuren: THREE.Vector2[];
  lampen: THREE.Object3D;
  /** Aan welke kant een perron ligt: rechts en links. */
  perron: THREE.Vector2;
}

interface Opzet extends Deurbeeld {
  aantal: number;
  /** Nummer van de deur van de conducteur; -1 als die er niet is. */
  eigen: number;
}

/**
 * De deuren aan de perronkant: zelf te zetten, met `open` en `sluit` op tempo, of met `volg` op de tijdlijn van het vertrek.
 * Elke deur beweegt voor zich; de deur van de conducteur (`eigen`) volgt bij het vertrek zijn eigen tijd.
 */
export function maakDeurdienst({ deuren, lampen, perron, aantal, eigen }: Opzet, rijdt: () => boolean, kant: () => 1 | -1 | null) {
  const alle = Array.from({ length: aantal }, maakDeur);
  const groepen = { gewoon: alle.filter((_, i) => i !== eigen), eigen: alle.filter((_, i) => i === eigen) };
  const verst = (groep: Deurgroep) => Math.max(0, ...groepen[groep].map(({ stand }) => stand));
  /** Bij het vertrek laten de knoppen de deuren niet meer opengaan. */
  let vertrekt = false;
  const gehouden = new Set<Eendeur>();
  const kies = (groep?: Deurgroep) => (groep ? groepen[groep] : alle);

  function toon() {
    perron.set(Number(kant() === 1), Number(kant() === -1));
    alle.forEach(({ stand, knippert }, i) => deuren[i]?.set(stand, Number(knippert)));
    lampen.visible = kant() !== null && alle.some(({ knippert }) => knippert);
  }
  toon();

  function openAlle(deel: typeof alle): boolean {
    if (rijdt() || !kant()) return false;
    for (const deur of deel) deur.open();
    return true;
  }
  /** Knippert eerst en gaat dan dicht. */
  function sluit(groep?: Deurgroep) {
    for (const deur of kies(groep)) deur.sluit();
  }

  return {
    /** Hoe ver de gewone deuren open zijn, van 0 tot 1; de verste telt. */
    get stand() { return verst('gewoon'); },
    /** Alles dicht, ook de deur van de conducteur: klaar om te vertrekken. */
    get dicht() { return alle.every((deur) => deur.dicht); },
    van: (groep: Deurgroep) => ({ stand: verst(groep) }),
    /** Stand en beweging van één deur. */
    bij: (nummer: number) => {
      const { stand, beweging, knippert } = alle[nummer]!;
      return { stand, beweging, knippert };
    },
    /** Zet de deuren direct; tijdens het rijden blijven ze dicht. */
    zet(ver: number, groep?: Deurgroep) {
      for (const deur of kies(groep)) deur.zet(rijdt() ? 0 : Math.max(0, Math.min(1, ver)));
      toon();
    },
    /** Gaat open; false als dat niet mag omdat de trein rijdt of er geen perron is. */
    open: (groep?: Deurgroep) => openAlle(kies(groep)),
    /** Eén deur, zoals met de knop ernaast. */
    openDeur: (nummer: number) => openAlle(alle.slice(nummer, nummer + 1)),
    sluit,
    /**
     * Volgt `vertrekstand`. Staat er iemand in een opening die dichtgaat, dan gaat die deur weer open tot de opening vrij is.
     * Wacht dus met wegrijden tot `dicht` waar is.
     */
    volg(nog: number, bezet: (deur: number) => boolean = () => false) {
      const { deuren: gewoon, eigenDeur } = vertrekstand(nog);
      vertrekt = gewoon !== 'open';
      alle.forEach((deur, i) => {
        const wens = i === eigen ? eigenDeur : gewoon;
        if (wens === 'open' || (!deur.dicht && bezet(i))) openAlle([deur]);
        else deur.sluit();
      });
    },
    /** Doen de knoppen bij de deuren het nu? */
    vrij: () => !rijdt() && kant() !== null && !vertrekt,
    bezig: () => alle.some((deur) => deur.bezig),
    toon,
    /** `bezet` zegt of er iemand in een deuropening staat; dan gaat die niet dicht, ook niet als de trein al rijdt. */
    stap(sec: number, bezet: (deur: number) => boolean = () => false) {
      if (rijdt()) {
        vertrekt = false;
        houdDicht(alle, gehouden, bezet);
      } else gehouden.clear();
      for (const deur of alle) deur.stap(sec);
      toon();
    },
  };
}

export type Deurdienst = ReturnType<typeof maakDeurdienst>;
