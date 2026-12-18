import { createInterface } from 'node:readline'
import { pathToFileURL } from 'node:url'
import { audit, PolicyError } from './engine/index.ts'
import { record } from './engine/parser.ts'

const inputSchema = { type: 'object', required: ['policy'], properties: {
  policy: { description: 'AWS IAM identity or trust policy', oneOf: [{type:'object'}, {type:'string'}] },
  accountId: { type:'string', pattern:'^[0-9]{12}$' },
  scope: { type:'object', description:'Approved concrete ARNs keyed by lambda:CreateFunction, s3:GetObject, kms:Decrypt, sts:AssumeRole or secretsmanager:GetSecretValue', additionalProperties:{type:'string'} }
} }
const tools = [
  { name: 'audit_iam_policy', description: 'Find risky IAM grants and potential escalation paths without contacting AWS.', inputSchema },
  { name: 'rewrite_iam_least_privilege', description: 'Propose a reduced policy, preserving denies and removing unapproved risks. Review before deployment.', inputSchema }
]
const versions = ['2025-11-25','2025-06-18','2025-03-26','2024-11-05']
function dispatch(req: unknown) {
  const envelope = { jsonrpc: '2.0', id: record(req) ? req.id ?? null : null }
  function error(code: number, message: string) { return { ...envelope, error: { code, message } } }
  if (!record(req) || req.jsonrpc !== '2.0' || typeof req.method !== 'string') return error(-32600, 'Invalid request')
  if (!('id' in req)) return
  const params = record(req.params) ? req.params : {}
  let result
  switch (req.method) {
    case 'initialize':
      result = { protocolVersion: versions.find(v=>v===params.protocolVersion) ?? versions[0], capabilities: { tools: {} }, serverInfo: { name:'iamleast', version:'1.0.0' } }
      break
    case 'ping': result = {}; break
    case 'tools/list': result = { tools }; break
    case 'tools/call': {
      if (!tools.some(t => t.name === params?.name) || !record(params.arguments)) return error(-32602, 'Unknown tool or invalid arguments')
      try {
        const report = audit(params.arguments.policy, params.arguments)
        const value = params.name === tools[0].name ? report : { rewrite: report.rewrite, notes: report.notes }
        result = { content: [{ type:'text', text: JSON.stringify(value) }], structuredContent: value }
      } catch (e) {
        result = { isError:true, content:[{ type:'text', text: e instanceof PolicyError ? e.message : 'Invalid policy' }] }
      }
      break
    }
    default: return error(-32601, 'Method not found')
  }
  return { ...envelope, result }
}
export function serveMcp() {
  const lines = createInterface({ input:process.stdin, crlfDelay:Infinity })
  lines.on('line', line => {
    let request
    try { request = JSON.parse(line) } catch {
      console.log(JSON.stringify({ jsonrpc:'2.0', id:null, error:{code:-32700, message:'Parse error'} }))
      return
    }
    const response = dispatch(request)
    if (response) console.log(JSON.stringify(response))
  })
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) serveMcp()
