import { useMemo, useState } from 'react';
import type { Coordinaat } from '@/services/ov/types';
import { kaarttegels, TEGEL_PX } from './kaarttegels';
import styles from './Laadscherm.module.css';

/** Zo vaak vragen we een stuk kaart dat niet kwam nog een keer. */
const POGINGEN = 2;

/**
 * Een stilstaande kaart rond je bestemming. Alleen plaatjes: de telefoon is al druk met bouwen. De kaart komt in één keer in beeld als
 * alle stukken er zijn. Komt een stuk ook na nog een keer vragen niet, dan houdt dat de rest niet tegen.
 */
export function Landkaart({ midden: { lat, lng } }: { midden: Coordinaat }) {
  const [[breed, hoog]] = useState(() => [innerWidth, Math.max(innerHeight, screen.height)]);
  const tegels = useMemo(() => kaarttegels({ lat, lng }, breed!, hoog!), [lat, lng, breed, hoog]);
  const [gehad, setGehad] = useState<ReadonlySet<string>>(() => new Set());
  const [pogingen, setPogingen] = useState<Readonly<Record<string, number>>>({});
  const heb = (adres: string) => setGehad((eerst) => new Set(eerst).add(adres));
  const mis = (adres: string) =>
    ((pogingen[adres] ?? 0) + 1 < POGINGEN ? setPogingen((eerst) => ({ ...eerst, [adres]: (eerst[adres] ?? 0) + 1 })) : heb(adres));
  const compleet = tegels.every(({ adres }) => gehad.has(adres));
  return (
    <div className={styles.kaart} data-er={compleet || undefined} aria-hidden="true">
      <div className={styles.tegels}>
        {/* Een pixel groter, anders zie je naden tussen de stukken. */}
        {tegels.map(({ adres, links, boven }) => (
          <img
            key={`${adres} ${pogingen[adres] ?? 0}`}
            src={adres}
            alt=""
            width={TEGEL_PX + 1}
            height={TEGEL_PX + 1}
            ref={(beeld) => beeld?.style.setProperty('translate', `${links}px ${boven}px`)}
            onLoad={() => heb(adres)}
            onError={() => mis(adres)}
          />
        ))}
      </div>
    </div>
  );
}
