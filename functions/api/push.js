import { json } from '../_lib.js';
// The bot sends its live stats + per-server dashboard data here (see bot-stats-push.js).
// Everything is stored in ONE KV write per push to stay inside Cloudflare's free limits.
const num = v => Math.max(0, Math.floor(+v || 0));
const str = (v, n) => String(v == null ? '' : v).slice(0, n);
const TYPES = new Set(['ban','unban','join','leave','mute','unmute','boost','voice_join','voice_leave','voice_move','msg_delete','channel_add','channel_del','role_add','role_del']);
export async function onRequestPost({ request, env }) {
  if (!env.STATS_SECRET || request.headers.get('x-stats-secret') !== env.STATS_SECRET) return json({ error: 'unauthorized' }, { status: 401 });
  if (!env.STATS_KV) return json({ error: 'STATS_KV binding missing' }, { status: 500 });
  let s; try { s = await request.json(); } catch { return json({ error: 'bad json' }, { status: 400 }); }
  const guilds = {};
  for (const g of (Array.isArray(s.guilds) ? s.guilds : []).slice(0, 200)) {
    const id = str(g.id, 25); if (!/^\d{15,25}$/.test(id)) continue;
    const icon = typeof g.icon === 'string' && g.icon.startsWith('https://cdn.discordapp.com/icons/') ? str(g.icon, 200) : null;
    guilds[id] = {
      id, name: str(g.name, 100), icon, members: num(g.members), channels: num(g.channels), roles: num(g.roles),
      voiceActive: num(g.voiceActive), boosts: num(g.boosts),
      recent: (Array.isArray(g.recent) ? g.recent : []).slice(0, 25)
        .filter(e => e && TYPES.has(e.type)).map(e => ({ t: num(e.t), type: e.type, text: str(e.text, 200) })),
    };
  }
  const clean = {
    operational: !!s.operational, avgLatency: num(s.avgLatency),
    totalGuilds: num(s.totalGuilds), totalUsers: num(s.totalUsers), uptime: num(s.uptime), commands: num(s.commands) || null,
    shards: (Array.isArray(s.shards) ? s.shards : []).slice(0, 64).map(x => ({
      id: num(x.id), status: x.status === 'operational' ? 'operational' : 'degraded',
      latency: num(x.latency), servers: num(x.servers), users: num(x.users) })),
    guilds, checkedAt: Date.now(), receivedAt: Date.now(),
  };
  await env.STATS_KV.put('stats', JSON.stringify(clean));
  return json({ ok: true });
}
