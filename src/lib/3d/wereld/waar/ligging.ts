import * as THREE from 'three';
import { inStadsdeel } from '@/services/omgeving/stadsdelen';
import type { Aarde, Stationsplek } from '@/lib/3d/wereld/aarde/aarde';
import type { Speler } from '@/lib/3d/wereld/speler';
import type { Plaats } from '@/lib/3d/wereld/typen';

/**
 * Verder dan dit laat je het station los, zodra er onder je geen straten meer liggen. Dan schuift de grond met je mee; dichterbij dan
 * `TERUG_M` komt het station weer onder je.
 */
const [WEG_M, TERUG_M] = [1000, 700];

interface Opzet {
  aarde: Aarde;
  station: Stationsplek;
  speler: Speler;
  /** Hangt het station op zijn plek, ook als het midden van de wereld ergens anders ligt. */
  anker: THREE.Object3D;
  code: string;
  /** Liggen er straten van het station onder deze plek? Dan kun je er nog landen. */
  straatOnder: (inStation: Plaats) => boolean;
}

/** Houdt bij waar het station ligt terwijl jij over het land vliegt. */
export function maakLigging({ aarde, station, speler, anker, code, straatOnder }: Opzet) {
  let onderweg = false;
  /** Een buurt die nog moet laden telt ook: laten we het station hier los, dan kwam hij nooit. */
  const inStad = (plek: Plaats) => straatOnder(plek) || inStadsdeel(code, plek);
  const thuis = () => aarde.midden() === station.midden;

  async function haalStation(meteen: boolean) {
    onderweg = true;
    await aarde.ga(station, meteen);
    onderweg = false;
  }

  const inStation = ({ x, y, z }: Plaats): Plaats => ({ x: x - anker.position.x, y, z: z - anker.position.z });

  return {
    /** Ligt het station precies onder je? Alleen dan kun je er landen en lopen. */
    thuis,
    /** Een plek zoals het station die zelf kent. */
    inStation,
    verStation: ({ x, z }: Plaats) => Math.hypot(x - anker.position.x, z - anker.position.z),
    /** Het midden van de wereld is verlegd: alles schuift evenveel op, dus je ziet er niets van. */
    schuif(dx: number, dz: number) {
      anker.position.x += dx;
      anker.position.z += dz;
      if (thuis()) anker.position.set(0, 0, 0);
      const stand = speler.stand();
      speler.verplaats({ ...stand, x: stand.x + dx, z: stand.z + dz });
    },
    ververs(ik: Plaats) {
      if (onderweg) return;
      const ver = Math.hypot(ik.x - anker.position.x, ik.z - anker.position.z);
      if (!thuis() && ver < TERUG_M) void haalStation(false);
      else if (ver > WEG_M && !(thuis() && inStad(inStation(ik)))) aarde.volg(ik.x, ik.z);
    },
    async naarStation() {
      if (!thuis() && !onderweg) await haalStation(true);
    },
  };
}

export type Ligging = ReturnType<typeof maakLigging>;
