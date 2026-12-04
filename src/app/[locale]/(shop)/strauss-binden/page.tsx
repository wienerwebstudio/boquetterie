import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getConfigurator, getSettings } from "@/lib/content";
import { breadcrumbLd, JsonLd } from "@/lib/seo";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { BouquetBuilder } from "@/components/configurator/bouquet-builder";
import { ClientMessages } from "@/i18n/scope";
import { configuratorLive } from "@/lib/configurator";
import { isAdminAuthenticated } from "@/lib/admin-session";
import { pageMetadata } from "@/lib/metadata";
import { routes } from "@/lib/urls";
import { getI18n } from "@/i18n/server";

// The admin preview depends on the session cookie.
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const [config, { m }] = await Promise.all([getConfigurator(), getI18n()]);
  return pageMetadata({
    title: m.configurator.metaTitle,
    description: m.configurator.metaDescription,
    path: routes.configurator,
    noindex: !configuratorLive(config),
  });
}

/**
 * "Strauß selbst binden". Public once the switch in the admin is on AND every price is set
 * (`configuratorLive`); until then only a signed-in admin sees the page (preview) – everyone
 * else gets the 404.
 */
export default async function ConfiguratorPage() {
  const [config, settings, { m }] = await Promise.all([getConfigurator(), getSettings(), getI18n()]);
  const live = configuratorLive(config);
  if (!live && !(await isAdminAuthenticated())) notFound();
  const t = m.configurator;

  return (
    <article>
      {/* On the phone the screen belongs to the game: no breadcrumb and intro, only a small headline. */}
      <header className="container-x pt-3 sm:pt-8">
        <div className="hidden sm:block"><Breadcrumbs items={[{ label: t.title }]} /></div>
        <h1 className="font-serif text-[1.45rem] leading-tight text-ink sm:mt-6 sm:text-[2.4rem]">{t.title}</h1>
        <p className="mt-2 hidden max-w-2xl text-[15px] leading-relaxed text-ink-muted sm:block">{t.intro}</p>
      </header>
      <div className="container-x py-3 sm:py-10">
        <ClientMessages ns={["configurator"]}>
          <BouquetBuilder config={config} preview={!live} />
        </ClientMessages>
      </div>
      {live && <JsonLd data={breadcrumbLd([{ name: m.shop.breadcrumbs.home, url: "/" }, { name: t.title, url: routes.configurator }], settings)} />}
    </article>
  );
}
