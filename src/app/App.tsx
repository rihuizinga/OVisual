import { Activity, lazy, Suspense } from 'react';
import { InstaphulpScherm } from '@/features/instaphulp';
import { ReisadviesScherm } from '@/features/reisadvies';
import { ReisdetailsScherm } from '@/features/reisdetails';
import { ZoekScherm } from '@/features/zoeken';
import type { Coordinaat, Etappe, Reis, Zoekvraag } from '@/services/ov/types';
import styles from './App.module.css';
import { useSchermen } from './useSchermen';

// De kaartbibliotheek is groot en pas nodig als iemand een kaart opent.
const LivekaartScherm = lazy(() => import('@/features/livekaart').then((m) => ({ default: m.LivekaartScherm })));
const PlattegrondScherm = lazy(() => import('@/features/plattegrond').then((m) => ({ default: m.PlattegrondScherm })));

type Scherm =
  | { soort: 'advies'; zoekvraag: Zoekvraag }
  | { soort: 'details'; zoekvraag: Zoekvraag; reis: Reis }
  | { soort: 'instaphulp'; etappe: Etappe; zonderTrappen: boolean }
  | { soort: 'livekaart'; trein?: string; midden?: Coordinaat | null }
  | { soort: 'plattegrond'; station: { id: string; naam: string }; sporen: string[] };

export function App() {
  const { stapel, open, terug } = useSchermen<Scherm>();

  return (
    <main className={styles.scherm}>
      <h1>OVisual</h1>
      {/* Activity bewaart de staat van onderliggende schermen, maar stopt hun verversing. */}
      <Activity mode={stapel.length > 0 ? 'hidden' : 'visible'}>
        <ZoekScherm onZoek={(zoekvraag) => open({ soort: 'advies', zoekvraag })} />
        <button type="button" className={styles.kaartknop} onClick={() => open({ soort: 'livekaart' })}>
          Livekaart bekijken
        </button>
      </Activity>
      <Suspense fallback={<p role="status">Laden…</p>}>
        {stapel.map((scherm, i) => (
          <Activity key={i} mode={i < stapel.length - 1 ? 'hidden' : 'visible'}>{toon(scherm)}</Activity>
        ))}
      </Suspense>
    </main>
  );

  function toon(scherm: Scherm) {
    switch (scherm.soort) {
      case 'advies': {
        const { zoekvraag } = scherm;
        return <ReisadviesScherm zoekvraag={zoekvraag} onTerug={terug} onKies={(reis) => open({ soort: 'details', zoekvraag, reis })} />;
      }
      case 'details': {
        const { zonderTrappen } = scherm.zoekvraag.opties;
        return (
          <ReisdetailsScherm
            reis={scherm.reis}
            zoekvraag={scherm.zoekvraag}
            onTerug={terug}
            onInstaphulp={(etappe) => open({ soort: 'instaphulp', etappe, zonderTrappen })}
            onVolg={({ ritnummer, vertrek }) => open({ soort: 'livekaart', trein: ritnummer ?? undefined, midden: vertrek.plek })}
            onPlattegrond={({ halteId, halte }, sporen) =>
              open({ soort: 'plattegrond', station: { id: halteId, naam: halte }, sporen })
            }
          />
        );
      }
      case 'instaphulp':
        return <InstaphulpScherm etappe={scherm.etappe} zonderTrappen={scherm.zonderTrappen} onTerug={terug} />;
      case 'livekaart':
        return <LivekaartScherm trein={scherm.trein} midden={scherm.midden} onTerug={terug} />;
      case 'plattegrond':
        return <PlattegrondScherm station={scherm.station} sporen={scherm.sporen} onTerug={terug} />;
    }
  }
}
