import type { Zoekvraag } from '@/services/ov/types';
import { HalteInvoer } from './HalteInvoer';
import { TijdstipInvoer } from './TijdstipInvoer';
import { useZoekformulier } from './useZoekformulier';
import styles from './ZoekScherm.module.css';

interface Props {
  onZoek: (zoekvraag: Zoekvraag) => void;
}

export function ZoekScherm({ onZoek }: Props) {
  const { formulier, fouten, wijzig, wissel, zetOpNu, zoek } = useZoekformulier(onZoek);

  return (
    <form
      noValidate
      className={styles.formulier}
      aria-label="Reis zoeken"
      onSubmit={(event) => {
        event.preventDefault();
        zoek();
      }}
    >
      <div className={styles.traject}>
        <HalteInvoer label="Van" veld={formulier.van} fout={fouten.van} onWijzig={(van) => wijzig({ van })} />
        <HalteInvoer label="Naar" veld={formulier.naar} fout={fouten.naar} onWijzig={(naar) => wijzig({ naar })} />
        <button type="button" className={styles.wissel} onClick={wissel} aria-label="Van en naar omwisselen">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M8 4v16m0 0-4-4m4 4 4-4M16 20V4m0 0-4 4m4-4 4 4" />
          </svg>
        </button>
      </div>
      <TijdstipInvoer formulier={formulier} fout={fouten.tijdstip} onWijzig={wijzig} onNu={zetOpNu} />
      <button type="submit" className={styles.zoek}>Zoek reis</button>
    </form>
  );
}
