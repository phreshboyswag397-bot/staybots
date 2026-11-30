import { json, getSession, getServers } from '../_lib.js';
export async function onRequestGet({ request, env }) {
  const sess = await getSession(request, env);
  if (!sess || !sess.user) return json({ error: 'not signed in' }, { status: 401 });
  let ids = new Set();
  try { ids = new Set((await getServers(env))?.ids || []); } catch {}
  return json({ user: sess.user, guilds: (sess.guilds || []).map(g => ({ ...g, botIn: ids.has(g.id) })) });
}
