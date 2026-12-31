import { maakProjectie } from '../../spoor/wereld';
import type { Wereldbouw } from './bouwWereld';
import type { Coordinaat } from '@/services/ov/types';
import { STARTPLEKKEN, startstand } from '../waar/startplekken';
import { BEGIN_M, zoomBij } from '../zoom';
import type { Plaats, Stand } from '../typen';

type Bouw = Pick<Wereldbouw, 'station' | 'ligging' | 'speler' | 'kijker' | 'anker' | 'landing' | 'omgeving' | 'aarde' | 'auto' | 'fiets' | 'halte' | 'bussen' | 'boot'>;
const zacht = (t: number) => t * t * (3 - 2 * t);
const meng = (a: number, b: number, t: number) => a + (b - a) * t;

export function vliegpad(van: Plaats, naar: { x: number; z: number }, hoek: number, helling: number) {
  const dx = naar.x - van.x, dz = naar.z - van.z;
  const ver = Math.hypot(dx, dz);
  const richting = ver > 1 ? Math.atan2(dx, -dz) : hoek;
  const draai = Math.atan2(Math.sin(richting - hoek), Math.cos(richting - hoek));
  // Rem af vóór het gebouw. Na het laden volgt de afdaling naar de ingang.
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

export function maakSnelvlucht(bouw: Bouw, meld: (tekst: string) => void = () => {}) {
  const { station, ligging, speler, kijker, anker, landing, omgeving, aarde } = bouw;
  let pad: ReturnType<typeof vliegpad> | null = null;
  let doel: Stand | null = null;
  let vloer: Plaats | null = null;
  let daling: { van: Stand; naar: Stand; tijd: number } | null = null;
  let vastePlek = false;
  let tijd = 0, wacht = 0, zoek = 0;
  let beeld: (() => boolean) | null = null;
  const stop = () => { pad = doel = daling = beeld = vloer = null; };

  function daal(sec: number, d: NonNullable<typeof daling>) {
    d.tijd += sec;
    const t = Math.min(1, d.tijd / 1.45);
    const { van, naar } = d;
    const deel = zacht(Math.min(1, t * 2));
    const x = meng(van.x, naar.x, deel), z = meng(van.z, naar.z, deel);
    const hoek = van.hoek + Math.atan2(Math.sin(naar.hoek - van.hoek), Math.cos(naar.hoek - van.hoek)) * zacht(t);
    const y = meng(van.y, naar.y, zacht(Math.max(0, t * 2 - 1)));
    kijker.kijk.hoek = hoek;
    kijker.kijk.helling = meng(.64, .18, zacht(t));
    speler.verplaats({ x, y, z, hoek });
    if (t < 1) {
      kijker.zetZoom(zoomBij(Math.max(.01, y)));
    } else {
      stop();
      vloer = naar;
      kijker.zetZoom(BEGIN_M);
    }
  }

  function land(sec: number, plek: Stand, hoek: number) {
    wacht += sec;
    if (wacht >= 20) {
      meld('Hier is nog geen begaanbare plek geladen. Kies een andere plek of probeer opnieuw.');
      return stop();
    }
    if (wacht > .8 && wacht - sec <= .8) meld('De omgeving van je bestemming wordt geladen.');
    if (!ligging.thuis() || !aarde.grondLigt(plek, true) || !station.straat.ligt()) return;
    beeld ??= aarde.wachtOpBeeld();
    if (!beeld() && wacht < 4) return;
    zoek -= sec;
    if (zoek > 0) return;
    zoek = .3;
    const p = { ...plek, y: station.grond(plek.x, plek.z) };
    const vrij = vastePlek && station.navigatie.vloerBij(p) && !omgeving.dicht?.(p.x, p.y + 1, p.z);
    const naar = vrij ? p : omgeving.landing(p);
    if (!naar || Math.hypot(naar.x - p.x, naar.z - p.z) > 65) return;
    const van = { ...speler.stand(), hoek };
    daling = { van, naar: { ...naar, hoek: plek.hoek }, tijd: 0 };
  }

  return {
    stop,
    doel: () => doel,
    vloer: () => vloer,
    begin(plek: Coordinaat) {
      if (landing.bezig()) return false;
      const loopt = speler.bezig() === 'lopen';
      if (loopt && (bouw.auto.rijdt() || bouw.fiets.heeft() || bouw.halte.rit() || bouw.bussen?.binnen() || bouw.boot?.binnen())) {
        meld('Stap eerst uit of zet je fiets neer. De route staat op je kaart.');
        return false;
      }
      if (!loopt && speler.bezig() !== 'vliegen') return false;
      stop();
      const [x, z] = maakProjectie(station.midden)([plek.lat, plek.lng]);
      const start = STARTPLEKKEN.find(p => p.station.id === station.code && p.opKaart.lat === plek.lat && p.opKaart.lng === plek.lng);
      const van = ligging.inStation(speler.stand());
      const bekend = start && startstand(start, station.midden);
      vastePlek = !!bekend;
      doel = bekend ?? { x, y: 0, z, hoek: Math.atan2(x - van.x, van.z - z) };
      if (loopt) {
        speler.stop();
        kijker.zetZoom(zoomBij(40));
      }
      if (!ligging.thuis()) void ligging.naarStation();
      pad = vliegpad(van, doel, kijker.kijk.hoek, kijker.kijk.helling);
      tijd = wacht = zoek = 0;
      return true;
    },
    stap(sec: number, stuurt: boolean) {
      vloer = null;
      if (!pad || !doel) return;
      if (stuurt || landing.bezig() || (tijd > 0 && speler.bezig() !== 'vliegen')) return stop();
      if (daling) return daal(sec, daling);
      tijd += sec;
      const p = pad(tijd);
      const x = p.x + anker.position.x, z = p.z + anker.position.z;
      const van = speler.stand();
      let y = Math.max(3, van.y > 122 ? p.y : Math.max(p.y, van.y - sec * 85));
      // Gebruik de al berekende dakhoogte. Geen reeks botsingsproeven voor alle tussenliggende gebouwen.
      const dak = aarde.dakhoogte(x, z);
      if (Number.isFinite(dak)) y = Math.max(y, dak + 4);
      kijker.kijk.hoek = p.hoek;
      kijker.kijk.helling = p.helling;
      kijker.zetZoom(zoomBij(y));
      speler.verplaats({ x, y, z, hoek: p.hoek });
      if (p.klaar) land(sec, doel, p.hoek);
    },
  };
}
