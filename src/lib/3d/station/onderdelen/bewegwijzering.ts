import type { Bouwplaats, Laag } from '../basis/bouwplaats';
import { doos } from '../basis/vormen';
import { tekenReclame, AANTAL_POSTERS } from '../../borden/tekenReclame';
import { tekenSpoorbord } from '../../borden/tekenSpoorbord';
import { tekenNooduitgang, tekenWegwijzer, type Bordstuk } from '../../borden/tekenWegwijzer';
import type { Pijlrichting } from '../../borden/tekenPijl';
import { BLAUW, DONKERSTAAL } from './verven';

/** Plek van een bord: midden, hoogte en de kant waar het naartoe kijkt in graden. */
export interface Hangplek {
  laag: Laag;
  v: number;
  y: number;
  u: number;
  graden: number;
}

const DIK = 0.1;
const HOOG = 0.42;
/** Beeldpunten op het bordenvel ten opzichte van de tekening. */
const FIJN = 0.72;

/** Hangt een blauw bord op; met `achter` staat er op de andere kant een eigen tekst. */
export function hangWegwijzer(
  plaats: Bouwplaats,
  { laag, v, y, u, graden }: Hangplek,
  breed: number,
  voor: readonly Bordstuk[],
  achter?: readonly Bordstuk[],
) {
  plaats.laag = laag;
  const hoek = (graden * Math.PI) / 180;
  const [nv, nu] = [Math.sin(hoek), -Math.cos(hoek)];
  const px = Math.min(1900, Math.round((breed / HOOG) * 128));
  plaats.lak(doos([breed + 0.03, HOOG + 0.03, DIK], [v, y, u], BLAUW, { draai: [0, 180 - graden, 0] }));
  plaats.plaats('plafondbord', v, y + HOOG / 2, u, graden);
  for (const [stukken, kant] of [
    [voor, 1],
    [achter, -1],
  ] as const) {
    if (!stukken) continue;
    const beeld = plaats.borden.beeld(`wegwijzer ${breed} ${JSON.stringify(stukken)}`, Math.round(px * FIJN), 128 * FIJN, (stift) => {
      stift.scale(FIJN, FIJN);
      tekenWegwijzer(stift, stukken, px);
    });
    const afstand = kant * (DIK / 2 + 0.004);
    plaats.borden.hang(laag, beeld, [breed, HOOG], {
      x: v + nv * afstand,
      y,
      z: u + nu * afstand,
      graden: kant > 0 ? graden : graden + 180,
    });
  }
}

/** Vierkant bord met het spoornummer, haaks op het perron en aan twee kanten te lezen. */
export function hangSpoornummer(plaats: Bouwplaats, { laag, v, y, u, graden }: Hangplek, spoor: string, maat = 0.62) {
  plaats.laag = laag;
  plaats.lak(
    doos([maat + 0.05, maat + 0.05, 0.09], [v, y, u], BLAUW, { draai: [0, 180 - graden, 0] }),
    doos([0.03, 0.4, 0.03], [v, y + maat / 2, u], DONKERSTAAL),
  );
  const beeld = plaats.borden.beeld(`spoor ${spoor}`, 128, 128, (stift) => tekenSpoorbord(stift, spoor, [0, 0, 128]));
  const hoek = (graden * Math.PI) / 180;
  for (const kant of [1, -1]) {
    plaats.borden.hang(laag, beeld, [maat, maat], {
      x: v + Math.sin(hoek) * 0.049 * kant,
      y,
      z: u - Math.cos(hoek) * 0.049 * kant,
      graden: kant > 0 ? graden : graden + 180,
    });
  }
}

/** Groen vluchtbord. */
export function hangNooduitgang(plaats: Bouwplaats, { laag, v, y, u, graden }: Hangplek, voor: Pijlrichting, achter: Pijlrichting) {
  plaats.laag = laag;
  plaats.lak(doos([0.52, 0.28, 0.06], [v, y, u], { kleur: '#0f8a4d', ruw: 0.4 }, { draai: [0, 180 - graden, 0] }));
  const hoek = (graden * Math.PI) / 180;
  for (const [richting, kant] of [
    [voor, 1],
    [achter, -1],
  ] as const) {
    const beeld = plaats.borden.beeld(`nood ${richting}`, 128, 64, (stift) => tekenNooduitgang(stift, 128, 64, richting));
    plaats.borden.hang(laag, beeld, [0.5, 0.25], {
      x: v + Math.sin(hoek) * 0.034 * kant,
      y,
      z: u - Math.cos(hoek) * 0.034 * kant,
      graden: kant > 0 ? graden : graden + 180,
    });
  }
}

/** Vrijstaande reclamezuil met aan twee kanten een poster, van achteren verlicht. */
export function zetReclame(plaats: Bouwplaats, { laag, v, y, u, graden }: Hangplek, nummer: number) {
  plaats.laag = laag;
  plaats.plaats('reclamezuil', v, y, u, graden);
  const hoek = (graden * Math.PI) / 180;
  for (const kant of [1, -1]) {
    const poster = (nummer + (kant > 0 ? 0 : 3)) % AANTAL_POSTERS;
    const beeld = plaats.borden.beeld(`poster ${poster}`, 256, 384, (stift) => tekenReclame(stift, poster));
    plaats.borden.hang(laag, beeld, [1.12, 1.66], {
      x: v + Math.sin(hoek) * 0.096 * kant,
      y: y + 1.26,
      z: u - Math.cos(hoek) * 0.096 * kant,
      graden: kant > 0 ? graden : graden + 180,
    });
  }
}
