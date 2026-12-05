import type {
  Track,
  ModuleDetail,
  QuizQuestion,
  QuizSubmission,
  QuizResult,
  CertificateResource,
  UserProfile,
  TopicBreakdown,
  MissedTopic,
  PublicQuizQuestion,
  ModuleProgressEntry,
  ProgressOverview,
  QuizAttemptHistory,
} from "../contracts";
import { TRACKS, CERTIFICATES, QUIZ_CONFIG } from "../data/mock-data";
import { BADGES, QUIZ_BANKS } from "@devpulse/curriculum";
import type { ApiClient, SessionIdentity } from "./api-client";
import { ApiError } from "./errors";
import { freshUserProfile } from "../profile/guest-profile";
import {
  clearActivity,
  mergeActivityIntoProfile,
  recordLearningAction,
} from "../gamification/activity";

/**
 * In-browser mock adapter with LocalStorage persistence.
 *
 * Phase 5 identity rules (parity with the live BFF):
 *  - profile/progress/reset require a real signed-in session and throw 401
 *    for guests — the mock NEVER serves a shared demo identity;
 *  - progress is stored per user id, so two accounts on the same browser
 *    can never see each other's data;
 *  - a brand-new account starts at zero (no completed modules, no streak,
 *    no badges, no quiz scores);
 *  - streak/heatmap are composed from real recorded activity, not demo data.
 *
 * Grading remains a mock-only simulation (excluded from production hybrid
 * builds by build-time dead-code elimination in adapter.ts).
 */
export class MockApiClient implements ApiClient {
  private profileKey(userId: string): string {
    return `devpulse_user_profile_v2:${userId}`;
  }

  private requireIdentity(identity?: SessionIdentity | null): SessionIdentity {
    if (!identity?.id) {
      throw new ApiError("You need to sign in first.", {
        code: "unauthorized",
        status: 401,
      });
    }
    return identity;
  }

  /** Fresh zero-progress profile with the first module unlocked. */
  private buildFreshProfile(identity: SessionIdentity): UserProfile {
    const base = freshUserProfile(identity);
    const firstModule = TRACKS[0]?.modules[0];
    return {
      ...base,
      currentModuleId: firstModule?.id ?? "",
      unlockedModuleIds: firstModule ? [firstModule.id] : [],
      // Same editorial catalog as the live backend composer; every badge ships
      // locked until its rule is genuinely met.
      badges: BADGES.map((badge) => ({ ...badge })),
    };
  }

  /**
   * Mechanics shared with the backend composer: Genesis Commit unlocks when
   * the learner completes their first module. No other badge is unlocked here
   * (the backend also leaves them null until their rules ship), so the UI
   * never shows a fabricated achievement date.
   */
  private withDerivedBadges(profile: UserProfile): UserProfile {
    if (profile.completedModuleIds.length === 0) return profile;
    return {
      ...profile,
      badges: profile.badges.map((badge) =>
        badge.id === "badge-genesis" && !badge.unlockedAt
          ? { ...badge, unlockedAt: new Date().toISOString() }
          : badge
      ),
    };
  }

  private getStoredUser(identity: SessionIdentity): UserProfile {
    const fresh = this.buildFreshProfile(identity);
    if (typeof window === "undefined") return fresh;

    try {
      const raw = window.localStorage.getItem(this.profileKey(identity.id));
      if (!raw) return fresh;

      const parsed = JSON.parse(raw) as Partial<UserProfile>;
      const stored: UserProfile = {
        ...fresh,
        ...parsed,
        // Identity always mirrors the authenticated session, never stale
        // local data from another account.
        id: identity.id,
        name: identity.name?.trim() || parsed.name || fresh.name,
        email: identity.email?.trim() || parsed.email || fresh.email,
        avatarUrl: identity.image || parsed.avatarUrl || "",
        currentModuleId: parsed.currentModuleId || fresh.currentModuleId,
        unlockedModuleIds: Array.isArray(parsed.unlockedModuleIds)
          ? parsed.unlockedModuleIds
          : fresh.unlockedModuleIds,
        completedModuleIds: Array.isArray(parsed.completedModuleIds)
          ? parsed.completedModuleIds
          : [],
        quizScores:
          parsed.quizScores && typeof parsed.quizScores === "object"
            ? parsed.quizScores
            : {},
        weeklyActivity: {},
        badges:
          Array.isArray(parsed.badges) && parsed.badges.length > 0
            ? parsed.badges
            : fresh.badges,
      };
      return this.withDerivedBadges(stored);
    } catch {
      return fresh;
    }
  }

