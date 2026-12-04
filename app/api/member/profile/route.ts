import { NextResponse } from "next/server";
import { z } from "zod";
import {
  getMemberProfile,
  saveMemberProfile,
  saveUser,
  requireActiveSession,
} from "@/lib/storage";
import { verifyPassword, hashPassword } from "@/lib/auth";
import { validatePasswordCriteria } from "@/lib/password-rules";

const AVATAR_DATA_URL_REGEX = /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/;
const MAX_AVATAR_LENGTH = 2_800_000;
const INVALID_AVATAR_MESSAGE =
  "Format atau ukuran foto profil tidak valid (hanya PNG/JPG/WEBP maks 2MB).";

const ProfileUpdateSchema = z.object({
  name: z.string().trim().max(120, "Nama maksimal 120 karakter.").optional(),
  phone: z.string().trim().max(32, "Nomor telepon maksimal 32 karakter.").optional(),
  profession: z.string().trim().max(120, "Profesi maksimal 120 karakter.").optional(),
  clinic: z.string().trim().max(120, "Instansi/studio maksimal 120 karakter.").optional(),
  city: z.string().trim().max(100, "Kota maksimal 100 karakter.").optional(),
  avatar: z
    .string()
    .refine(
      (val) => val === "" || (val.length <= MAX_AVATAR_LENGTH && AVATAR_DATA_URL_REGEX.test(val)),
      INVALID_AVATAR_MESSAGE
    )
    .optional(),
});

export async function GET() {
  const auth = await requireActiveSession();
  if (auth.error) return auth.error;

  try {
    const profile = await getMemberProfile(auth.session.email);
    return NextResponse.json({ ok: true, data: profile });
  } catch (err: unknown) {
    console.error("Error in GET /api/member/profile:", err);
    return NextResponse.json(
      { ok: false, message: "Terjadi kesalahan internal server. Silakan coba lagi." },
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

    const parsed = ProfileUpdateSchema.safeParse({
      name,
      phone,
      profession,
      clinic,
      city,
      avatar,
    });
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      const message =
        firstIssue?.path[0] === "avatar"
          ? INVALID_AVATAR_MESSAGE
          : firstIssue?.message || "Data profil tidak valid.";
      return NextResponse.json({ ok: false, message }, { status: 400 });
    }

    const updates: Parameters<typeof saveMemberProfile>[1] = {};
    if (parsed.data.name !== undefined) updates.name = parsed.data.name;
    if (parsed.data.phone !== undefined) updates.phone = parsed.data.phone;
    if (parsed.data.profession !== undefined) updates.profession = parsed.data.profession;
    if (parsed.data.clinic !== undefined) updates.clinic = parsed.data.clinic;
    if (parsed.data.city !== undefined) updates.city = parsed.data.city;
    if (parsed.data.avatar !== undefined) updates.avatar = parsed.data.avatar;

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
      { ok: false, message: "Terjadi kesalahan internal server. Silakan coba lagi." },
      { status: 500 }
    );
  }
}
