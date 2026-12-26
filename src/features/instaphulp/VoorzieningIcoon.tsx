import type { Perronvoorziening } from '@/services/ov/types';

const PADEN: Record<Perronvoorziening['soort'] | 'toilet', string> = {
  trap: 'M3 20h5v-5h5v-5h5V5h3',
  roltrap: 'M3 19h5L18 7h3M7 14l8-10M12 4h3v3',
  lift: 'M4 3h16v18H4zM9 11l3-4 3 4M9 14l3 4 3-4',
  toilet: 'M7 4v7h9a5 5 0 0 1-5 6v4M7 4h3v7M8 21h6',
};

export function VoorzieningIcoon({ soort }: { soort: keyof typeof PADEN }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d={PADEN[soort]} />
    </svg>
  );
}
