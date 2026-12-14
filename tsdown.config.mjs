/**
 * Build the two halves of dsh-enhance with the DSH checkout's own toolchain.
 *
 * The browser half must be a `window.__ModuleLoader__.load({ id, factory })`
 * bundle whose factory receives the shared module table's `require`; that shape
 * is what the host's `/plugins` route serves and what the shell's module table
 * resolves `react`, `react-dom` and the Cordis baseline against. Everything
 * else is inlined, because a feature plugin may not request non-baseline
 * module-table rows.
 */
import { buildAppearanceStylesheet } from './src/client/surfaces/ds-bot/appearance.ts'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'

const mermaidRequire = createRequire(import.meta.resolve('mermaid'))
const browserUuid = join(dirname(mermaidRequire.resolve('uuid/package.json')), 'dist/esm-browser/index.js')

const EXTERNALS = [
  'react',
  'react/jsx-runtime',
  'react-dom',
  'react-dom/client',
  '@deepseek-ai/cordis',
  'zod',
  '@tanstack/react-virtual',
  '@deepseek-ai/dsh-client-store',
  '@deepseek-ai/dsh-client-ui-slots',
  '@deepseek-ai/dsh-client-ui-primitives',
  '@deepseek-ai/dsh-client-ui-dockkit',
]

export default [
  {
    name: 'dsh-enhance',
    entry: ['src/index.ts'],
    outDir: 'lib',
    format: ['esm'],
    platform: 'node',
    target: 'es2022',
    dts: false,
    clean: true,
    // Electron is the Host itself, not a dependency: only the desktop shell can
    // resolve it, and the import is made at call time behind a try/catch.
    external: ['electron'],
    outputOptions: { entryFileNames: 'index.js' },
  },
  {
    name: 'dsh-enhance (client)',
    alias: { uuid: browserUuid },
    entry: ['src/client/index.tsx'],
    outDir: 'lib',
    format: ['cjs'],
    platform: 'browser',
    target: 'es2022',
    jsx: 'automatic',
    dts: false,
    clean: false,
    external: EXTERNALS,
    outputOptions: {
      entryFileNames: 'client.js',
      codeSplitting: false,
      banner: 'window.__ModuleLoader__.load({ id: "dsh-enhance", factory: (require) => {',
      intro: 'var module = { exports: {} }; var exports = module.exports;',
      footer: 'return module.exports; } });',
    },
  },
  {
    name: 'dsh-enhance (DS Bot UI)',
    alias: { uuid: browserUuid },
    entry: ['src/client/ds-bot.ts'],
    outDir: 'lib',
    format: ['esm'],
    platform: 'browser',
    target: 'es2022',
    dts: false,
    clean: false,
    outputOptions: { entryFileNames: 'ds-bot.js', codeSplitting: false },
    plugins: [{
      name: 'ds-bot-appearance-css',
      generateBundle() {
        this.emitFile({ type: 'asset', fileName: 'ds-bot-appearance.css', source: buildAppearanceStylesheet() })
      },
    }],
  },
]
