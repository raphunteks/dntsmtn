import crypto from "crypto";
import fs from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { redis, REDIS_KEYS, getSumopodConfig, isRedisConfigured } from "./redis";
import { isAdminEmail, requireAuth, type SessionPayload } from "./auth";
import {
  lmsModules,
  lmsStyles,
  lmsPrompts,
  lmsKamus,
  lmsEffects,
  lmsUpdates,
  type ModuleItem,
  type StyleItem,
  type PromptItem,
  type KamusItem,
  type EffectItem,
  type UpdateItem,
} from "@/data/lms-data";

export interface SavedPromptItem {
  id: string;
  title: string;
  stage: string;
  content: string;
  createdAt: string;
}

export interface CertificateRecord {
  code: string;
  email: string;
  recipientName: string;
  courseTitle: string;
  totalLessons: number;
  completedLessons: number;
  issuedAt: string;
  memberId: string;
  status: "valid" | "revoked";
}

export interface ShowcaseItem {
  id: string;
  email: string;
  authorName: string;
  title: string;
  platform: "YouTube" | "TikTok" | "Instagram" | "Lainnya";
  videoUrl: string;
  styleUsed: string;
  description: string;
  status: "pending" | "approved" | "rejected";
  pinned?: boolean;
  likes: string[];
  createdAt: string;
}

export interface LessonQaItem {
  id: string;
  lessonId: string;
  lessonTitle: string;
  email: string;
  authorName: string;
  question: string;
  reply?: string;
  repliedBy?: string;
  repliedAt?: string;
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorEmail: string;
  action: string;
  target: string;
  detail: string;
  createdAt: string;
}

export interface MemberProgress {
  email: string;
  name: string;
  role: "superadmin" | "member";
  completedLessons: string[];
  checkedTasks: string[];
  copiedPromptsCount: number;
  lastLessonId: string;
  activityDays: { day: string; active: boolean; count: number }[];
  favoritePrompts?: string[];
  favoriteStyles?: string[];
  savedPrompts?: SavedPromptItem[];
  lessonNotes?: Record<string, string>;
  activityLog?: Record<string, number>;
  lastSeenUpdateId?: string;
}

export interface MemberDevice {
  id: string;
  deviceName: string;
  os: string;
  browser: string;
  lastActive: string;
  isCurrent: boolean;
}

export interface MemberProfile {
  name: string;
  email: string;
  phone: string;
  profession: string;
  clinic: string;
  city: string;
  avatar?: string;
  memberId: string;
  licenseType: string;
  joinedDate: string;
  devices: MemberDevice[];
}

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  phone: string;
  passwordHash?: string;
  role: "superadmin" | "member";
  licenseStatus: "active" | "pending_payment" | "suspended";
  registeredAt: string;
  paidAt?: string;
  paymentId?: string;
  amountPaid?: number;
}

export type PublicUserAccount = Omit<UserAccount, "passwordHash">;

export interface DiscountCoupon {
  id: string;
  code: string;
  discountPercent: number; // 1-100%
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  active: boolean;
  usageCount: number;
  maxUsage?: number;
  createdAt: string;
}

export interface PaymentRecord {
  orderId: string;
  paymentId?: string;
  amount: number;
  fee?: number;
  netAmount?: number;
  discountApplied?: number;
  couponCode?: string;
  status: "pending" | "completed" | "failed" | "expired";
  email: string;
  customerName: string;
  customerPhone: string;
  paymentLinkUrl?: string;
  qrString?: string;
  createdAt: string;
  paidAt?: string;
  claimedAt?: string;
  claimedByEmail?: string;
}

export interface OnlineLearner {
  id: string;
  email?: string;
  name: string;
  avatarSeed: number;
  role: string;
  currentActivity: string;
  deskId: number;
  status: "active" | "rendering" | "idle";
  joinedAt: string;
  lastSeenAt?: number;
}

export interface PasswordResetRequest {
  id: string;
  email: string;
  requestedAt: string;
  status: "pending" | "resolved";
}

interface LmsStoreData {
  curriculum: ModuleItem[];
  styles: StyleItem[];
  prompts: PromptItem[];
  dictionary: KamusItem[];
  vfx: EffectItem[];
  updates: UpdateItem[];
  members: Record<string, MemberProgress>;
  profiles?: Record<string, MemberProfile>;
  users?: UserAccount[];
  discounts?: DiscountCoupon[];
  payments?: Record<string, PaymentRecord>;
  onlineLearners?: OnlineLearner[];
  passwordResets?: PasswordResetRequest[];
  resetTokens?: Record<string, { email: string; expiresAt: number }>;
  certificates?: Record<string, CertificateRecord>;
  certificatesByEmail?: Record<string, string>;
  magicTokens?: Record<string, { email: string; expiresAt: number }>;
  showcases?: ShowcaseItem[];
  lessonQa?: LessonQaItem[];
  auditLogs?: AuditLogEntry[];
}

const LOCAL_STORE_FILE = path.join(process.cwd(), "data", "lms-store.json");

function readLocalStore(): LmsStoreData {
  try {
    if (!fs.existsSync(LOCAL_STORE_FILE)) {
      return {
        curriculum: [],
        styles: [],
        prompts: [],
        dictionary: [],
        vfx: [],
        updates: [],
        members: {},
      };
    }
    const raw = fs.readFileSync(LOCAL_STORE_FILE, "utf-8");
    return JSON.parse(raw) as LmsStoreData;
  } catch (err) {
    console.error("Failed to read local store:", err);
    return {
      curriculum: [],
      styles: [],
      prompts: [],
      dictionary: [],
      vfx: [],
      updates: [],
      members: {},
    };
  }
}

