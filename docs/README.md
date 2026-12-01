# `docs/` — Developer Documentation Suite

## Purpose
`docs/` is the authoritative, Git-tracked **Developer Documentation Suite** for **`messenger-clone`**. It documents verified public TypeScript APIs, HTTP/Edge endpoints, configuration schemas, internal architecture, testing infrastructure, and dual-runtime deployment (Node.js Express + Cloudflare Pages & Functions).

## Accuracy & Maintenance Rules (`/AGENTS.md` + Zero-Hallucination Contract)
1. **Source Code Is Truth:** Every exported symbol, function signature, interface, HTTP status code, error `code`, CLI script, dependency version, and file path must match live source files (`src/`, `functions/`, `server.ts`, `package.json`, `vite.config.ts`, `wrangler.toml`).
2. **Public vs. Internal Separation:** Clearly distinguish supported public module exports and HTTP contracts from internal reducer state or UI layout helpers.
3. **No Fabricated Capabilities:** Document partially implemented or static placeholder controls honestly, and mark any unverified environment/deployment step explicitly.
4. **Directory Governance:** Every directory and subdirectory under `docs/` must contain both `README.md` and `MANIFEST.md` synchronized whenever files are added, renamed, or removed.

## Directory Map
- [`getting-started/`](./getting-started/index.md) — Prerequisites, installation, and executable quickstart examples.
- [`guides/`](./guides/index.md) — Usage patterns, dynamic routing/popup extension, configuration overrides, and Edge/Express integration.
- [`api/`](./api/index.md) — Complete public TypeScript module, function, type, and HTTP/Cloudflare Function API reference.
- [`architecture/`](./architecture/overview.md) — System architecture, module graph, Mermaid lifecycles, and internal systems.
- [`reference/`](./reference/index.md) — Configuration keys, exact dependencies, runtime compatibility, and technical glossary.
- [`development/`](./development/local-setup.md) — Local development, test suite (`node:test` + `tsx`), debugging, contributing, and Cloudflare release workflow.
- [`help/`](./help/troubleshooting.md) — Error codes, diagnostics, and technical FAQ.
