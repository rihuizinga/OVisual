import { maakProjectie } from '../../spoor/wereld';
import type { Wereldbouw } from './bouwWereld';
import type { Coordinaat } from '@/services/ov/types';
import { zoomBij } from '../zoom';
import type { Plaats } from '../typen';

type Bouw = Pick<Wereldbouw, 'station' | 'ligging' | 'speler' | 'kijker' | 'anker' | 'landing' | 'omgeving'>;
const zacht = (t: number) => t * t * (3 - 2 * t);
const meng = (a: number, b: number, t: number) => a + (b - a) * t;

export function vliegpad(van: Plaats, naar: { x: number; z: number }, hoek: number, helling: number) {
  const dx = naar.x - van.x, dz = naar.z - van.z;
  const ver = Math.hypot(dx, dz);
  const richting = ver > 1 ? Math.atan2(dx, -dz) : hoek;
  const draai = Math.atan2(Math.sin(richting - hoek), Math.cos(richting - hoek));
  // Blijf iets voor het gebouw zodat je het vanuit de lucht ook echt ziet.
  const eindX = naar.x - 25 * Math.sin(richting), eindZ = naar.z + 25 * Math.cos(richting);
  const duur = Math.min(4.2, 1.3 + ver / 530 + Math.max(0, van.y - 120) / 800);
  const kruis = Math.max(van.y, Math.min(150, 42 + ver * .16));
  return (tijd: number) => {
    const t = Math.min(1, tijd / duur);
    const deel = zacht(t);
    const kijk = zacht(Math.min(1, t * 3));
    const y = t < .3 ? meng(van.y, kruis, zacht(t / .3)) : meng(kruis, 30, zacht((t - .3) / .7));
    return {
      x: meng(van.x, eindX, deel), z: meng(van.z, eindZ, deel), y,
      hoek: hoek + draai * kijk, helling: meng(helling, .64, deel), klaar: t === 1,
    };
  };
}

export function maakSnelvlucht({ station, ligging, speler, kijker, anker, landing, omgeving }: Bouw) {
  let pad: ReturnType<typeof vliegpad> | null = null;
  let tijd = 0;
  const stop = () => { pad = null; };
  return {
    stop,
    begin(plek: Coordinaat) {
      if (landing.bezig() || speler.bezig() !== 'vliegen') return;
      const [x, z] = maakProjectie(station.midden)([plek.lat, plek.lng]);
      pad = vliegpad(ligging.inStation(speler.stand()), { x, z }, kijker.kijk.hoek, kijker.kijk.helling);
      tijd = 0;
    },
    stap(sec: number, stuurt: boolean) {
      if (!pad) return;
      if (stuurt || landing.bezig() || speler.bezig() !== 'vliegen') return stop();
      tijd += sec;
      const p = pad(tijd);
      const x = p.x + anker.position.x, z = p.z + anker.position.z;
      const van = speler.stand();
      // Ook tussen twee beelden de daken controleren, met name bij lage of korte vluchten.
      let y = van.y > 122 ? p.y : Math.max(p.y, van.y - sec * 85);
      const n = Math.max(1, Math.ceil(Math.hypot(x - van.x, z - van.z) / 1.5));
      for (let i = 1; i <= n && y < 120; i++) {
        const a = meng(van.x, x, i / n), b = meng(van.z, z, i / n);
        while (y < 120 && omgeving.dicht?.(a, y - 3, b)) y += 3;
      }
      kijker.kijk.hoek = p.hoek;
      kijker.kijk.helling = p.helling;
      kijker.zetZoom(zoomBij(y));
      speler.verplaats({ x, y, z, hoek: p.hoek });
      if (p.klaar) {
        kijker.zetZoom(zoomBij(30));
        stop();
      }
    },
  };
}
