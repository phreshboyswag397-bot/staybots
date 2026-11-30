import { clientId, redirect } from './_lib.js';
export async function onRequestGet({ env }) {
  const id = await clientId(env);
  if (!id) return new Response('Bot token not set yet.', { status: 503 });
  return redirect(`https://discord.com/oauth2/authorize?client_id=${id}&permissions=${env.INVITE_PERMS || '8'}&scope=bot%20applications.commands`);
}
