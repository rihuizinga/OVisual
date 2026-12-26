import { useCallback } from 'react';
import { useOphalen } from '@/lib/useOphalen';
import { ovService } from '@/services/ov/ovService';
import type { Etappe } from '@/services/ov/types';
import styles from './NuKaart.module.css';
import { bijStation, faseTekst, type Reisfase } from './nuLogica';

interface Props {
  fase: Reisfase;
  onInstaphulp: () => void;
  onRijdMee: () => void;
  onWijzer: () => void;
  onRoute: () => void;
  onKaart: () => void;
}

/** Niet elk perron staat bij NS in de gegevens. Beloof pas een instapplek als die er is. */
function useInstapplek({ ritnummer, vertrek: { halteId, gepland } }: Etappe): boolean {
  const haal = useCallback(
    async (signal: AbortSignal) => (ritnummer ? ovService.treinOpPerron(ritnummer, halteId, gepland, signal) : null),
    [ritnummer, halteId, gepland],
  );
  return Boolean(useOphalen(haal).data?.perron);
}

/** Het enige wat je op dit moment hoeft te weten, met een of twee knoppen die daarbij helpen. */
export function NuKaart({ fase, onInstaphulp, onRijdMee, onRoute, onWijzer, onKaart }: Props) {
  const vanTrein = fase.soort === 'overstap' && fase.vorige.soort === 'trein';
  const { kop, actie } = faseTekst(fase);
  const instapplek = useInstapplek(fase.etappe);
  const instaphulp = { label: instapplek ? 'Waar kan ik het best instappen?' : 'Bekijk trein en perron', onKlik: onInstaphulp };
  const wijzer = { label: `Wijs me naar spoor ${fase.etappe.vertrek.spoor}`, onKlik: onWijzer };
  const opKaart = (label: string) => ({ label, onKlik: onKaart });
  const metTrein = {
    lopen: [opKaart('Looproute op kaart')],
    vertrek: bijStation(fase) ? [wijzer, instaphulp] : [instaphulp],
    rijden: [{ label: 'Rijd mee in 3D', onKlik: onRijdMee }],
    overstap: [vanTrein ? { label: 'Bekijk de weg in 3D', onKlik: onRoute } : opKaart('Bekijk op kaart')],
  }[fase.soort];
  const knoppen = fase.etappe.ritnummer ? metTrein : [opKaart(fase.soort === 'lopen' ? 'Looproute op kaart' : 'Bekijk op kaart')];

  return (
    <section className={styles.nu} aria-label="Nu">
      {/* Verandert de zin, dan leest een schermlezer hem vanzelf voor. */}
      <div role="status">
        <p className={styles.kop}>{kop}</p>
        <p className={styles.actie}>{actie}</p>
      </div>
      {knoppen.map(({ label, onKlik }) => <button key={label} type="button" onClick={onKlik}>{label}</button>)}
    </section>
  );
}
