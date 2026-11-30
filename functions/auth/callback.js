import { API, clientId, getSession, sessionCookie, redirectUri, redirect } from '../_lib.js';
const MANAGE_GUILD = 0x20n;
export async function onRequestGet({ request, env }) {
  try {
    const q = new URL(request.url).searchParams;
    const code = q.get('code'), state = q.get('state');
    const sess = await getSession(request, env);
    if (!code || !state || !sess || sess.state !== state) return redirect('/dashboard?error=state');
    const tokRes = await fetch(API + '/oauth2/token', {
      method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ client_id: await clientId(env), client_secret: env.CLIENT_SECRET,
        grant_type: 'authorization_code', code, redirect_uri: sess.ru || redirectUri(request, env) }),
    });
    if (!tokRes.ok) { console.error('[oauth] token exchange', tokRes.status, await tokRes.text()); throw new Error('token'); }
    const tok = await tokRes.json();
    const auth = { headers: { Authorization: 'Bearer ' + tok.access_token } };
    const [user, guilds] = await Promise.all([
      fetch(API + '/users/@me', auth).then(r => r.json()),
      fetch(API + '/users/@me/guilds', auth).then(r => r.json()),
    ]);
    const manage = (Array.isArray(guilds) ? guilds : [])
      .filter(g => g.owner || (BigInt(g.permissions || 0) & MANAGE_GUILD) === MANAGE_GUILD)
      .map(g => ({ id: g.id, name: g.name, icon: g.icon, owner: !!g.owner }));
    const cookie = await sessionCookie(env, {
      user: { id: user.id, username: user.username, global_name: user.global_name, avatar: user.avatar },
      guilds: manage, exp: Date.now() + 604800000,
    });
    return redirect('/dashboard', { 'Set-Cookie': cookie });
  } catch (e) {
    console.error('[oauth]', e.message);
    return redirect('/dashboard?error=oauth');
  }
}
