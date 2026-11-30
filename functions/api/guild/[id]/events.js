import { userManages, bridgeBase, bridgeHeaders } from '../../../_lib.js';
// Server-Sent Events passthrough from the bot bridge.
export async function onRequestGet({ request, env, params }) {
  if (!(await userManages(request, env, params.id))) return new Response(null, { status: 403 });
  if (!env.BOT_STATS_URL) return new Response(null, { status: 503 });
  let up;
  try { up = await fetch(bridgeBase(env) + '/events/' + params.id, { headers: bridgeHeaders(env) }); }
  catch { return new Response(null, { status: 502 }); }
  if (!up.ok || !up.body) return new Response(null, { status: up.status || 502 });
  return new Response(up.body, { headers: { 'content-type': 'text/event-stream', 'cache-control': 'no-cache' } });
}