function writeLocalStore(data: LmsStoreData): boolean {
  try {
    const dir = path.dirname(LOCAL_STORE_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(LOCAL_STORE_FILE, JSON.stringify(data, null, 2), "utf-8");
    return true;
  } catch (err) {
    console.error("Failed to write local store:", err);
    return false;
  }
}

export function sanitizeUserAccount(user: UserAccount): PublicUserAccount {
  const { passwordHash: _omitted, ...safe } = user;
  void _omitted;
  return safe;
}

async function getOrSeedCollection<T>(
  redisKey: string,
  localField: "curriculum" | "styles" | "prompts" | "dictionary" | "vfx" | "updates",
  canonicalSeed: T[],
  label: string
): Promise<T[]> {
  let isUninitialized = false;
  try {
    const remote = await redis.get<T[]>(redisKey);
    if (Array.isArray(remote)) {
      if (remote.length > 0) {
        return remote;
      }
      return [];
    }
    if (remote === null || remote === undefined) {
      isUninitialized = true;
    }
  } catch (err) {
    console.warn(`Upstash Redis ${label} fallback to local:`, err instanceof Error ? err.message : err);
  }

  const local = readLocalStore();
  const localItems = local[localField] as T[] | undefined;
  const seeded = Array.isArray(localItems) && localItems.length > 0 ? localItems : canonicalSeed;

  if (isUninitialized && seeded.length > 0) {
    await redis.set(redisKey, seeded).catch(() => {});
  }
  return seeded;
}

// ============================================================================
// 1. CURRICULUM
// ============================================================================
export async function getCurriculum(): Promise<ModuleItem[]> {
  return getOrSeedCollection(REDIS_KEYS.CURRICULUM, "curriculum", lmsModules, "getCurriculum");
}

export async function saveCurriculum(curriculum: ModuleItem[]): Promise<boolean> {
  const local = readLocalStore();
  local.curriculum = curriculum;
  writeLocalStore(local);

  try {
    await redis.set(REDIS_KEYS.CURRICULUM, curriculum);
  } catch (err) {
    console.warn("Upstash Redis write failed (saved to local fallback):", err instanceof Error ? err.message : err);
  }
  return true;
}

export async function updateLessonVideo(lessonId: string, youtubeId: string): Promise<boolean> {
  const curriculum = await getCurriculum();
  let found = false;
  for (const mod of curriculum) {
    for (const les of mod.lessons) {
      if (les.id === lessonId || les.code === lessonId) {
        les.youtubeId = youtubeId.trim();
        found = true;
        break;
      }
    }
    if (found) break;
  }
  if (found) {
    await saveCurriculum(curriculum);
  }
  return found;
}

// ============================================================================
// 2. STYLES
// ============================================================================
export async function getStyles(): Promise<StyleItem[]> {
  return getOrSeedCollection(REDIS_KEYS.STYLES, "styles", lmsStyles, "getStyles");
}

export async function saveStyles(styles: StyleItem[]): Promise<boolean> {
  const local = readLocalStore();
  local.styles = styles;
  writeLocalStore(local);

  try {
    await redis.set(REDIS_KEYS.STYLES, styles);
  } catch (err) {
    console.warn("Upstash Redis write styles failed:", err instanceof Error ? err.message : err);
  }
  return true;
}

// ============================================================================
// 3. PROMPTS
// ============================================================================
export async function getPrompts(): Promise<PromptItem[]> {
  return getOrSeedCollection(REDIS_KEYS.PROMPTS, "prompts", lmsPrompts, "getPrompts");
}

export async function savePrompts(prompts: PromptItem[]): Promise<boolean> {
  const local = readLocalStore();
  local.prompts = prompts;
  writeLocalStore(local);

  try {
    await redis.set(REDIS_KEYS.PROMPTS, prompts);
  } catch (err) {
    console.warn("Upstash Redis write prompts failed:", err instanceof Error ? err.message : err);
  }
  return true;
}

// ============================================================================
// 4. DICTIONARY
// ============================================================================
export async function getDictionary(): Promise<KamusItem[]> {
  return getOrSeedCollection(REDIS_KEYS.DICTIONARY, "dictionary", lmsKamus, "getDictionary");
}

export async function saveDictionary(items: KamusItem[]): Promise<boolean> {
  const local = readLocalStore();
  local.dictionary = items;
  writeLocalStore(local);

  try {
    await redis.set(REDIS_KEYS.DICTIONARY, items);
  } catch (err) {
    console.warn("Upstash Redis write dictionary failed:", err instanceof Error ? err.message : err);
  }
  return true;
}

// ============================================================================
// 5. VFX
// ============================================================================
export async function getVfx(): Promise<EffectItem[]> {
  return getOrSeedCollection(REDIS_KEYS.VFX, "vfx", lmsEffects, "getVfx");
}

export async function saveVfx(items: EffectItem[]): Promise<boolean> {
  const local = readLocalStore();
  local.vfx = items;
  writeLocalStore(local);

  try {
    await redis.set(REDIS_KEYS.VFX, items);
  } catch (err) {
    console.warn("Upstash Redis write vfx failed:", err instanceof Error ? err.message : err);
  }
  return true;
}

// ============================================================================
// 5B. LMS UPDATES / CHANGELOG
// ============================================================================
export async function getUpdates(): Promise<UpdateItem[]> {
  return getOrSeedCollection(REDIS_KEYS.UPDATES, "updates", lmsUpdates, "getUpdates");
}

export async function saveUpdates(items: UpdateItem[]): Promise<boolean> {
  const local = readLocalStore();
  local.updates = items;
  writeLocalStore(local);

  try {
    await redis.set(REDIS_KEYS.UPDATES, items);
  } catch (err) {
    console.warn("Upstash Redis write updates failed:", err instanceof Error ? err.message : err);
  }
  return true;
}

// ============================================================================
// 6. MEMBER PROGRESS
// ============================================================================
const ID_SHORT_DAY_LABELS = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"] as const;

function toUtcDateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function buildLast7ActivityDays(
  activityLog: Record<string, number> = {}
): { day: string; active: boolean; count: number }[] {
  const now = new Date();
  const days: { day: string; active: boolean; count: number }[] = [];

  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - offset)
    );
    const dateKey = toUtcDateKey(d);
    const rawCount = activityLog[dateKey];
    const count =
      typeof rawCount === "number" && Number.isFinite(rawCount) && rawCount > 0
        ? Math.floor(rawCount)
        : 0;
    days.push({
      day: ID_SHORT_DAY_LABELS[d.getUTCDay()],
      active: count > 0,
      count,
    });
  }

  return days;
}

function pruneOldActivityLog(activityLog: Record<string, number>): Record<string, number> {
  const now = new Date();
  const cutoffDate = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 60)
  );
  const cutoffKey = toUtcDateKey(cutoffDate);
  const pruned: Record<string, number> = {};

  for (const [dateKey, count] of Object.entries(activityLog)) {
    if (
      /^\d{4}-\d{2}-\d{2}$/.test(dateKey) &&
      dateKey >= cutoffKey &&
      typeof count === "number" &&
      Number.isFinite(count) &&
      count > 0
    ) {
      pruned[dateKey] = Math.floor(count);
    }
  }

  return pruned;
}

function normalizeMemberProgress(
  raw: MemberProgress,
  resolvedRole: "superadmin" | "member"
): MemberProgress {
  const activityLog: Record<string, number> =
    raw.activityLog && typeof raw.activityLog === "object" ? { ...raw.activityLog } : {};
  const lessonNotes: Record<string, string> =
    raw.lessonNotes && typeof raw.lessonNotes === "object" ? { ...raw.lessonNotes } : {};

  return {
    ...raw,
    role: resolvedRole,
    completedLessons: Array.isArray(raw.completedLessons) ? raw.completedLessons : [],
    checkedTasks: Array.isArray(raw.checkedTasks) ? raw.checkedTasks : [],
    copiedPromptsCount: typeof raw.copiedPromptsCount === "number" ? raw.copiedPromptsCount : 0,
    favoritePrompts: Array.isArray(raw.favoritePrompts) ? raw.favoritePrompts : [],
    favoriteStyles: Array.isArray(raw.favoriteStyles) ? raw.favoriteStyles : [],
    savedPrompts: Array.isArray(raw.savedPrompts) ? raw.savedPrompts : [],
    lessonNotes,
    activityLog,
    activityDays: buildLast7ActivityDays(activityLog),
  };
}

