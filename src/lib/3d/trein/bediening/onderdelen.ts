import * as THREE from 'three';
import { sorteerLangs } from '../dichtbij';
import { Bouwer, type Kleur, type Punt3 } from '../vorm/bouwer';
import type { Standen } from './standen';

/** Zet een deel op zijn plek bij deze stand; de vorm zelf is getekend bij stand 0. */
export type Stand = (stand: number, zetting: THREE.Matrix4) => void;

export interface Beweegdeel {
  /** Naar welke stand het luistert; meer delen mogen naar dezelfde luisteren. */
  sleutel: string;
  teken: (uit: Bouwer) => void;
  stand?: Stand;
  /** Kleur bij deze stand, voor lampjes; zonder blijft de getekende kleur. */
  kleur?: (stand: number) => Kleur;
}

/** Net geen kwartslag, zodat de helften niet in elkaar zitten. */
const VOUWHOEK = (Math.PI / 2) * 0.96;

const hulp = new THREE.Matrix4();
const rond = (zetting: THREE.Matrix4, [x, y, z]: Punt3) =>
  zetting.premultiply(hulp.makeTranslation(x, y, z)).multiply(hulp.makeTranslation(-x, -y, -z));

export const schuif = (langs: number, hoogte: number, opzij: number): Stand => (s, zetting) =>
  zetting.makeTranslation(langs * s, hoogte * s, opzij * s);

/** Draait om een scharnier; de as loopt langs de trein of er dwars op. */
export const draai = (scharnier: Punt3, as: 'langs' | 'hoogte' | 'opzij', hoek: number): Stand => (s, zetting) => {
  if (as === 'langs') zetting.makeRotationX(hoek * s);
  else if (as === 'hoogte') zetting.makeRotationY(hoek * s);
  else zetting.makeRotationZ(hoek * s);
  rond(zetting, scharnier);
};

/**
 * Eén helft van een vouwdeur die naar binnen vouwt. `scharnier` is de vaste kant, `breed` de breedte van één helft, `tweede` de helft
 * die aan de eerste hangt en met zijn eind langs de opening blijft lopen.
 */
export const vouw = ([x, y, z]: Punt3, breed: number, tweede: boolean): Stand => {
  const eerste = draai([x, y, z], 'hoogte', VOUWHOEK);
  const terug = draai([x - breed, y, z], 'hoogte', -VOUWHOEK);
  return (s, zetting) => {
    if (!tweede) return eerste(s, zetting);
    terug(s, zetting);
    zetting.premultiply(hulp.makeTranslation(breed * (1 - Math.cos(VOUWHOEK * s)), 0, breed * Math.sin(VOUWHOEK * s)));
  };
};

/** Groeit vanuit een punt in één richting; bij stand 0 is er niets te zien. */
export const groei = (vanuit: Punt3, hoeveel: (s: number) => number = (s) => s): Stand => (s, zetting) => {
  const maat = hoeveel(s);
  zetting.makeScale(maat > 0.001 ? 1 : 0, Math.max(0, maat), maat > 0.001 ? 1 : 0);
  rond(zetting, vanuit);
};

/** Alleen te zien zolang dit klopt. */
export const alsWaar = (klopt: (s: number) => boolean): Stand => (s, zetting) => {
  const maat = klopt(s) ? 1 : 0;
  zetting.makeScale(maat, maat, maat);
};

interface Stuk extends Beweegdeel {
  van: number;
  aantal: number;
}

/**
 * Alle bewegende delen van een trein in één vorm, dus één tekenopdracht. Alleen wat beweegt rekenen we opnieuw uit; het
 * buigen langs het spoor doet de grafische kaart daarna, net als bij de rest van de trein.
 */
export function maakOnderdelen(delen: readonly Beweegdeel[], standen: Standen, lengte = 0) {
  const bouwer = new Bouwer();
  // De hoek linksonder van het etikettenblad is wit: daar horen alle vlakken zonder etiket.
  bouwer.uitsnede = WIT;
  const perSleutel = new Map<string, Stuk[]>();
  for (const deel of delen) {
    const van = bouwer.aantal;
    deel.teken(bouwer);
    bouwer.uitsnede = WIT;
    const stuk = { ...deel, van, aantal: bouwer.aantal - van };
    perSleutel.set(deel.sleutel, [...(perSleutel.get(deel.sleutel) ?? []), stuk]);
  }
  const vorm = bouwer.maak();
  // Nu staat alles nog op zijn plek; straks kan een deel tot niets krimpen en weet je niet meer waar het hoort.
  if (lengte) sorteerLangs(vorm, lengte);
  const attribuut = (naam: string) => vorm.getAttribute(naam) as THREE.BufferAttribute;
  const [plek, normaal, kleuren] = delen.length ? [attribuut('position'), attribuut('normal'), attribuut('color')] : [];
  const rust = { plek: plek?.array.slice(), normaal: normaal?.array.slice() };
  const [zetting, draaiing, punt] = [new THREE.Matrix4(), new THREE.Matrix3(), new THREE.Vector3()];

  function zet({ van, aantal, stand, kleur }: Stuk, s: number) {
    if (stand) {
      stand(s, zetting);
      draaiing.setFromMatrix4(zetting);
      for (let i = van; i < van + aantal; i++) {
        punt.fromArray(rust.plek!, i * 3).applyMatrix4(zetting).toArray(plek!.array, i * 3);
        punt.fromArray(rust.normaal!, i * 3).applyMatrix3(draaiing).normalize().toArray(normaal!.array, i * 3);
      }
    }
    if (kleur) {
      const [r, g, b] = kleur(s);
      for (let i = van; i < van + aantal; i++) kleuren!.setXYZ(i, r, g, b);
    }
    for (const attr of [...(stand ? [plek!, normaal!] : []), ...(kleur ? [kleuren!] : [])]) {
      attr.addUpdateRange(van * 3, aantal * 3);
      attr.needsUpdate = true;
    }
  }
  for (const [sleutel, stukken] of perSleutel) for (const stuk of stukken) zet(stuk, standen.van(sleutel));
  return {
    vorm,
    werkBij(sleutels: readonly string[]) {
      for (const sleutel of sleutels) for (const stuk of perSleutel.get(sleutel) ?? []) zet(stuk, standen.van(sleutel));
    },
  };
}

export const WIT = [0.002, 0.002, 0.004, 0.004] as const;
