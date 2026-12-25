import { klok } from '@/lib/nederlandseTijd';
import type { VoertuigPositie } from '@/services/ov/types';

export function voertuigNaam({ soort, nummer, vervoerder }: VoertuigPositie): string {
  if (soort === 'trein') return `Trein ${nummer}`;
  return `${soort === 'metro' ? 'Metro' : 'Bus of tram'}, lijn ${nummer}${vervoerder ? ` (${vervoerder})` : ''}`;
}

export function voertuigTekst(voertuig: VoertuigPositie): string {
  return [
    voertuigNaam(voertuig),
    voertuig.snelheid !== null && `${Math.round(voertuig.snelheid)} km/u`,
    voertuig.bijHalte !== null && (voertuig.bijHalte ? 'staat bij een halte' : 'onderweg'),
    `positie van ${klok(voertuig.bijgewerkt)}`,
  ]
    .filter(Boolean)
    .join(', ');
}
