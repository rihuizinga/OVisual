import * as THREE from 'three';
import type { Coordinaat } from '@/services/ov/types';
import { laadLuchtfoto } from './luchtfoto';
import { metSneeuw } from './sneeuw';

/** Vierkant stuk grond met een luchtfoto; onzichtbaar tot de foto er is. */
export function bouwGrondfoto(plek: Coordinaat, straal: number, y: number, klaar: () => void, pixels?: number) {
  let binnen = () => {};
  const fotoKlaar = new Promise<void>((af) => (binnen = af));
  const cirkel = { value: new THREE.Vector3() };
  const foto = laadLuchtfoto(plek, straal, () => {
    vlak.visible = true;
    klaar();
    binnen();
  }, pixels);
  const vlak = new THREE.Mesh(
    new THREE.PlaneGeometry(straal * 2, straal * 2).rotateX(-Math.PI / 2),
    metSneeuw(new THREE.MeshStandardMaterial({ map: foto, roughness: 0.9 }), { cirkel, maat: straal * 2 }),
  );
  vlak.position.y = y;
  vlak.receiveShadow = true;
  vlak.visible = false;
  return {
    vlak,
    foto,
    fotoKlaar,
    /** Midden (x, z) en straal van echte straten; daar maakt de foto plaats. Zonder straten is de straal nul. */
    cirkel,
    zetCirkel: (x: number, z: number, breed: number) => void cirkel.value.set(x, z, breed),
  };
}