  private saveStoredUser(user: UserProfile): void {
    if (typeof window === "undefined" || !user.id) return;
    try {
      window.localStorage.setItem(
        this.profileKey(user.id),
        JSON.stringify({ ...user, weeklyActivity: {} })
      );
    } catch {
      // Ignore storage failures
    }
  }

  async getTracks(): Promise<Track[]> {
    return TRACKS;
  }

  async getTrackBySlug(slug: string): Promise<Track | null> {
    const track = TRACKS.find((t) => t.slug === slug);
    return track || null;
  }

  async getModuleBySlug(trackSlug: string, moduleSlug: string): Promise<ModuleDetail | null> {
    const track = TRACKS.find((t) => t.slug === trackSlug);
    if (!track) return null;
    const mod = track.modules.find((m) => m.slug === moduleSlug);
    if (!mod) return null;
    // Phase 4 parity with the live API: readers carry the authored question
    // count so the UI can show an honest "quiz coming soon" state.
    return { ...mod, quizQuestionCount: QUIZ_BANKS[mod.id]?.length ?? 0 };
  }

  async getUserProfile(identity?: SessionIdentity): Promise<UserProfile> {
    const who = this.requireIdentity(identity);
    const profile = this.getStoredUser(who);
    // Real session-scoped activity is composed at read time; stored profile
    // rows never carry a fabricated streak or heatmap.
    return mergeActivityIntoProfile(profile);
  }

  /**
   * Mock-mode progress start: derives the entry from the signed-in user's
   * stored profile, mirroring the server's UNLOCKED/LOCKED/COMPLETED
   * contract. Never marks a module completed and never invents a new status.
   */
  async startModule(
    moduleId: string,
    identity?: SessionIdentity
  ): Promise<ModuleProgressEntry> {
    const user = this.getStoredUser(this.requireIdentity(identity));
    const completed = user.completedModuleIds.includes(moduleId);
    const unlocked = completed || user.unlockedModuleIds.includes(moduleId);
    return {
      moduleId,
      status: completed ? "COMPLETED" : unlocked ? "UNLOCKED" : "LOCKED",
      bestScore: user.quizScores[moduleId] ?? null,
      completedAt: null,
      attemptCount: 0,
      updatedAt: new Date().toISOString(),
    };
  }

  async getProgressOverview(identity?: SessionIdentity): Promise<ProgressOverview> {
    const user = this.getStoredUser(this.requireIdentity(identity));
    const completed = new Set(user.completedModuleIds);
    const unlocked = new Set([...user.unlockedModuleIds]);
    for (const id of completed) unlocked.add(id);

    const entries: ModuleProgressEntry[] = TRACKS.flatMap((track) =>
      track.modules.map((moduleMeta) => ({
        moduleId: moduleMeta.id,
        status: completed.has(moduleMeta.id)
          ? ("COMPLETED" as const)
          : unlocked.has(moduleMeta.id)
            ? ("UNLOCKED" as const)
            : ("LOCKED" as const),
        bestScore: user.quizScores[moduleMeta.id] ?? null,
        completedAt: null,
        attemptCount: 0,
        updatedAt: null,
      }))
    );

    return { entries, generatedAt: new Date().toISOString() };
  }

  async resetProgress(identity?: SessionIdentity): Promise<UserProfile> {
    const who = this.requireIdentity(identity);
    clearActivity(who.id);
    const fresh = this.buildFreshProfile(who);
    this.saveStoredUser(fresh);
    return fresh;
  }

  async getQuizQuestions(
    trackSlug: string,
    moduleSlug: string
  ): Promise<PublicQuizQuestion[]> {
    // Phase 4: addressed by (track, module) slug pair, exactly like the live
    // API. NO fallback banks and NO fabricated questions: a module without an
    // authored bank gets an empty list (UI shows "quiz coming soon"), and the
    // full authored bank is returned in authored order — parity with the
    // backend endpoint.
    const track = TRACKS.find((t) => t.slug === trackSlug);
    const mod = track?.modules.find((m) => m.slug === moduleSlug);
    if (!track || !mod) {
      throw new Error("Module not found");
    }
    const bank = QUIZ_BANKS[mod.id] ?? [];

    // SECURITY/CONTRACT: strip both server-only fields (correctOptionIndex AND
    // explanation) so the browser receives exactly PublicQuizQuestion.
    return bank.map(({ correctOptionIndex: _correct, explanation: _explanation, ...safeQuestion }) => safeQuestion);
  }

