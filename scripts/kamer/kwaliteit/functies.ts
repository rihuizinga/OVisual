import { join } from 'node:path';
import { ESLint, type Linter } from 'eslint';
import tseslint from 'typescript-eslint';
import { ONBEKEND, type Vondst } from '../typen.ts';

export const MAX_FUNCTIE = 60;

/** Alleen de regel over lange functies, los van de rest van de instellingen. */
const instelling: Linter.Config[] = [
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: { parser: tseslint.parser as Linter.Parser, parserOptions: { ecmaFeatures: { jsx: true } } },
    linterOptions: { noInlineConfig: true, reportUnusedDisableDirectives: 'off' },
    rules: { 'max-lines-per-function': ['warn', { max: MAX_FUNCTIE, skipBlankLines: true, skipComments: true }] },
  },
];

export function maakFunctiemeter(project: string) {
  const eslint = new ESLint({ cwd: project, overrideConfigFile: true, overrideConfig: instelling, ignore: false });
  return async (bestand: string, inhoud: string): Promise<Vondst[]> => {
    if (/\.test\.tsx?$/.test(bestand)) return [];
    const [uitslag] = await eslint.lintText(inhoud, { filePath: join(project, bestand) });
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
