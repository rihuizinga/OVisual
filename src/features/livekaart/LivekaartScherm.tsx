import { EigenPlekLaag } from '@/components/kaart/EigenPlekLaag';
import { Kaart } from '@/components/kaart/Kaart';
import { Schermkop } from '@/components/Schermkop';
import type { Coordinaat } from '@/services/ov/types';
import { LiveVoertuigen } from './LiveVoertuigen';
import styles from './LivekaartScherm.module.css';
import { SOORT_KLEUR } from './soortKleur';

interface Props {
  /** Treinnummer om te volgen; zonder nummer toont de kaart alles in beeld. */
  trein?: string;
  midden?: Coordinaat | null;
  onTerug: () => void;
}

const UTRECHT = { lat: 52.0889, lng: 5.1103 };
const LEGENDA = [
  { label: 'Trein', kleur: SOORT_KLEUR.trein },
  { label: 'Bus of tram', kleur: SOORT_KLEUR['bus of tram'] },
  { label: 'Metro', kleur: SOORT_KLEUR.metro },
];

export function LivekaartScherm({ trein, midden, onTerug }: Props) {
  return (
    <section>
      <Schermkop titel={trein ? `Waar is trein ${trein}?` : 'Livekaart'} onTerug={onTerug} />
      <Kaart midden={midden ?? UTRECHT} zoom={12} label="Kaart met live voertuigen">
        <LiveVoertuigen gevolgd={trein} />
        <EigenPlekLaag />
      </Kaart>
      <ul className={styles.legenda}>
        {LEGENDA.map(({ label, kleur }) => (
          <li key={label}>
            <svg viewBox="0 0 12 12" aria-hidden="true"><circle cx="6" cy="6" r="6" fill={kleur} /></svg>
            {label}
          </li>
        ))}
      </ul>
      <p className={styles.uitleg}>Tik op een voertuig voor details. Metro’s in Amsterdam geven geen positie door.</p>
    </section>
  );
}
