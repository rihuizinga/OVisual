import * as THREE from 'three';
import { laadGebouwen } from '@/lib/3d/omgeving/gebouwen';
import { bouwGrondfoto } from '@/lib/3d/omgeving/grondfoto';
import { ruimOp } from '@/lib/3d/omgeving/ruimOp';
import type { Toneel } from '@/lib/3d/omgeving/toneel';
import { maakProjectie, maakTerugprojectie } from '@/lib/3d/spoor/wereld';
import type { Coordinaat } from '@/services/ov/types';

/** Scherpe luchtfoto dichtbij en een grove tot aan de horizon. */
const [DICHTBIJ_M, VERWEG_M] = [1500, 9000];
const VERSCHUIF_NA_M = 700;

function laadGrond(midden: Coordinaat, vraagBeeld: () => void, klaar?: () => void) {
  const verweg = bouwGrondfoto(midden, VERWEG_M, -3, vraagBeeld);
  const dichtbij = bouwGrondfoto(midden, DICHTBIJ_M, -0.4, () => {
    vraagBeeld();
    klaar?.();
  });
  return {
    midden,
    foto: dichtbij.foto,
    groep: new THREE.Group().add(verweg.vlak, dichtbij.vlak),
    opruimen: () => [verweg, dichtbij].forEach(({ foto, vlak }) => {
      foto.dispose();
      vlak.material.dispose();
      ruimOp(vlak);
    }),
  };
}

/** Grond en gebouwen onder de camera, ergens in Nederland. Schuift mee zonder dat je het ziet. */
export function maakOndergrond(toneel: Toneel, begin: Coordinaat) {
  const { scene, vraagBeeld } = toneel;
  let grond = laadGrond(begin, vraagBeeld);
  let onderweg: typeof grond | null = null;
  const gebouwen = laadGebouwen({
    midden: begin, luchtfoto: grond.foto, fotomaat: DICHTBIJ_M * 2, spoorpunten: () => [], perrons: [], toneel,
  });
  scene.add(grond.groep, gebouwen.tegels.group);

  function wissel(nieuw: typeof grond) {
    grond.groep.removeFromParent();
    grond.opruimen();
    grond = nieuw;
    onderweg = null;
    scene.add(grond.groep);
    gebouwen.verplaats(grond.midden, grond.foto);
  }

  return {
    ververs: gebouwen.ververs,
    zetLampen: gebouwen.zetLampen,
    plek: (x: number, z: number) => maakTerugprojectie(grond.midden)([x, z]),
    /** Laadt alvast de volgende foto. Is die binnen, dan meldt `bijVerschuiving` waar het oude midden nu ligt. */
    volg(x: number, z: number, bijVerschuiving: (x: number, z: number) => void) {
      if (onderweg || Math.hypot(x, z) < VERSCHUIF_NA_M) return;
      const nieuw = laadGrond(maakTerugprojectie(grond.midden)([x, z]), vraagBeeld, () => {
        if (onderweg !== nieuw) return;
        const [dx, dz] = maakProjectie(nieuw.midden)([grond.midden.lat, grond.midden.lng]);
        wissel(nieuw);
        bijVerschuiving(dx, dz);
      });
      onderweg = nieuw;
    },
    /** Meteen ergens anders beginnen. */
    springNaar(plek: Coordinaat) {
      onderweg?.opruimen();
      wissel(laadGrond(plek, vraagBeeld));
    },
    opruimen() {
      onderweg?.opruimen();
      onderweg = null;
      grond.opruimen();
      gebouwen.opruimen();
    },
  };
}
