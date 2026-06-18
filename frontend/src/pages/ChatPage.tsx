import { useEffect, useRef, useState } from "react";
import { api } from "../api/client";
import { Banner } from "../components/Banner";
import { useAuth } from "../context/AuthContext";
import type { ChatMessage } from "../types";

const SUGGESTIONS = [
  "Summarize my notes",
  "What topics do I cover?",
  "Find my latest ideas",
];

export function ChatPage() {
  const { token } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [suggestionIndex, setSuggestionIndex] = useState(0);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (messages.length > 0) return;
    const id = setInterval(() => {
      setSuggestionIndex((i) => (i + 1) % SUGGESTIONS.length);
    }, 3000);
    return () => clearInterval(id);
  }, [messages.length]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !input.trim() || loading) return;

    const question = input.trim();
    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: question,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);
    setError("");

    try {
      const response = await api.chat(question, token);
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: response.answer,
          sources: response.sources,
          model: response.model,
        },
      ]);
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m.id !== userMsg.id));
      setInput(question);
      setError(err instanceof Error ? err.message : "Chat failed");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  return (
    <div className="flex h-[calc(100vh-3.5rem)] flex-col md:h-screen">
      <header className="border-b border-[var(--color-border)] px-4 py-5 md:px-8">
        <h1 className="text-3xl font-black uppercase tracking-tight">Chat</h1>
        <p className="font-mono text-xs font-bold uppercase text-[var(--color-muted)]">
          RAG · {messages.length} messages
        </p>
      </header>

      <div className="flex-1 overflow-y-auto px-4 py-6 md:px-8">
        {messages.length === 0 && !loading && (
          <div className="card-enter flex h-full flex-col items-center justify-center text-center">
            <p className="text-sm font-black uppercase text-white">
              Ask anything
            </p>
            <button
              type="button"
              onClick={() => setInput(SUGGESTIONS[suggestionIndex])}
              className="btn-press mt-4 border border-[var(--color-border)] px-4 py-2 text-xs font-bold uppercase text-[var(--color-muted)] transition-colors hover:border-white hover:text-white"
            >
              {SUGGESTIONS[suggestionIndex]}
            </button>
          </div>
        )}

        <div className="mx-auto max-w-2xl space-y-4">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`${msg.role === "user" ? "text-right" : "text-left"} ${
                msg.role === "user" ? "msg-enter-user" : "msg-enter-assistant"
              }`}
            >
              <div
                className={`inline-block max-w-[90%] border px-4 py-3 text-left text-sm leading-relaxed ${
                  msg.role === "user"
                    ? "border-white bg-white font-bold text-black"
                    : "border-[var(--color-border)]"
                }`}
              >
                <p className="whitespace-pre-wrap">{msg.content}</p>
                {msg.sources && msg.sources.length > 0 && (
                  <div className="mt-3 border-t border-[var(--color-border)] pt-3">
                    <p className="mb-2 text-[10px] font-black uppercase text-[var(--color-muted)]">
                      Sources
                    </p>
                    {msg.sources.map((src) => (
                      <p key={src.note_id} className="text-xs text-[var(--color-muted)]">
                        <span className="font-bold text-white">{src.title}</span>
                        {" — "}
                        {src.snippet.slice(0, 120)}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}

          {loading && (
            <div className="msg-enter-assistant text-left">
              <div className="inline-flex items-center gap-2 border border-[var(--color-border)] px-4 py-3">
                <span className="text-xs font-black uppercase">Thinking</span>
                <span className="font-mono text-white" style={{ animation: "blink 1s step-end infinite" }}>
                  _
                </span>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>
      </div>

      {error && (
        <div className="px-4 md:px-8">
          <Banner message={error} onDismiss={() => setError("")} />
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="border-t border-[var(--color-border)] px-4 py-4 md:px-8"
      >
        <div className="mx-auto flex max-w-2xl gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Question..."
            disabled={loading}
            className="min-w-0 flex-1 border border-[var(--color-border)] bg-black px-4 py-3 font-bold transition-colors placeholder:text-[var(--color-muted)] focus:border-white disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="btn-press bg-white px-5 py-3 text-xs font-black uppercase text-black transition-opacity disabled:opacity-50"
          >
            Send
          </button>
        </div>
      </form>
    </div>
  );
}