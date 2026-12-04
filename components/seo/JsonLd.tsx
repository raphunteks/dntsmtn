import { CmsData } from "@/lib/db/schema";

function safeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export function JsonLd({ data }: { data: CmsData }) {
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://dentswebmotion.my.id").replace(/\/$/, "");

  const courseSchema = {
    "@context": "https://schema.org",
    "@type": "Course",
    name: "DentsWeb Motion All-Access Class",
    description: data.settings.subheadline,
    provider: {
      "@type": "Organization",
      name: data.settings.siteName,
      url: baseUrl,
    },
    offers: {
      "@type": "Offer",
      category: "Paid",
      price: data.pricing.salePrice.toString(),
      priceCurrency: "IDR",
      availability: "https://schema.org/InStock",
      url: `${baseUrl}/#harga`,
    },
    hasCourseInstance: {
      "@type": "CourseInstance",
      courseMode: "Online",
      courseWorkload: "PT6H",
    },
  };

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: data.faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };

  const orgSchema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: data.settings.siteName,
    url: baseUrl,
    logo: `${baseUrl}/logo.png`,
    sameAs: ["https://instagram.com/dentsweb.motion"],
  };

  return (
    <>
      <script
        key="course-jsonld"
        type="application/ld+json"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: safeJsonLd(courseSchema) }}
      />
      <script
        key="faq-jsonld"
        type="application/ld+json"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: safeJsonLd(faqSchema) }}
      />
      <script
        key="org-jsonld"
        type="application/ld+json"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: safeJsonLd(orgSchema) }}
      />
    </>
  );
}
