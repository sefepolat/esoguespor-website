export function onRequest(context) {
  const url = context.env.VOICE_CHANNEL_URL;
  if (!url) {
    return new Response("Sesli iletişim kanalı bağlantısı henüz yapılandırılmadı.", {
      status: 404,
      headers: { "content-type": "text/plain; charset=utf-8" }
    });
  }
  return Response.redirect(url, 302);
}
