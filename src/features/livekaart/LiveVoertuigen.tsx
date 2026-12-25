import { useCallback, useEffect, useRef, useState } from 'react';
import { useLeafletKaart } from '@/components/kaart/kaartContext';
import { klok } from '@/lib/nederlandseTijd';
import { useOphalen } from '@/lib/useOphalen';
import { ovService } from '@/services/ov/ovService';
import type { VoertuigPositie } from '@/services/ov/types';
import styles from './LivekaartScherm.module.css';
import { useZichtbaarGebied } from './useZichtbaarGebied';
import { VoertuigLaag } from './VoertuigLaag';

const VERVERS_MS = 10_000;
const NEDERLAND = { zuid: 50.7, west: 3.2, noord: 53.7, oost: 7.3 };

const isGevolgd = (nummer?: string) => (voertuig: VoertuigPositie) =>
  voertuig.soort === 'trein' && voertuig.nummer === nummer;

/** Haalt voertuigen in beeld op en springt één keer naar de gevolgde trein. */
export function LiveVoertuigen({ gevolgd }: { gevolgd?: string }) {
  const kaart = useLeafletKaart();
  const gebied = useZichtbaarGebied(kaart);
  const [gevonden, setGevonden] = useState(!gevolgd);
  const gesprongen = useRef(false);

  const haal = useCallback(
    async (signal: AbortSignal) => {
      // Tot de gevolgde trein gevonden is, zoeken we in heel Nederland.
      const voertuigen = await ovService.voertuigen(gevonden ? gebied : NEDERLAND, signal);
      return { voertuigen, om: new Date().toISOString() };
    },
    [gebied, gevonden],
  );
  const { data, fout } = useOphalen(haal, VERVERS_MS);
  const [getoond, setGetoond] = useState(data);
  if (data && data !== getoond) setGetoond(data);
  const trein = getoond?.voertuigen.find(isGevolgd(gevolgd));

  useEffect(() => {
    if (!trein || gesprongen.current) return;
    gesprongen.current = true;
    kaart.setView(trein, 13);
  }, [kaart, trein]);
  if (trein && !gevonden) setGevonden(true);

  return (
    <>
      <VoertuigLaag voertuigen={getoond?.voertuigen ?? []} gevolgd={gevolgd} />
      <p className={styles.stand} role="status">
        {!getoond && !fout && 'Posities ophalen…'}
        {fout && 'Posities ophalen lukt nu niet.'}
        {getoond && !fout && gevolgd && !trein && !gevonden && `Trein ${gevolgd} is nu niet te zien. `}
        {getoond && !fout && `Bijgewerkt ${klok(getoond.om)}`}
      </p>
    </>
  );
}
