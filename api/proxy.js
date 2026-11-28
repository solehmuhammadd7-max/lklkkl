// Proxy tipis ke Discord API (jalan di Vercel). Hanya izinkan endpoint yang dipakai panel ini.
const RULES = [
  [/^users\/@me$/, ['GET', 'PATCH']],
  [/^applications\/@me$/, ['GET', 'PATCH']],
  [/^guilds\/\d+$/, ['GET']],
  [/^guilds\/\d+\/(roles|channels|members)$/, ['GET']],
  [/^guilds\/\d+\/members\/@me$/, ['PATCH']],
  [/^guilds\/\d+\/members\/\d+$/, ['GET', 'DELETE']],
  [/^guilds\/\d+\/members\/\d+\/roles\/\d+$/, ['PUT', 'DELETE']],
  [/^channels\/\d+\/messages$/, ['GET', 'POST']],
];

module.exports = async (req, res) => {
  const { path = '', ...rest } = req.query;
  const p = Array.isArray(path) ? path.join('/') : path;

  const rule = RULES.find(([re]) => re.test(p));
  if (!rule || !rule[1].includes(req.method)) {
    res.status(403).json({ message: 'Endpoint tidak diizinkan' });
    return;
  }

  const qs = new URLSearchParams(rest).toString();
  const url = 'https://discord.com/api/v10/' + p + (qs ? '?' + qs : '');

  const headers = { 'User-Agent': 'DiscordBot (bot-panel, 1.0)' };
  if (req.headers['authorization']) headers['Authorization'] = req.headers['authorization'];
  if (req.headers['x-audit-log-reason']) headers['X-Audit-Log-Reason'] = req.headers['x-audit-log-reason'];

  const init = { method: req.method, headers };
  if (req.method === 'POST' || req.method === 'PATCH') {
    headers['Content-Type'] = 'application/json';
    init.body = typeof req.body === 'string' ? req.body : JSON.stringify(req.body || {});
  }

  try {
    const r = await fetch(url, init);
    const text = await r.text();
    res.status(r.status).setHeader('Content-Type', 'application/json').send(text || '{}');
  } catch (e) {
    res.status(502).json({ message: 'Proxy gagal: ' + e.message });
  }
};
