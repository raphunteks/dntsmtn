import fs from "fs";
import path from "path";
import { CmsData, CmsDataSchema } from "./schema";
import { defaultCmsData } from "./default-data";
import { redis, REDIS_KEYS } from "@/lib/redis";

const DATA_FILE = path.join(process.cwd(), "data", "cms.json");

export async function getCmsDataAsync(): Promise<CmsData> {
  try {
    const remote = await redis.get<CmsData>(REDIS_KEYS.CMS_DATA);
    if (remote) {
      const validated = CmsDataSchema.safeParse(remote);
      if (validated.success) {
        return validated.data;
      }
    }
  } catch (err) {
    console.warn("Upstash Redis get CMS fallback:", err instanceof Error ? err.message : err);
  }
  return getCmsData();
}

export function getCmsData(): CmsData {
  try {
    if (!fs.existsSync(DATA_FILE)) {
      saveCmsData(defaultCmsData);
      return defaultCmsData;
    }
    const raw = fs.readFileSync(DATA_FILE, "utf-8");
    const parsed = JSON.parse(raw);
    const validated = CmsDataSchema.safeParse(parsed);
    if (!validated.success) {
      console.warn("CMS Schema validation warning, resetting or merging default data");
      return defaultCmsData;
    }
    return validated.data;
  } catch (error) {
    console.error("Failed to load CMS data:", error);
    return defaultCmsData;
  }
}

export function saveCmsData(data: CmsData): boolean {
  try {
    const dir = path.dirname(DATA_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), "utf-8");
    return true;
  } catch (error) {
    console.error("Failed to save CMS data:", error);
    return false;
  }
}
