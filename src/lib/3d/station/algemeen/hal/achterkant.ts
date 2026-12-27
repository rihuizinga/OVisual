import { AANTAL_POSTERS, tekenReclame } from '../../../borden/tekenReclame';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { DONKERSTAAL } from '../../onderdelen/verven';
import { LUIFEL_HOOG, maakGevelnaam } from '../../winkels/gevelnaam';
import { maakPandmaat, type Winkelpand } from '../../winkels/pand';
import type { Zaak } from '../../winkels/zaak';

const POSTER: [number, number] = [1.12, 1.66];
/** Buitenkant van de achterwand, gemeten vanaf de achterkant van het pand. */
const WAND_M = 0.08;
const TUSSEN_M = 3;

/** Een zaak midden in de hal zie je ook van achteren en opzij: plinten, een daklijst en posters in een lijst. */
export function kleedAchterkantAan(plaats: Bouwplaats, pand: Winkelpand, nummer: number) {
  const { breed, diep, hoog, y, graden, laag } = pand;
  const { blok, op } = maakPandmaat(plaats, pand);
  for (const [onder, dik] of [[0, 0.14], [hoog - 0.02, 0.2]] as const) {
    plaats.lak(blok([breed + 0.06, dik, 0.05], [diep + WAND_M, onder, 0], DONKERSTAAL));
    for (const kant of [-1, 1]) plaats.lak(blok([0.05, dik, diep], [diep / 2, onder, kant * (breed / 2 + 0.01)], DONKERSTAAL));
  }
  const aantal = Math.max(1, Math.floor((breed - 1.5) / TUSSEN_M));
  for (let i = 0; i < aantal; i++) {
    const opzij = (i - (aantal - 1) / 2) * TUSSEN_M;
    const poster = (nummer + i * 2) % AANTAL_POSTERS;
    plaats.lak(blok([POSTER[0] + 0.1, POSTER[1] + 0.1, 0.05], [diep + WAND_M + 0.01, 0.75, opzij], DONKERSTAAL));
    const beeld = plaats.borden.beeld(`poster ${poster}`, 256, 384, (stift) => tekenReclame(stift, poster));
    const [x, z] = op(diep + WAND_M + 0.04, opzij);
    plaats.borden.hang(laag, beeld, POSTER, { x, y: y + 0.8 + POSTER[1] / 2, z, graden: graden + 180 });
  }
}

/** Een smallere wand krijgt wel de kleur, maar geen naam. */
const NAAM_VANAF_M = 2.4;

/**
 * Trekt de luifel met de naam door langs de andere kanten, voor een zaak die je van meer kanten ziet aankomen. `vrij` zegt aan
 * welke kant geen andere zaak staat. `rug` is de achterkant.
 */
export function zetNaamRondom(plaats: Bouwplaats, pand: Winkelpand, zaak: Zaak, vrij: { rug: boolean; zij: readonly (1 | -1)[] }) {
  const { breed, diep, hoog, y, graden, laag } = pand;
  const { blok, op } = maakPandmaat(plaats, pand);
  const verf = { kleur: zaak.vlak, ruw: 0.45 };
  const hang = (lang: number, plek: [diep: number, opzij: number], kijkt: number) => {
    if (lang < NAAM_VANAF_M) return;
    const [x, z] = op(...plek);
    const { beeld, maat } = maakGevelnaam(plaats, zaak, lang);
    plaats.borden.hang(laag, beeld, maat, { x, y: y + hoog + 0.275, z, graden: kijkt });
  };
  if (vrij.rug) {
    plaats.lak(blok([breed, LUIFEL_HOOG, 0.2], [diep, hoog - 0.1, 0], verf));
    hang(breed, [diep + 0.116, 0], graden + 180);
  }
  for (const kant of vrij.zij) {
    plaats.lak(blok([0.2, LUIFEL_HOOG, diep], [diep / 2, hoog - 0.1, kant * (breed / 2)], verf));
    hang(diep, [diep / 2, kant * (breed / 2 + 0.116)], graden + 90 * kant);
  }
}
