// Bot preview (Facebook/Messenger, Zalo...) chỉ nhận bản HTML nhẹ chứa thẻ og, tránh tải file thiệp nặng
// Đồng thời chèn tên khách mời (?to=...) vào og:title, og:description, og:url và #tenMoi để Facebook giữ đúng tên khách
const BOT = /facebookexternalhit|facebot|facebookcatalog|meta-externalagent|meta-externalfetcher|zalo|twitterbot|telegrambot|slackbot|discordbot|linkedinbot|whatsapp|skypeuripreview|viber|line\//i;
const IN_APP = /FBAN|FBAV|FB_IAB|FBIOS|Instagram|Zalo.*(?:Mobile|iPhone|Android)/i;
const esc = (s) => s.replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

export async function onRequest(ctx) {
  const ua = ctx.request.headers.get('user-agent') || '';
  const res = await ctx.next();
  const ct = res.headers.get('content-type') || '';
  if (!ct.includes('text/html')) return res;

  const url = new URL(ctx.request.url);
  const to = (url.searchParams.get('to') || '').replace(/\s+/g, ' ').trim().slice(0, 80);
  const isBot = BOT.test(ua) && !IN_APP.test(ua) && !url.searchParams.has('full');
  if (!isBot && !to) return res;

  let html = await res.text();
  if (to) {
    const safeTo = esc(to);
    const canon = new URL(url.origin + url.pathname);
    canon.searchParams.set('to', to);
    const safeUrl = esc(canon.href);
    html = html
      .replace(/<title>([\s\S]*?)<\/title>/i, (_, t) => `<title>Kính mời ${safeTo} · ${t}</title>`)
      .replace(/(<meta\s+property="og:url"\s+content=")[^"]*(")/i, (_, a, b) => `${a}${safeUrl}${b}`)
      .replace(/(<meta\s+property="og:title"\s+content=")([^"]*)(")/i, (_, a, v, b) => `${a}Kính mời ${safeTo} · ${v}${b}`)
      .replace(/(<meta\s+property="og:description"\s+content=")([^"]*)(")/i, (_, a, v, b) => `${a}Trân trọng kính mời ${safeTo} · ${v}${b}`)
      .replace(/(<b\s+id="tenMoi"[^>]*>)<\/b>/i, (_, a) => `${a}${safeTo}</b>`);
  }

  if (isBot) {
    const head = html.slice(0, 20000);
    const keep = (head.match(/<title>[\s\S]*?<\/title>|<meta[^>]+(?:property|name)="(?:og:|twitter:|description)[^>]*>/g) || []).join('\n');
    const body = `<!doctype html><html lang="vi"><head><meta charset="utf-8">\n${keep}\n</head><body><script>location.replace(location.pathname+(location.search?location.search+'&':'?')+'full=1'+location.hash)</script></body></html>`;
    return new Response(body, { status: res.status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache' } });
  }

  const headers = new Headers(res.headers);
  headers.delete('content-length');
  return new Response(html, { status: res.status, headers });
}
