import * as THREE from 'three';
import { vloeiend } from '@/lib/rekenen/getal';
import type { RustigeNavigatie } from '../../navigatie';
import type { Plaats } from '../../wereld/typen';
import type { Reiziger } from '../typen';
import { kruin } from './wie';
import { kiesZitbeeld, type Dicht, type Zitbeeld, type Zitplaats } from './zitbeeld';

const DUUR_S = 0.6;
/** Vlak achter en naast je schouder, op ooghoogte. */
const [ACHTER_M, NAAST_M, HOOG_M] = [0.75, 0.62, 1.66];
/** Sta je met je rug tegen een poortje of een muur, dan komt het beeld vlak naast je hoofd. */
const KRAP_M = 0.2;
/** Zoveel onder het gezicht richten we, zodat het boven het tekstvak te zien is. */
const LAGER_M = 0.52;
/** Aan het loket zit het gezicht zelf al laag. */
const BALIE_LAGER_M = 0.3;
/** Zit jij en staat de ander, dan blijft er boven het hoofd plaats voor wat die zegt. */
const OPKIJKEN_LAGER_M = 0.26;
const RUIM_M = 0.08;
/** Van achter een bank naar ervoor gaat de camera zoveel hoger over de hoofden heen. */
const BOOG_M = 0.7;
/** Van de kruin naar de ogen. */
const OGEN_M = 0.12;

const OMHOOG = new THREE.Vector3(0, 1, 0);

/** Kijkt tijdens een gesprek over je schouder mee, zodat je het gezicht van de ander ziet. */
export function maakPraatcamera(camera: THREE.Camera, navigatie: RustigeNavigatie, rustig: boolean, dicht: Dicht) {
  const [plek, naar, matrix, draai] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Matrix4(), new THREE.Quaternion()];
  let [deel, kant, ruimte] = [0, 0, ACHTER_M];
  /** Zolang je zit, blijft het beeld waar het bij het begin van het gesprek was. */
  let zitbeeld: Zitbeeld | null = null;

  /** Waar de camera komt aan de linker- (-1) of rechterkant (1), of null als daar een muur is. */
  function naast(ik: Plaats, ander: Plaats, welke: number, achter = ruimte): Plaats | null {
    const lang = Math.hypot(ander.x - ik.x, ander.z - ik.z) || 1;
    const [vx, vz] = [(ander.x - ik.x) / lang, (ander.z - ik.z) / lang];
    const [dx, dz] = [-vx * achter - vz * welke * NAAST_M, -vz * achter + vx * welke * NAAST_M];
    const kan = navigatie.stap(ik, dx, dz, 0.1);
    return Math.hypot(kan.x - ik.x - dx, kan.z - ik.z - dz) < RUIM_M ? kan : null;
  }

  /** Kiest één keer per gesprek de kant, en hoe ver achter je; 0 als het nergens past. */
  function kies(ik: Plaats, ander: Plaats) {
    for (const achter of [ACHTER_M, KRAP_M]) {
      for (const welke of [1, -1]) if (naast(ik, ander, welke, achter)) return [welke, achter] as const;
    }
    return [0, ACHTER_M] as const;
  }

  /** Zet het beeld klaar waar we heen schuiven. Geeft false als er geen goede plek is. */
  function richt(ik: Plaats, wie: Reiziger, zelf: Zitplaats | null): boolean {
    // Schuin langs je schouder zit het beeldscherm op de balie voor het gezicht; recht door het loket zie je elkaar.
    const opkijken = zelf && !zelf.staat && !wie.houding.zit;
    const balie = wie.houding.balie ? { stoel: { ...ik, hoek: 0 }, inTrein: true, staat: true, lager: BALIE_LAGER_M } : null;
    const zit = opkijken ? { ...zelf, lager: OPKIJKEN_LAGER_M } : zelf ?? balie;
    const hoofd = kruin(wie);
    if (zit) {
      // De trein rijdt met jullie mee; daar kijken we elk beeld opnieuw waar je bent.
      if (!zitbeeld || zit.inTrein) zitbeeld = kiesZitbeeld(zit, { ...hoofd, y: hoofd.y - OGEN_M }, dicht);
      plek.copy(zitbeeld.plek);
      naar.copy(zitbeeld.naar);
    } else {
      zitbeeld = null;
      if (kant === 0) [kant, ruimte] = kies(ik, wie.houding);
      const stand = kant !== 0 ? naast(ik, wie.houding, kant) : null;
      if (!stand) return false;
      plek.set(stand.x, ik.y + HOOG_M, stand.z);
      naar.set(hoofd.x, hoofd.y - LAGER_M, hoofd.z);
    }
    draai.setFromRotationMatrix(matrix.lookAt(plek, naar, OMHOOG));
    return true;
  }

  return {
    /** Kijk je nu door je eigen ogen? Dan hoort je personage niet in beeld. */
    eigenOgen: () => deel > 0.5 && (zitbeeld?.eigenOgen ?? false),
    /** Het gesprek liep al: meteen in beeld. */
    meteen: () => void (deel = 1),
    /** Na de gewone camera, elk beeld. `wie` is met wie je praat. */
    ververs(sec: number, ik: Plaats, wie: Reiziger | null, zit: Zitplaats | null) {
      const erbij = wie && richt(ik, wie, zit) ? 1 : -1;
      deel = rustig ? Math.max(0, erbij) : Math.min(1, Math.max(0, deel + (erbij * sec) / DUUR_S));
      if (deel === 0) {
        if (!wie) [kant, zitbeeld] = [0, null];
        return;
      }
      camera.position.lerp(plek, vloeiend(deel));
      if (zitbeeld && !zitbeeld.eigenOgen) camera.position.y += BOOG_M * Math.sin(Math.PI * vloeiend(deel));
      camera.quaternion.slerp(draai, vloeiend(deel));
    },
  };
}
