import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { Banner } from "../components/Banner";
import { useAuth } from "../context/AuthContext";

export function RegisterPage() {
  const { register, user, loading } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!loading && user) return <Navigate to="/notes" replace />;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (password.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      await register(email.trim(), password, fullName.trim() || undefined);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-enter flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <h1 className="mb-8 text-center text-5xl font-black uppercase tracking-tighter">
          Knovara
        </h1>

        <form
          onSubmit={handleSubmit}
          className="border border-[var(--color-border)] p-6 transition-colors focus-within:border-white"
        >
          {error && (
            <div className="mb-4">
              <Banner message={error} onDismiss={() => setError("")} />
            </div>
          )}

          <div className="space-y-3">
            <input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full border border-[var(--color-border)] bg-black px-3 py-3 font-bold transition-colors placeholder:text-[var(--color-muted)] focus:border-white"
              placeholder="Name (optional)"
            />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              className="w-full border border-[var(--color-border)] bg-black px-3 py-3 font-bold transition-colors placeholder:text-[var(--color-muted)] focus:border-white"
              placeholder="Email"
            />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
              autoComplete="new-password"
              className="w-full border border-[var(--color-border)] bg-black px-3 py-3 font-bold transition-colors placeholder:text-[var(--color-muted)] focus:border-white"
              placeholder="Password (8+)"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="btn-press mt-5 w-full bg-white py-3 text-xs font-black uppercase tracking-wide text-black transition-opacity disabled:opacity-50"
          >
            {submitting ? "..." : "Create"}
          </button>

          <p className="mt-5 text-center text-xs font-bold uppercase text-[var(--color-muted)]">
            <Link to="/login" className="text-white hover:underline">
              Sign in
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}