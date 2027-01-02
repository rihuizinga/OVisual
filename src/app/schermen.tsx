import { MijnLeven, Rugzak } from '@/features/leven';
import { Suspense, useEffect } from 'react';
import { InstaphulpScherm } from '@/features/instaphulp';
import { ReisadviesScherm } from '@/features/reisadvies';
import { ReisdetailsScherm } from '@/features/reisdetails';
import type { Kaarthier } from '@/features/vliegen';
import type { Beginkeuze, Personagevenster, Plekbriefje } from '@/features/wereld';
import { WijzerScherm } from '@/features/wijzer';
import type { Startplek } from '@/lib/3d/wereld/waar/startplekken';
import type { Wegdoel } from '@/lib/3d/wereld/wegwijs/maakWegwijs';
import type { Etappe, Reis, Zoekvraag } from '@/services/ov/types';
import type { Overstap } from '@/services/ov/useLooproute';
import { Thuisblad } from './Thuisblad';
import { laadLater } from './laadLater';
import { overstapTussen, treinIn3d, type TreinInStation } from './treinIn3d';
import { Venstervangnet } from './Venstervangnet';
import { haalVerseEtappe } from './verseEtappe';

// De kaart- en 3D-bibliotheken zijn groot en pas nodig als iemand zo'n scherm opent.
const LivekaartScherm = laadLater(() => import('@/features/livekaart').then((m) => m.LivekaartScherm));
const MeerijdenScherm = laadLater(() => import('@/features/meerijden').then((m) => m.MeerijdenScherm));
const Station3dScherm = laadLater(() => import('@/features/station3d').then((m) => m.Station3dScherm));
const VliegenScherm = laadLater(() => import('@/features/vliegen').then((m) => m.VliegenScherm));
const WereldScherm = laadLater(() => import('@/features/wereld').then((m) => {
  // Het venster voor je personage meteen erbij: na een nieuwe versie is het later niet meer te halen.
  void PersonageScherm.alvast();
  return m.WereldScherm;
}));
const PersonageScherm = laadLater(() => import('@/features/personage').then((m) => m.PersonageScherm));
const PlattegrondScherm = laadLater(() => import('@/features/plattegrond').then((m) => m.PlattegrondScherm));

/** Onderweg valt het bereik weg. Zet daarom klaar wat bij je reis hoort; kaarten eerst, die zijn klein. */
async function zetSchermenKlaar() {
  await Promise.all([PlattegrondScherm.alvast(), LivekaartScherm.alvast()]);
  await Station3dScherm.alvast();
  await MeerijdenScherm.alvast();
}

interface Station {
  id: string;
  naam: string;
}

export type Scherm =
  /** De kaart van de stad, met waar je stond toen je hem opende. */
  | { soort: 'vliegen'; hier?: Kaarthier }
  | { soort: 'wereld'; station: Station; begin?: Beginkeuze }
  /** Het eerste scherm van je telefoon. */
  | { soort: 'telefoon' }
  | { soort: 'leven' }
  | { soort: 'rugzak' }
  | { soort: 'advies'; zoekvraag: Zoekvraag }
  | { soort: 'details'; zoekvraag: Zoekvraag; reis: Reis; moment: number }
  | { soort: 'instaphulp'; etappe: Etappe; zonderTrappen: boolean }
  | { soort: 'livekaart'; etappes: Etappe[]; gevolgd: Etappe }
  | { soort: 'meerijden'; etappe: Etappe }
  | { soort: 'plattegrond'; station: Station; sporen: string[]; overstap: Overstap | null }
  | { soort: 'wijzer'; station: Station; spoor: string }
  | { soort: 'station3d'; station: Station; trein: TreinInStation | null; overstap: Overstap | null };

interface Navigatie {
  open: (scherm: Scherm) => void;
  /** Zelfde scherm met nieuwere gegevens, zodat die er ook na herladen nog zijn. */
  werkBij: (scherm: Scherm) => void;
  terug: () => void;
  /** Begin in een nieuwe wereld; die komt in de plaats van de wereld die er lag. */
  beginWereld: (maak: (vorige: Scherm) => Scherm) => void;
  pakTelefoon: () => void;
  opTelefoon: boolean;
  kaartOpen?: boolean;
}

interface Props<Soort extends Scherm['soort']> extends Pick<Navigatie, 'open' | 'werkBij' | 'terug'> {
  scherm: Extract<Scherm, { soort: Soort }>;
}