export async function getMemberProgress(email: string): Promise<MemberProgress> {
  const cleanEmail = email.toLowerCase().trim();
  const resolvedRole: "superadmin" | "member" = isAdminEmail(cleanEmail) ? "superadmin" : "member";

  try {
    const remote = await redis.get<MemberProgress>(REDIS_KEYS.MEMBER_PROGRESS(cleanEmail));
    if (remote && remote.email) {
      return normalizeMemberProgress(remote, resolvedRole);
    }
  } catch (err) {
    console.warn("Upstash Redis getMemberProgress fallback to local:", err instanceof Error ? err.message : err);
  }

  const local = readLocalStore();
  if (local.members && local.members[cleanEmail]) {
    return normalizeMemberProgress(local.members[cleanEmail], resolvedRole);
  }

  const user = await findUserByEmail(cleanEmail);
  const defaultProgress: MemberProgress = {
    email: cleanEmail,
    name: user?.name || cleanEmail.split("@")[0],
    role: resolvedRole,
    completedLessons: [],
    checkedTasks: [],
    copiedPromptsCount: 0,
    lastLessonId: "0-0",
    favoritePrompts: [],
    favoriteStyles: [],
    savedPrompts: [],
    lessonNotes: {},
    activityLog: {},
    activityDays: buildLast7ActivityDays({}),
  };

  local.members = local.members || {};
  local.members[cleanEmail] = defaultProgress;
  writeLocalStore(local);
  return defaultProgress;
}

export async function updateMemberProgress(
  email: string,
  updates: Partial<MemberProgress>,
  recordActivity = false
): Promise<MemberProgress> {
  const current = await getMemberProgress(email);
  const nextActivityLog: Record<string, number> = {
    ...(current.activityLog || {}),
    ...(updates.activityLog || {}),
  };

  if (recordActivity) {
    const todayKey = toUtcDateKey(new Date());
    nextActivityLog[todayKey] = (nextActivityLog[todayKey] || 0) + 1;
  }

  const prunedActivityLog = recordActivity ? pruneOldActivityLog(nextActivityLog) : nextActivityLog;

  const updated: MemberProgress = {
    ...current,
    ...updates,
    email: current.email,
    role: isAdminEmail(current.email) ? "superadmin" : "member",
    favoritePrompts: updates.favoritePrompts ?? current.favoritePrompts ?? [],
    favoriteStyles: updates.favoriteStyles ?? current.favoriteStyles ?? [],
    savedPrompts: updates.savedPrompts ?? current.savedPrompts ?? [],
    lessonNotes: updates.lessonNotes ?? current.lessonNotes ?? {},
    activityLog: prunedActivityLog,
    activityDays: buildLast7ActivityDays(prunedActivityLog),
  };

  const local = readLocalStore();
  local.members = local.members || {};
  local.members[current.email] = updated;
  writeLocalStore(local);

  try {
    await redis.set(REDIS_KEYS.MEMBER_PROGRESS(current.email), updated);
  } catch (err) {
    console.warn("Upstash Redis write member progress failed:", err instanceof Error ? err.message : err);
  }

  return updated;
}

// ============================================================================
// 7. MEMBER PROFILE & HWID MANAGEMENT
// ============================================================================
export async function getMemberProfile(email: string): Promise<MemberProfile> {
  const cleanEmail = email.toLowerCase().trim();
  try {
    const remote = await redis.get<MemberProfile>(REDIS_KEYS.MEMBER_PROFILE(cleanEmail));
    if (remote && remote.email) {
      return remote;
    }
  } catch (err) {
    console.warn("Upstash Redis getMemberProfile fallback:", err instanceof Error ? err.message : err);
  }

  const local = readLocalStore();
  const profiles = local.profiles || {};
  if (profiles[cleanEmail]) {
    return profiles[cleanEmail];
  }

  const user = await findUserByEmail(cleanEmail);
  const isAdmin = isAdminEmail(cleanEmail);
  const joined = user?.registeredAt ? user.registeredAt.slice(0, 10) : new Date().toISOString().slice(0, 10);
  const year = joined.slice(0, 4);
  const suffix = String(Math.floor(10000 + Math.random() * 89999));

  const defaultProfile: MemberProfile = {
    name: user?.name || (isAdmin ? "Superadmin" : cleanEmail.split("@")[0]),
    email: cleanEmail,
    phone: user?.phone || "",
    profession: isAdmin ? "Superadmin Platform" : "Kreator Konten & Motion",
    clinic: "",
    city: "",
    avatar: "",
    memberId: isAdmin ? `DWM-${year}-ADMIN` : `DWM-${year}-${suffix}`,
    licenseType: isAdmin ? "SUPERADMIN · FULL ACCESS" : "LIFETIME PRO · DENTSWEB REMOTION",
    joinedDate: joined,
    devices: [
      {
        id: "hwid-1",
        deviceName: "Perangkat Utama (Sesi Web Aktif)",
        os: "Browser Terverifikasi",
        browser: "Sesi Aktif",
        lastActive: "Sedang Aktif Sekarang",
        isCurrent: true,
      },
      {
        id: "hwid-2",
        deviceName: "Slot Perangkat 2 (Tersedia)",
        os: "Belum Terdaftar",
        browser: "Siap ditautkan dari PC / Laptop kedua",
        lastActive: "-",
        isCurrent: false,
      },
    ],
  };

  local.profiles = profiles;
  local.profiles[cleanEmail] = defaultProfile;
  writeLocalStore(local);
  return defaultProfile;
}

export async function saveMemberProfile(
  email: string,
  updates: Partial<MemberProfile>
): Promise<MemberProfile> {
  const current = await getMemberProfile(email);
  const updated: MemberProfile = {
    ...current,
    ...updates,
    email: current.email,
  };

  const local = readLocalStore();
  const profiles = local.profiles || {};
  profiles[current.email] = updated;
  local.profiles = profiles;
  writeLocalStore(local);

  try {
    await redis.set(REDIS_KEYS.MEMBER_PROFILE(current.email), updated);
  } catch (err) {
    console.warn("Upstash Redis write member profile failed:", err instanceof Error ? err.message : err);
  }

  return updated;
}

export async function resetMemberDeviceSlot(email: string, deviceId: string): Promise<MemberProfile> {
  const current = await getMemberProfile(email);
  const updatedDevices = current.devices.map((dev) =>
    dev.id === deviceId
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
  return saveMemberProfile(email, { devices: updatedDevices });
}

// ============================================================================
// 8. USER MANAGEMENT & AUTH
// ============================================================================
function buildInitialSeedUsers(): UserAccount[] {
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!adminEmail) return [];
  return [
    {
      id: "user-superadmin",
      name: "Superadmin DentsWeb",
      email: adminEmail,
      phone: "",
      role: "superadmin",
      licenseStatus: "active",
      registeredAt: new Date().toISOString().slice(0, 16).replace("T", " "),
      amountPaid: 0,
    },
  ];
}

