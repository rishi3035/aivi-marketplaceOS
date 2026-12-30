import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'

// Accept both the Next CLI flags and the host/port flags used by preview runners.
const args = process.argv
  .slice(2)
  .filter((x) => x !== '--strictPort')
  .map((x) => (x === '--host' ? '--hostname' : x))
const cli = createRequire(import.meta.url).resolve('next/dist/bin/next')
const server = spawn(process.execPath, [cli, 'dev', '--webpack', ...args], { stdio: 'inherit' })
for (const signal of ['SIGTERM', 'SIGINT']) process.on(signal, () => server.kill(signal))
server.on('exit', (code) => process.exit(code ?? 0))
