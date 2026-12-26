import * as THREE from 'three';
import type { Romp } from '../treinGeometrie';
import type { Front } from '../treinvorm';
import { kleur, type Bouwer, type Kleur } from '../vorm/bouwer';
import { pasBolling, type Bolling } from './neus';

const GLAS: Kleur = [0.008, 0.011, 0.014, 0.985];
const RUBBER = kleur('#0e1012');
const STAAL = kleur('#1a1c1f');
/** Halve breedte van de bak. */
const HALF = 1.42;
const HOEK = 0.2;
/** Boven is de ruit iets smaller. */
const TAPS = 0.1;
const [RIJEN, KOLOMMEN] = [22, 18];
const RAND = 0.035;

type Plek = readonly [opzij: number, hoogte: number];

/** Halve breedte van de ruit op deze hoogte, met ronde hoeken. */
function breedteOp({ ruit: [laag, hoog] }: Front, half: number, hoogte: number): number {
  const straal = Math.min(HOEK, (hoog - laag) / 2);
  const inHoek = Math.max(0, straal - Math.min(hoogte - laag, hoog - hoogte));
  return half * (1 - (TAPS * (hoogte - laag)) / (hoog - laag)) - straal + Math.sqrt(Math.max(0, straal ** 2 - inHoek ** 2));
}

/** Zet een plek op het glas om naar een punt in de trein, `voor` meter voor het glas. */
const opGlas = (romp: Romp, { diepte }: Bolling, achter: boolean) => ([opzij, hoogte]: Plek, voor = 0) => {
  const diep = diepte(opzij, hoogte) - voor;
  return [achter ? romp.lengte - diep : diep, hoogte, opzij] as const;
};

/** De ruit zelf, met de glansrichting van de echte bolling: zo loopt de weerspiegeling er zonder knik overheen. */
function bouwRuit(front: Front, half: number, { helling }: Bolling, punt: ReturnType<typeof opGlas>, achter: boolean) {
  const [posities, normalen, index]: [number[], number[], number[]] = [[], [], []];
  const [laag, hoog] = front.ruit;
  for (let r = 0; r <= RIJEN; r++) {
    // Dichter op elkaar bij onder- en bovenrand, waar de hoeken rond zijn.
    const hoogte = laag + ((hoog - laag) * (1 - Math.cos((Math.PI * r) / RIJEN))) / 2;
    const breed = breedteOp(front, half, hoogte);
    for (let k = 0; k <= KOLOMMEN; k++) {
      const opzij = breed * ((2 * k) / KOLOMMEN - 1);
      const [zij, op] = helling(opzij, hoogte);
      const lang = Math.hypot(1, zij, op);
      posities.push(...punt([opzij, hoogte]));
      normalen.push((achter ? 1 : -1) / lang, op / lang, zij / lang);
      if (r === RIJEN || k === KOLOMMEN) continue;
      const a = r * (KOLOMMEN + 1) + k;
      const [b, c, d] = [a + 1, a + KOLOMMEN + 1, a + KOLOMMEN + 2];
      index.push(...(achter ? [a, c, b, b, c, d] : [a, b, c, b, d, c]));
    }
  }
  const vorm = new THREE.BufferGeometry();
  vorm.setAttribute('position', new THREE.Float32BufferAttribute(posities, 3));
  vorm.setAttribute('normal', new THREE.Float32BufferAttribute(normalen, 3));
  vorm.setIndex(index);
  return vorm;
}

/** Omtrek van de ruit, rond. */
function omtrek(front: Front, half: number): Plek[] {
  const [laag, hoog] = front.ruit;
  const kant = Array.from({ length: RIJEN + 1 }, (_, r) => {
    const hoogte = laag + ((hoog - laag) * (1 - Math.cos((Math.PI * r) / RIJEN))) / 2;
    return [breedteOp(front, half, hoogte), hoogte] as const;
  });
  // Boven- en onderkant zijn lange rechte stukken; die knippen we op, want het glas is daar ook bol.
  const dwars = (hoogte: number, van: number) => Array.from({ length: 9 }, (_, i) => [van * (1 - (i + 1) / 5), hoogte] as const);
  const spiegel = [...kant].reverse().map(([opzij, hoogte]) => [-opzij, hoogte] as const);
  return [...kant, ...dwars(hoog, kant.at(-1)![0]), ...spiegel, ...dwars(laag, -kant[0]![0])];
}

/** Rubberen rand die van het glas naar de bak loopt. */
function bouwRand(uit: Bouwer, rand: Plek[], punt: ReturnType<typeof opGlas>, [laag, hoog]: Front['ruit']) {
  const midden = (laag + hoog) / 2;
  const groter = rand.map(([opzij, hoogte]): Plek => {
    const lang = Math.hypot(opzij, hoogte - midden);
    return [opzij * (1 + RAND / lang), hoogte + ((hoogte - midden) * RAND) / lang];
  });
  rand.forEach((plek, i) => {
    const n = (i + 1) % rand.length;
    uit.vlak(punt(plek, 0.008), punt(rand[n]!, 0.008), punt(groter[n]!, 0.004), punt(groter[i]!, 0.004), RUBBER);
    uit.vlak(punt(groter[i]!, 0.004), punt(groter[n]!, 0.004), punt(groter[n]!, -0.1), punt(groter[i]!, -0.1), RUBBER);
  });
}

/** Ruitenwisser in ruststand: een arm vanaf de onderrand, met een blad dat plat op het glas ligt. */
function bouwWisser(uit: Bouwer, half: number, punt: ReturnType<typeof opGlas>, [laag, hoog]: Front['ruit'], kant: number) {
  const hoogte = hoog - laag;
  const voet: Plek = [kant * half * 0.1, laag + 0.03];
  const top: Plek = [kant * half * 0.52, laag + hoogte * 0.34];
  uit.buis(punt(voet, 0.03), punt(top, 0.035), STAAL, 0.011);
  const blad = (deel: number): Plek => [kant * half * (0.2 + 0.62 * deel), laag + hoogte * (0.16 + 0.34 * deel)];
  for (let i = 0; i < 4; i++) uit.buis(punt(blad(i / 4), 0.014), punt(blad((i + 1) / 4), 0.014), RUBBER, 0.009);
}

/** Voorruit aan beide uiteinden: één gebogen donkere ruit met rubber en twee wissers. De wissers zie je alleen van dichtbij. */
export function bouwVoorruiten(glas: Bouwer, vast: Bouwer, klein: Bouwer, romp: Romp, front: Front) {
  const half = front.ruitBreedte * HALF;
  for (const achter of [false, true]) {
    const bolling = pasBolling(romp, front, half, achter);
    const punt = opGlas(romp, bolling, achter);
    glas.neemOver(bouwRuit(front, half, bolling, punt, achter), GLAS);
    bouwRand(vast, omtrek(front, half), punt, front.ruit);
    for (const kant of [-1, 1]) bouwWisser(klein, half, punt, front.ruit, kant);
  }
}
