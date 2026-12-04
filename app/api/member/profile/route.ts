import { NextResponse } from "next/server";
import {
  getMemberProfile,
  saveMemberProfile,
  saveUser,
  requireActiveSession,
} from "@/lib/storage";
import { verifyPassword, hashPassword } from "@/lib/auth";
import { validatePasswordCriteria } from "@/lib/password-rules";

export async function GET() {
  const auth = await requireActiveSession();
  if (auth.error) return auth.error;

  try {
    const profile = await getMemberProfile(auth.session.email);
    return NextResponse.json({ ok: true, data: profile });
  } catch (err: unknown) {
    console.error("Error in GET /api/member/profile:", err);
    return NextResponse.json(
      { ok: false, message: err instanceof Error ? err.message : "Gagal mengambil data profil." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  const auth = await requireActiveSession();
  if (auth.error) return auth.error;

  const { session, user } = auth;
  const email = session.email;

  try {
    const body = await req.json();
    const { action, name, phone, profession, clinic, city, avatar } = body;

    if (action === "update_password") {
      if (session.role === "superadmin") {
        return NextResponse.json(
          { ok: false, message: "Kata sandi Superadmin dikelola melalui konfigurasi server (.env)." },
          { status: 400 }
        );
      }

      const oldPassword = typeof body.oldPassword === "string" ? body.oldPassword : "";
      const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";
      const confirmPassword = typeof body.confirmPassword === "string" ? body.confirmPassword : "";

      if (!oldPassword || !newPassword || !confirmPassword) {
        return NextResponse.json(
          { ok: false, message: "Kata sandi lama, kata sandi baru, dan konfirmasi kata sandi wajib diisi." },
          { status: 400 }
        );
      }

      if (!user || !verifyPassword(oldPassword, user.passwordHash)) {
        return NextResponse.json(
          { ok: false, message: "Kata sandi lama tidak sesuai." },
          { status: 401 }
        );
      }

      const criteria = validatePasswordCriteria(newPassword);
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

      if (newPassword !== confirmPassword) {
        return NextResponse.json(
          { ok: false, message: "Konfirmasi kata sandi baru tidak cocok." },
          { status: 400 }
        );
      }

      await saveUser({
        ...user,
        passwordHash: hashPassword(newPassword),
      });

      return NextResponse.json({
        ok: true,
        message: "Kata sandi Anda berhasil diperbarui.",
      });
    }

    if (action === "reset_device" && body.deviceId) {
      const current = await getMemberProfile(email);
      const updatedDevices = current.devices.map((dev) =>
        dev.id === body.deviceId
          ? {
              ...dev,
              deviceName: "Slot Perangkat (Tersedia)",
              os: "Belum Ditautkan",
              browser: "Siap ditautkan dari perangkat baru",
              lastActive: "-",
              isCurrent: false,
            }
          : dev
      );
      const res = await saveMemberProfile(email, { devices: updatedDevices });
      return NextResponse.json({
        ok: true,
        data: res,
        message: "Slot perangkat berhasil direset dan siap digunakan.",
      });
    }

    const updates: Parameters<typeof saveMemberProfile>[1] = {};
    if (typeof name === "string") updates.name = name.trim();
    if (typeof phone === "string") updates.phone = phone.trim();
    if (typeof profession === "string") updates.profession = profession.trim();
    if (typeof clinic === "string") updates.clinic = clinic.trim();
    if (typeof city === "string") updates.city = city.trim();
    if (typeof avatar === "string") updates.avatar = avatar;

    const updated = await saveMemberProfile(email, updates);

    if (user && (updates.name !== undefined || updates.phone !== undefined)) {
      await saveUser({
        ...user,
        name: updates.name || user.name,
        phone: updates.phone !== undefined ? updates.phone : user.phone,
      });
    }

    return NextResponse.json({
      ok: true,
      data: updated,
      message: "Profil member berhasil diperbarui dan tersimpan di Upstash Redis.",
    });
  } catch (err: unknown) {
    console.error("Error in POST /api/member/profile:", err);
    return NextResponse.json(
      { ok: false, message: err instanceof Error ? err.message : "Gagal menyimpan data profil." },
      { status: 500 }
    );
  }
}
