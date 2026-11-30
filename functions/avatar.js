import { getBot } from './_lib.js';
// The bot's current Discord avatar; falls back to the bundled logo.
export async function onRequestGet({ request, env }) {
  const b = await getBot(env);
  const q = +new URL(request.url).searchParams.get('size');
  const size = [64, 128, 256, 512, 1024].includes(q) ? q : 256;
  if (b.avatar) return new Response(null, { status: 302, headers: { Location: b.avatar + '?size=' + size, 'cache-control': 'public, max-age=600' } });
  return env.ASSETS.fetch(new URL(size > 256 ? '/logo-lg.png' : '/logo.png', request.url));
}
