import { NextResponse } from "next/server";
import { z } from "zod";
import { requireSuperadmin } from "@/lib/auth";
import {
  getStyles,
  saveStyles,
  getPrompts,
  savePrompts,
  getDictionary,
  saveDictionary,
  getVfx,
  saveVfx,
  getUpdates,
  saveUpdates,
} from "@/lib/storage";
import type {
  StyleItem,
  PromptItem,
  KamusItem,
  EffectItem,
  UpdateItem,
} from "@/data/lms-data";

const ResourceSchema = z.enum(["styles", "prompts", "dictionary", "vfx", "updates"]);
type ContentResource = z.infer<typeof ResourceSchema>;

const ActionSchema = z.enum(["upsert", "delete"]);

const BaseRequestSchema = z.object({
  resource: ResourceSchema,
  action: ActionSchema,
  id: z.string().trim().max(100).optional(),
  item: z.unknown().optional(),
});

const DeleteIdSchema = z
  .string()
  .trim()
  .min(1, "ID item wajib diisi.")
  .max(100, "ID item maksimal 100 karakter.");

const OptionalIdSchema = z.string().trim().max(100).optional();

function isSafeImagePath(val: string): boolean {
  if (val === "") return true;
  if (val.startsWith("https://")) return true;
  if (val.startsWith("/") && !val.startsWith("//")) return true;
  return false;
}

const StyleItemSchema = z.object({
  id: OptionalIdSchema,
  name: z.string().trim().min(1, "Nama gaya wajib diisi.").max(120, "Nama gaya maksimal 120 karakter."),
  category: z.string().trim().min(1, "Kategori wajib diisi.").max(80, "Kategori maksimal 80 karakter."),
  useCase: z.string().trim().max(500, "Use case maksimal 500 karakter.").default(""),
  prompt: z.string().trim().min(1, "Prompt gaya wajib diisi.").max(2000, "Prompt maksimal 2000 karakter."),
  image: z
    .string()
    .trim()
    .max(300, "URL gambar maksimal 300 karakter.")
    .default("")
    .refine(isSafeImagePath, "URL gambar harus kosong, diawali '/' atau 'https://'."),
});

const PromptItemSchema = z.object({
  id: OptionalIdSchema,
  number: z.string().trim().min(1, "Nomor prompt wajib diisi.").max(20, "Nomor maksimal 20 karakter."),
  stage: z.enum(["Brief", "Naskah", "Suara", "Animasi", "Revisi", "Render"]),
  title: z.string().trim().min(1, "Judul prompt wajib diisi.").max(160, "Judul maksimal 160 karakter."),
  text: z.string().trim().min(1, "Isi prompt wajib diisi.").max(4000, "Isi prompt maksimal 4000 karakter."),
  tags: z
    .array(z.string().trim().max(60))
    .max(12, "Maksimal 12 tag.")
    .transform((tags) => tags.filter((tag) => tag.length > 0))
    .default([]),
});

const DictionaryItemSchema = z.object({
  id: OptionalIdSchema,
  term: z.string().trim().min(1, "Istilah wajib diisi.").max(120, "Istilah maksimal 120 karakter."),
  category: z.string().trim().min(1, "Kategori wajib diisi.").max(80, "Kategori maksimal 80 karakter."),
  definition: z.string().trim().min(1, "Definisi wajib diisi.").max(1000, "Definisi maksimal 1000 karakter."),
  promptSyntax: z.string().trim().max(500, "Sintaks prompt maksimal 500 karakter.").default(""),
});

const VfxItemSchema = z.object({
  id: OptionalIdSchema,
  name: z.string().trim().min(1, "Nama efek wajib diisi.").max(120, "Nama efek maksimal 120 karakter."),
  category: z.string().trim().min(1, "Kategori wajib diisi.").max(80, "Kategori maksimal 80 karakter."),
  description: z.string().trim().min(1, "Deskripsi wajib diisi.").max(1000, "Deskripsi maksimal 1000 karakter."),
  promptSyntax: z.string().trim().max(500, "Sintaks prompt maksimal 500 karakter.").default(""),
});

