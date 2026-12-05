import Link from "next/link";
import { notFound } from "next/navigation";
import { Eye } from "lucide-react";
import { getPartners } from "@/lib/cms";
import { loadPartnerLedger } from "@/lib/partner-portal";
import { PageHeader } from "@/components/admin/controls";
import { PartnerDashboard } from "@/app/partner/dashboard";

export const dynamic = "force-dynamic";

/** Admin preview of a partner's portal – exactly what the partner sees, read-only (no confirming). */
export default async function PartnerPortalPreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: raw } = await params;
  const id = decodeURIComponent(raw);
  const partner = (await getPartners()).find((p) => p.id === id);
  if (!partner) notFound();
  const ledger = await loadPartnerLedger(partner.id);
  return (
    <div className="space-y-6">
      <PageHeader
        back={{ href: `/admin/partner-abrechnung/${encodeURIComponent(partner.id)}`, label: `${partner.name} – Abrechnung` }}
        title={`Portal von ${partner.name}`}
        description="So sieht der Partner sein Portal. Nur zum Ansehen – bestätigen kann hier nur der Partner selbst."
      />
      <p className="inline-flex items-center gap-2 rounded-full bg-[#eef4ff] px-3 py-1.5 text-[13px] font-semibold text-[#1d4ed8]" data-testid="portal-preview"><Eye className="size-4" aria-hidden />Vorschau – Ansicht des Partners</p>
      <div className="max-w-2xl rounded-2xl border border-line bg-ivory p-5 sm:p-8">
        <PartnerDashboard partnerId={partner.id} ledger={ledger} readOnly />
      </div>
      <p className="text-[13px] text-ink-muted"><Link href="/partner" className="font-semibold text-[#0a6644] hover:underline">/partner</Link> – hier meldet sich der Partner mit seiner freigeschalteten E-Mail an.</p>
    </div>
  );
}
