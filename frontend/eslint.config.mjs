import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';

// Only warnings for now: the existing code still breaks some of these rules
const reactHooksRules = Object.fromEntries(
    Object.keys(reactHooks.configs.flat.recommended.rules).map(rule => [rule, 'warn'])
);

export default defineConfig(
    {
        files: ['**/*.{ts,tsx,mts}'],
        extends: [js.configs.recommended, tseslint.configs.recommended],
        rules: { '@typescript-eslint/consistent-type-imports': 'error' },
    },
    {
        files: ['src/**/*.{ts,tsx}'],
        plugins: { 'react-hooks': reactHooks },
        rules: reactHooksRules,
    }
);
