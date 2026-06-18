interface BannerProps {
  message: string;
  variant?: "error" | "info";
  onDismiss?: () => void;
}

export function Banner({ message, variant = "error", onDismiss }: BannerProps) {
  if (!message) return null;

  return (
    <div
      role="alert"
      className={`flex items-center justify-between border px-4 py-3 text-sm font-bold ${
        variant === "error"
          ? "border-[var(--color-danger)] text-[var(--color-danger)]"
          : "border-[var(--color-border)] text-[var(--color-fg)]"
      }`}
    >
      <span>{message}</span>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="ml-4 font-black uppercase tracking-wide text-[var(--color-muted)] hover:text-white"
          aria-label="Dismiss"
        >
          ×
        </button>
      )}
    </div>
  );
}