import * as THREE from 'three';
import type { Huidbeelden } from '../lak/huidbeelden';
import type { Randbeeld } from '../lak/lakbeeld';
import type { Lakranden } from '../lak/lakshader';
import { maakStickerblad } from '../lak/stickers';
import type { Teken } from '../lak/tekens';

export interface Gebundeld {
  /** Voor wie ver weg staat. */
  verte: THREE.Texture;
  /** Van dichtbij: per vakje de lijn en de twee kleuren, zie `maakRandcellen`. */
  randen: Lakranden;
}

export interface Huidtexturen {
  lak: Gebundeld;
  /** Logo, cijfers en plaatjes: het blad, en per tekening waar ze zitten. */
  stickers: THREE.Texture;
  tekens: Teken[][];
  /** Afstand tot ramen en deuren, en de ruwheid; zie `rekenHuid`. */
  masker: THREE.Texture;
  onderstel: Gebundeld;
  /** Per tekening waar hij in de texturen staat. */
  vakken: Textuurvak[];
}

/** Breedte en hoogte van een tekening als deel van de textuur, en waar hij van onder begint. */
export interface Textuurvak {
  breed: number;
  hoog: number;
  onder: number;
}

interface Beeldvak {
  breed: number;
  hoog: number;
  data: Uint8Array;
}

/** De grafische kaart heeft het beeld: onze eigen kopie kan weg. De maten blijven staan, want three.js leest die nog. */
function laatBeeldLos(textuur: THREE.Texture) {
  const { width, height } = textuur.image as { width: number; height: number };
  textuur.image = { data: null, width, height };
  textuur.onUpdate = null;
}

/** Beelden boven elkaar in één textuur, het laatste onderaan; `omlaag` als hun eerste rij de bovenste is. */
function stapelBeelden(beelden: Beeldvak[], omlaag: boolean): THREE.DataTexture {
  const breed = Math.max(...beelden.map((een) => een.breed));
  const data = new Uint8Array(breed * beelden.reduce((som, een) => som + een.hoog, 0) * 4);
  let rij = 0;
  for (const een of [...beelden].reverse()) {
    for (let y = 0; y < een.hoog; y++, rij++) {
      const van = (omlaag ? een.hoog - 1 - y : y) * een.breed * 4;
      data.set(een.data.subarray(van, van + een.breed * 4), rij * breed * 4);
    }
  }
  const textuur = new THREE.DataTexture(data, breed, rij);
  textuur.onUpdate = laatBeeldLos;
  textuur.needsUpdate = true;
  return textuur;
}

function vervloei(textuur: THREE.DataTexture): THREE.DataTexture {
  [textuur.minFilter, textuur.magFilter, textuur.generateMipmaps] = [THREE.LinearMipmapLinearFilter, THREE.LinearFilter, true];
  textuur.anisotropy = 8;
  return textuur;
}

function inKleur(textuur: THREE.DataTexture): THREE.DataTexture {
  textuur.colorSpace = THREE.SRGBColorSpace;
  return textuur;
}

/** De kleuren naast elkaar, op elke rij van de tekening opnieuw: zo vindt elk vakje ze op zijn eigen rij. */
function kleurrijen({ hoog, kleuren }: Randbeeld['cellen']): Beeldvak {
  const data = new Uint8Array(kleuren.length * hoog * 4);
  const rij = kleuren.flatMap((kleur) => [...kleur, 255]);
  for (let y = 0; y < hoog; y++) data.set(rij, y * rij.length);
  return { breed: kleuren.length, hoog, data };
}

/** Van een reeks tekeningen naar texturen: voor dichtbij en voor veraf. */
function bundel(beelden: Randbeeld[]): Gebundeld {
  const vakjes = stapelBeelden(beelden.map(({ cellen: { breed, hoog, vakjes: data } }) => ({ breed, hoog, data })), true);
  const kleuren = inKleur(stapelBeelden(beelden.map(({ cellen }) => kleurrijen(cellen)), true));
  const verte = inKleur(vervloei(stapelBeelden(beelden.map((een) => een.verte), true)));
  return { verte, randen: { vakjes, kleuren } };
}

/** Alle tekeningen van een trein samen, zodat ook een gekoppelde trein zijn buitenkant in één keer tekent. */
export function maakHuidtexturen(beelden: readonly Huidbeelden[]): Huidtexturen {
  const totaal = beelden.reduce((som, { hoog }) => som + hoog, 0);
  const breedste = Math.max(...beelden.map(({ breed }) => breed));
  let onder = 1;
  const vakken = beelden.map(({ breed, hoog }) => {
    onder -= hoog / totaal;
    return { breed: breed / breedste, hoog: hoog / totaal, onder };
  });
  return {
    lak: bundel(beelden.map(({ lak }) => lak)), onderstel: bundel(beelden.map(({ onderstel }) => onderstel)), vakken,
    masker: vervloei(stapelBeelden(beelden.map(({ masker }) => masker), false)),
    tekens: beelden.map(({ lak }) => lak.tekens),
    stickers: maakStickerblad(),
  };
}
