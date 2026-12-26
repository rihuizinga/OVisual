import type { Boek, Laatje } from './typen.ts';

/** Zoveel codebestanden in één map is nog overzichtelijk. */
export const LAATJE_VOL = 15;

/** Elk onderdeel van OVisual heeft een laatje. Een bestand hoort bij de langste map die past. */
export const LAATJES: { naam: string; mappen: string[]; uitleg: string }[] = [
  { naam: 'Zoeken', mappen: ['src/features/zoeken'], uitleg: 'Van en naar kiezen' },
  { naam: 'Reisadvies', mappen: ['src/features/reisadvies'], uitleg: 'De lijst met reizen' },
  { naam: 'Reisdetails', mappen: ['src/features/reisdetails'], uitleg: 'Eén reis, stap voor stap' },
  { naam: 'Instaphulp', mappen: ['src/features/instaphulp'], uitleg: 'Waar je het best instapt' },
  { naam: 'Vliegen', mappen: ['src/features/vliegen'], uitleg: 'Rondvliegen boven Nederland' },
  { naam: 'Wijzer', mappen: ['src/features/wijzer'], uitleg: 'De pijl in het camerabeeld' },
  { naam: 'Livekaart', mappen: ['src/features/livekaart'], uitleg: 'Je trein op de kaart' },
  { naam: 'Plattegrond', mappen: ['src/features/plattegrond'], uitleg: 'Het station van boven' },
  { naam: '3D-station', mappen: ['src/features/station3d'], uitleg: 'Het scherm met het station in 3D' },
  { naam: 'Meerijden', mappen: ['src/features/meerijden'], uitleg: 'Meerijden met je trein' },
  { naam: 'Wereld', mappen: ['src/features/wereld', 'src/lib/3d/wereld'], uitleg: 'De doorlopende wereld' },
  { naam: 'Navigatie', mappen: ['src/lib/3d/navigatie'], uitleg: 'Waar je kunt lopen' },
  { naam: 'Personage', mappen: ['src/features/personage', 'src/lib/3d/personage'], uitleg: 'Jouw eigen figuur' },
  { naam: 'Reizigers', mappen: ['src/lib/3d/mensen'], uitleg: 'De andere mensen op het station' },
  { naam: 'Gesprekken', mappen: ['src/lib/gesprek', 'src/gesprekken'], uitleg: 'Wat reizigers zeggen' },
  { naam: 'Geluid', mappen: ['src/lib/3d/geluid'], uitleg: 'Wat je hoort' },
  { naam: 'Treinen', mappen: ['src/lib/3d/trein'], uitleg: 'Treinen van buiten en van binnen' },
  { naam: 'Spoor', mappen: ['src/lib/3d/spoor'], uitleg: 'Rails en spoorbed' },
  { naam: 'Stations', mappen: ['src/lib/3d/station'], uitleg: 'Perrons, trappen en hallen' },
  { naam: 'Borden', mappen: ['src/lib/3d/borden'], uitleg: 'Spoorborden en vertrekborden' },
  { naam: 'Omgeving', mappen: ['src/lib/3d/omgeving'], uitleg: 'Gebouwen, grond en lucht' },
  { naam: 'Winkels', mappen: ['src/lib/3d/winkel', 'src/lib/winkel'], uitleg: 'Iets pakken en afrekenen' },
  { naam: 'Fietsen', mappen: ['src/lib/3d/fiets'], uitleg: 'De stalling en rondfietsen' },
  { naam: 'Licht', mappen: ['src/lib/3d/licht'], uitleg: 'Zon, lampen en sfeer' },
  { naam: 'Lopen', mappen: ['src/lib/3d/lopen'], uitleg: 'Rondlopen in 3D' },
  { naam: 'Schermen', mappen: ['src/app', 'src/styles', 'src/main.tsx'], uitleg: 'De indeling van de app' },
  { naam: 'Onderdelen', mappen: ['src/components'], uitleg: 'Knoppen, borden en meldingen' },
  { naam: 'Hulpjes', mappen: ['src/lib'], uitleg: 'Kleine hulpfuncties' },
  { naam: 'OV-data', mappen: ['src/services'], uitleg: 'Waar de reisgegevens binnenkomen' },
  { naam: 'Server', mappen: ['server'], uitleg: 'Haalt gegevens op en bewaart sleutels' },
  { naam: 'Huiskamer', mappen: ['scripts/kamer'], uitleg: 'Deze kamer zelf' },
  { naam: 'Gereedschap', mappen: ['scripts', 'src/proef'], uitleg: 'Losse hulpprogramma’s en proeven' },
];

/** In welk laatje een bestand hoort; `undefined` als het nergens bij past. */
export function laatjeVan(pad: string): string | undefined {
  let beste: { naam: string; lengte: number } | undefined;
  for (const { naam, mappen } of LAATJES) {
    for (const map of mappen) {
      if ((pad === map || pad.startsWith(`${map}/`)) && map.length > (beste?.lengte ?? 0)) beste = { naam, lengte: map.length };
    }
  }
  return beste?.naam;
}

const mapVan = (pad: string) => pad.slice(0, pad.lastIndexOf('/'));

/** Telt de volste map; netjes gesorteerde submappen maken een laatje dus niet voller. */
export function volsteMap(boeken: Boek[]): { map: string; aantal: number } {
  const perMap = new Map<string, number>();
  for (const { pad, soort } of boeken) {
    if (soort === 'code') perMap.set(mapVan(pad), (perMap.get(mapVan(pad)) ?? 0) + 1);
  }
  return [...perMap].reduce((max, [map, aantal]) => (aantal > max.aantal ? { map, aantal } : max), { map: '', aantal: 0 });
}

export function verdeel(boeken: Boek[]): Laatje[] {
  const perLaatje = Map.groupBy(boeken, ({ pad }) => laatjeVan(pad));
  return LAATJES.map(({ naam, uitleg }) => {
    const inhoud = perLaatje.get(naam) ?? [];
    return { naam, uitleg, boeken: inhoud, volste: volsteMap(inhoud).aantal };
  });
}
