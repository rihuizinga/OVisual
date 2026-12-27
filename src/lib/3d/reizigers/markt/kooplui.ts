import { maakGemengdToeval } from '@/lib/rekenen/toeval';
import { reiktAan } from '../../omgeving/bijzonder/markt/kramen/aanreiken';
import { isMarkt, isMarktdag, SOORTEN } from '../../omgeving/bijzonder/markt/kramen/maten';
import { kiesPlek, klantBij, type Verkoopplek } from '../../omgeving/bijzonder/markt/kramen/verkoopplekken';
import { maakKraamwerk } from '../../personage/beweging/markt/kraamwerk';
import { marktUiterlijk } from '../../personage/werkkleding';
import type { Plaats, Stand } from '../../wereld/typen';
import { bezoekVan, neemDienst, werkVerder, type Medewerker } from '../balie/dienst';
import type { Beeld } from '../beeld';
import type { Reiziger } from '../typen';

/** Zoveel verkopers van elke soort waar: samen hooguit acht in beeld. */
const PER_SOORT = 2;
/** Zo ver voor de verkoper sta je als klant: net voor de tafel. */
const VOOR_KRAAM_M = 1.75;
/** Zo lang duurt verschijnen of verdwijnen als je ernaar kijkt. */
const VLOEI_S = 0.5;
const KLOK_MS = 5000;
/** Sta je zo dicht bij de plek van de klant even stil, dan helpt de verkoper jou. */
const [AAN_TAFEL_M, STIL_S] = [0.9, 0.5];
const WIE = 7_501_000;

interface Opzet {
  /** Alle kramen rond dit station; leeg als er geen markt is. */
  kramen: readonly Verkoopplek[];
  /** Het eerste vrije nummer in de tekening. */
  vanaf: number;
  zicht: { ziet: (plek: Plaats) => boolean; teken: (plek: Plaats) => boolean };
  nu: () => number;
  /** Weinig beweging: zonder klant staat iedereen stil. */
  rustig: boolean;
}

/** Voor de kraam, recht tegenover waar de verkoper nu staat. */
const loketVan = ({ hoek }: Verkoopplek, { x, y, z }: Plaats): Stand => ({
  x: x + Math.sin(hoek) * VOOR_KRAAM_M, y, z: z - Math.cos(hoek) * VOOR_KRAAM_M, hoek: hoek + Math.PI,
});

/** Eén verkoper met zijn eigen soort waar. Die staat achter een kraam vlak bij jou, en wisselt alleen als je niet kijkt of vervagend. */
function maakKoopman(i: number, nr: number, kramen: readonly Verkoopplek[]) {
  const soort = SOORTEN[Math.floor(i / PER_SOORT)]!;
  const thuis = kramen.find((kraam) => kraam.soort === soort)!;
  const mens: Medewerker = neemDienst({
    nr, wie: WIE + i, dienst: 'markt', soort: `${soort}kraam`, plek: thuis, zit: false, loket: loketVan(thuis, thuis),
    uiterlijk: marktUiterlijk(maakGemengdToeval(71 + i), soort), werk: maakKraamwerk(thuis, i + 1),
  });
  const { r } = mens;
  r.aanwezig = false;
  let [plek, zichtbaar]: [Verkoopplek | null, number] = [null, 0];

  function verhuis(naar: Verkoopplek | null) {
    plek = naar;
    r.aanwezig = naar !== null;
    if (!naar) return;
    mens.werk = maakKraamwerk(naar, naar.nummer + 1);
    r.houding = mens.werk.volg(0);
  }

  return {
    r,
    plek: () => plek,
    /** `wil` is de kraam waar die nu hoort te staan; `ziet` zegt of jij daar kunt kijken. */
    ververs(sec: number, wil: Verkoopplek | null, ik: Plaats, ziet: (plek: Plaats) => boolean, rustig: boolean) {
      const gezien = [plek, wil].some((een) => een !== null && ziet(een));
      if (wil !== plek && (zichtbaar === 0 || !gezien)) {
        verhuis(wil);
        zichtbaar = gezien ? 0 : 1;
      }
      zichtbaar = Math.min(1, Math.max(0, zichtbaar + (wil === plek ? sec : -sec) / VLOEI_S));
      if (!plek) return;
      const klant = r.aandacht ? null : klantBij(plek, ik);
      werkVerder(mens, sec, { ...bezoekVan(r, null, null), ...(klant && { bezoek: klant }), geeft: reiktAan(plek.nummer) }, rustig);
      if (zichtbaar < 1) r.houding.zichtbaar = zichtbaar;
      else delete r.houding.zichtbaar;
      Object.assign(r.loper, { plek: { x: r.houding.x, y: r.houding.y, z: r.houding.z }, hoek: plek.hoek });
      r.balie!.loket = loketVan(plek, r.houding);
    },
  };
}

