import type { Metadata } from "next";
import type { ReactNode } from "react";
import { LogOut } from "lucide-react";
import { getPartnerSession } from "@/lib/partner-auth";
import { loadPartnerLedger } from "@/lib/partner-portal";
import { PartnerLoginForm } from "./login-form";
import { PartnerDashboard } from "./dashboard";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Partner-Portal" };

function Shell({ children, partnerName }: { children: ReactNode; partnerName?: string }) {
  return (
    <div className="mx-auto w-full max-w-2xl px-4 pb-20 pt-6 sm:px-6 sm:pt-10">
      <header className="mb-8 flex items-center justify-between gap-4 border-b border-line pb-4">
        <div className="min-w-0">
          <p className="font-serif text-[26px] leading-none tracking-[0.02em] text-forest">Blumora</p>
          <p className="mt-1 text-[12px] font-semibold uppercase tracking-[0.16em] text-ink-muted">Partner-Portal{partnerName && <span className="block normal-case tracking-normal text-[13px] text-ink">{partnerName}</span>}</p>
        </div>
        {partnerName && (
          <form action="/api/partner/logout" method="post">
            <button type="submit" className="inline-flex h-10 items-center gap-1.5 rounded-full border border-line bg-white px-4 text-[13px] font-semibold text-forest hover:border-forest/50">
              <LogOut className="size-4" aria-hidden />Abmelden
            </button>
          </form>
        )}
      </header>
      <main>{children}</main>
    </div>
  );
}

export default async function PartnerPortalPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [session, sp] = await Promise.all([getPartnerSession(), searchParams]);

  if (!session) {
    return (
      <Shell>
        <p className="eyebrow mb-3">Für Partner-Floristiken</p>
        <h1 className="display-2 text-ink">Anmelden</h1>
        <p className="mt-4 max-w-md text-[15px] leading-relaxed text-ink-muted">Gib die E-Mail-Adresse ein, die Blumora für euch freigeschaltet hat. Wir schicken dir einen Login-Link – ohne Passwort.</p>
        {sp.link === "ungueltig" && <p role="alert" className="mt-5 rounded-md border border-danger/30 bg-rose-100 px-4 py-3 text-[14px] text-burgundy">Der Link ist abgelaufen oder wurde schon verwendet. Bitte fordere einen neuen an.</p>}
        {sp.abgemeldet && <p role="status" className="mt-5 rounded-md border border-line bg-white px-4 py-3 text-[14px] text-ink">Du bist abgemeldet.</p>}
        <div className="mt-8 max-w-md"><PartnerLoginForm /></div>
      </Shell>
    );
  }

  const { partner } = session;
  const ledger = await loadPartnerLedger(partner.id);
  return (
    <Shell partnerName={partner.name}>
      <PartnerDashboard partnerId={partner.id} ledger={ledger} />
    </Shell>
  );
}
