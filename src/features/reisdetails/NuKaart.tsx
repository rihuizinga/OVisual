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

/** Het enige wat je op dit moment hoeft te weten, met een of twee knoppen die daarbij helpen. */
export function NuKaart({ fase, onInstaphulp, onRijdMee, onRoute, onWijzer, onKaart }: Props) {
  const vanTrein = fase.soort === 'overstap' && fase.vorige.soort === 'trein';
  const { kop, actie } = faseTekst(fase);
  const instaphulp = { label: 'Waar kan ik het best instappen?', onKlik: onInstaphulp };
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
