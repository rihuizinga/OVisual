import { klok, minutenTussen } from '@/lib/nederlandseTijd';
import type { Stift } from './penseel';
import { tekenPictogram, type Pictogram } from './pictogrammen';
import { tekenPijl, type Pijlrichting } from './tekenPijl';
import { BORDLETTER, tekenSpoorbord } from './tekenSpoorbord';
import { legeMelding, tekenWijzerplaat, type Schermregel } from './tekenVertrekscherm';
import { WEGWIJZERBLAUW } from './tekenWegwijzer';

/** Elk deel van het bord is even hoog; dit zijn de hoogte en de breedte per deel in beeldpunten. */
export const BORD_PX = { hoog: 384, klok: 384, treinen: 424, sporen: 296, zij: 384 } as const;
const [WIT, ZWART, ROOD] = ['#f2f4fa', '#14161a', '#ffb3ab'];
/** Een trein die langer dan een halve minuut weg is, hoeft er niet meer op. */
const WEG_MS = 30_000;

/** De eerstvolgende twee treinen aan dit perron. Null als de tijden niet bekend zijn. */
export function volgendeTreinen(regels: readonly Schermregel[] | null, sporen: readonly string[], nu: number): Schermregel[] | null {
  return regels?.filter(({ spoor, verwacht }) => sporen.includes(spoor) && Date.parse(verwacht) > nu - WEG_MS)
    .sort((a, b) => a.verwacht.localeCompare(b.verwacht)).slice(0, 2) ?? null;
}

function schrijf(stift: Stift, inhoud: string, [x, y]: [number, number], maat: number, breed: number, kleur = WIT) {
  stift.fillStyle = kleur;
  stift.font = `600 ${maat}px ${BORDLETTER}`;
  stift.fillText(inhoud, x, y, breed);
}

/** Blauw scherm met de eerstvolgende treinen van één perron. */
export function tekenRoltrapscherm(stift: Stift, sporen: readonly string[], regels: readonly Schermregel[] | null, nu: number) {
  const { treinen: breed, hoog } = BORD_PX;
  stift.fillStyle = '#101319';
  stift.fillRect(0, 0, breed, hoog);
  stift.fillStyle = '#17479b';
  stift.fillRect(10, 14, breed - 20, hoog - 28);
  stift.textBaseline = 'alphabetic';
  stift.textAlign = 'left';
  schrijf(stift, 'Vertrek', [26, 58], 36, 200);
  const treinen = volgendeTreinen(regels, sporen, nu);
  if (!treinen?.length) return schrijf(stift, legeMelding(treinen), [26, 210], 40, breed - 52);
  treinen.forEach(({ gepland, verwacht, spoor, bestemming, melding, treinsoort }, i) => {
    const y = 78 + i * 144;
    stift.fillStyle = i ? '#17479b' : '#1f5fbf';
    stift.fillRect(10, y, breed - 20, 140);
    schrijf(stift, klok(gepland), [26, y + 48], 46, 130);
    const later = minutenTussen(gepland, verwacht);
    if (later > 0) schrijf(stift, `+${later}`, [156, y + 46], 36, 80, ROOD);
    stift.fillStyle = WIT;
    stift.fillRect(breed - 82, y + 10, 58, 50);
    stift.textAlign = 'center';
    schrijf(stift, spoor, [breed - 53, y + 50], 42, 50, '#0b2f7a');
    stift.textAlign = 'left';
    schrijf(stift, bestemming, [26, y + 96], 44, breed - 52);
    schrijf(stift, melding ?? treinsoort, [26, y + 129], 28, breed - 52, melding ? ROOD : WIT);
  });
}

/** Stationsklok met wijzers in een grijs vlak. */
export function tekenBordklok(stift: Stift, nu: number) {
  const maat = BORD_PX.klok;
  tekenWijzerplaat(stift, maat, '#8d9092');
  const [uur, minuut] = klok(new Date(nu).toISOString()).split(':').map(Number) as [number, number];
  stift.strokeStyle = '#0d1a4a';
  for (const [deel, lengte, dikte] of [[((uur % 12) + minuut / 60) / 12, 0.26, 20], [minuut / 60, 0.38, 13]] as const) {
    const hoek = deel * Math.PI * 2;
    stift.lineWidth = dikte;
    stift.beginPath();
    stift.moveTo(maat / 2, maat / 2);
    stift.lineTo(maat * (0.5 + Math.sin(hoek) * lengte), maat * (0.5 - Math.cos(hoek) * lengte));
    stift.stroke();
  }
}

/** Witte strook met een pijl en een plaatje, zoals op alle borden bij de roltrappen; bij de lift staat de pijl onderaan. */
function strook(stift: Stift, x: number, pijl: Pijlrichting, beeld: Pictogram) {
  const [boven, onder] = [38, BORD_PX.hoog - 106];
  const omgekeerd = beeld === 'lift';
  stift.fillStyle = WIT;
  stift.fillRect(x, 22, 88, BORD_PX.hoog - 44);
  tekenPijl(stift, pijl, [x + 12, omgekeerd ? onder : boven, 64], ZWART);
  tekenPictogram(stift, beeld, [x + 10, omgekeerd ? boven : onder, 68], ZWART, WIT);
}

/** De twee sporen onder elkaar; de witte strook met de pijl zit aan de buitenkant van het bord. */
export function tekenSporendeel(stift: Stift, sporen: readonly string[], buiten: 'links' | 'rechts', beeld: Pictogram = 'trap') {
  const { sporen: breed, hoog } = BORD_PX;
  stift.fillStyle = WEGWIJZERBLAUW;
  stift.fillRect(0, 0, breed, hoog);
  const x = buiten === 'links' ? 118 : 14;
  sporen.forEach((spoor, i) => tekenSpoorbord(stift, spoor, [x, 22 + i * 176, 164]));
  strook(stift, buiten === 'links' ? 14 : breed - 102, 'omlaag', beeld);
}

export interface Zijbord {
  tekst: string;
  beeld: Pictogram;
  pijl: Pijlrichting;
  strook: 'links' | 'rechts';
  groen?: true;
}

/** Bijna vierkant blauw bord aan de andere kant van de paal: waar je heen gaat als je niet naar de trein wilt. */
export function tekenZijbord(stift: Stift, bord: Zijbord) {
  const maat = BORD_PX.zij;
  stift.fillStyle = WEGWIJZERBLAUW;
  stift.fillRect(0, 0, maat, maat);
  const links = bord.strook === 'links';
  strook(stift, links ? 14 : maat - 102, bord.pijl, bord.groen ? 'roltrap' : 'inchecken');
  const [x, breed] = [links ? 118 : 16, maat - 134];
  const kleur = bord.groen ? '#2fae4e' : WIT;
  const plek = links ? x : x + breed - 100;
  stift.fillStyle = kleur;
  stift.fillRect(plek, 40, 100, 100);
  tekenPictogram(stift, bord.beeld, [plek + 8, 48, 84], bord.groen ? WIT : WEGWIJZERBLAUW, kleur);
  stift.textBaseline = 'alphabetic';
  stift.textAlign = 'left';
  schrijf(stift, bord.tekst, [x, 226], 46, breed);
}
