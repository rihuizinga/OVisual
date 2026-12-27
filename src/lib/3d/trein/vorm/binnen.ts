import type { Dek, Dwarswand, Langswand, Omtrek, Trap, Treinplan } from '../plan/typen';
import type { Romp } from '../treinGeometrie';
import { kleur, type Bouwer } from './bouwer';
import { PANEEL, PLINT } from './huid';

const WAND = kleur('#dcdad2');
const PLAFOND = kleur('#e9e8e3');
export const VLOER = kleur('#56524c');
const GANGPAD = kleur('#6f6a62');
const BALG = kleur('#3b4047');
const VOUW = kleur('#6a6660');
const ONDERKANT = kleur('#1b1c1e');
const TREDE = kleur('#605f5b');
const TREDERAND = kleur('#e8c21c');
const RAND = kleur('#3c434b');
const LAMP = kleur('#ffefd8', 2.2);

/** Vloer en plafond, op maat van de bak. In het gangpad ligt een lichtere loper. */
function bouwDek(uit: Bouwer, omtrek: Omtrek, dek: Dek) {
  const { van, tot, vloer, plafond, soort, alleen } = dek;
  const stukken = Math.ceil((tot - van) / 1);
  const tint = soort === 'doorgang' ? BALG : VLOER;
  for (let i = 0; i < stukken; i++) {
    const [a, b] = [van + ((tot - van) * i) / stukken, van + ((tot - van) * (i + 1)) / stukken];
    const rand = (langs: number, hoogte: number, kant: number) =>
      Math.max(-omtrek.breedte(langs, hoogte), Math.min(omtrek.breedte(langs, hoogte), kant));
    const leg = (hoogte: number, links: number, rechts: number, kleurtje: typeof WAND, meet = hoogte) =>
      uit.vlak(
        [a, hoogte, rand(a, meet, links)], [b, hoogte, rand(b, meet, links)],
        [b, hoogte, rand(b, meet, rechts)], [a, hoogte, rand(a, meet, rechts)], kleurtje,
      );
    if (alleen !== 'plafond') {
      leg(vloer, dek.links, dek.rechts, tint, vloer + 0.05);
      if (soort === 'zit') leg(vloer + 0.004, -0.38, 0.38, GANGPAD);
    }
    if (alleen !== 'vloer') leg(plafond, dek.links, dek.rechts, soort === 'doorgang' ? BALG : PLAFOND);
  }
}

/** Doorlopende lichtlijnen in het plafond. */
export function bouwLampen(uit: Bouwer, plan: Treinplan) {
  for (const { van, tot, links, rechts, plafond, soort } of plan.dekken) {
    const midden = (links + rechts) / 2;
    const lijnen = rechts - links > 2 && soort === 'zit' ? [-0.62, 0.62] : [midden];
    for (const opzij of lijnen) {
      const [a, b, hoogte] = [opzij - 0.06, opzij + 0.06, plafond - 0.012];
      uit.vlak([van + 0.1, hoogte, a], [tot - 0.1, hoogte, a], [tot - 0.1, hoogte, b], [van + 0.1, hoogte, b], LAMP);
    }
  }
}

/** Wand dwars op de trein, die de ronding van de bak volgt. */
function bouwDwarswand(uit: Bouwer, omtrek: Omtrek, { langs, onder, boven, links, rechts, gat, zwevend }: Dwarswand) {
  const opVloer = !zwevend && boven - onder > 1.6;
  const knip = [onder, ...(opVloer ? [onder + 0.1, onder + 0.9] : []), ...(gat && gat.boven < boven ? [gat.boven] : []), boven];
  for (let k = 1; k < knip.length; k++) {
    const [laagste, hoogste] = [knip[k - 1]!, knip[k]!];
    const half = gat && laagste < gat.boven ? gat.half : 0;
    const tint = opVloer && k === 1 ? PLINT : opVloer && k === 2 ? PANEEL : WAND;
    const rijen = Math.ceil((hoogste - laagste) / 0.25);
    for (let r = 0; r < rijen; r++) {
      const [h0, h1] = [laagste + ((hoogste - laagste) * r) / rijen, laagste + ((hoogste - laagste) * (r + 1)) / rijen];
      // Iets door de bekleding heen, zodat er geen kier in de hoek zit.
      const [b0, b1] = [omtrek.breedte(langs, h0) + 0.02, omtrek.breedte(langs, h1) + 0.02];
      const stuk = (a0: number, a1: number, c0: number, c1: number) =>
        uit.vlak([langs, h0, a0], [langs, h0, c0], [langs, h1, c1], [langs, h1, a1], tint);
      const [binnenR, binnenL] = [Math.max(half, links), Math.min(-half, rechts)];
      if (rechts > half) stuk(binnenR, binnenR, Math.min(rechts, b0), Math.min(rechts, b1));
      if (links < -half) stuk(Math.max(links, -b0), Math.max(links, -b1), binnenL, binnenL);
    }
  }
}

