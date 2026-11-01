import type { LucideIcon } from "lucide-react";

interface Props {
  icon: LucideIcon;
  children: React.ReactNode;
}

/** Placeholder standar utk tabel tanpa data — dipakai lintas fitur agar konsisten. */
export function TableEmptyState({ icon: Icon, children }: Props) {
  return (
    <div className="flex flex-col items-center gap-2 py-16 text-center text-muted-foreground">
      <Icon className="size-8" />
      <p className="max-w-sm text-sm">{children}</p>
    </div>
  );
}
