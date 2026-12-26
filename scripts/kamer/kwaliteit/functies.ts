import { join } from 'node:path';
import type { ESLint, Linter } from 'eslint';
import { ONBEKEND, type Vondst } from '../typen.ts';

export const MAX_FUNCTIE = 60;

/** Alleen de regel over lange functies, los van de rest van de instellingen. */
const instelling = (parser: Linter.Parser): Linter.Config[] => [
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: { parser, parserOptions: { ecmaFeatures: { jsx: true } } },
    linterOptions: { noInlineConfig: true, reportUnusedDisableDirectives: 'off' },
    rules: { 'max-lines-per-function': ['warn', { max: MAX_FUNCTIE, skipBlankLines: true, skipComments: true }] },
  },
];

export function maakFunctiemeter(project: string) {
  let meter: Promise<ESLint> | undefined;
  /** Laden kost tijd, dus pas als er echt iets te meten is. */
  async function laad(): Promise<ESLint> {
    const [{ ESLint: Meter }, { default: tseslint }] = await Promise.all([import('eslint'), import('typescript-eslint')]);
    const overrideConfig = instelling(tseslint.parser as Linter.Parser);
    return new Meter({ cwd: project, overrideConfigFile: true, overrideConfig, ignore: false });
  }
  return async (bestand: string, inhoud: string): Promise<Vondst[]> => {
    // In een bestand dat korter is dan de grens, past geen te lange functie.
    if (/\.test\.tsx?$/.test(bestand) || inhoud.split('\n').length <= MAX_FUNCTIE) return [];
    const [uitslag] = await (await (meter ??= laad())).lintText(inhoud, { filePath: join(project, bestand) });
    return (uitslag?.messages ?? [])
      .filter(({ ruleId }) => ruleId === 'max-lines-per-function')
      .map(({ message, line }) => {
        const naam = /'(.+?)'/.exec(message)?.[1] ?? 'naamloze functie';
        const regels = Number(/\((\d+)\)/.exec(message)?.[1] ?? MAX_FUNCTIE);
        return {
          id: `functie:${bestand}:${naam}`,
          soort: 'functie',
          ernst: 'technische schuld',
          bestand,
          regel: line,
          rol: ONBEKEND,
          titel: `${naam} is ${regels} regels lang`,
          advies: `Splits hem in stukken met elk één taak. De afspraak is hoogstens ${MAX_FUNCTIE} regels.`,
        };
      });
  };
}
