// Shared helpers for the Cloudflare Pages Functions.
// Files starting with "_" are not turned into routes.
//
// Environment variables (Cloudflare → Pages project → Settings → Variables and Secrets):
//   DISCORD_TOKEN   (secret) bot token: stats, server list, name + avatar
//   CLIENT_ID       OAuth client id (optional, read from the token if blank)
//   CLIENT_SECRET   (secret) OAuth client secret: dashboard login
//   BASE_URL        https://staybot.one
//   SESSION_SECRET  (secret) long random string that signs login cookies
//   SUPPORT_URL     support server invite
//   INVITE_PERMS    permissions for the add-bot link (default 8)
//   BOT_STATS_URL   optional PUBLIC url of the bot bridge, e.g. https://stats.staybot.one/stats
//   STATS_SECRET    (secret) shared secret for the bot bridge

export const API = 'https://discord.com/api/v10';

export const json = (data, init = {}) =>
  new Response(JSON.stringify(data), {
    ...init,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...(init.headers || {}) },
  });

export const redirect = (url, headers = {}) =>
  new Response(null, { status: 302, headers: { Location: url, ...headers } });

// ── Discord REST (bot) ────────────────────────────────────
export async function discord(env, route) {
  const t0 = Date.now();
  const res = await fetch(API + route, {
    headers: { Authorization: 'Bot ' + env.DISCORD_TOKEN, 'User-Agent': 'DiscordBot (https://breathebot.best, 1.0) breathe-site' },
  });
  const latency = Date.now() - t0;
  if (!res.ok) throw new Error('Discord API ' + res.status + ' on ' + route);
  return { data: await res.json(), latency };
}

// Small edge cache so every visitor doesn't hit Discord (keeps us far from rate limits).
// Cache keys include a fingerprint of the bot token, so switching DISCORD_TOKEN
// to another bot takes effect immediately instead of serving the old bot's data.
async function tokenTag(env) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(env.DISCORD_TOKEN || ''));
  return [...new Uint8Array(d)].slice(0, 6).map(b => b.toString(16).padStart(2, '0')).join('');
}
async function cached(key, ttlSec, producer, env) {
  const cache = caches.default;
  const req = new Request('https://cache.stay.internal/' + key + (env ? '-' + (await tokenTag(env)) : ''));
  const hit = await cache.match(req);
  if (hit) return hit.json();
  const value = await producer();
  await cache.put(req, new Response(JSON.stringify(value), {
    headers: { 'content-type': 'application/json', 'cache-control': 'public, max-age=' + ttlSec },
  }));
  return value;
}

export function getBot(env) {
  if (!env.DISCORD_TOKEN) return Promise.resolve({ id: env.CLIENT_ID || null, name: 'breathe', avatar: null });
  return cached('bot-v2', 600, async () => {
    try {
      const { data: u } = await discord(env, '/users/@me');
      const ext = u.avatar && u.avatar.startsWith('a_') ? 'gif' : 'png';
      return {
        id: u.id, name: u.global_name || u.username,
        avatar: u.avatar ? `https://cdn.discordapp.com/avatars/${u.id}/${u.avatar}.${ext}` : null,
      };
    } catch { return { id: env.CLIENT_ID || null, name: 'breathe', avatar: null }; }
  }, env);
}

export async function clientId(env) {
  return env.CLIENT_ID || (await getBot(env)).id;
}

export function getServers(env) {
  if (!env.DISCORD_TOKEN && !env.STATS_KV) return Promise.resolve(null);
  return cached('servers-v3', 60, async () => {
    // 1) Every server the bot itself reports (it pushes them every 2 minutes, straight
    //    from Discord's gateway, so this is the full and current list).
    const byId = new Map();
    let pushedGuilds = 0, pushedUsers = 0;
    try {
      const s = env.STATS_KV && await env.STATS_KV.get('stats', 'json');
      if (s && Date.now() - (s.receivedAt || 0) < 30 * 60000) {
        pushedGuilds = s.totalGuilds || 0; pushedUsers = s.totalUsers || 0;
        for (const g of Object.values(s.guilds || {})) {
          if (g && g.id) byId.set(g.id, { id: g.id, name: g.name || '', members: g.members || 0, icon: g.icon || null });
        }
      }
    } catch {}
    // 2) Discord's REST list. It can come back short (it has been returning far fewer
    //    servers than the bot is in), so it only fills in servers the bot didn't send.
    let latency = 0, shards = null;
    if (env.DISCORD_TOKEN) {
      try {
        let after = null;
        for (let page = 0; page < 25; page++) {
          const r = await discord(env, '/users/@me/guilds?with_counts=true&limit=200' + (after ? '&after=' + after : ''));
          latency = r.latency;
          for (const g of r.data) {
            if (byId.has(g.id)) continue;
            byId.set(g.id, {
              id: g.id, name: g.name, members: g.approximate_member_count || 0,
              icon: g.icon ? `https://cdn.discordapp.com/icons/${g.id}/${g.icon}.${g.icon.startsWith('a_') ? 'gif' : 'png'}?size=128` : null,
            });
          }
          if (r.data.length < 200) break;
          after = r.data[r.data.length - 1].id;
        }
      } catch {}
      try { shards = (await discord(env, '/gateway/bot')).data.shards; } catch {}
    }
    const all = [...byId.values()];
    return {
      totalGuilds: Math.max(all.length, pushedGuilds),
      totalUsers: Math.max(all.reduce((n, g) => n + (g.members || 0), 0), pushedUsers),
      latency, shards,
      ids: all.map(g => g.id),
      servers: all
        .filter(g => g.members >= 50)
        .sort((x, y) => y.members - x.members)
        .map(g => ({ name: g.name, members: g.members, icon: g.icon })),
    };
  }, env);
}

