'use client';

import { FormEvent, useState } from 'react';

type Message = { id: string; role: 'user' | 'assistant'; content: string; status?: string };

export default function ChatClient({ conversationId, title, initialMessages }: { conversationId: string; title: string; initialMessages: Message[] }) {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [content, setContent] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = content.trim();
    if (!value || busy) return;
    setContent(''); setError(''); setBusy(true);
    const optimisticId = crypto.randomUUID();
    setMessages((current) => [...current, { id: optimisticId, role: 'user', content: value }]);
    try {
      const response = await fetch('/api/ai/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ conversationId, content: value, clientMessageId: optimisticId }) });
      const data = await response.json() as { reply?: string; error?: string };
      if (!response.ok || !data.reply) throw new Error(data.error ?? 'AI_REQUEST_FAILED');
      setMessages((current) => [...current, { id: crypto.randomUUID(), role: 'assistant', content: data.reply! }]);
    } catch (cause) {
      setError(cause instanceof Error && cause.message === 'AI_PROVIDER_NOT_CONFIGURED' ? 'GENIUS AI todavía necesita configurar un proveedor en el servidor.' : 'No fue posible completar la respuesta. Tu mensaje puede permanecer guardado; inténtalo de nuevo más tarde.');
    } finally { setBusy(false); }
  }

  return <main className="chat-shell">
    <header className="chat-header"><a href="/dashboard/ai">← Conversaciones</a><div><span className="eyebrow">GENIUS AI</span><strong>{title}</strong></div><a href="/dashboard">Inicio</a></header>
    <section className="chat-transcript" aria-live="polite">{messages.length ? messages.map((message) => <article className={`chat-message ${message.role}`} key={message.id}><span>{message.role === 'assistant' ? 'GENIUS AI' : 'TÚ'}</span><p>{message.content}</p></article>) : <div className="chat-empty"><p className="eyebrow">PENSAMIENTO EN MOVIMIENTO</p><h1>Empieza con una pregunta.</h1><p className="muted">Investiga, aprende, analiza una idea o explora un problema.</p></div>}{busy && <article className="chat-message assistant"><span>GENIUS AI</span><p>Analizando tu solicitud…</p></article>}</section>
    <div className="chat-compose-wrap">{error && <p className="notice" role="alert">{error}</p>}<form className="chat-compose" onSubmit={submit}><textarea value={content} onChange={(event) => setContent(event.target.value)} placeholder="Escribe tu pregunta o idea…" rows={3} maxLength={12000} disabled={busy} /><div><small>Tu conversación es privada · {content.length}/12,000</small><button type="submit" disabled={busy || !content.trim()}>{busy ? 'Procesando…' : 'Enviar ↑'}</button></div></form></div>
  </main>;
}
