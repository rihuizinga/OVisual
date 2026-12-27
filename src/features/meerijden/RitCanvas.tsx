import { useEffect, useRef, useState } from 'react';
import { useNu } from '@/lib/useNu';
import type { Etappe, Treinpositie, Weer } from '@/services/ov/types';
import { nieuweTijden } from '@/lib/3d/rit/dienstregeling';
import { maakRit3d, type Rit } from './maakRit3d';
import { UITZICHTEN, type Uitzicht } from './meekijken';
import styles from './MeerijdenScherm.module.css';
import { RitPaneel } from './RitPaneel';
import type { Ritmelding } from '@/lib/3d/rit/ritverloop';

interface Props {
  rit: Rit;
  positie: Treinpositie | null;
  /** Dezelfde etappe met nieuwere tijden. */
  vers: Etappe | null;
  weer: Weer | null;
}

export function RitCanvas({ rit, positie, vers, weer }: Props) {
  const houder = useRef<HTMLDivElement>(null);
  const beeld = useRef<ReturnType<typeof maakRit3d> | null>(null);
  const [uitzicht, setUitzicht] = useState<Uitzicht>('naast');
  const [melding, setMelding] = useState<Ritmelding | null>(null);
  const [geen3d, setGeen3d] = useState(false);
  const [poging, setPoging] = useState(0);

  useEffect(() => {
    const canvas = document.createElement('canvas');
    houder.current!.append(canvas);
    // De telefoon had de grafische kaart even nodig: vormen en beelden zijn weg, dus we bouwen de rit opnieuw.
    canvas.addEventListener('webglcontextrestored', () => canvas.isConnected && setPoging((keer) => keer + 1));
    try {
      beeld.current = maakRit3d(canvas, rit, setMelding);
    } catch {
      queueMicrotask(() => setGeen3d(true));
    }
    return () => {
      beeld.current?.opruimen();
      beeld.current = null;
      canvas.remove();
    };
  }, [rit, poging]);

  useEffect(() => {
    const langs = positie && rit.baan.meet(positie);
    if (positie === null || langs === null) return;
    beeld.current?.zetMeting({ langs, snelheid: (positie.snelheid ?? 0) / 3.6, moment: Date.now() });
  }, [positie, rit, poging]);

  useEffect(() => {
    const tijden = vers && nieuweTijden(rit.stopmomenten, vers);
    if (tijden) beeld.current?.zetTijden(tijden);
  }, [vers, rit, poging]);

  const nu = useNu(60_000);
  useEffect(() => beeld.current?.zetMoment(nu, weer), [nu, weer, rit, poging]);

  function kies(nieuw: Uitzicht) {
    setUitzicht(nieuw);
    beeld.current?.kijkNaar(nieuw);
  }

  if (geen3d) return <p>Je toestel kan geen 3D tonen. Volg de trein op de kaart.</p>;
  return (
    <div className={styles.kader}>
      <div ref={houder} className={styles.beeld} role="img" aria-label="Je trein onderweg in 3D" />
      {melding && <RitPaneel melding={melding} />}
      <div className={styles.knoppen} role="group" aria-label="Uitzicht">
        {(Object.keys(UITZICHTEN) as Uitzicht[]).map((soort) => (
          <button key={soort} type="button" aria-pressed={uitzicht === soort} onClick={() => kies(soort)}>{UITZICHTEN[soort]}</button>
        ))}
      </div>
    </div>
  );
}