export async function getAllUsers(): Promise<UserAccount[]> {
  try {
    const remote = await redis.get<UserAccount[]>(REDIS_KEYS.USERS);
    if (remote && Array.isArray(remote) && remote.length > 0) {
      return remote;
    }
  } catch (err) {
    console.warn("Upstash Redis getAllUsers fallback:", err instanceof Error ? err.message : err);
  }

  const local = readLocalStore();
  if (local.users && Array.isArray(local.users) && local.users.length > 0) {
    return local.users;
  }

  const seed = buildInitialSeedUsers();
  if (seed.length > 0) {
    local.users = seed;
    writeLocalStore(local);
    try {
      await redis.set(REDIS_KEYS.USERS, seed);
    } catch {}
  }
  return seed;
}

export async function saveUser(user: UserAccount): Promise<UserAccount> {
  const users = await getAllUsers();
  const normalizedEmail = user.email.toLowerCase().trim();
  const cleanUser: UserAccount = {
    ...user,
    email: normalizedEmail,
    role: isAdminEmail(normalizedEmail) ? "superadmin" : "member",
  };

  const existingIdx = users.findIndex((u) => u.email.toLowerCase() === normalizedEmail);
  let updatedUsers: UserAccount[];

  if (existingIdx >= 0) {
    updatedUsers = [...users];
    updatedUsers[existingIdx] = { ...updatedUsers[existingIdx], ...cleanUser };
  } else {
    updatedUsers = [cleanUser, ...users];
  }

  const local = readLocalStore();
  local.users = updatedUsers;
  writeLocalStore(local);

  try {
    await redis.set(REDIS_KEYS.USERS, updatedUsers);
  } catch (err) {
    console.warn("Upstash Redis saveUser failed:", err instanceof Error ? err.message : err);
  }

  return existingIdx >= 0 ? updatedUsers[existingIdx] : cleanUser;
}

export async function findUserByEmail(email: string): Promise<UserAccount | null> {
  const users = await getAllUsers();
  return users.find((u) => u.email.toLowerCase() === email.toLowerCase().trim()) || null;
}

export async function deleteUserByEmail(email: string): Promise<boolean> {
  const cleanEmail = email.toLowerCase().trim();
  if (isAdminEmail(cleanEmail)) return false;

  const users = await getAllUsers();
  const updatedUsers = users.filter((u) => u.email.toLowerCase() !== cleanEmail);
  if (updatedUsers.length === users.length) return false;

  const local = readLocalStore();
  local.users = updatedUsers;
  if (local.members) delete local.members[cleanEmail];
  if (local.profiles) delete local.profiles[cleanEmail];
  if (local.onlineLearners) {
    local.onlineLearners = local.onlineLearners.filter(
      (l) => l.email?.toLowerCase() !== cleanEmail && l.id !== `learner-${cleanEmail}`
    );
  }
  writeLocalStore(local);

  try {
    await redis.set(REDIS_KEYS.USERS, updatedUsers);
  } catch (err) {
    console.warn("Upstash Redis deleteUserByEmail users warning:", err instanceof Error ? err.message : err);
  }

  try {
    const remoteLearners = await redis.get<OnlineLearner[]>(REDIS_KEYS.ONLINE_LEARNERS);
    if (Array.isArray(remoteLearners)) {
      const filteredLearners = remoteLearners.filter(
        (l) => l.email?.toLowerCase() !== cleanEmail && l.id !== `learner-${cleanEmail}`
      );
      if (filteredLearners.length !== remoteLearners.length) {
        await redis.set(REDIS_KEYS.ONLINE_LEARNERS, filteredLearners);
      }
    }
  } catch (err) {
    console.warn("Upstash Redis deleteUserByEmail onlineLearners warning:", err instanceof Error ? err.message : err);
  }

  try {
    await Promise.all([
      redis.del(REDIS_KEYS.MEMBER_PROGRESS(cleanEmail)),
      redis.del(REDIS_KEYS.MEMBER_PROFILE(cleanEmail)),
    ]);
  } catch (err) {
    console.warn("Upstash Redis deleteUserByEmail member keys warning:", err instanceof Error ? err.message : err);
  }

  return true;
}

/**
 * Verifies authenticated session AND ensures member accounts have active license status.
 */
export async function requireActiveSession(): Promise<
  { session: SessionPayload; user: UserAccount | null; error?: never } | { session?: never; user?: never; error: NextResponse }
> {
  const auth = await requireAuth();
  if (auth.error) return auth;

  if (auth.session.role === "superadmin") {
    const adminUser = await findUserByEmail(auth.session.email);
    return { session: auth.session, user: adminUser };
  }

  const member = await findUserByEmail(auth.session.email);
  if (!member) {
    return {
      error: NextResponse.json(
        { ok: false, message: "Akun member tidak ditemukan. Silakan masuk kembali." },
        { status: 401 }
      ),
    };
  }

  if (member.licenseStatus !== "active") {
    return {
      error: NextResponse.json(
        {
          ok: false,
          message:
            member.licenseStatus === "suspended"
              ? "Lisensi akun Anda sedang ditangguhkan oleh administrator."
              : "Lisensi akun Anda belum aktif. Selesaikan pembayaran terlebih dahulu.",
        },
        { status: 403 }
      ),
    };
  }

  return { session: auth.session, user: member };
}

// ============================================================================
// 9. DISCOUNT COUPONS MANAGEMENT
// ============================================================================
export async function getAllDiscounts(): Promise<DiscountCoupon[]> {
  try {
    const remote = await redis.get<DiscountCoupon[]>(REDIS_KEYS.DISCOUNTS);
    if (remote && Array.isArray(remote)) {
      return remote;
    }
  } catch (err) {
    console.warn("Upstash Redis getAllDiscounts fallback:", err instanceof Error ? err.message : err);
  }

  const local = readLocalStore();
  return Array.isArray(local.discounts) ? local.discounts : [];
}

export async function saveDiscount(coupon: DiscountCoupon): Promise<DiscountCoupon> {
  const discounts = await getAllDiscounts();
  const cleanCode = coupon.code.trim().toUpperCase();
  const existingIdx = discounts.findIndex((d) => d.id === coupon.id || d.code.toUpperCase() === cleanCode);
  let updated: DiscountCoupon[];

  const cleanCoupon: DiscountCoupon = {
    ...coupon,
    code: cleanCode,
  };

  if (existingIdx >= 0) {
    updated = [...discounts];
    updated[existingIdx] = { ...updated[existingIdx], ...cleanCoupon };
  } else {
    updated = [cleanCoupon, ...discounts];
  }

  const local = readLocalStore();
  local.discounts = updated;
  writeLocalStore(local);

  try {
    await redis.set(REDIS_KEYS.DISCOUNTS, updated);
  } catch (err) {
    console.warn("Upstash Redis saveDiscount failed:", err instanceof Error ? err.message : err);
  }

  return cleanCoupon;
}

