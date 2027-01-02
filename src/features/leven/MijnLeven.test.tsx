import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { meet, mijnLeven, veranderDag } from '@/lib/leven/opslag';
import { PLEKKEN } from '@/lib/leven/wegen';
import { MijnLeven } from './MijnLeven';

afterEach(cleanup);
const knop = (naam: string | RegExp) => screen.getByRole<HTMLButtonElement>('button', { name: naam });
const tik = (naam: string | RegExp) => fireEvent.click(knop(naam));
const nu = () => within(screen.getByRole('region', { name: 'Nu' }));

test('vier vragen, één per scherm, en daarna één ding om te doen', () => {
  const [onTerug, onGa] = [vi.fn(), vi.fn()];
  render(<MijnLeven onTerug={onTerug} onGa={onGa} />);
  tik('Sportief');
  tik('Leergierig');
  expect(knop('Nog 1 kiezen').disabled).toBe(true);
  tik('Creatief');
  expect(knop('Ambitieus').disabled).toBe(true);
  tik('Verder');
  expect(screen.getByText('Wat wil je bereiken?')).toBe(document.activeElement);
  tik('Terug');
  expect(onTerug).not.toHaveBeenCalled();
  expect(knop('Creatief').getAttribute('aria-pressed')).toBe('true');
  tik('Verder');
  tik(/De eeuwige student/);
  tik('Verder');
  tik(/Studentenkamer/);
  tik('Verder');
  fireEvent.change(screen.getByLabelText('Dag'), { target: { value: '12' } });
  expect(mijnLeven()).toBeNull();
  tik('Begin mijn leven');
  expect(mijnLeven()?.dag).toMatchObject({ huis: 'Studentenkamer', dag: 12, maand: 1 });

  expect(nu().getByRole('heading').textContent).toBe('Ga de TU Library binnen');
  tik('Wijs de weg');
  expect(onGa).toHaveBeenLastCalledWith(PLEKKEN.bieb);
});

test('tik op een eigenschap of stap, dan staat die bovenaan; wat later komt kun je nog niet kiezen', () => {
  const onGa = vi.fn();
  render(<MijnLeven onTerug={vi.fn()} onGa={onGa} />);
  tik(/^Sportief/);
  expect(nu().getByText('Fiets 250 meter door Delft')).toBeTruthy();
  tik('Ga op pad');
  expect(onGa).toHaveBeenLastCalledWith(null);
  tik(/^Studeren/);
  expect(nu().getByRole('heading').textContent).toBe('Neem plaats aan een studietafel in de bieb');
  expect(knop(/Boven in de kegel/).disabled).toBe(true);
  act(() => { meet({ bieb: 1, studie: 1 }); });
  expect(screen.getByText('De eeuwige student · 2 van 6')).toBeTruthy();
  expect(nu().getByRole('heading').textContent).toBe('Koop iets bij Coffee Star in de TU Library');
  expect(knop(/^Leergierig/).textContent).toContain('Rustig lezen');
});

test('bij honger staat eten bovenaan, en punten en profiel liggen één tik dieper', () => {
  render(<MijnLeven onTerug={vi.fn()} onGa={vi.fn()} />);
  act(() => veranderDag((dag) => ({ ...dag, honger: 90 })));
  expect(nu().getByRole('heading').textContent).toBe('Eet iets');
  tik('Naar huis');
  tik(/Eet thuis/);
  tik('Terug');
  expect(nu().queryByText('Eet iets')).toBeNull();
  tik(/Geluk en punten/);
  expect(screen.getByRole('progressbar', { name: /Geluk/ })).toBeTruthy();
  expect(screen.getByText(/Ga de TU Library binnen · \+75/)).toBeTruthy();
  tik('Terug');
  tik(/Eigenschappen en levensdoel/);
  tik('Verder');
  tik(/De local/);
  tik('Opslaan');
  expect(screen.getByText('De local · 0 van 6')).toBeTruthy();
  expect(mijnLeven()?.dag.huis).toBe('Studentenkamer');
});
