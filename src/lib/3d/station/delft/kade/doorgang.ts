import * as THREE from 'three';
import type { Punt } from '../../../spoor/spoorpad';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { doos, verf as kleurVorm, type Drie, type Verf } from '../../basis/vormen';
import { hangNooduitgang, hangWegwijzer } from '../../onderdelen/bewegwijzering';
import { DONKERSTAAL, licht } from '../../onderdelen/verven';
import { TUSSEN_Y } from '../plan';
import { HOOG_M } from '../zaal/maat';
import { KADEDEUR } from './deur';
import { vakken, verdeelLijn } from './leggen';
import { kadeY } from './lijn';
import { DEK_Y } from './ruwbouw';
import { bijZaal, DOORGANG, MOND, opKade, STALLINGWAND, WINKELRAND } from './vlakken';

type Beweegzicht = Parameters<Bouwplaats['apart']>[0];

/** Het plafond van de zaal loopt door tot aan het dek boven het pad. */
const PLAFOND_Y = TUSSEN_Y + HOOG_M;
const RIBBEL: Verf = { kleur: '#8a8780', ruw: 0.55, metaal: 0.3 };
const RAND: Verf = { kleur: '#c9c6bd', ruw: 0.9 };
const PLAAT: readonly [Punt, Punt] = [KADEDEUR[0], STALLINGWAND.at(-1)!];
const GLAS: readonly [Punt, Punt] = [KADEDEUR[1], WINKELRAND[1]!];

/** Zet een blok langs een lijn dat met de helling meeloopt, `opzij` meter naar links als je van a naar b loopt. */
function langs(plaats: Bouwplaats, lijn: readonly Punt[], opzij: number, [breed, hoog]: readonly [number, number], verf: Verf) {
  const punten = verdeelLijn(lijn, 1.5);
  punten.slice(1).forEach((b, i) => {
    const a = punten[i]!;
    const [dv, du, dy] = [b[0] - a[0], b[1] - a[1], kadeY(...b) - kadeY(...a)];
    const lang = Math.hypot(dv, du);
    // Eerst kantelen en dan pas draaien, anders lopen de blokken trapsgewijs.
    const blok = new THREE.BoxGeometry(breed, hoog, lang + 0.02).rotateX(-Math.atan2(dy, lang)).rotateY(Math.atan2(dv, du));
    const [v, u] = [(a[0] + b[0]) / 2 + (du / lang) * opzij, (a[1] + b[1]) / 2 - (dv / lang) * opzij];
    plaats.lak(kleurVorm(blok.translate(v, kadeY(...a) + dy / 2 + 0.08, u), verf));
  });
}

/** Geribbelde plaat links, het glas van de winkel rechts, en aan beide kanten een lage betonnen rand. */
function bouwWanden(plaats: Bouwplaats) {
  const [[av, au], [bv, bu]] = PLAAT;
  const lang = Math.hypot(bv - av, bu - au);
  const graden = (Math.atan2(bv - av, bu - au) * 180) / Math.PI;
  const hoog = PLAFOND_Y - TUSSEN_Y;
  const op = (deel: number, uit: number): Drie =>
    [av + (bv - av) * deel - ((bu - au) / lang) * uit, TUSSEN_Y + hoog / 2, au + (bu - au) * deel + ((bv - av) / lang) * uit];
  plaats.lak(doos([0.06, hoog, lang], op(0.5, 0), DONKERSTAAL, { draai: [0, graden, 0] }));
  for (let s = 0.12; s < lang; s += 0.24) plaats.lak(doos([0.05, hoog, 0.13], op(s / lang, 0.05), RIBBEL, { draai: [0, graden, 0] }));
  langs(plaats, PLAAT, -0.35, [0.6, 0.3], RAND);
  langs(plaats, GLAS, 0.3, [0.5, 0.3], RAND);
  const [hoek, eind] = WINKELRAND as readonly [Punt, Punt];
  plaats.vlak('matglas').wand([hoek, eind], TUSSEN_Y, PLAFOND_Y);
  plaats.vlak('beton').wand([hoek, eind].map(([v, u]): Punt => [v, u + 0.15]), TUSSEN_Y, PLAFOND_Y, { onder: 0.5, boven: 0.6 });
  for (const [v, u] of verdeelLijn(WINKELRAND, 2)) plaats.lak(doos([0.05, hoog, 0.05], [v, TUSSEN_Y, u], DONKERSTAAL));
}

/** Blauwe borden: naar het centrum als je de stalling uit komt, en naar de stalling als je van het pad komt. */
function hangBorden(plaats: Bouwplaats) {
  const [[v0, u0], [v1, u1]] = [MOND[0]!, MOND.at(-1)!];
  const graden = 90 - (Math.atan2(v1 - v0, u1 - u0) * 180) / Math.PI;
  const plek = (deel: number, uit: number) => ({
    laag: 'boven', v: v0 + (v1 - v0) * deel + uit, y: PLAFOND_Y - 0.28, u: u0 + (u1 - u0) * deel, tot: PLAFOND_Y,
  }) as const;
  hangWegwijzer(plaats, { ...plek(0.4, -7), graden: -90 }, 2.1, [{ pijl: 'rechtdoor' }, { beeld: 'fiets' }, { tekst: 'Centrum' }]);
  hangWegwijzer(plaats, { ...plek(0.5, 1.6), y: DEK_Y - 0.3, tot: DEK_Y, graden }, 2.9, [{ beeld: 'fiets' }, { tekst: 'Fietsenstalling' }]);
  hangNooduitgang(plaats, { laag: 'boven', v: 29.4, y: PLAFOND_Y - 0.25, u: 80.4, graden: -90 }, 'rechtdoor', 'rechtdoor');
}

/** De betonnen doorgang van de zaal naar het pad. */
export function bouwDoorgang(plaats: Bouwplaats, ziet: Beweegzicht) {
  plaats.apart(ziet, () => bouwBak(plaats));
  // Van de overkant tekenen we de stalling zelf niet; dan hangt er een licht doek in de opening.
  plaats.apart((ik) => ziet(ik) && !(ik.y < -1 && (bijZaal(ik.x, ik.z) || !opKade(ik.x, ik.z))), () => {
    const [[v, van], [, tot]] = KADEDEUR;
    plaats.lak(doos([0.02, HOOG_M, tot - van], [v, TUSSEN_Y, (van + tot) / 2], licht('#cfc6b0', 0.5)));
  });
}

function bouwBak(plaats: Bouwplaats) {
  const beton = plaats.vlak('beton');
  for (const [a, b, c] of vakken(DOORGANG, [0, 200])) {
    const [p, q, r] = [a, b, c].map(([v, u]): Drie => [v, kadeY(v, u) + 0.012, u]) as [Drie, Drie, Drie];
    beton.vierhoek([p, q, r, r], [a, b, c, c], [1.15, 1.15, 1.15, 1.15]);
  }
  beton.vlak(DOORGANG, PLAFOND_Y, [], 0.55);
  beton.wand(MOND, PLAFOND_Y, DEK_Y, { onder: 0.9 });
  bouwWanden(plaats);
  hangBorden(plaats);
}
