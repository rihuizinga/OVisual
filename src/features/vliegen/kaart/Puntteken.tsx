import type { Kaartpunt } from './punten';

const VORM: Record<Kaartpunt['soort'], string> = {
  station: 'M7 4h10a2 2 0 0 1 2 2v9a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V6a2 2 0 0 1 2-2zM5 11h14M8.5 14.5h.01M15.5 14.5h.01M8 18l-2 3M16 18l2 3',
  plein: 'M4 20h16M12 20V9M12 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM7 20v-5M17 20v-5M5 15h4M15 15h4',
  gracht: 'M3 9h18M6 9v-3M18 9v-3M3 14c3 0 3 1.5 6 1.5s3-1.5 6-1.5 3 1.5 6 1.5M3 19c3 0 3 1.5 6 1.5s3-1.5 6-1.5 3 1.5 6 1.5',
  molen: 'M9 21l1.5-10h3L15 21zM12 9L5 2M12 9l7-7M12 9l-7 7M12 9l7 7M7 21h10',
  kerk: 'M12 2v6M10 4h4M12 8l-4 5v8h8v-8zM8 15l-4 2v4h4M16 15l4 2v4h-4M12 21v-4',
  gebouw: 'M5 21V5l7-2 7 2v16zM3 21h18M9 8h.01M15 8h.01M9 12h.01M15 12h.01M10 21v-4h4v4',
  vliegen: 'M3 13l18-9-6 17-3.5-7.5zM11.5 13.5L21 4',
};

/** Klein teken dat laat zien wat voor plek het is. */
export function Puntteken({ soort }: Pick<Kaartpunt, 'soort'>) {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d={VORM[soort]} /></svg>;
}
