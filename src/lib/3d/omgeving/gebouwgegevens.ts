import * as THREE from 'three';
import { kiesBouwstijl, type Gebouwgegevens } from './bouwstijl';

interface Tabel {
  getPropertyValue: (naam: string, id: number) => unknown;
}

const ONBEKEND: Gebouwgegevens = { bouwjaar: 1980, hoogte: 9, glasdak: false };

function leesGebouw(tabel: Tabel, id: number): Gebouwgegevens {
  const getal = (naam: string) => {
    const waarde = Number(tabel.getPropertyValue(naam, id));
    return Number.isFinite(waarde) ? waarde : null;
  };
  const jaar = getal('oorspronkelijkBouwjaar');
  const [top, voet] = [getal('rf_roof_elevation_max'), getal('rf_h_ground')];
  return {
    // Het register gebruikt 1005 en 9999 als "onbekend".
    bouwjaar: jaar && jaar > 1100 && jaar < 2100 ? jaar : ONBEKEND.bouwjaar,
    hoogte: top !== null && voet !== null ? top - voet : ONBEKEND.hoogte,
    glasdak: Boolean(tabel.getPropertyValue('rf_is_glass_roof', id)),
  };
}

function tabelVan(deel: THREE.Mesh): Tabel | null {
  const gegevens = deel.userData.structuralMetadata as { tableAccessors?: Tabel[] } | undefined;
  return gegevens?.tableAccessors?.[0] ?? null;
}

/** Geeft elk hoekpunt de bouwstijl van zijn gebouw mee, en of het dak van glas is. */
export function zetBouwstijl(deel: THREE.Mesh) {
  const nummer = deel.geometry.getAttribute('_feature_id_0') as THREE.BufferAttribute | undefined;
  if (!nummer) return;
  const tabel = tabelVan(deel);
  const bekend = new Map<number, [number, number]>();
  const stijl = new Float32Array(nummer.count * 2);
  for (let i = 0; i < nummer.count; i++) {
    const id = nummer.getX(i);
    let waarde = bekend.get(id);
    if (!waarde) {
      const gebouw = tabel ? leesGebouw(tabel, id) : ONBEKEND;
      waarde = [kiesBouwstijl(gebouw), gebouw.glasdak ? 1 : 0];
      bekend.set(id, waarde);
    }
    stijl.set(waarde, i * 2);
  }
  deel.geometry.setAttribute('bouwstijl', new THREE.BufferAttribute(stijl, 2));
}
