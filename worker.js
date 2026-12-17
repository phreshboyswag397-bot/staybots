// Cloudflare Worker entry: routes dynamic paths to the handlers in functions/,
// everything else is served from public/ by the static-assets binding.
import * as stats from './functions/api/stats.js';
import * as servers from './functions/api/servers.js';
import * as status from './functions/api/status.js';
import * as bot from './functions/api/bot.js';
import * as config from './functions/api/config.js';
import * as me from './functions/api/me.js';
import * as guildEvents from './functions/api/guild/[id]/events.js';
import * as avatar from './functions/avatar.js';
import * as favicon from './functions/favicon.js';
import * as invite from './functions/invite.js';
import * as support from './functions/support.js';
import * as privacy from './functions/privacy.js';
import * as terms from './functions/terms.js';
import * as authDiscord from './functions/auth/discord.js';
import * as authCallback from './functions/auth/callback.js';
import * as authLogout from './functions/auth/logout.js';
import * as dashboardId from './functions/dashboard/[id].js';
import { json, userManages } from './functions/_lib.js';

// ── dashboard data lives here (one file, easy to update) ──
// The bot sends its live stats + per-server dashboard data here (see bot-stats-push.js).
// Everything is stored in ONE KV write per push to stay inside Cloudflare's free limits.
const num = v => Math.max(0, Math.floor(+v || 0));
const str = (v, n) => String(v == null ? '' : v).slice(0, n);
const TYPES = new Set(['ban','unban','join','leave','mute','unmute','boost','voice_join','voice_leave','voice_move','msg_delete','channel_add','channel_del','role_add','role_del']);
async function pushPost({ request, env }) {
  if (!env.STATS_SECRET || request.headers.get('x-stats-secret') !== env.STATS_SECRET) return json({ error: 'unauthorized' }, { status: 401 });
  if (!env.STATS_KV) return json({ error: 'STATS_KV binding missing' }, { status: 500 });
  let s; try { s = await request.json(); } catch { return json({ error: 'bad json' }, { status: 400 }); }
  const guilds = {};
  for (const g of (Array.isArray(s.guilds) ? s.guilds : []).slice(0, 5000)) {
    const id = str(g.id, 25); if (!/^\d{15,25}$/.test(id)) continue;
    const icon = typeof g.icon === 'string' && g.icon.startsWith('https://cdn.discordapp.com/icons/') ? str(g.icon, 200) : null;
    guilds[id] = {
      id, name: str(g.name, 100), icon, members: num(g.members), channels: num(g.channels), roles: num(g.roles),
      voiceActive: num(g.voiceActive), boosts: num(g.boosts),
      recent: (Array.isArray(g.recent) ? g.recent : []).slice(0, 25)
        .filter(e => e && TYPES.has(e.type)).map(e => ({ t: num(e.t), type: e.type, text: str(e.text, 200) })),
    };
  }
  // a short history for the status page's little graphs (kept inside the same
  // KV value, so it's still one write per push)
  let prev = null; try { prev = await env.STATS_KV.get('stats', 'json'); } catch {}
  const cpu = s.cpu == null || !isFinite(+s.cpu) ? null : Math.round(Math.max(0, +s.cpu) * 10) / 10;
  const memory = s.memory == null ? null : num(s.memory);
  const point = { t: Date.now(), lat: num(s.avgLatency), srv: num(s.totalGuilds), usr: num(s.totalUsers), up: num(s.uptime), cpu, mem: memory };
  const history = [...(prev && Array.isArray(prev.history) ? prev.history : []), point].slice(-72);
  const clean = {
    operational: !!s.operational, avgLatency: num(s.avgLatency), cpu, memory, history,
    totalGuilds: num(s.totalGuilds), totalUsers: num(s.totalUsers), uptime: num(s.uptime), commands: num(s.commands) || null,
    shards: (Array.isArray(s.shards) ? s.shards : []).slice(0, 64).map(x => ({
      id: num(x.id), status: x.status === 'operational' ? 'operational' : 'degraded',
      latency: num(x.latency), servers: num(x.servers), users: num(x.users) })),
    guilds, checkedAt: Date.now(), receivedAt: Date.now(),
  };
  await env.STATS_KV.put('stats', JSON.stringify(clean));
  return json({ ok: true });
}

// One server's snapshot + recent activity, from the data the bot pushes every 2 minutes.
async function guildGet({ request, env, params }) {
  if (!(await userManages(request, env, params.id))) return json({ error: 'forbidden' }, { status: 403 });
  if (!env.STATS_KV) return json({ error: 'Stats storage is not set up yet.' }, { status: 503 });
  const s = await env.STATS_KV.get('stats', 'json');
  if (!s || !s.guilds) return json({ error: 'The bot has not sent any server data yet.' }, { status: 503 });
  const g = s.guilds[params.id];
  if (!g) return json({ error: 'breathe is not in this server yet.' }, { status: 404 });
  const { recent, ...guild } = g;
  return json({ guild, recent: recent || [], updatedAt: s.receivedAt, stale: Date.now() - (s.receivedAt || 0) > 6 * 60000 });
}

const push = { onRequestPost: pushPost };
const guild = { onRequestGet: guildGet };

const ROUTES = [
  [/^\/api\/stats\/?$/, stats],
  [/^\/api\/push\/?$/, push],
  [/^\/api\/servers\/?$/, servers],
  [/^\/api\/status\/?$/, status],
  [/^\/api\/bot\/?$/, bot],
  [/^\/api\/config\/?$/, config],
  [/^\/api\/me\/?$/, me],
  [/^\/api\/guild\/(?<id>\d+)\/events\/?$/, guildEvents],
  [/^\/api\/guild\/(?<id>\d+)\/?$/, guild],
  [/^\/avatar\/?$/, avatar],
  [/^\/favicon\.svg$/, favicon],
  [/^\/invite\/?$/, invite],
  [/^\/support\/?$/, support],
  [/^\/privacy\/?$/, privacy],
  [/^\/terms\/?$/, terms],
  [/^\/auth\/discord\/?$/, authDiscord],
  [/^\/auth\/callback\/?$/, authCallback],
  [/^\/auth\/logout\/?$/, authLogout],
  [/^\/dashboard\/(?<id>\d+)\/?$/, dashboardId],
];

export default {
  async fetch(request, env, ctx) {
    const { pathname } = new URL(request.url);
    for (const [re, mod] of ROUTES) {
      const m = pathname.match(re);
      if (!m) continue;
      const handler = request.method === 'POST' ? mod.onRequestPost : (request.method === 'GET' || request.method === 'HEAD') ? mod.onRequestGet : null;
      if (!handler) return new Response('Method not allowed', { status: 405 });
      return handler({ request, env, params: m.groups || {}, waitUntil: ctx.waitUntil.bind(ctx) });
    }
    return env.ASSETS.fetch(request);
  },
};
