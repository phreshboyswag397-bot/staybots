import { json } from '../_lib.js';
// The bot sends its live stats here (see bot-stats-push.js).
export async function onRequestPost({ request, env }) {
  if (!env.STATS_SECRET || request.headers.get('x-stats-secret') !== env.STATS_SECRET) return json({ error: 'unauthorized' }, { status: 401 });
  if (!env.STATS_KV) return json({ error: 'STATS_KV binding missing' }, { status: 500 });
  let s; try { s = await request.json(); } catch { return json({ error: 'bad json' }, { status: 400 }); }
  const clean = {
    operational: !!s.operational, avgLatency: Math.max(0, +s.avgLatency || 0),
    totalGuilds: +s.totalGuilds || 0, totalUsers: +s.totalUsers || 0, uptime: +s.uptime || 0,
    commands: +s.commands || null,
    shards: (Array.isArray(s.shards) ? s.shards : []).slice(0, 64).map(x => ({
      id: +x.id || 0, status: x.status === 'operational' ? 'operational' : 'degraded',
      latency: +x.latency || 0, servers: +x.servers || 0, users: +x.users || 0 })),
    checkedAt: Date.now(), receivedAt: Date.now(),
  };
  await env.STATS_KV.put('stats', JSON.stringify(clean));
  return json({ ok: true });
}
