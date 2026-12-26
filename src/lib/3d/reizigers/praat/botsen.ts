import type { Toeval } from '@/lib/rekenen/toeval';
import type { Omstander } from '../../navigatie';
import type { Reiziger } from '../typen';
import type { Botszinnen } from './gesprekken';
import { persoonVan } from './wie';
import type { Wolkjes } from './wolkje';

const [RAAK_M, HARD_MS, RUST_S] = [0.72, 1.2, 7];
const KIJKT_S = 1.6;

/** Loop je tegen iemand op, dan kijkt die je aan en zegt er iets van. */
export function maakBotsen(wolkjes: Wolkjes, toeval: Toeval) {
  let rust = 0;
  let geraakt: { r: Reiziger; nog: number } | null = null;

  function isRaak({ houding, zit, loper, aanwezig }: Reiziger, { plek, vx, vz }: Omstander): boolean {
    const [dx, dz] = [houding.x - plek.x, houding.z - plek.z];
    const weg = Math.hypot(dx, dz);
    if (!aanwezig || zit > 0 || loper.lift || weg > RAAK_M || Math.abs(houding.y - plek.y) > 1) return false;
    // Alleen als jij op die persoon af liep, niet als iemand langs jou heen loopt.
    return (vx * dx + vz * dz) / Math.max(weg, 0.05) > HARD_MS;
  }

  function kijkNaarMij(sec: number, { plek }: Omstander) {
    if (!geraakt) return;
    const { r } = geraakt;
    geraakt.nog -= sec;
    if (geraakt.nog <= 0 || r.aandacht || !r.aanwezig) {
      if (!r.aandacht) Object.assign(r.houding, { gezicht: undefined, blik: 0 });
      return void (geraakt = null);
    }
    const hoek = Math.atan2(plek.x - r.houding.x, r.houding.z - plek.z) - r.houding.hoek;
    Object.assign(r.houding, { gezicht: 'verbaasd', blik: Math.max(-1.2, Math.min(1.2, Math.atan2(Math.sin(hoek), Math.cos(hoek)))) });
  }

  return (sec: number, mensen: readonly Reiziger[], speler: Omstander, zinnen: Botszinnen) => {
    rust -= sec;
    kijkNaarMij(sec, speler);
    if (rust > 0 || wolkjes.voorJou()) return;
    const r = mensen.find((een) => isRaak(een, speler));
    if (!r) return;
    rust = RUST_S;
    geraakt = { r, nog: KIJKT_S };
    const lijst = zinnen[persoonVan(r).aard];
    wolkjes.zeg(r, lijst[Math.floor(toeval() * lijst.length)]!, true);
  };
}
