import { json, getBot, getServers, botStats } from '../_lib.js';

// One call for every number on the homepage.
export async function onRequestGet({ request, env }) {
  const bot = await getBot(env);
  const out = { name: bot.name, commands: 0, categories: 0, servers: null, users: null,
    latency: null, uptime: null, shards: null, online: false, source: null, checkedAt: Date.now() };
  try {
    const cats = await (await env.ASSETS.fetch(new URL('/commands.json', request.url))).json();
    out.categories = cats.length;
    out.commands = cats.reduce((n, c) => n + (c.cmds || []).filter(l => /^[a-z0-9]/.test(l)).length, 0);
  } catch {}
  try {
    const s = await botStats(env);
    Object.assign(out, { servers: s.totalGuilds ?? null, users: s.totalUsers ?? null, latency: s.avgLatency,
      uptime: s.uptime, shards: (s.shards || []).length || 1, online: !!s.operational, source: 'gateway' });
    if (s.commands) out.commands = s.commands;
  } catch {}
  if (out.servers == null) {
    try {
      const c = await getServers(env);
      if (c) Object.assign(out, { servers: c.totalGuilds, users: c.totalUsers, latency: c.latency,
        shards: c.shards, online: true, source: 'rest' });
    } catch {}
  }
  return json(out);
}
