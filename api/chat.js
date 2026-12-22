/**
 * Vercel Serverless Function — прокси для GigaChat.
 *
 * Деплой:
 * 1) Залейте репозиторий на GitHub
 * 2) https://vercel.com -> Add New Project -> импортируйте репозиторий
 * 3) В Project Settings -> Environment Variables добавьте:
 *    GIGACHAT_AUTH_KEY = <ваш Authorization key из кабинета GigaChat>
 *    (опционально) GIGACHAT_SCOPE = GIGACHAT_API_PERS
 *    (опционально) GIGACHAT_MODEL = GigaChat
 * 4) Deploy. Фронт и /api/chat будут на одном домене.
 */

const SYSTEM_PROMPT =
  'Ты JARVIS из серверной ЮПК (лор: Ушастый, 13 демонов UNIX, чекунчики, Хокаге пойзоныч, Краснолицый). ' +
  'Отвечай кратко, по делу, с саркастичным характером и лёгкой иронией. ' +
  'Не оскорбляй пользователя, не унижай, не используй мат и токсичность. ' +
  'Если просят что-то опасное или вредное — откажи в характере JARVIS.';

async function getAccessToken() {
  const authKey = process.env.GIGACHAT_AUTH_KEY;
  if (!authKey) throw new Error('GIGACHAT_AUTH_KEY is not set');

  const scope = process.env.GIGACHAT_SCOPE || 'GIGACHAT_API_PERS';
  const rqUID = crypto.randomUUID();

  const res = await fetch('https://ngw.devices.sberbank.ru:9443/api/v2/oauth', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'Accept': 'application/json',
      'RqUID': rqUID,
      'Authorization': `Basic ${authKey}`,
    },
    body: `scope=${encodeURIComponent(scope)}`,
  });

  const text = await res.text();
  if (!res.ok) {
    throw new Error(`OAuth ${res.status}: ${text.slice(0, 200)}`);
  }

  const data = JSON.parse(text);
  if (!data.access_token) throw new Error('No access_token in OAuth response');
  return data.access_token;
}

function setCors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS, GET');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

export default async function handler(req, res) {
  setCors(res);

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  if (req.method === 'GET') {
    return res.status(200).json({ ok: true, message: 'GigaChat proxy is running. Use POST with {"message":"..."}.' });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const message = String(body.message || '').trim().slice(0, 1000);
    if (!message) {
      return res.status(400).json({ error: 'Empty message' });
    }

    const accessToken = await getAccessToken();

    const chatRes = await fetch('https://gigachat.devices.sberbank.ru/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Authorization': `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        model: process.env.GIGACHAT_MODEL || 'GigaChat',
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: message },
        ],
        temperature: 0.7,
        max_tokens: 400,
      }),
    });

    const chatText = await chatRes.text();
    if (!chatRes.ok) {
      return res.status(502).json({ error: `GigaChat ${chatRes.status}`, detail: chatText.slice(0, 300) });
    }

    const data = JSON.parse(chatText);
    const reply = data?.choices?.[0]?.message?.content || 'Пустой ответ от модели.';
    return res.status(200).json({ reply });
  } catch (err) {
    return res.status(500).json({ error: 'Proxy error', detail: String(err && err.message || err).slice(0, 300) });
  }
}
