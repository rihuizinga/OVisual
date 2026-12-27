import type * as THREE from 'three';
import { maakPersonages } from '../personage/personages';
import type { Plaats } from '../wereld/typen';
import type { Kleerkast } from './kleerkast';
import type { Reiziger } from './typen';

const VERBORGEN_Y = -500;
/** Van iets hoger gemeten telt alleen wie echt voor je neus staat als dichtbij: dat scheelt de helft van het tekenwerk. */
const HOGER_M = 4;
/** Zo lang is een gewone pas. */
const PAS_M = 0.7;

/** Tekent alle reizigers samen, met één set tekenopdrachten. Wie je niet ziet, tekenen we niet. */
export function maakBeeld(reizigers: readonly Reiziger[], kleerkast: Kleerkast, { zuinig = false } = {}) {
  const personages = maakPersonages(reizigers.map(({ uiterlijk }) => uiterlijk), { zuinig });
  // Alles één keer aantrekken, zodat elk kledingstuk al getekend is voordat iemand het echt draagt.
  for (const uiterlijk of kleerkast.alles) personages.zetUiterlijk(0, uiterlijk);
  const zichtbaar = reizigers.map(() => true);
  const pas = reizigers.map(() => 0);
  const stappers: Reiziger[] = [];

  /** Wie achter je loopt, tekenen we niet; zijn stappen hoor je wel. */
  function loopOngezien({ nr, houding: { snelheid } }: Reiziger, sec: number): boolean {
    const was = pas[nr]!;
    pas[nr] = snelheid > 0.2 ? (was + (snelheid * sec) / PAS_M) % 1 : 0;
    return pas[nr]! < was && snelheid > 0.2;
  }

  return {
    groep: personages.groep,
    /** Bij wie er dit beeld een voet neerkwam; begin elk beeld met `stappers.length = 0`. */
    stappers,
    kleed: ({ nr, uiterlijk }: Reiziger) => personages.zetUiterlijk(nr, uiterlijk),
    /** Geeft iemand iets in de hand dat eraan hangt, zoals een tas of een hondenlijn; met `null` laat die weer los. */
    geefInHand: ({ nr }: Reiziger, ding: THREE.Object3D | null) => personages.houd(nr, ding, 'hangt'),
    /** `sec` is de tijd sinds iemand voor het laatst bewoog; 0 als dat dit beeld niet gebeurde. */
    zet(r: Reiziger, sec: number, teken: boolean) {
      const { nr, houding } = r;
      const zie = r.aanwezig && teken;
      if (zie && (sec > 0 || !zichtbaar[nr])) personages.zet(nr, houding, zichtbaar[nr] ? sec : 0);
      else if (!zie && zichtbaar[nr]) personages.zet(nr, { ...houding, y: VERBORGEN_Y, trap: undefined }, 0);
      zichtbaar[nr] = zie;
      if (sec > 0 && r.aanwezig && (zie ? personages.landt(nr) : loopOngezien(r, sec))) stappers.push(r);
    },
    klaar: ({ x, y, z }: Plaats) => personages.klaar({ x, y: y + HOGER_M, z }),
    opruimen: personages.opruimen,
  };
}

export type Beeld = ReturnType<typeof maakBeeld>;
