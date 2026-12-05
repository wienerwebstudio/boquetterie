import { expect, test } from "@playwright/test";
import { addAmourToCart, gotoPage } from "./helpers";

test.describe("Produktseite", () => {
  test("Konfiguration: Large, PLZ, Datum → Warenkorb-Drawer; Grußkarte kommt bald", async ({ page }) => {
    await gotoPage(page, "/produkt/amour");
    const card = page.getByRole("region", { name: "Persönliche Grußkarte" });
    await expect(card).toContainText("Kommt bald!");
    await expect(page.getByRole("button", { name: /Persönliche Nachricht hinzufügen/ })).toHaveCount(0);

    await addAmourToCart(page);

    const drawer = page.getByRole("dialog", { name: /Warenkorb/ });
    const line = drawer.getByRole("article", { name: /Amour, Large/ });
    await expect(line).toContainText("Large");
    await expect(line).toContainText("Lieferung");
    await expect(line).toContainText("1040");
    await expect(page.getByRole("dialog", { name: /Warenkorb/ })).toContainText("Grußkarten kommen bald");
    await expect(line).toContainText("89,90");
    await expect(page.getByRole("button", { name: /Warenkorb, 1 Artikel/ })).toBeVisible();
  });

  test("Varianten-URL ?groesse=l wählt Large vor; JSON-LD ist eine ProductGroup mit Offer je Größe", async ({ page }) => {
    await gotoPage(page, "/produkt/amour?groesse=l");
    await expect(page.getByRole("radio", { name: /Large/ })).toBeChecked();
    await expect(page.getByRole("radio", { name: /Medium/ })).not.toBeChecked();
    // The size legend names the selected size (Large = 24 Rosen in the fixture catalogue).
    await expect(page.locator("legend").filter({ hasText: "24 Rosen" })).toBeVisible();
    // Canonical stays without the parameter.
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/produkt\/amour$/);

    const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
    const group = blocks.map((b) => JSON.parse(b)).find((d) => d["@type"] === "ProductGroup");
    expect(group?.productGroupID).toBe("p-amour");
    const large = group.hasVariant.find((v: { sku: string }) => v.sku === "p-amour-l");
    expect(large.offers).toMatchObject({ "@type": "Offer", price: "89.90", priceCurrency: "EUR" });
    expect(large.offers.url).toMatch(/\/produkt\/amour\?groesse=l$/);

    // An unknown size falls back to the default (popular) size.
    await gotoPage(page, "/produkt/amour?groesse=xxl");
    await expect(page.getByRole("radio", { name: /Medium/ })).toBeChecked();
  });
});
