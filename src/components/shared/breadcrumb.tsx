import Link from "next/link";
import { ChevronRight } from "lucide-react";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export function Breadcrumb({ items }: { items: BreadcrumbItem[] }) {
  return (
    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;
        return (
          <div key={idx} className="flex items-center gap-1.5">
            {idx > 0 && <ChevronRight className="size-3.5 text-muted-foreground/50 shrink-0" />}
            {item.href && !isLast ? (
              <Link href={item.href} className="transition-colors hover:text-foreground truncate max-w-xs">
                {item.label}
              </Link>
            ) : (
              <span className={`truncate max-w-xs ${isLast ? "font-medium text-foreground" : ""}`}>
                {item.label}
              </span>
            )}
          </div>
        );
      })}
    </nav>
  );
}

