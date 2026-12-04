import { getCmsDataAsync } from "@/lib/db";
import { LandingPageClient } from "@/components/LandingPageClient";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function HomePage() {
  const cmsData = await getCmsDataAsync();
  return <LandingPageClient initialData={cmsData} />;
}
