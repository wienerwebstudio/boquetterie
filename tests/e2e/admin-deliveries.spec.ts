import { expect, test, type Page } from "@playwright/test";
import path from "node:path";
import { ADMIN_PASSWORD } from "./helpers";

const SHOTS = path.resolve(process.cwd(), "test-results");

/**
 * Admin work views: a paid order for today without partner shows up in the navigation badges,
 * on the overview tiles, under "Heute liefern" (card with Maps link and quick status) and in the
 * order tabs – and not under "Kommende".
 */
const viennaToday = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Vienna" }).format(new Date());

async function login(page: Page, next: string) {
  await page.goto(`/admin/login?next=${encodeURIComponent(next)}`);
  await page.locator("input#password").fill(ADMIN_PASSWORD);
  await page.getByRole("button", { name: "Anmelden" }).click();
  await expect(page).toHaveURL(new RegExp(next.replace(/[?]/g, "\\?")));
}

test("Heute liefern, Ohne Partner, Kommende", async ({ page }) => {
  test.slow();
  await login(page, "/admin/angebote/neu");
  // A paid order for today without partner (offer, paid externally).
  await page.locator("#c-first").fill("Tina");
  await page.locator("#c-last").fill("Heute");
  await page.locator("#c-email").fill("tina.heute@example.com");
  await page.locator("[id^='items.0-title']").fill("Strauß für heute");
  await page.locator("[id^='items.0-price']").fill("50");
  await page.locator("#d-date").fill(viennaToday());
  await page.locator("#d-from").fill("23:00");
  await page.locator("#d-to").fill("23:59");
  await page.locator("#r-street").fill("Wiedner Hauptstraße");
  await page.locator("#r-no").fill("12");
  await page.locator("#r-zip").fill("1040");
  await page.locator("#r-first").fill("Tina");
  await page.locator("#r-phone").fill("+43 664 1234567");
  await page.getByRole("button", { name: "Speichern & senden" }).click();
  await expect(page).toHaveURL(/\/admin\/angebote\/AN-[A-Z0-9]+\?gesendet=1/, { timeout: 30_000 });
  await page.getByRole("button", { name: /Extern bezahlt/ }).click();
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Als bezahlt markieren" }).click();
  const done = page.getByText(/Als bezahlt markiert – Bestellung (BQ-[A-Z0-9]+)/);
  await expect(done).toBeVisible({ timeout: 15_000 });
  const orderId = (await done.textContent())!.match(/BQ-[A-Z0-9]+/)![0];

  // Overview tiles + navigation.
  await page.goto("/admin");
  await expect(page.getByTestId("work-tiles")).toContainText("Heute liefern");
  const nav = page.getByRole("navigation", { name: "Admin-Navigation" });
  await expect(nav.getByRole("link", { name: /Ohne Partner/ })).toBeVisible();

  // Heute liefern: card with address link and quick status.
  await nav.getByRole("link", { name: /Heute liefern/ }).click();
  await expect(page).toHaveURL(/\/admin\/lieferungen$/);
  await expect(page.getByRole("heading", { level: 1, name: "Heute liefern" })).toBeVisible();
  const card = page.getByTestId("delivery-card").filter({ hasText: orderId });
  await expect(card).toContainText("Kein Partner");
  await expect(card.getByRole("link", { name: /Wiedner Hauptstraße 12/ })).toHaveAttribute("href", /google\.com\/maps/);
  await card.getByRole("button", { name: "Unterwegs" }).click();
  await expect(card.getByText(/Status auf „.+“ gesetzt/)).toBeVisible();
  await page.screenshot({ path: path.join(SHOTS, "lieferungen-desktop.png"), fullPage: true });

  // Tabs: in "Ohne Partner" and "Heute", not in "Kommende".
  await page.goto("/admin/bestellungen?ansicht=ohne-partner");
  await expect(page.getByRole("row", { name: new RegExp(orderId) })).toBeVisible();
  await page.goto("/admin/bestellungen?ansicht=kommende");
  await expect(page.getByRole("row", { name: new RegExp(orderId) })).toHaveCount(0);
  await expect(nav.getByRole("link", { name: /Kommende/ })).toHaveAttribute("aria-current", "page");

  // Phone: cards instead of the table.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/admin/bestellungen?ansicht=heute");
  await expect(page.getByTestId("order-card").filter({ hasText: orderId })).toBeVisible();
  await page.screenshot({ path: path.join(SHOTS, "bestellungen-390.png"), fullPage: true });
  await page.goto("/admin/lieferungen");
  await page.screenshot({ path: path.join(SHOTS, "lieferungen-390.png"), fullPage: true });
  await page.goto("/admin/bestellungen?ansicht=heute");
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(overflow).toBeLessThanOrEqual(390);
});
