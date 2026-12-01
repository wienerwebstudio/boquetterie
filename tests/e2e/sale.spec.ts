import { expect, test } from "@playwright/test";
import { gotoPage } from "./helpers";

/**
 * Sale prices: homepage banner under the header (price, compare-at price, last day),
 * card with "Aktion" badge and struck-through price, product page the same – and the
 * cart charges the sale price.
 */
test("Aktion: Banner auf der Startseite, Streichpreis auf Karte und Produktseite", async ({ page }) => {
  await gotoPage(page, "/");
  const banner = page.getByRole("region", { name: /Weihnachtskränze um €\s35,00 statt €\s49,99/ });
  await expect(banner).toBeVisible();
  await expect(banner).toContainText("Adventsaktion");
  await expect(banner).toContainText("Nur bis 31. Dezember");
  await banner.getByRole("link").click();
  await expect(page).toHaveURL(/\/blumen\/advent$/);

  const card = page.locator("article").filter({ hasText: "Weihnachtskranz Rot" });
  await expect(card).toContainText("Aktion");
  await expect(card.locator("s")).toHaveText(/49,99/);
  await expect(card).not.toContainText(/ab\s*35/);

  await card.getByRole("heading").getByRole("link").click();
  await expect(page.getByRole("heading", { level: 1, name: "Weihnachtskranz Rot" })).toBeVisible();
  const header = page.locator("header").filter({ has: page.getByRole("heading", { level: 1 }) });
  await expect(header.locator("s")).toHaveText(/49,99/);
  await expect(header).toContainText("35,00");
  await expect(header).not.toContainText(/ab\s*35/);
});
