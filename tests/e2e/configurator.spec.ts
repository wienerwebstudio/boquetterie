import { expect, test, type Page } from "@playwright/test";
import { ADMIN_PASSWORD, PLZ_SERVED, gotoPage } from "./helpers";

/**
 * "Strauß selbst binden": paper → flowers → summary → cart → mock payment → order.
 * The fixture (tests/fixtures/content/configurator.json) switches the configurator on with
 * test prices: rose 4, standard 2.5, green 1.5, paper 2, binding 6 – min. 7 stems.
 */

const add = async (page: Page, id: string, times: number) => {
  const plus = page.getByTestId(`flower-${id}`).getByRole("button", { name: /hinzufügen/ });
  for (let i = 0; i < times; i++) await plus.click();
};

async function adminLogin(page: Page, next: string) {
  await page.goto(`/admin/login?next=${encodeURIComponent(next)}`);
  await page.locator("input#password").fill(ADMIN_PASSWORD);
  await page.getByRole("button", { name: "Anmelden" }).click();
  await expect(page).toHaveURL(new RegExp(`${next.replace(/[/-]/g, "\\$&")}$`));
}

test.describe("Strauß selbst binden", () => {
  test("Einstieg auf der Startseite und unter „Blumen“", async ({ page }) => {
    await gotoPage(page, "/");
    const teaser = page.getByTestId("configurator-teaser");
    await expect(teaser.getByRole("heading", { name: "Strauß selbst binden" })).toBeVisible();
    await teaser.getByRole("link", { name: "Jetzt zusammenstellen" }).click();
    await expect(page).toHaveURL(/\/strauss-binden$/);
    await expect(page.getByRole("heading", { level: 1, name: "Strauß selbst binden" })).toBeVisible();
    // Public page: no admin preview banner.
    await expect(page.getByTestId("configurator-preview-banner")).toHaveCount(0);

    await gotoPage(page, "/blumen");
    await expect(page.getByTestId("configurator-teaser").getByRole("link", { name: "Jetzt zusammenstellen" })).toHaveAttribute("href", "/strauss-binden");
  });

  test("Zusammenstellen, Preis, Regeln und Vorschau", async ({ page }) => {
    await gotoPage(page, "/strauss-binden");
    const next = page.getByTestId("bouquet-next");
    const price = page.getByTestId("bouquet-price");

    /* ---- Schritt 1: Papier (ein Papier = vorgewählt) ---- */
    await expect(page.getByTestId("paper-kraft")).toHaveAttribute("aria-pressed", "true");
    await expect(price).toContainText("8,00"); // paper 2 + binding 6
    await next.click();

    /* ---- Schritt 2: Blumen ---- */
    await expect(page.getByRole("heading", { name: "Stell deine Blumen zusammen" })).toBeVisible();
    // Switched-off flowers (AI-only pictures) are not offered.
    await expect(page.getByTestId("flower-sprayrose-dunkelrot")).toHaveCount(0);
    await expect(next).toBeDisabled();
    await add(page, "rose-dunkelrot", 3);
    await add(page, "rose-cremeweiss", 2);
    await expect(page.getByTestId("stem-count")).toContainText("5 Stiele");
    await expect(page.getByTestId("stem-count")).toContainText("mind. 7, max. 40");
    await expect(next).toBeDisabled(); // below the minimum
    await page.getByTestId("group-nelken").click();
    await add(page, "nelke-rot", 2);
    await page.getByTestId("group-gruen").click();
    await add(page, "eukalyptus", 2);
    await expect(page.getByTestId("stem-count")).toContainText("9 Stiele");
    await expect(price).toContainText("36,00");
    // One layer per stem between the two paper layers.
    const preview = page.getByTestId("bouquet-preview");
    await expect(preview.locator("img[data-layer='stem']")).toHaveCount(9);
    await expect(preview.locator("img[data-layer='paper-back']")).toHaveCount(1);
    await expect(preview.locator("img[data-layer='paper-front']")).toHaveCount(1);
    await expect(preview).toHaveAttribute("aria-label", /3 × Rose Dunkelrot/);
    // Minus removes a stem again.
    await page.getByTestId("flower-eukalyptus").getByRole("button", { name: /entfernen/ }).click();
    await expect(price).toContainText("34,50");
    await add(page, "eukalyptus", 1);
    await expect(price).toContainText("36,00");

    // The selection survives a reload (session storage).
    await page.reload();
    await expect(page.getByTestId("bouquet-price")).toContainText("36,00");
    await page.getByTestId("bouquet-next").click();
    await page.getByTestId("bouquet-next").click();

    /* ---- Schritt 3: Zusammenfassung ---- */
    const summary = page.getByTestId("bouquet-summary");
    await expect(summary).toContainText("Rose Dunkelrot");
    await expect(summary).toContainText("Papier Kraft");
    await expect(summary).toContainText("Binden von Hand");
    await expect(page.getByTestId("bouquet-total")).toContainText("36,00");
    await expect(page.getByText(/Die Vorschau ist eine Illustration/)).toBeVisible();
  });

  test("Bestellung mit Mock-Zahlung: Zusammensetzung in Warenkorb, Bestellung und Admin @slow", async ({ page, request }) => {
    test.slow();
    await gotoPage(page, "/strauss-binden");
    await page.getByTestId("bouquet-next").click();
    await add(page, "rose-dunkelrot", 3);
    await add(page, "rose-cremeweiss", 2);
    await page.getByTestId("group-nelken").click();
    await add(page, "nelke-rot", 2);
    await page.getByTestId("group-gruen").click();
    await add(page, "eukalyptus", 2);
    await page.getByTestId("bouquet-next").click();
    await expect(page.getByTestId("bouquet-total")).toContainText("36,00");

    const form = page.getByRole("form", { name: "Lieferprüfung" });
    await form.getByPlaceholder("PLZ des Empfängers").fill(PLZ_SERVED);
    await form.getByRole("button", { name: "Prüfen" }).click();
    await expect(page.getByText("Wir liefern an diese Adresse.")).toBeVisible();
    await page.getByLabel("Wunsch an die Floristik (optional)").fill("Bitte rund gebunden");

    await page.getByTestId("bouquet-next").click();
    const drawer = page.getByRole("dialog", { name: /Warenkorb/ });
    const line = drawer.getByRole("article", { name: /Strauß selbst gebunden, 9 Stiele/ });
    await expect(line).toBeVisible();
    await expect(line).toContainText("36,00");
    await expect(line).toContainText("Papier Kraft");
    // The picture of the line is the rendered composition.
    const src = await line.locator("img").first().getAttribute("src");
    expect(src).toContain("/api/configurator/preview/kraft_eukalyptus.2_nelke-rot.2_rose-cremeweiss.2_rose-dunkelrot.3");
    const picture = await request.get(src!);
    expect(picture.status()).toBe(200);
    expect(picture.headers()["content-type"]).toBe("image/jpeg");
    expect((await picture.body()).length).toBeGreaterThan(5_000);
    expect((await request.get("/api/configurator/preview/kraft_tulpe.3")).status()).toBe(404);
    expect((await request.get("/api/configurator/preview/kraft_rose-dunkelrot.999")).status()).toBe(404);

    await drawer.getByRole("link", { name: /Sicher zur Kasse/ }).click();
    await expect(page).toHaveURL(/\/checkout/);

    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Wohin dürfen wir liefern?");
    await page.getByLabel("Vorname").fill("Anna");
    await page.getByLabel("Nachname").fill("Huber");
    await page.getByLabel("Straße").fill("Wiedner Hauptstraße");
    await page.getByLabel("Hausnummer").fill("12");
    const zip = page.getByLabel("PLZ");
    if ((await zip.inputValue()) !== PLZ_SERVED) await zip.fill(PLZ_SERVED);
    await page.getByLabel("Telefonnummer für die Zustellung").fill("+43 664 1234567");
    await expect(page.getByText(/Lieferung möglich/)).toBeVisible();
    await page.getByRole("button", { name: "Weiter" }).click();

    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Wann soll der Strauß ankommen?");
    const dates = page.getByRole("radiogroup", { name: "Lieferdatum" });
    const firstDate = dates.getByRole("radio").first();
    await expect(firstDate).toBeAttached();
    if (!(await firstDate.isChecked())) await dates.locator("label").first().click();
    const windows = page.getByRole("radiogroup", { name: "Lieferzeitfenster" });
    await windows.locator("label").first().click();
    await expect(windows.getByRole("radio").first()).toBeChecked();
    await page.getByRole("button", { name: "Weiter" }).click();

    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Grußkarten kommen bald");
    await page.getByRole("button", { name: "Weiter" }).click();

    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Deine Kontaktdaten");
    await page.getByLabel("Vorname").fill("Paul");
    await page.getByLabel("Nachname").fill("Maier");
    await page.getByLabel("E-Mail-Adresse").fill("paul.maier@example.com");
    await page.getByRole("textbox", { name: "Telefon", exact: true }).fill("0664 7654321");
    await page.getByRole("checkbox", { name: /AGB/ }).check();
    await page.getByRole("button", { name: "Weiter" }).click();

    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Fast geschafft");
    const mockCard = page.getByRole("radio", { name: /Kreditkarte/ });
    await expect(async () => {
      await page.locator("label", { hasText: "Kreditkarte" }).click();
      await expect(mockCard).toBeChecked({ timeout: 1_000 });
    }).toPass({ timeout: 15_000 });
    await page.getByRole("button", { name: /Jetzt kaufen/ }).click();

    /* ---- Bestellseite ---- */
    await expect(page).toHaveURL(/\/bestellung\/BQ-[A-Z0-9]+\?token=/, { timeout: 30_000 });
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Danke");
    const items = page.locator("section").filter({ hasText: "Strauß selbst gebunden" }).first();
    await expect(items).toContainText("3 × Rose Dunkelrot");
    await expect(items).toContainText("2 × Eukalyptus");
    await expect(items).toContainText("Papier: Kraft");
    await expect(items).toContainText("36,00");
    const orderId = /BQ-[A-Z0-9]+/.exec(page.url())![0];

    /* ---- Admin: Zusammensetzung, Wunsch, kein hinterlegtes Budget ---- */
    await adminLogin(page, `/admin/bestellungen/${orderId}`);
    const body = page.locator("main");
    await expect(body).toContainText("Strauß selbst gebunden");
    await expect(body).toContainText("3 × Rose Dunkelrot");
    await expect(body).toContainText("Papier: Kraft");
    await expect(body).toContainText("Bitte rund gebunden");
    await expect(page.getByTestId("line-budget").first()).toContainText("nicht hinterlegt");
  });

  test("Admin: Einstellungen mit Status und Vorschau-Link", async ({ page }) => {
    await adminLogin(page, "/admin/konfigurator");
    await expect(page.getByRole("heading", { level: 1, name: "Strauß selbst binden" })).toBeVisible();
    await expect(page.getByTestId("configurator-status")).toContainText("live");
    await expect(page.getByTestId("configurator-preview-link")).toHaveAttribute("href", "/strauss-binden");
    await expect(page.getByLabel("Konfigurator für Kund:innen einschalten")).toBeChecked();
    await expect(page.getByLabel("Bindegebühr (€, 0 = keine)")).toHaveValue("6");
  });
});
