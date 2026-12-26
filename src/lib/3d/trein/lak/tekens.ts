import type { Pixels, Rechthoek } from '../plan/lees';
import { hoofdkleuren, type Rgb } from './kleurvlakken';

export type Tekensoort = 'een' | 'twee' | 'logo' | 'nietroken' | 'fiets' | 'rolstoel';

/** Iets wat op de lak geplakt zit: midden en hoogte in punten van de tekening. */
export interface Teken {
  soort: Tekensoort;
  x: number;
  y: number;
  hoog: number;
  tint: Rgb;
}

export interface Gevonden {
  tekens: Teken[];
  /** Punten van de tekening die van een teken zijn; daar vult de lak de omgeving op. */
  weg: Set<number>;
}

interface Vlek extends Rechthoek {
  punten: number[];
}

/** Een witte streep langs de trein is geen cijfer; een cijfer dat eraan vastzit wel. */
const STREEP = 12;

/** Groepjes punten die elkaar raken, ook schuin. */
function groepeer(kaart: Uint8Array, width: number): Vlek[] {
  const uit: Vlek[] = [];
  for (let begin = 0; begin < kaart.length; begin++) {
    if (!kaart[begin]) continue;
    kaart[begin] = 0;
    const vlek: Vlek = { x0: width, x1: 0, y0: Infinity, y1: 0, punten: [begin] };
    for (let i = 0; i < vlek.punten.length; i++) {
      const plek = vlek.punten[i]!;
      const [x, y] = [plek % width, Math.floor(plek / width)];
      [vlek.x0, vlek.x1] = [Math.min(vlek.x0, x), Math.max(vlek.x1, x + 1)];
      [vlek.y0, vlek.y1] = [Math.min(vlek.y0, y), Math.max(vlek.y1, y + 1)];
      for (const buur of [-width, 0, width].flatMap((rij) => [plek + rij - 1, plek + rij, plek + rij + 1])) {
        if (!kaart[buur]) continue;
        kaart[buur] = 0;
        vlek.punten.push(buur);
      }
    }
    uit.push(vlek);
  }
  return uit;
}

const breedte = ({ x0, x1 }: Rechthoek) => x1 - x0;
const hoogte = ({ y0, y1 }: Rechthoek) => y1 - y0;

function gemiddelde({ data }: Pixels, punten: number[]): Rgb {
  const som = [0, 1, 2].map((k) => punten.reduce((totaal, plek) => totaal + data[plek * 4 + k]!, 0) / punten.length);
  return [som[0]!, som[1]!, som[2]!];
}

/** Kaart van punten die aan een voorwaarde voldoen, zonder lange strepen. */
function kaartVan({ width, height, data }: Pixels, past: (r: number, g: number, b: number) => boolean): Uint8Array {
  const kaart = new Uint8Array(width * height);
  for (let i = 0; i < kaart.length; i++) kaart[i] = Number(past(data[i * 4]!, data[i * 4 + 1]!, data[i * 4 + 2]!));
  for (let begin = 0; begin < kaart.length;) {
    let eind = begin;
    while (eind < kaart.length && kaart[eind] && (eind === begin || eind % width !== 0)) eind++;
    if (eind - begin > STREEP * 2) kaart.fill(0, begin, eind);
    begin = Math.max(eind, begin + 1);
  }
  return kaart;
}

/** Cijfers van de klas, en kleine cijfers die bij een rookverbod naast de deur staan. */
function vindCijfers(tekening: Pixels, verboden: Vlek[], deuren: readonly Rechthoek[]): [Vlek, Tekensoort][] {
  const { width, height, data } = tekening;
  // Een cijfer heeft een lichtblauwe vage rand; het lichte vierkant om een rookverbod hoort er niet bij.
  const wit = kaartVan(tekening, (r, g, b) => Math.min(r, g, b) > 195 || (b > 195 && b > r + 20 && g > 160));
  for (const { x0, x1, y0, y1 } of verboden) {
    for (let y = y0 - 2; y < y1 + 2; y++) {
      for (let x = x0 - 2; x < x1 + 2; x++) {
        const ernaast = x >= x0 - 1 && x <= x1 && y >= y0 - 1 && y <= y1;
        if (ernaast || data[(y * width + x) * 4]! < 195) wit[y * width + x] = 0;
      }
    }
  }
  // Op een deur staan geen cijfers, wel knoppen en witte ruitjes.
  for (const { x0, x1, y0, y1 } of deuren) for (let y = y0; y < y1; y++) wit.fill(0, y * width + x0, y * width + x1);
  // Knip strepen los van het cijfer dat eraan vastzit.
  for (let y = 0; y < height; y++) {
    for (let x = 0, begin = 0; x <= width; x++) {
      if (x < width && wit[y * width + x]) continue;
      if (x - begin > STREEP) wit.fill(0, y * width + begin, y * width + x);
      begin = x + 1;
    }
  }
  return groepeer(wit, width).flatMap((vlek): [Vlek, Tekensoort][] => {
    const [breed, hoog] = [breedte(vlek), hoogte(vlek)];
    // Een 1 heeft een kolom die van boven tot onder doorloopt, een 2 niet.
    const kolommen = Array.from({ length: breed }, (_, x) => vlek.punten.filter((plek) => plek % width === vlek.x0 + x).length);
    if (breed > 1 && breed < 9 && hoog > 4 && hoog < 12 && hoog >= 1.2 * breed) {
      return [[vlek, Math.max(...kolommen) >= hoog - 0.5 ? 'een' : 'twee']];
    }
    const naast = verboden.some((een) => Math.abs(een.x0 + een.x1 - vlek.x0 - vlek.x1) < 4 && Math.abs(een.y0 - vlek.y0) < 7);
    return naast && hoog > 2 && hoog < 6 && breed > 1 && breed < 5 ? [[vlek, 'twee']] : [];
  });
}

