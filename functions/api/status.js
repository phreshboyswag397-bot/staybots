import { json, getServers, botStats } from '../_lib.js';
export async function onRequestGet({ env }) {
  let bridgeError;
  try {
    const s = await botStats(env);
    return json({ operational: s.operational, shards: s.shards, avgLatency: s.avgLatency,
      uptime: s.uptime, cpu: s.cpu ?? null, memory: s.memory ?? null,
      totalGuilds: s.totalGuilds, totalUsers: s.totalUsers, history: s.history || [],
      source: 'gateway', checkedAt: s.checkedAt || Date.now() });
  } catch (e) { bridgeError = { message: e.message, ...(e.diag || {}) }; }
  try {
    const c = await getServers(env);
    if (!c) throw new Error('DISCORD_TOKEN not set');
    return json({ operational: true,
      shards: [{ id: 0, status: 'operational', latency: c.latency, servers: c.totalGuilds, users: c.totalUsers }],
      source: 'rest', checkedAt: Date.now(), bridgeError });
  } catch (e) { return json({ operational: false, error: e.message, shards: [], bridgeError }, { status: 502 }); }
}
