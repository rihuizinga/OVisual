import * as THREE from 'three';
import type { Vloersteen } from '../materiaal/soorten';
import { eigenVloer } from '../materiaal/vloermateriaal';
import { maakLichtstand, metBinnenlicht, type Lichtstand } from '../station/basis/binnenlicht';
import { contactschaduw } from '../station/basis/patronen';
import { maakVloerstof } from '../station/basis/vloerstof';
import { bakstenen, dakpannen, eikenhout, geleStenen, gevelplaat, linoleum, stucwerk, systeemplafond, weefsel } from './patronen';

/** De tekening en hoe glad hij is: geboend linoleum spiegelt een beetje, een bakstenen muur niet. */
const TEKENINGEN = {
  baksteen: [bakstenen, 0.92], geelsteen: [geleStenen, 0.92], stuc: [stucwerk, 0.82], lino: [linoleum, 0.38], plafond: [systeemplafond,
    0.95], hout: [eikenhout, 0.55],
  dakpan: [dakpannen, 0.78], beton: [gevelplaat, 0.9], weefsel: [weefsel, 0.95],
} as const;
/** Buiten ligt dezelfde bestrating als in de stad: die wordt nat van de regen en wit van de sneeuw. */
const STRAAT: Record<string, Vloersteen> = { klinker: 'klinkerKeper', gras: 'gras', tegel: 'betonsteen', stoep: 'stoeptegel' };
const BINNENVLOER: Record<string, Vloersteen> = { leisteen: 'natuursteenDonker', natuursteen: 'natuursteen', parket: 'hout' };

/** Zelfde blauwgrijze ruit als in het station; één keer tekenen is genoeg. */
const RUIT = { transparent: true, forceSinglePass: true, depthWrite: false } as const;

function maakStof(naam: string, licht: Lichtstand,
  tekening: <T extends keyof typeof TEKENINGEN>(naam: T) => THREE.Texture): THREE.Material {
  const met = (opties: THREE.MeshStandardMaterialParameters, lak = false) =>
    metBinnenlicht(new THREE.MeshStandardMaterial({ vertexColors: true, ...opties }), licht, { lak });
  if (naam in TEKENINGEN) {
    const soort = naam as keyof typeof TEKENINGEN;
    return met({ map: tekening(soort), roughness: TEKENINGEN[soort][1] });
  }
  if (naam in STRAAT) return eigenVloer(STRAAT[naam]!, { buiten: true });
  if (naam in BINNENVLOER) return maakVloerstof(BINNENVLOER[naam]!, licht, { slijtage: 0.3, ruw: 0.6 });
  if (naam === 'glas') return met({ color: '#cfe0e4', roughness: 0.06, opacity: 0.22, ...RUIT });
  if (naam === 'schaduw') {
    return new THREE.MeshBasicMaterial({ map: contactschaduw(), polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
      ...RUIT });
  }
  return met({ emissive: '#ffffff', emissiveIntensity: 2.4, side: THREE.DoubleSide }, true);
}

/**
 * De stoffen van één school. We maken ze pas als iets ze gebruikt. Binnen rekenen ze met lampen, buiten met zon en hemel. Niets is
 * gedeeld met de stad: het scherm heeft een eigen tekenaar en ruimt bij het sluiten alles op.
 */
export function maakStoffen() {
  const buiten = maakLichtstand();
  const binnen = maakLichtstand();
  // Alles onder deze hoogte krijgt alleen kunstlicht; van een binnenruimte is dat alles.
  binnen.onderY.value = 1000;
  binnen.kleur.value.setRGB(1, 0.955, 0.89);
  const tekeningen = new Map<string, THREE.Texture>();
  const stoffen = new Map<string, THREE.Material>();
  const tekening = (naam: keyof typeof TEKENINGEN) => {
    let beeld = tekeningen.get(naam);
    if (!beeld) tekeningen.set(naam, (beeld = TEKENINGEN[naam][0]()));
    return beeld;
  };
  return (naam: string, isBinnen: boolean): THREE.Material => {
    const sleutel = naam + isBinnen;
    let stof = stoffen.get(sleutel);
    if (!stof) stoffen.set(sleutel, (stof = maakStof(naam, isBinnen ? binnen : buiten, tekening)));
    return stof;
  };
}
