import { build } from 'esbuild'
import { createRequire } from 'node:module'

const result = await build({
  absWorkingDir: process.cwd(),
  bundle: true,
  entryPoints: ['tests/agent-catalog.spec.ts'],
  format: 'cjs',
  logLevel: 'silent',
  platform: 'node',
  write: false,
})

const testModule = { exports: {} }
const require = createRequire(import.meta.url)
new Function('module', 'exports', 'require', result.outputFiles[0].text)(testModule, testModule.exports, require)
