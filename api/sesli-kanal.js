module.exports = function handler(req, res) {
  const url = process.env.VOICE_CHANNEL_URL;
  if (!url) {
    res.statusCode = 404;
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.end("Sesli iletişim kanalı bağlantısı henüz yapılandırılmadı.");
    return;
  }
  res.writeHead(302, { Location: url });
  res.end();
};
