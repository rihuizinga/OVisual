import styles from './NuKaart.module.css';
import { faseTekst, type Reisfase } from './nuLogica';

interface Props {
  fase: Reisfase;
  onInstaphulp: () => void;
  onRijdMee: () => void;
  onRoute: () => void;
}

/** Het enige wat je op dit moment hoeft te weten, met één knop die daarbij helpt. */
export function NuKaart({ fase, onInstaphulp, onRijdMee, onRoute }: Props) {
  const { kop, actie } = faseTekst(fase);
  const knop = {
    vertrek: { label: 'Waar kan ik het best instappen?', onKlik: onInstaphulp },
    rijden: { label: 'Rijd mee in 3D', onKlik: onRijdMee },
    overstap: { label: 'Bekijk de weg in 3D', onKlik: onRoute },
  }[fase.soort];

  return (
    <section className={styles.nu} aria-label="Nu">
      {/* Verandert de zin, dan leest een schermlezer hem vanzelf voor. */}
      <div role="status">
        <p className={styles.kop}>{kop}</p>
        <p className={styles.actie}>{actie}</p>
      </div>
      {fase.etappe.ritnummer && <button type="button" onClick={knop.onKlik}>{knop.label}</button>}
    </section>
  );
}
