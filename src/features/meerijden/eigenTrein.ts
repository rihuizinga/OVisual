import type * as THREE from 'three';
import { zetGloed } from '@/lib/3d/licht/lampen';
import type { PadPlek } from '@/lib/3d/spoor/spoorpad';
import { laadTrein } from '@/lib/3d/trein/bouwTrein';
import { bouwTreinwereld, type Treinwereld } from '@/lib/3d/trein/treinwereld';
import type { TreinOpPerron } from '@/services/ov/types';
import { kiesRaamplek, type Raamplek } from './raamplek';

/** Lengte zolang de echte trein niet bekend is. */
const LENGTE_M = 100;

/** De trein van de reiziger; onzichtbaar tot NS vertelt hoe hij eruitziet. */
export function maakEigenTrein(scene: THREE.Scene) {
  let trein: Treinwereld | null = null;
  let raamplek: Raamplek | null = null;
  let lampen = 0;
  let halte = '';
  let gestopt = false;
  const lengte = () => trein?.lengte ?? LENGTE_M;

  return {
    lengte,
    /** Zitplaats waar je uit het raam kijkt; null zolang de trein er niet is. */
    raamplek: () => raamplek,
    async laad(gemeld: TreinOpPerron) {
      const geladen = await laadTrein(gemeld);
      if (!geladen || gestopt) return false;
      trein = bouwTreinwereld(geladen);
      raamplek = kiesRaamplek(trein.lokaal.zitplekken, trein.lengte);
      zetGloed(trein.groep, lampen);
      if (halte) trein.zetScherm(halte);
      scene.add(trein.groep);
      return true;
    },
    /** `midden` is de plek van het midden van de trein langs de baan. */
    zetOp(plekOp: (langs: number) => PadPlek, midden: number) {
      trein?.zetOp(plekOp, midden + lengte() / 2);
      // De neus gaat hier altijd voorop, ook als het middelpunt van de wereld net verschuift.
      trein?.zetRichting(1);
    },
    ververs: (sec: number, camera: THREE.Vector3) => trein?.ververs(sec, camera),
    /** Midden van de trein, `langs` meter achter de neus, met de rijrichting. */
    plekIn(langs: number): PadPlek | null {
      if (!trein) return null;
      const [voor, achter] = [langs - 0.5, langs + 0.5].map((plek) => trein!.naarWereld({ langs: plek, opzij: 0, hoogte: 0 }));
      const [dx, dz] = [voor!.x - achter!.x, voor!.z - achter!.z];
      const lang = Math.hypot(dx, dz) || 1;
      return { x: (voor!.x + achter!.x) / 2, z: (voor!.z + achter!.z) / 2, dx: dx / lang, dz: dz / lang };
    },
    /** Volgende halte op de schermen in de trein. */
    toonHalte(naam: string | undefined) {
      const tekst = naam ? `Volgende halte\n${naam}` : 'Eindpunt';
      if (tekst === halte) return;
      halte = tekst;
      trein?.zetScherm(tekst);
    },
    zetLampen(sterkte: number) {
      lampen = sterkte;
      if (trein) zetGloed(trein.groep, sterkte);
    },
    stop() {
      gestopt = true;
      trein?.opruimen();
      trein = null;
    },
  };
}
