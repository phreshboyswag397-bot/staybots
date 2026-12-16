import { getBot } from './_lib.js';
// The tab icon: the bot's current Discord avatar, cut into a circle.
// The picture is embedded in the SVG (a tab icon can't load outside images).
export async function onRequestGet({ request, env }) {
  const b = await getBot(env);
  let href = null;
  if (b.avatar) {
    try {
      const url = b.avatar.replace(/\.(gif|png|webp|jpg)$/, '.png') + '?size=64';
      const r = await fetch(url, { cf: { cacheTtl: 3600, cacheEverything: true } });
      if (r.ok) {
        const buf = new Uint8Array(await r.arrayBuffer());
        let s = '';
        for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
        href = 'data:image/png;base64,' + btoa(s);
      }
    } catch {}
  }
  if (!href) return env.ASSETS.fetch(new URL('/favicon.png', request.url));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><clipPath id="c"><circle cx="32" cy="32" r="32"/></clipPath></defs><image href="${href}" width="64" height="64" clip-path="url(#c)"/></svg>`;
  return new Response(svg, { headers: { 'content-type': 'image/svg+xml', 'cache-control': 'public, max-age=3600' } });
}
