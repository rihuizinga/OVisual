import type { Stand } from '../typen.ts';
import { datum, veilig } from './onderdelen.ts';

/** Voor code bekijken en acties is de sleutel uit het adres in de terminal nodig. */
function haalSleutel(): string {
  const uitAdres = location.hash.slice(1);
  if (uitAdres) {
    sessionStorage.setItem('sleutel', uitAdres);
    history.replaceState(null, '', location.pathname);
  }
  return sessionStorage.getItem('sleutel') ?? '';
}

interface Bericht {
  ververs?: boolean;
  bezig?: string | null;
}

export function maakVerbinding(nieuw: (stand: Stand) => void) {
  const sleutel = haalSleutel();
  const vraag = (pad: string, opties: RequestInit = {}) => fetch(pad, { ...opties, headers: { 'x-sleutel': sleutel } });
  const melding = document.querySelector<HTMLElement>('#melding')!;

  const stroom = new EventSource('/stroom');
  stroom.addEventListener('message', ({ data }) => {
    const { ververs, bezig } = JSON.parse(String(data)) as Bericht;
    if (bezig !== undefined) melding.textContent = bezig ? `${bezig}: bezig…` : 'Klaar. De kamer is bijgewerkt.';
    if (ververs) void fetch('/stand').then(async (antwoord) => nieuw((await antwoord.json()) as Stand));
  });
  stroom.addEventListener('error', () => (melding.textContent = 'Geen verbinding met de kamer; je ziet de laatste stand.'));

  async function toonBriefjes(): Promise<void> {
    const briefjes = (await (await vraag('/verzoeken')).json()) as { tijd: string; tekst: string }[];
    document.querySelector('#briefjes')!.innerHTML = briefjes
      .slice(-5)
      .reverse()
      .map(({ tijd, tekst }) => `<li><time>${datum(tijd)}</time> ${veilig(tekst)}</li>`)
      .join('');
  }

  function richtIn(): void {
    document.querySelector<HTMLElement>('#doen')!.hidden = false;
    document.querySelectorAll<HTMLButtonElement>('[data-actie]').forEach((knop) =>
      knop.addEventListener('click', () => {
        void vraag(`/actie/${knop.dataset.actie}`, { method: 'POST' }).then(({ status }) => {
          if (status === 409) melding.textContent = 'Er loopt al een controle. Even geduld.';
        });
      }),
    );
    const [formulier, veld] = [
      document.querySelector<HTMLFormElement>('#verzoek')!,
      document.querySelector<HTMLTextAreaElement>('#verzoektekst')!,
    ];
    formulier.addEventListener('submit', (gebeurtenis) => {
      gebeurtenis.preventDefault();
      void vraag('/actie/verzoek', { method: 'POST', body: JSON.stringify({ tekst: veld.value }) }).then(async ({ ok }) => {
        melding.textContent = ok ? 'Het briefje ligt klaar.' : 'Dat lukte niet. Probeer een korter verzoek.';
        if (ok) formulier.reset();
        await toonBriefjes();
      });
    });
    void toonBriefjes();
  }
  if (sleutel) richtIn();

  return {
    magKijken: sleutel !== '',
    haal: async (soort: 'bron' | 'verschil', pad: string, agent: string) => {
      const zoek = new URLSearchParams({ pad, ...(agent && { agent }) });
      return (await vraag(`/${soort}?${zoek}`)).text();
    },
  };
}
