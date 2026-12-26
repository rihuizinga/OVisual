import * as THREE from 'three';
import type { Handeling, Plaats } from '../../wereld/typen';
import { doe } from '../bediening/opstelling';
import type { Bouwplaats } from '../basis/bouwplaats';
import { rechthoek } from '../basis/stelsel';
import { doos, voegSamen, type Verf, type Vorm } from '../basis/vormen';
import type { Deurwerk } from '../bewegend/deuren';
import { DONKERSTAAL, licht, STAAL } from '../onderdelen/verven';

/** De wand van de hal, en het hokje erachter: van de deur af naar achteren en langs de wand. */
const WAND_V = -20.2;
const KAMER = { achter: -22.6, voor: -20.38, van: 1.95, tot: 3.45, hoog: 2.6 };
export const DEUR = { van: 2.25, tot: 3.15, hoog: 2.15 };
const MIDDEN_U = (DEUR.van + DEUR.tot) / 2;
const DEUR_V = -20.29;
const OPEN_S = 0.7;
const BEREIK_M = 1.5;

/** Opening in de halvloer; daar ligt de vloer van de deur, die dichtgaat met het slot. */
export const DEURGAT = rechthoek(-20.42, DEUR.van - 0.05, -20.08, DEUR.tot + 0.05);

const TEGEL: Verf = { kleur: '#dde3e4', ruw: 0.3 };
const BAND: Verf = { kleur: '#2f63ad', ruw: 0.3 };

function wanden(plaats: Bouwplaats) {
  const { achter, voor, van, tot, hoog } = KAMER;
  const [diep, breed, v] = [voor - achter, tot - van, (achter + voor) / 2];
  const wand = (maat: [number, number], midden: [number, number]): Vorm[] => [
    doos([maat[0], hoog, maat[1]], [midden[0], 0, midden[1]], TEGEL),
    doos([maat[0] + 0.006, 0.09, maat[1] + 0.006], [midden[0], 1.24, midden[1]], BAND),
  ];
  const [links, rechts] = [DEUR.van - van, tot - DEUR.tot];
  plaats.lak(
    ...wand([diep, 0.04], [v, van - 0.02]),
    ...wand([diep, 0.04], [v, tot + 0.02]),
    ...wand([0.04, breed], [achter - 0.02, (van + tot) / 2]),
    ...wand([0.04, links], [voor + 0.02, van + links / 2]),
    ...wand([0.04, rechts], [voor + 0.02, tot - rechts / 2]),
    doos([0.04, hoog - DEUR.hoog, breed], [voor + 0.02, DEUR.hoog, (van + tot) / 2], TEGEL),
    doos([diep, 0.03, breed], [v, hoog, (van + tot) / 2], { kleur: '#eef0ef', ruw: 0.8 }),
    doos([0.5, 0.02, 0.5], [v, hoog - 0.022, MIDDEN_U], licht('#fff3df', 1)),
    // Kozijn aan de kant van de hal.
    ...[DEUR.van - 0.04, DEUR.tot + 0.04].map((u) => doos([0.2, DEUR.hoog + 0.08, 0.08], [WAND_V - 0.04, 0, u], STAAL)),
    doos([0.2, 0.08, DEUR.tot - DEUR.van], [WAND_V - 0.04, DEUR.hoog, MIDDEN_U], STAAL),
  );
}

function hindernissen(plaats: Bouwplaats, blok: { van: number; tot: number }) {
  const { achter, voor, van, tot } = KAMER;
  const vlakken = [
    rechthoek(-27, blok.van, WAND_V + 0.05, van),
    rechthoek(-27, tot, WAND_V + 0.05, blok.tot),
    rechthoek(-27, van, achter, tot),
    rechthoek(voor, van, WAND_V + 0.05, DEUR.van),
    rechthoek(voor, DEUR.tot, WAND_V + 0.05, tot),
  ];
  for (const vlak of vlakken) plaats.hindernis(vlak, 0, 9);
}

function wereldplek(plaats: Bouwplaats, v: number, u: number) {
  const [x, z] = plaats.stelsel.naarWereld(v, u);
  return { x, z };
}