const UpdateItemSchema = z.object({
  id: OptionalIdSchema,
  date: z.string().trim().min(1, "Tanggal wajib diisi.").max(40, "Tanggal maksimal 40 karakter."),
  tag: z.string().trim().min(1, "Tag wajib diisi.").max(60, "Tag maksimal 60 karakter."),
  title: z.string().trim().min(1, "Judul pembaruan wajib diisi.").max(180, "Judul maksimal 180 karakter."),
  description: z
    .string()
    .trim()
    .min(1, "Deskripsi pembaruan wajib diisi.")
    .max(2000, "Deskripsi maksimal 2000 karakter."),
  version: z.string().trim().max(32, "Versi maksimal 32 karakter.").optional(),
  downloadUrl: z
    .string()
    .trim()
    .max(300, "URL unduhan maksimal 300 karakter.")
    .refine(
      (v) => !v || (v.startsWith("/") && !v.startsWith("//")) || v.startsWith("https://"),
      "URL unduhan tidak valid."
    )
    .optional(),
  installPrompt: z.string().trim().max(2000, "Prompt instalasi maksimal 2000 karakter.").optional(),
});

function upsertIntoList<T extends { id: string }>(
  current: T[],
  incoming: Omit<T, "id"> & { id?: string },
  resource: ContentResource
): T[] {
  const incomingId = incoming.id?.trim();
  if (incomingId) {
    const existingIdx = current.findIndex((entry) => entry.id === incomingId);
    if (existingIdx >= 0) {
      return current.map((entry, idx) =>
        idx === existingIdx ? ({ ...entry, ...incoming, id: entry.id } as T) : entry
      );
    }
  }

  const nextId = incomingId || `${resource}-${Date.now()}`;
  const created = { ...incoming, id: nextId } as T;
  return [created, ...current];
}

export async function GET(req: Request) {
  const auth = await requireSuperadmin();
  if (auth.error) return auth.error;

  try {
    const { searchParams } = new URL(req.url);
    const parsed = ResourceSchema.safeParse(searchParams.get("resource"));
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, message: "Parameter resource tidak valid." },
        { status: 400 }
      );
    }

    const resource = parsed.data;
    let items: StyleItem[] | PromptItem[] | KamusItem[] | EffectItem[] | UpdateItem[];
    switch (resource) {
      case "styles":
        items = await getStyles();
        break;
      case "prompts":
        items = await getPrompts();
        break;
      case "dictionary":
        items = await getDictionary();
        break;
      case "vfx":
        items = await getVfx();
        break;
      case "updates":
        items = await getUpdates();
        break;
    }

    return NextResponse.json({ ok: true, data: items });
  } catch (err: unknown) {
    console.error("Error in GET /api/lms/content:", err);
    return NextResponse.json(
      { ok: false, message: "Gagal memuat konten LMS." },
      { status: 500 }
    );
  }
}

