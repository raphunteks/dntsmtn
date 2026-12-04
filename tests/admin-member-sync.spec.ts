import { test, expect } from "@playwright/test";

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "";

test.describe("10-Tab Superadmin <-> Member LMS Live Sync E2E", () => {
  test("1. Superadmin navigates all 10 real tabs without errors", async ({ page }) => {
    test.skip(!ADMIN_EMAIL || !ADMIN_PASSWORD, "ADMIN_EMAIL/ADMIN_PASSWORD not set in .env.local");

    await page.goto("/login?role=admin");
    await page.waitForLoadState("networkidle");
    await page.fill('input[type="email"]', ADMIN_EMAIL);
    await page.fill('input[type="password"]', ADMIN_PASSWORD);
    await page.click('button[type="submit"]');
    await page.waitForURL("**/admin", { timeout: 20000 });

    const tabChecks: Array<[string, string]> = [
      ["Kurikulum & Video", "Manajemen Video YouTube & Kurikulum"],
      ["88 Styles Lab", "Katalog Gaya Visual"],
      ["Prompts Vault", "Prompts Vault"],
      ["Kamus & VFX", "Kamus Motion"],
      ["Changelog & Update", "Riwayat Rilis & Pembaruan"],
      ["Member & Kantor Virtual", "Member, Kantor Virtual & Device HWID"],
      ["Komunitas & Sertifikat", "Komunitas, Q&A & Registry Sertifikat"],
      ["Transaksi & Kupon", "Transaksi QRIS SumoPod"],
      ["Landing CMS (Harga & FAQ)", "Paket & Diskon Landing Page"],
      ["Sistem & Integrasi", "Audit Log Aktivitas Superadmin"],
      ["Beranda", "Tren Transaksi"],
    ];

    for (const [label, expectedText] of tabChecks) {
      await page.click(`aside button:has-text("${label}")`);
      await expect(page.locator(`text=${expectedText}`).first()).toBeVisible({ timeout: 8000 });
    }

    // Verify Redis-seeded LMS content is populated (not 0) in Superadmin
    await page.click('aside button:has-text("Prompts Vault")');
    await expect(page.locator("text=Prompts Vault (0 Formula)")).toHaveCount(0);

    await page.click('aside button:has-text("88 Styles Lab")');
    await expect(page.locator("text=Katalog Gaya Visual (0 Gaya)")).toHaveCount(0);

    await page.click('aside button:has-text("Kamus & VFX")');
    await expect(page.locator("text=Kamus Motion (0)")).toHaveCount(0);
    await expect(page.locator("text=51 VFX Pustaka (0)")).toHaveCount(0);

    // Verify Superadmin Certificate Preview modal opens cleanly from Registry Sertifikat
    await page.click('aside button:has-text("Komunitas & Sertifikat")');
    await page.click('button:has-text("Registry Sertifikat")');
    await page.click('button:has-text("Preview Desain Sertifikat")');
    await expect(page.locator("text=CERTIFICATE OF COMPLETION").first()).toBeVisible({ timeout: 8000 });
    await page.click('button:has-text("Tutup")');

    // Verify Transaksi & Kupon has zero leftover playwright@test.com dummy rows
    await page.click('aside button:has-text("Transaksi & Kupon")');
    await expect(page.locator("text=playwright@test.com")).toHaveCount(0);
  });

  test("2. Superadmin CRUD on Changelog & Update syncs live to Member /kelas", async ({ page, request }) => {
    test.skip(!ADMIN_EMAIL || !ADMIN_PASSWORD, "ADMIN_EMAIL/ADMIN_PASSWORD not set in .env.local");

    const loginRes = await request.post("/api/auth/login", {
      data: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD, loginRole: "superadmin" },
    });
    expect(loginRes.ok()).toBeTruthy();

    const uniqueTitle = `E2E Sync Release ${Date.now()}`;
    let createdId = "";

    try {
      const upsertRes = await request.put("/api/lms/content", {
        data: {
          resource: "updates",
          action: "upsert",
          item: {
            date: "2026-12-04",
            tag: "E2E · TEST",
            title: uniqueTitle,
            description: "Verifikasi sinkronisasi real-time dari Superadmin ke Member LMS.",
          },
        },
      });
      expect(upsertRes.ok()).toBeTruthy();
      const upsertJson = await upsertRes.json();
      const created = (upsertJson.data || []).find((u: { title: string }) => u.title === uniqueTitle);
      expect(created?.id).toBeTruthy();
      createdId = created.id;

      // Verify /kelas receives the live update via Superadmin preview or member view
      await page.goto("/login?role=admin");
      await page.waitForLoadState("networkidle");
      await page.fill('input[type="email"]', ADMIN_EMAIL);
      await page.fill('input[type="password"]', ADMIN_PASSWORD);
      await page.click('button[type="submit"]');
      await page.waitForURL("**/admin", { timeout: 20000 });

      await page.goto("/kelas");
      await page.waitForLoadState("networkidle");
      await page.click('aside button:has-text("Changelog & Update")');
      await expect(page.locator(`text=${uniqueTitle}`).first()).toBeVisible({ timeout: 8000 });
    } finally {
      if (createdId) {
        await request.put("/api/lms/content", {
          data: { resource: "updates", action: "delete", id: createdId },
        });
      }
      await request.post("/api/auth/logout");
    }
  });
});
