import { Activity, lazy, Suspense } from 'react';
import { InstaphulpScherm } from '@/features/instaphulp';
import { ReisadviesScherm } from '@/features/reisadvies';
import { ReisdetailsScherm } from '@/features/reisdetails';
import { ZoekScherm } from '@/features/zoeken';
import type { Overstap } from '@/services/ov/useLooproute';
import type { Etappe, Reis, Zoekvraag } from '@/services/ov/types';
import styles from './App.module.css';
import { overstapTussen, treinIn3d, type TreinInStation } from './treinIn3d';
import { useSchermen } from './useSchermen';

// De kaartbibliotheek is groot en pas nodig als iemand een kaart opent.
const LivekaartScherm = lazy(() => import('@/features/livekaart').then((m) => ({ default: m.LivekaartScherm })));
const Station3dScherm = lazy(() => import('@/features/station3d').then((m) => ({ default: m.Station3dScherm })));
const PlattegrondScherm = lazy(() => import('@/features/plattegrond').then((m) => ({ default: m.PlattegrondScherm })));

type Scherm =
  | { soort: 'advies'; zoekvraag: Zoekvraag }
  | { soort: 'details'; zoekvraag: Zoekvraag; reis: Reis }
  | { soort: 'instaphulp'; etappe: Etappe; zonderTrappen: boolean }
  | { soort: 'livekaart'; etappes: Etappe[]; gevolgd: Etappe }
  | { soort: 'plattegrond'; station: { id: string; naam: string }; sporen: string[]; overstap: Overstap | null }
  | { soort: 'station3d'; station: { id: string; naam: string }; trein: TreinInStation | null; overstap: Overstap | null };

export function App() {
  const { stapel, open, terug } = useSchermen<Scherm>();

  return (
    <main className={styles.scherm}>
      <h1>OVisual</h1>
      {/* Activity bewaart de staat van onderliggende schermen, maar stopt hun verversing. */}
      <Activity mode={stapel.length > 0 ? 'hidden' : 'visible'}>
        <ZoekScherm onZoek={(zoekvraag) => open({ soort: 'advies', zoekvraag })} />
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
            onVolg={(gevolgd, etappes) => open({ soort: 'livekaart', etappes, gevolgd })}
            on3d={(etappe, vorige) =>
              open({ soort: 'station3d', ...treinIn3d(etappe), overstap: overstapTussen(vorige?.aankomst, etappe.vertrek, zonderTrappen) })
            }
            onPlattegrond={(stop, vorige) =>
              open({
                soort: 'plattegrond',
                station: { id: stop.halteId, naam: stop.halte },
                sporen: [vorige?.spoor, stop.spoor].filter((spoor) => typeof spoor === 'string'),
                overstap: overstapTussen(vorige, stop, zonderTrappen),
              })
            }
          />
        );
      }
      case 'instaphulp':
        return <InstaphulpScherm etappe={scherm.etappe} zonderTrappen={scherm.zonderTrappen} onTerug={terug} />;
      case 'livekaart':
        return <LivekaartScherm etappes={scherm.etappes} gevolgd={scherm.gevolgd} onTerug={terug} />;
      case 'plattegrond':
        return (
          <PlattegrondScherm
            station={scherm.station}
            sporen={scherm.sporen}
            overstap={scherm.overstap}
            on3d={() => open({ soort: 'station3d', station: scherm.station, trein: null, overstap: scherm.overstap })}
            onTerug={terug}
          />
        );
      case 'station3d':
        return <Station3dScherm station={scherm.station} trein={scherm.trein} overstap={scherm.overstap} onTerug={terug} />;
    }
  }
}
