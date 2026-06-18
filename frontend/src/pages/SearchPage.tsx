import { useEffect, useRef, useState } from "react";
import { api } from "../api/client";
import { Banner } from "../components/Banner";
import { useAuth } from "../context/AuthContext";
import { useDebounce } from "../hooks/useDebounce";
import type { NoteSearchResult } from "../types";

export function SearchPage() {
  const { token } = useAuth();
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebounce(query.trim(), 300);
  const [results, setResults] = useState<NoteSearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const abortRef = useRef<AbortController | null>(null);

  const queryReady = debouncedQuery.length >= 2;

  useEffect(() => {
    if (!token || !queryReady) {
      setResults([]);
      setLoading(false);
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError("");

    api
      .searchNotes(debouncedQuery, token)
      .then((data) => {
        if (!controller.signal.aborted) setResults(data);
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setError(err instanceof Error ? err.message : "Search failed");
          setResults([]);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [debouncedQuery, token, queryReady]);

  return (
    <div className="p-4 md:p-8">
      <h1 className="text-3xl font-black uppercase tracking-tight">Search</h1>
      <p className="mt-1 font-mono text-xs font-bold uppercase text-[var(--color-muted)]">
        Semantic · live
      </p>

      <div className="relative mt-6">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Query your notes..."
          className="w-full border border-[var(--color-border)] bg-black px-4 py-3 font-bold transition-colors placeholder:text-[var(--color-muted)] focus:border-white"
          autoFocus
        />
        {loading && (
          <div className="absolute bottom-0 left-0 h-0.5 w-full overflow-hidden bg-[var(--color-border)]">
            <div className="search-bar-active h-full w-full bg-white" />
          </div>
        )}
      </div>

      <p className="mt-2 font-mono text-[10px] font-bold uppercase text-[var(--color-muted)]">
        {query.length} chars
        {queryReady ? " · searching" : " · type 2+ chars"}
        {!loading && queryReady && ` · ${results.length} hits`}
      </p>

      {error && (
        <div className="mt-4">
          <Banner message={error} onDismiss={() => setError("")} />
        </div>
      )}

      <div className="mt-6 space-y-3">
        {!loading && queryReady && results.length === 0 && (
          <p className="text-sm font-bold uppercase text-[var(--color-muted)]">
            No matches
          </p>
        )}

        {results.map((result, index) => (
          <article
            key={result.note_id}
            className="result-enter border border-[var(--color-border)] p-4 transition-colors hover:border-white"
            style={{ animationDelay: `${index * 60}ms` }}
          >
            <div className="mb-2 flex items-center justify-between gap-3">
              <h3 className="font-black">{result.title}</h3>
              <span className="font-mono text-[10px] font-black uppercase">
                {(result.score * 100).toFixed(0)}%
              </span>
            </div>
            <p className="text-sm text-[var(--color-muted)]">
              {result.content_snippet}
            </p>
          </article>
        ))}
      </div>
    </div>
  );
}