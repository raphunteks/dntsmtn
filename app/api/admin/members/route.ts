import { NextResponse } from "next/server";
import {
  getAllUsers,
  saveUser,
  getOnlineLearners,
  getMemberProfile,
  saveMemberProfile,
  resetMemberDeviceSlot,
  findUserByEmail,
  deleteUserByEmail,
  sanitizeUserAccount,
  type UserAccount,
} from "@/lib/storage";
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

export async function GET() {
  const auth = await requireSuperadmin();
  if (auth.error) return auth.error;

  try {
    const [users, learners] = await Promise.all([
      getAllUsers(),
      getOnlineLearners(),
    ]);

    const safeUsers = users.map(sanitizeUserAccount);
    const enrichedUsers = await Promise.all(
      safeUsers.map(async (u) => {
        const profile = await getMemberProfile(u.email);
        const devices = Array.isArray(profile.devices) ? profile.devices : [];
        return {
          ...u,
          devices,
          activeDevicesCount: devices.filter(
            (d) => d.os !== "Belum Ditautkan" && d.os !== "Belum Terdaftar"
          ).length,
          memberId: profile.memberId,
        };
      })
    );

    const activeCount = enrichedUsers.filter((u) => u.licenseStatus === "active").length;
    const pendingCount = enrichedUsers.filter((u) => u.licenseStatus === "pending_payment").length;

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
