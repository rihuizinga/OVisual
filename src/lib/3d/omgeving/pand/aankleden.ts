import * as THREE from 'three';
import { omgevingService } from '@/services/omgeving/omgevingService';
import type { Coordinaat } from '@/services/ov/types';
import { maakProjectie } from '../../spoor/wereld';
import { BEKENDE_PANDEN } from '../bijzonder';
import { naarKaartkleuren } from './kaart';
import { leesTegel, maakVormVan } from './leesTegel';
import { maakPandrekenaar, type Pandrekenaar } from './rekenaar';

const FOTO_GEDULD_MS = 6000;
const KAART_GEDULD_MS = 2500;

/** De foto geeft daken hun tint. Komt die niet, dan gaan we verder met geschatte kleuren. */
function wachtOpFoto(foto: THREE.Texture): Promise<void> {
  const begin = performance.now();
  return new Promise((klaar) => {
    const kijk = () => {
      const beeld = foto.image as HTMLImageElement | undefined;
      if ((beeld?.complete && beeld.width) || performance.now() - begin > FOTO_GEDULD_MS) klaar();
      else setTimeout(kijk, 60);
    };
    kijk();
  });
}

/** Vervangt een kale tegel door gebouwen met gevels en daken, op precies dezelfde plek. */
async function kleedAan(deel: THREE.Mesh, wereldNaarStation: THREE.Matrix4, rekenaar: Pandrekenaar) {
  const tegel = leesTegel(deel, new THREE.Matrix4().multiplyMatrices(wereldNaarStation, deel.matrixWorld));
  if (!tegel) return;
  const uit = await rekenaar.verwerk(tegel);
  if (!uit) return;
  const vorm = maakVormVan(uit);
  deel.geometry.dispose();
  deel.geometry = vorm;
  const ouder = deel.parent?.matrixWorld ?? new THREE.Matrix4();
  deel.matrixAutoUpdate = false;
  deel.matrix.multiplyMatrices(wereldNaarStation, ouder).invert();
}

/** Kleedt elke tegel aan voordat die in beeld komt, dus niemand ziet kale gebouwen. */
export function maakAankleder(wereldNaarStation: () => THREE.Matrix4) {
  const rekenaar = maakPandrekenaar();
  rekenaar.zetBuurt({ kenmerken: BEKENDE_PANDEN });
  let klaar: Promise<unknown> = Promise.resolve();

  async function zetKaart(midden: Coordinaat) {
    try {
      const panden = await omgevingService.pandkleuren(midden, AbortSignal.timeout(KAART_GEDULD_MS));
      rekenaar.zetBuurt({ kaart: naarKaartkleuren(panden, maakProjectie(midden)) });
    } catch {
      // Zonder kaart blijven de geschatte kleuren staan.
    }
  }

  return {
    /** Nieuwe plek, nieuwe luchtfoto: tegels die hierna komen, krijgen de kleuren die daarbij horen. */
    zetPlek(midden: Coordinaat, foto: THREE.Texture, maat: number) {
      klaar = Promise.all([wachtOpFoto(foto).then(() => rekenaar.zetFoto(foto, maat)), zetKaart(midden)]);
    },
    plugin: {
      name: 'PANDEN',
      async processTileModel(scene: THREE.Object3D) {
        await klaar;
        scene.updateMatrixWorld(true);
        const delen: THREE.Mesh[] = [];
        scene.traverse((deel) => deel instanceof THREE.Mesh && delen.push(deel));
        await Promise.all(delen.map((deel) => kleedAan(deel, wereldNaarStation().clone(), rekenaar)));
      },
    },
    stop: rekenaar.stop,
  };
}
