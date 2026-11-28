// Proxy tipis ke Discord API (jalan di Vercel). Hanya izinkan endpoint yang dipakai tool ini.
module.exports = async (req, res) => {
  const { path = '', ...rest } = req.query;
  const p = Array.isArray(path) ? path.join('/') : path;

  const okPath = /^(guilds\/\d+(\/roles|\/members(\/\d+)?)?|users\/@me)$/.test(p);
  const okMethod = ['GET', 'DELETE'].includes(req.method);
  if (!okPath || !okMethod) {
    res.status(403).json({ message: 'Endpoint tidak diizinkan' });
    return;
  }

  const qs = new URLSearchParams(rest).toString();
  const url = 'https://discord.com/api/v10/' + p + (qs ? '?' + qs : '');

  const headers = { 'User-Agent': 'DiscordBot (bulk-kick, 1.0)' };
  if (req.headers['authorization']) headers['Authorization'] = req.headers['authorization'];
  if (req.headers['x-audit-log-reason']) headers['X-Audit-Log-Reason'] = req.headers['x-audit-log-reason'];

  try {
    const r = await fetch(url, { method: req.method, headers });
    const text = await r.text();
    res.status(r.status).setHeader('Content-Type', 'application/json').send(text || '{}');
  } catch (e) {
    res.status(502).json({ message: 'Proxy gagal: ' + e.message });
  }
};
