const STYLES: Record<string, string> = {
  Settled: "bg-emerald-50 text-credit ring-emerald-200",
  "Pending Review": "bg-amber-50 text-warning ring-amber-200",
  Rejected: "bg-rose-50 text-danger ring-rose-200",
  Blocked: "bg-rose-50 text-danger ring-rose-200",
  Frozen: "bg-zinc-100 text-foreground ring-zinc-300",
  Active: "bg-emerald-50 text-credit ring-emerald-200",
  Pending: "bg-amber-50 text-warning ring-amber-200",
};

export function StatusPill({ label }: { label: string }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${
        STYLES[label] ?? "bg-zinc-100 text-foreground ring-zinc-300"
      }`}
    >
      {label}
    </span>
  );
}

export function transactionStatusLabel(status: string): string {
  if (status === "posted") {
    return "Settled";
  }
  if (status === "pending" || status === "pending_review") {
    return "Pending Review";
  }
  if (status === "rejected") {
    return "Rejected";
  }
  if (status === "blocked") {
    return "Blocked";
  }
  return status;
}
