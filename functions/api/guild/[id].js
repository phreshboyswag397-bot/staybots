import { json, userManages } from '../../_lib.js';
// One server's snapshot + recent activity, from the data the bot pushes every 2 minutes.
export async function onRequestGet({ request, env, params }) {
  if (!(await userManages(request, env, params.id))) return json({ error: 'forbidden' }, { status: 403 });
  if (!env.STATS_KV) return json({ error: 'Stats storage is not set up yet.' }, { status: 503 });
  const s = await env.STATS_KV.get('stats', 'json');
  if (!s || !s.guilds) return json({ error: 'The bot has not sent any server data yet.' }, { status: 503 });
  const g = s.guilds[params.id];
  if (!g) return json({ error: 'breathe is not in this server yet.' }, { status: 404 });
  const { recent, ...guild } = g;
  return json({ guild, recent: recent || [], updatedAt: s.receivedAt, stale: Date.now() - (s.receivedAt || 0) > 6 * 60000 });
}
