import './prio.css';
import { type Keuze, MAX_WENSEN, metWens, openWensen, ordenen, type Regel, verplaats, type Wens, zonderWens } from '../../logica/prio.ts';
import type { Priotaak } from '../../typen.ts';
import { maakFormulier } from './formulier.ts';
import { maakMelding } from './meldingen.ts';
import type { Opslag, Toegang } from './opslag.ts';
import { maak } from './regel.ts';
import { maakRijen } from './rijen.ts';
import { sleep } from './slepen.ts';

const nieuwNummer = () => `wens-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

const VOL = `Je hebt ${MAX_WENSEN} wensen openstaan. Haal er eerst een weg om iets nieuws toe te voegen.`;

function uitleg(toegang: Toegang, aantal: number, naam: string): string {
  if (toegang === 'zoekt') return 'Verbinding zoeken om de volgorde te kunnen veranderen…';
  if (toegang === 'nee') return 'De volgorde veranderen kan hier niet: er is geen verbinding om het op te slaan.';
  return aantal ? 'Sleep wat jij het belangrijkst vindt naar boven.' : `${naam} heeft nog geen lijstje.`;
}

/** Wat de eigenaar met de lijst doet. Elke stap gaat meteen naar de opslag; `zeg` is voor de schermlezer. */
function maakDaden(kies: (maak: (keuze: Keuze) => Keuze) => void, regels: () => Regel[], zeg: (zin: string) => void) {
  let weggehaald: { wens: Wens; volgorde: string[] } | undefined;
  const ids = () => regels().map(({ id }) => id);
  return {
    weggehaald: () => weggehaald?.wens,
    zetOp(id: string, naar: number): void {
      const van = ids().indexOf(id);
      if (van < 0 || naar < 0 || naar >= regels().length || naar === van) return;
      weggehaald = undefined;
      const volgorde = verplaats(ids(), id, naar);
      kies((keuze) => ({ ...keuze, volgorde }));
      zeg(`"${regels()[naar]!.tekst}" staat nu op plek ${naar + 1} van ${regels().length}.`);
    },
    voegToe(tekst: string): void {
      weggehaald = undefined;
      const wens = { id: nieuwNummer(), tekst, tijd: new Date().toISOString() };
      kies((keuze) => metWens(keuze, wens, ids()));
      zeg(`"${tekst}" is toegevoegd op plek ${regels().length}.`);
    },
    haalWeg(id: string): void {
      const volgorde = ids();
      kies((keuze) => {
        const wens = keuze.wensen.find((deze) => deze.id === id);
        weggehaald = wens && { wens, volgorde };
        return zonderWens(keuze, id, volgorde);
      });
    },
    zetTerug(): string | undefined {
      if (!weggehaald) return undefined;
      const { wens, volgorde } = weggehaald;
      weggehaald = undefined;
      kies((keuze) => ({ ...keuze, volgorde, wensen: [...keuze.wensen, wens] }));
      return wens.id;
    },
  };
}

/** De prioriteiten van één agent. Blijft bestaan zolang de pagina open is, ook als het paneel wordt bijgewerkt. */
export function maakPriolijst(sleutel: string, naam: string, opslag: Opslag) {
  const vak = maak('section', 'prio');
  const [tekst, spraak] = [maak('p', 'leeg'), maak('p', 'alleen-spraak')];
  const volZin = maak('p', 'leeg', VOL);
  spraak.setAttribute('aria-live', 'assertive');
  const [klaar, klaarKop, klaarLijst] = [maak('details'), maak('summary'), maak('ul')];
  let taken: Priotaak[] = [];
  let regels: Regel[] = [];
  let sleept = false;

  const daden = maakDaden(
    (nieuw) => opslag.kies(sleutel, (keuze) => nieuw({ ...keuze, wensen: openWensen({ taken }, keuze) })),
    () => regels,
    (zin) => (spraak.textContent = zin),
  );
  const rijen = maakRijen({
    pak(gebeurtenis, id) {
      const deel = rijen.deel(id);
      if (sleept || !deel) return;
      sleept = true;
      sleep(gebeurtenis, deel.greep, deel.li, (naar) => {
        sleept = false;
        daden.zetOp(id, naar);
        teken();
      });
    },
    schuif: (id, stap) => daden.zetOp(id, regels.findIndex((regel) => regel.id === id) + stap),
    haalWeg(id) {
      daden.haalWeg(id);
      melding.richt();
    },
  });
  const melding = maakMelding(
    naam,
    () => rijen.deel(daden.zetTerug() ?? '')?.greep.focus({ preventScroll: true }),
    () => opslag.opnieuw(sleutel),
  );
  const formulier = maakFormulier(daden.voegToe);

  /** Tijdens het slepen verandert er niets onder je vinger; daarna wordt alles alsnog bijgewerkt. */
  function teken(): void {
    if (sleept) return;
    const { keuze, melding: stand } = opslag.lees(sleutel);
    const [geordend, toegang] = [ordenen({ taken }, keuze), opslag.toegang()];
    regels = geordend.lijst;
    rijen.teken(regels, toegang === 'ja');
    tekst.textContent = uitleg(toegang, regels.length, naam);
    const vol = openWensen({ taken }, keuze).length >= MAX_WENSEN;
    formulier.hidden = toegang !== 'ja' || vol;
    volZin.hidden = toegang !== 'ja' || !vol;
    klaar.hidden = geordend.klaar.length === 0;
    klaarKop.textContent = `Klaar (${geordend.klaar.length})`;
    klaarLijst.replaceChildren(...geordend.klaar.map((regel) => maak('li', '', regel.tekst)));
    melding.teken(stand, daden.weggehaald()?.tekst);
  }

  klaar.append(klaarKop, klaarLijst);
  vak.append(maak('h3', '', 'Prioriteiten'), tekst, rijen.vak, melding.vak, formulier, volZin, klaar, spraak);
  const zetTaken = (nieuw: Priotaak[]): void => {
    taken = nieuw;
    teken();
  };
  return { vak, teken, zetTaken };
}
