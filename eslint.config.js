import js from '@eslint/js'
import { defineConfig, globalIgnores } from 'eslint/config'
import tseslint from 'typescript-eslint'

export default defineConfig([
  globalIgnores(['dist', 'coverage', 'temp', 'demos', '.janissary']),
  js.configs.recommended,
  tseslint.configs.recommended,
])
