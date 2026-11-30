import { json, getBot } from '../_lib.js';
export async function onRequestGet({ env }) {
  const b = await getBot(env);
  return json({ id: b.id, name: b.name, avatar: b.avatar ? '/avatar' : '/logo.png', invite: '/invite', support: env.SUPPORT_URL || null });
}
