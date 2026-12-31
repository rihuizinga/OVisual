import { BIEB, type Kaartpunt } from './punten';

const KRUIS = 'M12 5v14M5 12h14';

const VORM: Record<Kaartpunt['soort'], string> = {
  station: 'M7 4h10a2 2 0 0 1 2 2v9a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V6a2 2 0 0 1 2-2zM5 11h14M8.5 14.5h.01M15.5 14.5h.01M8 18l-2 3M16 18l2 3',
  plein: 'M4 20h16M12 20V9M12 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM7 20v-5M17 20v-5M5 15h4M15 15h4',
  kerk: 'M12 2v6M10 4h4M12 8l-4 5v8h8v-8zM8 15l-4 2v4h4M16 15l4 2v4h-4M12 21v-4',
  gebouw: 'M5 21V5l7-2 7 2v16zM3 21h18M9 8h.01M15 8h.01M9 12h.01M15 12h.01M10 21v-4h4v4',
  adres: 'M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11zM12 10h.01',
  pakket: 'M4 8l8-4 8 4v9l-8 4-8-4zM4 8l8 4 8-4M12 12v9M8 6l8 4',
  brievenbus: 'M6 21V6a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v15zM9 8h6M4 21h16M9 13h6',
  container: 'M5 8h14l-1 13H6zM4 8h16M9 8V5h6v3M10 12v5M14 12v5',
  supermarkt: 'M3 4h3l2.5 11h9L20 7H7M10 20h.01M17 20h.01',
  winkel: 'M4 9l1.5-5h13L20 9M4 9v11h16V9M4 9h16M9 20v-6h6v6',
  eten: 'M7 3v7a2 2 0 0 0 2 2v9M5 3v5M9 3v5M11 3v5M17 21v-8M17 13c-2 0-2.5-2-2.5-5s1-5 2.5-5z',
  apotheek: KRUIS,
  zorg: KRUIS,
  geld: 'M4 21h16M5 10h14L12 4zM7 10v8M12 10v8M17 10v8',
  hotel: 'M3 20V6M3 16h18v4M21 16v-3a3 3 0 0 0-3-3h-8v6M6.5 11.5h.01',
  uitje: 'M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.5 6.6 19.5l1.2-6-4.5-4.2 6.1-.7z',
  sport: 'M4 9v6M7 7v10M17 7v10M20 9v6M7 12h10',
  school: 'M2 9l10-5 10 5-10 5zM6 11.5V17c3 2.5 9 2.5 12 0v-5.5',
  auto: 'M4 16v-4l2-5h12l2 5v4zM4 12h16M7 19v-3M17 19v-3',
  overheid: 'M4 21h16M5 10h14L12 4zM7 10v8M12 10v8M17 10v8',
};

/** Wat er bij een uitje te doen is, zie je meteen. */
const UITJE: Readonly<Record<string, string>> = {
  [BIEB.id]: 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  'DT:Rondvaart': 'M3 13h18l-3 6H6zM6 13V8h9l3 5M10 8v5M3 22c1.5-1 3-1 4.5 0s3 1 4.5 0 3-1 4.5 0 3 1 4.5 0',
  'DT:Stadstour met gids': 'M6 22V3M6 4h12l-3 4 3 4H6',
  'DT:Piano spelen': 'M3 5h18v14H3zM9 5v14M15 5v14M7.5 5v8h3V5M13.5 5v8h3V5',
  'DT:Draaiorgel': 'M9 18V5l11-2v13M9 18a3 3 0 1 1-3-3 3 3 0 0 1 3 3zM20 16a3 3 0 1 1-3-3 3 3 0 0 1 3 3z',
  'uitje:3D-straattekening': 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3M12 20h8',
  'DT:Terrassen Beestenmarkt': 'M12 3v18M3 11a9 8 0 0 1 18 0zM8 21h8',
};

export function pictogram(id: string, soort: Kaartpunt['soort']) {
  return UITJE[id] ?? VORM[soort];
}

/** Klein teken dat laat zien wat voor plek het is. */
export function Puntteken({ id, soort }: Pick<Kaartpunt, 'id' | 'soort'>) {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d={pictogram(id, soort)} /></svg>;
}
