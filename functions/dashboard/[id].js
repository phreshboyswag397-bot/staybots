// /dashboard/<guildId> → per-server live view page
export const onRequestGet = ({ request, env }) => env.ASSETS.fetch(new URL('/server', request.url));
