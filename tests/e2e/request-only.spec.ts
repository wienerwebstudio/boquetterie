import { expect, test } from "@playwright/test";
import { gotoPage } from "./helpers";

/**
 * Bouquets "auf Bestellung": own category with a hint to the shop, card badge "Auf Anfrage",
 * no cart on the product page but "Anfrage senden" → request form with the bouquet preselected.
 * Never in the normal shop list.
 */
test("Sträuße auf Bestellung: eigene Kategorie, Anfrage statt Warenkorb", async ({ page }) => {
  // In "Alle Blumen" too – marked "Auf Anfrage", after the bouquets that can be ordered right away.
  await gotoPage(page, "/blumen");
  const cards = page.locator("article");
  await expect(cards.last()).toContainText("Auf Anfrage");
  await expect(cards.first()).not.toContainText("Auf Anfrage");
  await expect(cards.filter({ hasText: "Sunshine Safari" })).toHaveCount(1);
  // Matching collections too (Rosé Harmonie has roses) – again after the bouquets that can be ordered now.
  await gotoPage(page, "/blumen/rosen");
  const roses = page.locator("article");
  await expect(roses.first()).not.toContainText("Auf Anfrage");
  await expect(roses.last()).toContainText("Rosé Harmonie");

  await gotoPage(page, "/blumen/auf-bestellung");
  await expect(page.getByRole("heading", { level: 1, name: "Besondere Sträuße auf Bestellung" })).toBeVisible();
  await expect(page.getByTestId("request-only-note")).toContainText("Lieber heute?");
  const card = page.locator("article").filter({ hasText: "Sunshine Safari" });
  await expect(card).toContainText("Auf Anfrage");
  await expect(card).toContainText("144,90");
  await expect(card).not.toContainText(/ab\s*€/);
  await expect(card.getByTestId("delivery-badge")).toHaveCount(0);

  await card.getByRole("link", { name: "Sunshine Safari", exact: true }).click();
  await expect(page).toHaveURL(/\/produkt\/sunshine-safari/);
  const panel = page.getByTestId("request-only-panel");
  await expect(panel).toContainText("Du bekommst genau diesen Strauß");
  await expect(page.getByRole("button", { name: /In den Warenkorb/ })).toHaveCount(0);
  await expect(page.getByText("Nur die Vase auf dem Foto ist nicht dabei.")).toBeVisible();
  await panel.getByRole("link", { name: "Anfrage senden" }).click();
  await expect(page).toHaveURL(/\/anfrage\?produkt=sunshine-safari/);
  await expect(page.getByLabel("Strauß aus dem Shop", { exact: true })).toHaveValue("sunshine-safari");
});

test("Startseite: eigener Block „Besondere Sträuße“, normale Bestseller ohne Anfrage-Sträuße", async ({ page }) => {
  await gotoPage(page, "/");
  const block = page.locator("#auf-bestellung");
  await expect(block).toContainText("Besondere Sträuße");
  await expect(block).toContainText("Auf Anfrage");
  await expect(page.locator("#bestseller")).not.toContainText("Sunshine Safari");
});
