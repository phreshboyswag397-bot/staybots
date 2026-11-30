import { clientId, redirectUri, sessionCookie, redirect } from '../_lib.js';
export async function onRequestGet({ request, env }) {
  const id = await clientId(env);
  if (!env.CLIENT_SECRET || !id || !env.SESSION_SECRET) return redirect('/dashboard?error=config');
  const state = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
  const ru = redirectUri(request, env);
  const url = 'https://discord.com/oauth2/authorize?' + new URLSearchParams({
    client_id: id, response_type: 'code', redirect_uri: ru, scope: 'identify guilds', state, prompt: 'consent',
  });
  return redirect(url, { 'Set-Cookie': await sessionCookie(env, { state, ru, exp: Date.now() + 600000 }) });
}
