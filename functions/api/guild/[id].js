import { json, userManages, bridgeBase, bridgeHeaders } from '../../_lib.js';
// Live snapshot of one server — needs the bot bridge reachable at BOT_STATS_URL.
export async function onRequestGet({ request, env, params }) {
  if (!(await userManages(request, env, params.id))) return json({ error: 'forbidden' }, { status: 403 });
  if (!env.BOT_STATS_URL) return json({ error: 'bot bridge not configured' }, { status: 503 });
  try {
    const r = await fetch(bridgeBase(env) + '/guild/' + params.id, { headers: bridgeHeaders(env) });
    if (!r.ok) return json({ error: 'bot offline or not in server' }, { status: r.status });
    return json(await r.json());
  } catch { return json({ error: 'bot bridge unreachable' }, { status: 502 }); }
}
