import { Fragment } from 'react';
import type { Etappe, Stopmoment } from '@/services/ov/types';
import { EtappeKaart } from './EtappeKaart';
import { Loopregel } from './Loopregel';
import { OverstapKaart } from './OverstapKaart';
import { deelIn } from './reisdelen';

export interface Reisacties {
  onInstaphulp: (etappe: Etappe) => void;
  onVolg: (etappe: Etappe, etappes: Etappe[]) => void;
  onRijdMee: (etappe: Etappe) => void;
  /** Met de vorige etappe erbij toont 3D de looproute van de overstap. */
  on3d: (etappe: Etappe, vorige?: Etappe) => void;
  onPlattegrond: (stop: Stopmoment, vorige?: Stopmoment) => void;
}

interface Props extends Reisacties {
  etappes: Etappe[];
  nu: number;
  zonderTrappen: boolean;
}

/** De hele reis onder elkaar: lopen, instappen, uitstappen en overstappen. */
export function Reisverloop({ etappes, nu, zonderTrappen, onInstaphulp, onVolg, onRijdMee, on3d, onPlattegrond }: Props) {
  const { delen, slot } = deelIn(etappes);
  return (
    <>
      {delen.map((deel) => {
        const { rit, vorige, loop } = deel;
        return (
          <Fragment key={`${rit.vertrek.halteId}-${rit.vertrek.gepland}`}>
            {!vorige && loop && <Loopregel loop={loop} onKaart={() => onVolg(loop, etappes)} />}
            {vorige && (
              <OverstapKaart
                deel={{ ...deel, vorige }}
                zonderTrappen={zonderTrappen}
                onPlattegrond={() => onPlattegrond(rit.vertrek, vorige.aankomst)}
                on3d={() => on3d(rit, vorige)}
                onKaart={() => loop && onVolg(loop, etappes)}
              />
            )}
            <EtappeKaart
              etappe={rit}
              nu={nu}
              onInstaphulp={() => onInstaphulp(rit)}
              onVolg={() => onVolg(rit, etappes)}
              on3d={() => on3d(rit)}
              onRijdMee={() => onRijdMee(rit)}
            />
          </Fragment>
        );
      })}
      {slot && <Loopregel loop={slot} onKaart={() => onVolg(slot, etappes)} />}
    </>
  );
}
