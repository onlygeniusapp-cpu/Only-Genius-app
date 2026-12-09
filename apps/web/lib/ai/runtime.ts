import { buildIntelligenceSystemPrompt, type IntelligenceMode } from '../../../../packages/intelligence-engine/src';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import 'server-only';

const execFileAsync = promisify(execFile);
export interface RuntimeMessage { role: 'system' | 'user' | 'assistant'; content: string }
export interface RuntimeReply { text: string; provider: string; model: string }
export interface RuntimeOptions { temperature?: number; maxTokens?: number; mode?: IntelligenceMode; locale?: string; audience?: 'general' | 'beginner' | 'advanced' | 'expert' }

function systemPromptFor(messages: RuntimeMessage[], options: RuntimeOptions): string {
  const latestUserPrompt = [...messages].reverse().find((message) => message.role === 'user')?.content ?? '';
  return buildIntelligenceSystemPrompt({ prompt: latestUserPrompt, mode: options.mode, locale: options.locale, audience: options.audience });
}

async function generateWithJan(messages: RuntimeMessage[], options: RuntimeOptions): Promise<RuntimeReply> {
  const baseUrl = (process.env.JAN_BASE_URL || 'http://127.0.0.1:1337/v1').replace(/\/$/, '');
  const model = process.env.JAN_MODEL;
  if (!model) throw new Error('JAN_NOT_CONFIGURED');
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 90_000);
  try {
    const normalizedMessages = [
      { role: 'system', content: systemPromptFor(messages, options) },
      ...messages.filter((message) => message.role !== 'system'),
    ];
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (process.env.JAN_API_KEY) headers.Authorization = `Bearer ${process.env.JAN_API_KEY}`;
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST', headers,
      body: JSON.stringify({ model, messages: normalizedMessages, temperature: options.temperature ?? 0.4, max_tokens: options.maxTokens ?? 1200, stream: false }),
      signal: controller.signal, cache: 'no-store',
    });
    if (!response.ok) throw new Error(`JAN_HTTP_${response.status}`);
    const data = await response.json() as { choices?: Array<{ message?: { content?: unknown } }> };
    const raw = data.choices?.[0]?.message?.content;
    const text = typeof raw === 'string' ? raw.trim() : '';
    if (!text) throw new Error('JAN_EMPTY_RESPONSE');
    return { text, provider: 'jan-local', model };
  } finally { clearTimeout(timeout); }
}

function extractCactusText(stdout: string): string {
  const trimmed = stdout.trim();
  if (!trimmed) return '';
  try {
    const parsed = JSON.parse(trimmed) as Record<string, unknown>;
    for (const key of ['response', 'text', 'output', 'content']) {
      if (typeof parsed[key] === 'string' && (parsed[key] as string).trim()) return (parsed[key] as string).trim();
    }
    if (Array.isArray(parsed.results)) return JSON.stringify(parsed.results);
  } catch { /* The native runner may print plain text rather than JSON. */ }
  return trimmed;
}

async function generateWithCactus(messages: RuntimeMessage[], options: RuntimeOptions): Promise<RuntimeReply> {
  const binary = process.env.CACTUS_BIN;
  const modelPath = process.env.CACTUS_MODEL_PATH;
  if (!binary || !modelPath) throw new Error('CACTUS_NOT_CONFIGURED');
  const prompt = [...messages].reverse().find((message) => message.role === 'user')?.content ?? '';
  if (!prompt) throw new Error('AI_EMPTY_PROMPT');
  const system = [systemPromptFor(messages, options), ...messages.filter((message) => message.role === 'system').map((message) => message.content)].filter(Boolean).join('\n\n');
  try {
    const { stdout } = await execFileAsync(binary, ['--model', modelPath, '--system', system, '--prompt', prompt], {
      timeout: Number(process.env.CACTUS_TIMEOUT_MS || 90_000), maxBuffer: 2 * 1024 * 1024,
      env: { ...process.env, CACTUS_TELEMETRY: '0', DO_NOT_TRACK: '1' },
      windowsHide: true,
    });
    const text = extractCactusText(stdout);
    if (!text) throw new Error('CACTUS_EMPTY_RESPONSE');
    return { text, provider: 'cactus-local', model: process.env.CACTUS_MODEL_NAME || 'needle3/local' };
  } catch (error) {
    if (error instanceof Error && error.message.includes('ENOENT')) throw new Error('CACTUS_BINARY_NOT_FOUND');
    throw error;
  }
}


