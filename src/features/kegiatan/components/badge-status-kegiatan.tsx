import { type badgeVariants } from "@/components/ui/badge";
import type { StatusKegiatan } from "@/generated/prisma/client";
import type { VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export type VarianStatusKegiatan = NonNullable<VariantProps<typeof badgeVariants>["variant"]>;

const LABEL: Record<string, string> = {
  draft: "Draf",
  persiapan: "Persiapan",
  berlangsung: "Berlangsung",
  review: "Review",
  final: "Final",
};

const STYLES: Record<string, string> = {
  draft: "border-border/80 text-muted-foreground bg-muted/40",
  persiapan: "border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-400 font-medium",
  berlangsung: "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 font-medium",
  review: "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400 font-medium",
  final: "border-purple-500/40 bg-purple-500/10 text-purple-700 dark:text-purple-400 font-medium",
};

export function BadgeStatusKegiatan({
  status,
  className,
}: {
  status: StatusKegiatan | string;
  className?: string;
}) {
  const label = LABEL[status] ?? status;
  const style = STYLES[status] ?? "border-border text-muted-foreground";

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium leading-none transition-colors whitespace-nowrap",
        style,
        className,
      )}
    >
      {label}
    </span>
  );
}
