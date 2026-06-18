import { useEffect, useRef, useState } from "react";
import type { Note } from "../types";

interface NoteEditorProps {
  note?: Note | null;
  onSave: (data: { title: string; content: string }) => void;
  onCancel: () => void;
}

export function NoteEditor({ note, onSave, onCancel }: NoteEditorProps) {
  const [title, setTitle] = useState(note?.title ?? "");
  const [content, setContent] = useState(note?.content ?? "");
  const [error, setError] = useState("");
  const titleRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setTitle(note?.title ?? "");
    setContent(note?.content ?? "");
    setError("");
    titleRef.current?.focus();
  }, [note]);

  const submit = () => {
    const trimmedTitle = title.trim();
    const trimmedContent = content.trim();
    if (!trimmedTitle || !trimmedContent) {
      setError("Title and content required");
      return;
    }
    setError("");
    onSave({ title: trimmedTitle, content: trimmedContent });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submit();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      submit();
    }
    if (e.key === "Escape") onCancel();
  };

  const dirty =
    title.trim() !== (note?.title ?? "").trim() ||
    content.trim() !== (note?.content ?? "").trim();

  const handleCancel = () => {
    if (dirty && !confirm("Discard unsaved changes?")) return;
    onCancel();
  };

  const charCount = content.length;

  return (
    <form
      onSubmit={handleSubmit}
      onKeyDown={handleKeyDown}
      className="editor-enter border border-white p-5"
    >
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-sm font-black uppercase tracking-wide">
          {note ? "Edit" : "New"}
        </h2>
        <span className="font-mono text-[10px] font-bold text-[var(--color-muted)]">
          {charCount} chars · Ctrl+↵
        </span>
      </div>

      {error && (
        <p className="mb-3 text-sm font-bold text-[var(--color-danger)]">{error}</p>
      )}

      <div className="space-y-3">
        <input
          ref={titleRef}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full border border-[var(--color-border)] bg-black px-3 py-2 font-bold transition-colors placeholder:text-[var(--color-muted)] focus:border-white"
          placeholder="Title"
          maxLength={200}
        />
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          rows={10}
          className="w-full resize-y border border-[var(--color-border)] bg-black px-3 py-2 text-sm leading-relaxed transition-colors placeholder:text-[var(--color-muted)] focus:border-white"
          placeholder="Content"
        />
      </div>

      <div className="mt-4 flex gap-2">
        <button
          type="submit"
          className="btn-press bg-white px-5 py-2 text-xs font-black uppercase tracking-wide text-black transition-colors hover:bg-[var(--color-muted)]"
        >
          Save
        </button>
        <button
          type="button"
          onClick={handleCancel}
          className="btn-press border border-[var(--color-border)] px-5 py-2 text-xs font-bold uppercase tracking-wide text-[var(--color-muted)] transition-colors hover:text-white"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}