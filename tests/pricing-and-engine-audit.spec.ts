import { test, expect } from "@playwright/test";

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "";

test.describe("Paket & Diskon Realtime Sync & Engine Desktop Audit", () => {
  test("1. Audit Sidebar: 10 real Superadmin tabs present; zero dummy tabs remain", async ({ page }) => {
    test.skip(!ADMIN_EMAIL || !ADMIN_PASSWORD, "ADMIN_EMAIL/ADMIN_PASSWORD not set in .env.local");

    await page.goto("/login?role=admin");
    await page.waitForLoadState("networkidle");

    await page.fill('input[type="email"]', ADMIN_EMAIL);
    await page.fill('input[type="password"]', ADMIN_PASSWORD);
    await page.click('button[type="submit"]');

    await page.waitForURL("**/admin", { timeout: 10000 });
    await expect(page.locator("aside")).toBeVisible();

    // Legacy & dummy tabs must be gone
    for (const removed of [
      "ENGINE DESKTOP",
      "Buat Konten",
      "Sosial Media",
      "10 Studio Presets",
      "Pipeline Orchestrator",
      "Sistem & Queue",
      "Google AI Toolkit",
    ]) {
      await expect(page.locator(`aside button:has-text("${removed}")`)).toHaveCount(0);
    }

    // All 11 blueprint tabs must be visible
    for (const tabLabel of [
      "Beranda",
      "Kurikulum & Video",
      "88 Styles Lab",
      "Prompts Vault",
      "Kamus & VFX",
      "Changelog & Update",
      "Member & Kantor Virtual",
      "Komunitas & Sertifikat",
      "Transaksi & Kupon",
      "Landing CMS (Harga & FAQ)",
      "Sistem & Integrasi",
    ]) {
      await expect(page.locator(`aside button:has-text("${tabLabel}")`).first()).toBeVisible();
    }
  });

  test("2. Realtime Synchronization of Paket & Diskon between Admin Dashboard and Landing Page", async ({ page }) => {
    test.skip(!ADMIN_EMAIL || !ADMIN_PASSWORD, "ADMIN_EMAIL/ADMIN_PASSWORD not set in .env.local");

    await page.goto("/login?role=admin");
    await page.waitForLoadState("networkidle");

    await page.fill('input[type="email"]', ADMIN_EMAIL);
    await page.fill('input[type="password"]', ADMIN_PASSWORD);
    await page.click('button[type="submit"]');
    await page.waitForURL("**/admin", { timeout: 10000 });

    await page.click('aside button:has-text("Landing CMS (Harga & FAQ)")');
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