/** Schuifdeur die vanzelf opengaat, tot iemand binnen het slot erop doet. */
function deur(plaats: Bouwplaats, deurwerk: Deurwerk) {
  let [slot, stand] = [false, 0];
  const { lak } = plaats.materialen;
  const breed = DEUR.tot - DEUR.van + 0.06;
  const paneel = new THREE.Mesh(
    voegSamen([
      doos([0.04, DEUR.hoog, breed], [0, 0, 0], { kleur: '#e4e7e7', ruw: 0.4 }),
      doos([0.09, 0.42, 0.03], [0, 0.85, breed / 2 - 0.12], DONKERSTAAL),
    ]),
    lak,
  );
  const lampje = (kleur: string) =>
    new THREE.Mesh(doos([0.02, 0.05, 0.16], [WAND_V + 0.07, DEUR.hoog + 0.015, MIDDEN_U], licht(kleur, 1)), lak);
  const [vrij, bezet] = [lampje('#3ddc73'), lampje('#ff4a35')];
  const zet = () => {
    paneel.position.set(DEUR_V, 0.03, MIDDEN_U - stand ** 2 * (3 - 2 * stand) * (breed - 0.06));
    [vrij.visible, bezet.visible] = [!slot, slot];
  };
  const hier: Plaats = { ...wereldplek(plaats, WAND_V, MIDDEN_U), y: 1 };
  const zetSlot = (naar: boolean) => {
    plaats.meld('slot', hier);
    slot = naar;
    zet();
  };
  zet();
  const binnen = ({ x, y, z }: Plaats) => Math.abs(y) < 1.5 && x > KAMER.achter && x < KAMER.voor && z > KAMER.van && z < KAMER.tot;
  plaats.bewegers.push({
    laag: 'boven',
    groep: new THREE.Group().add(paneel, vrij, bezet),
    ververs(sec, ik) {
      // Wie zonder deur verdwijnt, zoals bij vliegen, laat het hokje niet voor altijd op slot.
      if (slot && !binnen(ik)) zetSlot(false);
      const ikErbij = Math.abs(ik.y) < 2 && Math.hypot(ik.x - WAND_V, ik.z - MIDDEN_U) < BEREIK_M;
      const dichtbij = ikErbij || deurwerk.bezocht(WAND_V, MIDDEN_U, BEREIK_M);
      const nieuw = THREE.MathUtils.clamp(stand + (dichtbij && !slot ? sec : -sec) / OPEN_S, 0, 1);
      if (nieuw === stand) return;
      // Je hoort hem als hij begint te schuiven en als hij in het kozijn valt.
      if (stand === 0 || nieuw === 0) plaats.meld('wcDeur', hier);
      stand = nieuw;
      zet();
    },
  });
  const vloer = rechthoek(-20.75, DEUR.van, -19.75, DEUR.tot);
  plaats.vloer({ id: 'toiletdeur', soort: 'deur', laag: 'tegel', vlak: vloer, hoogte: () => 0, open: () => !slot });
  return { slot: () => slot, zetSlot };
}

/** Een wc waar je echt in kunt: deur, slot, toilet, wastafel en handdroger. `blok` is het stuk wand waar het hokje in zit. */
export function bouwToilet(plaats: Bouwplaats, deurwerk: Deurwerk, blok: { van: number; tot: number }) {
  plaats.laag = 'boven';
  wanden(plaats);
  hindernissen(plaats, blok);
  const { slot, zetSlot } = deur(plaats, deurwerk);
  plaats.plaats('toiletpot', KAMER.achter + 0.44, 0, MIDDEN_U, 90);
  plaats.plaats('wastafel', -21.2, 0, KAMER.van + 0.18, 180);
  plaats.plaats('handdroger', -21.2, 0, KAMER.tot - 0.09, 0);
  const wereld = (v: number, u: number, y: number): Plaats => ({ ...wereldplek(plaats, v, u), y });
  const [vast, los]: [Handeling, Handeling] = [
    doe('vast', 'Op slot', 'drukken', () => zetSlot(true)),
    doe('los', 'Van slot', 'drukken', () => zetSlot(false)),
  ];
  plaats.bedienbaar.push({
    id: 'toiletslot',
    naam: 'Slot van de wc',
    plek: () => wereld(KAMER.voor, DEUR.tot - 0.1, 1),
    sta: () => ({ ...wereld(-20.95, DEUR.tot - 0.3, 0), hoek: plaats.stelsel.hoek(Math.PI / 2) }),
    bereik: 1.1,
    handelingen: () => [slot() ? los : vast],
  });
}
