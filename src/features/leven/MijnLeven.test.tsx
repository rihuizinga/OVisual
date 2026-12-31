import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { meet } from '@/lib/leven/opslag';
import { MijnLeven } from './MijnLeven';

afterEach(cleanup);

test('op de telefoon kenmerken en levensdoel kiezen, een wens halen en een missie bekijken', () => {
  render(<MijnLeven onTerug={vi.fn()} />);
  const tik = (naam: string) => fireEvent.click(screen.getByText(naam));
  tik('Sportief');
  tik('Leergierig');
  expect(screen.getByText('Kies levensdoel →').hasAttribute('disabled')).toBe(true);
  tik('Creatief');
  tik('Kies levensdoel →');
  tik('De eeuwige student');
  tik('Begin mijn leven');
  expect(screen.getByRole('progressbar', { name: /Geluk/ }).getAttribute('value')).toBe('60');
  act(() => { meet({ studie: 1 }); });
  expect(screen.getByText(/100 gelukspunten/)).toBeTruthy();
  expect(screen.getByText(/Zit 30 seconden/)).toBeTruthy();
  expect(screen.getByRole('progressbar', { name: /Geluk/ }).getAttribute('value')).toBe('64');
  tik('Thuis');
  tik('Studentenkamer');
  fireEvent.change(screen.getByLabelText('Dag'), { target: { value: '12' } });
  tik('Hier wil ik wonen');
  expect(screen.getByText('Verjaardag op 12 januari')).toBeTruthy();
  tik('Missies');
  expect(screen.getByText(/Behaald · \+75/)).toBeTruthy();
  expect(screen.getByText(/Rond eerst hoofdstuk/)).toBeTruthy();
});
