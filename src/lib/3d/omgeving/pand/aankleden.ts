import * as THREE from 'three';
import { omgevingService } from '@/services/omgeving/omgevingService';
import type { Coordinaat } from '@/services/ov/types';
import { maakProjectie } from '../../spoor/wereld';
import { BEKENDE_PANDEN, INGANGEN } from '../bijzonder';
import { naarKaartkleuren } from './uiterlijk/kaart';
import { middenVan } from './hoogte';
import { leesTegel, maakVormVan, zetVormOver } from './leesTegel';
import type { Tegelplek } from './ligging';
import { maakPandrekenaar, type Pandrekenaar } from './rekenaar/rekenaar';
import type { Doorgang } from './typen';
import { wachtOpFoto } from './rekenaar/wachtOpFoto';

const KAART_GEDULD_MS = 20_000;

/** Een tegel met zijn kale vorm erbij, zodat we hem opnieuw kunnen kleuren. Plekken zoals ze waren bij het laden. */
interface Geval {
  deel: THREE.Mesh;
  kaal: THREE.BufferGeometry;
  opBol: THREE.Matrix4;
  ouder: THREE.Matrix4;
}

function leesGevallen(scene: THREE.Object3D): Geval[] {
  scene.updateMatrixWorld(true);
  const gevallen: Geval[] = [];
  scene.traverse((deel) => {
    if (!(deel instanceof THREE.Mesh)) return;
    const ouder = deel.parent?.matrixWorld.clone() ?? new THREE.Matrix4();
    gevallen.push({ deel, kaal: deel.geometry, opBol: deel.matrixWorld.clone(), ouder });
  });
  return gevallen;
}

/** Alle bekende ingangen, in meters rond dit midden. */
function doorgangenRond(midden: Coordinaat): Doorgang[] {
  const naar = maakProjectie(midden);
  return INGANGEN.map(({ lat, lng, ...maten }) => {
    const [x, z] = naar([lat, lng]);
    return { ...maten, x, z };
  });
}

interface Opzet {
  wereldNaarStation: () => THREE.Matrix4;
  /** Zet een tegel met een nieuwe vorm op zijn plek. */
  zetNeer: (deel: THREE.Object3D, plek: Tegelplek) => void;
  /** Een tegel in beeld kreeg betere kleuren; zijn vorm staat in meters rond het station. */
  bijNieuweVorm: (deel: THREE.Mesh) => void;
  rekenaar?: Pandrekenaar;
}

/**
 * Kleedt elke tegel aan voordat die in beeld komt, dus niemand ziet kale gebouwen. Op de luchtfoto en de kaart wachten
 * we niet: tot die er zijn, staan er geschatte kleuren.
 */
export function maakAankleder({ wereldNaarStation, zetNeer, bijNieuweVorm, rekenaar = maakPandrekenaar() }: Opzet) {
  rekenaar.zetBuurt({ kenmerken: BEKENDE_PANDEN });
  let plek = 0;
  let wachtOpKleur = false;
  const geschat = new Set<Geval>();

  async function kleedAan(geval: Geval): Promise<boolean> {
    const { deel, kaal, opBol, ouder } = geval;
    const naarStation = wereldNaarStation().clone();
    const tegel = leesTegel({ geometry: kaal, userData: deel.userData }, new THREE.Matrix4().multiplyMatrices(naarStation, opBol));
    const midden = tegel && middenVan(tegel);
    const uit = tegel && await rekenaar.verwerk({ ...tegel, opStraat: true });
    if (!uit || !midden) return false;
    if (deel.geometry === kaal) deel.geometry = maakVormVan(uit);
    else zetVormOver(maakVormVan(uit), deel.geometry);
    zetNeer(deel, { naarStation, ouder, midden });
    return true;
  }

  const kleurOpnieuw = () => Promise.all([...geschat].map(async (geval) => {
    if (await kleedAan(geval)) bijNieuweVorm(geval.deel);
  }));

  async function haalKaart(midden: Coordinaat, nogNodig: () => boolean) {
    const panden = await omgevingService.pandkleuren(midden, AbortSignal.timeout(KAART_GEDULD_MS)).catch(() => null);
    if (!panden || !nogNodig()) return;
    rekenaar.zetBuurt({ kaart: naarKaartkleuren(panden, maakProjectie(midden)) });
    await kleurOpnieuw();
  }

  async function haalFoto(foto: THREE.Texture, maat: number, nogNodig: () => boolean) {
    if (!(await wachtOpFoto(foto, nogNodig))) return;
    await rekenaar.zetFoto(foto, maat);
    if (nogNodig()) await kleurOpnieuw();
  }

  return {
    /** Nieuwe plek, nieuwe luchtfoto. Een laat antwoord over de vorige plek telt niet meer. */
    zetPlek(midden: Coordinaat, foto: THREE.Texture, maat: number) {
      const deze = ++plek;
      const nogNodig = () => deze === plek;
      wachtOpKleur = true;
      rekenaar.zetBuurt({ kaart: [], foto: null, doorgangen: doorgangenRond(midden) });
      void Promise.all([haalFoto(foto, maat, nogNodig), haalKaart(midden, nogNodig)]).then(() => {
        if (!nogNodig()) return;
        wachtOpKleur = false;
        geschat.clear();
      });
    },
    plugin: {
      name: 'PANDEN',
      async processTileModel(scene: THREE.Object3D) {
        const gevallen = leesGevallen(scene);
        if (wachtOpKleur) gevallen.forEach((geval) => geschat.add(geval));
        await Promise.all(gevallen.map(kleedAan));
      },
    },
    stop() {
      plek++;
      geschat.clear();
      rekenaar.stop();
    },
  };
}
