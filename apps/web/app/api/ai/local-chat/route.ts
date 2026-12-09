import { NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const MAX_CHARS = 4000;
const MAX_HISTORY = 12;

export async function POST(request: Request) {
  if (process.env.GENIUS_LOCAL_LLM_ENABLED !== 'true') {
    return NextResponse.json({ error: 'LOCAL_LLM_DISABLED' }, { status: 503 });
  }
  const origin = request.headers.get('origin');
  const host = request.headers.get('host');
  if (origin && host) {
    try { if (new URL(origin).host !== host) return NextResponse.json({ error: 'ORIGIN_NOT_ALLOWED' }, { status: 403 }); }
    catch { return NextResponse.json({ error: 'INVALID_ORIGIN' }, { status: 403 }); }
  }
  let body: { messages?: unknown };
  try { body = await request.json(); } catch { return NextResponse.json({ error: 'INVALID_JSON' }, { status: 400 }); }
  if (!Array.isArray(body.messages) || body.messages.length < 1 || body.messages.length > MAX_HISTORY) {
    return NextResponse.json({ error: 'INVALID_MESSAGES' }, { status: 400 });
  }
  const messages = body.messages.map((item) => {
    if (!item || typeof item !== 'object') return null;
    const value = item as { role?: unknown; content?: unknown };
    if (!['user', 'assistant'].includes(String(value.role)) || typeof value.content !== 'string' || !value.content.trim() || value.content.length > MAX_CHARS) return null;
    return { role: value.role as 'user' | 'assistant', content: value.content.trim() };
  });
  if (messages.some((item) => !item) || messages[messages.length - 1]?.role !== 'user') {
    return NextResponse.json({ error: 'INVALID_MESSAGES' }, { status: 400 });
  }
  const endpoint = (process.env.GENIUS_LOCAL_LLM_URL || 'http://127.0.0.1:8081/v1').replace(/\/$/, '');
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 120_000);
  try {
    const response = await fetch(`${endpoint}/chat/completions`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: process.env.GENIUS_LOCAL_LLM_MODEL || 'qwen2.5-0.5b-instruct-q4_k_m.gguf',
        messages: [
          { role: 'system', content: 'Eres GENIUS AI de ONLY GENIUS. Responde en español salvo que te pidan otro idioma. Sé claro, útil y honesto. No inventes hechos, fuentes, ubicaciones ni datos actuales. Si no sabes algo, dilo. Distingue hechos de inferencias.' },
          ...messages,
        ], temperature: 0.35, max_tokens: 512, stream: false,
      }), signal: controller.signal, cache: 'no-store',
    });
    if (!response.ok) return NextResponse.json({ error: `LOCAL_MODEL_HTTP_${response.status}` }, { status: 502 });
    const data = await response.json() as { choices?: Array<{ message?: { content?: unknown } }> };
    const reply = data.choices?.[0]?.message?.content;
    if (typeof reply !== 'string' || !reply.trim()) return NextResponse.json({ error: 'EMPTY_MODEL_REPLY' }, { status: 502 });
    return NextResponse.json({ reply: reply.trim(), provider: 'llama.cpp-local', model: process.env.GENIUS_LOCAL_LLM_MODEL || 'Qwen2.5-0.5B-Instruct-Q4_K_M' });
  } catch (error) {
    const message = error instanceof Error && error.name === 'AbortError' ? 'LOCAL_MODEL_TIMEOUT' : 'LOCAL_MODEL_UNREACHABLE';
    return NextResponse.json({ error: message }, { status: 502 });
  } finally { clearTimeout(timeout); }
}
