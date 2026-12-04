import { test, expect } from "@playwright/test";

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "";

test.describe("Phase 1 Overpower: Login, Mobile Register, Legal, Verify & Member /kelas", () => {
  test("1. Centered /login has no right promo card, supports Magic Link for Member only", async ({ page }) => {
    await page.goto("/login");
    await page.waitForLoadState("networkidle");

    // Right promotional card must be removed
    await expect(page.locator("text=Satu kalimat ide.")).toHaveCount(0);

    // Member mode shows Kata Sandi & Link Email tabs
    await expect(page.locator('button:has-text("Link Email")')).toBeVisible();
    await page.click('button:has-text("Link Email")');
    await expect(page.locator('button:has-text("Kirim Link Masuk")')).toBeVisible();

    // Superadmin mode forces Password only (no Magic Link)
    await page.click('button:has-text("Superadmin")');
    await expect(page.locator('button:has-text("Link Email")')).toHaveCount(0);
    await expect(page.locator('input[type="password"]')).toBeVisible();
  });

  test("2. /register is Mobile, Tablet, and Desktop friendly with zero horizontal overflow", async ({ page }) => {
    const viewports = [
      { name: "mobile", width: 375, height: 812 },
      { name: "tablet", width: 768, height: 1024 },
      { name: "desktop", width: 1280, height: 800 },
    ];

    for (const vp of viewports) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto("/register");
      await page.waitForLoadState("networkidle");

      const overflow = await page.evaluate(() => {
        return document.documentElement.scrollWidth - document.documentElement.clientWidth;
      });
      expect(overflow, `Horizontal overflow on ${vp.name} (${vp.width}px)`).toBeLessThanOrEqual(2);
      await expect(page.locator('text=Daftar & Bayar Akses Member').first()).toBeVisible();
    }
  });

  test("3. Legal pages (/terms, /privacy, /refund) & /verify/[code] load cleanly", async ({ page }) => {
    for (const [route, expected] of [
      ["/terms", "Syarat"],
      ["/privacy", "Privasi"],
      ["/refund", "Pengembalian Dana"],
      ["/verify/DWM-INVALID-TEST99", "Tidak Ditemukan"],
    ] as const) {
      const res = await page.goto(route);
      expect(res?.status()).toBe(200);
      await expect(page.locator(`text=${expected}`).first()).toBeVisible();
    }
  });

  test("4. Member /kelas Overpower features + strict 100% Certificate lock + Mobile bottom nav", async ({ page, request }) => {
    test.skip(!ADMIN_EMAIL || !ADMIN_PASSWORD, "ADMIN_EMAIL/ADMIN_PASSWORD not set in .env.local");

    // Provision temporary member via Superadmin API
    const adminLogin = await request.post("/api/auth/login", {
      data: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD, loginRole: "superadmin" },
    });
    expect(adminLogin.ok()).toBeTruthy();

    const email = `e2e.phase1.${Date.now()}@example.com`;
    const password = "MemberPhase1#2026";

    try {
      const createRes = await request.post("/api/admin/members", {
        data: { action: "create_member", name: "E2E Phase1 Member", email, phone: "081200000099", password },
      });
      expect(createRes.ok()).toBeTruthy();
      await request.post("/api/auth/logout");

      // Log in as member
      await page.goto("/login");
      await page.waitForLoadState("networkidle");
      await page.fill('input[type="email"]', email);
      await page.fill('input[type="password"]', password);
      await page.click('button[type="submit"]');
      await page.waitForURL("**/kelas", { timeout: 20000 });

      // 1. Smart dashboard widgets visible
      await expect(page.locator("text=Studio Member LMS").first()).toBeVisible();
      await expect(page.locator("text=Aktivitas 7 Hari").first()).toBeVisible();

      // 2. Global Cmd+K Search opens & closes cleanly
      await page.keyboard.press("Control+k");
      await expect(page.locator('input[placeholder*="Cari"]').first()).toBeVisible({ timeout: 5000 });
      await page.keyboard.press("Escape");

      // 3. Download Skill tab loads with single-source version
      await page.click('aside button:has-text("Download Skill")');
      await expect(page.locator("text=Download Skill").first()).toBeVisible();

      // 3b. Showcase Karya tab & 88 Styles Lab 3 sub-tabs & Lesson Notes/Q&A
      await page.click('aside button:has-text("Showcase Karya")');
      await expect(page.locator("text=Galeri Showcase Karya Member").first()).toBeVisible();

      await page.click('aside button:has-text("88 Styles Lab")');
      await expect(page.locator('button:has-text("Resep Utama")').first()).toBeVisible();
      await expect(page.locator('button:has-text("Mode Cerita")').first()).toBeVisible();

      await page.click('aside button:has-text("Kurikulum (8 Modul)")');
      await expect(page.locator('button:has-text("Catatan Pribadi")').first()).toBeVisible({ timeout: 8000 });
      await expect(page.locator('button:has-text("Diskusi & Q&A")').first()).toBeVisible();

      // 4. RBAC & Certificate strictly locked below 100% completion (both UI & API 403)
      const certApiRes = await page.request.post("/api/member/certificate");
      expect(certApiRes.status()).toBe(403);
      expect((await page.request.get("/api/admin/certificates")).status()).toBe(403);
      expect((await page.request.put("/api/community/showcase", { data: { action: "delete", id: "x" } })).status()).toBe(403);

      await page.click('aside button:has-text("Akun Saya")');
      await expect(page.locator("text=CERTIFICATE OF COMPLETION").first()).toBeVisible({ timeout: 8000 });
      await expect(page.locator("text=Sertifikat Terkunci").first()).toBeVisible();

      // 5. Mobile bottom nav visible at 375px
      await page.setViewportSize({ width: 375, height: 812 });
      await expect(page.locator('nav[aria-label="Navigasi Mobile Member"]')).toBeVisible();
    } finally {
      await request.post("/api/auth/login", {
        data: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD, loginRole: "superadmin" },
      });
      await request.post("/api/admin/members", {
        data: { action: "delete_member", email },
      });
      await request.post("/api/auth/logout");
    }
  });
});
