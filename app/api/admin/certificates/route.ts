import { NextResponse } from "next/server";
import { z } from "zod";
import { requireSuperadmin } from "@/lib/auth";
import {
  appendAuditLog,
  getAllCertificates,
  issueOrGetCertificate,
  updateCertificateStatus,
} from "@/lib/storage";

const PostCertificateSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("set_status"),
    code: z.string().trim().min(6, "Kode sertifikat tidak valid.").max(40),
    status: z.enum(["valid", "revoked"]),
  }),
  z.object({
    action: z.literal("issue_manual"),
    email: z.string().trim().email("Format email tidak valid.").max(160),
  }),
]);

export async function GET() {
  const auth = await requireSuperadmin();
  if (auth.error) return auth.error;

  try {
    const certificates = await getAllCertificates();
    return NextResponse.json({ ok: true, data: certificates });
  } catch (err: unknown) {
    console.error("Error in GET /api/admin/certificates:", err);
    return NextResponse.json(
      { ok: false, message: "Gagal memuat daftar sertifikat." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  const auth = await requireSuperadmin();
  if (auth.error) return auth.error;

  try {
    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      return NextResponse.json(
        { ok: false, message: "Format JSON tidak valid." },
        { status: 400 }
      );
    }

    const parsed = PostCertificateSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, message: parsed.error.issues[0]?.message || "Aksi sertifikat tidak valid." },
        { status: 400 }
      );
    }

    const payload = parsed.data;

    if (payload.action === "set_status") {
      const updated = await updateCertificateStatus(payload.code, payload.status);
      if (!updated) {
        return NextResponse.json(
          { ok: false, message: "Sertifikat tidak ditemukan." },
          { status: 404 }
        );
      }

      await appendAuditLog({
        actorEmail: auth.session.email,
        action: "CERTIFICATE_STATUS",
        target: updated.code,
        detail: `Status sertifikat ${updated.code} (${updated.email}) diubah menjadi ${updated.status}`,
      });

      return NextResponse.json({
        ok: true,
        data: updated,
        message: `Status sertifikat ${updated.code} berhasil diubah menjadi ${updated.status}.`,
      });
    }

    // issue_manual
    const cleanEmail = payload.email.toLowerCase().trim();
    const result = await issueOrGetCertificate(cleanEmail, { forceOverride: true });
    if (!result.ok) {
      return NextResponse.json({ ok: false, message: result.reason }, { status: 400 });
    }

    await appendAuditLog({
      actorEmail: auth.session.email,
      action: "ISSUE_CERTIFICATE_MANUAL",
      target: result.certificate.code,
      detail: `Menerbitkan sertifikat manual untuk ${cleanEmail} (${result.completed}/${result.total} materi)`,
    });

    return NextResponse.json({
      ok: true,
      data: result.certificate,
      message: `Sertifikat ${result.certificate.code} berhasil diterbitkan untuk ${cleanEmail}.`,
    });
  } catch (err: unknown) {
    console.error("Error in POST /api/admin/certificates:", err);
    return NextResponse.json(
      { ok: false, message: "Gagal memproses sertifikat." },
      { status: 500 }
    );
  }
}
