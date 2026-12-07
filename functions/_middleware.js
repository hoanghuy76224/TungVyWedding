// Bot preview (Facebook/Messenger, Zalo...) chỉ nhận bản HTML nhẹ chứa thẻ og, tránh tải file thiệp vài MB
const BOT = /facebookexternalhit|facebot|facebookcatalog|meta-externalagent|meta-externalfetcher|zalo|twitterbot|telegrambot|slackbot|discordbot|linkedinbot|whatsapp|skypeuripreview|viber|line\//i;
export async function onRequest(ctx) {
  const ua = ctx.request.headers.get('user-agent') || '';
  const res = await ctx.next();
  const ct = res.headers.get('content-type') || '';
  if (!BOT.test(ua) || !ct.includes('text/html')) return res;
  const html = await res.text();
  const head = html.slice(0, 20000);
  const keep = (head.match(/<title>[\s\S]*?<\/title>|<meta[^>]+(?:property|name)="(?:og:|twitter:|description)[^>]*>/g) || []).join('\n');
  const body = `<!doctype html><html lang="vi"><head><meta charset="utf-8">\n${keep}\n</head><body></body></html>`;
  return new Response(body, { status: res.status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache' } });
}
