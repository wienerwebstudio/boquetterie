import { expect, test, type Locator, type Page } from "@playwright/test";
import { ADMIN_PASSWORD, PLZ_SERVED, gotoPage } from "./helpers";

/**
 * "Strauß selbst binden" – the bouquet as a small game: tap flowers into the bouquet, change
 * the paper, pick blooms up, swap and remove them → summary → cart → mock payment → order.
 * The fixture (tests/fixtures/content/configurator.json) switches the configurator on with
 * test prices: rose 4, standard 2.5, green 1.5, paper 2, binding 6 – min. 7 stems.
 */

const add = async (page: Page, id: string, times: number) => {
  const plus = page.getByTestId(`flower-${id}`).getByRole("button", { name: /hinzufügen/ });
  for (let i = 0; i < times; i++) await plus.click();
};

/** 3 dark red roses, 2 cream roses, 2 carnations, 2 eucalyptus = 9 stems, € 36,00 with paper and binding. */
/** Drags with the mouse in small steps, like a hand does (a single jump would not start a drag). */
const drag = async (page: Page, from: Locator, to: Locator | { x: number; y: number }) => {
  const centre = async (l: Locator) => { const b = (await l.boundingBox())!; return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
  const a = await centre(from), b = "x" in to ? to : await centre(to);
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  for (let i = 1; i <= 6; i++) await page.mouse.move(a.x + ((b.x - a.x) * i) / 6, a.y + ((b.y - a.y) * i) / 6);
  await page.mouse.up();
};

const bindBouquet = async (page: Page) => {
  await add(page, "rose-dunkelrot", 3);
  await add(page, "rose-cremeweiss", 2);
  await page.getByTestId("group-nelken").click();
  await add(page, "nelke-rot", 2);
  await page.getByTestId("group-gruen").click();
  await add(page, "eukalyptus", 2);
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

  test("Das Spiel: Papier wechseln, Blumen einsetzen, tauschen, entfernen", async ({ page }) => {
    await gotoPage(page, "/strauss-binden");
    const next = page.getByTestId("bouquet-next");
    const price = page.getByTestId("bouquet-price");
    const preview = page.getByTestId("bouquet-preview");
    const flowerAt = (slot: number) => preview.locator(`[data-flower]:has(> button[data-slot="${slot}"])`);

    /* ---- Papier: das erste ist gewählt, ein Tipp färbt das Einschlagpapier um ---- */
    await expect(price).toContainText("8,00"); // paper 2 + binding 6
    await expect(page.getByTestId("stage-hint")).toBeVisible();
    await page.getByTestId("group-paper").click();
    await expect(page.getByTestId("paper-rosa")).toHaveAttribute("aria-pressed", "true");
    await expect(preview.locator("img[data-layer='paper-back']")).toHaveAttribute("src", /f2b8c6-hinten\.webp$/);
    await page.getByTestId("paper-schwarz").click();
    await expect(preview.locator("img[data-layer='paper-back']")).toHaveAttribute("src", /1f1f22-hinten\.webp$/);
    await expect(preview.locator("img[data-layer='paper-front']")).toHaveAttribute("src", /1f1f22-vorne\.webp$/);

    /* ---- Blumen einsetzen ---- */
    await page.getByTestId("group-rosen").click();
    // Switched-off flowers (AI-only pictures) are not offered.
    await expect(page.getByTestId("flower-sprayrose-dunkelrot")).toHaveCount(0);
    await expect(next).toBeDisabled();
    await add(page, "rose-dunkelrot", 3);
    await add(page, "rose-cremeweiss", 2);
    await expect(page.getByTestId("stage-hint")).toHaveCount(0);
    await expect(page.getByTestId("stem-count")).toContainText("5 Stiele");
    await expect(page.getByTestId("stem-count")).toContainText("mind. 7, max. 40");
    await expect(page.getByTestId("bouquet-status")).toContainText("Noch 2 Stiele bis zum Minimum");
    await expect(next).toBeDisabled(); // below the minimum
    await page.getByTestId("group-nelken").click();
    await add(page, "nelke-rot", 2);
    await page.getByTestId("group-gruen").click();
    await add(page, "eukalyptus", 2);
    await expect(page.getByTestId("stem-count")).toContainText("9 Stiele");
    await expect(page.getByTestId("bouquet-status")).toContainText("Bereit zum Binden");
    await expect(next).toBeEnabled();
    await expect(price).toContainText("36,00");
    // One bloom per stem between the two paper layers; every bloom has its place.
    await expect(preview.locator("[data-layer='focal']")).toHaveCount(7);
    await expect(preview.locator("[data-layer='green']")).toHaveCount(2);
    await expect(preview.locator("[data-layer='foliage']")).toHaveCount(1);
    await expect(preview.getByRole("button", { name: "Rose Dunkelrot, Platz 1" })).toBeAttached();

    /* ---- Blüte ziehen: sie tauscht den Platz mit der, auf der sie abgelegt wird ---- */
    await expect(flowerAt(0)).toHaveAttribute("data-flower", "rose-dunkelrot");
    await expect(flowerAt(3)).toHaveAttribute("data-flower", "rose-cremeweiss");
    await expect(page.getByTestId("drag-hint")).toBeVisible();
    await drag(page, preview.locator('button[data-slot="0"]'), preview.locator('button[data-slot="3"]'));
    await expect(flowerAt(0)).toHaveAttribute("data-flower", "rose-cremeweiss");
    await expect(flowerAt(3)).toHaveAttribute("data-flower", "rose-dunkelrot");
    await expect(page.getByTestId("picked-bar")).toHaveCount(0); // a drag is not a tap
    await expect(page.getByTestId("drag-hint")).toHaveCount(0); // the tip has done its job
    await expect(preview.locator("[data-layer='focal']")).toHaveCount(7);
    await expect(price).toContainText("36,00");
    await page.getByRole("button", { name: "Rückgängig" }).click();

    /* ---- Blüte aufnehmen und mit einer anderen tauschen ---- */
    await expect(flowerAt(0)).toHaveAttribute("data-flower", "rose-dunkelrot");
    await expect(flowerAt(3)).toHaveAttribute("data-flower", "rose-cremeweiss");
    await preview.locator('button[data-slot="0"]').click();
    await expect(page.getByTestId("picked-bar")).toContainText("Rose Dunkelrot");
    await preview.locator('button[data-slot="3"]').click();
    await expect(page.getByTestId("picked-bar")).toHaveCount(0);
    await expect(flowerAt(0)).toHaveAttribute("data-flower", "rose-cremeweiss");
    await expect(flowerAt(3)).toHaveAttribute("data-flower", "rose-dunkelrot");
    await expect(price).toContainText("36,00"); // swapping costs nothing

    /* ---- Entfernen im Strauß, Rückgängig, Minus an der Theke ---- */
    await preview.locator('button[data-slot="6"]').click();
    await expect(page.getByTestId("picked-bar")).toContainText("Nelke Rot");
    await page.getByTestId("picked-bar").getByRole("button", { name: "Entfernen" }).click();
    await expect(preview.locator("[data-layer='focal']")).toHaveCount(6);
    await expect(price).toContainText("33,50"); // one carnation less
    await page.getByRole("button", { name: "Rückgängig" }).click();
    await expect(preview.locator("[data-layer='focal']")).toHaveCount(7);
    await expect(price).toContainText("36,00");
    await page.getByTestId("remove-eukalyptus").click();
    await expect(price).toContainText("34,50");
    await add(page, "eukalyptus", 1);
    await expect(price).toContainText("36,00");
    // "Neu mischen" rearranges the blooms; number and price stay.
    await page.getByRole("button", { name: "Neu mischen" }).click();
    await expect(preview.locator("[data-layer='focal']")).toHaveCount(7);
    await expect(price).toContainText("36,00");

    /* ---- Beiwerk verschieben: es bleibt, wo es abgelegt wird; aus dem Strauß gezogen ist es entfernt ---- */
    await add(page, "schleierkraut-weiss", 2);
    await expect(price).toContainText("39,00");
    const sprig = preview.locator('[data-key="schleierkraut-weiss#0"]');
    const placeOf = (l: Locator) => l.evaluate((el: HTMLElement) => `${el.style.left} ${el.style.top}`);
    const start = await placeOf(sprig);
    const at = (await sprig.locator("button").boundingBox())!;
    await drag(page, sprig.locator("button"), { x: at.x + at.width / 2 - 34, y: at.y + at.height / 2 - 22 });
    await expect.poll(() => placeOf(sprig)).not.toBe(start);
    const moved = await placeOf(sprig);
    await expect(price).toContainText("39,00"); // moving costs nothing
    const stage = (await preview.boundingBox())!;
    await drag(page, preview.locator('[data-key="schleierkraut-weiss#1"] button'), { x: stage.x + stage.width / 2, y: stage.y + stage.height * 0.94 });
    await expect(preview.locator("[data-layer='filler']")).toHaveCount(1);
    await expect(price).toContainText("37,50");
    await page.getByRole("button", { name: "Rückgängig" }).click();
    await expect(preview.locator("[data-layer='filler']")).toHaveCount(2);
    expect(await placeOf(sprig)).toBe(moved);
    // With the keyboard: arrow keys move a picked-up sprig.
    await sprig.locator("button").focus();
    await page.keyboard.press("ArrowRight");
    await expect.poll(() => placeOf(sprig)).not.toBe(moved);
    await page.getByRole("button", { name: "Rückgängig" }).click();
    await expect.poll(() => placeOf(sprig)).toBe(moved);

    /* ---- Der Strauß übersteht ein Neuladen (Sitzung), samt Papier, Anordnung und verschobenem Beiwerk ---- */
    const placed = await flowerAt(0).getAttribute("data-flower");
    await page.reload();
    await expect(page.getByTestId("bouquet-price")).toContainText("39,00");
    await expect(preview.locator("img[data-layer='paper-back']")).toHaveAttribute("src", /1f1f22-hinten\.webp$/);
    await expect(flowerAt(0)).toHaveAttribute("data-flower", placed!);
    await expect.poll(() => placeOf(preview.locator('[data-key="schleierkraut-weiss#0"]'))).toBe(moved);
    await expect(preview.locator("img[data-layer='scene']")).toHaveAttribute("src", /szene\/raum\.webp$/);

    /* ---- Fertig: Zusammenfassung ---- */
    await page.getByTestId("bouquet-next").click();
    const summary = page.getByTestId("bouquet-summary");
    await expect(summary).toContainText("Rose Dunkelrot");
    await expect(summary).toContainText("Papier Schwarz");
    await expect(summary).toContainText("Binden von Hand");
    await expect(page.getByTestId("bouquet-total")).toContainText("39,00");
    await expect(page.getByText(/Die Vorschau ist eine Illustration/)).toBeVisible();
    await expect(page.getByTestId("bouquet-preview")).toHaveAttribute("aria-label", /Papier Schwarz mit 3 × Rose Dunkelrot/);
    await page.getByRole("button", { name: "Weiter binden" }).click();
    await expect(page.getByTestId("shelf")).toBeVisible();
  });

  test("Bestellung mit Mock-Zahlung: Zusammensetzung in Warenkorb, Bestellung und Admin @slow", async ({ page, request }) => {
    test.slow();
    await gotoPage(page, "/strauss-binden");
    await page.getByTestId("group-paper").click();
    await page.getByTestId("paper-weinrot").click();
    await page.getByTestId("group-rosen").click();
    await bindBouquet(page);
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
    await expect(line).toContainText("Papier Weinrot");
    // The picture of the line is the rendered composition, arrangement included (after "~").
    const src = await line.locator("img").first().getAttribute("src");
    expect(src).toContain("/api/configurator/preview/weinrot_eukalyptus.2_nelke-rot.2_rose-cremeweiss.2_rose-dunkelrot.3~3332211");
    const picture = await request.get(src!);
    expect(picture.status()).toBe(200);
    expect(picture.headers()["content-type"]).toBe("image/jpeg");
    expect((await picture.body()).length).toBeGreaterThan(5_000);
    expect((await request.get("/api/configurator/preview/kraft_tulpe.3")).status()).toBe(404);
    expect((await request.get("/api/configurator/preview/kraft_rose-dunkelrot.999")).status()).toBe(404);
    // A paper colour without a pre-rendered file is tinted on demand.
    const gold = await request.get("/api/configurator/paper/d4af37/front");
    expect(gold.status()).toBe(200);
    expect(gold.headers()["content-type"]).toBe("image/webp");
    expect((await request.get("/api/configurator/paper/nothex/front")).status()).toBe(404);
    expect((await request.get("/api/configurator/paper/d4af37/side")).status()).toBe(404);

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
    await expect(items).toContainText("Papier: Weinrot");
    await expect(items).toContainText("36,00");
    const orderId = /BQ-[A-Z0-9]+/.exec(page.url())![0];

    /* ---- Admin: Zusammensetzung, Wunsch, kein hinterlegtes Budget ---- */
    await adminLogin(page, `/admin/bestellungen/${orderId}`);
    const body = page.locator("main");
    await expect(body).toContainText("Strauß selbst gebunden");
    await expect(body).toContainText("3 × Rose Dunkelrot");
    await expect(body).toContainText("Papier: Weinrot");
    await expect(body).toContainText("Bitte rund gebunden");
    await expect(page.getByTestId("line-budget").first()).toContainText("nicht hinterlegt");
  });

  test("Admin: Einstellungen mit Status, Papierfarben und Vorschau-Link", async ({ page }) => {
    await adminLogin(page, "/admin/konfigurator");
    await expect(page.getByRole("heading", { level: 1, name: "Strauß selbst binden" })).toBeVisible();
    await expect(page.getByTestId("configurator-status")).toContainText("live");
    await expect(page.getByTestId("configurator-preview-link")).toHaveAttribute("href", "/strauss-binden");
    await expect(page.getByLabel("Konfigurator für Kund:innen einschalten")).toBeChecked();
    await expect(page.getByLabel("Bindegebühr (€, 0 = keine)")).toHaveValue("6");
    await expect(page.locator("main")).toContainText("Papierfarben");
    await expect(page.locator('input[value="#1f1f22"]')).toHaveCount(1);
  });
});