export async function PUT(req: Request) {
  const auth = await requireSuperadmin();
  if (auth.error) return auth.error;

  try {
    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      return NextResponse.json({ ok: false, message: "Format JSON tidak valid." }, { status: 400 });
    }

    const baseParsed = BaseRequestSchema.safeParse(rawBody);
    if (!baseParsed.success) {
      return NextResponse.json(
        { ok: false, message: baseParsed.error.issues[0]?.message || "Payload tidak valid." },
        { status: 400 }
      );
    }

    const { resource, action, id, item } = baseParsed.data;

    if (action === "delete") {
      const idParsed = DeleteIdSchema.safeParse(id);
      if (!idParsed.success) {
        return NextResponse.json(
          { ok: false, message: idParsed.error.issues[0]?.message || "ID item tidak valid." },
          { status: 400 }
        );
      }

      const targetId = idParsed.data;
      switch (resource) {
        case "styles": {
          const updated = (await getStyles()).filter((x) => x.id !== targetId);
          await saveStyles(updated);
          return NextResponse.json({ ok: true, data: updated, message: "Item berhasil dihapus." });
        }
        case "prompts": {
          const updated = (await getPrompts()).filter((x) => x.id !== targetId);
          await savePrompts(updated);
          return NextResponse.json({ ok: true, data: updated, message: "Item berhasil dihapus." });
        }
        case "dictionary": {
          const updated = (await getDictionary()).filter((x) => x.id !== targetId);
          await saveDictionary(updated);
          return NextResponse.json({ ok: true, data: updated, message: "Item berhasil dihapus." });
        }
        case "vfx": {
          const updated = (await getVfx()).filter((x) => x.id !== targetId);
          await saveVfx(updated);
          return NextResponse.json({ ok: true, data: updated, message: "Item berhasil dihapus." });
        }
        case "updates": {
          const updated = (await getUpdates()).filter((x) => x.id !== targetId);
          await saveUpdates(updated);
          return NextResponse.json({ ok: true, data: updated, message: "Item berhasil dihapus." });
        }
      }
    }

    // action === "upsert"
    const successMessage = "Data berhasil disimpan dan langsung sinkron ke Member LMS.";

    switch (resource) {
      case "styles": {
        const parsed = StyleItemSchema.safeParse(item);
        if (!parsed.success) {
          return NextResponse.json(
            { ok: false, message: parsed.error.issues[0]?.message || "Data gaya tidak valid." },
            { status: 400 }
          );
        }
        const current = await getStyles();
        const updated = upsertIntoList<StyleItem>(current, parsed.data, "styles");
        await saveStyles(updated);
        return NextResponse.json({ ok: true, data: updated, message: successMessage });
      }
      case "prompts": {
        const parsed = PromptItemSchema.safeParse(item);
        if (!parsed.success) {
          return NextResponse.json(
            { ok: false, message: parsed.error.issues[0]?.message || "Data prompt tidak valid." },
            { status: 400 }
          );
        }
        const current = await getPrompts();
        const updated = upsertIntoList<PromptItem>(current, parsed.data, "prompts");
        await savePrompts(updated);
        return NextResponse.json({ ok: true, data: updated, message: successMessage });
      }
      case "dictionary": {
        const parsed = DictionaryItemSchema.safeParse(item);
        if (!parsed.success) {
          return NextResponse.json(
            { ok: false, message: parsed.error.issues[0]?.message || "Data kamus tidak valid." },
            { status: 400 }
          );
        }
        const current = await getDictionary();
        const updated = upsertIntoList<KamusItem>(current, parsed.data, "dictionary");
        await saveDictionary(updated);
        return NextResponse.json({ ok: true, data: updated, message: successMessage });
      }
      case "vfx": {
        const parsed = VfxItemSchema.safeParse(item);
        if (!parsed.success) {
          return NextResponse.json(
            { ok: false, message: parsed.error.issues[0]?.message || "Data efek tidak valid." },
            { status: 400 }
          );
        }
        const current = await getVfx();
        const updated = upsertIntoList<EffectItem>(current, parsed.data, "vfx");
        await saveVfx(updated);
        return NextResponse.json({ ok: true, data: updated, message: successMessage });
      }
      case "updates": {
        const parsed = UpdateItemSchema.safeParse(item);
        if (!parsed.success) {
          return NextResponse.json(
            { ok: false, message: parsed.error.issues[0]?.message || "Data pembaruan tidak valid." },
            { status: 400 }
          );
        }
        const current = await getUpdates();
        const updated = upsertIntoList<UpdateItem>(current, parsed.data, "updates");
        await saveUpdates(updated);
        return NextResponse.json({ ok: true, data: updated, message: successMessage });
      }
    }
  } catch (err: unknown) {
    console.error("Error in PUT /api/lms/content:", err);
    return NextResponse.json(
      { ok: false, message: "Gagal menyimpan konten LMS." },
      { status: 500 }
    );
  }
}
