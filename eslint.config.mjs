import eslint from '@eslint/js'
import tseslint from 'typescript-eslint'
import nextConfig from 'eslint-config-next'

export default tseslint.config(
  eslint.configs.recommended,
  ...tseslint.configs.recommended,
  nextConfig,
  {
    ignores: ['.next/', 'node_modules/', 'out/', 'build/', 'dist/', '*.config.*', '*.md'],
  },
  {
    rules: {
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
    },
  },
)
