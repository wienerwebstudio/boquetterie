import { expect, test } from "@playwright/test";
import { gotoPage } from "./helpers";

/**
 * "Heute lieferbar" until the same-day cutoff, then "Morgen lieferbar" – decided in the browser.
 * The browser clock is set to Vienna times on a weekday (fixture zones: Mon–Sat, same-day
 * until 12:00, next-day orders until 14:00).
 */
const viennaDate = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Vienna" }).format(d);
const weekday = (iso: string) => new Date(`${iso}T12:00:00Z`).getUTCDay();
/** The UTC instant of a Vienna wall-clock time. */
function viennaInstant(date: string, hhmm: string) {
  const guess = new Date(`${date}T${hhmm}:00Z`);
  const shown = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Vienna", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(guess);
  const diff = (Number(shown.slice(0, 2)) * 60 + Number(shown.slice(3))) - (Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3)));
  return new Date(guess.getTime() - diff * 60_000);
}

test("Abzeichen: heute lieferbar → morgen lieferbar → keins", async ({ page }) => {
  // A Monday–Friday within the next week (the server sends a 14-day schedule from today).
  let day = viennaDate(new Date());
  for (let i = 0; i < 7 && ![1, 2, 3, 4, 5].includes(weekday(day)); i++) day = viennaDate(new Date(Date.parse(`${day}T12:00:00Z`) + 86_400_000));

  const badges = page.getByTestId("delivery-badge");
  for (const [time, expected] of [["09:00", "Heute lieferbar"], ["13:00", "Morgen lieferbar"]] as const) {
    await page.clock.setFixedTime(viennaInstant(day, time));
    await gotoPage(page, "/blumen");
    await expect(badges.first()).toHaveText(expected);
  }
  await page.clock.setFixedTime(viennaInstant(day, "15:00"));
  await gotoPage(page, "/blumen");
  await expect(page.locator("article").first()).toBeVisible();
  await expect(badges).toHaveCount(0);
});
