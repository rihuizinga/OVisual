import type { Indeling, Vlak } from '../logica/indeling.ts';
import type { Werkstand } from '../logica/status.ts';
import { lijstvlak, tekenRegels } from '../tekening/bord.ts';
import { vul } from './vul.ts';

const procent = (deel: number, geheel: number) => `${((deel / geheel) * 100).toFixed(3)}%`;

/**
 * De regels van het vertrekbord. Dit is gewone html over de tekening heen: alleen dan schuift een telefoon de lijst
 * zelf, met uitloop, en schuift de pagina verder zodra de lijst op is. Verversen raakt de schuifstand niet.
 */
export function maakBordlijst(lijst: HTMLElement, voet: HTMLButtonElement) {
  const toonVoet = () => {
    const rij = lijst.querySelector('[data-agent]')?.getBoundingClientRect().height ?? 0;
    const rest = lijst.scrollHeight - lijst.clientHeight - lijst.scrollTop;
    const nog = rij > 0 ? Math.round(rest / rij) : 0;
    const tekst = nog > 0 ? `Nog ${nog} hieronder ↓` : lijst.scrollTop > 0 ? 'Terug naar boven ↑' : 'Dit is iedereen';
    if (voet.textContent !== tekst) voet.textContent = tekst;
    voet.disabled = nog === 0 && lijst.scrollTop === 0;
  };
  lijst.addEventListener('scroll', toonVoet, { passive: true });
  voet.addEventListener('click', () => {
    const einde = lijst.scrollHeight - lijst.clientHeight - lijst.scrollTop < 4;
    const rustig = matchMedia('(prefers-reduced-motion: reduce)').matches;
    lijst.scrollTo({ top: einde ? 0 : lijst.scrollTop + lijst.clientHeight * 0.85, behavior: rustig ? 'auto' : 'smooth' });
  });

  return (indeling: Indeling, standen: Werkstand[], moment: number): void => {
    const zet = (knoop: HTMLElement, { x, y, b, h }: Vlak) =>
      Object.assign(knoop.style, {
        left: procent(x, indeling.breedte),
        top: procent(y, indeling.hoogte),
        width: procent(b, indeling.breedte),
        height: procent(h, indeling.hoogte),
      });
    const vlak = lijstvlak(indeling);
    zet(lijst, vlak.lijst);
    zet(voet, vlak.voet);
    vul(lijst, tekenRegels(indeling, standen, moment));
    toonVoet();
  };
}