export async function incrementDiscountUsage(code: string): Promise<void> {
  const cleanCode = code.trim().toUpperCase();
  const discounts = await getAllDiscounts();
  const target = discounts.find((d) => d.code.toUpperCase() === cleanCode);
  if (!target) return;
  await saveDiscount({
    ...target,
    usageCount: (target.usageCount || 0) + 1,
  });
}

export async function deleteDiscount(id: string): Promise<boolean> {
  const discounts = await getAllDiscounts();
  const updated = discounts.filter((d) => d.id !== id);

  const local = readLocalStore();
  local.discounts = updated;
  writeLocalStore(local);

  try {
    await redis.set(REDIS_KEYS.DISCOUNTS, updated);
  } catch {}
  return true;
}

export async function validateDiscount(code: string, basePriceOverride?: number): Promise<{
  valid: boolean;
  discount?: DiscountCoupon;
  discountPercent?: number;
  discountAmount?: number;
  finalPrice?: number;
  reason?: string;
}> {
  if (!code) return { valid: false, reason: "Kode kupon wajib diisi." };
  const cleanCode = code.trim().toUpperCase();
  const discounts = await getAllDiscounts();
  const coupon = discounts.find((d) => d.code === cleanCode);

  if (!coupon) {
    return { valid: false, reason: "Kode diskon tidak ditemukan." };
  }

  if (!coupon.active) {
    return { valid: false, reason: "Kupon diskon sedang dinonaktifkan." };
  }

  const today = new Date().toISOString().slice(0, 10);
  if (coupon.startDate && today < coupon.startDate) {
    return { valid: false, reason: `Kupon baru berlaku mulai tanggal ${coupon.startDate}.` };
  }
  if (coupon.endDate && today > coupon.endDate) {
    return { valid: false, reason: `Kupon telah kedaluwarsa pada tanggal ${coupon.endDate}.` };
  }
  if (coupon.maxUsage && coupon.usageCount >= coupon.maxUsage) {
    return { valid: false, reason: "Kuota pemakaian kupon diskon ini telah habis." };
  }

  let basePrice = basePriceOverride;
  if (!basePrice) {
    const fallbackPrice = getSumopodConfig().defaultPrice;
    try {
      const remoteCms = await redis.get<{ pricing?: { salePrice?: number } }>(REDIS_KEYS.CMS_DATA);
      basePrice = remoteCms?.pricing?.salePrice || fallbackPrice;
    } catch {
      basePrice = fallbackPrice;
    }
  }

  const discountAmount = Math.round((basePrice * coupon.discountPercent) / 100);
  const finalPrice = Math.max(0, basePrice - discountAmount);

  return {
    valid: true,
    discount: coupon,
    discountPercent: coupon.discountPercent,
    discountAmount,
    finalPrice,
  };
}

// ============================================================================
// 10. SUMOPOD PAYMENT INVOICE & TRANSACTIONS
// ============================================================================
export async function savePayment(payment: PaymentRecord): Promise<PaymentRecord> {
  const local = readLocalStore();
  const payments = local.payments || {};
  payments[payment.orderId] = payment;
  local.payments = payments;
  writeLocalStore(local);

  try {
    await redis.set(REDIS_KEYS.PAYMENTS(payment.orderId), payment);
    try {
      const existingIndex = await redis.get<string[]>(REDIS_KEYS.PAYMENT_INDEX);
      const currentIds = Array.isArray(existingIndex) ? existingIndex : [];
      const nextIndex = [
        payment.orderId,
        ...currentIds.filter((id) => typeof id === "string" && id !== payment.orderId),
      ].slice(0, 300);
      await redis.set(REDIS_KEYS.PAYMENT_INDEX, nextIndex);
    } catch (indexErr) {
      console.warn(
        "Upstash Redis savePayment index update warning:",
        indexErr instanceof Error ? indexErr.message : indexErr
      );
    }
  } catch (err) {
    console.warn("Upstash Redis savePayment failed:", err instanceof Error ? err.message : err);
  }

  return payment;
}

export async function getPayment(orderId: string): Promise<PaymentRecord | null> {
  try {
    const remote = await redis.get<PaymentRecord>(REDIS_KEYS.PAYMENTS(orderId));
    if (remote && remote.orderId) return remote;
  } catch {}

  const local = readLocalStore();
  const payments = local.payments || {};
  return payments[orderId] || null;
}

export async function getAllPayments(): Promise<PaymentRecord[]> {
  const byOrderId = new Map<string, PaymentRecord>();

  const local = readLocalStore();
  if (local.payments) {
    for (const record of Object.values(local.payments)) {
      if (record && record.orderId) {
        byOrderId.set(record.orderId, record);
      }
    }
  }

  if (isRedisConfigured()) {
    const keySet = new Set<string>();

    try {
      const indexedIds = await redis.get<string[]>(REDIS_KEYS.PAYMENT_INDEX);
      if (Array.isArray(indexedIds)) {
        for (const orderId of indexedIds) {
          if (typeof orderId === "string" && orderId.trim()) {
            keySet.add(REDIS_KEYS.PAYMENTS(orderId.trim()));
          }
        }
      }
    } catch (err) {
      console.warn(
        "Upstash Redis getAllPayments index read failed:",
        err instanceof Error ? err.message : err
      );
    }

    try {
      const discoveredKeys = await redis.keys("dentsweb:payments:DWM-*");
      if (Array.isArray(discoveredKeys)) {
        for (const key of discoveredKeys.slice(0, 200)) {
          if (typeof key === "string" && key !== REDIS_KEYS.PAYMENT_INDEX) {
            keySet.add(key);
          }
        }
      }
    } catch (err) {
      console.warn(
        "Upstash Redis getAllPayments keys scan failed:",
        err instanceof Error ? err.message : err
      );
    }

    const keys = Array.from(keySet);
    if (keys.length > 0) {
      const CHUNK_SIZE = 100;
      for (let i = 0; i < keys.length; i += CHUNK_SIZE) {
        const chunk = keys.slice(i, i + CHUNK_SIZE);
        try {
          const records = await redis.mget<(PaymentRecord | null)[]>(...chunk);
          if (Array.isArray(records)) {
            for (const record of records) {
              if (record && record.orderId) {
                byOrderId.set(record.orderId, record);
              }
            }
          }
        } catch (err) {
          console.warn(
            "Upstash Redis getAllPayments mget failed:",
            err instanceof Error ? err.message : err
          );
        }
      }
    }
  }

  return Array.from(byOrderId.values()).sort((a, b) => {
    const timeA = Date.parse(a.createdAt || "") || 0;
    const timeB = Date.parse(b.createdAt || "") || 0;
    if (timeB !== timeA) return timeB - timeA;
    return (b.createdAt || "").localeCompare(a.createdAt || "");
  });
}