/** Plaatjes onder de ruit van een deur: alles wat daar afwijkt van de kleur van het blad. */
function vindDeurplaatjes(tekening: Pixels, bladen: readonly Rechthoek[]): [Vlek, Tekensoort][] {
  const { width, data } = tekening;
  return bladen.flatMap(({ x0, x1, y0, y1 }): [Vlek, Tekensoort][] => {
    const midden = ((y0 + 1) * width + Math.floor((x0 + x1) / 2)) * 4;
    const kaart = new Uint8Array(data.length / 4);
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const i = (y * width + x) * 4;
        kaart[y * width + x] = Number([0, 1, 2].some((k) => Math.abs(data[i + k]! - data[midden + k]!) > 24));
      }
    }
    return groepeer(kaart, width).flatMap((vlek): [Vlek, Tekensoort][] => {
      const [breed, hoog] = [breedte(vlek), hoogte(vlek)];
      if (hoog < 5 || hoog > 9 || breed < 4 || breed > 13 || vlek.punten.length < 12) return [];
      return [[vlek, breed > 8 ? 'fiets' : 'rolstoel']];
    });
  });
}

/** Is dit een van de grote kleuren van de trein? */
export function maakLakkeuring(tekening: Pixels): (plek: number) => boolean {
  const kleuren = hoofdkleuren(tekening).slice(0, 5);
  return (plek) => kleuren.some((kleur) => kleur.every((deel, k) => Math.abs(deel - tekening.data[plek * 4 + k]!) < 20));
}

/** Zoekt logo, klassecijfers en plaatjes in de tekening. `bladen` zijn de stukken deur onder de ruit. */
export function vindTekens(tekening: Pixels, bladen: readonly Rechthoek[], deuren: readonly Rechthoek[] = []): Gevonden {
  const { width } = tekening;
  const rood = groepeer(kaartVan(tekening, (r, g, b) => r > 130 && g < 60 && b < 60), width)
    .filter((vlek) => breedte(vlek) < 7 && hoogte(vlek) < 7 && vlek.punten.length > 1
      && vlek.punten.length < 0.7 * breedte(vlek) * hoogte(vlek));
  const blauw = groepeer(kaartVan(tekening, (r, _, b) => b > r + 60 && r < 110), width).filter((vlek) => {
    const [breed, hoog] = [breedte(vlek), hoogte(vlek)];
    // Het logo heeft links en rechts een punt, halverwege de hoogte.
    const spits = vlek.punten.every((plek) => {
      const [x, y] = [plek % width, Math.floor(plek / width)];
      return (x > vlek.x0 && x < vlek.x1 - 1) || Math.abs(y + 0.5 - (vlek.y0 + vlek.y1) / 2) < hoog / 4;
    });
    return spits && breed > 11 && breed < 34 && breed > 1.6 * hoog && hoog > 4 && hoog < 14 && vlek.punten.length < 0.75 * breed * hoog;
  });
  // Rond het rode streepje van een rookverbod hoort nog een licht vierkant.
  const isLak = maakLakkeuring(tekening);
  const ruim = ({ x0, x1, y0, y1, punten }: Vlek, om: number) => {
    const uit = [...punten];
    for (let y = y0 - om; y < y1 + om; y++) for (let x = x0 - om; x < x1 + om; x++) if (!isLak(y * width + x)) uit.push(y * width + x);
    return uit;
  };
  const alle: [Vlek, Tekensoort][] = [
    ...rood.map((vlek): [Vlek, Tekensoort] => [vlek, 'nietroken']), ...blauw.map((vlek): [Vlek, Tekensoort] => [vlek, 'logo']),
    ...vindCijfers(tekening, rood, deuren), ...vindDeurplaatjes(tekening, bladen),
  ];
  return {
    weg: new Set(alle.flatMap(([vlek, soort]) => ruim(vlek, soort === 'nietroken' ? 2 : 1))),
    tekens: alle.map(([vlek, soort]) => ({
      soort, x: (vlek.x0 + vlek.x1) / 2, y: (vlek.y0 + vlek.y1) / 2, tint: gemiddelde(tekening, vlek.punten),
      hoog: soort === 'nietroken' ? hoogte(vlek) + 1.5 : hoogte(vlek),
    })),
  };
}
