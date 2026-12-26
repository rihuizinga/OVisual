import type * as THREE from 'three';
import { vertrekstand } from '../wereld/vertrek';

/** Zo lang duurt openen of sluiten, en zo lang knippert het licht vooraf. */
const [BEWEEG_S, WAARSCHUW_S] = [2.6, 1.8];
/** Vanaf hier kun je erdoor. */
export const DOORLOOP = 0.9;

export type Deurgroep = 'gewoon' | 'eigen';
export type Deurbeweging = 'opent' | 'sluit' | 'stil';

/** Deuren die samen bewegen. */
function maakGroep() {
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

export interface Deurbeeld {
  /** Hoe ver open: rechts en links, en daarna hetzelfde voor de deur van de conducteur. */
  stand: THREE.Vector4;
  /** Welke lampjes nu branden, in dezelfde volgorde. */
  licht: THREE.Vector4;
  lampen: THREE.Object3D;
  /** Aan welke kant een perron ligt: rechts en links. */
  perron: THREE.Vector2;
}

/**
 * De deuren aan de perronkant: zelf te zetten, met `open` en `sluit` op tempo, of met `volg` op de tijdlijn van het vertrek.
 * De deur van de conducteur (`eigen`) beweegt los van de rest.
 */
export function maakDeurdienst({ stand, licht, lampen, perron }: Deurbeeld, rijdt: () => boolean, kant: () => 1 | -1 | null) {
  const groepen = { gewoon: maakGroep(), eigen: maakGroep() };
  const alle = Object.values(groepen);
  /** Bij het vertrek laten de knoppen de deuren niet meer opengaan. */
  let vertrekt = false;
  const kies = (groep?: Deurgroep) => (groep ? [groepen[groep]] : alle);

  function toon() {
    const [rechts, links] = [kant() === 1 ? 1 : 0, kant() === -1 ? 1 : 0];
    const { gewoon, eigen } = groepen;
    perron.set(rechts, links);
    stand.set(rechts * gewoon.stand, links * gewoon.stand, rechts * eigen.stand, links * eigen.stand);
    const [a, b] = [Number(gewoon.knippert), Number(eigen.knippert)];
    licht.set(rechts * a, links * a, rechts * b, links * b);
    lampen.visible = licht.lengthSq() > 0;
  }
  toon();

  function open(groep?: Deurgroep): boolean {
    if (rijdt() || !kant()) return false;
    for (const deel of kies(groep)) deel.open();
    return true;
  }
  /** Knippert eerst en gaat dan dicht. */
  function sluit(groep?: Deurgroep) {
    for (const deel of kies(groep)) deel.sluit();
  }

  return {
    /** Hoe ver de gewone deuren open zijn, van 0 tot 1. */
    get stand() { return groepen.gewoon.stand; },
    /** Alles dicht, ook de deur van de conducteur: klaar om te vertrekken. */
    get dicht() { return alle.every((deel) => deel.dicht); },
    /** Stand en beweging van één groep. */
    van: (groep: Deurgroep) => ({ stand: groepen[groep].stand, beweging: groepen[groep].beweging, knippert: groepen[groep].knippert }),
    /** Zet de deuren direct; tijdens het rijden blijven ze dicht. */
    zet(ver: number, groep?: Deurgroep) {
      for (const deel of kies(groep)) deel.zet(rijdt() ? 0 : Math.max(0, Math.min(1, ver)));
      toon();
    },
    /** Gaat open; false als dat niet mag omdat de trein rijdt of er geen perron is. */
    open, sluit,
    /**
     * Volgt `vertrekstand`. Staat er iemand in een opening die dichtgaat, dan gaat die groep weer open tot de opening vrij is.
     * Wacht dus met wegrijden tot `dicht` waar is.
     */
    volg(nog: number, bezet: (groep: Deurgroep) => boolean = () => false) {
      const { deuren, eigenDeur } = vertrekstand(nog);
      vertrekt = deuren !== 'open';
      for (const [groep, wens] of [['gewoon', deuren], ['eigen', eigenDeur]] as const) {
        if (wens === 'open' || (!groepen[groep].dicht && bezet(groep))) open(groep);
        else sluit(groep);
      }
    },
    /** Doen de knoppen bij de deuren het nu? */
    vrij: () => !rijdt() && kant() !== null && !vertrekt,
    bezig: () => alle.some((deel) => deel.bezig),
    toon,
    stap(sec: number) {
      for (const deel of alle) {
        if (rijdt()) {
          deel.zet(0);
          vertrekt = false;
        }
        deel.stap(sec);
      }
      toon();
    },
  };
}

export type Deurdienst = ReturnType<typeof maakDeurdienst>;
