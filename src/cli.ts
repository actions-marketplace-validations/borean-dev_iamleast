#!/usr/bin/env bun
import { readFileSync, writeFileSync, appendFileSync } from 'node:fs'
import { audit, fails, levels, type Level } from './engine/index.ts'
import { format, formats, type Format } from './engine/formats.ts'
import { serveMcp } from './mcp.ts'

const usage = `iamleast check <policy.json|-> [--format ${formats.join('|')}] [--fail-on ${levels.join('|')}] [--scope scope.json] [--account-id 123456789012] [--output path] [--summary path]
iamleast mcp`
const [command, file, ...args] = process.argv.slice(2)
try {
  if (command === 'mcp') serveMcp()
  else if (command === '--help' || command === '-h') console.log(usage)
  else if (command === '--version') console.log('1.0.0')
  else {
    if (command !== 'check' || !file) throw Error(usage)
    const flags = new Map<string, string>()
    for (let i = 0; i < args.length; i += 2) {
      if (!['--format','--fail-on','--scope','--account-id','--output','--summary'].includes(args[i]) || !args[i+1]) throw Error(usage)
      flags.set(args[i], args[i+1])
    }
    const kind = (flags.get('--format') ?? 'text') as Format
    const threshold = (flags.get('--fail-on') ?? 'high') as Level
    if (!formats.includes(kind) || !levels.includes(threshold)) throw Error(usage)
    const report = audit(readFileSync(file === '-' ? 0 : file, 'utf8'), {
      accountId: flags.get('--account-id'),
      scope: flags.has('--scope') ? JSON.parse(readFileSync(flags.get('--scope')!, 'utf8')) : undefined
    })
    const path = file === '-' ? 'stdin.json' : file
    const result = format(report, kind, path)
    if (flags.has('--output')) writeFileSync(flags.get('--output')!, result + '\n')
    else console.log(result)
    if (flags.has('--summary')) appendFileSync(flags.get('--summary')!, format(report, 'markdown', path) + '\n')
    if (fails(report.findings, threshold)) process.exitCode = 1
  }
} catch (err) {
  console.error('iamleast:', err instanceof Error ? err.message : 'Check failed')
  process.exitCode = 2
}
