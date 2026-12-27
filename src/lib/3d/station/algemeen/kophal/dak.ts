import type { Punt } from '../../../spoor/spoorpad';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { rechthoek } from '../../basis/stelsel';
import { buis, doos, stang, type Drie, type Verf, type Vorm } from '../../basis/vormen';
import type { Identiteit } from '../../identiteit';
import { licht } from '../../onderdelen/verven';
import { maakRuitennet, type Kopgebouw } from './gebouw';

/** Hoogte en breedte van een balk, en hoe ver een koepeltje van glas daarboven uitsteekt. */
const BALK: Punt = [0.34, 0.9];
const KOEPEL_M = 0.9;
/** Hier splitst een kolom zich, en zo ver reiken zijn takken: twee knopen opzij. */
const SPLITST_M = 8.5;
const PER_HAP = 60;

/**
 * Houdt van een blok alleen de zijden over die je ziet: -y, en eventueel ook +x, -x en +y. De koppen zitten in de andere balken.
 * Een net van honderden balken is anders zwaarder dan alles wat eronder staat.
 */
function zijden(vorm: Vorm, alleenOnder = false): Vorm {
  const index = [...vorm.index!.array];
  return vorm.setIndex(alleenOnder ? index.slice(18, 24) : index.slice(0, 24));
}

/** Dak van glazen koepeltjes op een net van schuine balken, met lamplijnen eronder. */
export function* legRuitendak(plaats: Bouwplaats, gebouw: Kopgebouw, { staal, lamp }: Identiteit) {
  const { balken, ruiten } = maakRuitennet(gebouw);
  const { hoog, dakV, dakU } = gebouw;
  const wit: Verf = { kleur: staal, ruw: 0.45 };
  const uv: [Punt, Punt, Punt, Punt] = [[0, 0], [1, 0], [0.5, 1], [0.5, 1]];
  for (const [i, [a, b]] of balken.entries()) {
    const lang = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const draai: Drie = [0, Math.atan2(b[0] - a[0], b[1] - a[1]) * (180 / Math.PI), 0];
    const op = (y: number): Drie => [(a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2];
    plaats.lak(zijden(doos([BALK[0], BALK[1], lang], op(hoog + BALK[1] / 2), wit, { draai })));
    plaats.lak(zijden(doos([0.12, 0.05, lang - 0.6], op(hoog - 0.02), licht(lamp, 0.9), { draai }), true));
    if (i % PER_HAP === 0) yield;
  }
  const glas = hoog + BALK[1] - 0.05;
  for (const [i, ruit] of ruiten.entries()) {
    const top: Drie = [(ruit[0][0] + ruit[2][0]) / 2, glas + KOEPEL_M, (ruit[1][1] + ruit[3][1]) / 2];
    ruit.forEach((p, k) => {
      const q = ruit[(k + 1) % 4]!;
      if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.1) plaats.vlak('glas').vierhoek([[p[0], glas, p[1]], [q[0], glas, q[1]], top, top], uv);
    });
    if (i % PER_HAP === 0) yield;
  }
  const [mv, mu] = [(dakV[0] + dakV[1]) / 2, (dakU[0] + dakU[1]) / 2];
  for (const v of dakV) plaats.lak(doos([0.4, 1.3, dakU[1] - dakU[0] + 0.4], [v, hoog + 0.45, mu], wit));
  for (const u of dakU) plaats.lak(doos([dakV[1] - dakV[0] + 0.4, 1.3, 0.4], [mv, hoog + 0.45, u], wit));
}

/** Slanke witte kolommen die zich hoog in de hal in vier takken splitsen. */
export function zetBoomkolommen(plaats: Bouwplaats, gebouw: Kopgebouw, plekken: readonly Drie[], staal: string) {
  const verfje: Verf = { kleur: staal, ruw: 0.4, metaal: 0.1 };
  const [opzij, langs] = [gebouw.ruit[0], gebouw.ruit[1] * 0.75];
  for (const [v, y, u] of plekken) {
    const knoop = gebouw.hoog - SPLITST_M;
    plaats.lak(buis(0.62, 0.16, [v, y, u], verfje, 20), buis(0.46, knoop - y, [v, y, u], verfje, 20, 0.36));
    for (const [dv, du] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) {
      plaats.lak(stang([v, knoop - 0.2, u], [v + dv * opzij, gebouw.hoog + 0.1, u + du * langs], 0.21, verfje, 12));
    }
    plaats.hindernis(rechthoek(v - 0.45, u - 0.45, v + 0.45, u + 0.45), y, gebouw.hoog);
    plaats.contact([[v - 1, u - 1], [v + 1, u - 1], [v + 1, u + 1], [v - 1, u + 1]], y);
  }
}
