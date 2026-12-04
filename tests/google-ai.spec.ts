import { test, expect } from "@playwright/test";

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "";

test.describe("Google AI Pro Toolkit E2E Test", () => {
  test("should login as superadmin, navigate to Google AI Toolkit, run steps 0-1, and inspect SKUs", async ({ page }) => {
    test.skip(!ADMIN_EMAIL || !ADMIN_PASSWORD, "ADMIN_EMAIL/ADMIN_PASSWORD not set in .env.local");

    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await page.goto("/admin/login");
    await expect(page.locator("h1")).toContainText("Masuk ke Dashboard");

    await page.fill('input[type="email"]', ADMIN_EMAIL);
    await page.fill('input[type="password"]', ADMIN_PASSWORD);
    await page.click('button[type="submit"]');

    await page.waitForURL("**/admin", { timeout: 10000 });
    await expect(page.locator("text=DentsWeb Admin")).toBeVisible();

    const googleAiTabBtn = page.locator('button:has-text("Google AI Toolkit")').first();
    await expect(googleAiTabBtn).toBeVisible();
    await googleAiTabBtn.click();

    await expect(page.locator("h3")).toContainText("Google AI Pro Toolkit & Device Hub");
    await expect(page.locator("text=ADB / Frida 16.5.9 Ready")).toBeVisible();

    const changeAccBtn = page.locator('button:has-text("Ganti Akun Google")');
    await expect(changeAccBtn).toBeVisible();
    await changeAccBtn.click();

    const emailInput = page.locator('input[placeholder="masukkan-akun-google@gmail.com"]');
    await expect(emailInput).toBeVisible();
    await emailInput.fill("dentswebdev@gmail.com");

    await page.locator('button:has-text("Simpan Akun")').click();
    await expect(page.locator("text=Akun Google berhasil diubah ke: dentswebdev@gmail.com")).toBeVisible({ timeout: 5000 });

    await page.locator('button:has-text("Jalankan Step 0")').click();
    await expect(page.locator("text=Step 0 selesai: Environment siap.")).toBeVisible({ timeout: 5000 });

    await page.locator('button:has-text("Jalankan Step 1")').click();
    await expect(page.locator("text=Step 1 selesai: 4 penawaran ditemukan.")).toBeVisible({ timeout: 5000 });

    await page.locator('button:has-text("Katalog SKU & Penawaran")').click();
    await expect(page.locator("text=Google One AI Premium (2 TB)")).toBeVisible();

    await page.locator('button:has-text("Audit & Riwayat Tahap")').click();
    await expect(page.locator("text=Step 0 — Environment Preflight").first()).toBeVisible();

    const fatalErrors = consoleErrors.filter(
      (err) =>
        !err.includes("Download the React DevTools") &&
        !err.includes("bis_skin_checked") &&
        !err.includes("favicon.ico")
    );
    expect(fatalErrors.length).toBe(0);
  });
});
