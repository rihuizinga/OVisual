import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { maakBouwsel, type Bouwsel } from '../../fiets/vorm/bouwsel';
import { MERKEN, type Merk } from '../merken';
import { bouwBok, bouwDeksel, bouwKofferbak, bouwRomp, bouwVoorkant, bouwWiel } from './delen';
import { ACHTERAS, VOORAS, type Fijnheid } from './maten';
import { opschriftvlakken } from './opschrift';

/** Een deel van de scooter in de kleur van het merk. */
export function vormVan(kleur: string, bouw: (b: Bouwsel) => void): THREE.BufferGeometry {
  const bouwsel = maakBouwsel(kleur);
  bouw(bouwsel);
  return bouwsel.klaar();
}

/** Een hele scooter op zijn bok als één vorm, voor een rij die samen getekend wordt. */
export function vormGeparkeerd(merk: Merk, fijn: Fijnheid): THREE.BufferGeometry {
  const { lak, koffer } = MERKEN[merk];
  const kast = vormVan(lak, (b) => {
    bouwRomp(b, fijn);
    bouwVoorkant(b, fijn);
    bouwWiel(b, VOORAS, fijn);
    bouwWiel(b, ACHTERAS, fijn);
    if (fijn) bouwBok(b);
  });
  const bak = vormVan(koffer, (b) => {
    bouwKofferbak(b, fijn);
    bouwDeksel(b, fijn);
  });
  return mergeGeometries([kast, bak]);
}

/** Alle teksten van een scooter als één vorm. */
export const opschriftvorm = () => mergeGeometries(opschriftvlakken());
