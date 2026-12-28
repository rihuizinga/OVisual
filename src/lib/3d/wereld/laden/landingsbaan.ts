import { meng, vloeiend } from '@/lib/rekenen/getal';
import { HELLING } from '../meekijken';
import type { Plaats, Stand } from '../typen';
import { BEGIN_M, kijkhoek, OPSTIJG_M, zoomBij } from '../zoom';

/** Zo hoog begin je: de wijk die je net op de kaart zag, past in beeld. */
const HOOG_M = 320;
/** Tot dit deel vlieg je; daarna sta je en schuift de camera nog naar je toe. */
const VLIEG_TOT = 0.87;
/** Tot dit deel van de vlucht draai je om de plek heen; daarna vlieg je er recht op af. */
const DRAAI_TOT = 0.75;
/** Na dit deel van de vlucht vlieg je op je volle afstand; je begint er recht boven, zoals op de kaart. */
const WEG_VAN_MIDDEN = 0.3;
/** Recht omlaag kan de camera niet, dit is het meest. */
const STEILST = 1.35;
/** Vlak boven de grond kijk je op, tot je gewoon voor je uit kijkt. */
const OPKIJKEN_M = 14;
const HOOFD_M = 1.6;

/** Hoe je aan komt vliegen. */
export interface Aanvlucht {
  /** Zoveel draai je om je beginplek heen, in radialen; de kant hangt af van het teken. */
  draai: number;
  /** Meters afstand per meter hoogte: hoe groter, hoe schuiner je aankomt en hoe meer je van de gevels ziet. */
  schuin: number;
}

export interface Landingsbeeld {
  plek: Plaats;
  zoom: number;
  hoek: number;
  helling: number;
}

const RONDJE = (200 * Math.PI) / 180;
/** Van mooi naar altijd goed: staat er een gebouw in de weg, dan kom je steiler of over de andere kant. */
export const AANVLUCHTEN: readonly Aanvlucht[] = [1.1, 0.75, 0.4].flatMap((schuin) =>
  [RONDJE, -RONDJE].map((draai) => ({ draai, schuin })));
export const RECHT_OMLAAG: Aanvlucht = { draai: RONDJE, schuin: 0 };

/** Je komt rustig op gang en remt vlak boven de stoep. */
const hoogteOp = (deel: number) => HOOG_M * (1 - deel * deel * (2 - deel)) ** 2;

/** Het beeld tijdens de landing: `deel` loopt van 0 (hoog) naar 1 (achter je personage). Je kijkt steeds naar je beginplek. */
export function landingsbeeld(deel: number, doel: Stand, { draai, schuin }: Aanvlucht): Landingsbeeld {
  const vlucht = Math.min(1, deel / VLIEG_TOT);
  const hoogte = hoogteOp(vlucht);
  const hoek = doel.hoek + draai * (1 - vloeiend(Math.min(1, vlucht / DRAAI_TOT)));
  const ver = hoogte * schuin * vloeiend(Math.min(1, vlucht / WEG_VAN_MIDDEN));
  const plek = { x: doel.x - Math.sin(hoek) * ver, y: doel.y + hoogte, z: doel.z + Math.cos(hoek) * ver };
  const zoom = deel < VLIEG_TOT ? zoomBij(hoogte) : meng(OPSTIJG_M, BEGIN_M, vloeiend((deel - VLIEG_TOT) / (1 - VLIEG_TOT)));
  const naarPlek = Math.min(STEILST, Math.atan2(hoogte + HOOFD_M, ver));
  const gewenst = meng(HELLING, naarPlek, Math.min(1, hoogte / OPKIJKEN_M));
  // Hoog in de lucht kijkt de camera uit zichzelf al steiler; dat gaat eraf.
  return { plek, zoom, hoek, helling: gewenst - (kijkhoek(zoom, 0) - kijkhoek(BEGIN_M, 0)) };
}

/** Lager dan dit kan er een gebouw in de weg staan. */
const DAKEN_M = 150;
const STUKKEN = 60;

/** Het lage stuk van de aanvlucht, als lijn van punten op hoofdhoogte. */
export function lageLijn(doel: Stand, aanvlucht: Aanvlucht): Plaats[] {
  return Array.from({ length: STUKKEN + 1 }, (_, i) => landingsbeeld((i / STUKKEN) * VLIEG_TOT, doel, aanvlucht).plek)
    .filter(({ y }) => y - doel.y < DAKEN_M)
    .map((plek) => ({ ...plek, y: plek.y + HOOFD_M }));
}

/** De mooiste aanvlucht waar niets in de weg staat. */
export function kiesAanvlucht(doel: Stand, vrij: (lijn: readonly Plaats[]) => boolean): Aanvlucht {
  return AANVLUCHTEN.find((aanvlucht) => vrij(lageLijn(doel, aanvlucht))) ?? RECHT_OMLAAG;
}