function Details({ scherm, open, werkBij, terug }: Props<'details'>) {
  const { reis, zoekvraag, moment } = scherm;
  const { zonderTrappen } = zoekvraag.opties;
  useEffect(() => void zetSchermenKlaar(), []);
  return (
    <ReisdetailsScherm
      reis={reis}
      moment={moment}
      onVers={(vers) => werkBij({ ...scherm, ...vers })}
      zoekvraag={zoekvraag}
      onTerug={terug}
      onInstaphulp={(etappe) => open({ soort: 'instaphulp', etappe, zonderTrappen })}
      onRijdMee={(etappe) => open({ soort: 'meerijden', etappe })}
      onWijzer={({ halteId, halte, spoor }) => spoor && open({ soort: 'wijzer', station: { id: halteId, naam: halte }, spoor })}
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

const DELFT: Station = { id: 'DT', naam: 'Delft' };

const briefjes = new WeakMap<Scherm, Plekbriefje>();

/** Koppelt de kaart aan de huidige wereld en bewaart je plek bij een herstart. */
function briefjeBij(scherm: Scherm): Plekbriefje {
  const briefje = briefjes.get(scherm) ?? { plek: null };
  briefjes.set(scherm, briefje);
  return briefje;
}

/** Een verse wereld op de plek die je op de kaart koos. Was je ingecheckt in de vorige, dan hoor je dat je bent uitgecheckt. */
const beginHier = ({ id, station }: Startplek) => (vorige: Scherm): Scherm => {
  const uitgecheckt = (briefjeBij(vorige).actief?.plek() ?? briefjeBij(vorige).plek)?.ingecheckt === true;
  return { soort: 'wereld', station, begin: { id, ...(uitgecheckt && { uitgecheckt }) } };
};

/** Terug naar waar je stond, met pijlen naar je doel. Was je in een andere stad, dan begin je bij het station van Delft. */
const wijsHeen = (doel: Wegdoel) => (vorige: Scherm): Scherm => {
  const waar = (briefjeBij(vorige).actief?.plek() ?? briefjeBij(vorige).plek)?.gegevens.code ?? (vorige.soort === 'wereld' ? vorige.station.id : '');
  const wereld: Scherm = waar === DELFT.id ? vorige : { soort: 'wereld', station: DELFT };
  const briefje = briefjeBij(wereld);
  briefje.wegdoel = doel.land && briefje.actief ? null : doel;
  briefje.actief?.wijsWeg(doel);
  return wereld;
};

/** Apart geladen, zodat de wereld in beeld blijft terwijl het venster komt. */
const personagevenster: Personagevenster = (onKlaar, onMislukt) => (
  <Venstervangnet onMislukt={onMislukt}>
    <Suspense fallback={null}><PersonageScherm onKlaar={onKlaar} /></Suspense>
  </Venstervangnet>
);

/** Kiest het scherm en verbindt het met de schermen waar je vandaar heen kunt. */
export function SchermInhoud({ scherm, open, werkBij, terug, ...rest }: Navigatie & { scherm: Scherm }) {
  switch (scherm.soort) {
    case 'telefoon':
      return <Thuisblad onTas={() => open({ soort: 'rugzak' })}
        onLeven={() => open({ soort: 'leven' })} onZoek={(zoekvraag) => open({ soort: 'advies', zoekvraag })} />;
    case 'rugzak':
      return <Rugzak onTerug={terug} />;
    case 'leven':
      return <MijnLeven onTerug={terug}
        onGa={(plek) => rest.beginWereld(plek ? wijsHeen({ ...plek }) : (vorige) => vorige)} />;
    case 'advies': {
      const { zoekvraag } = scherm;
      return <ReisadviesScherm zoekvraag={zoekvraag} onTerug={terug} onKies={(keuze) => open({ soort: 'details', ...keuze })} />;
    }
    case 'details':
      return <Details scherm={scherm} open={open} werkBij={werkBij} terug={terug} />;
    case 'instaphulp':
      return <InstaphulpScherm etappe={scherm.etappe} zonderTrappen={scherm.zonderTrappen} onTerug={terug} />;
    case 'livekaart':
      return <LivekaartScherm etappes={scherm.etappes} gevolgd={scherm.gevolgd} onTerug={terug} />;
    case 'meerijden':
      return <MeerijdenScherm etappe={scherm.etappe} haalVers={haalVerseEtappe} onTerug={terug} />;
    case 'plattegrond': {
      const { station, sporen, overstap } = scherm;
      const on3d = () => open({ soort: 'station3d', station, trein: null, overstap });
      return <PlattegrondScherm station={station} sporen={sporen} overstap={overstap} on3d={on3d} onTerug={terug} />;
    }
    case 'wereld':
      return (
        <WereldScherm
          station={scherm.station}
          onTelefoon={rest.pakTelefoon}
          opTelefoon={rest.opTelefoon}
          kaartOpen={!!rest.kaartOpen}
          onVliegen={(hier) => open({ soort: 'vliegen', hier })}
          personage={personagevenster}
          briefje={briefjeBij(scherm)}
          begin={scherm.begin}
        />
      );
    case 'vliegen':
      return (
        <VliegenScherm
          hier={scherm.hier}
          zichtbaar={rest.kaartOpen ?? true}
          onTerug={terug}
          onBegin={(plek) => rest.beginWereld(beginHier(plek))}
          onWijs={(doel) => rest.beginWereld(wijsHeen(doel))}
        />
      );
    case 'wijzer':
      return <WijzerScherm station={scherm.station} spoor={scherm.spoor} onTerug={terug} />;
    case 'station3d':
      return <Station3dScherm station={scherm.station} trein={scherm.trein} overstap={scherm.overstap} onTerug={terug} />;
  }
}