export async function deletePayment(orderId: string): Promise<boolean> {
  const cleanOrderId = orderId.trim();
  const local = readLocalStore();
  if (local.payments && Object.prototype.hasOwnProperty.call(local.payments, cleanOrderId)) {
    delete local.payments[cleanOrderId];
    writeLocalStore(local);
  }

  try {
    await redis.del(REDIS_KEYS.PAYMENTS(cleanOrderId));
    const existingIndex = await redis.get<string[]>(REDIS_KEYS.PAYMENT_INDEX);
    if (Array.isArray(existingIndex)) {
      const nextIndex = existingIndex.filter(
        (id) => typeof id === "string" && id.trim() !== cleanOrderId
      );
      await redis.set(REDIS_KEYS.PAYMENT_INDEX, nextIndex);
    }
  } catch (err) {
    console.warn(
      "Upstash Redis deletePayment warning:",
      err instanceof Error ? err.message : err
    );
  }

  return true;
}

// ============================================================================
// 11. ONLINE LEARNERS (REALTIME PRESENCE — NO HARDCODED MOCK DATA)
// ============================================================================
const ONLINE_TTL_MS = 30 * 60 * 1000; // 30 minutes
const SYNTHETIC_TEST_EMAIL_REGEX = /@([^@]+\.)?(example\.com|test\.com|invalid|localhost)$/i;

export async function getOnlineLearners(): Promise<OnlineLearner[]> {
  const cutoff = Date.now() - ONLINE_TTL_MS;
  try {
    const remote = await redis.get<OnlineLearner[]>(REDIS_KEYS.ONLINE_LEARNERS);
    if (remote && Array.isArray(remote)) {
      return remote.filter((l) => !l.lastSeenAt || l.lastSeenAt >= cutoff);
    }
  } catch {}

  const local = readLocalStore();
  const learners = local.onlineLearners || [];
  return learners.filter((l) => !l.lastSeenAt || l.lastSeenAt >= cutoff);
}

export async function recordOnlineLearner(entry: {
  email: string;
  name: string;
  roleLabel: string;
  currentActivity: string;
  status?: "active" | "rendering" | "idle";
}): Promise<void> {
  const cleanEmail = entry.email.toLowerCase().trim();
  if (!cleanEmail || SYNTHETIC_TEST_EMAIL_REGEX.test(cleanEmail)) {
    return;
  }
  const learners = await getOnlineLearners();
  const now = Date.now();
  const existingIdx = learners.findIndex((l) => l.email === cleanEmail || l.id === `learner-${cleanEmail}`);

  const hash = Array.from(cleanEmail).reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const record: OnlineLearner = {
    id: `learner-${cleanEmail}`,
    email: cleanEmail,
    name: entry.name || cleanEmail.split("@")[0],
    avatarSeed: hash % 6,
    role: entry.roleLabel,
    currentActivity: entry.currentActivity,
    deskId: existingIdx >= 0 ? learners[existingIdx].deskId : learners.length + 1,
    status: entry.status || "active",
    joinedAt: "Aktif barusan",
    lastSeenAt: now,
  };

  const updated =
    existingIdx >= 0
      ? learners.map((l, i) => (i === existingIdx ? record : l))
      : [record, ...learners].slice(0, 24);

  const local = readLocalStore();
  local.onlineLearners = updated;
  writeLocalStore(local);

  try {
    await redis.set(REDIS_KEYS.ONLINE_LEARNERS, updated);
  } catch {}
}

// ============================================================================
// 12. PASSWORD RESET REQUESTS (FOR SUPERADMIN REVIEW)
// ============================================================================
export async function recordPasswordResetRequest(email: string): Promise<PasswordResetRequest> {
  const cleanEmail = email.toLowerCase().trim();
  let requests: PasswordResetRequest[] = [];
  try {
    const remote = await redis.get<PasswordResetRequest[]>(REDIS_KEYS.PASSWORD_RESETS);
    if (remote && Array.isArray(remote)) requests = remote;
  } catch {
    requests = readLocalStore().passwordResets || [];
  }

  const reqItem: PasswordResetRequest = {
    id: `reset-${Date.now()}`,
    email: cleanEmail,
    requestedAt: new Date().toISOString(),
    status: "pending",
  };

  const updated = [reqItem, ...requests.filter((r) => r.email !== cleanEmail || r.status !== "pending")].slice(0, 100);
  const local = readLocalStore();
  local.passwordResets = updated;
  writeLocalStore(local);

  try {
    await redis.set(REDIS_KEYS.PASSWORD_RESETS, updated);
  } catch {}

  return reqItem;
}

export async function createPasswordResetToken(
  email: string,
  ttlMinutes = 30
): Promise<{ rawToken: string; expiresAt: number }> {
  const cleanEmail = email.toLowerCase().trim();
  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
  const expiresAt = Date.now() + ttlMinutes * 60 * 1000;
  const payload = { email: cleanEmail, expiresAt };

  const local = readLocalStore();
  local.resetTokens = local.resetTokens || {};
  local.resetTokens[tokenHash] = payload;
  writeLocalStore(local);

  try {
    await redis.set(REDIS_KEYS.PASSWORD_RESET_TOKEN(tokenHash), payload, {
      ex: ttlMinutes * 60,
    });
  } catch (err) {
    console.warn("Upstash Redis createPasswordResetToken fallback:", err instanceof Error ? err.message : err);
  }

  return { rawToken, expiresAt };
}

export async function consumePasswordResetToken(rawToken: string): Promise<string | null> {
  if (!rawToken || rawToken.length < 32) return null;
  const tokenHash = crypto.createHash("sha256").update(rawToken.trim()).digest("hex");
  const now = Date.now();

  let record: { email: string; expiresAt: number } | null = null;
  try {
    const remote = await redis.get<{ email: string; expiresAt: number }>(
      REDIS_KEYS.PASSWORD_RESET_TOKEN(tokenHash)
    );
    if (remote && remote.email) {
      record = remote;
      await redis.del(REDIS_KEYS.PASSWORD_RESET_TOKEN(tokenHash));
    }
  } catch {}

  const local = readLocalStore();
  if (!record && local.resetTokens && local.resetTokens[tokenHash]) {
    record = local.resetTokens[tokenHash];
  }
  if (local.resetTokens && local.resetTokens[tokenHash]) {
    delete local.resetTokens[tokenHash];
    writeLocalStore(local);
  }

  if (!record || !record.email || record.expiresAt < now) {
    return null;
  }

  return record.email.toLowerCase().trim();
}

// ============================================================================
// 13. CERTIFICATES (ISSUANCE & PUBLIC VERIFICATION)
// ============================================================================
const CERTIFICATE_CODE_REGEX = /^[A-Z0-9-]{6,40}$/;

