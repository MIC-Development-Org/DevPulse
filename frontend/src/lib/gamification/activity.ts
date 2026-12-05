import type { UserProfile } from "@/lib/contracts";

/**
 * Real study-activity tracking (replaces the fabricated demo streak/heatmap).
 *
 * Activity is recorded ONLY for authenticated users, keyed by their session
 * user id. Each calendar day stores the set of distinct learning actions the
 * user actually performed, so:
 *   - the streak counts consecutive days with real activity,
 *   - the 16-week heatmap reflects those real days (0–4 distinct actions),
 *   - daily missions are derived from what the user did today, never
 *     pre-ticked placeholders.
 *
 * Storage is local-only (matching the mock adapter's local persistence). In
 * live/hybrid mode the server profile remains authoritative and this module
 * only ever enriches the session-scoped client view.
 */

export const ACTIVITY_EVENT = "devpulse:activity";

export type LearningAction = "visit" | "read" | "quiz" | "git";

export interface ActivitySnapshot {
  /** YYYY-MM-DD (local) -> distinct actions performed that day (0–4). */
  readonly days: Record<string, number>;
  /** Consecutive active days ending today or yesterday. */
  readonly streakDays: number;
  /** Actions recorded for today, de-duplicated. */
  readonly todayActions: LearningAction[];
  readonly todaySessions: number;
  readonly totalSessions: number;
}

interface StoredActivity {
  version: 1;
  days: Record<string, LearningAction[]>;
}

const STORAGE_PREFIX = "devpulse_activity_v1:";
const RETENTION_DAYS = 140; // covers the 16-week heatmap with a buffer

const EMPTY_SNAPSHOT: ActivitySnapshot = {
  days: {},
  streakDays: 0,
  todayActions: [],
  todaySessions: 0,
  totalSessions: 0,
};

/** Local-time date key (never UTC — streaks must follow the user's day). */
export function localDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function storageKey(userId: string): string {
  return `${STORAGE_PREFIX}${userId}`;
}

function readStore(userId: string): StoredActivity {
  if (!userId || typeof window === "undefined") {
    return { version: 1, days: {} };
  }
  try {
    const raw = window.localStorage.getItem(storageKey(userId));
    if (!raw) return { version: 1, days: {} };
    const parsed = JSON.parse(raw) as Partial<StoredActivity>;
    if (!parsed || parsed.version !== 1 || !parsed.days) {
      return { version: 1, days: {} };
    }
    return {
      version: 1,
      days: Object.fromEntries(
        Object.entries(parsed.days).map(([date, actions]) => [
          date,
          Array.isArray(actions)
            ? actions.filter((action): action is LearningAction =>
                ["visit", "read", "quiz", "git"].includes(action)
              )
            : [],
        ])
      ),
    };
  } catch {
    return { version: 1, days: {} };
  }
}

function writeStore(userId: string, store: StoredActivity): void {
  if (!userId || typeof window === "undefined") return;
  try {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - RETENTION_DAYS);
    const cutoffKey = localDateKey(cutoff);

    const pruned: Record<string, LearningAction[]> = {};
    for (const [date, actions] of Object.entries(store.days)) {
      if (date >= cutoffKey && actions.length > 0) pruned[date] = actions;
    }

    window.localStorage.setItem(
      storageKey(userId),
      JSON.stringify({ version: 1, days: pruned } satisfies StoredActivity)
    );
  } catch {
    // localStorage unavailable — activity is best-effort.
  }
}

/**
 * Consecutive active days. A day counts when it has at least one recorded
 * action. If today has no activity yet, yesterday still anchors a live streak
 * (the day is not over), which is the standard streak behaviour.
 */
export function computeStreakDays(
  days: Record<string, number>,
  now: Date = new Date()
): number {
  const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  if (!(days[localDateKey(cursor)] > 0)) {
    cursor.setDate(cursor.getDate() - 1);
  }

  let streak = 0;
  while ((days[localDateKey(cursor)] ?? 0) > 0) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

function snapshotFrom(store: StoredActivity): ActivitySnapshot {
  const days: Record<string, number> = {};
  for (const [date, actions] of Object.entries(store.days)) {
    const count = new Set(actions).size;
    if (count > 0) days[date] = count;
  }

  const today = store.days[localDateKey()] ?? [];
  return {
    days,
    streakDays: computeStreakDays(days),
    todayActions: [...new Set(today)],
    todaySessions: new Set(today).size,
    totalSessions: Object.values(days).reduce((sum, count) => sum + count, 0),
  };
}

/** Read the current activity snapshot without mutating anything. */
export function readActivity(userId: string): ActivitySnapshot {
  if (!userId) return EMPTY_SNAPSHOT;
  return snapshotFrom(readStore(userId));
}

/**
 * Record one real learning action for today. Actions are de-duplicated per
 * day (opening the same module twice still counts as one active day).
 * Returns the post-write snapshot and notifies mounted HUD components.
 */
export function recordLearningAction(
  userId: string,
  action: LearningAction
): ActivitySnapshot {
  if (!userId || typeof window === "undefined") return EMPTY_SNAPSHOT;

  const store = readStore(userId);
  const today = localDateKey();
  const actions = new Set(store.days[today] ?? []);
  actions.add(action);
  store.days[today] = [...actions];
  writeStore(userId, store);

  const snapshot = snapshotFrom(store);
  window.dispatchEvent(
    new CustomEvent<ActivitySnapshot>(ACTIVITY_EVENT, { detail: snapshot })
  );
  return snapshot;
}

/** Clear all recorded activity for a user (used by "Reset Progress"). */
export function clearActivity(userId: string): void {
  if (!userId || typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(storageKey(userId));
  } catch {
    // localStorage unavailable
  }
  window.dispatchEvent(
    new CustomEvent<ActivitySnapshot>(ACTIVITY_EVENT, { detail: EMPTY_SNAPSHOT })
  );
}

/**
 * Replace the profile's streak/heatmap with the real recorded activity.
 * Profiles without a real user id (guests / SSR shells) are left untouched.
 */
export function mergeActivityIntoProfile(profile: UserProfile): UserProfile {
  if (!profile.id) return profile;
  const snapshot = readActivity(profile.id);
  return {
    ...profile,
    streakDays: snapshot.streakDays,
    weeklyActivity: snapshot.days,
  };
}
