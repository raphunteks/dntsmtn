import { test, expect } from "@playwright/test";

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "";

test.describe("Paket & Diskon Realtime Sync & Engine Desktop Audit", () => {
  test("1. Audit Sidebar: ENGINE DESKTOP removed; Lisensi & Paket in ADMINISTRASI", async ({ page }) => {
    test.skip(!ADMIN_EMAIL || !ADMIN_PASSWORD, "ADMIN_EMAIL/ADMIN_PASSWORD not set in .env.local");

    await page.goto("/login?role=admin");
    await page.waitForLoadState("networkidle");

    await page.fill('input[type="email"]', ADMIN_EMAIL);
    await page.fill('input[type="password"]', ADMIN_PASSWORD);
    await page.click('button[type="submit"]');

    await page.waitForURL("**/admin", { timeout: 10000 });
    await expect(page.locator("aside")).toBeVisible();

    await expect(page.locator("text=ENGINE DESKTOP")).toHaveCount(0);
    await expect(page.locator("text=Remotion Desktop Sync")).toHaveCount(0);
    await expect(page.locator('button:has-text("Lisensi & Device HWID")')).toBeVisible();
    await expect(page.locator('button:has-text("Paket & Diskon")')).toBeVisible();
  });

  test("2. Realtime Synchronization of Paket & Diskon between Admin Dashboard and Landing Page", async ({ page }) => {
    test.skip(!ADMIN_EMAIL || !ADMIN_PASSWORD, "ADMIN_EMAIL/ADMIN_PASSWORD not set in .env.local");

    await page.goto("/login?role=admin");
    await page.waitForLoadState("networkidle");

    await page.fill('input[type="email"]', ADMIN_EMAIL);
    await page.fill('input[type="password"]', ADMIN_PASSWORD);
    await page.click('button[type="submit"]');
    await page.waitForURL("**/admin", { timeout: 10000 });

    await page.click('button:has-text("Paket & Diskon")');
    await expect(page.locator("text=Paket & Diskon Landing Page").first()).toBeVisible();

    const testNormalPrice = "5699000";
    const testPromoPrice = "149000";
    const testBadge = "HEMAT 75%";

    const normalInput = page.locator('label:has-text("Harga Normal (Rp)") + input');
    const promoInput = page.locator('label:has-text("Harga Promo (Rp)") + input');
    const badgeInput = page.locator('label:has-text("Badge Diskon") + input');

    await normalInput.fill(testNormalPrice);
    await promoInput.fill(testPromoPrice);
    await badgeInput.fill(testBadge);

    await page.click('button:has-text("Simpan Perubahan")');
    await expect(page.locator("text=Pengaturan CMS landing page berhasil disimpan").first()).toBeVisible({ timeout: 5000 });

    await page.goto("/#harga");
    await page.waitForLoadState("networkidle");
    await expect(page.locator(`text=${testBadge}`).first()).toBeVisible({ timeout: 5000 });
    await expect(page.locator("text=Rp 149.000").first()).toBeVisible({ timeout: 5000 });
  });
});
