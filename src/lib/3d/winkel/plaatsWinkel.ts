import type { Punt } from '../spoor/spoorpad';
import type { Bedienbaar, Hindernis, Plaats, Stand, Vloer, Werelddeel, Zitplek } from '../wereld/typen';
import type { Winkelplekken } from '@/lib/winkel/mensen/stap';
import type { Winkel } from './bouwWinkel';

/** Van de maten van een winkel naar de wereld en terug. `hoek` is de kant die je op kijkt als je naar binnen loopt. */
export function maakPlaatser({ x, y, z, hoek }: Stand) {
  const [s, c] = [Math.sin(hoek), Math.cos(hoek)];
  const punt = ([px, pz]: Punt): Punt => [x + px * c - pz * s, z + px * s + pz * c];
  const terug = ([wx, wz]: Punt): Punt => [(wx - x) * c + (wz - z) * s, (wz - z) * c - (wx - x) * s];
  const plaats = (p: Plaats): Plaats => {
    const [px, pz] = punt([p.x, p.z]);
    return { x: px, y: p.y + y, z: pz };
  };
  return {
    punt, plaats,
    naarBinnen(p: Plaats): Plaats {
      const [px, pz] = terug([p.x, p.z]);
      return { x: px, y: p.y - y, z: pz };
    },
    stand: (p: Stand): Stand => ({ ...plaats(p), hoek: p.hoek + hoek }),
    vloer: (vloer: Vloer): Vloer => ({
      ...vloer, vlak: vloer.vlak.map(punt),
      hoogte: (wx, wz) => vloer.hoogte(...(terug([wx, wz]) as [number, number])) + y,
    }),
    hindernis: ({ vlak, van, tot }: Hindernis): Hindernis => ({ vlak: vlak.map(punt), van: van + y, tot: tot + y }),
  };
}

/** Zet een winkel in de wereld: `plek` is het midden van de open voorkant op de vloer. `naam` maakt de id's uniek. */
export function plaatsWinkel(winkel: Winkel, plek: Stand, naam: string) {
  const op = maakPlaatser(plek);
  const { groep, plekken } = winkel;
  groep.position.set(plek.x, plek.y, plek.z);
  groep.rotation.y = -plek.hoek;
  const id = (oud: string) => `${naam}-${oud}`;
  const misschien = (stand: Stand | null) => stand && op.stand(stand);
  const inWereld: Winkelplekken = {
    binnen: op.stand(plekken.binnen), buiten: op.stand(plekken.buiten),
    poort: misschien(plekken.poort), ophalen: misschien(plekken.ophalen),
    kassa: plekken.kassa.map(op.stand), rij: plekken.rij.map(op.stand), personeel: plekken.personeel.map(op.stand),
    wacht: plekken.wacht.map(op.stand),
  };
  return {
    ...winkel,
    vloeren: winkel.vloeren.map((vloer) => ({ ...op.vloer(vloer), id: id(vloer.id) })),
    hindernissen: winkel.hindernissen.map(op.hindernis),
    zitplekken: winkel.zitplekken.map((zit): Zitplek => ({ ...op.stand(zit), id: id(zit.id) })),
    plekken: inWereld,
    ruimte: {
      ...winkel.ruimte, plekken: inWereld, vakken: winkel.ruimte.vakken.map((vak) => ({ ...vak, sta: op.stand(vak.sta) })),
    },
    bedienbaar: winkel.bedienbaar.map((ding): Bedienbaar => ({
      ...ding, id: id(ding.id), plek: () => op.plaats(ding.plek()), ...(ding.sta && { sta: () => op.stand(ding.sta!()) }),
    })),
    ververs: (sec: number, ik: Plaats, mensen: readonly Plaats[] = []) =>
      winkel.ververs(sec, op.naarBinnen(ik), mensen.map(op.naarBinnen)),
  } satisfies Werelddeel & Record<string, unknown>;
}
