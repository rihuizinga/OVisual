import type { Aanwijzing } from '@/lib/rondleiding';

const VORM: Record<Aanwijzing['soort'], string> = {
  rechtdoor: 'M12 20V5M6 11l6-6 6 6',
  links: 'M18 20v-7a4 4 0 0 0-4-4H5M10 4L5 9l5 5',
  rechts: 'M6 20v-7a4 4 0 0 1 4-4h9M14 4l5 5-5 5',
  om: 'M18 20v-9a5 5 0 0 0-10 0v6M3.5 12.5L8 17l4.5-4.5',
  bijna: 'M12 21s-6-5.500-6-10.500a6 6 0 0 1 12 0C18 15.500 12 21 12 21zM12 10.500v0',
};

/** De pijl bij een aanwijzing. */
export function Richtingteken({ soort = 'rechtdoor' }: { soort?: Aanwijzing['soort'] }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d={VORM[soort]} /></svg>;
}
