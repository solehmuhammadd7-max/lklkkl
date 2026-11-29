// Proxy tipis ke Discord API (jalan di Vercel). Hanya mengizinkan endpoint yang dipakai panel ini.
const R = [
  [/^users\/@me$/, ['GET', 'PATCH']],
  [/^applications\/@me$/, ['GET', 'PATCH']],
  [/^guilds\/\d+$/, ['GET']],
  [/^guilds\/\d+\/(roles|channels)$/, ['GET', 'POST']],
  [/^guilds\/\d+\/members$/, ['GET']],
  [/^guilds\/\d+\/roles\/\d+$/, ['PATCH', 'DELETE']],
  [/^guilds\/\d+\/threads\/active$/, ['GET']],
  [/^guilds\/\d+\/bans$/, ['GET']],
  [/^guilds\/\d+\/bans\/\d+$/, ['PUT', 'DELETE']],
  [/^guilds\/\d+\/members\/@me$/, ['PATCH']],
  [/^guilds\/\d+\/members\/\d+$/, ['GET', 'PATCH', 'DELETE']],
  [/^guilds\/\d+\/members\/\d+\/roles\/\d+$/, ['PUT', 'DELETE']],
  [/^channels\/\d+$/, ['GET', 'PATCH', 'DELETE']],
  [/^channels\/\d+\/messages$/, ['GET', 'POST']],
  [/^channels\/\d+\/messages\/pins$/, ['GET']],
  [/^channels\/\d+\/messages\/pins\/\d+$/, ['PUT', 'DELETE']],
  [/^channels\/\d+\/messages\/bulk-delete$/, ['POST']],
  [/^channels\/\d+\/messages\/\d+$/, ['PATCH', 'DELETE']],
  [/^channels\/\d+\/messages\/\d+\/threads$/, ['POST']],
  [/^channels\/\d+\/messages\/\d+\/reactions\/[^/]+\/@me$/, ['PUT', 'DELETE']],
  [/^channels\/\d+\/threads$/, ['POST']],
  [/^channels\/\d+\/threads\/archived\/(public|private)$/, ['GET']],
  [/^channels\/\d+\/thread-members\/@me$/, ['PUT', 'DELETE']],
  [/^channels\/\d+\/pins$/, ['GET']],
  [/^channels\/\d+\/pins\/\d+$/, ['PUT', 'DELETE']],
  [/^channels\/\d+\/invites$/, ['POST']],
];

module.exports = async (req, res) => {
  const { path = '', ...rest } = req.query;
  const p = Array.isArray(path) ? path.join('/') : path;

  const rule = R.find(([re]) => re.test(p));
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
  if (['POST', 'PATCH', 'PUT'].includes(req.method)) {
    const b = req.body;
    if (b && (typeof b === 'string' ? b.length : Object.keys(b).length)) {
      headers['Content-Type'] = 'application/json';
      init.body = typeof b === 'string' ? b : JSON.stringify(b);
    }
  }

  try {
    const r = await fetch(url, init);
    if (r.status === 204) { res.status(204).end(); return; }
    const text = await r.text();
    res.status(r.status).setHeader('Content-Type', 'application/json').send(text || '{}');
  } catch (e) {
    res.status(502).json({ message: 'Proxy gagal: ' + e.message });
  }
};
