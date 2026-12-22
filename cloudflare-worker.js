/**
 * Cloudflare Worker — прокси для GigaChat (для GitHub Pages фронтенда).
 *
 * Деплой (быстро):
 * 1) https://dash.cloudflare.com/ -> Workers & Pages -> Create Worker
 * 2) Вставьте содержимое этого файла в редактор воркера и Deploy
 * 3) В настройках воркера: Settings -> Variables -> Add variable
 *    - GIGACHAT_AUTH_KEY = <ваш Authorization key из кабинета GigaChat> (Encrypt)
 *    - (опционально) GIGACHAT_SCOPE = GIGACHAT_API_PERS
 * 4) Скопируйте URL воркера (https://xxxx.workers.dev) и вставьте в ushiexam/js/main.js:
 *    const AI_WORKER_URL = 'https://xxxx.workers.dev';
 *
 * Примечание: ключ хранится в секрете воркера (не в фронтенде). CORS разрешён для GitHub Pages.
 */

const SYSTEM_PROMPT =
  'Ты JARVIS из серверной ЮПК (лор: Ушастый, 13 демонов UNIX, чекунчики, Хокаге пойзоныч, Краснолицый). ' +
  'Отвечай кратко, по делу, с саркастичным характером и лёгкой иронией. ' +
  'Не оскорбляй пользователя, не унижай, не используй мат и токсичность. ' +
  'Если просят что-то опасное или вредное — откажи в характере JARVIS.';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json; charset=utf-8' },
  });
}

async function getAccessToken(env) {
  const authKey = env.GIGACHAT_AUTH_KEY;
  if (!authKey) throw new Error('GIGACHAT_AUTH_KEY is not set');

  const scope = env.GIGACHAT_SCOPE || 'GIGACHAT_API_PERS';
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

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    if (request.method !== 'POST') {
      return json({ ok: true, message: 'GigaChat worker is running. Use POST with {"message":"..."}.' });
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return json({ error: 'Invalid JSON body' }, 400);
    }

    const message = String((body && body.message) || '').trim().slice(0, 1000);
    if (!message) {
      return json({ error: 'Empty message' }, 400);
    }

    try {
      const accessToken = await getAccessToken(env);

      const chatRes = await fetch('https://gigachat.devices.sberbank.ru/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'Authorization': `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          model: env.GIGACHAT_MODEL || 'GigaChat',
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
        return json({ error: `GigaChat ${chatRes.status}`, detail: chatText.slice(0, 300) }, 502);
      }

      const data = JSON.parse(chatText);
      const reply = data?.choices?.[0]?.message?.content || 'Пустой ответ от модели.';
      return json({ reply });
    } catch (err) {
      return json({ error: 'Worker error', detail: String(err && err.message || err).slice(0, 300) }, 500);
    }
  },
};
