import { json, getServers } from '../_lib.js';
export async function onRequestGet({ env }) {
  try {
    const c = await getServers(env);
    if (!c) return json({ servers: [], error: 'DISCORD_TOKEN not set' }, { status: 503 });
    return json({ servers: c.servers, totalGuilds: c.totalGuilds, totalUsers: c.totalUsers });
  } catch (e) { return json({ error: e.message, servers: [] }, { status: 502 }); }
}
