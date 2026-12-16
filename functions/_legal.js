export function legal(title, body) {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} — breathe</title>
    <link href="https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600&family=Nunito:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
    <link rel="icon" type="image/png" sizes="64x64" href="/avatar?size=64"><link rel="icon" type="image/svg+xml" href="/favicon.svg?v=5"><link rel="stylesheet" href="/styles.css"></head><body><div class="ambient"></div><script src="/shared.js"></script>
    <main class="wrap" style="max-width:820px"><div class="phead"><div class="phead-l"><h1>${title}</h1></div></div>
    <div style="color:var(--txt-dim);font-size:16px;line-height:1.7">${body}</div></main>
    <script>mountChrome('')</script></body></html>`;
}
export const html = s => new Response(s, { headers: { 'content-type': 'text/html; charset=utf-8' } });