export async function getCertificateByCode(code: string): Promise<CertificateRecord | null> {
  const cleanCode = code.toUpperCase().trim();
  if (!CERTIFICATE_CODE_REGEX.test(cleanCode)) {
    return null;
  }

  try {
    const remote = await redis.get<CertificateRecord>(REDIS_KEYS.CERTIFICATE(cleanCode));
    if (remote && remote.code) {
      return remote;
    }
  } catch (err) {
    console.warn("Upstash Redis getCertificateByCode fallback:", err instanceof Error ? err.message : err);
  }

  const local = readLocalStore();
  return local.certificates?.[cleanCode] || null;
}

export async function getCertificateByEmail(email: string): Promise<CertificateRecord | null> {
  const cleanEmail = email.toLowerCase().trim();
  if (!cleanEmail) return null;

  try {
    const remoteCode = await redis.get<string>(REDIS_KEYS.CERTIFICATE_BY_EMAIL(cleanEmail));
    if (typeof remoteCode === "string" && remoteCode.trim()) {
      const cert = await getCertificateByCode(remoteCode);
      if (cert) return cert;
    }
  } catch (err) {
    console.warn("Upstash Redis getCertificateByEmail fallback:", err instanceof Error ? err.message : err);
  }

  const local = readLocalStore();
  const localCode = local.certificatesByEmail?.[cleanEmail];
  if (localCode) {
    return getCertificateByCode(localCode);
  }
  return null;
}

async function persistCertificate(certificate: CertificateRecord): Promise<void> {
  const cleanEmail = certificate.email.toLowerCase().trim();
  const cleanCode = certificate.code.toUpperCase().trim();

  const local = readLocalStore();
  local.certificates = local.certificates || {};
  local.certificatesByEmail = local.certificatesByEmail || {};
  local.certificates[cleanCode] = certificate;
  local.certificatesByEmail[cleanEmail] = cleanCode;
  writeLocalStore(local);

  try {
    await Promise.all([
      redis.set(REDIS_KEYS.CERTIFICATE(cleanCode), certificate),
      redis.set(REDIS_KEYS.CERTIFICATE_BY_EMAIL(cleanEmail), cleanCode),
    ]);
    try {
      const existingIndex = await redis.get<string[]>(REDIS_KEYS.CERTIFICATE_INDEX);
      const currentCodes = Array.isArray(existingIndex) ? existingIndex : [];
      const nextIndex = [
        cleanCode,
        ...currentCodes
          .filter((c) => typeof c === "string" && c.trim().toUpperCase() !== cleanCode)
          .map((c) => c.trim().toUpperCase()),
      ].slice(0, 500);
      await redis.set(REDIS_KEYS.CERTIFICATE_INDEX, nextIndex);
    } catch (indexErr) {
      console.warn(
        "Upstash Redis persistCertificate index update warning:",
        indexErr instanceof Error ? indexErr.message : indexErr
      );
    }
  } catch (err) {
    console.warn("Upstash Redis persistCertificate fallback:", err instanceof Error ? err.message : err);
  }
}

export async function issueOrGetCertificate(
  email: string,
  options?: { forceOverride?: boolean }
): Promise<
  | { ok: true; certificate: CertificateRecord; completed: number; total: number }
  | { ok: false; reason: string; completed: number; total: number }
> {
  const cleanEmail = email.toLowerCase().trim();
  const rawCurriculum = await getCurriculum();
  const curriculum = rawCurriculum.length > 0 ? rawCurriculum : lmsModules;
  const allLessonIds = curriculum.flatMap((m) => m.lessons.map((l) => l.id));
  const allLessonSet = new Set(allLessonIds);
  const total = allLessonIds.length;

  const progress = await getMemberProgress(cleanEmail);
  const completed = Array.from(new Set(progress.completedLessons)).filter((id) =>
    allLessonSet.has(id)
  ).length;

  if (!options?.forceOverride && (total === 0 || completed < total)) {
    return {
      ok: false,
      reason: `Selesaikan seluruh ${total} materi kelas (saat ini ${completed}/${total}) untuk menerbitkan sertifikat resmi.`,
      completed,
      total,
    };
  }

  const [profile, user] = await Promise.all([
    getMemberProfile(cleanEmail),
    findUserByEmail(cleanEmail),
  ]);
  const recipientName = profile.name?.trim() || user?.name?.trim() || cleanEmail.split("@")[0];

  const existing = await getCertificateByEmail(cleanEmail);
  if (existing && existing.status === "valid") {
    if (existing.recipientName !== recipientName) {
      const refreshed: CertificateRecord = {
        ...existing,
        recipientName,
      };
      await persistCertificate(refreshed);
      return { ok: true, certificate: refreshed, completed, total };
    }
    return { ok: true, certificate: existing, completed, total };
  }

  const code = `DWM-CERT-${new Date().getFullYear()}-${crypto
    .randomBytes(4)
    .toString("hex")
    .toUpperCase()}`;

  const certificate: CertificateRecord = {
    code,
    email: cleanEmail,
    recipientName,
    courseTitle: "DentsWeb Motion All-Access: AI Motion Graphics & Visual Storytelling Mastery",
    totalLessons: total,
    completedLessons: completed,
    issuedAt: new Date().toISOString(),
    memberId: profile.memberId,
    status: "valid",
  };

  await persistCertificate(certificate);
  return { ok: true, certificate, completed, total };
}

export async function getAllCertificates(): Promise<CertificateRecord[]> {
  const byCode = new Map<string, CertificateRecord>();

  const local = readLocalStore();
  if (local.certificates) {
    for (const record of Object.values(local.certificates)) {
      if (record && record.code) {
        byCode.set(record.code.toUpperCase().trim(), record);
      }
    }
  }

  if (isRedisConfigured()) {
    const keySet = new Set<string>();

    try {
      const indexedCodes = await redis.get<string[]>(REDIS_KEYS.CERTIFICATE_INDEX);
      if (Array.isArray(indexedCodes)) {
        for (const code of indexedCodes) {
          if (typeof code === "string" && code.trim()) {
            keySet.add(REDIS_KEYS.CERTIFICATE(code.trim()));
          }
        }
      }
    } catch (err) {
      console.warn(
        "Upstash Redis getAllCertificates index read failed:",
        err instanceof Error ? err.message : err
      );
    }

    try {
      const discoveredKeys = await redis.keys("dentsweb:certificate:DWM-CERT-*");
      if (Array.isArray(discoveredKeys)) {
        for (const key of discoveredKeys.slice(0, 500)) {
          if (
            typeof key === "string" &&
            key !== REDIS_KEYS.CERTIFICATE_INDEX &&
            !key.startsWith("dentsweb:certificate:email:")
          ) {
            keySet.add(key);
          }
        }
      }
    } catch (err) {
      console.warn(
        "Upstash Redis getAllCertificates keys scan failed:",
        err instanceof Error ? err.message : err
      );
    }

    const keys = Array.from(keySet);
    if (keys.length > 0) {
      const CHUNK_SIZE = 100;
      for (let i = 0; i < keys.length; i += CHUNK_SIZE) {
        const chunk = keys.slice(i, i + CHUNK_SIZE);
        try {
          const records = await redis.mget<(CertificateRecord | null)[]>(...chunk);
          if (Array.isArray(records)) {
            for (const record of records) {
              if (record && record.code) {
                byCode.set(record.code.toUpperCase().trim(), record);
              }
            }
          }
        } catch (err) {
          console.warn(
            "Upstash Redis getAllCertificates mget failed:",
            err instanceof Error ? err.message : err
          );
        }
      }
    }
  }

  return Array.from(byCode.values()).sort((a, b) => {
    const timeA = Date.parse(a.issuedAt || "") || 0;
    const timeB = Date.parse(b.issuedAt || "") || 0;
    if (timeB !== timeA) return timeB - timeA;
    return (b.issuedAt || "").localeCompare(a.issuedAt || "");
  });
}

