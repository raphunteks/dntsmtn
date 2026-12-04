import { NextResponse } from "next/server";
import { z } from "zod";
import {
  appendAuditLog,
  getAllUsers,
  getCurriculum,
  saveUser,
  getOnlineLearners,
  getMemberProfile,
  getMemberProgress,
  saveMemberProfile,
  resetMemberDeviceSlot,
  findUserByEmail,
  deleteUserByEmail,
  sanitizeUserAccount,
  type UserAccount,
} from "@/lib/storage";
import { lmsModules } from "@/data/lms-data";
import { requireSuperadmin, hashPassword, isAdminEmail } from "@/lib/auth";
import { validatePasswordCriteria } from "@/lib/password-rules";
import { isRedisConfigured, getRedisEndpointHost } from "@/lib/redis";
import { sendTransactionalEmail } from "@/lib/mailer";
import { renderWelcomeMemberEmail, renderPasswordChangedEmail } from "@/lib/email-templates";

const VALID_LICENSE_STATUSES = new Set<UserAccount["licenseStatus"]>([
  "active",
  "suspended",
  "pending_payment",
]);

const BroadcastEmailSchema = z.object({
  action: z.literal("broadcast_email"),
  subject: z
    .string()
    .trim()
    .min(3, "Subjek email minimal 3 karakter.")
    .max(140, "Subjek email maksimal 140 karakter."),
  body: z
    .string()
    .trim()
    .min(10, "Isi pesan minimal 10 karakter.")
    .max(4000, "Isi pesan maksimal 4000 karakter."),
  audience: z.enum(["active", "all"]).default("active"),
});

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function buildBroadcastHtml(subject: string, bodyText: string): string {
  const paragraphs = bodyText
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map(
      (p) =>
        `<p style="margin:0 0 14px;line-height:1.65;color:#1f2937;font-size:15px;">${escapeHtml(
          p
        ).replace(/\n/g, "<br/>")}</p>`
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="id">
<body style="margin:0;padding:24px;background:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <div style="max-width:580px;margin:0 auto;background:#ffffff;border-radius:14px;border:1px solid #e4e4e7;overflow:hidden;">
    <div style="padding:20px 24px;background:#09090b;color:#ffffff;">
      <div style="font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:#a1a1aa;">DentsWeb Motion</div>
      <h1 style="margin:6px 0 0;font-size:18px;font-weight:700;color:#ffffff;">${escapeHtml(subject)}</h1>
    </div>
    <div style="padding:24px;">
      ${paragraphs}
      <hr style="border:none;border-top:1px solid #e4e4e7;margin:20px 0;" />
      <p style="margin:0;font-size:12px;color:#71717a;">Email ini dikirim resmi kepada member DentsWeb Motion.</p>
    </div>
  </div>
</body>
</html>`;
}

function computeStreakDays(activityLog: Record<string, number> = {}): number {
  const now = new Date();
  const keyForOffset = (offsetDays: number) =>
    new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - offsetDays))
      .toISOString()
      .slice(0, 10);

  const hasToday = (activityLog[keyForOffset(0)] || 0) > 0;
  const hasYesterday = (activityLog[keyForOffset(1)] || 0) > 0;
  if (!hasToday && !hasYesterday) return 0;

  let offset = hasToday ? 0 : 1;
  let streak = 0;
  while (offset < 365 && (activityLog[keyForOffset(offset)] || 0) > 0) {
    streak += 1;
    offset += 1;
  }
  return streak;
}

export async function GET() {
  const auth = await requireSuperadmin();
  if (auth.error) return auth.error;

  try {
    const [users, learners, rawCurriculum] = await Promise.all([
      getAllUsers(),
      getOnlineLearners(),
      getCurriculum(),
    ]);

    const curriculum = rawCurriculum.length > 0 ? rawCurriculum : lmsModules;
    const allLessonIds = curriculum.flatMap((m) => m.lessons.map((l) => l.id));
    const allLessonSet = new Set(allLessonIds);
    const totalLessonsCount = allLessonIds.length;

    const safeUsers = users.map(sanitizeUserAccount);
    const enrichedUsers = await Promise.all(
      safeUsers.map(async (u) => {
        const [profile, progress] = await Promise.all([
          getMemberProfile(u.email),
          getMemberProgress(u.email),
        ]);
        const devices = Array.isArray(profile.devices) ? profile.devices : [];
        const completedLessonsCount = Array.from(new Set(progress.completedLessons || [])).filter(
          (id) => allLessonSet.has(id)
        ).length;
        const progressPercent =
          totalLessonsCount > 0
            ? Math.min(100, Math.round((completedLessonsCount / totalLessonsCount) * 100))
            : 0;
        const streakDays = computeStreakDays(progress.activityLog);

        return {
          ...u,
          devices,
          activeDevicesCount: devices.filter(
            (d) => d.os !== "Belum Ditautkan" && d.os !== "Belum Terdaftar"
          ).length,
          memberId: profile.memberId,
          completedLessonsCount,
          totalLessonsCount,
          progressPercent,
          streakDays,
        };
      })
    );

    const activeCount = enrichedUsers.filter((u) => u.licenseStatus === "active").length;
    const pendingCount = enrichedUsers.filter((u) => u.licenseStatus === "pending_payment").length;
    const nonAdminMembers = enrichedUsers.filter((u) => u.role !== "superadmin");
    const averageProgressPercent =
      nonAdminMembers.length > 0
        ? Math.round(
            nonAdminMembers.reduce((sum, u) => sum + u.progressPercent, 0) /
              nonAdminMembers.length
          )
        : 0;

    return NextResponse.json({
      ok: true,
      data: {
        users: enrichedUsers,
        learners,
        stats: {
          totalMembers: enrichedUsers.length,
          activeLicenses: activeCount,
          pendingPayments: pendingCount,
          onlineLearnersCount: learners.length,
          averageProgressPercent,
        },
        telemetry: {
          redisConfigured: isRedisConfigured(),
          redisEndpoint: getRedisEndpointHost(),
        },
      },
    });
  } catch (err: unknown) {
    console.error("Error in GET /api/admin/members:", err);
    return NextResponse.json(
      { ok: false, message: "Gagal memuat data member." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  const auth = await requireSuperadmin();
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const { action, email, password, licenseStatus, name, phone } = body;

    if (action === "broadcast_email") {
      const parsed = BroadcastEmailSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { ok: false, message: parsed.error.issues[0]?.message || "Data broadcast tidak valid." },
          { status: 400 }
        );
      }

      const { subject, body: messageBody, audience } = parsed.data;
      const allUsers = await getAllUsers();
      const targets = allUsers.filter(
        (u) => u.role === "member" && (audience === "all" || u.licenseStatus === "active")
      );

      const html = buildBroadcastHtml(subject, messageBody);
      let sentCount = 0;

      const BATCH_SIZE = 5;
      for (let i = 0; i < targets.length; i += BATCH_SIZE) {
        const batch = targets.slice(i, i + BATCH_SIZE);
        const results = await Promise.all(
          batch.map((target) =>
            sendTransactionalEmail({
              to: target.email,
              subject,
              html,
              text: messageBody,
            })
          )
        );
        for (const r of results) {
          if (r.sent) sentCount += 1;
        }
      }

      const totalTargets = targets.length;
      const skippedCount = totalTargets - sentCount;

      await appendAuditLog({
        actorEmail: auth.session.email,
        action: "BROADCAST_EMAIL",
        target: `audience:${audience}`,
        detail: `Subjek "${subject}" — terkirim ${sentCount}/${totalTargets} (dilewati ${skippedCount})`,
      });

      return NextResponse.json({
        ok: true,
        sentCount,
        totalTargets,
        message: `Broadcast selesai: ${sentCount} dari ${totalTargets} email member berhasil terkirim.`,
      });
    }

    if (!email || typeof email !== "string" || !email.trim()) {
      return NextResponse.json({ ok: false, message: "Email wajib diisi." }, { status: 400 });
    }

    const cleanEmail = email.trim().toLowerCase();
    const existing = await findUserByEmail(cleanEmail);

    if (action === "create_member") {
      if (!name || typeof name !== "string" || !name.trim()) {
        return NextResponse.json({ ok: false, message: "Nama member wajib diisi." }, { status: 400 });
      }
      if (!cleanEmail.includes("@")) {
        return NextResponse.json({ ok: false, message: "Format email tidak valid." }, { status: 400 });
      }
      if (isAdminEmail(cleanEmail)) {
        return NextResponse.json(
          { ok: false, message: "Email ini terdaftar sebagai Superadmin dan tidak dapat dibuat sebagai member." },
          { status: 400 }
        );
      }
      if (existing) {
        return NextResponse.json(
          { ok: false, message: "Email sudah terdaftar sebagai member." },
          { status: 409 }
        );
      }

      const rawPassword = typeof password === "string" ? password : "";
      const criteria = validatePasswordCriteria(rawPassword);
      if (!criteria.isValid) {
        return NextResponse.json(
          {
            ok: false,
            message: "Kata sandi harus minimal 8 karakter dan memuat huruf besar, huruf kecil, angka, serta simbol.",
            criteria,
          },
          { status: 400 }
        );
      }

      const cleanName = name.trim();
      const cleanPhone = typeof phone === "string" ? phone.trim() : "";

      const created = await saveUser({
        id: `user-${Date.now()}`,
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        passwordHash: hashPassword(rawPassword),
        role: "member",
        licenseStatus: "active",
        registeredAt: new Date().toISOString().slice(0, 16).replace("T", " "),
        amountPaid: 0,
      });

      await saveMemberProfile(cleanEmail, {
        name: cleanName,
        phone: cleanPhone,
      });

      const welcomeEmail = renderWelcomeMemberEmail({ name: cleanName, email: cleanEmail });
      void sendTransactionalEmail({
        to: cleanEmail,
        subject: welcomeEmail.subject,
        html: welcomeEmail.html,
        text: welcomeEmail.text,
      });

      await appendAuditLog({
        actorEmail: auth.session.email,
        action: "CREATE_MEMBER",
        target: cleanEmail,
        detail: `Membuat member baru "${cleanName}" dengan lisensi aktif`,
      });

      return NextResponse.json({
        ok: true,
        message: `Member ${cleanEmail} berhasil dibuat dengan lisensi aktif.`,
        user: sanitizeUserAccount(created),
      });
    }

    if (!existing) {
      return NextResponse.json({ ok: false, message: "Member tidak ditemukan." }, { status: 404 });
    }

    if (action === "toggle_license") {
      if (existing.role === "superadmin" || isAdminEmail(cleanEmail)) {
        return NextResponse.json(
          { ok: false, message: "Status lisensi akun Superadmin tidak dapat diubah." },
          { status: 400 }
        );
      }

      if (licenseStatus !== undefined && !VALID_LICENSE_STATUSES.has(licenseStatus)) {
        return NextResponse.json(
          { ok: false, message: "Status lisensi tidak valid." },
          { status: 400 }
        );
      }

      const updatedStatus: UserAccount["licenseStatus"] =
        licenseStatus || (existing.licenseStatus === "active" ? "suspended" : "active");
      const updated = await saveUser({
        ...existing,
        licenseStatus: updatedStatus,
      });
      await appendAuditLog({
        actorEmail: auth.session.email,
        action: "TOGGLE_LICENSE",
        target: cleanEmail,
        detail: `Status lisensi diubah dari ${existing.licenseStatus} menjadi ${updatedStatus}`,
      });
      return NextResponse.json({
        ok: true,
        message: `Status lisensi member ${cleanEmail} diubah menjadi ${updatedStatus}.`,
        user: sanitizeUserAccount(updated),
      });
    }

    if (action === "update_password") {
      if (existing.role === "superadmin" || isAdminEmail(cleanEmail)) {
        return NextResponse.json(
          { ok: false, message: "Sandi Superadmin dikelola melalui variabel lingkungan server." },
          { status: 400 }
        );
      }

      const rawPassword = typeof password === "string" ? password : "";
      const criteria = validatePasswordCriteria(rawPassword);
      if (!criteria.isValid) {
        return NextResponse.json(
          {
            ok: false,
            message: "Kata sandi baru harus minimal 8 karakter dan memuat huruf besar, huruf kecil, angka, serta simbol.",
            criteria,
          },
          { status: 400 }
        );
      }

      await saveUser({
        ...existing,
        passwordHash: hashPassword(rawPassword),
      });

      const changedEmail = renderPasswordChangedEmail({
        name: existing.name,
        email: cleanEmail,
        changedBy: "superadmin",
      });
      void sendTransactionalEmail({
        to: cleanEmail,
        subject: changedEmail.subject,
        html: changedEmail.html,
        text: changedEmail.text,
      });

      return NextResponse.json({
        ok: true,
        message: `Kata sandi member ${cleanEmail} berhasil diperbarui oleh superadmin.`,
      });
    }

    if (action === "update_profile") {
      const nextName = typeof name === "string" && name.trim() ? name.trim() : existing.name;
      const nextPhone = typeof phone === "string" ? phone.trim() : existing.phone;

      const updated = await saveUser({
        ...existing,
        name: nextName,
        phone: nextPhone,
      });

      await saveMemberProfile(cleanEmail, {
        name: nextName,
        phone: nextPhone,
      });

      return NextResponse.json({
        ok: true,
        message: `Profil member ${cleanEmail} berhasil diperbarui.`,
        user: sanitizeUserAccount(updated),
      });
    }

    if (action === "reset_device") {
      const deviceId = typeof body.deviceId === "string" ? body.deviceId.trim() : "";
      if (!deviceId) {
        return NextResponse.json(
          { ok: false, message: "ID perangkat wajib diisi." },
          { status: 400 }
        );
      }
      const updatedProfile = await resetMemberDeviceSlot(cleanEmail, deviceId);
      await appendAuditLog({
        actorEmail: auth.session.email,
        action: "RESET_DEVICE",
        target: cleanEmail,
        detail: `Mereset slot perangkat ${deviceId}`,
      });
      return NextResponse.json({
        ok: true,
        message: "Slot perangkat member berhasil direset.",
        data: updatedProfile,
      });
    }

    if (action === "delete_member") {
      if (existing.role === "superadmin" || isAdminEmail(cleanEmail)) {
        return NextResponse.json(
          { ok: false, message: "Akun Superadmin tidak dapat dihapus." },
          { status: 400 }
        );
      }
      await deleteUserByEmail(cleanEmail);
      await appendAuditLog({
        actorEmail: auth.session.email,
        action: "DELETE_MEMBER",
        target: cleanEmail,
        detail: `Menghapus akun member "${existing.name}"`,
      });
      return NextResponse.json({
        ok: true,
        message: `Akun member ${cleanEmail} berhasil dihapus.`,
      });
    }

    return NextResponse.json({ ok: false, message: "Aksi tidak dikenali." }, { status: 400 });
  } catch (err: unknown) {
    console.error("Error in POST /api/admin/members:", err);
    return NextResponse.json(
      { ok: false, message: "Gagal memproses aksi member." },
      { status: 500 }
    );
  }
}
