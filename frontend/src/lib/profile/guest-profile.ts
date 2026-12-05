import type { UserProfile } from "@/lib/contracts";

export interface ProfileIdentity {
  id?: string;
  name?: string | null;
  email?: string | null;
  image?: string | null;
}

function usernameFrom(name: string, email: string): string {
  const base = email ? email.split("@")[0] : name;
  return (
    base
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 40) || "learner"
  );
}

/**
 * A genuinely fresh profile for a real signed-in user — zero progress, zero
 * streak, no badges, no fabricated quiz scores. Identity fields come from the
 * authenticated session, never from demo data.
 */
export function freshUserProfile(identity: ProfileIdentity = {}): UserProfile {
  const email = identity.email?.trim() ?? "";
  const name =
    identity.name?.trim() || (email ? email.split("@")[0] : "Learner");

  return {
    id: identity.id ?? "",
    name,
    username: usernameFrom(name, email),
    email,
    avatarUrl: identity.image ?? "",
    streakDays: 0,
    completedModuleIds: [],
    unlockedModuleIds: [],
    currentModuleId: "",
    quizScores: {},
    weeklyActivity: {},
    badges: [],
  };
}

/**
 * Zeroed profile for GUESTS (approved Phase 5 decision D1).
 *
 * Public pages (track overview / trail) render real DB content but must show
 * REAL zero progress for unauthenticated visitors — never a mock user's
 * progress and never a fabricated identity. The learning trail force-unlocks
 * the first module on its own; nothing else is granted here.
 */
export function zeroedUserProfile(): UserProfile {
  return {
    ...freshUserProfile({ name: "Guest" }),
    username: "guest",
    email: "",
  };
}
