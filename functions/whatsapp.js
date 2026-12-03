export function onRequest(context) {
  const url = context.env.WHATSAPP_URL;
  if (!url) {
    return new Response("WhatsApp topluluk bağlantısı henüz yapılandırılmadı.", {
      status: 404,
      headers: { "content-type": "text/plain; charset=utf-8" }
    });
  }
  return Response.redirect(url, 302);
}
