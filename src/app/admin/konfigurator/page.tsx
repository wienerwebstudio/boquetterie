import Link from "next/link";
import { getConfigurator } from "@/lib/cms";
import { Banner, PageHeader } from "@/components/admin/controls";
import { EntityForm } from "@/components/admin/entity-form";
import { loadOptions } from "@/components/admin/options";
import { configuratorSchema } from "@/components/admin/schemas";
import type { Json } from "@/components/admin/paths";
import { configuratorIssues, CONFIGURATOR_PATH } from "@/lib/configurator";

export const dynamic = "force-dynamic";

export default async function Page() {
  const [data, options] = await Promise.all([getConfigurator(), loadOptions(configuratorSchema.sections)]);
  const issues = configuratorIssues(data);
  return (
    <>
      <PageHeader title={configuratorSchema.title} description={configuratorSchema.description}
        actions={<Link href={CONFIGURATOR_PATH} target="_blank" className="text-[13px] font-semibold text-[#0a6644] underline-offset-4 hover:underline" data-testid="configurator-preview-link">Vorschau ansehen</Link>} />
      {issues.length > 0 ? (
        <Banner tone="warn" className="mb-5">
          <div data-testid="configurator-issues">
            <p className="font-semibold">Noch nicht bestellbar – Kund:innen sehen den Konfigurator nicht{data.enabled ? ", obwohl der Schalter an ist" : ""}.</p>
            <ul className="mt-1 list-disc pl-5">{issues.map((i) => <li key={i}>{i}</li>)}</ul>
          </div>
        </Banner>
      ) : (
        <Banner tone={data.enabled ? "success" : "info"} className="mb-5">
          <span data-testid="configurator-status">{data.enabled ? "Der Konfigurator ist live: Kund:innen sehen ihn im Shop." : "Alles eingetragen. Der Konfigurator ist noch aus – nur ihr seht die Vorschau."}</span>
        </Banner>
      )}
      <EntityForm
        title={configuratorSchema.title}
        sections={configuratorSchema.sections}
        initial={data as unknown as Json}
        options={options}
        collection={configuratorSchema.collection}
        kind="singleton"
      />
    </>
  );
}
