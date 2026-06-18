import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../api/client";
import { AnimatedCounter } from "../components/AnimatedCounter";
import { Banner } from "../components/Banner";
import { NoteCard } from "../components/NoteCard";
import { NoteEditor } from "../components/NoteEditor";
import { NoteSkeleton } from "../components/Skeleton";
import { useAuth } from "../context/AuthContext";
import type { Note } from "../types";

function makeOptimisticNote(data: { title: string; content: string }): Note {
  const now = new Date().toISOString();
  return {
    id: `temp-${crypto.randomUUID()}`,
    title: data.title,
    content: data.content,
    created_at: now,
    updated_at: now,
  };
}

export function NotesPage() {
  const { token } = useAuth();
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Note | null>(null);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [newNoteId, setNewNoteId] = useState<string | null>(null);
  const [filter, setFilter] = useState("");
  const notesRef = useRef(notes);
  notesRef.current = notes;

  const loadNotes = useCallback(async () => {
    if (!token) return;
    try {
      const data = await api.getNotes(token);
      setNotes(data);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load notes");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadNotes();
  }, [loadNotes]);

  const filteredNotes = filter.trim()
    ? notes.filter(
        (n) =>
          n.title.toLowerCase().includes(filter.toLowerCase()) ||
          n.content.toLowerCase().includes(filter.toLowerCase()),
      )
    : notes;

  const openCreate = () => {
    setEditing(null);
    setCreating(true);
  };

  const openEdit = (note: Note) => {
    setCreating(false);
    setEditing(note);
  };

  const closeEditor = () => {
    setCreating(false);
    setEditing(null);
  };

  const handleCreate = (data: { title: string; content: string }) => {
    if (!token) return;

    const optimistic = makeOptimisticNote(data);
    setNewNoteId(optimistic.id);
    setNotes((prev) => [optimistic, ...prev]);
    closeEditor();
    setTimeout(() => setNewNoteId(null), 600);

    void api.createNote(data, token).then(
      (saved) => {
        setNotes((prev) =>
          prev.map((n) => (n.id === optimistic.id ? saved : n)),
        );
      },
      (err) => {
        setNotes((prev) => prev.filter((n) => n.id !== optimistic.id));
        setError(err instanceof Error ? err.message : "Failed to create note");
        setCreating(true);
      },
    );
  };

  const handleUpdate = (data: { title: string; content: string }) => {
    if (!token || !editing) return;

    const prevNote = editing;
    const optimistic: Note = {
      ...prevNote,
      ...data,
      updated_at: new Date().toISOString(),
    };

    setNotes((prev) =>
      prev.map((n) => (n.id === prevNote.id ? optimistic : n)),
    );
    closeEditor();

    void api.updateNote(prevNote.id, data, token).then(
      (saved) => {
        setNotes((prev) =>
          prev.map((n) => (n.id === prevNote.id ? saved : n)),
        );
      },
      (err) => {
        setNotes((prev) =>
          prev.map((n) => (n.id === prevNote.id ? prevNote : n)),
        );
        setError(err instanceof Error ? err.message : "Failed to update note");
        setEditing(prevNote);
      },
    );
  };

  const handleDelete = (id: string) => {
    if (!token || !confirm("Delete this note?")) return;

    const snapshot = notesRef.current;
    if (!snapshot.find((n) => n.id === id)) return;

    setDeletingId(id);
    setNotes((prev) => prev.filter((n) => n.id !== id));

    void api.deleteNote(id, token).then(
      () => {
        setDeletingId(null);
        if (editing?.id === id) closeEditor();
      },
      (err) => {
        setNotes(snapshot);
        setDeletingId(null);
        setError(err instanceof Error ? err.message : "Failed to delete note");
      },
    );
  };

  const showEditor = creating || editing;

  return (
    <div className="p-4 md:p-8">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-black uppercase tracking-tight">Notes</h1>
          <p className="mt-1 font-mono text-xs font-bold uppercase text-[var(--color-muted)]">
            <AnimatedCounter value={notes.length} /> total
            {filter && ` · ${filteredNotes.length} shown`}
          </p>
        </div>
        {!showEditor && (
          <button
            type="button"
            onClick={openCreate}
            className="btn-press bg-white px-4 py-2 text-xs font-black uppercase tracking-wide text-black transition-colors hover:bg-[var(--color-muted)]"
          >
            + New
          </button>
        )}
      </div>

      {!showEditor && notes.length > 0 && (
        <input
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Filter notes..."
          className="mb-4 w-full border border-[var(--color-border)] bg-black px-3 py-2 text-sm font-bold transition-colors placeholder:text-[var(--color-muted)] focus:border-white sm:max-w-xs"
        />
      )}

      {error && (
        <div className="mb-4">
          <Banner message={error} onDismiss={() => setError("")} />
        </div>
      )}

      {showEditor && (
        <div className="mb-6">
          <NoteEditor
            note={editing}
            onSave={editing ? handleUpdate : handleCreate}
            onCancel={closeEditor}
          />
        </div>
      )}

      {loading ? (
        <NoteSkeleton />
      ) : notes.length === 0 && !creating ? (
        <div className="card-enter border border-dashed border-[var(--color-border)] py-20 text-center">
          <p className="text-lg font-black uppercase">Empty</p>
          <button
            type="button"
            onClick={openCreate}
            className="btn-press mt-4 bg-white px-4 py-2 text-xs font-black uppercase text-black"
          >
            Create first note
          </button>
        </div>
      ) : filteredNotes.length === 0 ? (
        <p className="text-sm font-bold uppercase text-[var(--color-muted)]">
          No notes match filter
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {filteredNotes.map((note, index) => (
            <NoteCard
              key={note.id}
              note={note}
              index={index}
              onEdit={openEdit}
              onDelete={handleDelete}
              deleting={deletingId === note.id}
              isNew={note.id === newNoteId}
            />
          ))}
        </div>
      )}
    </div>
  );
}