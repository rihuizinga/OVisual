import type * as THREE from 'three';

/** Zo lang duurt openen of sluiten, en zo lang knippert het licht vooraf. */
const [BEWEEG_S, WAARSCHUW_S] = [2.6, 1.8];

/** De deuren aan de perronkant: zelf te zetten, of met `open` en `sluit` op tempo, met een knipperend licht. */
export function maakDeurdienst(stand: THREE.Vector2, lampen: THREE.Object3D, rijdt: () => boolean, kant: () => 1 | -1 | null) {
  let nu = 0;
  let doel = 0;
  let wacht = 0;
  let klok = 0;
  lampen.visible = false;

  function toon() {
    const zij = kant();
    stand.set(zij === 1 ? nu : 0, zij === -1 ? nu : 0);
  }

  return {
    /** Hoe ver de deuren open zijn, van 0 tot 1. */
    get stand() {
      return nu;
    },
    /** Dicht en klaar om te vertrekken. */
    get dicht() {
      return nu === 0 && doel === 0;
    },
    /** Zet de deuren direct; tijdens het rijden blijven ze dicht. */
    zet(open: number) {
      nu = doel = rijdt() ? 0 : Math.max(0, Math.min(1, open));
      wacht = 0;
      lampen.visible = false;
      toon();
    },
    /** Gaat open; false als dat niet mag omdat de trein rijdt of er geen perron is. */
    open(): boolean {
      if (rijdt() || !kant()) return false;
      if (doel !== 1) wacht = 0.4;
      doel = 1;
      return true;
    },
    /** Knippert eerst en gaat dan dicht. */
    sluit() {
      if (doel !== 0) wacht = WAARSCHUW_S;
      doel = 0;
    },
    bezig: () => nu !== doel,
    toon,
    stap(sec: number) {
      if (rijdt() && nu > 0) nu = doel = 0;
      if (nu !== doel) {
        klok += sec;
        wacht -= sec;
        if (wacht <= 0) nu = doel > nu ? Math.min(1, nu + sec / BEWEEG_S) : Math.max(0, nu - sec / BEWEEG_S);
      }
      lampen.visible = nu !== doel && klok % 0.6 < 0.35;
      toon();
    },
  };
}

export type Deurdienst = ReturnType<typeof maakDeurdienst>;
