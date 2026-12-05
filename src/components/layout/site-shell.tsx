import type { SiteSettings } from "@/types";
import { getCategories, getDeliveryZones, getOccasions } from "@/lib/content";
import { getLocalNow } from "@/lib/delivery";
import { deliveryBadgeSchedule } from "@/lib/delivery-badge";
import { DeliveryBadgeProvider } from "@/components/shop/delivery-badge";
import { AnnouncementBar } from "./announcement-bar";
import { Header } from "./header";
import { LanguageHint } from "./language-hint";
import { Footer } from "./footer";
import { FooterSlot } from "./footer-slot";
import { CartDrawer } from "@/components/cart/cart-drawer";
import { SearchOverlay } from "@/components/layout/search-overlay";
import { ToastViewport } from "@/components/ui/toast-viewport";
import { ConsentBanner } from "@/components/consent/consent-banner";
import { Analytics } from "@/components/analytics/analytics";
import { ClickTracking } from "@/components/analytics/click-tracking";
import { getI18n } from "@/i18n/server";
import { whatsappSupport } from "@/lib/social";
import { FloatingWhatsapp } from "./floating-whatsapp";

export async function SiteShell({ settings, children }: { settings: SiteSettings; children: React.ReactNode }) {
  const [categories, occasions, zones, { m }] = await Promise.all([getCategories(), getOccasions(), getDeliveryZones(), getI18n()]);
  // "Heute/Morgen lieferbar" on product cards – decided in the browser from this schedule (pages are cached).
  const schedule = deliveryBadgeSchedule(zones, settings, getLocalNow(settings.timezone).date);
  const navCategories = categories.filter((c) => c.showInNav).map((c) => ({ slug: c.slug, name: c.name }));
  const whatsapp = whatsappSupport(settings);
  const navOccasions = occasions.filter((o) => o.featured).map((o) => ({ slug: o.slug, name: o.name, image: o.image }));

  return (
    <DeliveryBadgeProvider schedule={schedule} timezone={settings.timezone}>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:rounded-md focus:bg-forest focus:px-4 focus:py-2 focus:text-ivory">
        {m.layout.skipToContent}
      </a>
      <LanguageHint />
      {settings.announcement.enabled && settings.announcement.messages.length > 0 && (
        <AnnouncementBar messages={settings.announcement.messages} />
      )}
      <Header settings={settings} categories={navCategories} occasions={navOccasions} />
      <main id="main" className="flex-1">{children}</main>
      <FooterSlot brandName={settings.brand.name}>
        <Footer settings={settings} />
      </FooterSlot>
      <CartDrawer cardsEnabled={settings.greetingCard?.enabled === true} />
      <SearchOverlay />
      {whatsapp && <FloatingWhatsapp href={whatsapp.href} />}
      <ToastViewport />
      <ConsentBanner />
      <Analytics />
      <ClickTracking />
    </DeliveryBadgeProvider>
  );
}
