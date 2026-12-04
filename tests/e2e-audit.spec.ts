import { test, expect } from "@playwright/test";

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "";

test.describe("DentsWeb Motion RBAC, Security & E2E Full Audit", () => {
  test("1. Homepage (/) loads cleanly & does not expose Admin CMS link", async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await page.goto("/");
    await page.waitForLoadState("networkidle");

    await expect(page.locator("text=DentsWeb").first()).toBeVisible();
    await expect(page.locator('a:has-text("Masuk Member")').first()).toBeVisible();
    await expect(page.locator('a:has-text("Admin CMS")')).toHaveCount(0);

    const errorDialog = page.locator("[data-nextjs-dialog]");
    await expect(errorDialog).toHaveCount(0);
  });

  test("2. RBAC Unauthenticated Guards block /admin, /kelas, and protected APIs", async ({ page, request }) => {
    // Protected pages redirect to /login
    await page.goto("/admin");
    await page.waitForURL("**/login**", { timeout: 10000 });

    await page.goto("/kelas");
    await page.waitForURL("**/login**", { timeout: 10000 });

    // Protected API endpoints reject unauthenticated requests
    expect((await request.get("/api/admin/members")).status()).toBe(401);
    expect((await request.get("/api/admin/payments")).status()).toBe(401);
    expect((await request.get("/api/lms/content?resource=styles")).status()).toBe(401);
    expect((await request.post("/api/admin/members", { data: { action: "toggle_license", email: "x@y.com" } })).status()).toBe(401);
    expect((await request.put("/api/cms", { data: {} })).status()).toBe(401);
    expect((await request.get("/api/discounts")).status()).toBe(401);
    expect((await request.post("/api/discounts", { data: { code: "HACK100", discountPercent: 100 } })).status()).toBe(401);
    expect((await request.get("/api/lms/data")).status()).toBe(401);
    expect((await request.get("/api/lms/progress")).status()).toBe(401);
    expect((await request.get("/api/member/profile")).status()).toBe(401);

    // Webhook rejects missing or invalid x-webhook-token
    expect((await request.post("/api/webhooks/sumopod", { data: { event_type: "payment.completed" } })).status()).toBe(401);

    // Login rejects empty password for superadmin
    expect((await request.post("/api/auth/login", { data: { email: ADMIN_EMAIL, password: "" } })).status()).toBe(400);
  });

  test("3. Superadmin Dashboard (/admin) - Auth, Curriculum, Kamus & Provisioning", async ({ page }) => {
    test.skip(!ADMIN_EMAIL || !ADMIN_PASSWORD, "ADMIN_EMAIL/ADMIN_PASSWORD not set in .env.local");

    await page.goto("/admin/login");
    await page.waitForLoadState("networkidle");

    await page.click('button:has-text("Superadmin")');
    await page.fill('input[type="email"]', ADMIN_EMAIL);
    await page.fill('input[type="password"]', ADMIN_PASSWORD);
    await page.click('button[type="submit"]');

    await page.waitForURL("**/admin", { timeout: 10000 });
    await expect(page.locator("aside")).toBeVisible();
    await expect(page.locator("text=DENTSWEB STUDIO").first()).toBeVisible();

    // Sidebar Collapse & Expand
    const collapseBtn = page.locator('button[title="Tutup Sidebar"]').first();
    await collapseBtn.click();
    await expect(page.locator('button[title="Buka Sidebar"]').first()).toBeVisible();

    const expandBtn = page.locator('button[title="Buka Sidebar"]').first();
    await expandBtn.click();

    // Verify Kamus & VFX tab renders
    await page.click('button:has-text("Kamus & VFX")');
    await expect(page.locator("text=Kamus Motion").first()).toBeVisible();

    // Verify Kurikulum & Video tab
    await page.click('button:has-text("Kurikulum & Video")');
    await expect(page.locator("text=Manajemen Video YouTube & Kurikulum").first()).toBeVisible();
    await expect(page.locator("text=Modul 0").first()).toBeVisible();
  });

  test("4. Member RBAC Isolation: Member can access /kelas, blocked from /admin & admin APIs", async ({ page, request }) => {
    test.skip(!ADMIN_EMAIL || !ADMIN_PASSWORD, "ADMIN_EMAIL/ADMIN_PASSWORD not set in .env.local");

    // Login as superadmin via API to provision a test member account
    const adminLoginRes = await request.post("/api/auth/login", {
      data: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD, loginRole: "superadmin" },
    });
    expect(adminLoginRes.ok()).toBeTruthy();

    const testMemberEmail = `e2e.member.${Date.now()}@example.com`;
    const testMemberPass = "MemberTest#2026";
    try {
      const createRes = await request.post("/api/admin/members", {
        data: {
          action: "create_member",
          name: "E2E Test Member",
          email: testMemberEmail,
          phone: "081200000001",
          password: testMemberPass,
        },
      });
      expect(createRes.ok()).toBeTruthy();

      // Logout admin from API context
      await request.post("/api/auth/logout");

      // Login as Member via browser UI
      await page.goto("/login");
      await page.fill('input[type="email"]', testMemberEmail);
      await page.fill('input[type="password"]', testMemberPass);
      await page.click('button[type="submit"]');

      await page.waitForURL("**/kelas", { timeout: 10000 });
      await expect(page.locator("text=Studio Member LMS").first()).toBeVisible();

      // Member MUST NOT see Konsol Superadmin
      await expect(page.locator("text=Konsol Superadmin")).toHaveCount(0);

      // Member accessing /admin MUST be redirected back to /kelas
      await page.goto("/admin");
      await page.waitForURL("**/kelas**", { timeout: 10000 });

      // Member calling admin APIs MUST receive 403
      expect((await page.request.get("/api/admin/members")).status()).toBe(403);
      expect((await page.request.get("/api/admin/payments")).status()).toBe(403);
      expect((await page.request.get("/api/lms/content?resource=styles")).status()).toBe(403);

      // Member can log out from /kelas
      await page.click('button:has-text("Keluar")');
      await page.waitForURL("**/login**", { timeout: 10000 });
    } finally {
      // Clean up temporary E2E member from Redis/local store
      await request.post("/api/auth/login", {
        data: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD, loginRole: "superadmin" },
      });
      await request.post("/api/admin/members", {
        data: { action: "delete_member", email: testMemberEmail },
      });
      await request.post("/api/auth/logout");
    }
  });
});
