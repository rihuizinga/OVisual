import type { Plaats, Stand } from '../../wereld/typen';

/** Een plek voor de camera, waar die naar kijkt, en of dat door je eigen ogen is. */
export interface Zitbeeld {
  plek: Plaats;
  naar: Plaats;
  eigenOgen: boolean;
}

/** Zit hier een muur, een stoel of een raam? */
export type Dicht = (x: number, y: number, z: number) => boolean;

/** Voor de bank, een stukje aan jouw kant: zo zie je jullie allebei. Eerst ruim, en als dat niet past dichterbij. */
const VOOR_M = [1.9, 1.5, 1.2] as const;
const [HOOG_M, JOUW_KANT_M, KIJKT_LAGER_M] = [1.42, 0.35, 0.42];
/** Door je eigen ogen leun je iets van de ander af. */
const [OOG_M, STAAND_M, LEUNT_M, LAGER_DEEL, LAGER_M] = [1.18, 1.6, 0.2, 0.42, 0.5];
const KORREL_M = 0.1;

function isVrij(van: Plaats, tot: Plaats, dicht: Dicht): boolean {
  const stappen = Math.ceil(Math.hypot(tot.x - van.x, tot.y - van.y, tot.z - van.z) / KORREL_M);
  for (let i = 0; i <= stappen; i++) {
    const deel = i / Math.max(1, stappen);
    if (dicht(van.x + (tot.x - van.x) * deel, van.y + (tot.y - van.y) * deel, van.z + (tot.z - van.z) * deel)) return false;
  }
  return true;
}

/** Hoe je erbij bent: waar, en of je zit of in een krappe trein bent. */
export interface Zitplaats {
  stoel: Stand;
  inTrein: boolean;
  staat?: boolean;
  /** Zoveel onder het gezicht kijk je hooguit; standaard een halve meter. */
  lager?: number;
}

function doorOgen({ stoel: ik, staat, lager = LAGER_M }: Zitplaats, gezicht: Plaats, dicht: Dicht): Zitbeeld {
  const lang = Math.hypot(gezicht.x - ik.x, gezicht.z - ik.z) || 1;
  const ogen = { x: ik.x, y: ik.y + (staat ? STAAND_M : OOG_M), z: ik.z };
  const leunt = { ...ogen, x: ogen.x - ((gezicht.x - ik.x) / lang) * LEUNT_M, z: ogen.z - ((gezicht.z - ik.z) / lang) * LEUNT_M };
  const plek = isVrij(ogen, leunt, dicht) ? leunt : ogen;
  return { plek, naar: { ...gezicht, y: gezicht.y - Math.min(lager, lang * LAGER_DEEL) }, eigenOgen: true };
}

/** Kiest hoe je een gesprek ziet als je zit. In een trein is het krap: daar kijk je door je eigen ogen. */
export function kiesZitbeeld(waar: Zitplaats, gezicht: Plaats, dicht: Dicht): Zitbeeld {
  const { stoel: ik, inTrein } = waar;
  const [vx, vz] = [Math.sin(ik.hoek), -Math.cos(ik.hoek)];
  const [dx, dz] = [gezicht.x - ik.x, gezicht.z - ik.z];
  const lang = Math.hypot(dx, dz) || 1;
  const isNaast = Math.abs(dx * vx + dz * vz) < lang * 0.7;
  if (inTrein || !isNaast) return doorOgen(waar, gezicht, dicht);
  const midden = { x: ik.x + dx * 0.6, y: gezicht.y - KIJKT_LAGER_M, z: ik.z + dz * 0.6 };
  const hoofden = [gezicht, { x: ik.x, y: ik.y + OOG_M, z: ik.z }];
  for (const voor of VOOR_M) {
    const plek = {
      x: ik.x + dx / 2 + vx * voor - (dx / lang) * JOUW_KANT_M, y: ik.y + HOOG_M, z: ik.z + dz / 2 + vz * voor - (dz / lang) * JOUW_KANT_M,
    };
    if (hoofden.every((hoofd) => isVrij({ ...hoofd, x: hoofd.x + vx * 0.3, z: hoofd.z + vz * 0.3 }, plek, dicht))) {
      return { plek, naar: midden, eigenOgen: false };
    }
  }
  return doorOgen(waar, gezicht, dicht);
}
