# IAMLeast

> Audit AWS IAM policies in CI for privilege escalation, wildcards, and over-scoped grants.

**Live Browser Tool, Rule Docs & Hosted Team Workspaces:** [https://iamleast.borean.dev](https://iamleast.borean.dev)

## Quick Start (CLI)

```bash
bun run src/cli.ts --help
```

## GitHub Action

```yaml
- uses: borean-dev/iamleast@v1
```

## Model Context Protocol (MCP) Server

Run natively over stdio under Node (`node` via the `.mcpb` Desktop Extension in Releases) or `bun run src/mcp.ts`:

- `audit_iam_policy`
- `rewrite_iam_least_privilege`

## Zero Dependencies

Pure TypeScript engine and MCP stdio server — zero runtime npm dependencies.

## License

MIT — © 2026 [Borea](https://borean.dev)
