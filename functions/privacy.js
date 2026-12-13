import { legal, html } from './_legal.js';
export const onRequestGet = () => html(legal('Privacy',
  `<p>breathe stores only what it needs to operate: your Discord server settings and the IDs required to apply them. The dashboard requests the <b>identify</b> and <b>guilds</b> OAuth scopes — it reads your username, avatar and the list of servers you manage, and never posts on your behalf.</p>
   <p>Login sessions are kept in a signed, HttpOnly cookie on your device; we don't sell or share your data. To remove breathe's data, remove the bot from your server.</p>`));
