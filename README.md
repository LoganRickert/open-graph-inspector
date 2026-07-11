# Open Graph Inspector

Open Graph Inspector is a free, open-source checker for Open Graph and Twitter Card tags. Use it to preview how a link will look on Facebook, X, LinkedIn, WhatsApp, and Discord, and to inspect the raw meta tags behind those previews.

Localhost and private network URLs are allowed on purpose, so you can test apps running on your machine.

Licensed under the [MIT License](LICENSE).

![Open Graph Inspector](open-graph-inspector.jpg)

## Stack

- **pnpm** workspace monorepo
- **backend:** Fastify + TypeScript + cheerio
- **frontend:** Vite + React + TypeScript + lucide-react
- Ports: frontend `3000`, backend `8000`

## Prerequisites

- Node.js 22+
- pnpm 10+ (`corepack enable`)
- Docker (optional, for Compose)

## Local development

```bash
pnpm install
pnpm dev
```

- App: http://localhost:3000
- API: http://localhost:8000/api/health

Or run services separately:

```bash
pnpm dev:backend
pnpm dev:frontend
```

The Vite dev server proxies `/api` to `http://localhost:8000`.

## Docker

### Local Compose

```bash
docker compose up --build
```

App and API are served from one container on http://localhost:3000

### Published image (GHCR)

Pushes to `main`/`master`, version tags (`v*`), and manual workflow runs publish a single image to GitHub Container Registry:

- `ghcr.io/loganrickert/open-graph-inspector:latest`

The workflow also builds on pull requests (without pushing) and attaches build provenance attestations on publish.

```bash
docker pull ghcr.io/loganrickert/open-graph-inspector:latest
docker run --rm -p 3000:3000 ghcr.io/loganrickert/open-graph-inspector:latest
```

### Inspecting host apps from Docker

The container includes `host.docker.internal`. To inspect a server on your host machine, use that hostname instead of `localhost`:

```text
http://host.docker.internal:5173
```

When running the backend natively (not in Docker), plain `http://localhost:...` works.

## API

### `GET /api/health`

Returns `{ "ok": true }`.

### `POST /api/inspect`

Request:

```json
{ "url": "https://example.com" }
```

Response includes:

- `og`, `twitter`, `html` tag groups
- `resolved` fallback values for previews
- `warnings` for missing or weak tags
- `raw_tags` for the Code tab

Only `http` and `https` schemes are accepted. Private and loopback hosts are not blocked.

## Standards

- [Open Graph protocol](https://ogp.me/) (`og:*`)
- Twitter Cards (`twitter:*`, with OG fallback on X)
- Discord and WhatsApp use Open Graph (Discord does not read `twitter:image`)

## Scripts

| Script | Description |
| --- | --- |
| `pnpm dev` | Run backend and frontend together |
| `pnpm build` | Build both packages |
| `pnpm --filter backend start` | Start compiled backend |
