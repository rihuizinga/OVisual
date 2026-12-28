import type { Vrij } from '../plaats/muren';
import type { Hindernis, Plaats } from '../typen';
import { lijnAchter, richtingVan } from './ruimte';
import { vrijVan } from './tasten';

/** Zoveel lager of hoger probeert de camera; liever een beetje lager, onder een deurkozijn door, dan hoog boven je kruin. */
const ANDERS = [0, -0.08, -0.16, 0.15, 0.3, 0.6];
/** Verder omhoog dan dit alleen als hij dan echt ruimte krijgt; anders kijk je op je kruin en zie je alleen tegels. */
const HOOG_ZONDER_RUIMTE = 0.3;
const RUIM_M = 2.6;
/** Zoveel meter moet het schelen, plus een beetje per radiaal. Zo wipt het beeld niet voor niets. */
const [WINST_M, PER_RADIAAL] = [0.35, 1.5];
/** Je heupen moet je kunnen zien; blad steekt nog wat boven een plantenbak uit. */
const [HEUP_ONDER_HOOFD_M, BLAD_M] = [0.8, 0.2];

/** Staat er vanaf de camera gezien iets laags voor je personage? */
function staatErvoor(hoofd: Plaats, richting: Plaats, ver: number, laag: readonly Hindernis[]): boolean {
  if (laag.length === 0 || ver < 0.3) return false;
  const [y, zak] = [richting.y + HEUP_ONDER_HOOFD_M / Math.max(ver, 1), HEUP_ONDER_HOOFD_M - BLAD_M];
  const lang = Math.hypot(richting.x, y, richting.z);
  const schuin = { x: richting.x / lang, y: y / lang, z: richting.z / lang };
  return vrijVan(laag)({ ...hoofd, y: hoofd.y - zak }, schuin, ver) < ver;
}

/** Hoeveel de camera omhoog of omlaag moet om genoeg ruimte te hebben, zoals onder een kozijn door of over een plantenbak heen. */
export function zoekUitwijk(
  zicht: Vrij, hoofd: Plaats, { hoek, helling }: { hoek: number; helling: number }, gewenst: number, laag: readonly Hindernis[] = [],
): number {
  let [beste, meest] = [0, -Infinity];
  for (const anders of ANDERS) {
    const richting = richtingVan(hoek, helling + anders);
    const ver = lijnAchter(zicht, hoofd, richting, gewenst);
    const verstopt = staatErvoor(hoofd, richting, ver, laag);
    if (anders === 0 && ver >= gewenst && !verstopt) return 0;
    if (anders > HOOG_ZONDER_RUIMTE && ver < Math.min(gewenst, RUIM_M)) continue;
    const punten = ver - (verstopt ? gewenst : 0) - (anders === 0 ? 0 : WINST_M + Math.abs(anders) * PER_RADIAAL);
    if (punten > meest) [beste, meest] = [anders, punten];
  }
  return beste;
}
