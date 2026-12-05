import { Section } from "@/components/ui/section";
import { LinkList } from "@/components/links/link-list";
import type { LinkItem } from "@/lib/internal-links";
import { getI18n } from "@/i18n/server";

/**
 * "Mehr entdecken" on the home page and on /lieferung: plain links to topic pages of the
 * language (`homeTopicLinks` / `deliveryPageLinks` in src/lib/internal-links.ts), anchored by
 * their human-written titles. Same look as "Weitere Anlässe & Themen" under every topic page.
 */
export async function TopicLinks({ items, id = "home-topics" }: { items: LinkItem[]; id?: string }) {
  if (!items.length) return null;
  const { m } = await getI18n();
  const t = m.content.landing;
  return (
    <Section>
      <LinkList id={id} eyebrow={t.relatedEyebrow} title={t.relatedTitle} items={items} testId="topic-links" />
    </Section>
  );
}
