import Link from "@/components/ui/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/format";
import type { LinkItem } from "@/lib/internal-links";

const COLUMNS = { 1: "", 2: "sm:grid-cols-2", 3: "sm:grid-cols-2 lg:grid-cols-3", 4: "sm:grid-cols-2 lg:grid-cols-4" } as const;

/**
 * One look for every internal link module ("Weitere Anlässe & Themen", home topics, occasion /
 * category topics, product delivery options): eyebrow, heading, a calm list of plain links with
 * 48 px touch targets. Server component; hrefs are German paths, `<Link>` localizes them.
 */
export function LinkList({ id, eyebrow, title, items, className, columns = 3, testId }: {
  id: string;
  eyebrow?: string;
  title: string;
  items: LinkItem[];
  className?: string;
  /** 1 = a single column; otherwise 2 from sm up and this many from lg up. */
  columns?: 1 | 2 | 3 | 4;
  testId?: string;
}) {
  if (!items.length) return null;
  return (
    <nav aria-labelledby={id} className={className} data-testid={testId}>
      {eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}
      <h2 id={id} className="display-3 text-balance text-ink">{title}</h2>
      <ul className={cn("mt-8 grid gap-x-8", COLUMNS[columns])}>
        {items.map((item) => (
          <li key={item.key} className="border-b border-line">
            <Link href={item.href} className="group flex min-h-12 items-center justify-between gap-3 py-3 text-[15px] text-ink transition-colors hover:text-forest">
              <span>{item.label}</span>
              <ArrowRight className="size-4 shrink-0 text-ink-soft transition-transform group-hover:translate-x-1 group-hover:text-forest" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
