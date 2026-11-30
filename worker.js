// Cloudflare Worker entry: routes dynamic paths to the handlers in functions/,
// everything else is served from public/ by the static-assets binding.
import * as stats from './functions/api/stats.js';
import * as push from './functions/api/push.js';
import * as servers from './functions/api/servers.js';
import * as status from './functions/api/status.js';
import * as bot from './functions/api/bot.js';
import * as config from './functions/api/config.js';
import * as me from './functions/api/me.js';
import * as guild from './functions/api/guild-data.js';
import * as guildEvents from './functions/api/guild/[id]/events.js';
import * as avatar from './functions/avatar.js';
import * as invite from './functions/invite.js';
import * as support from './functions/support.js';
import * as privacy from './functions/privacy.js';
import * as terms from './functions/terms.js';
import * as authDiscord from './functions/auth/discord.js';
import * as authCallback from './functions/auth/callback.js';
import * as authLogout from './functions/auth/logout.js';
import * as dashboardId from './functions/dashboard/[id].js';

const ROUTES = [
  [/^\/api\/stats\/?$/, stats],
  [/^\/api\/push\/?$/, push],
  [/^\/api\/servers\/?$/, servers],
  [/^\/api\/status\/?$/, status],
  [/^\/api\/bot\/?$/, bot],
  [/^\/api\/config\/?$/, config],
  [/^\/api\/me\/?$/, me],
  [/^\/api\/guild\/(?<id>\d+)\/events\/?$/, guildEvents],
  [/^\/api\/guild\/(?<id>\d+)\/?$/, guild],
  [/^\/avatar\/?$/, avatar],
  [/^\/invite\/?$/, invite],
  [/^\/support\/?$/, support],
  [/^\/privacy\/?$/, privacy],
  [/^\/terms\/?$/, terms],
  [/^\/auth\/discord\/?$/, authDiscord],
  [/^\/auth\/callback\/?$/, authCallback],
  [/^\/auth\/logout\/?$/, authLogout],
  [/^\/dashboard\/(?<id>\d+)\/?$/, dashboardId],
];

export default {
  async fetch(request, env, ctx) {
    const { pathname } = new URL(request.url);
    for (const [re, mod] of ROUTES) {
      const m = pathname.match(re);
      if (!m) continue;
      const handler = request.method === 'POST' ? mod.onRequestPost : (request.method === 'GET' || request.method === 'HEAD') ? mod.onRequestGet : null;
      if (!handler) return new Response('Method not allowed', { status: 405 });
      return handler({ request, env, params: m.groups || {}, waitUntil: ctx.waitUntil.bind(ctx) });
    }
    return env.ASSETS.fetch(request);
  },
};