async function generateWithLocalLlm(messages: RuntimeMessage[], options: RuntimeOptions = {}): Promise<RuntimeReply> {
  if (process.env.GENIUS_LOCAL_LLM_ENABLED !== 'true') throw new Error('LOCAL_LLM_DISABLED');
  const baseUrl = (process.env.GENIUS_LOCAL_LLM_URL || 'http://127.0.0.1:8081/v1').replace(/\/$/, '');
  const model = process.env.GENIUS_LOCAL_LLM_MODEL || 'qwen2.5-0.5b-instruct-q4_k_m.gguf';
  const normalizedMessages = [
    { role: 'system', content: systemPromptFor(messages, options) },
    ...messages.filter((message) => message.role !== 'system'),
  ];
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 120_000);
  try {
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        messages: normalizedMessages,
        temperature: options.temperature ?? 0.35,
        max_tokens: options.maxTokens ?? 512,
        stream: false,
      }),
      signal: controller.signal,
      cache: 'no-store',
    });
    if (!response.ok) throw new Error(`LOCAL_LLM_HTTP_${response.status}`);
    const data = await response.json() as { choices?: Array<{ message?: { content?: unknown } }> };
    const raw = data.choices?.[0]?.message?.content;
    const text = typeof raw === 'string' ? raw.trim() : '';
    if (!text) throw new Error('LOCAL_LLM_EMPTY_RESPONSE');
    return { text, provider: 'llama.cpp-local', model };
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') throw new Error('LOCAL_LLM_TIMEOUT');
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

/** Local-first runtime: Jan handles general language generation; Cactus is the on-device fallback/specialist. */
export async function generateAssistantReply(messages: RuntimeMessage[], options: RuntimeOptions = {}): Promise<RuntimeReply> {
  const failures: string[] = [];
  if (process.env.GENIUS_LOCAL_LLM_ENABLED === 'true') {
    try { return await generateWithLocalLlm(messages, options); }
    catch (error) { failures.push(error instanceof Error ? error.message : 'LOCAL_LLM_FAILED'); }
  }
  if (process.env.JAN_MODEL) {
    try { return await generateWithJan(messages, options); }
    catch (error) { failures.push(error instanceof Error ? error.message : 'JAN_FAILED'); }
  }
  if (process.env.CACTUS_BIN && process.env.CACTUS_MODEL_PATH) {
    try { return await generateWithCactus(messages, options); }
    catch (error) { failures.push(error instanceof Error ? error.message : 'CACTUS_FAILED'); }
  }
  // Paid/cloud providers are opt-in only; they are not used by the initial free engine.
  if (process.env.GENIUS_ALLOW_CLOUD_PROVIDER === 'true') {
    const baseUrl = process.env.GENIUS_AI_BASE_URL?.replace(/\/$/, '');
    const apiKey = process.env.GENIUS_AI_API_KEY;
    const model = process.env.GENIUS_AI_MODEL;
    if (baseUrl && apiKey && model) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 45_000);
      try {
        const normalizedMessages = [{ role: 'system', content: systemPromptFor(messages, options) }, ...messages.filter((message) => message.role !== 'system')];
        const response = await fetch(`${baseUrl}/chat/completions`, { method: 'POST', headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ model, messages: normalizedMessages, temperature: options.temperature ?? 0.4, max_tokens: options.maxTokens ?? 1200, stream: false }), signal: controller.signal, cache: 'no-store' });
        if (!response.ok) throw new Error(`CLOUD_HTTP_${response.status}`);
        const data = await response.json() as { choices?: Array<{ message?: { content?: unknown } }> };
        const text = data.choices?.[0]?.message?.content;
        if (typeof text !== 'string' || !text.trim()) throw new Error('AI_EMPTY_RESPONSE');
        return { text: text.trim(), provider: 'openai-compatible', model };
      } finally { clearTimeout(timeout); }
    }
  }
  if (failures.length) throw new Error(`LOCAL_AI_UNAVAILABLE:${failures.join('|')}`);
  throw new Error('LOCAL_AI_NOT_CONFIGURED');
}

export function getLocalRuntimeStatus() {
  return {
    localLlm: {
      enabled: process.env.GENIUS_LOCAL_LLM_ENABLED === 'true',
      endpoint: process.env.GENIUS_LOCAL_LLM_URL || 'http://127.0.0.1:8081/v1',
      model: process.env.GENIUS_LOCAL_LLM_MODEL || 'qwen2.5-0.5b-instruct-q4_k_m.gguf',
    },
    jan: { configured: Boolean(process.env.JAN_MODEL), endpoint: process.env.JAN_BASE_URL || 'http://127.0.0.1:1337/v1', model: process.env.JAN_MODEL ? 'configured' : null },
    cactus: { configured: Boolean(process.env.CACTUS_BIN && process.env.CACTUS_MODEL_PATH), binaryConfigured: Boolean(process.env.CACTUS_BIN), modelConfigured: Boolean(process.env.CACTUS_MODEL_PATH) },
    cloudFallbackEnabled: process.env.GENIUS_ALLOW_CLOUD_PROVIDER === 'true',
  };
}