export async function updateCertificateStatus(
  code: string,
  status: "valid" | "revoked"
): Promise<CertificateRecord | null> {
  const existing = await getCertificateByCode(code);
  if (!existing) return null;

  const updated: CertificateRecord = {
    ...existing,
    status,
  };
  await persistCertificate(updated);
  return updated;
}

// ============================================================================
// 14. MAGIC LINK AUTH TOKENS (15-MIN SINGLE-USE)
// ============================================================================
const MAGIC_LINK_TTL_SECONDS = 900;

export async function createMagicLinkToken(email: string): Promise<string> {
  const cleanEmail = email.toLowerCase().trim();
  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
  const expiresAt = Date.now() + MAGIC_LINK_TTL_SECONDS * 1000;
  const payload = { email: cleanEmail, expiresAt };

  const local = readLocalStore();
  local.magicTokens = local.magicTokens || {};
  local.magicTokens[tokenHash] = payload;
  writeLocalStore(local);

  try {
    await redis.set(REDIS_KEYS.MAGIC_LINK_TOKEN(tokenHash), payload, {
      ex: MAGIC_LINK_TTL_SECONDS,
    });
  } catch (err) {
    console.warn("Upstash Redis createMagicLinkToken fallback:", err instanceof Error ? err.message : err);
  }

  return rawToken;
}

export async function consumeMagicLinkToken(rawToken: string): Promise<string | null> {
  if (!rawToken || rawToken.trim().length < 32) return null;
  const tokenHash = crypto.createHash("sha256").update(rawToken.trim()).digest("hex");
  const now = Date.now();

  let record: { email: string; expiresAt: number } | null = null;
  try {
    const remote = await redis.get<{ email: string; expiresAt: number }>(
      REDIS_KEYS.MAGIC_LINK_TOKEN(tokenHash)
    );
    if (remote && remote.email) {
      record = remote;
      await redis.del(REDIS_KEYS.MAGIC_LINK_TOKEN(tokenHash));
    }
  } catch {}

  const local = readLocalStore();
  if (!record && local.magicTokens && local.magicTokens[tokenHash]) {
    record = local.magicTokens[tokenHash];
  }
  if (local.magicTokens && local.magicTokens[tokenHash]) {
    delete local.magicTokens[tokenHash];
    writeLocalStore(local);
  }

  if (!record || !record.email || record.expiresAt < now) {
    return null;
  }

  return record.email.toLowerCase().trim();
}

// ============================================================================
// 15. COMMUNITY SHOWCASE
// ============================================================================
export async function getAllShowcases(): Promise<ShowcaseItem[]> {
  try {
    const remote = await redis.get<ShowcaseItem[]>(REDIS_KEYS.SHOWCASE);
    if (remote && Array.isArray(remote)) {
      return remote;
    }
  } catch (err) {
    console.warn("Upstash Redis getAllShowcases fallback:", err instanceof Error ? err.message : err);
  }
  const local = readLocalStore();
  return Array.isArray(local.showcases) ? local.showcases : [];
}

export async function saveShowcases(items: ShowcaseItem[]): Promise<boolean> {
  const local = readLocalStore();
  local.showcases = items;
  writeLocalStore(local);

  try {
    await redis.set(REDIS_KEYS.SHOWCASE, items);
  } catch (err) {
    console.warn("Upstash Redis saveShowcases failed:", err instanceof Error ? err.message : err);
  }
  return true;
}

// ============================================================================
// 16. LESSON Q&A
// ============================================================================
export async function getAllLessonQa(): Promise<LessonQaItem[]> {
  try {
    const remote = await redis.get<LessonQaItem[]>(REDIS_KEYS.LESSON_QA);
    if (remote && Array.isArray(remote)) {
      return remote;
    }
  } catch (err) {
    console.warn("Upstash Redis getAllLessonQa fallback:", err instanceof Error ? err.message : err);
  }
  const local = readLocalStore();
  return Array.isArray(local.lessonQa) ? local.lessonQa : [];
}

export async function saveLessonQa(items: LessonQaItem[]): Promise<boolean> {
  const local = readLocalStore();
  local.lessonQa = items;
  writeLocalStore(local);

  try {
    await redis.set(REDIS_KEYS.LESSON_QA, items);
  } catch (err) {
    console.warn("Upstash Redis saveLessonQa failed:", err instanceof Error ? err.message : err);
  }
  return true;
}

// ============================================================================
// 17. SUPERADMIN AUDIT LOGS
// ============================================================================
export async function getAuditLogs(limit = 50): Promise<AuditLogEntry[]> {
  const safeLimit = Math.max(1, Math.min(150, Math.floor(limit) || 50));
  try {
    const remote = await redis.get<AuditLogEntry[]>(REDIS_KEYS.AUDIT_LOGS);
    if (remote && Array.isArray(remote)) {
      return remote.slice(0, safeLimit);
    }
  } catch (err) {
    console.warn("Upstash Redis getAuditLogs fallback:", err instanceof Error ? err.message : err);
  }
  const local = readLocalStore();
  return Array.isArray(local.auditLogs) ? local.auditLogs.slice(0, safeLimit) : [];
}

export async function appendAuditLog(
  entry: Omit<AuditLogEntry, "id" | "createdAt">
): Promise<void> {
  try {
    const existing = await getAuditLogs(150);
    const nextEntry: AuditLogEntry = {
      id: `audit-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`,
      actorEmail: (entry.actorEmail || "system").toLowerCase().trim(),
      action: entry.action,
      target: entry.target,
      detail: entry.detail,
      createdAt: new Date().toISOString(),
    };
    const updated = [nextEntry, ...existing].slice(0, 150);

    const local = readLocalStore();
    local.auditLogs = updated;
    writeLocalStore(local);

    try {
      await redis.set(REDIS_KEYS.AUDIT_LOGS, updated);
    } catch (err) {
      console.warn("Upstash Redis appendAuditLog warning:", err instanceof Error ? err.message : err);
    }
  } catch (err) {
    console.warn("appendAuditLog failed:", err instanceof Error ? err.message : err);
  }
}