/** Geeft een wand boven een trap dikte, een donkere stootrand en een gele streep: hier stoot je anders je hoofd. */
function bouwStootrand(uit: Bouwer, omtrek: Omtrek, { langs, onder, boven, links, rechts }: Dwarswand) {
  const buiten = Math.max(links, -omtrek.breedte(langs, onder + 0.1));
  const [midden, breed] = [(buiten + rechts) / 2, rechts - buiten];
  uit.doos([langs, onder + 0.05, midden], [0.12, breed, 0.12], RAND);
  for (const kant of [-1, 1]) uit.doos([langs + kant * 0.062, onder + 0.05, midden], [0.004, breed - 0.04, 0.035], TREDERAND);
  // Staande stijl aan de vrije kant, tot het plafond.
  uit.doos([langs, (onder + boven) / 2, rechts], [0.08, 0.05, boven - onder], RAND);
}

const bouwLangswand = (uit: Bouwer, { van, tot, opzij, onder, boven }: Langswand) =>
  uit.vlak([van, onder[0], opzij], [tot, onder[1], opzij], [tot, boven[1], opzij], [van, boven[0], opzij], WAND);

/** De doorgang tussen twee bakken: een harmonica van rubber, met de vouwen naar binnen. */
function bouwVouwbalg(uit: Bouwer, { van, tot, opzij, onder, boven }: Langswand) {
  const vouwen = 2 * Math.max(3, Math.round((tot - van) / 0.13));
  const punt = (i: number) => [van + ((tot - van) * i) / vouwen, opzij + (i % 2 ? Math.sign(opzij) * -0.04 : 0)] as const;
  for (let i = 0; i < vouwen; i++) {
    const [[a, za], [b, zb]] = [punt(i), punt(i + 1)];
    uit.vlak([a, onder[0], za], [b, onder[1], zb], [b, boven[1], zb], [a, boven[0], za], i % 2 ? BALG : VOUW);
  }
}

/** Zoveel steekt een trede achter de volgende, zodat je er nergens tussendoor kijkt. */
const OVERLAP_M = 0.03;

/** Treden met een gele rand, zoals op elk balkon van een dubbeldekker. */
export function bouwTrap(uit: Bouwer, omtrek: Omtrek, { begin, richting, links, rechts, lengte, van, naar }: Trap) {
  const aantal = Math.max(2, Math.round(Math.abs(naar - van) / 0.2));
  const diep = lengte / aantal;
  const omhoog = naar > van;
  const stap = Math.abs(naar - van) / aantal;
  const hoog = stap + OVERLAP_M;
  // Omlaag ligt de eerste trede al lager dan het balkon: het staande stuk ertussen hoort bij de balkonvloer.
  if (!omhoog) {
    const breed = Math.min(omtrek.breedte(begin, van - stap) - 0.02, 1.4);
    const [a, b] = [Math.max(links, -breed), Math.min(rechts, breed)];
    uit.doos([begin - richting * 0.02, van - 0.004 - hoog / 2, (a + b) / 2], [0.04, b - a, hoog], TREDE);
  }
  for (let i = 0; i < aantal; i++) {
    const top = van + ((naar - van) * (i + (omhoog ? 1 : 0.5))) / aantal - (omhoog ? 0.02 : 0);
    const x = begin + richting * diep * (i + 0.5);
    const breed = Math.min(omtrek.breedte(x, top - 0.2) - 0.05, 1.34);
    const [a, b] = [Math.max(links, -breed), Math.min(rechts, breed)];
    uit.doos([x, top - hoog / 2, (a + b) / 2], [diep, b - a, hoog], TREDE);
    const rand = begin + richting * diep * (omhoog ? i : i + 1);
    uit.doos([rand + richting * (omhoog ? 0.02 : -0.02), top + 0.002, (a + b) / 2], [0.045, b - a - 0.04, 0.012], TREDERAND);
  }
}

/** Bodem van de bak, zodat je er vanaf het perron niet onderdoor naar binnen kijkt. */
function bouwBodem(uit: Bouwer, romp: Romp) {
  const sneden = romp.sneden();
  for (let i = 1; i < sneden.length; i++) {
    const [a, b] = [sneden[i - 1]!, sneden[i]!];
    const [oa, ob] = [romp.ring(a)[0]!, romp.ring(b)[0]!];
    uit.vlak([a, oa.hoogte, -oa.opzij], [b, ob.hoogte, -ob.opzij], [b, ob.hoogte, ob.opzij], [a, oa.hoogte, oa.opzij], ONDERKANT);
  }
}

/** Alles wat je ook van veraf door de ramen ziet: vloeren, plafonds, wanden en trappen. */
export function bouwBinnen(uit: Bouwer, romp: Romp, omtrek: Omtrek, plan: Treinplan) {
  bouwBodem(uit, romp);
  plan.dekken.forEach((dek) => bouwDek(uit, omtrek, dek));
  plan.dwarswanden.filter(({ glas }) => !glas).forEach((wand) => {
    bouwDwarswand(uit, omtrek, wand);
    if (wand.zwevend) bouwStootrand(uit, omtrek, wand);
  });
  plan.langswanden.filter(({ glas }) => !glas).forEach((wand) => {
    const inBalg = plan.balgen.some((grens) => wand.van >= grens - 0.51 && wand.tot <= grens + 0.51);
    if (inBalg) bouwVouwbalg(uit, wand);
    else bouwLangswand(uit, wand);
  });
  plan.trappen.forEach((trap) => bouwTrap(uit, omtrek, trap));
}
