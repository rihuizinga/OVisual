import { TRAMOVERSTEEK } from '../../navigatie';
import type { Navigatie, Plaats, Vloer, Vloersoort } from '../typen';
import type { Ruimte } from './ruimte';

/** Zo ver zoeken we naast wat je aantikte, in ringen; in de trein staat alles dicht op elkaar. */
const [TREIN_M, TREIN_STAP_M] = [2.5, 0.25];
const [VERST_M, STAP_M] = [3, 0.5];
const RICHTINGEN = Array.from({ length: 12 }, (_, i) => [Math.cos((i * Math.PI) / 6), Math.sin((i * Math.PI) / 6)] as const);
/** Je tikt op een leuning, een ruit of een bagagerek: de vloer ligt daar zoveel meter onder. */
const ONDER_M = [0, 0.4, 0.8, 1.2, 1.6, 2];
/** Zo breed moet de vloer rondom zijn om er te staan, en zo vlak. */
const [LIJF_M, VLAK_M, BUIK_M] = [0.2, 0.3, 1];
/** Genoeg om uit te kiezen; lukt geen ervan, dan is er echt niets. */
const [KEUZES_TREIN, KEUZES] = [6, 2];
const UITEEN_M = 0.5;
/** Tikte je op de vloer zelf, dan ligt die op een haar na even hoog. */
const VLOER_M = 0.1;
const TE_VOET: ReadonlySet<Vloersoort> = new Set<Vloersoort>(['perron', 'hal', 'gang', 'straat']);

const ver = (a: Plaats, b: Plaats) => Math.hypot(a.x - b.x, a.z - b.z);

function* ringen({ x, y, z }: Plaats, verst: number, stap: number): Generator<Plaats> {
  yield { x, y, z };
  for (let r = stap; r <= verst; r += stap) for (const [dx, dz] of RICHTINGEN) yield { x: x + dx * r, y, z: z + dz * r };
}

/** De vloer onder deze plek, als je er met beide voeten op past. */
function vloerOnder(navigatie: Navigatie, plek: Plaats): Plaats | null {
  for (const zak of ONDER_M) {
    const y = navigatie.vloerBij({ ...plek, y: plek.y - zak })?.hoogte(plek.x, plek.z);
    // Een vloer boven je vinger is het dek erboven.
    if (y === undefined || y > plek.y + VLOER_M) continue;
    const past = RICHTINGEN.every(([dx, dz]) => {
      const [x, z] = [plek.x + dx * LIJF_M, plek.z + dz * LIJF_M];
      const rand = navigatie.vloerBij({ x, y, z })?.hoogte(x, z);
      return rand !== undefined && Math.abs(rand - y) < VLAK_M;
    });
    if (past) return { x: plek.x, y, z: plek.z };
  }
  return null;
}

/** Vloer naast een stoel, wand of ruit in de trein, de dichtstbijzijnde eerst. */
export function plekkenInTrein(navigatie: Navigatie, geraakt: Plaats, { dicht }: Ruimte): Plaats[] {
  const uit: Plaats[] = [];
  for (const plek of ringen(geraakt, TREIN_M, TREIN_STAP_M)) {
    const vloer = uit.some((al) => ver(al, plek) < UITEEN_M) ? null : vloerOnder(navigatie, plek);
    // Vlak achter de wand ligt het perron: dat telt niet.
    if (vloer && !dicht(vloer.x, vloer.y + BUIK_M, vloer.z)) uit.push(vloer);
    if (uit.length === KEUZES_TREIN) break;
  }
  return uit;
}

const magHeen = ({ id, soort }: Vloer) => TE_VOET.has(soort) && !id.startsWith('rijbaan') && !id.startsWith(TRAMOVERSTEEK);

/** Kun je niet komen waar je tikte, dan misschien wel vlak ernaast, op een andere vloer. Nooit op de rijbaan of het spoor. */
export function plekkenOpAndereVloer(navigatie: Navigatie, geraakt: Plaats): Plaats[] {
  const gezien = new Set([navigatie.vloerBij(geraakt)?.id]);
  const uit: Plaats[] = [];
  for (const { x, y, z } of ringen(geraakt, VERST_M, STAP_M)) {
    const vloer = navigatie.vloerBij({ x, y, z });
    if (!vloer || gezien.has(vloer.id) || !magHeen(vloer)) continue;
    gezien.add(vloer.id);
    uit.push({ x, y: vloer.hoogte(x, z), z });
    if (uit.length === KEUZES) break;
  }
  return uit;
}
