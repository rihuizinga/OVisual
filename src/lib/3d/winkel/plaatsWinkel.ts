import type { Punt } from '../spoor/spoorpad';
import type { Bedienbaar, Handeling, Hindernis, Plaats, Stand, Vloer, Werelddeel, Zitplek } from '../wereld/typen';
import type { Winkelplekken } from '@/lib/winkel/mensen/stap';
import type { Afval } from '../wereld/afval/afval';
import { bakDing } from './bediening/bak';
import { IK, type Winkel } from './bouwWinkel';
import { maakVrij } from './indeling/plekken';
import { inWinkel, staVoor } from './indeling/stelsel';

const IN_DE_BAK = 24;

interface Afvalregels {
  afval: Afval;
  /** Nadat jij iets hebt weggegooid. */
  naWeggooien?: () => void;
  /** Wat jij bij de plek met suiker kunt doen, uit `maakOpeten`. */
  suikeren?: () => Handeling[];
}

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

const naarScanners = ({ kassa, poort }: Winkelplekken['scanners'], op: (plek: Plaats) => Plaats): Winkelplekken['scanners'] =>
  ({ kassa: kassa.map(op), poort: poort && { ...op(poort), staand: true } });

/** Ook het glas waar je iets voor houdt staat dan op de goede plek. */
function naarWereld(handeling: Handeling, op: (plek: Plaats) => Plaats): Handeling {
  const { scan } = handeling;
  return scan ? { ...handeling, scan: () => ({ ...scan(), ...op(scan()) }) } : handeling;
}

/** Iets waar je wat mee kunt, van de winkel naar de wereld. */
export const dingNaarWereld = (ding: Bedienbaar, op: ReturnType<typeof maakPlaatser>, id: string): Bedienbaar => ({
  ...ding, id, handelingen: () => ding.handelingen().map((een) => naarWereld(een, op.plaats)),
  plek: () => op.plaats(ding.plek()), ...(ding.sta && { sta: () => op.stand(ding.sta!()) }),
});

/** Zet een winkel in de wereld: `plek` is het midden van de open voorkant op de vloer. `naam` maakt de id's uniek. */
export function plaatsWinkel(winkel: Winkel, plek: Stand, naam: string, regels?: Afvalregels) {
  const op = maakPlaatser(plek);
  const { groep, plekken } = winkel;
  groep.position.set(plek.x, plek.y, plek.z);
  groep.rotation.y = -plek.hoek;
  const id = (oud: string) => `${naam}-${oud}`;
  const misschien = (stand: Stand | null) => stand && op.stand(stand);
  const inWereld: Winkelplekken = {
    binnen: op.stand(plekken.binnen), buiten: op.stand(plekken.buiten),
    poort: misschien(plekken.poort), ophalen: misschien(plekken.ophalen),
    scanners: naarScanners(plekken.scanners, op.plaats),
    kassa: plekken.kassa.map(op.stand), rij: plekken.rij.map(op.stand), personeel: plekken.personeel.map(op.stand),
    wacht: plekken.wacht.map(op.stand),
  };
  const vrij = maakVrij(winkel.indeling, winkel.indeling.hindernissen);
  const bakken = winkel.bakken.map((meubel) => {
    const [x, z] = inWinkel(meubel, 0, meubel.diep / 2);
    const bak = { id: id(meubel.id), plek: op.plaats({ x, y: 0, z }), ruimte: IN_DE_BAK };
    return { bak, sta: op.stand(vrij(staVoor(meubel, 0, meubel.diep + 0.45))) };
  });
  const afmelden = regels ? bakken.map(({ bak }) => regels.afval.zetBak(bak)) : [];
  const dingen = winkel.bedienbaar.map((ding) => dingNaarWereld(ding, op, id(ding.id)));
  const suikeren = regels?.suikeren;
  const kastjes = suikeren ? winkel.indeling.meubels.filter(({ soort }) => soort === 'servies') : [];
  const naWeggooien = () => {
    regels?.naWeggooien?.();
    winkel.staat.dienst('afvalWeg', IK);
  };
  const bakdingen = regels ? bakken.map(({ bak, sta }) => bakDing(bak, sta, regels.afval, IK, naWeggooien)) : [];
  const servies = kastjes.map((meubel): Bedienbaar => {
    const [x, z] = inWinkel(meubel, -0.25, meubel.diep / 2);
    const sta = op.stand(vrij(staVoor(meubel, 0, meubel.diep + 0.45)));
    return {
      id: id(meubel.id), naam: 'Suiker', bereik: 1.4, plek: () => op.plaats({ x, y: meubel.hoog + 0.1, z }), sta: () => sta,
      handelingen: () => suikeren!(), reden: () => (suikeren!().length === 0 ? 'Voor in je koffie of thee' : null),
    };
  });
  return {
    ...winkel,
    bakken: bakken.map(({ bak }) => bak),
    vloeren: winkel.vloeren.map((vloer) => ({ ...op.vloer(vloer), id: id(vloer.id) })),
    hindernissen: winkel.hindernissen.map(op.hindernis),
    zitplekken: winkel.zitplekken.map((zit): Zitplek => ({ ...op.stand(zit), id: id(zit.id) })),
    lampen: winkel.lampen.map((lamp) => ({ ...lamp, ...op.plaats(lamp) })),
    plekken: inWereld,
    ruimte: {
      ...winkel.ruimte, plekken: inWereld, vakken: winkel.ruimte.vakken.map((vak) => ({ ...vak, sta: op.stand(vak.sta) })),
    },
    bedienbaar: [...dingen, ...servies, ...bakdingen],
    ververs: (sec: number, ik: Plaats, mensen: readonly Plaats[] = []) =>
      winkel.ververs(sec, op.naarBinnen(ik), mensen.map(op.naarBinnen)),
    opruimen() {
      afmelden.forEach((af) => af());
      winkel.opruimen();
    },
  } satisfies Werelddeel & Record<string, unknown>;
}
