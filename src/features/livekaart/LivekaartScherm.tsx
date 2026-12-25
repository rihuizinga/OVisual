import { EigenPlekLaag } from '@/components/kaart/EigenPlekLaag';
import { Kaart } from '@/components/kaart/Kaart';
import { Schermkop } from '@/components/Schermkop';
import type { Etappe } from '@/services/ov/types';
import styles from './LivekaartScherm.module.css';
import { ReisLaag } from './ReisLaag';

interface Props {
  /** Alle ritten van de reis; andere voertuigen laten we weg. */
  etappes: Etappe[];
  gevolgd: Etappe;
  onTerug: () => void;
}

const UTRECHT = { lat: 52.0889, lng: 5.1103 };

export function LivekaartScherm({ etappes, gevolgd, onTerug }: Props) {
  return (
    <section>
      <Schermkop titel={`${gevolgd.naam} ${gevolgd.ritnummer} volgen`} onTerug={onTerug} />
      <Kaart midden={gevolgd.vertrek.plek ?? UTRECHT} zoom={12} label="Kaart met de treinen van je reis">
        <ReisLaag etappes={etappes} gevolgd={gevolgd} />
        <EigenPlekLaag />
      </Kaart>
      <p className={styles.uitleg}>Je ziet alleen de treinen en stations van je eigen reis. De lijn is de route bij benadering.</p>
    </section>
  );
}
