import styles from './NuKaart.module.css';
import { bijStation, faseTekst, type Reisfase } from './nuLogica';

interface Props {
  fase: Reisfase;
  onInstaphulp: () => void;
  onRijdMee: () => void;
  onWijzer: () => void;
  onRoute: () => void;
}

/** Het enige wat je op dit moment hoeft te weten, met een of twee knoppen die daarbij helpen. */
export function NuKaart({ fase, onInstaphulp, onRijdMee, onRoute, onWijzer }: Props) {
  const { kop, actie } = faseTekst(fase);
  const instaphulp = { label: 'Waar kan ik het best instappen?', onKlik: onInstaphulp };
  const wijzer = { label: `Wijs me naar spoor ${fase.etappe.vertrek.spoor}`, onKlik: onWijzer };
  const knoppen = {
    vertrek: bijStation(fase) ? [wijzer, instaphulp] : [instaphulp],
    rijden: [{ label: 'Rijd mee in 3D', onKlik: onRijdMee }],
    overstap: [{ label: 'Bekijk de weg in 3D', onKlik: onRoute }],
  }[fase.soort];

  return (
    <section className={styles.nu} aria-label="Nu">
      {/* Verandert de zin, dan leest een schermlezer hem vanzelf voor. */}
      <div role="status">
        <p className={styles.kop}>{kop}</p>
        <p className={styles.actie}>{actie}</p>
      </div>
      {fase.etappe.ritnummer &&
        knoppen.map(({ label, onKlik }) => <button key={label} type="button" onClick={onKlik}>{label}</button>)}
    </section>
  );
}
