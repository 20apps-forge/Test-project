# Activation & Startup Verification

There are no license keys or external activation steps. "Activation" means starting the Express + Vite server and verifying that both the API and UI respond cleanly.

## 1. Development Mode (Express + Vite Middleware)
```bash
npm run dev
```
Executes `tsx server.ts`:
- Mounts Express `/api/*` routes (`createApiApp()`).
- Attaches `vite.middlewares` in SPA middleware mode (`!isProd`).
- Listens on `http://0.0.0.0:3000` (or `process.env.PORT`).

## 2. Production Mode (Compiled `dist/` + Express)
Build once, then launch Express in production mode:
```bash
npm run build
npm start
```
`npm start` executes `NODE_ENV=production tsx server.ts`:
- Serves static files from `dist/` and falls back to `dist/index.html` for non-API routes.
- Serves all `/api/*` endpoints from the same Express process.

## 3. Verify Server Readiness
Check the health endpoint in a browser or terminal:
```bash
curl http://localhost:3000/api/health
```
Expected HTTP `200` JSON response:
```json
{
  "ok": true,
  "service": "messenger-clone-api",
  "timestamp": "2026-..."
}
```
Open `http://localhost:3000` in your browser to confirm:
1. Top navigation bar (`Home`, `Video`, `Friends`, `Marketplace`, `Gaming`, `Menu`, `Notifications, 13 unread`, `Account profile`) renders.
2. Left `Chats` sidebar lists the 9 seeded conversations with `Ahmed Mahmoud HAmmad` active on desktop.
3. On startup, the client hydrates live state from `GET /api/chats` and `GET /api/workspace/tasks`.
