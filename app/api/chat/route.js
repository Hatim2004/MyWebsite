import { chunks } from '../../../data/cv';

const BASE = 'https://generativelanguage.googleapis.com/v1beta/models/';
const EMBED = 'gemini-embedding-001';
const CHAT = process.env.GEMINI_MODEL || 'gemini-3.1-flash-lite';

async function gemini(path, body) {
  const res = await fetch(BASE + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
  return res.json();
}

const part = (text) => ({ parts: [{ text }] });
const embed = async (text) =>
  (await gemini(`${EMBED}:embedContent`, { content: part(text) })).embedding.values;

const cosine = (a, b) => {
  let d = 0, x = 0, y = 0;
  for (let i = 0; i < a.length; i++) { d += a[i] * b[i]; x += a[i] ** 2; y += b[i] ** 2; }
  return d / Math.sqrt(x * y);
};

let index; // CV vectors, cached while the server instance lives
const hits = new Map(); // best-effort limit, per instance

export async function POST(req) {
  const ip = req.headers.get('x-forwarded-for') || 'local';
  const recent = (hits.get(ip) || []).filter((t) => Date.now() - t < 60000);
  if (recent.length >= 5) return Response.json({ error: 'Too many questions. Wait a minute.' }, { status: 429 });
  hits.set(ip, [...recent, Date.now()]);

  const { question } = await req.json().catch(() => ({}));
  if (typeof question !== 'string' || !question.trim() || question.length > 500)
    return Response.json({ error: 'Ask a question under 500 characters.' }, { status: 400 });

  try {
    index ??= await Promise.all(chunks.map(async (text) => ({ text, v: await embed(text) })));
    const q = await embed(question);
    const context = index
      .map((c) => ({ text: c.text, score: cosine(q, c.v) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 10)
      .map((c) => c.text);
    const body = {
      systemInstruction: part(
        `You answer visitors' questions about Hatim Alanzi's CV. Use only the context. If it is not there, say you don't know and suggest emailing him. Be brief. Reply in the question's language.\n\nContext:\n${[chunks[0], ...context].join('\n')}`),
      contents: [{ role: 'user', ...part(question) }],
    };

    let data;
    for (const model of [CHAT, 'gemini-3.5-flash-lite']) {
      try {
        data = await gemini(`${model}:generateContent`, body);
        break;
      } catch (e) {
        if (e.name !== 'TimeoutError' && !/^(429|503)/.test(e.message)) throw e;
        console.warn(`${model} is busy`);
      }
    }
    if (!data) throw new Error('All models are busy');
    const answer = data.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('');
    return Response.json({ answer: answer || 'No answer came back. Try rephrasing.' });
  } catch (e) {
    console.error(e);
    return Response.json({ error: 'The assistant is unavailable right now. Try again shortly.' }, { status: 500 });
  }
}
