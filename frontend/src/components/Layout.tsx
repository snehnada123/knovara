import { NavLink, Outlet } from "react-router-dom";
import { PageTransition } from "./PageTransition";
import { useAuth } from "../context/AuthContext";
import { useClock } from "../hooks/useClock";

const navItems = [
  { to: "/notes", label: "Notes" },
  { to: "/search", label: "Search" },
  { to: "/chat", label: "Chat" },
];

function NavItem({ to, label, mobile }: { to: string; label: string; mobile?: boolean }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        `btn-press font-bold uppercase tracking-wide transition-colors ${
          mobile
            ? `flex-1 py-3 text-center text-[10px] ${
                isActive ? "bg-white text-black" : "text-[var(--color-muted)]"
              }`
            : `mb-1 block border-l-2 px-2 py-2 text-sm transition-all ${
                isActive
                  ? "border-white bg-white text-black"
                  : "border-transparent text-[var(--color-muted)] hover:border-[var(--color-muted)] hover:text-white"
              }`
        }`
      }
    >
      {label}
    </NavLink>
  );
}

export function Layout() {
  const { user, logout } = useAuth();
  const clock = useClock();

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="hidden w-48 shrink-0 flex-col border-r border-[var(--color-border)] md:flex">
        <div className="border-b border-[var(--color-border)] px-5 py-6">
          <h1 className="text-xl font-black uppercase tracking-tight">Knovara</h1>
          <p className="mt-2 font-mono text-[10px] font-bold text-[var(--color-muted)]">
            {clock}
          </p>
        </div>

        <nav className="flex-1 px-3 py-5">
          {navItems.map((item) => (
            <NavItem key={item.to} {...item} />
          ))}
        </nav>

        <div className="border-t border-[var(--color-border)] p-4">
          <p className="mb-3 truncate text-xs font-bold text-[var(--color-muted)]">
            {user?.email}
          </p>
          <button
            type="button"
            onClick={logout}
            className="btn-press w-full border border-[var(--color-border)] py-2 text-xs font-bold uppercase tracking-wide text-[var(--color-muted)] transition-colors hover:border-white hover:text-white"
          >
            Out
          </button>
        </div>
      </aside>

      <main className="min-h-0 min-w-0 flex-1 pb-14 md:pb-0">
        <header className="flex items-center justify-between border-b border-[var(--color-border)] px-4 py-3 md:hidden">
          <span className="text-sm font-black uppercase">Knovara</span>
          <span className="font-mono text-[10px] font-bold text-[var(--color-muted)]">
            {clock}
          </span>
        </header>
        <PageTransition>
          <Outlet />
        </PageTransition>
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-50 flex border-t border-[var(--color-border)] bg-black md:hidden">
        {navItems.map((item) => (
          <NavItem key={item.to} {...item} mobile />
        ))}
      </nav>
    </div>
  );
}