// ── live stats from the bot ────────────────────────────────
// The bot POSTs its stats to /api/push every ~2 min; they're stored in the
// STATS_KV namespace. Falls back to BOT_STATS_URL (a reachable bridge) if set.
export async function botStats(env) {
  if (env.STATS_KV) {
    const s = await env.STATS_KV.get('stats', 'json');
    if (s && Date.now() - (s.receivedAt || 0) < 6 * 60000) return s;
    if (!env.BOT_STATS_URL) throw Object.assign(new Error(s ? 'bot stats are stale (bot offline?)' : 'bot has not pushed stats yet'), { diag: { stage: 'push' } });
  }
  if (!env.BOT_STATS_URL) throw Object.assign(new Error('no bot stats configured'), { diag: { stage: 'config' } });
  const headers = env.STATS_SECRET ? { 'x-stats-secret': env.STATS_SECRET } : {};
  let res;
  try { res = await fetch(env.BOT_STATS_URL, { headers, signal: AbortSignal.timeout(6000) }); }
  catch (e) { throw Object.assign(new Error('fetch failed: ' + e.message), { diag: { url: env.BOT_STATS_URL, stage: 'fetch' } }); }
  if (!res.ok) throw Object.assign(new Error('bot stats HTTP ' + res.status), { diag: { url: env.BOT_STATS_URL, status: res.status } });
  return res.json();
}
export const bridgeBase = env => (env.BOT_STATS_URL || '').replace(/\/stats\/?$/, '');
export const bridgeHeaders = env => (env.STATS_SECRET ? { 'x-stats-secret': env.STATS_SECRET } : {});

// ── signed-cookie sessions (Web Crypto HMAC) ───────────────
const enc = new TextEncoder();
const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64uStr = s => b64u(enc.encode(s));
const fromB64u = s => {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
  return new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0)));
};
async function hmac(env, data) {
  if (!env.SESSION_SECRET) throw new Error('SESSION_SECRET is not set');
  const key = await crypto.subtle.importKey('raw', enc.encode(env.SESSION_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64u(await crypto.subtle.sign('HMAC', key, enc.encode(data)));
}
export async function sign(env, obj) {
  const data = b64uStr(JSON.stringify(obj));
  return data + '.' + (await hmac(env, data));
}
export async function getSession(request, env) {
  const raw = (request.headers.get('Cookie') || '').split(';').map(s => s.trim()).find(s => s.startsWith('stay_sess='));
  if (!raw) return null;
  const [data, mac] = decodeURIComponent(raw.slice('stay_sess='.length)).split('.');
  if (!data || !mac) return null;
  try {
    if ((await hmac(env, data)) !== mac) return null;
    const obj = JSON.parse(fromB64u(data));
    if (obj.exp && Date.now() > obj.exp) return null;
    return obj;
  } catch { return null; }
}
export async function sessionCookie(env, obj) {
  const secure = (env.BASE_URL || '').startsWith('https') ? '; Secure' : '';
  return 'stay_sess=' + encodeURIComponent(await sign(env, obj)) + '; HttpOnly; Path=/; SameSite=Lax; Max-Age=604800' + secure;
}

export function redirectUri(request, env) {
  // send people back to the address they came from (breathebot.best or staybot.one)
  const here = new URL(request.url);
  if (here.protocol === 'https:' && /(^|\.)(breathebot\.best|staybot\.one)$/.test(here.hostname)) return here.origin + '/auth/callback';
  if (env.BASE_URL) return env.BASE_URL.replace(/\/$/, '') + '/auth/callback';
  return new URL('/auth/callback', request.url).toString();
}

export async function userManages(request, env, guildId) {
  const s = await getSession(request, env);
  return !!(s && s.user && (s.guilds || []).some(g => g.id === guildId));
}
