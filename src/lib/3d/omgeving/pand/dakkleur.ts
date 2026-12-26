import { DAKKLEUREN } from './kleuren';
import { toeval } from './toeval';
import type { Fotobeeld, Kleur, Materiaal, Pandgegevens, Pandstijl } from './typen';
import { SOORT, type Pandvorm } from './vlakken';

const PROEVEN = 48;
const MINSTENS = 9;
/** Schaduw en lantaarns vallen buiten dit deel van de proeven, van donker naar licht. */
const [VANAF, TOT] = [0.45, 0.85];

function proef({ pixels, zijde, maat }: Fotobeeld, x: number, z: number): Kleur | null {
  const [kolom, rij] = [Math.floor((x / maat + 0.5) * zijde), Math.floor((z / maat + 0.5) * zijde)];
  if (kolom < 0 || rij < 0 || kolom >= zijde || rij >= zijde) return null;
  const i = (rij * zijde + kolom) * 4;
  return [pixels[i]!, pixels[i + 1]!, pixels[i + 2]!];
}

const licht = ([r, g, b]: Kleur) => 0.3 * r + 0.59 * g + 0.11 * b;

/** Middelste kleur van het belichte deel; losse vlekken en schaduw tellen zo niet mee. */
export function middelsteKleur(kleuren: Kleur[]): Kleur | null {
  if (kleuren.length < MINSTENS) return null;
  const gesorteerd = [...kleuren].sort((a, b) => licht(a) - licht(b));
  const deel = gesorteerd.slice(Math.floor(gesorteerd.length * VANAF), Math.ceil(gesorteerd.length * TOT));
  const midden = (k: 0 | 1 | 2) => deel.map((kleur) => kleur[k]).sort((a, b) => a - b)[Math.floor(deel.length / 2)]!;
  return [midden(0), midden(1), midden(2)];
}

/** Kleur van het schuine of platte dak in de luchtfoto, gemeten op vaste plekken binnen het dakvlak. */
export function meetDakkleur(
  foto: Fotobeeld, vorm: Pandvorm, { plek, index }: { plek: Float32Array; index: Uint32Array }, schuin: boolean,
): Kleur | null {
  const deze = vorm.driehoeken.map((_, i) => i).filter((i) => {
    const omhoog = vorm.normaal[i * 3 + 1]!;
    return vorm.soort[i] === SOORT.dak && omhoog > 0 && omhoog < 0.985 === schuin && vorm.oppervlak[i]! > 0.5;
  });
  const totaal = deze.reduce((som, i) => som + vorm.oppervlak[i]!, 0);
  const kleuren: Kleur[] = [];
  for (const i of deze) {
    const aantal = Math.max(1, Math.round((PROEVEN * vorm.oppervlak[i]!) / totaal));
    const [a, b, c] = [0, 1, 2].map((k) => index[vorm.driehoeken[i]! + k]! * 3) as [number, number, number];
    for (let n = 0; n < aantal; n++) {
      // Naar het midden getrokken, want aan de rand ligt vaak een goot of de straat.
      let [u, v] = [toeval('u', i * 97 + n), toeval('v', i * 97 + n)];
      if (u + v > 1) [u, v] = [1 - u, 1 - v];
      [u, v] = [u * 0.76 + 0.08, v * 0.76 + 0.08];
      const x = plek[a]! + (plek[b]! - plek[a]!) * u + (plek[c]! - plek[a]!) * v;
      const z = plek[a + 2]! + (plek[b + 2]! - plek[a + 2]!) * u + (plek[c + 2]! - plek[a + 2]!) * v;
      const kleur = proef(foto, x, z);
      if (kleur) kleuren.push(kleur);
    }
  }
  return middelsteKleur(kleuren);
}

/** Warmte: rood min blauw ten opzichte van de lichtheid. Groen: groen boven rood en blauw. */
const tint = (kleur: Kleur) => {
  const l = licht(kleur) || 1;
  return { l, warm: (kleur[0] - kleur[2]) / l, groen: (kleur[1] - (kleur[0] + kleur[2]) / 2) / l };
};

/** Kiest dakpannen, leien of metaal bij een gemeten kleur. */
export function schuinMateriaalBij(kleur: Kleur, { bouwjaar, hoogte, grondvlak }: Pandgegevens, geschat: Materiaal): Materiaal {
  const { l, warm } = tint(kleur);
  if (geschat === 'glasdak' || geschat === 'trapdak') return geschat;
  if (warm > 0.3) return 'dakpan';
  if (bouwjaar < 1945 && (hoogte > 22 || grondvlak > 600)) return warm < -0.12 && l > 120 ? 'zink' : 'lei';
  if (l > 178) return 'zink';
  return geschat === 'lei' ? 'lei' : 'vlakkepan';
}

export function platMateriaalBij(kleur: Kleur, { grondvlak }: Pandgegevens, geschat: Materiaal): Materiaal {
  const { l, warm, groen } = tint(kleur);
  if (geschat === 'glasdak') return geschat;
  if (groen > 0.07 && warm > 0.05) return 'sedum';
  if (l > 185) return 'lichtdak';
  return l > 128 && grondvlak > 60 ? 'grind' : 'bitumen';
}

/** De gemeten tint op een schone ondergrond: de foto geeft de kleur, niet de vlekken en de waas. */
export function mengDakkleur(gemeten: Kleur, materiaal: Materiaal): Kleur {
  const schoon = DAKKLEUREN[materiaal]!;
  const deel = materiaal === 'glasdak' ? 0 : 0.62;
  // Een luchtfoto is lichter en valer dan het materiaal zelf.
  const l = licht(gemeten);
  const helder = gemeten.map((waarde) => (l + (waarde - l) * 1.25) * 0.84) as unknown as Kleur;
  const meng = (k: 0 | 1 | 2) => Math.max(38, Math.min(214, schoon[k] + (helder[k] - schoon[k]) * deel));
  return [meng(0), meng(1), meng(2)];
}

/** Geeft het dak zijn echte tint. Wat met de hand of op de kaart is vastgelegd, gaat voor. */
export function metLuchtfoto(stijl: Pandstijl, pand: Pandgegevens, schuin: Kleur | null, plat: Kleur | null): Pandstijl {
  if (!schuin && !plat) return stijl;
  const uit = { ...stijl, herkomst: { ...stijl.herkomst, dak: 'luchtfoto' as const } };
  if (schuin) {
    uit.schuinmateriaal = schuinMateriaalBij(schuin, pand, stijl.schuinmateriaal);
    uit.schuindak = mengDakkleur(schuin, uit.schuinmateriaal);
  }
  if (plat) {
    uit.platmateriaal = platMateriaalBij(plat, pand, stijl.platmateriaal);
    uit.platdak = mengDakkleur(plat, uit.platmateriaal);
  }
  return uit;
}
