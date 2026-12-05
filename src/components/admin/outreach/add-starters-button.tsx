"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ListPlus } from "lucide-react";
import { addMissingStarterTemplatesAction } from "@/app/admin/outreach/actions";

/** "Fehlende Startvorlagen ergänzen": adds only starters whose id is missing, edits stay as they are. */
export function AddStartersButton({ count }: { count: number }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [message, setMessage] = useState("");
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        disabled={pending}
        onClick={() => start(async () => {
          const r = await addMissingStarterTemplatesAction();
          setMessage(r.message);
          if (r.ok) router.refresh();
        })}
        className="inline-flex h-9 items-center gap-1.5 rounded-md border border-line bg-white px-3 text-[13px] font-semibold text-ink transition-colors hover:border-forest disabled:opacity-60"
      >
        <ListPlus className="size-4" aria-hidden /> {count} fehlende Startvorlage{count === 1 ? "" : "n"} ergänzen
      </button>
      {message && <p role="status" className="text-[13px] text-ink-muted">{message}</p>}
    </div>
  );
}
