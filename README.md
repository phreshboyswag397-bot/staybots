# stay — website (Cloudflare Pages)

The site for the **stay** Discord bot. It runs entirely on Cloudflare as a Worker: pages are static files in `public/`,
and the live stats, the invite link and the dashboard login are handlers in `functions/`, routed by `worker.js`.

```
public/       every page, styles, images, commands.json, docs-config.json, changelogs.json
functions/    /api/stats, /api/status, /api/servers, /avatar, /invite, /support, /auth/*, ...
bot-stats-endpoint.js   optional bridge to paste into the bot (uptime + exact ping)
``` 

## Deploy (GitHub → Cloudflare Worker)
This repo is a **Cloudflare Worker** (`worker.js`) that serves `public/` as static assets and handles
`/api/*`, `/avatar`, `/invite`, `/support`, `/auth/*` and `/dashboard/<id>` itself.

1. Cloudflare → **DNS → Records**: delete any `A`, `AAAA` or `CNAME` record named `staybot.one` (`@`).
2. Workers & Pages → **staybot** → Settings → **Build**: connect this GitHub repo, build command empty,
   deploy command `npx wrangler deploy`.
3. **Settings → Variables and Secrets** (add as *Secret* where marked), then redeploy:

| Name | Type | Value |
|------|------|-------|
| `DISCORD_TOKEN` | Secret | bot token |
| `CLIENT_ID` | Text | your application id |
| `CLIENT_SECRET` | Secret | OAuth2 client secret |
| `SESSION_SECRET` | Secret | long random string |
| `BASE_URL` | Text | `https://staybot.one` |
| `SUPPORT_URL` | Text | `https://discord.gg/staybot` |
| `INVITE_PERMS` | Text | `8` |
| `BOT_STATS_URL` | Text | optional, public bridge url ending in `/stats` |
| `STATS_SECRET` | Secret | optional, same value as in the bot's env |

`wrangler.toml` attaches `staybot.one` as a **custom domain**, so every path goes to the Worker.
Discord Developer Portal → **OAuth2 → Redirects** → add `https://staybot.one/auth/callback`.

Every push to GitHub redeploys automatically.

## Where the stats come from
- **Servers, users, shards, ping** — Discord's API with `DISCORD_TOKEN`, cached for 60s at the edge.
- **Uptime + the bot's own gateway ping** — only from the bridge (`bot-stats-endpoint.js`), which must be
  reachable from the internet (Cloudflare can't see `localhost` on the bot's machine).
- **Commands** — `public/commands.json`. When the bot's commands change, copy its `commands.json` here and push.

## Test on your PC (optional)
```bash
npm install
copy .dev.vars.example .dev.vars   # fill it in, never commit it
npm run dev                        # → http://localhost:8787
```
