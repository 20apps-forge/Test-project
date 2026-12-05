# Developer Documentation — `messenger-clone`

Technical reference, API discovery, architecture, configuration schema, integration patterns, and deployment engineering for **`messenger-clone`** (`1.0.0`, `"private": true`).

This codebase is a dual-runtime **React 19 + TypeScript + Tailwind CSS v4** web application backed by a shared **Web Standard API engine (`src/core/apiEngine.ts`)** that runs identically on:
- **Local / Node.js Express (`server.ts`)** — single-origin full-stack runtime serving `/api/*` and Vite dev middleware (or static `dist/` in production).
- **Cloudflare Pages & Cloudflare Pages Functions (`functions/api/[[path]].ts`)** — edge Workers deployment built via Vite (`dist/`) and Wrangler.

---

## Documentation Map

| Section | Focus | Entry Link |
| :--- | :--- | :--- |
| **Getting Started** | Verified runtime requirements, Bun/npm installation, environment setup, and tested quickstarts | [`getting-started/index.md`](./getting-started/index.md) |
| **Developer Guides** | Entry/Target routing, timed popups, hybrid profile generation, `App.Config` patches, and Cloudflare/Node integration | [`guides/index.md`](./guides/index.md) |
| **API Reference** | Public TypeScript modules, exported functions/hooks/components, TypeScript interfaces/unions, and `/api/*` HTTP contracts | [`api/index.md`](./api/index.md) |
| **Architecture** | System topology, Mermaid execution flows, reducer state machine, and page-isolated component design | [`architecture/overview.md`](./architecture/overview.md) |
| **Technical Reference** | Complete `App.Config` schema, URL overrides, exact dependency matrix, runtime compatibility, and glossary | [`reference/index.md`](./reference/index.md) |
| **Development** | Local dev workflows, automated test runner (`127/127` tests across `16` suites), debugging, contribution rules, and Cloudflare release builds | [`development/local-setup.md`](./development/local-setup.md) |
| **Help** | Verified error codes, troubleshooting playbooks, and technical FAQ | [`help/troubleshooting.md`](./help/troubleshooting.md) |
| **QA & Audit Report** | Full forensic module-to-doc coverage matrix, executed example verification, and unverified/open items | [`coverage-and-qa-report.md`](./coverage-and-qa-report.md) |

---

## Governance & Inventory

- [`README.md`](./README.md) — Folder purpose, accuracy rules, and maintenance workflow.
- [`MANIFEST.md`](./MANIFEST.md) — Complete directory and file inventory for `docs/`.
