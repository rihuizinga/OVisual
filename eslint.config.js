import js from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const verbied = (...patterns) => ({
  'no-restricted-imports': ['error', { patterns }],
});

const geenServer = {
  group: ['**/server/**'],
  message: 'De app praat met de server via /api, niet via een import.',
};

export default tseslint.config(
  { ignores: ['dist', 'coverage', '.claude', '.huiskamer'] },
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    rules: {
      'max-lines': ['error', { max: 300 }],
      'max-lines-per-function': ['error', { max: 60, skipBlankLines: true, skipComments: true }],
      'max-len': ['error', { code: 140 }],
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    extends: [reactHooks.configs.flat.recommended],
    languageOptions: { globals: globals.browser },
  },
  {
    // app/ verbindt features, maar alleen via hun index.ts.
    files: ['src/app/**/*.{ts,tsx}', 'src/main.tsx'],
    rules: verbied(geenServer, {
      group: ['@/features/*/*', '**/../features/**'],
      message: "Importeer een feature via zijn index: '@/features/<naam>'.",
    }),
  },
  {
    // Features kennen elkaar niet.
    files: ['src/features/**/*.{ts,tsx}'],
    rules: verbied(
      geenServer,
      {
        group: ['@/features/**', '@/app/**', '../**'],
        message:
          'Features importeren niet uit elkaar of uit app/. ' +
          "Binnen de feature: './'. Gedeelde code: '@/components', '@/lib' of '@/services'.",
      },
      {
        group: ['@/services/ov/mock/**', '@/services/ov/api/**'],
        message: "Gebruik '@/services/ov/ovService', niet rechtstreeks een databron.",
      },
    ),
  },
  {
    // Gedeelde code weet niets van features.
    files: ['src/{components,lib,services}/**/*.{ts,tsx}'],
    rules: verbied(geenServer, {
      group: ['**/features/**', '**/app/**'],
      message: 'Gedeelde code mag niet afhangen van features/ of app/.',
    }),
  },
  {
    // In tests houdt een groepje bij elkaar horende gevallen samen.
    files: ['**/*.test.{ts,tsx}'],
    rules: { 'max-lines-per-function': 'off' },
  },
  {
    files: ['server/**/*.ts', 'scripts/**/*.ts', '*.{js,ts}'],
    languageOptions: { globals: globals.node },
  },
);
