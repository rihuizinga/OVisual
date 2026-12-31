import { useCallback, useMemo, useState } from 'react';
import { Schermkop } from '@/components/Schermkop';
import { Uitleg } from '@/components/Uitleg';
import type { Startplek } from '@/lib/3d/wereld/waar/startplekken';
import type { Wegdoel } from '@/lib/3d/wereld/wegwijs/maakWegwijs';
import { BRON } from '@/lib/bronnen';
import { useOphalen } from '@/lib/useOphalen';
import { zoekkaart } from '@/services/omgeving/zoekkaart';
import { inDeStad, STAD, VASTE_PUNTEN, WERK, zoekpunt, type Kaartpunt } from './kaart/punten';
import { Vliegkaart, type Kaarthier } from './kaart/Vliegkaart';
import { Zoeker } from './Zoeker';

interface Props {
  zichtbaar?: boolean;
  /** Waar je in de wereld staat; null als we dat niet weten. */
  hier?: Kaarthier | null;
  onTerug: () => void;
  /** Begin in de wereld op deze plek. */
  onBegin: (plek: Startplek) => void;
  /** Terug naar waar je stond, met pijlen naar deze plek. */
  onWijs: (doel: Wegdoel) => void;
}

const uitleg = (
  <Uitleg titel={`Kaart van ${STAD.naam}`} bronnen={[BRON.kadaster, BRON.osm, BRON.overture, BRON.dhl, BRON.straatfotos]}>
    <p>Kies Scholen voor beide vestigingen van het Stanislascollege. Je herkent ze aan het gele icoon met een afstudeerhoed.</p>
    <p>Tik op Pakketpunt om pakketpunten op de kaart te tonen. Tik nogmaals om ze te verbergen.</p>
    <p>Zoek een winkel, vervoerder of adres. De dichtstbijzijnde plek staat bovenaan.</p>
    <p>Kies "Wijs de weg" en volg de blauwe pijlen. Bij een uitje, een station of een bekend gebouw kun je ook meteen beginnen.</p>
    <p>De afstand in de lijst is hemelsbreed. De route volgt de straten; let zelf op stoeprand, paaltjes en verkeer.</p>
    <p>De plekken komen uit open bronnen. Er kan er een ontbreken of net dicht zijn. Van DPD en GLS kennen we er in Delft nog geen.</p>
  </Uitleg>
);

/** De kaart van de stad: waar je bent, en waar je heen wilt. */
export function VliegenScherm({ zichtbaar = true, hier = null, onTerug, onBegin, onWijs }: Props) {
  const [pakketten, setPakketten] = useState(false);
  const [gekozen, setGekozen] = useState<Kaartpunt | null>(null);
  const { data, fout } = useOphalen(useCallback((signal: AbortSignal) => zoekkaart.plekken(STAD.code, signal), []));
  const ik = hier && inDeStad(hier.plek) ? hier : null;
  const punten = useMemo(() => [...VASTE_PUNTEN, ...(data ?? []).filter(({ plek, soort }) =>
    !WERK.some((w) => w.soort === soort && w.plek.lat === plek.lat && w.plek.lng === plek.lng)).map(zoekpunt)], [data]);
  const opKaart = useMemo(() => pakketten
    ? [...VASTE_PUNTEN, ...punten.filter((punt) => punt.soort === 'pakket')]
    : VASTE_PUNTEN, [pakketten, punten]);

  function kies(punt: Kaartpunt | null) {
    if (hier?.vliegt && punt) {
      setGekozen(null);
      onWijs({ id: punt.id, naam: punt.naam, plek: punt.plek, land: true });
    } else setGekozen(punt);
  }

  function wisselPakketten() {
    if (pakketten && gekozen?.soort === 'pakket') setGekozen(null);
    setPakketten(!pakketten);
  }

  return (
    <section>
      {zichtbaar && <Schermkop titel={`Kaart van ${STAD.naam}`} onTerug={onTerug} uitleg={uitleg} />}
      <Zoeker punten={punten} vanaf={ik?.plek ?? STAD.midden} onKies={kies} pakketten={pakketten} onPakketten={wisselPakketten} />
      {fout && !data && <p role="status">Winkels en pakketpunten laden lukt nu niet. Zoeken op adres kan wel.</p>}
      <Vliegkaart
        punten={opKaart}
        gekozen={gekozen}
        hier={ik}
        onKies={kies}
        onBegin={({ start }) => start && onBegin(start)}
        onWijs={({ id, naam, plek }, land) => onWijs({ id, naam, plek, ...(land && { land }) })}
      />
    </section>
  );
}
