import { json, clientId, redirectUri } from '../_lib.js';
export async function onRequestGet({ request, env }) {
  return json({ clientId: await clientId(env), hasSecret: !!env.CLIENT_SECRET,
    redirectUri: redirectUri(request, env), baseUrlSet: !!env.BASE_URL });
}
