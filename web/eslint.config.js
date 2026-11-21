import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'

export default [
  { ignores: ['dist'] },
  {
    files: ['**/*.{js,jsx}'],
    languageOptions: {
      ecmaVersion: 'latest',
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true }, sourceType: 'module' },
    },
    plugins: { 'react-hooks': reactHooks, 'react-refresh': reactRefresh },
    rules: {
      ...js.configs.recommended.rules,
      ...reactHooks.configs.recommended.rules,
      'no-unused-vars': ['error', { varsIgnorePattern: '^[A-Z_]', argsIgnorePattern: '^[A-Z_]' }],
      'react-refresh/only-export-components': 'off',
      // Halaman tidak boleh query tabel uang langsung; semua lewat src/api.
      'no-restricted-imports': [
        'error',
        {
          paths: [
            { name: '@supabase/supabase-js', message: 'Pakai fungsi di src/api, jangan Supabase langsung.' },
          ],
        },
      ],
    },
  },
  {
    // Satu-satunya tempat yang boleh menyentuh Supabase langsung.
    files: ['src/lib/supabase.js', 'src/api/**'],
    rules: { 'no-restricted-imports': 'off' },
  },
]
