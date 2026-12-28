import { useMemo, useState } from 'react';
import type { Coordinaat } from '@/services/ov/types';
import { kaarttegels, TEGEL_PX } from './kaarttegels';
import styles from './Laadscherm.module.css';

/** Een stilstaande kaart rond je bestemming, die langzaam dichterbij komt. Alleen plaatjes: de telefoon is al druk met bouwen. */
export function Landkaart({ midden: { lat, lng } }: { midden: Coordinaat }) {
  const [[breed, hoog]] = useState(() => [innerWidth, Math.max(innerHeight, screen.height)]);
  const tegels = useMemo(() => kaarttegels({ lat, lng }, breed!, hoog!), [lat, lng, breed, hoog]);
  return (
    <div className={styles.kaart} aria-hidden="true">
      <div className={styles.tegels}>
        {/* Een pixel groter, anders zie je naden tussen de stukken. */}
        {tegels.map(({ adres, links, boven }) => (
          <img
            key={adres}
            src={adres}
            alt=""
            width={TEGEL_PX + 1}
            height={TEGEL_PX + 1}
            ref={(beeld) => beeld?.style.setProperty('translate', `${links}px ${boven}px`)}
            onLoad={({ currentTarget }) => void (currentTarget.dataset.er = '')}
          />
        ))}
      </div>
    </div>
  );
}
