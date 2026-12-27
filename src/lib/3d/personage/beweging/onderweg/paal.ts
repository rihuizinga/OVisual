import { klem, vloeiend } from '@/lib/rekenen/getal';
import type { Plaats, Stand } from '../../../wereld/typen';
import { brengHand, type Handstand } from '../hand/inchecken';
import type { Greep } from '../hand/vasthouden';
import { HUID, sluitOm, zetVingers } from '../hand/vingers';
import type { Pose } from '../pose';
import { naarWereld, vanuitLijf } from '../werk';

/** Zo dik is een paal in de trein, zo hoog pak je hem, en zo lang doet de arm erover. */
const [STRAAL_M, HOOG_M, PAKT_S] = [0.019, 1.22, 0.55];
/** Zo staat iemand bij een paal: opzij en ervoor, in meters. */
const [OPZIJ_M, VOOR_M] = [0.24, 0.32];
const GREEP: Greep = { huid: HUID, diep: STRAAL_M, langs: 0.088, duim: 0 };
const OM = sluitOm({ x: HUID + STRAAL_M, y: GREEP.langs, diep: STRAAL_M, breed: STRAAL_M });
/** De hand staat rechtop om de paal: vingers langs de buitenkant naar voren, de palm naar binnen. */
const HAND: Handstand = { vingers: [-0.32, 0.1, -0.942], palm: [-0.947, 0, 0.322] };

const wereld = { x: 0, y: 0, z: 0 };
const plek = new Float64Array(3);

/**
 * Waar iemand staat die een paal vasthoudt en naar `hoek` kijkt. Met een telefoon of koffie in de hand hoort de paal `links`.
 * Geef dezelfde plek van de paal, met de hoogte van de hand, daarna mee als `paal`.
 */
export function paalplek(paal: Plaats, hoek: number, links = false): Stand {
  const opzij = links ? OPZIJ_M : -OPZIJ_M;
  const [c, s] = [Math.cos(hoek), Math.sin(hoek)];
  return { x: paal.x + c * opzij - s * VOOR_M, y: paal.y, z: paal.z + s * opzij + c * VOOR_M, hoek };
}

/** Het punt waar iemand een paal vastpakt, als die op `voet` staat. */
export const paalgreep = (voet: Plaats, lengte = 1.75): Plaats => ({ x: voet.x, y: voet.y + (HOOG_M * lengte) / 1.75, z: voet.z });

/** Eén hand aan een paal. In een rijdende trein blijft die daar, ook als het lijf wiegt. */
export function maakPaalhand() {
  const lokaal = new Float32Array(3);
  let [uit, links] = [0, false];
  return {
    uit: () => uit,
    volg(h: Stand & { paal?: Plaats }, sec: number, schaal: number, rechtsVol: boolean, meteen: boolean) {
      if (h.paal) {
        vanuitLijf(h, h.paal, schaal, lokaal);
        if (uit === 0) links = lokaal[0]! < 0 || rechtsVol;
      }
      uit = meteen ? Number(h.paal !== undefined) : klem(uit + (h.paal ? sec : -sec) / PAKT_S);
    },
    /** Pas nadat het skelet staat. */
    zet(p: Pose, h: Stand, schaal: number) {
      if (uit <= 0) return;
      const w = vloeiend(uit);
      naarWereld(h, lokaal, schaal, wereld);
      [plek[0], plek[1], plek[2]] = [wereld.x, wereld.y, wereld.z];
      zetVingers(p, links, OM, w);
      brengHand(p, links, w, h.hoek, HAND, GREEP, GREEP.huid + GREEP.diep / schaal, plek);
    },
  };
}
