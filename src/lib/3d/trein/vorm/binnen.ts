import type { Dek, Dwarswand, Langswand, Omtrek, Toilet, Trap, Treinplan } from '../plan/typen';
import type { Romp } from '../treinGeometrie';
import { kleur, type Bouwer } from './bouwer';
import { PANEEL, PLINT } from './huid';

const WAND = kleur('#dcdad2');
const PLAFOND = kleur('#e9e8e3');
export const VLOER = kleur('#53534f');
const GANGPAD = kleur('#6b6a64');
const BALG = kleur('#3b4047');
const ONDERKANT = kleur('#1b1c1e');
const TREDE = kleur('#605f5b');
const TREDERAND = kleur('#e8c21c');
const DEURKLEUR = kleur('#b9bec4');
const RAND = kleur('#3c434b');
const BLAUW = kleur('#12358f');
const LAMP = kleur('#fff3dd', 2.2);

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

const bouwLangswand = (uit: Bouwer, { van, tot, opzij, onder, boven }: Langswand, tint = WAND) =>
  uit.vlak([van, onder[0], opzij], [tot, onder[1], opzij], [tot, boven[1], opzij], [van, boven[0], opzij], tint);

/** Treden met een gele rand, zoals op elk balkon van een dubbeldekker. */
function bouwTrap(uit: Bouwer, omtrek: Omtrek, { begin, richting, links, rechts, lengte, van, naar }: Trap) {
  const aantal = Math.max(2, Math.round(Math.abs(naar - van) / 0.2));
  const diep = lengte / aantal;
  const omhoog = naar > van;
  for (let i = 0; i < aantal; i++) {
    const top = van + ((naar - van) * (i + (omhoog ? 1 : 0.5))) / aantal - (omhoog ? 0.02 : 0);
    const x = begin + richting * diep * (i + 0.5);
    const breed = Math.min(omtrek.breedte(x, top - 0.2) - 0.05, 1.34);
    const [a, b] = [Math.max(links, -breed), Math.min(rechts, breed)];
    const hoog = omhoog ? 0.24 : 0.2;
    uit.doos([x, top - hoog / 2, (a + b) / 2], [diep, b - a, hoog], TREDE);
    const rand = begin + richting * diep * (omhoog ? i : i + 1);
    uit.doos([rand + richting * (omhoog ? 0.02 : -0.02), top + 0.002, (a + b) / 2], [0.045, b - a - 0.04, 0.012], TREDERAND);
  }
}

function bouwToilet(uit: Bouwer, omtrek: Omtrek, { van, tot, kant, vloer, boven }: Toilet) {
  const opzij = kant * 0.44;
  bouwLangswand(uit, { van, tot, opzij, onder: [vloer, vloer], boven: [boven, boven] });
  for (const langs of [van, tot]) {
    bouwDwarswand(uit, omtrek, { langs, onder: vloer, boven, links: kant > 0 ? 0.44 : -1.4, rechts: kant > 0 ? 1.4 : -0.44 });
  }
  const midden = (van + tot) / 2;
  const voor = opzij - kant * 0.012;
  uit.doos([midden, vloer + 1.02, voor], [Math.min(0.86, tot - van - 0.16), 0.02, 2.02], DEURKLEUR);
  uit.doos([midden, vloer + 1.6, voor - kant * 0.012], [0.2, 0.01, 0.2], BLAUW);
  // Wit poppetje op het bordje, en de deurkruk.
  uit.doos([midden, vloer + 1.655, voor - kant * 0.02], [0.03, 0.006, 0.03], PLAFOND);
  uit.doos([midden, vloer + 1.585, voor - kant * 0.02], [0.05, 0.006, 0.09], PLAFOND);
  uit.doos([midden + 0.3, vloer + 1, voor - kant * 0.03], [0.12, 0.03, 0.03], BALG);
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

/** Alles wat je ook van veraf door de ramen ziet: vloeren, plafonds, wanden, trappen en toilet. */
export function bouwBinnen(uit: Bouwer, romp: Romp, omtrek: Omtrek, plan: Treinplan) {
  bouwBodem(uit, romp);
  plan.dekken.forEach((dek) => bouwDek(uit, omtrek, dek));
  plan.dwarswanden.filter(({ glas }) => !glas).forEach((wand) => {
    bouwDwarswand(uit, omtrek, wand);
    if (wand.zwevend) bouwStootrand(uit, omtrek, wand);
  });
  plan.langswanden.filter(({ glas }) => !glas).forEach((wand) => {
    const inBalg = plan.balgen.some((grens) => wand.van >= grens - 0.51 && wand.tot <= grens + 0.51);
    bouwLangswand(uit, wand, inBalg ? BALG : WAND);
  });
  plan.trappen.forEach((trap) => bouwTrap(uit, omtrek, trap));
  plan.toiletten.forEach((wc) => bouwToilet(uit, omtrek, wc));
}
