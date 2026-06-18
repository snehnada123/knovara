import { memo } from "react";
import type { Note } from "../types";

interface NoteCardProps {
  note: Note;
  index: number;
  onEdit: (note: Note) => void;
  onDelete: (id: string) => void;
  deleting?: boolean;
  isNew?: boolean;
}

export const NoteCard = memo(function NoteCard({
  note,
  index,
  onEdit,
  onDelete,
  deleting,
  isNew,
}: NoteCardProps) {
  const date = new Date(note.updated_at).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });

  return (
    <article
      className={`card-enter border border-[var(--color-border)] p-4 transition-transform duration-200 hover:-translate-y-0.5 hover:border-white ${
        deleting ? "card-exit opacity-40" : ""
      } ${isNew ? "border-white" : ""}`}
      style={{ animationDelay: `${Math.min(index * 50, 300)}ms` }}
    >
      <div className="mb-2 flex items-start justify-between gap-3">
        <h3 className="text-base font-black leading-tight">{note.title}</h3>
        <span className="shrink-0 font-mono text-[10px] font-bold uppercase text-[var(--color-muted)]">
          {date}
        </span>
      </div>
      <p className="line-clamp-3 text-sm leading-relaxed text-[var(--color-muted)]">
        {note.content}
      </p>
      <div className="mt-4 flex gap-2">
        <button
          type="button"
          onClick={() => onEdit(note)}
          className="btn-press border border-[var(--color-border)] px-3 py-1 text-[10px] font-bold uppercase tracking-wide transition-colors hover:bg-white hover:text-black"
        >
          Edit
        </button>
        <button
          type="button"
          onClick={() => onDelete(note.id)}
          disabled={deleting}
          className="btn-press border border-[var(--color-border)] px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-[var(--color-danger)] transition-colors hover:border-[var(--color-danger)] disabled:opacity-50"
        >
          Del
        </button>
      </div>
    </article>
  );
});