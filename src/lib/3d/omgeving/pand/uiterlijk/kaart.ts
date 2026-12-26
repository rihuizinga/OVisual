import type { Kaartpand } from '@/services/omgeving/types';
import type { Projectie } from '../../../spoor/wereld';
import type { Kleur, Materiaal, Pandgegevens, Pandstijl } from '../typen';

/** Een gebouw van de kaart, op zijn plek rond het station. */
export interface Kaartkleur {
  x: number;
  z: number;
  grondvlak: number;
  gevel: string | null;
  gevelmateriaal: string | null;
  dak: string | null;
  dakmateriaal: string | null;
}

/** Kaartmakers kiezen vaak een kleurnaam als "rood"; dit is de steen die ze daarmee bedoelen. */
const BEDOELD: Record<string, Kleur> = {
  '#FFFFFF': [230, 227, 217], '#8B4513': [128, 88, 66], '#FFA500': [176, 108, 76], '#FF0000': [150, 78, 62], '#FFFF00': [196, 170, 118],
  '#000000': [62, 60, 60], '#A52A2A': [140, 76, 62], '#800000': [116, 62, 54], '#F5F5DC': [220, 212, 188],
};

const GEVELS: Record<string, Materiaal> = {
  brick: 'baksteen', plaster: 'stuc', concrete: 'beton', cement_block: 'beton', wood: 'hout', timber_framing: 'stuc', metal: 'metaal',
  glass: 'glasgevel', stone: 'natuursteen',
};
const SCHUIN: Record<string, Materiaal> = { slate: 'lei', metal: 'zink', glass: 'glasdak' };
const PLAT: Record<string, Materiaal> = {
  tar_paper: 'bitumen', gravel: 'grind', grass: 'sedum', plastic: 'lichtdak', metal: 'trapdak', glass: 'glasdak', concrete: 'bitumen',
};

export function leesKaartkleur(hex: string): Kleur | null {
  const naam = hex.toUpperCase();
  if (BEDOELD[naam]) return BEDOELD[naam];
  if (!/^#[0-9A-F]{6}$/.test(naam)) return null;
  const getal = Number.parseInt(naam.slice(1), 16);
  const kleur = [getal >> 16, (getal >> 8) & 255, getal & 255] as const;
  const grijs = kleur[0] * 0.3 + kleur[1] * 0.59 + kleur[2] * 0.11;
  const demp = (waarde: number) => Math.max(44, Math.min(228, grijs + (waarde - grijs) * 0.8));
  return [demp(kleur[0]), demp(kleur[1]), demp(kleur[2])];
}

export const naarKaartkleuren = (panden: readonly Kaartpand[], naar: Projectie): Kaartkleur[] =>
  panden.map(([lat, lng, grondvlak, gevel, gevelmateriaal, dak, dakmateriaal]) => {
    const [x, z] = naar([lat, lng]);
    return { x, z, grondvlak, gevel, gevelmateriaal, dak, dakmateriaal };
  });

/** Zoekt bij een gebouw van het Kadaster hetzelfde gebouw op de kaart: zelfde plek en ongeveer even groot. */
export function zoekKaartkleur(kaart: readonly Kaartkleur[], { x, z, grondvlak }: Pandgegevens): Kaartkleur | null {
  let [beste, afstand]: [Kaartkleur | null, number] = [null, Math.max(3, Math.min(12, Math.sqrt(grondvlak) * 0.22))];
  for (const pand of kaart) {
    const ver = Math.hypot(pand.x - x, pand.z - z);
    if (ver >= afstand || pand.grondvlak < grondvlak * 0.55 || pand.grondvlak > grondvlak * 1.8) continue;
    [beste, afstand] = [pand, ver];
  }
  return beste;
}

/** Wat op de kaart staat, gaat voor onze schatting. */
export function metKaart(stijl: Pandstijl, kaart: Kaartkleur | null): Pandstijl {
  if (!kaart) return stijl;
  const muur = kaart.gevel ? leesKaartkleur(kaart.gevel) : null;
  const dak = kaart.dak ? leesKaartkleur(kaart.dak) : null;
  const [schuin, plat] = [SCHUIN[kaart.dakmateriaal ?? ''], PLAT[kaart.dakmateriaal ?? '']];
  const uit = { ...stijl, herkomst: { ...stijl.herkomst } };
  uit.muurmateriaal = GEVELS[kaart.gevelmateriaal ?? ''] ?? (muur && stijl.muurmateriaal === 'glasgevel' ? 'metaal' : stijl.muurmateriaal);
  if (muur) {
    uit.muur = muur;
    uit.herkomst.muur = 'kaart';
  }
  if (schuin) uit.schuinmateriaal = schuin;
  if (plat) uit.platmateriaal = plat;
  if (dak) {
    [uit.schuindak, uit.platdak] = [dak, dak];
    uit.herkomst.dak = 'kaart';
  }
  return uit;
}
