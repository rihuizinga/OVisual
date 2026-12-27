import type { Bouwplaats } from '../../basis/bouwplaats';
import { nsLogo } from '../../../merken/ns';
import { AUTOMAATLOGO } from '../../onderdelen/toegang';
import { HAL_Y } from '../plan';

interface Plek {
  id: string;
  v: number;
  u: number;
  /** Kant waar het scherm naartoe kijkt: 0 is tegen `u` in, rechtsom. */
  graden: 0 | 180;
  /** Zo ver ervoor sta je als je hem gebruikt. */
  sta: number;
  /** Zonder opgave staat hij in de hal. */
  y?: number;
  vloer?: string;
}

/** Gele kaartautomaat met het NS-logo op de blauwe bovenkant, en de plek waar je hem gebruikt. */
export function zetAutomaat(plaats: Bouwplaats, { id, v, u, graden, sta, y: grond = HAL_Y, vloer = 'hal' }: Plek) {
  const voor = graden === 0 ? -1 : 1;
  plaats.plaats('kaartautomaat', v, grond, u, graden);
  const { y, ver, breed, hoog, vlak } = AUTOMAATLOGO;
  const beeld = plaats.borden.beeld('kaartautomaat ns', 160, 60, (stift) => {
    stift.fillStyle = vlak;
    stift.fillRect(0, 0, 160, 60);
    stift.translate(20, 8);
    nsLogo('#ffffff')(stift, 120, 44);
  });
  plaats.borden.hang(plaats.laag, beeld, [breed, hoog], { x: v, y: grond + y, z: u + voor * ver, graden });
  plaats.plek({
    id, soort: 'kaartautomaat', v, u: u + voor * sta, y: grond, graden: graden === 0 ? 180 : 0, vloer,
  });
}