/** Sta je voor de tafel van deze verkoper? */
const isKlant = ({ aanwezig, balie, houding }: Reiziger, ik: Plaats) =>
  aanwezig && Math.hypot(balie!.loket.x - ik.x, balie!.loket.z - ik.z) < AAN_TAFEL_M && Math.abs(ik.y - houding.y) < 1;

/** De marktkooplui: hooguit acht, bij de kramen die je van voren ziet. Alleen als het markt is. */
export function maakKooplui({ kramen, vanaf, zicht, nu, rustig }: Opzet) {
  const aantal = kramen.length > 0 && isMarktdag(nu()) ? SOORTEN.length * PER_SOORT : 0;
  const mensen = Array.from({ length: aantal }, (_, i) => maakKoopman(i, vanaf + i, kramen));
  let [gekeken, open] = [-Infinity, false];
  let [helpt, stil, was]: [Reiziger | null, number, Plaats | null] = [null, 0, null];

  /** Welke verkoper jou nu helpt. Loop je, dan niemand. */
  function kijkWieHelpt(sec: number, ik: Plaats) {
    stil = was && Math.hypot(was.x - ik.x, was.z - ik.z) < 0.02 ? stil + sec : 0;
    was = { ...ik };
    helpt = stil > STIL_S && open ? mensen.find(({ r }) => isKlant(r, ik))?.r ?? null : null;
  }

  /** Wie er al staat, blijft liever staan; een tweede met dezelfde waar krijgt een andere kraam. */
  function verdeel(ik: Plaats): (Verkoopplek | null)[] {
    const bezet = new Set(mensen.map(({ plek }) => plek()));
    return mensen.map(({ plek, r }, i) => {
      if (r.aandacht || !open) return r.aandacht ? plek() : null;
      const vrij = kramen.filter((kraam) => kraam === plek() || !bezet.has(kraam));
      const kraam = kiesPlek(vrij, SOORTEN[Math.floor(i / PER_SOORT)]!, ik, plek());
      bezet.add(kraam);
      return kraam;
    });
  }

  return {
    alle: mensen.map(({ r }) => r),
    aanwezig: (): readonly Reiziger[] => mensen.map(({ r }) => r).filter((r) => r.aanwezig),
    /** Wie jou nu aan een kraam helpt. */
    helpt: () => helpt,
    ververs(sec: number, ik: Plaats, beeld: Beeld) {
      if (mensen.length === 0) return;
      const moment = nu();
      if (Math.abs(moment - gekeken) > KLOK_MS) [gekeken, open] = [moment, isMarkt(moment)];
      if (!open && mensen.every(({ r }) => !r.aanwezig)) return void (helpt = null);
      kijkWieHelpt(sec, ik);
      const wensen = verdeel(ik);
      mensen.forEach(({ r, ververs }, i) => {
        ververs(sec, wensen[i]!, ik, zicht.ziet, rustig);
        beeld.zet(r, sec, zicht.teken(r.houding));
      });
    },
  };
}

export type Kooplui = ReturnType<typeof maakKooplui>;
