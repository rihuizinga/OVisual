import * as THREE from 'three';
import type { Coordinaat } from '@/services/ov/types';
import { bouwGrondfoto } from '../../omgeving/grondfoto';
import { laadLuchtfoto } from '../../omgeving/luchtfoto';
import { metSneeuw } from '../../omgeving/sneeuw';
import type { Punt } from '../../spoor/spoorpad';
import { maakVorm } from '../../spoor/vlakken';
import { STRAAL_M } from '../../spoor/wereld';

/** Scherpe foto tot in de verte, en een grove tot aan de horizon. */
export const [WIJD_M, HORIZON_M] = [1500, 9000];
const [WIJD_Y, HORIZON_Y] = [-0.4, -3];

export interface Grondlaag {
  midden: Coordinaat;
  /** Foto van `WIJD_M` rondom, ook voor de daken. */
  foto: THREE.Texture;
  groep: THREE.Group;
  /** Gaat in vervulling als de foto dichtbij er is, of als dat te lang duurt. */
  klaar: Promise<void>;
  opruimen: () => void;
}

const vierkant = (r: number): Punt[] => [[-r, -r], [r, -r], [r, r], [-r, r]];

/** Vlak met openingen dat de hele foto beslaat. */
function vlakMetGaten(straal: number, gaten: Punt[][]): THREE.BufferGeometry {
  const vorm = new THREE.ShapeGeometry(maakVorm(vierkant(straal), gaten));
  const [punt, uv] = [vorm.getAttribute('position'), vorm.getAttribute('uv')];
  for (let i = 0; i < punt.count; i++) uv.setXY(i, punt.getX(i) / (straal * 2) + 0.5, punt.getY(i) / (straal * 2) + 0.5);
  return vorm.rotateX(-Math.PI / 2);
}

/** Heel scherpe grond rond een station, met openingen waar je naar beneden kunt. */
function bouwStationsgrond(midden: Coordinaat, gaten: Punt[][], klaar: () => void) {
  const foto = laadLuchtfoto(midden, STRAAL_M, klaar);
  const vlak = new THREE.Mesh(vlakMetGaten(STRAAL_M, gaten), metSneeuw(new THREE.MeshStandardMaterial({ map: foto, roughness: 0.88 })));
  vlak.receiveShadow = true;
  return { vlak, foto };
}

const TE_LANG_MS = 6000;

/** Luchtfoto onder je voeten. Met `gaten` komt er een station: dan is de grond dichtbij scherper en open waar dat moet. */
export function laadGrondlaag(midden: Coordinaat, gaten: Punt[][] | null, vraagBeeld: () => void): Grondlaag {
  const groep = new THREE.Group();
  let gereed = () => {};
  const klaar = new Promise<void>((los) => {
    gereed = los;
    setTimeout(los, TE_LANG_MS);
  });
  const bijFoto = () => {
    vraagBeeld();
    gereed();
  };
  const horizon = bouwGrondfoto(midden, HORIZON_M, HORIZON_Y, vraagBeeld);
  const wijd = bouwGrondfoto(midden, WIJD_M, WIJD_Y, gaten ? vraagBeeld : bijFoto);
  const lagen = [horizon, wijd];
  if (gaten) {
    // De verre foto's liggen lager en zouden anders dwars door een station onder de grond gaan.
    for (const [laag, straal] of [[horizon, HORIZON_M], [wijd, WIJD_M]] as const) {
      laag.vlak.geometry.dispose();
      laag.vlak.geometry = vlakMetGaten(straal, [vierkant(STRAAL_M - 1)]) as THREE.PlaneGeometry;
    }
    lagen.push(bouwStationsgrond(midden, gaten, bijFoto) as typeof wijd);
  }
  groep.add(...lagen.map(({ vlak }) => vlak));
  return {
    midden,
    foto: wijd.foto,
    groep,
    klaar,
    opruimen() {
      groep.removeFromParent();
      for (const { foto, vlak } of lagen) {
        foto.dispose();
        vlak.geometry.dispose();
        vlak.material.dispose();
      }
    },
  };
}