  async submitQuiz(
    submission: QuizSubmission,
    identity?: SessionIdentity
  ): Promise<QuizResult> {
    // SERVER-SIDE SCORING SIMULATION — mock mode ONLY. This whole module is
    // excluded from production hybrid builds by build-time dead-code
    // elimination (adapter.ts); the artifacts scanner fails the build if any
    // of it (answer keys included) reaches the client bundle.
    const bank = QUIZ_BANKS[submission.moduleId] ?? [];

    const questionMap = new Map<string, QuizQuestion>();
    bank.forEach((q) => questionMap.set(q.id, q));

    let score = 0;
    const topicStats: Record<string, { total: number; correct: number }> = {};
    const missedTopics: MissedTopic[] = [];

    const answeredQuestions = Object.entries(submission.answers);

    for (const [qId, selectedOption] of answeredQuestions) {
      const question = questionMap.get(qId);
      if (!question) continue;

      if (!topicStats[question.topic]) {
        topicStats[question.topic] = { total: 0, correct: 0 };
      }
      topicStats[question.topic].total += 1;

      if (selectedOption === question.correctOptionIndex) {
        score += 1;
        topicStats[question.topic].correct += 1;
      } else {
        missedTopics.push({
          topic: question.topic,
          explanation: question.explanation,
          reviewConcept: `Review: ${question.question}`,
        });
      }
    }

    // Parity with the backend grader: the denominator is the full authored
    // bank, never the number of questions the client happened to answer.
    // (Previously answering 1 of 8 correctly produced 100%.)
    const totalQuestions = bank.length;
    const percentage =
      totalQuestions === 0 ? 0 : Math.round((score / totalQuestions) * 100);
    const passed = totalQuestions > 0 && percentage >= QUIZ_CONFIG.passPercentage;

    const topicBreakdown: TopicBreakdown[] = Object.entries(topicStats).map(
      ([topic, stats]) => ({
        topic,
        correct: stats.correct,
        total: stats.total,
        percentage: Math.round((stats.correct / stats.total) * 100),
      })
    );

    // Find next module to unlock if passed
    let unlockedNextModuleId: string | null = null;
    if (passed) {
      let foundCurrent = false;
      for (const track of TRACKS) {
        for (const mod of track.modules) {
          if (foundCurrent) {
            unlockedNextModuleId = mod.id;
            break;
          }
          if (mod.id === submission.moduleId) {
            foundCurrent = true;
          }
        }
        if (unlockedNextModuleId) break;
      }
    }

    // Persist progress ONLY for an authenticated user. Guests can still be
    // graded (public demo), but nothing is written to anyone else's profile.
    if (identity?.id) {
      const user = this.getStoredUser(identity);
      const completedSet = new Set(user.completedModuleIds);
      if (passed) completedSet.add(submission.moduleId);

      const unlockedSet = new Set(user.unlockedModuleIds);
      if (passed && unlockedNextModuleId) unlockedSet.add(unlockedNextModuleId);

      const updatedUser: UserProfile = {
        ...user,
        completedModuleIds: passed
          ? Array.from(completedSet)
          : user.completedModuleIds,
        unlockedModuleIds: Array.from(unlockedSet),
        currentModuleId:
          (passed && unlockedNextModuleId) || user.currentModuleId,
        quizScores: {
          ...user.quizScores,
          [submission.moduleId]: Math.max(
            user.quizScores[submission.moduleId] || 0,
            percentage
          ),
        },
      };
      this.saveStoredUser(updatedUser);
      recordLearningAction(identity.id, "quiz");
    }

    return {
      submissionId: `sub_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      moduleId: submission.moduleId,
      score,
      totalQuestions,
      percentage,
      passed,
      passMarkPercentage: QUIZ_CONFIG.passPercentage,
      topicBreakdown,
      missedTopics,
      unlockedNextModuleId,
      message:
        totalQuestions === 0
          ? "This module has no published quiz bank yet."
          : passed && !identity?.id
            ? `You scored ${percentage}% (pass mark is ${QUIZ_CONFIG.passPercentage}%). Sign in to save this result and unlock the next module.`
            : passed
              ? `Outstanding work! You scored ${percentage}% (pass mark is ${QUIZ_CONFIG.passPercentage}%). The next module has been unlocked!`
              : `You scored ${percentage}%, just below the ${QUIZ_CONFIG.passPercentage}% pass mark. Review the missed concepts below and retry with confidence!`,
    };
  }

  async getCertificates(): Promise<CertificateResource[]> {
    return CERTIFICATES;
  }

  /**
   * Mock-mode attempt history: the mock persists scores on the stored user
   * but not per-attempt rows, so the history is genuinely empty (honest,
   * not fabricated). Server mode returns real persisted attempts.
   */
  async getAttemptHistory(): Promise<QuizAttemptHistory> {
    return [];
  }
}
