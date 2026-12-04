import { z } from "zod";

export const VideoShowcaseSchema = z.object({
  id: z.string(),
  title: z.string(),
  category: z.string(),
  duration: z.string(),
  format: z.enum(["shorts", "explainer"]),
  youtubeId: z.string(),
  order: z.number().default(0),
});

export const MotionStyleSchema = z.object({
  id: z.string(),
  name: z.string(),
  type: z.enum(["resep_utama", "galeri"]),
  prompt: z.string(),
  badge: z.string().optional(),
});

export const CurriculumLessonSchema = z.object({
  id: z.string(),
  title: z.string(),
  duration: z.string().optional(),
});

export const CurriculumModuleSchema = z.object({
  id: z.string(),
  number: numberOrString(),
  title: z.string(),
  description: z.string(),
  lessons: z.array(CurriculumLessonSchema).default([]),
});

function numberOrString() {
  return z.union([z.number(), z.string()]);
}

export const FaqSchema = z.object({
  id: z.string(),
  question: z.string(),
  answer: z.string(),
  order: z.number().default(0),
});

export const PricingSchema = z.object({
  title: z.string(),
  originalPrice: z.number(),
  salePrice: z.number(),
  discountBadge: z.string(),
  guaranteeText: z.string(),
  features: z.array(z.string()),
  checkoutUrl: z.string(),
  paymentMethods: z.array(z.string()),
});

export const DesktopReleasesSchema = z.object({
  version: z.string().default("v1.0.10"),
  macSiliconUrl: z.string().default("#"),
  macIntelUrl: z.string().default("#"),
  windowsUrl: z.string().default("#"),
});

export const SiteSettingsSchema = z.object({
  siteName: z.string().default("DENTSWEB MOTION"),
  tagline: z.string().default("Satu kalimat jadi video bergerak dan bersuara"),
  subheadline: z.string().default("Dari ide mentah jadi video motion graphic MP4 bersuara dan bergaya sinematik dalam hitungan menit lewat chat AI."),
  primaryCtaText: z.string().default("Akses sekarang · Rp 149rb"),
  activeLandingMode: z.enum(["skill", "studio"]).default("skill"),
  desktopReleases: DesktopReleasesSchema.default({
    version: "v1.0.10",
    macSiliconUrl: "#",
    macIntelUrl: "#",
    windowsUrl: "#",
  }),
  heroStats: z.array(
    z.object({
      label: z.string(),
      title: z.string(),
      description: z.string(),
    })
  ),
});

export const CmsDataSchema = z.object({
  settings: SiteSettingsSchema,
  videos: z.array(VideoShowcaseSchema),
  styles: z.array(MotionStyleSchema),
  curriculum: z.array(CurriculumModuleSchema),
  pricing: PricingSchema,
  faqs: z.array(FaqSchema),
});

export type VideoShowcase = z.infer<typeof VideoShowcaseSchema>;
export type MotionStyle = z.infer<typeof MotionStyleSchema>;
export type CurriculumModule = z.infer<typeof CurriculumModuleSchema>;
export type FaqItem = z.infer<typeof FaqSchema>;
export type PricingConfig = z.infer<typeof PricingSchema>;
export type SiteSettings = z.infer<typeof SiteSettingsSchema>;
export type CmsData = z.infer<typeof CmsDataSchema>;
