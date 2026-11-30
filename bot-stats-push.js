// ============================================================
//  stay — send live stats + per-server dashboard data to the website
//  Paste this near the bottom of index.js, AFTER client.login(...).
//  Needs STATS_SECRET in the bot's .env (same value as on Cloudflare).
//  Every 2 minutes it POSTs to https://staybot.one/api/push:
//    - servers, users, ping, uptime, shards, command count (homepage)
//    - a snapshot of every server + its recent activity (dashboard)
//  Nothing to install, nothing to open on the VPS.
// ============================================================
(() => {
  const PUSH_URL = process.env.STATS_PUSH_URL || 'https://staybot.one/api/push';
  const SECRET = process.env.STATS_SECRET;
  if (!SECRET) { console.warn('[site-stats] STATS_SECRET not set — not sending stats to the website'); return; }

  // ── recent activity per server (kept in memory, last 25 each) ──
  const FEED = new Map();
  const MAX = 25;
  const tag = u => (u && (u.username || u.tag)) || 'unknown';
  const clip = s => String(s || '').replace(/\*/g, '').slice(0, 80);
  function note(guildId, type, text) {
    if (!guildId) return;
    const arr = FEED.get(guildId) || [];
    arr.push({ t: Date.now(), type, text });
    while (arr.length > MAX) arr.shift();
    FEED.set(guildId, arr);
  }
  client.on('guildBanAdd', b => note(b.guild.id, 'ban', `**${clip(tag(b.user))}** was banned`));
  client.on('guildBanRemove', b => note(b.guild.id, 'unban', `**${clip(tag(b.user))}** was unbanned`));
  client.on('guildMemberAdd', m => note(m.guild.id, 'join', `**${clip(tag(m.user))}** joined`));
  client.on('guildMemberRemove', m => note(m.guild.id, 'leave', `**${clip(tag(m.user))}** left or was removed`));
  client.on('guildMemberUpdate', (o, n) => {
    const was = o.communicationDisabledUntilTimestamp || 0, now = n.communicationDisabledUntilTimestamp || 0;
    if (!was && now > Date.now()) note(n.guild.id, 'mute', `**${clip(tag(n.user))}** was timed out`);
    else if (was && !now) note(n.guild.id, 'unmute', `**${clip(tag(n.user))}** timeout removed`);
    if (!o.premiumSince && n.premiumSince) note(n.guild.id, 'boost', `**${clip(tag(n.user))}** boosted the server`);
  });
  client.on('voiceStateUpdate', (o, n) => {
    const g = n.guild || o.guild; if (!g) return;
    const who = clip(tag((n.member || o.member || {}).user));
    if (!o.channelId && n.channelId) note(g.id, 'voice_join', `**${who}** joined voice **${clip(n.channel?.name)}**`);
    else if (o.channelId && !n.channelId) note(g.id, 'voice_leave', `**${who}** left voice`);
    else if (o.channelId !== n.channelId) note(g.id, 'voice_move', `**${who}** moved to **${clip(n.channel?.name)}**`);
  });
  client.on('messageDelete', m => { if (m.guild && m.author && !m.author.bot) note(m.guild.id, 'msg_delete', `message by **${clip(tag(m.author))}** deleted in #${clip(m.channel?.name)}`); });
  client.on('channelCreate', c => { if (c.guild) note(c.guild.id, 'channel_add', `channel **#${clip(c.name)}** created`); });
  client.on('channelDelete', c => { if (c.guild) note(c.guild.id, 'channel_del', `channel **#${clip(c.name)}** deleted`); });
  client.on('roleCreate', r => note(r.guild.id, 'role_add', `role **${clip(r.name)}** created`));
  client.on('roleDelete', r => note(r.guild.id, 'role_del', `role **${clip(r.name)}** deleted`));

  function snapshot(g) {
    let voice = 0;
    g.voiceStates?.cache?.forEach(v => { if (v.channelId) voice++; });
    return {
      id: g.id, name: g.name,
      icon: g.icon ? `https://cdn.discordapp.com/icons/${g.id}/${g.icon}.${g.icon.startsWith('a_') ? 'gif' : 'png'}?size=128` : null,
      members: g.memberCount || 0, channels: g.channels?.cache?.size || 0, roles: g.roles?.cache?.size || 0,
      voiceActive: voice, boosts: g.premiumSubscriptionCount || 0,
      recent: (FEED.get(g.id) || []).slice().reverse(),
    };
  }

  async function pushStats() {
    if (!client.isReady()) return;
    try {
      const shards = [...client.ws.shards.values()].map(s => {
        const gs = client.guilds.cache.filter(g => g.shardId === s.id);
        return { id: s.id, status: s.status === 0 ? 'operational' : 'degraded',
          latency: Math.max(0, Math.round(s.ping)),
          servers: gs.size, users: gs.reduce((n, g) => n + (g.memberCount || 0), 0) };
      });
      let commands = null;
      try { if (typeof getCommandCount === 'function') commands = getCommandCount(); } catch {}
      const body = {
        operational: shards.every(s => s.status === 'operational'),
        avgLatency: Math.max(0, Math.round(client.ws.ping)),
        totalGuilds: client.guilds.cache.size,
        totalUsers: client.guilds.cache.reduce((n, g) => n + (g.memberCount || 0), 0),
        uptime: client.uptime, shards, commands,
        guilds: [...client.guilds.cache.values()].slice(0, 200).map(snapshot),
      };
      const res = await fetch(PUSH_URL, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-stats-secret': SECRET },
        body: JSON.stringify(body), signal: AbortSignal.timeout(15000),
      });
      if (!res.ok) console.warn('[site-stats] website answered HTTP ' + res.status);
    } catch (e) { console.warn('[site-stats] push failed:', e.message); }
  }

  client.once('ready', () => setTimeout(pushStats, 15000));
  if (client.isReady()) setTimeout(pushStats, 15000);
  setInterval(pushStats, 2 * 60 * 1000);
  console.log('[site-stats] sending stats to ' + PUSH_URL + ' every 2 minutes');
})();
